// Shared add/edit form for a target (QuickAdd and TargetSheet "Edit").
// Controlled: the parent owns the values and the save logic; the form shows a
// live parse preview of "Where" (DATA_FORMAT §4) as the user types.
import { useMemo } from 'react'
import { resolveTarget } from '../data/resolve'
import { TargetItem, TargetKind, type Priority } from '../data/schemas'
import { useApp } from '../store/store'
import { FILTER_TAGS, KIND_LABEL, PRECISION_LABEL, PRIORITY_LABEL, hallLong } from '../ui/format'
import './ListView.css'

export type FormValues = {
  where: string
  name: string
  kind: TargetKind
  priority: Priority
  tags: string[]
  notes: string
}

type Props = {
  /** DOM id of the <form>, so a pinned footer button can submit it (form=...). */
  formId: string
  values: FormValues
  onChange: (v: FormValues) => void
  onSubmit: () => void
  error?: string | null
}

const PRIORITIES: Priority[] = [1, 2, 3]
const KINDS = TargetKind.options

export function TargetForm({ formId, values, onChange, onSubmit, error }: Props) {
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => onChange({ ...values, [k]: v })
  const tagOptions = useMemo(() => [...new Set<string>([...FILTER_TAGS, ...values.tags])], [values.tags])

  return (
    <form
      id={formId}
      className="tform"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <label className="field">
        <span>Where</span>
        <input
          className="input mono"
          value={values.where}
          onChange={(e) => set('where', e.target.value)}
          placeholder="木東コ-60b · 企業1461 · 西4"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="next"
        />
      </label>
      <WherePreview where={values.where} name={values.name} onUseName={(n) => set('name', n)} />

      <label className="field">
        <span>Name (required)</span>
        <input
          className="input"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="Circle, company or cosplayer"
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={error ? true : undefined}
        />
      </label>

      <div className="field">
        <span>Priority</span>
        <div className="seg" role="group" aria-label="Priority">
          {PRIORITIES.map((p) => (
            <button key={p} type="button" aria-pressed={values.priority === p} onClick={() => set('priority', p)}>
              {PRIORITY_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Kind</span>
        <select className="input" value={values.kind} onChange={(e) => set('kind', e.target.value as TargetKind)}>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
      </label>

      <div className="field">
        <span>Tags</span>
        <div className="tform-tags">
          {tagOptions.map((tag) => {
            const on = values.tags.includes(tag)
            return (
              <button
                key={tag}
                type="button"
                className="chip"
                aria-pressed={on}
                onClick={() => set('tags', on ? values.tags.filter((x) => x !== tag) : [...values.tags, tag])}
              >
                {tag}
              </button>
            )
          })}
        </div>
      </div>

      <label className="field">
        <span>Notes</span>
        <textarea className="input" value={values.notes} onChange={(e) => set('notes', e.target.value)} rows={3} />
      </label>

      {error && (
        <p className="tform-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

/** Live parse preview under "Where". */
function WherePreview({ where, name, onUseName }: { where: string; name: string; onUseName: (n: string) => void }) {
  const { model, event, state } = useApp()
  const layout = state.layout
  const preview = useMemo(() => {
    const w = where.trim()
    if (!w) return null
    // A throwaway item: only `where` matters to the resolver.
    const tmp = TargetItem.parse({ id: 'preview', kind: 'other', name: 'preview', where: w })
    return resolveTarget(tmp, model, layout)
  }, [where, model, layout])

  if (!preview) {
    return <p className="tform-hint faint small">e.g. 木東コ-60b · 東ア01ab · 東A-05ab · 企業1461 · 西4</p>
  }
  if (!preview.parsed) {
    return (
      <p className="tform-preview tform-bad small" aria-live="polite">
        Couldn't read this. Try a form like 木東コ-60b or 企業1461.
      </p>
    )
  }
  const p = preview.parsed
  const floor4 = preview.hall ? model.halls.get(preview.hall)?.floor === 4 : false
  const booth = p.kind === 'booth' ? event.corporateBooths.find((b) => b.no === p.no) : undefined
  const dayOther = p.day != null && p.day !== state.settings.day
  return (
    <div className="tform-preview small" aria-live="polite">
      <div>
        → <b className="mono">{preview.display}</b> · {preview.hall ? hallLong(preview.hall) : 'hall unknown'}
        {floor4 ? ' · 4F' : ''} · {PRECISION_LABEL[preview.precision]}
      </div>
      {booth && (
        <div className="tform-booth">
          <span className="muted">Booth list: {booth.name}</span>
          {!name.trim() && (
            <button type="button" className="chip" onClick={() => onUseName(booth.name)}>
              Use name
            </button>
          )}
        </div>
      )}
      {dayOther && <div className="tform-warn">Day {p.day}: not the day you're viewing (Day {state.settings.day}).</div>}
      {preview.warnings.map((w) => (
        <div key={w} className="tform-warn">
          ⚠ {w}
        </div>
      ))}
    </div>
  )
}
