import { CalendarClock, CheckCircle2, ListTodo, MessagesSquare, Wallet } from 'lucide-react'
import { useMemo } from 'react'
import { Layout } from '../components/Layout'
import { Alert, Button, LinkButton, Title } from '../components/ui'
import { destinationName } from '../lib/destinations'
import { textOf } from '../i18n'
import { decodeInvite } from '../lib/invite'
import { formatDate, formatRange } from '../lib/dates'
import { budgetTotals, formatMoney } from '../lib/money'
import { go, href } from '../router'
import { useStore } from '../store'

/** ON-08. Readable without an account. */
export function Join({ code }: { code: string }) {
  const { state, t, lang, update } = useStore()
  const trip = useMemo(() => decodeInvite(code), [code])

  if (!trip) {
    return (
      <Layout>
        <Title>{t('summary.broken')}</Title>
        <p className="lead">{t('summary.brokenText')}</p>
        <LinkButton variant="primary" size="l" href={href('trips')}>{t('app.toTrips')}</LinkButton>
      </Layout>
    )
  }

  const already = state.trips.some((x) => x.id === trip.id && x.saved)
  const items = trip.draft.days.flatMap((day) => day.items).map((item) => ({ ...item, label: textOf(item.text, lang) })).filter((x) => x.label)
  const decided = items.filter((x) => x.decided)
  // "Dinner together" may stand in several days; one mention is enough here.
  const open = items.filter((x, index) => !x.decided && items.findIndex((y) => !y.decided && y.label === x.label) === index)
  const deadlines = trip.draft.tasks.filter((x) => x.due && !x.done).sort((a, b) => a.due.localeCompare(b.due))
  const totals = budgetTotals(trip)
  const inviter = trip.members[0]?.name

  function join() {
    update((s) => ({ ...s, trips: [trip!, ...s.trips.filter((x) => x.id !== trip!.id)].map((x) => (x.id === trip!.id ? { ...x, saved: false } : x)) }))
    go('signup', trip!.id)
  }

  return (
    <Layout step={{ flow: 'guest', at: 0 }} wide>
      <div className="hero">
        <p>{inviter ? t('summary.by', { name: inviter }) : t('summary.byUnknown')}</p>
        <Title>{t('summary.title', { place: destinationName(trip.destination, lang) })}</Title>
        <p>{formatRange(trip.start, trip.end, lang) || t('summary.noDates')}</p>
      </div>
      {already && <Alert>{t('summary.already')}</Alert>}
      <div className="summary">
        <section className="card">
          <h2><CheckCircle2 size={24} strokeWidth={1.75} aria-hidden />{t('summary.decided')}</h2>
          {decided.length ? <ul className="bullets">{decided.map((x) => <li key={x.id}>{x.label}</li>)}</ul> : <p>{t('summary.decidedNone')}</p>}
        </section>
        <section className="card">
          <h2><ListTodo size={24} strokeWidth={1.75} aria-hidden />{t('summary.todo')}</h2>
          <ol className="bullets">
            <li>{t('summary.todo1')}</li>
            <li>{t('summary.todo2')}</li>
          </ol>
        </section>
        <section className="card">
          <h2><CalendarClock size={24} strokeWidth={1.75} aria-hidden />{t('summary.deadlines')}</h2>
          {deadlines.length ? (
            <ul className="bullets">{deadlines.map((x) => <li key={x.id}><strong>{formatDate(x.due, lang)}</strong>: {textOf(x.text, lang)}</li>)}</ul>
          ) : (
            <p>{t('summary.deadlinesNone')}</p>
          )}
        </section>
        <section className="card">
          <h2><Wallet size={24} strokeWidth={1.75} aria-hidden />{t('summary.amount')}</h2>
          {totals.person === null ? (
            <p>{t('summary.amountNone')}</p>
          ) : (
            <>
              <p className="big-amount">{formatMoney(totals.person, trip.currency, lang)}</p>
              {totals.group !== null && <p className="hint">{t('summary.amountTotal', { amount: formatMoney(totals.group, trip.currency, lang) })}</p>}
            </>
          )}
        </section>
        {open.length > 0 && (
          <section className="card span-all">
            <h2><MessagesSquare size={24} strokeWidth={1.75} aria-hidden />{t('summary.open')}</h2>
            <ul className="bullets columns">{open.map((x) => <li key={x.id}>{x.label}</li>)}</ul>
          </section>
        )}
      </div>
      <p className="hint">{t('summary.snapshot')}</p>
      <div className="action-bar">
        {!already && <p className="hint">{t('summary.joinHint')}</p>}
        {already ? (
          <LinkButton variant="primary" size="l" href={href('trip', trip.id)}>{t('invite.finish')}</LinkButton>
        ) : (
          <Button variant="primary" size="l" onClick={join}>{t('summary.join')}</Button>
        )}
      </div>
    </Layout>
  )
}
