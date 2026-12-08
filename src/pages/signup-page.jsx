import { useTranslation } from 'react-i18next'
import { Alert, Anchor, Button, PasswordInput, Stack, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { Link, useNavigate } from 'react-router-dom'
import { createSignupValidation } from '../features/auth/model/signup-validation.js'
import authApi from '../shared/api/auth-api.js'
import { HttpError } from '../shared/api/http-client.js'
import useAppServices from '../shared/lib/app/use-app-services.js'
import useNotifier from '../shared/lib/notifications/use-notifier.js'
import { reportError } from '../shared/lib/monitoring/monitoring.js'
import PageLayout from '../shared/ui/page-layout.jsx'

export default function SignupPage() {
  const { t } = useTranslation()
  const { authStore, session: sessionService } = useAppServices()
  const notifier = useNotifier()
  const navigate = useNavigate()
  const form = useForm({
    initialValues: { username: '', password: '', confirmPassword: '' },
    validate: createSignupValidation(t),
  })

  async function handleSubmit({ username, password }) {
    const sessionVersion = authStore.getState().sessionVersion

    try {
      const session = await authApi.signup({ username: username.trim(), password })
      if (sessionService.start(session, sessionVersion)) {
        navigate('/', { replace: true })
      }
    } catch (error) {
      if (!sessionService.canStart(sessionVersion)) return
      reportError(error, { source: 'signup' })
      if (error instanceof HttpError && error.status === 409) {
        form.setFieldError('username', t('auth.errors.usernameTaken'))
      } else {
        form.setFieldError('submit', t('auth.errors.signupFailed'))
        notifier.error('notifications.requestFailed')
      }
    }
  }

  return (
    <PageLayout>
      <Stack gap="lg">
        <Title order={1}>{t('auth.signup')}</Title>
        <form noValidate onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">
            <TextInput
              label={t('auth.username')}
              name="username"
              autoComplete="username"
              autoFocus
              required
              disabled={form.submitting}
              {...form.getInputProps('username')}
            />
            <PasswordInput
              withAsterisk={false}
              label={t('auth.password')}
              visibilityToggleButtonProps={{ 'aria-label': t('auth.togglePasswordVisibility') }}
              name="password"
              autoComplete="new-password"
              required
              disabled={form.submitting}
              {...form.getInputProps('password')}
            />
            <PasswordInput
              withAsterisk={false}
              label={t('auth.confirmPassword')}
              visibilityToggleButtonProps={{ 'aria-label': t('auth.togglePasswordVisibility') }}
              name="confirmPassword"
              autoComplete="new-password"
              required
              disabled={form.submitting}
              {...form.getInputProps('confirmPassword')}
            />
            {form.errors.submit && <Alert color="red" role="alert">{form.errors.submit}</Alert>}
            <Button type="submit" fullWidth loading={form.submitting}>
              {t('auth.register')}
            </Button>
          </Stack>
        </form>
        <Anchor component={Link} to="/login">
          {t('auth.backToLogin')}
        </Anchor>
      </Stack>
    </PageLayout>
  )
}
