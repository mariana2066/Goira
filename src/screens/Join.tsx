import { CalendarClock, CheckCircle2, ListTodo, MessagesSquare, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Hero } from '../components/Hero'
import { Layout } from '../components/Layout'
import { Alert, Button, LinkButton, Title } from '../components/ui'
import { destinationName } from '../lib/destinations'
import { textOf } from '../i18n'
import { decodeInvite } from '../lib/invite'
import { formatDate, formatRange } from '../lib/dates'
import { budgetTotals, formatMoney } from '../lib/money'
import { go, href } from '../router'
import { client } from '../services/client'
import { getInvite, isInviteCode } from '../services/cloud'
import { useStore } from '../store'
import type { Trip } from '../types'

/** ON-08. Readable without an account. */
export function Join({ code }: { code: string }) {
  const { state, t, lang, update, online, saveTrip } = useStore()
  const db = isInviteCode(code) ? client : null
  // Copies inside the link are only for the versions without a server.
  const [found, setFound] = useState<Trip | null | 'loading' | 'failed'>(() => (db ? 'loading' : client ? null : decodeInvite(code)))
  const [attempt, setAttempt] = useState(0)
  const [joining, setJoining] = useState<'no' | 'yes' | 'failed'>('no')

  useEffect(() => {
    if (!db) return
    let current = true
    getInvite(db, code).then(
      (result) => current && setFound(result),
      () => current && setFound('failed'),
    )
    return () => {
      current = false
    }
  }, [db, code, attempt])

  if (found === 'loading' || found === 'failed') {
    return (
      <Layout>
        <Title>{t(found === 'loading' ? 'app.loading' : 'app.offline')}</Title>
        {found === 'failed' && (
          <Button variant="primary" size="l" onClick={() => { setFound('loading'); setAttempt(attempt + 1) }}>{t('app.retry')}</Button>
        )}
      </Layout>
    )
  }
  const trip = found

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

  async function join() {
    if (online && state.user?.name) {
      setJoining('yes')
      try {
        await saveTrip({ ...trip!, saved: false }, state.user.name)
        go(state.style ? 'trip' : 'style', trip!.id)
      } catch {
        setJoining('failed')
      }
      return
    }
    update((s) => ({ ...s, trips: [trip!, ...s.trips.filter((x) => x.id !== trip!.id)].map((x) => (x.id === trip!.id ? { ...x, saved: false } : x)) }))
    go('signup', trip!.id)
  }

  return (
    <Layout step={{ flow: 'guest', at: 0 }} wide>
      <Hero
        destination={trip.destination}
        above={inviter ? t('summary.by', { name: inviter }) : t('summary.byUnknown')}
        title={t('summary.title', { place: destinationName(trip.destination, lang) })}
        below={formatRange(trip.start, trip.end, lang) || t('summary.noDates')}
      />
      {already && <Alert>{t('summary.already')}</Alert>}
      <div className="summary">
        <section className="card">
          <h2><span className="icon-tile success"><CheckCircle2 size={24} strokeWidth={1.75} aria-hidden /></span>{t('summary.decided')}</h2>
          {decided.length ? <ul className="bullets">{decided.map((x) => <li key={x.id}>{x.label}</li>)}</ul> : <p>{t('summary.decidedNone')}</p>}
        </section>
        <section className="card">
          <h2><span className="icon-tile pink"><ListTodo size={24} strokeWidth={1.75} aria-hidden /></span>{t('summary.todo')}</h2>
          <ol className="bullets">
            <li>{t('summary.todo1')}</li>
            <li>{t('summary.todo2')}</li>
          </ol>
        </section>
        <section className="card">
          <h2><span className="icon-tile warning"><CalendarClock size={24} strokeWidth={1.75} aria-hidden /></span>{t('summary.deadlines')}</h2>
          {deadlines.length ? (
            <ul className="bullets">{deadlines.map((x) => <li key={x.id}><strong>{formatDate(x.due, lang)}</strong>: {textOf(x.text, lang)}</li>)}</ul>
          ) : (
            <p>{t('summary.deadlinesNone')}</p>
          )}
        </section>
        <section className="card">
          <h2><span className="icon-tile info"><Wallet size={24} strokeWidth={1.75} aria-hidden /></span>{t('summary.amount')}</h2>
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
            <h2><span className="icon-tile brand"><MessagesSquare size={24} strokeWidth={1.75} aria-hidden /></span>{t('summary.open')}</h2>
            <ul className="bullets columns">{open.map((x) => <li key={x.id}>{x.label}</li>)}</ul>
          </section>
        )}
      </div>
      {!db && <p className="hint">{t('summary.snapshot')}</p>}
      {joining === 'failed' && <Alert tone="error">{t('app.offline')}</Alert>}
      <div className="action-bar">
        {!already && <p className="hint">{t('summary.joinHint')}</p>}
        {already ? (
          <LinkButton variant="primary" size="l" href={href('trip', trip.id)}>{t('invite.finish')}</LinkButton>
        ) : (
          <Button variant="primary" size="l" disabled={joining === 'yes'} onClick={join}>{t('summary.join')}</Button>
        )}
      </div>
    </Layout>
  )
}
