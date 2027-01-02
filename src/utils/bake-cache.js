import { BAKE_KEY } from 'virtual:bake-key'
//
// Bakes kept between visits in the browser's private file store (OPFS): a
// level's (or a scene's: 'ready', 'menu') pictures and the data worked out
// along with them, in a folder of its own (`scope`) under the bake key (virtual:bake-key: a hash of the
// game's sources and compact pictures, scripts/bake-key.js) and the
// store's own FORMAT — any change to them and the bakes kept before are
// thrown away (the scope's other folders go when it is opened). A scope whose bakes depend on something more (the
// window's size) is opened with that as its `variant`: it keeps one variant only, the last one opened. Opened
// (open) before its level builds — every time it builds —, a scope's kept
// bakes are all read in; the level then takes each bake it finds (image,
// bytes, json: each taken once and let go of, so nothing of it stays in
// memory past the build) and bakes the rest as ever, keeping what it baked (keepImage, keepBytes,
// keepJson) — written once the level shows (save), the manifest last, so
// a store left half-written is never read. Every kept bake is what baking
// it gives, whole: one taken from the store leaves the level as baking it
// would have. Pictures are kept as PNG (lossless) and read back with no
// premultiplying and no colour conversion, then drawn onto a canvas as
// the baked one was; data as raw bytes or JSON. With no OPFS (an old
// browser, a page off file://) or on any error, nothing is kept or read:
// the level bakes as it always did. What the last scope opened took from
// the store and baked anew is counted (usage: the perf readout shows it).
//
const ROOT = 'bakes'
const MANIFEST = 'manifest.json'
const FORMAT = 1
const KIND = { IMAGE: 'image', BYTES: 'bytes', JSON: 'json' }
const PNG = 'image/png'
const BITMAP_OPTS = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
const scopes = new Map()
let last = null

/**
 * Opens a scope's store: every bake kept there and not read in yet (or
 * taken since) is read in — once the reading before, if any, is done.
 * @param {string} scope - The level's folder ('cave0')
 * @param {boolean} [isCounted=true] - It is the scene's own, the one usage() tells of
 * @param {string} [variant=''] - What its bakes depend on beside the key (a window's size): opened with another one, what it kept for the last is thrown away
 * @returns {Promise<void>} Resolves once it is read (or found empty, or unusable)
 */
export function open(scope, isCounted = true, variant = '') {
  scopes.has(scope) || scopes.set(scope, { ready: false, dir: null, tried: false, known: new Map(), entries: new Map(), pending: new Map(), opening: Promise.resolve(), taken: 0, baked: 0, variant: '' })
  const state = scopes.get(scope)
  state.ready = false
  state.taken = 0
  state.baked = 0
  isCounted && (last = scope)
  state.opening = state.opening.then(() => readScope(scope, state, variant)).finally(() => (state.ready = true))
  return state.opening
}

/**
 * What the scope opened last took from the store and baked anew since it
 * was opened (none taken and some baked: its first load; neither: all in
 * memory already, from an earlier build of this page).
 * @returns {{scope: string, on: boolean, taken: number, baked: number}|null} Null before any scope is opened; on: false with no store (no OPFS, an error)
 */
export function usage() {
  const state = last && scopes.get(last)
  return state ? { scope: last, on: Boolean(state.dir) || !state.tried, taken: state.taken, baked: state.baked } : null
}

/**
 * Whether a scope's store has been read in (the last open has resolved).
 * @param {string} scope - The level's folder
 * @returns {boolean}
 */
export function isOpen(scope) {
  return Boolean(scopes.get(scope)?.ready)
}

/**
 * Whether a bake was read in and not taken yet.
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @returns {boolean}
 */
export function has(scope, name) {
  return Boolean(scopes.get(scope)?.entries.has(name))
}

/**
 * A kept picture as a canvas of its own (taken: asked again, null till
 * the store is opened again), or null.
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @param {boolean} [readBack=false] - Its pixels will be read (a 2D context that reads back fast)
 * @returns {HTMLCanvasElement|null}
 */
export function image(scope, name, readBack = false) {
  const bitmap = entryOf(scope, name, KIND.IMAGE)
  if (!bitmap) return null
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d', readBack ? { willReadFrequently: true } : undefined).drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvas
}

/**
 * Kept bytes (taken, as image), or null.
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @returns {Uint8Array|null}
 */
export function bytes(scope, name) {
  return entryOf(scope, name, KIND.BYTES)
}

/**
 * Kept data (JSON; taken, as image), or null.
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @returns {*}
 */
export function json(scope, name) {
  return entryOf(scope, name, KIND.JSON)
}

/**
 * Keeps a baked picture (as PNG, encoded now in the background, written
 * by save) — unless it is kept already or the store is not open. A canvas
 * its baker has no more use for (`free`: it is on the GPU by now) is given
 * back at once: toBlob has taken its own copy of the picture by the time it
 * returns, and left to the garbage collector a level's baked tiles stood in
 * memory beside all that was baked after them.
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @param {HTMLCanvasElement} canvas - The picture as baked
 * @param {boolean} [free=false] - Give the canvas's pixels back at once
 */
export function keepImage(scope, name, canvas, free = false) {
  keep(scope, name, KIND.IMAGE, () => new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error(name))), PNG)))
  free && freeCanvas(canvas)
}

/**
 * Gives a canvas's pixels back at once (not when it is collected).
 * @param {HTMLCanvasElement} canvas - A canvas nothing draws or reads any more
 */
export function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}

/**
 * Keeps baked bytes (written by save).
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @param {Uint8Array} data - The bytes
 */
export function keepBytes(scope, name, data) {
  keep(scope, name, KIND.BYTES, () => Promise.resolve(data))
}

/**
 * Keeps baked data as JSON (written by save).
 * @param {string} scope - The level's folder
 * @param {string} name - The bake's name
 * @param {*} value - Plain data
 */
export function keepJson(scope, name, value) {
  keep(scope, name, KIND.JSON, () => Promise.resolve(JSON.stringify(value)))
}

/**
 * Lets go of what was read in and not taken (bakes the level had in
 * memory already from an earlier build): nothing of the store stays in
 * memory past the build.
 * @param {string} scope - The level's folder
 */
export function release(scope) {
  const entries = scopes.get(scope)?.entries
  entries?.forEach(entry => entry.kind === KIND.IMAGE && entry.value.close())
  entries?.clear()
}

/**
 * Writes what was kept since the scope was opened, then its manifest
 * (what is in the store now). Nothing happens when nothing new was kept.
 * @param {string} scope - The level's folder
 * @returns {Promise<void>}
 */
export async function save(scope) {
  const state = scopes.get(scope)
  if (!state?.dir || !state.pending.size) return
  const pending = [...state.pending.entries()]
  state.pending.clear()
  try {
    for (const [name, { kind, data }] of pending) {
      await writeFile(state.dir, name, await data)
      state.known.set(name, kind)
    }
    await writeFile(state.dir, MANIFEST, JSON.stringify([...state.known.entries()].map(([name, kind]) => ({ name, kind }))))
  } catch {
    state.dir = null
  }
}
//
// One bake to be written (see keepImage): not when it is in the store
// already, nor with no store.
//
function keep(scope, name, kind, make) {
  const state = scopes.get(scope)
  if (!state?.dir || state.known.has(name) || state.pending.has(name)) return
  state.baked++
  const data = make()
  data.catch(() => {})
  state.pending.set(name, { kind, data })
}
//
// A bake read in, taken out of the scope (see image).
//
function entryOf(scope, name, kind) {
  const state = scopes.get(scope)
  const entry = state?.entries.get(name)
  if (!entry || entry.kind !== kind) return null
  state.entries.delete(name)
  state.taken++
  return entry.value
}
//
// The scope's folder for this key opened, the first time (its folders for
// other keys thrown away), and every bake its manifest lists that is not
// in memory read in — all of them or none. With another variant than the last: that one's folder instead.
//
async function readScope(scope, state, variant) {
  try {
    state.variant === variant || turnTo(state, variant)
    state.tried || await openFolder(scope, state)
    if (!state.dir) return
    const listed = (await readManifest(state.dir)).filter(entry => !state.entries.has(entry.name))
    const read = await Promise.all(listed.map(entry => readEntry(state.dir, entry)))
    read.forEach((value, i) => {
      state.known.set(listed[i].name, listed[i].kind)
      state.entries.set(listed[i].name, { kind: listed[i].kind, value })
    })
  } catch {
    state.dir = null
    state.known.clear()
    state.entries.clear()
  }
}
//
// Another variant of the scope from now on: nothing of the last one is of use.
//
function turnTo(state, variant) {
  state.variant = variant
  state.tried = false
  state.dir = null
  state.known.clear()
  state.pending.clear()
  state.entries.forEach(entry => entry.kind === KIND.IMAGE && entry.value.close())
  state.entries.clear()
}
async function openFolder(scope, state) {
  state.tried = true
  const root = await navigator.storage.getDirectory()
  const area = await (await root.getDirectoryHandle(ROOT, { create: true })).getDirectoryHandle(scope, { create: true })
  const own = `${FORMAT}-${BAKE_KEY}${state.variant}`
  for await (const [name] of area.entries()) name === own || await area.removeEntry(name, { recursive: true })
  state.dir = await area.getDirectoryHandle(own, { create: true })
}
async function readManifest(dir) {
  try {
    const file = await (await dir.getFileHandle(MANIFEST)).getFile()
    return JSON.parse(await file.text())
  } catch {
    return []
  }
}
async function readEntry(dir, entry) {
  const file = await (await dir.getFileHandle(entry.name)).getFile()
  if (entry.kind === KIND.IMAGE) return createImageBitmap(file, BITMAP_OPTS)
  if (entry.kind === KIND.BYTES) return new Uint8Array(await file.arrayBuffer())
  return JSON.parse(await file.text())
}
async function writeFile(dir, name, data) {
  const writable = await (await dir.getFileHandle(name, { create: true })).createWritable()
  await writable.write(data)
  await writable.close()
}
