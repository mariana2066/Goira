import { describe, expect, it } from 'vitest'
import { GUIDES, guideTags, searchGuides } from './guides'

describe('guides', () => {
  it('has only destinations with places', () => expect(GUIDES.every((x) => x.places.length > 0)).toBe(true))
  it('puts the most frequent interest first', () => {
    expect(guideTags(GUIDES.find((x) => x.id === 'rome')!)[0]).toBe('history')
  })
  it('finds a guide in either language, in other cases and without accents', () => {
    for (const words of ['Львів', 'lviv', 'у Львові'.slice(2), 'Krakow', 'краків']) expect(searchGuides(words).guides).toHaveLength(1)
  })
  it('finds a place and says where it is', () => {
    expect(searchGuides('лувр').places).toEqual([expect.objectContaining({ guide: expect.objectContaining({ id: 'paris' }) })])
  })
  it('finds nothing for an empty search', () => expect(searchGuides('  ')).toEqual({ guides: [], places: [] }))
})
