import { AlertTriangle, BedDouble, CheckCircle2, Clock, Mail, Plane, Trash2 } from 'lucide-react'
import { formatRange } from '../lib/dates'
import { useStore } from '../store'
import type { Trip } from '../types'
import { Badge, IconButton } from './ui'

export function BookingList({ trip }: { trip: Trip }) {
  const { t, lang, updateTrip } = useStore()
  if (!trip.bookings.length) return <p className="hint">{t('import.none')}</p>
  return (
    <ul className="bookings">
      {trip.bookings.map((booking) => {
        const Icon = booking.kind === 'flight' ? Plane : BedDouble
        const title = booking.title || t('booking.noTitle')
        return (
          <li key={booking.id}>
            <span className={`icon-tile ${booking.kind === 'flight' ? 'info' : 'warning'}`}><Icon size={24} strokeWidth={1.75} aria-hidden /></span>
            <div className="booking-main">
              <h3>{title}</h3>
              <p className="hint">
                {[t(`booking.${booking.kind}`), formatRange(booking.start, booking.end, lang), booking.code && `${t('booking.code')}: ${booking.code}`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="badges">
                <Badge tone="neutral" icon={Mail}>{t(`booking.source.${booking.source}`)}</Badge>
                {booking.needsReview ? (
                  <Badge tone="warning" icon={AlertTriangle}>{t('booking.review')}</Badge>
                ) : booking.paid ? (
                  <Badge tone="success" icon={CheckCircle2}>{t(`booking.paid.${booking.kind}`)}</Badge>
                ) : (
                  <Badge tone="warning" icon={Clock}>{t('booking.unpaid')}</Badge>
                )}
              </div>
            </div>
            <IconButton
              icon={Trash2}
              label={t('booking.deleteNamed', { text: title })}
              onClick={() => updateTrip(trip.id, (x) => ({ ...x, bookings: x.bookings.filter((b) => b.id !== booking.id) }))}
            />
          </li>
        )
      })}
    </ul>
  )
}
