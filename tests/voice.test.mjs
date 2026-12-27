import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Voice, defaults } from '../site/play/sound.js'
import { lines } from '../site/play/lines.js'
import { S, loadMachine } from '../site/play/simulation.js'
const binary = readFileSync('site/play/scuff.wasm')
function rehearsal() {
  const heard = []
  const mixer = {
    opts: { ...defaults },
    ctx: { state: 'running' },
    buffers: new Map(),
    load(name) {
      this.buffers.set(name, { duration: lines[name.slice(2)].duration })
    },
    voiceLine(k) {
      heard.push(k)
    },
    hush() {},
    cutVoice() {},
  }
  return { voice: new Voice(mixer), heard, mixer }
}
test('captions survive mute, zero voice or a suspended device even when normally off', async () => {
  const { voice, mixer } = rehearsal()
  const m = await loadMachine(binary)
  voice.reset(m.s)
  voice.update(0.016)
  assert.equal(voice.text, lines.proms.text)
  mixer.opts.captions = false
  assert.equal(voice.text, '')
  mixer.opts.muted = true
  assert.equal(voice.text, lines.proms.text)
  mixer.opts.muted = false
  mixer.opts.voice = 0
  assert.equal(voice.text, lines.proms.text)
  mixer.opts.voice = 100
  mixer.ctx.state = 'suspended'
  assert.equal(voice.text, lines.proms.text)
})
test('missing audio falls back to readable dialogue without ducking the band', async () => {
  const { voice, mixer, heard } = rehearsal()
  const m = await loadMachine(binary)
  mixer.opts.captions = false
  mixer.load = () => {}
  mixer.hush = () => assert.fail('no voice is playing')
  voice.reset(m.s)
  voice.update(0.8)
  assert.equal(voice.text, '')
  voice.update(0.5)
  assert.equal(voice.text, lines.proms.text)
  assert.deepEqual(heard, [])
})
test('scripted thresholds, crash reactions, a single retry joke and the last word', async () => {
  const { voice, heard } = rehearsal()
  const m = await loadMachine(binary)
  const s = m.s
  m.start(2)
  voice.reset(s)
  const spin = JSON.parse(readFileSync('tests/runs/panic-2.json'))
  for (const [key, len] of spin.route)
    for (let t = 0; t < len; t++) {
      const previous = {}
      for (const prop of [
        'STORY',
        'FRAME',
        'RESCUES',
        'GOAL',
        'CRASHES',
        'LOST',
        'FIXED',
        'PLANTS',
        'BANKS',
      ])
        previous[prop.toLowerCase()] = s[S[prop]]
      const step = m.step(key)
      if (step !== 2) voice.react(s, previous)
      else voice.finish(s)
      voice.update(1 / 60)
    }
  for (let t = 0; t < 1200; t++) voice.update(1 / 60)
  assert.equal(heard[0], 'admit')
  assert.ok(heard.includes('mess'))
  assert.ok(heard.includes('steps'))
  assert.ok(heard.includes('frame'))
  assert.deepEqual(heard.slice(-4), ['asked', 'dance', 'last', 'leave'])
  for (let i = 0; i < 6; i++) {
    voice.reset(s, false, true)
    voice.update(1 / 60)
  }
  assert.equal(heard.filter((v) => v === 'allnight').length, 1)
})
