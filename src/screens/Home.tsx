import { ArrowRight, Search, Sparkles } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Artwork } from '../components/Artwork'
import { GuideCards, TripCards } from '../components/Cards'
import { Layout } from '../components/Layout'
import { Button, LinkButton, Title } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { parseTrip } from '../lib/parseTrip'
import { readParams } from '../lib/tripValues'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'

const SHOWN = 3
const EXAMPLES = ['trip.example1', 'trip.example2', 'trip.example3'] as const

/** The start of the app, for guests and for people with an account. */
export function Home() {
  const { state, t, lang, update } = useStore()
  const [text, setText] = useState('')
  const [words, setWords] = useState('')
  const [busy, setBusy] = useState(false)
  const id = useId()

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
      <div className="home-hero">
        <form className="home-text" onSubmit={plan}>
          <Title>{t('start.title')}</Title>
          <p id={`${id}-lead`}>{t('start.lead')} {!state.user && t('start.guest')}</p>
          <div className="composer">
            <textarea
              className="input"
              rows={3}
              maxLength={1000}
              aria-label={t('trip.prompt')}
              aria-describedby={`${id}-lead`}
              placeholder={t('trip.promptPlaceholder')}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" variant="primary" icon={Sparkles} aria-disabled={busy}>{t(busy ? 'trip.busy' : 'start.submit')}</Button>
          </div>
          <div className="examples">
            <p id={`${id}-examples`}>{t('trip.examples')}</p>
            <ul aria-labelledby={`${id}-examples`}>
              {EXAMPLES.map((key) => (
                <li key={key}><button type="button" className="example" onClick={() => setText(t(key))}>{t(key)}</button></li>
              ))}
            </ul>
          </div>
        </form>
        <div className="home-art"><Artwork /></div>
      </div>

      {state.trips.length > 0 && (
        <section className="block" aria-labelledby={`${id}-trips`}>
          <div className="card-head">
            <h2 id={`${id}-trips`}>{t('start.continue')}</h2>
            <LinkButton variant="ghost" href={href('trips')}>{t('start.allTrips')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>
          </div>
          <TripCards trips={state.trips.slice(0, SHOWN)} heading="h3" />
        </section>
      )}

      <section className="block" aria-labelledby={`${id}-guides`}>
        <div className="card-head">
          <h2 id={`${id}-guides`}>{t('start.guides')}</h2>
          <LinkButton variant="ghost" href={href('inspiration')}>{t('start.allGuides')}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></LinkButton>
        </div>
        <form
          className="search-form"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            go('search', words.trim())
          }}
        >
          <input className="input" type="search" maxLength={80} aria-label={t('start.search')} placeholder={t('start.search')} value={words} onChange={(event) => setWords(event.target.value)} />
          <Button type="submit" icon={Search}>{t('start.searchButton')}</Button>
        </form>
        <GuideCards guides={GUIDES.slice(0, SHOWN)} heading="h3" />
      </section>
    </Layout>
  )
}
