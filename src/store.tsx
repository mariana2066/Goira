import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { isInvitation, nextAfterSave } from './flow'
import { translate, type Key } from './i18n'
import { go, parseRoute } from './router'
import { cameBack, client } from './services/client'
import { NOTHING, hasChanges, joinTrip, mergeTrips, pull, push, same, type Synced } from './services/cloud'
import type { AppState, Lang, Member, StyleProfile, Trip, User } from './types'

/**
 * The browser keeps a working copy, and the server gets the differences a moment after each change.
 * The guest preview has a space of its own, so it never touches the organiser's data or the server.
 */
type Space = 'own' | 'guest'
const KEYS: Record<Space, string> = { own: 'goira:v1', guest: 'goira:guest:v1' }
const SYNCED_KEY = 'goira:synced:v1'
const PENDING_KEY = 'goira:pending:v1'
const EMPTY: AppState = { lang: null, user: null, style: null, trips: [], saved: [] }

function load<T extends object>(key: string, empty: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? { ...empty, ...(JSON.parse(saved) as Partial<T>) } : empty
  } catch {
    return empty
  }
}
function save(key: string, value: unknown): boolean {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // Private mode or a full disk: the app still works until the tab is closed.
    return false
  }
}

/** Before there was a server, accounts lived only in the browser. Their trips become drafts that can be saved for real. */
function read(space: Space): AppState {
  const state = load(KEYS[space], EMPTY)
  if (!client || space !== 'own' || !state.user || /^[0-9a-f-]{36}$/.test(state.user.id)) return state
  const mine = state.trips.filter((x) => !x.members.length || x.members.some((m) => m.id === state.user?.id && m.status === 'owner'))
  return { ...state, user: null, trips: mine.map((x) => ({ ...x, saved: false, members: [] })) }
}

/** The trip the person was saving or joining when they left for Google's page. */
type Pending = { trip: string }
export const rememberPending = (pending: Pending) => save(PENDING_KEY, pending)

type Sync = 'idle' | 'error'
type Store = {
  state: AppState
  lang: Lang
  t: (key: Key, vars?: Record<string, string | number>) => string
  update: (change: (state: AppState) => AppState) => void
  updateTrip: (id: string, change: (trip: Trip) => Trip) => void
  space: Space
  enterGuest: () => void
  leaveGuest: () => void
  /** False in the one-file preview and in the guest preview: then nothing leaves this browser. */
  online: boolean
  /** True while the first answer from the server is on its way. */
  loading: boolean
  sync: Sync
  retry: () => void
  /** The person came back from Google without signing in. */
  signInFailed: boolean
  saveTrip: (trip: Trip, name: string) => Promise<void>
  signOut: () => Promise<void>
}

/** Only a suggestion for a new account: a name that is already saved in Goira wins. */
const googleName = (data: Record<string, unknown>) => String(data.name ?? data.full_name ?? '').trim().slice(0, 60)

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [all, render] = useState(() => ({ space: 'own' as Space, state: read('own') }))
  const { space, state } = all
  // Work with the server goes on between renders and in several tabs at once, so every change starts
  // from what is written down, not from what this tab showed last, and is written down at once.
  const current = useRef(all)
  const written = useRef(false)
  const newest = useCallback(() => {
    const { space, state } = current.current
    return space === 'own' && written.current ? { space, state: read('own') } : { space, state }
  }, [])
  const setAll = useCallback((change: (all: { space: Space; state: AppState }) => { space: Space; state: AppState }) => {
    current.current = change(newest())
    written.current = save(KEYS[current.current.space], current.current.state)
    render(current.current)
  }, [newest])
  const [sync, setSync] = useState<Sync>('idle')
  const [account, setAccount] = useState<string | null>(null)
  const [loading, setLoading] = useState(client !== null)
  const [signInFailed, setSignInFailed] = useState(false)
  const online = client !== null && space === 'own'

  // Another tab changed the data, for example by signing in.
  useEffect(() => {
    const listen = (event: StorageEvent) => {
      if (event.key !== KEYS.own || current.current.space !== 'own') return
      current.current = { space: 'own', state: read('own') }
      written.current = true
      render(current.current)
    }
    window.addEventListener('storage', listen)
    return () => window.removeEventListener('storage', listen)
  }, [])

  const update = useCallback<Store['update']>((change) => setAll((all) => ({ ...all, state: change(all.state) })), [setAll])
  const updateTrip = useCallback<Store['updateTrip']>(
    (id, change) => update((s) => ({ ...s, trips: s.trips.map((trip) => (trip.id === id ? change(trip) : trip)) })),
    [update],
  )

  // One conversation with the server at a time, in order, and across tabs where the browser can do that.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const inTurn = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(() => (navigator.locks ? (navigator.locks.request('goira:server', work) as Promise<T>) : work()))
    queue.current = result.catch(() => undefined)
    return result
  }, [])

  const send = useCallback(async () => {
    const { space, state } = newest()
    if (!client || !state.user || space !== 'own') return
    const base = load<Synced>(SYNCED_KEY, NOTHING)
    if (!hasChanges(state, base)) return setSync('idle')
    try {
      const next = await push(client, state, base)
      save(SYNCED_KEY, next)
      setSync('idle')
      const codes = new Map(next.trips.map((x) => [x.id, x.invite]))
      if (newest().state.trips.some((x) => x.saved && !x.invite && codes.get(x.id))) {
        update((s) => ({ ...s, trips: s.trips.map((x) => (x.saved ? { ...x, invite: x.invite ?? codes.get(x.id) } : x)) }))
      }
    } catch (error) {
      console.error(error)
      setSync('error')
    }
  }, [newest, update])

  const receive = useCallback(async (user: User) => {
    if (!client || current.current.space !== 'own') return
    const remote = await pull(client, user)
    const base = load<Synced>(SYNCED_KEY, NOTHING)
    save(SYNCED_KEY, remote)
    setAll((all) => {
      if (all.space !== 'own') return all
      const { state: s } = all
      const typed = s.user?.name && s.user.name !== base.name ? s.user.name : null
      return {
        ...all,
        state: {
          ...s,
          user: { ...user, name: typed ?? (remote.name || user.name) },
          style: s.style && !same(s.style, base.style) ? s.style : remote.style,
          trips: mergeTrips(s.trips, base.trips, remote.trips, user.id),
        },
      }
    })
  }, [setAll])

  /** Saves a draft under the person's account, or joins them to the trip they were invited to. */
  const finish = useCallback(
    async (user: User, trip: Trip) => {
      if (client && isInvitation(trip)) {
        const id = await joinTrip(client, trip.invite ?? '', user.name)
        update((s) => ({ ...s, user, trips: s.trips.filter((x) => x.id !== id) }))
        await receive(user)
        // The answers from an earlier trip count for this one too.
        update((s) => ({ ...s, trips: s.trips.map((x) => (x.id === id ? withMe(x, s, 'joined') : x)) }))
        return
      }
      update((s) => {
        const signedIn = { ...s, user }
        const saved = (x: Trip): Trip => ({ ...withMe(x, signedIn, isInvitation(x) ? 'joined' : 'owner'), saved: true })
        return { ...signedIn, trips: s.trips.map((x) => (x.id === trip.id ? saved(x) : x)) }
      })
    },
    [receive, update],
  )

  // Sign-in and sign-out, in this tab or in another one.
  useEffect(() => {
    if (!client) return
    const { data } = client.auth.onAuthStateChange((_event, session) => setAccount(session?.user.id ?? null))
    client.auth.getSession().then(({ data: { session } }) => {
      if (session) return
      setLoading(false)
      if (!cameBack) return
      // Cancelled or failed: offer another try where the person left off.
      const { trip } = load<Pending>(PENDING_KEY, { trip: '' })
      const waiting = read('own').trips.some((x) => x.id === trip)
      window.history.replaceState(null, '', window.location.pathname)
      setSignInFailed(true)
      go(waiting ? 'signup' : 'signin', waiting ? trip : '', { replace: true })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!client || !account) return
    const db = client
    inTurn(async () => {
      const { data } = await db.auth.getSession()
      if (!data.session) return
      // Only the tab that came back from Google finishes the job; the others follow through the storage event.
      const nothing: Pending = { trip: '' }
      const pending = cameBack ? load(PENDING_KEY, nothing) : nothing
      if (cameBack) save(PENDING_KEY, null)
      const before = newest().state
      const known = before.user
      // Someone else used this browser before: their copy must not end up in this account.
      if (known && known.id !== account) save(SYNCED_KEY, null)
      const own = known && known.id !== account ? { ...EMPTY, lang: before.lang, trips: before.trips.filter((x) => !x.saved) } : before
      if (own !== before) update(() => own)
      const user = { id: account, email: data.session.user.email ?? '', name: own.user?.name || googleName(data.session.user.user_metadata) }
      const trip = own.trips.find((x) => x.id === pending.trip && !x.saved)
      try {
        await receive(user)
        const name = user.name || load<Synced>(SYNCED_KEY, NOTHING).name
        if (trip) {
          await finish({ ...user, name }, trip)
          const answered = newest().state.style ?? load<Synced>(SYNCED_KEY, NOTHING).style
          go(isInvitation(trip) && answered ? 'trip' : nextAfterSave({ ...EMPTY, style: answered }), trip.id, { replace: true })
        } else if (cameBack && parseRoute(window.location.hash).page === 'start') {
          go('trips', '', { replace: true })
        }
      } catch (error) {
        console.error(error)
        if (trip) save(PENDING_KEY, pending)
        setSync('error')
      }
    }).finally(() => setLoading(false))
  }, [account, finish, inTurn, newest, receive, update])

  useEffect(() => {
    if (!online || !account || loading) return
    const timer = setTimeout(() => void inTurn(send), 700)
    return () => clearTimeout(timer)
  }, [state, online, account, loading, inTurn, send])

  const refresh = useCallback(
    () =>
      inTurn(async () => {
        const user = newest().state.user
        if (!user) return
        await send()
        try {
          await receive(user)
          setSync('idle')
        } catch (error) {
          console.error(error)
          setSync('error')
        }
      }),
    [inTurn, newest, receive, send],
  )

  // Friends may have changed the plan while this tab was in the background.
  useEffect(() => {
    if (!online || !account) return
    const listen = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', listen)
    return () => document.removeEventListener('visibilitychange', listen)
  }, [online, account, refresh])

  const lang = state.lang ?? 'en'
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const store = useMemo<Store>(
    () => ({
      state,
      lang,
      t: (key, vars) => translate(lang, key, vars),
      update,
      updateTrip,
      space,
      enterGuest: () => setAll(() => ({ space: 'guest', state: EMPTY })),
      leaveGuest: () => setAll(() => ({ space: 'own', state: read('own') })),
      online,
      loading,
      sync,
      retry: () => void refresh(),
      signInFailed,
      saveTrip: (trip, name) => inTurn(() => finish({ ...newest().state.user!, name }, trip)),
      signOut: async () => {
        await inTurn(send)
        // Something could not be sent: signing out now would lose it. The error banner says so.
        if (hasChanges(newest().state, load<Synced>(SYNCED_KEY, NOTHING))) return
        await client?.auth.signOut({ scope: 'local' })
        save(SYNCED_KEY, null)
        update((s) => ({ ...EMPTY, lang: s.lang, saved: s.saved, trips: s.trips.filter((x) => !x.saved) }))
      },
    }),
    [state, lang, update, updateTrip, setAll, newest, space, online, loading, sync, refresh, signInFailed, inTurn, finish, send],
  )
  return <StoreContext value={store}>{children}</StoreContext>
}

export function useStore() {
  const store = use(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}

const publicStyle = ({ budget, pace, interests }: StyleProfile) => ({ budget, pace, interests })

/** Keeps the current person in a trip's member list up to date with their account and answers. */
export function withMe(trip: Trip, state: AppState, status: Member['status']): Trip {
  if (!state.user) return trip
  const { id, name, email } = state.user
  const known = trip.members.find((m) => m.id === id)
  const me: Member = {
    id,
    name,
    email,
    status: known?.status ?? status,
    style: state.style ? publicStyle(state.style) : undefined,
  }
  return {
    ...trip,
    members: known ? trip.members.map((m) => (m.id === id ? me : m)) : [...trip.members, me],
  }
}
