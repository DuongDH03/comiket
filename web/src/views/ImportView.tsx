// More → Data (DESIGN §2): bundled candidate lists; lists as plain text (D24:
// Share list as text / Add from text, in ListText.tsx); and under Advanced, files
// and pasted JSON/CSV in (preview -> apply; on an empty phone it applies straight
// away with Undo) and the full backup out as a file. Every browser API here (share,
// clipboard, file reading) is feature-detected and wrapped: iOS Safari and
// Android Chrome differ a lot.
import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { handleOf, prefetchAvatars } from '../data/avatars'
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
import { newsText, useCandidateNews } from '../ui/updates'
import {
  IconCheck,
  IconChevronRight,
  IconClipboard,
  IconClose,
  IconCopy,
  IconDownload,
  IconFile,
  IconShare,
  IconSparkle,
  IconWarn,
  Sheet,
} from '../ui/Sheet'
import './ImportSettings.css'
import { AddFromTextSheet, ShareListSheet } from './ListText'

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
  seed: 'Researched candidates',
  file: 'List file',
  'csv-simple': 'CSV',
  'csv-webcatalog': 'Webカタログ CSV (beta)',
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
        : 'This browser could not save the file. Use "Copy text" instead.'


const seedDay = (id: string) => {
  const d = id.match(/day(\d)/)?.[1]
  return d ? `Day ${d} · ` : ''
}
const sourceLabel = (label: string) => (label === 'pasted text' ? 'Pasted text' : label)
const layoutSourceLabel = (src: string | null) =>
  !src ? 'Loaded' : src.startsWith('bundled:') ? 'Bundled with the app' : src.startsWith('file:') ? `Imported from ${src.slice(5)}` : src

// ---------------------------------------------------------------------------
// The "Data" part of the More screen: candidates, import (file / paste), export.

type DataProps = { exportOpen: boolean; setExportOpen: (open: boolean) => void }

export function DataSection({ exportOpen, setExportOpen }: DataProps) {
  const { state, event, model, mergeIn, setLayout, setSettings, setTargets, navigate } = useApp()
  const [pending, setPending] = useState<Pending | null>(null)
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  const [mode, setMode] = useState<MergeMode>('keep-mine')
  const [error, setError] = useState<(ImportError & { from: 'paste' | 'main' }) | null>(null)
  const [busySeed, setBusySeed] = useState<string | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [paste, setPaste] = useState('')
  const [pasteHint, setPasteHint] = useState<string | null>(null)
  // Plain-text lists (D24).
  const [shareOpen, setShareOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [incoming, setIncoming] = useState<{ text: string; n: number } | null>(null)

  const total = state.targets.length
  const mine = useMemo(() => state.targets.filter((t) => t.picked).length, [state.targets])
  const news = useCandidateNews(state.targets, state.settings.day)
  const handles = useMemo(() => new Set(state.targets.map(handleOf).filter(Boolean)).size, [state.targets])
  const [av, setAv] = useState<{ done: number; total: number; phase: 'idle' | 'run' | 'done' | 'error' }>({ done: 0, total: 0, phase: 'idle' })

  async function downloadAvatars() {
    if (!navigator.onLine) {
      setAv({ done: 0, total: handles, phase: 'error' })
      return
    }
    setAv({ done: 0, total: handles, phase: 'run' })
    try {
      const n = await prefetchAvatars(state.targets, (done, total) => setAv({ done, total, phase: 'run' }))
      setAv({ done: n, total: handles, phase: 'done' })
    } catch {
      setAv((a) => ({ ...a, phase: 'error' }))
    }
  }

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 7000)
    return () => clearTimeout(id)
  }, [toast])

  const open = (p: Pending) => {
    setError(null)
    setDone(null)
    setMode('keep-mine')
    // Empty phone and a clean list: nothing to merge into, so skip the preview
    // and apply straight away (with Undo). Warnings still get a preview.
    if (p.kind === 'targets' && state.targets.length === 0 && !p.warnings.length && !p.errors.length) {
      const before = state.targets
      const report = mergeIn(p.items, 'keep-mine')
      if (p.label === 'pasted text') setPaste('')
      const browse = report.added.filter((t) => !t.picked).length
      setToast({
        text: `${report.added.length} added${browse && browse < report.added.length ? `, ${browse} to Browse` : ''}`,
        undo: () => setTargets(before),
      })
      setPending(null)
      return
    }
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
      setError({ from: 'main', label: s.label, message: 'Could not load this bundled list.', issues: [e instanceof Error ? e.message : String(e)] })
    } finally {
      setBusySeed(null)
    }
  }

  /** Returns true when a preview opened. */
  function handleText(text: string, label: string, sourceName: string, from: 'paste' | 'main'): boolean {
    const d = detectImport(text, event.id)
    switch (d.kind) {
      case 'error':
        setPending(null)
        setError({ from, label, message: d.message, issues: d.issues })
        return false
      case 'targets':
        open({ kind: 'targets', origin: 'file', label, items: d.file.items, warnings: d.warnings, errors: [], exportedAt: d.file.exportedAt })
        return true
      case 'csv':
        open({
          kind: 'targets',
          origin: d.format === 'webcatalog' ? 'csv-webcatalog' : 'csv-simple',
          label,
          items: d.items,
          warnings: d.warnings,
          errors: d.errors,
        })
        return true
      case 'layout':
        open({ kind: 'layout', label, source: `file:${sourceName}`, layout: d.file, warnings: d.warnings })
        return true
      case 'text':
        // Not a backup or CSV: a plain-text list. Add it like "Add from text".
        setPending(null)
        setError(null)
        setIncoming({ text: d.text, n: Date.now() })
        setAddOpen(true)
        return true
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const f = input.files?.[0]
    if (!f) return
    try {
      if (f.size > MAX_FILE_BYTES) {
        setError({ from: 'main', label: f.name, message: 'This file is too big to be a list or layout (over 10 MB).', issues: [] })
        return
      }
      handleText(await readFileText(f), f.name, f.name, 'main')
    } catch (err) {
      setError({ from: 'main', label: f.name, message: 'Could not read this file.', issues: [err instanceof Error ? err.message : String(err)] })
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

  function checkPaste() {
    if (handleText(paste, 'pasted text', 'pasted', 'paste')) setPasteOpen(false)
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
    <>
      <h2 className="grp-cap" id="more-cand">
        Data
      </h2>
      <div className="grp has-icons">
        {seeds.length === 0 && (
          <div className="grp-row">
            <span className="grp-sub">No candidate lists are bundled in this version.</span>
          </div>
        )}
        {seeds.map((s) => (
          <div key={s.id} className="grp-row mo-seed">
            <span className="grp-icon">
              <IconSparkle />
            </span>
            <span className="grp-main">
              <span className="grp-title">
                {news?.seed.id === s.id && <span className="news-dot" aria-hidden="true" />}
                Researched candidates
              </span>
              <span className="grp-sub">
                {news?.seed.id === s.id
                  ? `${newsText(news)} in this version · tap Update`
                  : total > 0
                    ? `${total} in the app · ${mine} in My list`
                    : `${seedDay(s.id)}circles, booths, cosplayers`}
              </span>
            </span>
            <button
              type="button"
              className={`btn mo-load${total === 0 || news?.seed.id === s.id ? ' btn-primary' : ''}`}
              onClick={() => void loadSeed(s)}
              disabled={busySeed != null}
            >
              {busySeed === s.id ? 'Loading…' : total > 0 ? 'Update' : 'Load'}
            </button>
          </div>
        ))}
        {total > 0 && (
          <div className="grp-row mo-seed">
            <span className="grp-icon">
              <IconDownload />
            </span>
            <span className="grp-main">
              <span className="grp-title">Avatars for offline</span>
              <span className="grp-sub" role="status">
                {av.phase === 'run'
                  ? `Saving ${av.done} of ${av.total}…`
                  : av.phase === 'done'
                    ? `${av.done} of ${av.total} pictures saved for offline.${av.done < av.total ? ' Try again later for the rest.' : ''}`
                    : av.phase === 'error'
                      ? 'No connection. Try again at home on Wi-Fi.'
                      : handles
                        ? `X pictures for ${handles} circles. Needs a connection: do it at home.`
                        : 'None of your items has an X link yet.'}
              </span>
              {av.phase === 'run' && (
                <span className="mo-bar" aria-hidden>
                  <span style={{ width: `${av.total ? Math.round((av.done / av.total) * 100) : 0}%` }} />
                </span>
              )}
            </span>
            <button type="button" className="btn mo-load" onClick={() => void downloadAvatars()} disabled={!handles || av.phase === 'run'}>
              {av.phase === 'run' ? `${av.total ? Math.round((av.done / av.total) * 100) : 0}%` : av.phase === 'done' ? 'Again' : 'Get'}
            </button>
          </div>
        )}
      </div>
      <p className="grp-foot">New candidates arrive in Browse. ☆ the ones you want. Loading never un-ticks or un-picks anything.</p>

      <h2 className="grp-cap">Share and add lists</h2>
      <div className="grp has-icons">
        <button type="button" className="grp-row" onClick={() => setShareOpen(true)}>
          <span className="grp-icon">
            <IconShare />
          </span>
          <span className="grp-main">
            <span className="grp-title">Share list as text</span>
            <span className="grp-sub">My list as plain text, for Messenger</span>
          </span>
          <IconChevronRight className="grp-chev" />
        </button>
        <button
          type="button"
          className="grp-row"
          onClick={() => {
            setIncoming(null)
            setAddOpen(true)
          }}
        >
          <span className="grp-icon">
            <IconClipboard />
          </span>
          <span className="grp-main">
            <span className="grp-title">Add from text</span>
            <span className="grp-sub">Paste a friend's list, or open a .txt file</span>
          </span>
          <IconChevronRight className="grp-chev" />
        </button>
      </div>
      <p className="grp-foot">One line per circle, like “must 東ア01ab 毛玉牛乳”. Anyone can read it in the chat.</p>

      <details className="mo-adv">
        <summary>
          <IconChevronRight />
          Advanced <span className="mo-adv-sub">· full backup, CSV, layout</span>
        </summary>
        <div className="mo-tiles">
          <label className="mo-tile">
            <span className="mo-tile-icon">
              <IconFile />
            </span>
            <span className="mo-tile-title">Choose file</span>
            <span className="mo-tile-sub">.json, .csv or .txt</span>
            <input
              className="mo-file"
              type="file"
              accept=".json,.csv,.txt,application/json,text/csv,text/plain"
              aria-label="Choose a backup, CSV or list file to import"
              onChange={(e) => void onFile(e)}
            />
          </label>
          <button
            type="button"
            className="mo-tile"
            onClick={() => {
              setPasteHint(null)
              if (error?.from === 'paste') setError(null)
              setPasteOpen(true)
            }}
          >
            <span className="mo-tile-icon">
              <IconClipboard />
            </span>
            <span className="mo-tile-title">Paste a backup</span>
            <span className="mo-tile-sub">JSON or CSV text</span>
          </button>
        </div>
        <p className="grp-foot">A backup, a CSV or a layout. You'll see a preview before anything changes.</p>
        {total > 0 && (
          <div className="grp has-icons mo-adv-grp">
            <button type="button" className="grp-row" onClick={() => setExportOpen(true)}>
              <span className="grp-icon">
                <IconDownload />
              </span>
              <span className="grp-main">
                <span className="grp-title">Full backup</span>
                <span className="grp-sub">Every item with picks and ticks, as a .json file</span>
              </span>
              <IconChevronRight className="grp-chev" />
            </button>
          </div>
        )}
      </details>
      {error?.from === 'main' && <ErrorCard error={error} onDismiss={() => setError(null)} />}

      <ExportSheet open={exportOpen} onClose={() => setExportOpen(false)} />
      <ShareListSheet open={shareOpen} onClose={() => setShareOpen(false)} />
      <AddFromTextSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        incoming={incoming}
        onStructured={(text, label) => {
          handleText(text, label, label, 'main')
        }}
      />

      <Sheet
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        title="Paste a backup"
        footer={
          <button type="button" className="btn btn-primary" disabled={!paste.trim()} onClick={checkPaste}>
            Preview import
          </button>
        }
      >
        <p className="sh-note mo-paste-note">Paste a full backup (JSON) or CSV rows. A plain-text list works here too; it goes to Add from text.</p>
        <textarea
          className="input mo-paste"
          value={paste}
          onChange={(e) => {
            setPaste(e.target.value)
            if (error?.from === 'paste') setError(null)
          }}
          placeholder="Paste here"
          aria-label="Text to import"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
        />
        <div className="mo-paste-actions">
          <button type="button" className="btn" onClick={() => void pasteFromClipboard()}>
            <IconClipboard width={18} height={18} />
            Paste from clipboard
          </button>
          {paste && (
            <button type="button" className="btn btn-plain" onClick={() => setPaste('')}>
              Clear
            </button>
          )}
        </div>
        {pasteHint && <p className="sh-note">{pasteHint}</p>}
        {error?.from === 'paste' && <ErrorCard error={error} onDismiss={() => setError(null)} />}
      </Sheet>

      <Sheet
        open={pending != null || done != null}
        onClose={closeSheet}
        title={done ? (done.kind === 'layout' ? 'Layout loaded' : 'Imported') : pending?.kind === 'layout' ? 'Load this layout?' : 'Import preview'}
        footer={
          pending ? (
            <PreviewFooter pending={pending} mode={mode} targets={state.targets} onCancel={closeSheet} onApply={apply} />
          ) : done ? (
            done.kind === 'targets' ? (
              <>
                <button type="button" className="btn" onClick={() => goList('mine')}>
                  My list
                </button>
                <button type="button" className="btn btn-primary" onClick={() => goList('browse')}>
                  Go to Browse
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  closeSheet()
                  navigate('map')
                }}
              >
                Open map
              </button>
            )
          ) : null
        }
      >
        {pending?.kind === 'targets' && <TargetsPreview pending={pending} mode={mode} setMode={setMode} targets={state.targets} />}
        {pending?.kind === 'layout' && (
          <LayoutPreview pending={pending} currentSource={state.layoutSource} isKnownHall={(h) => model.halls.has(h)} />
        )}
        {done?.kind === 'targets' && <DoneTargets report={done.report} />}
        {done?.kind === 'layout' && (
          <div className="mo-done">
            <span className="mo-done-icon">
              <IconCheck strokeWidth={3} />
            </span>
            <p className="sh-text">
              Layout from <b>{done.label}</b> is loaded. Markers now sit on their blocks where the layout covers them.
            </p>
          </div>
        )}
      </Sheet>

      {toast && (
        <div className="toast" role="status" key={toast.text}>
          <span className="toast-check" aria-hidden>
            <IconCheck width={15} height={15} strokeWidth={3.2} />
          </span>
          <span className="toast-text">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              className="btn toast-btn"
              onClick={() => {
                toast.undo?.()
                setToast(null)
              }}
            >
              Undo
            </button>
          )}
          <button
            type="button"
            className="btn toast-btn"
            onClick={() => {
              setToast(null)
              goList('browse')
            }}
          >
            View
          </button>
        </div>
      )}
    </>
  )
}

function ErrorCard({ error, onDismiss }: { error: ImportError; onDismiss: () => void }) {
  return (
    <div className="mo-error" role="alert">
      <IconWarn className="mo-error-icon" />
      <div className="mo-error-body">
        <div className="mo-error-title">Can't import {error.label}</div>
        <p className="mo-error-msg">{error.message}</p>
        {error.issues.length > 0 && (
          <ul className="mo-issues">
            {error.issues.map((i, k) => (
              <li key={k}>{i}</li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" className="sheet-iconbtn mo-error-x" onClick={onDismiss} aria-label="Dismiss">
        <IconClose width={14} height={14} strokeWidth={2.6} />
      </button>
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
    <>
      <div className="mo-stats">
        <div className={`mo-stat${r.added.length ? ' is-hot' : ''}`}>
          <b>{r.added.length}</b>
          <span>new</span>
        </div>
        <div className={`mo-stat${r.changed.length ? ' is-hot' : ''}`}>
          <b>{r.changed.length}</b>
          <span>updated</span>
        </div>
        <div className="mo-stat">
          <b>{r.unchanged}</b>
          <span>unchanged</span>
        </div>
        <div className="mo-stat">
          <b>{r.localOnly.length}</b>
          <span>only here, kept</span>
        </div>
      </div>
      {(r.added.length > 0 || r.changed.length > 0) && (
        <ul className="mo-examples">
          {r.added.length > 0 && (
            <li>
              <span className="mo-ex-k">New</span>
              <span>{examples(r.added.map((t) => t.name))}</span>
            </li>
          )}
          {r.changed.slice(0, 3).map((c) => (
            <li key={c.after.id}>
              <span className="mo-ex-k">Updated</span>
              <span>
                {c.after.name}: {c.fields.map(fieldLabel).join(', ')}
              </span>
            </li>
          ))}
          {r.changed.length > 3 && (
            <li>
              <span className="mo-ex-k" />
              <span>… and {r.changed.length - 3} more</span>
            </li>
          )}
        </ul>
      )}
      {r.localOnly.length > 0 && <p className="sh-note">Items not in this file are never deleted.</p>}
    </>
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
  const pickedNew = r.added.filter((t) => t.picked).length
  const personal = r.changed.filter((c) => c.fields.some((f) => (personalFields as readonly string[]).includes(f)))

  return (
    <div className="mo-preview">
      <section className="sh-sec">
        <div className="mo-source">
          <span className="mo-source-label">{sourceLabel(pending.label)}</span>
          <span className="mo-source-meta">
            {ORIGIN_LABEL[pending.origin]} · {pending.items.length} items
            {pending.exportedAt ? ` · exported ${pending.exportedAt.replace('T', ' ').slice(0, 16)}` : ''}
          </span>
        </div>
        {pending.warnings.map((w, i) => (
          <p key={i} className="notice" role="note">
            <IconWarn />
            <span>{w}</span>
          </p>
        ))}
        {pending.errors.length > 0 && (
          <details className="mo-skipped">
            <summary>{pending.errors.length} rows skipped</summary>
            <ul className="mo-issues">
              {pending.errors.slice(0, 20).map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {pending.origin === 'file' && (
        <section className="sh-sec">
          <h3 className="sh-cap">How to merge</h3>
          <div className="grp" role="radiogroup" aria-label="How to merge">
            <button type="button" className="grp-row grp-radio" role="radio" aria-checked={mode === 'keep-mine'} onClick={() => setMode('keep-mine')}>
              <span className="grp-main">
                <span className="grp-title">Merge, keep my picks and ticks</span>
                <span className="grp-sub">Names, places and notes come from the file. My list, priorities and ticks on this phone stay.</span>
              </span>
              <IconCheck className="grp-tick" strokeWidth={2.6} />
            </button>
            <button type="button" className="grp-row grp-radio" role="radio" aria-checked={mode === 'take-theirs'} onClick={() => setMode('take-theirs')}>
              <span className="grp-main">
                <span className="grp-title">Restore my backup, the file wins</span>
                <span className="grp-sub">For your own export: picks, priorities and ticks are set to what the file says.</span>
              </span>
              <IconCheck className="grp-tick" strokeWidth={2.6} />
            </button>
          </div>
        </section>
      )}

      <section className="sh-sec">
        <h3 className="sh-cap">What changes</h3>
        <MergeStats r={r} />
        {r.added.length > 0 && (
          <p className="sh-note">
            {pickedNew === 0
              ? 'New items arrive in Browse. ☆ the ones you want.'
              : `New items arrive in Browse; the ${pickedNew === 1 ? 'one' : pickedNew} the file marks as picked ${pickedNew === 1 ? 'goes' : 'go'} to My list.`}
          </p>
        )}
        {effective === 'keep-mine' ? (
          <p className="sh-note">Nothing gets un-ticked or un-picked.</p>
        ) : (
          personal.length > 0 && (
            <p className="notice" role="note">
              <IconWarn />
              <span>
                {personal.length} item{personal.length === 1 ? '' : 's'} will change My list, priority or ticks to match the file.
              </span>
            </p>
          )
        )}
      </section>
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
  if (n === 0)
    return (
      <button type="button" className="btn" onClick={onCancel}>
        Nothing to change · Close
      </button>
    )
  return (
    <button type="button" className="btn btn-primary" onClick={onApply}>
      {pending.kind === 'layout' ? 'Load layout' : 'Apply changes'}
    </button>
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
    <div className="mo-preview">
      <section className="sh-sec">
        <div className="mo-source">
          <span className="mo-source-label">{sourceLabel(pending.label)}</span>
          <span className="mo-source-meta">
            Booth layout{pending.layout.basedOn ? ` · based on ${pending.layout.basedOn}` : ''}
          </span>
        </div>
        {pending.warnings.map((w, i) => (
          <p key={i} className="notice" role="note">
            <IconWarn />
            <span>{w}</span>
          </p>
        ))}
      </section>
      <section className="sh-sec">
        <div className="mo-stats is-3">
          <div className="mo-stat">
            <b>{s.blocks}</b>
            <span>blocks</span>
          </div>
          <div className="mo-stat">
            <b>{s.booths}</b>
            <span>booths</span>
          </div>
          <div className="mo-stat">
            <b>{s.pois}</b>
            <span>points</span>
          </div>
        </div>
        {s.halls.length > 0 && <p className="sh-note">Halls: {s.halls.map(hallName).join(' ')}</p>}
        {s.unknownHalls.length > 0 && (
          <p className="notice" role="note">
            <IconWarn />
            <span>Not halls of this venue: {s.unknownHalls.join(', ')}. Those parts won't show on the map.</span>
          </p>
        )}
        <p className="sh-note">{currentSource ? `Replaces the current layout (${layoutSourceLabel(currentSource).toLowerCase()}).` : 'No layout is loaded yet.'}</p>
      </section>
    </div>
  )
}

function DoneTargets({ report }: { report: MergeReport }) {
  const browseOnly = report.added.filter((t) => !t.picked).length
  return (
    <div className="mo-done">
      <span className="mo-done-icon">
        <IconCheck strokeWidth={3} />
      </span>
      <p className="mo-done-title">
        {report.added.length} added · {report.changed.length} updated
      </p>
      {report.localOnly.length > 0 && <p className="sh-note">Kept {report.localOnly.length} items that are only on this phone.</p>}
      {browseOnly > 0 && (
        <p className="sh-note">
          {browseOnly} new candidate{browseOnly === 1 ? ' is' : 's are'} in Browse. ☆ the ones you want.
        </p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Export.

function ExportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, event } = useApp()
  const [scope, setScope] = useState<ExportScope>('all')
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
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
    const r = await shareOrDownload(text, name)
    setMsg({ text: shareMessage(r, name), ok: r === 'shared' || r === 'downloaded' })
  }
  function download(text: string, name: string) {
    setManual(null)
    const ok = downloadText(text, name)
    setMsg({ text: ok ? shareMessage('downloaded', name) : shareMessage('failed', name), ok })
  }
  async function copy(text: string) {
    if (await copyText(text)) {
      setManual(null)
      setMsg({ text: `Copied ${text.length.toLocaleString()} characters. Paste it into LINE or a note.`, ok: true })
    } else {
      setMsg({ text: 'Copying was blocked. Select the text below and copy it by hand.', ok: false })
      setManual(text)
    }
  }

  const tooLong = preview.length > LINE_TEXT_LIMIT
  const close = () => {
    setMsg(null)
    setManual(null)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Full backup"
      footer={
        <div className="sh-foot-col">
          {msg && (
            <p className={`mo-msg${msg.ok ? ' is-ok' : ''}`} role="status">
              {msg.ok && <IconCheck width={16} height={16} strokeWidth={3} />}
              {msg.text}
            </p>
          )}
          <button type="button" className="btn btn-primary" disabled={!items.length} onClick={() => void share(fresh(), freshName())}>
            <IconShare width={20} height={20} />
            Share file…
          </button>
          <div className="sh-foot-row">
            <button type="button" className="btn" disabled={!items.length} onClick={() => download(fresh(), freshName())}>
              <IconDownload width={18} height={18} />
              Download
            </button>
            <button type="button" className="btn" disabled={!items.length} onClick={() => void copy(fresh())}>
              <IconCopy width={18} height={18} />
              Copy text
            </button>
          </div>
        </div>
      }
    >
      <section className="sh-sec">
        <h3 className="sh-cap">What to export</h3>
        <div className="seg mo-seg" role="group" aria-label="What to export">
          <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
            Everything · {state.targets.length}
          </button>
          <button type="button" aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>
            My list · {mineCount}
          </button>
        </div>
        <p className="sh-note">
          Picks, priorities and ticks are included. On another phone, import it with “Restore my backup” to get exactly this list.
        </p>
        <p className="mo-file-meta">
          <span className="mo-file-name">{filename}</span>
          <span>{preview.length.toLocaleString()} characters</span>
        </p>
        {tooLong && items.length > 0 && (
          <p className="notice" role="note">
            <IconWarn />
            <span>
              Longer than LINE's ~{LINE_TEXT_LIMIT.toLocaleString()}-character message limit. Share the file instead
              {scope === 'all' ? ', or export My list only' : ''}.
            </span>
          </p>
        )}
        {manual && (
          <textarea
            className="input mo-manual"
            readOnly
            value={manual}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Exported text to copy"
          />
        )}
      </section>

      {state.layout && (
        <section className="sh-sec">
          <h3 className="sh-cap">Booth layout</h3>
          <div className="grp has-icons">
            <button
              type="button"
              className="grp-row"
              onClick={() => state.layout && void share(serializeLayout(state.layout), exportFilename(event.id, 'layout'))}
            >
              <span className="grp-icon">
                <IconShare />
              </span>
              <span className="grp-main">
                <span className="grp-title">Share layout file…</span>
                <span className="grp-sub">
                  {layoutSourceLabel(state.layoutSource)} · {state.layout.blocks.length} blocks
                </span>
              </span>
            </button>
            <button type="button" className="grp-row" onClick={() => state.layout && void copy(serializeLayout(state.layout))}>
              <span className="grp-icon">
                <IconCopy />
              </span>
              <span className="grp-main">
                <span className="grp-title">Copy layout as text</span>
              </span>
            </button>
          </div>
        </section>
      )}
    </Sheet>
  )
}
