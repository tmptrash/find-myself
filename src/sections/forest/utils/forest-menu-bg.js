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
import * as WoodRow from './forest-wood-row.js'
import { loadForestPictureTrees, releaseForestPictureTrees } from './forest-picture-trees.js'
import { loadForestPictureBushes, releaseForestPictureBushes } from './forest-picture-bushes.js'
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
import * as Hills from './forest-hills.js'
import * as Topsoil from './forest-topsoil.js'
import * as WaterFlower from '../components/water-flower.js'
import * as AppleBug from '../components/apple-bug.js'
import * as WaterFlowerPicture from './forest-water-flower-picture.js'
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
const LEVEL_ANTHILL_X = LEVEL_RIGHT_TRAMP_X + 350
const LEVEL_ANTHILL_CLEAR_HALF = 108
const LEVEL_BACK_EYE_X = LEVEL_ANTHILL_X + 160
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
// The right one past the anthill, its roots off the right bomb tree's, as in the level.
//
const LEVEL_RIGHT_STUMP_X = LEVEL_ANTHILL_X + 350
const ROOTS_OFF_BOMB_TREE = [{ x1: -74, y1: 0, x2: 80, y2: 60 }, { x1: -114, y1: 40, x2: 80, y2: 150 }]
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
// Sky: the level's even sky colour, toned by the far row's grade like the
// level's sky. It runs a little below the ground line so the soil band
// always covers its lower edge.
//
const SKY_GROUND_OVERLAP = 8
//
// Parallax rows behind the scene — the level's three (forest-wood-row.js),
// finished exactly like the level's: the depth blur of their tier and their
// grade (contrast / saturation pulled toward the hued haze). About one big tree
// per `every` world px, as thick as round the level's start.
//
const PARALLAX_ROWS = [
  { name: 'far', seed: 51307, every: 100, depth: 'background' },
  { name: 'mid', seed: 51419, every: 250, depth: 'midground' },
  { name: 'near', seed: 51533, every: 280, depth: 'nearground' }
]
const PARALLAX_GRAIN_SEED = 7907
//
// Painted this far past the screen's top and sides, so that the blur has no edge to pale at (px).
//
const PARALLAX_ROOM = 24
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
  { x: LEVEL_STUMP_X, half: LEVEL_STUMP_CLEAR_HALF },
  { x: LEVEL_RIGHT_STUMP_X, half: LEVEL_STUMP_CLEAR_HALF }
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
const PLANTS_UP = 110 + Hills.ROOM
const PLANTS_DOWN = 16
const PLANTS_GRAIN_SEED = 7743
//
// Where the ground keeps flat (half widths, level px): the trunks, the
// trampolines, the bomb trees (the stumps: LEVEL_STUMP_CLEAR_HALF).
//
const FLAT_HALF = { leftTree: 50, rightTree: 30, tramp: 40, bombTree: 26, eye: 50 }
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
  { x: 2450, segmentCount: 11, segmentLen: 26, prizeEye: true },
  { x: LEVEL_BACK_EYE_X, segmentCount: 4, segmentLen: 20, ownRoot: true }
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
 * bushes, hill and tunnel, its live clouds, bomb trees and water
 * flower): sheets drawn back to their originals' size,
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
  WaterFlowerPicture.release()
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
 *   rightTreeX, stumpX, rightStumpX (their trunks), ground {x1, x2} (the uneven stretch from the lake to the cave), groundAt (x) => the ground's top there, footAt (x) => its hills' line, on which all that is planted stands,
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
  const relief = GroundRelief.create({ x1: ground.x1 / scale, x2: ground.x2 / scale, flats, hills: layHills(toX, scale, lakeEnd, flowerX) })
  const footAt = x => groundY - GroundRelief.hillAt(relief, x / scale) * scale
  const footOn = x => ({ x: toX(x), y: footAt(toX(x)) })
  return {
    groundY,
    scale,
    ground,
    relief,
    flowerX,
    footAt,
    groundAt: x => groundY - GroundRelief.riseAt(relief, x / scale) * scale,
    isFree: x => isOff(flats, x, scale),
    isGrassy: x => isOff(grassless, x, scale),
    leftBranch: LeftTree.leftTreeBranch(footOn(LEVEL_LEFT_TREE_X), scale),
    rightBranch: ShoreTree.shoreTreeBranchOnCanvas(footOn(LEVEL_RIGHT_TREE_X), LEVEL_RIGHT_TREE_SCALE * scale),
    appleTreeX: toX(LEVEL_LEFT_TREE_X),
    rightTreeX: toX(LEVEL_RIGHT_TREE_X),
    stumpX: toX(LEVEL_STUMP_X),
    rightStumpX: toX(LEVEL_RIGHT_STUMP_X),
    bugHoleX: toX(LEVEL_BUG_HOLE_X),
    anthillX: toX(LEVEL_ANTHILL_X),
    caveX: toX(ForestCave.mouthLeftX(LEVEL_WORLD_W)),
    branchTrampX: toX(LEVEL_BRANCH_TRAMP_X),
    lake: { x1, x2Core, x2: lakeEnd, surfaceY: groundY + LAKE_SURFACE_DROP },
    eyeSpots: LEVEL_EYES.map(eye => ({ ...eye, x: toX(eye.x), groundY: footAt(toX(eye.x)) })),
    earTreeSpots: LEVEL_BOMB_TREE_XS.map(x => ({ x: toX(x), groundY: footAt(toX(x)) })),
    tramps: menuTrampSpots(toX, footAt, scale),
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
export function forestMenuBirdTrees({ groundY, footAt, scale, appleTreeX, rightTreeX }, width, height, earTrees, isFree) {
  const toX = menuWorldToScreenX(width, height)
  return [
    LeftTree.birdPerches({ x: appleTreeX, y: footAt(appleTreeX) }),
    ShoreTree.birdPerches({ x: rightTreeX, groundY: footAt(rightTreeX), scale: LEVEL_RIGHT_TREE_SCALE * scale }),
    ...BombTree.birdPerches(earTrees, isFree),
    ForestCave.birdPerches(LEVEL_WORLD_W, groundY).map(({ x, y }) => ({ x: toX(x), y }))
  ].map(tree => tree.filter(({ x }) => x > 0 && x < width)).filter(tree => tree.length)
}

/**
 * What the ants crawl over in the backdrop, as in the level: the stretches of the
 * ground either side of the burrow, and its places.
 * @param {Object} layout - forestMenuLayout()
 * @param {Array<{edge: Object|null}>} stones - The stones on its ground
 * @param {Object} earTrees - Its bomb trees (forest-bomb-tree.js)
 * @param {{ground: number, trees: number}} z - The draw z of the ants on the ground with all painted into it, and of those on the bomb trees
 * @param {Array<Object>} lived - The places of what lives in it: the anthill, the stalk-eyes, the water flower
 * @returns {{grounds: Array<{x1: number, x2: number}>, places: Array<Object>}}
 */
export function forestMenuAntWays({ ground, footAt, scale, appleTreeX, rightTreeX, stumpX, rightStumpX, bugHoleX }, stones, earTrees, z, lived) {
  const hole = AppleBug.holeClearSpan(bugHoleX)
  const stumps = [[Stump.LOOK.LEFT, stumpX], [Stump.LOOK.RIGHT, rightStumpX]].map(([look, x]) => ({ look, x, cut: Stump.cutOnCanvas(look, x, scale) }))
  return {
    grounds: [{ x1: ground.x1, x2: hole.x1 }, { x1: hole.x2, x2: ground.x2 }],
    places: [
      ...LeftTree.antPlaces({ x: appleTreeX, y: footAt(appleTreeX) }, z.ground, scale),
      ...ShoreTree.antPlaces({ x: rightTreeX, y: footAt(rightTreeX) }, LEVEL_RIGHT_TREE_SCALE * scale, z.ground),
      ...BombTree.antPlaces(earTrees, z.trees),
      ...stumps.filter(({ cut }) => cut).flatMap(({ look, x, cut }) => Stump.antPlaces(look, cut, footAt(x), z.ground, scale)),
      ...AntPlace.onStones(stones.map(({ edge }) => edge), z.ground),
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
 * @returns {Array<Object>} Pieces `{ canvas, x, y, part }` (one of PART); the rows of trees with `trees`, where birds may sit on them and their crowns (drawForestPictureTrees); the ground's with `stones`, the spans {x1, x2} its stones lie on; the plants' with `plants`, for their sway (forest-plant-sway.js)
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
    return { ...piece, part: PART[row.name.toUpperCase()], trees }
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
// over it, the ground rim (open over the lake) and the stones on it, the apple
// tree with its roots over the soil, then the shadows and roots of the
// ground plants (themselves on `rows`), the stumps with
// their greens. Returns the spans its stones lie on, with where the ants on them show.
//
function paintFrontScene(ctx, rows, width, height, layout, scale) {
  const { groundY, footAt, lake, ground, relief } = layout
  const rng = createSeededRandom(LAYOUT_SEED)
  paintSoil(ctx, width, height, layout, scale)
  cutSoilOverHills(ctx, width, layout)
  const toX = menuWorldToScreenX(width, height)
  const footOn = x => ({ x: toX(x), y: footAt(toX(x)) })
  paintCave(ctx, width, groundY, toX, scale)
  const mouth = { x1: toX(ForestCave.mouthLeftX(LEVEL_WORLD_W)), x2: toX(ForestCave.rockX(LEVEL_WORLD_W)) }
  const originX = toX(0)
  const levelHills = { from: relief.hills.from - originX / scale, heights: relief.hills.heights }
  paintForestFloorHill(ctx, mouth.x2, groundY, scale, { x1: ForestCave.rockX(LEVEL_WORLD_W), edgeX: Math.max(LEVEL_WORLD_W, (width - originX) / scale), hills: levelHills })
  const rimColors = forestFloorPainterColors().rim
  ctx.save()
  ctx.translate(0, groundY)
  ctx.scale(scale, scale)
  lake.x1 > 0 && drawGroundRimToCanvas(ctx, { x1: 0, x2: lake.x1 / scale, floorY: 0, rng, colors: rimColors })
  GroundRelief.paint(ctx, relief, ground.x1 / scale, ground.x2 / scale, 0, { x: -MENU_WORLD_X0, y: -LEVEL_FLOOR_Y })
  drawGroundRimToCanvas(ctx, { x1: ground.x1 / scale, x2: ground.x2 / scale, floorY: 0, riseAt: x => GroundRelief.riseAt(relief, x), rng, colors: rimColors })
  ctx.restore()
  const stones = paintGroundStones(ctx, toX, layout, scale)
  const edges = stones.map(({ edge }) => edge)
  const bare = AntPlace.paintAt(ctx, edges)
  const room = { shut: [{ x1: lake.x1, y1: groundY, x2: lake.x2, y2: groundY + LAKE_ROOTS_UNDER * scale }] }
  rows.low.plants.push(...paintAtFoot(rows.low, footOn(LEVEL_LEFT_TREE_X), layout, (foot, low) => LeftTree.drawLeftTreeToCanvas(ctx, foot, scale, room, low, [WaterFlower.clearSpan(layout.flowerX), AppleBug.holeClearSpan(layout.bugHoleX)])))
  rows.low.plants.push(...paintAtFoot(rows.low, footOn(LEVEL_RIGHT_TREE_X), layout, (foot, low) => ShoreTree.drawShoreTreeToCanvas(ctx, foot, LEVEL_RIGHT_TREE_SCALE * scale, scale, low)))
  rows.low.plants.push(...paintAtFoot(rows.low, footOn(LEVEL_STUMP_X), layout, (foot, low) => Stump.paintOnCanvas(ctx, Stump.LOOK.LEFT, foot, scale, low)))
  const bombTree = footOn(Math.max(...LEVEL_BOMB_TREE_XS))
  const shut = ROOTS_OFF_BOMB_TREE.map(box => ({ x1: bombTree.x + box.x1 * scale, y1: bombTree.y + box.y1 * scale, x2: bombTree.x + box.x2 * scale, y2: bombTree.y + box.y2 * scale }))
  rows.low.plants.push(...paintAtFoot(rows.low, footOn(LEVEL_RIGHT_STUMP_X), layout, (foot, low) => Stump.paintOnCanvas(ctx, Stump.LOOK.RIGHT, foot, scale, low, shut)))
  paintGroundPlants(ctx, rows, rng, width, layout, stones, toX, scale)
  AntPlace.hidePaintedOver(ctx, edges, bare)
  return stones
}
//
// Paints what stands on the hills with greens at its foot, those on the plants' layer brought to its height.
//
function paintAtFoot({ ctx }, foot, { groundY, scale }, paint) {
  ctx.save()
  ctx.translate(0, (foot.y - groundY) / scale)
  const plants = paint(foot, ctx)
  ctx.restore()
  return plants
}
//
// The level's hills, where the backdrop has what stands on them.
//
function layHills(toX, scale, lakeEnd, flowerX) {
  const at = x => toX(x) / scale
  const hole = AppleBug.holeClearSpan(toX(LEVEL_BUG_HOLE_X))
  const anthillX = at(LEVEL_ANTHILL_X)
  return Hills.ofForest({
    lakeX2: lakeEnd / scale,
    flowerX: flowerX / scale,
    leftTreeX: at(LEVEL_LEFT_TREE_X),
    burrow: { x1: hole.x1 / scale, x2: hole.x2 / scale },
    leftTrampX: at(LEVEL_BRANCH_TRAMP_X),
    stumpX: at(LEVEL_STUMP_X),
    rightTreeX: at(LEVEL_RIGHT_TREE_X),
    eyeXs: LEVEL_EYES.map(eye => eye.x).filter(x => x !== LEVEL_BACK_EYE_X).map(at),
    trampX: at(LEVEL_RIGHT_TRAMP_X),
    anthill: { x1: anthillX - LEVEL_ANTHILL_CLEAR_HALF, x2: anthillX + LEVEL_ANTHILL_CLEAR_HALF },
    backEyeX: at(LEVEL_BACK_EYE_X),
    rightStumpX: at(LEVEL_RIGHT_STUMP_X),
    mouthX: at(ForestCave.mouthLeftX(LEVEL_WORLD_W)),
    bank: { x1: at(ForestCave.rockX(LEVEL_WORLD_W)), x2: at(LEVEL_WORLD_W) },
    past: at(LEVEL_LEFT_TREE_X) - LEVEL_LEFT_TREE_X
  }, Hills.ROOM - GroundRelief.MOST)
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
    at(LEVEL_RIGHT_STUMP_X, LEVEL_STUMP_CLEAR_HALF),
    ...LEVEL_TRAMPS.map(tramp => at(tramp.x, FLAT_HALF.tramp)),
    ...LEVEL_BOMB_TREE_XS.map(x => at(x, FLAT_HALF.bombTree)),
    ...LEVEL_EYES.map(eye => at(eye.x, FLAT_HALF.eye)),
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
// on to the screen's right edge.
//
function paintCave(ctx, width, groundY, toX, scale) {
  const edgeX = ForestCave.originX(LEVEL_WORLD_W)
  const x = toX(edgeX)
  if (x + (ForestCave.hollowSpan(LEVEL_WORLD_W).x1 - edgeX) * scale > width) return
  ctx.save()
  ctx.translate(x, groundY)
  ctx.scale(scale, scale)
  ForestCave.paintStill(ctx, Math.max(0, (width - x) / scale), { x: edgeX, y: LEVEL_FLOOR_Y })
  ctx.restore()
}
//
// The level's soil at the menu's scale, from the backdrop's left edge on.
//
function paintSoil(ctx, width, height, { groundY, ground, relief }, scale) {
  ctx.save()
  ctx.translate(0, groundY)
  ctx.scale(scale, scale)
  ctx.save()
  ctx.translate(-MENU_WORLD_X0, -LEVEL_FLOOR_Y)
  Soil.paint(ctx, { x1: MENU_WORLD_X0, y1: LEVEL_FLOOR_Y - Hills.ROOM, x2: MENU_WORLD_X0 + width / scale, y2: LEVEL_FLOOR_Y + (height - groundY) / scale })
  ctx.restore()
  const lineAt = x => -GroundRelief.hillAt(relief, x)
  Topsoil.paint(ctx, { x1: ground.x1 / scale, x2: ground.x2 / scale, lineAt })
  Topsoil.paint(ctx, { x1: menuWorldToScreenX(width, height)(ForestCave.rockX(LEVEL_WORLD_W)) / scale, x2: width / scale, lineAt })
  ctx.restore()
  Soil.release()
}
//
// The soil is there up to the hills' line only.
//
function cutSoilOverHills(ctx, width, { footAt }) {
  for (let x = 0; x < width; x++) ctx.clearRect(x, 0, 1, footAt(x))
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
// One full-width parallax row, then the level's finish for it: its depth blur and
// grade (contrast / saturation pulled toward the hued haze, little or no
// grain).
//
function paintParallaxRow(row, width, height, groundY, scale) {
  const room = newCanvas(width + PARALLAX_ROOM * 2, height + PARALLAX_ROOM)
  const ctx = room.getContext('2d', { willReadFrequently: true })
  ctx.translate(PARALLAX_ROOM, PARALLAX_ROOM)
  const trees = WoodRow.paint(ctx, row.name, { x1: -PARALLAX_ROOM, x2: width + PARALLAX_ROOM, floorY: groundY, top: -PARALLAX_ROOM, bottom: height, every: row.every, scale, bushColorAt: menuFarBushColor })
  applyParallaxPostFxToContext(ctx, room.width, room.height, {
    blurRadius: forestDepthBlurRadiusPx(row.depth),
    grade: FOREST_LAYER_GRADE[row.name],
    grainSeedOffset: PARALLAX_GRAIN_SEED + row.seed
  })
  const canvas = newCanvas(width, height)
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(room, -PARALLAX_ROOM, -PARALLAX_ROOM)
  releaseCanvas(room)
  return { canvas, trees }
}
function menuFarBushColor() {
  return forestRgb(FOREST_PAL.farBush.menu)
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
  const spans = []
  const edges = []
  scatterStones(forestGroundStones(), x1, x2, GROUND_STONE_STEP, rng)
    .forEach(spot => spans.push(paintGroundStone(ctx, groundStoneSizing(spot, rng), rng, toX, layout, scale, edges)))
  scatterStones(forestBareStones(), x1, x2, PEBBLE_STEP, rng)
    .forEach(spot => paintGroundStone(ctx, pebbleSizing(spot, rng), rng, toX, layout, scale, edges))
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
function paintGroundStone(ctx, spot, rng, toX, { groundY, footAt, relief }, scale, edges) {
  const stone = bakeForestGroundStone(spot.stone, rng, STONE_GRAIN_SEED + Math.round(spot.x), spot.sizeMul)
  const { canvas, x: left, y: top } = GroundRelief.lay(relief, stone, toX(spot.x) / scale, spot.sink, 0)
  const w = canvas.width * scale
  const x = left * scale
  const y = groundY + top * scale
  ctx.drawImage(canvas, x, y, w, canvas.height * scale)
  AntPlace.layOver(edges, canvas, x, y, scale)
  const edge = AntPlace.edgeOf(AntPlace.stoneLine(canvas, x, y, footAt(toX(spot.x)), scale))
  edges.push(edge)
  releaseCanvas(stone)
  releaseCanvas(canvas)
  return { x1: x, x2: x + w, edge }
}
//
// Plants and mushrooms at their spots, then small plants thickening toward
// the edges, on the uneven ground (level px on `rows`, their shadows and roots
// on the ground itself); nothing grows on the lake, in the cave or where the
// layout is not free, nothing small on a stone.
//
function paintGroundPlants(ctx, rows, rng, width, layout, stones, toX, scale) {
  const { groundY, footAt, groundAt, ground, isFree } = layout
  const shadow = forestContactShadowRgb()
  const rooted = [[Stump.LOOK.LEFT, LEVEL_STUMP_X], [Stump.LOOK.RIGHT, LEVEL_RIGHT_STUMP_X]]
    .flatMap(([look, x]) => Stump.rootedPlants(look).map(plant => ({ x: toX(x) + plant.x * scale, size: plant.size * scale })))
  const isOpen = x => x < ground.x2 && (x < layout.lake.x1 || x > layout.lake.x2) && isFree(x)
  const footOf = x => (isOpen(x) ? forestMenuFoot(layout, stones, x) : null)
  const spotOf = x => ({ x: x / scale, baseY: (groundAt(x) - groundY) / scale, rng })
  FERN_SPOTS.map(toX).filter(isOpen).forEach(x => {
    const size = FERN_SIZE_MIN + rng() * FERN_SIZE_RANGE
    paintForestContactShadow(ctx, x, groundAt(x), size * 0.42 * scale, CONTACT_SHADOW_RY * scale, shadow)
    growOn(size > SMALL_PLANT_MAX_H ? rows.tall : rows.low, drawForestPlant, { ...spotOf(x), size })
    rooted.push({ x, size: size * scale })
  })
  menuTrampSpots(toX, footAt, scale).forEach(t => paintForestContactShadow(ctx, t.x, t.footY, t.width * 0.45, CONTACT_SHADOW_RY, shadow))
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
function menuTrampSpots(toX, footAt, scale) {
  return LEVEL_TRAMPS.map(t => ({
    x: toX(t.x),
    footY: footAt(toX(t.x)) + TRAMP_MUSHROOM_SINK * scale,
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
// box (looked for from its sides in) — one pixel read per bake. Null canvas when nothing is there.
//
function cropToContent(canvas) {
  const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data
  const { width, height } = canvas
  let minY = 0
  while (minY < height && inkFrom(data, minY * width, width, 1) === width) minY++
  if (minY === height) return { canvas: null, x: 0, y: 0 }
  let maxY = height - 1
  while (inkFrom(data, maxY * width, width, 1) === width) maxY--
  let minX = width
  let right = width
  for (let y = minY; y <= maxY; y++) {
    minX = inkFrom(data, y * width, minX, 1)
    right = inkFrom(data, (y + 1) * width - 1, right, -1)
  }
  const maxX = width - 1 - right
  const out = newCanvas(maxX - minX + 1, maxY - minY + 1)
  out.getContext('2d').drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height)
  return { canvas: out, x: minX, y: minY }
}
//
// How many clear pixels lie before the first painted one, `most` at the most, from the pixel `at` on by `step`.
//
function inkFrom(data, at, most, step) {
  let n = 0
  while (n < most && data[(at + n * step) * RGBA_STRIDE + 3] === 0) n++
  return n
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
