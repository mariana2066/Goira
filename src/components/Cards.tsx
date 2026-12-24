import { CalendarDays, MapPin } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { tripHref } from '../flow'
import type { Guide } from '../lib/guides'
import { guideTags } from '../lib/guides'
import { formatRange } from '../lib/dates'
import { destinationName } from '../lib/destinations'
import { href } from '../router'
import { useStore } from '../store'
import type { Trip } from '../types'
import { Cover, coverBase } from './Cover'
import { Badge } from './ui'

type Heading = 'h2' | 'h3'

/** A tall picture that runs into a solid colour, with the text on that colour. */
function CoverCard({ to, destination, title, heading: Heading, children }: { to: string; destination: string; title: string; heading: Heading; children: ReactNode }) {
  return (
    <a className="cover-card" href={to} style={{ '--cover-base': coverBase(destination) } as CSSProperties}>
      <Cover destination={destination} />
      <Heading>{title}</Heading>
      {children}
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
            <Cover destination={trip.destination} />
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
