// Keep the full-resolution download intact. The two-pass web copy uses
// the exact same AAC stream, cut timing, color primaries and WebVTT cues.
import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'
import { cuts, fps } from '../trailer/edit.mjs'
const source = 'site/media/one-last-scuff.mp4'
const output = 'site/media/one-last-scuff-web.mp4'
mkdirSync('work', { recursive: true })
const keys = cuts
  .slice(0, -1)
  .map(([f]) => (f / fps).toFixed(6))
  .join(',')
const options = [
  '-y',
  '-v',
  'error',
  '-i',
  source,
  '-map',
  '0:v:0',
  '-vf',
  'scale=1280:720:flags=lanczos,format=yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-profile:v',
  'high',
  '-level:v',
  '3.1',
  '-b:v',
  '1010k',
  '-maxrate',
  '1900k',
  '-bufsize',
  '2600k',
  '-g',
  '40',
  '-keyint_min',
  '10',
  '-refs',
  '4',
  '-threads',
  '5',
  '-force_key_frames',
  keys,
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-colorspace',
  'bt709',
  '-passlogfile',
  'work/prom-web',
]
function encode(args) {
  execFileSync('ffmpeg', [...options, ...args], { stdio: 'inherit' })
}
encode(['-pass', '1', '-an', '-f', 'null', '-'])
encode([
  '-pass',
  '2',
  '-map',
  '0:a:0',
  '-c:a',
  'copy',
  '-map_metadata',
  '-1',
  '-metadata',
  'title=One Last Scuff | Gameplay trailer | 720p',
  '-movflags',
  '+faststart',
  output,
])
console.log(output, statSync(output).size, 'bytes')
