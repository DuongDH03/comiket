// Map constants shared by the layers, the peek card and the view (kept out of the
// component files so fast refresh stays happy).
import type { Priority, XY } from '../../data/schemas'
import { r1 } from './geometry'

export const HATCH_ID = 'mapview-hatch'
export const PRI_CLASS: Record<Priority, string> = { 1: 'must', 2: 'want', 3: 'maybe' }

/** Zoom tiers, in metres per screen px (s = 1/k). */
export const Z = {
  /** Below this zoom markers are compact dots (whole-venue view). */
  compact: 0.75,
  /** Block letters from here; hall names step aside. */
  blocks: 0.5,
  /** Marker name labels from here. */
  names: 0.55,
} as const

/** Constant screen size: draw in px inside translate(world) scale(s). */
export const at = (p: XY, s: number) => `translate(${r1(p[0])} ${r1(p[1])}) scale(${s})`

export const HALL_PX = { far: 15, mid: 19, near: 0 } as const
export const hallTier = (s: number) => (s > Z.compact ? 'far' : s > Z.blocks ? 'mid' : 'near')

