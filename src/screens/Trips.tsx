import { ArrowRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { NewTripCard, TripCard } from '../components/Cards'
import { Layout } from '../components/Layout'
import { PhotoFan } from '../components/Photo'
import { Button, LinkButton, Title } from '../components/ui'
import { href } from '../router'
import { useStore } from '../store'

export function Trips() {
  const { state, t, update, online, loading } = useStore()
  const [asking, setAsking] = useState(false)
  const hasData = state.trips.length > 0 || state.user !== null
  return (
    <Layout wide>
      <Title>{t('home.title')}</Title>
      {state.trips.length === 0 && loading && state.user ? (
        <p role="status">{t('app.loading')}</p>
      ) : state.trips.length === 0 ? (
        <div className="empty">
          <PhotoFan />
          <h2>{t('home.empty')}</h2>
          <p>{t('home.emptyText')}</p>
          <LinkButton variant="primary" size="l" icon={Plus} href={href('new')}>{t('home.createFirst')}</LinkButton>
          <LinkButton variant="ghost" href={href('inspiration')}>{t('home.fromGuide')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>
        </div>
      ) : (
        <ul className="trip-grid">
          {state.trips.map((trip) => <li key={trip.id}><TripCard trip={trip} /></li>)}
          <li><NewTripCard /></li>
        </ul>
      )}
      {hasData && !(online && state.user) && (
        <div className="reset">
          {asking ? (
            <>
              <p>{t('home.resetAsk')}</p>
              <Button variant="danger" onClick={() => { update((s) => ({ lang: s.lang, user: null, style: null, trips: [], saved: [] })); setAsking(false) }}>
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
