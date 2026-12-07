// @vitest-environment jsdom
import { StrictMode } from 'react'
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
import { channelsQueryOptions, messagesQueryOptions } from '../src/shared/queries/chat-queries.js'

describe('chat page', () => {
  let services
  let authStore
  let chatStore
  let i18n
  let client
  let fetchMock
  let socket
  const channels = [
    { id: '1', name: 'general', removable: false },
    { id: '2', name: 'random', removable: false },
  ]
  const messages = [
    { id: '3', channelId: '1', username: 'admin', body: 'General only' },
    { id: '4', channelId: '2', username: 'admin', body: 'Random only' },
  ]

  beforeEach(async () => {
    localStorage.clear()
    services = await createAppServices()
    i18n = services.i18n
    authStore = services.authStore
    chatStore = services.chatStore
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })))
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
    socket = new EventEmitter()
    socket.connected = true
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    authStore.getState().setSession({ token: 'test-session', username: 'admin' })
    chatStore.getState().setCurrentChannelId(null)
    client = services.queryClient
    client.setDefaultOptions({ queries: { gcTime: Infinity, retryDelay: 0 } })
  })

  afterEach(() => {
    cleanup()
    client.clear()
    authStore.getState().clearSession()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function renderChat(strict = false) {
    const app = (
      <I18nextProvider i18n={i18n}>
        <MantineProvider env="test">
          <AppServicesProvider services={services}>
            <QueryClientProvider client={client}>
              <SocketContext.Provider value={socket}>
                <MemoryRouter initialEntries={['/']}>
                  <App />
                </MemoryRouter>
              </SocketContext.Provider>
            </QueryClientProvider>
          </AppServicesProvider>
        </MantineProvider>
      </I18nextProvider>
    )
    return render(strict ? <StrictMode>{app}</StrictMode> : app)
  }

  it('switches channels through Zustand and displays only their cached messages', () => {
    client.setQueryData(channelsQueryOptions('test-session').queryKey, channels)
    client.setQueryData(messagesQueryOptions('test-session').queryKey, messages)
    renderChat()

    expect(screen.getByRole('heading', { name: '# general' })).toBeTruthy()
    expect(screen.getByText('General only')).toBeTruthy()
    expect(screen.getByText('1 сообщение')).toBeTruthy()
    expect(screen.queryByText('Random only')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '# random' }))

    expect(chatStore.getState().currentChannelId).toBe('2')
    expect(screen.getByRole('heading', { name: '# random' })).toBeTruthy()
    expect(screen.getByText('Random only')).toBeTruthy()
    expect(screen.queryByText('General only')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('clears a rejected session and redirects to login', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 401 })))
    renderChat()

    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(authStore.getState().token).toBeNull()
    expect(screen.queryByText('Не удалось получить данные чата. Попробуйте загрузить их ещё раз.')).toBeNull()
    expect(JSON.parse(localStorage.getItem('hexlet-chat-auth')).state.token).toBeNull()
  })

  it('shows a loading failure and loads the chat after retry', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    renderChat()

    expect(await screen.findByRole('heading', { name: 'Не удалось загрузить чат' })).toBeTruthy()
    expect(await screen.findAllByText('Не удалось получить данные чата. Попробуйте загрузить их ещё раз.')).toHaveLength(1)

    fetchMock.mockImplementation((path) => Promise.resolve(
      Response.json(path.endsWith('/channels') ? channels : messages),
    ))
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '# general' })).toBeTruthy()
    })
    expect(screen.getByText('General only')).toBeTruthy()
  })
  function seedChat() {
    client.setQueryData(channelsQueryOptions('test-session').queryKey, channels)
    client.setQueryData(messagesQueryOptions('test-session').queryKey, messages)
  }

  it('does not send an empty or whitespace-only message', async () => {
    seedChat()
    renderChat()
    const input = screen.getByRole('textbox', { name: 'Новое сообщение' })

    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.submit(input.closest('form'))

    expect(await screen.findByText('Введите сообщение')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('waits for confirmation, prevents repeated sends and clears the draft only on success', async () => {
    seedChat()
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderChat()
    const input = screen.getByRole('textbox', { name: 'Новое сообщение' })

    fireEvent.change(input, { target: { value: 'Delayed message' } })
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(input.disabled).toBe(true)
    })
    expect(input.value).toBe('Delayed message')
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const created = { id: '5', channelId: '1', username: 'admin', body: 'Delayed message' }
    await act(async () => pending.resolve(Response.json(created)))
    await waitFor(() => expect(input.value).toBe(''))
    expect(screen.getAllByText('Delayed message')).toHaveLength(1)

    act(() => { socket.emit('newMessage', created) })
    await waitFor(() => expect(screen.getAllByText('Delayed message')).toHaveLength(1))
  })

  it('preserves a failed draft and allows an explicit retry without automatic POST retries', async () => {
    seedChat()
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    renderChat()
    const input = screen.getByRole('textbox', { name: 'Новое сообщение' })

    fireEvent.change(input, { target: { value: 'Keep my message' } })
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))

    expect(await screen.findByText('Не удалось подтвердить отправку. Текст сохранён — попробуйте ещё раз.')).toBeTruthy()
    expect(input.value).toBe('Keep my message')
    expect(await screen.findByText('Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fetchMock.mockResolvedValue(Response.json({
      id: '6', channelId: '1', username: 'admin', body: 'Keep my message',
    }))
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))

    await waitFor(() => expect(input.value).toBe(''))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Keep my message')).toBeTruthy()
  })

  it('receives live messages and displays them only in their channel', async () => {
    seedChat()
    renderChat()

    act(() => {
      socket.emit('newMessage', { id: '7', channelId: '1', username: 'guest', body: 'Live general' })
      socket.emit('newMessage', { id: '8', channelId: '2', username: 'guest', body: 'Live random' })
    })

    expect(await screen.findByText('Live general')).toBeTruthy()
    expect(screen.queryByText('Live random')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '# random' }))

    expect(screen.getByText('Live random')).toBeTruthy()
    expect(screen.queryByText('Live general')).toBeNull()
  })

  it('retains the chat and the draft when a background refresh fails', async () => {
    seedChat()
    renderChat()
    const input = screen.getByRole('textbox', { name: 'Новое сообщение' })
    fireEvent.change(input, { target: { value: 'Draft stays here' } })
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await act(async () => {
      await client.invalidateQueries({ queryKey: ['chat', 'test-session'] })
    })

    expect(screen.getByText('General only')).toBeTruthy()
    expect(input.value).toBe('Draft stays here')
    expect(await screen.findByText('Не удалось обновить чат. Показаны ранее загруженные сообщения.')).toBeTruthy()
    expect(await screen.findByText('Не удалось получить данные чата. Попробуйте загрузить их ещё раз.')).toBeTruthy()
  })

  it('ignores a message response received after logout', async () => {
    seedChat()
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderChat()
    fireEvent.change(screen.getByRole('textbox', { name: 'Новое сообщение' }), { target: { value: 'Late message' } })
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))
    await act(async () => pending.resolve(Response.json({ id: 'late', channelId: '1', body: 'Late message', username: 'admin' })))
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(client.getQueryCache().getAll()).toHaveLength(0)
    expect(chatStore.getState().currentChannelId).toBeNull()
    expect(socket.listenerCount('newMessage')).toBe(0)
  })

  it('does not mistake the initial socket handshake for an outage and deduplicates repeated failures', async () => {
    seedChat()
    socket.connected = false
    fetchMock.mockImplementation((path) => Promise.resolve(Response.json(path.endsWith('/channels') ? channels : messages)))
    renderChat(true)
    const outage = 'Ошибка соединения'
    expect(screen.queryByText(outage)).toBeNull()
    act(() => {
      socket.emit('connect_error', new Error('offline'))
      socket.emit('connect_error', new Error('offline'))
      socket.emit('disconnect')
    })
    expect(await screen.findAllByText(outage)).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть уведомление' }))
    await waitFor(() => expect(screen.queryByText(outage)).toBeNull())
    act(() => socket.emit('connect_error', new Error('still offline')))
    expect(screen.queryByText(outage)).toBeNull()
    act(() => socket.emit('connect'))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    act(() => socket.emit('disconnect'))
    expect(await screen.findAllByText(outage)).toHaveLength(1)
    act(() => socket.emit('connect'))
    await waitFor(() => expect(screen.queryByText(outage)).toBeNull())
  })

  it('shows offline notifications on login too and removes them when the browser is online', async () => {
    seedChat()
    renderChat()
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))
    const outage = 'Ошибка соединения'
    fireEvent(window, new Event('offline'))
    fireEvent(window, new Event('offline'))
    expect(await screen.findAllByText(outage)).toHaveLength(1)
    fireEvent(window, new Event('online'))
    await waitFor(() => expect(screen.queryByText(outage)).toBeNull())
  })

  it('reports both failed initial requests only once in StrictMode and clears the toast after recovery', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    renderChat(true)
    const failure = 'Не удалось получить данные чата. Попробуйте загрузить их ещё раз.'
    expect(await screen.findAllByText(failure)).toHaveLength(1)
    await waitFor(() => expect(client.isFetching()).toBe(0))
    expect(screen.getAllByText(failure)).toHaveLength(1)
    fetchMock.mockImplementation((path) => Promise.resolve(Response.json(path.endsWith('/channels') ? channels : messages)))
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(await screen.findByRole('heading', { name: '# general' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByText(failure)).toBeNull())
  })

  it('notifies immediately when the app opens in an offline browser', async () => {
    seedChat()
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    renderChat(true)
    expect(await screen.findAllByText('Ошибка соединения')).toHaveLength(1)
    expect(screen.getByText('General only')).toBeTruthy()
    fireEvent(window, new Event('online'))
    await waitFor(() => expect(screen.queryByText('Ошибка соединения')).toBeNull())
  })

  it('filters both loaded messages and messages arriving from other clients', async () => {
    seedChat()
    client.setQueryData(messagesQueryOptions('test-session').queryKey, [
      { id: 'dirty', channelId: '1', username: 'admin', body: 'Fuck, ХУЙ!' },
    ])
    renderChat()
    expect(screen.getByText('****, ***!')).toBeTruthy()
    expect(screen.queryByText('Fuck, ХУЙ!')).toBeNull()
    act(() => socket.emit('newMessage', { id: 'remote-dirty', channelId: '1', username: 'guest', body: 'Shit? блядь.' }))
    expect(await screen.findByText('****? *****.')).toBeTruthy()
    expect(screen.queryByText('Shit? блядь.')).toBeNull()
  })

})
