// Quick add (P1.5): type a space code or booth number, see a live parse preview,
// save straight into My list (hand-added items default to picked, D10).
import { useMemo, useState } from 'react'
import { uniqueId } from '../data/merge'
import { resolveTarget } from '../data/resolve'
import { TargetItem, formatIssues } from '../data/schemas'
import { parseWhere } from '../data/spaceCode'
import { useApp } from '../store/store'
import { HelpButton } from '../ui/HelpButton'
import { IconStar } from '../ui/icons'
import { Avatar } from '../ui/Avatar'
import { Sheet } from '../ui/Sheet'
import './ListView.css'
import { TargetForm, type FormValues } from './TargetForm'

type Props = { onClose: () => void; onSaved: (id: string) => void }

const FORM_ID = 'qadd-form'

/** Mount only while open: the form state resets on every open. */
export function QuickAdd({ onClose, onSaved }: Props) {
  const { state, event, model, resolved, upsertTarget, patchTarget } = useApp()
  const [forceNew, setForceNew] = useState(false)
  const [values, setValues] = useState<FormValues>({ where: '', name: '', kind: 'circle', priority: 2, tags: [], notes: '' })
  const [kindTouched, setKindTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ids = useMemo(() => new Set(state.targets.map((t) => t.id)), [state.targets])
  // A code alone is enough: the name defaults to the canonical code (東コ-60b),
  // without the weekday prefix of the display form.
  const codeName = useMemo(() => {
    const w = values.where.trim()
    if (!w) return null
    const r = resolveTarget(TargetItem.parse({ id: 'preview', kind: 'other', name: 'preview', where: w }), model, state.layout)
    return r.parsed && r.display ? r.display.replace(/^[月火水木金土日](?=[東西南])/, '') : null
  }, [values.where, model, state.layout])

  // Is this spot already a known item (e.g. a researched candidate)? Adding a
  // nameless duplicate would lose its research, so offer to star that one.
  const existing = useMemo(() => {
    const w = values.where.trim()
    if (!w) return null
    const r = resolveTarget(TargetItem.parse({ id: 'preview', kind: 'other', name: 'preview', where: w }), model, state.layout)
    const p = r.parsed
    if (!p || !r.hall) return null
    const day = p.day ?? state.settings.day
    return (
      state.targets.find((t) => {
        if (t.day != null && t.day !== day) return false
        const o = resolved.get(t.id)
        const q = o?.parsed
        if (!o || !q || o.hall !== r.hall) return false
        if (p.kind === 'booth') return q.kind === 'booth' && q.no === p.no
        if (p.kind !== 'space' || q.kind !== 'space') return false
        if (q.block !== p.block || q.number !== p.number) return false
        // a and b are different circles; no half typed matches either
        return !p.half || !q.half || p.half === q.half || q.half === 'ab' || p.half === 'ab'
      }) ?? null
    )
  }, [values.where, model, state.layout, state.targets, state.settings.day, resolved])
  const useExisting = existing && !forceNew

  const starExisting = () => {
    if (!existing) return
    patchTarget(existing.id, { picked: true })
    onSaved(existing.id)
    onClose()
  }

  const change = (next: FormValues) => {
    setError(null)
    if (next.kind !== values.kind) setKindTouched(true)
    else if (!kindTouched && next.where !== values.where) {
      // A booth code means a corporate booth unless the user chose a kind.
      const isBooth = parseWhere(next.where, event.days)?.kind === 'booth'
      next = { ...next, kind: isBooth ? 'corporate' : 'circle' }
    }
    setValues(next)
  }

  const save = () => {
    const name = values.name.trim() || codeName || values.where.trim()
    if (!name) {
      setError('Type a space code or a name.')
      return
    }
    const where = values.where.trim() || null
    const parsed = parseWhere(where, event.days)
    const id = uniqueId(`${name} ${where ?? ''}`.trim(), ids)
    const res = TargetItem.safeParse({
      id,
      kind: values.kind,
      name,
      where,
      day: parsed?.day ?? state.settings.day,
      priority: values.priority,
      picked: true,
      tags: values.tags,
      notes: values.notes.trim(),
    })
    if (!res.success) {
      setError(formatIssues(res.error).join('; '))
      return
    }
    upsertTarget(res.data)
    onSaved(res.data.id)
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Add a circle"
      actions={<HelpButton topic="code" className="sheet-iconbtn" size={20} />}
      footer={
        useExisting ? (
          <button type="button" className="btn btn-primary" onClick={starExisting} disabled={existing.picked}>
            <IconStar filled width={18} height={18} />
            {existing.picked ? 'Already in My list' : `Add ${existing.name} to My list`}
          </button>
        ) : (
          <button type="submit" form={FORM_ID} className="btn btn-primary">
            <IconStar filled width={18} height={18} />
            Add to My list
          </button>
        )
      }
    >
      {useExisting && (
        <div className="qadd-existing" role="status">
          <div className="qadd-existing-head">
            <Avatar item={existing} size={34} />
            <div>
            <strong>{existing.name}</strong> is already at this spot
            <span className="qadd-existing-sub">{existing.picked ? ' · in My list' : ' · in Browse'}</span>
            </div>
          </div>
          <button type="button" className="btn btn-plain qadd-existing-new" onClick={() => setForceNew(true)}>
            Add as a new item anyway
          </button>
        </div>
      )}
      <TargetForm formId={FORM_ID} values={values} onChange={change} onSubmit={save} error={error} mode="add" namePlaceholder={codeName ?? undefined} />
    </Sheet>
  )
}
