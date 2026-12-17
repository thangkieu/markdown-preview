const MINUTE = 60_000
const HOUR = 60 * MINUTE

function startOfDay(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** "Edited just now", "Edited 5 minutes ago", "Edited yesterday", "Edited Monday", "Edited Dec 2". */
export function editedLabel(updatedAt: number, now = Date.now()): string {
  const diff = Math.max(0, now - updatedAt)
  if (diff < MINUTE) return 'Edited just now'
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE)
    return `Edited ${m} minute${m === 1 ? '' : 's'} ago`
  }
  const days = Math.round((startOfDay(now) - startOfDay(updatedAt)) / (24 * HOUR))
  if (days === 0) {
    const h = Math.floor(diff / HOUR)
    return `Edited ${h} hour${h === 1 ? '' : 's'} ago`
  }
  if (days === 1) return 'Edited yesterday'
  const date = new Date(updatedAt)
  if (days < 7) return `Edited ${date.toLocaleDateString('en-US', { weekday: 'long' })}`
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return `Edited ${date.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' })}`
}
