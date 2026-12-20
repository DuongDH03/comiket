#!/usr/bin/env node
// Browser-support audit of the BUILT app against the iOS/Safari 15.0 floor (D18).
// Runs after every `npm run build`; also `npm run audit:compat [dist]`.
//
// JS (dist/**/*.js, our code and every dependency, incl. the service worker):
//   - syntax Safari 15.0 can't parse (a parse error kills the whole chunk):
//     class static blocks, regex lookbehind / v flag / modifiers, `using`
//   - built-ins newer than 15.0 (crude text scan; each known use is listed with
//     why it's fine: polyfilled in src/polyfills.ts or feature-tested)
// CSS (dist/**/*.css):
//   - every color-mix() and var()+dvh declaration has its generated
//     `@supports not (...)` fallback (scripts/postcss-ios15.ts)
//   - dvh/svh/lvh without var() has a plain fallback declaration before it
//   - other CSS newer than 15.0 (selectors, at-rules, properties, values)
//
// Errors fail the script (and the build). Warnings are things that degrade
// gracefully on iOS 15 (a press state or focus ring is missing) and are listed
// so they stay a conscious choice.

import fs from 'node:fs'
import path from 'node:path'
import * as acorn from 'acorn'
import postcss from 'postcss'

const FLOOR = 'iOS/Safari 15.0'
const dist = path.resolve(process.argv[2] ?? 'dist')
const errors = []
const warnings = []
const notes = []
const err = (where, msg) => errors.push(`${where}: ${msg}`)
const warn = (where, msg) => warnings.push(`${where}: ${msg}`)

function* files(dir, ext) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) yield* files(p, ext)
    else if (e.name.endsWith(ext)) yield p
  }
}
if (!fs.existsSync(dist)) {
  console.error(`compat-audit: ${dist} not found; run the build first`)
  process.exit(2)
}

// ---- JS ------------------------------------------------------------------

/** Built-ins newer than Safari 15.0. `ok` = why a match is fine (must match the file's text). */
const JS_APIS = [
  { re: /\.at\(/, what: 'Array/String.prototype.at', since: '15.4', ok: { re: /defineProperty\([\w$.]+,\s*[`'"]at[`'"]/, why: 'polyfilled in src/polyfills.ts' } },
  { re: /\.findLast(Index)?\(/, what: 'Array.prototype.findLast', since: '15.4' },
  { re: /Object\.hasOwn\(/, what: 'Object.hasOwn', since: '15.4' },
  { re: /\bstructuredClone\(/, what: 'structuredClone', since: '15.4' },
  { re: /\.(toSorted|toReversed|toSpliced)\(/, what: 'change-array-by-copy', since: '16' },
  { re: /\b(Object|Map)\.groupBy\(/, what: 'Object/Map.groupBy', since: '17.4' },
  { re: /Promise\.withResolvers/, what: 'Promise.withResolvers', since: '17.4' },
  { re: /Promise\.try\(/, what: 'Promise.try', since: '18.2' },
  { re: /Array\.fromAsync/, what: 'Array.fromAsync', since: '16.4' },
  { re: /\.(isWellFormed|toWellFormed)\(/, what: 'String well-formed methods', since: '16.4' },
  { re: /\.(symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(/, what: 'Set methods', since: '17' },
  { re: /crypto\.randomUUID/, what: 'crypto.randomUUID', since: '15.4' },
  { re: /navigator\.locks/, what: 'Web Locks', since: '15.4' },
  { re: /AbortSignal\.(timeout|any)\(/, what: 'AbortSignal.timeout/any', since: '16 / 17.4' },
  { re: /\bBroadcastChannel\b/, what: 'BroadcastChannel', since: '15.4' },
  { re: /\.showModal\(|HTMLDialogElement/, what: '<dialog>', since: '15.4' },
  { re: /\.(showPopover|togglePopover|hidePopover)\(/, what: 'popover', since: '17' },
  { re: /\.checkVisibility\(/, what: 'checkVisibility', since: '17.4' },
  { re: /\brequestIdleCallback\b/, what: 'requestIdleCallback', since: 'never', ok: { re: /typeof requestIdleCallback|"requestIdleCallback"in|`requestIdleCallback`in/, why: 'feature-tested' } },
  {
    re: /URL\.canParse/,
    what: 'URL.canParse',
    since: '17',
    ok: { re: /typeof URL\.canParse\s*==/, why: 'feature-tested (zod)' },
  },
  {
    re: /Error\.captureStackTrace/,
    what: 'Error.captureStackTrace (V8 only)',
    since: 'never',
    ok: { re: /[`'"]captureStackTrace[`'"]\s*in\s*Error/, why: 'feature-tested (zod)' },
  },
  { re: /\bIterator\.from\(|\bIterator\.prototype\b/, what: 'iterator helpers', since: '18.4' },
  { re: /\bRegExp\.escape\(/, what: 'RegExp.escape', since: '18.2' },
]

function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return
  visit(node)
  for (const k in node) {
    if (k === 'loc' || k === 'start' || k === 'end') continue
    const v = node[k]
    if (Array.isArray(v)) for (const c of v) walk(c, visit)
    else if (v && typeof v === 'object' && typeof v.type === 'string') walk(v, visit)
  }
}

function regexProblems(pattern, flags) {
  const out = []
  if (/\(\?<[=!]/.test(pattern)) out.push('regex lookbehind (Safari 16.4)')
  if (flags.includes('v')) out.push('regex v flag (Safari 17)')
  if (/\(\?[ims]*-?[ims]+:/.test(pattern)) out.push('regex modifiers (not in Safari 15)')
  return out
}

for (const file of files(dist, '.js')) {
  const rel = path.relative(dist, file).replaceAll('\\', '/')
  const text = fs.readFileSync(file, 'utf8')
  let ast
  for (const sourceType of ['module', 'script']) {
    try {
      ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType, locations: true, allowHashBang: true })
      break
    } catch (e) {
      if (sourceType === 'script') err(rel, `does not parse: ${e.message}`)
    }
  }
  if (ast)
    walk(ast, (n) => {
      const at = `${rel}:${n.loc.start.line}:${n.loc.start.column}`
      if (n.type === 'StaticBlock') err(at, 'class static block (Safari 16.4); lower it via build.target')
      if (n.type === 'VariableDeclaration' && /using/.test(n.kind)) err(at, '`using` declaration (not in Safari 15)')
      if (n.type === 'Literal' && n.regex) for (const p of regexProblems(n.regex.pattern, n.regex.flags)) err(at, p)
      if ((n.type === 'NewExpression' || n.type === 'CallExpression') && n.callee.name === 'RegExp') {
        const [src, flags] = n.arguments
        if (src?.type === 'Literal' && typeof src.value === 'string')
          for (const p of regexProblems(src.value, flags?.type === 'Literal' ? String(flags.value) : ''))
            err(at, `${p} in new RegExp() (throws when run)`)
      }
    })
  for (const api of JS_APIS) {
    const g = new RegExp(api.re.source, 'g')
    const n = text.match(g)?.length ?? 0
    if (!n) continue
    if (api.ok && api.ok.re.test(text)) notes.push(`${rel}: ${api.what} ×${n} (Safari ${api.since}): ${api.ok.why}`)
    else err(rel, `${api.what} ×${n} (Safari ${api.since}); polyfill it in src/polyfills.ts or avoid it`)
  }
}

// ---- CSS -----------------------------------------------------------------

const NO_COLOR_MIX = /^not\s*\(\s*color:\s*color-mix\(/
const NO_DVH = /^not\s*\(\s*height:\s*1dvh\s*\)$/
const VIEWPORT_UNIT = /\d[dsl]v(h|w|i|b|min|max)\b/

/** Selectors Safari 15.0 doesn't know: the whole rule is dropped. */
const SELECTORS = [
  [/:has\(/, ':has()', '15.4'],
  [/:focus-visible/, ':focus-visible', '15.4'],
  [/::backdrop/, '::backdrop', '15.4'],
  [/:modal\b/, ':modal', '15.4'],
  [/:popover-open/, ':popover-open', '17'],
  [/:user-(in)?valid/, ':user-valid/:user-invalid', '16.5'],
  [/(^|[\s,(])&/, 'CSS nesting (&)', '16.5'],
]
/** Values Safari 15.0 can't parse. */
const VALUES = [
  [/\b(oklch|oklab)\(/, 'oklch()/oklab()', '15.4'],
  [/\blight-dark\(/, 'light-dark()', '17.5'],
  [/\b(sin|cos|tan|asin|acos|atan|atan2|pow|sqrt|hypot|log|exp|abs|sign|round|mod|rem)\(/, 'math functions', '15.4+'],
  [/\d(cqw|cqh|cqi|cqb|cqmin|cqmax)\b/, 'container query units', '16'],
  [/\d(lh|rlh)\b/, 'lh units', '16.4'],
  [/\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(\s*from\s/, 'relative colours', '16.4'],
  [/\bcolor-mix\(/, 'color-mix()', '16.2'],
  [VIEWPORT_UNIT, 'dvh/svh/lvh units', '15.4'],
]
/** Properties: [prop regex, what, since, needs -webkit- twin?, error?] */
const PROPS = [
  [/^(appearance)$/, 'appearance', '15.4', true],
  [/^backdrop-filter$/, 'backdrop-filter', '18', true],
  [/^(mask|mask-image|mask-size|mask-position|mask-repeat)$/, 'mask', '15.4', true],
  [/^user-select$/, 'user-select', 'never unprefixed', true],
  [/^text-size-adjust$/, 'text-size-adjust', 'never unprefixed', true],
  [/^container(-type|-name)?$/, 'container queries', '16', false, true],
  [/^(anchor-name|position-anchor|position-area|inset-area)$/, 'anchor positioning', '26', false, true],
  [/^text-wrap(-mode|-style)?$/, 'text-wrap', '17.4'],
  [/^overscroll-behavior/, 'overscroll-behavior', '16'],
  [/^accent-color$/, 'accent-color', '15.4'],
  [/^contain$/, 'contain', '15.4'],
  [/^content-visibility$/, 'content-visibility', '18'],
  [/^scrollbar-(gutter|width|color)$/, 'scrollbar styling', 'never'],
  [/^(animation|scroll|view)-timeline/, 'scroll-driven animations', '26'],
  [/^view-transition-name$/, 'view transitions', '18'],
  [/^(field-sizing|interpolate-size)$/, 'field-sizing/interpolate-size', 'never'],
]

function supportsGuard(node) {
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent)
    if (p.type === 'atrule' && p.name === 'supports') return p.params
  return null
}
const keyOf = (rule, prop) => {
  const kf = rule.parent?.type === 'atrule' && /keyframes$/.test(rule.parent.name) ? `@${rule.parent.params} ` : ''
  return `${kf}${rule.selector}|${prop}`
}

for (const file of files(dist, '.css')) {
  const rel = path.relative(dist, file).replaceAll('\\', '/')
  const root = postcss.parse(fs.readFileSync(file, 'utf8'), { from: file })
  // fallbacks that exist (generated by scripts/postcss-ios15.ts)
  const haveColorMix = new Set()
  const haveDvh = new Set()
  root.walkDecls((d) => {
    const g = supportsGuard(d)
    if (!g || d.parent?.type !== 'rule') return
    if (NO_COLOR_MIX.test(g)) haveColorMix.add(keyOf(d.parent, d.prop))
    if (NO_DVH.test(g)) haveDvh.add(keyOf(d.parent, d.prop))
  })
  const line = (n) => `${rel}:${n.source?.start?.line ?? '?'}:${n.source?.start?.column ?? '?'}`

  root.walkAtRules((a) => {
    const at = `${line(a)} @${a.name}`
    if (['container', 'layer', 'property', 'starting-style', 'scope', 'counter-style', 'position-try'].includes(a.name))
      err(at, `@${a.name} is not in ${FLOOR}`)
    if (a.name === 'font-palette-values') warn(at, '@font-palette-values (Safari 15.4)')
    if (a.name === 'media' && /\(\s*[a-z-]+\s*[<>]=?|[<>]=?\s*[a-z-]+\s*\)/.test(a.params))
      err(at, `media query range syntax "${a.params}" (Safari 16.4); use min-/max-`)
  })

  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return
    const parts = rule.selectors
    for (const [re, what, since] of SELECTORS) {
      const bad = parts.filter((s) => re.test(s))
      if (!bad.length) continue
      if (bad.length < parts.length)
        err(line(rule), `${what} (Safari ${since}) in a selector list drops the whole rule, including "${parts.find((s) => !re.test(s))}"; split the rule`)
      else warn(line(rule), `${what} (Safari ${since}): "${rule.selector}" is ignored`)
    }
  })

  root.walkDecls((d) => {
    const guard = supportsGuard(d)
    if (guard?.startsWith('not')) return // fallback blocks
    const rule = d.parent
    const at = `${line(d)} ${d.prop}`
    const hasVar = d.value.includes('var(')
    if (/color-mix\(/i.test(d.value)) {
      if (rule?.type === 'rule' && !haveColorMix.has(keyOf(rule, d.prop)))
        err(at, 'color-mix() (Safari 16.2) without its @supports fallback; is scripts/postcss-ios15.ts in the build?')
    } else if (VIEWPORT_UNIT.test(d.value)) {
      if (hasVar) {
        if (rule?.type === 'rule' && !haveDvh.has(keyOf(rule, d.prop)))
          err(at, 'dvh with var() (Safari 15.4) without its @supports fallback')
      } else {
        const prev = []
        rule?.each((n) => {
          if (n === d) return false
          if (n.type === 'decl' && n.prop === d.prop && !VIEWPORT_UNIT.test(n.value)) prev.push(n)
        })
        if (!prev.length) err(at, `dvh (Safari 15.4) needs a fallback "${d.prop}" declared before it in the same rule`)
      }
    } else
      for (const [re, what, since] of VALUES)
        if (re.test(d.value)) err(at, `${what} (Safari ${since}) in "${d.value}"`)

    for (const [re, what, since, prefixed, isError] of PROPS) {
      if (!re.test(d.prop)) continue
      if (prefixed) {
        let twin = false
        rule?.each((n) => {
          if (n.type === 'decl' && n.prop === `-webkit-${d.prop}`) twin = true
        })
        if (!twin) err(at, `${what} needs -webkit-${d.prop} on ${FLOOR} (unprefixed: ${since})`)
      } else if (isError) err(at, `${what} (Safari ${since})`)
      else if (!(d.prop === 'overflow' && d.value === 'clip')) warn(at, `${what} (Safari ${since}) is ignored`)
    }
    if (/^overflow(-x|-y)?$/.test(d.prop) && /\bclip\b/.test(d.value)) err(at, 'overflow: clip (Safari 16); use hidden')
  })
}

// ---- report --------------------------------------------------------------

const dedupe = (xs) => [...new Set(xs)]
console.log(`compat-audit: ${path.relative(process.cwd(), dist) || '.'} against ${FLOOR}`)
for (const n of dedupe(notes)) console.log(`  ok    ${n}`)
for (const w of dedupe(warnings)) console.log(`  warn  ${w}`)
for (const e of dedupe(errors)) console.log(`  ERROR ${e}`)
console.log(`compat-audit: ${dedupe(errors).length} error(s), ${dedupe(warnings).length} warning(s) (warnings degrade gracefully)`)
process.exit(errors.length ? 1 : 0)
