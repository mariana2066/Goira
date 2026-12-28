import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from './destinations'
import { BANNER_PHOTOS, photoOf, PHOTOS } from './photos'

describe('photos', () => {
  it.each(DESTINATIONS.map((d) => [d.id, d.en, d.uk]))('%s has its own photo in both languages', (id, en, uk) => {
    expect(photoOf(en)?.id).toBe(id)
    expect(photoOf(uk)?.id).toBe(id)
  })
  it('credits every photo', () => {
    for (const photo of [...PHOTOS, ...BANNER_PHOTOS]) {
      expect(photo.src, photo.id).toBeTruthy()
      expect(photo.author && photo.title, photo.id).toBeTruthy()
      expect(photo.page, photo.id).toMatch(/^https:\/\/www\.flickr\.com\/photos\//)
    }
  })
  it('has no photo for an unknown place', () => expect(photoOf('Atlantis')).toBeUndefined())
})
