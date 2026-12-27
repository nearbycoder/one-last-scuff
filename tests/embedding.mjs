import assert from 'node:assert/strict'
import { openBrowser, pageAt } from './harness.mjs'

const engine = process.env.ENGINE || 'chromium'
const browser = await openBrowser(engine)
const remote = process.argv.includes('--live')
const host = 'https://gym-host.invalid/'
try {
  const { page, base, issues } = await pageAt(
    browser,
    { viewport: { width: 920, height: 590 }, reducedMotion: 'reduce' },
    remote
  )
  await page.route(host, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html>
    <style>body{margin:0}iframe{display:block;border:0;width:100%;height:calc(100dvh - 40px)}</style>
    <button id="outside">Host</button>
    <iframe title="Game" allow="gamepad; autoplay; fullscreen" src="${base}play/"></iframe>`,
    })
  )
  await page.addInitScript(() => {
    if (window !== window.parent) {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage blocked', 'SecurityError')
        },
      })
      const Context = window.AudioContext
      window.AudioContext = class extends Context {
        constructor(...args) {
          super(...args)
          window.testAudio = this
        }
      }
    }
  })
  await page.goto(host)
  const game = page.frameLocator('iframe')
  const title = game.getByRole('button', { name: 'Clock in' })
  await title.waitFor({ timeout: 15000 })
  assert.equal(await game.locator('body').getAttribute('data-still'), 'true')
  assert.equal(await title.evaluate(() => Boolean(window.testAudio)), false)
  await title.click()
  await page.keyboard.down('a')
  await page.keyboard.down('d')
  const frame = page.frames().find((f) => f.url().includes('one-last-scuff/play/'))
  await frame.waitForFunction(() => parseInt(document.querySelector('#tally').textContent) > 3)
  await frame.waitForFunction(() => window.testAudio?.state === 'running')
  await page.locator('#outside').click()
  await page.keyboard.up('a')
  await page.keyboard.up('d')
  const check = async (state) =>
    frame.waitForFunction((want) => document.body.dataset.state === want, state)
  await check('pause')
  await frame.waitForFunction(() => window.testAudio?.state === 'suspended')
  assert.ok(await game.getByText('Saving in this tab only.').isVisible())
  const value = await game.locator('#tally').textContent()
  await game.getByText('Clock out').click()
  await game.getByText('Resume shift').click()
  await check('running')
  await frame.waitForFunction(() => window.testAudio?.state === 'running')
  assert.equal(await game.locator('#tally').textContent(), value)
  await page.setViewportSize({ width: 320, height: 600 })
  await frame.waitForFunction(
    () => document.getElementById('court').height > document.getElementById('court').width
  )
  assert.equal(await game.locator('.held').count(), 0)
  await game.getByRole('button', { name: /pause and settings/i }).click()
  await check('pause')
  await game.getByText('Resume', { exact: true }).click()
  await check('running')
  await page.keyboard.press('Escape')
  await check('pause')
  assert.deepEqual(issues, [])
  assert.equal(page.url(), host)
  console.log(
    'PASS',
    engine,
    'cross-origin iframe, denied storage, audio behind gesture, focus, auto-pause, reduced motion, resize and in-session save'
  )
} finally {
  await browser.close()
}
