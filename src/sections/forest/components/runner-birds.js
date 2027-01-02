import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as Ants from './ants.js'
import * as BirdBody from '../utils/forest-bird-body.js'
import * as FruitBody from '../utils/forest-fruit-body.js'
import * as AppleCrumb from '../utils/forest-apple-crumb.js'
import * as RunnerBird from '../utils/forest-runner-bird.js'
import * as Leap from '../utils/forest-runner-leap.js'
import * as StonePerch from '../utils/forest-stone-perch.js'
//
// The spotted birds that run about the forest's ground and never fly (drawn by forest-runner-bird.js). They live as the
// greater roadrunner does (Geococcyx californianus): walk about briskly, stop dead with the head up and look round, walk on; an
// ant ahead is dashed at and pecked up, then the ones next to it, one after another, and swallowed with the beak thrown up. On the run the body and the head lie
// flat along the ground. Now and then one stands in the sun, its feathers ruffled and its eyes half shut.
//
// Every animal, the hero and the bombs scare them. One runs off to where it is quiet, faster than any of them; driven to the lake or
// to the level's end it runs right past whoever drove it there — over the low ones with a leap — and stops only where it
// is calm. The ants eaten come out of their nest anew (Ants.catchAnt), and they leave off while many are missing.
//
// They love apples: for one lying on the ground both come running from anywhere, and peck it up, one from either side: a piece comes off in a
// beak, the apple rolls over to the other bird and back with its peck; they lift their heads and chew, crumbs falling, swallow and step after it. With the hero on the ground by the
// apple, on his way to it or rolling it, they fear him just as with no apple about (up on the stump or a branch he is no matter), and are back
// at it as soon as he has left it; as he rolls it on they come after him, a little way behind, and never go far from him (TRAIL). The apple sent over the anthill by him, who has to find his way past it, it does not trust for a while. Valera and the apple bug it does not mind then, all the others it fears as ever; the bug carrying the apple off, both run far away. Into the centipede's cave the
// nearer one runs in for an apple too, as soon as the hero has gone from there and neither he nor anything else is in its way, and nothing stirs in it, be there one apple or more (the one nearest to the mouth first), also with one outside that somebody keeps them from; its first bite wakes the centipede, which is after it all the way to the left big tree.
// Gone after somebody to the left it leaves the apple alone: those right of it run in and go on with it till it is on its way back.
// The hero on the bank past the cave's mouth is no matter to them. With the hero in their way there the centipede eats it up itself; one of them runs up to the mouth then, looks down, and is driven off.
//
// Now and then one hops up on a stone, looks about from there and hops down again; scared it leaps right off it.
//
// The two are not alike (NATURES), nor do they look so (the spots on their backs): the one is quick and restless and keeps nearer, the other takes its time and stands farther off. Neither
// does a thing because the other does: each has its own pauses, its own place about the hero, its own whims while it waits. One of them is a little bigger (SIZES).
//
const BIRDS = 2
const SIZES = [1.06, 0.94]
const NOWHERE = []
const TAU = Math.PI * 2
const STATE = { STAND: 'stand', WALK: 'walk', DASH: 'dash', SEEK: 'seek', PECK: 'peck', GULP: 'gulp', SUN: 'sun', FLEE: 'flee', FETCH: 'fetch', TRAIL: 'trail', BITE: 'bite', CHASED: 'chased', PEEK: 'peek', CLIMB: 'climb', PERCH: 'perch' }
//
// Px/s: walking, dashing at an ant, running away (the centipede at its fastest makes 640). How fast it gets
// to its pace (a second).
//
const PACE = { walk: 78, dash: 400, flee: 760 }
const HASTE = { walk: 6, dash: 9, flee: 9, stop: 13 }
const FULL_RUN = 380
const GOING_FULL = 45
const STEP_FROM = 20
//
// Fear (px): it runs from what is within FEAR of it across and FEAR_HIGH up or down, keeps an eye on what is within WATCH, is calm where nothing is
// within CALM. A place is worth how far the nearest animal is from it (no more than ENOUGH), less WAY of the way there, less PASS if
// it has to run past one, less TOGETHER if the other bird goes there too.
//
const FEAR = 175
const FEAR_HIGH = 150
const WATCH = 320
const CALM = 330
const ENOUGH = 620
const WAY = 0.12
const PASS = 210
const TOGETHER = { near: 190, by: 160 }
const PLACE_STEP = 45
const RETHINK = 0.3
const BURST_RUN = 420
//
// At a burst it springs up into the air, FRIGHT.high px, and comes down FRIGHT.far px farther from it, never on less than FRIGHT.least px of room.
//
const FRIGHT = { high: 130, far: 250, least: 120 }
const THERE = 8
//
// A leap (forest-runner-leap.js). Over the burrow's mouth: from FROM px before it to as far behind. Over low animals in its way (a middle up to LOW px over the ground, points of them no farther apart
// than OVER.link px): over all of them, OVER.side px before the first and behind the last of them still higher than they are (`tall` of how high their middles are, and OVER.clear px more); it looks for one OVER.look px ahead. Behind one that
// goes its own way nearly as fast (slower up to it than OVER.slow px/s) it stays back, OVER.back px. It never leaps but at a run: it takes off at LEAP.least px/s or faster, so before a hole it speeds up
// to LEAP.pace over the last LEAP.runUp px; with too little room left for that it first runs back for more. It goes down on its legs for LEAP.crouch s before (FRIGHT: LEAP.start). In the air it hardly changes its pace (`steer` a second),
// and only to come down clear of something; it does not turn. It lands with `kept` of its pace. It comes to rest no nearer to a hole than that run-up.
//
const LEAP = { from: 34, low: 74, pace: 430, least: 330, runUp: 50, crouch: 0.09, start: 0.07, steer: 5, steerMost: 900, kept: 0.82 }
// The hero in its way it leaps over in any mood (`lows`), not only as it runs for its life: whether it goes round him to the apple he rolls, to its place behind him or just by. Its middle lies up to HERO.low px over the
// ground for that (on the anthill's side too), HERO.over px under what it has to clear. It speeds up before him, and with him nearer than HERO.close px it leaps from where it stands, HERO.side px clear of him
// either way. Nearer than HERO.near px it has no room to get up: it runs back from him first, till he is HERO.room px off; the faster he comes at it the sooner it does all that (`ahead` s of his way). Whoever he turns from under, or runs away from, in the air comes down HERO.short px short of him if it would take more than `faster` of its pace to get over. While he is in the air himself (up or down faster
// than HERO.fast px/s, and HERO.lands s after) it waits for him to come down, HERO.back px off.
//
const OVER = { side: 42, tall: 2.2, clear: 9, link: 70, look: 480, slow: 220, back: 60, near: 210, ease: 8 }
const HERO = { low: 118, over: 54, side: 36, near: 62, close: 100, room: 150, ahead: 0.24, fast: 150, lands: 0.1, back: 105, most: 500, short: 52, faster: 1.7, steer: 14, comes: 60, cornered: 90 }
//
// On a stone (forest-stone-perch.js): `share` of the times it has stood long enough it goes to one within `reach` px, stops `side` px beside it, no nearer to its place on it than `off`
// px, goes down on its legs for `crouch` s and hops up, `high` px over it. It stays there STAY.least..+range s, turning round now and then (`turn` a second), and hops down as far beside it; scared, or
// called off by something, it is down in a longer leap (`far` px on, crouching for `start` s).
//
const STONE = { share: 0.3, reach: 380, side: 12, off: 34, crouch: 0.2, high: 17, turn: 0.35, far: 60, start: 0.05 }
const STAY = { least: 2.5, range: 5 }
const STAYS = [STATE.PERCH, STATE.STAND, STATE.SUN]
const REST = LEAP.from + LEAP.runUp
//
// Standing (s), a walk (px), the sun bath (s).
//
const STAND = { least: 0.7, range: 2.6 }
const WALK = { least: 50, range: 260 }
const SUN = { least: 3.5, range: 4 }
const ALERT = { least: 0.9, range: 1.2 }
//
// What the two are like, dealt out by lot, each of the numbers give or take OWN of itself: how long it stands and thinks (`still`), its pace, how far it walks (`roam`), how often
// it suns itself (`sun`), how far off the hero it keeps (`off`: 0 near … 1 far, see TRAIL) and how long it stares at an animal not far off before it walks away from it (`stare`, s). Neither stands down nearer than ROOM px to where the other one is or goes; stopped short nearer than CROWD px to it, it walks off after CROWDED of that stare.
//
const NATURES = [{ still: 0.6, pace: 1.08, roam: 1.3, sun: 0.05, off: 0.2, stare: 2.2 }, { still: 1.6, pace: 0.92, roam: 0.7, sun: 0.17, off: 0.65, stare: 6 }]
const OWN = 0.15
const ROOM = 130
const CROWD = 70
const CROWDED = 0.12
//
// Waiting about the hero for the apple each has whims of its own, one every WHIM.least..+range s: another place, a peck at the ground (TAPS: how many) or a look away from him.
// HEED: how long it takes each to mark that he rolls the apple on, or stands in its way (s).
//
const WHIM = { least: 0.7, range: 2.6, place: 0.4, tap: 0.75 }
const TAPS = { least: 1, range: 2.4 }
const HEED = { least: 0.05, range: 0.6 }
//
// Hunting: an ant within SIGHT px, no higher than UP over the ground, not sooner than HUNGRY.least..+range s after the last meal, and
// only while fewer than MISSING ants are being eaten or waited for. Its beak comes down BEAK px before its feet as it pecks: it steps up to an ant ever
// slower (`ease` a second of the way left, no slower than `least` px/s) till that is right under it (AT_ANT px), and every ant within BITE px of the beak is gone. A peck lasts
// PECK.lasts s: the head is thrown back for PECK.back of it, strikes down and takes the ant at PECK.at. A meal is MEAL.least..+range
// ants: with its head low it steps (MEAL.pace) from one to the next nearest within MEAL.reach px, turning if it is behind, and pecks
// at the ground again where it missed; it is MEAL.wait s after the ants at the most. Then it swallows for PECK.gulp s.
//
const SIGHT = 170
const UP = 12
const HUNGRY = { least: 4, range: 6 }
const MISSING = 16
const BEAK = 8
const AT_ANT = 2
const BITE = 9
const ANT_PACE = 40
const STEP_UP = { ease: 9, least: 34 }
const PECK = { lasts: 0.34, back: 0.3, at: 0.6, gulp: 0.45 }
const MEAL = { least: 3, range: 4, reach: 120, pace: 130, wait: 1.6 }
//
// An apple: seen `notice` s after it has come down there, rolling still or not; run for at `pace` px/s, the last `slow` px ever slower, no slower than `least`; standing
// within `near` px of its place by it (REACH px from the apple's side) it pecks, PECKS times till it is gone, resting for a moment (`rest`) in
// between; one that has rolled up to it, no more than `tooNear` px nearer than its place, it pecks at once, from one nearer still it steps back (up to `back` px); each
// peck sends it rolling away at `jerk` px/s, and off a bird's feet, `feet` px from the apple's side, it rolls back at `kept` of its pace: to and fro between the two.
// With the anthill between it and the hero who has rolled it there it is left alone for
// `across` s. The hero within SHY.from px of the apple keeps them off till he is SHY.to px away: they are at it as soon as he goes from it, with him no nearer than SHY.bird px to
// the bird, less than any other animal may come (FEAR), as he does while it rolls on from his feet and he runs after it (standing or gone the other way for SHY.leaves s he has left it); one with him near, or in its way there, does not come. More than SHY.high px over the ground he is no matter, once he has been there SHY.hold s: a jump does not count. An animal nearer to the apple than GUARDED px keeps it off altogether.
//
const FOOD = { notice: { least: 0.15, range: 0.35 }, pace: 420, slow: 90, least: 55, near: 5, pecks: 12, tooNear: 8, back: 40, feet: 9, kept: 0.6, rest: { least: 0.1, range: 0.35 }, jerk: { least: 45, range: 65 }, across: 9 }
const REACH = 17
//
// A peck at an apple is aimed at it, on the cave's steep slope too. Bent down over it a bird turns about a point PECKS.back px behind its feet and `high` px over them, its beak `arm` px from there and `deep` px
// in the apple then, its halves closing on a piece; `off`: how much less its pitch is than the beak's way down (rad). It stands where that reaches.
//
const PECKS = { back: 2, high: 23, arm: 24.4, deep: 0.5, off: 0.16, least: 0.15, most: 1.5, near: 4, tries: 6 }
const SHY = { from: 100, to: 125, bird: 80, high: 80, hold: 0.7, leaves: 0.35 }
const GUARDED = 200
//
// After the hero rolling the apple on: each at a place of its own, `gap` to `gap` + `spread` px off him, by its nature and by chance (`stray`: share of `spread`), another one
// now and then (WHIM), no nearer than `apart` px to the other's; as fast as it takes (`ease` a second
// of the way left, no slower than `least` px/s nor faster than FOOD.pace); come nearer to its place than `still` px it stands and looks, till that is `off` px away.
// They come behind him, so to the left of him as he rolls it to the cave: one before him runs past him there at once. He comes at them: they back away, no farther than that;
// nearer than `close` px one runs as it can.
// `hold` s after he has gone from the apple, it at rest, those he is not in the way of go for it; the others, him between them and it, run past him to it, `covet` s after he has left it at the most; one more than `pass` px behind him has passed him.
// An apple rolls by his feet no farther than `feet` px from him; the way he rolls it changes for them once it has been `turn` px off him the other way for `sure` s.
//
const TRAIL = { gap: 235, spread: 260, stray: 0.4, apart: 60, ease: 4.5, least: 60, still: 12, off: 45, pass: 195, close: 115, hold: 0.1, covet: 20, feet: 120, turn: 18, sure: 0.6 }
//
// The apple bug, no farther than RIVAL.from px from the apple, comes for it: only the nearer bird stays after it then, on the side away from the bug, snatches
// one bite and runs. With the bug within RIVAL.near px of it, or RIVAL.by px of the apple, it runs with none; the apple is not thought of again for RIVAL.scare s.
//
const RIVAL = { from: 220, near: 75, by: 90, scare: 4 }
//
// The piece in its beak: chewed in CHEW.bites bites, CHEW.hz a second, whatever it does meanwhile, its beak open by CHEW.gape at the most, its
// head going by CHEW.nod; then swallowed for CHEW.gulp s. A bite drops up to CHEW.crumbs crumbs. As it strikes its beak is open by GAPE.
//
const CHEW = { bites: 5, hz: 4.4, gape: 0.62, held: 0.3, nod: 0.07, gulp: 0.3, crumbs: 2 }
const GAPE = 0.9
//
// In the cave: it sets out for it once the apple has lain there DEN.wait s and the hero is SHY.from px away from the mouth and not between them, or off the ground (`isHeroUp`), waits DEN.before px before the
// mouth till the centipede lies still, runs right down to the apple as fast as it can, slowing over the last DEN.slow px; its first bite wakes the centipede, and it
// runs for the left end of the ground, GAP.near..far px ahead of the centipede's head: at its utmost pace when nearer, at CHASED_PACE when farther.
// With the centipede gone from its cave farther than DEN.free px left of the mouth those right of it run in and eat, till it is DEN.back px from there: then they are out at once.
// Nearer to its mouth than DEN.off px they never go but for an apple (`ownX2`: where their own ground ends).
//
const DEN = { wait: 1.3, slow: 130, edge: 60, off: 420, before: 295, free: 800, back: 620 }
const GAP = { near: 120, far: 260 }
//
// The centipede has eaten up the apple in its cave they never got at (onRobbed). PEEK.wait s after that, it lying still again and the hero not
// within PEEK.shy px of the mouth, the nearer one runs there, past him if need be, stands PEEK.at px down over the lip and looks in for PEEK.look s; the centipede
// starts up, and PEEK.react s later the bird is off.
//
const PEEK = { wait: 1, shy: 210, at: 14, look: 1.5, react: 0.28 }
const CHASED_PACE = 430
const CHASED_ROOM = 40
//
// Poses: beak down is positive (rad), `down` how much lower the body is (px).
//
const POSE = {
  stand: { pitch: -0.2, nod: 0, down: 0 },
  alert: { pitch: -0.4, nod: 0.08, down: -1 },
  walk: { pitch: -0.05, nod: 0, down: 0 },
  run: { pitch: 0.12, nod: -0.06, down: 2.5 },
  peck: { pitch: 1, nod: 0.6, down: 4.5 },
  back: { pitch: 0.5, nod: -0.15, down: 3 },
  seek: { pitch: 0.62, nod: 0.25, down: 3.5 },
  gulp: { pitch: -0.5, nod: -0.35, down: 0 },
  chew: { pitch: -0.08, nod: 0.12, down: 0.5 },
  sun: { pitch: -0.32, nod: 0.12, down: 3 },
  peek: { pitch: 0.3, nod: 0.5, down: 2 }
}
const BOB = { walk: 0.09, run: 1.6 }
//
// Its head: turned to the viewer by more than some 0.6 rad its far half shows from behind the beak in pieces.
//
const LOOK = { least: 0.35, range: 1.3, yaw: 0.58, back: 0.25, nod: 0.2 }
const BLINK = { least: 1.4, range: 3.4, lasts: 0.13 }
const SUN_LIDS = 0.55
const GAZE = 0.9
const BREATH = { hz: 0.6, by: 0.1 }
const TURN = { calm: 0.24, flee: 0.13 }
//
// Where its head is from its feet as it stands (px).
//
const HEAD = { ahead: 18, up: 42 }
const RATE = { body: 14, head: 13, peck: 34, ground: 22, foot: 60, leap: 30, puff: 5, lids: 40, gape: 30 }
const SLOPE_STEP = 9
//
// How far under the body's own ground a foot can reach (px).
//
const LEG_GIVE = 2.5
//
// A foot lies along the ground between its toes and its heel (px before and behind its ankle), aslant by `most` rad at the most.
//
const SOLE = { toes: 5, heel: 3, most: 0.45 }
const VIEW_PAD = 60

/**
 * Lets the runners out.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x1 - The ground they run about on: from the lake
 * @param {number} cfg.x2 - to the cave's mouth
 * @param {Array<{x1: number, x2: number}>} cfg.gaps - Holes in it they leap over
 * @param {(x: number) => number} cfg.groundAt - The ground's top at an X
 * @param {Object} cfg.ants - The forest's ants (ants.js)
 * @param {{find: () => Object|null, findInDen: (() => Object|null)|undefined, finish: (fruit: Object) => void, onPeck: (x: number) => void, piece: {sprite: string, size: number}}} cfg.food - The apple on the ground (a tree fruit spot), the one in the centipede's cave (needed with cfg.den), its end, a peck at it heard,
 *   what a piece of it looks like
 * @param {number} [cfg.moundX] - The middle of the anthill the hero cannot walk over
 * @param {{mouthX: number, isClear: () => boolean, goneTo: () => number|null, isQuiet: () => boolean, isAstir: () => boolean, wake: (place: {x: number, y: number}) => boolean, shoo: () => boolean, chaser: () => ({x: number}|null)}} [cfg.den] - The centipede's cave: where it begins, whether the
 *   centipede is neither out of it nor at the apple, how far it has gone from it (its X; null: it has not), whether it lies still there or is gone, whether it is up and about there, sets the centipede on a bird down there, has it run out to the mouth, its head while it is after a bird
 * @param {Array<{edge: Object, isShown: () => boolean}>} [cfg.stones] - The stones they may hop up on: each one's edge (forest-ant-place.js), and whether it is there to be seen
 * @param {(x: number, y: number, run: number) => void} [cfg.onStep] - A foot of one comes down at a world point; run: 0 walking … 1 at full run
 * @param {(x: number, y: number, share: number) => void} [cfg.onKick] - One pushes off the soil at a world point, or lands on it, this hard (0 … 1)
 * @returns {Object|null} Runners inst, null if their picture is not there
 */
export function create({ k, x1, x2, gaps, groundAt, ants, food, moundX = null, den = null, stones = [], onStep, onKick }) {
  const bodies = Array.from({ length: BIRDS }, (_, i) => RunnerBird.create(k, i))
  if (bodies.includes(null)) return null
  const ground = roomyGround(x1, x2, gaps)
  const inst = { k, ...ground, ownX2: den ? Math.min(ground.x2, den.mouthX - DEN.off) : ground.x2, gaps, groundAt, ants, food, moundX, den, perches: perchesOn(stones, groundAt), onStep, onKick, crumbs: AppleCrumb.create({ k, piece: food.piece, groundAt }), hidden: false, birds: [], fruit: null, eaters: [], noticeLeft: 0, isShy: false, lowLeft: 0, feared: null, heroX: null, leftFor: 0, rolledLeft: 0, covetLeft: 0, rollWay: 1, otherWayFor: 0, isHeroUp: false, isRobbed: false, peekIn: 0, goneTo: null, rival: null, others: [], butHero: [], inWay: [], heroY: 0, heroVx: 0, airLeft: 0 }
  const tints = CFG.visual.colors.palette.forestBird.tints
  const first = Math.floor(Math.random() * NATURES.length)
  for (let i = 0; i < BIRDS; i++) inst.birds.push(newBird(inst, placeBy((i + 0.15 + Math.random() * 0.7) / BIRDS, inst), bodies[i], getRGB(k, tints[i]), natureOf(first + i), SIZES[i % SIZES.length]))
  inst.places = inst.birds.map(({ pose }) => pose)
  return inst
}

/**
 * Lives them on.
 * @param {Object|null} inst - Runners inst
 * @param {number} dt - Frame delta
 * @param {Array<{x: number, y: number}>} dangers - World points of all they are afraid of
 * @param {{x: number, y: number}|null} hero - The hero's own among them
 * @param {{x: number, y: number}|null} valera - Valera's: those after an apple do not mind it
 * @param {{x: number, y: number}|null} bug - The apple bug's: those after an apple mind it in their own way
 * @param {boolean} [isHeroUp=false] - The hero is off the ground: on a branch, or bouncing on a mushroom or an eye
 */
export function onUpdate(inst, dt, dangers, hero, valera, bug, isHeroUp = false) {
  if (!inst || inst.hidden || dt <= 0) return
  tellOthers(inst, dangers, hero, valera, bug)
  watchHero(inst, dt, hero)
  inst.isHeroUp = isHeroUp
  minding(inst, dt, hero)
  sendToPeek(inst, dt)
  inst.birds.forEach(bird => {
    const feared = inst.eaters.includes(bird) || bird.state === STATE.PEEK ? inst.others : bird.state === STATE.TRAIL ? inst.butHero : dangers
    bird.state === STATE.CHASED || beAfraid(inst, bird, dt, feared)
    LIVES[bird.state](inst, bird, dt, feared)
    move(inst, bird, dt, feared)
    chewOn(inst, bird, dt)
    settlePose(inst, bird, dt)
  })
  AppleCrumb.onUpdate(inst.crumbs, dt)
}

/**
 * Tells of each of them that makes itself heard: not of one creeping into the centipede's cave, nor of one it is after.
 * @param {Object|null} inst - Runners inst
 * @param {(x: number, y: number) => void} hear - Told of each
 * @param {(x: number) => number} groundAt - The hills' line's Y at an X
 */
export function tellLoud(inst, hear, groundAt) {
  if (!inst || inst.hidden) return
  inst.birds.forEach(bird => bird.isSneaking || bird.state === STATE.CHASED || hear(bird.x, groundAt(bird.x)))
}

/**
 * Where the head of each of them is, for whoever looks at them.
 * @param {Object|null} inst - Runners inst
 * @param {(bird: Object, x: number, y: number) => void} tell - Told which one's is where
 */
export function tellHeads(inst, tell) {
  if (!inst || inst.hidden) return
  inst.birds.forEach(bird => tell(bird, bird.pose.x + Math.cos(bird.pose.yaw) * HEAD.ahead, bird.pose.y - HEAD.up))
}

/**
 * Where they are, creeping or not, for the centipede to hiss at.
 * @param {Object|null} inst - Runners inst
 * @returns {Array<{x: number, y: number}>} World points of their feet, kept up to date
 */
export function placesOf(inst) {
  return inst && !inst.hidden ? inst.places : NOWHERE
}

/**
 * Whether one of them is on its way to the apple in the centipede's cave.
 * @param {Object|null} inst - Runners inst
 * @returns {boolean}
 */
export function isComingToDen(inst) {
  return Boolean(inst) && !inst.hidden && isInDen(inst, inst.fruit) && inst.eaters.some(bird => !isRunning(bird))
}

/**
 * The centipede has eaten up the apple in its cave they never got at: one of them goes to look.
 * @param {Object|null} inst - Runners inst
 */
export function onRobbed(inst) {
  inst && (inst.isRobbed = true)
}

/**
 * Something burst: every one flies up in fright and runs from it, wherever it is; one in the centipede's cave only runs.
 * @param {Object|null} inst - Runners inst
 * @param {number} x - World X of it
 */
export function startle(inst, x) {
  inst?.birds.forEach(bird => {
    if (bird.state === STATE.CHASED) return
    bird.state === STATE.FLEE || startFlight(bird)
    bird.goalX = clearOfGaps(Math.max(inst.x1, Math.min(inst.ownX2, bird.x + (bird.x < x ? -BURST_RUN : BURST_RUN))), inst.gaps)
    bird.think = RETHINK
    bird.leap || bird.isSneaking || bird.x > inst.x2 || springUp(inst, bird)
  })
}

/**
 * Draws them.
 * @param {Object|null} inst - Runners inst
 * @param {{x1: number, x2: number}} view - The world X span that shows
 */
export function onDraw(inst, view) {
  if (!inst || inst.hidden) return
  AppleCrumb.onDraw(inst.crumbs)
  inst.birds.forEach(bird => {
    const { pose, body } = bird
    if (pose.x < view.x1 - VIEW_PAD || pose.x > view.x2 + VIEW_PAD) return
    if (bird.mouthful > 0) {
      const { x, y } = RunnerBird.beakAt(body, pose)
      AppleCrumb.drawPiece(inst.crumbs, x, y, Math.sqrt(bird.mouthful), bird.chewed, 1)
    }
    BirdBody.clear(body)
    RunnerBird.lay(body, pose)
    BirdBody.onDraw(body)
  })
}
const LIVES = {
  [STATE.STAND]: stand,
  [STATE.WALK]: walk,
  [STATE.DASH]: dash,
  [STATE.SEEK]: seek,
  [STATE.PECK]: peck,
  [STATE.GULP]: gulp,
  [STATE.SUN]: sun,
  [STATE.FLEE]: flee,
  [STATE.FETCH]: fetch,
  [STATE.TRAIL]: trail,
  [STATE.BITE]: biteApple,
  [STATE.CHASED]: runForLife,
  [STATE.PEEK]: peek,
  [STATE.CLIMB]: climb,
  [STATE.PERCH]: perch
}
const RUNS = [STATE.FLEE, STATE.CHASED]
const FEEDS = [STATE.FETCH, STATE.BITE]
function natureOf(i) {
  return Object.fromEntries(Object.entries(NATURES[i % NATURES.length]).map(([key, value]) => [key, value * (1 + (Math.random() * 2 - 1) * OWN)]))
}
function newBird(inst, x, body, tint, nature, size) {
  const way = Math.random() < 0.5 ? -1 : 1
  const yaw = way > 0 ? 0 : Math.PI
  return {
    body, nature, keep: TRAIL.spread * nature.off, whimLeft: 0, tapLeft: 0, isLookingOff: false, heedLeft: laterOf(HEED), state: STATE.STAND, x, vx: 0, pace: 0, haste: HASTE.stop, goalX: x, way, left: laterOf(STAND), hungry: laterOf(HUNGRY), prey: null, watched: null, preyX: 0, mealLeft: 0, hasEaten: false, restFor: 0, think: 0, mouthful: 0, chewed: 0, swallow: 0, wantGape: 0, isAlert: false, staredFor: 0, isSidling: false, isTrailing: false, passTo: 0, isBacking: false, lowAt: 0, lowWas: Infinity, isSneaking: false, nod: 0,
    turnT: 1, turnSec: TURN.calm, yawFrom: yaw, leap: null, stone: null, climbTo: null, give: Leap.createGive(), ground: inst.groundAt(x), feet: [inst.groundAt(x), inst.groundAt(x)], aim: { ...POSE.stand }, lookLeft: 0, blinkLeft: laterOf(BLINK), age: Math.random() * TAU,
    pose: { x, y: inst.groundAt(x), size, yaw, feet: [0, 0], tilts: [0, 0], pitch: POSE.stand.pitch, lift: 0, headYaw: 0, nod: 0, gaze: { x: 0, y: 0 }, shut: 0, puff: 0, tint, pale: 0, phase: Math.random(), going: 0, rush: 0, leap: 0, legs: [{ x: 0, up: 0, turn: 0 }, { x: 0, up: 0, turn: 0 }], gape: 0 },
    wantYaw: 0, wantNod: 0, down: 0
  }
}
function laterOf({ least, range }) {
  return least + Math.random() * range
}
function placeBy(share, { x1, ownX2, gaps }) {
  return clearOfGaps(x1 + (ownX2 - x1) * share, gaps)
}
//
// The ground without a strip at its end cut off by a hole and too short for a run-up.
//
function roomyGround(x1, x2, gaps) {
  gaps.forEach(gap => {
    if (gap.x1 - REST < x1) x1 = Math.max(x1, gap.x2 + REST)
    if (gap.x2 + REST > x2) x2 = Math.min(x2, gap.x1 - REST)
  })
  return { x1, x2 }
}
//
// No stopping in a hole's mouth, nor so near to it that there is no room for a run-up.
//
function clearOfGaps(x, gaps) {
  const gap = gapBy(x, gaps)
  if (!gap) return x
  return x < (gap.x1 + gap.x2) / 2 ? gap.x1 - REST : gap.x2 + REST
}
function gapBy(x, gaps) {
  return gaps.find(({ x1, x2 }) => x > x1 - REST && x < x2 + REST)
}
//
// All that those at the apple fear: the hero and the apple bug they mind in their own way; and those about the hero with it: all but him.
//
function tellOthers(inst, dangers, hero, valera, bug) {
  const { others, butHero } = inst
  others.length = 0
  butHero.length = 0
  inst.rival = dangers.includes(bug) ? bug : null
  dangers.forEach(danger => {
    danger === hero || butHero.push(danger)
    danger === hero || danger === valera || danger === bug || others.push(danger)
  })
}
//
// The hero while those after an apple fear him: down on the ground, or gone up from it only just now; and how long he has not run after it.
//
function watchHero(inst, dt, hero) {
  seeHero(inst, dt, hero)
  const isLow = Boolean(hero) && inst.groundAt(hero.x) - hero.y < SHY.high
  inst.lowLeft = isLow ? SHY.hold : inst.lowLeft - dt
  inst.feared = hero && inst.lowLeft > 0 ? hero : null
  const isAfterIt = Boolean(hero && inst.fruit) && inst.heroX !== null && (hero.x - inst.heroX) * (inst.fruit.x - hero.x) > 0
  inst.leftFor = isAfterIt ? 0 : inst.leftFor + dt
  inst.heroX = hero?.x ?? null
}
//
// Where he is in their way, and whether he is in the air: then none of them runs at him.
//
function seeHero(inst, dt, hero) {
  const { inWay } = inst
  const isMoving = Boolean(hero) && inWay.length > 0 && Math.abs(hero.y - inst.heroY) > HERO.fast * dt
  inst.airLeft = isMoving ? HERO.lands : inst.airLeft - dt
  inst.heroVx = hero && inst.heroX !== null ? Math.max(-HERO.most, Math.min(HERO.most, (hero.x - inst.heroX) / dt)) : 0
  inst.heroY = hero?.y ?? 0
  inWay.length = 0
  hero && inWay.push(hero)
}
//
// The apple on the ground, and who is to have it: both birds, down in the cave the nearer one, till it is gone. One that may not go for it now lives on as ever.
//
function minding(inst, dt, hero) {
  const { eaters, den } = inst
  inst.goneTo = den?.goneTo() ?? null
  isLeftAlone(inst, DEN.back) || leaveDen(inst)
  const fruit = chooseFruit(inst)
  fruit === inst.fruit || changeFruit(inst, fruit)
  if (!fruit) return
  const isIn = isInDen(inst, fruit)
  const wasShy = inst.isShy
  inst.isShy = Boolean(inst.feared) && (isIn ? isHeroByDen(inst) : Math.abs(hero.x - fruit.x) < shyOf(inst) || isSentByHero(inst, fruit))
  const isRolledOn = isTrailed(inst, dt, fruit)
  if (wasShy && !inst.isShy && !isIn) inst.covetLeft = TRAIL.covet
  inst.feared && inst.birds.forEach(bird => (isRolledOn || (!eaters.includes(bird) && isWaitingFor(inst, bird, fruit))) && callAfterHero(bird, dt))
  if (inst.isShy && !isIn) {
    inst.noticeLeft = isAcross(inst, hero, fruit) ? FOOD.across : Math.max(inst.noticeLeft, FOOD.notice.least)
    return dismiss(inst, 0)
  }
  inst.noticeLeft = !eaters.length && isIn && FruitBody.isRolling(fruit) ? DEN.wait : inst.noticeLeft - dt
  if (inst.isShy || inst.rolledLeft > 0) return dismiss(inst, 0)
  if (eaters.length && eaters.every(isRunning)) {
    if (!isIn || !isLeftAlone(inst, DEN.free)) return
    dismiss(inst, 0)
  }
  if (!isToBeHad(inst, fruit)) return dismiss(inst, 0)
  const isRaced = !isIn && isRivalWithin(inst, fruit.x, RIVAL.from)
  if (isRaced && isDrivenOff(inst, fruit)) return giveUp(inst)
  callEaters(inst, fruit, (isIn && inst.goneTo === null) || isRaced ? 1 : BIRDS)
  eaters.forEach(bird => sendTo(inst, bird, isIn))
  FruitBody.isRolling(fruit) && eaters.forEach(bird => stopWithFeet(bird, fruit))
}
//
// The apple they are after: the one on the ground outside, as it is the easier one to have; the one in the centipede's cave if there is none, if they cannot
// have that, or if they are at it already.
//
function chooseFruit(inst) {
  const { food, den, eaters, birds } = inst
  const out = food.find()
  const inside = den && food.findInDen()
  if (!inside || out === inside) return out
  if (!out || isInDen(inst, out)) return inside
  if (isInDen(inst, inst.fruit) && eaters.length) return inside
  const mayGoIn = den.isClear() && !birds.every(bird => isBarred(inst, bird, inside))
  return mayGoIn && isKeptFromThem(inst, out) ? inside : out
}
//
// Somebody is by it, or there is no standing by it.
//
function isKeptFromThem(inst, fruit) {
  const { feared, others } = inst
  if (feared && Math.abs(feared.x - fruit.x) < SHY.to) return true
  if (isRivalWithin(inst, fruit.x, RIVAL.from) || nearestOf(inst, fruit.x, inst.groundAt(fruit.x), others) <= GUARDED) return true
  return (spotBy(inst, fruit, 1) ?? spotBy(inst, fruit, -1)) === null
}
//
// Whether the centipede has gone from its cave, farther than `far` px left of the mouth.
//
function isLeftAlone({ goneTo, den }, far) {
  return goneTo !== null && goneTo < den.mouthX - far
}
//
// It is on its way back: whoever is down in its cave yet runs out before it is there.
//
function leaveDen(inst) {
  if (inst.goneTo === null) return
  inst.birds.forEach(bird => {
    if (bird.leap || isRunning(bird) || bird.x < inst.den.mouthX - DEN.edge) return
    startFlight(bird)
    bird.goalX = calmPlace(inst, bird, inst.others)
    bird.think = RETHINK * 2
  })
}
//
// The centipede, gone from its cave, is between that and the bird, or too near to it.
//
function isCutOff({ goneTo }, bird) {
  return goneTo !== null && bird.x < goneTo + FEAR
}
//
// The apple they could not get at is eaten up: the nearer one goes to have a look.
//
function sendToPeek(inst, dt) {
  const { fruit, den, feared, birds, isRobbed } = inst
  if (!isRobbed) return
  if (fruit && !isInDen(inst, fruit)) inst.isRobbed = false
  const isOpen = !fruit && den.isClear() && den.isQuiet() && !(feared && feared.x > den.mouthX - PEEK.shy)
  inst.peekIn = isOpen ? inst.peekIn - dt : PEEK.wait
  if (inst.peekIn > 0) return
  const bird = nearestBird(birds.filter(({ leap }) => !leap), [], den.mouthX)
  if (!bird) return
  inst.isRobbed = false
  bird.state = STATE.PEEK
  bird.left = PEEK.look + PEEK.react
  bird.prey = null
  bird.isSneaking = true
  bird.isYielding = false
}
//
// Up to the mouth at a run, a look down into it, and off as the centipede comes.
//
function peek(inst, bird, dt) {
  const { den, feared } = inst
  bird.goalX = den.mouthX + PEEK.at
  const off = Math.abs(bird.goalX - bird.x)
  const isByHero = feared !== null && Math.abs(feared.x - bird.x) < TRAIL.pass
  bird.pace = off < FOOD.near ? 0 : Math.max(FOOD.least, (isByHero ? PACE.flee : FOOD.pace) * Math.min(1, off / FOOD.slow))
  bird.haste = bird.pace > PACE.walk ? HASTE.dash : HASTE.stop
  setAim(bird, bird.pace > FULL_RUN / 2 ? POSE.run : bird.pace > 0 ? POSE.walk : POSE.peek)
  if (bird.pace > 0) return
  turnTo(bird, 1)
  const wasLooking = bird.left > PEEK.react
  bird.left -= dt
  if (wasLooking && bird.left <= PEEK.react) den.shoo()
  if (bird.left > 0) return
  startFlight(bird)
  bird.goalX = calmPlace(inst, bird, inst.others)
  bird.think = RETHINK * 2
}
function shyOf({ isShy }) {
  return isShy ? SHY.to : SHY.from
}
//
// The hero by the cave's mouth or down in it, with none of them there yet.
//
function isHeroByDen(inst) {
  const { feared, den, isHeroUp, eaters } = inst
  return !isHeroUp && !eaters.some(bird => isAtDen(inst, bird)) && feared.x > den.mouthX - shyOf(inst)
}
//
// Whether they are to come after the hero: he rolls the apple on, or has only just done so and is by it still.
//
function isTrailed(inst, dt, fruit) {
  const { feared } = inst
  const isRolled = feared !== null && FruitBody.isRolling(fruit) && (isSentByHero(inst, fruit) || Math.abs(feared.x - fruit.x) < TRAIL.feet)
  const isOn = isRolled || (inst.isShy && inst.rolledLeft > 0)
  const isAnew = inst.covetLeft <= 0
  inst.rolledLeft = isOn ? TRAIL.hold : feared ? Math.max(0, inst.rolledLeft - dt) : 0
  inst.covetLeft = isOn ? TRAIL.covet : inst.covetLeft - dt
  isOn && noteWay(inst, dt, fruit.x - feared.x, isAnew)
  return inst.rolledLeft > 0
}
//
// A kick back is no new way yet: they would run to and fro past him.
//
function noteWay(inst, dt, off, isAnew) {
  const way = Math.sign(off)
  inst.otherWayFor = Math.abs(off) > TRAIL.turn && way !== inst.rollWay ? inst.otherWayFor + dt : 0
  if (inst.otherWayFor > (isAnew ? 0 : TRAIL.sure)) inst.rollWay = way
}
function callAfterHero(bird, dt) {
  if (bird.leap || isRunning(bird) || bird.state === STATE.TRAIL) return
  bird.heedLeft -= dt
  if (bird.heedLeft > 0) return
  bird.heedLeft = laterOf(HEED) * bird.nature.still
  bird.whimLeft = 0
  bird.state = STATE.TRAIL
  bird.prey = null
  bird.isSneaking = false
  bird.isTrailing = true
  bird.passTo = 0
}
//
// It keeps near the hero, as far off as it dares, for the apple's sake: behind him as he rolls it; once he has left it, past him
// to where the apple is.
//
function trail(inst, bird, dt) {
  const { feared, fruit, x1 } = inst
  if (!feared || !fruit || !(inst.rolledLeft > 0 || isWaitingFor(inst, bird, fruit))) {
    bird.passTo = 0
    return stopFor(bird, STATE.STAND, laterOf(STAND) * bird.nature.still)
  }
  const side = Math.sign(bird.x - feared.x) || -inst.rollWay
  const far = Math.abs(bird.x - feared.x)
  const better = inst.rolledLeft > 0 ? -inst.rollWay : Math.sign(fruit.x - feared.x) || side
  choosePass(inst, bird, side, far, better)
  const to = bird.passTo || side
  haveWhims(inst, bird, dt)
  bird.goalX = clearOfGaps(Math.max(x1, Math.min(trailEnd(inst), feared.x + to * (TRAIL.gap + bird.keep))), inst.gaps)
  const off = Math.abs(bird.goalX - bird.x)
  bird.isTrailing = off > (bird.isTrailing ? TRAIL.still : TRAIL.off)
  const isHasty = bird.passTo !== 0 || far < TRAIL.close
  bird.pace = !bird.isTrailing ? 0 : isHasty ? PACE.flee : Math.max(TRAIL.least, Math.min(FOOD.pace, off * TRAIL.ease) * bird.nature.pace)
  bird.haste = !bird.isTrailing ? HASTE.stop : isHasty ? HASTE.flee : HASTE.dash
  if (bird.isTrailing) return setAim(bird, bird.pace > FULL_RUN / 2 ? POSE.run : POSE.walk)
  setAim(bird, tapPose(bird, dt) ?? (bird.isLookingOff ? POSE.stand : POSE.alert))
  turnTo(bird, bird.isLookingOff ? side : -side)
}
//
// What comes into its head next while it is about the hero.
//
function haveWhims(inst, bird, dt) {
  bird.whimLeft -= dt
  if (bird.whimLeft > 0) return
  bird.whimLeft = laterOf(WHIM) * bird.nature.still
  const whim = Math.random()
  bird.isLookingOff = whim >= WHIM.tap
  if (whim < WHIM.place) bird.keep = placeOfOwn(inst, bird)
  else if (whim < WHIM.tap) bird.tapLeft = Math.floor(laterOf(TAPS)) * PECK.lasts
}
//
// How much farther off the hero than the nearest it may come: about where its nature has it, clear of the other one's place.
//
function placeOfOwn({ birds }, bird) {
  const { spread, stray, apart } = TRAIL
  const wanted = spread * Math.max(0, Math.min(1, bird.nature.off + (Math.random() * 2 - 1) * stray))
  const other = birds.find(one => one !== bird && one.state === STATE.TRAIL && Math.abs(one.keep - wanted) < apart)
  if (!other) return wanted
  const farther = other.keep + apart
  return wanted < other.keep && other.keep > apart ? other.keep - apart : farther > spread ? other.keep - apart : farther
}
//
// Pecking at the ground: the head back, down; null when it does not.
//
function tapPose(bird, dt) {
  if (bird.tapLeft <= 0) return null
  bird.tapLeft -= dt
  const gone = 1 - (bird.tapLeft % PECK.lasts) / PECK.lasts
  return gone < PECK.back ? POSE.back : POSE.peck
}
//
// Whether it is to run past the hero, and to which side: it is before him as he rolls the apple, he has gone from the apple or come near the bird, on its wrong side, or driven it into a corner.
//
function choosePass(inst, bird, side, far, better) {
  if (bird.passTo) {
    if (side === bird.passTo && far > TRAIL.pass) bird.passTo = 0
    return
  }
  const wanted = side !== better && (inst.rolledLeft > 0 || !inst.isShy || far < TRAIL.pass) ? better : far < TRAIL.close ? -side : 0
  if (wanted && isRoomBy(inst, wanted) && (wanted === better || !isRoomBy(inst, side))) bird.passTo = wanted
}
function isRoomBy(inst, side) {
  const { feared, x1 } = inst
  return (side > 0 ? trailEnd(inst) - feared.x : feared.x - x1) > TRAIL.pass
}
function trailEnd({ den, x2 }) {
  return den ? Math.min(x2, den.mouthX - DEN.before) : x2
}
//
// The hero has left the apple he rolled there, but stands between it and the bird.
//
function isWaitingFor(inst, bird, fruit) {
  return inst.covetLeft > 0 && isBarred(inst, bird, fruit)
}
//
// The apple bug coming for the apple (see RIVAL).
//
function isRivalWithin({ rival }, x, far) {
  return rival !== null && Math.abs(rival.x - x) < far
}
function isDrivenOff(inst, fruit) {
  const { eaters } = inst
  if (eaters.some(bird => isRivalWithin(inst, bird.x, RIVAL.near))) return true
  return isRivalWithin(inst, fruit.x, RIVAL.by) && !eaters.some(bird => bird.state === STATE.BITE && !bird.hasEaten)
}
function giveUp(inst) {
  inst.noticeLeft = RIVAL.scare
  dismiss(inst, 0)
}
//
// The apple rolls up to a bird's feet, and back off them.
//
//
function stopWithFeet(bird, fruit) {
  const pace = FruitBody.pace(fruit)
  const off = (bird.x - fruit.x) * Math.sign(pace)
  if (bird.leap || isRunning(bird) || off <= 0) return
  if (off < FOOD.feet + Math.max(0, FruitBody.reach(fruit, pace > 0 ? 0 : Math.PI))) FruitBody.push(fruit, -pace * FOOD.kept)
}
//
// The apple is another one, or gone; carried off by somebody, they run.
//
function changeFruit(inst, fruit) {
  const { eaters, fruit: was } = inst
  inst.fruit = fruit
  inst.rolledLeft = 0
  inst.covetLeft = 0
  inst.noticeLeft = laterOf(FOOD.notice) + (isInDen(inst, fruit) ? DEN.wait : 0)
  const left = eaters.slice()
  dismiss(inst, 0)
  was?.carried && left.forEach(bird => runFar(inst, bird, was.x))
}
//
// All but the first `most` of them are not after the apple any more.
//
function dismiss({ eaters }, most) {
  while (eaters.length > most) letBe(eaters.pop())
}
//
// Every bird that may come, the nearest first.
//
function callEaters(inst, fruit, most) {
  const { eaters, birds } = inst
  const isOut = bird => isBarred(inst, bird, fruit) || (isInDen(inst, fruit) && isCutOff(inst, bird))
  dismiss(inst, eaters.some(isOut) ? 0 : most)
  while (eaters.length < most) {
    const bird = nearestBird(birds.filter(one => !isOut(one)), eaters, fruit.x)
    if (!bird) return
    eaters.push(bird)
  }
}
function sendTo(inst, bird, isIn) {
  if (bird.leap || isRunning(bird)) return
  bird.isSneaking = isIn
  bird.prey = null
  if (bird.state !== STATE.BITE) bird.state = STATE.FETCH
}
function isRunning({ state }) {
  return RUNS.includes(state)
}
//
// Whether the apple may be gone for: it has lain there a while, no other animal is by it; in the cave, the centipede is
// neither about outside nor after the apple itself, or is far away.
//
function isToBeHad(inst, fruit) {
  const [eater] = inst.eaters
  if (inst.noticeLeft > 0) return false
  if (isInDen(inst, fruit)) return isLeftAlone(inst, eater ? DEN.back : DEN.free) || isDownIn(inst, eater) || inst.den.isClear()
  return nearestOf(inst, fruit.x, inst.groundAt(fruit.x), inst.others) > GUARDED && (spotBy(inst, fruit, 1) ?? spotBy(inst, fruit, -1)) !== null
}
//
// The apple rolls on from the hero's feet, he after it.
//
function isSentByHero({ leftFor }, fruit) {
  return leftFor < SHY.leaves && Boolean(fruit.isRolledFar) && FruitBody.rolls(fruit) && FruitBody.isRolling(fruit)
}
//
// The hero is on the ground near a bird, or between it and the apple; one that is by the cave already goes on into it.
//
function isBarred(inst, bird, fruit) {
  const { feared, isHeroUp } = inst
  if (feared === null || (isInDen(inst, fruit) && (isHeroUp || isAtDen(inst, bird)))) return false
  return Math.abs(feared.x - bird.x) < SHY.bird || (feared.x - bird.x) * (feared.x - fruit.x) < 0
}
function isAcross({ moundX }, hero, fruit) {
  return moundX !== null && (hero.x - moundX) * (fruit.x - moundX) < 0
}
function isInDen({ den }, fruit) {
  return Boolean(den && fruit) && fruit.x > den.mouthX
}
function isAtDen({ den }, bird) {
  return bird.isSneaking && bird.x > den.mouthX - DEN.edge
}
function isDownIn({ den }, bird) {
  return Boolean(bird?.isSneaking) && bird.x > den.mouthX
}
function nearestBird(birds, taken, x) {
  return birds.reduce((best, bird) => (isRunning(bird) || taken.includes(bird) || (best && Math.abs(best.x - x) <= Math.abs(bird.x - x)) ? best : bird), null)
}
//
// It is not after the apple any more.
//
function letBe(bird) {
  bird.isSneaking = false
  FEEDS.includes(bird.state) && stopFor(bird, STATE.STAND, laterOf(STAND) * bird.nature.still)
}
//
// The apple is carried off by somebody: far away from there.
//
function runFar(inst, bird, x) {
  startFlight(bird)
  const way = bird.x < x ? -1 : 1
  const room = way < 0 ? bird.x - inst.x1 : inst.ownX2 - bird.x
  bird.goalX = clearOfGaps(room > ENOUGH / 2 ? bird.x + way * Math.min(room, ENOUGH) : way < 0 ? inst.ownX2 : inst.x1, inst.gaps)
  bird.think = RETHINK * 2
}
//
// Where one stands by the apple on a side of it (1: right of it); null where there is a hole or the ground ends.
//
function spotBy(inst, fruit, side) {
  const x = fruit.x + side * standOff(inst, fruit, side)
  const isGround = (x < inst.x2 || isInDen(inst, fruit)) && x > inst.x1 && !inst.gaps.some(gap => x > gap.x1 && x < gap.x2)
  return isGround ? x : null
}
//
// How far from the apple's middle its feet are for the beak to reach it: the nearer, the steeper the ground.
//
function standOff({ groundAt }, fruit, side) {
  const highAt = off => groundAt(fruit.x + side * off) - PECKS.high
  let far = REACH + fruit.r
  let near = PECKS.near
  const long = PECKS.arm - PECKS.deep + FruitBody.reach(fruit, Math.atan2(highAt(far) - fruit.y, side * (far + PECKS.back)))
  for (let i = 0; i < PECKS.tries; i++) {
    const off = (near + far) / 2
    Math.hypot(off + PECKS.back, highAt(off) - fruit.y) > long ? far = off : near = off
  }
  return (near + far) / 2
}
//
// The way from the apple's middle to what the bird turns about over it (rad).
//
function wayUpFrom(fruit, { pose, way }) {
  return Math.atan2(pose.y - PECKS.high - fruit.y, pose.x - way * PECKS.back - fruit.x)
}
//
// Its beak down in the apple.
//
function strikePose(bird, fruit) {
  const up = wayUpFrom(fruit, bird)
  const { nod, down } = POSE.peck
  return { pitch: Math.max(PECKS.least, Math.min(PECKS.most, Math.atan2(-Math.sin(up), Math.abs(Math.cos(up))) - PECKS.off)), nod, down }
}
//
// The side of the apple it has: the one away from the apple bug coming for it; else the left one of two its left; alone, its own, or the other if it cannot stand there.
//
function sideOf(inst, bird) {
  const { eaters, fruit, rival } = inst
  const away = isRivalWithin(inst, fruit.x, RIVAL.from) ? Math.sign(fruit.x - rival.x) : 0
  if (away && spotBy(inst, fruit, away) !== null) return away
  const mate = eaters.find(other => other !== bird && !isRunning(other))
  if (mate) return (bird.x - mate.x || eaters.indexOf(bird) - eaters.indexOf(mate)) < 0 ? -1 : 1
  const own = Math.sign(bird.x - fruit.x) || 1
  return spotBy(inst, fruit, own) === null ? -own : own
}
//
// To the apple: at a run, slowing down as it comes near; down in the cave it creeps.
//
function fetch(inst, bird) {
  const { fruit, den } = inst
  if (bird.isSneaking && !isDownIn(inst, bird) && !den.isQuiet()) return waitBefore(inst, bird)
  if (isMet(inst, bird)) return
  const side = sideOf(inst, bird)
  const at = spotBy(inst, fruit, side)
  if (at === null) {
    bird.pace = 0
    bird.haste = HASTE.stop
    setAim(bird, POSE.alert)
    return
  }
  const off = Math.abs(at - bird.x)
  const isNearer = (at - bird.x) * side > 0
  const isTooNear = isNearer && off < FOOD.tooNear
  bird.isYielding = isNearer && off < FOOD.back
  bird.goalX = at
  const [pace, slow] = bird.isSneaking ? [PACE.flee, DEN.slow] : [FOOD.pace, FOOD.slow]
  bird.pace = Math.max(FOOD.least, pace * Math.min(1, off / slow))
  bird.haste = bird.pace > PACE.walk ? HASTE.dash : HASTE.stop
  setAim(bird, bird.pace > FULL_RUN / 2 ? POSE.run : POSE.walk)
  if (off > FOOD.near && !isTooNear) return
  bird.pace = 0
  bird.haste = HASTE.stop
  turnTo(bird, Math.sign(fruit.x - bird.x) || bird.way)
  if ((FruitBody.isRolling(fruit) && !isTooNear) || bird.turnT < 1) return
  bird.hasEaten = false
  stopFor(bird, STATE.BITE, PECK.lasts)
}
//
// The centipede has not lain down yet: it runs up to the cave and waits a little way off, looking there.
//
function waitBefore({ den }, bird) {
  bird.goalX = den.mouthX - DEN.before
  bird.isYielding = false
  const off = Math.abs(bird.goalX - bird.x)
  bird.pace = off < FOOD.near ? 0 : Math.max(FOOD.least, FOOD.pace * Math.min(1, off / FOOD.slow))
  bird.haste = bird.pace > PACE.walk ? HASTE.dash : HASTE.stop
  setAim(bird, bird.pace > FULL_RUN / 2 ? POSE.run : bird.pace > 0 ? POSE.walk : POSE.alert)
  bird.pace > 0 || turnTo(bird, 1)
}
//
// A peck at the apple: the head back, down into it — a piece is off in the beak, and it rolls over —, up; chewing, swallowing, a look round, on to where it lies now.
//
function biteApple(inst, bird, dt) {
  const { fruit } = inst
  if (isMet(inst, bird)) return
  bird.pace = 0
  bird.haste = HASTE.stop
  bird.left -= dt
  const gone = 1 - bird.left / PECK.lasts
  setAim(bird, gone > 1 ? restingPose(bird) : gone < PECK.back ? POSE.back : gone < PECK.at + (1 - PECK.at) / 2 ? strikePose(bird, fruit) : POSE.seek)
  bird.wantGape = bird.hasEaten || gone < PECK.back ? 0 : GAPE
  if (!bird.hasEaten && gone > PECK.at) {
    bird.hasEaten = true
    if (takePiece(inst, bird, fruit) || snatchesOne(inst, bird, fruit)) return
  }
  if (isEating(bird)) bird.left = 0
  if (bird.left > -bird.restFor) return
  bird.state = STATE.FETCH
}
//
// With the apple bug coming one bite is all it gets: it runs with that in its beak.
//
function snatchesOne(inst, bird, fruit) {
  if (bird.isSneaking || !isRivalWithin(inst, fruit.x, RIVAL.from)) return false
  giveUp(inst)
  runFar(inst, bird, inst.rival.x)
  return true
}
function isEating({ mouthful, swallow }) {
  return mouthful > 0 || swallow > 0
}
function restingPose(bird) {
  return bird.mouthful > 0 ? POSE.chew : bird.swallow > 0 ? POSE.gulp : POSE.stand
}
//
// The piece in its beak gets smaller with every bite, crumbs falling, till it goes down.
//
function chewOn(inst, bird, dt) {
  bird.swallow = Math.max(0, bird.swallow - dt)
  if (bird.mouthful <= 0) {
    if (bird.state !== STATE.BITE && bird.state !== STATE.PECK) bird.wantGape = 0
    return
  }
  const was = bird.chewed
  bird.chewed += dt * CHEW.hz
  bird.wantGape = CHEW.held + (CHEW.gape - CHEW.held) * (1 - Math.cos(bird.chewed * TAU)) / 2
  if (Math.floor(was) === Math.floor(bird.chewed)) return
  bird.mouthful -= 1 / CHEW.bites
  dropCrumbs(inst, bird)
  if (bird.mouthful > 1 / CHEW.bites / 2) return
  bird.mouthful = 0
  bird.wantGape = 0
  bird.swallow = CHEW.gulp
}
function dropCrumbs(inst, bird) {
  const { x, y } = RunnerBird.beakAt(bird.body, bird.pose)
  AppleCrumb.spill(inst.crumbs, x, y, bird.vx, CHEW.crumbs)
}
//
// Whether that was the end: of the apple, or of its peace.
//
function takePiece(inst, bird, fruit) {
  const { food } = inst
  fruit.pecksLeft ??= FOOD.pecks
  FruitBody.bite(fruit, wayUpFrom(fruit, bird), fruit.pecksLeft, Math.random)
  fruit.pecksLeft--
  bird.restFor = laterOf(FOOD.rest)
  bird.mouthful = 1
  bird.chewed = 0
  dropCrumbs(inst, bird)
  food.onPeck(fruit.x)
  if (fruit.pecksLeft <= 0) {
    food.finish(fruit)
    stopFor(bird, STATE.GULP, PECK.gulp)
    if (!bird.isSneaking) return true
  } else FruitBody.push(fruit, wayFor(inst, bird, fruit) * laterOf(FOOD.jerk))
  return bird.isSneaking && isFoundOut(inst, bird)
}
//
// It is down in the cave with the centipede up already, about somebody else: that one is after it at once.
//
function isMet(inst, bird) {
  return isDownIn(inst, bird) && inst.den.isAstir() && isFoundOut(inst, bird)
}
//
// The centipede is after it from now on, if it can be: the bird runs.
//
function isFoundOut({ den }, bird) {
  if (!den.wake(bird.pose)) return false
  bird.isSneaking = false
  bird.state = STATE.CHASED
  return true
}
//
// Which way its peck sends the apple: away from it, but not on to where nobody can stand by it.
//
function wayFor(inst, { way }, fruit) {
  const isOpen = isInDen(inst, fruit) || spotBy(inst, fruit, way) !== null
  return isOpen ? way : -way
}
//
// Out of the cave and on to the left end, the centipede at its heels, till that gives up.
//
function runForLife(inst, bird) {
  const head = inst.den.chaser()
  if (!head) {
    startFlight(bird)
    bird.goalX = calmPlace(inst, bird, inst.others)
    bird.think = RETHINK * 2
    return
  }
  setAim(bird, POSE.run)
  bird.goalX = inst.x1 + CHASED_ROOM
  const share = Math.max(0, Math.min(1, (GAP.far - Math.abs(head.x - bird.x)) / (GAP.far - GAP.near)))
  bird.pace = isThere(bird) ? 0 : CHASED_PACE + (PACE.flee - CHASED_PACE) * share
  bird.haste = HASTE.flee
}
//
// Something is too near: off to where it is calm. On the run it thinks again now and then.
//
function beAfraid(inst, bird, dt, dangers) {
  const near = nearestOf(inst, bird.x, bird.ground, dangers)
  bird.isAlert = near < WATCH
  bird.staredFor = bird.isAlert ? bird.staredFor + dt : 0
  bird.think -= dt
  if (bird.state === STATE.FLEE ? bird.think > 0 || quietAt(inst, bird.goalX, dangers) >= CALM : near > FEAR) return
  bird.state === STATE.FLEE || startFlight(bird)
  bird.goalX = calmPlace(inst, bird, dangers)
  bird.think = RETHINK
}
function startFlight(bird) {
  bird.isSidling = false
  bird.state = STATE.FLEE
  bird.prey = null
  bird.isSneaking = false
}
//
// Off the ground at once, the way it is to run.
//
function springUp(inst, bird) {
  const { x1, x2 } = inst
  const { x } = bird
  const away = Math.sign(bird.goalX - x) || bird.way
  const room = away > 0 ? x2 - x : x - x1
  const way = room < FRIGHT.least ? -away : away
  turnTo(bird, way)
  const to = way > 0 ? Math.min(x2, x + FRIGHT.far) : Math.max(x1, x - FRIGHT.far)
  startLeap(bird, LEAP.start, () => throwTo(bird, to, inst.groundAt(to), FRIGHT.high))
}
function isOnLevel(danger, y) {
  return Math.abs(danger.y - y) < FEAR_HIGH
}
function nearestOf(inst, x, y, dangers) {
  return dangers.reduce((least, danger) => (isOnLevel(danger, y) ? Math.min(least, Math.abs(danger.x - x)) : least), Infinity)
}
function quietAt(inst, x, dangers) {
  return nearestOf(inst, x, inst.groundAt(x), dangers)
}
//
// The best place of all the ground: far from every animal, not far to run, not past one if it can be helped.
//
function calmPlace(inst, bird, dangers) {
  let best = bird.goalX
  let most = -Infinity
  for (let at = inst.x1; at <= inst.ownX2; at += PLACE_STEP) {
    const x = clearOfGaps(at, inst.gaps)
    const worth = Math.min(ENOUGH, quietAt(inst, x, dangers)) - Math.abs(x - bird.x) * WAY - (hasToPass(bird, x, dangers) ? PASS : 0) - (isGoalOfOther(inst, bird, x) ? TOGETHER.by : 0)
    if (worth <= most) continue
    most = worth
    best = x
  }
  return best
}
function hasToPass(bird, x, dangers) {
  return dangers.some(danger => isOnLevel(danger, bird.ground) && (danger.x - bird.x) * (danger.x - x) < 0)
}
function isGoalOfOther({ birds }, bird, x) {
  return birds.some(other => other !== bird && Math.abs(other.goalX - x) < TOGETHER.near)
}
function stopFor(bird, state, left) {
  bird.isSidling = false
  bird.state = state
  bird.left = left
  bird.pace = 0
  bird.haste = HASTE.stop
}
//
// Standing with its head up, looking round; then on: after an ant, a walk, a sun bath.
//
function stand(inst, bird, dt, dangers) {
  bird.pace = 0
  bird.haste = HASTE.stop
  setAim(bird, bird.isAlert ? POSE.alert : POSE.stand)
  bird.left -= dt
  bird.hungry -= dt
  const isAstray = bird.x > inst.ownX2 + THERE
  if (bird.isAlert) return bird.staredFor > bird.nature.stare * (isCrowded(inst, bird) ? CROWDED : 1) && sidle(inst, bird, dangers)
  if (bird.left > 0 && !isAstray) return
  if (seesPrey(inst, bird)) return
  if (!isAstray && Math.random() < bird.nature.sun) {
    stopFor(bird, STATE.SUN, laterOf(SUN))
    return
  }
  if (!isAstray && !bird.stone && Math.random() < STONE.share && goToStone(inst, bird)) return
  startWalk(inst, bird)
}
function isCrowded({ birds }, bird) {
  return birds.some(other => other !== bird && Math.abs(other.x - bird.x) < CROWD)
}
//
// Tired of staring at who stands there: off at a walk to a calmer place.
//
function sidle(inst, bird, dangers) {
  bird.staredFor = 0
  bird.goalX = calmPlace(inst, bird, dangers)
  bird.state = STATE.WALK
  bird.isSidling = true
}
function startWalk(inst, bird) {
  const way = Math.random() < 0.65 ? bird.way : -bird.way
  const far = laterOf(WALK) * bird.nature.roam
  const ways = [bird.x + way * far, bird.x - way * far]
  bird.goalX = clearOfGaps(ways.find(x => isFreeAt(inst, bird, x)) ?? placeAway(inst, bird, far), inst.gaps)
  bird.state = STATE.WALK
}
function isFreeAt({ birds, x1, ownX2 }, bird, x) {
  return x > x1 && x < ownX2 && !birds.some(other => other !== bird && (Math.abs(other.x - x) < ROOM || Math.abs(other.goalX - x) < ROOM))
}
//
// Clear of the other one, on the side of it with more ground.
//
function placeAway({ birds, x1, ownX2 }, bird, far) {
  const other = birds.find(one => one !== bird)
  const isRight = ownX2 - other.x > other.x - x1
  const x = other.x + (isRight ? 1 : -1) * (ROOM + far)
  return Math.max(x1, Math.min(ownX2, x))
}
function walk(inst, bird, dt) {
  setAim(bird, POSE.walk)
  bird.hungry -= dt
  const isByGap = Boolean(gapBy(bird.x, inst.gaps))
  if (!isByGap && seesPrey(inst, bird)) return
  if ((bird.isAlert && !isByGap && !bird.isSidling) || isThere(bird)) {
    stopFor(bird, STATE.STAND, laterOf(STAND) * bird.nature.still)
    return
  }
  bird.pace = PACE.walk * bird.nature.pace
  bird.haste = HASTE.walk
}
//
// The nearest ant on the ground within reach, ahead of it or behind, no hole between.
//
function seesPrey(inst, bird) {
  const { ants } = inst
  if (bird.hungry > 0 || bird.isAlert || ants.ants.filter(({ isCaught }) => isCaught).length >= MISSING) return false
  bird.prey = nearestAnt(inst, bird, SIGHT)
  if (!bird.prey) return false
  bird.mealLeft = Math.round(laterOf(MEAL))
  bird.state = STATE.DASH
  bird.left = SIGHT / PACE.walk
  return true
}
function nearestAnt(inst, bird, reach) {
  let nearest = null
  Ants.freeNear(inst.ants, bird.x, reach).forEach(ant => {
    if (canPeck(inst, bird, ant) && (!nearest || Math.abs(ant.x - bird.x) < Math.abs(nearest.x - bird.x))) nearest = ant
  })
  return nearest
}
function canPeck(inst, bird, ant) {
  if (ant.isCaught || ant.isTaken || ant.isFlying || ant.home.isNest || inst.birds.some(other => other !== bird && other.prey === ant)) return false
  const isOnGround = ant.x > inst.x1 && ant.x < inst.ownX2 && Math.abs(ant.y - inst.groundAt(ant.x)) < UP
  return isOnGround && !inst.gaps.some(({ x1, x2 }) => Math.max(ant.x, bird.x) > x1 - REST - BEAK && Math.min(ant.x, bird.x) < x2 + REST + BEAK)
}
function dash(inst, bird, dt) {
  setAim(bird, POSE.run)
  goForPrey(inst, bird, dt, PACE.dash * bird.nature.pace, HASTE.dash)
}
//
// From one ant to the next, its head low over the ground.
//
function seek(inst, bird, dt) {
  setAim(bird, POSE.seek)
  goForPrey(inst, bird, dt, MEAL.pace, HASTE.dash)
}
function goForPrey(inst, bird, dt, pace, haste) {
  const { prey } = bird
  bird.left -= dt
  if (bird.left < 0 || !canPeck(inst, bird, prey)) {
    goOnEating(inst, bird)
    return
  }
  const x = whereWalks(bird, prey, dt)
  bird.goalX = x - (Math.sign(x - bird.x) || bird.way) * BEAK
  const off = Math.abs(bird.goalX - bird.x) - Math.abs(bird.vx) / HASTE.stop
  bird.pace = Math.max(STEP_UP.least, Math.min(pace, off * STEP_UP.ease))
  bird.haste = haste
  if (off > AT_ANT || (x - bird.x) * bird.way < 0) return
  bird.hasEaten = false
  stopFor(bird, STATE.PECK, PECK.lasts)
}
//
// Where the ant will be as the beak comes down on it, going on as it goes now (up to ANT_PACE px/s).
//
function whereWalks(bird, prey, dt) {
  const pace = bird.watched === prey ? (prey.x - bird.preyX) / dt : 0
  bird.watched = prey
  bird.preyX = prey.x
  return prey.x + Math.max(-ANT_PACE, Math.min(ANT_PACE, pace)) * PECK.lasts * PECK.at
}
//
// The head thrown back, down on the ant, and up again. The ant may have run off from under the beak: then it is pecked at anew.
//
function peck(inst, bird, dt) {
  bird.left -= dt
  const gone = 1 - bird.left / PECK.lasts
  setAim(bird, gone < PECK.back ? POSE.back : gone < PECK.at + (1 - PECK.at) / 2 ? POSE.peck : POSE.seek)
  bird.wantGape = bird.hasEaten || gone < PECK.back ? 0 : GAPE
  if (!bird.hasEaten && gone > PECK.at) {
    bird.hasEaten = true
    eatUnderBeak(inst, bird)
  }
  bird.left > 0 || goOnEating(inst, bird)
}
function eatUnderBeak(inst, bird) {
  const eaten = Ants.freeNear(inst.ants, bird.x + bird.way * BEAK, BITE).filter(ant => canPeck(inst, bird, ant))
  if (!eaten.length) return
  eaten.forEach(Ants.catchAnt)
  bird.mealLeft -= eaten.length
  bird.hungry = laterOf(HUNGRY)
}
function goOnEating(inst, bird) {
  bird.prey = bird.mealLeft > 0 && !bird.isAlert ? nearestAnt(inst, bird, MEAL.reach) : null
  if (!bird.prey) {
    bird.hungry = Math.max(bird.hungry, HUNGRY.least)
    stopFor(bird, STATE.GULP, PECK.gulp)
    return
  }
  bird.state = STATE.SEEK
  bird.left = MEAL.wait
}
function gulp(inst, bird, dt) {
  if (bird.mouthful > 0) {
    setAim(bird, POSE.chew)
    return
  }
  setAim(bird, POSE.gulp)
  bird.left -= dt
  bird.left > 0 || stopFor(bird, STATE.STAND, laterOf(STAND))
}
function sun(inst, bird, dt) {
  setAim(bird, POSE.sun)
  bird.left -= dt
  if (bird.left <= 0 || bird.isAlert) stopFor(bird, STATE.STAND, STAND.least)
}
function flee(inst, bird) {
  setAim(bird, POSE.run)
  bird.pace = PACE.flee
  bird.haste = HASTE.flee
  isThere(bird) && stopFor(bird, STATE.STAND, laterOf(ALERT) * bird.nature.still)
}
function isThere({ x, vx, goalX }) {
  return Math.abs(goalX - x) < THERE + Math.abs(vx) / HASTE.stop
}
function setAim({ aim }, { pitch, nod, down }) {
  aim.pitch = pitch
  aim.nod = nod
  aim.down = down
}
//
// Along the ground at the pace it is meant to go; the way it goes is the way it looks.
//
function move(inst, bird, dt, feared) {
  const dangers = lows(inst, bird, feared)
  if (bird.leap) {
    bird.leap.isUp ? flyOn(inst, bird, dt, dangers) : crouch(inst, bird, dt, dangers)
    return
  }
  if (bird.stone) {
    bird.vx = 0
    if (bird.pace > 0 || !STAYS.includes(bird.state)) leapOff(inst, bird)
    return
  }
  const gap = bird.pace > 0 ? gapOnWay(inst.gaps, bird) : null
  gap && runUp(bird, gap)
  gap || (bird.isBacking = keepsOff(inst, bird, dangers, dt))
  const way = (Math.sign(bird.goalX - bird.x) || bird.way) * (bird.isBacking ? -1 : 1)
  const isBackingOff = bird.isBacking && !gap
  bird.vx += ((isBackingOff ? PACE.flee : bird.pace) * way - bird.vx) * follow(isBackingOff ? HASTE.flee : bird.haste, dt)
  const low = lowAhead(inst, bird, way, dangers, dt)
  low?.isHero && speedUp(bird, low, way, dt)
  low?.isGoingOn && (bird.vx = way * Math.min(Math.abs(bird.vx), Math.max(0, low.ahead - low.back) * OVER.ease))
  const isBelow = bird.isSneaking || bird.x > inst.x2
  const step = isBelow ? bird.vx * dt / Math.hypot(1, slopeAt(inst, bird)) : bird.vx * dt
  bird.x = Math.max(inst.x1, Math.min(bird.isSneaking ? Infinity : Math.max(inst.x2, bird.x), bird.x + step))
  bird.pace > 0 && !(bird.isYielding && bird.state === STATE.FETCH) && turnTo(bird, way)
  takeOff(inst, bird, gap, low)
}
//
// The hole between it and where it goes.
//
function gapOnWay(gaps, { x, goalX }) {
  const way = Math.sign(goalX - x)
  return gaps.find(({ x1, x2 }) => way > 0 ? x < x2 && goalX > x2 : x > x1 && goalX < x1) ?? null
}
//
// Before a hole: speeding up for the leap, or back for more room if there is too little to get up to it.
//
function runUp(bird, gap) {
  const way = Math.sign(bird.goalX - bird.x)
  const room = (edgeOf(gap, way) - bird.x) * way
  if (room > LEAP.runUp) {
    bird.isBacking = false
    return
  }
  bird.pace = Math.max(bird.pace, LEAP.pace)
  bird.haste = HASTE.flee
  const speed = bird.vx * way
  bird.isBacking ||= speed < LEAP.least && room < roomToSpeedUp(speed, bird.pace, bird.haste)
}
//
// Where it takes off for a hole, going that way.
//
function edgeOf({ x1, x2 }, way) {
  return way > 0 ? x1 - LEAP.from : x2 + LEAP.from
}
//
// How far it goes till it is at LEAP.least px/s, as move() speeds it up.
//
function roomToSpeedUp(speed, pace, haste) {
  return (pace * Math.log((pace - speed) / (pace - LEAP.least)) - LEAP.least + speed) / haste
}
function turnTo(bird, way) {
  if (way === bird.way || bird.leap?.isUp) return
  bird.yawFrom = bird.pose.yaw
  bird.way = way
  bird.turnT = 0
  bird.turnSec = isRunning(bird) ? TURN.flee : TURN.calm
}
//
// Off over a hole; over a low animal in its way while it runs from them: at a run only, and where that takes more than its legs have, a little later, with more of a run.
//
function takeOff(inst, bird, gap, low) {
  const { x, vx, way } = bird
  const isByHero = Boolean(low?.isHero) && low.ahead < HERO.close + towards(inst, bird) * HERO.ahead && bird.pace > 0
  if (vx * way < LEAP.least && !isByHero) return
  if (gap && (x + vx * LEAP.crouch - edgeOf(gap, way)) * way >= 0) {
    startLeap(bird, LEAP.crouch, () => throwOverGap(inst, bird, gap))
    return
  }
  if (!low || low.isGoingOn || (!isByHero && !Leap.isTimeFor(low.ahead - low.side, low.end + low.side, low.high, low.closing, LEAP.crouch))) return
  const isLastMoment = isByHero || low.ahead - low.side <= Math.max(Math.abs(vx), low.closing) * LEAP.crouch * 2
  if (low.isHero ? !throwOf(bird, soon(low)).isEnough : !isLastMoment && !throwOf(bird, low).isEnough) return
  startLeap(bird, LEAP.crouch, () => throwOverLow(bird))
  bird.leap.low = low
}
//
// Down on its legs for `sec` s, then off as `push` throws it.
//
function startLeap(bird, sec, push) {
  bird.leap = { isUp: false, crouchLeft: sec, push, low: null, onto: null, overGap: null, y: 0, vy: 0, gone: 0, left: 0 }
}
function crouch(inst, bird, dt, dangers) {
  const { leap, way } = bird
  bird.x = Math.max(inst.x1, Math.min(Math.max(inst.x2, bird.x), bird.x + bird.vx * dt))
  if (leap.low) leap.low = lowAhead(inst, bird, way, dangers, dt) ?? leap.low
  leap.crouchLeft -= dt
  if (leap.crouchLeft > 0) return
  leap.y = bird.pose.y
  leap.isUp = true
  leap.push()
  leap.left = landsIn(inst, bird).sec
  bird.stone || kick(inst, bird, leap.vy)
  bird.stone = null
  Leap.pushOff(bird.give)
}
//
// The hardest it lands or pushes off is 1.
//
function kick(inst, { x, leap }, vy) {
  inst.onKick?.(x, leap.y, Math.min(1, Math.abs(vy) / Math.sqrt(2 * Leap.GRAVITY * FRIGHT.high)))
}
//
// To a place, `high` px over the higher one of it and where it is.
//
function throwTo(bird, toX, toY, high) {
  const { vy, sec } = Leap.throwUpTo(bird.leap.y - toY, high)
  throwBird(bird, (toX - bird.x) / sec, vy)
}
function throwBird(bird, vx, vy) {
  bird.vx = vx
  bird.leap.vy = vy
}
//
// As fast as it runs, just high enough to be over the hole by then.
//
function throwOverGap(inst, bird, gap) {
  const { x, way, vx, leap } = bird
  const to = way > 0 ? gap.x2 + LEAP.from : gap.x1 - LEAP.from
  const pace = Math.max(LEAP.least, Math.abs(vx))
  leap.overGap = gap
  throwBird(bird, way * pace, -Leap.throwFor(leap.y - inst.groundAt(to), Math.abs(to - x) / pace))
}
function throwOverLow(bird) {
  const { vx: pace, vy } = throwOf(bird, bird.leap.low)
  throwBird(bird, bird.way * pace, vy)
}
function throwOf({ vx }, { ahead, end, side, high, closing }) {
  const pace = Math.max(LEAP.least, Math.abs(vx))
  return Leap.throwOver(ahead - side, end + side, high, closing + pace - Math.abs(vx), pace)
}
//
// In the air: on the way it took off, whatever it is after now, its weight drawing it down. One that is going to come down on an animal or in a hole's mouth goes a little farther.
//
function flyOn(inst, bird, dt, dangers) {
  const { x1, x2, gaps } = inst
  const { leap, way } = bird
  leap.onto || steerByHero(inst, bird, dt) || steerClear(inst, bird, dt, dangers)
  bird.x = Math.max(x1, Math.min(x2, bird.x + bird.vx * dt))
  leap.y += leap.vy * dt + Leap.GRAVITY * dt * dt / 2
  leap.vy += Leap.GRAVITY * dt
  leap.gone += dt
  leap.left = landsIn(inst, bird).sec
  if (leap.vy < 0 || leap.y < landingY(inst, bird, bird.x)) return
  if (leap.onto) return landOnStone(inst, bird)
  const gap = gaps.find(hole => bird.x > hole.x1 && bird.x < hole.x2)
  land(inst, bird)
  if (gap) {
    startLeap(bird, 0, () => throwOverGap(inst, bird, gap))
    return
  }
  if ((bird.goalX - bird.x) * way < 0) bird.goalX = clearOfGaps(bird.x, gaps)
}
function landingY(inst, { leap }, x) {
  return leap.onto ? leap.onto.y : groundUnder(inst, leap, x)
}
//
// Where and how soon it comes down.
//
function landsIn(inst, bird) {
  const { x, vx, leap } = bird
  let sec = Leap.secTo(landingY(inst, bird, x) - leap.y, leap.vy)
  sec = Leap.secTo(landingY(inst, bird, x + vx * sec) - leap.y, leap.vy)
  return { x: x + vx * sec, sec }
}
//
// The hero under its way does not stand still: it goes on over him as long as it gets past him before it is down to his height again, else it holds back and comes
// down short of him. Whether he was near enough for that.
//
function steerByHero(inst, bird, dt) {
  const [hero] = inst.inWay
  const { x, way, leap, ground } = bird
  if (!hero || !isLow(inst, hero, ground)) return false
  const { sec } = landsIn(inst, bird)
  const over = Leap.secTo(hero.y - HERO.over - leap.y, leap.vy)
  const aheadIn = time => (hero.x + inst.heroVx * time - x) * way
  const isPast = aheadIn(0) < -HERO.side
  if (sec <= dt || aheadIn(sec) - Math.abs(bird.vx) * sec > HERO.short) return false
  if (isPast) {
    const clear = Math.min(LEAP.steerMost, (aheadIn(sec) + HERO.short) / sec)
    if (clear > Math.abs(bird.vx)) bird.vx += (way * clear - bird.vx) * follow(HERO.steer, dt)
    return false
  }
  const passing = (aheadIn(over) + HERO.side) / Math.max(dt, over)
  const isOver = leap.y < hero.y - HERO.over
  if (leap.vy < 0 && !isOver && passing <= LEAP.steerMost) return true
  const isToPass = aheadIn(0) < HERO.side || (isOver && passing <= Math.min(LEAP.steerMost, Math.abs(bird.vx) * HERO.faster))
  const pace = isToPass ? Math.min(LEAP.steerMost, Math.max(Math.abs(bird.vx), passing)) : Math.max(0, (aheadIn(sec) - HERO.short) / sec)
  bird.vx += (way * pace - bird.vx) * follow(HERO.steer, dt)
  return true
}
function steerClear(inst, bird, dt, dangers) {
  const { x, way, ground } = bird
  const { x: lands, sec } = landsIn(inst, bird)
  if (sec <= dt) return
  const isUnder = danger => danger !== inst.inWay[0] && isLow(inst, danger, ground) && Math.abs(danger.x - lands) < OVER.side
  const under = dangers.find(isUnder)
  const gap = inst.gaps.find(hole => lands > hole.x1 - THERE && lands < hole.x2 + THERE)
  if (!under && !gap) return
  const to = under ? farEnd(inst, under.x, way, ground, dangers) + way * (OVER.side + THERE) : (way > 0 ? gap.x2 : gap.x1) + way * THERE * 2
  const pace = Math.min(LEAP.steerMost, Math.abs(to - x) / sec)
  bird.vx += (way * Math.max(Math.abs(bird.vx), pace) - bird.vx) * follow(LEAP.steer, dt)
}
//
// Down on the ground: its legs give, a part of its pace is gone, and it runs on with the foot it put out first.
//
function land(inst, bird) {
  const { leap, pose, feet } = bird
  Leap.takeUp(bird.give, leap.vy)
  kick(inst, bird, leap.vy)
  inst.onStep?.(bird.x, leap.y, 1)
  bird.vx *= LEAP.kept
  bird.ground = landingY(inst, bird, bird.x)
  feet.fill(bird.ground)
  pose.phase = 0
  bird.leap = null
}
//
// Hopping up on stones, and down.
//
function perchesOn(stones, groundAt) {
  return stones.map(({ edge, isShown }) => ({ ...StonePerch.find(edge, groundAt), isShown })).filter(({ line }) => line)
}
function goToStone(inst, bird) {
  const isNear = ({ x, isShown }) => Math.abs(x - bird.x) < STONE.reach && isShown() && isFreeAt(inst, bird, x) &&
    !inst.gaps.some(gap => gap.x2 + REST > Math.min(x, bird.x) && gap.x1 - REST < Math.max(x, bird.x))
  const near = inst.perches.filter(isNear)
  if (!near.length) return false
  const stone = near[Math.floor(Math.random() * near.length)]
  bird.climbTo = stone
  bird.goalX = besideStone(stone, Math.sign(bird.x - stone.x) || 1)
  bird.state = STATE.CLIMB
  bird.left = STONE.reach / PACE.walk * 2
  return true
}
function besideStone({ x, x1, x2 }, side) {
  return side > 0 ? Math.max(x + STONE.off, x2 + STONE.side) : Math.min(x - STONE.off, x1 - STONE.side)
}
//
// Up to the stone at a walk, round to it, and up.
//
function climb(inst, bird, dt) {
  if (bird.leap) return
  const { climbTo: stone } = bird
  bird.left -= dt
  if (bird.isAlert || bird.left <= 0 || !stone.isShown()) {
    stopFor(bird, STATE.STAND, laterOf(STAND) * bird.nature.still)
    return
  }
  setAim(bird, POSE.walk)
  bird.pace = isThere(bird) ? 0 : PACE.walk * bird.nature.pace
  bird.haste = bird.pace > 0 ? HASTE.walk : HASTE.stop
  if (bird.pace > 0 || Math.abs(bird.vx) > STEP_FROM) return
  turnTo(bird, Math.sign(stone.x - bird.x) || bird.way)
  if (bird.turnT < 1) return
  bird.vx = 0
  setAim(bird, POSE.back)
  startLeap(bird, STONE.crouch, () => {
    throwTo(bird, stone.x, stone.y, STONE.high)
    bird.leap.onto = stone
  })
}
function landOnStone(inst, bird) {
  const { leap } = bird
  const { onto } = leap
  Leap.takeUp(bird.give, leap.vy)
  inst.onStep?.(bird.x, onto.y, 1)
  bird.x = onto.x
  bird.vx = 0
  bird.stone = onto
  bird.ground = onto.y
  bird.feet.fill(onto.y)
  bird.leap = null
  stopFor(bird, STATE.PERCH, laterOf(STAY) * bird.nature.still)
}
//
// Up there: its head up, looking about, round to the other side now and then; then down again.
//
function perch(inst, bird, dt) {
  bird.pace = 0
  bird.haste = HASTE.stop
  setAim(bird, bird.isAlert ? POSE.alert : POSE.stand)
  bird.hungry -= dt
  if (bird.isAlert) return
  bird.left -= dt
  if (Math.random() < STONE.turn * dt) turnTo(bird, -bird.way)
  if (bird.left > 0) return
  const way = Math.random() < 0.5 ? 1 : -1
  const isRoom = side => besideStone(bird.stone, side) > inst.x1 && besideStone(bird.stone, side) < inst.ownX2
  bird.goalX = clearOfGaps(besideStone(bird.stone, isRoom(way) ? way : -way), inst.gaps)
  bird.state = STATE.WALK
}
//
// Off the stone, towards where it is to go: a hop beside it at a walk, a leap at a run.
//
function leapOff(inst, bird) {
  const { stone } = bird
  const way = Math.sign(bird.goalX - bird.x) || bird.way
  turnTo(bird, way)
  const isCalm = bird.pace <= PACE.walk * 2
  if (isCalm && bird.turnT < 1) return
  const to = Math.max(inst.x1, Math.min(inst.x2, besideStone(stone, way) + (isCalm ? 0 : way * STONE.far)))
  startLeap(bird, isCalm ? STONE.crouch / 2 : STONE.start, () => throwTo(bird, to, inst.groundAt(to), STONE.high / 2))
}
//
// The nearest low animal on its way: how far ahead it begins and ends (`end`), how high it is, how fast the bird comes at it (`closing`), and whether it hardly does (`isGoingOn`).
//
function lowAhead(inst, bird, way, dangers, dt) {
  const { x, ground, goalX, lowAt, lowWas } = bird
  let near = null
  let isHero = false
  let isAtGoal = false
  for (let i = 0; i < dangers.length; i++) {
    const danger = dangers[i]
    const ahead = (danger.x - x) * way
    const isHim = danger === inst.inWay[0]
    const beyond = (goalX - danger.x) * way
    if (ahead <= 0 || ahead >= OVER.look || beyond <= (isHim ? -HERO.short : 0) || !isLow(inst, danger, ground) || (near !== null && ahead >= near)) continue
    near = ahead
    isHero = isHim
    isAtGoal = isHim && beyond < HERO.short
  }
  bird.lowWas = near ?? Infinity
  bird.lowAt = bird.age
  if (near === null) return null
  const isSame = Math.abs(lowWas - near) < OVER.link && bird.age - lowAt < dt * 2
  const pace = Math.max(1, Math.abs(bird.vx))
  const closing = isSame ? (lowWas - near) / dt : pace
  const end = (farEnd(inst, x + way * near, way, ground, dangers) - x) * way
  const isInAir = isHero && inst.airLeft > 0 && bird.state !== STATE.CHASED
  const isGoingOn = isAtGoal || (isInAir && near < OVER.near) || (isSame && closing < OVER.slow && pace > LEAP.least && near < OVER.near)
  return { ahead: near, end, isHero, side: isHero && end - near < 1 ? HERO.side : OVER.side, high: highOf(inst, bird, way, near, end, dangers), closing: isHero ? towards(inst, bird) + Math.abs(bird.vx) : Math.max(OVER.slow, closing), isGoingOn, back: isInAir ? HERO.back : OVER.back }
}
//
// How high over its own ground the tallest of them is, and some more.
//
function highOf(inst, { x, ground }, way, near, end, dangers) {
  const isOne = danger => isLow(inst, danger, ground) && (danger.x - x) * way >= near && (danger.x - x) * way <= end
  return dangers.reduce((most, danger) => (isOne(danger) ? Math.max(most, danger === inst.inWay[0] ? ground - danger.y + HERO.over : (ground - danger.y) * OVER.tall) : most), 0) + OVER.clear
}
function farEnd(inst, x, way, ground, dangers) {
  const next = dangers.reduce((far, danger) => (isLow(inst, danger, ground) && (danger.x - far) * way > 0 && (danger.x - far) * way < OVER.link ? danger.x : far), x)
  return next === x ? x : farEnd(inst, next, way, ground, dangers)
}
function isLow({ inWay }, danger, ground) {
  return Math.abs(ground - danger.y) < (danger === inWay[0] ? HERO.low : LEAP.low)
}
//
// What it leaps over now: all it is afraid of while it runs from that, else the hero alone; down in the centipede's cave nothing.
//
function lows({ inWay }, bird, feared) {
  if (bird.isSneaking) return NOWHERE
  return isRunning(bird) && feared.includes(inWay[0]) ? feared : isRunning(bird) ? feared.concat(inWay) : inWay
}
//
// How fast the hero comes at it (px/s; less than nothing: he goes from it).
//
function towards({ inWay, heroVx }, { x }) {
  return inWay.length ? heroVx * Math.sign(x - inWay[0].x) : 0
}
//
// Too near him to get over him from here, or he comes running at it: back from him first, whatever it is after. With the ground at an end behind it it goes for over him.
// Whether it goes back.
//
function keepsOff(inst, bird, dangers, dt) {
  const [hero] = inst.inWay
  const { x, goalX, isBacking, ground } = bird
  if (!hero || bird.isSneaking || !isLow(inst, hero, ground)) return false
  const off = Math.abs(x - hero.x)
  const side = Math.sign(x - hero.x) || 1
  const comes = towards(inst, bird)
  const reach = (isBacking ? HERO.room : HERO.near) + Math.max(0, comes) * HERO.ahead
  const isPassing = bird.pace > 0 && (goalX - hero.x) * side < 0
  if (off > Math.max(reach, HERO.close) || (!isPassing && (comes < HERO.comes || off > reach))) return false
  const isCornered = side > 0 ? x > inst.x2 - HERO.cornered : x < inst.x1 + HERO.cornered
  if (isCornered) {
    bird.goalX = hero.x - side * (HERO.room + HERO.short)
    bird.pace = PACE.flee
    return false
  }
  if (!isPassing) return setOffFrom(bird, side)
  const low = lowAhead(inst, bird, -side, dangers, dt)
  return Boolean(low?.isHero) && off < reach && (isBacking || !throwOf(bird, soon(low)).isEnough)
}
//
// Away from him now: the way it goes is told by isBacking, back from where it was going, so it has to be going at him.
//
function setOffFrom(bird, side) {
  bird.goalX = bird.x - side * HERO.room
  bird.pace = Math.max(bird.pace, LEAP.pace)
  return true
}
//
// Where he will be once it has gone down on its legs for the leap.
//
function soon(low) {
  const gone = low.closing * LEAP.crouch
  return { ...low, ahead: low.ahead - gone, end: low.end - gone }
}
//
// Towards the hero it goes at a run, however slowly it was going there.
//
function speedUp(bird, { ahead, isGoingOn }, way, dt) {
  if (isGoingOn || bird.pace <= 0 || bird.pace >= LEAP.pace || ahead > HERO.close + LEAP.pace / HASTE.flee * 2) return
  bird.vx += (LEAP.pace * way - bird.vx) * follow(HASTE.flee, dt)
}
//
// The ground under it; over a hole, a line from the one edge to the other.
//
function groundUnder({ gaps, groundAt }, leap, x) {
  const gap = leap.overGap ?? gaps.find(({ x1, x2 }) => x > x1 && x < x2)
  if (!gap || x <= gap.x1 || x >= gap.x2) return groundAt(x)
  const gone = (x - gap.x1) / (gap.x2 - gap.x1)
  return groundAt(gap.x1) * (1 - gone) + groundAt(gap.x2) * gone
}
//
// What a foot of it stands on: the soil, or the stone it is up on.
//
function standsOn({ groundAt }, { stone }, x) {
  return stone ? StonePerch.topAt(stone, x) : groundAt(x)
}
//
// Every part of it goes over to where it is meant to be by and by: nothing of it ever jumps.
//
function settlePose(inst, bird, dt) {
  const { pose, give } = bird
  const isUp = Boolean(bird.leap?.isUp)
  const aim = isUp ? Leap.poseOf(bird.vx, bird.leap.vy) : bird.aim
  const pace = Math.abs(bird.vx)
  const isIdle = bird.state === STATE.STAND || bird.state === STATE.PERCH || bird.state === STATE.SUN || (bird.state === STATE.TRAIL && !bird.isTrailing && bird.tapLeft <= 0)
  pose.rush = Math.max(0, Math.min(1, (pace - PACE.walk) / (FULL_RUN - PACE.walk)))
  pose.going = Math.min(1, pace / GOING_FULL)
  const wasPhase = pose.phase
  isUp || (pose.phase = (pose.phase + dt * Math.max(pace, pace && GOING_FULL) / (RunnerBird.strideOf(pose.rush) * pose.size)) % 1)
  Math.floor(wasPhase * 2) !== Math.floor(pose.phase * 2) && pace > STEP_FROM && !bird.leap && inst.onStep?.(bird.x, bird.ground, pose.rush)
  look(bird, isIdle, dt)
  const step = isUp ? 0 : Math.cos(pose.phase * 2 * TAU) * pose.going
  isUp && Leap.setLegs(pose.legs, bird.leap.gone, bird.leap.left)
  pose.leap += ((isUp ? 1 : 0) - pose.leap) * follow(RATE.leap, dt)
  Leap.updateGive(give, Boolean(bird.leap) && !isUp, dt)
  const isPecking = bird.state === STATE.PECK || (bird.state === STATE.TRAIL && bird.tapLeft > 0) || (bird.state === STATE.BITE && bird.left > 0)
  pose.gape += (bird.wantGape - pose.gape) * follow(RATE.gape, dt)
  const quick = follow(isPecking ? RATE.peck : RATE.body, dt)
  bird.down += (aim.down - bird.down) * quick
  bird.nod += (aim.nod + bird.wantNod - bird.nod) * (isPecking ? quick : follow(RATE.head, dt))
  pose.pitch += (aim.pitch - pose.pitch) * quick
  pose.headYaw += (bird.wantYaw - pose.headYaw) * follow(RATE.head, dt)
  pose.nod = bird.nod + step * BOB.walk * (1 - pose.rush) + (bird.mouthful > 0 ? Math.sin(bird.chewed * TAU) * CHEW.nod : 0)
  pose.lift = step * BOB.run * pose.rush - bird.down - give.at
  bird.age += dt
  const puff = (bird.state === STATE.SUN ? 1 : 0) + BREATH.by * (1 + Math.sin(bird.age * BREATH.hz * TAU))
  pose.puff += (puff - pose.puff) * follow(RATE.puff, dt)
  bird.turnT = Math.min(1, bird.turnT + dt / bird.turnSec)
  const turned = bird.turnT * bird.turnT * (3 - 2 * bird.turnT)
  pose.yaw = bird.yawFrom + ((bird.way > 0 ? 0 : Math.PI) - bird.yawFrom) * turned
  pose.x = bird.x
  setFeet(inst, bird, dt)
}
//
// Each foot stands on the ground right under itself, the body midway between them; it squats when one is far below the other.
//
function setFeet(inst, bird, dt) {
  const { pose, feet, leap } = bird
  if (leap?.isUp) {
    bird.ground = groundUnder(inst, leap, bird.x)
    pose.y = leap.y
    pose.feet.fill(0)
    for (let i = 0; i < feet.length; i++) pose.tilts[i] -= pose.tilts[i] * follow(RATE.foot, dt)
    return
  }
  for (let i = 0; i < feet.length; i++) {
    const x = RunnerBird.footX(pose, i)
    const toes = standsOn(inst, bird, x + bird.way * SOLE.toes)
    const heel = standsOn(inst, bird, x - bird.way * SOLE.heel)
    const ground = (heel * SOLE.toes + toes * SOLE.heel) / (SOLE.toes + SOLE.heel)
    const tilt = Math.max(-SOLE.most, Math.min(SOLE.most, Math.atan2(toes - heel, SOLE.toes + SOLE.heel)))
    feet[i] += (ground - feet[i]) * follow(RATE.foot, dt)
    pose.tilts[i] += (tilt - pose.tilts[i]) * follow(RATE.foot, dt)
  }
  bird.ground += ((feet[0] + feet[1]) / 2 - bird.ground) * follow(RATE.ground, dt)
  const stand = Math.max(bird.ground, feet[0] - LEG_GIVE, feet[1] - LEG_GIVE)
  pose.y = stand
  for (let i = 0; i < feet.length; i++) pose.feet[i] = feet[i] - stand
}
//
// Its head: about while it stands, straight ahead while it goes; its lids.
//
function look(bird, isIdle, dt) {
  const { pose } = bird
  bird.blinkLeft -= dt
  const isBlinking = bird.blinkLeft < BLINK.lasts
  bird.blinkLeft < 0 && (bird.blinkLeft = laterOf(BLINK))
  const lids = isBlinking ? 1 : bird.state === STATE.SUN ? SUN_LIDS : 0
  pose.shut += (lids - pose.shut) * follow(RATE.lids, dt)
  if (!isIdle) {
    bird.wantYaw = 0
    bird.wantNod = 0
    bird.lookLeft = LOOK.least
    return
  }
  bird.lookLeft -= dt
  if (bird.lookLeft > 0) return
  bird.lookLeft = laterOf(LOOK)
  bird.wantYaw = Math.random() * (LOOK.yaw + LOOK.back) - LOOK.back
  bird.wantNod = (Math.random() - 0.5) * 2 * LOOK.nod
  pose.gaze.x = (Math.random() - 0.3) * GAZE
  pose.gaze.y = (Math.random() - 0.5) * GAZE
}
function slopeAt({ groundAt }, { x, way }) {
  return (groundAt(x + way * SLOPE_STEP) - groundAt(x - way * SLOPE_STEP)) / SLOPE_STEP / 2
}
function follow(rate, dt) {
  return 1 - Math.exp(-rate * dt)
}
