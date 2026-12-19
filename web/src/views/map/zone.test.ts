import { describe, expect, it } from 'vitest'
import contextJson from '@data/venue/tokyo-big-sight.context.json'
import { model, parseContext } from '../../data/bundled'
import { clampView, coverK } from '../../hooks/usePanZoom'
import { buildContext, nearbyPlace, placeContextLabels } from './context'
import { whereAt, zoneOf } from './zone'

const geo = buildContext(parseContext(contextJson))
const near = (p: [number, number]) => nearbyPlace(geo, p)

describe('zones', () => {
  it('splits 西南地区 into West and South', () => {
    expect(zoneOf(model.halls.get('E7')!)).toBe('east')
    expect(zoneOf(model.halls.get('W2')!)).toBe('west')
    expect(zoneOf(model.halls.get('S3')!)).toBe('south')
    expect(zoneOf(model.features.find((f) => f.id === 'conference-tower')!)).toBe('west')
    expect(zoneOf(model.features.find((f) => f.id === 'stn-rinkai')!)).toBeNull()
  })
})

describe('whereAt (zone chip)', () => {
  it('names the hall under the centre, with its floor', () => {
    const w = whereAt(model, model.halls.get('E1')!.anchor!, 1, near)
    expect([w.title, w.detail, w.zone]).toEqual(['東1', 'East Hall 1 · 1F', 'east'])
    expect(w.fit?.length).toBeGreaterThan(2)
  })

  it('splits the South building by floor (no per-hall outlines yet)', () => {
    const c = model.features.find((f) => f.id === 'south-building')!.centroid!
    expect(whereAt(model, c, 1, near).title).toBe('南1–2')
    expect(whereAt(model, c, 4, near).detail).toBe('South Halls 3–4 · 4F')
  })

  it('still says which hall when looking at the other floor', () => {
    expect(whereAt(model, model.halls.get('E2')!.anchor!, 4, near).title).toBe('東2')
  })

  it('is "Outdoors" off the venue, naming a nearby station', () => {
    const rinkai = geo.stations.find((s) => s.name.ja === '国際展示場駅')!
    const w = whereAt(model, [rinkai.at[0] + 20, rinkai.at[1]], 1, near)
    expect([w.title, w.detail, w.zone, w.fit]).toEqual(['Outdoors', 'near 国際展示場駅', null, null])
  })
})

describe('placeContextLabels', () => {
  it('puts every station label somewhere when nothing is in the way', () => {
    const out = placeContextLabels(geo, 1, [], [], false)
    expect(out.stations.length).toBe(geo.stations.length)
    expect(out.stations.every((p) => p.side === 'r' || p.side === 'l')).toBe(true)
  })

  it('moves a station label off a blocked side (e.g. the screen edge)', () => {
    const st = geo.stations[0]!
    const right = { x0: st.at[0] + 5, y0: -1e7, x1: 1e7, y1: 1e7 }
    const p = placeContextLabels(geo, 1, [], [right], false).stations.find((x) => x.st.id === st.id)
    expect(p?.side).not.toBe('r')
  })
})

describe('cover clamp (basemap edges never on screen)', () => {
  const b = { minX: 0, minY: 0, maxX: 1000, maxY: 2000 }
  const size = { w: 400, h: 800 }
  it('zooms out no further than the bounds covering the element', () => {
    expect(coverK(b, size)).toBeCloseTo(0.4)
  })
  it('keeps the viewport inside the bounds', () => {
    const v = clampView({ cx: -500, cy: 5000, k: 1 }, b, 0.4, 10, size)
    expect(v).toEqual({ k: 1, cx: 200, cy: 1600 })
  })
})
