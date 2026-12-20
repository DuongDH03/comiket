// "Add to Home Screen", step by step for the phone in hand: iPhone Safari, iPhone
// other browsers, Messenger's in-app browser, Android Chrome (one-tap Install when the
// browser offers it), or a computer. Used by the guide and More → Install & offline.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { copyText } from '../data/spot'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: InstallPrompt | null = null
let installedNow = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
if (typeof window !== 'undefined') {
  // Chrome on Android offers this once the app is installable; keep it for our button.
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPrompt
    emit()
  })
  addEventListener('appinstalled', () => {
    deferred = null
    installedNow = true
    emit()
  })
}
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}
let snap = 0
const version = () => snap
subs.add(() => snap++)

export type Platform = 'installed' | 'in-app' | 'ios-safari' | 'ios-other' | 'android' | 'desktop'

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop'
  const ua = navigator.userAgent
  const standalone =
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (standalone || installedNow) return 'installed'
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\//i.test(ua)) return 'in-app'
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua) ? 'ios-other' : 'ios-safari'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

const appUrl = () => `${location.origin}${import.meta.env.BASE_URL}`

/** Safari's share glyph, drawn inline so the step matches what's on screen. */
const ShareGlyph = () => (
  <svg className="ins-glyph" viewBox="0 0 24 24" aria-label="Share button" role="img">
    <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M7 10H5.5A1.5 1.5 0 0 0 4 11.5v8A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H17" />
  </svg>
)
const AddGlyph = () => (
  <svg className="ins-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M12 8v8M8 12h8" />
  </svg>
)
const DotsGlyph = () => (
  <svg className="ins-glyph" viewBox="0 0 24 24" aria-label="menu" role="img">
    <circle cx="12" cy="5" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="12" cy="19" r="1.6" />
  </svg>
)

/** A drawn (not screenshotted) Safari: the toolbar's Share button, then the menu row. */
function SafariMock() {
  return (
    <figure className="ins-mock" aria-label="Safari: tap Share in the toolbar, then Add to Home Screen in the menu">
      <div className="ins-mock-phone" aria-hidden="true">
        <div className="ins-mock-menu">
          <div className="ins-mock-row">
            Copy <span className="ins-mock-ico">⧉</span>
          </div>
          <div className="ins-mock-row">
            Add Bookmark <span className="ins-mock-ico">▢</span>
          </div>
          <div className="ins-mock-row is-hit">
            Add to Home Screen <AddGlyph />
          </div>
          <div className="ins-mock-row is-dim">
            Find on Page <span className="ins-mock-ico">⌕</span>
          </div>
        </div>
        <div className="ins-mock-bar">
          <span>‹</span>
          <span>›</span>
          <span className="is-hit">
            <ShareGlyph />
          </span>
          <span>▢</span>
          <span>⧉</span>
        </div>
      </div>
      <figcaption>Safari's toolbar → Share → Add to Home Screen</figcaption>
    </figure>
  )
}

function IosSteps() {
  return (
    <>
    <SafariMock />
    <ol className="ins-steps">
      <li>
        Tap <ShareGlyph /> <b>Share</b> in Safari's toolbar (bottom of the screen; top right on iPad).
      </li>
      <li>
        Scroll down and tap <AddGlyph /> <b>Add to Home Screen</b>, then <b>Add</b>.
      </li>
      <li>
        Close Safari and open <b>Ariake</b> from the new icon. Use only that icon from now on: it keeps its own list, separate from Safari.
      </li>
    </ol>
    </>
  )
}
function AndroidSteps() {
  return (
    <ol className="ins-steps">
      <li>
        In Chrome, tap <DotsGlyph /> (top right).
      </li>
      <li>
        Tap <b>Install app</b> (or <b>Add to Home screen</b>), then <b>Install</b>.
      </li>
      <li>
        Open <b>Ariake</b> from the new icon. Use only that icon from now on: it keeps its own list.
      </li>
    </ol>
  )
}

export function InstallSteps() {
  useSyncExternalStore(subscribe, version)
  const [platform, setPlatform] = useState<Platform>(detectPlatform)
  const [other, setOther] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => setPlatform(detectPlatform()), [])
  const copyLink = async () => {
    if (await copyText(appUrl())) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }
  const linkBtn = (
    <button type="button" className="btn ins-link" onClick={() => void copyLink()}>
      {copied ? 'Link copied' : 'Copy the link'}
    </button>
  )

  if (platform === 'installed')
    return <p className="ins-ok">✓ You're in the installed app. On the day, open it from this icon.</p>

  return (
    <div className="ins">
      {platform === 'in-app' && (
        <>
          <p className="ins-warn">
            You're inside Messenger's (or another app's) browser, which can't install apps. Tap its <b>⋯</b> menu → <b>Open in Safari</b> (iPhone) or{' '}
            <b>Open in Chrome</b> (Android), then follow the steps there.
          </p>
          {linkBtn}
        </>
      )}
      {platform === 'ios-other' && (
        <>
          <p className="ins-warn">
            Open this page in <b>Safari</b>: on older iPhones only Safari can add apps to the Home Screen.
          </p>
          {linkBtn}
          <IosSteps />
        </>
      )}
      {platform === 'ios-safari' && <IosSteps />}
      {platform === 'android' &&
        (deferred ? (
          <div className="ins-one">
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={async () => {
                const d = deferred
                if (!d) return
                await d.prompt()
                await d.userChoice.catch(() => null)
                deferred = null
                setPlatform(detectPlatform())
              }}
            >
              Install the app
            </button>
            <p className="ins-small">Then open Ariake from the new icon.</p>
          </div>
        ) : (
          <AndroidSteps />
        ))}
      {platform === 'desktop' && (
        <>
          <p className="ins-warn">This is made for your phone. Open the link on it (Safari on iPhone, Chrome on Android), then add it to the Home Screen.</p>
          {linkBtn}
        </>
      )}
      <button type="button" className="btn btn-plain ins-other" aria-expanded={other} onClick={() => setOther((o) => !o)}>
        {other ? 'Hide other phones' : 'Steps for other phones'}
      </button>
      {other && (
        <div className="ins-others">
          <p className="ins-h">iPhone (Safari)</p>
          <IosSteps />
          <p className="ins-h">Android (Chrome)</p>
          <AndroidSteps />
        </div>
      )}
    </div>
  )
}
