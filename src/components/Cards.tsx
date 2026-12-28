import { CalendarDays, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { tripHref } from '../flow'
import type { Guide } from '../lib/guides'
import { guideTags } from '../lib/guides'
import { formatRange, todayIso } from '../lib/dates'
import { destinationName } from '../lib/destinations'
import { href } from '../router'
import { useStore } from '../store'
import type { Trip } from '../types'
import { Photo } from './Photo'
import { Badge } from './ui'

type Heading = 'h2' | 'h3'

/** A tall photo with the text over a dark veil at its foot. */
function CoverCard({ to, destination, title, heading: Heading, children }: { to: string; destination: string; title: string; heading: Heading; children: ReactNode }) {
  return (
    <a className="cover-card" href={to}>
      <Photo destination={destination} />
      <div className="cover-text">
        <Heading>{title}</Heading>
        {children}
      </div>
    </a>
  )
}

export function TripCards({ trips, heading = 'h2' }: { trips: Trip[]; heading?: Heading }) {
  const { t, lang } = useStore()
  return (
    <ul className="cover-grid">
      {trips.map((trip) => (
        <li key={trip.id}>
          <CoverCard to={tripHref(trip)} destination={trip.destination} title={destinationName(trip.destination, lang)} heading={heading}>
            <p><CalendarDays size={20} strokeWidth={1.5} aria-hidden />{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</p>
            {!trip.saved && <Badge tone="warning">{t('home.unsaved')}</Badge>}
          </CoverCard>
        </li>
      ))}
    </ul>
  )
}

/** The same trips in short rows, where they are not the main thing on the page. */
export function TripRows({ trips }: { trips: Trip[] }) {
  const { t, lang } = useStore()
  return (
    <ul className="trip-rows">
      {trips.map((trip) => (
        <li key={trip.id}>
          <a className="trip-row" href={tripHref(trip)}>
            <Photo destination={trip.destination} />
            <span>
              <strong>{destinationName(trip.destination, lang)}</strong>
              <span className="hint">{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</span>
              {!trip.saved && <Badge tone="warning">{t('home.unsaved')}</Badge>}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(todayIso())) / 86_400_000)

/** The soonest trip with dates, or the newest one when none has them. */
export const nextTrip = (trips: Trip[]) =>
  trips.filter((x) => x.start && daysUntil(x.start) >= 0).sort((a, b) => a.start.localeCompare(b.start))[0] ?? trips[0]

/** One trip as a dark card, with how much of its plan is decided and done. */
export function NextTrip({ trip }: { trip: Trip }) {
  const { t, lang } = useStore()
  const marks = [...trip.draft.days.flatMap((day) => day.items.map((x) => x.decided)), ...trip.draft.tasks.map((x) => x.done)]
  const ready = marks.length ? Math.round((marks.filter(Boolean).length / marks.length) * 100) : 0
  const left = trip.start ? daysUntil(trip.start) : -1
  return (
    <a className="next-trip" href={tripHref(trip)}>
      <Photo destination={trip.destination} />
      <span className="next-body">
        {left >= 0 && <span className="next-when">{new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(left, 'day')}</span>}
        <strong>{destinationName(trip.destination, lang)}</strong>
        <span className="next-dates">{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</span>
        <span className="next-ready">{t('start.ready', { n: ready })}</span>
        <span className="next-bar" aria-hidden><span style={{ width: `${ready}%` }} /></span>
      </span>
    </a>
  )
}

export function GuideCards({ guides, heading = 'h2' }: { guides: Guide[]; heading?: Heading }) {
  const { t, lang } = useStore()
  return (
    <ul className="cover-grid">
      {guides.map((guide) => (
        <li key={guide.id}>
          <CoverCard to={href('guide', guide.id)} destination={guide.en} title={guide[lang]} heading={heading}>
            <p><MapPin size={20} strokeWidth={1.5} aria-hidden />{t('guide.places', { n: guide.places.length })}</p>
            <span className="cover-tags">
              {guideTags(guide).slice(0, 2).map((tag) => <span key={tag}>{t(`style.interest.${tag}`)}</span>)}
            </span>
          </CoverCard>
        </li>
      ))}
    </ul>
  )
}
