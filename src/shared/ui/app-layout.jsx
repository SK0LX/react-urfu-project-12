import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Flex } from '@mantine/core'
import { Outlet } from 'react-router-dom'
import AppHeader from './app-header.jsx'

export default function AppLayout() {
  const { t, i18n } = useTranslation()

  useEffect(() => {
    document.title = t('common.appName')
    document.documentElement.lang = i18n.resolvedLanguage
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('common.description'))
  }, [t, i18n.resolvedLanguage])

  return (
    <Flex direction="column" h="100dvh" mih="100dvh">
      <AppHeader />
      <Box flex={1} mih={0}>
        <Outlet />
      </Box>
    </Flex>
  )
}
