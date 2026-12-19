// The one-line status pill at the top of the map (DESIGN §5): where you are,
// how sure we are, and what a tap does. No paragraphs; hints go in a toast.
import type { XY } from '../../data/schemas'
import type { Floor, HallInfo, VenueModel } from '../../data/venueModel'
import type { GeoFix, GeoStatus } from '../../hooks/useGeolocation'
import type { ManualPos } from '../../store/store'
import { hallName } from '../../ui/format'

export const MANUAL_FRESH_MS = 10 * 60 * 1000
const NEAR_ACCURACY_M = 60
const STALE_FIX_MS = 2 * 60 * 1000

export type StatusTone = 'me' | 'gps' | 'stale' | 'off' | 'bad'
/** go: fly to the position. enable: turn location on. hint: explain in a toast. */
export type Status = {
  tone: StatusTone
  text: string
  /** Leading part of `text` that may be dropped on narrow screens ("You: "). */
  pre?: string
  action: 'go' | 'enable' | 'hint' | 'none'
  go?: { xy: XY; floor?: Floor }
  hint?: string
}

export const DENIED_HINT =
  'Location is blocked. iPhone: Settings › Privacy › Location Services › Safari Websites. Or long-press the map to mark where you are.'
const LONG_PRESS_HINT = 'Long-press the map to mark where you are.'

/** "now", "3 min", "2 h" */
export function agoShort(ts: number, now: number): string {
  const m = Math.floor((now - ts) / 60000)
  if (m < 1) return 'now'
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)} h`
}

function fixText(fix: GeoFix, model: VenueModel): string {
  const acc = `±${Math.round(fix.accuracy)} m`
  const near = fix.accuracy > NEAR_ACCURACY_M
  if (fix.halls.length) {
    const hs = fix.halls.map((id) => model.halls.get(id)).filter((h): h is HallInfo => !!h)
    const stacked = new Set(hs.map((h) => h.floor)).size > 1
    // Stacked halls: GPS can't tell the floor (D9), so name both.
    const names = hs.map((h) => (stacked ? `${hallName(h.id)} ${h.floor}F` : hallName(h.id))).join(' or ')
    return `${near ? 'Near' : 'Probably'} ${names} · ${acc}`
  }
  if (fix.nearHall) return `Near ${hallName(fix.nearHall)} · ${acc}`
  return `Not at the venue · ${acc}`
}

export function makeStatus(args: {
  manual: ManualPos | null
  now: number
  geo: { enabled: boolean; status: GeoStatus; fix: GeoFix | null }
  model: VenueModel
}): Status {
  const { manual, now, geo, model } = args
  if (manual && now - manual.ts < MANUAL_FRESH_MS) {
    // No age while it is under a minute old ("· now" only cost width at 320 px).
    const age = now - manual.ts < 60_000 ? '' : ` · ${agoShort(manual.ts, now)}`
    return { tone: 'me', text: `You: ${manual.label}${age}`, pre: 'You: ', action: 'go', go: { xy: manual.xy, floor: manual.floor } }
  }
  if (!geo.enabled) return { tone: 'off', text: 'Location off', action: 'enable' }
  switch (geo.status) {
    case 'denied':
      return { tone: 'bad', text: 'Location blocked', action: 'hint', hint: DENIED_HINT }
    case 'unavailable':
      return { tone: 'bad', text: 'No location here', action: 'hint', hint: LONG_PRESS_HINT }
    case 'locating':
    case 'off':
      return { tone: 'gps', text: 'Locating…', action: 'none' }
    case 'error':
      if (!geo.fix) return { tone: 'off', text: 'No GPS fix', action: 'hint', hint: `GPS is weak indoors. ${LONG_PRESS_HINT}` }
      break
    case 'watching':
      break
  }
  const fix = geo.fix
  if (!fix) return { tone: 'gps', text: 'Locating…', action: 'none' }
  const stale = now - fix.ts > STALE_FIX_MS
  const atVenue = fix.halls.length > 0 || fix.nearHall != null
  const text = fixText(fix, model) + (stale ? ` · ${agoShort(fix.ts, now)} ago` : '')
  if (!atVenue) return { tone: stale ? 'stale' : 'gps', text, action: 'none' }
  return { tone: stale ? 'stale' : 'gps', text, action: 'go', go: { xy: fix.xy } }
}
