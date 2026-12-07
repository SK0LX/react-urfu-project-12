import { useContext } from 'react'
import AppServicesContext from './app-services-context.js'

export default function useAppServices() {
  const services = useContext(AppServicesContext)
  if (!services) throw new Error('AppServicesProvider is required')
  return services
}
