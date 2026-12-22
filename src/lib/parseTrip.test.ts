import { describe, expect, it } from 'vitest'
import { dictionaries } from '../i18n'
import { parseTrip } from './parseTrip'

const today = '2026-12-22'

describe('parseTrip', () => {
  it('reads a full Ukrainian sentence', () => {
    expect(parseTrip('Барселона з друзями, 12–18 травня, 4 людини, 60 000 ₴, море і музеї', 'uk', today)).toEqual({
      destination: 'Барселона', start: '2027-05-12', end: '2027-05-18', people: 4,
      budget: 60000, currency: 'UAH', budgetScope: 'group', wishes: 'море і музеї',
    })
  })
  it('reads an English sentence with a budget per person', () => {
    expect(parseTrip('To Paris May 28 – June 3 2027, 3 friends, €1,200 per person, good food', 'en', today)).toEqual({
      destination: 'Paris', start: '2027-05-28', end: '2027-06-03', people: 3,
      budget: 1200, currency: 'EUR', budgetScope: 'person', wishes: 'good food',
    })
  })
  it('fills only what the text says', () => {
    expect(parseTrip('хочемо відпочити', 'uk', today)).toEqual({ wishes: 'хочемо відпочити' })
    expect(parseTrip('', 'uk', today)).toEqual({})
  })
  it('understands an unknown place, words for numbers and a duration', () => {
    expect(parseTrip('Вчотирьох до Кашубії 28 грудня на 3 дні', 'uk', today)).toMatchObject({
      destination: 'Кашубії', people: 4, start: '2026-12-28', end: '2026-12-30',
    })
  })
  it('handles numeric dates, impossible dates and New Year', () => {
    expect(parseTrip('Рим 30.12–02.01', 'uk', today)).toMatchObject({ destination: 'Рим', start: '2026-12-30', end: '2027-01-02' })
    expect(parseTrip('Rome 30–31 February', 'en', today).start).toBeUndefined()
  })
  it('does not find Rome inside other words', () => {
    expect(parseTrip('тримаємо темп', 'uk', today).destination).toBeUndefined()
  })
  it('reads every example shown on the screen', () => {
    for (const lang of ['en', 'uk'] as const) {
      for (const key of ['trip.example1', 'trip.example2', 'trip.example3', 'trip.promptPlaceholder'] as const) {
        const result = parseTrip(dictionaries[lang][key], lang, today)
        expect(result, `${lang} ${key}`).toMatchObject({ destination: expect.any(String), people: expect.any(Number), wishes: expect.any(String) })
        if (key !== 'trip.example3') expect(result.budget, `${lang} ${key}`).toBeGreaterThan(1000)
      }
    }
  })

  it('does not take the "each" in "beach" for a budget per person', () => {
    expect(parseTrip('Barcelona, 4 people, €2,400, beach and museums', 'en').budgetScope).toBe('group')
    expect(parseTrip('Barcelona, 4 people, €600 each', 'en').budgetScope).toBe('person')
  })
})
