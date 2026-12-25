import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

import {
  ArrowLeft,
  ArrowUpRight,
} from 'lucide-react'

import {
  getPublicOccasion,
  type PublicOccasion,
} from '../../api/public'

import { occasions } from '../../constants/occasions'

export default function OccasionPage() {
  const location = useLocation()

  const slug = location.pathname
    .split('/')
    .filter(Boolean)
    .pop()

  const occasion = occasions.find((item) => item.id === slug)

  const [publicData, setPublicData] =
    useState<PublicOccasion | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadOccasion() {
      if (!slug) {
        setPublicData(null)
        setError('The requested occasion does not exist.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')
      setPublicData(null)

      try {
        const data = await getPublicOccasion(slug)

        if (active) {
          setPublicData(data)
        }
      } catch (err) {
        if (!active) return

        if (
          err instanceof Error &&
          err.message === 'OCCASION_NOT_FOUND'
        ) {
          setError(
            'This occasion is not currently available. It may not have been published yet.',
          )
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load this occasion.',
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadOccasion()

    return () => {
      active = false
    }
  }, [slug])

  if (!occasion) {
    return (
      <div className="occasion-page">
        <div className="occasion-page-content">
          <h1>Page not found</h1>

          <p>
            The occasion you are looking for does not exist.
          </p>

          <Link to="/" className="primary-button">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
      </div>
    )
  }

  const Icon = occasion.icon

  if (loading) {
    return (
      <div className={`occasion-page ${occasion.color}`}>
        <header className="occasion-page-header">
          <Link to="/" className="occasion-back-link">
            <ArrowLeft size={17} />
            <span>Event Greetings</span>
          </Link>

          <NavLink to="/admin/login" className="public-login">
            Administration <ArrowUpRight size={16} />
          </NavLink>
        </header>

        <main className="occasion-page-content">
          <div className="occasion-page-symbol">
            <Icon size={34} />
          </div>

          <div className="eyebrow">{occasion.label}</div>

          <h1>{occasion.name}</h1>

          <div className="occasion-page-divider" />

          <p className="occasion-page-message">
            Loading greeting...
          </p>
        </main>

        <footer className="occasion-page-footer">
          <strong>Event Greetings</strong>
          <span>Extending the finest wishes to all.</span>
        </footer>
      </div>
    )
  }

  if (!publicData) {
    return (
      <div className={`occasion-page ${occasion.color}`}>
        <header className="occasion-page-header">
          <Link to="/" className="occasion-back-link">
            <ArrowLeft size={17} />
            <span>Event Greetings</span>
          </Link>

          <NavLink to="/admin/login" className="public-login">
            Administration <ArrowUpRight size={16} />
          </NavLink>
        </header>

        <main className="occasion-page-content">
          <div className="occasion-page-symbol">
            <Icon size={34} />
          </div>

          <div className="eyebrow">{occasion.label}</div>

          <h1>Occasion unavailable</h1>

          <p className="occasion-page-subtitle">
            {occasion.name}
          </p>

          <div className="occasion-page-divider" />

          <p className="occasion-page-message">
            This greeting is not available at the moment.
          </p>

          <p className="occasion-page-description">
            {error ||
              'Please check back later for the published greeting.'}
          </p>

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

  const formattedEventDate = publicData.event_date
    ? new Intl.DateTimeFormat('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(
        new Date(`${publicData.event_date}T00:00:00Z`),
      )
    : null

  return (
    <div className={`occasion-page ${occasion.color}`}>
      <header className="occasion-page-header">
        <Link to="/" className="occasion-back-link">
          <ArrowLeft size={17} />
          <span>Event Greetings</span>
        </Link>

        <NavLink to="/admin/login" className="public-login">
          Administration <ArrowUpRight size={16} />
        </NavLink>
      </header>

      <main className="occasion-page-content">
        <div className="occasion-page-symbol">
          <Icon size={34} />
        </div>

        <div className="eyebrow">{occasion.label}</div>

        <h1>{publicData.title}</h1>

        <p className="occasion-page-subtitle">
          {publicData.name_vi || occasion.subtitle}
        </p>

        <div className="occasion-page-divider" />

        {publicData.recipient_name && (
          <p className="occasion-page-subtitle">
            For {publicData.recipient_name}
          </p>
        )}

        {publicData.audience && (
          <p className="occasion-page-subtitle">
            {publicData.audience}
          </p>
        )}

        <p className="occasion-page-message">
          {publicData.message}
        </p>

        {formattedEventDate && (
          <p className="occasion-page-description">
            {formattedEventDate}
          </p>
        )}

        {!formattedEventDate && publicData.lunar_year && (
          <p className="occasion-page-description">
            Lunar Year {publicData.lunar_year}
          </p>
        )}

        {occasion.id === 'birthday' && (
          <p className="occasion-page-note">
            This is a reusable birthday greeting page. The
            administrator can update the recipient, message,
            and design for each celebration.
          </p>
        )}

        {occasion.id === 'custom' && (
          <p className="occasion-page-note">
            This page is reserved for a special occasion
            configured by the administrator.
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