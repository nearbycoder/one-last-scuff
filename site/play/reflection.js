import { TAU, clamp, linear, oval, path, line, glow, flash, random, surface } from './paint.js'

// Counter-rotating dancers are drawn joint by joint. Hands meet at the same
// point and both inside feet follow the same beat as their partner's turn.
function dancer(c, x, y, dir, beat, turn, dress, warm, suit, lift) {
  const stride = Math.sin(beat) * 3.7,
    bounce = Math.abs(Math.cos(beat)) * 0.97
  c.save()
  c.translate(x, y + bounce)
  c.scale(dir, 1)
  const coat = dress ? warm : suit
  const shade = '#2b1a26'
  const head = 5.4
  const reach = 9 + turn * 3
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (let k of [-1, 1]) {
    const hip = k * 2,
      foot = 2 + k * (4 + stride * 0.82),
      knee = k * 2 + 2 + stride * 0.48
    line(c, [hip, 16, knee, 24, foot, 33, foot + 2.7, 33], shade, dress ? 3.4 : 4.1)
    line(c, [foot - 1, 33, foot + 3, 33], shade, 2.8)
  }
  line(c, [-3, 3, -6, 12, 1, 15], coat, 3.4)
  if (dress) {
    path(c, [-5, 2, 4, 2, 2, 13, 10 + lift, 23, 4 + lift, 25, -5 + lift, 25, -13 + lift, 23, -3, 13], coat)
    line(c, [0, 14, -3 + lift, 23], '#ffe2a644', 1.1)
    line(c, [1, 14, 6 + lift, 22], '#fff6bc33', 1.2)
  } else {
    path(c, [-6, 2, 5, 2, 4, 18, -4, 19], coat)
    path(c, [0, 2, 4, 2, 2, 10], '#ffecb6')
    path(c, [0, 2, 3, 3, 4, 2, 4, 4, 2, 3, 0, 4], shade)
  }
  line(c, [0, 2, 0, -1], shade, 3.4)
  oval(c, 1, -4, 4.25, 5.2, shade)
  if (!dress) oval(c, -0.3, -6, 4.8, 3.6, shade)
  else {
    oval(c, -2.3, -6.8, 5, 4.5, shade)
    oval(c, -4.7, -1.6, 3.2, 4, shade)
    oval(c, -4.6, -7.6, 1.8, 1.55, '#fbb545')
  }
  line(c, [3, 4, 6, 6 - turn * 3, reach, -2 - turn * 9], coat, 3.3)
  oval(c, reach, -2 - turn * 9, 1.8, 1.75, shade)
  c.restore()
}

function couple(c, x, y, t, offset, size, dress, suit) {
  const beat = t * 5.86 + offset
  const turn = 0.5 + 0.5 * Math.sin(beat * 0.47)
  const spin = Math.sin(beat * 0.17)
  const dist = 9 + turn * 3
  c.save()
  c.translate(x + spin * 7, y + Math.cos(offset + beat * 0.23) * 4)
  c.scale(size, size)
  // The partners trade foreground and background as they circle.
  const facing = Math.cos(beat * 0.17)
  const spread = Math.max(0.28, Math.abs(spin))
  const a = () => dancer(c, -dist * spread, 4 * facing, 1, beat, turn, true, dress, suit, spin * 2)
  const b = () => dancer(c, dist * spread, -4 * facing, -1, beat + Math.PI, turn, false, dress, suit, 0)
  if (facing > 0) {
    b()
    a()
  } else {
    a()
    b()
  }
  c.restore()
}

// Draw a shaded tiled sphere once. Its reflection moves very slightly and
// individual mirror pieces glint at different points in the rotation.
export function sphereArt() {
  const c = surface(102, 102, 3)
  c.translate(51, 51)
  const r = random(1978)
  const light = ['#ffdc85', '#fff7c6', '#ef8532', '#fff7be', '#e47731', '#ca5631']
  oval(c, 0, 0, 30, 30, '#f49927', '#fff5ad', 1.7)
  c.save()
  c.rotate(-0.32)
  for (let j = 0; j < 12; j++) {
    const a = -Math.PI / 2 + (j * Math.PI) / 12,
      b = a + Math.PI / 12
    const y1 = 30 * Math.sin(a),
      y2 = 30 * Math.sin(b)
    for (let k = 0; k < 13; k++) {
      const m = -Math.PI / 2 + (k * Math.PI) / 13,
        n = m + Math.PI / 13
      const x1 = 30 * Math.sin(m),
        x2 = 30 * Math.sin(n)
      path(
        c,
        [Math.cos(a) * x1, y1, Math.cos(a) * x2, y1, Math.cos(b) * x2, y2, Math.cos(b) * x1, y2],
        light[Math.floor(r() * 6)],
        '#fff4bc',
        0.7
      )
    }
  }
  c.fillStyle = glow(c, -9, -13, 38, '#fffde989', '#623d3421')
  c.beginPath()
  c.arc(0, 0, 30, 0, TAU)
  c.fill()
  c.restore()
  flash(c, -16, -20, 7, '#fffce8')
  flash(c, 21, 17, 5, '#fffce8')
  return c.canvas
}
export function reflect(c, w, h, t, ratio, portrait, ball, hall) {
  const x = w / 2,
    y = h / 2
  c.save()
  c.translate(x, y)
  if (portrait) {
    c.rotate(Math.PI / 2)
    ;[w, h] = [h, w]
  }
  const scale = Math.max(w / hall.width, h / hall.height)
  const dw = hall.width * scale,
    dh = hall.height * scale
  c.save()
  c.beginPath()
  c.rect(-w * 0.5, -h * 0.5, w, h)
  c.clip()
  c.globalAlpha = 0.28 + ratio * 0.29
  c.drawImage(hall, -dw * 0.5, -dh * 0.5, dw, dh)
  c.restore()
  const reach = Math.max(w, h)
  const flow = t * 0.32
  c.save()
  c.rotate(-0.25)
  // Raking bands of light from the high gym windows.
  const p = Math.sin(flow) * w * 0.25
  for (let i = -1; i <= 1; i++) {
    const k = p + w * 0.52 * i
    c.fillStyle = linear(c, k - 47, 0, k + 59, 0, '#fff3b800', '#fff1c648', '#ffecb800')
    c.fillRect(k - 47, -reach, 106, 2 * reach)
    c.fillStyle = '#fff9ce27'
    c.fillRect(k + 10, -reach, 6, 2 * reach)
  }
  c.restore()
  const r = Math.min(w, h) * 0.185
  c.save()
  c.globalAlpha = 0.24 + 0.62 * ratio
  c.fillStyle = glow(c, 0, 0, r * 2.1, '#fffeaf99', '#ffc04300')
  c.fillRect(-2.2 * r, -2.2 * r, r * 4.4, r * 4.4)
  for (let i = 0; i < 25; i++) {
    const a = i * 2.39996 + t * 0.073
    const len = (1.8 + 0.8 * Math.sin(i * 1.46 + flow)) * r
    c.save()
    c.rotate(a)
    path(
      c,
      [r * 0.58, -0.6, len, -r * 0.053, len, r * 0.11, r * 0.58, 0.68],
      linear(c, r * 0.5, 0, len, 0, '#fff4ab9e', '#fff7bb00')
    )
    c.restore()
  }
  c.drawImage(ball, -r, -r, 2 * r, 2 * r)
  c.restore()
  const twinkle = [0.34, 0.41, 0.51, 0.62, 0.72, 0.9]
  for (let i = 0; i < 80; i++) {
    const a = i * 4.184 + flow * (1 + (i % 4) * 0.12)
    const range = 0.21 + 0.92 * (((i * 37) % 97) / 97)
    const tx = w * 0.53 * Math.cos(a) * range,
      ty = h * 0.6 * Math.sin(a) * range
    c.save()
    c.translate(tx, ty)
    c.rotate(a * 0.7)
    c.globalAlpha = twinkle[i % 6] * (0.7 + Math.sin(i + 1.7 * t) * 0.26)
    c.fillStyle = i % 3 ? '#ffffd5' : '#ffea70'
    c.fillRect(-1.9, -0.88, 4.8, 1.73)
    if (i % 9 === 0) flash(c, 0, 0, 2 + 1.5 * Math.sin(t * 3 + i), '#ffffff')
    c.restore()
  }
  // A prom appears only in the intact finish.
  const q = Math.min(h, w) / 280
  const scene = partners(q, t, portrait)
  const span = 72 * q
  c.globalAlpha = 0.19 + ratio * 0.29
  c.drawImage(scene, 0, 0, 170, 170, -w * 0.345 - span / 2, -h * 0.18 - span / 2, span, span)
  c.drawImage(
    scene,
    170,
    0,
    170,
    170,
    w * 0.312 - span * 0.52,
    -h * 0.193 - span * 0.5,
    span * 1.08,
    span * 1.08
  )
  c.restore()
}
let cache
function partners(q, t, portrait) {
  if (!cache) cache = surface(340, 170)
  const c = cache
  c.clearRect(0, 0, 340, 170)
  c.save()
  couple(c, 82, 53, t, 2, 3.12, '#8a3331', '#281f2b')
  couple(c, 256, 52, t, 10.3, 3.12, '#284348', '#2b2739')
  c.restore()
  return c.canvas
}
export function sweep(c, w, h, t) {
  const pos = ((t * 0.115 + 0.14) % 1) * (w + h * 0.56 + 116) - h * 0.56 - 58
  c.save()
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  c.transform(1, 0, 0.5, 1, pos, 0)
  c.fillStyle = linear(c, -48, 0, 48, 0, '#fff2a000', '#fff0a529', '#fff7cb51', '#fff07911', '#ffeb8f00')
  c.fillRect(-48, 0, 96, h)
  c.fillStyle = '#fff0bf18'
  c.fillRect(0, 0, 3.1, h)
  c.restore()
}
