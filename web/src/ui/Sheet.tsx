// Bottom sheet: the one modal pattern in the app (thumb-reachable on phones).
import { useEffect, useRef, type ReactNode } from 'react'
import './sheet.css'

type Props = {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  /** Footer stays pinned (action buttons). */
  footer?: ReactNode
}

export function Sheet({ open, onClose, title, children, footer }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  // Keep onClose in a ref so a new callback identity never re-runs the focus
  // effect (that would yank focus out of an input inside the sheet).
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    addEventListener('keydown', onKey)
    panel.current?.focus({ preventScroll: true })
    return () => removeEventListener('keydown', onKey)
  }, [open])

  // Swipe down on the handle/header to close.
  const startY = useRef<number | null>(null)
  if (!open) return null
  return (
    <div className="sheet-root" role="presentation">
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" tabIndex={-1} ref={panel}>
        <div
          className="sheet-head"
          onPointerDown={(e) => (startY.current = e.clientY)}
          onPointerUp={(e) => {
            if (startY.current != null && e.clientY - startY.current > 60) onClose()
            startY.current = null
          }}
        >
          <div className="sheet-handle" />
          <div className="sheet-title-row">
            <div className="sheet-title">{title}</div>
            <button className="btn btn-ghost icon-btn" onClick={onClose} aria-label="Close">
              ✕
            </button>
          </div>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  )
}
