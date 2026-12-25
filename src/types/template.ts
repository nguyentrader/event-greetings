export interface TemplateConfiguration {
  backgroundColor?: string
  surfaceColor?: string
  textColor?: string
  accentColor?: string

  headingFont?: string
  bodyFont?: string

  layout?: 'classic' | 'centered' | 'minimal' | 'editorial'

  decoration?:
    | 'none'
    | 'confetti'
    | 'stars'
    | 'flowers'
    | 'snow'

  [key: string]: unknown
}

export interface TemplateRecord {
  id: string
  name: string
  description: string | null
  category: string | null
  preview_url: string | null
  configuration: TemplateConfiguration
  is_active: number
  created_at: number
  updated_at: number
}

export interface TemplatePayload {
  id?: string
  name: string
  description: string | null
  category: string | null
  preview_url: string | null
  configuration: TemplateConfiguration
}