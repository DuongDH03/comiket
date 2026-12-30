// Which ink a row of tables prints in (D30): one of six, by the letter family of
// its block (ア row, カ row, サ row ... or four Latin letters), so the colour
// changes every few blocks and helps you find a letter. It isn't the genre: the
// event data only knows genres per hall.

export type RowInk = 1 | 2 | 3 | 4 | 5 | 6 | 'booth' | null

const FAMILIES: [string, RowInk][] = [
  ['アイウエオ', 1],
  ['カキクケコ', 2],
  ['サシスセソ', 3],
  ['タチツテト', 4],
  ['ナニヌネノ', 5],
  ['ハヒフヘホ', 6],
  ['マミムメモ', 1],
  ['ヤユヨ', 2],
  ['ラリルレロワヲン', 3],
]
const SMALL: Record<string, string> = { ァ: 'ア', ィ: 'イ', ゥ: 'ウ', ェ: 'エ', ォ: 'オ', ッ: 'ツ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ', ヮ: 'ワ' }

/** The ink for a block letter; null when the letter isn't one we know. */
export function rowInk(block: string): RowInk {
  // NFD splits the voicing mark off (ガ -> カ + ゙), so the first character is the base letter.
  const ch = block.normalize('NFKC').normalize('NFD').charAt(0)
  if (/[A-Za-z]/.test(ch)) return ((Math.floor((ch.toUpperCase().charCodeAt(0) - 65) / 4) % 6) + 1) as RowInk
  const kata = /[ぁ-ゖ]/.test(ch) ? String.fromCharCode(ch.charCodeAt(0) + 0x60) : ch
  const base = SMALL[kata] ?? kata
  return FAMILIES.find(([letters]) => base && letters.includes(base))?.[1] ?? null
}
