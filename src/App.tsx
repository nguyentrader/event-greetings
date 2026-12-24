import React, { useState } from 'react'
import {
  Routes,
  Route,
  NavLink,
  Link,
  useLocation,
  useParams,
} from 'react-router-dom'

import {
  LayoutDashboard,
  CalendarDays,
  Palette,
  Library,
  Settings,
  LogOut,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  Globe,
  Clock3,
  CheckCircle2,
  Sparkles,
  Menu,
  X,
  ChevronRight,
  Heart,
  Gift,
  Moon,
  Sun,
  Cake,
  Star,
  ArrowLeft,
} from 'lucide-react'

import './App.css'

/* =====================================================
   EVENT CATEGORIES
===================================================== */

const occasions = [
  {
    id: 'new-year',
    name: 'New Year',
    subtitle: 'Tết Dương lịch',
    label: 'NEW BEGINNINGS',
    description: 'Welcome new possibilities and share your finest wishes.',
    symbol: '✺',
    color: 'newyear-card',
    date: 'January 1',
    icon: Sun,
    greeting:
      'May the New Year bring you happiness, good health, and new opportunities.',
  },
  {
    id: 'lunar-new-year',
    name: 'Lunar New Year',
    subtitle: 'Tết Âm lịch',
    label: 'TRADITION & PROSPERITY',
    description: 'Celebrate the new lunar year with warmth and prosperity.',
    symbol: '春',
    color: 'lunar-card',
    date: 'Lunar calendar',
    icon: Sparkles,
    greeting:
      'Wishing you and your family a prosperous, peaceful, and joyful Lunar New Year.',
  },
  {
    id: 'valentine',
    name: "Valentine's Day",
    subtitle: 'Ngày lễ tình nhân',
    label: 'LOVE & CONNECTION',
    description: 'Celebrate love, affection, and meaningful connections.',
    symbol: '♡',
    color: 'valentine-card',
    date: 'February 14',
    icon: Heart,
    greeting:
      'May your day be filled with love, affection, and beautiful moments.',
  },
  {
    id: 'birthday',
    name: 'Birthday',
    subtitle: 'Sinh nhật',
    label: 'SPECIAL MOMENT',
    description: 'Make every birthday memorable with a thoughtful greeting.',
    symbol: '✧',
    color: 'birthday-card',
    date: 'Personal celebration',
    icon: Cake,
    greeting:
      'May your special day be filled with happiness, laughter, and wonderful memories.',
  },
  {
    id: 'mid-autumn',
    name: 'Mid-Autumn Festival',
    subtitle: 'Tết Trung thu',
    label: 'FAMILY & TOGETHERNESS',
    description: 'Share the joy of reunion under the full moon.',
    symbol: '☾',
    color: 'midautumn-card',
    date: 'Lunar calendar',
    icon: Moon,
    greeting:
      'Wishing you a joyful Mid-Autumn Festival filled with warmth, reunion, and happiness.',
  },
  {
    id: 'christmas',
    name: 'Christmas',
    subtitle: 'Giáng sinh',
    label: 'SEASON OF JOY',
    description: 'Share the warmth, peace, and joy of the Christmas season.',
    symbol: '✦',
    color: 'christmas-card',
    date: 'December 25',
    icon: Star,
    greeting:
      'May this Christmas bring peace, happiness, and warmth to you and your loved ones.',
  },
  {
    id: 'custom',
    name: 'Custom Occasion',
    subtitle: 'Sự kiện tùy chỉnh',
    label: 'YOUR OWN OCCASION',
    description: 'Create a special greeting for any meaningful occasion.',
    symbol: '✧',
    color: 'custom-card',
    date: 'Admin configured',
    icon: Gift,
    greeting:
      'A special occasion deserves a thoughtful message. Please check back for the published greeting.',
  },
]

/* =====================================================
   ADMIN NAVIGATION
===================================================== */

const navigation = [
  { label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { label: 'Events', path: '/admin/events', icon: CalendarDays },
  { label: 'Designer', path: '/admin/designer', icon: Palette },
  { label: 'Templates', path: '/admin/templates', icon: Library },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
]

/* =====================================================
   ADMIN LAYOUT
===================================================== */

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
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

      <div className="sidebar-section-label">WORKSPACE</div>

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
            <strong>Administrator</strong>
            <span>Platform Owner</span>
          </div>

          <LogOut size={17} className="profile-logout" />
        </div>
      </div>
    </aside>
  )
}

function AdminLayout({ children }: { children: React.ReactNode }) {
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
        <Sidebar onNavigate={() => setMenuOpen(false)} />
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
            <button className="icon-button" aria-label="Search">
              <Search size={19} />
            </button>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>

            <div className="topbar-avatar">A</div>
          </div>
        </header>

        <div className="page-content">{children}</div>
      </main>
    </div>
  )
}

/* =====================================================
   ADMIN SHARED COMPONENTS
===================================================== */

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {action}
    </div>
  )
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string
  value: string
  description: string
  icon: React.ElementType
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span>{title}</span>

        <div className="stat-icon">
          <Icon size={19} />
        </div>
      </div>

      <div className="stat-value">{value}</div>
      <div className="stat-description">{description}</div>
    </div>
  )
}

/* =====================================================
   ADMIN DASHBOARD
===================================================== */

const sampleEvents = [
  {
    name: 'Christmas Celebration',
    category: 'Christmas',
    date: 'December 25, 2026',
    status: 'Published',
    color: 'christmas',
    symbol: '✦',
  },
  {
    name: 'New Year Celebration',
    category: 'New Year',
    date: 'January 01, 2027',
    status: 'Draft',
    color: 'newyear',
    symbol: '✧',
  },
  {
    name: "Valentine's Day",
    category: 'Valentine',
    date: 'February 14, 2027',
    status: 'Draft',
    color: 'valentine',
    symbol: '♡',
  },
]

function Dashboard() {
  return (
    <>
      <PageHeading
        eyebrow="OVERVIEW"
        title="Dashboard"
        description="Welcome to your Event Greetings workspace."
        action={
          <NavLink to="/admin/events" className="primary-button">
            <Plus size={18} /> Manage events
          </NavLink>
        }
      />

      <section className="stats-grid">
        <StatCard
          title="Occasion Categories"
          value="07"
          description="Available greeting categories"
          icon={CalendarDays}
        />

        <StatCard
          title="Standard Occasions"
          value="06"
          description="Reusable event pages"
          icon={Globe}
        />

        <StatCard
          title="Custom Occasion"
          value="01"
          description="Configurable special occasion"
          icon={Gift}
        />

        <StatCard
          title="Templates"
          value="04"
          description="Available design templates"
          icon={Palette}
        />
      </section>

      <section className="dashboard-grid">
        <div className="panel events-panel">
          <div className="panel-header">
            <div>
              <h2>Sample Events</h2>
              <p>Example content for the administration dashboard.</p>
            </div>

            <NavLink to="/admin/events" className="text-link">
              View all <ArrowUpRight size={15} />
            </NavLink>
          </div>

          <div className="event-list">
            {sampleEvents.map((event) => (
              <div className="event-row" key={event.name}>
                <div className={`event-symbol ${event.color}`}>
                  {event.symbol}
                </div>

                <div className="event-info">
                  <strong>{event.name}</strong>
                  <span>
                    {event.category} · {event.date}
                  </span>
                </div>

                <span
                  className={`status ${
                    event.status === 'Published' ? 'published' : 'draft'
                  }`}
                >
                  {event.status === 'Published' ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <Clock3 size={13} />
                  )}
                  {event.status}
                </span>

                <ChevronRight size={17} className="event-chevron" />
              </div>
            ))}
          </div>
        </div>

        <div className="panel quick-panel">
          <div className="panel-header">
            <div>
              <h2>Quick Actions</h2>
              <p>Get started with your workspace.</p>
            </div>
          </div>

          <NavLink to="/admin/events" className="quick-action">
            <div className="quick-icon blue">
              <Plus size={19} />
            </div>

            <div>
              <strong>Manage occasions</strong>
              <span>Configure your event pages</span>
            </div>

            <ChevronRight size={17} />
          </NavLink>

          <NavLink to="/admin/templates" className="quick-action">
            <div className="quick-icon purple">
              <Library size={19} />
            </div>

            <div>
              <strong>Explore templates</strong>
              <span>Browse reusable designs</span>
            </div>

            <ChevronRight size={17} />
          </NavLink>

          <NavLink to="/admin/designer" className="quick-action">
            <div className="quick-icon orange">
              <Palette size={19} />
            </div>

            <div>
              <strong>Open designer</strong>
              <span>Customize an event website</span>
            </div>

            <ChevronRight size={17} />
          </NavLink>
        </div>
      </section>

      <div className="dashboard-footer">
        <span>EVENT GREETINGS PLATFORM</span>
        <span>Centralized event management</span>
      </div>
    </>
  )
}

/* =====================================================
   ADMIN EVENTS
===================================================== */

function EventsPage() {
  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Events"
        description="Manage the seven occasion categories available on your platform."
        action={
          <button
            className="primary-button"
            onClick={() => {
              window.alert(
                'The event configuration feature will be implemented in the next phase.',
              )
            }}
          >
            <Plus size={18} /> New event
          </button>
        }
      />

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Occasion Categories</h2>
            <p>Each category has its own public greeting page.</p>
          </div>

          <span className="event-count">07 CATEGORIES</span>
        </div>

        <div className="event-list">
          {occasions.map((occasion) => (
            <div className="event-row" key={occasion.id}>
              <div className={`event-symbol ${occasion.id}`}>
                {occasion.symbol}
              </div>

              <div className="event-info">
                <strong>{occasion.name}</strong>
                <span>
                  {occasion.subtitle} · {occasion.date}
                </span>
              </div>

              <Link to={`/${occasion.id}`} className="text-link">
                Preview <ArrowUpRight size={15} />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/* =====================================================
   ADMIN PLACEHOLDER PAGES
===================================================== */

function PlaceholderPage({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title={title}
        description={description}
      />

      <div className="panel placeholder-panel">
        <div className="placeholder-icon">
          <Sparkles size={27} />
        </div>

        <h2>Coming soon</h2>

        <p>
          This section will be implemented in the next development phase.
        </p>
      </div>
    </>
  )
}

function AdminPage() {
  const location = useLocation()

  const currentPage = navigation.find((item) =>
    item.path === '/admin'
      ? location.pathname === '/admin'
      : location.pathname.startsWith(item.path),
  )

  let content: React.ReactNode

  switch (location.pathname) {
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
      content = (
        <PlaceholderPage
          title="Templates"
          description="Explore reusable designs for every occasion."
        />
      )
      break

    default:
      content = (
        <PlaceholderPage
          title={currentPage?.label ?? 'Settings'}
          description="Manage your platform preferences."
        />
      )
  }

  return <AdminLayout>{content}</AdminLayout>
}

/* =====================================================
   PUBLIC HOME PAGE
===================================================== */

function HomePage() {
  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  return (
    <div className="public-home">
      <header className="public-header">
        <Link to="/" className="brand public-brand">
          <div className="brand-mark">
            <Sparkles size={21} />
          </div>

          <strong>Event Greetings</strong>
        </Link>

        <nav>
          <button onClick={() => scrollToSection('discover')}>
            Discover
          </button>

          <button onClick={() => scrollToSection('about')}>
            About
          </button>
        </nav>

        <NavLink to="/admin" className="public-login">
          Administration <ArrowUpRight size={16} />
        </NavLink>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-label">
            <Sparkles size={15} />
            A PLATFORM FOR EVERY OCCASION
          </div>

          <h1>
            Every occasion deserves
            <span> a beautiful greeting.</span>
          </h1>

          <p>
            Discover meaningful greetings and thoughtfully designed
            experiences for every special moment.
          </p>

          <button
            className="primary-button hero-button"
            onClick={() => scrollToSection('discover')}
          >
            Explore occasions <ArrowUpRight size={17} />
          </button>
        </div>

        <div className="hero-decoration">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />

          <div className="hero-center">
            <Sparkles size={48} />
          </div>

          <div className="floating-note note-one">✦</div>
          <div className="floating-note note-two">♡</div>
          <div className="floating-note note-three">✧</div>
        </div>
      </section>

      <section className="discover-section" id="discover">
        <div className="section-heading">
          <div>
            <div className="eyebrow">CELEBRATE EVERY MOMENT</div>
            <h2>Occasions worth celebrating.</h2>
          </div>

          <p>
            One platform. Countless ways to share your best wishes.
          </p>
        </div>

        <div className="occasion-grid">
          {occasions.map((occasion) => (
            <Link
              to={`/${occasion.id}`}
              className={`occasion-card ${occasion.color}`}
              key={occasion.id}
            >
              <div className="occasion-art">{occasion.symbol}</div>

              <div>
                <span>{occasion.label}</span>
                <h3>{occasion.name}</h3>
                <p>{occasion.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="public-footer" id="about">
        <strong>Event Greetings</strong>
        <span>Extending the finest wishes to all.</span>
      </footer>
    </div>
  )
}

/* =====================================================
   PUBLIC OCCASION PAGE
===================================================== */

function OccasionPage() {
  const { slug } = useParams()

  const occasion = occasions.find((item) => item.id === slug)

  if (!occasion) {
    return (
      <div className="occasion-page">
        <div className="occasion-page-content">
          <h1>Page not found</h1>
          <p>The occasion you are looking for does not exist.</p>
          <Link to="/" className="primary-button">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
      </div>
    )
  }

  const Icon = occasion.icon

  return (
    <div className={`occasion-page ${occasion.color}`}>
      <header className="occasion-page-header">
        <Link to="/" className="occasion-back-link">
          <ArrowLeft size={17} />
          <span>Event Greetings</span>
        </Link>

        <NavLink to="/admin" className="public-login">
          Administration <ArrowUpRight size={16} />
        </NavLink>
      </header>

      <main className="occasion-page-content">
        <div className="occasion-page-symbol">
          <Icon size={34} />
        </div>

        <div className="eyebrow">{occasion.label}</div>

        <h1>{occasion.name}</h1>

        <p className="occasion-page-subtitle">{occasion.subtitle}</p>

        <div className="occasion-page-divider" />

        <p className="occasion-page-message">{occasion.greeting}</p>

        <p className="occasion-page-description">
          {occasion.description}
        </p>

        {occasion.id === 'birthday' && (
          <p className="occasion-page-note">
            This is a reusable birthday greeting page. The administrator
            can update the recipient, message, and design for each
            celebration.
          </p>
        )}

        {occasion.id === 'custom' && (
          <p className="occasion-page-note">
            This page is reserved for a special occasion configured by
            the administrator.
          </p>
        )}

        <Link to="/" className="occasion-home-link">
          <ArrowLeft size={15} />
          Return to all occasions
        </Link>
      </main>

      <footer className="occasion-page-footer">
        <strong>Event Greetings</strong>
        <span>Extending the finest wishes to all.</span>
      </footer>
    </div>
  )
}

/* =====================================================
   APPLICATION ROUTES
===================================================== */

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route path="/admin/*" element={<AdminPage />} />

      {occasions.map((occasion) => (
        <Route
          key={occasion.id}
          path={`/${occasion.id}`}
          element={<OccasionPage />}
        />
      ))}

      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}