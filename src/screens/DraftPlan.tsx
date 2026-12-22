import { Pencil, UserPlus } from 'lucide-react'
import { Layout } from '../components/Layout'
import { Plan } from '../components/Plan'
import { TripStats } from '../components/TripStats'
import { Alert, Button, LinkButton, Title } from '../components/ui'
import { nextAfterSave } from '../flow'
import { formatRange } from '../lib/dates'
import { destinationName, findDestination } from '../lib/destinations'
import { go, href } from '../router'
import { useStore, withMe } from '../store'
import type { Trip } from '../types'

/** ON-03. Open to everyone; saving or inviting leads to sign-up. */
export function DraftPlan({ trip }: { trip: Trip }) {
  const { state, t, lang, updateTrip } = useStore()

  function save() {
    if (!state.user?.name) return go('signup', trip.id)
    updateTrip(trip.id, (x) => ({ ...withMe(x, state, 'owner'), saved: true }))
    go(nextAfterSave(state), trip.id)
  }

  const facts = [formatRange(trip.start, trip.end, lang), trip.wishes].filter(Boolean).join(' · ')
  return (
    <Layout step={{ flow: 'organizer', at: 1 }} wide>
      <Title>{t('draft.title', { place: destinationName(trip.destination, lang) })}</Title>
      <p className="lead">{t('draft.lead')}</p>
      <div className="facts">
        {facts && <p>{facts}</p>}
        <LinkButton variant="ghost" icon={Pencil} href={href('edit', trip.id)}>{t('draft.edit')}</LinkButton>
      </div>
      {!trip.start && <Alert>{t('draft.noDates', { n: trip.draft.days.length })}</Alert>}
      {!findDestination(trip.destination)?.destination.places.length && <Alert>{t('draft.noPlaces')}</Alert>}
      <TripStats trip={trip} />
      <Plan trip={trip} />
      <div className="action-bar">
        {!state.user && <p className="hint">{t('draft.saveHint')}</p>}
        <Button variant="secondary" size="l" icon={UserPlus} onClick={save}>{t('draft.invite')}</Button>
        <Button variant="primary" size="l" onClick={save}>{t('draft.save')}</Button>
      </div>
    </Layout>
  )
}
