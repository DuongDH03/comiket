import { useMemo } from 'react'
import { useApp, type Tab } from './store/store'
import { IconImport, IconList, IconMap, IconSettings } from './ui/icons'
import { UpdateBanner } from './ui/UpdateBanner'
import { ImportView } from './views/ImportView'
import { ListView } from './views/ListView'
import { MapView } from './views/MapView'
import { SettingsView } from './views/SettingsView'
import { TargetSheet } from './views/TargetSheet'

const TAB_META: { id: Tab; label: string; Icon: typeof IconMap }[] = [
  { id: 'map', label: 'Map', Icon: IconMap },
  { id: 'list', label: 'My list', Icon: IconList },
  { id: 'import', label: 'Import', Icon: IconImport },
  { id: 'settings', label: 'Settings', Icon: IconSettings },
]

export default function App() {
  const { state, navigate, dayTargets } = useApp()
  const todo = useMemo(() => dayTargets.filter((t) => t.picked && t.status === 'todo').length, [dayTargets])

  if (!state.ready) return <div className="empty">Loading…</div>

  return (
    <div className="app">
      <UpdateBanner />
      {/* Map stays mounted so pan/zoom survives tab switches; others mount on demand. */}
      <div className="view" style={{ display: state.tab === 'map' ? undefined : 'none', paddingTop: 0 }}>
        <MapView active={state.tab === 'map'} />
      </div>
      {state.tab === 'list' && (
        <div className="view">
          <ListView />
        </div>
      )}
      {state.tab === 'import' && (
        <div className="view">
          <ImportView />
        </div>
      )}
      {state.tab === 'settings' && (
        <div className="view">
          <SettingsView />
        </div>
      )}
      <nav className="tabbar" aria-label="Main">
        {TAB_META.map(({ id, label, Icon }) => (
          <button key={id} className="tab" aria-current={state.tab === id ? 'page' : undefined} onClick={() => navigate(id)}>
            <Icon />
            {label}
            {id === 'list' && todo > 0 && <span className="tab-badge">{todo}</span>}
          </button>
        ))}
      </nav>
      <TargetSheet />
    </div>
  )
}
