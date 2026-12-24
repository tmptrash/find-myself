import { existsSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync } from 'node:fs'
import { basename, extname, join, relative, resolve, sep } from 'node:path'

//
// The build copies the whole of assets/ into dist/ (Vite's publicDir), and
// beside the game's own art that folder holds what the game never loads:
// reference pictures, drafts, sounds that were tried and dropped, notes —
// about a third of its size. Once the bundle is written, every copied
// file the bundle does not name is taken out of dist/ again: a file stays
// if the built code, styles, page or manifest (TEXT: by their endings)
// hold its name, or if it is one the browser asks for by itself (KEEP: the
// page's manifest; its icons the manifest and the page name) —
// and what a copied file that stays names stays with it (a stylesheet's
// fonts), but not what one that goes named: the original stylesheet,
// read with the rest, kept the TTFs it names beside their compact copies.
// A picture's AVIF stays with the WebP it lies beside: the code names only
// that one (src/utils/picture-format.js).
// Nothing is touched in assets/ itself, and the dev server serves it whole.
//
const TEXT = ['.js', '.css', '.html', '.webmanifest']
const KEEP = ['manifest.webmanifest']
const MB = 1024 * 1024
const AVIF = /\.avif$/
const WEBP = '.webp'

/**
 * Creates the Vite plugin that prunes dist/ of unused copies of assets/
 * after a build.
 * @param {Object} [cfg]
 * @param {string} [cfg.assets='assets'] - The public folder the build copies
 * @param {string} [cfg.dist] - The build's output folder (Vite's own by default)
 * @returns {Object} Vite plugin
 */
export function create(cfg = {}) {
  const inst = { assets: cfg.assets ?? 'assets', dist: cfg.dist ?? '' }
  return {
    name: 'prune-dist-assets',
    apply: 'build',
    configResolved(config) {
      inst.dist ||= resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      prune(inst)
    }
  }
}
//
// Takes out of dist/ every copy of a file of assets/ the bundle does not
// name, then the folders left empty, and says how much went.
//
function prune(inst) {
  if (!existsSync(inst.dist) || !existsSync(inst.assets)) return
  const built = filesUnder(inst.dist)
  const copies = built.filter(file => isCopyOf(inst, file) && !KEEP.includes(basename(file)))
  const kept = new Set(built.filter(file => !copies.includes(file)))
  let text = textOf([...kept])
  let named = []
  do {
    named = copies.filter(file => !kept.has(file) && isNamedIn(text, basename(file).replace(AVIF, WEBP)))
    named.forEach(file => kept.add(file))
    text = textOf(named)
  } while (named.length)
  const unused = copies.filter(file => !kept.has(file))
  const freed = unused.reduce((sum, file) => sum + statSync(file).size, 0)
  unused.forEach(file => unlinkSync(file))
  dropEmptyFolders(inst.dist)
  process.stdout.write(`prune-dist-assets: ${unused.length} unused files out of dist/, ${(freed / MB).toFixed(1)} MB\n`)
}
//
// What the text files among `files` say (TEXT), as one text.
//
function textOf(files) {
  return files.filter(file => TEXT.includes(extname(file))).map(file => readFileSync(file, 'utf8')).join('\n')
}
//
// Whether the text names a file: its name whole, not the end of a longer
// one (icon.png is not named by apple-touch-icon.png).
//
function isNamedIn(text, name) {
  return new RegExp(`(?<![\\w.-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(text)
}
//
// Whether a file of dist/ is a copy of one of assets/ (the same path under
// both).
//
function isCopyOf(inst, file) {
  return existsSync(join(inst.assets, relative(inst.dist, file).split(sep).join('/')))
}
function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)]))
}
//
// Removes the folders under dir that hold nothing any more (deepest first).
//
function dropEmptyFolders(dir) {
  readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory()).forEach(entry => dropEmptyFolders(join(dir, entry.name)))
  readdirSync(dir).length || rmdirSync(dir)
}
