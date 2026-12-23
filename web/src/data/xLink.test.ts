import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseWhere } from './spaceCode'
import { cleanXName, findSpace, hasHandle, lookupX, parseXRef, parseXUrl, readAccount, suggestFrom, withXHandle } from './xLink'

const event = {
  id: 'c109',
  days: [
    { day: 1, date: '2026-12-29', weekdayJa: '火' },
    { day: 2, date: '2026-12-30', weekdayJa: '水' },
    { day: 3, date: '2026-12-31', weekdayJa: '木' },
  ],
} as unknown as Parameters<typeof findSpace>[1]
const PIC = 'https://pbs.twimg.com/profile_images/1/abc_normal.jpg'
const BIG = 'https://pbs.twimg.com/profile_images/1/abc_200x200.jpg'

describe('parseXRef', () => {
  it.each([
    ['https://x.com/artist123', 'artist123', null],
    ['https://x.com/artist123?s=21&t=abc', 'artist123', null],
    ['twitter.com/Foo_1/', 'Foo_1', null],
    // what the X app's share button adds
    ['https://x.com/foo/?=11', 'foo', null],
    ['https://x.com/foo?s=11', 'foo', null],
    ['https://x.com/foo/?s=11&t=AbC-1_2', 'foo', null],
    ['https://x.com/foo/status/1234567890/?s=46', 'foo', '1234567890'],
    ['https://mobile.twitter.com/Foo_1/status/1234567890?s=20', 'Foo_1', '1234567890'],
    ['見て https://x.com/foo/status/1234567890 すごい', 'foo', '1234567890'],
    ['https://x.com/i/status/1234567890', null, '1234567890'],
    ['@foo', 'foo', null],
    ['foo', 'foo', null],
  ])('%s', (s, handle, post) => expect(parseXRef(s)).toEqual({ handle, post }))
  it.each(['https://x.com/home', 'https://netflix.com/abc', 'https://pixiv.net/users/1', 'せの', 'a b', ''])('rejects %s', (s) =>
    expect(parseXRef(s)).toBeNull(),
  )
  it('only takes real links from the Where box', () => {
    expect(parseXUrl('東ウ33b')).toBeNull()
    expect(parseXUrl('@foo')).toBeNull()
  })
  it('links and handles are never read as spaces', () => {
    for (const s of ['https://x.com/artist123', 'x.com/artist123', '@artist12']) expect(parseWhere(s, event.days)).toBeNull()
    expect(parseWhere('せの@C109木曜東ウ33b', event.days)).toMatchObject({ block: 'ウ', number: 33 })
  })
})

describe('findSpace', () => {
  it.each([
    ['せの@C109木曜東ウ33b', '木東ウ-33b', 3],
    ['mignon@3日目東ア05ab', '木東ア-05ab', 3],
    ['せの 12/31 東ウ-33b', '木東ウ-33b', 3],
    ['40原@３日目西１ 【ひ18ab】', '木西ひ-18ab', 3],
    ['せの 3日目 東3(ウ-33b)', '木東ウ-33b', 3],
    ['冬コミ(木)東3ホール ウ-33b', null, 3],
    ['木曜日 東地区 “ス”ブロック－14a', '木東ス-14a', 3],
    ['C109 東ウ33b', '東ウ-33b', null],
    ['12月31日（木）西4ホール No.1361', '木企業1361', 3],
    ['新刊出ます\nC109 3日目 南a12b です\n通販あり', '木南a-12b', 3],
  ])('%s', (s, where, day) => {
    const h = findSpace(s, event, 3)
    expect(h?.day).toBe(day)
    if (where) expect(h?.where).toBe(where)
  })
  it.each(['C108 土曜 東ア12a', '8/16 東ア12a', '(土)東ア12a', 'コミティア 東ア12a', '関西A12', '東京ABC 12', '東C109', '新刊 A4 28P'])('ignores %s', (s) =>
    expect(findSpace(s, event, 3)).toBeNull(),
  )
  it('prefers the day being planned', () => {
    expect(findSpace('2日目 東ア01a / 3日目 西あ02b', event, 3)?.where).toBe('木西あ-02b')
    expect(findSpace('2日目 東ア01a', event, 3)).toEqual({ where: '水東ア-01a', day: 2 })
  })
})

describe('cleanXName', () => {
  it.each([
    ['せの@C109木曜東ウ33b', 'せの'],
    ['mignon＠3日目東ア05ab', 'mignon'],
    ['せの【C109 木 東ウ33b】', 'せの'],
    ['40原@３日目西１ 【ひ18ab】', '40原'],
    ['せの 3日目西1【ひ18ab】', 'せの'],
    ['C109(木)東ウ33b せの', 'せの'],
    ['日向 夏木', '日向 夏木'],
    ['サークル(仮)', 'サークル(仮)'],
    ['user@home', 'user@home'],
    ['コミックマーケット準備会', 'コミックマーケット準備会'],
    ['日曜日の猫', '日曜日の猫'],
    ['3日目東ウ33b', ''],
  ])('%s', (s, out) => expect(cleanXName(s)).toBe(out))
})

describe('links', () => {
  it('adds, keeps, replaces and removes the X account', () => {
    const p = 'https://pixiv.net/users/1'
    expect(withXHandle([p], 'foo')).toEqual(['https://x.com/foo', p])
    expect(withXHandle([p, 'https://twitter.com/Foo'], 'foo')).toEqual([p, 'https://twitter.com/Foo'])
    expect(withXHandle([p, 'https://x.com/foo'], 'bar')).toEqual([p, 'https://x.com/bar'])
    expect(withXHandle(['https://x.com/foo', p], null)).toEqual([p])
  })
  it('matches any linked account, ignoring case', () => {
    expect(hasHandle({ links: ['https://x.com/a', 'https://x.com/Foo'] }, 'foo')).toBe(true)
    const enako = { links: ['https://x.com/enako/status/1234567890', 'https://x.com/booth/status/1234567890'] }
    expect(hasHandle(enako, 'enako')).toBe(true)
    expect(hasHandle(enako, 'booth')).toBe(false)
  })
})

describe('accounts', () => {
  const fx = { code: 200, user: { screen_name: 'foo', name: 'せの@東ウ33b', description: 'bio', avatar_url: PIC } }
  it('reads a profile and a post', () => {
    const want = { handle: 'foo', xName: 'せの@東ウ33b', avatar: BIG, bio: 'bio', post: null }
    expect(readAccount(fx)).toEqual(want)
    expect(readAccount({ tweet: { text: 'hi', author: fx.user } })).toEqual({ ...want, post: 'hi' })
    for (const bad of [null, 'x', {}, { code: 404 }]) expect(readAccount(bad)).toBeNull()
  })
  it('suggests from the post, then the name, then the bio', () => {
    const a = { handle: 'foo', xName: 'せの', avatar: null, bio: '3日目 東ア01a', post: null }
    expect(suggestFrom(a, event, 3)).toMatchObject({ name: 'せの', space: { where: '木東ア-01a', from: 'bio' } })
    expect(suggestFrom({ ...a, post: 'C109 木 東ウ33b' }, event, 3).space).toMatchObject({ where: '木東ウ-33b', from: 'post' })
    expect(suggestFrom({ ...a, bio: '', xName: '3日目東ウ33b' }, event, 3).name).toBe('foo')
  })

  afterEach(() => vi.unstubAllGlobals())
  const stub = (fn: (url: string) => [number, unknown]) =>
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const [status, body] = fn(u)
      return new Response(JSON.stringify(body), { status })
    }))
  const go = (handle: string | null, post: string | null = null) => lookupX({ handle, post }, new AbortController().signal)
  it('never calls an account missing because of an outage; only a suspension is final', async () => {
    stub(() => [404, { code: 404, message: 'User not found' }])
    expect((await go('foo')).kind).toBe('failed')
    stub(() => [404, { code: 404, reason: 'suspended' }])
    expect((await go('foo')).kind).toBe('gone')
  })
  it('never sends the ?s=11 tail of a shared link to the lookup', async () => {
    const asked: string[] = []
    stub((u) => (asked.push(u), [200, fx]))
    for (const l of ['https://x.com/foo', 'https://x.com/foo/?=11', 'https://x.com/foo?s=11']) await lookupX(parseXRef(l)!, new AbortController().signal)
    expect(asked).toEqual(Array(3).fill('https://api.fxtwitter.com/foo'))
  })
  it('uses the account when the post is gone', async () => {
    stub((u) => (u.includes('/status/') ? [404, {}] : [200, fx]))
    expect(await go('foo', '1234567890')).toMatchObject({ kind: 'found', account: { bio: 'bio', post: null } })
  })
  it('keeps the post text and finds the account of an i/status link', async () => {
    stub((u) => (u.includes('/status/') ? [200, { tweet: { text: '東ウ33b', author: fx.user } }] : [404, {}]))
    expect(await go(null, '1234567890')).toMatchObject({ kind: 'found', account: { handle: 'foo', bio: 'bio', post: '東ウ33b' } })
  })
})
