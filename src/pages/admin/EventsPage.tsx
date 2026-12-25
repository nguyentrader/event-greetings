import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react'

import {
  getOccasions,
  type OccasionRecord,
} from '../../api/admin'

import { occasions } from '../../constants/occasions'
import PageHeading from '../../components/common/PageHeading'
import { handleApiError } from '../../utils/apiError'

export default function EventsPage() {
  const [events, setEvents] = useState<OccasionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadEvents() {
    setLoading(true)
    setError('')

    try {
      const data = await getOccasions()
      setEvents(data)
    } catch (err) {
      const message = handleApiError(
        err,
        'Unable to load occasions.',
      )

      if (message) setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadEvents()
  }, [])

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Events"
        description="Manage the seven occasion categories available on your platform."
        action={
          <div className="event-count">
            {String(events.length).padStart(2, '0')} CATEGORIES
          </div>
        }
      />

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Occasion Categories</h2>
            <p>
              Data retrieved directly from your Cloudflare database.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => void loadEvents()}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {error && (
          <div className="placeholder-panel" role="alert">
            <h2>Unable to load occasions</h2>
            <p>{error}</p>

            <button
              type="button"
              className="primary-button"
              onClick={() => void loadEvents()}
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="placeholder-panel">
            <div className="placeholder-icon">
              <Clock3 size={25} />
            </div>

            <h2>Loading occasions...</h2>
            <p>Retrieving information from your database.</p>
          </div>
        ) : !error && events.length === 0 ? (
          <div className="placeholder-panel">
            <div className="placeholder-icon">
              <CalendarDays size={25} />
            </div>

            <h2>No occasions found</h2>
            <p>Your occasion categories will appear here.</p>
          </div>
        ) : !error ? (
          <div className="event-list">
            {events.map((occasion) => {
              const published =
                occasion.publication_status === 'published'

              return (
                <div className="event-row" key={occasion.id}>
                  <div className={`event-symbol ${occasion.slug}`}>
                    {occasions.find(
                      (item) => item.id === occasion.slug,
                    )?.symbol ?? '✧'}
                  </div>

                  <div className="event-info">
                    <strong>{occasion.name}</strong>

                    <span>
                      {occasion.name_vi || occasion.slug}
                      {' · '}
                      {occasion.recipient_name
                        ? `For ${occasion.recipient_name}`
                        : 'No recipient configured'}
                    </span>
                  </div>

                  <span
                    className={`status ${
                      published ? 'published' : 'draft'
                    }`}
                  >
                    {published ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <Clock3 size={13} />
                    )}

                    {published ? 'Published' : 'Draft'}
                  </span>

                  <Link
                    to={`/admin/events/${occasion.slug}`}
                    className="text-link"
                    title="Edit occasion"
                  >
                    Edit <ChevronRight size={15} />
                  </Link>

                  <Link
                    to={`/${occasion.slug}`}
                    className="text-link"
                    title="Preview public page"
                  >
                    Preview <ArrowUpRight size={15} />
                  </Link>
                </div>
              )
            })}
          </div>
        ) : null}
      </div>
    </>
  )
}