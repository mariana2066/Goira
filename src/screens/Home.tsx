import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Compass, MapPin, Pause, Play, Sparkles } from 'lucide-react'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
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

/** The wide pictures under the form: three places to leaf through, each with a way to its guide. The text stays, the places move. */
function Banner() {
  const { t, lang } = useStore()
  const [at, setAt] = useState(0)
  const track = useRef<HTMLUListElement>(null)
  /** The place that a button is scrolling to. Until it is there, the places on the way don't count. */
  const goal = useRef<number | null>(null)
  const videos = useRef<(HTMLVideoElement | null)[]>([])
  const [stopped, setStopped] = useState(wantsStill)
  const all = BANNER_SLIDES.length
  const two = (n: number) => String(n).padStart(2, '0')
  const name = (id: string) => pick(id).map((place) => `${place[lang]}, ${place.country?.[lang]}`)[0]

  // A video plays only while its place is in view and nobody has stopped it.
  useEffect(() => {
    // A browser may refuse to start it by itself, for example to save power: then the button offers to play.
    const video = stopped ? null : videos.current[at]
    video?.play().catch((error: Error) => error.name === 'NotAllowedError' && setStopped(true))
    return () => video?.pause()
  }, [at, stopped])

  const go = (step: number) => {
    const next = (at + step + all) % all
    const list = track.current
    goal.current = next
    setAt(next)
    list?.scrollTo({ left: next * list.clientWidth, behavior: wantsStill() ? 'auto' : 'smooth' })
  }
  const scrolled = () => {
    const list = track.current
    if (!list?.clientWidth) return
    const seen = Math.round(list.scrollLeft / list.clientWidth)
    if (goal.current === null) setAt(seen)
    else if (Math.abs(list.scrollLeft - goal.current * list.clientWidth) < 2) goal.current = null
  }
  const byHand = () => { goal.current = null }

  return (
    <section className="banner" aria-labelledby="banner-title">
      <div className="banner-view" onKeyDown={(event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
        if (!step) return
        event.preventDefault()
        go(step)
      }}>
        <ul className="banner-track" ref={track} onScroll={scrolled} onTouchStart={byHand} onWheel={byHand}>
          {BANNER_SLIDES.map((slide, i) => {
            const look = { '--focus': `${slide.focus}%`, '--top': typeof slide.top === 'number' ? `${slide.top}%` : slide.top } as CSSProperties
            return (
              <li key={slide.id} inert={i !== at}>
                {slide.video ? (
                  <video ref={(node) => { videos.current[i] = node }} className="photo" poster={slide.src} muted loop playsInline preload={stopped || i !== at ? 'none' : 'auto'} aria-hidden tabIndex={-1} style={look}>
                    <source media="(max-width: 48rem)" src={slide.video.small} />
                    <source src={slide.video.src} />
                  </video>
                ) : (
                  <img className="photo" src={slide.src} alt="" decoding="async" style={look} />
                )}
                <a className="banner-place" href={href('guide', slide.id)}>
                  <MapPin size={20} strokeWidth={1.5} aria-hidden />
                  {name(slide.id)}
                  <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden />
                </a>
              </li>
            )
          })}
        </ul>
        <div className="banner-controls" role="group" aria-label={t('start.places')}>
          <button type="button" aria-label={t('start.prevPlace')} onClick={() => go(-1)}><ChevronLeft size={20} strokeWidth={1.5} aria-hidden /></button>
          <span className="banner-count" aria-hidden>{two(at + 1)} <span>/ {two(all)}</span></span>
          <button type="button" aria-label={t('start.nextPlace')} onClick={() => go(1)}><ChevronRight size={20} strokeWidth={1.5} aria-hidden /></button>
          {BANNER_SLIDES[at].video && (
            <button type="button" className="banner-play" aria-label={t(stopped ? 'start.play' : 'start.pause')} onClick={() => setStopped(!stopped)}>
              {stopped ? <Play size={16} strokeWidth={1.75} aria-hidden /> : <Pause size={16} strokeWidth={1.75} aria-hidden />}
            </button>
          )}
          <span className="sr-only" aria-live="polite">{t('start.placeNow', { n: at + 1, all, place: name(BANNER_SLIDES[at].id) ?? '' })}</span>
        </div>
      </div>
      <div className="banner-text">
        <p className="eyebrow"><Compass size={16} strokeWidth={1.75} aria-hidden />{t('start.curiosity')}</p>
        <h2 id="banner-title">{t('start.story1')} <em>{t('start.story2')}</em></h2>
        <p>{t('start.storyLead')}</p>
      </div>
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
