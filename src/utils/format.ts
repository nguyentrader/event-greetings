/* =====================================================
   DATE & OCCASION HELPERS
===================================================== */

export function formatActivityDate(
  value: number | null | undefined,
): string {
  if (!value) return 'Date unavailable'

  const date = new Date(
    value < 1000000000000 ? value * 1000 : value,
  )

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function isLunarOccasion(slug: string): boolean {
  return slug === 'lunar-new-year' || slug === 'mid-autumn'
}