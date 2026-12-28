import { describe, expect, it } from 'vitest'
import css from './tokens.css?raw'

const tokens = new Map([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]))

function colour(name: string): string {
  const value = tokens.get(name)
  if (!value) throw new Error(`No token --${name}`)
  const alias = /^var\(--([\w-]+)\)$/.exec(value)
  return alias ? colour(alias[1]) : value
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [dark, light] = [luminance(colour(a)), luminance(colour(b))].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

/** WCAG 2.2 AA: 4.5 for text, 3 for the edges of controls, focus rings and charts. */
const TEXT: [string, string][] = [
  ...['surface', 'surface-page', 'surface-hover', 'surface-current', 'surface-selected', 'success-bg', 'mint-bg'].map((bg): [string, string] => ['text', bg]),
  ...['surface', 'surface-page', 'surface-hover', 'surface-current', 'success-bg'].map((bg): [string, string] => ['text-muted', bg]),
  ['link', 'surface'], ['link', 'surface-page'], ['link', 'surface-hover'],
  ['text-on-action', 'action'], ['text-on-action', 'action-hover'], ['text-on-action', 'action-pressed'],
  ['text-on-action', 'danger'], ['text-on-action', 'danger-hover'],
  ['tonal-text', 'brand-bg'], ['tonal-text', 'tonal'], ['tonal-text', 'tonal-hover'],
  ['danger', 'surface'], ['link', 'surface-current'], ['text-muted', 'surface-soft'],
  ['text-on-dark', 'surface-dark'], ['text-on-dark-muted', 'surface-dark'], ['text-on-dark', 'surface-dark-raised'],
  ...['brand', 'success', 'warning', 'info', 'error', 'lime', 'peach', 'pink'].map((x): [string, string] => [`${x}-text`, `${x}-bg`]),
]
const GRAPHICS: [string, string][] = [
  ['accent', 'surface-current'], ['progress', 'surface-dark'], ['border-control', 'surface-current'],
  ['border-control', 'surface'], ['border-control', 'surface-page'],
  ['accent', 'surface'], ['accent', 'surface-page'],
  ['border-suggestion', 'surface'],
  ['focus-ring', 'surface'], ['focus-ring', 'surface-page'], ['focus-ring', 'focus-gap'],
  ...[1, 2, 3, 4].map((n): [string, string] => [`chart-${n}`, 'surface']),
]

describe('colour tokens', () => {
  it.each(TEXT)('%s is readable on %s', (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5))
  it('white text is readable on the veil over a white photo', () => {
    const veil = tokens.get('scrim')!
    const alpha = parseInt(veil.slice(7), 16) / 255
    const mixed = [1, 3, 5].map((at) => Math.round(parseInt(veil.slice(at, at + 2), 16) * alpha + 255 * (1 - alpha)))
    const l = luminance(`#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`)
    expect(1.05 / (l + 0.05)).toBeGreaterThanOrEqual(4.5)
  })
  it.each(GRAPHICS)('%s is visible on %s', (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(3))
})
