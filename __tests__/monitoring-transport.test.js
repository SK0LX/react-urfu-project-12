// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { initializeMonitoring, reportError } from '../src/shared/lib/monitoring/monitoring.js'

const { envelopes } = vi.hoisted(() => ({ envelopes: [] }))
vi.mock('@sentry/react', async (importOriginal) => {
  const sdk = await importOriginal()
  return {
    ...sdk,
    init: (options) => sdk.init({
      ...options,
      transport: () => ({
        send: (envelope) => {
          envelopes.push(envelope)
          return Promise.resolve({ statusCode: 200 })
        },
        flush: () => Promise.resolve(true),
      }),
    }),
  }
})

afterEach(async () => {
  await Sentry.close(1000)
  envelopes.length = 0
})

it('sends an error through the real React SDK pipeline with sanitized event data', async () => {
  initializeMonitoring({ dsn: 'https://public@example.invalid/1', environment: 'test' })
  Sentry.withScope((scope) => {
    scope.setUser({ username: 'private-user' })
    scope.setExtra('password', 'private-password')
    scope.addEventProcessor(event => ({
      ...event,
      request: { url: 'https://chat.example/chat?token=private#private', headers: { Authorization: 'Bearer private' }, data: { body: 'private message' } },
    }))
    reportError(new Error('Monitoring transport smoke test'), { source: 'transport-test' })
  })
  expect(await Sentry.flush(2000)).toBe(true)
  const events = envelopes.flatMap(([, items]) => items).filter(([header]) => header.type === 'event')
  expect(events).toHaveLength(1)
  const event = events[0][1]
  expect(event.exception.values[0].value).toBe('Monitoring transport smoke test')
  expect(event.environment).toBe('test')
  expect(event.tags.source).toBe('transport-test')
  expect(event.request.url).toBe('https://chat.example/chat')
  expect(JSON.stringify(event)).not.toContain('private')
})
