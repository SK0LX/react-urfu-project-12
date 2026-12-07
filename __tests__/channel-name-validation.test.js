import { beforeAll, describe, expect, it } from 'vitest'
import { createChannelNameValidator } from '../src/features/chat/model/channel-name-validation.js'

import createI18n from '../src/shared/lib/i18n/create-i18n.js'

let t
beforeAll(async () => {
  const i18n = await createI18n()
  t = i18n.t.bind(i18n)
})

describe('channel name validation', () => {
  const channels = [
    { id: '1', name: 'general' },
    { id: '2', name: 'random' },
    { id: '3', name: 'project' },
  ]

  it.each(['', '  ', 'ab', ' ab ', 'x'.repeat(21)])('rejects invalid length: %j', (name) => {
    expect(createChannelNameValidator(t, channels)(name)).toBe('От 3 до 20 символов')
  })

  it.each(['new', 'x'.repeat(20), '  new team  '])('accepts a unique name: %j', (name) => {
    expect(createChannelNameValidator(t, channels)(name)).toBeNull()
  })

  it.each(['general', ' GENERAL ', 'RaNdOm', 'project'])('rejects an existing name: %j', (name) => {
    expect(createChannelNameValidator(t, channels)(name)).toBe('Такой канал уже существует')
  })

  it('excludes the channel being renamed from the uniqueness check', () => {
    expect(createChannelNameValidator(t, channels, '3')('project')).toBeNull()
    expect(createChannelNameValidator(t, channels, '3')('general')).toBe('Такой канал уже существует')
  })
  it('checks uniqueness after filtering different words into the same masked name', () => {
    const validate = createChannelNameValidator(t, [{ id: '4', name: '**** team' }])
    expect(validate('Fuck team')).toBe('Такой канал уже существует')
    expect(validate('Shit team')).toBe('Такой канал уже существует')
    expect(validate('**** TEAM')).toBe('Такой канал уже существует')
  })

  it('excludes the current channel when checking its filtered name', () => {
    const validate = createChannelNameValidator(t, [{ id: '4', name: '**** team' }], '4')
    expect(validate('Fuck team')).toBeNull()
  })

})
