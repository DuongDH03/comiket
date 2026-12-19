// Quick add (P1.5): type a space code or booth number, see a live parse preview,
// save straight into My list (hand-added items default to picked, D10).
import { useMemo, useState } from 'react'
import { uniqueId } from '../data/merge'
import { TargetItem, formatIssues } from '../data/schemas'
import { parseWhere } from '../data/spaceCode'
import { useApp } from '../store/store'
import { Sheet } from '../ui/Sheet'
import './ListView.css'
import { TargetForm, type FormValues } from './TargetForm'

type Props = { onClose: () => void; onSaved: (id: string) => void }

const FORM_ID = 'qadd-form'

/** Mount only while open: the form state resets on every open. */
export function QuickAdd({ onClose, onSaved }: Props) {
  const { state, event, upsertTarget } = useApp()
  const [values, setValues] = useState<FormValues>({ where: '', name: '', kind: 'circle', priority: 2, tags: [], notes: '' })
  const [kindTouched, setKindTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ids = useMemo(() => new Set(state.targets.map((t) => t.id)), [state.targets])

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
    const name = values.name.trim()
    if (!name) {
      setError('Give it a name (you can change it later).')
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
      title="Add to My list"
      footer={
        <div className="qadd qadd-foot">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary">
            Add ★
          </button>
        </div>
      }
    >
      <div className="qadd">
        <TargetForm formId={FORM_ID} values={values} onChange={change} onSubmit={save} error={error} />
      </div>
    </Sheet>
  )
}
