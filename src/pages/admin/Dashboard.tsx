import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'

import {
  Plus,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Gift,
  Sparkles,
  ArrowUpRight,
  ChevronRight,
  Library,
  Palette,
} from 'lucide-react'

import {
  getDashboard,
  type DashboardData,
  type RecentActivity,
} from '../../api/admin'

import PageHeading from '../../components/common/PageHeading'
import StatCard from '../../components/common/StatCard'
import { formatActivityDate } from '../../utils/format'
import { handleApiError } from '../../utils/apiError'

export default function Dashboard() {
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')

      try {
        const data = await getDashboard()

        if (active) {
          setDashboard(data)
        }
      } catch (err) {
        if (!active) return

        const message = handleApiError(
          err,
          'Unable to load dashboard data.',
        )

        if (message) setError(message)
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  async function handleRetry() {
    setLoading(true)
    setError('')

    try {
      const data = await getDashboard()
      setDashboard(data)
    } catch (err) {
      const message = handleApiError(
        err,
        'Unable to load dashboard data.',
      )

      if (message) setError(message)
    } finally {
      setLoading(false)
    }
  }

  const stats = dashboard?.stats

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

      {error && (
        <div className="panel" role="alert">
          <div className="panel-header">
            <div>
              <h2>Unable to load dashboard</h2>
              <p>{error}</p>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() => void handleRetry()}
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <section className="stats-grid">
        <StatCard
          title="Occasion Categories"
          value={
            loading
              ? '—'
              : String(stats?.totalOccasions ?? 0).padStart(2, '0')
          }
          description="Available greeting categories"
          icon={CalendarDays}
        />

        <StatCard
          title="Published Greetings"
          value={
            loading
              ? '—'
              : String(stats?.publishedCount ?? 0).padStart(2, '0')
          }
          description="Publicly available greetings"
          icon={CheckCircle2}
        />

        <StatCard
          title="Draft Greetings"
          value={
            loading
              ? '—'
              : String(stats?.draftCount ?? 0).padStart(2, '0')
          }
          description="Content awaiting publication"
          icon={Clock3}
        />

        <StatCard
          title="Custom Occasions"
          value={
            loading
              ? '—'
              : String(stats?.customCount ?? 0).padStart(2, '0')
          }
          description="Special configurable occasions"
          icon={Gift}
        />
      </section>

      <section className="dashboard-grid">
        <div className="panel events-panel">
          <div className="panel-header">
            <div>
              <h2>Recent Activities</h2>
              <p>Latest updates to your greeting content.</p>
            </div>

            <NavLink to="/admin/events" className="text-link">
              View all <ArrowUpRight size={15} />
            </NavLink>
          </div>

          {loading ? (
            <div className="placeholder-panel">
              <div className="placeholder-icon">
                <Clock3 size={25} />
              </div>

              <h2>Loading activities...</h2>
              <p>Retrieving information from your database.</p>
            </div>
          ) : dashboard?.recentActivities.length ? (
            <div className="event-list">
              {dashboard.recentActivities.map(
                (activity: RecentActivity, index) => (
                  <div
                    className="event-row"
                    key={`${activity.slug}-${index}`}
                  >
                    <div className="event-symbol">
                      <Sparkles size={20} />
                    </div>

                    <div className="event-info">
                      <strong>
                        {activity.title || activity.name}
                      </strong>

                      <span>
                        {activity.name} ·{' '}
                        {formatActivityDate(activity.updated_at)}
                      </span>
                    </div>

                    <span
                      className={`status ${
                        activity.publication_status === 'published'
                          ? 'published'
                          : 'draft'
                      }`}
                    >
                      {activity.publication_status === 'published' ? (
                        <CheckCircle2 size={13} />
                      ) : (
                        <Clock3 size={13} />
                      )}

                      {activity.publication_status === 'published'
                        ? 'Published'
                        : 'Draft'}
                    </span>

                    <ChevronRight
                      size={17}
                      className="event-chevron"
                    />
                  </div>
                ),
              )}
            </div>
          ) : (
            <div className="placeholder-panel">
              <div className="placeholder-icon">
                <CalendarDays size={25} />
              </div>

              <h2>No recent activities</h2>
              <p>Your latest content updates will appear here.</p>
            </div>
          )}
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