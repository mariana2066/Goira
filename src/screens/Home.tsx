import { ArrowRight, ArrowUpRight, Compass, MapPin, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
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

/** How long a place stays before the next one takes over, and how long the change itself takes (the same as in app.css). */
const STAY = 5000
const FADE = 900

/** The name in the place button. The names roll like a counter, and the width follows the one on show, so the button itself is never stretched and its corners stay as they are. */
function PlaceNames({ names, at }: { names: string[]; at: number }) {
  const items = useRef<(HTMLSpanElement | null)[]>([])
  const [width, setWidth] = useState<number>()
  const text = names.join()
  useLayoutEffect(() => {
    const measure = () => setWidth(Math.ceil(items.current[at]?.getBoundingClientRect().width ?? 0) || undefined)
    measure()
    // The font may come later than the page.
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    if (items.current[at]) watch.observe(items.current[at])
    return () => watch.disconnect()
  }, [at, text])
  return (
    <span className="banner-place-names" style={{ width }}>
      {names.map((name, i) => (
        <span key={i} ref={(node) => { items.current[i] = node }} className={i === at ? undefined : i < at ? 'above' : 'below'} aria-hidden={i !== at || undefined}>{name}</span>
      ))}
    </span>
  )
}

/** The wide pictures under the form: three places that follow one another, each with a way to its guide. The text stays, the places change. */
function Banner() {
  const { t, lang } = useStore()
  const [at, setAt] = useState(0)
  /** Where the terracotta drop came from, so that it stretches the right way. */
  const [drop, setDrop] = useState({ at: 0, from: 0 })
  if (drop.at !== at) setDrop({ at, from: drop.at })
  const videos = useRef<(HTMLVideoElement | null)[]>([])
  const [stopped, setStopped] = useState(wantsStill)
  const all = BANNER_SLIDES.length
  const view = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(true)
  /** Someone is going through the banner with the keyboard: nothing should change under their fingers. */
  const [held, setHeld] = useState(false)
  const touch = useRef({ x: 0, y: 0 })
  /** The mouse button is down on the picture: it may be a drag to another place. */
  const [dragging, setDragging] = useState(false)
  /** The mouse moved while it was down, so the click that ends the drag is not a click. */
  const dragged = useRef(false)
  const name = (id: string) => pick(id).map((place) => `${place[lang]}, ${place.country?.[lang]}`)[0]

  // Only the place on screen plays. The one before it keeps moving until it has faded out.
  useEffect(() => {
    const others = videos.current.filter((_, i) => i !== at)
    if (stopped) videos.current.forEach((video) => video?.pause())
    // A browser may refuse to start it by itself, for example to save power: then a click starts it.
    else videos.current[at]?.play().catch((error: Error) => error.name === 'NotAllowedError' && setStopped(true))
    const rest = () =>
      others.forEach((video) => {
        if (!video || video.paused) return
        video.pause()
        // Too little left for the next turn: it starts again while nobody sees it, so the join of its loop isn't shown.
        if (video.duration - video.currentTime < (STAY + 2 * FADE) / 1000) video.currentTime = 0
      })
    const timer = setTimeout(rest, FADE)
    return () => clearTimeout(timer)
  }, [at, stopped])
  useEffect(() => () => videos.current.forEach((video) => video?.pause()), [])

  // Scrolled out of sight, the pictures wait.
  useEffect(() => {
    if (!view.current || typeof IntersectionObserver === 'undefined') return
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.25 })
    watch.observe(view.current)
    return () => watch.disconnect()
  }, [])
  // The next place comes by itself until someone stops the pictures with a click or Space.
  useEffect(() => {
    if (stopped || held || dragging || !seen) return
    const timer = setInterval(() => document.hidden || setAt((at + 1) % all), STAY)
    return () => clearInterval(timer)
  }, [at, all, stopped, held, dragging, seen])

  const go = useCallback((step: number) => setAt((now) => (now + step + all) % all), [all])

  // Two fingers sideways on a trackpad. One swipe sends many events, and goes on by inertia after the fingers are up: it still turns one place.
  useEffect(() => {
    const box = view.current
    if (!box) return
    let sum = 0, last = 0, turned = 0, before = 0
    const wheel = (event: WheelEvent) => {
      const x = event.deltaX * (event.deltaMode === 1 ? 16 : 1)
      if (Math.abs(x) <= Math.abs(event.deltaY)) return
      // Otherwise the browser takes the swipe for "back".
      event.preventDefault()
      const now = event.timeStamp
      const pushedAgain = now - turned > 500 && Math.abs(x) > 2 * Math.abs(before) + 4
      if (now - last > 150 || (turned && pushedAgain)) sum = turned = 0
      last = now
      before = x
      if (turned) return
      sum += x
      if (Math.abs(sum) < 50) return
      turned = now
      go(sum > 0 ? 1 : -1)
    }
    box.addEventListener('wheel', wheel, { passive: false })
    return () => box.removeEventListener('wheel', wheel)
  }, [go])

  /** The mouse may be let go anywhere on the page, so the end of the drag is awaited on the window. */
  const drag = (start: ReactPointerEvent) => {
    if (start.pointerType !== 'mouse' || start.button !== 0) return
    dragged.current = false
    setDragging(true)
    const move = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 8) dragged.current = true
    }
    const end = (event: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      setDragging(false)
      const x = event.clientX - start.clientX
      if (event.type === 'pointerup' && Math.abs(x) > 40 && Math.abs(x) > Math.abs(event.clientY - start.clientY)) go(x < 0 ? 1 : -1)
      // The click comes right after this event, if at all.
      setTimeout(() => { dragged.current = false })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  return (
    <section className="banner" aria-labelledby="banner-title">
      <div className="banner-view" ref={view} onFocus={(event) => setHeld(event.target.matches(':focus-visible'))} onBlur={() => setHeld(false)} onKeyDown={(event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
        if (!step) return
        event.preventDefault()
        go(step)
      }}>
        <div
          className={dragging ? 'banner-track dragging' : 'banner-track'}
          onPointerDown={drag}
          onTouchStart={({ touches }) => { touch.current = { x: touches[0].clientX, y: touches[0].clientY } }}
          onTouchEnd={({ changedTouches }) => {
            const { x, y } = touch.current
            const moved = changedTouches[0].clientX - x
            if (Math.abs(moved) > 40 && Math.abs(moved) > Math.abs(changedTouches[0].clientY - y)) go(moved < 0 ? 1 : -1)
          }}
        >
          {BANNER_SLIDES.map((slide, i) => {
            const look = { '--focus': `${slide.focus}%`, '--top': typeof slide.top === 'number' ? `${slide.top}%` : slide.top } as CSSProperties
            const near = i === at || (seen && i === (at + 1) % all)
            return (
              <div key={slide.id} className={i === at ? 'banner-slide now' : 'banner-slide'} aria-hidden>
                <video ref={(node) => { videos.current[i] = node }} className="photo" poster={slide.src} muted loop playsInline preload={near && !stopped ? 'auto' : 'none'} tabIndex={-1} style={look}>
                  <source media="(max-width: 48rem)" src={slide.video.small} />
                  <source src={slide.video.src} />
                </video>
              </div>
            )
          })}
          <button type="button" className="banner-toggle" aria-label={t(stopped ? 'start.play' : 'start.pause')} onClick={() => dragged.current || setStopped(!stopped)} />
        </div>
        <a className="banner-place" href={href('guide', BANNER_SLIDES[at].id)}>
          <MapPin key={at} className={drop.at === drop.from ? undefined : 'hop'} size={20} strokeWidth={1.5} aria-hidden />
          <PlaceNames names={BANNER_SLIDES.map((slide) => name(slide.id) ?? '')} at={at} />
          <span className="banner-place-arrow"><ArrowUpRight size={20} strokeWidth={1.5} aria-hidden /></span>
        </a>
        <div className="banner-dots" role="group" aria-label={t('start.places')} style={{ '--at': at, '--all': all } as CSSProperties}>
          {BANNER_SLIDES.map((slide, i) => (
            <button key={slide.id} type="button" aria-label={t('start.placeNow', { n: i + 1, all, place: name(slide.id) ?? '' })} aria-current={i === at || undefined} onClick={() => setAt(i)} />
          ))}
          <span className={at < drop.from ? 'banner-drop leftward' : 'banner-drop'} aria-hidden>
            {/* A new key plays the pinch again at every change. */}
            <span key={at} className={drop.at === drop.from ? undefined : 'flow'} />
          </span>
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
          <Title>{t('start.plan')} <em>{t('start.trip')}</em></Title>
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
