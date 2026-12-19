// "Update available" banner. Never reloads on its own (no reload mid-event).
import { useRegisterSW } from 'virtual:pwa-register/react'

export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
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
  if (!needRefresh) return null
  return (
    <div className="banner" role="status">
      <span style={{ flex: 1 }}>Update available</span>
      <button className="btn" onClick={() => setNeedRefresh(false)}>
        Later
      </button>
      <button className="btn" onClick={() => updateServiceWorker(true)}>
        Reload
      </button>
    </div>
  )
}
