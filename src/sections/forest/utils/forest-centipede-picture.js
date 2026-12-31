import { cutPicture, forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
import { applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
//
// The centipede's parts, cut from flatline's painting of it (assets/forest/centipede.png) onto one sheet
// (assets/forest/centipede_kit.png): the skin of its whole body from the tail to the nape with the thorns, the head faded at the nape (from the side) and whole (turned), its brow and eye
// apart, a pupil (the painted eye has none), a white spot for flat colours. Legs, tail claws and antennae lie on it pulled straight, the way they are laid along their bent
// lines (predator-draw.js). The sheet is baked whole, once per live k, as fine as the screen shows it.
//
const URL = 'forest/compact/centipede_kit.webp'
const SPRITE = 'forest0-centipede-v4'
const SEED = 8147
//
// Seen as small as it is in the game its lit spots and dark rims run together: it is graded a little stronger than painted.
//
const GRADE = { contrast: 1.1, saturation: 1.15, grain: 0.12 }
export const SHEET = { w: 1704, h: 578 }
//
// The sheet's px to a world px, and the bake's: FINER than the screen's, within DENSITY.
//
export const UNIT = 9.25
const FINER = 1.5
const DENSITY = { least: 2, most: 4 }
//
// Where each part lies on the sheet (px).
//
const PARTS = {
  skin: [6, 6, 1692, 272],
  head: [6, 286, 346, 220],
  whole: [360, 286, 346, 220],
  brow: [714, 286, 182, 120],
  eye: [904, 286, 85, 85],
  tails: [[997, 286, 186, 60], [1191, 286, 177, 60]],
  legs: [[1376, 286, 242, 58], [6, 514, 242, 58], [256, 514, 237, 58]],
  feelers: [[501, 514, 434, 54], [943, 514, 372, 54]],
  pupil: [1323, 514, 33, 49],
  glint: [1364, 514, 28, 20],
  white: [1400, 514, 8, 8]
}
//
// The parts in shares of the sheet: { x, y, w, h }.
//
export const TILES = Object.fromEntries(Object.entries(PARTS).map(([name, box]) => [name, Array.isArray(box[0]) ? box.map(tileOf) : tileOf(box)]))
const picture = lazyPicture(URL)
const bakedByK = new WeakSet()

/**
 * Bakes the sheet once per live k (waits for the picture to load).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<boolean>} Whether it is there
 */
export async function load(k) {
  if (bakedByK.has(k)) return true
  const img = await pictureOf(picture)
  if (!img) return false
  if (bakedByK.has(k)) return true
  bakedByK.add(k)
  const density = Math.max(DENSITY.least, Math.min(DENSITY.most, k.canvas.width / k.width() * FINER))
  const sheet = cutPicture(img, { x: 0, y: 0, ...SHEET }, density / UNIT)
  applyForestLayerGradeToCanvas(sheet, GRADE, SEED)
  k.loadSprite(SPRITE, sheet, { filter: 'linear', singular: true })
  sheet.width = 0
  forgetPicture(picture)
  return true
}

/**
 * The baked sheet's texture.
 * @param {Object} k - Kaplay instance
 * @returns {Object|null} Null till it is baked
 */
export function textureOf(k) {
  return k.getSprite(SPRITE)?.data?.frames?.[0]?.tex ?? null
}
function tileOf([x, y, w, h]) {
  return { x: x / SHEET.w, y: y / SHEET.h, w: w / SHEET.w, h: h / SHEET.h }
}
