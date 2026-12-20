// The tilted map's 3D model (D20): Big Sight's buildings as extruded footprints
// (the Conference Tower's inverted pyramids as tagged in OSM), the walking decks
// floating at their height, and stairs as ribbons between levels (one per flight, D23).
//
// Real heights meet D19's diagram here: the 4F floor (floor4M metres up) sits
// exactly on the 4F plate, everything below it scales with it, and above it the
// model keeps true proportions (1:1 with the plan, or less when zoomed far in),
// so the tower reads as the wide, squat landmark it is instead of a spike.
//
// The painter's order is worked out once per file (the camera always looks north,
// so it doesn't depend on the tilt or zoom); each zoom step only re-projects.
import { pointInPolygon } from '../../data/geo'
import type { AccessFile, WalkKind, XY } from '../../data/schemas'
import type { WalkPoint } from '../../data/walk'
import { floorZ, ringsD, signedArea, type Projector } from './tilt'
import type { Zone } from './zone'

/** Real metres above the street -> metres above the 1F plane in the tilted view. */
export function modelZ(z: number, s: number, floor4M: number): number {
  const f4 = floorZ(4, s)
  const k = f4 / floor4M
  return z <= floor4M ? z * k : f4 + (z - floor4M) * Math.min(1, k)
}

type Bbox = { x0: number; y0: number; x1: number; y1: number }
export type VolTone = 'tower' | 'glass' | 'column' | 'deck' | 'building' | 'hall'
export type ModelItem =
  | { t: 'vol'; id: string; tone: VolTone; zone: Zone | null; poly: XY[]; z0: number; z1: number; est: boolean; b: Bbox }
  /** A piece of elevated walkway: consecutive network nodes with a height. */
  | { t: 'deck'; pts: { xy: XY; z: number }[]; b: Bbox; z1: number }
  /** Steps / escalator / lift, as a whole way, low end first. `ways`: this way plus the parallel flights merged into it (mergeParallel). */
  | { t: 'flight'; kind: WalkKind; pts: { xy: XY; z: number }[]; b: Bbox; z1: number; inf: boolean; ways: number[]; rise: number }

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
/** Do two footprints (polygons, or polylines for walkways) overlap in plan? */
function planOverlap(p: readonly XY[], pClosed: boolean, q: readonly XY[], qClosed: boolean): boolean {
  if (pClosed && q.some((v) => pointInPolygon(v, p as XY[]))) return true
  if (qClosed && p.some((v) => pointInPolygon(v, q as XY[]))) return true
  const edges = (r: readonly XY[], closed: boolean) => r.map((v, i) => [v, r[(i + 1) % r.length]!] as const).slice(0, closed ? r.length : r.length - 1)
  for (const [a, b] of edges(p, pClosed)) for (const [c, d] of edges(q, qClosed)) if (segsCross(a, b, c, d)) return true
  return false
}

const shape = (it: ModelItem): XY[] => (it.t === 'vol' ? it.poly : it.pts.map((p) => p.xy))
const topZ = (it: ModelItem) => it.z1
const baseZ = (it: ModelItem) => (it.t === 'vol' ? it.z0 : Math.min(...it.pts.map((p) => p.z)))

/**
 * Painter's constraint between a and b (x-ranges overlapping; the camera looks
 * north, so nothing occludes sideways): -1 draw a first, 1 draw b first, 0 they
 * never cover each other. Overlapping in plan: the lower top first (stacked
 * tiers, a deck under a roof); same top, what starts lower first (a core under
 * the tier overhanging it), then volumes before walkways (walkways run on top of
 * podiums). Apart in plan: the northern one first, but only if the southern one
 * can reach over it: sight lines climb towards the camera, so it must rise above
 * the northern one's base, and be tall enough for the gap at the steepest tilt
 * and tallest heights the view uses. Fewer needless constraints, fewer cycles.
 */
export function relation(a: ModelItem, b: ModelItem, floor4M = 15): -1 | 0 | 1 {
  const ab = a.b
  const bb = b.b
  const yApart = ab.y1 <= bb.y0 || bb.y1 <= ab.y0
  if (!yApart && planOverlap(shape(a), a.t === 'vol', shape(b), b.t === 'vol')) {
    const d = topZ(a) - topZ(b)
    if (Math.abs(d) > 0.25) return d < 0 ? -1 : 1
    const d0 = baseZ(a) - baseZ(b)
    if (Math.abs(d0) > 0.25) return d0 < 0 ? -1 : 1
    if (a.t === 'vol' && b.t !== 'vol') return -1
    if (b.t === 'vol' && a.t !== 'vol') return 1
    return 0
  }
  const aNorth = ab.y0 + ab.y1 < bb.y0 + bb.y1
  const [n, s] = aNorth ? [a, b] : [b, a]
  if (topZ(s) <= baseZ(n) + 0.25) return 0
  const gap = s.b.y0 - n.b.y1
  if (gap > 0 && gap >= modelZ(topZ(s), MAX_S, floor4M) * TAN_MAX) return 0
  return aNorth ? -1 : 1
}
/** The zoomed-out end (metres per px) and the steepest tilt's tangent, for relation. */
const MAX_S = 4
const TAN_MAX = Math.tan((55 * Math.PI) / 180)

/** Topological painter's sort (Kahn); cycles fall back to the nearest-last key. */
export function painterSort(items: ModelItem[], floor4M = 15): ModelItem[] {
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
  const key = (it: ModelItem) => it.b.y1 * 0.77 + topZ(it) * 0.64
  const done = new Array<boolean>(n).fill(false)
  const out: ModelItem[] = []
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

/** Longest plan run of one deck item: long ways are cut, so their sort boxes stay small. */
const DECK_PIECE_M = 18

/**
 * Everything the model draws, in painter's order. Hall buildings are left to
 * D19's trays and plates (their floors carry the targets) unless `shells`: then
 * they stand as closed volumes, roofs in their zone's tint (the whole-venue
 * view, where no floor is readable anyway). The podium under the Conference Tower
 * stops at the deck it carries (the entrance plaza). The tower's columns are
 * drawn as what shows of them: legs under the pyramids and caps over the roof.
 */
export function buildModel(a: AccessFile, shells?: { zoneAt: (p: XY) => Zone | null }): ModelItem[] {
  const items: ModelItem[] = []
  const tower = a.volumes.filter((v) => v.role === 'tower' && v.part !== 'column' && v.part !== 'podium')
  const hidden0 = tower.length ? Math.min(...tower.map((v) => v.z0)) : Infinity
  const hidden1 = tower.length ? Math.max(...tower.map((v) => v.z1)) : -Infinity
  for (const v of a.volumes) {
    if (v.role === 'hall' && !shells) continue
    const poly = ring(v.poly)
    if (signedArea(poly) < 0) poly.reverse()
    const b = bboxOf(poly)
    const vol = (id: string, tone: VolTone, z0: number, z1: number, zone: Zone | null = null): ModelItem => ({ t: 'vol', id, tone, zone, poly, z0, z1, est: !!v.est, b })
    if (v.part === 'column') {
      if (hidden0 > v.z0) items.push(vol(v.id, 'column', v.z0, Math.min(v.z1, hidden0)))
      if (v.z1 > hidden1) items.push(vol(`${v.id}:cap`, 'column', Math.max(v.z0, hidden1), v.z1))
      continue
    }
    if (v.role === 'hall') {
      const c = b ? ([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] as XY) : poly[0]!
      items.push(vol(v.id, 'hall', v.z0, v.z1, shells?.zoneAt(c) ?? null))
      continue
    }
    const tone: VolTone = v.part === 'glass' ? 'glass' : v.role === 'tower' && v.part !== 'podium' ? 'tower' : v.role === 'deck' ? 'deck' : 'building'
    items.push(vol(v.id, tone, v.z0, v.part === 'podium' ? Math.min(v.z1, a.deckM) : v.z1))
  }
  const P3 = (i: number) => ({ xy: [a.nodes[3 * i]!, a.nodes[3 * i + 1]!] as XY, z: a.nodes[3 * i + 2]! })
  const flights: Extract<ModelItem, { t: 'flight' }>[] = []
  a.ways.forEach((w, wi) => {
    const pts = w.n.map(P3)
    if (w.k === 'steps' || w.k === 'esc' || w.k === 'lift') {
      if (pts[0]!.z > pts[pts.length - 1]!.z) pts.reverse()
      const xy = pts.map((p) => p.xy)
      flights.push({ t: 'flight', kind: w.k, pts, b: bboxOf(xy), z1: Math.max(...pts.map((p) => p.z)), inf: !!w.inf, ways: [wi], rise: pts[pts.length - 1]!.z - pts[0]!.z })
      return
    }
    // Elevated runs only: the street level is the basemap's.
    let cur: { xy: XY; z: number }[] = []
    let len = 0
    const flush = () => {
      if (cur.length > 1) items.push({ t: 'deck', pts: cur, b: bboxOf(cur.map((p) => p.xy)), z1: Math.max(...cur.map((p) => p.z)) })
      cur = []
      len = 0
    }
    pts.forEach((p, i) => {
      const prev = pts[i - 1]
      const up = p.z > 0.5 || (prev?.z ?? 0) > 0.5
      if (!prev || !up) {
        flush()
        cur = [p]
        return
      }
      if (!cur.length) cur = [prev]
      cur.push(p)
      len += Math.hypot(p.xy[0] - prev.xy[0], p.xy[1] - prev.xy[1])
      if (len >= DECK_PIECE_M) {
        const last = cur[cur.length - 1]!
        flush()
        cur = [last]
      }
    })
    flush()
  })
  items.push(...mergeParallel(flights))
  return painterSort(items, a.floor4M)
}

/**
 * One glyph per staircase: OSM often maps a wide stair as several parallel ways
 * (five side by side on the East promenade). Flights of one kind whose middles are
 * within 8 m, running within 20° of each other and of similar length, merge into
 * the one nearest their centre; it keeps every way id so a walk over any of them
 * still lights it.
 */
export function mergeParallel<T extends Extract<ModelItem, { t: 'flight' }>>(fl: T[]): T[] {
  const ends = (f: T) => [f.pts[0]!.xy, f.pts[f.pts.length - 1]!.xy] as const
  const mid = (f: T): XY => {
    const [p, q] = ends(f)
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  }
  const len = (f: T) => {
    const [p, q] = ends(f)
    return Math.hypot(q[0] - p[0], q[1] - p[1])
  }
  const ang = (f: T) => {
    const [p, q] = ends(f)
    return Math.atan2(q[1] - p[1], q[0] - p[0])
  }
  const parent = fl.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)))
  for (let i = 0; i < fl.length; i++)
    for (let j = i + 1; j < fl.length; j++) {
      const a = fl[i]!
      const b = fl[j]!
      if (a.kind !== b.kind || a.kind === 'lift') continue
      const [ma, mb] = [mid(a), mid(b)]
      if (Math.hypot(ma[0] - mb[0], ma[1] - mb[1]) > 8) continue
      const la = len(a)
      const lb = len(b)
      if (Math.min(la, lb) < 0.6 * Math.max(la, lb)) continue
      let d = Math.abs(ang(a) - ang(b)) % Math.PI
      if (d > Math.PI / 2) d = Math.PI - d
      if (d > (20 * Math.PI) / 180) continue
      parent[find(j)] = find(i)
    }
  const groups = new Map<number, T[]>()
  fl.forEach((f, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), f]))
  return [...groups.values()].map((g) => {
    if (g.length === 1) return g[0]!
    const c = g.map(mid).reduce((s, m) => [s[0] + m[0] / g.length, s[1] + m[1] / g.length] as XY, [0, 0] as XY)
    const off = (f: T) => Math.hypot(mid(f)[0] - c[0], mid(f)[1] - c[1])
    const keep = g.reduce((best, f) => (off(f) < off(best) ? f : best))
    return { ...keep, ways: g.flatMap((f) => f.ways) }
  })
}

// ---------------------------------------------------------------- projection (per zoom step / tilt)

export type VolDraw = { k: 'vol'; id: string; tone: VolTone; zone: Zone | null; est: boolean; west: string; east: string; roof: string }
export type LineDraw = { k: 'deck'; d: string }
/**
 * One flight (D23): its path, and a mark at its middle (plane coords, angle in
 * degrees along it, low end to high): an uphill chevron when the data says
 * which way is up, two neutral treads when it doesn't (the rise is inferred, or
 * the ends are level). Lifts have no mark. `n`: parallel flights merged into it.
 */
export type FlightDraw = { k: 'flight'; kind: WalkKind; d: string; ways: number[]; n: number; mark: { at: XY; deg: number; up: boolean } | null }
export type ModelDraw = VolDraw | LineDraw | FlightDraw

/** A rise smaller than this (m) gives no direction. */
const LEVEL_M = 0.5
const r2 = (n: number) => Math.round(n * 100) / 100
const lineD = (pts: readonly XY[]) => `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}`

/**
 * Plane-space paths for the model at this projection. Walkways that follow each
 * other in the painter's order merge into one path (a few dozen elements, not
 * hundreds); every volume is its own west walls / east walls / roof.
 */
export function projectModel(items: readonly ModelItem[], P: Projector, floor4M: number): ModelDraw[] {
  if (P.flat) return []
  const h = (z: number) => modelZ(z, P.s, floor4M)
  const out: ModelDraw[] = []
  for (const it of items) {
    if (it.t === 'vol') {
      const h0 = h(it.z0)
      const h1 = h(it.z1)
      const west: XY[][] = []
      const east: XY[][] = []
      const n = it.poly.length
      for (let i = 0; i < n; i++) {
        const p = it.poly[i]!
        const q = it.poly[(i + 1) % n]!
        // A ring with signedArea > 0 has its outside on the right of each edge: normal (ey, -ex).
        const ex = q[0] - p[0]
        const ey = q[1] - p[1]
        const nx = ey
        const ny = -ex
        if (ny <= 1e-9) continue // faces away from the camera (north) or edge-on
        const quad: XY[] = [P.pt(p, 1, h0), P.pt(q, 1, h0), P.pt(q, 1, h1), P.pt(p, 1, h1)]
        ;(nx < 0 ? west : east).push(quad)
      }
      out.push({ k: 'vol', id: it.id, tone: it.tone, zone: it.zone, est: it.est, west: ringsD(west), east: ringsD(east), roof: ringsD([it.poly.map((p) => P.pt(p, 1, h1))]) })
      continue
    }
    const pts = it.pts.map((p) => P.pt(p.xy, 1, h(p.z)))
    const d = lineD(pts)
    const last = out[out.length - 1]
    if (it.t === 'deck') {
      if (last && last.k === 'deck') last.d += d
      else out.push({ k: 'deck', d })
    } else {
      const lo = pts[0]!
      const hi = pts[pts.length - 1]!
      const up = !it.inf && Math.abs(it.rise) >= LEVEL_M
      const mark = it.kind === 'lift' ? null : { at: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2] as XY, deg: (Math.atan2(hi[1] - lo[1], hi[0] - lo[0]) * 180) / Math.PI, up }
      out.push({ k: 'flight', kind: it.kind, d, ways: it.ways, n: it.ways.length, mark })
    }
  }
  return out
}

/** The station walk in plane space: on the ground and decks at their height when tilted, the plan when flat. */
export function projectWalk(pts: readonly WalkPoint[], P: Projector, floor4M: number): XY[] {
  if (P.flat) return pts.map((p) => p.xy)
  return pts.map((p) => P.pt(p.xy, 1, modelZ(p.z, P.s, floor4M)))
}
