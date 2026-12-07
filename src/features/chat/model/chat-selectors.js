export function getCurrentChannel(channels, currentChannelId) {
  return channels.find(({ id }) => id === currentChannelId)
    ?? channels.find(({ name }) => name === 'general')
    ?? channels[0]
    ?? null
}

export function getChannelMessages(messages, channelId) {
  return channelId == null
    ? []
    : messages.filter((message) => message.channelId === channelId)
}
