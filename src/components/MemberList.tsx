import type { ReactNode } from 'react'
import { useStore } from '../store'
import type { Member } from '../types'

export function MemberList({ members, action }: { members: Member[]; action?: (member: Member) => ReactNode }) {
  const { state, t } = useStore()
  return (
    <ul className="members">
      {members.map((member, index) => (
        <li key={member.id}>
          <span className={`avatar tone-${index % 5}`} aria-hidden>{(member.name.trim()[0] ?? '?').toUpperCase()}</span>
          <span>
            <strong>{member.name || '?'}</strong>
            {member.id === state.user?.id && ` (${t('member.you')})`}
            <span className="hint">{t(`member.${member.status}`)}</span>
          </span>
          {action?.(member)}
        </li>
      ))}
    </ul>
  )
}
