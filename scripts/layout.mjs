import { readFile, writeFile } from 'node:fs/promises'
const src = await readFile(new URL('../game/layout.blood', import.meta.url), 'utf8')
const names = [...src.matchAll(/pub const (\w+): (?:u64|f64) = ([\d.]+)/g)]
if (!names.some(([, name]) => name === 'SIZE')) throw new Error('Incomplete ABI')
const lines = names.map(([, name, n]) => '  ' + name + ': ' + n)
await writeFile(
  new URL('../site/play/layout.js', import.meta.url),
  '// Generated from game/layout.blood by scripts/layout.mjs\nexport const S = Object.freeze({\n' +
    lines.join(',\n') +
    '\n})\n'
)
