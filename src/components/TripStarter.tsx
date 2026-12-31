import { ArrowRight, ArrowUpRight, MapPin, Mic, Sparkles, Square } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { monthName } from '../lib/calendar'
import { formatRange } from '../lib/dates'
import { DESTINATIONS } from '../lib/destinations'
import { toParams, validate } from '../lib/tripValues'
import { useSpeech } from '../lib/useSpeech'
import { useTripValues } from '../lib/useTripValues'
import type { Key } from '../i18n'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'
import { DatePicker, type When } from './DatePicker'
import { MAX_PEOPLE, PeoplePicker, partySize, type Party } from './PeoplePicker'
import { Alert, Button, ErrorText, Field, IconButton, TextField, focusFirstError } from './ui'

const MAX_TEXT = 2000
/** The counter appears when the text comes close to the limit. */
const COUNT_FROM = 1800

/** The form on the home page: one line with where, when, who and the free text. The text fills the other fields in as the person writes. */
export function TripStarter() {
  const { state, t, lang, update } = useStore()
  const { prompt, readPrompt, values, set, errors, setErrors } = useTripValues(lang)
  const [open, setOpen] = useState<'when' | 'who' | null>(null)
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')
  const id = useId()
  /** What stood in the box before the dictation began. */
  const written = useRef('')
  const speech = useSpeech(lang, (spoken) => readPrompt([written.current, spoken].filter(Boolean).join(' ').slice(0, MAX_TEXT)))

  const [flexible, setFlexible] = useState<When['flexible']>(null)
  /** Who travels, once it was chosen in the window. A number from the text means that many adults. */
  const [party, setParty] = useState<Party | null>(null)

  const name = state.user?.name.trim().split(/\s+/)[0]
  const people = Number(values.people) || 0
  const month = flexible?.month && monthName(flexible.month, lang)
  const length = flexible && t(flexible.days === 1 ? 'when.day' : 'when.days', { n: flexible.days })
  const dates = flexible ? [length, month].filter(Boolean).join(', ') : formatRange(values.start, values.end, lang)
  /** Children, infants and pets, in words. A trip keeps only the number of people. */
  const others = party ? (['children', 'infants', 'pets'] as const).filter((kind) => party[kind]).map((kind) => `${t(`who.${kind}`).toLowerCase()}: ${party[kind]}`) : []

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'busy') return
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError(event.currentTarget)
    setStatus('busy')
    try {
      const params = toParams(values)
      // What has no field of its own goes on with the wishes, so that the plan doesn't lose it.
      params.wishes = [params.wishes, flexible && `${dates[0].toLowerCase()}${dates.slice(1)}`, ...others].filter(Boolean).join(', ')
      const trip = await newTrip(params, flexible?.days)
      update((s) => ({ ...s, trips: [trip, ...s.trips] }))
      go('draft', trip.id)
    } catch {
      setStatus('failed')
    }
  }

  /** A field that opens a window. */
  const opens = (part: 'when' | 'who', label: string, value: string, empty: string, error?: Key) => (
    <div className="field opens">
      <button type="button" aria-haspopup="dialog" data-invalid={error ? true : undefined} aria-describedby={error && `${id}-${part}-error`} onClick={() => setOpen(part)}>
        <span>{label}</span>
        <span className={value ? undefined : 'unset'}>{value || empty}</span>
      </button>
    </div>
  )
  const whenError = errors.start ?? errors.end

  return (
    <>
      <form className="trip-line" noValidate onSubmit={create}>
        <TextField label={t('starter.where')} icon={MapPin} list={`${id}-places`} placeholder={t('starter.whereEmpty')} maxLength={80} required autoComplete="off" aria-invalid={errors.destination ? true : undefined} aria-describedby={errors.destination && `${id}-where-error`} value={values.destination} onChange={(event) => set('destination', event.target.value)} />
        {opens('when', t('starter.when'), dates, t('starter.whenEmpty'), whenError)}
        {opens('who', t('starter.who'), [people && t(people === 1 ? 'starter.one' : 'starter.people', { n: people }), party?.pets && `${t('who.pets').toLowerCase()}: ${party.pets}`].filter(Boolean).join(', '), t('starter.whoEmpty'), errors.people)}
        <Field label={name ? t('starter.titleName', { name }) : t('starter.title')} note={prompt.length >= COUNT_FROM ? `${prompt.length}/${MAX_TEXT}` : undefined}>
          {(ids) => (
            <div className="own-text">
              <textarea
                {...ids}
                className="input"
                rows={1}
                maxLength={MAX_TEXT}
                placeholder={t('starter.placeholder')}
                value={prompt}
                onChange={(event) => {
                  speech.cancel()
                  readPrompt(event.target.value)
                }}
              />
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
          )}
        </Field>
        <Button type="submit" variant="primary" size="l" aria-disabled={status === 'busy'}>
          {t(status === 'busy' ? 'trip.busy' : 'starter.create')}
          <ArrowRight size={20} strokeWidth={1.5} aria-hidden />
        </Button>
      </form>
      <datalist id={`${id}-places`}>{DESTINATIONS.map((place) => <option key={place.id} value={place[lang]} />)}</datalist>
      {errors.destination && <ErrorText id={`${id}-where-error`}>{t(errors.destination)}</ErrorText>}
      {whenError && <ErrorText id={`${id}-when-error`}>{t(whenError)}</ErrorText>}
      {errors.people && <ErrorText id={`${id}-who-error`}>{t(errors.people)}</ErrorText>}
      {open === 'when' && (
        <DatePicker
          when={{ start: values.start, end: values.end, flexible }}
          onClose={() => setOpen(null)}
          onChange={(when) => {
            set('start', when.start)
            set('end', when.end)
            setFlexible(when.flexible)
            setOpen(null)
          }}
        />
      )}
      {open === 'who' && (
        <PeoplePicker
          party={party ?? { adults: Math.min(Math.max(people, 1), MAX_PEOPLE), children: 0, infants: 0, pets: 0 }}
          onClose={() => setOpen(null)}
          onChange={(next) => {
            set('people', String(partySize(next)))
            setParty(next)
            setOpen(null)
          }}
        />
      )}
      <p className="trip-note" role="status">{speech.failed ? t('starter.micFail') : speech.listening ? t('starter.listening') : ''}</p>
      <div role="alert">{status === 'failed' && <Alert tone="error">{t('trip.fail')}</Alert>}</div>
      <p className="own-words">
        {t('start.notSure')}
        <a href={href('new', prompt.trim() || values.destination.trim())}>
          <Sparkles size={20} strokeWidth={1.5} aria-hidden />{t('start.ownWords')}<ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
        </a>
      </p>
    </>
  )
}
