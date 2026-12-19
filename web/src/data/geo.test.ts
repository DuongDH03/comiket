import { describe, expect, it } from 'vitest'
import venueRaw from '@data/venue/tokyo-big-sight.venue.json'
import { model, venue } from './bundled'
import { pointInPolygon, toLocal, uvToXY, xyToUV } from './geo'
import type { XY } from './schemas'

type RawFeature = { id: string; polygon: XY[] | null; polygonLatLng: XY[] | null }

describe('geo: TS projection matches tools/venue/build_venue.py', () => {
  for (const f of (venueRaw.features as unknown as RawFeature[]).filter((f) => f.polygon && f.polygonLatLng)) {
    it(`${f.id}`, () => {
      f.polygonLatLng!.forEach(([lat, lng], i) => {
        const [x, y] = toLocal(lat, lng, venue.frame)
        expect(Math.abs(x - f.polygon![i]![0])).toBeLessThan(0.02)
        expect(Math.abs(y - f.polygon![i]![1])).toBeLessThan(0.02)
      })
    })
  }
})

describe('geo: hall frames', () => {
  for (const h of model.halls.values()) {
    if (!h.frame || !h.polygon) continue
    it(`${h.id}: every polygon vertex is inside the frame's unit square`, () => {
      for (const p of h.polygon!) {
        const [u, v] = xyToUV(h.frame!, p)
        expect(u).toBeGreaterThan(-0.01)
        expect(u).toBeLessThan(1.01)
        expect(v).toBeGreaterThan(-0.01)
        expect(v).toBeLessThan(1.01)
      }
    })
    it(`${h.id}: the badge anchor is inside the hall and uv round-trips`, () => {
      // (frame centre may be outside: W1/W2 are L-shaped around the atrium)
      expect(pointInPolygon(h.anchor!, h.polygon!)).toBe(true)
      const [u, v] = xyToUV(h.frame!, uvToXY(h.frame!, 0.3, 0.7))
      expect(u).toBeCloseTo(0.3, 9)
      expect(v).toBeCloseTo(0.7, 9)
    })
  }
})

describe('venue model', () => {
  it('knows every C109 hall, with floors', () => {
    for (const h of model.event.halls) expect(model.halls.has(h.hall)).toBe(true)
    expect(model.halls.get('W3')!.floor).toBe(4)
    expect(model.halls.get('S4')!.floor).toBe(4)
    expect(model.halls.get('E1')!.floor).toBe(1)
    expect(model.halls.get('E4')!.use).toEqual(['closed'])
  })
  it('finds the hall from a GPS-like point', () => {
    const e2 = model.halls.get('E2')!
    expect(model.hallsAt(e2.anchor!).map((h) => h.id)).toEqual(['E2'])
  })
  it('groups the unsplit South halls per floor', () => {
    const f1 = model.badgeGroups(1).find((g) => g.halls.includes('S1'))!
    expect(f1.halls).toEqual(['S1', 'S2'])
    const f4 = model.badgeGroups(4).find((g) => g.halls.includes('S3'))!
    expect(f4.halls).toEqual(['S3', 'S4'])
  })
  it('converts the Yurikamome station to local coordinates near its venue point', () => {
    const stn = venue.features.find((f) => f.id === 'stn-yurikamome')!
    const raw = (venueRaw.features as unknown as { id: string; pointLatLng?: XY }[]).find((f) => f.id === 'stn-yurikamome')!
    const [x, y] = toLocal(raw.pointLatLng![0], raw.pointLatLng![1], venue.frame)
    expect(Math.hypot(x - stn.point![0], y - stn.point![1])).toBeLessThan(0.05)
  })
})
