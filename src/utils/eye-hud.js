import { loadPictureImage } from '../sections/forest/utils/forest-picture.js'
import { drawEyePupil, EYE_BLINK } from './eye-pupil.js'
import { cutSheet, FRAMES, SHEET_H } from './eye-sheet.js'
import { unloadSprite } from './sprite-unload.js'
//
// The watching eye: the big one of the ready screen and the small one in a
// level's top right corner (components/lesson-indicator.js). Each section
// has its own picture of it — one sheet holding its three blink frames
// side by side (open, half shut, shut): forest/eye_line.png and
// cave0/eye_line.png. Nothing about a picture is written down here: it is
// read off the picture itself, once per page (eye-sheet.js, which the
// loader's worker uses too), so a redrawn sheet needs no change in the code.
// The three cuts are laid on one sheet SHEET_H px tall (kept for every
// engine booted on the page): a whole picture is over 2048 px wide, more
// than a texture may be on a phone. A scene loads the sprite of the eye
// it draws itself (load), no bigger than it draws it — SHARP times the
// height it is drawn at, for a screen denser than its px, SHEET_H at the
// most; sampled smoothly — and only that eye's: the small eye of a level's
// corner needs a tenth of the texture the big one of the ready screen
// does. The eye blinks now and then — EYE_BLINK (eye-pupil.js),
// the next blink BLINK_EVERY s after the last (a time drawn between its
// two ends).
//
export const EYE_ART = { FOREST: 'forest', CAVE: 'cave' }
const ARTS = {
  [EYE_ART.FOREST]: { sprite: 'eye-line-forest', url: './forest/compact/eye_line.webp' },
  [EYE_ART.CAVE]: { sprite: 'eye-line-cave', url: './cave0/compact/eye_line.webp' }
}
const SHARP = 2
const BLINK_EVERY = [10, 20]
const sheets = new Map()
const loading = new Map()
const loadedFor = new WeakMap()

/**
 * Creates an eye's blink: open now, its first blink a while off.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Blink state (its `frame` is the picture's frame to draw now)
 */
export function create(k) {
  return { k, frame: 0, step: -1, timer: 0, nextAt: k.time() + blinkDelay() }
}

/**
 * Decodes eyes' pictures and cuts their sheets (once per page each) — all
 * of them, or the ones asked for (the engine's boot loads the forest's
 * only: the cave's is the cave level's to load). Call before load().
 * @param {Array<string>} [arts] - EYE_ART values (default: every one)
 * @returns {Promise<void>}
 */
export async function loadPictures(arts = Object.values(EYE_ART)) {
  await Promise.all(arts.map(art => loadSheet(ARTS[art])))
}

/**
 * Whether an eye's picture has been decoded and cut (loadPictures).
 * @param {string} art - One of EYE_ART
 * @returns {boolean}
 */
export function hasPicture(art) {
  return sheets.has(ARTS[art].url)
}

/**
 * An eye's cut sheet (eye-sheet.js), once decoded (loadPictures) — what
 * the loader draws the eye from on a canvas of its own.
 * @param {string} art - One of EYE_ART
 * @returns {Object|undefined}
 */
export function sheetOf(art) {
  return sheets.get(ARTS[art].url)
}

/**
 * An eye's picture as the game loads it: its address (not yet keyed by the
 * build: asset-url.js).
 * @param {string} art - One of EYE_ART
 * @returns {string}
 */
export function pictureUrl(art) {
  return ARTS[art].url
}

/**
 * Loads an eye's sprite into a live Kaplay instance for drawing it
 * `height` px tall (see SHARP) — once: again only for a bigger one than
 * it has. Does nothing for a picture that has not been decoded
 * (loadPictures).
 * @param {Object} k - Kaplay instance
 * @param {string} art - One of EYE_ART
 * @param {number} height - How tall it will be drawn (px)
 */
export function load(k, art, height) {
  const sheet = sheets.get(ARTS[art].url)
  const own = loadedFor.get(k) ?? loadedFor.set(k, {}).get(k)
  const tall = Math.min(SHEET_H, Math.ceil(height * SHARP))
  if (!sheet || own[art] >= tall) return
  const w = Math.round(sheet.w * tall / SHEET_H)
  const canvas = document.createElement('canvas')
  canvas.width = w * FRAMES
  canvas.height = tall
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < FRAMES; i++) ctx.drawImage(sheet.canvas, i * sheet.w, 0, sheet.w, SHEET_H, i * w, 0, w, tall)
  k.loadSprite(ARTS[art].sprite, canvas, { sliceX: FRAMES, singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
  own[art] = tall
}

/**
 * Takes an eye's sprite off a live Kaplay instance (a scene that drew it
 * big is left: the next one loads its own).
 * @param {Object} k - Kaplay instance
 * @param {string} art - One of EYE_ART
 */
export function unload(k, art) {
  const own = loadedFor.get(k)
  if (!own?.[art]) return
  unloadSprite(k, ARTS[art].sprite)
  own[art] = 0
}

/**
 * Moves an eye's blink on.
 * @param {Object} inst - Blink state
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  if (inst.step < 0) {
    if (inst.k.time() < inst.nextAt) return
    inst.step = 0
    inst.timer = 0
  }
  inst.timer += dt
  inst.step += Math.floor(inst.timer / EYE_BLINK.step)
  inst.timer %= EYE_BLINK.step
  if (inst.step < EYE_BLINK.frames.length) {
    inst.frame = EYE_BLINK.frames[inst.step]
    return
  }
  inst.step = -1
  inst.frame = 0
  inst.nextAt = inst.k.time() + blinkDelay()
}

/**
 * How wide an eye's picture is drawn at a height (as wide as tall while
 * its picture is not decoded).
 * @param {string} art - One of EYE_ART
 * @param {number} height - Px
 * @returns {number} Px
 */
export function widthAt(art, height) {
  const sheet = sheets.get(ARTS[art].url)
  return sheet ? sheet.w * height / SHEET_H : height
}

/**
 * Where the middle of an eye's white is in its picture drawn at a height
 * (the picture's middle while it is not decoded).
 * @param {string} art - One of EYE_ART
 * @param {number} height - Px
 * @returns {{x: number, y: number}} From the picture's top left corner (px)
 */
export function whiteAt(art, height) {
  const sheet = sheets.get(ARTS[art].url)
  const scale = height / SHEET_H
  return sheet ? { x: sheet.white.x * scale, y: sheet.white.y * scale } : { x: height / 2, y: height / 2 }
}

/**
 * Draws an eye — its picture's frame, and its pupil turned toward what it
 * watches.
 * @param {Object} k - Kaplay instance
 * @param {Object} eye
 * @param {string} eye.art - One of EYE_ART
 * @param {number} eye.x - Left edge
 * @param {number} eye.y - Top edge
 * @param {number} eye.height - How tall it is drawn (its width follows: widthAt)
 * @param {number} eye.frame - Blink frame (a blink state's `frame`)
 * @param {number} eye.targetX - X of what it watches (in the space it is drawn in)
 * @param {number} eye.targetY - Y of it
 * @param {number} [eye.opacity=1]
 * @param {boolean} [eye.fixed=false] - Drawn in screen space
 */
export function onDraw(k, eye) {
  const art = ARTS[eye.art]
  const sheet = sheets.get(art.url)
  const { x, y, height, frame, opacity = 1, fixed = false } = eye
  if (!sheet || !k.getSprite(art.sprite)) return
  const scale = height / SHEET_H
  k.drawSprite({ sprite: art.sprite, frame, pos: k.vec2(x, y), width: sheet.w * scale, height, opacity, fixed })
  drawEyePupil(k, {
    x: x + sheet.white.x * scale,
    y: y + sheet.white.y * scale,
    rx: sheet.white.rx * scale,
    ry: sheet.white.ry * scale,
    cover: sheet.cover[frame],
    targetX: eye.targetX,
    targetY: eye.targetY,
    opacity,
    fixed
  })
}
//
// A picture decoded and cut into its sheet, kept for every engine booted
// on this page — once, however many ask while it is on its way (the loader
// asks before the level does); a failed one is asked for again.
//
function loadSheet(art) {
  if (sheets.has(art.url)) return Promise.resolve()
  loading.has(art.url) || loading.set(art.url, cutPicture(art).finally(() => loading.delete(art.url)))
  return loading.get(art.url)
}
async function cutPicture(art) {
  const img = await loadPictureImage(art.url)
  img && sheets.set(art.url, cutSheet(img, newCanvas))
}
//
// A canvas off the page where there is one: only such a canvas outlives a
// lost GPU process (eye-sheet.js).
//
function newCanvas(width, height) {
  if (window.OffscreenCanvas) return new OffscreenCanvas(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}
function blinkDelay() {
  return BLINK_EVERY[0] + Math.random() * (BLINK_EVERY[1] - BLINK_EVERY[0])
}
