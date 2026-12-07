import { useEffect } from 'react'
import useChatStore from '../../../shared/store/use-chat-store.js'
import ChannelNameModal from './channel-name-modal.jsx'
import RemoveChannelModal from './remove-channel-modal.jsx'

export default function ChannelModals({ channels }) {
  const modal = useChatStore((state) => state.modal)
  const closeModal = useChatStore((state) => state.closeChannelModal)
  const channel = channels.find(({ id }) => id === modal?.channelId)
  const missingTarget = modal && modal.type !== 'create' && !channel?.removable

  useEffect(() => {
    if (missingTarget) closeModal(modal)
  }, [missingTarget, closeModal, modal])

  useEffect(() => () => closeModal(), [closeModal])

  function handleClose() {
    closeModal(modal)
  }

  if (!modal || missingTarget) return null

  if (modal.type === 'remove') {
    return <RemoveChannelModal channel={channel} onClose={handleClose} />
  }

  return (
    <ChannelNameModal
      key={`${modal.type}:${modal.channelId ?? 'new'}`}
      action={modal.type}
      channel={channel}
      channels={channels}
      onClose={handleClose}
    />
  )
}
