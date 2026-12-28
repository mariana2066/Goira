import { ArrowRight, ArrowUpRight, Compass, MapPin, Pause, Play, Sparkles, Sun } from 'lucide-react'
import { useId, useRef, useState, type CSSProperties } from 'react'
import { GuideCards, NewTripCard, TripCard, nextTrip } from '../components/Cards'
import { Layout } from '../components/Layout'
import { TripIdeas } from '../components/TripIdeas'
import { TripStarter } from '../components/TripStarter'
import { LinkButton, Title } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { BANNER_SLIDES } from '../lib/photos'
import { href } from '../router'
import { useStore } from '../store'

const pick = (...ids: string[]) => ids.flatMap((id) => GUIDES.find((x) => x.id === id) ?? [])
const SHOWN = pick('amalfi', 'carpathians', 'paris')

/** Whether the person asked their device for less motion or for less data. */
const wantsStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData

/** The wide picture under the form: one of three places, each with a way to its guide. */
function Banner() {
  const { t, lang } = useStore()
  const [at, setAt] = useState(0)
  const slide = BANNER_SLIDES[at]
  const [place] = pick(slide.id)
  const video = useRef<HTMLVideoElement>(null)
  const [still] = useState(wantsStill)
  const [playing, setPlaying] = useState(false)
  const look = { '--focus': `${slide.focus}%`, '--top': `${slide.top}%` } as CSSProperties
  const two = (n: number) => String(n).padStart(2, '0')
  return (
    <section className="banner" aria-labelledby="banner-title">
      {slide.video ? (
        <video ref={video} className="photo" src={slide.video} poster={slide.src} muted loop playsInline autoPlay={!still} preload={still ? 'none' : 'auto'} aria-hidden tabIndex={-1} style={look} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      ) : (
        <img className="photo" src={slide.src} alt="" decoding="async" style={look} />
      )}
      <div className="banner-text">
        <p className="eyebrow"><Compass size={16} strokeWidth={1.75} aria-hidden />{t('start.curiosity')}</p>
        <h2 id="banner-title">{t('start.story1')} <em>{t('start.story2')}</em></h2>
        <p>{t('start.storyLead')}</p>
        <div className="banner-controls">
          <button type="button" className="banner-count" aria-label={t('start.nextPlace', { n: at + 1, all: BANNER_SLIDES.length })} onClick={() => setAt((at + 1) % BANNER_SLIDES.length)}>
            {two(at + 1)} <span>/ {two(BANNER_SLIDES.length)}</span>
          </button>
          {slide.video && (
            <button type="button" className="banner-play" aria-label={t(playing ? 'start.pause' : 'start.play')} onClick={() => (playing ? video.current?.pause() : void video.current?.play().catch(() => {}))}>
              {playing ? <Pause size={16} strokeWidth={1.75} aria-hidden /> : <Play size={16} strokeWidth={1.75} aria-hidden />}
            </button>
          )}
        </div>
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

      <Banner />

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
