import { useState } from 'react'
import { GuideCards } from '../components/Cards'
import { Layout } from '../components/Layout'
import { ChipGroup, Title } from '../components/ui'
import { GUIDES } from '../lib/guides'
import { useStore } from '../store'
import { INTERESTS, type Interest } from '../types'

export function Inspiration() {
  const { t } = useStore()
  const [interest, setInterest] = useState<Interest | 'all'>('all')
  const fits = (tag: Interest) => GUIDES.filter((guide) => guide.places.some((place) => place.tags.includes(tag)))
  return (
    <Layout wide>
      <Title>{t('inspiration.title')}</Title>
      <p className="lead">{t('inspiration.lead')}</p>
      <ChipGroup<Interest | 'all'>
        legend={t('inspiration.filter')}
        type="radio"
        options={[
          { value: 'all', label: t('inspiration.all') },
          ...INTERESTS.filter((tag) => fits(tag).length > 0).map((value) => ({ value, label: t(`style.interest.${value}`) })),
        ]}
        selected={[interest]}
        onToggle={setInterest}
      />
      <GuideCards guides={interest === 'all' ? GUIDES : fits(interest)} />
    </Layout>
  )
}
