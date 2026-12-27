import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadMachine, S } from '../site/play/simulation.js'
import { Tracks } from '../site/play/tracks.js'
import { Progress } from '../site/play/progress.js'

const binary = readFileSync('site/play/scuff.wasm')
const sim = () => loadMachine(binary)
const route = (room, style = 'clean') =>
  JSON.parse(readFileSync('tests/runs/' + style + '-' + room + '.json'))
function move(m, b, ticks) {
  for (let t = 0; t < ticks; t++) m.step(b)
}
function inventory(s) {
  const cells = s.subarray(S.CELL, S.CELL + s[S.COLS] * s[S.ROWS])
  assert.equal(s[S.TOTAL], cells.filter((k) => k >= 0).length, 'panel count')
  assert.equal(s[S.CLEAN], cells.filter((k) => k === 1).length, 'gloss count')
  assert.equal(s[S.DIRTY], cells.filter((k) => k === 2).length, 'dirty count')
  assert.ok(s[S.X] >= 0 && s[S.X] <= s[S.WIDTH] + S.DEPTH, 'horizontal bounds')
  assert.ok(s[S.Y] >= 0 && s[S.Y] <= s[S.HEIGHT], 'vertical bounds')
  assert.ok(s.every(Number.isFinite), 'finite state')
}
function replay(m, run, watch = () => {}) {
  const s = m.s
  for (const [mask, ticks] of run.route) {
    assert.ok(mask >= 0 && mask <= 7 && Number.isInteger(mask))
    assert.ok(ticks > 0 && Number.isInteger(ticks))
    for (let k = 0; k < ticks; k++) {
      assert.equal(s[S.END], 0, 'no input beyond the win')
      m.step(mask)
      watch(s)
    }
    inventory(s)
  }
  assert.equal(s[S.TICK], run.ticks)
  assert.equal(s[S.END], run.ticks)
  for (const k of ['lost', 'fixed', 'crashes', 'plants', 'frame']) {
    assert.equal(s[S[k.toUpperCase()]], run[k === 'frame' ? 'frames' : k], k)
  }
  assert.equal(s[S.CLEAN_RUN], run.cleanRun)
  assert.equal(s[S.MAT], 1)
  assert.equal(s[S.CLEAN], s[S.TOTAL])
  assert.equal(s[S.DIRTY], 0)
  assert.ok(s[S.HEEL_LX] > s[S.WIDTH] && s[S.HEEL_RX] > s[S.WIDTH])
  const final = m.copy()
  move(m, 7, 50)
  assert.deepEqual(s, final, 'nothing changes after parking')
}

test('Blood module has no imports or callbacks and owns the complete simulation', async () => {
  const mod = new WebAssembly.Module(binary)
  assert.deepEqual(WebAssembly.Module.imports(mod), [])
  const names = WebAssembly.Module.exports(mod).map((e) => e.name)
  for (const name of ['memory', 'blood_alloc', 'blood_free', 'scuff_start', 'scuff_next', 'scuff_tick'])
    assert.ok(names.includes(name), name)
  const m = await sim()
  assert.throws(() => m.start(2, 0))
  assert.throws(() => m.step(8))
  assert.equal(m.next(), false)
  m.free()
})
test('one shift through all four rooms, no brakes or collisions, no state edits', async () => {
  const m = await sim()
  for (let i = 0; i < 4; i++) {
    assert.equal(m.s[S.ROOM], i)
    assert.equal(m.s[S.TICK], 0)
    assert.equal(m.s[S.UNLOCK], i)
    const config = route(i)
    assert.ok(config.route.every(([mask]) => mask < 4))
    replay(m, config)
    assert.equal(m.s[S.CLEAN_RUN], 1)
    assert.equal(m.s[S.PLANTS], 0)
    assert.equal(m.s[S.CRASHES], 0)
    assert.equal(m.next(), true)
  }
  assert.equal(m.s[S.ROOM], 3)
})
test('100% is reversible: a real jamb pirouette, both heel tracks, recovery and parking', async () => {
  const m = await sim()
  m.start(2)
  const run = route(2, 'panic'),
    tracks = new Tracks()
  let polishedAt = 0,
    clip = 0,
    low = Infinity,
    repair = 0,
    manual = false,
    center = false
  replay(m, run, (s) => {
    tracks.update(s)
    if (!polishedAt && s[S.GOAL]) polishedAt = s[S.TICK]
    if (polishedAt && !s[S.FRAME]) assert.equal(s[S.CLEAN], s[S.TOTAL], 'still perfect up to the frame')
    if (polishedAt && s[S.FRAME] && !clip) {
      clip = s[S.TICK]
      assert.ok(s[S.SPIN] > 0)
      assert.equal(s[S.STAMP], 2)
      assert.ok(s[S.X] > s[S.WIDTH] - 40)
    }
    if (clip) low = Math.min(low, s[S.CLEAN])
    if (clip && s[S.STAMP] === 1) {
      manual = true
      for (const pt of [S.HEEL_LX, S.HEEL_RX])
        if (Math.hypot(s[pt] - s[S.WIDTH] / 2, s[pt + 1] - s[S.HEIGHT] / 2) < 25) center = true
    }
    if (clip && !repair && s[S.GOAL] > clip) repair = s[S.TICK]
  })
  assert.ok(polishedAt && polishedAt < clip && clip < repair && repair < run.ticks)
  assert.ok(manual)
  assert.ok(center, 'a heel cuts across the mirror ball at center court')
  assert.ok(m.s[S.TOTAL] - low >= 12)
  assert.ok(m.s[S.RESCUES] > 0)
  assert.ok(tracks.points.some((p) => p[6] === 2))
  assert.ok(tracks.points.some((p) => p[6] === 1))
})
test('one pad pivots, powering both accelerates, release stops polishing, heels leave damage', async () => {
  const a = await sim(),
    b = await sim()
  move(a, 1, 31)
  move(b, 2, 31)
  assert.ok(a.s[S.ANGLE] < -1 && b.s[S.ANGLE] > 1)
  assert.equal(a.s[S.RIGHT], 0)
  a.start(0)
  move(a, 3, 107)
  assert.ok(a.s[S.SPEED] > 130)
  move(a, 4, 49)
  assert.equal(a.s[S.PLANTS], 1)
  assert.ok(a.s[S.LOST] >= 1)
  assert.equal(a.s[S.LEFT], 0)
  const before = a.s[S.CLEAN]
  move(a, 0, 60)
  assert.equal(a.s[S.CLEAN], before)
  assert.equal(a.s[S.SPEED], 0)
})
test('entire saved position restores and remaining inputs give a bit-identical result', async () => {
  const m = await sim(),
    restored = await sim(),
    ink = new Tracks()
  m.start(2)
  restored.start(2)
  const run = route(2, 'panic')
  const store = new Map()
  const storage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) }
  const p = new Progress(storage)
  p.data.unlock = 2
  for (const [mask, frames] of run.route) {
    for (let f = 0; f < frames; f++) {
      m.step(mask)
      ink.update(m.s)
      const t = m.s[S.TICK]
      if (t === run.loss) {
        assert.ok(ink.points.length > 0)
        p.checkpoint(m.s, ink)
        const saved = new Progress(storage).data.save
        assert.ok(restored.restore(saved.s))
        assert.equal(saved.points.length, ink.points.length)
      } else if (t > run.loss) restored.step(mask)
    }
  }
  assert.deepEqual(restored.s, m.s)
  p.complete(restored.s)
  assert.equal(new Progress(storage).data.unlock, 3)
  assert.equal(new Progress(storage).data.save, null)
})
test('unusable storage and invalid saved layouts do not break a shift', async () => {
  const p = new Progress({
    getItem() {
      throw Error('blocked')
    },
    setItem() {
      throw Error('blocked')
    },
  })
  const m = await sim()
  const fake = m.copy()
  fake[S.COLS] = 100
  assert.equal(m.restore(fake), false)
  const broken = m.copy()
  broken[S.ANGLE] = Infinity
  assert.equal(m.restore(broken), false)
  const impossible = m.copy()
  impossible[S.CLEAN] = 40
  assert.equal(m.restore(impossible), false)
  move(m, 3, 40)
  p.checkpoint(m.s, new Tracks())
  assert.ok(p.data.save)
  assert.equal(p.saving, false)
})
test('corner impacts stay finite, with stable geometry and counts under mixed inputs', async () => {
  const m = await sim()
  let seed = 32577
  for (let room = 0; room < 4; room++) {
    m.start(room)
    for (let j = 0; j < 3800; j++) {
      seed = (Math.imul(1103515245, seed) + 12345) >>> 0
      const mask = [1, 2, 3, 3, 3, 4, 0, 1, 2, 3, 0, 3][(seed >>> 15) % 12]
      move(m, mask, 1 + (seed % 73))
      if (j % 8 === 0) inventory(m.s)
      if (m.s[S.END]) m.start(room)
    }
  }
})

test('the clock-in screen rejects malformed save values as well as broken geometry', async () => {
  const m = await sim()
  move(m, 3, 25)
  const p = new Progress({ getItem: () => null, setItem: () => {} })
  const sample = { unlock: 0, save: { s: Array.from(m.s), points: [] } }
  sample.save.s[S.CLEAN] = 'invalid'
  p.read(sample)
  assert.equal(p.data.save, null)
  sample.save.s = Array.from(m.s).slice(0, 90)
  p.read(sample)
  assert.equal(p.data.save, null)
  sample.save.s = Array.from(m.s)
  sample.save.points = [[1, 1, 2, null, 4, 5, 1]]
  p.read(sample)
  assert.equal(p.data.save, null)
})

test('a partial floor can park early, leave the mat and continue', async () => {
  const m = await sim()
  m.start(2)
  move(m, 3, 330)
  assert.equal(m.s[S.MAT], 1)
  assert.equal(m.s[S.END], 0)
  const before = m.s[S.CLEAN]
  move(m, 1, 64)
  move(m, 3, 130)
  assert.equal(m.s[S.MAT], 0)
  assert.ok(m.s[S.X] < m.s[S.WIDTH] - 35)
  assert.ok(m.s[S.CLEAN] > before)
  assert.equal(m.s[S.END], 0)
})

test('long runs retain the first skid without growing an unbounded save', async () => {
  const m = await sim()
  const ink = new Tracks()
  const stamp = (mask, n) => {
    for (let i = 0; i < n; i++) {
      m.step(mask)
      ink.update(m.s)
    }
  }
  stamp(3, 80)
  stamp(4, 110)
  const stationary = ink.points.length
  stamp(4, 60 * 300)
  assert.equal(ink.points.length, stationary)
  const opening = ink.points[0].slice()
  stamp(5, 60 * 360)
  assert.ok(ink.points.length > 3000 && ink.points.length <= 7200)
  assert.deepEqual(ink.points[0], opening)
  assert.ok(ink.points.at(-1)[0] >= m.s[S.TICK] - 2)
})
