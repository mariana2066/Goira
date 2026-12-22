import { Mail, UserPlus } from 'lucide-react'
import { BookingList } from '../components/BookingList'
import { Layout } from '../components/Layout'
import { MemberList } from '../components/MemberList'
import { Plan } from '../components/Plan'
import { LinkButton, Title } from '../components/ui'
import { destinationName } from '../lib/destinations'
import { compareStyles } from '../lib/compareStyles'
import { formatRange } from '../lib/dates'
import { href } from '../router'
import { useStore } from '../store'
import type { Trip } from '../types'

/** Where onboarding ends. The full trip workspace comes later. */
export function TripSpace({ trip }: { trip: Trip }) {
  const { state, t, lang } = useStore()
  const match = compareStyles(trip.members)
  const isOwner = trip.members.some((m) => m.id === state.user?.id && m.status === 'owner')
  return (
    <Layout wide>
      <div className="hero">
        <p>{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</p>
        <Title>{t('summary.title', { place: destinationName(trip.destination, lang) })}</Title>
        {isOwner && <LinkButton variant="secondary" icon={UserPlus} href={href('friends', trip.id)}>{t('space.invite')}</LinkButton>}
      </div>
      <div className="summary">
        <section className="card">
          <h2>{t('space.people')}</h2>
          <MemberList members={trip.members} />
        </section>
        <section className="card">
          <h2>{t('space.style')}</h2>
          {match ? (
            <>
              <h3>{t('space.common')}</h3>
              <p>{match.interests.length ? match.interests.map((x) => t(`style.interest.${x}`)).join(', ') : t('space.commonNone')}</p>
              <p>{t(match.sameBudget ? 'space.budgetSame' : 'space.budgetDiff')}</p>
              <p>{t(match.samePace ? 'space.paceSame' : 'space.paceDiff')}</p>
            </>
          ) : (
            <p>{t('space.styleOne')}</p>
          )}
        </section>
      </div>
      <Plan trip={trip} />
      {isOwner && (
        <section className="card stack" aria-labelledby="trip-bookings">
          <div className="card-head">
            <h2 id="trip-bookings">{t('space.bookings')}</h2>
            <LinkButton icon={Mail} href={href('bookings', trip.id)}>{t('space.addBookings')}</LinkButton>
          </div>
          <BookingList trip={trip} />
        </section>
      )}
    </Layout>
  )
}
