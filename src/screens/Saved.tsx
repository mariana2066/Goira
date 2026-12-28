import { Heart } from 'lucide-react'
import { GuideCards } from '../components/Cards'
import { Layout } from '../components/Layout'
import { LinkButton, Title } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { href } from '../router'
import { useStore } from '../store'

export function Saved() {
  const { state, t } = useStore()
  const guides = GUIDES.filter((x) => state.saved.includes(x.id))
  return (
    <Layout wide>
      <Title>{t('nav.saved')}</Title>
      <p className="lead">{t('saved.lead')}</p>
      {guides.length > 0 ? (
        <GuideCards guides={guides} />
      ) : (
        <div className="empty">
          <span className="round-icon"><Heart size={24} strokeWidth={1.5} aria-hidden /></span>
          <h2>{t('saved.empty')}</h2>
          <p>{t('saved.emptyText')}</p>
          <LinkButton variant="primary" size="l" href={href('inspiration')}>{t('saved.action')}</LinkButton>
        </div>
      )}
    </Layout>
  )
}
