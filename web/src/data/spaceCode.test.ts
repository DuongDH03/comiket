import { describe, expect, it } from 'vitest'
import { event } from './bundled'
import { formatWhere, normalize, parseWhere } from './spaceCode'

const days = event.days
const p = (s: string) => parseWhere(s, days)

describe('parseWhere: every example from DATA_FORMAT §4 and the research', () => {
  const cases: [string, object][] = [
    ['木東A-01a', { kind: 'space', day: 3, weekday: '木', area: '東', block: 'A', number: 1, half: 'a' }],
    ['3日目 東2 テ-09b', { kind: 'space', day: 3, weekday: '木', area: '東', hallNo: 2, block: 'テ', number: 9, half: 'b' }],
    ['C109木曜日東A25ab', { kind: 'space', day: 3, area: '東', block: 'A', number: 25, half: 'ab' }],
    ['🔞C109 木曜日 東1ホール コ-60b', { kind: 'space', day: 3, area: '東', hallNo: 1, block: 'コ', number: 60, half: 'b' }],
    ['ア-82b (東3)', { kind: 'space', area: '東', hallNo: 3, block: 'ア', number: 82, half: 'b' }],
    ['木曜日 ア-82b (東3)', { kind: 'space', day: 3, area: '東', hallNo: 3, block: 'ア', number: 82 }],
    ['東ア01ab', { kind: 'space', area: '東', block: 'ア', number: 1, half: 'ab' }],
    ['２日目 南１ ｍ-07b', { kind: 'space', day: 2, weekday: '水', area: '南', hallNo: 1, block: 'm', number: 7, half: 'b' }],
    ['3日目 東3ア-79ab', { kind: 'space', day: 3, area: '東', hallNo: 3, block: 'ア', number: 79, half: 'ab' }],
    ['東7H01b(木)', { kind: 'space', day: 3, area: '東', hallNo: 7, block: 'H', number: 1, half: 'b' }],
    ['31日 C109 東３モ08ab', { kind: 'space', day: 3, area: '東', hallNo: 3, block: 'モ', number: 8, half: 'ab' }],
    ['12/31 東7 A-05ab', { kind: 'space', day: 3, area: '東', hallNo: 7, block: 'A', number: 5, half: 'ab' }],
    ['ｱ-03a', { kind: 'space', block: 'ア', number: 3, half: 'a' }],
    ['東Ａ－２１ａｂ', { kind: 'space', area: '東', block: 'A', number: 21, half: 'ab' }],
    ['西あ-12b', { kind: 'space', area: '西', block: 'あ', number: 12, half: 'b' }],
    ['南a-34', { kind: 'space', area: '南', block: 'a', number: 34 }],
    ['日 西2 あ-43ab', { kind: 'space', weekday: '日', area: '西', hallNo: 2, block: 'あ', number: 43 }],
    ['Day 3 東ナ02ab', { kind: 'space', day: 3, block: 'ナ', number: 2 }],
  ]
  it.each(cases)('%s', (input, want) => {
    expect(p(input)).toMatchObject(want)
  })

  it('keeps upper/lower case blocks distinct', () => {
    expect(p('東A-01')).toMatchObject({ block: 'A' })
    expect(p('南a-01')).toMatchObject({ block: 'a' })
  })

  it('reads corporate booths only with an explicit prefix', () => {
    expect(p('企業1461')).toEqual({ kind: 'booth', no: '1461', day: undefined, weekday: undefined })
    expect(p('No.1111')).toMatchObject({ kind: 'booth', no: '1111' })
    expect(p('Ｎｏ．２６２１')).toMatchObject({ kind: 'booth', no: '2621' })
    expect(p('booth:122')).toMatchObject({ kind: 'booth', no: '122' })
    expect(p('木企業ブース1322')).toMatchObject({ kind: 'booth', no: '1322', day: 3 })
    expect(p('1461')).toBeNull()
  })

  it('reads hall-only locations', () => {
    expect(p('西4')).toMatchObject({ kind: 'hall', hall: 'W4' })
    expect(p('東8ホール')).toMatchObject({ kind: 'hall', hall: 'E8' })
    expect(p('W4')).toMatchObject({ kind: 'hall', hall: 'W4' })
  })

  it('rejects junk', () => {
    for (const s of ['', '   ', 'hello', '東', '東ア', '-12a', '東ア-0']) expect(p(s)).toBeNull()
    expect(parseWhere(null)).toBeNull()
  })

  it('formats canonically', () => {
    expect(formatWhere(p('🔞C109 木曜日 東1ホール コ-60b')!)).toBe('木東コ-60b')
    expect(formatWhere(p('ア-3a')!, '東')).toBe('東ア-03a')
    expect(formatWhere(p('No.1461')!)).toBe('企業1461')
  })

  it('normalises dashes and full-width', () => {
    expect(normalize('東Ａ－０１ａ')).toBe('東A-01a')
    expect(normalize('ア―12')).toBe('ア-12')
    expect(normalize('コー60b')).toBe('コ-60b')
  })
})
