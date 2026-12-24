import { LogIn, LogOut, Pencil } from 'lucide-react'
import { Layout } from '../components/Layout'
import { Badge, Button, LinkButton, Title } from '../components/ui'
import { textOf } from '../i18n'
import { href } from '../router'
import { useStore } from '../store'

export function Profile() {
  const { state, t, lang, online, signOut } = useStore()
  const { user, style } = state
  if (!user) {
    return (
      <Layout>
        <Title>{t('profile.title')}</Title>
        <p className="lead">{t('profile.guest')}</p>
        <div className="actions start">
          <LinkButton variant="primary" size="l" icon={LogIn} href={href('signin')}>{t('home.signIn')}</LinkButton>
        </div>
      </Layout>
    )
  }
  return (
    <Layout>
      <Title>{t('profile.title')}</Title>
      <section className="card stack" aria-labelledby="profile-account">
        <h2 id="profile-account">{t('profile.account')}</h2>
        <p>{user.name && <strong>{user.name}<br /></strong>}{user.email}</p>
        {online && <Button icon={LogOut} onClick={() => void signOut()}>{t('home.signOut')}</Button>}
      </section>
      <section className="card stack" aria-labelledby="profile-style">
        <h2 id="profile-style">{t('profile.style')}</h2>
        {style ? (
          <>
            <div>
              <h3>{t('style.budget')}</h3>
              <p>{t(`style.budget.${style.budget}`)}</p>
            </div>
            <div>
              <h3>{t('style.pace')}</h3>
              <p>{t(`style.pace.${style.pace}`)}</p>
            </div>
            <div>
              <h3>{t('style.interests')}</h3>
              <ul className="badges">{style.interests.map((x) => <li key={x}><Badge tone="accent">{t(`style.interest.${x}`)}</Badge></li>)}</ul>
            </div>
            <div>
              <h3>{t('profile.visited')}</h3>
              <p>{style.visited.map((x) => textOf(x, lang)).join(', ') || t('profile.visitedNone')}</p>
            </div>
            <LinkButton icon={Pencil} href={href('style')}>{t('profile.styleEdit')}</LinkButton>
          </>
        ) : (
          <>
            <p>{t('profile.styleNone')}</p>
            <LinkButton variant="primary" href={href('style')}>{t('profile.styleAdd')}</LinkButton>
          </>
        )}
      </section>
    </Layout>
  )
}
