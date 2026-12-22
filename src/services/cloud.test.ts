import { describe, expect, it } from 'vitest'
import type { Trip } from '../types'
import { mergeTrips, tripChanges } from './cloud'

const ME = 'me'
const trip = (change: Partial<Trip> = {}): Trip => ({
  id: 't1', saved: true, destination: 'Rome', start: '', end: '', budget: null, currency: 'EUR', budgetScope: 'group',
  people: null, wishes: '', bookings: [],
  draft: { days: [], split: { stay: 40, tickets: 30, food: 20, fun: 10 }, tasks: [] },
  members: [{ id: ME, name: 'Olia', email: 'o@example.com', status: 'owner' }],
  ...change,
})
const max = { id: 'f1', name: 'Max', email: '', status: 'invited' as const }
const joined = { id: 'u2', name: 'Max', email: '', status: 'joined' as const }

describe('tripChanges', () => {
  it('finds nothing in equal trips, whatever the order of json keys', () => {
    const other = trip({ draft: { tasks: [], split: { fun: 10, food: 20, tickets: 30, stay: 40 }, days: [] } })
    expect(tripChanges(trip(), other, ME)).toBeNull()
  })
  it('sends only the field that changed, and never an address', () => {
    const changes = tripChanges(trip({ wishes: 'sea' }), trip(), ME)
    expect(changes?.fields).toEqual({ wishes: 'sea' })
    expect(JSON.stringify(tripChanges(trip(), undefined, ME))).not.toContain('example.com')
  })
  it('removes a friend from the list, but never someone who has joined', () => {
    expect(tripChanges(trip(), trip({ members: [...trip().members, max] }), ME)?.removeMembers).toEqual(['f1'])
    expect(tripChanges(trip(), trip({ members: [...trip().members, joined] }), ME)).toBeNull()
  })
})

describe('mergeTrips', () => {
  it('puts a waiting change on top of what friends have done meanwhile', () => {
    const remote = trip({ destination: 'Naples', members: [...trip().members, joined] })
    const [merged] = mergeTrips([trip({ wishes: 'sea' })], [trip()], [remote], ME)
    expect(merged).toMatchObject({ destination: 'Naples', wishes: 'sea' })
    expect(merged.members.map((m) => m.id)).toEqual([ME, 'u2'])
  })
  it('keeps drafts and trips that were never sent, drops the ones deleted on the server', () => {
    const local = [trip({ id: 'draft', saved: false }), trip({ id: 'new' }), trip({ id: 'gone' })]
    expect(mergeTrips(local, [trip({ id: 'gone' })], [], ME).map((x) => x.id)).toEqual(['draft', 'new'])
  })
})
