import type { ReactNode } from 'react'
import { Photo } from './Photo'
import { Title } from './ui'

/** A wide photo with the text under it. The photo can be of any place, so text on top of it could not be read without a veil. */
export function Hero({ destination, title, above, below, action }: { destination: string; title: string; above?: ReactNode; below?: ReactNode; action?: ReactNode }) {
  return (
    <div className="hero">
      <Photo destination={destination} />
      <div className="hero-text">
        {above && <p className="eyebrow">{above}</p>}
        <Title>{title}</Title>
        {below && <p>{below}</p>}
        {action}
      </div>
    </div>
  )
}
