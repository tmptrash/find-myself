import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { cutPicture, forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
import { isWorldSpanInView } from './forest-static-bake.js'
import { bakeForestFootPlants, paintForestFootPlants } from './forest-foot-plants.js'
import * as PlantSway from './forest-plant-sway.js'
import { STONE_KIND, forestGroundStones } from './forest-stones.js'
import * as EarthMerge from './forest-earth-merge.js'
import * as TreeRoots from './forest-tree-roots.js'
import * as AntPlace from './forest-ant-place.js'
//
// The right big tree (shore accent left of the chain-buoy eyes), cut from
// assets/forest/right_tree.png: the tree above ground stands on the ground line, its
// roots, drawn by code (forest-tree-roots.js), go under it, and its long branch to the right is the one the hero lands on after the
// leftmost stalk-eye. The picture is scaled so that branch's top sits where
// the layout wants the landing; the level builds the branch platform from
// treeData.horizBranch. The broken branch on the picture is the one that
// falls from it (forest-horiz-fall-twig.js). Stones, mushrooms, ferns and
// grass hide the seam where the trunk meets its roots. The picture loads
// once first asked for (lazyPicture); sprites are baked once per live k.
//
const URL = 'forest/compact/right_tree.webp'
const SPRITE_PREFIX = 'forest0-right-tree-v6'
const GRAIN_SEED = 7700
const SHORE_TREE_LEFT_OF_EYE = 175
const SHORE_TREE_BRANCH_ABOVE_EYE = 96
const SHORE_TREE_STALK_EYE_RADIUS = 11
const SHORE_TREE_FIRST_EYE_ROLE = 'chainTrampFirst'
//
// Parts of the picture (px): the tree above ground (FOOT_Y: its trunk's
// bottom row, FOOT_X: the trunk's middle there, FOOT_HALF_W: half its width
// there).
//
const CROWN = { x: 162, y: 9, w: 624, h: 1001 }
const FOOT_X = 393
const FOOT_Y = 1004
const FOOT_HALF_W = 65
//
// The stretch of its trunk its roots' (and the stump's) bark is taken from.
//
const BARK = { x: 312, y: 862, w: 160, h: 132 }
//
// The landing branch on the picture: its flat top from the trunk to the
// leafy tip; its middle line lies BRANCH_HALF_W world px under that top.
//
const BRANCH = { x1: 440, x2: 605, y: 254 }
const BRANCH_HALF_W = 4
//
// Its trunk between two clumps of leaves, for the ants: [y, x1, x2] on the picture, top to
// bottom.
//
const TRUNK_ROWS = [[838, 338, 441], [880, 335, 447], [920, 332, 452], [960, 328, 456], [996, 326, 460]]
const BARK_SHARES = [0.15, 0.4, 0.63, 0.86]
const ANTS = 2
//
// Where birds sit on it (px): its long branch and that one's fork, the broken stub on the other side of the
// trunk, the tops of its clumps of leaves.
//
const PERCHES = [[478, 256], [549, 243], [342, 468], [588, 163], [236, 76], [452, 527]]
//
// The broken branch on the picture: its rect, the point on its stick's
// middle line under the cut stump and the stick's end at the leaves (the
// stick's axis runs between the two; the stump rises above the first).
//
const FALL_TWIG = { x: 885, y: 311, w: 209, h: 127 }
const FALL_TWIG_CUT = { x: 905, y: 345 }
const FALL_TWIG_AXIS_END = { x: 1027, y: 399 }
//
// The trunk's foot overlaps the ground line by this much.
//
const GROUND_TUCK = 2
const CULL_PAD = 40
//
// The trunk's foot a stump is cut from (forest-stump.js), up from FOOT_Y:
// STUMP is the part taken, its top row the cut, where the trunk spans
// STUMP_CUT and at its bottom STUMP_FOOT.
//
const STUMP = { x: 318, y: 838, w: 150, h: 168 }
const STUMP_CUT = { x1: 338, x2: 441 }
const STUMP_FOOT = { x1: 326, x2: 460 }
//
// Greens over the trunk's foot (world px from the foot): ferns on both
// flanks and over the trunk, a mossy stone on either side, mushrooms and a
// row of grass tufts across the seam.
//
const PLANTS_HALF_W = 92
const PLANTS_ABOVE = 56
const PLANTS_BELOW = 10
const PLANTS_SEED = 7760
const PLANT_FERN_OUTER_GAP = 10
const PLANT_FERN_OUTER_SIZE = 34
const PLANT_FERN_INNER_SHARE = 0.4
const PLANT_FERN_INNER_SIZE = 24
const PLANT_STONE_GAP = 26
const PLANT_STONE_W = [30, 24]
const PLANT_STONE_PICK_STEP = 3
const PLANT_MUSH_GAP = 46
const PLANT_SPOTTED_SHARE = 0.75
const PLANT_TUFT_OVERHANG = 20
const PLANT_TUFT_STEP = 7
//
// Low grass and small stones right along the trunk's bottom.
//
const SEAM = {
  from: -40, to: 40, step: 6, size: 9, range: 12,
  stones: [
    { x: -33, w: 20, pick: 3, isMossy: true }, { x: -17, w: 12, pick: 4, isMossy: false }, { x: -2, w: 17, pick: 1, isMossy: true },
    { x: 14, w: 13, pick: 2, isMossy: false }, { x: 31, w: 22, pick: 5, isMossy: true }
  ]
}
const picture = lazyPicture(URL)
const bakedByK = new WeakMap()
let sheet = null

/**
 * Where its trunk stands.
 * @param {number} eyeX - World X of the first stalk-eye right of it
 * @returns {number} World X
 */
export function trunkX(eyeX) {
  return eyeX - SHORE_TREE_LEFT_OF_EYE
}

/**
 * Places the shore tree left of the first stalk-eye so its horizontal branch
 * sits above that eye — the landing after the eye-to-eye bounce.
 * @param {Array<Object>} buoySpots - Chain-buoy spot list
 * @param {function(number): number} groundAt - Y of the hills' line at a world X
 * @returns {{ x: number, groundY: number, branchAttachY: number }|null}
 */
export function buildForestShoreTreeLayout(buoySpots, groundAt) {
  const leftEye = buoySpots?.find(s => s.chainTrampRole === SHORE_TREE_FIRST_EYE_ROLE) ??
    buoySpots?.filter(s => !s.prizeEye).reduce((best, s) => (!best || s.x < best.x ? s : best), null)
  if (!leftEye) return null
  const eyeTopY = leftEye.groundY - leftEye.segmentCount * leftEye.segmentLen - SHORE_TREE_STALK_EYE_RADIUS
  const x = trunkX(leftEye.x)
  return {
    x,
    groundY: groundAt(x),
    branchAttachY: eyeTopY - SHORE_TREE_BRANCH_ABOVE_EYE
  }
}

/**
 * Waits for the tree picture (once per page).
 * @returns {Promise<void>}
 */
export async function loadForestShoreTree() {
  sheet ??= await pictureOf(picture)
}

/**
 * Gives the tree picture back (a level that never draws it is running);
 * loadForestShoreTree loads it again.
 */
export function releaseForestShoreTree() {
  forgetPicture(picture)
  sheet = null
}

/**
 * Half the width of the shore tree's trunk at its foot, in world px.
 * @param {Object} inst - Shore tree inst
 * @returns {number}
 */
export function trunkHalfWidth(inst) {
  return FOOT_HALF_W * inst.scale
}

/**
 * Creates the shore tree: its scale (branch top on the landing line), its
 * landing branch for the level and its sprites (baked once per live k;
 * nothing is drawn until loadForestShoreTree() has resolved).
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {Object} cfg.sway - The level's swaying plants (forest-plant-sway.js)
 * @param {Object} cfg.layout - Result of buildForestShoreTreeLayout()
 * @param {number|null} [cfg.z=null] - Its draw z, for what crawls over the greens at its foot
 * @returns {Object} Shore-tree inst (treeData.horizBranch: the landing branch)
 */
export function create(cfg) {
  const { k, layout, sway, z = null } = cfg
  const branchTopY = layout.branchAttachY - BRANCH_HALF_W
  const scale = (layout.groundY - branchTopY) / (FOOT_Y - BRANCH.y)
  const x1 = Math.round(layout.x + (BRANCH.x1 - FOOT_X) * scale)
  const x2 = Math.round(layout.x + (BRANCH.x2 - FOOT_X) * scale)
  const y = Math.round(branchTopY)
  const horizBranch = { x1, x2, y: layout.branchAttachY, physY: y, w: BRANCH_HALF_W * 2, platSegs: [{ x1, x2, y }] }
  const inst = { k, x: layout.x, groundY: layout.groundY, scale, treeData: { horizBranch }, greens: null }
  const baked = bakeSprites(inst)
  baked && (inst.greens = PlantSway.addFootPlants(sway, baked.plants, inst.x, inst.groundY, z))
  return inst
}

/**
 * What of it the forest's ants crawl over: its trunk up to the leaves.
 * @param {{x: number, y: number}} foot - World point where the trunk meets the ground
 * @param {number} scale - World px per picture px
 * @param {number} z - The tree's draw z
 * @param {() => boolean} [isShown] - Whether it shows now
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces(foot, scale, z, isShown) {
  return AntPlace.onBark({ rows: TRUNK_ROWS, shares: BARK_SHARES, at: { x: FOOT_X, y: FOOT_Y }, foot, scale, z, ants: ANTS, isShown })
}

/**
 * Where birds sit on it.
 * @param {Object} inst - Shore tree inst
 * @param {() => boolean} [isShown] - Whether it shows now
 * @returns {Array<{x: number, y: number, isShown: Function}>}
 */
export function birdPerches({ x, groundY, scale }, isShown) {
  return PERCHES.map(([px, py]) => ({ x: x + (px - FOOT_X) * scale, y: groundY + GROUND_TUCK - (FOOT_Y - py) * scale, isShown }))
}

/**
 * The foot of the tree's trunk on its own canvas, cut off level a given
 * height over the ground line (waits for loadForestShoreTree()).
 * @param {number} height - World px from the ground line up to the cut
 * @returns {{canvas: HTMLCanvasElement, footX: number, cutX1: number, cutX2: number, sunk: number}|null}
 *   The canvas (its top row the cut), the trunk's middle and the cut's ends on it (px), and
 *   how far its foot's row stands under the ground line
 */
export function cutTrunkFoot(height) {
  if (!sheet) return null
  const scale = (height + GROUND_TUCK) / (FOOT_Y - STUMP.y)
  return {
    canvas: cutPicture(sheet, STUMP, scale),
    footX: (FOOT_X - STUMP.x) * scale,
    cutX1: (STUMP_CUT.x1 - STUMP.x) * scale,
    cutX2: (STUMP_CUT.x2 - STUMP.x) * scale,
    sunk: GROUND_TUCK
  }
}

/**
 * How far that cut reaches left and right of the trunk's middle.
 * @param {number} height - World px from the ground line up to the cut
 * @returns {{x1: number, x2: number}|null} Null before the picture is loaded
 */
export function cutEnds(height) {
  return sheet && endsFrom(STUMP_CUT, height)
}

/**
 * How far the trunk reaches left and right of its middle at the ground, cut at that height.
 * @param {number} height - World px from the ground line up to the cut
 * @returns {{x1: number, x2: number}|null} Null before the picture is loaded
 */
export function footEnds(height) {
  return sheet && endsFrom(STUMP_FOOT, height)
}

/**
 * The tree's roots as a static layer for the merged earth sprite
 * (forest-earth-merge.js).
 * @param {Object} inst - Shore-tree inst
 * @returns {Array<{sprite: string, x: number, y: number}>}
 */
export function undergroundLayers(inst) {
  const roots = bakeSprites(inst)?.roots
  return roots ? [{ sprite: roots.sprite, x: roots.x, y: roots.y }] : []
}

/**
 * The broken branch's sprite for forest-horiz-fall-twig.js: its stick's
 * middle line runs along +X from under the cut stump, which is its anchor
 * (Kaplay anchor units), at the length the twig module expects.
 * @param {Object} inst - Shore-tree inst
 * @param {number} stickLen - World length of the stick from its cut end
 * @returns {{sprite: string, anchorX: number, anchorY: number}|null}
 */
export function fallTwigLook(inst, stickLen) {
  return bakeFallTwig(inst.k, stickLen)
}

/**
 * Its trunk's bark, for roots (TreeRoots.bake). Needs loadForestShoreTree() resolved.
 * @returns {{img: CanvasImageSource, rect: Object}} The picture and the stretch of the trunk on it
 */
export function trunkBark() {
  return { img: sheet, rect: BARK }
}

/**
 * Paints the tree (roots, then the tree above over them) into a canvas, its
 * trunk's foot at a point, at a scale (world px per picture px; the menu
 * backdrop). Paints nothing until loadForestShoreTree() has resolved.
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {{x: number, y: number}} foot - Where the trunk meets the ground
 * @param {number} scale - Canvas px per picture px
 * @param {number} rootScale - Size of its roots and its greens over the level's
 * @param {CanvasRenderingContext2D} low - Where the greens at its foot go, at the level's size with 0 on its ground
 * @returns {{low: Array<Object>, rooted: Array<Object>}} Those greens, for their sway and their roots (paintForestFootPlants)
 */
export function drawShoreTreeToCanvas(ctx, foot, scale, rootScale, low) {
  if (!sheet) return { low: [], rooted: [] }
  const crown = cutPicture(sheet, CROWN, scale)
  TreeRoots.paint(ctx, TreeRoots.TREE.SHORE, trunkBark(), foot, rootScale)
  ctx.drawImage(crown, foot.x - (FOOT_X - CROWN.x) * scale, foot.y + GROUND_TUCK - (FOOT_Y - CROWN.y) * scale)
  crown.width = 0
  crown.height = 0
  return paintForestFootPlants(ctx, foot, rootScale, low, footPlants(FOOT_HALF_W * scale / rootScale))
}

/**
 * The landing branch's flat top where drawShoreTreeToCanvas() paints it.
 * @param {{x: number, y: number}} foot - Where the trunk meets the ground
 * @param {number} scale - Canvas px per picture px
 * @returns {{x1: number, x2: number, y: number}} x1 at the trunk, x2 at the leafy tip
 */
export function shoreTreeBranchOnCanvas(foot, scale) {
  return {
    x1: Math.round(foot.x + (BRANCH.x1 - FOOT_X) * scale),
    x2: Math.round(foot.x + (BRANCH.x2 - FOOT_X) * scale),
    y: Math.round(foot.y + GROUND_TUCK - (FOOT_Y - BRANCH.y) * scale)
  }
}

/**
 * Draws the shore tree: its roots under the ground line, the tree above and
 * the greens over the seam between them.
 * @param {Object} inst - Shore-tree inst
 * @param {number} [opacity=1] - Reveal fade
 * @param {{x1: number, x2: number}|null} [view=null] - Camera cull span
 */
export function onDraw(inst, opacity = 1, view = null) {
  const baked = bakeSprites(inst)
  if (!baked) return
  const k = inst.k
  const { crown, roots } = baked
  isWorldSpanInView(roots.x - CULL_PAD, roots.x + roots.w + CULL_PAD, view) && !EarthMerge.isMerged(inst, roots.sprite) &&
    k.drawSprite({ sprite: roots.sprite, pos: k.vec2(roots.x, roots.y), opacity })
  if (!isWorldSpanInView(crown.x - CULL_PAD, crown.x + crown.w + CULL_PAD, view)) return
  k.drawSprite({ sprite: crown.sprite, pos: k.vec2(crown.x, crown.y), opacity })
  inst.greens && PlantSway.drawRow(inst.greens, opacity)
}
//
// A row of the trunk's foot, cut at a height, from its middle (world px).
//
function endsFrom({ x1, x2 }, height) {
  const scale = (height + GROUND_TUCK) / (FOOT_Y - STUMP.y)
  return { x1: (x1 - FOOT_X) * scale, x2: (x2 - FOOT_X) * scale }
}
//
// The tree's and the roots' sprites with their world top-left and the greens
// over the trunk's foot, graded and grained like the forest's baked
// material; once per live k (null until the picture has loaded).
//
function bakeSprites(inst) {
  const cached = bakedByK.get(inst.k)
  if (cached) return cached
  if (!sheet) return null
  const s = inst.scale
  const crown = bakePart(inst.k, CROWN, s, 'crown')
  const out = {
    crown: { ...crown, x: Math.round(inst.x - (FOOT_X - CROWN.x) * s), y: Math.round(inst.groundY + GROUND_TUCK - (FOOT_Y - CROWN.y) * s) },
    roots: TreeRoots.bake(inst.k, { id: TreeRoots.TREE.SHORE, tree: TreeRoots.TREE.SHORE, bark: trunkBark(), foot: { x: inst.x, y: inst.groundY } }),
    plants: bakeForestFootPlants(inst.k, { name: `${SPRITE_PREFIX}-plants`, ...footPlants(FOOT_HALF_W * s) })
  }
  bakedByK.set(inst.k, out)
  return out
}
//
// Ferns, mossy stones, mushrooms and grass over the trunk's foot (half: half
// the trunk's width there).
//
function footPlants(half) {
  const mossy = forestGroundStones().filter(stone => stone.kind === STONE_KIND.MOSSY)
  const stones = mossy.length ? PLANT_STONE_W.map((w, i) => {
    const stone = mossy[(i * PLANT_STONE_PICK_STEP) % mossy.length]
    const side = i === 0 ? -1 : 1
    return { x: side * (half + PLANT_STONE_GAP), canvas: stone.canvas, w, h: w * stone.canvas.height / stone.canvas.width }
  }) : []
  return {
    halfW: PLANTS_HALF_W,
    above: PLANTS_ABOVE,
    below: PLANTS_BELOW,
    seed: PLANTS_SEED,
    ferns: [
      { x: -half - PLANT_FERN_OUTER_GAP, size: PLANT_FERN_OUTER_SIZE },
      { x: half + PLANT_FERN_OUTER_GAP, size: PLANT_FERN_OUTER_SIZE },
      { x: -half * PLANT_FERN_INNER_SHARE, size: PLANT_FERN_INNER_SIZE },
      { x: half * PLANT_FERN_INNER_SHARE, size: PLANT_FERN_INNER_SIZE }
    ],
    stones,
    mushrooms: [-half - PLANT_MUSH_GAP],
    spotted: [half * PLANT_SPOTTED_SHARE],
    tufts: { from: -half - PLANT_TUFT_OVERHANG, to: half + PLANT_TUFT_OVERHANG, step: PLANT_TUFT_STEP },
    seam: SEAM
  }
}
//
// The broken branch turned so its stick runs along +X from the cut end,
// scaled so the stick is stickLen long, graded and grained; once per live k.
//
function bakeFallTwig(k, stickLen) {
  const baked = bakedByK.get(k)
  if (baked?.twig) return baked.twig
  if (!sheet) return null
  const ax = FALL_TWIG_AXIS_END.x - FALL_TWIG_CUT.x
  const ay = FALL_TWIG_AXIS_END.y - FALL_TWIG_CUT.y
  const s = stickLen / Math.hypot(ax, ay)
  const turn = -Math.atan2(ay, ax)
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => {
    const px = (FALL_TWIG.x + u * FALL_TWIG.w - FALL_TWIG_CUT.x) * s
    const py = (FALL_TWIG.y + v * FALL_TWIG.h - FALL_TWIG_CUT.y) * s
    return { x: px * Math.cos(turn) - py * Math.sin(turn), y: px * Math.sin(turn) + py * Math.cos(turn) }
  })
  const minX = Math.floor(Math.min(...corners.map(c => c.x)))
  const minY = Math.floor(Math.min(...corners.map(c => c.y)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(Math.max(...corners.map(c => c.x))) - minX
  canvas.height = Math.ceil(Math.max(...corners.map(c => c.y))) - minY
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(-minX, -minY)
  ctx.rotate(turn)
  ctx.scale(s, s)
  ctx.drawImage(sheet, FALL_TWIG.x, FALL_TWIG.y, FALL_TWIG.w, FALL_TWIG.h,
    FALL_TWIG.x - FALL_TWIG_CUT.x, FALL_TWIG.y - FALL_TWIG_CUT.y, FALL_TWIG.w, FALL_TWIG.h)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, GRAIN_SEED + FALL_TWIG.x)
  const sprite = `${SPRITE_PREFIX}-fall-twig`
  k.loadSprite(sprite, canvas)
  const twig = { sprite, anchorX: -minX / canvas.width * 2 - 1, anchorY: -minY / canvas.height * 2 - 1 }
  baked && (baked.twig = twig)
  return twig
}
//
// One part of the picture as a graded, grained sprite at a scale (minus an
// optional wiped rect of the picture).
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
