import { ArrowRight, ArrowUpRight, MapPin, Mic, Minus, Plus, Sparkles, Square } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { formatRange } from '../lib/dates'
import { DESTINATIONS } from '../lib/destinations'
import { toParams, validate } from '../lib/tripValues'
import { useSpeech } from '../lib/useSpeech'
import { useTripValues } from '../lib/useTripValues'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'
import { Alert, Button, ErrorText, Field, IconButton, TextField, focusFirstError } from './ui'

const MAX_TEXT = 2000
/** The counter appears when the text comes close to the limit. */
const COUNT_FROM = 1800
const MAX_PEOPLE = 50

/** The form on the home page: one line with the free text, where, when and who. The text fills the other fields in as the person writes. */
export function TripStarter() {
  const { state, t, lang, update } = useStore()
  const { prompt, readPrompt, values, set, errors, setErrors } = useTripValues(lang)
  const [open, setOpen] = useState<'when' | 'who' | null>(null)
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')
  const id = useId()
  /** What stood in the box before the dictation began. */
  const written = useRef('')
  const speech = useSpeech(lang, (spoken) => readPrompt([written.current, spoken].filter(Boolean).join(' ').slice(0, MAX_TEXT)))

  const line = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!line.current?.querySelector(`[aria-expanded='true']`)?.parentElement?.contains(event.target as Node)) setOpen(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const name = state.user?.name.trim().split(/\s+/)[0]
  const people = Number(values.people) || 0
  const dates = formatRange(values.start, values.end, lang)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'busy') return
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

  /** A field whose details open in a small panel under it. */
  const opens = (part: 'when' | 'who', label: string, value: string, empty: string, details: ReactNode) => (
    <div
      className="field opens"
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen((now) => (now === part ? null : now))
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key !== 'Escape' || open !== part) return
        setOpen(null)
        event.currentTarget.querySelector('button')?.focus()
      }}
    >
      <button type="button" aria-expanded={open === part} aria-controls={`${id}-${part}`} onClick={() => setOpen(open === part ? null : part)}>
        <span>{label}</span>
        <span className={value ? undefined : 'unset'}>{value || empty}</span>
      </button>
      <div id={`${id}-${part}`} className="pop" hidden={open !== part}>{details}</div>
    </div>
  )

  return (
    <>
      <form ref={line} className="trip-line" noValidate onSubmit={create}>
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
        <TextField label={t('starter.where')} icon={MapPin} list={`${id}-places`} placeholder={t('starter.whereEmpty')} maxLength={80} required autoComplete="off" aria-invalid={errors.destination ? true : undefined} aria-describedby={errors.destination && `${id}-where-error`} value={values.destination} onChange={(event) => set('destination', event.target.value)} />
        {opens('when', t('starter.when'), dates, t('starter.whenEmpty'), (
          <>
            <TextField label={t('trip.start')} type="date" error={errors.start && t(errors.start)} value={values.start} onChange={(event) => set('start', event.target.value)} />
            <TextField label={t('trip.end')} type="date" min={values.start || undefined} error={errors.end && t(errors.end)} value={values.end} onChange={(event) => set('end', event.target.value)} />
          </>
        ))}
        {opens('who', t('starter.who'), people ? t(people === 1 ? 'starter.one' : 'starter.people', { n: people }) : '', t('starter.whoEmpty'), (
          <>
            <label htmlFor={`${id}-people`}>{t('trip.people')}</label>
            <div className="count">
              <IconButton icon={Minus} label={t('starter.fewer')} disabled={people < 1} onClick={() => set('people', people > 1 ? String(people - 1) : '')} />
              <input id={`${id}-people`} className="input" inputMode="numeric" maxLength={3} placeholder="0" aria-invalid={errors.people ? true : undefined} aria-describedby={errors.people && `${id}-people-error`} value={values.people} onChange={(event) => set('people', event.target.value)} />
              <IconButton icon={Plus} label={t('starter.more')} disabled={people >= MAX_PEOPLE} onClick={() => set('people', String(people + 1))} />
            </div>
            {errors.people && <ErrorText id={`${id}-people-error`}>{t(errors.people)}</ErrorText>}
          </>
        ))}
        <Button type="submit" variant="primary" size="l" aria-disabled={status === 'busy'}>
          {t(status === 'busy' ? 'trip.busy' : 'starter.create')}
          <ArrowRight size={20} strokeWidth={1.5} aria-hidden />
        </Button>
      </form>
      <datalist id={`${id}-places`}>{DESTINATIONS.map((place) => <option key={place.id} value={place[lang]} />)}</datalist>
      {errors.destination && <ErrorText id={`${id}-where-error`}>{t(errors.destination)}</ErrorText>}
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
