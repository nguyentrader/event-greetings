import { useLocation, useNavigate } from 'react-router-dom'

import {
  LayoutDashboard,
  CalendarDays,
  Palette,
  Library,
  Settings,
} from 'lucide-react'

import { logout, type Admin } from '../../api/auth'
import ProtectedRoute from '../../components/ProtectedRoute'
import AdminLayout from '../../layouts/AdminLayout'

import Dashboard from './Dashboard'
import EventsPage from './EventsPage'
import EventEditor from './EventEditor'
import TemplatesPage from './TemplatesPage'
import PlaceholderPage from './PlaceholderPage'

const navigation = [
  { label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { label: 'Events', path: '/admin/events', icon: CalendarDays },
  { label: 'Designer', path: '/admin/designer', icon: Palette },
  { label: 'Templates', path: '/admin/templates', icon: Library },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
]

function AdminContent({
  admin,
  onLogout,
}: {
  admin: Admin
  onLogout: () => void
}) {
  const location = useLocation()

  const currentPage = navigation.find((item) =>
    item.path === '/admin'
      ? location.pathname === '/admin'
      : location.pathname.startsWith(item.path),
  )

  const editorMatch = location.pathname.match(
    /^\/admin\/events\/([^/]+)\/?$/,
  )

  let content: React.ReactNode

  if (editorMatch) {
    content = <EventEditor />
  } else {
    switch (location.pathname.replace(/\/$/, '') || '/admin') {
      case '/admin':
        content = <Dashboard />
        break

      case '/admin/events':
        content = <EventsPage />
        break

      case '/admin/designer':
        content = (
          <PlaceholderPage
            title="Designer"
            description="Create and customize your event experiences."
          />
        )
        break

      case '/admin/templates':
        content = <TemplatesPage />
        break

      case '/admin/settings':
        content = (
          <PlaceholderPage
            title="Settings"
            description="Manage your platform preferences."
          />
        )
        break

      default:
        content = (
          <PlaceholderPage
            title={currentPage?.label ?? 'Administration'}
            description="Manage your platform workspace."
          />
        )
    }
  }

  return (
    <AdminLayout admin={admin} onLogout={onLogout}>
      {content}
    </AdminLayout>
  )
}

export default function ProtectedAdminPage() {
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
      navigate('/admin/login', { replace: true })
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : 'Unable to sign out. Please try again.',
      )
    }
  }

  return (
    <ProtectedRoute>
      {(admin) => (
        <AdminContent
          admin={admin}
          onLogout={handleLogout}
        />
      )}
    </ProtectedRoute>
  )
}