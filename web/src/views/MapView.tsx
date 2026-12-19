// Map tab: the venue as SVG in local metres (x east, y south, north up), with a
// 1F/4F switcher, target markers, hall count pills, GPS (D7) and a manual "I'm
// here" pin. GPS never picks the floor (D9). Pan/zoom rewrites the viewBox.
// Tapping a marker selects it and shows a peek card; "Details" opens the full sheet.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { boundsOf, pointInPolygon } from '../data/geo'
import type { Resolved } from '../data/resolve'
import type { TargetItem, TargetStatus, XY } from '../data/schemas'
import type { Floor, HallInfo } from '../data/venueModel'
import { useGeolocation } from '../hooks/useGeolocation'
import { usePanZoom, viewBoxOf, type PointInfo } from '../hooks/usePanZoom'
import { useApp, type Focus } from '../store/store'
import { hallName, isDone, nextSlot, nowInTokyo, PRIORITY_LABEL, STATUS_LABEL } from '../ui/format'
import { Sheet } from '../ui/Sheet'
import { buildGeometry, buildIslands, nearestSpace, r1 } from './map/geometry'
import { IconArrow, IconCheck, IconChevron, IconFit } from './map/icons'
import { HALL_PX, hallTier, HATCH_ID, PRI_CLASS, Z } from './map/constants'
import { anchorKey, dedupeNear, edgeBoxes, hallLabelBoxes, measure, pillBox, pillW, placePills, type Box, type PillPlace } from './map/labels'
import { BaseLayer, BlockLabelLayer, GhostLayer, GpsDot, IslandLayer, LabelLayer, MePin, NameLayer, TargetLayer, type Badge, type Marker } from './map/layers'
import { PeekCard } from './map/PeekCard'
import { agoShort, makeStatus } from './map/status'
import './MapView.css'

const FLOORS: Floor[] = [4, 1] // top to bottom, like a lift panel
const HINT_KEY = 'ariake:map-hint-v2'
const TOAST_MS = 5000

/** ["S1","S2"] -> "南1–2" */
function sheetHallName(halls: string[]): string {
  const last = halls.at(-1)
  return halls.length > 1 && last ? `${hallName(halls[0])}–${last.slice(1)}` : hallName(halls[0])
}

/** Ticks while the map is visible (for "5 min"). */
function useNow(active: boolean, everyMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0) // catch up after the tab was hidden
    const id = setInterval(tick, everyMs)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [active, everyMs])
  return [now, setNow] as const
}

/** Track an element's height while it is shown (0 when hidden). */
/** `shown` is any value that changes when a different element is shown (falsy: hidden). */
function useElementHeight(ref: RefObject<HTMLElement | null>, shown: unknown, set: (h: number) => void) {
  useEffect(() => {
    const el = ref.current
    if (!shown || !el) {
      set(0)
      return
    }
    const ro = new ResizeObserver(() => set(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, shown, set])
}

/** localStorage can throw (private mode, blocked storage): never let a hint break the map. */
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
    /* hint shows again next time; harmless */
  }
}

type HallItem = { t: TargetItem; r: Resolved }
type Toast = { id: number; text: string; action?: { label: string; run: () => void } }

export function MapView({ active }: { active: boolean }) {
  const { state, model, dayTargets, resolved, setSettings, navigate, openTarget, setManualPos, patchTarget } = useApp()
  const { floor, listView } = state.settings
  const manual = state.manualPos
  const geo = useGeolocation(active)
  const [now, setNow] = useNow(active, 30_000)

  const geometry = useMemo(() => buildGeometry(model), [model])
  /** Hall label text by anchor, so count pills can sit beside the name. */
  const labelAt = useMemo(() => new Map(geometry.labels.map((l) => [`${l.floor}:${l.at[0]},${l.at[1]}`, l])), [geometry])
  const nameOf = useCallback((fl: Floor, a: XY) => ({ name: labelAt.get(`${fl}:${a[0]},${a[1]}`)?.text ?? '' }), [labelAt])
  const islands = useMemo(() => buildIslands(state.layout, model), [state.layout, model])
  const floorBlocks = useMemo(() => islands.labels.filter((l) => l.floor === floor), [islands, floor])
  const buildingsWithShapes = useMemo(() => model.features.filter((f) => f.kind === 'building' && f.polygon), [model])

  const [selected, setSelected] = useState<string | null>(null)
  const focusId = state.focus?.targetId ?? null

  // ---- which targets
  const { markers, hallItems, counts } = useMemo(() => {
    const markers: Marker[] = []
    const hallItems: HallItem[] = []
    const counts: Record<Floor, number> = { 1: 0, 4: 0 }
    for (const t of dayTargets) {
      // A target opened from the list is shown even when "My list" would hide it.
      if (listView === 'mine' && !t.picked && t.id !== focusId) continue
      const r = resolved.get(t.id)
      if (!r?.xy || r.precision === 'none') continue
      const fl = (r.hall && model.halls.get(r.hall)?.floor) || 1
      if (!isDone(t)) counts[fl]++
      if (fl !== floor) continue
      if (r.precision === 'hall') hallItems.push({ t, r })
      else
        markers.push({
          id: t.id,
          xy: r.xy,
          pri: t.priority,
          done: isDone(t),
          approx: r.precision === 'block',
          name: t.name,
          code: r.display || hallName(r.hall),
          hall: r.hall,
        })
    }
    // Paint order: done first, then maybe -> must, so the important ones sit on top.
    markers.sort((a, b) => Number(b.done) - Number(a.done) || b.pri - a.pri)
    return { markers, hallItems, counts }
  }, [dayTargets, resolved, listView, floor, model, focusId])

  const badges = useMemo(() => {
    const out: Badge[] = []
    for (const g of model.badgeGroups(floor)) {
      const items = hallItems.filter((x) => x.r.hall && g.halls.includes(x.r.hall))
      if (!items.length) continue
      const open = items.filter((x) => !isDone(x.t))
      out.push({
        key: g.key,
        at: g.at,
        label: g.label,
        halls: g.halls,
        todo: open.length,
        total: items.length,
        must: open.some((x) => x.t.priority === 1),
        approx: g.approx,
        zoom: false,
        ...nameOf(floor, g.at),
      })
    }
    return out
  }, [model, floor, hallItems, nameOf])

  // Whole-venue zoom: one count pill per hall instead of a pile of overlapping dots.
  // Tapping a pill zooms into the hall (or opens the list when nothing has a spot).
  const clusters = useMemo(() => {
    const out: Badge[] = []
    for (const g of model.badgeGroups(floor)) {
      const ms = markers.filter((m) => m.hall && g.halls.includes(m.hall))
      const hs = hallItems.filter((x) => x.r.hall && g.halls.includes(x.r.hall))
      if (!ms.length && !hs.length) continue
      const openMs = ms.filter((m) => !m.done)
      const openHs = hs.filter((x) => !isDone(x.t))
      out.push({
        key: g.key,
        at: g.at,
        label: g.label,
        halls: g.halls,
        todo: openMs.length + openHs.length,
        total: ms.length + hs.length,
        must: openMs.some((m) => m.pri === 1) || openHs.some((x) => x.t.priority === 1),
        approx: g.approx,
        zoom: ms.length > 0,
        ...nameOf(floor, g.at),
      })
    }
    return out
  }, [model, floor, markers, hallItems, nameOf])

  // ---- toast (one at a time)
  const [toast, setToast] = useState<Toast | null>(null)
  const showToast = useCallback((t: Omit<Toast, 'id'>) => setToast({ ...t, id: Date.now() }), [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast((x) => (x?.id === toast.id ? null : x)), TOAST_MS + (toast.text.length > 60 ? 3000 : 0))
    return () => clearTimeout(id)
  }, [toast])

  // ---- sheets
  const [badgeSheet, setBadgeSheet] = useState<{ key: string; label: string; halls: string[] } | null>(null)
  const [press, setPress] = useState<{ xy: XY; floor: Floor } | null>(null)

  const badgesRef = useRef<Badge[]>(badges)
  const floorRef = useRef(floor)
  useEffect(() => {
    floorRef.current = floor
  })

  /** Set after usePanZoom: pans so a newly selected marker isn't under the card or the top bar. */
  const revealRef = useRef<(xy: XY) => void>(() => {})
  const fitHallsRef = useRef<(halls: string[]) => void>(() => {})
  /** Markers currently drawn, and the zoom (px per metre), for tap picking. */
  const markersRef = useRef<Marker[]>(markers)
  const kRef = useRef(1)

  const onMarker = useCallback((id: string) => {
    setSelected(id)
    const m = markersRef.current.find((x) => x.id === id)
    if (m) revealRef.current(m.xy)
  }, [])
  const onBadge = useCallback((key: string) => {
    const b = badgesRef.current.find((x) => x.key === key)
    if (!b) return
    if (b.zoom) fitHallsRef.current(b.halls)
    else setBadgeSheet({ key: b.key, label: b.label, halls: b.halls })
  }, [])

  const onTap = useCallback(
    (p: PointInfo) => {
      const el = p.target?.closest('[data-target],[data-badge]')
      if (!el) {
        setSelected(null) // tap on empty map deselects (and may still double-tap zoom)
        return false
      }
      if (el.hasAttribute('data-target')) {
        // Overlapping hit areas: take the marker closest to the finger, not the topmost.
        let best: { id: string; d: number } | null = null
        for (const m of markersRef.current) {
          const d = Math.hypot(m.xy[0] - p.world[0], m.xy[1] - p.world[1]) * kRef.current
          if (d <= 24 && (!best || d < best.d)) best = { id: m.id, d }
        }
        onMarker(best?.id ?? el.getAttribute('data-target')!)
      }
      const key = el.getAttribute('data-badge')
      if (key) onBadge(key)
      return true
    },
    [onMarker, onBadge],
  )
  const onLongPress = useCallback((p: PointInfo) => setPress({ xy: p.world, floor: floorRef.current }), [])

  const pz = usePanZoom({ bounds: model.bounds, home: geometry.home, padding: 32, minSpan: 25, onTap, onLongPress })
  const { flyTo, fitBounds, fitAll } = pz

  // Constant-size overlays: 1/k in metres per screen px, quantised (~3 % steps) so
  // the marker layer re-renders only when the zoom really changed, never on a pan.
  const s = pz.view ? 2 ** (-Math.round(Math.log2(pz.view.k) * 24) / 24) : 1
  const compact = s > Z.compact
  const selInAll = selected ? markers.find((m) => m.id === selected) : undefined
  const shownMarkers = useMemo(() => (compact ? (selInAll ? [selInAll] : []) : markers), [compact, markers, selInAll])
  const shownBadges = compact ? clusters : badges

  // Block letters, at most one per wall side: drop a letter within 40 px of the same block's.
  const shownBlocks = useMemo(
    () => (s > Z.blocks ? [] : dedupeNear(floorBlocks.map((l) => ({ ...l, group: l.key.replace(/-\d+$/, '') })), s, 40)),
    [floorBlocks, s],
  )
  useEffect(() => {
    markersRef.current = shownMarkers
    badgesRef.current = shownBadges
    kRef.current = pz.view?.k ?? 1
  })
  const viewBox = pz.view
    ? viewBoxOf(pz.view, pz.size)
    : `${model.bounds.minX} ${model.bounds.minY} ${model.bounds.maxX - model.bounds.minX} ${model.bounds.maxY - model.bounds.minY}`

  // ---- the peek card (or a toast) lifts the control stack and attribution above it
  const peekRef = useRef<HTMLDivElement>(null)
  const toastRef = useRef<HTMLDivElement>(null)
  const [peekH, setPeekH] = useState(0)
  const [toastH, setToastH] = useState(0)
  const selMarker = selInAll
  const selTarget = selMarker ? dayTargets.find((t) => t.id === selMarker.id) : undefined
  const peekOpen = !!(selMarker && selTarget)
  useElementHeight(peekRef, peekOpen, setPeekH)
  useElementHeight(toastRef, active && toast?.id, setToastH)
  const toastShown = !!toast && active
  // With the card open a toast sits above the card (has-peek), and the stack above both.
  const liftH = (peekOpen ? peekH : 0) + (toastShown ? toastH + (peekOpen ? 8 : 0) : 0)
  const stackRef = useRef<HTMLDivElement>(null)
  const [stackH, setStackH] = useState(0)
  useElementHeight(stackRef, true, setStackH)

  const viewRef = useRef(pz.view)
  const sizeRef = useRef(pz.size)
  const peekHRef = useRef(peekH)
  useEffect(() => {
    viewRef.current = pz.view
    sizeRef.current = pz.size
    peekHRef.current = peekH
  })
  useEffect(() => {
    revealRef.current = (xy: XY) => {
      const v = viewRef.current
      const sz = sizeRef.current
      if (!v || !sz.h) return
      const sx = (xy[0] - v.cx) * v.k + sz.w / 2
      const sy = (xy[1] - v.cy) * v.k + sz.h / 2
      const card = Math.max(peekHRef.current, 170) + 24
      // Keep the marker and its callout (≈70 px above it, up to ~220 wide) clear of the
      // top bar, the card and the side edges (the callout is clamped on screen too).
      if (sy < 150 || sy > sz.h - card - 16 || sx < 80 || sx > sz.w - 80) flyTo(xy)
    }
  }, [flyTo])

  // ---- focus from other screens (once per focus object)
  const handledFocus = useRef<Focus>(null)
  const fitHall = useCallback(
    (h: HallInfo) => {
      if (h.polygon) fitBounds(boundsOf(h.polygon), { padding: 56 })
      else if (h.anchor) flyTo(h.anchor, { span: 240 })
    },
    [fitBounds, flyTo],
  )
  useEffect(() => {
    fitHallsRef.current = (halls: string[]) => {
      const pts = halls.flatMap((id) => model.halls.get(id)?.polygon ?? [])
      if (pts.length) fitBounds(boundsOf(pts), { padding: 16 })
    }
  }, [model, fitBounds])
  useEffect(() => {
    const f = state.focus
    if (!active || !f || f === handledFocus.current) return
    handledFocus.current = f
    if (f.targetId) {
      const r = resolved.get(f.targetId)
      if (!r?.xy) return
      const h = r.hall ? model.halls.get(r.hall) : undefined
      if (h && h.floor !== floorRef.current) setSettings({ floor: h.floor })
      if (r.precision === 'hall' && h) fitHall(h)
      else {
        setSelected(f.targetId)
        flyTo(r.xy, { span: 90 })
      }
    } else if (f.hall) {
      const h = model.halls.get(f.hall)
      if (!h) return
      if (h.floor !== floorRef.current) setSettings({ floor: h.floor })
      fitHall(h)
    }
  }, [active, state.focus, resolved, model, setSettings, fitHall, flyTo])

  // ---- GPS: centre once on the first fix after the user turns it on
  const followNext = useRef(false)
  const startGps = () => {
    followNext.current = true
    geo.start()
  }
  const toggleGps = () => (geo.enabled ? geo.stop() : startGps())
  useEffect(() => {
    const fix = geo.fix
    if (!followNext.current || !fix || !active) return
    followNext.current = false
    if (fix.halls.length || fix.nearHall) flyTo(fix.xy, { span: Math.max(160, fix.accuracy * 5) })
  }, [geo.fix, active, flyTo])

  const status = makeStatus({ manual, now, geo, model })
  const showFix = geo.enabled && geo.fix && geo.status !== 'denied'

  const onStatus = () => {
    if (status.action === 'enable') startGps()
    else if (status.action === 'hint' && status.hint) showToast({ text: status.hint })
    else if (status.action === 'go' && status.go) {
      if (status.go.floor && status.go.floor !== floor) setSettings({ floor: status.go.floor })
      flyTo(status.go.xy, { span: 160 })
    }
  }

  // ---- one-time hint (not permanent text on the map). Never over an open peek card:
  // it waits until the card closes.
  const hasTargets = state.targets.length > 0
  useEffect(() => {
    if (!active || !hasTargets || peekOpen || storageGet(HINT_KEY)) return
    const id = setTimeout(() => {
      storageSet(HINT_KEY, '1')
      showToast({ text: 'Tip: tap a dot for details. Long-press the map to mark where you are.' })
    }, 900)
    return () => clearTimeout(id)
  }, [active, hasTargets, peekOpen, showToast])

  // ---- manual position
  const pressHall = press ? (model.hallsAt(press.xy).find((h) => h.floor === press.floor) ?? null) : null
  const pressLabel = (() => {
    if (!press) return ''
    if (pressHall) {
      const space = nearestSpace(state.layout, model, pressHall.id, press.xy)
      return space ? `${hallName(pressHall.id)} ${space}` : hallName(pressHall.id)
    }
    const b = buildingsWithShapes.find((f) => f.polygon && pointInPolygon(press.xy, f.polygon))
    return b ? `${b.name.ja} ${press.floor}F` : `Outside`
  })()
  const confirmPress = () => {
    if (!press) return
    const ts = Date.now()
    setManualPos({ xy: press.xy, floor: press.floor, hall: pressHall?.id ?? null, label: pressLabel, ts })
    setNow(ts)
    setPress(null)
  }
  const closePress = useCallback(() => setPress(null), [])
  const closeBadge = useCallback(() => setBadgeSheet(null), [])

  // ---- peek card actions
  const deselect = useCallback(() => setSelected(null), [])
  const setStatusWithUndo = useCallback(
    (t: TargetItem, next: TargetStatus) => {
      const prev = t.status
      patchTarget(t.id, { status: next })
      if (next !== 'todo') setSelected(null)
      showToast({
        text: next === 'todo' ? `${t.name}: back to do` : `Got it · ${t.name}`,
        action: { label: 'Undo', run: () => patchTarget(t.id, { status: prev }) },
      })
    },
    [patchTarget, showToast],
  )
  const onGot = useCallback((t: TargetItem) => setStatusWithUndo(t, 'got'), [setStatusWithUndo])
  const onUndo = useCallback((t: TargetItem) => setStatusWithUndo(t, 'todo'), [setStatusWithUndo])
  const onDetails = useCallback((t: TargetItem) => openTarget(t.id), [openTarget])

  // Escape closes the card (when no sheet is open on top).
  useEffect(() => {
    if (!active || !peekOpen) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.sheet-root')) setSelected(null)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [active, peekOpen])

  // ---- badge sheet rows (live, so status changes show while it's open)
  const sheetRows = useMemo(() => {
    if (!badgeSheet) return []
    return hallItems
      .filter((x) => x.r.hall && badgeSheet.halls.includes(x.r.hall))
      .sort(
        (a, b) =>
          Number(isDone(a.t)) - Number(isDone(b.t)) || a.t.priority - b.t.priority || a.r.display.localeCompare(b.r.display),
      )
  }, [badgeSheet, hallItems])

  const nothingShown = hasTargets && !markers.length && !badges.length && counts[1] + counts[4] === 0
  const other: Floor = floor === 1 ? 4 : 1
  const changeFloor = (f: Floor) => {
    if (f === floor) return
    setSelected(null)
    setSettings({ floor: f })
  }

  // Callout above the selected marker, in screen px (HTML, so text measures itself).
  const callout = (() => {
    if (!selMarker || !pz.view || !pz.size.w) return null
    const x = (selMarker.xy[0] - pz.view.cx) * pz.view.k + pz.size.w / 2
    const y = (selMarker.xy[1] - pz.view.cy) * pz.view.k + pz.size.h / 2
    // Keep the box on screen: shift it (dx) by its estimated width (an overestimate is
    // safe), while the arrow stays on the marker as long as it is still on the box.
    const bw = Math.min(220, Math.max(measure(selMarker.name) * (14 / 13) * 1.08, measure(selMarker.code) * (12 / 13)) + 24)
    const left = Math.min(Math.max(x - bw / 2, 8), pz.size.w - 8 - bw)
    const room = bw / 2 - 14
    const dx = Math.min(Math.max(left - (x - bw / 2), -room), room)
    return { x: r1(x), y: r1(y), dx: r1(dx) }
  })()

  // Screen furniture as boxes in the labels' world / s px space (pan-dependent, so
  // quantised to 4 px): the side edges, the top bar and the control stack.
  const v = pz.view
  const q4 = (n: number) => Math.round(n / 4) * 4
  const pxX = (sx: number) => (v ? q4((v.cx + (sx - pz.size.w / 2) / v.k) / s) : 0)
  const pxY = (sy: number) => (v ? q4((v.cy + (sy - pz.size.h / 2) / v.k) / s) : 0)
  const stackLift = liftH ? liftH + 12 : 0 // .lifted translates the stack by peek-h + gutter
  const edgeL = pxX(8)
  const edgeR = pxX(pz.size.w - 8)
  const pillL = pxX(0) // pills only need to stay on screen
  const pillR = pxX(pz.size.w)
  const stackX = pxX(pz.size.w - 60)
  const stackY0 = pxY(pz.size.h - 12 - stackLift - stackH - 6)
  const stackY1 = pxY(pz.size.h - 12 - stackLift + 6)
  const topY = pxY(8 + 44 + 4)
  const hasView = !!v
  const screenBoxes = useMemo<{ edges: Box[]; pillEdges: Box[]; stack: Box; top: Box } | null>(
    () =>
      hasView
        ? {
            edges: edgeBoxes(edgeL, edgeR),
            pillEdges: edgeBoxes(pillL, pillR),
            stack: { x0: stackX, y0: stackY0, x1: edgeR + 1e6, y1: stackY1 },
            top: { x0: -1e7, y0: -1e7, x1: 1e7, y1: topY },
          }
        : null,
    [hasView, edgeL, edgeR, pillL, pillR, stackX, stackY0, stackY1, topY],
  )

  // Name labels keep to the screen (N6): a label takes the on-screen side or is skipped.
  const showNames = s <= Z.names
  const nameReserved = useMemo<Box[]>(() => (showNames && screenBoxes ? [...screenBoxes.edges, screenBoxes.stack] : []), [showNames, screenBoxes])

  // Hall count pills: beside their hall name, moved to another side when that collides
  // (E3 and the approximate E8 at whole-venue zoom) or would leave the screen. A pilled
  // hall drops its use caption (the hall tint still says Corporate / Cosplay).
  const pilled = useMemo(() => new Set(shownBadges.map((b) => anchorKey(b.at))), [shownBadges])
  const pillItems = useMemo(() => shownBadges.map((b) => ({ key: b.key, at: b.at, name: b.name, approx: b.approx, w: pillW(b) })), [shownBadges])
  const placedJson = JSON.stringify([
    ...placePills(
      pillItems,
      s,
      HALL_PX[hallTier(s)],
      hallLabelBoxes(geometry, floor, s, pilled),
      screenBoxes ? [...screenBoxes.pillEdges, screenBoxes.stack, screenBoxes.top] : [],
    ),
  ])
  // Stable identity unless a pill really moved, so panning doesn't re-render the layers.
  const pillAt = useMemo(() => new Map<string, PillPlace>(JSON.parse(placedJson) as [string, PillPlace][]), [placedJson])
  const pillBoxes = useMemo(
    () => pillItems.flatMap((p) => {
      const at = pillAt.get(p.key)
      return at ? [pillBox(p, at, s, 1)] : []
    }),
    [pillItems, pillAt, s],
  )

  const slot = selTarget ? nextSlot(selTarget, nowInTokyo(new Date(now))) : null
  const selResolved = selTarget ? resolved.get(selTarget.id) : undefined

  return (
    <div
      className={`mapview${liftH ? ' lifted' : ''}${peekOpen ? ' has-peek' : ''}`}
      style={{ '--peek-h': `${liftH}px`, '--card-h': `${peekOpen ? peekH : 0}px` } as CSSProperties}
    >
      <svg
        ref={pz.svgRef}
        className="mv-svg"
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={`Venue map, ${floor}F. Drag to pan, pinch or double-tap to zoom, long-press to mark where you are.`}
      >
        <defs>
          <pattern id={HATCH_ID} patternUnits="userSpaceOnUse" width={7 * s} height={7 * s} patternTransform="rotate(45)">
            <line className="mv-hatch-line" x1={3.5 * s} y1={0} x2={3.5 * s} y2={7 * s} strokeWidth={s} />
          </pattern>
        </defs>
        <BaseLayer geo={geometry} floor={floor} />
        <IslandLayer islands={islands} floor={floor} />
        <GhostLayer geo={geometry} floor={floor} s={s} />
        {showFix && geo.fix && (
          <circle className="mv-gps-acc" cx={r1(geo.fix.xy[0])} cy={r1(geo.fix.xy[1])} r={Math.max(1, geo.fix.accuracy)} />
        )}
        <LabelLayer geo={geometry} floor={floor} s={s} pilled={pilled} pillBoxes={pillBoxes} />
        <BlockLabelLayer labels={shownBlocks} s={s} />
        <TargetLayer markers={shownMarkers} badges={shownBadges} pillAt={pillAt} s={s} selected={selected} onMarker={onMarker} onBadge={onBadge} />
        {showNames && <NameLayer markers={shownMarkers} s={s} selected={selected} blocks={shownBlocks} reserved={nameReserved} />}
        {manual && <MePin xy={manual.xy} s={s} faint={manual.floor !== floor} label={manual.floor !== floor ? `${manual.floor}F` : undefined} />}
        {press && <MePin xy={press.xy} s={s} faint />}
        {showFix && geo.fix && <GpsDot xy={geo.fix.xy} s={s} stale={geo.status !== 'watching'} />}
      </svg>

      {callout && selMarker && (
        <div
          className="mv-callout"
          style={{ transform: `translate(${callout.x}px, ${callout.y}px)`, '--dx': `${callout.dx}px` } as CSSProperties}
          aria-hidden="true"
        >
          <div className="mv-callout-box">
            <span className="mv-callout-name">{selMarker.name}</span>
            <span className="mv-callout-code">{selMarker.code}</span>
          </div>
        </div>
      )}

      <div className="mv-top">
        <div className={`mv-status tone-${status.tone}`}>
          <button
            type="button"
            className="mv-status-main"
            onClick={onStatus}
            disabled={status.action === 'none'}
            aria-label={
              status.action === 'enable'
                ? 'Location off. Turn on location'
                : status.action === 'go'
                  ? `${status.text}. Show on map`
                  : status.text
            }
          >
            <span className="mv-status-dot" aria-hidden="true" />
            <span className="mv-status-text">
              {status.pre && <span className="mv-status-pre">{status.pre}</span>}
              {status.text.slice(status.pre?.length ?? 0)}
            </span>
          </button>
        </div>
        <div className="map-seg-wrap">
          <div className="seg map-seg" role="group" aria-label="Which targets">
            <button type="button" aria-pressed={listView === 'mine'} onClick={() => setSettings({ listView: 'mine' })}>
              My list
            </button>
            <button type="button" aria-pressed={listView === 'browse'} onClick={() => setSettings({ listView: 'browse' })}>
              All
            </button>
          </div>
        </div>
      </div>

      <div className="mv-stack" ref={stackRef}>
        <div className="mv-floors" role="group" aria-label="Floor">
          {FLOORS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={floor === f}
              onClick={() => changeFloor(f)}
              aria-label={`${f}F${f !== floor && counts[f] ? `, ${counts[f]} to do there` : ''}`}
            >
              {f}F
              {f === other && counts[f] > 0 && <span className="mv-floor-count">{counts[f]}</span>}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`mv-ctl mv-locate gps-${geo.enabled ? geo.status : 'off'}`}
          onClick={toggleGps}
          aria-pressed={geo.enabled}
          aria-label={geo.enabled ? 'Stop location' : 'Show my location'}
        >
          <IconArrow filled={geo.enabled && geo.status === 'watching'} />
        </button>
        <button type="button" className="mv-ctl" onClick={fitAll} aria-label="Show the whole venue">
          <IconFit />
        </button>
      </div>

      {peekOpen && selTarget && selMarker && (
        <PeekCard
          ref={peekRef}
          target={selTarget}
          code={selMarker.code}
          hall={selResolved?.hall ?? null}
          approx={selMarker.approx}
          slot={slot}
          onGot={onGot}
          onUndo={onUndo}
          onDetails={onDetails}
          onClose={deselect}
        />
      )}

      {/* Under the top bar, out of the thumb zone: the empty-state banner, then the
          required OSM attribution (12 px link, 44 px tall hit area). */}
      <div className="mv-under-top">
        {nothingShown && !peekOpen && (
          <div className="mv-empty" role="status">
            <span className="mv-empty-text">{listView === 'mine' ? 'Nothing picked for this day yet' : 'Nothing with a known place'}</span>
            <button type="button" className="btn mv-empty-btn" onClick={() => (listView === 'mine' ? setSettings({ listView: 'browse' }) : navigate('list'))}>
              {listView === 'mine' ? 'Show all' : 'Open list'}
            </button>
          </div>
        )}
        <div className="mv-attr">
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap contributors
          </a>
        </div>
      </div>

      {toast && active && (
        <div className="toast map-toast" role="status" key={toast.id} ref={toastRef}>
          <span className="map-toast-text">{toast.text}</span>
          {toast.action ? (
            <button
              type="button"
              className="btn"
              onClick={() => {
                toast.action?.run()
                setToast(null)
              }}
            >
              {toast.action.label}
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => setToast(null)}>
              OK
            </button>
          )}
        </div>
      )}

      <Sheet
        open={!!press}
        onClose={closePress}
        title="Mark where you are"
        footer={
          <>
            <button type="button" className="btn" onClick={closePress}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={confirmPress}>
              I'm here
            </button>
          </>
        }
      >
        <div className="mv-press">
          <span className="mv-press-pin" aria-hidden="true" />
          <div>
            <div className="mv-press-where">{pressLabel}</div>
            <div className="mv-press-floor">{press?.floor}F</div>
          </div>
        </div>
        <p className="mv-press-note">Shown for 10 minutes and preferred over GPS. On the other floor? Switch floors first.</p>
        {manual && (
          <button
            type="button"
            className="btn btn-plain btn-block"
            onClick={() => {
              setManualPos(null)
              closePress()
            }}
          >
            Clear current mark ({manual.label}, {agoShort(manual.ts, now)})
          </button>
        )}
      </Sheet>

      <Sheet
        open={!!badgeSheet}
        onClose={closeBadge}
        title={badgeSheet ? `${sheetHallName(badgeSheet.halls)} · ${sheetRows.filter((x) => !isDone(x.t)).length} to do` : ''}
        footer={
          <button
            type="button"
            className="btn btn-block"
            onClick={() => {
              const halls = badgeSheet?.halls ?? []
              setBadgeSheet(null)
              navigate('list', { halls })
            }}
          >
            Show in list
          </button>
        }
      >
        <p className="mv-sheet-note">Spot in the hall not known yet, so these sit on the hall.</p>
        <ul className="mv-rows">
          {sheetRows.map(({ t, r }) => {
            const done = isDone(t)
            return (
              <li key={t.id}>
                <button
                  type="button"
                  className={`mv-row-btn${done ? ' done' : ''}`}
                  onClick={() => {
                    setBadgeSheet(null)
                    openTarget(t.id)
                  }}
                >
                  <span className={`mv-row-dot ${done ? 'done' : PRI_CLASS[t.priority]}`} aria-hidden="true">
                    {done && <IconCheck />}
                  </span>
                  <span className="mv-row-main">
                    <span className="mv-row-name">{t.name}</span>
                    <span className="mv-row-code">
                      {r.display || hallName(r.hall)} · {done ? STATUS_LABEL[t.status] : PRIORITY_LABEL[t.priority]}
                    </span>
                  </span>
                  <IconChevron className="mv-row-chev" />
                </button>
              </li>
            )
          })}
        </ul>
      </Sheet>
    </div>
  )
}
