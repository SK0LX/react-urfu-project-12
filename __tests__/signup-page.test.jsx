// @vitest-environment jsdom
import { I18nextProvider } from 'react-i18next'
import createAppServices from '../src/shared/lib/app/create-app-services.js'
import AppServicesProvider from '../src/shared/ui/app-services-provider.jsx'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { EventEmitter } from 'node:events'
import App from '../src/App.jsx'
import SocketContext from '../src/shared/lib/socket/socket-context.js'

const channels = [{ id: '1', name: 'general', removable: false }]

describe('registration and session navigation', () => {
  let services
  let authStore
  let chatStore
  let i18n
  let client
  let fetchMock
  let socket

  beforeEach(async () => {
    localStorage.clear()
    services = await createAppServices()
    i18n = services.i18n
    authStore = services.authStore
    chatStore = services.chatStore
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(),
    })))
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
    socket = new EventEmitter()
    socket.connected = true
    authStore.getState().clearSession()
    localStorage.clear()
    chatStore.getState().resetChat()
    client = services.queryClient
    client.setDefaultOptions({ queries: { gcTime: Infinity, retryDelay: 0 } })
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    cleanup()
    client.clear()
    authStore.getState().clearSession()
    vi.unstubAllGlobals()
  })

  function renderPage(path = '/signup') {
    return render(
      <I18nextProvider i18n={i18n}>
        <MantineProvider env="test">
          <AppServicesProvider services={services}>
            <QueryClientProvider client={client}>
              <SocketContext.Provider value={socket}>
                <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
              </SocketContext.Provider>
            </QueryClientProvider>
          </AppServicesProvider>
        </MantineProvider>
      </I18nextProvider>,
    )
  }

  function fillForm(username = 'new-user', password = 'secret-123', confirmation = password) {
    fireEvent.change(screen.getByLabelText(/^Имя пользователя/), { target: { value: username } })
    fireEvent.change(screen.getByLabelText(/^Пароль/), { target: { value: password } })
    fireEvent.change(screen.getByLabelText(/^Подтвердите пароль/), { target: { value: confirmation } })
  }

  function submit() {
    fireEvent.submit(screen.getByRole('button', { name: 'Зарегистрироваться' }).closest('form'))
  }

  it('links from login to registration and back', () => {
    renderPage('/login')
    fireEvent.click(screen.getByRole('link', { name: 'Регистрация' }))
    expect(screen.getByRole('heading', { name: 'Регистрация' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Уже есть аккаунт? Войти' }))
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
  })

  it.each(['/login', '/signup', '/missing'])('shows a home link for guests on %s', (path) => {
    renderPage(path)
    expect(screen.getByRole('link', { name: 'Hexlet Chat' }).getAttribute('href')).toBe('/')
    expect(screen.queryByRole('button', { name: 'Выйти' })).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'Hexlet Chat' }))
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
  })

  it('requires every field and rejects mismatched passwords without sending a request', async () => {
    renderPage()
    submit()
    expect(await screen.findAllByText('Обязательное поле')).toHaveLength(3)
    fillForm('ab', 'short', 'different')
    submit()
    expect(await screen.findByText('От 3 до 20 символов')).toBeTruthy()
    expect(screen.getByText('Не менее 6 символов')).toBeTruthy()
    expect(screen.getByText('Пароли должны совпадать')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows a 409 error beside the username and retains the entered values', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 409 }))
    renderPage()
    fillForm('admin')
    submit()
    expect(await screen.findByText('Такой пользователь уже существует')).toBeTruthy()
    expect(screen.getByLabelText(/^Имя пользователя/).value).toBe('admin')
    expect(screen.getByLabelText(/^Пароль/).value).toBe('secret-123')
    expect(authStore.getState().token).toBeNull()
  })

  it('blocks duplicate submissions, preserves a failed form and supports retry', async () => {
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderPage()
    fillForm()
    submit()
    await waitFor(() => expect(screen.getByLabelText(/^Имя пользователя/).disabled).toBe(true))
    expect(screen.getByLabelText(/^Пароль/).disabled).toBe(true)
    expect(screen.getByLabelText(/^Подтвердите пароль/).disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Зарегистрироваться' }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await act(async () => pending.reject(new TypeError('Failed to fetch')))
    expect(await screen.findByText('Не удалось зарегистрироваться. Попробуйте ещё раз.')).toBeTruthy()
    expect(await screen.findByText('Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.')).toBeTruthy()
    expect(screen.getByLabelText(/^Пароль/).value).toBe('secret-123')
    fetchMock.mockResolvedValue(new Response(null, { status: 409 }))
    submit()
    expect(await screen.findByText('Такой пользователь уже существует')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('registers, stores only the session and opens the default channel', async () => {
    fetchMock.mockImplementation((path) => Promise.resolve(Response.json(
      path.endsWith('/signup') ? { token: 'new-token', username: 'new-user' }
        : path.endsWith('/channels') ? channels : [],
    )))
    renderPage()
    fillForm(' new-user ')
    submit()
    expect(await screen.findByRole('heading', { name: '# general' })).toBeTruthy()
    expect(fetchMock.mock.calls[0][1].body).toBe(JSON.stringify({ username: 'new-user', password: 'secret-123' }))
    expect(JSON.parse(localStorage.getItem('hexlet-chat-auth')).state)
      .toEqual({ token: 'new-token', username: 'new-user' })
    expect(screen.getByRole('button', { name: 'Выйти' })).toBeTruthy()
  })

  it('logs out from a non-chat page, clears storage and cache, and protects the home route', () => {
    authStore.getState().setSession({ token: 'old-token', username: 'old-user' })
    chatStore.getState().setCurrentChannelId('private-channel')
    chatStore.getState().openChannelModal('create')
    client.setQueryData(['chat', 'old-token', 'messages'], [{ body: 'Private message' }])
    renderPage('/missing')
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(localStorage.getItem('hexlet-chat-auth')).toBeNull()
    expect(authStore.getState().token).toBeNull()
    expect(client.getQueryCache().getAll()).toHaveLength(0)
    expect(chatStore.getState()).toMatchObject({ currentChannelId: null, modal: null })
    fireEvent.click(screen.getByRole('link', { name: 'Hexlet Chat' }))
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
  })

  it.each(['resolve', 'reject'])('ignores a signup response arriving after logout: %s', async (outcome) => {
    authStore.getState().setSession({ token: 'old-token', username: 'old-user' })
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderPage()
    fillForm()
    submit()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))
    await act(async () => {
      if (outcome === 'resolve') pending.resolve(Response.json({ token: 'late-token', username: 'new-user' }))
      else pending.reject(new TypeError('Failed to fetch'))
    })
    expect(screen.queryByText('Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(authStore.getState().token).toBeNull()
    expect(localStorage.getItem('hexlet-chat-auth')).toBeNull()
  })
})
