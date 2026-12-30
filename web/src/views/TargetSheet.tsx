// Target detail sheet, rendered once at app level; shown while state.openTargetId
// is set (from the list or a map marker). Hierarchy: name → where card → times,
// notes, links → source (quiet). Status and tools sit in the pinned footer, under
// the thumb.
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Resolved } from '../data/resolve'
import { TargetItem, formatIssues, type Priority, type TargetStatus } from '../data/schemas'
import { parseWhere } from '../data/spaceCode'
import { whereProblem } from '../data/wherePick'
import { useApp } from '../store/store'
import { Avatar, useProfile } from '../ui/Avatar'
import { CONFIDENCE_LABEL, KIND_LABEL, PRIORITY_LABEL, STATUS_LABEL, hallEnglish, clockForDay, todayInTokyo } from '../ui/format'
import { HallStamp } from '../ui/HallStamp'
import { IconExternal, IconLocate, IconPin, IconStar } from '../ui/icons'
import { ActionSheet, IconCheck, IconChevronRight, IconClose, IconEllipsis, IconPencil, IconTrash, IconUndo, Sheet } from '../ui/Sheet'
import './ListView.css'
import { handleOf } from '../data/avatars'
import { linksWithX, parseXRef } from '../data/xLink'
import { PrecisionTag } from './LocationField'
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
const zoneOf = (hall: string | null) => (hall ? ({ E: 'east', W: 'west', S: 'south' }[hall[0] ?? ''] ?? 'none') : 'none')

function host(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

function TargetSheetBody({ t, r, onClose }: { t: TargetItem; r: Resolved | undefined; onClose: () => void }) {
  const { state, model, event, patchTarget, upsertTarget, deleteTarget, navigate, setManualPos, arriveAt } = useApp()
  const [editing, setEditing] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [menu, setMenu] = useState(false)
  const [hereSet, setHereSet] = useState(false)
  const [form, setForm] = useState<FormValues | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [whereAsk, setWhereAsk] = useState(0)
  const dayDate = event.days.find((d) => d.day === t.day)?.date
  const now = clockForDay(dayDate)
  const onTheDay = dayDate === todayInTokyo()
  const profile = useProfile(t)
  // Circles often put their space in their X display name; show it unless it's just the name.
  const xName = profile?.xName && profile.xName.trim() !== t.name.trim() ? profile.xName.trim() : null
  // Stable: Sheet keeps onClose in a ref, but keep identities calm anyway.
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

  const xHandle = handleOf(t)
  const startEdit = () => {
    setForm({ x: xHandle ? `@${xHandle}` : '', xHandle: null, where: t.where ?? '', name: t.name, kind: t.kind, priority: t.priority, tags: [...t.tags], notes: t.notes })
    setFormError(null)
    setWhereAsk(0)
    setEditing(true)
  }
  const saveEdit = () => {
    if (!form) return
    const name = form.name.trim()
    if (!name) {
      setFormError('Name is required.')
      return
    }
    if (form.x.trim() && !parseXRef(form.x)) {
      setFormError("The X link can't be read. Fix it or clear it.")
      return
    }
    const where = form.where.trim() || null
    // A location can be changed but not removed or left half done. An item that never
    // had one (or has an old free-text one) can still be edited without touching it.
    const moved = where !== (t.where?.trim() || null)
    if (moved && whereProblem(where ?? '', form.kind, model, state.layout)) {
      setWhereAsk((n) => n + 1)
      return
    }
    const parsed = parseWhere(where, event.days)
    const res = TargetItem.safeParse({
      ...t,
      name,
      where,
      hall: moved ? null : t.hall, // the old hall says nothing about a new place
      kind: form.kind,
      priority: form.priority,
      tags: form.tags,
      notes: form.notes.trim(),
      links: linksWithX(t.links, form.x, form.xHandle),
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
    return (
      <Sheet
        open
        onClose={cancelEdit}
        title="Edit"
        subtitle={t.name}
        footer={
          <>
            <button type="button" className="btn" onClick={cancelEdit}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={saveEdit}>
              Save
            </button>
          </>
        }
      >
        <TargetForm
          values={form}
          onChange={(v) => {
            setFormError(null)
            setForm(v)
          }}
          error={formError}
          day={t.day ?? undefined}
          whereAsk={whereAsk}
          mode="edit"
        />
      </Sheet>
    )
  }

  const canHere = !!r?.xy
  const imHere = () => {
    if (!r?.xy) return
    setManualPos({ xy: r.xy, floor: hallInfo?.floor ?? 1, hall, label: r.display || t.name, ts: Date.now() })
    setHereSet(true)
  }
  const setStatus = (s: TargetStatus) => {
    patchTarget(t.id, { status: s })
    if (s === 'got') arriveAt(t.id) // you're standing there now
  }
  const isTodo = t.status === 'todo'

  return (
    <>
    <Sheet
      open
      onClose={onClose}
      label={t.name}
      title={
        <div className="ts-head">
          <span className={`ts-head-av prio-${t.priority}`} role="img" aria-label={PRIORITY_LABEL[t.priority]}>
            <Avatar item={t} size={56} />
          </span>
          <div className="ts-head-text">
            <div>{t.name}</div>
            {(t.nameAlt || t.author) && (
              <div className="sheet-subtitle">{[t.nameAlt, t.author && `by ${t.author}`].filter(Boolean).join(' · ')}</div>
            )}
            {xName && (
              <div className="ts-xname">
                On X: <b>{xName}</b>
              </div>
            )}
          </div>
        </div>
      }
      medium
      footer={
        <div className="ts-status" role="group" aria-label="Status">
          {isTodo ? (
            <button type="button" className="btn btn-primary ts-got" onClick={() => setStatus('got')}>
              <IconCheck width={20} height={20} strokeWidth={2.8} />
              Got it
            </button>
          ) : (
            <>
              <div className={`ts-state is-${t.status}`} role="status">
                {(t.status === 'got' || t.status === 'soldout') && (
                  <span className="ts-state-mark" aria-hidden>
                    {t.status === 'got' ? <IconCheck width={17} height={17} strokeWidth={3.2} /> : <IconClose width={14} height={14} strokeWidth={3.2} />}
                  </span>
                )}
                {STATUS_LABEL[t.status]}
              </div>
              <button type="button" className="btn ts-undo" onClick={() => setStatus('todo')}>
                <IconUndo width={18} height={18} />
                Undo
              </button>
            </>
          )}
          <button type="button" className="btn ts-more" aria-label="More actions" aria-haspopup="dialog" onClick={() => setMenu(true)}>
            <IconEllipsis width={22} height={22} />
          </button>
        </div>
      }
    >
      <div className="ts">
        <section className={`ts-where zone-${zoneOf(hall)}${r && r.precision !== 'space' ? ' is-approx' : ''}`} aria-label="Where">
          <div className="ts-where-code">{r?.display || t.where || 'No location'}</div>
          <div className="ts-where-line">
            {hall && <HallStamp hall={hall} />}
            <span>{hallEnglish(hall)}</span>
            {hallInfo?.floor === 4 && <span className="tf-pv-floor">4F</span>}
            {r && <PrecisionTag precision={r.precision} />}
          </div>
          {r?.warnings.map((w) => (
            <div key={w} className="ts-where-warn">
              {w}
            </div>
          ))}
        </section>

        <div className="ts-tools">
          <button
            type="button"
            className={`ts-tool${t.picked ? ' is-on' : ''}`}
            aria-pressed={t.picked}
            onClick={() => patchTarget(t.id, { picked: !t.picked })}
          >
            <IconStar filled={t.picked} width={22} height={22} />
            <span>{t.picked ? 'In My list' : 'Add to list'}</span>
          </button>
          <button
            type="button"
            className="ts-tool"
            onClick={() => {
              navigate('map', { targetId: t.id })
              onClose()
            }}
          >
            <IconPin width={22} height={22} />
            <span>Map</span>
          </button>
          <button type="button" className={`ts-tool${hereSet ? ' is-on' : ''}`} disabled={!canHere} onClick={imHere}>
            {hereSet ? <IconCheck width={22} height={22} strokeWidth={2.6} /> : <IconLocate width={22} height={22} />}
            <span>{hereSet ? 'Position set' : canHere ? "I'm here" : 'No position'}</span>
          </button>
        </div>

        <section className="sh-sec">
          <h3 className="sh-cap">Priority</h3>
          <div className="seg tf-seg" role="group" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <button key={p} type="button" aria-pressed={t.priority === p} onClick={() => patchTarget(t.id, { priority: p })}>
                <span className={`dot dot-${p}`} aria-hidden />
                {PRIORITY_LABEL[p]}
              </button>
            ))}
          </div>
        </section>

        {times.length > 0 && (
          <section className="sh-sec">
            <h3 className="sh-cap">Times · JST</h3>
            <ul className="ts-times">
              {times.map((x, i) => (
                <li key={`${x.start}-${i}`} className={i === nextIdx ? 'is-next' : i < nextIdx || nextIdx < 0 ? 'is-past' : undefined}>
                  <span className="ts-time">
                    {x.start}
                    {x.end ? `–${x.end}` : ''}
                  </span>
                  <span className="ts-tlabel">{x.label}</span>
                  {onTheDay && i === nextIdx && <span className="pill ts-next">Next</span>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {t.notes && (
          <section className="sh-sec">
            <h3 className="sh-cap">Notes</h3>
            <p className="sh-text">{t.notes}</p>
          </section>
        )}

        <section className="sh-sec">
          <h3 className="sh-cap">Details</h3>
          <div className="ts-pills">
            <span className="pill">{KIND_LABEL[t.kind]}</span>
            {t.tags.map((tag) => (
              <span key={tag} className="pill">
                {tag}
              </span>
            ))}
          </div>
        </section>

        {t.links.length > 0 && (
          <section className="sh-sec">
            <h3 className="sh-cap">Links</h3>
            <div className="grp">
              {t.links.map((u) => (
                <a key={u} className="grp-row ts-link" href={u} target="_blank" rel="noopener noreferrer">
                  <span className="grp-main">{host(u)}</span>
                  <IconExternal className="grp-chev" />
                </a>
              ))}
            </div>
          </section>
        )}

        {t.source && (
          <section className="sh-sec ts-source">
            <h3 className="sh-cap">Source</h3>
            <div className="ts-source-line">
              <span className={`ts-conf is-${t.source.confidence}`}>
                <span className="dot" aria-hidden />
                {CONFIDENCE_LABEL[t.source.confidence]}
              </span>
              {t.source.checkedOn && <span>checked {t.source.checkedOn}</span>}
            </div>
            {t.source.urls.length > 0 && (
              <div className="ts-source-links">
                {t.source.urls.map((u) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                    {host(u)}
                    <IconExternal width={12} height={12} />
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

      </div>
    </Sheet>

      <ActionSheet
        open={menu}
        onClose={() => setMenu(false)}
        title={t.name}
        actions={[
          ...(t.status !== 'soldout'
            ? [{ label: 'Sold out', detail: 'Moves it to Done', icon: <IconClose />, onSelect: () => setStatus('soldout') }]
            : []),
          ...(t.status !== 'skipped' ? [{ label: 'Skip', detail: 'Moves it to Done', icon: <IconChevronRight />, onSelect: () => setStatus('skipped') }] : []),
          ...(t.status !== 'todo' ? [{ label: 'Back to to-do', icon: <IconUndo />, onSelect: () => setStatus('todo') }] : []),
          { label: 'Edit details', icon: <IconPencil />, onSelect: startEdit },
          { label: 'Delete…', icon: <IconTrash />, destructive: true, onSelect: () => setConfirmDel(true) },
        ]}
      />
      <ActionSheet
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title={`Delete “${t.name}”? This can't be undone. Re-importing a list brings seed items back.`}
        actions={[{ label: 'Delete', icon: <IconTrash />, destructive: true, onSelect: () => deleteTarget(t.id) }]}
      />
    </>
  )
}
