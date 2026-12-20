// Lists as plain text (D24): "Share list as text" and "Add from text", opened from the
// List ⋯ menu and More → Data. The text is the data, like a shared spot (D16): people
// read it in Messenger and paste it back. Phones get Copy + Share… (text only);
// computers get Copy + Save as .txt.
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { seeds } from '../data/bundled'
import { detectImport } from '../data/exportFile'
import {
  applyListText,
  buildListText,
  itemCode,
  listImportSummary,
  orderLikeList,
  parseListText,
  type AreaOf,
  type ListImport,
  type ListScope,
  type SortInfo,
} from '../data/listText'
import { mergeTargets } from '../data/merge'
import { hallForSpace } from '../data/resolve'
import type { TargetItem } from '../data/schemas'
import { copyText, isHandheld } from '../data/spot'
import { useApp } from '../store/store'
import { IconCheck, IconClipboard, IconCopy, IconDownload, IconFile, IconShare, IconWarn, Sheet } from '../ui/Sheet'
import './ImportSettings.css'

const MAX_TEXT_BYTES = 2 * 1024 * 1024

/** Saves text as a .txt download. Returns false if the browser refused. */
function saveTextFile(text: string, filename: string): boolean {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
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

async function readFileText(f: File): Promise<string> {
  if (typeof f.text === 'function') return f.text()
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result ?? ''))
    r.onerror = () => reject(r.error ?? new Error('read failed'))
    r.readAsText(f)
  })
}

/** Space-code helpers bound to this event's block index. */
function useAreaOf(): AreaOf {
  const { model } = useApp()
  return useCallback<AreaOf>((p) => hallForSpace(model, p).area, [model])
}

// ---------------------------------------------------------------------------
// Share list as text.

export function ShareListSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, event, dayTargets, resolved, route, setSettings } = useApp()
  const { day, myName, order } = state.settings
  const areaOf = useAreaOf()
  const [scope, setScope] = useState<ListScope>('mine')
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const handheld = useMemo(() => isHandheld(), [])
  const canShare = handheld && typeof navigator.share === 'function'

  const mine = useMemo(() => dayTargets.filter((t) => t.picked), [dayTargets])
  const items = scope === 'mine' ? mine : dayTargets
  const text = useMemo(() => {
    const infoOf = (t: TargetItem): SortInfo | undefined => {
      const r = resolved.get(t.id)
      return r && { hall: r.hall, block: r.block, number: r.number, booth: r.parsed?.kind === 'booth' ? Number(r.parsed.no) : null }
    }
    const walk = order === 'route' && route ? route.order : null
    return buildListText({
      eventLabel: event.id.toUpperCase(),
      day,
      owner: myName,
      scope,
      items: orderLikeList(items, infoOf, walk),
      codeOf: (t) => itemCode(t, event.days, areaOf),
    })
  }, [items, resolved, order, route, event, day, myName, scope, areaOf])
  const lines = items.length

  const close = () => {
    setMsg(null)
    onClose()
  }

  const copy = async () => {
    if (await copyText(text)) setMsg({ text: 'Copied. Paste it in the group chat or a note.', ok: true })
    else {
      boxRef.current?.focus()
      boxRef.current?.select()
      setMsg({ text: 'Copy is blocked here: the text is selected, copy it by hand.', ok: false })
    }
  }
  const share = async () => {
    try {
      await navigator.share({ text })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) void copy()
    }
  }
  const save = () => {
    const name = `${event.id}-day${day}-${scope === 'mine' ? 'my-list' : 'full-list'}.txt`
    setMsg(saveTextFile(text, name) ? { text: `Saved ${name}. Check your Downloads.`, ok: true } : { text: 'This browser could not save the file. Use Copy.', ok: false })
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Share list as text"
      footer={
        <div className="sh-foot-col">
          {msg && (
            <p className={`mo-msg${msg.ok ? ' is-ok' : ''}`} role="status">
              {msg.ok && <IconCheck width={16} height={16} strokeWidth={3} />}
              {msg.text}
            </p>
          )}
          <div className="sh-foot-row">
            <button type="button" className="btn btn-primary" disabled={!lines} onClick={() => void copy()}>
              <IconCopy width={18} height={18} />
              Copy
            </button>
            {canShare ? (
              <button type="button" className="btn" disabled={!lines} onClick={() => void share()}>
                <IconShare width={18} height={18} />
                Share…
              </button>
            ) : (
              !handheld && (
                <button type="button" className="btn" disabled={!lines} onClick={save}>
                  <IconDownload width={18} height={18} />
                  Save as .txt
                </button>
              )
            )}
          </div>
        </div>
      }
    >
      <section className="sh-sec">
        <div className="seg mo-seg" role="group" aria-label="What to share">
          <button type="button" aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>
            My list · {mine.length}
          </button>
          <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
            All of Day {day} · {dayTargets.length}
          </button>
        </div>
        <label className="lt-name">
          <span className="lt-name-lbl">Your name (goes on the first line)</span>
          <input
            className="input"
            value={myName}
            maxLength={40}
            placeholder="Optional"
            autoComplete="nickname"
            onChange={(e) => setSettings({ myName: e.target.value })}
          />
        </label>
        {lines ? (
          <textarea
            ref={boxRef}
            className="input lt-box"
            readOnly
            value={text}
            rows={Math.min(lines + 1, 9)}
            aria-label="List as text"
            onFocus={(e) => e.currentTarget.select()}
          />
        ) : (
          <p className="lt-empty">
            {scope === 'mine' ? `Nothing in My list for Day ${day} yet. Pick circles in Browse first.` : `Nothing for Day ${day} yet. Load the candidates in More.`}
          </p>
        )}
        <p className="lt-note">
          One line each: must, want, maybe or got, then the space and the name. Friends paste it into <b>Add from text</b> to get the same list.
          {scope === 'all' ? ' Lines marked browse stay out of their My list.' : ''}
        </p>
      </section>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Add from text.

type Result = ListImport & { loadedSeed: boolean; switchedDay: number | null; prevDay: number; before: TargetItem[] }

export function AddFromTextSheet({
  open,
  onClose,
  incoming,
  onStructured,
}: {
  open: boolean
  onClose: () => void
  /** Text handed over from elsewhere (a file or paste in More → Data): added straight away. */
  incoming?: { text: string; n: number } | null
  /** A JSON backup or CSV was pasted here: let the caller preview it. Without it, say where to go. */
  onStructured?: (text: string, label: string) => void
}) {
  const { state, event, setTargets, setSettings, navigate } = useApp()
  const areaOf = useAreaOf()
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  const reset = () => {
    setResult(null)
    setErr(null)
  }
  const close = () => {
    if (result) setText('')
    reset()
    onClose()
  }

  async function add(raw: string, label = 'pasted text') {
    setErr(null)
    if (!raw.trim()) return
    const d = detectImport(raw, event.id)
    if (d.kind === 'targets' || d.kind === 'csv' || d.kind === 'layout') {
      if (onStructured) {
        setText('')
        onClose()
        onStructured(raw, label)
      } else setErr('This is a backup file or a CSV, not a text list. Open it in More → Data → Advanced.')
      return
    }
    if (d.kind === 'error' && /^\s*[[{]/.test(raw)) {
      setErr(d.message)
      return
    }
    const parsed = parseListText(raw, event.days)
    const day = parsed.day ?? state.settings.day
    setBusy(true)
    try {
      const before = state.targets
      let base = before
      // Lines match the researched candidates by code and name, so load them first
      // on a phone that doesn't have them yet (a fresh phone).
      let loadedSeed = false
      const seed = seeds.find((s) => s.id.includes(`day${day}`))
      if (seed && !base.some((t) => t.source && (t.day == null || t.day === day))) {
        try {
          base = mergeTargets(base, (await seed.load()).items, 'keep-mine').result
          loadedSeed = true
        } catch {
          /* match against what's here */
        }
      }
      const r = applyListText(base, parsed, { day, days: event.days, areaOf })
      if (loadedSeed || r.added || r.updated || r.created.length) setTargets(r.result)
      const switchedDay = day !== state.settings.day ? day : null
      if (switchedDay) setSettings({ day })
      setResult({ ...r, loadedSeed, switchedDay, prevDay: state.settings.day, before })
    } finally {
      setBusy(false)
    }
  }

  // Text handed over (More → Data paste or file): add it as soon as the sheet opens.
  const lastIncoming = useRef(0)
  useEffect(() => {
    if (!open || !incoming || incoming.n === lastIncoming.current) return
    lastIncoming.current = incoming.n
    setText(incoming.text)
    setResult(null)
    void add(incoming.text)
    // run once per handed-over text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, incoming])

  async function paste() {
    setErr(null)
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') throw new Error('unsupported')
      const t = await navigator.clipboard.readText()
      if (!t.trim()) setErr('The clipboard is empty.')
      else setText(t)
    } catch {
      setErr('Paste is blocked here. Long-press the box and choose Paste.')
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const f = input.files?.[0]
    if (!f) return
    try {
      if (f.size > MAX_TEXT_BYTES) {
        setErr('This file is too big to be a list.')
        return
      }
      const t = await readFileText(f)
      setText(t)
      await add(t, f.name)
    } catch {
      setErr('Could not read this file.')
    } finally {
      input.value = ''
    }
  }

  const undo = () => {
    if (!result) return
    setTargets(result.before)
    if (result.switchedDay) setSettings({ day: result.prevDay })
    setResult(null)
  }
  const openMine = () => {
    close()
    setSettings({ listView: 'mine' })
    navigate('list')
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={result ? 'Added from text' : 'Add from text'}
      footer={
        result ? (
          <>
            <button type="button" className="btn" onClick={undo}>
              Undo
            </button>
            <button type="button" className="btn btn-primary" onClick={openMine}>
              Open My list
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!text.trim() || busy} onClick={() => void add(text)}>
            {busy ? 'Adding…' : 'Add to My list'}
          </button>
        )
      }
    >
      {result ? (
        <ResultView r={result} onEdit={reset} />
      ) : (
        <section className="sh-sec">
          <p className="sh-note mo-paste-note">
            Paste a list a friend sent (from Messenger or Notes). One item per line, like <span className="lt-eg">must 東ア01ab 毛玉牛乳</span>
          </p>
          <textarea
            className="input mo-paste"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setErr(null)
            }}
            placeholder="Paste here"
            aria-label="List text to add"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
          />
          <div className="mo-paste-actions">
            <button type="button" className="btn" onClick={() => void paste()}>
              <IconClipboard width={18} height={18} />
              Paste
            </button>
            {text ? (
              <button type="button" className="btn btn-plain" onClick={() => setText('')}>
                Clear
              </button>
            ) : (
              <label className="btn btn-plain lt-file">
                <IconFile width={18} height={18} />
                Open a .txt file
                <input
                  className="mo-file"
                  type="file"
                  accept=".txt,text/plain,.json,.csv,application/json,text/csv"
                  aria-label="Open a text file with a list"
                  onChange={(e) => void onFile(e)}
                />
              </label>
            )}
          </div>
          {err && (
            <p className="notice lt-err" role="alert">
              <IconWarn />
              <span>{err}</span>
            </p>
          )}
          <p className="lt-note">Matched by space code, then by name. Circles the app doesn't know are added as new ones. Nothing is removed or un-ticked.</p>
        </section>
      )}
    </Sheet>
  )
}

function ResultView({ r, onEdit }: { r: Result; onEdit: () => void }) {
  const ok = r.added + r.updated + r.created.length > 0
  return (
    <section className="sh-sec">
      <div className="mo-done">
        {ok && (
          <span className="mo-done-icon">
            <IconCheck strokeWidth={3} />
          </span>
        )}
        <p className="lt-sum" role="status">
          {listImportSummary(r)}
        </p>
        {r.switchedDay && <p className="sh-note">This list is for Day {r.switchedDay}, so the app now shows Day {r.switchedDay}.</p>}
        {r.loadedSeed && <p className="sh-note">The researched candidates were loaded first, so the lines match them.</p>}
      </div>
      {r.unread.length > 0 && (
        <div className="lt-unread">
          <h3 className="sh-cap">Not understood</h3>
          <ul className="mo-issues">
            {r.unread.slice(0, 30).map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
          {r.unread.length > 30 && <p className="sh-note">… and {r.unread.length - 30} more.</p>}
          <p className="lt-note">Each line needs a word (must, want, maybe, got) or a space code like 東ア01ab, or a name the app knows.</p>
          <button type="button" className="btn btn-plain lt-again" onClick={onEdit}>
            Edit the text and add again
          </button>
        </div>
      )}
      {r.spots.length > 0 && (
        <p className="lt-note">
          {r.spots.length === 1 ? "One line is a friend's spot" : `${r.spots.length} lines are friends' spots`}. Paste those in Friends on the Map to pin them.
        </p>
      )}
    </section>
  )
}
