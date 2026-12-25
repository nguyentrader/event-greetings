import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Clock3,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Save,
  Send,
  EyeOff,
  ArrowUpRight,
  Library,
} from 'lucide-react'

import {
  getOccasions,
  saveOccasion,
  publishOccasion,
  unpublishOccasion,
  type OccasionRecord,
  type OccasionUpdatePayload,
} from '../../api/admin'

import {
  getTemplates,
  type TemplateRecord,
  type TemplateConfiguration,
} from '../../api/templates'

import PageHeading from '../../components/common/PageHeading'
import { formatActivityDate, isLunarOccasion } from '../../utils/format'
import { handleApiError } from '../../utils/apiError'

interface EventFormState {
  recipient_name: string
  audience: string
  title: string
  message: string
  event_date: string
  lunar_year: string
}

const emptyEventForm: EventFormState = {
  recipient_name: '',
  audience: '',
  title: '',
  message: '',
  event_date: '',
  lunar_year: '',
}

export default function EventEditor() {
  const location = useLocation()
  const navigate = useNavigate()

  const pathParts = location.pathname.split('/').filter(Boolean)
  const slug = pathParts[pathParts.length - 1]

  const [occasion, setOccasion] = useState<OccasionRecord | null>(null)
  const [templates, setTemplates] = useState<TemplateRecord[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(true)
  const [templateError, setTemplateError] = useState('')
  const [selectedTemplateId, setSelectedTemplateId] = useState('')

  const [form, setForm] = useState<EventFormState>(emptyEventForm)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [unpublishing, setUnpublishing] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadOccasion() {
      setLoading(true)
      setError('')

      try {
        const records = await getOccasions()
        const record = records.find((item) => item.slug === slug)

        if (!record) {
          if (active) {
            setError('The requested occasion could not be found.')
          }
          return
        }

        if (!active) return

        setOccasion(record)

        setForm({
          recipient_name: record.recipient_name ?? '',
          audience: record.audience ?? '',
          title: record.title ?? '',
          message: record.message ?? '',
          event_date: record.event_date ?? '',
          lunar_year: record.lunar_year
            ? String(record.lunar_year)
            : '',
        })

        setSelectedTemplateId(record.template_id ?? '')
      } catch (err) {
        if (!active) return

        const message = handleApiError(
          err,
          'Unable to load occasion details.',
        )

        if (message) setError(message)
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadOccasion()

    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    let active = true

    async function loadAvailableTemplates() {
      setTemplatesLoading(true)
      setTemplateError('')

      try {
        const data = await getTemplates()

        if (active) {
          setTemplates(data)
        }
      } catch (err) {
        if (!active) return

        const message = handleApiError(
          err,
          'Unable to load templates.',
        )

        if (message) setTemplateError(message)
      } finally {
        if (active) {
          setTemplatesLoading(false)
        }
      }
    }

    void loadAvailableTemplates()

    return () => {
      active = false
    }
  }, [])

  function updateField(field: keyof EventFormState, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))

    setSuccess('')
  }

  const selectedTemplate =
    templates.find((template) => template.id === selectedTemplateId) ??
    null

  const selectedConfiguration: TemplateConfiguration =
    selectedTemplate?.configuration ?? {}

  function buildPayload(): OccasionUpdatePayload {
    const parsedLunarYear = form.lunar_year.trim()
      ? Number(form.lunar_year)
      : null

    return {
      recipient_name: form.recipient_name.trim() || null,
      audience: form.audience.trim() || null,
      title: form.title.trim(),
      message: form.message.trim(),
      event_date: form.event_date || null,
      lunar_year: parsedLunarYear,
      template_id: selectedTemplateId || null,
    }
  }

  function validateForm(): string | null {
    if (!form.title.trim()) {
      return 'Please enter a title.'
    }

    if (!form.message.trim()) {
      return 'Please enter a greeting message.'
    }

    if (form.lunar_year.trim()) {
      const year = Number(form.lunar_year)

      if (!Number.isInteger(year) || year < 1900 || year > 2200) {
        return 'Please enter a valid lunar year between 1900 and 2200.'
      }
    }

    if (
      selectedTemplateId &&
      !templates.some((template) => template.id === selectedTemplateId)
    ) {
      return 'The selected template is no longer available. Please choose another template.'
    }

    return null
  }

  async function handleSave() {
    if (!slug || !occasion) return

    const validationError = validateForm()

    if (validationError) {
      setError(validationError)
      setSuccess('')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await saveOccasion(slug, buildPayload())

      setSuccess('Draft saved successfully.')

      const records = await getOccasions()
      const updated = records.find((item) => item.slug === slug)

      if (updated) {
        setOccasion(updated)
        setSelectedTemplateId(updated.template_id ?? '')
      }
    } catch (err) {
      const message = handleApiError(err, 'Unable to save this occasion.')
      if (message) setError(message)
    } finally {
      setSaving(false)
    }
  }

  async function handlePublish() {
    if (!slug || !occasion) return

    const validationError = validateForm()

    if (validationError) {
      setError(validationError)
      setSuccess('')
      return
    }

    setPublishing(true)
    setError('')
    setSuccess('')

    try {
      await saveOccasion(slug, buildPayload())
      await publishOccasion(slug)

      const records = await getOccasions()
      const updated = records.find((item) => item.slug === slug)

      if (updated) {
        setOccasion(updated)
        setSelectedTemplateId(updated.template_id ?? '')
      }

      setSuccess('Occasion published successfully.')
    } catch (err) {
      const message = handleApiError(
        err,
        'Unable to publish this occasion.',
      )

      if (message) setError(message)
    } finally {
      setPublishing(false)
    }
  }

  async function handleUnpublish() {
    if (!slug || !occasion) return

    const confirmed = window.confirm(
      'Are you sure you want to unpublish this occasion? It will no longer be publicly available.',
    )

    if (!confirmed) return

    setUnpublishing(true)
    setError('')
    setSuccess('')

    try {
      await unpublishOccasion(slug)

      const records = await getOccasions()
      const updated = records.find((item) => item.slug === slug)

      if (updated) setOccasion(updated)

      setSuccess('Occasion unpublished successfully.')
    } catch (err) {
      const message = handleApiError(
        err,
        'Unable to unpublish this occasion.',
      )

      if (message) setError(message)
    } finally {
      setUnpublishing(false)
    }
  }

  const published = occasion?.publication_status === 'published'

  if (loading) {
    return (
      <>
        <PageHeading
          eyebrow="WORKSPACE / EVENTS"
          title="Event Editor"
          description="Loading occasion details..."
        />

        <div className="panel placeholder-panel">
          <Clock3 size={26} />
          <h2>Loading editor...</h2>
          <p>Retrieving occasion information.</p>
        </div>
      </>
    )
  }

  if (!occasion) {
    return (
      <>
        <PageHeading
          eyebrow="WORKSPACE / EVENTS"
          title="Event Editor"
          description="Edit your occasion content."
        />

        <div className="panel placeholder-panel" role="alert">
          <AlertCircle size={28} />
          <h2>Occasion unavailable</h2>
          <p>{error || 'The requested occasion does not exist.'}</p>

          <button
            type="button"
            className="primary-button"
            onClick={() => navigate('/admin/events')}
          >
            <ArrowLeft size={16} /> Back to events
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE / EVENTS / EDITOR"
        title={occasion.name}
        description="Configure the content and publication settings for this occasion."
        action={
          <Link to="/admin/events" className="secondary-button">
            <ArrowLeft size={16} /> Back to events
          </Link>
        }
      />

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Publication Status</h2>
            <p>Current status of this occasion on the public website.</p>
          </div>

          <span className={`status ${published ? 'published' : 'draft'}`}>
            {published ? (
              <CheckCircle2 size={13} />
            ) : (
              <Clock3 size={13} />
            )}
            {published ? 'Published' : 'Draft'}
          </span>
        </div>

        <div className="editor-status-info">
          <div>
            <span>Occasion</span>
            <strong>{occasion.name}</strong>
          </div>

          <div>
            <span>Slug</span>
            <strong>{occasion.slug}</strong>
          </div>

          <div>
            <span>Last updated</span>
            <strong>{formatActivityDate(occasion.updated_at)}</strong>
          </div>
        </div>
      </div>

      <div className="panel editor-panel">
        <div className="panel-header">
          <div>
            <h2>Greeting Content</h2>
            <p>Write and manage the content shown on your event page.</p>
          </div>
        </div>

        {error && (
          <div className="editor-alert error" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="editor-alert success" role="status">
            <CheckCircle2 size={17} />
            <span>{success}</span>
          </div>
        )}

        <div className="editor-form">
          <div className="editor-field">
            <label htmlFor="recipient_name">Recipient Name</label>
            <input
              id="recipient_name"
              type="text"
              value={form.recipient_name}
              onChange={(event) =>
                updateField('recipient_name', event.target.value)
              }
              placeholder="Enter recipient name"
            />
            <span className="field-description">
              Leave empty if this greeting is intended for everyone.
            </span>
          </div>

          <div className="editor-field">
            <label htmlFor="audience">Audience</label>
            <input
              id="audience"
              type="text"
              value={form.audience}
              onChange={(event) =>
                updateField('audience', event.target.value)
              }
              placeholder="e.g. Everyone, Family, Friends, Customers"
            />
          </div>

          <div className="editor-field">
            <label htmlFor="title">
              Greeting Title <span className="required-mark">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={form.title}
              onChange={(event) =>
                updateField('title', event.target.value)
              }
              placeholder="Enter a greeting title"
              required
            />
          </div>

          <div className="editor-field">
            <label htmlFor="message">
              Greeting Message <span className="required-mark">*</span>
            </label>
            <textarea
              id="message"
              rows={7}
              value={form.message}
              onChange={(event) =>
                updateField('message', event.target.value)
              }
              placeholder="Write your greeting message here..."
              required
            />
            <span className="field-description">
              This message will be displayed on the public occasion page.
            </span>
          </div>

          <div className="editor-field">
            <label htmlFor="event_date">Event Date</label>
            <input
              id="event_date"
              type="date"
              value={form.event_date}
              onChange={(event) =>
                updateField('event_date', event.target.value)
              }
            />
            <span className="field-description">
              Optional. Configure a specific date for this occasion.
            </span>
          </div>

          {isLunarOccasion(occasion.slug) && (
            <div className="editor-field">
              <label htmlFor="lunar_year">Lunar Year</label>
              <input
                id="lunar_year"
                type="number"
                min="1900"
                max="2200"
                value={form.lunar_year}
                onChange={(event) =>
                  updateField('lunar_year', event.target.value)
                }
                placeholder="e.g. 2027"
              />
              <span className="field-description">
                Used to identify the lunar calendar year for this occasion.
              </span>
            </div>
          )}

          <div className="editor-field">
            <label htmlFor="occasion-template">Template</label>

            <select
              id="occasion-template"
              value={selectedTemplateId}
              onChange={(event) => {
                setSelectedTemplateId(event.target.value)
                setSuccess('')
                setError('')
              }}
              disabled={templatesLoading}
            >
              <option value="">No template selected</option>

              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                  {template.category ? ` — ${template.category}` : ''}
                </option>
              ))}
            </select>

            <span className="field-description">
              Select a reusable design for this occasion. You can manage
              your designs in the Templates section.
            </span>

            {templatesLoading && (
              <div className="template-selection-message">
                <Clock3 size={15} />
                Loading available templates...
              </div>
            )}

            {!templatesLoading && templateError && (
              <div className="template-selection-message error">
                <AlertCircle size={15} />
                <span>{templateError}</span>
              </div>
            )}

            {!templatesLoading && !templateError && templates.length === 0 && (
              <div className="template-selection-message">
                <Library size={15} />
                No active templates available. Create one in the Templates
                section.
              </div>
            )}

            {selectedTemplate && (
              <div className="template-selection-preview">
                <div className="template-selection-preview-header">
                  <div>
                    <strong>{selectedTemplate.name}</strong>
                    <span>{selectedTemplate.category || 'General'}</span>
                  </div>

                  <span className="status published">Active</span>
                </div>

                {selectedTemplate.description && (
                  <p>{selectedTemplate.description}</p>
                )}

                <div className="template-selection-colors">
                  {(
                    [
                      ['backgroundColor', 'Background'],
                      ['surfaceColor', 'Surface'],
                      ['textColor', 'Text'],
                      ['accentColor', 'Accent'],
                    ] as const
                  ).map(([field, label]) => {
                    const color = String(
                      selectedConfiguration[field] ?? '',
                    )

                    const validColor = /^#[0-9a-fA-F]{6}$/.test(color)

                    if (!validColor) return null

                    return (
                      <div className="template-selection-color" key={field}>
                        <span
                          className="template-selection-color-swatch"
                          style={{ backgroundColor: color }}
                        />
                        <span>{label}</span>
                      </div>
                    )
                  })}
                </div>

                {selectedTemplate.preview_url && (
                  <img
                    className="template-selection-image"
                    src={selectedTemplate.preview_url}
                    alt={`${selectedTemplate.name} preview`}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        <div className="editor-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => void handleSave()}
            disabled={
              saving || publishing || unpublishing || templatesLoading
            }
          >
            <Save size={17} />
            {saving ? 'Saving...' : 'Save Draft'}
          </button>

          {published && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => void handleUnpublish()}
              disabled={saving || publishing || unpublishing}
            >
              <EyeOff size={17} />
              {unpublishing ? 'Unpublishing...' : 'Unpublish'}
            </button>
          )}

          <button
            type="button"
            className="primary-button"
            onClick={() => void handlePublish()}
            disabled={
              saving || publishing || unpublishing || templatesLoading
            }
          >
            <Send size={17} />
            {publishing
              ? 'Publishing...'
              : published
                ? 'Save & Publish'
                : 'Publish'}
          </button>
        </div>
      </div>

      <div className="panel editor-preview-panel">
        <div className="panel-header">
          <div>
            <h2>Public Page</h2>
            <p>Open the current public page in a new view.</p>
          </div>

          <Link
            to={`/${occasion.slug}`}
            target="_blank"
            rel="noreferrer"
            className="text-link"
          >
            Preview page <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </>
  )
}