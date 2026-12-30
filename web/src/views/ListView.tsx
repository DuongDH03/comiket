// List screen (P1.5, D10; DESIGN §4): "My list" (picked) vs "Browse" (candidates),
// grouped by hall then block/number, with search, filter chips and quick add.
// Browse rows have a ☆; My list has a Select mode (circles, then Got it / To do).
// Press and drag down the ☆ or circle column to set many rows at once (DESIGN §5.3).
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { seeds } from '../data/bundled'
import type { Resolved } from '../data/resolve'
import { walkLabel } from '../data/route'
import type { TargetItem, TargetKind, TargetStatus } from '../data/schemas'
import { useApp } from '../store/store'
import { Avatar } from '../ui/Avatar'
import { EmptyArt, type ArtName } from '../ui/Brand'
import { FILTER_TAGS, KIND_LABEL, PRIORITY_LABEL, STATUS_LABEL, hallEnglish, hallName, nextSlot, clockForDay } from '../ui/format'
import { HallStamp } from '../ui/HallStamp'
import { HelpButton } from '../ui/HelpButton'
import { IconPlus, IconSearch, IconStar } from '../ui/icons'
import { ActionSheet, IconCheck, IconChevronDown, IconClipboard, IconClock, IconClose, IconEllipsis, IconFile, IconShare, IconSliders, IconSparkle, Sheet } from '../ui/Sheet'
import './ListView.css'
import { AddFromTextSheet, ShareListSheet } from './ListText'
import { handlesOf } from '../data/avatars'
import { parseXUrl } from '../data/xLink'
import { QuickAdd } from './QuickAdd'
import { rowsToChange, selectionLabel, withSelected, type Selection } from './selection'
import { autoScrollStep, beginStroke, createOverlay, indexAtY, moveStroke, strokeChanged, type Overlay, type Stroke } from './stroke'

/** Venue order for hall groups; anything else follows, then "Hall unknown". */
const HALL_ORDER = ['E1', 'E2', 'E3', 'E7', 'E8', 'W1', 'W2', 'W3', 'W4', 'S1', 'S2', 'S3', 'S4']
const KIND_ORDER: TargetKind[] = ['circle', 'corporate', 'cosplayer', 'area', 'other']
const KIND_CHIP: Record<TargetKind, string> = { circle: 'Circles', corporate: 'Corporate', cosplayer: 'Cosplayers', area: 'Areas', other: 'Other' }
/** Tags that get their own chip in the bar; everything else lives in the Filters sheet. */
const BAR_TAGS = ['wall']
const TAG_LABEL: Record<string, string> = { wall: 'Wall', adult: 'Adult', 'top-seller': 'Top seller', game: 'Game', cosplay: 'Cosplay', corporate: 'Corporate', timed: 'Timed', merch: 'Merch' }
const tagLabel = (g: string) => TAG_LABEL[g] ?? g
const WEEKDAY_EN: Record<string, string> = { 月: 'Mon', 火: 'Tue', 水: 'Wed', 木: 'Thu', 金: 'Fri', 土: 'Sat', 日: 'Sun' }
/** Ignore row-button taps this soon after a scroll (momentum-scroll safety). */
const SCROLL_GUARD_MS = 150
/** Past this scroll the stack is pinned; past COMPACT_AT short screens fold the segment away (CSS). */
const SCROLLED_AT = 52
const COMPACT_AT = 112
/** A pinned section header covers the top row under the stack; the finger's row is found below it. */
const GH_H = 44
/** Auto-scroll zones: from the stack's bottom edge (so the pinned hall header is the top zone) and from the list's bottom. */
const AUTO_ZONE = 48
/** Drag-the-stars tip (DESIGN §5.3): shown once, when a second star is tapped this soon after the first. */
const TIP_KEY = 'ariake.tip.dragStars'
const TIP_WINDOW_MS = 5000

/** localStorage can throw (private mode, blocked storage): a hint must never break the list. */
function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* the tip may show again; harmless */
  }
}

/** A live drag over the star (Browse) or select-circle (My list) column. */
type Paint = {
  kind: 'star' | 'select'
  pointerId: number
  /** Trailing cells in visual order, and their items (index-aligned). */
  els: HTMLElement[]
  items: (TargetItem | undefined)[]
  s: Stroke
  /** Latest finger y (client px). */
  y: number
  raf: number
  detach: () => void
}

type Filters = { q: string; kinds: TargetKind[]; tags: string[]; hideDone: boolean; mustOnly: boolean }
const NONE: Selection = new Set()
const NO_FILTERS: Filters = { q: '', kinds: [], tags: [], hideDone: false, mustOnly: false }
// ListView unmounts on tab switch; keep filters for the session.
let savedFilters: Filters = NO_FILTERS

/** Case-, width- and kana-insensitive search key. */
function fold(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
}

type Row = { t: TargetItem; r: Resolved | undefined }
/** In route order a hall can come back later, so groups carry their own key and stop range. */
type Group = { key: string; hall: string | null; rows: Row[]; walk?: number; first?: number; last?: number }
type Toast = { text: string; tone?: 'done' | 'tip'; undo?: () => void }

function hallRank(h: string | null | undefined): number {
  if (!h) return 1000
  const i = HALL_ORDER.indexOf(h)
  return i >= 0 ? i : 100
}


/** Sort within a hall: block, then number; corporate booths by booth number. */
function compareRows(a: Row, b: Row): number {
  const ha = hallRank(a.r?.hall)
  const hb = hallRank(b.r?.hall)
  if (ha !== hb) return ha - hb
  if (ha === 100 && a.r?.hall !== b.r?.hall) return (a.r?.hall ?? '').localeCompare(b.r?.hall ?? '')
  const ba = a.r?.parsed?.kind === 'booth' ? 1 : 0
  const bb = b.r?.parsed?.kind === 'booth' ? 1 : 0
  if (ba !== bb) return ba - bb
  const blA = a.r?.block ?? ''
  const blB = b.r?.block ?? ''
  if (blA !== blB) return blA < blB ? -1 : 1 // code-point order: kana order, case-sensitive
  const na = a.r?.parsed?.kind === 'booth' ? Number(a.r.parsed.no) : (a.r?.number ?? 0)
  const nb = b.r?.parsed?.kind === 'booth' ? Number(b.r.parsed.no) : (b.r?.number ?? 0)
  if (na !== nb) return na - nb
  return a.t.name.localeCompare(b.t.name, 'ja')
}

function useNowHHMM(enabled: boolean, date: string | undefined): string {
  const [now, setNow] = useState(() => clockForDay(date))
  useEffect(() => {
    setNow(clockForDay(date))
    if (!enabled) return
    const id = setInterval(() => setNow(clockForDay(date)), 30_000)
    return () => clearInterval(id)
  }, [enabled, date])
  return now
}

const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

export function ListView() {
  const { state, event, model, dayTargets, resolved, patchTarget, patchTargets, setSettings, navigate, openTarget, mergeIn, route, arriveAt } = useApp()
  const view = state.settings.listView
  /** My list in walking order (D15). */
  const routed = view === 'mine' && state.settings.order === 'route' && !!route
  const day = state.settings.day

  const [filters, setFiltersRaw] = useState<Filters>(savedFilters)
  const setFilters = useCallback((f: Filters | ((p: Filters) => Filters)) => {
    setFiltersRaw((prev) => {
      const next = typeof f === 'function' ? f(prev) : f
      savedFilters = next
      return next
    })
  }, [])
  const [doneOpen, setDoneOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [textSheet, setTextSheet] = useState<'share' | 'add' | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  /** 0 top, 1 the stack is pinned, 2 far enough down for the compact stack (short screens). */
  const [scrolled, setScrolled] = useState<0 | 1 | 2>(0)
  const [flashId, setFlashId] = useState<string | null>(() => state.focus?.targetId ?? null)
  const [toast, setToast] = useState<Toast | null>(null)
  // Items toggled with ☆ stay visible in the current view until you switch views,
  // so a mis-tap can be undone in place instead of the row vanishing.
  const [sticky, setSticky] = useState<{ view: string; ids: ReadonlySet<string> }>({ view, ids: new Set() })
  const stickyIds = sticky.view === view ? sticky.ids : null
  /** Select mode in My list: null when off. Nothing is saved until an action is tapped. */
  const [selection, setSelection] = useState<Selection | null>(null)
  const selecting = view === 'mine' && selection !== null
  useEffect(() => {
    if (view !== 'mine') setSelection(null)
  }, [view])

  const lastScroll = useRef(0)
  useEffect(() => {
    const on = () => (lastScroll.current = performance.now())
    document.addEventListener('scroll', on, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', on, { capture: true })
  }, [])
  // Reads a ref only, so the callbacks below stay stable for the memoised rows.
  const scrolledRecently = useCallback(() => performance.now() - lastScroll.current < SCROLL_GUARD_MS, [])

  const hasTimes = useMemo(() => dayTargets.some((t) => t.times.length > 0), [dayTargets])
  const now = useNowHHMM(hasTimes, event.days.find((d) => d.day === day)?.date)

  const focusHalls = useMemo(() => {
    const f = state.focus
    const hs = f?.halls?.length ? f.halls : f?.hall ? [f.hall] : null
    return hs ? new Set(hs) : null
  }, [state.focus])

  const counts = useMemo(() => {
    let mine = 0
    let todo = 0
    for (const t of dayTargets)
      if (t.picked) {
        mine++
        if (t.status === 'todo') todo++
      }
    return { mine, todo, browse: dayTargets.length - mine }
  }, [dayTargets])

  const haystack = useMemo(() => {
    const m = new Map<string, string>()
    for (const t of dayTargets) {
      const display = resolved.get(t.id)?.display
      // The display code also without its dash, so "東コ60" finds 木東コ-60b.
      const parts = [t.name, t.nameAlt, t.author, display, display?.replace(/-/g, ''), t.where, t.notes, ...handlesOf(t).map((h) => `@${h}`)]
      m.set(t.id, fold(parts.filter(Boolean).join('\n')))
    }
    return m
  }, [dayTargets, resolved])

  const kindsPresent = useMemo(() => {
    const s = new Set(dayTargets.map((t) => t.kind))
    return KIND_ORDER.filter((k) => s.has(k))
  }, [dayTargets])
  const tagsPresent = useMemo(() => {
    const s = new Set(dayTargets.flatMap((t) => t.tags))
    return FILTER_TAGS.filter((t) => s.has(t) || filters.tags.includes(t))
  }, [dayTargets, filters.tags])
  const barKinds: TargetKind[] = kindsPresent.filter((k) => k === 'circle' || k === 'corporate' || k === 'cosplayer')
  const barTags: string[] = tagsPresent.filter((g) => BAR_TAGS.includes(g))
  /** Active filters that have no chip in the bar (badge on "Filters"). */
  const hiddenActive =
    filters.kinds.filter((k) => !(barKinds.length > 1 && barKinds.includes(k))).length + filters.tags.filter((g) => !barTags.includes(g)).length

  // Filter + sort + group (memoised; ~100 items).
  const { groups, done, shown } = useMemo(() => {
    // A pasted X link finds that account's items.
    const link = parseXUrl(filters.q)
    const q = fold(link?.handle ? `@${link.handle}` : filters.q.trim())
    const terms = q ? q.split(/\s+/) : []
    const kinds = filters.kinds.length ? new Set(filters.kinds) : null
    const rows: Row[] = []
    for (const t of dayTargets) {
      const inView = view === 'mine' ? t.picked : !t.picked
      if (!inView && !stickyIds?.has(t.id)) continue
      const r = resolved.get(t.id)
      if (focusHalls && !(r?.hall && focusHalls.has(r.hall))) continue
      if (kinds && !kinds.has(t.kind)) continue
      if (filters.tags.length && !filters.tags.every((g) => t.tags.includes(g))) continue
      if (filters.mustOnly && t.priority !== 1) continue
      if (terms.length) {
        const h = haystack.get(t.id) ?? ''
        if (!terms.every((x) => h.includes(x))) continue
      }
      rows.push({ t, r })
    }
    rows.sort(compareRows)
    const todo = rows.filter((x) => x.t.status === 'todo')
    const doneRows = filters.hideDone ? [] : rows.filter((x) => x.t.status !== 'todo')
    let groups: Group[]
    if (routed && route) {
      // Walking order; items without a place (not in the route) keep hall order at the end.
      const idx = new Map(route.order.map((id, i) => [id, i]))
      const rank = (x: Row) => idx.get(x.t.id) ?? Infinity
      todo.sort((a, b) => rank(a) - rank(b) || compareRows(a, b))
      groups = []
      for (const x of todo) {
        const h = x.r?.hall ?? null
        const i = idx.get(x.t.id)
        const step = i === undefined ? undefined : i + 1
        const g = groups.at(-1)
        // A new group when the hall changes, or where the routed part ends.
        if (g && g.hall === h && (g.first === undefined) === (step === undefined)) {
          g.rows.push(x)
          if (step !== undefined) g.last = step
        } else
          groups.push({
            key: `${h ?? '-'}:${groups.length}`,
            hall: h,
            rows: [x],
            walk: step === undefined ? undefined : route.leg.get(x.t.id),
            first: step,
            last: step,
          })
      }
    } else {
      const byHall = new Map<string | null, Row[]>()
      for (const x of todo) {
        const h = x.r?.hall ?? null
        const g = byHall.get(h)
        if (g) g.push(x)
        else byHall.set(h, [x])
      }
      groups = [...byHall].map(([hall, rows]) => ({ key: hall ?? '-', hall, rows })) // insertion order == sorted order
    }
    return { groups, done: doneRows, shown: todo.length + doneRows.length }
  }, [dayTargets, resolved, view, stickyIds, focusHalls, filters, haystack, routed, route])
  const stepOf = useMemo(() => (routed && route ? new Map(route.order.map((id, i) => [id, i + 1])) : null), [routed, route])

  // A flashed row inside the collapsed Done section opens it.
  const doneShown = doneOpen || (!!flashId && done.some((x) => x.t.id === flashId))

  /** Rows on screen, top to bottom: the only ones Select mode counts or acts on. */
  const visible = useMemo(() => [...groups.flatMap((g) => g.rows), ...(doneShown ? done : [])].map((x) => x.t), [groups, done, doneShown])

  const filtersActive =
    !!filters.q.trim() || filters.kinds.length > 0 || filters.tags.length > 0 || filters.hideDone || filters.mustOnly || !!focusHalls
  const clearFilters = () => {
    setFilters(NO_FILTERS)
    if (focusHalls) navigate('list')
  }

  // Flash + scroll to a row (new item, or a map "show in list" focus).
  useEffect(() => {
    if (!flashId) return
    const raf = requestAnimationFrame(() => {
      document.querySelector(`[data-row-id="${CSS.escape(flashId)}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
    const id = setTimeout(() => setFlashId(null), 2400)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(id)
    }
  }, [flashId])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), toast.tone === 'tip' ? 9000 : 6000)
    return () => clearTimeout(id)
  }, [toast])

  const keepVisible = useCallback(
    (add: string[]) =>
      setSticky((s) => {
        const ids = new Set(s.view === view ? s.ids : [])
        for (const id of add) ids.add(id)
        return { view, ids }
      }),
    [view],
  )

  // One ☆ by hand, then another within a few seconds: show the drag tip, once ever.
  const lastHandStar = useRef(-Infinity)
  const starOne = useCallback(
    (t: TargetItem) => {
      patchTarget(t.id, { picked: !t.picked })
      keepVisible([t.id])
      if (t.picked) return
      const now = performance.now()
      const soon = now - lastHandStar.current < TIP_WINDOW_MS
      lastHandStar.current = now
      if (soon && storageGet(TIP_KEY) !== '1') {
        storageSet(TIP_KEY, '1')
        setToast({ text: 'Tip: drag down the stars to add many at once.', tone: 'tip' })
      }
    },
    [patchTarget, keepVisible],
  )
  // A press on ☆ is handled by the drag code below (it flips on the press); the
  // click that follows it is swallowed here. Clicks with no press before them
  // (keyboard, screen readers) toggle a single row as before.
  const ownClick = useRef<{ id: string; until: number } | null>(null)
  const swallowClick = useCallback((id: string) => {
    const c = ownClick.current
    if (!c || c.id !== id || performance.now() > c.until) return false
    ownClick.current = null
    return true
  }, [])

  /** Returns true when the tap counted (not swallowed by the scroll guard). */
  const onStar = useCallback(
    (t: TargetItem) => {
      if (swallowClick(t.id) || scrolledRecently()) return false
      starOne(t)
      return true
    },
    [starOne, swallowClick, scrolledRecently],
  )
  const toggleSelected = useCallback(
    (id: string) => setSelection((sel) => sel && withSelected(sel, [id], !sel.has(id))),
    [],
  )

  // ---- drag down the ☆ (Browse) or circle (My list, Select mode) column to set many rows (DESIGN §5.3) ----
  const scrollRef = useRef<HTMLDivElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const overlay = useMemo(() => createOverlay(), [])
  const paintRef = useRef<Paint | null>(null)
  const byId = useMemo(() => new Map(dayTargets.map((t) => [t.id, t])), [dayTargets])
  const latest = useRef({ byId, starOne, selection, patchTargets, keepVisible })
  useEffect(() => {
    latest.current = { byId, starOne, selection, patchTargets, keepVisible }
  })
  // Leaving the screen mid-drag: drop the drag, change nothing.
  useEffect(
    () => () => {
      paintRef.current?.detach()
      paintRef.current = null
    },
    [],
  )

  const onPaint = useCallback(
    (e: ReactPointerEvent<HTMLElement>, t: TargetItem) => {
      if (paintRef.current || !e.isPrimary || e.button !== 0) return
      const cell = e.currentTarget
      const scroller = scrollRef.current
      ownClick.current = { id: t.id, until: performance.now() + 1000 }
      // A touch that stops a momentum scroll is not a tap (same guard as before).
      if (!scroller || scrolledRecently()) return
      const els = Array.from(scroller.querySelectorAll<HTMLElement>('.lv-trail[data-id]'))
      const anchor = els.indexOf(cell)
      if (anchor < 0) return
      const kind: Paint['kind'] = cell.classList.contains('lv-star') ? 'star' : 'select'
      const items = els.map((el) => latest.current.byId.get(el.dataset.id ?? ''))
      const isOn = (x: TargetItem | undefined) => (!x ? false : kind === 'star' ? x.picked : !!latest.current.selection?.has(x.id))
      try {
        cell.setPointerCapture(e.pointerId)
      } catch {
        /* window listeners still see the moves */
      }

      const paint = (p: Paint, entered: number[], left: number[]) => {
        for (const i of entered) {
          const id = p.items[i]?.id
          if (id) overlay.set(id, p.s.value)
          if (kind === 'star' && p.s.value) {
            const el = p.els[i]
            if (el) el.dataset.pop = ''
          }
        }
        for (const i of left) {
          const id = p.items[i]?.id
          if (id) overlay.set(id, undefined)
        }
        overlay.flush()
        if (entered.length || left.length) navigator.vibrate?.(8)
      }
      /** Re-hit-test the finger; returns the auto-scroll step for this frame. */
      const update = (p: Paint) => {
        const sr = scroller.getBoundingClientRect()
        const stackBottom = stackRef.current?.getBoundingClientRect().bottom ?? sr.top
        const bottom = sr.bottom
        // Rows hidden under the pinned hall header can't be hit; it is the scroll-up zone.
        const y = Math.min(bottom - 1, Math.max(stackBottom + GH_H + 1, p.y))
        const idx = indexAtY(p.els.length, (i) => p.els[i]?.getBoundingClientRect().top ?? 0, y)
        const r = moveStroke(p.s, idx)
        if (r.stroke !== p.s) {
          p.s = r.stroke
          paint(p, r.entered, r.left)
        }
        return autoScrollStep(p.y, stackBottom, bottom, AUTO_ZONE)
      }
      const tick = () => {
        const p = paintRef.current
        if (!p) return
        p.raf = 0
        const step = update(p)
        if (!step) return
        const was = scroller.scrollTop
        scroller.scrollTop = was + step
        // Keep going while held in the zone and the list can still move.
        if (scroller.scrollTop !== was) p.raf = requestAnimationFrame(tick)
      }
      const onMove = (ev: PointerEvent) => {
        const p = paintRef.current
        if (!p || ev.pointerId !== p.pointerId) return
        p.y = ev.clientY
        if (!p.raf) p.raf = requestAnimationFrame(tick)
      }
      const onEnd = (ev: PointerEvent) => {
        const p = paintRef.current
        if (!p || ev.pointerId !== p.pointerId) return
        const cancelled = ev.type === 'pointercancel'
        p.detach()
        paintRef.current = null
        if (!cancelled) {
          p.y = ev.clientY
          update(p)
        }
        ownClick.current = { id: t.id, until: performance.now() + 1000 }
        const changed = strokeChanged(p.s)
          .map((i) => p.items[i])
          .filter((x): x is TargetItem => !!x)
        const L = latest.current
        // Rows keep their override until the state has the same value (same render).
        overlay.clear()
        if (kind === 'select') {
          if (cancelled && changed.length < 2) return
          const ids = changed.map((x) => x.id)
          setSelection((sel) => sel && withSelected(sel, ids, p.s.value))
          return
        }
        if (changed.length < 2) {
          // A plain tap (or a drag that only touched rows already set): one toggle.
          const one = changed[0]
          if (!cancelled && one) L.starOne(one)
          return
        }
        const v = p.s.value
        const n = changed.length
        lastHandStar.current = -Infinity
        storageSet(TIP_KEY, '1') // they found it; no tip needed
        L.patchTargets(changed.map((x) => ({ id: x.id, patch: { picked: v } })))
        L.keepVisible(changed.map((x) => x.id))
        setToast({
          text: v ? `Added ${n} to My list` : `Removed ${n} from My list`,
          undo: () => latest.current.patchTargets(changed.map((x) => ({ id: x.id, patch: { picked: x.picked } }))),
        })
      }
      const p: Paint = {
        kind,
        pointerId: e.pointerId,
        els,
        items,
        s: beginStroke(items.map(isOn), anchor),
        y: e.clientY,
        raf: 0,
        detach: () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onEnd)
          window.removeEventListener('pointercancel', onEnd)
          if (p.raf) cancelAnimationFrame(p.raf)
          p.raf = 0
        },
      }
      paintRef.current = p
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onEnd)
      window.addEventListener('pointercancel', onEnd)
      paint(p, [anchor], [])
    },
    [overlay, scrolledRecently],
  )

  // ---- Select mode (My list): pick rows, then one action for all of them ----
  const selectBtn = useRef<HTMLButtonElement>(null)
  const sel: Selection = selection ?? NONE
  const selectedRows = visible.filter((t) => sel.has(t.id))
  const toGot = rowsToChange(visible, sel, 'got')
  const toTodo = rowsToChange(visible, sel, 'todo')
  const allSelected = visible.length > 0 && selectedRows.length === visible.length
  const startSelect = () => {
    // Everything is done and folded away: open it, or there is nothing to select.
    if (!groups.length && done.length) setDoneOpen(true)
    setSelection(NONE)
  }
  const applyStatus = (to: 'got' | 'todo') => {
    const changed = to === 'got' ? toGot : toTodo
    const first = changed[0]
    if (!first) return
    patchTargets(changed.map((t) => ({ id: t.id, patch: { status: to } })))
    // One circle ticked = you are standing there. Many at once doesn't move you.
    if (to === 'got' && selectedRows.length === 1) arriveAt(first.id)
    setToast({
      text: to === 'todo' ? `Marked ${changed.length} as to do` : changed.length === 1 ? `Got ${first.name}` : `Marked ${changed.length} as got`,
      tone: to === 'got' ? 'done' : undefined,
      undo: () => latest.current.patchTargets(changed.map((t) => ({ id: t.id, patch: { status: t.status } }))),
    })
    setSelection(null)
    // The action bar goes away with the focus in it.
    selectBtn.current?.focus({ preventScroll: true })
  }

  const onOpen = useCallback((id: string) => openTarget(id), [openTarget])
  const closeAdd = useCallback(() => setAddOpen(false), [])
  const onAdded = useCallback(
    (id: string) => {
      if (view !== 'mine') setSettings({ listView: 'mine' })
      setFilters((f) => (f.q ? { ...f, q: '' } : f))
      setFlashId(id)
    },
    [view, setSettings, setFilters],
  )

  const seed = seeds.find((s) => s.id.includes(`day${day}`)) ?? seeds[0]
  const loadCandidates = async () => {
    if (!seed) return
    try {
      const file = await seed.load()
      const r = mergeIn(file.items, 'keep-mine')
      setToast({
        text:
          r.added.length || r.changed.length
            ? `Candidates: ${r.added.length} new, ${r.changed.length} updated`
            : 'Candidates are already up to date',
      })
      if (r.added.length) setSettings({ listView: 'browse' })
    } catch {
      setToast({ text: 'Could not load the candidates' })
    }
  }

  const dayInfo = event.days.find((d) => d.day === day)
  const dayDate = dayInfo ? `${WEEKDAY_EN[dayInfo.weekdayJa] ?? ''} ${Number(dayInfo.date.slice(5, 7))}/${Number(dayInfo.date.slice(8, 10))}` : ''
  const floorOf = (h: string | null | undefined) => (h ? model.halls.get(h)?.floor : undefined)

  const renderRow = (x: Row, showHall = false) => (
    <ListRow
      key={x.t.id}
      t={x.t}
      r={x.r}
      mode={view}
      now={now}
      floor4={floorOf(x.r?.hall) === 4}
      step={showHall ? undefined : stepOf?.get(x.t.id)}
      showHall={showHall}
      flash={flashId === x.t.id}
      onOpen={onOpen}
      onStar={onStar}
      selecting={selecting}
      selected={selecting && sel.has(x.t.id)}
      onSelect={toggleSelected}
      onPaint={onPaint}
      overlay={overlay}
    />
  )

  let body: ReactNode

  if (state.targets.length === 0) {
    body = (
      <Empty
        art="start"
        title="No circles yet"
        text="Load the researched candidates, then ☆ the ones you want."
        action={seed ? { label: 'Load candidates', onClick: () => void loadCandidates() } : { label: 'Import a list', onClick: () => navigate('more') }}
      />
    )
  } else if (dayTargets.length === 0) {
    body = (
      <Empty
        art="day"
        title={`Nothing for Day ${day}`}
        text="Your circles are on other days. Switch the day in More."
        action={{ label: 'Change day', onClick: () => navigate('more') }}
      />
    )
  } else if (view === 'mine' && counts.mine === 0 && !stickyIds?.size) {
    body = (
      <Empty
        art="mine"
        title="My list is empty"
        text="☆ circles in Browse, or add one by space code."
        action={{ label: `Browse ${counts.browse} candidates`, onClick: () => setSettings({ listView: 'browse' }) }}
      />
    )
  } else if (view === 'browse' && counts.browse === 0 && !stickyIds?.size) {
    body = (
      <Empty
        art="done"
        title="Everything is in My list"
        text="Items you un-☆ in My list come back here."
        action={{ label: 'Open My list', onClick: () => setSettings({ listView: 'mine' }) }}
      />
    )
  } else if (shown === 0) {
    body = (
      <Empty
        art="search"
        title="No matches"
        text={filtersActive ? 'Nothing fits the search and filters.' : 'Nothing to show here.'}
        action={filtersActive ? { label: 'Clear filters', onClick: clearFilters } : undefined}
      />
    )
  } else {
    body = (
      <>
        {groups.map((g) => (
          <section key={g.key} className="lv-group">
            <h2 className="lv-gh">
              <span className="lv-gh-name">
                {g.hall && <HallStamp hall={g.hall} />}
                <span className="lv-gh-en">{routed && g.first === undefined ? 'No spot yet' : hallEnglish(g.hall)}</span>
                {floorOf(g.hall) === 4 && <span className="lv-gh-tag">4F</span>}
                {routed && g.walk !== undefined && g.walk >= 5 && <span className="lv-gh-walk" aria-label={`Walk ${walkLabel(g.walk)} from the previous stop`}>{walkLabel(g.walk)} walk</span>}
              </span>
              <span className="lv-gh-count">
                {routed && g.first !== undefined ? (g.first === g.last ? `#${g.first}` : `#${g.first}–${g.last}`) : g.rows.length}
              </span>
            </h2>
            <ul className="lv-rows">{g.rows.map((x) => renderRow(x))}</ul>
          </section>
        ))}
        {done.length > 0 && (
          <section className="lv-group lv-done">
            <h2 className="lv-gh">
              <button type="button" className="lv-done-toggle" aria-expanded={doneShown} onClick={() => setDoneOpen(!doneShown)}>
                <span>Done</span>
                <span className="lv-gh-count">{done.length}</span>
                <IconChevronDown className="lv-caret" width={16} height={16} strokeWidth={2.4} />
              </button>
            </h2>
            {doneShown && <ul className="lv-rows">{done.map((x) => renderRow(x, true))}</ul>}
          </section>
        )}
      </>
    )
  }

  return (
    <div className={`listview${selecting ? ' is-selecting' : ''}`}>
      <div
        ref={scrollRef}
        className={`lv-scroll${scrolled ? ' is-scrolled' : ''}${scrolled === 2 ? ' is-compact' : ''}`}
        onScroll={(e) => {
          const y = e.currentTarget.scrollTop
          setScrolled(y > COMPACT_AT ? 2 : y > SCROLLED_AT ? 1 : 0)
        }}
      >
        <header className="lv-titlerow">
          <h1 className="lv-title">List</h1>
          <span className="lv-day">
            Day {day}
            {dayDate && <span className="lv-day-date"> · {dayDate}</span>}
          </span>
          <HelpButton topic="plan" className="lv-navbtn" />
          <button type="button" className="lv-navbtn" aria-label="List actions" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
            <IconEllipsis width={22} height={22} />
          </button>
        </header>

        {/* Segment, search and filter chips stay pinned; hall headers stick under them. */}
        <div className="lv-sticky" ref={stackRef}>
          <div className="seg lv-seg" role="group" aria-label="List view">
            <button type="button" aria-pressed={view === 'mine'} onClick={() => setSettings({ listView: 'mine' })}>
              My list <span className="lv-seg-n">{counts.mine}</span>
            </button>
            <button type="button" aria-pressed={view === 'browse'} onClick={() => setSettings({ listView: 'browse' })}>
              Browse <span className="lv-seg-n">{counts.browse}</span>
            </button>
          </div>

          <div className="lv-searchrow">
            <div className="lv-search">
            <IconSearch className="lv-search-icon" width={18} height={18} strokeWidth={2.2} />
            <input
              className="lv-search-input"
              type="search"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Name, space code or @handle"
              aria-label="Search"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            {filters.q && (
              <button type="button" className="lv-search-clear" aria-label="Clear search" onClick={() => setFilters((f) => ({ ...f, q: '' }))}>
                <span>
                  <IconClose width={12} height={12} strokeWidth={3} />
                </span>
              </button>
            )}
            </div>
            {/* Add lives in the sticky row, never floating over rows (a FAB stole ☆ taps). */}
            <button type="button" className="lv-search-add" aria-label="Add a circle" onClick={() => setAddOpen(true)}>
              <IconPlus width={22} height={22} strokeWidth={2.6} />
            </button>
          </div>

          <div className="lv-toolrow">
            {selecting ? (
              <div className="lv-selbar" role="group" aria-label="Selection">
                <button
                  type="button"
                  className="lv-selall"
                  disabled={!visible.length}
                  onClick={() => setSelection((cur) => cur && withSelected(cur, visible.map((t) => t.id), !allSelected))}
                >
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
                <SelectCount visible={visible} sel={sel} overlay={overlay} />
              </div>
            ) : (
              <div className="chips lv-chips" role="toolbar" aria-label="Filters">
                <button
                  type="button"
                  className={`chip lv-chip-filters${hiddenActive ? ' is-active' : ''}`}
                  aria-haspopup="dialog"
                  onClick={() => setFiltersOpen(true)}
                >
                  <IconSliders width={16} height={16} strokeWidth={2.2} />
                  Filters
                  {hiddenActive > 0 && <span className="lv-chip-n">{hiddenActive}</span>}
                </button>
                {focusHalls && (
                  <button type="button" className="chip" aria-pressed="true" onClick={() => navigate('list')} aria-label="Remove hall filter">
                    {[...focusHalls].map(hallName).join(' ')}
                    <IconClose width={12} height={12} strokeWidth={3} />
                  </button>
                )}
                <button type="button" className="chip" aria-pressed={filters.mustOnly} onClick={() => setFilters((f) => ({ ...f, mustOnly: !f.mustOnly }))}>
                  <span className="dot dot-1 lv-chip-dot" aria-hidden />
                  Must
                </button>
                {barKinds.length > 1 &&
                  barKinds.map((k) => (
                    <button
                      key={k}
                      type="button"
                      className="chip"
                      aria-pressed={filters.kinds.includes(k)}
                      onClick={() => setFilters((f) => ({ ...f, kinds: toggleIn(f.kinds, k) }))}
                    >
                      {KIND_CHIP[k]}
                    </button>
                  ))}
                {barTags.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className="chip"
                    aria-pressed={filters.tags.includes(g)}
                    onClick={() => setFilters((f) => ({ ...f, tags: toggleIn(f.tags, g) }))}
                  >
                    {tagLabel(g)}
                  </button>
                ))}
                <button type="button" className="chip" aria-pressed={filters.hideDone} onClick={() => setFilters((f) => ({ ...f, hideDone: !f.hideDone }))}>
                  Hide done
                </button>
              </div>
            )}
            {/* Outside the scrolling chips, so it stays put; the same button turns into Cancel. */}
            {(selecting || (view === 'mine' && shown > 0)) && (
              <button ref={selectBtn} type="button" className="lv-select" onClick={() => (selecting ? setSelection(null) : startSelect())}>
                <span>{selecting ? 'Cancel' : 'Select'}</span>
              </button>
            )}
          </div>
        </div>

        {view === 'mine' && counts.mine > 0 && (
          <div className="lv-orderbar">
            <span className="lv-order-sum">
              {routed && route
                ? route.order.length
                  ? `${route.order.length} ${route.order.length === 1 ? 'stop' : 'stops'} · ${walkLabel(route.total)}${route.fromYou ? ' from you' : ''}`
                  : 'Nothing left to walk to'
                : `${counts.todo} to do`}
            </span>
            <div className="seg lv-order-seg" role="group" aria-label="Order">
              <button type="button" aria-pressed={!routed} onClick={() => setSettings({ order: 'hall' })}>
                By hall
              </button>
              <button type="button" aria-pressed={routed} onClick={() => setSettings({ order: 'route' })}>
                Route
              </button>
            </div>
          </div>
        )}

        <div className="lv-body">{body}</div>
      </div>

      {selecting && (
        <div className="lv-actionbar" role="group" aria-label="Actions for the selected circles">
          <button type="button" className="btn" disabled={!toTodo.length} onClick={() => applyStatus('todo')}>
            To do
          </button>
          <button type="button" className="btn btn-primary" disabled={!toGot.length} onClick={() => applyStatus('got')}>
            <IconCheck width={18} height={18} strokeWidth={3} />
            Got it
          </button>
        </div>
      )}

      {toast && (
        <div className={`toast${toast.tone === 'tip' ? ' lv-toast-tip' : ''}`} role="status" key={toast.text}>
          {toast.tone === 'done' && (
            <span className="toast-check" aria-hidden>
              <IconCheck width={15} height={15} strokeWidth={3.2} />
            </span>
          )}
          <span className="toast-text">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              className="btn toast-btn"
              onClick={() => {
                toast.undo?.()
                setToast(null)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}

      <ActionSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        actions={[
          { label: 'Add circle', detail: 'From an X link or space code', icon: <IconPlus />, onSelect: () => setAddOpen(true) },
          {
            label: 'Load candidates',
            detail: seed ? 'New ones arrive in Browse' : 'None bundled in this version',
            icon: <IconSparkle />,
            disabled: !seed,
            onSelect: () => void loadCandidates(),
          },
          { label: 'Share list as text', detail: 'For Messenger: codes and names', icon: <IconShare />, onSelect: () => setTextSheet('share') },
          { label: 'Add from text', detail: "Paste a friend's list", icon: <IconClipboard />, onSelect: () => setTextSheet('add') },
          { label: 'Backup and files', detail: 'Full backup, CSV, layout', icon: <IconFile />, onSelect: () => navigate('more') },
        ]}
      />
      <ShareListSheet open={textSheet === 'share'} onClose={() => setTextSheet(null)} />
      <AddFromTextSheet open={textSheet === 'add'} onClose={() => setTextSheet(null)} />

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        footer={
          <>
            <button type="button" className="btn" disabled={!filtersActive} onClick={clearFilters}>
              Clear all
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setFiltersOpen(false)}>
              Show {shown} {shown === 1 ? 'item' : 'items'}
            </button>
          </>
        }
      >
        <section className="sh-sec">
          <h3 className="sh-cap">Show</h3>
          <div className="grp">
            <SwitchRow label="Must only" checked={filters.mustOnly} onChange={() => setFilters((f) => ({ ...f, mustOnly: !f.mustOnly }))} />
            <SwitchRow label="Hide done" checked={filters.hideDone} onChange={() => setFilters((f) => ({ ...f, hideDone: !f.hideDone }))} />
          </div>
        </section>
        {kindsPresent.length > 1 && (
          <section className="sh-sec">
            <h3 className="sh-cap">Kind</h3>
            <div className="lv-chipwrap">
              {kindsPresent.map((k) => (
                <button
                  key={k}
                  type="button"
                  className="chip"
                  aria-pressed={filters.kinds.includes(k)}
                  onClick={() => setFilters((f) => ({ ...f, kinds: toggleIn(f.kinds, k) }))}
                >
                  {KIND_CHIP[k]}
                </button>
              ))}
            </div>
          </section>
        )}
        {tagsPresent.length > 0 && (
          <section className="sh-sec">
            <h3 className="sh-cap">Tags (all must match)</h3>
            <div className="lv-chipwrap">
              {tagsPresent.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="chip"
                  aria-pressed={filters.tags.includes(g)}
                  onClick={() => setFilters((f) => ({ ...f, tags: toggleIn(f.tags, g) }))}
                >
                  {tagLabel(g)}
                </button>
              ))}
            </div>
          </section>
        )}
      </Sheet>

      {addOpen && <QuickAdd onClose={closeAdd} onSaved={onAdded} />}
    </div>
  )
}

/** "3 selected", live while a drag is still going (reads the drag's overlay). */
function SelectCount({ visible, sel, overlay }: { visible: readonly TargetItem[]; sel: Selection; overlay: Overlay }) {
  const count = useSyncExternalStore(overlay.subscribe, () => visible.reduce((n, t) => n + ((overlay.get(t.id) ?? sel.has(t.id)) ? 1 : 0), 0))
  const hidden = sel.size - visible.reduce((n, t) => n + (sel.has(t.id) ? 1 : 0), 0)
  return (
    <span className="lv-selcount" role="status">
      {selectionLabel(count, hidden)}
    </span>
  )
}

function SwitchRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <button type="button" className="grp-row" role="switch" aria-checked={checked} onClick={onChange}>
      <span className="grp-main">{label}</span>
      <span className="switch" aria-hidden />
    </button>
  )
}

function Empty({
  art,
  title,
  text,
  action,
}: {
  art: ArtName
  title: string
  text: string
  action?: { label: string; onClick: () => void }
}) {
  return (
    <div className="lv-empty">
      <EmptyArt name={art} />
      <p className="lv-empty-title">{title}</p>
      <p className="lv-empty-text">{text}</p>
      {action && (
        <button type="button" className="btn btn-primary lv-empty-btn" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  )
}

type RowProps = {
  t: TargetItem
  r: Resolved | undefined
  mode: 'mine' | 'browse'
  now: string
  floor4: boolean
  /** Position in the planned walk (route order only). */
  step?: number
  /** Hall is already in the section header except in "Done". */
  showHall: boolean
  flash: boolean
  onOpen: (id: string) => void
  onStar: (t: TargetItem) => boolean
  /** My list in Select mode: a tap toggles the row instead of opening it. */
  selecting: boolean
  selected: boolean
  onSelect: (id: string) => void
  /** Press on ☆ or a select circle: starts a drag over the column (a plain tap is a drag of one row). */
  onPaint: (e: ReactPointerEvent<HTMLElement>, t: TargetItem) => void
  /** Values shown while a drag is live, before the store has them. */
  overlay: Overlay
}

const noMenu = (e: { preventDefault: () => void }) => e.preventDefault()

const STATUS_GLYPH: Record<TargetStatus, ReactNode> = {
  todo: null,
  got: <IconCheck width={14} height={14} strokeWidth={3.2} />,
  soldout: <IconClose width={12} height={12} strokeWidth={3} />,
  skipped: null,
}

const ListRow = memo(function ListRow({ t, r, mode, now, floor4, step, showHall, flash, onOpen, onStar, selecting, selected, onSelect, onPaint, overlay }: RowProps) {
  // Only the rows a drag passes re-render while it is live.
  const over = useSyncExternalStore(overlay.subscribe, () => overlay.get(t.id))
  const picked = mode === 'browse' && over !== undefined ? over : t.picked
  const on = selecting && (over ?? selected)
  const status = t.status
  const slot = t.times.length ? nextSlot(t, now) : null
  const isTodo = status === 'todo'
  const display = r?.display || t.where
  const hall = showHall && r?.hall ? `${hallName(r.hall)}${floor4 ? ' 4F' : ''}` : null
  // At most two tiny badges: wall, then timed (with the next time).
  const badges: ReactNode[] = []
  if (isTodo) {
    if (t.tags.includes('wall')) badges.push(<span key="w" className="lv-badge">Wall</span>)
    if (slot)
      badges.push(
        <span key="t" className="lv-badge lv-badge-time">
          <IconClock width={12} height={12} strokeWidth={2.4} />
          {slot.split(' ')[0]}
        </span>,
      )
    else if (t.tags.includes('timed')) badges.push(<span key="t" className="lv-badge">Timed</span>)
  }
  return (
    <li className={`lv-row${isTodo ? '' : ` is-done is-${status}`}${on ? ' is-selected' : ''}${flash ? ' is-flash' : ''}`} data-row-id={t.id}>
      <button
        type="button"
        className="lv-main"
        role={selecting ? 'checkbox' : undefined}
        aria-checked={selecting ? on : undefined}
        onClick={() => (selecting ? onSelect(t.id) : onOpen(t.id))}
      >
        <span className={`lv-av prio-${picked ? t.priority : 'none'}`} role="img" aria-label={picked ? PRIORITY_LABEL[t.priority] : 'Not in My list'}>
          <Avatar item={t} size={34} />
          {step !== undefined && <span className="lv-step">{step}</span>}
        </span>
        <span className="lv-name">{t.name}</span>
        <span className="lv-meta">
          {display ? <span className="lv-code">{display}</span> : <span className="lv-code is-none">{KIND_LABEL[t.kind]}</span>}
          {hall && (
            <>
              <span className="lv-sep" aria-hidden>
                ·
              </span>
              <span className="lv-hall">{hall}</span>
            </>
          )}
          {!isTodo && (
            <span className="lv-status">
              {STATUS_GLYPH[status]}
              {STATUS_LABEL[status]}
            </span>
          )}
          {badges.slice(0, 2)}
        </span>
      </button>
      {mode === 'browse' ? (
        <button
          type="button"
          className={`lv-trail lv-star${picked ? ' is-on' : ''}`}
          data-id={t.id}
          onPointerDown={(e) => onPaint(e, t)}
          onContextMenu={noMenu}
          aria-pressed={picked}
          aria-label={picked ? `Remove ${t.name} from My list` : `Add ${t.name} to My list`}
          onClick={(e) => {
            const el = e.currentTarget
            // pick animation: a data attribute, so React's className updates keep it
            if (onStar(t) && !t.picked) el.dataset.pop = ''
          }}
          onAnimationEnd={(e) => {
            if (e.animationName === 'star-pop') delete e.currentTarget.dataset.pop
          }}
        >
          <IconStar filled={picked} width={26} height={26} strokeWidth={1.9} />
        </button>
      ) : (
        // The row itself is the checkbox; this column is only the finger's drag target.
        selecting && (
          <span className="lv-trail lv-pick" data-id={t.id} aria-hidden onPointerDown={(e) => onPaint(e, t)} onContextMenu={noMenu}>
            <span className="lv-pick-ring">{on && <IconCheck width={16} height={16} strokeWidth={3} />}</span>
          </span>
        )
      )}
    </li>
  )
})
