import { describe, expect, it } from 'vitest'
import accessJson from '@data/venue/tokyo-big-sight.access.json'
import { loadAccess, parseAccess, venue } from './bundled'
import { AccessFile } from './schemas'
import { buildWalkGraph, edgeSecs, stepFreeAlternative, walkEffort, walkMinutes, walkRoute, walkSummary, WALK_MPS } from './walk'

/**
 * A fixture station deck at 6 m with two ways down to a hall door at street level:
 *
 *   exit 0 ─(40 m deck)─ 1 ═steps═ 2 ─(20 m)─ 3 door
 *                        1 ─(60 m ramp, 6 m → 0)─ 4 ─(30 m)─ 3
 */
function fixture(): AccessFile {
  return AccessFile.parse({
    schema: 'access/1',
    venue: 'test',
    attribution: 'test',
    origin: { lat: 0, lng: 0 },
    floor4M: 15,
    deckM: 6,
    volumes: [{ id: 'way/1', role: 'tower', part: 'pyramid', z0: 25, z1: 29, poly: [0, 0, 10, 0, 10, 10, 0, 10] }],
    // 0: exit, 1: deck end, 2: stair foot, 3: door, 4: ramp foot
    nodes: [0, 0, 6, 40, 0, 6, 52, 0, 0, 72, 0, 0, 40, 60, 0],
    inferred: [2],
    ways: [
      { k: 'foot', n: [0, 1] },
      { k: 'steps', n: [1, 2], inf: 1 },
      { k: 'foot', n: [2, 3] },
      { k: 'foot', n: [1, 4] },
      { k: 'road', n: [4, 3] },
    ],
    starts: [{ id: 'stn', name: { ja: '駅', en: 'Stn' }, at: [0, 0], nodes: [0] }],
    goals: [{ id: 'hall', name: { ja: 'ホール', en: 'Hall' }, nodes: [3] }],
  })
}

describe('access file', () => {
  it('parses the bundled file in the venue frame, lazily', async () => {
    const a = parseAccess(accessJson)
    expect(a.venue).toBe(venue.id)
    expect((await loadAccess()).ways.length).toBe(a.ways.length)
    expect(() => parseAccess({ ...a, origin: { lat: 1, lng: 1 } })).toThrow()
  })

  it('rejects node indices out of range', () => {
    const f = fixture()
    expect(() => AccessFile.parse({ ...f, ways: [...f.ways, { k: 'foot', n: [0, 99] }] })).toThrow()
  })

  it('has the Conference Tower as tagged: four inverted pyramids, 25 to 53 m', () => {
    const a = parseAccess(accessJson)
    const pyr = a.volumes.filter((v) => v.part === 'pyramid')
    expect(pyr.length).toBe(28) // 4 pyramids x 7 tiers (L2..L8)
    expect(Math.min(...pyr.map((v) => v.z0))).toBe(25)
    expect(Math.max(...pyr.map((v) => v.z1))).toBe(53)
    expect(a.volumes.filter((v) => v.part === 'column').every((v) => v.z1 === 58)).toBe(true)
  })

  it('stays small enough to bundle', () => {
    expect(JSON.stringify(accessJson).length).toBeLessThan(100_000)
  })
})

describe('walkRoute', () => {
  const g = buildWalkGraph(fixture())

  it('takes the stairs when they are faster, and counts the flight', () => {
    const r = walkRoute(g, 'stn', 'hall')!
    expect(r.pts.map((p) => p.xy[0])).toEqual([0, 40, 52, 72])
    expect(r.stairs).toBe(1)
    expect(r.metres).toBeCloseTo(72)
    expect(r.secs).toBeCloseTo(40 / WALK_MPS + edgeSecs('steps', 12, 6) + 20 / WALK_MPS)
    expect(r.stairsAt).toEqual([{ xy: [46, 0], z: 3 }])
    expect(r.pts[2]).toMatchObject({ kind: 'steps', z: 0 })
  })

  it('finds the step-free way round (the ramp), slower', () => {
    const r = walkRoute(g, 'stn', 'hall')!
    const alt = stepFreeAlternative(g, r)!
    expect(alt.stairs).toBe(0)
    expect(alt.pts.map((p) => p.xy)).toEqual([[0, 0], [40, 0], [40, 60], [72, 0]])
    expect(alt.secs).toBeGreaterThan(r.secs)
    expect(walkEffort(alt)).toBe('no stairs')
  })

  it('summarises for the banner', () => {
    const r = walkRoute(g, 'stn', 'hall')!
    expect(walkMinutes(r)).toBe('~1 min') // 90 s
    expect(walkSummary(r)).toBe('~1 min · 1 set of stairs')
    expect(walkEffort({ stairs: 2, escalators: 1, lifts: 1 })).toBe('2 sets of stairs · 1 escalator · 1 lift')
  })

  it('returns null for an unknown station or hall', () => {
    expect(walkRoute(g, 'nope', 'hall')).toBeNull()
    expect(walkRoute(g, 'stn', 'nope')).toBeNull()
  })

  it('walks the real network: both stations reach every hall building in a plausible time', () => {
    const a = parseAccess(accessJson)
    const rg = buildWalkGraph(a)
    for (const s of a.starts)
      for (const goal of a.goals) {
        const r = walkRoute(rg, s.id, goal.id)
        expect(r, `${s.id} -> ${goal.id}`).not.toBeNull()
        // Big Sight is 3-15 minutes from either station on foot.
        expect(r!.secs / 60).toBeGreaterThan(3)
        expect(r!.secs / 60).toBeLessThan(20)
      }
  })
})
