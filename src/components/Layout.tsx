import { ArrowLeft, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Key } from '../i18n'
import { go, href, type Page } from '../router'
import { useStore } from '../store'
import type { Lang } from '../types'
import { Button } from './ui'

function Header() {
  const { state, t, lang, update, space, leaveGuest, sync, retry } = useStore()
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          // The hash belongs to the router, so the link moves focus itself.
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        {t('app.skip')}
      </a>
      {space === 'guest' && (
        <div className="guest-banner">
          <span>{t('app.guestBanner')}</span>
          <Button
            variant="outline"
            onClick={() => {
              leaveGuest()
              go('trips')
            }}
          >
            {t('app.guestExit')}
          </Button>
        </div>
      )}
      <div role="status">
        {sync === 'error' && (
          <div className="guest-banner">
            <span>{t('app.syncError')}</span>
            <Button variant="outline" onClick={retry}>{t('app.retry')}</Button>
          </div>
        )}
      </div>
      <header className="header">
        <a className="logo" href={href('start')} aria-label="Goira">
          goira<span>.</span>
        </a>
        <nav className="header-actions">
          {state.lang && state.trips.length > 0 && (
            <a className="button ghost size-m" href={href('trips')}>
              {t('app.trips')}
            </a>
          )}
          {state.lang && (
            <label>
              <span className="sr-only">{t('app.language')}</span>
              <select
                className="input select"
                value={lang}
                onChange={(event) => {
                  const next = event.target.value as Lang
                  update((s) => ({ ...s, lang: next }))
                }}
              >
                <option value="en" lang="en">English</option>
                <option value="uk" lang="uk">Українська</option>
              </select>
            </label>
          )}
        </nav>
      </header>
    </>
  )
}

const FLOWS = {
  organizer: ['trip', 'draft', 'style', 'import', 'invite'],
  guest: ['summary', 'signup', 'style'],
} as const
export type Step = { flow: 'organizer'; at: number } | { flow: 'guest'; at: number }

function Stepper({ flow, at }: Step) {
  const { t } = useStore()
  return (
    <ol className="stepper" aria-label={t('app.steps')}>
      {FLOWS[flow].map((name, index) => (
        <li key={name} className={index < at ? 'done' : index === at ? 'current' : ''} aria-current={index === at ? 'step' : undefined}>
          <span className="step-mark" aria-hidden>
            {index < at ? <Check size={16} strokeWidth={2} /> : index + 1}
          </span>
          {t(`step.${name}` as Key)}
          {index < at && <span className="sr-only">, {t('app.stepDone')}</span>}
        </li>
      ))}
    </ol>
  )
}

export function Layout({ step, back, wide, children }: { step?: Step; back?: [Page, string]; wide?: boolean; children: ReactNode }) {
  const { t } = useStore()
  return (
    <div className={step ? 'page onboarding' : 'page'}>
      <Header />
      <main id="main" tabIndex={-1} className={wide ? 'main wide' : 'main'}>
        {step && <Stepper {...step} />}
        {back && (
          <a className="back" href={href(...back)}>
            <ArrowLeft size={20} strokeWidth={1.6} aria-hidden />
            {t('app.back')}
          </a>
        )}
        {children}
      </main>
    </div>
  )
}
