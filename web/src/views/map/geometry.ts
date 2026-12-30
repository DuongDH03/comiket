// Render-ready geometry for the map, built once per venue/layout (never on pan/zoom).
// Everything is in venue metres (x east, y south).
import { boundsOf, uvToXY, type Bounds } from '../../data/geo'
import type { LayoutFile, XY } from '../../data/schemas'
import { labelPoint, type Floor, type HallInfo, type VenueModel } from '../../data/venueModel'
import { hallName } from '../../ui/format'
import { rowInk, type RowInk } from './rowInk'
import { zoneOf, type Zone } from './zone'

export type Shape = { id: string; d: string; zone: Zone | null }
export type HallKind = 'circles' | 'corporate' | 'cosplay' | 'closed' | 'unused'
export type HallShape = Shape & { floor: Floor; kind: HallKind }
export type AreaShape = Shape & { floor: Floor; label: string; at: XY }
export type HallLabel = { key: string; at: XY; floor: Floor; text: string; sub: string | null; kind: HallKind; approx: boolean; zone: Zone | null }
export type Geometry = {
  buildings: Shape[]
  corridors: Shape[]
  areas: AreaShape[]
  halls: HallShape[]
  labels: HallLabel[]
  /** Zoomed far out: one label per zone and floor (東 EAST) at the mean of its hall anchors. */
  zoneLabels: HallLabel[]
  /** The "fit all" frame: buildings + halls + the two access stations (venue `station` points). */
  home: Bounds
}

/** Room west of the stations for their icon and the start of a label, metres. */
const STATION_PAD_M = 40

const ZONE_TEXT: Record<Zone, [string, string]> = { east: ['東', 'East'], west: ['西', 'West'], south: ['南', 'South'] }

function zoneLabels(model: VenueModel): HallLabel[] {
  const acc = new Map<string, { zone: Zone; floor: Floor; pts: XY[] }>()
  for (const h of model.halls.values()) {
    const zone = zoneOf(h)
    if (!zone || !h.anchor) continue
    const key = `zone:${zone}:${h.floor}`
    const a = acc.get(key) ?? { zone, floor: h.floor, pts: [] }
    a.pts.push(h.anchor)
    acc.set(key, a)
  }
  return [...acc].map(([key, a]) => ({
    key,
    at: [r1(a.pts.reduce((t, p) => t + p[0], 0) / a.pts.length), r1(a.pts.reduce((t, p) => t + p[1], 0) / a.pts.length)] as XY,
    floor: a.floor,
    text: ZONE_TEXT[a.zone][0],
    sub: ZONE_TEXT[a.zone][1],
    kind: 'circles' as const,
    approx: false,
    zone: a.zone,
  }))
}

const USE_CAPTION: Record<HallKind, string | null> = {
  circles: null,
  corporate: 'Corporate',
  cosplay: 'Cosplay',
  closed: 'Closed',
  unused: null,
}

export const r1 = (n: number) => Math.round(n * 10) / 10
export const pathOf = (poly: readonly XY[]) => `M${poly.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`
const floorOfLevel = (level: number | null | undefined): Floor => (level === 4 ? 4 : 1)

export function hallKind(h: Pick<HallInfo, 'use'>): HallKind {
  if (!h.use.length) return 'unused'
  if (h.use.includes('closed')) return 'closed'
  return h.use[0] ?? 'unused'
}

/** One label per anchor: approx halls sharing a fallback anchor (S1+S2) merge into "~南1–2". */
function hallLabels(model: VenueModel): HallLabel[] {
  const groups = new Map<string, HallInfo[]>()
  for (const h of model.halls.values()) {
    if (!h.anchor) continue
    const key = `${h.floor}:${h.anchor[0]},${h.anchor[1]}`
    groups.set(key, [...(groups.get(key) ?? []), h])
  }
  const out: HallLabel[] = []
  for (const [key, hs] of groups) {
    hs.sort((a, b) => a.id.localeCompare(b.id))
    const first = hs[0]!
    const last = hs[hs.length - 1]!
    const name = hs.length > 1 ? `${hallName(first.id)}–${last.id.slice(1)}` : hallName(first.id)
    const kinds = [...new Set(hs.map(hallKind))]
    const kind = kinds.length === 1 ? kinds[0]! : 'circles'
    out.push({
      key,
      at: first.anchor!,
      floor: first.floor,
      text: first.approx ? `~${name}` : name,
      sub: kinds.length === 1 ? USE_CAPTION[kind] : null,
      kind,
      approx: first.approx,
      zone: zoneOf(first),
    })
  }
  return out
}

export function buildGeometry(model: VenueModel): Geometry {
  const g: Omit<Geometry, 'home'> = { buildings: [], corridors: [], areas: [], halls: [], labels: hallLabels(model), zoneLabels: zoneLabels(model) }
  const homePts: XY[] = []
  for (const f of model.features) {
    if (f.kind === 'station' && f.point) homePts.push(f.point, [f.point[0] - STATION_PAD_M, f.point[1]])
    if (!f.polygon) continue
    const d = pathOf(f.polygon)
    const zone = zoneOf(f)
    if (f.kind === 'building') {
      g.buildings.push({ id: f.id, d, zone })
      homePts.push(...f.polygon)
    } else if (f.kind === 'corridor') g.corridors.push({ id: f.id, d, zone })
    else if (f.kind === 'area')
      g.areas.push({ id: f.id, d, zone, floor: floorOfLevel(f.level), label: f.name.ja, at: labelPoint(f.polygon, f.centroid) })
  }
  for (const h of model.halls.values()) {
    if (!h.polygon) continue // approx halls (E8, S1-S4): label only, no invented shape
    g.halls.push({ id: h.id, d: pathOf(h.polygon), floor: h.floor, kind: hallKind(h), zone: zoneOf(h) })
    homePts.push(...h.polygon)
  }
  return { ...g, home: homePts.length ? boundsOf(homePts) : model.bounds }
}

// ---------------------------------------------------------------- islands

/** A filled bar (one run of spaces) as a rotated rect, in metres. */
export type Bar = { x: number; y: number; w: number; h: number; angle: number; cx: number; cy: number }
export type Island = { key: string; floor: Floor; ink: RowInk; bars: Bar[] }
export type BlockLabel = { key: string; floor: Floor; text: string; ink: RowInk; at: XY }
export type Islands = { islands: Island[]; labels: BlockLabel[] }

/** Back-to-back desks are ~1.8 m deep plus chairs' edge: draw islands 2.2 m wide. */
export const ISLAND_WIDTH_M = 2.2
const DEFAULT_CELL_M = 1.8
/** A single row of desks along a wall. */
const WALL_ROW_M = 1.4

/**
 * Each run of spaces becomes one filled, slightly rounded bar. Block letters go at
 * the block centre (the cross aisle); wall blocks (ア/A) wrap the perimeter, so
 * their letter is repeated at each wall group instead.
 */
export function buildIslands(layout: LayoutFile | null, model: VenueModel): Islands {
  const islands: Island[] = []
  const labels: BlockLabel[] = []
  if (!layout) return { islands, labels }
  for (const b of layout.blocks) {
    const frame = model.frameOf(b.hall, layout)
    const hall = model.halls.get(b.hall)
    if (!frame || !hall) continue
    const ends = b.runs.map((r) => ({ r, A: uvToXY(frame, r.a[0], r.a[1]), B: uvToXY(frame, r.b[0], r.b[1]) }))
    // Cell pitch from the longest run (single-cell runs have no length of their own).
    let pitch = DEFAULT_CELL_M
    let blockAngle = frame.angleDeg + 90
    let bestN = 0
    for (const { r, A, B } of ends) {
      const n = Math.abs(r.to - r.from)
      if (n > bestN) {
        bestN = n
        pitch = Math.hypot(B[0] - A[0], B[1] - A[1]) / n
        blockAngle = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI
      }
    }
    const bars: Bar[] = []
    const mids: XY[] = []
    // Single-cell runs have no direction: borrow it from the nearest run that has one
    // (wall blocks turn corners, so the block's main direction can be wrong there).
    const own = ends.map(({ r, A, B }) =>
      r.to !== r.from && (A[0] !== B[0] || A[1] !== B[1]) ? (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI : null,
    )
    const angleAt = (i: number) => {
      for (let k = 0; k < own.length; k++) {
        const a = own[i - k] ?? own[i + k]
        if (a != null) return a
      }
      return blockAngle
    }
    // The two faces of one island are two parallel runs ~2.7 m apart (numbers go
    // down one side and back up the other). Merge each facing pair into one bar
    // centred between them; unpaired runs (wall rows) get a narrower bar of their own.
    const used = new Set<number>()
    for (const [i, { A, B }] of ends.entries()) {
      mids.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2])
      if (used.has(i)) continue
      used.add(i)
      const rad = (angleAt(i) * Math.PI) / 180
      const d: XY = [Math.cos(rad), Math.sin(rad)]
      const n: XY = [-d[1], d[0]]
      const o = A
      const along = (p: XY) => (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1]
      const across = (p: XY) => (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1]
      let lo = Math.min(along(A), along(B))
      let hi = Math.max(along(A), along(B))
      let off = 0
      let paired = false
      for (const [j, e] of ends.entries()) {
        if (used.has(j)) continue
        const sep = (across(e.A) + across(e.B)) / 2
        const skew = Math.abs(across(e.A) - across(e.B))
        const jlo = Math.min(along(e.A), along(e.B))
        const jhi = Math.max(along(e.A), along(e.B))
        const overlap = Math.min(hi, jhi) - Math.max(lo, jlo)
        if (Math.abs(sep) < 0.8 || Math.abs(sep) > 4 || skew > 0.8 || overlap < -0.5) continue
        used.add(j)
        lo = Math.min(lo, jlo)
        hi = Math.max(hi, jhi)
        off = sep / 2
        paired = true
        break
      }
      const L = hi - lo + pitch // half a cell beyond the first and last cell centre
      const W = paired ? ISLAND_WIDTH_M : WALL_ROW_M
      const t = (lo + hi) / 2
      const cx = o[0] + d[0] * t + n[0] * off
      const cy = o[1] + d[1] * t + n[1] * off
      bars.push({ x: r1(cx - L / 2), y: r1(cy - W / 2), w: r1(L), h: W, angle: r1(angleAt(i)), cx: r1(cx), cy: r1(cy) })
    }
    const ink = rowInk(b.block)
    islands.push({ key: `${b.hall}-${b.block}`, floor: hall.floor, ink, bars })
    const centre: XY = [mids.reduce((s, m) => s + m[0], 0) / mids.length, mids.reduce((s, m) => s + m[1], 0) / mids.length]
    const near = mids.some((m) => Math.hypot(m[0] - centre[0], m[1] - centre[1]) < 15)
    if (near) labels.push({ key: `${b.hall}-${b.block}`, floor: hall.floor, text: b.block, ink, at: centre })
    else mids.forEach((m, i) => labels.push({ key: `${b.hall}-${b.block}-${i}`, floor: hall.floor, text: b.block, ink, at: m }))
  }
  // Corporate booths (P2.0c): one rotated rectangle each, inset a little so
  // neighbouring booths read as separate stands.
  for (const bo of layout.booths) {
    const frame = model.frameOf(bo.hall, layout)
    const hall = model.halls.get(bo.hall)
    if (!frame || !hall) continue
    const [u, v, w, h] = bo.rect
    const [cx, cy] = uvToXY(frame, u + w / 2, v + h / 2)
    const bw = Math.max(1, w * frame.w - BOOTH_GAP_M)
    const bh = Math.max(1, h * frame.h - BOOTH_GAP_M)
    islands.push({
      key: `booth-${bo.no}`,
      floor: hall.floor,
      ink: 'booth',
      bars: [{ x: r1(cx - bw / 2), y: r1(cy - bh / 2), w: r1(bw), h: r1(bh), angle: Math.round(frame.angleDeg * 10) / 10, cx: r1(cx), cy: r1(cy) }],
    })
  }
  return { islands, labels }
}
/** Gap between neighbouring corporate booths, so each reads as its own stand. */
const BOOTH_GAP_M = 0.6

/**
 * Nearest space to a world point, as "コ-60" (for "You: 東1 コ-60"). Only when the
 * point is within a few metres of an island; null otherwise.
 */
export function nearestSpace(layout: LayoutFile | null, model: VenueModel, hall: string, p: XY, maxM = 4): string | null {
  if (!layout) return null
  const frame = model.frameOf(hall, layout)
  if (!frame) return null
  let best: { d: number; text: string } | null = null
  for (const b of layout.blocks) {
    if (b.hall !== hall) continue
    for (const r of b.runs) {
      const A = uvToXY(frame, r.a[0], r.a[1])
      const B = uvToXY(frame, r.b[0], r.b[1])
      const vx = B[0] - A[0]
      const vy = B[1] - A[1]
      const len2 = vx * vx + vy * vy
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((p[0] - A[0]) * vx + (p[1] - A[1]) * vy) / len2)) : 0
      const d = Math.hypot(p[0] - (A[0] + t * vx), p[1] - (A[1] + t * vy))
      if (d > maxM || (best && d >= best.d)) continue
      const n = Math.round(r.from + t * (r.to - r.from))
      best = { d, text: `${b.block}-${String(n).padStart(2, '0')}` }
    }
  }
  return best?.text ?? null
}
