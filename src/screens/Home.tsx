import { ArrowDown, ArrowRight, ArrowUpRight, Compass, MapPin, Sparkles, Sun } from 'lucide-react'
import { useId, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { GuideCards, NewTripCard, TripCard, nextTrip } from '../components/Cards'
import { Layout } from '../components/Layout'
import { TripIdeas } from '../components/TripIdeas'
import { Alert, Button, LinkButton, TextField, Title, focusFirstError } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { BANNER_PHOTOS } from '../lib/photos'
import { EMPTY, toParams, validate, type Errors } from '../lib/tripValues'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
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
  const { state, t, update, loading } = useStore()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')
  const id = useId()
  // While the account loads, a returning person must not be greeted as a new one.
  const first = state.trips.length === 0 && !(loading && state.user)

  /** Only the three fields that a first plan needs. The rest can be added in the trip's details. */
  const field = (name: 'destination' | 'start' | 'end') => {
    const error = errors[name]
    return {
      value: values[name],
      error: error && t(error),
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.target
        setValues((all) => ({ ...all, [name]: value }))
        setErrors(({ [name]: _, ...rest }) => rest)
      },
    }
  }

  async function plan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'busy') return
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError(event.currentTarget)
    setStatus('busy')
    try {
      const trip = await newTrip(toParams(values))
      update((s) => ({ ...s, trips: [trip, ...s.trips] }))
      go('draft', trip.id)
    } catch {
      setStatus('failed')
    }
  }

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
          <p className="aside-note">{t('start.small')}<ArrowDown size={20} strokeWidth={1.5} aria-hidden /></p>
        </div>
        <form className="trip-line" noValidate onSubmit={plan}>
          <TextField label={t('trip.destination')} icon={MapPin} placeholder={t('start.placeholder')} maxLength={80} required autoComplete="off" {...field('destination')} />
          <TextField label={t('trip.start')} note={t('trip.optional')} type="date" {...field('start')} />
          <TextField label={t('trip.end')} note={t('trip.optional')} type="date" min={values.start || undefined} {...field('end')} />
          <Button type="submit" variant="primary" size="l" aria-disabled={status === 'busy'}>
            {t(status === 'busy' ? 'trip.busy' : 'trip.submit')}
            <ArrowRight size={20} strokeWidth={1.5} aria-hidden />
          </Button>
        </form>
        <div role="alert">{status === 'failed' && <Alert tone="error">{t('trip.fail')}</Alert>}</div>
        <p className="own-words">
          {t('start.notSure')}
          <a href={href('new', values.destination.trim())}>
            <Sparkles size={20} strokeWidth={1.5} aria-hidden />{t('start.ownWords')}<ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
          </a>
        </p>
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
