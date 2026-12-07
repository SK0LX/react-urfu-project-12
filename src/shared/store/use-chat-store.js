import { useStore } from 'zustand'
import useAppServices from '../lib/app/use-app-services.js'

export default function useChatStore(selector) {
  const { chatStore } = useAppServices()
  return useStore(chatStore, selector)
}
