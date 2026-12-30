// "?" buttons: open the guide at the page about the screen you're on (DESIGN §2).
// The guide's dots and Back still reach every other page, so each "?" is also a way
// into the whole tutorial.
import type { SVGProps } from 'react'
import { useApp } from '../store/store'
import { GUIDE_PAGE } from './Guide'

export const IconHelp = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.4-2.6 4" />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
  </svg>
)

type Topic = keyof typeof GUIDE_PAGE
const TOPIC_LABEL: Record<Topic, string> = {
  welcome: 'Help: how the app works',
  venue: 'Help: the venue',
  code: 'Help: reading a space code',
  plan: 'Help: planning your list',
  map: 'Help: the map on the day',
  map3d: 'Help: the 3D map',
  share: 'Help: sharing your spot',
  friends: 'Help: seeing friends on your map',
  install: 'Help: Home Screen and offline',
}

/** Icon-only "?" (className picks the look: `lv-navbtn`, `mv-ctl`, `sheet-iconbtn`). */
export function HelpButton({ topic, className, size = 22 }: { topic: Topic; className: string; size?: number }) {
  const { setGuideOpen } = useApp()
  return (
    <button type="button" className={className} aria-label={TOPIC_LABEL[topic]} aria-haspopup="dialog" onClick={() => setGuideOpen(true, GUIDE_PAGE[topic])}>
      <IconHelp width={size} height={size} />
    </button>
  )
}
