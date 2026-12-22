import { Luggage, Plus } from 'lucide-react'
import { useState } from 'react'
import { Layout } from '../components/Layout'
import { Badge, Button, LinkButton, Title } from '../components/ui'
import { destinationName } from '../lib/destinations'
import { formatRange } from '../lib/dates'
import { href } from '../router'
import { useStore } from '../store'

export function Trips() {
  const { state, t, lang, update, online, signOut } = useStore()
  const [asking, setAsking] = useState(false)
  const hasData = state.trips.length > 0 || state.user !== null
  return (
    <Layout>
      <div className="page-head">
        <Title>{t('home.title')}</Title>
        {state.trips.length > 0 && <LinkButton variant="primary" icon={Plus} href={href('new')}>{t('home.create')}</LinkButton>}
      </div>
      {state.trips.length === 0 ? (
        <div className="empty">
          <span className="empty-icon"><Luggage size={24} strokeWidth={1.75} aria-hidden /></span>
          <h2>{t('home.empty')}</h2>
          <p>{t('home.emptyText')}</p>
          <LinkButton variant="primary" icon={Plus} href={href('new')}>{t('home.create')}</LinkButton>
        </div>
      ) : (
        <ul className="trip-grid">
          {state.trips.map((trip) => {
            const invited = trip.members.length > 0 && !trip.saved
            return (
              <li key={trip.id}>
                <a className="trip-card" href={href(trip.saved ? 'trip' : invited ? 'signup' : 'draft', trip.id)}>
                  <h2>{destinationName(trip.destination, lang)}</h2>
                  <p>{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</p>
                  {!trip.saved && <Badge tone="warning">{t('home.unsaved')}</Badge>}
                </a>
              </li>
            )
          })}
        </ul>
      )}
      {online && (
        <div className="reset">
          {state.user ? (
            <>
              <p>{t('home.signedIn', { email: state.user.email })}</p>
              <Button variant="ghost" onClick={() => void signOut()}>{t('home.signOut')}</Button>
            </>
          ) : (
            <LinkButton variant="ghost" href={href('signin')}>{t('home.signIn')}</LinkButton>
          )}
        </div>
      )}
      {hasData && !(online && state.user) && (
        <div className="reset">
          {asking ? (
            <>
              <p>{t('home.resetAsk')}</p>
              <Button variant="danger" onClick={() => { update((s) => ({ lang: s.lang, user: null, style: null, trips: [] })); setAsking(false) }}>
                {t('home.resetYes')}
              </Button>
              <Button variant="ghost" autoFocus onClick={() => setAsking(false)}>{t('home.resetNo')}</Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setAsking(true)}>{t('home.reset')}</Button>
          )}
        </div>
      )}
    </Layout>
  )
}
