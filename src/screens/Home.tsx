import { ArrowRight, Search, Sparkles } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { GuideCards, TripRows } from '../components/Cards'
import { Layout } from '../components/Layout'
import { PhotoFan } from '../components/Photo'
import { Button, IconButton, LinkButton, Title } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { parseTrip } from '../lib/parseTrip'
import { readParams } from '../lib/tripValues'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'

const TRIPS = 3
const GUIDES_SHOWN = 4
const EXAMPLES = ['trip.example1', 'trip.example2', 'trip.example3'] as const

/** The start of the app, for guests and for people with an account. */
export function Home() {
  const { state, t, lang, update, loading } = useStore()
  const [text, setText] = useState('')
  const [words, setWords] = useState('')
  const [busy, setBusy] = useState(false)
  const id = useId()
  // While the account loads, a returning person must not be greeted as a new one.
  const first = state.trips.length === 0 && !(loading && state.user)

  async function plan(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    // Without a destination, or with dates that don't work, the form asks for what is missing.
    const params = readParams(parseTrip(text, lang))
    if (!params) return go('new', text.trim())
    setBusy(true)
    try {
      const trip = await newTrip(params)
      update((s) => ({ ...s, trips: [trip, ...s.trips] }))
      go('draft', trip.id)
    } catch {
      go('new', text.trim())
    }
  }

  return (
    <Layout wide>
      <form className="home-hero" onSubmit={plan}>
        {first && <PhotoFan />}
        {state.user?.name && <p className="hint">{t(first ? 'start.welcome' : 'start.hello', { name: state.user.name })}</p>}
        <Title>{t(first ? 'start.firstTitle' : 'start.title')} <em>{t(first ? 'start.firstAccent' : 'start.titleAccent')}</em></Title>
        <p className="hint" id={`${id}-lead`}>{t(first ? 'start.firstLead' : 'start.lead')} {!state.user && t('start.guest')}</p>
        <div className="composer">
          <Sparkles size={20} strokeWidth={1.5} aria-hidden />
          <textarea
            className="input"
            rows={1}
            maxLength={1000}
            aria-label={t('trip.prompt')}
            aria-describedby={`${id}-lead`}
            placeholder={t('start.placeholder')}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter starts a new line. Enter that ends an IME word does neither.
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }}
          />
          <Button type="submit" variant="primary" aria-disabled={busy}>{t(busy ? 'trip.busy' : 'start.submit')}</Button>
        </div>
        <ul className="examples-row" aria-label={t('trip.examples')}>
          {EXAMPLES.map((key) => (
            <li key={key}><button type="button" className="example" onClick={() => setText(t(key))}>{t(key)}</button></li>
          ))}
        </ul>
      </form>

      {state.trips.length > 0 && (
        <section className="block" aria-labelledby={`${id}-trips`}>
          <div className="card-head">
            <h2 id={`${id}-trips`}>{t('start.continue')}</h2>
            <LinkButton variant="ghost" href={href('trips')}>{t('start.allTrips')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>
          </div>
          <TripRows trips={state.trips.slice(0, TRIPS)} />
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
