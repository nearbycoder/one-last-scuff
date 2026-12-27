import { S, rooms } from './simulation.js'
import { time } from './progress.js'
import { lines } from './lines.js'
import { TAU, box, oval } from './paint.js'

const byId = (id) => document.getElementById(id)
const svg = (key) => '<svg aria-hidden="true"><use href="#' + key + '"/></svg>'
const btn = (action, text, type = 'secondary', main = false) =>
  '<button data-action="' +
  action +
  '" class="' +
  type +
  '"' +
  (main ? ' data-main' : '') +
  '>' +
  text +
  '</button>'
const main = (a, t) => btn(a, t + svg('arrow'), 'primary', true)
const card = (label, title, body, cls = '') =>
  '<div role="dialog" aria-modal="true" aria-labelledby="dialog" class="panel ' +
  cls +
  '"><div class="eyebrow">' +
  label +
  '</div><h2 id="dialog">' +
  title +
  '</h2>' +
  body +
  '</div>'
const stack = (content) => '<div class="menu-stack">' + content + '</div>'
const flat = (action, text) => btn(action, text, 'flat')
const back = () => btn('back', svg('back') + 'Back', 'flat')
const choice = (action, label, checked) =>
  '<button class="option-row" aria-pressed="' +
  checked +
  '" data-action="' +
  action +
  '">' +
  label +
  '<b>' +
  (checked ? 'On' : 'Off') +
  '</b></button>'
const invitation = `<aside class="invitation" aria-label="A prom ticket">
  <div><span>Marlow High &nbsp;★&nbsp; Spring Formal ’78</span><b>Miss June</b>
  <em>Front door, please.</em></div>
  <div>Admit one</div>
</aside>`
function range(name, label, value) {
  return (
    '<label class="mix-row"><span>' +
    label +
    '</span><input type="range" data-channel="' +
    name +
    '" value="' +
    value +
    '" min="0" max="100" step="2"><output>' +
    value +
    '%</output></label>'
  )
}
const controls = {
  keys: [
    ['A / D', 'Hold one key to pivot around the idle pad.'],
    ['A + D', 'Hold both to drive and polish a wide strip.'],
    ['Release', 'Coast. Raw wood grips, shine slides.'],
    ['Space', 'Plant your heels. The black tracks cost you panels.'],
  ],
  touch: [
    ['Left / Right', 'Hold a side to turn. Slide across the buttons without lifting.'],
    ['Drive', 'Hold Drive or both sides together to go.'],
    ['Release', 'Lift to glide. Keep some raw wood for grip.'],
    ['Heels', 'Hold to stop. Polish the black tracks away.'],
  ],
  mouse: [
    ['Left / Right', 'Hold the left or right mouse button over the court to turn.'],
    ['Both', 'Hold both buttons or click and hold Drive.'],
    ['Release', 'Let go to coast. The shiny floor is slick.'],
    ['Heels', 'Use the middle button or hold Heels to brake and scuff.'],
  ],
  pad: [
    ['LB / RB', 'Hold one shoulder button or trigger to turn.'],
    ['Both', 'Hold both to drive. D-pad up also works.'],
    ['Release', 'Let go to coast on your reflection.'],
    ['A / ×', 'Bottom button plants your heels and marks the floor.'],
  ],
}

export class Display {
  constructor(app) {
    this.app = app
    this.menu = byId('menu')
    this.game = byId('game')
    this.captions = byId('captions')
    this.map = byId('bulbs')
    this.message = this.captions.querySelector('span')
    this.note = byId('callout')
    this.prev = ''
    this.timer = 0
  }
  show(html, cls = '', target = '[data-main]') {
    const menu = this.menu
    menu.hidden = false
    this.game.inert = true
    menu.className = cls
    menu.innerHTML = html
    menu.scrollTop = 0
    this.mute()
    const active = menu.querySelector(target) || menu.querySelector('button')
    active?.focus({ preventScroll: true })
  }
  mute() {
    const muted = this.app.options.muted
    for (let btn of document.querySelectorAll('.round[data-action="mute"]')) {
      btn.setAttribute('aria-label', (muted ? 'Unmute' : 'Mute') + ' (M)')
      btn.title = btn.getAttribute('aria-label')
      btn.innerHTML = svg(muted ? 'quiet' : 'vol')
    }
  }
  toast(text) {
    clearTimeout(this.timer)
    this.note.textContent = text
    this.note.hidden = false
    this.timer = setTimeout(() => {
      this.note.hidden = true
    }, 2200)
  }
  title() {
    this.game.hidden = true
    const data = this.app.progress.data,
      checkpoint = data.save,
      room = checkpoint?.s[S.ROOM] ?? data.unlock
    const title =
      data.unlock === 0 && !checkpoint
        ? 'Polish the gym. Park in the closet. Try not to use your heels.'
        : checkpoint
          ? rooms[room] +
            ' · ' +
            checkpoint.s[S.CLEAN] +
            ' of ' +
            checkpoint.s[S.TOTAL] +
            ' panels polished'
          : room === 3
            ? 'One more dance. This time, the chairs are out.'
            : 'Up next · ' + rooms[room]
    const top =
      '<nav class="titlebar"><a href="../">' +
      svg('back') +
      'Game site</a>' +
      '<a class="coffee" href="https://buymeacoffee.com/nearbycoder" target="_blank" rel="noopener noreferrer" title="Open nearbycoder’s Buy Me a Coffee page in a new tab"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 9h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 10h1a3 3 0 0 1 0 6h-1M8 3v2M13 3v2"/></svg>Buy me a coffee</a>' +
      btn('mute', svg('vol'), 'round') +
      '</nav>'
    const options =
      btn('help', 'How to play', '') +
      btn('options', svg('gear') + 'Settings', '') +
      (data.unlock || checkpoint ? btn('select', 'Sections', '') : '')
    this.show(
      top +
        '<section class="title"><img src="../assets/art/wordmark.webp" alt="One Last Scuff">' +
        '<h1>' +
        title +
        '</h1><div class="title-actions">' +
        main(
          'start',
          checkpoint ? 'Resume shift' : room === 3 ? 'Second shift' : room ? 'Continue' : 'Clock in'
        ) +
        '<div class="title-nav">' +
        options +
        '</div></div></section>',
      'hero'
    )
  }
  pause() {
    const app = this.app,
      s = app.m.s
    const saved = app.progress.saving ? 'Progress saved on this device.' : 'Saving in this tab only.'
    this.show(
      card(
        rooms[s[S.ROOM]] + ' · ' + time(s[S.TICK]),
        'On break',
        '<p>' +
          s[S.CLEAN] +
          ' of ' +
          s[S.TOTAL] +
          ' panels polished.</p>' +
          stack(
            main('resume', 'Resume') +
              btn('retry', svg('spin') + 'Retry section') +
              (app.undo ? flat('undo', 'Undo restart') : '') +
              flat('help', 'How to play') +
              flat('options', 'Settings') +
              flat('title', 'Clock out')
          ) +
          '<p class="fine">' +
          saved +
          '</p>'
      )
    )
  }
  help(device) {
    const data = controls[device] || controls.keys
    const tabs = Object.entries({ keys: 'Keys', mouse: 'Mouse', touch: 'Touch', pad: 'Pad' })
      .map(
        ([k, label]) =>
          '<button data-action="device-' +
          k +
          '" aria-pressed="' +
          (k === device) +
          '">' +
          label +
          '</button>'
      )
      .join('')
    const rows = data.map(([k, t]) => '<p><b>' + k + '</b><span>' + t + '</span></p>').join('')
    const tips = {
      keys: 'R retries. Esc pauses. M mutes. Use A, D and Space in menus.',
      touch: 'Tap pause for settings and retries. Use landscape or portrait.',
      mouse: 'You can also hold and slide across the controls below the court.',
      pad: 'D-pad or stick selects. Bottom button confirms, right button goes back. Start pauses, X / □ retries.',
    }
    this.show(
      card(
        'Marlow High · Floor care',
        'How to play',
        '<p>Polish every panel, then glide all the way into the striped closet. Both shoes must clear the floor.</p>' +
          '<div class="controls-tabs">' +
          tabs +
          '</div><div class="guide">' +
          rows +
          '</div>' +
          '<p class="control-note">Buff over black tracks to repair them. Graze a wall to bank. Hit it squarely at speed and you’ll spin.</p>' +
          '<p class="fine">' +
          tips[device] +
          '</p>' +
          main('back', 'Got it'),
        'howto'
      )
    )
  }
  options(focus) {
    const o = this.app.options
    this.show(
      card(
        'Equipment room',
        'Settings',
        choice('mute', 'Mute sound', o.muted) +
          range('music', 'Music', o.music) +
          range('voice', 'June’s voice', o.voice) +
          range('effects', 'Effects', o.effects) +
          choice('captions', 'Captions', o.captions) +
          choice('still', 'Reduced motion', o.still) +
          choice('contrast', 'Highlight dull panels', o.contrast) +
          '<p class="fine">Captions stay on while muted. Reduced motion keeps the camera and lights still.</p>' +
          main('back', 'Done'),
        'settings'
      ),
      '',
      focus ? '[data-action="' + focus + '"]' : '[data-main]'
    )
  }
  select() {
    const data = this.app.progress.data
    const buttons = rooms
      .map((level, i) => {
        const rec = data.records[i],
          locked = i > data.unlock
        const stats = locked
          ? 'Locked'
          : rec
            ? time(rec.best) + (rec.clean ? ' · Clean shoes' : '')
            : 'Ready'
        return (
          '<button class="select-level" ' +
          (locked ? 'disabled' : '') +
          ' data-action="room-' +
          i +
          '"><span>0' +
          (i + 1) +
          ' · ' +
          level +
          '</span><span>' +
          stats +
          '</span></button>'
        )
      })
      .join('')
    this.show(
      card(
        'Dance card',
        'Sections',
        stack(buttons + back()) +
          '<p class="fine">Finish each floor to unlock the next. Earn clean shoes by avoiding scuffs, including spins.</p>'
      ),
      '',
      '[data-action="room-' + data.unlock + '"]'
    )
  }
  replace(i) {
    this.show(
      card(
        'Time clock',
        'Start fresh?',
        '<p>Starting ' +
          rooms[i] +
          ' will replace this shift’s saved position. Finished sections and best times stay.</p>' +
          stack(main('fresh-' + i, 'Start section') + btn('select', 'Keep my save'))
      )
    )
  }
  clear(final = false) {
    const s = this.app.m.s
    const room = s[S.ROOM]
    const next = ['The Bleachers', 'The Last Square', 'Second Shift', 'Play again'][room]
    const label = room === 3 ? 'replay' : 'next'
    const stat =
      '<p class="results">' +
      time(s[S.TICK]) +
      ' &nbsp;·&nbsp; ' +
      s[S.CLEAN] +
      ' panels &nbsp;·&nbsp; ' +
      (s[S.CLEAN_RUN] ? '★ Clean shoes' : s[S.FIXED] + ' repaired') +
      '</p>'
    const quote = '<div id="quote" class="quote" aria-live="polite"></div>'
    if (final) {
      const controls =
        main(label, next) + btn('print', 'Keep my drawing') + btn('title', 'Clock out', 'link')
      this.show(
        '<div class="finale">' +
          quote +
          '<h2>First dance, Miss June.</h2>' +
          stat +
          '<div class="buttons">' +
          controls +
          '</div></div>',
        'final'
      )
    } else {
      const buttons =
        main(label, next) +
        (room === 3 ? flat('print', 'Keep my drawing') : '') +
        flat('title', 'Clock out')
      const ticket = room === 1 ? invitation : ''
      this.show(
        '<div>' +
          ticket +
          quote +
          '<section class="stub"><div><h2>' +
          ['The key shines.', 'A ticket for June.', '', 'One more song.'][room] +
          '</h2>' +
          stat +
          '</div><div class="buttons">' +
          buttons +
          '</div></section></div>',
        'clear'
      )
    }
    this.caption()
  }
  caption() {
    const app = this.app,
      s = app.m.s
    const said = app.voice.text
    const quote = byId('quote')
    if (quote) {
      let text = said
      if (!text && !app.voice.active) {
        const key = ['shoes', 'ticket', 'leave', s[S.CLEAN_RUN] ? 'clean' : 'song'][s[S.ROOM]]
        if (!app.voice.queue.length) text = lines[key].text
      }
      if (quote.textContent !== text) quote.textContent = text
      return
    }
    let note = '',
      alert = false
    const remaining = s[S.TOTAL] - s[S.CLEAN]
    const device = app.input.source
    if (!remaining) {
      note = 'All clear! Coast both shoes onto the closet mat.'
      alert = true
    } else if (s[S.MAT]) {
      note = remaining + ' left. Hold one pad to turn around, then drive out.'
    } else if (s[S.LAST_LOSS] && s[S.TICK] - s[S.LAST_LOSS] < 145 && s[S.DIRTY]) {
      note = 'Scuffed! Sweep the red panels with a spinning pad.'
      alert = true
    } else if (remaining <= 6) {
      note =
        remaining +
        (remaining === 1 ? ' panel' : ' panels') +
        ' left. Aim a spinning pad at each center dot.'
    } else if (s[S.TICK] < 380 && s[S.ROOM] === 0) {
      note = {
        keys: 'Hold A + D to polish. A or D alone turns.',
        pad: 'Hold both bumpers to polish. One bumper turns.',
        mouse: 'Hold Drive to polish. Slide left or right to turn.',
        touch: 'Hold Drive to polish. Slide to either side to turn.',
      }[device]
    } else if (s[S.DIRTY]) {
      note =
        s[S.DIRTY] + (s[S.DIRTY] === 1 ? ' scuffed panel.' : ' scuffed panels.') + ' Buff the tracks away.'
    } else if (s[S.ROOM] > 0 && s[S.TICK] < 430) {
      note = 'Skim the padding to bank. A hard hit leaves scars.'
    } else {
      note = 'Polish every panel, then park in the closet.'
    }
    const text = said ? '“' + said + '”' : note
    if (this.message.textContent !== text) {
      this.message.textContent = text
      this.captions.className = said ? 'speech' : alert ? 'alert' : ''
    }
  }
  hud(force = false) {
    const s = this.app.m.s
    const current = [
      s[S.ROOM],
      s[S.CLEAN],
      s[S.DIRTY],
      s[S.LOST],
      s[S.FIXED],
      s[S.PLANTS],
      s[S.CLEAN_RUN],
      s[S.CRASHES],
    ].join()
    if (force || this.prev !== current) {
      this.prev = current
      const ratio = s[S.CLEAN] / s[S.TOTAL]
      byId('area').textContent = rooms[s[S.ROOM]]
      byId('number').textContent = '0' + (s[S.ROOM] + 1)
      byId('percent').textContent = Math.floor(100 * ratio) + '%'
      byId('tally').textContent = s[S.CLEAN] + ' / ' + s[S.TOTAL]
      byId('score').className = ratio === 1 ? 'full' : s[S.DIRTY] ? 'hurt' : ''
      byId('challenge').textContent = s[S.CLEAN_RUN]
        ? 'Clean'
        : s[S.DIRTY]
          ? s[S.DIRTY] + ' scuffed'
          : 'Repaired'
      document.querySelector('.badge').classList.toggle('used', !s[S.CLEAN_RUN])
      this.dots(s)
    }
    if (force || s[S.TICK] % 60 < 6) document.querySelector('.timer').textContent = time(s[S.TICK])
    this.caption()
  }
  dots(s) {
    const c = this.map.getContext('2d')
    const n = s[S.COLS],
      m = s[S.ROWS],
      rotated = this.app.court.rotated
    const sw = rotated ? m : n,
      sh = rotated ? n : m
    this.map.width = sw * 18 + 12
    this.map.height = sh * 18 + 12
    this.map.style.aspectRatio = sw + '/' + sh
    this.map.style.width = rotated ? 'auto' : ''
    box(c, 0, 0, this.map.width, this.map.height, 10, '#04181c', '#365855', 3)
    for (let i = 0; i < n * m; i++) {
      const v = s[S.CELL + i]
      if (v < 0) continue
      const x = (rotated ? Math.floor(i / n) : i % n) * 18 + 15,
        y = (rotated ? n - 1 - (i % n) : Math.floor(i / n)) * 18 + 15
      oval(c, x, y, 6.36, 6.36, v === 1 ? '#ffca68' : v === 2 ? '#f04e2c' : '#304744')
      if (v === 1) oval(c, x - 1, y - 1, 3.2, 3.2, '#fff4ad')
    }
  }
}
