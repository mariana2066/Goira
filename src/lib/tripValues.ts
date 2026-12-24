import type { Key } from '../i18n'
import { MAX_DAYS } from '../services/draft'
import type { TripParams } from '../types'
import { tripLength } from './dates'

/** Form values are kept as typed; numbers are read on submit. */
export type Values = Omit<TripParams, 'budget' | 'people'> & { budget: string; people: string }
export type Name = keyof Values
export type Errors = Partial<Record<Name, Key>>

export const EMPTY: Values = { destination: '', start: '', end: '', budget: '', currency: 'UAH', budgetScope: 'group', people: '', wishes: '' }

export const toValues = (params: Partial<TripParams>): Values => ({
  destination: params.destination ?? '',
  start: params.start ?? '',
  end: params.end ?? '',
  currency: params.currency ?? EMPTY.currency,
  budgetScope: params.budgetScope ?? EMPTY.budgetScope,
  budget: params.budget?.toString() ?? '',
  people: params.people?.toString() ?? '',
  wishes: params.wishes ?? '',
})

export function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.destination.trim()) errors.destination = 'trip.destinationError'
  if (values.start && !values.end) errors.end = 'trip.datesError'
  if (!values.start && values.end) errors.start = 'trip.datesError'
  if (values.start && values.end) {
    const length = tripLength(values.start, values.end)
    if (length < 1) errors.end = 'trip.endError'
    else if (length > MAX_DAYS) errors.end = 'trip.tooLong'
  }
  if (values.people && !/^(?:[1-9]|[1-4]\d|50)$/.test(values.people.trim())) errors.people = 'trip.peopleError'
  if (values.budget && !/^\d+(?:[.,]\d{1,2})?$/.test(values.budget.replace(/\s/g, ''))) errors.budget = 'trip.budgetError'
  return errors
}

export const toParams = (values: Values): TripParams => ({
  ...values,
  destination: values.destination.trim(),
  wishes: values.wishes.trim(),
  people: values.people ? Number(values.people) : null,
  budget: values.budget ? Number(values.budget.replace(/\s/g, '').replace(',', '.')) : null,
})

/** What was read from a free text, or null when it isn't enough for a plan. */
export function readParams(parsed: Partial<TripParams>): TripParams | null {
  const values = toValues(parsed)
  return Object.keys(validate(values)).length ? null : toParams(values)
}
