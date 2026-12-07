export async function updateCachedQuery(queryClient, queryKey, update, { isActive = () => true } = {}) {
  const filter = { queryKey, exact: true }
  const state = queryClient.getQueryState(queryKey)
  const needsRefresh = state?.data === undefined || state.fetchStatus === 'fetching'

  if (needsRefresh) {
    await queryClient.cancelQueries(filter)
  }

  if (!isActive()) return

  queryClient.setQueryData(queryKey, update)

  if (needsRefresh) {
    await queryClient.invalidateQueries(filter)
  }
}
