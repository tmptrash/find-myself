//
// A test server of the game with handles put into its code on the fly
// (nothing in the project is touched): window.__cave, __forest, __menu,
// __ready (the scenes' state) and __bar (the loader's marks). The working tree by
// default; with a commit as its argument, that commit from a copy in the
// temp folder, to compare with.
//   node serve.mjs             the working tree on 3015
//   node serve.mjs HEAD        the last commit on 3016
//
import { execSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { createServer } from 'vite'
import * as BakeKey from '../../../../scripts/bake-key.js'
import * as BuildKey from '../../../../scripts/build-key.js'
import * as FirstPictures from '../../../../scripts/first-pictures.js'
import * as LoaderStills from '../../../../scripts/loader-stills.js'
import { BASE_PORT, WORK_PORT, say } from './kit.mjs'
const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const PACKAGES = 'node_modules'
const ENGINE = 'kaplay'
const MARK = '  ;(window.__bar ??= []).push([Math.round(performance.now()), '
const HANDLES = [
  { file: '/cave/utils/cave-level.js', at: 'bindLeave(inst)\n', add: '  window.__cave = inst\n' },
  { file: '/forest/scenes/level0.js', at: '    registerForestNativeTeardown(() => {', add: '\n    window.__forest = inst', before: true },
  { file: '/src/scenes/menu.js', at: '    inst.crawler = createMenuCrawler(inst)\n', add: '    window.__menu = inst\n' },
  { file: '/src/scenes/ready.js', at: '    k.onUpdate(() => ReadyFrontBird.onUpdate(', add: '    window.__ready = { k, birds, perches, fireflies, frontBird, hero, newt }\n', before: true },
  { file: '/src/utils/boot-loader.js', at: 'export function setLoaderBarPct(pct) {\n', add: `${MARK}pct])\n` },
  { file: '/src/utils/boot-loader.js', at: 'export function hideLoader() {\n', add: `${MARK}'hide'])\n` }
]
const buildKey = BuildKey.create()
const commit = process.argv[2]
const root = commit ? checkOut(commit) : PROJECT
const port = commit ? BASE_PORT : WORK_PORT
const server = await createServer({
  configFile: false,
  root,
  base: './',
  publicDir: 'assets',
  cacheDir: path.join(os.tmpdir(), `rootward-vite-${port}`),
  server: { port, strictPort: true, hmr: false },
  optimizeDeps: { exclude: ['kaplay'] },
  plugins: [{ name: 'test-handles', transform: addHandles }, BakeKey.create(), LoaderStills.create(), buildKey, FirstPictures.create(buildKey)]
})
await server.listen()
say(`${commit ?? 'the working tree'} on http://localhost:${port} (pid ${process.pid})`)
//
// A commit's files in the temp folder, its pictures too; the packages are linked from the project, but the engine is a copy
// of its own, as it is patched now: a change of a picture or of the engine's patch made after this does not reach it.
//
function checkOut(ref) {
  const sha = execSync(`git rev-parse --short ${ref}`, { cwd: PROJECT }).toString().trim()
  const dir = path.join(os.tmpdir(), `rootward-${sha}`)
  if (fs.existsSync(dir)) return dir
  fs.mkdirSync(dir)
  execSync(`git archive ${sha} | tar -x -C "${dir}"`, { cwd: PROJECT })
  const from = packages(PROJECT)
  const own = path.join(dir, PACKAGES)
  fs.mkdirSync(own)
  fs.readdirSync(from).filter(name => name !== ENGINE).forEach(name => fs.symlinkSync(path.join(from, name), path.join(own, name)))
  fs.cpSync(path.join(from, ENGINE), path.join(own, ENGINE), { recursive: true })
  return dir
}
//
// Where the packages are: a git worktree has none of its own but its checkout's.
//
function packages(dir) {
  return fs.existsSync(path.join(dir, PACKAGES, ENGINE)) ? path.join(dir, PACKAGES) : packages(path.dirname(dir))
}
//
// A module with its handles in; one whose place in the code is gone is an
// error (a test would wait for it for good).
//
function addHandles(code, id) {
  return HANDLES.filter(handle => id.split('?')[0].endsWith(handle.file)).reduce((out, { at, add, before }) => {
    if (!out.includes(at)) throw new Error(`serve.mjs: no "${at.trim()}" in ${id}: mend HANDLES`)
    return out.replace(at, () => (before ? `${add}\n${at}` : `${at}${add}`))
  }, code)
}
