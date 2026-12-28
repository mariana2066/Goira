import { ArrowRight, ArrowUpRight, CalendarDays, Heart, Plus } from 'lucide-react'
import { tripHref } from '../flow'
import { daysUntil, formatRange } from '../lib/dates'
import { inPlace } from '../lib/destinations'
import type { Guide } from '../lib/guides'
import { href } from '../router'
import { useStore } from '../store'
import type { Trip } from '../types'
import { Photo } from './Photo'

type Heading = 'h2' | 'h3'

/** The soonest trip with dates, or the newest one when none has them. */
export const nextTrip = (trips: Trip[]) =>
  trips.filter((x) => x.start && daysUntil(x.start) >= 0).sort((a, b) => a.start.localeCompare(b.start))[0] ?? trips[0]

export function TripCard({ trip, heading: Heading = 'h2' }: { trip: Trip; heading?: Heading }) {
  const { t, lang } = useStore()
  const left = trip.saved && trip.start ? daysUntil(trip.start) : -1
  return (
    <a className="trip-card" href={tripHref(trip)}>
      <Photo destination={trip.destination} />
      <span className="trip-body">
        <span className="eyebrow dotted">
          {left >= 0 ? new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(left, 'day') : t(trip.saved ? 'card.saved' : 'card.draft')}
        </span>
        <Heading>{t('card.trip', { place: inPlace(trip.destination, lang) })}</Heading>
        <span className="trip-dates"><CalendarDays size={20} strokeWidth={1.5} aria-hidden />{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</span>
        <span className="more">{t(trip.saved ? 'card.open' : 'card.continue')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></span>
      </span>
      <ArrowUpRight className="corner" size={20} strokeWidth={1.5} aria-hidden />
    </a>
  )
}

/** A dashed place for a trip that isn't there yet. */
export function NewTripCard({ first }: { first?: boolean }) {
  const { t } = useStore()
  return (
    <a className="new-trip" href={href('new')}>
      <span className="ring"><Plus size={24} strokeWidth={1.5} aria-hidden /></span>
      <span>
        <strong>{t(first ? 'start.anotherFirst' : 'start.another')}</strong>
        <span className="hint">{t('start.anotherLead')}</span>
      </span>
    </a>
  )
}

export function SaveButton({ guide }: { guide: Guide }) {
  const { state, t, lang, update } = useStore()
  const saved = state.saved.includes(guide.id)
  const label = t('card.save', { place: guide[lang] })
  return (
    <button
      type="button"
      className="heart"
      aria-label={label}
      title={label}
      aria-pressed={saved}
      onClick={() => update((s) => ({ ...s, saved: s.saved.includes(guide.id) ? s.saved.filter((x) => x !== guide.id) : [...s.saved, guide.id] }))}
    >
      <Heart size={20} strokeWidth={1.75} aria-hidden />
    </button>
  )
}

export function GuideCards({ guides, heading: Heading = 'h2' }: { guides: Guide[]; heading?: Heading }) {
  const { lang } = useStore()
  return (
    <ul className="guide-grid">
      {guides.map((guide) => (
        <li key={guide.id} className="guide-item">
          <a className="guide-card" href={href('guide', guide.id)}>
            <Photo destination={guide.en} />
            <span className="guide-text">
              <span className="eyebrow">{guide.country?.[lang]}</span>
              <Heading>{guide[lang]}</Heading>
              <span>{guide.line?.[lang]}</span>
            </span>
            <ArrowUpRight className="corner" size={20} strokeWidth={1.75} aria-hidden />
          </a>
          <SaveButton guide={guide} />
        </li>
      ))}
    </ul>
  )
}
