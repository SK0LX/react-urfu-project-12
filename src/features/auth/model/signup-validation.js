import { hasLength, isNotEmpty, matchesField } from '@mantine/form'

export function createSignupValidation(t) {
  const required = isNotEmpty(t('validation.required'))
  const usernameLength = hasLength({ min: 3, max: 20 }, t('validation.nameLength', { min: 3, max: 20 }))
  const passwordsMatch = matchesField('password', t('validation.passwordsMatch'))

  return {
    username: (value) => required(value) ?? usernameLength(value),
    password: (value) => required(value) ?? (
      value.length >= 6 ? null : t('validation.passwordLength', { min: 6 })
    ),
    confirmPassword: (value, values) => required(value) ?? passwordsMatch(value, values),
  }
}
