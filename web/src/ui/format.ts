// Labels and small presentation helpers shared by every view.
import type { Confidence, Priority, TargetItem, TargetKind, TargetStatus } from '../data/schemas'
import type { Precision } from '../data/resolve'

export const KIND_LABEL: Record<TargetKind, string> = {
  circle: 'Circle',
  corporate: 'Corporate',
  cosplayer: 'Cosplayer',
  area: 'Area',
  other: 'Other',
}

export const STATUS_LABEL: Record<TargetStatus, string> = {
  todo: 'To do',
  got: 'Got it',
  soldout: 'Sold out',
  skipped: 'Skipped',
}

export const PRIORITY_LABEL: Record<Priority, string> = { 1: 'Must', 2: 'Want', 3: 'Maybe' }

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  confirmed: 'Confirmed',
  likely: 'Likely',
  reported: 'Reported',
  unverified: 'Unverified',
}

export const PRECISION_LABEL: Record<Precision, string> = {
  space: 'exact spot',
  block: 'block (approx.)',
  hall: 'hall only (approx.)',
  none: 'not on map',
}

/** Tags shown as filter chips, in this order. Other tags still display on items. */
export const FILTER_TAGS = ['adult', 'wall', 'top-seller', 'game', 'cosplay', 'corporate', 'timed', 'merch'] as const

export const hallName = (id: string | null | undefined) => {
  if (!id) return '?'
  const area = { E: '東', W: '西', S: '南' }[id[0]!] ?? ''
  return `${area}${id.slice(1)}`
}

/** "East 1" (the 東1 stamp sits next to it); null -> "Hall unknown". */
export const hallEnglish = (id: string | null | undefined) => {
  if (!id) return 'Hall unknown'
  const en = { E: 'East', W: 'West', S: 'South' }[id[0]!]
  return en ? `${en} ${id.slice(1)}` : hallName(id)
}

/** "East 1 (東1)" style long name */
export const hallLong = (id: string | null | undefined) => {
  if (!id) return 'Unknown hall'
  const en = { E: 'East', W: 'West', S: 'South' }[id[0]!] ?? id
  return `${en} ${id.slice(1)} (${hallName(id)})`
}

export const isDone = (t: TargetItem) => t.status !== 'todo'

/** Next upcoming time slot label, given "now" as HH:MM (event-day local time). */
export function nextSlot(t: TargetItem, nowHHMM: string): string | null {
  const upcoming = t.times.filter((x) => (x.end ?? x.start) >= nowHHMM).sort((a, b) => a.start.localeCompare(b.start))
  const s = upcoming[0]
  if (!s) return null
  return `${s.start}${s.end ? `–${s.end}` : ''}${s.label ? ` ${s.label}` : ''}`
}

/** Current time in Japan as HH:MM (the event's timezone, regardless of phone settings). */
export function nowInTokyo(d = new Date()): string {
  return d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false })
}

/** Today's date in Japan as YYYY-MM-DD (Japan has no daylight saving). */
export function todayInTokyo(d = new Date()): string {
  return new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10)
}

/**
 * The HH:MM to compare an event day's time slots against. Before that day
 * nothing has passed yet ('00:00'); after it, everything has ('24:00'); on the
 * day it is the clock in Japan. Without a date it falls back to the clock.
 */
export function clockForDay(date: string | undefined, d = new Date()): string {
  if (!date) return nowInTokyo(d)
  const today = todayInTokyo(d)
  if (today < date) return '00:00'
  if (today > date) return '24:00'
  return nowInTokyo(d)
}
