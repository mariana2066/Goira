import type { ReactNode } from 'react'
import { Photo } from './Photo'
import { Title } from './ui'

/** A wide photo with the text on a dark veil. */
export function Hero({ destination, title, above, below, action }: { destination: string; title: string; above?: ReactNode; below?: ReactNode; action?: ReactNode }) {
  return (
    <div className="banner">
      <Photo destination={destination} />
      <div className="banner-text">
        {above && <p className="eyebrow">{above}</p>}
        <Title>{title}</Title>
        {below && <p>{below}</p>}
        {action}
      </div>
    </div>
  )
}
