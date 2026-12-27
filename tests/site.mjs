import assert from 'node:assert/strict'
import fs from 'node:fs'
import { openBrowser, pageAt } from './harness.mjs'
const name = process.env.ENGINE || 'chromium'
const remote = process.argv.includes('--live')
const browser = await openBrowser(name)
fs.mkdirSync('work/qa', { recursive: true })
const dims = [
  [1440, 880],
  [280, 605],
  [320, 568],
  [375, 667],
  [390, 844],
  [580, 865],
  [640, 360],
  [844, 390],
  [768, 1024],
  [980, 650],
  [1366, 768],
  [1920, 1080],
]
const wait = { timeout: 18000 }
async function verifyVideo(page, selector) {
  const player = page.locator(selector)
  const started = performance.now()
  await page.waitForFunction((sel) => document.querySelector(sel).readyState >= 1, selector, wait)
  const metadata = performance.now() - started
  await page.waitForFunction(
    (sel) => {
      const v = document.querySelector(sel)
      if (v.error) throw Error(v.error.message || 'Video error ' + v.error.code)
      return v.currentTime > 0.36 && v.videoWidth && v.textTracks[0]?.cues?.length > 0
    },
    selector,
    wait
  )
  const data = await player.evaluate((v) => ({
    width: v.videoWidth,
    height: v.videoHeight,
    duration: v.duration,
    length: v.textTracks[0].cues.length,
    transcript: Array.from(v.textTracks[0].cues)
      .map((c) => c.text)
      .join(' '),
    muted: v.muted,
    audio: v.webkitAudioDecodedByteCount ?? v.mozHasAudio ?? v.audioTracks?.length,
  }))
  assert.equal(data.width, 1280)
  assert.equal(data.height, 720)
  assert.equal(Math.round(data.duration), 64)
  assert.equal(data.length, 19)
  assert.ok(data.transcript.startsWith('[Brass riff]'))
  assert.ok(data.transcript.includes('whole evening'))
  assert.equal(data.muted, false)
  if (data.audio !== undefined) assert.ok(data.audio)
  const seek = performance.now()
  await player.evaluate((v) => {
    v.currentTime = 31.7
  })
  await page.waitForFunction(
    (sel) => {
      const v = document.querySelector(sel)
      return v.currentTime > 32 && !v.seeking && v.textTracks[0].activeCues?.[0]?.text.includes('evening')
    },
    selector,
    wait
  )
  const afterSeek = performance.now()
  await player.evaluate((v) => {
    v.currentTime = 1
  })
  await page.waitForFunction(
    (sel) => {
      const v = document.querySelector(sel)
      return v.currentTime < 3.52 && !v.seeking && v.textTracks[0].activeCues?.[0]?.text.includes('shiny')
    },
    selector,
    wait
  )
  console.log(
    name,
    selector,
    'metadata',
    Math.round(metadata),
    'ms, playing in',
    Math.round(seek - started),
    'ms, forward seek and 300 ms playback',
    Math.round(afterSeek - seek),
    'ms, backward seek',
    Math.round(performance.now() - afterSeek),
    'ms'
  )
  await player.evaluate((v) => {
    v.currentTime = 62.75
  })
  await page.waitForFunction((sel) => document.querySelector(sel).ended, selector, wait)
}
async function checkSite() {
  const { page, base, issues } = await pageAt(browser, { reducedMotion: 'reduce' }, remote)
  await page.goto(base)
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('.play').count(), 2)
  assert.equal(
    await page.locator('.source').getAttribute('href'),
    'https://github.com/nearbycoder/one-last-scuff'
  )
  for (const [width, height] of dims) {
    await page.setViewportSize({ width, height })
    const data = await page.evaluate(() => {
      const rect = document.querySelector('.hero .play').getBoundingClientRect()
      return {
        bottom: rect.bottom,
        over: document.documentElement.scrollWidth - innerWidth,
        clipped: [...document.querySelectorAll('button,a,dd,dt')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width && (r.x < -1 || r.right > innerWidth + 1)
          })
          .map((b) => b.innerText),
      }
    })
    assert.deepEqual(data.clipped, [], width + ' navigation')
    assert.equal(data.over, 0)
    assert.ok(data.bottom <= height + 1, width + 'x' + height + ' play link visible')
  }
  await page.setViewportSize({ width: 1440, height: 880 })
  await page.locator('#jukebox').click()
  await page.waitForFunction(
    () => document.querySelector('#jukebox').getAttribute('aria-pressed') === 'true',
    undefined,
    wait
  )
  await page.locator('#june').click()
  await page.getByText('That’s why they don’t give me the keys to the bus.', { exact: false }).waitFor(wait)
  assert.equal(await page.locator('#jukebox').getAttribute('aria-pressed'), 'false')
  for (const device of ['mouse', 'touch', 'pad', 'keys']) {
    await page.locator('[data-device="' + device + '"]').click()
    assert.equal(await page.locator('#devices [aria-pressed="true"]').getAttribute('data-device'), device)
    assert.equal(await page.locator('#bindings dd').count(), 4)
  }
  await page.locator('#enlarge').click()
  const images = new Set()
  for (let j = 0; j < 5; j++) {
    const info = await page.locator('#full').evaluate(async (im) => {
      await im.decode()
      return [im.src, im.naturalWidth]
    })
    images.add(info[0])
    assert.equal(info[1], 1920)
    await page.keyboard.press('ArrowRight')
  }
  assert.equal(images.size, 5)
  await page.locator('#lightbox [data-step="-1"]').click()
  await page.keyboard.press('Escape')
  await page.locator('#booth-button').focus()
  await page.keyboard.press('Enter')
  await page.locator('#booth-window[open]').waitFor(wait)
  const poses = new Set()
  const prints = []
  for (let j = 0; j < 4; j++) {
    const strip = page.locator('#strip')
    assert.equal(await strip.getAttribute('data-pose'), String(j))
    const print = await strip.screenshot()
    assert.ok(
      prints.every((other) => !other.equals(print)),
      'a retake must produce a different image'
    )
    prints.push(print)
    poses.add(await page.locator('.output small').innerText())
    await page.locator('#retake').click()
  }
  assert.equal(poses.size, 4)
  await page.locator('#booth-window [data-close]').click()
  await page.locator('.hero .watch').click()
  assert.equal(await page.locator('.downloads a[download]').count(), 3)
  assert.ok(await page.locator('.downloads a[href="media/one-last-scuff.mp4"]').isVisible())
  await verifyVideo(page, '#trailer')
  await page.locator('summary').click()
  assert.ok(await page.locator('.transcript').isVisible())
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await page.locator('.hero .play').click()
  await page.waitForSelector('body[data-state="title"]', { ...wait, state: 'attached' })
  assert.equal(page.url(), base + 'play/')
  const coffee = page.getByRole('link', { name: 'Buy me a coffee' })
  assert.equal(await coffee.getAttribute('href'), 'https://buymeacoffee.com/nearbycoder')
  assert.equal(await coffee.getAttribute('target'), '_blank')
  await page.getByRole('link', { name: 'Game site' }).click()
  await page.waitForURL(base)
  assert.deepEqual(issues, [])
  await page.close()
  console.log(
    'PASS',
    name,
    'hero and buttons at',
    dims.length,
    'sizes, 5 stills, record, speech, controls, photo booth, trailer cues & seeking, play link'
  )
}
async function phone() {
  const { page, base, issues } = await pageAt(
    browser,
    { hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' },
    remote
  )
  await page.goto(base)
  assert.equal(await page.locator('[data-device=touch]').getAttribute('aria-pressed'), 'true')
  await page.locator('#booth-button').tap()
  await page.locator('#retake').tap()
  await page.locator('#booth-window [data-close]').tap()
  await page.locator('.album [data-step="1"]').tap()
  await page.locator('#enlarge').tap()
  await page.locator('#lightbox [data-close]').tap()
  await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('.hero .watch').tap()
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0.1, undefined, wait)
  assert.ok(await page.locator('summary').isVisible())
  await page.locator('#theater [data-close]').tap()
  assert.ok(await page.locator('#trailer').evaluate((v) => v.paused))
  await page.locator('.hero .play').tap()
  await page.getByRole('button', { name: 'Clock in' }).tap()
  assert.ok(await page.locator('#court').isVisible())
  assert.deepEqual(issues, [])
  await page.close()
  console.log('PASS', name, 'touch navigation, landscape trailer and game launch')
}
async function otherOrigin() {
  const { page, base, issues } = await pageAt(browser, {}, remote)
  const url = 'https://prom-screen.invalid/'
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `
    <video crossorigin="anonymous" controls playsinline preload="none" src="${base}media/one-last-scuff-web.mp4">
    <track kind="captions" srclang="en" default src="${base}media/one-last-scuff.vtt">
    </video><button id="watch" onclick="document.querySelector('video').play()">Play</button>
    <audio crossorigin="anonymous" preload="none" src="${base}assets/sound/june/brakes.mp3"></audio>
    <button id="listen" onclick="document.querySelector('audio').play()">Listen to June</button>`,
    })
  )
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.locator('video').evaluate((v) => (v.textTracks[0].mode = 'showing'))
  await page.locator('#watch').click()
  await verifyVideo(page, 'video')
  await page.locator('#listen').click()
  await page.waitForFunction(
    () => {
      const line = document.querySelector('audio')
      if (line.error) throw Error('Could not play the voice sample')
      return line.ended
    },
    undefined,
    wait
  )
  const duration = await page.locator('audio').evaluate((line) => line.duration)
  assert.ok(duration > 2 && duration < 2.6)
  assert.deepEqual(issues, [])
  await page.close()
  console.log('PASS', name, 'external-origin MP4 and WebVTT playback and seek, full June voice sample')
}
try {
  await checkSite()
  await phone()
  await otherOrigin()
} finally {
  await browser.close()
}
