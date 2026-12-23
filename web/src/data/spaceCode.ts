// Space-code parser (docs/DATA_FORMAT.md §4). Accepts the many ways people
// write a Comiket location and returns a structured result, or null.
import type { EventDay } from './schemas'

export type Area = '東' | '西' | '南'
export type Half = 'a' | 'b' | 'ab'

export type ParsedSpace = {
  kind: 'space'
  day?: number
  weekday?: string
  area?: Area
  hallNo?: number
  block: string
  number: number
  half?: Half
}
export type ParsedBooth = { kind: 'booth'; no: string; day?: number; weekday?: string }
export type ParsedHall = { kind: 'hall'; hall: string; day?: number; weekday?: string }
export type ParsedWhere = ParsedSpace | ParsedBooth | ParsedHall

const AREA_TO_PREFIX: Record<Area, string> = { 東: 'E', 西: 'W', 南: 'S' }
export const areaPrefix = (a: Area): string => AREA_TO_PREFIX[a]

const DASHES = /[‐-―−ー－⁃]/g // ‐ ‒ – — ― − ー(only between) －
const WEEKDAYS = '月火水木金土日'

/** NFKC + dash unification + strip spaces/emoji. Exported for tests. */
export function normalize(input: string): string {
  let s = input.normalize('NFKC')
  // 'ー' (long vowel) is only a dash when it sits between a kana block and a digit.
  s = s.replace(/([ァ-ヶぁ-ゖA-Za-z])ー(?=\d)/g, '$1-')
  s = s.replace(DASHES, (m) => (m === 'ー' ? m : '-'))
  s = s.replace(/\p{Extended_Pictographic}/gu, '')
  s = s.replace(/[\s　]+/g, '')
  return s
}

function takeDay(s: string, days: readonly EventDay[]) {
  let day: number | undefined
  let weekday: string | undefined
  let m = s.match(/([1-9])日目/)
  if (m) {
    day = Number(m[1])
    s = s.replace(m[0], '')
  } else if ((m = s.match(/day-?([1-9])/i))) {
    day = Number(m[1])
    s = s.replace(m[0], '')
  } else if ((m = s.match(/(\d{1,2})\/(\d{1,2})/))) {
    // 12/31 -> event day with that date
    const mm = Number(m[1])
    const dd = Number(m[2])
    day = days.find((x) => {
      const [, mo, da] = x.date.split('-').map(Number)
      return mo === mm && da === dd
    })?.day
    s = s.replace(m[0], '')
  } else if ((m = s.match(/(\d{1,2})日(?!目)/))) {
    // 31日 -> day-of-month (must not be read as weekday 日)
    const dd = Number(m[1])
    day = days.find((x) => Number(x.date.split('-')[2]) === dd)?.day
    s = s.replace(m[0], '')
  }
  const w = s.match(new RegExp(`([${WEEKDAYS}])(?:曜日|曜)?`))
  if (w && w[1]) {
    weekday = w[1]
    s = s.replace(w[0], '')
    const d = days.find((x) => x.weekdayJa === weekday)
    if (d && day === undefined) day = d.day
  }
  if (day !== undefined && weekday === undefined) {
    weekday = days.find((x) => x.day === day)?.weekdayJa
  }
  return { s, day, weekday }
}

export function parseWhere(input: string | null | undefined, days: readonly EventDay[] = []): ParsedWhere | null {
  if (!input) return null
  // A lone link or @handle is not a space ("x.com/artist123" would read as t-123).
  if (/^\s*(?:https?:\/\/\S+|(?:www\.|mobile\.)?(?:x|twitter)\.com\/\S*|@[A-Za-z0-9_]{1,15})\s*$/i.test(input)) return null
  let s = normalize(input)
  if (!s) return null

  // Event names: C109, 冬コミ, コミケ ... (not a block like 東C-12, which has a dash/area before)
  s = s.replace(/(^|[^東西南A-Za-z])C\d{2,3}(?!\d)/g, '$1')
  s = s.replace(/(冬コミ|夏コミ|コミケ|コミックマーケット\d*)/g, '')

  // Corporate booth needs an explicit prefix; a bare number is never a booth.
  const booth = s.match(/^(.*?)(?:企業ブース|企業|booth:?|No\.?)#?(\d{1,4})$/i)
  if (booth && booth[2]) {
    const d = takeDay(booth[1] ?? '', days)
    return { kind: 'booth', no: booth[2], day: d.day, weekday: d.weekday }
  }

  const { s: rest0, day, weekday } = takeDay(s, days)
  let rest = rest0

  // Trailing "(東3)" hint
  let area: Area | undefined
  let hallNo: number | undefined
  const paren = rest.match(/\(([東西南])([1-8])(?:ホール)?\)/)
  if (paren) {
    area = paren[1] as Area
    hallNo = Number(paren[2])
    rest = rest.replace(paren[0], '')
  }

  // Hall only: 西4, 東8ホール, W4
  const hallOnly = rest.match(/^([東西南])([1-8])(?:ホール)?$/) ?? rest.match(/^([EWS])([1-8])$/)
  if (hallOnly && hallOnly[1] && hallOnly[2]) {
    const p = hallOnly[1]
    const prefix = p in AREA_TO_PREFIX ? AREA_TO_PREFIX[p as Area] : p
    return { kind: 'hall', hall: `${prefix}${hallOnly[2]}`, day, weekday }
  }

  const core = rest.match(/([東西南])?([1-8])?(?:ホール)?([ァ-ヶぁ-ゖA-Za-z])-?(\d{1,3})(ab|a|b)?(?![A-Za-z\d])/)
  if (!core || !core[3] || !core[4]) return null
  if (core[1]) {
    const a = core[1] as Area
    if (area && area !== a) return null // contradictory
    area = a
  }
  if (core[2]) hallNo = Number(core[2])
  const number = Number(core[4])
  if (number < 1) return null
  return {
    kind: 'space',
    day,
    weekday,
    area,
    hallNo,
    block: core[3],
    number,
    half: core[5] as Half | undefined,
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Canonical display form, e.g. 木東コ-60b / 企業1461 / W4. */
export function formatWhere(p: ParsedWhere, inferredArea?: Area): string {
  const wd = p.weekday ?? ''
  if (p.kind === 'booth') return `${wd}企業${p.no}`
  if (p.kind === 'hall') return `${wd}${p.hall}`
  return `${wd}${p.area ?? inferredArea ?? ''}${p.block}-${pad2(p.number)}${p.half ?? ''}`
}
