import { useEffect, useState } from 'react'
import {
  Plus,
  AlertCircle,
  CheckCircle2,
  X,
  Save,
  Clock3,
  Library,
  Sparkles,
  Edit2,
  Trash2,
} from 'lucide-react'

import {
  getTemplates,
  saveTemplate,
  deleteTemplate,
  type TemplateRecord,
  type TemplateConfiguration,
  type TemplatePayload,
} from '../../api/templates'

import PageHeading from '../../components/common/PageHeading'
import { handleApiError } from '../../utils/apiError'

const defaultTemplateConfiguration: TemplateConfiguration = {
  backgroundColor: '#fbfaf7',
  surfaceColor: '#ffffff',
  textColor: '#263238',
  accentColor: '#8a9b83',
  headingFont: 'Playfair Display',
  bodyFont: 'Inter',
  layout: 'centered',
  decoration: 'none',
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')

  const [configuration, setConfiguration] =
    useState<TemplateConfiguration>(defaultTemplateConfiguration)

  async function loadTemplates() {
    setLoading(true)
    setError('')

    try {
      const data = await getTemplates()
      setTemplates(data)
    } catch (err) {
      const message = handleApiError(err, 'Unable to load templates.')
      if (message) setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTemplates()
  }, [])

  function resetEditor() {
    setEditingId(null)
    setName('')
    setDescription('')
    setCategory('')
    setPreviewUrl('')
    setConfiguration({ ...defaultTemplateConfiguration })
    setEditorOpen(false)
  }

  function openCreateEditor() {
    setError('')
    setSuccess('')
    setEditingId(null)
    setName('')
    setDescription('')
    setCategory('')
    setPreviewUrl('')
    setConfiguration({ ...defaultTemplateConfiguration })
    setEditorOpen(true)
  }

  function openEditEditor(template: TemplateRecord) {
    setError('')
    setSuccess('')
    setEditingId(template.id)
    setName(template.name)
    setDescription(template.description ?? '')
    setCategory(template.category ?? '')
    setPreviewUrl(template.preview_url ?? '')
    setConfiguration({
      ...defaultTemplateConfiguration,
      ...(template.configuration ?? {}),
    })
    setEditorOpen(true)
  }

  function updateConfiguration(
    field: keyof TemplateConfiguration,
    value: string,
  ) {
    setConfiguration((current) => ({
      ...current,
      [field]: value,
    }))
  }

  async function handleSaveTemplate() {
    if (!name.trim()) {
      setError('Please enter a template name.')
      return
    }

    const colorFields: Array<[keyof TemplateConfiguration, string]> = [
      ['backgroundColor', 'Background'],
      ['surfaceColor', 'Surface'],
      ['textColor', 'Text'],
      ['accentColor', 'Accent'],
    ]

    for (const [field, label] of colorFields) {
      const value = String(configuration[field] ?? '')

      if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
        setError(
          `${label} color must be a valid HEX code, for example #FFFFFF.`,
        )
        return
      }
    }

    if (previewUrl.trim()) {
      try {
        const url = new URL(previewUrl.trim())

        if (url.protocol !== 'https:') {
          setError('Preview URL must use HTTPS.')
          return
        }
      } catch {
        setError('Please enter a valid preview URL.')
        return
      }
    }

    const payload: TemplatePayload = {
      ...(editingId ? { id: editingId } : {}),
      name: name.trim(),
      description: description.trim() || null,
      category: category.trim() || null,
      preview_url: previewUrl.trim() || null,
      configuration,
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await saveTemplate(payload)

      setSuccess(
        editingId
          ? 'Template updated successfully.'
          : 'Template created successfully.',
      )

      resetEditor()
      await loadTemplates()
    } catch (err) {
      const message = handleApiError(err, 'Unable to save template.')
      if (message) setError(message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteTemplate(template: TemplateRecord) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${template.name}"?`,
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteTemplate(template.id)

      setSuccess('Template deactivated successfully.')

      if (editingId === template.id) {
        resetEditor()
      }

      await loadTemplates()
    } catch (err) {
      const message = handleApiError(
        err,
        'Unable to deactivate template.',
      )

      if (message) setError(message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE / DESIGN"
        title="Templates"
        description="Create and manage reusable designs for your occasion pages."
        action={
          <button
            type="button"
            className="primary-button"
            onClick={openCreateEditor}
          >
            <Plus size={17} />
            Create template
          </button>
        }
      />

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

      {editorOpen && (
        <div className="panel template-editor-panel">
          <div className="panel-header">
            <div>
              <h2>
                {editingId ? 'Edit Template' : 'Create Template'}
              </h2>
              <p>
                Configure the appearance of your greeting pages.
              </p>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={resetEditor}
              aria-label="Close editor"
            >
              <X size={19} />
            </button>
          </div>

          <div className="template-form-grid">
            <div className="editor-field">
              <label htmlFor="template-name">Template Name *</label>
              <input
                id="template-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                placeholder="e.g. Elegant Celebration"
              />
            </div>

            <div className="editor-field">
              <label htmlFor="template-category">Category</label>
              <input
                id="template-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                maxLength={50}
                placeholder="e.g. Birthday"
              />
            </div>

            <div className="editor-field template-full-width">
              <label htmlFor="template-description">Description</label>
              <textarea
                id="template-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                placeholder="Describe this design..."
              />
            </div>

            <div className="editor-field template-full-width">
              <label htmlFor="template-preview">Preview Image URL</label>
              <input
                id="template-preview"
                type="url"
                value={previewUrl}
                onChange={(event) => setPreviewUrl(event.target.value)}
                placeholder="https://example.com/preview.jpg"
              />
            </div>
          </div>

          <div className="template-config-section">
            <div className="template-section-heading">
              <h3>Color Palette</h3>
              <p>Choose the colors used by this template.</p>
            </div>

            <div className="template-color-grid">
              {(
                [
                  ['backgroundColor', 'Background'],
                  ['surfaceColor', 'Surface'],
                  ['textColor', 'Text'],
                  ['accentColor', 'Accent'],
                ] as const
              ).map(([field, label]) => {
                const colorValue = String(configuration[field] ?? '')
                const isValidColor = /^#[0-9a-fA-F]{6}$/.test(colorValue)

                return (
                  <div className="template-color-field" key={field}>
                    <label htmlFor={`template-${field}`}>
                      {label}
                    </label>

                    <div className="template-color-input">
                      <input
                        id={`template-${field}`}
                        type="color"
                        value={isValidColor ? colorValue : '#ffffff'}
                        onChange={(event) =>
                          updateConfiguration(field, event.target.value)
                        }
                        aria-label={`${label} color picker`}
                      />

                      <input
                        id={`template-${field}-hex`}
                        className="template-color-hex"
                        type="text"
                        value={colorValue}
                        onChange={(event) => {
                          const rawValue = event.target.value.trim()

                          const normalizedValue =
                            /^[0-9a-fA-F]{6}$/.test(rawValue)
                              ? `#${rawValue.toUpperCase()}`
                              : rawValue.toUpperCase()

                          updateConfiguration(field, normalizedValue)
                        }}
                        placeholder="#FFFFFF"
                        maxLength={7}
                        spellCheck={false}
                        aria-label={`${label} HEX color code`}
                        aria-invalid={!isValidColor}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="template-config-section">
            <div className="template-section-heading">
              <h3>Typography & Layout</h3>
              <p>Choose the typography and page structure.</p>
            </div>

            <div className="template-form-grid">
              <div className="editor-field">
                <label htmlFor="template-heading-font">
                  Heading Font
                </label>
                <select
                  id="template-heading-font"
                  value={String(
                    configuration.headingFont ?? 'Playfair Display',
                  )}
                  onChange={(event) =>
                    updateConfiguration('headingFont', event.target.value)
                  }
                >
                  <option value="Playfair Display">Playfair Display</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Inter">Inter</option>
                  <option value="Arial">Arial</option>
                </select>
              </div>

              <div className="editor-field">
                <label htmlFor="template-body-font">Body Font</label>
                <select
                  id="template-body-font"
                  value={String(configuration.bodyFont ?? 'Inter')}
                  onChange={(event) =>
                    updateConfiguration('bodyFont', event.target.value)
                  }
                >
                  <option value="Inter">Inter</option>
                  <option value="Arial">Arial</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Playfair Display">Playfair Display</option>
                </select>
              </div>

              <div className="editor-field">
                <label htmlFor="template-layout">Layout</label>
                <select
                  id="template-layout"
                  value={String(configuration.layout ?? 'centered')}
                  onChange={(event) =>
                    updateConfiguration('layout', event.target.value)
                  }
                >
                  <option value="classic">Classic</option>
                  <option value="centered">Centered</option>
                  <option value="minimal">Minimal</option>
                  <option value="editorial">Editorial</option>
                </select>
              </div>

              <div className="editor-field">
                <label htmlFor="template-decoration">Decoration</label>
                <select
                  id="template-decoration"
                  value={String(configuration.decoration ?? 'none')}
                  onChange={(event) =>
                    updateConfiguration('decoration', event.target.value)
                  }
                >
                  <option value="none">None</option>
                  <option value="confetti">Confetti</option>
                  <option value="stars">Stars</option>
                  <option value="flowers">Flowers</option>
                  <option value="snow">Snow</option>
                </select>
              </div>
            </div>
          </div>

          <div className="template-live-preview">
            <span>DESIGN PREVIEW</span>

            <div
              className="template-preview-canvas"
              style={{
                backgroundColor: String(
                  configuration.backgroundColor ?? '#fbfaf7',
                ),
                color: String(configuration.textColor ?? '#263238'),
                fontFamily: String(configuration.bodyFont ?? 'Inter'),
              }}
            >
              <div
                className="template-preview-card"
                style={{
                  backgroundColor: String(
                    configuration.surfaceColor ?? '#ffffff',
                  ),
                }}
              >
                <span
                  style={{
                    color: String(
                      configuration.accentColor ?? '#8a9b83',
                    ),
                  }}
                >
                  ✦ A SPECIAL OCCASION
                </span>

                <h2
                  style={{
                    fontFamily: String(
                      configuration.headingFont ?? 'Playfair Display',
                    ),
                  }}
                >
                  {name || 'Your Greeting Title'}
                </h2>

                <p>
                  A beautiful moment deserves a thoughtful greeting.
                </p>
              </div>
            </div>
          </div>

          <div className="editor-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={resetEditor}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={() => void handleSaveTemplate()}
              disabled={saving}
            >
              <Save size={17} />
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Template Library</h2>
            <p>
              {templates.length} active template
              {templates.length === 1 ? '' : 's'} available.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => void loadTemplates()}
            disabled={loading}
          >
            <Clock3 size={16} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {loading ? (
          <div className="placeholder-panel">
            <Clock3 size={25} />
            <h2>Loading templates...</h2>
            <p>Retrieving your template library.</p>
          </div>
        ) : templates.length === 0 ? (
          <div className="placeholder-panel">
            <div className="placeholder-icon">
              <Library size={27} />
            </div>

            <h2>No templates yet</h2>
            <p>
              Create your first reusable design to get started.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={openCreateEditor}
            >
              <Plus size={17} />
              Create your first template
            </button>
          </div>
        ) : (
          <div className="template-grid">
            {templates.map((template) => (
              <article className="template-card" key={template.id}>
                <div className="template-card-preview">
                  {template.preview_url ? (
                    <img
                      src={template.preview_url}
                      alt={`${template.name} preview`}
                    />
                  ) : (
                    <div
                      className="template-card-placeholder"
                      style={{
                        backgroundColor: String(
                          template.configuration?.backgroundColor ??
                            '#fbfaf7',
                        ),
                        color: String(
                          template.configuration?.accentColor ??
                            '#8a9b83',
                        ),
                      }}
                    >
                      <Sparkles size={34} />
                      <span>EVENT GREETINGS</span>
                    </div>
                  )}
                </div>

                <div className="template-card-content">
                  <div className="template-card-heading">
                    <div>
                      <h3>{template.name}</h3>
                      <span>{template.category || 'General'}</span>
                    </div>

                    <span className="status published">Active</span>
                  </div>

                  <p>
                    {template.description || 'No description provided.'}
                  </p>

                  <div className="template-card-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => openEditEditor(template)}
                    >
                      <Edit2 size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="template-delete-button"
                      onClick={() => void handleDeleteTemplate(template)}
                    >
                      <Trash2 size={15} />
                      Deactivate
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  )
}