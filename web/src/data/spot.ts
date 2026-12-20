// "Share my spot" (P4-lite, D16 rev. 2): no server and no links. A spot travels as a
// plain-text chat line that people can read and type:
//     Duong @ 東1 ア-02 (East 1, 1F) 11:42
// Every phone has the same venue + layout data, so the space code is enough to pin it.
// A mark that isn't on a space adds its position:  Duong @ Galleria 1F (pos 123,-56) 11:42
// Pasting one or more such lines (or a hand-typed "yuu at 東1ア02") into Friends pins them.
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

/** Resolves a place written in a message (space code, booth, hall) to a position. */
export type PlaceResolver = (place: string) => Pick<Spot, 'c' | 'x' | 'y' | 'f' | 'h'> | null

/** "11:42" in Tokyo time. */
export const hhmmTokyo = (ts: number) =>
  new Date(ts).toLocaleTimeString('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false })

/**
 * The chat line. `onSpace`: the label is a space/booth code the receiver can resolve;
 * otherwise the position is added as "pos x,y".
 */
export function spotMessage(s: Spot, hallLabel: string, onSpace: boolean): string {
  const where = hallLabel ? ` (${hallLabel}, ${s.f}F)` : /(^|\s)[14]F(\s|$)/.test(s.c) ? '' : ` (${s.f}F)`
  const pos = onSpace ? '' : ` (pos ${Math.round(s.x)},${Math.round(s.y)})`
  return `${s.n} @ ${s.c}${where}${pos} ${hhmmTokyo(s.t)}`
}

/** Epoch ms for HH:MM today in Tokyo (yesterday if that would be in the future). */
export function tokyoTimeToday(hh: number, mm: number, now: number): number {
  const date = new Date(now).toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' }) // YYYY-MM-DD
  let t = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+09:00`)
  if (t > now + 5 * 60_000) t -= 24 * 3600_000
  return t
}

const SEP = /\s*(?:@|＠)\s*|\s+at\s+/i
const TIME = /(?:^|\s)([0-2]?\d):([0-5]\d)(?=\s|$)/g
const POS = /\(?\s*pos\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?/i
const FLOOR = /\b([14])\s*F\b/i

export type ParsedSpots = {
  /** Spots found; `n` is null when the line had no name (a bare place: the meet-up). */
  spots: (Omit<Spot, 'n'> & { n: string | null })[]
  /** Non-empty lines that held no readable place. */
  unread: string[]
}

/** Read every spot line in a pasted chunk of chat. */
export function parseSpotText(text: string, resolve: PlaceResolver, now = Date.now()): ParsedSpots {
  const spots: ParsedSpots['spots'] = []
  const unread: string[] = []
  for (const raw of text.normalize('NFKC').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const m = line.match(SEP)
    let name: string | null = null
    let rest = line
    if (m && m.index !== undefined && m.index > 0) {
      name = line.slice(0, m.index).replace(/[:：]\s*$/, '').trim().slice(0, 40) || null
      rest = line.slice(m.index + m[0].length)
    }
    // time: the last HH:MM on the line
    let t = now
    const times = [...rest.matchAll(TIME)]
    const last = times.at(-1)
    if (last) {
      const hh = Number(last[1])
      const mm = Number(last[2])
      if (hh < 24) t = tokyoTimeToday(hh, mm, now)
      rest = rest.slice(0, last.index) + rest.slice(last.index! + last[0].length)
    }
    const pos = rest.match(POS)
    const floorM = rest.match(FLOOR)
    const floor: 1 | 4 = floorM?.[1] === '4' ? 4 : 1
    if (pos) rest = rest.replace(POS, ' ')
    // drop "(East 1, 1F)"-style notes (ASCII only, so "(東3)" hints survive)
    const place = rest.replace(/\([\x20-\x7e]*\)/g, ' ').replace(/\s+/g, ' ').trim()
    if (pos) {
      const x = Number(pos[1])
      const y = Number(pos[2])
      spots.push({ n: name, c: (place || `${floor}F`).slice(0, 60), x, y, f: floor, h: null, t })
      continue
    }
    const r = place ? resolve(place) : null
    if (r) spots.push({ n: name, ...r, t })
    else unread.push(line)
  }
  return { spots, unread }
}

/** Phones and tablets get the OS share sheet; computers just copy (D16). */
export function isHandheld(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

/** Copy text; falls back to a hidden textarea + execCommand for old WebViews. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}
