import { lines } from './play/lines.js'
const $ = (selector) => document.querySelector(selector)
const all = (selector) => [...document.querySelectorAll(selector)]
const motion = matchMedia('(prefers-reduced-motion:reduce)')
const record = new Audio()
record.preload = 'none'
record.src = 'assets/sound/front-door.mp3'
record.volume = 0.49
const talk = new Audio()
talk.preload = 'none'
talk.volume = 0.86
let noteTimer, speechTimer
const jukebox = $('#jukebox'),
  quip = $('#quip')
function announce(text) {
  const label = $('#now-playing')
  label.textContent = text
  label.hidden = false
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => (label.hidden = true), 3400)
}
function recordState() {
  const playing = !record.paused
  const label = playing ? 'Pause the prom record' : 'Side A. Play the prom record.'
  jukebox.setAttribute('aria-pressed', String(playing))
  jukebox.setAttribute('aria-label', label)
  jukebox.title = label
  $('.record-label').textContent = playing ? 'Pause' : 'Side A'
}
function stopRecord() {
  record.pause()
  recordState()
}
for (const event of ['play', 'pause', 'ended']) record.addEventListener(event, recordState)
jukebox.addEventListener('click', async () => {
  if (!record.paused) {
    stopRecord()
    announce('Record paused.')
    return
  }
  talk.pause()
  try {
    await record.play()
    if (!record.paused) announce('Now playing  ·  Front Door, Please')
  } catch (error) {
    if (error.name !== 'AbortError') announce('The record wouldn’t start. Try again.')
  }
})
const jokes = ['bus', 'frame', 'lights', 'brakes', 'allnight']
let joke = 0
$('#june').addEventListener('click', () => {
  const name = jokes[joke++ % jokes.length]
  clearTimeout(speechTimer)
  stopRecord()
  quip.hidden = false
  quip.textContent = '“' + lines[name].text + '”'
  talk.src = 'assets/sound/june/' + name + '.mp3'
  talk.play().catch(() => {})
  speechTimer = setTimeout(() => (quip.hidden = true), Math.max(3600, (lines[name].duration + 1) * 1000))
})
function hush() {
  stopRecord()
  talk.pause()
  quip.hidden = true
  $('#now-playing').hidden = true
}
const movie = $('#trailer')
let firstShowing = true
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hush()
    movie.pause()
  }
})
for (const dialog of all('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) {
      if (dialog.id === 'theater') movie.pause()
      dialog.close()
    }
  })
  dialog.addEventListener('cancel', () => {
    if (dialog.id === 'theater') movie.pause()
  })
  dialog.addEventListener('close', () => {
    if (dialog.id === 'theater' && !dialog.open) movie.pause()
  })
}
for (const button of all('[data-film]')) {
  button.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !$('#theater').showModal) return
    e.preventDefault()
    hush()
    $('#theater').showModal()
    $('#theater .dialog-content').scrollTop = 0
    // Some native players leave a default track disabled until it is
    // explicitly selected. Preserve the viewer's choice on repeat plays.
    if (firstShowing && movie.textTracks[0]) {
      movie.textTracks[0].mode = 'showing'
      firstShowing = false
    }
    movie.play().catch(() => {})
  })
}

// Every still is a frame from a full run through the same browser player.
const photos = [
  [
    'first-pass',
    'The first pass.',
    'June follows the painted semicircle as a school dance appears in the newly polished floor.',
  ],
  ['bleachers', 'Mind the bleachers.', 'June banks between two folded bleachers on a half-polished court.'],
  [
    'mirror-ball',
    'All clear…',
    'Every bulb glows, with the closet still on the far side of a slippery court.',
  ],
  [
    'skid',
    'There goes my evening.',
    'Twin black scuffs cut across the reflection and twelve panels go dark.',
  ],
  [
    'second-shift',
    'They put the chairs back!',
    'A return shift adds folding chairs and a tight passage between the rows.',
  ],
]
let current = 1
const viewer = $('#lightbox')
function choose(delta) {
  const gallery = $('.photo')
  current = (current + delta + photos.length) % photos.length
  const [name, caption, alt] = photos[current]
  const src = 'media/' + name + '.jpg'
  $('#still').src = src
  $('#still').alt = alt
  $('#enlarge').href = src
  $('#photo-note').textContent = caption
  $('#position').textContent = current + 1 + ' / ' + photos.length
  if (viewer.open) {
    $('#enlarged-note').textContent = caption
    $('#enlarged-position').textContent = $('#position').textContent
    $('#full').src = src
    $('#full').alt = alt
  } else if (!motion.matches) {
    gallery.animate([{ transform: 'rotate(-1.3deg) translateY(4px)' }, { transform: 'none' }], {
      duration: 240,
      easing: 'ease-out',
    })
  }
}
$('#enlarge').addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return
  event.preventDefault()
  viewer.showModal()
  choose(0)
})
for (const button of all('[data-step]'))
  button.addEventListener('click', () => choose(Number(button.dataset.step)))
for (const area of [viewer, $('.album')]) {
  area.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    choose(e.key === 'ArrowLeft' ? -1 : 1)
  })
}
for (const image of [$('#enlarge'), $('#full')]) {
  let start = null,
    swiped = false
  image.addEventListener('pointerdown', (e) => {
    swiped = false
    if (e.pointerType !== 'mouse' && e.isPrimary) start = [e.clientX, e.clientY]
  })
  image.addEventListener('pointercancel', () => (start = null))
  image.addEventListener('pointerup', (e) => {
    if (!start || !e.isPrimary) return
    const dx = e.clientX - start[0],
      dy = e.clientY - start[1]
    start = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.25 * Math.abs(dy)) {
      swiped = true
      choose(dx < 0 ? 1 : -1)
    }
  })
  image.addEventListener(
    'click',
    (e) => {
      if (swiped && e.detail !== 0) {
        e.preventDefault()
        e.stopImmediatePropagation()
        swiped = false
      }
    },
    true
  )
}
const guide = {
  keys: [
    ['<kbd>A</kbd> / <kbd>D</kbd>', 'Hold one pad to pivot around the other.'],
    ['<kbd>A</kbd> + <kbd>D</kbd>', 'Power both pads to drive and polish.'],
    ['<kbd>Release</kbd>', 'Glide. Raw wood grips. Gloss holds speed.'],
    ['<kbd>Space</kbd>', 'Plant your heels. Buff over the marks to repair them.'],
    'Esc pauses. R retries a section. M mutes the gym.',
  ],
  mouse: [
    ['<kbd>L</kbd> / <kbd>R</kbd>', 'Hold the left or right mouse button over the court to turn.'],
    ['<kbd>Both</kbd>', 'Hold both mouse buttons, or press Drive below the floor.'],
    ['<kbd>Release</kbd>', 'Coast over polished wood. Tap a pad to change direction.'],
    ['<kbd>Middle</kbd>', 'Brake with the middle button or hold Heels. It leaves two marks.'],
    'You can also hold and slide across the on-screen controls. Click pause for settings and retries.',
  ],
  touch: [
    ['<kbd>L</kbd> / <kbd>R</kbd>', 'Hold Left or Right. Slide your thumb across the buttons to steer.'],
    ['<kbd>Drive</kbd>', 'Hold Drive or both sides to power the two pads together.'],
    ['<kbd>Lift</kbd>', 'Let go to glide. The floor turns slick as you polish.'],
    ['<kbd>Heels</kbd>', 'Press to brake. Sweep over the dark tracks to shine them up.'],
    'Tap pause for settings or a quick retry. The court turns with your screen.',
  ],
  pad: [
    ['<kbd>LB</kbd> / <kbd>RB</kbd>', 'Hold a bumper or trigger to pivot. The D-pad works too.'],
    ['<kbd>Both</kbd>', 'Hold both bumpers to drive. D-pad up also works.'],
    ['<kbd>Release</kbd>', 'Coast, and use the padded walls to redirect a slide.'],
    ['<kbd>A</kbd> / <kbd>×</kbd>', 'The bottom button plants your heels. Polish away both tracks.'],
    'Start pauses. X or □ retries. Navigate with the D-pad or stick, confirm with the bottom button and go back with the right one.',
  ],
}
function selectDevice(device) {
  const rows = guide[device]
  $('#bindings').innerHTML =
    '<dl>' +
    rows
      .slice(0, 4)
      .map(([key, desc]) => '<div><dt>' + key + '</dt><dd>' + desc + '</dd></div>')
      .join('') +
    '</dl><p>' +
    rows[4] +
    '</p>'
  for (const control of all('[data-device]'))
    control.setAttribute('aria-pressed', String(control.dataset.device === device))
}
for (const control of all('[data-device]'))
  control.addEventListener('click', () => selectDevice(control.dataset.device))
if (matchMedia('(pointer:coarse)').matches) selectDevice('touch')

const booth = $('#booth-window')
const strip = $('.output img')
const remarks = [
  'At least the bow tie made it.',
  'The stool is already on its lowest setting.',
  'Even the photographer stood on a chair.',
  'Try the panoramic booth. Turn it sideways.',
]
let pose = 0
$('#booth-button').addEventListener('click', () => {
  booth.showModal()
  booth.querySelector('.dialog-content').scrollTop = 0
})
$('#retake').addEventListener('click', () => {
  pose = (pose + 1) % remarks.length
  strip.src = 'assets/booth.svg' + (pose ? '#pose' + pose : '')
  $('.output small').textContent = remarks[pose]
  if (!motion.matches) {
    for (const node of [strip, $('.output strong')])
      for (const anim of node.getAnimations()) {
        anim.cancel()
        anim.play()
      }
  }
})
