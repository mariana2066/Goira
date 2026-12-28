import { describe, expect, it } from 'vitest'
import { addMonths, monthDays, monthName, weekdays } from './calendar'

describe('calendar', () => {
  it('moves over the end of a year in both directions', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2026-12', 13)).toBe('2028-01')
  })
  it('puts the first day under its weekday', () => {
    expect(monthDays('2026-12').offset).toBe(1)
    expect(monthDays('2027-01').offset).toBe(4)
    expect(monthDays('2027-08').offset).toBe(6)
    expect(monthDays('2028-02').days).toHaveLength(29)
  })
  it('names months and weekdays in both languages', () => {
    expect(monthName('2026-12', 'en', true)).toBe('December 2026')
    expect(monthName('2027-05', 'uk', true)).toBe('Травень 2027')
    expect(monthName('2027-05', 'uk')).toBe('травень')
    expect(weekdays('en').map((x) => x.short).join('')).toBe('MTWTFSS')
    expect(weekdays('uk')[0]).toEqual({ short: 'пн', long: 'понеділок' })
  })
})
