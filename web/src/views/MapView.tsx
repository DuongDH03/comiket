// Map tab: the venue as SVG in local metres (x east, y south, north up), with a
// 1F/4F switcher, target markers and hall badges, GPS (D7) and a manual "I'm
// here" pin. GPS never picks the floor (D9). Pan/zoom rewrites the viewBox.
import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { boundsOf, pointInPolygon, uvToXY } from '../data/geo'
import type { Resolved } from '../data/resolve'
import type { LayoutFile, Priority, TargetItem, XY } from '../data/schemas'
import { labelPoint, type Floor, type HallInfo, type VenueModel } from '../data/venueModel'
import { useGeolocation, type GeoFix } from '../hooks/useGeolocation'
import { usePanZoom, viewBoxOf, type PointInfo } from '../hooks/usePanZoom'
import { useApp, type Focus, type ManualPos } from '../store/store'
import { hallName, isDone, PRIORITY_LABEL, STATUS_LABEL } from '../ui/format'
import { IconLocate } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import './MapView.css'

const FLOORS: Floor[] = [4, 1] // top to bottom, like a lift panel
const MANUAL_FRESH_MS = 10 * 60 * 1000
const NEAR_ACCURACY_M = 60
const HATCH_ID = 'mapview-hatch'
const PRI_CLASS: Record<Priority, string> = { 1: 'must', 2: 'want', 3: 'maybe' }
const USE_LABEL: Partial<Record<string, string>> = { corporate: 'Corporate', cosplay: 'Cosplay', closed: 'Closed' }

// ---------------------------------------------------------------- geometry

type Shape = { id: string; d: string }
type HallShape = Shape & { floor: Floor; cls: string; closed: boolean }
type AreaShape = Shape & { floor: Floor; label: string; at: XY }
type HallLabel = { key: string; at: XY; floor: Floor; text: string; sub: string | null }
type Station = { id: string; at: XY; label: string }
type Geometry = {
  buildings: Shape[]
  corridors: Shape[]
  areas: AreaShape[]
  halls: HallShape[]
  labels: HallLabel[]
  stations: Station[]
}

const r1 = (n: number) => Math.round(n * 10) / 10
const pathOf = (poly: readonly XY[]) => `M${poly.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`
const floorOfLevel = (level: number | null | undefined): Floor => (level === 4 ? 4 : 1)

function hallClass(h: HallInfo): { cls: string; closed: boolean } {
  if (!h.use.length) return { cls: 'hall-unused', closed: false }
  if (h.use.includes('closed')) return { cls: 'hall-closed', closed: true }
  return { cls: `hall-${h.use[0]}`, closed: false }
}

/** One label per anchor: approx halls sharing a fallback anchor (S1+S2) merge into "~南1–2". */
function hallLabels(model: VenueModel): HallLabel[] {
  const groups = new Map<string, HallInfo[]>()
  for (const h of model.halls.values()) {
    if (!h.anchor) continue
    const key = `${h.floor}:${h.anchor[0]},${h.anchor[1]}`
    groups.set(key, [...(groups.get(key) ?? []), h])
  }
  const out: HallLabel[] = []
  for (const [key, hs] of groups) {
    hs.sort((a, b) => a.id.localeCompare(b.id))
    const first = hs[0]!
    const last = hs[hs.length - 1]!
    const name = hs.length > 1 ? `${hallName(first.id)}–${last.id.slice(1)}` : hallName(first.id)
    const uses = [...new Set(hs.flatMap((h) => h.use))]
    const sub = uses.length === 1 ? (USE_LABEL[uses[0]!] ?? null) : null
    out.push({ key, at: first.anchor!, floor: first.floor, text: first.approx ? `~${name}` : name, sub })
  }
  return out
}

function buildGeometry(model: VenueModel): Geometry {
  const g: Geometry = { buildings: [], corridors: [], areas: [], halls: [], labels: hallLabels(model), stations: [] }
  for (const f of model.features) {
    if (f.kind === 'station' && f.point) g.stations.push({ id: f.id, at: f.point, label: f.name.ja })
    if (!f.polygon) continue
    const d = pathOf(f.polygon)
    if (f.kind === 'building') g.buildings.push({ id: f.id, d })
    else if (f.kind === 'corridor') g.corridors.push({ id: f.id, d })
    else if (f.kind === 'area')
      g.areas.push({ id: f.id, d, floor: floorOfLevel(f.level), label: f.name.ja, at: labelPoint(f.polygon, f.centroid) })
  }
  for (const h of model.halls.values()) {
    if (!h.polygon) continue // approx halls (E8, S1-S4): label only, no invented shape
    g.halls.push({ id: h.id, d: pathOf(h.polygon), floor: h.floor, ...hallClass(h) })
  }
  return g
}

// ---------------------------------------------------------------- layers

/** Static shapes. Re-renders only on floor change, never on pan/zoom. */
const BaseLayer = memo(function BaseLayer({ geo, floor }: { geo: Geometry; floor: Floor }) {
  return (
    <g>
      {geo.buildings.map((b) => (
        <path key={b.id} d={b.d} className="mv-building" />
      ))}
      {geo.corridors.map((c) => (
        <path key={c.id} d={c.d} className="mv-corridor" />
      ))}
      {geo.areas
        .filter((a) => a.floor === floor)
        .map((a) => (
          <path key={a.id} d={a.d} className="mv-area" />
        ))}
      {geo.halls
        .filter((h) => h.floor === floor)
        .map((h) => (
          <g key={h.id}>
            <path d={h.d} className={`mv-hall ${h.cls}`} />
            {h.closed && <path d={h.d} className="mv-hatch" fill={`url(#${HATCH_ID})`} />}
          </g>
        ))}
    </g>
  )
})

/**
 * Halls and areas on the other floor: faint dashed outlines, no labels. Dashes are
 * sized from 1/k in user units (non-scaling-stroke dashes differ between engines),
 * so this small layer re-renders on zoom steps.
 */
const GhostLayer = memo(function GhostLayer({ geo, floor, s }: { geo: Geometry; floor: Floor; s: number }) {
  const dash = `${(5 * s).toFixed(2)} ${(4 * s).toFixed(2)}`
  const sw = 1.25 * s
  return (
    <g className="mv-ghosts" aria-hidden="true">
      {[...geo.areas, ...geo.halls]
        .filter((x) => x.floor !== floor)
        .map((x) => (
          <path key={x.id} d={x.d} className="mv-ghost" strokeWidth={sw} strokeDasharray={dash} />
        ))}
    </g>
  )
})

/** Constant screen size: draw in px inside translate(world) scale(1/k). */
const at = (p: XY, s: number) => `translate(${r1(p[0])} ${r1(p[1])}) scale(${s})`

const LabelLayer = memo(function LabelLayer({ geo, floor, s }: { geo: Geometry; floor: Floor; s: number }) {
  return (
    <g className="mv-labels" aria-hidden="true">
      {geo.areas
        .filter((a) => a.floor === floor)
        .map((a) => (
          <g key={a.id} transform={at(a.at, s)}>
            <text className="mv-lbl-sub" textAnchor="middle" dy="0.35em">
              {a.label}
            </text>
          </g>
        ))}
      {geo.labels
        .filter((l) => l.floor === floor)
        .map((l) => (
          <g key={l.key} transform={at(l.at, s)}>
            <text className="mv-lbl" textAnchor="middle" dy="0.35em">
              {l.text}
            </text>
            {l.sub && (
              <text className="mv-lbl-sub" textAnchor="middle" y={15} dy="0.35em">
                {l.sub}
              </text>
            )}
          </g>
        ))}
      {geo.stations.map((st) => (
        <g key={st.id} transform={at(st.at, s)}>
          <rect className="mv-station" x={-6} y={-6} width={12} height={12} rx={3} />
          <text className="mv-lbl-sub" x={10} dy="0.35em">
            {st.label}
          </text>
        </g>
      ))}
    </g>
  )
})

// ---------------------------------------------------------------- layout (islands)

type IslandGeo = { key: string; floor: Floor; d: string; label: string; at: XY }

/** Each run of spaces -> a thick world-width line (an island column); block letter at the block centre. */
function buildIslands(layout: LayoutFile | null, model: VenueModel): IslandGeo[] {
  if (!layout) return []
  const out: IslandGeo[] = []
  for (const b of layout.blocks) {
    const frame = model.frameOf(b.hall, layout)
    const hall = model.halls.get(b.hall)
    if (!frame || !hall) continue
    let d = ''
    let cx = 0
    let cy = 0
    const mids: XY[] = []
    for (const r of b.runs) {
      const A = uvToXY(frame, r.a[0], r.a[1])
      const B = uvToXY(frame, r.b[0], r.b[1])
      // extend half a cell beyond the first/last cell centre
      const n = Math.abs(r.to - r.from)
      const ex = n > 0 ? (B[0] - A[0]) / n / 2 : 0
      const ey = n > 0 ? (B[1] - A[1]) / n / 2 : 0
      d += `M${r1(A[0] - ex)} ${r1(A[1] - ey)}L${r1(B[0] + ex)} ${r1(B[1] + ey)}`
      cx += (A[0] + B[0]) / 2
      cy += (A[1] + B[1]) / 2
      mids.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2])
    }
    const centre: XY = [cx / b.runs.length, cy / b.runs.length]
    const near = mids.some((m) => Math.hypot(m[0] - centre[0], m[1] - centre[1]) < 15)
    if (near) {
      out.push({ key: `${b.hall}-${b.block}`, floor: hall.floor, d, label: b.block, at: centre })
    } else {
      // Wall block (ア/A) runs around the perimeter: its centre is mid-hall, so
      // draw the shape once and label each wall group instead.
      out.push({ key: `${b.hall}-${b.block}`, floor: hall.floor, d, label: '', at: centre })
      mids.forEach((m, i) => out.push({ key: `${b.hall}-${b.block}-${i}`, floor: hall.floor, d: '', label: b.block, at: m }))
    }
  }
  return out
}

/** Islands are world-sized (≈2 m wide), so they only re-render on floor/layout change. */
const IslandLayer = memo(function IslandLayer({ islands, floor }: { islands: IslandGeo[]; floor: Floor }) {
  return (
    <g className="mv-islands" aria-hidden="true">
      {islands
        .filter((i) => i.floor === floor && i.d)
        .map((i) => (
          <path key={i.key} d={i.d} className="mv-island" />
        ))}
    </g>
  )
})

/** Block letters, constant screen size; only when zoomed in enough to read them. */
const IslandLabelLayer = memo(function IslandLabelLayer({ islands, floor, s }: { islands: IslandGeo[]; floor: Floor; s: number }) {
  if (s > 0.6) return null // < ~1.7 px per metre: too crowded
  return (
    <g className="mv-island-labels" aria-hidden="true">
      {islands
        .filter((i) => i.floor === floor && i.label)
        .map((i) => (
          <g key={i.key} transform={at(i.at, s)}>
            <text className="mv-blk" textAnchor="middle" dy="0.35em">
              {i.label}
            </text>
          </g>
        ))}
    </g>
  )
})

type Marker = { id: string; xy: XY; pri: Priority; done: boolean; approx: boolean; name: string }
type Badge = { key: string; at: XY; label: string; halls: string[]; todo: number; total: number; approx: boolean }

const activate = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    fn()
  }
}

/** Markers and badges. Taps are routed by data-* attributes through usePanZoom's onTap. */
const TargetLayer = memo(function TargetLayer(props: {
  markers: Marker[]
  badges: Badge[]
  s: number
  highlight: string | null
  onMarker: (id: string) => void
  onBadge: (key: string) => void
}) {
  const { markers, badges, s, highlight, onMarker, onBadge } = props
  return (
    <g>
      {markers.map((m) => (
        <g
          key={m.id}
          transform={at(m.xy, s)}
          className={`mv-mk mk-${PRI_CLASS[m.pri]}${m.done ? ' done' : ''}${m.approx ? ' approx' : ''}`}
          data-target={m.id}
          role="button"
          tabIndex={0}
          aria-label={`${m.name}, ${PRIORITY_LABEL[m.pri]}${m.done ? ', done' : ''}`}
          onKeyDown={activate(() => onMarker(m.id))}
        >
          <circle className="mv-hit" r={22} />
          {highlight === m.id && <circle className="mv-ring" r={15} />}
          <circle className="mv-dot" r={m.done ? 5 : 7.5} />
        </g>
      ))}
      {badges.map((b) => {
        const text = b.todo > 0 ? String(b.todo) : '✓'
        const w = Math.max(30, 14 + text.length * 9)
        return (
          <g
            key={b.key}
            transform={at(b.at, s)}
            className={`mv-badge${b.todo ? '' : ' done'}${b.approx ? ' approx' : ''}`}
            data-badge={b.key}
            role="button"
            tabIndex={0}
            aria-label={`${b.label}: ${b.todo} to do of ${b.total} (hall only)`}
            onKeyDown={activate(() => onBadge(b.key))}
          >
            <rect className="mv-hit" x={-26} y={-52} width={52} height={44} />
            <rect className="mv-badge-bg" x={-w / 2} y={-43} width={w} height={26} rx={13} />
            <text className="mv-badge-txt" textAnchor="middle" y={-30} dy="0.35em">
              {text}
            </text>
          </g>
        )
      })}
    </g>
  )
})

/** Teardrop pin with its tip at (0,0), in px. */
const PIN = 'M0 0C-3-7-10-11-10-19A10 10 0 1 1 10-19C10-11 3-7 0 0Z'

function MePin({ xy, s, faint, label }: { xy: XY; s: number; faint?: boolean; label?: string }) {
  return (
    <g transform={at(xy, s)} className={`mv-me${faint ? ' faint' : ''}`} aria-hidden="true">
      <path d={PIN} className="mv-me-pin" />
      <circle cy={-19} r={4} className="mv-me-eye" />
      {label && (
        <text className="mv-lbl-sub mv-me-txt" x={14} y={-19} dy="0.35em">
          {label}
        </text>
      )}
    </g>
  )
}

const IconFit = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
)

// ---------------------------------------------------------------- text helpers

function ago(ts: number, now: number): string {
  const m = Math.floor((now - ts) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  return `${h} h ago`
}

/** ["S1","S2"] -> "南1–2" */
function sheetHallName(halls: string[]): string {
  const last = halls.at(-1)
  return halls.length > 1 && last ? `${hallName(halls[0])}–${last.slice(1)}` : hallName(halls[0])
}

function gpsText(fix: GeoFix, model: VenueModel): string {
  const acc = `±${Math.round(fix.accuracy)} m`
  const near = fix.accuracy > NEAR_ACCURACY_M
  if (fix.halls.length) {
    const hs = fix.halls.map((id) => model.halls.get(id)).filter((h): h is HallInfo => !!h)
    const stacked = new Set(hs.map((h) => h.floor)).size > 1
    // Stacked halls: name both with floors; GPS can't tell which one (D9).
    const names = hs.map((h) => (stacked ? `${hallName(h.id)} (${h.floor}F)` : hallName(h.id))).join(' / ')
    return `${near ? 'Near' : 'Probably in'} ${names} · ${acc}`
  }
  if (fix.nearHall) return `Near ${hallName(fix.nearHall)} · ${acc}`
  return 'Not at the venue'
}

type Chip = { tone: 'me' | 'gps' | 'off' | 'bad'; text: string; hint?: string; go?: { xy: XY; floor?: Floor } }

const DENIED_HINT = 'iPhone: Settings › Privacy & Security › Location Services › Safari Websites → While Using. Android: Chrome › Site settings › Location.'

function makeChip(args: {
  manual: ManualPos | null
  now: number
  geo: ReturnType<typeof useGeolocation>
  model: VenueModel
}): Chip {
  const { manual, now, geo, model } = args
  if (manual && now - manual.ts < MANUAL_FRESH_MS)
    return { tone: 'me', text: `You: ${manual.label} (${ago(manual.ts, now)})`, go: { xy: manual.xy, floor: manual.floor } }
  if (!geo.enabled) return { tone: 'off', text: 'Location off', hint: 'Tap ◎ to find yourself, or long-press the map to mark where you are.' }
  switch (geo.status) {
    case 'denied':
      return { tone: 'bad', text: 'Location denied', hint: DENIED_HINT }
    case 'unavailable':
      return { tone: 'bad', text: 'No location on this device', hint: 'Long-press the map to mark where you are.' }
    case 'locating':
    case 'off':
      return { tone: 'gps', text: 'Locating…' }
    case 'error':
      if (!geo.fix) return { tone: 'off', text: 'No GPS fix yet', hint: 'Indoors GPS is weak. Long-press the map to mark where you are.' }
      break
    case 'watching':
      break
  }
  const fix = geo.fix
  if (!fix) return { tone: 'gps', text: 'Locating…' }
  const old = now - fix.ts > 2 * 60 * 1000 ? ` (${ago(fix.ts, now)})` : ''
  const atVenue = fix.halls.length > 0 || fix.nearHall != null
  return { tone: 'gps', text: gpsText(fix, model) + old, go: atVenue ? { xy: fix.xy } : undefined }
}

/** Ticks while the map is visible (for "5 min ago"). */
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

// ---------------------------------------------------------------- view

type HallItem = { t: TargetItem; r: Resolved }

export function MapView({ active }: { active: boolean }) {
  const { state, model, dayTargets, resolved, setSettings, navigate, openTarget, setManualPos } = useApp()
  const { floor, listView } = state.settings
  const manual = state.manualPos
  const geo = useGeolocation(active)
  const [now, setNow] = useNow(active, 30_000)

  const geometry = useMemo(() => buildGeometry(model), [model])
  const islands = useMemo(() => buildIslands(state.layout, model), [state.layout, model])
  const buildingsWithShapes = useMemo(
    () => model.features.filter((f) => f.kind === 'building' && f.polygon),
    [model],
  )

  // ---- which targets
  const { markers, hallItems, counts } = useMemo(() => {
    const markers: Marker[] = []
    const hallItems: HallItem[] = []
    const counts: Record<Floor, number> = { 1: 0, 4: 0 }
    for (const t of dayTargets) {
      if (listView === 'mine' && !t.picked) continue
      const r = resolved.get(t.id)
      if (!r?.xy || r.precision === 'none') continue
      const fl = (r.hall && model.halls.get(r.hall)?.floor) || 1
      if (!isDone(t)) counts[fl]++
      if (fl !== floor) continue
      if (r.precision === 'hall') hallItems.push({ t, r })
      else markers.push({ id: t.id, xy: r.xy, pri: t.priority, done: isDone(t), approx: r.precision === 'block', name: t.name })
    }
    // Paint order: done first, then maybe -> must, so the important ones sit on top.
    markers.sort((a, b) => Number(b.done) - Number(a.done) || b.pri - a.pri)
    return { markers, hallItems, counts }
  }, [dayTargets, resolved, listView, floor, model])

  const badges = useMemo(() => {
    const out: Badge[] = []
    for (const g of model.badgeGroups(floor)) {
      const items = hallItems.filter((x) => x.r.hall && g.halls.includes(x.r.hall))
      if (!items.length) continue
      const todo = items.filter((x) => !isDone(x.t)).length
      out.push({ key: g.key, at: g.at, label: g.label, halls: g.halls, todo, total: items.length, approx: g.approx })
    }
    return out
  }, [model, floor, hallItems])

  // ---- sheets
  const [badgeSheet, setBadgeSheet] = useState<{ key: string; label: string; halls: string[] } | null>(null)
  const [press, setPress] = useState<{ xy: XY; floor: Floor } | null>(null)

  const badgesRef = useRef(badges)
  const floorRef = useRef(floor)
  useEffect(() => {
    badgesRef.current = badges
    floorRef.current = floor
  })

  const onMarker = useCallback((id: string) => openTarget(id), [openTarget])
  const onBadge = useCallback((key: string) => {
    const b = badgesRef.current.find((x) => x.key === key)
    if (b) setBadgeSheet({ key: b.key, label: b.label, halls: b.halls })
  }, [])

  const onTap = useCallback(
    (p: PointInfo) => {
      const el = p.target?.closest('[data-target],[data-badge]')
      if (!el) return false
      const id = el.getAttribute('data-target')
      if (id) onMarker(id)
      const key = el.getAttribute('data-badge')
      if (key) onBadge(key)
      return true
    },
    [onMarker, onBadge],
  )
  const onLongPress = useCallback((p: PointInfo) => setPress({ xy: p.world, floor: floorRef.current }), [])

  const pz = usePanZoom({ bounds: model.bounds, padding: 20, minSpan: 25, onTap, onLongPress })
  const { flyTo, fitBounds, fitAll } = pz

  // Constant-size overlays: 1/k in metres per screen px, quantised (~3 % steps) so
  // the marker layer re-renders only when the zoom really changed, never on a pan.
  const s = pz.view ? 2 ** (-Math.round(Math.log2(pz.view.k) * 24) / 24) : 1
  const viewBox = pz.view
    ? viewBoxOf(pz.view, pz.size)
    : `${model.bounds.minX} ${model.bounds.minY} ${model.bounds.maxX - model.bounds.minX} ${model.bounds.maxY - model.bounds.minY}`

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
    const f = state.focus
    if (!active || !f || f === handledFocus.current) return
    handledFocus.current = f
    if (f.targetId) {
      const r = resolved.get(f.targetId)
      if (!r?.xy) return
      const h = r.hall ? model.halls.get(r.hall) : undefined
      if (h && h.floor !== floorRef.current) setSettings({ floor: h.floor })
      if (r.precision === 'hall' && h) fitHall(h)
      else flyTo(r.xy, { span: 90 })
    } else if (f.hall) {
      const h = model.halls.get(f.hall)
      if (!h) return
      if (h.floor !== floorRef.current) setSettings({ floor: h.floor })
      fitHall(h)
    }
  }, [active, state.focus, resolved, model, setSettings, fitHall, flyTo])
  // Pulse the focused target's marker for a few seconds.
  const [expiredFocus, setExpiredFocus] = useState<Focus>(null)
  const highlight = active && state.focus?.targetId && state.focus !== expiredFocus ? state.focus.targetId : null
  useEffect(() => {
    const f = state.focus
    if (!active || !f?.targetId) return
    const id = setTimeout(() => setExpiredFocus(f), 6000)
    return () => clearTimeout(id)
  }, [active, state.focus])

  // ---- GPS: centre once on the first fix after the user turns it on
  const followNext = useRef(false)
  const toggleGps = () => {
    if (geo.enabled) geo.stop()
    else {
      followNext.current = true
      geo.start()
    }
  }
  useEffect(() => {
    const fix = geo.fix
    if (!followNext.current || !fix || !active) return
    followNext.current = false
    if (fix.halls.length || fix.nearHall) flyTo(fix.xy, { span: Math.max(160, fix.accuracy * 5) })
  }, [geo.fix, active, flyTo])

  const chip = makeChip({ manual, now, geo, model })
  const showFix = geo.enabled && geo.fix && geo.status !== 'denied'

  // ---- manual position
  const pressHall = press ? (model.hallsAt(press.xy).find((h) => h.floor === press.floor) ?? null) : null
  const pressLabel = (() => {
    if (!press) return ''
    if (pressHall) return hallName(pressHall.id)
    const b = buildingsWithShapes.find((f) => f.polygon && pointInPolygon(press.xy, f.polygon))
    return b ? `${b.name.ja} (${press.floor}F)` : `Outside (${press.floor}F)`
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

  const goChip = () => {
    if (!chip.go) return
    if (chip.go.floor && chip.go.floor !== floor) setSettings({ floor: chip.go.floor })
    flyTo(chip.go.xy, { span: 160 })
  }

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

  const nothingShown = !markers.length && !badges.length && counts[1] + counts[4] === 0
  const other: Floor = floor === 1 ? 4 : 1

  return (
    <div className="mapview">
      <svg
        ref={pz.svgRef}
        className="mv-svg"
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={`Venue map, ${floor}F. Drag to pan, pinch or double-tap to zoom, long-press to mark where you are.`}
      >
        <defs>
          <pattern id={HATCH_ID} patternUnits="userSpaceOnUse" width={8 * s} height={8 * s} patternTransform="rotate(45)">
            <line className="mv-hatch-line" x1={4 * s} y1={0} x2={4 * s} y2={8 * s} strokeWidth={1.5 * s} />
          </pattern>
        </defs>
        <BaseLayer geo={geometry} floor={floor} />
        <IslandLayer islands={islands} floor={floor} />
        <GhostLayer geo={geometry} floor={floor} s={s} />
        {showFix && geo.fix && (
          <circle className="mv-gps-acc" cx={r1(geo.fix.xy[0])} cy={r1(geo.fix.xy[1])} r={Math.max(1, geo.fix.accuracy)} />
        )}
        <LabelLayer geo={geometry} floor={floor} s={s} />
        <IslandLabelLayer islands={islands} floor={floor} s={s} />
        <TargetLayer markers={markers} badges={badges} s={s} highlight={highlight} onMarker={onMarker} onBadge={onBadge} />
        {manual && (
          <MePin xy={manual.xy} s={s} faint={manual.floor !== floor} label={manual.floor === floor ? ago(manual.ts, now) : `${manual.floor}F · ${ago(manual.ts, now)}`} />
        )}
        {press && <MePin xy={press.xy} s={s} faint />}
        {showFix && geo.fix && (
          <g transform={at(geo.fix.xy, s)} className={`mv-gps${geo.status === 'watching' ? '' : ' stale'}`} aria-hidden="true">
            <circle r={7.5} className="mv-gps-dot" />
          </g>
        )}
      </svg>

      <div className="mv-top">
        <div className={`mv-chip tone-${chip.tone}`}>
          <button type="button" className="mv-chip-main" onClick={goChip} disabled={!chip.go} aria-label={chip.go ? `${chip.text}. Show on map` : chip.text}>
            <span className="mv-chip-dot" aria-hidden="true" />
            <span className="mv-chip-text">
              <span className="mv-chip-line">{chip.text}</span>
              {chip.hint && <span className="mv-chip-hint">{chip.hint}</span>}
            </span>
          </button>
          {manual && chip.tone === 'me' && (
            <button type="button" className="mv-chip-x" onClick={() => setManualPos(null)} aria-label="Clear my marked position">
              ✕
            </button>
          )}
        </div>
        <div className="mv-row">
          <div className="seg mv-seg" role="group" aria-label="Which targets">
            <button type="button" aria-pressed={listView === 'mine'} onClick={() => setSettings({ listView: 'mine' })}>
              My list
            </button>
            <button type="button" aria-pressed={listView === 'browse'} onClick={() => setSettings({ listView: 'browse' })}>
              All
            </button>
          </div>
          <button type="button" className="mv-round mv-small" onClick={fitAll} aria-label="Show the whole venue">
            <IconFit />
          </button>
        </div>
        {nothingShown && (
          <div className="mv-note">{listView === 'mine' ? 'Nothing picked for this day yet. Try “All”.' : 'No targets with a known place for this day.'}</div>
        )}
      </div>

      <div className="mv-br">
        <div className="mv-floors" role="group" aria-label="Floor">
          {FLOORS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={floor === f}
              onClick={() => setSettings({ floor: f })}
              aria-label={`${f}F${f !== floor && counts[f] ? `, ${counts[f]} to do there` : ''}`}
            >
              {f}F
              {f === other && counts[f] > 0 && <span className="mv-floor-count">{counts[f]}</span>}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`mv-round mv-locate gps-${geo.enabled ? geo.status : 'off'}`}
          onClick={toggleGps}
          aria-pressed={geo.enabled}
          aria-label={geo.enabled ? 'Stop location' : 'Show my location'}
        >
          <IconLocate />
        </button>
      </div>

      <div className="mv-attr">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors
        </a>
      </div>

      <Sheet
        open={!!press}
        onClose={closePress}
        title="I'm here?"
        footer={
          <>
            <button type="button" className="btn" onClick={closePress}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={confirmPress}>
              Set
            </button>
          </>
        }
      >
        <p className="mv-press-where">
          <strong>{pressLabel}</strong>
          {pressHall && <span className="muted"> · {press?.floor}F</span>}
        </p>
        <p className="muted small">
          Marks your position on {press?.floor}F. It beats GPS for 10 minutes. Switch floors first if you are on the other one.
        </p>
        {manual && (
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              setManualPos(null)
              closePress()
            }}
          >
            Clear my current mark ({manual.label}, {ago(manual.ts, now)})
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
        <p className="muted small">The exact spot isn't known for these (no layout for this hall yet), so they sit on the hall.</p>
        <ul className="mv-rows">
          {sheetRows.map(({ t, r }) => (
            <li key={t.id}>
              <button
                type="button"
                className={`mv-row-btn${isDone(t) ? ' done' : ''}`}
                onClick={() => {
                  setBadgeSheet(null)
                  openTarget(t.id)
                }}
              >
                <span className="mv-row-main">
                  <span className="mv-row-name">{t.name}</span>
                  <span className="mv-row-code mono small muted">
                    {r.display || hallName(r.hall)}
                    {isDone(t) ? ` · ${STATUS_LABEL[t.status]}` : ''}
                  </span>
                </span>
                <span className={`pill pill-${PRI_CLASS[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
