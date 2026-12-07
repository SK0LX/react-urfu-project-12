import { useContext, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import SocketContext from '../../../shared/lib/socket/socket-context.js'
import subscribeToChat from '../../../shared/lib/socket/subscribe-to-chat.js'
import useNotifier from '../../../shared/lib/notifications/use-notifier.js'
import useAuthStore from '../../../shared/store/use-auth-store.js'

export default function useChatRealtime() {
  const notifier = useNotifier()
  const socket = useContext(SocketContext)
  const token = useAuthStore((state) => state.token)
  const queryClient = useQueryClient()
  const [isConnected, setConnected] = useState(Boolean(socket?.connected))

  useEffect(() => {
    if (!socket || !token) return

    const unsubscribe = subscribeToChat({
      socket,
      queryClient,
      token,
      onConnectionChange: (connected, { initial = false } = {}) => {
        setConnected(connected)
        if (!initial || connected) notifier.setConnection('socket', connected)
      },
    })
    return () => {
      unsubscribe()
      notifier.setConnection('socket', true)
    }
  }, [socket, token, queryClient, notifier])

  return { isConnected }
}
