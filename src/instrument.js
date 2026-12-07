import { createReactErrorHandlers, initializeMonitoring } from './shared/lib/monitoring/monitoring.js'

const enabled = initializeMonitoring({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
  release: import.meta.env.VITE_SENTRY_RELEASE,
})

export const reactErrorHandlers = enabled ? createReactErrorHandlers() : {}
