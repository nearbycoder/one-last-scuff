// Media verification and a byte-for-byte comparison of the public build.
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { live } from './harness.mjs'
import { lines } from '../site/play/lines.js'
import { shots } from './stills.mjs'

const files = readdirSync('site', { withFileTypes: true, recursive: true })
  .filter((f) => f.isFile())
  .map((d) => d.parentPath.replaceAll('\\', '/').slice(4).replace(/^\//, '') + '/' + d.name)
  .map((p) => p.replace(/^\//, ''))
  .sort()
const local = (file) => readFileSync('site/' + file)
const video = 'media/one-last-scuff.mp4'
const stream = 'media/one-last-scuff-web.mp4'
const caption = 'media/one-last-scuff.vtt'
const preview = 'assets/sound/june/brakes.mp3'
const movie = local(stream)
assert.ok(movie.length < 13000000, 'small web trailer')
assert.equal(Object.keys(lines).length, 31)
assert.equal(files.filter((f) => f.startsWith('assets/sound/gym/')).length, 13)
for (const key of Object.keys(lines)) assert.ok(files.includes('assets/sound/june/' + key + '.mp3'))
assert.equal(lines.brakes.text, 'Well, I polished away the brakes.')
let soundtrack
for (const [file, width, height] of [
  [video, 1920, 1080],
  [stream, 1280, 720],
]) {
  const bytes = local(file)
  assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'), 'fast start')
  const info = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', 'site/' + file])
  )
  const [v, a] = info.streams
  assert.deepEqual(
    [v.width, v.height, v.codec_name, v.pix_fmt, v.nb_frames],
    [width, height, 'h264', 'yuv420p', '1920']
  )
  assert.deepEqual([a.codec_name, a.channels, a.sample_rate, Number(a.duration)], ['aac', 2, '48000', 64])
  const encoded = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', 'site/' + file, '-map', '0:a:0', '-c', 'copy', '-f', 'adts', '-'],
    { maxBuffer: 4e6 }
  )
  if (soundtrack) assert.ok(soundtrack.equals(encoded), 'AAC must be identical in the web copy')
  soundtrack = encoded
}
const keyframes = execFileSync('ffprobe', [
  '-v',
  'error',
  '-select_streams',
  'v:0',
  '-skip_frame',
  'nokey',
  '-show_frames',
  '-show_entries',
  'frame=pts_time',
  '-of',
  'json',
  'site/' + stream,
])
const pts = JSON.parse(keyframes).frames.map((k) => Number(k.pts_time))
assert.equal(pts[0], 0)
pts.push(64)
assert.ok(
  pts.slice(1).every((v, i) => v - pts[i] < 1.34),
  'short gaps between seek points'
)
const scan = execFileSync(
  'ffmpeg',
  ['-v', 'error', '-xerror', '-i', 'site/' + video, '-vn', '-c:a', 'pcm_f32le', '-f', 'f32le', '-'],
  { maxBuffer: 40e6 }
)
const samples = new Float32Array(scan.buffer, scan.byteOffset, scan.length / 4)
let peak = 0
for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]))
assert.ok(peak > 0.15 && peak < 0.96, 'a non-silent soundtrack with headroom')
assert.ok(local(caption).toString().startsWith('WEBVTT'))
assert.ok(
  local(caption).toString().includes('[Brass riff]\nJune: You ever try to stop on a floor this shiny?')
)
assert.ok(local(caption).toString().includes('Save me a dance.'))
for (const file of files) {
  assert.ok(!file.includes('..') && !/\.(dat|env|log|pem|key)$/i.test(file), file)
  if (!/\.(html|css)$/.test(file)) continue
  const src = local(file).toString()
  for (const match of src.matchAll(/(?:\b(?:href|src|poster)="|\burl\(["']?)([^"'\s)]+)/g)) {
    const path = match[1]
    if (path.startsWith('#') || path.startsWith('https://')) continue
    assert.ok(!path.startsWith('/'), 'relative link ' + path)
    let url = new URL(path, new URL(file, live)).href.split('#')[0]
    if (url.endsWith('/')) url += 'index.html'
    assert.ok(url.startsWith(live) && files.includes(url.slice(live.length)), file + ' → ' + path)
  }
}
await shots()
console.log(
  'PASS',
  files.length,
  'public files, links, art, audio, fast-start 1080p and 720p H.264, identical AAC, captions and seek points'
)
if (process.argv.includes('--live')) {
  const cors = { Origin: 'https://games.nearbycoder.com' }
  const checkCors = (r) =>
    assert.ok(['*', cors.Origin].includes(r.headers.get('access-control-allow-origin')), r.url + ' CORS')
  for (const offset of [713, movie.length - 1000]) {
    const range = await fetch(new URL(stream, live), {
      headers: { ...cors, Range: 'bytes=' + offset + '-' + (offset + 999) },
      signal: AbortSignal.timeout(30000),
    })
    assert.equal(range.status, 206)
    checkCors(range)
    assert.ok(Buffer.from(await range.arrayBuffer()).equals(movie.subarray(offset, offset + 1000)))
  }
  let index = 0,
    bytes = 0
  async function verify() {
    while (index < files.length) {
      const file = files[index++]
      const url = new URL(file.replace(/index\.html$/, ''), live)
      const res = await fetch(url, { headers: cors, signal: AbortSignal.timeout(60000) })
      assert.ok(res.ok, url + ' HTTP ' + res.status)
      if ([stream, video, caption, preview].includes(file)) checkCors(res)
      const types = {
        'play/scuff.wasm': ['application/wasm'],
        [video]: ['video/mp4'],
        [stream]: ['video/mp4'],
        [caption]: ['text/vtt'],
        // Pages serves MP3 as audio/mp3. Other static hosts use audio/mpeg.
        [preview]: ['audio/mp3', 'audio/mpeg'],
      }
      if (types[file])
        assert.ok(
          types[file].includes(res.headers.get('content-type')?.split(';')[0].trim().toLowerCase()),
          file + ' MIME type ' + res.headers.get('content-type')
        )
      const buf = Buffer.from(await res.arrayBuffer())
      assert.ok(buf.equals(local(file)), file + ' byte match')
      bytes += buf.length
      if (file === 'play/scuff.wasm') {
        const { instance } = await WebAssembly.instantiate(buf)
        for (const method of ['scuff_start', 'scuff_tick', 'scuff_next'])
          assert.equal(typeof instance.exports[method], 'function')
      }
    }
  }
  await Promise.all([verify(), verify(), verify(), verify()])
  console.log(
    'PASS',
    live,
    files.length,
    'files,',
    bytes,
    'matching bytes, MIME types, CORS, MP4 byte range, Blood exports'
  )
}
