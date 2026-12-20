import { describe, expect, it } from 'vitest'
import {
  buildTargetsFile,
  compactItem,
  detectImport,
  exportFilename,
  layoutSummary,
  selectForExport,
  serializeTargets,
  tokyoDate,
  tokyoIso,
} from './exportFile'
import { LayoutFile, TargetItem, TargetsFile, type TargetItemInput } from './schemas'

const t = (id: string, extra: Partial<TargetItemInput> = {}) => TargetItem.parse({ id, kind: 'circle', name: id, ...extra })

describe('Tokyo time', () => {
  it('formats the Japan calendar date across the UTC day boundary', () => {
    // 2026-12-30 15:30 UTC is already 12/31 00:30 in Tokyo.
    const d = new Date(Date.UTC(2026, 11, 30, 15, 30, 5))
    expect(tokyoDate(d)).toBe('2026-12-31')
    expect(tokyoIso(d)).toBe('2026-12-31T00:30:05+09:00')
  })
  it('handles the year boundary', () => {
    const d = new Date(Date.UTC(2026, 11, 31, 15, 0, 0))
    expect(tokyoDate(d)).toBe('2027-01-01')
  })
  it('tokyoIso round-trips through Date', () => {
    const d = new Date(Date.UTC(2026, 11, 19, 3, 4, 5))
    expect(new Date(tokyoIso(d)).getTime()).toBe(d.getTime())
  })
})

describe('exportFilename', () => {
  const d = new Date(Date.UTC(2026, 11, 31, 1, 0, 0))
  it('builds the documented pattern', () => {
    expect(exportFilename('c109', 'targets', d)).toBe('ariake-c109-2026-12-31.targets.json')
    expect(exportFilename('c109', 'layout', d)).toBe('ariake-c109-2026-12-31.layout.json')
    expect(exportFilename('c109', 'targets', d, 'mine')).toBe('ariake-c109-2026-12-31-mine.targets.json')
  })
  it('keeps the name filesystem-safe', () => {
    expect(exportFilename('c/1 09', 'targets', d)).toBe('ariake-c-1-09-2026-12-31.targets.json')
  })
})

describe('targets export', () => {
  const items = [
    t('a', { picked: true, status: 'got', priority: 1, tags: ['wall'], source: { confidence: 'likely', urls: [] } }),
    t('b'),
    t('c', { picked: true, where: '木東コ-60b', times: [{ start: '14:00', end: '15:00', label: 'stage' }] }),
  ]

  it('selects all or only My list', () => {
    expect(selectForExport(items, 'all').map((x) => x.id)).toEqual(['a', 'b', 'c'])
    expect(selectForExport(items, 'mine').map((x) => x.id)).toEqual(['a', 'c'])
  })

  it('compactItem drops defaults and parses back to the same item', () => {
    const c = compactItem(items[1]!)
    expect(c).toEqual({ id: 'b', kind: 'circle', name: 'b' })
    for (const it of items) expect(TargetItem.parse(compactItem(it))).toEqual(it)
  })

  it('builds a valid targets/1 file that round-trips', () => {
    const now = new Date(Date.UTC(2026, 11, 19, 3, 0, 0))
    const file = buildTargetsFile('c109', items, now)
    expect(file).toMatchObject({ schema: 'targets/1', event: 'c109', exportedAt: '2026-12-19T12:00:00+09:00' })
    const text = serializeTargets(file)
    const back = TargetsFile.parse(JSON.parse(text))
    expect(back.items).toEqual(items)
    expect(text.split('\n').length).toBe(items.length + 3) // head, one line per item, close, trailing newline
  })

  it('serialises an empty list', () => {
    const text = serializeTargets(buildTargetsFile('c109', []))
    expect(TargetsFile.parse(JSON.parse(text)).items).toEqual([])
  })
})

describe('detectImport', () => {
  const file = (extra: object = {}) =>
    JSON.stringify({ schema: 'targets/1', event: 'c109', items: [{ id: 'x', kind: 'circle', name: 'X' }], ...extra })

  it('detects a targets file', () => {
    const d = detectImport(file(), 'c109')
    expect(d.kind).toBe('targets')
    if (d.kind === 'targets') {
      expect(d.file.items[0]!.id).toBe('x')
      expect(d.warnings).toEqual([])
    }
  })

  it('warns when the event differs', () => {
    const d = detectImport(file({ event: 'c108' }), 'c109')
    expect(d.kind === 'targets' && d.warnings[0]).toContain('c108')
  })

  it('accepts a paste with chat text around it, a BOM and smart quotes', () => {
    expect(detectImport(`here you go:\n${file()}\n(sent from LINE)`, 'c109').kind).toBe('targets')
    expect(detectImport(`﻿${file()}`, 'c109').kind).toBe('targets')
    expect(detectImport(file().replace(/"/g, (_q, i: number) => (i % 2 ? '“' : '”')), 'c109').kind).toBe('targets')
  })

  it('reports zod issues for a bad targets file', () => {
    const d = detectImport(JSON.stringify({ schema: 'targets/1', event: 'c109', items: [{ id: 'Bad Id', kind: 'circle', name: '' }] }), 'c109')
    expect(d.kind).toBe('error')
    if (d.kind === 'error') expect(d.issues.some((i) => i.startsWith('items.0.id'))).toBe(true)
  })

  it('reports broken and unknown JSON clearly', () => {
    const cut = detectImport(file().slice(0, 40), 'c109')
    expect(cut.kind === 'error' && cut.message).toMatch(/broken/)
    const newer = detectImport(JSON.stringify({ schema: 'targets/2', items: [] }), 'c109')
    expect(newer.kind === 'error' && newer.message).toMatch(/Update the app/)
    const none = detectImport('{"a":1}', 'c109')
    expect(none.kind === 'error' && none.message).toMatch(/no "schema"/)
  })

  it('detects a layout file', () => {
    const layout = {
      schema: 'layout/1',
      event: 'c109',
      venue: 'tokyo-big-sight',
      blocks: [{ hall: 'E1', block: 'コ', runs: [{ from: 1, to: 30, a: [0.2, 0.1], b: [0.2, 0.5] }] }],
      pois: [{ id: 'p', kind: 'toilet', hall: 'X9', at: [0, 0] }],
    }
    const d = detectImport(JSON.stringify(layout), 'c109')
    expect(d.kind).toBe('layout')
    if (d.kind === 'layout') {
      const s = layoutSummary(d.file, (h) => h === 'E1')
      expect(s).toEqual({ blocks: 1, booths: 0, pois: 1, halls: ['E1', 'X9'], unknownHalls: ['X9'] })
    }
  })

  it('detects a simple CSV and a Webカタログ CSV', () => {
    const simple = detectImport('name,where,day\nCLIMBCROWN,木東コ-60b,3\n', 'c109')
    expect(simple.kind === 'csv' && simple.format).toBe('simple')
    const wc = detectImport('Header,ComicMarketCD-ROMCatalog,ComicMarket109,UTF-8,Web 1.0\n', 'c109')
    // A header with no Circle rows has nothing to import.
    expect(wc.kind).toBe('error')
    const row = ['Circle', '123', '', '', '', '木', '東', 'コ', '60', '', 'CLIMBCROWN', '', 'pen', '', '', '', '', '', '', '', '', '1']
    const wc2 = detectImport(`Header,ComicMarketCD-ROMCatalog,ComicMarket109\n${row.join(',')}\n`, 'c109')
    expect(wc2.kind === 'csv' && wc2.format).toBe('webcatalog')
    expect(wc2.kind === 'csv' && wc2.warnings[0]).toMatch(/beta/)
  })

  it('treats anything else as list text (D24); empty is an error', () => {
    expect(detectImport('hello there', 'c109').kind).toBe('text')
    expect(detectImport("C109 Day 3 - Duong's list (1)\nmust 東ア01ab 毛玉牛乳", 'c109').kind).toBe('text')
    // A comma in one line doesn't make it a CSV.
    expect(detectImport('must 東ア01ab Foo, Bar\nwant 西あ44b 撞球館', 'c109').kind).toBe('text')
    expect(detectImport('   ', 'c109').kind).toBe('error')
  })

  it('a CSV with no name column is an error', () => {
    const d = detectImport('foo,bar\n1,2\n', 'c109')
    expect(d.kind === 'error' && d.issues[0]).toMatch(/name/)
  })
})

describe('layoutSummary', () => {
  it('counts booths and lists halls once', () => {
    const l = LayoutFile.parse({
      schema: 'layout/1',
      event: 'c109',
      venue: 'v',
      blocks: [],
      booths: [
        { no: '1', hall: 'S4', rect: [0, 0, 0.1, 0.1] },
        { no: '2', hall: 'S4', rect: [0, 0, 0.1, 0.1] },
      ],
    })
    expect(layoutSummary(l, () => true)).toEqual({ blocks: 0, booths: 2, pois: 0, halls: ['S4'], unknownHalls: [] })
  })
})
