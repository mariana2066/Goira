import { MapPin } from 'lucide-react'
import type { CSSProperties } from 'react'
import { DESTINATIONS } from '../lib/destinations'
import { BANNER_PHOTOS, photoOf, PHOTO_LICENCE, PHOTOS } from '../lib/photos'
import { useStore } from '../store'

/** Decorative: the name of the place is always next to it. A place without a photo gets a plain tile. */
export function Photo({ destination = '', id }: { destination?: string; /** Of the photo itself, where the text beside it isn't the name of a destination. */ id?: string }) {
  const photo = id ? PHOTOS.find((x) => x.id === id) : photoOf(destination)
  return photo ? (
    <img className="photo" src={photo.src} alt="" loading="lazy" decoding="async" style={{ '--focus': `${photo.focus}%` } as CSSProperties} />
  ) : (
    <span className="photo photo-none" aria-hidden><MapPin size={20} strokeWidth={1.5} /></span>
  )
}

const FIRST_TRIP = ['Lisbon', 'Carpathians', 'Greece']

/** Three photos like prints on a table, for someone who has no trips yet. */
export function PhotoFan() {
  return (
    <div className="photo-fan" aria-hidden>
      {FIRST_TRIP.map((destination) => <Photo key={destination} destination={destination} />)}
    </div>
  )
}

/** The licence of the photos requires this list. Keep it on every page that shows a photo. */
export function PhotoCredits() {
  const { t, lang } = useStore()
  return (
    <details className="photo-credits">
      <summary>{t('photos.credits')}</summary>
      <p>
        {t('photos.licence')} <a href={PHOTO_LICENCE.href} target="_blank" rel="noreferrer">{PHOTO_LICENCE.name}</a>. {t('photos.changes')}
      </p>
      <ul>
        {[...PHOTOS, ...BANNER_PHOTOS].map(({ id, title, author, page }) => (
          <li key={page + id}>
            {DESTINATIONS.find((d) => d.id === id)?.[lang]}: <a href={page} target="_blank" rel="noreferrer">{title}</a>, {author}
          </li>
        ))}
      </ul>
    </details>
  )
}
