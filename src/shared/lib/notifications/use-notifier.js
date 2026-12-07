import useAppServices from '../app/use-app-services.js'

export default function useNotifier() {
  return useAppServices().notifier
}
