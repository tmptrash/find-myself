//
// Background for the `ready` and `menu` scenes, composed at preload time
// on one off-screen canvas from the forest level's own pictures: its trees
// (trees_far.png / trees_mid.png) in three night-tinted rows framing the
// screen, the ground stones (stones.png) and mushrooms (mushrooms.png) on
// the ground line, the buried stones (stones_ground.png) in the soil, plus
// procedural roots under the front trees and the moon.
//
// Composition philosophy:
//   - The sky uses the exact `ready` scene backdrop colour so the baked
//     image bleeds seamlessly into the page chrome; the soil under the ground
//     line is layered, each stratum its own colour.
//   - Three tree rows per side, farther rows tinted more towards the night
//     sky, frame the empty central UI zone.
//   - Each front-row tree owns its own underground roots, generated with
//     the shared root algorithm (`grow-tree-root.js`), curling toward the
//     centre as they descend.
//   - Centre stays clean: trees, stones and mushrooms keep out of the
//     central UI zone.
//   - Grass, fireflies and clouds are NOT baked here. The `ready` scene
//     draws them as animated overlays on top of this static base.
//
import { CFG } from '../cfg.js'
import { parseHex, shuffledCopy } from './helper.js'
import { drawMoonToCanvas } from './draw-moon.js'
import { TREE_SHEET, loadForestPictureTrees, drawForestPictureTrees } from '../sections/forest/utils/forest-picture-trees.js'
import { loadForestStones, forestGroundStones, forestBuriedStones } from '../sections/forest/utils/forest-stones.js'
import { loadForestMushrooms, drawForestMushroom } from '../sections/forest/utils/forest-mushrooms.js'
import { BUSH_SHEET, loadForestPictureBushes, drawForestPictureBushes } from '../sections/forest/utils/forest-picture-bushes.js'
import { loadForestPlants, drawForestPlant } from '../sections/forest/utils/forest-plants.js'
import { paintLayeredEarthBand } from '../sections/forest/utils/forest-earth-band.js'
import { FOREST_LAYER_GRADE, applyParallaxPostFxToContext } from '../sections/forest/utils/forest-parallax-grain.js'
import { forestDepthBlurRadiusPx } from '../sections/forest/utils/forest-focus-depth.js'
import { forestFloorPainterColors } from '../sections/forest/components/forest-floor.js'
import { drawGroundRimToCanvas, drawMossToCanvas } from './draw-ground-rim.js'
import * as ReadyRoots from './ready-roots.js'
//
// Canvas matches the live kaplay viewport (native window resolution) so the
// sprite needs no stretching when drawn full-screen. These start out at the
// design reference size and are reassigned by recomputeMenuBgLayout() once
// the real k.width()/k.height() are known — every value derived from them
// below is declared `let` for the same reason and updated by that function.
//
let CANVAS_W = CFG.visual.screen.width
let CANVAS_H = CFG.visual.screen.height
//
// Ground line at ≈ 66% from the top (cut line of the layers standing on it,
// under the ragged rim). Sky lives above, soil
// below.
//
let GROUND_Y = Math.round(CANVAS_H * 0.66)
const HORIZON_LINE_HEIGHT = 3
//
// Sky and underground fills default to the exact `ready` scene backdrop
// colour so the canvas image bleeds seamlessly into the surrounding page
// chrome. Scenes with a different backdrop (the menu) pass their own fill
// hex, so the blend stays equal to the scene background.
//
const DEFAULT_BG_FILL_HEX = CFG.visual.colors.ready.background
//
// Exported so the `ready` scene can position its animated overlays
// (grass at the strip, fireflies under the tree canopy, clouds in the
// upper sky) against the exact same horizon used by this baked image.
//
export let MENU_BG_GROUND_Y = GROUND_Y
export let MENU_BG_CANVAS_W = CANVAS_W
export let MENU_BG_CANVAS_H = CANVAS_H
//
// Central UI keep-out zone (half-width). Trees never spawn inside it
// and stones / mushrooms are excluded from it too. Measured from the
// canvas horizontal centre.
//
//
// Wide enough to clear the full footprint of the centred monster
// illustration drawn by `ready.js`. Keeps trees, stones and mushrooms
// from sprouting under the monster.
//
const CENTER_KEEPOUT_HALF = 400
let CENTER_X = Math.round(CANVAS_W / 2)
//
// Tree rows back to front, like the forest level's parallax: a far row of
// small, dense, hazy trees (the far sheet), then rows of fewer, taller and
// sharper ones; the near rows have the level's hedges at their feet. Per
// row: the tree sheet, the picture's scale at REF_HEIGHT (more on a taller
// screen), the gap between trees (px at REF_HEIGHT), its depth tier (blur
// and grade, as in the level), the hedge sheet and scale, and how far the
// row is tinted towards the night sky.
//
// On each side the trees run from the screen edge towards the middle and
// shrink as they go (to TREE_TAPER of their size at the inner end), ending
// TREE_CLEAR_HALF px short of the centre so none stands before the eye.
//
const REF_HEIGHT = 1000
const TREE_ROWS = [
  { sheet: TREE_SHEET.FAR, scale: 0.36, gap: 60, tier: 'background', grade: 'far', night: 0.55 },
  { sheet: TREE_SHEET.MID, scale: 0.62, gap: 140, tier: 'midground', grade: 'mid', night: 0.38, bushSheet: BUSH_SHEET.MID, bushScale: 0.5 },
  { sheet: TREE_SHEET.MID, scale: 1.05, gap: 300, tier: 'nearground', grade: 'near', night: 0.2, bushSheet: BUSH_SHEET.NEAR, bushScale: 0.34 }
]
const TREE_SINK = 4
//
// The level's depth blur reads too soft on the ready screen's still rows:
// each row takes READY_BLUR_SHARE of its tier's blur.
//
const READY_BLUR_SHARE = 0.45
const TREE_JITTER = 0.35
const TREE_TAPER = 0.4
const TREE_CLEAR_HALF = 290
const TREE_EDGE_START = -20
const FRONT_ROW = TREE_ROWS.length - 1
//
// Ground decor from the forest's pictures, out of the central zone:
// STONE_COUNT ground stones (pulled towards the screen edges by
// STONE_EDGE_BIAS), PLANT_COUNT ferns and
// plants (PLANT_H_MIN..+RANGE tall) and MUSHROOM_COUNT mushrooms
// (MUSHROOM_H_MIN..+RANGE tall), all tinted DECOR_NIGHT towards the sky;
// BURIED_COUNT buried stones in the soil a little darker (BURIED_NIGHT),
// between BURIED_TOP and BURIED_BOTTOM px under the ground line. The soil
// itself is the level's layered earth in the scene's own strata (opts.soil).
//
// No two stones of a row are the same picture (each row deals its
// pictures from a shuffled deck), and a stone grows with its distance from
// the centre: from *_SCALE_NEAR of its sheet size at the edge of the
// central zone to *_SCALE_FAR at the screen edge, so the scenery frames
// the middle with its biggest stones outermost.
//
const STONE_COUNT = 6
const STONE_SCALE_NEAR = 0.18
const STONE_SCALE_FAR = 0.42
const STONE_SINK = 4
const STONE_EDGE_MARGIN = 140
//
// On the right the ground stones keep STONE_RIGHT_IN px further in from
// the edge: the biggest of them (the outermost) stood where the ready
// screen's hero stops to look back, in front of him.
//
const STONE_RIGHT_IN = 80
const STONE_EDGE_BIAS = 2.5
const MUSHROOM_COUNT = 9
const MUSHROOM_H_MIN = 30
const MUSHROOM_H_RANGE = 18
const MUSHROOM_EDGE_MARGIN = 200
const MUSHROOM_GAP = 18
const PLANT_COUNT = 10
const PLANT_H_MIN = 36
const PLANT_H_RANGE = 22
const PLANT_EDGE_MARGIN = 60
const PLANT_GAP = 22
const DECOR_NIGHT = 0.22
const RIM_NIGHT = 0.12
const RIM_SCALE = 2
//
// Moss along the whole ground line over the decor's feet (paintFrontMoss):
// as the rim's moss at the middle, MOSS_EDGE_GROW times as big at either
// edge (growing as the MOSS_EDGE_POW power of the way out there).
//
const MOSS_EDGE_GROW = 1.8
const MOSS_EDGE_POW = 1.4
const HALF_W = 0.5
//
// Its moss and litter cushions (and twigs) sink into the rim's dark soil
// lip by design, which reads as soil here: they are painted apart and laid
// CUSHION_LIFT rim px higher, their bottoms on the lip's top.
//
const CUSHION_LIFT = 3
//
// Roots of the trees, hedge bushes and plants (ready-roots.js), painted row
// by row in that row's bark colour and finished as its trees are (the row's
// grade and night tint): the farther, the darker and paler. The roots under
// the plants (PLANT_ROOT_HEIGHT of a plant's height, as wide as its
// footprint PLANT_ROOT_WIDTH of its height) belong to the front row.
//
const PLANT_ROOT_WIDTH = 0.5
//
// The ground a creature walks (opts.walk: the ready screen's newt): the
// top of the ground rim, the ground stones and the moss over their feet —
// not the plants, the mushrooms or the trees, which it passes in front
// of — read once off those layers, alone, as they are painted: in each
// column the highest pixel at least WALK_ALPHA opaque between WALK_UP px
// over the ground line and WALK_DOWN px under it (the ground line where
// there is none).
//
const WALK_UP = 200
const WALK_DOWN = 20
const WALK_ALPHA = 128
//
// With the walked ground read, a ground stone standing more than
// BIG_STONE_H px (at the reference height) over the ground line is big:
// it goes onto its own layer (`over`, the moss over its foot with it), in
// front of what walks the ground, and the walked ground passes behind it —
// only the smaller stones are climbed.
//
const BIG_STONE_H = 22
const SOLID_PASSES = 3
const ALPHA = 3
const RGBA = 4
const BURIED_COUNT = 12
const BURIED_SCALE_NEAR = 0.2
const BURIED_SCALE_FAR = 0.45
const BURIED_TOP = 40
const BURIED_BOTTOM = 30
const BURIED_EDGE_MARGIN = 40
const BURIED_NIGHT = 0.3
//
// A buried stone shows only BURIED_SHOW of itself over the soil: the rest
// is its stratum's own colour, so it lies in the soil and does not stand
// out of it.
//
const BURIED_SHOW = 0.65
//
// Moon — drawn by the shared moon primitive (`draw-moon.js`).
// Anchored to the top-right corner by a FIXED pixel margin (not a ratio of
// CANVAS_W/H) so it sits the same distance from the corner at any
// resolution, per the side-decoration rule below.
//
const MOON_MARGIN_RIGHT = 220
const MOON_MARGIN_TOP = 220
//
// On a canvas taller than wide (a phone held upright) the moon hangs this
// much lower, clear of the title centred above it.
//
const UPRIGHT_MOON_DROP = 110
let MOON_CENTER_X = CANVAS_W - MOON_MARGIN_RIGHT
let MOON_CENTER_Y = MOON_MARGIN_TOP
const MOON_RADIUS = 72
const MOON_GLOW_RADIUS = 42
//
// Wide smooth radial-gradient halo painted BEHIND the moon body.
// Uses canvas2D `createRadialGradient` so the falloff is a single
// continuous gradient (no visible rings). Reaches `MOON_HALO_RADIUS`
// past the moon edge with an inner / mid / outer alpha curve.
//
const MOON_HALO_RADIUS = 40
const MOON_HALO_INNER_ALPHA = 0.55
const MOON_HALO_MID_ALPHA = 0.22
const MOON_HALO_MID_STOP = 0.35
const MOON_HALO_COLOR_R = 244
const MOON_HALO_COLOR_G = 200
const MOON_HALO_COLOR_B = 140
//
// Exported so the `ready` scene can keep its animated overlays
// (fireflies, twinkling stars) clear of the moon's halo.
//
export let MENU_BG_MOON_CENTER_X = MOON_CENTER_X
export let MENU_BG_MOON_CENTER_Y = MOON_CENTER_Y
export const MENU_BG_MOON_HALO_KEEPOUT = MOON_RADIUS + MOON_HALO_RADIUS
//
// pickXAvoiding retry budget — generous so the placement loop has a
// real chance to find a slot inside the constrained left/right bands.
//
const PLACEMENT_MAX_ATTEMPTS = 80

/**
 * Waits for the forest pictures the background paints (trees, hedges,
 * plants, ground and buried stones, mushrooms; once per page). Call before
 * generateMenuBackgroundLayers().
 * @returns {Promise<void>}
 */
export async function loadMenuBackgroundArt() {
  await Promise.all([loadForestPictureTrees(), loadForestPictureBushes(), loadForestPlants(), loadForestStones(), loadForestMushrooms()])
}

/**
 * Recomputes every resolution-derived layout value from the live kaplay
 * viewport. Must be called before generateMenuBackgroundLayers() (and before
 * any caller reads the MENU_BG_* exports) whenever the canvas/window size is
 * known — `ready` calls this first, mirroring Forest's
 * recomputeForestScreenLayout() pattern. Side decoration (tree clusters, rocks,
 * mushrooms) keeps its fixed pixel margin from each edge, so the clusters sit
 * closer together on a smaller window and farther apart on a larger one; the
 * moon keeps a fixed pixel margin from the top-right corner instead, so it
 * never drifts with the window size the way a ratio-based position would.
 * @param {number} width - Current k.width()
 * @param {number} height - Current k.height()
 */
export function recomputeMenuBgLayout(width, height) {
  CANVAS_W = Math.round(width)
  CANVAS_H = Math.round(height)
  GROUND_Y = Math.round(CANVAS_H * 0.66)
  CENTER_X = Math.round(CANVAS_W / 2)
  MOON_CENTER_X = CANVAS_W - MOON_MARGIN_RIGHT
  MOON_CENTER_Y = MOON_MARGIN_TOP + (CANVAS_H > CANVAS_W ? UPRIGHT_MOON_DROP : 0)
  MENU_BG_GROUND_Y = GROUND_Y
  MENU_BG_CANVAS_W = CANVAS_W
  MENU_BG_CANVAS_H = CANVAS_H
  MENU_BG_MOON_CENTER_X = MOON_CENTER_X
  MENU_BG_MOON_CENTER_Y = MOON_CENTER_Y
}

/**
 * Generates the procedural ready background in canvases a scene can grade
 * apart: what is behind the front row of trees (sky, moon, the far rows),
 * the layered soil with its buried stones, the front plane (the front row,
 * the ground rim and the decor standing on it) and the roots of the back
 * rows and of the front one.
 *
 * @param {string} [bgFillHex] - Sky/underground fill colour
 * @param {Object} [opts]
 * @param {boolean} [opts.skipMoon=false] - Leave the moon out
 * @param {boolean} [opts.clearSky=false] - Leave the sky transparent (the caller draws the sky,
 *   stars and moon behind the scenery)
 * @param {Array<number>} [opts.treeNight] - How far each tree row (back to front) is tinted toward
 *   the fill colour, 0 … 1; the rows' own shares when left out
 * @param {boolean} [opts.sharpTrees=false] - No depth blur on the tree rows (they stay as sharp as
 *   the pictures are)
 * @param {Array<number>} [opts.treeGap] - Each tree row's gap between trees times this (back to
 *   front; under 1: more trees); 1 when left out
 * @param {{scale: number, gap: number, night: number}} [opts.backTrees] - One more row of the far
 *   trees behind all the others: its picture scale and gap (as TREE_ROWS) and its tint toward the
 *   fill colour
 * @param {Array<{color: string, edge: string, frac?: number}>} opts.soil - The soil's strata, top to bottom: fill, the line along its top (CSS hex), its share of the band (the last fills the rest)
 * @param {{color: string, share: number}} opts.deep - What the soil and its buried stones sink toward with depth (CSS hex) and how far of the way at the canvas's bottom
 * @param {boolean} [opts.walk=false] - Read the ground a creature walks off it too (see WALK_UP), the big ground stones apart (see BIG_STONE_H)
 * @returns {{back: HTMLCanvasElement, soil: HTMLCanvasElement, front: HTMLCanvasElement, roots: {back: HTMLCanvasElement, front: HTMLCanvasElement}, over: HTMLCanvasElement|null, ground: Float32Array|null}} The
 *   layers; the roots under the trees, hedges and plants, those of the back
 *   rows and those of the front one, to lay over the soil; the big ground
 *   stones' own layer, in front of what walks the ground (null unless
 *   opts.walk); the ground's Y in each column of the canvas (null unless
 *   opts.walk)
 */
export function generateMenuBackgroundLayers(bgFillHex = DEFAULT_BG_FILL_HEX, opts = {}) {
  const skipMoon = opts.skipMoon === true
  const [bgFillR, bgFillG, bgFillB] = parseHex(bgFillHex)
  const back = newLayer()
  const ctx = back.getContext('2d')
  const front = newLayer()
  const fctx = front.getContext('2d')
  const night = { r: bgFillR, g: bgFillG, b: bgFillB }
  const s = CANVAS_H / REF_HEIGHT
  //
  // Composition order: sky/moon and the far tree rows; the layered soil and
  // its buried stones on their own canvas; then on the front plane the front
  // row, the level's ragged ground rim, ground decor standing on it, and
  // moss over the decor's feet along the whole ground line.
  //
  // Grass, fireflies and clouds are intentionally NOT painted here — the
  // `ready` scene renders them as animated overlays.
  //
  opts.clearSky || drawSky(ctx, bgFillR, bgFillG, bgFillB)
  !skipMoon && drawMenuMoon(ctx)
  const rowNight = opts.treeNight ?? TREE_ROWS.map(row => row.night)
  const blur = opts.sharpTrees === true ? 0 : READY_BLUR_SHARE
  const rows = TREE_ROWS.map((row, i) => ({ ...row, gap: row.gap * (opts.treeGap?.[i] ?? 1) }))
  //
  // What each row stands on the ground line, far to near, with how the row
  // is finished: its roots are painted so too.
  //
  const farRows = opts.backTrees ? [{ ...TREE_ROWS[0], scale: opts.backTrees.scale, gap: opts.backTrees.gap, night: opts.backTrees.night }] : []
  const stood = [
    ...farRows.map(row => ({ grade: row.grade, amount: row.night, plants: paintTreeRow(ctx, row, s, night, row.night, blur) })),
    ...rows.slice(0, FRONT_ROW).map((row, i) => ({ grade: row.grade, amount: rowNight[i], plants: paintTreeRow(ctx, row, s, night, rowNight[i], blur) }))
  ]
  const soil = newLayer()
  const sctx = soil.getContext('2d')
  paintSoil(sctx, opts.soil)
  paintBuriedStones(sctx, s, night)
  sinkWithDepth(sctx, opts.deep)
  const near = { grade: rows[FRONT_ROW].grade, amount: rowNight[FRONT_ROW], plants: paintTreeRow(fctx, rows[FRONT_ROW], s, night, rowNight[FRONT_ROW], blur) }
  const walk = opts.walk === true ? newBand() : null
  const over = walk && newLayer()
  paintGroundRim(fctx, night, walk)
  near.plants.push(...paintGroundDecor(fctx, s, night, walk, over))
  paintFrontMoss(fctx, night, walk, over)
  const roots = { back: paintRoots(stood, night), front: paintRoots([near], night) }
  return { back, soil, front, roots, over, ground: walk && groundOf(walk) }
}

function drawSky(ctx, fillR, fillG, fillB) {
  //
  // Solid backdrop-tone sky across the entire canvas. The underground band
  // gets repainted on top of the lower portion further down in the pipeline.
  //
  ctx.fillStyle = `rgb(${fillR}, ${fillG}, ${fillB})`
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
}
//
// The layered soil under the ground line (opts.soil), its seams rolling as
// the forest level's, but soft: jagged, lined, they read as a wave form.
//
function paintSoil(ctx, strata) {
  const layers = strata.map(stratum => ({ rgb: toRgb(stratum.color), edge: stratum.edge, frac: stratum.frac, soft: true }))
  paintLayeredEarthBand(ctx, layers, 0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y)
}
//
// What is painted under the ground line sunk toward the deep's colour, the
// deeper the more (none at the ground line).
//
function sinkWithDepth(ctx, deep) {
  const [r, g, b] = parseHex(deep.color)
  const fade = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H)
  fade.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
  fade.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${deep.share})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = fade
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y)
  ctx.globalCompositeOperation = 'source-over'
}
function toRgb(hex) {
  const [r, g, b] = parseHex(hex)
  return { r, g, b }
}
//
// The forest level's ragged ground rim (soil lip, lumps, moss and litter
// patches, twigs) along the whole ground line, painted RIM_SCALE times
// larger (it reads at the backdrop's size), its cushions raised onto the lip
// (CUSHION_LIFT) with their ends tapered down onto it, tinted towards the
// night.
//
function paintGroundRim(ctx, night, walk) {
  const layer = newLayer()
  const lctx = layer.getContext('2d')
  const cushions = newLayer()
  const cctx = cushions.getContext('2d')
  lctx.scale(RIM_SCALE, RIM_SCALE)
  cctx.scale(RIM_SCALE, RIM_SCALE)
  drawGroundRimToCanvas(lctx, {
    x1: 0,
    x2: CANVAS_W / RIM_SCALE,
    floorY: GROUND_Y / RIM_SCALE,
    rng: Math.random,
    colors: forestFloorPainterColors().rim,
    parts: { cushions: cctx, twigs: cctx },
    taper: true
  })
  lctx.setTransform(1, 0, 0, 1, 0, 0)
  lctx.drawImage(cushions, 0, -CUSHION_LIFT * RIM_SCALE)
  cushions.width = 0
  cushions.height = 0
  walk && stampWalk(walk, layer)
  composeTinted(ctx, layer, night, RIM_NIGHT)
}
/**
 * Draws the menu / ready moon (wide halo + L3 disc) at its fixed canvas
 * position. Used by the baked background and by the ready-scene moon
 * overlay that sits above the twinkling stars.
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawMenuMoon(ctx) {
  //
  // Wide smooth radial-gradient halo painted FIRST so the moon body
  // (drawn below by `drawMoonToCanvas`) overlaps and tops it. Using
  // `createRadialGradient` gives a perfectly continuous falloff — no
  // visible rings around the disc — at any opacity the sprite is
  // later drawn with.
  //
  const haloOuterR = MOON_RADIUS + MOON_HALO_RADIUS
  const grad = ctx.createRadialGradient(
    MOON_CENTER_X, MOON_CENTER_Y, MOON_RADIUS * 0.6,
    MOON_CENTER_X, MOON_CENTER_Y, haloOuterR
  )
  grad.addColorStop(0, `rgba(${MOON_HALO_COLOR_R}, ${MOON_HALO_COLOR_G}, ${MOON_HALO_COLOR_B}, ${MOON_HALO_INNER_ALPHA})`)
  grad.addColorStop(MOON_HALO_MID_STOP, `rgba(${MOON_HALO_COLOR_R}, ${MOON_HALO_COLOR_G}, ${MOON_HALO_COLOR_B}, ${MOON_HALO_MID_ALPHA})`)
  grad.addColorStop(1, `rgba(${MOON_HALO_COLOR_R}, ${MOON_HALO_COLOR_G}, ${MOON_HALO_COLOR_B}, 0)`)
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(MOON_CENTER_X, MOON_CENTER_Y, haloOuterR, 0, Math.PI * 2)
  ctx.fill()
  //
  // Moon body + built-in halo, drawn by the shared moon primitive.
  //
  drawMoonToCanvas(ctx, {
    cx: MOON_CENTER_X,
    cy: MOON_CENTER_Y,
    radius: MOON_RADIUS,
    glowRadius: MOON_GLOW_RADIUS
  })
}
//
// One row of the forest's tree pictures on both sides, each tree smaller
// the nearer it stands to the middle, the row's hedges at their feet, then
// the level's depth finish for the row (`blur` of its tier's blur, and its
// grade) and the night tint (`amount` of the way to the night colour).
// Returns what it stood on the ground line (trees and bushes, for their roots).
//
function paintTreeRow(ctx, row, s, night, amount, blur) {
  const layer = newLayer()
  const lctx = layer.getContext('2d')
  const inner = CENTER_X - TREE_CLEAR_HALF
  const span = inner - TREE_EDGE_START
  const gap = row.gap * s
  const planted = []
  for (let d = TREE_EDGE_START; d < inner; d += gap * (1 + (Math.random() - 0.5) * TREE_JITTER)) {
    const scale = row.scale * s * (1 - (1 - TREE_TAPER) * (d - TREE_EDGE_START) / span)
    planted.push(...drawForestPictureTrees(lctx, row.sheet, [d], GROUND_Y + TREE_SINK, scale).map(tree => ({ kind: ReadyRoots.KIND.TREE, ...tree })))
    planted.push(...drawForestPictureTrees(lctx, row.sheet, [CANVAS_W - d], GROUND_Y + TREE_SINK, scale).map(tree => ({ kind: ReadyRoots.KIND.TREE, ...tree })))
  }
  if (row.bushSheet) {
    planted.push(...drawForestPictureBushes(lctx, row.bushSheet, 0, inner, GROUND_Y, row.bushScale * s).map(bush => ({ kind: ReadyRoots.KIND.BUSH, ...bush })))
    planted.push(...drawForestPictureBushes(lctx, row.bushSheet, CANVAS_W - inner, CANVAS_W, GROUND_Y, row.bushScale * s).map(bush => ({ kind: ReadyRoots.KIND.BUSH, ...bush })))
  }
  lctx.globalCompositeOperation = 'destination-out'
  lctx.fillRect(0, GROUND_Y + HORIZON_LINE_HEIGHT, CANVAS_W, CANVAS_H)
  lctx.globalCompositeOperation = 'source-over'
  applyParallaxPostFxToContext(lctx, CANVAS_W, CANVAS_H, {
    blurRadius: forestDepthBlurRadiusPx(row.tier) * blur,
    grade: FOREST_LAYER_GRADE[row.grade]
  })
  composeTinted(ctx, layer, night, amount)
  return planted
}
//
// Moss over the ground decor's feet, from the left edge to the right one,
// bigger toward either (see MOSS_EDGE_GROW): painted as the rim is
// (RIM_SCALE larger, raised onto the lip), tinted towards the night; over
// the big stones' feet on their own layer too (`over`, if given).
//
function paintFrontMoss(ctx, night, walk, over) {
  const layer = newLayer()
  const lctx = layer.getContext('2d')
  const w = CANVAS_W / RIM_SCALE
  lctx.scale(RIM_SCALE, RIM_SCALE)
  drawMossToCanvas(lctx, {
    x1: 0,
    x2: w,
    floorY: GROUND_Y / RIM_SCALE - CUSHION_LIFT,
    rng: Math.random,
    colors: forestFloorPainterColors().rim,
    grow: x => 1 + (MOSS_EDGE_GROW - 1) * Math.pow(Math.abs(x - w * HALF_W) / (w * HALF_W), MOSS_EDGE_POW)
  })
  walk && stampWalk(walk, layer)
  tintLayer(layer, night, RIM_NIGHT)
  over && laidAtop(over, layer)
  composeLayer(ctx, layer)
}
//
// Ground stones, plants and mushrooms standing on the ground line (cut off
// flat at it), tinted towards the night together; the stones on the
// walked ground too (`walk`, if read) — but the big ones on their own
// layer (`over`, if given), off the walked ground. Returns the plants
// stood (for their roots).
//
function paintGroundDecor(ctx, s, night, walk, over) {
  const layer = newLayer()
  const lctx = layer.getContext('2d')
  const reserved = []
  const stones = shuffledCopy(forestGroundStones().map(stone => stone.canvas))
  for (let i = 0; i < STONE_COUNT && stones.length; i++) {
    const stone = stones[i % stones.length]
    const spot = placeGrowingStone(reserved, stone, s, { margin: STONE_EDGE_MARGIN, near: STONE_SCALE_NEAR, far: STONE_SCALE_FAR, bias: STONE_EDGE_BIAS, rightIn: STONE_RIGHT_IN })
    if (!spot) continue
    reserved.push({ x: spot.x, halfWidth: spot.w * 0.5 })
    const big = over && spot.h - STONE_SINK > BIG_STONE_H * s
    ;(big ? over.getContext('2d') : lctx).drawImage(stone, spot.x - spot.w / 2, GROUND_Y + STONE_SINK - spot.h, spot.w, spot.h)
    big || walk?.getContext('2d').drawImage(stone, spot.x - spot.w / 2, GROUND_Y + STONE_SINK - spot.h - walkTop(), spot.w, spot.h)
  }
  const planted = []
  for (let i = 0; i < PLANT_COUNT; i++) {
    const x = pickXAvoidingCentre(reserved, PLANT_EDGE_MARGIN, PLANT_GAP * s)
    if (x == null) continue
    reserved.push({ x, halfWidth: PLANT_GAP * s })
    const size = (PLANT_H_MIN + Math.random() * PLANT_H_RANGE) * s
    drawForestPlant(lctx, { x, baseY: GROUND_Y, size, rng: Math.random })
    planted.push({ kind: ReadyRoots.KIND.PLANT, x, w: size * PLANT_ROOT_WIDTH, h: size })
  }
  for (let i = 0; i < MUSHROOM_COUNT; i++) {
    const x = pickXAvoidingCentre(reserved, MUSHROOM_EDGE_MARGIN, MUSHROOM_GAP * s)
    if (x == null) continue
    reserved.push({ x, halfWidth: MUSHROOM_GAP * s })
    drawForestMushroom(lctx, { x, baseY: GROUND_Y, size: (MUSHROOM_H_MIN + Math.random() * MUSHROOM_H_RANGE) * s, rng: Math.random })
  }
  cutUnderGround(layer)
  over && solidify(over)
  over && cutUnderGround(over)
  over && tintLayer(over, night, DECOR_NIGHT)
  composeTinted(ctx, layer, night, DECOR_NIGHT)
  return planted
}
//
// The roots of what these rows stand on the ground line, one row after the
// other (far first) on one layer: each row's in the mean bark of its
// trunks, finished as its trees are (its grade, its night tint).
//
function paintRoots(rows, night) {
  const roots = newLayer()
  const rctx = roots.getContext('2d')
  rows.forEach(row => {
    const layer = newLayer()
    const lctx = layer.getContext('2d')
    ReadyRoots.paint(lctx, row.plants, GROUND_Y, barkOf(row.plants))
    applyParallaxPostFxToContext(lctx, CANVAS_W, CANVAS_H, { grade: FOREST_LAYER_GRADE[row.grade] })
    composeTinted(rctx, layer, night, row.amount)
  })
  return roots
}
//
// The mean bark colour of the trees among a row's plants.
//
function barkOf(plants) {
  const barks = plants.filter(plant => plant.bark).map(plant => plant.bark)
  const mean = [0, 1, 2].map(c => Math.round(barks.reduce((sum, bark) => sum + bark[c], 0) / Math.max(1, barks.length)))
  return `rgb(${mean.join(', ')})`
}
//
// A layer's painted pixels made solid: the stones' pictures are a few
// percent see-through all over, and on a layer of their own what walks
// behind them showed through. Laid over itself SOLID_PASSES times.
//
function solidify(layer) {
  const lctx = layer.getContext('2d')
  for (let i = 0; i < SOLID_PASSES; i++) lctx.drawImage(layer, 0, 0)
}
//
// A layer cut off flat under the ground line.
//
function cutUnderGround(layer) {
  const lctx = layer.getContext('2d')
  lctx.globalCompositeOperation = 'destination-out'
  lctx.fillRect(0, GROUND_Y + HORIZON_LINE_HEIGHT, CANVAS_W, CANVAS_H)
  lctx.globalCompositeOperation = 'source-over'
}
//
// A layer laid over another's painted pixels only.
//
function laidAtop(base, layer) {
  const bctx = base.getContext('2d')
  bctx.globalCompositeOperation = 'source-atop'
  bctx.drawImage(layer, 0, 0)
  bctx.globalCompositeOperation = 'source-over'
}
//
// Buried stones scattered through the soil on both sides, out of the
// central zone (where the description text sits).
//
function paintBuriedStones(ctx, s, night) {
  const stones = shuffledCopy(forestBuriedStones())
  if (!stones.length) return
  const layer = newLayer()
  const lctx = layer.getContext('2d')
  const reserved = []
  for (let i = 0; i < BURIED_COUNT; i++) {
    const stone = stones[i % stones.length]
    const spot = placeGrowingStone(reserved, stone, s, { margin: BURIED_EDGE_MARGIN, near: BURIED_SCALE_NEAR, far: BURIED_SCALE_FAR, bias: 1 })
    if (!spot) continue
    reserved.push({ x: spot.x, halfWidth: spot.w * 0.5 })
    const y = GROUND_Y + BURIED_TOP + Math.random() * Math.max(0, CANVAS_H - GROUND_Y - BURIED_TOP - BURIED_BOTTOM - spot.h)
    lctx.drawImage(stone, spot.x - spot.w / 2, y, spot.w, spot.h)
  }
  ctx.globalAlpha = BURIED_SHOW
  composeTinted(ctx, layer, night, BURIED_NIGHT)
  ctx.globalAlpha = 1
}
//
// A spot for a stone out of the central zone, its size growing with its
// distance from the centre: a spot is looked for with room for the stone
// at its smallest, then kept only if the stone at the size it takes there
// still clears every stone placed before. Null when none fits.
//
function placeGrowingStone(reserved, stone, s, opts) {
  for (let attempt = 0; attempt < PLACEMENT_MAX_ATTEMPTS; attempt++) {
    const x = pickXAvoidingCentre(reserved, opts.margin, stone.width * opts.near * s * 0.5, opts.bias, opts.rightIn)
    if (x == null) return null
    const scale = (opts.near + (opts.far - opts.near) * edgeShare(x)) * s
    const w = stone.width * scale
    if (reserved.every(r => Math.abs(x - r.x) >= w * 0.5 + r.halfWidth)) return { x, w, h: stone.height * scale }
  }
  return null
}
//
// How far out a point lies: 0 at the edge of the central zone, 1 at the
// screen edge.
//
function edgeShare(x) {
  const span = Math.max(1, CENTER_X - CENTER_KEEPOUT_HALF)
  return Math.min(1, Math.max(0, (Math.abs(x - CENTER_X) - CENTER_KEEPOUT_HALF) / span))
}
function newLayer() {
  const layer = document.createElement('canvas')
  layer.width = CANVAS_W
  layer.height = CANVAS_H
  return layer
}
//
// The band the walked ground is read off (see WALK_UP): the canvas's width,
// from walkTop() down to WALK_DOWN px under the ground line.
//
function newBand() {
  const band = document.createElement('canvas')
  band.width = CANVAS_W
  band.height = WALK_UP + WALK_DOWN
  return band
}
function walkTop() {
  return GROUND_Y - WALK_UP
}
//
// A layer's part in the walked ground's band, laid onto it.
//
function stampWalk(band, layer) {
  band.getContext('2d').drawImage(layer, 0, -walkTop())
}
//
// The walked ground off its band: in each column the Y of its highest
// pixel at least WALK_ALPHA opaque (the ground line where none is); the
// band let go of.
//
function groundOf(band) {
  const { width: w, height: h } = band
  const data = band.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
  const ground = new Float32Array(w).fill(GROUND_Y)
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * RGBA + ALPHA] < WALK_ALPHA) continue
      ground[x] = walkTop() + y
      break
    }
  }
  band.width = 0
  band.height = 0
  return ground
}
//
// Draws a layer onto the scene after tinting its painted pixels towards
// the night colour by `amount`.
//
function composeTinted(ctx, layer, night, amount) {
  tintLayer(layer, night, amount)
  composeLayer(ctx, layer)
}
//
// Draws a layer onto the scene, then lets it go.
//
function composeLayer(ctx, layer) {
  ctx.drawImage(layer, 0, 0)
  layer.width = 0
  layer.height = 0
}
//
// A layer's painted pixels tinted towards the night colour by `amount`.
//
function tintLayer(layer, night, amount) {
  const lctx = layer.getContext('2d')
  lctx.globalCompositeOperation = 'source-atop'
  lctx.globalAlpha = amount
  lctx.fillStyle = `rgb(${night.r}, ${night.g}, ${night.b})`
  lctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  lctx.globalCompositeOperation = 'source-over'
  lctx.globalAlpha = 1
}
//
// Picks a horizontal X that lives OUTSIDE the central UI keep-out zone
// (one of two bands: left = [edgeMargin, centre-keepout], right =
// [centre+keepout, W-edgeMargin]) and that doesn't overlap any already-
// reserved span by less than `minGap`. Returns null after
// PLACEMENT_MAX_ATTEMPTS unsuccessful tries so the caller can skip
// placing that element rather than crowd the soil line.
//
// `edgeBias` (default 1 = uniform) controls how strongly the random
// sample is pulled toward the OUTER edge of each side-band. Values
// > 1 bias the sample toward the canvas borders (rocks); the default
// keeps the original uniform spread (mushrooms). `rightIn` px more are
// kept clear at the right edge.
//
function pickXAvoidingCentre(reserved, edgeMargin, minGap, edgeBias = 1, rightIn = 0) {
  const leftMin = edgeMargin
  const leftMax = CENTER_X - CENTER_KEEPOUT_HALF
  const rightMin = CENTER_X + CENTER_KEEPOUT_HALF
  const rightMax = CANVAS_W - edgeMargin - rightIn
  const leftSpan = Math.max(0, leftMax - leftMin)
  const rightSpan = Math.max(0, rightMax - rightMin)
  const totalSpan = leftSpan + rightSpan
  if (totalSpan <= 0) return null
  for (let attempt = 0; attempt < PLACEMENT_MAX_ATTEMPTS; attempt++) {
    //
    // Weighted pick between left and right bands so wider bands get
    // proportionally more candidates.
    //
    const pickLeft = Math.random() * totalSpan < leftSpan
    //
    // `t` is uniform in [0,1] when edgeBias === 1, otherwise biased
    // toward 0 by raising the uniform sample to the `edgeBias` power.
    // For the LEFT band, t=0 maps to `leftMin` (outer/canvas edge);
    // for the RIGHT band, t=0 maps to `rightMax` (outer/canvas edge).
    //
    const t = edgeBias === 1 ? Math.random() : Math.pow(Math.random(), edgeBias)
    const candidate = pickLeft
      ? leftMin + t * leftSpan
      : rightMax - t * rightSpan
    let ok = true
    for (const r of reserved) {
      if (Math.abs(candidate - r.x) < minGap + r.halfWidth) {
        ok = false
        break
      }
    }
    if (ok) return candidate
  }
  return null
}
