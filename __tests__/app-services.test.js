// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import createAppServices from '../src/shared/lib/app/create-app-services.js'

const instances = []
afterEach(() => {
  instances.splice(0).forEach(({ queryClient }) => queryClient.clear())
  localStorage.clear()
})

async function create() {
  const services = await createAppServices()
  instances.push(services)
  return services
}

describe('application instance isolation', () => {
  it('creates independent auth, selection, modal, query cache, i18n and notification stores', async () => {
    const first = await create()
    first.authStore.getState().setSession({ token: 'first-token', username: 'first' })
    first.chatStore.getState().setCurrentChannelId('private-channel')
    first.chatStore.getState().openChannelModal('create')
    first.queryClient.setQueryData(['chat', 'first-token', 'messages'], ['private'])
    first.notifier.success('notifications.channelCreated')
    localStorage.clear()
    const second = await create()
    expect(second.authStore.getState()).toMatchObject({ token: null, username: null })
    expect(second.chatStore.getState()).toMatchObject({ currentChannelId: null, modal: null })
    expect(second.queryClient.getQueryCache().getAll()).toHaveLength(0)
    expect(second.notificationsStore.getState().notifications).toHaveLength(0)
    expect(second.i18n).not.toBe(first.i18n)
    expect(first.authStore.getState().token).toBe('first-token')
  })

  it('does not restore a logged-out session when initializing again', async () => {
    const first = await create()
    first.authStore.getState().setSession({ token: 'first-token', username: 'first' })
    first.session.logout()
    const second = await create()
    expect(second.authStore.getState().token).toBeNull()
    expect(localStorage.getItem('hexlet-chat-auth')).toBeNull()
  })

  it('rejects a response from an application instance that was unmounted', async () => {
    const first = await create()
    const version = first.authStore.getState().sessionVersion
    first.session.deactivate()
    const second = await create()
    expect(first.session.start({ token: 'late-token', username: 'late' }, version)).toBe(false)
    expect(second.authStore.getState().token).toBeNull()
    expect(localStorage.getItem('hexlet-chat-auth')).toBeNull()
  })
})
