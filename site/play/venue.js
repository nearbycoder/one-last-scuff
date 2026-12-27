import { S } from './layout.js'
import {
  TAU,
  ink,
  cream,
  mint,
  gold,
  random,
  box,
  oval,
  line,
  linear,
  type,
  prop,
  glow,
  path,
  flash,
  grain,
} from './paint.js'

function lamp(c, x, y, size = 1) {
  const r = 9 * size
  c.fillStyle = glow(c, x, y, r, '#ffb834bf', '#ff7f1600')
  c.fillRect(x - r, y - r, r * 2, r * 2)
  oval(c, x, y, size * 2, size * 2.5, '#ffba39')
  oval(c, x - 0.22, y - 0.4, size * 1.47, size * 1.83, '#fff7bd')
}

// Rows of bleacher faces, the overhang beneath their aluminum trim, screws,
// rubber caps, pale plank ends and a few curled bits of crepe paper.
function benches(c, w, height, r, bright = false) {
  const n = Math.ceil(height / 11)
  box(c, 0, 0, w, n * 11, 1, '#061824')
  for (let j = 0; j < n; j++) {
    const y = j * 11
    const shade = linear(
      c,
      0,
      y,
      0,
      y + 10,
      ...(bright
        ? ['#ffe494', '#aa4e25', '#914322', '#4a241e']
        : ['#b66838', '#763f2b', '#5e362c', '#231e23'])
    )
    box(c, 0, y, w, 9.8, 0.8, shade, '#311f1dcc', 0.45)
    for (let i = 0; i < w; i += 45) {
      for (let k = 0; k < 4; k++) {
        const x = i + r() * 9,
          yy = y + r() * 6 + 1
        line(c, [x, yy, Math.min(w, x + 29 * r()), yy - 0.23], '#28161b45', 0.55)
      }
      oval(c, i + 3, y + 4, 0.8, 0.8, '#301d22', '#ffcd8177', 0.33)
    }
    line(c, [1, y + 0.6, w - 1, y + 0.6], bright ? '#ffdf99' : '#e683426e', 0.76)
  }
  for (let i = 0; i <= w; i += w / (bright ? 3 : 7)) {
    box(c, i - 1.4, 0, 2.8, n * 11, 0.9, linear(c, i - 1, 0, i + 1, 0, '#9d8b67', '#394347', '#1d1e22'))
  }
  line(c, [0, n * 11, w, n * 11], '#070f17', 2)
}
function streamers(c, x, y, l, fall, r, flags = true) {
  c.save()
  c.translate(x, y)
  const color = ['#b04e2b', '#174d52', '#d6a358', '#b73723', '#358178']
  const amp = (i) => fall * Math.sin(i * Math.PI)
  c.beginPath()
  c.moveTo(0, 0)
  for (let i = 0; i <= 50; i++) c.lineTo((i / 50) * l, amp(i / 50))
  c.strokeStyle = '#09161e'
  c.lineWidth = 1.65
  c.stroke()
  const n = Math.floor(l / 14)
  for (let i = 0; i < n; i++) {
    const j = i / n,
      k = (i + 0.72) / n
    const dy = amp(j)
    if (flags) {
      let tint = color[(i + Math.floor(x + 512)) % color.length]
      path(c, [j * l, dy, k * l, amp(k), j * l + 4 + r() * 6, dy + 9 + r() * 4], tint, '#051c2677', 0.8)
      line(c, [j * l, dy, j * l + 2, dy + 4], '#fff2ae5c', 0.6)
    } else {
      line(c, [j * l, dy, j * l, dy + 3], ink, 0.88)
      lamp(c, j * l, dy + 3, 0.83)
    }
  }
  c.restore()
}
function rim(c, len, flip = false) {
  const n = Math.ceil(len / 47),
    size = len / n
  for (let k = 0; k < n; k++) {
    const x = k * size
    box(
      c,
      x + 1,
      -13,
      size - 2,
      12,
      1.9,
      linear(c, 0, -13, 0, -1, '#14212b', '#17464b', '#21665e', '#11363b'),
      ink,
      1
    )
    line(c, [x + 2, -10, x + size - 2, -10], '#3b86756e', 0.68)
    line(c, [x + 2, -4, x + size - 2, -4], '#80bd8d8c', 0.77)
    line(c, [x + 1, -1, x + size - 1, -1], '#091b20', 2.2)
    for (const a of [x + 3, x + size - 4]) oval(c, a, -7, 0.72, 0.72, '#081823', '#6fa48768', 0.38)
  }
}
function outer(c, w, h, art, r, portrait, ext) {
  const board = linear(c, 0, -h * 0.46, 0, h * 1.36, '#04151f', '#144048', '#0a262e', '#04191e')
  c.fillStyle = board
  c.fillRect(-ext, -ext, w + 2 * ext, h + 2 * ext)
  for (let i = -ext; i < w + ext; i += 16) {
    line(c, [i, -ext, i, h + ext], '#8bdfc215', 0.8)
    line(c, [i + 1, -ext, i + 1, h + ext], '#010d1590', 0.6)
  }
  for (let k = 0; k < 2; k++) {
    c.save()
    if (k) {
      c.translate(w, h)
      c.rotate(Math.PI)
    }
    c.save()
    c.translate(-12, -110)
    benches(c, w + 24, 87, r)
    c.restore()
    c.fillStyle = linear(c, 0, -116, 0, -12, '#011019cc', '#0415229c', '#081d2659')
    c.fillRect(-17, -117, w + 34, 104)
    streamers(c, -92, -54, w * 0.68, 28, r, !!k)
    streamers(c, w * 0.55, -52, w * 0.65, 27, r, !k)
    streamers(c, 0, -77, w, 40, r, !!k)
    rim(c, w)
    c.restore()
  }
  c.save()
  c.translate(0, h)
  c.rotate(-Math.PI / 2)
  rim(c, h)
  c.restore()
  // Gym walls to either side of the lit court.
  c.save()
  c.translate(-54, h + 45)
  c.rotate(-Math.PI / 2)
  box(c, 0, -18, h + 90, 46, 4, '#071823', '#275058')
  box(c, 1, -14, h + 88, 37, 2, '#0b343d', '#14222b')
  for (let k = 0; k < 12; k++) {
    const x = 1 + (k * (h + 88)) / 12
    box(c, x, -13, (h + 88) / 12 - 1, 35, 2, '#113e41', '#061a24', 1.7)
    line(c, [x + 2, -10, x + 2, 17], '#2b6668', 0.9)
  }
  c.restore()
  for (let i = 0; i < 2; i++) {
    const tx = i ? w - 52 : 18,
      ty = i ? h + 29 : -27
    prop(c, art, 3, tx, ty, 56, 56, i === 0 ? -0.28 : 0.21)
  }
  // Haze falls away outside the lights.
  c.fillStyle = glow(c, w * 0.5, h * 0.5, w * 0.95, '#01152000', '#061019de')
  c.fillRect(-ext, -ext, w + 2 * ext, h + ext * 2)
  c.fillStyle = c.createPattern(grain(356, 256, 0.14), 'repeat')
  c.fillRect(-ext, -ext, w + ext * 2, h + ext * 2)
}
function locker(c, w, h, mouth, half, art, portrait) {
  for (const [top, len] of [
    [0, mouth - half],
    [mouth + half, h - mouth - half],
  ]) {
    c.save()
    c.translate(w, top)
    c.rotate(Math.PI * 0.5)
    rim(c, len)
    c.restore()
  }
  c.save()
  c.translate(w, mouth)
  const len = S.DEPTH
  // The service entrance is a deep alcove, inset beyond the court.
  box(c, 1, -half - 12, len + 10, half * 2 + 24, 5, '#021017', '#010b13', 4)
  box(c, 0, -half - 6, len + 4, half * 2 + 12, 3, '#8f4f36', '#e69a54', 1.5)
  box(
    c,
    0,
    -half,
    len,
    half * 2,
    2,
    linear(c, 0, -half, 0, half, '#09252c', '#134941', '#144e46', '#0e3a36', '#071f26'),
    ink,
    1.8
  )
  for (let i = 5; i < len - 3; i += 3) {
    line(c, [i, -half + 1, i, half - 1], '#050f1c7a', 1.1)
    line(c, [i + 1, -half + 1, i + 1, half - 1], '#94d99613', 0.87)
  }
  box(c, 5, -half + 7, len - 12, half * 2 - 14, 3, null, '#cae2af54', 1.4)
  for (let i = -half; i <= half; i += 9) {
    path(c, [-1, i + 7, 3, i + 3, 3, i + 7, -1, i + 11], i < half - 3 ? '#ffca53af' : '#0000')
  }
  c.save()
  c.translate(79, 0)
  c.rotate(portrait ? Math.PI / 2 : 0)
  type(c, 'CLOSET', 0, -4, 15, '#caebbc', 'Condensed')
  type(c, 'RUBBER MAT', 0, 8, 7.5, '#87bea1')
  c.restore()
  for (const k of [-1, 1]) {
    const y = k * (half + 7)
    box(
      c,
      -4,
      y - 5,
      25,
      10,
      1,
      linear(c, -4, 0, 21, 0, '#411c14', '#e75220', '#f58c38', '#822417'),
      ink,
      1.2
    )
    for (let i = 0; i < 3; i++) line(c, [i * 6, y - 3, i * 6 + 4, y + 3], '#ffdd81', 2.5)
    lamp(c, 27, y, 1)
    lamp(c, len - 5, y, 1)
  }
  const below = mouth + half + 60 < h + 10
  const side = below ? 1 : -1
  c.save()
  c.translate(62, (half + 41) * side)
  if (portrait) c.rotate(Math.PI / 2)
  oval(c, 4, 4, 33, 29, '#05151ebd')
  prop(c, art, 2, 0, 0, 65, 65, 0.03)
  c.restore()
  c.save()
  c.translate(len - 14, -side * (half + 35))
  if (portrait) c.rotate(Math.PI / 2)
  if ((side === 1 ? mouth - half : h - mouth - half) > 41) prop(c, art, 3, 0, 0, 62, 62, -0.16)
  c.restore()
  c.restore()
}
export function roomBase(c, s, art, portrait, ext) {
  const w = s[S.WIDTH],
    h = s[S.HEIGHT]
  const r = random(502)
  outer(c, w, h, art, r, portrait, ext)
  locker(c, w, h, s[S.MOUTH], s[S.GAP], art, portrait)
  c.save()
  c.translate(-37, h * 0.5)
  c.rotate(-Math.PI / 2)
  prop(c, art, 0, 0, 0, 86, 86)
  c.restore()
}
export function furniture(c, s, art, portrait) {
  const cols = s[S.COLS],
    h = s[S.HEIGHT],
    w = s[S.WIDTH],
    tile = S.TILE
  const r = random(121)
  for (let i = 0; i < cols * s[S.ROWS]; i++) {
    const f = s[S.CELL + i],
      x = ((i % cols) + 0.5) * tile,
      y = (Math.floor(i / cols) + 0.5) * tile
    if (f >= 0) continue
    c.save()
    c.translate(x, y)
    if (f === -1) {
      oval(c, 4, 6, 25, 25, '#20182075')
      oval(c, 1, 1, 23, 23, '#19222a', ink, 1.5)
      oval(c, 0, -1, 21, 21, linear(c, -17, -16, 17, 16, '#ef7b42', '#d0371d', '#671c20'), ink, 1.2)
      oval(c, 0, -2, 17.2, 17.2, '#a92e1b', '#ffc077', 1)
      oval(c, 0, -2, 14, 14, null, '#641521', 1)
      for (let a = 0; a < 12; a++) {
        const u = (a * TAU) / 12
        line(
          c,
          [15.6 * Math.cos(u), 15.6 * Math.sin(u) - 2, 16.8 * Math.cos(u), 16.8 * Math.sin(u) - 2],
          '#ffe6aa',
          0.78
        )
      }
      if (portrait) c.rotate(Math.PI / 2)
      type(c, 'M', 0, -2, 15, cream, 'Varsity')
    } else if (f === -2) {
      if (i % cols && s[S.CELL + i - 1] === -2) {
        c.restore()
        continue
      }
      c.translate(tile, 0)
      if (y > h * 0.5) c.rotate(Math.PI)
      box(c, -tile * 1.5 + 2, -23, tile * 3 - 1, 51, 2, '#27142168')
      c.translate(-tile * 1.5, -29)
      benches(c, tile * 3, 41, r, true)
      line(c, [0, 44, 0, 50, tile * 3, 50, tile * 3, 44], ink, 3.6)
      line(c, [0, 43, 0, 49, tile * 3, 49, tile * 3, 43], '#c2ceac', 1.8)
    } else {
      oval(c, 3, 6, 21, 21, '#3a182666')
      prop(c, art, 1, 0, 0, 56, 56, (portrait ? Math.PI / 2 : 0) + (i % 2 ? -0.43 : 0.12))
    }
    c.restore()
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  for (let i = 0; i < 4; i++) {
    c.save()
    if (i % 2) c.translate(w, h)
    if (i === 1) c.rotate(Math.PI)
    if (i === 2) {
      c.translate(0, h)
      c.rotate(-Math.PI / 2)
    }
    if (i === 3) {
      c.translate(0, -h)
      c.rotate(Math.PI / 2)
    }
    c.fillStyle = linear(c, 0, 0, 0, 14, '#26152359', '#3524260c', '#10162600')
    c.fillRect(0, 0, i < 2 ? w : h, 14)
    c.restore()
  }
  c.restore()
}
export function entrance(c, s, t, won) {
  const complete = s[S.GOAL] > 0
  c.save()
  c.translate(s[S.WIDTH], s[S.MOUTH])
  if (complete) {
    for (let k = -1; k < 2; k += 2) {
      const y = (s[S.GAP] + 7) * k
      for (let i = 39; i <= 112; i += 12) lamp(c, i, y, 1.06 + 0.14 * Math.sin(t * 5 + i))
    }
    box(c, 3, -s[S.GAP] + 2, S.DEPTH - 6, s[S.GAP] * 2 - 4, 3, null, '#c8ffaccc', 2)
  }
  for (let i = 0; i < 2; i++) {
    const x = 17 + i * 10
    c.globalAlpha = complete ? 0.82 + 0.18 * Math.sin(5 * t - i) : 0.46
    line(c, [x, -9, x + 7, 0, x, 9], complete ? '#dcffa6' : mint, 3.9)
  }
  c.restore()
}
export function shutters(c, s, endTime, portrait) {
  if (!endTime) return
  const amount = Math.max(0, Math.min(1, (endTime - 0.38) / 0.74))
  if (!amount) return
  const h = s[S.GAP],
    w = S.DEPTH
  c.save()
  c.translate(s[S.WIDTH] + 1, s[S.MOUTH])
  for (let k of [-1, 1]) {
    c.save()
    c.scale(1, k)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    c.translate(0, h * (1 - amount))
    box(c, 0, 0, w, h, 0, linear(c, 0, 0, w, 0, '#18424a', '#296361', '#163b42'), ink, 2.7)
    for (let i = 2; i < h; i += 5) line(c, [3, i, w - 1, i], '#091f28b0', 0.8)
    line(c, [5, 1, w - 4, 1], '#80bd99', 1.25)
    c.restore()
  }
  if (amount === 1) {
    c.translate(w * 0.5, 0)
    c.rotate(portrait ? Math.PI / 2 - 0.13 : -0.13)
    box(c, -32, -11, 64, 22, 1.5, '#ffda89', ink, 1.7)
    type(c, 'CLOCKED OUT', 0, 0, 10.6, ink)
  }
  c.restore()
}
