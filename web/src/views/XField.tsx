// "X link" in the add/edit form (D28): paste a profile or post link (or type an
// @handle) and the account's name, picture and space fill the empty fields.
// Values the user typed are never overwritten; they get a "Use" button instead.
// Needs a connection only for the lookup: the link is saved either way.
import { useEffect, useRef, useState } from 'react'
import { samePlace } from '../data/wherePick'
import { lookupX, parseXRef, parseXUrl, profileUrl, suggestFrom, type XAccount, type XResult, type XSuggestion } from '../data/xLink'
import { useApp } from '../store/store'
import { Avatar } from '../ui/Avatar'
import type { FormValues } from './TargetForm'

type Props = { values: FormValues; onChange: (v: FormValues) => void }
type State =
  | { kind: 'idle' | 'loading' }
  | { kind: 'found'; account: XAccount; hint: XSuggestion }
  | { kind: Exclude<XResult['kind'], 'found'> }

const FROM = { name: 'their X name', post: 'this post', bio: 'their X bio' } as const

export function XField({ values, onChange }: Props) {
  const { event, state } = useApp()
  const day = state.settings.day
  const [res, setRes] = useState<State>({ kind: 'idle' })
  const [pasteHint, setPasteHint] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [initial] = useState(() => values.x.trim())
  /** What the last lookup filled in: safe to replace when another link is pasted. */
  const auto = useRef({ name: '', where: '' })
  const latest = useRef({ values, onChange })
  useEffect(() => {
    latest.current = { values, onChange }
  })

  const x = values.x.trim()
  const ref = parseXRef(x)

  useEffect(() => {
    const target = parseXRef(x)
    // Editing: don't look up the saved account until asked.
    if (!target || (x === initial && attempt === 0)) {
      setRes({ kind: 'idle' })
      return
    }
    const ctl = new AbortController()
    setRes({ kind: 'loading' })
    // A link arrives whole; a handle is typed letter by letter.
    const t = setTimeout(
      () => {
        void lookupX(target, ctl.signal).then((r) => {
          if (ctl.signal.aborted) return
          if (r.kind !== 'found') return setRes(r)
          const hint = suggestFrom(r.account, event, day)
          setRes({ kind: 'found', account: r.account, hint })
          const { values: v, onChange: change } = latest.current
          const next = { ...v, xHandle: r.account.handle }
          if (!v.name.trim() || v.name === auto.current.name || v.name.toLowerCase() === `@${r.account.handle}`.toLowerCase()) next.name = auto.current.name = hint.name
          if (!v.where.trim() || v.where === auto.current.where) next.where = auto.current.where = hint.space?.where ?? ''
          change(next)
        })
      },
      parseXUrl(x) ? 50 : 800,
    )
    return () => {
      ctl.abort()
      clearTimeout(t)
    }
  }, [x, initial, attempt, event, day])

  const setX = (v: string) => {
    setPasteHint(false)
    onChange({ ...values, x: v, xHandle: null })
  }
  const paste = async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim()
      if (!t) return setPasteHint(true)
      setPasteHint(false)
      const { values: v, onChange: change } = latest.current
      change({ ...v, x: t, xHandle: null })
    } catch {
      setPasteHint(true)
    }
  }
  const lookupButton = (label: string) => (
    <div className="tf-xacts">
      <button type="button" className="btn btn-plain" onClick={() => setAttempt((n) => n + 1)}>
        {label}
      </button>
    </div>
  )
  // The dropdowns write the same space with its weekday: that isn't another space.
  const otherSpace = res.kind === 'found' && !!res.hint.space && !samePlace(values.where, res.hint.space.where, event, day)
  const who = ref?.handle ? `@${ref.handle}` : 'this post'

  return (
    <div className="tf-field">
      <label className="sh-cap" htmlFor="tf-x">
        X (Twitter) link
        <span className="tf-optional">Optional</span>
      </label>
      <div className="tf-xrow">
        <input
          id="tf-x"
          className="input tf-input"
          value={values.x}
          onChange={(e) => setX(e.target.value)}
          placeholder="x.com/name or @name"
          inputMode="url"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
        />
        {values.x ? (
          <button type="button" className="btn" onClick={() => setX('')}>
            Clear
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => void paste()}>
            Paste
          </button>
        )}
      </div>
      <div aria-live="polite">
        {pasteHint && !x && <p className="tf-xnote">Nothing to paste here. Long-press the box and choose Paste.</p>}
        {x && !ref && <p className="tf-xnote">Not an X link. It looks like x.com/name, or just @name.</p>}
        {ref && res.kind === 'idle' && x === initial && lookupButton('Look up their name and space')}
        {ref && res.kind === 'loading' && <p className="tf-xnote">Looking up {who}…</p>}
        {ref && res.kind === 'found' && (
          <div className="tf-xcard">
            <div className="tf-xhead">
              <Avatar item={{ id: res.account.handle.toLowerCase(), name: res.hint.name, links: [profileUrl(res.account.handle)] }} size={44} />
              <div className="tf-xwho">
                <strong>{res.account.xName}</strong>
                <span className="tf-xhandle">@{res.account.handle}</span>
              </div>
            </div>
            <p className="tf-xnote">
              {res.hint.space ? (
                <>
                  Space found in {FROM[res.hint.space.from]}: <span className="tf-xcode">{res.hint.space.where}</span>. Check it's right.
                </>
              ) : (
                'No space found. Choose the location below, or paste a link to the post that shows it.'
              )}
            </p>
            {(values.name !== res.hint.name || otherSpace) && (
              <div className="tf-xacts">
                {values.name !== res.hint.name && (
                  <button type="button" className="btn btn-plain" onClick={() => onChange({ ...values, name: res.hint.name })}>
                    Use name {res.hint.name}
                  </button>
                )}
                {res.hint.space && otherSpace && (
                  <button type="button" className="btn btn-plain" onClick={() => onChange({ ...values, where: res.hint.space!.where })}>
                    Use space {res.hint.space.where}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {ref && (res.kind === 'gone' || res.kind === 'offline' || res.kind === 'failed') && (
          <div className="tf-xcard">
            <p className="tf-xnote">
              {res.kind === 'gone'
                ? `${who} is suspended on X. Fill in the location and name below.`
                : res.kind === 'offline'
                  ? 'No connection. Fill in the location and name below. The link is kept, so you can look it up later from Edit.'
                  : ref.post
                    ? `Couldn't look up ${who} right now. Check the link, or fill in the location and name below.`
                    : `Couldn't look up ${who} right now. Check the spelling, or paste a link to one of their posts (that often works when this doesn't). Or fill in the location and name below.`}
            </p>
            {res.kind !== 'gone' && lookupButton('Try again')}
          </div>
        )}
      </div>
    </div>
  )
}
