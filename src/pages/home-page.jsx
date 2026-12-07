import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import {
  Alert, Box, Button, Container, Divider, Flex, Loader, Paper, Stack, Text, Title,
} from '@mantine/core'
import ChannelList from '../features/chat/components/channel-list.jsx'
import ChannelModals from '../features/chat/components/channel-modals.jsx'
import MessageForm from '../features/chat/components/message-form.jsx'
import MessageList from '../features/chat/components/message-list.jsx'
import { getChannelMessages, getCurrentChannel } from '../features/chat/model/chat-selectors.js'
import useChatData from '../features/chat/model/use-chat-data.js'
import useChatRealtime from '../features/chat/model/use-chat-realtime.js'
import useChatStore from '../shared/store/use-chat-store.js'
import PageLayout from '../shared/ui/page-layout.jsx'

export default function HomePage() {
  const { t } = useTranslation()
  const currentChannelId = useChatStore((state) => state.currentChannelId)
  const setCurrentChannelId = useChatStore((state) => state.setCurrentChannelId)
  const openChannelModal = useChatStore((state) => state.openChannelModal)
  const { isConnected } = useChatRealtime()
  const { channels, messages, isPending, isError, isRefreshError, isUnauthorized, refetch } = useChatData()
  const currentChannel = getCurrentChannel(channels, currentChannelId)
  const resolvedChannelId = currentChannel?.id ?? null
  const channelMessages = getChannelMessages(messages, resolvedChannelId)

  useEffect(() => {
    if (!isPending && !isError && currentChannelId !== resolvedChannelId) {
      setCurrentChannelId(resolvedChannelId)
    }
  }, [isPending, isError, currentChannelId, resolvedChannelId, setCurrentChannelId])

  if (isUnauthorized) {
    return null
  }

  if (isError) {
    return (
      <PageLayout>
        <Stack role="alert">
          <Title order={1} size="h3">{t('chat.loadFailed')}</Title>
          <Text c="dimmed">{t('chat.checkConnection')}</Text>
          <Button onClick={refetch}>{t('common.retry')}</Button>
        </Stack>
      </PageLayout>
    )
  }

  if (isPending) {
    return (
      <PageLayout>
        <Stack align="center" role="status">
          <Loader />
          <Text>{t('chat.loading')}</Text>
        </Stack>
      </PageLayout>
    )
  }

  return (
    <Container component="main" size="lg" h="100%" py="md">
      <Paper withBorder radius="md" shadow="xs" h="100%">
        <Stack gap={0} h="100%">
          {!isConnected && (
            <Alert color="yellow" role="status">
              {t('chat.disconnected')}
            </Alert>
          )}
          {isRefreshError && (
            <Alert color="yellow" role="alert">
              {t('chat.refreshFailed')}
              <Button variant="subtle" size="xs" onClick={refetch}>{t('common.retry')}</Button>
            </Alert>
          )}
          <Flex flex={1} mih={0}>
            <Box w={{ base: 140, sm: 240 }} flex="0 0 auto" p="sm" bg="gray.0">
              <ChannelList
                channels={channels}
                currentChannelId={resolvedChannelId}
                onSelect={setCurrentChannelId}
                onManage={openChannelModal}
              />
            </Box>
            <Divider orientation="vertical" />
            <Stack flex={1} miw={0} mih={0} gap={0}>
              <Box p="md">
                <Title order={1} size="h4" lineClamp={1}>
                  {currentChannel ? t('channels.displayName', { name: currentChannel.name }) : t('channels.select')}
                </Title>
                <Text size="xs" c="dimmed">{t('messages.count', { count: channelMessages.length })}</Text>
              </Box>
              <Divider />
              <MessageList messages={channelMessages} />
              <Divider />
              <Box p="md">
                <MessageForm
                  key={resolvedChannelId}
                  channelId={resolvedChannelId}
                  disabled={!currentChannel}
                />
              </Box>
            </Stack>
          </Flex>
        </Stack>
      </Paper>
      <ChannelModals channels={channels} />
    </Container>
  )
}
