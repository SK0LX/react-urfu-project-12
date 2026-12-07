import { messagesQueryOptions } from './chat-queries.js'
import { updateCachedQuery } from './query-cache.js'

export function appendMessage(messages = [], message) {
  return messages.some(({ id }) => id === message.id) ? messages : [...messages, message]
}

export function cacheMessage(queryClient, token, message, options) {
  return updateCachedQuery(
    queryClient,
    messagesQueryOptions(token).queryKey,
    (messages) => appendMessage(messages, message),
    options,
  )
}
