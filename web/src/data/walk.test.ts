import { describe, expect, it } from 'vitest'
import accessJson from '@data/venue/tokyo-big-sight.access.json'
import { loadAccess, parseAccess, venue } from './bundled'
import { AccessFile } from './schemas'
import { buildWalkGraph, edgeSecs, stepFreeAlternative, walkEffort, walkMinutes, walkProfile, walkRoute, walkSummary, WALK_MPS } from './walk'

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
    expect(r.flights).toEqual([{ n: 1, kind: 'steps', dir: null, i0: 1, i1: 2, ways: [1] }]) // inferred: no direction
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

  it('numbers flights in walking order and says up or down only when the data does', () => {
    const f = fixture()
    // Tag the flight's heights (not inferred), and add an escalator back up after the door.
    const tagged = AccessFile.parse({
      ...f,
      nodes: [...f.nodes, 92, 0, 6],
      inferred: [],
      ways: [{ k: 'foot', n: [0, 1] }, { k: 'steps', n: [1, 2] }, { k: 'foot', n: [2, 3] }, { k: 'esc', n: [3, 5] }],
      goals: [{ id: 'hall', name: { ja: 'ホール', en: 'Hall' }, nodes: [5] }],
    })
    const r = walkRoute(buildWalkGraph(tagged), 'stn', 'hall')!
    expect(r.flights.map((x) => [x.n, x.kind, x.dir])).toEqual([
      [1, 'steps', 'down'],
      [2, 'esc', 'up'],
    ])
    expect([r.stairs, r.escalators, r.lifts]).toEqual([1, 1, 0])
    expect(r.pts.map((p) => p.d)).toEqual([0, 40, 52, 72, 92])
  })

  it('counts a staircase mapped in pieces once', () => {
    const f = fixture()
    const split = AccessFile.parse({
      ...f,
      nodes: [...f.nodes, 46, 0, 3],
      inferred: [],
      ways: [{ k: 'foot', n: [0, 1] }, { k: 'steps', n: [1, 5] }, { k: 'steps', n: [5, 2] }, { k: 'foot', n: [2, 3] }],
    })
    const r = walkRoute(buildWalkGraph(split), 'stn', 'hall')!
    expect(r.flights).toEqual([{ n: 1, kind: 'steps', dir: 'down', i0: 1, i1: 3, ways: [1, 2] }])
    expect(r.stairs).toBe(1)
  })

  it('profiles the walk from the side: share of the way across, metres up, guesses marked', () => {
    const r = walkRoute(g, 'stn', 'hall')!
    const p = walkProfile(r, 6)
    expect(p.zMax).toBe(6)
    expect(p.pts.map((q) => [q.x, q.z])).toEqual([
      [0, 6],
      [40 / 72, 6],
      [52 / 72, 0],
      [1, 0],
    ])
    // Node 2 (the stair foot) is inferred: the stair and the walk on from it are dashed.
    expect(p.pts.map((q) => q.guess)).toEqual([false, false, true, true])
    expect(p.flights).toEqual([{ n: 1, kind: 'steps', dir: null, x0: 40 / 72, x1: 52 / 72, z0: 6, z1: 0 }])
    // A flat walk keeps a deck storey of headroom; the step-free ramp has no flights.
    const alt = walkProfile(stepFreeAlternative(g, r)!, 6)
    expect(alt.flights).toEqual([])
    expect(alt.zMax).toBe(6)
  })

  it('numbers the real walks: chips match the counts, and No stairs drops the stairs', () => {
    const a = parseAccess(accessJson)
    const rg = buildWalkGraph(a)
    for (const s of a.starts)
      for (const goal of a.goals) {
        const r = walkRoute(rg, s.id, goal.id)!
        expect(r.flights.map((x) => x.n)).toEqual(r.flights.map((_, i) => i + 1))
        expect(r.stairs + r.escalators + r.lifts).toBe(r.flights.length)
        const alt = stepFreeAlternative(rg, r)
        if (alt) expect(alt.flights.some((x) => x.kind === 'steps')).toBe(false)
      }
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
