// GPS while a view wants it (D7). Converts to the venue's local metres and finds
// the hall(s) under the point. Floor is NOT known from GPS (D9).
import { useCallback, useEffect, useRef, useState } from 'react'
import { model, venue } from '../data/bundled'
import { toLocal } from '../data/geo'
import type { XY } from '../data/schemas'

export type GeoStatus = 'off' | 'locating' | 'watching' | 'denied' | 'unavailable' | 'error'

export type GeoFix = {
  lat: number
  lng: number
  xy: XY
  /** metres, 68% radius as reported by the device */
  accuracy: number
  ts: number
  /** Halls containing the point (ground floor first). Empty when outside. */
  halls: string[]
  /** Nearest hall when outside every hall polygon. */
  nearHall: string | null
}

export function describeFix(lat: number, lng: number, accuracy: number, ts: number): GeoFix {
  const xy = toLocal(lat, lng, venue.frame)
  const halls = model.hallsAt(xy).map((h) => h.id)
  let nearHall: string | null = null
  if (!halls.length) {
    let best = Infinity
    for (const h of model.halls.values()) {
      if (!h.anchor) continue
      const d = Math.hypot(h.anchor[0] - xy[0], h.anchor[1] - xy[1])
      if (d < best) {
        best = d
        nearHall = h.id
      }
    }
    if (best > 400) nearHall = null // not at the venue
  }
  return { lat, lng, xy, accuracy, ts, halls, nearHall }
}

/** active=false stops the watch (save battery when the map isn't visible). */
export function useGeolocation(active: boolean) {
  const [enabled, setEnabled] = useState(false)
  const [status, setStatus] = useState<GeoStatus>('off')
  const [fix, setFix] = useState<GeoFix | null>(null)
  const watchId = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled || !active) return
    if (!('geolocation' in navigator)) {
      setStatus('unavailable')
      return
    }
    setStatus((s) => (s === 'watching' ? s : 'locating'))
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        setFix(describeFix(p.coords.latitude, p.coords.longitude, p.coords.accuracy, p.timestamp))
        setStatus('watching')
      },
      (e) => setStatus(e.code === e.PERMISSION_DENIED ? 'denied' : 'error'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    )
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current)
      watchId.current = null
    }
  }, [enabled, active])

  const start = useCallback(() => setEnabled(true), [])
  const stop = useCallback(() => {
    setEnabled(false)
    setStatus('off')
  }, [])
  return { enabled, status, fix, start, stop }
}

/** 'granted' | 'denied' | 'prompt' | 'unknown' (Permissions API is patchy on iOS). */
export async function geoPermission(): Promise<string> {
  try {
    const r = await navigator.permissions?.query({ name: 'geolocation' as PermissionName })
    return r?.state ?? 'unknown'
  } catch {
    return 'unknown'
  }
}
