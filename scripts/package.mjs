// Package a committed release. Git's path list keeps private working files
// out of both archives even if they happen to sit next to the source.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const out = 'work/dist/'
mkdirSync(out, { recursive: true })
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } })
git('diff', '--exit-code', '--quiet', 'HEAD', '--', 'site', 'art/wordmark.png', 'PRESS.md')
// A subtree alone has no timestamp. Stamp both ZIPs with the release commit.
const stamp = '--mtime=' + git('log', '-1', '--format=%cI').trim()
const assets = []
function pack(name, source, ...paths) {
  git(
    'archive',
    '--format=zip',
    stamp,
    '--prefix=one-last-scuff/',
    '--output=' + out + name,
    source,
    ...paths
  )
  assets.push(name)
}
pack('one-last-scuff-site.zip', 'HEAD:site')
pack(
  'one-last-scuff-press.zip',
  'HEAD',
  'PRESS.md',
  'art/wordmark.png',
  'site/media/*.jpg',
  'site/assets/sound/june/brakes.mp3'
)
for (const name of ['one-last-scuff.mp4', 'one-last-scuff-web.mp4', 'one-last-scuff.vtt', 'cover.jpg']) {
  copyFileSync('site/media/' + name, out + name)
  assets.push(name)
}
const checks = assets.map(
  (name) =>
    createHash('sha256')
      .update(readFileSync(out + name))
      .digest('hex') +
    '  ' +
    name +
    '\n'
)
writeFileSync(out + 'SHA256SUMS.txt', checks.join(''))
console.log('Packaged', git('rev-parse', 'HEAD').trim(), 'in', out)
console.log(checks.join(''))
