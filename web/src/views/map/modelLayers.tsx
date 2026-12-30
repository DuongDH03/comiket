// SVG layers for the 3D model and the station walk (D20, D23, D30). Like the other
// tilt layers they re-render on a zoom step or a tilt change, never on a pan.
import { memo, useMemo } from 'react'
import type { XY } from '../../data/schemas'
import type { WalkFlight } from '../../data/walk'
import { at } from './constants'
import { GLYPH_D, glyphOf, placeChips } from './flightGlyph'
import { r1 } from './geometry'
import { projectModel, type Volume } from './model3d'
import type { Projector } from './tilt'

/**
 * The buildings that aren't halls, in painter's order: two wall tones (west faces
 * lit, east in shade) under a roof, with hairline edges, like an architect's
 * massing model. Decks, stairs and escalators aren't modelled (D30): the
 * surroundings draw the decks flat, and a station walk numbers its own stairs.
 */
export const ModelLayer = memo(function ModelLayer(props: {
  items: Volume[]
  P: Projector
  floor4M: number
}) {
  const { items, P, floor4M } = props
  const draws = useMemo(() => projectModel(items, P, floor4M), [items, P, floor4M])
  return (
    <g className="mv-model" aria-hidden="true">
      {draws.map((d) => (
        <g key={d.id} className={`mv-vol tone-${d.tone}`}>
          {d.west && <path className="mv-vol-w" d={d.west} />}
          {d.east && <path className="mv-vol-e" d={d.east} />}
          <path className="mv-vol-roof" d={d.roof} />
        </g>
      ))}
    </g>
  )
})

/** A numbered flight chip on the map, at the point where the walker steps on (plane coords). */
export type WalkChip = Pick<WalkFlight, 'n' | 'kind' | 'dir'> & { xy: XY }

/**
 * The walk from the station: ink dots on a paper band (the visit-order trail is
 * small blue dots), a station disc at the start and a door at the end. Where the
 * walk changes level the band turns amber, with a numbered chip ("1↑") where
 * you step on: the same chips as the walk card and its elevation strip (D23).
 */
export const WalkLine = memo(function WalkLine(props: { pts: XY[]; deck: string; legs: string; chips: WalkChip[]; s: number }) {
  const { pts, deck, legs, chips, s } = props
  if (pts.length < 2) return null
  const line = pts.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')
  const a = pts[0]!
  const b = pts[pts.length - 1]!
  const spots = placeChips(chips, s)
  return (
    <g className="mv-walk" aria-hidden="true">
      {/* The raised part of the way: the walk's own deck, the only one drawn. */}
      {deck && <path className="mv-walk-deck" d={deck} strokeWidth={(16 * s).toFixed(2)} />}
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
