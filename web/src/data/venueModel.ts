// Derived, render-ready view of venue + event: halls with floor, use, anchor
// points (incl. honest fallbacks for halls OSM doesn't have yet) and lookups.
import { boundsOf, pointInPolygon, type Bounds } from './geo'
import type { EventInfo, Frame, HallUse, LayoutFile, Venue, VenueFeature, XY } from './schemas'

export type Floor = 1 | 4

export type HallInfo = {
  id: string
  name: VenueFeature['name']
  floor: Floor
  zone: VenueFeature['zone']
  polygon: XY[] | null
  frame: Frame | null
  /** Where badges/hall-level markers go. Null only if we know nothing. */
  anchor: XY | null
  /** true when the anchor/shape is an estimate (no OSM polygon). */
  approx: boolean
  use: HallUse[]
  note?: string
}

export type BadgeGroup = { key: string; halls: string[]; at: XY; floor: Floor; label: string; approx: boolean }

export type VenueModel = {
  venue: Venue
  event: EventInfo
  halls: Map<string, HallInfo>
  features: VenueFeature[]
  bounds: Bounds
  hallsAt: (p: XY) => HallInfo[]
  badgeGroups: (floor: Floor) => BadgeGroup[]
  frameOf: (hall: string, layout?: LayoutFile | null) => Frame | null
}

const feat = (v: Venue, id: string) => v.features.find((f) => f.id === id)

function weightedRemainder(outer: VenueFeature | undefined, inner: VenueFeature | undefined): XY | null {
  // Centroid of (outer minus inner) from area-weighted centroids.
  if (!outer?.centroid || !inner?.centroid || !outer.areaM2 || !inner.areaM2) return null
  const rest = outer.areaM2 - inner.areaM2
  if (rest <= 0) return null
  return [
    (outer.centroid[0] * outer.areaM2 - inner.centroid[0] * inner.areaM2) / rest,
    (outer.centroid[1] * outer.areaM2 - inner.centroid[1] * inner.areaM2) / rest,
  ]
}

/**
 * A point well inside the polygon for labels/badges. The area centroid can fall
 * outside L-shaped halls (W1/W2 wrap around the atrium), so if it does, take the
 * interior grid point farthest from the boundary.
 */
export function labelPoint(poly: readonly XY[], centroid: XY | null | undefined): XY {
  if (centroid && pointInPolygon(centroid, poly)) return centroid
  const b = boundsOf(poly)
  let best: XY = centroid ?? [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2]
  let bestD = -1
  const N = 24
  for (let i = 1; i < N; i++)
    for (let j = 1; j < N; j++) {
      const p: XY = [b.minX + ((b.maxX - b.minX) * i) / N, b.minY + ((b.maxY - b.minY) * j) / N]
      if (!pointInPolygon(p, poly)) continue
      const d = -distToPolygonEdge(p, poly)
      if (-d > bestD) {
        bestD = -d
        best = p
      }
    }
  return best
}

function distToPolygonEdge(p: XY, poly: readonly XY[]): number {
  let best = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]!
    const c = poly[i]!
    const vx = c[0] - a[0]
    const vy = c[1] - a[1]
    const len2 = vx * vx + vy * vy || 1
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2))
    best = Math.min(best, Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy)))
  }
  return best
}

export function buildVenueModel(venue: Venue, event: EventInfo): VenueModel {
  const useOf = new Map(event.halls.map((h) => [h.hall, h]))
  const halls = new Map<string, HallInfo>()

  const south = feat(venue, 'south-building')
  // E8 = New East building minus E7 (area-weighted). S1-S4 have no split yet:
  // anchor them all on the South building and group their badges per floor.
  const fallbackAnchor: Record<string, XY | null> = {
    E8: weightedRemainder(feat(venue, 'east-new-building'), feat(venue, 'E7')),
    S1: south?.centroid ?? null,
    S2: south?.centroid ?? null,
    S3: south?.centroid ?? null,
    S4: south?.centroid ?? null,
  }

  for (const f of venue.features) {
    if (f.kind !== 'hall') continue
    const floor: Floor = f.level === 4 ? 4 : 1
    const ev = useOf.get(f.id)
    const polygon = f.polygon ?? null
    halls.set(f.id, {
      id: f.id,
      name: f.name,
      floor,
      zone: f.zone,
      polygon,
      frame: f.frame ?? null,
      anchor: polygon ? labelPoint(polygon, f.centroid) : (fallbackAnchor[f.id] ?? null),
      approx: !polygon,
      use: ev?.use ?? [],
      note: ev?.note ?? f.note,
    })
  }

  const all: XY[] = []
  for (const f of venue.features) {
    if (f.polygon) all.push(...f.polygon)
    if (f.point) all.push(f.point)
  }
  const bounds = boundsOf(all)

  const hallsAt = (p: XY) =>
    [...halls.values()].filter((h) => h.polygon && pointInPolygon(p, h.polygon)).sort((a, b) => a.floor - b.floor)

  const badgeGroups = (floor: Floor): BadgeGroup[] => {
    const groups: BadgeGroup[] = []
    const southOnFloor = [...halls.values()].filter((h) => h.floor === floor && h.zone === 'west-south' && h.approx)
    for (const h of halls.values()) {
      if (h.floor !== floor || !h.anchor || southOnFloor.includes(h)) continue
      groups.push({ key: h.id, halls: [h.id], at: h.anchor, floor, label: h.id, approx: h.approx })
    }
    if (southOnFloor.length && southOnFloor[0]?.anchor) {
      const ids = southOnFloor.map((h) => h.id).sort()
      groups.push({
        key: ids.join('+'),
        halls: ids,
        at: southOnFloor[0].anchor,
        floor,
        label: ids.length > 1 ? `${ids[0]}–${ids[ids.length - 1]!.slice(1)}` : ids[0]!,
        approx: true,
      })
    }
    return groups
  }

  const frameOf = (hall: string, layout?: LayoutFile | null) => halls.get(hall)?.frame ?? layout?.hallFrames[hall] ?? null

  return { venue, event, halls, features: venue.features, bounds, hallsAt, badgeGroups, frameOf }
}
