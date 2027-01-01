import * as FlowerPicture from '../utils/forest-water-flower-picture.js'
import * as AntPlace from '../utils/forest-ant-place.js'
import * as Shape from '../utils/forest-water-flower-shape.js'
import * as Stem from '../utils/forest-water-flower-stem.js'
import * as WaterDrop from '../utils/forest-water-drop.js'
import * as GroundWater from '../utils/forest-ground-water.js'
import * as OrganicMotion from '../utils/forest-organic-motion.js'
import * as Sound from '../../../utils/sound.js'
import { CFG } from '../../../cfg.js'
import { FOREST_CFG } from '../cfg.js'
import { FOREST_PAL } from '../utils/forest-palette.js'

//
// The water flower by the left big tree, its root reaching into the lake: a
// leafy bell hanging from an arched stem grows a drop of water out of its
// pipette. The drop starts tiny,
// swells and draws out longer as it fills, until it is full size. Whoever goes
// against the stem or the bell bends it right there, and that runs along it as a wave
// (forest-water-flower-stem.js). A hero landing by the stem shakes the whole
// plant from its foot up, and so does the centipede running past; a full-size drop tears off once the shake has died
// down, falls faster and faster, splashes on the ground and spreads into a
// puddle that soaks into the soil. After a while a new drop starts growing.
//
// While it hangs the drop is drawn behind the picture, so the bell covers
// its tip; the falling drop is drawn in front of the plant. Its leaves stir
// each by itself as something touches them, and with the stem's lower part.
//
const STATES = {
  GROWING: 'growing',
  RIPE: 'ripe',
  FALLING: 'falling',
  GONE: 'gone'
}
const PARAMS = FOREST_CFG.waterFlower
const COLORS = FOREST_PAL.waterFlower
const PHYSICS_STEP = 1 / 240
//
// How hard its bell is pushed as it stirs, winking at the hero (halo.js).
//
const STIR_PUSH = 1.6
//
// The leaves, in the picture's order: each one's own share of the push, the
// spring and its damping, so no two swing alike. A leaf goes along with the stem, LEAF_JOINT
// of the way up it, by LEAF_ALONG of its turn, stirs LEAF_STIR rad by itself at LEAF_STIR_SPEED,
// and gives way from its `least` to its `most` rad: down only as far as the
// ground is off its tip.
//
const LEAF_OWN = [
  { push: 1, stiff: 0.8, damp: 0.9, least: -0.35, most: 0.55 },
  { push: 1.15, stiff: 1.1, damp: 1, least: -0.55, most: 0.35 },
  { push: 0.85, stiff: 1.45, damp: 1.25, least: -0.1, most: 0.55 },
  { push: 1.3, stiff: 1.25, damp: 0.8, least: -0.55, most: 0.1 }
]
const LEAF_ALONG = 1.6
const LEAF_JOINT = 0.3
const LEAF_STIR = 0.02
const LEAF_STIR_SPEED = 0.9
const LEAF_SEED = 41.7
//
// Whoever goes past is BRUSH_REACH_MORE px wider than his own reach to the stem,
// BELL_HALF_W px to the bell, BELL_LONG px high over its mouth; the leaves are
// LEAVES_HIGH px high. The hero pushes as hard as can be at HERO_FULL_SPEED px/s, spread
// over STEM_SHARE places of the stem. The hero reaches HERO_REACH px either way
// and HERO_TALL px up from his feet; a longer step than HERO_JUMP_STEP px is no
// run but another place. The centipede runs from RUN_FROM px/s on (trotting home it does up to 280). A bite off the bell is a push PIERCE_SEC s long.
//
const BRUSH_REACH_MORE = 6
//
// The forest's ants on its stem: how many, and how far off its middle they go (px, foot and neck).
//
const ANTS = 3
const ANT_HALF = [3, 2]
const HERO_FULL_SPEED = 320
const BRUSH_MAX_DT = 0.033
const BELL_HALF_W = 24
const HERO_REACH = 24
const HERO_TALL = 78
const HERO_JUMP_STEP = 60
const BELL_LONG = 48
const LEAVES_HIGH = 40
const RUN_FROM = 310
const STEM_SHARE = 5
const PIERCE_SEC = 0.04
const MAX_FRAME_DT = 0.1
const SWAY_SEED = 13.7
const BREATH_SEED = 29.3
//
// Idle breathing of the drop (stretch share). A hanging drop's tip stays
// TIP_OVERLAP px up inside the bell; its tip grows from TIP_MIN to TIP_MAX
// radii as it fills (eased in, so it draws out late, just before it is
// ready to fall) and breathes a little while it waits.
//
const BREATH_AMOUNT = 0.025
const BREATH_SPEED = 1.3
const TIP_OVERLAP = 2
const TIP_MIN = 0.35
const TIP_MAX = 1.15
const TIP_GROW_POW = 2
const TIP_BREATH = 0.6
//
// Falling, the tip springs back from its hanging length to one set by the
// speed (TIP_PER_V radii per px/s, up to TIP_FALL_MAX), easing at
// TIP_RELAX per second.
//
const TIP_PER_V = 0.0012
const TIP_FALL_MAX = 0.7
const TIP_RELAX = 9
//
// The falling water lands in a few spots across the burst span.
//
const BURST_SPOTS = 5
const DROP_WATER = 1
const DETACH_DRIP_VOLUME = 0.12
const BURST_SPLASH_VOLUME = 0.32
//
// The drop tearing off is heard DRIP_HEAR px from the hero, its splash on
// the ground SPLASH_HEAR px, quieter the farther it is (Sound.heard).
//
const DRIP_HEAR = CFG.audio.hear.drip
const SPLASH_HEAR = CFG.audio.hear.splash
//
// The clear span around the flower: its plant's foot, plus the puddle a
// full drop makes under the heart (puddle reach as a share of its half
// width, the soaked rim goes a little past the water).
//
const CLEAR_PAD = 14
//
// Drawn while its stem's foot is this near the view (its root reaches about
// that far to the left).
//
const VIEW_PAD = 280
const PUDDLE_REACH = 1.4
//
// Now and then (every SIGH_GAP_MIN..+SIGH_GAP_RANGE seconds) the plant
// sighs: over SIGH_SEC its stem straightens a little (its end by SIGH_ANGLE
// rad, the way that lifts its bell), quick to rise and slow to sink back;
// the bell's heart, and the drop hanging from it, go along.
//
const SIGH_GAP_MIN = 10
const SIGH_GAP_RANGE = 8
const SIGH_SEC = 2.6
const SIGH_RISE_SHARE = 0.35
const SIGH_ANGLE = 0.07
const pictureByK = new WeakMap()

/**
 * Creates the flower on the ground line with an empty heart; its first
 * drop starts growing startDelay seconds later (0: at once). Needs
 * load(k) to have resolved first.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - World X of the stem's foot
 * @param {number} cfg.y - World Y of the ground line
 * @param {number} cfg.lakeX2 - World X of the lake's shore line, left of it (its root reaches the bank there)
 * @param {number} cfg.z - Draw layer of the plant and its drop
 * @param {number} [cfg.rootZ=cfg.z] - Draw layer of its root (over the soil, under the lake's water)
 * @param {number} [cfg.waterZ=cfg.z] - Draw layer of the spilt water (puddle, drops, burst ring)
 * @param {number} [cfg.startDelay] - Seconds before the first drop (the level's start pause)
 * @param {Object} [cfg.sfx] - Sound inst
 * @param {{x1: number, x2: number}} [cfg.rootArea] - Ground span that counts as the tree's roots
 * @param {Function} [cfg.onSoilWatered] - (position, amount) when a burst waters the roots
 * @returns {Object|null} Flower inst (null if the picture is not baked)
 */
export function create(cfg) {
  const { k, x, y, lakeX2, z, waterZ = z, rootZ = z, sfx = null, rootArea = null, onSoilWatered = null, startDelay = PARAMS.startDelay } = cfg
  const picture = pictureByK.get(k)
  if (!picture) return null
  const root = FlowerPicture.rootTo(k, x - lakeX2)
  const shape = Shape.create(k, picture)
  const inst = {
    shape,
    stem: Stem.create(),
    leaves: LEAF_OWN.map(() => OrganicMotion.create()),
    leafAngles: LEAF_OWN.map(() => 0),
    rootSprite: root.sprite,
    k,
    x,
    groundY: y,
    sfx,
    rootArea,
    onSoilWatered,
    picture,
    spotPos: k.vec2(x, y + picture.spot.dy),
    rootPos: k.vec2(x + root.dx, y + root.dy),
    heartX: x + picture.heart.x,
    heartY: y + picture.heart.y,
    hero: { x: null, reach: HERO_REACH, vx: 0, share: 0, force: 1, low: 0, tall: 0 },
    runnerX: null,
    sighWait: SIGH_GAP_MIN + Math.random() * SIGH_GAP_RANGE,
    sighT: null,
    dropLeft: 0,
    drop: WaterDrop.create(k, COLORS),
    ground: GroundWater.create({ k, groundY: y, params: PARAMS, colors: COLORS }),
    state: STATES.GONE,
    time: 0,
    clock: OrganicMotion.createClock(PHYSICS_STEP, MAX_FRAME_DT),
    growth: 0,
    filled: 0,
    regrowLeft: startDelay,
    sway: OrganicMotion.create(),
    wobble: OrganicMotion.create(),
    centre: { x: 0, y: 0 },
    fall: { x: 0, y: 0, vy: 0, r: 0, tip: 0 },
    ripeSpot: { x: 0, y: 0, r: 0, stage: 0 },
    wateredPos: { x: 0, y }
  }
  const obj = k.add([
    k.pos(0, 0),
    k.z(z),
    { draw() { onDraw(inst) } }
  ])
  obj.onUpdate(() => onUpdate(inst))
  inst.obj = obj
  inst.waterObj = k.add([
    k.pos(0, 0),
    k.z(waterZ),
    { draw() { onDrawSpiltWater(inst) } }
  ])
  inst.rootObj = k.add([
    k.pos(0, 0),
    k.z(rootZ),
    { draw() { onDrawRoot(inst) } }
  ])
  return inst
}

/**
 * Hides or shows the flower and its spilt water (it goes on living while
 * hidden).
 * @param {Object|null} inst - Flower inst
 * @param {boolean} hidden - True to hide
 */
export function setHidden(inst, hidden) {
  if (!inst) return
  inst.obj.hidden = hidden
  inst.waterObj.hidden = hidden
  inst.rootObj.hidden = hidden
}

/**
 * Bakes the flower's picture once per live k (waits for it to load).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} Baked picture (null if it failed to load)
 */
export async function load(k) {
  const picture = await FlowerPicture.load(k, PARAMS.height)
  picture && pictureByK.set(k, picture)
  return picture
}

/**
 * Where the stem's foot goes for the flower's heart (and the drop hanging
 * from it) to be right above a world X (no picture needed).
 * @param {number} heartX - World X the heart should hang above
 * @returns {number} World X of the stem's foot (whole px, so the picture stays sharp)
 */
export function footXUnderHeart(heartX) {
  return Math.round(heartX - FlowerPicture.layout(PARAMS.height).heart.x)
}

/**
 * Ground span the flower and its puddle take, for the level to keep free
 * of plants, stones and grass.
 * @param {number} x - World X of the stem's foot
 * @returns {{x1: number, x2: number}}
 */
export function clearSpan(x) {
  const picture = FlowerPicture.layout(PARAMS.height)
  const puddle = PARAMS.puddleWidth * PUDDLE_REACH
  const heartX = x + picture.heart.x
  return {
    x1: Math.min(x + picture.dx, heartX - puddle) - CLEAR_PAD,
    x2: Math.max(x + picture.dx + picture.w, heartX + puddle) + CLEAR_PAD
  }
}

/**
 * The water falling from the flower, while it falls.
 * @param {Object|null} inst - Flower inst
 * @returns {{x: number, y: number, r: number}|null} Its centre and radius (world px)
 */
export function fallingWater(inst) {
  return inst?.state === STATES.FALLING ? inst.fall : null
}

/**
 * The falling water hits something on its way down and bursts right away,
 * splashing onto the ground under it.
 * @param {Object} inst - Flower inst
 */
export function burstFallingWater(inst) {
  inst.state === STATES.FALLING && burst(inst)
}

/**
 * Whether a full-size drop hangs in the flower and is not already
 * shaken loose.
 * @param {Object|null} inst - Flower inst
 * @returns {boolean}
 */
export function isRipe(inst) {
  return inst?.state === STATES.RIPE && !(inst.dropLeft > 0)
}

/**
 * Where the full-size drop hangs now.
 * @param {Object} inst - Flower inst
 * @returns {{x: number, y: number, r: number, stage: number}} Its centre and radius (world px, reused object), and which of the flower's drops it is
 */
export function ripeSpot(inst) {
  const spot = inst.ripeSpot
  spot.r = hangingRadius(inst)
  spot.stage = inst.filled
  hangingCentre(inst, spot.r, 1 + inst.wobble.value, spot)
  return spot
}

/**
 * It stirs as it winks (halo.js): its full-size drop swings, or, while that is
 * still growing, the bell does.
 * @param {Object} inst - Flower inst
 * @param {{turn: number, wide: number, tall: number}} move - How, from now on: its turn, radians
 */
export function stir(inst, move) {
  inst.stir = move
}

/**
 * Draws the flower itself once more as it winks (halo.js).
 * @param {Object} inst - Flower inst
 * @param {Object} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function onDrawLight(inst, paint) {
  Shape.drawLeaves(inst.shape, false, paint)
  Shape.drawStem(inst.shape, paint)
  Shape.drawLeaves(inst.shape, true, paint)
}

/**
 * Draws its full-size drop once more as that winks (halo.js).
 * @param {Object} inst - Flower inst
 * @param {Object} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function onDrawDropLight(inst, paint) {
  const r = hangingRadius(inst)
  const stretch = 1 + inst.wobble.value
  const c = hangingCentre(inst, r, stretch, inst.centre)
  WaterDrop.drawLight(inst.drop, c.x, c.y, r, stretch, hangingTip(inst, r), -dropTurn(inst), paint)
}

/**
 * Something ran past: it bends the stem and the bell where it goes against them,
 * and every leaf it goes through by itself.
 * @param {Object|null} inst - Flower inst
 * @param {{x: number, reach: number, vx: number, share: number, force: number, tall: number, low?: number}} mover - What runs (the grass's mover, forest-grass.js), from `low` to `tall` px over the ground
 * @param {number} dt - Frame delta (s)
 */
export function onBrushed(inst, mover, dt) {
  if (!inst || mover.reach <= 0 || !mover.vx) return
  const push = Math.sign(mover.vx) * mover.share * mover.force
  const { low = 0, tall } = mover
  low < LEAVES_HIGH && brushLeaves(inst, mover, push * PARAMS.leafPush * dt)
  brushStem(inst, mover, push, low, tall, dt)
  const { heart } = inst.shape
  const near = 1 - Math.abs(mover.x - inst.x - heart.x) / (mover.reach + BELL_HALF_W)
  near > 0 && tall > -heart.y && low < BELL_LONG - heart.y && Stem.touchBell(inst.stem, push * near, dt)
}

/**
 * The hero goes past, on the ground or in the air (see onBrushed).
 * @param {Object|null} inst - Flower inst
 * @param {{x: number, footY: number}|null} hero - Where he is (null: not to be felt now)
 * @param {number} dt - Frame delta (s)
 */
export function onHeroPassing(inst, hero, dt) {
  if (!inst || dt <= 0) return
  const mover = inst.hero
  const moved = hero && mover.x !== null ? hero.x - mover.x : 0
  mover.x = hero ? hero.x : null
  mover.vx = Math.abs(moved) > HERO_JUMP_STEP ? 0 : moved / dt
  mover.share = Math.min(1, Math.abs(mover.vx) / HERO_FULL_SPEED)
  if (!hero) return
  mover.low = inst.groundY - hero.footY
  mover.tall = mover.low + HERO_TALL
  onBrushed(inst, mover, dt)
}

/**
 * Something bit the full-size drop: the bell is jerked and the drop tears
 * off at once.
 * @param {Object|null} inst - Flower inst
 * @returns {boolean} Whether a drop tore off
 */
export function pierce(inst) {
  if (!isRipe(inst)) return false
  Stem.jerkBell(inst.stem, 1, PIERCE_SEC)
  detach(inst)
  return true
}

/**
 * What of it the forest's ants crawl over: its stem, wherever that sways, up to the bell.
 * @param {Object} inst - Water flower inst
 * @param {number} z - The flower's draw z
 * @returns {Object} Place (forest-ant-place.js)
 */
export function antPlace(inst, z) {
  const { shape: { line }, x, groundY } = inst
  return AntPlace.onLine({ line, half: ANT_HALF, from: { x, y: groundY }, z, ants: ANTS, isShown: () => !inst.obj.hidden })
}

/**
 * Reports a hero landing on the ground. Near the stem's foot it shakes the
 * plant and the hanging drop; a full-size drop tears off and falls once
 * the shake has died down (shakeDropDelay).
 * @param {Object} inst - Flower inst
 * @param {number} heroX - World X of the hero's feet
 * @returns {boolean} Whether the landing shook the drop loose
 */
export function onHeroLanded(inst, heroX) {
  if (!inst || Math.abs(heroX - inst.x) > PARAMS.landingRadius) return false
  Stem.kick(inst.stem, Math.sign(inst.x - heroX) || 1)
  return shakeDrop(inst, heroX)
}

/**
 * The centipede goes by: at a run under the full-size drop it shakes it loose, as a landing does; at a walk (under RUN_FROM) it does not.
 * @param {Object|null} inst - Flower inst
 * @param {{x: number}|null} head - Its head (null: it is not about)
 * @param {number} dt - Frame delta (s)
 */
export function onCentipede(inst, head, dt) {
  if (!inst || dt <= 0) return
  const moved = head && inst.runnerX !== null ? Math.abs(head.x - inst.runnerX) : 0
  inst.runnerX = head ? head.x : null
  const isRunning = moved / dt > RUN_FROM && moved < HERO_JUMP_STEP
  isRunning && isRipe(inst) && Math.abs(head.x - inst.heartX) < PARAMS.landingRadius && shakeDrop(inst, head.x)
}

//
// The hanging drop is jolted away from `fromX`: a full-size one tears off in a moment.
//
function shakeDrop(inst, fromX) {
  if (inst.state !== STATES.GROWING && inst.state !== STATES.RIPE) return false
  inst.sway.velocity += PARAMS.landingSwayKick * Math.sign(inst.heartX - fromX || 1)
  inst.wobble.velocity += PARAMS.landingWobbleKick
  if (inst.state !== STATES.RIPE || inst.dropLeft > 0) return false
  inst.dropLeft = PARAMS.shakeDropDelay
  return true
}

//
// The stem moves the flower's heart first, then fixed-step springs, growth,
// the delayed tear-off, fall and the spilt water.
//
function onUpdate(inst) {
  const dt = inst.k.dt()
  const steps = OrganicMotion.consumeSteps(inst.clock, dt)
  for (let i = 0; i < steps; i++) Stem.step(inst.stem, PHYSICS_STEP)
  Stem.pose(inst.stem, inst.time, sighAngle(inst, dt))
  updateLeaves(inst, dt)
  Shape.pose(inst.shape, inst.x, inst.groundY, inst.stem, inst.leafAngles)
  inst.heartX = inst.x + inst.shape.heart.x
  inst.heartY = inst.groundY + inst.shape.heart.y
  for (let i = 0; i < steps; i++) {
    inst.time += PHYSICS_STEP
    stepSprings(inst, PHYSICS_STEP)
    inst.state === STATES.FALLING && stepFall(inst, PHYSICS_STEP)
  }
  updateGrowth(inst, dt)
  updateDrop(inst, dt)
  GroundWater.onUpdate(inst.ground, dt)
}
//
// A hanging drop (the bell covers its tip), the plant, the moss spot at its
// foot, then the falling drop in front of them. The spot stays put while
// the plant shakes.
//
function isFlowerInView(inst) {
  const k = inst.k
  const camX = k.getCamPos().x
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const half = k.width() / (2 * zoom) + VIEW_PAD
  return inst.x >= camX - half && inst.x <= camX + half
}
function onDraw(inst) {
  if (!isFlowerInView(inst)) return
  const { state } = inst
  const hanging = state === STATES.GROWING || state === STATES.RIPE
  hanging && drawHanging(inst)
  Shape.drawLeaves(inst.shape, false, null)
  Shape.drawStem(inst.shape, null)
  Shape.drawLeaves(inst.shape, true, null)
  inst.k.drawSprite({ sprite: inst.picture.spot.sprite, pos: inst.spotPos, anchor: 'center' })
  state === STATES.FALLING && drawFalling(inst)
}
//
// Spilt water on its own layer, in front of the ground plants round the
// tree's foot: wet soil and puddle, splash drops.
//
function onDrawSpiltWater(inst) {
  if (!isFlowerInView(inst)) return
  GroundWater.drawSoil(inst.ground)
  GroundWater.drawSplash(inst.ground)
}
function onDrawRoot(inst) {
  if (!isFlowerInView(inst)) return
  inst.k.drawSprite({ sprite: inst.rootSprite, pos: inst.rootPos, anchor: 'topleft' })
}
//
// The sway swings the hanging drop round the flower's heart on a slow
// drift; the wobble is the drop's squash, breathing a little at rest.
//
function stepSprings(inst, h) {
  isRipe(inst) || Stem.jerkBell(inst.stem, (inst.stir?.turn ?? 0) * STIR_PUSH, h)
  const t = inst.time
  const hanging = inst.state === STATES.GROWING || inst.state === STATES.RIPE
  const swayTarget = hanging ? PARAMS.swayAmplitude * OrganicMotion.drift(t, SWAY_SEED, PARAMS.swaySpeed) : 0
  OrganicMotion.step(inst.sway, swayTarget, PARAMS.swayStiffness, PARAMS.swayDamping, h)
  const breath = BREATH_AMOUNT * OrganicMotion.drift(t, BREATH_SEED, BREATH_SPEED)
  OrganicMotion.step(inst.wobble, breath, PARAMS.wobbleStiffness, PARAMS.wobbleDamping, h)
}
//
// What goes past pushes every place of the stem it reaches.
//
function brushStem(inst, mover, push, low, tall, dt) {
  const { line } = inst.shape
  const last = line.length - 1
  for (let i = 1; i <= last; i++) {
    const { x, y } = line[i]
    if (-y < low || -y > tall) continue
    const near = 1 - Math.abs(mover.x - inst.x - x) / (mover.reach + BRUSH_REACH_MORE)
    if (near <= 0) continue
    const before = line[i - 1]
    const upright = (before.y - y) / (Math.hypot(x - before.x, y - before.y) || 1)
    Stem.touch(inst.stem, i / last, push * near / STEM_SHARE, upright, dt)
  }
}
//
// Every leaf on its own spring, and along with the stem (see LEAF_OWN).
//
function updateLeaves(inst, dt) {
  const h = Math.min(dt, BRUSH_MAX_DT)
  const stemTurn = Stem.turnAt(inst.stem, LEAF_JOINT)
  inst.leaves.forEach((leaf, i) => {
    const own = LEAF_OWN[i]
    const rest = LEAF_STIR * OrganicMotion.drift(inst.time, LEAF_SEED * (i + 1), LEAF_STIR_SPEED)
    OrganicMotion.step(leaf, rest, PARAMS.leafStiffness * own.stiff, PARAMS.leafDamping * own.damp, h)
    const turn = leaf.value + stemTurn * LEAF_ALONG
    const end = turn < 0 ? own.least : own.most
    inst.leafAngles[i] = Math.tanh(turn / end) * end
  })
}
function brushLeaves(inst, mover, push) {
  inst.shape.leaves.forEach(({ x1, x2 }, i) => {
    const off = Math.max(inst.x + x1 - mover.x, mover.x - inst.x - x2, 0)
    const near = 1 - off / mover.reach
    near > 0 && (inst.leaves[i].velocity += push * near * LEAF_OWN[i].push)
  })
}
//
// The sigh's turn this frame (see SIGH_GAP_MIN): a smooth rise over
// SIGH_RISE_SHARE of it, then a slower ease back.
//
function sighAngle(inst, dt) {
  if (inst.sighT === null) {
    inst.sighWait -= dt
    inst.sighWait <= 0 && (inst.sighT = 0)
    return 0
  }
  inst.sighT += dt / SIGH_SEC
  if (inst.sighT >= 1) {
    inst.sighT = null
    inst.sighWait = SIGH_GAP_MIN + Math.random() * SIGH_GAP_RANGE
    return 0
  }
  const t = inst.sighT
  const u = t < SIGH_RISE_SHARE ? t / SIGH_RISE_SHARE : 1 - (t - SIGH_RISE_SHARE) / (1 - SIGH_RISE_SHARE)
  const lift = -Math.sign(inst.picture.heart.x || 1)
  return lift * SIGH_ANGLE * u * u * (3 - 2 * u)
}
//
// A shaken full-size drop holds on until the shake has died down.
//
function updateDrop(inst, dt) {
  if (!(inst.dropLeft > 0)) return
  inst.dropLeft = Math.max(0, inst.dropLeft - dt)
  inst.dropLeft === 0 && inst.state === STATES.RIPE && detach(inst)
}
function stepFall(inst, h) {
  const { fall } = inst
  fall.vy += PARAMS.fallGravity * h
  fall.y += fall.vy * h
  const tipTarget = fall.r * Math.min(TIP_FALL_MAX, fall.vy * TIP_PER_V)
  fall.tip += (tipTarget - fall.tip) * Math.min(1, h * TIP_RELAX)
  fall.y + fall.r * fallStretch(inst) >= inst.groundY && burst(inst)
}
//
// The drop swells fast at first and slows into its full size; after a
// burst the flower stays bare for a while before the next one starts.
//
function updateGrowth(inst, dt) {
  if (inst.state === STATES.GROWING) {
    inst.growth = Math.min(1, inst.growth + dt / PARAMS.dropGrowDuration)
    inst.growth >= 1 && ripen(inst)
    return
  }
  if (inst.state !== STATES.GONE) return
  inst.regrowLeft -= dt
  if (inst.regrowLeft > 0) return
  inst.growth = 0
  inst.state = STATES.GROWING
}
function ripen(inst) {
  inst.state = STATES.RIPE
  inst.filled++
}
function hangingRadius(inst) {
  const g = 1 - inst.growth
  return PARAMS.dropMaxRadius * (1 - g * g)
}
//
// How far a hanging drop's tip reaches over its belly: short while it is
// small, drawn out as it fills, breathing with the wobble.
//
function hangingTip(inst, r) {
  const fill = Math.pow(inst.growth, TIP_GROW_POW)
  return r * (TIP_MIN + (TIP_MAX - TIP_MIN) * fill + inst.wobble.value * TIP_BREATH)
}
//
// The drop hangs from the bell by its tip (TIP_OVERLAP up inside it), lower
// as it grows and draws out, and the sway turns it round the heart.
//
function hangingCentre(inst, r, stretch, out) {
  const a = dropTurn(inst)
  const reach = hangingTip(inst, r) + r * stretch - TIP_OVERLAP
  out.x = inst.heartX + Math.sin(a) * reach
  out.y = inst.heartY + Math.cos(a) * reach
  return out
}
//
// How far the hanging drop has swung: swaying, and stirring as it winks.
//
function dropTurn(inst) {
  return inst.sway.value + (isRipe(inst) ? inst.stir?.turn ?? 0 : 0)
}
function drawHanging(inst) {
  const r = hangingRadius(inst)
  const stretch = 1 + inst.wobble.value
  const c = hangingCentre(inst, r, stretch, inst.centre)
  WaterDrop.draw(inst.drop, c.x, c.y, r, stretch, hangingTip(inst, r), -dropTurn(inst))
}
function drawFalling(inst) {
  const { fall } = inst
  WaterDrop.draw(inst.drop, fall.x, fall.y, fall.r, fallStretch(inst), fall.tip, 0)
}
function fallStretch(inst) {
  return 1 + inst.wobble.value + Math.min(PARAMS.fallMaxStretch, inst.fall.vy * PARAMS.fallStretch)
}
//
// Torn off where it hangs: the drop starts falling from rest with a wobble
// from the snap, its drawn-out tip springing back as it goes.
//
function detach(inst) {
  const { fall } = inst
  const r = hangingRadius(inst)
  hangingCentre(inst, r, 1 + inst.wobble.value, fall)
  fall.vy = 0
  fall.r = r
  fall.tip = hangingTip(inst, r)
  inst.wobble.velocity -= PARAMS.landingWobbleKick
  inst.state = STATES.FALLING
  playSfx(inst, Sound.playDripSound, DETACH_DRIP_VOLUME, DRIP_HEAR)
}
//
// The water hits the ground: it slaps down and runs out with a crown
// throwing drops, lands across the burst span and the roots there drink.
//
function burst(inst) {
  const { fall } = inst
  const halfW = fall.r * PARAMS.burstSpread
  for (let i = 0; i < BURST_SPOTS; i++) {
    const u = BURST_SPOTS > 1 ? i / (BURST_SPOTS - 1) * 2 - 1 : 0
    GroundWater.addWater(inst.ground, fall.x + halfW * u, DROP_WATER / BURST_SPOTS)
  }
  GroundWater.slap(inst.ground, fall.x, fall.r)
  GroundWater.splash(inst.ground, fall.x, PARAMS.burstSplashDrops, halfW, PARAMS.burstSplashPower)
  waterRoots(inst, fall.x)
  playSfx(inst, Sound.playSplashSound, BURST_SPLASH_VOLUME, SPLASH_HEAR)
  inst.wobble.value = 0
  inst.wobble.velocity = 0
  inst.regrowLeft = PARAMS.regrowDelay
  inst.state = STATES.GONE
}
function waterRoots(inst, x) {
  const { rootArea } = inst
  if (!inst.onSoilWatered || !rootArea || x < rootArea.x1 || x > rootArea.x2) return
  inst.wateredPos.x = x
  inst.onSoilWatered(inst.wateredPos, DROP_WATER)
}
//
// A sound of the drop, from where the drop is: as loud as it is heard
// `reach` px round the hero (Sound.heard), nothing out of earshot.
//
function playSfx(inst, play, volume, reach) {
  if (!inst.sfx || inst.obj.hidden) return
  const near = Sound.heard(inst.sfx, inst.fall.x, inst.fall.y, reach)
  near > 0 && play(inst.sfx, volume * near, inst.fall.x)
}
