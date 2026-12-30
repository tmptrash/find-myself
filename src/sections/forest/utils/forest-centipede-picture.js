import { cutPicture, forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
import { applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
//
// The centipede's parts, cut from flatline's painting of it (assets/forest/refs/centipede_painted.png) onto one sheet
// (assets/forest/centipede_kit.png): the round back plates and their thorns, the belly, the head with its brow, eye and
// pupil apart, a white spot for flat colours. Legs, tail claws, antennae and the fang that is its lower jaw (in the painting's colours) lie on it pulled straight, the way they are laid along their bent
// lines (predator-draw.js). The sheet is baked whole, once per live k, as fine as the screen shows it.
//
const URL = 'forest/compact/centipede_kit.webp'
const SPRITE = 'forest0-centipede-v3'
const SEED = 8147
//
// Seen as small as it is in the game its lit spots and dark rims run together: it is graded a little stronger than painted.
//
const GRADE = { contrast: 1.1, saturation: 1.15, grain: 0.12 }
export const SHEET = { w: 1100, h: 640 }
//
// The sheet's px to a world px, and the bake's: FINER than the screen's, within DENSITY.
//
export const UNIT = 10.35
const FINER = 1.5
const DENSITY = { least: 2, most: 4 }
//
// Where each part lies on the sheet (px).
//
const PARTS = {
  brow: [6, 6, 380, 252],
  head: [394, 6, 380, 252],
  balls: [[786, 11, 164, 151], [11, 272, 161, 141], [192, 271, 135, 128]],
  thorns: [[342, 266, 130, 92], [573, 266, 104, 80], [685, 266, 106, 71]],
  belly: [799, 266, 132, 70],
  tails: [[6, 426, 183, 60], [197, 426, 202, 60]],
  legs: [[448, 426, 209, 46], [665, 426, 197, 46], [870, 426, 193, 46]],
  feelers: [[6, 494, 395, 40], [409, 494, 333, 40]],
  eye: [480, 266, 85, 85],
  pupil: [407, 426, 33, 49],
  glint: [750, 494, 36, 24],
  white: [794, 494, 8, 8],
  jaw: [6, 540, 284, 92]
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
