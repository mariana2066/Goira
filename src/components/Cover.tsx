import { useId } from 'react'
import { DESTINATIONS, findDestination } from '../lib/destinations'

type Scene = 'city' | 'sea' | 'mountains'
const SCENES: Record<string, Scene> = {
  barcelona: 'sea', lisbon: 'sea', odesa: 'sea', maldives: 'sea', croatia: 'sea', greece: 'sea', athens: 'sea', spain: 'sea', portugal: 'sea',
  carpathians: 'mountains', tbilisi: 'mountains',
}
/** Sky top, sky bottom, sun, far layer, middle layer, near layer. The near layers are the --cover-N tokens. */
const PALETTES = [
  ['#b9b2ff', '#ffd9c2', '#fff4d6', '#a398f5', '#6f60e6', 'var(--cover-1)'],
  ['#c9dcff', '#f8d9f6', '#ffffff', '#a7b6f2', '#6a78d8', 'var(--cover-2)'],
  ['#ffd0b0', '#fff1cf', '#ff9f5a', '#d9a4e6', '#9a68cf', 'var(--cover-3)'],
  ['#c6c1ff', '#dcf6ea', '#fff6cc', '#a5d6cd', '#4b9f92', 'var(--cover-4)'],
]

function look(destination: string) {
  const known = findDestination(destination)?.destination.id
  const name = known ?? destination.trim().toLowerCase()
  const hash = known ? DESTINATIONS.findIndex((x) => x.id === known) : [...name].reduce((sum, char) => sum + char.codePointAt(0)!, 0)
  const scene = known ? (SCENES[known] ?? 'city') : (['city', 'sea', 'mountains'] as const)[hash % 3]
  return { scene, palette: PALETTES[hash % PALETTES.length] }
}

/** The colour at the foot of the picture, for a card that continues it. White text is readable on it. */
export const coverBase = (destination: string) => look(destination).palette[5]

/** Decorative picture for a trip. A mood, not a view of the real place. */
export function Cover({ destination, className = '' }: { destination: string; className?: string }) {
  const id = useId()
  const { scene, palette: [top, bottom, sun, far, middle, near] } = look(destination)
  return (
    <svg className={`cover ${className}`} viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#${id})`} />
      <circle cx="286" cy="92" r="38" fill={sun} />
      {scene === 'mountains' && (
        <>
          <path d="M0 160 62 104 108 142 176 74 240 136 292 98 352 144 400 112V240H0Z" fill={far} />
          <path d="M176 74 152 98 170 94 182 104 200 98Z" fill="#fff" opacity=".85" />
          <path d="M0 188C60 150 110 168 160 184S270 150 320 168 380 184 400 172V240H0Z" fill={middle} />
          <path d="M0 214C80 192 150 222 230 208S350 200 400 212V240H0Z" fill={near} />
          {[36, 58, 78, 318, 342, 368].map((x, index) => (
            <path key={x} d={`M${x} ${index % 2 ? 176 : 168}l-11 24h7l-10 20h28l-10-20h7Z`} fill={near} />
          ))}
        </>
      )}
      {scene === 'sea' && (
        <>
          <path d="M0 148C40 118 86 112 128 130S186 146 214 148Z" fill={far} />
          <rect y="148" width="400" height="92" fill={middle} />
          <path d="M252 158h68M264 168h44M274 178h24" stroke={sun} strokeWidth="4" strokeLinecap="round" opacity=".8" />
          <path d="M150 104v52h-34Z" fill="#fff" />
          <path d="M155 116v40h24Z" fill={bottom} />
          <path d="M108 160h80l-12 14h-56Z" fill={near} />
          <path d="M0 206C70 184 130 214 200 204S330 190 400 206V240H0Z" fill={near} />
        </>
      )}
      {scene === 'city' && (
        <>
          <path d="M0 146h34v-26h30v18h26v-40l14-16 14 16v40h30v-20h34v26h40v-34h26v22h34v-30h30v38h28v-18h26v24h34V240H0Z" fill={far} />
          <path d="M0 180h28v-22h38v16h22v-20a22 22 0 0 1 44 0v20h26v-52l12-28 12 28v52h34v-24h40v16h30v-10a18 18 0 0 1 36 0v18h34v-26h44v32H400V240H0Z" fill={middle} />
          <path d="M0 210h400v30H0Z" fill={near} />
          <path d="M20 240v-14a18 18 0 0 1 36 0v14ZM76 240v-14a18 18 0 0 1 36 0v14ZM132 240v-14a18 18 0 0 1 36 0v14ZM188 240v-14a18 18 0 0 1 36 0v14ZM244 240v-14a18 18 0 0 1 36 0v14ZM300 240v-14a18 18 0 0 1 36 0v14ZM356 240v-14a18 18 0 0 1 36 0v14Z" fill={middle} />
        </>
      )}
    </svg>
  )
}
