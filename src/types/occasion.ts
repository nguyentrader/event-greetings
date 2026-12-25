export interface OccasionRecord {
  id: string
  slug: string
  name: string
  name_vi: string | null
  description: string | null
  occasion_type: string
  is_active: number | boolean

  content_id: string | null
  recipient_name: string | null
  audience: string | null
  title: string | null
  message: string | null

  event_date: string | null
  lunar_year: number | null
  template_id: string | null

  publication_status: 'draft' | 'published' | null
  published_at: number | null
  updated_at: number | null
}

export interface OccasionUpdatePayload {
  recipient_name: string | null
  audience: string | null
  title: string
  message: string
  event_date: string | null
  lunar_year: number | null
  template_id: string | null
}

export interface OccasionMutationResponse {
  success: boolean
  status?: 'draft' | 'published'
  content_id?: string
  message?: string
}

export interface PublicOccasion {
  slug: string
  name: string
  name_vi: string | null
  description: string | null
  occasion_type: string

  recipient_name: string | null
  audience: string | null
  title: string
  message: string

  event_date: string | null
  lunar_year: number | null
  template_id: string | null

  published_at: number | null
  updated_at: number | null
}