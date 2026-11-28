import * as Burrow from '../utils/cave-burrow.js'
import * as Climb from '../utils/cave-eco-climb.js'
import * as EcoAtlas from '../utils/cave-eco-atlas.js'
import * as Habitat from '../utils/cave-habitat.js'
import * as Layout from '../utils/cave-layout.js'
import * as Legs from '../utils/cave-eco-legs.js'
import * as Rays from '../utils/cave-eco-ray.js'
import * as Sense from '../utils/cave-eco-sense.js'
import * as Surface from '../utils/cave-surface.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The two newts of the burrows (cave-eco.js) — the one that sees and the
// blind one: the same body and the same wants, told of the world by
// different senses (cave-eco.js works out what each can know: `told`).
// A newt darts along a floor: short sharp dashes with pauses between
// (DASH..+RANGE s on, PAUSE..+RANGE s still; hunting, fighting or
// fleeing it hardly pauses), lifting its head to look about while it
// stands.
// Its body is one whole, never broken nor drawn out: a chain of SPINE
// points (never more than MAX_STRETCH of their step apart) laid along
// its head's own trail — every point where the head was that far back
// (the head's way is kept every TRAIL_STEP px of it, at most TRAIL_MOST
// places: along a floor or down a burrow, and how far from the eye). It
// never walks backward and never shrinks or folds to turn: its head
// swings round toward the eye along half an ellipse (TURN: `a` px on
// the way it went, coming round 2 × `b` px nearer) — quickly, TURN_PACE
// times its pace (TURN_LEAST px/s at least) — and its body follows
// round that arc at its full thickness, at TURN_RUSH px/s at least and
// with no pause till all of it has come round — what still runs the old way lies
// farther from the eye, drawn that much higher, the head's part over it
// (a second turn while the first is still in its body puts what lies
// behind it farther yet). Its head never bends: its last HEAD_LEN px lie
// straight, the way the head points, and its back's side never swaps
// within it. In sight, with all of it out on a floor, the
// ground under it is felt by a ray at every RAY_EVERY-th of its points
// (cave-eco-ray.js), its back laid smoothly between them (SMOOTH passes)
// — up on its legs as it goes (its middle BODY_HIGH px over the ground,
// rising at RISE_RATE), its belly well off the ground; once it has
// stood LIE_AFTER s it lies down on its belly (BODY_LOW px, sinking at
// LIE_RATE); its four legs step under shoulder and hip (cave-eco-legs.js), a hand on
// each — on the ground drawn as far away as that part of it lies.
// It climbs too: now and then (WALL_CHANCE of its roams) it goes off its
// floor along the soil's outline (cave-surface.js crawl runs: up a wall,
// over onto a ceiling, down a slab's side — upright, overhanging or
// upside down) WALL_GO..+RANGE px — never up out of the burrows (over
// PASSAGE_TOP_Y + WALL_TOP) — turns round there and comes back down to
// its floor. Off the floor its body lies along the face RUN_BODY_UP px
// off it, its back away from it, its feet on it; frightened there it
// heads straight back down (and flees once it is on its floor) — unless
// the danger is nearer its way down than it is: then it keeps on away
// from it, as one that ran up there from a danger does, as far as the
// face goes, and with nowhere farther to go it drops. It falls now and
// then from a ceiling, too (see FALL_CHANCE).
// What it does (STATE) comes of what it needs — fear before everything:
// - danger (the climber or the hero, seen or felt): it runs (FLEE px/s)
//   away from it, whatever else it was at — and goes on fleeing for
//   FEAR s after it last knew of the danger — for the nearest burrow of
//   its kind on that side, where it stays down HIDE..+RANGE s; with no
//   burrow that way it just runs on;
// - another newt it knows of near by: now and then (FIGHT_CHANCE, once
//   it has been at peace PEACE..+RANGE s) it goes for it (HUNT px/s) —
//   cave-eco.js settles the bite once its mouth is on the other's body —,
//   and after the bite the two of them run off from one another for
//   SCATTER s; let be, it leaves the other be for LET_BE s;
// - hungry (over HUNGRY) with prey it knows of: it hunts (HUNT px/s) —
//   and bites what it has reached (cave-eco.js says what the bite took);
//   then it eats, still, for EAT s per worth of the meal; a woodlouse it
//   knows to lie in a burrow near by it goes down after (raid);
// - its prey lost: it goes to where it last knew it and waits there
//   (WATCH..+RANGE s; the blind one, which only ever knows a spot the
//   ground shook at, walks there quietly and waits WATCH_BLIND times as
//   long — at a worm's mouth that is an ambush);
// - tired (under TIRED): it goes down the nearest burrow to sleep (SLEEP
//   ..+RANGE s); rested and fed it may go down one all the same
//   (WANDER_OFF of its roams).
//   A burrow another newt lies in, or whose mouth the hero stands over,
//   is never one it goes for;
// - else it roams its floor, up to ROAM px at a time.
// Hunger grows by HUNGER a second, energy falls by TIRE while it moves.
// A dash faster than TREMOR_FROM shakes the ground (TREMOR) — what a
// worm draws back from.
// A burrow (cave-burrow.js) it really crawls into: head first down the
// burrow's way (DEN_CRAWL px/s, DEN_RUSH fleeing), its body following
// from the floor on its legs — crouched, its feet splayed along its body
// (DEN_REACH of a leg's length ahead and behind its hips), its back
// DEN_BODY_UP px over the bore's floor; it goes in to the chamber and
// lies there along the burrow, at its full length, in plain sight. To
// come out it turns round in the chamber as it turns on a floor
// (DEN_TURN), crawls up the way past its own body and out onto the floor
// to the side with room for it; it is out once its tail is OUT_CLEAR px
// clear of the mouth — a mouth the hero stands over it waits under
// (MOUTH_WAIT px down) until he is gone. On the floor by a burrow it is
// in, its body sinks to the mouth over the last MOUTH_BLEND px.
//
const STATE = { ROAM: 'roam', HUNT: 'hunt', EAT: 'eat', WATCH: 'watch', FLEE: 'flee', HOME: 'home', HIDING: 'hiding', FIGHT: 'fight' }
const DEN = { IN: 0, REST: 1, TURN: 2, OUT: 3 }
const SPINE = 54
export const LENGTH = 138
const BODY_UP = 12
const BODY_LOW = 8
const BODY_HIGH = 21
const RISE_RATE = 8
const LIE_AFTER = 0.8
const LIE_RATE = 3
const HEAD_UP = 7
const TAIL_DOWN = 5
const TRAIL_STEP = 2
const TRAIL_MOST = 140
const TURN = { a: 18, b: 8 }
const TURN_PACE = 4.5
const TURN_RUSH = 260
const TURN_GAP = 50
const HEAD_LEN = 26
const HEAD_PTS = Math.round(HEAD_LEN / (LENGTH / (SPINE - 1)))
const TURN_LEAST = 140
const DEN_TURN = { a: 12, b: 5 }
const ARC_LEAST = 2
const RAY_EVERY = 5
const MAX_STRETCH = 1.1
const FLOOR = -1
const ON_RUN = -2
const NONE = -1000
const WALL_CHANCE = 0.25
const WALL_GO = 200
const WALL_GO_RANGE = 500
const WALL_STEP = 4
const WALL_TOP = -10
const WALL_FIND = 24
const WALL_LEAST = 60
const OFF_FLOOR_NX = 0.7
const OFF_FLOOR_NY = 0.3
const RUN_BODY_UP = 11
//
// It may fall: hanging from a ceiling or an overhang (its face's outward
// way more than HANG_NY down) it lets go now and then (FALL_CHANCE a
// second), and on the run from a danger up there with nowhere farther to
// go it drops — only where it falls clear onto a floor (nothing hard
// over that floor's line by more than FALL_CLEAR px on the way down).
// It falls at FALL_G px/s², its body coming level as it falls (its back
// turning up halfway down), its legs flailing (FALL_KICK of a held one's
// kick); down, it lies still LAND_STILL s, the ground shaken
// (LAND_TREMOR).
//
const HANG_NY = 0.5
const FALL_CHANCE = 0.04
const FALL_CLEAR = 14
const FALL_G = 1500
const FALL_KICK = 0.8
const LAND_STILL = 0.5
const LAND_TREMOR = 0.8
const SIDE_HOLD = 0.25
const SMOOTH = 2
const WALK = 115
const HUNT = 270
const FLEE = 300
const DASH = 0.2
const DASH_RANGE = 0.32
const PAUSE = 0.25
const PAUSE_RANGE = 0.8
const HUNT_PAUSE = 0.08
const ARRIVE = 10
const ROAM = 340
const HUNGER = 0.0022
const HUNGRY = 0.3
const TIRE = 0.003
const TIRED = 0.18
const EAT = 6
const EAT_LEAST = 1
const WATCH = 2.5
const WATCH_RANGE = 2.5
const WATCH_BLIND = 2.6
const FEAR = 4
const HIDE = 9
const HIDE_RANGE = 9
const SLEEP = 12
const SLEEP_RANGE = 14
const RAID_STAY = 4
const WANDER_OFF = 0.12
const FIGHT_CHANCE = 0.5
const PEACE = 18
const PEACE_RANGE = 22
const LET_BE = 10
const SCATTER = 2.5
const CORNER = 70
const CLOSE = 30
const TREMOR = 0.4
const TREMOR_FROM = 120
const TREMOR_EVERY = 0.5
const DEN_CRAWL = 60
const DEN_RUSH = 170
const DEN_BODY_UP = 10
const DEN_REACH = 0.45
const DEN_AHEAD = 3
const MOUTH_BLEND = 16
const MOUTH_WAIT = 14
const OUT_CLEAR = 12
//
// Its look: the body's wave as it runs (WAVE px at WAVE_HZ, WAVE_STEP rad
// on from point to point), its head's nod while it looks about (LOOK px
// at LOOK_HZ); shoulders and hips (the spine's point each pair of legs
// hangs from, its hips' places there: the far leg first), its step; the
// blind one's gills on its neck (GILL_AT: spine point): they always lie
// back along its body — toward its tail as its spine runs there, not as
// its head happens to look —, each lifted GILL_TURN + i × GILL_FAN off
// that line, waving GILL_WAVE rad at GILL_HZ.
//
const WAVE = 1.7
const WAVE_HZ = 2.6
const WAVE_STEP = 0.17
const LOOK = 4
const LOOK_HZ = 0.35
const SHOULDER = 39
const HIP = 28
const PAIR = [[3, 4], [-3, 4]]
const STRIDE = 30
const LIFT = 6
const GILL_AT = 42
const GILL_SPAN = 3
const GILL_TURN = 0.1
const GILL_FAN = 0.16
const GILL_WAVE = 0.12
const GILL_HZ = 0.5
const GILLS = 4
const DRAW_PAD = 190
//
// Held in a hand (by its middle, or — as it is eaten from its head end —
// the hand gripping it further back, at `grip` of what is left of it)
// it fights for its life: it writhes — its
// body bending along its length, a wave running down it (HELD_WAVE rad
// per px at HELD_WAVE_HZ, HELD_WAVE_LONG of a wave over its length), the
// whole of it coiling one way and the other (HELD_COIL at HELD_COIL_HZ),
// now and then a sudden thrash (HELD_THRASH at HELD_THRASH_HZ, sharp by
// HELD_THRASH_SHARP) — and twists round its own length (where it is
// turned edge on it looks HELD_TWIST thinner; the twist runs down it at
// HELD_TWIST_HZ); its legs — two at its hips, two at its shoulders
// (HELD_LEGS: the spine's point of each) — kick HELD_KICK rad at
// HELD_KICK_HZ, their shins bent HELD_BEND. All of that as hard as it
// still struggles; dying, it goes limp and its two halves hang down off
// the hand (HELD_DROOP). Bitten, what is left of it ends in a torn
// wound (HELD_WOUND of its picture's height across): WOUND_TEETH shreds
// of flesh stand out of the cut, each its own length (WOUND_SHORT … 1 of
// WOUND_TOOTH px) and a little askew (WOUND_SKEW of its own width) — dark
// blood round it, the raw flesh (WOUND_CORE of its size) in its middle;
// the shreds fall anew with every bite (seeded by what is left).
//
const HELD_WAVE = 0.03
const HELD_WAVE_HZ = 1.7
const HELD_WAVE_LONG = 1.2
const HELD_COIL = 0.018
const HELD_COIL_HZ = 0.55
const HELD_THRASH = 0.035
const HELD_THRASH_HZ = 0.8
const HELD_THRASH_SHARP = 6
const HELD_TWIST = 0.45
const HELD_TWIST_HZ = 1.3
const HELD_DROOP = 0.85
const HELD_LEGS = [HIP, HIP + 3, SHOULDER, SHOULDER + 3]
const HELD_KICK = 0.7
const HELD_KICK_HZ = 3.4
const HELD_STEP = 0.45
const HELD_BEND = 0.7
const HELD_WOUND = 0.32
const WOUND_TEETH = 7
const WOUND_TOOTH = 6
const WOUND_SHORT = 0.25
const WOUND_SKEW = 0.7
const WOUND_CORE = 0.62
const WOUND_BACK = 2
const WOUND_SEED = 1000
const DOWN = Math.PI / 2
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Creates a newt standing on a floor.
 * @param {Object} cfg
 * @param {boolean} cfg.blind - The blind one (its own picture, gills, senses)
 * @param {Object} cfg.floor - The floor it stands on (Habitat)
 * @param {number} cfg.x - World X of its head
 * @param {Object} cfg.parts - The animals' parts (EcoAtlas.bake)
 * @param {Array<Object>} cfg.holes - Every burrow (Burrow.get().holes)
 * @returns {Object} Newt
 */
export function create(cfg) {
  const prefix = cfg.blind ? 'blindNewt' : 'newt'
  const dir = Math.random() < HALF ? -1 : 1
  const inst = {
    live: true,
    blind: cfg.blind,
    prefix,
    holes: cfg.holes,
    floor: cfg.floor.i,
    x: cfg.x,
    y: 0,
    z: 0,
    dist: 0,
    dir,
    speed: 0,
    turn: { on: false, phi: 0, x0: 0, from: 1, a: 0, b: 0, z0: 0, endedAt: -Infinity },
    outline: Surface.crawlRuns(),
    run: -1,
    runS: 0,
    runWay: 1,
    runFrom: 0,
    runTo: 0,
    runBack: false,
    runFlee: false,
    fall: { on: false, dy: 0, vy: 0, h: 0, cx: 0, cy: 0, dir: 1, floor: -1, xs: new Float32Array(SPINE), ys: new Float32Array(SPINE), ups: new Int8Array(SPINE), tx: new Float32Array(SPINE), ty: new Float32Array(SPINE) },
    state: STATE.ROAM,
    t: 0,
    hunger: HALF * Math.random(),
    energy: HALF + HALF * Math.random(),
    fear: 0,
    fearX: 0,
    rival: null,
    peaceAt: PEACE + Math.random() * PEACE_RANGE,
    goal: cfg.x,
    dash: 0,
    pause: Math.random() * PAUSE_RANGE,
    waitFor: 0,
    bite: null,
    biteKind: null,
    into: -1,
    den: -1,
    denS: 0,
    stage: DEN.IN,
    denSide: 1,
    rush: false,
    emergeAt: 0,
    shookAt: -Infinity,
    feltAt: 0,
    felt: { x: 0, y: 0, power: 0, src: 0 },
    phase: Math.random() * TAU,
    rise: 0,
    stillFor: 0,
    trail: { v: new Float32Array(TRAIL_MOST), z: new Float32Array(TRAIL_MOST), den: new Int16Array(TRAIL_MOST), dist: new Float64Array(TRAIL_MOST), head: 0, count: 0 },
    pv: new Float32Array(SPINE),
    pz: new Float32Array(SPINE),
    pden: new Int16Array(SPINE),
    pk2: new Int16Array(SPINE),
    pv2: new Float32Array(SPINE),
    pt: new Float32Array(SPINE),
    pnx: new Float32Array(SPINE),
    pny: new Float32Array(SPINE),
    fixed: new Uint8Array(SPINE),
    ups: new Int8Array(SPINE),
    sp: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0 },
    xs: new Float32Array(SPINE),
    ys: new Float32Array(SPINE),
    ground: new Float32Array(SPINE),
    front: newLegs(cfg.parts, prefix),
    hind: newLegs(cfg.parts, prefix),
    frontSet: false,
    hindSet: false,
    frontSide: 1,
    hindSide: 1,
    pose: { x: 0, y: 0, fx: 1, fy: 0, side: 1, speed: 0, rays: false, drop: undefined, reach: undefined, up: 0 },
    p: { x: 0, y: 0 },
    q: { x: 0, y: 0 },
    seen: false,
    thinkAt: 0,
    lag: 0
  }
  spread(inst)
  lay(inst, cfg.floor, false)
  return inst
}

/**
 * The newt's thoughts: what it needs most now, by what its senses told
 * it — fear first.
 * @param {Object} inst - Newt
 * @param {number} dt - Seconds since it last thought
 * @param {Object} told - What its senses give it (cave-eco.js): danger (the climber or the hero is known to be near) at dangerX; rival (another newt it knows of near by, null: none); prey (what it knows it could eat, null: nothing) of preyKind at preyX, whether its mouth has reached it (touch), whether it is only a spot something stirred at (quiet: it goes there at a walk and waits); den (a burrow near by with a woodlouse in it, -1: none)
 * @param {Object} eco - The burrows' world (its time, floors)
 */
export function think(inst, dt, told, eco) {
  inst.hunger = Math.min(1, inst.hunger + HUNGER * dt)
  inst.energy = Math.max(0, inst.energy - (inst.speed > 0 ? TIRE : 0) * dt)
  inst.bite = null
  inst.fear = told.danger ? FEAR : Math.max(0, inst.fear - dt)
  inst.fearX = told.danger ? told.dangerX : inst.fearX
  if (inst.fall.on || (inst.state === STATE.HIDING && inst.den >= 0)) return
  if (inst.run >= 0) return onWall(inst, dt, eco)
  if (inst.fear > 0) return flee(inst, inst.fearX, eco.floors[inst.floor])
  if (inst.state === STATE.HIDING) return
  if (told.rival && eco.time >= inst.peaceAt && fightOrLetBe(inst, told.rival, eco)) return
  inst.state === STATE.FIGHT && setState(inst, STATE.ROAM)
  if (inst.state === STATE.EAT && inst.t < inst.waitFor) return
  const hungry = inst.hunger > HUNGRY
  if (hungry && told.prey && told.touch) return snap(inst, told)
  if (hungry && told.den >= 0 && !isTaken(inst, told.den)) return raid(inst, told.den)
  if (hungry && told.prey && told.quiet) return stalk(inst, told.preyX)
  if (hungry && told.prey) return hunt(inst, told.preyX)
  if (inst.state === STATE.HUNT) return watch(inst)
  if (inst.state === STATE.WATCH && (Math.abs(inst.goal - inst.x) > ARRIVE || inst.t < inst.waitFor)) return
  if (inst.state === STATE.HOME && inst.into >= 0 && !isTaken(inst, inst.into)) return
  if (inst.energy < TIRED && goHome(inst)) return
  roam(inst, eco.floors[inst.floor])
}

/**
 * Moves the newt on: its dashes and pauses toward its goal (turning round
 * along its arc), its body laid along its trail, its legs under it — or
 * its way down a burrow, its rest there and its way out; or its fall.
 * @param {Object} inst - Newt
 * @param {number} dt - Seconds to move it by
 * @param {Object} eco - The burrows' world: its time, floors, tremors
 * @param {boolean} seen - Whether it is in sight (its legs are worked out)
 */
export function onUpdate(inst, dt, eco, seen) {
  const floor = eco.floors[inst.floor]
  inst.t += dt
  inst.phase += dt * TAU
  inst.seen = seen
  if (inst.fall.on) fallOn(inst, dt, eco)
  else inst.den >= 0 ? burrow(inst, dt, eco, floor) : run(inst, dt, eco, floor)
  if (inst.fall.on) return layFalling(inst)
  inst.stillFor = inst.speed > 0 ? 0 : inst.stillFor + dt
  const up = inst.stillFor < LIE_AFTER
  inst.rise += ((up ? 1 : 0) - inst.rise) * Math.min(1, (up ? RISE_RATE : LIE_RATE) * dt)
  record(inst)
  lay(inst, eco.floors[inst.floor], seen)
  seen ? carry(inst, dt) : dropLegs(inst)
}

/**
 * It has eaten what it bit: its hunger falls by the meal's worth, and —
 * out on a floor — it stays where it is, eating, as long as that takes.
 * @param {Object} inst - Newt
 * @param {number} worth - 0 … 1
 */
export function feed(inst, worth) {
  inst.hunger = Math.max(0, inst.hunger - worth)
  if (inst.den >= 0) return
  inst.waitFor = EAT_LEAST + EAT * worth
  inst.goal = inst.x
  setState(inst, STATE.EAT)
}

/**
 * The newt it is going for right now (null: none).
 * @param {Object} inst - Newt
 * @returns {Object|null} The other newt
 */
export function rivalOf(inst) {
  return inst.state === STATE.FIGHT ? inst.rival : null
}

/**
 * A fight is over — it bit, or it was bitten: it runs off from the other
 * newt (it fears it for SCATTER s) and leaves fighting be for a while.
 * @param {Object} inst - Newt
 * @param {number} fromX - World X of the other newt
 * @param {Object} eco - The burrows' world (its time, floors)
 */
export function scatter(inst, fromX, eco) {
  inst.rival = null
  inst.fear = SCATTER
  inst.fearX = fromX
  inst.peaceAt = eco.time + PEACE + Math.random() * PEACE_RANGE
  flee(inst, fromX, eco.floors[inst.floor])
}

/**
 * Whether it is out in the cave (not in a burrow).
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isAbout(inst) {
  return inst.live && inst.den < 0
}

/**
 * The burrow it lies in right now, gone all the way in (-1: none, or
 * still on its way in or out).
 * @param {Object} inst - Newt
 * @returns {number} The burrow's index
 */
export function lair(inst) {
  return inst.live && inst.den >= 0 && inst.stage === DEN.REST ? inst.den : -1
}

/**
 * Puts it in a burrow, lying along it with its head in the chamber, to
 * come out later (how a newcomer comes into the burrows: up out of a
 * burrow).
 * @param {Object} inst - Newt
 * @param {Object} eco - The burrows' world
 * @param {number} hole - The burrow's index (one no other newt lies in)
 * @param {number} after - Seconds until it comes out
 */
export function comeUpAt(inst, eco, hole, after) {
  const at = inst.holes[hole]
  inst.den = hole
  inst.floor = at.floor
  inst.x = at.x
  inst.dir = at.side
  inst.denS = at.den.len
  inst.stage = DEN.REST
  inst.emergeAt = eco.time + after
  at.lodger = inst
  setState(inst, STATE.HIDING)
  lieIn(inst, hole)
  lay(inst, eco.floors[inst.floor], false)
}

/**
 * Draws a newt held in the climber's hand: writhing, twisting round its
 * own length, its legs kicking in the air — as hard as it still
 * struggles; limp, hanging down off the hand. Bitten, it shows only what
 * is left of it (eaten from its head end, the hand's grip moved back
 * along it), its end a torn, bleeding wound — where that wound is, is
 * written to spine.woundX / woundY.
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{xs: Float32Array, ys: Float32Array, girth: Float32Array, woundX: number, woundY: number, wound: Object}} spine - Arrays to lay its body in (SPINE points at least) and its wound's (pts, idx, teeth, rim and core colours)
 * @param {boolean} blind - The blind one's picture
 * @param {number} x - World X of the hand's grip
 * @param {number} y - World Y of the hand's grip
 * @param {number} turn - The way its bitten end lies from the grip (rad)
 * @param {number} struggle - How hard it struggles, 0 … 1
 * @param {number} share - How much of it is left, 0 … 1
 * @param {number} grip - Where the hand holds it: its share of what is left, from the tail's tip (0.5: by its middle)
 * @param {number} time - The world's time (s)
 */
export function drawHeld(k, parts, spine, blind, x, y, turn, struggle, share, grip, time) {
  const prefix = blind ? 'blindNewt' : 'newt'
  const body = parts[`${prefix}Body`]
  writhe(spine, x, y, turn, struggle, share, grip, time)
  drawLooseLegs(k, parts, prefix, spine.xs, spine.ys, share, struggle, time, false)
  EcoAtlas.drawStrip(k, body, spine.xs, spine.ys, SPINE, 1, spine.girth, 1, share)
  spine.woundX = spine.xs[SPINE - 1]
  spine.woundY = spine.ys[SPINE - 1]
  share < 1 && drawWound(k, spine, body, share)
}

/**
 * Draws the newt: its far legs, its body laid along its trail, the blind
 * one's gills, its near legs —
 * each leg with its hand on the ground, or on a burrow's floor.
 * @param {Object} inst - Newt
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, k, parts, view) {
  if (!inst.seen || inst.x < view.left - DRAW_PAD || inst.x > view.right + DRAW_PAD || inst.y < view.top - DRAW_PAD || inst.y > view.bottom + DRAW_PAD) return
  if (inst.fall.on) return drawFalling(inst, k, parts)
  drawLeg(inst, k, parts, inst.front, 0, 0, inst.frontSide < 0, true)
  drawLeg(inst, k, parts, inst.hind, 0, 2, inst.hindSide < 0, true)
  EcoAtlas.drawStrip(k, parts[`${inst.prefix}Body`], inst.xs, inst.ys, SPINE, inst.ups)
  inst.blind && drawGills(inst, k, parts)
  drawLeg(inst, k, parts, inst.front, 1, 1, inst.frontSide < 0, false)
  drawLeg(inst, k, parts, inst.hind, 1, 3, inst.hindSide < 0, false)
}
function setState(inst, state) {
  inst.state = state
  inst.t = 0
}
//
// From danger: away from it, for the nearest free burrow of its kind on
// its floor that lies that way, and down it; with none it runs on that
// way (never back past the danger to a burrow behind it) — but driven
// into a corner (less than CORNER px of floor left that way, no burrow
// there) it runs up the wall there, or, with no wall to climb, dashes
// back past the danger.
//
function flee(inst, dangerX, floor) {
  let away = awayFrom(inst, dangerX, floor)
  let hole = nearestHole(inst, away)
  const room = away > 0 ? floor.x2 - inst.x : inst.x - floor.x1
  if (hole < 0 && room < CORNER) {
    if (toWall(inst, floor, away, true)) return inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
    away = -away
    hole = nearestHole(inst, away)
  }
  inst.into = hole
  inst.goal = hole >= 0 ? inst.holes[hole].x : inst.x + away * ROAM
  inst.waitFor = HIDE + Math.random() * HIDE_RANGE
  inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
}
//
// Which way is away from a danger at dangerX: the side it is not on —
// but with the danger right over it (within CLOSE px), on the way it
// already runs from it, or, only just frightened, toward the side with
// more floor (it does not dither under a foot).
//
function awayFrom(inst, dangerX, floor) {
  if (Math.abs(inst.x - dangerX) >= CLOSE) return inst.x >= dangerX ? 1 : -1
  if (inst.state === STATE.FLEE && inst.goal !== inst.x) return inst.goal > inst.x ? 1 : -1
  return floor.x2 - inst.x >= inst.x - floor.x1 ? 1 : -1
}
//
// Another newt near by: going for it already, it keeps on; else now and
// then it goes for it — and else it lets it be for a while. Whether it
// is going for it now.
//
function fightOrLetBe(inst, rival, eco) {
  if (inst.state !== STATE.FIGHT && Math.random() >= FIGHT_CHANCE) {
    inst.peaceAt = eco.time + LET_BE
    return false
  }
  inst.rival = rival
  inst.goal = rival.x
  inst.into = -1
  inst.state === STATE.FIGHT || bolt(inst, STATE.FIGHT)
  return true
}
//
// Off at once, whatever pause it was in: into a state that will not wait.
//
function bolt(inst, state) {
  inst.pause = 0
  inst.dash = 0
  setState(inst, state)
}
//
// Its mouth is on its prey: the bite is the world's to settle (what was
// taken, and what it was worth).
//
function snap(inst, told) {
  inst.bite = told.prey
  inst.biteKind = told.preyKind
  inst.goal = inst.x
}
function hunt(inst, x) {
  inst.goal = x
  inst.into = -1
  inst.state === STATE.HUNT || bolt(inst, STATE.HUNT)
}
//
// After a woodlouse that lies in a burrow: to that burrow and down it
// (what it finds there is the world's to settle).
//
function raid(inst, hole) {
  inst.into = hole
  inst.goal = inst.holes[hole].x
  inst.waitFor = RAID_STAY
  inst.state === STATE.HOME || bolt(inst, STATE.HOME)
}
//
// Toward a spot it only knows something stirred at: at a walk, so as not
// to shake the ground itself, and then waiting there.
//
function stalk(inst, x) {
  inst.goal = x
  inst.into = -1
  inst.state === STATE.WATCH || watch(inst)
}
//
// Its prey is lost: it goes on to where it last knew it and waits.
//
function watch(inst) {
  inst.waitFor = (WATCH + Math.random() * WATCH_RANGE) * (inst.blind ? WATCH_BLIND : 1)
  setState(inst, STATE.WATCH)
}
//
// Tired, to the nearest free burrow on its floor; false when there is
// none.
//
function goHome(inst) {
  const hole = nearestHole(inst, 0)
  if (hole < 0) return false
  inst.into = hole
  inst.goal = inst.holes[hole].x
  inst.waitFor = SLEEP + Math.random() * SLEEP_RANGE
  setState(inst, STATE.HOME)
  return true
}
//
// Nothing presses: once it stands at its goal, on to another spot of its
// floor — or, now and then, down a burrow for a while, or off up a wall.
//
function roam(inst, floor) {
  inst.state === STATE.ROAM || setState(inst, STATE.ROAM)
  if (Math.abs(inst.goal - inst.x) > ARRIVE) return
  if (Math.random() < WANDER_OFF && goHome(inst)) return
  if (Math.random() < WALL_CHANCE && toWall(inst, floor)) return
  inst.goal = Math.max(floor.x1, Math.min(floor.x2, inst.x + (Math.random() - HALF) * 2 * ROAM))
}
//
// The nearest newt burrow on its floor no other newt lies in: to one
// side of it (1 / -1) or on either (0); -1 for none.
//
function nearestHole(inst, side) {
  let best = -1
  for (let i = 0; i < inst.holes.length; i++) {
    const hole = inst.holes[i]
    if (hole.kind !== Burrow.HOLE_KIND.NEWT || hole.floor !== inst.floor || isTaken(inst, i)) continue
    if (side !== 0 && (hole.x - inst.x) * side < 0) continue
    best = best < 0 || Math.abs(hole.x - inst.x) < Math.abs(inst.holes[best].x - inst.x) ? i : best
  }
  return best
}
function isTaken(inst, hole) {
  const at = inst.holes[hole]
  return at.blocked || (Boolean(at.lodger) && at.lodger !== inst)
}
//
// Toward its goal in dashes: still between them (hardly at all while it
// hunts, fights or flees); the other way, it turns round first along its
// arc; at the burrow it makes for, down it — if no other newt has gone
// down it meanwhile. A fast dash shakes the ground.
//
function run(inst, dt, eco, floor) {
  if (inst.run >= 0) return climb(inst, dt, eco, floor)
  const goal = Math.max(floor.x1, Math.min(floor.x2, inst.goal))
  const dx = goal - inst.x
  const base = topSpeed(inst)
  const top = isTurning(inst) ? Math.max(base, TURN_RUSH) : base
  dashes(inst, dt)
  const going = inst.turn.on || (Math.abs(dx) > ARRIVE * HALF && (inst.dash > 0 || isTurning(inst)) && inst.state !== STATE.EAT)
  inst.speed = going ? top : 0
  if (!going) return
  if (inst.turn.on) return turnOnFloor(inst, turnPace(base) * dt, floor)
  const back = Math.sign(dx) !== inst.dir
  if (back && canTurn(inst)) return startTurn(inst, floor)
  const step = back ? top * dt : Math.min(Math.abs(dx), top * dt)
  inst.x = Math.max(floor.x1, Math.min(floor.x2, inst.x + inst.dir * step))
  inst.dist += step
  if (inst.into >= 0 && Math.abs(inst.holes[inst.into].x - inst.x) <= ARRIVE) return isTaken(inst, inst.into) ? missedHole(inst) : goDown(inst, eco)
  if (inst.speed < TREMOR_FROM || eco.time - inst.shookAt < TREMOR_EVERY) return
  inst.shookAt = eco.time
  Sense.shake(eco.tremors, eco.time, inst.x, Habitat.walkY(floor, inst.x), inst.floor, TREMOR, Sense.SRC.NEWT)
}
//
// Its dashes and the pauses between them (hardly any while it hunts,
// fights or flees).
//
function dashes(inst, dt) {
  const keen = inst.state === STATE.HUNT || inst.state === STATE.FLEE || inst.state === STATE.FIGHT
  inst.pause -= dt
  inst.dash -= dt
  if (inst.dash > 0 || inst.pause > 0) return
  inst.dash = DASH + Math.random() * DASH_RANGE
  inst.pause = inst.dash + (keen ? HUNT_PAUSE : PAUSE + Math.random() * PAUSE_RANGE)
}
function topSpeed(inst) {
  if (inst.state === STATE.HUNT || inst.state === STATE.FIGHT) return HUNT
  return inst.state === STATE.FLEE ? FLEE : WALK
}
//
// The burrow it made for has another newt in it: on to the next free
// one that way, or just on.
//
function missedHole(inst) {
  const hole = nearestHole(inst, inst.dir)
  inst.into = hole
  inst.goal = hole >= 0 ? inst.holes[hole].x : inst.x + inst.dir * ROAM
}
//
// A turn round on a floor: its head will swing along half an ellipse,
// `a` px on the way it went (less by a floor's end) and 2 × `b` px
// nearer the eye.
//
function startTurn(inst, floor) {
  const t = inst.turn
  t.on = true
  t.phi = 0
  t.x0 = inst.x
  t.from = inst.dir
  t.z0 = inst.z
  t.a = Math.max(ARC_LEAST, Math.min(TURN.a, t.from > 0 ? floor.x2 - inst.x : inst.x - floor.x1))
  t.b = TURN.b
}
//
// On along the turn's arc by `step` px: the head's place on it, and the
// way it heads once it is past its middle; done, it heads back.
//
function turnOnFloor(inst, step, floor) {
  inst.x = Math.max(floor.x1, Math.min(floor.x2, turnOn(inst, step)))
  inst.dir = inst.turn.phi > Math.PI * HALF ? -inst.turn.from : inst.turn.from
}
//
// The turn's arc, `step` px further: how far from the eye the head is
// now, and where along its way (returned); done once it has come round.
//
function turnOn(inst, step) {
  const t = inst.turn
  t.phi = Math.min(Math.PI, t.phi + step / arcSpeed(t, t.phi))
  inst.z = t.z0 - t.b * (1 - Math.cos(t.phi))
  inst.dist += step
  t.on = t.phi < Math.PI
  t.on || (t.endedAt = inst.dist)
  return t.x0 + t.from * t.a * Math.sin(t.phi)
}
//
// Whether it may turn round again: not before its head has gone TURN_GAP
// px on from its last turn (else one bend would pile on the next — until
// then it runs on a little past where it meant to turn).
//
function canTurn(inst) {
  return inst.dist - inst.turn.endedAt >= TURN_GAP
}
//
// Whether it is turning round: its head on its arc, or its body still
// coming round after it (less than its LENGTH on from where the arc
// ended).
//
function isTurning(inst) {
  return inst.turn.on || inst.dist - inst.turn.endedAt < LENGTH
}
//
// How fast its head swings round a turn's arc: TURN_PACE times its pace,
// never slower than TURN_LEAST px/s — a turn is quick.
//
function turnPace(top) {
  return Math.max(TURN_LEAST, top) * TURN_PACE
}
//
// How far the head goes along an arc for a little more of its angle
// (px per rad: never under ARC_LEAST).
//
function arcSpeed(t, phi) {
  return Math.max(ARC_LEAST, Math.hypot(t.a * Math.cos(phi), t.b * Math.sin(phi)))
}
//
// Off up a wall: from the outline's point by its head (within WALL_FIND
// px of its floor's top there) on along the outline the way it heads (or
// `dir`; `fleeing`: run up there from a danger), as
// far as it means to go — if the way leaves the floor at all on that
// stretch (a wall, a ceiling); false when it does not.
//
function toWall(inst, floor, dir = inst.dir, fleeing = false) {
  const near = Climb.nearest(inst.x, Habitat.topY(floor, inst.x), WALL_FIND)
  if (!near) return false
  const run = inst.outline[near.r]
  const ahead = Surface.sample(run, near.s + WALL_STEP, inst.sp).x
  const way = (ahead - Surface.sample(run, near.s - WALL_STEP, inst.sp).x) * dir >= 0 ? 1 : -1
  const to = reachAlong(run, near.s, way, inst.sp)
  if (to === null) return false
  inst.run = near.r
  inst.runS = near.s
  inst.runWay = way
  inst.runFrom = near.s
  inst.runTo = to
  inst.runBack = false
  inst.runFlee = fleeing
  inst.turn.on = false
  inst.into = -1
  return true
}
//
// How far along the outline from s (its way along it `way`) it will go:
// WALL_GO..+RANGE px, never past an open run's end nor up out of the
// burrows; null when that stretch never leaves the floor or is shorter
// than WALL_LEAST.
//
function reachAlong(run, s, way, p) {
  const want = WALL_GO + Math.random() * WALL_GO_RANGE
  let left = false
  let d = 0
  for (let next = WALL_STEP; next <= want; next += WALL_STEP) {
    const at = s + way * next
    if (!run.closed && (at < 0 || at > run.len)) break
    Surface.sample(run, at, p)
    if (p.y < Layout.PASSAGE_TOP_Y + WALL_TOP) break
    left ||= Math.abs(p.nx) > OFF_FLOOR_NX || p.ny > OFF_FLOOR_NY
    d = next
  }
  return left && d >= WALL_LEAST ? s + way * d : null
}
//
// On a wall or a ceiling: hanging there it may let go; frightened, it
// heads straight back down (at a run: it flees once it is on its floor)
// — unless the danger is nearer its way down than it is: then it runs on
// away from it, as one that ran up there from the danger does.
//
function onWall(inst, dt, eco) {
  if (Math.random() < FALL_CHANCE * dt && hangs(inst) && startFall(inst, eco)) return
  if (inst.fear <= 0 || inst.runFlee) return
  if (isCutOff(inst)) return fleeOnWall(inst, eco)
  if (inst.runBack) return
  inst.runBack = true
  bolt(inst, STATE.FLEE)
}
//
// Whether the face it is on hangs over it (a ceiling, an overhang).
//
function hangs(inst) {
  return onOutline(inst, inst.run, inst.runS).ny > HANG_NY
}
//
// Whether the danger is nearer the spot it went up from than it is.
//
function isCutOff(inst) {
  const down = onOutline(inst, inst.run, inst.runFrom).x
  return Math.abs(inst.fearX - down) < Math.abs(inst.fearX - inst.x)
}
function fleeOnWall(inst, eco) {
  inst.runFlee = true
  inst.runBack = false
  inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
  goFarther(inst, eco)
}
//
// On along the face the way it went up it (as far as it goes, see
// reachAlong); with nowhere farther to go it drops — or, with no floor
// to drop to, heads back down after all.
//
function goFarther(inst, eco) {
  const way = Math.sign(inst.runTo - inst.runFrom) || inst.runWay
  const to = reachAlong(inst.outline[inst.run], inst.runS, way, inst.sp)
  if (to !== null) {
    inst.runTo = to
    return
  }
  startFall(inst, eco) || (inst.runBack = true)
}
//
// Along the outline in dashes toward where it heads (as far as it meant
// to go, then back to where it left its floor), turning round there as
// it turns on a floor; back where it started, it is on its floor again.
//
function climb(inst, dt, eco, floor) {
  const goal = inst.runBack ? inst.runFrom : inst.runTo
  const ds = goal - inst.runS
  const base = topSpeed(inst)
  const top = isTurning(inst) ? Math.max(base, TURN_RUSH) : base
  dashes(inst, dt)
  const going = inst.turn.on || (Math.abs(ds) > ARRIVE * HALF && (inst.dash > 0 || isTurning(inst)))
  inst.speed = going ? top : 0
  if (inst.turn.on) {
    inst.runS = turnOn(inst, turnPace(base) * dt)
    inst.turn.phi > Math.PI * HALF && (inst.runWay = -inst.turn.from)
    return heading(inst)
  }
  if (!going) return Math.abs(ds) <= ARRIVE * HALF && arrived(inst, floor, eco)
  const back = Math.sign(ds) !== inst.runWay
  if (back && canTurn(inst)) return startRunTurn(inst)
  const step = back ? top * dt : Math.min(Math.abs(ds), top * dt)
  inst.runS += inst.runWay * step
  inst.dist += step
  heading(inst)
}
//
// At the far end of its way up there it heads back — run up there from a
// danger: still afraid, it runs on farther (or drops); its fear gone, it
// drops down from there rather than go all the way back toward the
// danger, where it can; back where it started, it steps off onto its
// floor.
//
function arrived(inst, floor, eco) {
  if (inst.runBack) return offWall(inst, floor)
  if (inst.runFlee && inst.fear > 0) return goFarther(inst, eco)
  if (inst.runFlee && startFall(inst, eco)) return
  inst.runBack = true
}
function startRunTurn(inst) {
  const t = inst.turn
  t.on = true
  t.phi = 0
  t.x0 = inst.runS
  t.from = inst.runWay
  t.z0 = inst.z
  t.a = TURN.a
  t.b = TURN.b
}
//
// Which way it heads on the screen as it goes along the outline (kept
// while it goes straight up or down).
//
function heading(inst) {
  Surface.sample(inst.outline[inst.run], inst.runS, inst.sp)
  const tx = inst.sp.tx * inst.runWay
  Math.abs(tx) > SIDE_HOLD && (inst.dir = tx < 0 ? -1 : 1)
}
//
// Back where it left its floor: on it again, headed back the way it came.
//
function offWall(inst, floor) {
  Surface.sample(inst.outline[inst.run], inst.runS, inst.sp)
  inst.x = Math.max(floor.x1, Math.min(floor.x2, inst.sp.x))
  inst.run = -1
  inst.turn.on = false
  inst.goal = inst.x + inst.dir * ARRIVE * 2
}
//
// It lets go: its body as it lies now falls from there toward the floor
// under its middle (false, and it holds on, where there is none to fall
// clear onto).
//
function startFall(inst, eco) {
  const mid = Math.floor(SPINE * HALF)
  const cx = inst.xs[mid]
  const cy = inst.ys[mid]
  const under = floorUnder(eco, cx, cy)
  if (under < 0) return false
  const fall = inst.fall
  fall.on = true
  fall.dy = 0
  fall.vy = 0
  fall.h = Math.max(0, Habitat.walkY(eco.floors[under], cx) - BODY_UP - cy)
  fall.cx = cx
  fall.cy = cy
  fall.floor = under
  fall.dir = Math.sign(inst.xs[SPINE - 1] - inst.xs[0]) || inst.dir
  fall.xs.set(inst.xs)
  fall.ys.set(inst.ys)
  fall.ups.set(inst.ups)
  landPose(inst, eco.floors[under])
  inst.run = -1
  inst.turn.on = false
  inst.speed = 0
  inst.into = -1
  return true
}
//
// The floor right under a point (its line the nearest below it, the
// point within its span) when nothing hard lies between them — the floor's
// index, else -1.
//
function floorUnder(eco, x, y) {
  let best = -1
  let lineY = Infinity
  for (let i = 0; i < eco.floors.length; i++) {
    const f = eco.floors[i]
    if (x < f.x1 || x > f.x2) continue
    const at = Habitat.walkY(f, x)
    if (at < y || at >= lineY) continue
    best = i
    lineY = at
  }
  if (best < 0) return -1
  const hit = Rays.drop(x, y, lineY - y + FALL_CLEAR)
  return hit !== null && hit < lineY - FALL_CLEAR ? -1 : best
}
//
// How it will lie once down: level along its floor's line, its middle
// over the spot it falls to, its head the way it pointed — lying flat
// (BODY_LOW), its tail and head as on a floor.
//
function landPose(inst, floor) {
  const fall = inst.fall
  const step = LENGTH / (SPINE - 1)
  const mid = Math.floor(SPINE * HALF)
  for (let i = 0; i < SPINE; i++) {
    const along = i / (SPINE - 1)
    fall.tx[i] = Math.max(floor.x1, Math.min(floor.x2, fall.cx + (i - mid) * step * fall.dir))
    fall.ty[i] = Habitat.walkY(floor, fall.tx[i]) - BODY_LOW + (1 - along) * TAIL_DOWN - along * along * HEAD_UP
  }
}
function fallOn(inst, dt, eco) {
  const fall = inst.fall
  fall.vy += FALL_G * dt
  fall.dy = Math.min(fall.h, fall.dy + fall.vy * dt)
  fall.dy >= fall.h && land(inst, eco)
}
//
// Its body on the way down: from how it lay as it let go (dropped as far
// as it has fallen) toward how it will lie on its floor, by how far it
// has fallen.
//
function layFalling(inst) {
  const fall = inst.fall
  const u = fall.h > 0 ? fall.dy / fall.h : 1
  const ease = u * u * (3 - 2 * u)
  for (let i = 0; i < SPINE; i++) {
    inst.xs[i] = fall.xs[i] + (fall.tx[i] - fall.xs[i]) * ease
    inst.ys[i] = fall.ys[i] + fall.dy + (fall.ty[i] - fall.ys[i] - fall.dy) * ease
    inst.ups[i] = u < HALF ? fall.ups[i] : fall.dir
  }
  inst.x = inst.xs[SPINE - 1]
  inst.y = inst.ys[SPINE - 1]
}
//
// Down on its floor: lying there, its head where the fall left it, its
// legs to be put down afresh; still a moment, the ground shaken, then
// on (still fleeing, if it was).
//
function land(inst, eco) {
  const fall = inst.fall
  const floor = eco.floors[fall.floor]
  fall.on = false
  inst.floor = fall.floor
  inst.dir = fall.dir
  inst.x = Math.max(floor.x1, Math.min(floor.x2, fall.cx + fall.dir * LENGTH * HALF))
  inst.goal = inst.x
  inst.trail.count = 0
  inst.frontSet = false
  inst.hindSet = false
  inst.dash = 0
  inst.pause = LAND_STILL
  inst.stillFor = LIE_AFTER
  inst.rise = 0
  inst.state === STATE.FLEE || setState(inst, STATE.ROAM)
  Sense.shake(eco.tremors, eco.time, fall.cx, Habitat.walkY(floor, fall.cx), inst.floor, LAND_TREMOR, Sense.SRC.NEWT)
}
function drawFalling(inst, k, parts) {
  drawLooseLegs(k, parts, inst.prefix, inst.xs, inst.ys, 1, FALL_KICK, inst.t, true)
  EcoAtlas.drawStrip(k, parts[`${inst.prefix}Body`], inst.xs, inst.ys, SPINE, inst.ups)
  inst.blind && drawGills(inst, k, parts)
}
//
// Legs hanging loose off a body (of which `share` is left): at its hips
// and shoulders, kicking `kick` hard — straight down (`down`), or out
// across the body.
//
function drawLooseLegs(k, parts, prefix, xs, ys, share, kick, time, down) {
  for (let n = 0; n < HELD_LEGS.length; n++) {
    const at = Math.round(HELD_LEGS[n] / share)
    if (at >= SPINE - 1) continue
    const tx = xs[at + 1] - xs[at - 1]
    const ty = ys[at + 1] - ys[at - 1]
    const swing = Math.sin(time * HELD_KICK_HZ * TAU + n * HELD_STEP * SPINE) * HELD_KICK * kick
    EcoAtlas.drawLooseLeg(k, parts[`${prefix}Thigh${n}`], parts[`${prefix}Shin${n}`], xs[at], ys[at], (down ? DOWN : Math.atan2(tx, -ty)) + swing, HELD_BEND + swing, false)
  }
}
//
// At the mouth of the burrow it made for: head first into it, its body
// to follow from where it lies on the floor; it will stay as long as it
// meant to. The burrow is its own while it is in it.
//
function goDown(inst, eco) {
  const hole = inst.holes[inst.into]
  inst.x = hole.x
  inst.den = inst.into
  inst.into = -1
  inst.denS = 0
  inst.stage = DEN.IN
  inst.rush = inst.state === STATE.FLEE
  inst.emergeAt = eco.time + inst.waitFor
  inst.energy = 1
  inst.speed = 0
  inst.turn.on = false
  hole.lodger = inst
  setState(inst, STATE.HIDING)
}
//
// In a burrow: down its way to the chamber, lying there along it till
// its time is up, then round in the chamber, back up the way and out
// onto the floor (to a side with room for all of it) — waiting under a
// mouth the hero stands over —, on until its tail is clear of the mouth.
//
function burrow(inst, dt, eco, floor) {
  const hole = inst.holes[inst.den]
  const pace = inst.rush && inst.stage === DEN.IN ? DEN_RUSH : DEN_CRAWL
  inst.speed = inst.stage === DEN.REST ? 0 : pace
  if (inst.stage === DEN.IN) {
    const s = Math.min(hole.den.len, inst.denS + pace * dt)
    inst.dist += s - inst.denS
    inst.denS = s
    inst.dir = hole.side
    inst.stage = s >= hole.den.len ? DEN.REST : DEN.IN
  } else if (inst.stage === DEN.REST) {
    eco.time >= inst.emergeAt && turnInChamber(inst, hole)
  } else if (inst.stage === DEN.TURN) {
    const t = inst.turn
    t.phi = Math.min(Math.PI, t.phi + pace * dt / arcSpeed(t, t.phi))
    inst.dist += pace * dt
    inst.denS = hole.den.len + t.a * Math.sin(t.phi)
    inst.z = t.z0 - t.b * (1 - Math.cos(t.phi))
    t.phi >= Math.PI && leave(inst, floor, hole)
  } else {
    const s = Math.min(inst.denS, Math.max(hole.blocked ? MOUTH_WAIT : 0, inst.denS - pace * dt))
    inst.speed = s < inst.denS ? pace : 0
    inst.dist += inst.denS - s
    inst.denS = s
    inst.dir = -hole.side
    s <= 0 && outOnFloor(inst, hole, floor)
  }
}
//
// Its time in the burrow is up: it turns round in the chamber.
//
function turnInChamber(inst, hole) {
  const t = inst.turn
  inst.stage = DEN.TURN
  t.phi = 0
  t.z0 = inst.z
  t.a = DEN_TURN.a
  t.b = DEN_TURN.b
  inst.dir = hole.side
}
//
// Round in the chamber: it heads up the way, and will come out to a side
// of the mouth with room on the floor for all of it (either, where both
// have).
//
function leave(inst, floor, hole) {
  const room = LENGTH + OUT_CLEAR
  const left = hole.x - room >= floor.x1
  const right = hole.x + room <= floor.x2
  inst.stage = DEN.OUT
  inst.denS = hole.den.len
  inst.denSide = left && right ? (Math.random() < HALF ? -1 : 1) : left ? -1 : 1
}
//
// Its head is out of the mouth: it goes on along the floor the way it
// came out until all of it is clear of the burrow, which is then free
// again.
//
function outOnFloor(inst, hole, floor) {
  inst.den = -1
  inst.x = hole.x
  inst.dir = inst.denSide
  inst.goal = Math.max(floor.x1, Math.min(floor.x2, hole.x + inst.denSide * (LENGTH + OUT_CLEAR + ARRIVE)))
  inst.pause = 0
  inst.dash = Infinity
  hole.lodger = null
  inst.waitFor = 0
}
//
// All of it is out on the floor again (in sight it goes on from there,
// headed the way it came out).
//
function comeOut(inst) {
  inst.dash = 0
  inst.fear = 0
  setState(inst, STATE.ROAM)
}
//
// A pair of legs (the far one first).
//
function newLegs(parts, prefix) {
  return Legs.create({ hips: PAIR, thigh: parts[`${prefix}Thigh0`].len, shin: parts[`${prefix}Shin0`].len, stride: STRIDE, lift: LIFT, bend: -1 })
}
//
// Its trail laid afresh: straight back along its floor behind its head
// (a newt just set down).
//
function spread(inst) {
  const trail = inst.trail
  trail.count = 0
  for (let n = Math.ceil(LENGTH / TRAIL_STEP) + 1; n >= 1; n--) push(trail, -1, inst.x - inst.dir * n * TRAIL_STEP, inst.z, inst.dist - n * TRAIL_STEP)
}
//
// Its trail laid afresh lying in a burrow: down its way to its head in
// the chamber, what is left of it back out on the floor past the mouth.
//
function lieIn(inst, hole) {
  const trail = inst.trail
  const at = inst.holes[hole]
  trail.count = 0
  for (let n = Math.ceil(LENGTH / TRAIL_STEP) + 1; n >= 1; n--) {
    const s = inst.denS - n * TRAIL_STEP
    s >= 0 ? push(trail, hole, s, inst.z, inst.dist - n * TRAIL_STEP) : push(trail, -1, at.x + at.side * s, inst.z, inst.dist - n * TRAIL_STEP)
  }
}
//
// The head's place kept on its trail every TRAIL_STEP px it goes.
//
function record(inst) {
  const trail = inst.trail
  const last = trail.count ? trail.dist[trail.head] : -Infinity
  inst.dist - last >= TRAIL_STEP && push(trail, kindOf(inst), valueOf(inst), inst.z, inst.dist)
}
//
// Where its head is, as its trail keeps it: the kind of place (a burrow's
// index, FLOOR, or ON_RUN less the outline's run's index) and how far
// along it.
//
function kindOf(inst) {
  if (inst.run >= 0) return ON_RUN - inst.run
  return inst.den
}
function valueOf(inst) {
  if (inst.run >= 0) return inst.runS
  return inst.den >= 0 ? inst.denS : inst.x
}
function push(trail, den, v, z, dist) {
  trail.head = (trail.head + 1) % TRAIL_MOST
  trail.count = Math.min(TRAIL_MOST, trail.count + 1)
  trail.den[trail.head] = den
  trail.v[trail.head] = v
  trail.z[trail.head] = z
  trail.dist[trail.head] = dist
}
//
// Every point of the body found on the trail, from its head back: its
// place (along a floor, or down a burrow — pden) and how far from the
// eye it lies (pz). Past the oldest place kept, the trail is taken to
// run on straight the way it ran there.
//
function follow(inst) {
  const trail = inst.trail
  const step = LENGTH / (SPINE - 1)
  let n = -1
  let aDen = kindOf(inst)
  let aV = valueOf(inst)
  let aZ = inst.z
  let aDist = inst.dist
  for (let i = SPINE - 1; i >= 0; i--) {
    const want = inst.dist - (SPINE - 1 - i) * step
    let r = (trail.head - n - 1 + TRAIL_MOST) % TRAIL_MOST
    while (n + 1 < trail.count && trail.dist[r] > want) {
      n++
      aDen = trail.den[r]
      aV = trail.v[r]
      aZ = trail.z[r]
      aDist = trail.dist[r]
      r = (trail.head - n - 1 + TRAIL_MOST) % TRAIL_MOST
    }
    if (n + 1 >= trail.count) {
      onPast(inst, i, aDen, aV, aZ, aDist - want, n)
      continue
    }
    const t = aDist > trail.dist[r] ? (aDist - want) / (aDist - trail.dist[r]) : 0
    blend(inst, i, aDen, aV, aZ, trail.den[r], trail.v[r], trail.z[r], Math.min(1, Math.max(0, t)))
  }
}
//
// A body point between two places of the trail: eased between them on
// the same floor, burrow or outline; where one is in a burrow and the
// other is not, at the burrow's mouth; between a floor and the outline,
// both kept, to be eased between where they are (pk2, pv2, pt).
//
function blend(inst, i, aDen, aV, aZ, bDen, bV, bZ, t) {
  inst.pz[i] = aZ + (bZ - aZ) * t
  inst.pk2[i] = NONE
  if (aDen === bDen) {
    inst.pden[i] = aDen
    inst.pv[i] = aV + (bV - aV) * t
    return
  }
  if (aDen >= 0 || bDen >= 0) {
    inst.pden[i] = aDen >= 0 ? aDen : bDen
    inst.pv[i] = 0
    return
  }
  inst.pden[i] = aDen
  inst.pv[i] = aV
  inst.pk2[i] = bDen
  inst.pv2[i] = bV
  inst.pt[i] = t
}
//
// A body point past the oldest place kept, `over` px beyond it: on along
// the way the trail ran there.
//
function onPast(inst, i, den, v, z, over, n) {
  const trail = inst.trail
  const newer = n >= 1 ? trail.v[(trail.head - n + 1 + TRAIL_MOST) % TRAIL_MOST] : v + inst.dir
  const way = Math.sign(newer - v) || inst.dir
  inst.pz[i] = z
  inst.pk2[i] = NONE
  if (den < 0) {
    inst.pden[i] = -1
    inst.pv[i] = v - way * over
    return
  }
  const s = v - over
  inst.pden[i] = s >= 0 ? den : -1
  inst.pv[i] = s >= 0 ? s : inst.holes[den].x + inst.holes[den].side * s
}
//
// Lays the body along its trail: on a floor over the ground under it (its
// tail's end drooping, its head lifted and — standing — nodding, a wave
// down it as it runs; sunk to the mouth of a burrow it is passing into
// or out of), in a burrow DEN_BODY_UP px over the bore's floor, on a
// wall or a ceiling RUN_BODY_UP px off it; each point moved away from
// what it lies on (up, on a floor) by how much farther from the eye than
// its head it lies; then its back is smoothed and held together, and
// which way its back faces is found all along (ups).
//
function lay(inst, floor, seen) {
  const head = SPINE - 1
  const wave = inst.speed > 0 ? WAVE : 0
  const look = inst.speed > 0 || inst.den >= 0 || inst.run >= 0 ? 0 : LOOK * (HALF + HALF * Math.sin(inst.phase * LOOK_HZ))
  follow(inst)
  let mouth = null
  let off = false
  for (let i = 0; i < SPINE; i++) {
    inst.pden[i] >= 0 && (mouth = inst.holes[inst.pden[i]])
    off ||= inst.pden[i] < FLOOR || inst.pk2[i] !== NONE
    placeAt(inst, i, floor)
  }
  feelGround(inst, floor, seen && !mouth && !off)
  for (let i = 0; i < SPINE; i++) {
    inst.fixed[i] || layOnFloor(inst, i, mouth, look, wave)
    inst.xs[i] += inst.pnx[i] * (inst.pz[i] - inst.z)
    inst.ys[i] += inst.pny[i] * (inst.pz[i] - inst.z)
  }
  for (let pass = 0; pass < SMOOTH; pass++) {
    for (let i = 1; i < head; i++) inst.ys[i] = (inst.ys[i - 1] + inst.ys[i] * 2 + inst.ys[i + 1]) * HALF * HALF
  }
  rigidHead(inst)
  holdTogether(inst)
  facing(inst)
  const away = inst.den >= 0 || inst.run >= 0
  away && (inst.x = inst.xs[head])
  inst.y = inst.ys[head]
}
//
// One body point where its place on the trail is: on its floor (its
// height still to come, from the ground), down a burrow, on the outline,
// or between the floor and the outline; and the way that faces away
// from what it lies on (pnx, pny: up, on a floor and in a burrow).
//
function placeAt(inst, i, floor) {
  const kind = inst.pden[i]
  inst.fixed[i] = kind === FLOOR && inst.pk2[i] === NONE ? 0 : 1
  inst.pnx[i] = 0
  inst.pny[i] = -1
  if (kind >= 0) return layInDen(inst, i)
  if (inst.pk2[i] !== NONE) return layBetween(inst, i, floor)
  if (kind === FLOOR) {
    inst.xs[i] = Math.max(floor.x1, Math.min(floor.x2, inst.pv[i]))
    return
  }
  onOutline(inst, ON_RUN - kind, inst.pv[i])
  inst.xs[i] = inst.sp.x + inst.sp.nx * RUN_BODY_UP
  inst.ys[i] = inst.sp.y + inst.sp.ny * RUN_BODY_UP
  inst.pnx[i] = inst.sp.nx
  inst.pny[i] = inst.sp.ny
}
//
// A body point between a place on its floor and one on the outline (or
// two runs of the outline): eased between where the two are.
//
function layBetween(inst, i, floor) {
  const t = inst.pt[i]
  spotOf(inst, inst.pden[i], inst.pv[i], floor)
  const ax = inst.sp.x
  const ay = inst.sp.y
  const anx = inst.sp.nx
  const any = inst.sp.ny
  spotOf(inst, inst.pk2[i], inst.pv2[i], floor)
  inst.xs[i] = ax + (inst.sp.x - ax) * t
  inst.ys[i] = ay + (inst.sp.y - ay) * t
  const nx = anx + (inst.sp.nx - anx) * t
  const ny = any + (inst.sp.ny - any) * t
  const len = Math.hypot(nx, ny) || 1
  inst.pnx[i] = nx / len
  inst.pny[i] = ny / len
}
//
// Where its body lies over a place of the trail, written to inst.sp: on
// a floor over its walking line, on the outline off it.
//
function spotOf(inst, kind, v, floor) {
  if (kind === FLOOR) {
    const x = Math.max(floor.x1, Math.min(floor.x2, v))
    inst.sp.x = x
    inst.sp.y = Habitat.walkY(floor, x) - BODY_UP
    inst.sp.nx = 0
    inst.sp.ny = -1
    return
  }
  onOutline(inst, ON_RUN - kind, v)
  inst.sp.x += inst.sp.nx * RUN_BODY_UP
  inst.sp.y += inst.sp.ny * RUN_BODY_UP
}
function onOutline(inst, run, s) {
  return Surface.sample(inst.outline[run], s, inst.sp)
}
//
// Which side of its spine its back lies on, all along (ups: for its
// strip): the side its point's `away` way (pnx, pny) lies to — kept as
// it was where the spine runs nearly along that way (within SIDE_HOLD),
// so it swaps only once through a turn; over its head, its neck's.
//
function facing(inst) {
  let up = 1
  const neck = SPINE - 1 - HEAD_PTS
  for (let i = 0; i < SPINE; i++) {
    if (i > neck) {
      inst.ups[i] = inst.ups[neck]
      continue
    }
    const a = Math.max(0, i - 1)
    const b = Math.min(SPINE - 1, i + 1)
    const tx = inst.xs[b] - inst.xs[a]
    const ty = inst.ys[b] - inst.ys[a]
    const len = Math.hypot(tx, ty) || 1
    const lean = ty * inst.pnx[i] - tx * inst.pny[i]
    up = Math.abs(lean) > len * SIDE_HOLD || i === 0 ? (lean < 0 ? -1 : 1) : up
    inst.ups[i] = up
  }
}
//
// Its head laid straight: its last HEAD_PTS points on the line from its
// neck the way its head points, a step apart.
//
function rigidHead(inst) {
  const neck = SPINE - 1 - HEAD_PTS
  const step = LENGTH / (SPINE - 1)
  const dx = inst.xs[SPINE - 1] - inst.xs[neck]
  const dy = inst.ys[SPINE - 1] - inst.ys[neck]
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  for (let i = neck + 1; i < SPINE; i++) {
    inst.xs[i] = inst.xs[neck] + dx / len * step * (i - neck)
    inst.ys[i] = inst.ys[neck] + dy / len * step * (i - neck)
  }
}
//
// No piece of its body drawn out: from its head back, a point farther
// than MAX_STRETCH of a step from the one before it is drawn in to that.
//
function holdTogether(inst) {
  const most = LENGTH / (SPINE - 1) * MAX_STRETCH
  for (let i = SPINE - 2; i >= 0; i--) {
    const dx = inst.xs[i] - inst.xs[i + 1]
    const dy = inst.ys[i] - inst.ys[i + 1]
    const d = Math.hypot(dx, dy)
    if (d <= most) continue
    inst.xs[i] = inst.xs[i + 1] + dx * most / d
    inst.ys[i] = inst.ys[i + 1] + dy * most / d
  }
}
//
// A point of it on the floor: over the ground there by what that part
// of the body is held at, less by a burrow's mouth it passes through.
//
function layOnFloor(inst, i, mouth, look, wave) {
  const along = i / (SPINE - 1)
  const up = BODY_LOW + (BODY_HIGH - BODY_LOW) * inst.rise - (1 - along) * TAIL_DOWN + along * along * (HEAD_UP + look)
  const sink = mouth ? Math.min(1, Math.abs(inst.xs[i] - mouth.x) / MOUTH_BLEND) : 1
  inst.ys[i] = inst.ground[i] - up * sink + Math.sin(inst.phase * WAVE_HZ - i * WAVE_STEP) * wave * sink
}
//
// A point of it down a burrow's way: DEN_BODY_UP px over the bore's
// floor (the wall that lies under the way there).
//
function layInDen(inst, i) {
  const hole = inst.holes[inst.pden[i]]
  const s = inst.pv[i]
  wayPoint(hole, s + DEN_AHEAD, inst.q)
  wayPoint(hole, s - DEN_AHEAD, inst.p)
  const tx = inst.q.x - inst.p.x
  const ty = inst.q.y - inst.p.y
  const len = Math.hypot(tx, ty) || 1
  const down = tx >= 0 ? 1 : -1
  const off = Burrow.floorAt(hole, s) - DEN_BODY_UP
  wayPoint(hole, s, inst.p)
  inst.xs[i] = inst.p.x - ty / len * down * off
  inst.ys[i] = inst.p.y + tx / len * down * off
}
//
// A point `s` px down a burrow's way — past the chamber's middle (where
// its way ends) on straight into the chamber, as far as it turns round.
//
function wayPoint(hole, s, out) {
  const den = hole.den
  const last = den.xs.length - 1
  Burrow.pointOn(den, s, out)
  if (s <= den.len) return out
  const tx = den.xs[last] - den.xs[last - 1]
  const ty = den.ys[last] - den.ys[last - 1]
  const len = Math.hypot(tx, ty) || 1
  out.x += tx / len * (s - den.len)
  out.y += ty / len * (s - den.len)
  return out
}
//
// The ground under every point of the body on the floor: in sight and
// all of it out there, felt by a ray at every RAY_EVERY-th point (and its
// head's) and laid evenly between them; else read off the floor's own
// line.
//
function feelGround(inst, floor, rays) {
  if (!rays) {
    for (let i = 0; i < SPINE; i++) inst.ground[i] = inst.fixed[i] ? 0 : Habitat.walkY(floor, inst.xs[i])
    return
  }
  let from = -1
  for (let i = 0; i < SPINE; i++) {
    if (i % RAY_EVERY && i < SPINE - 1) continue
    inst.ground[i] = Rays.down(inst.xs[i], Habitat.walkY(floor, inst.xs[i]) - BODY_UP) ?? Habitat.walkY(floor, inst.xs[i])
    for (let j = from + 1; j < i && from >= 0; j++) inst.ground[j] = inst.ground[from] + (inst.ground[i] - inst.ground[from]) * (j - from) / (i - from)
    from = i
  }
}
//
// The legs under shoulder and hip of a body in sight: on the floor they
// feel the ground with rays, drawn as far from the eye as that part of
// it lies; in a burrow they step along its floor, crouched, their feet
// splayed along the body. Out of a burrow and at the end of the way it
// went to come clear of it, it is out.
//
function carry(inst, dt) {
  inst.frontSide = setPose(inst, SHOULDER, DEN_REACH)
  inst.frontSet ? Legs.onUpdate(inst.front, inst.pose, dt) : Legs.place(inst.front, inst.pose)
  inst.hindSide = setPose(inst, HIP, -DEN_REACH)
  inst.hindSet ? Legs.onUpdate(inst.hind, inst.pose, dt) : Legs.place(inst.hind, inst.pose)
  inst.frontSet = true
  inst.hindSet = true
  clearOfMouth(inst)
}
function dropLegs(inst) {
  inst.frontSet = false
  inst.hindSet = false
  clearOfMouth(inst)
}
function clearOfMouth(inst) {
  inst.state === STATE.HIDING && inst.den < 0 && Math.abs(inst.goal - inst.x) <= ARRIVE && comeOut(inst)
}
//
// The body at a pair of legs (the spine's point `at`), for those legs:
// where it is, the way it runs there and the side its feet go to (toward
// what it lies on); in a burrow how low its feet rest and how far along
// the body (`reach`), on a wall or a ceiling how far off it; returns
// that side (the legs' pictures are turned with it).
//
function setPose(inst, at, reach) {
  const pose = inst.pose
  const dx = inst.xs[at + 1] - inst.xs[at - 1]
  const dy = inst.ys[at + 1] - inst.ys[at - 1]
  const len = Math.hypot(dx, dy) || 1
  const legs = inst.front
  const inDen = inst.pden[at] >= 0
  const onFloor = !inst.fixed[at]
  pose.x = inst.xs[at]
  pose.y = inst.ys[at]
  pose.fx = len > 1 ? dx / len : inst.dir
  pose.fy = len > 1 ? dy / len : 0
  pose.side = pose.fy * inst.pnx[at] - pose.fx * inst.pny[at] >= 0 ? 1 : -1
  pose.speed = inst.speed
  pose.rays = onFloor
  pose.drop = dropOf(inDen, onFloor, legs)
  pose.reach = inDen ? reach : undefined
  pose.up = onFloor ? inst.pz[at] - inst.z : 0
  return pose.side
}
//
// How far under its hips its feet rest: crouched in a burrow, as far as
// its body lies off a wall or a ceiling, as it stands on a floor.
//
function dropOf(inDen, onFloor, legs) {
  if (inDen) return (DEN_BODY_UP - PAIR[0][1]) / (legs.thigh + legs.shin)
  return onFloor ? undefined : (RUN_BODY_UP - PAIR[0][1]) / (legs.thigh + legs.shin)
}
function drawLeg(inst, k, parts, legs, i, n, mirrored, far) {
  EcoAtlas.drawLimb(k, parts[`${inst.prefix}Thigh${n}`], legs.hx[i], legs.hy[i], legs.kx[i], legs.ky[i], mirrored, far)
  EcoAtlas.drawLimb(k, parts[`${inst.prefix}Shin${n}`], legs.kx[i], legs.ky[i], legs.fx[i], legs.fy[i], mirrored, far)
  EcoAtlas.drawPart(k, parts[`${inst.prefix}Hand${n}`], legs.fx[i], legs.fy[i], 0, mirrored, 1, 1, far)
}
//
// A held newt's body: from the hand's grip at (x, y) — `grip` of the way
// from its tail's tip to its bitten end — out to both its ends (the
// bitten end the way `turn` points), each piece turned from the one
// before by how the body bends there now
// (a wave running down it, a coil of the whole, a thrash) — the more the
// harder it struggles — and, the less it struggles, the more each half
// hangs straight down; how thick it shows at each point as it twists.
//
function writhe(spine, x, y, turn, struggle, share, grip, time) {
  const step = LENGTH * share / (SPINE - 1)
  const mid = (SPINE - 1) * HALF
  const at = grip * (SPINE - 1)
  const first = Math.floor(at)
  const droop = HELD_DROOP * (1 - struggle)
  const thrash = Math.pow(Math.max(0, Math.sin(time * HELD_THRASH_HZ * TAU)), HELD_THRASH_SHARP)
  let way = turn
  let px = x
  let py = y
  for (let i = first + 1; i < SPINE; i++) {
    const d = i === first + 1 ? (i - at) * step : step
    way += bendAt(i, struggle, thrash, time) * d
    const toward = towardDown(way, droop * Math.min(1, (i - at) / mid))
    px += Math.cos(toward) * d
    py += Math.sin(toward) * d
    spine.xs[i] = px
    spine.ys[i] = py
  }
  way = turn + Math.PI
  px = x
  py = y
  for (let j = first; j >= 0; j--) {
    const d = j === first ? (at - j) * step : step
    way -= bendAt(j, struggle, thrash, time) * d
    const away = towardDown(way, droop * Math.min(1, (at - j) / mid))
    px += Math.cos(away) * d
    py += Math.sin(away) * d
    spine.xs[j] = px
    spine.ys[j] = py
  }
  for (let i = 0; i < SPINE; i++) {
    const roll = Math.max(0, Math.sin(time * HELD_TWIST_HZ * TAU + i / (SPINE - 1) * Math.PI))
    spine.girth[i] = 1 - HELD_TWIST * struggle * roll * roll
  }
}
//
// The torn end of a bitten newt: its shreds laid anew when a bite has
// left less of it, then the dark blood round them and the raw flesh in
// their middle, over the cut.
//
function drawWound(k, spine, body, share) {
  const wound = spine.wound
  const last = SPINE - 1
  const px = spine.xs[last]
  const py = spine.ys[last]
  const dx = px - spine.xs[last - 1]
  const dy = py - spine.ys[last - 1]
  const len = Math.hypot(dx, dy) || 1
  const half = body.h * HELD_WOUND * HALF * spine.girth[last]
  wound.share === share || tearAnew(wound, share)
  tear(k, wound, px, py, dx / len, dy / len, half, WOUND_TOOTH, wound.rim)
  tear(k, wound, px, py, dx / len, dy / len, half * WOUND_CORE, WOUND_TOOTH * WOUND_CORE, wound.core)
}
function tearAnew(wound, share) {
  const rng = createSeededRandom(Math.round(share * WOUND_SEED))
  wound.share = share
  for (let n = 0; n < WOUND_TEETH; n++) {
    wound.teeth[n * 2] = (rng() - HALF) * WOUND_SKEW
    wound.teeth[n * 2 + 1] = WOUND_SHORT + (1 - WOUND_SHORT) * rng()
  }
}
//
// One layer of the wound: a band across the cut, from WOUND_BACK px
// inside the body, and the shreds standing out of it along the way the
// body runs (tx, ty) — each a triangle from two notches on the cut to its
// tip.
//
function tear(k, wound, px, py, tx, ty, half, tooth, color) {
  const nx = -ty
  const ny = tx
  const tips = WOUND_TEETH + 3
  wound.pts.length = 0
  wound.idx.length = 0
  pushPt(k, wound, px - tx * WOUND_BACK + nx * half, py - ty * WOUND_BACK + ny * half)
  pushPt(k, wound, px - tx * WOUND_BACK - nx * half, py - ty * WOUND_BACK - ny * half)
  for (let n = 0; n <= WOUND_TEETH; n++) {
    const across = half * (1 - 2 * n / WOUND_TEETH)
    pushPt(k, wound, px + nx * across, py + ny * across)
  }
  for (let n = 0; n < WOUND_TEETH; n++) {
    const across = half * (1 - 2 * (n + HALF + wound.teeth[n * 2]) / WOUND_TEETH)
    const out = tooth * wound.teeth[n * 2 + 1]
    pushPt(k, wound, px + tx * out + nx * across, py + ty * out + ny * across)
    wound.idx.push(n + 2, tips + n, n + 3)
  }
  wound.idx.push(0, 2, tips - 1, 0, tips - 1, 1)
  k.drawPolygon({ pts: wound.pts, indices: wound.idx, color })
}
function pushPt(k, wound, x, y) {
  const at = wound.pts.length
  wound.pool[at] ??= { x: 0, y: 0 }
  wound.pool[at].x = x
  wound.pool[at].y = y
  wound.pts.push(wound.pool[at])
}
//
// How the held body bends at its point i now (rad per px).
//
function bendAt(i, struggle, thrash, time) {
  const u = i / (SPINE - 1)
  const wave = HELD_WAVE * Math.sin(time * HELD_WAVE_HZ * TAU - u * HELD_WAVE_LONG * TAU)
  const coil = HELD_COIL * Math.sin(time * HELD_COIL_HZ * TAU)
  return struggle * (wave + coil + HELD_THRASH * thrash * Math.sin(u * TAU))
}
//
// A way turned toward straight down by `share` (the shorter way round).
//
function towardDown(angle, share) {
  const off = Math.atan2(Math.sin(DOWN - angle), Math.cos(DOWN - angle))
  return angle + off * Math.min(1, share)
}
//
// The blind newt's gills on its neck, lying back toward its tail along
// its spine there (the picture's plume runs to its left: mirrored when
// the tail lies to the right), fanned a little up off that line, waving
// slowly.
//
function drawGills(inst, k, parts) {
  const x = inst.xs[GILL_AT]
  const y = inst.ys[GILL_AT]
  const bx = inst.xs[GILL_AT - GILL_SPAN] - inst.xs[GILL_AT + GILL_SPAN]
  const by = inst.ys[GILL_AT - GILL_SPAN] - inst.ys[GILL_AT + GILL_SPAN]
  const folded = Math.hypot(bx, by) < 1
  const mirrored = folded ? inst.dir < 0 : bx > 0
  const back = folded ? 0 : Math.atan2(by, mirrored ? bx : -bx) * (mirrored ? 1 : -1)
  for (let i = 0; i < GILLS; i++) {
    const lift = GILL_TURN + i * GILL_FAN + Math.sin(inst.phase * GILL_HZ + i) * GILL_WAVE
    EcoAtlas.drawPart(k, parts[`blindNewtGill${i}`], x, y, back + lift * (mirrored ? -1 : 1), mirrored)
  }
}
