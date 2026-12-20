// Screenshots for the in-app guide (pages "Plan", "On the day", "Share").
// Real app, WebKit, iPhone 13, light mode, with the button each page talks about
// ringed in the accent colour. Output: PNGs in <outDir>; convert with
// tools/guide/to_webp.py into web/src/assets/guide/.
//
// Needs Playwright with WebKit (not a repo dependency):
//   npm i -D playwright && npx playwright install webkit   (in any scratch folder)
//   cd web && BASE_PATH=/comiket/ npm run build && npx vite preview --port 4173
//   node capture_guide_shots.mjs <outDir> [https://localhost:4173/comiket/]
import { webkit, devices } from 'playwright'
import fs from 'node:fs'

const OUT = process.argv[2] ?? 'guide-shots'
const BASE = process.argv[3] ?? 'https://localhost:4173/comiket/'
fs.mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await webkit.launch()
const ctx = await browser.newContext({
  ...devices['iPhone 13'],
  deviceScaleFactor: 2,
  colorScheme: 'light',
  ignoreHTTPSErrors: true,
  locale: 'ja-JP',
  timezoneId: 'Asia/Tokyo',
})
const page = await ctx.newPage()
const click = (sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel)
const tapText = (t) =>
  page.evaluate((t) => {
    const e = [...document.querySelectorAll('button')].find((b) => b.getBoundingClientRect().width > 0 && (b.textContent || '').trim().startsWith(t))
    e?.click()
    return !!e
  }, t)
/** Ring an element in the accent colour (baked into the screenshot). */
const ring = (sel) =>
  page.evaluate((s) => {
    for (const el of document.querySelectorAll('.guide-ring')) el.classList.remove('guide-ring')
    const el = typeof s === 'string' ? document.querySelector(s) : null
    if (!el) return false
    if (!document.getElementById('guide-ring-css')) {
      const st = document.createElement('style')
      st.id = 'guide-ring-css'
      st.textContent = '.guide-ring{outline:3px solid #c41c62 !important;outline-offset:3px !important;border-radius:12px;box-shadow:0 0 0 9px rgb(196 28 98 / .18) !important}'
      document.head.appendChild(st)
    }
    el.classList.add('guide-ring')
    return true
  }, sel)

await page.goto(BASE + '#list')
await sleep(1200)
await click('.gd-skip')
await sleep(300)
await tapText('Load researched candidates')
await sleep(900)
await tapText('Browse')
await sleep(400)
// pick a spread of circles across East halls
await page.evaluate(() => {
  const bs = [...document.querySelectorAll('button[aria-label^="Add "][aria-label$=" to My list"]')]
  bs.filter((_, i) => i % 5 === 0).slice(0, 9).forEach((b) => b.click())
})
await sleep(400)

// 1. Browse: the star
await ring('.lv-row .lv-star')
await page.screenshot({ path: `${OUT}/list-browse.png`, clip: { x: 0, y: 84, width: 390, height: 300 } })

// 2. My list in Route order
await tapText('My list')
await sleep(300)
await tapText('Route')
await sleep(500)
await ring('.lv-order-seg')
await page.screenshot({ path: `${OUT}/list-route.png`, clip: { x: 0, y: 84, width: 390, height: 330 } })
await ring(null)

// 3. Map: next stop card with "Got it"
await page.evaluate(() => (location.hash = '#map'))
await sleep(1200)
await click('.toast .btn')
await click('.mv-next')
await sleep(1500)
await ring('.mv-peek .btn-primary')
await page.screenshot({ path: `${OUT}/map-got.png`, clip: { x: 0, y: 230, width: 390, height: 434 } })
await ring(null)

// 4. Share: mark, then the Friends sheet with the message and Copy
await click('.mv-peek button[aria-label^="Close"]')
await page.evaluate(() => {
  const el = document.querySelector('.mv-svg')
  const r = el.getBoundingClientRect()
  const ev = (type) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 9, pointerType: 'touch', isPrimary: true })
  el.dispatchEvent(ev('pointerdown'))
  return new Promise((res) => setTimeout(() => { el.dispatchEvent(ev('pointerup')); res(null) }, 800))
})
await sleep(700)
await ring('.mv-press-share')
await page.screenshot({ path: `${OUT}/share-mark.png`, clip: { x: 0, y: 260, width: 390, height: 404 } })
await click('.mv-press-share')
await sleep(900)
await page.fill('.fr-name input', 'Duong')
await page.evaluate(() => document.activeElement?.blur())
await sleep(300)
await ring('.fr-share-row .btn-primary')
await page.screenshot({ path: `${OUT}/share-copy.png`, clip: { x: 0, y: 60, width: 390, height: 380 } })

await browser.close()
console.log('wrote', fs.readdirSync(OUT).join(', '))
