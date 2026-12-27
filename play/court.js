import { S } from './layout.js'
import {
  TAU,
  ink,
  cream,
  mint,
  gold,
  clamp,
  linear,
  glow,
  box,
  oval,
  line,
  type,
  flash,
  path,
  surface,
} from './paint.js'
import { floor } from './wood.js'
import { roomBase, furniture, entrance, shutters } from './venue.js'
import { reflect, sphereArt, sweep } from './reflection.js'
import { rider } from './rider.js'
import { Tracks } from './tracks.js'

export class Court {
  constructor(canvas, art) {
    this.el = canvas
    this.c = canvas.getContext('2d', { alpha: false })
    this.art = art
    this.ball = sphereArt()
    this.tracks = new Tracks()
    this.room = -1
    this.rotated = false
    this.motion = true
  }
  reset(s, points = []) {
    this.tracks = new Tracks(points)
    if (this.room !== s[S.ROOM]) this.cache = null
    this.room = s[S.ROOM]
    this.w = s[S.WIDTH]
    this.h = s[S.HEIGHT]
    this.clip = null
    this.wipes = new Map()
    this.lastCount = 0
  }
  resize(width, height, density = window.devicePixelRatio || 1) {
    if (!width || !height) return
    this.dpr = Math.min(density, 2, Math.sqrt(3000000 / (width * height)))
    const w = Math.round(width * this.dpr),
      h = Math.round(height * this.dpr)
    if (this.el.width === w && this.el.height === h && this.viewport) return
    this.viewport = { w, h }
    this.el.width = w
    this.el.height = h
    this.rotated = h > w * 1.18
    this.cache = null
  }
  transform(c) {
    const { w, h } = this.viewport
    c.translate(w * 0.5, h * 0.5)
    if (this.rotated) c.rotate(-Math.PI / 2)
    c.scale(this.scale, this.scale)
    c.translate(-this.cx, -this.cy)
  }
  initBacking(s) {
    const { w, h } = this.viewport
    const portrait = this.rotated
    const spanX = portrait ? h : w,
      spanY = portrait ? w : h
    const border = portrait ? 19 : 24
    if (this.woodRoom !== this.room || this.woodRotated !== portrait) {
      this.wood = floor(s, portrait)
      this.woodRotated = portrait
      this.woodRoom = this.room
    }
    this.scale = Math.min(spanX / (this.w + S.DEPTH + 78), spanY / (this.h + border * 2))
    this.cx = (this.w + S.DEPTH - 42) * 0.5
    this.cy = this.h * 0.5
    const ext = Math.ceil(Math.max(spanX, spanY) / this.scale + 20)
    const back = surface(w, h)
    this.transform(back)
    roomBase(back, s, this.art, portrait, ext)
    back.drawImage(this.wood.raw, 0, 0, this.w, this.h)
    const props = surface(this.w, this.h, 2.25)
    furniture(props, s, this.art, portrait)
    this.cache = { base: back.canvas, props: props.canvas }
  }
  update(s) {
    this.tracks.update(s)
    // The rule changes on contact. Open the reflection out from the brush
    // over the next fifth of a second, in the direction of the actual pass.
    for (const [i, at] of this.wipes) {
      if (!this.motion || s[S.CELL + i] !== 1 || s[S.TICK] - at.tick >= 12) {
        this.wipes.delete(i)
        this.clip = null
      }
    }
    if (
      s[S.CLEAN] !== this.lastCount ||
      s[S.DIRTY] !== this.lastDirty ||
      s[S.FIXED] !== this.lastFixed ||
      s[S.LOST] !== this.lastLost
    ) {
      if (this.motion && s[S.CLEAN] > this.lastCount) {
        const cols = s[S.COLS]
        for (let i = 0; i < cols * s[S.ROWS]; i++) {
          if (s[S.RUBBED + i] !== s[S.TICK] || s[S.CELL + i] !== 1) continue
          this.wipes.set(i, {
            x: clamp(s[S.X] / S.TILE - (i % cols)),
            y: clamp(s[S.Y] / S.TILE - Math.floor(i / cols)),
            tick: s[S.TICK],
          })
        }
      }
      this.lastCount = s[S.CLEAN]
      this.lastDirty = s[S.DIRTY]
      this.lastFixed = s[S.FIXED]
      this.lastLost = s[S.LOST]
      this.clip = null
    }
  }
  lightMask(s) {
    if (this.clip && !this.wipes.size) return this.clip
    const p = new Path2D(),
      n = s[S.COLS]
    // Merge neighboring cells into one band. No seams in the reflection.
    for (let row = 0; row < s[S.ROWS]; row++) {
      for (let col = 0; col < n;) {
        if (s[S.CELL + row * n + col] !== 1) {
          col++
          continue
        }
        const origin = this.wipes.get(row * n + col)
        if (origin && this.motion) {
          const a = 0.86 * (1 - (s[S.TICK] - origin.tick) / 12) ** 2
          const d = S.TILE
          p.roundRect(
            (col + a * origin.x) * d,
            (row + a * origin.y) * d,
            (1 - a) * d,
            (1 - a) * d,
            Math.min(12, a * 38)
          )
          col++
          continue
        }
        const a = col
        while (
          col < n &&
          s[S.CELL + row * n + col] === 1 &&
          (!this.motion || !this.wipes.has(row * n + col))
        )
          col++
        p.rect(a * S.TILE, row * S.TILE, (col - a) * S.TILE, S.TILE)
      }
    }
    this.clip = p
    return p
  }
  blemishes(c, s, t) {
    const n = s[S.COLS] * s[S.ROWS],
      col = s[S.COLS],
      d = S.TILE
    const remaining = s[S.TOTAL] - s[S.CLEAN],
      late = this.contrast || remaining <= 6
    const pulse = this.motion ? Math.sin(t * 4) : 0
    for (let i = 0; i < n; i++) {
      const tile = s[S.CELL + i]
      if (tile < 0) continue
      const x = (i % col) * d,
        y = Math.floor(i / col) * d,
        age = s[S.TICK] - s[S.CHANGED + i]
      if (tile === 1) {
        if (age < 31 && this.motion) {
          c.save()
          c.globalAlpha = 1 - age / 31
          box(c, x + 1, y + 1, d - 2, d - 2, 0.8, '#fff9bb3a', '#fff8c3', 1.2)
          if (age < 22) {
            const p = x - 10 + age * 4
            c.beginPath()
            c.rect(x, y, d, d)
            c.clip()
            c.fillStyle = linear(c, p - 8, y, p + 9, y + 6, '#ffffd100', '#fffecaaf', '#fffbe300')
            c.fillRect(x, y, d, d)
          }
          flash(c, x + d * 0.75, y + 19 - age * 0.21, 3.5, '#fffef5')
          flash(c, x + 16, y + 33 - age * 0.35, 2.4, '#fffadd')
          c.restore()
        }
        continue
      }
      if (tile === 2) {
        box(c, x + 1, y + 1, d - 2, d - 2, 0.7, '#a6302267', '#ff5b34', 1.75)
        if (age < 30 && this.motion) {
          c.save()
          c.globalAlpha = 1 - age / 30
          box(c, x + 1, y + 1, d - 2, d - 2, 0.7, '#ff6c3d55', '#fff8ce', 2.6)
          c.restore()
        }
      }
      if (late || tile === 2) {
        const a = 4,
          b = d - 4,
          r = 7 + (late ? 2 * pulse : 0)
        for (const [sx, sy] of [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ]) {
          const x0 = x + (sx === 1 ? a : b),
            y0 = y + (sy === 1 ? a : b)
          line(c, [x0 + r * sx, y0, x0, y0, x0, y0 + r * sy], tile === 2 ? '#ffbe6c' : '#fff0b0', 1.65)
        }
      }
      if (tile === 0) {
        const a = x + d * 0.5,
          b = y + d * 0.5
        if (late) {
          oval(c, a, b, 6.6 + pulse, 6.6 + pulse, '#35212b9c', '#fff7c8', 1)
          flash(c, a, b, 3.1, '#fff3bd')
        } else {
          oval(c, a, b, 2.14, 2.14, '#2619155c', '#ffebba99', 0.64)
        }
      }
    }
  }
  render(s, time = 0, endTime = 0) {
    if (!this.viewport) return
    if (this.room !== s[S.ROOM]) this.reset(s)
    if (!this.cache) this.initBacking(s)
    const c = this.c,
      w = this.w,
      h = this.h,
      t = this.motion ? time : 0
    c.save()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.cache.base, 0, 0)
    this.transform(c)
    const ratio = s[S.CLEAN] / s[S.TOTAL]
    if (s[S.CLEAN]) {
      c.save()
      c.clip(this.lightMask(s))
      c.drawImage(this.wood.gloss, 0, 0, w, h)
      reflect(c, w, h, t, ratio, this.rotated, this.ball, this.art.promenade)
      c.restore()
    }
    if (this.motion) sweep(c, w, h, t)
    this.blemishes(c, s, t)
    this.tracks.draw(c, s)
    c.drawImage(this.cache.props, 0, 0, w, h)
    entrance(c, s, t, endTime)
    if (endTime < 1.24) rider(c, s, this.art, t, !this.motion)
    shutters(c, s, endTime, this.rotated)
    if (endTime > 1.12) {
      const show = this.motion ? clamp((endTime - 1.12) / 2.8) : 1
      this.tracks.draw(c, s, show)
      if (this.motion) {
        for (let j = 0; j < 45; j++) {
          const a = j * 2.42
          const x = (0.5 + 0.46 * Math.cos(a)) * w
          const y = (h * (0.12 + ((j * 31) % 65) * 0.012) + endTime * 25) % h
          c.save()
          c.translate(x, y)
          c.rotate(a + t * 1.5)
          c.fillStyle = [mint, gold, cream, '#fb552b'][j % 4]
          c.fillRect(-1.1, -2.8, 2.2, 5.6)
          c.restore()
        }
      }
    }
    c.restore()
  }
}
