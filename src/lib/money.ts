import type { Currency, Lang, TripParams } from '../types'

export const CURRENCIES: Record<Currency, string> = { UAH: '₴', EUR: '€', USD: '$' }

export function formatMoney(amount: number, currency: Currency, lang: Lang) {
  const number = new Intl.NumberFormat(lang === 'uk' ? 'uk-UA' : 'en-GB', { maximumFractionDigits: 0 }).format(amount)
  return lang === 'en' && currency !== 'UAH' ? `${CURRENCIES[currency]}${number}` : `${number} ${CURRENCIES[currency]}`
}

/** Budget for the whole group and for one person. Null where it can't be worked out from what was entered. */
export function budgetTotals({ budget, budgetScope, people }: Pick<TripParams, 'budget' | 'budgetScope' | 'people'>) {
  if (budget === null) return { group: null, person: null }
  if (budgetScope === 'person') return { group: people ? budget * people : null, person: budget }
  return { group: budget, person: people ? budget / people : null }
}
