import type { Interest } from '../types'
import { DESTINATIONS, type Destination, type Place } from './destinations'

/** A destination with a list of places. The rest of the known destinations have nothing to show yet. */
export type Guide = Destination
export const GUIDES: Guide[] = DESTINATIONS.filter((x) => x.places.length > 0)

/** What the guide is mostly about: the interests of its places, the most frequent first. */
export function guideTags(guide: Guide): Interest[] {
  const counts = new Map<Interest, number>()
  for (const tag of guide.places.flatMap((x) => x.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  return [...counts].sort(([, a], [, b]) => b - a).map(([tag]) => tag)
}

/** Lower case, without accents: "Krakow" finds "Kraków". Ukrainian ї and й stay letters of their own. */
const plain = (text: string) =>
  text.toLowerCase().replace(/[’ʼ']/g, '’').replace(/\p{Script=Latin}/gu, (x) => x.normalize('NFD').replace(/\p{M}/gu, ''))

/** Looks in both languages at once, so that the result doesn't depend on the interface language. */
export function searchGuides(words: string): { guides: Guide[]; places: { guide: Guide; place: Place }[] } {
  const query = plain(words.trim())
  if (!query) return { guides: [], places: [] }
  const fits = (x: { en: string; uk: string }) => plain(x.en).includes(query) || plain(x.uk).includes(query)
  return {
    guides: GUIDES.filter((guide) => fits(guide) || guide.stems.some((stem) => stem.length > 3 && query.startsWith(stem))),
    places: GUIDES.flatMap((guide) => guide.places.filter(fits).map((place) => ({ guide, place }))),
  }
}
