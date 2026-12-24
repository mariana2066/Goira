import { useEffect, useState, type FormEvent } from 'react'
import { GoogleMark } from '../components/GoogleMark'
import { Layout } from '../components/Layout'
import { Photo } from '../components/Photo'
import { Alert, Button, TextField, Title, focusFirstError } from '../components/ui'
import { isInvitation, nextAfterSave } from '../flow'
import type { Key } from '../i18n'
import { destinationName } from '../lib/destinations'
import { go } from '../router'
import { client } from '../services/client'
import { newId } from '../services/draft'
import { rememberPending, useStore, withMe } from '../store'
import type { Trip } from '../types'

/**
 * ON-04, and the sign-in page when there is no trip. Google is the only way in.
 * After Google the store finishes what the person started (see `finish` there).
 * In the one-file and guest previews the account exists only in this browser, so a name and an address are typed in.
 */
export function SignUp({ trip }: { trip?: Trip }) {
  const { state, t, lang, update, online, signInFailed, saveTrip } = useStore()
  const joining = trip !== undefined && isInvitation(trip)
  const signedIn = online && state.user !== null
  const [name, setName] = useState(state.user?.name ?? '')
  const [email, setEmail] = useState(state.user?.email ?? '')
  const [errors, setErrors] = useState<{ name?: true; email?: true }>({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Key | null>(null)

  // "Back" from Google's page may show this page exactly as it was left, with the button still busy.
  useEffect(() => {
    const wake = (event: PageTransitionEvent) => event.persisted && setBusy(false)
    window.addEventListener('pageshow', wake)
    return () => window.removeEventListener('pageshow', wake)
  }, [])

  async function openGoogle() {
    setBusy(true)
    setFailure(null)
    rememberPending({ trip: trip?.id ?? '' })
    const { error } = await client!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname, queryParams: { prompt: 'select_account' } },
    })
    if (!error) return
    setBusy(false)
    setFailure('google.offline')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trip && signedIn) return go('trips')
    const found: typeof errors = {}
    if (!name.trim()) found.name = true
    if (!signedIn && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = true
    setErrors(found)
    setFailure(null)
    if (found.name || found.email) return focusFirstError(event.currentTarget)

    if (!trip) {
      update((s) => ({ ...s, user: { id: newId(), name: name.trim(), email: email.trim() } }))
      return go('trips')
    }

    const next = joining && state.style ? 'trip' : nextAfterSave(state)
    if (signedIn) {
      setBusy(true)
      try {
        await saveTrip(trip, name.trim())
      } catch {
        setBusy(false)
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
  const place = trip ? destinationName(trip.destination, lang) : ''
  const asksName = trip !== undefined || !signedIn
  const problem = <div role="alert">{failure && <Alert tone="error">{t(failure)}</Alert>}</div>
  return (
    <Layout photos step={step} back={!trip ? ['start', ''] : joining ? undefined : ['draft', trip.id]}>
      <Title>{t(!trip ? 'signin.title' : joining ? 'signup.titleJoin' : 'signup.title')}</Title>
      <p className="lead">{t(!trip ? 'signin.lead' : joining ? 'signup.leadJoin' : 'signup.lead', { place })}</p>
      <div className="card split-card">
        {online && !signedIn ? (
          <section>
            {signInFailed && !failure && <Alert tone="warning">{t('google.failed')}</Alert>}
            {problem}
            <button type="button" className="button google size-l" disabled={busy} onClick={openGoogle}>
              <GoogleMark />
              {t(busy ? 'google.busy' : 'google.button')}
            </button>
            <p className="hint">{t('google.hint')}</p>
          </section>
        ) : (
          <form noValidate onSubmit={submit}>
            {asksName && <TextField label={t('signup.name')} hint={t('signup.nameHint')} error={errors.name && t('signup.nameError')} autoComplete="given-name" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />}
            {!online && <TextField label={t('signup.email')} error={errors.email && t('signup.emailError')} type="email" autoComplete="email" maxLength={200} required value={email} onChange={(e) => setEmail(e.target.value)} />}
            {!online && <Alert>{t('signup.demo')}</Alert>}
            {problem}
            <Button type="submit" variant="primary" size="l" disabled={busy}>{t(!trip ? (signedIn ? 'app.toTrips' : 'home.signIn') : joining ? 'signup.submitJoin' : 'signup.submit')}</Button>
          </form>
        )}
        <Photo destination={trip?.destination || 'Greece'} />
      </div>
    </Layout>
  )
}
