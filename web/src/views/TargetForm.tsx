// Shared add/edit form for a target (QuickAdd and TargetSheet "Edit").
// Controlled: the parent owns the values and the save logic. "Where" comes
// first with a big live parse preview (DATA_FORMAT §4); kind, tags and notes
// sit under "More options" (collapsed when adding).
import { useMemo, useState } from 'react'
import { cleanXName, findSpace, parseXUrl } from '../data/xLink'
import { resolveTarget, type Precision } from '../data/resolve'
import { TargetItem, TargetKind, type Priority } from '../data/schemas'
import { useApp } from '../store/store'
import { FILTER_TAGS, KIND_LABEL, PRIORITY_LABEL, hallEnglish } from '../ui/format'
import { HallStamp } from '../ui/HallStamp'
import { IconCheck, IconChevronDown, IconWarn } from '../ui/Sheet'
import './ListView.css'
import { XField } from './XField'

export type FormValues = {
  /** X link or @handle as typed; saved into the item's links. */
  x: string
  /** Account behind a post link that doesn't name it (x.com/i/status/...), once looked up. */
  xHandle: string | null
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
  /** 'add' collapses the extra options and focuses "Where". */
  mode?: 'add' | 'edit'
  /** Shown when the name is left empty (add: the code becomes the name). */
  namePlaceholder?: string
}

const PRIORITIES: Priority[] = [1, 2, 3]
const KINDS = TargetKind.options

export function TargetForm({ formId, values, onChange, onSubmit, error, mode = 'edit', namePlaceholder }: Props) {
  const { event, state } = useApp()
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => onChange({ ...values, [k]: v })
  // An X link pasted here belongs in the X field; a pasted X name ("せの@C109木曜東ウ33b")
  // holds both the space and the name.
  const changeWhere = (v: string) => {
    if (parseXUrl(v)) return onChange({ ...values, x: v.trim(), xHandle: null, where: '' })
    if (v.length - values.where.length > 3 && !values.name.trim()) {
      const hit = findSpace(v, event, state.settings.day)
      const name = hit ? cleanXName(v) : ''
      if (hit && name) return onChange({ ...values, where: hit.where, name })
    }
    set('where', v)
  }
  const tagOptions = useMemo(() => [...new Set<string>([...FILTER_TAGS, ...values.tags])], [values.tags])
  const [moreOpen, setMoreOpen] = useState(mode === 'edit')
  const moreSummary = [KIND_LABEL[values.kind], values.tags.length ? `${values.tags.length} tag${values.tags.length === 1 ? '' : 's'}` : null, values.notes.trim() ? 'notes' : null]
    .filter(Boolean)
    .join(' · ')

  return (
    <form
      id={formId}
      className="tf"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <XField values={values} onChange={onChange} />

      <label className="tf-field">
        <span className="sh-cap">
          Where
          {mode === 'add' && <span className="tf-optional">Optional</span>}
        </span>
        <input
          className="input tf-where"
          value={values.where}
          onChange={(e) => changeWhere(e.target.value)}
          placeholder="木東コ-60b"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="next"
          autoFocus={mode === 'add'}
        />
      </label>
      <WherePreview where={values.where} name={values.name} onUseName={(n) => set('name', n)} />

      <label className="tf-field">
        <span className="sh-cap">
          Name
          {mode === 'add' && <span className="tf-optional">Optional</span>}
        </span>
        <input
          className="input tf-input"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder={namePlaceholder ?? (mode === 'add' ? 'Circle, company or cosplayer' : 'Name')}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={error ? true : undefined}
        />
      </label>

      <div className="tf-field">
        <span className="sh-cap">Priority</span>
        <div className="seg tf-seg" role="group" aria-label="Priority">
          {PRIORITIES.map((p) => (
            <button key={p} type="button" aria-pressed={values.priority === p} onClick={() => set('priority', p)}>
              <span className={`dot dot-${p}`} aria-hidden />
              {PRIORITY_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="notice is-bad tf-error" role="alert">
          <IconWarn />
          <span>{error}</span>
        </p>
      )}

      <button type="button" className="tf-more" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
        <span className="tf-more-label">More options</span>
        {!moreOpen && <span className="tf-more-sum">{moreSummary}</span>}
        <IconChevronDown className="tf-more-chev" width={18} height={18} strokeWidth={2.4} />
      </button>

      {moreOpen && (
        <div className="tf-moreopts">
          <div className="tf-field">
            <span className="sh-cap">Kind</span>
            <div className="lv-chipwrap" role="radiogroup" aria-label="Kind">
              {KINDS.map((k) => (
                <button key={k} type="button" className="chip" role="radio" aria-checked={values.kind === k} onClick={() => set('kind', k)}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
          </div>

          <div className="tf-field">
            <span className="sh-cap">Tags</span>
            <div className="lv-chipwrap">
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

          <label className="tf-field">
            <span className="sh-cap">Notes</span>
            <textarea className="input tf-notes" value={values.notes} onChange={(e) => set('notes', e.target.value)} rows={3} placeholder="What to buy, budget, who goes" />
          </label>
        </div>
      )}
    </form>
  )
}

/** Big live parse preview under "Where". */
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
    return (
      <div className="tf-preview is-empty" aria-live="polite">
        <div className="tf-pv-hint">Type a space code, booth or hall</div>
        <div className="tf-pv-examples">木東コ-60b · 東A-05ab · 企業1461 · 西4</div>
      </div>
    )
  }
  if (!preview.parsed) {
    return (
      <div className="tf-preview is-bad" aria-live="polite">
        <div className="tf-pv-hint">Can't read “{where.trim()}”</div>
        <div className="tf-pv-examples">Try a form like 木東コ-60b or 企業1461. You can still save it as a note.</div>
      </div>
    )
  }
  const p = preview.parsed
  const floor4 = preview.hall ? model.halls.get(preview.hall)?.floor === 4 : false
  const booth = p.kind === 'booth' ? event.corporateBooths.find((b) => b.no === p.no) : undefined
  const dayOther = p.day != null && p.day !== state.settings.day
  const exact = preview.precision === 'space'
  return (
    <div className="tf-preview" aria-live="polite">
      <div className="tf-pv-code">
        <span className="tf-pv-arrow" aria-hidden>
          →
        </span>
        {preview.display}
      </div>
      <div className="tf-pv-line">
        {preview.hall && <HallStamp hall={preview.hall} />}
        <span>{hallEnglish(preview.hall)}</span>
        {floor4 && <span className="tf-pv-floor">4F</span>}
        <PrecisionTag precision={preview.precision} />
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
      {dayOther && <div className="tf-pv-warn">Day {p.day}: not the day you're viewing (Day {state.settings.day}).</div>}
      {preview.warnings.map((w) => (
        <div key={w} className="tf-pv-warn">
          {w}
        </div>
      ))}
      {!exact && !preview.warnings.length && <div className="tf-pv-sub">Shown on the map as an approximate area.</div>}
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
