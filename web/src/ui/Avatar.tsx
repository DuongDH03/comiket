// Circle avatar: the X profile picture when known (online, or cached from an
// earlier online session), otherwise a coloured monogram. Never blocks UI.
import { useState, useSyncExternalStore } from 'react'
import { avatarsVersion, handleOf, profileFor, subscribeAvatars } from '../data/avatars'
import type { TargetItem } from '../data/schemas'
import './avatar.css'

/** Stable 0..5 from a string: which --av-N monogram colour to use. */
export function hue6(s: string): number {
  let h = 0
  for (const c of s) h = (h * 31 + c.codePointAt(0)!) >>> 0
  return h % 6
}

const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? '?'

export function useProfile(item: Pick<TargetItem, 'links'>) {
  useSyncExternalStore(subscribeAvatars, avatarsVersion)
  const h = handleOf(item)
  return h ? profileFor(h) : null
}

type Props = { item: Pick<TargetItem, 'id' | 'name' | 'links'>; size?: number; className?: string }

export function Avatar({ item, size = 40, className = '' }: Props) {
  const profile = useProfile(item)
  const [broken, setBroken] = useState<string | null>(null)
  const src = profile?.avatar && profile.avatar !== broken ? profile.avatar : null
  return (
    <span
      className={`avatar av-${hue6(item.id)} ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      aria-hidden="true"
    >
      <span className="avatar-mono">{initial(item.name)}</span>
      {src && (
        <img
          className="avatar-img"
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(src)}
        />
      )}
    </span>
  )
}
