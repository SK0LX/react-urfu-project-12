import { beforeAll, describe, expect, it } from 'vitest'
import { createSignupValidation } from '../src/features/auth/model/signup-validation.js'

import createI18n from '../src/shared/lib/i18n/create-i18n.js'

let signupValidation
beforeAll(async () => {
  const i18n = await createI18n()
  signupValidation = createSignupValidation(i18n.t.bind(i18n))
})

describe('signup validation boundaries', () => {
  it.each([2, 21])('rejects a username of length %i', (length) => {
    expect(signupValidation.username('x'.repeat(length))).toBe('От 3 до 20 символов')
  })
  it.each([3, 20])('accepts a username of length %i', (length) => {
    expect(signupValidation.username('x'.repeat(length))).toBeNull()
  })
  it('does not count surrounding username whitespace', () => {
    expect(signupValidation.username('  ab  ')).toBe('От 3 до 20 символов')
  })
  it('requires six password characters and compares passwords literally', () => {
    expect(signupValidation.password('12345')).toBe('Не менее 6 символов')
    expect(signupValidation.password('123456')).toBeNull()
    expect(signupValidation.confirmPassword('123456', { password: '123456' })).toBeNull()
    expect(signupValidation.confirmPassword('123456 ', { password: '123456' })).toBe('Пароли должны совпадать')
  })
})
