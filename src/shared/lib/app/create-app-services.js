import { createNotificationsStore } from '@mantine/notifications'
import createAuthStore from '../../store/auth-store.js'
import createChatStore from '../../store/chat-store.js'
import createQueryClient from '../../queries/create-query-client.js'
import createI18n from '../i18n/create-i18n.js'
import createNotifier from '../notifications/create-notifier.js'
import createSessionService from '../auth/session.js'

export default async function createAppServices({ storage = localStorage } = {}) {
  const i18n = await createI18n()
  const authStore = createAuthStore(storage)
  const chatStore = createChatStore()
  const queryClient = createQueryClient()
  const notificationsStore = createNotificationsStore()
  const notifier = createNotifier(i18n.getFixedT('ru'), notificationsStore)
  const session = createSessionService({ authStore, chatStore, queryClient })
  return { i18n, authStore, chatStore, queryClient, notificationsStore, notifier, session }
}
