import { useMutation, useQueryClient } from '@tanstack/react-query'
import chatApi from '../../../shared/api/chat-api.js'
import { HttpError } from '../../../shared/api/http-client.js'
import useAppServices from '../../../shared/lib/app/use-app-services.js'
import { cacheChannel, removeCachedChannel, renameCachedChannel } from '../../../shared/queries/channel-cache.js'
import useNotifier from '../../../shared/lib/notifications/use-notifier.js'
import useAuthStore from '../../../shared/store/use-auth-store.js'
import useChatStore from '../../../shared/store/use-chat-store.js'

export default function useChannelMutation(action) {
  const notifier = useNotifier()
  const { session } = useAppServices()
  const token = useAuthStore((state) => state.token)
  const sessionVersion = useAuthStore((state) => state.sessionVersion)
  const setCurrentChannelId = useChatStore((state) => state.setCurrentChannelId)
  const queryClient = useQueryClient()
  const isActive = () => session.isCurrent(token, sessionVersion)

  const operations = {
    create: ({ name }) => chatApi.createChannel({ token, name }),
    rename: ({ name, channel }) => chatApi.renameChannel({ token, channelId: channel.id, name }),
    remove: ({ channel }) => chatApi.removeChannel({ token, channel }),
  }

  const successKeys = {
    create: 'notifications.channelCreated',
    rename: 'notifications.channelRenamed',
    remove: 'notifications.channelRemoved',
  }

  return useMutation({
    mutationKey: ['chat', token, 'channels', action],
    mutationFn: operations[action],
    networkMode: 'always',
    retry: false,
    onSuccess: async (result) => {
      if (!isActive()) return

      if (action === 'remove') {
        await removeCachedChannel(queryClient, token, result.id, { isActive })
      } else if (action === 'rename') {
        await renameCachedChannel(queryClient, token, result, { isActive })
      } else {
        await cacheChannel(queryClient, token, result, { isActive })
        if (isActive()) setCurrentChannelId(result.id)
      }
      if (isActive()) notifier.success(successKeys[action])
    },
    onError: (error) => {
      if (!isActive()) return
      if (error instanceof HttpError && error.status === 401) {
        session.expire(token)
      } else if (!(error instanceof HttpError && error.status === 409)) {
        notifier.error('notifications.requestFailed')
      }
    },
  })
}
