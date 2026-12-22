import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyLookup, backoff, withBaked, handleOf, healAvatarCache, healStored, isProfileImage, readFx, STALE_MS } from './avatars'

// In-memory stand-in for IndexedDB (idb-keyval), shared by the module under test.
const idb = vi.hoisted(() => new Map<string, unknown>())
vi.mock('idb-keyval', () => ({
  createStore: () => ({}),
  get: async (k: string) => idb.get(k),
  set: async (k: string, v: unknown) => void idb.set(k, v),
}))

// The baked list (D25) is controlled per test; empty means every handle is looked up.
const baked = vi.hoisted(() => new Map<string, string>())
vi.mock('./bundled', () => ({ loadBakedAvatars: async () => baked }))

const GOOD = 'https://pbs.twimg.com/profile_images/1017810510887059456/6OunofYM_200x200.jpg'
// What older versions stored when fxtwitter failed. For kedamaa and ishi_kei it
// served X's logged-out "See what's happening" banner (1202x634 JPEG, 117124 bytes).
const UNAVATAR = 'https://unavatar.io/x/kedamaa?fallback=false'

describe('handleOf', () => {
  it('finds X/Twitter handles in links', () => {
    expect(handleOf({ links: ['https://comicmarket-labo.com/c109/circle/1/', 'https://x.com/mignon'] })).toBe('mignon')
    expect(handleOf({ links: ['https://twitter.com/ECC12_8/status/1604048128591941633'] })).toBe('ECC12_8')
    expect(handleOf({ links: ['https://mobile.twitter.com/abc_1?lang=ja'] })).toBe('abc_1')
  })
  it('ignores non-profile paths and other sites', () => {
    expect(handleOf({ links: ['https://x.com/i/web/status/1', 'https://x.com/intent/follow?x=1'] })).toBeNull()
    expect(handleOf({ links: ['https://www.pixiv.net/users/1', 'https://www.sotwe.com/climbcrown'] })).toBeNull()
    expect(handleOf({ links: [] })).toBeNull()
  })
})

describe('isProfileImage', () => {
  it('accepts only real X profile pictures', () => {
    expect(isProfileImage(GOOD)).toBe(true)
    expect(isProfileImage('https://pbs.twimg.com/profile_images/3321894517/3d3a0d8abfb0b10bf497a94f719c8e22_200x200.jpeg')).toBe(true)
    expect(isProfileImage(UNAVATAR)).toBe(false)
    expect(isProfileImage('https://abs.twimg.com/rweb/ssr/default/v2/og/image.png')).toBe(false) // login-wall banner
    expect(isProfileImage('https://abs.twimg.com/sticky/default_profile_images/default_profile_200x200.png')).toBe(false)
    expect(isProfileImage('https://pbs.twimg.com/profile_banners/1/2')).toBe(false)
    expect(isProfileImage('http://pbs.twimg.com/profile_images/1/a.jpg')).toBe(false)
    expect(isProfileImage(null)).toBe(false)
  })
})

describe('readFx', () => {
  it('takes the 200x200 picture and the display name', () => {
    const body = { code: 200, user: { name: 'mignon@3日目東ア05ab', avatar_url: GOOD.replace('_200x200.', '_normal.') } }
    expect(readFx(200, body)).toEqual({ kind: 'found', avatar: GOOD, xName: 'mignon@3日目東ア05ab' })
  })
  it('a default or odd avatar is "no picture", not a picture', () => {
    const body = { user: { name: 'x', avatar_url: 'https://abs.twimg.com/sticky/default_profile_images/default_profile_normal.png' } }
    expect(readFx(200, body)).toEqual({ kind: 'found', avatar: null, xName: 'x' })
  })
  it('a suspended account is gone', () => {
    expect(readFx(404, { code: 404, message: 'User is suspended', reason: 'suspended' })).toEqual({ kind: 'gone' })
  })
  it('"User not found" is a retry: fxtwitter says it for live accounts when its upstream struggles', () => {
    expect(readFx(404, { code: 404, message: 'User not found' })).toEqual({ kind: 'retry', status: 404 })
  })
  it('rate limits, outages and HTML are retries, never results', () => {
    expect(readFx(429, null, '120')).toEqual({ kind: 'retry', status: 429, after: 120_000 })
    expect(readFx(429, null)).toEqual({ kind: 'retry', status: 429 })
    expect(readFx(503, null)).toEqual({ kind: 'retry', status: 503 })
    expect(readFx(200, null)).toEqual({ kind: 'retry', status: 200 }) // HTML / non-JSON
    expect(readFx(200, { code: 200 })).toEqual({ kind: 'retry', status: 200 })
  })
})

describe('applyLookup', () => {
  const now = 1_000_000_000_000
  it('a failure keeps the last good picture and backs off further each time', () => {
    const good = applyLookup(undefined, 'mignon', { kind: 'found', avatar: GOOD, xName: 'm' }, now)
    expect(good).toMatchObject({ avatar: GOOD, ts: now, next: now + STALE_MS })
    const f1 = applyLookup(good, 'mignon', { kind: 'retry', status: 0 }, now)
    expect(f1).toMatchObject({ avatar: GOOD, xName: 'm', fails: 1, next: now + backoff(1) })
    const f2 = applyLookup(f1, 'mignon', { kind: 'retry', status: 429, after: 1000 }, now)
    expect(f2).toMatchObject({ avatar: GOOD, fails: 2, next: now + backoff(2) })
    expect(backoff(2)).toBeGreaterThan(backoff(1))
    expect(backoff(99)).toBe(24 * 3600_000)
    const ok = applyLookup(f2, 'mignon', { kind: 'found', avatar: GOOD, xName: 'm' }, now)
    expect(ok.fails).toBeUndefined()
  })
  it('a long Retry-After wins over the backoff', () => {
    expect(applyLookup(undefined, 'a', { kind: 'retry', status: 429, after: 3 * 3600_000 }, now).next).toBe(now + 3 * 3600_000)
  })
})

describe('healStored', () => {
  it('drops an old unavatar picture and makes the lookup due now', () => {
    const old = { handle: 'kedamaa', avatar: UNAVATAR, xName: null, ts: Date.now() - STALE_MS + 3600_000 }
    expect(healStored(old, 'kedamaa')).toEqual({ handle: 'kedamaa', avatar: null, xName: null, ts: 0, next: 0 })
  })
  it('keeps a good old record and derives when it is due', () => {
    const old = { handle: 'mignon', avatar: GOOD, xName: 'm', ts: 5 }
    expect(healStored(old, 'mignon')).toEqual({ handle: 'mignon', avatar: GOOD, xName: 'm', ts: 5, next: 5 + STALE_MS })
  })
  it('ignores junk', () => {
    expect(healStored(undefined, 'a')).toBeNull()
    expect(healStored('x', 'a')).toBeNull()
  })
})

describe('healAvatarCache', () => {
  it('deletes cached images that are not real profile pictures', async () => {
    const keys = [GOOD, UNAVATAR, 'https://unavatar.io/x/ishi_kei?fallback=false'].map((url) => ({ url }) as Request)
    const deleted: string[] = []
    const cache = { keys: async () => keys, delete: async (r: RequestInfo | URL) => (deleted.push((r as Request).url), true) }
    expect(await healAvatarCache(cache)).toBe(2)
    expect(deleted).toEqual([UNAVATAR, 'https://unavatar.io/x/ishi_kei?fallback=false'])
  })
})

describe('profileFor (lookup queue)', () => {
  const fx = new Map<string, () => Response>()
  const calls: string[] = []
  const json = (status: number, body: unknown, headers: Record<string, string> = {}) => () =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })

  beforeEach(() => {
    idb.clear()
    baked.clear()
    fx.clear()
    calls.length = 0
    vi.resetModules()
    vi.stubGlobal('fetch', async (u: string) => {
      const h = decodeURIComponent(u.split('/').pop()!)
      calls.push(h)
      const r = fx.get(h)
      if (!r) throw new TypeError('network')
      return r()
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  async function settle(mod: typeof import('./avatars'), handles: string[]) {
    // Render-like polling: every emit re-reads every handle, as the list does.
    const unsub = mod.subscribeAvatars(() => handles.forEach(mod.profileFor))
    handles.forEach(mod.profileFor)
    await vi.waitFor(() => expect(handles.every((h) => mod.profileFor(h) && Date.now() < mod.profileFor(h)!.next)).toBe(true), { timeout: 12000 })
    unsub()
  }

  it('uses a baked picture without any lookup, and a stored picture wins over it (D25)', async () => {
    const OLD = 'https://pbs.twimg.com/profile_images/1/old_200x200.jpg'
    baked.set('mignon', GOOD).set('kedamaa', GOOD)
    idb.set('kedamaa', { handle: 'kedamaa', avatar: OLD, xName: null, ts: Date.now(), next: Date.now() + STALE_MS })
    const mod = await import('./avatars')
    // handles are matched case-insensitively against the baked list
    await vi.waitFor(() => expect(mod.profileFor('Mignon')?.avatar).toBe(GOOD))
    await vi.waitFor(() => expect(mod.profileFor('kedamaa')?.avatar).toBe(OLD))
    await new Promise((r) => setTimeout(r, 1200))
    expect(calls).toEqual([])
    expect(idb.has('Mignon')).toBe(false) // baked records stay in memory
  }, 15000)

  it('heals a stored unavatar result: looks it up again once and stores the real picture', async () => {
    idb.set('kedamaa', { handle: 'kedamaa', avatar: UNAVATAR, xName: null, ts: Date.now() })
    fx.set('kedamaa', json(200, { user: { name: 'k', avatar_url: GOOD.replace('_200x200.', '_normal.') } }))
    const mod = await import('./avatars')
    await settle(mod, ['kedamaa'])
    expect(mod.profileFor('kedamaa')?.avatar).toBe(GOOD)
    expect(idb.get('kedamaa')).toMatchObject({ avatar: GOOD })
    expect(calls).toEqual(['kedamaa'])
  }, 15000)

  it('one lookup per handle, even with re-renders; a failure shows the monogram and is not final', async () => {
    fx.set('mignon', json(200, { user: { name: 'm', avatar_url: GOOD } }))
    fx.set('ishi_kei', json(404, { code: 404, reason: 'suspended' }))
    fx.set('busy', json(429, { message: 'slow down' }, { 'retry-after': '60' }))
    const mod = await import('./avatars')
    await settle(mod, ['mignon', 'ishi_kei', 'busy'])
    expect(calls.sort()).toEqual(['busy', 'ishi_kei', 'mignon'])
    expect(mod.profileFor('mignon')?.avatar).toBe(GOOD)
    expect(mod.profileFor('ishi_kei')?.avatar).toBeNull()
    const busy = mod.profileFor('busy')!
    expect(busy.avatar).toBeNull()
    expect(busy.fails).toBe(1)
    expect(busy.next).toBeGreaterThan(Date.now())
    expect(busy.next).toBeLessThan(Date.now() + 3600_000)
  }, 15000)

  it('after a 429, nothing else is looked up until the pause ends', async () => {
    fx.set('busy', json(429, {}))
    fx.set('later', json(200, { user: { name: 'l', avatar_url: GOOD } }))
    const mod = await import('./avatars')
    await settle(mod, ['busy'])
    mod.profileFor('later')
    await new Promise((r) => setTimeout(r, 600))
    expect(calls).toEqual(['busy'])
    expect(mod.profileFor('later')?.avatar ?? null).toBeNull()
  })

  it('a run of failures (404 "User not found", network) pauses the queue like a 429', async () => {
    fx.set('a', json(404, { code: 404, message: 'User not found' }))
    fx.set('b', json(404, { code: 404, message: 'User not found' }))
    fx.set('d', json(200, { user: { name: 'd', avatar_url: GOOD } }))
    const mod = await import('./avatars')
    await settle(mod, ['a', 'b', 'c']) // 'c' has no mock: network error
    mod.profileFor('d')
    await new Promise((r) => setTimeout(r, 1300))
    expect(calls).toEqual(['a', 'b', 'c'])
    expect(mod.profileFor('a')?.fails).toBe(1)
  }, 15000)
})

describe('withBaked (D25)', () => {
  const url = 'https://pbs.twimg.com/profile_images/123/abc_200x200.jpg'
  const other = 'https://pbs.twimg.com/profile_images/999/old_200x200.jpg'
  it('uses the baked picture when the phone has none, and never looks it up', () => {
    const p = withBaked('Mignon', null, url)
    expect(p).toMatchObject({ handle: 'Mignon', avatar: url, next: Infinity })
  })
  it('fills a stored record that has no picture (e.g. after failed lookups)', () => {
    const stored = { handle: 'x', avatar: null, xName: 'name', ts: 5, next: Date.now() + 3600_000, fails: 3 }
    expect(withBaked('x', stored, url)).toEqual({ handle: 'x', avatar: url, xName: 'name', ts: 5, next: Infinity })
  })
  it('keeps a picture the phone already has', () => {
    const stored = { handle: 'x', avatar: other, xName: null, ts: 5, next: 10 }
    expect(withBaked('x', stored, url)).toBe(stored)
  })
  it('ignores a baked value that is not a real profile picture', () => {
    expect(withBaked('x', null, 'https://abs.twimg.com/sticky/default_profile_images/default_profile.png')).toBeNull()
    expect(withBaked('x', null, undefined)).toBeNull()
  })
})
