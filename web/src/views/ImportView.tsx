// Import / Export (ARCHITECTURE "Screens" 3): bundled candidate lists, files and
// pasted text in (preview -> apply), and the list/layout out as a file or text.
// Every browser API here (share, clipboard, file reading) is feature-detected
// and wrapped: iOS Safari and Android Chrome differ a lot.
import { useMemo, useState, type ChangeEvent } from 'react'
import { seeds, type SeedInfo } from '../data/bundled'
import {
  buildTargetsFile,
  detectImport,
  exportFilename,
  layoutSummary,
  LINE_TEXT_LIMIT,
  selectForExport,
  serializeLayout,
  serializeTargets,
  type ExportScope,
} from '../data/exportFile'
import { mergeTargets, personalFields, type MergeMode, type MergeReport } from '../data/merge'
import type { LayoutFile, TargetItem } from '../data/schemas'
import { useApp } from '../store/store'
import { hallName } from '../ui/format'
import { Sheet } from '../ui/Sheet'
import './ImportSettings.css'

type Origin = 'seed' | 'file' | 'csv-simple' | 'csv-webcatalog'

type Pending =
  | { kind: 'targets'; origin: Origin; label: string; items: TargetItem[]; warnings: string[]; errors: string[]; exportedAt?: string | null }
  | { kind: 'layout'; label: string; source: string; layout: LayoutFile; warnings: string[] }

type Done = { kind: 'targets'; origin: Origin; report: MergeReport } | { kind: 'layout'; label: string }

type ImportError = { label: string; message: string; issues: string[] }

const MAX_FILE_BYTES = 10 * 1024 * 1024

const FIELD_LABEL: Partial<Record<keyof TargetItem, string>> = {
  where: 'place',
  picked: 'My list',
  status: 'tick',
  nameAlt: 'alt name',
  budgetYen: 'budget',
}
const fieldLabel = (f: string) => FIELD_LABEL[f as keyof TargetItem] ?? f

const ORIGIN_LABEL: Record<Origin, string> = {
  seed: 'Bundled candidate list',
  file: 'targets/1 file',
  'csv-simple': 'CSV (simple)',
  'csv-webcatalog': 'Webカタログ CSV, beta (field order unverified)',
}

// ---------------------------------------------------------------------------
// Browser plumbing.

type ShareResult = 'shared' | 'cancelled' | 'downloaded' | 'failed'

/** Saves a file via an object URL. Returns false if the browser refused. */
function downloadText(text: string, filename: string): boolean {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.rel = 'noopener'
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return true
  } catch {
    return false
  }
}

/**
 * Share sheet with a File when the platform supports it (iOS: AirDrop, LINE,
 * Files), otherwise download. Chrome on Android only shares a fixed list of
 * file types that excludes JSON, so a `.txt` copy is tried second; the
 * importer reads it by content, not by extension.
 * Must be called straight from a tap: no await before navigator.share.
 */
async function shareOrDownload(text: string, filename: string): Promise<ShareResult> {
  const nav = navigator as Navigator & { canShare?: (d?: ShareData) => boolean; share?: (d?: ShareData) => Promise<void> }
  if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && typeof File === 'function') {
    let candidates: File[] = []
    try {
      candidates = [
        new File([text], filename, { type: 'application/json' }),
        new File([text], `${filename}.txt`, { type: 'text/plain' }),
      ]
    } catch {
      candidates = []
    }
    for (const f of candidates) {
      let ok = false
      try {
        ok = nav.canShare({ files: [f] })
      } catch {
        ok = false
      }
      if (!ok) continue
      try {
        await nav.share({ files: [f] })
        return 'shared'
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
        break // NotAllowedError / DataError: fall back to a download
      }
    }
  }
  return downloadText(text, filename) ? 'downloaded' : 'failed'
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // denied or not focused: try the legacy path below
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

async function readFileText(f: File): Promise<string> {
  if (typeof f.text === 'function') return f.text()
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result ?? ''))
    r.onerror = () => reject(r.error ?? new Error('read failed'))
    r.readAsText(f)
  })
}

const shareMessage = (r: ShareResult, filename: string) =>
  r === 'shared'
    ? 'Shared.'
    : r === 'cancelled'
      ? 'Share cancelled.'
      : r === 'downloaded'
        ? `Downloaded ${filename}. Check your Downloads / Files app.`
        : 'This browser could not save the file. Use "Copy as text" instead.'

// ---------------------------------------------------------------------------

export function ImportView() {
  const { state, event, model, mergeIn, setLayout, setSettings, navigate } = useApp()
  const [pending, setPending] = useState<Pending | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  const [mode, setMode] = useState<MergeMode>('keep-mine')
  const [error, setError] = useState<ImportError | null>(null)
  const [busySeed, setBusySeed] = useState<string | null>(null)
  const [paste, setPaste] = useState('')
  const [pasteHint, setPasteHint] = useState<string | null>(null)

  const open = (p: Pending) => {
    setError(null)
    setDone(null)
    setMode('keep-mine')
    setPending(p)
  }

  async function loadSeed(s: SeedInfo) {
    setBusySeed(s.id)
    try {
      const f = await s.load()
      open({
        kind: 'targets',
        origin: 'seed',
        label: s.label,
        items: f.items,
        errors: [],
        warnings: f.event !== event.id ? [`This list is for event "${f.event}", but the app is set up for "${event.id}".`] : [],
      })
    } catch (e) {
      setError({ label: s.label, message: 'Could not load this bundled list.', issues: [e instanceof Error ? e.message : String(e)] })
    } finally {
      setBusySeed(null)
    }
  }

  function handleText(text: string, label: string, sourceName: string) {
    const d = detectImport(text, event.id)
    switch (d.kind) {
      case 'error':
        setPending(null)
        setError({ label, message: d.message, issues: d.issues })
        return
      case 'targets':
        open({ kind: 'targets', origin: 'file', label, items: d.file.items, warnings: d.warnings, errors: [], exportedAt: d.file.exportedAt })
        return
      case 'csv':
        open({
          kind: 'targets',
          origin: d.format === 'webcatalog' ? 'csv-webcatalog' : 'csv-simple',
          label,
          items: d.items,
          warnings: d.warnings,
          errors: d.errors,
        })
        return
      case 'layout':
        open({ kind: 'layout', label, source: `file:${sourceName}`, layout: d.file, warnings: d.warnings })
        return
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const f = input.files?.[0]
    if (!f) return
    try {
      if (f.size > MAX_FILE_BYTES) {
        setError({ label: f.name, message: 'This file is too big to be a list or layout (over 10 MB).', issues: [] })
        return
      }
      handleText(await readFileText(f), f.name, f.name)
    } catch (err) {
      setError({ label: f.name, message: 'Could not read this file.', issues: [err instanceof Error ? err.message : String(err)] })
    } finally {
      input.value = '' // allow picking the same file again
    }
  }

  async function pasteFromClipboard() {
    setPasteHint(null)
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') throw new Error('unsupported')
      const t = await navigator.clipboard.readText()
      if (!t.trim()) {
        setPasteHint('The clipboard is empty.')
        return
      }
      setPaste(t)
    } catch {
      setPasteHint('Could not read the clipboard here. Long-press the box and choose Paste.')
    }
  }

  function apply() {
    if (!pending) return
    if (pending.kind === 'targets') {
      const report = mergeIn(pending.items, pending.origin === 'file' ? mode : 'keep-mine')
      setDone({ kind: 'targets', origin: pending.origin, report })
    } else {
      setLayout(pending.layout, pending.source)
      setDone({ kind: 'layout', label: pending.label })
    }
    setPending(null)
    if (pending.label === 'pasted text') setPaste('')
  }

  const closeSheet = () => {
    setPending(null)
    setDone(null)
  }
  const goList = (listView: 'browse' | 'mine') => {
    closeSheet()
    setSettings({ listView })
    navigate('list')
  }

  return (
    <div className="view-pad importview">
      <h1 className="view-title">Import / Export</h1>

      <section className="ie-section" aria-labelledby="ie-cand">
        <h2 id="ie-cand">Candidate lists</h2>
        <p className="muted small">
          Researched lists bundled with the app. Loading never un-ticks or un-picks anything. New candidates arrive in{' '}
          <b>Browse</b>, not in My list (except the few the list marks as picked, e.g. えなこ). ☆ the ones you want.
        </p>
        {seeds.length === 0 && <p className="faint small">No lists are bundled in this version.</p>}
        <div className="ie-stack">
          {seeds.map((s) => (
            <div key={s.id} className="card ie-seed">
              <div className="ie-seed-text">
                <strong>{s.label}</strong>
                <div className="faint small mono">{s.id}</div>
              </div>
              <button className="btn btn-primary" onClick={() => void loadSeed(s)} disabled={busySeed != null}>
                {busySeed === s.id ? 'Loading…' : 'Load'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="ie-section" aria-labelledby="ie-file">
        <h2 id="ie-file">Import a file</h2>
        <p className="muted small">
          A <span className="mono">.targets.json</span> list or backup, a <span className="mono">.layout.json</span>, or a CSV. You'll see a
          preview before anything changes.
        </p>
        <label className="btn btn-block ie-filebtn">
          Choose a file…
          <input type="file" accept=".json,.csv,application/json,text/csv,text/plain" onChange={(e) => void onFile(e)} />
        </label>

        <label className="field">
          <span>Or paste text (e.g. a list shared in LINE)</span>
          <textarea
            className="input mono ie-paste"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={'{"schema":"targets/1", …'}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
          />
        </label>
        <div className="btn-row">
          <button className="btn" onClick={() => void pasteFromClipboard()}>
            Paste
          </button>
          {paste && (
            <button className="btn btn-ghost" onClick={() => setPaste('')}>
              Clear
            </button>
          )}
          <button className="btn btn-primary" disabled={!paste.trim()} onClick={() => handleText(paste, 'pasted text', 'pasted')}>
            Check
          </button>
        </div>
        {pasteHint && <p className="small muted">{pasteHint}</p>}

        {error && (
          <div className="card ie-error" role="alert">
            <div className="ie-error-head">
              <strong>Can't import {error.label}</strong>
              <button className="btn btn-ghost icon-btn" onClick={() => setError(null)} aria-label="Dismiss">
                ✕
              </button>
            </div>
            <p className="small">{error.message}</p>
            {error.issues.length > 0 && (
              <ul className="ie-issues mono small">
                {error.issues.map((i, k) => (
                  <li key={k}>{i}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <ExportSection />

      <Sheet
        open={pending != null || done != null}
        onClose={closeSheet}
        title={done ? 'Done' : pending?.kind === 'layout' ? 'Load layout?' : 'Import preview'}
        footer={
          pending ? (
            <PreviewFooter pending={pending} mode={mode} targets={state.targets} onCancel={closeSheet} onApply={apply} />
          ) : done ? (
            <div className="btn-row">
              {done.kind === 'targets' ? (
                <>
                  <button className="btn btn-primary" onClick={() => goList('browse')}>
                    Go to Browse
                  </button>
                  <button className="btn" onClick={() => goList('mine')}>
                    My list
                  </button>
                </>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    closeSheet()
                    navigate('map')
                  }}
                >
                  Open map
                </button>
              )}
              <button className="btn btn-ghost" onClick={closeSheet}>
                Close
              </button>
            </div>
          ) : null
        }
      >
        {pending?.kind === 'targets' && <TargetsPreview pending={pending} mode={mode} setMode={setMode} targets={state.targets} />}
        {pending?.kind === 'layout' && (
          <LayoutPreview pending={pending} currentSource={state.layoutSource} isKnownHall={(h) => model.halls.has(h)} />
        )}
        {done?.kind === 'targets' && <DoneTargets report={done.report} />}
        {done?.kind === 'layout' && (
          <p>
            Layout from <b>{done.label}</b> is loaded. Markers now sit on their blocks where the layout covers them.
          </p>
        )}
      </Sheet>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Preview pieces.

function examples(names: string[], max = 3) {
  if (!names.length) return null
  const shown = names.slice(0, max).join('、')
  return names.length > max ? `${shown} …` : shown
}

function MergeStats({ r }: { r: MergeReport }) {
  return (
    <ul className="ie-stats">
      <li>
        <b className="ie-num">{r.added.length}</b>
        <div>
          <div>new</div>
          {r.added.length > 0 && <div className="faint small">{examples(r.added.map((t) => t.name))}</div>}
        </div>
      </li>
      <li>
        <b className="ie-num">{r.changed.length}</b>
        <div>
          <div>updated</div>
          {r.changed.slice(0, 3).map((c) => (
            <div key={c.after.id} className="faint small">
              {c.after.name}: {c.fields.map(fieldLabel).join(', ')}
            </div>
          ))}
          {r.changed.length > 3 && <div className="faint small">… and {r.changed.length - 3} more</div>}
        </div>
      </li>
      <li>
        <b className="ie-num">{r.unchanged}</b>
        <div>unchanged</div>
      </li>
      <li>
        <b className="ie-num">{r.localOnly.length}</b>
        <div>
          <div>only on this phone, kept</div>
          {r.localOnly.length > 0 && <div className="faint small">Items not in this file are never deleted.</div>}
        </div>
      </li>
    </ul>
  )
}

function TargetsPreview({
  pending,
  mode,
  setMode,
  targets,
}: {
  pending: Extract<Pending, { kind: 'targets' }>
  mode: MergeMode
  setMode: (m: MergeMode) => void
  targets: TargetItem[]
}) {
  const effective: MergeMode = pending.origin === 'file' ? mode : 'keep-mine'
  const r = useMemo(() => mergeTargets(targets, pending.items, effective), [targets, pending.items, effective])
  const pickedNew = r.added.filter((t) => t.picked)
  const personal = r.changed.filter((c) => c.fields.some((f) => (personalFields as readonly string[]).includes(f)))

  return (
    <div className="ie-preview">
      <p className="small muted">
        {ORIGIN_LABEL[pending.origin]} · <b>{pending.label}</b> · {pending.items.length} items
        {pending.exportedAt ? ` · exported ${pending.exportedAt.replace('T', ' ').slice(0, 16)}` : ''}
      </p>
      {pending.warnings.map((w, i) => (
        <p key={i} className="ie-warn small" role="note">
          ⚠ {w}
        </p>
      ))}
      {pending.errors.length > 0 && (
        <details className="ie-skipped">
          <summary className="small">{pending.errors.length} rows skipped</summary>
          <ul className="ie-issues mono small">
            {pending.errors.slice(0, 20).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </details>
      )}

      {pending.origin === 'file' && (
        <div className="ie-modes" role="radiogroup" aria-label="How to merge">
          <button className="ie-mode" role="radio" aria-checked={mode === 'keep-mine'} onClick={() => setMode('keep-mine')}>
            <b>Merge, keep my picks and ticks</b>
            <span className="small muted">Takes names, places and notes from the file. My list, priorities and ticks on this phone stay.</span>
          </button>
          <button className="ie-mode" role="radio" aria-checked={mode === 'take-theirs'} onClick={() => setMode('take-theirs')}>
            <b>Restore my backup, the file wins</b>
            <span className="small muted">For your own export: picks, priorities and ticks are set to what the file says.</span>
          </button>
        </div>
      )}

      <MergeStats r={r} />

      {r.added.length > 0 && (
        <p className="small muted">
          {pickedNew.length === 0
            ? 'New items arrive in Browse (not in My list).'
            : pickedNew.length === r.added.length
              ? 'New items go straight to My list.'
              : `New items arrive in Browse, except ${examples(
                  pickedNew.map((t) => t.name),
                  5,
                )}, which ${pickedNew.length === 1 ? 'goes' : 'go'} straight to My list.`}
        </p>
      )}
      {effective === 'keep-mine' ? (
        <p className="small muted">Nothing gets un-ticked or un-picked.</p>
      ) : (
        personal.length > 0 && (
          <p className="ie-warn small" role="note">
            ⚠ {personal.length} item{personal.length === 1 ? '' : 's'} will change My list, priority or ticks to match the file.
          </p>
        )
      )}
    </div>
  )
}

function PreviewFooter({
  pending,
  mode,
  targets,
  onCancel,
  onApply,
}: {
  pending: Pending
  mode: MergeMode
  targets: TargetItem[]
  onCancel: () => void
  onApply: () => void
}) {
  const r = useMemo(
    () => (pending.kind === 'targets' ? mergeTargets(targets, pending.items, pending.origin === 'file' ? mode : 'keep-mine') : null),
    [pending, mode, targets],
  )
  const n = r ? r.added.length + r.changed.length : 1
  return (
    <div className="btn-row">
      <button className="btn" onClick={onCancel}>
        Cancel
      </button>
      <button className="btn btn-primary" onClick={onApply} disabled={n === 0}>
        {pending.kind === 'layout' ? 'Load layout' : n === 0 ? 'Nothing to change' : `Apply (${r!.added.length} new, ${r!.changed.length} updated)`}
      </button>
    </div>
  )
}

function LayoutPreview({
  pending,
  currentSource,
  isKnownHall,
}: {
  pending: Extract<Pending, { kind: 'layout' }>
  currentSource: string | null
  isKnownHall: (h: string) => boolean
}) {
  const s = layoutSummary(pending.layout, isKnownHall)
  return (
    <div className="ie-preview">
      <p className="small muted">
        layout/1 · <b>{pending.label}</b>
        {pending.layout.basedOn ? ` · based on ${pending.layout.basedOn}` : ''}
      </p>
      {pending.warnings.map((w, i) => (
        <p key={i} className="ie-warn small" role="note">
          ⚠ {w}
        </p>
      ))}
      <ul className="ie-stats">
        <li>
          <b className="ie-num">{s.blocks}</b>
          <div>blocks</div>
        </li>
        <li>
          <b className="ie-num">{s.booths}</b>
          <div>corporate booths</div>
        </li>
        <li>
          <b className="ie-num">{s.pois}</b>
          <div>points (toilets, exits…)</div>
        </li>
      </ul>
      {s.halls.length > 0 && <p className="small muted">Halls: {s.halls.map(hallName).join(' ')}</p>}
      {s.unknownHalls.length > 0 && (
        <p className="ie-warn small" role="note">
          ⚠ Not halls of this venue: {s.unknownHalls.join(', ')}. Those parts won't show on the map.
        </p>
      )}
      <p className="small muted">{currentSource ? `Replaces the current layout (${currentSource}).` : 'No layout is loaded yet.'}</p>
    </div>
  )
}

function DoneTargets({ report }: { report: MergeReport }) {
  const browseOnly = report.added.filter((t) => !t.picked).length
  return (
    <div className="ie-preview">
      <p>
        Added <b>{report.added.length}</b>, updated <b>{report.changed.length}</b>.
        {report.localOnly.length > 0 && ` Kept ${report.localOnly.length} items that are only on this phone.`}
      </p>
      {browseOnly > 0 && (
        <p className="small muted">
          {browseOnly} new candidate{browseOnly === 1 ? ' is' : 's are'} in Browse. Tap ☆ on the ones you want to add them to My list.
        </p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Export.

function ExportSection() {
  const { state, event } = useApp()
  const [scope, setScope] = useState<ExportScope>('all')
  const [msg, setMsg] = useState<string | null>(null)
  const [manual, setManual] = useState<string | null>(null)

  const mineCount = useMemo(() => state.targets.filter((t) => t.picked).length, [state.targets])
  const items = useMemo(() => selectForExport(state.targets, scope), [state.targets, scope])
  const [openedAt] = useState(() => new Date())
  const preview = useMemo(() => serializeTargets(buildTargetsFile(event.id, items, openedAt)), [event.id, items, openedAt])
  const tag = scope === 'mine' ? 'mine' : undefined
  const filename = exportFilename(event.id, 'targets', openedAt, tag)

  // Built at tap time so exportedAt and the file date are current.
  const fresh = () => serializeTargets(buildTargetsFile(event.id, items, new Date()))
  const freshName = () => exportFilename(event.id, 'targets', new Date(), tag)

  async function share(text: string, name: string) {
    setManual(null)
    setMsg(shareMessage(await shareOrDownload(text, name), name))
  }
  function download(text: string, name: string) {
    setManual(null)
    setMsg(downloadText(text, name) ? shareMessage('downloaded', name) : shareMessage('failed', name))
  }
  async function copy(text: string) {
    if (await copyText(text)) {
      setManual(null)
      setMsg(`Copied ${text.length.toLocaleString()} characters. Paste it into LINE or a note.`)
    } else {
      setMsg('Copying was blocked. Select the text below and copy it by hand.')
      setManual(text)
    }
  }

  const tooLong = preview.length > LINE_TEXT_LIMIT

  return (
    <section className="ie-section" aria-labelledby="ie-export">
      <h2 id="ie-export">Export / share</h2>
      <p className="muted small">
        Back up this phone's list or send it to a friend. Picks, priorities and ticks are included; they import with "Restore my backup".
      </p>
      <div className="seg ie-seg" role="group" aria-label="What to export">
        <button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
          Everything ({state.targets.length})
        </button>
        <button aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>
          My list ({mineCount})
        </button>
      </div>
      <button className="btn btn-primary btn-block ie-gap" disabled={!items.length} onClick={() => void share(fresh(), freshName())}>
        Share file…
      </button>
      <div className="btn-row ie-gap">
        <button className="btn" disabled={!items.length} onClick={() => download(fresh(), freshName())}>
          Download
        </button>
        <button className="btn" disabled={!items.length} onClick={() => void copy(fresh())}>
          Copy as text
        </button>
      </div>
      <p className="faint small ie-meta">
        <span className="mono">{filename}</span> · {preview.length.toLocaleString()} characters
      </p>
      {tooLong && items.length > 0 && (
        <p className="ie-warn small" role="note">
          ⚠ Longer than LINE's ~{LINE_TEXT_LIMIT.toLocaleString()}-character message limit. Share the file instead
          {scope === 'all' ? ', or export My list only' : ''}.
        </p>
      )}

      {state.layout && (
        <div className="card ie-gap">
          <strong>Layout</strong>
          <p className="faint small">
            {state.layoutSource ?? 'loaded'} · {state.layout.blocks.length} blocks
          </p>
          <div className="btn-row">
            <button className="btn" onClick={() => state.layout && void share(serializeLayout(state.layout), exportFilename(event.id, 'layout'))}>
              Share layout…
            </button>
            <button className="btn" onClick={() => state.layout && void copy(serializeLayout(state.layout))}>
              Copy
            </button>
          </div>
        </div>
      )}

      {msg && (
        <p className="small ie-msg" role="status">
          {msg}
        </p>
      )}
      {manual && (
        <textarea
          className="input mono ie-manual"
          readOnly
          value={manual}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Exported text to copy"
        />
      )}
    </section>
  )
}
