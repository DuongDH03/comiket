// Lists as plain text (D24, docs/DATA_FORMAT.md §7): what people send each other in
// Messenger instead of a JSON file. One readable line per item, no icons or emoji,
// every character typeable on a phone keyboard:
//     C109 Day 3 - Duong's list (12)
//     must 東ア01ab 毛玉牛乳 / 玉之けだま
//     got 東ア05ab MIGNON WORKS
//     maybe 企業1111 Yostar
// Reading it back is lenient (Messenger adds quotes, spaces, full-width characters)
// and matches each line to items already in the app by space code, then by name.
// Pure functions only; the sheets live in views/ListText.tsx.
import { uniqueId } from './merge'
import { TargetItem, type EventDay, type Priority, type TargetStatus } from './schemas'
import { formatWhere, parseWhere, type Area, type Half, type ParsedSpace, type ParsedWhere } from './spaceCode'

/** The first word of a line. Priorities and statuses use the app's own labels, lower-case. */
export type ListWord = 'must' | 'want' | 'maybe' | 'got' | 'soldout' | 'skipped' | 'browse'

export const PRIORITY_WORD: Record<Priority, ListWord> = { 1: 'must', 2: 'want', 3: 'maybe' }
const WORD_PRIORITY: Partial<Record<ListWord, Priority>> = { must: 1, want: 2, maybe: 3 }
const WORD_STATUS: Partial<Record<ListWord, TargetStatus>> = { got: 'got', soldout: 'soldout', skipped: 'skipped' }

/** Area of a space whose code doesn't say it (from the event's block index). */
export type AreaOf = (p: ParsedSpace) => Area | undefined

const pad2 = (n: number) => String(n).padStart(2, '0')
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

// ---------------------------------------------------------------------------
// Writing.

/** The word for an item: its tick when done, else its priority; `browse` when not in My list. */
export function itemWord(t: TargetItem): ListWord {
  if (!t.picked) return 'browse'
  if (t.status !== 'todo') return t.status
  return PRIORITY_WORD[t.priority]
}

/**
 * Compact space code without the weekday or dash: 東ア01ab, 西あ44b, 企業1111.
 * '' when the item has no space or booth (a hall, free text, nothing).
 */
export function itemCode(t: TargetItem, days: readonly EventDay[], areaOf: AreaOf): string {
  const p = parseWhere(t.where, days)
  if (p?.kind === 'booth') return `企業${p.no}`
  if (p?.kind !== 'space') return ''
  const area = p.area ?? areaOf(p)
  // Without an area a Latin block needs its dash to read back as a code (A-25, not "A25").
  return `${area ?? ''}${p.block}${area ? '' : '-'}${pad2(p.number)}${p.half ?? ''}`
}

export function itemLine(t: TargetItem, code: string): string {
  const name = oneLine(t.name)
  const author = t.author ? oneLine(t.author) : ''
  const who = author && author !== name ? `${name} / ${author}` : name
  return [itemWord(t), code, who].filter(Boolean).join(' ')
}

export type ListScope = 'mine' | 'all'

/** "C109 Day 3 - Duong's list (12)". */
export function listHeader(eventLabel: string, day: number, owner: string, scope: ListScope, count: number): string {
  const name = oneLine(owner)
  const what = scope === 'mine' ? (name ? `${name}'s list` : 'My list') : name ? `${name}'s full list` : 'Full list'
  return `${eventLabel} Day ${day} - ${what} (${count})`
}

/** Header plus one line per item, in the order given. Ends with a newline. */
export function buildListText(opts: {
  eventLabel: string
  day: number
  owner: string
  scope: ListScope
  items: readonly TargetItem[]
  codeOf: (t: TargetItem) => string
}): string {
  const lines = opts.items.map((t) => itemLine(t, opts.codeOf(t)))
  return `${[listHeader(opts.eventLabel, opts.day, opts.owner, opts.scope, lines.length), ...lines].join('\n')}\n`
}

// ---------------------------------------------------------------------------
// Order: the same as the List (hall, block, number; or the walk), done items last.

/** Venue order for halls (the List screen uses the same). */
export const HALL_ORDER = ['E1', 'E2', 'E3', 'E7', 'E8', 'W1', 'W2', 'W3', 'W4', 'S1', 'S2', 'S3', 'S4']

export type SortInfo = { hall: string | null; block: string; number: number; booth: number | null }

function hallRank(h: string | null | undefined): number {
  if (!h) return 1000
  const i = HALL_ORDER.indexOf(h)
  return i >= 0 ? i : 100
}

/**
 * My list's on-screen order: to-do items by hall, block and number (or in walking
 * order when `route` is given, unplaced ones after), then the done items by hall.
 */
export function orderLikeList(
  items: readonly TargetItem[],
  infoOf: (t: TargetItem) => SortInfo | undefined,
  route?: readonly string[] | null,
): TargetItem[] {
  const byHall = (a: TargetItem, b: TargetItem) => {
    const x = infoOf(a)
    const y = infoOf(b)
    const ha = hallRank(x?.hall)
    const hb = hallRank(y?.hall)
    if (ha !== hb) return ha - hb
    if (ha === 100 && x?.hall !== y?.hall) return (x?.hall ?? '').localeCompare(y?.hall ?? '')
    const ba = x?.booth != null ? 1 : 0
    const bb = y?.booth != null ? 1 : 0
    if (ba !== bb) return ba - bb
    const blA = x?.block ?? ''
    const blB = y?.block ?? ''
    if (blA !== blB) return blA < blB ? -1 : 1
    const na = x?.booth ?? x?.number ?? 0
    const nb = y?.booth ?? y?.number ?? 0
    if (na !== nb) return na - nb
    return a.name.localeCompare(b.name, 'ja')
  }
  const todo = items.filter((t) => t.status === 'todo').sort(byHall)
  if (route?.length) {
    const idx = new Map(route.map((id, i) => [id, i]))
    const rank = (t: TargetItem) => idx.get(t.id) ?? Infinity
    todo.sort((a, b) => rank(a) - rank(b) || byHall(a, b))
  }
  const done = items.filter((t) => t.status !== 'todo').sort(byHall)
  return [...todo, ...done]
}

// ---------------------------------------------------------------------------
// Reading.

export type ListLine = {
  /** The line as pasted (trimmed), for "not understood" feedback. */
  raw: string
  word: ListWord | null
  /** The code as written (cleaned), e.g. 東ア01ab; null when the line has none. */
  code: string | null
  where: ParsedWhere | null
  /** Everything after the word and code: "name" or "name / author". */
  rest: string
}

export type ParsedList = {
  /** The day the header names (Day 3), if any and if the event has it. */
  day: number | null
  lines: ListLine[]
  /** Friends' spot messages ("Duong @ 東1 ア-02 ..."): those belong in Friends. */
  spots: string[]
}

const WORDS: [RegExp, ListWord][] = [
  [/^(?:must|必須|絶対)$/i, 'must'],
  [/^(?:want|欲しい|ほしい)$/i, 'want'],
  [/^(?:maybe|余裕|余裕あれば)$/i, 'maybe'],
  [/^(?:got|got it|done|済|済み|購入済|購入済み|ゲット)$/i, 'got'],
  [/^(?:soldout|sold out|sold-out|完売)$/i, 'soldout'],
  [/^(?:skipped|skip|パス)$/i, 'skipped'],
  [/^(?:browse)$/i, 'browse'],
]
/** A leading word (one or two tokens), then a space, a colon or the end. */
const LEAD = /^((?:got it|sold out)|[^\s:]+)(?:\s*:\s*|\s+|$)/i

const CODE =
  /^(?:([月火水木金土日])\s*(?=[東西南]))?(?:([東西南])\s*(?:[1-8]\s*(?:ホール)?\s*)?)?([ァ-ヶぁ-ゖA-Za-z])\s*([-ー]?)\s*(\d{1,3})(ab|a|b)?(?=[\s,.、。:]|$)/
const BOOTH = /^(?:企業ブース|企業|booth:?|No\.?)\s*#?(\d{1,4})(?=[\s,.、。:]|$)/i
const HEADER = /^[A-Za-z]+\d{2,3}\s+day\s*(\d+)\b|\blist\s*\(\d+\)$/i

/** NFKC, one kind of dash and space, Messenger quote marks and list bullets removed. */
export function cleanLine(raw: string): string {
  let s = raw.normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF]/g, '')
  s = s.replace(/[‐‑‒–—―−⁃]/g, '-')
  s = s.replace(/\s+/g, ' ').trim()
  s = s.replace(/^(?:>\s*)+/, '') // "> " quotes (Messenger replies, email)
  s = s.replace(/^(?:[-*•・·]|\d{1,3}[.)])\s+/, '') // bullets and numbering
  return s.trim()
}

/** A space or booth code at the start of `s`. */
function takeCode(s: string, days: readonly EventDay[]): { code: string; where: ParsedWhere; rest: string } | null {
  const b = s.match(BOOTH)
  if (b) {
    const where = parseWhere(`企業${b[1]}`, days)
    if (where) return { code: b[0].trim(), where, rest: s.slice(b[0].length) }
  }
  const m = s.match(CODE)
  if (!m) return null
  // A Latin letter + digits with no area or dash is too often a name ("B2 Studio").
  if (!m[2] && /[A-Za-z]/.test(m[3]!) && !m[4]) return null
  const where = parseWhere(m[0], days)
  if (where?.kind !== 'space') return null
  return { code: m[0].trim(), where, rest: s.slice(m[0].length) }
}

export function parseListText(text: string, days: readonly EventDay[]): ParsedList {
  let day: number | null = null
  const lines: ListLine[] = []
  const spots: string[] = []
  for (const raw0 of text.split(/\r\n|\r|\n|\u2028|\u2029/)) {
    const raw = raw0.trim()
    const s = cleanLine(raw)
    if (!s) continue

    let word: ListWord | null = null
    let rest = s
    const lead = s.match(LEAD)
    if (lead) {
      const w = WORDS.find(([re]) => re.test(lead[1]!.replace(/\s+/g, ' ')))
      if (w) {
        word = w[1]
        rest = s.slice(lead[0].length)
      }
    }
    const c = takeCode(rest, days)
    if (c) rest = c.rest
    rest = rest.replace(/^[\s:,、-]+/, '').trim()

    if (!word && !c) {
      const h = s.match(HEADER)
      if (h) {
        const d = Number(h[1])
        if (day == null && days.some((x) => x.day === d)) day = d
        continue
      }
      // A friend's spot ("Duong @ 東1 ア-02 ... 11:42", "yuu at 東1ア02"): not a list item.
      const at = s.match(/\sat\s+(.*)$/i)
      if (s.includes('@') || (at && takeCode(at[1]!, days))) {
        spots.push(raw)
        continue
      }
    }
    lines.push({ raw, word, code: c?.code ?? null, where: c?.where ?? null, rest })
  }
  return { day, lines, spots }
}

/** "name / author" -> both. The last " / " splits (names contain " / " more often than pen names). */
export function splitNameAuthor(rest: string): { name: string; author: string | null } {
  const i = rest.lastIndexOf(' / ')
  if (i < 0) return { name: rest.trim(), author: null }
  const name = rest.slice(0, i).trim()
  const author = rest.slice(i + 3).trim()
  return name ? { name, author: author || null } : { name: author, author: null }
}

// ---------------------------------------------------------------------------
// Matching and applying.

const nameKey = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '')

function codeKey(p: ParsedWhere | null, areaOf: AreaOf): { key: string; half?: Half } | null {
  if (p?.kind === 'booth') return { key: `B${Number(p.no)}` }
  if (p?.kind === 'space') return { key: `S${p.area ?? areaOf(p) ?? ''}${p.block}${p.number}`, half: p.half }
  return null
}

/** Names a line might mean: all of it, and the part before each " / ". */
function nameCandidates(rest: string): string[] {
  const out = [rest]
  let i = rest.indexOf(' / ')
  while (i > 0) {
    out.push(rest.slice(0, i))
    i = rest.indexOf(' / ', i + 3)
  }
  return [...new Set(out.map(nameKey).filter(Boolean))]
}

export type ListImport = {
  /** All targets after the import (same order, new items at the end). */
  result: TargetItem[]
  /** Items newly in My list (matched or new). */
  added: number
  /** New items created for lines that matched nothing. */
  created: TargetItem[]
  /** Already in My list; the line changed its priority or tick. */
  updated: number
  /** Already in My list as the line says. */
  same: number
  /** Lines that couldn't be read or matched, as pasted. */
  unread: string[]
  /** Spot messages, which belong in Friends. */
  spots: string[]
  /** The day the lines were matched against. */
  day: number
}

function applyWord(t: TargetItem, word: ListWord | null): TargetItem {
  if (word === 'browse') return t
  const priority = word ? WORD_PRIORITY[word] : undefined
  const status = word ? WORD_STATUS[word] : undefined
  return { ...t, picked: true, ...(priority ? { priority } : {}), ...(status ? { status } : {}) }
}

/**
 * Matches each line to an item of `day` (by space code, then by name) and puts it in
 * My list with the line's priority or tick. A line that matches nothing but has a word
 * or a code becomes a new hand-added item (no source: it isn't research, and nothing
 * beyond the code and name is filled in). Never un-picks or un-ticks anything.
 */
export function applyListText(
  targets: readonly TargetItem[],
  parsed: ParsedList,
  opts: { day: number; days: readonly EventDay[]; areaOf: AreaOf },
): ListImport {
  const { day, days, areaOf } = opts
  const items = new Map<string, TargetItem>(targets.map((t) => [t.id, t]))
  const taken = new Set(items.keys())
  const byCode = new Map<string, { id: string; half?: Half }[]>()
  const byName = new Map<string, string[]>()
  const index = (t: TargetItem) => {
    const p = parseWhere(t.where, days)
    const d = t.day ?? p?.day ?? null
    if (d != null && d !== day) return
    const k = codeKey(p, areaOf)
    if (k) byCode.set(k.key, [...(byCode.get(k.key) ?? []), { id: t.id, half: k.half }])
    for (const n of new Set([t.name, t.nameAlt].filter((x): x is string => !!x).map(nameKey)))
      byName.set(n, [...(byName.get(n) ?? []), t.id])
  }
  targets.forEach(index)

  const created: TargetItem[] = []
  const unread: string[] = []
  let added = 0
  let updated = 0
  let same = 0

  const findByName = (names: string[]) => {
    for (const n of names) {
      const ids = byName.get(n)
      if (ids?.length) return ids[0]!
    }
    return null
  }

  for (const line of parsed.lines) {
    const names = nameCandidates(line.rest)
    let id: string | null = null
    let ambiguous = false
    const k = codeKey(line.where, areaOf)
    if (k) {
      // a and b are different circles; a missing half (or ab) matches either.
      const hits = (byCode.get(k.key) ?? []).filter((h) => !k.half || !h.half || h.half === k.half || h.half === 'ab' || k.half === 'ab')
      const named = hits.filter((h) => names.includes(nameKey(items.get(h.id)!.name)) || names.includes(nameKey(items.get(h.id)!.nameAlt ?? '')))
      const exact = hits.filter((h) => h.half === k.half)
      const pick = named.find((h) => h.half === k.half) ?? named[0] ?? (exact.length === 1 ? exact[0] : hits.length === 1 ? hits[0] : undefined)
      if (pick) id = pick.id
      else ambiguous = hits.length > 1
    }
    // By name; a name that starts like a code ("A-1 Pictures") is tried whole too.
    if (!id) id = findByName(line.code ? [...names, ...nameCandidates(`${line.code} ${line.rest}`)] : names)

    if (id) {
      const before = items.get(id)!
      const after = applyWord(before, line.word)
      if (!before.picked && after.picked) added++
      else if (after.priority !== before.priority || after.status !== before.status) updated++
      else same++
      items.set(id, after)
      continue
    }

    // No match. Make a new item only when the line looks like a list line.
    const { name: n0, author } = splitNameAuthor(line.rest)
    const display = line.where ? formatWhere({ ...line.where, weekday: undefined }, line.where.kind === 'space' ? areaOf(line.where) : undefined) : ''
    const name = n0 || display
    if (ambiguous && !n0) {
      unread.push(line.raw) // "東ア01" with circles at both 01a and 01b: which one?
      continue
    }
    if ((!line.word && !line.code) || !name) {
      unread.push(line.raw)
      continue
    }
    const r = TargetItem.safeParse({
      id: uniqueId(`${name} ${line.code ?? ''}`.trim(), taken),
      kind: line.where?.kind === 'booth' ? 'corporate' : 'circle',
      name,
      author,
      where: line.code,
      day,
      picked: line.word !== 'browse',
      ...(line.word && WORD_PRIORITY[line.word] ? { priority: WORD_PRIORITY[line.word] } : {}),
      ...(line.word && WORD_STATUS[line.word] ? { status: WORD_STATUS[line.word] } : {}),
    })
    if (!r.success) {
      unread.push(line.raw)
      continue
    }
    taken.add(r.data.id)
    items.set(r.data.id, r.data)
    created.push(r.data)
    if (r.data.picked) added++
    index(r.data) // a repeated line later in the paste finds it
  }

  return { result: [...items.values()], added, created, updated, same, unread, spots: parsed.spots, day }
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "Added 10 to My list, 2 new circles, 1 line not understood". */
export function listImportSummary(r: ListImport): string {
  const parts: string[] = []
  if (r.added) parts.push(`Added ${r.added} to My list`)
  if (r.created.length) {
    const allCircles = r.created.every((t) => t.kind === 'circle')
    parts.push(plural(r.created.length, allCircles ? 'new circle' : 'new item'))
  }
  if (r.updated) parts.push(`${r.updated} updated`)
  if (r.same) parts.push(`${r.same} already there`)
  if (r.unread.length) parts.push(`${plural(r.unread.length, 'line')} not understood`)
  if (r.spots.length) parts.push(`${plural(r.spots.length, 'spot message')} skipped`)
  if (!parts.length) return 'Nothing found to add.'
  const s = parts.join(', ')
  return s[0]!.toUpperCase() + s.slice(1)
}
