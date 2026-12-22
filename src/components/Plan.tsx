import { Check, CheckCircle2, MapPinCheck, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useId, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { textOf } from '../i18n'
import { addDays, formatDate } from '../lib/dates'
import { budgetTotals, formatMoney } from '../lib/money'
import { newId } from '../services/draft'
import { useStore } from '../store'
import type { BudgetCategory, Draft, Text, Trip } from '../types'
import { Badge, Button, ErrorText, IconButton } from './ui'

const CATEGORIES: BudgetCategory[] = ['stay', 'tickets', 'food', 'fun']

function Row(props: {
  text: string
  label: string
  checked: boolean
  checkLabel: string
  onCheck: (checked: boolean) => void
  onText: (text: string) => void
  onDelete: () => void
  className?: string
  children?: ReactNode
}) {
  const { t } = useStore()
  const [value, setValue] = useState<string | null>(null)
  const editId = useId()

  function close() {
    setValue(null)
    requestAnimationFrame(() => document.getElementById(editId)?.focus())
  }

  /** Moves the focus to a neighbour first, so that it is not lost together with the row. */
  function remove(event: MouseEvent<HTMLButtonElement>) {
    const row = event.currentTarget.closest('li')
    const neighbour = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector('input')
    ;(neighbour ?? row?.closest('section')?.querySelector<HTMLInputElement>('form.add input'))?.focus()
    props.onDelete()
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (value?.trim()) props.onText(value.trim())
    close()
  }

  if (value !== null) {
    return (
      <li className="row">
        <form className="inline-form" onSubmit={save} onKeyDown={(event) => event.key === 'Escape' && close()}>
          <input className="input" aria-label={props.label} value={value} onChange={(event) => setValue(event.target.value)} maxLength={200} autoFocus />
          <Button type="submit" icon={Check}>
            {t('plan.saveEdit')}
          </Button>
        </form>
      </li>
    )
  }
  return (
    <li className={`row ${props.className ?? ''}`}>
      <label className="check">
        <input type="checkbox" checked={props.checked} onChange={(event) => props.onCheck(event.target.checked)} aria-label={props.checkLabel} />
        <span className="row-text">{props.text}</span>
      </label>
      {props.children}
      <span className="row-actions">
        <IconButton id={editId} icon={Pencil} label={t('plan.edit', { text: props.text })} onClick={() => setValue(props.text)} />
        <IconButton icon={Trash2} label={t('plan.delete', { text: props.text })} onClick={remove} />
      </span>
    </li>
  )
}

function AddForm({ label, onAdd }: { label: string; onAdd: (text: string) => void }) {
  const [value, setValue] = useState('')
  const id = useId()
  return (
    <form
      className="inline-form add"
      onSubmit={(event) => {
        event.preventDefault()
        if (!value.trim()) return document.getElementById(id)?.focus()
        onAdd(value.trim())
        setValue('')
      }}
    >
      <input id={id} className="input" aria-label={label} placeholder={label} value={value} onChange={(event) => setValue(event.target.value)} maxLength={200} />
      <IconButton type="submit" icon={Plus} label={label} />
    </form>
  )
}

export function Plan({ trip }: { trip: Trip }) {
  const { state, t, lang, updateTrip } = useStore()
  const { draft } = trip
  const change = (next: (draft: Draft) => Draft) => updateTrip(trip.id, (x) => ({ ...x, draft: next(x.draft) }))
  const changeDay = (dayId: string, next: (items: Draft['days'][number]['items']) => Draft['days'][number]['items']) =>
    change((d) => ({ ...d, days: d.days.map((day) => (day.id === dayId ? { ...day, items: next(day.items) } : day)) }))

  const visited = state.style?.visited ?? []
  const beenHere = (text: Text) =>
    visited.some((place) => {
      if (typeof place !== 'string') return typeof text !== 'string' && text.key === place.key
      return textOf(text, lang).toLowerCase().includes(place.toLowerCase())
    })

  const totals = budgetTotals(trip)
  const base = totals.group ?? totals.person
  const sum = CATEGORIES.reduce((all, name) => all + draft.split[name], 0)

  return (
    <div className="plan">
      <section className="card" aria-labelledby="plan-days">
        <div className="card-head">
          <h2 id="plan-days">{t('plan.days')}</h2>
          <Badge tone="brand" icon={Sparkles}>{t('draft.ai')}</Badge>
        </div>
        <ul className="legend" aria-label={t('plan.legend')}>
          <li><span className="swatch" aria-hidden />{t('plan.suggested')}</li>
          <li><span className="swatch decided" aria-hidden />{t('plan.decided')}</li>
        </ul>
        {draft.days.map((day, index) => (
          <section className="day" key={day.id} aria-labelledby={`day-${day.id}`}>
            <h3 id={`day-${day.id}`}>
              <span className="day-mark">{t('plan.day', { n: index + 1 })}</span>
              {trip.start && <span className="note"> {formatDate(addDays(trip.start, index), lang)}</span>}
            </h3>
            {day.items.length === 0 && <p className="hint">{t('plan.emptyDay')}</p>}
            <ul className="rows plan-items">
              {day.items.map((item) => {
                const text = textOf(item.text, lang)
                return (
                  <Row
                    key={item.id}
                    text={text}
                    label={text}
                    className={item.decided ? 'decided' : ''}
                    checked={item.decided}
                    checkLabel={t('plan.decidedState', { text })}
                    onCheck={(decided) => changeDay(day.id, (items) => items.map((x) => (x.id === item.id ? { ...x, decided } : x)))}
                    onText={(next) => next !== text && changeDay(day.id, (items) => items.map((x) => (x.id === item.id ? { ...x, text: next } : x)))}
                    onDelete={() => changeDay(day.id, (items) => items.filter((x) => x.id !== item.id))}
                  >
                    {beenHere(item.text) && <Badge tone="info" icon={MapPinCheck}>{t('plan.beenHere')}</Badge>}
                    {item.decided && <Badge tone="success" icon={CheckCircle2}>{t('plan.decided')}</Badge>}
                  </Row>
                )
              })}
            </ul>
            <AddForm label={t('plan.addItem')} onAdd={(text) => changeDay(day.id, (items) => [...items, { id: newId(), text, decided: false }])} />
          </section>
        ))}
      </section>

      <div className="plan-side">
        <section className="card" aria-labelledby="plan-budget">
          <h2 id="plan-budget">{t('plan.budget')}</h2>
          <dl className="totals">
            <div>
              <dt>{t('plan.groupTotal')}</dt>
              <dd>{totals.group === null ? t('plan.unknown') : formatMoney(totals.group, trip.currency, lang)}</dd>
            </div>
            <div>
              <dt>{t('plan.perPerson')}</dt>
              <dd>{totals.person === null ? t('plan.unknown') : formatMoney(totals.person, trip.currency, lang)}</dd>
            </div>
          </dl>
          <div className="split-bar" aria-hidden>
            {CATEGORIES.map((name) => <span key={name} className={name} style={{ flexGrow: draft.split[name] }} />)}
          </div>
          <ul className="split">
            {CATEGORIES.map((name) => (
              <li key={name}>
                <span className={`dot ${name}`} aria-hidden />
                <span className="split-name">{t(`budget.${name}`)}</span>
                <span className="amount">{base !== null && formatMoney((base * draft.split[name]) / 100, trip.currency, lang)}</span>
                <span className="percent">
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={100}
                    aria-label={t('plan.share', { name: t(`budget.${name}`) })}
                    value={draft.split[name] || ''}
                    placeholder="0"
                    onChange={(event) => {
                      const share = Math.min(100, Math.max(0, Math.round(Number(event.target.value) || 0)))
                      change((d) => ({ ...d, split: { ...d.split, [name]: share } }))
                    }}
                  />
                  %
                </span>
              </li>
            ))}
          </ul>
          <div role="status">{sum !== 100 && <ErrorText>{t('plan.budgetSum', { n: sum })}</ErrorText>}</div>
          <p className="hint">{t(base === null ? 'plan.budgetNone' : 'plan.budgetHint')}</p>
        </section>

        <section className="card" aria-labelledby="plan-tasks">
          <h2 id="plan-tasks">{t('plan.tasks')}</h2>
          <p className="hint">{t('plan.tasksHint')}</p>
          <ul className="rows">
            {draft.tasks.map((task) => {
              const text = textOf(task.text, lang)
              const patch = (part: Partial<typeof task>) =>
                change((d) => ({ ...d, tasks: d.tasks.map((x) => (x.id === task.id ? { ...x, ...part } : x)) }))
              return (
                <Row
                  key={task.id}
                  text={text}
                  label={t('plan.taskText')}
                  className={task.done ? 'finished' : ''}
                  checked={task.done}
                  checkLabel={t('plan.done', { text })}
                  onCheck={(done) => patch({ done })}
                  onText={(next) => next !== text && patch({ text: next })}
                  onDelete={() => change((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== task.id) }))}
                >
                  {task.done ? (
                    <Badge tone="success" icon={CheckCircle2}>{t('plan.doneBadge')}</Badge>
                  ) : (
                    <label className="due">
                      <span>{t('plan.due')}</span>
                      <input className="input" type="date" aria-label={`${t('plan.due')}: ${text}`} value={task.due} onChange={(event) => patch({ due: event.target.value })} />
                    </label>
                  )}
                </Row>
              )
            })}
          </ul>
          <AddForm label={t('plan.addTask')} onAdd={(text) => change((d) => ({ ...d, tasks: [...d.tasks, { id: newId(), text, due: '', done: false }] }))} />
        </section>
      </div>
    </div>
  )
}
