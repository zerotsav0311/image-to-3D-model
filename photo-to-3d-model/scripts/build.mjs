#!/usr/bin/env node
// Builds 3D models coded in three.js and saves, for each model:
//   <out>/models/<slug>.glb        the 3D model (metres, centred), for <model-viewer>, three.js, Blender
//   <out>/previews/<slug>-0..3.png  front, three-quarter, back and top views, to compare with the photo
//   <out>/posters/<slug>.webp       a clean 4:5 render on a transparent background (product cards, thumbnails)
//
// Usage:
//   node build.mjs <models.js> [out-dir] [slug ...]
//
// <models.js> exports `MODELS = { slug: () => THREE.Group }` and imports from './lib.js' and 'three'.
// Needs, in the folder you run it from (or the skill folder): the `three` and `playwright` npm
// packages, and a Chromium (`npx playwright install chromium`, or set CHROME_PATH to a Chrome).
// Poster angles per model: export `ANGLES = { slug: [azimuth, elevation] }` from <models.js>.

import http from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, resolve, basename } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const [modelsArg, outArg = 'out', ...only] = process.argv.slice(2)
if (!modelsArg) {
  console.log('Usage: node build.mjs <models.js> [out-dir] [slug ...]')
  process.exit(1)
}
const modelsFile = resolve(modelsArg)
const outDir = resolve(outArg)

// Find a package from the current folder first, then from the skill folder
function find(pkg) {
  for (const from of [process.cwd(), here]) {
    // walk up node_modules folders (works even when a package hides package.json in "exports")
    let dir = from
    while (true) {
      const candidate = join(dir, 'node_modules', pkg, 'package.json')
      if (existsSync(candidate)) return candidate
      const up = dirname(dir)
      if (up === dir) break
      dir = up
    }
  }
  return null
}
const threePkg = find('three')
if (!threePkg) {
  console.log('Missing the "three" package. Run:  npm i three')
  process.exit(1)
}
const threeDir = dirname(threePkg)
const pwPkg = process.env.PLAYWRIGHT_PATH ? null : find('playwright')
const pwEntry = process.env.PLAYWRIGHT_PATH ?? (pwPkg && join(dirname(pwPkg), 'index.mjs'))
if (!pwEntry || !existsSync(pwEntry)) {
  console.log('Missing the "playwright" package. Run:  npm i -D playwright && npx playwright install chromium')
  process.exit(1)
}
const { chromium } = await import(pathToFileURL(pwEntry).href)

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{ "imports": { "three": "/three/build/three.module.js", "three/addons/": "/three/examples/jsm/" } }</script>
<style>html,body{margin:0;background:#0a0a0c}</style></head>
<body><script type="module" src="/skill/render.js"></script></body></html>`

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' }
const server = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0])
  let file = null
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html' })
    return res.end(PAGE)
  }
  if (url.startsWith('/three/')) file = join(threeDir, url.slice(7))
  else if (url === '/skill/render.js') file = join(here, 'render.js')
  else if (url === '/work/lib.js' && !existsSync(join(dirname(modelsFile), 'lib.js'))) file = join(here, 'lib.js')
  else if (url === '/work/models.js') file = modelsFile
  else if (url.startsWith('/work/')) file = join(dirname(modelsFile), url.slice(6))
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const port = server.address().port

for (const d of ['models', 'previews', 'posters']) await mkdir(join(outDir, d), { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('  [page]', m.text()))
page.on('pageerror', (e) => console.log('  [page error]', e.message))
await page.goto(`http://127.0.0.1:${port}/`)
await page.waitForFunction(() => window.ready === true || window.loadError, null, { timeout: 60000 })
const loadError = await page.evaluate(() => window.loadError)
if (loadError) {
  console.log('Could not load the models file:', loadError)
  await browser.close(); server.close(); process.exit(1)
}
const all = await page.evaluate(() => window.listPieces())
const want = only.length ? only : all
let failed = 0
for (const slug of want) {
  const t0 = Date.now()
  try {
    const r = await page.evaluate((s) => window.buildPiece(s), slug)
    const glb = Buffer.from(r.glb, 'base64')
    await writeFile(join(outDir, 'models', `${slug}.glb`), glb)
    for (let i = 0; i < r.shots.length; i++) await writeFile(join(outDir, 'previews', `${slug}-${i}.png`), Buffer.from(r.shots[i].split(',')[1], 'base64'))
    await writeFile(join(outDir, 'posters', `${slug}.webp`), Buffer.from(r.poster.split(',')[1], 'base64'))
    const mb = glb.length / 1048576
    console.log(`${slug.padEnd(40)} ${mb.toFixed(2)} MB  ${r.tris} tris  ${r.meshes} meshes  ${r.size.join(' × ')} cm  ${((Date.now() - t0) / 1000).toFixed(1)}s${mb > 2 ? '  ← over 2 MB, lower the detail' : ''}`)
  } catch (e) {
    failed++
    console.log(`${slug}: FAILED ${e.message.split('\n')[0]}`)
  }
}
await browser.close()
server.close()
console.log(`\n${want.length - failed} of ${want.length} built → ${outDir}`)
process.exit(failed ? 1 : 0)
