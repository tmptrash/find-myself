import * as Picture from '../utils/forest-valera-picture.js'
import * as Body from '../utils/forest-valera-body.js'
import * as Coil from '../utils/forest-valera-coil.js'
import * as Flight from '../utils/forest-valera-flight.js'
import * as Root from '../utils/forest-valera-root.js'
import * as Sap from '../utils/forest-valera-sap.js'
import * as Sound from '../../../utils/sound.js'
import * as Hearing from '../../../utils/hearing.js'
import { CFG } from '../../../cfg.js'
import { FOREST_CFG } from '../cfg.js'
import { FOREST_PAL } from '../utils/forest-palette.js'

//
// Valera: a small lizard with a dragonfly's four wings. It goes through a row
// of stops (a branch or the ground), standing there on its hind legs, its tail
// wound round the wood or gone into the soil, where it puts down a root,
// asleep and breathing while the hero is far; near, it wakes and looks at
// him with its light pupils (else they dart about the black eyes). Down on the
// ground, it stabs its sharp tail into it like a spear (see STAB), and that grows
// into a root; on a stone, which it cannot pierce, its tail only lies along it (drape). Once he
// gets to its stop (a branch stop: he stands on it; a ground stop: its own
// check says so), or that stop is shut to it (its isShut), it
// cries out (chased on by him: see CRY), lets go with its tail and flies on to
// the next open stop as a snake with wings would: by one flowing way, its body
// drawn along behind it (utils/forest-valera-flight.js, forest-valera-rope.js). At the last
// one it stays for good, only looking at the hero as he comes (a resting
// one leaves each stop after a random rest instead, from the last one back to
// the first, and sleeps it out whoever is near, but for its first PARAMS.doze s). A bomb falling anywhere sends it up: it
// flies about over its stop for a while (see SCARE) and comes down onto the same one (startle). Whoever comes running up to it wakes it (see COMER); from the centipede it flies up before it is there and stays
// over its stop till it has gone (see FOE); a stop whose `isTaken` says so it leaves for the air above it too, and stays up there for as long. Come to a new stop, it sleeps there first (PARAMS.nap), whoever was near before; chased on
// meanwhile, it wakes when it has slept and only then flies on. How it is drawn: utils/forest-valera-body.js.
//
const STATES = {
  SIT: 'sit',
  CRY: 'cry',
  LET_GO: 'letGo',
  FLY: 'fly',
  HOVER: 'hover',
  SCARE: 'scare',
  LAND: 'land',
  TAKE_HOLD: 'takeHold'
}
export const PERCH = {
  GROUND: 'ground',
  BRANCH: 'branch'
}
export const WOOD = Coil.WOOD
const PARAMS = FOREST_CFG.valera
const COLORS = FOREST_PAL.valera
const TAU = Math.PI * 2
const MAX_FRAME_DT = 0.1
const VIEW_MARGIN = 160
const GROUND_NEAR = 140
//
// It turns to face its flight once it goes sideways faster than FACE_MIN_V
// px/s, but not while it hovers; else it turns to a hero
// within wakeReach (once he is FACE_HERO_DEAD px to one side) or keeps its side.
// Turning round takes TURN_SEC, the tail comes after in TAIL_TURN_SEC; on a branch, turned
// round for TAIL_STAYS s, it unwinds its tail and winds it round the wood behind it again; in the
// air, its whole long body swinging after its neck, AIR_TURN_SEC.
//
const FACE_MIN_V = 45
const FACE_HERO_DEAD = 12
const TURN_SEC = 0.34
const TAIL_TURN_SEC = 0.42
const TAIL_STAYS = 0.6
const AIR_TURN_SEC = 0.8
//
// Its wings are heard while they beat, quieter the farther it is from the hero
// as every sound of the level (utils/hearing.js), gone HUM_HEAR px off; they
// beat faster by HUM_RATE_PER_V per px/s of its speed.
//
const HUM_HEAR = CFG.audio.hear.valera
const HUM_RATE_PER_V = 0.0005
const HUM_LEAST_BEAT = 0.05
//
// The body in the air: a push forward dips its nose and a stop lifts it
// (PITCH.push rad a px/s²), going up lifts it too (PITCH.climb rad a px/s), up
// to PITCH.most, on a spring (PITCH.stiff, damp) that swings past a little. The
// neck points up as steeply as RISE.hang (rad) while it hangs in the air, as
// RISE.glide at full speed (RISE.fast px/s), and after its way up or down (climb),
// over at RISE.rate a second; the rest of the body comes after it as a rope does
// (forest-valera-body.js). The wave runs down it WAVE.hang times a second as it
// hangs in the air, WAVE.glide at full speed, WAVE.perch on a perch.
//
const PITCH = { push: 0.00022, climb: 0.001, most: 0.5, stiff: 60, damp: 11 }
const RISE = { hang: 0.95, glide: 0.22, fast: 300, climb: 0.0016, least: -0.45, most: 1.25, rate: 4 }
const WAVE = { perch: 0.28, hang: 0.45, glide: 1.1 }
//
// It crouches before it takes off (CROUCH.low) and springs up; landing it goes
// down on its legs by the speed it comes with (CROUCH.land a px/s) and up again,
// on a spring. It leans after its eyes at LEAN_RATE a second.
//
const CROUCH = { low: 0.9, land: 0.05, stiff: 130, damp: 11, most: 1.1, least: -0.35 }
const LEAN_RATE = 3
//
// Share of the landing descent after which it counts as practically landed (the
// film's camera goes to it then).
//
const NEARLY_LANDED_AT = 0.8
//
// Chased on by the hero it cries out first, once, for `sec` s, its eyes on him: it
// throws its wings up and hops `hop` px for `hopSec` s,
// its hands held up all the while (`raise` s to raise them).
//
const CRY = { sec: 0.5, hop: 5, hopSec: 0.2, raise: 0.12 }
const FLICK_SEC = 0.3
//
// The way: a lift, then from point to point — one every ROUTE_EVERY px or so of
// the way, ROUTE_LEAST..MOST of them —, WANDER_X px either side of the straight
// way and anywhere from the lower end up to RISE_MAX px over the higher one, but
// never more than ROUTE_HEADROOM px over the lift or the end, whichever is
// higher (so it stays in view); with BACKTRACK_CHANCE a point is BACK_MIN..MAX px
// the other way instead: there it turns round and comes back. The way stays within
// ROUTE_MARGIN px of its stops and ends LAND_CLEAR px over the spot.
//
// Chased on by the hero it shows him the way instead: over LEAD_POINTS points,
// never back, all of it in LEAD_SEC s at most.
//
const LEAD_SEC = 3
const LEAD_POINTS = 2
const TAKEOFF_LIFT = 84
const ROUTE_EVERY = 230
const ROUTE_LEAST = 2
const ROUTE_MOST = 5
const WANDER_X = 60
const RISE_MAX = 90
const ROUTE_HEADROOM = 40
const BACKTRACK_CHANCE = 0.25
const BACK_MIN = 60
const BACK_MAX = 140
const ROUTE_MARGIN = 120
const LAND_CLEAR = 30
//
// So near across (px) it is over its stop as it flies.
//
const OVER_GOAL = 60
//
// Light pupils in the painted black eyes dart like an insect's: a new
// spot every DART_MIN..MAX s (snapping there at EYE_SNAP); a hero within
// wakeReach they stay on (all the way round once he is EYE_LOOK_FULL px off).
// Asleep, the lids come down (EYE_OPEN_SPEED); awake, it blinks every BLINK s for
// BLINK_SEC. Its head turns after its eyes by LOOK_TURN rad, at LOOK_RATE.
//
const DART_MIN = 0.12
const DART_MAX = 0.45
const EYE_SNAP = 32
const EYE_LOOK_FULL = 90
const EYE_OPEN_SPEED = 2.5
const BLINK = { min: 1.8, max: 5 }
const BLINK_SEC = 0.13
const LOOK_TURN = 0.26
const LOOK_RATE = 5
//
// Asleep on its perch it breathes once every BREATH_SEC, awake less deep
// (BREATH_AWAKE). Falling asleep and waking take SLEEP_FADE_SEC.
//
const BREATH_SEC = 2.6
const BREATH_AWAKE = 0.35
const SLEEP_FADE_SEC = 1.2
//
// One that comes within COMER.near px of its head wakes it, from its nap too, and is looked at till it is
// COMER.gone px off; COMER.stay s later it may nod off again.
//
const COMER = { near: 230, gone: 320, stay: 2.5 }
//
// The centipede it flies up from: once it would be there within FOE.sec s at the pace it comes at (no farther than FOE.far px yet),
// or is FOE.close px off, until it is FOE.clear px off and not coming; off after someone, still down in its cave, as soon as it starts up (no farther than FOE.far px). Up from it
// it is as quick as from a bomb (SCARE.letGo, unwind). One farther than FOE.high px under or over its stop it does not mind.
// Its pace is taken smoothed, at FOE.ease a second.
//
const FOE = { sec: 2.2, far: 900, close: 170, clear: 300, high: 290, ease: 8 }
//
// It goes from lying level in the air to standing on its hind legs, and back, in
// STAND_SEC s, softly from the start to the end of it; coming down it stands up over the last part of the descent, from
// REACH_AT of it on. Its wings start and stop beating in BEAT_SEC s.
//
const STAND_SEC = 0.45
const REACH_AT = 0.35
const BEAT_SEC = 0.22
//
// Taking hold of the ground: it throws its tail up over its back and takes aim
// for `aim` s, stretching up as it does (`rise` of a crouch), runs it in within `thrust` s — its
// body coming down after it (`drop`, rad/s of the crouch) and the earth thrown
// up —, stays so for `stuck` s, the tail trembling in the ground (QUIVER: px at first,
// how fast, gone in `fade` s or so), then the root grows.
//
const STAB = { aim: 0.5, thrust: 0.09, stuck: 0.28, rise: -0.32, drop: 9 }
const QUIVER = { px: 3.2, hz: 17, fade: 0.09 }
//
// Hovering over its stop while that is taken: HOVER.up px
// over it, drifting round a lying eight, HOVER.x and HOVER.y px either way, hz
// times a second, its body hanging and swinging under it. After HOVER.stay s, or that long
// after the stop is no longer taken, it comes down.
//
const HOVER = { up: 200, x: 38, y: 11, hz: 0.16, stay: 1.2 }
//
// Frightened by a falling bomb it is up within SCARE.letGo s (off a branch SCARE.unwind) and flies about for SCARE.min..max s: from
// one side of its stop to the other, SCARE.near..far px off it and low..high px over it, at SCARE.speed of its usual pace.
//
const SCARE = { min: 5, max: 8, near: 90, far: 250, low: 110, high: 230, speed: 0.75, letGo: 0.15, unwind: 0.45 }
const pictureByK = new WeakMap()

/**
 * Creates Valera sitting at one of the stops. Needs load(k) to have
 * resolved first. Each stop is where it sits and what chases it on: a stop
 * with heroOn leaves once that check is true. A stop whose isShut is true is
 * left at once and passed over. At the last stop it stays, whoever comes; while a stop's isTaken
 * is true it hangs in the air `hoverUp` px over it.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<{x: number, y: number, perch: string, heroOn?: Function, isShut?: () => boolean, wood?: Object, soil?: Object, drape?: Array<[number, number]>, isTaken?: () => boolean, hoverUp?: number, drawLip?: (x: number) => void}>} cfg.stops - Its stops in order (perch: PERCH.BRANCH or PERCH.GROUND; y the surface it stands on; wood: the branch there, one of WOOD; soil: the ground there, forest-valera-root.js settle()'s, and the layer of the root in it, `z`, if not rootsZ, behind what it stands on; drape: it is of stone, the way its tail lies over it, px from the spot, all of it to one side; drawLip: draws the ground's edge before the tail run into it at X)
 * @param {{min: number, max: number}|null} [cfg.rest=null] - With it, it ignores the hero and leaves every stop after a random rest of min..max seconds, round and round
 * @param {number} [cfg.scale=1] - Drawn size (a scene painted smaller than the level); it lives in its own space, its stops and hero given there (screen / scale)
 * @param {number} [cfg.startStop=0] - Stop it starts at (the first if there is no such stop)
 * @param {Function} cfg.getHeroPos - () => {x, y} of the hero's middle, or null
 * @param {Function} [cfg.getEarPos] - () => {x, y} its wings are heard from (defaults to getHeroPos): a hero it must not notice is still the one who hears it
 * @param {() => Array<{x: number, y: number}>} [cfg.getComers] - The animals about that may run up to it, as places in the scene
 * @param {() => Array<{x: number, y: number}>|null} [cfg.getFoe] - The centipede's joints in the scene, null while it is not about
 * @param {() => boolean} [cfg.isFoeChasing] - Whether it is off after someone
 * @param {Function} [cfg.isVisible] - () => boolean; hidden and still while false
 * @param {Object} [cfg.sound] - Sound instance for its wings
 * @param {(x: number) => void} [cfg.onStab] - It has run its tail into the ground at world X
 * @param {number} cfg.z - Its draw layer
 * @param {number} cfg.rootsZ - Draw layer of its root under the ground
 * @returns {Object|null} Valera inst (null if the picture is not baked or there are no stops)
 */
export function create(cfg) {
  const { k, stops, rest = null, scale = 1, startStop = 0, getHeroPos, isVisible = () => true } = cfg
  const look = pictureByK.get(k)
  if (!look || !stops.length) return null
  const first = startStop < stops.length ? startStop : 0
  const home = stops[first]
  const spanXs = stops.map(stop => stop.x)
  const inst = {
    k,
    stops,
    scale,
    rest,
    stop: first,
    getHeroPos,
    getEarPos: cfg.getEarPos ?? getHeroPos,
    getComers: cfg.getComers ?? null,
    getFoe: cfg.getFoe ?? null,
    isFoeChasing: cfg.isFoeChasing ?? null,
    comer: { x: 0, y: 0, dist: Infinity },
    isBy: false,
    alertLeft: 0,
    foe: { gap: Infinity, pace: 0, isComing: false },
    isVisible,
    sound: cfg.sound,
    onStab: cfg.onStab ?? null,
    stabT: 0,
    crouchLeft: 0,
    routeMinX: Math.min(...spanXs) - ROUTE_MARGIN,
    routeMaxX: Math.max(...spanXs) + ROUTE_MARGIN,
    state: STATES.SIT,
    perch: home.perch,
    goal: home,
    leads: false,
    cryT: 0,
    x: home.x,
    y: home.y,
    facing: 1,
    tailFacing: 1,
    turnedFor: 0,
    isDrawnOff: false,
    body: Body.create(k, look),
    root: Root.create(k, look.root),
    sap: Sap.create(k, look.root.grain),
    drawSapInside: null,
    rootObj: null,
    rootsZ: cfg.rootsZ,
    flight: Flight.create(home.x, home.y),
    isStartled: false,
    scareLeft: 0,
    scareSide: 1,
    napLeft: 0,
    dozeIn: PARAMS.doze,
    isCalled: false,
    isHovering: false,
    hoverT: 0,
    hoverLeft: 0,
    landFrom: null,
    landT: 0,
    pitchV: 0,
    standing: 1,
    crouchV: 0,
    awake: false,
    breathT: 0,
    restLeft: 0,
    eye: { open: rest ? 1 : 0, x: 0, y: 0, tx: 0, ty: 0, dartLeft: 0, isOnOne: false, blinkLeft: BLINK.max },
    lids: { open: 0, x: 0, y: 0 },
    pose: { x: home.x, y: home.y, turn: 1, tailTurn: 1, stand: 1, sleep: rest ? 0 : 1, cry: 0, beat: 0, flick: 0, hold: home.drape ? 0 : 1, slack: 0, aim: 0, quiver: 0, crouch: 0, pitch: 0, rise: RISE.hang, look: 0, lean: 0, breath: 0, wave: Math.random() * TAU, time: Math.random() * BREATH_SEC }
  }
  inst.drawSapInside = () => Sap.onDraw(inst.sap, true)
  inst.restLeft = pickRest(inst)
  inst.rootObj = k.add([k.pos(0, 0), k.scale(scale), k.z(cfg.rootsZ), { draw() { onDrawRoot(inst) } }])
  const obj = k.add([k.pos(0, 0), k.scale(scale), k.z(cfg.z), { draw() { onDraw(inst) } }])
  obj.onUpdate(() => onUpdate(inst))
  settle(inst, home)
  Body.onUpdate(inst.body, inst.pose)
  return inst
}

/**
 * Where it is by the ground of one of its ground stops (within GROUND_NEAR
 * px of it across), for what grows there (forest-grass.js addFlyer).
 * @param {Object|null} inst - Valera inst
 * @param {{x: number, up: number, beat: number}} out - Filled: where it is (world X), how high over that ground its feet are (px), how hard its wings beat (0 … 1)
 * @returns {Object|null} out; null: no such stop near, or it is hidden
 */
export function overGround(inst, out) {
  if (!inst?.isVisible()) return null
  const { pose, stops, scale } = inst
  const stop = stops.find(one => one.perch === PERCH.GROUND && Math.abs(one.x - pose.x) <= GROUND_NEAR)
  if (!stop) return null
  out.x = pose.x * scale
  out.up = Math.max(0, stop.y - pose.y) * scale
  out.beat = pose.beat
  return out
}

/**
 * The stop it sits at or flies to, to save and start from next time.
 * @param {Object} inst - Valera inst
 * @returns {number}
 */
export function stopIndex(inst) {
  return inst.stop
}

/**
 * A bomb falls somewhere: it flies up off its stop, flies about over it for a while and comes down on the same one. On its way to
 * another stop it does not mind; coming down onto one it goes up again.
 * @param {Object|null} inst - Valera inst
 */
export function startle(inst) {
  if (!inst || inst.state === STATES.CRY || isTravelling(inst)) return
  inst.scareLeft = randomIn(SCARE)
  inst.isStartled = true
}

/**
 * Where the stop it sits at or flies to is.
 * @param {Object} inst - Valera inst
 * @returns {number} World X
 */
export function goalX({ goal, scale }) {
  return goal.x * scale
}

/**
 * Whether the animals round it mind it: asleep on its perch it does not stir, so
 * none of them does.
 * @param {Object} inst - Valera inst
 * @returns {boolean}
 */
export function isNoticed(inst) {
  return inst.awake
}

/**
 * Whether it still sits on a big tree's branch.
 * @param {Object} inst - Valera inst
 * @param {Object} wood - Which tree's (WOOD)
 * @returns {boolean}
 */
export function isOnTree(inst, wood) {
  return !isMoving(inst) && inst.goal.wood === wood
}

/**
 * True while it is on its way to another stop: letting go, flying, landing or
 * taking hold there (not while it sits, cries out, hovers or flies about over its own stop,
 * going up there and coming down).
 * @param {Object} inst - Valera inst
 * @returns {boolean}
 */
export function isMoving(inst) {
  return !inst.isHovering && inst.state !== STATES.SIT && inst.state !== STATES.CRY
}

/**
 * True once it has practically landed: its descent is past NEARLY_LANDED_AT of
 * the way down, or it is already taking hold.
 * @param {Object} inst - Valera inst
 * @returns {boolean}
 */
export function isNearlyLanded(inst) {
  if (inst.state === STATES.TAKE_HOLD) return true
  return inst.state === STATES.LAND && inst.landT / PARAMS.landDuration >= NEARLY_LANDED_AT
}

/**
 * Where its head is in the world (for others to look at), written into
 * out; null while it is hidden.
 * @param {Object} inst - Valera inst
 * @param {{x: number, y: number}} out - Point to fill
 * @returns {{x: number, y: number}|null}
 */
export function headPos(inst, out) {
  if (!inst.isVisible()) return null
  out.x = inst.body.head.x * inst.scale
  out.y = inst.body.head.y * inst.scale
  return out
}

/**
 * Bakes its picture once per live k (waits for it to load).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} The bake (null if it failed to load)
 */
export async function load(k) {
  const cached = pictureByK.get(k)
  if (cached) return cached
  const look = await Picture.load(k, COLORS)
  look && pictureByK.set(k, look)
  return look
}
//
// One frame: what it does, then how its body goes along with that, which way it
// faces, whether it sleeps and where it looks.
//
function onUpdate(inst) {
  //
  // Hidden (the menu's backdrop turned to another level): it stands still,
  // but its wings still fade out — else they would hang at their last loudness.
  //
  if (!inst.isVisible()) {
    inst.sound && Sound.setWingHum(inst.sound, 0, 1)
    return
  }
  const dt = Math.min(inst.k.dt(), MAX_FRAME_DT)
  if (dt <= 0) return
  const hero = inst.getHeroPos()
  watchFoe(inst, dt)
  watchComers(inst, dt, hero)
  tickState(inst, dt, hero)
  updateFacing(inst, dt, hero)
  updateBend(inst, dt)
  updateCrouch(inst, dt)
  updateLimbs(inst, dt)
  updateSleep(inst, dt, hero)
  updateEyes(inst, dt, hero)
  inst.pose.x = inst.x
  inst.pose.y = inst.y
  inst.pose.time += dt
  //
  // Sitting where nobody sees it, its body is not worked out.
  //
  if (inst.state !== STATES.SIT || isInView(inst)) Body.onUpdate(inst.body, inst.pose, dt)
  updateSap(inst, dt)
  updateHum(inst, inst.getEarPos())
}
function tickState(inst, dt, hero) {
  switch (inst.state) {
    case STATES.SIT: return tickSit(inst, dt, hero)
    case STATES.CRY: return tickCry(inst, dt)
    case STATES.LET_GO: return tickLetGo(inst, dt)
    case STATES.FLY: return tickFly(inst, dt)
    case STATES.HOVER: return tickHover(inst, dt, hero)
    case STATES.SCARE: return tickScare(inst, dt, hero)
    case STATES.LAND: return tickLand(inst, dt)
    case STATES.TAKE_HOLD: return tickTakeHold(inst, dt)
  }
}
//
// How far off the nearest of the centipede is across, how fast it comes, and whether to be up in the air for it.
//
function watchFoe(inst, dt) {
  const { foe, goal, scale } = inst
  const joints = inst.getFoe?.()
  let gap = Infinity
  for (let i = 0; joints && i < joints.length; i++) {
    const { x, y } = joints[i]
    Math.abs(y / scale - goal.y) <= FOE.high && (gap = Math.min(gap, Math.abs(x / scale - goal.x)))
  }
  const pace = gap < Infinity && foe.gap < Infinity ? (foe.gap - gap) / dt : 0
  foe.pace += (pace - foe.pace) * Math.min(1, dt * FOE.ease)
  foe.gap = gap
  const isSoon = gap < FOE.far && gap < foe.pace * FOE.sec
  const isOnItsWay = gap < FOE.far && Boolean(inst.isFoeChasing?.())
  foe.isComing = isSoon || isOnItsWay || gap < (foe.isComing ? FOE.clear : FOE.close)
}
//
// The nearest of the hero and the animals by it; one just come ends its nap.
//
function watchComers(inst, dt, hero) {
  const { comer, scale } = inst
  const wasBy = inst.isBy
  comer.dist = Infinity
  hero && noteComer(inst, hero.x, hero.y)
  inst.getComers?.().forEach(({ x, y }) => noteComer(inst, x / scale, y / scale))
  inst.isBy = comer.dist < (wasBy ? COMER.gone : COMER.near)
  inst.isBy && !wasBy && (inst.napLeft = 0)
  const isAlert = inst.napLeft <= 0 && (inst.isBy || inst.foe.isComing)
  inst.alertLeft = isAlert ? COMER.stay : Math.max(0, inst.alertLeft - dt)
}
function noteComer({ comer, body: { head } }, x, y) {
  const dist = Math.hypot(x - head.x, y - head.y)
  if (dist >= comer.dist) return
  comer.x = x
  comer.y = y
  comer.dist = dist
}
//
// Whom it looks at, awake: the hero within wakeReach, else whoever has come up to it.
//
function watchedBy(inst, hero) {
  if (!inst.awake) return null
  if (hero && heroDistance(inst, hero) < PARAMS.wakeReach) return hero
  return inst.isBy ? inst.comer : null
}
//
// Once the hero gets to its stop it flies on to the next one, wide awake first — with a cry,
// unless he is nowhere to be seen (it only rests, or its stop is shut to it).
//
function tickSit(inst, dt, hero) {
  inst.goal.wood && tickWinding(inst, dt)
  if (inst.isStartled || isGoalTaken(inst)) return riseToHover(inst)
  inst.napLeft = Math.max(0, inst.napLeft - dt)
  inst.dozeIn -= dt
  inst.isCalled ||= readyToLeave(inst, dt, hero)
  if (!inst.isCalled || inst.napLeft > 0 || inst.pose.sleep > 0) return
  inst.isCalled = false
  inst.stop = nextStop(inst)
  inst.leads = !inst.rest
  if (inst.rest || !hero || heroDistance(inst, hero) >= PARAMS.wakeReach) return takeOff(inst)
  inst.state = STATES.CRY
  inst.cryT = 0
  inst.pose.flick = 1
  cryOut(inst)
}
function cryOut(inst) {
  const ear = inst.getEarPos()
  const { head } = inst.body
  inst.sound && ear && Sound.playValeraCry(inst.sound, Hearing.nearOf(ear, head.x, head.y, HUM_HEAR), head.x)
}
//
// Crying out: one hop, then off it goes.
//
function tickCry(inst, dt) {
  inst.cryT += dt
  inst.y = inst.goal.y - hopOf(inst.cryT)
  if (inst.cryT < CRY.sec) return
  inst.y = inst.goal.y
  takeOff(inst)
}
function hopOf(t) {
  const u = t / CRY.hopSec
  return u < 1 ? CRY.hop * Math.sin(Math.PI * u) : 0
}
//
// A bomb falls, its stop is taken or the centipede comes: up it goes, straight over it.
//
function riseToHover(inst) {
  inst.napLeft = 0
  inst.isHovering = true
  inst.leads = false
  takeOff(inst)
}
//
// Still on its way through the air to another stop, or letting go of the last one for it.
//
function isTravelling({ isHovering, state }) {
  return !isHovering && (state === STATES.LET_GO || state === STATES.FLY)
}
//
// The next stop open to it (the last one, if all on the way are shut).
//
function nextStop({ stop, stops }) {
  const last = stops.length - 1
  let next = (stop + 1) % stops.length
  while (next < last && stops[next].isShut?.()) next++
  return next
}
//
// Resting: it stays its rest out. Else, but at the last stop: the stop shut to
// it, or the hero chasing it on (his check at the stop); of him coming near it only takes notice.
//
function readyToLeave(inst, dt, hero) {
  if (inst.rest) {
    inst.restLeft -= dt
    return inst.restLeft <= 0
  }
  if (inst.stop === inst.stops.length - 1) return false
  const here = inst.stops[inst.stop]
  if (here.isShut?.()) return true
  return Boolean(hero && here.heroOn?.())
}
function pickRest({ rest }) {
  return rest ? randomIn(rest) : 0
}
//
// Its tail stays round the wood behind it: once it has faced the other way for a while the tail
// comes off, turn after turn, and goes round on the other side.
//
function tickWinding(inst, dt) {
  const { pose } = inst
  inst.turnedFor = inst.facing === inst.tailFacing ? 0 : inst.turnedFor + dt
  if (inst.turnedFor <= TAIL_STAYS) {
    pose.hold = Math.min(1, pose.hold + dt / PARAMS.takeHold)
    return
  }
  pose.hold = Math.max(0, pose.hold - dt / PARAMS.takeHold)
  pose.hold <= 0 && windBehind(inst)
}
function windBehind(inst) {
  inst.tailFacing = inst.facing
  Body.settle(inst.body, Coil.behind(inst.goal.wood, inst.facing))
}
//
// Its wings start at once; its tail lets go before it lifts (wound round a branch it is drawn
// after it: forest-valera-unwind.js; half wound yet it only comes off). Off a stone, where it holds
// on to nothing, it only crouches for as long.
//
function takeOff(inst) {
  inst.crouchLeft = !inst.goal.drape ? 0 : isInHurry(inst) ? SCARE.letGo : PARAMS.letGo
  inst.goal = inst.stops[inst.stop]
  inst.isDrawnOff = Boolean(inst.body.wood) && inst.pose.hold >= 1
  inst.isDrawnOff && Body.letGo(inst.body)
  inst.state = STATES.LET_GO
}
function tickLetGo(inst, dt) {
  const { pose } = inst
  if (inst.isDrawnOff) {
    pose.slack = Math.min(1, pose.slack + dt / (isInHurry(inst) ? SCARE.unwind : PARAMS.unwind))
    pose.slack >= 1 && (pose.hold = 0)
  } else pose.hold = Math.max(0, pose.hold - dt / (isInHurry(inst) ? SCARE.letGo : PARAMS.letGo))
  inst.crouchLeft -= dt
  pose.hold <= 0 && inst.crouchLeft <= 0 && startFlight(inst)
}
function isInHurry({ isStartled, foe }) {
  return isStartled || foe.isComing
}
function startFlight(inst) {
  const lift = { x: inst.x, y: inst.y - TAKEOFF_LIFT }
  inst.flight = Flight.create(inst.x, inst.y)
  if (inst.isStartled) return flyAbout(inst)
  inst.isHovering
    ? Flight.glide(inst.flight, [hoverSpot(inst)], { speed: PARAMS.flySpeed })
    : Flight.glide(inst.flight, [lift, ...buildRoute(inst, lift)], { speed: PARAMS.flySpeed, within: inst.leads ? LEAD_SEC : Infinity })
  Body.setFloor(inst.body, floorOf(inst))
  inst.state = STATES.FLY
}
//
// Off about its stop, over to one side and the other in turn (see SCARE), the side it faces first.
//
function flyAbout(inst) {
  inst.isStartled = false
  inst.isHovering = true
  inst.leads = false
  inst.hoverLeft = 0
  inst.scareSide = inst.facing
  Body.setFloor(inst.body, floorOf(inst))
  nextScareLeg(inst, inst.state === STATES.LET_GO ? [{ x: inst.x, y: inst.y - TAKEOFF_LIFT }] : [])
  inst.state = STATES.SCARE
}
function nextScareLeg(inst, first = []) {
  const legs = [...first, scarePoint(inst, inst.scareSide), scarePoint(inst, -inst.scareSide)]
  Flight.glide(inst.flight, legs, { speed: PARAMS.flySpeed * SCARE.speed })
}
function scarePoint({ goal, routeMinX, routeMaxX }, side) {
  const x = goal.x + side * randomIn({ min: SCARE.near, max: SCARE.far })
  return { x: clampRange(x, routeMinX, routeMaxX), y: goal.y - randomIn({ min: SCARE.low, max: SCARE.high }) }
}
//
// Its fright over, it comes down onto its stop, or stays up over it while that is taken; due to leave for its next stop it goes there straight from the air.
//
function tickScare(inst, dt, hero) {
  inst.isStartled = false
  inst.scareLeft -= dt
  if (readyToLeave(inst, dt, hero)) return leaveFromAir(inst)
  fly(inst, dt)
  if (inst.scareLeft > 0) return Flight.isThere(inst.flight) && nextScareLeg(inst)
  isGoalTaken(inst) ? turnUp(inst) : comeDown(inst)
  inst.state = STATES.FLY
}
function comeDown(inst) {
  inst.hoverLeft = HOVER.stay
  Flight.glide(inst.flight, [overGoal(inst)], { speed: PARAMS.flySpeed })
}
//
// Points after the lift: a few on the way (now and then back the other way),
// then the place over the spot.
//
function buildRoute(inst, lift) {
  const end = overGoal(inst)
  const dir = Math.sign(end.x - lift.x) || 1
  const low = Math.max(lift.y, end.y)
  const high = Math.min(lift.y, end.y)
  const count = inst.leads ? LEAD_POINTS : clampRange(Math.round(Math.abs(end.x - lift.x) / ROUTE_EVERY), ROUTE_LEAST, ROUTE_MOST)
  const route = Array.from({ length: count }, (_, i) => {
    const back = !inst.leads && Math.random() < BACKTRACK_CHANCE
    const straight = lift.x + (end.x - lift.x) * (i + 1) / (count + 1)
    const x = back ? straight - dir * randomIn({ min: BACK_MIN, max: BACK_MAX }) : straight + randomIn({ min: -WANDER_X, max: WANDER_X })
    const y = randomIn({ min: high - RISE_MAX, max: low })
    return { x: clampRange(x, inst.routeMinX, inst.routeMaxX), y: Math.max(high - ROUTE_HEADROOM, y) }
  })
  return [...route, end]
}
function overGoal({ goal }) {
  return { x: goal.x, y: goal.y - LAND_CLEAR }
}
function hoverSpot({ goal }) {
  return { x: goal.x, y: goal.y - (goal.hoverUp ?? HOVER.up) }
}
function isGoalTaken({ goal, foe }) {
  return foe.isComing || Boolean(goal.isTaken?.())
}
function fly(inst, dt) {
  Flight.onUpdate(inst.flight, dt)
  inst.x = inst.flight.x
  inst.y = inst.flight.y
}
function tickFly(inst, dt) {
  if (inst.isStartled) return flyAbout(inst)
  fly(inst, dt)
  isGoalTaken(inst) && (!inst.isHovering || inst.hoverLeft > 0) && isOverGoal(inst) && turnUp(inst)
  if (!Flight.isThere(inst.flight)) return
  inst.isHovering && inst.hoverLeft <= 0 ? startHover(inst) : startLand(inst)
}
//
// Come to its stop, or on its way down to it, and that is taken: up over it.
//
function isOverGoal({ x, goal }) {
  return Math.abs(x - goal.x) <= OVER_GOAL
}
function turnUp(inst) {
  inst.isHovering = true
  inst.leads = false
  inst.hoverLeft = 0
  Flight.glide(inst.flight, [hoverSpot(inst)], { speed: PARAMS.flySpeed })
}
//
// The ground under its way: the lower of the places it goes between that lie on it.
//
function floorOf({ goal, perch, y }) {
  const grounds = [goal, { perch, y }].filter(stop => stop.perch === PERCH.GROUND).map(stop => stop.y)
  return grounds.length ? Math.max(...grounds) : Infinity
}
function startHover(inst) {
  inst.state = STATES.HOVER
  inst.hoverT = 0
  inst.hoverLeft = HOVER.stay
}
//
// In the air over its stop, drifting about a little; after HOVER.stay s it comes down and lands (hoverLeft, some of it left, tells the
// way down from the way up). Due to leave for its next stop meanwhile, it goes there straight from the air.
//
function tickHover(inst, dt, hero) {
  if (inst.isStartled) return flyAbout(inst)
  if (readyToLeave(inst, dt, hero)) return leaveFromAir(inst)
  const { x, y } = hoverSpot(inst)
  inst.hoverT += dt
  Flight.hold(inst.flight, x + Math.sin(inst.hoverT * HOVER.hz * TAU) * HOVER.x, y + Math.sin(inst.hoverT * HOVER.hz * 2 * TAU) * HOVER.y)
  fly(inst, dt)
  inst.hoverLeft = isGoalTaken(inst) ? HOVER.stay : inst.hoverLeft - dt
  if (inst.hoverLeft > 0) return
  comeDown(inst)
  inst.state = STATES.FLY
}
function leaveFromAir(inst) {
  inst.isHovering = false
  inst.hoverLeft = 0
  inst.isCalled = false
  inst.leads = !inst.rest
  inst.leads && cryOut(inst)
  inst.stop = nextStop(inst)
  inst.goal = inst.stops[inst.stop]
  Flight.glide(inst.flight, buildRoute(inst, { x: inst.x, y: inst.y }), { speed: PARAMS.flySpeed, within: inst.leads ? LEAD_SEC : Infinity })
  Body.setFloor(inst.body, floorOf(inst))
  inst.state = STATES.FLY
}
function startLand(inst) {
  inst.landFrom = { x: inst.x, y: inst.y }
  inst.landT = 0
  inst.state = STATES.LAND
  settle(inst, inst.goal)
}
//
// Down onto the spot, standing up on the way.
//
function tickLand(inst, dt) {
  const { flight, landFrom, goal } = inst
  inst.landT += dt
  const u = smoothstep(Math.min(1, inst.landT / PARAMS.landDuration))
  const x = landFrom.x + (goal.x - landFrom.x) * u
  const y = landFrom.y + (goal.y - landFrom.y) * u
  flight.vx = (x - inst.x) / dt
  flight.vy = (y - inst.y) / dt
  flight.ax = 0
  inst.x = x
  inst.y = y
  if (u < 1 || inst.pose.stand < 1) return
  inst.crouchV += (goal.y - landFrom.y) / PARAMS.landDuration * CROUCH.land * CROUCH.damp
  inst.stabT = 0
  inst.state = STATES.TAKE_HOLD
}
//
// The place its tail is to take hold of: the wood (behind it: see
// tickWinding) or the ground behind it, with a new root in it, in the layer it lies in there; on a stone nothing.
//
function settle(inst, stop) {
  inst.perch = stop.perch
  inst.pose.slack = 0
  Body.settle(inst.body, stop.wood ? Coil.behind(stop.wood, inst.facing) : null, stop.drape, stop.soil?.z !== undefined)
  Root.settle(inst.root, stop.soil)
  Sap.settle(inst.sap)
  inst.rootObj.z = stop.soil?.z ?? inst.rootsZ
}
//
// The centipede coming or a bomb falling meanwhile drives it up at once, to come down and take hold anew: only sat down, with that one
// gone the next moment, it stayed there with its tail in nothing.
//
function tickTakeHold(inst, dt) {
  const { pose } = inst
  if (inst.isStartled || inst.foe.isComing) return riseToHover(inst)
  if (inst.goal.drape) return sitDown(inst)
  inst.goal.wood && pose.hold <= 0 && windBehind(inst)
  inst.perch === PERCH.GROUND && !inst.goal.wood ? tickStab(inst, dt) : (pose.hold = Math.min(1, pose.hold + dt / PARAMS.takeHold))
  pose.hold >= 1 && sitDown(inst)
}
function sitDown(inst) {
  const { pose } = inst
  pose.aim = 0
  pose.quiver = 0
  inst.state = STATES.SIT
  inst.isHovering || inst.rest || (inst.napLeft = randomIn(PARAMS.nap))
  inst.isHovering || (inst.restLeft = pickRest(inst))
  inst.isHovering = false
  inst.hoverLeft = 0
}
//
// The tail raised, run in, trembling there, then grown into a root (see STAB).
//
function tickStab(inst, dt) {
  const { pose } = inst
  const wasIn = inst.stabT >= STAB.aim + STAB.thrust
  inst.stabT += dt
  const since = inst.stabT - STAB.aim
  pose.aim = smoothstep(Math.min(1, inst.stabT / STAB.aim))
  if (since <= 0) return
  const inFor = since - STAB.thrust
  if (inFor < STAB.stuck) pose.hold = Body.DIVE * Math.min(1, since / STAB.thrust)
  else pose.hold = Math.min(1, pose.hold + dt * (1 - Body.DIVE) / PARAMS.takeHold)
  if (inFor < 0) return
  pose.quiver = QUIVER.px * Math.exp(-inFor / QUIVER.fade) * Math.sin(inFor * QUIVER.hz * TAU)
  wasIn || hitGround(inst)
}
function hitGround(inst) {
  const x = inst.body.entry.x * inst.scale
  const y = inst.goal.y * inst.scale
  const ear = inst.getEarPos()
  inst.crouchV += STAB.drop
  inst.sound && ear && Sound.playTailStab(inst.sound, Hearing.nearOf(ear, x, y, HUM_HEAR), x)
  inst.onStab?.(x)
}
//
// Faces the way it flies (while slow it keeps the last side); hovering or on a
// perch it turns to whom it looks at (watchedBy). On a perch the tail stays as it lies; down on a stone it lies its own way there.
//
function updateFacing(inst, dt, hero) {
  const { pose, flight } = inst
  const isOnWay = inst.state === STATES.FLY || inst.state === STATES.SCARE || inst.state === STATES.LAND
  const watched = watchedBy(inst, hero)
  if (isOnWay) Math.abs(flight.vx) >= FACE_MIN_V && (inst.facing = Math.sign(flight.vx))
  else if (watched && Math.abs(watched.x - inst.x) > FACE_HERO_DEAD) inst.facing = Math.sign(watched.x - inst.x)
  const isLoose = inst.state === STATES.FLY || inst.state === STATES.HOVER || inst.state === STATES.SCARE
  if (isLoose) inst.tailFacing = inst.facing
  else if (inst.goal.drape) inst.tailFacing = -Math.sign(inst.goal.drape.at(-1)[0])
  pose.turn += clamp(inst.facing - pose.turn, dt * 2 / (isLoose ? AIR_TURN_SEC : TURN_SEC))
  pose.tailTurn += clamp(inst.tailFacing - pose.tailTurn, dt * 2 / (isLoose ? AIR_TURN_SEC : TAIL_TURN_SEC))
}
//
// How the head dips and lifts in the air, how steeply the neck points up and how
// fast the wave runs down the body.
//
function updateBend(inst, dt) {
  const { pose, flight } = inst
  const isUp = isAirborne(inst)
  const target = isUp ? clamp(-flight.ax * inst.facing * PITCH.push - flight.vy * PITCH.climb, PITCH.most) : 0
  inst.pitchV += (PITCH.stiff * (target - pose.pitch) - PITCH.damp * inst.pitchV) * dt
  pose.pitch += inst.pitchV * dt
  const haste = Math.min(1, Math.hypot(flight.vx, flight.vy) / RISE.fast)
  const rise = clampRange(RISE.hang + (RISE.glide - RISE.hang) * haste - flight.vy * RISE.climb, RISE.least, RISE.most)
  pose.rise += (rise - pose.rise) * Math.min(1, dt * RISE.rate)
  pose.wave = (pose.wave + dt * TAU * (isUp ? WAVE.hang + (WAVE.glide - WAVE.hang) * haste : WAVE.perch)) % TAU
}
//
// Down on its legs before the leap and after the landing.
//
function updateCrouch(inst, dt) {
  const { pose } = inst
  const isAiming = inst.state === STATES.TAKE_HOLD && pose.aim > 0 && pose.hold <= 0
  const target = inst.state === STATES.LET_GO ? CROUCH.low : isAiming ? STAB.rise : 0
  inst.crouchV += (CROUCH.stiff * (target - pose.crouch) - CROUCH.damp * inst.crouchV) * dt
  pose.crouch = clampRange(pose.crouch + inst.crouchV * dt, CROUCH.least, CROUCH.most)
}
//
// Standing up, wings beating, hands raised in a cry, wings thrown up.
//
function updateLimbs(inst, dt) {
  const { pose, state } = inst
  const comesDown = state === STATES.LAND && inst.landT >= PARAMS.landDuration * REACH_AT
  const beats = isAirborne(inst) || state === STATES.LET_GO
  inst.standing += clamp((isAirborne(inst) && !comesDown ? 0 : 1) - inst.standing, dt / STAND_SEC)
  pose.stand = smoothstep(inst.standing)
  pose.beat += clamp((beats ? 1 : 0) - pose.beat, dt / BEAT_SEC)
  pose.cry += clamp((state === STATES.CRY ? 1 : 0) - pose.cry, dt / CRY.raise)
  pose.flick = Math.max(0, pose.flick - dt / FLICK_SEC)
}
//
// The wings' buzz while they beat, louder the nearer the ear.
//
function updateHum(inst, ear) {
  if (!inst.sound) return
  const { head } = inst.body
  const near = ear ? Hearing.nearOf(ear, head.x, head.y, HUM_HEAR) : 0
  const speed = isAirborne(inst) ? Math.hypot(inst.flight.vx, inst.flight.vy) : 0
  Sound.setWingHum(inst.sound, inst.pose.beat > HUM_LEAST_BEAT ? near : 0, 1 + speed * HUM_RATE_PER_V, head.x)
}
//
// Awake in the air, while the hero is within wakeReach and about to fly on; on a perch it
// nods off once he is past sleepReach and nobody else is by it, and for its nap there at first. Asleep it breathes deep.
//
function updateSleep(inst, dt, hero) {
  const { pose } = inst
  inst.awake = isAwake(inst, hero)
  pose.sleep = clampRange(pose.sleep + (inst.awake ? -dt : dt) / SLEEP_FADE_SEC, 0, 1)
  inst.breathT = (inst.breathT + dt * TAU / BREATH_SEC) % TAU
  pose.breath = Math.sin(inst.breathT) * Math.max(BREATH_AWAKE, pose.sleep)
}
//
// On its perch, not called on: a resting one sleeps once it has sat a while, any other for its
// nap and then by how far the hero is (between the two reaches it stays as it was).
//
function isAwake(inst, hero) {
  if (inst.state !== STATES.SIT) return true
  if (inst.napLeft > 0) return false
  if (inst.isCalled || inst.alertLeft > 0) return true
  if (inst.rest) return inst.dozeIn > 0
  const dist = hero ? heroDistance(inst, hero) : Infinity
  return dist < PARAMS.wakeReach || (inst.awake && dist <= PARAMS.sleepReach)
}
//
// Pupils show while awake and dart about; a near hero, or whoever has come up, they look at all the
// time. The head turns a little after them.
//
function updateEyes(inst, dt, hero) {
  const { eye, lids, pose } = inst
  eye.open = clampRange(eye.open + (inst.awake ? dt : -dt) * EYE_OPEN_SPEED, 0, 1)
  eye.dartLeft = inst.state === STATES.CRY ? 0 : eye.dartLeft - dt
  const watched = watchedBy(inst, hero)
  eye.isOnOne = Boolean(watched)
  if (watched) aimAt(inst, watched)
  else if (eye.dartLeft <= 0) {
    eye.dartLeft = randomIn({ min: DART_MIN, max: DART_MAX })
    pickDartSpot(eye)
  }
  const snap = Math.min(1, dt * EYE_SNAP)
  eye.x += (eye.tx - eye.x) * snap
  eye.y += (eye.ty - eye.y) * snap
  eye.blinkLeft -= dt
  const isBlinking = eye.blinkLeft < 0 && inst.state !== STATES.CRY
  eye.blinkLeft < -BLINK_SEC && (eye.blinkLeft = randomIn(BLINK))
  lids.open = isBlinking ? 0 : eye.open
  lids.x = eye.x
  lids.y = eye.y
  pose.look += ((eye.isOnOne ? eye.ty * LOOK_TURN : 0) - pose.look) * Math.min(1, dt * LOOK_RATE)
  pose.lean += ((eye.isOnOne ? -eye.ty : 0) * (1 - pose.sleep) - pose.lean) * Math.min(1, dt * LEAN_RATE)
}
function pickDartSpot(eye) {
  const a = Math.random() * TAU
  const r = Math.sqrt(Math.random())
  eye.tx = Math.cos(a) * r
  eye.ty = Math.sin(a) * r
}
//
// Where the pupils turn (-1..1 each way, within the unit circle): towards
// the target, all the way once it is EYE_LOOK_FULL px off.
//
function aimAt({ eye, body: { head } }, target) {
  const dx = target.x - head.x
  const dy = target.y - head.y
  const len = Math.max(EYE_LOOK_FULL, Math.hypot(dx, dy))
  eye.tx = dx / len
  eye.ty = dy / len
}
function heroDistance({ body: { head } }, hero) {
  return Math.hypot(hero.x - head.x, hero.y - head.y)
}
function isAirborne({ state }) {
  return state === STATES.FLY || state === STATES.HOVER || state === STATES.SCARE || state === STATES.LAND
}
function isInView(inst) {
  const { k } = inst
  const camScale = k.getCamScale()
  const zoom = (typeof camScale === 'object' ? camScale.x : camScale) || 1
  const half = k.width() / (2 * zoom) + VIEW_MARGIN
  return Math.abs(inst.x * inst.scale - k.getCamPos().x) <= half
}
//
// The planted root draws grains out of the soil up into its body once it has
// grown whole; out of view it rests.
//
function updateSap(inst, dt) {
  const isPlanted = inst.perch === PERCH.GROUND && inst.pose.hold >= 1
  isInView(inst) && Sap.onUpdate(inst.sap, dt, { root: inst.root, body: inst.body, isPlanted })
}
//
// The root its tail has put down in the ground, as far as it has grown, and what
// goes up it.
//
function onDrawRoot(inst) {
  if (inst.perch !== PERCH.GROUND || inst.pose.hold <= 0 || !inst.isVisible() || !isInView(inst)) return
  Root.onDraw(inst.root, inst.body.entry, Body.rootGrown(inst.pose.hold), Body.spearLong(inst.body))
  Sap.onDraw(inst.sap, false)
}
function onDraw(inst) {
  if (!inst.isVisible() || !isInView(inst)) return
  Body.onDraw(inst.body, inst.lids, inst.drawSapInside)
  inst.pose.hold > 0 && inst.goal.drawLip?.(inst.body.entry.x)
}
function clamp(value, max) {
  return Math.max(-max, Math.min(max, value))
}
function clampRange(value, min, max) {
  return Math.max(min, Math.min(max, value))
}
function smoothstep(u) {
  return u * u * (3 - 2 * u)
}
function randomIn({ min, max }) {
  return min + Math.random() * (max - min)
}
