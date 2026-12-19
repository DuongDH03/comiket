// "Where am I looking?": what the centre of the view is over (hall, corridor,
// building or outside), for the zone chip shown once hall names give way to
// block letters. Also the East / West / South colour zones used for tints.
import { pointInPolygon } from '../../data/geo'
import type { VenueFeature, XY } from '../../data/schemas'
import type { Floor, HallInfo, VenueModel } from '../../data/venueModel'
import { hallName } from '../../ui/format'

export type Zone = 'east' | 'west' | 'south'

/** Venue zone of a hall or feature id. Comiket's 西南地区 is split into West and South for orientation. */
export function zoneOf(f: Pick<VenueFeature, 'id' | 'zone'>): Zone | null {
  if (f.zone === 'east') return 'east'
  if (f.zone === 'west-south') return /^S\d$/.test(f.id) || f.id.startsWith('south') ? 'south' : 'west'
  return null
}

export type Where = {
  /** Stable identity (for keys and "did it change"). */
  key: string
  zone: Zone | null
  /** Bold part: 東1, West Atrium, Outside. */
  title: string
  /** Quiet part: East Hall 1 · 1F. */
  detail: string
  /** Points to fit when tapped (null: fit the whole venue). */
  fit: XY[] | null
  hall: HallInfo | null
  /** The title is a hall name: show it as a hall stamp on the zone ink. */
  stamp: boolean
}

/** Short English names for the non-hall parts of the venue (the OSM names are long). */
const SHORT: Record<string, string> = {
  'east-galleria': 'Galleria',
  'east-bridge': 'Connecting Bridge',
  'west-atrium': 'West Atrium',
  'west-rooftop': 'West Rooftop',
  'entrance-plaza': 'Entrance Plaza',
  'conference-tower': 'Conference Tower',
  'east-building': 'East Halls',
  'east-new-building': 'East Halls 7–8',
  'west-building': 'West Halls',
  'south-building': 'South Halls',
}

const inside = (f: VenueFeature | HallInfo, p: XY) => !!f.polygon && pointInPolygon(p, f.polygon)

function hallWhere(h: HallInfo, fit: XY[] | null): Where {
  return {
    key: `hall:${h.id}`,
    zone: zoneOf(h),
    title: hallName(h.id),
    detail: `${h.name.en} · ${h.floor}F`,
    fit: h.polygon ?? fit,
    hall: h,
    stamp: true,
  }
}

/** `near` names a station or landmark close to an outside point (context.nearbyPlace). */
export function whereAt(model: VenueModel, p: XY, floor: Floor, near: (p: XY) => string | null = () => null): Where {
  const halls = model.hallsAt(p)
  const here = halls.find((h) => h.floor === floor)
  if (here) return hallWhere(here, null)

  const feats = model.features
  const byId = (id: string) => feats.find((f) => f.id === id)
  const area = feats.find((f) => f.kind === 'area' && (f.level === 4 ? 4 : 1) === floor && inside(f, p))
  if (area) return featureWhere(area, floor)

  // Halls without their own outline: E8 is the New East building minus E7, and
  // the South building holds S1/S2 (1F) and S3/S4 (4F).
  const newEast = byId('east-new-building')
  if (floor === 1 && newEast && inside(newEast, p) && !halls.some((h) => h.id === 'E7')) {
    const e8 = model.halls.get('E8')
    if (e8) return hallWhere(e8, newEast.polygon ?? null)
  }
  const south = byId('south-building')
  if (south && inside(south, p)) {
    const ids = [...model.halls.values()].filter((h) => h.floor === floor && zoneOf(h) === 'south').map((h) => h.id).sort()
    if (ids.length) {
      const a = ids[0]!
      const b = ids[ids.length - 1]!
      return {
        key: `south:${floor}`,
        zone: 'south',
        title: ids.length > 1 ? `${hallName(a)}–${b.slice(1)}` : hallName(a),
        detail: `South Halls ${ids.length > 1 ? `${a.slice(1)}–${b.slice(1)}` : a.slice(1)} · ${floor}F`,
        fit: south.polygon ?? null,
        hall: null,
        stamp: true,
      }
    }
  }

  // A hall on the other floor (you're looking at 4F over 東1): still say where.
  const other = halls[0]
  if (other) return hallWhere(other, null)

  const corridor = feats.find((f) => f.kind === 'corridor' && inside(f, p))
  if (corridor) return featureWhere(corridor, floor)
  const building = feats.find((f) => f.kind === 'building' && inside(f, p))
  if (building) return featureWhere(building, floor)

  const place = near(p)
  return { key: `out:${place ?? ''}`, zone: null, title: 'Outdoors', detail: place ? `near ${place}` : 'around Big Sight', fit: null, hall: null, stamp: false }
}

function featureWhere(f: VenueFeature, floor: Floor): Where {
  const level = f.kind === 'building' ? floor : (f.level ?? floor)
  return {
    key: `f:${f.id}:${level}`,
    zone: zoneOf(f),
    title: SHORT[f.id] ?? f.name.en,
    detail: `${level}F`,
    fit: f.polygon ?? null,
    hall: null,
    stamp: false,
  }
}
