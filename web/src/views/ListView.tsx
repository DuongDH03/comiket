// List screen (P1.5, D10): "My list" (picked) vs "Browse" (candidates), grouped
// by hall then block/number, with search, filter chips, quick add and a
// one-tap "got it" on picked rows.
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Resolved } from '../data/resolve'
import type { TargetItem, TargetKind, TargetStatus } from '../data/schemas'
import { useApp } from '../store/store'
import { FILTER_TAGS, KIND_LABEL, PRIORITY_LABEL, STATUS_LABEL, hallLong, hallName, nextSlot, nowInTokyo } from '../ui/format'
import { IconPlus, IconSearch, IconStar } from '../ui/icons'
import './ListView.css'
import { QuickAdd } from './QuickAdd'

/** Venue order for hall groups; anything else follows, then "Hall unknown". */
const HALL_ORDER = ['E1', 'E2', 'E3', 'E7', 'E8', 'W1', 'W2', 'W3', 'W4', 'S1', 'S2', 'S3', 'S4']
const KIND_ORDER: TargetKind[] = ['circle', 'corporate', 'cosplayer', 'area', 'other']
const WEEKDAY_EN: Record<string, string> = { 月: 'Mon', 火: 'Tue', 水: 'Wed', 木: 'Thu', 金: 'Fri', 土: 'Sat', 日: 'Sun' }
const PRIORITY_PILL = { 1: 'pill pill-must', 2: 'pill pill-want', 3: 'pill pill-maybe' } as const
const STATUS_PILL: Record<TargetStatus, string> = { todo: 'pill', got: 'pill pill-ok', soldout: 'pill pill-bad', skipped: 'pill' }
/** Ignore row-button taps this soon after a scroll (momentum-scroll safety). */
const SCROLL_GUARD_MS = 350

type Filters = { q: string; kinds: TargetKind[]; tags: string[]; hideDone: boolean; mustOnly: boolean }
const NO_FILTERS: Filters = { q: '', kinds: [], tags: [], hideDone: false, mustOnly: false }
// ListView unmounts on tab switch; keep filters for the session.
let savedFilters: Filters = NO_FILTERS

/** Case-, width- and kana-insensitive search key. */
function fold(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
}

type Row = { t: TargetItem; r: Resolved | undefined }
type Group = { hall: string | null; rows: Row[] }

function hallRank(h: string | null | undefined): number {
  if (!h) return 1000
  const i = HALL_ORDER.indexOf(h)
  return i >= 0 ? i : 100
}

/** Sort within a hall: block, then number; corporate booths by booth number. */
function compareRows(a: Row, b: Row): number {
  const ha = hallRank(a.r?.hall)
  const hb = hallRank(b.r?.hall)
  if (ha !== hb) return ha - hb
  if (ha === 100 && a.r?.hall !== b.r?.hall) return (a.r?.hall ?? '').localeCompare(b.r?.hall ?? '')
  const ba = a.r?.parsed?.kind === 'booth' ? 1 : 0
  const bb = b.r?.parsed?.kind === 'booth' ? 1 : 0
  if (ba !== bb) return ba - bb
  const blA = a.r?.block ?? ''
  const blB = b.r?.block ?? ''
  if (blA !== blB) return blA < blB ? -1 : 1 // code-point order: kana order, case-sensitive
  const na = a.r?.parsed?.kind === 'booth' ? Number(a.r.parsed.no) : (a.r?.number ?? 0)
  const nb = b.r?.parsed?.kind === 'booth' ? Number(b.r.parsed.no) : (b.r?.number ?? 0)
  if (na !== nb) return na - nb
  return a.t.name.localeCompare(b.t.name, 'ja')
}

function useNowHHMM(enabled: boolean): string {
  const [now, setNow] = useState(() => nowInTokyo())
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => setNow(nowInTokyo()), 30_000)
    return () => clearInterval(id)
  }, [enabled])
  return now
}

export function ListView() {
  const { state, event, model, dayTargets, resolved, patchTarget, setSettings, navigate, openTarget } = useApp()
  const view = state.settings.listView
  const day = state.settings.day

  const [filters, setFiltersRaw] = useState<Filters>(savedFilters)
  const setFilters = useCallback((f: Filters | ((p: Filters) => Filters)) => {
    setFiltersRaw((prev) => {
      const next = typeof f === 'function' ? f(prev) : f
      savedFilters = next
      return next
    })
  }, [])
  const [doneOpen, setDoneOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [flashId, setFlashId] = useState<string | null>(() => state.focus?.targetId ?? null)
  const [toast, setToast] = useState<{ id: string; text: string; prev: TargetStatus } | null>(null)
  // Items toggled with ☆ stay visible in the current view until you switch views,
  // so a mis-tap can be undone in place instead of the row vanishing.
  const [sticky, setSticky] = useState<{ view: string; ids: ReadonlySet<string> }>({ view, ids: new Set() })
  const stickyIds = sticky.view === view ? sticky.ids : null

  const lastScroll = useRef(0)
  useEffect(() => {
    const on = () => (lastScroll.current = performance.now())
    document.addEventListener('scroll', on, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', on, { capture: true })
  }, [])
  // Reads a ref only, so the callbacks below stay stable for the memoised rows.
  const scrolledRecently = useCallback(() => performance.now() - lastScroll.current < SCROLL_GUARD_MS, [])

  const hasTimes = useMemo(() => dayTargets.some((t) => t.times.length > 0), [dayTargets])
  const now = useNowHHMM(hasTimes)

  const focusHalls = useMemo(() => {
    const f = state.focus
    const hs = f?.halls?.length ? f.halls : f?.hall ? [f.hall] : null
    return hs ? new Set(hs) : null
  }, [state.focus])

  const counts = useMemo(() => {
    let mine = 0
    for (const t of dayTargets) if (t.picked) mine++
    return { mine, browse: dayTargets.length - mine }
  }, [dayTargets])

  const haystack = useMemo(() => {
    const m = new Map<string, string>()
    for (const t of dayTargets) {
      const display = resolved.get(t.id)?.display
      // The display code also without its dash, so "東コ60" finds 木東コ-60b.
      const parts = [t.name, t.nameAlt, t.author, display, display?.replace(/-/g, ''), t.where, t.notes]
      m.set(t.id, fold(parts.filter(Boolean).join('\n')))
    }
    return m
  }, [dayTargets, resolved])

  const kindsPresent = useMemo(() => {
    const s = new Set(dayTargets.map((t) => t.kind))
    return KIND_ORDER.filter((k) => s.has(k))
  }, [dayTargets])
  const tagsPresent = useMemo(() => {
    const s = new Set(dayTargets.flatMap((t) => t.tags))
    return FILTER_TAGS.filter((t) => s.has(t) || filters.tags.includes(t))
  }, [dayTargets, filters.tags])

  // Filter + sort + group (memoised; ~100 items).
  const { groups, done, shown } = useMemo(() => {
    const q = fold(filters.q.trim())
    const terms = q ? q.split(/\s+/) : []
    const kinds = filters.kinds.length ? new Set(filters.kinds) : null
    const rows: Row[] = []
    for (const t of dayTargets) {
      const inView = view === 'mine' ? t.picked : !t.picked
      if (!inView && !stickyIds?.has(t.id)) continue
      const r = resolved.get(t.id)
      if (focusHalls && !(r?.hall && focusHalls.has(r.hall))) continue
      if (kinds && !kinds.has(t.kind)) continue
      if (filters.tags.length && !filters.tags.every((g) => t.tags.includes(g))) continue
      if (filters.mustOnly && t.priority !== 1) continue
      if (terms.length) {
        const h = haystack.get(t.id) ?? ''
        if (!terms.every((x) => h.includes(x))) continue
      }
      rows.push({ t, r })
    }
    rows.sort(compareRows)
    const todo = rows.filter((x) => x.t.status === 'todo')
    const doneRows = filters.hideDone ? [] : rows.filter((x) => x.t.status !== 'todo')
    const byHall = new Map<string | null, Row[]>()
    for (const x of todo) {
      const h = x.r?.hall ?? null
      const g = byHall.get(h)
      if (g) g.push(x)
      else byHall.set(h, [x])
    }
    const groups: Group[] = [...byHall].map(([hall, rows]) => ({ hall, rows })) // insertion order == sorted order
    return { groups, done: doneRows, shown: todo.length + doneRows.length }
  }, [dayTargets, resolved, view, stickyIds, focusHalls, filters, haystack])

  // A flashed row inside the collapsed Done section opens it.
  const doneShown = doneOpen || (!!flashId && done.some((x) => x.t.id === flashId))

  const filtersActive =
    !!filters.q.trim() || filters.kinds.length > 0 || filters.tags.length > 0 || filters.hideDone || filters.mustOnly || !!focusHalls

  // Flash + scroll to a row (new item, or a map "show in list" focus).
  useEffect(() => {
    if (!flashId) return
    const raf = requestAnimationFrame(() => {
      document.querySelector(`[data-row-id="${CSS.escape(flashId)}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
    const id = setTimeout(() => setFlashId(null), 2400)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(id)
    }
  }, [flashId])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(id)
  }, [toast])

  const onStar = useCallback(
    (t: TargetItem) => {
      if (scrolledRecently()) return
      patchTarget(t.id, { picked: !t.picked })
      setSticky((s) => {
        const ids = new Set(s.view === view ? s.ids : [])
        ids.add(t.id)
        return { view, ids }
      })
    },
    [patchTarget, view, scrolledRecently],
  )
  const onGot = useCallback(
    (t: TargetItem) => {
      if (scrolledRecently()) return
      patchTarget(t.id, { status: 'got' })
      setToast({ id: t.id, text: `Got it: ${t.name}`, prev: t.status })
    },
    [patchTarget, scrolledRecently],
  )
  const onOpen = useCallback((id: string) => openTarget(id), [openTarget])
  const closeAdd = useCallback(() => setAddOpen(false), [])
  const onAdded = useCallback(
    (id: string) => {
      if (view !== 'mine') setSettings({ listView: 'mine' })
      setFilters((f) => (f.q ? { ...f, q: '' } : f))
      setFlashId(id)
    },
    [view, setSettings, setFilters],
  )

  const dayInfo = event.days.find((d) => d.day === day)
  const dayLabel = dayInfo
    ? `Day ${day} · ${WEEKDAY_EN[dayInfo.weekdayJa] ?? ''} ${dayInfo.date.slice(5).replace('-', '/')} (${dayInfo.weekdayJa})`
    : `Day ${day}`
  const floorOf = (h: string | null | undefined) => (h ? model.halls.get(h)?.floor : undefined)

  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  const renderRow = (x: Row) => (
    <ListRow
      key={x.t.id}
      t={x.t}
      r={x.r}
      now={now}
      floor4={floorOf(x.r?.hall) === 4}
      flash={flashId === x.t.id}
      onOpen={onOpen}
      onStar={onStar}
      onGot={onGot}
    />
  )

  let body: ReactNode
  if (state.targets.length === 0) {
    body = (
      <div className="empty lv-empty">
        <p className="lv-empty-title">No targets yet</p>
        <p>Load the researched candidates for C109 Day 3, then ☆ the ones you want to visit. Or add your own with +.</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('import')}>
          Load C109 Day 3 candidates
        </button>
      </div>
    )
  } else if (dayTargets.length === 0) {
    body = (
      <div className="empty lv-empty">
        <p className="lv-empty-title">Nothing for Day {day}</p>
        <p>Your targets are on other days. Change the day in Settings, or add one with +.</p>
      </div>
    )
  } else if (view === 'mine' && counts.mine === 0 && !stickyIds?.size) {
    body = (
      <div className="empty lv-empty">
        <p className="lv-empty-title">My list is empty</p>
        <p>Tap ☆ on items in Browse to add the booths you want to visit, or type a space code with +.</p>
        <button type="button" className="btn btn-primary" onClick={() => setSettings({ listView: 'browse' })}>
          Browse {counts.browse} candidates
        </button>
      </div>
    )
  } else if (view === 'browse' && counts.browse === 0 && !stickyIds?.size) {
    body = (
      <div className="empty lv-empty">
        <p className="lv-empty-title">Everything is in My list</p>
        <p>Items you un-☆ in My list come back here.</p>
      </div>
    )
  } else if (shown === 0) {
    body = (
      <div className="empty lv-empty">
        <p className="lv-empty-title">No matches</p>
        {filtersActive && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setFilters(NO_FILTERS)
              if (focusHalls) navigate('list')
            }}
          >
            Clear filters
          </button>
        )}
      </div>
    )
  } else {
    body = (
      <>
        {groups.map((g) => (
          <section key={g.hall ?? '-'} className="lv-group">
            <h2 className="lv-gh">
              <span className="lv-gh-name">
                {g.hall ? hallLong(g.hall) : 'Hall unknown'}
                {floorOf(g.hall) === 4 && <span className="pill">4F</span>}
              </span>
              <span className="lv-gh-count">{g.rows.length}</span>
            </h2>
            <ul className="lv-rows">{g.rows.map(renderRow)}</ul>
          </section>
        ))}
        {done.length > 0 && (
          <section className="lv-group lv-done">
            <h2 className="lv-gh">
              <button type="button" className="lv-done-toggle" aria-expanded={doneShown} onClick={() => setDoneOpen(!doneShown)}>
                <span className="lv-caret" aria-hidden>
                  {doneShown ? '▾' : '▸'}
                </span>
                Done ({done.length})
              </button>
            </h2>
            {doneShown && <ul className="lv-rows">{done.map(renderRow)}</ul>}
          </section>
        )}
      </>
    )
  }

  return (
    <div className="listview">
      <header className="lv-head">
        <div className="lv-top">
          <span className="lv-day small">{dayLabel}</span>
        </div>
        <div className="seg" role="group" aria-label="List view">
          <button type="button" aria-pressed={view === 'mine'} onClick={() => setSettings({ listView: 'mine' })}>
            ★ My list ({counts.mine})
          </button>
          <button type="button" aria-pressed={view === 'browse'} onClick={() => setSettings({ listView: 'browse' })}>
            Browse ({counts.browse})
          </button>
        </div>
        <div className="lv-search">
          <IconSearch className="lv-search-icon" width={18} height={18} />
          <input
            className="input"
            type="search"
            inputMode="search"
            enterKeyHint="search"
            placeholder="Search name, author, space, notes"
            aria-label="Search"
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {filters.q && (
            <button type="button" className="lv-search-clear" aria-label="Clear search" onClick={() => setFilters((f) => ({ ...f, q: '' }))}>
              ✕
            </button>
          )}
        </div>
        <div className="chips lv-chips" role="toolbar" aria-label="Filters">
          {focusHalls && (
            <button type="button" className="chip lv-chip-focus" aria-pressed="true" onClick={() => navigate('list')} aria-label="Remove hall filter">
              {[...focusHalls].map(hallName).join(' ')} ✕
            </button>
          )}
          {kindsPresent.length > 1 &&
            kindsPresent.map((k) => (
              <button
                key={k}
                type="button"
                className="chip"
                aria-pressed={filters.kinds.includes(k)}
                onClick={() => setFilters((f) => ({ ...f, kinds: toggleIn(f.kinds, k) }))}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          {tagsPresent.map((g) => (
            <button
              key={g}
              type="button"
              className="chip"
              aria-pressed={filters.tags.includes(g)}
              onClick={() => setFilters((f) => ({ ...f, tags: toggleIn(f.tags, g) }))}
            >
              {g}
            </button>
          ))}
          <button type="button" className="chip" aria-pressed={filters.hideDone} onClick={() => setFilters((f) => ({ ...f, hideDone: !f.hideDone }))}>
            Hide done
          </button>
          <button type="button" className="chip" aria-pressed={filters.mustOnly} onClick={() => setFilters((f) => ({ ...f, mustOnly: !f.mustOnly }))}>
            Must only
          </button>
        </div>
      </header>

      <div className="lv-body">{body}</div>

      {toast && (
        <div className="lv-toast" role="status">
          <span className="lv-toast-text">{toast.text}</span>
          <button
            type="button"
            className="btn"
            onClick={() => {
              patchTarget(toast.id, { status: toast.prev })
              setToast(null)
            }}
          >
            Undo
          </button>
        </div>
      )}

      <button type="button" className="lv-fab" aria-label="Add a target" onClick={() => setAddOpen(true)}>
        <IconPlus width={28} height={28} />
      </button>

      {addOpen && <QuickAdd onClose={closeAdd} onSaved={onAdded} />}
    </div>
  )
}

type RowProps = {
  t: TargetItem
  r: Resolved | undefined
  now: string
  floor4: boolean
  flash: boolean
  onOpen: (id: string) => void
  onStar: (t: TargetItem) => void
  onGot: (t: TargetItem) => void
}

const ListRow = memo(function ListRow({ t, r, now, floor4, flash, onOpen, onStar, onGot }: RowProps) {
  const slot = t.times.length ? nextSlot(t, now) : null
  const isTodo = t.status === 'todo'
  const display = r?.display || t.where
  return (
    <li className={`lv-row${isTodo ? '' : ' is-done'}${flash ? ' is-flash' : ''}`} data-row-id={t.id}>
      <button
        type="button"
        className={`lv-star${t.picked ? ' is-on' : ''}`}
        aria-pressed={t.picked}
        aria-label={t.picked ? `Remove ${t.name} from My list` : `Add ${t.name} to My list`}
        onClick={() => onStar(t)}
      >
        <IconStar filled={t.picked} width={26} height={26} />
      </button>
      <button type="button" className="lv-main" onClick={() => onOpen(t.id)}>
        <span className="lv-name">{t.name}</span>
        {t.nameAlt && <span className="lv-alt">{t.nameAlt}</span>}
        <span className="lv-meta">
          {display && <span className="lv-code mono">{display}</span>}
          {r?.hall && (
            <span className="pill">
              {hallName(r.hall)}
              {floor4 ? ' 4F' : ''}
            </span>
          )}
          <span className={PRIORITY_PILL[t.priority]}>{PRIORITY_LABEL[t.priority]}</span>
          {!isTodo && <span className={STATUS_PILL[t.status]}>{STATUS_LABEL[t.status]}</span>}
          {t.source?.confidence === 'unverified' && <span className="pill pill-warn">unverified</span>}
        </span>
        {(t.tags.length > 0 || slot) && (
          <span className="lv-meta lv-meta2">
            {slot && <span className="lv-slot">⏰ {slot}</span>}
            {t.tags.slice(0, 3).map((g) => (
              <span key={g} className="lv-tag">
                {g}
              </span>
            ))}
          </span>
        )}
      </button>
      {t.picked && isTodo && (
        <button type="button" className="lv-got" aria-label={`Got it: ${t.name}`} onClick={() => onGot(t)}>
          <span className="lv-got-check" aria-hidden>
            ✓
          </span>
          <span className="lv-got-label">Got it</span>
        </button>
      )}
    </li>
  )
})
