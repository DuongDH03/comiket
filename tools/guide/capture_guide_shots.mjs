// Screenshots for the in-app guide (pages "Plan", "On the day", "3D map", "Share", "Friends").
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

// 2b. My list: Select, three rows ticked, Got it
await click('.lv-select')
await sleep(300)
await page.evaluate(() => [...document.querySelectorAll('.lv-row .lv-main')].slice(0, 3).forEach((b) => b.click()))
await sleep(300)
await page.addStyleTag({ content: '.listview .toast{display:none!important}' }) // the one-time stars tip
await ring('.lv-actionbar .btn-primary')
await page.screenshot({ path: `${OUT}/list-select.png`, clip: { x: 0, y: 130, width: 390, height: 534 } })
await ring(null)
await click('.lv-select')
await sleep(300)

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

// 5. Friends: the people button, Paste, then the pin
const closeSheet = async () => {
  await page.keyboard.press('Escape')
  await sleep(700)
}
await ring(null)
await closeSheet()
await sleep(6000) // let the toast go
await ring('.mv-stack [aria-label^="Friends"]')
await page.screenshot({ path: `${OUT}/friends-button.png`, clip: { x: 0, y: 130, width: 390, height: 440 } })
await ring(null)
await click('.mv-stack [aria-label^="Friends"]')
await sleep(900)
await page.evaluate(() => document.querySelector('.fr-add')?.scrollIntoView({ block: 'center' }))
await sleep(300)
await ring('.fr-add .btn')
{
  const b = await page.locator('.fr-add').boundingBox()
  await page.screenshot({ path: `${OUT}/friends-paste.png`, clip: { x: 0, y: Math.max(0, Math.min(664 - 330, b.y - 190)), width: 390, height: 330 } })
}
await ring(null)
await page.fill('.fr-paste', `Yuu @ 東2 ソ-14 (East 2, 1F) ${await page.evaluate(() => new Date(Date.now() - 4 * 60e3).toTimeString().slice(0, 5))}`)
await sleep(200)
await click('.fr-add .btn')
await sleep(1800)
await ring(null)
await page.screenshot({ path: `${OUT}/friends-pin.png`, clip: { x: 0, y: 110, width: 390, height: 360 } })

// 6. The 3D map: the whole venue, then in among the rows (fresh phone, no list)
const ctx2 = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2, colorScheme: 'light', ignoreHTTPSErrors: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' })
const p2 = await ctx2.newPage()
await p2.goto(BASE + '#map')
await p2.waitForTimeout(1800)
await p2.evaluate(() => document.querySelector('.gd-skip')?.click())
await p2.waitForTimeout(400)
const p2tap = (t) => p2.evaluate((t) => [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().startsWith(t))?.click(), t)
await p2tap('Load researched candidates')
await p2.waitForTimeout(1000)
await p2.evaluate(() => (location.hash = '#map'))
await p2.waitForTimeout(900)
await p2.evaluate(() => document.querySelector('.toast .btn')?.click())
await p2.click('.mv-tilt')
await p2.waitForTimeout(8500) // the tilt, and its one-time tip
await p2.evaluate(() => {
  const el = document.querySelector('.mv-tilt')
  el.style.cssText = 'outline:3px solid #c41c62;outline-offset:1px;border-radius:10px'
})
await p2.screenshot({ path: `${OUT}/map-3d.png`, clip: { x: 0, y: 60, width: 390, height: 440 } })
await p2.evaluate(() => (document.querySelector('.mv-tilt').style.cssText = ''))
// Pinning a place flies there; the pin is removed again before the shot.
await p2.click('.mv-stack [aria-label^="Friends"]')
await p2.waitForTimeout(800)
await p2.fill('.fr-paste', 'Yuu at 東2 ソ-14')
await p2.click('.fr-add .btn')
await p2.waitForTimeout(1800)
await p2.click('.mv-stack [aria-label^="Friends"]')
await p2.waitForTimeout(800)
await p2.evaluate(() => document.querySelector('.fr-del')?.click())
await p2.keyboard.press('Escape')
await p2.waitForTimeout(800)
await p2.waitForTimeout(1200)
await p2.screenshot({ path: `${OUT}/map-rows.png`, clip: { x: 0, y: 130, width: 390, height: 340 } })

await browser.close()
console.log('wrote', fs.readdirSync(OUT).join(', '))
