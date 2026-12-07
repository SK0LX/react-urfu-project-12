import { reactErrorHandlers } from './instrument.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { io } from 'socket.io-client'
import init from './init.jsx'

async function start() {
  const socket = io()

  if (import.meta.hot) {
    import.meta.hot.dispose(() => socket.disconnect())
  }

  const app = await init(socket)
  createRoot(document.getElementById('root'), reactErrorHandlers).render(
    <StrictMode>{app}</StrictMode>,
  )
}

start()
