// Manual integration suite. Each browser receives an isolated profile.
import { execFileSync } from 'node:child_process'
const live = process.argv.includes('--live')
const engines = process.argv.includes('--all')
  ? ['chromium', 'webkit', 'firefox']
  : [process.env.ENGINE || 'chromium']
for (const engine of engines) {
  for (const suite of ['browser', 'controller', 'embedding', 'site', 'responsive']) {
    execFileSync(process.execPath, ['tests/' + suite + '.mjs', ...(live ? ['--live'] : [])], {
      stdio: 'inherit',
      env: { ...process.env, ENGINE: engine },
    })
  }
}
