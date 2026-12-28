import { Sparkles } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { Alert, Button, ChipGroup, Field, TextField, Title, focusFirstError } from '../components/ui'
import { CURRENCIES } from '../lib/money'
import { parseTrip } from '../lib/parseTrip'
import { EMPTY, toParams, toValues, validate, type Errors, type Name, type Values } from '../lib/tripValues'
import { go, href } from '../router'
import { createDraft, newTrip } from '../services/draft'
import { useStore } from '../store'
import type { BudgetScope, Currency, Trip, TripParams } from '../types'

/** ON-02. Also used to change the details of an existing trip. */
export function TripForm({ trip, prompt: given = '' }: { trip?: Trip; prompt?: string }) {
  const { t, lang, update } = useStore()
  const [prompt, setPrompt] = useState(given)
  const [values, setValues] = useState<Values>(() => (trip ? toValues(trip) : given ? toValues(parseTrip(given, lang)) : EMPTY))
  /** Fields the person typed in by hand. The free text never overwrites them. */
  const [touched, setTouched] = useState<Name[]>([])
  const [fromText, setFromText] = useState<Name[]>(() => (given ? (Object.keys(parseTrip(given, lang)) as Name[]) : []))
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
      const next = trip ? { ...trip, ...params, draft: await createDraft(params) } : await newTrip(params)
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
