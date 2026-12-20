// More → Day, install & offline checklist, About, Reset (ARCHITECTURE "Screens"
// 4, "Offline and update model"). Browser capability checks are feature-detected:
// iOS lacks some of them.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { venue } from '../data/bundled'
import type { EventDay, HallUse } from '../data/schemas'
import { geoPermission } from '../hooks/useGeolocation'
import { useApp } from '../store/store'
import { hallName } from '../ui/format'
import { LogoMark } from '../ui/Brand'
import { IconExternal } from '../ui/icons'
import { IconCheck, IconChevronDown, IconChevronRight, IconInfo, Sheet } from '../ui/Sheet'
import './ImportSettings.css'

const REPO_URL = 'https://github.com/DuongDH03/comiket'

type Mark = 'ok' | 'todo' | 'info'
const MARK_LABEL: Record<Mark, string> = { ok: 'Done', todo: 'Not done yet', info: 'Tip' }

function isStandalone(): boolean {
  try {
    if (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) return true
  } catch {
    // very old browsers: fall through
  }
  return (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function isIOS(): boolean {
  try {
    const ua = navigator.userAgent
    return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  } catch {
    return false
  }
}

/** Storage persistence and location permission, both possibly unsupported. */
async function probe(): Promise<{ persisted: boolean | null; geo: string }> {
  let persisted: boolean | null = null
  try {
    const p = await navigator.storage?.persisted?.()
    if (typeof p === 'boolean') persisted = p
  } catch {
    // not supported: stays unknown
  }
  return { persisted, geo: await geoPermission() }
}

/** "1日目" / "12/29 (火)" */
function dayLabel(d: EventDay): { top: string; bottom: string } {
  const [, m, dd] = d.date.split('-')
  return { top: `${d.day}日目`, bottom: `${Number(m)}/${Number(dd)} (${d.weekdayJa})` }
}

const HOURS_LABEL: Record<string, string> = {
  circles: 'Circles',
  corporate: 'Corporate booths',
  'cosplay-areas': 'Cosplay areas',
  'cosplay-registration': 'Cosplay registration',
}
const USE_LABEL: Record<HallUse, string> = {
  circles: 'Circle halls',
  corporate: 'Corporate',
  cosplay: 'Cosplay',
  closed: 'Closed',
}

function layoutLabel(source: string | null): string {
  if (!source) return 'Loaded.'
  if (source.startsWith('bundled:')) return 'Bundled with the app.'
  if (source.startsWith('file:')) return `Imported from ${source.slice(5)}.`
  return source
}

function Check({ mark, title, children }: { mark: Mark; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="grp-block mo-check">
      <span className={`mo-mark is-${mark}`} role="img" aria-label={MARK_LABEL[mark]}>
        {mark === 'ok' ? <IconCheck width={14} height={14} strokeWidth={3.2} /> : mark === 'info' ? <IconInfo width={16} height={16} /> : null}
      </span>
      <div className="mo-check-body">
        <div className="mo-check-title">{title}</div>
        {children}
      </div>
    </div>
  )
}

export function SettingsSections({ onExport }: { onExport: () => void }) {
  const { state, event, setSettings, navigate, resetAll, setGuideOpen } = useApp()
  const day = state.settings.day

  // --- install checklist state -------------------------------------------
  const [installed] = useState(isStandalone)
  const [ios] = useState(isIOS)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [persistMsg, setPersistMsg] = useState<string | null>(null)
  const [geo, setGeo] = useState<string>('unknown')
  const [geoMsg, setGeoMsg] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const run = () =>
      void probe().then((r) => {
        if (!alive) return
        if (r.persisted != null) setPersisted(r.persisted)
        // iOS may not answer the Permissions API; keep a grant we saw ourselves.
        setGeo((cur) => (r.geo === 'unknown' && cur === 'granted' ? cur : r.geo))
      })
    run()
    // Coming back from iOS Settings: re-check.
    const onVis = () => {
      if (document.visibilityState === 'visible') run()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  async function protect() {
    setPersistMsg(null)
    try {
      if (typeof navigator.storage?.persist !== 'function') throw new Error('unsupported')
      const ok = await navigator.storage.persist()
      setPersisted(ok)
      if (!ok) setPersistMsg('The browser said no. Opening the app from its Home Screen icon usually protects the data anyway.')
    } catch {
      setPersistMsg("This browser can't do that. An app opened from the Home Screen keeps its data anyway.")
    }
  }

  function askLocation() {
    setGeoMsg(null)
    if (!('geolocation' in navigator)) {
      setGeoMsg('This browser has no location support.')
      return
    }
    try {
      navigator.geolocation.getCurrentPosition(
        () => {
          setGeo('granted')
          setGeoMsg('Location works.')
        },
        (e) => {
          if (e.code === e.PERMISSION_DENIED) setGeo('denied')
          setGeoMsg(e.code === e.PERMISSION_DENIED ? 'Location is blocked. See the steps.' : 'No fix yet (fine indoors). Permission is what matters.')
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
      )
    } catch {
      setGeoMsg('Could not ask for location here.')
    }
  }

  const total = state.targets.length
  const mine = useMemo(() => state.targets.filter((t) => t.picked).length, [state.targets])

  const marks: Mark[] = [installed ? 'ok' : 'todo', persisted === true ? 'ok' : 'todo', total > 0 && mine > 0 ? 'ok' : 'todo', state.layout ? 'ok' : 'todo', geo === 'granted' ? 'ok' : 'todo']
  const left = marks.filter((m) => m !== 'ok').length
  const [checksOpen, setChecksOpen] = useState(() => !isStandalone())

  // --- event info ----------------------------------------------------------
  const hours = event.hours.filter((h) => h.days.includes(day))
  const hallGroups = useMemo(() => {
    const g: Record<HallUse, string[]> = { circles: [], corporate: [], cosplay: [], closed: [] }
    for (const h of event.halls) for (const u of h.use) g[u].push(h.hall)
    return g
  }, [event.halls])
  const closedNotes = [...new Set(event.halls.filter((h) => h.use.includes('closed') && h.note).map((h) => h.note!))]

  // --- reset ---------------------------------------------------------------
  const [resetOpen, setResetOpen] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  async function doReset() {
    setResetBusy(true)
    try {
      await resetAll()
      setResetDone(true)
      setResetOpen(false)
    } finally {
      setResetBusy(false)
    }
  }

  return (
    <>
      <h2 className="grp-cap">Guide</h2>
      <div className="grp">
        <button type="button" className="grp-row mo-link" onClick={() => setGuideOpen(true)}>
          <span className="grp-main mo-stack">
            How it works
            <span className="grp-sub">Comiket, the venue layout, space codes, this app</span>
          </span>
          <IconChevronRight className="grp-chev" />
        </button>
      </div>

      <h2 className="grp-cap">Event day</h2>
      <div className="grp">
        <div className="grp-block">
          <div className="seg mo-days" role="group" aria-label="Event day">
            {event.days.map((d) => {
              const l = dayLabel(d)
              return (
                <button key={d.day} type="button" aria-pressed={d.day === day} onClick={() => setSettings({ day: d.day })}>
                  <span className="mo-day-top">{l.top}</span>
                  <span className="mo-day-sub">{l.bottom}</span>
                </button>
              )
            })}
          </div>
        </div>
        {hours.map((h, i) => (
          <div key={i} className="grp-row mo-kv">
            <span className="grp-main">{HOURS_LABEL[h.what] ?? h.what.replace(/-/g, ' ')}</span>
            <span className="grp-value mo-time">{h.open ? `${h.open}–${h.close}` : `until ${h.close}`}</span>
          </div>
        ))}
        {(['circles', 'corporate', 'cosplay', 'closed'] as const).map((u) =>
          hallGroups[u].length ? (
            <div key={u} className="grp-row mo-kv">
              <span className="grp-main">{USE_LABEL[u]}</span>
              <span className="grp-value">{hallGroups[u].map(hallName).join(' ')}</span>
            </div>
          ) : null,
        )}
      </div>
      {closedNotes.length > 0 && <p className="grp-foot">Closed: {closedNotes.join('; ')}</p>}

      <h2 className="grp-cap">Install & offline</h2>
      <div className="grp mo-checks">
        <button type="button" className="grp-row mo-checks-head" aria-expanded={checksOpen} onClick={() => setChecksOpen((o) => !o)}>
          <span className={`mo-progress${left === 0 ? ' is-ok' : ''}`} aria-hidden>
            {left === 0 ? <IconCheck width={16} height={16} strokeWidth={3} /> : `${marks.length - left}/${marks.length}`}
          </span>
          <span className="grp-main">
            <span className="grp-title">{left === 0 ? 'Ready for event day' : `${left} thing${left === 1 ? '' : 's'} to do before the event`}</span>
            <span className="grp-sub">Do this at home on Wi-Fi. There's no signal inside Big Sight.</span>
          </span>
          <IconChevronDown className="grp-chev mo-chev" />
        </button>
        {checksOpen && (
          <>
            <Check mark={installed ? 'ok' : 'todo'} title={installed ? 'Installed as an app' : 'Add to Home Screen'}>
              {!installed && (
                <p className="mo-check-text">
                  {ios ? (
                    <>
                      In <b>Safari</b>: Share <span aria-hidden>→</span> <b>Add to Home Screen</b>, then open it from the icon.
                    </>
                  ) : (
                    <>
                      In Chrome: ⋮ <span aria-hidden>→</span> <b>Install app</b>, then open it from the icon.
                    </>
                  )}
                </p>
              )}
            </Check>

            <Check mark={persisted === true ? 'ok' : 'todo'} title={persisted === true ? 'Storage protected' : 'Protect storage'}>
              {persisted !== true && (
                <div className="mo-check-act">
                  <p className="mo-check-text">So the phone never clears it when space runs low.</p>
                  <button type="button" className="btn mo-small" onClick={() => void protect()}>
                    Protect
                  </button>
                </div>
              )}
              {persistMsg && <p className="mo-check-text">{persistMsg}</p>}
            </Check>

            <Check mark={total > 0 && mine > 0 ? 'ok' : 'todo'} title={total === 0 ? 'Load candidates' : mine === 0 ? 'Pick your circles' : `${mine} circles in My list`}>
              {total === 0 ? (
                <div className="mo-check-act">
                  <p className="mo-check-text">Nothing loaded yet.</p>
                  <button
                    type="button"
                    className="btn mo-small"
                    onClick={() => document.getElementById('more-cand')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  >
                    Go to Load
                  </button>
                </div>
              ) : mine === 0 ? (
                <div className="mo-check-act">
                  <p className="mo-check-text">{total} loaded. ☆ the ones you want.</p>
                  <button
                    type="button"
                    className="btn mo-small"
                    onClick={() => {
                      setSettings({ listView: 'browse' })
                      navigate('list')
                    }}
                  >
                    Browse
                  </button>
                </div>
              ) : null}
            </Check>

            <Check mark={state.layout ? 'ok' : 'todo'} title={state.layout ? 'Booth layout loaded' : 'No booth layout yet'}>
              <p className="mo-check-text">{state.layout ? layoutLabel(state.layoutSource) : 'Markers show per hall (approx.) until a layout is loaded.'}</p>
            </Check>

            <Check mark={geo === 'granted' ? 'ok' : 'todo'} title={geo === 'granted' ? 'Location allowed' : geo === 'denied' ? 'Location is blocked' : 'Allow location'}>
              {geo !== 'granted' && (
                <>
                  <div className="mo-check-act">
                    <p className="mo-check-text">Tap Ask and choose Allow.</p>
                    <button type="button" className="btn mo-small" onClick={askLocation}>
                      Ask
                    </button>
                  </div>
                  <details className="mo-steps">
                    <summary>If it's blocked</summary>
                    <p className="mo-check-text">
                      {ios
                        ? 'iPhone Settings → Privacy & Security → Location Services → Safari Websites → While Using the App. Then Settings → Apps → Safari → Location → Ask.'
                        : 'Chrome → ⋮ → Settings → Site settings → Location → allow this site.'}
                    </p>
                  </details>
                </>
              )}
              {geoMsg && <p className="mo-check-text">{geoMsg}</p>}
            </Check>

            <Check mark="info" title="Test offline once">
              <p className="mo-check-text">Airplane mode on, close the app, reopen it. The map, list and ticks must all be there.</p>
            </Check>
          </>
        )}
      </div>
      <p className="grp-foot">The Home Screen app keeps its own data, separate from Safari. Load or import again after installing.</p>

      <h2 className="grp-cap">About</h2>
      <div className="grp">
        <div className="grp-block mo-about-head">
          <div className="mo-about-name">
            <LogoMark size={30} />
            Ariake Planner
          </div>
          <p className="mo-about">
            An offline planner for {event.name.en ?? event.name.ja}. Unofficial fan research, not from Comiket or Tokyo Big Sight: halls, hours and spaces
            can change, so recheck official announcements before the event.
          </p>
        </div>
        {event.checkedOn && (
          <div className="grp-row mo-kv">
            <span className="grp-main">Event data checked</span>
            <span className="grp-value mo-time">{event.checkedOn}</span>
          </div>
        )}
        <div className="grp-block">
          <p className="mo-about mo-attrib">{venue.attribution}</p>
        </div>
        <a className="grp-row mo-link" href={REPO_URL} target="_blank" rel="noopener noreferrer">
          <span className="grp-main">Source on GitHub</span>
          <IconExternal className="grp-chev" />
        </a>
      </div>

      <h2 className="grp-cap">Reset</h2>
      <div className="grp">
        <button
          type="button"
          className="grp-row is-destructive"
          onClick={() => {
            setResetDone(false)
            setResetOpen(true)
          }}
        >
          Reset all data on this phone…
        </button>
      </div>
      {resetDone ? (
        <p className="grp-foot mo-reset-done" role="status">
          All data on this phone was reset.
        </p>
      ) : (
        <p className="grp-foot">Deletes your list, ticks, imported layout and settings.</p>
      )}

      <Sheet
        open={resetOpen}
        onClose={() => !resetBusy && setResetOpen(false)}
        title="Reset this phone?"
        footer={
          <div className="sh-foot-col">
            <button type="button" className="btn mo-destroy" onClick={() => void doReset()} disabled={resetBusy}>
              {resetBusy ? 'Deleting…' : 'Delete everything'}
            </button>
            <button
              type="button"
              className="btn"
              disabled={resetBusy || total === 0}
              onClick={() => {
                setResetOpen(false)
                onExport()
              }}
            >
              Export a backup first
            </button>
          </div>
        }
      >
        <p className="sh-text">
          This deletes {total} item{total === 1 ? '' : 's'}, your picks and ticks, any imported layout and your settings. It can't be undone.
        </p>
      </Sheet>
    </>
  )
}
