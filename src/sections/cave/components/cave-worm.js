import * as Burrow from '../utils/cave-burrow.js'
import * as EcoAtlas from '../utils/cave-eco-atlas.js'
import * as Habitat from '../utils/cave-habitat.js'
import * as Sense from '../utils/cave-eco-sense.js'
//
// The earthworms of the burrows (cave-eco.js): each lives in one net of
// tunnels (cave-burrow.js) and goes only by its ways — from chamber to
// chamber eating what the damp soil holds, now and then up to a mouth and
// out onto the floor to feed on what lies there, back down at the first
// tremor. A worm is its head's way: the last TRACK points its head has
// passed (TRACK_STEP px apart, each with the way it lay on and where on
// it; `head` counts them all, the ring keeps the last TRACK ever laid,
// `laid` the last of those: having drawn back, its head is behind it, and it
// draws back no farther than its tail's points are still kept), and the
// stretch of them its body lies on —
// BODY px from its head back. It moves by pushing its head on (new
// points) or by drawing back along its own body (`back`: how many points
// its head has given up) — it never turns round in a tunnel to flee.
// Once it has drawn back out of sight it takes the spot its head is at
// as its place, and goes on from there.
// It pushes on in waves (PULSE_HZ: its head's speed swings between
// PULSE_LOW of it and all of it), its rings swelling along it as it goes.
// Its energy (0 … 1) falls by BURN a second; a net's organic matter
// feeds it as it crawls (cave-eco.js keeps it and lets it grow back);
// with little of that left, or hungry, it goes out more often. Out on the
// floor it lies LINGER..+RANGE s (feeding there falls on cave-eco.js).
// Working within SHALLOW px of the soil's top it gives itself away by a
// faint tremor (TREMOR, no oftener than every TREMOR_EVERY s). A tremor
// it feels (not a worm's) at least FEAR strong — or anything big right by
// its bare body — sends it back in at FLEE px/s and keeps it down for
// HIDE..+RANGE s.
// Lying out it is eaten (cave-eco.js: a newt tears it, a woodlouse
// nibbles at it) from its head's end back: `left` of its length is left, its
// front end torn there. Seized, it cannot draw back for HOLD s: it writhes
// (its front lifted up to WRITHE px, WRITHE_HZ rad/s), its end drawn up to
// the jaws pulling at it (all the way at PULL_FULL of their pull). Bitten down to LAST of it, the rest
// is drawn out of the hole and gone with that bite. Let go, it draws back
// in, and down in its tunnels it grows whole again (HEAL of it a second).
//
const STATE = { REST: 0, CRAWL: 1, OUT: 2, LINGER: 3, BACK: 4 }
const TRACK = 256
const TRACK_STEP = 2.5
const BODY = 56
const BODY_POINTS = 12
const SPEED = 9
const FLEE = 46
const PULSE_HZ = 0.8
const PULSE_LOW = 0.3
const BURN = 0.006
const OUT_CHANCE = 0.22
const OUT_HUNGRY = 0.45
const SCARCE = 0.3
const REST = 2
const REST_RANGE = 6
const LINGER = 6
const LINGER_RANGE = 9
const HIDE = 5
const HIDE_RANGE = 6
const SHALLOW = 34
const TREMOR = 0.4
const TREMOR_EVERY = 0.7
const FEAR = 0.2
const BARE_SHARE = 0.25
const OUT_SHARE = 0.65
const SWELL = 0.16
const SWELL_HZ = 0.8
const SWELL_WAVES = 2.2
const DRAW_PAD = 70
const HOLD = 3.5
const WRITHE = 5
const WRITHE_HZ = 13
const WRITHE_WAVE = 5
const PULL_FULL = 0.3
const LAST = 0.3
const HEAL = 0.02
const TORN_DEPTH = 3
const BITE_SEED = 997
const PIECE_SWING = 4
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Creates a worm in a net, at one of its chambers, its body drawn out
 * along a tunnel.
 * @param {Object} cfg
 * @param {Object} cfg.net - Its net (Burrow.get().nets)
 * @param {number} cfg.index - That net's place among the nets
 * @param {number} cfg.at - The chamber it starts at (a point of the net)
 * @returns {Object} Worm
 */
export function create(cfg) {
  const net = cfg.net
  const way = net.ways.findIndex(w => (w.a === cfg.at || w.b === cfg.at) && !w.open)
  const inst = {
    live: true,
    net,
    index: cfg.index,
    floor: net.floor,
    way,
    s: net.ways[way].a === cfg.at ? 0 : net.ways[way].len,
    dir: net.ways[way].a === cfg.at ? 1 : -1,
    dest: -1,
    tx: new Float32Array(TRACK),
    ty: new Float32Array(TRACK),
    tw: new Int16Array(TRACK),
    ts: new Float32Array(TRACK),
    td: new Int8Array(TRACK).fill(1),
    head: 0,
    laid: 0,
    acc: 0,
    back: 0,
    state: STATE.REST,
    wait: 0,
    energy: 1 - Math.random() * HALF,
    scared: 0,
    felt: { x: 0, y: 0, power: 0, src: 0 },
    feltAt: 0,
    shookAt: -Infinity,
    phase: Math.random() * TAU,
    left: 1,
    heldFor: 0,
    pull: 0,
    jaws: { x: 0, y: 0 },
    x: 0,
    y: 0,
    bare: 0,
    xs: new Float32Array(BODY_POINTS),
    ys: new Float32Array(BODY_POINTS),
    girth: new Float32Array(BODY_POINTS).fill(1),
    p: { x: 0, y: 0 },
    thinkAt: 0,
    lag: 0
  }
  Burrow.pointOn(net.ways[way], inst.s, inst.p)
  inst.tx.fill(inst.p.x)
  inst.ty.fill(inst.p.y)
  inst.tw.fill(way)
  inst.ts.fill(inst.s)
  inst.x = inst.p.x
  inst.y = inst.p.y
  inst.dest = farChamber(inst)
  orient(inst)
  push(inst, BODY)
  lay(inst)
  return inst
}

/**
 * The worm's slow thoughts: its energy, what it feels of the ground, and
 * what to do next — rest, crawl on to another chamber, go out, come back.
 * @param {Object} inst - Worm
 * @param {number} dt - Seconds since it last thought
 * @param {Object} eco - The burrows' world: its time, its tremors, how much organic matter the worm's net holds (eco.organic, by net)
 * @param {boolean} crowded - Something big is right by its bare body
 */
export function think(inst, dt, eco, crowded) {
  inst.energy = Math.max(0, inst.energy - BURN * dt)
  inst.wait -= dt
  if (inst.heldFor > 0) return
  inst.scared = Math.max(0, inst.scared - dt)
  const shaken = Sense.felt(eco.tremors, eco.time, inst.floor, inst.x, inst.feltAt, FEAR, Sense.SRC.WORM, inst.felt)
  inst.feltAt = eco.time
  if (shaken || crowded) return startle(inst)
  tremble(inst, eco)
  if (inst.state === STATE.BACK || inst.scared > 0 || inst.wait > 0) return
  if (inst.state === STATE.CRAWL || inst.state === STATE.OUT) return
  if (inst.state === STATE.LINGER) {
    inst.state = STATE.BACK
    return
  }
  const eager = inst.energy < OUT_HUNGRY || eco.organic[inst.index] < SCARCE
  inst.dest = Math.random() < (eager ? HALF : OUT_CHANCE) ? outEnd(inst) : farChamber(inst)
  inst.state = inst.net.points[inst.dest].chamber ? STATE.CRAWL : STATE.OUT
  orient(inst)
}

/**
 * Moves the worm on: its head pushed along its way in waves, or its body
 * drawn back; then its body laid along its track.
 * @param {Object} inst - Worm
 * @param {number} dt - Seconds to move it by
 */
export function onUpdate(inst, dt) {
  inst.phase += dt * TAU * PULSE_HZ
  inst.heldFor = Math.max(0, inst.heldFor - dt)
  inst.left = inst.bare > 0 ? inst.left : Math.min(1, inst.left + HEAL * dt)
  if (inst.heldFor > 0) {
    lay(inst)
    writhe(inst)
    return
  }
  if (inst.state === STATE.BACK) drawBack(inst, FLEE * dt)
  else if (inst.state === STATE.CRAWL || inst.state === STATE.OUT) {
    const wave = PULSE_LOW + (1 - PULSE_LOW) * Math.max(0, Math.sin(inst.phase))
    push(inst, SPEED * wave * dt) || arrive(inst)
  }
  lay(inst)
}

/**
 * Whether enough of the worm lies out in the open (BARE_SHARE of it) for
 * a hunter to seize it.
 * @param {Object} inst - Worm
 * @returns {boolean}
 */
export function isBare(inst) {
  return inst.bare >= BARE_SHARE
}

/**
 * Whether it has come out as far as it does (OUT_SHARE of what is left of
 * it lies in the open).
 * @param {Object} inst - Worm
 * @returns {boolean}
 */
export function isOut(inst) {
  return inst.bare >= OUT_SHARE
}

/**
 * The way along the floor the worm's front end points as it lies out.
 * @param {Object} inst - Worm
 * @returns {number} 1 / -1
 */
export function wayOf(inst) {
  return inst.xs[BODY_POINTS - 1] >= inst.xs[BODY_POINTS - 2] ? 1 : -1
}

/**
 * Something has its jaws in the worm: it stays where it lies, writhing.
 * @param {Object} inst - Worm
 */
export function seize(inst) {
  inst.heldFor = HOLD
  inst.state = STATE.LINGER
  inst.wait = 0
}

/**
 * What holds the worm pulls at it.
 * @param {Object} inst - Worm
 * @param {number} share - How hard, 0 … 1
 * @param {{x: number, y: number}} jaws - World point of the jaws
 */
export function tug(inst, share, jaws) {
  inst.pull = share
  inst.jaws.x = jaws.x
  inst.jaws.y = jaws.y
}

/**
 * A piece bitten off the worm's front end; with no more than LAST of it
 * left, all the rest (`left` 0: it is gone).
 * @param {Object} inst - Worm
 * @param {number} share - How much of its whole length
 * @returns {{worm: boolean, from: number, to: number, xs: Float32Array, ys: Float32Array}} The piece: what share of its length (from its tail) it was (see drawPiece)
 */
export function bitten(inst, share) {
  const to = inst.left
  inst.left = to - share <= LAST ? 0 : to - share
  inst.pull = 0
  return { worm: true, from: inst.left, to, xs: new Float32Array(BODY_POINTS), ys: new Float32Array(BODY_POINTS) }
}

/**
 * Draws a piece bitten off a worm, held in jaws at (x, y) by its torn end
 * and hanging down out of them.
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {Object} piece - The piece (bitten)
 * @param {number} x - World X of the jaws
 * @param {number} y - World Y of the jaws
 * @param {number} size - Share of its size, 0 … 1 (less as it is chewed)
 */
export function drawPiece(k, parts, piece, x, y, size) {
  const len = BODY * (piece.to - piece.from) * size
  for (let i = 0; i < BODY_POINTS; i++) {
    const u = i / (BODY_POINTS - 1)
    piece.xs[i] = x + Math.sin(u * Math.PI) * PIECE_SWING * size
    piece.ys[i] = y + u * len
  }
  EcoAtlas.drawStrip(k, parts.wormBody, piece.xs, piece.ys, BODY_POINTS, 1, null, 1, piece.to, null, piece.from, TORN_DEPTH, piece.to < 1 ? TORN_DEPTH : 0, Math.round(piece.from * BITE_SEED))
}

/**
 * Draws the worm along its body's points (only where it is in sight).
 * @param {Object} inst - Worm
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, k, parts, view) {
  if (inst.x < view.left - DRAW_PAD || inst.x > view.right + DRAW_PAD || inst.y < view.top - DRAW_PAD || inst.y > view.bottom + DRAW_PAD) return
  for (let i = 0; i < BODY_POINTS; i++) inst.girth[i] = 1 + SWELL * Math.sin(inst.phase * SWELL_HZ / PULSE_HZ - i / BODY_POINTS * TAU * SWELL_WAVES)
  EcoAtlas.drawStrip(k, parts.wormBody, inst.xs, inst.ys, BODY_POINTS, 1, inst.girth, 1, inst.left, null, 0, 0, inst.left < 1 ? TORN_DEPTH : 0, Math.round(inst.left * BITE_SEED))
}
//
// Seized, its bare front heaves up and down in waves, and is drawn up to
// the jaws that pull at it — the more the nearer its end.
//
function writhe(inst) {
  const last = BODY_POINTS - 1
  const drawn = Math.min(1, inst.pull / PULL_FULL)
  const toX = (inst.jaws.x - inst.xs[last]) * drawn
  const toY = (inst.jaws.y - inst.ys[last]) * drawn
  for (let i = 0; i < BODY_POINTS; i++) {
    const u = Math.max(0, 1 - (1 - i / (BODY_POINTS - 1)) / Math.max(BARE_SHARE, inst.bare))
    inst.xs[i] += toX * u * u
    inst.ys[i] += toY * u * u - u * (1 - drawn * u) * WRITHE * (HALF + HALF * Math.sin(inst.phase * WRITHE_HZ / (TAU * PULSE_HZ) - u * WRITHE_WAVE))
  }
}
//
// Something shook the ground, or came right up to it: back in, and down
// for a while.
//
function startle(inst) {
  inst.scared = HIDE + Math.random() * HIDE_RANGE
  inst.wait = inst.scared
  inst.state = inst.bare > 0 || inst.state === STATE.OUT || inst.state === STATE.LINGER ? STATE.BACK : STATE.REST
}
//
// Working near the soil's top it gives itself away.
//
function tremble(inst, eco) {
  const moving = inst.state === STATE.CRAWL || inst.state === STATE.OUT || inst.state === STATE.BACK
  const top = Habitat.topY(eco.floors[inst.floor], inst.x)
  if (!moving || inst.y - top > SHALLOW || eco.time - inst.shookAt < TREMOR_EVERY) return
  inst.shookAt = eco.time
  Sense.shake(eco.tremors, eco.time, inst.x, top, inst.floor, TREMOR, Sense.SRC.WORM)
}
//
// Its head turned, on the way it lies on, toward the end its goal is
// reached from: the end from which the first way toward the goal is not
// this one again.
//
function orient(inst) {
  const way = inst.net.ways[inst.way]
  const hops = inst.net.hops
  if (inst.dest === way.b || hops[way.a][inst.dest] === inst.way) inst.dir = 1
  else if (inst.dest === way.a || hops[way.b][inst.dest] === inst.way) inst.dir = -1
}
//
// A chamber of its net away from where it is (at least half its body
// off), picked at random.
//
function farChamber(inst) {
  const points = inst.net.points
  for (let n = 0; n < points.length; n++) {
    const i = Math.floor(Math.random() * points.length)
    if (points[i].chamber && Math.abs(points[i].x - inst.x) > BODY * HALF) return i
  }
  return points.findIndex(p => p.chamber)
}
//
// The far end of one of its net's stretches of open floor (a net with no
// mouth: a chamber of it instead).
//
function outEnd(inst) {
  const outs = inst.net.ways.filter(way => way.open)
  return outs.length ? outs[Math.floor(Math.random() * outs.length)].b : farChamber(inst)
}
//
// The head pushed on by `d` px along its way toward its goal: what it
// gave up drawing back is taken first, then new points are laid. False
// once it is at its goal.
//
function push(inst, d) {
  const again = Math.min(inst.back, d / TRACK_STEP)
  inst.back -= again
  inst.acc += d - again * TRACK_STEP
  while (inst.acc >= TRACK_STEP) {
    inst.acc -= TRACK_STEP
    if (!stepOn(inst)) return false
  }
  return true
}
//
// One more point of the track: TRACK_STEP px on along the way; at its end
// on into the next way toward the goal. False at the goal.
//
function stepOn(inst) {
  let way = inst.net.ways[inst.way]
  inst.s += inst.dir * TRACK_STEP
  if (inst.s < 0 || inst.s > way.len) {
    const at = inst.dir > 0 ? way.b : way.a
    const next = inst.dest >= 0 ? inst.net.hops[at][inst.dest] : -1
    if (next < 0) {
      inst.s = Math.max(0, Math.min(way.len, inst.s))
      inst.acc = 0
      return false
    }
    inst.way = next
    way = inst.net.ways[next]
    inst.dir = way.a === at ? 1 : -1
    inst.s = way.a === at ? 0 : way.len
  }
  inst.head++
  inst.laid = Math.max(inst.laid, inst.head)
  const i = inst.head % TRACK
  Burrow.pointOn(way, inst.s, inst.p)
  inst.tx[i] = inst.p.x
  inst.ty[i] = inst.p.y
  inst.tw[i] = inst.way
  inst.ts[i] = inst.s
  inst.td[i] = inst.dir
  return true
}
//
// At its goal: a chamber — it rests there; the open floor — it lies out
// a while.
//
function arrive(inst) {
  const out = inst.state === STATE.OUT
  inst.state = out ? STATE.LINGER : STATE.REST
  inst.wait = out ? LINGER + Math.random() * LINGER_RANGE : REST + Math.random() * REST_RANGE
}
//
// The body drawn back along itself by `d` px; once none of it is out in
// the open any more (or it has no more track to give up) the spot its
// head has come to is its place — it rests there.
//
function drawBack(inst, d) {
  const kept = inst.head - Math.max(0, inst.laid - TRACK + 1)
  const most = Math.max(0, kept - Math.ceil(BODY / TRACK_STEP) - 2)
  inst.back = Math.min(most, inst.back + d / TRACK_STEP)
  if (inst.bare > 0 && inst.back < most) return
  inst.head -= Math.round(inst.back)
  const at = inst.head % TRACK
  inst.back = 0
  inst.acc = 0
  inst.way = inst.tw[at]
  inst.s = inst.ts[at]
  inst.dir = inst.td[at]
  inst.dest = -1
  inst.state = STATE.REST
}
//
// The body's points along the track from the head back (past the last
// point laid, on toward where the head is right now), and how much of it
// lies on open floor — of what is left of it (`left`), its front gone.
//
function lay(inst) {
  const way = inst.net.ways[inst.way]
  const lead = inst.head - inst.back + inst.acc / TRACK_STEP
  let bare = 0
  Burrow.pointOn(way, inst.s + inst.dir * inst.acc, inst.p)
  for (let i = 0; i < BODY_POINTS; i++) {
    const at = lead - (1 - i / (BODY_POINTS - 1) * inst.left) * BODY / TRACK_STEP
    const n = Math.min(inst.head, Math.floor(at))
    const a = ((n % TRACK) + TRACK) % TRACK
    const live = n === inst.head
    const bx = live ? inst.p.x : inst.tx[(a + 1) % TRACK]
    const by = live ? inst.p.y : inst.ty[(a + 1) % TRACK]
    inst.xs[i] = inst.tx[a] + (bx - inst.tx[a]) * (at - n)
    inst.ys[i] = inst.ty[a] + (by - inst.ty[a]) * (at - n)
    bare += inst.net.ways[inst.tw[a]].open ? 1 : 0
  }
  inst.bare = bare / BODY_POINTS
  inst.x = inst.xs[BODY_POINTS - 1]
  inst.y = inst.ys[BODY_POINTS - 1]
}
