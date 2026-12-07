import { useTranslation } from 'react-i18next'
import { Alert, Button, Group, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { HttpError } from '../../../shared/api/http-client.js'
import useSendMessage from '../model/use-send-message.js'

export default function MessageForm({ channelId, disabled }) {
  const { t } = useTranslation()
  const sendMessage = useSendMessage(channelId)
  const form = useForm({
    initialValues: { body: '' },
    validate: {
      body: (value) => value.trim().length > 0 ? null : t('messages.errors.required'),
    },
  })

  async function handleSubmit({ body }) {
    try {
      await sendMessage.mutateAsync(body.trim())
      form.reset()
    } catch (error) {
      if (!(error instanceof HttpError && error.status === 401)) {
        form.setFieldError(
          'submit',
          t('messages.errors.sendFailed'),
        )
      }
    }
  }

  return (
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <Stack gap="xs">
        <Group wrap="wrap" align="flex-end">
          <TextInput
            flex={1}
            miw={100}
            aria-label={t('messages.input')}
            placeholder={t('messages.placeholder')}
            name="body"
            disabled={disabled || sendMessage.isPending}
            key={form.key('body')}
            {...form.getInputProps('body')}
          />
          <Button
            type="submit"
            loading={sendMessage.isPending}
            disabled={disabled || form.values.body.trim().length === 0}
          >
            {t('common.send')}
          </Button>
        </Group>
        {form.errors.submit && <Alert color="red" role="alert">{form.errors.submit}</Alert>}
      </Stack>
    </form>
  )
}
