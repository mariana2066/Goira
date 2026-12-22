import { ArrowLeft, Check, Luggage, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { tripHref } from '../flow'
import type { Key } from '../i18n'
import { destinationName } from '../lib/destinations'
import { go, href, parseRoute, useHash, type Page } from '../router'
import { useStore } from '../store'
import type { Lang } from '../types'
import { Cover } from './Cover'
import { Button, LinkButton } from './ui'

function Header({ shell }: { shell: boolean }) {
  const route = parseRoute(useHash())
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
        <aside className="guest-banner">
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
        </aside>
      )}
      <div role="status">
        {sync === 'error' && (
          <div className="guest-banner">
            <span>{t('app.syncError')}</span>
            <Button variant="outline" onClick={retry}>{t('app.retry')}</Button>
          </div>
        )}
      </div>
      <header className={shell ? 'header shell-header' : 'header'}>
        <a className="logo" href={href('start')} aria-label="Goira">
          goira<span>.</span>
        </a>
        {shell ? (
          <nav className="side-nav" aria-label={t('app.menu')}>
            <a className="nav-link" href={href('trips')} aria-current={route.page === 'trips' || route.page === 'start' ? 'page' : undefined}>
              <Luggage size={20} strokeWidth={1.6} aria-hidden />
              {t('app.trips')}
            </a>
            {state.trips.length > 0 && (
              <ul className="nav-trips">
                {state.trips.map((trip) => (
                  <li key={trip.id}>
                    <a className="nav-link" href={tripHref(trip)} aria-current={route.id === trip.id ? 'page' : undefined}>
                      <Cover destination={trip.destination} />
                      {destinationName(trip.destination, lang)}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {state.trips.length > 0 && <LinkButton variant="primary" icon={Plus} href={href('new')}>{t('home.create')}</LinkButton>}
          </nav>
        ) : (
          state.trips.length > 0 && (
            <nav className="top-nav" aria-label={t('app.menu')}>
              <LinkButton variant="ghost" icon={Luggage} href={href('trips')}>{t('app.trips')}</LinkButton>
            </nav>
          )
        )}
        <div className="header-actions">
          {state.user && (
            <span className="account">
              <span className="avatar tone-0" aria-hidden>{(state.user.name.trim()[0] ?? '?').toUpperCase()}</span>
              <span>{state.user.name || state.user.email}</span>
            </span>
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
        </div>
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
          <span>{t(`step.${name}` as Key)}</span>
          {index < at && <span className="sr-only">, {t('app.stepDone')}</span>}
        </li>
      ))}
    </ol>
  )
}

export function Layout({ step, back, wide, children }: { step?: Step; back?: [Page, string]; wide?: boolean; children: ReactNode }) {
  const { t } = useStore()
  return (
    <div className={step ? 'page onboarding' : 'page shell'}>
      <Header shell={!step} />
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
