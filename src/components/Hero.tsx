import type { ReactNode } from 'react'
import { Photo } from './Photo'
import { Title } from './ui'

export function Hero({ destination, title, above, below, action }: { destination: string; title: string; above?: ReactNode; below?: ReactNode; action?: ReactNode }) {
  return (
    <div className="hero">
      <div className="hero-text">
        {above && <p>{above}</p>}
        <Title>{title}</Title>
        {below && <p>{below}</p>}
        {action}
      </div>
      <Photo destination={destination} />
    </div>
  )
}
