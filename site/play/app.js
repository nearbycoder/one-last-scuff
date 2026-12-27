import { S, STEP, loadMachine } from './simulation.js'
import { Court } from './court.js'
import { loadArt } from './paint.js'
import { Progress } from './progress.js'
import { Mixer, Voice } from './sound.js'
import { Input } from './input.js'
import { Display } from './display.js'
import { danceCard } from './keepsake.js'

export class Shift {
  constructor(m, art) {
    this.mode = 'boot'
    this.m = m
    this.progress = new Progress()
    this.options = this.progress.data.options
    if (!this.progress.data.save && !this.progress.data.records.some(Boolean)) {
      try {
        if (!localStorage.getItem('one-last-scuff:v1'))
          this.options.still = matchMedia('(prefers-reduced-motion: reduce)').matches
      } catch {
        this.options.still = matchMedia('(prefers-reduced-motion: reduce)').matches
      }
    }
    this.mixer = new Mixer(this.options)
    this.voice = new Voice(this.mixer)
    this.court = new Court(document.querySelector('#court'), art)
    this.court.motion = !this.options.still
    document.body.dataset.still = String(this.options.still)
    this.court.contrast = this.options.contrast
    this.input = new Input(this)
    this.display = new Display(this)
    this.acc = 0
    this.time = 0
    this.elapsed = 0
    this.lastTime = null

    this.previous = {}

    this.undo = null

    this.listen()
    this.title()
  }
  get running() {
    return this.mode === 'running'
  }
  setMode(mode) {
    this.mode = mode
    document.body.dataset.state = mode
    this.input.clear()
    this.acc = 0
  }
  listen() {
    this.resize = () => {
      if (this.display.game.hidden) return
      const rect = document.querySelector('#well').getBoundingClientRect()
      this.court.resize(rect.width, rect.height)
      this.court.render(this.m.s, this.time, this.elapsed)
      this.display.hud(true)
    }
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(document.querySelector('#well'))
    document.addEventListener('click', (event) => {
      const b = event.target.closest('button[data-action]')
      if (!b || b.disabled) return
      this.action(b.dataset.action)
    })
    this.display.menu.addEventListener('input', (event) => {
      const ch = event.target.dataset.channel
      if (!ch) return
      this.options[ch] = Number(event.target.value)
      event.target.nextElementSibling.textContent = this.options[ch] + '%'
      this.mixer.levels()
      this.progress.write()
    })
  }
  title() {
    if (this.running) this.save()
    this.undo = null
    this.setMode('title')
    this.voice.clear()
    this.mixer.clear()
    this.mixer.pause(false)
    this.display.title()
  }
  start(room, { resume = false, again = false, checkpoint = null, advance = false } = {}) {
    const progress = this.progress.data
    if (!Number.isInteger(room) || room > progress.unlock || room < 0) return
    this.mixer.unlock()
    const entry = checkpoint || (resume && progress.save)
    const old = this.m.s
    if (again && this.mode !== 'clear' && this.mode !== 'final' && old[S.TICK] > 0 && !old[S.END]) {
      this.undo = { s: Array.from(old), points: this.court.tracks.points.slice() }
    } else this.undo = null
    if (!advance || !this.m.next()) this.m.start(room, progress.unlock)
    const s = this.m.s
    const restored = entry && this.m.restore(entry.s)
    if (entry && !restored)
      this.display.toast('This saved position was unreadable. Restarting the section.')
    this.elapsed = 0
    this.time = s[S.TICK] / 60
    this.court.reset(s, restored ? entry.points : [])
    this.mixer.start(room)
    if (room >= 2) document.fonts.load('53px Marker').catch(() => {})
    if (room === 2 && !this.finale) {
      this.finale = new Image()
      this.finale.src = new URL('../assets/art/first-dance.webp', import.meta.url)
    }
    this.voice.reset(s, !!restored, again)
    if (!restored) {
      progress.save = null
      this.progress.write()
    }
    this.resume()
    this.resize()
    if (restored) this.save()
  }
  resume() {
    this.display.menu.hidden = true
    this.display.menu.innerHTML = ''
    this.display.game.hidden = false
    this.display.game.inert = false
    this.setMode('running')
    this.mixer.pause(false)
    this.court.el.focus({ preventScroll: true })
    this.lastTime = null
    this.display.hud(true)
  }
  save() {
    if (this.m.s[S.TICK] && !this.m.s[S.END]) this.progress.checkpoint(this.m.s, this.court.tracks)
  }
  pause() {
    if (!this.running) return
    this.save()
    this.mixer.pause(true)
    this.setMode('pause')
    this.display.pause()
  }
  hide() {
    if (this.running) this.pause()
    else if (['reveal', 'clear', 'final'].includes(this.mode)) this.mixer.pause(true)
  }
  back() {
    if (this.running) {
      this.pause()
      return
    }
    switch (this.mode) {
      case 'pause':
        this.resume()
        break
      case 'select':
        this.title()
        break
      case 'replace':
        this.action('select')
        break
      case 'options':
      case 'help': {
        if (this.previousMenu === 'pause') {
          this.setMode('pause')
          this.display.pause()
        } else this.title()
        break
      }
      case 'title':
        break
      case 'reveal':
        this.action('skip')
        break
      case 'clear':
      case 'final':
        this.title()
        break
    }
  }
  action(key) {
    const s = this.m.s,
      data = this.progress.data
    if (key === 'mute' || key === 'captions' || key === 'still' || key === 'contrast') {
      const opt = key === 'mute' ? 'muted' : key
      this.options[opt] = !this.options[opt]
      this.mixer.levels()
      this.display.mute()
      this.court.motion = !this.options.still
      document.body.dataset.still = String(this.options.still)
      this.court.contrast = this.options.contrast
      if (this.mode === 'options') this.display.options(key)
      this.progress.write()
      return
    }
    if (key === 'help' || key === 'options') {
      this.previousMenu = this.mode
      this.setMode(key)
      if (key === 'help') this.display.help(this.input.source)
      else this.display.options()
      return
    }
    if (key.startsWith('device-')) {
      this.display.help(key.slice(7))
      this.display.menu.querySelector('[data-action="' + key + '"]').focus()
      return
    }
    if (key.startsWith('room-') || key.startsWith('fresh-')) {
      const level = Number(key.split('-')[1])
      if (key.startsWith('room-') && data.save) {
        this.setMode('replace')
        this.display.replace(level)
      } else this.start(level)
      return
    }
    switch (key) {
      case 'title':
        this.title()
        break
      case 'select':
        this.setMode('select')
        this.display.select()
        break
      case 'back':
        this.back()
        break
      case 'start':
        this.start(data.save?.s[S.ROOM] ?? data.unlock, { resume: true })
        break
      case 'pause':
        this.pause()
        break
      case 'resume':
        this.resume()
        break
      case 'retry':
        this.start(s[S.ROOM], { again: true })
        break
      case 'undo':
        if (this.undo) this.start(this.undo.s[S.ROOM], { checkpoint: this.undo })
        break
      case 'next':
        this.start(s[S.ADVANCE], { advance: true })
        break
      case 'replay':
        this.start(3, { again: true })
        break
      case 'skip':
        this.showResult()
        break
      case 'print':
        this.print()
        break
    }
  }
  finish() {
    const s = this.m.s
    this.progress.complete(s)
    this.undo = null
    this.setMode('reveal')
    this.voice.finish(s)
    if (s[S.ROOM] === 2 || s[S.ROOM] === 3) this.mixer.dance()
    this.elapsed = 0
    this.display.hud(true)
    this.display.game.inert = false
    const advance = document.createElement('button')
    advance.id = 'skip'
    advance.dataset.action = 'skip'
    advance.textContent = ['Continue →', 'Read ticket →', 'First dance →', 'Continue →'][s[S.ROOM]]
    this.display.game.append(advance)
    advance.focus({ preventScroll: true })
  }
  showResult() {
    const final = this.m.s[S.ROOM] === 2
    document.querySelector('#skip')?.remove()
    this.elapsed = Math.max(this.elapsed, 4.2)
    this.setMode(final ? 'final' : 'clear')
    this.display.clear(final)
    this.court.render(this.m.s, this.time, this.elapsed)
  }
  print() {
    const s = this.m.s
    const record = this.progress.data.records[s[S.ROOM]]
    const a = document.createElement('a')
    a.download = 'one-last-scuff-dance-' + (s[S.ROOM] + 1) + '-' + record.count + '.png'
    const image = danceCard(this.court, s, record.count)
    a.href = image.toDataURL('image/png')
    a.hidden = true
    document.body.append(a)
    a.click()
    a.remove()
    image.width = 1
  }
  tick(input) {
    if (!this.running) return
    const s = this.m.s
    const p = this.previous
    p.input = s[S.INPUT]
    p.stamp = s[S.STAMP]
    p.crashes = s[S.CRASHES]
    p.clean = s[S.CLEAN]
    p.fixed = s[S.FIXED]
    p.lost = s[S.LOST]
    p.plants = s[S.PLANTS]
    p.story = s[S.STORY]
    p.goal = s[S.GOAL]
    p.banks = s[S.BANKS]
    p.frame = s[S.FRAME]
    p.rescues = s[S.RESCUES]
    const result = this.m.step(input)
    this.court.update(s)
    this.mixer.event(s, p)
    if (result === 2) {
      this.finish()
      return
    }
    this.voice.react(s, p)
    if (s[S.TICK] % 150 === 0) this.save()
  }
  frame(now) {
    const dt = this.lastTime === null ? 0 : Math.max(0, Math.min(0.1, (now - this.lastTime) / 1000))
    this.lastTime = now
    if (document.hidden) return
    this.input.poll(now)
    if (!['running', 'reveal', 'clear', 'final'].includes(this.mode)) return
    if (this.mixer.paused) this.mixer.pause(false)
    this.time += dt
    if (this.running) {
      this.acc += dt
      while (this.acc >= STEP && this.running) {
        this.acc -= STEP
        this.tick(this.input.mask)
      }
    } else if (this.mode === 'reveal') {
      const prior = this.elapsed
      this.elapsed += dt
      if (prior < 1.12 && this.elapsed >= 1.12) this.mixer.play('latch', 0.43)
      const delay = this.options.still ? 1.3 : this.m.s[S.ROOM] === 2 ? 4.4 : 3.16
      if (this.elapsed >= delay) this.showResult()
    }
    this.voice.update(dt)
    this.mixer.update(this.m.s, this.running)
    if (this.running || this.mode === 'reveal') {
      this.court.render(this.m.s, this.time, this.elapsed)
      this.display.hud()
    } else this.display.caption()
  }
}

async function boot() {
  const [machine, art] = await Promise.all([
    loadMachine(),
    loadArt(),
    document.fonts.load('20px Varsity'),
    document.fonts.load('20px Condensed'),
  ])
  const app = new Shift(machine, art)
  const loop = (now) => {
    app.frame(now)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
boot().catch((error) => {
  console.error(error)
  document.querySelector('#loading p').textContent =
    'The gym couldn’t open. Check your connection and reload.'
  const reload = document.createElement('button')
  reload.className = 'primary'
  reload.textContent = 'Try again'
  reload.onclick = () => location.reload()
  document.querySelector('#loading').append(reload)
  reload.focus()
})
