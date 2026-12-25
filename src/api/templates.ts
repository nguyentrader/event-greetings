import { API_BASE_URL } from '../config/api'

import { readApiResponse } from '../utils/apiResponse'

import type {
  TemplateRecord,
  TemplatePayload,
} from '../types'

export type {
  TemplateConfiguration,
  TemplateRecord,
  TemplatePayload,
} from '../types'

interface ApiResponse<T> {
  success: boolean
  error?: string
  templates?: T[]
  template?: T
}

async function readTemplateResponse<T>(
  response: Response,
): Promise<ApiResponse<T>> {
  const data =
    await readApiResponse<ApiResponse<T>>(response)

  if (!data.success) {
    throw new Error(
      data.error || 'Something went wrong.',
    )
  }

  return data
}

/* =============================================
   GET TEMPLATES
============================================= */

export async function getTemplates(): Promise<
  TemplateRecord[]
> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/templates`,
    {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    },
  )

  const data = await readTemplateResponse<TemplateRecord>(
    response,
  )

  return data.templates ?? []
}

/* =============================================
   SAVE TEMPLATE
============================================= */

export async function saveTemplate(
  payload: TemplatePayload,
): Promise<TemplateRecord> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/templates/save`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
  )

  const data = await readTemplateResponse<TemplateRecord>(
    response,
  )

  if (!data.template) {
    throw new Error(
      'Server did not return the saved template.',
    )
  }

  return data.template
}

/* =============================================
   DELETE TEMPLATE
============================================= */

export async function deleteTemplate(
  id: string,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/templates/${encodeURIComponent(id)}/delete`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    },
  )

  await readTemplateResponse<TemplateRecord>(response)
}
