// Identity pieces (DESIGN §3 Identity): the overprinted pin mark, the wordmark,
// the event stamp and the riso-style empty-state illustrations. Inline SVG,
// tokens only, so they work offline and follow light/dark.
import type { ReactNode } from 'react'
import './brand.css'

/** Pin + star, printed in two inks slightly out of register. */
export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  const pin = 'M22 44S9 31.5 9 20.5a13 13 0 0 1 26 0C35 31.5 22 44 22 44Z'
  return (
    <svg className={`logo ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path className="logo-b" d={pin} transform="translate(4 2.5)" />
      <path className="logo-a" d={pin} />
      <path
        className="logo-star"
        d="M22 13.9 23.65 18.23 28.28 18.46 24.66 21.37 25.88 25.84 22 23.3 18.12 25.84 19.34 21.37 15.72 18.46 20.35 18.23Z"
      />
    </svg>
  )
}

/** "Ariake / PLANNER" lockup. */
export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <div className={`wm wm-${size}`}>
      <LogoMark size={size === 'lg' ? 60 : 44} />
      <div className="wm-text">
        <span className="wm-name">Ariake</span>
        <span className="wm-sub">Planner</span>
      </div>
    </div>
  )
}

/** A rubber-stamp label (event, day). Slightly rotated; never for tappable things. */
export function Stamp({ children, tone = 'accent' }: { children: ReactNode; tone?: 'accent' | 'ink' }) {
  return <span className={`stamp stamp-${tone}`}>{children}</span>
}

export type ArtName = 'start' | 'mine' | 'search' | 'day' | 'done'

/**
 * Empty-state illustration: an ink line drawing over two colour layers that
 * are printed a few px out of register (the riso look). 120x96.
 */
export function EmptyArt({ name }: { name: ArtName }) {
  return (
    <svg className={`art art-${name}`} viewBox="0 0 120 96" width="132" height="106" aria-hidden="true">
      {ART[name]}
    </svg>
  )
}

const star = (cx: number, cy: number, R: number) => {
  const r = R * 0.43
  const pts: string[] = []
  for (let k = 0; k < 10; k++) {
    const a = ((-90 + 36 * k) * Math.PI) / 180
    const rr = k % 2 ? r : R
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`)
  }
  return `M${pts.join(' ')}Z`
}

const BAG = 'M28 38h64l-6 50H34Z'
const BAG_HANDLE = 'M46 38v-8a14 14 0 0 1 28 0v8'

// Each drawing: a colour layer printed out of register behind a paper-filled
// ink outline (the same hard offset as --shadow-print), plus one pink detail.
const ART: Record<ArtName, ReactNode> = {
  // a fat circle catalogue with cut boxes on the cover, and sparkles
  start: (
    <>
      <rect className="art-b art-shift" x="34" y="18" width="52" height="68" rx="4" />
      <g className="art-ink art-paperfill">
        <rect x="34" y="18" width="52" height="68" rx="4" />
      </g>
      <rect className="art-a" x="48" y="28" width="30" height="22" rx="1" />
      <g className="art-ink">
        <path d="M42 18v68" />
        <rect x="48" y="28" width="30" height="22" rx="1" />
        <path d="M58 28v22M68 28v22M48 39h30" />
        <path d="M50 62h26M50 70h18" />
      </g>
      <path className="art-a art-spark" d={star(98, 20, 9)} />
      <path className="art-b art-spark2" d={star(21, 68, 6)} />
    </>
  ),
  // an empty tote with a big star: "pick something"
  mine: (
    <>
      <path className="art-b art-shift" d={BAG} />
      <g className="art-ink art-paperfill">
        <path d={BAG} />
      </g>
      <g className="art-ink">
        <path d={BAG_HANDLE} />
      </g>
      <path className="art-a art-pop" d={star(60, 62, 15)} />
    </>
  ),
  // a magnifier over a catalogue page grid
  search: (
    <>
      <g className="art-ink-thin art-grid">
        <path d="M18 22h62M18 38h62M18 54h62M18 70h62M34 14v66M50 14v66M66 14v66" />
      </g>
      <circle className="art-b art-shift" cx="58" cy="46" r="20" />
      <g className="art-ink art-paperfill">
        <circle cx="58" cy="46" r="20" />
      </g>
      <g className="art-ink">
        <path d="M73 61l18 18" strokeWidth="7" />
      </g>
      <path className="art-a-line" d="M52 41a7 7 0 1 1 9 6.7c-1.6.6-3 1.8-3 3.6V54" />
      <circle className="art-a" cx="58" cy="60" r="2.4" />
    </>
  ),
  // a calendar page with a question mark
  day: (
    <>
      <rect className="art-b art-shift" x="32" y="22" width="56" height="62" rx="6" />
      <g className="art-ink art-paperfill">
        <rect x="32" y="22" width="56" height="62" rx="6" />
      </g>
      <path className="art-a" d="M32 28a6 6 0 0 1 6-6h44a6 6 0 0 1 6 6v10H32Z" />
      <g className="art-ink">
        <rect x="32" y="22" width="56" height="62" rx="6" />
        <path d="M32 38h56M46 16v12M74 16v12" />
      </g>
      <text className="art-num" x="60" y="75" textAnchor="middle">
        ?
      </text>
    </>
  ),
  // a tote with a tick: everything picked
  done: (
    <>
      <path className="art-a art-shift" d={BAG} />
      <g className="art-ink art-paperfill">
        <path d={BAG} />
      </g>
      <g className="art-ink">
        <path d={BAG_HANDLE} />
        <path className="art-tick" d="M46 62l10 10 18-20" strokeWidth="5" />
      </g>
    </>
  ),
}
