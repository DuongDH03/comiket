import { describe, expect, it } from 'vitest'
import seedJson from '@data/events/c109/targets.seed-day3.json'
import { model } from './bundled'
import {
  applyListText,
  buildListText,
  cleanLine,
  itemCode,
  itemLine,
  itemWord,
  listHeader,
  listImportSummary,
  orderLikeList,
  parseListText,
  splitNameAuthor,
  type AreaOf,
  type ListScope,
} from './listText'
import { hallForSpace, resolveTarget } from './resolve'
import { TargetItem, TargetsFile, type TargetItemInput } from './schemas'

const days = model.event.days
const areaOf: AreaOf = (p) => hallForSpace(model, p).area
const seed = TargetsFile.parse(seedJson).items
const DAY = 3

const item = (id: string, where: string | null, extra: Partial<TargetItemInput> = {}) =>
  TargetItem.parse({ id, kind: 'circle', name: id, where, day: DAY, ...extra })
const codeOf = (t: TargetItem) => itemCode(t, days, areaOf)
const apply = (targets: TargetItem[], text: string) => applyListText(targets, parseListText(text, days), { day: DAY, days, areaOf })
const infoOf = (t: TargetItem) => {
  const r = resolveTarget(t, model, null)
  return { hall: r.hall, block: r.block, number: r.number, booth: r.parsed?.kind === 'booth' ? Number(r.parsed.no) : null }
}
const exportText = (targets: TargetItem[], scope: ListScope, owner = 'Duong') => {
  const picked = targets.filter((t) => (t.day == null || t.day === DAY) && (scope === 'all' || t.picked))
  return buildListText({ eventLabel: 'C109', day: DAY, owner, scope, items: orderLikeList(picked, infoOf), codeOf })
}
/** What My list looks like, as comparable rows. */
const myList = (targets: TargetItem[]) =>
  targets
    .filter((t) => t.picked)
    .map((t) => `${codeOf(t)}|${t.name}|${t.status}|${t.status === 'todo' ? t.priority : '-'}`)
    .sort()

describe('writing', () => {
  it('maps priority and ticks to plain words', () => {
    const t = item('x', '東ア01ab', { picked: true })
    expect(itemWord({ ...t, priority: 1 })).toBe('must')
    expect(itemWord({ ...t, priority: 2 })).toBe('want')
    expect(itemWord({ ...t, priority: 3 })).toBe('maybe')
    expect(itemWord({ ...t, priority: 1, status: 'got' })).toBe('got')
    expect(itemWord({ ...t, status: 'soldout' })).toBe('soldout')
    expect(itemWord({ ...t, status: 'skipped' })).toBe('skipped')
    expect(itemWord({ ...t, picked: false })).toBe('browse')
  })

  it('writes compact codes: area inferred, no weekday or dash', () => {
    expect(codeOf(item('a', '木東コ-60b'))).toBe('東コ60b')
    expect(codeOf(item('a', 'コ-60b'))).toBe('東コ60b')
    expect(codeOf(item('a', '３日目 東２ テ－09b'))).toBe('東テ09b')
    expect(codeOf(item('a', '西あ44b'))).toBe('西あ44b')
    expect(codeOf(item('a', '企業ブース1461'))).toBe('企業1461')
    expect(codeOf(item('a', 'W4'))).toBe('')
    expect(codeOf(item('a', null))).toBe('')
  })

  it('formats lines and the header like the spec', () => {
    const t = item('kedama', '東ア01ab', { name: '毛玉牛乳', author: '玉之けだま', picked: true, priority: 1 })
    expect(itemLine(t, codeOf(t))).toBe('must 東ア01ab 毛玉牛乳 / 玉之けだま')
    expect(itemLine({ ...t, author: null, where: null }, '')).toBe('must 毛玉牛乳')
    expect(listHeader('C109', 3, 'Duong', 'mine', 12)).toBe("C109 Day 3 - Duong's list (12)")
    expect(listHeader('C109', 3, '', 'mine', 2)).toBe('C109 Day 3 - My list (2)')
    expect(listHeader('C109', 3, '', 'all', 229)).toBe('C109 Day 3 - Full list (229)')
  })

  it('uses only keyboard characters: no emoji, stars, ticks, arrows or bullets', () => {
    // Names are the circles' own (a few carry a star); everything the app adds is plain.
    const targets = seed.map((t, i) => ({ ...t, name: 'x', author: null, picked: true, priority: ((i % 3) + 1) as 1 | 2 | 3, status: i % 7 === 0 ? ('got' as const) : ('todo' as const) }))
    const text = exportText(targets, 'mine')
    expect(text).not.toMatch(/[★☆✓✔→•\p{Extended_Pictographic}]/u)
  })

  it('orders like the List: hall, block, number; done items last; or the walk', () => {
    const a = item('a', '東ア05ab', { picked: true })
    const b = item('b', '東ア01ab', { picked: true, status: 'got' })
    const c = item('c', '西あ44b', { picked: true })
    const d = item('d', '東コ60b', { picked: true })
    expect(orderLikeList([c, b, d, a], infoOf).map((t) => t.id)).toEqual(['a', 'd', 'c', 'b'])
    expect(orderLikeList([c, b, d, a], infoOf, ['c', 'd']).map((t) => t.id)).toEqual(['c', 'd', 'a', 'b'])
  })
})

describe('reading leniently', () => {
  const one = (line: string) => parseListText(line, days).lines[0]!

  it('cleans Messenger mangling', () => {
    expect(cleanLine('> > must\u3000東ア０１ａｂ\u3000 毛玉牛乳 ')).toBe('must 東ア01ab 毛玉牛乳')
    expect(cleanLine('\u200Bwant 西あ44b x')).toBe('want 西あ44b x')
    expect(cleanLine('- must 東ア01ab x')).toBe('must 東ア01ab x')
    expect(cleanLine('2) must 東ア01ab x')).toBe('must 東ア01ab x')
  })

  it.each([
    ['must 東ア01ab 毛玉牛乳 / 玉之けだま', 'must', '東ア01ab', '毛玉牛乳 / 玉之けだま'],
    ['MUST 東ア01ab 毛玉牛乳', 'must', '東ア01ab', '毛玉牛乳'],
    ['Want: 西あ44b 撞球館', 'want', '西あ44b', '撞球館'],
    ['> got 東ア05ab MIGNON WORKS', 'got', '東ア05ab', 'MIGNON WORKS'],
    ['got it 東ア05ab MIGNON WORKS', 'got', '東ア05ab', 'MIGNON WORKS'],
    ['sold out 東ア05ab x', 'soldout', '東ア05ab', 'x'],
    ['maybe 企業1111 Yostar', 'maybe', '企業1111', 'Yostar'],
    ['maybe No.1111 Yostar', 'maybe', 'No.1111', 'Yostar'],
    ['必須 東ア01ab 毛玉牛乳', 'must', '東ア01ab', '毛玉牛乳'],
    ['欲しい 木東ア-01ab 毛玉牛乳', 'want', '木東ア-01ab', '毛玉牛乳'],
    ['余裕 東１ ア－０１ａｂ 毛玉牛乳', 'maybe', '東1 ア-01ab', '毛玉牛乳'],
    ['東ア01ab 毛玉牛乳', null, '東ア01ab', '毛玉牛乳'],
    ['毛玉牛乳', null, null, '毛玉牛乳'],
    ['want A-1 Pictures', 'want', 'A-1', 'Pictures'],
    ['want B2 Studio', 'want', null, 'B2 Studio'],
  ])('%s', (line, word, code, rest) => {
    const l = one(line)
    expect(l.word).toBe(word)
    expect(l.code).toBe(code)
    expect(l.rest).toBe(rest)
  })

  it('skips the header (and reads its day), blank lines and spot messages', () => {
    const p = parseListText("C109 Day 3 - Duong's list (2)\r\n\r\nmust 東ア01ab x\nDuong @ 東1 ア-02 (East 1, 1F) 11:42\nyuu at 東1ア02\n", days)
    expect(p.day).toBe(3)
    expect(p.lines.map((l) => l.raw)).toEqual(['must 東ア01ab x'])
    expect(p.spots).toHaveLength(2)
  })

  it('splits the author at the last " / "', () => {
    expect(splitNameAuthor('毛玉牛乳 / 玉之けだま')).toEqual({ name: '毛玉牛乳', author: '玉之けだま' })
    expect(splitNameAuthor('A / B / pen')).toEqual({ name: 'A / B', author: 'pen' })
    expect(splitNameAuthor('AC/DC')).toEqual({ name: 'AC/DC', author: null })
  })
})

describe('matching', () => {
  const base = [
    item('kedama', '東ア01ab', { name: '毛玉牛乳', nameAlt: 'Kedama Gyuunyuu' }),
    item('half-a', '東ア10a', { name: 'Alpha' }),
    item('half-b', '東ア10b', { name: 'Beta' }),
    item('yostar', '企業1111', { kind: 'corporate', name: 'Yostar' }),
    item('nocode', null, { name: 'コスプレエリア' }),
    item('day1', '東ア20ab', { name: 'Day one', day: 1 }),
  ]

  it('matches by code first, even when the name differs', () => {
    const r = apply(base, 'must 東ア-01ab Kedama (typed differently)')
    expect(r.result.find((t) => t.id === 'kedama')).toMatchObject({ picked: true, priority: 1 })
    expect(r.created).toEqual([])
    expect(r.added).toBe(1)
  })

  it('tells a and b apart; a name settles a missing half', () => {
    expect(apply(base, 'want 東ア10b x').result.find((t) => t.id === 'half-b')?.picked).toBe(true)
    expect(apply(base, 'want 東ア10 Alpha').result.find((t) => t.id === 'half-a')?.picked).toBe(true)
    const r = apply(base, 'want 東ア10')
    expect(r.unread).toEqual(['want 東ア10'])
  })

  it('falls back to the name (NFKC, case-insensitive), also the alt name', () => {
    expect(apply(base, 'want ｋｅｄａｍａ gyuunyuu').result.find((t) => t.id === 'kedama')?.picked).toBe(true)
    expect(apply(base, 'コスプレエリア').result.find((t) => t.id === 'nocode')?.picked).toBe(true)
  })

  it('maps words to priority and ticks, never un-ticking', () => {
    const got = { ...base[0]!, picked: true, status: 'got' as const }
    const r = apply([got, ...base.slice(1)], 'must 東ア01ab 毛玉牛乳\ngot 企業1111 Yostar')
    expect(r.result.find((t) => t.id === 'kedama')).toMatchObject({ status: 'got', priority: 1 })
    expect(r.result.find((t) => t.id === 'yostar')).toMatchObject({ status: 'got', picked: true })
  })

  it('creates new items for unknown lines, with no invented fields', () => {
    const r = apply(base, 'maybe 東ア99a New Circle / Pen\nwant 企業2222\ngot Somebody')
    expect(r.created).toHaveLength(3)
    const [a, b, c] = r.created
    expect(a).toMatchObject({ name: 'New Circle', author: 'Pen', where: '東ア99a', priority: 3, picked: true, day: 3, kind: 'circle', status: 'todo' })
    expect(a!.source).toBeUndefined()
    expect(a!.links).toEqual([])
    expect(b).toMatchObject({ name: '企業2222', kind: 'corporate', where: '企業2222' })
    expect(c).toMatchObject({ name: 'Somebody', where: null, status: 'got' })
  })

  it('only matches items of the day', () => {
    const r = apply(base, 'want 東ア20ab Day one')
    expect(r.result.find((t) => t.id === 'day1')?.picked).toBe(false)
    expect(r.created).toHaveLength(1)
  })

  it('reports in plain words and lists what it could not read', () => {
    const r = apply(base, 'hello there\nmust 東ア01ab 毛玉牛乳\nmaybe 東ア99a New\nDuong @ 東1 ア-02 11:42')
    expect(r.unread).toEqual(['hello there'])
    expect(listImportSummary(r)).toBe('Added 2 to My list, 1 new circle, 1 line not understood, 1 spot message skipped')
    expect(listImportSummary(apply(base, ''))).toBe('Nothing found to add.')
  })

  it('a repeated line does not make two items', () => {
    const r = apply(base, 'want 東ア99a New\nwant 東ア99a New')
    expect(r.created).toHaveLength(1)
  })
})

describe('round trip over the real seed', () => {
  // The receiving phone's candidates with no picks, so only the text decides My list
  // (the seed's own group must list, D27, is covered in resolve.test.ts).
  const blank = seed.map((t) => ({ ...t, picked: false, priority: 2 as const }))
  // Phone A: picks, priorities and ticks spread over every seed item, plus two hand-added ones.
  const phoneA = [
    ...seed.map((t, i) => ({
      ...t,
      picked: i % 4 !== 3,
      priority: ((i % 3) + 1) as 1 | 2 | 3,
      status: (['todo', 'todo', 'todo', 'got', 'todo', 'soldout', 'todo', 'skipped'] as const)[i % 8]!,
    })),
    item('mine-1', '東ア99a', { name: 'Hand added', author: 'Pen', picked: true, priority: 1 }),
    item('mine-2', null, { name: 'No code at all', picked: true, priority: 3 }),
  ]

  it('My list: export, then import on a fresh phone with the candidates', () => {
    const text = exportText(phoneA, 'mine')
    const r = apply(blank, text)
    expect(r.unread).toEqual([])
    expect(myList(r.result)).toEqual(myList(phoneA))
    expect(r.created.map((t) => t.name).sort()).toEqual(['Hand added', 'No code at all'])
  })

  it('every seed item picked once is found by its line (no duplicates, no misses)', () => {
    const all = seed.map((t) => ({ ...t, picked: true }))
    const r = apply(blank, exportText(all, 'mine'))
    expect(r.created).toEqual([])
    expect(r.unread).toEqual([])
    expect(r.result.filter((t) => t.picked)).toHaveLength(seed.length)
  })

  it('Everything for the day keeps Browse items out of My list', () => {
    const r = apply(blank, exportText(phoneA, 'all'))
    expect(myList(r.result)).toEqual(myList(phoneA))
    expect(r.result.filter((t) => !t.picked).length).toBe(phoneA.filter((t) => !t.picked).length)
  })

  it('importing the same text twice changes nothing the second time', () => {
    const text = exportText(phoneA, 'mine')
    const once = apply(blank, text).result
    const twice = apply(once, text)
    expect(twice.added).toBe(0)
    expect(twice.created).toEqual([])
    expect(twice.result).toEqual(once)
  })

  it('survives Messenger: quotes, CRLF, full-width spaces', () => {
    const text = exportText(phoneA, 'mine')
      .split('\n')
      .map((l) => (l ? `> ${l.replace(/ /g, '\u3000 ')}` : l))
      .join('\r\n')
    expect(myList(apply(blank, text).result)).toEqual(myList(phoneA))
  })
})
