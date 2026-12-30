import { describe, expect, it } from 'vitest'
import layoutJson from '@data/events/c109/c109.layout.json'
import { rowInk } from './rowInk'

describe('row inks (D30)', () => {
  it('gives a letter family one ink, in either kana', () => {
    expect([...'アイウエオあいうえお'].map(rowInk)).toEqual(Array(10).fill(1))
    expect([...'サシスセソさしすせそ'].map(rowInk)).toEqual(Array(10).fill(3))
  })
  it('folds voiced and small kana, and full-width Latin', () => {
    expect(rowInk('ガ')).toBe(rowInk('カ'))
    expect(rowInk('ぱ')).toBe(rowInk('は'))
    expect(rowInk('ッ')).toBe(rowInk('ツ'))
    expect(rowInk('Ａ')).toBe(rowInk('a'))
  })
  it('changes every four Latin letters', () => {
    expect([...'ADEHILMPQTUX'].map(rowInk)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6])
  })
  it('knows every block in the C109 layout, and nothing else', () => {
    for (const b of layoutJson.blocks) expect(rowInk(b.block), b.block).not.toBeNull()
    expect(rowInk('')).toBeNull()
    expect(rowInk('漢')).toBeNull()
  })
})
