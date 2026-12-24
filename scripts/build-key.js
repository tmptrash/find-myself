import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { filesUnder } from './bake-key.js'
//
// The build's version (`import { BUILD_KEY } from 'virtual:build-key'`): a
// hash of everything a build is made of — the sources, every file of
// assets/, the page, the locked packages and Kaplay's patch. Any change to
// any of them is a new key. Every file the game asks the server for goes
// with it in its query (`?v=KEY`: src/utils/asset-url.js in the code, the
// page's stylesheets and the fonts they name here), so a new version is a
// new address for every one of them and no browser on any device takes the
// old one from its cache (GitHub Pages lets them keep a file 10 min, a
// phone's home-screen app longer). Left out: the manifest and its icons (a
// home-screen app knows itself by its manifest's address). The dev server
// sends nothing to keep: there the key is empty and no address changes.
//
const ID = 'virtual:build-key'
const RESOLVED = '\0' + ID
const SOURCES = ['src', 'assets']
const FILES = ['index.html', 'package-lock.json', 'scripts/apply-kaplay-performance-patch.js']
const KEY_LEN = 16
const QUERY = 'v'
const CSS = '.css'
//
// The page's stylesheet links, and the addresses in a stylesheet's url()
// (a data: URL, an absolute one or a fragment stays as it is).
//
const STYLESHEET_LINK = /(<link\b[^>]*\brel="stylesheet"[^>]*\bhref=")([^"?#]+)(")/g
const CSS_URL = /url\((['"]?)(?!data:|https?:|#)([^'")?#]+)\1\)/g

/**
 * The plugin serving the build key (`api.withKey`: an address with it) and putting it on the page's
 * stylesheets and on the files they name.
 * @returns {Object} Vite plugin
 */
export function create() {
  const inst = { root: process.cwd(), dist: '', build: false, key: '' }
  return {
    name: 'build-key',
    api: { withKey: url => (inst.key ? withKey(inst, url) : url) },
    configResolved(config) {
      inst.root = config.root
      inst.build = config.command === 'build'
      inst.dist = resolve(config.root, config.build.outDir)
    },
    buildStart() {
      inst.build && (inst.key = computeKey(inst.root))
    },
    resolveId: id => (id === ID ? RESOLVED : null),
    load: id => (id === RESOLVED ? `export const BUILD_KEY = '${inst.key}'` : null),
    transformIndexHtml(html) {
      return inst.key ? html.replace(STYLESHEET_LINK, (all, head, href, tail) => head + withKey(inst, href) + tail) : html
    },
    closeBundle() {
      inst.key && existsSync(inst.dist) && keyStylesheets(inst)
    }
  }
}
//
// The hash of every file the build is made of, taken in a fixed order
// (their paths and their bytes).
//
function computeKey(root) {
  const hash = createHash('sha1')
  const files = [...SOURCES.flatMap(dir => filesUnder(join(root, dir))), ...FILES.map(file => join(root, file)).filter(existsSync)].sort()
  files.forEach(file => {
    hash.update(relative(root, file))
    hash.update(readFileSync(file))
  })
  return hash.digest('hex').slice(0, KEY_LEN)
}
function withKey(inst, url) {
  return `${url}?${QUERY}=${inst.key}`
}
//
// The stylesheets in dist/ (copied from assets/: the fonts' one): the files
// they name go with the key too.
//
function keyStylesheets(inst) {
  filesUnder(inst.dist).filter(file => extname(file) === CSS).forEach(file => {
    const text = readFileSync(file, 'utf8')
    const keyed = text.replace(CSS_URL, (all, quote, url) => `url(${quote}${withKey(inst, url)}${quote})`)
    keyed !== text && writeFileSync(file, keyed)
  })
}
