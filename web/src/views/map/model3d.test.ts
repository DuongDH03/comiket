import { describe, expect, it } from 'vitest'
import accessJson from '@data/venue/tokyo-big-sight.access.json'
import { parseAccess } from '../../data/bundled'
import type { XY } from '../../data/schemas'
import type { WalkPoint } from '../../data/walk'
import { buildModel, mergeParallel, modelZ, painterSort, projectModel, projectWalk, type ModelItem } from './model3d'
import { floorZ, makeProjector } from './tilt'

const box = (x0: number, y0: number, x1: number, y1: number): XY[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]
const vol = (id: string, poly: XY[], z0: number, z1: number): ModelItem => {
  const xs = poly.map((p) => p[0])
  const ys = poly.map((p) => p[1])
  return { t: 'vol', id, tone: 'building', zone: null, poly, z0, z1, est: false, b: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } }
}
const ids = (items: ModelItem[]) => items.map((i) => (i.t === 'vol' ? i.id : i.t))

describe('modelZ: real metres on the D19 diagram', () => {
  it('puts the 4F floor exactly on the 4F plate, at every zoom', () => {
    for (const s of [0.1, 0.5, 1, 2.2]) expect(modelZ(15, s, 15)).toBeCloseTo(floorZ(4, s))
  })

  it('scales below 4F with the plate and keeps true proportions above it', () => {
    const s = 0.5
    expect(modelZ(6, s, 15)).toBeCloseTo((floorZ(4, s) * 6) / 15)
    expect(modelZ(55, s, 15) - modelZ(15, s, 15)).toBeCloseTo(40) // 1:1 above 4F
    // Zoomed far in the plate is lower than 15 m: everything shrinks with it.
    expect(modelZ(55, 0.1, 15)).toBeCloseTo((floorZ(4, 0.1) * 55) / 15)
  })
})

describe('painterSort', () => {
  it('stacks tiers bottom-up, wherever they come in', () => {
    const tiers = [vol('L8', box(-34, -34, 34, 34), 49, 53), vol('L2', box(-11, -11, 11, 11), 25, 29), vol('L5', box(-22, -22, 22, 22), 37, 41)]
    expect(ids(painterSort(tiers))).toEqual(['L2', 'L5', 'L8'])
  })

  it('draws the northern of two separate buildings first, even when it is taller', () => {
    const items = [vol('south-low', box(0, 50, 20, 70), 0, 8), vol('north-tall', box(0, 0, 20, 20), 0, 60)]
    expect(ids(painterSort(items))).toEqual(['north-tall', 'south-low'])
  })

  it('runs a walkway on top of the podium it crosses', () => {
    const deck: ModelItem = { t: 'deck', pts: [{ xy: [-5, 10], z: 6 }, { xy: [25, 10], z: 6 }], b: { x0: -5, y0: 10, x1: 25, y1: 10 }, z1: 6 }
    expect(ids(painterSort([deck, vol('podium', box(0, 0, 20, 20), 0, 6)]))).toEqual(['podium', 'deck'])
  })
})

describe('the Big Sight model', () => {
  const a = parseAccess(accessJson)
  const items = buildModel(a)

  it('leaves the halls to the trays and plates, unless asked for their shells', () => {
    const hall = (it: ModelItem) => it.t === 'vol' && it.tone === 'hall'
    expect(items.some(hall)).toBe(false)
    const shells = buildModel(a, { zoneAt: (p) => (p[1] < 0 ? 'east' : 'west') })
    const halls = shells.filter(hall)
    expect(halls.length).toBe(a.volumes.filter((v) => v.role === 'hall').length)
    expect(halls.some((h) => h.t === 'vol' && h.zone === 'east')).toBe(true)
  })

  it('shows the columns as legs under the pyramids and caps over the roof', () => {
    const at = new Map(items.map((it, i) => [it.t === 'vol' ? it.id : `#${i}`, i]))
    const legs = items.filter((i) => i.t === 'vol' && i.tone === 'column' && !i.id.endsWith(':cap'))
    const caps = items.filter((i) => i.t === 'vol' && i.id.endsWith(':cap'))
    expect(legs.length).toBe(4)
    expect(caps.length).toBe(4)
    for (const l of legs) if (l.t === 'vol') expect([l.z0, l.z1]).toEqual([0, 25])
    for (const c of caps) if (c.t === 'vol') expect([c.z0, c.z1]).toEqual([55, 58])
    const roof = at.get('way/154080991')!
    for (const c of caps) if (c.t === 'vol') expect(at.get(c.id)!).toBeGreaterThan(roof)
  })

  it('draws every pyramid tier after the tier below it', () => {
    const at = new Map(items.map((it, i) => [it.t === 'vol' ? it.id : `#${i}`, i]))
    const c = (f: number[]) => [f.filter((_, i) => i % 2 === 0), f.filter((_, i) => i % 2 === 1)].map((v) => v.reduce((x, y) => x + y, 0) / v.length)
    const tiers = a.volumes.filter((v) => v.part === 'pyramid').map((v) => ({ ...v, c: c(v.poly) }))
    let pairs = 0
    for (const lo of tiers)
      for (const hi of tiers)
        if (hi.z0 === lo.z1 && Math.hypot(lo.c[0]! - hi.c[0]!, lo.c[1]! - hi.c[1]!) < 9) {
          pairs++
          expect(at.get(lo.id)!, `${lo.name} before ${hi.name}`).toBeLessThan(at.get(hi.id)!)
        }
    expect(pairs).toBe(24) // 4 pyramids x 6 tier joints
  })

  it('caps the tower right: glass core under the top tiers, the roof slab over everything', () => {
    const at = new Map(items.map((it, i) => [it.t === 'vol' ? it.id : `#${i}`, i]))
    const glass = at.get('way/543039414')!
    const roof = at.get('way/154080991')!
    for (const l8 of ['way/543039457', 'way/543039438', 'way/543039447', 'way/543039429']) {
      expect(glass).toBeLessThan(at.get(l8)!)
      expect(at.get(l8)!).toBeLessThan(roof)
    }
  })

  it('projects nothing when flat, and walls, roofs and walkways when tilted', () => {
    expect(projectModel(items, makeProjector(0, 1, 1), a.floor4M)).toEqual([])
    const draws = projectModel(items, makeProjector(50, 0.6, 1), a.floor4M)
    expect(draws.filter((d) => d.k === 'vol').length).toBe(items.filter((i) => i.t === 'vol').length)
    expect(draws.some((d) => d.k === 'deck')).toBe(true)
    expect(draws.some((d) => d.k === 'flight' && d.kind === 'steps')).toBe(true)
  })
})

type Flight = Extract<ModelItem, { t: 'flight' }>
const flight = (way: number, from: XY, to: XY, rise = 6, inf = false, kind: Flight['kind'] = 'steps'): Flight => ({
  t: 'flight',
  kind,
  pts: [
    { xy: from, z: 0 },
    { xy: to, z: rise },
  ],
  b: { x0: Math.min(from[0], to[0]), y0: Math.min(from[1], to[1]), x1: Math.max(from[0], to[0]), y1: Math.max(from[1], to[1]) },
  z1: rise,
  inf,
  ways: [way],
  rise,
})

describe('flights (D23)', () => {
  it('merges a wide stair mapped as parallel ways into the middle one, keeping every way', () => {
    const five = [0, 2, 4, 6, 8].map((y, i) => flight(10 + i, [0, y], [12, y]))
    const out = mergeParallel(five)
    expect(out).toHaveLength(1)
    expect(out[0]!.pts[0]!.xy).toEqual([0, 4])
    expect(out[0]!.ways.sort()).toEqual([10, 11, 12, 13, 14])
  })

  it('keeps flights apart that are far, crossing, of another length or another kind', () => {
    const base = flight(1, [0, 0], [12, 0])
    expect(mergeParallel([base, flight(2, [0, 20], [12, 20])])).toHaveLength(2) // 20 m apart
    expect(mergeParallel([base, flight(3, [6, -6], [6, 6])])).toHaveLength(2) // at right angles
    expect(mergeParallel([base, flight(4, [0, 2], [30, 2])])).toHaveLength(2) // much longer
    expect(mergeParallel([base, flight(5, [0, 2], [12, 2], 6, false, 'esc')])).toHaveLength(2)
    // Reversed in plan is still parallel.
    expect(mergeParallel([base, flight(6, [12, 2], [0, 2])])).toHaveLength(1)
  })

  it('marks known flights with an uphill chevron and the rest with neutral treads', () => {
    const P = makeProjector(50, 1, 1)
    const draws = projectModel([flight(1, [0, 0], [12, 0]), flight(2, [0, 40], [12, 40], 6, true), flight(3, [0, 80], [12, 80], 0), flight(4, [30, 0], [30, 0.1], 6, true, 'lift')], P, 15)
    const marks = draws.map((d) => (d.k === 'flight' ? d.mark : undefined))
    expect(marks[0]).toMatchObject({ up: true })
    expect(marks[0]!.deg).toBeLessThan(0) // east and climbing: up the screen to the right
    expect(marks[1]).toMatchObject({ up: false }) // rise inferred
    expect(marks[2]).toMatchObject({ up: false }) // level ends
    expect(marks[3]).toBeNull() // a lift has no mark
  })

  it('stores every flight low end first, so the chevron points uphill', () => {
    const a = parseAccess(accessJson)
    for (const it of buildModel(a)) if (it.t === 'flight') expect(it.pts[0]!.z).toBeLessThanOrEqual(it.pts[it.pts.length - 1]!.z)
    const n = buildModel(a).filter((it) => it.t === 'flight').length
    expect(n).toBeLessThan(a.ways.filter((w) => w.k === 'steps' || w.k === 'esc' || w.k === 'lift').length) // parallel ways merged
  })
})

describe('projectWalk', () => {
  const pts: WalkPoint[] = [
    { xy: [0, 100], z: 6, kind: 'foot', d: 0, inf: false },
    { xy: [0, 120], z: 0, kind: 'steps', d: 20, inf: false },
  ]
  it('is the plan when flat', () => {
    expect(projectWalk(pts, makeProjector(0, 1, 1), 15)).toEqual([
      [0, 100],
      [0, 120],
    ])
  })
  it('lifts deck points by their height when tilted', () => {
    const P = makeProjector(50, 1, 1)
    const [deck, street] = projectWalk(pts, P, 15)
    expect(street![1]).toBeCloseTo(120 * P.c)
    expect(deck![1]).toBeCloseTo(100 * P.c - modelZ(6, 1, 15) * P.sn)
  })
})
