import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { channelsQueryOptions, messagesQueryOptions } from '../src/shared/queries/chat-queries.js'
import { cacheChannel, removeCachedChannel, renameCachedChannel } from '../src/shared/queries/channel-cache.js'

describe('channel cache synchronization', () => {
  let client
  const token = 'session'
  const general = { id: '1', name: 'general', removable: false }
  const project = { id: '3', name: 'project', removable: true }
  const channelsKey = channelsQueryOptions(token).queryKey
  const messagesKey = messagesQueryOptions(token).queryKey

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })
    client.setQueryData(channelsKey, [general, project])
    client.setQueryData(messagesKey, [
      { id: '4', channelId: '1', body: 'Keep' },
      { id: '5', channelId: '3', body: 'Remove with channel' },
    ])
  })

  afterEach(() => client.clear())

  it('deduplicates a channel returned by the API and received through the socket', async () => {
    const channel = { id: '6', name: 'new team', removable: true }

    await cacheChannel(client, token, channel)
    await cacheChannel(client, token, channel)

    expect(client.getQueryData(channelsKey)).toEqual([general, project, channel])
  })

  it('renames a channel without changing its id, order or messages', async () => {
    await renameCachedChannel(client, token, { ...project, name: 'updated' })

    expect(client.getQueryData(channelsKey)).toEqual([general, { ...project, name: 'updated' }])
    expect(client.getQueryData(messagesKey)).toHaveLength(2)
  })

  it('does not reintroduce a removed channel from a late rename response', async () => {
    await removeCachedChannel(client, token, project.id)
    await renameCachedChannel(client, token, { ...project, name: 'late response' })

    expect(client.getQueryData(channelsKey)).toEqual([general])
  })

  it('removes both the channel and its messages, including repeated removal events', async () => {
    await removeCachedChannel(client, token, project.id)
    await removeCachedChannel(client, token, project.id)

    expect(client.getQueryData(channelsKey)).toEqual([general])
    expect(client.getQueryData(messagesKey)).toEqual([{ id: '4', channelId: '1', body: 'Keep' }])
  })

  it('prevents an older GET response from restoring a deleted channel', async () => {
    const pending = Promise.withResolvers()
    let calls = 0
    const observer = new QueryObserver(client, {
      ...channelsQueryOptions(token),
      staleTime: 0,
      queryFn: () => {
        calls += 1
        return calls === 1 ? pending.promise : Promise.resolve([general])
      },
    })
    const unsubscribe = observer.subscribe(() => {})

    try {
      await removeCachedChannel(client, token, project.id)
      pending.resolve([general, project])
      await pending.promise
      await Promise.resolve()

      expect(client.getQueryData(channelsKey)).toEqual([general])
      expect(client.getQueryData(messagesKey)).toEqual([{ id: '4', channelId: '1', body: 'Keep' }])
    } finally {
      unsubscribe()
      observer.destroy()
    }
  })
})
