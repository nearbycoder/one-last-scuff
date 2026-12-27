// At 30 fps a normal-speed frame advances the 60 Hz simulation two ticks.
// The camera can reframe a shot or hold it, but the only input is a key log.
export const fps = 30,
  frames = 64 * fps
export const rooms = ['clean-0', 'clean-1', 'panic-2', 'clean-3']
export const width = 1920,
  height = 1080
export const stills = [
  [0, 480, 'first-pass'],
  [1, 554, 'bleachers'],
  [2, 3034, 'mirror-ball'],
  [2, 3288, 'skid'],
  [3, 1570, 'second-shift'],
]
// frame, room, first tick, last tick, framing
export const cuts = [
  [0, 2, 2968, 3047, 'light'],
  [59, 2, 3182, 3225, 'heels'],
  [118, null, 0, 0, 'opening'],
  [236, 0, 1, 236, 'wide'],
  [354, 0, 237, 470, 'key'],
  [471, 2, 82, 258, 'first-skid'],
  [560, 1, 449, 686, 'wide'],
  [679, 3, 1416, 1594, 'chairs'],
  [768, 2, 2804, 3036, 'wide'],
  [859, 2, 3037, 3094, 'jamb'],
  [889, 2, 3095, 3153, 'spin'],
  [933, 2, 3154, 3244, 'wide'],
  [979, 2, 3245, 3288, 'damage'],
  [1049, 1, 723, 959, 'dance'],
  [1167, 1, 1639, 1873, 'wide'],
  [1285, 1, 2010, 2110, 'ticket'],
  [1403, 2, 3289, 3528, 'wide'],
  [1523, 2, 3529, 3647, 'park'],
  [1583, 2, 3648, 3875, 'drawing'],
  [1697, null, 0, 0, 'closing'],
  [frames],
]
export function shot(frame) {
  const i = cuts.findIndex((c) => c[0] > frame) - 1
  const [at, room, first, last, name] = cuts[i]
  const fraction = (frame - at) / (cuts[i + 1][0] - at - 1)
  const tick = Math.round(first + fraction * (last - first))
  return { frame, at, room, tick, name, fraction }
}
