// Compact card for the selected marker, floating above the tab bar (DESIGN §4 "Peek card").
// [avatar] Name / code · hall · next slot, then [✓ Got it] [Details].
import { forwardRef, memo } from 'react'
import type { TargetItem } from '../../data/schemas'
import { Avatar } from '../../ui/Avatar'
import { hallName, isDone, PRIORITY_LABEL, STATUS_LABEL } from '../../ui/format'
import { IconCheck, IconClock, IconClose } from './icons'
import { PRI_CLASS } from './constants'

type Props = {
  target: TargetItem
  code: string
  hall: string | null
  approx: boolean
  slot: string | null
  onGot: (t: TargetItem) => void
  onUndo: (t: TargetItem) => void
  onDetails: (t: TargetItem) => void
  onClose: () => void
}

export const PeekCard = memo(
  forwardRef<HTMLDivElement, Props>(function PeekCard({ target: t, code, hall, approx, slot, onGot, onUndo, onDetails, onClose }, ref) {
    const done = isDone(t)
    return (
      <div ref={ref} className="mv-peek" role="dialog" aria-label={`${t.name}, ${code}`}>
        <div className="mv-peek-head">
          {/* The circle's face (X avatar or monogram), ringed in its priority colour; ✓ badge when done. */}
          <span className={`mv-peek-av ${done ? 'done' : PRI_CLASS[t.priority]}`} aria-hidden="true">
            <Avatar item={t} size={40} />
            {done && (
              <span className="mv-peek-av-done">
                <IconCheck />
              </span>
            )}
          </span>
          <div className="mv-peek-text">
            <div className={`mv-peek-name${done ? ' done' : ''}`}>{t.name}</div>
            <div className="mv-peek-meta">
              <span className="mv-peek-code">{code || '—'}</span>
              {hall && <span> · {hallName(hall)}</span>}
              <span> · {done ? STATUS_LABEL[t.status] : PRIORITY_LABEL[t.priority]}</span>
              {approx && <span> · approx.</span>}
            </div>
            {slot && !done && (
              <div className="mv-peek-slot">
                <IconClock />
                <span>{slot}</span>
              </div>
            )}
          </div>
          <button type="button" className="mv-peek-x" onClick={onClose} aria-label="Close">
            <IconClose />
          </button>
        </div>
        <div className="mv-peek-actions">
          {done ? (
            <button type="button" className="btn mv-peek-got undo" onClick={() => onUndo(t)}>
              Mark as to do
            </button>
          ) : (
            <button type="button" className="btn mv-peek-got" onClick={() => onGot(t)}>
              <IconCheck />
              Got it
            </button>
          )}
          <button type="button" className="btn mv-peek-details" onClick={() => onDetails(t)}>
            Details
          </button>
        </div>
      </div>
    )
  }),
)
