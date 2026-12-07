import { notifications } from '@mantine/notifications'

export default function createNotifier(t, store) {
  const disconnectedSources = new Set()

  function show(key, options) {
    return notifications.show({
      message: t(key),
      closeButtonProps: { 'aria-label': t('notifications.close') },
      ...options,
    }, store)
  }

  function dismiss(id) {
    notifications.hide(id, store)
  }

  return {
    success: (key) => show(key, { color: 'green', role: 'status', autoClose: 4000 }),
    error: (key, id = 'request-error') => {
      if (disconnectedSources.size === 0) {
        show(key, { id, title: t('notifications.errorTitle'), color: 'red', role: 'alert', autoClose: 7000 })
      }
    },
    dismiss,
    setConnection: (source, connected) => {
      const wasDisconnected = disconnectedSources.size > 0
      if (connected) disconnectedSources.delete(source)
      else disconnectedSources.add(source)

      if (!wasDisconnected && disconnectedSources.size > 0) {
        dismiss('request-error')
        dismiss('chat-load-error')
        show('notifications.connectionLost', {
          id: 'connection-error', color: 'red', role: 'alert', autoClose: false, priority: 1,
        })
      } else if (disconnectedSources.size === 0) {
        dismiss('connection-error')
      }
    },
  }
}
