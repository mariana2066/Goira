import type { Lang } from '../types'

const LOCALE: Record<Lang, string> = { en: 'en-GB', uk: 'uk-UA' }
const DAY = 86_400_000

export const toIso = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

export function isRealDate(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso
}

export function todayIso(now = new Date()) {
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

export const addDays = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)

/** Number of days including both ends; 0 when the dates are not complete. */
export function tripLength(start: string, end: string) {
  if (!isRealDate(start) || !isRealDate(end)) return 0
  return Math.round((Date.parse(end) - Date.parse(start)) / DAY) + 1
}

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

export function formatDate(iso: string, lang: Lang) {
  if (!isRealDate(iso)) return ''
  return new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(asDate(iso))
}

export function formatRange(start: string, end: string, lang: Lang) {
  if (!isRealDate(start)) return ''
  if (!isRealDate(end) || start === end) return formatDate(start, lang)
  return new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' }).formatRange(
    asDate(start),
    asDate(end),
  )
}

export const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(todayIso())) / 86_400_000)
