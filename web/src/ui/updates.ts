// What's new since this phone last looked: an app update waiting to be applied, and
// researched candidates newer than the phone's copy. Either one puts a dot on the
// More tab; More says what it is and has the button for it (DESIGN §2).
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { seeds, type SeedInfo } from '../data/bundled'
import { mergeTargets } from '../data/merge'
import type { TargetItem } from '../data/schemas'

// ---- app update. UpdateBanner owns the service-worker hook and reports here.
type AppUpdate = { waiting: boolean; reload: () => void }
let app: AppUpdate = { waiting: false, reload: () => {} }
const subs = new Set<() => void>()

export function setAppUpdate(waiting: boolean, reload: () => void) {
  if (app.waiting === waiting) {
    app.reload = reload
    return
  }
  app = { waiting, reload }
  subs.forEach((f) => f())
}

export function useAppUpdate(): AppUpdate {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => app,
  )
}

// ---- researched candidates. The seed chunk is loaded once and kept.
const seedItems = new Map<string, Promise<TargetItem[]>>()
function loadSeedItems(s: SeedInfo) {
  let p = seedItems.get(s.id)
  if (!p) {
    p = s.load().then(
      (f) => f.items,
      () => [],
    )
    seedItems.set(s.id, p)
  }
  return p
}

export type CandidateNews = { seed: SeedInfo; added: number; changed: number }

/**
 * New or changed candidates in this version's seed for `day`, compared with what the
 * phone has (the same merge as Update, so the counts are what Update would do).
 * Null before candidates were ever loaded (the first-run screen offers them) and when
 * there is nothing new.
 */
export function useCandidateNews(targets: readonly TargetItem[], day: number): CandidateNews | null {
  const seed = seeds.find((s) => s.id.includes(`day${day}`)) ?? null
  const loaded = useMemo(() => targets.some((t) => t.source && (t.day == null || t.day === day)), [targets, day])
  const [items, setItems] = useState<{ id: string; items: TargetItem[] } | null>(null)
  useEffect(() => {
    if (!seed || !loaded || items?.id === seed.id) return
    let alive = true
    void loadSeedItems(seed).then((it) => alive && setItems({ id: seed.id, items: it }))
    return () => {
      alive = false
    }
  }, [seed, loaded, items])
  return useMemo(() => {
    if (!seed || !loaded || items?.id !== seed.id || !items.items.length) return null
    const r = mergeTargets(targets, items.items, 'keep-mine')
    return r.added.length || r.changed.length ? { seed, added: r.added.length, changed: r.changed.length } : null
  }, [seed, loaded, items, targets])
}

/** "12 new · 3 updated". */
export function newsText(n: CandidateNews): string {
  return [n.added && `${n.added} new`, n.changed && `${n.changed} updated`].filter(Boolean).join(' · ')
}
