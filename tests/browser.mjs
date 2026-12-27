import assert from 'node:assert/strict'
import fs from 'node:fs'
import { openBrowser, pageAt } from './harness.mjs'
import { controlledClock } from './clock.mjs'

fs.mkdirSync('work/qa', { recursive: true })
const name = process.env.ENGINE || 'chromium'
const remote = process.argv.includes('--live')
const browser = await openBrowser(name)
const run = (n, mode = 'clean') => JSON.parse(fs.readFileSync('tests/runs/' + mode + '-' + n + '.json'))
const state = (page) => page.locator('body').getAttribute('data-state')
const pump = (page, ticks) => page.evaluate((t) => window.pump(t), ticks)
const button = (page, action) => page.locator('#menu [data-action="' + action + '"]').first()
const shoot = (page, tag) =>
  page.screenshot({ path: 'work/qa/' + (remote ? 'live-' : '') + name + '-' + tag + '.png', timeout: 8000 })
const click = async (page, action) => button(page, action).evaluate((b) => b.click())
const start = async (page) => {
  await page.waitForSelector('body[data-state="title"]', { timeout: 12000, state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
}
async function campaign(source, w, h) {
  const { page, base, issues } = await pageAt(
    browser,
    { viewport: { width: w, height: h }, hasTouch: source === 'touch' },
    remote
  )
  await page.addInitScript(controlledClock)
  await page.goto(base + 'play/', { waitUntil: 'domcontentloaded' })
  await start(page)
  await pump(page, 0)
  const press = async (action) => {
    if (source === 'pad') {
      await page.evaluate(() => {
        plug([])
        pump(0)
        plug([0])
        pump(0)
        plug([])
        pump(0)
      })
    } else if (source === 'keys') await page.keyboard.press('Enter')
    else await click(page, action)
  }
  await press('start')
  await pump(page, 0)
  assert.equal(await state(page), 'running')
  for (const room of [0, 1, 2, 3]) {
    const moves = run(room, room === 2 ? 'panic' : 'clean')
    const steps = moves.route
    const len = await page.evaluate(() => gameLogs.ticks)
    for (let i = 0; i < steps.length; i += 8) {
      await page.evaluate(([acts, device]) => playInputs(acts, device), [steps.slice(i, i + 8), source])
      if (i === 0 && room === 1) await shoot(page, source + '-playing')
    }
    const elapsed = (await page.evaluate(() => gameLogs.ticks)) - len
    assert.equal(await state(page), 'reveal', source + ' room ' + room + ' [' + elapsed + ']')
    assert.equal(elapsed, moves.ticks)
    assert.equal(await page.locator('#percent').innerText(), '100%')
    await pump(page, 82)
    const skipTarget = await page.locator('#skip').evaluate((b) => {
      const r = b.getBoundingClientRect()
      return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#skip') === b
    })
    assert.equal(skipTarget, true, 'the closing shot must be skippable with a tap')
    if (room === 2) await shoot(page, source + '-drawing')
    await pump(page, 220)
    assert.equal(await state(page), room === 2 ? 'final' : 'clear')
    if (room === 2) await shoot(page, source + '-dance')
    if (room >= 2 && source === 'touch' && name === 'chromium') {
      const pending = page.waitForEvent('download', { timeout: 7500 })
      await button(page, 'print').evaluate((b) => b.click())
      const item = await pending
      const data = fs.readFileSync(await item.path())
      assert.equal(data.readUInt32BE(16), 1920)
      assert.equal(data.readUInt32BE(20), 1280)
      assert.equal(item.suggestedFilename(), 'one-last-scuff-dance-' + (room + 1) + '-1.png')
    }
    if (room === 3) {
      await press('replay')
      await pump(page, 0)
      assert.equal(await state(page), 'running')
      assert.equal(await page.locator('#area').textContent(), 'Second Shift')
      break
    }
    await press('next')
    await pump(page, 0)
  }
  const readings = await page.evaluate(() => ({
    ...gameLogs,
    save: JSON.parse(localStorage.getItem('one-last-scuff:v1')),
  }))
  assert.equal(readings.instances, 1)
  assert.equal(readings.advances, 3)
  assert.equal(readings.save.unlock, 3)
  assert.ok(readings.save.records.every((v) => v.count === 1))
  assert.ok(readings.save.records[0].clean)
  assert.ok(!readings.save.records[2].clean)
  assert.deepEqual(issues, [])
  console.log(
    'PASS',
    name,
    source,
    w,
    h,
    '4 rooms, full loss and repair, victory, replay,',
    readings.ticks,
    'actual Blood WASM ticks'
  )
  await page.close()
}
async function actualInput() {
  const { page, base, issues } = await pageAt(browser, {}, remote)
  await page.goto(base + 'play/')
  await start(page)
  await page.getByRole('button', { name: 'Clock in' }).click()
  await page.keyboard.down('a')
  await page.keyboard.down('d')
  await page.waitForFunction(() => parseInt(document.querySelector('#tally').textContent) >= 4)
  await page.keyboard.up('a')
  await page.keyboard.up('d')
  await page.keyboard.down('Space')
  await page.waitForFunction(() => document.querySelector('#score').classList.contains('hurt'))
  await page.keyboard.up('Space')
  await page.keyboard.press('Escape')
  const tally = await page.locator('#tally').textContent()
  assert.equal(await state(page), 'pause')
  // The pause title requests the slab font for the first time. Let it
  // finish before deliberately navigating away in the save/reload test.
  await page.evaluate(() => document.fonts.ready)
  await page.reload()
  await start(page)
  await page.getByText('Resume shift').click()
  assert.equal(await page.locator('#tally').textContent(), tally)
  await page.keyboard.press('r')
  assert.equal(await page.locator('#percent').textContent(), '0%')
  await page.keyboard.press('Escape')
  await page.getByText('Undo restart').click()
  assert.equal(await page.locator('#tally').textContent(), tally)
  await page.locator('#quick').click()
  const drive = page.locator('[data-input="3"]')
  const r = await drive.boundingBox()
  await page.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.5)
  await page.mouse.down()
  await page.waitForFunction(() => parseInt(document.querySelector('#tally').textContent) > 1)
  await page.mouse.move(r.x - 20, r.y + r.height * 0.5)
  assert.equal(await page.locator('[data-input="1"]').getAttribute('aria-pressed'), 'true')
  await page.mouse.up()
  assert.equal(await page.locator('[data-input="1"]').getAttribute('aria-pressed'), 'false')
  const c = await page.locator('#court').boundingBox()
  await page.mouse.move(c.x + c.width * 0.5, c.y + c.height * 0.5)
  await page.mouse.down({ button: 'left' })
  await page.mouse.down({ button: 'right' })
  assert.equal(await drive.getAttribute('aria-pressed'), 'true')
  await page.mouse.up({ button: 'right' })
  await page.mouse.up({ button: 'left' })
  await page.mouse.down({ button: 'middle' })
  assert.equal(await page.locator('[data-input="4"]').getAttribute('aria-pressed'), 'true')
  await page.mouse.up({ button: 'middle' })
  await page.locator('[data-action="pause"]').click()
  await page.getByText('Settings', { exact: true }).click()
  await button(page, 'mute').click()
  assert.equal(await button(page, 'mute').getAttribute('aria-pressed'), 'true')
  await button(page, 'still').click()
  await button(page, 'contrast').click()
  await page.locator('[data-channel="voice"]').focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('[data-channel="voice"]').inputValue(), '92')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  assert.equal(await state(page), 'running')
  await page.keyboard.press('m')
  assert.equal(await page.locator('#utility [data-action="mute"]').getAttribute('aria-label'), 'Mute (M)')
  assert.deepEqual(issues, [])
  console.log('PASS', name, 'keyboard, storage, retry undo, true mouse chords, drag and settings')
  await page.close()
}
async function touchTest() {
  const { page, base, issues } = await pageAt(
    browser,
    { isMobile: true, viewport: { width: 390, height: 844 }, hasTouch: true },
    remote
  )
  await page.goto(base + 'play/')
  await start(page)
  await page.getByRole('button', { name: 'Clock in' }).tap()
  const target = async (i) => {
    const rect = await page.locator('[data-input="' + i + '"]').boundingBox()
    return { x: Math.round(rect.x + rect.width / 2), y: Math.round(rect.y + rect.height / 2), id: i }
  }
  const session = await page.context().newCDPSession(page)
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const [left, right, heels] = await Promise.all([1, 2, 4].map(target))
  await touch('touchStart', [left])
  await touch('touchStart', [left, right])
  await page.waitForFunction(() => parseInt(document.querySelector('#tally').textContent) > 3)
  await touch('touchEnd', [])
  await touch('touchStart', [heels])
  await page.waitForFunction(() => document.querySelector('#score').classList.contains('hurt'))
  await touch('touchCancel', [])
  assert.equal(await page.locator('.held').count(), 0)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('[data-action="pause"]').tap()
  await page.getByRole('button', { name: 'Retry section' }).tap()
  assert.equal(await state(page), 'running')
  assert.equal(await page.locator('#percent').textContent(), '0%')
  assert.deepEqual(issues, [])
  console.log('PASS', name, 'platform-emulated dual touch, heel, cancel, rotate, retry')
  await page.close()
}
try {
  if (!process.argv.includes('--only-runs')) await actualInput()
  if (name === 'chromium' && !process.argv.includes('--only-runs')) await touchTest()
  if (!process.argv.includes('--only-input')) {
    for (const [source, w, h] of [
      ['keys', 1280, 720],
      ['touch', 390, 844],
      ['mouse', 1024, 768],
      ['pad', 844, 390],
    ]) {
      await campaign(source, w, h)
    }
  }
} finally {
  await browser.close()
}
