import { Sparkles } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { Alert, Button, ChipGroup, Field, TextField, Title, focusFirstError } from '../components/ui'
import type { Key } from '../i18n'
import { tripLength } from '../lib/dates'
import { CURRENCIES } from '../lib/money'
import { parseTrip } from '../lib/parseTrip'
import { go, href } from '../router'
import { MAX_DAYS, createDraft, newId } from '../services/draft'
import { useStore } from '../store'
import type { BudgetScope, Currency, Trip, TripParams } from '../types'

/** Form values are kept as typed; numbers are read on submit. */
type Values = Omit<TripParams, 'budget' | 'people'> & { budget: string; people: string }
type Name = keyof Values
type Errors = Partial<Record<Name, Key>>

const EMPTY: Values = { destination: '', start: '', end: '', budget: '', currency: 'UAH', budgetScope: 'group', people: '', wishes: '' }

const toValues = (params: Partial<TripParams>): Values => ({
  destination: params.destination ?? '',
  start: params.start ?? '',
  end: params.end ?? '',
  currency: params.currency ?? EMPTY.currency,
  budgetScope: params.budgetScope ?? EMPTY.budgetScope,
  budget: params.budget?.toString() ?? '',
  people: params.people?.toString() ?? '',
  wishes: params.wishes ?? '',
})

function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.destination.trim()) errors.destination = 'trip.destinationError'
  if (values.start && !values.end) errors.end = 'trip.datesError'
  if (!values.start && values.end) errors.start = 'trip.datesError'
  if (values.start && values.end) {
    const length = tripLength(values.start, values.end)
    if (length < 1) errors.end = 'trip.endError'
    else if (length > MAX_DAYS) errors.end = 'trip.tooLong'
  }
  if (values.people && !/^(?:[1-9]|[1-4]\d|50)$/.test(values.people.trim())) errors.people = 'trip.peopleError'
  if (values.budget && !/^\d+(?:[.,]\d{1,2})?$/.test(values.budget.replace(/\s/g, ''))) errors.budget = 'trip.budgetError'
  return errors
}

const toParams = (values: Values): TripParams => ({
  ...values,
  destination: values.destination.trim(),
  wishes: values.wishes.trim(),
  people: values.people ? Number(values.people) : null,
  budget: values.budget ? Number(values.budget.replace(/\s/g, '').replace(',', '.')) : null,
})

/** ON-02. Also used to change the details of an existing trip. */
export function TripForm({ trip }: { trip?: Trip }) {
  const { t, lang, update } = useStore()
  const [prompt, setPrompt] = useState('')
  const [values, setValues] = useState<Values>(() => (trip ? toValues(trip) : EMPTY))
  /** Fields the person typed in by hand. The free text never overwrites them. */
  const [touched, setTouched] = useState<Name[]>([])
  const [fromText, setFromText] = useState<Name[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')
  const currencyId = useId()

  function readPrompt(text: string) {
    setPrompt(text)
    const parsed = parseTrip(text, lang)
    const next = { ...toValues(parsed) }
    for (const name of touched) Object.assign(next, { [name]: values[name] })
    setValues(next)
    setFromText((Object.keys(parsed) as Name[]).filter((name) => !touched.includes(name)))
    setErrors({})
  }

  function set<N extends Name>(name: N, value: Values[N]) {
    setValues((all) => ({ ...all, [name]: value }))
    setTouched((all) => (all.includes(name) ? all : [...all, name]))
    setFromText((all) => all.filter((x) => x !== name))
    setErrors(({ [name]: _, ...rest }) => rest)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError(event.currentTarget)

    const params = toParams(values)
    if (trip && (Object.keys(params) as (keyof TripParams)[]).every((name) => params[name] === trip[name])) return go('draft', trip.id)
    setStatus('busy')
    try {
      const draft = await createDraft(params)
      const next: Trip = trip
        ? { ...trip, ...params, draft }
        : { ...params, id: newId(), saved: false, draft, members: [], bookings: [] }
      update((s) => ({ ...s, trips: trip ? s.trips.map((x) => (x.id === trip.id ? next : x)) : [next, ...s.trips] }))
      go('draft', next.id)
    } catch {
      setStatus('failed')
    }
  }

  const hint = (name: Name, fallback?: string) => (fromText.includes(name) ? t('trip.fromText') : fallback)
  const error = (name: Name) => {
    const key = errors[name]
    return key && t(key)
  }

  return (
    <Layout step={{ flow: 'organizer', at: 0 }}>
      <Title>{t('trip.title')}</Title>
      <form noValidate onSubmit={submit}>
        {trip ? (
          <Alert>{t('trip.redo')}</Alert>
        ) : (
          <>
            <p className="lead">{t('trip.lead')}</p>
            <div className="prompt">
              <Field label={t('trip.prompt')}>
                {(ids) => (
                  <textarea {...ids} className="input" rows={3} maxLength={1000} placeholder={t('trip.promptPlaceholder')} value={prompt} onChange={(event) => readPrompt(event.target.value)} />
                )}
              </Field>
              <div className="examples">
                <p id="examples">{t('trip.examples')}</p>
                <ul aria-labelledby="examples">
                  {(['trip.example1', 'trip.example2', 'trip.example3'] as const).map((key) => (
                    <li key={key}>
                      <button type="button" className="example" onClick={() => readPrompt(t(key))}>{t(key)}</button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        <section className="card" aria-labelledby="details">
          <h2 id="details">{t('trip.details')}</h2>
          <p className="hint">{t('trip.detailsHint')}</p>
          <div className="grid">
            <div className="span-2">
              <TextField label={t('trip.destination')} hint={hint('destination')} error={error('destination')} value={values.destination} maxLength={80} required autoComplete="off" onChange={(e) => set('destination', e.target.value)} />
            </div>
            <TextField label={t('trip.start')} note={t('trip.optional')} hint={hint('start')} error={error('start')} type="date" value={values.start} onChange={(e) => set('start', e.target.value)} />
            <TextField label={t('trip.end')} note={t('trip.optional')} hint={hint('end')} error={error('end')} type="date" value={values.end} onChange={(e) => set('end', e.target.value)} />
            <TextField label={t('trip.people')} note={t('trip.optional')} hint={hint('people')} error={error('people')} inputMode="numeric" value={values.people} onChange={(e) => set('people', e.target.value)} />
            <Field label={t('trip.budget')} note={t('trip.optional')} hint={hint('budget')} error={error('budget')}>
              {(ids) => (
                <div className="joined">
                  <input {...ids} className="input" inputMode="decimal" value={values.budget} onChange={(e) => set('budget', e.target.value)} />
                  <label className="sr-only" htmlFor={currencyId}>{t('trip.currency')}</label>
                  <select id={currencyId} className="input select" value={values.currency} onChange={(e) => set('currency', e.target.value as Currency)}>
                    {(Object.keys(CURRENCIES) as Currency[]).map((code) => <option key={code} value={code}>{CURRENCIES[code]}</option>)}
                  </select>
                </div>
              )}
            </Field>
            <div className="span-2">
              <ChipGroup<BudgetScope>
                legend={t('trip.scope')}
                type="radio"
                options={[
                  { value: 'group', label: t('trip.scopeGroup') },
                  { value: 'person', label: t('trip.scopePerson') },
                ]}
                selected={[values.budgetScope]}
                onToggle={(value) => set('budgetScope', value)}
              />
            </div>
            <div className="span-2">
              <Field label={t('trip.wishes')} note={t('trip.optional')} hint={hint('wishes', t('trip.wishesHint'))}>
                {(ids) => <textarea {...ids} className="input" rows={2} maxLength={600} value={values.wishes} onChange={(e) => set('wishes', e.target.value)} />}
              </Field>
            </div>
          </div>
        </section>

        <div role="alert">{status === 'failed' && <Alert tone="error">{t('trip.fail')}</Alert>}</div>
        <div className="actions">
          {trip && <a className="button ghost size-l" href={href('draft', trip.id)}>{t('trip.keep')}</a>}
          <Button type="submit" variant="primary" size="l" icon={Sparkles} aria-disabled={status === 'busy'}>
            {t(status === 'busy' ? 'trip.busy' : 'trip.submit')}
          </Button>
        </div>
      </form>
    </Layout>
  )
}
