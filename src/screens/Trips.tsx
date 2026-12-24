import { Luggage, Plus } from 'lucide-react'
import { useState } from 'react'
import { TripCards } from '../components/Cards'
import { Layout } from '../components/Layout'
import { Button, LinkButton, Title } from '../components/ui'
import { href } from '../router'
import { useStore } from '../store'

export function Trips() {
  const { state, t, update, online } = useStore()
  const [asking, setAsking] = useState(false)
  const hasData = state.trips.length > 0 || state.user !== null
  return (
    <Layout wide>
      <Title>{t('home.title')}</Title>
      {state.trips.length === 0 ? (
        <div className="empty">
          <span className="empty-icon"><Luggage size={24} strokeWidth={1.75} aria-hidden /></span>
          <h2>{t('home.empty')}</h2>
          <p>{t('home.emptyText')}</p>
          <LinkButton variant="primary" icon={Plus} href={href('new')}>{t('home.create')}</LinkButton>
        </div>
      ) : (
        <TripCards trips={state.trips} />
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
