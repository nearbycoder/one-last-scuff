import { S } from './layout.js'
import { TAU, ink, cream, mint, gold, linear, glow, oval, box, line, path, flash, clamp } from './paint.js'

function wingtip(c, x, y, dir, heel, step) {
  c.save()
  c.translate(x, y)
  c.rotate(dir * (0.3 + 0.38 * step))
  // Stacked leather sole, laced upper, brogue toe and a little reflected light.
  box(c, -5.3, -8.6, 10.9, 19, 4.6, '#573018', '#140e10', 1.35)
  box(
    c,
    -5.1,
    -9.5,
    10.4,
    18.7,
    4.5,
    linear(c, -5, 0, 6, 0, '#4c4241', '#08131b', '#17202a', '#020b16'),
    '#0d0c10',
    1
  )
  line(c, [-4.7, -4.3, 0, -5.8, 4.2, -3.9], '#be9163', 0.65)
  for (let j = 0; j < 3; j++) line(c, [-2.3, -2.6 + j * 1.54, 2.1, -2 + j * 1.46], '#bfae94', 0.65)
  oval(c, -1.6, -7, 2, 0.74, '#ffefbf', null, 0, -0.47)
  if (heel) line(c, [-3.1, 8.7, 3, 8.7], '#ff8634', 1.15)
  c.restore()
}

// Draw in the local frame of the two brushes. Right is positive X, the
// buffer travels towards -Y. Body shear keeps both hands on the moving bar.
export function rider(c, s, art, now, still) {
  const yaw = s[S.ANGLE] + Math.PI / 2
  const spinning = s[S.SPIN] > 0
  const planted = s[S.STAMP] > 0
  const walk = still ? 0 : Math.sin(s[S.RIDE] * 0.116)
  const speed = clamp(s[S.SPEED] / 196)
  const kick = planted ? 0 : walk * speed
  const lean = still ? 0 : clamp(-s[S.YAW] / 3, -1, 1)
  c.save()
  c.translate(s[S.X], s[S.Y])
  c.rotate(yaw)
  const shoulder = 5.1 * lean + kick * 1.1
  const turn = clamp(lean * 0.13 + kick * 0.012, -0.23, 0.23)
  // June steps sideways, or crouches when forced against the rail.
  const idealY = s[S.Y] - Math.sin(s[S.ANGLE]) * 52
  const idealX = s[S.X] - Math.cos(s[S.ANGLE]) * 52
  const dx = clamp(idealX, -29, s[S.WIDTH] + S.DEPTH - 12) - idealX
  const diff = clamp(idealY, -5, s[S.HEIGHT] + 5) - idealY
  const drawBack = clamp(1 + (diff * Math.cos(yaw) - dx * Math.sin(yaw)) / 52, 0.43, 1)
  const hip = shoulder + (diff * Math.sin(yaw) + dx * Math.cos(yaw)) * 0.65
  const v = Math.max(s[S.LEFT], s[S.RIGHT])
  const sway = still ? 0 : Math.sin(now * 3) * 0.56
  const shimmy = still ? 0 : Math.sin(s[S.DRIVE] * 2.8) * v * 0.48
  c.save()
  c.translate(5, 6)
  c.scale(1, drawBack)
  c.globalAlpha = 0.58
  oval(c, 0, 2, 39, 22, '#28121599')
  oval(c, shoulder * 0.68, 46, 25, 21, '#2113248c')
  c.restore()
  // A narrow glint under each spinning pad and a trail of displaced wax.
  for (const d of [-1, 1]) {
    const rpm = s[d === 1 ? S.RIGHT : S.LEFT]
    if (rpm < 0.03) continue
    c.save()
    c.translate(S.PAD * d, 0)
    c.globalAlpha = rpm
    c.fillStyle = glow(c, 0, 0, 29, '#fffac4d9', '#ffd76000')
    c.fillRect(-30, -30, 60, 60)
    for (let i = 0; i < 3; i++) {
      const a = (still ? 0 : s[S.DRIVE] * 0.16 * d) + (i * TAU) / 3
      c.beginPath()
      c.arc(0, 0, 21, a, a + 1.48)
      c.lineWidth = 1.93
      c.strokeStyle = i % 2 ? '#fff9c2' : '#ffe8a0ab'
      c.stroke()
    }
    if (!still)
      for (let i = 0; i < 7; i++) {
        const phase = (s[S.TICK] / 22 + i * 0.143) % 1
        const dx = Math.sin(i * 33.7 + Math.floor(s[S.TICK] / 22 + i * 0.143) * 3.4) * 18 + 5 * d
        c.globalAlpha = rpm * (1 - phase) * 0.94
        flash(c, dx, 13 + phase * 29, 1.4 + phase * 0.68)
      }
    c.restore()
  }
  // The clipped front chevron stays visible at stream size.
  c.save()
  c.translate(0, -27 + (still ? 0 : Math.sin(now * 3.8)) * 0.64)
  path(c, [-7, 3, 0, -4.5, 7, 3, 0, 1], cream, ink, 1.3)
  c.restore()
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  for (let d of [-1, 1]) {
    const off = d === -1 ? S.HEEL_LX : S.HEEL_RX
    const ox = s[off] - s[S.X],
      oy = s[off + 1] - s[S.Y]
    const heelX = cos * ox + sin * oy,
      heelY = -sin * ox + cos * oy
    const fold = 1 - clamp(heelY / 56)
    const x = heelX + d * fold * 14 + (planted ? 0 : lean * 4.4 + Math.max(d * kick, 0) * 8 * d)
    const y = heelY + fold * 6 + (planted ? 0 : -d * kick * 6)
    const hipX = hip + d * 7.5,
      hipY = 51 * drawBack
    const kneeX = (hipX + x) * 0.5 + d * (2 + Math.abs(kick) * 1.7)
    const kneeY = (hipY + y) * 0.5
    c.lineCap = 'round'
    c.lineJoin = 'round'
    wingtip(c, x, y, d, planted, Math.max(0, d * kick))
    line(c, [hipX, hipY, kneeX, kneeY, x, y - 1.7], ink, 12)
    line(c, [hipX, hipY, kneeX, kneeY, x, y - 1.7], '#17504d', 9.5)
    line(c, [hipX - 2, hipY, kneeX - 2, kneeY, x - 2, y - 2.3], '#5c9d7c', 2)
    line(c, [x - 4, y - 2, x + 4, y - 1], '#e2ceb0', 2.1)
  }
  c.drawImage(art.buffer, -37.5, -20.5 + shimmy * 0.35, 75, 50)
  // Small enamel lamps on the two clutches show exactly which brush is live.
  for (const d of [-1, 1]) {
    let rpm = s[d === 1 ? S.RIGHT : S.LEFT]
    oval(c, d * 20, -0.8, 3.1, 3.1, '#321d1b', ink, 0.6)
    oval(c, d * 20, -1, 2.1, 2.1, rpm > 0.38 ? '#daffa9' : '#ffb459')
    if (rpm > 0.38) flash(c, d * 20, -1, 2, '#fffde2')
  }

  c.save()
  c.translate(0, 25.5 * drawBack)
  const stretch = spinning ? 1.14 : 1 + kick * 0.04
  c.transform(1, turn * 0.14, hip / 38, stretch * drawBack, shimmy * 0.28, sway * 0.56)
  c.drawImage(art.june, -25.5, -4, 51, 42)
  c.restore()
  if (spinning && !still) {
    for (let j = 0; j < 4; j++) {
      const a = now * 4 + (j * TAU) / 4
      flash(c, Math.cos(a) * 30, 42 + Math.sin(a) * 25, j % 2 ? 2.1 : 3, '#fff8ae')
    }
  }
  c.restore()
}
