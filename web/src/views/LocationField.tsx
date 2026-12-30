// "Location" in the add/edit form: Kind, Day, Zone and Row as native dropdowns (the
// iPhone's own picker), the number typed on the digit keyboard, a/b as toggles.
// Nothing here needs Japanese typing; "Type or paste a code" stays for those who
// have one. The form's value is the `where` text (data/wherePick.ts): this keeps a
// draft beside it, so an unfinished pick is never lost.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { hallForSpace, type Precision, type Resolved } from '../data/resolve'
import { TargetKind } from '../data/schemas'
import { parseWhere, type Half } from '../data/spaceCode'
import {
  BOOTH,
  draftFromWhere,
  encodeDraft,
  needsSpace,
  resolveWhere,
  rowLabel,
  rowOptions,
  whereHint,
  whereProblem,
  withDay,
  withZone,
  zoneGroups,
  type WhereDraft,
} from '../data/wherePick'
import { useApp } from '../store/store'
import { KIND_LABEL, hallEnglish } from '../ui/format'
import { HallStamp } from '../ui/HallStamp'
import { IconCheck, IconChevronDown, IconWarn } from '../ui/Sheet'
import './ListView.css'
import './TargetForm.css'

type Props = {
  where: string
  kind: TargetKind
  name: string
  /** The day a code without a day belongs to. */
  day: number
  mode: 'add' | 'edit'
  /** Goes up each time a save was refused because of the location: show why and go there. */
  ask: number
  onWhere: (where: string) => void
  /** Text typed or pasted as a code (may hold a name or an X link too). */
  onCode: (text: string) => void
  onKind: (k: TargetKind) => void
  onUseName: (n: string) => void
}

const HALVES: { value: Half; label: string; name: string }[] = [
  { value: 'a', label: 'a', name: 'Side a' },
  { value: 'b', label: 'b', name: 'Side b' },
  { value: 'ab', label: 'a+b', name: 'Both sides, a and b' },
]

export function LocationField({ where, kind, name, day, mode, ask, onWhere, onCode, onKind, onUseName }: Props) {
  const { model, event, state } = useApp()
  const layout = state.layout
  const root = useRef<HTMLDivElement>(null)
  const [codeOpen, setCodeOpen] = useState(false)

  // The draft follows `where`; when `where` changes from outside (X look-up, "Use
  // space", a typed code) the dropdowns are read back from it.
  const [held, setHeld] = useState(() => ({ where, draft: draftFromWhere(where, model, day) }))
  let draft = held.draft
  if (held.where !== where) {
    draft = draftFromWhere(where, model, day)
    setHeld({ where, draft })
  }
  // A company is at a booth unless something else was chosen.
  const zone = draft.zone || (kind === 'corporate' ? BOOTH : '')
  const cur: WhereDraft = zone === draft.zone ? draft : { ...draft, zone }

  const write = (next: WhereDraft) => {
    const w = encodeDraft(next, event, day)
    setHeld({ where: w, draft: next })
    if (w !== where) onWhere(w)
  }

  const groups = useMemo(() => zoneGroups(event, kind, mode === 'add'), [event, kind, mode])
  const rows = useMemo(() => (zone && zone !== BOOTH ? rowOptions(event, zone, draft.day) : []), [event, zone, draft.day])
  const zoneKnown = !zone || groups.some((g) => g.zones.some((z) => z.value === zone))
  const rowKnown = !draft.row || rows.some((r) => r.value === draft.row)
  const booth = zone === BOOTH
  const hasRows = !zone || rows.length > 0 || !!draft.row

  const resolved = useMemo(() => (where.trim() ? resolveWhere(where, model, layout) : null), [where, model, layout])
  const problem = whereProblem(where, kind, model, layout, cur)
  const hint = resolved && !problem ? whereHint(cur, resolved, model, layout) : null
  const showCode = codeOpen || problem?.field === 'code'
  const bad = ask > 0 && problem ? problem.field : null

  const problemRef = useRef(problem)
  useEffect(() => {
    problemRef.current = problem
  })
  useEffect(() => {
    const p = problemRef.current
    if (!ask || !p) return
    const el = root.current?.querySelector<HTMLElement>(`[data-loc="${p.field}"]`)
    ;(el ?? root.current)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el?.focus({ preventScroll: true })
  }, [ask])

  const setNum = (v: string) => {
    // A whole code pasted here ("東コ60b") is a code, not a number.
    if (parseWhere(v, event.days)) return onCode(v)
    const t = v.normalize('NFKC').trim()
    const half = t.match(/^\d+(ab|a|b)$/i)?.[1]?.toLowerCase() as Half | undefined
    const num = t.replace(/\D/g, '').slice(0, booth ? 4 : 3)
    write({ ...cur, num, half: booth ? '' : (half ?? cur.half) })
  }
  /** ア-45 typed under East 1 is in East 2: once the number is finished, the zone follows. */
  const settleZone = () => {
    const p = parseWhere(where, event.days)
    const hall = p?.kind === 'space' ? hallForSpace(model, p).hall : null
    if (hall && zone !== hall) setHeld({ where, draft: { ...draft, zone: hall } })
  }

  return (
    <div className="tf-field" ref={root}>
      <div className="sh-cap">
        Location
        {mode === 'add' && <span className="tf-optional">Required</span>}
      </div>
      <div className="loc-grid" role="group" aria-label="Location">
        <Pick label="Kind" value={kind} onChange={(v) => onKind(v as TargetKind)}>
          {TargetKind.options.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </Pick>
        <Pick label="Day" value={String(draft.day)} onChange={(v) => write(withDay(cur, Number(v), event))}>
          {event.days.map((d) => (
            <option key={d.day} value={d.day}>
              {dayLabel(d.day, d.date)}
            </option>
          ))}
        </Pick>
        <Pick label="Zone" value={zone} loc="zone" invalid={bad === 'zone'} onChange={(v) => write(withZone(cur, v, model))}>
          <option value="">Choose</option>
          {!zoneKnown && <option value={zone}>{booth ? 'Corporate booths' : hallEnglish(zone)}</option>}
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.zones.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </optgroup>
          ))}
        </Pick>
        {!booth && hasRows && (
          <Pick label="Row" value={draft.row} loc="row" invalid={bad === 'row'} disabled={!zone && !draft.row} onChange={(v) => write({ ...cur, row: v })}>
            <option value="">{zone ? 'Choose' : 'Zone first'}</option>
            {!rowKnown && <option value={draft.row}>{rowLabel(draft.row)}</option>}
            {rows.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Pick>
        )}
        {(booth || hasRows) && (
          <label className="loc-item">
            <span className="loc-label">{booth ? 'Booth number' : 'Space number'}</span>
            <input
              className="input loc-num"
              data-loc="number"
              value={draft.num}
              onChange={(e) => setNum(e.target.value)}
              onBlur={settleZone}
              inputMode="numeric"
              placeholder={booth ? 'e.g. 1461' : 'e.g. 60'}
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={bad === 'number' || undefined}
            />
          </label>
        )}
        {!booth && hasRows && (
          <div className="loc-item">
            <span className="loc-label">a or b, if you know</span>
            <div className="seg tf-seg loc-half" role="group" aria-label="Side of the table">
              {HALVES.map((h) => (
                <button
                  key={h.value}
                  type="button"
                  aria-label={h.name}
                  aria-pressed={draft.half === h.value}
                  onClick={() => write({ ...cur, half: draft.half === h.value ? '' : h.value })}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div aria-live="polite">
        {problem ? (
          <div className={`tf-preview loc-status ${bad ? 'is-bad' : 'is-empty'}`} role={bad ? 'alert' : undefined}>
            {bad && (
              <div className="tf-pv-hint loc-bad">
                <IconWarn width={18} height={18} />
                {problem.missing ? 'Location is needed' : 'Check the location'}
              </div>
            )}
            <div className={bad ? 'loc-text' : 'tf-pv-hint'}>
              {mode === 'edit' && !where && !bad ? 'No location. ' : ''}
              {problem.text}
            </div>
          </div>
        ) : (
          resolved && <Ticket r={resolved} hint={hint} name={name} onUseName={onUseName} />
        )}
      </div>

      {showCode ? (
        <label className="loc-item">
          <span className="loc-label">{needsSpace(kind) ? 'Space code or booth' : 'Space code, booth or hall'}</span>
          <input
            className="input loc-num"
            data-loc="code"
            value={where}
            onChange={(e) => onCode(e.target.value)}
            placeholder="木東コ-60b"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-invalid={bad === 'code' || undefined}
          />
        </label>
      ) : (
        <button type="button" className="btn btn-plain loc-codebtn" onClick={() => setCodeOpen(true)}>
          Type or paste a code
        </button>
      )}
    </div>
  )
}

/** "Day 3 · Thu": short enough for half of a 375 px screen. */
function dayLabel(day: number, date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.UTC(y!, m! - 1, d)).getUTCDay()]
  return `Day ${day} · ${wd}`
}

/** A native <select> that looks like the app's inputs. */
function Pick({
  label,
  value,
  onChange,
  children,
  loc,
  invalid,
  disabled,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  children: ReactNode
  loc?: string
  invalid?: boolean
  disabled?: boolean
}) {
  return (
    <label className="loc-item">
      <span className="loc-label">{label}</span>
      <span className="loc-select">
        <select className="input" data-loc={loc} value={value} disabled={disabled} aria-invalid={invalid || undefined} onChange={(e) => onChange(e.target.value)}>
          {children}
        </select>
        <IconChevronDown width={18} height={18} strokeWidth={2.4} />
      </span>
    </label>
  )
}

/** The place the location resolves to: what will be saved. */
function Ticket({ r, hint, name, onUseName }: { r: Resolved; hint: string | null; name: string; onUseName: (n: string) => void }) {
  const { model, event, state } = useApp()
  const p = r.parsed
  if (!p) return null
  const booth = p.kind === 'booth' ? event.corporateBooths.find((b) => b.no === p.no) : undefined
  const dayOther = p.day != null && p.day !== state.settings.day
  return (
    <div className="tf-preview loc-status">
      <div className="tf-pv-code">
        <span className="tf-pv-arrow" aria-hidden>
          →
        </span>
        {p.kind === 'hall' ? hallEnglish(p.hall) : r.display}
      </div>
      <div className="tf-pv-line">
        {r.hall && <HallStamp hall={r.hall} />}
        {p.kind !== 'hall' && <span>{hallEnglish(r.hall)}</span>}
        {r.hall && model.halls.get(r.hall)?.floor === 4 && <span className="tf-pv-floor">4F</span>}
        <PrecisionTag precision={r.precision} />
      </div>
      {booth && (
        <div className="tf-pv-booth">
          <span>
            Booth list: <b>{booth.name}</b>
          </span>
          {!name.trim() && (
            <button type="button" className="btn btn-plain tf-usename" onClick={() => onUseName(booth.name)}>
              Use name
            </button>
          )}
        </div>
      )}
      {hint && <div className="tf-pv-warn">{hint}</div>}
      {dayOther && (
        <div className="tf-pv-warn">
          Day {p.day}: not the day you're viewing (Day {state.settings.day}).
        </div>
      )}
      {r.warnings.map((w) => (
        <div key={w} className="tf-pv-warn">
          {w}
        </div>
      ))}
      {r.precision !== 'space' && !hint && !r.warnings.length && <div className="tf-pv-sub">Shown on the map as an approximate area.</div>}
    </div>
  )
}

/** "Exact spot" (solid) vs "Approx." (dashed): DESIGN §1 honest precision. */
export function PrecisionTag({ precision }: { precision: Precision }) {
  if (precision === 'space')
    return (
      <span className="prec is-exact">
        <IconCheck width={12} height={12} strokeWidth={3} />
        Exact spot
      </span>
    )
  if (precision === 'none') return <span className="prec is-none">Not on map</span>
  return <span className="prec is-approx">~ {precision === 'block' ? 'Block' : 'Hall'} · approx.</span>
}
