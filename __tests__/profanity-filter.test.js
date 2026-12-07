import { describe, expect, it } from 'vitest'
import cleanProfanity from '../src/shared/lib/profanity/clean-profanity.js'

describe('profanity filter', () => {
  it.each([
    ['fuck', '****'],
    ['ХУЙ', '***'],
    ['Hello, SHIT! Привет, блядь?', 'Hello, ****! Привет, *****?'],
    ['(Fuck) — «сука»; shit/fuck.', '(****) — «****»; ****/****.'],
    ['fuck-shit', '****-****'],
    ['строка\nхуй\tshit', 'строка\n***\t****'],
  ])('masks dictionary words and preserves punctuation: %j', (input, expected) => {
    expect(cleanProfanity(input)).toBe(expected)
  })

  it.each(['', 'Hello, мир! 👋', 'classification и страховка', '  Классная команда  ', '**** team'])(
    'preserves ordinary words and formatting: %j', (input) => {
      expect(cleanProfanity(input)).toBe(input)
    },
  )

  it('can clean an already filtered message without changing it again', () => {
    const cleaned = cleanProfanity('Fuck, хуй!')
    expect(cleanProfanity(cleaned)).toBe(cleaned)
  })
})
