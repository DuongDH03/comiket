// The walk seen from the side (D23): a strip under the walk card's title with
// distance along the walk across and height up, the level changes in amber and
// the same numbered chips as the map ("1↑"). It re-renders when the walk or the
// card's width changes, never on a pan.
import { memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { walkProfile, type WalkFlight, type WalkRoute } from '../../data/walk'
import { flightWords, GLYPH_D, glyphOf, spreadChips } from './flightGlyph'

/** A numbered flight chip as HTML (the card text and the strip): the map badge's twin. */
export function FlightChip(props: { f: Pick<WalkFlight, 'n' | 'kind' | 'dir'>; style?: CSSProperties }) {
  const { f, style } = props
  return (
    <span className={`walk-chip kind-${f.kind}`} style={style} role="img" aria-label={flightWords(f)}>
      {f.n}
      <svg viewBox="-6 -6 12 12" aria-hidden="true">
        <path d={GLYPH_D[glyphOf(f)]} />
      </svg>
    </span>
  )
}

const KIND_LABEL = { steps: ['stairs', 'stairs'], esc: ['escalator', 'escalators'], lift: ['lift', 'lifts'] } as const

/** The card text's chips, grouped by kind in walking order: " · stairs 1↑ 2↓ · escalator 3↑". */
export function WalkChips(props: { flights: readonly WalkFlight[] }) {
  const kinds = [...new Set(props.flights.map((f) => f.kind))]
  return (
    <>
      {kinds.map((k) => {
        const fs = props.flights.filter((f) => f.kind === k)
        return (
          <span key={k} className="walk-chips">
            {' · '}
            {KIND_LABEL[k][fs.length > 1 ? 1 : 0]}
            {fs.map((f) => (
              <FlightChip key={f.n} f={f} />
            ))}
          </span>
        )
      })}
    </>
  )
}

/** Strip geometry (px): a row of chips (centred on CHIP_Y), the plot between TOP (the highest point) and GROUND, the end labels below. */
const H = 56
const CHIP_Y = 10
const TOP = 23
const GROUND = 38
export const WalkStrip = memo(function WalkStrip(props: { route: WalkRoute; deckM: number; from: string; to: string }) {
  const { route, deckM, from, to } = props
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    setW(el.clientWidth)
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const prof = useMemo(() => walkProfile(route, deckM), [route, deckM])
  const pad = 4
  const X = (x: number) => pad + x * Math.max(0, w - 2 * pad)
  const Y = (z: number) => GROUND - (z / prof.zMax) * (GROUND - TOP)
  const pt = (p: { x: number; z: number }) => `${X(p.x).toFixed(1)} ${Y(p.z).toFixed(1)}`
  let solid = ''
  let guess = ''
  prof.pts.forEach((p, i) => {
    if (!i) return
    const seg = `M${pt(prof.pts[i - 1]!)}L${pt(p)}`
    if (p.guess) guess += seg
    else solid += seg
  })
  const area = `M${X(0)} ${GROUND}${prof.pts.map((p) => `L${pt(p)}`).join('')}L${X(1)} ${GROUND}Z`
  const legs = prof.flights.map((f) => `M${pt({ x: f.x0, z: f.z0 })}L${pt({ x: f.x1, z: f.z1 })}`).join('')
  const chipX = spreadChips(
    prof.flights.map((f) => X((f.x0 + f.x1) / 2)),
    w,
  )
  // Each chip hangs a tick down to the middle of its flight.
  const ticks = prof.flights.map((f, i) => `M${(chipX[i] ?? 0).toFixed(1)} ${CHIP_Y + 9}L${pt({ x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 })}`).join('')
  const deckY = Y(deckM)
  // The "deck" label sits at the right end unless a flight is there.
  const deckLeft = prof.flights.some((f) => Math.max(f.x0, f.x1) > 0.8)
  return (
    <div className="walk-strip" ref={box} style={{ height: H }}>
      {w > 0 && (
        <svg width={w} height={H} aria-hidden="true">
          <line className="walk-strip-deck" x1={pad} x2={w - pad} y1={deckY} y2={deckY} />
          <path className="walk-strip-area" d={area} />
          <line className="walk-strip-ground" x1={pad} x2={w - pad} y1={GROUND} y2={GROUND} />
          {solid && <path className="walk-strip-line" d={solid} />}
          {guess && <path className="walk-strip-line guess" d={guess} />}
          {ticks && <path className="walk-strip-tick" d={ticks} />}
          {legs && <path className="walk-strip-legs" d={legs} />}
        </svg>
      )}
      <span className={`walk-strip-deck-label${deckLeft ? ' left' : ''}`} style={{ top: deckY + 1 }} aria-hidden="true">
        deck
      </span>
      {w > 0 &&
        prof.flights.map((f, i) => <FlightChip key={f.n} f={f} style={{ left: chipX[i], top: CHIP_Y }} />)}
      <span className="walk-strip-end from">{from}</span>
      <span className="walk-strip-end to">{to}</span>
    </div>
  )
})
