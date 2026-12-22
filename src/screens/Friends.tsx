import { Copy, Eye, UserPlus, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { MemberList } from '../components/MemberList'
import { Alert, Button, Field, IconButton, LinkButton, TextField, Title, focusFirstError } from '../components/ui'
import type { Key } from '../i18n'
import { encodeInvite } from '../lib/invite'
import { go, href } from '../router'
import { newId } from '../services/draft'
import { useStore } from '../store'
import type { Trip } from '../types'

/** ON-07. */
export function Friends({ trip }: { trip: Trip }) {
  const { t, updateTrip, enterGuest, online } = useStore()
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<Key | null>(null)
  const linkRef = useRef<HTMLInputElement>(null)

  // The server makes the code when the trip is saved, a moment after sign-up.
  const code = online ? trip.invite : encodeInvite(trip)
  const link = code ? `${window.location.href.split('#')[0]}${href('join', code)}` : ''

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('yes')
    } catch {
      setCopied('failed')
      linkRef.current?.select()
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = name.trim()
    const problem = !value ? 'invite.nameError' : trip.members.some((m) => m.name.toLowerCase() === value.toLowerCase()) ? 'invite.nameTwice' : null
    setError(problem)
    if (problem) return focusFirstError(event.currentTarget)
    updateTrip(trip.id, (x) => ({ ...x, members: [...x.members, { id: newId(), name: value, email: '', status: 'invited' }] }))
    setName('')
  }

  return (
    <Layout step={{ flow: 'organizer', at: 4 }}>
      <Title>{t('invite.title')}</Title>
      <p className="lead">{t('invite.lead')}</p>
      <section className="card stack">
        <Field label={t('invite.link')} hint={t('invite.linkHint')}>
          {(ids) => (
            <div className="inline-form">
              <input {...ids} ref={linkRef} className="input" readOnly value={link} placeholder={t('invite.preparing')} onFocus={(e) => e.target.select()} />
              <Button variant="secondary" icon={Copy} disabled={!code} onClick={copy}>{t('invite.copy')}</Button>
            </div>
          )}
        </Field>
        <div role="status">
          {copied && <Alert tone={copied === 'yes' ? 'success' : 'warning'}>{t(copied === 'yes' ? 'invite.copied' : 'invite.copyFail')}</Alert>}
        </div>
        <div>
          <Button variant="ghost" icon={Eye} disabled={!code} onClick={() => { enterGuest(); go('join', code) }}>{t('invite.preview')}</Button>
        </div>
      </section>
      <section className="card stack" aria-labelledby="who">
        <h2 id="who">{t('invite.who')}</h2>
        <p className="hint">{t('invite.whoHint')}</p>
        <MemberList
          members={trip.members}
          action={(member) =>
            member.status === 'invited' && (
              <IconButton icon={X} label={t('member.remove', { text: member.name })} onClick={() => updateTrip(trip.id, (x) => ({ ...x, members: x.members.filter((m) => m.id !== member.id) }))} />
            )
          }
        />
        <form className="add-friend" noValidate onSubmit={add}>
          <TextField label={t('invite.name')} error={error ? t(error) : undefined} value={name} maxLength={60} autoComplete="off" onChange={(e) => { setName(e.target.value); setError(null) }} />
          <Button type="submit" icon={UserPlus}>{t('invite.add')}</Button>
        </form>
      </section>
      <div className="actions">
        <p className="hint">{t('invite.later')}</p>
        <LinkButton variant="primary" size="l" href={href('trip', trip.id)}>{t('invite.finish')}</LinkButton>
      </div>
    </Layout>
  )
}
