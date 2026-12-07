import { cacheMessage } from '../../queries/message-cache.js'
import { cacheChannel, removeCachedChannel, renameCachedChannel } from '../../queries/channel-cache.js'

export default function subscribeToChat({ socket, queryClient, token, onConnectionChange }) {
  const sessionFilter = { queryKey: ['chat', token] }
  let active = true
  const options = { isActive: () => active }

  function onMessage(message) {
    if (!active || message?.id == null) return
    return cacheMessage(queryClient, token, message, options)
  }

  function onNewChannel(channel) {
    if (!active || channel?.id == null) return
    return cacheChannel(queryClient, token, channel, options)
  }

  function onRenameChannel(channel) {
    if (!active || channel?.id == null) return
    return renameCachedChannel(queryClient, token, channel, options)
  }

  function onRemoveChannel(channel) {
    if (!active || channel?.id == null) return
    return removeCachedChannel(queryClient, token, channel.id, options)
  }

  async function onConnect() {
    onConnectionChange(true)
    await queryClient.cancelQueries(sessionFilter)
    if (active) await queryClient.invalidateQueries(sessionFilter)
  }

  function onDisconnect() {
    onConnectionChange(false)
  }

  const handlers = {
    newMessage: onMessage,
    newChannel: onNewChannel,
    renameChannel: onRenameChannel,
    removeChannel: onRemoveChannel,
    connect: onConnect,
    disconnect: onDisconnect,
    connect_error: onDisconnect,
  }

  Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler))
  onConnectionChange(Boolean(socket.connected), { initial: true })

  return () => {
    active = false
    Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler))
  }
}
