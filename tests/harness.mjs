// Isolated browser tests. Mount the production files at a nested project path
// so accidental root-relative requests fail. Never touch an existing profile.
import { chromium, webkit, firefox } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve('site')
export const local = 'https://arcade.invalid/one-last-scuff/'
export const live = 'https://nearbycoder.github.io/one-last-scuff/'
export async function openBrowser(name = 'chromium') {
  const engine = { chromium, webkit, firefox }[name]
  const options = { headless: true }
  // A fresh macOS Application Support folder avoids profile selection
  // dialogs when another Firefox installation or a parallel run is open.
  let temp
  if (name === 'firefox' && process.platform === 'darwin') {
    fs.mkdirSync('work', { recursive: true })
    temp = fs.mkdtempSync(path.resolve('work/firefox-'))
    // If macOS creates these standard folders itself, it can assign its
    // protected home-directory ACL to a temporary browser profile.
    for (const sub of [
      'Library/Application Support/Firefox',
      'Library/Caches/Firefox',
      'tmp',
      'Downloads',
      'Documents',
      'Desktop',
      'Music',
      'Pictures',
      'Movies',
      'Public',
    ])
      fs.mkdirSync(path.join(temp, sub), { recursive: true })
    options.env = {
      ...process.env,
      HOME: temp,
      CFFIXED_USER_HOME: temp,
      TMPDIR: path.join(temp, 'tmp'),
      MOZ_NO_REMOTE: '1',
    }
  }
  if (name === 'chromium' && !fs.existsSync(chromium.executablePath())) options.channel = 'chrome'
  const browser = await engine.launch(options)
  if (temp)
    process.once('beforeExit', () => fs.promises.rm(temp, { force: true, recursive: true, maxRetries: 8 }))
  return browser
}
export async function pageAt(browser, options = {}, remote = false) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 820 }, ...options })
  const issues = []
  page.on('pageerror', (err) => {
    issues.push(err.message)
    console.error(err)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('console', msg.text())
  })
  page.on('response', (res) => {
    if (res.status() >= 400) issues.push(res.status() + ' ' + res.url())
  })
  if (!remote)
    await page.route('**/*', async (route) => {
      if (/^(blob|data):/.test(route.request().url())) return route.continue()
      const { origin, pathname } = new URL(route.request().url())
      if (origin !== 'https://arcade.invalid' || !pathname.startsWith('/one-last-scuff/'))
        return route.abort()
      const suffix = decodeURIComponent(pathname.slice('/one-last-scuff/'.length))
      const fn = path.resolve(root, suffix + (pathname.endsWith('/') ? 'index.html' : ''))
      if (!fn.startsWith(root + '/') || !fs.existsSync(fn))
        return route.fulfill({ status: 404, body: 'No such asset.' })
      const range = route
        .request()
        .headers()
        .range?.match(/^bytes=(\d+)-(\d*)$/)
      if (range) {
        const file = fs.readFileSync(fn)
        const first = Number(range[1]),
          end = range[2] ? Math.min(Number(range[2]), file.length - 1) : file.length - 1
        const formats = { '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' }
        return route.fulfill({
          status: 206,
          contentType: formats[path.extname(fn)],
          body: file.subarray(first, end + 1),
          headers: {
            'Accept-Ranges': 'bytes',
            'Content-Range': 'bytes ' + first + '-' + end + '/' + file.length,
            'Access-Control-Allow-Origin': '*',
          },
        })
      }
      return route.fulfill({ path: fn, headers: { 'Access-Control-Allow-Origin': '*' } })
    })
  return { page, issues, base: remote ? live : local }
}
