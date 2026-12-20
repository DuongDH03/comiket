// The walk in from a station (D20): shortest path over the OSM walking network in
// the access file (footways, decks, streets, steps, escalators, lifts), timed for
// a crowd. Pure, so it's tested without the map.
import type { AccessFile, WalkKind, XY } from './schemas'

/** Crowd walking speed on the flat, m/s (event-day queues move about this fast). */
export const WALK_MPS = 1.0
/** Up or down crowded stairs, m/s along the flight. */
export const STAIRS_MPS = 0.45
/** Escalator: ride speed along it (m/s) plus a queue at the foot (s). */
export const ESCALATOR = { mps: 0.5, queueS: 20 }
/** Lift: wait plus ride (s per metre of rise). */
export const LIFT = { waitS: 60, sPerM: 1 }
/** Streets cost a little more than mapped footways (crossings, kerbs) when choosing, not in the time shown. */
const ROAD_COST = 1.2

type Edge = { to: number; way: number; secs: number; cost: number; len: number }
export type WalkGraph = { a: AccessFile; adj: Edge[][] }

const P3 = (a: AccessFile, i: number): [number, number, number] => [a.nodes[3 * i]!, a.nodes[3 * i + 1]!, a.nodes[3 * i + 2]!]

/** Seconds to cross one edge of this kind (len: plan metres, rise: metres up or down). */
export function edgeSecs(kind: WalkKind, len: number, rise: number): number {
  const along = Math.hypot(len, rise)
  if (kind === 'steps') return along / STAIRS_MPS
  if (kind === 'esc') return along / ESCALATOR.mps + ESCALATOR.queueS
  if (kind === 'lift') return LIFT.waitS + rise * LIFT.sPerM
  return len / WALK_MPS
}

export function buildWalkGraph(a: AccessFile): WalkGraph {
  const adj: Edge[][] = Array.from({ length: a.nodes.length / 3 }, () => [])
  a.ways.forEach((w, wi) => {
    // An escalator or lift's whole run counts once (its queue / wait isn't per vertex).
    const whole = w.k === 'esc' || w.k === 'lift'
    const pairs: [number, number][] = whole ? [[w.n[0]!, w.n[w.n.length - 1]!]] : w.n.slice(1).map((b, i) => [w.n[i]!, b])
    for (const [i, j] of pairs) {
      const p = P3(a, i)
      const q = P3(a, j)
      const len = whole ? w.n.slice(1).reduce((s, b, k) => s + Math.hypot(a.nodes[3 * b]! - a.nodes[3 * w.n[k]!]!, a.nodes[3 * b + 1]! - a.nodes[3 * w.n[k]! + 1]!), 0) : Math.hypot(q[0] - p[0], q[1] - p[1])
      const secs = edgeSecs(w.k, len, Math.abs(q[2] - p[2]))
      const cost = secs * (w.k === 'road' ? ROAD_COST : 1)
      adj[i]!.push({ to: j, way: wi, secs, cost, len })
      adj[j]!.push({ to: i, way: wi, secs, cost, len })
    }
  })
  return { a, adj }
}

/** One point of the walk. `kind`: the way leading to it (the first is 'foot'); `d`: plan metres from the start; `inf`: its height is inferred, not tagged. */
export type WalkPoint = { xy: XY; z: number; kind: WalkKind; d: number; inf: boolean }
export type FlightKind = Extract<WalkKind, 'steps' | 'esc' | 'lift'>
/**
 * A level change on the walk (D23): a flight of stairs (consecutive steps ways
 * count once), an escalator or a lift. Numbered in walking order: the map badge,
 * the card's chips and the elevation strip all say "1↑", "2↓".
 */
export type WalkFlight = {
  n: number
  kind: FlightKind
  /** Which way the walker goes, when the data says so. null: unknown (the height change is inferred, or the ends are level). */
  dir: 'up' | 'down' | null
  /** Indices into `pts`: where the walker steps on, and off. */
  i0: number
  i1: number
  /** The access-file ways it uses (to light them on the 3D model). */
  ways: number[]
}
export type WalkRoute = {
  start: string
  goal: string
  stepFree: boolean
  pts: WalkPoint[]
  secs: number
  metres: number
  /** Flights of stairs, escalators and lifts, counted from `flights`. */
  stairs: number
  escalators: number
  lifts: number
  flights: WalkFlight[]
}

/** A rise smaller than this (m) is no direction at all. */
const LEVEL_M = 0.5

/** A tiny binary heap on [cost, node]. */
function heapPush(h: [number, number][], v: [number, number]) {
  h.push(v)
  let i = h.length - 1
  while (i > 0) {
    const p = (i - 1) >> 1
    if (h[p]![0] <= h[i]![0]) break
    ;[h[p], h[i]] = [h[i]!, h[p]!]
    i = p
  }
}
function heapPop(h: [number, number][]): [number, number] | undefined {
  const top = h[0]
  const last = h.pop()
  if (!h.length || !last) return top
  h[0] = last
  let i = 0
  for (;;) {
    const l = 2 * i + 1
    const r = l + 1
    let m = i
    if (l < h.length && h[l]![0] < h[m]![0]) m = l
    if (r < h.length && h[r]![0] < h[m]![0]) m = r
    if (m === i) break
    ;[h[m], h[i]] = [h[i]!, h[m]!]
    i = m
  }
  return top
}

/**
 * Fastest walk from any exit of station `startId` to the first node of goal
 * `goalId`. stepFree: no stairs (escalators, lifts and ramps are fine).
 */
export function walkRoute(g: WalkGraph, startId: string, goalId: string, stepFree = false): WalkRoute | null {
  const { a, adj } = g
  const start = a.starts.find((s) => s.id === startId)
  const goal = a.goals.find((x) => x.id === goalId)
  if (!start || !goal) return null
  const goals = new Set(goal.nodes)
  const n = adj.length
  const dist = new Float64Array(n).fill(Infinity)
  const prev = new Int32Array(n).fill(-1)
  const prevEdge: (Edge | null)[] = new Array<Edge | null>(n).fill(null)
  const heap: [number, number][] = []
  for (const s of start.nodes) {
    dist[s] = 0
    heapPush(heap, [0, s])
  }
  let end = -1
  for (let top = heapPop(heap); top; top = heapPop(heap)) {
    const [d, u] = top
    if (d > dist[u]!) continue
    if (goals.has(u)) {
      end = u
      break
    }
    for (const e of adj[u]!) {
      if (stepFree && a.ways[e.way]!.k === 'steps') continue
      const nd = d + e.cost
      if (nd < dist[e.to]!) {
        dist[e.to] = nd
        prev[e.to] = u
        prevEdge[e.to] = e
        heapPush(heap, [nd, e.to])
      }
    }
  }
  if (end < 0) return null

  const nodes: number[] = []
  const edges: Edge[] = []
  for (let u = end; u >= 0; u = prev[u]!) {
    nodes.push(u)
    const e = prevEdge[u]
    if (e) edges.push(e)
  }
  nodes.reverse()
  edges.reverse()

  const inferred = new Set(a.inferred)
  const pts: WalkPoint[] = []
  const flights: WalkFlight[] = []
  let secs = 0
  let metres = 0
  nodes.forEach((u, i) => {
    const e = i ? edges[i - 1]! : null
    const w = e ? a.ways[e.way]! : null
    const kind: WalkKind = w ? w.k : 'foot'
    if (e && w) {
      secs += e.secs
      metres += e.len
      if (kind === 'steps' || kind === 'esc' || kind === 'lift') {
        const last = flights[flights.length - 1]
        // Consecutive ways of one kind are one flight (a staircase mapped in pieces).
        if (last && last.kind === kind && last.i1 === i - 1) {
          last.i1 = i
          if (!last.ways.includes(e.way)) last.ways.push(e.way)
        } else flights.push({ n: flights.length + 1, kind, dir: null, i0: i - 1, i1: i, ways: [e.way] })
      }
    }
    const [x, y, z] = P3(a, u)
    pts.push({ xy: [x, y], z, kind, d: metres, inf: inferred.has(u) })
  })
  for (const f of flights) {
    const rise = pts[f.i1]!.z - pts[f.i0]!.z
    const guessed = f.ways.some((w) => a.ways[w]!.inf)
    f.dir = guessed || Math.abs(rise) < LEVEL_M ? null : rise > 0 ? 'up' : 'down'
  }
  const count = (k: FlightKind) => flights.filter((f) => f.kind === k).length
  return { start: startId, goal: goalId, stepFree, pts, secs, metres, stairs: count('steps'), escalators: count('esc'), lifts: count('lift'), flights }
}

/** The walk seen from the side (D23): `x` is the share of the walk's length done (0..1), `z` metres up. */
export type WalkProfile = {
  /** Top of the height axis: at least one deck storey, so a flat walk stays on the ground. */
  zMax: number
  /** `guess`: the rise from the previous point is inferred (drawn dashed, like every estimate). */
  pts: { x: number; z: number; guess: boolean }[]
  flights: (Pick<WalkFlight, 'n' | 'kind' | 'dir'> & { x0: number; x1: number; z0: number; z1: number })[]
}

export function walkProfile(r: Pick<WalkRoute, 'pts' | 'flights' | 'metres'>, deckM: number): WalkProfile {
  const x = (d: number) => (r.metres > 0 ? Math.min(1, d / r.metres) : 0)
  const pts = r.pts.map((p, i) => ({ x: x(p.d), z: p.z, guess: i > 0 && (p.inf || r.pts[i - 1]!.inf) }))
  return {
    zMax: Math.max(deckM, ...r.pts.map((p) => p.z)),
    pts,
    flights: r.flights.map((f) => ({ n: f.n, kind: f.kind, dir: f.dir, x0: pts[f.i0]!.x, x1: pts[f.i1]!.x, z0: pts[f.i0]!.z, z1: pts[f.i1]!.z })),
  }
}

/** "~9 min" (never under a minute). */
export const walkMinutes = (r: Pick<WalkRoute, 'secs'>) => `~${Math.max(1, Math.round(r.secs / 60))} min`

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** What the walk asks of your legs: "2 sets of stairs", "1 escalator · 1 lift", "no stairs". */
export function walkEffort(r: Pick<WalkRoute, 'stairs' | 'escalators' | 'lifts'>): string {
  const parts: string[] = []
  if (r.stairs) parts.push(plural(r.stairs, 'set of stairs', 'sets of stairs'))
  if (r.escalators) parts.push(plural(r.escalators, 'escalator'))
  if (r.lifts) parts.push(plural(r.lifts, 'lift'))
  return parts.length ? parts.join(' · ') : 'no stairs'
}

/** "~9 min · 2 sets of stairs" */
export const walkSummary = (r: WalkRoute) => `${walkMinutes(r)} · ${walkEffort(r)}`

/** The stairs-free alternative, when it differs from the fastest walk (null when the fastest already has no stairs, or there is none). */
export function stepFreeAlternative(g: WalkGraph, r: WalkRoute): WalkRoute | null {
  if (!r.stairs) return null
  return walkRoute(g, r.start, r.goal, true)
}
