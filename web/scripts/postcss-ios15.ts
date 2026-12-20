// PostCSS plugin: build-time fallbacks for the iOS/Safari 15.0 floor (D18).
//
// Safari < 16.2 has no color-mix() and Safari < 15.4 has no dvh/svh/lvh. A
// declaration that also contains var() is NOT dropped at parse time there; it
// becomes "invalid at computed-value time" and falls back to `unset` (a
// transparent background, say). So a plain fallback declaration written before
// it does not help. Instead, after each rule that uses one of them, this plugin
// adds a guarded copy that only old engines apply:
//
//   .tabbar { background: color-mix(in srgb, var(--surface) 94%, transparent) }
//   @supports not (color: color-mix(in srgb, red 50%, blue)) {
//     .tabbar { background: #fffbf4f0 }
//     @media (prefers-color-scheme: dark) { .tabbar { background: #1f1b17f0 } }
//   }
//
// color-mix() is resolved statically for light and dark from the :root tokens
// in `tokens` (index.css), plus custom properties the same rule sets (and
// compound refinements of it, e.g. `.avatar.av-1 { --av: ... }`). Anything it
// can't resolve fails the build with the file and line, so a new color-mix()
// either works on iOS 15 or gets noticed. dvh/svh/lvh with var() get a copy
// with `vh`. dvh without var() is dropped at parse time by old engines, so
// write a plain fallback declaration before it; scripts/compat-audit.mjs
// checks both.
//
// Modern engines skip the @supports blocks, so they render exactly as before.

import { readFileSync } from 'node:fs'
import { resolve as resolvePath } from 'node:path'
import postcss, { type AtRule, type Container, type Declaration, type Node, type PluginCreator, type Root, type Rule } from 'postcss'

export const NO_COLOR_MIX = 'not (color: color-mix(in srgb, red 50%, blue))'
export const NO_DVH = 'not (height: 1dvh)'
const DARK = '(prefers-color-scheme: dark)'

type Theme = 'light' | 'dark'
type Env = Map<string, string>
type Ctx = Theme | 'skip'

const HAS_COLOR_MIX = /color-mix\(/i
const VIEWPORT_UNIT = /(\d)[dsl]v(h|w|i|b|min|max)\b/g
const HAS_VIEWPORT_UNIT = /\d[dsl]v(h|w|i|b|min|max)\b/

export interface Ios15Options {
  /** CSS files whose `:root` custom properties are the global tokens, in cascade order. */
  tokens: string[]
}

/** Theme a node applies to: inside `@media (prefers-color-scheme: dark)` → dark. */
function contextOf(node: Node): Ctx {
  let theme: Theme = 'light'
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
    if (p.type !== 'atrule') continue
    const at = p as AtRule
    if (at.name === 'supports' || isKeyframes(at)) return 'skip'
    if (at.name === 'media' && /prefers-color-scheme:\s*dark/.test(at.params)) theme = 'dark'
  }
  return theme
}

function isKeyframes(n: Node | undefined): boolean {
  return n?.type === 'atrule' && /(^|-)keyframes$/.test((n as AtRule).name)
}

/** Final cascaded :root tokens for each theme (later declarations win, as in the browser). */
function rootTokens(roots: Root[]): Record<Theme, Env> {
  const light: Env = new Map()
  const dark: Env = new Map()
  for (const root of roots)
    root.walkDecls(/^--/, (d) => {
      const rule = d.parent
      if (rule?.type !== 'rule' || (rule as Rule).selector.trim() !== ':root') return
      const ctx = contextOf(rule)
      if (ctx === 'skip') return
      if (ctx === 'light') light.set(d.prop, d.value)
      dark.set(d.prop, d.value)
    })
  return { light, dark }
}

interface Scoped {
  selector: string
  ctx: Theme
  vars: Env
}

/** Custom properties set by non-:root rules in this file (per-element tokens). */
function scopedTokens(root: Root): Scoped[] {
  const out: Scoped[] = []
  root.walkRules((rule) => {
    const ctx = contextOf(rule)
    if (ctx === 'skip' || rule.selector.trim() === ':root') return
    const vars: Env = new Map()
    rule.each((n) => {
      if (n.type === 'decl' && n.prop.startsWith('--')) vars.set(n.prop, n.value)
    })
    if (vars.size) out.push({ selector: rule.selector.trim(), ctx, vars })
  })
  return out
}

// ---- value parsing -------------------------------------------------------

/** Index of the `)` matching the `(` at `open`. */
function closeParen(s: string, open: number): number {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++
    else if (s[i] === ')' && --depth === 0) return i
  }
  throw new Error(`unbalanced parentheses in "${s}"`)
}

/** Split on `sep` at paren depth 0. */
function splitTop(s: string, sep: RegExp): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of s) {
    if (ch === '(') depth++
    else if (ch === ')') depth--
    if (depth === 0 && sep.test(ch)) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out.map((x) => x.trim()).filter((x) => x !== '')
}

/** Substitute var() from `env`, recording every name looked up in `used`. */
function substitute(value: string, env: Env, used: Set<string>, depth = 0): string {
  if (depth > 32) throw new Error('var() reference cycle')
  let out = ''
  let i = 0
  for (;;) {
    const j = value.indexOf('var(', i)
    if (j < 0) return out + value.slice(i)
    out += value.slice(i, j)
    const end = closeParen(value, j + 3)
    const [name = '', ...rest] = splitTop(value.slice(j + 4, end), /,/)
    used.add(name)
    const v = env.get(name) ?? (rest.length ? rest.join(', ') : undefined)
    if (v === undefined) throw new Error(`${name} is not defined in the tokens`)
    out += substitute(v, env, used, depth + 1)
    i = end + 1
  }
}

interface Rgba {
  r: number
  g: number
  b: number
  a: number
}
const NAMED: Record<string, Rgba> = {
  transparent: { r: 0, g: 0, b: 0, a: 0 },
  black: { r: 0, g: 0, b: 0, a: 1 },
  white: { r: 255, g: 255, b: 255, a: 1 },
  red: { r: 255, g: 0, b: 0, a: 1 },
  blue: { r: 0, g: 0, b: 255, a: 1 },
}

function parseColor(s: string): Rgba | 'currentcolor' {
  const c = s.trim().toLowerCase()
  if (c === 'currentcolor') return c
  const named = NAMED[c]
  if (named) return named
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(c)?.[1]
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((h) => h + h).join('') : hex
    const n = (k: number) => parseInt(full.slice(k, k + 2), 16)
    return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? n(6) / 255 : 1 }
  }
  const fn = /^rgba?\((.*)\)$/.exec(c)?.[1]
  if (fn) {
    const parts = fn.split(/[\s,/]+/).filter(Boolean)
    const num = (p: string | undefined, scale: number) =>
      p === undefined ? 1 : p.endsWith('%') ? (parseFloat(p) / 100) * scale : parseFloat(p)
    if (parts.length === 3 || parts.length === 4)
      return { r: num(parts[0], 255), g: num(parts[1], 255), b: num(parts[2], 255), a: num(parts[3], 1) }
  }
  throw new Error(`can't parse colour "${s}"`)
}

function formatColor({ r, g, b, a }: Rgba): string {
  const h = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, '0')
  return a >= 0.9995 ? `#${h(r)}${h(g)}${h(b)}` : `rgba(${[r, g, b].map((n) => Math.round(n)).join(', ')}, ${+a.toFixed(3)})`
}

/** color-mix(in srgb, A [p], B [q]) per CSS Color 5 (premultiplied alpha). */
function mix(args: string): string {
  const [space, ...colors] = splitTop(args, /,/)
  if (space?.replace(/\s+/g, ' ') !== 'in srgb' || colors.length !== 2)
    throw new Error(`only color-mix(in srgb, A, B) is supported, got "color-mix(${args})"`)
  const parsed = colors.map((arg) => {
    const parts = splitTop(arg, /\s/)
    const pct = parts.find((p) => /^[\d.]+%$/.test(p))
    const color = parts.filter((p) => p !== pct).join(' ')
    return { color: parseColor(color), pct: pct === undefined ? undefined : parseFloat(pct) }
  })
  const [x, y] = parsed as [(typeof parsed)[0], (typeof parsed)[0]]
  let p = x.pct ?? (y.pct === undefined ? 50 : 100 - y.pct)
  let q = y.pct ?? 100 - p
  const sum = p + q
  if (sum <= 0) throw new Error(`color-mix percentages sum to 0 in "${args}"`)
  const alphaScale = Math.min(1, sum / 100)
  p /= sum
  q /= sum
  const pick = (c: Rgba | 'currentcolor', w: number): Rgba => {
    if (c !== 'currentcolor') return c
    if (w === 0) return NAMED.transparent!
    throw new Error('currentColor can only be mixed at 0% (its value is per element)')
  }
  const c1 = pick(x.color, p)
  const c2 = pick(y.color, q)
  const a = c1.a * p + c2.a * q
  const ch = (k: 'r' | 'g' | 'b') => (a === 0 ? 0 : (c1[k] * c1.a * p + c2[k] * c2.a * q) / a)
  return formatColor({ r: ch('r'), g: ch('g'), b: ch('b'), a: a * alphaScale })
}

/** Evaluate every color-mix() in a var()-free value, innermost first. */
function evalColorMix(value: string): string {
  for (;;) {
    const j = value.toLowerCase().lastIndexOf('color-mix(')
    if (j < 0) return value
    const end = closeParen(value, j + 9)
    value = value.slice(0, j) + mix(value.slice(j + 10, end)) + value.slice(end + 1)
  }
}

/** Statically resolve a value (vars + color-mix) in an environment. Exported for tests. */
export function resolveValue(value: string, env: Env, used = new Set<string>()): string {
  return evalColorMix(substitute(value, env, used))
}

// ---- the plugin ----------------------------------------------------------

interface Fallback {
  selector: string
  theme: Theme
  decl: Declaration
  value: string
}

const ios15Fallbacks: PluginCreator<Ios15Options> = (opts) => {
  const tokenFiles = (opts?.tokens ?? []).map((f) => resolvePath(f))
  return {
    postcssPlugin: 'ios15-fallbacks',
    Once(root) {
      if (!root.toString().match(/color-mix\(|\d[dsl]v(h|w|i|b|min|max)\b/i)) return
      const file = root.source?.input.file ? resolvePath(root.source.input.file) : ''
      // re-read each time so edits to the token file are picked up in dev
      const tokenRoots = tokenFiles.map((f) => (f === file ? root : postcss.parse(readFileSync(f, 'utf8'), { from: f })))
      const global = rootTokens(tokenRoots)
      const scoped = scopedTokens(root)

      const work: Array<{ rule: Rule; ctx: Theme; colorMix: Declaration[]; viewport: Declaration[] }> = []
      const keyframes = new Set<AtRule>()
      root.walkRules((rule) => {
        if (isKeyframes(rule.parent)) {
          if (HAS_COLOR_MIX.test(rule.toString())) keyframes.add(rule.parent as AtRule)
          return
        }
        const ctx = contextOf(rule)
        const colorMix: Declaration[] = []
        const viewport: Declaration[] = []
        rule.each((n) => {
          if (n.type !== 'decl') return
          if (HAS_COLOR_MIX.test(n.value)) colorMix.push(n)
          else if (HAS_VIEWPORT_UNIT.test(n.value) && n.value.includes('var(')) viewport.push(n)
        })
        if (!colorMix.length && !viewport.length) return
        if (ctx === 'skip') return // already inside an @supports: author-guarded
        work.push({ rule, ctx, colorMix, viewport })
      })

      // @keyframes: a resolved copy per theme; a later @keyframes of the same name wins
      for (const at of keyframes) {
        const ctx = contextOf(at)
        if (ctx === 'skip') continue
        const copy = (theme: Theme) => {
          const c = at.clone()
          c.walkDecls((d) => {
            if (!HAS_COLOR_MIX.test(d.value)) return
            try {
              d.value = resolveValue(d.value, new Map(global[theme]))
            } catch (e) {
              throw d.error(`ios15-fallbacks: ${(e as Error).message}`)
            }
          })
          return c
        }
        const block = postcss.atRule({ name: 'supports', params: NO_COLOR_MIX })
        if (ctx === 'dark') block.append(copy('dark'))
        else block.append(copy('light'), postcss.atRule({ name: 'media', params: DARK, nodes: [copy('dark')] }))
        at.after(block)
      }

      for (const { rule, ctx, colorMix, viewport } of work) {
        const selector = rule.selector.trim()
        const themes: Theme[] = ctx === 'dark' ? ['dark'] : ['light', 'dark']
        const own = (theme: Theme, sel: string) => scoped.filter((s) => s.selector === sel && (s.ctx === 'light' || s.ctx === theme))
        const envFor = (theme: Theme, extra: Scoped[]) => {
          const env = new Map(global[theme])
          for (const s of extra) for (const [k, v] of s.vars) env.set(k, v)
          return env
        }
        const fallbacks: Fallback[] = []
        for (const decl of colorMix) {
          for (const theme of themes) {
            const used = new Set<string>()
            let value: string
            try {
              value = resolveValue(decl.value, envFor(theme, own(theme, selector)), used)
            } catch (e) {
              throw decl.error(`ios15-fallbacks: ${(e as Error).message}`)
            }
            fallbacks.push({ selector, theme, decl, value })
            // per-element tokens: a refinement (`.avatar.av-1`) gets its own copy
            for (const s of scoped) {
              if (s.selector === selector || ![...s.vars.keys()].some((k) => used.has(k))) continue
              if (s.ctx === 'dark' && theme === 'light') continue
              const refines = !selector.includes(',') && s.selector.startsWith(selector) && /^[.:[#]/.test(s.selector.slice(selector.length))
              if (!refines)
                throw decl.error(
                  `ios15-fallbacks: ${[...s.vars.keys()].join(', ')} is also set by "${s.selector}", so this color-mix() can't be resolved statically`,
                )
              const value2 = resolveValue(decl.value, envFor(theme, [...own(theme, selector), ...own(theme, s.selector)]))
              fallbacks.push({ selector: s.selector, theme, decl, value: value2 })
            }
          }
        }

        const blocks: AtRule[] = []
        if (fallbacks.length) blocks.push(colorMixBlock(fallbacks, ctx))
        if (viewport.length) {
          const r = postcss.rule({ selector })
          for (const d of viewport) r.append(postcss.decl({ prop: d.prop, value: d.value.replace(VIEWPORT_UNIT, '$1v$2'), important: d.important }))
          blocks.push(postcss.atRule({ name: 'supports', params: NO_DVH, nodes: [r] }))
        }
        rule.after(blocks)
      }
    },
  }
}
ios15Fallbacks.postcss = true
export default ios15Fallbacks

/** `@supports not (color-mix) { light rules; @media dark { dark rules that differ } }` */
function colorMixBlock(fallbacks: Fallback[], ctx: Theme): AtRule {
  const block = postcss.atRule({ name: 'supports', params: NO_COLOR_MIX })
  const dark = postcss.atRule({ name: 'media', params: DARK })
  const ruleIn = (parent: Container, selector: string): Rule => {
    const found = parent.nodes?.find((n): n is Rule => n.type === 'rule' && n.selector === selector)
    if (found) return found
    const r = postcss.rule({ selector })
    parent.append(r)
    return r
  }
  const add = (parent: Container, f: Fallback) =>
    ruleIn(parent, f.selector).append(postcss.decl({ prop: f.decl.prop, value: f.value, important: f.decl.important }))
  // themes: when the rule itself is dark-only, its fallback needs no media query
  const first: Theme = ctx === 'dark' ? 'dark' : 'light'
  for (const f of fallbacks) if (f.theme === first) add(block, f)
  if (ctx === 'light')
    for (const f of fallbacks) {
      if (f.theme !== 'dark') continue
      const same = fallbacks.find((g) => g.theme === 'light' && g.decl === f.decl && g.selector === f.selector)
      if (same?.value !== f.value) add(dark, f)
    }
  if (dark.nodes?.length) block.append(dark)
  return block
}
