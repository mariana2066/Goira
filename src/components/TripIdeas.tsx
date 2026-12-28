import { ArrowRight, Waves } from 'lucide-react'
import { useId } from 'react'
import { ESCAPES, STORIES } from '../lib/ideas'
import { href } from '../router'
import { useStore } from '../store'
import { Photo } from './Photo'

/** Two rows of photo cards: places to start a trip from, and guides by Goira. A row scrolls sideways when it doesn't fit. */
export function TripIdeas() {
  const { t, lang } = useStore()
  const id = useId()
  return (
    <section className="block ideas" aria-labelledby={id}>
      <div className="section-head"><h2 id={id}>{t('ideas.title')}</h2></div>

      <div className="ideas-head">
        <h3 id={`${id}-escapes`}>{t('ideas.escapes')}<Waves size={20} strokeWidth={1.5} aria-hidden /></h3>
      </div>
      <ul className="idea-row" aria-labelledby={`${id}-escapes`}>
        {ESCAPES.map((escape) => (
          <li key={escape.photo}>
            <a className="idea-card" href={href('new', escape[lang])}>
              <Photo id={escape.photo} />
              <span className="idea-text"><strong>{escape[lang]}</strong><span>{escape.region[lang]}</span></span>
            </a>
          </li>
        ))}
      </ul>

      <div className="ideas-head">
        <h3 id={`${id}-stories`}>{t('ideas.stories')}</h3>
        <a className="round-link" href={href('inspiration')} aria-label={t('ideas.all')} title={t('ideas.all')}><ArrowRight size={20} strokeWidth={1.5} aria-hidden /></a>
      </div>
      <ul className="idea-row tall" aria-labelledby={`${id}-stories`}>
        {STORIES.map(({ guide, title }) => (
          <li key={guide.id}>
            <a className="idea-card" href={href('guide', guide.id)}>
              <Photo id={guide.id} />
              <span className="idea-author" aria-hidden>g<span /></span>
              <span className="idea-text"><strong>{title[lang]}</strong></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
