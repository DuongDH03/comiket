// "More" tab (DESIGN §2): one grouped screen under the wordmark. Data
// (candidates, avatars, import, export) first, so import is visible without
// scrolling; then day, the install & offline checklist, about and reset.
import { useState } from 'react'
import { useApp } from '../store/store'
import { Stamp, Wordmark } from '../ui/Brand'
import { IconHelp } from '../ui/HelpButton'
import './ImportSettings.css'
import { DataSection } from './ImportView'
import { SettingsSections } from './SettingsView'

export function MoreView() {
  const { event, state, setGuideOpen } = useApp()
  const [exportOpen, setExportOpen] = useState(false)
  const day = event.days.find((d) => d.day === state.settings.day)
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
      <DataSection exportOpen={exportOpen} setExportOpen={setExportOpen} />
      <SettingsSections onExport={() => setExportOpen(true)} />
    </div>
  )
}
