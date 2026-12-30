import { describe, expect, it } from 'vitest'
import { FLOOR_COST, planRoute, walkLabel, type Stop } from './route'

const s = (id: string, x: number, y = 0, priority = 2, floor = 1): Stop => ({ id, xy: [x, y], floor, priority })

describe('planRoute', () => {
  it('walks a line end to end instead of zig-zagging', () => {
    const r = planRoute([s('c', 20), s('a', 0), s('e', 40), s('b', 10), s('d', 30)])
    const asc = ['a', 'b', 'c', 'd', 'e']
    expect([asc, [...asc].reverse()]).toContainEqual(r.order)
    expect(r.total).toBeCloseTo(40)
  })

  it('starts from where you are', () => {
    const r = planRoute([s('a', 0), s('b', 10), s('c', 20)], { xy: [25, 0], floor: 1 })
    expect(r.order).toEqual(['c', 'b', 'a'])
    expect(r.leg.get('c')).toBeCloseTo(5)
    expect(r.total).toBeCloseTo(25)
  })

  it('does musts first, then continues from the last must', () => {
    const r = planRoute([s('near', 1), s('must-far', 100, 0, 1), s('mid', 50)], { xy: [0, 0], floor: 1 })
    expect(r.order[0]).toBe('must-far')
    expect(r.order).toEqual(['must-far', 'mid', 'near'])
  })

  it('puts hall-only (approximate) stops after the exact ones, even musts', () => {
    const r = planRoute([{ ...s('hall-must', 1, 0, 1), approx: true }, s('far', 300), s('near', 2)], { xy: [0, 0], floor: 1 })
    expect(r.order).toEqual(['near', 'far', 'hall-must'])
  })

  it('charges for floor changes, so one floor is finished first', () => {
    const r = planRoute([s('up1', 0, 0, 2, 4), s('dn1', 5), s('up2', 10, 0, 2, 4), s('dn2', 15)], { xy: [0, 0], floor: 1 })
    const floors = r.order.map((id) => (id.startsWith('up') ? 4 : 1))
    // at most one switch between floors
    const switches = floors.slice(1).filter((f, i) => f !== floors[i]).length
    expect(switches).toBe(1)
    expect(r.total).toBeGreaterThanOrEqual(FLOOR_COST)
  })

  it('is deterministic and handles empty / single inputs', () => {
    expect(planRoute([]).order).toEqual([])
    expect(planRoute([s('x', 3)]).order).toEqual(['x'])
    const pts = Array.from({ length: 40 }, (_, i) => s(`p${i}`, (i * 37) % 101, (i * 53) % 89))
    expect(planRoute(pts).order).toEqual(planRoute([...pts].reverse()).order)
  })

  it('beats the naive id order on a scattered set', () => {
    const pts = Array.from({ length: 30 }, (_, i) => s(`p${String(i).padStart(2, '0')}`, (i * 37) % 101, (i * 53) % 89))
    let naive = 0
    for (let i = 1; i < pts.length; i++) naive += Math.hypot(pts[i]!.xy[0] - pts[i - 1]!.xy[0], pts[i]!.xy[1] - pts[i - 1]!.xy[1])
    expect(planRoute(pts).total).toBeLessThan(naive * 0.5)
  })
})

describe('walkLabel', () => {
  it('rounds for humans', () => {
    expect(walkLabel(3)).toBe('~10 m')
    expect(walkLabel(244)).toBe('~240 m')
    expect(walkLabel(1234)).toBe('~1.2 km')
  })
})

describe('planRoute with a long list and no start', () => {
  it('stays quick: 360 stops without trying (and tidying) every first stop', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const pts = Array.from({ length: 360 }, (_, i) => s(`p${i}`, rnd() * 400, rnd() * 200, 1))
    const t0 = performance.now()
    const r = planRoute(pts)
    // It took over 10 s before; the bound is loose for slow CI machines.
    expect(performance.now() - t0).toBeLessThan(3000)
    expect(new Set(r.order).size).toBe(360)
  })
})
