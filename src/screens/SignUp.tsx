import { useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { Alert, Button, TextField, Title, focusFirstError } from '../components/ui'
import { destinationName } from '../lib/destinations'
import { isInvitation, nextAfterSave } from '../flow'
import { go } from '../router'
import { newId } from '../services/draft'
import { useStore, withMe } from '../store'
import type { Trip } from '../types'

/** ON-04. A stand-in: it keeps a name and an address in this browser and deliberately asks for no password. */
export function SignUp({ trip }: { trip: Trip }) {
  const { state, t, lang, update } = useStore()
  const joining = isInvitation(trip)
  const [name, setName] = useState(state.user?.name ?? '')
  const [email, setEmail] = useState(state.user?.email ?? '')
  const [errors, setErrors] = useState<{ name?: true; email?: true }>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: typeof errors = {}
    if (!name.trim()) found.name = true
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = true
    setErrors(found)
    if (found.name || found.email) return focusFirstError(event.currentTarget)

    const user = { id: state.user?.id ?? newId(), name: name.trim(), email: email.trim() }
    const signedIn = { ...state, user }
    update((s) => ({
      ...s,
      user,
      trips: s.trips.map((x) => (x.id === trip.id ? { ...withMe(x, signedIn, joining ? 'joined' : 'owner'), saved: true } : x)),
    }))
    go(joining && state.style ? 'trip' : nextAfterSave(signedIn), trip.id, { replace: true })
  }

  return (
    <Layout step={joining ? { flow: 'guest', at: 1 } : { flow: 'organizer', at: 1 }} back={joining ? undefined : ['draft', trip.id]}>
      <Title>{t(joining ? 'signup.titleJoin' : 'signup.title')}</Title>
      <p className="lead">{t(joining ? 'signup.leadJoin' : 'signup.lead', { place: destinationName(trip.destination, lang) })}</p>
      <form className="card narrow" noValidate onSubmit={submit}>
        <TextField label={t('signup.name')} hint={t('signup.nameHint')} error={errors.name && t('signup.nameError')} autoComplete="given-name" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label={t('signup.email')} error={errors.email && t('signup.emailError')} type="email" autoComplete="email" maxLength={200} required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Alert>{t('signup.demo')}</Alert>
        <Button type="submit" variant="primary" size="l">{t(joining ? 'signup.submitJoin' : 'signup.submit')}</Button>
      </form>
    </Layout>
  )
}
