import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import chatApi from '../src/shared/api/chat-api.js'
import { HttpError } from '../src/shared/api/http-client.js'
import { channelsQueryOptions, messagesQueryOptions } from '../src/shared/queries/chat-queries.js'

vi.mock('../src/shared/api/chat-api.js', () => ({
  default: {
    getChannels: vi.fn(),
    getMessages: vi.fn(),
  },
}))

describe('chat query cache', () => {
  let client

  beforeEach(() => {
    vi.clearAllMocks()
    client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
  })

  afterEach(() => {
    client.clear()
  })

  it('reuses fresh channel data instead of requesting it again', async () => {
    const channels = [{ id: '1', name: 'general' }]
    chatApi.getChannels.mockResolvedValue(channels)

    await client.fetchQuery(channelsQueryOptions('session-a'))
    const cached = await client.fetchQuery(channelsQueryOptions('session-a'))

    expect(cached).toEqual(channels)
    expect(chatApi.getChannels).toHaveBeenCalledTimes(1)
  })

  it('keeps data from different sessions separate', async () => {
    chatApi.getChannels.mockResolvedValueOnce([{ id: '1', name: 'first-session' }])
    chatApi.getChannels.mockResolvedValueOnce([{ id: '2', name: 'second-session' }])

    const first = await client.fetchQuery(channelsQueryOptions('session-a'))
    const second = await client.fetchQuery(channelsQueryOptions('session-b'))

    expect(first).toEqual([{ id: '1', name: 'first-session' }])
    expect(second).toEqual([{ id: '2', name: 'second-session' }])
    expect(chatApi.getChannels).toHaveBeenCalledTimes(2)
  })

  it('caches channels and messages independently', async () => {
    chatApi.getChannels.mockResolvedValue([{ id: '1', name: 'general' }])
    chatApi.getMessages.mockResolvedValue([{ id: '3', channelId: '1', body: 'Hello' }])

    const [channels, messages] = await Promise.all([
      client.fetchQuery(channelsQueryOptions('session-a')),
      client.fetchQuery(messagesQueryOptions('session-a')),
    ])

    expect(client.getQueryData(channelsQueryOptions('session-a').queryKey)).toEqual(channels)
    expect(client.getQueryData(messagesQueryOptions('session-a').queryKey)).toEqual(messages)
    expect(messages[0].body).toBe('Hello')
  })

  it('does not retry a rejected session', async () => {
    chatApi.getChannels.mockRejectedValue(new HttpError(401))

    await expect(client.fetchQuery(channelsQueryOptions('invalid-session')))
      .rejects.toMatchObject({ status: 401 })
    expect(chatApi.getChannels).toHaveBeenCalledTimes(1)
  })

  it('does not request protected data without a token', () => {
    const observer = new QueryObserver(client, channelsQueryOptions(null))
    const unsubscribe = observer.subscribe(() => {})

    expect(chatApi.getChannels).not.toHaveBeenCalled()

    unsubscribe()
    observer.destroy()
  })
})
