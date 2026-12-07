// @vitest-environment jsdom
import { I18nextProvider } from 'react-i18next'
import createAppServices from '../src/shared/lib/app/create-app-services.js'
import AppServicesProvider from '../src/shared/ui/app-services-provider.jsx'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App.jsx'
import SocketContext from '../src/shared/lib/socket/socket-context.js'
import { channelsQueryOptions, messagesQueryOptions } from '../src/shared/queries/chat-queries.js'
import theme from '../src/shared/theme.js'

describe('channel management interface', () => {
  let services
  let authStore
  let chatStore
  let i18n
  let client
  let socket
  let fetchMock
  const token = 'channel-test-session'
  const general = { id: '1', name: 'general', removable: false }
  const random = { id: '2', name: 'random', removable: false }
  const project = { id: '3', name: 'project', removable: true }
  const channelsKey = channelsQueryOptions(token).queryKey
  const messagesKey = messagesQueryOptions(token).queryKey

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
    Element.prototype.scrollIntoView = vi.fn()
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    socket = new EventEmitter()
    socket.connected = true
    authStore.getState().setSession({ token, username: 'admin' })
    chatStore.getState().setCurrentChannelId('1')
    chatStore.getState().closeChannelModal()
    client = services.queryClient
    client.setDefaultOptions({ queries: { gcTime: Infinity, retryDelay: 0 } })
    client.setQueryData(channelsKey, [general, random, project])
    client.setQueryData(messagesKey, [
      { id: '4', channelId: '1', username: 'admin', body: 'General message' },
      { id: '5', channelId: '3', username: 'guest', body: 'Project message' },
    ])
  })

  afterEach(() => {
    cleanup()
    client.clear()
    authStore.getState().clearSession()
    chatStore.getState().closeChannelModal()
    vi.unstubAllGlobals()
  })

  function renderChat() {
    render(
      <I18nextProvider i18n={i18n}>
        <MantineProvider env="test" theme={theme}>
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
      </I18nextProvider>,
    )
  }

  async function openNameModal() {
    fireEvent.click(screen.getByRole('button', { name: '+' }))
    return screen.findByRole('textbox', { name: 'Имя канала' })
  }

  async function openManagement(action) {
    fireEvent.click(screen.getByRole('button', { name: 'Управление каналом', description: '# project' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: action }))
  }

  it('creates a trimmed channel name, closes the form and selects it for the creator', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: '6', name: 'new team', removable: true }))
    renderChat()
    const input = await openNameModal()

    await waitFor(() => expect(document.activeElement).toBe(input))
    fireEvent.change(input, { target: { value: '  new team  ' } })
    fireEvent.submit(input.closest('form'))

    expect(await screen.findByRole('heading', { name: '# new team' })).toBeTruthy()
    expect(chatStore.getState().currentChannelId).toBe('6')
    expect(chatStore.getState().modal).toBeNull()
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: 'new team' })
    expect(screen.queryByText('General message')).toBeNull()
    expect(await screen.findByText('Канал создан')).toBeTruthy()
    act(() => socket.emit('newChannel', { id: '6', name: 'new team', removable: true }))
    expect(screen.getAllByText('Канал создан')).toHaveLength(1)
  })

  it.each([
    ['ab', 'От 3 до 20 символов'],
    ['x'.repeat(21), 'От 3 до 20 символов'],
    [' GENERAL ', 'Такой канал уже существует'],
  ])('validates a proposed channel name before sending: %j', async (value, error) => {
    renderChat()
    const input = await openNameModal()

    fireEvent.change(input, { target: { value } })
    fireEvent.submit(input.closest('form'))

    expect(await screen.findByText(error)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.queryByText('Канал создан')).toBeNull()
  })

  it('shows management menus only for removable channels', () => {
    renderChat()

    expect(screen.queryByRole('button', { name: 'Управление каналом', description: '# general' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Управление каналом', description: '# random' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Управление каналом', description: '# project' })).toBeTruthy()
  })

  it('renames the selected channel through the menu without changing the selection', async () => {
    fetchMock.mockResolvedValue(Response.json({ ...project, name: 'updated' }))
    chatStore.getState().setCurrentChannelId('3')
    renderChat()

    await openManagement('Переименовать')
    const input = await screen.findByRole('textbox', { name: 'Имя канала' })
    expect(input.value).toBe('project')
    fireEvent.change(input, { target: { value: 'updated' } })
    fireEvent.submit(input.closest('form'))

    expect(await screen.findByRole('heading', { name: '# updated' })).toBeTruthy()
    expect(chatStore.getState().currentChannelId).toBe('3')
    expect(screen.getByText('Project message')).toBeTruthy()
    expect(await screen.findByText('Канал переименован')).toBeTruthy()
  })

  it('does not delete a channel when the confirmation is cancelled', async () => {
    renderChat()
    await openManagement('Удалить')

    expect(await screen.findByRole('dialog', { name: 'Удалить канал' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetchMock).not.toHaveBeenCalled()
    expect(client.getQueryData(channelsKey)).toContainEqual(project)
  })

  it('confirms deletion, removes its messages and returns to general', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: '3' }))
    chatStore.getState().setCurrentChannelId('3')
    renderChat()
    await openManagement('Удалить')

    const confirm = await screen.findByRole('button', { name: 'Удалить', exact: true })
    fireEvent.submit(confirm.closest('form'))

    expect(await screen.findByRole('heading', { name: '# general' })).toBeTruthy()
    expect(chatStore.getState().currentChannelId).toBe('1')
    expect(client.getQueryData(channelsKey)).not.toContainEqual(project)
    expect(client.getQueryData(messagesKey).some(({ channelId }) => channelId === '3')).toBe(false)
    expect(screen.getByText('General message')).toBeTruthy()
    expect(await screen.findByText('Канал удалён')).toBeTruthy()
  })

  it('blocks the modal during a request and preserves the name after a network error', async () => {
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderChat()
    const input = await openNameModal()
    fireEvent.change(input, { target: { value: 'retry channel' } })
    fireEvent.submit(input.closest('form'))

    await waitFor(() => expect(input.disabled).toBe(true))
    expect(screen.getByRole('button', { name: 'Отмена' }).disabled).toBe(true)
    expect(screen.queryByText('Канал создан')).toBeNull()
    expect(screen.getByRole('button', { name: 'Закрыть' }).disabled).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByRole('dialog')).toBeTruthy()

    await act(async () => pending.reject(new TypeError('Failed to fetch')))

    expect(await screen.findByText('Не удалось сохранить канал. Попробуйте ещё раз.')).toBeTruthy()
    expect(await screen.findByText('Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.')).toBeTruthy()
    expect(screen.queryByText('Канал создан')).toBeNull()
    expect(input.value).toBe('retry channel')
    expect(input.disabled).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('returns another user to general when the selected channel is removed remotely', async () => {
    chatStore.getState().setCurrentChannelId('3')
    renderChat()
    await openManagement('Переименовать')
    expect(await screen.findByRole('textbox', { name: 'Имя канала' })).toBeTruthy()

    act(() => { socket.emit('removeChannel', { id: '3' }) })

    expect(await screen.findByRole('heading', { name: '# general' })).toBeTruthy()
    expect(chatStore.getState().currentChannelId).toBe('1')
    expect(chatStore.getState().modal).toBeNull()
    expect(client.getQueryData(messagesKey).some(({ channelId }) => channelId === '3')).toBe(false)
  })

  it('shows channels created by others without moving the current user into them', async () => {
    renderChat()
    const remote = { id: '7', name: 'remote team', removable: true }

    act(() => { socket.emit('newChannel', remote) })

    expect(await screen.findByRole('button', { name: '# remote team' })).toBeTruthy()
    expect(screen.queryByText('Канал создан')).toBeNull()
    expect(chatStore.getState().currentChannelId).toBe('1')
    expect(screen.getByRole('heading', { name: '# general' })).toBeTruthy()
  })
  it('does not close a newer modal when an earlier deletion response arrives late', async () => {
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderChat()
    await openManagement('Удалить')
    const confirm = await screen.findByRole('button', { name: 'Удалить', exact: true })
    fireEvent.submit(confirm.closest('form'))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    act(() => { socket.emit('removeChannel', { id: '3' }) })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const newInput = await openNameModal()
    fireEvent.change(newInput, { target: { value: 'next channel' } })

    await act(async () => pending.resolve(Response.json({ id: '3' })))

    expect(screen.getByRole('textbox', { name: 'Имя канала' }).value).toBe('next channel')
    expect(chatStore.getState().modal.type).toBe('create')
  })

  it('keeps a duplicate-name error beside the field without a success or network toast', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 409 }))
    renderChat()
    const input = await openNameModal()
    fireEvent.change(input, { target: { value: 'server duplicate' } })
    fireEvent.submit(input.closest('form'))
    expect(await screen.findByText('Такой канал уже существует')).toBeTruthy()
    expect(screen.queryByText('Канал создан')).toBeNull()
    expect(screen.queryByText('Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.')).toBeNull()
  })

  it.each(['resolve', 'reject'])('does not notify about a late channel response after logout: %s', async (outcome) => {
    const pending = Promise.withResolvers()
    fetchMock.mockReturnValue(pending.promise)
    renderChat()
    const input = await openNameModal()
    fireEvent.change(input, { target: { value: 'late channel' } })
    fireEvent.submit(input.closest('form'))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))
    await act(async () => {
      if (outcome === 'resolve') pending.resolve(Response.json({ id: 'late', name: 'late channel', removable: true }))
      else pending.reject(new TypeError('Failed to fetch'))
    })
    expect(screen.getByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(screen.queryByText('Канал создан')).toBeNull()
    expect(screen.queryByText('Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.')).toBeNull()
    expect(client.getQueryCache().getAll()).toHaveLength(0)
    expect(chatStore.getState().currentChannelId).toBeNull()
  })

  it('creates a masked channel and prevents a duplicate masked name', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 'masked', name: '**** team', removable: true }))
    renderChat()
    let input = await openNameModal()
    fireEvent.change(input, { target: { value: 'Fuck team' } })
    fireEvent.submit(input.closest('form'))
    expect(await screen.findByRole('heading', { name: '# **** team' })).toBeTruthy()
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: '**** team' })
    expect(screen.queryByRole('button', { name: '# Fuck team' })).toBeNull()
    input = await openNameModal()
    fireEvent.change(input, { target: { value: 'Shit team' } })
    fireEvent.submit(input.closest('form'))
    expect(await screen.findByText('Такой канал уже существует')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not send a rename request when the filtered name stays the same', async () => {
    client.setQueryData(channelsKey, [general, random, { ...project, name: '****' }])
    renderChat()
    fireEvent.click(screen.getByRole('button', { name: 'Управление каналом', description: '# ****', exact: true }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Переименовать' }))
    const input = await screen.findByRole('textbox', { name: 'Имя канала' })
    fireEvent.change(input, { target: { value: 'Fuck' } })
    fireEvent.submit(input.closest('form'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetchMock).not.toHaveBeenCalled()
  })

})
