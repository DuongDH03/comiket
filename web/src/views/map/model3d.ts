// The tilted map's 3D model (D20, D30): Big Sight's buildings other than the halls
// as extruded footprints (the Conference Tower's inverted pyramids as tagged in
// OSM), and the station walk at its height. The halls are D19's trays and plates.
//
// Real heights meet D19's diagram here: the 4F floor (floor4M metres up) sits
// exactly on the 4F plate, everything below it scales with it, and above it the
// model keeps true proportions (1:1 with the plan, or less when zoomed far in),
// so the tower reads as the wide, squat landmark it is instead of a spike.
//
// The painter's order is worked out once per file (the camera always looks north,
// so it doesn't depend on the tilt or zoom); each zoom step only re-projects.
import { pointInPolygon } from '../../data/geo'
import type { AccessFile, XY } from '../../data/schemas'
import type { WalkPoint } from '../../data/walk'
import { floorZ, ringsD, signedArea, type Projector } from './tilt'

/** Real metres above the street -> metres above the 1F plane in the tilted view. */
export function modelZ(z: number, s: number, floor4M: number): number {
  const f4 = floorZ(4, s)
  const k = f4 / floor4M
  return z <= floor4M ? z * k : f4 + (z - floor4M) * Math.min(1, k)
}

type Bbox = { x0: number; y0: number; x1: number; y1: number }
export type VolTone = 'tower' | 'glass' | 'column' | 'deck' | 'building'
export type Volume = { id: string; tone: VolTone; poly: XY[]; z0: number; z1: number; b: Bbox }

const bboxOf = (pts: readonly XY[]): Bbox => {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  return { x0, y0, x1, y1 }
}
const ring = (flat: readonly number[]): XY[] => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i]!, flat[2 * i + 1]!] as XY)

function segsCross(a: XY, b: XY, c: XY, d: XY): boolean {
  const o = (p: XY, q: XY, r: XY) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)
}
/** Do two footprints overlap in plan? */
function planOverlap(p: readonly XY[], q: readonly XY[]): boolean {
  if (q.some((v) => pointInPolygon(v, p as XY[])) || p.some((v) => pointInPolygon(v, q as XY[]))) return true
  const edges = (r: readonly XY[]) => r.map((v, i) => [v, r[(i + 1) % r.length]!] as const)
  for (const [a, b] of edges(p)) for (const [c, d] of edges(q)) if (segsCross(a, b, c, d)) return true
  return false
}

/**
 * Painter's constraint between a and b (x-ranges overlapping; the camera looks
 * north, so nothing occludes sideways): -1 draw a first, 1 draw b first, 0 they
 * never cover each other. Overlapping in plan: the lower top first (stacked
 * tiers); same top, what starts lower first (a core under the tier overhanging
 * it). Apart in plan: the northern one first, but only if the southern one
 * can reach over it: sight lines climb towards the camera, so it must rise above
 * the northern one's base, and be tall enough for the gap at the steepest tilt
 * and tallest heights the view uses. Fewer needless constraints, fewer cycles.
 */
export function relation(a: Volume, b: Volume, floor4M = 15): -1 | 0 | 1 {
  const ab = a.b
  const bb = b.b
  const yApart = ab.y1 <= bb.y0 || bb.y1 <= ab.y0
  if (!yApart && planOverlap(a.poly, b.poly)) {
    const d = a.z1 - b.z1
    if (Math.abs(d) > 0.25) return d < 0 ? -1 : 1
    const d0 = a.z0 - b.z0
    if (Math.abs(d0) > 0.25) return d0 < 0 ? -1 : 1
    return 0
  }
  const aNorth = ab.y0 + ab.y1 < bb.y0 + bb.y1
  const [n, s] = aNorth ? [a, b] : [b, a]
  if (s.z1 <= n.z0 + 0.25) return 0
  const gap = s.b.y0 - n.b.y1
  if (gap > 0 && gap >= modelZ(s.z1, MAX_S, floor4M) * TAN_MAX) return 0
  return aNorth ? -1 : 1
}
/** The zoomed-out end (metres per px) and the steepest tilt's tangent, for relation. */
const MAX_S = 4
const TAN_MAX = Math.tan((55 * Math.PI) / 180)

/** Topological painter's sort (Kahn); cycles fall back to the nearest-last key. */
export function painterSort(items: Volume[], floor4M = 15): Volume[] {
  const n = items.length
  const after: number[][] = Array.from({ length: n }, () => [])
  const indeg = new Array<number>(n).fill(0)
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const a = items[i]!.b
      const b = items[j]!.b
      if (a.x1 <= b.x0 || b.x1 <= a.x0) continue
      const r = relation(items[i]!, items[j]!, floor4M)
      if (!r) continue
      const [first, second] = r < 0 ? [i, j] : [j, i]
      after[first]!.push(second)
      indeg[second]!++
    }
  // Fallback key: the camera depth of the item's nearest point (south, top).
  const key = (it: Volume) => it.b.y1 * 0.77 + it.z1 * 0.64
  const done = new Array<boolean>(n).fill(false)
  const out: Volume[] = []
  const ready = () => {
    let best = -1
    for (let i = 0; i < n; i++) if (!done[i] && indeg[i] === 0 && (best < 0 || key(items[i]!) < key(items[best]!))) best = i
    if (best >= 0) return best
    // A cycle: break it where it costs the fewest constraints (then the farthest item).
    for (let i = 0; i < n; i++)
      if (!done[i] && (best < 0 || indeg[i]! < indeg[best]! || (indeg[i] === indeg[best] && key(items[i]!) < key(items[best]!)))) best = i
    return best
  }
  for (let k = 0; k < n; k++) {
    const i = ready()
    done[i] = true
    out.push(items[i]!)
    for (const j of after[i]!) indeg[j]!--
  }
  return out
}

/**
 * Every volume the model draws, in painter's order. Halls are left to D19's trays
 * and plates (their floors carry the rows and the targets). The podium under the
 * Conference Tower stops at the deck it carries (the entrance plaza), and the
 * tower's columns are drawn as what shows of them: legs under the pyramids.
 */
export function buildModel(a: AccessFile): Volume[] {
  const items: Volume[] = []
  const tower = a.volumes.filter((v) => v.role === 'tower' && v.part !== 'column' && v.part !== 'podium')
  const towerBase = tower.length ? Math.min(...tower.map((v) => v.z0)) : Infinity
  for (const v of a.volumes) {
    if (v.role === 'hall') continue
    const poly = ring(v.poly)
    if (signedArea(poly) < 0) poly.reverse()
    const add = (tone: VolTone, z1: number) => items.push({ id: v.id, tone, poly, z0: v.z0, z1, b: bboxOf(poly) })
    if (v.part === 'column') {
      if (towerBase > v.z0) add('column', Math.min(v.z1, towerBase))
      continue
    }
    const tone: VolTone = v.part === 'glass' ? 'glass' : v.role === 'tower' && v.part !== 'podium' ? 'tower' : v.role === 'deck' ? 'deck' : 'building'
    add(tone, v.part === 'podium' ? Math.min(v.z1, a.deckM) : v.z1)
  }
  return painterSort(items, a.floor4M)
}

// ---------------------------------------------------------------- projection (per zoom step / tilt)

export type VolDraw = { id: string; tone: VolTone; west: string; east: string; roof: string }

/** Plane-space paths for the model at this projection: every volume is its west walls, east walls and roof. */
export function projectModel(items: readonly Volume[], P: Projector, floor4M: number): VolDraw[] {
  if (P.flat) return []
  return items.map((it) => {
    const h0 = modelZ(it.z0, P.s, floor4M)
    const h1 = modelZ(it.z1, P.s, floor4M)
    const west: XY[][] = []
    const east: XY[][] = []
    const n = it.poly.length
    for (let i = 0; i < n; i++) {
      const p = it.poly[i]!
      const q = it.poly[(i + 1) % n]!
      // A ring with signedArea > 0 has its outside on the right of each edge: normal (ey, -ex).
      const nx = q[1] - p[1]
      const ny = p[0] - q[0]
      if (ny <= 1e-9) continue // faces away from the camera (north) or edge-on
      ;(nx < 0 ? west : east).push([P.pt(p, 1, h0), P.pt(q, 1, h0), P.pt(q, 1, h1), P.pt(p, 1, h1)])
    }
    return { id: it.id, tone: it.tone, west: ringsD(west), east: ringsD(east), roof: ringsD([it.poly.map((p) => P.pt(p, 1, h1))]) }
  })
}

/** The station walk in plane space: on the ground and decks at their height when tilted, the plan when flat. */
export function projectWalk(pts: readonly WalkPoint[], P: Projector, floor4M: number): XY[] {
  if (P.flat) return pts.map((p) => p.xy)
  return pts.map((p) => P.pt(p.xy, 1, modelZ(p.z, P.s, floor4M)))
}
