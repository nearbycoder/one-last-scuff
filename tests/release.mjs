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
const caption = 'media/one-last-scuff.vtt'
const preview = 'assets/sound/june/brakes.mp3'
const movie = local(video)
assert.ok(movie.indexOf('moov') > 0 && movie.indexOf('moov') < movie.indexOf('mdat'), 'fast start')
assert.equal(Object.keys(lines).length, 31)
assert.equal(files.filter((f) => f.startsWith('assets/sound/gym/')).length, 13)
for (const key of Object.keys(lines)) assert.ok(files.includes('assets/sound/june/' + key + '.mp3'))
assert.equal(lines.brakes.text, 'Well, I polished away the brakes.')
const info = JSON.parse(
  execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', 'site/' + video])
)
const [v, a] = info.streams
assert.deepEqual(
  [v.width, v.height, v.codec_name, v.pix_fmt, v.nb_frames],
  [1920, 1080, 'h264', 'yuv420p', '1920']
)
assert.deepEqual([a.codec_name, a.channels, a.sample_rate, Number(a.duration)], ['aac', 2, '48000', 64])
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
  'public files, relative links, art, audio inventory, 1080p H.264, AAC, captions and fast start'
)
if (process.argv.includes('--live')) {
  const cors = { Origin: 'https://games.nearbycoder.com' }
  const checkCors = (r) =>
    assert.ok(['*', cors.Origin].includes(r.headers.get('access-control-allow-origin')), r.url + ' CORS')
  const range = await fetch(new URL(video, live), { headers: { ...cors, Range: 'bytes=713-1712' } })
  assert.equal(range.status, 206)
  checkCors(range)
  assert.ok(Buffer.from(await range.arrayBuffer()).equals(movie.subarray(713, 1713)))
  let index = 0,
    bytes = 0
  async function verify() {
    while (index < files.length) {
      const file = files[index++]
      const url = new URL(file.replace(/index\.html$/, ''), live)
      const res = await fetch(url, { headers: cors, signal: AbortSignal.timeout(60000) })
      assert.ok(res.ok, url + ' HTTP ' + res.status)
      if ([video, caption, preview].includes(file)) checkCors(res)
      const types = {
        'play/scuff.wasm': 'application/wasm',
        [video]: 'video/mp4',
        [caption]: 'text/vtt',
        [preview]: 'audio/mpeg',
      }
      if (types[file])
        assert.ok(
          res.headers.get('content-type')?.startsWith(types[file]),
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
