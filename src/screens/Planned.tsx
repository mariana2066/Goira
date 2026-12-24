import { Construction } from 'lucide-react'
import { Layout } from '../components/Layout'
import { Badge, LinkButton, Title } from '../components/ui'
import { href, type Page } from '../router'
import { useStore } from '../store'

const NEXT = { assistant: 'start', saved: 'inspiration', notifications: 'trips' } as const satisfies Partial<Record<Page, Page>>
export type PlannedPage = keyof typeof NEXT

/** A section of the menu that isn't built yet. It says so, and leads to what already works. */
export function Planned({ page }: { page: PlannedPage }) {
  const { state, t } = useStore()
  return (
    <Layout>
      <Title>{t(`nav.${page}`)}</Title>
      <p className="lead">{t(`${page}.lead`)}</p>
      <section className="card stack" aria-labelledby="planned">
        <div className="card-head">
          <h2 id="planned">{t('planned.what')}</h2>
          <Badge tone="info" icon={Construction}>{t('planned.badge')}</Badge>
        </div>
        <ul className="bullets">
          {([1, 2, 3] as const).filter((n) => page !== 'saved' || n < 3).map((n) => (
            <li key={n}>{t(`${page}.${n}` as Parameters<typeof t>[0])}</li>
          ))}
        </ul>
        {page !== 'assistant' && !state.user && <p className="hint">{t('planned.account')}</p>}
        <LinkButton href={href(NEXT[page])}>{t(`${page}.action`)}</LinkButton>
      </section>
    </Layout>
  )
}
