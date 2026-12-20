// File exchange (docs/DATA_FORMAT.md §3, §5): pure builders for exported files
// and the detector for files/text coming in (file picker or a LINE paste).
// No DOM here so it can be unit-tested; the share/download/clipboard plumbing
// lives in the Import view.
import { importCsv } from './csv'
import { formatIssues, LayoutFile, TargetsFile, type TargetItem, type TargetItemInput } from './schemas'

// ---------------------------------------------------------------------------
// Tokyo time. Japan has no DST, so a fixed +09:00 is exact (and avoids relying
// on Intl time-zone support, which varies on older iOS).

const TOKYO_OFFSET_MS = 9 * 60 * 60 * 1000
const pad = (n: number, w = 2) => String(n).padStart(w, '0')

function tokyoShift(d: Date) {
  const t = new Date(d.getTime() + TOKYO_OFFSET_MS)
  return {
    y: t.getUTCFullYear(),
    mo: t.getUTCMonth() + 1,
    d: t.getUTCDate(),
    h: t.getUTCHours(),
    mi: t.getUTCMinutes(),
    s: t.getUTCSeconds(),
  }
}

/** Calendar date in Japan, `YYYY-MM-DD`. */
export function tokyoDate(d: Date = new Date()): string {
  const p = tokyoShift(d)
  return `${pad(p.y, 4)}-${pad(p.mo)}-${pad(p.d)}`
}

/** ISO 8601 timestamp in Japan time, `YYYY-MM-DDTHH:MM:SS+09:00`. */
export function tokyoIso(d: Date = new Date()): string {
  const p = tokyoShift(d)
  return `${tokyoDate(d)}T${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}+09:00`
}

// ---------------------------------------------------------------------------
// Targets export.

export type ExportScope = 'all' | 'mine'

export function selectForExport(items: readonly TargetItem[], scope: ExportScope): TargetItem[] {
  return scope === 'mine' ? items.filter((t) => t.picked) : [...items]
}

/** Values TargetItem fills in when a field is missing (keep in sync with schemas.ts). */
const ITEM_DEFAULTS: Partial<Record<keyof TargetItem, unknown>> = {
  nameAlt: null,
  author: null,
  day: null,
  where: null,
  hall: null,
  priority: 2,
  picked: false,
  tags: [],
  times: [],
  notes: '',
  links: [],
  budgetYen: null,
  status: 'todo',
  assignee: null,
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Drops fields that equal their schema default. Parsing the result with
 * TargetItem gives back the same item, and the text is much shorter, which
 * matters when the file is pasted into a chat (LINE caps message length).
 */
export function compactItem(item: TargetItem): TargetItemInput {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(item)) {
    if (v === undefined) continue
    if (k in ITEM_DEFAULTS && same(v, ITEM_DEFAULTS[k as keyof TargetItem])) continue
    if (k === 'source' && v && typeof v === 'object') {
      const src = { ...(v as Record<string, unknown>) }
      if (Array.isArray(src.urls) && src.urls.length === 0) delete src.urls
      out[k] = src
      continue
    }
    out[k] = v
  }
  return out as TargetItemInput
}

export type TargetsExport = {
  schema: 'targets/1'
  event: string
  exportedAt: string
  items: TargetItemInput[]
}

export function buildTargetsFile(eventId: string, items: readonly TargetItem[], now: Date = new Date()): TargetsExport {
  return { schema: 'targets/1', event: eventId, exportedAt: tokyoIso(now), items: items.map(compactItem) }
}

/**
 * One item per line: short enough to paste, still readable and diff-friendly.
 * The result is plain JSON.
 */
export function serializeTargets(file: TargetsExport): string {
  const head = JSON.stringify({ schema: file.schema, event: file.event, exportedAt: file.exportedAt })
  if (!file.items.length) return `${head.slice(0, -1)},"items":[]}\n`
  return `${head.slice(0, -1)},"items":[\n${file.items.map((i) => JSON.stringify(i)).join(',\n')}\n]}\n`
}

export function serializeLayout(layout: LayoutFile): string {
  return `${JSON.stringify(layout, null, 1)}\n`
}

/** e.g. `ariake-c109-2026-12-31.targets.json`, `ariake-c109-2026-12-31-mine.targets.json`. */
export function exportFilename(eventId: string, what: 'targets' | 'layout', now: Date = new Date(), tag?: string): string {
  const safe = (s: string) => s.replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
  return `ariake-${safe(eventId) || 'event'}-${tokyoDate(now)}${tag ? `-${safe(tag)}` : ''}.${what}.json`
}

/** LINE rejects or splits text messages longer than this (characters). */
export const LINE_TEXT_LIMIT = 10_000

// ---------------------------------------------------------------------------
// Import detection.

export type Detected =
  | { kind: 'targets'; file: TargetsFile; warnings: string[] }
  | { kind: 'layout'; file: LayoutFile; warnings: string[] }
  | { kind: 'csv'; format: 'simple' | 'webcatalog'; items: TargetItem[]; errors: string[]; warnings: string[] }
  | { kind: 'error'; message: string; issues: string[] }
  /** Not JSON or CSV: a plain-text list ("must 東ア01ab 毛玉牛乳"), D24. */
  | { kind: 'text'; text: string }

const WEBCATALOG_HEAD = 'Header,ComicMarketCD-ROMCatalog,'

function parseJsonLoose(text: string): { ok: true; value: unknown } | { ok: false; message: string } {
  const attempts = [text]
  // A paste from a chat may carry a line of text before/after the JSON.
  const a = text.indexOf('{')
  const b = text.lastIndexOf('}')
  if (a >= 0 && b > a && (a > 0 || b < text.length - 1)) attempts.push(text.slice(a, b + 1))
  // Typed-over text can pick up “smart quotes”.
  const last = attempts[attempts.length - 1]!
  if (/[“”]/.test(last)) attempts.push(last.replace(/[“”]/g, '"'))
  let message = ''
  for (const t of attempts) {
    try {
      return { ok: true, value: JSON.parse(t) }
    } catch (e) {
      if (!message) message = e instanceof Error ? e.message : String(e)
    }
  }
  return { ok: false, message }
}

function eventWarning(fileEvent: string, eventId: string, what: string): string[] {
  return fileEvent === eventId ? [] : [`This ${what} is for event "${fileEvent}", but the app is set up for "${eventId}".`]
}

/**
 * Works out what a file or pasted text is and validates it.
 * JSON with `schema: targets/1` or `layout/1`, a Webカタログ CSV, or a simple CSV;
 * anything else is returned as list text (D24) for listText.ts to read.
 */
export function detectImport(raw: string, eventId: string): Detected {
  const text = raw.replace(/^﻿/, '').trim()
  if (!text) return { kind: 'error', message: 'Nothing to import: the file or text is empty.', issues: [] }
  const firstLine = text.split(/\r?\n/, 1)[0] ?? ''

  if (firstLine.startsWith(WEBCATALOG_HEAD)) return fromCsv(text)

  const looksJson = text.startsWith('{') || text.startsWith('[') || (text.includes('{') && text.includes('"schema"'))
  if (looksJson) {
    const p = parseJsonLoose(text)
    if (!p.ok) return { kind: 'error', message: 'This looks like JSON, but it is broken (maybe cut off when pasting).', issues: [p.message] }
    const v = p.value
    const schema = v && typeof v === 'object' && !Array.isArray(v) ? (v as { schema?: unknown }).schema : undefined
    if (schema === 'targets/1') {
      const r = TargetsFile.safeParse(v)
      if (!r.success) return { kind: 'error', message: 'This targets file has problems:', issues: formatIssues(r.error) }
      return { kind: 'targets', file: r.data, warnings: eventWarning(r.data.event, eventId, 'list') }
    }
    if (schema === 'layout/1') {
      const r = LayoutFile.safeParse(v)
      if (!r.success) return { kind: 'error', message: 'This layout file has problems:', issues: formatIssues(r.error) }
      return { kind: 'layout', file: r.data, warnings: eventWarning(r.data.event, eventId, 'layout') }
    }
    if (typeof schema === 'string') {
      const newer = /^(targets|layout)\/\d+$/.test(schema)
      return {
        kind: 'error',
        message: newer
          ? `This file uses "${schema}", which this version of the app doesn't know. Update the app and try again.`
          : `Unsupported file type "${schema}". Expected a targets/1 or layout/1 file.`,
        issues: [],
      }
    }
    return { kind: 'error', message: 'This JSON has no "schema" field, so it is not an Ariake Planner file.', issues: [] }
  }

  // A CSV has a "name" column, or commas on every line. A list line with a comma in
  // a circle's name is still list text.
  if (firstLine.includes(',')) {
    const hasName = firstLine.split(',').some((h) => h.trim().toLowerCase() === 'name')
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    if (hasName || lines.every((l) => l.includes(','))) return fromCsv(text)
  }
  // Anything else is a plain-text list (D24), read line by line by listText.ts.
  return { kind: 'text', text }
}

function fromCsv(text: string): Detected {
  const r = importCsv(text)
  if (!r.items.length) {
    return { kind: 'error', message: 'No items found in this CSV.', issues: r.errors.slice(0, 8) }
  }
  const warnings =
    r.format === 'webcatalog' ? ['Webカタログ import is beta: the field order is unverified. Check a few items after importing.'] : []
  return { kind: 'csv', format: r.format, items: r.items, errors: r.errors, warnings }
}

// ---------------------------------------------------------------------------
// Layout preview.

export type LayoutSummary = { blocks: number; booths: number; pois: number; halls: string[]; unknownHalls: string[] }

export function layoutSummary(layout: LayoutFile, isKnownHall: (hall: string) => boolean): LayoutSummary {
  const halls = new Set<string>()
  for (const b of layout.blocks) halls.add(b.hall)
  for (const b of layout.booths) halls.add(b.hall)
  for (const p of layout.pois) halls.add(p.hall)
  const sorted = [...halls].sort()
  return {
    blocks: layout.blocks.length,
    booths: layout.booths.length,
    pois: layout.pois.length,
    halls: sorted,
    unknownHalls: sorted.filter((h) => !isKnownHall(h)),
  }
}
