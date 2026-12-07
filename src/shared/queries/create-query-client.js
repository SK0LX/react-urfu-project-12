import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { reportError } from '../lib/monitoring/monitoring.js'

export default function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => reportError(error, { source: 'query' }),
    }),
    mutationCache: new MutationCache({
      onError: (error) => reportError(error, { source: 'mutation' }),
    }),
  })
}
