import { Footprints, Landmark, Lock, Moon, Palette, Plus, ShoppingBag, TreePine, Utensils, Waves, X, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Layout } from '../components/Layout'
import { Button, ChipGroup, Title, focusFirstError } from '../components/ui'
import { textOf } from '../i18n'
import { go } from '../router'
import { useStore, withMe } from '../store'
import { INTERESTS, type BudgetStyle, type Interest, type Pace, type Text, type Trip } from '../types'

const INTEREST_ICONS: Record<Interest, LucideIcon> = {
  food: Utensils, art: Palette, history: Landmark, nature: TreePine, sea: Waves, active: Footprints, nightlife: Moon, shopping: ShoppingBag,
}

/** ON-05. The same survey for the person who created the trip and for the invited ones. Without a trip it is opened from the profile. */
export function Style({ trip }: { trip?: Trip }) {
  const { state, t, lang, update } = useStore()
  const [budget, setBudget] = useState<BudgetStyle | null>(state.style?.budget ?? null)
  const [pace, setPace] = useState<Pace | null>(state.style?.pace ?? null)
  const [interests, setInterests] = useState<Interest[]>(state.style?.interests ?? [])
  const [visited, setVisited] = useState<Text[]>(state.style?.visited ?? [])
  const [other, setOther] = useState('')
  const [checked, setChecked] = useState(false)

  const isOwner = trip?.members.some((m) => m.id === state.user?.id && m.status === 'owner')
  const planPlaces = (trip?.draft.days ?? []).flatMap((day) =>
    day.items.flatMap(({ text }) => (typeof text !== 'string' && text.key.startsWith('place:') ? [text.key] : [])),
  )
  const visitedKeys = visited.flatMap((x) => (typeof x === 'string' ? [] : [x.key]))
  const own = visited.filter((x) => typeof x === 'string')

  function addOther() {
    const place = other.trim()
    if (place && !own.some((x) => x.toLowerCase() === place.toLowerCase())) setVisited([...visited, place])
    setOther('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setChecked(true)
    if (!budget || !pace || !interests.length) return focusFirstError(event.currentTarget)
    const pending = other.trim()
    const style = { budget, pace, interests, visited: pending ? [...visited, pending] : visited }
    const answered = { ...state, style }
    update((s) => ({
      ...s,
      style,
      trips: s.trips.map((x) => (x.members.some((m) => m.id === s.user?.id) ? withMe(x, answered, 'joined') : x)),
    }))
    if (trip) go(isOwner ? 'bookings' : 'trip', trip.id)
    else go('profile')
  }

  return (
    <Layout back={trip ? undefined : ['profile', '']} step={!trip ? undefined : isOwner ? { flow: 'organizer', at: 2 } : { flow: 'guest', at: 2 }}>
      <Title>{t('style.title')}</Title>
      <p className="lead">{t('style.lead')}</p>
      <form className="card stack" noValidate onSubmit={submit}>
        <ChipGroup<BudgetStyle>
          legend={t('style.budget')}
          type="radio"
          error={checked && !budget ? t('style.budgetError') : undefined}
          options={(['saver', 'balanced', 'comfort'] as const).map((value) => ({ value, label: t(`style.budget.${value}`) }))}
          selected={budget ? [budget] : []}
          onToggle={setBudget}
        />
        <ChipGroup<Pace>
          legend={t('style.pace')}
          type="radio"
          error={checked && !pace ? t('style.paceError') : undefined}
          options={(['calm', 'mixed', 'active'] as const).map((value) => ({ value, label: t(`style.pace.${value}`) }))}
          selected={pace ? [pace] : []}
          onToggle={setPace}
        />
        <ChipGroup<Interest>
          legend={t('style.interests')}
          hint={t('style.interestsHint')}
          type="checkbox"
          error={checked && !interests.length ? t('style.interestsError') : undefined}
          options={INTERESTS.map((value) => ({ value, label: t(`style.interest.${value}`), icon: INTEREST_ICONS[value] }))}
          selected={interests}
          onToggle={(value) => setInterests(interests.includes(value) ? interests.filter((x) => x !== value) : [...interests, value])}
        />
        <div>
          <ChipGroup<string>
            legend={`${t('style.visited')} (${t('trip.optional')})`}
            hint={t('style.visitedHint')}
            type="checkbox"
            options={[...new Set([...planPlaces, ...visitedKeys])].map((key) => ({ value: key, label: textOf({ key }, lang) }))}
            selected={visitedKeys}
            onToggle={(key) => setVisited(visitedKeys.includes(key) ? visited.filter((x) => typeof x === 'string' || x.key !== key) : [...visited, { key }])}
          />
          {own.length > 0 && (
            <ul className="chip-row own-places">
              {own.map((place) => (
                <li className="tag" key={place}>
                  {place}
                  <button type="button" aria-label={t('style.remove', { text: place })} onClick={() => setVisited(visited.filter((x) => x !== place))}>
                    <X size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="inline-form add">
            <input
              className="input"
              aria-label={t('style.visitedAdd')}
              placeholder={t('style.visitedAdd')}
              maxLength={80}
              value={other}
              onChange={(e) => setOther(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || !other.trim()) return
                e.preventDefault()
                addOther()
              }}
            />
            <Button icon={Plus} onClick={addOther}>{t('style.add')}</Button>
          </div>
        </div>
        <p className="privacy"><Lock size={20} strokeWidth={1.6} aria-hidden />{t('style.privacy')}</p>
        <Button type="submit" variant="primary" size="l">{t('style.submit')}</Button>
      </form>
    </Layout>
  )
}
