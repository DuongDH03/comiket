import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import ios15Fallbacks, { resolveValue } from './postcss-ios15.ts'

const TOKENS = `
:root { --accent: #c41c62; --surface: #fffbf4; --hall: var(--surface); --av-0: #c41c62; --av-1: #3a52cc;
  --soft: color-mix(in srgb, var(--accent) 11%, transparent); }
@media (prefers-color-scheme: dark) { :root { --accent: #ff5c9e; --surface: #1f1b17; } }
`
function run(css: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'ios15-'))
  const tokens = join(dir, 'tokens.css')
  writeFileSync(tokens, TOKENS)
  return postcss([ios15Fallbacks({ tokens: [tokens] })])
    .process(css, { from: join(dir, 'a.css') })
    .css.replace(/;?\s*\}/g, ' }')
    .replace(/\{\s*/g, '{ ')
    .replace(/\}\s*/g, '} ')
    .replace(/\s+/g, ' ')
    .trim()
}

describe('resolveValue', () => {
  const env = new Map([
    ['--a', '#ff0000'],
    ['--b', 'var(--a)'],
  ])
  it('mixes with transparent as alpha (premultiplied)', () => {
    expect(resolveValue('color-mix(in srgb, var(--b) 10%, transparent)', env)).toBe('rgba(255, 0, 0, 0.1)')
  })
  it('mixes two opaque colours', () => {
    expect(resolveValue('color-mix(in srgb, #000 25%, #fff)', env)).toBe('#bfbfbf')
    expect(resolveValue('color-mix(in srgb, red, blue)', env)).toBe('#800080')
  })
  it('keeps the rest of the value and nests', () => {
    expect(resolveValue('0 0 0 3px color-mix(in srgb, color-mix(in srgb, red 50%, blue) 50%, transparent)', env)).toBe(
      '0 0 0 3px rgba(128, 0, 128, 0.5)',
    )
  })
  it('allows currentColor only at 0%', () => {
    expect(resolveValue('color-mix(in srgb, currentColor 0%, transparent)', env)).toBe('rgba(0, 0, 0, 0)')
    expect(() => resolveValue('color-mix(in srgb, currentColor 20%, transparent)', env)).toThrow(/currentColor/)
  })
  it('fails on unknown tokens', () => {
    expect(() => resolveValue('color-mix(in srgb, var(--nope) 20%, transparent)', env)).toThrow(/--nope/)
  })
})

describe('ios15Fallbacks', () => {
  it('adds a light + dark fallback after the rule', () => {
    const out = run('.x { background: color-mix(in srgb, var(--accent) 10%, var(--hall)); }')
    expect(out).toContain('@supports not (color: color-mix(in srgb, red 50%, blue))')
    expect(out).toMatch(/\.x \{ background: color-mix[^}]*\} @supports[^{]*\{ \.x \{ background: #f9e5e5 \} @media \(prefers-color-scheme: dark\) \{ \.x \{ background: #352225 \} \} \}/)
  })
  it('only emits dark inside a dark media rule, and skips identical dark values', () => {
    expect(run('@media (prefers-color-scheme: dark) { .x { color: color-mix(in srgb, var(--accent) 50%, black) } }')).not.toMatch(
      /@media[^@]*@supports[^@]*@media/,
    )
    expect(run('.x { color: color-mix(in srgb, #000 50%, #fff) }')).not.toContain('prefers-color-scheme')
  })
  it('resolves per-element tokens on refinements of the same selector', () => {
    const out = run('.av { --av: var(--av-0); background: color-mix(in srgb, var(--av) 50%, black) } .av.av-1 { --av: var(--av-1) }')
    expect(out).toContain('.av { background: #620e31 }')
    expect(out).toContain('.av.av-1 { background: #1d2966 }')
  })
  it('refuses tokens set on unrelated elements', () => {
    expect(() => run('.a .b { color: color-mix(in srgb, var(--ring) 50%, white) } .c { --ring: red }')).toThrow(/--ring/)
  })
  it('copies @keyframes with resolved colours', () => {
    const out = run('@keyframes f { 0% { background: color-mix(in srgb, var(--accent) 50%, transparent) } }')
    expect(out).toMatch(/@supports[^{]*\{ @keyframes f \{ 0% \{ background: rgba\(196, 28, 98, 0.5\) \} \}/)
  })
  it('gives dvh with var() a vh copy, and leaves plain dvh alone', () => {
    const out = run('.s { max-height: min(88dvh, calc(var(--vv-h, 100dvh) - 12px)) } .r { height: 100dvh }')
    expect(out).toContain('@supports not (height: 1dvh) { .s { max-height: min(88vh, calc(var(--vv-h, 100vh) - 12px)) } }')
    expect(out).not.toContain('.r { height: 100vh')
  })
})
