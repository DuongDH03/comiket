import { describe, expect, it } from 'vitest'
import { clockForDay, nextSlot, todayInTokyo } from './format'
import type { TargetItem } from '../data/schemas'

// 2026-12-22 22:00 in Japan = 13:00 UTC
const dec22Evening = new Date('2026-12-22T13:00:00Z')
// 2026-12-31 12:40 in Japan = 03:40 UTC
const dec31Noon = new Date('2026-12-31T03:40:00Z')

describe('todayInTokyo', () => {
  it('uses the date in Japan, not UTC', () => {
    expect(todayInTokyo(new Date('2026-12-30T16:00:00Z'))).toBe('2026-12-31') // 01:00 JST
    expect(todayInTokyo(new Date('2026-12-31T14:59:00Z'))).toBe('2026-12-31') // 23:59 JST
  })
})

describe('clockForDay', () => {
  it('treats nothing as past before the event day', () => {
    expect(clockForDay('2026-12-31', dec22Evening)).toBe('00:00')
  })
  it('treats everything as past after the event day', () => {
    expect(clockForDay('2026-12-30', dec31Noon)).toBe('24:00')
  })
  it('uses the clock in Japan on the day', () => {
    expect(clockForDay('2026-12-31', dec31Noon)).toBe('12:40')
  })
  it('falls back to the clock without a date', () => {
    expect(clockForDay(undefined, dec31Noon)).toBe('12:40')
  })
})

describe('nextSlot with the day clock', () => {
  const t = {
    times: [
      { start: '13:00', end: '13:15', label: 'stage' },
      { start: '10:30', end: null, label: 'tickets' },
    ],
  } as unknown as TargetItem
  it('shows the first slot days before the event, even late in the evening', () => {
    expect(nextSlot(t, clockForDay('2026-12-31', dec22Evening))).toBe('10:30 tickets')
  })
  it('shows the next slot on the day', () => {
    expect(nextSlot(t, clockForDay('2026-12-31', dec31Noon))).toBe('13:00–13:15 stage')
  })
  it('shows nothing after the event day', () => {
    expect(nextSlot(t, clockForDay('2026-12-30', dec31Noon))).toBeNull()
  })
})
