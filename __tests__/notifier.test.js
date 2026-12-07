import { describe, expect, it } from 'vitest'
import { createNotificationsStore, notifications } from '@mantine/notifications'
import createNotifier from '../src/shared/lib/notifications/create-notifier.js'

function setup() {
  const store = createNotificationsStore()
  const notifier = createNotifier((key) => 'translated:' + key, store)
  const items = () => [...store.getState().notifications, ...store.getState().queue]
  return { store, notifier, items }
}

describe('notification service', () => {
  it('uses the supplied translator and isolates notifications between app instances', () => {
    const first = setup()
    const second = setup()
    first.notifier.success('notifications.channelCreated')
    expect(first.items()).toHaveLength(1)
    expect(first.items()[0].message).toBe('translated:notifications.channelCreated')
    expect(first.items()[0].closeButtonProps['aria-label']).toBe('translated:notifications.close')
    expect(second.items()).toHaveLength(0)
  })

  it('does not queue multiple notifications for the same failed request', () => {
    const { notifier, items } = setup()
    notifier.error('notifications.requestFailed')
    notifier.error('notifications.requestFailed')
    expect(items()).toHaveLength(1)
  })

  it('combines browser and socket failures and waits for both to recover', () => {
    const { notifier, items } = setup()
    notifier.setConnection('browser', false)
    notifier.setConnection('socket', false)
    notifier.setConnection('socket', false)
    expect(items()).toHaveLength(1)
    notifier.error('notifications.loadFailed')
    expect(items()).toHaveLength(1)
    notifier.setConnection('browser', true)
    expect(items()).toHaveLength(1)
    notifier.setConnection('socket', true)
    expect(items()).toHaveLength(0)
  })

  it('respects manual dismissal during an outage and notifies again for a new outage', () => {
    const { notifier, store, items } = setup()
    notifier.setConnection('socket', false)
    notifications.hide('connection-error', store)
    notifier.setConnection('socket', false)
    expect(items()).toHaveLength(0)
    notifier.setConnection('socket', true)
    notifier.setConnection('socket', false)
    expect(items()).toHaveLength(1)
  })
})
