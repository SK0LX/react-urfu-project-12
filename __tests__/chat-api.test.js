import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import chatApi from '../src/shared/api/chat-api.js'
import { HttpError } from '../src/shared/api/http-client.js'

describe('authorized chat API', () => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([
    ['getChannels', '/channels', [{ id: '1', name: 'general', removable: false }]],
    ['getMessages', '/messages', [{ id: '5', channelId: '1', username: 'admin', body: 'Hello' }]],
  ])('%s sends a Bearer token and supports cancellation', async (method, path, data) => {
    const { signal } = new AbortController()
    fetchMock.mockResolvedValue(Response.json(data))

    await expect(chatApi[method]({ token: 'test.jwt.token', signal })).resolves.toEqual(data)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`/api/v1${path}`, {
      method: 'GET',
      headers: { Authorization: 'Bearer test.jwt.token' },
      signal,
    })
  })

  it.each(['getChannels', 'getMessages'])('%s rejects an unauthorized response', async (method) => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }))

    const result = chatApi[method]({ token: 'invalid-token' })

    await expect(result).rejects.toBeInstanceOf(HttpError)
    await expect(result).rejects.toMatchObject({ status: 401 })
  })

  it.each(['getChannels', 'getMessages'])('%s rejects an unexpected collection shape', async (method) => {
    fetchMock.mockResolvedValue(Response.json({ error: 'not an array' }))

    await expect(chatApi[method]({ token: 'test.jwt.token' }))
      .rejects.toThrow('Invalid collection response')
  })
  it('creates a message with the current user, channel and a timeout', async () => {
    const message = { id: '10', body: 'Hello', channelId: '1', username: 'admin' }
    fetchMock.mockResolvedValue(Response.json(message))

    await expect(chatApi.createMessage({
      token: 'test.jwt.token',
      body: 'Hello',
      channelId: '1',
      username: 'admin',
    })).resolves.toEqual(message)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/v1/messages', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test.jwt.token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body: 'Hello', channelId: '1', username: 'admin' }),
      signal: expect.any(AbortSignal),
    })
  })

  it('aborts a message request when its timeout signal fires', async () => {
    const controller = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal)
    fetchMock.mockImplementation((path, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    }))

    try {
      const result = chatApi.createMessage({
        token: 'test.jwt.token', body: 'Hello', channelId: '1', username: 'admin',
      })
      const rejected = expect(result).rejects.toMatchObject({ name: 'TimeoutError' })
      controller.abort(new DOMException('Request timed out', 'TimeoutError'))

      await rejected
      expect(timeout).toHaveBeenCalledWith(15_000)
    } finally {
      timeout.mockRestore()
    }
  })

  it('rejects a malformed message response', async () => {
    fetchMock.mockResolvedValue(Response.json({ body: 'Missing message identity' }))

    await expect(chatApi.createMessage({
      token: 'test.jwt.token', body: 'Hello', channelId: '1', username: 'admin',
    })).rejects.toThrow('Invalid message response')
  })

  it.each([
    ['createChannel', { name: 'project' }, 'POST', '/channels', { name: 'project' }],
    ['renameChannel', { channelId: '3', name: 'updated' }, 'PATCH', '/channels/3', { name: 'updated' }],
  ])('%s sends a JSON mutation with the authorization token', async (method, input, httpMethod, path, body) => {
    const channel = { id: '3', name: body.name, removable: true }
    fetchMock.mockResolvedValue(Response.json(channel))

    await expect(chatApi[method]({ token: 'test.jwt.token', ...input })).resolves.toEqual(channel)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`/api/v1${path}`, {
      method: httpMethod,
      headers: { Authorization: 'Bearer test.jwt.token', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: expect.any(AbortSignal),
    })
  })

  it('deletes a removable channel', async () => {
    const channel = { id: '3', name: 'project', removable: true }
    fetchMock.mockResolvedValue(Response.json({ id: '3' }))

    await expect(chatApi.removeChannel({ token: 'test.jwt.token', channel })).resolves.toEqual({ id: '3' })
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/v1/channels/3', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test.jwt.token' },
      signal: expect.any(AbortSignal),
    })
  })

  it('does not issue a deletion request for a default channel', async () => {
    await expect(chatApi.removeChannel({
      token: 'test.jwt.token', channel: { id: '1', name: 'general', removable: false },
    })).rejects.toThrow('Default channels cannot be removed')

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a malformed channel mutation response', async () => {
    fetchMock.mockResolvedValue(Response.json({ name: 'missing identity' }))

    await expect(chatApi.createChannel({ token: 'test.jwt.token', name: 'project' }))
      .rejects.toThrow('Invalid channel response')
  })

  it('sends a censored message while preserving its author and channel', async () => {
    const message = { id: '20', body: '****, ***!', channelId: '1', username: 'admin' }
    fetchMock.mockResolvedValue(Response.json(message))
    await expect(chatApi.createMessage({ token: 'token', body: 'Fuck, ХУЙ!', channelId: '1', username: 'admin' }))
      .resolves.toEqual(message)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body))
      .toEqual({ body: '****, ***!', channelId: '1', username: 'admin' })
  })

  it.each(['createChannel', 'renameChannel'])('%s sends a filtered channel name', async (method) => {
    const channel = { id: '3', name: '****-***', removable: true }
    fetchMock.mockResolvedValue(Response.json(channel))
    await expect(chatApi[method]({ token: 'token', channelId: '3', name: 'Shit-хуй' })).resolves.toEqual(channel)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: '****-***' })
  })

  it.each(['renameChannel', 'removeChannel'])('%s encodes channel IDs as one URL segment', async (method) => {
    const id = 'room/a ?#'
    const channel = { id, name: 'updated', removable: true }
    fetchMock.mockResolvedValue(Response.json(method === 'removeChannel' ? { id } : channel))
    await chatApi[method]({ token: 'token', channelId: id, name: channel.name, channel })
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/v1/channels/room%2Fa%20%3F%23', expect.objectContaining({
      method: method === 'removeChannel' ? 'DELETE' : 'PATCH',
    }))
  })

})
