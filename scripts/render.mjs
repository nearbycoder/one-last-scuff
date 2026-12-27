import { openBrowser, pageAt } from '../tests/harness.mjs'
import { createGraphics } from '../trailer/graphics.mjs'
import { frames, fps, shot } from '../trailer/edit.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'

const encode = process.argv.includes('--encode')
const folder = 'work/reel'
fs.mkdirSync(folder, { recursive: true })
const browser = await openBrowser()
try {
  const { page, base } = await pageAt(browser)
  await page.route(base + 'reel/*', (route) => {
    const f = route.request().url().split('/').at(-1)
    if (!/^\d-\d+\.jpg$/.test(f)) return route.abort()
    return route.fulfill({ path: folder + '/' + f })
  })
  await page.route(base + 'stage', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<link rel="stylesheet" href="./assets/base.css">' })
  )
  await page.goto(base + 'stage')
  await page.evaluate(createGraphics)
  const snap = async (...args) =>
    Buffer.from((await page.evaluate((args) => frame(...args), args)).split(',')[1], 'base64')
  for (const [name, out, w, h] of [
    ['cover', 'cover', 1920, 1080],
    ['cover', 'share', 1200, 630],
    ['poster', 'poster', 1600, 900],
  ]) {
    fs.writeFileSync('site/media/' + out + '.jpg', await snap({ name }, w, h))
  }
  if (process.argv.includes('--plates')) {
    for (const n of [
      0, 75, 195, 318, 416, 520, 722, 831, 900, 959, 1027, 1066, 1296, 1548, 1640, 1776, 1848,
    ]) {
      fs.writeFileSync(folder + '/sample-' + n + '.jpg', await snap(shot(n), 768, 432))
    }
  }
  if (encode) {
    const ff = spawn(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-framerate',
        String(fps),
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-i',
        'work/mix.wav',
        '-vf',
        'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-threads',
        '5',
        '-crf',
        '19',
        '-maxrate',
        '7200k',
        '-bufsize',
        '14400k',
        '-g',
        '60',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-colorspace',
        'bt709',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-map_metadata',
        '-1',
        '-metadata',
        'title=One Last Scuff | Gameplay trailer',
        '-movflags',
        '+faststart',
        'site/media/one-last-scuff.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] }
    )
    const done = once(ff, 'exit')
    for (let f = 0; f < frames; f++) {
      const cut = shot(f)
      const raw = ['wide', 'chairs'].includes(cut.name)
      const bytes = raw
        ? fs.readFileSync(folder + '/' + cut.room + '-' + cut.tick + '.jpg')
        : await snap(cut)
      if (!ff.stdin.write(bytes)) await once(ff.stdin, 'drain')
      if (f % 120 === 0) console.log(f / 30, 's', cut.name)
    }
    ff.stdin.end()
    const [code] = await done
    if (code !== 0) throw Error('Encoder failed')
  }
} finally {
  await browser.close()
}
