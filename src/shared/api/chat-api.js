import cleanProfanity from '../lib/profanity/clean-profanity.js'
import { requestJson } from './http-client.js'

async function getCollection(path, options) {
  const data = await requestJson(path, options)

  if (!Array.isArray(data)) {
    throw new Error(`Invalid collection response from ${path}`)
  }

  return data
}

async function createMessage({ token, body, channelId, username }) {
  const message = await requestJson('/messages', {
    method: 'POST',
    token,
    body: { body: cleanProfanity(body), channelId, username },
    signal: AbortSignal.timeout(15_000),
  })

  if (
    message?.id == null
    || typeof message.body !== 'string'
    || message.channelId == null
    || typeof message.username !== 'string'
  ) {
    throw new Error('Invalid message response')
  }

  return message
}


function validateChannel(channel) {
  if (
    channel?.id == null
    || typeof channel.name !== 'string'
    || typeof channel.removable !== 'boolean'
  ) {
    throw new Error('Invalid channel response')
  }

  return channel
}

async function createChannel({ token, name }) {
  return validateChannel(await requestJson('/channels', {
    method: 'POST',
    token,
    body: { name: cleanProfanity(name) },
    signal: AbortSignal.timeout(15_000),
  }))
}

async function renameChannel({ token, channelId, name }) {
  return validateChannel(await requestJson(`/channels/${encodeURIComponent(channelId)}`, {
    method: 'PATCH',
    token,
    body: { name: cleanProfanity(name) },
    signal: AbortSignal.timeout(15_000),
  }))
}

async function removeChannel({ token, channel }) {
  if (!channel.removable) {
    throw new Error('Default channels cannot be removed')
  }

  const removed = await requestJson(`/channels/${encodeURIComponent(channel.id)}`, {
    method: 'DELETE',
    token,
    signal: AbortSignal.timeout(15_000),
  })

  if (removed?.id !== channel.id) throw new Error('Invalid removed channel response')

  return removed
}

const chatApi = {
  getChannels: ({ token, signal }) => getCollection('/channels', { token, signal }),
  getMessages: ({ token, signal }) => getCollection('/messages', { token, signal }),
  createMessage,
  createChannel,
  renameChannel,
  removeChannel,
}

export default chatApi
