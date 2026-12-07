import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { HttpError } from '../../../shared/api/http-client.js'
import useAppServices from '../../../shared/lib/app/use-app-services.js'
import { channelsQueryOptions, messagesQueryOptions } from '../../../shared/queries/chat-queries.js'
import useNotifier from '../../../shared/lib/notifications/use-notifier.js'
import useAuthStore from '../../../shared/store/use-auth-store.js'

export default function useChatData() {
  const notifier = useNotifier()
  const reportedError = useRef(false)
  const token = useAuthStore((state) => state.token)
  const { session } = useAppServices()
  const channelsQuery = useQuery(channelsQueryOptions(token))
  const messagesQuery = useQuery(messagesQueryOptions(token))
  const isUnauthorized = [channelsQuery.error, messagesQuery.error].some(
    (error) => error instanceof HttpError && error.status === 401,
  )
  const hasData = channelsQuery.data !== undefined && messagesQuery.data !== undefined
  const hasError = channelsQuery.isError || messagesQuery.isError

  useEffect(() => {
    if (isUnauthorized) session.expire(token)
  }, [isUnauthorized, session, token])

  useEffect(() => {
    if (!hasError) {
      reportedError.current = false
      notifier.dismiss('chat-load-error')
    } else if (!isUnauthorized && !reportedError.current) {
      notifier.error('notifications.loadFailed', 'chat-load-error')
      reportedError.current = true
    }
  }, [hasError, isUnauthorized, notifier])

  return {
    channels: channelsQuery.data ?? [],
    messages: messagesQuery.data ?? [],
    isPending: !hasData && (channelsQuery.isPending || messagesQuery.isPending),
    isError: !hasData && hasError,
    isRefreshError: hasData && hasError,
    isUnauthorized,
    refetch: () => Promise.all([channelsQuery.refetch(), messagesQuery.refetch()]),
  }
}
