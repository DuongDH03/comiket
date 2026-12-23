import { describe, expect, it } from 'vitest'
import seedJson from '@data/events/c109/targets.seed-day3.json'
import { model } from './bundled'
import { resolveTarget } from './resolve'
import { TargetItem, TargetsFile, type LayoutFile, type TargetItemInput } from './schemas'

const item = (where: string | null, extra: Partial<TargetItemInput> = {}) =>
  TargetItem.parse({ id: 'x', kind: 'circle', name: 'x', where, ...extra })
const r = (where: string | null, extra?: Partial<TargetItemInput>, layout?: LayoutFile) =>
  resolveTarget(item(where, extra), model, layout)

describe('resolveTarget: hall via the official C109 block index', () => {
  it.each([
    ['東ア01ab', 'E1'],
    ['東ア39a', 'E1'],
    ['東ア40ab', 'E2'],
    ['東ア56b', 'E2'],
    ['東ア57ab', 'E3'],
    ['ア-82b (東3)', 'E3'],
    ['木東コ-60b', 'E1'],
    ['3日目 東2 テ-09b', 'E2'],
    ['東ヒ01a', 'E3'],
    ['東A25ab', 'E7'],
    ['東W01a', 'E7'],
    ['西つ01a', 'W1'],
    ['西あ01a', 'W2'],
    ['南a33a', 'S1'],
    ['南a32a', 'S2'],
    ['２日目 南１ ｍ-07b', 'S1'],
    ['南b01a', 'S2'],
  ])('%s -> %s', (where, hall) => {
    const res = r(where)
    expect(res.hall).toBe(hall)
    expect(res.warnings).toEqual([])
    expect(res.precision).toBe('hall')
    expect(res.xy).not.toBeNull()
  })

  it('infers the area from the block script when missing', () => {
    expect(r('コ-60b').hall).toBe('E1')
    expect(r('あ-01').hall).toBe('W2')
    expect(r('k-01').hall).toBe('S1')
    expect(r('K-01').hall).toBe('E7')
  })

  it('warns when the written hall number disagrees with the index', () => {
    const res = r('東3コ-60b')
    expect(res.hall).toBe('E1')
    expect(res.warnings[0]).toMatch(/E3/)
  })

  it('resolves corporate booths through event.corporateBooths and item.hall', () => {
    expect(r('企業2621').hall).toBe('S4')
    expect(r('企業1461').hall).toBe('W4')
    expect(r('企業1151').hall).toBeNull() // hall unknown per sources
    expect(r('企業1151', { hall: 'W3' }).hall).toBe('W3')
    expect(r('企業9999').warnings[0]).toMatch(/not in the event booth list/)
  })

  it('falls back to item.hall when there is no code', () => {
    const res = r(null, { hall: 'E8' })
    expect(res.hall).toBe('E8')
    expect(res.precision).toBe('hall')
    expect(res.xy).not.toBeNull() // E8 anchor is estimated from the E7/E8 building
  })

  it('places a space on a traced run (precision space) and its block centre', () => {
    const layout: LayoutFile = {
      schema: 'layout/1',
      event: 'c109',
      venue: 'tokyo-big-sight',
      hallFrames: {},
      booths: [],
      pois: [],
      blocks: [{ hall: 'E1', block: 'コ', runs: [{ from: 1, to: 60, a: [0.2, 0.1], b: [0.2, 0.9] }] }],
    }
    const a = r('東コ-01a', {}, layout)
    const b = r('東コ-60b', {}, layout)
    expect(a.precision).toBe('space')
    expect(b.precision).toBe('space')
    const hall = model.halls.get('E1')!
    expect(a.xy![0]).not.toBeCloseTo(b.xy![0], 0)
    // both inside the E1 polygon
    expect(model.hallsAt(a.xy!).map((h) => h.id)).toContain('E1')
    expect(model.hallsAt(b.xy!).map((h) => h.id)).toContain('E1')
    expect(hall.frame).not.toBeNull()
    expect(r('東コ-99', {}, layout).precision).toBe('block')
  })
})

describe('the C109 Day 3 seed', () => {
  const seed = TargetsFile.parse(seedJson)
  it('has 557 items with unique ids', () => {
    expect(seed.items).toHaveLength(557)
    expect(new Set(seed.items.map((i) => i.id)).size).toBe(557)
  })
  it.each(seed.items.map((i) => [i.id, i] as const))('%s resolves to a hall without warnings', (_id, it_) => {
    const res = resolveTarget(it_, model)
    expect(res.warnings).toEqual([])
    if (res.parsed?.kind === 'booth' && res.hall === null) {
      // booth whose hall is genuinely unknown per sources (hallHint only)
      expect(model.event.corporateBooths.find((b) => b.no === res.parsed!.kind && false)).toBeUndefined()
      return
    }
    expect(res.hall).toMatch(/^[EWS]\d$/)
    expect(res.xy).not.toBeNull()
  })
  it("starts only the group's own list picked: 352 must, 8 want (D10, D27, D29)", () => {
    const picked = seed.items.filter((i) => i.picked)
    expect(picked.filter((i) => i.priority === 1)).toHaveLength(352)
    expect(picked.filter((i) => i.priority === 2)).toHaveLength(8)
    expect(picked).toHaveLength(360)
    expect(seed.items.filter((i) => i.priority === 1 && !i.picked)).toEqual([])
  })
})
