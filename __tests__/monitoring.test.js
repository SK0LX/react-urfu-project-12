import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError } from '../src/shared/api/http-client.js'
import { createReactErrorHandlers, initializeMonitoring, reportError } from '../src/shared/lib/monitoring/monitoring.js'

const sdk = vi.hoisted(() => ({ init: vi.fn(), captureException: vi.fn(), getClient: vi.fn(), reactErrorHandler: vi.fn() }))
vi.mock('@sentry/react', () => sdk)

beforeEach(() => {
  vi.clearAllMocks()
  sdk.getClient.mockReturnValue({ getDsn: () => ({ publicKey: 'public' }) })
  sdk.reactErrorHandler.mockImplementation(() => vi.fn())
})

describe('error monitoring', () => {
  it.each([undefined, '', '  '])('does not initialize without a DSN: %j', (dsn) => {
    expect(initializeMonitoring({ dsn })).toBe(false)
    expect(sdk.init).not.toHaveBeenCalled()
  })

  it('sets the environment and release and removes interaction recording integrations', () => {
    expect(initializeMonitoring({ dsn: ' https://public@example.invalid/1 ', environment: 'test', release: 'test-sha' })).toBe(true)
    const options = sdk.init.mock.calls[0][0]
    expect(options).toMatchObject({ dsn: 'https://public@example.invalid/1', environment: 'test', release: 'test-sha', sendDefaultPii: false })
    expect(options.integrations([{ name: 'GlobalHandlers' }, { name: 'Breadcrumbs' }, { name: 'Console' }, { name: 'BrowserSession' }, { name: 'ConversationId' }]))
      .toEqual([{ name: 'GlobalHandlers' }])
  })

  it('removes user data, request body, cookies, headers and URL parameters before sending', () => {
    initializeMonitoring({ dsn: 'https://public@example.invalid/1' })
    const beforeSend = sdk.init.mock.calls[0][0].beforeSend
    const event = {
      exception: { values: [{ value: 'Example error' }] },
      user: { username: 'private' }, breadcrumbs: [{ message: 'private message' }], extra: { password: 'private' },
      request: { url: 'https://chat.example/chat?token=private#private', method: 'POST', headers: { Authorization: 'Bearer private' }, cookies: 'private', data: { password: 'private' } },
    }
    expect(beforeSend(event, {})).toEqual({ exception: event.exception, request: { url: 'https://chat.example/chat', method: 'POST' } })
    expect(event.request.data).toEqual({ password: 'private' })
  })

  it.each([400, 401, 403, 404, 409, 422])('does not send expected HTTP %i errors', (status) => {
    reportError(new HttpError(status), { source: 'login' })
    expect(sdk.captureException).not.toHaveBeenCalled()
  })

  it('ignores cancelled requests and reports unexpected failures without form values', () => {
    reportError(new DOMException('Cancelled', 'AbortError'))
    expect(sdk.captureException).not.toHaveBeenCalled()
    const error = new HttpError(500)
    reportError(error, { source: 'query' })
    expect(sdk.captureException).toHaveBeenCalledExactlyOnceWith(error, { tags: { source: 'query' } })
  })

  it('does not capture handled errors if monitoring was not initialized', () => {
    sdk.getClient.mockReturnValue(undefined)
    reportError(new Error('Example'))
    expect(sdk.captureException).not.toHaveBeenCalled()
  })

  it('connects all three React 19 root error handlers', () => {
    const handlers = createReactErrorHandlers()
    expect(Object.keys(handlers)).toEqual(['onUncaughtError', 'onCaughtError', 'onRecoverableError'])
    expect(sdk.reactErrorHandler).toHaveBeenCalledTimes(3)
    Object.values(handlers).forEach(handler => expect(handler).toBeTypeOf('function'))
  })
})
