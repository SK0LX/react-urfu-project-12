import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import subscribeToChat from '../src/shared/lib/socket/subscribe-to-chat.js'
import { messagesQueryOptions } from '../src/shared/queries/chat-queries.js'
import { cacheMessage } from '../src/shared/queries/message-cache.js'

describe('message socket subscription', () => {
  let socket
  let client
  let cleanup
  let onConnectionChange
  const token = 'test-session'
  const first = { id: '1', channelId: 'general', username: 'admin', body: 'First' }
  const next = { id: '2', channelId: 'general', username: 'guest', body: 'Next' }
  const key = messagesQueryOptions(token).queryKey

  beforeEach(() => {
    socket = new EventEmitter()
    socket.connected = true
    socket.disconnect = vi.fn()
    client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })
    onConnectionChange = vi.fn()
    cleanup = subscribeToChat({ socket, queryClient: client, token, onConnectionChange })
  })

  afterEach(() => {
    cleanup()
    client.clear()
  })

  it('deduplicates a message received by socket and returned by POST', () => {
    client.setQueryData(key, [first])

    socket.emit('newMessage', next)
    cacheMessage(client, token, next)
    socket.emit('newMessage', next)

    expect(client.getQueryData(key)).toEqual([first, next])
  })

  it('keeps new messages when an earlier initial request finishes later', async () => {
    const pending = Promise.withResolvers()
    let calls = 0
    const observer = new QueryObserver(client, {
      ...messagesQueryOptions(token),
      queryFn: () => {
        calls += 1
        return calls === 1 ? pending.promise : Promise.resolve([first, next])
      },
    })
    const unsubscribe = observer.subscribe(() => {})

    socket.emit('newMessage', next)

    await vi.waitFor(() => expect(client.getQueryData(key)).toEqual([first, next]))
    pending.resolve([first])
    await pending.promise
    await Promise.resolve()
    expect(client.getQueryData(key)).toEqual([first, next])

    unsubscribe()
    observer.destroy()
  })

  it('reloads missed messages after reconnection', async () => {
    client.setQueryData(key, [first])
    const loadMessages = vi.fn().mockResolvedValue([first, next])
    const observer = new QueryObserver(client, {
      ...messagesQueryOptions(token),
      queryFn: loadMessages,
    })
    const unsubscribe = observer.subscribe(() => {})

    socket.emit('disconnect')
    expect(onConnectionChange).toHaveBeenLastCalledWith(false)
    socket.emit('connect')

    await vi.waitFor(() => expect(client.getQueryData(key)).toEqual([first, next]))
    expect(onConnectionChange).toHaveBeenLastCalledWith(true)
    expect(socket.listenerCount('newMessage')).toBe(1)

    unsubscribe()
    observer.destroy()
  })

  it('removes only its own listeners and never closes the injected socket', () => {
    const otherListener = vi.fn()
    socket.on('newMessage', otherListener)
    client.setQueryData(key, [first])

    cleanup()
    socket.emit('newMessage', next)

    expect(otherListener).toHaveBeenCalledWith(next)
    expect(client.getQueryData(key)).toEqual([first])
    expect(socket.disconnect).not.toHaveBeenCalled()
  })

  it('can subscribe again without accumulating listeners', () => {
    cleanup()
    cleanup = subscribeToChat({ socket, queryClient: client, token, onConnectionChange })

    expect(socket.listenerCount('newMessage')).toBe(1)
    expect(socket.listenerCount('connect')).toBe(1)
    expect(socket.listenerCount('disconnect')).toBe(1)
    expect(socket.listenerCount('connect_error')).toBe(1)
  })
  it('synchronizes created and renamed channels without changing the user selection', async () => {
    const { channelsQueryOptions } = await import('../src/shared/queries/chat-queries.js')
    const channelsKey = channelsQueryOptions(token).queryKey
    const general = { id: '1', name: 'general', removable: false }
    const created = { id: '3', name: 'project', removable: true }
    client.setQueryData(channelsKey, [general])

    socket.emit('newChannel', created)
    socket.emit('newChannel', created)
    expect(client.getQueryData(channelsKey)).toEqual([general, created])

    socket.emit('renameChannel', { ...created, name: 'updated' })
    expect(client.getQueryData(channelsKey)).toEqual([general, { ...created, name: 'updated' }])
  })

  it('removes channel messages along with a channel received through the socket', async () => {
    const { channelsQueryOptions } = await import('../src/shared/queries/chat-queries.js')
    const channelsKey = channelsQueryOptions(token).queryKey
    client.setQueryData(channelsKey, [
      { id: 'general', name: 'general', removable: false },
      { id: 'other', name: 'other', removable: true },
    ])
    client.setQueryData(key, [first, { ...next, channelId: 'other' }])

    socket.emit('removeChannel', { id: 'other' })

    expect(client.getQueryData(channelsKey)).toEqual([{ id: 'general', name: 'general', removable: false }])
    expect(client.getQueryData(key)).toEqual([first])
  })

})
