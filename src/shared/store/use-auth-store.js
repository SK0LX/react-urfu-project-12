import { useStore } from 'zustand'
import useAppServices from '../lib/app/use-app-services.js'

export default function useAuthStore(selector) {
  const { authStore } = useAppServices()
  return useStore(authStore, selector)
}
