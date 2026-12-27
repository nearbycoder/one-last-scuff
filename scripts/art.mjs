// Optional rebuild of the published WebPs, fonts and font license notices.
import { execFileSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
const art = [
  ['after-hours', 94, 6],
  ['buffer', 92, 4, 512],
  ['equipment', 92, 4, 864],
  ['first-dance', 91, 6],
  ['june', 92, 4, 480],
  ['night-staff', 92, 5, 844],
  ['promenade', 92, 5],
  ['wordmark', 94, 6],
]
for (const [name, quality, method, width] of art) {
  const resize = width ? ['-resize', String(width), '0'] : []
  execFileSync('cwebp', [
    '-quiet',
    '-q',
    String(quality),
    '-m',
    String(method),
    ...resize,
    'art/' + name + '.png',
    '-o',
    'site/assets/art/' + name + '.webp',
  ])
}
for (const [font, file, weight] of [
  ['barlow-condensed', 'condensed', 700],
  ['graduate', 'varsity', 400],
  ['ultra', 'slab', 400],
  ['permanent-marker', 'marker', 400],
  ['dm-sans', 'dm', 'wght'],
]) {
  const pkg = 'node_modules/@fontsource' + (weight === 'wght' ? '-variable' : '') + '/' + font
  copyFileSync(
    pkg + '/files/' + font + '-latin-' + weight + '-normal.woff2',
    'site/assets/fonts/' + file + '.woff2'
  )
  copyFileSync(pkg + '/LICENSE', 'site/licenses/' + font + '.txt')
}
copyFileSync('LICENSE', 'site/licenses/code.txt')
