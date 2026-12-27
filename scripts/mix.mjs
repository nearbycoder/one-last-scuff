// Assemble the film soundtrack solely from the released Sound performances.
// Fade the score around June's delivery, leave the brass stabs and drum break
// clear, and give the rubber frame, motor and shoes their own positions.
import { execFileSync } from 'node:child_process'
import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { frames, fps } from '../trailer/edit.mjs'
import { lines } from '../site/play/lines.js'
const sampleRate = 48000
const n = (frames * sampleRate) / fps
const wave = new Float32Array(n * 2)
const duck = new Float32Array(n)
const cache = new Map()
const root = 'site/assets/sound'
const narration = [
  [0.55, 'shiny', 'You ever try to stop on a floor this shiny?'],
  [4, 'two', 'I got two ways. Left heel. Right heel.'],
  [8.84, 'pads'],
  [16.91, 'brakes'],
  [26.12, 'mat'],
  [31.46, 'evening', 'And there goes my whole evening.'],
  [35.37, 'proms'],
  [38.41, 'home'],
  [43.08, 'tonight', 'But tonight, there’s a ticket with my name on it.'],
  [47.22, 'steps'],
  [57.25, 'title', 'One Last Scuff. Save me a dance.'],
]
const captions = []
function pcm(name, channels = 1) {
  if (!cache.has(name)) {
    const master = 'trailer/voice/' + name + '.flac'
    const path = existsSync(master)
      ? master
      : root +
        '/' +
        (name === 'motor'
          ? 'gym/motor.wav'
          : name === 'front-door'
            ? 'front-door.mp3'
            : (lines[name] ? 'june/' : 'gym/') + name + '.mp3')
    const b = execFileSync(
      'ffmpeg',
      [
        '-nostdin',
        '-v',
        'error',
        '-i',
        path,
        '-ac',
        String(channels),
        '-ar',
        String(sampleRate),
        '-f',
        'f32le',
        '-',
      ],
      { maxBuffer: 40e6 }
    )
    cache.set(name, new Float32Array(b.buffer, b.byteOffset, b.length / 4))
  }
  return cache.get(name)
}
const db = (value) => 10 ** (value / 20)
const clamp = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
for (const [at, name, text] of narration) {
  const voice = pcm(name)
  const duration = voice.length / sampleRate
  const start = Math.round(sampleRate * at)
  for (let i = 0; i < voice.length; i++) {
    wave[2 * (i + start)] = wave[2 * (i + start) + 1] = voice[i] * db(1)
  }
  for (let i = -Math.floor(sampleRate * 0.32); i < voice.length + sampleRate * 0.55; i++) {
    duck[i + start] = Math.max(
      duck[i + start],
      smooth((i / sampleRate + 0.32) / 0.25) * smooth((duration + 0.55 - i / sampleRate) / 0.59)
    )
  }
  captions.push([at, at + duration, (name === 'shiny' ? 'June: ' : '') + (text || lines[name].text)])
}
const score = pcm('front-door', 2)
for (let i = 0; i < n; i++) {
  const gain = db(-1.2 - duck[i] * 8.9) * smooth((n - i) / 1200)
  wave[2 * i] += gain * score[2 * i]
  wave[2 * i + 1] += gain * score[2 * i + 1]
}
function fx(at, name, vol = 0, pan = 0, speed = 1, duration = 0) {
  const sound = pcm(name)
  const start = Math.round(at * sampleRate)
  const len = Math.min(Math.round(duration ? duration * sampleRate : sound.length / speed), n - start)
  const amp = db(vol),
    a = Math.sqrt(1 - pan),
    b = Math.sqrt(1 + pan)
  const m = name === 'motor'
  const fadeIn = sampleRate * (m ? 0.12 : 0.005),
    fadeOut = sampleRate * (m ? 0.17 : 0.021)
  for (let i = 0; i < len; i++) {
    const index = (i * speed) % sound.length
    const p = Math.floor(index)
    const q = sound[p] + (sound[(p + 1) % sound.length] - sound[p]) * (index - p)
    const gain =
      amp * smooth(i / fadeIn) * smooth((len - i) / fadeOut) * (1 - duck[start + i] * (m ? 0.34 : 0.17))
    wave[2 * (i + start)] += q * gain * a
    wave[2 * (i + start) + 1] += q * gain * b
  }
}
fx(0, 'motor', -3, -0.11, 1.09, 2.35)
fx(2.22, 'skid', -5, 0.16, 0.87)
fx(5.77, 'knock', 1, -0.53, 1.27)
fx(6.96, 'thud', 2, 0.53, 1.12)
fx(7.77, 'switch', -0.3, -0.3)
fx(7.88, 'motor', -0.2, -0.14, 0.94, 4.67)
fx(12.49, 'motor', -1, -0.36, 1.1, 3.73)
fx(16.23, 'skid', 0.4, 0.09)
fx(16.31, 'down', -3, 0.08, 0.94)
fx(17.83, 'switch', -1, 0.12, 1.12)
fx(18.65, 'motor', -2, 0.27, 1.18, 2.95)
fx(21.91, 'bump', 3, 0.5)
fx(22.49, 'switch', 0.3, -0.33)
fx(22.62, 'motor', -1.5, -0.15, 1.1, 2.82)
fx(25.58, 'bell', 0.7, -0.17)
fx(27.21, 'motor', -2, -0.2, 1.08, 1.25)
fx(28.18, 'motor', 0.7, 0.36, 1.21, 1.48)
fx(29.6, 'thud', 3, 0.41, 0.81)
fx(29.64, 'skid', 1.6, 0.26, 0.76)
fx(30.98, 'motor', -0.5, 0.22, 1.15, 1.02)
fx(31.83, 'drag', -4.2, -0.06, 0.91)
fx(33.02, 'knock', 2, -0.33, 0.84)
fx(34.93, 'switch', -0.4, 0.18, 1.16)
fx(35.0, 'motor', -3, 0.21, 1.05, 3.84)
fx(37.91, 'squeak', -4, -0.36, 1.04)
fx(39.13, 'motor', -4, 0.19, 1.02, 2.21)
fx(40.46, 'bell', -6, 0.24)
fx(41.42, 'door', -0.4, 0.49)
fx(42.62, 'clink', -1.6, 0.28)
fx(46.73, 'switch', 0.8, -0.21)
fx(46.83, 'motor', -0.56, 0.05, 1.03, 3.8)
fx(48.23, 'clink', 0.46, -0.08, 1.19)
fx(49.5, 'clink', -0.6, 0.13, 1.22)
fx(50.74, 'bell', 1, 0.35, 1.03)
fx(51.34, 'motor', -1.43, 0.4, 1.09, 1.4)
fx(52.58, 'bump', 0.84, 0.5, 0.99)
fx(52.73, 'door', 2.2, 0.38)
fx(53.63, 'latch', 0.57, 0.3)
fx(56.5, 'clink', -0.65, -0.19, 0.98)
mkdirSync('work', { recursive: true })
let peak = 0
for (const sample of wave) peak = Math.max(peak, Math.abs(sample))
console.log('Peak before limiter', (20 * Math.log10(peak)).toFixed(2), 'dBFS')
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'f32le',
    '-ac',
    '2',
    '-ar',
    '48000',
    '-i',
    '-',
    '-af',
    'alimiter=limit=0.77:attack=5:release=70:level=0:latency=1',
    '-c:a',
    'pcm_s24le',
    '-map_metadata',
    '-1',
    'work/mix.wav',
  ],
  { input: Buffer.from(wave.buffer) }
)
captions.push(
  [12.78, 15.71, '[Floor buffer hums over a disco groove]'],
  [15.88, 16.85, '[Both heels skid]'],
  [20.9, 23.02, '[Rubber thumps against the wall]'],
  [25.23, 26.11, '[Bell chimes]'],
  [29.36, 31.43, '[A hard knock, a skid, then a drum fill]'],
  [51.34, 53.51, '[Bell rings. The closet door slides shut.]'],
  [53.63, 56.32, '[Latch clicks. The horns return.]'],
  [61.35, 63.9, '[Final chord rings out]']
)
// Place short effects with the line they accompany to avoid flicker.
const keep = captions.sort((a, b) => a[0] - b[0])
keep[0][0] = 0.1
keep[0][2] = '[Brass hits, then a squeal]\n' + keep[0][2]
keep[1][2] = 'I got two ways.\nLeft heel. [Thump] Right heel. [Thump]'
keep[2][2] = '[Motor starts] ' + keep[2][2]
const ts = (s) => new Date(Math.round(s * 1000)).toISOString().slice(11, 23)
for (let i = 1; i < keep.length; i++) if (keep[i][0] < keep[i - 1][1]) throw Error('Overlapping captions')
writeFileSync(
  'site/media/one-last-scuff.vtt',
  'WEBVTT\n\n' +
    keep.map(([start, end, text]) => ts(start) + ' --> ' + ts(end) + '\n' + text).join('\n\n') +
    '\n'
)
