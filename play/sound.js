import { S } from './layout.js'
import { lines } from './lines.js'

export const defaults = {
  music: 58,
  voice: 94,
  effects: 78,
  muted: false,
  captions: true,
  still: false,
  contrast: false,
}
const urls = {
  wax: 'wax.mp3',
  prom: 'front-door.mp3',
  motor: 'gym/motor.wav',
}
for (const fx of [
  'switch',
  'down',
  'drag',
  'skid',
  'squeak',
  'thud',
  'knock',
  'bump',
  'clink',
  'bell',
  'door',
  'latch',
])
  urls[fx] = 'gym/' + fx + '.mp3'
for (const name of Object.keys(lines)) urls['j-' + name] = 'june/' + name + '.mp3'
const url = (name) => new URL('../assets/sound/' + urls[name], import.meta.url)

export class Mixer {
  constructor(options) {
    this.opts = options
    this.buffers = new Map()
    this.requests = new Set()
    this.retryAfter = new Map()
    this.loops = {}
    this.duck = 1
    this.room = 0
    this.paused = false
    this.disco = false
    this.lastSwitch = -50
    this.lastFix = -60
    this.lastSqueal = -60
  }
  unlock() {
    if (!window.AudioContext && !window.webkitAudioContext) return
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)())
        this.master = ctx.createGain()
        const bus = ctx.createDynamicsCompressor()
        bus.threshold.value = -8
        bus.knee.value = 5
        bus.ratio.value = 12
        bus.attack.value = 0.002
        bus.release.value = 0.18
        this.master.connect(bus).connect(ctx.destination)
        for (const name of ['music', 'voice', 'effects']) {
          this[name] = ctx.createGain()
          this[name].connect(this.master)
        }
        this.filter = ctx.createBiquadFilter()
        this.filter.type = 'lowpass'
        this.filter.frequency.value = 11000
        this.filter.connect(this.music)
        this.levels()
        this.preload()
      }
      if (this.ctx.state !== 'running' && !this.paused) this.ctx.resume().catch(() => {})
    } catch {
      /* Browsers may withhold audio. Captions always remain available. */
    }
  }
  preload() {
    for (const k of [
      'j-proms',
      'motor',
      'switch',
      'drag',
      'bump',
      'wax',
      'door',
      'bell',
      'thud',
      'knock',
      'down',
      'clink',
      'skid',
      'squeak',
      'latch',
    ])
      this.load(k)
  }
  load(name) {
    if (!this.ctx || this.requests.has(name) || this.buffers.has(name)) return
    // A missing loop must not turn the animation clock into a request loop.
    if (performance.now() < (this.retryAfter.get(name) || 0)) return
    this.requests.add(name)
    fetch(url(name))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((b) => this.ctx.decodeAudioData(b))
      .then((b) => {
        this.buffers.set(name, b)
        this.retryAfter.delete(name)
      })
      .catch(() => this.retryAfter.set(name, performance.now() + 15000))
      .finally(() => this.requests.delete(name))
  }
  approach(node, n, seconds) {
    node.setTargetAtTime(n, this.ctx.currentTime, seconds)
  }
  levels() {
    if (!this.ctx) return
    const o = this.opts
    this.approach(this.master.gain, o.muted ? 0 : 0.8, 0.022)
    this.approach(this.voice.gain, o.voice * 0.01, 0.016)
    this.approach(this.effects.gain, o.effects * 0.01, 0.02)
    this.approach(this.music.gain, o.music * 0.0062 * this.duck, 0.08)
  }
  hush(talk) {
    this.duck = talk && this.opts.voice > 0 ? 0.42 : 1
    this.levels()
  }
  pause(value) {
    this.paused = value
    if (!this.ctx) return
    if (value) this.ctx.suspend().catch(() => {})
    else this.ctx.resume().catch(() => {})
  }
  play(name, volume = 1, rate = 1, category = 'effects', loop = false, offset = 0) {
    if (!this.ctx || !this.buffers.has(name)) {
      this.load(name)
      return
    }
    const ctx = this.ctx
    const source = ctx.createBufferSource()
    source.buffer = this.buffers.get(name)
    const gain = ctx.createGain()
    source.playbackRate.value = rate
    source.loop = loop
    if (name === 'wax') {
      // 32 four-beat bars. The opening hi-hat pickup plays just once.
      source.loopStart = 1.024
      source.loopEnd = 69.5954
    }
    source.connect(gain).connect(this[category])
    gain.gain.value = volume
    source.start(0, offset)
    return { source, gain }
  }
  stop(node, fade = 0.09) {
    if (!node || !this.ctx) return
    this.approach(node.gain.gain, 0, fade * 0.3)
    try {
      node.source.stop(this.ctx.currentTime + fade)
    } catch {}
  }
  voiceLine(name) {
    this.stop(this.line, 0.045)
    this.line = this.play('j-' + name, 1, 1, 'voice')
  }
  cutVoice() {
    this.stop(this.line)
    this.line = null
    this.hush(false)
  }
  clear() {
    this.cutVoice()
    this.stop(this.loops.score, 0.28)
    this.stop(this.loops.motor)
    this.loops = {}
    this.lastSwitch = -50
    this.lastFix = -60
    this.lastSqueal = -60
    this.disco = false
  }
  start(room) {
    this.clear()
    this.room = room
    this.load('wax')
    if (room >= 2) this.load('prom')
  }
  dance() {
    if (this.disco) return
    this.disco = true
    this.stop(this.loops.motor)
    this.stop(this.loops.score, 0.55)
    this.loops = {}
    this.load('prom')
  }
  update(s, playing) {
    if (!this.ctx || this.paused) return
    const nodes = this.loops
    if (!nodes.score) {
      nodes.score = this.disco
        ? this.play('prom', 1, 1, 'filter', true)
        : this.play(
            'wax',
            0.95,
            [1, 1.015, 1.032, 1.055][this.room],
            'filter',
            true,
            [0, 8.52, 34.22, 51.38][this.room]
          )
    }
    const ratio = s[S.CLEAN] / s[S.TOTAL]
    const cutoff = this.disco ? 14000 : 1600 + 12000 * Math.pow(ratio, 0.78)
    if (Math.abs((this.cutoff || 0) - cutoff) > 65) {
      this.approach(this.filter.frequency, cutoff, 0.23)
      this.cutoff = cutoff
    }
    if (!playing) {
      this.stop(nodes.motor, 0.16)
      nodes.motor = null
      return
    }
    if (!nodes.motor) nodes.motor = this.play('motor', 0, 1, 'effects', true)
    if (nodes.motor) {
      const energy = 0.46 * Math.max(s[S.LEFT], s[S.RIGHT]) + 0.27 * (s[S.LEFT] + s[S.RIGHT])
      // The motor rolls off when it stops cutting into the raw boards.
      // Keep its pitch tied to speed, and leave a little space for June.
      const volume = (0.92 - 0.28 * s[S.SLIP]) * energy * (this.duck < 1 ? 0.76 : 1)
      const rate = 0.73 + energy * 0.24 + s[S.SPEED] * 0.00068
      if (Math.abs((nodes.last ?? -1) - volume) > 0.001) {
        this.approach(nodes.motor.gain.gain, volume, 0.035)
        nodes.last = volume
      }
      if (Math.abs((nodes.rate ?? -1) - rate) > 0.004) {
        this.approach(nodes.motor.source.playbackRate, rate, 0.044)
        nodes.rate = rate
      }
    }
  }
  event(s, before) {
    const tick = s[S.TICK]
    if (s[S.INPUT] % 4 !== 0 && before.input % 4 === 0 && tick - this.lastSwitch > 18) {
      this.play('switch', 0.46, 1.13)
      this.lastSwitch = tick
    }
    if (!s[S.INPUT] && before.input % 4 === 3 && tick - this.lastSwitch > 24) this.play('down', 0.36, 0.99)
    if ((s[S.STAMP] && !before.stamp) || s[S.CRASHES] > before.crashes) {
      this.play(s[S.SPEED] > 110 ? 'skid' : 'drag', 0.78, s[S.STAMP] === 2 ? 0.89 : 1.03)
      this.lastSqueal = tick
    }
    if (s[S.BUMP]) {
      this.play(['bump', 'thud', 'knock'][s[S.BANKS] % 3], 0.53 + Math.min(0.55, s[S.BUMP] / 440), 1.04)
      if (s[S.SPEED] > 184 && tick - this.lastSqueal > 115) {
        this.play('squeak', 0.33, 1.21)
        this.lastSqueal = tick
      }
    }
    if (s[S.CLEAN] === s[S.TOTAL] && before.clean < s[S.TOTAL]) this.play('bell', 0.82)
    else if (s[S.FIXED] > before.fixed && tick - this.lastFix > 38) {
      this.play('clink', 0.57, 1.27)
      this.lastFix = tick
    }
    if (s[S.END]) this.play('door', 0.83)
  }
}

const story = [
  ['proms', 'alone', 'mine', 'shoes'],
  ['ready', 'home', 'move', 'ticket'],
  ['admit', 'mess', 'steps', 'asked'],
  ['chairs', 'slow', 'song', 'clean'],
]
// Story and one-off reactions share a single channel. A missed joke is fine.
// Missing the invitation isn't, so story lines wait and incidental lines expire.
export class Voice {
  constructor(mixer) {
    this.m = mixer
    this.seen = new Set()
    this.queue = []
    this.time = 0
    this.lastAside = -100
    this.active = null
    this.cooldown = 0
    this.finale = false
  }
  reset(s, resume = false, retry = false) {
    this.clear()
    this.time = 0
    this.lastAside = -100
    this.finale = false
    this.retry = retry
    this.chapter = story[s[S.ROOM]]
    if (!retry) {
      this.cue(resume ? 'lights' : this.chapter[0], true)
      if (resume && s[S.STORY]) this.cue(this.chapter[s[S.STORY]], true)
    } else if (!this.seen.has('allnight')) this.cue('allnight', false)
    for (const name of this.chapter) this.m.load('j-' + name)
  }
  clear() {
    this.queue = []
    this.active = null
    this.cooldown = 0
    this.m.cutVoice()
  }
  cue(name, important = false) {
    if (!name || this.active?.name === name || this.queue.some((q) => q.name === name)) return
    // A hit on the frame can follow the parking tip by just a few beats.
    // Let the one-time comeback through without cutting off an active line.
    const spacing = name === 'frame' ? 4.35 : 11
    if (!important && (this.seen.has(name) || this.time - this.lastAside < spacing || this.queue.length))
      return
    this.m.load('j-' + name)
    if (important) this.queue = this.queue.filter((v) => v.important)
    this.queue.push({ name, important, at: this.time })
  }
  react(s, prev) {
    if (s[S.STORY] > prev.story && !s[S.END]) {
      const beat = this.chapter[s[S.STORY]]
      if (!this.retry || !this.seen.has(beat)) this.cue(beat, true)
    }
    if (s[S.FRAME] > prev.frame) this.cue('frame')
    else if (s[S.RESCUES] > prev.rescues) this.cue('close')
    else if (s[S.GOAL] && !prev.goal) this.cue('mat')
    else if (s[S.CRASHES] > prev.crashes) this.cue(s[S.CRASHES] === 1 ? 'turn' : 'bus')
    else if (s[S.LOST] > prev.lost) this.cue('brakes')
    else if (s[S.FIXED] > prev.fixed && !s[S.DIRTY]) this.cue('back')
    else if (s[S.PLANTS] > prev.plants) this.cue('stop')
    else if (s[S.BANKS] > prev.banks && s[S.BUMP] > 90 && s[S.SPEED] > 172) this.cue('save')
    else if (s[S.TICK] === 560 && s[S.ROOM] === 0 && s[S.CLEAN] < 6) this.cue('pads')
    else if (s[S.ROOM] === 2 && s[S.CLEAN] === s[S.TOTAL] - 4) this.cue('slow')
  }
  finish(s) {
    this.clear()
    this.finale = true
    if (s[S.ROOM] === 2) {
      for (const name of ['asked', 'dance', 'last', 'leave']) this.cue(name, true)
    } else {
      this.cue(s[S.ROOM] === 3 && !s[S.CLEAN_RUN] ? 'song' : this.chapter[3], true)
      if (!s[S.ROOM] && s[S.CLEAN_RUN]) this.cue('clean')
    }
  }
  update(dt) {
    this.time += dt
    if (this.active && this.time >= this.active.until) {
      this.active = null
      this.m.hush(false)
      this.cooldown = this.time + (this.finale ? 0.46 : 2.55)
    }
    if (this.active || !this.queue.length || this.time < this.cooldown) return
    const q = this.queue[0]
    if (!q.important && this.time - q.at > 3.45) {
      this.queue.shift()
      return
    }
    const buffer = this.m.buffers.get('j-' + q.name)
    if (!buffer && !this.m.opts.muted && this.time - q.at < 1.2) return
    this.queue.shift()
    const line = lines[q.name]
    this.seen.add(q.name)
    if (!q.important) this.lastAside = this.time
    this.active = {
      ...q,
      missing: !buffer,
      until: this.time + Math.max(line.duration, buffer?.duration || 0, 1.47 + line.text.length * 0.035),
      text: line.text,
    }
    if (buffer) {
      this.m.hush(true)
      this.m.voiceLine(q.name)
    }
  }
  get text() {
    return this.active &&
      (this.m.opts.captions ||
        this.active.missing ||
        this.m.opts.muted ||
        !this.m.opts.voice ||
        this.m.ctx?.state !== 'running')
      ? this.active.text
      : ''
  }
}
