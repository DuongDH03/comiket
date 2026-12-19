import { describe, expect, it } from 'vitest'
import contextJson from '@data/venue/tokyo-big-sight.context.json'
import { pointInPolygon } from './geo'
import { loadContext, model, parseContext, venue } from './bundled'
import type { XY } from './schemas'

const ring = (flat: number[]): XY[] => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i]!, flat[2 * i + 1]!] as XY)

describe('venue context (basemap)', () => {
  const ctx = parseContext(contextJson)

  it('shares the venue frame and loads lazily', async () => {
    expect(ctx.venue).toBe(venue.id)
    expect((await loadContext()).rect).toEqual(ctx.rect)
    expect(() => parseContext({ ...ctx, origin: { lat: 0, lng: 0 } })).toThrow()
  })

  it('covers the venue and both access stations', () => {
    const [x0, y0, x1, y1] = ctx.rect
    const b = model.bounds
    expect(x0 < b.minX && y0 < b.minY && x1 > b.maxX && y1 > b.maxY).toBe(true)
    const names = ctx.stations.map((s) => s.name.ja)
    expect(names).toContain('東京ビッグサイト駅')
    expect(names).toContain('国際展示場駅')
  })

  it('puts the venue on land and the bay in the water', () => {
    const onLand = (p: XY) => ctx.land.some((poly) => pointInPolygon(p, ring(poly[0]!)))
    const e1 = model.halls.get('E1')!.anchor!
    expect(onLand(e1)).toBe(true)
    const bay = ctx.labels.find((l) => l.id === 'water-bay')!
    expect(onLand(bay.at)).toBe(false)
  })

  it('stays small enough to bundle', () => {
    expect(JSON.stringify(contextJson).length).toBeLessThan(250_000)
  })
})
