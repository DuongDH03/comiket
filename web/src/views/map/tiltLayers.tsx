// SVG layers that only exist on the tilted map (D19). Heights follow the zoom (s),
// so these re-render on zoom steps and tilt changes, never on a pan.
import { memo, useMemo } from 'react'
import type { Priority, XY } from '../../data/schemas'
import type { Floor } from '../../data/venueModel'
import { at, PRI_CLASS } from './constants'
import { boxesHit, type Box } from './labels'
import type { Geometry, Islands } from './geometry'
import { BaseLayer, IslandLayer } from './layers'
import { floorZ, frontLeft, heightM, ringsD, wallFaces, type Block, type Projector, type Stack } from './tilt'
import type { Zone } from './zone'

const ZONES: (Zone | null)[] = ['east', 'west', 'south', null]
const zc = (z: Zone | null) => (z ? ` zone-${z}` : '')

/**
 * Rings of many blocks merged into one path per zone and kind (a dozen elements
 * instead of hundreds). `each` returns the block's rings by kind.
 */
function byZone<K extends string>(blocks: readonly Block[], kinds: readonly K[], each: (b: Block) => Partial<Record<K, XY[][]>>) {
  return ZONES.map((zone) => {
    const acc = Object.fromEntries(kinds.map((k) => [k, [] as XY[][]])) as Record<K, XY[][]>
    for (const b of blocks) {
      if (b.zone !== zone) continue
      const f = each(b)
      for (const k of kinds) acc[k].push(...(f[k] ?? []))
    }
    const d = Object.fromEntries(kinds.map((k) => [k, ringsD(acc[k])])) as Record<K, string>
    return { zone, d }
  }).filter((z) => kinds.some((k) => z.d[k]))
}

/**
 * 1F halls as open-topped trays: low walls in the zone ink, printed over the floor
 * like a second riso pass (translucent, so the islands behind still show), with
 * the rim drawn as a line. The far (north) walls show their inner side.
 */
export const LowerWalls = memo(function LowerWalls({ stack, P, off }: { stack: Stack; P: Projector; off: boolean }) {
  const zones = useMemo(() => {
    const h = heightM('wall', P.s)
    return byZone(stack.lower, ['back', 'front', 'rim', 'dashed'] as const, (b) => {
      const { front, back } = wallFaces(b.poly, P, 1, 0, h)
      const rim = [b.poly.map((p) => P.pt(p, 1, h))]
      return b.approx ? { front, back, dashed: rim } : { front, back, rim }
    })
  }, [stack, P])
  return (
    <g className={`mv-walls${off ? ' off' : ''}`} aria-hidden="true">
      {zones.map(({ zone, d }) => (
        <g key={zone ?? 'none'} className={`mv-wz${zc(zone)}`}>
          {d.back && <path className="mv-wall-back" d={d.back} />}
          {d.front && <path className="mv-wall-front" d={d.front} />}
          {d.rim && <path className="mv-wall-rim" d={d.rim} />}
          {/* No outline in OSM: the rim is dashed, like every approximate thing. */}
          {d.dashed && <path className="mv-wall-rim approx" d={d.dashed} strokeWidth={1.5 * P.s} strokeDasharray={`${(4 * P.s).toFixed(2)} ${(3 * P.s).toFixed(2)}`} />}
        </g>
      ))}
    </g>
  )
})

/**
 * 4F: a translucent riser from the ground up to the 4F plane (so you see what it
 * stands on), the slab's solid printed edge, then the plate itself with its halls,
 * areas and booths. Off (viewing 1F): lighter, so 1F reads through it.
 */
export const UpperFloor = memo(function UpperFloor(props: { stack: Stack; geo: Geometry; islands: Islands; P: Projector; off: boolean }) {
  const { stack, geo, islands, P, off } = props
  const zones = useMemo(() => {
    const top = floorZ(4, P.s)
    const slab = heightM('slab', P.s)
    // Heights are from the ground plane (1F); only the faces towards the camera show.
    return byZone(stack.upper, ['riser', 'slab'] as const, (b) => ({
      riser: wallFaces(b.poly, P, 1, 0, top - slab).front,
      slab: wallFaces(b.poly, P, 1, top - slab, top).front,
    }))
  }, [stack, P])
  return (
    <g className={`mv-up${off ? ' off' : ''}`} aria-hidden="true">
      {zones.map(({ zone, d }) => (
        <g key={zone ?? 'none'} className={`mv-wz${zc(zone)}`}>
          {d.riser && <path className="mv-riser" d={d.riser} />}
          {d.slab && <path className="mv-slab" d={d.slab} />}
        </g>
      ))}
      <g className="mv-plate" transform={P.matrix(4)}>
        {/* A building standing in for halls with no outline: dashed, like every approximate thing. */}
        {stack.standIns.map((b) => (
          <path
            key={b.id}
            className={`mv-standin${zc(b.zone)}`}
            d={ringsD([b.poly])}
            strokeWidth={(1.5 * P.s).toFixed(2)}
            strokeDasharray={`${(4 * P.s).toFixed(2)} ${(3 * P.s).toFixed(2)}`}
          />
        ))}
        <BaseLayer geo={geo} floor={4} ground={false} />
        <IslandLayer islands={islands} floor={4} />
      </g>
    </g>
  )
})

/**
 * "4F" tags hanging off the front-left corner of each 4F group (one per zone):
 * they say what the floating plate is, and tapping one goes to that floor.
 */
export const FloorTags = memo(function FloorTags(props: {
  stack: Stack
  P: Projector
  current: Floor
  /** Hall stamps and pills (world / s px): a tag takes the first side of its corner clear of them. */
  avoid: Box[]
}) {
  const { stack, P, current, avoid } = props
  const tags = useMemo(() => {
    const out: { key: string; xy: XY; zone: Zone | null; dx: number; dy: number }[] = []
    for (const zone of ZONES) {
      const corner = frontLeft(stack.upper.filter((b) => b.zone === zone))
      if (!corner) continue
      const xy = P.pt(corner, 4)
      const [ax, ay] = [xy[0] / P.s, xy[1] / P.s]
      // Tag rect offsets (px) from the corner: left of it, below, right, above; then
      // the same a step further out (a hall stamp can sit right on the corner).
      const sides = [0, 26].flatMap((r): [number, number][] => [[-36 - r, -10], [-15, 6 + r], [6 + r, -10], [-15, -26 - r]])
      const box = ([dx, dy]: [number, number]): Box => ({ x0: ax + dx - 2, y0: ay + dy - 2, x1: ax + dx + 32, y1: ay + dy + 22 })
      const side = sides.find((sd) => !avoid.some((b) => boxesHit(b, box(sd)))) ?? sides[0]!
      out.push({ key: zone ?? 'none', xy, zone, dx: side[0], dy: side[1] })
    }
    return out
  }, [stack, P, avoid])
  return (
    // A shortcut for touch only: the floor buttons are the accessible way to switch.
    <g className="mv-ftags" aria-hidden="true">
      {tags.map((t) => (
        <g key={t.key} transform={at(t.xy, P.s)} className={`mv-ftag${zc(t.zone)}`} data-floor={current === 4 ? undefined : 4}>
          <rect className="mv-hit" x={t.dx - 9} y={t.dy - 12} width={48} height={44} />
          <rect className="mv-ftag-bg" x={t.dx} y={t.dy} width={30} height={20} rx={6} />
          <text className="mv-ftag-txt" x={t.dx + 15} y={t.dy + 10} textAnchor="middle" dy="0.36em">
            4F
          </text>
        </g>
      ))}
    </g>
  )
})

export type OffDot = { id: string; xy: XY; pri: Priority; done: boolean }
/** Exact-spot targets on the other floor: small, quiet dots on their plate (not tappable). */
export const OffFloorDots = memo(function OffFloorDots({ dots, s }: { dots: OffDot[]; s: number }) {
  if (!dots.length) return null
  return (
    <g className="mv-offdots" aria-hidden="true">
      {dots.map((d) => (
        <g key={d.id} transform={at(d.xy, s)} className={`mk-${PRI_CLASS[d.pri]}${d.done ? ' done' : ''}`}>
          <circle className="mv-ring" r={4.5} />
          <circle className="mv-fill" r={3.2} />
        </g>
      ))}
    </g>
  )
})
