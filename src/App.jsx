import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/home-page.jsx'
import LoginPage from './pages/login-page.jsx'
import SignupPage from './pages/signup-page.jsx'
import NotFoundPage from './pages/not-found-page.jsx'
import AppLayout from './shared/ui/app-layout.jsx'
import NotificationsProvider from './shared/ui/notifications-provider.jsx'
import ProtectedRoute from './shared/ui/protected-route.jsx'

export default function App() {
  return (
    <NotificationsProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
          </Route>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </NotificationsProvider>
  )
}
