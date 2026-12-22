import type { Booking, BookingKind, BookingSource, Lang, Trip } from '../types'
import { addDays, isRealDate, toIso, todayIso } from '../lib/dates'
import { newId } from './draft'

const EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const UK_MONTHS = ['січ', 'лют', 'берез', 'квіт', 'трав', 'черв', 'лип', 'серп', 'верес', 'жовт', 'листоп', 'груд']

/** Dates with a full year only: a guess of the year in a booking could be wrong. */
function findDates(text: string): string[] {
  const found: [number, string][] = []
  for (const m of text.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) found.push([m.index, m[0]])
  for (const m of text.matchAll(/(?<!\d)(\d{1,2})[./](\d{1,2})[./](\d{4})/g)) found.push([m.index, toIso(+m[3], +m[2], +m[1])])
  for (const m of text.matchAll(/(\d{1,2})\s+(\p{L}{3,})\.?,?\s+(\d{4})/gu)) {
    const word = m[2].toLowerCase()
    const month = (EN_MONTHS.findIndex((x) => word.startsWith(x)) + 1) || (UK_MONTHS.findIndex((x) => word.startsWith(x)) + 1)
    if (month) found.push([m.index, toIso(+m[3], month, +m[1])])
  }
  return found.sort((a, b) => a[0] - b[0]).map(([, iso]) => iso).filter(isRealDate)
}

/** Reads one confirmation e-mail. Returns null when it is not a flight or a hotel. */
export function parseBooking(text: string, source: BookingSource): Booking | null {
  const flight = /(?<!\p{L})(?:flight|рейс\p{L}*|boarding|авіаквит\p{L}*)/iu.test(text)
  const hotel = /(?<!\p{L})(?:hotel|hostel|apartments?|check-?in|готель\p{L}*|хостел\p{L}*|апартамент\p{L}*|заїзд|заселення)/iu.test(text)
  if (!flight && !hotel) return null
  const kind: BookingKind = flight ? 'flight' : 'hotel'

  const code =
    /(?:pnr|booking (?:reference|code|number)|confirmation(?: (?:number|code))?|номер бронювання|код бронювання)\s*[:#№-]?\s*([A-Z0-9][A-Z0-9-]{3,13})(?![\p{L}\d])/iu.exec(text)?.[1].toUpperCase() ?? ''

  let title: string
  if (kind === 'flight') {
    const number = /(?<![A-Z0-9])([A-Z][A-Z0-9]|[0-9][A-Z])\s?(\d{2,4})(?![A-Z0-9])/.exec(text)
    const route = /(\p{Lu}[\p{L}'’-]+)\s*(?:→|->|–|—|\sto\s)\s*(\p{Lu}[\p{L}'’-]+)/u.exec(text)
    title = [number && `${number[1]} ${number[2]}`, route && `${route[1]} → ${route[2]}`].filter(Boolean).join(' · ')
  } else {
    title = /(?:hotel|property|готель|помешкання)\s*:\s*([^\n]{2,60})/iu.exec(text)?.[1].trim() ?? ''
  }

  const [start = '', end = ''] = findDates(text)
  const unpaid = /not paid|unpaid|pay at|pay on arrival|не оплачен\p{L}*|оплата на місці/iu.test(text)
  const paid = !unpaid && /(?<!\p{L})paid|ticket (?:is )?issued|e-ticket|оплачен\p{L}*|квиток отримано/iu.test(text)
  const complete = Boolean(code && title && start && (kind === 'flight' || end))
  return { id: newId(), kind, title, code, start, end, source, paid, needsReview: !complete }
}

const sameBooking = (a: Booking, b: Booking) =>
  a.kind === b.kind && (a.code && b.code ? a.code === b.code : Boolean(a.title) && a.title === b.title && a.start === b.start)

export function addBookings(existing: Booking[], incoming: Booking[]) {
  const bookings = [...existing]
  let duplicates = 0
  for (const booking of incoming) {
    if (bookings.some((other) => sameBooking(other, booking))) duplicates += 1
    else bookings.push(booking)
  }
  return { bookings, added: bookings.length - existing.length, duplicates }
}

/** Made-up confirmation letters for trying the step without access to a mailbox. One repeats, one is incomplete. */
export function exampleEmails(trip: Trip, lang: Lang): string[] {
  const start = trip.start || addDays(todayIso(), 60)
  const end = trip.end || addDays(start, 2)
  const flight =
    lang === 'uk'
      ? `Ваш рейс XX 101 підтверджено. Квиток отримано.\nКод бронювання: EXMPL1\nДата: ${start}`
      : `Your flight XX 101 is confirmed. Ticket issued.\nBooking reference: EXMPL1\nDate: ${start}`
  const hotel =
    lang === 'uk'
      ? `Готель: Example Hotel\nНомер бронювання: DEMO-2042\nЗаїзд: ${start}\nВиїзд: ${end}\nОплата на місці`
      : `Hotel: Example Hotel\nConfirmation number: DEMO-2042\nCheck-in: ${start}\nCheck-out: ${end}\nPay at the property`
  const unclear =
    lang === 'uk' ? `Готель: Example Hostel\nДякуємо! Заїзд: ${start}` : `Hotel: Example Hostel\nThank you! Check-in: ${start}`
  return [flight, flight, hotel, unclear]
}
