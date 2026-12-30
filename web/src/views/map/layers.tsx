// SVG layers of the map. Static layers are memoised on geometry + floor and never
// re-render on pan; constant-screen-size layers also take `s` (metres per screen
// px, quantised by the caller) and re-render only on real zoom steps.
import { memo, useMemo, type KeyboardEvent } from 'react'
import type { Priority, XY } from '../../data/schemas'
import type { Floor } from '../../data/venueModel'
import { PRIORITY_LABEL } from '../../ui/format'
import { r1, type Geometry, type Islands } from './geometry'
import { roadWidth, type ContextGeometry, type ContextPlacement, type RoadClass, type StationSide } from './context'
import type { RowInk } from './rowInk'
import { at, AV_CLIP_ID, HALL_PX, hallTier, HATCH_ID, PRI_CLASS, Z } from './constants'
import {
  boxesHit,
  hallLabelBoxes,
  LABEL_FONT_PX,
  measure,
  nameHalf,
  pillW,
  PILL_H,
  placeLabels,
  shownHallLabels,
  stampLayout,
  stampText,
  type Box,
  type PillPlace,
} from './labels'

// ---------------------------------------------------------------- surroundings

const zc = (z: string | null) => (z ? ` zone-${z}` : '')

/**
 * The basemap under the venue: water, land, parks, buildings, roads, the elevated
 * Yurikamome. One path per class (thousands of points, a dozen elements); only the
 * stroke widths follow the zoom.
 */
export const ContextLayer = memo(function ContextLayer({ geo, s }: { geo: ContextGeometry; s: number }) {
  const { rect: r } = geo
  const w = (c: RoadClass | 'rail') => roadWidth(c, s)
  // Casings: a hairline in px either side of the fill.
  const cw = (c: RoadClass) => (w(c) + 1.6 * s).toFixed(2)
  return (
    <g className="mv-ctx" aria-hidden="true">
      <rect className="cx-water" x={r.minX} y={r.minY} width={r.maxX - r.minX} height={r.maxY - r.minY} />
      <path className="cx-land" d={geo.land} />
      <path className="cx-green" d={geo.green} />
      <path className="cx-water" d={geo.water} />
      <path className="cx-plaza" d={geo.plaza} />
      {/* Footpaths are a web of thin lines from afar: only once the streets have room. */}
      {s <= Z.footpaths && <path className="cx-foot" d={geo.roads.foot} strokeWidth={w('foot').toFixed(2)} />}
      <g className="cx-case">
        <path d={geo.roads.service} strokeWidth={cw('service')} />
        <path d={geo.roads.minor} strokeWidth={cw('minor')} />
        <path d={geo.roads.major} strokeWidth={cw('major')} />
      </g>
      <path className="cx-road" d={geo.roads.service} strokeWidth={w('service').toFixed(2)} />
      <path className="cx-road" d={geo.roads.minor} strokeWidth={w('minor').toFixed(2)} />
      <path className="cx-road-major" d={geo.roads.major} strokeWidth={w('major').toFixed(2)} />
      <path className="cx-building" d={geo.buildings} />
      <path className="cx-deck" d={geo.roads.deck} strokeWidth={w('deck').toFixed(2)} />
      <path className="cx-rail-case" d={geo.rail} strokeWidth={(w('rail') + 3 * s).toFixed(2)} />
      <path className="cx-rail" d={geo.rail} strokeWidth={w('rail').toFixed(2)} />
    </g>
  )
})

/** Train glyph for station icons, in px around (0,0). */
const TRAIN =
  'M-3.5 -4.5h7a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-7a1.5 1.5 0 0 1-1.5-1.5v-4.5a1.5 1.5 0 0 1 1.5-1.5ZM-5 -0.8h10M-2.6 3l-1.6 2.6M2.6 3l1.6 2.6'

/** Name baseline (x, y) and anchor per label side; the line name sits 13.5 px below. */
const STATION_TEXT: Record<StationSide, [number, number, 'start' | 'end' | 'middle']> = {
  r: [14, -2.5, 'start'],
  l: [-14, -2.5, 'end'],
  b: [0, 25, 'middle'],
  t: [0, -27, 'middle'],
}

/** Stations (icon, name, line) and landmark names: constant size, placed by placeContextLabels. */
export const ContextLabelLayer = memo(function ContextLabelLayer(props: {
  placed: ContextPlacement
  geo: ContextGeometry
  s: number
  showEntrances: boolean
  /** Stations with a walk to the halls: tapping one opens it (a transparent 44 px hit area). */
  walkable?: readonly string[]
}) {
  const { placed, geo, s, showEntrances, walkable } = props
  return (
    <g className="mv-ctx-labels" aria-hidden="true">
      {placed.labels.map(({ l, text }) => (
        <g key={l.id} transform={at(l.at, s)}>
          <text className={`cx-lbl cx-lbl-${l.kind}`} textAnchor="middle" dy="0.35em">
            {text}
          </text>
        </g>
      ))}
      {showEntrances &&
        geo.stations.flatMap((st) =>
          st.entrances.map((e, i) => (
            <g key={`${st.id}-e${i}`} transform={at(e, s)}>
              <circle className="cx-exit" r={3.5} />
            </g>
          )),
        )}
      {geo.stations.map((st) => {
        const p = placed.stations.find((x) => x.st.id === st.id)
        const [x, y, anchor] = p ? STATION_TEXT[p.side] : STATION_TEXT.r
        return (
          <g key={st.id} transform={at(st.at, s)} className="cx-stn" data-station={walkable?.includes(st.id) ? st.id : undefined}>
            {walkable?.includes(st.id) && <rect className="mv-hit cx-stn-hit" x={-22} y={-22} width={44} height={44} />}
            <rect className="cx-stn-ic" x={-9} y={-9} width={18} height={18} rx={5} />
            <path className="cx-stn-glyph" d={TRAIN} />
            {p && (
              <text className="cx-stn-lbl" textAnchor={anchor}>
                <tspan className="cx-stn-name" x={x} y={y}>
                  {st.name.ja}
                </tspan>
                <tspan className="cx-stn-sub" x={x} y={y + 13.5}>
                  {p.sub}
                </tspan>
              </text>
            )}
          </g>
        )
      })}
    </g>
  )
})

// ---------------------------------------------------------------- static

/** ground=false (the tilted map's 4F plane): only this floor's areas and halls, no buildings or corridors. */
export const BaseLayer = memo(function BaseLayer({ geo, floor, ground = true }: { geo: Geometry; floor: Floor; ground?: boolean }) {
  return (
    <g aria-hidden="true">
      {ground &&
        geo.buildings.map((b) => (
          <path key={b.id} d={b.d} className={`mv-building${zc(b.zone)}`} />
        ))}
      {ground &&
        geo.corridors.map((c) => (
          <path key={c.id} d={c.d} className="mv-corridor" />
        ))}
      {geo.areas
        .filter((a) => a.floor === floor)
        .map((a) => (
          <path key={a.id} d={a.d} className="mv-area" />
        ))}
      {geo.halls
        .filter((h) => h.floor === floor)
        .map((h) => (
          <g key={h.id}>
            <path d={h.d} className={`mv-hall hall-${h.kind}${zc(h.zone)}`} />
            {h.kind === 'closed' && <path d={h.d} className="mv-hatch" fill={`url(#${HATCH_ID})`} />}
          </g>
        ))}
    </g>
  )
})

const inkClass = (ink: RowInk) => (ink ? `ink-${ink}` : undefined)

/** Islands are world-sized filled bars (≈2.2 m wide), so they re-render only on floor/layout change. */
export const IslandLayer = memo(function IslandLayer({ islands, floor }: { islands: Islands; floor: Floor }) {
  return (
    <g className="mv-islands" aria-hidden="true">
      {islands.islands
        .filter((i) => i.floor === floor)
        .flatMap((i) =>
          i.bars.map((b, j) => (
            <rect
              key={`${i.key}-${j}`}
              className={inkClass(i.ink)}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={0.7}
              transform={b.angle ? `rotate(${b.angle} ${b.cx} ${b.cy})` : undefined}
            />
          )),
        )}
    </g>
  )
})

/**
 * Halls and areas on the other floor: faint dashed outlines. Dashes are sized from
 * s in user units (non-scaling-stroke dashes differ between engines).
 */
export const GhostLayer = memo(function GhostLayer({ geo, floor, s }: { geo: Geometry; floor: Floor; s: number }) {
  const dash = `${(4 * s).toFixed(2)} ${(4 * s).toFixed(2)}`
  return (
    <g className="mv-ghosts" aria-hidden="true">
      {[...geo.areas, ...geo.halls]
        .filter((x) => x.floor !== floor)
        .map((x) => (
          <path key={x.id} d={x.d} className="mv-ghost" strokeWidth={s} strokeDasharray={dash} />
        ))}
    </g>
  )
})

// ---------------------------------------------------------------- labels

export const LabelLayer = memo(function LabelLayer(props: {
  geo: Geometry
  floor: Floor
  s: number
  /** Anchors that carry a count pill: their use caption is dropped, except Corporate (its floor has no tint, D30). */
  pilled: Set<string>
  /** Boxes the area labels (屋上展示場) must keep clear of: pills; hall names are added here. */
  pillBoxes: Box[]
}) {
  const { geo, floor, s, pilled, pillBoxes } = props
  // Bigger hall names as you zoom in; once inside a hall they become a quiet watermark.
  const tier = hallTier(s)
  const px = HALL_PX[tier]
  const shown = useMemo(() => shownHallLabels(geo, floor, tier, pilled), [geo, floor, tier, pilled])
  const areas = useMemo(() => {
    // Area labels are the least important text: drop one that would touch a hall label or a pill.
    const taken = [...hallLabelBoxes(geo, floor, s, pilled), ...pillBoxes]
    return geo.areas.filter((a) => {
      if (a.floor !== floor) return false
      const hw = (measure(a.label) * 12) / LABEL_FONT_PX / 2 + 2
      const box = { x0: a.at[0] / s - hw, y0: a.at[1] / s - 8, x1: a.at[0] / s + hw, y1: a.at[1] / s + 8 }
      if (taken.some((b) => boxesHit(b, box))) return false
      taken.push(box)
      return true
    })
  }, [geo, floor, s, pilled, pillBoxes])
  return (
    <g className={`mv-labels tier-${tier}`} aria-hidden="true">
      {areas.map((a) => (
        <g key={a.id} transform={at(a.at, s)}>
          <text className="mv-area-lbl" textAnchor="middle" dy="0.35em">
            {a.label}
          </text>
        </g>
      ))}
      {/* Inside a hall, block letters and markers take over (the zone chip names the hall). */}
      {/* Hall stamps: 東1 printed on its zone ink (dashed plate: approximate, no outline). */}
      {shown.map((l) => {
        const { h, cy, subY } = stampLayout(px, !!l.sub)
        const half = nameHalf(l.text, px)
        return (
          <g
            key={l.key}
            transform={at(l.at, s)}
            className={`mv-hl hl-${l.kind}${l.approx ? ' approx' : ''}${zc(l.zone)}${tier === 'zones' ? ' is-zone' : ''}`}
          >
            <rect className="mv-hl-plate" x={-half} y={cy - h / 2} width={2 * half} height={h} rx={Math.min(6, h / 4)} />
            <text className="mv-hl-name" textAnchor="middle" y={cy} dy="0.36em" fontSize={px}>
              {stampText(l.text)}
            </text>
            {l.sub && (
              <text className="mv-hl-sub" textAnchor="middle" y={subY} dy="0.35em">
                {l.sub}
              </text>
            )}
          </g>
        )
      })}
    </g>
  )
})

/** Block letters as small signs in their rows' ink, at constant screen size (the caller passes them only when zoomed in enough, deduped). */
export const BlockLabelLayer = memo(function BlockLabelLayer({ labels, s }: { labels: Islands['labels']; s: number }) {
  if (!labels.length) return null
  return (
    <g className="mv-blocks" aria-hidden="true">
      {labels.map((l) => (
        <g key={l.key} transform={at(l.at, s)}>
          <rect className={`mv-blk-plate ${inkClass(l.ink) ?? ''}`} x={-10} y={-10} width={20} height={20} rx={5} />
          <text className="mv-blk" textAnchor="middle" dy="0.35em">
            {l.text}
          </text>
        </g>
      ))}
    </g>
  )
})

// ---------------------------------------------------------------- targets

export type Marker = {
  id: string
  xy: XY
  pri: Priority
  done: boolean
  approx: boolean
  name: string
  code: string
  hall: string | null
  /** Profile picture URL, set only when zoomed in far enough for avatar markers. */
  avatar?: string | null
}
/** A hall count pill. zoom: tapping zooms into the hall (it holds exact markers) instead of opening the list sheet. */
export type Badge = {
  key: string
  at: XY
  label: string
  halls: string[]
  todo: number
  total: number
  must: boolean
  approx: boolean
  zoom: boolean
  /** The hall label at this anchor, so the pill can sit beside it instead of on it. */
  name: string
}

const activate = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    fn()
  }
}

/** Check mark for done markers, in px around (0,0). */
const TICK = 'M-2.6 0.1 -0.8 1.9 2.7 -1.7'

function MarkerDot({ m, size }: { m: Marker; size: 'compact' | 'normal' | 'selected' }) {
  if (m.done) {
    const R = size === 'compact' ? 3.5 : size === 'selected' ? 9 : 6
    return (
      <>
        <circle className="mv-sh1" r={R + 2} cy={1} />
        <circle className="mv-ring" r={R + 1.5} />
        <circle className="mv-fill" r={R} />
        {size !== 'compact' && <path className="mv-tick" d={TICK} transform={`scale(${R / 4.5})`} />}
      </>
    )
  }
  const R = size === 'compact' ? 4.5 : size === 'selected' ? 11 : 8
  const ring = size === 'compact' ? 1.5 : size === 'selected' ? 3 : 2.5
  if (m.avatar && size !== 'compact') {
    // Photo inside a priority-coloured ring (22 px; 28 selected) with a white keyline
    // outside, so it lifts off any hall tint. The fill under the photo shows if it fails.
    const P = size === 'selected' ? 11 : 8.5
    return (
      <>
        <circle className="mv-sh2" r={P + 6} cy={2} />
        <circle className="mv-sh1" r={P + 4} cy={1} />
        <circle className="mv-ring" r={P + 4} />
        <circle className="mv-fill" r={P + 2.5} />
        <circle className="mv-av-bg" r={P} />
        <image
          className="mv-av"
          href={m.avatar}
          x={-P}
          y={-P}
          width={2 * P}
          height={2 * P}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${AV_CLIP_ID})`}
        />
      </>
    )
  }
  return (
    <>
      {size !== 'compact' && <circle className="mv-sh2" r={R + ring + 2.5} cy={2} />}
      <circle className="mv-sh1" r={R + ring + 0.5} cy={1} />
      <circle className="mv-ring" r={R + ring} />
      <circle className="mv-fill" r={R} />
      {m.approx && size !== 'compact' && <circle className="mv-approx" r={R - 2.5} />}
    </>
  )
}

/** Markers and hall count pills. Taps route via data-* through usePanZoom's onTap. */
export const TargetLayer = memo(function TargetLayer(props: {
  markers: Marker[]
  badges: Badge[]
  /** Where each pill sits relative to its anchor (from placePills). */
  pillAt: Map<string, PillPlace>
  s: number
  selected: string | null
  onMarker: (id: string) => void
  onBadge: (key: string) => void
}) {
  const { markers, badges, pillAt, s, selected, onMarker, onBadge } = props
  const compact = s > Z.dots

  // Paint order: done, maybe → must, then the selected one on top.
  const ordered = useMemo(() => {
    const sel = markers.find((m) => m.id === selected)
    return sel ? [...markers.filter((m) => m !== sel), sel] : markers
  }, [markers, selected])

  return (
    <g>
      {badges.map((b) => {
        const text = b.todo > 0 ? String(b.todo) : '✓'
        const dotW = b.must && b.todo > 0 ? 12 : 0
        const w = pillW(b)
        const { x0, cy } = pillAt.get(b.key) ?? { x0: -w / 2, cy: -24 }
        return (
          <g
            key={b.key}
            transform={at(b.at, s)}
            className={`mv-badge${b.todo ? '' : ' done'}${b.approx ? ' approx' : ''}`}
            data-badge={b.key}
            role="button"
            tabIndex={0}
            aria-label={`${b.label}: ${b.todo} to do of ${b.total}${b.zoom ? '. Zoom in' : ', place in hall unknown'}`}
            onKeyDown={activate(() => onBadge(b.key))}
          >
            <rect className="mv-hit" x={x0 - Math.max(0, (52 - w) / 2) - 4} y={cy - 23} width={Math.max(52, w + 8)} height={46} />
            <rect className="mv-badge-bg" x={x0} y={cy - PILL_H / 2} width={w} height={PILL_H} rx={PILL_H / 2} />
            {dotW > 0 && <circle className="mv-badge-dot" cx={x0 + 12} cy={cy} r={4} />}
            <text className="mv-badge-txt" x={x0 + w / 2 + dotW / 2} textAnchor="middle" y={cy} dy="0.35em">
              {text}
            </text>
          </g>
        )
      })}
      {ordered.map((m) => {
        const size = m.id === selected ? 'selected' : compact ? 'compact' : 'normal'
        return (
          <g
            key={m.id}
            transform={at(m.xy, s)}
            className={`mv-mk mk-${PRI_CLASS[m.pri]}${m.done ? ' done' : ''}${m.approx ? ' approx' : ''}${size === 'selected' ? ' sel' : ''}`}
            data-target={m.id}
            role="button"
            tabIndex={0}
            aria-label={`${m.name}, ${m.code}, ${PRIORITY_LABEL[m.pri]}${m.done ? ', done' : ''}`}
            aria-pressed={m.id === selected}
            onKeyDown={activate(() => onMarker(m.id))}
          >
            <circle className="mv-hit" r={23} />
            <MarkerDot m={m} size={size} />
          </g>
        )
      })}
    </g>
  )
})

/**
 * Name labels beside markers (greedy, collision-avoiding). Separate from TargetLayer
 * because it also depends on the viewport edges (`edges`, quantised by the caller):
 * a label takes the on-screen side or is skipped, never drawn off the edge.
 */
export const NameLayer = memo(function NameLayer(props: {
  markers: Marker[]
  s: number
  selected: string | null
  /** Block letters shown on this floor: name labels keep clear of them. */
  blocks: Islands['labels']
  /** Extra boxes to keep clear of (viewport edges, the control stack), world / s px. */
  reserved: Box[]
}) {
  const { markers, s, selected, blocks, reserved } = props
  const labels = useMemo(() => {
    const sel = selected ? markers.find((m) => m.id === selected) : undefined
    // Keep the selected marker's callout area clear (it sits above the marker).
    const keep: Box[] = [...reserved]
    if (sel) keep.push({ x0: sel.xy[0] / s - 110, y0: sel.xy[1] / s - 74, x1: sel.xy[0] / s + 110, y1: sel.xy[1] / s + 14 })
    for (const b of blocks) keep.push({ x0: b.at[0] / s - 8, y0: b.at[1] / s - 9, x1: b.at[0] / s + 8, y1: b.at[1] / s + 9 })
    const placed = placeLabels(
      markers.filter((m) => m.id !== selected),
      s,
      10.5,
      keep,
    )
    return new Map(placed.map((p) => [p.id, p]))
  }, [markers, s, selected, blocks, reserved])

  return (
    <g className="mv-names" aria-hidden="true">
      {markers.map((m) => {
        const l = labels.get(m.id)
        if (!l) return null
        const r = l.side === 'r'
        return (
          <g key={m.id} transform={at(m.xy, s)}>
            <text className="mv-name" x={r ? 14 : -14} dy="0.35em" textAnchor={r ? 'start' : 'end'} fontSize={LABEL_FONT_PX}>
              {l.text}
            </text>
          </g>
        )
      })}
    </g>
  )
})

// ---------------------------------------------------------------- you

/** Teardrop pin with its tip at (0,0), in px. */
const PIN = 'M0 0C-3-7-10-11-10-19A10 10 0 1 1 10-19C10-11 3-7 0 0Z'

export function MePin({ xy, s, faint, label }: { xy: XY; s: number; faint?: boolean; label?: string }) {
  return (
    <g transform={at(xy, s)} className={`mv-me${faint ? ' faint' : ''}`} aria-hidden="true">
      <ellipse className="mv-me-shadow" rx={5} ry={2} />
      <path d={PIN} className="mv-me-key" />
      <path d={PIN} className="mv-me-pin" />
      <circle cy={-19} r={3.8} className="mv-me-eye" />
      {label && (
        <text className="mv-me-txt" x={14} y={-19} dy="0.35em">
          {label}
        </text>
      )}
    </g>
  )
}

export function GpsDot({ xy, s, stale }: { xy: XY; s: number; stale: boolean }) {
  return (
    <g transform={at(xy, s)} className={`mv-gps${stale ? ' stale' : ''}`} aria-hidden="true">
      <circle r={11} cy={1} className="mv-gps-sh" />
      <circle r={10} className="mv-gps-ring" />
      <circle r={7} className="mv-gps-dot" />
    </g>
  )
}

/** The planned walk (D15): a dotted riso-blue trail through the stops on this floor. */
export const RouteLine = memo(function RouteLine({ segments, s, faint }: { segments: XY[][]; s: number; faint?: boolean }) {
  return (
    <g className={`mv-route${faint ? ' faint' : ''}`} aria-hidden="true">
      {segments.map((seg, i) => (
        <polyline
          key={i}
          points={seg.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')}
          strokeWidth={3.5 * s}
          strokeDasharray={`${0.01 * s} ${7 * s}`}
        />
      ))}
    </g>
  )
})

/** A friend's shared spot: a blue teardrop with their initial, and their name. */
export function FriendPin({ id, xy, s, initial, label, faint }: { id: string; xy: XY; s: number; initial: string; label: string; faint?: boolean }) {
  return (
    <g transform={at(xy, s)} className={`mv-fr${faint ? ' faint' : ''}`} data-friend={id} aria-hidden="true">
      {/* 44 px hit area around the pin head */}
      <circle className="mv-fr-hit" cy={-17} r={22} />
      <ellipse className="mv-me-shadow" rx={5} ry={2} />
      <path d={PIN} className="mv-me-key" />
      <path d={PIN} className="mv-fr-pin" />
      <text className="mv-fr-ini" y={-19} dy="0.36em" textAnchor="middle">
        {initial}
      </text>
      <text className="mv-me-txt mv-fr-txt" x={14} y={-19} dy="0.35em">
        {label}
      </text>
    </g>
  )
}
