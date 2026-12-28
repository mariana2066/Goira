import { Sparkles } from 'lucide-react'
import { SaveButton } from '../components/Cards'
import { Hero } from '../components/Hero'
import { Layout } from '../components/Layout'
import { Badge, LinkButton } from '../components/ui'
import type { Guide } from '../lib/guides'
import { href } from '../router'
import { useStore } from '../store'

export function GuidePage({ guide }: { guide: Guide }) {
  const { t, lang } = useStore()
  return (
    <Layout wide back={['inspiration', '']}>
      <Hero
        destination={guide.en}
        above={guide.country?.[lang]}
        title={guide[lang]}
        below={guide.line?.[lang]}
        action={
          <div className="actions start">
            <LinkButton variant="primary" size="l" icon={Sparkles} href={href('new', guide[lang])}>{t('guide.plan')}</LinkButton>
            <SaveButton guide={guide} />
          </div>
        }
      />
      <section className="block" aria-labelledby="guide-places">
        <h2 id="guide-places">{t('guide.what')}</h2>
        <ul className="place-grid">
          {guide.places.map((place) => (
            <li className="card" key={place.id}>
              <h3>{place[lang]}</h3>
              <span className="badges">{place.tags.map((tag) => <Badge key={tag} tone="accent">{t(`style.interest.${tag}`)}</Badge>)}</span>
            </li>
          ))}
        </ul>
      </section>
    </Layout>
  )
}
