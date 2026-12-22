import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { translate, type Key } from './i18n'
import type { AppState, Lang, Member, StyleProfile, Trip } from './types'

/**
 * Everything lives in this browser until there is a backend.
 * The guest preview has a space of its own, so it never touches the organiser's data.
 */
type Space = 'own' | 'guest'
const KEYS: Record<Space, string> = { own: 'goira:v1', guest: 'goira:guest:v1' }
const EMPTY: AppState = { lang: null, user: null, style: null, trips: [] }

function read(space: Space): AppState {
  try {
    const saved = localStorage.getItem(KEYS[space])
    return saved ? { ...EMPTY, ...(JSON.parse(saved) as Partial<AppState>) } : EMPTY
  } catch {
    return EMPTY
  }
}

type Store = {
  state: AppState
  lang: Lang
  t: (key: Key, vars?: Record<string, string | number>) => string
  update: (change: (state: AppState) => AppState) => void
  updateTrip: (id: string, change: (trip: Trip) => Trip) => void
  space: Space
  enterGuest: () => void
  leaveGuest: () => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [{ space, state }, setAll] = useState(() => ({ space: 'own' as Space, state: read('own') }))

  useEffect(() => {
    try {
      localStorage.setItem(KEYS[space], JSON.stringify(state))
    } catch {
      // Private mode or a full disk: the app still works until the tab is closed.
    }
  }, [space, state])

  const update = useCallback<Store['update']>((change) => setAll((all) => ({ ...all, state: change(all.state) })), [])
  const updateTrip = useCallback<Store['updateTrip']>(
    (id, change) => update((s) => ({ ...s, trips: s.trips.map((trip) => (trip.id === id ? change(trip) : trip)) })),
    [update],
  )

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
      enterGuest: () => setAll({ space: 'guest', state: EMPTY }),
      leaveGuest: () => setAll({ space: 'own', state: read('own') }),
    }),
    [state, lang, update, updateTrip, space],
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
