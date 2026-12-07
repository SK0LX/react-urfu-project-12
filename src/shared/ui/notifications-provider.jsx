import { useEffect } from 'react'
import { Notifications } from '@mantine/notifications'
import useAppServices from '../lib/app/use-app-services.js'

export default function NotificationsProvider({ children }) {
  const { notifier, notificationsStore } = useAppServices()

  useEffect(() => {
    const onOffline = () => notifier.setConnection('browser', false)
    const onOnline = () => notifier.setConnection('browser', true)
    notifier.setConnection('browser', navigator.onLine !== false)
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
      notifier.setConnection('browser', true)
    }
  }, [notifier])

  return (
    <>
      <Notifications store={notificationsStore} position="top-right" limit={3} zIndex={1100} />
      {children}
    </>
  )
}
