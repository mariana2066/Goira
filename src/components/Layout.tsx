import { ArrowLeft, Bell, Heart, Check, Compass, House, LogIn, Luggage, Menu, Plus, Search, Sparkles, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { tripHref } from '../flow'
import type { Key } from '../i18n'
import { destinationName } from '../lib/destinations'
import { go, href, parseRoute, useHash, type Page } from '../router'
import { useStore } from '../store'
import type { Lang } from '../types'
import { Photo, PhotoCredits } from './Photo'
import { Button, LinkButton } from './ui'

type Section = { page: Page; label: Key; icon: LucideIcon; soon?: true }
/** The main menu of docs/information-architecture.md. Change the two together. */
const OPEN: Section[] = [
  { page: 'start', label: 'nav.home', icon: House },
  { page: 'inspiration', label: 'nav.inspiration', icon: Compass },
  { page: 'trips', label: 'nav.trips', icon: Luggage },
  { page: 'search', label: 'nav.search', icon: Search },
  { page: 'assistant', label: 'nav.assistant', icon: Sparkles, soon: true },
]
const PERSONAL: Section[] = [
  { page: 'saved', label: 'nav.saved', icon: Heart, soon: true },
  { page: 'notifications', label: 'nav.notifications', icon: Bell, soon: true },
  { page: 'profile', label: 'nav.profile', icon: UserRound },
]
/** The rest of the trips are one step away, on the Trips page. */
const TRIPS_IN_MENU = 5
/** These pages have a primary button of their own, and a page has only one. */
const OWN_PRIMARY: Page[] = ['start', 'guide', 'signin', 'style', 'profile', 'join']

const LANGS: { value: Lang; short: string; name: string }[] = [
  { value: 'en', short: 'EN', name: 'English' },
  { value: 'uk', short: 'УКР', name: 'Українська' },
]

function MainMenu({ page, id }: { page: Page; id: string }) {
  const { state, t, lang } = useStore()
  const [open, setOpen] = useState(false)
  const hash = useHash()
  useEffect(() => setOpen(false), [hash])

  const link = ({ page: to, label, icon: Icon, soon }: Section) => (
    <a className="nav-link" href={href(to)} aria-current={page === to ? 'page' : to === 'inspiration' && page === 'guide' ? 'true' : undefined}>
      <Icon size={20} strokeWidth={1.5} aria-hidden />
      {t(label)}
      {soon && <span className="nav-soon">{t('nav.soon')}</span>}
    </a>
  )
  return (
    <>
      <Button className="menu-button" icon={Menu} aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen(!open)}>{t('nav.open')}</Button>
      <nav id="main-menu" className={open ? 'side-nav open' : 'side-nav'} aria-label={t('app.menu')}>
        <ul>
          {OPEN.map((section) => (
            <li key={section.page}>
              {link(section)}
              {section.page === 'trips' && state.trips.length > 0 && (
                <ul className="nav-trips">
                  {state.trips.slice(0, TRIPS_IN_MENU).map((trip) => (
                    <li key={trip.id}>
                      <a className="nav-link" href={tripHref(trip)} aria-current={id === trip.id ? 'page' : undefined}>
                        <Photo destination={trip.destination} />
                        {destinationName(trip.destination, lang)}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <div className="nav-personal">
          {!state.user && <p id="nav-personal">{t('nav.account')}</p>}
          <ul aria-labelledby={state.user ? undefined : 'nav-personal'}>
            {PERSONAL.map((section) => <li key={section.page}>{link(section)}</li>)}
          </ul>
        </div>
        {state.trips.length > 0 && (
          <LinkButton variant={OWN_PRIMARY.includes(page) ? 'secondary' : 'primary'} icon={Plus} href={href('new')}>{t('home.create')}</LinkButton>
        )}
      </nav>
    </>
  )
}

/** On every page: the language and the way into the account. */
function HeaderActions({ page }: { page: Page }) {
  const { state, t, lang, update } = useStore()
  return (
    <div className="header-actions">
      <div className="lang-switch" role="group" aria-label={t('app.language')}>
        {LANGS.map(({ value, short, name }) => (
          <button key={value} type="button" lang={value} title={name} aria-pressed={lang === value} onClick={() => update((s) => ({ ...s, lang: value }))}>
            {short}
          </button>
        ))}
      </div>
      {state.user ? (
        <a className="account" href={href('profile')}>
          <span className="avatar tone-0" aria-hidden>{(state.user.name.trim()[0] ?? '?').toUpperCase()}</span>
          <span>{state.user.name || state.user.email}</span>
        </a>
      ) : (
        page !== 'signin' && page !== 'signup' && <LinkButton icon={LogIn} href={href('signin')}>{t('home.signIn')}</LinkButton>
      )}
    </div>
  )
}

function Header({ shell }: { shell: boolean }) {
  const { page, id } = parseRoute(useHash())
  const { state, t, space, leaveGuest, sync, retry } = useStore()
  const logo = (
    <a className="logo" href={href('start')} aria-label="Goira">
      goira<span>.</span>
    </a>
  )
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
        {shell ? (
          <div className="side">
            {logo}
            <MainMenu page={page} id={id} />
          </div>
        ) : (
          <>
            {logo}
            {state.trips.length > 0 && (
              <nav className="top-nav" aria-label={t('app.menu')}>
                <LinkButton variant="ghost" icon={Luggage} href={href('trips')}>{t('nav.trips')}</LinkButton>
              </nav>
            )}
          </>
        )}
        <HeaderActions page={page} />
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

export function Layout({ step, back, wide, photos, children }: { step?: Step; back?: [Page, string]; wide?: boolean; /** A step that shows a photo. Pages with the menu always can. */ photos?: boolean; children: ReactNode }) {
  const { t } = useStore()
  return (
    <div className={step ? 'page onboarding' : 'page shell'}>
      <Header shell={!step} />
      <main id="main" tabIndex={-1} className={wide ? 'main wide' : 'main'}>
        {step && <Stepper {...step} />}
        {back && (
          <a className="back" href={href(...back)}>
            <ArrowLeft size={20} strokeWidth={1.5} aria-hidden />
            {t('app.back')}
          </a>
        )}
        {children}
        {(!step || photos) && <PhotoCredits />}
      </main>
    </div>
  )
}
