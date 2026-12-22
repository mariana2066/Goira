import type { Draft, Interest, Text, Trip } from '../types'
import { INTERESTS } from '../types'
import { isRealDate } from './dates'
import { MAX_DAYS, newId } from '../services/draft'

/**
 * Until there is a backend, the invite link itself carries a read-only copy of the trip.
 * E-mail addresses, bookings and "places I've been" never go into it.
 */
type PackedText = string | [string]
type PackedItem = [PackedText, 0 | 1]
type PackedTask = [PackedText, string, 0 | 1]
type Packed = {
  v: 1
  i: string
  d: string
  r: [string, string]
  b: [number | null, string, string]
  p: number | null
  w: string
  y: PackedItem[][]
  s: [number, number, number, number]
  t: PackedTask[]
  o: [string, string, string, string[]] | [string]
}

const packText = (text: Text): PackedText => (typeof text === 'string' ? text : [text.key])

export function encodeInvite(trip: Trip): string {
  const owner = trip.members.find((m) => m.status === 'owner')
  const { stay, tickets, food, fun } = trip.draft.split
  const packed: Packed = {
    v: 1,
    i: trip.id,
    d: trip.destination,
    r: [trip.start, trip.end],
    b: [trip.budget, trip.currency, trip.budgetScope],
    p: trip.people,
    w: trip.wishes,
    y: trip.draft.days.map((day) => day.items.map((item) => [packText(item.text), item.decided ? 1 : 0])),
    s: [stay, tickets, food, fun],
    t: trip.draft.tasks.map((x) => [packText(x.text), x.due, x.done ? 1 : 0]),
    o: owner?.style ? [owner.name, owner.style.budget, owner.style.pace, owner.style.interests] : [owner?.name ?? ''],
  }
  let binary = ''
  for (const byte of new TextEncoder().encode(JSON.stringify(packed))) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const str = (value: unknown, max = 300) => (typeof value === 'string' ? value.slice(0, max) : '')
const amount = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null)
const list = (value: unknown, max: number): unknown[] => (Array.isArray(value) ? value.slice(0, max) : [])
const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T =>
  allowed.includes(value as T) ? (value as T) : allowed[0]
const date = (value: unknown) => (isRealDate(str(value)) ? str(value) : '')
const unpackText = (value: unknown): Text => (Array.isArray(value) ? { key: str(value[0], 80) } : str(value))

/** Links can be edited or cut by a messenger, so every field is checked. Returns null when the link is broken. */
export function decodeInvite(code: string): Trip | null {
  try {
    const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'))
    const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))))
    if (typeof raw !== 'object' || raw === null) return null
    const data = raw as Record<string, unknown>
    const id = str(data.i, 60)
    const destination = str(data.d, 80)
    if (data.v !== 1 || !id || !destination) return null

    const range = list(data.r, 2)
    const budget = list(data.b, 3)
    const split = list(data.s, 4).map((x) => amount(x) ?? 0)
    const owner = list(data.o, 4)
    const draft: Draft = {
      days: list(data.y, MAX_DAYS).map((day) => ({
        id: newId(),
        items: list(day, 30).map((item) => {
          const [text, decided] = list(item, 2)
          return { id: newId(), text: unpackText(text), decided: decided === 1 }
        }),
      })),
      split: { stay: split[0] ?? 0, tickets: split[1] ?? 0, food: split[2] ?? 0, fun: split[3] ?? 0 },
      tasks: list(data.t, 50).map((item) => {
        const [text, due, done] = list(item, 3)
        return { id: newId(), text: unpackText(text), due: date(due), done: done === 1 }
      }),
    }
    return {
      id,
      destination,
      start: date(range[0]),
      end: date(range[1]),
      budget: amount(budget[0]),
      currency: oneOf(budget[1], ['UAH', 'EUR', 'USD']),
      budgetScope: oneOf(budget[2], ['group', 'person']),
      people: amount(data.p),
      wishes: str(data.w, 600),
      saved: true,
      draft,
      bookings: [],
      members: [
        {
          id: 'owner',
          name: str(owner[0], 60),
          email: '',
          status: 'owner',
          style:
            owner.length > 1
              ? {
                  budget: oneOf(owner[1], ['balanced', 'saver', 'comfort']),
                  pace: oneOf(owner[2], ['mixed', 'calm', 'active']),
                  interests: list(owner[3], 8).filter((x): x is Interest => INTERESTS.includes(x as Interest)),
                }
              : undefined,
        },
      ],
    }
  } catch {
    return null
  }
}
