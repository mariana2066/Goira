import { useSyncExternalStore } from 'react'

/**
 * Routes live in the hash, so the app can be hosted as plain files. The sections follow docs/information-architecture.md.
 *   (empty): home
 *   sections: inspiration · guide-<destination> · trips · search[-<words>] · assistant · chat · saved · notifications · profile
 *   setting up a trip: new[-<description>] · signin · edit-<trip> · draft-<trip> · signup-<trip> · style[-<trip>]
 *                      bookings-<trip> · review-<trip> · friends-<trip>
 *   a finished trip: trip-<trip>; an invitation: join-<code>
 */
export type Page =
  | 'start' | 'inspiration' | 'guide' | 'trips' | 'search' | 'assistant' | 'chat' | 'saved' | 'notifications' | 'profile'
  | 'new' | 'signin' | 'edit' | 'draft' | 'signup' | 'style' | 'bookings' | 'review' | 'friends' | 'trip' | 'join'
export type Route = { page: Page; id: string }

const ALONE: Page[] = ['inspiration', 'trips', 'search', 'assistant', 'chat', 'saved', 'notifications', 'profile', 'new', 'signin', 'style']
const WITH_ID: Page[] = ['guide', 'search', 'new', 'edit', 'draft', 'signup', 'style', 'bookings', 'review', 'friends', 'trip', 'join']

function decode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    // Cut off in the middle of a letter, or typed by hand.
    return value
  }
}

export function parseRoute(hash: string): Route {
  const value = hash.replace(/^#/, '')
  if (ALONE.includes(value as Page)) return { page: value as Page, id: '' }
  const dash = value.indexOf('-')
  const page = value.slice(0, dash) as Page
  return dash > 0 && WITH_ID.includes(page) ? { page, id: decode(value.slice(dash + 1)) } : { page: 'start', id: '' }
}

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash)
export const href = (page: Page, id = '') => (page === 'start' ? '#' : `#${page}${id ? `-${encodeURIComponent(id)}` : ''}`)

export function go(page: Page, id = '', { replace = false } = {}) {
  if (replace) window.location.replace(href(page, id))
  else window.location.hash = href(page, id)
}
