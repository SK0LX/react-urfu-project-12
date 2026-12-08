import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionIcon, Button, Group, Menu, ScrollArea, Stack, Text, Title } from '@mantine/core'

export default function ChannelList({ channels, currentChannelId, onSelect, onManage }) {
  const { t } = useTranslation()
  const listId = useId()
  return (
    <Stack component="nav" aria-label={t('channels.title')} h="100%" gap="md" miw={0}>
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Title order={2} size="h4">{t('channels.title')}</Title>
        <ActionIcon aria-label={t('channels.addButton')} title={t('channels.create')} variant="subtle" onClick={() => onManage('create')}>
          {t('channels.addButton')}
        </ActionIcon>
      </Group>
      <ScrollArea flex={1} mih={0} scrollbars="y">
        <Stack gap="xs">
          {channels.map((channel) => (
            <Group key={channel.id} gap={4} wrap="nowrap">
              <Button
                flex={1}
                miw={0}
                justify="flex-start"
                leftSection="#"
                aria-label={t('channels.displayName', { name: channel.name })}
                title={t('channels.displayName', { name: channel.name })}
                variant={channel.id === currentChannelId ? 'filled' : 'subtle'}
                aria-current={channel.id === currentChannelId ? 'true' : undefined}
                onClick={() => onSelect(channel.id)}
              >
                <Text component="span" id={`${listId}-${channel.id}`} truncate>{channel.name}</Text>
              </Button>
              {channel.removable && (
                <Menu position="bottom-end" shadow="md" withinPortal>
                  <Menu.Target>
                    <ActionIcon
                      aria-label={t('channels.manage')}
                      aria-describedby={`${listId}-${channel.id}`}
                      title={t('channels.manageDescription', { name: channel.name })}
                      variant="subtle"
                      flex="0 0 auto"
                    >
                      ⋮
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item onClick={() => onManage('rename', channel.id)}>
                      {t('common.rename')}
                    </Menu.Item>
                    <Menu.Item color="red" onClick={() => onManage('remove', channel.id)}>
                      {t('common.remove')}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              )}
            </Group>
          ))}
          {channels.length === 0 && <Text c="dimmed" size="sm">{t('channels.empty')}</Text>}
        </Stack>
      </ScrollArea>
    </Stack>
  )
}
