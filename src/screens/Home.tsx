import { ArrowRight, ArrowUpRight, Compass, MapPin, Sparkles, Sun } from 'lucide-react'
import { useId, useState, type CSSProperties } from 'react'
import { GuideCards, NewTripCard, TripCard, nextTrip } from '../components/Cards'
import { Layout } from '../components/Layout'
import { TripIdeas } from '../components/TripIdeas'
import { TripStarter } from '../components/TripStarter'
import { LinkButton, Title } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { BANNER_PHOTOS } from '../lib/photos'
import { href } from '../router'
import { useStore } from '../store'

const pick = (...ids: string[]) => ids.flatMap((id) => GUIDES.find((x) => x.id === id) ?? [])
const SHOWN = pick('amalfi', 'carpathians', 'paris')

/** The photo at the top of the page: one of three places, each with a way to its guide. */
function Banner() {
  const { t, lang } = useStore()
  const [at, setAt] = useState(0)
  const photo = BANNER_PHOTOS[at]
  const [place] = pick(photo.id)
  const two = (n: number) => String(n).padStart(2, '0')
  return (
    <section className="banner" aria-labelledby="banner-title">
      <img className="photo" src={photo.src} alt="" decoding="async" style={{ '--focus': `${photo.focus}%`, '--top': `${photo.top}%` } as CSSProperties} />
      <div className="banner-text">
        <p className="eyebrow"><Compass size={16} strokeWidth={1.75} aria-hidden />{t('start.curiosity')}</p>
        <h2 id="banner-title">{t('start.story1')} <em>{t('start.story2')}</em></h2>
        <p>{t('start.storyLead')}</p>
        <button type="button" className="banner-count" aria-label={t('start.nextPlace', { n: at + 1, all: BANNER_PHOTOS.length })} onClick={() => setAt((at + 1) % BANNER_PHOTOS.length)}>
          {two(at + 1)} <span>/ {two(BANNER_PHOTOS.length)}</span>
        </button>
      </div>
      <a className="banner-place" href={href('guide', place.id)}>
        <MapPin size={20} strokeWidth={1.5} aria-hidden />
        {place[lang]}, {place.country?.[lang]}
        <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden />
      </a>
    </section>
  )
}

/** The start of the app, for guests and for people with an account. */
export function Home() {
  const { state, t, loading } = useStore()
  const id = useId()
  // While the account loads, a returning person must not be greeted as a new one.
  const first = state.trips.length === 0 && !(loading && state.user)

  return (
    <Layout wide>
      <div className="intro">
        <div>
          <p className="eyebrow dotted">{t('start.eyebrow')}</p>
          <Title>{t('start.title')} <em>{t(first ? 'start.first' : 'start.next')}</em></Title>
          <p className="lead">{t('start.lead')}</p>
        </div>
        <p className="aside">
          <Sun size={24} strokeWidth={1.5} aria-hidden />
          <span>{t('start.waiting1')} <span>{t('start.waiting2')}</span></span>
        </p>
      </div>

      <Banner />

      <section className="escape" aria-labelledby={`${id}-escape`}>
        <div className="escape-head">
          <span className="round-icon"><Sparkles size={24} strokeWidth={1.5} aria-hidden /></span>
          <div>
            <h2 id={`${id}-escape`}>{t('start.escape')}</h2>
            <p>{t('start.escapeLead')}</p>
          </div>
        </div>
        <TripStarter />
      </section>

      <section className="block" aria-labelledby={`${id}-trips`}>
        <div className="section-head">
          <div>
            <h2 id={`${id}-trips`}>{t(first ? 'start.begin' : 'start.continue')}</h2>
            <p>{t(first ? 'start.beginLead' : 'start.continueLead')}</p>
          </div>
          {!first && <LinkButton variant="ghost" href={href('trips')}>{t('start.allTrips')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>}
        </div>
        <div className="trip-pair">
          {state.trips.length > 0 && <TripCard trip={nextTrip(state.trips)} heading="h3" />}
          <NewTripCard first={first} />
        </div>
      </section>

      <section className="block" aria-labelledby={`${id}-guides`}>
        <div className="section-head">
          <div>
            <p className="eyebrow">{t('start.inspiration')}</p>
            <h2 id={`${id}-guides`}>{t('start.guides')}</h2>
          </div>
          <a className="aside-note" href={href('inspiration')}>{t('start.worth')}<Compass size={20} strokeWidth={1.5} aria-hidden /></a>
        </div>
        <GuideCards guides={SHOWN} heading="h3" />
      </section>

      <TripIdeas />
    </Layout>
  )
}
