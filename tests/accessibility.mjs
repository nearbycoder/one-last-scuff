import { openBrowser, pageAt } from './harness.mjs'
import assert from 'node:assert/strict'

const browser = await openBrowser()
const failures = []
const remote = process.argv.includes('--live')

async function inspect(width, height) {
  const { page, base, issues } = await pageAt(
    browser,
    { reducedMotion: 'reduce', viewport: { width, height }, hasTouch: width < 500 },
    remote
  )
  const axe = () => page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const check = async (name) => {
    const results = await page.evaluate(async () => {
      await document.fonts.ready
      const report = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        resultTypes: ['violations'],
      })
      return report.violations.map((v) => [v.id, v.nodes.map((n) => [n.target[0], n.failureSummary])])
    })
    console.log(width, name, results.length ? JSON.stringify(results) : 'PASS')
    if (results.length) failures.push([width, name])
  }
  await page.goto(base + 'credits/')
  await axe()
  await check('credits')
  await page.goto(base)
  await axe()
  await check('website')
  await page.locator('#enlarge').click()
  await check('gallery')
  await page.keyboard.press('Escape')
  await page.locator('#booth-button').click()
  await check('photo booth')
  await page.keyboard.press('Escape')
  await page.locator('.hero .watch').click()
  await check('trailer')
  await page.locator('#theater summary').click()
  await check('transcript')
  await page.keyboard.press('Escape')
  await page.locator('.hero .play').click()
  await page.locator('[data-main]').waitFor()
  await axe()
  await check('title')
  await page.locator('[data-action="help"]').click()
  await check('instructions')
  await page.keyboard.press('Enter')
  await page.locator('#menu [data-action="options"]').click()
  await check('settings')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.down('a')
  await page.keyboard.down('d')
  await page.waitForFunction(() => parseInt(document.getElementById('tally').textContent) >= 2)
  await page.keyboard.up('a')
  await page.keyboard.up('d')
  await check('game')
  await page.keyboard.press('Escape')
  await check('pause')
  await page.locator('[data-action="title"]').click()
  await page.locator('[data-action="select"]').click()
  await check('sections')
  await page.locator('[data-action="room-0"]').click()
  await check('save replacement')
  assert.deepEqual(issues, [])
  await page.close()
}
try {
  for (const [width, height] of [
    [1440, 880],
    [375, 667],
    [812, 375],
  ])
    await inspect(width, height)
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
