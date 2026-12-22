// Map tab: the venue as SVG in local metres (x east, y south, north up), with a
// 1F/4F switcher, target markers, hall count pills, GPS (D7) and a manual "I'm
// here" pin. GPS never picks the floor (D9). Pan/zoom rewrites the viewBox.
// Tapping a marker selects it and shows a peek card; "Details" opens the full sheet.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react'
import { avatarsVersion, handleOf, profileFor, subscribeAvatars } from '../data/avatars'
import { loadAccess, loadContext } from '../data/bundled'
import { buildWalkGraph, stepFreeAlternative, walkEffort, walkMinutes, walkRoute, type WalkRoute } from '../data/walk'
import { boundsOf, pointInPolygon } from '../data/geo'
import type { Resolved } from '../data/resolve'
import type { AccessFile, TargetItem, TargetStatus, XY } from '../data/schemas'
import type { Floor, HallInfo } from '../data/venueModel'
import { useGeolocation } from '../hooks/useGeolocation'
import { screenToWorld, tiltCos, usePanZoom, viewBoxOf, worldToScreen, type PointInfo } from '../hooks/usePanZoom'
import { useApp, type Focus } from '../store/store'
import { clockForDay, hallName, isDone, nextSlot, PRIORITY_LABEL, STATUS_LABEL } from '../ui/format'
import { IconShare, Sheet } from '../ui/Sheet'
import { buildGeometry, buildIslands, nearestSpace, r1 } from './map/geometry'
import { HelpButton } from '../ui/HelpButton'
import { IconArrow, IconCheck, IconChevron, IconClose, IconFit, IconPeople, IconStairs, IconTrain } from './map/icons'
import { buildModel, projectWalk } from './map/model3d'
import { ModelLayer, WalkLine } from './map/modelLayers'
import { flightWords } from './map/flightGlyph'
import { WalkChips, WalkStrip } from './map/walkStrip'
import { FriendsSheet, initialOf, MEETUP } from './map/FriendsSheet'
import type { Spot } from '../data/spot'
import { AV_CLIP_ID, HALL_PX, hallTier, HATCH_ID, PRI_CLASS, Z } from './map/constants'
import { buildContext, nearbyPlace, placeLandmarks, placeStations, type ContextGeometry } from './map/context'
import { anchorKey, dedupeNear, edgeBoxes, hallLabelBoxes, measure, pillBox, pillW, placePills, type Box, type PillPlace } from './map/labels'
import {
  BaseLayer,
  BlockLabelLayer,
  ContextLabelLayer,
  ContextLayer,
  FriendPin,
  GhostLayer,
  GpsDot,
  IslandLayer,
  LabelLayer,
  MePin,
  NameLayer,
  RouteLine,
  TargetLayer,
  type Badge,
  type Marker,
} from './map/layers'
import { PeekCard } from './map/PeekCard'
import { buildStack, makeProjector, projectContext, projectGeometry, routeRuns, TILT_3D } from './map/tilt'
import { FloorTags, LowerWalls, OffFloorDots, UpperFloor, type OffDot } from './map/tiltLayers'
import { agoShort, makeStatus } from './map/status'
import { whereAt, zoneOf } from './map/zone'
import '../ui/brand.css' // .hall-stamp, shared with the list's section heads
import './MapView.css'

const FLOORS: Floor[] = [4, 1] // top to bottom, like a lift panel
const HINT_KEY = 'ariake:map-hint-v2'
const TILT_HINT_KEY = 'ariake:tilt-hint-v1'
const TOAST_MS = 5000
/** Bottom of the top bar (status pill), px from the map's top edge. */
const TOP_BAR_PX = 8 + 44 + 4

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
  const { state, model, event, dayTargets, resolved, setSettings, navigate, openTarget, setManualPos, patchTarget, route, arriveAt, removeFriendSpot } = useApp()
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

  // The surroundings (roads, water, stations) load as their own chunk; the venue draws first.
  const [ctxGeo, setCtxGeo] = useState<ContextGeometry | null>(null)
  useEffect(() => {
    let live = true
    loadContext()
      .then((c) => live && setCtxGeo(buildContext(c)))
      .catch((e: unknown) => console.error('map surroundings failed to load', e))
    return () => {
      live = false
    }
  }, [])
  const nearFn = useCallback((p: XY) => nearbyPlace(ctxGeo, p), [ctxGeo])

  // The 3D model and the walking network (D20): their own chunk too, built once.
  const [access, setAccess] = useState<AccessFile | null>(null)
  useEffect(() => {
    let live = true
    loadAccess()
      .then((a) => live && setAccess(a))
      .catch((e: unknown) => console.error('3D model failed to load', e))
    return () => {
      live = false
    }
  }, [])
  /** Set the first time the map tilts: the 3D model (and its painter's sort) is built only then. */
  const [used3d, setUsed3d] = useState(false)
  /** The model with the halls open (their trays and plates show) and closed (whole-venue view). */
  const modelSets = useMemo(() => {
    if (!access || !used3d) return null
    const blds = model.features.filter((f) => f.kind === 'building' && f.polygon)
    const zoneAt = (p: XY) => {
      const b = blds.find((f) => pointInPolygon(p, f.polygon!))
      return b ? zoneOf(b) : null
    }
    return { open: buildModel(access), shells: buildModel(access, { zoneAt }) }
  }, [access, model, used3d])
  const walkGraph = useMemo(() => (access ? buildWalkGraph(access) : null), [access])

  const [selected, setSelected] = useState<string | null>(null)
  const focusId = state.focus?.targetId ?? null

  // ---- which targets
  const { markers, hallItems, counts, offDots, allOnFloor } = useMemo(() => {
    const markers: Marker[] = []
    const hallItems: HallItem[] = []
    const counts: Record<Floor, number> = { 1: 0, 4: 0 }
    /** Everything with a place on each floor, picked or not (for the empty-floor card). */
    const allOnFloor: Record<Floor, number> = { 1: 0, 4: 0 }
    /** Exact spots on the other floor: quiet dots on its plate when tilted. */
    const offDots: (OffDot & { floor: Floor })[] = []
    for (const t of dayTargets) {
      const r = resolved.get(t.id)
      if (!r?.xy || r.precision === 'none') continue
      const fl = (r.hall && model.halls.get(r.hall)?.floor) || 1
      allOnFloor[fl]++
      // A target opened from the list is shown even when "My list" would hide it.
      if (listView === 'mine' && !t.picked && t.id !== focusId) continue
      if (!isDone(t)) counts[fl]++
      if (fl !== floor) {
        if (r.precision !== 'hall') offDots.push({ id: t.id, xy: r.xy, pri: t.priority, done: isDone(t), floor: fl })
        continue
      }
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
    return { markers, hallItems, counts, offDots, allOnFloor }
  }, [dayTargets, resolved, listView, floor, model, focusId])

  /** Each floor's hall rectangles and their union, to bring a floor into view. */
  const floorHallBounds = useMemo(() => {
    const m = new Map<Floor, { halls: ReturnType<typeof boundsOf>[]; all: ReturnType<typeof boundsOf> }>()
    for (const f of FLOORS) {
      const halls = [...model.halls.values()].filter((h) => h.floor === f && h.polygon?.length).map((h) => boundsOf(h.polygon!))
      if (halls.length) m.set(f, { halls, all: boundsOf(halls.flatMap((b) => [[b.minX, b.minY], [b.maxX, b.maxY]] as XY[])) })
    }
    return m
  }, [model])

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

  // ---- planned walk (D15): only with My list shown in route order
  const walk = listView === 'mine' ? route : null
  const floorOfHall = useCallback((h: string | null) => (h && model.halls.get(h)?.floor) || 1, [model])
  /** The walk's stops in order, each with its floor (cut into per-floor runs below). */
  const routePts = useMemo(() => {
    if (!walk || !walk.order.length) return []
    const pts: { xy: XY; floor: Floor }[] = []
    if (walk.fromYou && manual) pts.push({ xy: manual.xy, floor: manual.floor })
    for (const id of walk.order) {
      const r = resolved.get(id)
      if (r?.xy) pts.push({ xy: r.xy, floor: floorOfHall(r.hall) })
    }
    return pts
  }, [walk, manual, resolved, floorOfHall])
  const nextId = walk?.order[0] ?? null
  /** "3/14": picked items for the day already done, plus this one, of all picked. */
  const progress = useMemo(() => {
    let picked = 0
    let done = 0
    for (const t of dayTargets)
      if (t.picked) {
        picked++
        if (isDone(t)) done++
      }
    return { n: done + 1, of: picked }
  }, [dayTargets])
  const nextTarget = nextId ? dayTargets.find((t) => t.id === nextId) : undefined
  const routeRef = useRef(walk)
  useEffect(() => {
    routeRef.current = walk
  })

  // ---- the walk in from a station (D20): pick a station and a hall building
  /** Tapping a station on the map opens its walk sheet (set below, once the files are in). */
  const onStationRef = useRef<(contextStationId: string) => void>(() => {})
  const [stationOpen, setStationOpen] = useState(false)
  const [stationFrom, setStationFrom] = useState('u11')
  const [inWalk, setInWalk] = useState<{ start: string; goal: string; stepFree: boolean } | null>(null)
  /** Fastest walk to each hall building from the station picked in the sheet (for its rows). */
  const stationRows = useMemo(() => {
    if (!access || !walkGraph) return []
    return access.goals.map((g) => {
      const fast = walkRoute(walkGraph, stationFrom, g.id)
      return { goal: g, fast, alt: fast ? stepFreeAlternative(walkGraph, fast) : null }
    })
  }, [access, walkGraph, stationFrom])
  const inFast = useMemo(() => (inWalk && walkGraph ? walkRoute(walkGraph, inWalk.start, inWalk.goal) : null), [inWalk, walkGraph])
  const inAlt = useMemo(() => (inFast && walkGraph ? stepFreeAlternative(walkGraph, inFast) : null), [inFast, walkGraph])
  const inRoute: WalkRoute | null = inWalk?.stepFree && inAlt ? inAlt : inFast
  const walkFrom = (inWalk && access?.starts.find((x) => x.id === inWalk.start)?.name.ja) || ''
  const walkTo = (inWalk && access?.goals.find((x) => x.id === inWalk.goal)?.name.en) || ''
  const walkTitle = `${walkFrom} → ${walkTo}`
  /** Which hall building most of today's picks are in: that row comes first. */
  const likelyGoal = useMemo(() => {
    const n: Record<string, number> = {}
    for (const t of dayTargets) {
      if (!t.picked) continue
      const h = resolved.get(t.id)?.hall
      const hall = h ? model.halls.get(h) : undefined
      const z = hall ? zoneOf(hall) : null
      if (z) n[z] = (n[z] ?? 0) + 1
    }
    const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0]
    return best ? best[0] : null
  }, [dayTargets, resolved, model])
  /** Basemap stations that have a walk (matched to the access file's starts by position). */
  const walkStarts = useMemo(() => {
    const m = new Map<string, string>()
    if (!access || !ctxGeo) return m
    for (const st of ctxGeo.stations) {
      const start = access.starts.find((x) => Math.hypot(x.at[0] - st.at[0], x.at[1] - st.at[1]) < 40)
      if (start) m.set(st.id, start.id)
    }
    return m
  }, [access, ctxGeo])
  const walkable = useMemo(() => [...walkStarts.keys()], [walkStarts])
  useEffect(() => {
    onStationRef.current = (id: string) => {
      const start = walkStarts.get(id)
      if (!start) return
      setSelected(null)
      setStationFrom(start)
      setStationOpen(true)
    }
  })

  // ---- friends' spots (P4-lite)
  const [friendsOpen, setFriendsOpen] = useState(false)
  /** Set below (needs showToast): tapping a friend's pin says who/when, with Remove. */
  const onFriendRef = useRef<(name: string) => void>(() => {})

  // ---- toast (one at a time)
  const [toast, setToast] = useState<Toast | null>(null)
  const showToast = useCallback((t: Omit<Toast, 'id'>) => setToast({ ...t, id: Date.now() }), [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast((x) => (x?.id === toast.id ? null : x)), TOAST_MS + (toast.text.length > 60 ? 3000 : 0))
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    onFriendRef.current = (name: string) => {
      const f = state.friends.find((x) => x.n === name)
      if (!f) return
      setSelected(null)
      showToast({
        text: name === MEETUP ? `★ Meet-up at ${f.c}${f.f === 4 ? ' (4F)' : ''}` : `${f.n} was at ${f.c}${f.f === 4 ? ' (4F)' : ''}, ${agoShort(f.t, Date.now())} ago`,
        action: { label: 'Remove', run: () => removeFriendSpot(name) },
      })
    }
  })

  // ---- sheets
  const [badgeSheet, setBadgeSheet] = useState<{ key: string; label: string; halls: string[] } | null>(null)
  const [press, setPress] = useState<{ xy: XY; floor: Floor } | null>(null)

  const badgesRef = useRef<Badge[]>(badges)
  const floorRef = useRef(floor)
  useEffect(() => {
    floorRef.current = floor
  })
  /** Switch floor from a button or a floor tag (set below, once the view is known). */
  const changeFloorRef = useRef<(f: Floor) => void>(() => {})

  /** Set after usePanZoom: pans so a newly selected marker isn't under the card or the top bar. */
  const revealRef = useRef<(xy: XY) => void>(() => {})
  const fitHallsRef = useRef<(halls: string[]) => void>(() => {})
  /** Markers currently drawn, and the zoom (px per metre), for tap picking. */
  const markersRef = useRef<Marker[]>(markers)
  const kRef = useRef(1)
  /** cos(tilt): the current plane's vertical scale on screen. */
  const cRef = useRef(1)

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
      const el = p.target?.closest('[data-target],[data-badge],[data-friend],[data-floor],[data-station]')
      if (!el) {
        setSelected(null) // tap on empty map deselects (and may still double-tap zoom)
        return false
      }
      if (el.hasAttribute('data-target')) {
        // Overlapping hit areas: take the marker closest to the finger, not the topmost.
        let best: { id: string; d: number } | null = null
        // Screen distance: markers sit on the current floor's plane, whose depth shows cos(tilt) as tall.
        for (const m of markersRef.current) {
          const d = Math.hypot(m.xy[0] - p.world[0], (m.xy[1] - p.world[1]) * cRef.current) * kRef.current
          if (d <= 24 && (!best || d < best.d)) best = { id: m.id, d }
        }
        onMarker(best?.id ?? el.getAttribute('data-target')!)
      }
      const key = el.getAttribute('data-badge')
      if (key) onBadge(key)
      const fr = el.getAttribute('data-friend')
      if (fr) onFriendRef.current(fr)
      // A station with a walk in: open "From the station" on it.
      const st = el.getAttribute('data-station')
      if (st) onStationRef.current(st)
      // A floor tag on the tilted map: go to that floor.
      const fl = Number(el.getAttribute('data-floor'))
      if ((fl === 1 || fl === 4) && fl !== floorRef.current) changeFloorRef.current(fl)
      return true
    },
    [onMarker, onBadge],
  )
  const onLongPress = useCallback((p: PointInfo) => setPress({ xy: p.world, floor: floorRef.current }), [])

  // With the surroundings loaded, the viewport stays inside their data rectangle
  // (no edge of the world on screen); the first view is the venue + both stations.
  const pz = usePanZoom({
    bounds: ctxGeo?.rect ?? model.bounds,
    cover: !!ctxGeo,
    home: geometry.home,
    padding: 32,
    minSpan: 25,
    onTap,
    onLongPress,
  })
  const { flyTo, fitBounds, fitAll, setTilt } = pz

  /**
   * Frame a station walk, tilted so its decks and stairs stand up. The frame is
   * padded unevenly: the control stack is on the right, the walk's card at the
   * bottom and the top bar above.
   */
  const fitWalk = useCallback(
    (r: WalkRoute) => {
      const b = boundsOf(r.pts.map((p) => p.xy))
      const w = Math.max(80, b.maxX - b.minX)
      const h = Math.max(80, b.maxY - b.minY)
      fitBounds({ minX: b.minX - w * 0.06, maxX: b.maxX + w * 0.3, minY: b.minY - h * 0.12, maxY: b.maxY + h * 0.4 }, { padding: 24, t: TILT_3D })
    },
    [fitBounds],
  )
  const showWalk = useCallback(
    (start: string, goal: string, stepFree = false) => {
      setStationOpen(false)
      setSelected(null)
      setInWalk({ start, goal, stepFree })
      // The walk is on the street and the decks: look at it from 1F.
      if (floorRef.current !== 1) setSettings({ floor: 1 })
      const r = walkGraph ? walkRoute(walkGraph, start, goal, stepFree) : null
      if (r) fitWalk(r)
    },
    [walkGraph, setSettings, fitWalk],
  )

  // Constant-size overlays: 1/k in metres per screen px, quantised (~3 % steps) so
  // the marker layer re-renders only when the zoom really changed, never on a pan.
  const s = pz.view ? 2 ** (-Math.round(Math.log2(pz.view.k) * 24) / 24) : 1
  const compact = s > Z.compact

  // ---- tilt (D19): floors as planes; labels and markers drawn at their projected spots.
  // P changes only with the tilt, a zoom step or the floor, never on a pan. Flat,
  // each projected copy is its input, so the layers see no change at all.
  const tilt = pz.view?.t ?? 0
  const tilted = tilt > 0
  useEffect(() => {
    if (tilted) setUsed3d(true)
  }, [tilted])
  const P = useMemo(() => makeProjector(tilt, s, floor), [tilt, s, floor])
  const stack = useMemo(() => buildStack(model), [model])
  const geoDraw = useMemo(() => projectGeometry(geometry, P), [geometry, P])
  const ctxDraw = useMemo(() => (ctxGeo ? projectContext(ctxGeo, P) : null), [ctxGeo, P])
  const routeDraw = useMemo(() => routeRuns(routePts, P), [routePts, P])
  const floor4M = access?.floor4M ?? 15
  // The walk (D20, D23): its line, its level changes as amber legs, and a numbered chip where each starts.
  const walkDraw = useMemo(() => {
    if (!inRoute) return null
    const pts = projectWalk(inRoute.pts, P, floor4M)
    const seg = (i: number) => `M${r1(pts[i - 1]![0])} ${r1(pts[i - 1]![1])}L${r1(pts[i]![0])} ${r1(pts[i]![1])}`
    const legs = inRoute.flights.map((f) => Array.from({ length: f.i1 - f.i0 }, (_, k) => seg(f.i0 + k + 1)).join('')).join('')
    const chips = inRoute.flights.map((f) => ({ n: f.n, kind: f.kind, dir: f.dir, xy: pts[f.i0]! }))
    return { pts, legs, chips }
  }, [inRoute, P, floor4M])
  /** The walk's flights light on the model; every other flight hides while it's shown. */
  const walkWays = useMemo(() => (inRoute ? new Set(inRoute.flights.flatMap((f) => f.ways)) : null), [inRoute])
  const offDraw = useMemo(() => (tilted ? offDots.map((d) => ({ ...d, xy: P.pt(d.xy, d.floor) })) : []), [tilted, offDots, P])
  const selInAll = selected ? markers.find((m) => m.id === selected) : undefined
  const baseMarkers = useMemo(() => (compact ? (selInAll ? [selInAll] : []) : markers), [compact, markers, selInAll])

  // Avatar markers when zoomed in to a few blocks. Only markers in (a margin around)
  // the view are looked up; the window moves in 30 m steps so panning doesn't
  // rebuild the marker layer every frame.
  const avVersion = useSyncExternalStore(subscribeAvatars, avatarsVersion)
  const targetById = useMemo(() => new Map(dayTargets.map((t) => [t.id, t])), [dayTargets])
  const avWin =
    pz.view && s <= Z.avatars
      ? [Math.round(pz.view.cx / 30) * 30, Math.round(pz.view.cy / 30) * 30, Math.ceil(pz.size.w / pz.view.k / 30) * 30, Math.ceil(pz.size.h / pz.view.k / 30) * 30].join(',')
      : ''
  const shownMarkers = useMemo(() => {
    void avVersion // re-read profiles when one arrives
    if (!avWin) return baseMarkers
    const [cx = 0, cy = 0, w = 0, h = 0] = avWin.split(',').map(Number)
    return baseMarkers.map((m) => {
      if (m.done || Math.abs(m.xy[0] - cx) > w || Math.abs(m.xy[1] - cy) > h) return m
      const t = targetById.get(m.id)
      const handle = t ? handleOf(t) : null
      const avatar = handle ? profileFor(handle)?.avatar : null
      return avatar ? { ...m, avatar } : m
    })
  }, [avWin, baseMarkers, targetById, avVersion])
  // Zoomed far out: one pill per zone (東 / 西 / 南) beside the zone label.
  const zoneMode = hallTier(s) === 'zones'
  const zoneBadges = useMemo(() => {
    if (!zoneMode) return []
    const out = new Map<string, Badge>()
    for (const b of clusters) {
      const h = model.halls.get(b.halls[0] ?? '')
      const z = h ? zoneOf(h) : null
      const zl = geometry.zoneLabels.find((l) => l.floor === floor && l.zone === z)
      if (!z || !zl) continue
      const cur = out.get(z)
      if (!cur) out.set(z, { ...b, key: `zone-${z}`, at: zl.at, label: zl.text, name: zl.text, halls: [...b.halls], approx: false, zoom: true })
      else out.set(z, { ...cur, halls: [...cur.halls, ...b.halls], todo: cur.todo + b.todo, total: cur.total + b.total, must: cur.must || b.must })
    }
    return [...out.values()]
  }, [zoneMode, clusters, model, geometry, floor])
  const shownBadges = zoneMode ? zoneBadges : compact ? clusters : badges
  const markersDraw = useMemo(() => (P.flat ? shownMarkers : shownMarkers.map((m) => ({ ...m, xy: P.pt(m.xy) }))), [shownMarkers, P])
  const badgesDraw = useMemo(() => (P.flat ? shownBadges : shownBadges.map((b) => ({ ...b, at: P.pt(b.at) }))), [shownBadges, P])
  const floorBlocksDraw = useMemo(() => (P.flat ? floorBlocks : floorBlocks.map((l) => ({ ...l, at: P.pt(l.at) }))), [floorBlocks, P])

  // Block letters, at most one per wall side: drop a letter within 40 px of the same block's.
  const shownBlocks = useMemo(
    () => (s > Z.blocks ? [] : dedupeNear(floorBlocksDraw.map((l) => ({ ...l, group: l.key.replace(/-\d+$/, '') })), s, 40)),
    [floorBlocksDraw, s],
  )
  useEffect(() => {
    markersRef.current = shownMarkers
    badgesRef.current = shownBadges
    kRef.current = pz.view?.k ?? 1
    cRef.current = tiltCos(pz.view)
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
  // The station walk's banner is a card too (when no marker's card is open).
  const walkbarRef = useRef<HTMLDivElement>(null)
  const [walkbarH, setWalkbarH] = useState(0)
  const walkbarShown = !peekOpen && !!inWalk && !!access
  useElementHeight(walkbarRef, walkbarShown && inWalk, setWalkbarH)
  const cardOpen = peekOpen || walkbarShown
  const cardH = peekOpen ? peekH : walkbarShown ? walkbarH : 0
  const toastShown = !!toast && active
  // With a card open a toast sits above the card (has-peek), and the stack above both.
  const liftH = cardH + (toastShown ? toastH + (cardOpen ? 8 : 0) : 0)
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
      const [sx, sy] = worldToScreen(v, sz, xy)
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
      const pts = halls.flatMap((id): XY[] => {
        const h = model.halls.get(id)
        if (h?.polygon) return h.polygon
        const a = h?.anchor
        return a ? [[a[0] - 60, a[1] - 60], [a[0] + 60, a[1] + 60]] : []
      })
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
    } else if (f.spot) {
      const sp = state.friends.find((x) => x.n === f.spot)
      if (!sp) return
      if (sp.f !== floorRef.current) setSettings({ floor: sp.f })
      flyTo([sp.x, sp.y], { span: 140 })
    }
  }, [active, state.focus, state.friends, resolved, model, setSettings, fitHall, flyTo])
  const showSpot = useCallback(
    (sp: Spot) => {
      setFriendsOpen(false)
      setSelected(null)
      if (sp.f !== floorRef.current) setSettings({ floor: sp.f })
      flyTo([sp.x, sp.y], { span: 140 })
    },
    [setSettings, flyTo],
  )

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
  /** Mark yourself here; `share` goes straight on to the share screen (Friends). */
  const confirmPress = (share = false) => {
    if (!press) return
    const ts = Date.now()
    setManualPos({ xy: press.xy, floor: press.floor, hall: pressHall?.id ?? null, label: pressLabel, ts })
    setNow(ts)
    setPress(null)
    if (share) setFriendsOpen(true)
    else showToast({ text: `You're at ${pressLabel}`, action: { label: 'Share', run: () => setFriendsOpen(true) } })
  }
  const closePress = useCallback(() => setPress(null), [])
  const closeBadge = useCallback(() => setBadgeSheet(null), [])
  const closeStation = useCallback(() => setStationOpen(false), [])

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
  const onGot = useCallback(
    (t: TargetItem) => {
      setStatusWithUndo(t, 'got')
      arriveAt(t.id) // you're standing there now
      // Walking the route: straight on to the next stop's card.
      const order = routeRef.current?.order
      if (order) {
        const i = order.indexOf(t.id)
        const next = i >= 0 ? order[i + 1] : order.find((id) => id !== t.id)
        if (next) {
          navigate('map', { targetId: next })
          if (resolved.get(next)?.precision === 'hall') openTarget(next)
        }
      }
    },
    [setStatusWithUndo, arriveAt, navigate, resolved, openTarget],
  )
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
    // Zoomed into a part with no halls on that floor (East has no 4F): the floor would
    // look empty, so bring its halls into view.
    const b = floorHallBounds.get(f)
    const v = viewRef.current
    const sz = sizeRef.current
    if (!b || !v || !sz.w) return
    const hw = sz.w / v.k / 2
    const hh = sz.h / (v.k * tiltCos(v)) / 2
    const onScreen = b.halls.some((h) => h.maxX > v.cx - hw && h.minX < v.cx + hw && h.maxY > v.cy - hh && h.minY < v.cy + hh)
    if (!onScreen) fitBounds(b.all, { padding: 32 })
  }
  useEffect(() => {
    changeFloorRef.current = changeFloor
  })
  // This floor has items, but none of them are in My list: say so instead of a blank floor.
  const floorEmptyInMine = listView === 'mine' && !markers.length && !badges.length && allOnFloor[floor] > 0

  // Callout above the selected marker, in screen px (HTML, so text measures itself).
  const callout = (() => {
    if (!selMarker || !pz.view || !pz.size.w) return null
    const [x, y] = worldToScreen(pz.view, pz.size, selMarker.xy)
    // Keep the box on screen: shift it (dx) by its estimated width (an overestimate is
    // safe), while the arrow stays on the marker as long as it is still on the box.
    const bw = Math.min(220, Math.max(measure(selMarker.name) * (14 / 13) * 1.08, measure(selMarker.code) * (12 / 13)) + 24)
    const left = Math.min(Math.max(x - bw / 2, 8), pz.size.w - 8 - bw)
    const room = bw / 2 - 14
    const dx = Math.min(Math.max(left - (x - bw / 2), -room), room)
    return { x: r1(x), y: r1(y), dx: r1(dx) }
  })()

  // Zone chip: once hall names give way to block letters, say what the middle of
  // the visible map (between the top bar and the card) is over.
  const where = (() => {
    if (!pz.view || s > Z.blocks || !pz.size.h) return null
    const mid = screenToWorld(pz.view, pz.size, [pz.size.w / 2, (TOP_BAR_PX + pz.size.h - liftH) / 2])
    return whereAt(model, mid, floor, nearFn)
  })()
  const onWhere = () => {
    if (!where) return
    if (where.fit) fitBounds(boundsOf(where.fit), { padding: 56 })
    else fitAll()
  }

  // Screen furniture as boxes in the labels' world / s px space (pan-dependent, so
  // quantised to 4 px): the side edges, the top bar, the zone chip and the control stack.
  const v = pz.view
  const q4 = (n: number) => Math.round(n / 4) * 4
  const pxX = (sx: number) => (v ? q4((v.cx + (sx - pz.size.w / 2) / v.k) / s) : 0)
  // Label space is plane space / s, whose y is the world's times cos(tilt).
  const pxY = (sy: number) => (v ? q4((v.cy * tiltCos(v) + (sy - pz.size.h / 2) / v.k) / s) : 0)
  const stackLift = liftH ? liftH + 12 : 0 // .lifted translates the stack by peek-h + gutter
  // Short screens with a card open: the full stack would ride up under the top bar, so it
  // drops its secondary buttons (station, friends, help) until the card closes.
  const STACK_FULL_H = (FLOORS.length + 6) * 44 + 1
  const stackCompact = liftH > 0 && pz.size.h - 12 - stackLift - STACK_FULL_H < TOP_BAR_PX + 24 // room for the floor badge above it
  const edgeL = pxX(8)
  const edgeR = pxX(pz.size.w - 8)
  const pillL = pxX(0) // pills only need to stay on screen
  const pillR = pxX(pz.size.w)
  const stackX = pxX(pz.size.w - 60)
  const stackY0 = pxY(pz.size.h - 12 - stackLift - stackH - 6)
  const stackY1 = pxY(pz.size.h - 12 - stackLift + 6)
  const topY = pxY(TOP_BAR_PX)
  // The chip (and the attribution under it): 66-98 px from the top, about as wide as its text.
  const chipW = where ? Math.min(pz.size.w - 24, Math.max(190, 52 + (measure(where.title) * 1.1 + measure(where.detail)) * (14 / 13))) : 0
  const chipX1 = where ? pxX(12 + chipW + 6) : 0
  const chipY1 = where ? pxY(TOP_BAR_PX + 10 + 32 + 6) : 0
  const hasView = !!v
  const screenBoxes = useMemo<{ edges: Box[]; pillEdges: Box[]; stack: Box; top: Box[] } | null>(
    () =>
      hasView
        ? {
            edges: edgeBoxes(edgeL, edgeR),
            pillEdges: edgeBoxes(pillL, pillR),
            stack: { x0: stackX, y0: stackY0, x1: edgeR + 1e6, y1: stackY1 },
            top: [
              { x0: -1e7, y0: -1e7, x1: 1e7, y1: topY },
              ...(chipX1 ? [{ x0: -1e7, y0: topY - 1, x1: chipX1, y1: chipY1 }] : []),
            ],
          }
        : null,
    [hasView, edgeL, edgeR, pillL, pillR, stackX, stackY0, stackY1, topY, chipX1, chipY1],
  )

  // Name labels keep to the screen (N6): a label takes the on-screen side or is skipped.
  const showNames = s <= Z.names

  // Hall count pills: beside their hall name, moved to another side when that collides
  // (E3 and the approximate E8 at whole-venue zoom) or would leave the screen. A pilled
  // hall drops its use caption (the hall tint still says Corporate / Cosplay).
  const pilled = useMemo(() => new Set(badgesDraw.map((b) => anchorKey(b.at))), [badgesDraw])
  const pillItems = useMemo(() => badgesDraw.map((b) => ({ key: b.key, at: b.at, name: b.name, approx: b.approx, w: pillW(b) })), [badgesDraw])
  // Marker names also keep clear of the hall stamps (mid zoom) and the zone chip.
  const nameReserved = useMemo<Box[]>(
    () =>
      showNames && screenBoxes
        ? [...screenBoxes.edges, screenBoxes.stack, ...screenBoxes.top.slice(1), ...hallLabelBoxes(geoDraw, floor, s, pilled)]
        : [],
    [showNames, screenBoxes, geoDraw, floor, s, pilled],
  )
  // Station names come first (they're what you look for zoomed out); pills step around them.
  const stationPlaced = useMemo(
    () =>
      ctxDraw && screenBoxes
        ? placeStations(ctxDraw, s, [...hallLabelBoxes(geoDraw, floor, s, pilled), ...screenBoxes.edges, screenBoxes.stack, ...screenBoxes.top], s <= Z.entrances)
        : null,
    [ctxDraw, s, geoDraw, floor, pilled, screenBoxes],
  )
  const placedJson = JSON.stringify([
    ...placePills(
      pillItems,
      s,
      HALL_PX[hallTier(s)],
      [...hallLabelBoxes(geoDraw, floor, s, pilled), ...(stationPlaced?.boxes ?? [])],
      screenBoxes ? [...screenBoxes.pillEdges, screenBoxes.stack, ...screenBoxes.top] : [],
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

  // Surroundings labels (stations, landmarks): constant size, clear of hall names and pills.
  const ctxPlaced = useMemo(() => {
    if (!ctxDraw || !screenBoxes || !stationPlaced) return null
    const taken = [...hallLabelBoxes(geoDraw, floor, s, pilled), ...pillBoxes, ...stationPlaced.boxes, ...screenBoxes.edges, screenBoxes.stack, ...screenBoxes.top]
    const labels = placeLandmarks(ctxDraw, s, taken)
    return { stations: stationPlaced.stations, labels, boxes: [] }
  }, [ctxDraw, s, geoDraw, floor, pilled, pillBoxes, stationPlaced, screenBoxes])
  /** The tilted map's "4F" tags keep off hall stamps and pills. */
  const tagAvoid = useMemo(
    () => (tilted ? [...hallLabelBoxes(geoDraw, floor, s, pilled), ...pillBoxes] : []),
    [tilted, geoDraw, floor, s, pilled, pillBoxes],
  )

  const slot = selTarget ? nextSlot(selTarget, clockForDay(event.days.find((d) => d.day === selTarget.day)?.date, new Date(now))) : null
  const selResolved = selTarget ? resolved.get(selTarget.id) : undefined

  return (
    <div
      className={`mapview${liftH ? ' lifted' : ''}${cardOpen ? ' has-peek' : ''}`}
      style={{ '--peek-h': `${liftH}px`, '--card-h': `${cardH}px` } as CSSProperties}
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
          <clipPath id={AV_CLIP_ID} clipPathUnits="objectBoundingBox">
            <circle cx={0.5} cy={0.5} r={0.5} />
          </clipPath>
        </defs>
        {/* Painter's order: the ground (1F) plane, 1F walls, then 4F floating above.
            One stable group whether tilted or flat: toggling tilt must not remount the
            paths under a finger (iOS then sends that touch's pointerup to a detached
            node and the gesture loses it). Decorative layers take no touches at all
            (.mv-deco): taps only look for data-* elements, so the svg itself is the target. */}
        <g className={`mv-deco${tilted ? ` mv-lo${floor === 1 ? '' : ' off'}` : ''}`} transform={tilted ? P.matrix(1) : undefined}>
          {ctxGeo && <ContextLayer geo={ctxGeo} s={s} />}
          <BaseLayer geo={geometry} floor={tilted ? 1 : floor} />
          <IslandLayer islands={islands} floor={tilted ? 1 : floor} />
        </g>
        {tilted ? (
          <g className="mv-deco">
            {/* The 3D model stands on the street, behind the halls' trays and plates (it's north of them).
                Zoomed out to the whole venue the halls close into buildings too: the model of Big Sight. */}
            {modelSets && <ModelLayer items={zoneMode ? modelSets.shells : modelSets.open} P={P} floor4M={floor4M} off={floor !== 1 && !zoneMode} walkWays={walkWays} stairs={!zoneMode && s <= Z.stairs} />}
            {!(zoneMode && modelSets) && (
              <>
                <LowerWalls stack={stack} P={P} off={floor !== 1} />
                <UpperFloor stack={stack} geo={geometry} islands={islands} P={P} off={floor !== 4} />
              </>
            )}
          </g>
        ) : (
          <g className="mv-deco">
            <GhostLayer geo={geometry} floor={floor} s={s} />
          </g>
        )}
        {showFix && geo.fix && (
          <circle
            className="mv-gps-acc"
            cx={r1(geo.fix.xy[0])}
            cy={r1(geo.fix.xy[1])}
            r={Math.max(1, geo.fix.accuracy)}
            transform={P.matrix(floor)}
          />
        )}
        <LabelLayer geo={geoDraw} floor={floor} s={s} pilled={pilled} pillBoxes={pillBoxes} />
        {ctxDraw && ctxPlaced && <ContextLabelLayer geo={ctxDraw} placed={ctxPlaced} s={s} showEntrances={s <= Z.entrances} walkable={walkable} />}
        <BlockLabelLayer labels={shownBlocks} s={s} />
        {tilted && !compact && <OffFloorDots dots={offDraw} s={s} />}
        {tilted && routeDraw.off.length > 0 && <RouteLine segments={routeDraw.off} s={s} faint />}
        {routeDraw.on.length > 0 && <RouteLine segments={routeDraw.on} s={s} />}
        {walkDraw && <WalkLine pts={walkDraw.pts} legs={walkDraw.legs} chips={walkDraw.chips} s={s} />}
        {/* Zoomed far out the zone stamps say enough; the tags would sit on them. */}
        {tilted && !zoneMode && <FloorTags stack={stack} P={P} current={floor} avoid={tagAvoid} />}
        <TargetLayer markers={markersDraw} badges={badgesDraw} pillAt={pillAt} s={s} selected={selected} onMarker={onMarker} onBadge={onBadge} />
        {showNames && <NameLayer markers={markersDraw} s={s} selected={selected} blocks={shownBlocks} reserved={nameReserved} />}
        {state.friends.map((f) => (
          <FriendPin
            key={f.n}
            id={f.n}
            xy={P.pt([f.x, f.y], f.f)}
            s={s}
            initial={initialOf(f.n)}
            faint={f.f !== floor}
            label={`${f.n}${f.f !== floor ? ` ${f.f}F` : ''}${f.n === MEETUP ? '' : ` · ${agoShort(f.t, now)}`}`}
          />
        ))}
        {manual && (
          <MePin xy={P.pt(manual.xy, manual.floor)} s={s} faint={manual.floor !== floor} label={manual.floor !== floor ? `${manual.floor}F` : undefined} />
        )}
        {press && <MePin xy={P.pt(press.xy, press.floor)} s={s} faint />}
        {/* GPS gives no floor (D9): the dot sits on the floor being viewed. */}
        {showFix && geo.fix && <GpsDot xy={P.pt(geo.fix.xy)} s={s} stale={geo.status !== 'watching'} />}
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

      <div className={`mv-stack${stackCompact ? ' compact' : ''}`} ref={stackRef}>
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
          className={`mv-ctl mv-tilt${tilted ? ' on' : ''}`}
          onClick={() => {
            setTilt(tilted ? 0 : TILT_3D)
            // The gesture isn't discoverable: say it once, the first time 3D is used.
            if (!tilted && !storageGet(TILT_HINT_KEY)) {
              storageSet(TILT_HINT_KEY, '1')
              showToast({ text: 'Tip: drag up or down with two fingers to tilt the map.' })
            }
          }}
          aria-label={tilted ? 'Showing 3D. Switch to the flat map (2D)' : 'Showing 2D. Switch to 3D: 4F stacked above 1F'}
        >
          {/* Shows the mode you're in (owner's call): flat map "2D", tilted "3D". */}
          {tilted ? '3D' : '2D'}
        </button>
        <button
          type="button"
          className={`mv-ctl mv-sec mv-station${inWalk ? ' on' : ''}`}
          onClick={() => setStationOpen(true)}
          disabled={!access}
          aria-label="From the station: the walk to the halls"
          aria-haspopup="dialog"
        >
          <IconTrain />
        </button>
        <button
          type="button"
          className={`mv-ctl mv-locate gps-${geo.enabled ? geo.status : 'off'}`}
          onClick={toggleGps}
          aria-pressed={geo.enabled}
          aria-label={geo.enabled ? 'Stop location' : 'Show my location'}
        >
          <IconArrow filled={geo.enabled && geo.status === 'watching'} />
        </button>
        <button type="button" className="mv-ctl mv-sec" onClick={() => setFriendsOpen(true)} aria-label="Friends: share your spot, see theirs" aria-haspopup="dialog">
          <IconPeople />
        </button>
        <button type="button" className="mv-ctl" onClick={fitAll} aria-label="Show the whole venue">
          <IconFit />
        </button>
        <HelpButton topic="map" className="mv-ctl mv-sec mv-help" />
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

      {!peekOpen && inWalk && access && (
        <div className="mv-walkbar" ref={walkbarRef} role="status">
          <button type="button" className="mv-walkbar-main" onClick={() => inRoute && fitWalk(inRoute)} aria-label={`${walkTitle}. ${inRoute ? `${walkMinutes(inRoute)}, ${walkEffort(inRoute)}${inRoute.flights.map((f) => `; ${flightWords(f)}`).join('')}. Show the whole walk` : 'No walk found'}`}>
            <span className="mv-walkbar-ico" aria-hidden="true">
              <IconTrain />
            </span>
            <span className="mv-walkbar-text">
              <span className="mv-walkbar-cap">From {walkFrom}</span>
              <span className="mv-walkbar-title">{walkTo}</span>
              <span className="mv-walkbar-sub">
                {inRoute ? (
                  <>
                    <b>{walkMinutes(inRoute)}</b>
                    {inRoute.flights.length ? <WalkChips flights={inRoute.flights} /> : ' · no stairs'}
                    {inWalk.stepFree && inRoute.stairs === 0 && inRoute.flights.length > 0 && ' · no stairs'}
                  </>
                ) : (
                  'No walk found in the map data'
                )}
              </span>
            </span>
          </button>
          {inAlt && (
            <button
              type="button"
              className="mv-walkbar-alt"
              aria-pressed={inWalk.stepFree}
              onClick={() => {
                const next = !inWalk.stepFree
                setInWalk({ ...inWalk, stepFree: next })
                const r = next ? inAlt : inFast
                if (r) fitWalk(r)
              }}
              aria-label={inWalk.stepFree ? 'No stairs: on. Show the fastest walk instead' : `No stairs: ${walkMinutes(inAlt)}, ${walkEffort(inAlt)}`}
            >
              <IconStairs />
              No stairs
            </button>
          )}
          <button type="button" className="mv-walkbar-x" onClick={() => setInWalk(null)} aria-label="Close the walk">
            <IconClose />
          </button>
          {inRoute && <WalkStrip route={inRoute} deckM={access.deckM} from={walkFrom} to={`${walkTo} entrance`} />}
        </div>
      )}

      {!peekOpen && !inWalk && nextTarget && nextId && (
        <button
          type="button"
          className="mv-next"
          onClick={() => {
            navigate('map', { targetId: nextId })
            // No exact spot (hall only): there's no dot to select, so open its details.
            if (resolved.get(nextId)?.precision === 'hall') openTarget(nextId)
          }}
          aria-label={`Next stop: ${nextTarget.name}, ${resolved.get(nextId)?.display ?? ''}. Show it`}
        >
          <span className="mv-next-n" aria-hidden="true">
            {progress.n}
            <span className="mv-next-of">/{progress.of}</span>
          </span>
          <span className="mv-next-main">
            <span className="mv-next-cap">
              Next stop
              {(() => {
                const r = resolved.get(nextId)
                const fl = floorOfHall(r?.hall ?? null)
                return fl !== floor ? ` · ${fl}F` : ''
              })()}
            </span>
            <span className="mv-next-name">
              {nextTarget.name} <span className="mv-next-code">{resolved.get(nextId)?.display}</span>
            </span>
          </span>
        </button>
      )}

      {/* Under the top bar, out of the thumb zone: the empty-state banner, then the
          required OSM attribution (12 px link, 44 px tall hit area). */}
      <div className="mv-under-top">
        {where && (
          <button
            type="button"
            className={`mv-where${where.zone ? ` zone-${where.zone}` : ''}`}
            onClick={onWhere}
            aria-label={`Map centre: ${where.title}, ${where.detail}. ${where.fit ? 'Fit to it' : 'Show the whole venue'}`}
          >
            {where.stamp ? (
              <span className={`hall-stamp zone-${where.zone ?? 'none'}`}>{where.title}</span>
            ) : (
              <>
                <span className="mv-where-dot" aria-hidden="true" />
                <span className="mv-where-title">{where.title}</span>
              </>
            )}
            <span className="mv-where-detail">{where.detail}</span>
          </button>
        )}
        {(nothingShown || floorEmptyInMine) && !peekOpen && (
          <div className="mv-empty" role="status">
            <span className="mv-empty-text">
              {nothingShown
                ? listView === 'mine'
                  ? 'Nothing picked for this day yet'
                  : 'Nothing with a known place'
                : `Nothing from My list on\u00a0${floor}F`}
            </span>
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
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => confirmPress()}>
              I'm here
            </button>
            <button type="button" className="btn btn-primary mv-press-share" style={{ flex: 1 }} onClick={() => confirmPress(true)}>
              <IconShare width={18} height={18} />
              Mark & share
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
        <p className="mv-press-note">For 10 minutes this is used over GPS, as the start of your route, and for sharing with friends. On the other floor? Switch floors first.</p>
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

      <Sheet open={stationOpen} onClose={closeStation} title="From the station">
        {access && (
          <>
            <div className="seg mv-st-seg" role="group" aria-label="Which station">
              {access.starts.map((st) => (
                <button key={st.id} type="button" aria-pressed={stationFrom === st.id} onClick={() => setStationFrom(st.id)}>
                  {st.name.ja}
                </button>
              ))}
            </div>
            <ul className="mv-rows mv-st-rows">
              {[...stationRows]
                .sort((a, b) => Number(b.goal.id === likelyGoal) - Number(a.goal.id === likelyGoal))
                .map(({ goal, fast, alt }) => (
                  <li key={goal.id}>
                    <button type="button" className="mv-row-btn" disabled={!fast} onClick={() => showWalk(stationFrom, goal.id)}>
                      <span className={`hall-stamp zone-${goal.id}`} aria-hidden="true">
                        {goal.name.ja.slice(0, 1)}
                      </span>
                      <span className="mv-row-main">
                        <span className="mv-row-name">
                          {goal.name.en}
                          {goal.id === likelyGoal && <span className="mv-st-mine">Most of your list</span>}
                        </span>
                        <span className="mv-row-code">
                          {fast ? (
                            <>
                              {walkMinutes(fast)} · {walkEffort(fast)}
                              {alt && ` · no stairs ${walkMinutes(alt)}`}
                            </>
                          ) : (
                            'No walk in the map data'
                          )}
                        </span>
                      </span>
                      <IconChevron className="mv-row-chev" />
                    </button>
                  </li>
                ))}
            </ul>
            <p className="mv-sheet-note">Walking at a crowd's pace (about 1 m/s), from the station exit to the first door of the building. Paths, decks and stairs from OpenStreetMap; some heights are inferred.</p>
          </>
        )}
      </Sheet>

      <FriendsSheet
        open={friendsOpen}
        onClose={() => setFriendsOpen(false)}
        onShow={showSpot}
        onToast={(text) => showToast({ text })}
        now={now}
      />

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
