export default function createSessionService({ authStore, chatStore, queryClient }) {
  let active = true

  function canStart(expectedVersion) {
    return active && authStore.getState().sessionVersion === expectedVersion
  }

  function expire(token) {
    if (!active) return
    if (authStore.getState().token === token) {
      authStore.getState().clearSession()
      chatStore.getState().resetChat()
    }
    queryClient.removeQueries({ queryKey: ['chat', token] })
  }

  return {
    activate: () => { active = true },
    deactivate: () => { active = false },
    canStart,
    isCurrent: (token, version) => canStart(version) && authStore.getState().token === token,
    start: (session, expectedVersion) => {
      if (!canStart(expectedVersion)) return false
      queryClient.clear()
      chatStore.getState().resetChat()
      authStore.getState().setSession(session)
      return true
    },
    expire,
    logout: () => {
      if (!active) return
      expire(authStore.getState().token)
      authStore.persist.clearStorage()
      queryClient.clear()
    },
  }
}
