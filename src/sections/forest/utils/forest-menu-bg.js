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
import * as LeftTree from './forest-left-tree.js'
import * as ShoreTree from './forest-shore-tree.js'
import { drawGroundRimToCanvas } from '../../../utils/draw-ground-rim.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as PlantRoots from './forest-plant-roots.js'
import { SMALL_PLANT_MAX_H, drawForestPlant, loadForestPlants } from './forest-plants.js'
import * as PlantVein from './forest-plant-vein.js'
import { drawForestMushroom, loadForestMushrooms } from './forest-mushrooms.js'
import * as TunnelPicture from './forest-bug-tunnel-picture.js'
import * as Stump from './forest-stump.js'
import * as GroundRelief from './forest-ground-relief.js'
import * as WaterFlower from '../components/water-flower.js'
import * as AppleBug from '../components/apple-bug.js'
import * as AppleBugPicture from './forest-apple-bug-picture.js'
import * as WaterFlowerPicture from './forest-water-flower-picture.js'
import * as ValeraPicture from './forest-valera-picture.js'
import { releaseForestClouds } from './forest-clouds.js'
import * as BombTree from './forest-bomb-tree.js'
import * as AntPlace from './forest-ant-place.js'
//
// Menu backdrop for the forest level, composed from the level's own pieces
// like one still of the level: the bright day sky and three hazy parallax
// rows of the level's picture trees and bushes behind, the level's left big
// apple tree (its picture) as the one vertical anchor on the right with its
// roots in the layered soil, the level's lake to its left (its stone pile on
// the tree-side bank is baked by the menu from forest-stones.js), mossy
// stones, ferns and mushrooms on the ground and the picture stones buried in
// the soil, and at the right end the level's hill with the open cave under
// it. The left third stays calm for the menu column. Everything is as large
// as in the level (SCENE_SCALE). The lake water,
// grass, bomb trees, stalk eyes, clouds, the crawler, the apple tree's
// apples, the water flower, the apple bug with its burrow and cave and the
// midges over the lake are live (see forestMenuLayout); the ferns, tufts and
// mushrooms are layers of their own, bent by whoever brushes past, as in the
// level. The ground is as uneven as the level's (forest-ground-relief.js).
// The pictures must be loaded first
// (loadForestMenuBackdropArt).
//
const LAYOUT_SEED = 61027
//
// The backdrop's scale to the level: its own size on every screen. Squeezed at the
// screen's height, the trees, Valera, the plants and the stones came out at half
// to four fifths of it, beside stalk-eyes, a centipede and a flower that kept
// theirs.
//
const SCENE_SCALE = 1
//
// The backdrop is the level's opening view: everything stands where it
// stands in the level (world X, as laid out by forest level0), mapped to the
// screen px for px with world X MENU_WORLD_X0 on the screen's left
// edge; the ground line sits where the level's camera shows it. Everything
// east of the lake moves right until the apple tree stands TREE_LAKE_GAP px
// clear of it.
//
const GROUND_Y_FRAC = 0.755
const MENU_WORLD_X0 = 515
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
const LEVEL_BRANCH_TRAMP_X = 1110
const LEVEL_RIGHT_TRAMP_X = 2300
const LEVEL_ANTHILL_X = LEVEL_RIGHT_TRAMP_X + 440
const LEVEL_ANTHILL_CLEAR_HALF = 108
const LEVEL_TRAMPS = [
  { x: LEVEL_BRANCH_TRAMP_X, mushroom: TrampMushroom.TRAMP_MUSHROOM.BRANCH },
  { x: LEVEL_RIGHT_TRAMP_X, mushroom: TrampMushroom.TRAMP_MUSHROOM.RIGHT }
]
//
// The stump right of the branch trampoline, as the level stands it
// (forest-stump.js): no stone, fern, mushroom or tuft of the ground within
// LEVEL_STUMP_CLEAR_HALF of it.
//
const LEVEL_STUMP_PAST_TRAMP = 140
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
const LEVEL_BOMB_TREE_XS = [LEVEL_RIGHT_TRAMP_X - LEVEL_BOMB_TREE_TRAMP_CLEAR, 3180]
const LEVEL_CRAWLER_MAX_X = 3214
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
// saturation pulled toward the hued haze). Trees stand one per `every` world
// px, as thick as round the level's start, spread evenly over the row width
// (jittered).
//
const PARALLAX_ROWS = [
  {
    seed: 51307,
    sheet: TREE_SHEET.FAR,
    every: 92,
    treeScale: 0.62,
    grade: 'far',
    depth: 'background',
    sink: 0,
    bushScale: 1.55
  },
  {
    seed: 51419,
    sheet: TREE_SHEET.MID,
    every: 214,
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
    every: 220,
    treeScale: 0.96,
    grade: 'near',
    depth: 'nearground',
    sink: 6,
    bushSheet: BUSH_SHEET.NEAR,
    bushScale: 0.36
  }
]
const PARALLAX_TREE_JITTER = 0.4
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
  { x: LEVEL_ANTHILL_X, half: LEVEL_ANTHILL_CLEAR_HALF },
  { x: LEVEL_STUMP_X, half: LEVEL_STUMP_CLEAR_HALF }
]
//
// Ground plants (level world X, level px): fern patches over the right
// tree's foot (hiding the seam of its trunk and roots) and along the
// ground, straw tufts thickening toward the screen edges, mushroom groups by
// the trees; none on what the water flower and the burrow keep free. A small
// one meant for a stone goes to the nearest free foot of one, STONE_GAP px
// clear of it and no farther than STONE_STEP px, as in the level.
//
const FERN_SPOTS = [905, 935, 990, 1020, 1230, 1420, 1600, 1705, 1720, 1770, 1990, 2120, 2380, 2540, 2580, 2890, 2930, 3060, 3240]
const FERN_SIZE_MIN = 42
const FERN_SIZE_RANGE = 26
const TUFT_COUNT = 34
const TUFT_ROOTS_SIZE = 22
const TUFT_EDGE_BIAS = 1.6
const MUSHROOM_SPOTS = [1060, 1080, 1660, 1790, 2230, 2510, 2990, 3300]
const STONE_GAP = 5
const STONE_STEP = 130
//
// The plants' own layers (see generateForestMenuBackdrop): this high over
// the ground line and deep under it (level px).
//
const PLANTS_UP = 110
const PLANTS_DOWN = 16
const PLANTS_GRAIN_SEED = 7743
//
// Where the ground keeps flat (half widths, level px): the trunks, the
// trampolines, the bomb trees (the stump: LEVEL_STUMP_CLEAR_HALF).
//
const FLAT_HALF = { leftTree: 50, rightTree: 30, tramp: 40, bombTree: 26 }
//
// The water flower stands this far off the point its heart is over the apple
// tree's trunk from (level px, left as in the level).
//
const WATER_FLOWER_SHIFT = -15
//
// What a layer of the backdrop is (`part`): the sky with the far row, the middle and the near row, the ground with the
// trees, the tall plants on it, the small ones in front of its animals.
//
export const PART = { FAR: 'far', MID: 'mid', NEAR: 'near', GROUND: 'ground', TALL: 'tall', LOW: 'low' }
//
// The level's two trampoline mushrooms, where they stand in the level and
// at its size (level px) — the warm accents of the ground plane.
//
const TRAMP_MUSHROOM_W = 53
//
// Their feet sink this far (level px) into the soil, as in the level.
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
  await Promise.all([loadForestPictureTrees(), loadForestPictureBushes(), loadForestPlants(), loadForestMushrooms(), loadForestStones(), LeftTree.loadForestLeftTreePicture(), ShoreTree.loadForestShoreTree(), loadForestFloorHill(), TrampMushroom.load(), Soil.load(), BombTree.loadForestBombTrees()])
}

/**
 * Gives back the forest's pictures the menu loads (its backdrop's trees,
 * bushes, hill and tunnel, its live clouds, bomb trees, apple bug, water
 * flower and Valera): sheets drawn back to their originals' size,
 * kept by their modules for good. Called as a level other than the forest
 * starts — it never draws them, and on a phone they stood in memory all
 * through the cave's bakes — and once the forest has baked all it draws of
 * them; the menu and a forest on a new engine load them again.
 */
export function releaseForestArt() {
  releaseForestPictureTrees()
  releaseForestPictureBushes()
  LeftTree.releaseForestLeftTreePicture()
  ShoreTree.releaseForestShoreTree()
  releaseForestFloorHill()
  TunnelPicture.release()
  AppleBugPicture.release()
  WaterFlowerPicture.release()
  ValeraPicture.release()
  releaseForestClouds()
  BombTree.releaseForestBombTrees()
}

/**
 * Forest menu layout for a screen size: the ground line, the lake span and
 * the spots of the live decor standing on the ground.
 * @param {number} width - Screen width
 * @param {number} height - Screen height
 * @returns {Object} groundY, scale (of the baked scene to the level), lake {x1, x2Core, x2, surfaceY},
 *   eyeSpots, earTreeSpots [{x}] (the bomb trees), crawler {minX, maxX}, appleTreeX (its trunk),
 *   tramps [{x, footY, kind, width}] (the ground trampolines, drawn live), bugHoleX (the apple bug's burrow), branchTrampX (the left trampoline mushroom), caveX (the cave mouth's left edge), leftBranch {x1 (leafy tip), x2, y} and rightBranch
 *   {x1 (trunk), x2, y}: the flat tops of the two big trees' branches, flowerX (the water flower's foot),
 *   rightTreeX, stumpX (their trunks), ground {x1, x2} (the uneven stretch from the lake to the cave), groundAt (x) => the ground's top there,
 *   isFree (x) => nothing stands there that plants keep clear of, isGrassy (x) => grass may stand there: anywhere but on the burrow and the anthill
 */
export function forestMenuLayout(width, height) {
  const groundY = Math.round(height * GROUND_Y_FRAC)
  const toX = menuWorldToScreenX(width, height)
  const x1 = toX(LEVEL_LAKE_X1)
  const x2Core = toX(LEVEL_LAKE_X2_CORE)
  const scale = SCENE_SCALE
  const lakeEnd = x2Core + Lake.LAKE_SHORE_EXTEND_PX
  const flowerX = WaterFlower.footXUnderHeart(toX(LEVEL_LEFT_TREE_X)) + Math.round(WATER_FLOWER_SHIFT * scale)
  const flats = groundFlats(toX, scale, flowerX)
  const grassless = [{ x: toX(LEVEL_ANTHILL_X) / scale, half: LEVEL_ANTHILL_CLEAR_HALF }, burrowFlat(toX, scale)]
  const ground = { x1: lakeEnd, x2: Math.min(width, toX(ForestCave.mouthLeftX(LEVEL_WORLD_W))) }
  const relief = GroundRelief.create({ x1: ground.x1 / scale, x2: ground.x2 / scale, flats })
  return {
    groundY,
    scale,
    ground,
    relief,
    flowerX,
    groundAt: x => groundY - GroundRelief.riseAt(relief, x / scale) * scale,
    isFree: x => isOff(flats, x, scale),
    isGrassy: x => isOff(grassless, x, scale),
    leftBranch: LeftTree.leftTreeBranch({ x: toX(LEVEL_LEFT_TREE_X), y: groundY }, scale),
    rightBranch: ShoreTree.shoreTreeBranchOnCanvas({ x: toX(LEVEL_RIGHT_TREE_X), y: groundY }, LEVEL_RIGHT_TREE_SCALE * scale),
    appleTreeX: toX(LEVEL_LEFT_TREE_X),
    rightTreeX: toX(LEVEL_RIGHT_TREE_X),
    stumpX: toX(LEVEL_STUMP_X),
    bugHoleX: toX(LEVEL_BUG_HOLE_X),
    anthillX: toX(LEVEL_ANTHILL_X),
    caveX: toX(ForestCave.mouthLeftX(LEVEL_WORLD_W)),
    branchTrampX: toX(LEVEL_BRANCH_TRAMP_X),
    lake: { x1, x2Core, x2: lakeEnd, surfaceY: groundY + LAKE_SURFACE_DROP },
    eyeSpots: LEVEL_EYES.map(eye => ({ ...eye, x: toX(eye.x), groundY })),
    earTreeSpots: LEVEL_BOMB_TREE_XS.map(x => ({ x: toX(x) })),
    tramps: menuTrampSpots(toX, groundY, scale),
    crawler: { minX: lakeEnd + CRAWLER_LAKE_PAD, maxX: Math.min(width, toX(LEVEL_CRAWLER_MAX_X)) }
  }
}

/**
 * Where birds sit on the trees and the cave's rock of the backdrop, as in the level: only what of it is on the screen.
 * @param {Object} layout - forestMenuLayout()
 * @param {number} width - Screen width
 * @param {number} height - Screen height
 * @param {Object} earTrees - Its bomb trees (forest-bomb-tree.js)
 * @param {(index: number) => boolean} isFree - Whether birds may sit on a bomb tree (its index) now
 * @returns {Array<Array<{x: number, y: number}>>} The perches, tree by tree
 */
export function forestMenuBirdTrees({ groundY, scale, appleTreeX, rightTreeX }, width, height, earTrees, isFree) {
  const toX = menuWorldToScreenX(width, height)
  return [
    LeftTree.birdPerches({ x: appleTreeX, y: groundY }),
    ShoreTree.birdPerches({ x: rightTreeX, groundY, scale: LEVEL_RIGHT_TREE_SCALE * scale }),
    ...BombTree.birdPerches(earTrees, isFree),
    ForestCave.birdPerches(LEVEL_WORLD_W, groundY).map(({ x, y }) => ({ x: toX(x), y }))
  ].map(tree => tree.filter(({ x }) => x > 0 && x < width)).filter(tree => tree.length)
}

/**
 * What the ants crawl over in the backdrop, as in the level: the stretches of the
 * ground either side of the burrow, and its places.
 * @param {Object} layout - forestMenuLayout()
 * @param {Array<{line: Array<Object>|null}>} stones - The stones on its ground
 * @param {Object} earTrees - Its bomb trees (forest-bomb-tree.js)
 * @param {{ground: number, trees: number}} z - The draw z of the ants on the ground with all painted into it, and of those on the bomb trees
 * @param {Array<Object>} lived - The places of what lives in it: the anthill, the stalk-eyes, the water flower
 * @returns {{grounds: Array<{x1: number, x2: number}>, places: Array<Object>}}
 */
export function forestMenuAntWays({ ground, groundY, scale, appleTreeX, rightTreeX, stumpX, bugHoleX }, stones, earTrees, z, lived) {
  const hole = AppleBug.holeClearSpan(bugHoleX)
  const cut = Stump.cutOnCanvas(stumpX, scale)
  return {
    grounds: [{ x1: ground.x1, x2: hole.x1 }, { x1: hole.x2, x2: ground.x2 }],
    places: [
      ...LeftTree.antPlaces({ x: appleTreeX, y: groundY }, z.ground, scale),
      ...ShoreTree.antPlaces({ x: rightTreeX, y: groundY }, LEVEL_RIGHT_TREE_SCALE * scale, z.ground),
      ...BombTree.antPlaces(earTrees, z.trees),
      ...(cut ? Stump.antPlaces(cut, groundY, z.ground, scale) : []),
      ...AntPlace.onStones(stones.map(({ line }) => line), z.ground),
      ...lived
    ]
  }
}

/**
 * Where a small plant or a tuft of grass meant for an X stands: there, by
 * the nearest stone, or nowhere.
 * @param {Object} layout - forestMenuLayout's
 * @param {Array<{x1: number, x2: number}>} stones - The spans the ground's stones lie on
 * @param {number} x - Screen X
 * @returns {number|null}
 */
function forestMenuFoot({ scale, ground, isFree }, stones, x) {
  const gap = STONE_GAP * scale
  const isBare = at => !stones.some(stone => at > stone.x1 - gap && at < stone.x2 + gap)
  if (isBare(x)) return x
  return stones
    .flatMap(stone => [stone.x1 - gap, stone.x2 + gap])
    .filter(foot => Math.abs(foot - x) <= STONE_STEP * scale && foot > ground.x1 && foot < ground.x2 && isFree(foot) && isBare(foot))
    .reduce((best, foot) => (best !== null && Math.abs(best - x) <= Math.abs(foot - x) ? best : foot), null)
}

/**
 * Paints the forest menu backdrop as baked layers that go under the live
 * lake, back to front: sky, the three parallax rows, then the front scene
 * (framing trees, soil, apple tree, ground dressing). Every piece except the
 * sky is trimmed to its painted area so drawing it never covers empty screen.
 * The plants on the ground come apart, to be bent by who brushes past.
 * @param {Object} cfg - Configuration
 * @param {number} cfg.width - Screen width
 * @param {number} cfg.height - Screen height
 * @returns {Array<Object>} Pieces `{ canvas, x, y, part }` (one of PART); the middle and the near row's with `trees`, where birds may sit on them and their crowns (drawForestPictureTrees); the ground's with `stones`, the spans {x1, x2} its stones lie on; the plants' with `plants`, for their sway (forest-plant-sway.js)
 */
export function generateForestMenuBackdrop(cfg) {
  const { width, height } = cfg
  const layout = forestMenuLayout(width, height)
  const { groundY } = layout
  const scale = SCENE_SCALE
  const skyH = groundY + SKY_GROUND_OVERLAP
  const skyCanvas = paintSkyCanvas(width, skyH)
  applyParallaxPostFxToContext(skyCanvas.getContext('2d'), width, skyH, { grade: FOREST_LAYER_GRADE.far, grainSeedOffset: PARALLAX_GRAIN_SEED })
  const sky = { canvas: skyCanvas, x: 0, y: 0, part: PART.FAR }
  const parallax = PARALLAX_ROWS.map(row => {
    const { canvas, trees } = paintParallaxRow(row, width, groundY + PARALLAX_BOTTOM_PAD, groundY, scale)
    const piece = cropToContent(canvas)
    releaseCanvas(canvas)
    return { ...piece, part: PART[row.grade.toUpperCase()], trees }
  })
  const front = newCanvas(width, height)
  const rows = { tall: plantsLayer(width, scale), low: plantsLayer(width, scale) }
  const stones = paintFrontScene(front.getContext('2d', { willReadFrequently: true }), rows, width, height, layout, scale)
  applyForestFilmGrainToCanvas(front, FRONT_GRAIN_SEED)
  const frontPiece = { ...cropToContent(front), part: PART.GROUND, stones }
  releaseCanvas(front)
  return [sky, ...parallax, frontPiece, plantsPiece(rows.tall, PART.TALL, groundY, scale), plantsPiece(rows.low, PART.LOW, groundY, scale)].filter(piece => piece.canvas)
}

//
// The front scene from one seeded stream: soil band, the cave and the hill
// over it, ground stones and the ground rim (open over the lake), the apple
// tree with its roots over the soil, then the shadows and roots of the
// ground plants (themselves on `rows`), the stump by the left mushroom with
// its greens. Returns the spans its stones lie on.
//
function paintFrontScene(ctx, rows, width, height, layout, scale) {
  const { groundY, lake, ground, relief } = layout
  const rng = createSeededRandom(LAYOUT_SEED)
  paintSoil(ctx, width, height, groundY, scale)
  const toX = menuWorldToScreenX(width, height)
  paintCave(ctx, width, groundY, toX, scale)
  const mouth = { x1: toX(ForestCave.mouthLeftX(LEVEL_WORLD_W)), x2: toX(ForestCave.rockX(LEVEL_WORLD_W)) }
  paintForestFloorHill(ctx, mouth.x2, groundY, scale)
  const stones = paintGroundStones(ctx, toX, layout, scale)
  const rimColors = forestFloorPainterColors().rim
  ctx.save()
  ctx.translate(0, groundY)
  ctx.scale(scale, scale)
  lake.x1 > 0 && drawGroundRimToCanvas(ctx, { x1: 0, x2: lake.x1 / scale, floorY: 0, rng, colors: rimColors })
  GroundRelief.paint(ctx, relief, ground.x1 / scale, ground.x2 / scale, 0)
  drawGroundRimToCanvas(ctx, { x1: ground.x1 / scale, x2: ground.x2 / scale, floorY: 0, riseAt: x => GroundRelief.riseAt(relief, x), rng, colors: rimColors })
  ctx.restore()
  LeftTree.drawLeftTreeToCanvas(ctx, { x: toX(LEVEL_LEFT_TREE_X), y: groundY }, scale, { shut: [{ x1: lake.x1, y1: groundY, x2: lake.x2, y2: groundY + LAKE_ROOTS_UNDER * scale }] })
  ShoreTree.drawShoreTreeToCanvas(ctx, { x: toX(LEVEL_RIGHT_TREE_X), y: groundY }, LEVEL_RIGHT_TREE_SCALE * scale, scale)
  rows.low.plants.push(...Stump.paintOnCanvas(ctx, { x: toX(LEVEL_STUMP_X), y: groundY }, scale, rows.low.ctx))
  paintGroundPlants(ctx, rows, rng, width, layout, stones, toX, scale)
  return stones
}
//
// Where the ground keeps flat (px at the level's size from the screen's left),
// all of it free of plants and stones too.
//
function groundFlats(toX, scale, flowerX) {
  const at = (x, half) => ({ x: toX(x) / scale, half })
  return [
    at(LEVEL_LEFT_TREE_X, FLAT_HALF.leftTree),
    at(LEVEL_ANTHILL_X, LEVEL_ANTHILL_CLEAR_HALF),
    at(LEVEL_RIGHT_TREE_X, FLAT_HALF.rightTree),
    at(LEVEL_STUMP_X, LEVEL_STUMP_CLEAR_HALF),
    ...LEVEL_TRAMPS.map(tramp => at(tramp.x, FLAT_HALF.tramp)),
    ...LEVEL_BOMB_TREE_XS.map(x => at(x, FLAT_HALF.bombTree)),
    spanFlat(WaterFlower.clearSpan(flowerX), scale),
    burrowFlat(toX, scale)
  ]
}
function spanFlat({ x1, x2 }, scale) {
  return { x: (x1 + x2) / 2 / scale, half: (x2 - x1) / 2 / scale }
}
function burrowFlat(toX, scale) {
  return spanFlat(AppleBug.holeClearSpan(toX(LEVEL_BUG_HOLE_X)), scale)
}
//
// Whether an X is on none of these stretches of the ground.
//
function isOff(flats, x, scale) {
  return flats.every(flat => Math.abs(x / scale - flat.x) > flat.half)
}
//
// A blank layer for a row of plants, its context at the level's size with 0
// on the ground line, and what is painted on it so far (`plants`).
//
function plantsLayer(width, scale) {
  const canvas = newCanvas(width, Math.ceil((PLANTS_UP + PLANTS_DOWN) * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(scale, scale)
  ctx.translate(0, PLANTS_UP)
  return { canvas, ctx, plants: [] }
}
function plantsPiece({ canvas, plants }, part, groundY, scale) {
  applyForestFilmGrainToCanvas(canvas, PLANTS_GRAIN_SEED + (part === PART.LOW ? 1 : 0))
  const piece = cropToContent(canvas)
  releaseCanvas(canvas)
  const onScreen = plants.map(plant => ({ ...plant, x: plant.x * scale, size: plant.size * scale, half: plant.half * scale }))
  return { ...piece, y: piece.y + groundY - Math.round(PLANTS_UP * scale), part, plants: PlantVein.withVeins(onScreen) }
}
//
// The level's open cave where the level has it, at the menu's scale, running
// on to the screen's right edge, and the trampoline mushroom on its floor.
//
function paintCave(ctx, width, groundY, toX, scale) {
  const edgeX = ForestCave.originX(LEVEL_WORLD_W)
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
// grain).
//
function paintParallaxRow(row, width, height, groundY, scale) {
  const canvas = newCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const rng = createSeededRandom(row.seed)
  const count = Math.max(1, Math.round(width / scale / row.every))
  const bottomY = groundY + row.sink
  const slot = width / count
  const xs = Array.from({ length: count }, (_, i) => Math.round(slot * (i + 0.5 + (rng() - 0.5) * PARALLAX_TREE_JITTER)))
  const trees = drawForestPictureTrees(ctx, row.sheet, xs, bottomY, row.treeScale * scale)
  row.bushSheet
    ? drawForestPictureBushes(ctx, row.bushSheet, 0, width, bottomY, row.bushScale * scale)
    : renderBushStrip(ctx, {
      x1: 0,
      x2: width,
      baseY: bottomY,
      heightScale: row.bushScale * scale,
      colorAt: () => forestRgb(FOREST_PAL.farBush.menu)
    })
  applyParallaxPostFxToContext(ctx, width, height, {
    blurRadius: forestDepthBlurRadiusPx(row.depth),
    grade: FOREST_LAYER_GRADE[row.grade],
    grainSeedOffset: PARALLAX_GRAIN_SEED + row.seed
  })
  return { canvas, trees }
}
//
// The level's ground stones and pebbles along the strip from the lake's
// bank to the cave (see GROUND_STONE_STEP); returns the screen spans they
// lie on.
//
function paintGroundStones(ctx, toX, layout, scale) {
  const rng = createSeededRandom(STONE_SEED)
  const x1 = LEVEL_LAKE_X2_CORE + STONE_STRIP_LAKE_PAD
  const x2 = getCrackZone(LEVEL_WORLD_W).x1 - STONE_STRIP_CAVE_PAD
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  const spans = scatterStones(forestGroundStones(), x1, x2, GROUND_STONE_STEP, rng)
    .map(spot => paintGroundStone(ctx, groundStoneSizing(spot, rng), rng, toX, layout, scale))
  scatterStones(forestBareStones(), x1, x2, PEBBLE_STEP, rng)
    .forEach(spot => paintGroundStone(ctx, pebbleSizing(spot, rng), rng, toX, layout, scale))
  ctx.restore()
  return spans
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
function paintGroundStone(ctx, spot, rng, toX, { groundY, relief }, scale) {
  const canvas = bakeForestGroundStone(spot.stone, rng, STONE_GRAIN_SEED + Math.round(spot.x), spot.sizeMul)
  const w = canvas.width * scale
  const h = canvas.height * scale
  const x = toX(spot.x) - w / 2
  const rise = GroundRelief.leastRise(relief, x / scale, (x + w) / scale)
  const y = groundY + (spot.sink - rise) * scale - h
  ctx.drawImage(canvas, x, y, w, h)
  const line = AntPlace.stoneLine(canvas, x, y, groundY, scale)
  canvas.width = 0
  canvas.height = 0
  return { x1: x, x2: x + w, line }
}
//
// Plants and mushrooms at their spots, then small plants thickening toward
// the edges, on the uneven ground (level px on `rows`, their shadows and roots
// on the ground itself); nothing grows on the lake, in the cave or where the
// layout is not free, nothing small on a stone.
//
function paintGroundPlants(ctx, rows, rng, width, layout, stones, toX, scale) {
  const { groundY, ground, isFree, groundAt } = layout
  const shadow = forestContactShadowRgb()
  const stumpX = toX(LEVEL_STUMP_X)
  const rooted = Stump.rootedPlants().map(plant => ({ x: stumpX + plant.x * scale, size: plant.size * scale }))
  const isOpen = x => x < ground.x2 && (x < layout.lake.x1 || x > layout.lake.x2) && isFree(x)
  const footOf = x => (isOpen(x) ? forestMenuFoot(layout, stones, x) : null)
  const spotOf = x => ({ x: x / scale, baseY: (groundAt(x) - groundY) / scale, rng })
  FERN_SPOTS.map(toX).filter(isOpen).forEach(x => {
    const size = FERN_SIZE_MIN + rng() * FERN_SIZE_RANGE
    paintForestContactShadow(ctx, x, groundAt(x), size * 0.42 * scale, CONTACT_SHADOW_RY * scale, shadow)
    growOn(size > SMALL_PLANT_MAX_H ? rows.tall : rows.low, drawForestPlant, { ...spotOf(x), size })
    rooted.push({ x, size: size * scale })
  })
  menuTrampSpots(toX, groundY, scale).forEach(t => paintForestContactShadow(ctx, t.x, t.footY, t.width * 0.45, CONTACT_SHADOW_RY, shadow))
  MUSHROOM_SPOTS.map(x => footOf(toX(x))).filter(x => x !== null).forEach(x => growOn(rows.low, drawForestMushroom, spotOf(x)))
  for (let i = 0; i < TUFT_COUNT; i++) {
    const t = Math.pow(rng(), TUFT_EDGE_BIAS) * 0.5
    const x = footOf((i % 2 === 0 ? t : 1 - t) * width)
    if (x === null) continue
    growOn(rows.low, drawForestPlant, spotOf(x))
    rooted.push({ x, size: TUFT_ROOTS_SIZE * scale })
  }
  PlantRoots.paint(ctx, rooted, groundAt, scale)
}
//
// Paints a plant on a layer, which keeps what it is (null: its sheet is not there).
//
function growOn({ ctx, plants }, draw, opts) {
  const plant = draw(ctx, opts)
  plant && plants.push(plant)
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
  const s = SCENE_SCALE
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
