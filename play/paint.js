export const TAU = Math.PI * 2
export const ink = '#081d25'
export const cream = '#ffe8af'
export const gold = '#ffb537'
export const mint = '#82e1c4'
export function clamp(x, low = 0, high = 1) {
  return Math.min(high, Math.max(low, x))
}
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function surface(w, h, scale = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const c = canvas.getContext('2d')
  c.scale(canvas.width / w, canvas.height / h)
  return c
}
export function linear(c, x1, y1, x2, y2, ...stops) {
  const g = c.createLinearGradient(x1, y1, x2, y2)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
export function glow(c, x, y, r, color, soft = 'rgba(0,0,0,0)') {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, soft)
  return g
}
export function box(c, x, y, w, h, r, bg, stroke, lw = 1) {
  c.beginPath()
  if (r) c.roundRect(x, y, w, h, r)
  else c.rect(x, y, w, h)
  if (bg) {
    c.fillStyle = bg
    c.fill()
  }
  if (stroke) {
    c.lineWidth = lw
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function oval(c, x, y, rx, ry, color, stroke = null, lw = 1, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, TAU)
  if (color) {
    c.fillStyle = color
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = lw
    c.stroke()
  }
}
export function path(c, pts, fill, stroke = null, lw = 1, close = true) {
  c.beginPath()
  c.moveTo(pts[0], pts[1])
  for (let k = 2; k < pts.length; k += 2) c.lineTo(pts[k], pts[k + 1])
  if (close) c.closePath()
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = lw
    c.stroke()
  }
}
export function line(c, pts, col, w = 1) {
  path(c, pts, null, col, w, false)
}
export function type(c, text, x, y, size, color, font = 'Condensed', align = 'center') {
  c.fillStyle = color
  c.font = size + 'px ' + font + ', sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
export function flash(c, x, y, r, color = cream) {
  path(
    c,
    [
      x,
      y - r * 1.5,
      x + r * 0.18,
      y - r * 0.23,
      x + r,
      y,
      x + r * 0.18,
      y + r * 0.18,
      x,
      y + r * 1.5,
      x - r * 0.2,
      y + r * 0.18,
      x - r,
      y,
      x - r * 0.2,
      y - r * 0.2,
    ],
    color
  )
}
export async function loadArt() {
  const result = {}
  await Promise.all(
    ['buffer', 'june', 'equipment', 'promenade'].map(async (name) => {
      const img = new Image()
      img.src = new URL('../assets/art/' + name + '.webp', import.meta.url)
      await img.decode()
      result[name] = img
    })
  )
  return result
}
export function prop(c, art, n, x, y, w, h = w, angle = 0) {
  const img = art.equipment
  const half = img.naturalWidth / 2
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.drawImage(img, (n % 2) * half, Math.floor(n / 2) * half, half, half, -w / 2, -h / 2, w, h)
  c.restore()
}
export function grain(seed, sz = 256, alpha = 0.18) {
  const c = surface(sz, sz)
  const img = c.createImageData(sz, sz)
  const r = random(seed)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() > 0.5 ? 252 : 13
    img.data[i] = v
    img.data[i + 1] = v - 4
    img.data[i + 2] = v - 8
    img.data[i + 3] = Math.floor(r() * r() * 255 * alpha)
  }
  c.putImageData(img, 0, 0)
  return c.canvas
}
