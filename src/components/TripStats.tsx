import { CalendarDays, CheckCircle2, ListTodo, Users, Wallet, type LucideIcon } from 'lucide-react'
import { budgetTotals, formatMoney } from '../lib/money'
import { useStore } from '../store'
import type { Trip } from '../types'

/** The trip at a glance. Numbers that nobody has entered yet are left out. */
export function TripStats({ trip }: { trip: Trip }) {
  const { t, lang } = useStore()
  const items = trip.draft.days.flatMap((day) => day.items)
  const { tasks } = trip.draft
  const { person } = budgetTotals(trip)
  const of = (n: number, all: number) => t('stats.of', { n, all })
  const stats: [LucideIcon, string, string, string][] = [
    [CalendarDays, 'brand', String(trip.draft.days.length), t('stats.days')],
    ...(trip.people ? [[Users, 'info', String(trip.people), t('stats.people')] as [LucideIcon, string, string, string]] : []),
    ...(person !== null ? [[Wallet, 'warning', formatMoney(person, trip.currency, lang), t('plan.perPerson')] as [LucideIcon, string, string, string]] : []),
    [CheckCircle2, 'success', of(items.filter((x) => x.decided).length, items.length), t('stats.decided')],
    [ListTodo, 'pink', of(tasks.filter((x) => x.done).length, tasks.length), t('stats.tasks')],
  ]
  return (
    <ul className="stats">
      {stats.map(([Icon, tone, value, label]) => (
        <li key={label}>
          <span className={`icon-tile ${tone}`}><Icon size={24} strokeWidth={1.75} aria-hidden /></span>
          <span>
            <strong>{value}</strong> <span>{label}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
