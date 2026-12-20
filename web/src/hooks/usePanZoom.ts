// Pan / pinch / wheel zoom for an <svg> by rewriting its viewBox. CSS transforms
// on the map would be rasterised and blur on iOS; a new viewBox redraws crisp
// vectors at every zoom. The view is { centre, k = screen px per metre }, so the
// viewBox always has the element's aspect ratio.
//
// Tilt (D19): an orthographic camera pitched by t degrees about the screen's
// horizontal axis. The ground plane is then an affine image of the map: x stays,
// y is scaled by cos t. The viewBox lives in that "plane" space (x, y·cos t), so
// static layers need one matrix per floor and screen <-> world stays exact.
// t = 0 is the flat map, unchanged.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Bounds } from '../data/geo'
import type { XY } from '../data/schemas'

/**
 * cx, cy: world point (on the current floor's plane) at the centre of the element.
 * k: screen px per world unit (metre). t: tilt in degrees (0 or absent: flat, top-down).
 */
export type View = { cx: number; cy: number; k: number; t?: number }
export type Size = { w: number; h: number }
/** A tap or long-press: world point, element-local screen point, and the element under the finger. */
export type PointInfo = { world: XY; screen: XY; target: Element | null }

export type PanZoomOptions = {
  /** Content bounds: the initial fit and the pan/zoom-out limits. */
  bounds: Bounds
  /** The initial view and the "fit all" frame (default: bounds). Pan/zoom limits still use bounds. */
  home?: Bounds
  /** Screen px kept free around the bounds when fitting (default 16). */
  padding?: number
  /** Narrowest span in metres the short side may show (max zoom, default 25). */
  minSpan?: number
  /** How far past "fit" you may zoom out, as a factor of the fit scale (default 0.7). */
  slack?: number
  /**
   * Keep the viewport inside `bounds` (a basemap whose data ends at its edges): the
   * zoom-out limit is the scale at which bounds *cover* the element, and panning stops
   * at the edges instead of at the centre. slack is ignored.
   */
  cover?: boolean
  longPressMs?: number
  /** Return true when the tap hit something (a marker), so it doesn't count toward a double-tap zoom. */
  onTap?: (p: PointInfo) => boolean
  onLongPress?: (p: PointInfo) => void
}

export type FlyOptions = { span?: number; animate?: boolean }
export type FitOptions = { padding?: number; animate?: boolean; minSpan?: number; /** Tilt to end at (default: keep the current one). */ t?: number }

const TAP_SLOP_PX = 10
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_PX = 40
const ANIM_MS = 320
/** Steepest tilt, degrees. Past ~55° an orthographic plane is too squashed to read. */
export const TILT_MAX = 55
/** Two-finger vertical drag: degrees per px of finger travel (≈150 px for a full tilt). */
const TILT_PER_PX = 0.35
/** Letting go below this tilt snaps back to flat. */
const TILT_SNAP = 8
/** Finger travel (px) before a two-finger gesture is classified as tilt or pinch. */
const TWO_SLOP_PX = 10

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

// ---- pure helpers (exported for tests) ----

/** cos of the tilt: the vertical scale of the ground plane on screen (1 when flat). */
export const tiltCos = (v: Pick<View, 't'> | null | undefined) => (v?.t ? Math.cos((v.t * Math.PI) / 180) : 1)

/** View that fits b. c: tilt cosine (the bounds' depth shows c times as tall). */
export function fitView(b: Bounds, size: Size, padding = 0, c = 1): View {
  const bw = Math.max(1, b.maxX - b.minX)
  const bh = Math.max(1, b.maxY - b.minY) * c
  const aw = Math.max(1, size.w - 2 * padding)
  const ah = Math.max(1, size.h - 2 * padding)
  return { cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2, k: Math.min(aw / bw, ah / bh) }
}

export function zoomLimits(b: Bounds, size: Size, padding: number, minSpan: number, slack: number, cover = false, c = 1): [number, number] {
  const kMin = cover ? coverK(b, size, c) : fitView(b, size, padding, c).k * slack
  const kMax = Math.max(kMin, Math.min(size.w, size.h) / minSpan)
  return [kMin, kMax]
}

/** Smallest scale at which the bounds fill the whole element (c: tilt cosine). */
export function coverK(b: Bounds, size: Size, c = 1): number {
  return Math.max(size.w / Math.max(1, b.maxX - b.minX), size.h / (c * Math.max(1, b.maxY - b.minY)))
}

/**
 * Zoom within [kMin, kMax]. Default: keep the centre over the bounds so the venue
 * can't be lost. cover: keep the whole viewport inside the bounds (centred on an
 * axis where it is wider than they are).
 */
export function clampView(v: View, b: Bounds, kMin: number, kMax: number, size?: Size): View {
  const k = clamp(v.k, kMin, kMax)
  const t = v.t ? clamp(v.t, 0, TILT_MAX) : 0
  const tv = t ? { t } : {}
  if (!size?.w) return { k, cx: clamp(v.cx, b.minX, b.maxX), cy: clamp(v.cy, b.minY, b.maxY), ...tv }
  const hw = size.w / k / 2
  const hh = size.h / (k * tiltCos(tv)) / 2
  const cx = b.maxX - b.minX > 2 * hw ? clamp(v.cx, b.minX + hw, b.maxX - hw) : (b.minX + b.maxX) / 2
  const cy = b.maxY - b.minY > 2 * hh ? clamp(v.cy, b.minY + hh, b.maxY - hh) : (b.minY + b.maxY) / 2
  return { k, cx, cy, ...tv }
}

/** Screen point -> world point on the current floor's plane (exact under tilt). */
export function screenToWorld(v: View, size: Size, p: XY): XY {
  return [v.cx + (p[0] - size.w / 2) / v.k, v.cy + (p[1] - size.h / 2) / (v.k * tiltCos(v))]
}

/** World point on the current floor's plane -> element-local screen px. */
export function worldToScreen(v: View, size: Size, p: XY): XY {
  return [(p[0] - v.cx) * v.k + size.w / 2, (p[1] - v.cy) * v.k * tiltCos(v) + size.h / 2]
}

/** New view at scale k that keeps the world point under screen point p fixed. */
export function zoomAt(v: View, size: Size, k: number, p: XY): View {
  const w = screenToWorld(v, size, p)
  const out: View = { k, cx: w[0] - (p[0] - size.w / 2) / k, cy: w[1] - (p[1] - size.h / 2) / (k * tiltCos(v)) }
  if (v.t) out.t = v.t
  return out
}

/** The viewBox, in plane space (x, y·cos t). */
export function viewBoxOf(v: View, size: Size): string {
  const w = size.w / v.k
  const h = size.h / v.k
  return `${(v.cx - w / 2).toFixed(2)} ${(v.cy * tiltCos(v) - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`
}

export type TwoFinger = 'wait' | 'tilt' | 'pinch'
/**
 * Classify a two-finger gesture from the start (a0, b0) and current (a, b) points.
 * Tilt: fingers side by side (further apart in x than in y), both moving the same
 * way and mostly vertically, with their spacing about the same. Anything else is a
 * pinch (zoom + pan). 'wait' until a finger has moved TWO_SLOP_PX, and while only
 * one has: each finger's moves arrive as separate events, so the other may simply
 * not have reported yet (a pinch around one still finger decides at 2.5× the slop).
 */
export function classifyTwoFinger(a0: XY, b0: XY, a: XY, b: XY): TwoFinger {
  const da: XY = [a[0] - a0[0], a[1] - a0[1]]
  const db: XY = [b[0] - b0[0], b[1] - b0[1]]
  const ma = Math.hypot(da[0], da[1])
  const mb = Math.hypot(db[0], db[1])
  const hi = Math.max(ma, mb)
  if (hi < TWO_SLOP_PX || (Math.min(ma, mb) < TWO_SLOP_PX / 2 && hi < 2.5 * TWO_SLOP_PX)) return 'wait'
  const sideBySide = Math.abs(a0[0] - b0[0]) > Math.abs(a0[1] - b0[1])
  const sameWay = da[1] * db[1] > 0
  const vertical = Math.abs(da[1]) > 1.5 * Math.abs(da[0]) && Math.abs(db[1]) > 1.5 * Math.abs(db[0])
  const spread = Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - Math.hypot(a0[0] - b0[0], a0[1] - b0[1]))
  const travel = (Math.abs(da[1]) + Math.abs(db[1])) / 2
  return sideBySide && sameWay && vertical && spread < 0.5 * travel ? 'tilt' : 'pinch'
}

/** Tilt after a two-finger vertical drag of dy px (up is negative: steeper), clamped. */
export const tiltAfter = (t0: number, dy: number) => clamp(t0 - dy * TILT_PER_PX, 0, TILT_MAX)

// ---- hook ----

export function usePanZoom(opts: PanZoomOptions) {
  const svgRef = useRef<SVGSVGElement>(null)
  const optsRef = useRef(opts)
  useEffect(() => {
    optsRef.current = opts
  })

  const [view, setView] = useState<View | null>(null)
  const [size, setSize] = useState<Size>({ w: 0, h: 0 })
  const viewRef = useRef<View | null>(null)
  const sizeRef = useRef<Size>({ w: 0, h: 0 })
  const frame = useRef<number | null>(null)
  const anim = useRef<number | null>(null)
  /** Work requested while the element had no size (map tab hidden): runs on first layout. */
  const pending = useRef<(() => void) | null>(null)

  /** Zoom limits at tilt cosine c (a tilted view shows more depth, so it zooms out less far). */
  const limits = useCallback((c = 1): [number, number] => {
    const o = optsRef.current
    return zoomLimits(o.bounds, sizeRef.current, o.padding ?? 16, o.minSpan ?? 25, o.slack ?? 0.7, o.cover, c)
  }, [])

  /** Set the view now (clamped, tilt in whole degrees); React state follows once per animation frame. */
  const commit = useCallback(
    (v: View) => {
      const t = v.t ? Math.round(clamp(v.t, 0, TILT_MAX)) : 0
      const tv: View = t ? { cx: v.cx, cy: v.cy, k: v.k, t } : { cx: v.cx, cy: v.cy, k: v.k }
      const [kMin, kMax] = limits(tiltCos(tv))
      const o = optsRef.current
      viewRef.current = clampView(tv, o.bounds, kMin, kMax, o.cover ? sizeRef.current : undefined)
      if (frame.current == null)
        frame.current = requestAnimationFrame(() => {
          frame.current = null
          setView(viewRef.current)
        })
    },
    [limits],
  )

  /** Where the running animation is heading (null when none runs). */
  const animTo = useRef<View | null>(null)
  const cancelAnim = useCallback(() => {
    if (anim.current != null) cancelAnimationFrame(anim.current)
    anim.current = null
    animTo.current = null
  }, [])
  /**
   * A touch or wheel stops a running animation where it is, except the tilt: 3D/2D is a
   * mode, so it jumps to where it was heading. Stopped halfway, a map at 3° looks flat
   * while the 3D toggle (and the tilted layers) say it's tilted.
   */
  const interruptAnim = useCallback(() => {
    const to = animTo.current
    const v = viewRef.current
    cancelAnim()
    if (to && v && (v.t ?? 0) !== (to.t ?? 0)) commit({ ...v, t: to.t ?? 0 })
  }, [cancelAnim, commit])

  const animateTo = useCallback(
    (target: View, animate = true) => {
      cancelAnim()
      const [kMin, kMax] = limits(tiltCos(target))
      const o = optsRef.current
      const to = clampView(target, o.bounds, kMin, kMax, o.cover ? sizeRef.current : undefined)
      const from = viewRef.current
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!from || !animate || reduce) {
        commit(to)
        return
      }
      animTo.current = to
      const t0 = performance.now()
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / ANIM_MS)
        const e = 1 - (1 - p) ** 3
        const tilt0 = from.t ?? 0
        commit({
          cx: from.cx + (to.cx - from.cx) * e,
          cy: from.cy + (to.cy - from.cy) * e,
          k: from.k * (to.k / from.k) ** e,
          t: tilt0 + ((to.t ?? 0) - tilt0) * e,
        })
        anim.current = p < 1 ? requestAnimationFrame(step) : null
        if (p >= 1) animTo.current = null
      }
      anim.current = requestAnimationFrame(step)
    },
    [cancelAnim, commit, limits],
  )

  const measure = useCallback(() => {
    const el = svgRef.current
    if (!el) return false
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) sizeRef.current = { w: r.width, h: r.height }
    return sizeRef.current.w > 0 && sizeRef.current.h > 0
  }, [])

  /** Run now if the element has a size, else as soon as it gets one (tab shown). */
  const whenSized = useCallback(
    (fn: () => void) => {
      if (measure() && viewRef.current) fn()
      else pending.current = fn
    },
    [measure],
  )

  const fitBounds = useCallback(
    (b: Bounds, o: FitOptions = {}) =>
      whenSized(() => {
        const t = o.t ?? viewRef.current?.t
        const v = fitView(b, sizeRef.current, o.padding ?? optsRef.current.padding ?? 16, tiltCos({ t }))
        if (o.minSpan) v.k = Math.min(v.k, Math.min(sizeRef.current.w, sizeRef.current.h) / o.minSpan)
        if (t) v.t = t
        animateTo(v, o.animate ?? true)
      }),
    [animateTo, whenSized],
  )

  const flyTo = useCallback(
    (xy: XY, o: FlyOptions = {}) =>
      whenSized(() => {
        const s = sizeRef.current
        const k = o.span ? Math.min(s.w, s.h) / o.span : (viewRef.current?.k ?? 1)
        const t = viewRef.current?.t
        animateTo({ cx: xy[0], cy: xy[1], k, ...(t ? { t } : {}) }, o.animate ?? true)
      }),
    [animateTo, whenSized],
  )

  const zoomBy = useCallback(
    (factor: number) =>
      whenSized(() => {
        const v = viewRef.current
        if (v) animateTo({ ...v, k: v.k * factor })
      }),
    [animateTo, whenSized],
  )

  const fitAll = useCallback(() => fitBounds(optsRef.current.home ?? optsRef.current.bounds), [fitBounds])

  /** Tilt to t degrees (0: flat) about the screen centre. */
  const setTilt = useCallback(
    (t: number, animate = true) =>
      whenSized(() => {
        const v = viewRef.current
        if (v) animateTo({ ...v, t }, animate)
      }),
    [animateTo, whenSized],
  )

  // Size tracking. A hidden tab (display:none) reports 0x0: keep the last size.
  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      if (!measure()) return
      setSize(sizeRef.current)
      if (!viewRef.current) {
        const o = optsRef.current
        commit(fitView(o.home ?? o.bounds, sizeRef.current, o.padding ?? 16))
      } else commit(viewRef.current) // re-clamp for the new size
      const fn = pending.current
      pending.current = null
      fn?.()
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      if (frame.current != null) cancelAnimationFrame(frame.current)
      frame.current = null
      cancelAnim()
    }
  }, [cancelAnim, commit, measure])

  // Gestures. Native listeners: wheel/touchmove must be non-passive to preventDefault.
  useEffect(() => {
    const el = svgRef.current
    if (!el) return

    const pts = new Map<number, XY>()
    let mode: 'idle' | 'press' | 'pan' | 'two' | 'pinch' | 'tilt' | 'done' = 'idle'
    let rect = el.getBoundingClientRect()
    let downAt: XY = [0, 0]
    let downTarget: Element | null = null
    let panFrom: { p: XY; v: View } | null = null
    /** Finger distance, scale and the world point under the midpoint when the pinch began. */
    let pinchFrom: { d: number; k: number; world: XY } | null = null
    /** Where both fingers went down (and the view then), until the gesture is classified. */
    let twoFrom: { a: XY; b: XY; v: View } | null = null
    /** Tilt gesture: the fingers' mean y and the tilt when it began. */
    let tiltFrom: { y: number; t: number } | null = null
    let lpTimer: ReturnType<typeof setTimeout> | null = null
    let lastTap: { p: XY; t: number } | null = null

    const local = (e: PointerEvent | WheelEvent): XY => [e.clientX - rect.left, e.clientY - rect.top]
    const clearLp = () => {
      if (lpTimer) clearTimeout(lpTimer)
      lpTimer = null
    }
    const capture = (id: number) => {
      try {
        el.setPointerCapture(id)
      } catch {
        /* pointer already gone */
      }
    }
    const info = (p: XY): PointInfo | null => {
      const v = viewRef.current
      return v ? { world: screenToWorld(v, sizeRef.current, p), screen: p, target: downTarget } : null
    }
    const startPan = (p: XY) => {
      const v = viewRef.current
      panFrom = v ? { p, v } : null
    }
    /** Pinch from finger points a, b over view v (as they were when both fingers went down). */
    const startPinch = (a: XY, b: XY, v: View) => {
      const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      pinchFrom = { d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), k: v.k, world: screenToWorld(v, sizeRef.current, mid) }
      mode = 'pinch'
    }

    // After we handle a tap/long-press ourselves (opening a sheet), the browser
    // still fires a compatibility "click" ~0-300 ms later at the same spot, which
    // would land on whatever the sheet put under the finger (ghost click).
    // Swallow exactly one click in the capture phase within that window.
    const swallowNextClick = () => {
      const until = performance.now() + 600
      const onClick = (ev: MouseEvent) => {
        document.removeEventListener('click', onClick, true)
        if (performance.now() <= until) {
          ev.preventDefault()
          ev.stopPropagation()
        }
      }
      document.addEventListener('click', onClick, true)
      setTimeout(() => document.removeEventListener('click', onClick, true), 650)
    }

    /** Forget every pointer and gesture (a new gesture began, or one was lost). */
    const reset = () => {
      clearLp()
      pts.clear()
      mode = 'idle'
      panFrom = null
      pinchFrom = null
      twoFrom = null
      tiltFrom = null
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      // A primary pointer is the first finger of a new touch: nothing else can still be
      // down. Pointers left in `pts` are ghosts whose up/cancel never reached us (the
      // element under the finger was replaced, or a sheet opened over it); left there,
      // the next swipe would pinch around the ghost and a real pinch would be ignored.
      if (e.isPrimary && pts.size > 0) reset()
      if (pts.size >= 2) return // third finger: ignore
      interruptAnim()
      measure()
      rect = el.getBoundingClientRect()
      const p = local(e)
      pts.set(e.pointerId, p)
      if (pts.size === 1) {
        mode = 'press'
        downAt = p
        downTarget = e.target instanceof Element ? e.target : null
        startPan(p)
        clearLp()
        lpTimer = setTimeout(() => {
          lpTimer = null
          if (mode !== 'press') return
          mode = 'done'
          const i = info(downAt)
          if (i) {
            navigator.vibrate?.(15)
            swallowNextClick()
            optsRef.current.onLongPress?.(i)
          }
        }, optsRef.current.longPressMs ?? 500)
      } else {
        clearLp()
        for (const id of pts.keys()) capture(id)
        // Undecided until the fingers move: a vertical drag together tilts, anything else pinches.
        const [a, b] = [...pts.values()]
        const v = viewRef.current
        if (!a || !b || !v) return
        twoFrom = { a, b, v }
        mode = 'two'
      }
    }

    const onMove = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return
      const p = local(e)
      pts.set(e.pointerId, p)
      if (mode === 'press') {
        if (Math.hypot(p[0] - downAt[0], p[1] - downAt[1]) < TAP_SLOP_PX) return
        clearLp()
        capture(e.pointerId)
        mode = 'pan'
      }
      if (mode === 'two' && twoFrom) {
        const [a, b] = [...pts.values()]
        if (!a || !b) return
        const kind = classifyTwoFinger(twoFrom.a, twoFrom.b, a, b)
        if (kind === 'wait') return
        if (kind === 'tilt') {
          mode = 'tilt'
          tiltFrom = { y: (twoFrom.a[1] + twoFrom.b[1]) / 2, t: twoFrom.v.t ?? 0 }
        } else startPinch(twoFrom.a, twoFrom.b, twoFrom.v)
      }
      if (mode === 'pan' && panFrom) {
        const { v } = panFrom
        commit({ ...v, cx: v.cx - (p[0] - panFrom.p[0]) / v.k, cy: v.cy - (p[1] - panFrom.p[1]) / (v.k * tiltCos(v)) })
      } else if (mode === 'pinch' && pinchFrom) {
        const [a, b] = [...pts.values()]
        const v = viewRef.current
        if (!a || !b || !v) return
        const c = tiltCos(v)
        const [kMin, kMax] = limits(c)
        const k = clamp((pinchFrom.k * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinchFrom.d, kMin, kMax)
        const s = sizeRef.current
        const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        commit({ ...v, k, cx: pinchFrom.world[0] - (mid[0] - s.w / 2) / k, cy: pinchFrom.world[1] - (mid[1] - s.h / 2) / (k * c) })
      } else if (mode === 'tilt' && tiltFrom) {
        const [a, b] = [...pts.values()]
        const v = viewRef.current
        if (!a || !b || !v) return
        commit({ ...v, t: tiltAfter(tiltFrom.t, (a[1] + b[1]) / 2 - tiltFrom.y) })
      }
    }

    const onUp = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return
      pts.delete(e.pointerId)
      if (mode === 'press' && pts.size === 0 && e.type === 'pointerup') {
        clearLp()
        mode = 'idle'
        const p = local(e)
        const i = info(p)
        if (!i) return
        if (optsRef.current.onTap?.(i)) {
          swallowNextClick()
          lastTap = null
          return
        }
        const now = performance.now()
        if (lastTap && now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(p[0] - lastTap.p[0], p[1] - lastTap.p[1]) < DOUBLE_TAP_PX) {
          lastTap = null
          const v = viewRef.current
          if (v) {
            const [, kMax] = limits(tiltCos(v))
            animateTo(zoomAt(v, sizeRef.current, Math.min(kMax, v.k * 2), p))
          }
        } else lastTap = { p, t: now }
        return
      }
      if (pts.size === 1) {
        // Pinch -> one finger left: continue as a pan from where that finger is.
        // A tilt ends there instead: the last finger shouldn't suddenly pan the map.
        const rest = [...pts.values()][0]
        if (rest && (mode === 'pinch' || mode === 'two')) {
          mode = 'pan'
          startPan(rest)
        } else if (mode === 'tilt') mode = 'done'
        return
      }
      if (pts.size === 0) {
        clearLp()
        // Almost flat (after a tilt, or anything else that left a sliver): settle flat,
        // so a map that looks flat is flat and the 3D toggle says so.
        const v = viewRef.current
        if (v?.t && v.t < TILT_SNAP && anim.current == null) animateTo({ ...v, t: 0 })
        mode = 'idle'
        panFrom = null
        pinchFrom = null
        twoFrom = null
        tiltFrom = null
      }
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      interruptAnim()
      const v = viewRef.current
      if (!v) return
      rect = el.getBoundingClientRect()
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1
      // ctrlKey = trackpad pinch on desktop browsers: small deltas, zoom faster.
      const f = Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.002))
      const [kMin, kMax] = limits(tiltCos(v))
      commit(zoomAt(v, sizeRef.current, clamp(v.k * f, kMin, kMax), local(e)))
    }
    const prevent = (e: Event) => e.preventDefault()

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    // Ups that land elsewhere (capture lost, the target removed, a sheet opened under the
    // finger) still end the pointer. onUp ignores pointers it isn't tracking.
    window.addEventListener('pointerup', onUp, true)
    window.addEventListener('pointercancel', onUp, true)
    el.addEventListener('wheel', onWheel, { passive: false })
    // Belt and braces next to touch-action:none: no page scroll / Safari page zoom.
    el.addEventListener('touchmove', prevent, { passive: false })
    el.addEventListener('gesturestart', prevent)
    el.addEventListener('contextmenu', prevent)
    return () => {
      clearLp()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('pointercancel', onUp, true)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchmove', prevent)
      el.removeEventListener('gesturestart', prevent)
      el.removeEventListener('contextmenu', prevent)
    }
  }, [animateTo, cancelAnim, commit, interruptAnim, limits, measure])

  return { svgRef, view, size, fitBounds, fitAll, flyTo, zoomBy, setTilt }
}
