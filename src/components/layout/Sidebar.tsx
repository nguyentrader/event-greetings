import {
  NavLink,
  Link,
} from 'react-router-dom'

import {
  LayoutDashboard,
  CalendarDays,
  Palette,
  Library,
  Settings,
  LogOut,
  Sparkles,
} from 'lucide-react'

import type { Admin } from '../../api/auth'

interface SidebarProps {
  onNavigate?: () => void
  admin: Admin
  onLogout: () => void
}

const navigation = [
  {
    label: 'Overview',
    path: '/admin',
    icon: LayoutDashboard,
  },
  {
    label: 'Events',
    path: '/admin/events',
    icon: CalendarDays,
  },
  {
    label: 'Designer',
    path: '/admin/designer',
    icon: Palette,
  },
  {
    label: 'Templates',
    path: '/admin/templates',
    icon: Library,
  },
  {
    label: 'Settings',
    path: '/admin/settings',
    icon: Settings,
  },
]

export default function Sidebar({
  onNavigate,
  admin,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <Link to="/" className="brand" onClick={onNavigate}>
        <div className="brand-mark">
          <Sparkles size={21} />
        </div>

        <div>
          <strong>Event Greetings</strong>
          <span>MANAGEMENT PLATFORM</span>
        </div>
      </Link>

      <div className="sidebar-section-label">
        WORKSPACE
      </div>

      <nav className="sidebar-nav">
        {navigation.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{item.label}</span>

              {item.path === '/admin' && (
                <span className="nav-indicator" />
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-plan">
          <div className="plan-icon">
            <Sparkles size={17} />
          </div>

          <strong>Event Greetings</strong>
          <p>Your centralized event workspace.</p>
        </div>

        <div className="profile">
          <div className="avatar">A</div>

          <div className="profile-info">
            <strong>{admin.username}</strong>
            <span>Platform Owner</span>
          </div>

          <button
            type="button"
            className="profile-logout-button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  )
}