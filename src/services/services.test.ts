import { describe, expect, it } from 'vitest'
import { compareStyles } from '../lib/compareStyles'
import { decodeInvite, encodeInvite } from '../lib/invite'
import type { Trip } from '../types'
import { addBookings, exampleEmails, parseBooking } from './bookings'
import { createDraft } from './draft'

const params = {
  destination: 'Барселона', start: '2027-05-12', end: '2027-05-18', budget: 60000,
  currency: 'UAH' as const, budgetScope: 'group' as const, people: 4, wishes: 'море',
}
const makeTrip = async (): Promise<Trip> => ({
  ...params, id: 't1', saved: true, draft: await createDraft(params), bookings: [],
  members: [{ id: 'u1', name: 'Оля', email: 'secret@example.com', status: 'owner', style: { budget: 'saver', pace: 'calm', interests: ['food', 'sea'] } }],
})

describe('createDraft', () => {
  it('covers every day, puts wishes first and marks nothing as decided', async () => {
    const draft = await createDraft(params)
    expect(draft.days).toHaveLength(7)
    expect(draft.days[0].items[1].text).toEqual({ key: 'place:barcelona:barceloneta' })
    expect(draft.days.flatMap((d) => d.items).some((x) => x.decided)).toBe(false)
    expect(draft.tasks.every((x) => x.due === '')).toBe(true)
  })
  it('invents no places for an unknown destination', async () => {
    const draft = await createDraft({ ...params, destination: 'Кашубія', start: '', end: '' })
    expect(draft.days).toHaveLength(3)
    expect(JSON.stringify(draft)).not.toContain('place:')
  })
})

describe('bookings', () => {
  it('reads the examples, skips the duplicate and flags the unclear one', async () => {
    const trip = await makeTrip()
    for (const lang of ['en', 'uk'] as const) {
      const parsed = exampleEmails(trip, lang).map((x) => parseBooking(x, 'example')!)
      const { bookings, added, duplicates } = addBookings([], parsed)
      expect([added, duplicates]).toEqual([3, 1])
      expect(bookings.map((x) => [x.kind, x.paid, x.needsReview])).toEqual([
        ['flight', true, false], ['hotel', false, false], ['hotel', false, true],
      ])
    }
  })
  it('reads a route and rejects other letters', () => {
    expect(parseBooking('Flight FR 4321 Lviv → Barcelona, 12 May 2027. PNR: AB12CD', 'email')).toMatchObject({
      title: 'FR 4321 · Lviv → Barcelona', code: 'AB12CD', start: '2027-05-12', paid: false, needsReview: false,
    })
    expect(parseBooking('Знижки на взуття', 'email')).toBeNull()
  })
})

describe('invite link', () => {
  it('carries the trip but no address', async () => {
    const trip = await makeTrip()
    const code = encodeInvite(trip)
    const copy = decodeInvite(code)!
    expect(copy).toMatchObject({ ...params, id: 't1' })
    expect(copy.draft.days.map((d) => d.items.map((x) => x.text))).toEqual(trip.draft.days.map((d) => d.items.map((x) => x.text)))
    expect(JSON.stringify(copy)).not.toContain('secret')
    expect(code.length).toBeLessThan(3000)
  })
  it('refuses a cut or foreign link', async () => {
    const code = encodeInvite(await makeTrip())
    expect(decodeInvite(code.slice(0, 200))).toBeNull()
    expect(decodeInvite('')).toBeNull()
    expect(decodeInvite(btoa('{"v":1}'))).toBeNull()
    expect(decodeInvite(btoa('{"v":1,"i":"x","d":"Rome","y":"no","t":[1,null]}'))).toMatchObject({ destination: 'Rome', draft: { days: [] } })
  })
})

describe('compareStyles', () => {
  it('needs two answers and finds shared interests', () => {
    const member = (id: string, interests: ('food' | 'sea' | 'art')[]) => ({ id, name: id, email: '', status: 'joined' as const, style: { budget: 'saver' as const, pace: 'calm' as const, interests } })
    expect(compareStyles([member('a', ['food'])])).toBeNull()
    expect(compareStyles([member('a', ['food', 'sea']), member('b', ['sea', 'art'])])).toEqual({ interests: ['sea'], sameBudget: true, samePace: true })
  })
})
