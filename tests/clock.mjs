// Test-only animation clock and synthetic controller. Installed before the
// page loads. Inputs still enter through the browser, with no game API access.
export function controlledClock() {
  let id = 0,
    now = 0
  let queue = new Map()
  window.requestAnimationFrame = (cb) => {
    queue.set(++id, cb)
    return id
  }
  window.cancelAnimationFrame = (n) => queue.delete(n)
  window.pump = (ticks) => {
    do {
      const steps = Math.min(ticks, 5)
      now += steps * (1000 / 60 + 0.000001)
      const callbacks = queue
      queue = new Map()
      callbacks.forEach((f) => f(now))
      ticks -= steps
    } while (ticks > 0)
  }
  let pad = null
  Object.defineProperty(navigator, 'getGamepads', { value: () => (pad ? [pad] : []) })
  window.plug = (buttons) => {
    pad =
      buttons === null
        ? null
        : {
            connected: true,
            index: 0,
            mapping: 'standard',
            axes: [0, 0],
            buttons: Array.from({ length: 17 }, (_, i) => ({
              pressed: buttons.includes(i),
              value: Number(buttons.includes(i)),
            })),
          }
  }
  window.gameLogs = { starts: 0, ticks: 0, advances: 0, instances: 0 }
  const instantiate = WebAssembly.instantiate.bind(WebAssembly)
  WebAssembly.instantiate = async (...args) => {
    const wasm = await instantiate(...args)
    if (!wasm.instance?.exports?.scuff_tick) return wasm
    gameLogs.instances++
    const e = wasm.instance.exports
    const exports = { ...e }
    for (const [n, key] of [
      ['scuff_start', 'starts'],
      ['scuff_tick', 'ticks'],
      ['scuff_next', 'advances'],
    ]) {
      exports[n] = (...a) => {
        gameLogs[key]++
        return e[n](...a)
      }
    }
    return { ...wasm, instance: { exports } }
  }
  window.playInputs = (actions, source) => {
    const keyCodes = ['KeyA', 'KeyD', 'Space']
    const buttons = new Map()
    let prior = 0
    function pointing(mask, down) {
      const control = document.querySelector('[data-input="' + mask + '"]')
      const r = control.getBoundingClientRect()
      const name = source === 'touch' ? 'touch' : 'mouse'
      const event = new PointerEvent(down ? 'pointerdown' : 'pointerup', {
        pointerType: name,
        pointerId: 10 + mask,
        isPrimary: true,
        buttons: down ? 1 : 0,
        clientX: r.x + r.width / 2,
        clientY: r.y + r.height / 2,
        bubbles: true,
        cancelable: true,
      })
      control.dispatchEvent(event)
    }
    function change(mask) {
      const flags = [1, 2, 4]
      if (source === 'pad') window.plug(flags.map((flag, i) => (mask & flag ? [4, 5, 0][i] : -1)))
      if (source === 'touch' || source === 'mouse') {
        // Browser-created test pointer events lack a platform pointer capture.
        // Real touch and mouse capture are tested separately.
        const pedals = document.getElementById('pedals')
        const save = pedals.setPointerCapture
        pedals.setPointerCapture = () => {}
        if (prior > 0) pointing(prior, false)
        if (mask > 0) pointing(mask, true)
        pedals.setPointerCapture = save
      }
      if (source === 'keys') {
        flags.forEach((flag, i) => {
          if ((mask & flag) !== (prior & flag))
            window.dispatchEvent(
              new KeyboardEvent(mask & flag ? 'keydown' : 'keyup', {
                code: keyCodes[i],
                key: ['a', 'd', ' '][i],
                bubbles: true,
                cancelable: true,
              })
            )
        })
      }
      prior = mask
    }
    for (const [mask, ticks] of actions) {
      change(mask)
      window.pump(ticks)
    }
    change(0)
  }
}
