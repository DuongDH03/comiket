import { describe, expect, it } from 'vitest'
import { decodeSpot, encodeSpot, spotFromText, spotMessage, spotUrl, type Spot } from './spot'

const spot: Spot = { n: 'ゆう', c: '東1 ア-02', x: 123.456, y: -7.04, f: 1, h: 'E1', t: 1798684920000 }

describe('spot links', () => {
  it('round-trips unicode names and rounds coordinates', () => {
    const back = decodeSpot(encodeSpot(spot))
    expect(back).toEqual({ ...spot, x: 123.5, y: -7 })
  })

  it('is URL-safe and found inside a chat message', () => {
    const url = spotUrl(spot, 'https://example.test/comiket/')
    expect(url).toMatch(/^https:\/\/example\.test\/comiket\/#spot=[A-Za-z0-9_-]+$/)
    const msg = `${spotMessage(spot, 'East 1')}\n${url}`
    expect(msg).toContain('📍 ゆう @ 東1 ア-02 (East 1, 1F) · ')
    expect(spotFromText(msg)?.n).toBe('ゆう')
  })

  it('rejects junk', () => {
    expect(decodeSpot('not-base64!')).toBeNull()
    expect(decodeSpot(encodeSpot({ ...spot, f: 2 as 1 }))).toBeNull()
    expect(spotFromText('meet at 東1 ア-02')).toBeNull()
  })
})
