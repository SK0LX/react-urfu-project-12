import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { HttpError } from '../../../shared/api/http-client.js'
import useChannelMutation from '../model/use-channel-mutation.js'

export default function RemoveChannelModal({ channel, onClose }) {
  const { t } = useTranslation()
  const mutation = useChannelMutation('remove')
  const [error, setError] = useState(null)

  function handleClose() {
    if (!mutation.isPending) onClose()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)

    try {
      await mutation.mutateAsync({ channel })
      onClose()
    } catch (requestError) {
      if (!(requestError instanceof HttpError && requestError.status === 401)) {
        setError(t('channels.errors.removeFailed'))
      }
    }
  }

  return (
    <Modal
      opened
      onClose={handleClose}
      title={t('channels.remove')}
      centered
      closeOnEscape={!mutation.isPending}
      closeOnClickOutside={!mutation.isPending}
      closeButtonProps={{ disabled: mutation.isPending, 'aria-label': t('common.close') }}
    >
      <form onSubmit={handleSubmit}>
        <Stack>
          <Text>{t('channels.removeConfirmation', { name: channel.name })}</Text>
          {error && <Alert color="red" role="alert">{error}</Alert>}
          <Group justify="flex-end">
            <Button type="button" variant="default" disabled={mutation.isPending} onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" color="red" data-autofocus loading={mutation.isPending}>
              {t('common.remove')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
