import { ChevronDown, Mic, Minus, Plus, Square } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { formatRange } from '../lib/dates'
import { DESTINATIONS } from '../lib/destinations'
import { toParams, validate } from '../lib/tripValues'
import { useSpeech } from '../lib/useSpeech'
import { useTripValues } from '../lib/useTripValues'
import { go } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'
import { Alert, Button, ErrorText, IconButton, TextField, focusFirstError } from './ui'

const MAX_TEXT = 2000
const MAX_PEOPLE = 50

/** The form on the home page: free text first, then where, when and who. The text fills the rows in as the person writes. */
export function TripStarter() {
  const { state, t, lang, update } = useStore()
  const { prompt, readPrompt, values, set, errors, setErrors } = useTripValues(lang)
  const [open, setOpen] = useState<'when' | 'who' | null>(null)
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')
  const id = useId()
  /** What stood in the box before the dictation began. */
  const written = useRef('')
  const speech = useSpeech(lang, (spoken) => readPrompt([written.current, spoken].filter(Boolean).join(' ').slice(0, MAX_TEXT)))

  const name = state.user?.name.trim().split(/\s+/)[0]
  const people = Number(values.people) || 0
  const dates = formatRange(values.start, values.end, lang)
  const dateError = errors.start ?? errors.end
  const ready = Boolean(prompt.trim() || values.destination.trim() || values.start || values.end || values.people.trim())

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || status === 'busy') return
    const found = validate(values)
    setErrors(found)
    if (found.start || found.end) setOpen('when')
    else if (found.people && !found.destination) setOpen('who')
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

  const row = (part: 'when' | 'who', label: string, value: string, empty: string) => (
    <button type="button" className="starter-row" aria-expanded={open === part} aria-controls={`${id}-${part}`} onClick={() => setOpen(open === part ? null : part)}>
      <span>{label}</span>
      <span className={value ? 'value' : 'value unset'}>{value || empty}</span>
      <ChevronDown size={20} strokeWidth={1.5} aria-hidden />
    </button>
  )

  return (
    <form className="starter" noValidate onSubmit={create}>
      <label className="starter-title" htmlFor={`${id}-text`}>{name ? t('starter.titleName', { name }) : t('starter.title')}</label>
      <div>
        <div className="starter-text">
          <textarea id={`${id}-text`} className="input" rows={4} maxLength={MAX_TEXT} placeholder={t('starter.placeholder')} aria-describedby={`${id}-count`} value={prompt} onChange={(event) => {
            speech.cancel()
            readPrompt(event.target.value)
          }} />
          {speech.supported && (
            <IconButton
              icon={speech.listening ? Square : Mic}
              label={t(speech.listening ? 'starter.micStop' : 'starter.mic')}
              className={speech.listening ? 'listening' : ''}
              onClick={() => {
                if (!speech.listening) written.current = prompt.trim()
                speech.toggle()
              }}
            />
          )}
        </div>
        <div className="starter-under">
          <p role="status">{speech.failed ? t('starter.micFail') : speech.listening ? t('starter.listening') : ''}</p>
          <p id={`${id}-count`}>{prompt.length}/{MAX_TEXT}</p>
        </div>
      </div>

      <div className="starter-details">
        <p className="starter-hint">{t('starter.details')}</p>
        <div>
          <div className="starter-row">
            <label htmlFor={`${id}-where`}>{t('starter.where')}</label>
            <input
              id={`${id}-where`}
              list={`${id}-places`}
              placeholder={t('starter.whereEmpty')}
              maxLength={80}
              autoComplete="off"
              aria-invalid={errors.destination ? true : undefined}
              aria-describedby={errors.destination && `${id}-where-error`}
              value={values.destination}
              onChange={(event) => set('destination', event.target.value)}
            />
            <datalist id={`${id}-places`}>{DESTINATIONS.map((place) => <option key={place.id} value={place[lang]} />)}</datalist>
          </div>
          {errors.destination && <ErrorText id={`${id}-where-error`}>{t(errors.destination)}</ErrorText>}
        </div>
        <div>
          {row('when', t('starter.when'), dates, t('starter.whenEmpty'))}
          <div id={`${id}-when`} className="starter-panel" hidden={open !== 'when'}>
            <TextField label={t('trip.start')} type="date" error={errors.start && t(errors.start)} value={values.start} onChange={(event) => set('start', event.target.value)} />
            <TextField label={t('trip.end')} type="date" min={values.start || undefined} error={errors.end && t(errors.end)} value={values.end} onChange={(event) => set('end', event.target.value)} />
          </div>
          {dateError && open !== 'when' && <ErrorText>{t(dateError)}</ErrorText>}
        </div>
        <div>
          {row('who', t('starter.who'), people ? t(people === 1 ? 'starter.one' : 'starter.people', { n: people }) : '', t('starter.whoEmpty'))}
          <div id={`${id}-who`} className="starter-panel people" hidden={open !== 'who'}>
            <label htmlFor={`${id}-people`}>{t('trip.people')}</label>
            <div>
              <IconButton icon={Minus} label={t('starter.fewer')} disabled={people < 1} onClick={() => set('people', people > 1 ? String(people - 1) : '')} />
              <input id={`${id}-people`} className="input" inputMode="numeric" maxLength={3} placeholder="0" aria-invalid={errors.people ? true : undefined} aria-describedby={errors.people && `${id}-people-error`} value={values.people} onChange={(event) => set('people', event.target.value)} />
              <IconButton icon={Plus} label={t('starter.more')} disabled={people >= MAX_PEOPLE} onClick={() => set('people', String(people + 1))} />
            </div>
          </div>
          {errors.people && <ErrorText id={`${id}-people-error`}>{t(errors.people)}</ErrorText>}
        </div>
      </div>

      <div role="alert">{status === 'failed' && <Alert tone="error">{t('trip.fail')}</Alert>}</div>
      <Button type="submit" variant="primary" size="l" disabled={!ready} aria-disabled={status === 'busy' || undefined}>
        {t(status === 'busy' ? 'trip.busy' : 'starter.create')}
      </Button>
    </form>
  )
}
