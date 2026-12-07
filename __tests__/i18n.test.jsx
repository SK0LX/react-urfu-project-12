// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { I18nextProvider } from 'react-i18next'
import { EventEmitter } from 'node:events'
import init from '../src/init.jsx'
import createI18n from '../src/shared/lib/i18n/create-i18n.js'
import ChannelList from '../src/features/chat/components/channel-list.jsx'
import { createSignupValidation } from '../src/features/auth/model/signup-validation.js'
import { createChannelNameValidator } from '../src/features/chat/model/channel-name-validation.js'

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(),
  })))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Russian i18n configuration', () => {
  it('uses ru despite the browser language, document language and a saved language preference', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US')
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US', 'en'])
    document.documentElement.lang = 'en'
    localStorage.setItem('i18nextLng', 'en')
    const app = await init(new EventEmitter())
    const i18n = app.props.i18n
    expect(i18n.language).toBe('ru')
    expect(i18n.resolvedLanguage).toBe('ru')
    expect(i18n.options.fallbackLng).toContain('ru')
    expect(i18n.t('auth.login')).toBe('Войти')
    render(app)
    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }))
    expect(await screen.findAllByText('Обязательное поле')).toHaveLength(2)
    expect(screen.getByLabelText('Переключить видимость ввода')).toBeTruthy()
  })

  it.each([
    [0, '0 сообщений'], [1, '1 сообщение'], [2, '2 сообщения'],
    [5, '5 сообщений'], [11, '11 сообщений'], [21, '21 сообщение'],
    [22, '22 сообщения'], [25, '25 сообщений'], [101, '101 сообщение'],
  ])('selects the Russian plural for %i messages', async (count, expected) => {
    const i18n = await createI18n()
    expect(i18n.t('messages.count', { count })).toBe(expected)
  })

  it('interpolates the whole confirmation sentence including the channel name', async () => {
    const i18n = await createI18n()
    expect(i18n.t('channels.removeConfirmation', { name: 'team chat' }))
      .toBe('Удалить канал «team chat» и все его сообщения?')
  })

  it('creates isolated instances in init and supplies the instance through its provider', async () => {
    const socket = new EventEmitter()
    socket.connected = true
    const first = await init(socket)
    expect(first.type).toBe(I18nextProvider)
    first.props.i18n.addResource('ru', 'translation', 'common.appName', 'Тестовый чат')
    const second = await init(socket)
    expect(first.props.i18n).not.toBe(second.props.i18n)
    expect(second.props.i18n.t('common.appName')).toBe('Hexlet Chat')

    render(first)
    expect(await screen.findByRole('heading', { name: 'Войти' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Тестовый чат' })).toBeTruthy()
    expect(document.title).toBe('Тестовый чат')
    expect(document.documentElement.lang).toBe('ru')
  })

  it('gets validation messages from the supplied translator', async () => {
    const i18n = await createI18n()
    i18n.addResourceBundle('ru', 'translation', {
      validation: { required: 'Required field', nameLength: 'Length {{min}}–{{max}}' },
      channels: { errors: { exists: 'Channel already exists' } },
    }, true, true)
    const t = i18n.t.bind(i18n)
    const signup = createSignupValidation(t)
    expect(signup.username('')).toBe('Required field')
    expect(signup.username('ab')).toBe('Length 3–20')
    expect(createChannelNameValidator(t, [{ id: '1', name: 'general' }])('general'))
      .toBe('Channel already exists')
  })

  it('renders interpolated user data as text and uses translated accessibility labels', async () => {
    const i18n = await createI18n()
    const name = '<img src=x onerror=alert(1)>'
    const { container } = render(
      <I18nextProvider i18n={i18n}>
        <MantineProvider env="test">
          <ChannelList channels={[{ id: '1', name, removable: true }]} onSelect={vi.fn()} onManage={vi.fn()} />
        </MantineProvider>
      </I18nextProvider>,
    )
    expect(screen.getByRole('button', { name: '# ' + name })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Управление каналом', description: '# ' + name })).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })
})
