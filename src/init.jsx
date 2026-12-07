import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { I18nextProvider } from 'react-i18next'
import { BrowserRouter } from 'react-router-dom'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import App from './App.jsx'
import theme from './shared/theme.js'
import SocketContext from './shared/lib/socket/socket-context.js'
import createAppServices from './shared/lib/app/create-app-services.js'
import AppServicesProvider from './shared/ui/app-services-provider.jsx'

export default async function init(socket) {
  const services = await createAppServices()

  return (
    <I18nextProvider i18n={services.i18n}>
      <MantineProvider theme={theme}>
        <AppServicesProvider services={services}>
          <QueryClientProvider client={services.queryClient}>
            <SocketContext.Provider value={socket}>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </SocketContext.Provider>
          </QueryClientProvider>
        </AppServicesProvider>
      </MantineProvider>
    </I18nextProvider>
  )
}
