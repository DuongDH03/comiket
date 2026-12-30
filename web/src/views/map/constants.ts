// Map constants shared by the layers, the peek card and the view (kept out of the
// component files so fast refresh stays happy).
import type { Priority, XY } from '../../data/schemas'
import { r1 } from './geometry'

export const HATCH_ID = 'mapview-hatch'
/** objectBoundingBox circle clip for avatar photos on markers. */
export const AV_CLIP_ID = 'mapview-av-clip'
export const PRI_CLASS: Record<Priority, string> = { 1: 'must', 2: 'want', 3: 'maybe' }

/** Zoom tiers, in metres per screen px (s = 1/k). */
export const Z = {
  /** Above this the venue is a few dozen px: one label + count pill per zone (東 / 西 / 南). */
  zones: 2.2,
  /** Above this hall names shrink and closed halls drop their names (the hatch says it). */
  out: 1.7,
  /** Above this exact spots fold into one count pill per hall. */
  compact: 0.75,
  /** Above this markers are small dots, so the coloured rows show between them (D30). */
  dots: 0.36,
  /** Block letters from here; hall names step aside. */
  blocks: 0.5,
  /** Marker name labels from here. */
  names: 0.36,
  /** Profile pictures on exact-spot markers from here (a few blocks on screen). */
  avatars: 0.26,
  /** Footpaths in the surroundings from here. */
  footpaths: 1.4,
  /** Station entrances from here. */
  entrances: 0.9,
} as const

/** Constant screen size: draw in px inside translate(world) scale(s). */
export const at = (p: XY, s: number) => `translate(${r1(p[0])} ${r1(p[1])}) scale(${s})`

export const HALL_PX = { zones: 18, out: 13, far: 15, mid: 16, near: 0 } as const
export type HallTier = keyof typeof HALL_PX
export const hallTier = (s: number): HallTier =>
  s > Z.zones ? 'zones' : s > Z.out ? 'out' : s > Z.compact ? 'far' : s > Z.blocks ? 'mid' : 'near'

