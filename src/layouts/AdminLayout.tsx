import React, { useState } from 'react'

import {
  ChevronRight,
  Search,
  Bell,
  Menu,
  X,
} from 'lucide-react'

import type { Admin } from '../api/auth'

import Sidebar from '../components/layout/Sidebar'

interface AdminLayoutProps {
  children: React.ReactNode
  admin: Admin
  onLogout: () => void
}

export default function AdminLayout({
  children,
  admin,
  onLogout,
}: AdminLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="admin-layout">
      {menuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className={`sidebar-wrapper ${menuOpen ? 'open' : ''}`}>
        <Sidebar
          onNavigate={() => setMenuOpen(false)}
          admin={admin}
          onLogout={onLogout}
        />
      </div>

      <main className="admin-main">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <div className="breadcrumb">
            Workspace <ChevronRight size={15} />
            <span>Administration</span>
          </div>

          <div className="topbar-actions">
            <button
              className="icon-button"
              aria-label="Search"
            >
              <Search size={19} />
            </button>

            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span className="notification-dot" />
            </button>

            <div className="topbar-avatar">A</div>
          </div>
        </header>

        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  )
}