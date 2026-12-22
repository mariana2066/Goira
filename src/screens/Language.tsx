import { useState } from 'react'
import { Artwork } from '../components/Artwork'
import { Button, Title } from '../components/ui'
import { translate } from '../i18n'
import { useStore } from '../store'
import type { Lang } from '../types'

const OPTIONS: { value: Lang; name: string }[] = [
  { value: 'en', name: 'English' },
  { value: 'uk', name: 'Українська' },
]

/** ON-01. Shown on the first launch only. */
export function Language() {
  const { update } = useStore()
  const [lang, setLang] = useState<Lang>('en')
  return (
    <div className="language">
      <main className="language-side" lang={lang}>
        <span className="logo">
          goira<span>.</span>
        </span>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            update((s) => ({ ...s, lang }))
          }}
        >
          <Title>{translate(lang, 'lang.title')}</Title>
          <p className="lead">{translate(lang, 'lang.lead')}</p>
          <fieldset className="options">
            <legend className="sr-only">{translate(lang, 'lang.title')}</legend>
            {OPTIONS.map(({ value, name }) => (
              <label className="option" key={value} lang={value}>
                <input type="radio" name="lang" value={value} checked={lang === value} onChange={() => setLang(value)} />
                {name}
              </label>
            ))}
          </fieldset>
          <Button type="submit" variant="primary" size="l">
            {translate(lang, 'lang.continue')}
          </Button>
        </form>
      </main>
      <Artwork />
    </div>
  )
}
