// "Paste an X link" (D28): read a profile link, a post link or an @handle, look
// the account up, and pick out a name and a space for the Add form.
// Online only and user-initiated. The link itself is always kept, so an item can
// be saved with no network; anything found here is a suggestion the user sees in
// the form before saving, never data written on its own.
import { applyLookup, handlesOf, isProfileImage, RESERVED, readFx, rememberProfile } from './avatars'
import type { EventDay, TargetItem } from './schemas'
import { formatWhere, parseWhere } from './spaceCode'

export type XRef = {
  /** null for x.com/i/status/... links, which don't name the account. */
  handle: string | null
  /** Post id, when the link is to a post. */
  post: string | null
}

const URL_RE = /(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x|twitter)\.com\/(?:#!\/)?@?([A-Za-z0-9_]{1,15})(?![A-Za-z0-9_])(?:\/(?:web\/)?status(?:es)?\/(\d{5,25}))?/i

/** An x.com / twitter.com link anywhere in the text (share sheets add words around it). */
export function parseXUrl(input: string): XRef | null {
  const t = input.normalize('NFKC')
  const m = t.match(URL_RE)
  // "netflix.com/abc" is not X
  if (!m || !m[1] || /[A-Za-z0-9.-]/.test(t[m.index! - 1] ?? '')) return null
  const post = m[2] ?? null
  if (RESERVED.has(m[1].toLowerCase())) return post ? { handle: null, post } : null
  return { handle: m[1], post }
}

/** What the X field accepts: a link, "@handle" or a bare "handle". */
export function parseXRef(input: string): XRef | null {
  const url = parseXUrl(input)
  if (url) return url
  const m = input.normalize('NFKC').trim().match(/^@?([A-Za-z0-9_]{1,15})$/)
  return m && m[1] && !RESERVED.has(m[1].toLowerCase()) ? { handle: m[1], post: null } : null
}

export const profileUrl = (handle: string) => `https://x.com/${handle}`

/** The item's links with its first X account replaced by `handle` (null removes it). */
export function withXHandle(links: readonly string[], handle: string | null): string[] {
  const i = links.findIndex((l) => handlesOf({ links: [l] }).length > 0)
  if (i < 0) return handle ? [profileUrl(handle), ...links] : [...links]
  const cur = handlesOf({ links: [links[i]!] })[0]!
  if (handle && cur.toLowerCase() === handle.toLowerCase()) return [...links]
  const next = [...links]
  next.splice(i, 1, ...(handle ? [profileUrl(handle)] : []))
  return next
}

/** Is this account the item's own? Its first account or a profile link counts; other posts don't (a cosplayer's item links to the booth's posts). */
export const hasHandle = (t: Pick<TargetItem, 'links'>, handle: string) =>
  [...handlesOf(t).slice(0, 1), ...handlesOf({ links: t.links.filter((l) => !/\/status\//.test(l)) })].some((h) => h.toLowerCase() === handle.toLowerCase())

/** The links to save from the form's X field: the account, plus the post it came from. */
export function linksWithX(links: readonly string[], x: string, foundHandle: string | null): string[] {
  const ref = parseXRef(x)
  const next = withXHandle(links, ref ? (ref.handle ?? foundHandle) : null)
  if (!ref?.post) return next
  const post = `https://x.com/${ref.handle ?? foundHandle ?? 'i'}/status/${ref.post}`
  return next.includes(post) ? next : [...next, post]
}

// ---- finding a space in free text ----

export type SpaceHit = {
  /** Canonical, e.g. 木東ウ-33b (the weekday only when the text gives a day). */
  where: string
  day: number | null
}

export type EventRef = { id: string; days: readonly EventDay[] }

// 東ウ33b, 東3ホール ウ-33b, 東地区“ウ”ブロック-33b. The area is required: without
// it any "A 12" in a sentence would look like a space.
// Brackets count as quotes: 3日目西1 【ひ18ab】 puts only the block and number inside.
const Q = `["'“”‘’「」『』【】\\[\\]()〔〕]?`
const SPACE_SRC = `([東西南])\\s*(?:地区|館)?\\s*(?:([1-8])\\s*(?:ホール|館)?)?\\s*${Q}([ァ-ヶぁ-ゖA-Za-z])${Q}\\s*(?:ブロック)?\\s*[-ー]?\\s*(\\d{1,2})(?!\\d)\\s*(?:(ab|a|b)(?![A-Za-z]))?(?:\\s*[】\\])〕])?`
const BOOTH_SRC = `(?:企業(?:ブース)?|No\\.?)\\s*[#:]?\\s*(\\d{4})(?!\\d)`
const TAG_SRC = 'C(\\d{2,3})(?!\\d)'
const DAY_SRC = '[1-9]\\s*日目|day\\s*-?[1-9](?!\\d)|\\d{1,2}\\s*[/月]\\s*\\d{1,2}日?|\\d{1,2}日(?!目)|[月火水木金土日]曜日?|\\([月火水木金土日]\\)'
/** Other events that use the same halls and the same kind of code. */
const OTHER_EVENT = /コミティア|COMITIA|例大祭|コミック1|コミトレ|サンクリ|紅楼夢/i

const nfkc = (s: string) => s.normalize('NFKC').replace(/[‐‑‒–—―−]/g, '-')

/** The event day a snippet names; 'other' = a day that isn't part of this event. */
function dayIn(s: string, days: readonly EventDay[]): number | 'other' | null {
  const byDate = (mo: number | null, da: number) =>
    days.find((d) => {
      const [, m, dd] = d.date.split('-').map(Number)
      return dd === da && (mo === null || m === mo)
    })?.day ?? 'other'
  let m = s.match(/([1-9])\s*日目|day\s*-?([1-9])(?!\d)/i)
  if (m) return days.find((d) => d.day === Number(m![1] ?? m![2]))?.day ?? 'other'
  if ((m = s.match(/(\d{1,2})\s*[/月]\s*(\d{1,2})/))) return byDate(Number(m[1]), Number(m[2]))
  if ((m = s.match(/(\d{1,2})日(?!目)/))) return byDate(null, Number(m[1]))
  if ((m = s.match(/([月火水木金土日])(?:曜|\))/)) || (m = s.match(/([月火水木金土日])[\s\-・]*$/)))
    return days.find((d) => d.weekdayJa === m![1])?.day ?? 'other'
  return null
}

/**
 * The space a text gives for this event, or null. Texts about another event (a
 * left-over "C108 土曜 東ア12a" name, コミティア) and days outside this one are
 * skipped. With several spaces, the one for `preferDay` wins, then one with no day.
 */
export function findSpace(text: string, event: EventRef, preferDay?: number): SpaceHit | null {
  const own = event.id.match(/\d+/)?.[0]
  const t = nfkc(text)
  const tags = (s: string) => [...s.matchAll(new RegExp(TAG_SRC, 'g'))].filter((m) => !/[東西南A-Za-z]/.test(s[m.index - 1] ?? '')).map((m) => m[1])
  const allTags = tags(t)
  const hits: SpaceHit[] = []
  for (const line of t.split(/\n/)) {
    const lineTags = tags(line)
    const about = lineTags.length ? lineTags : allTags
    if (about.length && own && !about.includes(own)) continue
    if (!about.length && OTHER_EVENT.test(t)) continue
    const found = [
      ...[...line.matchAll(new RegExp(SPACE_SRC, 'g'))].map((m) => ({
        m,
        code: `${m[1]}${m[2] ?? ''}${m[3]}-${m[4]}${m[5] ?? ''}`,
      })),
      ...[...line.matchAll(new RegExp(BOOTH_SRC, 'gi'))].map((m) => ({ m, code: `企業${m[1]}` })),
    ].sort((a, b) => a.m.index - b.m.index)
    for (const [i, { m, code }] of found.entries()) {
      // 関西A12, 東西...: part of another word
      if (/[関中北東西南]/.test(line[m.index - 1] ?? '')) continue
      // The day is usually written before the space; never look past a neighbouring space.
      const prev = found[i - 1]?.m
      const end = m.index + m[0].length
      const before = line.slice(Math.max(prev ? prev.index + prev[0].length : 0, m.index - 20), m.index)
      const after = found[i + 1] ? '' : line.slice(end, end + 16)
      const day = dayIn(before, event.days) ?? dayIn(after, event.days)
      if (day === 'other') continue
      const p = parseWhere(code, event.days)
      if (!p) continue
      const weekday = event.days.find((d) => d.day === day)?.weekdayJa
      hits.push({ where: formatWhere({ ...p, day: day ?? undefined, weekday }), day })
    }
  }
  return hits.find((h) => h.day != null && h.day === preferDay) ?? hits.find((h) => h.day == null) ?? hits[0] ?? null
}

const EVENT_BITS = `${SPACE_SRC}|${BOOTH_SRC}|${TAG_SRC}|${DAY_SRC}|冬コミ|夏コミ|コミケット?|コミックマーケット\\d*`
const isEventBit = (s: string) => new RegExp(EVENT_BITS, 'i').test(nfkc(s))

/** Only these mark a name as carrying event details: 日曜日 or コミケ alone can be part of a real name. */
const hasEventDetails = (s: string) => new RegExp(`${SPACE_SRC}|${BOOTH_SRC}|${TAG_SRC}|[1-9]\\s*日目`, 'i').test(nfkc(s))

/** "せの@C109木曜東ウ33b" -> "せの". Empty when nothing but event details is left. */
export function cleanXName(name: string): string {
  let s = name.replace(/\s+/g, ' ').trim()
  if (!hasEventDetails(s)) return s
  // bracketed event details: せの【C109 木 東ウ33b】
  s = s.replace(/[【[(（〔《「][^【[(（〔《「】\])）〕》」]*[】\])）〕》」]/g, (b) => (isEventBit(b) ? ' ' : b))
  if (hasEventDetails(s)) {
    const parts = s.split(/[@＠|｜]/)
    const keep = parts.filter((p) => p.trim() && !isEventBit(p))
    if (parts.length > 1 && keep.length) s = keep[0]!
    else {
      s = nfkc(s)
        .replace(new RegExp(EVENT_BITS, 'gi'), ' ')
        .replace(/(^|\s)[月火水木金土日](?=\s|$)/g, ' ')
    }
  }
  return s
    .replace(/\s+/g, ' ')
    .replace(/^[\s@＠|｜/／:：・,、\-~〜]+|[\s@＠|｜/／:：・,、\-~〜]+$/g, '')
}

// ---- looking the account up ----

export type XAccount = { handle: string; xName: string; avatar: string | null; bio: string; post: string | null }
export type XResult = { kind: 'found'; account: XAccount } | { kind: 'gone' } | { kind: 'offline' } | { kind: 'failed' }

const str = (v: unknown) => (typeof v === 'string' ? v : '')
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {})

/** An fxtwitter profile or post body; null = not an account. */
export function readAccount(body: unknown): XAccount | null {
  const b = obj(body)
  const tweet = obj(b.tweet)
  const u = obj(b.tweet ? tweet.author : b.user)
  const handle = str(u.screen_name)
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null
  const pic = str(u.avatar_url).replace('_normal.', '_200x200.')
  return {
    handle,
    xName: str(u.name) || handle,
    avatar: isProfileImage(pic) ? pic : null,
    bio: str(u.description),
    post: b.tweet ? str(tweet.text) : null,
  }
}

/** fxtwitter takes about 4 s to give up on a profile. */
const TIMEOUT_MS = 9000

/**
 * One fxtwitter request. "User not found" is not proof of anything: during its
 * outages it says that for every account (D21, D25), so only a suspension is final.
 * vxtwitter is not used: it blocks browsers.
 */
async function ask(path: string, signal: AbortSignal): Promise<XResult> {
  const ctl = new AbortController()
  const stop = () => ctl.abort()
  signal.addEventListener('abort', stop)
  const t = setTimeout(stop, TIMEOUT_MS)
  try {
    const r = await fetch(`https://api.fxtwitter.com/${path}`, { signal: ctl.signal })
    const body: unknown = await r.json().catch(() => null)
    const account = r.status === 200 ? readAccount(body) : null
    if (account) return { kind: 'found', account }
    return { kind: readFx(r.status, body).kind === 'gone' ? 'gone' : 'failed' }
  } catch {
    return { kind: 'failed' }
  } finally {
    clearTimeout(t)
    signal.removeEventListener('abort', stop)
  }
}

/**
 * Look up what the user pasted. A post link asks for the post (its author comes
 * with it, and post lookups keep working when profile lookups are down), then the
 * account if the post is gone. The picture found is kept for the avatar.
 */
export async function lookupX(ref: XRef, signal: AbortSignal): Promise<XResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { kind: 'offline' }
  let res: XResult = { kind: 'failed' }
  if (ref.post) res = await ask(`${ref.handle ?? 'i'}/status/${ref.post}`, signal)
  if (res.kind !== 'found' && ref.handle && !signal.aborted) res = await ask(ref.handle, signal)
  if (res.kind === 'found' && !signal.aborted) {
    const { handle, avatar, xName } = res.account
    rememberProfile(applyLookup(undefined, handle, { kind: 'found', avatar, xName }, Date.now()))
  }
  return res
}

export type XSuggestion = { name: string; space: (SpaceHit & { from: 'name' | 'post' | 'bio' }) | null }

/** Name and space for the form. The pasted post wins (it's what the user chose), then the X name, then the bio. */
export function suggestFrom(a: XAccount, event: EventRef, preferDay?: number): XSuggestion {
  let space: XSuggestion['space'] = null
  for (const [from, text] of [['post', a.post], ['name', a.xName], ['bio', a.bio]] as const) {
    const hit = text ? findSpace(text, event, preferDay) : null
    if (hit && (!space || (space.day !== preferDay && hit.day === preferDay))) space = { ...hit, from }
  }
  return { name: cleanXName(a.xName) || a.handle, space }
}
