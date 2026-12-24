import { CalendarDays, MapPin } from 'lucide-react'
import { tripHref } from '../flow'
import type { Guide } from '../lib/guides'
import { guideTags } from '../lib/guides'
import { formatRange } from '../lib/dates'
import { destinationName } from '../lib/destinations'
import { href } from '../router'
import { useStore } from '../store'
import type { Trip } from '../types'
import { Cover } from './Cover'
import { Badge } from './ui'

export function TripCards({ trips, heading: Heading = 'h2' }: { trips: Trip[]; heading?: 'h2' | 'h3' }) {
  const { t, lang } = useStore()
  return (
    <ul className="trip-grid">
      {trips.map((trip) => (
        <li key={trip.id}>
          <a className="trip-card" href={tripHref(trip)}>
            <Cover destination={trip.destination} />
            <Heading>{destinationName(trip.destination, lang)}</Heading>
            <p><CalendarDays size={20} strokeWidth={1.6} aria-hidden />{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</p>
            {!trip.saved && <Badge tone="warning">{t('home.unsaved')}</Badge>}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function GuideCards({ guides, heading: Heading = 'h2' }: { guides: Guide[]; heading?: 'h2' | 'h3' }) {
  const { t, lang } = useStore()
  return (
    <ul className="trip-grid">
      {guides.map((guide) => (
        <li key={guide.id}>
          <a className="trip-card" href={href('guide', guide.id)}>
            <Cover destination={guide.en} />
            <Heading>{guide[lang]}</Heading>
            <p><MapPin size={20} strokeWidth={1.6} aria-hidden />{t('guide.places', { n: guide.places.length })}</p>
            <span className="badges">
              {guideTags(guide).slice(0, 2).map((tag) => <Badge key={tag} tone="brand">{t(`style.interest.${tag}`)}</Badge>)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
