import { useTranslation } from 'react-i18next'
import { Alert, Button, Group, Modal, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import cleanProfanity from '../../../shared/lib/profanity/clean-profanity.js'
import { HttpError } from '../../../shared/api/http-client.js'
import { createChannelNameValidator } from '../model/channel-name-validation.js'
import useChannelMutation from '../model/use-channel-mutation.js'

export default function ChannelNameModal({ action, channel, channels, onClose }) {
  const { t } = useTranslation()
  const mutation = useChannelMutation(action)
  const form = useForm({
    initialValues: { name: channel?.name ?? '' },
    validate: { name: createChannelNameValidator(t, channels, channel?.id) },
  })
  const pending = mutation.isPending || form.submitting

  function handleClose() {
    if (!pending) onClose()
  }

  async function handleSubmit({ name }) {
    const normalizedName = name.trim()

    if (action === 'rename' && cleanProfanity(normalizedName) === channel.name) {
      onClose()
      return
    }

    try {
      await mutation.mutateAsync({ name: normalizedName, channel })
      onClose()
    } catch (error) {
      if (error instanceof HttpError && error.status === 401) return

      if (error instanceof HttpError && error.status === 409) {
        form.setFieldError('name', t('channels.errors.exists'))
      } else {
        form.setFieldError('submit', t('channels.errors.saveFailed'))
      }
    }
  }

  return (
    <Modal
      opened
      onClose={handleClose}
      title={t(action === 'create' ? 'channels.create' : 'channels.rename')}
      centered
      closeOnEscape={!pending}
      closeOnClickOutside={!pending}
      closeButtonProps={{ disabled: pending, 'aria-label': t('common.close') }}
    >
      <form noValidate onSubmit={form.onSubmit(handleSubmit)}>
        <Stack>
          <TextInput
            label={t('channels.name')}
            name="name"
            data-autofocus
            autoFocus
            required
            disabled={pending}
            {...form.getInputProps('name')}
          />
          {form.errors.submit && <Alert color="red" role="alert">{form.errors.submit}</Alert>}
          <Group justify="flex-end">
            <Button type="button" variant="default" disabled={pending} onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={pending}>{t('common.send')}</Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
