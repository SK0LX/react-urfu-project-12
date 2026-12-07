import { afterEach, describe, expect, it, vi } from 'vitest'
import createQueryClient from '../src/shared/queries/create-query-client.js'
import { reportError } from '../src/shared/lib/monitoring/monitoring.js'

vi.mock('../src/shared/lib/monitoring/monitoring.js', () => ({ reportError: vi.fn() }))
afterEach(() => vi.clearAllMocks())

describe('query monitoring callbacks', () => {
  it('reports a shared failed query once without passing its key or user data', async () => {
    const client = createQueryClient()
    const error = new Error('Invalid collection response')
    const options = { queryKey: ['chat', 'private-token', 'channels'], queryFn: () => Promise.reject(error), retry: false }
    await Promise.allSettled([client.fetchQuery(options), client.fetchQuery(options)])
    expect(reportError).toHaveBeenCalledExactlyOnceWith(error, { source: 'query' })
    client.clear()
  })

  it('reports a failed mutation without its message, author or token', async () => {
    const client = createQueryClient()
    const error = new Error('Invalid message response')
    const mutation = client.getMutationCache().build(client, { mutationFn: () => Promise.reject(error), retry: false })
    await expect(mutation.execute({ token: 'private', body: 'private message' })).rejects.toBe(error)
    expect(reportError).toHaveBeenCalledExactlyOnceWith(error, { source: 'mutation' })
    client.clear()
  })
})
