import cleanProfanity from '../../../shared/lib/profanity/clean-profanity.js'
import { hasLength } from '@mantine/form'

export function createChannelNameValidator(t, channels, currentChannelId = null) {
  const validateLength = hasLength(
    { min: 3, max: 20 },
    t('validation.nameLength', { min: 3, max: 20 }),
  )

  return (value) => {
    const lengthError = validateLength(value)
    if (lengthError) return lengthError

    const normalized = cleanProfanity(value.trim()).toLowerCase()
    const exists = channels.some((channel) => (
      channel.id !== currentChannelId && cleanProfanity(channel.name.trim()).toLowerCase() === normalized
    ))

    return exists ? t('channels.errors.exists') : null
  }
}
