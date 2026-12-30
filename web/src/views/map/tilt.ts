// The tilted (2.5D) map, D19: an orthographic camera pitched by t degrees, looking
// north. Every floor is a flat plane, so a floor's plane is an affine image of the
// map: x stays, y is scaled by cos t, and a floor h metres up moves up by h·sin t.
// The viewBox works in that "plane" space (see usePanZoom), relative to the
// current floor, so the current floor needs no offset at all and everything that
// works on it (taps, long-press, the callout, the zone chip) stays exact.
//
// Heights are a diagram, not a scale model: they're set in screen px (times s,
// metres per px), so 4F always floats clearly above 1F, at every zoom.
import { pointInPolygon } from '../../data/geo'
import type { XY } from '../../data/schemas'
import type { Floor, HallInfo, VenueModel } from '../../data/venueModel'
import type { ContextGeometry } from './context'
import { hallKind, type Geometry } from './geometry'
import { zoneOf, type Zone } from './zone'

/** The tilt the 3D button goes to, degrees. */
export const TILT_3D = 50

/** Heights in screen px (before the tilt's sine shortens them). */
export const HEIGHT_PX = {
  /** The 4F plane above 1F. */
  floor4: 64,
  /** 1F hall walls: low, open-topped, so the floor inside stays readable. */
  wall: 9,
  /** The 4F slab's printed edge. */
  slab: 5,
} as const

export type Projector = {
  /** Tilt, degrees; c = cos t, sn = sin t. */
  t: number
  c: number
  sn: number
  /** t = 0: every helper is the identity (and returns its input). */
  flat: boolean
  /** Metres per screen px (quantised zoom). */
  s: number
  /** The floor whose plane the view is on. */
  floor: Floor
  /** Height in metres of floor fl's plane above the current floor's plane. */
  dz: (fl: Floor) => number
  /** World point on floor fl (default: the current one), h metres above that floor -> plane space. */
  pt: (p: XY, fl?: Floor, h?: number) => XY
  /** SVG transform from world to plane space for floor fl (+h metres); undefined when flat. */
  matrix: (fl: Floor, h?: number) => string | undefined
}

/**
 * Heights shrink a little when zoomed far out (s from 0.75 to 2.2 m/px: 100% to
 * 55%), where the buildings are only a few dozen px and full-height blocks would
 * bury the zone stamps.
 */
export const heightScale = (s: number) => Math.min(1, Math.max(0.55, 1 - ((s - 0.75) / (2.2 - 0.75)) * 0.45))
/** A HEIGHT_PX height in metres at s metres per px. */
export const heightM = (key: keyof typeof HEIGHT_PX, s: number) => HEIGHT_PX[key] * heightScale(s) * s
/** Height of a floor's plane above ground, metres, at s metres per px. */
export const floorZ = (fl: Floor, s: number) => (fl === 4 ? heightM('floor4', s) : 0)

export function makeProjector(t: number, s: number, floor: Floor): Projector {
  const rad = (t * Math.PI) / 180
  const c = t ? Math.cos(rad) : 1
  const sn = t ? Math.sin(rad) : 0
  const flat = !t
  const dz = (fl: Floor) => (flat ? 0 : floorZ(fl, s) - floorZ(floor, s))
  return {
    t,
    c,
    sn,
    flat,
    s,
    floor,
    dz,
    pt: (p, fl = floor, h = 0) => (flat ? p : [p[0], p[1] * c - (dz(fl) + h) * sn]),
    matrix: (fl, h = 0) => (flat ? undefined : `matrix(1 0 0 ${c.toFixed(5)} 0 ${(-(dz(fl) + h) * sn).toFixed(3)})`),
  }
}

// ---------------------------------------------------------------- extrusion

/** Shoelace area: positive when the ring runs counter-clockwise in (x, y) maths terms. */
export function signedArea(poly: readonly XY[]): number {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!
    const q = poly[(i + 1) % poly.length]!
    a += p[0] * q[1] - q[0] * p[1]
  }
  return a / 2
}

export type Faces = { front: XY[][]; back: XY[][] }

/**
 * The walls of a polygon on floor fl, from h0 to h1 metres above it, as quads in
 * plane space. Front: the outer side faces the camera (the wall faces south).
 * Back: north-facing walls, whose inner side shows over an open top. Walls running
 * exactly north-south are seen edge-on and skipped.
 */
export function wallFaces(poly: readonly XY[], P: Projector, fl: Floor, h0: number, h1: number): Faces {
  const out: Faces = { front: [], back: [] }
  if (P.flat || poly.length < 3) return out
  const ccw = signedArea(poly) > 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!
    const q = poly[(i + 1) % poly.length]!
    const ex = q[0] - p[0]
    if (Math.abs(ex) < 1e-9) continue
    // Outward normal's y: right of the edge for a ccw ring, left for a cw one.
    const ny = ccw ? -ex : ex
    const quad: XY[] = [P.pt(p, fl, h0), P.pt(q, fl, h0), P.pt(q, fl, h1), P.pt(p, fl, h1)]
    ;(ny > 0 ? out.front : out.back).push(quad)
  }
  return out
}

const r2 = (n: number) => Math.round(n * 100) / 100
/** Closed rings in plane space as one path. */
export const ringsD = (rings: readonly (readonly XY[])[]) =>
  rings.map((q) => `M${q.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z`).join('')

// ---------------------------------------------------------------- the stack

/** A footprint drawn as a block: a hall, a 4F area, or a building standing in for halls OSM has no outline for. */
export type Block = { id: string; poly: XY[]; zone: Zone | null; approx: boolean }
export type Stack = {
  /** 1F halls (open-topped low walls). */
  lower: Block[]
  /** 4F plates: halls, areas, and stand-ins, which also get a riser down to the ground. */
  upper: Block[]
  /** Stand-in plates on 4F (buildings), drawn under the 4F halls and areas. */
  standIns: Block[]
}

/** Closed and unused halls get neutral walls, so the open ones stand out. */
const isOpen = (h: HallInfo) => !['closed', 'unused'].includes(hallKind(h))

/**
 * Which footprints rise. Halls with an outline use it; 4F halls without one
 * (S3/S4) use the building their anchor is in, marked approximate (the 2D map
 * already lets the South building stand in for S1-S4). Data-driven: a future
 * event or venue only changes the inputs.
 */
export function buildStack(model: VenueModel): Stack {
  const buildings = model.features.filter((f) => f.kind === 'building' && f.polygon)
  const stack: Stack = { lower: [], upper: [], standIns: [] }
  const standIn = new Map<string, Block>()
  for (const h of model.halls.values()) {
    if (h.polygon) {
      ;(h.floor === 4 ? stack.upper : stack.lower).push({ id: h.id, poly: h.polygon, zone: isOpen(h) ? zoneOf(h) : null, approx: false })
      continue
    }
    // Outline-less 1F halls (E8, S1/S2) get no walls: a whole building's outline
    // would wrap halls that have their own. Upstairs, the building rises to 4F (its
    // riser covers 1F as well).
    const a = h.anchor
    const b = h.floor === 4 && a ? buildings.find((f) => pointInPolygon(a, f.polygon!)) : undefined
    if (b && !standIn.has(b.id)) standIn.set(b.id, { id: b.id, poly: b.polygon!, zone: zoneOf(b), approx: true })
  }
  for (const f of model.features)
    if (f.kind === 'area' && f.level === 4 && f.polygon) stack.upper.push({ id: f.id, poly: f.polygon, zone: zoneOf(f), approx: false })
  stack.standIns.push(...standIn.values())
  stack.upper.push(...standIn.values())
  return stack
}

/** The front-left corner (smallest x - y) of a group of blocks: where the floor tag hangs. */
export function frontLeft(blocks: readonly Block[]): XY | null {
  let best: XY | null = null
  for (const b of blocks) for (const p of b.poly) if (!best || p[0] - p[1] < best[0] - best[1]) best = p
  return best
}

// ---------------------------------------------------------------- projected copies for drawing

/** Hall, zone and area label anchors in plane space (each on its own floor). */
export function projectGeometry(g: Geometry, P: Projector): Geometry {
  if (P.flat) return g
  return {
    ...g,
    labels: g.labels.map((l) => ({ ...l, at: P.pt(l.at, l.floor) })),
    zoneLabels: g.zoneLabels.map((l) => ({ ...l, at: P.pt(l.at, l.floor) })),
    areas: g.areas.map((a) => ({ ...a, at: P.pt(a.at, a.floor) })),
  }
}

/** Station and landmark positions in plane space (on the ground). */
export function projectContext(g: ContextGeometry, P: Projector): ContextGeometry {
  if (P.flat) return g
  return {
    ...g,
    stations: g.stations.map((st) => ({ ...st, at: P.pt(st.at, 1), entrances: st.entrances.map((e) => P.pt(e, 1)) })),
    labels: g.labels.map((l) => ({ ...l, at: P.pt(l.at, 1) })),
  }
}

/** Points with a floor -> runs in plane space: on the current floor, and the rest (other floor, and the hops between). */
export function routeRuns(pts: readonly { xy: XY; floor: Floor }[], P: Projector): { on: XY[][]; off: XY[][] } {
  const on: XY[][] = []
  const off: XY[][] = []
  let cur: XY[] = []
  let curFloor: Floor | null = null
  const flush = () => {
    if (cur.length > 1) (curFloor === P.floor ? on : off).push(cur)
  }
  for (const p of pts) {
    const q = P.pt(p.xy, p.floor)
    if (p.floor !== curFloor) {
      flush()
      const last = cur[cur.length - 1]
      if (last) off.push([last, q])
      cur = []
      curFloor = p.floor
    }
    cur.push(q)
  }
  flush()
  return { on, off }
}
