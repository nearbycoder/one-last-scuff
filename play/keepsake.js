// Print a landscape snapshot at a fixed size, even on a portrait phone.
// Rebuild the drawing in a separate view so downloading never resizes the game.
import { Court } from './court.js'
import { S, rooms } from './simulation.js'
import { time } from './progress.js'
import { surface, ink, box, grain, flash, type, line } from './paint.js'

export function danceCard(live, s, number) {
  const c = surface(1920, 1280)
  const red = '#a62d1b',
    night = '#09252d'
  box(c, 0, 0, 1920, 1280, 0, '#ffebbf')
  c.fillStyle = c.createPattern(grain(1978, 210, 0.082), 'repeat')
  c.fillRect(0, 0, 1920, 1280)
  box(c, 26, 26, 1868, 1228, 1, null, night, 5)
  box(c, 36, 36, 1848, 1208, 1, null, red, 2)
  c.fillStyle = '#e54824'
  c.fillRect(53, 52, 1814, 8)
  c.fillStyle = '#f89e35'
  c.fillRect(53, 60, 1814, 8)
  type(c, 'MARLOW HIGH', 76, 129, 58, night, 'Varsity', 'left')
  flash(c, 588, 129, 17, red)
  type(c, 'SPRING FORMAL ’78', 638, 131, 48, red, 'Condensed', 'left')
  const room = s[S.ROOM]
  type(
    c,
    'DANCE CARD   ' + (room + 1) + '  /  ' + String(number).padStart(3, '0'),
    1844,
    131,
    42,
    night,
    'Varsity',
    'right'
  )
  const print = new Court(document.createElement('canvas'), live.art)
  print.resize(1800, 858, 1)
  print.reset(s, live.tracks.points)
  print.render(s, s[S.TICK] / 60, 5)
  c.drawImage(print.el, 60, 190)
  box(c, 60, 190, 1800, 858, 0, null, ink, 6)
  // Release offscreen backing stores before encoding on memory-limited devices.
  for (const layer of [
    print.el,
    print.cache.base,
    print.cache.props,
    print.wood.raw,
    print.wood.gloss,
    print.ball,
  ])
    layer.width = 1
  type(c, rooms[room].toUpperCase() + '   /   ' + time(s[S.TICK]), 78, 1115, 54, night, 'Condensed', 'left')
  const shoes = s[S.CLEAN_RUN] ? 'CLEAN SHOES' : s[S.FIXED] + ' REPAIRED'
  type(
    c,
    s[S.TOTAL] + ' PANELS   ·   ' + shoes + '   ·   ONE LAST SCUFF',
    80,
    1180,
    38,
    red,
    'Condensed',
    'left'
  )
  line(c, [995, 1144, 1830, 1144], red, 2)
  c.save()
  c.translate(1410, 1120)
  c.rotate(-0.049)
  type(c, 'Save me a dance.   — June', 0, 0, 53, ink, 'Marker')
  c.restore()
  type(c, 'SIGNED BY THE NIGHT CUSTODIAN', 1420, 1184, 30, night, 'Varsity')
  return c.canvas
}
