import { CFG } from '../cfg.js'
import { applyForestGameplaySharpBake } from '../sections/forest/utils/forest-focus-depth.js'
import * as SoilSeam from '../sections/forest/utils/forest-soil-seam.js'
import { FOREST_CFG } from '../sections/forest/cfg.js'
import * as BentPlant from '../utils/bent-plant.js'
import { getRGB } from '../utils/helper.js'
import * as PolyBatch from '../utils/poly-batch.js'
import * as LakeSand from './lake-sand.js'
import * as Water from './water.js'
//
// The forest lake (the forest level and the menu backdrop; the cave's lake
// borrows its algae): the shared water (water.js) over a static bed layer
// (murk, earthy terraces, sand with gravel, pebbles, a sunken snag,
// boulders) and live swaying algae rooted on the floor face. The water
// runs from `waterStartX` (the level's island shore, or the lake's left
// end) to past the core right end, where the shallows fade out; its
// surface's springs run over all of it, the shallows too (the hero falling
// in at the open water's right end still sends waves off). The far-bank
// trees' reflections are baked into it under the surface.
//
// The forest lake's greatest depth: deep enough for the drowning hero to
// go under whole; the water surface sits 2 px under the floor.
//
const LAKE_FULL_SINK_DEPTH = 86
//
// Default water colours (the forest lake); a caller may pass its own.
//
const PAL = CFG.visual.colors.palette
const DEFAULT_PALETTE = { water: PAL.water, paint: PAL.waterPaint }
//
// Leaf midrib width of the algae fronds.
//
const LAKE_ALGAE_MIDRIB_PX = 1
//
// Bake extends past the gameplay shore line so water tapers under the cap
// rocks instead of ending in a vertical sprite edge.
//
export const LAKE_SHORE_EXTEND_PX = 64
//
// The bake's room over the water line and the opaque skin under it, as
// the bed's bake has always measured them (from the old baked waves).
//
const LAKE_TOP_MARGIN_PX = 6.2
export const LAKE_OPAQUE_SKIN_PX = 5.2
//
// Bed bake version (its sprite name).
//
const LAKE_BAKE_GEOMETRY_VERSION = 26
const LAKE_TUNE = FOREST_CFG.lakeWater
const LAKE_BED_SEGMENTS = 160
const LAKE_BED_BACK_RISE_PX = 27
const LAKE_BED_BACK_FULL_DEPTH_PX = 40
const LAKE_BED_BACK_WOBBLE_PX = 3
const LAKE_BED_BACK_WOBBLE_WAVELENGTH = 47
const LAKE_BED_BACK_WOBBLE_SEED = 12.9
const LAKE_BED_EDGE_PX = 2
const LAKE_BED_FLOOR_OVERLAP_PX = 2
const LAKE_BED_SLOPE_PROBE_PX = 3
const LAKE_BED_SAND_MAX_SLOPE = 0.55
//
// Water this wide (px) takes sand on slopes up to LAKE_BED_SAND_MAX_SLOPE; a
// narrower lake's terraces are the same ones squeezed together, steeper by
// as much, and take it up to as much steeper a slope: its floor of sand
// lies as full as a wide lake's.
//
const LAKE_BED_SAND_REF_SPAN_PX = 850
//
// The floor face is sand (lake-sand.js). On the right bank's wall
// (from LAKE_SAND_WALL_FROM_U along the bed, ramping in over
// LAKE_SAND_WALL_RAMP_U) it lies LAKE_SAND_WALL_PX thick, thinning to
// nothing over its top LAKE_SAND_WALL_FADE_PX under the surface.
//
const LAKE_SAND_WALL_FROM_U = 0.8
const LAKE_SAND_WALL_RAMP_U = 0.06
const LAKE_SAND_WALL_PX = 7
const LAKE_SAND_WALL_FADE_PX = 14
//
// The sand's far rim follows its rise averaged over LAKE_SAND_RISE_SAMPLES
// columns either side, LAKE_SAND_RISE_STEP_PX apart, so it slopes off at
// the steps of the bed instead of ending in an upright wall.
//
const LAKE_SAND_RISE_SAMPLES = 8
const LAKE_SAND_RISE_STEP_PX = 7
const LAKE_BED_PEBBLE_COUNT = 22
const LAKE_BED_PEBBLE_R_MIN = 1.8
const LAKE_BED_PEBBLE_R_RANGE = 2.6
const LAKE_BED_PEBBLE_SQUASH = 0.7
const LAKE_BED_PEBBLE_LIGHT_FRAC = 0.45
const LAKE_BED_PEBBLE_GLINT_SHIFT = 0.3
const LAKE_BED_GRAIN_SEED = 5900
//
// The bed's volume: its floor face, seen from a little above, darkens and
// cools toward its far rim (LAKE_FACE_FAR_ALPHA of bedShadow, gone by
// LAKE_FACE_MID of the way down) and catches light at its near edge
// (LAKE_FACE_NEAR_ALPHA of bedLight); the bowl's back wall is in shadow at
// its foot (LAKE_WALL_FOOT_ALPHA, fading LAKE_WALL_FOOT_PX up), and every
// pebble and stone casts a soft shadow onto the floor (LAKE_CAST_ALPHA,
// LAKE_CAST_DROP of its size down, LAKE_CAST_FLAT tall for its width).
//
const LAKE_FACE_FAR_ALPHA = 0.42
const LAKE_FACE_MID = 0.55
const LAKE_FACE_NEAR_ALPHA = 0.2
const LAKE_WALL_FOOT_ALPHA = 0.6
const LAKE_WALL_FOOT_PX = 22
const LAKE_CAST_ALPHA = 0.45
const LAKE_CAST_DROP = 0.35
const LAKE_CAST_FLAT = 0.3
//
// What lies on the floor face is drawn LAKE_FAR_SCALE of its size at the
// far rim, growing to full size at the near edge.
//
const LAKE_FAR_SCALE = 0.55
//
// Faceted boulders on the floor: one large rock and a dark rubble cluster in
// the deep part, a few loose stones on the ledges. Each is a lumpy polygon
// with a lit upper-left facet and a shaded lower-right.
//
const LAKE_BED_BOULDERS = [
  { t: 0.5, r: 7, seed: 41 },
  { t: 0.53, r: 9, seed: 43 },
  { t: 0.57, r: 6, seed: 47 },
  { t: 0.63, r: 22, seed: 11 },
  { t: 0.12, r: 6, seed: 67 },
  { t: 0.3, r: 8, seed: 37 }
]
const LAKE_BED_BOULDER_VERTS = 7
const LAKE_BED_BOULDER_JITTER = 0.22
const LAKE_BED_BOULDER_ANGLE_JITTER = 0.5
const LAKE_BED_BOULDER_SQUASH = 0.72
const LAKE_BED_BOULDER_SINK = 0.35
const LAKE_BED_BOULDER_DEPTH_FRAC = 0.7
const LAKE_BED_BOULDER_CONTOUR_PX = 1.5
const LAKE_BED_BOULDER_MID_SHIFT = 0.14
const LAKE_BED_BOULDER_MID_FRAC = 0.9
const LAKE_BED_BOULDER_LIGHT_SHIFT = 0.3
const LAKE_BED_BOULDER_LIGHT_FRAC = 0.45
//
// Pictured bed stones (when a lake has them) sink this share of their
// height into the sand.
//
const LAKE_BED_STONE_SINK = 0.2
//
// Sunken snag: a branch lying on the floor in the shallower left half, with
// two short side twigs (fractions along it, angle, length fraction).
//
const LAKE_SNAG_T = 0.32
const LAKE_SNAG_LEN = 74
const LAKE_SNAG_W = 6
const LAKE_SNAG_TIP_W = 2
const LAKE_SNAG_TILT = -0.12
const LAKE_SNAG_BOW_PX = 4
const LAKE_SNAG_SEGMENTS = 8
const LAKE_SNAG_TWIGS = [
  { at: 0.35, angle: -0.9, len: 0.28 },
  { at: 0.7, angle: -0.55, len: 0.22 }
]
const LAKE_SNAG_DEPTH_FRAC = 0.6
const LAKE_SNAG_TWIG_W_FRAC = 0.6
const LAKE_SNAG_TWIG_TIP_W = 1
const LAKE_SNAG_LIGHT_FRAC = 0.35
const LAKE_SNAG_LIGHT_LIFT = 0.25
const LAKE_SNAG_CONTOUR_PX = 1.5
const LAKE_ALGAE_TUFTS = [
  { t: 0.04, kind: 'grass' },
  { t: 0.12, kind: 'frond' },
  { t: 0.19, kind: 'grass' },
  { t: 0.27, kind: 'frond' },
  { t: 0.35, kind: 'grass' },
  { t: 0.42, kind: 'frond' },
  { t: 0.48, kind: 'grass' },
  { t: 0.55, kind: 'frond' },
  { t: 0.61, kind: 'grass' },
  { t: 0.67, kind: 'frond' },
  { t: 0.75, kind: 'grass' },
  { t: 0.82, kind: 'frond' },
  { t: 0.89, kind: 'grass' },
  { t: 0.96, kind: 'grass' }
]
const LAKE_ALGAE_KINDS = {
  frond: { bladesMin: 3, bladesRange: 3, hMin: 32, hRange: 30, wMin: 5, wRange: 3, lean: 0.3, spread: 10, ribbed: true },
  grass: { bladesMin: 4, bladesRange: 3, hMin: 10, hRange: 10, wMin: 1.6, wRange: 1, lean: 0.45, spread: 7 },
  weed: { bladesMin: 4, bladesRange: 4, hMin: 34, hRange: 80, wMin: 3, wRange: 2.4, lean: 0.22, spread: 14 },
  reed: { bladesMin: 3, bladesRange: 4, hMin: 90, hRange: 90, wMin: 2.2, wRange: 1.6, lean: 0.12, spread: 18 },
  ribbon: { bladesMin: 2, bladesRange: 3, hMin: 60, hRange: 70, wMin: 7, wRange: 4, lean: 0.26, spread: 12, ribbed: true }
}
const LAKE_ALGAE_LAYOUT_SEED = 7721
//
// Every blade holds on to the bed by a few small roots at its foot
// (palette algaeRoot): LAKE_ALGAE_ROOTS_MIN..+RANGE of them, each
// LAKE_ALGAE_ROOT_LEN..+RANGE px long (a wider blade's longer: by
// LAKE_ALGAE_ROOT_PER_W px a px of its width), leaving the foot downward
// and to a side (up to LAKE_ALGAE_ROOT_FAN rad off straight down, spread
// over the fan: no two the same way), bent on its way by up to
// LAKE_ALGAE_ROOT_BEND of its length, LAKE_ALGAE_ROOT_W of the blade's
// width thick at the foot (LAKE_ALGAE_ROOT_W_MIN px at the least), a
// hair (LAKE_ALGAE_ROOT_TIP_PX) at its end. They do not sway. Laid out
// with a seed of their own (LAKE_ALGAE_ROOT_SEED): the blades stand as
// they stood without them.
//
const LAKE_ALGAE_ROOTS_MIN = 2
const LAKE_ALGAE_ROOTS_RANGE = 3
const LAKE_ALGAE_ROOT_LEN = 4
const LAKE_ALGAE_ROOT_LEN_RANGE = 4
const LAKE_ALGAE_ROOT_PER_W = 0.9
const LAKE_ALGAE_ROOT_FAN = 1.15
const LAKE_ALGAE_ROOT_BEND = 0.3
const LAKE_ALGAE_ROOT_W = 0.3
const LAKE_ALGAE_ROOT_W_MIN = 1
const LAKE_ALGAE_ROOT_TIP_PX = 0.5
const LAKE_ALGAE_ROOT_SEED = 7723
const LAKE_ALGAE_TINT_SEED = 7727
//
// A body swimming through a blade (LAKE_ALGAE_TOUCH_PX px either side of it)
// bends it its way, each blade in its own measure (LAKE_ALGAE_GIVE_SEED).
//
const LAKE_ALGAE_TOUCH_PX = 3
const LAKE_ALGAE_GIVE_SEED = 7729
//
// The tufts stand all over the floor face, not along its near edge: each
// from LAKE_ALGAE_NEAR.least (by the far rim) to +range of the way down the
// face, the next one LAKE_ALGAE_NEAR_STEP of that on (round and round: evenly
// spread, no two neighbours alike), its blades LAKE_ALGAE_NEAR_JITTER off it
// at the most. The farther, the smaller (perspectiveScale) and the more of
// the dark tones; the nearer are drawn over the farther.
//
const LAKE_ALGAE_NEAR = { least: 0.1, range: 0.7 }
const LAKE_ALGAE_NEAR_STEP = 0.618
const LAKE_ALGAE_NEAR_FIRST = 0.35
const LAKE_ALGAE_NEAR_JITTER = 0.06
const LAKE_ALGAE_SHORE_CLEAR_PX = 24
const LAKE_ALGAE_MIN_H = 8
const LAKE_ALGAE_TOP_CLEAR_PX = 8
const LAKE_ALGAE_SEGMENTS = 7
const LAKE_ALGAE_TIP_W_FRAC = 0.15
const LAKE_ALGAE_SWAY_PX = 5
const LAKE_ALGAE_SWAY_SPEED = 0.9
const LAKE_ALGAE_SWAY_LAG = 2.2
const LAKE_ALGAE_SWAY_MUL_MIN = 0.65
const LAKE_ALGAE_SWAY_MUL_RANGE = 0.75
const LAKE_ALGAE_SWAY_TALL_PX = 60
//
// How long the blades stand between two steps of their slow sway (s: a fifth of a px): every
// other frame at 60 a second. Brushed by somebody they go every frame.
//
const LAKE_ALGAE_SWAY_STEP = 0.03
const LAKE_ALGAE_WAVE_PX = 1.6
const LAKE_ALGAE_WAVE_FREQ = 9
const LAKE_ALGAE_CULL_PAD = 24
const LAKE_ALGAE_COS_LAG = Array.from({ length: LAKE_ALGAE_SEGMENTS + 1 }, (_, s) => {
  const u = s / LAKE_ALGAE_SEGMENTS
  return Math.cos(u * LAKE_ALGAE_SWAY_LAG) * LAKE_ALGAE_SWAY_PX * u * u
})
const LAKE_ALGAE_SIN_LAG = Array.from({ length: LAKE_ALGAE_SEGMENTS + 1 }, (_, s) => {
  const u = s / LAKE_ALGAE_SEGMENTS
  return Math.sin(u * LAKE_ALGAE_SWAY_LAG) * LAKE_ALGAE_SWAY_PX * u * u
})
const LAKE_REFLECTION_ALPHA = 0.3
const LAKE_REFLECTION_CORE_FRAC = 0.55
const LAKE_REFLECTION_PASS_ALPHA = 0.5
const LAKE_REFLECTION_ROW_PX = 2
const LAKE_REFLECTION_WOBBLE_PX = 1.5
const LAKE_REFLECTION_WOBBLE_ROW_PHASE = 0.7
const HALF = 0.5
const LAKE_REFLECTION_TAPER = 0.35
//
// Reflection columns: lake span fraction, width and length (px). They sit
// under the far-bank trunks, so they are not tied to gameplay trees.
//
const LAKE_REFLECTIONS = [
  { t: 0.24, w: 20, len: 30 },
  { t: 0.47, w: 14, len: 22 },
  { t: 0.68, w: 24, len: 34 },
  { t: 0.88, w: 16, len: 20 }
]
//
// Lake bed profile from the island's shore (where its slope meets the water
// line) to the far end of the shore bake, deep enough for the full drown
// sink. The island side steps down in earthy terraces, the middle is a broad
// floor, and the tree side rises as a steep bank.
// Keypoints are (u along the water, depth fraction); smoothstep between them
// flattens every keypoint into a ledge. Small humps break the regularity.
//
const LAKE_BED_MAX_DEPTH = LAKE_FULL_SINK_DEPTH
const LAKE_BED_PROFILE = [
  { u: 0, d: 0 },
  { u: 0.05, d: 0.2 },
  { u: 0.13, d: 0.24 },
  { u: 0.2, d: 0.52 },
  { u: 0.29, d: 0.58 },
  { u: 0.38, d: 0.88 },
  { u: 0.56, d: 0.97 },
  { u: 0.72, d: 1 },
  { u: 0.85, d: 0.95 },
  { u: 1, d: 0 }
]
const LAKE_BED_HUMP_PX = 12
const LAKE_BED_HUMP_WAVELENGTH = 42
const LAKE_BED_HUMP_SEED = 77.3
//
// Finer lumps on top of the humps, so the bottom line reads ragged and
// organic, not a drawn curve (smooth noise: no steps or cuts).
//
const LAKE_BED_RAG_PX = 2
const LAKE_BED_RAG_WAVELENGTH = 11
const LAKE_BED_RAG_SEED = 23.9
//
// The right bank's slope: from LAKE_BANK_FROM_U of the profile on. A lake may
// have it `bankRun` px wide (cfg), however short the lake is: the rest of the
// profile is squeezed into what is left.
//
const LAKE_BANK_FROM_U = 0.85

/**
 * Makes the lake (its water, its bed layer baked once per k and sprite
 * key) and grows its algae.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x1 - Left end of the lake (world X)
 * @param {number} cfg.x2Core - Right end of the open water (world X); the shallows run on past it
 * @param {number} cfg.surfaceY - Water line (world Y)
 * @param {number} cfg.floorY - Ground line (world Y)
 * @param {string} cfg.spriteKey - Sprite name prefix, unique per caller (layouts differ)
 * @param {number} [cfg.waterStartX=cfg.x1] - Where the water starts (e.g. an island's shore)
 * @param {Array<{t: number, depth: number, canvas: HTMLCanvasElement, w: number, h: number}>} [cfg.bedStones] -
 *   Pictured stones lying on the bed instead of the drawn boulders: where along the open water
 *   (0..1), how far down the bed face (0 = far rim, 1 = front edge), picture and world size
 * @param {{water: string, paint: Object}} [cfg.palette] - Water colours (fill and CFG waterPaint-shaped paint); default the forest lake's
 * @param {number} [cfg.bankRun] - How wide the right bank's slope is (px); default its share of the profile
 * @returns {Object} Lake inst: geometry (canvas-local frame at x1 / originY) plus algae
 */
export function create(cfg) {
  const { k } = cfg
  const lake = lakeGeometry(cfg)
  lake.bedStones = cfg.bedStones ?? null
  lake.drawPos = k.vec2(lake.x1, lake.originY)
  lake.view = { left: 0, right: 0 }
  lake.water = Water.create({
    k,
    key: cfg.spriteKey,
    columns: waterColumns(lake),
    surfaceY: lake.surfaceY,
    waveX1: lake.x1 + lake.islandShoreLocalX,
    waveX2: lake.x1 + lake.bakeSpan,
    palette: lake.pal,
    tune: LAKE_TUNE,
    paintUnder: ctx => paintReflections(ctx, lake)
  })
  bakeLakeBedSprite(k, lake)
  lake.algae = buildLakeAlgae(k, lake)
  return lake
}

/**
 * Runs the water's surface on by this frame's time.
 * @param {Object} lake - Lake inst
 */
export function onUpdate(lake) {
  Water.onUpdate(lake.water)
}

/**
 * Something broke the lake's surface at a world X (the hero fell in):
 * waves run off from it.
 * @param {Object} lake - Lake inst
 * @param {number} x - World X
 * @param {number} strength - How hard (1: a full splash)
 */
export function disturb(lake, x, strength) {
  Water.disturb(lake.water, x, strength)
}

/**
 * The lake's surface at a world X this moment (its waves).
 * @param {Object} lake - Lake inst
 * @param {number} x - World X
 * @returns {number} World Y of the surface
 */
export function surfaceAt(lake, x) {
  return Water.surfaceAt(lake.water, x)
}

/**
 * The water's depth gradient at a world Y (Water.depthTintAt): how much
 * of its light and then of its dark colour (the palette's depthLight,
 * depthDark) lies over what is in the water there.
 * @param {Object} lake - Lake inst
 * @param {number} y - World Y
 * @param {{light: number, dark: number}} out - Written: the two colours' opacity there
 * @returns {{light: number, dark: number}} out
 */
export function depthTintAt(lake, y, out) {
  return Water.depthTintAt(lake.water, y, out)
}

/**
 * Draws the static bed layer (seen through the water).
 * @param {Object} k - Kaplay inst
 * @param {Object} lake - Lake inst
 * @param {number} [opacity=1] - Fade (menu backdrop cross-fade)
 */
export function drawBed(k, lake, opacity = 1) {
  if (!isLakeInView(k, lake)) return
  k.drawSprite({
    sprite: lake.bedSprite,
    pos: lake.drawPos,
    width: lake.canvasW,
    height: lake.canvasH,
    opacity
  })
}

/**
 * Sways and draws the lake's algae (drawAlgaeField).
 * @param {Object} k - Kaplay inst
 * @param {Object} lake - Lake inst
 * @param {number} [opacity=1] - Fade (menu backdrop cross-fade)
 */
export function drawAlgae(k, lake, opacity = 1) {
  drawAlgaeField(k, lake.algae, opacity)
}

/**
 * Algae of the forest lake's look along another water (the cave's lake):
 * the same tufts spread from x1 to x2, rooted all over its floor.
 * @param {Object} k - Kaplay inst
 * @param {Object} cfg
 * @param {Object} cfg.paint - Palette with algae / algaeLight / algaeDark
 * @param {number} cfg.x1 - Left end of the water (world)
 * @param {number} cfg.x2 - Right end of the water (world)
 * @param {function(number): number} cfg.rimAt - World Y of the floor's far rim (the top of its sand) at a world X
 * @param {function(number): number} cfg.bedAt - World Y of its near edge there
 * @param {number} cfg.surfaceY - Water surface (world Y)
 * @param {Array<{t: number, kind: string}>} [cfg.tufts] - Its own tufts (share of the way along, 'grass', 'frond' or 'weed'), else the lake's
 * @param {string[][]} [cfg.tints] - Sets of its blades' colours, each dark to light, a tuft of one of them; else the palette's
 * @param {number} [cfg.tall=1] - How tall its blades grow, as a share of their kinds' heights
 * @returns {Object} Algae field
 */
export function createAlgaeField(k, cfg) {
  const span = cfg.x2 - cfg.x1 - LAKE_ALGAE_SHORE_CLEAR_PX * 2
  const field = buildAlgae(k, cfg.paint, t => cfg.x1 + LAKE_ALGAE_SHORE_CLEAR_PX + t * span, (x, near) => {
    const rim = cfg.rimAt(x)
    const bed = cfg.bedAt(x)
    const rootY = rim + (bed - rim) * near
    return { x, y: rootY, below: bed - rootY, room: rootY - cfg.surfaceY - LAKE_OPAQUE_SKIN_PX - LAKE_ALGAE_TOP_CLEAR_PX }
  }, cfg.tufts, cfg.tints, cfg.tall)
  field.x1 = cfg.x1
  field.x2 = cfg.x2
  return field
}

/**
 * Bends an algae field's blades where bodies swim or wade through them, and
 * swings those still going after them.
 * @param {Object} field - Algae field (a lake's, or createAlgaeField's)
 * @param {Array<Object>} bodies - The fish, the hero (BentPlant.pushOn's)
 * @param {number} dt - Frame time (s)
 */
export function brushAlgae(field, bodies, dt) {
  const near = field.near
  near.length = 0
  for (let i = 0; i < bodies.length; i++) isAmong(field.box, bodies[i]) && near.push(bodies[i])
  if (!near.length && !field.swings) return
  field.swings = false
  for (let i = 0; i < field.blades.length; i++) {
    const blade = field.blades[i]
    BentPlant.onUpdate(blade.spring, blade.give, BentPlant.pushOn(blade.box, near), dt) && (field.swings = true)
  }
}

/**
 * Sways and draws an algae field: slow sway with the bend growing toward
 * the tip and lagging behind the base; fronds also ripple along their
 * length. All the blades' small roots, then the blades from the farthest to
 * the nearest, a frond's midrib on it, each in one polygon (the roots do not sway: theirs is kept).
 * @param {Object} k - Kaplay inst
 * @param {Object} field - Algae field (a lake's, or createAlgaeField's)
 * @param {number} [opacity=1] - Fade (menu backdrop cross-fade)
 */
export function drawAlgaeField(k, field, opacity = 1) {
  const camX = k.getCamPos().x
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const half = k.width() / (2 * zoom)
  const minX = camX - half - LAKE_ALGAE_CULL_PAD
  const maxX = camX + half + LAKE_ALGAE_CULL_PAD
  if (field.x2 < minX || field.x1 > maxX) return
  const time = k.time()
  const { blades, mesh } = field
  let count = 0
  let isSame = true
  for (let i = 0; i < blades.length; i++) {
    const blade = blades[i]
    if (blade.x < minX || blade.x > maxX) continue
    isSame = mesh.blades[count] === blade && isSame
    mesh.blades[count++] = blade
  }
  isSame = isSame && mesh.count === count
  if (!isSame || field.swings || Math.abs(time - field.swayedAt) >= LAKE_ALGAE_SWAY_STEP) {
    field.swayedAt = time
    mesh.kept.isNew = true
    for (let i = 0; i < count; i++) updateLakeAlgaeBlade(mesh.blades[i], time)
  }
  isSame || layAlgaeMesh(field, count)
  if (!count) return
  k.drawPolygon({ pts: field.roots.pts, colors: field.roots.colors, indices: field.roots.indices, opacity, kept: field.roots.kept })
  k.drawPolygon({ pts: mesh.pts, colors: mesh.colors, indices: mesh.indices, opacity, kept: mesh.kept })
}

/**
 * Draws the water (over the bed and algae): its band, body and the
 * surface's highlights.
 * @param {Object} k - Kaplay inst
 * @param {Object} lake - Lake inst
 * @param {number} [opacity=1] - Fade (menu backdrop cross-fade)
 */
export function drawFill(k, lake, opacity = 1) {
  if (!isLakeInView(k, lake)) return
  Water.onDraw(lake.water, cameraView(k, lake.view), opacity) && Water.onDrawHighlights(lake.water)
}

/**
 * World X where a lake made with cfg would end its open water at the right
 * bank, before it is made (what stands on the ground keeps right of it).
 * @param {Object} cfg - As for create (x1, x2Core, surfaceY, floorY, spriteKey, waterStartX, bankRun)
 * @returns {number}
 */
export function openWaterEndXFor(cfg) {
  return openWaterEndX(lakeGeometry(cfg))
}

/**
 * How deep a lake made with cfg will be, before it is made.
 * @param {Object} cfg - As for create (x1, x2Core, surfaceY, floorY, spriteKey, waterStartX, bankRun)
 * @returns {(x: number) => number} Px of water at a world X
 */
export function depthsFor(cfg) {
  const lake = lakeGeometry(cfg)
  return x => bottomLocalY(lake, x - lake.x1) - lake.topMargin
}

/**
 * Lake bottom (canvas-local Y) at canvas-local X.
 * @param {Object} lake - Lake inst
 * @param {number} localX - Canvas-local X
 * @returns {number}
 */
export function lakeBottomLocalY(lake, localX) {
  return bottomLocalY(lake, localX)
}

/**
 * The far rim of the lake's floor (canvas-local Y) at canvas-local X: the
 * top line of its sand.
 * @param {Object} lake - Lake inst
 * @param {number} localX - Canvas-local X
 * @returns {number}
 */
export function lakeBedRimLocalY(lake, localX) {
  return lakeBedTopLocalY(lake, localX)
}

/**
 * A lake's floor face (at bake time) shaded column by column from its far rim
 * (dark, cool) to its near edge (lit), and the back wall's foot in shadow
 * over the rim.
 * @param {CanvasRenderingContext2D} ctx - Where to
 * @param {Object} cfg
 * @param {number} cfg.width - Columns to shade, from 0
 * @param {(x: number) => number} cfg.topAt - The face's far rim in a column
 * @param {(x: number) => number} cfg.bottomAt - Its near edge in a column
 * @param {{bedShadow: string, bedLight: string}} cfg.colors - Its shade and its light
 */
export function paintFloorVolume(ctx, { width, topAt, bottomAt, colors }) {
  const far = hexWithAlpha(colors.bedShadow, LAKE_FACE_FAR_ALPHA)
  const clearShadow = hexWithAlpha(colors.bedShadow, 0)
  const near = hexWithAlpha(colors.bedLight, LAKE_FACE_NEAR_ALPHA)
  const foot = hexWithAlpha(colors.bedShadow, LAKE_WALL_FOOT_ALPHA)
  for (let x = 0; x < width; x++) {
    const top = topAt(x)
    const bottom = bottomAt(x)
    if (bottom - top < 1) continue
    const face = ctx.createLinearGradient(0, top, 0, bottom)
    face.addColorStop(0, far)
    face.addColorStop(LAKE_FACE_MID, clearShadow)
    face.addColorStop(1, near)
    ctx.fillStyle = face
    ctx.fillRect(x, top, 1, bottom - top)
    const wall = ctx.createLinearGradient(0, top, 0, top - LAKE_WALL_FOOT_PX)
    wall.addColorStop(0, foot)
    wall.addColorStop(1, clearShadow)
    ctx.fillStyle = wall
    ctx.fillRect(x, top - LAKE_WALL_FOOT_PX, 1, LAKE_WALL_FOOT_PX)
  }
}

/**
 * '#rrggbb' plus an alpha byte, for canvas fills and gradient stops.
 * @param {string} hex - '#rrggbb'
 * @param {number} alpha - 0..1
 * @returns {string}
 */
function hexWithAlpha(hex, alpha) {
  return hex + Math.round(alpha * 255).toString(16).padStart(2, '0')
}

//
// The lake's frame (canvas-local at x1 / originY, as the bed's bake
// measures it): its spans, the island's shore, sprite
// names and colours.
//
function lakeGeometry(cfg) {
  const { x1, x2Core, surfaceY, floorY, spriteKey } = cfg
  const coreSpan = x2Core - x1
  const bakeSpan = coreSpan + LAKE_SHORE_EXTEND_PX
  const topMargin = LAKE_TOP_MARGIN_PX
  const canvasH = Math.ceil(LAKE_BED_MAX_DEPTH + topMargin) + 2
  const originY = surfaceY - topMargin
  const islandShoreLocalX = (cfg.waterStartX ?? x1) - x1
  const squeeze = Math.max(1, LAKE_BED_SAND_REF_SPAN_PX / (bakeSpan - islandShoreLocalX))
  const bedSprite = `${spriteKey}-lake-bed-v${LAKE_BAKE_GEOMETRY_VERSION}`
  const bankFrom = cfg.bankRun ? Math.min(LAKE_BANK_FROM_U, 1 - cfg.bankRun / (bakeSpan - islandShoreLocalX)) : LAKE_BANK_FROM_U
  return { x1, x2Core, surfaceY, floorY, originY, canvasW: Math.ceil(bakeSpan) + 1, canvasH, bakeSpan, coreSpan, topMargin, islandShoreLocalX, bankFrom, sandMaxSlope: LAKE_BED_SAND_MAX_SLOPE * squeeze, bedSprite, pal: cfg.palette ?? DEFAULT_PALETTE }
}
//
// The water's columns for water.js: every world px from the island's shore
// to the end of the shore bake, from the surface down to the bed.
//
function waterColumns(lake) {
  const cols = []
  for (let localX = Math.ceil(lake.islandShoreLocalX); localX < lake.bakeSpan; localX++) {
    cols.push({ x: lake.x1 + localX, top: lake.surfaceY, y: lake.originY + bottomLocalY(lake, localX) })
  }
  return cols
}
//
// World X where the open water ends at the right bank (its last column
// deeper than the surface).
//
function openWaterEndX(lake) {
  let localX = Math.floor(lake.bakeSpan) - 1
  while (localX > 0 && bottomLocalY(lake, localX) <= lake.topMargin) localX--
  return lake.x1 + localX + 1
}
//
// Lake bottom (canvas-local Y) at canvas-local X: zero depth at the island
// shore and at the end of the shore bake, the skewed, uneven parabola in
// between (never deeper than LAKE_BED_MAX_DEPTH); its fine lumps left out
// when not ragged (what the floor face's far rim follows).
//
function bottomLocalY(lake, localX, ragged = true) {
  const u = profileShareAt(lake, localX)
  if (u <= 0 || u >= 1) return lake.topMargin
  const shape = lakeBedProfileAt(u)
  const hump = SoilSeam.seamValueNoise(localX / LAKE_BED_HUMP_WAVELENGTH, LAKE_BED_HUMP_SEED) * LAKE_BED_HUMP_PX
  const rag = ragged ? SoilSeam.seamValueNoise(localX / LAKE_BED_RAG_WAVELENGTH, LAKE_BED_RAG_SEED) * LAKE_BED_RAG_PX : 0
  const depth = (LAKE_BED_MAX_DEPTH + hump + rag) * shape
  return lake.topMargin + Math.min(LAKE_BED_MAX_DEPTH, Math.max(0, depth))
}
//
// How far along the bed's profile a canvas-local X is (0 the island's shore …
// 1 the end of the shore bake), its right bank's slope as wide as the lake
// has it.
//
function profileShareAt(lake, localX) {
  const at = (localX - lake.islandShoreLocalX) / (lake.bakeSpan - lake.islandShoreLocalX)
  if (at <= lake.bankFrom) return at / lake.bankFrom * LAKE_BANK_FROM_U
  return LAKE_BANK_FROM_U + (at - lake.bankFrom) / (1 - lake.bankFrom) * (1 - LAKE_BANK_FROM_U)
}
//
// Depth fraction at u: smoothstep between neighbouring profile keypoints.
//
function lakeBedProfileAt(u) {
  let i = 1
  while (i < LAKE_BED_PROFILE.length - 1 && LAKE_BED_PROFILE[i].u < u) i++
  const a = LAKE_BED_PROFILE[i - 1]
  const b = LAKE_BED_PROFILE[i]
  const s = Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u)))
  return a.d + (b.d - a.d) * s * s * (3 - 2 * s)
}
//
// Top of the sand that settled on the bed (canvas-local Y). Sand only builds
// up where the bed is flat and deep enough — ledges and the floor — and
// thins to nothing on the terrace steps and the steep banks, so those read
// as bare earth. It follows the bottom without its fine lumps: they would
// read as steep slopes and spike the rim.
//
function lakeBedTopLocalY(lake, localX) {
  const bottom = bottomLocalY(lake, localX, false)
  let rise = 0
  for (let i = -LAKE_SAND_RISE_SAMPLES; i <= LAKE_SAND_RISE_SAMPLES; i++) rise += sandRiseAt(lake, localX + i * LAKE_SAND_RISE_STEP_PX)
  rise /= LAKE_SAND_RISE_SAMPLES * 2 + 1
  return Math.max(lake.topMargin + LAKE_OPAQUE_SKIN_PX, bottom - rise)
}
//
// How high the sand rises over the bottom at one column (none on steep
// ground or in the shallows).
//
function sandRiseAt(lake, localX) {
  const bottom = bottomLocalY(lake, localX, false)
  const slope = Math.abs(bottomLocalY(lake, localX + LAKE_BED_SLOPE_PROBE_PX, false) - bottomLocalY(lake, localX - LAKE_BED_SLOPE_PROBE_PX, false)) / (LAKE_BED_SLOPE_PROBE_PX * 2)
  const flat01 = Math.max(0, 1 - slope / lake.sandMaxSlope)
  const depth01 = Math.min(1, (bottom - lake.topMargin) / LAKE_BED_BACK_FULL_DEPTH_PX)
  const wobble = SoilSeam.seamValueNoise(localX / LAKE_BED_BACK_WOBBLE_WAVELENGTH, LAKE_BED_BACK_WOBBLE_SEED) * LAKE_BED_BACK_WOBBLE_PX
  const u = profileShareAt(lake, localX)
  const wallRamp = Math.min(1, Math.max(0, (u - LAKE_SAND_WALL_FROM_U) / LAKE_SAND_WALL_RAMP_U))
  const wallFade = Math.min(1, (bottom - lake.topMargin) / LAKE_SAND_WALL_FADE_PX)
  return Math.max((LAKE_BED_BACK_RISE_PX + wobble) * depth01 * flat01 * flat01, LAKE_SAND_WALL_PX * wallRamp * wallFade)
}
//
// Static layer seen through the water: darkening murk, the earthy floor face
// with a lit far rim, its volume (shaded from far to near, the back wall's
// foot in shadow), then pebbles, the sunken snag and faceted boulders with
// their shadows (clipped to the bottom line), and a dark front cut along
// the bottom.
//
function bakeLakeBedSprite(k, lake) {
  if (k.getSprite(lake.bedSprite)) return
  const colors = lake.pal.paint
  const canvas = document.createElement('canvas')
  canvas.width = lake.canvasW
  canvas.height = lake.canvasH
  const ctx = canvas.getContext('2d')
  const murkTop = lake.topMargin + LAKE_OPAQUE_SKIN_PX
  const step = lake.bakeSpan / LAKE_BED_SEGMENTS
  const floorY = lake.topMargin + lake.floorY - lake.surfaceY + LAKE_BED_FLOOR_OVERLAP_PX
  const murkPath = new Path2D()
  murkPath.moveTo(0, murkTop)
  murkPath.lineTo(lake.bakeSpan, murkTop)
  for (let i = LAKE_BED_SEGMENTS; i >= 0; i--) murkPath.lineTo(i * step, Math.max(murkTop, bottomLocalY(lake, i * step)))
  murkPath.closePath()
  const murk = ctx.createLinearGradient(0, murkTop, 0, lake.canvasH)
  murk.addColorStop(0, colors.murkTop)
  murk.addColorStop(1, colors.murkDeep)
  ctx.fillStyle = murk
  ctx.fill(murkPath)
  ctx.save()
  ctx.clip(murkPath)
  paintLakeBedFace(ctx, lake, step, floorY, colors)
  ctx.restore()
  ctx.save()
  ctx.clip(murkPath)
  paintFloorVolume(ctx, { width: lake.bakeSpan, topAt: x => lakeBedTopLocalY(lake, x), bottomAt: x => bottomLocalY(lake, x), colors })
  paintLakeBedPebbles(ctx, lake, colors)
  paintLakeBedSnag(ctx, lake, colors)
  lake.bedStones ? paintLakeBedStones(ctx, lake) : paintLakeBedBoulders(ctx, lake, colors)
  ctx.restore()
  paintLakeBedFrontEdge(ctx, lake, step, floorY, colors)
  applyForestGameplaySharpBake(canvas, LAKE_BED_GRAIN_SEED)
  k.loadSprite(lake.bedSprite, canvas)
  canvas.width = 0
  canvas.height = 0
}
//
// Earth fill from the bottom down to just under the ground line, so the
// shallow shore ends never leave a gap above the earth band; then the sand
// (LakeSand).
//
function paintLakeBedFace(ctx, lake, step, floorY, colors) {
  const xs = Array.from({ length: LAKE_BED_SEGMENTS + 1 }, (_, i) => i * step)
  ctx.beginPath()
  ctx.moveTo(0, bedSeamLocalY(lake, 0, floorY))
  for (let i = 1; i < xs.length; i++) ctx.lineTo(xs[i], bedSeamLocalY(lake, xs[i], floorY))
  for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], Math.max(floorY, bottomLocalY(lake, xs[i])))
  ctx.closePath()
  ctx.fillStyle = colors.bank
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, lakeBedTopLocalY(lake, 0))
  for (let i = 1; i < xs.length; i++) ctx.lineTo(xs[i], lakeBedTopLocalY(lake, xs[i]))
  for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], bedSeamLocalY(lake, xs[i], floorY))
  ctx.closePath()
  ctx.fillStyle = colors.bed
  ctx.fill()
  LakeSand.paint(ctx, {
    width: Math.ceil(lake.bakeSpan),
    height: lake.canvasH,
    topAt: x => lakeBedTopLocalY(lake, x),
    bottomAt: x => bottomLocalY(lake, x),
    colors,
    seed: LAKE_BED_GRAIN_SEED
  })
}
//
// A soft shadow on the floor under something of half-width r resting at
// (x, y).
//
function paintCastShadow(ctx, x, y, r, colors) {
  ctx.fillStyle = hexWithAlpha(colors.bedShadow, LAKE_CAST_ALPHA)
  ctx.beginPath()
  ctx.ellipse(x, y + r * LAKE_CAST_DROP * LAKE_CAST_FLAT, r, r * LAKE_CAST_FLAT, 0, 0, Math.PI * 2)
  ctx.fill()
}
//
// Size share of something on the floor face at a share of the way from its
// far rim (0) to its near edge (1).
//
function perspectiveScale(near) {
  return LAKE_FAR_SCALE + (1 - LAKE_FAR_SCALE) * near
}
//
// Dark cut where the floor face meets the earth band below the lake.
//
function paintLakeBedFrontEdge(ctx, lake, step, floorY, colors) {
  ctx.beginPath()
  ctx.moveTo(0, bedSeamLocalY(lake, 0, floorY))
  for (let i = 1; i <= LAKE_BED_SEGMENTS; i++) ctx.lineTo(i * step, bedSeamLocalY(lake, i * step, floorY))
  ctx.strokeStyle = colors.bedEdge
  ctx.lineWidth = LAKE_BED_EDGE_PX
  ctx.lineJoin = 'round'
  ctx.stroke()
}
//
// Sand / earth contact on the bed: the bottom line itself, smooth (never
// above the ground line).
//
function bedSeamLocalY(lake, localX, floorY) {
  return Math.max(floorY, bottomLocalY(lake, localX))
}
//
// Pebbles scattered across the floor face, east of the island (smaller
// toward its far rim).
//
function paintLakeBedPebbles(ctx, lake, colors) {
  const x1 = lake.islandShoreLocalX + LAKE_ALGAE_SHORE_CLEAR_PX
  const rng = lakeBedBakeRng(LAKE_BED_GRAIN_SEED + 17)
  for (let i = 0; i < LAKE_BED_PEBBLE_COUNT; i++) {
    const x = x1 + rng() * (lake.coreSpan - x1)
    const top = lakeBedTopLocalY(lake, x)
    const near = rng()
    const y = top + (bottomLocalY(lake, x) - top) * near
    const r = (LAKE_BED_PEBBLE_R_MIN + rng() * LAKE_BED_PEBBLE_R_RANGE) * perspectiveScale(near)
    paintCastShadow(ctx, x, y + r * LAKE_BED_PEBBLE_SQUASH, r, colors)
    ctx.fillStyle = colors.pebble
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * LAKE_BED_PEBBLE_SQUASH, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = colors.pebbleLight
    ctx.beginPath()
    const glint = r * LAKE_BED_PEBBLE_GLINT_SHIFT
    ctx.ellipse(x - glint, y - glint, r * LAKE_BED_PEBBLE_LIGHT_FRAC, r * LAKE_BED_PEBBLE_LIGHT_FRAC * LAKE_BED_PEBBLE_SQUASH, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}
//
// Sunken branch lying across the floor face: tapered, slightly bowed, with
// two side twigs; contour first, then the body, then a lit top line.
//
function paintLakeBedSnag(ctx, lake, colors) {
  const cx = lakeWaterLocalX(lake, LAKE_SNAG_T)
  const top = lakeBedTopLocalY(lake, cx)
  const cy = top + (bottomLocalY(lake, cx) - top) * LAKE_SNAG_DEPTH_FRAC
  const pts = []
  for (let s = 0; s <= LAKE_SNAG_SEGMENTS; s++) {
    const u = s / LAKE_SNAG_SEGMENTS
    const along = (u - 0.5) * LAKE_SNAG_LEN
    pts.push({
      x: cx + along,
      y: cy + along * LAKE_SNAG_TILT - Math.sin(u * Math.PI) * LAKE_SNAG_BOW_PX
    })
  }
  const contour = LAKE_SNAG_CONTOUR_PX * 2
  strokeTaperedPolyline(ctx, pts, LAKE_SNAG_W + contour, LAKE_SNAG_TIP_W + contour, colors.stoneContour)
  for (const twig of LAKE_SNAG_TWIGS) {
    strokeTaperedPolyline(ctx, snagTwigPoints(pts, twig), lerpSnagWidth(twig.at) * LAKE_SNAG_TWIG_W_FRAC + contour, contour, colors.stoneContour)
  }
  strokeTaperedPolyline(ctx, pts, LAKE_SNAG_W, LAKE_SNAG_TIP_W, colors.snag)
  for (const twig of LAKE_SNAG_TWIGS) {
    strokeTaperedPolyline(ctx, snagTwigPoints(pts, twig), lerpSnagWidth(twig.at) * LAKE_SNAG_TWIG_W_FRAC, LAKE_SNAG_TWIG_TIP_W, colors.snag)
  }
  const lit = pts.map((p, s) => ({ x: p.x, y: p.y - lerpSnagWidth(s / LAKE_SNAG_SEGMENTS) * LAKE_SNAG_LIGHT_LIFT }))
  strokeTaperedPolyline(ctx, lit, LAKE_SNAG_W * LAKE_SNAG_LIGHT_FRAC, LAKE_SNAG_TIP_W * LAKE_SNAG_LIGHT_FRAC, colors.snagLight)
}
function lerpSnagWidth(u) {
  return LAKE_SNAG_W + (LAKE_SNAG_TIP_W - LAKE_SNAG_W) * u
}
//
// Straight twig leaving the branch at a fraction of its length.
//
function snagTwigPoints(pts, twig) {
  const idx = Math.round(twig.at * (pts.length - 1))
  const base = pts[idx]
  const len = twig.len * LAKE_SNAG_LEN
  return [
    base,
    { x: base.x + Math.cos(twig.angle) * len, y: base.y + Math.sin(twig.angle) * len }
  ]
}
//
// Polyline whose stroke width shrinks linearly from w0 to w1 (round caps hide
// the joints between segments).
//
function strokeTaperedPolyline(ctx, pts, w0, w1, color) {
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  for (let i = 1; i < pts.length; i++) {
    ctx.lineWidth = w0 + (w1 - w0) * ((i - 0.5) / (pts.length - 1))
    ctx.beginPath()
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y)
    ctx.lineTo(pts[i].x, pts[i].y)
    ctx.stroke()
  }
}
//
// Floor boulders half-sunk into the sand layer.
//
function paintLakeBedBoulders(ctx, lake, colors) {
  for (const spec of LAKE_BED_BOULDERS) {
    const cx = lakeWaterLocalX(lake, spec.t)
    const top = lakeBedTopLocalY(lake, cx)
    const baseY = top + (bottomLocalY(lake, cx) - top) * LAKE_BED_BOULDER_DEPTH_FRAC
    paintLakeBoulder(ctx, cx, baseY - spec.r * LAKE_BED_BOULDER_SQUASH * (1 - LAKE_BED_BOULDER_SINK), spec, colors)
  }
}
//
// Pictured stones on the floor, sunk a little into the sand layer; none
// where the water is too shallow to cover it.
//
function paintLakeBedStones(ctx, lake) {
  ctx.imageSmoothingQuality = 'high'
  for (const stone of lake.bedStones) {
    const cx = lakeWaterLocalX(lake, stone.t)
    const top = lakeBedTopLocalY(lake, cx)
    const baseY = top + (bottomLocalY(lake, cx) - top) * stone.depth
    const scale = perspectiveScale(stone.depth)
    const w = stone.w * scale
    const h = stone.h * scale
    if (baseY - h < lake.topMargin + LAKE_OPAQUE_SKIN_PX) continue
    paintCastShadow(ctx, cx, baseY, w / 2, lake.pal.paint)
    ctx.drawImage(stone.canvas, cx - w / 2, baseY - h * (1 - LAKE_BED_STONE_SINK), w, h)
  }
}
//
// One faceted boulder: dark shadow tone, a mid facet pushed to the upper
// left, a small lit facet, then a dark contour.
//
function paintLakeBoulder(ctx, cx, cy, spec, colors) {
  const rng = lakeBedBakeRng(LAKE_BED_GRAIN_SEED + spec.seed)
  const verts = []
  for (let i = 0; i < LAKE_BED_BOULDER_VERTS; i++) {
    const a = (i + (rng() - 0.5) * LAKE_BED_BOULDER_ANGLE_JITTER) / LAKE_BED_BOULDER_VERTS * Math.PI * 2
    const rr = spec.r * (1 + (rng() * 2 - 1) * LAKE_BED_BOULDER_JITTER)
    verts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * LAKE_BED_BOULDER_SQUASH })
  }
  const outline = boulderPath(verts, cx, cy, 1, 0, 0)
  ctx.fillStyle = colors.stoneDark
  ctx.fill(outline)
  ctx.save()
  ctx.clip(outline)
  const midShift = -spec.r * LAKE_BED_BOULDER_MID_SHIFT
  ctx.fillStyle = colors.stone
  ctx.fill(boulderPath(verts, cx, cy, LAKE_BED_BOULDER_MID_FRAC, midShift, midShift))
  const lightShift = -spec.r * LAKE_BED_BOULDER_LIGHT_SHIFT
  ctx.fillStyle = colors.stoneLight
  ctx.fill(boulderPath(verts, cx, cy, LAKE_BED_BOULDER_LIGHT_FRAC, lightShift, lightShift))
  ctx.restore()
  ctx.strokeStyle = colors.stoneContour
  ctx.lineWidth = LAKE_BED_BOULDER_CONTOUR_PX
  ctx.lineJoin = 'round'
  ctx.stroke(outline)
}
function boulderPath(verts, cx, cy, scale, dx, dy) {
  const path = new Path2D()
  verts.forEach((v, i) => {
    const x = cx + dx + v.x * scale
    const y = cy + dy + v.y * scale
    i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)
  })
  path.closePath()
  return path
}
//
// Canvas-local X at fraction t of the open water, from just clear of the
// island shore to the right end of the lake core.
//
function lakeWaterLocalX(lake, t) {
  const x1 = lake.islandShoreLocalX + LAKE_ALGAE_SHORE_CLEAR_PX
  return x1 + t * (lake.coreSpan - x1)
}
function lakeBedBakeRng(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6D2B79F5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
//
// Algae tufts (world space) rooted all over the floor face (LAKE_ALGAE_NEAR);
// heights are capped below the wave band.
//
function buildLakeAlgae(k, lake) {
  const murkTop = lake.topMargin + LAKE_OPAQUE_SKIN_PX
  const field = buildAlgae(k, lake.pal.paint, t => lakeWaterLocalX(lake, t), (x, near) => {
    const top = lakeBedTopLocalY(lake, x)
    const bottom = bottomLocalY(lake, x)
    const rootY = top + (bottom - top) * near
    return { x: lake.x1 + x, y: lake.originY + rootY, below: bottom - rootY, room: rootY - murkTop - LAKE_ALGAE_TOP_CLEAR_PX }
  })
  field.x1 = lake.x1
  field.x2 = lake.x1 + lake.canvasW
  return field
}
//
// Algae tufts along a lake (`tufts`, LAKE_ALGAE_TUFTS by default): `cxAt(t)` places a tuft,
// `rootAt(x, near)` gives a blade's world root, `near` of the way from the
// floor's far rim to its near edge, how far that edge is `below` it, and the
// room it has to grow; `tints` are sets of blades' colours, each dark
// to light (the palette's one by default), a tuft's picked with a seed of
// its own (LAKE_ALGAE_TINT_SEED); `tall` scales the kinds' heights.
//
function buildAlgae(k, paint, cxAt, rootAt, tufts = LAKE_ALGAE_TUFTS, tints = [[paint.algaeDark, paint.algae, paint.algaeLight]], tall = 1) {
  const fronds = []
  const sets = tints.map(hues => hues.map((hex) => {
    const c = getRGB(k, hex)
    return k.rgb(c.r, c.g, c.b)
  }))
  const rng = lakeBedBakeRng(LAKE_ALGAE_LAYOUT_SEED)
  const rootRng = lakeBedBakeRng(LAKE_ALGAE_ROOT_SEED)
  const tintRng = lakeBedBakeRng(LAKE_ALGAE_TINT_SEED)
  const giveRng = lakeBedBakeRng(LAKE_ALGAE_GIVE_SEED)
  const rootTone = getRGB(k, paint.algaeRoot)
  tufts.forEach((tuft, i) => {
    const tones = sets[Math.floor(tintRng() * sets.length)]
    const cx = cxAt(tuft.t)
    const kind = LAKE_ALGAE_KINDS[tuft.kind]
    const count = kind.bladesMin + Math.floor(rng() * kind.bladesRange)
    const deep = LAKE_ALGAE_NEAR.least + (LAKE_ALGAE_NEAR_FIRST + i * LAKE_ALGAE_NEAR_STEP) % 1 * LAKE_ALGAE_NEAR.range
    const small = perspectiveScale(deep)
    for (let b = 0; b < count; b++) {
      const x = cx + (rng() * 2 - 1) * kind.spread * small
      const near = deep + (rng() * 2 - 1) * LAKE_ALGAE_NEAR_JITTER
      const root = rootAt(x, near)
      const h = Math.min((kind.hMin + rng() * kind.hRange) * tall * small, root.room)
      if (h < LAKE_ALGAE_MIN_H) continue
      const width = (kind.wMin + rng() * kind.wRange) * small
      const isFrond = Boolean(kind.ribbed)
      const lean = (rng() * 2 - 1) * kind.lean
      const phase = rng() * Math.PI * 2
      const worldX = root.x
      const worldY = root.y
      const baseX = new Float32Array(LAKE_ALGAE_SEGMENTS + 1)
      const baseY = new Float32Array(LAKE_ALGAE_SEGMENTS + 1)
      const halfW = new Float32Array(LAKE_ALGAE_SEGMENTS + 1)
      for (let s = 0; s <= LAKE_ALGAE_SEGMENTS; s++) {
        const u = s / LAKE_ALGAE_SEGMENTS
        const ripple = isFrond ? Math.sin(u * LAKE_ALGAE_WAVE_FREQ + phase) * LAKE_ALGAE_WAVE_PX * u : 0
        baseX[s] = worldX + ripple + lean * h * u
        baseY[s] = worldY - h * u
        halfW[s] = width * (1 - (1 - LAKE_ALGAE_TIP_W_FRAC) * u) * 0.5
      }
      fronds.push({
        x: worldX,
        y: worldY,
        near,
        h,
        width,
        isFrond,
        lean,
        phase,
        swayMul: LAKE_ALGAE_SWAY_MUL_MIN + rng() * LAKE_ALGAE_SWAY_MUL_RANGE,
        swing: Math.max(1, h / LAKE_ALGAE_SWAY_TALL_PX),
        color: tones[Math.floor(rng() * small * tones.length)],
        midrib: tones[tones.length - 1],
        rib: PolyBatch.create(),
        roots: PolyBatch.ribbonShape(bladeRoots(rootRng, root, width), Math.max(LAKE_ALGAE_ROOT_W_MIN, width * LAKE_ALGAE_ROOT_W), LAKE_ALGAE_ROOT_TIP_PX),
        box: { x1: Math.min(worldX, worldX + lean * h) - LAKE_ALGAE_TOUCH_PX, y1: worldY - h, x2: Math.max(worldX, worldX + lean * h) + LAKE_ALGAE_TOUCH_PX, y2: worldY },
        spring: BentPlant.createSpring(),
        give: BentPlant.varied(giveRng, BentPlant.SWAY_IN.WATER, h),
        baseX,
        baseY,
        halfW,
        spine: Array.from({ length: LAKE_ALGAE_SEGMENTS + 1 }, () => ({ x: 0, y: 0 })),
        poly: Array.from({ length: (LAKE_ALGAE_SEGMENTS + 1) * 2 }, () => ({ x: 0, y: 0 }))
      })
    }
  })
  fronds.sort((a, b) => a.near - b.near)
  return { blades: fronds, box: boxRound(fronds), near: [], swings: false, swayedAt: -Infinity, indices: lakeAlgaeStripIndices(), mesh: { blades: [], count: 0, pts: [], colors: [], indices: [], kept: { isNew: true } }, roots: { pts: [], colors: [], indices: [], kept: { isNew: true } }, rootColor: k.rgb(rootTone.r, rootTone.g, rootTone.b), x1: 0, x2: 0 }
}
//
// The box round all the blades.
//
function boxRound(blades) {
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  blades.forEach(({ box: one }) => {
    box.x1 = Math.min(box.x1, one.x1)
    box.y1 = Math.min(box.y1, one.y1)
    box.x2 = Math.max(box.x2, one.x2)
    box.y2 = Math.max(box.y2, one.y2)
  })
  return box
}
function isAmong(box, body) {
  return body.x2 > box.x1 && body.x1 < box.x2 && body.y2 > box.y1 && body.y1 < box.y2
}
//
// A blade's small roots (see LAKE_ALGAE_ROOTS_MIN): each a line of three
// points from its foot, never down past the floor's near edge.
//
function bladeRoots(rng, { x, y, below }, width) {
  const count = LAKE_ALGAE_ROOTS_MIN + Math.floor(rng() * LAKE_ALGAE_ROOTS_RANGE)
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + rng()) / count * 2 - 1) * LAKE_ALGAE_ROOT_FAN
    const len = LAKE_ALGAE_ROOT_LEN + rng() * LAKE_ALGAE_ROOT_LEN_RANGE + width * LAKE_ALGAE_ROOT_PER_W
    const bend = (rng() * 2 - 1) * LAKE_ALGAE_ROOT_BEND * len
    const dx = Math.sin(angle)
    const dy = Math.min(Math.cos(angle), Math.max(0, below) / len)
    return [
      { x, y },
      { x: x + dx * len * HALF + dy * bend, y: y + dy * len * HALF - dx * bend },
      { x: x + dx * len, y: y + dy * len }
    ]
  })
}
function isLakeInView(k, lake) {
  const view = cameraView(k, lake.view)
  return lake.x1 + lake.canvasW >= view.left && lake.x1 <= view.right
}
//
// The camera's world X span now, into `out`.
//
function cameraView(k, out) {
  const camX = k.getCamPos().x
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const half = k.width() / (2 * zoom)
  out.left = camX - half
  out.right = camX + half
  return out
}
//
// Triangle strip between the left and right edges of a leaf polygon (left
// edge bottom→tip, right edge tip→bottom). Kaplay's default fan from vertex
// 0 would fold over on a curved blade.
//
function lakeAlgaeStripIndices() {
  const last = (LAKE_ALGAE_SEGMENTS + 1) * 2 - 1
  const indices = []
  for (let s = 0; s < LAKE_ALGAE_SEGMENTS; s++) {
    indices.push(s, s + 1, last - s, s + 1, last - s - 1, last - s)
  }
  return indices
}
function updateLakeAlgaeBlade(blade, time) {
  const baseAngle = time * LAKE_ALGAE_SWAY_SPEED * blade.swayMul + blade.phase
  const sinA = Math.sin(baseAngle)
  const cosA = Math.cos(baseAngle)
  const { baseX, baseY, halfW, spine, poly, swing } = blade
  const aside = blade.spring.bend * blade.h
  const last = poly.length - 1
  for (let s = 0; s <= LAKE_ALGAE_SEGMENTS; s++) {
    const sway = (sinA * LAKE_ALGAE_COS_LAG[s] - cosA * LAKE_ALGAE_SIN_LAG[s]) * swing + aside * BentPlant.shareAt(s / LAKE_ALGAE_SEGMENTS)
    const x = baseX[s] + sway
    const y = baseY[s]
    const half = halfW[s]
    spine[s].x = x
    spine[s].y = y
    poly[s].x = x - half
    poly[s].y = y
    poly[last - s].x = x + half
    poly[last - s].y = y
  }
  if (!blade.isFrond) return
  PolyBatch.reset(blade.rib)
  PolyBatch.addTaperedRibbon(blade.rib, spine, LAKE_ALGAE_MIDRIB_PX, LAKE_ALGAE_MIDRIB_PX, blade.midrib, false)
}
//
// The field's one mesh over the blades in sight (the first `count` of mesh.blades) and that of their roots, put together
// only as other blades come into sight: it holds the blades' own points, which sway where they are.
//
function layAlgaeMesh({ mesh, roots, indices, rootColor }, count) {
  mesh.count = count
  mesh.blades.length = count
  emptyMesh(mesh)
  emptyMesh(roots)
  roots.kept.isNew = true
  mesh.blades.forEach(blade => addToMesh(roots, blade.roots.pts, blade.roots.indices, rootColor))
  mesh.blades.forEach(blade => {
    addToMesh(mesh, blade.poly, indices, blade.color)
    blade.isFrond && addToMesh(mesh, blade.rib.spare, blade.rib.indices, blade.midrib)
  })
  mesh.indices = Uint16Array.from(mesh.indices)
  roots.indices = Uint16Array.from(roots.indices)
}
function emptyMesh(mesh) {
  mesh.pts = []
  mesh.colors = []
  mesh.indices = []
}
function addToMesh(mesh, pts, indices, color) {
  const base = mesh.pts.length
  pts.forEach(pt => mesh.pts.push(pt))
  pts.forEach(() => mesh.colors.push(color))
  indices.forEach(i => mesh.indices.push(base + i))
}
//
// Soft dark columns under the far-bank trunks (world coordinates, baked
// into the water under its surface), sliced into rows shifted a little
// each, so they read as reflections, not stripes.
//
function paintReflections(ctx, lake) {
  ctx.fillStyle = lake.pal.paint.reflection
  for (const spot of LAKE_REFLECTIONS) {
    const cx = lake.x1 + spot.t * lake.coreSpan
    for (let row = 0; row < spot.len; row += LAKE_REFLECTION_ROW_PX) {
      const u = row / spot.len
      const sway = Math.sin(row * LAKE_REFLECTION_WOBBLE_ROW_PHASE) * LAKE_REFLECTION_WOBBLE_PX
      const w = spot.w * (1 - LAKE_REFLECTION_TAPER * u)
      const y = lake.surfaceY + row
      ctx.globalAlpha = LAKE_REFLECTION_ALPHA * (1 - u) * LAKE_REFLECTION_PASS_ALPHA
      ctx.fillRect(cx + sway - w * HALF, y, w, LAKE_REFLECTION_ROW_PX)
      const coreW = w * LAKE_REFLECTION_CORE_FRAC
      ctx.fillRect(cx + sway - coreW * HALF, y, coreW, LAKE_REFLECTION_ROW_PX)
    }
  }
  ctx.globalAlpha = 1
}
