// Friends (P4-lite, D8 option c): share your marked spot as a chat message with a
// link, and pin what friends share. No server; works whenever one message gets
// through. A typed space code becomes the "Meet-up" pin.
import { useState } from 'react'
import { resolveTarget } from '../../data/resolve'
import { TargetItem } from '../../data/schemas'
import { shareSpot, spotFromText, type Spot } from '../../data/spot'
import { ROUTE_START_MS, useApp } from '../../store/store'
import { hallEnglish, hallName } from '../../ui/format'
import { IconClipboard, IconClose, IconShare, Sheet } from '../../ui/Sheet'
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
  const { state, model, setSettings, addFriendSpot, removeFriendSpot } = useApp()
  const { myName, day } = state.settings
  const manual = state.manualPos
  const fresh = manual && now - manual.ts < ROUTE_START_MS ? manual : null
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const name = myName.trim()
  const share = async () => {
    if (!fresh || !name) return
    const spot: Spot = { n: name, c: fresh.label, x: fresh.xy[0], y: fresh.xy[1], f: fresh.floor, h: fresh.hall, t: fresh.ts }
    const r = await shareSpot(spot, fresh.hall ? hallEnglish(fresh.hall) : '')
    if (r === 'copied') onToast('Copied. Paste it in the group chat.')
    else if (r === 'failed') onToast("Couldn't share or copy here")
  }

  const add = (raw: string) => {
    const input = raw.trim()
    if (!input) return
    const shared = spotFromText(input)
    if (shared) {
      addFriendSpot(shared)
      setText('')
      setErr(null)
      onShow(shared)
      return
    }
    const item = TargetItem.safeParse({ id: 'meetup', kind: 'other', name: MEETUP, where: input, day })
    const r = item.success ? resolveTarget(item.data, model, state.layout) : null
    if (!r?.xy || r.precision === 'none') {
      setErr('No spot found. Paste a shared message, or type a space like 東1ア-02.')
      return
    }
    const spot: Spot = {
      n: MEETUP,
      c: `${r.hall ? `${hallName(r.hall)} ` : ''}${r.display.replace(/^[東西南]/, '')}`,
      x: r.xy[0],
      y: r.xy[1],
      f: (r.hall && model.halls.get(r.hall)?.floor) || 1,
      h: r.hall,
      t: Date.now(),
    }
    addFriendSpot(spot)
    setText('')
    setErr(null)
    onShow(spot)
    // e.g. "東2 ク-30": ク is in East 1, so say where it was really pinned.
    if (r.warnings.length) onToast(`Pinned at ${spot.c}. ${r.warnings[0]}`)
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
    <Sheet open={open} onClose={onClose} title="Friends">
      <section className="sh-sec">
        <h3 className="sh-cap">Share where you are</h3>
        <label className="fr-name">
          <span className="fr-name-lbl">Your name</span>
          <input
            className="input"
            value={myName}
            maxLength={40}
            placeholder="Needed to share"
            autoComplete="nickname"
            onChange={(e) => setSettings({ myName: e.target.value })}
          />
        </label>
        {fresh ? (
          <>
            <button type="button" className="btn btn-primary btn-block fr-share" disabled={!name} onClick={() => void share()}>
              <IconShare width={18} height={18} />
              Share {fresh.label} · {agoShort(fresh.ts, now)}
            </button>
            {!name && <p className="fr-note">Add your name first, so the pin isn't just "someone".</p>}
          </>
        ) : (
          <p className="fr-note">Mark where you are first: long-press the map, or tick a circle as Got it. Then share it here.</p>
        )}
      </section>

      <section className="sh-sec">
        <h3 className="sh-cap">Pins</h3>
        {state.friends.length ? (
          <ul className="fr-list">
            {state.friends.map((f) => (
              <li key={f.n} className="fr-row">
                <button
                  type="button"
                  className="fr-main"
                  onClick={() => {
                    onShow(f)
                  }}
                >
                  <span className={`fr-pin${f.n === MEETUP ? ' is-meet' : ''}`} aria-hidden="true">
                    {initialOf(f.n)}
                  </span>
                  <span className="fr-text">
                    <span className="fr-who">{f.n}</span>
                    <span className="fr-where">
                      {f.c}
                      {f.f === 4 ? ' · 4F' : ''}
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
          <p className="fr-note">When a friend shares their spot in the chat, long-press their message, Copy, then Paste below.</p>
        )}
      </section>

      <section className="sh-sec">
        <h3 className="sh-cap">Add a pin</h3>
        <div className="fr-add">
          <input
            className="input"
            value={text}
            placeholder="Paste a message, or 東1ア-02"
            aria-label="Shared message or space code"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            onChange={(e) => {
              setText(e.target.value)
              setErr(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') add(text)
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
        <p className="fr-note">A typed space becomes the ★ Meet-up pin.</p>
      </section>
    </Sheet>
  )
}
