import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addMonths, fullDate, monthDays, monthName, weekdays } from '../lib/calendar'
import { addDays, formatRange, todayIso, tripLength } from '../lib/dates'
import { MAX_DAYS } from '../services/draft'
import { useStore } from '../store'
import { Modal } from './Modal'
import { Stepper } from './Stepper'
import { Button, ErrorText, IconButton } from './ui'

/** Exact dates, or only a length and perhaps a month (yyyy-mm). */
export type When = { start: string; end: string; flexible: { days: number; month: string } | null }

/** How far ahead the calendar goes. */
const MONTHS_AHEAD = 23
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/** The window "When". Nothing changes on the page until "Update" is pressed. */
export function DatePicker({ when, onChange, onClose }: { when: When; onChange: (when: When) => void; onClose: () => void }) {
  const { t, lang } = useStore()
  const today = todayIso()
  const now = today.slice(0, 7)
  const last = addMonths(now, MONTHS_AHEAD)
  const [mode, setMode] = useState<'dates' | 'flexible'>(when.flexible ? 'flexible' : 'dates')
  const [start, setStart] = useState(when.start)
  const [end, setEnd] = useState(when.end)
  const [flexible, setFlexible] = useState(when.flexible ?? { days: 7, month: '' })
  /** The first of the two months in view. */
  const [first, setFirst] = useState(() => {
    const month = when.start.slice(0, 7)
    return month > now && month < last ? month : now
  })
  /** The day that the arrow keys start from. */
  const [current, setCurrent] = useState('')
  const months = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const shown = [first, addMonths(first, 1)]
  const tooLong = Boolean(end) && tripLength(start, end) > MAX_DAYS
  const reachable = [current, start].find((day) => day >= today && shown.includes(day.slice(0, 7))) ?? (first === now ? today : `${first}-01`)

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    months.current?.querySelector<HTMLElement>(`[data-day="${current}"]`)?.focus()
  }, [current, first])

  function choose(day: string) {
    setCurrent(day)
    if (!start || end || day < start) {
      setStart(day)
      setEnd('')
    } else setEnd(day)
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const day = (event.target as HTMLElement).dataset.day
    const step = STEPS[event.key]
    if (!day || !step) return
    event.preventDefault()
    const next = addDays(day, step)
    const month = next.slice(0, 7)
    if (next < today || month > addMonths(last, 1)) return
    moved.current = true
    if (month < shown[0]) setFirst(month)
    if (month > shown[1]) setFirst(addMonths(month, -1))
    setCurrent(next)
  }

  function save() {
    if (mode === 'flexible') return onChange({ start: '', end: '', flexible })
    // One chosen day is a trip of one day.
    if (!tooLong) onChange({ start, end: end || start, flexible: null })
  }

  return (
    <Modal
      wide
      title={t('starter.when')}
      head={
        <div className="switch" role="group" aria-label={t('starter.when')}>
          {(['dates', 'flexible'] as const).map((name) => (
            <button key={name} type="button" aria-pressed={mode === name} onClick={() => setMode(name)}>{t(`when.${name}`)}</button>
          ))}
        </div>
      }
      footer={
        <>
          {mode === 'dates' && start && (
            <>
              <p role="status">{formatRange(start, end || start, lang)}</p>
              <Button variant="ghost" size="l" onClick={() => { setStart(''); setEnd('') }}>{t('when.clear')}</Button>
            </>
          )}
          <Button variant="primary" size="l" aria-disabled={mode === 'dates' && tooLong} onClick={save}>{t('modal.update')}</Button>
        </>
      }
      onClose={onClose}
    >
      {mode === 'dates' ? (
        <>
          <div className="months" ref={months} onKeyDown={move}>
            <IconButton icon={ChevronLeft} label={t('when.earlier')} className="earlier" disabled={first <= now} onClick={() => setFirst(addMonths(first, -1))} />
            <IconButton icon={ChevronRight} label={t('when.later')} className="later" disabled={first >= last} onClick={() => setFirst(addMonths(first, 1))} />
            {shown.map((month) => {
              const { offset, days } = monthDays(month)
              return (
                <section key={month} aria-label={monthName(month, lang, true)}>
                  <h3 aria-live="polite">{monthName(month, lang, true)}</h3>
                  <div className="days">
                    {weekdays(lang).map(({ short, long }) => <abbr key={long} title={long}>{short}</abbr>)}
                    {days.map((day, index) => {
                      const edge = day === start || day === end
                      const inside = Boolean(end) && day > start && day < end
                      return (
                        <button
                          key={day}
                          type="button"
                          data-day={day}
                          style={index ? undefined : { gridColumnStart: offset + 1 }}
                          className={[edge && 'edge', inside && 'inside', end && end !== start && (day === start ? 'from' : day === end && 'to')].filter(Boolean).join(' ') || undefined}
                          disabled={day < today}
                          tabIndex={day === reachable ? 0 : -1}
                          aria-label={fullDate(day, lang)}
                          aria-pressed={edge || inside}
                          aria-current={day === today ? 'date' : undefined}
                          onClick={() => choose(day)}
                        >
                          {index + 1}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
          <div role="alert">{tooLong && <ErrorText>{t('trip.tooLong')}</ErrorText>}</div>
        </>
      ) : (
        <>
          <Stepper label={t('when.length')} value={flexible.days} min={1} max={MAX_DAYS} onChange={(days) => setFlexible({ ...flexible, days })} />
          <fieldset className="month-choice">
            <legend>{t('when.month')}</legend>
            {['', ...Array.from({ length: 12 }, (_, index) => addMonths(now, index))].map((month) => (
              <label key={month} className="chip">
                <input type="radio" name="flexible-month" checked={flexible.month === month} onChange={() => setFlexible({ ...flexible, month })} />
                {month ? monthName(month, lang, true) : t('when.anyMonth')}
              </label>
            ))}
          </fieldset>
        </>
      )}
    </Modal>
  )
}
