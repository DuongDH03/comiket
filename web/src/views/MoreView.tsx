// "More" tab (DESIGN §2): one grouped screen under the wordmark. Data
// (candidates, avatars, import, export) first, so import is visible without
// scrolling; then day, the install & offline checklist, about and reset.
import { useState } from 'react'
import { useApp } from '../store/store'
import { Stamp, Wordmark } from '../ui/Brand'
import './ImportSettings.css'
import { DataSection } from './ImportView'
import { SettingsSections } from './SettingsView'

export function MoreView() {
  const { event, state } = useApp()
  const [exportOpen, setExportOpen] = useState(false)
  const day = event.days.find((d) => d.day === state.settings.day)
  return (
    <div className="more">
      <header className="more-head">
        <h1 className="sr-only">More</h1>
        <Wordmark />
        <Stamp tone="ink">
          {event.id.toUpperCase()}
          {day && ` · ${day.day}日目`}
        </Stamp>
      </header>
      <DataSection exportOpen={exportOpen} setExportOpen={setExportOpen} />
      <SettingsSections onExport={() => setExportOpen(true)} />
    </div>
  )
}
