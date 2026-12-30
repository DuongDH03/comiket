// Name labels beside markers, with cheap greedy collision avoidance (DESIGN §5).
// Works in screen px relative to the world origin (world / s), so the result only
// depends on zoom, never on pan. O(n²) on at most ~100 markers.
import type { Priority, XY } from '../../data/schemas'
import type { Floor } from '../../data/venueModel'
import { HALL_PX, hallTier, type HallTier } from './constants'
import type { Geometry, HallLabel } from './geometry'

export type LabelInput = { id: string; xy: XY; pri: Priority; done: boolean; name: string }
export type PlacedLabel = { id: string; side: 'r' | 'l'; text: string; w: number }
export type Box = { x0: number; y0: number; x1: number; y1: number }

export const LABEL_FONT_PX = 13
const MAX_W = 132
const GAP = 4
/** Width of one character at LABEL_FONT_PX (CJK is full width, Latin about 0.58em). */
const charW = (c: string) => ((c.codePointAt(0) ?? 0) >= 0x2e80 ? LABEL_FONT_PX : LABEL_FONT_PX * 0.58)

export function measure(text: string): number {
  let w = 0
  for (const c of text) w += charW(c)
  return w
}

/** Shorten to fit maxW with an ellipsis. */
export function fitText(text: string, maxW = MAX_W): { text: string; w: number } {
  const full = measure(text)
  if (full <= maxW) return { text, w: full }
  let w = measure('…')
  let out = ''
  for (const c of text) {
    if (w + charW(c) > maxW) break
    out += c
    w += charW(c)
  }
  return { text: `${out.trimEnd()}…`, w }
}

export const boxesHit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

/**
 * Greedy placement: must → want → maybe (done markers get no label). Try right of
 * the marker, then left; skip the label if both overlap a marker or a placed label.
 * `s` is metres per screen px; `dotR` the marker radius in px; `reserved` are extra
 * screen boxes (in the same world/s space) to keep clear, e.g. the selected callout.
 */
export function placeLabels(items: LabelInput[], s: number, dotR: number, reserved: Box[] = []): PlacedLabel[] {
  const px = (p: XY): XY => [p[0] / s, p[1] / s]
  const taken: Box[] = [...reserved]
  for (const m of items) {
    const [x, y] = px(m.xy)
    taken.push({ x0: x - dotR - 1, y0: y - dotR - 1, x1: x + dotR + 1, y1: y + dotR + 1 })
  }
  const order = items.filter((m) => !m.done).sort((a, b) => a.pri - b.pri || a.name.localeCompare(b.name))
  const out: PlacedLabel[] = []
  const half = LABEL_FONT_PX * 0.72
  for (const m of order) {
    const [x, y] = px(m.xy)
    const { text, w } = fitText(m.name)
    const right: Box = { x0: x + dotR + GAP, y0: y - half, x1: x + dotR + GAP + w + 4, y1: y + half }
    const left: Box = { x0: x - dotR - GAP - w - 4, y0: y - half, x1: x - dotR - GAP, y1: y + half }
    // A marker's own dot is in `taken`; the side boxes start beyond it, so it never blocks itself.
    const side = !taken.some((b) => boxesHit(b, right)) ? 'r' : !taken.some((b) => boxesHit(b, left)) ? 'l' : null
    if (!side) continue
    taken.push(side === 'r' ? right : left)
    out.push({ id: m.id, side, text, w })
  }
  return out
}

/** Half-open screen bands (in the same world/s px space) to keep labels off: left of x0, right of x1. */
export function edgeBoxes(x0: number, x1: number): Box[] {
  const FAR = 1e7
  return [
    { x0: -FAR, y0: -FAR, x1: x0, y1: FAR },
    { x0: x1, y0: -FAR, x1: FAR, y1: FAR },
  ]
}

/**
 * Drop a label when an earlier kept one with the same `group` sits within minPx
 * screen px (world / s). Keeps wall-block letters to one per wall side instead of
 * "ア ア アア" along every wall run.
 */
export function dedupeNear<T extends { at: XY; group: string }>(items: T[], s: number, minPx: number): T[] {
  const kept: T[] = []
  const min2 = (minPx * s) ** 2
  for (const it of items) {
    const near = kept.some((k) => k.group === it.group && (k.at[0] - it.at[0]) ** 2 + (k.at[1] - it.at[1]) ** 2 < min2)
    if (!near) kept.push(it)
  }
  return kept
}


// ---------------------------------------------------------------- hall count pills

export const PILL_H = 26
export type PillInput = { key: string; at: XY; name: string; approx: boolean; w: number }
/** Pill rect in px relative to its anchor: left edge x0, vertical centre cy. */
export type PillPlace = { x0: number; cy: number }

/**
 * Hall names are printed as hall stamps (東1 on its zone ink, like the list's
 * section heads): a plate `stampH` tall around display-face text at `px`.
 * The leading "~" of an approximate hall is dropped (its plate is dashed instead).
 */
export const stampH = (px: number) => Math.round(px * 1.6)
const stampPad = (px: number) => Math.round(px * 0.47)
export const stampText = (name: string) => name.replace(/^~/, '')
/** Half width of a hall stamp at `px` font size (display digits run a little wider than measure()). */
export const nameHalf = (name: string, px: number) => ((measure(stampText(name)) * px * 1.05) / LABEL_FONT_PX + 2 * stampPad(px)) / 2
/** Vertical layout of a stamp and its caption, px from the anchor. */
export function stampLayout(px: number, hasSub: boolean) {
  const h = stampH(px)
  const cy = hasSub ? -7 : 0
  return { h, cy, subY: cy + h / 2 + 9 }
}

/** The pill's screen box (world / s px space) for a placement. */
export function pillBox(p: PillInput, at: PillPlace, s: number, pad = 0): Box {
  const ax = p.at[0] / s
  const ay = p.at[1] / s
  return { x0: ax + at.x0 - pad, y0: ay + at.cy - PILL_H / 2 - pad, x1: ax + at.x0 + p.w + pad, y1: ay + at.cy + PILL_H / 2 + pad }
}

const overlapArea = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

/**
 * Where each hall count pill goes. Preferred: right of the hall name (below it for
 * approximate halls, whose anchor often sits at a building edge). If that touches a
 * hall name, a pill placed earlier or an `avoid` box (screen edges, the top bar, the
 * control stack), try the other sides. When every side touches something, take the
 * least bad one: overlap area, with pills ×3 and `avoid` ×10 (a pill must stay
 * visible and tappable: it is the only way to its items).
 * `px` is the hall-name font size (0: names hidden, pill above the anchor).
 */
export function placePills(items: PillInput[], s: number, px: number, obstacles: Box[] = [], avoid: Box[] = []): Map<string, PillPlace> {
  const pills: Box[] = []
  const out = new Map<string, PillPlace>()
  const order = [...items].sort((a, b) => Number(a.approx) - Number(b.approx) || a.key.localeCompare(b.key))
  for (const p of order) {
    const half = nameHalf(p.name, px)
    const off = stampH(px) / 2 + 4 + PILL_H / 2
    const right = { x0: half + 6, cy: 0 }
    const left = { x0: -half - 6 - p.w, cy: 0 }
    const below = { x0: -p.w / 2, cy: off }
    const above = { x0: -p.w / 2, cy: -off }
    const tries = px <= 0 ? [{ x0: -p.w / 2, cy: -24 }, { x0: -p.w / 2, cy: 24 }] : p.approx ? [below, left, above, right] : [right, left, below, above]
    let best: { t: PillPlace; cost: number } | null = null
    for (const t of tries) {
      const box = pillBox(p, t, s, 1)
      let cost = 0
      for (const b of obstacles) cost += overlapArea(b, box)
      for (const b of pills) cost += 3 * overlapArea(b, box)
      for (const b of avoid) cost += 10 * overlapArea(b, box)
      if (!best || cost < best.cost) best = { t, cost }
      if (cost === 0) break
    }
    const pick = best!.t
    pills.push(pillBox(p, pick, s, 1))
    out.set(p.key, pick)
  }
  return out
}

/** Pill width for a count text (with room for the must dot). */
export const pillW = (b: { todo: number; must: boolean }) => {
  const text = b.todo > 0 ? String(b.todo) : '✓'
  return Math.max(30, 20 + text.length * 8.5 + (b.must && b.todo > 0 ? 12 : 0))
}

/** Anchor key shared by hall labels and the pills that sit beside them. */
export const anchorKey = (p: XY) => `${p[0]},${p[1]}`

/**
 * The hall-name labels drawn at a tier, with the caption each one keeps: zone labels
 * when zoomed far out, no captions and no closed halls when zoomed out, none inside
 * a hall. A pilled hall drops its use caption (zone captions stay: they are the name).
 */
export function shownHallLabels(geo: Geometry, floor: Floor, tier: HallTier, pilled: Set<string>): HallLabel[] {
  if (tier === 'near') return []
  if (tier === 'zones') return geo.zoneLabels.filter((l) => l.floor === floor)
  return geo.labels.flatMap((l) => {
    if (l.floor !== floor || (tier === 'out' && l.kind === 'closed')) return []
    const sub = tier === 'out' || (l.kind !== 'corporate' && pilled.has(anchorKey(l.at))) ? null : l.sub
    return [sub === l.sub ? l : { ...l, sub }]
  })
}

/** Screen boxes (world / s px) of the hall names on this floor, for pill and area-label placement. */
export function hallLabelBoxes(geo: Geometry, floor: Floor, s: number, pilled: Set<string>): Box[] {
  const tier = hallTier(s)
  const px = HALL_PX[tier]
  if (!px) return []
  const out: Box[] = []
  for (const l of shownHallLabels(geo, floor, tier, pilled)) {
    const sub = !!l.sub
    const ax = l.at[0] / s
    const ay = l.at[1] / s
    const { h, cy, subY } = stampLayout(px, sub)
    const nh = nameHalf(l.text, px)
    out.push({ x0: ax - nh, y0: ay + cy - h / 2, x1: ax + nh, y1: ay + cy + h / 2 })
    if (sub && l.sub) {
      const sh = subHalf(l.sub)
      out.push({ x0: ax - sh, y0: ay + subY - 5, x1: ax + sh, y1: ay + subY + 5 })
    }
  }
  return out
}

/** Caption half width: 12 px bold caps with 0.06em tracking (≈0.72em a letter). */
const subHalf = (sub: string) => (sub.length * 12 * 0.72) / 2

/** Drop signs that would touch one already kept, whatever their group: on a zoomed-out row of letters every second or third stays. */
export function thinSigns<T extends { at: XY }>(items: readonly T[], s: number, px: number): T[] {
  const kept: T[] = []
  for (const it of items) if (kept.every((k) => Math.max(Math.abs(k.at[0] - it.at[0]), Math.abs(k.at[1] - it.at[1])) >= px * s)) kept.push(it)
  return kept
}
