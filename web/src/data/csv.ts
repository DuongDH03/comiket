// CSV import: our simple format and the Webカタログ favourites export (best-effort,
// field order UNVERIFIED - see docs/DATA_FORMAT.md).
import { TargetItem, type TargetItemInput } from './schemas'
import { slugify, uniqueId } from './merge'

/** RFC 4180-ish: quotes, escaped quotes, CRLF/LF, BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let q = false
  const s = text.replace(/^﻿/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!
    if (q) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"'
          i++
        } else q = false
      } else field += c
    } else if (c === '"') q = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''))
}

export type CsvResult = { format: 'simple' | 'webcatalog'; items: TargetItem[]; errors: string[] }

const KINDS = new Set(['circle', 'corporate', 'cosplayer', 'area', 'other'])

export function importCsv(text: string): CsvResult {
  const rows = parseCsv(text)
  const errors: string[] = []
  const items: TargetItem[] = []
  const taken = new Set<string>()
  const push = (raw: TargetItemInput, line: number) => {
    const r = TargetItem.safeParse(raw)
    if (r.success) {
      items.push(r.data)
      taken.add(r.data.id)
    } else errors.push(`line ${line}: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`)
  }

  if (rows[0]?.[0] === 'Header' && rows[0][1] === 'ComicMarketCD-ROMCatalog') {
    rows.forEach((c, i) => {
      if (c[0] !== 'Circle') return
      const [, serial, , , , weekday = '', area = '', block = '', num = '', , name = '', , pen = '', , url = '', , , memo = ''] = c
      const sub = c[21] === '1' ? 'b' : c[21] === '0' ? 'a' : ''
      const where = block && num ? `${weekday}${area}${block}-${num.padStart(2, '0')}${sub}` : null
      push(
        {
          id: uniqueId(`wc-${serial || name}`, taken),
          kind: 'circle',
          name: name || `(circle ${serial})`,
          author: pen || null,
          where,
          picked: true,
          notes: memo,
          links: url ? [url] : [],
          source: { confidence: 'confirmed', urls: [] },
        },
        i + 1,
      )
    })
    return { format: 'webcatalog', items, errors }
  }

  const header = rows[0]?.map((h) => h.trim().toLowerCase()) ?? []
  const col = (n: string) => header.indexOf(n)
  if (col('name') < 0) return { format: 'simple', items, errors: ['Missing header row with a "name" column'] }
  rows.slice(1).forEach((r, i) => {
    const get = (n: string) => {
      const j = col(n)
      return j >= 0 ? (r[j] ?? '').trim() : ''
    }
    const name = get('name')
    if (!name) return errors.push(`line ${i + 2}: empty name`)
    const where = get('where') || null
    const pr = Number(get('priority'))
    const day = Number(get('day'))
    const kind = get('kind')
    push(
      {
        id: uniqueId(get('id') || `${name}-${where ?? ''}`, taken),
        kind: KINDS.has(kind) ? (kind as TargetItem['kind']) : 'circle',
        name,
        where,
        day: Number.isInteger(day) && day > 0 ? day : null,
        priority: pr === 1 || pr === 2 || pr === 3 ? pr : 2,
        picked: true,
        tags: get('tags') ? [...new Set(get('tags').split(';').map((t) => t.trim()).filter(Boolean))] : [],
        notes: get('notes'),
        links: get('link') ? [get('link')] : [],
      },
      i + 2,
    )
  })
  return { format: 'simple', items, errors }
}

export { slugify }
