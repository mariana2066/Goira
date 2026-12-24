import { describe, expect, it } from 'vitest'
import { href, parseRoute } from './router'

describe('routes', () => {
  it('opens the home page for an empty or unknown address', () => {
    expect(parseRoute('')).toEqual({ page: 'start', id: '' })
    expect(parseRoute('#access_token=1-2')).toEqual({ page: 'start', id: '' })
  })
  it('opens sections with and without details', () => {
    expect(parseRoute('#search')).toEqual({ page: 'search', id: '' })
    expect(parseRoute('#guide-lviv')).toEqual({ page: 'guide', id: 'lviv' })
  })
  it('keeps free text intact', () => {
    const text = 'Барселона, 12–18 травня, 100% море #1'
    expect(parseRoute(href('new', text))).toEqual({ page: 'new', id: text })
  })
  it('survives a broken address', () => expect(parseRoute('#search-%D0')).toEqual({ page: 'search', id: '%D0' }))
})
