import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { page } from 'vitest/browser'
import init from '../../src/init.jsx'

const originalUrl = window.location.href
let fetchMock
let nativeFetch

function socket() {
  const listeners = new Map()
  return {
    connected: true,
    on: (event, handler) => {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event).add(handler)
    },
    off: (event, handler) => listeners.get(event)?.delete(handler),
    count: (event) => listeners.get(event)?.size ?? 0,
  }
}

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  nativeFetch = window.fetch
  fetchMock = vi.fn((path, options = {}) => {
    if (!String(path).startsWith('/api/v1/')) return nativeFetch(path, options)
    if (path.endsWith('/login')) return Promise.resolve(Response.json({ token: 'new-token', username: 'admin' }))
    if (path.endsWith('/channels')) return Promise.resolve(Response.json([
      { id: '1', name: 'general', removable: false }, { id: '2', name: 'random', removable: false },
    ]))
    return Promise.resolve(Response.json(options.headers?.Authorization === 'Bearer old-token'
      ? [{ id: '1', channelId: '1', body: 'Old private message', username: 'old-user' }] : []))
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', originalUrl)
})

async function login() {
  await page.getByRole('textbox', { name: 'Ваш ник', exact: true }).fill('admin')
  await page.getByLabelText(/^Пароль$/).fill('admin')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await screen.findByRole('heading', { name: '# general' })
  await expect.element(page.getByText('# general')).toBeVisible()
}

describe('real browser contract', () => {
  it('uses the required Russian form labels and Mantine validation', async () => {
    render(await init(socket()))
    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Hexlet Chat' }).getAttribute('href')).toBe('/')
    expect(screen.getByLabelText(/^Пароль$/).required).toBe(true)
    await page.getByRole('link', { name: 'Регистрация', exact: true }).click()
    expect(screen.getByLabelText(/^Подтвердите пароль/)).toBeTruthy()
    expect(screen.getByLabelText(/^Пароль$/).required).toBe(true)
    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click()
    expect(await screen.findAllByText('Обязательное поле')).toHaveLength(3)
  })

  it('mounts a new app without the previous token, selected channel, modal or socket listeners', async () => {
    localStorage.setItem('hexlet-chat-auth', JSON.stringify({ state: { token: 'old-token', username: 'old-user' }, version: 0 }))
    const firstSocket = socket()
    const first = render(await init(firstSocket))
    expect(await screen.findByText('Old private message')).toBeTruthy()
    await page.getByRole('button', { name: '# random', exact: true }).click()
    await page.getByRole('button', { name: '+', exact: true }).click()
    expect(await screen.findByRole('dialog')).toBeTruthy()
    first.unmount()
    expect(firstSocket.count('newMessage')).toBe(0)
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    render(await init(socket()))
    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    await login()
    expect(screen.queryByText('Old private message')).toBeNull()
    expect(screen.getByRole('heading', { name: '# general' })).toBeTruthy()
  })

  it('keeps the user logged out after a new init call', async () => {
    const app = render(await init(socket()))
    await screen.findByRole('heading', { name: 'Войти' })
    await login()
    await page.getByRole('button', { name: 'Выйти', exact: true }).click()
    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    app.unmount()
    window.history.replaceState(null, '', '/')
    render(await init(socket()))
    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(localStorage.getItem('hexlet-chat-auth')).toBeNull()
  })

  it('does not save a late login response from an unmounted app', async () => {
    const pending = Promise.withResolvers()
    fetchMock.mockImplementation((path, options) => String(path).endsWith('/login') ? pending.promise : nativeFetch(path, options))
    const first = render(await init(socket()))
    await screen.findByRole('heading', { name: 'Войти' })
    await page.getByRole('textbox', { name: 'Ваш ник', exact: true }).fill('admin')
    await page.getByLabelText(/^Пароль$/).fill('admin')
    await page.getByRole('button', { name: 'Войти', exact: true }).click()
    await waitFor(() => expect(fetchMock.mock.calls.filter(([path]) => String(path).endsWith('/login'))).toHaveLength(1))
    first.unmount()
    render(await init(socket()))
    await act(async () => pending.resolve(Response.json({ token: 'late-token', username: 'old-user' })))
    await waitFor(() => expect(localStorage.getItem('hexlet-chat-auth')).toBeNull())
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
  })
})
