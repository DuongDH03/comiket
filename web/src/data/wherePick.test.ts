import { describe, expect, it } from 'vitest'
import layoutJson from '@data/events/c109/c109.layout.json'
import seedJson from '@data/events/c109/targets.seed-day3.json'
import { event, model } from './bundled'
import { LayoutFile, TargetsFile, type TargetKind } from './schemas'
import { parseWhere } from './spaceCode'
import { BOOTH, draftFromWhere, emptyDraft, encodeDraft, kindForWhere, resolveWhere, romaji, rowOptions, rowRange, samePlace, whereHint, whereProblem, withDay, withZone, zoneGroups, type WhereDraft } from './wherePick'

const layout = LayoutFile.parse(layoutJson)
const seed = TargetsFile.parse(seedJson).items
const DAY = 3
const d = (x: Partial<WhereDraft>): WhereDraft => ({ ...emptyDraft(DAY), ...x })
const enc = (x: Partial<WhereDraft>) => encodeDraft(d(x), event, DAY)
const problem = (x: Partial<WhereDraft>, kind: TargetKind = 'circle') => whereProblem(enc(x), kind, model, layout, d(x))

describe('round trip', () => {
  it('every space in the seed survives the dropdowns', () => {
    const withWhere = seed.filter((t) => t.where)
    expect(withWhere.length).toBeGreaterThan(500)
    for (const t of withWhere) {
      const draft = draftFromWhere(t.where!, model, t.day ?? DAY)
      const again = encodeDraft(draft, event, t.day ?? DAY)
      const a = resolveWhere(t.where!, model, layout)
      const b = resolveWhere(again, model, layout)
      expect([t.where, b.hall, b.xy, b.display, b.precision]).toEqual([t.where, a.hall, a.xy, a.display, a.precision])
      expect(a.hall, t.where!).not.toBeNull()
      expect(draftFromWhere(again, model, DAY), t.where!).toEqual(draft)
      expect(samePlace(t.where!, again, event, t.day ?? DAY), t.where!).toBe(true)
      expect(whereProblem(t.where!, t.kind, model, layout), t.where!).toBeNull()
      expect(whereHint(draft, a, model, layout), t.where!).toBeNull()
      if (draft.zone !== BOOTH) expect(rowOptions(event, draft.zone, DAY).map((r) => r.value), t.where!).toContain(draft.row)
    }
  })
  it('every row of every zone, on every day it exists, encodes to that hall', () => {
    for (const day of event.days.map((x) => x.day))
      for (const h of zoneGroups(event, 'circle')[0]!.zones)
        for (const r of rowOptions(event, h.value, day)) {
          const draft = d({ day, zone: h.value, row: r.value, num: String(r.from ?? 1), half: 'ab' })
          const w = encodeDraft(draft, event, DAY)
          expect(resolveWhere(w, model, layout).hall, w).toBe(h.value)
          expect(draftFromWhere(w, model, DAY), w).toEqual(draft)
        }
  })
  it('every booth on the map', () => {
    for (const b of layout.booths) expect(resolveWhere(enc({ zone: BOOTH, num: b.no }), model, layout).hall).toBe(b.hall)
  })
  it('a hall alone', () => {
    expect(enc({ zone: 'E8' })).toBe('木東8')
    expect(draftFromWhere('木東8', model, 1)).toEqual(d({ zone: 'E8' }))
  })
  it('carries the day', () => {
    expect(enc({ day: 2, zone: 'E1', row: 'コ', num: '60', half: 'b' })).toBe('水東コ-60b')
    expect(draftFromWhere('東コ60', model, 2).day).toBe(2)
  })
})

describe('unfinished picks', () => {
  it('are never empty and never read as a place', () => {
    for (const x of [{ zone: 'E1', row: 'コ' }, { zone: 'E1', num: '60', half: 'b' }, { zone: 'S1', row: 'k' }, { zone: 'E7', row: 'A' }, { zone: 'S2', num: '12', half: 'ab' }, { num: '60' }, { num: '7', half: 'a' }, { zone: BOOTH }, { zone: 'E1', row: 'コ', num: '0' }, { day: 2 }] as Partial<WhereDraft>[]) {
      expect(enc(x), JSON.stringify(x)).not.toBe('')
      expect(parseWhere(enc(x), event.days), enc(x)).toBeNull()
      for (const k of ['circle', 'corporate', 'cosplayer', 'other'] as const) expect(problem(x, k), `${k} ${enc(x)}`).not.toBeNull()
    }
  })
  it('an untouched draft is empty', () => expect(enc({})).toBe(''))
  it('names what is missing', () => {
    expect(problem({})).toMatchObject({ field: 'zone', missing: true, text: 'Choose the zone and row, and type the space number.' })
    expect(problem({ zone: 'E1' })).toMatchObject({ field: 'row', text: 'Still missing: row and space number.' })
    expect(problem({ zone: 'E1', row: 'コ' })).toMatchObject({ field: 'number', text: 'Still missing: space number.' })
    expect(problem({ zone: BOOTH }, 'corporate')).toMatchObject({ field: 'number', text: 'Type the booth number.' })
    expect(problem({}, 'cosplayer')).toMatchObject({ field: 'zone', text: 'Choose at least the zone.' })
    expect(problem({ zone: 'E8' }, 'cosplayer')).toBeNull()
    expect(problem({ zone: 'E1' }, 'corporate')).toMatchObject({ field: 'zone', missing: false })
  })
  it('a/b is optional', () => expect(problem({ zone: 'E1', row: 'コ', num: '60' })).toBeNull())
})

describe('places that do not exist', () => {
  const p = (w: string, k: TargetKind = 'circle') => whereProblem(w, k, model, layout)
  it('are refused', () => {
    expect(p('東ア99')?.field).toBe('number')
    expect(p('東1ア99')?.field).toBe('number')
    expect(p('東1ヨ12')?.field).toBe('row')
    expect(p('企業9999')?.field).toBe('number')
    expect(p('東4', 'cosplayer')?.field).toBe('zone')
    expect(p('東8')?.field).toBe('zone')
    expect(p('hello')?.field).toBe('code')
  })
  it('a booth passes when there is no booth map to check against', () => expect(whereProblem('企業9999', 'corporate', model, null)).toBeNull())
})

describe('split rows (ア is in East 1, 2 and 3; a in South 1 and 2)', () => {
  it('the number decides the hall, and the hint says so', () => {
    const x = d({ zone: 'E1', row: 'ア', num: '45' })
    const r = resolveWhere(encodeDraft(x, event, DAY), model, layout)
    expect(r.hall).toBe('E2')
    expect(whereHint(x, r, model, layout)).toBe('ア-45 is in East 2, not East 1.')
  })
  it('changing zone drops a number that is not there, and a row that is not there', () => {
    expect(withZone(d({ zone: 'E2', row: 'ア', num: '45', half: 'a' }), 'E1', model)).toEqual(d({ zone: 'E1', row: 'ア' }))
    expect(withZone(d({ zone: 'E1', row: 'コ', num: '45', half: 'a' }), 'E2', model)).toEqual(d({ zone: 'E2', num: '45', half: 'a' }))
    expect(withZone(d({ zone: 'E1', row: 'コ', num: '45' }), BOOTH, model)).toEqual(d({ zone: BOOTH }))
    expect(withZone(d({ zone: 'E1', row: 'コ', num: '45' }), 'E8', model)).toEqual(d({ zone: 'E8' }))
    expect(withZone(d({ num: '45', half: 'b' }), 'E2', model)).toEqual(d({ zone: 'E2', num: '45', half: 'b' }))
  })
  it('knows the numbers of a row', () => {
    expect(rowRange(model, layout, 'E1', 'コ')).toEqual({ from: 1, to: 60 })
    expect(rowRange(model, null, 'S2', 'a')).toEqual({ from: 1, to: 32 })
    const x = d({ zone: 'E1', row: 'コ', num: '99' })
    expect(whereHint(x, resolveWhere(encodeDraft(x, event, DAY), model, layout), model, layout)).toContain('1 to 60')
  })
})

describe('options', () => {
  it('zones by kind, never a closed hall', () => {
    const v = (k: TargetKind, c?: boolean) => zoneGroups(event, k, c).flatMap((g) => g.zones.map((z) => z.value))
    expect(v('circle')).toEqual(['E1', 'E2', 'E3', 'E7', 'W1', 'W2', 'S1', 'S2', BOOTH])
    expect(v('circle', true)).toContain('E8')
    expect(v('cosplayer')).toEqual(expect.arrayContaining(['E8', 'W4', 'S3', BOOTH]))
    for (const k of ['circle', 'cosplayer', 'other'] as const) expect(v(k, true)).not.toContain('E4')
  })
  it('hides rows that are not there that day', () => {
    const rows = (day: number) => rowOptions(event, 'E1', day).map((r) => r.value)
    expect(rows(3)).not.toContain('イ')
    expect(rows(2)).toContain('イ')
    expect(withDay(d({ day: 2, zone: 'E1', row: 'イ', num: '5' }), 3, event)).toEqual(d({ zone: 'E1', num: '5' }))
  })
  it('every kana row has romaji, Latin rows have none', () => {
    for (const h of event.halls)
      for (const r of rowOptions(event, h.hall, null))
        if (/[A-Za-z]/.test(r.value)) expect(romaji(r.value)).toBeNull()
        else expect(romaji(r.value), r.value).toMatch(/^[a-z]{1,3}$/)
    expect([romaji('コ'), romaji('つ'), romaji('ふ')]).toEqual(['ko', 'tsu', 'fu'])
  })
  it('suggests a kind', () => {
    expect(kindForWhere('企業1461', event, 'circle')).toBe('corporate')
    expect(kindForWhere('木企業', event, 'circle')).toBe('corporate')
    expect(kindForWhere('木東8', event, 'circle')).toBe('cosplayer')
    expect(kindForWhere('木西4', event, 'other')).toBe('other')
    expect(kindForWhere('木東1', event, 'corporate')).toBe('circle')
    expect(kindForWhere('', event, 'corporate')).toBe('circle')
  })
})
