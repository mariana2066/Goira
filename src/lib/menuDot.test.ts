import { describe, expect, it } from 'vitest'
import { dropPath } from './menuDot'

const rings = (path: string) => path.split('z').length - 1

describe('dropPath', () => {
  it('is a plain round dot at rest and nothing when it has no size', () => {
    expect(dropPath(0, 0, 3)).toBe('M-3 0a3 3 0 1 1 6 0a3 3 0 1 1 -6 0z')
    expect(dropPath(5, 9, 0)).toBe('')
  })
  it('gets the eye of a map pin once it is long enough', () => {
    expect(rings(dropPath(0, 1, 3))).toBe(1)
    expect(rings(dropPath(0, 8, 3))).toBe(2)
  })
  it('keeps the point down in both directions', () => {
    // The eye is in the head, so it is above the middle of the drop.
    const eye = (path: string) => Number(path.split('z')[1].split(' ')[1].split('a')[0])
    expect(eye(dropPath(0, 8, 3))).toBe(0)
    expect(eye(dropPath(0, -8, 3))).toBeLessThan(-4)
  })
  it('never draws a broken path', () => {
    for (const r of [0.02, 0.5, 3]) for (const tail of [-30, -2, -0.03, 0.03, 2, 30]) expect(dropPath(0, tail, r)).not.toMatch(/NaN|Infinity/)
  })
})
