import * as Body from './predator-body.js'
import * as Predator from './predator.js'
import { JAW_OPEN, SNOUT_REACH, mouthAt } from './predator-draw.js'
import * as AppleCrumb from '../utils/forest-apple-crumb.js'
import * as AppleMeal from '../utils/forest-apple-meal.js'
import * as FruitBody from '../utils/forest-fruit-body.js'
import * as DenNest from '../utils/forest-den-nest.js'
import { isRideTurning, isTwigOnPredator } from '../utils/forest-horiz-fall-twig.js'
import { drawStaticDecorSprite } from '../utils/forest-static-bake.js'
//
// The centipede that lives in the forest's cave (forest-cave.js): it lies curled round its eggs
// (forest-den-nest.js), as the scolopendra mothers do, its head before them to the way out. Whoever stays at the
// very mouth makes it run out up the burrow, rear up there, hiss and throw itself at him till he is gone. Then it
// goes back in and curls up again. An apple means nothing to it: only the one the bird has come for it eats up, come home from
// the chase, before it lies down, and one that lies by it with nobody coming for it (OWN_MEAL). A bird that only looks in it drives off from the mouth (shoo).
// Once a bird is down in its cave it is after that one, whatever else it was about there, the hero bouncing on a stalk-eye by the mouth too.
//
// A bird that comes right in to peck at an apple (runner-birds.js) wakes it, and so does the hero down in its cave: it starts up and
// is after him, out of the burrow and all the way to the left big tree. The hero in its way as it is after a bird it throws itself at. There it gives up, hisses, and trots home, stopping to
// taste the air. Under the right big tree it walks: it stops with its back below the stick, goes on, and with the hero up on that tree's branch turns round, stops there once more on its way back and only
// then goes home (TOUR), raising its head now and then to look up at him (GAZE); the hero in its way on the ground it throws itself at. That is when a stick can be dropped onto its back:
// with it it goes by itself (predator.js): to and fro under the tree a few times, then home, at the hero if he comes near, and shakes the stick off before the
// burrow; calmed down it goes in.
//
// It is afraid of the bombs: one bursts while it is out, and it runs away from it, minding nobody: home, or, the burst on that side of it, the other
// way, to come back later. It does not come out for a while then. Down in its cave it is safe and stays at what it is about, lying there or eating, but it starts at the bang: FLINCH. The hero it runs into on its way it bites all the same. With the stick on its back it runs from the burst by itself, and into the lake.
//
// It is the forest's centipede (predator.js), led here by its head's trail: every part of
// it goes just where the head went, round the eggs, up the burrow and round its bends. The head keeps a heading (`yaw`: 0 to
// the right, PI to the left, PI / 2 at the viewer) and a place across (`z`, px nearer to the viewer): behind the eggs
// it goes at z LANES.far, bends round, and comes back before them at LANES.near.
//
// What of it is behind the eggs and what before them hangs on that z alone (sortRoundEggs), and it never goes through them: from
// one side to the other it comes only round their ends (keepRoundEggs). Too near to them to turn round and get behind them it first goes up the burrow as
// far as TURN_AT.
//
const STEP = 2
const TRAIL_PX = 220
const TRAIL_COUNT = Math.ceil(TRAIL_PX / STEP) + 1
//
// How wide it bends round (px): in the nest, elsewhere. How far (px) it takes to come over to another z. What lies z nearer is drawn TILT.nest
// lower in the nest (the heap is seen a little from above) and TILT.out up on the ground, going over from one to the other
// within the last TILT.over px of the way down; never more than TILT.most px lower, or a bend on the slope would go into the soil.
//
const BEND = { nest: 14, out: 25 }
const LANES = { far: -20, near: 8 }
const CROSS_PX = 34
const TILT = { nest: 0.62, out: 0.17, over: 90, most: 8 }
//
// Where it goes, from the nest's middle (px): it bends round BEHIND it, lies with its head at HEAD; from ROUND on, going in,
// it rather goes round the eggs than turns on its way. No farther right than WALL.
//
const BEHIND = 28
const HEAD = -31
const ROUND = -60
const WALL = 52
//
// The eggs, from the nest's middle (px), with as much as the head reaches before itself: from EGGS.x1 to EGGS.x2. Nearer to the viewer than SIDE it is
// before them. It turns round to go in no nearer than TURN_AT. The last of its meal in its jaws, it moves over behind them at ASIDE_EASE a second.
//
const EGGS = { x1: -80, x2: 46 }
const SIDE = -6
const TURN_AT = -150
const ASIDE_EASE = 3.5
//
// From the mouth's lip to the left (px): how far out its head goes to hiss, how far at the most after whoever is there, and
// how near to its place it brakes.
//
const OUT = { hiss: 66, leash: 104 }
const BRAKE_PX = 60
//
// In its cave it hears nobody up on the ground till one of them has been at the very mouth, no farther than EDGE.px to the left of its lip, for EDGE.sec s: barely time
// to leap over it. From then on, and with its head out, it minds the hero and every other animal within CLOSE of the mouth's middle, no higher over the ground than HIGH
// (the hero in his leap, one on the ground) and no lower than LOW (the hero down in the cave always, and at once). On the bank past the mouth nobody is any
// matter to it, whatever it is about. Nearer than LUNGE to its head it throws itself at him.
//
const EDGE = { px: 75, sec: 0.4 }
const CLOSE = 190
const HIGH = { hero: 185, other: 60 }
const LOW = 20
const LUNGE = 105
const HERO_UP = 24
//
// It hisses HISS_LEAST s at the least and goes in once nobody has been there for CALM s; back round its eggs it lies still for
// REST s before it minds the next one (the hero it minds at once). A bite leaves it FED s without a wish to hunt.
//
const HISS_LEAST = 1.6
const CALM = 1.1
const REST = 4
const FED = 2.5
//
// Woken by a bird it rears up for WAKE.bird s, by the hero for WAKE.hero s, then runs after it till its head is CHASE_SHORE px from the lake, or till the bird
// has got past it. There it stands for LOST s, hissing till LOST_HISS of them are left. Trotting home it goes and stops in turn (WALK, HALT: s; TROT: px/s).
// The hero within SPOTS.far px of any of its body on the way (it feels him run up behind it), no higher than SPOTS.high over the ground, it runs at, for SPOTS.sec s at the
// most, then has no mind to for SPOTS.tired s; nearer than SPOTS.close px it is at him for as long as he is there on the ground (his middle no higher than SPOTS.low).
//
const WAKE = { bird: 0.5, hero: 0.25 }
//
// Run from a bomb the way that does not lead home it stops ESCAPE px farther, or by the lake. Run from one it minds nobody for COWER s more, and goes in and curls up HURRY times as fast. The apple it is to eat up
// yet it stops running at from APPLE_NEAR px off.
//
const COWER = 6
//
// Starting at a burst in its cave: its head jerks back along its body by up to `pull` px, `jerks` times one after another, each the weaker (`fades` a second), for `sec` s; the body
// is thrown up by TWITCH there, all along it. As hard as it is near: in full by the mouth, by `least` of that `far` px from it and farther. It looks frightened for `stares` s.
//
const FLINCH = { pull: 34, jerks: 4, sec: 0.9, fades: 2.2, least: 0.6, far: 1500, stares: 1.6 }
const ESCAPE = 750
const HURRY = 2
const APPLE_NEAR = 70
//
// It has lain with an apple in its cave for OWN_MEAL.wait s, long enough for the hero to leave and a runner bird to come in for it: it gets up and eats it itself; with a bird on its way for it it waits on, up to OWN_MEAL.most s.
//
const OWN_MEAL = { wait: 40, most: 60 }
//
// Getting up to eat an apple of its own accord it goes past it towards the mouth, ROUND_APPLE px to the left of it, no nearer to the lip than ROUND_LIP px if there is room, and turns round there.
//
const ROUND_APPLE = 60
const ROUND_LIP = 25
const CHASE_SHORE = 110
const LOST = 2.4
const LOST_HISS = 0.5
const WALK = { least: 2.4, range: 2.4 }
const HALT = { least: 0.3, range: 0.5 }
const TROT = { least: 230, range: 50 }
const SPOTS = { far: 150, close: 70, low: 60, high: 100, sec: 1.8, tired: 2.5 }
//
// Its walk under the right big tree: where its head goes in turn, px to the right of where the hanging stick comes down, and how long it stands there (s).
// From `isLastAlone` on it goes only for the hero on the branch over it.
// Its head HALF its length past that place, its middle is under the stick. It walks there (STROLL: px/s) till its head is UNDER.by px off that place, and is at its trot again UNDER.ease px farther.
//
const STROLL = { least: 62, range: 48 }
const UNDER = { by: 210, ease: 130 }
const HALF = 70
const TOUR = [{ at: HALF, sec: 3 }, { at: 200, sec: 0, isLastAlone: true }, { at: -HALF, sec: 3 }, { at: -200, sec: 0.3 }]
//
// Walking under that tree with the hero up on its branch, no more than GAZE.reach px before its head or GAZE.behind px behind it, it raises its head and looks up at him for GAZE.look s, then minds
// its way for GAZE.rest s, and so on by turns, whether it goes or stands.
//
const GAZE = { reach: 300, behind: 130, look: { least: 2.6, range: 1.6 }, rest: { least: 0.9, range: 1 } }
//
// Running after a bird it goes for the hero this near before it (px); at him, it does not lose him any nearer, nor in his leap. Once he is up
// on wood or bouncing, or it has had enough of him, it is after the bird again, all the way (isAmidChase).
//
const IN_WAY = 260
//
// Paces (px/s): out, throwing itself at someone, after a bird, at the hero on its way, home, round the eggs, up to its apple; the least it
// bends round at. It gathers pace at PACE_EASE a second and slows down at PACE_BRAKE. Standing, it turns round only for what is TURN_FROM px off to its other side.
//
const PACE = { out: 430, lunge: 580, chase: 450, attack: 300, flee: 460, home: 135, curl: 70, eat: 135, round: 110, bend: 150 }
const PACE_EASE = 9
const PACE_BRAKE = 30
const TURN_FROM = 40
//
// Its head thrown up as it hisses, as it runs (px), and how high it goes on its legs, lying and up (px).
//
const LIFT = { hiss: 26, run: 5, rest: 0, bite: -6, chew: 9 }
const CLEAR = { up: 7, lie: 1.5 }
const CLEAR_EASE = 5
//
// Its meal: how it eats (forest-apple-meal.js tells what the numbers are). It keeps the apple about a place MEAL.room px before the eggs;
// running out after the bird it knocks it down by MEAL.kicked. For a bite it draws its head back MEAL.pull px, and reaches back MEAL.back px at
// the most for an apple that has rolled up to it; the body gives way behind its head over MEAL.soft px or so.
//
const MEAL_WAY = {
  bites: 5, nudges: [115, 65], nudgeGap: 5, near: 3, shutFrom: 0.6, shove: 26, jerk: { least: 70, range: 55 }, drift: 8, times: 4, part: 0.3, patience: 2.2,
  sec: { aim: 0.46, lunge: 0.26, back: 0.32, chew: 0.92 },
  piece: { bites: 5, hz: 4.2, crumbs: 3, size: 2.3, held: 0.42, turn: 0.7 }
}
const MEAL = { kicked: 30, pull: 17, room: 14, back: 48, soft: 62 }
const PULL_EASE = 12
//
// What it does; AWAY it goes by itself, ABROAD it is out on the ground on its own feet, the hero its only care.
//
const DOING = { REST: 'rest', OUT: 'out', HOME: 'home', CURL: 'curl', WAKE: 'wake', CHASE: 'chase', LOST: 'lost', BACK: 'back', ATTACK: 'attack', FLEE: 'flee', ROUND: 'round', EAT: 'eat', AWAY: 'away' }
const ABROAD = [DOING.LOST, DOING.BACK, DOING.ATTACK]
const GAZES = [DOING.BACK, DOING.AWAY]
const HURRIES = [DOING.HOME, DOING.CURL]
const AT_HOME = [DOING.OUT, DOING.HOME, DOING.CURL, DOING.ROUND, DOING.EAT]
const FACE = { calm: 'search', run: 'stalk', hiss: 'hunt', lunge: 'lunge' }
const NEAR = 6
const TURNED = 0.02
const SLOPE_PX = 6
const LEFT = Math.PI
const RIGHT = 0

/**
 * Gives the centipede its cave: it lies there, curled round its eggs.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.body - The centipede (predator.js)
 * @param {number} cfg.lakeX - World X of the lake's shore, where the ground begins
 * @param {number} cfg.mouthX - World X of the mouth's lip, where the ground ends
 * @param {number} cfg.rockX - World X of the mouth's other side
 * @param {number} cfg.groundY - The ground's Y at the mouth
 * @param {{x: number, y: number}} cfg.nest - The nest's middle on the floor
 * @param {(x: number) => number} cfg.floorAt - The way under it: the ground's line and past the lip the cave's floor
 * @param {(x: number, fromY: number, depth: number) => number|null} cfg.surfaceRay - The uneven surface under a foot
 * @param {{find: () => Object|null, finish: (fruit: Object, isOwn: boolean) => void, onBite: (x: number) => void, isAwaited: () => boolean, piece: {sprite: string, size: number}}} cfg.food - The apple down in its cave (a tree fruit spot), its end (`isOwn`: no bird had come for it),
 *   a bite of it heard, whether a bird is on its way for it, what a piece of it looks like
 * @param {() => number|null} cfg.stickX - World X where the stick hanging on the right big tree comes down (null: there is none)
 * @param {() => {x: number, y: number}|null} cfg.heroOverhead - The hero's middle while he is up on that tree's branch, or null
 * @returns {Object} Den centipede inst (`hear(x, y)`: tells it of an animal by the cave this frame, before onUpdate — it minds the nearest of them)
 */
export function create(cfg) {
  const { k, body, lakeX, mouthX, rockX, groundY, nest, floorAt, surfaceRay, food, stickX, heroOverhead } = cfg
  const x = nest.x + ROUND
  const heard = { hero: null, other: null, far: Infinity, at: { x: 0, y: 0 } }
  body.landAt = floorAt
  body.surfaceRay = surfaceRay
  body.shedX = mouthX - OUT.leash
  Predator.lead(body)
  const inst = {
    k,
    body,
    mouthX,
    middleX: (mouthX + rockX) / 2,
    groundY,
    nest,
    food,
    stickX,
    heroOverhead,
    gaze: { isUp: false, left: 0 },
    tour: { at: TOUR.length, left: 0, pace: 0 },
    isHungry: false,
    meal: AppleMeal.create({ k, piece: food.piece, groundAt: floorAt, way: MEAL_WAY }),
    over: 0,
    pull: 0,
    pullFrom: 0,
    mouth: { x: 0, y: 0 },
    doing: DOING.HOME,
    goal: { x, yaw: RIGHT, z: LANES.far },
    pace: 0,
    head: { x, z: LANES.far, yaw: RIGHT },
    trail: { x: new Float32Array(TRAIL_COUNT), z: new Float32Array(TRAIL_COUNT), yaw: new Float32Array(TRAIL_COUNT), rest: 0 },
    heard,
    hear: null,
    aim: { x: 0, y: 0 },
    rockX,
    warned: { x: (mouthX + rockX) / 2, y: groundY },
    hissLeft: 0,
    isByEdge: false,
    edgeFor: 0,
    calmFor: 0,
    lainFor: 0,
    isOwnMeal: false,
    restLeft: 0,
    fedLeft: 0,
    tiredLeft: 0,
    scaredLeft: 0,
    isScared: false,
    flinch: { gone: Infinity, hard: 0 },
    burstX: 0,
    escapeX: null,
    chaseEndX: lakeX + CHASE_SHORE,
    prey: null,
    hunted: null,
    intruder: null,
    isAfterHero: false,
    attackPace: PACE.attack,
    doingLeft: 0,
    strollPace: 0,
    strollLeft: 0
  }
  inst.hear = hearAnimal.bind(null, inst)
  body.drawAmid = drawNest.bind(null, inst, DenNest.bake(k, nest.x, nest.y))
  body.drawMorsel = drawMorsel.bind(null, inst)
  curlUp(inst)
  body.liftNow = 0
  Predator.standLegs(body)
  return inst
}

/**
 * Tells it where the hero is this frame, before onUpdate.
 * @param {Object} inst - Den centipede inst
 * @param {{x: number, y: number}|null} pos - His middle; null: he is not to be seen
 * @param {boolean} isInside - He is down in the cave
 * @param {boolean} isUp - He is on wood or bouncing on something: after a bird it does not mind him
 */
export function hearHero(inst, pos, isInside, isUp) {
  const { middleX, body, doing } = inst
  pos = pos && !isInside && isOnBank(inst, pos.x) ? null : pos
  const groundY = pos ? groundOver(inst, pos.x) : inst.groundY
  const isLoose = doing === DOING.AWAY
  const head = isLoose ? body : inst.head
  const isAbroad = isLoose || ABROAD.includes(doing)
  const isAtHim = doing === DOING.ATTACK
  const isOutOfReach = isUp && isAmidChase(inst)
  const far = isAtHim ? IN_WAY : isAbroad ? SPOTS.far : CLOSE
  inst.hunted = pos
  inst.intruder = isInside && !isLoose && !mindsNobody(inst) ? pos : null
  if (doing === DOING.CHASE) {
    inst.heard.hero = pos && !isUp && pos.y > groundY - HIGH.hero && pos.x < head.x && pos.x > head.x - IN_WAY ? pos : null
    return
  }
  const off = pos ? offBody(inst, pos.x) : Infinity
  const isBehind = isTrailedHome(inst, pos) && off < far && pos.y > groundY - SPOTS.high
  const isLow = Boolean(pos) && pos.y > groundY - (isAbroad && !isAtHim ? SPOTS.high : HIGH.hero)
  isLow && noteEdge(inst, pos.x)
  const isNear = Boolean(pos) && (isBehind || (isInside && !isAbroad) || ((isAbroad ? off : Math.abs(pos.x - middleX)) < far && isLow && (isAbroad || isRoused(inst))))
  const isTired = inst.tiredLeft > 0 && (isLoose || !isUnderfoot(inst, pos))
  inst.heard.hero = isNear && !isOutOfReach && !mindsNobody(inst) && inst.fedLeft <= 0 && !isTired ? pos : null
}

/**
 * A bird is down in its cave: it goes after it, lying there it wakes up first.
 * @param {Object} inst - Den centipede inst
 * @param {{x: number, y: number}} bird - Its place, kept up to date
 * @returns {boolean} Whether it does: only at home, up or not, and not frightened by a bomb
 */
export function wake(inst, bird) {
  const wasLying = isLying(inst)
  if (!wasLying && !isAstir(inst)) return false
  inst.doing = DOING.WAKE
  inst.doingLeft = wasLying ? WAKE.bird : 0
  inst.prey = bird
  inst.isAfterHero = false
  return true
}

/**
 * Whether it is up in its cave or at the mouth of it, about something that a bird down there makes it leave.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean}
 */
export function isAstir(inst) {
  return AT_HOME.includes(inst.doing) && !mindsNobody(inst) && !inst.intruder && inst.head.x > inst.mouthX - OUT.leash
}

/**
 * A bird looks in at the mouth: it runs out at it, no farther than the mouth.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean} Whether it does: only at home
 */
export function shoo(inst) {
  if (!isLying(inst)) return false
  comeOut(inst)
  return true
}

/**
 * Whether it lies round its eggs, be it that it has only just lain down.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean}
 */
export function isLying({ doing }) {
  return doing === DOING.REST
}

/**
 * Whether it lies round its eggs and minds nobody.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean}
 */
export function isAsleep({ doing, restLeft }) {
  return doing === DOING.REST && restLeft <= 0
}

/**
 * Whether it means to eat up the apple in its cave: it is after the bird that came for it, or back and at it.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean}
 */
export function wantsApple(inst) {
  return inst.isHungry
}

/**
 * Its head while it is after a bird (not after the hero).
 * @param {Object|null} inst - Den centipede inst
 * @returns {{x: number}|null}
 */
export function chaserOf(inst) {
  return isChasing(inst) && !inst.isAfterHero ? inst.head : null
}

/**
 * Whether it is off after someone, from the moment it starts up in its cave.
 * @param {Object|null} inst - Den centipede inst
 * @returns {boolean}
 */
export function isChasing(inst) {
  return Boolean(inst) && (inst.doing === DOING.WAKE || inst.doing === DOING.CHASE || isAmidChase(inst))
}

/**
 * Whether it goes for the hero now.
 * @param {Object|null} inst - Den centipede inst
 * @returns {boolean}
 */
export function goesForHero(inst) {
  if (!inst) return false
  const { doing, heard, isAfterHero } = inst
  return doing === DOING.ATTACK || doing === DOING.OUT ? Boolean(heard.hero) : isAfterHero && (doing === DOING.WAKE || doing === DOING.CHASE)
}

/**
 * Whether it is far from its cave: after a bird, on its way back, or going by itself.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean}
 */
export function isOnGround({ doing, head, mouthX }) {
  return doing === DOING.AWAY || (doing !== DOING.REST && doing !== DOING.CURL && head.x < mouthX - OUT.leash)
}

/**
 * How far from its cave it has gone, all of it out on the ground: the X of whichever of its ends is nearer to the cave.
 * @param {Object} inst - Den centipede inst
 * @returns {number|null} Null: it is at home or at the mouth
 */
export function goneTo(inst) {
  const { segments } = inst.body
  const x = Math.max(segments[0].x, segments.at(-1).x)
  return isOnGround(inst) && x < inst.mouthX ? x : null
}

/**
 * Whether any of it is over the ground.
 * @param {Object} inst - Den centipede inst
 * @returns {boolean}
 */
export function isOut({ doing, head, mouthX }) {
  return doing === DOING.AWAY || head.x < mouthX
}

/**
 * A bomb has burst: any of it out of its cave, it is thrown up and runs away from it, into its cave if that is not where it burst; at home it only starts at it.
 * @param {Object} inst - Den centipede inst
 * @param {number} x - World X of the burst
 */
export function startle(inst, x) {
  isOut(inst) && Predator.throwUp(inst.body, x, inst.mouthX, isLoaded(inst))
  if (isLoaded(inst)) {
    letGo(inst)
    Predator.startFlee(inst.body, x)
    return
  }
  if (!isOut(inst)) return startAt(inst, x)
  inst.burstX = x
  //
  // Going by itself it is led again first (onUpdate)
  //
  inst.isScared = inst.doing === DOING.AWAY
  inst.isScared || runAway(inst)
}

/**
 * Puts it on the ground far from its cave, a stick on its back as the player has left it.
 * @param {Object} inst - Den centipede inst
 * @param {number} x - World X
 */
export function putOut(inst, x) {
  inst.doing = DOING.AWAY
  inst.body.bodyClear = CLEAR.up
  Predator.letGo(inst.body)
  Predator.placeAt(inst.body, x, -1)
}
//
// The bang of a bomb over its cave (see FLINCH).
//
function startAt({ flinch, mouthX, body }, x) {
  flinch.gone = 0
  flinch.hard = Math.max(FLINCH.least, 1 - Math.abs(x - mouthX) / FLINCH.far)
  Predator.twitch(body, flinch.hard)
}
//
// It goes by itself from now on (predator.js update): a stick lies on its back.
//
function letGo(inst) {
  if (inst.doing === DOING.AWAY) return
  inst.doing = DOING.AWAY
  inst.tour.at = TOUR.length
  inst.prey = null
  inst.body.quarry = null
  inst.body.bodyClear = CLEAR.up
  Predator.letGo(inst.body)
}
//
// Nothing drives it any more: it walks home from where it is, or runs away from a bomb.
//
function takeBack(inst) {
  const { body } = inst
  Predator.lead(body)
  body.quarry = null
  layTrail(inst)
  inst.pace = Math.abs(body.vx)
  inst.isScared ? runAway(inst) : startBack(inst)
}

/**
 * Lives it on.
 * @param {Object} inst - Den centipede inst
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  if (dt <= 0) return
  const { heard, body } = inst
  const hasStick = isLoaded(inst)
  hasStick && isOnGround(inst) && letGo(inst)
  inst.doing === DOING.AWAY && !hasStick && isFreeAway(body) && (inst.isScared || body.state === FACE.calm) && takeBack(inst)
  chew(inst, dt)
  AppleCrumb.onUpdate(inst.meal.crumbs, dt)
  inst.flinch.gone += dt
  inst.fedLeft = Math.max(0, inst.fedLeft - dt)
  inst.tiredLeft = Math.max(0, inst.tiredLeft - dt)
  tickGaze(inst, dt)
  if (inst.doing === DOING.AWAY) {
    body.quarry = hasStick ? quarryNow(inst, dt) : null
    body.aimAt = body.quarry && target(inst)
    Predator.update(body, dt)
    forgetOthers(heard)
    return
  }
  inst.edgeFor = inst.isByEdge ? inst.edgeFor + dt : 0
  inst.isByEdge = false
  inst.restLeft = Math.max(0, inst.restLeft - dt)
  inst.scaredLeft = inst.doing === DOING.FLEE ? COWER : Math.max(0, inst.scaredLeft - dt)
  LIVES[inst.doing](inst, dt)
  keepRoundEggs(inst)
  drawBack(inst, dt)
  const isBending = Math.abs(inst.head.yaw - inst.goal.yaw) > TURNED
  const pace = isBending ? Math.max(PACE.bend, paceTo(inst)) : paceTo(inst)
  inst.pace += (pace - inst.pace) * Math.min(1, dt * (pace < inst.pace ? PACE_BRAKE : PACE_EASE))
  go(inst, isBending ? inst.pace * dt : Math.min(inst.pace * dt, Math.abs(inst.goal.x - inst.head.x)))
  const lies = inst.doing === DOING.REST
  body.isLying = lies
  body.bodyClear += ((lies || inst.doing === DOING.CURL ? CLEAR.lie : CLEAR.up) - body.bodyClear) * Math.min(1, dt * CLEAR_EASE)
  body.headLift = isHissing(inst) && inst.doing !== DOING.ATTACK ? LIFT.hiss : RUNS.includes(inst.doing) ? LIFT.run : inst.doing === DOING.EAT ? liftAtMeal(inst.meal) : body.spite ? LIFT.hiss : LIFT.rest
  body.bite = AppleMeal.jawsHeld(inst.meal) + (inst.doing === DOING.EAT ? AppleMeal.jawsAt(inst.meal) : 0)
  body.isAfterPrey = inst.doing === DOING.CHASE || (inst.doing === DOING.FLEE && inst.escapeX !== null)
  body.isAfraid = mindsNobody(inst) || inst.flinch.gone < FLINCH.stares
  body.isAtMeal = inst.doing === DOING.EAT
  body.slopePitch = inst.doing === DOING.EAT ? pitchAtMeal(inst, slopeUnder(inst)) : slopeUnder(inst)
  body.aimAt = target(inst)
  body.idleTime = inst.pace < 1 ? body.idleTime + dt : 0
  body.turnPace = inst.pace
  Predator.updateLed(body, dt, layBody.bind(null, inst))
  forgetOthers(heard)
}

/**
 * Lists what the birds are afraid of by it: all of it while it is out, and the mouth it hisses at.
 * @param {Object} inst - Den centipede inst
 * @param {Array<{x: number, y: number}>} list - Dangers so far
 * @param {number} every - Which joints of it: every such one
 */
export function addDangers(inst, list, every) {
  if (inst.doing !== DOING.AWAY && !isUp(inst)) return
  const { segments } = inst.body
  for (let i = 0; i < segments.length; i += every) list.push(segments[i])
  inst.doing === DOING.OUT && isHissing(inst) && list.push(inst.warned)
}

/**
 * It has bitten the hero: it lets him be and goes home.
 * @param {Object} inst - Den centipede inst
 */
export function onBite(inst) {
  inst.fedLeft = FED
  inst.heard.hero = null
  if (inst.doing === DOING.AWAY) return Predator.notifyKill(inst.body)
  if (inst.doing === DOING.CHASE || inst.doing === DOING.FLEE) return
  isOnGround(inst) ? startBack(inst) : goHome(inst)
}

/**
 * Whether its body touches the hero.
 * @param {Object} inst - Den centipede inst
 * @param {number} heroX - His X
 * @param {number} heroFootY - His feet's Y
 * @returns {boolean}
 */
export function isTouchingHero({ body }, heroX, heroFootY) {
  return Predator.isTouchingHero(body, heroX, heroFootY)
}
//
// With the stick on its back: the hero near it, for as long as it has a mind to be after him (see SPOTS).
//
function quarryNow(inst, dt) {
  const { hero } = inst.heard
  if (!hero) return null
  inst.doingLeft = inst.body.quarry ? inst.doingLeft - dt : SPOTS.sec
  if (inst.doingLeft > 0) return hero
  inst.tiredLeft = SPOTS.tired
  return null
}
//
// Going by itself it does nothing now that has to be done first: a swim, a turn, the last of its writhing.
//
function isFreeAway(body) {
  return !body.swimming && body.islandRetreatX == null && body.writhe <= 0 && !isRideTurning(body.levelInst?.shoreFallTwigs) && !Body.isTurning(body)
}
//
// How far aside of its body a place is (px, 0: over or under it).
//
function offBody({ body: { segments } }, x) {
  const ends = [segments[0].x, segments.at(-1).x]
  return Math.max(0, Math.min(...ends) - x, x - Math.max(...ends))
}
//
// The ground's Y at a world X; over the cave, its mouth's.
//
function groundOver({ groundY, body }, x) {
  return Math.min(groundY, body.landAt(x))
}
//
// The hero is on the ground right by it, or in it.
//
function isUnderfoot(inst, pos) {
  return pos !== null && offBody(inst, pos.x) <= SPOTS.close && pos.y > groundOver(inst, pos.x) - SPOTS.low
}
//
// It goes down into its cave, its tail out on the ground yet, and he is behind it.
//
function isTrailedHome({ doing, body: { segments }, head, mouthX }, hero) {
  return doing === DOING.HOME && hero !== null && segments.at(-1).x < mouthX && hero.x < head.x
}
//
// A stick lies on its back.
//
function isLoaded({ body }) {
  return isTwigOnPredator(body.levelInst?.shoreFallTwigs)
}
//
// Frightened by a bomb.
//
function mindsNobody({ doing, scaredLeft }) {
  return doing === DOING.FLEE || scaredLeft > 0
}
//
// An animal by the cave: it minds the nearest of all it is told of in a frame.
//
function hearAnimal(inst, x, y) {
  const { heard, middleX } = inst
  const groundY = groundOver(inst, x)
  if (mindsNobody(inst)) return
  const far = Math.abs(x - middleX)
  if (far > CLOSE || isOnBank(inst, x) || y < groundY - HIGH.other || y > groundY + LOW) return
  noteEdge(inst, x)
  if (far > heard.far || !isRoused(inst)) return
  heard.far = far
  heard.other = heard.at
  heard.at.x = x
  heard.at.y = y
}
//
// Somebody is at the mouth's very edge this frame (see EDGE).
//
function noteEdge(inst, x) {
  inst.isByEdge ||= x > inst.mouthX - EDGE.px
}
//
// Out at the mouth, or somebody has been at its edge long enough.
//
function isRoused({ doing, head, mouthX, edgeFor }) {
  return doing === DOING.OUT || head.x < mouthX || edgeFor >= EDGE.sec
}
//
// Up on the ground past the mouth.
//
function isOnBank({ rockX }, x) {
  return x > rockX
}
function forgetOthers(heard) {
  heard.other = null
  heard.far = Infinity
}
//
// What it does, by `doing`. Lying round its eggs.
//
function rest(inst, dt) {
  inst.body.state = FACE.calm
  const { hero, other } = inst.heard
  if (inst.intruder) {
    goAfterHero(inst)
    inst.doing = DOING.WAKE
    inst.doingLeft = WAKE.hero
    return
  }
  if (hero || (other && inst.restLeft <= 0)) return comeOut(inst)
  inst.lainFor = inst.food.find() ? inst.lainFor + dt : 0
  if (inst.lainFor > (inst.food.isAwaited() ? OWN_MEAL.most : OWN_MEAL.wait)) getUpToEat(inst)
}
function getUpToEat(inst) {
  inst.isHungry = true
  inst.isOwnMeal = true
  inst.goal.yaw = LEFT
  inst.doing = DOING.ROUND
}
//
// The hero is down in its cave: after him, as after a bird.
//
function goAfterHero(inst) {
  inst.doing = DOING.CHASE
  inst.isAfterHero = true
  inst.prey = inst.intruder
}
function comeOut(inst) {
  inst.doing = DOING.OUT
  inst.hissLeft = HISS_LEAST
  inst.calmFor = 0
}
//
// Out to the mouth, and at whoever is there wherever he is within its reach; there it hisses. One
// behind the mouth it only hisses at.
//
function guard(inst, dt) {
  const { heard, head, goal, body, mouthX, middleX, nest } = inst
  if (inst.intruder) return goAfterHero(inst)
  const { hero } = heard
  const foe = hero ?? (heard.other?.x < middleX ? heard.other : null)
  const least = mouthX - (foe ? OUT.leash : OUT.hiss)
  goal.x = foe ? Math.max(least, Math.min(nest.x + WALL, foe.x)) : least
  goal.z = 0
  turnToGoal(inst)
  const isThere = isUp(inst)
  const isClose = foe && Math.hypot(foe.x - head.x, foe.y - body.segments[0].y) < LUNGE
  body.state = isClose ? FACE.lunge : isThere || (foe && inst.hissLeft < HISS_LEAST) ? FACE.hiss : FACE.run
  isThere && (inst.hissLeft = Math.max(0, inst.hissLeft - dt))
  inst.calmFor = hero || heard.other ? 0 : inst.calmFor + dt
  if (inst.calmFor < CALM || (inst.hissLeft > 0 && isThere)) return
  goHome(inst)
}
function turnToGoal({ goal, head }) {
  const off = goal.x - head.x
  Math.abs(off) > TURN_FROM && (goal.yaw = off > 0 ? RIGHT : LEFT)
}
//
// Woken: it rears up where it lies, then runs after whoever it was, after a bird knocking the apple off its place.
//
function wakeUp(inst, dt) {
  const { body, goal, head } = inst
  body.state = FACE.hiss
  goal.x = head.x
  goal.yaw = head.yaw
  inst.doingLeft -= dt
  if (inst.doingLeft > 0) return
  inst.doing = DOING.CHASE
  if (inst.isAfterHero) return
  inst.isHungry = true
  inst.isOwnMeal = false
  const fruit = inst.food.find()
  fruit && FruitBody.push(fruit, MEAL.kicked)
}
//
// To the left big tree; whoever it is after past it by then (he leapt back over it), it stops where it is. In its cave it is at the hero wherever he
// is. The hero in its way as it is after a bird: at him, no slower.
//
function chase(inst) {
  inst.intruder && !inst.isAfterHero && goAfterHero(inst)
  if (inst.isAfterHero) inst.prey = inst.hunted
  else if (inst.head.x < inst.mouthX && spots(inst)) {
    inst.attackPace = PACE.chase
    return
  }
  if (!inst.prey) return giveUp(inst)
  const { body, goal, head, prey, chaseEndX, mouthX } = inst
  body.state = FACE.run
  goal.yaw = LEFT
  goal.z = 0
  goal.x = chaseEndX
  if (inst.intruder) {
    goal.x = Math.min(inst.nest.x + WALL, prey.x)
    turnToGoal(inst)
    return
  }
  const isPast = head.x < mouthX - OUT.leash && prey.x > head.x + TURN_FROM
  if (head.x - chaseEndX > NEAR && !isPast) return
  giveUp(inst)
}
function giveUp(inst) {
  inst.prey = null
  inst.goal.x = inst.head.x
  stopAbroad(inst)
}
//
// It has run far enough: left of the right big tree it has its walk under it before it on its way home.
//
function stopAbroad(inst) {
  const under = inst.stickX()
  under !== null && inst.head.x < under - HALF && startLeg(inst, 0)
  inst.doing = DOING.LOST
  inst.doingLeft = LOST
}
//
// He has got away: it hisses after it, then looks round.
//
function lose(inst, dt) {
  inst.goal.x = inst.head.x
  inst.doingLeft -= dt
  inst.body.state = inst.doingLeft > LOST * LOST_HISS ? FACE.hiss : FACE.calm
  if (spots(inst) || inst.doingLeft > 0) return
  startBack(inst)
}
//
// Home along the ground, trotting and stopping in turn.
//
function startBack(inst) {
  inst.doing = DOING.BACK
  inst.prey = null
  inst.strollPace = laterOf(TROT)
  inst.strollLeft = laterOf(WALK)
}
function walkBack(inst, dt) {
  const { body, goal, head, nest, mouthX } = inst
  body.state = FACE.calm
  goal.x = nest.x
  goal.z = 0
  goal.yaw = RIGHT
  if (spots(inst) || isOnTour(inst, dt)) return
  inst.strollLeft -= dt
  if (inst.strollLeft <= 0) {
    const isHalt = inst.strollPace > 0
    inst.strollPace = isHalt ? 0 : laterOf(TROT)
    inst.strollLeft = laterOf(isHalt ? HALT : WALK)
  }
  if (head.x > mouthX - OUT.leash) inst.doing = DOING.HOME
}
//
// To and fro under the right big tree, as TOUR has it; whether it still does.
//
function isOnTour(inst, dt) {
  const { tour, goal, head } = inst
  const under = inst.stickX()
  if (tour.at >= TOUR.length || under === null) return false
  goal.x = under + TOUR[tour.at].at
  goal.yaw = goal.x > head.x + NEAR ? RIGHT : goal.x < head.x - NEAR ? LEFT : head.yaw
  inst.strollPace = tour.pace + (TROT.least - tour.pace) * Math.max(0, Math.min(1, (Math.abs(head.x - under) - UNDER.by) / UNDER.ease))
  if (Math.abs(goal.x - head.x) > NEAR) return true
  tour.left -= dt
  if (tour.left <= 0) startLeg(inst, TOUR[tour.at].isLastAlone && !inst.heroOverhead() ? TOUR.length : tour.at + 1)
  return true
}
function startLeg(inst, at) {
  inst.tour.at = at
  inst.tour.left = TOUR[at]?.sec ?? 0
  inst.tour.pace = laterOf(STROLL)
  at >= TOUR.length && (inst.strollPace = laterOf(TROT))
}
//
// Up at the hero on the branch over it and back at its way, by turns (see GAZE).
//
function tickGaze({ gaze, body, doing, heroOverhead }, dt) {
  const hero = GAZES.includes(doing) ? heroOverhead() : null
  const ahead = hero === null ? Infinity : (hero.x - body.segments[0].x) * body.dir
  const isNear = ahead < GAZE.reach && ahead > -GAZE.behind
  gaze.left = isNear ? gaze.left - dt : 0
  if (isNear && gaze.left <= 0) {
    gaze.isUp = !gaze.isUp
    gaze.left = laterOf(gaze.isUp ? GAZE.look : GAZE.rest)
  }
  gaze.isUp = isNear && gaze.isUp
  body.gazeAt = gaze.isUp ? hero : null
}
//
// The hero on the ground by it: at him.
//
function spots(inst) {
  if (!inst.heard.hero) return false
  inst.doing = DOING.ATTACK
  inst.attackPace = PACE.attack
  inst.doingLeft = SPOTS.sec
  return true
}
//
// Whether it has only thrown itself at the hero in its way, a bird still to be run after.
//
function isAmidChase({ doing, prey, isAfterHero }) {
  return doing === DOING.ATTACK && Boolean(prey) && !isAfterHero
}
function attack(inst, dt) {
  const { heard, goal, body, head, chaseEndX, mouthX } = inst
  const { hero } = heard
  inst.doingLeft -= dt
  if (!hero || (inst.doingLeft <= 0 && !isUnderfoot(inst, hero))) {
    if (hero) inst.tiredLeft = SPOTS.tired
    if (!isAmidChase(inst)) return startBack(inst)
    inst.doing = DOING.CHASE
    return
  }
  goal.x = Math.max(chaseEndX, Math.min(mouthX - OUT.leash, hero.x))
  goal.z = 0
  turnToGoal(inst)
  body.state = Math.abs(hero.x - head.x) < LUNGE ? FACE.lunge : FACE.hiss
}
function laterOf({ least, range }) {
  return least + Math.random() * range
}
//
// From a bomb at a run, minding nobody: home, till it is down by its eggs (or at the apple it has yet to eat up); out on the ground with the burst
// between it and home, the other way.
//
function runAway(inst) {
  const { segments } = inst.body
  const isCutOff = goneTo(inst) !== null && inst.burstX > (segments[0].x + segments.at(-1).x) / 2
  inst.escapeX = isCutOff ? Math.max(inst.chaseEndX, inst.head.x - ESCAPE) : null
  inst.doing = DOING.FLEE
  inst.tour.at = TOUR.length
  inst.isScared = false
  inst.prey = null
  inst.hissLeft = 0
  forgetOthers(inst.heard)
  inst.heard.hero = null
}
function flee(inst) {
  const { body, goal, head, nest, mouthX, food, isHungry, escapeX } = inst
  body.state = FACE.run
  if (escapeX !== null) return fleeOff(inst)
  goal.x = nest.x + BEHIND + BRAKE_PX
  goal.z = head.x < mouthX ? 0 : LANES.far
  goal.yaw = RIGHT
  if (head.x < mouthX) return
  const fruit = isHungry ? food.find() : null
  const isAtApple = Boolean(fruit) && fruit.x - head.x < APPLE_NEAR
  if (isAtApple || head.x > nest.x + ROUND) inst.doing = DOING.HOME
}
//
// Far enough from the burst it stops, hisses back at it and goes home by and by.
//
function fleeOff(inst) {
  const { goal, head, escapeX } = inst
  goal.x = escapeX
  goal.z = 0
  goal.yaw = LEFT
  if (head.x - escapeX > NEAR) return
  inst.escapeX = null
  stopAbroad(inst)
}
function goHome(inst) {
  const { head, nest, goal, body } = inst
  const isRound = head.yaw > LEFT / 2 && head.x > nest.x + ROUND && body.segments.at(-1).isBehind
  inst.doing = isRound ? DOING.CURL : DOING.HOME
  inst.hissLeft = 0
  goal.yaw = inst.doing === DOING.CURL ? LEFT : RIGHT
}
//
// In, down the burrow and on behind its eggs; before them, too near to get behind, it first goes up again (see TURN_AT).
//
function home(inst) {
  const { head, nest, goal, heard, body } = inst
  body.state = FACE.calm
  if (head.yaw > LEFT / 2) goal.yaw = head.x > nest.x + TURN_AT ? LEFT : RIGHT
  else if (head.yaw < TURNED) goal.yaw = isTooNear(inst) ? LEFT : RIGHT
  goal.x = nest.x + (goal.yaw === LEFT ? TURN_AT - BRAKE_PX : BEHIND + BRAKE_PX)
  goal.z = goal.yaw === LEFT ? LANES.near : LANES.far
  if (inst.intruder) return goAfterHero(inst)
  if (isTrailedHome(inst, heard.hero) && spots(inst)) return
  if ((heard.hero || heard.other) && (goal.yaw === LEFT || head.x < nest.x + EGGS.x1)) return comeOut(inst)
  if (inst.isHungry && head.x > inst.mouthX) return startMeal(inst)
  if (goal.yaw === LEFT || head.x < nest.x + BEHIND) return
  inst.doing = DOING.CURL
}
//
// Whether, before the eggs or going to be there, it would not have moved over behind them by the time it comes to them.
//
function isTooNear({ head, nest }) {
  return head.z >= SIDE && head.x + CROSS_PX * Math.log((head.z - LANES.far) / (SIDE - LANES.far)) > nest.x + EGGS.x1
}
//
// By the eggs it keeps to its side of them, whatever it is about: behind them it goes on round their far end before it turns to the left.
//
function keepRoundEggs({ head, goal, nest }) {
  const at = head.x - nest.x
  if (at < EGGS.x1 || at > EGGS.x2) return
  if (head.z >= SIDE) {
    goal.z = Math.max(goal.z, 0)
    return
  }
  if (head.yaw > TURNED) return
  goal.z = LANES.far
  if (goal.yaw !== LEFT || at >= BEHIND) return
  goal.yaw = RIGHT
  goal.x = nest.x + BEHIND + BRAKE_PX
}
//
// Up from its eggs, past the apple and round, to come at it as it does from the mouth. Once it has begun to turn it turns to the end, its bend carrying it on.
//
function goRound(inst) {
  const { head, goal, heard, body, food, mouthX } = inst
  const fruit = food.find()
  body.state = FACE.calm
  goal.z = 0
  if (inst.intruder) return goAfterHero(inst)
  if (heard.hero || heard.other) return comeOut(inst)
  if (fruit) goal.x = Math.min(mouthX + ROUND_LIP, fruit.x - ROUND_APPLE)
  if (goal.yaw === LEFT && fruit && head.x - goal.x > NEAR) return
  goal.yaw = RIGHT
  if (head.yaw < TURNED) inst.doing = DOING.HOME
}
//
// Home from the chase: at the apple, if it still lies there before it.
//
function startMeal(inst) {
  const fruit = inst.food.find()
  inst.isHungry = Boolean(fruit) && fruit.x > inst.head.x
  if (!inst.isHungry) return
  inst.doing = DOING.EAT
  AppleMeal.start(inst.meal, fruit.x - MEAL.room)
}
//
// Up to the apple, a bite, chewing, and after what is left of it wherever it has rolled; then on round its eggs.
//
function eat(inst, dt) {
  const { head, goal, heard, body, food, meal } = inst
  const fruit = food.find()
  body.state = FACE.calm
  goal.yaw = RIGHT
  goal.z = 0
  if (inst.intruder) return goAfterHero(inst)
  if (heard.hero || heard.other) return comeOut(inst)
  fruit || (head.z += (LANES.far - head.z) * Math.min(1, dt * ASIDE_EASE))
  if (!fruit && !AppleMeal.isChewing(meal)) return endMeal(inst)
  const jawsX = fruit ? placeToBite(inst, fruit) : head.x
  inst.over = Math.max(0, Math.min(MEAL.back, head.x - jawsX))
  goal.x = AppleMeal.isAiming(meal) ? Math.max(head.x, jawsX) : head.x
  AppleMeal.step(meal, fruit, goal.x - head.x, dt) && onPiece(inst, fruit)
}
//
// Where its head is to be for its jaws' tips to meet where the next bite ends, however steep the ground: the first place left of the apple
// that is far enough.
//
function placeToBite({ body, meal }, fruit) {
  const reach = body.segments[0].radius + SNOUT_REACH
  const spotX = fruit.x - FruitBody.biteLine(fruit, LEFT, meal.left)
  let x = spotX
  while (Math.hypot(spotX - x, fruit.y - headYAt(body, x)) < reach && spotX - x < reach) x--
  return x
}
function headYAt(body, x) {
  return body.landAt(x) - Body.HEAD_RIDE - body.bodyClear - LIFT.bite
}
//
// Its head is bent to the apple, the opening of its jaws round it.
//
function pitchAtMeal({ body, food }, slope) {
  const fruit = food.find()
  if (!fruit) return slope
  const head = body.segments[0]
  return Math.atan2(fruit.y - head.y, Math.max(1, fruit.x - head.x)) - body.mouth * JAW_OPEN / 2
}
function onPiece(inst, fruit) {
  const { meal, food, body, isOwnMeal } = inst
  body.mouthful = meal.mouthful
  dropCrumbs(inst)
  food.onBite(fruit.x)
  meal.left <= 0 && food.finish(fruit, isOwnMeal)
}
//
// The piece in its jaws, whatever it does meanwhile.
//
function chew(inst, dt) {
  const { body, meal } = inst
  if (!AppleMeal.chew(meal, dt)) return
  body.mouthful = meal.mouthful
  dropCrumbs(inst)
}
function dropCrumbs({ body, mouth, meal }) {
  mouthAt(body, mouth)
  AppleMeal.spill(meal, mouth)
}
function drawMorsel({ meal }, x, y) {
  AppleMeal.drawPiece(meal, x, y)
}
function endMeal(inst) {
  AppleMeal.renew(inst.meal)
  inst.over = 0
  inst.isHungry = false
  inst.doing = DOING.HOME
}
function liftAtMeal(meal) {
  return AppleMeal.isChewing(meal) ? LIFT.chew : LIFT.bite
}
//
// How far back along its trail its head is: drawn back between two bites, at the apple as it lunges.
//
function drawBack(inst, dt) {
  const { meal, over } = inst
  const isEating = inst.doing === DOING.EAT
  const shot = isEating ? AppleMeal.lungeShare(meal) : null
  if (shot !== null) {
    inst.pull = over + (inst.pullFrom - over) * (1 - shot)
    return
  }
  const to = (isEating ? over : 0) + (!isEating || AppleMeal.isComingUp(meal) ? 0 : MEAL.pull)
  inst.pull += (to - inst.pull) * Math.min(1, dt * PULL_EASE)
  inst.pullFrom = inst.pull
}
//
// Round them, till its head lies before them.
//
function curl(inst) {
  const { head, nest, goal, heard, body } = inst
  body.state = FACE.calm
  goal.x = nest.x + HEAD
  goal.z = LANES.near
  goal.yaw = LEFT
  if (head.yaw < LEFT - TURNED) return
  if (inst.intruder) return goAfterHero(inst)
  if (heard.hero) return comeOut(inst)
  if (head.x > goal.x + NEAR) return
  inst.doing = DOING.REST
  inst.restLeft = REST
}
const RUNS = [DOING.OUT, DOING.CHASE, DOING.ATTACK, DOING.FLEE]
const LIVES = {
  [DOING.REST]: rest,
  [DOING.OUT]: guard,
  [DOING.HOME]: home,
  [DOING.CURL]: curl,
  [DOING.WAKE]: wakeUp,
  [DOING.CHASE]: chase,
  [DOING.LOST]: lose,
  [DOING.BACK]: walkBack,
  [DOING.ATTACK]: attack,
  [DOING.FLEE]: flee,
  [DOING.ROUND]: goRound,
  [DOING.EAT]: eat
}
//
// Its head is up at the mouth.
//
function isUp({ head, mouthX }) {
  return head.x < mouthX - OUT.hiss / 2
}
function isHissing({ body }) {
  return body.state === FACE.hiss || body.state === FACE.lunge
}
function target({ heard, aim, prey }) {
  const at = heard.hero ?? heard.other ?? prey
  if (!at) return null
  aim.x = at.x
  aim.y = at.y - (heard.hero ? HERO_UP : 0)
  return aim
}
//
// How fast it goes now, braking as it comes to its place.
//
function paceTo({ doing, body, goal, head, strollPace, scaredLeft, attackPace }) {
  if (doing === DOING.REST || doing === DOING.WAKE || doing === DOING.LOST) return 0
  const left = Math.abs(goal.x - head.x)
  const most = doing === DOING.OUT && body.state === FACE.lunge ? PACE.lunge : doing === DOING.BACK ? strollPace : doing === DOING.ATTACK ? attackPace : PACE[doing] * (scaredLeft > 0 && HURRIES.includes(doing) ? HURRY : 1)
  return left < NEAR / 2 ? 0 : most * Math.min(1, left / BRAKE_PX + NEAR / BRAKE_PX)
}
//
// Its head goes `way` px on, its trail left behind it every STEP px.
//
function go(inst, way) {
  const { head, trail } = inst
  let left = way
  while (left > 0) {
    const step = Math.min(left, STEP - trail.rest)
    advance(inst, step)
    trail.rest += step
    left -= step
    if (trail.rest < STEP) continue
    trail.rest = 0
    for (const key of ['x', 'z', 'yaw']) {
      trail[key].copyWithin(1, 0, TRAIL_COUNT - 1)
      trail[key][0] = head[key]
    }
  }
}
//
// A step of the head along the ground: round its bend, or straight on and over to the z it is to go at.
//
function advance(inst, step) {
  const { head, goal, nest, body } = inst
  const wide = inst.doing === DOING.CURL || head.x > nest.x + ROUND ? BEND.nest : BEND.out
  const turn = Math.max(-step / wide, Math.min(step / wide, goal.yaw - head.yaw))
  head.yaw += turn
  const slope = (body.landAt(head.x + SLOPE_PX) - body.landAt(head.x - SLOPE_PX)) / (SLOPE_PX * 2)
  head.x = Math.min(nest.x + WALL, head.x + Math.cos(head.yaw) * step / Math.hypot(1, slope * Math.cos(head.yaw)))
  if (Math.abs(turn) > 0) head.z += Math.sin(head.yaw) * step
  else head.z += (goal.z - head.z) * Math.min(1, step / CROSS_PX)
}
//
// As it is made: in from the burrow and round its eggs at one go.
//
function curlUp(inst) {
  const { trail, head } = inst
  for (let i = 0; i < TRAIL_COUNT; i++) {
    trail.x[i] = head.x - i * STEP
    trail.z[i] = head.z
  }
  while (inst.doing !== DOING.REST) {
    LIVES[inst.doing](inst)
    go(inst, STEP)
  }
  inst.restLeft = 0
  inst.body.bodyClear = CLEAR.lie
  layBody(inst, inst.body, 0)
}
//
// Its trail as it lies now, straight on behind its tail; what it does not fit goes away softly (Body.beginSeam).
//
function layTrail(inst) {
  const { trail, head, body } = inst
  const { segments } = body
  const at = Body.segmentOffsets()
  Body.beginSeam(body)
  head.x = segments[0].x
  head.yaw = segments[0].yaw
  head.z = segments[0].lane / TILT.out
  let i = 1
  for (let n = 0; n < TRAIL_COUNT; n++) {
    const gone = n * STEP
    while (i < segments.length - 1 && at[i] < gone) i++
    const [a, b] = [segments[i - 1], segments[i]]
    const u = (gone - at[i - 1]) / (at[i] - at[i - 1])
    const over = Math.max(0, gone - at[i])
    trail.x[n] = over ? b.x - Math.cos(b.yaw) * over : mix(a.x, b.x, u)
    trail.yaw[n] = mix(a.yaw, b.yaw, Math.min(1, u))
    trail.z[n] = mix(a.lane, b.lane, Math.min(1, u)) / TILT.out
  }
  trail.rest = 0
}
function layBody(inst, body, dt) {
  body.dir = Math.cos(inst.head.yaw) < 0 ? -1 : 1
  body.x = inst.head.x
  body.vx = Math.cos(inst.head.yaw) * inst.pace
  Body.layOnTrail(body, dt, trailAt.bind(null, inst))
  sortRoundEggs(inst)
}
//
// Which of its segments are behind the eggs, for drawing it (predator-draw.js). One that is away from them and not behind goes with the next one towards the
// tail, so that the whole of it is drawn in its own order; with none there, with the next one towards the head.
//
function sortRoundEggs({ body: { segments }, nest }) {
  let isBehind = null
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i]
    if (seg.z < SIDE || seg.x > nest.x + ROUND) {
      if (isBehind === null) for (let n = i + 1; n < segments.length; n++) segments[n].isBehind = seg.z < SIDE
      isBehind = seg.z < SIDE
    }
    seg.isBehind = Boolean(isBehind)
  }
}
//
// Where its head was `along` px ago, and a bit more with the head drawn back.
//
function trailAt(inst, along, out) {
  const { trail, head } = inst
  const gone = along + (inst.pull + jerkNow(inst.flinch)) * Math.exp(-along / MEAL.soft)
  const at = (gone - trail.rest) / STEP
  const i = Math.min(TRAIL_COUNT - 2, Math.floor(at))
  const u = at < 0 ? gone / Math.max(trail.rest, 1e-6) : Math.min(1, at - i)
  const from = at < 0 ? head : null
  out.x = from ? mix(from.x, trail.x[0], u) : mix(trail.x[i], trail.x[i + 1], u)
  out.yaw = from ? mix(from.yaw, trail.yaw[0], u) : mix(trail.yaw[i], trail.yaw[i + 1], u)
  const z = from ? mix(from.z, trail.z[0], u) : mix(trail.z[i], trail.z[i + 1], u)
  const down = Math.max(0, Math.min(1, 1 - (inst.nest.y - inst.body.landAt(out.x)) / TILT.over))
  const lane = z * mix(TILT.out, TILT.nest, down)
  out.z = z
  out.lane = lane > 0 ? TILT.most * (1 - Math.exp(-lane / TILT.most)) : lane
  return out
}
//
// How far back its head has jerked at a burst.
//
function jerkNow({ gone, hard }) {
  if (gone >= FLINCH.sec) return 0
  const beat = Math.sin(gone / FLINCH.sec * FLINCH.jerks * Math.PI)
  return FLINCH.pull * hard * beat * beat * Math.exp(-gone * FLINCH.fades)
}
function mix(a, b, u) {
  return a + (b - a) * u
}
//
// How the way under its head goes (rad, down positive as it goes).
//
function slopeUnder({ head, body }) {
  const way = Math.cos(head.yaw)
  return Math.atan((body.landAt(head.x + SLOPE_PX) - body.landAt(head.x - SLOPE_PX)) / (SLOPE_PX * 2)) * way
}
function drawNest({ k, meal: { crumbs } }, nest) {
  drawStaticDecorSprite(k, nest)
  AppleCrumb.onDraw(crumbs)
}
