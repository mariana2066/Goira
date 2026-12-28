import type { Lang } from '../types'
import { toIso } from './dates'

const LOCALE: Record<Lang, string> = { en: 'en-GB', uk: 'uk-UA' }

/** A month as yyyy-mm. */
export function addMonths(month: string, count: number) {
  const [year, number] = month.split('-').map(Number)
  const all = year * 12 + number - 1 + count
  return toIso(Math.floor(all / 12), (all % 12) + 1, 1).slice(0, 7)
}

/** The days of a month and how many empty cells stand before the first one. Weeks start on Monday. */
export function monthDays(month: string) {
  const [year, number] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return {
    offset: (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7,
    days: Array.from({ length: count }, (_, index) => toIso(year, number, index + 1)),
  }
}

/** "May", or "May 2027". Without the "р." that Ukrainian dates get. */
export function monthName(month: string, lang: Lang, withYear = false) {
  const name = new Intl.DateTimeFormat(LOCALE[lang], { month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))
  return withYear ? `${name[0].toUpperCase()}${name.slice(1)} ${month.slice(0, 4)}` : name
}

/** Monday to Sunday: the letters over the columns and the full names for screen readers. */
export const weekdays = (lang: Lang) =>
  Array.from({ length: 7 }, (_, index) => {
    // 1 January 2024 was a Monday.
    const day = new Date(Date.UTC(2024, 0, index + 1))
    const name = (weekday: 'narrow' | 'short' | 'long') => new Intl.DateTimeFormat(LOCALE[lang], { weekday, timeZone: 'UTC' }).format(day)
    return { short: name(lang === 'uk' ? 'short' : 'narrow'), long: name('long') }
  })

export const fullDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`))
