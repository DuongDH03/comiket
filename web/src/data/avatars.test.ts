import { describe, expect, it } from 'vitest'
import { handleOf } from './avatars'

describe('handleOf', () => {
  it('finds X/Twitter handles in links', () => {
    expect(handleOf({ links: ['https://comicmarket-labo.com/c109/circle/1/', 'https://x.com/mignon'] })).toBe('mignon')
    expect(handleOf({ links: ['https://twitter.com/ECC12_8/status/1604048128591941633'] })).toBe('ECC12_8')
    expect(handleOf({ links: ['https://mobile.twitter.com/abc_1?lang=ja'] })).toBe('abc_1')
  })
  it('ignores non-profile paths and other sites', () => {
    expect(handleOf({ links: ['https://x.com/i/web/status/1', 'https://x.com/intent/follow?x=1'] })).toBeNull()
    expect(handleOf({ links: ['https://www.pixiv.net/users/1', 'https://www.sotwe.com/climbcrown'] })).toBeNull()
    expect(handleOf({ links: [] })).toBeNull()
  })
})
