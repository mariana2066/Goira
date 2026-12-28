import { describe, expect, it } from 'vitest'
import { answer } from './assistant'

const ask = (text: string, lang: 'en' | 'uk' = 'uk') => answer(text, lang, '2026-12-28')

describe('the chat without an AI service', () => {
  it('reads a trip', () => {
    expect(ask('Барселона, 12–18 травня, 4 людини, пляж і музеї')).toMatchObject({
      kind: 'trip', question: false, guide: { id: 'barcelona' },
      params: { destination: 'Барселона', start: '2027-05-12', end: '2027-05-18', people: 4, wishes: 'пляж і музеї' },
    })
  })
  it('says when it was asked a question, and keeps the question out of the wishes', () => {
    const reply = ask('Яка погода в Парижі, і де поїсти?')
    expect(reply).toMatchObject({ kind: 'trip', question: true, params: { destination: 'Париж' } })
    expect(reply.kind === 'trip' && reply.params.wishes).toBeUndefined()
    expect(ask('what to do in Lviv', 'en')).toMatchObject({ question: true, params: { destination: 'Lviv' } })
  })
  it('takes an unknown place only when the words point to it', () => {
    expect(ask('Хочу в Порту')).toMatchObject({ kind: 'trip', params: { destination: 'Порту' } })
    expect(ask('Привіт').kind).toBe('none')
    expect(ask('Hello, help me', 'en').kind).toBe('none')
  })
  it('finds a guide by one of its places', () => expect(ask('Лувр')).toMatchObject({ kind: 'guides', guides: [{ id: 'paris' }] }))
  it('admits that it found nothing', () => {
    expect(ask('Скільки коштує віза?').kind).toBe('none')
    expect(ask('ой').kind).toBe('none')
  })
})
