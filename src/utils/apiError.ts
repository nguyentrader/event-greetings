/* =====================================================
   API ERROR HANDLER
===================================================== */

export function handleApiError(
  error: unknown,
  fallback: string,
): string {
  if (
    error instanceof Error &&
    error.message === 'SESSION_EXPIRED'
  ) {
    window.location.hash = '#/admin/login'
    return ''
  }

  if (
    error instanceof Error &&
    error.message === 'INVALID_SERVER_RESPONSE'
  ) {
    return 'The server returned an invalid response.'
  }

  if (error instanceof TypeError) {
    return 'Unable to connect to the server. Please check your connection.'
  }

  return error instanceof Error
    ? error.message
    : fallback
}