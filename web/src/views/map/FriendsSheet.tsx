// Friends (P4-lite, D16 rev. 2): share your marked spot as one plain-text chat line
// ("Duong @ 東1 ア-02 (East 1, 1F) 11:42"), and pin what friends share by pasting their
// lines here. No server, no links (they'd open a browser, not this app). A bare place
// ("東1ア02") becomes the ★ Meet-up pin.
import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveTarget } from '../../data/resolve'
import { TargetItem } from '../../data/schemas'
import { copyText, isHandheld, parseSpotText, spotMessage, type PlaceResolver, type Spot } from '../../data/spot'
import { ROUTE_START_MS, useApp } from '../../store/store'
import { hallEnglish, hallName } from '../../ui/format'
import { GUIDE_FRIENDS_PAGE } from '../../ui/Guide'
import { HelpButton } from '../../ui/HelpButton'
import { IconClipboard, IconClose, IconCopy, IconShare, Sheet } from '../../ui/Sheet'
import { agoShort } from './status'

export const MEETUP = 'Meet-up'

/** First letter (or kana) of a name, for the pin. */
export const initialOf = (n: string) => (n === MEETUP ? '★' : ([...n.trim()][0] ?? '?').toUpperCase())

export function FriendsSheet({
  open,
  onClose,
  onShow,
  onToast,
  now,
}: {
  open: boolean
  onClose: () => void
  onShow: (s: Spot) => void
  onToast: (text: string) => void
  now: number
}) {
  const { state, model, setSettings, addFriendSpot, removeFriendSpot, setGuideOpen } = useApp()
  const { myName, day } = state.settings
  const manual = state.manualPos
  const fresh = manual && now - manual.ts < ROUTE_START_MS ? manual : null
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const msgRef = useRef<HTMLTextAreaElement>(null)
  const handheld = useMemo(isHandheld, [])
  const nameRef = useRef<HTMLInputElement>(null)
  // Opened to share (e.g. "Mark & share") without a name yet: that's the one thing to do.
  useEffect(() => {
    if (!open || myName.trim()) return
    const id = setTimeout(() => nameRef.current?.focus(), 350) // after the sheet's rise
    return () => clearTimeout(id)
    // only when the sheet opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  /** A written place (space code, booth, hall) -> where it is, via the bundled layout. */
  const resolvePlace = useMemo<(place: string) => (NonNullable<ReturnType<PlaceResolver>> & { exact: boolean }) | null>(
    () => (place) => {
      const item = TargetItem.safeParse({ id: 'place', kind: 'other', name: 'place', where: place, day })
      const r = item.success ? resolveTarget(item.data, model, state.layout) : null
      if (!r?.xy || r.precision === 'none') return null
      return {
        c: `${r.hall ? `${hallName(r.hall)} ` : ''}${r.display.replace(/^[東西南]/, '')}`.slice(0, 60),
        x: r.xy[0],
        y: r.xy[1],
        f: (r.hall && model.halls.get(r.hall)?.floor) || 1,
        h: r.hall,
        exact: r.precision === 'space' || r.precision === 'block',
      }
    },
    [model, state.layout, day],
  )

  const name = myName.trim()
  const message = useMemo(() => {
    if (!fresh || !name) return ''
    const spot: Spot = { n: name, c: fresh.label, x: fresh.xy[0], y: fresh.xy[1], f: fresh.floor, h: fresh.hall, t: fresh.ts }
    // On a space the receiver resolves the code; anywhere else the position goes along.
    const onSpace = !!resolvePlace(fresh.label)?.exact
    return spotMessage(spot, fresh.hall ? hallEnglish(fresh.hall) : '', onSpace)
  }, [fresh, name, resolvePlace])

  const copy = async () => {
    if (!message) return
    if (await copyText(message)) {
      setCopied(true)
      onToast('Copied. Paste it in the group chat.')
      setTimeout(() => setCopied(false), 2500)
    } else {
      msgRef.current?.select()
      onToast('Copy is blocked here: the text is selected, copy it by hand.')
    }
  }
  const shareNative = async () => {
    if (!message || !navigator.share) return
    try {
      await navigator.share({ text: message })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) void copy()
    }
  }

  const add = (raw: string) => {
    if (!raw.trim()) return
    const { spots, unread } = parseSpotText(raw, (p) => resolvePlace(p))
    if (!spots.length) {
      setErr("No spot found. Paste a friend's message, or type a space like 東1ア-02.")
      return
    }
    const pinned = spots.map((s) => ({ ...s, n: s.n ?? MEETUP }))
    for (const s of pinned) addFriendSpot(s)
    setText('')
    setErr(null)
    onShow(pinned.at(-1)!)
    const who = [...new Set(pinned.map((s) => s.n))].join(', ')
    onToast(unread.length ? `Pinned ${who}. Skipped ${unread.length} line${unread.length === 1 ? '' : 's'} with no place.` : `Pinned ${who}`)
  }

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText()
      setText(t)
      add(t)
    } catch {
      setErr('Paste is blocked here. Long-press the box and choose Paste.')
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Friends" actions={<HelpButton topic="share" className="sheet-iconbtn" size={20} />}>
      <section className="sh-sec">
        <h3 className="sh-cap">Share where you are</h3>
        <label className="fr-name">
          <span className="fr-name-lbl">Your name</span>
          <input
            ref={nameRef}
            className="input"
            value={myName}
            maxLength={40}
            placeholder="Needed to share"
            autoComplete="nickname"
            onChange={(e) => setSettings({ myName: e.target.value })}
          />
        </label>
        {!fresh ? (
          <p className="fr-note">Mark where you are first: long-press the map, or tick a circle as Got it. Then share it here.</p>
        ) : !name ? (
          <p className="fr-note">Add your name first, so the pin isn't just "someone".</p>
        ) : (
          <>
            <textarea
              ref={msgRef}
              className="input fr-msg"
              readOnly
              rows={2}
              value={message}
              aria-label="Message to send"
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="fr-share-row">
              <button type="button" className="btn btn-primary fr-share" onClick={() => void copy()}>
                <IconCopy width={18} height={18} />
                {copied ? 'Copied' : 'Copy'}
              </button>
              {handheld && typeof navigator.share === 'function' && (
                <button type="button" className="btn fr-share" onClick={() => void shareNative()}>
                  <IconShare width={18} height={18} />
                  Share…
                </button>
              )}
            </div>
            <p className="fr-note">Paste it in the group chat. Friends copy it and paste it in their Friends to see your pin. Marked{' '}
              {agoShort(fresh.ts, now) === 'now' ? 'just now' : `${agoShort(fresh.ts, now)} ago`}.
            </p>
          </>
        )}
      </section>

      <section className="sh-sec">
        <h3 className="sh-cap">Pins</h3>
        {state.friends.length ? (
          <ul className="fr-list">
            {state.friends.map((f) => (
              <li key={f.n} className="fr-row">
                <button type="button" className="fr-main" onClick={() => onShow(f)}>
                  <span className={`fr-pin${f.n === MEETUP ? ' is-meet' : ''}`} aria-hidden="true">
                    {initialOf(f.n)}
                  </span>
                  <span className="fr-text">
                    <span className="fr-who">{f.n}</span>
                    <span className="fr-where">
                      {f.c}
                      {f.f === 4 && !/4F/.test(f.c) ? ' · 4F' : ''}
                      {f.n === MEETUP ? '' : ` · ${agoShort(f.t, now)}`}
                    </span>
                  </span>
                </button>
                <button type="button" className="fr-del" aria-label={`Remove ${f.n}`} onClick={() => removeFriendSpot(f.n)}>
                  <IconClose width={14} height={14} strokeWidth={2.6} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fr-note">In the group chat, long-press a friend's spot message, Copy, then Paste below. Several at once is fine.</p>
        )}
      </section>

      <section className="sh-sec">
        <h3 className="sh-cap">Add pins</h3>
        <div className="fr-add">
          <textarea
            className="input fr-paste"
            value={text}
            rows={text.includes('\n') ? 3 : 1}
            placeholder="Paste messages, or type 東1ア-02"
            aria-label="Friends' messages or a space code"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => {
              setText(e.target.value)
              setErr(null)
            }}
          />
          {text.trim() ? (
            <button type="button" className="btn btn-primary" onClick={() => add(text)}>
              Pin
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => void paste()}>
              <IconClipboard width={18} height={18} />
              Paste
            </button>
          )}
        </div>
        {err && <p className="fr-err">{err}</p>}
        <p className="fr-note">A line with a name pins that friend ("yuu at 東1ア02" works too). A place on its own becomes the ★ Meet-up pin.</p>
        <button type="button" className="btn btn-plain fr-how" onClick={() => setGuideOpen(true, GUIDE_FRIENDS_PAGE)}>
          How to pin a friend
        </button>
      </section>
    </Sheet>
  )
}
