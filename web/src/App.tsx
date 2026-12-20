import { useMemo } from 'react'
import { useApp, type Tab } from './store/store'
import { LogoMark } from './ui/Brand'
import { IconList, IconMap } from './ui/icons'
import { IconMore } from './ui/icons-extra'
import { Guide } from './ui/Guide'
import { Onboarding } from './ui/Onboarding'
import { UpdateBanner } from './ui/UpdateBanner'
import { ListView } from './views/ListView'
import { MapView } from './views/MapView'
import { MoreView } from './views/MoreView'
import { TargetSheet } from './views/TargetSheet'

const TAB_META: { id: Tab; label: string; Icon: typeof IconMap }[] = [
  { id: 'map', label: 'Map', Icon: IconMap },
  { id: 'list', label: 'List', Icon: IconList },
  { id: 'more', label: 'More', Icon: IconMore },
]

export default function App() {
  const { state, navigate, dayTargets, setGuideOpen } = useApp()
  const todo = useMemo(() => dayTargets.filter((t) => t.picked && t.status === 'todo').length, [dayTargets])
  const firstRun = state.ready && state.targets.length === 0

  if (!state.ready)
    return (
      <div className="empty" role="status" aria-label="Loading">
        <LogoMark size={56} />
      </div>
    )

  return (
    <div className="app">
      <UpdateBanner />
      {/* Map stays mounted so pan/zoom survives tab switches; others mount on demand. */}
      <div className="view view-map" style={{ display: state.tab === 'map' ? undefined : 'none', paddingTop: 0, position: 'relative' }}>
        <MapView active={state.tab === 'map'} />
        {firstRun && (
          <div className="onb-overlay">
            <Onboarding onImport={() => navigate('more')} />
          </div>
        )}
      </div>
      {state.tab === 'list' && (
        <div className="view">{firstRun ? <Onboarding onImport={() => navigate('more')} /> : <ListView />}</div>
      )}
      {state.tab === 'more' && (
        <div className="view">
          <MoreView />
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
      <Guide open={state.guideOpen} startPage={state.guidePage} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
