import { useEffect, useRef } from 'react'
import { Layout } from './components/Layout'
import { LinkButton, Title } from './components/ui'
import { href, parseRoute, useHash, type Page } from './router'
import { Bookings } from './screens/Bookings'
import { DraftPlan } from './screens/DraftPlan'
import { Friends } from './screens/Friends'
import { Join } from './screens/Join'
import { Language } from './screens/Language'
import { Review } from './screens/Review'
import { SignUp } from './screens/SignUp'
import { Style } from './screens/Style'
import { TripForm } from './screens/TripForm'
import { Trips } from './screens/Trips'
import { TripSpace } from './screens/TripSpace'
import { useStore } from './store'

const NEEDS_ACCOUNT: Page[] = ['style', 'bookings', 'review', 'friends', 'trip']

export function App() {
  const { state, lang, t, loading } = useStore()
  const hash = useHash()
  const { page, id } = parseRoute(hash)
  const view = state.lang ? hash : 'language'

  const shown = useRef(view)
  useEffect(() => {
    const title = document.querySelector<HTMLElement>('[data-page-title]')
    document.title = title ? `${title.textContent} · Goira` : 'Goira'
    if (shown.current === view) return
    shown.current = view
    window.scrollTo(0, 0)
    title?.focus({ preventScroll: true })
  }, [view, lang])

  if (!state.lang) return <Language />
  if (page === 'join') return <Join code={id} />
  if (page === 'signin') return <SignUp key="signin" />
  if (page === 'trips' || (page === 'start' && state.trips.length > 0)) return <Trips />
  if (page === 'new' || page === 'start') return <TripForm key="new" />

  const trip = state.trips.find((x) => x.id === id)
  if (!trip && loading) {
    return (
      <Layout>
        <Title>{t('app.loading')}</Title>
      </Layout>
    )
  }
  if (!trip) {
    return (
      <Layout>
        <Title>{t('app.notFound')}</Title>
        <p className="lead">{t('app.notFoundText')}</p>
        <LinkButton variant="primary" size="l" href={href('trips')}>{t('app.toTrips')}</LinkButton>
      </Layout>
    )
  }
  if (page === 'signup' || (NEEDS_ACCOUNT.includes(page) && (!state.user || !trip.saved))) {
    // The letter link has already saved the trip, perhaps in another tab.
    if (state.user && trip.saved) return <TripSpace key={id} trip={trip} />
    return <SignUp key={id} trip={trip} />
  }
  switch (page) {
    case 'edit': return <TripForm key={id} trip={trip} />
    case 'style': return <Style key={id} trip={trip} />
    case 'bookings': return <Bookings key={id} trip={trip} />
    case 'review': return <Review key={id} trip={trip} />
    case 'friends': return <Friends key={id} trip={trip} />
    case 'trip': return <TripSpace key={id} trip={trip} />
    default: return <DraftPlan key={id} trip={trip} />
  }
}
