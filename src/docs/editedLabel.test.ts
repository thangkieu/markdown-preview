import { describe, expect, test } from 'vitest'
import { editedLabel } from './editedLabel'

// Thursday 17 Dec 2026, 11:00 local time.
const now = new Date(2026, 11, 17, 11, 0, 0).getTime()
const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).getTime()

describe('editedLabel', () => {
  test('recent edits', () => {
    expect(editedLabel(now - 10_000, now)).toBe('Edited just now')
    expect(editedLabel(now - 60_000, now)).toBe('Edited 1 minute ago')
    expect(editedLabel(now - 25 * 60_000, now)).toBe('Edited 25 minutes ago')
    expect(editedLabel(now - 3 * 3_600_000, now)).toBe('Edited 3 hours ago')
  })

  test('a future time (clock skew) reads as just now', () => {
    expect(editedLabel(now + 60_000, now)).toBe('Edited just now')
  })

  test('older edits use the day, then the date', () => {
    expect(editedLabel(at(2026, 11, 16, 23, 30), now)).toBe('Edited yesterday')
    expect(editedLabel(at(2026, 11, 14, 9), now)).toBe('Edited Monday')
    expect(editedLabel(at(2026, 11, 2, 9), now)).toBe('Edited Dec 2')
    expect(editedLabel(at(2025, 10, 28, 9), now)).toBe('Edited Nov 28, 2025')
  })
})
