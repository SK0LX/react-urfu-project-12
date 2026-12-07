import { beforeEach, describe, expect, it, vi } from 'vitest'
import createAuthStore from '../src/shared/store/auth-store.js'
import createChatStore from '../src/shared/store/chat-store.js'
import createSessionService from '../src/shared/lib/auth/session.js'

describe('authentication session persistence', () => {
  let storage
  beforeEach(() => {
    const values = new Map()
    storage = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    }
  })

  it('starts without an authenticated session when storage is empty', () => {
    expect(createAuthStore(storage).getState()).toMatchObject({ token: null, username: null })
  })

  it('stores token and username without a password or actions', () => {
    const authStore = createAuthStore(storage)
    authStore.getState().setSession({ token: 'test.jwt.token', username: 'admin', password: 'must-not-be-persisted' })
    expect(JSON.parse(storage.getItem('hexlet-chat-auth')).state)
      .toEqual({ token: 'test.jwt.token', username: 'admin' })
    expect(authStore.getState()).not.toHaveProperty('password')
  })

  it('restores persisted data into a fresh store without reimporting modules', () => {
    const first = createAuthStore(storage)
    first.getState().setSession({ token: 'test.jwt.token', username: 'admin' })
    const next = createAuthStore(storage)
    expect(next).not.toBe(first)
    expect(next.getState()).toMatchObject({ token: 'test.jwt.token', username: 'admin' })
  })

  it('does not carry an in-memory token into a new initialization after storage was cleared', () => {
    const first = createAuthStore(storage)
    first.getState().setSession({ token: 'old-token', username: 'admin' })
    storage.removeItem('hexlet-chat-auth')
    const next = createAuthStore(storage)
    expect(next.getState().token).toBeNull()
    expect(first.getState().token).toBe('old-token')
  })

  it('clears the session in memory and persistent storage', () => {
    const authStore = createAuthStore(storage)
    authStore.getState().setSession({ token: 'test.jwt.token', username: 'admin' })
    authStore.getState().clearSession()
    expect(authStore.getState()).toMatchObject({ token: null, username: null })
    expect(JSON.parse(storage.getItem('hexlet-chat-auth')).state).toEqual({ token: null, username: null })
  })

  it('expires the rejected session and removes only its query cache', () => {
    const authStore = createAuthStore(storage)
    const queryClient = { removeQueries: vi.fn() }
    const session = createSessionService({ authStore, chatStore: createChatStore(), queryClient })
    authStore.getState().setSession({ token: 'old-token', username: 'admin' })
    session.expire('old-token')
    expect(authStore.getState().token).toBeNull()
    expect(queryClient.removeQueries).toHaveBeenCalledWith({ queryKey: ['chat', 'old-token'] })
  })

  it('does not clear a newer session after an older request is rejected', () => {
    const authStore = createAuthStore(storage)
    const queryClient = { removeQueries: vi.fn() }
    const session = createSessionService({ authStore, chatStore: createChatStore(), queryClient })
    authStore.getState().setSession({ token: 'new-token', username: 'new-user' })
    session.expire('old-token')
    expect(authStore.getState().token).toBe('new-token')
    expect(queryClient.removeQueries).toHaveBeenCalledWith({ queryKey: ['chat', 'old-token'] })
  })
})
