import { useEffect } from 'react'
import AppServicesContext from '../lib/app/app-services-context.js'

export default function AppServicesProvider({ services, children }) {
  useEffect(() => {
    services.session.activate()
    return () => services.session.deactivate()
  }, [services])

  return <AppServicesContext.Provider value={services}>{children}</AppServicesContext.Provider>
}
