// App state: targets (with personal status), layout, settings, manual position,
// UI navigation. Persisted to IndexedDB on every change (iOS may kill us anytime).
import { createStore, del, get, set } from 'idb-keyval'
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { bundledLayouts, event, model } from '../data/bundled'
import { mergeTargets, type MergeMode, type MergeReport } from '../data/merge'
import { resolveTarget, type Resolved } from '../data/resolve'
import { planRoute, type RoutePlan, type Stop } from '../data/route'
import { Spot } from '../data/spot'
import { LayoutFile, TargetItem, type XY } from '../data/schemas'
import type { Floor } from '../data/venueModel'
import { hallName as hallLabel } from '../ui/format'

export type Tab = 'map' | 'list' | 'more'
export const TABS: Tab[] = ['map', 'list', 'more']
/** v1 hashes still work (bookmarks, muscle memory). */
const TAB_ALIAS: Record<string, Tab> = { import: 'more', settings: 'more' }
const tabFromHash = (h: string): Tab | null => (TABS.includes(h as Tab) ? (h as Tab) : (TAB_ALIAS[h] ?? null))

export type Settings = {
  day: number
  floor: Floor
  listView: 'mine' | 'browse'
  /** My list order: by hall, or the planned walk (D15). */
  order: 'hall' | 'route'
  /** Name on shared spots. */
  myName: string
  /** "Don't show this again" on the guide. */
  guideHidden: boolean
}
export type ManualPos = { xy: XY; floor: Floor; hall: string | null; label: string; ts: number }
/** One-shot navigation hints (map focus, list filter). */
export type Focus = { targetId?: string; hall?: string; halls?: string[]; spot?: string } | null
/** A manual mark this recent is a route start. */
export const ROUTE_START_MS = 10 * 60 * 1000 // same as the status pill (map/status.ts MANUAL_FRESH_MS)

type State = {
  ready: boolean
  targets: TargetItem[]
  layout: LayoutFile | null
  layoutSource: string | null
  settings: Settings
  manualPos: ManualPos | null
  /** Friends' shared spots, newest per name. */
  friends: Spot[]
  tab: Tab
  focus: Focus
  openTargetId: string | null
  /** The guide (tutorial) overlay. Opens at launch unless settings.guideHidden. */
  guideOpen: boolean
  /** Page the guide opens at (e.g. the sharing page from Friends). */
  guidePage: number
}

const defaultDay = event.days.at(-1)?.day ?? 1 // C109: we care about Day 3
const initial: State = {
  ready: false,
  targets: [],
  layout: null,
  layoutSource: null,
  settings: { day: defaultDay, floor: 1, listView: 'mine', order: 'hall', myName: '', guideHidden: false },
  manualPos: null,
  friends: [],
  tab: 'map',
  focus: null,
  openTargetId: null,
  guideOpen: false,
  guidePage: 0,
}

type Action =
  | { type: 'loaded'; patch: Partial<State> }
  | { type: 'targets'; targets: TargetItem[] }
  // Item-level updates are applied by the reducer against the *latest* state, so
  // rapid taps (several ☆ before a re-render) never overwrite each other.
  | { type: 'patch'; id: string; patch: Partial<TargetItem> }
  // Many items in one update (a drag over the List's stars or ticks): one re-render.
  | { type: 'patchMany'; patches: ReadonlyArray<{ id: string; patch: Partial<TargetItem> }> }
  | { type: 'upsert'; item: TargetItem }
  | { type: 'delete'; id: string }
  | { type: 'merge'; incoming: TargetItem[]; mode?: MergeMode; report: { current: MergeReport | null } }
  | { type: 'layout'; layout: LayoutFile | null; source: string | null }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'manualPos'; pos: ManualPos | null }
  | { type: 'friend'; spot: Spot }
  | { type: 'friendDel'; name: string }
  | { type: 'guide'; open: boolean; page?: number }
  | { type: 'nav'; tab: Tab; focus?: Focus }
  | { type: 'open'; id: string | null }
  | { type: 'reset' }

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'loaded':
      return { ...s, ...a.patch, ready: true }
    case 'targets':
      return { ...s, targets: a.targets }
    case 'patch':
      return { ...s, targets: s.targets.map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) }
    case 'patchMany': {
      if (!a.patches.length) return s
      const by = new Map(a.patches.map((p) => [p.id, p.patch]))
      return { ...s, targets: s.targets.map((t) => { const p = by.get(t.id); return p ? { ...t, ...p } : t }) }
    }
    case 'upsert': {
      const i = s.targets.findIndex((t) => t.id === a.item.id)
      return { ...s, targets: i < 0 ? [...s.targets, a.item] : s.targets.map((t) => (t.id === a.item.id ? a.item : t)) }
    }
    case 'delete':
      return {
        ...s,
        targets: s.targets.filter((t) => t.id !== a.id),
        openTargetId: s.openTargetId === a.id ? null : s.openTargetId,
      }
    case 'merge': {
      const report = mergeTargets(s.targets, a.incoming, a.mode)
      a.report.current = report
      return { ...s, targets: report.result }
    }
    case 'layout':
      return { ...s, layout: a.layout, layoutSource: a.source }
    case 'settings':
      return { ...s, settings: { ...s.settings, ...a.patch } }
    case 'manualPos':
      return { ...s, manualPos: a.pos }
    case 'friend': {
      const old = s.friends.find((f) => f.n === a.spot.n)
      if (old && old.t > a.spot.t) return s
      return { ...s, friends: [...s.friends.filter((f) => f.n !== a.spot.n), a.spot].sort((x, y) => y.t - x.t) }
    }
    case 'guide':
      return { ...s, guideOpen: a.open, guidePage: a.page ?? 0 }
    case 'friendDel':
      return { ...s, friends: s.friends.filter((f) => f.n !== a.name) }
    case 'nav':
      return { ...s, tab: a.tab, focus: a.focus ?? null }
    case 'open':
      return { ...s, openTargetId: a.id }
    case 'reset':
      return { ...initial, ready: true, tab: s.tab }
  }
}

const db = createStore('ariake-planner', 'kv')
const KEY = { targets: `targets:${event.id}`, layout: `layout:${event.id}`, settings: 'settings', manualPos: `manualPos:${event.id}`, friends: `friends:${event.id}` }

export type AppApi = {
  state: State
  model: typeof model
  event: typeof event
  /** Resolved location for every target, keyed by id. */
  resolved: Map<string, Resolved>
  /** Targets for the selected day (items without a day count for every day). */
  dayTargets: TargetItem[]
  setTargets: (t: TargetItem[]) => void
  patchTarget: (id: string, patch: Partial<TargetItem>) => void
  /** Several items in one store update (one re-render, one save). */
  patchTargets: (patches: ReadonlyArray<{ id: string; patch: Partial<TargetItem> }>) => void
  upsertTarget: (t: TargetItem) => void
  deleteTarget: (id: string) => void
  mergeIn: (incoming: TargetItem[], mode?: MergeMode) => MergeReport
  setLayout: (l: LayoutFile | null, source: string | null) => void
  setSettings: (p: Partial<Settings>) => void
  setManualPos: (p: ManualPos | null) => void
  /** Ticking a circle as got means you're standing there: mark it (if it has a spot). */
  arriveAt: (id: string) => void
  addFriendSpot: (s: Spot) => void
  removeFriendSpot: (name: string) => void
  setGuideOpen: (open: boolean, page?: number) => void
  /** Planned walk over the day's picked to-do items (only when order is 'route'). */
  route: RoutePlan | null
  navigate: (tab: Tab, focus?: Focus) => void
  openTarget: (id: string | null) => void
  resetAll: () => Promise<void>
}

const Ctx = createContext<AppApi | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial)
  const stateRef = useRef(state)
  stateRef.current = state

  // Load persisted state once.
  useEffect(() => {
    let alive = true
    ;(async () => {
      const [t, l, s, m, fr] = await Promise.all([
        get(KEY.targets, db),
        get(KEY.layout, db),
        get(KEY.settings, db),
        get(KEY.manualPos, db),
        get(KEY.friends, db),
      ]).catch(() => [undefined, undefined, undefined, undefined, undefined])
      const patch: Partial<State> = {}
      const tp = TargetItem.array().safeParse(t)
      if (tp.success) patch.targets = tp.data
      const lp = l && typeof l === 'object' && 'layout' in l ? LayoutFile.safeParse((l as { layout: unknown }).layout) : null
      const storedSource = String((l as { source?: unknown } | undefined)?.source ?? 'stored')
      // A stored copy of a *bundled* layout is just a cache: always take the bundle
      // shipped with this version, so app updates (e.g. new booth positions) arrive.
      // Only a layout the user imported themselves is kept over the bundle.
      if (lp?.success && !storedSource.startsWith('bundled:')) {
        patch.layout = lp.data
        patch.layoutSource = storedSource
      } else if (bundledLayouts.length) {
        const last = bundledLayouts[bundledLayouts.length - 1]!
        try {
          patch.layout = await last.load()
          patch.layoutSource = `bundled:${last.id}`
        } catch {
          /* bad bundled layout: tests catch this; run without one */
        }
      }
      if (s && typeof s === 'object') patch.settings = { ...initial.settings, ...(s as Partial<Settings>) }
      if (m && typeof m === 'object') patch.manualPos = m as ManualPos
      const fp = Spot.array().safeParse(fr)
      if (fp.success) patch.friends = fp.data
      const tab = tabFromHash(location.hash.slice(1))
      if (tab) patch.tab = tab
      // The guide opens at launch until "Don't show this again".
      patch.guideOpen = !(patch.settings ?? initial.settings).guideHidden
      if (alive) dispatch({ type: 'loaded', patch })
      // Ask the browser not to evict our data (installed PWAs usually get it).
      navigator.storage?.persist?.().catch(() => {})
    })()
    return () => {
      alive = false
    }
  }, [])

  // Persist.
  useEffect(() => {
    if (state.ready) set(KEY.targets, state.targets, db).catch(() => {})
  }, [state.ready, state.targets])
  useEffect(() => {
    if (state.ready) set(KEY.layout, { layout: state.layout, source: state.layoutSource }, db).catch(() => {})
  }, [state.ready, state.layout, state.layoutSource])
  useEffect(() => {
    if (state.ready) set(KEY.settings, state.settings, db).catch(() => {})
  }, [state.ready, state.settings])
  useEffect(() => {
    if (state.ready) set(KEY.friends, state.friends, db).catch(() => {})
  }, [state.ready, state.friends])
  useEffect(() => {
    if (state.ready) (state.manualPos ? set(KEY.manualPos, state.manualPos, db) : del(KEY.manualPos, db)).catch(() => {})
  }, [state.ready, state.manualPos])

  // Tab <-> URL hash (back button / deep links).
  useEffect(() => {
    if (state.ready && location.hash.slice(1) !== state.tab) history.replaceState(null, '', `#${state.tab}`)
  }, [state.ready, state.tab])
  useEffect(() => {
    const on = () => {
      const tab = tabFromHash(location.hash.slice(1))
      if (tab && tab !== stateRef.current.tab) dispatch({ type: 'nav', tab })
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const resolved = useMemo(() => {
    const m = new Map<string, Resolved>()
    for (const t of state.targets) m.set(t.id, resolveTarget(t, model, state.layout))
    return m
  }, [state.targets, state.layout])

  const dayTargets = useMemo(
    () => state.targets.filter((t) => t.day == null || t.day === state.settings.day),
    [state.targets, state.settings.day],
  )

  const route = useMemo(() => {
    if (state.settings.order !== 'route') return null
    const stops: Stop[] = []
    for (const t of dayTargets) {
      if (!t.picked || t.status !== 'todo') continue
      const r = resolved.get(t.id)
      if (!r?.xy || r.precision === 'none') continue
      stops.push({
        id: t.id,
        xy: r.xy,
        floor: (r.hall && model.halls.get(r.hall)?.floor) || 1,
        priority: t.priority,
        approx: r.precision === 'hall',
      })
    }
    const m = state.manualPos
    const start = m && Date.now() - m.ts < ROUTE_START_MS ? { xy: m.xy, floor: m.floor } : null
    return planRoute(stops, start)
  }, [state.settings.order, dayTargets, resolved, state.manualPos])

  const setTargets = useCallback((targets: TargetItem[]) => dispatch({ type: 'targets', targets }), [])
  const patchTarget = useCallback((id: string, patch: Partial<TargetItem>) => dispatch({ type: 'patch', id, patch }), [])
  const patchTargets = useCallback(
    (patches: ReadonlyArray<{ id: string; patch: Partial<TargetItem> }>) => dispatch({ type: 'patchMany', patches }),
    [],
  )
  const upsertTarget = useCallback((item: TargetItem) => dispatch({ type: 'upsert', item }), [])
  const deleteTarget = useCallback((id: string) => dispatch({ type: 'delete', id }), [])
  const mergeIn = useCallback((incoming: TargetItem[], mode?: MergeMode) => {
    // The report is for the preview/summary UI; compute it from the latest state
    // the reducer sees. (StrictMode may run the reducer twice; same result.)
    const report = { current: null as MergeReport | null }
    dispatch({ type: 'merge', incoming, mode, report })
    return report.current ?? mergeTargets(stateRef.current.targets, incoming, mode)
  }, [])
  const setLayout = useCallback((layout: LayoutFile | null, source: string | null) => dispatch({ type: 'layout', layout, source }), [])
  const setSettings = useCallback((patch: Partial<Settings>) => dispatch({ type: 'settings', patch }), [])
  const setManualPos = useCallback((pos: ManualPos | null) => dispatch({ type: 'manualPos', pos }), [])
  const arriveAt = useCallback((id: string) => {
    const s = stateRef.current
    const t = s.targets.find((x) => x.id === id)
    if (!t) return
    const r = resolveTarget(t, model, s.layout)
    if (!r.xy || (r.precision !== 'space' && r.precision !== 'block')) return
    const floor = (r.hall && model.halls.get(r.hall)?.floor) || 1
    const label = r.display ? `${r.hall ? `${hallLabel(r.hall)} ` : ''}${r.display.replace(/^[東西南]/, '')}` : t.name
    dispatch({ type: 'manualPos', pos: { xy: r.xy, floor, hall: r.hall, label, ts: Date.now() } })
  }, [])
  const addFriendSpot = useCallback((spot: Spot) => dispatch({ type: 'friend', spot }), [])
  const removeFriendSpot = useCallback((name: string) => dispatch({ type: 'friendDel', name }), [])
  const setGuideOpen = useCallback((open: boolean, page?: number) => dispatch({ type: 'guide', open, page }), [])
  const navigate = useCallback((tab: Tab, focus?: Focus) => dispatch({ type: 'nav', tab, focus }), [])
  const openTarget = useCallback((id: string | null) => dispatch({ type: 'open', id }), [])
  const resetAll = useCallback(async () => {
    await Promise.all(Object.values(KEY).map((k) => del(k, db))).catch(() => {})
    dispatch({ type: 'reset' })
    // Bundled layout is app data, not personal data: bring it straight back.
    const last = bundledLayouts[bundledLayouts.length - 1]
    if (last) {
      try {
        dispatch({ type: 'layout', layout: await last.load(), source: `bundled:${last.id}` })
      } catch {
        /* run without a layout */
      }
    }
  }, [])

  const api: AppApi = {
    state,
    model,
    event,
    resolved,
    dayTargets,
    setTargets,
    patchTarget,
    patchTargets,
    upsertTarget,
    deleteTarget,
    mergeIn,
    setLayout,
    setSettings,
    setManualPos,
    arriveAt,
    addFriendSpot,
    removeFriendSpot,
    setGuideOpen,
    route,
    navigate,
    openTarget,
    resetAll,
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useApp(): AppApi {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside AppProvider')
  return v
}
