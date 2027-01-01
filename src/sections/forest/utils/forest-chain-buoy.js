import * as PolyBatch from '../../../utils/poly-batch.js'
import * as RootNet from '../../../utils/root-net.js'
import * as Growth from '../../../utils/root-growth.js'
import * as Path from '../../../utils/root-path.js'
import * as StalkRoot from '../../../utils/stalk-root.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as AntPlace from './forest-ant-place.js'
import * as StalkLean from './forest-stalk-lean.js'
import * as StalkMood from './forest-stalk-mood.js'
import * as StalkLook from './forest-stalk-look.js'
import * as StalkLeaves from './forest-stalk-leaves.js'
import { addEyeBerry, addLid, addSquint, addTaperedPass } from './forest-eye-berry.js'
import { FOREST_PAL } from './forest-palette.js'
import {
  drawStaticDecorSprite,
  ensureStaticDecorSprite,
  staticBakeHolder,
  isWorldSpanInView
} from './forest-static-bake.js'
import * as EarthMerge from './forest-earth-merge.js'
import * as Earth from '../../cave/utils/cave-earth.js'
import { CAVE_CFG } from '../../cave/cfg.js'
import * as Valera from '../components/valera.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
//
// Segmented stalk-eye creatures, wild ones: a thorny stalk, a big white eye on
// four sepals, a rosette of leaves at the foot, painted (forest-stalk-look.js), each leaf
// swinging by itself when touched (forest-stalk-leaves.js). Each stalk sways on its own phase;
// pupils track the hero.
//
const BUOY_SEGMENT_COUNT_DEFAULT = 7
const BUOY_SEGMENT_LEN_DEFAULT = 26
const BUOY_SEGMENT_WIDTH_DEFAULT = 5
const BUOY_STALK_TIP_FRAC = 0.6
//
// The stalk itself is BUOY_STALK_W times its segment width thick: as thick
// as the roots it stands on. Its root's neck turns from its bark's inks
// (forestEyeFlower stalk…) to the root's (ROOT_INKS). While its
// picture is not there the stalk is drawn plain, in the same inks.
//
const BUOY_STALK_W = 1.6
const ANTS = 2
const ANTS_UP = 0.9
const BUOY_CONTOUR_PAD = 2
const ROOT_INKS = {
  ...CAVE_CFG.soilRoot,
  stem: FOREST_PAL.forestEyeFlower.stalk,
  stemLight: FOREST_PAL.forestEyeFlower.stalkLight,
  contour: FOREST_PAL.forestEyeFlower.stalkContour,
  neck: RootNet.NECK
}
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
//
// A painted eye's own rim is this wide; the lid's is laid over it. The pupil on it is as round as the painting.
//
const BUOY_PAINTED_RIM = 1.1
const BUOY_PUPIL_SIDES = 28
const BUOY_BLINK_MIN_INTERVAL = 10
//
// Where a stalk-eye looks: at the hero once he is within HERO_LOOK_REACH of
// it (the same reach in which he looks at it, forest-hero-gaze.js) and has his back to it — else, with him that near, anywhere but at him (forest-stalk-lean.js) —, at
// the nearest of the things worth watching (the centipede,
// Valera) within SIGHT_REACH, else about — a new random way every
// WANDER_MIN_SEC..+WANDER_RANGE_SEC, WANDER_DIST px off the eye. Its pupil
// glides to the new spot at LOOK_EASE_RATE per second, caught looking at him at LOOK_CAUGHT_RATE.
//
export const HERO_LOOK_REACH = 360
//
// With the hero that near and his back to it, it is angry: its anger comes up at ANGER.up a second and dies down at ANGER.down, caught at it at ANGER.hide; the thorns
// rise with it.
//
const ANGER = { up: 6, down: 0.8, hide: 9 }
const SIGHT_REACH = 420
const WANDER_MIN_SEC = 1.5
const WANDER_RANGE_SEC = 3
const WANDER_DIST = 80
const LOOK_EASE_RATE = 5
const LOOK_CAUGHT_RATE = 16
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
// These are the numbers of a stalk JOLT_TALL px tall: a taller one is slower
// and stops later (within JOLT_SOFT), and each is denser or looser than the
// next and dies down in its own time (JOLT_DENSE, JOLT_DAMP: shares).
//
const JOLT_TALL = 180
const JOLT_SOFT = { least: 0.75, most: 1.3 }
const JOLT_DENSE = { min: 0.8, range: 0.5 }
const JOLT_DAMP = { min: 0.75, range: 0.6 }
const JOLT_IMPULSE = 230
const JOLT_TOP_IMPULSE = 170
//
// A bird on the eye is thrown off by a jerk of its upper joints (px/s, the eye's first).
//
const THROW = [480, 300, 130]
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
//
// A runner bird knocks it with its breast, `face` px ahead of its middle, from `least` of the hero's knock as it walks to `most` of it at `run` px/s;
// one leaping higher than `high` px goes over its foot.
//
const JOLT_BIRD = { face: 17, least: 0.5, most: 1, run: 330, high: 40 }
const JOLT_HERO_FOOT_DROP = 38
const JOLT_CRAWLER_BAND = 90
const JOLT_MAX_STEP = 80
const JOLT_COOLDOWN = 0.6
const JOLT_MAX_DT = 0.05
//
// The hero among a stalk's leaves (his feet no higher than LEAF_HERO.tall px over its ground) brushes them: `reach` px to either side, with all his
// strength at `run` px/s across and at `fall` px/s up or down.
//
const LEAF_HERO = { tall: 35, reach: 15, run: 420, fall: 620 }
const GIVE_SEED_MULT = 1000
//
// A segment is a bone of one length: swayed or knocked aside it leans, its
// far joint coming down as far as it goes across (it used to stay a full
// segment up, so a flung eye stretched its top segment by a third). No
// segment leans further than SEGMENT_MAX_LEAN (the sine of its lean from
// upright): a knock harder than that carries the joint no further across.
//
const SEGMENT_MAX_LEAN = 0.8
const BUOY_BLINK_SEC = 0.32
//
// Hero landed on the eye cap — hold the lid closed briefly before reopening.
//
const BUOY_LAND_BLINK_HOLD_SEC = 0.3
//
// The stalk-eyes' roots in the soil, the very ones of the cave's
// (cave-stalk-roots.js: grown by utils/root-growth.js and
// utils/stalk-root.js, in its inks):
// one root system, its trunk a line under the ground ROOT_DEPTH of the
// earth's depth down, running from ROOT_TAIL px right of the rightmost
// shown eye on left to ROOT_LEAD px left of the leftmost (inside the
// `rootSpan` it is given, ROOT_SLACK px in from its ends), each end
// turning down on out of the earth's bottom (ROOT_OUT px past it), ROOT_W
// px thick from its start to its end, wandering ROOT_SWAY px, swelling and
// thinning by ROOT_THICK of its width; each shown eye's own root out of its
// foot in one curve into it, joining it the way it runs (so the rightmost's
// joins it short of its right end, never alongside it); side roots out of
// the trunk (ROOT_LIMBS) and the eyes' roots, and ROOT_FAINT faint ones.
// Every line keeps ROOT_TOP_PAD px under the ground line and inside the
// span; a side root ends where it would come up nearer the ground line.
// Baked once per live k and eye layout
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
const ROOT_W = [8, 11]
const ROOT_SWAY = [20, 11]
const ROOT_THICK = 0.42
const ROOT_LIMBS = { from: 20, gap: 70, odds: [0.35, 0.4], reach: 0.8 }
const ROOT_FAINT = 12
const ROOT_TOP_PAD = 10
//
// An eye that stands apart (`ownRoot`: the short one past the anthill, whose nest lies between it and the trunk) has a
// root of its own, down past the earth's bottom: by the points OWN_WAY ([px right of its foot, share of the earth's
// depth]), OWN_SLIM of its foot's width at its end.
//
const OWN_WAY = [[26, 0.24], [50, 0.5], [40, 0.8]]
const OWN_SLIM = 0.8
const ROOT_TILE_W = 1024
const ROOT_BOX_PAD = 6
const ROOT_HOLDER = 'chain-buoy-roots'
const ROOT_BAKE_SLOT = 'tile'
const ROOT_NET_SEED = 6143
const ROOT_LETS_SEED = 6151
const ROOT_GRAIN_SEED = 6163
//
// The roots keep clear of the trees' own (clearRoots: their sprites' ink,
// alpha CLEAR_ALPHA or more, read in CLEAR_CELL px cells): no line comes
// nearer them than CLEAR_GAP px. The trunk's line runs under the deepest
// of them over its span (no nearer the earth's bottom than CLEAR_FLOOR
// px); each eye's root is tried CLEAR_TRIES times, into the trunk the way
// it runs and the other way, nearer and farther along it (CLEAR_REACH), for
// one that keeps clear (else the one that comes least into them), checked
// every CLEAR_STEP px along it; a side root ends where it would come into
// them. Baked under a key of its
// own (CLEAR_KEY).
//
const CLEAR_CELL = 4
const CLEAR_ALPHA = 24
const CLEAR_GAP = 12
const CLEAR_FLOOR = 40
const CLEAR_TRIES = 12
const CLEAR_REACH = [0.9, 0.9, 0.6, 0.6, 1.3, 1.3]
const CLEAR_SWAY = [12, 7]
const CLEAR_STEP = 3
const CLEAR_KEY = '|clear-cave'
const RGBA = 4
const ALPHA_AT = 3
//
// Sway, a lean, side arms and the eye ring reach past the anchor X (culling pad).
//
const BUOY_CULL_PAD = 200
//
// Under these a lid (its share down) and a bow (rad) are nothing.
//
const SQUINT_LEAST = 0.02
const BEND_LEAST = 0.001
const NOBODY = []
const stiffness = { sway: 1, long: 1, shiver: 0 }
/**
 * Creates the chain-buoy decor inst for a set of ground-anchored spots.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {Array<{x: number, groundY: number, ownRoot?: boolean}>} cfg.spots - World anchor points
 * @param {number} cfg.earthBottomY - Deepest Y of the underground earth band
 * @param {Array<{x1: number, x2: number}>} [cfg.woodPlatformBands] - Wood platforms the buoys under which stay hidden
 * @param {number} [cfg.platformXMargin] - Px past a platform's ends still under it
 * @param {{x1: number, x2: number}|null} [cfg.rootSpan] - World X span the roots keep inside (none: any)
 * @param {Array<{x1: number, y1: number, x2: number, y2: number}>} [cfg.shut] - World boxes no root comes into (the open cave)
 * @param {(x: number, y: number, isOut: boolean) => void} [cfg.onBreath] - An eye asleep breathes in, or out (forest-stalk-mood.js)
 * @returns {Object} Chain-buoy inst
 */
export function create(cfg) {
  const { k, spots, woodPlatformBands, platformXMargin, earthBottomY } = cfg
  const looks = []
  const buoys = spots.map((spot, i) => {
    const segmentWidth = spot.segmentWidth ?? BUOY_SEGMENT_WIDTH_DEFAULT
    const segmentCount = spot.segmentCount ?? BUOY_SEGMENT_COUNT_DEFAULT
    const swayAmp = spot.swayAmp ?? BUOY_SWAY_AMP_DEFAULT
    const seed = spot.seed ?? (spot.x * 0.041 + i * 1.7) % (Math.PI * 2)
    const horizScales = Array.from({ length: segmentCount }, (_, s) =>
      swayAmp * Math.pow(BUOY_SWAY_HORIZ_GROWTH, s) * BUOY_SWAY_HORIZ_MULT)
    const tall = segmentCount * (spot.segmentLen ?? BUOY_SEGMENT_LEN_DEFAULT)
    const look = StalkLook.lookFor(tall, looks)
    looks.push(look)
    return {
      x: spot.x,
      groundY: spot.groundY,
      prizeEye: Boolean(spot.prizeEye),
      ownRoot: Boolean(spot.ownRoot),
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
      lookX: null,
      lookY: null,
      target: { x: 0, y: 0 },
      wanderLeft: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      horizScales,
      chainPts: Array.from({ length: segmentCount + 1 }, () => ({ x: spot.x, y: spot.groundY })),
      give: giveOf(seed, segmentCount * (spot.segmentLen ?? BUOY_SEGMENT_LEN_DEFAULT)),
      anger: 0,
      ...StalkLean.newLean(),
      ...StalkMood.newMood(),
      seesHero: false,
      look,
      leaves: StalkLook.leavesOf(seed, tall)
    }
  })
  const inst = {
    k,
    earthBottomY,
    buoys,
    roots: null,
    rootSpan: cfg.rootSpan ?? null,
    shut: cfg.shut ?? [],
    rootTiles: null,
    visibleScratch: [],
    pupilScratch: { x: 0, y: 0 },
    sights: [],
    passed: [],
    valeraSight: { x: 0, y: 0 },
    woodPlatformBands: woodPlatformBands ?? [],
    platformXMargin: platformXMargin ?? 36,
    time: 0,
    prevHeroX: null,
    prevHeroY: null,
    heroBody: { x: 0, reach: LEAF_HERO.reach, vx: 0, share: 0, fall: 0 },
    bodyBatch: PolyBatch.create(),
    painted: StalkLook.create(k),
    lean: null,
    onBreath: null
  }
  inst.lean = {
    eyeOf: buoy => getChainBuoyEyePos(buoy, inst.time),
    isShown: buoy => !inst.hidden && isBuoyShown(inst, buoy)
  }
  inst.onBreath = (buoy, isOut) => breatheOut(inst, buoy, isOut, cfg.onBreath)
  return inst
}

/**
 * Lays the roots clear of the trees' own (see CLEAR_GAP), behind the
 * buried stones that stand in front of them — before their
 * tiles are first baked (undergroundLayers); unasked, they are laid
 * heeding none of it.
 * @param {Object} inst - Chain-buoy inst
 * @param {Array<{sprite: string, x: number, y: number, density?: number}>} layers - The sprites of the trees' roots and of the anthill with their world top-left (`density`: px of the picture to a world px)
 * @param {Array<Object>|null} [buried=null] - The earth band's front stones (Earth.pickFronts)
 */
export function clearRoots(inst, layers, buried = null) {
  inst.roots = layRoots(inst, inkMaskOf(inst.k, layers))
  inst.roots && (inst.roots.buried = buried)
  inst.rootTiles = null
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
 * @param {{x: number, y: number, footY: number, isGrounded: boolean, side: number}|null} [stance=null] - How the hero is there for them to bow to, and which way he is turned (0: to the player; none: they do not)
 * @param {Array<{who: Object, x: number, y: number}>} [guests=[]] - Who else is there for them to bow to (the birds)
 */
export function onUpdate(inst, heroX, heroY, dt, sights = [], seesHero = true, predator = null, stance = null, guests = NOBODY) {
  inst.time += dt
  const prevHeroX = inst.prevHeroX ?? heroX
  const hero = heroThrough(inst, heroX, heroY, dt)
  const crawler = crawlerHead(predator)
  const prevCrawlerX = inst.prevCrawlerX ?? crawler?.x
  const foe = crawler ? predator.segments : null
  inst.buoys.forEach(buoy => StalkMood.onUpdate(buoy, seesHero ? stance : null, foe, inst.onBreath, dt))
  StalkLean.onUpdate(inst.lean, inst.buoys, seesHero ? stance : null, guests, dt)
  inst.buoys.forEach((buoy, i) => {
    updateBuoyBlink(buoy, dt)
    updateBuoyGaze(inst, i, seesHero ? stance : null, sights, dt)
    updateBuoyAnger(buoy, dt)
    buoy.joltCool = Math.max(0, buoy.joltCool - dt)
    knockBuoy(buoy, prevHeroX, heroX, JOLT_HERO_FACE, Math.abs(heroY + JOLT_HERO_FOOT_DROP - buoy.groundY) <= JOLT_HERO_BAND)
    crawler && knockBuoy(buoy, prevCrawlerX, crawler.x, JOLT_CRAWLER_FACE, Math.abs(crawler.y - buoy.groundY) <= JOLT_CRAWLER_BAND)
    updateBuoyJolt(buoy, dt)
    heroY + JOLT_HERO_FOOT_DROP > buoy.groundY - LEAF_HERO.tall && StalkLeaves.brush(buoy.leaves, buoy.x, hero, dt)
    StalkLeaves.onUpdate(buoy.leaves, buoy.joltD[0], dt)
  })
  inst.prevHeroX = heroX
  inst.prevHeroY = heroY
  inst.prevCrawlerX = crawler?.x ?? null
}

/**
 * Lets whatever else goes along the ground push the leaves at the stalks' feet.
 * @param {Object} inst - Chain-buoy inst
 * @param {Array<{x: number, reach: number, vx: number, share: number, force: number}>} movers - The grass's movers (forest-grass.js)
 * @param {number} from - The first of them that counts
 * @param {number} count - How many there are
 * @param {number} dt - Frame delta
 */
export function brushLeaves(inst, movers, from, count, dt) {
  for (const { x, leaves } of inst.buoys) {
    for (let i = from; i < count; i++) StalkLeaves.brush(leaves, x, movers[i], dt)
  }
}

/**
 * Lets the runner birds knock the stalks they pass, the faster the harder.
 * @param {Object} inst - Chain-buoy inst
 * @param {Object|null} runners - Runner birds inst
 * @param {number} dt - Frame delta
 */
export function onBirdsPassing(inst, runners, dt) {
  if (!runners || runners.hidden || dt <= 0) return
  const { passed } = inst
  const { face, least, most, run, high } = JOLT_BIRD
  runners.birds.forEach((bird, i) => {
    const { x } = bird
    const prevX = passed[i] ?? x
    const force = least + (most - least) * Math.min(1, Math.abs(x - prevX) / dt / run)
    bird.high < high && inst.buoys.forEach(buoy => knockBuoy(buoy, prevX, x, face, true, force))
    passed[i] = x
  })
}

/**
 * The things worth watching for onUpdate's sights: the centipede's head
 * while it shows and Valera's head while it shows and is awake.
 * @param {Object} inst - Chain-buoy inst
 * @param {Object|null} predator - Predator inst (its head is segments[0])
 * @param {Object|null} valera - Valera inst
 * @returns {Array<{x: number, y: number}>}
 */
export function collectSights(inst, predator, valera) {
  const sights = inst.sights
  sights.length = 0
  const head = predator?.segments?.[0]
  head && !predator.obj?.hidden && sights.push(head)
  const valeraHead = valera && Valera.isNoticed(valera) && Valera.headPos(valera, inst.valeraSight)
  valeraHead && sights.push(valeraHead)
  return sights
}

/**
 * Closes a stalk-eye for BUOY_LAND_BLINK_HOLD_SEC (hero landed on its cap) and
 * jolts the stalk from its top.
 * @param {Object} buoy - One chain-buoy entry
 */
export function triggerBuoyLandBlink(buoy) {
  if (!buoy) return
  buoy.joltV[buoy.joltV.length - 1] += (Math.random() < 0.5 ? -1 : 1) * JOLT_TOP_IMPULSE / buoy.give.dense
  if (buoy.landHoldLeft > 0) return
  const closing = buoy.blinkLeft > BUOY_BLINK_SEC * 0.5
  closing || (buoy.blinkLeft = BUOY_BLINK_SEC * (1 - Math.asin(Math.min(1, buoy.lidClose ?? 0)) / Math.PI))
  buoy.landHoldPending = true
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
 * Gives the roots' tiles that the merged earth sprite holds back to the GPU:
 * they are drawn no more (their places stay known, see drawRoots).
 * @param {Object} inst - Chain-buoy inst
 */
export function releaseRoots(inst) {
  rootTilesOf(inst).forEach(tile => EarthMerge.isMerged(inst, tile.sprite) && unloadSprite(inst.k, tile.sprite))
}

/**
 * What of them the forest's ants crawl over: every stalk up to its eye, wherever it sways.
 * @param {Object} inst - Chain-buoy inst
 * @param {number} z - Their draw z
 * @param {() => boolean} isShown - Whether they show now
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces(inst, z, isShown) {
  return inst.buoys.map(buoy => {
    const half = buoy.segmentWidth * BUOY_STALK_W / 2
    return AntPlace.onLine({ line: buildBuoyChainPoints(buoy, inst.time), half: [half, half * BUOY_STALK_TIP_FRAC], z, ants: ANTS, isShown, top: ANTS_UP })
  })
}

/**
 * A bomb comes loose, or bursts: the eyes near enough shut and shrink down (forest-stalk-mood.js).
 * @param {Object|null} inst - Eyes inst
 * @param {number} x - World X of the bomb
 * @param {boolean} hasBurst - It bursts, not only falls
 */
export function onBomb(inst, x, hasBurst) {
  inst?.buoys.forEach(buoy => StalkMood.onBomb(buoy, x, hasBurst))
}

/**
 * Where birds sit down on them: on top of each eye, wherever it sways — till it shakes them off.
 * @param {Object} inst - Chain-buoy inst
 * @param {() => boolean} isShown - Whether they show now
 * @param {(x: number, y: number) => void} onShake - An eye there jerks its bird off
 * @returns {Array<Array<{x: number, y: number, isShown: Function, at: Function, shake: Function, isAsleep: Function, onSat: Function}>>} One place an eye
 */
export function birdPerches(inst, isShown, onShake) {
  return inst.buoys.map(buoy => {
    const place = { x: 0, y: 0, isShown, at: out => eyeTop(inst, buoy, out), shake: () => throwOff(inst, buoy, onShake), isAsleep: () => StalkMood.isFastAsleep(buoy), onSat: () => StalkMood.bear(buoy) }
    eyeTop(inst, buoy, place)
    return [place]
  })
}

/**
 * Draws every chain-buoy stalk-eye: all stalks with their thorns in one mesh, then all eyes in one batched polygon.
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
      buildBuoyChainPoints(buoy, inst.time)
      visible.push(buoy)
    }
  }
  drawRoots(inst, view)
  const n = visible.length
  if (!n) return
  const batch = inst.bodyBatch
  PolyBatch.reset(batch)
  inst.painted ? drawPainted(inst.painted, visible, inst.time) : visible.forEach(buoy => addPlainStalk(batch, buoy, colors))
  for (let i = 0; i < n; i++) addBuoyEye(inst, batch, visible[i], visible[i].chainPts, colors, visible[i].lookX, visible[i].lookY)
  PolyBatch.flush(batch, k)
}
function drawPainted(painted, buoys, time) {
  StalkLook.clear(painted)
  for (let i = 0; i < buoys.length; i++) {
    const { look, chainPts, leaves, eyeRadius, anger } = buoys[i]
    StalkLook.lay(painted, look, chainPts, leaves, eyeRadius ?? BUOY_EYE_RADIUS, time, anger)
  }
  StalkLook.onDraw(painted)
}
//
// How a stalk gives to a knock: its own shares of the common spring (see JOLT_TALL).
//
function giveOf(seed, tall) {
  const rng = createSeededRandom(Math.round(seed * GIVE_SEED_MULT))
  const soft = Math.max(JOLT_SOFT.least, Math.min(JOLT_SOFT.most, Math.sqrt(JOLT_TALL / tall)))
  const dense = JOLT_DENSE.min + rng() * JOLT_DENSE.range
  return { dense, stiff: soft * soft / dense, damp: soft * (JOLT_DAMP.min + rng() * JOLT_DAMP.range) }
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
// roots into it, the side roots along them all — clear of the ink in `mask`
// (see CLEAR_GAP; null: none heeded); null with no eye shown.
//
function layRoots(inst, mask) {
  const span = inst.rootSpan
  const shown = inst.buoys.filter(buoy => isBuoyShown(inst, buoy))
  const joined = shown.filter(buoy => !buoy.ownRoot)
  if (!joined.length || inst.earthBottomY == null) return null
  const xs = joined.map(buoy => buoy.x)
  const ground = Math.min(...shown.map(buoy => buoy.groundY))
  const bottom = inst.earthBottomY
  const x1 = Math.max(Math.min(...xs) - ROOT_LEAD, (span?.x1 ?? -Infinity) + ROOT_SLACK)
  const x2 = Math.min(Math.max(...xs) + ROOT_TAIL, (span?.x2 ?? Infinity) - ROOT_SLACK)
  const y = Math.min(bottom - CLEAR_FLOOR, Math.max(ground + (bottom - ground) * ROOT_DEPTH, deepestInk(mask, x1, x2) + ROOT_W[1]))
  const soil = { shut: inst.shut, x1: span?.x1 ?? x1 - ROOT_SLACK, x2: span?.x2 ?? x2 + ROOT_SLACK, top: ground + ROOT_TOP_PAD, bottom: bottom + ROOT_OUT + ROOT_SLACK }
  const grows = growsIn(soil, mask)
  const keeps = keepsIn(soil, mask)
  const rng = createSeededRandom(ROOT_NET_SEED)
  const line = Path.even(RootNet.growLine(rng, [[x2, bottom + ROOT_OUT], [x2, y], [x1, y], [x1, bottom + ROOT_OUT]], grows))
  Growth.meander(rng, line, grows, ROOT_SWAY)
  RootNet.widen(line, ROOT_W[0], ROOT_W[1])
  Growth.thicken(rng, line, ROOT_THICK)
  const taken = Path.crowd()
  Path.take(taken, line)
  const ways = [line, reversedLine(line)]
  const roots = joined.map(buoy => clearRootOf(rng, buoy, ways, grows, mask))
  roots.forEach(root => Path.take(taken, root))
  const sides = createSeededRandom(ROOT_LETS_SEED)
  const limbs = [
    ...roots.flatMap(root => Growth.sprout(sides, root, keeps, StalkRoot.LIMBS, taken)),
    ...Growth.sprout(sides, line, keeps, ROOT_LIMBS, taken)
  ]
  const faint = Growth.faint(sides, [line], keeps, ROOT_FAINT, taken)
  //
  // Right of the trunk's end they stand: with no span given only the trunk keeps short of there.
  //
  const growsApart = growsIn({ ...soil, x2: span?.x2 ?? Infinity }, mask)
  const own = shown.filter(buoy => buoy.ownRoot).map(buoy => ownRootOf(rng, buoy, growsApart, bottom))
  own.forEach(root => Path.take(taken, root))
  return {
    lines: [line],
    roots: [...roots, ...own],
    limbs: [...limbs, ...own.flatMap(root => Growth.sprout(sides, root, keeps, StalkRoot.LIMBS, taken))],
    faint,
    key: shown.map(buoy => Math.round(buoy.x)).join(',') + (mask ? CLEAR_KEY : '')
  }
}
//
// An eye's root into the trunk (see CLEAR_TRIES): the first try that
// keeps clear of the ink, else the one that comes least into it — one try
// with no ink to heed.
//
function clearRootOf(rng, buoy, ways, grows, mask) {
  let best = null
  let bestHits = Infinity
  for (let n = 0; n < (mask ? CLEAR_TRIES : 1); n++) {
    const reach = CLEAR_REACH[n % CLEAR_REACH.length]
    const { main } = StalkRoot.lay(rng, { x: buoy.x, y: buoy.groundY, width: rootFootW(buoy), line: ways[n % ways.length], soil: grows, reach, sway: CLEAR_SWAY })
    const hits = inkHits(main, mask)
    if (hits < bestHits) {
      best = main
      bestHits = hits
    }
    if (!hits) break
  }
  return best
}
//
// A root of an eye's own (see OWN_WAY).
//
function ownRootOf(rng, buoy, grows, bottom) {
  const { x, groundY } = buoy
  const soil = (px, py) => py < groundY + StalkRoot.FREE || grows(px, py)
  const way = OWN_WAY.map(([aside, deep]) => [x + aside, groundY + (bottom - groundY) * deep])
  const end = [way[way.length - 1][0], bottom + ROOT_OUT]
  const root = Path.even(RootNet.growLine(rng, [[x, groundY - StalkRoot.TOP], [x, groundY + StalkRoot.DIP], ...way, end], soil))
  Growth.meander(rng, root, soil, CLEAR_SWAY)
  const width = rootFootW(buoy)
  RootNet.widen(root, width, width * OWN_SLIM)
  Growth.thicken(rng, root, ROOT_THICK, RootNet.NECK)
  return root
}
//
// An eye's root's width at the stalk's foot: as wide as the stalk shows
// there (its body and its contour, the root's own rim narrower).
//
function rootFootW(buoy) {
  return buoy.segmentWidth * BUOY_STALK_W + BUOY_CONTOUR_PAD - RootNet.THICK.look.contour
}
//
// The trunk's line run the other way (an eye's root then joins it the
// other way along it).
//
function reversedLine(line) {
  const long = line[line.length - 1].s
  return line.map(p => ({ ...p, s: long - p.s })).reverse()
}
//
// How many of a line's checks (every CLEAR_STEP px along it) fall in ink.
//
function inkHits(pts, mask) {
  if (!mask) return 0
  let hits = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CLEAR_STEP))
    for (let j = 1; j <= n; j++) isInked(mask, a.x + (b.x - a.x) * j / n, a.y + (b.y - a.y) * j / n) && hits++
  }
  return hits
}
//
// Where the roots' lines may grow (inside the span, under the ground line
// by ROOT_TOP_PAD px, clear of the ink), and where their side roots may.
//
function growsIn(soil, mask) {
  return (x, y) => x >= soil.x1 && x <= soil.x2 && y >= soil.top && y <= soil.bottom && !isShut(soil, x, y) && !isInked(mask, x, y)
}
function keepsIn(soil, mask) {
  return (x, y) => y >= soil.top && !isShut(soil, x, y) && !isInked(mask, x, y)
}
function isShut({ shut }, x, y) {
  return shut.some(box => x > box.x1 && x < box.x2 && y > box.y1 && y < box.y2)
}
//
// The trees' roots' ink (see CLEAR_CELL): one part a layer whose texture
// can be read; null with none.
//
function inkMaskOf(k, layers) {
  const parts = layers.map(layer => inkCellsOf(k, layer)).filter(Boolean)
  return parts.length ? parts : null
}
//
// A layer's ink as cells: set where any pixel in the cell is inked, grown
// by CLEAR_GAP all round (the grid padded by as much).
//
function inkCellsOf(k, layer) {
  const read = EarthMerge.readSpritePixels(k, layer.sprite)
  if (!read) return null
  const cell = CLEAR_CELL * (layer.density ?? 1)
  const grow = Math.ceil(CLEAR_GAP / CLEAR_CELL)
  const cols = Math.ceil(read.w / cell) + grow * 2
  const rows = Math.ceil(read.h / cell) + grow * 2
  const ink = new Uint8Array(cols * rows)
  for (let y = 0; y < read.h; y++) {
    const row = (Math.floor(y / cell) + grow) * cols + grow
    for (let x = 0; x < read.w; x++) read.pixels[(y * read.w + x) * RGBA + ALPHA_AT] >= CLEAR_ALPHA && (ink[row + Math.floor(x / cell)] = 1)
  }
  const cells = new Uint8Array(cols * rows)
  for (let i = 0; i < ink.length; i++) ink[i] && growCell(cells, cols, rows, i, grow)
  return { x: Math.round(layer.x) - grow * CLEAR_CELL, y: Math.round(layer.y) - grow * CLEAR_CELL, cols, rows, cells }
}
//
// Sets every cell within `grow` cells of cell i.
//
function growCell(cells, cols, rows, i, grow) {
  const cx = i % cols
  const cy = Math.floor(i / cols)
  for (let y = Math.max(0, cy - grow); y <= Math.min(rows - 1, cy + grow); y++) {
    for (let x = Math.max(0, cx - grow); x <= Math.min(cols - 1, cx + grow); x++) (x - cx) * (x - cx) + (y - cy) * (y - cy) <= grow * grow && (cells[y * cols + x] = 1)
  }
}
function isInked(mask, x, y) {
  if (!mask) return false
  for (let i = 0; i < mask.length; i++) {
    const part = mask[i]
    const cx = Math.floor((x - part.x) / CLEAR_CELL)
    const cy = Math.floor((y - part.y) / CLEAR_CELL)
    if (cx >= 0 && cy >= 0 && cx < part.cols && cy < part.rows && part.cells[cy * part.cols + cx]) return true
  }
  return false
}
//
// The world Y under the deepest ink over a span (-Infinity with none).
//
function deepestInk(mask, x1, x2) {
  let deepest = -Infinity
  mask?.forEach(part => {
    const from = Math.max(0, Math.floor((x1 - part.x) / CLEAR_CELL))
    const to = Math.min(part.cols - 1, Math.floor((x2 - part.x) / CLEAR_CELL))
    for (let cy = part.rows - 1; cy >= 0 && part.y + (cy + 1) * CLEAR_CELL > deepest; cy--) {
      for (let cx = from; cx <= to; cx++) {
        if (!part.cells[cy * part.cols + cx]) continue
        deepest = part.y + (cy + 1) * CLEAR_CELL
        break
      }
    }
  })
  return deepest
}
//
// The roots' tiles on this live k (baked once, see ROOT_TILE_W): nothing
// of them past the earth's bottom.
//
function rootTilesOf(inst) {
  if (inst.rootTiles) return inst.rootTiles
  inst.roots ??= layRoots(inst, null)
  const net = inst.roots
  inst.rootTiles = []
  if (!net) return inst.rootTiles
  const box = RootNet.boxOf([...net.lines, ...net.roots, ...net.limbs, ...net.faint], ROOT_BOX_PAD)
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
  Growth.paint(ctx, { faint: net.faint, limbs: net.limbs, lines: net.lines, necks: net.roots }, ROOT_INKS, 0, 0)
  net.buried && Earth.hideBehindFronts(ctx, net.buried, part)
}
//
// Buoys under a wood platform stay hidden, except the one holding the prize eye.
//
function isBuoyShown(inst, buoy) {
  return buoy.prizeEye || !chainBuoyXUnderWoodPlatform(buoy.x, inst.woodPlatformBands, inst.platformXMargin)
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
  if (!StalkMood.isCalm(buoy)) return
  buoy.blinkGap -= dt
  if (buoy.blinkGap > 0) return
  buoy.blinkLeft = BUOY_BLINK_SEC
  buoy.blinkGap = randomBuoyBlinkGap()
}
//
// Eases one stalk-eye's look towards what it watches this frame.
//
function updateBuoyGaze(inst, index, hero, sights, dt) {
  const buoy = inst.buoys[index]
  const eye = getChainBuoyEyePos(buoy, inst.time)
  const target = pickBuoyTarget(inst, index, eye.x, eye.y, hero, sights, dt)
  if (buoy.lookX === null) {
    buoy.lookX = target.x
    buoy.lookY = target.y
    return
  }
  const t = Math.min(1, dt * (StalkLean.isPosing(buoy) ? LOOK_CAUGHT_RATE : LOOK_EASE_RATE))
  buoy.lookX += (target.x - buoy.lookX) * t
  buoy.lookY += (target.y - buoy.lookY) * t
}
function updateBuoyAnger(buoy, dt) {
  const wanted = Number(buoy.seesHero)
  buoy.anger += (wanted - buoy.anger) * Math.min(1, dt * (wanted > buoy.anger ? ANGER.up : StalkLean.isPosing(buoy) ? ANGER.hide : ANGER.down))
}
function pickBuoyTarget(inst, index, eyeX, eyeY, hero, sights, dt) {
  const buoy = inst.buoys[index]
  const target = buoy.target
  const isBy = hero !== null && (buoy.isNear || Math.hypot(hero.x - eyeX, hero.y - eyeY) < HERO_LOOK_REACH)
  const isUnseen = isBy && hero.side !== 0 && (hero.x - buoy.x) * hero.side > 0
  buoy.seesHero = isUnseen && StalkMood.isCalm(buoy)
  if (buoy.watches) {
    target.x = buoy.watches.x
    target.y = buoy.watches.y
    return target
  }
  if (buoy.seesHero) {
    target.x = hero.x
    target.y = hero.y
    return target
  }
  if (StalkLean.isPosing(buoy)) return lookAside(inst, index, eyeX, eyeY, hero, dt)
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
  if (isBy) return lookAside(inst, index, eyeX, eyeY, hero, dt)
  buoy.wanderLeft -= dt
  if (buoy.wanderLeft <= 0) {
    buoy.wanderAngle = Math.random() * Math.PI * 2
    buoy.wanderLeft = WANDER_MIN_SEC + Math.random() * WANDER_RANGE_SEC
  }
  target.x = eyeX + Math.cos(buoy.wanderAngle) * WANDER_DIST
  target.y = eyeY + Math.sin(buoy.wanderAngle) * WANDER_DIST
  return target
}
function lookAside(inst, index, eyeX, eyeY, hero, dt) {
  const { target } = inst.buoys[index]
  const way = StalkLean.lookAside(inst.buoys, index, Math.atan2(hero.y - eyeY, hero.x - eyeX), dt)
  target.x = eyeX + Math.cos(way) * WANDER_DIST
  target.y = eyeY + Math.sin(way) * WANDER_DIST
  return target
}
function randomBuoyBlinkGap() {
  return BUOY_BLINK_MIN_INTERVAL + Math.random() * (BUOY_BLINK_MAX_INTERVAL - BUOY_BLINK_MIN_INTERVAL)
}
//
// Vertical chain with a gentle horizontal sine wave — segments stay mostly
// upright instead of rotating like a pendulum —, the whole of it laid over in an arc as it bows (forest-stalk-lean.js).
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
// One hard jerk to a side, the eye wide awake: whoever sat on it flies off.
//
function throwOff(inst, buoy, onShake) {
  const way = Math.random() < 0.5 ? -1 : 1
  const last = buoy.joltV.length - 1
  THROW.forEach((push, i) => i <= last && (buoy.joltV[last - i] += way * push / buoy.give.dense))
  buoy.anger = 1
  const eye = getChainBuoyEyePos(buoy, inst.time)
  onShake(eye.x, eye.y)
}
function breatheOut(inst, buoy, isOut, onBreath) {
  if (inst.hidden || !isBuoyShown(inst, buoy)) return
  const eye = getChainBuoyEyePos(buoy, inst.time)
  onBreath?.(eye.x, eye.y, isOut)
}
function eyeTop(inst, buoy, out) {
  const eye = getChainBuoyEyePos(buoy, inst.time)
  out.x = eye.x
  out.y = eye.y - (buoy.eyeRadius ?? BUOY_EYE_RADIUS)
}
//
// The knock: the hero (or the centipede's head) coming to the stalk's foot
// at ground level kicks the spring along its way — his leading edge
// (`face` px ahead of his middle the way he goes, this frame and the
// last) crossing it; `force`: how hard, a share of the hero's knock.
//
function knockBuoy(buoy, prevX, x, face, onGround, force = 1) {
  if (!onGround || buoy.joltCool > 0 || prevX === x || Math.abs(x - prevX) > JOLT_MAX_STEP) return
  const lead = Math.sign(x - prevX) * face
  if ((prevX + lead - buoy.x) * (x + lead - buoy.x) > 0) return
  buoy.joltV[0] += Math.sign(x - prevX) * JOLT_IMPULSE * force / buoy.give.dense
  buoy.joltCool = JOLT_COOLDOWN
}
//
// The hero as he goes through the leaves; put elsewhere at once he touches none.
//
function heroThrough(inst, x, y, dt) {
  const { heroBody: body, prevHeroX, prevHeroY } = inst
  const dx = x - (prevHeroX ?? x)
  const dy = y - (prevHeroY ?? y)
  const isMoved = dt > 0 && Math.abs(dx) <= JOLT_MAX_STEP && Math.abs(dy) <= JOLT_MAX_STEP
  body.x = x
  body.vx = isMoved ? dx / dt : 0
  body.share = Math.min(1, Math.abs(body.vx) / LEAF_HERO.run)
  body.fall = isMoved ? Math.max(-1, Math.min(1, dy / dt / LEAF_HERO.fall)) : 0
  return body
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
  const { stiff, damp } = buoy.give
  const last = d.length - 1
  for (let i = 0; i <= last; i++) {
    const below = i === 0 ? 0 : d[i - 1]
    const link = (below - d[i]) + (i === last ? 0 : d[i + 1] - d[i])
    const lighter = 1 + i * JOLT_LIGHTER
    v[i] += (stiff * (-JOLT_ANCHOR * d[i] + JOLT_LINK * lighter * link) - damp * JOLT_DAMPING * v[i]) * dt
  }
  for (let i = 0; i <= last; i++) d[i] += v[i] * dt
}
function buildBuoyChainPoints(buoy, time) {
  let x = buoy.x
  let straightX = buoy.x
  const points = buoy.chainPts
  points[0].x = x
  points[0].y = buoy.groundY
  const { horizScales: scales, bend, curl, segmentCount } = buoy
  const { sway, long, shiver } = StalkMood.stiffnessOf(buoy, time, stiffness)
  const basePhase = time * buoy.swaySpeed + buoy.seed
  const lag = buoy.swayLag
  const segLen = buoy.segmentLen * long
  const maxAcross = segLen * SEGMENT_MAX_LEAN
  for (let i = 0; i < segmentCount; i++) {
    x += Math.sin(basePhase - i * lag) * scales[i] * sway
    const from = points[i]
    const pt = points[i + 1]
    const wanted = x + shiver * ((i + 1) / segmentCount) + sway * buoy.joltD[i] * (JOLT_GAIN_FOOT + (JOLT_GAIN_TIP - JOLT_GAIN_FOOT) * (i + 1) / segmentCount)
    const across = Math.max(-maxAcross, Math.min(maxAcross, wanted - straightX))
    const up = Math.sqrt(segLen * segLen - across * across)
    const over = Math.abs(bend) > BEND_LEAST ? bend * ((i + 0.5) / segmentCount) ** curl : 0
    const cos = Math.cos(over)
    const sin = Math.sin(over)
    straightX += across
    pt.x = from.x + across * cos + up * sin
    pt.y = from.y + across * sin - up * cos
  }
  return points
}
//
// The stalk with no picture: its rim, then its body, tapering toward the eye.
//
function addPlainStalk(batch, { segmentWidth, chainPts }, colors) {
  const w = segmentWidth * BUOY_STALK_W
  addTaperedPass(batch, chainPts, w + BUOY_CONTOUR_PAD, w * BUOY_STALK_TIP_FRAC + BUOY_CONTOUR_PAD, colors.stalkContour)
  addTaperedPass(batch, chainPts, w, w * BUOY_STALK_TIP_FRAC, colors.stalk)
}
function addBuoyEye(inst, batch, buoy, points, colors, heroX, heroY) {
  const eye = points[points.length - 1]
  const scleraR = buoy.eyeRadius ?? BUOY_EYE_RADIUS
  const pupilR = buoy.pupilRadius ?? BUOY_PUPIL_RADIUS
  const pupil = buoyPupilPos(eye.x, eye.y, heroX, heroY, scleraR, pupilR, inst.pupilScratch)
  const rim = inst.painted ? BUOY_PAINTED_RIM : BUOY_EYE_CONTOUR_EXTRA
  inst.painted ? PolyBatch.addDisc(batch, pupil.x, pupil.y, pupilR, colors.pupil, BUOY_PUPIL_SIDES) : addEyeBerry(batch, eye.x, eye.y, scleraR, pupil.x, pupil.y, pupilR, colors, rim)
  buoy.squint > SQUINT_LEAST && addSquint(batch, eye.x, eye.y, scleraR, colors.stalk, colors.stalkContour, rim, buoy.squint)
  addLid(batch, eye.x, eye.y, scleraR, colors.stalk, colors.stalkContour, rim, buoy.lidClose)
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
