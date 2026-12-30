// Visit order (P3-lite, D15): a short walk through the picked to-do items.
// Musts first (wall circles sell out early), then everything else; each tier is
// a nearest-neighbour tour from where you are (or the best start), tidied with
// 2-opt. Distance is straight-line metres in the venue frame, plus a fixed cost
// for changing floor (escalators). Good enough to stop zig-zagging; the full
// walking graph is P3.1.
import type { XY } from './schemas'

/** `approx`: only the hall is known (its centre stands in), so it goes after the exact stops. */
export type Stop = { id: string; xy: XY; floor: number; priority: number; approx?: boolean }
export type Start = { xy: XY; floor: number }
export type RoutePlan = {
  /** Stop ids in visit order. */
  order: string[]
  /** Metres walked to reach each stop from the previous one (or from the start). */
  leg: Map<string, number>
  /** Total metres (from the start when there is one). */
  total: number
  /** Planned from a start position (your mark) rather than the best first stop. */
  fromYou: boolean
}

/** Extra metres for a floor change: walking to an escalator and riding it. */
export const FLOOR_COST = 120

export function cost(a: { xy: XY; floor: number }, b: { xy: XY; floor: number }): number {
  const d = Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1])
  return a.floor === b.floor ? d : d + FLOOR_COST
}

/** Nearest-neighbour tour from `from` (index into pts, or a free start). */
function nearestTour(pts: Stop[], from: Start | number): number[] {
  const used = new Array<boolean>(pts.length).fill(false)
  const out: number[] = []
  let cur: Start
  if (typeof from === 'number') {
    used[from] = true
    out.push(from)
    cur = pts[from]!
  } else cur = from
  while (out.length < pts.length) {
    let best = -1
    let bd = Infinity
    for (let i = 0; i < pts.length; i++) {
      if (used[i]) continue
      const d = cost(cur, pts[i]!)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    used[best] = true
    out.push(best)
    cur = pts[best]!
  }
  return out
}

function tourLength(pts: Stop[], tour: number[], start: Start | null): number {
  let sum = 0
  let prev: Start | null = start
  for (const i of tour) {
    const p = pts[i]!
    if (prev) sum += cost(prev, p)
    prev = p
  }
  return sum
}

/** 2-opt on an open path; the start (if any) is fixed, the end is free. */
function twoOpt(pts: Stop[], tour: number[], start: Start | null): number[] {
  const t = tour.slice()
  const n = t.length
  const at = (k: number): Start | null => (k < 0 ? start : k >= n ? null : pts[t[k]!]!)
  const c = (a: Start | null, b: Start | null) => (a && b ? cost(a, b) : 0)
  for (let pass = 0; pass < 8; pass++) {
    let improved = false
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        // reverse t[i..j]
        const before = c(at(i - 1), at(i)) + c(at(j), at(j + 1))
        const after = c(at(i - 1), at(j)) + c(at(i), at(j + 1))
        if (after < before - 1e-6) {
          for (let a = i, b = j; a < b; a++, b--) [t[a], t[b]] = [t[b]!, t[a]!]
          improved = true
        }
      }
    }
    if (!improved) break
  }
  return t
}

/** Without a start: first stops to sketch a tour from, and how many of those tours to tidy with 2-opt. */
const MAX_SKETCHES = 40
const MAX_TIDIED = 3

function tier(pts: Stop[], start: Start | null): number[] {
  if (pts.length === 0) return []
  if (start) return twoOpt(pts, nearestTour(pts, start), start)
  // No start: sketch a tour from a spread of first stops, and tidy only the
  // shortest few. (Tidying one from every stop froze the app for 10 s or more
  // with 360 stops.) Short lists still try them all.
  const step = Math.max(1, pts.length / MAX_SKETCHES)
  const sketches: { t: number[]; l: number }[] = []
  for (let k = 0; k < pts.length; k += step) {
    const t = nearestTour(pts, Math.floor(k))
    sketches.push({ t, l: tourLength(pts, t, null) })
  }
  sketches.sort((a, b) => a.l - b.l)
  let best: number[] = []
  let bl = Infinity
  for (const { t: sketch } of pts.length <= MAX_SKETCHES ? sketches : sketches.slice(0, MAX_TIDIED)) {
    const t = twoOpt(pts, sketch, null)
    const l = tourLength(pts, t, null)
    if (l < bl - 1e-6) {
      bl = l
      best = t
    }
  }
  return best
}

export function planRoute(stops: Stop[], start: Start | null = null): RoutePlan {
  // Stable input order, so the same list always gives the same route.
  const sorted = stops.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const exact = sorted.filter((s) => !s.approx)
  const musts = exact.filter((s) => s.priority === 1)
  const rest = exact.filter((s) => s.priority !== 1)
  const approx = sorted.filter((s) => s.approx)
  const order: Stop[] = []
  for (const group of [musts, rest, approx]) {
    const last = order.at(-1)
    const from: Start | null = last ?? start
    for (const i of tier(group, from)) order.push(group[i]!)
  }
  const leg = new Map<string, number>()
  let total = 0
  let prev: Start | null = start
  for (const s of order) {
    const d = prev ? cost(prev, s) : 0
    leg.set(s.id, d)
    total += d
    prev = s
  }
  return { order: order.map((s) => s.id), leg, total, fromYou: !!start }
}

/** "~240 m" / "~1.2 km" */
export function walkLabel(m: number): string {
  if (m < 950) return `~${Math.max(10, Math.round(m / 10) * 10)} m`
  return `~${(m / 1000).toFixed(1)} km`
}
