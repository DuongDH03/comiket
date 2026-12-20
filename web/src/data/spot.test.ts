import { describe, expect, it } from 'vitest'
import { parseSpotText, spotMessage, tokyoTimeToday, type PlaceResolver, type Spot } from './spot'

// 2026-12-31 12:00 JST
const NOW = Date.parse('2026-12-31T12:00:00+09:00')
const resolve: PlaceResolver = (place) => {
  const p = place.normalize('NFKC').replace(/\s+/g, '')
  if (/東1?ア-?0?2/.test(p)) return { c: '東1 ア-02', x: 10, y: 20, f: 1, h: 'E1' }
  if (/企業1111/.test(p)) return { c: '西3 企業1111', x: 30, y: 40, f: 4, h: 'W3' }
  return null
}

describe('spot messages', () => {
  it('are plain text: no emoji, no link', () => {
    const s: Spot = { n: 'Duong', c: '東1 ア-02', x: 10.4, y: 20, f: 1, h: 'E1', t: NOW - 18 * 60_000 }
    const msg = spotMessage(s, 'East 1', true)
    expect(msg).toBe('Duong @ 東1 ア-02 (East 1, 1F) 11:42')
    expect(msg).not.toMatch(/\p{Extended_Pictographic}|https?:|#spot/u)
    expect(spotMessage({ ...s, c: 'Galleria 1F' }, '', false)).toBe('Duong @ Galleria 1F (pos 10,20) 11:42')
  })

  it('round-trip through the parser', () => {
    const s: Spot = { n: 'ゆう', c: '東1 ア-02', x: 10, y: 20, f: 1, h: 'E1', t: tokyoTimeToday(11, 42, NOW) }
    const r = parseSpotText(spotMessage(s, 'East 1', true), resolve, NOW)
    expect(r.unread).toEqual([])
    expect(r.spots).toEqual([{ ...s }])
  })

  it('reads several pasted lines, positions, hand-typed lines and bare places', () => {
    const text = [
      'Duong @ 東1 ア-02 (East 1, 1F) 11:42',
      'yuu at 企業1111',
      'Ken @ Galleria 1F (pos 123,-56) 09:05',
      '東1ア02',
      'see you later',
      '',
    ].join('\n')
    const r = parseSpotText(text, resolve, NOW)
    expect(r.spots.map((s) => [s.n, s.c, s.f])).toEqual([
      ['Duong', '東1 ア-02', 1],
      ['yuu', '西3 企業1111', 4],
      ['Ken', 'Galleria 1F', 1],
      [null, '東1 ア-02', 1],
    ])
    expect(r.spots[1]!.t).toBe(NOW) // no time written: now
    expect([r.spots[2]!.x, r.spots[2]!.y, r.spots[2]!.t]).toEqual([123, -56, Date.parse('2026-12-31T09:05:00+09:00')])
    expect(r.unread).toEqual(['see you later'])
  })

  it('reads a time after midnight-ish as yesterday when it would be in the future', () => {
    expect(tokyoTimeToday(23, 50, NOW)).toBe(Date.parse('2026-12-30T23:50:00+09:00'))
    expect(tokyoTimeToday(12, 3, NOW)).toBe(Date.parse('2026-12-31T12:03:00+09:00')) // within 5 min: today
  })
})
