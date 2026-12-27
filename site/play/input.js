// Track independent sources. Releasing a pointer never drops a held key,
// and a focus change or disconnected controller cannot leave a pad stuck.
export class Input {
  constructor(app) {
    this.app = app
    this.keys = new Set()
    this.fingers = new Map()
    this.gamepad = 0
    this.prev = []
    this.blocked = false
    this.mousePads = 0
    this.source = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'
    this.pedals = document.querySelector('#pedals')
    this.pads = [...this.pedals.children]
    this.court = document.querySelector('#court')
    this.arena = document.querySelector('#game')
    this.last = -1
    this.install()
  }
  setSource(source) {
    if (source === this.source && document.body.dataset.device === source) return
    this.source = source
    document.body.dataset.device = source
    const names = source === 'pad' ? ['LB', 'LB + RB', 'RB', 'A'] : ['A', 'A + D', 'D', 'Space']
    this.pads.forEach((b, i) => (b.querySelector('.keys').textContent = names[i]))
    document.querySelector('#quick kbd').textContent = source === 'pad' ? 'X' : 'R'
  }
  clear() {
    this.keys.clear()
    this.fingers.clear()
    this.mousePads = 0
    this.gamepad = 0
    this.blocked = true
    this.update()
  }
  get mask() {
    let m = this.gamepad | this.mousePads
    for (const bit of this.fingers.values()) m |= bit
    for (const code of this.keys) m |= keyMap[code]
    return m
  }
  update() {
    const mask = this.mask
    if (this.last === mask) return
    this.last = mask
    for (const btn of this.pads) {
      const input = Number(btn.dataset.input)
      const pressed = (mask & input) === input
      btn.classList.toggle('held', pressed)
      btn.setAttribute('aria-pressed', String(pressed))
    }
  }
  focusMove(dir, across = false) {
    const buttons = [
      ...document.querySelectorAll('#menu button:not(:disabled),#menu input,#menu a'),
    ].filter((b) => b.offsetWidth > 0)
    if (!buttons.length) return
    const focused = document.activeElement
    if (across && focused.type === 'range') {
      if (dir < 0) focused.stepDown()
      else focused.stepUp()
      focused.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    const pos = buttons.indexOf(focused)
    buttons[(pos + dir + buttons.length) % buttons.length].focus()
  }
  confirm() {
    const active = document.activeElement
    if (active.closest('#menu') && active.type !== 'range') active.click()
    else document.querySelector('#menu [data-main]')?.click()
  }
  keydown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
    const code = e.code,
      app = this.app
    this.setSource('keys')
    if (code === 'KeyM') {
      e.preventDefault()
      if (!e.repeat) app.action('mute')
      return
    }
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault()
      if (!e.repeat) app.back()
      return
    }
    if (app.running) {
      if (code in keyMap) {
        e.preventDefault()
        if (!e.repeat) {
          app.mixer.unlock()
          this.keys.add(code)
          this.update()
        }
        return
      }
      if (code === 'KeyR') {
        e.preventDefault()
        if (!e.repeat) app.action('retry')
      } else if (code === 'Enter' && !e.repeat && !e.target.closest('button')) {
        e.preventDefault()
        app.action('pause')
      }
      return
    }
    if (app.mode === 'reveal') {
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault()
        if (!e.repeat) app.action('skip')
      }
      return
    }
    if (code === 'KeyR' && ['pause', 'clear', 'final'].includes(app.mode)) {
      e.preventDefault()
      if (!e.repeat) app.action('retry')
      return
    }
    const dir = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyD: 1 }[code]
    if (dir) {
      e.preventDefault()
      this.focusMove(dir, ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code))
    } else if (code === 'Enter' || code === 'Space') {
      e.preventDefault()
      if (!e.repeat) this.confirm()
    }
  }
  install() {
    this.setSource(this.source)
    window.addEventListener('keydown', (e) => this.keydown(e))
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code)
      this.update()
    })
    window.addEventListener('blur', () => {
      this.clear()
      this.app.hide()
    })
    window.addEventListener('pagehide', () => this.app.hide())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.app.hide()
    })
    document.addEventListener('pointerdown', () => this.app.mixer.unlock(), { capture: true })
    document.addEventListener(
      'pointerdown',
      (e) => {
        this.setSource(e.pointerType === 'mouse' ? 'mouse' : 'touch')
      },
      { capture: true }
    )
    this.pedals.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('[data-input]')
      if (!btn || !this.app.running) return
      e.preventDefault()
      this.court.focus({ preventScroll: true })
      this.pedals.setPointerCapture(e.pointerId)
      this.fingers.set(e.pointerId, Number(btn.dataset.input))
      this.update()
    })
    this.pedals.addEventListener('pointermove', (e) => {
      if (!this.fingers.has(e.pointerId)) return
      const next = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-input]')
      if (next) this.fingers.set(e.pointerId, Number(next.dataset.input))
      else if (!this.pedals.contains(document.elementFromPoint(e.clientX, e.clientY)))
        this.fingers.set(e.pointerId, 0)
      this.update()
    })
    this.arena.addEventListener('contextmenu', (e) => e.preventDefault())
    this.arena.addEventListener('dragstart', (e) => e.preventDefault())
    this.court.addEventListener('pointerdown', (e) => {
      if (!this.app.running) return
      this.court.focus({ preventScroll: true })
      if (e.pointerType !== 'mouse') return
      e.preventDefault()
      this.court.setPointerCapture(e.pointerId)
      this.mousePads = e.buttons & 7
      this.update()
    })
    // A chorded mouse only sends one pointerdown. Mouse button transitions
    // also arrive through mousedown/up, including the second button.
    this.court.addEventListener('mousedown', (e) => {
      if (this.app.running) {
        this.mousePads = e.buttons & 7
        this.update()
        e.preventDefault()
      }
    })
    this.court.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && this.court.hasPointerCapture(e.pointerId)) {
        this.mousePads = e.buttons & 7
        this.update()
      }
    })
    window.addEventListener('mouseup', (e) => {
      if (this.mousePads) {
        this.mousePads = e.buttons & 7
        this.update()
      }
    })
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      window.addEventListener(name, (e) => {
        this.fingers.delete(e.pointerId)
        if (e.pointerType === 'mouse') this.mousePads = 0
        this.update()
      })
    }
    window.addEventListener('gamepaddisconnected', () => {
      this.clear()
      this.prev = []
      if (this.source === 'pad') this.app.hide()
    })
  }
  poll(now) {
    let devices
    try {
      devices = navigator.getGamepads?.()
    } catch {}
    if (!devices) return
    const p = Array.from(devices).find((v) => v?.connected)
    if (!p) {
      this.gamepad = 0
      this.prev = []
      this.blocked = false
      return
    }
    const b = Array.from(p.buttons, (x) => x.pressed || x.value > 0.56)
    const a = p.axes || []
    b[12] ||= a[1] < -0.66
    b[13] ||= a[1] > 0.66
    b[14] ||= a[0] < -0.66
    b[15] ||= a[0] > 0.66
    const press = (i) => b[i] && !this.prev[i]
    if (b.some(Boolean)) this.setSource('pad')
    if (!b.some(Boolean)) this.blocked = false
    if (this.blocked) {
      this.prev = b
      return
    }
    const app = this.app
    if (press(9) && app.mode === 'title') app.action('start')
    else if (press(9) || press(1)) app.back()
    else if (app.running) {
      if (press(2)) app.action('retry')
      else {
        this.gamepad =
          (b[4] || b[6] || b[14] || b[12] ? 1 : 0) |
          (b[5] || b[7] || b[15] || b[12] ? 2 : 0) |
          (b[0] || b[13] ? 4 : 0)
        if (this.gamepad && this.last !== this.mask) app.mixer.unlock()
      }
    } else if (press(0)) {
      if (app.mode === 'reveal') app.action('skip')
      else this.confirm()
    } else if (press(2) && ['pause', 'clear', 'final'].includes(app.mode)) app.action('retry')
    else
      for (let i = 12; i <= 15; i++) {
        if (press(i) || (b[i] && now > this.repeatAt)) {
          this.focusMove(i === 12 || i === 14 ? -1 : 1, i > 13)
          this.repeatAt = now + (press(i) ? 310 : 136)
          break
        }
      }
    this.prev = b
    this.update()
  }
}
const keyMap = { KeyA: 1, ArrowLeft: 1, KeyD: 2, ArrowRight: 2, Space: 4, ArrowUp: 3, ArrowDown: 4 }
