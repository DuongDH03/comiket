// Circle avatars (low priority, online-only, cached for offline).
// Source: the X/Twitter profile picture of the handle found in an item's links.
//  1. api.fxtwitter.com/{handle} (no key, CORS *) -> avatar_url (+ current display
//     name, which circles often set to their space, e.g. "mignon@3日目東ア05ab")
//  2. fallback: unavatar.io/x/{handle} as a direct image URL
// The profile lookup is stored in IndexedDB; the image bytes are cached by the
// service worker (runtimeCaching 'avatars', CacheFirst), so once seen at home
// they show at the venue with no network. Offline and unknown -> monogram.
import { createStore, get, set } from 'idb-keyval'
import type { TargetItem } from './schemas'

export type Profile = { handle: string; avatar: string | null; xName: string | null; ts: number }

const RESERVED = new Set(['i', 'intent', 'share', 'home', 'search', 'hashtag', 'explore', 'settings', 'messages', 'notifications'])

/** First X/Twitter handle in the item's links, if any. */
export function handleOf(item: Pick<TargetItem, 'links'>): string | null {
  for (const l of item.links) {
    const m = l.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})(?:[/?#]|$)/)
    if (m && m[1] && !RESERVED.has(m[1].toLowerCase())) return m[1]
  }
  return null
}

const db = createStore('ariake-avatars', 'profiles')
const mem = new Map<string, Profile | 'pending' | 'failed'>()
const listeners = new Set<() => void>()
let version = 0
const emit = () => {
  version++
  for (const l of listeners) l()
}
export const subscribeAvatars = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const avatarsVersion = () => version

const STALE_MS = 14 * 24 * 3600 * 1000
const TIMEOUT_MS = 8000
const MAX_PARALLEL = 2
let running = 0
const queue: string[] = []

async function fetchProfile(handle: string): Promise<Profile> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const r = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(handle)}`, { signal: ctl.signal })
    if (r.ok) {
      const j = (await r.json()) as { user?: { avatar_url?: string; name?: string } }
      const u = j.user
      if (u) {
        // ask for the 200x200 variant instead of the 48px "_normal"
        const avatar = u.avatar_url ? u.avatar_url.replace('_normal.', '_200x200.') : null
        return { handle, avatar, xName: u.name ?? null, ts: Date.now() }
      }
    }
  } catch {
    /* fall through */
  } finally {
    clearTimeout(t)
  }
  // Fallback image; marked nearly stale so the profile lookup is retried in ~6 h
  // (a transient fxtwitter failure shouldn't hide "On X" for two weeks).
  return {
    handle,
    avatar: `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`,
    xName: null,
    ts: Date.now() - STALE_MS + 6 * 3600 * 1000,
  }
}

function pump() {
  while (running < MAX_PARALLEL && queue.length) {
    const h = queue.shift()!
    running++
    fetchProfile(h)
      .then(async (p) => {
        mem.set(h, p)
        await set(h, p, db).catch(() => {})
      })
      .catch(() => mem.set(h, 'failed'))
      .finally(() => {
        running--
        emit()
        pump()
      })
  }
}

/** Current knowledge about a handle; kicks off a lookup when useful. */
export function profileFor(handle: string): Profile | null {
  const m = mem.get(handle)
  if (m && m !== 'pending' && m !== 'failed') {
    if (Date.now() - m.ts > STALE_MS && navigator.onLine) request(handle, true)
    return m
  }
  if (!m) request(handle)
  return null
}

function request(handle: string, refresh = false) {
  if (!refresh && mem.has(handle)) return
  mem.set(handle, mem.get(handle) ?? 'pending')
  // Stored lookup first (works offline), then the network if online.
  get<Profile>(handle, db)
    .then((p) => {
      if (p && !refresh) {
        mem.set(handle, p)
        emit()
        if (Date.now() - p.ts <= STALE_MS || !navigator.onLine) return
      }
      if (!navigator.onLine) {
        if (!p) mem.set(handle, 'failed')
        return
      }
      queue.push(handle)
      pump()
    })
    .catch(() => {})
}

/**
 * Warm everything for offline use (More → "Avatars for offline"). Looks up each
 * handle and writes its image straight into the 'avatars' Cache Storage (the
 * same cache the service worker's CacheFirst route reads), so it works even on
 * the first visit, before the service worker controls the page.
 * Returns how many images are actually cached.
 */
export async function prefetchAvatars(items: Pick<TargetItem, 'links'>[], onProgress?: (done: number, total: number) => void) {
  const handles = [...new Set(items.map(handleOf).filter((h): h is string => !!h))]
  let done = 0
  let cached = 0
  const cache = typeof caches !== 'undefined' ? await caches.open('avatars').catch(() => null) : null
  onProgress?.(0, handles.length)
  for (const h of handles) {
    let p = mem.get(h)
    if (!p || p === 'pending' || p === 'failed') {
      const stored = await get<Profile>(h, db).catch(() => undefined)
      p = stored && Date.now() - stored.ts <= STALE_MS ? stored : await fetchProfile(h)
      mem.set(h, p)
      await set(h, p, db).catch(() => {})
    }
    if (p.avatar) {
      try {
        if (cache) {
          if (!(await cache.match(p.avatar))) {
            const res = await fetch(p.avatar, { mode: 'no-cors' })
            // opaque (no-cors) responses are cacheable; a real error status is not
            if (res.type === 'opaque' || res.ok) await cache.put(p.avatar, res)
          }
          if (await cache.match(p.avatar)) cached++
        } else {
          await fetch(p.avatar, { mode: 'no-cors' })
        }
      } catch {
        /* offline or blocked: counted as not cached */
      }
    }
    onProgress?.(++done, handles.length)
  }
  emit()
  return cached
}
