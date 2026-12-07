import * as Sentry from '@sentry/react'
import { HttpError } from '../../api/http-client.js'

function isExpectedError(error) {
  return error?.name === 'AbortError'
    || (error instanceof HttpError && error.status >= 400 && error.status < 500)
}

function sanitizeEvent(event, hint) {
  if (isExpectedError(hint?.originalException)) return null

  const sanitized = { ...event }
  delete sanitized.user
  delete sanitized.breadcrumbs
  delete sanitized.extra
  if (event.request) {
    sanitized.request = { method: event.request.method }
    if (event.request.url) {
      try {
        const url = new URL(event.request.url)
        sanitized.request.url = url.origin + url.pathname
      } catch {
        sanitized.request.url = event.request.url.split(/[?#]/)[0]
      }
    }
  }
  return sanitized
}

export function initializeMonitoring({ dsn, environment = 'production', release } = {}) {
  if (!dsn?.trim()) return false

  Sentry.init({
    dsn: dsn.trim(),
    environment,
    ...(release ? { release } : {}),
    sendDefaultPii: false,
    maxBreadcrumbs: 0,
    integrations: (defaults) => defaults.filter(({ name }) => (
      !['Breadcrumbs', 'Console', 'BrowserSession', 'ConversationId'].includes(name)
    )),
    beforeSend: sanitizeEvent,
  })
  return true
}

export function createReactErrorHandlers() {
  return {
    onUncaughtError: Sentry.reactErrorHandler(),
    onCaughtError: Sentry.reactErrorHandler(),
    onRecoverableError: Sentry.reactErrorHandler(),
  }
}

export function reportError(error, { source = 'application' } = {}) {
  if (isExpectedError(error) || !Sentry.getClient()?.getDsn()) return

  Sentry.captureException(error instanceof Error ? error : new Error('Non-Error exception'), {
    tags: { source },
  })
}
