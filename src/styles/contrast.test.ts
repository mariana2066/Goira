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
  ...['surface', 'surface-page', 'surface-hover', 'surface-selected', 'success-bg', 'mint-bg'].map((bg): [string, string] => ['text', bg]),
  ...['surface', 'surface-page', 'surface-hover', 'tonal', 'success-bg'].map((bg): [string, string] => ['text-muted', bg]),
  ['link', 'surface'], ['link', 'surface-page'], ['link', 'surface-hover'],
  ['text-on-action', 'action'], ['text-on-action', 'action-hover'], ['text-on-action', 'action-pressed'],
  ['text-on-action', 'danger'], ['text-on-action', 'danger-hover'],
  ...['cover-1', 'cover-2', 'cover-3', 'cover-4'].map((bg): [string, string] => ['text-on-action', bg]),
  ['tonal-text', 'brand-bg'], ['tonal-text', 'tonal'], ['tonal-text', 'tonal-hover'],
  ['danger', 'surface'],
  ...['brand', 'success', 'warning', 'info', 'error', 'lime', 'peach', 'pink'].map((x): [string, string] => [`${x}-text`, `${x}-bg`]),
]
const GRAPHICS: [string, string][] = [
  ['border-control', 'surface'], ['border-control', 'surface-page'],
  ['border-accent', 'surface'],
  ['border-suggestion', 'surface-soft'],
  ['focus-ring', 'surface'], ['focus-ring', 'surface-page'], ['focus-ring', 'focus-gap'],
  ...[1, 2, 3, 4].map((n): [string, string] => [`chart-${n}`, 'surface']),
]

describe('colour tokens', () => {
  it.each(TEXT)('%s is readable on %s', (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5))
  it.each(GRAPHICS)('%s is visible on %s', (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(3))
})
