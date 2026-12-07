import { Center, Container, Paper } from '@mantine/core'

export default function PageLayout({ children }) {
  return (
    <Center component="main" mih="100%" bg="gray.0">
      <Container size={420} w="100%" py="xl">
        <Paper withBorder radius="md" p="xl">
          {children}
        </Paper>
      </Container>
    </Center>
  )
}
