// "Update available" banner. Never reloads on its own (no reload mid-event).
// Later hides the banner only: the update stays waiting, with a dot on More and a
// Reload row at the top of More (ui/updates.ts).
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { setAppUpdate } from './updates'

export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version when the app comes back to the foreground.
      if (!reg) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {})
      })
    },
  })
  const [later, setLater] = useState(false)
  useEffect(() => {
    setAppUpdate(needRefresh, () => void updateServiceWorker(true))
  }, [needRefresh, updateServiceWorker])
  if (!needRefresh || later) return null
  return (
    <div className="banner" role="status">
      <span style={{ flex: 1 }}>Update available</span>
      <button className="btn" onClick={() => setLater(true)}>
        Later
      </button>
      <button className="btn" onClick={() => void updateServiceWorker(true)}>
        Reload
      </button>
    </div>
  )
}
