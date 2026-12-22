// "More" tab (DESIGN §2): one grouped screen under the wordmark. Data
// (candidates, avatars, import, export) first, so import is visible without
// scrolling; then day, the install & offline checklist, about and reset.
import { useState } from 'react'
import { useApp } from '../store/store'
import { Stamp, Wordmark } from '../ui/Brand'
import { IconHelp } from '../ui/HelpButton'
import { IconDownload } from '../ui/Sheet'
import { useAppUpdate } from '../ui/updates'
import './ImportSettings.css'
import { DataSection } from './ImportView'
import { SettingsSections } from './SettingsView'

export function MoreView() {
  const { event, state, setGuideOpen } = useApp()
  const [exportOpen, setExportOpen] = useState(false)
  const day = event.days.find((d) => d.day === state.settings.day)
  const appUpdate = useAppUpdate()
  return (
    <div className="more">
      <header className="more-head">
        <h1 className="sr-only">More</h1>
        <Wordmark />
        <div className="more-head-end">
          <Stamp tone="ink">
            {event.id.toUpperCase()}
            {day && ` · ${day.day}日目`}
          </Stamp>
          <button type="button" className="btn more-guide" aria-haspopup="dialog" onClick={() => setGuideOpen(true)}>
            <IconHelp width={18} height={18} />
            Guide
          </button>
        </div>
      </header>
      {appUpdate.waiting && (
        <div className="grp has-icons more-update">
          <div className="grp-row mo-seed">
            <span className="grp-icon">
              <IconDownload />
            </span>
            <span className="grp-main">
              <span className="grp-title">
                <span className="news-dot" aria-hidden="true" />
                App update ready
              </span>
              <span className="grp-sub">Reload to use it. Your list, ticks and avatars stay.</span>
            </span>
            <button type="button" className="btn btn-primary mo-load" onClick={appUpdate.reload}>
              Reload
            </button>
          </div>
        </div>
      )}
      <DataSection exportOpen={exportOpen} setExportOpen={setExportOpen} />
      <SettingsSections onExport={() => setExportOpen(true)} />
    </div>
  )
}
