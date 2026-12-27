// Offline QA pilot. Every candidate is simulated by the unmodified game.
// The only outputs are timed button presses. Shipping pages never load this.
import { readFileSync, writeFileSync } from 'node:fs'
import { S, loadMachine } from '../site/play/simulation.js'

const machine = await loadMachine(readFileSync('site/play/scuff.wasm'))
const s = machine.s
const room = Number(process.argv[2] ?? 0)
const style = process.argv[3] ?? 'clean'
let seed = Number(process.argv[4] ?? 1337)
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
machine.start(room)
const cols = s[S.COLS],
  count = cols * s[S.ROWS],
  w = s[S.WIDTH]
const mouth = s[S.MOUTH],
  tiles = Array.from({ length: count }, (_, i) => [
    ((i % cols) + 0.5) * S.TILE,
    (Math.floor(i / cols) + 0.5) * S.TILE,
  ])
function distance(ax, ay, bx, by) {
  return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by))
}
const route = []
function execute(actions) {
  for (const [input, frames] of actions) {
    for (let t = 0; t < frames; t++) if (machine.step(input) === 2) return
  }
}
function log(actions) {
  for (let [key, d] of actions) {
    if (d < 1) continue
    if (route.at(-1)?.[0] === key) route.at(-1)[1] += d
    else route.push([key, d])
  }
}
function commit(actions) {
  const start = s[S.TICK]
  execute(actions)
  let duration = s[S.TICK] - start
  for (const [mask, ticks] of actions) {
    log([[mask, Math.min(ticks, duration)]])
    duration -= ticks
  }
}
function metric() {
  if (s[S.END]) return 1e6 - s[S.TICK] * 0.01
  const x = s[S.X],
    y = s[S.Y],
    fx = Math.cos(s[S.ANGLE]),
    fy = Math.sin(s[S.ANGLE])
  const missing = s[S.TOTAL] - s[S.CLEAN]
  let d = 900
  if (missing) {
    for (let i = 0; i < count; i++)
      if (s[S.CELL + i] === 0 || s[S.CELL + i] === 2) {
        const p = tiles[i]
        d = Math.min(d, distance(x + fx * 20, y + fy * 20, p[0], p[1]))
      }
  } else {
    d = distance(x, y, w + 93, mouth) + Math.abs(y - mouth) * 0.8 + 64 * (1 - fx)
    if (x > w) d -= 16
  }
  let score = s[S.CLEAN] * 46 - d * 0.23 - s[S.TICK] * 0.042
  score -= s[S.CRASHES] * (style === 'clean' ? 400 : 10)
  if (!missing) score += 250
  return score
}
function candidate() {
  let turn = rand() < 0.5 ? 1 : 2
  let turnTicks = rand() < 0.16 ? 0 : 1 + Math.floor(rand() * 76)
  let drive = rand() < 0.12 ? 0 : 6 + Math.floor(rand() * 114)
  const coast = rand() < 0.33 ? Math.floor(rand() * 50) : 0
  if (s[S.TOTAL] === s[S.CLEAN] && rand() < 0.53) {
    let angle = Math.atan2(mouth - s[S.Y], w + 20 - s[S.X]) - s[S.ANGLE]
    angle = Math.atan2(Math.sin(angle), Math.cos(angle))
    turn = angle < 0 ? 1 : 2
    turnTicks = Math.max(0, Math.round(Math.abs(angle) * 20 + rand() * 8 - 4))
    drive = 50 + Math.floor(rand() * 185)
  }
  return [
    [turn, turnTicks],
    [3, drive],
    [0, coast],
  ]
}
function search(n, depth) {
  const start = machine.copy()
  let best = -Infinity,
    seq
  for (let i = 0; i < n; i++) {
    s.set(start)
    const a = candidate()
    execute(a)
    let score = metric()
    const first = score
    if (depth > 1 && s[S.END] === 0) {
      const b = candidate()
      execute(b)
      score = 0.35 * first + 0.65 * metric()
    }
    if (score > best) {
      best = score
      seq = a
    }
  }
  s.set(start)
  return seq
}
if (style === 'panic' || style === 'story') {
  commit([
    [3, 113],
    [4, 48],
    [1, 38],
    [3, 98],
    [2, 34],
    [3, 90],
    [0, 15],
  ])
} else if (room === 0 && style === 'clean') {
  commit([
    [3, 99],
    [1, 31],
    [3, 44],
  ])
}
let failures = 0,
  previous = -1,
  spoiled = false,
  perfect = 0,
  loss = 0
for (let i = 0; i < 125 && !s[S.END]; i++) {
  const last = s[S.CLEAN]
  if (process.env.DEBUG)
    console.log(
      s[S.TICK],
      'clean',
      last,
      s[S.TOTAL],
      'pos',
      Math.round(s[S.X]),
      Math.round(s[S.Y]),
      'crashes',
      s[S.CRASHES],
      'lost',
      s[S.LOST]
    )
  if (last === s[S.TOTAL] && !spoiled && style === 'panic') {
    perfect = s[S.TICK]
    // Intentionally look for a fast clip into the jamb then put both heels
    // down. Seek real, measurable panel losses, never set game variables.
    const init = machine.copy()
    let fail,
      rank = -1e6
    // The first loss must be a direct hit on the door frame at 100%.
    // Keep the clutches engaged through the spin, then drag the heels
    // back across the disco ball. Reject every earlier post collision.
    for (let j = 0; j < 28000; j++) {
      s.set(init)
      const approach = []
      let hit = 0
      for (let k = 0; k < 3 && !hit && s[S.CRASHES] === init[S.CRASHES] && !s[S.END]; k++) {
        const actions = candidate()
        for (const [key, length] of actions) {
          let frames = 0
          while (frames < length && !s[S.END] && s[S.CRASHES] === init[S.CRASHES]) {
            machine.step(key)
            frames++
          }
          if (frames) approach.push([key, frames])
          if (s[S.FRAME] > init[S.FRAME]) hit = s[S.TICK]
          if (hit || s[S.END] || s[S.CRASHES] > init[S.CRASHES]) break
        }
      }
      if (!hit || s[S.END]) continue
      const impact = machine.copy()
      const incoming = s[S.SPEED]
      for (let n = 0; n < 8; n++) {
        s.set(impact)
        const exit = [
          [3, 30],
          [rand() < 0.5 ? 1 : 2, Math.floor(rand() * 15)],
          [3, 16 + Math.floor(rand() * 57)],
        ]
        execute(exit)
        if (s[S.CRASHES] > init[S.CRASHES] + 1 || s[S.END]) continue
        const speed = s[S.SPEED]
        const brake = [[4, 92]]
        let dist = 1e8
        for (let t = 0; t < 92; t++) {
          machine.step(4)
          dist = Math.min(
            dist,
            distance(s[S.HEEL_LX], s[S.HEEL_LY], w * 0.5, s[S.HEIGHT] * 0.5),
            distance(s[S.HEEL_RX], s[S.HEEL_RY], w * 0.5, s[S.HEIGHT] * 0.5)
          )
        }
        const score =
          (last - s[S.CLEAN]) * 18 -
          (hit - perfect) * 0.05 -
          Math.max(0, dist - 14) * 2 +
          speed * 0.15 +
          incoming * 0.06
        if (!s[S.END] && s[S.CRASHES] === init[S.CRASHES] + 1 && score > rank) {
          rank = score
          fail = [...approach, ...exit, ...brake]
        }
      }
    }
    if (!fail) throw Error('Unable to clip the frame on this route')
    s.set(init)
    commit(fail)
    spoiled = true
    loss = s[S.TICK]
  } else {
    const action = search(failures > 2 ? 1600 : 330, failures > 1 ? 2 : 1)
    commit(action)
  }
  if (previous === s[S.CLEAN]) failures++
  else failures = 0
  previous = s[S.CLEAN]
  if (failures > 4) {
    commit(candidate())
    failures = 0
  }
}
console.log({
  room,
  style,
  steps: route.length,
  clean: s[S.CLEAN],
  total: s[S.TOTAL],
  ticks: s[S.TICK],
  lost: s[S.LOST],
  fixed: s[S.FIXED],
  crashes: s[S.CRASHES],
  frames: s[S.FRAME],
  perfect,
  loss,
  doors: s[S.RESCUES],
  plants: s[S.PLANTS],
  cleanRun: s[S.CLEAN_RUN],
  end: s[S.END],
})
if (!s[S.END] || (style === 'clean' && !s[S.CLEAN_RUN])) process.exitCode = 1
else
  writeFileSync(
    'tests/runs/' + style + '-' + room + '.json',
    JSON.stringify({
      room,
      style,
      ticks: s[S.TICK],
      lost: s[S.LOST],
      fixed: s[S.FIXED],
      plants: s[S.PLANTS],
      crashes: s[S.CRASHES],
      frames: s[S.FRAME],
      cleanRun: s[S.CLEAN_RUN],
      perfect,
      loss,
      route,
    }) + '\n'
  )
