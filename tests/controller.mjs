import { openBrowser, pageAt } from './harness.mjs'
import { controlledClock } from './clock.mjs'
import assert from 'node:assert/strict'

const name = process.env.ENGINE || 'chromium'
const remote = process.argv.includes('--live')
const browser = await openBrowser(name)
try {
  const { page, base, issues } = await pageAt(browser, {}, remote)
  await page.addInitScript(controlledClock)
  await page.goto(base + 'play/')
  await page.waitForSelector('body[data-state="title"]', { state: 'attached', timeout: 15000 })
  await page.evaluate(() => {
    plug([])
    pump(0)
  })
  const press = (...keys) =>
    page.evaluate((keys) => {
      for (const key of keys) {
        plug([key])
        pump(0)
        plug([])
        pump(0)
      }
    }, keys)
  const mode = async (want) => assert.equal(await page.locator('body').getAttribute('data-state'), want)
  const selected = async (want) =>
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), want)
  const A = 0,
    B = 1,
    X = 2,
    start = 9,
    up = 12,
    down = 13,
    left = 14
  await press(down, A)
  await mode('help')
  assert.equal(await page.locator('[data-action=device-pad]').getAttribute('aria-pressed'), 'true')
  await press(B, down, down, A)
  await mode('options')
  await press(up, A, up, A)
  await selected('still')
  assert.equal(await page.locator('[data-action=still]').getAttribute('aria-pressed'), 'true')
  await press(up, up, left)
  assert.equal(await page.locator('[data-channel=effects]').inputValue(), '76')
  await press(B, start)
  await mode('running')
  await page.evaluate(() => {
    plug([6, 7])
    pump(93)
    plug([0])
    pump(52)
    plug([])
    pump(0)
  })
  const amount = await page.locator('#tally').textContent()
  assert.ok(parseInt(amount) > 0)
  assert.equal(await page.locator('#score').getAttribute('class'), 'hurt')
  await press(start)
  await mode('pause')
  await press(B, X)
  await mode('running')
  assert.equal(await page.locator('#percent').textContent(), '0%')
  await press(start, down, down)
  await selected('undo')
  await press(A)
  await mode('running')
  assert.equal(await page.locator('#tally').textContent(), amount)
  await page.evaluate(() => {
    plug([4])
    pump(4)
    plug(null)
    dispatchEvent(new Event('gamepaddisconnected'))
  })
  await mode('pause')
  assert.equal(await page.locator('.held').count(), 0)
  await page.evaluate(() => {
    plug([])
    pump(0)
  })
  await press(up)
  await selected('title')
  await press(A, down, down, down, A)
  await mode('select')
  assert.equal(await page.locator('.select-level:disabled').count(), 3)
  await press(A)
  await mode('replace')
  await press(B)
  await mode('select')
  await press(A, A)
  await mode('running')
  assert.equal(await page.locator('#percent').textContent(), '0%')
  assert.deepEqual(issues, [])
  console.log(
    'PASS',
    name,
    'simulated standard controller only, menus, mixing, triggers, pause, heel, retry, undo, disconnect and section selection'
  )
} finally {
  await browser.close()
}
