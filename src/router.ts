import { useSyncExternalStore } from 'react'

/**
 * Routes live in the hash, so the app can be hosted as plain files:
 *   trips · new · signin · edit-<trip> · draft-<trip> · signup-<trip> · style-<trip>
 *   bookings-<trip> · review-<trip> · friends-<trip> · trip-<trip> · join-<code>
 */
export type Page =
  | 'start' | 'trips' | 'new' | 'signin' | 'edit' | 'draft' | 'signup' | 'style' | 'bookings' | 'review' | 'friends' | 'trip' | 'join'
export type Route = { page: Page; id: string }

const WITH_ID: Page[] = ['edit', 'draft', 'signup', 'style', 'bookings', 'review', 'friends', 'trip', 'join']

export function parseRoute(hash: string): Route {
  const value = hash.replace(/^#/, '')
  if (value === 'trips' || value === 'new' || value === 'signin') return { page: value, id: '' }
  const dash = value.indexOf('-')
  const page = value.slice(0, dash) as Page
  return dash > 0 && WITH_ID.includes(page) ? { page, id: value.slice(dash + 1) } : { page: 'start', id: '' }
}

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash)
export const href = (page: Page, id = '') => (page === 'start' ? '#' : `#${page}${id ? `-${id}` : ''}`)

export function go(page: Page, id = '', { replace = false } = {}) {
  if (replace) window.location.replace(href(page, id))
  else window.location.hash = href(page, id)
}
