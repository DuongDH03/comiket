// Coordinate helpers. Local frame: x = metres east, y = metres south (SVG-style),
// same formulas as tools/venue/build_venue.py:to_local (keep in sync, see geo.test.ts).
import type { Frame, Venue, XY } from './schemas'

export function toLocal(lat: number, lng: number, f: Venue['frame']): XY {
  return [(lng - f.origin.lng) * f.mPerDegLng, (f.origin.lat - lat) * f.mPerDegLat]
}

/** Point in hall-relative (u,v) ∈ [0,1]² -> local metres. */
export function uvToXY(frame: Frame, u: number, v: number): XY {
  const a = (frame.angleDeg * Math.PI) / 180
  const U: XY = [Math.cos(a), Math.sin(a)]
  const V: XY = [-Math.sin(a), Math.cos(a)]
  return [
    frame.origin[0] + u * frame.w * U[0] + v * frame.h * V[0],
    frame.origin[1] + u * frame.w * U[1] + v * frame.h * V[1],
  ]
}

/** Inverse of uvToXY (used by the P2 editor and tests). */
export function xyToUV(frame: Frame, p: XY): XY {
  const a = (frame.angleDeg * Math.PI) / 180
  const dx = p[0] - frame.origin[0]
  const dy = p[1] - frame.origin[1]
  return [(dx * Math.cos(a) + dy * Math.sin(a)) / frame.w, (-dx * Math.sin(a) + dy * Math.cos(a)) / frame.h]
}

export function pointInPolygon(p: XY, poly: readonly XY[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!
    const [xj, yj] = poly[j]!
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function dist(a: XY, b: XY): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

/** Distance from p to the polygon boundary (0 if inside). */
export function distToPolygon(p: XY, poly: readonly XY[]): number {
  if (pointInPolygon(p, poly)) return 0
  let best = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]!
    const b = poly[i]!
    const vx = b[0] - a[0]
    const vy = b[1] - a[1]
    const len2 = vx * vx + vy * vy || 1
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2))
    best = Math.min(best, dist(p, [a[0] + t * vx, a[1] + t * vy]))
  }
  return best
}

export type Bounds = { minX: number; minY: number; maxX: number; maxY: number }

export function boundsOf(points: Iterable<XY>): Bounds {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of points) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return { minX, minY, maxX, maxY }
}
