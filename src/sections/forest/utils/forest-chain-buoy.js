import * as PolyBatch from '../../../utils/poly-batch.js'
import * as RootNet from '../../../utils/root-net.js'
import { createSeededRandom, nextSeed } from '../../../utils/seeded-random.js'
import { forestFloorPainterColors } from '../components/forest-floor.js'
import { addLiddedEyeBerry, addTaperedPass } from './forest-eye-berry.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import {
  cssRgb,
  drawStaticDecorSprite,
  ensureStaticDecorSprite,
  staticBakeHolder,
  isWorldSpanInView
} from './forest-static-bake.js'
import { drawForestPlant, forestPlantBounds } from './forest-plants.js'
import * as EarthMerge from './forest-earth-merge.js'
import { headPos as budHeadPos } from '../components/propeller-bud.js'
//
// Segmented stalk-eye creatures in the island eye-flower's look: a red,
// contoured stalk with a lit line and short side stems, topped by a white
// eye-berry with a shaded underside. Each stalk sways on its own phase;
// pupils track the hero.
//
const BUOY_SEGMENT_COUNT_DEFAULT = 7
const BUOY_SEGMENT_LEN_DEFAULT = 26
const BUOY_SEGMENT_WIDTH_DEFAULT = 5
const BUOY_STALK_TIP_FRAC = 0.6
const BUOY_STALK_LIGHT_FRAC = 0.35
const BUOY_CONTOUR_PAD = 2
const BUOY_SWAY_AMP_DEFAULT = 0.11
const BUOY_SWAY_SPEED_DEFAULT = 1.1
const BUOY_SEGMENT_LAG_DEFAULT = 0.55
const BUOY_SWAY_HORIZ_MULT = 14
const BUOY_SWAY_HORIZ_GROWTH = 1.12
const BUOY_EYE_RADIUS = 11
const BUOY_PUPIL_RADIUS = 4.5
const BUOY_PUPIL_MARGIN = 0.75
//
// Eye ring thickness — fixed and thin, same as the eye-flower berries; do
// not scale with stalk segmentWidth (that spread made some buoys look
// heavy-rimmed and others almost rimless).
//
const BUOY_EYE_CONTOUR_EXTRA = 1.5
const BUOY_BLINK_MIN_INTERVAL = 10
//
// Where a stalk-eye looks: at the hero once he is within HERO_LOOK_REACH of
// it (the same reach in which he looks at it, forest-hero-gaze.js), else at
// the nearest of the things worth watching (the centipede, the propeller
// bud) within SIGHT_REACH, else about — a new random way every
// WANDER_MIN_SEC..+WANDER_RANGE_SEC, WANDER_DIST px off the eye. Its pupil
// glides to the new spot at LOOK_EASE_RATE per second.
//
export const HERO_LOOK_REACH = 360
const SIGHT_REACH = 420
const WANDER_MIN_SEC = 1.5
const WANDER_RANGE_SEC = 3
const WANDER_DIST = 80
const LOOK_EASE_RATE = 5
const BUOY_BLINK_MAX_INTERVAL = 20
//
// The hero running past a stalk knocks its foot: the stalk is soft, so the
// knock runs up it as a wave (a chain of springs, one per joint: each joint
// pulled back to the ground line by JOLT_ANCHOR and towards its neighbours
// by JOLT_LINK, lighter and so livelier by JOLT_LIGHTER per joint up, damped
// by JOLT_DAMPING; drawn JOLT_GAIN_FOOT times at the foot up to JOLT_GAIN_TIP
// times at the eye). The kick (JOLT_IMPULSE px/s at the foot) reaches the eye
// as a whip that throws the stalk off its sway, then dies away in about a
// second. Only a hero at ground level (within JOLT_HERO_BAND of his standing
// height, a frame's move no longer than JOLT_MAX_STEP) knocks it, and not
// again within JOLT_COOLDOWN. The centipede's head crossing a foot knocks
// it the same way while it crawls on land (head within JOLT_CRAWLER_BAND of
// the stalk's ground line). Each knocks it with his face — the edge he
// leads with, JOLT_HERO_FACE / JOLT_CRAWLER_FACE px ahead of his middle
// the way he goes —, the moment that reaches the stalk: by his middle the
// stalk gave only once half of him was past it already. The hero's face
// is his body's drawn contour (18 px from his middle) meeting the stalk's
// own side (3 px from its middle), and a frame's step more: the crossing
// is found a frame after it happens, and the stalk gave with his contour
// already on it. A hero landing on the eye kicks its top joint
// (JOLT_TOP_IMPULSE px/s, a random way), and the wave runs down the stalk.
//
const JOLT_IMPULSE = 230
const JOLT_TOP_IMPULSE = 170
const JOLT_GAIN_FOOT = 0.25
const JOLT_GAIN_TIP = 2.4
const JOLT_ANCHOR = 12
const JOLT_LINK = 70
const JOLT_LIGHTER = 0.35
const JOLT_DAMPING = 3.4
const JOLT_SUBSTEPS = 2
const JOLT_HERO_BAND = 46
const JOLT_HERO_FACE = 23
const JOLT_CRAWLER_FACE = 16
const JOLT_HERO_FOOT_DROP = 38
const JOLT_CRAWLER_BAND = 90
const JOLT_MAX_STEP = 80
const JOLT_COOLDOWN = 0.6
const JOLT_MAX_DT = 0.05
const BUOY_BLINK_SEC = 0.32
//
// Hero landed on the eye cap — hold the lid closed briefly before reopening.
//
const BUOY_LAND_BLINK_HOLD_SEC = 0.3
const BUOY_SIDE_ARM_LEN_MULT = 2.6
const BUOY_SIDE_ARM_DROP = 0.35
const BUOY_SIDE_BALL_RADIUS_MULT = 0.95
//
// The stalk-eyes' roots in the soil, as the cave's (utils/root-net.js):
// one root system, its trunk a line under the ground ROOT_DEPTH of the
// earth's depth down, running from ROOT_TAIL px right of the rightmost
// shown eye on left to ROOT_LEAD px left of the leftmost (inside the
// `rootSpan` it is given, ROOT_SLACK px in from its ends), each end
// turning down on out of the earth's bottom (ROOT_OUT px past it), ROOT_W
// px thick from its start to its end; each shown eye's own root out of its
// foot round into it, joining it the way it runs (so the rightmost's
// joins it short of its right end, never alongside it).
// Every line keeps ROOT_TOP_PAD px under the ground line and inside the
// span; a rootlet is cut short where it would come up nearer the ground
// line. Inks: the stalk's at the foot, the roots' own below
// (forestEyeFlower root…), solid. Baked once per live k and eye layout
// (film grain), in tiles ROOT_TILE_W px wide (each clipped to its own
// part, so none is drawn twice where they meet), merged into the earth
// band's sprite in the level (undergroundLayers) and drawn by themselves
// where they are not.
//
const ROOT_DEPTH = 0.58
const ROOT_TAIL = 60
const ROOT_LEAD = 220
const ROOT_SLACK = 20
const ROOT_OUT = 40
const ROOT_W = [4.5, 5.5]
const ROOT_TOP_PAD = 10
const ROOT_TILE_W = 1024
const ROOT_BOX_PAD = 6
const ROOT_HOLDER = 'chain-buoy-roots'
const ROOT_BAKE_SLOT = 'tile'
const ROOT_NET_SEED = 6143
const ROOT_LETS_SEED = 6151
const ROOT_GRAIN_SEED = 6163
//
// Ferns and long leaves at the seabed anchor — baked once like the root fan.
//
const BUOY_GREENERY_BACK_BAKE_SLOT = 'buoyGreeneryBack'
const BUOY_GREENERY_FRONT_BAKE_SLOT = 'buoyGreeneryFront'
const BUOY_GREENERY_GRAIN_SEED = 0.67
const BUOY_GREENERY_LAYOUT_SEED = 58291
const BUOY_FERN_COUNT_MIN = 2
const BUOY_FERN_COUNT_RANGE = 2
const BUOY_FERN_SIZE_MIN = 26
const BUOY_FERN_SIZE_RANGE = 14
const BUOY_LEAF_COUNT_MIN = 4
const BUOY_LEAF_COUNT_RANGE = 3
const BUOY_LEAF_LEN_MIN = 34
const BUOY_LEAF_LEN_RANGE = 30
const BUOY_LEAF_W_MIN = 6
const BUOY_LEAF_W_RANGE = 4
const BUOY_LEAF_SEGMENTS = 9
const BUOY_LEAF_CONTOUR_PAD = 2
const BUOY_LEAF_ROOT_PHASE = 0.15
const BUOY_LEAF_TIP_PHASE = 0.98
const BUOY_LEAF_MIDRIB_FRAC = 0.35
const BUOY_LEAF_BEND_MIN = 0.22
const BUOY_LEAF_BEND_RANGE = 0.28
//
// Every leaf and fern shares the stalk anchor; only angle and lean spread them.
//
const BUOY_LEAF_FAN_SPREAD = 0.92
const BUOY_LEAF_ANGLE_JITTER = 0.12
//
// Side-view read: blades leaning right cross the stalk and draw over it.
//
const BUOY_LEAF_FRONT_MIN_ANGLE = -Math.PI / 2 + 0.1
const BUOY_GREENERY_BAKE_VARIANT = 'center-v2-front'
//
// Sway, side arms and the eye ring reach past the anchor X (culling pad).
//
const BUOY_CULL_PAD = 60
/**
 * Creates the chain-buoy decor inst for a set of ground-anchored spots.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {Array<{x: number, groundY: number}>} cfg.spots - World anchor points
 * @param {number} cfg.earthBottomY - Deepest Y of the underground earth band
 * @param {Array<{x1: number, x2: number}>} [cfg.woodPlatformBands] - Wood platforms the buoys under which stay hidden
 * @param {number} [cfg.platformXMargin] - Px past a platform's ends still under it
 * @param {{x1: number, x2: number}|null} [cfg.rootSpan] - World X span the roots keep inside (none: any)
 * @returns {Object} Chain-buoy inst
 */
export function create(cfg) {
  const { k, spots, woodPlatformBands, platformXMargin, earthBottomY } = cfg
  const buoys = spots.map((spot, i) => {
    const segmentWidth = spot.segmentWidth ?? BUOY_SEGMENT_WIDTH_DEFAULT
    const segmentCount = spot.segmentCount ?? BUOY_SEGMENT_COUNT_DEFAULT
    const swayAmp = spot.swayAmp ?? BUOY_SWAY_AMP_DEFAULT
    const seed = spot.seed ?? (spot.x * 0.041 + i * 1.7) % (Math.PI * 2)
    const armLenBase = segmentWidth * BUOY_SIDE_ARM_LEN_MULT
    const horizScales = Array.from({ length: segmentCount }, (_, s) =>
      swayAmp * Math.pow(BUOY_SWAY_HORIZ_GROWTH, s) * BUOY_SWAY_HORIZ_MULT)
    const armDx = Array.from({ length: segmentCount + 1 }, (_, s) => {
      const side = s % 2 === 0 ? -1 : 1
      return side * (armLenBase + Math.sin(seed * 2.3 + s * 1.17) * segmentWidth * 0.35)
    })
    return {
      x: spot.x,
      groundY: spot.groundY,
      prizeEye: Boolean(spot.prizeEye),
      chainTrampRole: spot.chainTrampRole ?? null,
      seed,
      segmentCount,
      segmentLen: spot.segmentLen ?? BUOY_SEGMENT_LEN_DEFAULT,
      segmentWidth,
      swayAmp,
      swaySpeed: spot.swaySpeed ?? BUOY_SWAY_SPEED_DEFAULT,
      swayLag: spot.swayLag ?? BUOY_SEGMENT_LAG_DEFAULT,
      eyeRadius: spot.eyeRadius,
      pupilRadius: spot.pupilRadius,
      joltD: new Array(segmentCount).fill(0),
      joltV: new Array(segmentCount).fill(0),
      joltCool: 0,
      lidClose: 0,
      blinkLeft: 0,
      landHoldLeft: 0,
      landHoldPending: false,
      blinkGap: randomBuoyBlinkGap(),
      wasHeroOnCap: false,
      lookX: null,
      lookY: null,
      target: { x: 0, y: 0 },
      wanderLeft: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      horizScales,
      armDx,
      chainPts: Array.from({ length: segmentCount + 1 }, () => ({ x: spot.x, y: spot.groundY })),
      _bakeK: null,
      _bakedBack: null,
      _bakedFront: null,
      baseGreenery: buildBuoyBaseGreenery(spot.x, spot.groundY, spot.seed ?? (spot.x * 0.041 + i * 1.7))
    }
  })
  const inst = {
    k,
    earthBottomY,
    buoys,
    roots: null,
    rootTiles: null,
    visibleScratch: [],
    pupilScratch: { x: 0, y: 0 },
    sights: [],
    budSight: { x: 0, y: 0 },
    woodPlatformBands: woodPlatformBands ?? [],
    platformXMargin: platformXMargin ?? 36,
    time: 0,
    prevHeroX: null,
    bodyBatch: PolyBatch.create()
  }
  inst.roots = layRoots(inst, cfg.rootSpan ?? null)
  return inst
}

/**
 * Advances per-buoy sway time, blink timers and gaze (see HERO_LOOK_REACH).
 * @param {Object} inst - Chain-buoy inst
 * @param {number} heroX - Hero world X
 * @param {number} heroY - Hero world Y
 * @param {number} dt - Frame delta
 * @param {Array<{x: number, y: number}>} [sights=[]] - Other things worth watching (world points)
 * @param {boolean} [seesHero=true] - False: the eyes do not look at the hero (he is unseen)
 * @param {Object|null} [predator=null] - Centipede inst whose head knocks the stalks too
 */
export function onUpdate(inst, heroX, heroY, dt, sights = [], seesHero = true, predator = null) {
  inst.time += dt
  const prevHeroX = inst.prevHeroX ?? heroX
  const crawler = crawlerHead(predator)
  const prevCrawlerX = inst.prevCrawlerX ?? crawler?.x
  inst.buoys.forEach(buoy => {
    updateBuoyBlink(buoy, dt)
    updateBuoyGaze(inst, buoy, seesHero ? heroX : null, heroY, sights, dt)
    buoy.joltCool = Math.max(0, buoy.joltCool - dt)
    knockBuoy(buoy, prevHeroX, heroX, JOLT_HERO_FACE, Math.abs(heroY + JOLT_HERO_FOOT_DROP - buoy.groundY) <= JOLT_HERO_BAND)
    crawler && knockBuoy(buoy, prevCrawlerX, crawler.x, JOLT_CRAWLER_FACE, Math.abs(crawler.y - buoy.groundY) <= JOLT_CRAWLER_BAND)
    updateBuoyJolt(buoy, dt)
  })
  inst.prevHeroX = heroX
  inst.prevCrawlerX = crawler?.x ?? null
}
/**
 * The things worth watching for onUpdate's sights: the centipede's head
 * while it shows and the propeller bud's head while it shows.
 * @param {Object} inst - Chain-buoy inst
 * @param {Object|null} predator - Predator inst (its head is segments[0])
 * @param {Object|null} bud - Propeller bud inst
 * @returns {Array<{x: number, y: number}>}
 */
export function collectSights(inst, predator, bud) {
  const sights = inst.sights
  sights.length = 0
  const head = predator?.segments?.[0]
  head && !predator.obj?.hidden && sights.push(head)
  const budHead = bud && budHeadPos(bud, inst.budSight)
  budHead && sights.push(budHead)
  return sights
}

/**
 * Closes a stalk-eye for BUOY_LAND_BLINK_HOLD_SEC (hero landed on its cap) and
 * jolts the stalk from its top.
 * @param {Object} buoy - One chain-buoy entry
 */
export function triggerBuoyLandBlink(buoy) {
  if (!buoy) return
  buoy.joltV[buoy.joltV.length - 1] += (Math.random() < 0.5 ? -1 : 1) * JOLT_TOP_IMPULSE
  if (buoy.landHoldLeft > 0) return
  const closing = buoy.blinkLeft > BUOY_BLINK_SEC * 0.5
  closing || (buoy.blinkLeft = BUOY_BLINK_SEC * (1 - Math.asin(Math.min(1, buoy.lidClose ?? 0)) / Math.PI))
  buoy.landHoldPending = true
}

/**
 * Bakes the roots and every buoy's base greenery now (at level
 * load) instead of on its first frame on screen, which hitched the game as
 * the hero ran up to a buoy.
 * @param {Object} inst - Chain-buoy inst
 */
export function prewarm(inst) {
  for (let i = 0; i < inst.buoys.length; i++) {
    ensureBuoyBakes(inst.k, inst.buoys[i])
  }
  rootTilesOf(inst)
}

/**
 * The roots' tiles as static layers for the merged earth sprite
 * (forest-earth-merge.js).
 * @param {Object} inst - Chain-buoy inst
 * @returns {Array<{sprite: string, x: number, y: number}>}
 */
export function undergroundLayers(inst) {
  return rootTilesOf(inst).map(baked => ({ sprite: baked.sprite, x: baked.x, y: baked.y }))
}

/**
 * Draws every chain-buoy stalk-eye — back greenery sprites, then all stalks
 * and eyes in a single batched polygon, then front base greenery sprites
 * (base leaves never reach eye height, so front greenery batches cleanly with
 * subsequent sprite layers while keeping one polygon flush).
 * @param {Object} inst - Chain-buoy inst
 * @param {Object} colors - forestEyeBerryColors()
 * @param {{x1: number, x2: number}|null} [view=null] - Visible world X range for culling
 */
export function onDraw(inst, colors, view = null) {
  const k = inst.k
  const visible = inst.visibleScratch
  visible.length = 0
  const all = inst.buoys
  for (let i = 0; i < all.length; i++) {
    const buoy = all[i]
    if (isWorldSpanInView(buoy.x - BUOY_CULL_PAD, buoy.x + BUOY_CULL_PAD, view) && isBuoyShown(inst, buoy)) {
      ensureBuoyBakes(k, buoy)
      buildBuoyChainPoints(buoy, inst.time)
      visible.push(buoy)
    }
  }
  drawRoots(inst, view)
  const n = visible.length
  if (!n) return
  for (let i = 0; i < n; i++) drawStaticDecorSprite(k, visible[i]._bakedBack)
  const batch = inst.bodyBatch
  PolyBatch.reset(batch)
  for (let i = 0; i < n; i++) addBuoyBody(batch, visible[i], visible[i].chainPts, colors.contour, BUOY_CONTOUR_PAD)
  for (let i = 0; i < n; i++) addBuoyBody(batch, visible[i], visible[i].chainPts, colors.stem, 0)
  for (let i = 0; i < n; i++) addBuoyStalk(batch, visible[i], visible[i].chainPts, colors.stemLight, 0, BUOY_STALK_LIGHT_FRAC)
  for (let i = 0; i < n; i++) addBuoyEye(inst, batch, visible[i], visible[i].chainPts, colors, visible[i].lookX, visible[i].lookY)
  PolyBatch.flush(batch, k)
  for (let i = 0; i < n; i++) drawStaticDecorSprite(k, visible[i]._bakedFront)
}
function ensureBuoyBakes(k, buoy) {
  if (buoy._bakeK === k) return
  const greeneryColors = buoyGreeneryPainterColors()
  buoy._bakeK = k
  buoy._bakedBack = bakeBuoyBaseGreeneryBack(k, buoy, greeneryColors)
  buoy._bakedFront = bakeBuoyBaseGreeneryFront(k, buoy, greeneryColors)
}
//
// The roots' tiles in view that the merged earth sprite does not hold.
//
function drawRoots(inst, view) {
  const tiles = rootTilesOf(inst)
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i]
    isWorldSpanInView(tile.x, tile.x + tile.w, view) && !EarthMerge.isMerged(inst, tile.sprite) && drawStaticDecorSprite(inst.k, tile)
  }
}
//
// The root system (see ROOT_DEPTH): the trunk's line, the shown eyes'
// roots into it, the rootlets along them all; null with no eye shown.
//
function layRoots(inst, span) {
  const shown = inst.buoys.filter(buoy => isBuoyShown(inst, buoy))
  if (!shown.length || inst.earthBottomY == null) return null
  const xs = shown.map(buoy => buoy.x)
  const ground = Math.min(...shown.map(buoy => buoy.groundY))
  const bottom = inst.earthBottomY
  const x1 = Math.max(Math.min(...xs) - ROOT_LEAD, (span?.x1 ?? -Infinity) + ROOT_SLACK)
  const x2 = Math.min(Math.max(...xs) + ROOT_TAIL, (span?.x2 ?? Infinity) - ROOT_SLACK)
  const y = ground + (bottom - ground) * ROOT_DEPTH
  const soil = { x1: span?.x1 ?? x1 - ROOT_SLACK, x2: span?.x2 ?? x2 + ROOT_SLACK, top: ground + ROOT_TOP_PAD, bottom: bottom + ROOT_OUT + ROOT_SLACK }
  const grows = growsIn(soil)
  const keeps = keepsIn(soil)
  const rng = createSeededRandom(ROOT_NET_SEED)
  const line = RootNet.growLine(rng, [[x2, bottom + ROOT_OUT], [x2, y], [x1, y], [x1, bottom + ROOT_OUT]], grows)
  RootNet.widen(line, ROOT_W[0], ROOT_W[1])
  const roots = shown.map(buoy => RootNet.layRoot(rng, buoy.x, buoy.groundY, buoy.segmentWidth, line, grows).main)
  return {
    lines: [line],
    roots,
    rootlets: [...RootNet.sproutAll(createSeededRandom(ROOT_LETS_SEED), [line], 0, keeps), ...RootNet.sproutAll(rng, roots, RootNet.NECK, keeps)],
    key: xs.map(Math.round).join(',')
  }
}
//
// Where the roots' lines may grow (inside the span, under the ground line
// by ROOT_TOP_PAD px), and where their rootlets may.
//
function growsIn(soil) {
  return (x, y) => x >= soil.x1 && x <= soil.x2 && y >= soil.top && y <= soil.bottom
}
function keepsIn(soil) {
  return (x, y) => y >= soil.top
}
//
// The roots' tiles on this live k (baked once, see ROOT_TILE_W): nothing
// of them past the earth's bottom.
//
function rootTilesOf(inst) {
  if (inst.rootTiles) return inst.rootTiles
  const net = inst.roots
  inst.rootTiles = []
  if (!net) return inst.rootTiles
  const box = RootNet.boxOf([...net.lines, ...net.roots, ...net.rootlets], ROOT_BOX_PAD)
  const holder = staticBakeHolder(inst.k, ROOT_HOLDER)
  for (let x = box.x1, i = 0; x < box.x2; x += ROOT_TILE_W, i++) {
    const part = { x1: x, y1: box.y1, x2: Math.min(box.x2, x + ROOT_TILE_W), y2: Math.min(box.y2, inst.earthBottomY) }
    const baked = ensureStaticDecorSprite(inst.k, holder, `${ROOT_BAKE_SLOT}${i}`, `${net.key}|${part.x1}`, part, ctx => paintRootTile(ctx, net, part), ROOT_GRAIN_SEED + i)
    baked && inst.rootTiles.push(baked)
  }
  return inst.rootTiles
}
function paintRootTile(ctx, net, part) {
  ctx.beginPath()
  ctx.rect(part.x1, part.y1, part.x2 - part.x1, part.y2 - part.y1)
  ctx.clip()
  RootNet.paint(ctx, net, FOREST_PAL.forestEyeFlower, 0, 0)
}
//
// Buoys under a wood platform stay hidden, except the one holding the prize eye.
//
function isBuoyShown(inst, buoy) {
  return buoy.prizeEye || !chainBuoyXUnderWoodPlatform(buoy.x, inst.woodPlatformBands, inst.platformXMargin)
}
//
// Bakes are kept per live k and buoy place, so a scene restart reuses them.
//
function buoyBakeHolder(k, buoy) {
  return staticBakeHolder(k, `chain-buoy-${buoy.x}`)
}
//
// Back layer: ferns and left-leaning blades under the stalk; front layer:
// right-leaning blades over the stalk foot (eye still draws last).
//
function drawBuoyBaseGreeneryBack(k, buoy, colors) {
  drawStaticDecorSprite(k, bakeBuoyBaseGreeneryBack(k, buoy, colors))
}
function bakeBuoyBaseGreeneryBack(k, buoy, colors) {
  const g = buoy.baseGreenery
  if (!g?.ferns?.length && !g?.leavesBack?.length) return null
  const key = `${buoyGreeneryColorKey(colors)}|back`
  return ensureStaticDecorSprite(k, buoyBakeHolder(k, buoy), BUOY_GREENERY_BACK_BAKE_SLOT, key,
    buoyGreeneryBackBounds(buoy),
    ctx => paintBuoyBaseGreeneryBack(ctx, buoy, colors),
    buoy.x * BUOY_GREENERY_GRAIN_SEED)
}
function drawBuoyBaseGreeneryFront(k, buoy, colors) {
  drawStaticDecorSprite(k, bakeBuoyBaseGreeneryFront(k, buoy, colors))
}
function bakeBuoyBaseGreeneryFront(k, buoy, colors) {
  const g = buoy.baseGreenery
  if (!g?.leavesFront?.length) return null
  const key = `${buoyGreeneryColorKey(colors)}|front`
  return ensureStaticDecorSprite(k, buoyBakeHolder(k, buoy), BUOY_GREENERY_FRONT_BAKE_SLOT, key,
    buoyGreeneryFrontBounds(buoy),
    ctx => paintBuoyBaseGreeneryFront(ctx, buoy, colors),
    buoy.x * BUOY_GREENERY_GRAIN_SEED + 17)
}
function buildBuoyBaseGreenery(x, groundY, seed) {
  const rng = createSeededRandom(BUOY_GREENERY_LAYOUT_SEED + Math.floor(seed * 1000) + Math.floor(x))
  const ferns = []
  const fernCount = BUOY_FERN_COUNT_MIN + Math.floor(rng() * BUOY_FERN_COUNT_RANGE)
  for (let i = 0; i < fernCount; i++) {
    ferns.push({
      size: BUOY_FERN_SIZE_MIN + rng() * BUOY_FERN_SIZE_RANGE,
      paintSeed: nextSeed(rng)
    })
  }
  const leaves = []
  const leafCount = BUOY_LEAF_COUNT_MIN + Math.floor(rng() * BUOY_LEAF_COUNT_RANGE)
  for (let i = 0; i < leafCount; i++) {
    const fan = leafCount === 1 ? 0 : (i / (leafCount - 1)) * 2 - 1
    const angle = -Math.PI / 2 + fan * BUOY_LEAF_FAN_SPREAD + (rng() - 0.5) * BUOY_LEAF_ANGLE_JITTER
    const side = fan === 0 ? (rng() > 0.5 ? 1 : -1) : Math.sign(fan)
    const leaf = {
      angle,
      bend: side * (BUOY_LEAF_BEND_MIN + rng() * BUOY_LEAF_BEND_RANGE),
      len: BUOY_LEAF_LEN_MIN + rng() * BUOY_LEAF_LEN_RANGE,
      w: BUOY_LEAF_W_MIN + rng() * BUOY_LEAF_W_RANGE,
      pts: Array.from({ length: BUOY_LEAF_SEGMENTS + 1 }, () => ({ x: 0, y: 0 }))
    }
    fillBuoyLeafArc(leaf.pts, x, groundY, leaf.angle, leaf.bend, leaf.len / BUOY_LEAF_SEGMENTS)
    leaves.push(leaf)
  }
  leaves.sort((a, b) => a.angle - b.angle)
  const leavesBack = []
  const leavesFront = []
  leaves.forEach(leaf => (buoyLeafInFront(leaf.angle) ? leavesFront : leavesBack).push(leaf))
  return { ferns, leavesBack, leavesFront }
}
function buoyLeafInFront(angle) {
  return angle > BUOY_LEAF_FRONT_MIN_ANGLE
}
function buoyGreeneryBackBounds(buoy) {
  const { x, groundY, baseGreenery: g } = buoy
  const bounds = { x1: x - 44, y1: groundY - 52, x2: x + 44, y2: groundY + 6 }
  g.ferns.forEach(f => mergeBounds(bounds, forestPlantBounds(x, groundY, f.size)))
  g.leavesBack.forEach(leaf => mergeBounds(bounds, leafBounds(leaf.pts, leaf.w + BUOY_LEAF_CONTOUR_PAD)))
  return bounds
}
function buoyGreeneryFrontBounds(buoy) {
  const { baseGreenery: g } = buoy
  const bounds = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  g.leavesFront.forEach(leaf => mergeBounds(bounds, leafBounds(leaf.pts, leaf.w + BUOY_LEAF_CONTOUR_PAD)))
  return bounds
}
function paintBuoyBaseGreeneryBack(ctx, buoy, colors) {
  const { x, groundY, baseGreenery: g } = buoy
  g.ferns.forEach(f => drawForestPlant(ctx, {
    x,
    baseY: groundY,
    size: f.size,
    rng: createSeededRandom(f.paintSeed)
  }))
  g.leavesBack.forEach(leaf => drawBuoyBaseLeafToCanvas(ctx, leaf.pts, leaf.w, colors.leaf))
}
function paintBuoyBaseGreeneryFront(ctx, buoy, colors) {
  const { baseGreenery: g } = buoy
  g.leavesFront.forEach(leaf => drawBuoyBaseLeafToCanvas(ctx, leaf.pts, leaf.w, colors.leaf))
}
function buoyGreeneryPainterColors() {
  const pal = FOREST_PAL.forestEyeFlower
  const toCss = hex => cssRgb(forestRgb(hex))
  return {
    fern: forestFloorPainterColors().fern,
    leaf: {
      contour: toCss(pal.contour),
      body: toCss(pal.leaf),
      light: toCss(pal.leafLight)
    }
  }
}
function buoyGreeneryColorKey(colors) {
  const l = colors.leaf
  const f = colors.fern
  return `${BUOY_GREENERY_BAKE_VARIANT}|${l.contour}|${l.body}|${l.light}|${f.contour}|${f.dark}|${f.mid}|${f.light}`
}
function drawBuoyBaseLeafToCanvas(ctx, pts, wMax, colors) {
  drawBuoyLeafPass(ctx, pts, wMax + BUOY_LEAF_CONTOUR_PAD, colors.contour)
  drawBuoyLeafPass(ctx, pts, wMax, colors.body)
  drawBuoyLeafPass(ctx, pts, wMax * BUOY_LEAF_MIDRIB_FRAC, colors.light)
}
function drawBuoyLeafPass(ctx, pts, wMax, color) {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const last = pts.length - 1
  for (let i = 0; i < last; i++) {
    const u = (i + 0.5) / last
    const w = wMax * Math.sin(Math.PI * (BUOY_LEAF_ROOT_PHASE + (BUOY_LEAF_TIP_PHASE - BUOY_LEAF_ROOT_PHASE) * u))
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(pts[i].x, pts[i].y)
    ctx.lineTo(pts[i + 1].x, pts[i + 1].y)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(pts[i + 1].x, pts[i + 1].y, w * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
}
function fillBuoyLeafArc(out, x, y, angle, bend, segLen) {
  const last = out.length - 1
  out[0].x = x
  out[0].y = y
  for (let i = 1; i <= last; i++) {
    const a = angle + bend * Math.pow((i - 0.5) / last, 1)
    out[i].x = out[i - 1].x + Math.cos(a) * segLen
    out[i].y = out[i - 1].y + Math.sin(a) * segLen
  }
}
function leafBounds(pts, pad) {
  const bounds = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  pts.forEach(p => {
    bounds.x1 = Math.min(bounds.x1, p.x - pad)
    bounds.y1 = Math.min(bounds.y1, p.y - pad)
    bounds.x2 = Math.max(bounds.x2, p.x + pad)
    bounds.y2 = Math.max(bounds.y2, p.y + pad)
  })
  return bounds
}
function mergeBounds(into, from) {
  into.x1 = Math.min(into.x1, from.x1)
  into.y1 = Math.min(into.y1, from.y1)
  into.x2 = Math.max(into.x2, from.x2)
  into.y2 = Math.max(into.y2, from.y2)
}
//
// Random blink cadence per buoy — eyes stay open most of the time.
//
//
// Lid close amount runs one sine over BUOY_BLINK_SEC (shut at mid). A landing
// blink pauses at the shut midpoint for BUOY_LAND_BLINK_HOLD_SEC.
//
function updateBuoyBlink(buoy, dt) {
  if (buoy.landHoldLeft > 0) {
    buoy.landHoldLeft = Math.max(0, buoy.landHoldLeft - dt)
    buoy.lidClose = 1
    return
  }
  if (buoy.blinkLeft > 0) {
    buoy.blinkLeft = Math.max(0, buoy.blinkLeft - dt)
    if (buoy.landHoldPending && buoy.blinkLeft <= BUOY_BLINK_SEC * 0.5) {
      buoy.landHoldPending = false
      buoy.blinkLeft = BUOY_BLINK_SEC * 0.5
      buoy.landHoldLeft = BUOY_LAND_BLINK_HOLD_SEC
    }
    buoy.lidClose = Math.sin(Math.PI * (1 - buoy.blinkLeft / BUOY_BLINK_SEC))
    return
  }
  buoy.lidClose = 0
  buoy.blinkGap -= dt
  if (buoy.blinkGap > 0) return
  buoy.blinkLeft = BUOY_BLINK_SEC
  buoy.blinkGap = randomBuoyBlinkGap()
}
//
// Eases one stalk-eye's look towards what it watches this frame.
//
function updateBuoyGaze(inst, buoy, heroX, heroY, sights, dt) {
  const eye = getChainBuoyEyePos(buoy, inst.time)
  const target = pickBuoyTarget(buoy, eye.x, eye.y, heroX, heroY, sights, dt)
  if (buoy.lookX === null) {
    buoy.lookX = target.x
    buoy.lookY = target.y
    return
  }
  const t = Math.min(1, dt * LOOK_EASE_RATE)
  buoy.lookX += (target.x - buoy.lookX) * t
  buoy.lookY += (target.y - buoy.lookY) * t
}
function pickBuoyTarget(buoy, eyeX, eyeY, heroX, heroY, sights, dt) {
  const target = buoy.target
  if (heroX != null && Math.hypot(heroX - eyeX, heroY - eyeY) < HERO_LOOK_REACH) {
    target.x = heroX
    target.y = heroY
    return target
  }
  let best = SIGHT_REACH
  let sight = null
  for (const s of sights) {
    const d = Math.hypot(s.x - eyeX, s.y - eyeY)
    if (d >= best) continue
    best = d
    sight = s
  }
  if (sight) {
    target.x = sight.x
    target.y = sight.y
    return target
  }
  buoy.wanderLeft -= dt
  if (buoy.wanderLeft <= 0) {
    buoy.wanderAngle = Math.random() * Math.PI * 2
    buoy.wanderLeft = WANDER_MIN_SEC + Math.random() * WANDER_RANGE_SEC
  }
  target.x = eyeX + Math.cos(buoy.wanderAngle) * WANDER_DIST
  target.y = eyeY + Math.sin(buoy.wanderAngle) * WANDER_DIST
  return target
}
function randomBuoyBlinkGap() {
  return BUOY_BLINK_MIN_INTERVAL + Math.random() * (BUOY_BLINK_MAX_INTERVAL - BUOY_BLINK_MIN_INTERVAL)
}
//
// Vertical chain with a gentle horizontal sine wave — segments stay mostly
// upright (stretched upward) instead of rotating like a pendulum.
//
/**
 * World position of the stalk-eye cap (top segment).
 * @param {Object} buoy - One chain-buoy entry
 * @param {number} time - Sway clock (inst.time)
 */
export function getChainBuoyEyePos(buoy, time = 0) {
  const points = buildBuoyChainPoints(buoy, time)
  return points[points.length - 1]
}
//
// The knock: the hero (or the centipede's head) coming to the stalk's foot
// at ground level kicks the spring along its way — his leading edge
// (`face` px ahead of his middle the way he goes, this frame and the
// last) crossing it.
//
function knockBuoy(buoy, prevX, x, face, onGround) {
  if (!onGround || buoy.joltCool > 0 || prevX === x || Math.abs(x - prevX) > JOLT_MAX_STEP) return
  const lead = Math.sign(x - prevX) * face
  if ((prevX + lead - buoy.x) * (x + lead - buoy.x) > 0) return
  buoy.joltV[0] += Math.sign(x - prevX) * JOLT_IMPULSE
  buoy.joltCool = JOLT_COOLDOWN
}
//
// The centipede's head while it crawls on land in sight (null otherwise).
//
function crawlerHead(predator) {
  if (!predator || predator.obj?.hidden || predator.swimming) return null
  return predator.segments?.[0] ?? null
}
//
// After a knock the spring settles.
//
function updateBuoyJolt(buoy, dt) {
  const step = Math.min(dt, JOLT_MAX_DT) / JOLT_SUBSTEPS
  for (let n = 0; n < JOLT_SUBSTEPS; n++) stepBuoyJolt(buoy, step)
}
//
// One step of the joints' spring chain (the foot joint's lower neighbour is
// the still ground, the eye's upper neighbour is nothing: it swings free).
//
function stepBuoyJolt(buoy, dt) {
  const d = buoy.joltD
  const v = buoy.joltV
  const last = d.length - 1
  for (let i = 0; i <= last; i++) {
    const below = i === 0 ? 0 : d[i - 1]
    const link = (below - d[i]) + (i === last ? 0 : d[i + 1] - d[i])
    const lighter = 1 + i * JOLT_LIGHTER
    v[i] += (-JOLT_ANCHOR * d[i] + JOLT_LINK * lighter * link - JOLT_DAMPING * v[i]) * dt
  }
  for (let i = 0; i <= last; i++) d[i] += v[i] * dt
}
function buildBuoyChainPoints(buoy, time) {
  let x = buoy.x
  let y = buoy.groundY
  const points = buoy.chainPts
  points[0].x = x
  points[0].y = y
  const scales = buoy.horizScales
  const basePhase = time * buoy.swaySpeed + buoy.seed
  const lag = buoy.swayLag
  const segLen = buoy.segmentLen
  for (let i = 0; i < buoy.segmentCount; i++) {
    x += Math.sin(basePhase - i * lag) * scales[i]
    y -= segLen
    const pt = points[i + 1]
    pt.x = x + buoy.joltD[i] * (JOLT_GAIN_FOOT + (JOLT_GAIN_TIP - JOLT_GAIN_FOOT) * (i + 1) / buoy.segmentCount)
    pt.y = y
  }
  return points
}
//
// One pass of the whole body (stalk + side stems) — `pad` widens it for
// the contour pass.
//
function addBuoyBody(batch, buoy, points, color, pad) {
  addBuoyStalk(batch, buoy, points, color, pad, 1)
  addBuoySideArms(batch, buoy, points, color, pad)
}
//
// Main stalk tapering toward the eye; `frac` thins it for the lit line.
//
function addBuoyStalk(batch, buoy, points, color, pad, frac) {
  const w = buoy.segmentWidth * frac
  addTaperedPass(batch, points, w + pad, w * BUOY_STALK_TIP_FRAC + pad, color)
}
//
// Short lateral stems with round tips on each chain joint (not the ground anchor).
//
function addBuoySideArms(batch, buoy, points, color, pad) {
  const segmentWidth = buoy.segmentWidth
  const ballR = segmentWidth * BUOY_SIDE_BALL_RADIUS_MULT + pad * 0.5
  const armDx = buoy.armDx
  const armDrop = segmentWidth * BUOY_SIDE_ARM_DROP
  const armW = segmentWidth * 0.72 + pad
  for (let i = 1; i < points.length - 1; i++) {
    const px = points[i].x
    const py = points[i].y
    const tipX = px + armDx[i]
    const tipY = py + armDrop
    PolyBatch.addLine(batch, px, py, tipX, tipY, armW, color)
    PolyBatch.addDisc(batch, tipX, tipY, ballR, color)
  }
}
function addBuoyEye(inst, batch, buoy, points, colors, heroX, heroY) {
  const eye = points[points.length - 1]
  const scleraR = buoy.eyeRadius ?? BUOY_EYE_RADIUS
  const pupilR = buoy.pupilRadius ?? BUOY_PUPIL_RADIUS
  const pupil = buoyPupilPos(eye.x, eye.y, heroX, heroY, scleraR, pupilR, inst.pupilScratch)
  addLiddedEyeBerry(batch, eye.x, eye.y, scleraR, pupil.x, pupil.y, pupilR, colors, BUOY_EYE_CONTOUR_EXTRA, buoy.lidClose, true)
}
//
// Clamps the pupil inside the sclera so it points at what the eye watches.
//
function chainBuoyXUnderWoodPlatform(x, bands, margin) {
  return (bands ?? []).some(b => x >= b.x1 - margin && x <= b.x2 + margin)
}
function buoyPupilPos(eyeX, eyeY, heroX, heroY, scleraR = BUOY_EYE_RADIUS, pupilR = BUOY_PUPIL_RADIUS, out = { x: 0, y: 0 }) {
  if (heroX == null || heroY == null) {
    out.x = eyeX
    out.y = eyeY
    return out
  }
  const dx = heroX - eyeX
  const dy = heroY - eyeY
  const dist = Math.hypot(dx, dy) || 1
  const maxOff = scleraR - pupilR - BUOY_PUPIL_MARGIN
  const t = Math.min(1, maxOff / dist)
  out.x = eyeX + dx * t
  out.y = eyeY + dy * t
  return out
}
