import { href } from './router'
import type { AppState, Trip } from './types'

/** A trip opened from someone else's link: it has an owner before the current person joins. */
export const isInvitation = (trip: Trip) => !trip.saved && trip.members.length > 0

/** The survey is about the person, so whoever has answered it once goes straight to the bookings. */
export const nextAfterSave = (state: AppState) => (state.style ? 'bookings' : 'style')

/** A saved trip opens its own space; an unsaved one opens where the person stopped. */
export const tripHref = (trip: Trip) => href(trip.saved ? 'trip' : isInvitation(trip) ? 'signup' : 'draft', trip.id)
