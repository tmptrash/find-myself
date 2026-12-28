import { CFG } from '../cfg.js'
import * as TreeBirds from '../sections/forest/components/tree-birds.js'
//
// The green bird of the ready screen's front trees: the forest's own (tree-birds.js), in its own colours. It sits on the boughs of
// the two big trees, flies over from one to the other, and now and then comes down onto one of the boulders. When the hero or
// the newt comes near it there it starts up and is off to a tree again. It does not sing, it is night: only its wings are heard.
//
// LOOK: as tree-birds.js's ROWS — how big (in the design's px), how loud its wings beat, how long it sits (s), how deep it swings down on its way from tree to
// tree (the design's px: over them there is no room). A boulder is chosen STONE_ODDS times as likely as a bough just as far.
//
const LOOK = { size: 1, pale: 0, birds: 1, loud: 1, sit: { least: 7, range: 13 } }
const DIP = 110
const STONE_ODDS = 0.12

/**
 * Sets the bird on one of the front trees.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {Array<Array<{x: number, y: number}>>} cfg.trees - Where it may sit on them, tree by tree (Scenery.laidFrontPerches)
 * @param {Array<{x: number, y: number}>} cfg.stones - The boulders' tops
 * @param {number} cfg.scale - How big the scenery is drawn
 * @param {number} cfg.z - Its draw z
 * @param {number} cfg.w - The view's width
 * @param {(x: number, y: number, loud: number) => void} cfg.onFlap - It beats its wings there, so loud
 * @returns {Object} Bird inst
 */
export function create({ k, trees, stones, scale, z, w, onFlap }) {
  const { birdFront, skyTop } = CFG.visual.colors.ready
  const row = {
    trees: [...trees, stones.map(stone => ({ ...stone, isLow: true, odds: STONE_ODDS }))],
    crowns: [],
    shift: stillShift,
    look: { ...LOOK, size: LOOK.size * scale, dip: DIP * scale, haze: skyTop }
  }
  const inst = { flock: TreeBirds.create({ k, rows: [row], greens: [birdFront], isSharp: true, onFlap }), view: { x1: 0, x2: w }, layer: null }
  inst.layer = k.add([k.z(z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Lives it on.
 * @param {Object} inst - Bird inst
 * @param {number} dt - Frame delta
 * @param {number} fade - How much of the scene shows: 0 … 1 (the rest of the bird is the night's own colour, as the scene's)
 * @param {Array<{x: number, y: number}>} dangers - Where those are whom it is afraid of
 */
export function onUpdate({ flock, layer }, dt, fade, dangers) {
  layer.hidden = fade <= 0
  if (layer.hidden) return
  TreeBirds.setPale(flock, 0, 1 - fade)
  TreeBirds.onUpdate(flock, dt, dangers)
}
function onDraw({ flock, view }) {
  TreeBirds.onDraw(flock, 0, view)
}
function stillShift() {
  return 0
}
