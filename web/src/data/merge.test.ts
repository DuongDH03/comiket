import { describe, expect, it } from 'vitest'
import { importCsv, parseCsv } from './csv'
import { mergeTargets, slugify, uniqueId } from './merge'
import { TargetItem, type TargetItemInput } from './schemas'

const t = (id: string, extra: Partial<TargetItemInput> = {}) => TargetItem.parse({ id, kind: 'circle', name: id, ...extra })

describe('mergeTargets', () => {
  it('adds new, updates content, keeps my personal state', () => {
    const local = [t('a', { picked: true, status: 'got', priority: 1, notes: 'old' }), t('b'), t('mine')]
    const incoming = [t('a', { picked: false, status: 'todo', priority: 3, notes: 'new' }), t('b'), t('c')]
    const m = mergeTargets(local, incoming)
    const a = m.result.find((x) => x.id === 'a')!
    expect(a).toMatchObject({ picked: true, status: 'got', priority: 1, notes: 'new' })
    expect(m.added.map((x) => x.id)).toEqual(['c'])
    expect(m.changed.map((x) => x.after.id)).toEqual(['a'])
    expect(m.changed[0]!.fields).toEqual(['notes'])
    expect(m.unchanged).toBe(1)
    expect(m.localOnly.map((x) => x.id)).toEqual(['mine'])
    expect(m.result.map((x) => x.id)).toEqual(['a', 'b', 'mine', 'c'])
  })
  it('lets an incoming advanced status through when mine is todo', () => {
    const m = mergeTargets([t('a')], [t('a', { status: 'soldout' })])
    expect(m.result[0]!.status).toBe('soldout')
  })
  it("take-theirs restores an export exactly", () => {
    const m = mergeTargets([t('a', { status: 'got', picked: true })], [t('a', { status: 'todo', picked: false })], 'take-theirs')
    expect(m.result[0]).toMatchObject({ status: 'todo', picked: false })
  })
  it('ignores duplicate ids inside one file', () => {
    const m = mergeTargets([], [t('a', { name: 'first' }), t('a', { name: 'second' })])
    expect(m.result).toHaveLength(1)
    expect(m.result[0]!.name).toBe('first')
  })
})

describe('ids', () => {
  it('slugify is schema-safe', () => {
    for (const s of ['毛玉牛乳', 'DROP DEAD!!', '  ', 'a/b c', 'えなこ']) {
      expect(slugify(s)).toMatch(/^[a-z0-9][a-z0-9-]*$/)
    }
    expect(slugify('Da Hootch')).toBe('da-hootch')
  })
  it('uniqueId avoids collisions', () => {
    expect(uniqueId('x', new Set(['x', 'x-2']))).toBe('x-3')
  })
})

describe('CSV', () => {
  it('parses quotes, commas, CRLF and BOM', () => {
    expect(parseCsv('﻿a,"b,c","d ""e"""\r\n1,2,3\n')).toEqual([
      ['a', 'b,c', 'd "e"'],
      ['1', '2', '3'],
    ])
  })
  it('imports the simple format', () => {
    const r = importCsv('name,where,day,priority,tags,notes,link,kind\nCLIMBCROWN,木東コ-60b,3,1,adult;wall,hi,https://x.com/a,circle\n,empty,,,,,,\n')
    expect(r.format).toBe('simple')
    expect(r.items).toHaveLength(1)
    expect(r.items[0]).toMatchObject({ name: 'CLIMBCROWN', where: '木東コ-60b', day: 3, priority: 1, tags: ['adult', 'wall'], picked: true })
    expect(r.errors).toEqual(['line 3: empty name'])
  })
  it('requires a name column', () => {
    expect(importCsv('foo,bar\n1,2').errors[0]).toMatch(/name/)
  })
  it('imports a Webカタログ-style export (best-effort)', () => {
    const row = ['Circle', '123', '1', '10', '2', '木', '東', 'コ', '60', '912', 'テスト', 'てすと', '作者', '', 'https://e.x', '', '', 'memo', '', '', '', '1']
    const r = importCsv(`Header,ComicMarketCD-ROMCatalog,ComicMarket109,UTF-8,Web\n${row.join(',')}\n`)
    expect(r.format).toBe('webcatalog')
    expect(r.items[0]).toMatchObject({ name: 'テスト', author: '作者', where: '木東コ-60b', notes: 'memo', links: ['https://e.x'] })
  })
})
