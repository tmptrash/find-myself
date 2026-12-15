import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
//
// The bake cache's key (`import { BAKE_KEY } from 'virtual:bake-key'`): a
// hash of every source file under src/ and every compact picture, sound and
// font under assets/ (any `compact` folder: what the game loads) — what
// the levels' bakes are made of. A change to any of them is a new key, and
// the bakes kept under the old one (src/utils/bake-cache.js) are never read
// again. A build works it out once; the dev server anew whenever a file
// there changes (the page reloads and asks for it again).
//
const ID = 'virtual:bake-key'
const RESOLVED = '\0' + ID
const SRC = 'src'
const ASSETS = 'assets'
const COMPACT = 'compact'
const KEY_LEN = 16

/**
 * The plugin serving the bake key.
 * @returns {Object} Vite plugin
 */
export function create() {
  let key = null
  let root = process.cwd()
  return {
    name: 'bake-key',
    configResolved: config => (root = config.root),
    resolveId: id => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null
      key ??= computeKey(root)
      return `export const BAKE_KEY = '${key}'`
    },
    handleHotUpdate(ctx) {
      if (!makesKey(root, ctx.file)) return
      key = null
      const mod = ctx.server.moduleGraph.getModuleById(RESOLVED)
      mod && ctx.server.moduleGraph.invalidateModule(mod)
    }
  }
}

/**
 * Every file under a folder, its subfolders' included.
 * @param {string} dir - The folder
 * @returns {string[]} Their paths
 */
export function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)]))
}
//
// The hash of every file the key is made of, taken in a fixed order (their
// paths and their bytes) — under the project's root.
//
function computeKey(root) {
  const hash = createHash('sha1')
  const files = [...filesUnder(join(root, SRC)), ...filesUnder(join(root, ASSETS)).filter(isCompact)].sort()
  files.forEach(file => {
    hash.update(relative(root, file))
    hash.update(readFileSync(file))
  })
  return hash.digest('hex').slice(0, KEY_LEN)
}
function makesKey(root, file) {
  const rel = relative(root, file)
  return rel.startsWith(SRC + sep) || (rel.startsWith(ASSETS + sep) && isCompact(file))
}
function isCompact(file) {
  return file.split(sep).includes(COMPACT)
}
