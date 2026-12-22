import { useRef, useState } from 'react'
import { BookingList } from '../components/BookingList'
import { Layout } from '../components/Layout'
import { Alert, Button, Field, LinkButton, Title } from '../components/ui'
import type { Key } from '../i18n'
import { href } from '../router'
import { addBookings, exampleEmails, parseBooking } from '../services/bookings'
import { useStore } from '../store'
import type { Booking, Trip } from '../types'

type Result = { added: number; duplicates: number } | null

/** ON-06. Mailbox access is not connected; pasted e-mails go through the same checks an import will. */
export function Bookings({ trip }: { trip: Trip }) {
  const { t, lang, updateTrip } = useStore()
  const listTitle = useRef<HTMLHeadingElement>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState<Key | null>(null)
  const [result, setResult] = useState<Result>(null)

  function add(incoming: Booking[]) {
    const { bookings, added, duplicates } = addBookings(trip.bookings, incoming)
    updateTrip(trip.id, (x) => ({ ...x, bookings }))
    setResult({ added, duplicates })
    setError(null)
    listTitle.current?.focus({ preventScroll: true })
  }

  function readEmail() {
    setResult(null)
    if (!text.trim()) return setError('import.empty')
    const booking = parseBooking(text, 'email')
    if (!booking) return setError('import.unknown')
    add([booking])
    setText('')
  }

  const unclear = trip.bookings.some((x) => x.needsReview)
  const hasExamples = trip.bookings.some((x) => x.source === 'example')
  return (
    <Layout step={{ flow: 'organizer', at: 3 }}>
      <Title>{t('import.title')}</Title>
      <p className="lead">{t('import.lead')}</p>
      <section className="card stack">
        <Field label={t('import.paste')} hint={t('import.pasteHint')} error={error ? t(error) : undefined}>
          {(ids) => <textarea {...ids} className="input" rows={6} maxLength={20000} value={text} onChange={(e) => { setText(e.target.value); setError(null) }} />}
        </Field>
        <div className="actions start">
          <Button onClick={readEmail}>{t('import.add')}</Button>
          {!hasExamples && (
            <Button variant="ghost" onClick={() => add(exampleEmails(trip, lang).flatMap((email) => parseBooking(email, 'example') ?? []))}>
              {t('import.example')}
            </Button>
          )}
        </div>
        <p className="hint">{t('import.gmail')}</p>
      </section>
      <div role="status">
        {result && (
          <Alert tone="success">
            {t('import.added', { n: result.added })} {result.duplicates > 0 && t('import.duplicates', { n: result.duplicates })}
          </Alert>
        )}
      </div>
      <section aria-labelledby="bookings">
        <h2 id="bookings" ref={listTitle} tabIndex={-1}>{t('import.list')}</h2>
        <BookingList trip={trip} />
      </section>
      <div className="actions">
        {trip.bookings.length === 0 ? (
          <LinkButton variant="primary" size="l" href={href('friends', trip.id)}>{t('import.skip')}</LinkButton>
        ) : (
          <LinkButton variant="primary" size="l" href={href(unclear ? 'review' : 'friends', trip.id)}>{t(unclear ? 'import.check' : 'import.continue')}</LinkButton>
        )}
      </div>
    </Layout>
  )
}
