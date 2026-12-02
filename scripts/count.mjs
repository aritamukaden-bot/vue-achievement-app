// 実績データの件数・ID重複・名前重複をチェックする
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
const entry = fileURLToPath(new URL('../src/data/achievements/index.ts', import.meta.url))
const out = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, platform: 'node' })
const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
const { achievements, categories } = mod
let ok = true
const ids = new Map(), names = new Map()
for (const a of achievements) {
  if (ids.has(a.id)) { ok = false; console.error('ID重複:', a.name, ids.get(a.id)) }
  if (names.has(a.name)) { ok = false; console.error('名前重複:', a.name) }
  ids.set(a.id, a.name); names.set(a.name, true)
}
for (const c of categories) console.log(c.icon, c.name.padEnd(10, '　'), achievements.filter((a) => a.category === c.id).length)
const r = [1, 2, 3, 4].map((n) => achievements.filter((a) => a.rarity === n).length)
console.log('レア度別', r.join(' / '))
console.log('合計', achievements.length)
if (!ok) process.exit(1)
