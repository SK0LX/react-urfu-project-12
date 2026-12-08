import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Alert, Anchor, Button, PasswordInput, Stack, TextInput, Title } from '@mantine/core'
import { isNotEmpty, useForm } from '@mantine/form'
import { Link, useNavigate } from 'react-router-dom'
import authApi from '../shared/api/auth-api.js'
import { HttpError } from '../shared/api/http-client.js'
import useAppServices from '../shared/lib/app/use-app-services.js'
import useNotifier from '../shared/lib/notifications/use-notifier.js'
import { reportError } from '../shared/lib/monitoring/monitoring.js'
import PageLayout from '../shared/ui/page-layout.jsx'

export default function LoginPage() {
  const { t } = useTranslation()
  const { authStore, session: sessionService } = useAppServices()
  const notifier = useNotifier()
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const form = useForm({
    mode: 'uncontrolled',
    validate: {
      username: isNotEmpty(t('validation.required')),
      password: isNotEmpty(t('validation.required')),
    },
    initialValues: {
      username: '',
      password: '',
    },
  })

  async function handleSubmit(values) {
    setError(null)
    const sessionVersion = authStore.getState().sessionVersion

    try {
      const session = await authApi.login(values)
      if (sessionService.start(session, sessionVersion)) {
        navigate('/', { replace: true })
      }
    } catch (requestError) {
      if (!sessionService.canStart(sessionVersion)) return
      reportError(requestError, { source: 'login' })
      if (!(requestError instanceof HttpError && requestError.status === 401)) {
        notifier.error('notifications.requestFailed')
      }
      setError(
        requestError instanceof HttpError && requestError.status === 401
          ? t('auth.errors.invalidCredentials')
          : t('auth.errors.loginFailed'),
      )
    }
  }

  return (
    <PageLayout>
      <Stack gap="lg">
        <Title order={1}>{t('auth.login')}</Title>
        <form noValidate onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">
            <TextInput
              label={t('auth.nickname')}
              name="username"
              autoComplete="username"
              autoFocus
              required
              disabled={form.submitting}
              key={form.key('username')}
              {...form.getInputProps('username')}
            />
            <PasswordInput
              withAsterisk={false}
              label={t('auth.password')}
              visibilityToggleButtonProps={{ 'aria-label': t('auth.togglePasswordVisibility') }}
              name="password"
              autoComplete="current-password"
              required
              disabled={form.submitting}
              key={form.key('password')}
              {...form.getInputProps('password')}
            />
            {error && <Alert color="red" role="alert">{error}</Alert>}
            <Button type="submit" fullWidth loading={form.submitting}>
              {t('auth.login')}
            </Button>
          </Stack>
        </form>
        <Anchor component={Link} to="/signup">
          {t('auth.signup')}
        </Anchor>
      </Stack>
    </PageLayout>
  )
}
