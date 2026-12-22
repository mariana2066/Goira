import { useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { Alert, Button, TextField, Title, focusFirstError } from '../components/ui'
import { isInvitation, nextAfterSave } from '../flow'
import type { Key } from '../i18n'
import { destinationName } from '../lib/destinations'
import { go } from '../router'
import { client } from '../services/client'
import { newId } from '../services/draft'
import { rememberPending, useStore, withMe } from '../store'
import type { Trip } from '../types'

const LETTER_ERRORS: Record<string, Key> = {
  over_email_send_rate_limit: 'letter.limit',
  over_request_rate_limit: 'letter.limit',
  email_address_not_authorized: 'letter.notAllowed',
  email_address_invalid: 'signup.emailError',
}

/**
 * ON-04, and the sign-in page when there is no trip.
 * The person gets a link by email; the new tab finishes what they started (see `finish` in the store).
 * In the one-file and guest previews the account exists only in this browser.
 */
export function SignUp({ trip }: { trip?: Trip }) {
  const { state, t, lang, update, online, linkProblem, saveTrip } = useStore()
  const joining = trip !== undefined && isInvitation(trip)
  const signedIn = online && state.user !== null
  const [name, setName] = useState(state.user?.name ?? '')
  const [email, setEmail] = useState(state.user?.email ?? '')
  const [errors, setErrors] = useState<{ name?: true; email?: true }>({})
  const [status, setStatus] = useState<'form' | 'busy' | 'sent'>('form')
  const [failure, setFailure] = useState<Key | null>(null)

  async function sendLetter() {
    rememberPending({ name: name.trim(), trip: trip?.id ?? '' })
    const { error } = await client!.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + window.location.pathname },
    })
    if (error) setFailure(LETTER_ERRORS[error.code ?? ''] ?? 'letter.failed')
    setStatus(error ? 'form' : 'sent')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: typeof errors = {}
    if (trip && !name.trim()) found.name = true
    if (!signedIn && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = true
    setErrors(found)
    setFailure(null)
    if (found.name || found.email) return focusFirstError(event.currentTarget)

    if (online && !signedIn) {
      setStatus('busy')
      return sendLetter()
    }
    if (!trip) return go('trips')
    const next = joining && state.style ? 'trip' : nextAfterSave(state)
    if (signedIn) {
      setStatus('busy')
      try {
        await saveTrip(trip, name.trim())
      } catch {
        setStatus('form')
        return setFailure('app.offline')
      }
    } else {
      const user = { id: state.user?.id ?? newId(), name: name.trim(), email: email.trim() }
      const after = { ...state, user }
      update((s) => ({
        ...s,
        user,
        trips: s.trips.map((x) => (x.id === trip.id ? { ...withMe(x, after, joining ? 'joined' : 'owner'), saved: true } : x)),
      }))
    }
    go(next, trip.id, { replace: true })
  }

  const step = !trip ? undefined : joining ? ({ flow: 'guest', at: 1 } as const) : ({ flow: 'organizer', at: 1 } as const)
  if (status === 'sent') {
    return (
      <Layout step={step}>
        <Title>{t('letter.title')}</Title>
        <p className="lead" role="status">{t(trip ? 'letter.text' : 'letter.textSignIn', { email: email.trim() })}</p>
        <Button size="l" onClick={() => setStatus('form')}>{t('letter.again')}</Button>
      </Layout>
    )
  }
  const place = trip ? destinationName(trip.destination, lang) : ''
  const submitLabel = online && !signedIn ? 'signup.send' : joining ? 'signup.submitJoin' : 'signup.submit'
  return (
    <Layout step={step} back={!trip ? ['trips', ''] : joining ? undefined : ['draft', trip.id]}>
      <Title>{t(!trip ? 'signin.title' : joining ? 'signup.titleJoin' : 'signup.title')}</Title>
      <p className="lead">{t(!trip ? 'signin.lead' : joining ? 'signup.leadJoin' : 'signup.lead', { place })}</p>
      {linkProblem && !signedIn && <Alert tone="warning">{t('letter.problem')}</Alert>}
      <form className="card narrow" noValidate onSubmit={submit}>
        {trip && <TextField label={t('signup.name')} hint={t('signup.nameHint')} error={errors.name && t('signup.nameError')} autoComplete="given-name" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />}
        {!signedIn && <TextField label={t('signup.email')} hint={online ? t('signup.letterHint') : undefined} error={errors.email && t('signup.emailError')} type="email" autoComplete="email" maxLength={200} required value={email} onChange={(e) => setEmail(e.target.value)} />}
        {!online && <Alert>{t('signup.demo')}</Alert>}
        <div role="alert">{failure && <Alert tone="error">{t(failure)}</Alert>}</div>
        <Button type="submit" variant="primary" size="l" disabled={status === 'busy'}>{t(submitLabel)}</Button>
      </form>
    </Layout>
  )
}
