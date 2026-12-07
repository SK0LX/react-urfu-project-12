import { defineConfig, mergeConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import viteConfig from './vite.config.js'

export default mergeConfig(viteConfig, defineConfig({
  test: {
    include: ['__tests__/browser/**/*.browser.jsx'],
    sequence: { shuffle: true },
    attachmentsDir: 'tmp/artifacts/attachments',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      trace: { mode: 'retain-on-failure', tracesDir: 'tmp/artifacts/attachments' },
    },
  },
}))
