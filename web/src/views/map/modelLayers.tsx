// SVG layers for the 3D model and the station walk (D20). Like the other tilt
// layers they re-render on a zoom step or a tilt change, never on a pan.
import { memo, useMemo } from 'react'
import type { XY } from '../../data/schemas'
import { at } from './constants'
import { roadWidth } from './context'
import { r1 } from './geometry'
import { projectModel, type ModelItem } from './model3d'
import type { Projector } from './tilt'

/**
 * The buildings, decks and flights, in painter's order. Volumes print in two wall
 * tones (west faces lit, east in shade) under a roof, with hairline edges, like
 * an architect's massing model. Decks are raised ribbons; stairs a ladder of
 * treads; escalators and lifts take the information ink.
 */
export const ModelLayer = memo(function ModelLayer(props: { items: ModelItem[]; P: Projector; floor4M: number; off: boolean }) {
  const { items, P, floor4M, off } = props
  const draws = useMemo(() => projectModel(items, P, floor4M), [items, P, floor4M])
  const s = P.s
  const deckW = roadWidth('deck', s)
  const flightW = Math.max(3, 2.6 * s)
  const tread = Math.max(0.45, 1.3 * s).toFixed(2)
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
        return (
          <g key={i} className={`mv-flight kind-${d.kind}${d.inf ? ' inf' : ''}`}>
            {d.kind === 'lift' ? (
              <path className="mv-flight-lift" d={d.d} strokeWidth={(2.5 * s).toFixed(2)} />
            ) : (
              <>
                <path className="mv-flight-base" d={d.d} strokeWidth={(flightW + 1.5 * s).toFixed(2)} />
                <path className="mv-flight-treads" d={d.d} strokeWidth={flightW.toFixed(2)} strokeDasharray={`${tread} ${tread}`} />
              </>
            )}
          </g>
        )
      })}
    </g>
  )
})

/** Step glyph (px around 0,0): two treads going up. */
const STEPS = 'M-5 4h3.5v-3.5h3.5v-3.5h3.5'

/**
 * The walk from the station: ink dots on a paper band (the visit-order trail is
 * small blue dots), a station disc at the start, a door at the end and an amber
 * step badge on every flight of stairs.
 */
export const WalkLine = memo(function WalkLine(props: { pts: XY[]; stairs: XY[]; s: number }) {
  const { pts, stairs, s } = props
  if (pts.length < 2) return null
  const line = pts.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')
  const a = pts[0]!
  const b = pts[pts.length - 1]!
  return (
    <g className="mv-walk" aria-hidden="true">
      <polyline className="mv-walk-band" points={line} strokeWidth={(9 * s).toFixed(2)} />
      <polyline className="mv-walk-dots" points={line} strokeWidth={(5 * s).toFixed(2)} strokeDasharray={`${(0.01 * s).toFixed(3)} ${(8 * s).toFixed(2)}`} />
      {stairs.map((p, i) => (
        <g key={i} transform={at(p, s)} className="mv-walk-stairs">
          <rect x={-9} y={-9} width={18} height={18} rx={5} />
          <path d={STEPS} />
        </g>
      ))}
      <g transform={at(a, s)} className="mv-walk-end start">
        <circle r={7} />
        <circle r={3} className="mv-walk-dot" />
      </g>
      <g transform={at(b, s)} className="mv-walk-end goal">
        <circle r={8} />
        <path d="M-3 4V-4h6v8" />
      </g>
    </g>
  )
})
