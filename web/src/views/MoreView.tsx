// "More" tab (DESIGN §2): one grouped screen. Data (candidates, import, export)
// first, so import is visible without scrolling; then day, the install &
// offline checklist, about and reset.
import { useState } from 'react'
import './ImportSettings.css'
import { DataSection } from './ImportView'
import { SettingsSections } from './SettingsView'

export function MoreView() {
  const [exportOpen, setExportOpen] = useState(false)
  return (
    <div className="more">
      <h1 className="more-title">More</h1>
      <DataSection exportOpen={exportOpen} setExportOpen={setExportOpen} />
      <SettingsSections onExport={() => setExportOpen(true)} />
    </div>
  )
}
