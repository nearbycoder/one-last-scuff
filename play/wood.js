import { TAU, random, surface, linear, glow, box, line, oval, type, path, grain } from './paint.js'
import { S } from './layout.js'

// Plank ends are staggered. The same seed cuts both the sealed and raw stock,
// so grain and nail holes line up across the boundary of a fresh sweep.
function planks(c, w, h, polished) {
  const rng = random(7423)
  const oak = polished
    ? ['#ee9e4a', '#f7aa54', '#eb9542', '#e79548', '#fab65b', '#e8a149', '#f9b96b']
    : ['#926346', '#97694d', '#946748', '#9f7253', '#a16e4d', '#905f46', '#a47a56']
  const size = S.TILE / 5
  for (let j = 0; j < Math.round(h / size); j++) {
    const y = j * size
    let x = -(20 + rng() * 120)
    while (x < w) {
      let len = 84 + Math.floor(rng() * 100)
      c.fillStyle = oak[Math.floor(rng() * oak.length)]
      c.fillRect(x, y, len + 0.35, size + 0.45)
      c.fillStyle = 'rgba(42,17,9,.25)'
      c.fillRect(x, y, len, 0.58)
      c.fillRect(x, y, 0.7, size)
      c.fillStyle = 'rgba(255,228,162,.27)'
      c.fillRect(x, y + 0.54, len, 0.45)
      c.fillRect(x + 0.7, y, 0.5, size)
      for (let k = 0; k < 9; k++) {
        const ox = x + rng() * len * 0.6,
          oy = y + rng() * size,
          l = (x + len - ox) * (0.2 + rng() * 0.76)
        c.beginPath()
        c.moveTo(ox, oy)
        c.bezierCurveTo(ox + l * 0.4, oy + rng() * 2 - 1, ox + l * 0.6, oy + rng() * 1.9 - 0.9, ox + l, oy)
        c.strokeStyle = rng() > 0.4 ? '#55280f1c' : '#fff6bf26'
        c.lineWidth = 0.27 + rng() * 0.68
        c.stroke()
      }
      if (rng() < 0.24) {
        const knot = x + rng() * len
        oval(c, knot, y + size * 0.6, 3.4, 1.15, '#6529021e', '#401e0b21', 0.36)
        oval(c, knot, y + size * 0.6, 6.2, 1.84, null, '#5b331422', 0.35)
      }
      if (rng() < 0.54) {
        for (const oy of [2.6, 8]) oval(c, x + 2.1, y + oy, 0.64, 0.56, '#41242055')
      }
      x += len
    }
  }
  // Minute linear scratches catch the light in the varnish.
  for (let i = 0; i < 950; i++) {
    const x = rng() * w,
      y = rng() * h
    line(
      c,
      [x, y, x + rng() * 17, y + rng() - 0.5],
      rng() < 0.5 ? '#49170625' : '#ffedc733',
      0.33 + rng() * 0.4
    )
  }
}
function paintCourt(c, w, h, polished, room, portrait) {
  const ch = h / 2,
    cw = w / 2
  const ring = h * 0.165
  const paint = polished ? '#9e3028a8' : '#622929a6'
  const chalk = polished ? '#fff6c1ef' : '#ffe3b8bb'
  const teal = polished ? '#146161ae' : '#184547ab'
  const r = room === 0 ? 105 : h * 0.26
  c.lineWidth = 2
  c.strokeStyle = chalk
  c.strokeRect(8, 8, w - 16, h - 16)
  c.strokeStyle = paint
  c.lineWidth = 3.4
  c.strokeRect(4, 4, w - 8, h - 8)
  line(c, [cw, 8, cw, h - 8], chalk, 1.8)
  for (let k = 0; k < 2; k++) {
    c.save()
    if (k) {
      c.translate(w, h)
      c.rotate(Math.PI)
    }
    const paintW = r * 0.93,
      paintH = h * 0.34
    c.fillStyle = paint
    c.fillRect(9, ch - paintH * 0.5, paintW - 8, paintH)
    c.strokeStyle = chalk
    c.lineWidth = 1.85
    c.strokeRect(8, ch - paintH * 0.5, paintW - 8, paintH)
    c.beginPath()
    c.arc(paintW, ch, paintH * 0.42, -Math.PI * 0.5, Math.PI * 0.5)
    c.stroke()
    c.setLineDash([6, 4.8])
    c.beginPath()
    c.arc(paintW, ch, paintH * 0.42, Math.PI * 0.5, Math.PI * 1.5)
    c.stroke()
    c.setLineDash([])
    const arcR = h * 0.385
    c.beginPath()
    c.moveTo(9, ch - arcR)
    c.lineTo(r * 0.54, ch - arcR)
    c.arc(r * 0.54, ch, arcR, -Math.PI / 2, Math.PI / 2)
    c.lineTo(9, ch + arcR)
    c.lineWidth = 2.25
    c.strokeStyle = chalk
    c.stroke()
    for (let j = 0; j < 4; j++) {
      const xx = 29 + ((paintW - 42) * j) / 3
      for (const sign of [-1, 1])
        line(c, [xx, ch + paintH * 0.5 * sign, xx, ch + (paintH * 0.5 + 6) * sign], chalk, 2.2)
    }
    c.restore()
  }
  oval(c, cw, ch, ring, ring, teal, chalk, 2.4)
  oval(c, cw, ch, ring - 5, ring - 5, null, chalk, 1.1)
  c.save()
  c.translate(cw, ch)
  c.rotate((portrait ? Math.PI * 0.5 : 0) - 0.12)
  type(c, 'M', 0.5, 1, ring * 1.19, '#461e24ae', 'Varsity')
  type(c, 'M', -1, -1, ring * 1.19, chalk, 'Varsity')
  path(c, [-ring * 0.72, ring * 0.49, ring * 0.61, ring * 0.43, ring * 0.43, ring * 0.56], chalk)
  c.restore()
  // These are flooring seams, independent of the paint and wood strips.
  for (let x = 0; x < w; x += S.TILE) {
    for (let y = 0; y < h; y += S.TILE) {
      box(c, x + 0.5, y + 0.5, S.TILE - 1, S.TILE - 1, 1, null, polished ? '#6b3c203d' : '#3a1c134a', 0.76)
      line(c, [x + 0.9, y + S.TILE - 1, x + 0.9, y + 0.9, x + S.TILE - 1, y + 0.9], '#fff5c34c', 0.5)
    }
  }
}
function layer(w, h, polished, room, noise, portrait) {
  const c = surface(w, h, 2.5)
  planks(c, w, h, polished)
  paintCourt(c, w, h, polished, room, portrait)
  c.fillStyle = linear(
    c,
    -15,
    -42,
    w + 60,
    h + 120,
    polished ? '#ffea93a3' : '#1531376a',
    polished ? '#ffc24940' : '#ffc48b0d',
    polished ? '#ffdc7740' : '#f6b67c1c',
    polished ? '#ffc35b68' : '#18162c71'
  )
  c.fillRect(0, 0, w, h)
  c.fillStyle = glow(
    c,
    w * 0.53,
    h * 0.45,
    w * 0.63,
    polished ? '#ffdd773d' : '#fff5bb0a',
    polished ? '#9d37202b' : '#27172e56'
  )
  c.fillRect(0, 0, w, h)
  c.globalAlpha = polished ? 0.42 : 0.74
  c.fillStyle = c.createPattern(noise, 'repeat')
  c.fillRect(0, 0, w, h)
  c.globalAlpha = 1
  return c.canvas
}
export function floor(s, portrait) {
  const w = s[S.WIDTH],
    h = s[S.HEIGHT],
    room = s[S.ROOM]
  const noise = grain(803, 180, 0.27)
  return { raw: layer(w, h, false, room, noise, portrait), gloss: layer(w, h, true, room, noise, portrait) }
}
