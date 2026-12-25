import { API_BASE_URL } from '../config/api'

import { readApiResponse } from '../utils/apiResponse'

import type {
  DashboardStats,
  RecentActivity,
  DashboardData,
  OccasionRecord,
  OccasionUpdatePayload,
  OccasionMutationResponse,
} from '../types'

export type {
  DashboardStats,
  RecentActivity,
  DashboardData,
  OccasionRecord,
  OccasionUpdatePayload,
  OccasionMutationResponse,
} from '../types'

/* =====================================================
   DASHBOARD API
===================================================== */

export async function getDashboard(): Promise<DashboardData> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/dashboard`,
    {
      method: 'GET',
      credentials: 'include',
    },
  )

  const data = await readApiResponse<{
    success: boolean
    stats: DashboardStats
    recentActivities: RecentActivity[]
  }>(response)

  if (
    !data.success ||
    !data.stats ||
    !Array.isArray(data.recentActivities)
  ) {
    throw new Error('Invalid dashboard response.')
  }

  return {
    stats: data.stats,
    recentActivities: data.recentActivities,
  }
}

/* =====================================================
   OCCASIONS API
===================================================== */

export async function getOccasions(): Promise<OccasionRecord[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/occasions`,
    {
      method: 'GET',
      credentials: 'include',
    },
  )

  const data = await readApiResponse<{
    success: boolean
    occasions?: OccasionRecord[]
    results?: OccasionRecord[]
    data?: OccasionRecord[]
  }>(response)

  const occasions =
    data.occasions ??
    data.results ??
    data.data

  if (!data.success || !Array.isArray(occasions)) {
    throw new Error('Invalid occasions response.')
  }

  return occasions
}

/* =====================================================
   SAVE OCCASION AS DRAFT
===================================================== */

export async function saveOccasion(
  slug: string,
  payload: OccasionUpdatePayload,
): Promise<OccasionMutationResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/occasions/${encodeURIComponent(slug)}/save`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
  )

  const data =
    await readApiResponse<OccasionMutationResponse>(response)

  if (data.success !== true) {
    throw new Error('Unable to save occasion.')
  }

  return data
}

/* =====================================================
   PUBLISH OCCASION
===================================================== */

export async function publishOccasion(
  slug: string,
): Promise<OccasionMutationResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/occasions/${encodeURIComponent(slug)}/publish`,
    {
      method: 'POST',
      credentials: 'include',
    },
  )

  const data =
    await readApiResponse<OccasionMutationResponse>(response)

  if (data.success !== true) {
    throw new Error('Unable to publish occasion.')
  }

  return data
}

/* =====================================================
   UNPUBLISH OCCASION
===================================================== */

export async function unpublishOccasion(
  slug: string,
): Promise<OccasionMutationResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/occasions/${encodeURIComponent(slug)}/unpublish`,
    {
      method: 'POST',
      credentials: 'include',
    },
  )

  const data =
    await readApiResponse<OccasionMutationResponse>(response)

  if (data.success !== true) {
    throw new Error('Unable to unpublish occasion.')
  }

  return data
}
