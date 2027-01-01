import { ArrowLeft, ArrowUpRight, Bell, ChevronRight, Heart, Check, Compass, House, LogIn, Luggage, Menu, MessageCircle, Search, Sparkles, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Key } from '../i18n'
import { go, href, parseRoute, useHash, type Page } from '../router'
import { useStore } from '../store'
import type { Lang } from '../types'
import { AskBar } from './AskBar'
import { PhotoCredits } from './Photo'
import { Button, LinkButton } from './ui'

type Section = { page: Page; label: Key; icon: LucideIcon; soon?: true }
/** The main menu of docs/information-architecture.md. Change the two together. */
const OPEN: Section[] = [
  { page: 'start', label: 'nav.home', icon: House },
  { page: 'inspiration', label: 'nav.inspiration', icon: Compass },
  { page: 'trips', label: 'nav.trips', icon: Luggage },
  { page: 'search', label: 'nav.search', icon: Search },
  { page: 'assistant', label: 'nav.assistant', icon: Sparkles, soon: true },
  { page: 'chat', label: 'nav.chat', icon: MessageCircle, soon: true },
]
const PERSONAL: Section[] = [
  { page: 'saved', label: 'nav.saved', icon: Heart },
  { page: 'notifications', label: 'nav.notifications', icon: Bell },
  { page: 'profile', label: 'nav.profile', icon: UserRound },
]
/** A page inside a section keeps that section selected. */
const PARENT: Partial<Record<Page, Page>> = { guide: 'inspiration', trip: 'trips' }
/** What the line at the top calls a page that has no section of its own. */
const NAMES: Partial<Record<Page, Key>> = { guide: 'nav.inspiration', trip: 'nav.trips', join: 'nav.trips', signin: 'signin.title', signup: 'signin.title', style: 'nav.profile' }

const LANGS: { value: Lang; short: string; name: string }[] = [
  { value: 'en', short: 'EN', name: 'English' },
  { value: 'uk', short: 'УКР', name: 'Українська' },
]

/**
 * The dot of the menu: it rests at the current section and flows to the one under the mouse or the keyboard focus.
 * `y` is the middle of that row inside the menu; without a row there is no dot.
 */
function MenuDrop({ target }: { target?: Page }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [drop, setDrop] = useState<{ y?: number; way: 'still' | 'down' | 'up'; turn: number }>({ way: 'still', turn: 0 })
  useLayoutEffect(() => {
    const menu = ref.current?.parentElement
    if (!menu) return
    const place = (flows: boolean) => {
      const row = menu.querySelector<HTMLElement>(`[data-page='${target}']`)
      const y = row && row.offsetHeight > 0 ? row.offsetTop + row.offsetHeight / 2 : undefined
      setDrop((old) => {
        if (old.y === y) return old
        const way = !flows || y === undefined || old.y === undefined ? 'still' : y > old.y ? 'down' : 'up'
        return { y, way, turn: old.turn + 1 }
      })
    }
    place(true)
    // Rows also move when the menu opens or the window changes; the dot then just goes along.
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(() => place(false))
    for (const el of [menu, ...menu.querySelectorAll('ul')]) watch.observe(el)
    return () => watch.disconnect()
  }, [target])
  return (
    <span ref={ref} className={`nav-drop ${drop.way}`} style={{ '--y': `${drop.y ?? 0}px` } as CSSProperties} hidden={drop.y === undefined} aria-hidden>
      {/* A new key starts the thinning again at every move. */}
      <span key={drop.turn} />
    </span>
  )
}

function MainMenu({ page }: { page: Page }) {
  const { t } = useStore()
  const [open, setOpen] = useState(false)
  const hash = useHash()
  useEffect(() => setOpen(false), [hash])
  const [pointed, setPointed] = useState<Page>()
  const leaving = useRef<number>(undefined)
  const point = (to: Page) => {
    window.clearTimeout(leaving.current)
    setPointed(to)
  }
  // A short wait, so that the dot doesn't turn back in the gap between two rows.
  const leave = () => {
    window.clearTimeout(leaving.current)
    leaving.current = window.setTimeout(() => setPointed(undefined), 120)
  }
  useEffect(() => () => window.clearTimeout(leaving.current), [])
  const current = [...OPEN, ...PERSONAL].find((x) => x.page === page || x.page === PARENT[page])?.page

  const link = ({ page: to, label, icon: Icon, soon }: Section) => (
    <a
      className="nav-link"
      href={href(to)}
      data-page={to}
      aria-current={page === to ? 'page' : PARENT[page] === to ? 'true' : undefined}
      onPointerEnter={(event) => event.pointerType === 'mouse' && point(to)}
      onPointerLeave={leave}
      onFocus={(event) => event.currentTarget.matches(':focus-visible') && point(to)}
      onBlur={leave}
    >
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
          {OPEN.map((section) => <li key={section.page}>{link(section)}</li>)}
        </ul>
        <p className="eyebrow" id="nav-yours">{t('nav.yours')}</p>
        <ul aria-labelledby="nav-yours">
          {PERSONAL.map((section) => <li key={section.page}>{link(section)}</li>)}
        </ul>
        <MenuDrop target={pointed ?? current} />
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
        page !== 'signin' && page !== 'signup' && <a className="account" href={href('signin')}><LogIn size={20} strokeWidth={1.5} aria-hidden />{t('home.signIn')}</a>
      )}
    </div>
  )
}

const Logo = () => <a className="logo" href={href('start')} aria-label="Goira">goira<span aria-hidden /></a>

function Header({ shell }: { shell: boolean }) {
  const { page } = parseRoute(useHash())
  const { state, t, space, leaveGuest, sync, retry } = useStore()
  const name = NAMES[page] ?? [...OPEN, ...PERSONAL].find((x) => x.page === page)?.label ?? 'start.space'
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
          <>
            <div className="side">
              <Logo />
              <MainMenu page={page} />
            </div>
            <div className="topbar">
              {page !== 'start' && (
                <div className="crumbs">
                  <a href={href('start')} aria-label={t('nav.home')}><House size={20} strokeWidth={1.5} aria-hidden /></a>
                  <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
                  <span>{t(name)}</span>
                </div>
              )}
              <HeaderActions page={page} />
            </div>
          </>
        ) : (
          <>
            <Logo />
            {state.trips.length > 0 && (
              <nav className="top-nav" aria-label={t('app.menu')}>
                <LinkButton variant="ghost" icon={Luggage} href={href('trips')}>{t('nav.trips')}</LinkButton>
              </nav>
            )}
            <HeaderActions page={page} />
          </>
        )}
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
  const { t, space } = useStore()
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
        {!step && (
          <footer className="footer">
            <Logo />
            <p>{t('footer.line')}</p>
            <a className="eyebrow" href={href('inspiration')}>{t('footer.route')}<ArrowUpRight size={16} strokeWidth={1.5} aria-hidden /></a>
          </footer>
        )}
        {(!step || photos) && <PhotoCredits />}
      </main>
      {!step && space === 'own' && <AskBar />}
    </div>
  )
}
