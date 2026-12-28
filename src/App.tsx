import { useEffect, useRef } from 'react'
import { Layout } from './components/Layout'
import { LinkButton, Title } from './components/ui'
import { GUIDES } from './lib/guides'
import { href, parseRoute, useHash, type Page } from './router'
import { Bookings } from './screens/Bookings'
import { DraftPlan } from './screens/DraftPlan'
import { Friends } from './screens/Friends'
import { GuidePage } from './screens/GuidePage'
import { Home } from './screens/Home'
import { Inspiration } from './screens/Inspiration'
import { Join } from './screens/Join'
import { Planned } from './screens/Planned'
import { Profile } from './screens/Profile'
import { Review } from './screens/Review'
import { Saved } from './screens/Saved'
import { SearchPage } from './screens/SearchPage'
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

  const shown = useRef(hash)
  useEffect(() => {
    const title = document.querySelector<HTMLElement>('[data-page-title]')
    document.title = title ? `${title.textContent} · Goira` : 'Goira'
    if (shown.current === hash) return
    shown.current = hash
    window.scrollTo(0, 0)
    title?.focus({ preventScroll: true })
  }, [hash, lang])

  switch (page) {
    case 'start': return <Home />
    case 'inspiration': return <Inspiration />
    case 'trips': return <Trips />
    case 'search': return <SearchPage key={id} words={id} />
    case 'saved': return <Saved />
    case 'assistant':
    case 'chat':
    case 'notifications': return <Planned page={page} />
    case 'profile': return <Profile />
    case 'join': return <Join code={id} />
    case 'signin': return <SignUp key="signin" />
    case 'new': return <TripForm key={`new-${id}`} prompt={id} />
  }
  if (page === 'style' && !id) return state.user ? <Style /> : <Profile />
  const guide = page === 'guide' && GUIDES.find((x) => x.id === id)
  if (guide) return <GuidePage guide={guide} />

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
    // Saved already, perhaps in another tab.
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
