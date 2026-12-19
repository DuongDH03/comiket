// Target detail sheet, rendered once at app level; shown while state.openTargetId
// is set (from the list or a map marker). Big status buttons sit in the pinned
// footer so they stay under the thumb.
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Resolved } from '../data/resolve'
import { TargetItem, formatIssues, type Confidence, type Priority, type TargetStatus } from '../data/schemas'
import { parseWhere } from '../data/spaceCode'
import { useApp } from '../store/store'
import { CONFIDENCE_LABEL, KIND_LABEL, PRECISION_LABEL, PRIORITY_LABEL, STATUS_LABEL, hallLong, nowInTokyo } from '../ui/format'
import { IconExternal, IconLocate, IconPin, IconStar } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import './ListView.css'
import { TargetForm, type FormValues } from './TargetForm'

export function TargetSheet() {
  const { state, resolved, openTarget } = useApp()
  const close = useCallback(() => openTarget(null), [openTarget])
  const t = state.openTargetId ? state.targets.find((x) => x.id === state.openTargetId) : undefined
  if (!t) return null
  // key: edit/confirm state resets when another target opens.
  return <TargetSheetBody key={t.id} t={t} r={resolved.get(t.id)} onClose={close} />
}

const PRIORITIES: Priority[] = [1, 2, 3]
const STATUSES: { s: TargetStatus; label: string }[] = [
  { s: 'got', label: 'Got it' },
  { s: 'soldout', label: 'Sold out' },
  { s: 'skipped', label: 'Skip' },
  { s: 'todo', label: 'To do' },
]
const CONF_PILL: Record<Confidence, string> = {
  confirmed: 'pill pill-ok',
  likely: 'pill',
  reported: 'pill pill-warn',
  unverified: 'pill pill-bad',
}
const STATUS_PILL: Record<TargetStatus, string> = {
  todo: 'pill',
  got: 'pill pill-ok',
  soldout: 'pill pill-bad',
  skipped: 'pill',
}

function host(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

function TargetSheetBody({ t, r, onClose }: { t: TargetItem; r: Resolved | undefined; onClose: () => void }) {
  const { model, event, patchTarget, upsertTarget, deleteTarget, navigate, setManualPos } = useApp()
  const [editing, setEditing] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [hereSet, setHereSet] = useState(false)
  const [form, setForm] = useState<FormValues | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const now = nowInTokyo()
  // Stable: Sheet re-focuses its panel whenever onClose changes identity.
  const cancelEdit = useCallback(() => setEditing(false), [])

  useEffect(() => {
    if (!hereSet) return
    const id = setTimeout(() => setHereSet(false), 2500)
    return () => clearTimeout(id)
  }, [hereSet])

  const hall = r?.hall ?? null
  const hallInfo = hall ? model.halls.get(hall) : undefined
  const times = useMemo(() => [...t.times].sort((a, b) => a.start.localeCompare(b.start)), [t.times])
  const nextIdx = times.findIndex((x) => (x.end ?? x.start) >= now)

  const startEdit = () => {
    setForm({ where: t.where ?? '', name: t.name, kind: t.kind, priority: t.priority, tags: [...t.tags], notes: t.notes })
    setFormError(null)
    setEditing(true)
  }
  const saveEdit = () => {
    if (!form) return
    const name = form.name.trim()
    if (!name) {
      setFormError('Name is required.')
      return
    }
    const where = form.where.trim() || null
    const parsed = parseWhere(where, event.days)
    const res = TargetItem.safeParse({
      ...t,
      name,
      where,
      kind: form.kind,
      priority: form.priority,
      tags: form.tags,
      notes: form.notes.trim(),
      day: parsed?.day ?? t.day,
    })
    if (!res.success) {
      setFormError(formatIssues(res.error).join('; '))
      return
    }
    upsertTarget(res.data)
    setEditing(false)
  }

  if (editing && form) {
    const formId = `tsheet-edit-${t.id}`
    return (
      <Sheet
        open
        onClose={cancelEdit}
        title="Edit"
        footer={
          <div className="tsheet tsheet-foot-row">
            <button type="button" className="btn" onClick={cancelEdit}>
              Cancel
            </button>
            <button type="submit" form={formId} className="btn btn-primary">
              Save
            </button>
          </div>
        }
      >
        <div className="tsheet">
          <TargetForm
            formId={formId}
            values={form}
            onChange={(v) => {
              setFormError(null)
              setForm(v)
            }}
            onSubmit={saveEdit}
            error={formError}
          />
        </div>
      </Sheet>
    )
  }

  const canHere = !!r?.xy
  const imHere = () => {
    if (!r?.xy) return
    setManualPos({ xy: r.xy, floor: hallInfo?.floor ?? 1, hall, label: r.display || t.name, ts: Date.now() })
    setHereSet(true)
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={
        <div className="tsheet tsheet-title">
          <div className="tsheet-name">{t.name}</div>
          {t.nameAlt && <div className="tsheet-alt">{t.nameAlt}</div>}
        </div>
      }
      footer={
        <div className="tsheet tsheet-foot">
          <div className="tsheet-status" role="group" aria-label="Status">
            {STATUSES.map(({ s, label }) => (
              <button
                key={s}
                type="button"
                className={`btn tsheet-st tsheet-st-${s}`}
                aria-pressed={t.status === s}
                onClick={() => patchTarget(t.id, { status: s })}
              >
                {s === 'got' && '✓ '}
                {label}
              </button>
            ))}
          </div>
          <div className="tsheet-actions">
            <button
              type="button"
              className={`btn tsheet-pick${t.picked ? ' is-on' : ''}`}
              aria-pressed={t.picked}
              onClick={() => patchTarget(t.id, { picked: !t.picked })}
            >
              <IconStar filled={t.picked} width={20} height={20} />
              {t.picked ? 'In My list' : 'My list'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                navigate('map', { targetId: t.id })
                onClose()
              }}
            >
              <IconPin width={20} height={20} />
              Map
            </button>
            <button type="button" className="btn" disabled={!canHere} onClick={imHere} title={canHere ? undefined : 'Location unknown'}>
              <IconLocate width={20} height={20} />
              {hereSet ? 'Set ✓' : "I'm here"}
            </button>
          </div>
        </div>
      }
    >
      <div className="tsheet">
        <div className="tsheet-meta small">
          <span className="pill">{KIND_LABEL[t.kind]}</span>
          <span className={STATUS_PILL[t.status]}>{STATUS_LABEL[t.status]}</span>
          {t.author && <span className="muted">by {t.author}</span>}
        </div>

        <section className="tsheet-where card">
          <div className="tsheet-code mono">{r?.display || t.where || 'No location'}</div>
          <div className="small">
            {hall ? hallLong(hall) : 'Hall unknown'}
            {hallInfo?.floor === 4 && <span className="pill tsheet-floor">4F</span>}
            {r && <span className="muted"> · {PRECISION_LABEL[r.precision]}</span>}
          </div>
          {r?.warnings.map((w) => (
            <div key={w} className="tsheet-warn small">
              ⚠ {w}
            </div>
          ))}
        </section>

        <div className="field">
          <span>Priority</span>
          <div className="seg" role="group" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <button key={p} type="button" aria-pressed={t.priority === p} onClick={() => patchTarget(t.id, { priority: p })}>
                {PRIORITY_LABEL[p]}
              </button>
            ))}
          </div>
        </div>

        {t.tags.length > 0 && (
          <div className="tsheet-tags">
            {t.tags.map((tag) => (
              <span key={tag} className="pill">
                {tag}
              </span>
            ))}
          </div>
        )}

        {times.length > 0 && (
          <section className="tsheet-sec">
            <h3>Times (JST)</h3>
            <ul className="tsheet-times">
              {times.map((x, i) => (
                <li key={`${x.start}-${i}`} className={i === nextIdx ? 'is-next' : i < nextIdx || nextIdx < 0 ? 'is-past' : undefined}>
                  <span className="mono">
                    {x.start}
                    {x.end ? `–${x.end}` : ''}
                  </span>
                  {x.label && <span className="tsheet-tlabel">{x.label}</span>}
                  {i === nextIdx && <span className="pill pill-warn">next</span>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {t.notes && (
          <section className="tsheet-sec">
            <h3>Notes</h3>
            <p className="tsheet-notes">{t.notes}</p>
          </section>
        )}

        {t.links.length > 0 && (
          <section className="tsheet-sec">
            <h3>Links</h3>
            <ul className="tsheet-links">
              {t.links.map((u) => (
                <li key={u}>
                  <a href={u} target="_blank" rel="noopener noreferrer">
                    {host(u)}
                    <IconExternal width={14} height={14} />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {t.source && (
          <section className="tsheet-sec">
            <h3>Source</h3>
            <div className="tsheet-meta small">
              <span className={CONF_PILL[t.source.confidence]}>{CONFIDENCE_LABEL[t.source.confidence]}</span>
              {t.source.checkedOn && <span className="muted">checked {t.source.checkedOn}</span>}
            </div>
            {t.source.urls.length > 0 && (
              <ul className="tsheet-links small">
                {t.source.urls.map((u) => (
                  <li key={u}>
                    <a href={u} target="_blank" rel="noopener noreferrer">
                      {host(u)}
                      <IconExternal width={12} height={12} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <div className="tsheet-manage">
          {confirmDel ? (
            <div className="tsheet-confirm">
              <p>Delete “{t.name}”? This can't be undone (re-importing a list brings seed items back).</p>
              <div className="btn-row">
                <button type="button" className="btn" onClick={() => setConfirmDel(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-danger" onClick={() => deleteTarget(t.id)}>
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="btn-row">
              <button type="button" className="btn" onClick={startEdit}>
                Edit
              </button>
              <button type="button" className="btn btn-danger" onClick={() => setConfirmDel(true)}>
                Delete…
              </button>
            </div>
          )}
        </div>
      </div>
    </Sheet>
  )
}
