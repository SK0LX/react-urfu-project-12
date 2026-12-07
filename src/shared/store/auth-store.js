import { createStore } from 'zustand/vanilla'
import { createJSONStorage, persist } from 'zustand/middleware'

export default function createAuthStore(storage = localStorage) {
  return createStore(
    persist(
      (set) => ({
        token: null,
        username: null,
        sessionVersion: 0,
        setSession: ({ token, username }) => set((state) => ({
          token,
          username,
          sessionVersion: state.sessionVersion + 1,
        })),
        clearSession: () => set((state) => ({
          token: null,
          username: null,
          sessionVersion: state.sessionVersion + 1,
        })),
      }),
      {
        name: 'hexlet-chat-auth',
        storage: createJSONStorage(() => storage),
        partialize: ({ token, username }) => ({ token, username }),
      },
    ),
  )
}
