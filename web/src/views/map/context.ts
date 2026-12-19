// The basemap around the venue (roads, water, parks, stations...), turned into SVG
// path strings once per context file. Never rebuilt on pan or zoom: widths that
// depend on zoom are attributes the layer sets from `s`.
import type { XY, VenueContext } from '../../data/schemas'
import type { Bounds } from '../../data/geo'
import { boxesHit, measure, type Box } from './labels'

export type RoadClass = keyof VenueContext['roads']
export type ContextStation = VenueContext['stations'][number]
export type ContextLabel = VenueContext['labels'][number]

export type ContextGeometry = {
  rect: Bounds
  land: string
  water: string
  green: string
  plaza: string
  buildings: string
  roads: Record<RoadClass, string>
  rail: string
  stations: ContextStation[]
  labels: ContextLabel[]
}

const num = (n: number) => String(Math.round(n * 10) / 10)

function ringD(flat: readonly number[], close: boolean): string {
  let d = ''
  for (let i = 0; i + 1 < flat.length; i += 2) d += `${i ? 'L' : 'M'}${num(flat[i]!)} ${num(flat[i + 1]!)}`
  return close ? `${d}Z` : d
}
const polysD = (polys: readonly (readonly number[])[][]) => polys.map((p) => p.map((r) => ringD(r, true)).join('')).join('')
const linesD = (lines: readonly (readonly number[])[]) => lines.map((l) => ringD(l, false)).join('')

export function buildContext(ctx: VenueContext): ContextGeometry {
  const [x0, y0, x1, y1] = ctx.rect
  return {
    rect: { minX: x0, minY: y0, maxX: x1, maxY: y1 },
    land: polysD(ctx.land),
    water: polysD(ctx.water),
    green: polysD(ctx.green),
    plaza: polysD(ctx.plaza),
    buildings: polysD(ctx.buildings),
    roads: {
      major: linesD(ctx.roads.major),
      minor: linesD(ctx.roads.minor),
      service: linesD(ctx.roads.service),
      foot: linesD(ctx.roads.foot),
      deck: linesD(ctx.roads.deck),
    },
    rail: linesD(ctx.rail),
    stations: ctx.stations,
    labels: [...ctx.labels].sort((a, b) => a.rank - b.rank),
  }
}

/**
 * Road widths in metres (real-ish) with a floor in screen px, so roads read as
 * roads when zoomed out and grow like the street they are when zoomed in.
 * Returns user units for the given s (metres per screen px).
 */
const ROAD: Record<RoadClass | 'rail', { m: number; px: number; maxPx: number }> = {
  major: { m: 13, px: 2.6, maxPx: 60 },
  minor: { m: 8, px: 1.8, maxPx: 40 },
  service: { m: 4.5, px: 1, maxPx: 22 },
  foot: { m: 2, px: 0.9, maxPx: 8 },
  deck: { m: 5, px: 2.2, maxPx: 18 },
  rail: { m: 4, px: 2.4, maxPx: 12 },
}
export function roadWidth(cls: RoadClass | 'rail', s: number): number {
  const r = ROAD[cls]
  return Math.min(Math.max(r.m, r.px * s), r.maxPx * s)
}

// ---------------------------------------------------------------- labels

/** Which ranks show at a zoom (s = metres per screen px). */
const RANK_MAX_S: Record<number, number> = { 1: Infinity, 2: 2.8, 3: 1.4 }
export const STATION_FONT = 13
const SUB_FONT = 11
const LM_FONT = 12

/** Label side relative to the station icon: right, left, below, above. */
export type StationSide = 'r' | 'l' | 'b' | 't'
export type PlacedStation = { st: ContextStation; side: StationSide; sub: string }
export type PlacedLabel = { l: ContextLabel; text: string; box: Box }
export type ContextPlacement = { stations: PlacedStation[]; labels: PlacedLabel[]; boxes: Box[] }

const textW = (t: string, px: number) => (measure(t) * px) / 13

/**
 * Constant-size, collision-checked labels: stations first (icon + name + line),
 * then landmarks by rank. Boxes are in world / s px space like the hall labels.
 * `taken` are boxes to keep clear (hall names, pills); `screen` are the screen edges
 * and top bar (pan-dependent, quantised by the caller).
 */
export function placeContextLabels(geo: ContextGeometry, s: number, taken: Box[], screen: Box[], showEntrances: boolean): ContextPlacement {
  const st = placeStations(geo, s, [...taken, ...screen], showEntrances)
  const labels = placeLandmarks(geo, s, [...taken, ...screen, ...st.boxes])
  return { stations: st.stations, labels, boxes: [...st.boxes, ...labels.map((x) => x.box)] }
}

/**
 * Stations: a station tries right, left, below, above (clear of `avoid`) and keeps
 * its icon even when no side fits. Returns the boxes it used (icons, labels,
 * entrances) so the hall count pills can step around them.
 */
export function placeStations(geo: ContextGeometry, s: number, avoid: Box[], showEntrances: boolean): { stations: PlacedStation[]; boxes: Box[] } {
  const boxes: Box[] = [...avoid]
  const own: Box[] = []
  const stations: PlacedStation[] = []
  for (const st of geo.stations) {
    const [ax, ay] = [st.at[0] / s, st.at[1] / s]
    const icon: Box = { x0: ax - 10, y0: ay - 10, x1: ax + 10, y1: ay + 10 }
    const sub = `${st.line.ja}${st.ref ? ` ${st.ref}` : ''}`
    const w = Math.max(textW(st.name.ja, STATION_FONT) * 1.05, textW(sub, SUB_FONT)) + 4
    const tries: [StationSide, Box][] = [
      ['r', { x0: ax + 13, y0: ay - 15, x1: ax + 13 + w, y1: ay + 15 }],
      ['l', { x0: ax - 13 - w, y0: ay - 15, x1: ax - 13, y1: ay + 15 }],
      ['b', { x0: ax - w / 2, y0: ay + 12, x1: ax + w / 2, y1: ay + 42 }],
      ['t', { x0: ax - w / 2, y0: ay - 42, x1: ax + w / 2, y1: ay - 12 }],
    ]
    const pick = tries.find(([, b]) => !boxes.some((o) => boxesHit(o, b)))
    const add = (b: Box) => {
      boxes.push(b)
      own.push(b)
    }
    add(icon)
    if (showEntrances) for (const e of st.entrances) add({ x0: e[0] / s - 4, y0: e[1] / s - 4, x1: e[0] / s + 4, y1: e[1] / s + 4 })
    if (!pick) continue
    add(pick[1])
    stations.push({ st, side: pick[0], sub })
  }
  return { stations, boxes: own }
}

/** Landmark, park and water names by rank, skipped when they would touch anything in `taken`. */
export function placeLandmarks(geo: ContextGeometry, s: number, taken: Box[]): PlacedLabel[] {
  const boxes: Box[] = [...taken]
  const labels: PlacedLabel[] = []
  for (const l of geo.labels) {
    if (s > (RANK_MAX_S[l.rank] ?? 0)) continue
    const text = l.name.ja
    const hw = textW(text, LM_FONT) / 2 + 3
    const box: Box = { x0: l.at[0] / s - hw, y0: l.at[1] / s - 9, x1: l.at[0] / s + hw, y1: l.at[1] / s + 9 }
    if (boxes.some((b) => boxesHit(b, box))) continue
    boxes.push(box)
    labels.push({ l, text, box })
  }
  return labels
}

/** Nearest station or landmark within maxM metres of p (for "Outside · near …"). */
export function nearbyPlace(geo: ContextGeometry | null, p: XY, maxM = 160): string | null {
  if (!geo) return null
  let best: { d: number; name: string } | null = null
  for (const st of geo.stations) {
    const d = Math.hypot(st.at[0] - p[0], st.at[1] - p[1])
    if (d <= maxM && (!best || d < best.d)) best = { d, name: st.name.ja }
  }
  if (best) return best.name
  for (const l of geo.labels) {
    if (l.kind === 'water') continue
    const d = Math.hypot(l.at[0] - p[0], l.at[1] - p[1])
    if (d <= maxM && (!best || d < best.d)) best = { d, name: l.name.ja }
  }
  return best?.name ?? null
}
