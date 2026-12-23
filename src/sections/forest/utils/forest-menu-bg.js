import { FOREST_PAL, forestRgb, forestFlatSkyRgb } from './forest-palette.js'
import * as Soil from './forest-soil.js'
import { forestFloorPainterColors, loadForestFloorHill, paintForestFloorHill, releaseForestFloorHill } from '../components/forest-floor.js'
import { getCrackZone } from './forest-level-atmosphere.js'
import * as ForestCave from '../components/forest-cave.js'
import { CFG } from '../../../cfg.js'
import { forestContactShadowRgb, paintForestContactShadow } from './forest-atmosphere.js'
import { applyForestFilmGrainToCanvas, applyParallaxPostFxToContext, FOREST_LAYER_GRADE } from './forest-parallax-grain.js'
import { forestDepthBlurRadiusPx } from './forest-focus-depth.js'
import * as TrampMushroom from './forest-tramp-mushroom.js'
import * as Lake from '../../../components/lake.js'
import { renderBushStrip } from './forest-bush-strip.js'
import { TREE_SHEET, loadForestPictureTrees, drawForestPictureTrees, releaseForestPictureTrees } from './forest-picture-trees.js'
import { BUSH_SHEET, loadForestPictureBushes, drawForestPictureBushes, releaseForestPictureBushes } from './forest-picture-bushes.js'
import { loadForestStones, forestGroundStones, forestBareStones, forestGroundStoneScale, bakeForestGroundStone } from './forest-stones.js'
import { loadForestLeftTreePicture, drawLeftTreeToCanvas, leftTreeBranch, releaseForestLeftTreePicture } from './forest-left-tree.js'
import { loadForestShoreTree, drawShoreTreeToCanvas, shoreTreeBranchOnCanvas, releaseForestShoreTree } from './forest-shore-tree.js'
import { drawGroundRimToCanvas } from '../../../utils/draw-ground-rim.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as FarRoots from './forest-far-roots.js'
import * as PlantRoots from './forest-plant-roots.js'
import { drawForestPlant, loadForestPlants } from './forest-plants.js'
import { drawForestMushroom, loadForestMushrooms } from './forest-mushrooms.js'
import * as TunnelPicture from './forest-bug-tunnel-picture.js'
import * as Stump from './forest-stump.js'
import * as AppleBugPicture from './forest-apple-bug-picture.js'
import * as WaterFlowerPicture from './forest-water-flower-picture.js'
import * as PropellerBudPicture from './forest-propeller-bud-picture.js'
import { releaseForestClouds } from './forest-clouds.js'
import { releaseForestBombTrees } from './forest-bomb-tree.js'
//
// Menu backdrop for the forest level, composed from the level's own pieces
// like one still of the level: the bright day sky and three hazy parallax
// rows of the level's picture trees and bushes behind, the level's left big
// apple tree (its picture) as the one vertical anchor on the right with its
// roots in the layered soil, the level's lake to its left (its stone pile on
// the tree-side bank is baked by the menu from forest-stones.js), mossy
// stones, ferns and mushrooms on the ground and the picture stones buried in
// the soil, and at the right end the level's hill with the open cave under
// it. The left third stays calm for the menu column. Layout values are
// design px at REF_HEIGHT and scale with the screen height. The lake water,
// grass, bomb trees, stalk eyes, clouds, the crawler, the apple tree's
// apples, the water flower, the apple bug with its burrow and cave and the
// midges over the lake are live (see forestMenuLayout). The pictures must be loaded first
// (loadForestMenuBackdropArt).
//
const LAYOUT_SEED = 61027
const REF_HEIGHT = 1080
//
// The backdrop is the level's opening view: everything stands where it
// stands in the level (world X, as laid out by forest level0), mapped to the
// screen at the layout scale with world X MENU_WORLD_X0 on the screen's left
// edge; the ground line sits where the level's camera shows it. The scene
// is squeezed at the screen's height, but the apple bug's burrow keeps the
// level's size and its place right of the apple tree, so everything east of
// the lake moves right until the tree stands TREE_LAKE_GAP px clear of it.
//
const GROUND_Y_FRAC = 0.755
const MENU_WORLD_X0 = 430
//
// Held upright the screen shows far less of the world across, nearly all of
// it lake: the left edge moves east (never west of MENU_WORLD_X0) so the lake
// fills only UPRIGHT_LAKE_SHARE of the width and more of the land east of it
// shows.
//
const UPRIGHT_LAKE_SHARE = 0.3
const LEVEL_LAKE_X1 = 100
const LEVEL_LAKE_X2_CORE = 794
const LEVEL_LEFT_TREE_X = 960
//
// The apple bug's burrow stands this far right of the apple tree's trunk,
// as in the level.
//
const LEVEL_BUG_HOLE_X = LEVEL_LEFT_TREE_X + 94
const TREE_LAKE_GAP = 24
const LEFT_TREE_HALF_W = 60
const LEVEL_BRANCH_TRAMP_X = 1135
const LEVEL_RIGHT_TRAMP_X = 2300
const LEVEL_TRAMPS = [
  { x: LEVEL_BRANCH_TRAMP_X, mushroom: TrampMushroom.TRAMP_MUSHROOM.BRANCH },
  { x: LEVEL_RIGHT_TRAMP_X, mushroom: TrampMushroom.TRAMP_MUSHROOM.RIGHT }
]
//
// The stump right of the branch trampoline, as the level stands it
// (forest-stump.js): no stone, fern, mushroom or tuft of the ground within
// LEVEL_STUMP_CLEAR_HALF of it.
//
const LEVEL_STUMP_PAST_TRAMP = 115
const LEVEL_STUMP_X = LEVEL_BRANCH_TRAMP_X + LEVEL_STUMP_PAST_TRAMP
const LEVEL_STUMP_CLEAR_HALF = 58
//
// The big trees are their pictures at the level's size: the left (apple)
// tree at its own level scale, the right tree at the scale the level fits
// it to.
//
const LEVEL_RIGHT_TREE_X = 1737
const LEVEL_RIGHT_TREE_SCALE = 0.531
//
// The left bomb tree stands right by the right trampoline, on its left (as
// close as the level lets its trunk to the cap).
//
const LEVEL_BOMB_TREE_TRAMP_CLEAR = 100
const LEVEL_BOMB_TREE_XS = [LEVEL_RIGHT_TRAMP_X - LEVEL_BOMB_TREE_TRAMP_CLEAR, 2560]
const LEVEL_CRAWLER_MAX_X = 2614
//
// The level's right end: its mossy hill climbs to the world's right edge and
// the open cave lies under it. The cave keeps the level's size, like the
// burrow, so its rocks and void are the level's own; it is placed by its
// left edge. LEVEL_FLOOR_Y is the level's ground line (its layout is built
// in those world coordinates).
//
const LEVEL_WORLD_W = CFG.visual.forest.worldWidth
const LEVEL_FLOOR_Y = 795
//
// The trampoline mushroom on the cave's floor, at the level's size.
//
const CAVE_MUSHROOM_W = 53
//
// Sky: the level's even sky colour, toned by the far row's grade like the
// level's sky. It runs a little below the ground line so the soil band
// always covers its lower edge.
//
const SKY_GROUND_OVERLAP = 8
//
// Parallax rows behind the scene — as many as the level has (far, mid,
// near): full-width rows of the level's picture trees (tree sheet, count,
// scale as in the level) with bushes at their feet (the nearer rows' picture
// hedges, the far row's leafy bush strip), finished exactly like the
// level's rows: the depth blur of their tier and their grade (contrast /
// saturation pulled toward the hued haze). Trees are spread evenly over the
// row width (jittered).
//
const PARALLAX_ROWS = [
  {
    seed: 51307,
    sheet: TREE_SHEET.FAR,
    count: 20,
    treeScale: 0.62,
    grade: 'far',
    depth: 'background',
    sink: 0,
    tier: 'background',
    bushScale: 1.55,
    cornerKey: 'parallaxTreeCornerTL'
  },
  {
    seed: 51419,
    sheet: TREE_SHEET.MID,
    count: 9,
    treeScale: 0.8,
    grade: 'mid',
    depth: 'midground',
    sink: 4,
    bushSheet: BUSH_SHEET.MID,
    bushScale: 0.56
  },
  {
    seed: 51533,
    sheet: TREE_SHEET.MID,
    count: 7,
    treeScale: 0.96,
    grade: 'near',
    depth: 'nearground',
    sink: 6,
    bushSheet: BUSH_SHEET.NEAR,
    bushScale: 0.36
  }
]
const PARALLAX_TREE_JITTER = 0.4
//
// The far row's bushes are one strip: for their roots, bushes about so high
// and so far apart (px of the level).
//
const STRIP_BUSH = { size: 70, gap: 60 }
const PARALLAX_GRAIN_SEED = 7907
//
// Parallax rows are painted only down to just below the ground line (the
// soil band covers everything lower).
//
const PARALLAX_BOTTOM_PAD = 24
const RGBA_STRIDE = 4
//
// The level's lake: its water line sits LAKE_SURFACE_DROP px under the
// ground line, as in the level; the shallows run on past the core right end.
//
const LAKE_SURFACE_DROP = 2
//
// The apple tree's roots pass under the lake this far below the ground line.
//
const LAKE_ROOTS_UNDER = 104
//
// Ground stones as the level scatters them along the centipede's strip
// (from the lake's bank to the cave): the level's ground stones (mossy,
// with plants, bits of wall) one per GROUND_STONE_STEP world px, every
// GROUND_STONE_SMALL_EVERY-th one smaller, and the small bare pebbles one per
// PEBBLE_STEP world px, PEBBLE_H_MIN..+RANGE px tall — each baked like the
// level's, at a random spot in its step, sunk into the soil, and clear of
// the burrow, the trunks and the trampolines (STONE_CLEAR, world X and half
// widths).
//
const GROUND_STONE_STEP = 70
const GROUND_STONE_SMALL_EVERY = 4
const GROUND_STONE_SMALL_SIZE = 0.6
const GROUND_STONE_SINK = 2
const GROUND_STONE_SINK_RANGE = 3
const PEBBLE_STEP = 53
const PEBBLE_H_MIN = 6
const PEBBLE_H_RANGE = 6
const PEBBLE_SINK = 1
const PEBBLE_SINK_RANGE = 2
const STONE_STRIP_LAKE_PAD = 60
const STONE_STRIP_CAVE_PAD = 40
const STONE_SEED = 61029
const STONE_GRAIN_SEED = 7760
const STONE_CLEAR = [
  { x: LEVEL_BUG_HOLE_X, half: 40 },
  { x: LEVEL_LEFT_TREE_X, half: 60 },
  { x: LEVEL_RIGHT_TREE_X, half: 40 },
  { x: LEVEL_BRANCH_TRAMP_X, half: 35 },
  { x: LEVEL_RIGHT_TRAMP_X, half: 35 },
  { x: LEVEL_STUMP_X, half: LEVEL_STUMP_CLEAR_HALF }
]
//
// Ground plants (level world X): fern patches over both big trees' feet
// (hiding the seams of their trunks and roots) and along the ground, straw
// tufts thickening toward the screen edges, mushroom groups by the trees.
//
const FERN_SPOTS = [905, 935, 990, 1020, 1230, 1420, 1600, 1705, 1720, 1770, 1990, 2120, 2380, 2620]
const FERN_SIZE_MIN = 42
const FERN_SIZE_RANGE = 26
const TUFT_COUNT = 34
const TUFT_ROOTS_SIZE = 22
const TUFT_EDGE_BIAS = 1.6
const MUSHROOM_GROUP_SPOTS = [1060, 1660, 2230, 2700]
const SPOTTED_MUSHROOM_SPOTS = [1080, 1790]
//
// The level's two trampoline mushrooms, where they stand in the level and
// at its size (design px) — the warm accents of the ground plane.
//
const TRAMP_MUSHROOM_W = 53
//
// Their feet sink this far (design px) into the soil, as in the level.
//
const TRAMP_MUSHROOM_SINK = 2
const CONTACT_SHADOW_RY = 4.5
//
// Live decor (level world X): the stalk eyes as the level plants them
// (segments of their stalks), the two bomb trees, and the crawler's roaming
// strip from the lake's bank to the cave.
//
const LEVEL_EYES = [
  { x: 1912, segmentCount: 11, segmentLen: 26 },
  { x: 2060, segmentCount: 6, segmentLen: 26 },
  { x: 2450, segmentCount: 11, segmentLen: 26, prizeEye: true }
]
const CRAWLER_LAKE_PAD = 28
const FRONT_GRAIN_SEED = 7741

/**
 * Waits for every picture the backdrop paints (once per page).
 * @returns {Promise<void>}
 */
export async function loadForestMenuBackdropArt() {
  await Promise.all([loadForestPictureTrees(), loadForestPictureBushes(), loadForestPlants(), loadForestMushrooms(), loadForestStones(), loadForestLeftTreePicture(), loadForestShoreTree(), loadForestFloorHill(), TrampMushroom.load(), Soil.load()])
}

/**
 * Gives back the forest's pictures the menu loads (its backdrop's trees,
 * bushes, hill and tunnel, its live clouds, bomb trees, apple bug, water
 * flower and propeller bud): sheets drawn back to their originals' size,
 * kept by their modules for good. Called as a level other than the forest
 * starts — it never draws them, and on a phone they stood in memory all
 * through the cave's bakes; the menu and the forest load them again.
 */
export function releaseForestArt() {
  releaseForestPictureTrees()
  releaseForestPictureBushes()
  releaseForestLeftTreePicture()
  releaseForestShoreTree()
  releaseForestFloorHill()
  TunnelPicture.release()
  AppleBugPicture.release()
  WaterFlowerPicture.release()
  PropellerBudPicture.release()
  releaseForestClouds()
  releaseForestBombTrees()
}

/**
 * Forest menu layout for a screen size: the ground line, the lake span and
 * the spots of the live decor standing on the ground.
 * @param {number} width - Screen width
 * @param {number} height - Screen height
 * @returns {Object} groundY, scale (of the baked scene to the level), lake {x1, x2Core, x2, surfaceY},
 *   eyeSpots, earTreeSpots [{x}] (the bomb trees), crawler {minX, maxX}, appleTreeX (its trunk),
 *   tramps [{x, footY, kind, width}] (the ground trampolines, drawn live), bugHoleX (the apple bug's burrow), branchTrampX (the left trampoline mushroom), leftBranch {x1 (leafy tip), x2, y} and rightBranch
 *   {x1 (trunk), x2, y}: the flat tops of the two big trees' branches
 */
export function forestMenuLayout(width, height) {
  const groundY = Math.round(height * GROUND_Y_FRAC)
  const toX = menuWorldToScreenX(width, height)
  const x1 = toX(LEVEL_LAKE_X1)
  const x2Core = toX(LEVEL_LAKE_X2_CORE)
  const scale = height / REF_HEIGHT
  return {
    groundY,
    scale,
    leftBranch: leftTreeBranch({ x: toX(LEVEL_LEFT_TREE_X), y: groundY }, scale),
    rightBranch: shoreTreeBranchOnCanvas({ x: toX(LEVEL_RIGHT_TREE_X), y: groundY }, LEVEL_RIGHT_TREE_SCALE * scale),
    appleTreeX: toX(LEVEL_LEFT_TREE_X),
    bugHoleX: toX(LEVEL_BUG_HOLE_X),
    branchTrampX: toX(LEVEL_BRANCH_TRAMP_X),
    lake: { x1, x2Core, x2: x2Core + Lake.LAKE_SHORE_EXTEND_PX, surfaceY: groundY + LAKE_SURFACE_DROP },
    eyeSpots: LEVEL_EYES.map(eye => ({ ...eye, x: toX(eye.x), groundY })),
    earTreeSpots: LEVEL_BOMB_TREE_XS.map(x => ({ x: toX(x) })),
    tramps: menuTrampSpots(toX, groundY, scale),
    crawler: { minX: x2Core + Lake.LAKE_SHORE_EXTEND_PX + CRAWLER_LAKE_PAD, maxX: Math.min(width, toX(LEVEL_CRAWLER_MAX_X)) }
  }
}

/**
 * Paints the forest menu backdrop as baked layers that go under the live
 * lake, back to front: sky, the three parallax rows, then the front scene
 * (framing trees, soil, apple tree, ground dressing). Every piece except the
 * sky is trimmed to its painted area so drawing it never covers empty screen.
 * @param {Object} cfg - Configuration
 * @param {number} cfg.width - Screen width
 * @param {number} cfg.height - Screen height
 * @returns {Array<Object>} Pieces `{ canvas, x, y }`
 */
export function generateForestMenuBackdrop(cfg) {
  const { width, height } = cfg
  const layout = forestMenuLayout(width, height)
  const { groundY } = layout
  const scale = height / REF_HEIGHT
  const skyH = groundY + SKY_GROUND_OVERLAP
  const skyCanvas = paintSkyCanvas(width, skyH)
  applyParallaxPostFxToContext(skyCanvas.getContext('2d'), width, skyH, { grade: FOREST_LAYER_GRADE.far, grainSeedOffset: PARALLAX_GRAIN_SEED })
  const sky = { canvas: skyCanvas, x: 0, y: 0 }
  const feet = PARALLAX_ROWS.map(row => ({ depth: row.depth, grade: row.grade, trees: [], plants: [] }))
  const parallax = PARALLAX_ROWS.map((row, i) => {
    const rowCanvas = paintParallaxRow(row, width, groundY + PARALLAX_BOTTOM_PAD, groundY, feet[i])
    const piece = cropToContent(rowCanvas)
    releaseCanvas(rowCanvas)
    return piece
  })
  const front = newCanvas(width, height)
  paintFrontScene(front.getContext('2d', { willReadFrequently: true }), width, height, layout, scale, feet)
  applyForestFilmGrainToCanvas(front, FRONT_GRAIN_SEED)
  const frontPiece = cropToContent(front)
  releaseCanvas(front)
  return [sky, ...parallax, frontPiece].filter(piece => piece.canvas)
}

//
// The front scene from one seeded stream: soil band, the parallax rows' roots
// in it (`feet`: what stands on each row), the cave and the hill over it, ground stones and the ground rim (open over the lake), the apple
// tree with its roots over the soil, then the ground plants and mushrooms
// over its foot, the stump by the left mushroom with its greens.
//
function paintFrontScene(ctx, width, height, layout, scale, feet) {
  const { groundY, lake } = layout
  const rng = createSeededRandom(LAYOUT_SEED)
  paintSoil(ctx, width, height, groundY, scale)
  feet.forEach(row => paintFarRoots(ctx, row, width, height, groundY, lake, scale))
  FarRoots.release()
  const toX = menuWorldToScreenX(width, height)
  paintCave(ctx, width, groundY, toX, scale)
  const mouth = { x1: toX(ForestCave.mouthLeftX(LEVEL_WORLD_W)), x2: toX(ForestCave.rockX(LEVEL_WORLD_W)) }
  paintForestFloorHill(ctx, mouth.x2, groundY, scale)
  paintGroundStones(ctx, toX, groundY, scale)
  const rimColors = forestFloorPainterColors().rim
  drawGroundRimToCanvas(ctx, { x1: 0, x2: lake.x1, floorY: groundY, rng, colors: rimColors })
  drawGroundRimToCanvas(ctx, { x1: lake.x2, x2: Math.min(width, mouth.x1), floorY: groundY, rng, colors: rimColors })
  drawLeftTreeToCanvas(ctx, { x: toX(LEVEL_LEFT_TREE_X), y: groundY }, scale, { shut: [{ x1: lake.x1, y1: groundY, x2: lake.x2, y2: groundY + LAKE_ROOTS_UNDER * scale }] })
  drawShoreTreeToCanvas(ctx, { x: toX(LEVEL_RIGHT_TREE_X), y: groundY }, LEVEL_RIGHT_TREE_SCALE * scale, scale)
  Stump.paintOnCanvas(ctx, { x: toX(LEVEL_STUMP_X), y: groundY }, scale)
  paintGroundPlants(ctx, rng, Math.min(width, mouth.x1), groundY, lake, toX, scale)
}
//
// One parallax row's roots in the soil, none in the lake's bowl.
//
function paintFarRoots(ctx, row, width, height, groundY, lake, scale) {
  const canvas = newCanvas(width, height - groundY)
  const rowCtx = canvas.getContext('2d', { willReadFrequently: true })
  FarRoots.paint(rowCtx, row, 0, scale)
  FarRoots.finish(canvas, row, scale)
  rowCtx.clearRect(lake.x1, 0, lake.x2 - lake.x1, LAKE_ROOTS_UNDER * scale)
  ctx.drawImage(canvas, 0, groundY)
  releaseCanvas(canvas)
}
//
// The level's open cave where the level has it, at the menu's scale, running
// on to the screen's right edge, and the trampoline mushroom on its floor.
//
function paintCave(ctx, width, groundY, toX, scale) {
  const edgeX = ForestCave.hollowSpan(LEVEL_WORLD_W).x2
  const spot = ForestCave.trampSpot(LEVEL_WORLD_W, LEVEL_FLOOR_Y)
  const x = toX(edgeX)
  if (x + (ForestCave.hollowSpan(LEVEL_WORLD_W).x1 - edgeX) * scale > width) return
  ctx.save()
  ctx.translate(x, groundY)
  ctx.scale(scale, scale)
  ForestCave.paintStill(ctx, Math.max(0, (width - x) / scale), { x: edgeX, y: LEVEL_FLOOR_Y })
  paintTrampMushroom(ctx, TrampMushroom.TRAMP_MUSHROOM.CAVE, spot.x - edgeX, spot.y - LEVEL_FLOOR_Y, CAVE_MUSHROOM_W, forestContactShadowRgb())
  ctx.restore()
}
//
// The level's soil at the menu's scale, from the backdrop's left edge on.
//
function paintSoil(ctx, width, height, groundY, scale) {
  ctx.save()
  ctx.translate(0, groundY)
  ctx.scale(scale, scale)
  ctx.translate(-MENU_WORLD_X0, -LEVEL_FLOOR_Y)
  Soil.paint(ctx, { x1: MENU_WORLD_X0, y1: LEVEL_FLOOR_Y, x2: MENU_WORLD_X0 + width / scale, y2: LEVEL_FLOOR_Y + (height - groundY) / scale })
  ctx.restore()
  Soil.release()
}
//
// The level's even sky colour over the whole sky canvas.
//
function paintSkyCanvas(width, height) {
  const canvas = newCanvas(width, height)
  const ctx = canvas.getContext('2d')
  const c = forestFlatSkyRgb()
  ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`
  ctx.fillRect(0, 0, width, height)
  return canvas
}
//
// One full-width parallax row: evenly spread picture trees, bushes along
// their feet, then the level's finish for the row: its depth blur and
// grade (contrast / saturation pulled toward the hued haze, little or no
// grain). What it stood where is left in `feet`.
//
function paintParallaxRow(row, width, height, groundY, feet) {
  const canvas = newCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const rng = createSeededRandom(row.seed)
  const s = height / REF_HEIGHT
  const bottomY = groundY + row.sink
  const slot = width / row.count
  const xs = Array.from({ length: row.count }, (_, i) => Math.round(slot * (i + 0.5 + (rng() - 0.5) * PARALLAX_TREE_JITTER)))
  feet.trees = drawForestPictureTrees(ctx, row.sheet, xs, bottomY, row.treeScale * s)
  if (row.bushSheet) feet.plants = drawForestPictureBushes(ctx, row.bushSheet, 0, width, bottomY, row.bushScale * s)
  else {
    feet.plants = FarRoots.scatter(0, width, STRIP_BUSH.size * s, STRIP_BUSH.gap * s)
    renderBushStrip(ctx, {
      x1: 0,
      x2: width,
      baseY: bottomY,
      heightScale: row.bushScale * s,
      colorAt: () => forestRgb(FOREST_PAL[row.cornerKey].leaf),
      foliageDensityTier: row.tier
    })
  }
  applyParallaxPostFxToContext(ctx, width, height, {
    blurRadius: forestDepthBlurRadiusPx(row.depth),
    grade: FOREST_LAYER_GRADE[row.grade],
    grainSeedOffset: PARALLAX_GRAIN_SEED + row.seed
  })
  return canvas
}
//
// The level's ground stones and pebbles along the strip from the lake's
// bank to the cave (see GROUND_STONE_STEP).
//
function paintGroundStones(ctx, toX, groundY, scale) {
  const rng = createSeededRandom(STONE_SEED)
  const x1 = LEVEL_LAKE_X2_CORE + STONE_STRIP_LAKE_PAD
  const x2 = getCrackZone(LEVEL_WORLD_W).x1 - STONE_STRIP_CAVE_PAD
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  scatterStones(forestGroundStones(), x1, x2, GROUND_STONE_STEP, rng)
    .forEach(spot => paintGroundStone(ctx, groundStoneSizing(spot, rng), rng, toX, groundY, scale))
  scatterStones(forestBareStones(), x1, x2, PEBBLE_STEP, rng)
    .forEach(spot => paintGroundStone(ctx, pebbleSizing(spot, rng), rng, toX, groundY, scale))
  ctx.restore()
}
function groundStoneSizing(spot, rng) {
  const small = spot.index % GROUND_STONE_SMALL_EVERY === GROUND_STONE_SMALL_EVERY - 1
  return { ...spot, sizeMul: small ? GROUND_STONE_SMALL_SIZE : 1, sink: GROUND_STONE_SINK + rng() * GROUND_STONE_SINK_RANGE }
}
function pebbleSizing(spot, rng) {
  const height = PEBBLE_H_MIN + rng() * PEBBLE_H_RANGE
  return { ...spot, sizeMul: height / (spot.stone.canvas.height * forestGroundStoneScale()), sink: PEBBLE_SINK + rng() * PEBBLE_SINK_RANGE }
}
//
// One spot per step (level world X) at random inside it, cycling through
// the stones in a shuffled order; none on a clear span.
//
function scatterStones(stones, x1, x2, step, rng) {
  if (!stones.length) return []
  const spots = []
  let round = []
  for (let index = 0, x0 = x1; x0 < x2; index++, x0 += step) {
    round.length || (round = shuffledStones(stones, rng))
    const stone = round.pop()
    const x = x0 + rng() * step
    STONE_CLEAR.some(c => Math.abs(x - c.x) < c.half) || spots.push({ stone, x, index })
  }
  return spots
}
function shuffledStones(stones, rng) {
  return stones.map(stone => ({ stone, order: rng() })).sort((a, b) => a.order - b.order).map(e => e.stone)
}
function paintGroundStone(ctx, spot, rng, toX, groundY, scale) {
  const canvas = bakeForestGroundStone(spot.stone, rng, STONE_GRAIN_SEED + Math.round(spot.x), spot.sizeMul)
  const w = canvas.width * scale
  const h = canvas.height * scale
  ctx.drawImage(canvas, toX(spot.x) - w / 2, groundY + spot.sink * scale - h, w, h)
  canvas.width = 0
  canvas.height = 0
}
//
// Plants, mushrooms and the trampoline mushrooms at their spots,
// then small plants thickening toward the edges; nothing grows on the lake.
//
function paintGroundPlants(ctx, rng, width, groundY, lake, toX, scale) {
  const shadow = forestContactShadowRgb()
  const onLake = x => x > lake.x1 && x < lake.x2
  const stumpX = toX(LEVEL_STUMP_X)
  const byStump = x => Math.abs(x - stumpX) < LEVEL_STUMP_CLEAR_HALF * scale
  const rooted = Stump.rootedPlants().map(plant => ({ x: stumpX + plant.x * scale, size: plant.size * scale }))
  FERN_SPOTS.filter(wx => !byStump(toX(wx))).forEach(wx => {
    const x = toX(wx)
    if (x > width) return
    const size = FERN_SIZE_MIN + rng() * FERN_SIZE_RANGE
    paintForestContactShadow(ctx, x, groundY, size * 0.42, CONTACT_SHADOW_RY, shadow)
    drawForestPlant(ctx, { x, baseY: groundY, size, rng })
    rooted.push({ x, size })
  })
  menuTrampSpots(toX, groundY, scale).forEach(t => paintForestContactShadow(ctx, t.x, t.footY, t.width * 0.45, CONTACT_SHADOW_RY, shadow))
  MUSHROOM_GROUP_SPOTS.forEach(wx => byStump(toX(wx)) || toX(wx) > width || drawForestMushroom(ctx, { x: toX(wx), baseY: groundY, rng }))
  SPOTTED_MUSHROOM_SPOTS.forEach(wx => byStump(toX(wx)) || toX(wx) > width || drawForestMushroom(ctx, { x: toX(wx), baseY: groundY, rng }))
  for (let i = 0; i < TUFT_COUNT; i++) {
    const t = Math.pow(rng(), TUFT_EDGE_BIAS) * 0.5
    const x = (i % 2 === 0 ? t : 1 - t) * width
    if (onLake(x) || byStump(x)) continue
    drawForestPlant(ctx, { x, baseY: groundY, rng })
    rooted.push({ x, size: TUFT_ROOTS_SIZE * scale })
  }
  PlantRoots.paint(ctx, rooted, groundY, scale)
}
//
// A trampoline mushroom picture over its contact shadow, its cap as high as
// the branch one's at `width` (the level bakes them all to one cap height).
//
function paintTrampMushroom(ctx, mushroom, x, groundY, width, shadow) {
  const w = trampWidth(mushroom, width)
  paintForestContactShadow(ctx, x, groundY, w * 0.45, CONTACT_SHADOW_RY, shadow)
  TrampMushroom.paint(ctx, mushroom, x, groundY, w)
}
//
// A trampoline picture's width with its cap as high as the branch one's at
// `width` (the level bakes them all to one cap height).
//
function trampWidth(mushroom, width) {
  return TrampMushroom.widthForCapHeight(mushroom, TrampMushroom.capHeight(TrampMushroom.TRAMP_MUSHROOM.BRANCH, width))
}
//
// The two ground trampolines in the menu: where they stand, their picture
// and width (the menu draws them live, squatting now and then like the
// level's; only their contact shadows are baked).
//
function menuTrampSpots(toX, groundY, scale) {
  return LEVEL_TRAMPS.map(t => ({
    x: toX(t.x),
    footY: groundY + TRAMP_MUSHROOM_SINK * scale,
    kind: t.mushroom,
    width: Math.round(trampWidth(t.mushroom, TRAMP_MUSHROOM_W * scale))
  }))
}
//
// Level world X → screen X at the layout scale for a screen size (the left
// edge moved east held upright, see UPRIGHT_LAKE_SHARE), the east bank
// shifted for the apple tree to stand clear of the lake.
//
function menuWorldToScreenX(width, height) {
  const s = height / REF_HEIGHT
  const x0 = height > width ? Math.max(MENU_WORLD_X0, LEVEL_LAKE_X2_CORE - width / s * UPRIGHT_LAKE_SHARE) : MENU_WORLD_X0
  const scaled = wx => (wx - x0) * s
  const lakeEnd = scaled(LEVEL_LAKE_X2_CORE) + Lake.LAKE_SHORE_EXTEND_PX
  const shift = Math.max(0, lakeEnd + TREE_LAKE_GAP + LEFT_TREE_HALF_W - scaled(LEVEL_LEFT_TREE_X))
  return wx => Math.round(scaled(wx) + (wx > LEVEL_LAKE_X2_CORE ? shift : 0))
}
//
// Copy of the painted pixels of a canvas trimmed to their alpha bounding
// box — one pixel read per bake. Null canvas when nothing is there.
//
function cropToContent(canvas) {
  const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data
  let minX = canvas.width
  let minY = canvas.height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * RGBA_STRIDE + 3] === 0) continue
      x < minX && (minX = x)
      x > maxX && (maxX = x)
      y < minY && (minY = y)
      y > maxY && (maxY = y)
    }
  }
  if (maxX < 0) return { canvas: null, x: 0, y: 0 }
  const out = newCanvas(maxX - minX + 1, maxY - minY + 1)
  out.getContext('2d').drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height)
  return { canvas: out, x: minX, y: minY }
}
function newCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return canvas
}
function releaseCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
