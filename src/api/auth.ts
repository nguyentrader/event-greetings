import type { Admin } from '../types'

export type { Admin } from '../types'

import { API_BASE_URL } from '../config/api'

interface LoginResponse {
  success: boolean
  admin: Admin
}

interface MeResponse {
  authenticated: boolean
  admin?: Admin
}

async function readResponse<T>(
  response: Response,
): Promise<T> {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : 'An unexpected error occurred.'

    throw new Error(message)
  }

  return data as T
}

export async function login(
  username: string,
  password: string,
): Promise<Admin> {
  const response = await fetch(
    `${API_BASE_URL}/api/auth/login`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
    },
  )

  const data = await readResponse<LoginResponse>(response)

  if (!data.success || !data.admin) {
    throw new Error('Login failed.')
  }

  return data.admin
}

export async function getCurrentAdmin(): Promise<Admin | null> {
  const response = await fetch(
    `${API_BASE_URL}/api/auth/me`,
    {
      method: 'GET',
      credentials: 'include',
    },
  )

  if (response.status === 401) {
    return null
  }

  const data = await readResponse<MeResponse>(response)

  if (!data.authenticated || !data.admin) {
    return null
  }

  return data.admin
}

export async function logout(): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/auth/logout`,
    {
      method: 'POST',
      credentials: 'include',
    },
  )

  await readResponse<{ success: boolean }>(response)
}