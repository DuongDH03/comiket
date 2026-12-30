import { describe, expect, it } from 'vitest'
import { model } from '../../data/bundled'
import type { XY } from '../../data/schemas'
import {
  classifyTwoFinger,
  clampView,
  coverK,
  fitView,
  screenToWorld,
  tiltAfter,
  tiltCos,
  TILT_MAX,
  viewBoxOf,
  worldToScreen,
  zoomAt,
  type View,
} from '../../hooks/usePanZoom'
import { buildStack, floorZ, frontLeft, heightScale, makeProjector, routeRuns, signedArea, wallFaces } from './tilt'

const size = { w: 390, h: 700 }
const close = (a: XY, b: XY, eps = 1e-6) => {
  expect(a[0]).toBeCloseTo(b[0], -Math.log10(eps))
  expect(a[1]).toBeCloseTo(b[1], -Math.log10(eps))
}
/** Apply an SVG "matrix(a b c d e f)" string to a point. */
function applyMatrix(m: string, p: XY): XY {
  const [a, b, c, d, e, f] = m.slice(7, -1).split(' ').map(Number) as [number, number, number, number, number, number]
  return [a * p[0] + c * p[1] + e, b * p[0] + d * p[1] + f]
}
/** Screen px of a plane-space point under the viewBox. */
function planeToScreen(v: View, p: XY): XY {
  const [x0, y0, w] = viewBoxOf(v, size).split(' ').map(Number) as [number, number, number]
  const k = size.w / w
  return [(p[0] - x0) * k, (p[1] - y0) * k]
}

describe('tilted view maths (usePanZoom)', () => {
  const flat: View = { cx: 100, cy: -50, k: 2 }
  const tilted: View = { ...flat, t: 50 }

  it('is the identity change at t = 0', () => {
    expect(tiltCos(flat)).toBe(1)
    expect(tiltCos({ ...flat, t: 0 })).toBe(1)
    expect(viewBoxOf(flat, size)).toBe('2.50 -225.00 195.00 350.00')
    expect(screenToWorld(flat, size, [0, 0])).toEqual([2.5, -225])
    expect(zoomAt(flat, size, 4, [195, 350])).toEqual({ k: 4, cx: 100, cy: -50 })
  })

  it('round-trips screen <-> world on the tilted plane', () => {
    for (const p of [[0, 0], [195, 350], [380, 12], [17, 690]] as XY[]) close(worldToScreen(tilted, size, screenToWorld(tilted, size, p)), p)
    // The centre of the view is at the centre of the screen, and depth is foreshortened by cos t.
    close(worldToScreen(tilted, size, [100, -50]), [195, 350])
    const c = Math.cos((50 * Math.PI) / 180)
    close(worldToScreen(tilted, size, [100, -40]), [195, 350 + 10 * 2 * c])
  })

  it('draws the plane where screenToWorld says it is (viewBox in plane space)', () => {
    const P = makeProjector(50, 0.5, 1)
    for (const w of [[100, -50], [60, 20], [130, -140]] as XY[]) close(planeToScreen(tilted, P.pt(w)), worldToScreen(tilted, size, w), 1e-2)
  })

  it('zooms about a screen point without moving it, tilted', () => {
    const p: XY = [300, 120]
    const before = screenToWorld(tilted, size, p)
    const z = zoomAt(tilted, size, 5, p)
    expect(z.t).toBe(50)
    close(screenToWorld(z, size, p), before)
  })

  it('fits and covers the extra depth a tilt shows', () => {
    const b = { minX: 0, minY: 0, maxX: 100, maxY: 400 }
    const c = tiltCos(tilted)
    expect(fitView(b, size, 0, c).k).toBeCloseTo(Math.min(390 / 100, 700 / (400 * c)))
    expect(coverK(b, { w: 390, h: 700 }, c)).toBeCloseTo(Math.max(3.9, 700 / (400 * c)))
    // Clamping keeps the tilt, within [0, TILT_MAX], and keeps the visible ground inside the bounds.
    const v = clampView({ cx: 50, cy: 0, k: 4, t: 80 }, b, 1, 10, size)
    expect(v.t).toBe(TILT_MAX)
    expect(v.cy - size.h / (v.k * tiltCos(v)) / 2).toBeCloseTo(0)
    expect(clampView({ cx: 50, cy: 200, k: 4 }, b, 1, 10, size).t).toBeUndefined()
  })
})

describe('two-finger gestures', () => {
  const a0: XY = [100, 400]
  const b0: XY = [260, 400]
  const both = (dx: number, dy: number, spread = 0) => classifyTwoFinger(a0, b0, [a0[0] + dx - spread, a0[1] + dy], [b0[0] + dx + spread, b0[1] + dy])

  it('waits for real movement, and for the second finger to report', () => {
    expect(both(0, -6)).toBe('wait')
    expect(classifyTwoFinger(a0, b0, [100, 388], b0)).toBe('wait')
  })
  it('tilts on a vertical drag together, either way', () => {
    expect(both(0, -20)).toBe('tilt')
    expect(both(3, 24)).toBe('tilt')
  })
  it('pinches on spread, sideways moves, or one still finger', () => {
    expect(both(0, -20, 15)).toBe('pinch')
    expect(both(25, -5)).toBe('pinch')
    expect(classifyTwoFinger(a0, b0, [100, 370], b0)).toBe('pinch')
    // Fingers one above the other: never a tilt.
    expect(classifyTwoFinger([180, 300], [190, 500], [180, 280], [190, 480])).toBe('pinch')
  })
  it('maps drag up to a steeper tilt, clamped', () => {
    expect(tiltAfter(0, -100)).toBeCloseTo(35)
    expect(tiltAfter(30, 200)).toBe(0)
    expect(tiltAfter(30, -1000)).toBe(TILT_MAX)
  })
})

describe('projector', () => {
  it('is the identity when flat (same objects, no transform)', () => {
    const P = makeProjector(0, 0.5, 4)
    const p: XY = [3, 4]
    expect(P.pt(p, 1, 10)).toBe(p)
    expect(P.matrix(1)).toBeUndefined()
    expect(P.dz(1)).toBe(0)
  })

  it('puts the current floor at zero and 4F above 1F', () => {
    const s = 0.5
    const on1 = makeProjector(45, s, 1)
    const on4 = makeProjector(45, s, 4)
    expect(on1.dz(1)).toBe(0)
    expect(on4.dz(4)).toBe(0)
    expect(on1.dz(4)).toBeCloseTo(floorZ(4, s))
    expect(on4.dz(1)).toBeCloseTo(-floorZ(4, s))
    // 4F draws higher on screen (smaller y) than the same spot on 1F, in either view.
    for (const P of [on1, on4]) expect(P.pt([0, 100], 4)[1]).toBeLessThan(P.pt([0, 100], 1)[1])
    // y is foreshortened by cos t on the current floor.
    expect(on1.pt([7, 100])).toEqual([7, 100 * Math.cos(Math.PI / 4)])
  })

  it('matrix(fl, h) agrees with pt(p, fl, h)', () => {
    const P = makeProjector(37, 1.2, 1)
    for (const fl of [1, 4] as const)
      for (const p of [[10, 20], [-300, 450]] as XY[]) close(applyMatrix(P.matrix(fl, 3)!, p), P.pt(p, fl, 3), 1e-2)
  })

  it('scales heights down only when zoomed far out', () => {
    expect(heightScale(0.3)).toBe(1)
    expect(heightScale(0.75)).toBe(1)
    expect(heightScale(2.2)).toBeCloseTo(0.55)
    expect(heightScale(5)).toBe(0.55)
  })
})

describe('extruded walls', () => {
  // A 10 m square, x east / y south. ccw and cw rings must give the same faces.
  const sq: XY[] = [[0, 0], [10, 0], [10, 10], [0, 10]]
  const P = makeProjector(50, 1, 1)

  it('shows the south wall from outside and the north wall from inside', () => {
    for (const ring of [sq, [...sq].reverse()]) {
      const f = wallFaces(ring, P, 1, 0, 5)
      expect(f.front).toHaveLength(1)
      expect(f.back).toHaveLength(1)
      // Front face: the south edge (y = 10), rising up the screen.
      const ys = f.front[0]!.map((p) => p[1])
      expect(Math.max(...ys)).toBeCloseTo(10 * P.c)
      expect(Math.min(...ys)).toBeCloseTo(10 * P.c - 5 * P.sn)
      expect(Math.max(...f.back[0]!.map((p) => p[1]))).toBeCloseTo(0)
    }
    expect(Math.sign(signedArea(sq))).toBe(-Math.sign(signedArea([...sq].reverse())))
  })

  it('has nothing to extrude when flat', () => {
    expect(wallFaces(sq, makeProjector(0, 1, 1), 1, 0, 5)).toEqual({ front: [], back: [] })
  })
})

describe('the stack (which footprints rise)', () => {
  const stack = buildStack(model)
  const ids = (bs: { id: string }[]) => bs.map((b) => b.id).sort()

  it('raises the 4F halls and the rooftop, and lets the South building stand in for S3/S4', () => {
    expect(ids(stack.upper)).toEqual(expect.arrayContaining(['W3', 'W4', 'west-rooftop', 'south-building']))
    expect(ids(stack.standIns)).toEqual(['south-building'])
    expect(stack.upper.find((b) => b.id === 'south-building')?.approx).toBe(true)
    expect(stack.upper.find((b) => b.id === 'W3')?.zone).toBe('west')
  })

  it('keeps 1F halls low, and never a building already standing in upstairs', () => {
    expect(ids(stack.lower)).toEqual(expect.arrayContaining(['E1', 'E7', 'W1', 'W2']))
    expect(ids(stack.lower)).not.toContain('south-building')
    expect(stack.lower.some((b) => b.id === 'W3')).toBe(false)
  })

  it('gives closed halls neutral walls', () => {
    const closed = [...model.halls.values()].filter((h) => h.use.includes('closed') && h.polygon).map((h) => h.id)
    for (const b of [...stack.lower, ...stack.upper]) if (closed.includes(b.id)) expect(b.zone).toBeNull()
    expect(stack.lower.find((b) => b.id === 'E1')?.zone).toBe('east')
  })

  it('finds the front-left corner of a group', () => {
    expect(frontLeft([{ id: 'a', poly: [[0, 0], [10, 0], [10, 10], [0, 10]], zone: null, approx: false }])).toEqual([0, 10])
    expect(frontLeft([])).toBeNull()
  })
})

describe('route runs', () => {
  const pts = [
    { xy: [0, 0] as XY, floor: 1 as const },
    { xy: [10, 0] as XY, floor: 1 as const },
    { xy: [20, 0] as XY, floor: 4 as const },
    { xy: [30, 0] as XY, floor: 4 as const },
    { xy: [40, 0] as XY, floor: 1 as const },
  ]
  it('flat: only runs on this floor, like the 2D map always drew', () => {
    const r = routeRuns(pts, makeProjector(0, 1, 1))
    expect(r.on).toEqual([[[0, 0], [10, 0]]])
  })
  it('tilted: the other floor and the hops between floors are drawn too', () => {
    const P = makeProjector(40, 1, 1)
    const r = routeRuns(pts, P)
    expect(r.on).toHaveLength(1)
    // 4F run, plus 1F->4F and 4F->1F hops.
    expect(r.off).toHaveLength(3)
    expect(r.off.some((seg) => seg.length === 2 && seg[0]![1] === 0 && seg[1]![1] < 0)).toBe(true)
  })
})
