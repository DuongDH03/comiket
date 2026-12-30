import { describe, expect, it } from 'vitest'
import { thinSigns, boxesHit, dedupeNear, edgeBoxes, fitText, measure, nameHalf, pillBox, placeLabels, placePills, stampH, type LabelInput } from './labels'

const m = (id: string, x: number, y: number, pri: 1 | 2 | 3 = 2, name = id, done = false): LabelInput => ({ id, xy: [x, y], pri, done, name })

describe('placeLabels', () => {
  it('places a lone label on the right', () => {
    expect(placeLabels([m('a', 0, 0)], 1, 10)).toEqual([{ id: 'a', side: 'r', text: 'a', w: measure('a') }])
  })

  it('gives the must the free side and skips a label that cannot fit', () => {
    // b (must) sits just right of a; a's right side is blocked by b's dot, so a goes left.
    // c sits on top of a and has both sides blocked.
    const out = placeLabels([m('a', 0, 0, 2, 'aaaa'), m('b', 40, 0, 1, 'bbbb'), m('c', 0, 4, 3, 'cccc')], 1, 10)
    const by = new Map(out.map((p) => [p.id, p.side]))
    expect(by.get('b')).toBe('r')
    expect(by.get('a')).toBe('l')
    expect(by.has('c')).toBe(false)
  })

  it('never labels done markers and respects reserved boxes', () => {
    expect(placeLabels([m('d', 0, 0, 1, 'd', true)], 1, 10)).toEqual([])
    const blocked = placeLabels([m('a', 0, 0)], 1, 10, [{ x0: -200, y0: -20, x1: 200, y1: 20 }])
    expect(blocked).toEqual([])
  })

  it('depends on zoom only through s (world / s = px)', () => {
    // Three in a row, 5 m apart: at 1 m/px the middle one is boxed in; at 0.01 m/px all fit.
    const items = [m('a', 0, 0, 1, 'aaaaaa'), m('b', 5, 0, 2, 'bbbbbb'), m('c', 10, 0, 3, 'cccccc')]
    expect(placeLabels(items, 1, 10).map((p) => p.id).sort()).toEqual(['a', 'c'])
    expect(placeLabels(items, 0.01, 10).length).toBe(3)
  })
})

describe('fitText', () => {
  it('keeps short text and ellipsises long text within the width', () => {
    expect(fitText('abc').text).toBe('abc')
    const long = fitText('とても長いサークル名がここに入ります本当に長い')
    expect(long.text.endsWith('…')).toBe(true)
    expect(long.w).toBeLessThanOrEqual(132)
  })
})

describe('edgeBoxes', () => {
  it('makes a label take the on-screen side, or skip when neither fits', () => {
    // Marker 20 px from the left edge: the left label would leave the screen, so it goes right.
    expect(placeLabels([m('a', 20, 0, 1, 'aaaaaa')], 1, 10, edgeBoxes(0, 400))[0]?.side).toBe('r')
    // Near the right edge it goes left; with the left side taken too it is skipped, not drawn off screen.
    expect(placeLabels([m('a', 390, 0, 1, 'aaaaaa')], 1, 10, edgeBoxes(0, 400))[0]?.side).toBe('l')
    const blockedLeft = [...edgeBoxes(0, 400), { x0: 300, y0: -20, x1: 370, y1: 20 }]
    expect(placeLabels([m('a', 390, 0, 1, 'aaaaaa')], 1, 10, blockedLeft)).toEqual([])
  })
})

describe('dedupeNear', () => {
  it('keeps one letter per block within the radius, per group', () => {
    const at = (x: number, group = 'E1-ア') => ({ at: [x, 0] as [number, number], group })
    // s = 0.5 m/px: 40 px = 20 m. 0, 10, 30 m -> keep 0 and 30.
    expect(dedupeNear([at(0), at(10), at(30)], 0.5, 40).map((l) => l.at[0])).toEqual([0, 30])
    // A different block close by stays.
    expect(dedupeNear([at(0), at(5, 'E1-イ')], 0.5, 40)).toHaveLength(2)
  })
})

describe('placePills', () => {
  it('puts a pill right of its name, and moves a colliding approximate pill to a free side', () => {
    const a = { key: 'E3', at: [0, 0] as [number, number], name: '東3', approx: false, w: 30 }
    const b = { key: 'E8', at: [30, -36] as [number, number], name: '東8', approx: true, w: 30 }
    const out = placePills([b, a], 1, 15)
    expect(out.get('E3')).toEqual({ x0: nameHalf('東3', 15) + 6, cy: 0 })
    const pa = pillBox(a, out.get('E3')!, 1)
    const pb = pillBox(b, out.get('E8')!, 1)
    expect(boxesHit(pa, pb)).toBe(false)
    expect(out.get('E8')?.cy).not.toBe(stampH(15) / 2 + 4 + 13) // not "below", which hits E3's pill
  })

  it('keeps a pill on screen: right of the name would cross the edge, so it goes left', () => {
    const a = { key: 'E7', at: [380, 100] as [number, number], name: '東7', approx: false, w: 37 }
    const out = placePills([a], 1, 15, [], edgeBoxes(8, 382))
    expect(out.get('E7')!.x0).toBeLessThan(0)
  })
})

describe('thinSigns', () => {
  it('keeps signs that have room and drops the ones that would touch', () => {
    const row = [0, 10, 20, 30, 40].map((x) => ({ at: [x, 0] as [number, number] }))
    expect(thinSigns(row, 1, 20).map((l) => l.at[0])).toEqual([0, 20, 40])
    expect(thinSigns(row, 0.5, 20)).toHaveLength(5)
  })
})
