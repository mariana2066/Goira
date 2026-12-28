import type { Draft, Interest, PlanItem, Task, Text, Trip, TripParams } from '../types'
import { tripLength } from '../lib/dates'
import { findDestination, type Place } from '../lib/destinations'

export const MAX_DAYS = 30
/** Used when the dates are not known yet. The interface says so next to the plan. */
export const DEFAULT_DAYS = 3

const WISH_TAGS: [RegExp, Interest][] = [
  [/мор|пляж|океан|sea|beach|ocean/iu, 'sea'],
  [/музе|мистец|галере|museum|gallery|(?<!\p{L})art/iu, 'art'],
  [/їж|кухн|ресторан|вин[оа]|food|eat|restaurant|wine/iu, 'food'],
  [/гор[иа](?!\p{L})|озер|природ|парк|nature|mountain|lake|park/iu, 'nature'],
  [/похід|поход|спорт|активн|hik|sport|active/iu, 'active'],
  [/істор|замок|архітект|histor|castle|architect/iu, 'history'],
  [/бар(?:и|ах|ів)|клуб|вечірк|bars|club|party|nightlife/iu, 'nightlife'],
  [/шопінг|магазин|shop/iu, 'shopping'],
]

let counter = 0
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

const suggestion = (text: Text): PlanItem => ({ id: newId(), text, decided: false })
const phrase = (name: string) => suggestion({ key: `phrase:${name}` })
const task = (name: string): Task => ({ id: newId(), text: { key: `phrase:${name}` }, due: '', done: false })

/**
 * Local stand-in for the AI service. It is async and may reject, like the real call will.
 * It never states prices, opening hours or bookings: only suggestions the group can change.
 */
export async function createDraft(params: TripParams, days = DEFAULT_DAYS): Promise<Draft> {
  const count = Math.min(tripLength(params.start, params.end) || days, MAX_DAYS)
  const destination = findDestination(params.destination)?.destination
  const wanted = WISH_TAGS.filter(([re]) => re.test(params.wishes)).map(([, tag]) => tag)
  const score = (place: Place) => place.tags.filter((tag) => wanted.includes(tag)).length
  const places = [...(destination?.places ?? [])].sort((a, b) => score(b) - score(a))

  const nextPlace = (fallback: string) => {
    const place = places.shift()
    return place ? suggestion({ key: `place:${destination!.id}:${place.id}` }) : phrase(fallback)
  }

  const plan: Draft['days'] = Array.from({ length: count }, (_, index) => {
    const items: PlanItem[] = []
    if (index === 0) {
      items.push(phrase('arrival'), nextPlace('walk'))
      items.push(phrase(count === 1 ? 'departure' : 'dinner'))
    } else if (index === count - 1) {
      items.push(phrase('lastWalk'), phrase('departure'))
    } else {
      items.push(nextPlace('groupIdea'), nextPlace('free'))
      items.push(phrase(index % 2 ? 'dinner' : 'freeEvening'))
    }
    return { id: newId(), items }
  })

  return {
    days: plan,
    split: { stay: 38, tickets: 27, food: 20, fun: 15 },
    tasks: [task('taskTickets'), task('taskStay'), task('taskInsurance'), task('taskDocuments')],
  }
}

/** A new trip with its first draft; `days` is its length while the dates are open. It stays in this browser until the person signs in to save it. */
export const newTrip = async (params: TripParams, days?: number): Promise<Trip> => ({
  ...params, id: newId(), saved: false, draft: await createDraft(params, days), members: [], bookings: [],
})
