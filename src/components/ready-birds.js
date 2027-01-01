import { CFG } from '../cfg.js'
import * as TreeBirds from '../sections/forest/components/tree-birds.js'
import { loadTreeBird } from '../sections/forest/utils/forest-tree-bird.js'
//
// The green birds of the ready screen: the forest's own (tree-birds.js) on the branches of the trees behind, two on the near row and
// one on the middle one. They are as small as those trees are far, and as blue as those: a cold green, sunk into the night's air. It is
// night: they sit, look about, turn round and now and then fly over to another tree, none of them singing, the beat of their wings faint.
//
// LOOKS: a row's birds — how big (in the design's px), how much of the air's colour (cfg `ready.birdAir`) they take, how many, how loud their wings beat; at first no two on one tree.
//
const LOOKS = [
  { size: 0.594, pale: 0.7, birds: 2, loud: 0.6, isApart: true },
  { size: 0.468, pale: 0.84, birds: 1, loud: 0.4, isApart: true }
]

/**
 * Loads their picture.
 * @returns {Promise<void>}
 */
export function load() {
  return loadTreeBird()
}

/**
 * Sets the birds on the trees behind.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {Array<Array<Array<{x: number, y: number}>>>} cfg.perches - Where they may sit: by row, tree by tree (Scenery.laidPerches)
 * @param {number} cfg.scale - How big the scenery is drawn
 * @param {number} cfg.z - Their draw z
 * @param {number} cfg.w - The view's width
 * @param {(x: number, y: number, loud: number) => void} cfg.onFlap - One beats its wings there, so loud
 * @returns {Object} Birds inst
 */
export function create({ k, perches, scale, z, w, onFlap }) {
  const rows = LOOKS.map((look, i) => ({
    trees: perches[i],
    crowns: [],
    shift: stillShift,
    look: { ...look, size: look.size * scale, haze: CFG.visual.colors.ready.birdAir[i] }
  }))
  const inst = { flock: TreeBirds.create({ k, rows, greens: CFG.visual.colors.ready.birdGreens, isSharp: true, onFlap }), view: { x1: 0, x2: w }, layer: null }
  inst.layer = k.add([k.z(z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Lives them on.
 * @param {Object} inst - Birds inst
 * @param {number} dt - Frame delta
 * @param {boolean} isShown - Whether the scene shows still
 */
export function onUpdate(inst, dt, isShown) {
  inst.layer.hidden = !isShown
  isShown && TreeBirds.onUpdate(inst.flock, dt, [])
}
function onDraw({ flock, view }) {
  LOOKS.forEach((_, i) => TreeBirds.onDraw(flock, LOOKS.length - 1 - i, view))
}
function stillShift() {
  return 0
}
