import { describe, expect, it } from 'vitest'
import { ESCAPES, STORIES } from './ideas'
import { parseTrip } from './parseTrip'
import { PHOTOS } from './photos'

describe('trip ideas', () => {
  it.each(ESCAPES)('$en has a photo and fills in the trip form in both languages', (escape) => {
    expect(PHOTOS.some((x) => x.id === escape.photo)).toBe(true)
    expect(parseTrip(escape.en, 'en')).toEqual({ destination: escape.en })
    expect(parseTrip(escape.uk, 'uk')).toEqual({ destination: escape.uk })
  })
  it('has a guide behind every story', () => expect(STORIES.map((x) => x.guide.id)).toEqual(['barcelona', 'lisbon', 'rome', 'krakow', 'lviv']))
})
