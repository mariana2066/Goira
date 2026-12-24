import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { GuideCards } from '../components/Cards'
import { Layout } from '../components/Layout'
import { TextField, Title } from '../components/ui'
import { searchGuides } from '../lib/guides'
import { href } from '../router'
import { useStore } from '../store'

export function SearchPage({ words: initial }: { words: string }) {
  const { t, lang } = useStore()
  const [words, setWords] = useState(initial)
  const { guides, places } = searchGuides(words)
  const count = guides.length + places.length
  return (
    <Layout wide>
      <Title>{t('search.title')}</Title>
      <p className="lead">{t('search.lead')}</p>
      <div role="search">
        <TextField label={t('search.label')} type="search" maxLength={80} value={words} onChange={(event) => setWords(event.target.value)} />
      </div>
      <p role="status">{words.trim() && (count ? t('search.found', { n: count }) : t('search.none'))}</p>
      {guides.length > 0 && (
        <section className="block" aria-labelledby="found-guides">
          <h2 id="found-guides">{t('search.guides')}</h2>
          <GuideCards guides={guides} heading="h3" />
        </section>
      )}
      {places.length > 0 && (
        <section className="block" aria-labelledby="found-places">
          <h2 id="found-places">{t('search.places')}</h2>
          <ul className="place-grid">
            {places.map(({ guide, place }) => (
              <li key={`${guide.id}:${place.id}`}>
                <a className="card place-link" href={href('guide', guide.id)}>
                  <h3>{place[lang]}</h3>
                  <p><MapPin size={20} strokeWidth={1.5} aria-hidden />{guide[lang]}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Layout>
  )
}
