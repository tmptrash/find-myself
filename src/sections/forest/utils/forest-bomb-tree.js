import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { cutPicture, forgetPicture, lazyPicture, pictureOf, wipePictureFringe } from './forest-picture.js'
import { bakeForestFootPlants } from './forest-foot-plants.js'
import * as PlantSway from './forest-plant-sway.js'
import { STONE_KIND, forestGroundStones } from './forest-stones.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as TreeJolt from './forest-tree-jolt.js'
import * as EarthMerge from './forest-earth-merge.js'
import * as TreeRoots from './forest-tree-roots.js'
import * as AntPlace from './forest-ant-place.js'
//
// The bomb trees of forest level 0, cut from assets/forest/bombs.png (its
// stray backdrop fringe wiped): two pale-trunked trees with red blossoms,
// each with its bomb flower and its roots, drawn by code
// (forest-tree-roots.js). A tree stands on the ground line
// (its roots under it) and bends and swings when the hero lands near it (forest-tree-jolt.js);
// its bomb sits in the fork of its trunk (components/spiky-tomato.js).
// Ferns, grass and sometimes a mossy stone stand over the seam between the
// trunk and its roots.
// Spots take the pictures in turn. The sheet loads once first asked for
// (lazyPicture); sprites are baked once per live k.
//
const URL = 'forest/compact/bombs.webp'
const SPRITE_PREFIX = 'forest0-bomb-tree-v1'
const ANTS = { stem: 4, branch: 1 }
const CROWN_BOTTOM = 527
const GRAIN_SEED = 7400
//
// Per picture (px): the tree above ground and the middle of its trunk's
// foot, which roots it has, where the bomb sits (fork of
// the trunk), the bomb flower, and its wood, for the ants: the trunk up to the bomb's
// fork, then its branches, each a line from its foot on with half its breadth at both ends; and where birds sit on them.
//
const TREES = [
  {
    crown: { x: 100, y: 36, w: 533, h: 491 },
    footX: 369.5,
    footHalfW: 43.5,
    roots: TreeRoots.TREE.BOMB_SLIM,
    seat: { x: 380, y: 95 },
    bomb: { x: 300, y: 868, w: 171, h: 182 },
    perches: [[500, 330], [290, 345], [219, 288], [476, 257]],
    wood: [
      { line: [[370, 520], [371, 430], [377, 350], [382, 270], [379, 190], [382, 110]], half: [36, 7] },
      { line: [[366, 405], [335, 368], [295, 348], [260, 328], [232, 292], [200, 268], [168, 250]], half: [15, 4] },
      { line: [[378, 268], [350, 238], [318, 218], [285, 205]], half: [11, 4] },
      { line: [[378, 190], [348, 160], [312, 128], [292, 90]], half: [9, 3] },
      { line: [[380, 390], [412, 354], [460, 336], [520, 324], [575, 302]], half: [14, 4] },
      { line: [[388, 312], [418, 282], [465, 262], [505, 235], [535, 205], [550, 170]], half: [12, 4] },
      { line: [[384, 186], [420, 150], [452, 122], [468, 88]], half: [8, 3] }
    ]
  },
  {
    crown: { x: 724, y: 9, w: 635, h: 518 },
    footX: 964.5,
    footHalfW: 66,
    roots: TreeRoots.TREE.BOMB_WIDE,
    seat: { x: 1020, y: 100 },
    bomb: { x: 933, y: 871, w: 170, h: 182 },
    perches: [[1096, 350], [1182, 334], [1078, 234], [1146, 203], [957, 270], [908, 166]],
    wood: [
      { line: [[964, 520], [978, 450], [1010, 395], [1036, 345], [1025, 290], [988, 240], [986, 180], [1008, 140], [1022, 92]], half: [50, 32, 24, 12, 5] },
      { line: [[1012, 284], [960, 278], [905, 266], [850, 252], [805, 234]], half: [11, 4] },
      { line: [[978, 196], [935, 181], [888, 163], [858, 132]], half: [9, 3] },
      { line: [[996, 160], [986, 115], [958, 72]], half: [7, 3] },
      { line: [[1040, 368], [1092, 353], [1150, 344], [1194, 316], [1240, 292], [1285, 262]], half: [14, 4] },
      { line: [[1030, 282], [1058, 246], [1108, 214], [1158, 178]], half: [11, 4] }
    ]
  }
]
//
// The stretch of the first one's trunk their roots' bark is taken from.
//
const BARK = { x: 312, y: 424, w: 112, h: 92 }
//
// World px per picture px for the trees and for the bombs; the trunk's
// foot overlaps the ground line by GROUND_TUCK px.
//
const TREE_SCALE = 0.38
const BOMB_SCALE = 0.22
const GROUND_TUCK = 2
//
// Landing jolt (utils/forest-tree-jolt.js): as far and as fast as told there with a trunk SHAKE_TRUNK_HALF_W picture px thick to
// either side; a thicker one less and faster, each by a share of its own
// (SHAKE_OWN). While it swings its picture is drawn as a mesh of MESH cells.
//
const SHAKE_TRUNK_HALF_W = 55
const SHAKE_OWN = { min: 0.85, range: 0.3 }
const MESH = { columns: 12, rows: 14 }
const VIEW_PAD = 20
//
// Greens over each trunk's foot (world px from the foot; footHalfW: half the
// trunk there on the picture): ferns on both flanks and over the trunk, a
// row of grass tufts across the seam, and at STONE_CHANCE a small mossy
// stone (STONE_W wide) on one flank.
//
const PLANTS_HALF_W = 64
const PLANTS_ABOVE = 46
const PLANTS_BELOW = 10
const PLANTS_SEED = 7460
const PLANTS_SEED_STEP = 101
const FERN_OUTER_GAP = 8
const FERN_OUTER_SIZE = 28
const FERN_INNER_SHARE = 0.45
const FERN_INNER_SIZE = 20
const TUFT_OVERHANG = 16
const TUFT_STEP = 7
const STONE_CHANCE = 0.5
const STONE_LEFT_SHARE = 0.5
const STONE_GAP = 18
const STONE_W = 24
const bakedByK = new WeakMap()
const plantsByK = new WeakMap()
let sheet = null
const picture = lazyPicture(URL, wipePictureFringe, true)

/**
 * Waits for the bomb tree sheet (once per page).
 * @returns {Promise<void>}
 */
export async function loadForestBombTrees() {
  sheet ??= await pictureOf(picture)
}

/**
 * Gives the sheet back (a level that never draws it is running);
 * loadForestBombTrees loads it again.
 */
export function releaseForestBombTrees() {
  forgetPicture(picture)
  sheet = null
}

/**
 * Creates the bomb trees on their spots (their sprites are baked once per
 * live k as soon as the sheet has loaded; nothing is drawn before).
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {Object} cfg.sway - The level's swaying plants (forest-plant-sway.js)
 * @param {Array<{x: number, groundY: number}>} cfg.spots - World points where the trunks meet the ground
 * @param {(x: number) => number} cfg.groundAt - World Y of where a plant stands, by X
 * @param {Array<{x1: number, y1: number, x2: number, y2: number}>} [cfg.shut] - World boxes no root comes into (the open cave)
 * @param {number|null} [cfg.z=null] - The draw z of the trees, for what crawls over the greens at their feet
 * @returns {Object} Bomb tree inst
 */
export function create(cfg) {
  const { k, spots, sway, groundAt, shut = [], z = null } = cfg
  const trees = spots.map((spot, i) => ({ x: spot.x, groundY: spot.groundY, look: TREES[i % TREES.length], lookIndex: i % TREES.length, sprites: null, roots: null, mesh: null, ...swingOf(spot, TREES[i % TREES.length]) }))
  const inst = { k, trees, sway, groundAt, shut, z }
  ensureSprites(inst)
  return inst
}

/**
 * What of them the forest's ants crawl over: each one's trunk and branches, rocking with it.
 * @param {Object} inst - Bomb tree inst
 * @param {number} z - The trees' draw z
 * @param {() => boolean} [isShown] - Whether they show now
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces(inst, z, isShown) {
  return inst.trees.flatMap(tree => {
    const at = { x: tree.x, y: tree.groundY + GROUND_TUCK }
    const turn = { bend: point => bendAt(tree, point) }
    const [stem, ...branches] = tree.look.wood.map(({ line, half }, i) => AntPlace.onLine({
      line: line.map(([x, y]) => ({ x: (x - tree.look.footX) * TREE_SCALE, y: (y - CROWN_BOTTOM) * TREE_SCALE })),
      half: half.map(px => px * TREE_SCALE),
      from: at,
      z,
      ants: i ? ANTS.branch : ANTS.stem,
      isAloft: i > 0,
      turn,
      isShown
    }))
    branches.forEach(branch => AntPlace.link(stem, branch))
    return [stem, ...branches]
  })
}

/**
 * Where birds sit on them, tree by tree.
 * @param {Object} inst - Bomb tree inst
 * @param {(index: number) => boolean} isFree - Whether birds may sit on a tree (its index) now
 * @returns {Array<Array<{x: number, y: number, isShown: Function, turn: Object}>>} A perch goes with its tree (`turn.bend`: moves a world point to where it is now)
 */
export function birdPerches(inst, isFree) {
  return inst.trees.map((tree, index) => {
    const isShown = () => isFree(index)
    const at = { x: tree.x, y: tree.groundY + GROUND_TUCK }
    const turn = { bend: point => bendAt(tree, point) }
    return tree.look.perches.map(([x, y]) => ({ x: at.x + (x - tree.look.footX) * TREE_SCALE, y: at.y + (y - CROWN_BOTTOM) * TREE_SCALE, isShown, turn }))
  })
}

/**
 * Every tree's roots as static layers for the merged earth sprite
 * (forest-earth-merge.js).
 * @param {Object} inst - Bomb tree inst
 * @returns {Array<{sprite: string, x: number, y: number}>}
 */
export function undergroundLayers(inst) {
  ensureSprites(inst)
  return inst.trees
    .filter(tree => tree.roots)
    .map(tree => ({ sprite: tree.roots.sprite, x: tree.roots.x, y: tree.roots.y }))
}

/**
 * Advances the landing jolts.
 * @param {Object} inst - Bomb tree inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, dt) {
  inst.trees.forEach(tree => TreeJolt.onUpdate(tree.jolt, dt))
}

/**
 * A blow at one tree's foot: it bends and swings.
 * @param {Object} inst - Bomb tree inst
 * @param {number} index - Tree index
 * @param {number} x - World X where it falls
 * @param {number} force - 0 … 1
 */
export function shake(inst, index, x, force) {
  const tree = inst.trees[index]
  tree && TreeJolt.start(tree.jolt, x - tree.x, force)
}

/**
 * Where a tree's bomb sits (the fork of its trunk), following the jolt.
 * @param {Object} inst - Bomb tree inst
 * @param {number} index - Tree index
 * @returns {{x: number, y: number}|null}
 */
export function getCrownTop(inst, index) {
  const tree = inst.trees[index]
  if (!tree) return null
  const dx = (tree.look.seat.x - tree.look.footX) * TREE_SCALE
  const dy = (tree.look.seat.y - (tree.look.crown.y + tree.look.crown.h)) * TREE_SCALE
  const top = { x: tree.x + dx, y: tree.groundY + GROUND_TUCK + dy }
  bendAt(tree, top)
  return top
}

/**
 * A tree's bomb flower sprite and world size (null before the bake).
 * @param {Object} inst - Bomb tree inst
 * @param {number} index - Tree index
 * @returns {{sprite: string, w: number, h: number}|null}
 */
export function getBombLook(inst, index) {
  ensureSprites(inst)
  return inst.trees[index]?.sprites?.bomb ?? null
}

/**
 * Draws every tree above the ground line, bent as it swings.
 * @param {Object} inst - Bomb tree inst
 * @param {number} [opacity=1] - Reveal fade
 * @param {{x1: number, x2: number}|null} [view=null] - Visible world X range for culling
 */
export function onDrawTrees(inst, opacity = 1, view = null) {
  ensureSprites(inst)
  const k = inst.k
  inst.trees.forEach(tree => {
    const s = tree.sprites?.crown
    if (!s || !inView(tree.x - s.w, tree.x + s.w, view)) return
    tree.jolt.isMoving ? drawBent(k, tree, opacity) : k.drawSprite({
      sprite: s.sprite,
      pos: k.vec2(tree.x, tree.groundY + GROUND_TUCK),
      anchor: k.vec2(s.anchorX, 1),
      opacity
    })
    tree.greens && PlantSway.drawRow(tree.greens, opacity)
  })
}

/**
 * Draws every tree's roots under the ground line.
 * @param {Object} inst - Bomb tree inst
 * @param {number} [opacity=1] - Reveal fade
 * @param {{x1: number, x2: number}|null} [view=null] - Visible world X range for culling
 */
export function onDrawRoots(inst, opacity = 1, view = null) {
  ensureSprites(inst)
  const k = inst.k
  inst.trees.forEach(tree => {
    const { roots } = tree
    if (!roots || EarthMerge.isMerged(inst, roots.sprite)) return
    inView(roots.x, roots.x + roots.w, view) && k.drawSprite({ sprite: roots.sprite, pos: k.vec2(roots.x, roots.y), opacity })
  })
}
//
// Hands the trees their sprites once the sheet is there.
//
function ensureSprites(inst) {
  if (inst.trees[0]?.sprites) return
  const baked = bakeSprites(inst.k)
  baked && inst.trees.forEach((tree, i) => {
    tree.sprites = baked[tree.lookIndex]
    tree.roots = TreeRoots.bake(inst.k, {
      id: `${tree.look.roots}-${Math.round(tree.x)}`,
      tree: tree.look.roots,
      bark: { img: sheet, rect: BARK },
      foot: { x: tree.x, y: tree.groundY },
      shut: inst.shut
    })
    tree.greens = PlantSway.addFootPlants(inst.sway, footPlants(inst.k, tree, i, inst.groundAt), tree.x, tree.groundY, inst.z)
  })
}
//
// The greens over one tree's foot, baked once per live k, spot index and place: they stand as the ground there does.
//
function footPlants(k, tree, index, groundAt) {
  let byPlace = plantsByK.get(k)
  byPlace || plantsByK.set(k, byPlace = new Map())
  const place = `${index}-${Math.round(tree.x)}`
  const cached = byPlace.get(place)
  if (cached) return cached
  const seed = PLANTS_SEED + index * PLANTS_SEED_STEP
  const rng = createSeededRandom(seed)
  const half = tree.look.footHalfW * TREE_SCALE
  const mossy = forestGroundStones().filter(s => s.kind === STONE_KIND.MOSSY)
  const side = rng() < STONE_LEFT_SHARE ? -1 : 1
  const stone = mossy.length && rng() < STONE_CHANCE ? mossy[Math.floor(rng() * mossy.length)] : null
  const plants = bakeForestFootPlants(k, {
    name: `${SPRITE_PREFIX}-plants-${place}`,
    halfW: PLANTS_HALF_W,
    above: PLANTS_ABOVE,
    below: PLANTS_BELOW,
    riseAt: x => tree.groundY - groundAt(tree.x + x),
    seed,
    ferns: [
      { x: -half - FERN_OUTER_GAP, size: FERN_OUTER_SIZE },
      { x: half + FERN_OUTER_GAP, size: FERN_OUTER_SIZE },
      { x: -half * FERN_INNER_SHARE, size: FERN_INNER_SIZE },
      { x: half * FERN_INNER_SHARE, size: FERN_INNER_SIZE }
    ],
    tufts: { from: -half - TUFT_OVERHANG, to: half + TUFT_OVERHANG, step: TUFT_STEP },
    stones: stone ? [{
      x: side * (half + STONE_GAP),
      canvas: stone.canvas,
      w: STONE_W,
      h: STONE_W * stone.canvas.height / stone.canvas.width
    }] : []
  })
  byPlace.set(place, plants)
  return plants
}
//
// Every picture's tree and bomb as sprites, graded and grained like
// the forest's baked material; once per live k (null until the sheet has
// loaded).
//
function bakeSprites(k) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  if (!sheet) return null
  const out = TREES.map((look, i) => {
    const crown = bakePart(k, look.crown, TREE_SCALE, `${i}-crown`)
    const bomb = bakePart(k, look.bomb, BOMB_SCALE, `${i}-bomb`)
    return {
      crown: { ...crown, anchorX: ((look.footX - look.crown.x) / look.crown.w) * 2 - 1 },
      bomb
    }
  })
  bakedByK.set(k, out)
  return out
}
//
// One part of the sheet as a graded, grained sprite at a scale.
//
function bakePart(k, rect, scale, id) {
  const canvas = cutPicture(sheet, rect, scale)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, GRAIN_SEED + rect.x)
  const sprite = `${SPRITE_PREFIX}-${id}`
  k.loadSprite(sprite, canvas)
  return { sprite, w: canvas.width, h: canvas.height }
}
//
// Moves a world point of a tree that stands still to where it is now, and tells how far it is turned there (rad).
//
function bendAt({ x, groundY, jolt, size }, point) {
  point.x -= x
  point.y -= groundY + GROUND_TUCK
  const turn = TreeJolt.bend(jolt, size, point)
  point.x += x
  point.y += groundY + GROUND_TUCK
  return turn
}
//
// A swinging tree: its picture laid on a mesh, every point of it where the tree has it now.
//
function drawBent(k, tree, opacity) {
  const frame = k.getSprite(tree.sprites.crown.sprite)?.data?.frames[0]
  if (!frame) return
  const { pts, uv, indices, rest } = tree.mesh ??= layMesh(k, tree, frame.q)
  rest.forEach(({ x, y }, i) => {
    pts[i].x = x
    pts[i].y = y
    bendAt(tree, pts[i])
  })
  k.drawPolygon({ pts, uv, indices, tex: frame.tex, opacity })
}
function layMesh(k, { x, groundY, sprites }, q) {
  const { w, h, anchorX } = sprites.crown
  const { columns, rows } = MESH
  const left = x - w * (anchorX + 1) / 2
  const top = groundY + GROUND_TUCK - h
  const mesh = { pts: [], uv: [], indices: [], rest: [] }
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      const n = mesh.pts.length
      mesh.rest.push({ x: left + w * j / columns, y: top + h * i / rows })
      mesh.pts.push(k.vec2(0, 0))
      mesh.uv.push(k.vec2(q.x + q.w * j / columns, q.y + q.h * i / rows))
      i < rows && j < columns && mesh.indices.push(n, n + 1, n + columns + 1, n + 1, n + columns + 2, n + columns + 1)
    }
  }
  return mesh
}
//
// How a tree swings: by its trunk's thickness and a share of its own.
//
function swingOf({ x }, { footHalfW, footX, crown }) {
  const quick = footHalfW / SHAKE_TRUNK_HALF_W * (SHAKE_OWN.min + createSeededRandom(Math.round(x))() * SHAKE_OWN.range)
  const wide = Math.max(footX - crown.x, crown.x + crown.w - footX) * TREE_SCALE
  return { jolt: TreeJolt.create(quick), size: { high: crown.h * TREE_SCALE, wide } }
}
//
// True when a world X span is (near) the visible range.
//
function inView(x1, x2, view) {
  return !view || !(x2 < view.x1 - VIEW_PAD || x1 > view.x2 + VIEW_PAD)
}
