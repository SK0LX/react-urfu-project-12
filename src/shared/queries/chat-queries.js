import { queryOptions } from '@tanstack/react-query'
import chatApi from '../api/chat-api.js'
import { HttpError } from '../api/http-client.js'

const defaults = {
  staleTime: 30_000,
  retry: (failureCount, error) => (
    !(error instanceof HttpError && error.status === 401) && failureCount < 1
  ),
}

export const channelsQueryOptions = (token) => queryOptions({
  ...defaults,
  queryKey: ['chat', token, 'channels'],
  queryFn: ({ signal }) => chatApi.getChannels({ token, signal }),
  enabled: Boolean(token),
})

export const messagesQueryOptions = (token) => queryOptions({
  ...defaults,
  queryKey: ['chat', token, 'messages'],
  queryFn: ({ signal }) => chatApi.getMessages({ token, signal }),
  enabled: Boolean(token),
})
