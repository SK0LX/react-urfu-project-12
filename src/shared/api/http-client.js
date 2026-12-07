export class HttpError extends Error {
  constructor(status) {
    super(`HTTP request failed with status ${status}`)
    this.name = 'HttpError'
    this.status = status
  }
}

export async function requestJson(path, { method = 'GET', token, body, signal } = {}) {
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  })

  if (!response.ok) {
    throw new HttpError(response.status)
  }

  return response.json()
}
