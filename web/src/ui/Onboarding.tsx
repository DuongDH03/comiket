// First-run card (DESIGN §2): the app can't be used wrong on first launch.
// One tap loads the researched candidates; import is the second option.
import { useState } from 'react'
import { seeds } from '../data/bundled'
import { useApp } from '../store/store'
import { Stamp, Wordmark } from './Brand'
import './onboarding.css'
import { IconFile, IconSparkle } from './Sheet'

export function Onboarding({ onImport }: { onImport: () => void }) {
  const { event, state, mergeIn, setSettings, navigate, setGuideOpen } = useApp()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const day = event.days.find((d) => d.day === state.settings.day)
  const seed = seeds.find((s) => s.id.includes(`day${state.settings.day}`)) ?? seeds[0]

  const load = async () => {
    if (!seed) return
    setBusy(true)
    setErr(null)
    try {
      const file = await seed.load()
      mergeIn(file.items, 'keep-mine')
      setSettings({ listView: 'browse' })
      navigate('list')
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="onb">
      <div className="onb-card">
        <div className="onb-head">
          <Wordmark size="lg" />
          <Stamp>
            {event.id.toUpperCase()}
            {day && ` · ${day.day}日目 · ${Number(day.date.slice(5, 7))}/${Number(day.date.slice(8, 10))} (${day.weekdayJa})`}
          </Stamp>
        </div>
        <h2 className="onb-title">Plan your day at Big Sight</h2>
        <p className="onb-text">Start from the researched circles, booths and cosplayers, then ☆ the ones you want. Works offline once loaded.</p>
        <div className="onb-actions">
          {seed && (
            <button type="button" className="btn btn-primary btn-block" onClick={() => void load()} disabled={busy}>
              <IconSparkle width={20} height={20} />
              {busy ? 'Loading…' : 'Load researched candidates'}
            </button>
          )}
          <button type="button" className="btn btn-block onb-secondary" onClick={onImport}>
            <IconFile width={20} height={20} />
            Import a list (file or paste)
          </button>
        </div>
        {err && (
          <p className="onb-err" role="alert">
            {err}
          </p>
        )}
        <p className="onb-foot">Or start empty and add circles by space code with + in the List tab.</p>
        <button type="button" className="btn btn-plain onb-tour" onClick={() => setGuideOpen(true)}>
          New to Comiket? Take the tour
        </button>
      </div>
    </div>
  )
}
