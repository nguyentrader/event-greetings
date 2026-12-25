/* =====================================================
   API RESPONSE HANDLER
===================================================== */

export interface ApiErrorResponse {
  error?: string
  message?: string
}

export async function readApiResponse<T>(
  response: Response,
): Promise<T> {
  let data: T & ApiErrorResponse

  try {
    data = await response.json()
  } catch {
    throw new Error('INVALID_SERVER_RESPONSE')
  }

  if (response.status === 401) {
    throw new Error('SESSION_EXPIRED')
  }

  if (!response.ok) {
    const message =
      data.error ||
      data.message ||
      `Request failed with status ${response.status}.`

    throw new Error(message)
  }

  return data
}