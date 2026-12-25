import type { PublicOccasion } from '../types'

export type { PublicOccasion } from '../types'

import { API_BASE_URL } from '../config/api'

interface PublicOccasionResponse {
  success: boolean
  occasion?: PublicOccasion
  error?: string
}

export async function getPublicOccasion(
  slug: string,
): Promise<PublicOccasion> {
  const response = await fetch(
    `${API_BASE_URL}/api/public/occasions/${encodeURIComponent(slug)}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    },
  )

  const data =
    await response.json().catch(() => null) as
      | PublicOccasionResponse
      | null

  if (response.status === 404) {
    throw new Error('OCCASION_NOT_FOUND')
  }

  if (!response.ok) {
    throw new Error(
      data?.error || 'Unable to load occasion.',
    )
  }

  if (!data?.success || !data.occasion) {
    throw new Error('INVALID_OCCASION_RESPONSE')
  }

  return data.occasion
}