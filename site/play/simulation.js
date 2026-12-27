// Thin ABI bridge. Rules, layout, timing, scoring and collisions live in Blood.
import { S } from './layout.js'

export { S }
export const STEP = 1 / 60
export const rooms = ['The Key', 'The Bleachers', 'The Last Square', 'Second Shift']

export async function loadMachine(binary) {
  if (!binary) {
    const response = await fetch(new URL('./scuff.wasm', import.meta.url))
    if (!response.ok) throw Error('Game engine unavailable (' + response.status + ')')
    binary = await response.arrayBuffer()
  }
  const { instance } = await WebAssembly.instantiate(binary)
  return new Machine(instance.exports)
}

class Machine {
  constructor(engine) {
    this.engine = engine
    engine.__wasm_call_ctors?.()
    this.ptr = engine.blood_alloc(S.SIZE * 8, 16)
    if (!this.ptr) throw Error('Could not allocate game state')
    this.s = new Float64Array(engine.memory.buffer, this.ptr, S.SIZE)
    this.start(0)
  }
  start(room, unlocked = room) {
    if (!this.engine.scuff_start(this.ptr, S.SIZE, room, unlocked) || this.s[S.VERSION] !== S.ABI)
      throw Error('Could not start this shift')
  }
  step(mask) {
    const verdict = this.engine.scuff_tick(this.ptr, S.SIZE, mask)
    if (!verdict) throw Error('Engine rejected a step')
    return verdict
  }
  next() {
    return Boolean(this.engine.scuff_next(this.ptr, S.SIZE))
  }
  copy() {
    return this.s.slice()
  }
  restore(snapshot) {
    if (!validate(snapshot, this.s)) return false
    this.s.set(snapshot)
    return true
  }
  free() {
    if (this.ptr) this.engine.blood_free(this.ptr, S.SIZE * 8)
    this.ptr = 0
  }
}

// Verify untrusted storage before copying it into a fresh, matching level.
function validate(v, start) {
  if (!v || v.length !== S.SIZE || !Array.from(v).every(Number.isFinite)) return false
  for (const i of [S.VERSION, S.ROOM, S.ROWS, S.COLS, S.WIDTH, S.HEIGHT, S.MOUTH, S.GAP, S.TOTAL])
    if (v[i] !== start[i]) return false
  if (
    v[S.X] < 0 ||
    v[S.X] > start[S.WIDTH] + S.DEPTH ||
    v[S.Y] < 0 ||
    v[S.Y] > start[S.HEIGHT] ||
    Math.hypot(v[S.VX], v[S.VY]) > 600 ||
    Math.abs(v[S.ANGLE]) > 1e7 ||
    Math.abs(v[S.YAW]) > 10 ||
    v[S.END] ||
    v[S.ADVANCE] !== -1 ||
    v[S.UNLOCK] !== start[S.UNLOCK]
  )
    return false
  let clean = 0,
    dirty = 0
  for (let i = 0; i < v[S.COLS] * v[S.ROWS]; i++) {
    const slot = i + S.CELL
    if (start[slot] < 0 ? v[slot] !== start[slot] : ![0, 1, 2].includes(v[slot])) return false
    if (v[slot] === 1) clean++
    if (v[slot] === 2) dirty++
  }
  return v[S.CLEAN] === clean && v[S.DIRTY] === dirty
}
