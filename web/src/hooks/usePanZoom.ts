// Pan / pinch / wheel zoom for an <svg> by rewriting its viewBox. CSS transforms
// on the map would be rasterised and blur on iOS; a new viewBox redraws crisp
// vectors at every zoom. The view is { centre, k = screen px per metre }, so the
// viewBox always has the element's aspect ratio.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Bounds } from '../data/geo'
import type { XY } from '../data/schemas'

/** cx, cy: world point at the centre of the element. k: screen px per world unit (metre). */
export type View = { cx: number; cy: number; k: number }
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
export type FitOptions = { padding?: number; animate?: boolean; minSpan?: number }

const TAP_SLOP_PX = 10
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_PX = 40
const ANIM_MS = 320

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

// ---- pure helpers (exported for tests) ----

export function fitView(b: Bounds, size: Size, padding = 0): View {
  const bw = Math.max(1, b.maxX - b.minX)
  const bh = Math.max(1, b.maxY - b.minY)
  const aw = Math.max(1, size.w - 2 * padding)
  const ah = Math.max(1, size.h - 2 * padding)
  return { cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2, k: Math.min(aw / bw, ah / bh) }
}

export function zoomLimits(b: Bounds, size: Size, padding: number, minSpan: number, slack: number, cover = false): [number, number] {
  const kMin = cover ? coverK(b, size) : fitView(b, size, padding).k * slack
  const kMax = Math.max(kMin, Math.min(size.w, size.h) / minSpan)
  return [kMin, kMax]
}

/** Smallest scale at which the bounds fill the whole element. */
export function coverK(b: Bounds, size: Size): number {
  return Math.max(size.w / Math.max(1, b.maxX - b.minX), size.h / Math.max(1, b.maxY - b.minY))
}

/**
 * Zoom within [kMin, kMax]. Default: keep the centre over the bounds so the venue
 * can't be lost. cover: keep the whole viewport inside the bounds (centred on an
 * axis where it is wider than they are).
 */
export function clampView(v: View, b: Bounds, kMin: number, kMax: number, size?: Size): View {
  const k = clamp(v.k, kMin, kMax)
  if (!size?.w) return { k, cx: clamp(v.cx, b.minX, b.maxX), cy: clamp(v.cy, b.minY, b.maxY) }
  const hw = size.w / k / 2
  const hh = size.h / k / 2
  const cx = b.maxX - b.minX > 2 * hw ? clamp(v.cx, b.minX + hw, b.maxX - hw) : (b.minX + b.maxX) / 2
  const cy = b.maxY - b.minY > 2 * hh ? clamp(v.cy, b.minY + hh, b.maxY - hh) : (b.minY + b.maxY) / 2
  return { k, cx, cy }
}

export function screenToWorld(v: View, size: Size, p: XY): XY {
  return [v.cx + (p[0] - size.w / 2) / v.k, v.cy + (p[1] - size.h / 2) / v.k]
}

/** New view at scale k that keeps the world point under screen point p fixed. */
export function zoomAt(v: View, size: Size, k: number, p: XY): View {
  const w = screenToWorld(v, size, p)
  return { k, cx: w[0] - (p[0] - size.w / 2) / k, cy: w[1] - (p[1] - size.h / 2) / k }
}

export function viewBoxOf(v: View, size: Size): string {
  const w = size.w / v.k
  const h = size.h / v.k
  return `${(v.cx - w / 2).toFixed(2)} ${(v.cy - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`
}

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

  const limits = useCallback((): [number, number] => {
    const o = optsRef.current
    return zoomLimits(o.bounds, sizeRef.current, o.padding ?? 16, o.minSpan ?? 25, o.slack ?? 0.7, o.cover)
  }, [])

  /** Set the view now (clamped); React state follows once per animation frame. */
  const commit = useCallback(
    (v: View) => {
      const [kMin, kMax] = limits()
      const o = optsRef.current
      viewRef.current = clampView(v, o.bounds, kMin, kMax, o.cover ? sizeRef.current : undefined)
      if (frame.current == null)
        frame.current = requestAnimationFrame(() => {
          frame.current = null
          setView(viewRef.current)
        })
    },
    [limits],
  )

  const cancelAnim = useCallback(() => {
    if (anim.current != null) cancelAnimationFrame(anim.current)
    anim.current = null
  }, [])

  const animateTo = useCallback(
    (target: View, animate = true) => {
      cancelAnim()
      const [kMin, kMax] = limits()
      const o = optsRef.current
      const to = clampView(target, o.bounds, kMin, kMax, o.cover ? sizeRef.current : undefined)
      const from = viewRef.current
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!from || !animate || reduce) {
        commit(to)
        return
      }
      const t0 = performance.now()
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / ANIM_MS)
        const e = 1 - (1 - p) ** 3
        commit({ cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, k: from.k * (to.k / from.k) ** e })
        anim.current = p < 1 ? requestAnimationFrame(step) : null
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
        const v = fitView(b, sizeRef.current, o.padding ?? optsRef.current.padding ?? 16)
        if (o.minSpan) v.k = Math.min(v.k, Math.min(sizeRef.current.w, sizeRef.current.h) / o.minSpan)
        animateTo(v, o.animate ?? true)
      }),
    [animateTo, whenSized],
  )

  const flyTo = useCallback(
    (xy: XY, o: FlyOptions = {}) =>
      whenSized(() => {
        const s = sizeRef.current
        const k = o.span ? Math.min(s.w, s.h) / o.span : (viewRef.current?.k ?? 1)
        animateTo({ cx: xy[0], cy: xy[1], k }, o.animate ?? true)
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
    let mode: 'idle' | 'press' | 'pan' | 'pinch' | 'done' = 'idle'
    let rect = el.getBoundingClientRect()
    let downAt: XY = [0, 0]
    let downTarget: Element | null = null
    let panFrom: { p: XY; v: View } | null = null
    /** Finger distance, scale and the world point under the midpoint when the pinch began. */
    let pinchFrom: { d: number; k: number; world: XY } | null = null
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
    const startPinch = () => {
      const [a, b] = [...pts.values()]
      const v = viewRef.current
      if (!a || !b || !v) return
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

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (pts.size >= 2) return // third finger: ignore
      cancelAnim()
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
        startPinch()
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
      if (mode === 'pan' && panFrom) {
        const { v } = panFrom
        commit({ k: v.k, cx: v.cx - (p[0] - panFrom.p[0]) / v.k, cy: v.cy - (p[1] - panFrom.p[1]) / v.k })
      } else if (mode === 'pinch' && pinchFrom) {
        const [a, b] = [...pts.values()]
        if (!a || !b) return
        const [kMin, kMax] = limits()
        const k = clamp((pinchFrom.k * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinchFrom.d, kMin, kMax)
        const s = sizeRef.current
        const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        commit({ k, cx: pinchFrom.world[0] - (mid[0] - s.w / 2) / k, cy: pinchFrom.world[1] - (mid[1] - s.h / 2) / k })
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
            const [, kMax] = limits()
            animateTo(zoomAt(v, sizeRef.current, Math.min(kMax, v.k * 2), p))
          }
        } else lastTap = { p, t: now }
        return
      }
      if (pts.size === 1) {
        // Pinch -> one finger left: continue as a pan from where that finger is.
        const rest = [...pts.values()][0]
        if (rest && mode === 'pinch') {
          mode = 'pan'
          startPan(rest)
        }
        return
      }
      if (pts.size === 0) {
        clearLp()
        mode = 'idle'
        panFrom = null
        pinchFrom = null
      }
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      cancelAnim()
      const v = viewRef.current
      if (!v) return
      rect = el.getBoundingClientRect()
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1
      // ctrlKey = trackpad pinch on desktop browsers: small deltas, zoom faster.
      const f = Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.002))
      const [kMin, kMax] = limits()
      commit(zoomAt(v, sizeRef.current, clamp(v.k * f, kMin, kMax), local(e)))
    }
    const prevent = (e: Event) => e.preventDefault()

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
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
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchmove', prevent)
      el.removeEventListener('gesturestart', prevent)
      el.removeEventListener('contextmenu', prevent)
    }
  }, [animateTo, cancelAnim, commit, limits, measure])

  return { svgRef, view, size, fitBounds, fitAll, flyTo, zoomBy }
}
