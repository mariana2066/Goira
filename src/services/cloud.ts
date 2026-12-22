import type { SupabaseClient } from '@supabase/supabase-js'
import type { AppState, Booking, Draft, Member, StyleProfile, Trip, User } from '../types'

type TripRow = {
  id: string
  owner_id: string
  destination: string
  start_date: string | null
  end_date: string | null
  budget: number | null
  currency: Trip['currency']
  budget_scope: Trip['budgetScope']
  people: number | null
  wishes: string
  draft: Draft
}
type MemberRow = { trip_id: string; id: string; user_id: string | null; name: string; style: Member['style'] | null }
type BookingRow = {
  trip_id: string
  id: string
  kind: Booking['kind']
  title: string
  code: string
  start_date: string | null
  end_date: string | null
  source: Booking['source']
  paid: boolean
  needs_review: boolean
}
type ProfileRow = Pick<StyleProfile, 'interests' | 'visited'> & {
  name: string
  budget: StyleProfile['budget'] | null
  pace: StyleProfile['pace'] | null
}

/** What the server had the last time we talked to it. The difference with the app's state is what is left to send. */
export type Synced = { name: string; style: StyleProfile | null; trips: Trip[] }
export const NOTHING: Synced = { name: '', style: null, trips: [] }

/** Postgres returns the keys of a json value in its own order, so the order must not count as a difference. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_, x: unknown) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x,
  )
}
export const same = (a: unknown, b: unknown) => stable(a ?? null) === stable(b ?? null)

const fieldsOf = (trip: Trip) => ({
  destination: trip.destination,
  start_date: trip.start || null,
  end_date: trip.end || null,
  budget: trip.budget,
  currency: trip.currency,
  budget_scope: trip.budgetScope,
  people: trip.people,
  wishes: trip.wishes,
  draft: trip.draft,
})
const meOf = (trip: Trip, me: string) => {
  const member = trip.members.find((m) => m.id === me)
  return member && { name: member.name, style: member.style ?? null }
}
const friendsOf = (trip: Trip) => trip.members.filter((m) => m.status === 'invited').map(({ id, name }) => ({ id, name }))
const bookingRow = (booking: Booking) => ({
  id: booking.id,
  kind: booking.kind,
  title: booking.title,
  code: booking.code,
  start_date: booking.start || null,
  end_date: booking.end || null,
  source: booking.source,
  paid: booking.paid,
  needs_review: booking.needsReview,
})

export type TripChanges = {
  fields: Partial<ReturnType<typeof fieldsOf>>
  me: ReturnType<typeof meOf>
  addFriends: { id: string; name: string }[]
  removeMembers: string[]
  putBookings: ReturnType<typeof bookingRow>[]
  removeBookings: string[]
}

/** Only what changed goes out, so two people editing different parts do not undo each other. Null: nothing to send. */
export function tripChanges(trip: Trip, base: Trip | undefined, me: string): TripChanges | null {
  const fields = fieldsOf(trip)
  const before: Record<string, unknown> = base ? fieldsOf(base) : {}
  const mine = meOf(trip, me)
  const baseBookings = base?.bookings.map(bookingRow) ?? []
  const changes: TripChanges = {
    fields: base ? Object.fromEntries(Object.entries(fields).filter(([key, value]) => !same(value, before[key]))) : fields,
    me: mine && !same(mine, base && meOf(base, me)) ? mine : undefined,
    addFriends: friendsOf(trip).filter((x) => !base?.members.some((m) => m.id === x.id)),
    removeMembers: base?.members.filter((m) => m.status === 'invited' && !trip.members.some((x) => x.id === m.id)).map((m) => m.id) ?? [],
    putBookings: trip.bookings.map(bookingRow).filter((x) => !baseBookings.some((y) => same(x, y))),
    removeBookings: baseBookings.filter((x) => !trip.bookings.some((y) => y.id === x.id)).map((x) => x.id),
  }
  const empty = Object.values(changes).every((x) => !x || Object.keys(x).length === 0)
  return empty ? null : changes
}

/** Puts the changes that are still waiting on top of the server's newer copy, so friends' edits and new members stay. */
function rebase(mine: Trip, base: Trip | undefined, remote: Trip, me: string): Trip {
  const changes = tripChanges(mine, base, me)
  if (!changes) return remote
  const has = (key: keyof ReturnType<typeof fieldsOf>) => key in changes.fields
  const added = changes.addFriends.map((x) => x.id)
  const put = changes.putBookings.map((x) => x.id)
  return {
    ...remote,
    destination: has('destination') ? mine.destination : remote.destination,
    start: has('start_date') ? mine.start : remote.start,
    end: has('end_date') ? mine.end : remote.end,
    budget: has('budget') ? mine.budget : remote.budget,
    currency: has('currency') ? mine.currency : remote.currency,
    budgetScope: has('budget_scope') ? mine.budgetScope : remote.budgetScope,
    people: has('people') ? mine.people : remote.people,
    wishes: has('wishes') ? mine.wishes : remote.wishes,
    draft: has('draft') ? mine.draft : remote.draft,
    members: [
      ...remote.members
        .filter((m) => !changes.removeMembers.includes(m.id) && !added.includes(m.id))
        .map((m) => (m.id === me && changes.me ? { ...m, name: changes.me.name, style: changes.me.style ?? undefined } : m)),
      ...mine.members.filter((m) => added.includes(m.id)),
    ],
    bookings: [
      ...remote.bookings.filter((x) => !changes.removeBookings.includes(x.id) && !put.includes(x.id)),
      ...mine.bookings.filter((x) => put.includes(x.id)),
    ],
  }
}

/** The app's trips after a fresh copy has arrived from the server. */
export function mergeTrips(local: Trip[], base: Trip[], remote: Trip[], me: string): Trip[] {
  const isIn = (trips: Trip[], id: string) => trips.some((x) => x.id === id)
  const kept = local.filter(
    (trip) =>
      !isIn(remote, trip.id) &&
      // Known to the server before and gone now: deleted, or the person was removed from it.
      (!trip.saved || (!isIn(base, trip.id) && trip.members.some((m) => m.id === me && m.status === 'owner'))),
  )
  const fresh = remote.map((trip) => {
    const mine = local.find((x) => x.id === trip.id && x.saved)
    return mine ? rebase(mine, base.find((x) => x.id === trip.id), trip, me) : trip
  })
  return [...kept, ...fresh]
}

function toTrip(row: TripRow, members: MemberRow[], bookings: BookingRow[], invite: string | undefined, me: User): Trip {
  return {
    id: row.id,
    destination: row.destination,
    start: row.start_date ?? '',
    end: row.end_date ?? '',
    budget: row.budget,
    currency: row.currency,
    budgetScope: row.budget_scope,
    people: row.people,
    wishes: row.wishes,
    saved: true,
    invite,
    draft: row.draft,
    members: members.map((m) => ({
      id: m.user_id ?? m.id,
      name: m.name,
      email: m.user_id === me.id ? me.email : '',
      status: !m.user_id ? 'invited' : m.user_id === row.owner_id ? 'owner' : 'joined',
      style: m.style ?? undefined,
    })),
    bookings: bookings.map((b) => ({
      id: b.id,
      kind: b.kind,
      title: b.title,
      code: b.code,
      start: b.start_date ?? '',
      end: b.end_date ?? '',
      source: b.source,
      paid: b.paid,
      needsReview: b.needs_review,
    })),
  }
}

/** Throws on an error answer; the library itself only returns it. */
async function ok<T>(request: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await request
  if (error) throw Object.assign(new Error(error.message), { code: error.code })
  return data
}

export async function pull(db: SupabaseClient, me: User): Promise<Synced> {
  const [profiles, trips, members, bookings, invites] = await Promise.all([
    ok(db.from('profiles').select('name, budget, pace, interests, visited')) as Promise<ProfileRow[]>,
    ok(db.from('trips').select('*').order('created_at', { ascending: false })) as Promise<TripRow[]>,
    ok(db.from('trip_members').select('trip_id, id, user_id, name, style').order('created_at')) as Promise<MemberRow[]>,
    ok(db.from('bookings').select('*').order('start_date')) as Promise<BookingRow[]>,
    ok(db.from('trip_invites').select('trip_id, code')) as Promise<{ trip_id: string; code: string }[]>,
  ])
  const profile = profiles[0]
  return {
    name: profile?.name ?? '',
    style:
      profile?.budget && profile.pace
        ? { budget: profile.budget, pace: profile.pace, interests: profile.interests, visited: profile.visited }
        : null,
    trips: trips.map((row) =>
      toTrip(
        row,
        members.filter((m) => m.trip_id === row.id),
        bookings.filter((b) => b.trip_id === row.id),
        invites.find((x) => x.trip_id === row.id)?.code,
        me,
      ),
    ),
  }
}

export const hasChanges = (state: AppState, base: Synced) =>
  state.user !== null &&
  (state.user.name !== base.name ||
    (state.style !== null && !same(state.style, base.style)) ||
    state.trips.some((trip) => trip.saved && tripChanges(trip, base.trips.find((x) => x.id === trip.id), state.user!.id)))

/** Sends the differences. Every step may be repeated safely, so after a failure the whole thing is simply run again. */
export async function push(db: SupabaseClient, state: AppState, base: Synced): Promise<Synced> {
  const user = state.user
  if (!user) return base
  const next: Synced = { name: user.name, style: state.style ?? base.style, trips: [...base.trips] }

  if (user.name !== base.name || !same(next.style, base.style)) {
    await ok(db.from('profiles').upsert({ id: user.id, name: user.name, ...next.style }))
  }

  for (const trip of state.trips.filter((x) => x.saved)) {
    const known = base.trips.find((x) => x.id === trip.id)
    const changes = tripChanges(trip, known, user.id)
    if (!changes) continue
    const row = { trip_id: trip.id }
    if (!known) {
      const { error } = await db.from('trips').insert({ id: trip.id, ...changes.fields })
      // 23505: the row is there already, because an earlier attempt was cut off half-way.
      if (error && error.code !== '23505') throw Object.assign(new Error(error.message), { code: error.code })
      if (error) await ok(db.from('trips').update(changes.fields).eq('id', trip.id))
    } else if (Object.keys(changes.fields).length) {
      await ok(db.from('trips').update(changes.fields).eq('id', trip.id))
    }
    if (changes.me) await ok(db.from('trip_members').update(changes.me).match({ ...row, user_id: user.id }))
    if (changes.removeMembers.length) await ok(db.from('trip_members').delete().match(row).in('id', changes.removeMembers))
    if (changes.addFriends.length) {
      await ok(db.from('trip_members').upsert(changes.addFriends.map((x) => ({ ...row, ...x })), { onConflict: 'trip_id,id', ignoreDuplicates: true }))
    }
    if (changes.removeBookings.length) {
      await ok(db.from('bookings').delete().match({ ...row, user_id: user.id }).in('id', changes.removeBookings))
    }
    if (changes.putBookings.length) {
      await ok(db.from('bookings').upsert(changes.putBookings.map((x) => ({ ...row, user_id: user.id, ...x })), { onConflict: 'trip_id,user_id,id' }))
    }

    let invite = trip.invite
    if (!known) {
      const found = (await ok(db.from('trip_invites').select('code').eq('trip_id', trip.id))) as { code: string }[]
      invite = found[0]?.code
    }
    next.trips = [{ ...trip, invite }, ...next.trips.filter((x) => x.id !== trip.id)]
  }
  return next
}

export const isInviteCode = (code: string) => /^[0-9a-f]{32}$/.test(code)

/** The same shape as a trip from a snapshot link: only what a guest may see. Null: there is no such invitation. */
export async function getInvite(db: SupabaseClient, code: string): Promise<Trip | null> {
  const data = (await ok(db.rpc('get_invite', { invite: code }))) as
    | (Omit<TripRow, 'owner_id'> & { owner_name: string | null; owner_style: Member['style'] | null })
    | null
  if (!data) return null
  const owner: MemberRow = { trip_id: data.id, id: 'owner', user_id: 'owner', name: data.owner_name ?? '', style: data.owner_style }
  return toTrip({ ...data, owner_id: 'owner' }, [owner], [], code, { id: '', name: '', email: '' })
}

export const joinTrip = (db: SupabaseClient, code: string, name: string) =>
  ok(db.rpc('join_trip', { invite: code, member_name: name })) as Promise<string>
