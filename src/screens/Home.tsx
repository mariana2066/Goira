import { ArrowRight, Search } from 'lucide-react'
import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { GuideCards, NextTrip, TripRows, nextTrip } from '../components/Cards'
import { Layout } from '../components/Layout'
import { Alert, Button, IconButton, LinkButton, TextField, Title, focusFirstError } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { EMPTY, toParams, validate, type Errors } from '../lib/tripValues'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'

const TRIPS = 3
const GUIDES_SHOWN = 4

/** The start of the app, for guests and for people with an account. */
export function Home() {
  const { state, t, update, loading } = useStore()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [words, setWords] = useState('')
  const id = useId()
  // While the account loads, a returning person must not be greeted as a new one.
  const first = state.trips.length === 0 && !(loading && state.user)

  const next = nextTrip(state.trips)
  const others = state.trips.filter((x) => x !== next).slice(0, TRIPS - 1)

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
      <form className="home-hero" noValidate onSubmit={plan}>
        <Title>{t('start.title')} <em>{t(first ? 'start.titleFirst' : 'start.titleNew')}</em></Title>
        <div className="plan-box">
          <TextField label={t('trip.destination')} placeholder={t('start.placeholder')} maxLength={80} required autoComplete="off" {...field('destination')} />
        </div>
        <div className="plan-box plan-dates">
          <TextField label={t('trip.start')} note={t('trip.optional')} type="date" {...field('start')} />
          <TextField label={t('trip.end')} note={t('trip.optional')} type="date" min={values.start || undefined} {...field('end')} />
        </div>
        <div role="alert">{status === 'failed' && <Alert tone="error">{t('trip.fail')}</Alert>}</div>
        <Button type="submit" variant="primary" size="l" aria-disabled={status === 'busy'}>{t(status === 'busy' ? 'trip.busy' : 'trip.submit')}</Button>
        <LinkButton variant="ghost" href={href('new', values.destination.trim())}>{t('start.ownWords')}</LinkButton>
      </form>

      {state.trips.length > 0 && (
        <section className="block" aria-labelledby={`${id}-trips`}>
          <div className="card-head">
            <h2 id={`${id}-trips`}>{t('start.continue')}</h2>
            <LinkButton variant="ghost" href={href('trips')}>{t('start.allTrips')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>
          </div>
          <div className="next-grid">
            <NextTrip trip={next} />
            {others.length > 0 && <TripRows trips={others} />}
          </div>
        </section>
      )}

      <section className="block" aria-labelledby={`${id}-guides`}>
        <div className="card-head">
          <h2 id={`${id}-guides`}>{t('start.guides')}</h2>
          <form
            className="inline-form search-form"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              go('search', words.trim())
            }}
          >
            <input className="input" type="search" maxLength={80} aria-label={t('start.search')} placeholder={t('start.search')} value={words} onChange={(event) => setWords(event.target.value)} />
            <IconButton type="submit" icon={Search} label={t('start.searchButton')} />
          </form>
          <LinkButton variant="ghost" href={href('inspiration')}>{t('start.allGuides')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>
        </div>
        <GuideCards guides={GUIDES.slice(0, GUIDES_SHOWN)} heading="h3" />
      </section>
    </Layout>
  )
}
