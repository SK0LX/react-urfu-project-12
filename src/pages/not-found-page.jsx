import { useTranslation } from 'react-i18next'
import { Anchor, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router-dom'
import PageLayout from '../shared/ui/page-layout.jsx'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <PageLayout>
      <Stack gap="sm">
        <Text fw={700} c="dimmed">{t('notFound.code')}</Text>
        <Title order={1}>{t('notFound.title')}</Title>
        <Text c="dimmed">
          {t('notFound.description')}
        </Text>
        <Anchor component={Link} to="/">
          {t('notFound.home')}
        </Anchor>
      </Stack>
    </PageLayout>
  )
}
