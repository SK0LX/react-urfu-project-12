import { describe, expect, it } from 'vitest'
import { getChannelMessages, getCurrentChannel } from '../src/features/chat/model/chat-selectors.js'

describe('current channel', () => {
  const channels = [
    { id: '2', name: 'random' },
    { id: '1', name: 'general' },
  ]

  it('keeps the channel selected by the user', () => {
    expect(getCurrentChannel(channels, '2')).toEqual(channels[0])
  })

  it('selects general initially, even when it is not first', () => {
    expect(getCurrentChannel(channels, null)).toEqual(channels[1])
  })

  it('falls back to general if the selected channel is no longer available', () => {
    expect(getCurrentChannel(channels, 'deleted')).toEqual(channels[1])
  })

  it('uses the first available channel when general does not exist', () => {
    expect(getCurrentChannel([channels[0]], null)).toEqual(channels[0])
  })

  it('handles a chat without channels', () => {
    expect(getCurrentChannel([], '1')).toBeNull()
  })
})

describe('channel messages', () => {
  const messages = [
    { id: '1', channelId: 'general', body: 'First' },
    { id: '2', channelId: 'random', body: 'Other channel' },
    { id: '3', channelId: 'general', body: 'Second' },
  ]

  it('shows only messages from the selected channel, preserving their order', () => {
    expect(getChannelMessages(messages, 'general')).toEqual([messages[0], messages[2]])
  })

  it('shows no messages when no channel is selected', () => {
    expect(getChannelMessages(messages, null)).toEqual([])
  })
})
