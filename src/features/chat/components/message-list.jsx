import { useTranslation } from 'react-i18next'
import { useEffect, useRef } from 'react'
import cleanProfanity from '../../../shared/lib/profanity/clean-profanity.js'
import { ScrollArea, Stack, Text } from '@mantine/core'

export default function MessageList({ messages }) {
  const { t } = useTranslation()
  const viewport = useRef(null)
  const lastMessageId = messages.at(-1)?.id

  useEffect(() => {
    viewport.current?.scrollTo?.({ top: viewport.current.scrollHeight })
  }, [lastMessageId])

  return (
    <ScrollArea viewportRef={viewport} flex={1} mih={0} px="md" py="sm" scrollbars="y">
      <Stack role="log" aria-label={t('messages.title')} gap="xs" miw={0}>
        {messages.map((message) => (
          <Text component="div" key={message.id} size="sm">
            <Text component="span" fw={700}>{message.username}: </Text>
            {cleanProfanity(message.body)}
          </Text>
        ))}
        {messages.length === 0 && <Text c="dimmed">{t('messages.empty')}</Text>}
      </Stack>
    </ScrollArea>
  )
}
