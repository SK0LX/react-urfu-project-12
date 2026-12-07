import { channelsQueryOptions, messagesQueryOptions } from './chat-queries.js'
import { updateCachedQuery } from './query-cache.js'

export function upsertChannel(channels = [], channel) {
  return channels.some(({ id }) => id === channel.id)
    ? channels.map((item) => item.id === channel.id ? channel : item)
    : [...channels, channel]
}

export function cacheChannel(queryClient, token, channel, options) {
  return updateCachedQuery(
    queryClient,
    channelsQueryOptions(token).queryKey,
    (channels) => upsertChannel(channels, channel),
    options,
  )
}

export function renameCachedChannel(queryClient, token, channel, options) {
  return updateCachedQuery(
    queryClient,
    channelsQueryOptions(token).queryKey,
    (channels) => channels?.map((item) => item.id === channel.id ? channel : item),
    options,
  )
}

export function removeCachedChannel(queryClient, token, channelId, options) {
  return Promise.all([
    updateCachedQuery(
      queryClient,
      channelsQueryOptions(token).queryKey,
      (channels) => channels?.filter(({ id }) => id !== channelId),
      options,
    ),
    updateCachedQuery(
      queryClient,
      messagesQueryOptions(token).queryKey,
      (messages) => messages?.filter((message) => message.channelId !== channelId),
      options,
    ),
  ])
}
