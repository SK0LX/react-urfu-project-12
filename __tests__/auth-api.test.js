import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import authApi from '../src/shared/api/auth-api.js'
import { HttpError } from '../src/shared/api/http-client.js'

describe.each(['login', 'signup'])('authApi.%s', (operation) => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends credentials as JSON and returns only token and username', async () => {
    fetchMock.mockResolvedValue(Response.json({
      token: 'test.jwt.token',
      username: 'admin',
      extra: 'not part of the session',
    }))

    await expect(authApi[operation]({ username: 'admin', password: 'admin', confirmPassword: 'admin' })).resolves.toEqual({
      token: 'test.jwt.token',
      username: 'admin',
    })
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`/api/v1/${operation}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin' }),
    })
  })

  it.each([401, 409, 500])('preserves HTTP status %i for the form to handle', async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }))

    const result = authApi[operation]({ username: 'admin', password: 'wrong' })

    await expect(result).rejects.toBeInstanceOf(HttpError)
    await expect(result).rejects.toMatchObject({ status })
  })

  it('propagates a network failure', async () => {
    const error = new TypeError('Failed to fetch')
    fetchMock.mockRejectedValue(error)

    await expect(authApi[operation]({ username: 'admin', password: 'admin' })).rejects.toBe(error)
  })

  it.each([
    null,
    { username: 'admin' },
    { token: '', username: 'admin' },
    { token: 'test.jwt.token', username: 42 },
  ])('rejects a successful response without a valid session: %j', async (body) => {
    fetchMock.mockResolvedValue(Response.json(body))

    await expect(authApi[operation]({ username: 'admin', password: 'admin' }))
      .rejects.toThrow('Invalid authentication response')
  })
})
