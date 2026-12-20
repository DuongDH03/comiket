// SVG layers for the 3D model and the station walk (D20, D23). Like the other
// tilt layers they re-render on a zoom step or a tilt change, never on a pan.
import { memo, useMemo } from 'react'
import type { XY } from '../../data/schemas'
import type { WalkFlight } from '../../data/walk'
import { at } from './constants'
import { roadWidth } from './context'
import { GLYPH_D, glyphOf, placeChips } from './flightGlyph'
import { r1 } from './geometry'
import { projectModel, type ModelItem } from './model3d'
import type { Projector } from './tilt'

/**
 * The buildings, decks and flights, in painter's order. Volumes print in two wall
 * tones (west faces lit, east in shade) under a roof, with hairline edges, like
 * an architect's massing model. Decks are raised ribbons. Each flight is one
 * quiet ribbon with an uphill chevron (two for an escalator), or two neutral
 * treads when its direction is unknown (D23). With a walk shown only the walk's
 * own flights draw; without one, `stairs` decides (zoomed in, never at venue zoom).
 */
export const ModelLayer = memo(function ModelLayer(props: {
  items: ModelItem[]
  P: Projector
  floor4M: number
  off: boolean
  /** The ways the station walk uses, or null without a walk. */
  walkWays: ReadonlySet<number> | null
  /** Without a walk: draw the flights at all. */
  stairs: boolean
}) {
  const { items, P, floor4M, off, walkWays, stairs } = props
  const draws = useMemo(() => projectModel(items, P, floor4M), [items, P, floor4M])
  const s = P.s
  const deckW = roadWidth('deck', s)
  const flightW = Math.max(3, 2.6 * s)
  return (
    <g className={`mv-model${off ? ' off' : ''}`} aria-hidden="true">
      {draws.map((d, i) => {
        if (d.k === 'vol')
          return (
            <g key={d.id} className={`mv-vol tone-${d.tone}${d.zone ? ` zone-${d.zone}` : ''}`}>
              {d.west && <path className="mv-vol-w" d={d.west} />}
              {d.east && <path className="mv-vol-e" d={d.east} />}
              {/* Height estimated, not tagged: a dashed roof edge, like every approximate thing. */}
              <path className={`mv-vol-roof${d.est ? ' est' : ''}`} d={d.roof} strokeDasharray={d.est ? `${(4 * s).toFixed(2)} ${(3 * s).toFixed(2)}` : undefined} />
            </g>
          )
        if (d.k === 'deck')
          return (
            <g key={i} className="mv-deck">
              <path className="mv-deck-case" d={d.d} strokeWidth={(deckW + 2 * s).toFixed(2)} />
              <path className="mv-deck-top" d={d.d} strokeWidth={deckW.toFixed(2)} />
            </g>
          )
        const on = !!walkWays && d.ways.some((w) => walkWays.has(w))
        if (walkWays ? !on : !stairs) return null
        // A wide stair mapped as parallel ways is one wider ribbon.
        const w = d.kind === 'lift' ? 2.5 * s : flightW * (1 + 0.3 * (Math.min(d.n, 4) - 1))
        return (
          <g key={i} className={`mv-flight kind-${d.kind}${on ? ' on' : ''}`}>
            <path className="mv-flight-base" d={d.d} strokeWidth={(w + 1.5 * s).toFixed(2)} />
            <path className="mv-flight-top" d={d.d} strokeWidth={w.toFixed(2)} />
            {d.mark && (
              <path
                className="mv-flight-mark"
                transform={`translate(${r1(d.mark.at[0])} ${r1(d.mark.at[1])}) rotate(${d.mark.deg.toFixed(1)}) scale(${s})`}
                d={!d.mark.up ? MARK_LEVEL : d.kind === 'esc' ? MARK_ESC : MARK_UP}
              />
            )}
          </g>
        )
      })}
    </g>
  )
})

/** Ribbon marks (px around 0,0; +x is uphill): a chevron, a double one, two neutral treads. */
const MARK_UP = 'M-2.5 -5L2.5 0L-2.5 5'
const MARK_ESC = 'M-5.5 -4.5L-1 0L-5.5 4.5M0.5 -4.5L5 0L0.5 4.5'
const MARK_LEVEL = 'M-1.8 -4.5V4.5M1.8 -4.5V4.5'

/** A numbered flight chip on the map, at the point where the walker steps on (plane coords). */
export type WalkChip = Pick<WalkFlight, 'n' | 'kind' | 'dir'> & { xy: XY }

/**
 * The walk from the station: ink dots on a paper band (the visit-order trail is
 * small blue dots), a station disc at the start and a door at the end. Where the
 * walk changes level the band turns amber, with a numbered chip ("1↑") where
 * you step on: the same chips as the walk card and its elevation strip (D23).
 */
export const WalkLine = memo(function WalkLine(props: { pts: XY[]; legs: string; chips: WalkChip[]; s: number }) {
  const { pts, legs, chips, s } = props
  if (pts.length < 2) return null
  const line = pts.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')
  const a = pts[0]!
  const b = pts[pts.length - 1]!
  const spots = placeChips(chips, s)
  return (
    <g className="mv-walk" aria-hidden="true">
      <polyline className="mv-walk-band" points={line} strokeWidth={(9 * s).toFixed(2)} />
      {legs && <path className="mv-walk-legs" d={legs} strokeWidth={(9 * s).toFixed(2)} />}
      <polyline className="mv-walk-dots" points={line} strokeWidth={(5 * s).toFixed(2)} strokeDasharray={`${(0.01 * s).toFixed(3)} ${(8 * s).toFixed(2)}`} />
      <g transform={at(a, s)} className="mv-walk-end start">
        <circle r={7} />
        <circle r={3} className="mv-walk-dot" />
      </g>
      <g transform={at(b, s)} className="mv-walk-end goal">
        <circle r={8} />
        <path d="M-3 4V-4h6v8" />
      </g>
      {/* Last, so neither end's disc hides a flight that starts right at the station. */}
      {chips.map((c, i) => (
        <g key={c.n} transform={at(spots[i]!, s)} className={`mv-walk-chip kind-${c.kind}`}>
          <rect x={-13} y={-10} width={26} height={20} rx={6} />
          <text x={-5.5} y={4.5} textAnchor="middle">
            {c.n}
          </text>
          <path transform="translate(5.5 0) scale(0.85)" d={GLYPH_D[glyphOf(c)]} />
        </g>
      ))}
    </g>
  )
})
