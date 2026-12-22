import type { Currency, Lang, TripParams } from '../types'
import { addDays, isRealDate, toIso, todayIso } from './dates'
import { findDestination } from './destinations'

const MONTHS = [
  'jan\\p{L}*|січ\\p{L}*', 'feb\\p{L}*|лют\\p{L}*', 'mar(?:ch)?|берез\\p{L}*', 'apr\\p{L}*|квіт\\p{L}*',
  'may|трав\\p{L}*', 'june?|черв\\p{L}*', 'july?|лип(?:ень|ня|ні)', 'aug\\p{L}*|серп\\p{L}*',
  'sep\\p{L}*|верес\\p{L}*', 'oct\\p{L}*|жовт\\p{L}*', 'nov\\p{L}*|листопад\\p{L}*', 'dec\\p{L}*|груд\\p{L}*',
]
const MONTH_PATTERNS = MONTHS.map((source) => new RegExp(`^(?:${source})$`, 'iu'))

/** 1–12, or 0 when the word is not a month. */
const monthNumber = (word: string) => MONTH_PATTERNS.findIndex((re) => re.test(word)) + 1

const COUNT_WORDS: [RegExp, number][] = [
  [/(?<!\p{L})(вдвох|удвох|двоє|two of us)(?!\p{L})/iu, 2],
  [/(?<!\p{L})(втрьох|троє|three of us)(?!\p{L})/iu, 3],
  [/(?<!\p{L})(вчотирьох|четверо|four of us)(?!\p{L})/iu, 4],
  [/(?<!\p{L})(вп['’ʼ]ятьох|п['’ʼ]ятеро|five of us)(?!\p{L})/iu, 5],
  [/(?<!\p{L})(вшістьох|шестеро|six of us)(?!\p{L})/iu, 6],
]

type Span = [start: number, end: number]
type DateMatch = { start: string; end: string; span: Span }

const D = '(\\d{1,2})'
const M = `(?<!\\p{L})(${MONTHS.join('|')})(?!\\p{L})`
const DASH = '\\s*(?:[-–—]|до|to|till|until|по)\\s*'
const YEAR = '(?:,?\\s*(\\d{4}))?'

function makeRange(day1: number, month1: number, day2: number, month2: number, year: number | undefined, today: string) {
  let startYear = year ?? Number(today.slice(0, 4))
  if (!year && toIso(startYear, month1, day1) < today) startYear += 1
  const start = toIso(startYear, month1, day1)
  const end = toIso(startYear + (month2 < month1 ? 1 : 0), month2, day2)
  return isRealDate(start) && isRealDate(end) && end >= start ? { start, end } : null
}

function parseDates(text: string, today: string): DateMatch | null {
  const attempts: [RegExp, (g: string[]) => ReturnType<typeof makeRange>][] = [
    [/(\d{4}-\d{2}-\d{2})\s*(?:[-–—]|to|до)\s*(\d{4}-\d{2}-\d{2})/u, ([a, b]) =>
      isRealDate(a) && isRealDate(b) && b >= a ? { start: a, end: b } : null],
    // 28 травня – 3 червня 2027
    [new RegExp(`${D}\\s+${M}${DASH}${D}\\s+${M}${YEAR}`, 'iu'), ([d1, m1, d2, m2, y]) =>
      makeRange(+d1, monthNumber(m1), +d2, monthNumber(m2), y ? +y : undefined, today)],
    // 12–18 травня
    [new RegExp(`${D}${DASH}${D}\\s+${M}${YEAR}`, 'iu'), ([d1, d2, m, y]) =>
      makeRange(+d1, monthNumber(m), +d2, monthNumber(m), y ? +y : undefined, today)],
    // May 28 – June 3
    [new RegExp(`${M}\\s+${D}${DASH}${M}\\s+${D}${YEAR}`, 'iu'), ([m1, d1, m2, d2, y]) =>
      makeRange(+d1, monthNumber(m1), +d2, monthNumber(m2), y ? +y : undefined, today)],
    // May 12–18
    [new RegExp(`${M}\\s+${D}${DASH}${D}${YEAR}`, 'iu'), ([m, d1, d2, y]) =>
      makeRange(+d1, monthNumber(m), +d2, monthNumber(m), y ? +y : undefined, today)],
    // 12.05–18.05.2027
    [/(\d{1,2})[./](\d{1,2})\s*[-–—]\s*(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?/u, ([d1, m1, d2, m2, y]) =>
      makeRange(+d1, +m1, +d2, +m2, y ? +y : undefined, today)],
  ]
  for (const [re, build] of attempts) {
    const match = re.exec(text)
    const range = match && build(match.slice(1))
    if (match && range) return { ...range, span: [match.index, match.index + match[0].length] }
  }
  // "from 12 May for 5 days" gives a full range too.
  const single = new RegExp(`(?:${D}\\s+${M}|${M}\\s+${D})${YEAR}`, 'iu').exec(text)
  const length = /(\d{1,2})\s*(?:дн\p{L}*|days?)(?!\p{L})/iu.exec(text)
  if (single && length) {
    const month = monthNumber(single[2] ?? single[3])
    const day = +(single[1] ?? single[4])
    const range = makeRange(day, month, day, month, single[5] ? +single[5] : undefined, today)
    if (range && +length[1] > 0) {
      return {
        start: range.start,
        end: addDays(range.start, +length[1] - 1),
        span: [single.index, single.index + single[0].length],
      }
    }
  }
  return null
}

const AMOUNT = '(\\d{1,3}(?:[ \\u00a0,]\\d{3})+|\\d+)\\s*(k|тис\\.?|к)?'
const CURRENCY_AFTER = '(₴|грн|гривень|uah|€|eur|euros?|євро|\\$|usd|dollars?|дол\\p{L}*)'

function currencyOf(sign: string): Currency {
  if (/[€]|eu|єв/iu.test(sign)) return 'EUR'
  if (/[$]|usd|dol|дол/iu.test(sign)) return 'USD'
  return 'UAH'
}

function parseBudget(text: string) {
  const after = new RegExp(`${AMOUNT}\\s*${CURRENCY_AFTER}(?!\\p{L})`, 'iu').exec(text)
  const before = /([€$₴])\s*(\d{1,3}(?:[ \u00a0,]\d{3})+|\d+)\s*(k)?/iu.exec(text)
  const match = after ?? before
  if (!match) return null
  const [amount, thousand, sign] = after ? [after[1], after[2], after[3]] : [before![2], before![3], before![1]]
  const perPerson = /(на|з|за) (кожн\p{L}*|людину|особу)|\/\s*(ос|люд)|per person|(?<!\p{L})each(?!\p{L})|a head/iu.test(text)
  return {
    budget: Number(amount.replace(/[ \u00a0,]/g, '')) * (thousand ? 1000 : 1),
    currency: currencyOf(sign),
    budgetScope: perPerson ? ('person' as const) : ('group' as const),
    span: [match.index, match.index + match[0].length] as Span,
  }
}

function parsePeople(text: string): { people: number; span: Span } | null {
  const digits =
    /(\d{1,2})[ \u00a0]*(?:люд\p{L}*|осіб|особи|друз\p{L}*|учасник\p{L}*|people|persons?|friends|travell?ers|of us)(?!\p{L})/iu.exec(text) ??
    /(?<!\p{L})нас (?:буде )?(\d{1,2})(?!\d)/iu.exec(text)
  if (digits && +digits[1] > 0) return { people: +digits[1], span: [digits.index, digits.index + digits[0].length] }
  for (const [re, people] of COUNT_WORDS) {
    const match = re.exec(text)
    if (match) return { people, span: [match.index, match.index + match[0].length] }
  }
  return null
}

/** An unknown place: the capitalised words after "to" / "в" / "до", or at the very start of the text. */
function guessDestination(text: string): { name: string; span: Span } | null {
  const match =
    /(?<!\p{L})(?:to|in|visit|до|в|у|на)\s+(\p{Lu}[\p{L}'’ʼ-]+(?:\s\p{Lu}[\p{L}'’ʼ-]+)*)/u.exec(text) ??
    /^\s*(\p{Lu}[\p{L}'’ʼ-]+(?:\s\p{Lu}[\p{L}'’ʼ-]+)*)(?=\s*(?:,|\d|$))/u.exec(text)
  if (!match || monthNumber(match[1])) return null
  const start = match.index + match[0].lastIndexOf(match[1])
  return { name: match[1], span: [start, start + match[1].length] }
}

/**
 * Reads trip details from one free-form sentence. It fills only what the text really says.
 * Local stand-in for the AI step; the result has the same shape a model would return.
 */
export function parseTrip(text: string, lang: Lang, today = todayIso()): Partial<TripParams> {
  const result: Partial<TripParams> = {}
  const spans: Span[] = []

  const known = findDestination(text)
  if (known) {
    result.destination = known.destination[lang]
    spans.push([known.start, known.end])
  } else {
    const guess = guessDestination(text)
    if (guess) {
      result.destination = guess.name
      spans.push(guess.span)
    }
  }
  const dates = parseDates(text, today)
  if (dates) {
    result.start = dates.start
    result.end = dates.end
    spans.push(dates.span)
  }
  const budget = parseBudget(text)
  if (budget) {
    result.budget = budget.budget
    result.currency = budget.currency
    result.budgetScope = budget.budgetScope
    spans.push(budget.span)
  }
  const people = parsePeople(text)
  if (people) {
    result.people = people.people
    spans.push(people.span)
  }

  // Whatever clause carries no parsed detail is a wish. A comma inside "1,200" does not split.
  const wishes: string[] = []
  for (const clause of text.matchAll(/(?:[^,.;\n]|[,.](?=\d))+/gu)) {
    const from = clause.index
    const to = from + clause[0].length
    const words = clause[0].trim()
    if (words.length > 2 && !spans.some(([a, b]) => a < to && b > from)) wishes.push(words)
  }
  if (wishes.length) result.wishes = wishes.join(', ')
  return result
}
