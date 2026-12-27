import { openBrowser, pageAt } from './harness.mjs'
import { controlledClock } from './clock.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const engine = process.env.ENGINE || 'chromium'
const browser = await openBrowser(engine)
const sizes = [
  [280, 602, 0, 0, 0],
  [320, 568, 0, 0, 0],
  [375, 667, 0, 0, 0],
  [390, 844, 0, 47, 34],
  [430, 932, 0, 59, 34],
  [568, 320, 0, 0, 0],
  [633, 298, 30, 0, 13],
  [667, 375, 0, 0, 0],
  [812, 375, 44, 0, 21],
  [844, 390, 47, 0, 21],
  [620, 735, 0, 0, 0],
  [768, 1024, 0, 24, 20],
  [1024, 768, 0, 24, 20],
  [1366, 768, 0, 0, 0],
  [1440, 900, 0, 0, 0],
  [2048, 886, 0, 0, 0],
]
const problems = []
try {
  const { page, base, issues } = await pageAt(
    browser,
    { reducedMotion: 'reduce', hasTouch: true },
    process.argv.includes('--live')
  )
  await page.addInitScript(controlledClock)
  await page.goto(base + 'play/')
  await page.waitForSelector('body[data-state="title"]', { state: 'attached' })
  const act = (key) =>
    page.evaluate((k) => document.querySelector('#menu [data-action="' + k + '"]').click(), key)
  async function check(label) {
    for (const [width, height, sides, top, bottom] of sizes) {
      await page.setViewportSize({ width, height })
      const errors = await page.evaluate(
        async ({ sides, top, bottom }) => {
          const root = document.documentElement.style
          for (const [k, v] of Object.entries({ l: sides, r: sides, t: top, b: bottom }))
            root.setProperty('--safe-' + k, v + 'px')
          await document.fonts.ready
          const menu = document.querySelector('#menu')
          const main = []
          if (menu.scrollWidth > menu.clientWidth + 1) main.push('menu overflow')
          if (menu.scrollHeight > menu.clientHeight + 1)
            main.push('menu scroll ' + (menu.scrollHeight - menu.clientHeight))
          const visible = menu.hidden
            ? '#hud,#pedals,#utility,#captions,#well'
            : '#menu button,#menu input,#menu a'
          for (const el of document.querySelectorAll(visible)) {
            const r = el.getBoundingClientRect()
            if (!r.width || !r.height) continue
            if (r.left < sides - 1 || r.right > innerWidth - sides + 1)
              main.push('horizontal ' + (el.id || el.dataset.action || el.localName))
            if (r.top < top - 1 || r.bottom > innerHeight - bottom + 1)
              main.push('vertical ' + (el.id || el.dataset.action || el.localName))
          }
          return main
        },
        { sides, top, bottom }
      )
      if (errors.length) problems.push({ width, height, label, errors })
    }
  }
  await check('title')
  await act('help')
  await check('instructions')
  await act('back')
  await act('options')
  await check('settings')
  await act('back')
  await act('start')
  await page.evaluate(() => {
    pump(0)
    pump(8)
  })
  await page.keyboard.press('r')
  await page.evaluate(() => {
    pump(0)
    pump(8)
  })
  await page.keyboard.press('Escape')
  await check('pause with undo')
  await act('title')
  await check('continue')
  await act('select')
  await check('sections')
  await act('room-0')
  await check('replace')
  await act('fresh-0')
  for (const room of [0, 1, 2, 3]) {
    const route = JSON.parse(readFileSync('tests/runs/clean-' + room + '.json')).route
    await page.evaluate(() => pump(0))
    if (room === 0 || room === 2) await check('court ' + room)
    await page.evaluate((m) => {
      playInputs(m, 'keys')
      pump(380)
    }, route)
    await check('cleared ' + room)
    if (room < 3) await act('next')
  }
  await act('title')
  await check('returning title')
  await act('select')
  await check('records')
  console.log('Responsive layout report', JSON.stringify(problems))
  assert.deepEqual(issues, [])
  assert.ok(
    problems.every(
      (p) =>
        ['instructions', 'settings'].includes(p.label) &&
        p.errors.every((e) => e.startsWith('menu scroll') || e.startsWith('vertical'))
    ),
    'navigation should fit without horizontal clipping'
  )
  console.log('PASS', engine, sizes.length, 'viewports including simulated safe areas and all four results')
} finally {
  await browser.close()
}
