import { useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { Button, TextField, Title, focusFirstError } from '../components/ui'
import type { Key } from '../i18n'
import { go } from '../router'
import { useStore } from '../store'
import type { Booking, Trip } from '../types'

/** ON-06a. One unclear booking at a time; the step ends when none are left. */
export function Review({ trip }: { trip: Trip }) {
  const { t, updateTrip } = useStore()
  const queue = trip.bookings.filter((x) => x.needsReview)

  function settle(id: string, booking: Booking | null) {
    updateTrip(trip.id, (x) => ({ ...x, bookings: x.bookings.flatMap((b) => (b.id !== id ? [b] : booking ? [booking] : [])) }))
    if (queue.length <= 1) go('friends', trip.id, { replace: true })
  }

  return (
    <Layout step={{ flow: 'organizer', at: 3 }} back={['bookings', trip.id]}>
      <Title>{t('review.title')}</Title>
      <p className="lead">{t('review.lead')}</p>
      {queue[0] && <ReviewForm key={queue[0].id} booking={queue[0]} onSettle={(result) => settle(queue[0].id, result)} />}
    </Layout>
  )
}

function ReviewForm({ booking, onSettle }: { booking: Booking; onSettle: (booking: Booking | null) => void }) {
  const { t } = useStore()
  const [draft, setDraft] = useState(booking)
  const [errors, setErrors] = useState<Partial<Record<'title' | 'start' | 'end', Key>>>({})
  const isHotel = booking.kind === 'hotel'
  const set = (part: Partial<Booking>) => setDraft((x) => ({ ...x, ...part }))
  const missing = (value: string) => (value ? undefined : t('review.missing'))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: typeof errors = {}
    if (!draft.title.trim()) found.title = 'review.nameError'
    if (!draft.start) found.start = 'review.dateError'
    if (isHotel && !draft.end) found.end = 'review.dateError'
    if (isHotel && draft.start && draft.end && draft.end < draft.start) found.end = 'review.endError'
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError(event.currentTarget)
    onSettle({ ...draft, title: draft.title.trim(), code: draft.code.trim(), needsReview: false })
  }

  return (
    <form className="card stack" noValidate onSubmit={submit}>
      <h2>{t(`booking.${booking.kind}`)}</h2>
      <div className="grid">
        <TextField label={t(`review.name.${booking.kind}`)} hint={missing(booking.title)} error={errors.title && t(errors.title)} value={draft.title} maxLength={100} required onChange={(e) => set({ title: e.target.value })} />
        <TextField label={t('booking.code')} note={t('trip.optional')} hint={missing(booking.code)} value={draft.code} maxLength={30} onChange={(e) => set({ code: e.target.value })} />
        <TextField label={t(`review.start.${booking.kind}`)} hint={missing(booking.start)} error={errors.start && t(errors.start)} type="date" value={draft.start} required onChange={(e) => set({ start: e.target.value })} />
        {isHotel && <TextField label={t('review.end')} hint={missing(booking.end)} error={errors.end && t(errors.end)} type="date" value={draft.end} required onChange={(e) => set({ end: e.target.value })} />}
      </div>
      <label className="check">
        <input type="checkbox" checked={draft.paid} onChange={(e) => set({ paid: e.target.checked })} />
        {t(`review.paid.${booking.kind}`)}
      </label>
      <div className="actions">
        <Button variant="ghost" size="l" onClick={() => onSettle(null)}>{t('booking.delete')}</Button>
        <Button type="submit" variant="primary" size="l">{t('review.submit')}</Button>
      </div>
    </form>
  )
}
