import { useMutation, useQueryClient } from '@tanstack/react-query'
import chatApi from '../../../shared/api/chat-api.js'
import { HttpError } from '../../../shared/api/http-client.js'
import useAppServices from '../../../shared/lib/app/use-app-services.js'
import useNotifier from '../../../shared/lib/notifications/use-notifier.js'
import useAuthStore from '../../../shared/store/use-auth-store.js'
import { cacheMessage } from '../../../shared/queries/message-cache.js'

export default function useSendMessage(channelId) {
  const notifier = useNotifier()
  const { session } = useAppServices()
  const token = useAuthStore((state) => state.token)
  const sessionVersion = useAuthStore((state) => state.sessionVersion)
  const username = useAuthStore((state) => state.username)
  const queryClient = useQueryClient()
  const isActive = () => session.isCurrent(token, sessionVersion)

  return useMutation({
    mutationKey: ['chat', token, 'send-message', channelId],
    mutationFn: (body) => chatApi.createMessage({ token, username, channelId, body }),
    networkMode: 'always',
    retry: false,
    onSuccess: (message) => {
      if (isActive()) return cacheMessage(queryClient, token, message, { isActive })
    },
    onError: (error) => {
      if (!isActive()) return
      if (error instanceof HttpError && error.status === 401) {
        session.expire(token)
      } else {
        notifier.error('notifications.requestFailed')
      }
    },
  })
}
