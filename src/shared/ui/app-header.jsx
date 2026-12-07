import { useTranslation } from 'react-i18next'
import { Anchor, Button, Container, Group, Paper, Text } from '@mantine/core'
import { Link, useNavigate } from 'react-router-dom'
import useAppServices from '../lib/app/use-app-services.js'
import useAuthStore from '../store/use-auth-store.js'

export default function AppHeader() {
  const { t } = useTranslation()
  const token = useAuthStore((state) => state.token)
  const username = useAuthStore((state) => state.username)
  const { session } = useAppServices()
  const navigate = useNavigate()

  function handleLogout() {
    session.logout()
    navigate('/login', { replace: true })
  }

  return (
    <Paper component="header" withBorder radius={0} py="sm" flex="0 0 auto">
      <Container size="lg">
        <Group justify="space-between" wrap="nowrap">
          <Anchor component={Link} to="/" fw={700} size="lg">
            {t('common.appName')}
          </Anchor>
          {token && (
            <Group gap="sm" wrap="nowrap" miw={0}>
              <Text size="sm" c="dimmed" truncate maw={160} visibleFrom="sm">{username}</Text>
              <Button variant="outline" onClick={handleLogout}>{t('common.logout')}</Button>
            </Group>
          )}
        </Group>
      </Container>
    </Paper>
  )
}
