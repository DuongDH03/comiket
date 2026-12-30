// Dropdowns <-> `where` text (the add/edit form's location picker). Pure: the form
// keeps a draft of what is picked, `encodeDraft` turns it into the same string a
// person would type, and `draftFromWhere` reads any string back into the dropdowns,
// so typing, X look-ups and the pickers all meet in one value.
// Zones and rows come from event.json, never from code (CLAUDE.md rule 5).
import { hallEnglish, hallName } from '../ui/format'
import { hallForSpace, resolveTarget, type Resolved } from './resolve'
import { TargetItem, type EventInfo, type LayoutFile, type TargetKind } from './schemas'
import { formatWhere, parseWhere, type Area, type Half } from './spaceCode'
import type { VenueModel } from './venueModel'

/** The zone value for "Corporate booths" (every other zone is a hall id). */
export const BOOTH = 'booth'

export type WhereDraft = {
  day: number
  /** Hall id (E1), BOOTH, or '' while not chosen. */
  zone: string
  /** Block letter, '' while not chosen. */
  row: string
  /** Digits as typed. */
  num: string
  half: '' | Half
}

export const emptyDraft = (day: number): WhereDraft => ({ day, zone: '', row: '', num: '', half: '' })

// ---- romaji ----

const ROMAJI: Record<string, string> = Object.fromEntries(
  (
    'ア a イ i ウ u エ e オ o カ ka キ ki ク ku ケ ke コ ko サ sa シ shi ス su セ se ソ so タ ta チ chi ツ tsu テ te ト to ' +
    'ナ na ニ ni ヌ nu ネ ne ノ no ハ ha ヒ hi フ fu ヘ he ホ ho マ ma ミ mi ム mu メ me モ mo ヤ ya ユ yu ヨ yo ' +
    'ラ ra リ ri ル ru レ re ロ ro ワ wa ヲ wo ン n ガ ga ギ gi グ gu ゲ ge ゴ go ザ za ジ ji ズ zu ゼ ze ゾ zo ' +
    'ダ da ヂ ji ヅ zu デ de ド do バ ba ビ bi ブ bu ベ be ボ bo パ pa ピ pi プ pu ペ pe ポ po'
  )
    .split(' ')
    .reduce<[string, string][]>((all, s, i, a) => (i % 2 ? [...all, [a[i - 1]!, s]] : all), []),
)

/** Romaji of a kana row letter (hiragana or katakana); null for Latin letters. */
export function romaji(block: string): string | null {
  const c = block.charCodeAt(0)
  const kata = c >= 0x3041 && c <= 0x3096 ? String.fromCharCode(c + 0x60) : block
  return ROMAJI[kata] ?? null
}

// ---- options ----

export type ZoneGroup = { label: string; zones: { value: string; label: string }[] }

const usesOf = (event: EventInfo, hall: string) => event.halls.find((h) => h.hall === hall)?.use ?? []
const isClosed = (event: EventInfo, hall: string) => {
  const u = usesOf(event, hall)
  return u.length > 0 && u.every((x) => x === 'closed')
}
/** Circles and companies stand at a numbered space; a cosplayer may only have a hall. */
export const needsSpace = (kind: TargetKind) => kind === 'circle' || kind === 'corporate'

/** Halls to offer: circle halls and booths always, the others when they fit the kind. */
export function zoneGroups(event: EventInfo, kind: TargetKind, withCosplay = false): ZoneGroup[] {
  const pick = (f: (use: readonly string[]) => boolean) =>
    event.halls.filter((h) => f(h.use)).map((h) => ({ value: h.hall, label: hallEnglish(h.hall) }))
  const loose = !needsSpace(kind)
  const groups: ZoneGroup[] = [
    { label: 'Circles', zones: pick((u) => u.includes('circles')) },
    { label: 'Companies', zones: event.halls.some((h) => h.use.includes('corporate')) ? [{ value: BOOTH, label: 'Corporate booths' }] : [] },
    { label: 'Cosplay', zones: loose || withCosplay ? pick((u) => u.includes('cosplay') && !u.includes('circles')) : [] },
    { label: 'Corporate halls', zones: loose ? pick((u) => u.includes('corporate') && !u.includes('circles') && !u.includes('cosplay')) : [] },
  ]
  return groups.filter((g) => g.zones.length > 0)
}

export type RowOption = { value: string; label: string; from: number | null; to: number | null }

/** The rows of a hall on a day, in the order of the event file. */
export function rowOptions(event: EventInfo, hall: string, day: number | null): RowOption[] {
  const gone = new Set(event.closedBlocks.filter((c) => c.hall === hall && day != null && c.days.includes(day)).flatMap((c) => [...c.blocks]))
  return event.blockIndex
    .filter((e) => e.hall === hall)
    .flatMap((e): RowOption[] => {
      if ('block' in e) return [{ value: e.block, label: `${rowLabel(e.block)} (${e.from} to ${e.to})`, from: e.from, to: e.to }]
      return [...e.blocks].map((b) => ({ value: b, label: rowLabel(b), from: null, to: null }))
    })
    .filter((o) => !gone.has(o.value))
}

/** "コ  ko"; Latin letters as they are. */
export function rowLabel(block: string): string {
  const r = romaji(block)
  return r ? `${block}\u00a0\u00a0${r}` : block
}

/** First and last number of a row in a hall, when the map or the event file says. */
export function rowRange(model: VenueModel, layout: LayoutFile | null | undefined, hall: string, row: string): { from: number; to: number } | null {
  const runs = layout?.blocks.find((b) => b.hall === hall && b.block === row)?.runs
  if (runs) {
    const n = runs.flatMap((r) => [r.from, r.to])
    return { from: Math.min(...n), to: Math.max(...n) }
  }
  const o = rowOptions(model.event, hall, null).find((x) => x.value === row)
  return o?.from != null && o.to != null ? { from: o.from, to: o.to } : null
}

// ---- draft -> text -> draft ----

/**
 * The `where` text for a draft. A finished draft gives a canonical code
 * (木東コ-60b, 木企業1461, 木東8). An unfinished one gives text that does NOT parse
 * ("木東1コ"), so it is never empty (a look-up won't fill over it) and never saved
 * as something it isn't. An untouched draft gives ''.
 */
export function encodeDraft(d: WhereDraft, event: EventInfo, baseDay: number): string {
  const wd = event.days.find((x) => x.day === d.day)?.weekdayJa ?? ''
  const n = Number(d.num)
  if (!d.zone) return d.num ? `${d.num}${d.half}` : d.day !== baseDay ? wd : ''
  if (d.zone === BOOTH) return n > 0 ? formatWhere({ kind: 'booth', no: String(n), weekday: wd }) : `${wd}企業`
  const name = hallName(d.zone)
  if (!d.row && !d.num) return `${wd}${name}`
  if (d.row && n > 0) return formatWhere({ kind: 'space', weekday: wd, area: name[0] as Area, block: d.row, number: n, half: d.half || undefined })
  return `${wd}${name}${d.row}${d.num ? ` ${d.num}${d.half}` : ''}`
}

/** What the dropdowns show for a `where` text. Unreadable text gives an empty draft. */
export function draftFromWhere(where: string, model: VenueModel, baseDay: number): WhereDraft {
  const p = parseWhere(where, model.event.days)
  const d = emptyDraft(p?.day ?? baseDay)
  if (!p) return d
  if (p.kind === 'booth') return { ...d, zone: BOOTH, num: p.no }
  if (p.kind === 'hall') return { ...d, zone: p.hall }
  return { ...d, zone: hallForSpace(model, p).hall ?? '', row: p.block, num: String(p.number), half: p.half ?? '' }
}

/** Another zone: keep what still exists there, drop what doesn't. */
export function withZone(d: WhereDraft, zone: string, model: VenueModel): WhereDraft {
  if (zone === d.zone) return d
  if ((zone === BOOTH) !== (d.zone === BOOTH) && (d.zone || zone === BOOTH)) return { ...emptyDraft(d.day), zone }
  if (!zone) return { ...d, zone, row: '' }
  const rows = rowOptions(model.event, zone, d.day)
  if (!rows.length) return { ...emptyDraft(d.day), zone }
  const row = rows.find((r) => r.value === d.row)
  const n = Number(d.num)
  // ア is split over East 1, 2 and 3: number 45 can't come along to East 1.
  const fits = !row || row.from == null || row.to == null || !n || (n >= row.from && n <= row.to)
  return { ...d, zone, row: row ? d.row : '', num: fits ? d.num : '', half: fits ? d.half : '' }
}

/** Another day: a row that isn't there that day is dropped (C109 Day 3 has no イ). */
export function withDay(d: WhereDraft, day: number, event: EventInfo): WhereDraft {
  const there = !d.row || !d.zone || d.zone === BOOTH || rowOptions(event, d.zone, day).some((r) => r.value === d.row)
  return { ...d, day, row: there ? d.row : '' }
}

/** Same spot on the same day, however it is written (東ウ33b = 木東ウ-33b on Day 3). */
export function samePlace(a: string, b: string, event: EventInfo, baseDay: number): boolean {
  if (a.trim() === b.trim()) return true
  const key = (s: string) => {
    const p = parseWhere(s, event.days)
    return p && `${p.day ?? baseDay} ${formatWhere({ ...p, weekday: undefined })}`
  }
  const k = key(a)
  return k !== null && k === key(b)
}

/** The kind a location suggests, for an item whose kind the user hasn't chosen. */
export function kindForWhere(where: string, event: EventInfo, current: TargetKind): TargetKind {
  const p = parseWhere(where, event.days)
  if (p?.kind === 'booth' || /企業$/.test(where.trim())) return 'corporate'
  if (p?.kind === 'hall' && !usesOf(event, p.hall).includes('circles')) return usesOf(event, p.hall).includes('cosplay') ? 'cosplayer' : current
  return 'circle'
}

// ---- is it enough to save? ----

export type WhereProblem = {
  field: 'zone' | 'row' | 'number' | 'code'
  /** Not filled in yet (as opposed to filled in wrong). */
  missing: boolean
  text: string
}

export const resolveWhere = (where: string, model: VenueModel, layout: LayoutFile | null): Resolved =>
  resolveTarget(TargetItem.parse({ id: 'preview', kind: 'other', name: 'preview', where }), model, layout)

const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : (a[0] ?? ''))

/**
 * Why this location can't be saved yet, in plain words, or null when it's fine:
 * a circle or company needs a space or booth, everyone else at least a zone, and it
 * has to be a place that exists at this event. Pass the picker's draft for a message
 * that knows what is already chosen.
 */
export function whereProblem(where: string, kind: TargetKind, model: VenueModel, layout: LayoutFile | null, draft?: WhereDraft): WhereProblem | null {
  const { event } = model
  const w = where.trim()
  const r = w ? resolveWhere(w, model, layout) : null
  const p = r?.parsed
  const bad = (field: WhereProblem['field'], text: string): WhereProblem => ({ field, missing: false, text })
  const need = (field: WhereProblem['field'], text: string): WhereProblem => ({ field, missing: true, text })

  if (p?.kind === 'booth') {
    // Without a booth map we can't tell a wrong number from a missing file.
    if (r?.hall || !layout?.booths.length) return null
    return bad('number', `Booth ${p.no} isn't on the event map. Check the number.`)
  }
  if (p && r?.hall && isClosed(event, r.hall)) return bad('zone', `${hallEnglish(r.hall)} is closed at this event. Choose another zone.`)
  if (p?.kind === 'space') {
    if (!event.blockIndex.length) return null
    const same = event.blockIndex.filter((e) => ('block' in e ? e.block === p.block : e.blocks.includes(p.block)) && (!p.area || e.area === p.area))
    if (!same.length) return bad('row', `There is no row ${p.block} ${r?.hall ? `in ${hallEnglish(r.hall)}` : 'there'}. Choose another row.`)
    const hit = same.some((e) => !('block' in e) || (p.number >= e.from && p.number <= e.to))
    if (!hit) return bad('number', `Row ${p.block} has no number ${p.number}. Check the number.`)
    return r?.hall ? null : bad('zone', `Row ${p.block} is in more than one hall. Choose the zone.`)
  }
  if (p?.kind === 'hall') {
    if (!model.halls.has(p.hall)) return bad('zone', `There is no ${hallEnglish(p.hall)} at this event. Choose another zone.`)
    if (!needsSpace(kind)) return null
    if (kind === 'corporate') return bad('zone', 'For a company, choose Corporate booths and type the booth number.')
    if (!rowOptions(event, p.hall, null).length) return bad('zone', `${hallEnglish(p.hall)} has no circle rows. Choose another zone.`)
  }

  const d = draft ?? draftFromWhere(w, model, event.days[0]!.day)
  if (d.zone === BOOTH) return need('number', 'Type the booth number.')
  if (w && !p && !d.zone && !d.num) {
    if (event.days.some((x) => x.weekdayJa === w)) return need('zone', 'Choose the zone.')
    return bad('code', `Can't read “${w}”. Use the lists above, or type it like 木東コ-60b.`)
  }
  if (d.num && !(Number(d.num) > 0)) return bad('number', 'Space numbers start at 1. Check the number.')
  if (!needsSpace(kind) && !d.row && !d.num) return need('zone', 'Choose at least the zone.')
  const missing = [!d.zone && 'zone', !d.row && 'row', !d.num && 'space number'].filter((x): x is string => !!x)
  const field = !d.zone ? 'zone' : !d.row ? 'row' : 'number'
  if (missing.length === 3) return need(field, 'Choose the zone and row, and type the space number.')
  return need(field, `Still missing: ${list(missing)}.${needsSpace(kind) || !d.zone ? '' : ' Or leave the row and number empty.'}`)
}

/** Things worth knowing about a location that can be saved. */
export function whereHint(d: WhereDraft, r: Resolved, model: VenueModel, layout: LayoutFile | null): string | null {
  if (r.parsed?.kind !== 'space' || !r.hall) return null
  const { block, number } = r.parsed
  if (d.zone && d.zone !== r.hall) return `${block}-${number} is in ${hallEnglish(r.hall)}, not ${hallEnglish(d.zone)}.`
  const range = rowRange(model, layout, r.hall, block)
  if (range && (number < range.from || number > range.to)) return `On the map, row ${block} has numbers ${range.from} to ${range.to}. Check the number.`
  return null
}
