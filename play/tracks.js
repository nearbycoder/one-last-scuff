import { S } from './layout.js'
import { clamp } from './paint.js'

// Keep the history separate from the current scuffs for the closing drawing.
// Short straight runs are coalesced. Each stamp records both actual shoe
// positions from the physics engine and a tick, never a cosmetic random mark.
export class Tracks {
  constructor(ink = []) {
    this.points = ink.slice(-7200)
    this.last = -1
  }
  update(s) {
    if (!s[S.STAMP]) {
      this.last = -1
      return
    }
    const p = this.points.at(-1)
    const t = s[S.TICK],
      connect = this.last === t - 1 ? 1 : 0
    this.last = t
    if (
      connect &&
      p &&
      p[6] === s[S.STAMP] &&
      Math.abs(p[2] - s[S.HEEL_LX]) + Math.abs(p[3] - s[S.HEEL_LY]) < 0.72 &&
      Math.abs(p[4] - s[S.HEEL_RX]) + Math.abs(p[5] - s[S.HEEL_RY]) < 0.72 &&
      [0, 1, 2, 3].every((i) => Math.floor(p[2 + i] / S.TILE) === Math.floor(s[S.HEEL_LX + i] / S.TILE))
    ) {
      // Standing still should never push the first skid out of a long run.
      p[0] = t
      return
    }
    this.points.push([t, connect, s[S.HEEL_LX], s[S.HEEL_LY], s[S.HEEL_RX], s[S.HEEL_RY], s[S.STAMP]])
    if (this.points.length > 7200) this.simplify()
  }
  simplify() {
    // Preserve stroke endpoints and crossings into new panels. Sample the
    // middle of older curves less densely to bound storage on marathon runs.
    let removed = -1
    this.points = this.points.filter((point, i, trace) => {
      if (
        point[1] &&
        i > removed + 1 &&
        i < 6000 &&
        trace[i + 1][1] &&
        point[6] === trace[i + 1][6] &&
        [2, 3, 4, 5].every((d) => Math.floor(point[d] / S.TILE) === Math.floor(trace[i + 1][d] / S.TILE))
      ) {
        removed = i
        return false
      }
      return true
    })
    if (this.points.length > 7000) this.points.splice(0, 1000)
  }
  draw(c, s, history = 0) {
    const cols = s[S.COLS],
      tile = S.TILE,
      w = s[S.WIDTH],
      h = s[S.HEIGHT]
    const list = this.points
    if (!list.length || (!history && !s[S.DIRTY])) return
    c.save()
    c.beginPath()
    if (history) c.rect(0, 0, w, h)
    else
      for (let i = 0; i < cols * s[S.ROWS]; i++) {
        if (s[S.CELL + i] === 2) c.rect((i % cols) * tile, Math.floor(i / cols) * tile, tile, tile)
      }
    c.clip()
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (let d of [2, 4]) {
      const total = history ? Math.ceil(list.length * clamp(history)) : list.length
      c.beginPath()
      for (let i = 0; i < total; i++) {
        const p = list[i]
        const x = p[d],
          y = p[d + 1]
        const index = Math.floor(x / tile) + Math.floor(y / tile) * cols
        if (x < 0 || x >= w || y < 0 || y >= h) continue
        if (!history && (s[S.CELL + index] !== 2 || p[0] < s[S.RUBBED + index])) continue
        const q = (p[1] && list[i - 1]) || p
        c.moveTo(q[d], q[d + 1])
        c.lineTo(x + 0.21, y + 0.16)
      }
      c.strokeStyle = history ? '#5223348f' : '#ffad624f'
      c.lineWidth = history ? 7 : 9.1
      c.stroke()
      c.strokeStyle = history ? '#fff5a0' : '#11131b'
      c.lineWidth = history ? 3.4 : 6.6
      c.stroke()
      if (!history) {
        c.save()
        c.translate(-0.52, 1.18)
        c.strokeStyle = '#7661496e'
        c.lineWidth = 0.86
        c.stroke()
        c.restore()
      }
    }
    c.restore()
  }
}
