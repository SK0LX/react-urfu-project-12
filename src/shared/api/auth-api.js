import { requestJson } from './http-client.js'
import apiRoutes from './routes.js'

/**
 * @param {string} path
 * @param {{ username: string, password: string }} credentials
 * @returns {Promise<{ token: string, username: string }>}
 */
async function requestSession(path, { username, password }) {
  const session = await requestJson(path, {
    method: 'POST',
    body: { username, password },
  })

  if (
    typeof session?.token !== 'string'
    || session.token.length === 0
    || typeof session.username !== 'string'
    || session.username.length === 0
  ) {
    throw new Error('Invalid authentication response')
  }

  return { token: session.token, username: session.username }
}

const authApi = {
  login: (credentials) => requestSession(apiRoutes.login(), credentials),
  signup: (credentials) => requestSession(apiRoutes.signup(), credentials),
}

export default authApi
