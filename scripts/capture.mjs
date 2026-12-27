// Rebuild stills or collect actual gameplay frames for the offline trailer.
// Invoke from the repository root. No changes to the production page.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { openBrowser, pageAt } from '../tests/harness.mjs'
import { controlledClock } from '../tests/clock.mjs'
import { rooms, stills, frames, shot, width, height } from '../trailer/edit.mjs'

const reel = process.argv.includes('--reel')
const dir = 'work/reel'
const media = 'site/media'
const viewport = { width, height }
const save = (room, tick) => path.join(dir, room + '-' + tick + '.jpg')
fs.mkdirSync(dir, { recursive: true })
fs.mkdirSync(media, { recursive: true })
const runs = rooms.map((name) => JSON.parse(fs.readFileSync('tests/runs/' + name + '.json')))
const browser = await openBrowser()
try {
  const { page, base, issues } = await pageAt(browser, { viewport })
  await page.addInitScript(controlledClock)
  await page.goto(base + 'play/')
  await page.waitForSelector('body[data-state="title"]', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => pump(0))
  // The film has an independent narration track. Keep play hints visible
  // and turn off in-game speech captions using the regular settings menu.
  const press = (key) =>
    page.evaluate((k) => document.querySelector('#menu [data-action="' + k + '"]').click(), key)
  if (reel) {
    await press('options')
    await press('captions')
    await press('back')
  }
  await page.keyboard.press('Enter')
  const client = await page.context().newCDPSession(page)
  const capture = async (quality) => {
    const { data } = await client.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality,
      fromSurface: true,
    })
    return Buffer.from(data, 'base64')
  }
  const needed = Array.from(shotList())
  for (let room = 0; room < 4; room++) {
    const run = runs[room]
    const wanted = needed.filter((v) => v.room === room)
    const timeline = [...new Set([...wanted.map((v) => v.tick), run.ticks + 340])].sort((a, b) => a - b)
    await page.evaluate((run) => {
      let tick = 0,
        move = 0,
        left = 0,
        prior = 0,
        mask = 0
      const send = (flag, i, on) =>
        window.dispatchEvent(
          new KeyboardEvent(on ? 'keydown' : 'keyup', {
            code: ['KeyA', 'KeyD', 'Space'][i],
            key: ['a', 'd', ' '][i],
            bubbles: true,
            cancelable: true,
          })
        )
      function change(next) {
        ;[1, 2, 4].forEach((flag, i) => {
          if ((next & flag) !== (prior & flag)) send(flag, i, next & flag)
        })
        prior = next
      }
      pump(0)
      window.advanceTo = (end) => {
        while (tick < end) {
          if (!left) {
            ;[mask, left] = run.route[move++] || [0, 10000]
            change(mask)
          }
          const n = Math.min(end - tick, left)
          pump(n)
          tick += n
          left -= n
        }
        for (const a of document.getAnimations()) a.finish()
        return { state: document.body.dataset.state, steps: gameLogs.ticks }
      }
    }, run)
    await page.evaluate(() => document.fonts.ready)
    let idx = 0
    for (const tick of timeline) {
      const result = await page.evaluate((t) => advanceTo(t), tick)
      const requests = wanted.filter((v) => v.tick === tick)
      if (!requests.length) continue
      const frame = await capture(reel ? 97 : 94)
      for (const target of requests) fs.writeFileSync(target.file, frame)
      if (++idx % 100 === 0 || !reel)
        console.log(rooms[room], tick, result.state, idx, '/', timeline.length - 1)
    }
    const result = await page.evaluate(() => ({
      ticks: gameLogs.ticks,
      state: document.body.dataset.state,
    }))
    assert.equal(
      result.ticks,
      runs.slice(0, room + 1).reduce((sum, r) => sum + r.ticks, 0)
    )
    assert.equal(result.state, room === 2 ? 'final' : 'clear')
    if (room < 3) await page.keyboard.press('Enter')
  }
  assert.deepEqual(issues, [])
  console.log(
    'Captured',
    needed.length,
    'frames directly from the browser.',
    await page.evaluate(() => gameLogs)
  )
} finally {
  await browser.close()
}
function* shotList() {
  if (reel) {
    const all = new Set()
    for (let f = 0; f < frames; f++) {
      const { room, tick } = shot(f)
      if (room === null) continue
      const file = save(room, tick)
      if (all.has(file)) continue
      all.add(file)
      if (process.argv.includes('--resume') && fs.existsSync(file)) continue
      yield { room, tick, file }
    }
  } else
    for (const [room, tick, name] of stills) yield { room, tick, file: path.join(media, name + '.jpg') }
}
