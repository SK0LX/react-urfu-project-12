import { createStore } from 'zustand/vanilla'

export default function createChatStore() {
  return createStore((set) => ({
    currentChannelId: null,
    modal: null,
    resetChat: () => set({ currentChannelId: null, modal: null }),
    setCurrentChannelId: (currentChannelId) => set({ currentChannelId }),
    openChannelModal: (type, channelId = null) => set({ modal: { type, channelId } }),
    closeChannelModal: (expectedModal) => set((state) => (
      expectedModal && state.modal !== expectedModal ? state : { modal: null }
    )),
  }))
}
