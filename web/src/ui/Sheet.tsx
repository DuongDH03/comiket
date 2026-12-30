// Bottom sheet: the one modal pattern in the app (thumb-reachable on phones).
// DESIGN §4: 20px top radius, handle, title row with ✕, captioned sections,
// pinned actions. Opens to its content height (max ~88dvh) with an internal
// scroll; a swipe down on the header closes it. Follows the visual viewport, so
// the iOS keyboard never covers the pinned footer or the focused input.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type SVGProps } from 'react'
import { createPortal } from 'react-dom'
import './sheet.css'

type Props = {
  open: boolean
  onClose: () => void
  title?: ReactNode
  /** Second line under the title (alt name, context). */
  subtitle?: ReactNode
  /** Extra header buttons, shown left of ✕. */
  actions?: ReactNode
  children: ReactNode
  /** Footer stays pinned (action buttons). */
  footer?: ReactNode
  /** Accessible name when the title is not plain text. */
  label?: string
  /** Open at a medium detent (~60%); scrolling or dragging up expands it. */
  medium?: boolean
}

const CLOSE_MS = 170

/**
 * Shared modal plumbing: Escape closes, focus moves into the panel (unless an
 * input inside already took it), the root tracks the visual viewport (keyboard).
 * onClose lives in a ref so a new callback identity never re-runs the focus
 * effect (that would yank focus out of an input inside the sheet).
 */
function useModal(open: boolean, onClose: () => void) {
  const panel = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useLayoutEffect(() => {
    closeRef.current = onClose
  })
  const closing = useRef(false)

  const dismiss = useCallback(() => {
    if (closing.current) return
    const p = panel.current
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!p || reduce) {
      closeRef.current()
      return
    }
    closing.current = true
    root.current?.classList.add('is-closing')
    p.style.transition = `transform ${CLOSE_MS}ms ease-in`
    p.style.transform = 'translateY(105%)'
    setTimeout(() => {
      closing.current = false
      closeRef.current()
    }, CLOSE_MS)
  }, [])

  useEffect(() => {
    if (!open) return
    closing.current = false
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    addEventListener('keydown', onKey)
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus({ preventScroll: true })

    // Keyboard: size the root to the visible part of the viewport.
    const vv = window.visualViewport
    const fit = () => {
      const r = root.current
      if (!r || !vv) return
      r.style.setProperty('--vv-h', `${vv.height}px`)
      r.style.setProperty('--vv-top', `${vv.offsetTop}px`)
      r.classList.toggle('has-kb', innerHeight - vv.height > 120)
    }
    fit()
    vv?.addEventListener('resize', fit)
    vv?.addEventListener('scroll', fit)

    // Inputs scroll into view once the keyboard has opened.
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null
      // Not <select>: its picker covers nothing, and scrolling would close it.
      if (!el || !el.matches('input:not([type=file]), textarea')) return
      setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 280)
    }
    const p = panel.current
    p?.addEventListener('focusin', onFocusIn)
    return () => {
      removeEventListener('keydown', onKey)
      vv?.removeEventListener('resize', fit)
      vv?.removeEventListener('scroll', fit)
      p?.removeEventListener('focusin', onFocusIn)
    }
  }, [open])

  return { dismiss, panel, root }
}

export function Sheet({ open, onClose, title, subtitle, actions, children, footer, label, medium }: Props) {
  const titleId = useId()
  const { dismiss, panel, root } = useModal(open, onClose)
  const [expanded, setExpanded] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (open) setExpanded(false)
  }
  const collapsed = !!medium && !expanded

  // Swipe down on the handle/header to close (follows the finger). The header's
  // parent is the panel; it's styled directly while dragging.
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null)
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = e.currentTarget.parentElement
    if (p) p.style.transition = 'none'
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const p = e.currentTarget.parentElement
    if (!d || !p) return
    const raw = e.clientY - d.y
    if (collapsed && raw < -24) setExpanded(true)
    d.dy = Math.max(0, raw)
    p.style.transform = `translateY(${d.dy}px)`
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    drag.current = null
    const p = e.currentTarget.parentElement
    if (!d || !p) return
    const v = d.dy / Math.max(1, performance.now() - d.t)
    if (d.dy > 90 || (d.dy > 24 && v > 0.5)) {
      dismiss()
      return
    }
    p.style.transition = 'transform 0.18s ease-out'
    p.style.transform = ''
  }

  // Swipe down anywhere in the body closes it too, like iOS sheets: once the content
  // is scrolled to the top, a downward drag moves the whole sheet instead of
  // rubber-banding the page. Native touch listeners, because only a non-passive
  // touchmove can stop iOS from scrolling/bouncing.
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = body.current
    const p = panel.current
    if (!open || !el || !p) return
    let y0 = 0
    let x0 = 0
    let t0 = 0
    let dy = 0
    let engaged = false
    let tracking = false
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, textarea, select, [contenteditable]')
    const onStart = (e: TouchEvent) => {
      tracking = e.touches.length === 1 && !typing(e.target)
      engaged = false
      dy = 0
      y0 = e.touches[0]?.clientY ?? 0
      x0 = e.touches[0]?.clientX ?? 0
    }
    const onMove = (e: TouchEvent) => {
      if (!tracking) return
      const y = e.touches[0]?.clientY ?? 0
      if (!engaged) {
        const atTop = el.scrollTop <= 0
        const canScroll = el.scrollHeight > el.clientHeight + 1
        const sideways = Math.abs((e.touches[0]?.clientX ?? 0) - x0) > Math.abs(y - y0)
        if (atTop && y - y0 > 6 && !sideways) {
          engaged = true
          y0 = y
          t0 = performance.now()
          p.style.transition = 'none'
        } else if (!canScroll) {
          // nothing to scroll: don't let iOS bounce the page under the sheet
          if (e.cancelable) e.preventDefault()
          return
        } else return
      }
      if (e.cancelable) e.preventDefault()
      dy = Math.max(0, y - y0)
      p.style.transform = `translateY(${dy}px)`
    }
    const onEnd = () => {
      tracking = false
      if (!engaged) return
      engaged = false
      const v = dy / Math.max(1, performance.now() - t0)
      if (dy > 110 || (dy > 30 && v > 0.5)) {
        dismiss()
        return
      }
      p.style.transition = 'transform 0.18s ease-out'
      p.style.transform = ''
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onEnd)
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
    }
  }, [open, dismiss, panel])

  if (!open) return null
  // Portal to <body>: a sheet opened inside the map (or any stacking context)
  // must never end up under the tab bar.
  return createPortal(
    <div className="sheet-root" role="presentation" ref={root}>
      <div className="sheet-backdrop" onClick={dismiss} />
      <div
        className={`sheet${collapsed ? ' is-medium' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={label ? undefined : titleId}
        aria-label={label}
        tabIndex={-1}
        ref={panel}
      >
        <div className="sheet-head" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="sheet-handle" aria-hidden />
          <div className="sheet-title-row">
            <div className="sheet-titles" id={titleId}>
              <div className="sheet-title">{title}</div>
              {subtitle && <div className="sheet-subtitle">{subtitle}</div>}
            </div>
            {actions}
            <button type="button" className="sheet-x" onClick={dismiss} aria-label="Close">
              <IconClose width={16} height={16} strokeWidth={2.6} />
            </button>
          </div>
        </div>
        <div className="sheet-body" ref={body} onScroll={collapsed ? (e) => e.currentTarget.scrollTop > 6 && setExpanded(true) : undefined}>
          {children}
        </div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export type SheetAction = {
  label: string
  detail?: string
  icon?: ReactNode
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
}

/** iOS-style action sheet: a floating group of choices plus Cancel. */
export function ActionSheet({
  open,
  onClose,
  title,
  actions,
}: {
  open: boolean
  onClose: () => void
  title?: string
  actions: SheetAction[]
}) {
  const { dismiss, panel, root } = useModal(open, onClose)
  if (!open) return null
  // Portal to <body>: a sheet opened inside the map (or any stacking context)
  // must never end up under the tab bar.
  return createPortal(
    <div className="sheet-root" role="presentation" ref={root}>
      <div className="sheet-backdrop" onClick={dismiss} />
      <div className="asheet" role="dialog" aria-modal="true" aria-label={title ?? 'Actions'} tabIndex={-1} ref={panel}>
        <div className="asheet-group">
          {title && <div className="asheet-title">{title}</div>}
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              className={`asheet-item${a.destructive ? ' is-destructive' : ''}`}
              disabled={a.disabled}
              onClick={() => {
                onClose()
                a.onSelect()
              }}
            >
              {a.icon && <span className="asheet-icon">{a.icon}</span>}
              <span className="asheet-text">
                <span className="asheet-label">{a.label}</span>
                {a.detail && <span className="asheet-detail">{a.detail}</span>}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="asheet-cancel" onClick={dismiss}>
          Cancel
        </button>
      </div>
    </div>,
    document.body,
  )
}

// ---------------------------------------------------------------------------
// Icons used by the sheets, list and More screens. 24x24, currentColor.
// (They belong in ui/icons.tsx; kept here because that file is owned elsewhere.)

type IconProps = SVGProps<SVGSVGElement>
const svg = (p: IconProps, body: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    {body}
  </svg>
)

export const IconClose = (p: IconProps) => svg(p, <path d="M6 6l12 12M18 6 6 18" />)
export const IconCheck = (p: IconProps) => svg(p, <path d="m5 12.5 4.5 4.5L19 7.5" />)
export const IconChevronRight = (p: IconProps) => svg(p, <path d="m9.5 6 6 6-6 6" />)
export const IconChevronDown = (p: IconProps) => svg(p, <path d="m6 9.5 6 6 6-6" />)
export const IconEllipsis = (p: IconProps) =>
  svg(
    p,
    <>
      <circle cx="5.5" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.7" fill="currentColor" stroke="none" />
    </>,
  )
export const IconSliders = (p: IconProps) =>
  svg(
    p,
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>,
  )
export const IconFile = (p: IconProps) =>
  svg(
    p,
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>,
  )
export const IconClipboard = (p: IconProps) =>
  svg(
    p,
    <>
      <rect x="8" y="2.5" width="8" height="4" rx="1.2" />
      <path d="M16 4.5h1.5a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2H8" />
    </>,
  )
export const IconShare = (p: IconProps) =>
  svg(
    p,
    <>
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M7.5 10.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8.5a1 1 0 0 0-1-1h-1.5" />
    </>,
  )
export const IconDownload = (p: IconProps) => svg(p, <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />)
export const IconCopy = (p: IconProps) =>
  svg(
    p,
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h.5" />
    </>,
  )
export const IconSparkle = (p: IconProps) =>
  svg(
    p,
    <>
      <path d="M11 3.5 12.8 8.7 18 10.5l-5.2 1.8L11 17.5l-1.8-5.2L4 10.5l5.2-1.8L11 3.5Z" />
      <path d="M18.5 15.5v4M16.5 17.5h4" />
    </>,
  )
export const IconUndo = (p: IconProps) => svg(p, <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />)
export const IconPencil = (p: IconProps) => svg(p, <path d="M15.5 4.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L15.5 4.5Z" />)
export const IconTrash = (p: IconProps) =>
  svg(p, <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />)
export const IconClock = (p: IconProps) =>
  svg(
    p,
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>,
  )
export const IconCalendar = (p: IconProps) =>
  svg(
    p,
    <>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M4 10h16M8.5 3v4M15.5 3v4" />
    </>,
  )
export const IconPhone = (p: IconProps) =>
  svg(
    p,
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>,
  )
export const IconInfo = (p: IconProps) =>
  svg(
    p,
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8v.2" />
    </>,
  )
export const IconWarn = (p: IconProps) =>
  svg(
    p,
    <>
      <path d="M10.3 4.2 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9.5v4M12 17v.2" />
    </>,
  )
export const IconInbox = (p: IconProps) =>
  svg(
    p,
    <>
      <path d="M4 13.5 6.3 5.6A2 2 0 0 1 8.2 4h7.6a2 2 0 0 1 1.9 1.6L20 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4.5Z" />
      <path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20" />
    </>,
  )
