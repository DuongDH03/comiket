// target -> { hall, position, precision } (docs/ARCHITECTURE.md "Resolving a target").
import { uvToXY } from './geo'
import type { LayoutFile, TargetItem, XY } from './schemas'
import { areaPrefix, formatWhere, parseWhere, type Area, type ParsedSpace, type ParsedWhere } from './spaceCode'
import type { VenueModel } from './venueModel'

export type Precision = 'space' | 'block' | 'hall' | 'none'

export type Resolved = {
  parsed: ParsedWhere | null
  hall: string | null
  xy: XY | null
  precision: Precision
  /** Canonical where without the weekday (the app already filters by day), e.g. 東コ-60b; falls back to the raw text. */
  display: string
  /** Block for grouping/sorting ('' if none). */
  block: string
  number: number
  warnings: string[]
}

const AREA_OF_PREFIX: Record<string, Area> = { E: '東', W: '西', S: '南' }

/** Which hall a space belongs to, using event.blockIndex. */
export function hallForSpace(model: VenueModel, p: ParsedSpace): { hall: string | null; area?: Area; warnings: string[] } {
  const warnings: string[] = []
  const hits = model.event.blockIndex.filter((e) => {
    if (p.area && e.area !== p.area) return false
    if ('blocks' in e) return e.blocks.includes(p.block)
    return e.block === p.block && p.number >= e.from && p.number <= e.to
  })
  const halls = [...new Set(hits.map((h) => h.hall))]
  const expected = p.area && p.hallNo ? `${areaPrefix(p.area)}${p.hallNo}` : null

  if (halls.length === 1) {
    const hall = halls[0]!
    if (expected && expected !== hall) warnings.push(`Written as ${expected}, but block ${p.block}${p.number} is in ${hall} per the block index`)
    return { hall, area: AREA_OF_PREFIX[hall[0]!], warnings }
  }
  if (halls.length > 1) {
    if (expected && halls.includes(expected)) return { hall: expected, area: p.area, warnings }
    warnings.push(`Block ${p.block} is ambiguous (${halls.join(', ')})`)
    return { hall: null, warnings }
  }
  if (expected) {
    warnings.push(`Block ${p.block} not in the block index; using ${expected} as written`)
    return { hall: expected, area: p.area, warnings }
  }
  warnings.push(`Block ${p.block} not in the block index`)
  return { hall: null, warnings }
}

function spacePosition(model: VenueModel, layout: LayoutFile | null | undefined, hall: string, p: ParsedSpace) {
  const blk = layout?.blocks.find((b) => b.hall === hall && b.block === p.block)
  const frame = model.frameOf(hall, layout)
  if (!blk || !frame) return null
  const run = blk.runs.find((r) => p.number >= Math.min(r.from, r.to) && p.number <= Math.max(r.from, r.to))
  if (run) {
    const count = Math.abs(run.to - run.from) + 1
    const idx = Math.abs(p.number - run.from)
    let t = (idx + 0.5) / count
    if (p.half === 'a') t -= 0.25 / count
    if (p.half === 'b') t += 0.25 / count
    const u = run.a[0] + t * (run.b[0] - run.a[0])
    const v = run.a[1] + t * (run.b[1] - run.a[1])
    return { xy: uvToXY(frame, u, v), precision: 'space' as const }
  }
  // Block known, number not covered: centre of the block's runs.
  let u = 0
  let v = 0
  for (const r of blk.runs) {
    u += (r.a[0] + r.b[0]) / 2
    v += (r.a[1] + r.b[1]) / 2
  }
  return { xy: uvToXY(frame, u / blk.runs.length, v / blk.runs.length), precision: 'block' as const }
}

export function resolveTarget(item: TargetItem, model: VenueModel, layout?: LayoutFile | null): Resolved {
  const parsed = parseWhere(item.where, model.event.days)
  const warnings: string[] = []
  let hall: string | null = null
  let xy: XY | null = null
  let precision: Precision = 'none'
  let display = item.where ?? ''
  let block = ''
  let number = 0

  if (item.where && !parsed) warnings.push(`Could not read "${item.where}"`)

  if (parsed?.kind === 'space') {
    const r = hallForSpace(model, parsed)
    warnings.push(...r.warnings)
    hall = r.hall
    display = formatWhere({ ...parsed, weekday: undefined }, r.area)
    block = parsed.block
    number = parsed.number
    const day = parsed.day ?? item.day
    const closed =
      hall && day != null
        ? model.event.closedBlocks.find((c) => c.hall === hall && c.days.includes(day) && c.blocks.includes(parsed.block))
        : undefined
    if (closed) warnings.push(`Block ${parsed.block} doesn't exist on day ${day} (official map)`)
    if (hall) {
      const pos = spacePosition(model, layout, hall, parsed)
      if (pos) ({ xy, precision } = pos)
    }
  } else if (parsed?.kind === 'booth') {
    display = formatWhere({ ...parsed, weekday: undefined })
    const lb = layout?.booths.find((b) => b.no === parsed.no)
    const eb = model.event.corporateBooths.find((b) => b.no === parsed.no)
    hall = lb?.hall ?? eb?.hall ?? null
    if (lb) {
      const frame = model.frameOf(lb.hall, layout)
      if (frame) {
        xy = uvToXY(frame, lb.rect[0] + lb.rect[2] / 2, lb.rect[1] + lb.rect[3] / 2)
        precision = 'space'
      }
    }
    if (!eb && !lb) warnings.push(`Booth ${parsed.no} is not in the event booth list`)
  } else if (parsed?.kind === 'hall') {
    hall = parsed.hall
    display = formatWhere({ ...parsed, weekday: undefined })
  }

  // item.hall fills in when the code alone doesn't give one (e.g. booth with unknown hall).
  if (!hall && item.hall) hall = item.hall
  if (hall && item.hall && item.hall !== hall) warnings.push(`Item says ${item.hall}, code resolves to ${hall}`)

  if (hall && !model.halls.has(hall)) {
    warnings.push(`Unknown hall ${hall}`)
  }
  if (hall && precision === 'none') {
    const a = model.halls.get(hall)?.anchor
    if (a) {
      xy = a
      precision = 'hall'
    }
  }
  return { parsed, hall, xy, precision, display, block, number, warnings }
}
