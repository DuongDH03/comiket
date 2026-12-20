// "Share my spot" (P4-lite, D8 option c): no server. A spot travels as a link
// (#spot=<base64url JSON>) inside a normal chat message, readable by a human too.
// Opening the link, or pasting the message into Friends, pins it on the map.
import { z } from 'zod'

export const Spot = z.object({
  /** Who (free text, short). */
  n: z.string().min(1).max(40),
  /** Human label, e.g. "東1 ア-02". */
  c: z.string().max(60),
  /** Venue-frame metres. */
  x: z.number().finite(),
  y: z.number().finite(),
  f: z.union([z.literal(1), z.literal(4)]),
  h: z.string().regex(/^[EWS][0-9]$/).nullable(),
  /** Epoch ms when they were there. */
  t: z.number().int().positive(),
})
export type Spot = z.infer<typeof Spot>

const b64url = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

export function encodeSpot(s: Spot): string {
  const compact = { ...s, x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10 }
  return b64url(new TextEncoder().encode(JSON.stringify(compact)))
}

export function decodeSpot(payload: string): Spot | null {
  try {
    const r = Spot.safeParse(JSON.parse(new TextDecoder().decode(unb64url(payload))))
    return r.success ? r.data : null
  } catch {
    return null
  }
}

/** The spot inside a URL, hash or whole chat message, if any. */
export function spotFromText(text: string): Spot | null {
  const m = text.match(/#spot=([A-Za-z0-9_-]+)/)
  return m?.[1] ? decodeSpot(m[1]) : null
}

export function spotUrl(s: Spot, base = `${location.origin}${import.meta.env.BASE_URL}`): string {
  return `${base}#spot=${encodeSpot(s)}`
}

/** "11:42" in Tokyo time. */
export const hhmmTokyo = (ts: number) =>
  new Date(ts).toLocaleTimeString('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false })

/** The chat message: readable without the app, and the link pins it with the app. */
export function spotMessage(s: Spot, hallLabel: string): string {
  return `📍 ${s.n} @ ${s.c}${hallLabel ? ` (${hallLabel}, ${s.f}F)` : ''} · ${hhmmTokyo(s.t)}`
}

/** Share through the OS sheet when there is one, else copy. Returns what happened. */
export async function shareSpot(s: Spot, hallLabel: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const text = spotMessage(s, hallLabel)
  const url = spotUrl(s)
  if (navigator.share) {
    try {
      await navigator.share({ text: `${text}\n${url}` })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // fall through to copy (e.g. share not allowed here)
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}
