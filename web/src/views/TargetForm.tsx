// Shared add/edit form for a target (QuickAdd and TargetSheet "Edit").
// Controlled: the parent owns the values and the save logic. X link first, then the
// location (LocationField: dropdowns and a number), then name and priority; tags and
// notes sit under "More options" (collapsed when adding).
// Not a <form>: Enter must never save, only the parent's Add/Save button does.
import { useEffect, useMemo, useRef, useState } from 'react'
import { cleanXName, findSpace, parseXUrl } from '../data/xLink'
import type { Priority, TargetKind } from '../data/schemas'
import { useApp } from '../store/store'
import { FILTER_TAGS, PRIORITY_LABEL } from '../ui/format'
import { IconChevronDown, IconWarn } from '../ui/Sheet'
import './ListView.css'
import './TargetForm.css'
import { LocationField } from './LocationField'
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
  values: FormValues
  onChange: (v: FormValues) => void
  error?: string | null
  /** The day a code without a day belongs to (default: the day in view). */
  day?: number
  /** Raise by one when a save is refused because of the location: the form says why and goes there. */
  whereAsk?: number
  /** 'add' collapses the extra options. */
  mode?: 'add' | 'edit'
  /** Shown when the name is left empty (add: the code becomes the name). */
  namePlaceholder?: string
}

const PRIORITIES: Priority[] = [1, 2, 3]

export function TargetForm({ values, onChange, error, day: itemDay, whereAsk = 0, mode = 'edit', namePlaceholder }: Props) {
  const { event, state } = useApp()
  const day = itemDay ?? state.settings.day
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => onChange({ ...values, [k]: v })
  // An X link pasted here belongs in the X field; a pasted X name ("せの@C109木曜東ウ33b")
  // holds both the space and the name.
  const changeWhere = (v: string) => {
    if (parseXUrl(v)) return onChange({ ...values, x: v.trim(), xHandle: null, where: '' })
    if (v.length - values.where.length > 3 && !values.name.trim()) {
      const hit = findSpace(v, event, day)
      const name = hit ? cleanXName(v) : ''
      if (hit && name) return onChange({ ...values, where: hit.where, name })
    }
    set('where', v)
  }
  const tagOptions = useMemo(() => [...new Set<string>([...FILTER_TAGS, ...values.tags])], [values.tags])
  const [moreOpen, setMoreOpen] = useState(mode === 'edit')
  const moreSummary = [values.tags.length ? `${values.tags.length} tag${values.tags.length === 1 ? '' : 's'}` : null, values.notes.trim() ? 'notes' : null]
    .filter(Boolean)
    .join(' · ')
  const errorRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [error])

  return (
    <div
      className="tf"
      role="group"
      // Enter (the keyboard's Done) in a one-line field only closes the keyboard.
      // 229 / isComposing: the Enter that confirms a Japanese conversion.
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return
        if (e.nativeEvent.isComposing || e.keyCode === 229) return
        e.preventDefault()
        e.target.blur()
      }}
    >
      <XField values={values} onChange={onChange} />

      <LocationField
        where={values.where}
        kind={values.kind}
        name={values.name}
        day={day}
        mode={mode}
        ask={whereAsk}
        onWhere={(w) => set('where', w)}
        onCode={changeWhere}
        onKind={(k) => set('kind', k)}
        onUseName={(n) => set('name', n)}
      />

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
        <p className="notice is-bad tf-error" role="alert" ref={errorRef}>
          <IconWarn />
          <span>{error}</span>
        </p>
      )}

      <button type="button" className="tf-more" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
        <span className="tf-more-label">More options</span>
        {!moreOpen && <span className="tf-more-sum">{moreSummary || 'Tags, notes'}</span>}
        <IconChevronDown className="tf-more-chev" width={18} height={18} strokeWidth={2.4} />
      </button>

      {moreOpen && (
        <div className="tf-moreopts">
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
    </div>
  )
}
