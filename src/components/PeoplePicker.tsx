import { useState } from 'react'
import { useStore } from '../store'
import { Modal } from './Modal'
import { Stepper } from './Stepper'
import { Button } from './ui'

export type Party = { adults: number; children: number; infants: number; pets: number }
export const MAX_PEOPLE = 50
const MAX_PETS = 10

/** Everyone who travels. Pets are counted apart. */
export const partySize = ({ adults, children, infants }: Party) => adults + children + infants

/** The window "Who". Nothing changes on the page until "Update" is pressed. */
export function PeoplePicker({ party, onChange, onClose }: { party: Party; onChange: (party: Party) => void; onClose: () => void }) {
  const { t } = useStore()
  const [draft, setDraft] = useState(party)
  const size = partySize(draft)
  return (
    <Modal
      title={t('starter.who')}
      head={<p className="hint" role="status">{t(size === 1 ? 'who.one' : 'who.many', { n: size })}</p>}
      footer={<Button variant="primary" size="l" onClick={() => onChange(draft)}>{t('modal.update')}</Button>}
      onClose={onClose}
    >
      {(['adults', 'children', 'infants', 'pets'] as const).map((kind) => (
        <Stepper
          key={kind}
          label={t(`who.${kind}`)}
          note={kind === 'pets' ? undefined : t(`who.${kind}Note`)}
          value={draft[kind]}
          min={kind === 'adults' ? 1 : 0}
          max={kind === 'pets' ? MAX_PETS : draft[kind] + MAX_PEOPLE - size}
          onChange={(value) => setDraft({ ...draft, [kind]: value })}
        />
      ))}
    </Modal>
  )
}
