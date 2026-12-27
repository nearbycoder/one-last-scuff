// Browser-side camera and title art. Motion is limited to type, focus,
// glints and a camera over the unaltered illustrations and captured play.
export async function createGraphics() {
  const W = 1920,
    H = 1080
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d', { alpha: false })
  const cream = '#ffefc6',
    ink = '#051a23',
    yellow = '#ffb534',
    red = '#de4523'
  const art = {}
  const load = async (url) => {
    const im = new Image()
    im.src = url
    await im.decode()
    return im
  }
  await Promise.all(
    ['after-hours', 'wordmark', 'night-staff', 'promenade'].map(async (name) => {
      art[name] = await load('assets/art/' + name + '.webp')
    })
  )
  await Promise.all(
    ['Condensed', 'Varsity', 'Marker', 'Slab', 'DM'].map((font) => document.fonts.load('48px ' + font))
  )
  const bound = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
  const ease = (t) => t * t * (3 - 2 * t)
  const out = (t) => 1 - (1 - bound(t)) ** 3
  function layer(fn) {
    c.save()
    fn()
    c.restore()
  }
  function title(t, x, y, size, font, color, angle = 0, tracking = 0, align = 'center') {
    layer(() => {
      c.font = size + 'px ' + font
      c.letterSpacing = tracking + 'px'
      c.textBaseline = 'middle'
      c.textAlign = align
      c.translate(x, y)
      c.rotate(angle)
      c.fillStyle = color
      c.fillText(t, 0, 0)
    })
  }
  function sparkle(x, y, size, angle, color = cream) {
    layer(() => {
      c.translate(x, y)
      c.rotate(angle)
      c.beginPath()
      c.moveTo(0, -size)
      for (let j = 0; j < 4; j++) {
        c.rotate(Math.PI * 0.5)
        c.quadraticCurveTo(-size * 0.05, -size * 0.05, 0, -size)
      }
      c.fillStyle = color
      c.fill()
    })
  }
  function crop(im, zoom = 1, x = 0.5, y = 0.5) {
    const ratio = Math.max(W / im.width, H / im.height) * zoom
    const wr = W / ratio,
      hr = H / ratio
    c.drawImage(
      im,
      bound(x * im.width - wr / 2, 0, im.width - wr),
      bound(y * im.height - hr / 2, 0, im.height - hr),
      wr,
      hr,
      0,
      0,
      W,
      H
    )
  }
  function darken(strength = 1) {
    const light = c.createLinearGradient(0, 0, W * 0.61, 0)
    light.addColorStop(0, '#031822dd')
    light.addColorStop(0.49, '#0417208c')
    light.addColorStop(1, '#00172200')
    layer(() => {
      c.globalAlpha = strength
      c.fillStyle = light
      c.fillRect(0, 0, W, H)
    })
  }
  function logo(x, y, w) {
    const im = art.wordmark
    layer(() => {
      c.shadowColor = '#03141da8'
      c.shadowBlur = 21
      c.shadowOffsetY = 23
      c.drawImage(im, x, y, w, (im.height * w) / im.width)
    })
  }
  function ribbon(text, x, y, w, bg = red, color = cream, turn = -0.058) {
    layer(() => {
      c.translate(x, y)
      c.rotate(turn)
      c.transform(1, 0, -0.15, 1, 0, 0)
      c.fillStyle = ink
      c.fillRect(-w / 2 + 5, -47 + 7, w, 94)
      c.fillStyle = bg
      c.fillRect(-w / 2, -47, w, 94)
      c.strokeStyle = color
      c.lineWidth = 2.5
      c.strokeRect(-w / 2 + 7, -40, w - 14, 80)
      title(text, 0, 1, 52, 'Condensed', color, 0, 2)
    })
  }
  function poster() {
    crop(art.promenade, 1, 0.56, 0.5)
    layer(() => {
      const g = c.createLinearGradient(0, 0, W, 0)
      g.addColorStop(0, '#021620fa')
      g.addColorStop(0.28, '#021620d8')
      g.addColorStop(0.85, '#0216202d')
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      const im = art['night-staff']
      c.shadowColor = '#00161bdb'
      c.shadowBlur = 24
      c.shadowOffsetX = -14
      c.drawImage(im, 890, 20, 960, (960 * im.height) / im.width)
    })
    logo(88, 112, 904)
    ribbon('GAMEPLAY TRAILER', 508, 866, 500)
  }
  function marquee(name, t) {
    const opening = name === 'opening',
      end = name === 'closing'
    crop(art['after-hours'], opening ? 1.06 - 0.06 * ease(t) : 1, 0.5, 0.5)
    darken(opening ? 0.72 : 0.32)
    if (name === 'cover') {
      logo(76, 155, 862)
      return
    }
    if (opening) {
      layer(() => {
        const p = out(t * 5)
        c.translate(455, 410 + (1 - p) * 45)
        c.rotate(-0.082)
        c.globalAlpha = 0.25 + 0.75 * p
        title('MARLOW', 3, 14, 150, 'Varsity', red, 0, -3)
        title('MARLOW', 0, 3, 150, 'Varsity', cream, 0, -3)
        title('H I G H', 0, 134, 93, 'Varsity', cream, 0, 1)
        c.fillStyle = red
        c.fillRect(-346, 119, 145, 9)
        c.fillRect(201, 119, 145, 9)
        c.fillStyle = yellow
        c.fillRect(-346, 134, 145, 4)
        c.fillRect(201, 134, 145, 4)
        if (t > 0.27) {
          c.globalAlpha = out((t - 0.27) * 6)
          title('Prom Night ’78', 0, 253, 77, 'Marker', yellow, -0.018, -2)
        }
      })
      sparkle(219, 224, 32 + 16 * Math.sin(t * 7), 0.14)
      sparkle(717, 176, 19 + 15 * Math.cos(t * 6), 0.14, yellow)
    } else if (end) {
      const rise = out(t * 6)
      const w = 785 + 65 * rise
      logo(489 - w / 2, 116 + 65 * (1 - rise), w)
      if (t > 0.145) {
        layer(() => {
          const show = out((t - 0.145) * 7)
          c.globalAlpha = show
          ribbon('PLAY FREE IN YOUR BROWSER', 447, 803 + (1 - show) * 30, 648, red, cream, -0.027)
        })
      }
      if (t > 0.36) {
        layer(() => {
          c.globalAlpha = out((t - 0.36) * 6)
          c.shadowColor = '#02131c'
          c.shadowBlur = 7
          title('nearbycoder.github.io/one-last-scuff/', 439, 923, 38, 'Condensed', cream, -0.027, 1)
        })
      }
      if (t > 0.94) {
        c.fillStyle = 'rgba(4,20,26,' + ease(bound((t - 0.94) / 0.06)) + ')'
        c.fillRect(0, 0, W, H)
      }
    }
  }
  window.frame = async ({ name, fraction: t, room, tick, frame, at }, size = W, res = H) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalAlpha = 1
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.fillStyle = ink
    c.fillRect(0, 0, W, H)
    if (name === 'poster') poster()
    else if (room == null) marquee(name, t)
    else {
      const im = await load('./reel/' + room + '-' + tick + '.jpg')
      const u = ease(t)
      switch (name) {
        case 'light':
          crop(im, 2.35 - 0.49 * u, 0.366 + 0.104 * u, 0.392 + 0.063 * u)
          break
        case 'heels':
          crop(im, 2.43 - 0.38 * u, 0.57 - 0.126 * u, 0.455)
          break
        case 'key':
          crop(im, 1.4 + 0.09 * u, 0.55 - 0.208 * Math.sin(t * 2.6), 0.45)
          break
        case 'first-skid':
          crop(im, 1.95 - 0.35 * u, 0.458 + 0.049 * u, 0.459)
          break
        case 'jamb':
          crop(im, 1 + 1.26 * u, 0.5 + 0.207 * u, 0.5 - 0.085 * u)
          break
        case 'spin':
          crop(im, 2.26 - 0.45 * u, 0.707 - 0.041 * u, 0.415)
          break
        case 'damage': {
          crop(im, 1 + 0.34 * out(t * 2), 0.5 + 0.043 * u, 0.475)
          if (t > 0.16) {
            layer(() => {
              const p = out((t - 0.16) * 10)
              c.translate(481, 721)
              c.scale(1.3 - 0.3 * p, 1.3 - 0.3 * p)
              c.globalAlpha = p
              ribbon('−12 PANELS', 0, 0, 347, '#a02b20', '#fff1c5', -0.086)
            })
          }
          break
        }
        case 'dance':
          crop(im, 1.8 - 0.21 * u, 0.599 - 0.276 * u, 0.567 - 0.15 * ease(bound((t - 0.3) / 0.7)))
          break
        case 'ticket':
          crop(im, 2.72 + 0.36 * u, 0.5, 0.605)
          break
        case 'park':
          crop(im, 1 + 0.86 * u, 0.5 + 0.229 * u, 0.47)
          break
        case 'drawing': {
          const a = ease(bound(t * 2.82))
          crop(im, 1.86 - 0.86 * a, 0.729 - 0.229 * a, 0.47 + 0.03 * a)
          break
        }
        default:
          crop(im)
      }
      im.src = ''
    }
    if (size !== W || res !== H) {
      const out = document.createElement('canvas')
      out.width = size
      out.height = res
      const draw = out.getContext('2d')
      draw.imageSmoothingQuality = 'high'
      const ratio = Math.max(size / W, res / H)
      draw.drawImage(canvas, 0, (res - H * ratio) * 0.15, W * ratio, H * ratio)
      return out.toDataURL('image/jpeg', 0.94)
    }
    return canvas.toDataURL('image/jpeg', 0.964)
  }
}
