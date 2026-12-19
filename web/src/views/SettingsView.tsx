// Settings / About (ARCHITECTURE "Screens" 4, "Offline and update model"):
// install checklist, event day, event facts, attribution, reset.
// Browser capability checks are feature-detected: iOS lacks some of them.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { venue } from '../data/bundled'
import type { EventDay, HallUse } from '../data/schemas'
import { geoPermission } from '../hooks/useGeolocation'
import { useApp } from '../store/store'
import { hallName } from '../ui/format'
import './ImportSettings.css'

const REPO_URL = 'https://github.com/DuongDH03/comiket'

type Mark = 'ok' | 'bad' | 'warn' | 'unknown' | 'info'
const MARK_GLYPH: Record<Mark, string> = { ok: '✓', bad: '✕', warn: '!', unknown: '?', info: 'i' }
const MARK_LABEL: Record<Mark, string> = { ok: 'Done', bad: 'Not done', warn: 'Check', unknown: 'Unknown', info: 'Tip' }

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

/** "1日目 12/29(火)" */
function dayLabel(d: EventDay): { top: string; bottom: string } {
  const [, m, dd] = d.date.split('-')
  return { top: `${d.day}日目`, bottom: `${Number(m)}/${Number(dd)}(${d.weekdayJa})` }
}

const HOURS_LABEL: Record<string, string> = {
  circles: 'Circles',
  corporate: 'Corporate booths',
  'cosplay-areas': 'Cosplay areas',
  'cosplay-registration': 'Cosplay registration',
}
const USE_LABEL: Record<HallUse, string> = {
  circles: 'Circles',
  corporate: 'Corporate',
  cosplay: 'Cosplay',
  closed: 'Closed',
}

function layoutLabel(source: string | null): string {
  if (!source) return 'loaded'
  if (source.startsWith('bundled:')) return `bundled with the app (${source.slice(8)})`
  if (source.startsWith('file:')) return `imported from ${source.slice(5)}`
  return source
}

function Check({ mark, title, children }: { mark: Mark; title: ReactNode; children?: ReactNode }) {
  return (
    <li className="st-check">
      <span className={`st-mark st-mark-${mark}`} role="img" aria-label={MARK_LABEL[mark]}>
        {MARK_GLYPH[mark]}
      </span>
      <div className="st-check-body">
        <div className="st-check-title">{title}</div>
        {children}
      </div>
    </li>
  )
}

export function SettingsView() {
  const { state, event, setSettings, navigate, resetAll } = useApp()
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
      if (!ok)
        setPersistMsg(
          'The browser said no. Installing to the Home Screen is what usually protects the data; open the app from its icon and try again.',
        )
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
          setGeoMsg(e.code === e.PERMISSION_DENIED ? 'Location is blocked. See the steps above.' : 'No fix yet (that is fine indoors); permission is what matters.')
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
      )
    } catch {
      setGeoMsg('Could not ask for location here.')
    }
  }

  const total = state.targets.length
  const mine = useMemo(() => state.targets.filter((t) => t.picked).length, [state.targets])

  // --- event info ----------------------------------------------------------
  const hours = event.hours.filter((h) => h.days.includes(day))
  const hallGroups = useMemo(() => {
    const g: Record<HallUse, string[]> = { circles: [], corporate: [], cosplay: [], closed: [] }
    for (const h of event.halls) for (const u of h.use) g[u].push(h.hall)
    return g
  }, [event.halls])
  const closedNotes = [...new Set(event.halls.filter((h) => h.use.includes('closed') && h.note).map((h) => h.note!))]
  const curDay = event.days.find((d) => d.day === day)

  // --- danger zone ---------------------------------------------------------
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0) // 0 idle, 1 confirm, 2 working
  const [resetDone, setResetDone] = useState(false)
  async function doReset() {
    setResetStep(2)
    try {
      await resetAll()
      setResetDone(true)
    } finally {
      setResetStep(0)
    }
  }

  return (
    <div className="view-pad settingsview">
      <h1 className="view-title">Settings</h1>

      <section className="st-section" aria-labelledby="st-check">
        <h2 id="st-check">Install checklist</h2>
        <p className="muted small">Do this at home on Wi-Fi before the event. There is no usable signal inside Big Sight.</p>
        <ul className="st-checks card">
          <Check mark={installed ? 'ok' : 'bad'} title={installed ? 'Installed as an app' : 'Not installed yet'}>
            {installed ? (
              <p className="small muted">Running from the Home Screen icon.</p>
            ) : (
              <div className="small muted">
                <p className={ios ? 'st-hl' : undefined}>
                  <b>iPhone:</b> open this page in <b>Safari</b> → Share → <b>Add to Home Screen</b> → Add. Then open it from the icon.
                </p>
                <p className={!ios ? 'st-hl' : undefined}>
                  <b>Android:</b> in Chrome, ⋮ → <b>Install app</b> (or Add to Home screen).
                </p>
              </div>
            )}
          </Check>

          <Check
            mark={persisted === true ? 'ok' : persisted === false ? 'bad' : 'unknown'}
            title={persisted === true ? 'Storage protected' : persisted === false ? 'Storage not protected' : 'Storage protection unknown'}
          >
            {persisted !== true && (
              <>
                <p className="small muted">Protected storage won't be cleared when the phone is low on space.</p>
                <button className="btn st-gap" onClick={() => void protect()}>
                  Protect
                </button>
              </>
            )}
            {persistMsg && <p className="small muted">{persistMsg}</p>}
          </Check>

          <Check mark={total > 0 ? (mine > 0 ? 'ok' : 'warn') : 'bad'} title={total > 0 ? `${total} candidates loaded, ${mine} in My list` : 'No candidates loaded'}>
            {total === 0 ? (
              <button className="btn btn-primary st-gap" onClick={() => navigate('import')}>
                Go to Import
              </button>
            ) : mine === 0 ? (
              <>
                <p className="small muted">My list is empty. ☆ the ones you want in Browse.</p>
                <button
                  className="btn st-gap"
                  onClick={() => {
                    setSettings({ listView: 'browse' })
                    navigate('list')
                  }}
                >
                  Open Browse
                </button>
              </>
            ) : null}
          </Check>

          <Check mark={state.layout ? 'ok' : 'warn'} title={state.layout ? 'Booth layout loaded' : 'No booth layout yet'}>
            <p className="small muted">
              {state.layout ? layoutLabel(state.layoutSource) : 'None yet, so markers are hall-level (approx.).'}
            </p>
          </Check>

          <Check
            mark={geo === 'granted' ? 'ok' : geo === 'denied' ? 'bad' : 'unknown'}
            title={geo === 'granted' ? 'Location allowed' : geo === 'denied' ? 'Location blocked' : 'Location not confirmed'}
          >
            {geo !== 'granted' && (
              <>
                <p className="small muted">
                  {ios ? (
                    <>
                      iPhone: Settings → Privacy & Security → Location Services → <b>Safari Websites</b> → <b>While Using the App</b>. Then
                      Settings → Safari (Apps → Safari on newer iOS) → Location → <b>Ask</b> or <b>Allow</b>, and tap below.
                    </>
                  ) : (
                    <>Android: tap below and choose Allow. If blocked, Chrome → ⋮ → Settings → Site settings → Location.</>
                  )}
                </p>
                <button className="btn st-gap" onClick={askLocation}>
                  Ask for location
                </button>
              </>
            )}
            {geoMsg && <p className="small muted">{geoMsg}</p>}
          </Check>

          <Check mark="info" title="Test offline once">
            <p className="small muted">Airplane mode on → force-close the app → reopen it. The map, list and your ticks must all be there.</p>
          </Check>
        </ul>
      </section>

      <section className="st-section" aria-labelledby="st-day">
        <h2 id="st-day">Event day</h2>
        <div className="seg st-days" role="group" aria-label="Event day">
          {event.days.map((d) => {
            const l = dayLabel(d)
            return (
              <button key={d.day} aria-pressed={d.day === day} onClick={() => setSettings({ day: d.day })}>
                <span>{l.top}</span>
                <span className="st-day-sub">{l.bottom}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="st-section" aria-labelledby="st-info">
        <h2 id="st-info">
          {event.name.ja}
          {curDay ? ` · ${dayLabel(curDay).top}` : ''}
        </h2>
        <div className="card">
          {hours.length > 0 ? (
            <table className="st-hours">
              <tbody>
                {hours.map((h, i) => (
                  <tr key={i}>
                    <th scope="row">{HOURS_LABEL[h.what] ?? h.what.replace(/-/g, ' ')}</th>
                    <td className="mono">{h.open ? `${h.open}–${h.close}` : `until ${h.close}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="small muted">No hours recorded for this day.</p>
          )}
          <dl className="st-halls">
            {(['circles', 'corporate', 'cosplay', 'closed'] as const).map((u) =>
              hallGroups[u].length ? (
                <div key={u} className={u === 'closed' ? 'st-closed' : undefined}>
                  <dt>{USE_LABEL[u]}</dt>
                  <dd>
                    {hallGroups[u].map(hallName).join(' ')}
                    {u === 'closed' && closedNotes.length > 0 && <span className="faint small"> ({closedNotes.join('; ')})</span>}
                  </dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      </section>

      <section className="st-section" aria-labelledby="st-about">
        <h2 id="st-about">About</h2>
        <div className="card st-about">
          <p>
            <b>Ariake Planner</b> · an offline planner for {event.name.en ?? event.name.ja}.
          </p>
          {event.checkedOn && <p className="small muted">Event data checked on {event.checkedOn}.</p>}
          <p className="small muted">
            Unofficial fan research, not from Comiket or Tokyo Big Sight. Halls, hours and spaces can change: recheck official
            announcements before the event.
          </p>
          <p className="small muted">{venue.attribution}</p>
          <a className="btn st-gap" href={REPO_URL} target="_blank" rel="noopener noreferrer">
            Source on GitHub
          </a>
        </div>
      </section>

      <section className="st-section st-danger" aria-labelledby="st-danger">
        <h2 id="st-danger">Danger zone</h2>
        {resetDone && (
          <p className="small" role="status">
            All data on this phone was reset.
          </p>
        )}
        {resetStep === 0 ? (
          <button
            className="btn btn-danger btn-block"
            onClick={() => {
              setResetDone(false)
              setResetStep(1)
            }}
          >
            Reset all data on this phone
          </button>
        ) : (
          <div className="card st-confirm" role="alertdialog" aria-labelledby="st-confirm-t">
            <p id="st-confirm-t">
              <b>Delete everything on this phone?</b>
            </p>
            <p className="small muted">
              {total} items, your picks and ticks, the layout and settings. This can't be undone. Export a backup first if you might want it
              back.
            </p>
            <div className="btn-row st-gap">
              <button className="btn" onClick={() => setResetStep(0)} disabled={resetStep === 2}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => void doReset()} disabled={resetStep === 2}>
                {resetStep === 2 ? 'Deleting…' : 'Yes, delete all'}
              </button>
            </div>
            <button className="btn btn-ghost btn-block st-gap" onClick={() => navigate('import')} disabled={resetStep === 2}>
              Export a backup first
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
