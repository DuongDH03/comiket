// Circle avatars (low priority, online-only, cached for offline).
// Source: the X/Twitter profile picture of the handle found in an item's links,
// looked up through api.fxtwitter.com/{handle} (no key, CORS *), which returns
// avatar_url (+ the current display name, which circles often set to their space,
// e.g. "mignon@3日目東ア05ab").
//
// Only real profile pictures (pbs.twimg.com/profile_images/...) are ever shown or
// cached. unavatar.io/x is NOT used any more: when X shows it the logged-out page
// it answers 200 with X's "See what's happening" banner (1202x634), even for
// handles that do have a picture (D21). fxtwitter itself flakes under load (it
// answers 404 "User not found" for live accounts), which is what used to send
// lookups to unavatar. A failed lookup keeps whatever good picture we already had
// and is retried later with backoff; lookups run one at a time and pause after a
// 429 or a run of failures; nothing bad is stored.
//
// Baked first (D25): the seed's handles come with their picture URL, looked up at
// build time (tools/research/bake_avatars.py), so those never need a lookup on the
// phone; only the image is downloaded. Lookups are left for hand-added circles and
// handles the bake had no picture for. A picture already stored on the phone wins.
//
// The lookup is stored in IndexedDB; the image bytes are cached by the service
// worker (runtimeCaching 'avatars', CacheFirst), so once seen at home they show at
// the venue with no network. Offline and unknown -> monogram.
import { createStore, get, set } from 'idb-keyval'
import { loadBakedAvatars } from './bundled'
import type { TargetItem } from './schemas'

export type Profile = {
  handle: string
  /** Only ever a pbs.twimg.com/profile_images URL; null = show the monogram. */
  avatar: string | null
  xName: string | null
  /** Last successful lookup (0 = never). */
  ts: number
  /** Earliest time for the next network lookup. */
  next: number
  /** Consecutive failed lookups, for backoff. */
  fails?: number
}

/** First path parts of x.com links that aren't accounts. */
export const RESERVED = new Set(['i', 'intent', 'share', 'home', 'search', 'hashtag', 'explore', 'settings', 'messages', 'notifications'])

/** Every X/Twitter handle in the item's links, in order. */
export function handlesOf(item: Pick<TargetItem, 'links'>): string[] {
  const out: string[] = []
  for (const l of item.links) {
    const m = l.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})(?:[/?#]|$)/)
    if (m && m[1] && !RESERVED.has(m[1].toLowerCase())) out.push(m[1])
  }
  return out
}

/** First X/Twitter handle in the item's links, if any. */
export const handleOf = (item: Pick<TargetItem, 'links'>): string | null => handlesOf(item)[0] ?? null

const PROFILE_IMG = /^https:\/\/pbs\.twimg\.com\/profile_images\/\d+\/[^/?#\s]+$/
/** A real X profile picture URL (not X's login-wall banner, a default egg or a proxy). */
export const isProfileImage = (u: unknown): u is string => typeof u === 'string' && PROFILE_IMG.test(u)

export const STALE_MS = 14 * 24 * 3600 * 1000
const TIMEOUT_MS = 8000
/** Gap between two lookups: they run one at a time, never in a burst. */
const GAP_MS = 1000
/** Pause all lookups this long after a 429 or a run of failures (or longer if Retry-After says so). */
const PAUSE_MS = 10 * 60_000
/** This many failed lookups in a row looks like a rate limit, so pause. */
const FAILS_TO_PAUSE = 3
/** Backoff after n failed lookups: 15 min, 1 h, 4 h, 16 h, then daily. */
export const backoff = (fails: number) => Math.min(15 * 60_000 * 4 ** Math.max(0, fails - 1), 24 * 3600_000)

export type Lookup =
  | { kind: 'found'; avatar: string | null; xName: string | null }
  | { kind: 'gone' } // suspended or deleted: no picture to show
  | { kind: 'retry'; status: number; after?: number } // rate limit, outage, offline, garbage

/** Interpret an fxtwitter response. Anything unexpected is a retry, never a result. */
export function readFx(status: number, body: unknown, retryAfter?: string | null): Lookup {
  const u = (body as { user?: { avatar_url?: unknown; name?: unknown } } | null)?.user
  if (status === 200 && u && typeof u === 'object') {
    // ask for the 200x200 variant instead of the 48px "_normal"
    const raw = typeof u.avatar_url === 'string' ? u.avatar_url.replace('_normal.', '_200x200.') : null
    return { kind: 'found', avatar: isProfileImage(raw) ? raw : null, xName: typeof u.name === 'string' ? u.name : null }
  }
  // Only a suspension is final. fxtwitter also answers 404 "User not found" for
  // accounts that exist when its own upstream is struggling, so that's a retry.
  if (status === 404 && (body as { reason?: unknown } | null)?.reason === 'suspended') return { kind: 'gone' }
  const secs = Number(retryAfter)
  return { kind: 'retry', status, ...(retryAfter && Number.isFinite(secs) && secs > 0 ? { after: secs * 1000 } : {}) }
}

const blank = (handle: string): Profile => ({ handle, avatar: null, xName: null, ts: 0, next: 0 })

/**
 * A stored profile completed with the baked picture: a picture the phone already
 * has wins; otherwise the baked one is used and the handle is never looked up
 * (next = Infinity; such records stay in memory and are not written back).
 */
export function withBaked(handle: string, p: Profile | null | undefined, bakedUrl: string | undefined): Profile | null {
  if (p?.avatar || !isProfileImage(bakedUrl)) return p ?? null
  return { handle, avatar: bakedUrl, xName: p?.xName ?? null, ts: p?.ts ?? 0, next: Infinity }
}

/** The profile after a lookup. A failure keeps the last good picture and backs off. */
export function applyLookup(prev: Profile | undefined, handle: string, res: Lookup, now: number): Profile {
  if (res.kind === 'found') return { handle, avatar: res.avatar, xName: res.xName, ts: now, next: now + STALE_MS }
  if (res.kind === 'gone') return { handle, avatar: null, xName: null, ts: now, next: now + STALE_MS }
  const fails = (prev?.fails ?? 0) + 1
  return { ...(prev ?? blank(handle)), fails, next: now + Math.max(backoff(fails), res.after ?? 0) }
}

/**
 * Normalise a stored record. Older versions stored unavatar.io URLs (which can be
 * X's login-wall banner): those lose the picture and are due for a lookup now, so
 * phones heal on their own the next time they're online.
 */
export function healStored(raw: unknown, handle: string): Profile | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<Record<keyof Profile, unknown>>
  const ts = typeof r.ts === 'number' ? r.ts : 0
  const bad = r.avatar != null && !isProfileImage(r.avatar)
  return {
    handle,
    avatar: isProfileImage(r.avatar) ? r.avatar : null,
    xName: typeof r.xName === 'string' ? r.xName : null,
    ts: bad ? 0 : ts,
    next: bad ? 0 : typeof r.next === 'number' ? r.next : ts + STALE_MS,
    ...(typeof r.fails === 'number' && !bad ? { fails: r.fails } : {}),
  }
}

/** Drop cached images that aren't real profile pictures (old unavatar results). */
export async function healAvatarCache(cache?: Pick<Cache, 'keys' | 'delete'> | null): Promise<number> {
  const c = cache ?? (typeof caches !== 'undefined' ? await caches.open('avatars').catch(() => null) : null)
  if (!c) return 0
  let n = 0
  for (const req of await c.keys().catch(() => [] as readonly Request[])) {
    if (!isProfileImage(req.url) && (await c.delete(req).catch(() => false))) n++
  }
  return n
}

const db = createStore('ariake-avatars', 'profiles')
const mem = new Map<string, Profile>()
const loading = new Set<string>() // IndexedDB read in flight
const queued = new Set<string>() // network lookup waiting or in flight
let pausedUntil = 0 // after a 429 or a run of failures, no lookups until then
let failRun = 0 // failed lookups in a row
let lastCall = 0
let tail: Promise<unknown> = Promise.resolve()
let healed = false
let baked: Map<string, string> | null = null
const bakedReady = async () => (baked ??= await loadBakedAvatars())
const bakedFor = (handle: string) => baked?.get(handle.toLowerCase())
const listeners = new Set<() => void>()
let version = 0
/**
 * One notification per frame at most: profiles arrive one by one (each IndexedDB read,
 * each lookup), and every notification re-renders the map and each avatar. Batched,
 * opening the List with 45 avatars is ~2 renders instead of ~45.
 */
let emitQueued = false
const emit = () => {
  if (emitQueued) return
  emitQueued = true
  setTimeout(() => {
    emitQueued = false
    version++
    for (const l of listeners) l()
  }, 32)
}
export const subscribeAvatars = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const avatarsVersion = () => version

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Run lookups strictly one after another. */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = tail.then(fn)
  tail = run.catch(() => {})
  return run
}

async function lookup(handle: string): Promise<Lookup> {
  const wait = lastCall + GAP_MS - Date.now()
  if (wait > 0) await sleep(wait)
  lastCall = Date.now()
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const r = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(handle)}`, { signal: ctl.signal })
    const body: unknown = await r.json().catch(() => null)
    return readFx(r.status, body, r.headers.get('retry-after'))
  } catch {
    return { kind: 'retry', status: 0 }
  } finally {
    clearTimeout(t)
  }
}

async function readStored(handle: string): Promise<Profile | null> {
  return healStored(await get<unknown>(handle, db).catch(() => undefined), handle)
}

/** The profile, looked up on the network first if it's due. Run inside serial(). */
async function refresh(handle: string): Promise<Profile> {
  await bakedReady()
  let p = mem.get(handle) ?? withBaked(handle, await readStored(handle), bakedFor(handle)) ?? undefined
  if (p && !mem.has(handle)) mem.set(handle, p)
  if (p && Date.now() < p.next) return p
  if (!online() || Date.now() < pausedUntil) return p ?? blank(handle)
  const res = await lookup(handle)
  failRun = res.kind === 'retry' ? failRun + 1 : 0
  if (res.kind === 'retry' && (res.status === 429 || failRun >= FAILS_TO_PAUSE)) {
    pausedUntil = Date.now() + Math.max(res.after ?? 0, PAUSE_MS)
    failRun = 0
  }
  p = applyLookup(mem.get(handle), handle, res, Date.now())
  mem.set(handle, p)
  await set(handle, p, db).catch(() => {})
  return p
}

function enqueue(handle: string) {
  if (queued.has(handle) || !online() || Date.now() < pausedUntil) return
  queued.add(handle)
  void serial(() => refresh(handle))
    .catch(() => {})
    .finally(() => {
      queued.delete(handle)
      emit()
    })
}

function load(handle: string) {
  if (loading.has(handle)) return
  loading.add(handle)
  if (!healed) {
    healed = true
    void healAvatarCache()
  }
  Promise.all([readStored(handle), bakedReady()])
    .then(([p]) => {
      if (!mem.has(handle)) mem.set(handle, withBaked(handle, p, bakedFor(handle)) ?? blank(handle))
    })
    .catch(() => {})
    .finally(() => {
      loading.delete(handle)
      const p = mem.get(handle)
      if (p && Date.now() >= p.next) enqueue(handle)
      emit()
    })
}

/** Keep a profile the Add form just looked up (D28), so its avatar needs no second lookup. */
export function rememberProfile(p: Profile) {
  mem.set(p.handle, p)
  // async wrapper: with IndexedDB blocked, set() throws right away
  void (async () => set(p.handle, p, db))().catch(() => {})
  emit()
}

/** Current knowledge about a handle; kicks off one (deduplicated) lookup when due. */
export function profileFor(handle: string): Profile | null {
  const p = mem.get(handle)
  if (!p) {
    load(handle)
    return null
  }
  if (Date.now() >= p.next) enqueue(handle)
  return p
}

/** Pictures downloaded at once by prefetchAvatars (lookups still run one at a time). */
const DOWNLOADS_AT_ONCE = 6

/**
 * Warm everything for offline use (More → "Avatars for offline"). Each handle's
 * picture URL comes from the phone's store or the baked list (D25), or else from a
 * lookup (one at a time, as everywhere). The images are written straight into the
 * 'avatars' Cache Storage (the same cache the service worker's CacheFirst route
 * reads), so it works even on the first visit, before the service worker controls
 * the page. A few download at once. Images are fetched with CORS (pbs.twimg.com
 * allows it), so only a real image with a 200 is stored. Pictures already in the
 * cache are not downloaded again. Returns how many images are cached.
 */
export async function prefetchAvatars(items: Pick<TargetItem, 'links'>[], onProgress?: (done: number, total: number) => void) {
  const handles = [...new Set(items.map(handleOf).filter((h): h is string => !!h))]
  let done = 0
  let cached = 0
  const cache = typeof caches !== 'undefined' ? await caches.open('avatars').catch(() => null) : null
  await healAvatarCache(cache)
  await bakedReady()
  onProgress?.(0, handles.length)
  const queue = [...handles]
  const worker = async () => {
    for (let h = queue.shift(); h !== undefined; h = queue.shift()) {
      let p: Profile | undefined = mem.get(h) ?? withBaked(h, await readStored(h), bakedFor(h)) ?? undefined
      if (p && !mem.has(h)) mem.set(h, p)
      if (!p?.avatar) p = await serial(() => refresh(h!)).catch(() => mem.get(h!))
      if (p?.avatar && cache) {
        try {
          if (!(await cache.match(p.avatar))) {
            const res = await fetch(p.avatar, { mode: 'cors' })
            if (res.ok && (res.headers.get('content-type') ?? '').startsWith('image/')) await cache.put(p.avatar, res)
          }
          if (await cache.match(p.avatar)) cached++
        } catch {
          /* offline or blocked: counted as not cached */
        }
      }
      onProgress?.(++done, handles.length)
    }
  }
  await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, worker))
  emit()
  return cached
}
