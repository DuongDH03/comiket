// A walk's numbered flight chips (D23), shared by the map badge and the card's
// chips so "1↓" looks the same in both: the glyph (paths in a 10 px box around
// 0,0, stroked, never filled), its words, and where chips go so none hides another.
import type { XY } from '../../data/schemas'
import type { WalkFlight } from '../../data/walk'

export type FlightGlyph = 'up' | 'down' | 'steps' | 'lift'

export const GLYPH_D: Record<FlightGlyph, string> = {
  up: 'M0 5V-5M-3.5 -1.5L0 -5L3.5 -1.5',
  down: 'M0 -5V5M-3.5 1.5L0 5L3.5 1.5',
  // Direction unknown: two treads, no arrow (the data doesn't say which way is up).
  steps: 'M-5 4.5h3.3v-4.5h3.4v-4.5h3.3',
  lift: 'M-2.5 5V-5M-5 -2.5L-2.5 -5L0 -2.5M2.5 -5V5M0 2.5L2.5 5L5 2.5',
}

export const glyphOf = (f: Pick<WalkFlight, 'kind' | 'dir'>): FlightGlyph => (f.kind === 'lift' ? 'lift' : (f.dir ?? 'steps'))

const KIND_WORD = { steps: 'stairs', esc: 'escalator', lift: 'lift' } as const

/** Words for a chip, for screen readers: "1: stairs up", "2: escalator, direction unknown". */
export const flightWords = (f: Pick<WalkFlight, 'n' | 'kind' | 'dir'>) =>
  `${f.n}: ${KIND_WORD[f.kind]}${f.kind === 'lift' ? '' : f.dir ? ` ${f.dir}` : ', direction unknown'}`

/** Strip chips are 28 px wide: closer ones slide apart. */
const CHIP_GAP = 30

/** Chip centres (px), left to right, kept apart and inside the strip. */
export function spreadChips(xs: readonly number[], w: number): number[] {
  const out = xs.map((x) => Math.min(w - CHIP_GAP / 2, Math.max(CHIP_GAP / 2, x)))
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i]!, out[i - 1]! + CHIP_GAP)
  // Pushed off the right end: walk back from there.
  for (let i = out.length - 1; i >= 0; i--) {
    const cap = i === out.length - 1 ? w - CHIP_GAP / 2 : out[i + 1]! - CHIP_GAP
    out[i] = Math.min(out[i]!, cap)
  }
  return out
}

/** Chip spots: one that would overlap an earlier chip (26 x 20 px) steps down below it, so a short flight keeps a visible badge. */
export function placeChips(chips: readonly { xy: XY }[], s: number): XY[] {
  const placed: XY[] = []
  for (const c of chips) {
    const x = c.xy[0]
    let y = c.xy[1]
    for (let k = 0; k < 6 && placed.some((p) => Math.abs(p[0] - x) < 26 * s && Math.abs(p[1] - y) < 21 * s); k++) y += 22 * s
    placed.push([x, y])
  }
  return placed
}
