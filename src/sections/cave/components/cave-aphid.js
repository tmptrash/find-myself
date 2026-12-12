import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Climb from '../utils/cave-eco-climb.js'
import * as EcoAtlas from '../utils/cave-eco-atlas.js'
import * as Habitat from '../utils/cave-habitat.js'
import * as Layout from '../utils/cave-layout.js'
import * as Legs from '../utils/cave-eco-legs.js'
import * as Platform from '../utils/cave-platform.js'
import * as Plants from '../utils/cave-plants.js'
//
// The aphids of the burrows (cave-eco.js), the glowing ones: it lives on a plant, creeps very
// slowly from one spot of it to the next and sits there feeding; once
// its plant is eaten bare it climbs down, walks along the floor to a
// richer one near by and climbs that. Everything else in the burrows
// eats it; it only keeps still while something big is close.
// A plant that can carry aphids is a host: an upright plant of the cave
// at least HOST_MIN_H px tall, standing on one of the burrows' floors.
// Its spots are found on its own picture: up to SPOTS points of its
// leaves and stems at least SPOT_GAP px apart (SPOT_TRIES tries, never
// in its top SPOT_TOP share or its bottom SPOT_EDGE share, the more of
// them the higher up: SPOT_HIGH), and its foot on the floor (spot 0). Two spots are linked when the straight way between them
// stays on the plant (LINK_CHECKS points of it); the foot is linked to
// the FOOT_LINKS lowest. A spot the foot cannot be reached from is
// dropped. An aphid only ever goes along links; `parent` is each spot's
// next one down toward the foot.
// A host's food (0 … 1) is eaten by those that sit on it and grows back
// slowly (cave-eco.js). An aphid's energy (0 … 1) falls by BURN a
// second and rises as it feeds. It sits FEED_TIME..+RANGE s at a spot,
// then creeps on (CREEP px/s); from a host with less than LEAVE_FOOD it
// goes to the nearest one on its floor within HOST_REACH px that has at
// least ENTER_FOOD and the fewest sitters (WALK px/s on the floor).
// Something big right by it (cave-eco.js tells it so) keeps it still for
// FREEZE s.
// Little by little they creep down to that eye: now and then (DRIFT_CHANCE
// of the times it moves on) one goes on to the nearest plant on its floor
// on the eye's side of it (within HOST_REACH px; more than DRIFT_SHORT px
// short of the eye, out of its reach), rich or not. A plant past that eye
// is never one it moves to as it feeds (nor after a throw): only a try to
// get by it (below) goes there — while the way past it is barred
// (cfg.way: its `open` set once the eye is blind). The way open, every one
// still on the eye's near side leaves its plant at once and runs (RUSH
// times its pace) to the glade past the eye — a plant on its floor between
// GLADE_IN px past it and a little past the corridor's left thorn
// shooter (Layout.APHID_REACH_X: DRIFT_PAST px past it), the one
// farthest from every plant an aphid is on there and from the eye itself
// (so they spread along all of it, not crowd by the eye: the first goes
// all the way to the left thorn shooter, the next half way, and so on —
// counted from the glade's far end instead, none ever came to that
// shooter) — and from then
// on they creep on down past it as they will, DRIFT_PAST px past it at the
// most, and feed there, never coming back by it — but the last `way.keep`
// on the eye's near side (`way.home` of them there now, told by
// cave-eco.js) never leave it: the chamber keeps a little light.
// Now and then (PROBE_CHANCE of the times it moves on), one living within
// PROBE_REACH px right of the chamber's guarding stalk-eye
// (Layout.GUARD_EYE_X) tries to get by it: it sets off for the plant on
// its floor past the eye nearest to it (PROBE_PAST px past it at least),
// up over the eye's mound — and is caught and thrown back (its fence then
// keeps it from trying again for FENCE_TIME..+RANGE s: they try again and
// again); the eye busy, it turns back at its foot (see BAR): while the way
// is shut none gets by.
// Now and then (PERCH_CHANCE of the times it moves on) it leaves its
// plant for a perch on its floor within PERCH_REACH px — a host with no
// food (perch: it creeps on up it without a stop to its highest spot,
// sits there as long as on a plant, and leaves it for a plant as from a
// plant eaten bare): the top of a big stone lying on the floor (its
// picture's top read off as the stone is painted, a spot every
// STONE_GAP px of it, STONE_EDGE of its width kept off either end, its
// foot STONE_FOOT px out from its left side), or a wall's face where a
// floor runs into it — not high: WALL_SPOTS px up it (cave-eco-climb.js),
// its body WALL_OFF px off the face, standing on it (tilted up to
// WALL_TILT, not TILT_MAX).
// A stalk-eye that guards a way (cave-level.js) takes one walking on the
// floor toward a host past it (isGoingPast): held in its coil it hangs
// still (seize); let go (toss) it is thrown TOSS_X..+TOSS_X_RANGE px/s
// back the way it came and TOSS_UP px/s up, falls (TOSS_G px/s²)
// tumbling (TUMBLE rad/s) — moved in steps of at most FLY_STEP s (out of
// sight it is moved seldom and far) — and, down on its floor again, walks
// to the nearest plant on that side of the eye (one with LEAVE_FOOD at
// least, else any). For a while it does not go past that eye again (its
// fence: no host beyond it is its way, FENCE_TIME..+RANGE s).
// Nor does it walk through the pool in the chamber's pocket
// (Habitat.poolSpan): a host it could get to only by wading it (its foot
// beyond the water, or within POOL_SHORE px of it) is never its way.
//
const POOL_SHORE = 6
const STATE = { FEED: 0, CREEP: 1, WALK: 2, FLY: 3 }
const HOST_MIN_H = 13
const HOST_FLOOR_REACH = 30
const HOST_SEED = 5100
const SPOTS = 6
const SPOT_TRIES = 70
const SPOT_GAP = 6
const SPOT_EDGE = 0.1
const SPOT_TOP = 0.03
const SPOT_HIGH = 2
const LINK_CHECKS = 4
const FOOT_LINKS = 2
const SOLID_ALPHA = 128
const RGBA = 4
const BURN = 0.012
const EAT = 0.004
const FOOD_VALUE = 6
const LEAVE_FOOD = 0.18
const ENTER_FOOD = 0.5
const HOST_REACH = 620
const FEED_TIME = 7
const FEED_TIME_RANGE = 16
const CREEP = 6
const WALK = 10
const WALK_LIFT = 4
const ARRIVE = 2
const FREEZE = 1.6
const TILT_MAX = 1.1
const TURN_RATE = 5
const TOSS_X = 200
const TOSS_X_RANGE = 120
const TOSS_UP = 260
const TOSS_G = 700
const TUMBLE = 9
const FLY_STEP = 1 / 30
//
// Turning round over TURN_TIME s it swings toward the eye as a plump body
// does: seen head or tail on it is round (BODY_WIDE of its length), its
// legs either side of it (LEG_OUT px out at the turn's middle).
//
const TURN_TIME = 0.45
const BODY_WIDE = 0.7
const LEG_OUT = 2.5
const PERCH_CHANCE = 0.25
const PROBE_CHANCE = 0.06
const DRIFT_CHANCE = 0.18
const DRIFT_SHORT = 130
const DRIFT_PAST = Layout.GUARD_EYE_X - Layout.APHID_REACH_X
const FENCE_TIME = 25
const FENCE_TIME_RANGE = 20
const GLADE_IN = 40
const RUSH = 3
const PROBE_REACH = 450
const PROBE_PAST = 30
const BAR = 6
const PERCH_REACH = 320
const STONE_GAP = 6
const STONE_EDGE = 0.12
const STONE_FOOT = 3
const STONE_PAD = 4
const WALL_SPOTS = [7, 15, 23, 31]
const WALL_OFF = 3
const WALL_TILT = 1.5
//
// The body's look: where its legs are hinged ([px ahead of its middle, px
// toward the ground], the far side's three first), how far a step goes
// and how high; a newcomer grows in over GROW s and its light comes up
// over SHINE s (`lit`: a lantern lighting up, not switched on — the dark
// takes its light by it too, cave-dark.js); the glowing one's light
// breathes between GLOW_DIM and GLOW_LIT at GLOW_HZ, its feelers set
// FEELER_AT ahead of its middle, turned FEELER_TURN (the second one
// FEELER_SPREAD more) and waving FEELER_WAVE rad at FEELER_HZ.
//
const HIPS = [[-3, 1.6], [1, 1.6], [5, 1.6], [-4, 2.2], [0, 2.2], [4, 2.2]]
const FAR_LEGS = 3
const STRIDE = 4
const LIFT = 1.4
const GROW = 1.2
const SHINE = 2.5
const GLOW_DIM = 0.3
const GLOW_LIT = 0.6
const GLOW_HZ = 0.35
const FEELER_AT = [7.4, -1.2]
const FEELER_TURN = -0.5
const FEELER_SPREAD = 0.35
const FEELER_WAVE = 0.16
const FEELER_HZ = 0.9
const NAMES = { body: 'glowAphidBody', thigh: 'glowAphidThigh', shin: 'glowAphidShin' }
const DRAW_PAD = 20
const HALF = 0.5
const TAU = Math.PI * 2
const masks = new Map()

/**
 * Creates an aphid sitting on a host.
 * @param {Object} cfg
 * @param {Array<Object>} cfg.hosts - Every host (from createHosts)
 * @param {number} cfg.host - The index of the host it sits on
 * @param {Object} cfg.parts - The animals' parts (EcoAtlas.bake)
 * @param {boolean} [cfg.grown=true] - False for a newcomer: it grows in
 * @param {number} [cfg.at] - The host's point it sits at (where it was kept; else one at random)
 * @param {{open: boolean, home: number, keep: number}} cfg.way - The way past the guarding stalk-eye (shared by all of them; see DRIFT_PAST): whether it is open, how many of them live on its near side, how many of those stay there
 * @returns {Object} Aphid
 */
export function create(cfg) {
  const host = cfg.hosts[cfg.host]
  const kept = Number.isInteger(cfg.at) && cfg.at >= 0 && cfg.at < host.count
  const at = kept ? cfg.at : Math.floor(Math.random() * host.count)
  const inst = {
    live: true,
    hosts: cfg.hosts,
    host: cfg.host,
    floor: host.floor,
    at,
    to: -1,
    u: 0,
    x: host.xs[at],
    y: host.ys[at],
    angle: 0,
    mirrored: Math.random() < HALF,
    turn: 1,
    state: STATE.FEED,
    wait: Math.random() * (FEED_TIME + FEED_TIME_RANGE),
    still: 0,
    energy: 1 - Math.random() * HALF,
    leaving: false,
    rushing: false,
    dest: -1,
    age: cfg.grown === false ? 0 : GROW,
    lit: cfg.grown === false ? 0 : 1,
    phase: Math.random() * TAU,
    thinkAt: 0,
    lag: 0,
    legs: Legs.create({ hips: HIPS, thigh: cfg.parts[`${NAMES.thigh}0`].len, shin: cfg.parts[`${NAMES.shin}0`].len, stride: STRIDE, lift: LIFT, bend: 1 }),
    pose: { x: 0, y: 0, fx: 1, fy: 0, side: 1, speed: 0, rays: false },
    placed: false,
    held: false,
    vx: 0,
    vy: 0,
    fence: null,
    way: cfg.way
  }
  host.sitters++
  return inst
}

/**
 * The hosts of the burrows: every upright plant tall enough that stands
 * on one of their floors, with its spots and their links — and after
 * them the perches (no food: the big stones' tops and the walls' feet)
 * (built once per level; the plants' and stones' pictures are read here
 * and never again).
 * @returns {Array<Object>} Hosts: floor, x (its foot), food, sitters, count, xs / ys (its spots' world places), links (per spot: the spots it is linked to), parent (per spot: the next one toward the foot), perch (no food), tilt (how far an aphid on it may tilt)
 */
export function createHosts() {
  const floors = Habitat.get()
  const hosts = []
  Plants.upright().forEach((pl, i) => {
    const floor = pl.h >= HOST_MIN_H ? Habitat.near(pl.x, pl.y, HOST_FLOOR_REACH) : -1
    const host = floor >= 0 ? hostOf(pl, floors[floor], HOST_SEED + i) : null
    host && host.count > 1 && hosts.push(host)
  })
  floors.forEach(floor => Platform.frontStones().filter(stone => stone.p === floor.p).forEach(stone => {
    const host = stoneHost(stone, floor)
    host && hosts.push(host)
  }))
  Climb.get().forEach(climb => {
    const host = wallHost(climb, floors[climb.floor])
    host && hosts.push(host)
  })
  masks.clear()
  return hosts
}

/**
 * Whether a host is a perch (a stone, a wall: no food on it).
 * @param {Object} host - A host
 * @returns {boolean}
 */
export function isPerch(host) {
  return host.perch
}

/**
 * The aphid's slow thoughts: its energy, its feeding, whether to creep on
 * or leave for a richer plant, and keeping still by something big.
 * @param {Object} inst - Aphid
 * @param {number} dt - Seconds since it last thought
 * @param {boolean} scared - Something big is right by it
 */
export function think(inst, dt, scared) {
  const host = inst.hosts[inst.host]
  inst.energy = Math.max(0, inst.energy - BURN * dt)
  inst.fence && (inst.fence.left -= dt) <= 0 && (inst.fence = null)
  scared && (inst.still = FREEZE)
  if (inst.state !== STATE.FEED) return
  const bite = Math.min(host.food, EAT * dt)
  host.food -= bite
  inst.energy = Math.min(1, inst.energy + bite * FOOD_VALUE)
  inst.wait -= dt
  const glade = gladeHost(inst)
  if ((inst.wait > 0 && glade < 0) || inst.still > 0) return
  inst.rushing = glade >= 0
  inst.dest = glade >= 0 ? glade : host.food < LEAVE_FOOD ? richerHost(inst) : -1
  inst.dest < 0 && Math.random() < DRIFT_CHANCE && (inst.dest = driftHost(inst))
  inst.dest < 0 && Math.random() < PROBE_CHANCE && (inst.dest = probeHost(inst))
  inst.dest < 0 && !host.perch && Math.random() < PERCH_CHANCE && (inst.dest = perchNear(inst))
  inst.leaving = inst.dest >= 0
  inst.leaving && leavesHome(inst, inst.hosts[inst.dest]) && inst.way.home--
  inst.leaving && inst.at === 0 ? startWalk(inst) : creepTo(inst, inst.leaving ? host.parent[inst.at] : anyLinked(host, inst.at))
}

/**
 * Moves the aphid on: along its link, or along the floor to its new host;
 * while it is in sight its legs carry it.
 * @param {Object} inst - Aphid
 * @param {number} dt - Seconds to move it by
 * @param {boolean} seen - Whether it is in sight (its legs are worked out)
 */
export function onUpdate(inst, dt, seen) {
  inst.age = Math.min(GROW, inst.age + dt)
  inst.lit = Math.min(1, inst.lit + dt / SHINE)
  inst.turn = Math.min(1, inst.turn + dt / TURN_TIME)
  inst.still = Math.max(0, inst.still - dt)
  if (inst.held) return seen && !inst.placed && carry(inst, dt, false)
  if (inst.state === STATE.FLY) return fly(inst, dt, seen)
  const moving = inst.still <= 0 && inst.state !== STATE.FEED
  moving && inst.state === STATE.CREEP && creep(inst, dt)
  moving && inst.state === STATE.WALK && walk(inst, dt)
  seen ? carry(inst, dt, moving) : (inst.placed = false)
}

/**
 * Whether a stalk-eye standing at a point and barring the way past it to
 * one side may take the aphid: it walks on its floor (not held, not
 * thrown) toward a host on that side of the point.
 * @param {Object} inst - Aphid
 * @param {number} x - World X of the stalk-eye's foot
 * @param {number} side - The side it bars (-1: left, 1: right; 0: none)
 * @returns {boolean}
 */
export function isGoingPast(inst, x, side) {
  return inst.live && !inst.held && inst.state === STATE.WALK && (inst.hosts[inst.host].x - x) * side < 0
}

/**
 * A stalk-eye has caught the aphid: it hangs still in its coil till let go.
 * @param {Object} inst - Aphid
 */
export function seize(inst) {
  inst.held = true
}

/**
 * A stalk-eye lets the aphid go: it is thrown back the way it came — away
 * from the host it was walking to (else away from the eye) — and never
 * goes past that eye again (see TOSS_X).
 * @param {Object} inst - Aphid
 * @param {number} fromX - World X of the stalk-eye's foot
 */
export function toss(inst, fromX) {
  const side = Math.sign(inst.x - inst.hosts[inst.host].x) || Math.sign(inst.x - fromX) || 1
  inst.held = false
  inst.fence = fenceAt(fromX, side)
  inst.vx = side * (TOSS_X + Math.random() * TOSS_X_RANGE)
  inst.vy = -TOSS_UP
  inst.state = STATE.FLY
  inst.leaving = false
}

/**
 * Whether it lives on its home's side of the guarding stalk-eye and is
 * not on its way past it: one of those the chamber keeps (cave-eco.js
 * counts them). One that has set off for a plant past the eye is none of
 * them any more, though still on this side of it: counted till it was
 * over, more and more of them left and the chamber kept fewer than
 * `way.keep`.
 * @param {Object} inst - Aphid inst
 * @returns {boolean}
 */
export function isAtHome(inst) {
  const eye = Layout.GUARD_EYE_X
  const bound = inst.leaving && inst.dest >= 0 ? inst.hosts[inst.dest] : inst.hosts[inst.host]
  return inst.x > eye && bound.x > eye
}

/**
 * Whether a host is a plant of the glade past the guarding stalk-eye, on
 * its floor (where the aphids feed once the way is open: a newcomer may
 * grow there then, cave-eco.js).
 * @param {Object} host - A host plant
 * @returns {boolean}
 */
export function isGladeHost(host) {
  const eye = Layout.GUARD_EYE_X
  return !host.perch && host.floor === guardFloor() && host.x <= eye - GLADE_IN && host.x >= eye - DRIFT_PAST
}

/**
 * Whether a point is within `r` px of the aphid (what a hunter's mouth
 * tests).
 * @param {Object} inst - Aphid
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - Px
 * @returns {boolean}
 */
export function isWithin(inst, x, y, r) {
  return Math.abs(inst.x - x) <= r && Math.abs(inst.y - y) <= r
}

/**
 * The aphid is gone (eaten): its host has one sitter fewer.
 * @param {Object} inst - Aphid
 */
export function remove(inst) {
  inst.live = false
  inst.hosts[inst.host].sitters--
}

/**
 * Draws the aphid: the glowing one's light, its far legs, its body (and
 * feelers), its near legs.
 * @param {Object} inst - Aphid
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 * @param {number} now - The world's time (s)
 */
export function onDraw(inst, k, parts, view, now) {
  if (!inst.placed || inst.x < view.left - DRAW_PAD || inst.x > view.right + DRAW_PAD || inst.y < view.top - DRAW_PAD || inst.y > view.bottom + DRAW_PAD) return
  const grown = inst.age / GROW
  const turning = inst.turn < 1
  turning && pushTurned(inst, k, BODY_WIDE, 0)
  EcoAtlas.drawPart(k, parts.glow, inst.x, inst.y, 0, false, (GLOW_DIM + (GLOW_LIT - GLOW_DIM) * (HALF + HALF * Math.sin(now * GLOW_HZ * TAU + inst.phase))) * inst.lit)
  turning && k.popTransform()
  turning && pushTurned(inst, k, undefined, -1)
  drawLegs(inst, k, parts, 0, FAR_LEGS, true, grown)
  turning && k.popTransform()
  turning && pushTurned(inst, k, BODY_WIDE, 0)
  EcoAtlas.drawPart(k, parts[NAMES.body], inst.x, inst.y, inst.mirrored ? -inst.angle : inst.angle, inst.mirrored, grown, grown)
  drawFeelers(inst, k, parts, now, grown)
  turning && k.popTransform()
  turning && pushTurned(inst, k, undefined, 1)
  drawLegs(inst, k, parts, FAR_LEGS, inst.legs.n, false, grown)
  turning && k.popTransform()
}
//
// While it turns round, what is drawn next (until k.popTransform()) is
// drawn as a part of a body with width (see TURN_TIME): never narrower
// than `least` of its length (left out: as thin as anything turning),
// its near legs (side 1) moved LEG_OUT px one way and its far ones (-1)
// the other at the turn's middle, its body (0) not aside at all.
//
function pushTurned(inst, k, least, side) {
  const dir = inst.mirrored ? -1 : 1
  EcoAtlas.pushTurn(k, inst.x, inst.y, EcoAtlas.turnWidth(inst.turn, least), side * dir * LEG_OUT * Math.sin(inst.turn * Math.PI))
}
//
// A plant as a host: its spots found on its own picture, linked, and each
// spot's way down to the foot.
//
function hostOf(pl, floor, seed) {
  const mask = maskOf(pl.name)
  if (!mask) return null
  const rng = createSeededRandom(seed)
  const us = [HALF]
  const vs = [1]
  for (let n = 0; n < SPOT_TRIES && us.length <= SPOTS; n++) {
    const u = rng()
    const v = SPOT_TOP + rng() ** SPOT_HIGH * (1 - SPOT_TOP - SPOT_EDGE)
    const far = us.every((_, i) => i === 0 || Math.hypot((us[i] - u) * mask.w, (vs[i] - v) * mask.h) * pl.h / mask.h >= SPOT_GAP)
    if (!far || !isSolid(mask, u, v)) continue
    us.push(u)
    vs.push(v)
  }
  const count = us.length
  const links = us.map(() => [])
  for (let i = 1; i < count; i++) {
    for (let j = i + 1; j < count; j++) isOnPlant(mask, us[i], vs[i], us[j], vs[j]) && link(links, i, j)
  }
  const low = us.map((_, i) => i).slice(1).sort((a, b) => vs[b] - vs[a]).slice(0, FOOT_LINKS)
  low.forEach(i => link(links, 0, i))
  const parent = new Int8Array(count).fill(-1)
  const queue = [0]
  parent[0] = 0
  for (let head = 0; head < queue.length; head++) {
    const from = queue[head]
    links[from].filter(next => parent[next] < 0).forEach(next => {
      parent[next] = from
      queue.push(next)
    })
  }
  const kept = queue.slice().sort((a, b) => a - b)
  const index = new Map(kept.map((old, now) => [old, now]))
  const host = {
    floor: floor.i,
    x: pl.x,
    food: 1,
    sitters: 0,
    perch: false,
    tilt: TILT_MAX,
    count: kept.length,
    xs: new Float32Array(kept.length),
    ys: new Float32Array(kept.length),
    links: kept.map(old => links[old].filter(next => index.has(next)).map(next => index.get(next))),
    parent: Int8Array.from(kept, old => index.get(parent[old]))
  }
  kept.forEach((old, now) => {
    host.xs[now] = old === 0 ? pl.x : worldX(pl, mask, us[old], vs[old])
    host.ys[now] = old === 0 ? Habitat.topY(floor, pl.x) - WALK_LIFT : worldY(pl, mask, us[old], vs[old])
  })
  return host
}
//
// A big stone's top as a perch: its picture drawn as the stone is
// painted, its top read off column by column (STONE_EDGE of its width
// kept off either end) a spot every STONE_GAP px, the foot on the floor
// by its left side; the spots one chain up from the foot.
//
function stoneHost(stone, floor) {
  const w = Atlas.widthAt(stone.name, stone.h)
  const box = { x: Math.floor(stone.x - w - STONE_PAD), y: Math.floor(stone.foot - stone.h * 2 - STONE_PAD) }
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * 2 + STONE_PAD * 2)
  canvas.height = Math.ceil(stone.h * 2 + STONE_PAD * 2)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(-box.x, -box.y)
  Atlas.drawPiece(ctx, stone.name, stone.x, stone.foot, stone.h, { flip: stone.flip, angle: stone.angle })
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const tops = []
  for (let x = Math.ceil(stone.x - w * (HALF - STONE_EDGE)); x <= stone.x + w * (HALF - STONE_EDGE); x += STONE_GAP) {
    const y = topOf(data, canvas.width, canvas.height, x - box.x)
    y >= 0 && tops.push({ x, y: box.y + y - WALK_LIFT })
  }
  if (!tops.length || stone.x - w * HALF - STONE_FOOT < floor.x1) return null
  const footX = stone.x - w * HALF - STONE_FOOT
  return chainHost(floor, footX, [{ x: footX, y: Habitat.topY(floor, footX) - WALK_LIFT }, ...tops], TILT_MAX)
}
function topOf(data, w, h, col) {
  if (col < 0 || col >= w) return -1
  for (let y = 0; y < h; y++) if (data[(y * w + col) * RGBA + 3] >= SOLID_ALPHA) return y
  return -1
}
//
// A wall's foot as a perch: up its face from where its floor runs into
// it (a climb that goes up, not down a slab's side), WALL_SPOTS px up it,
// the body WALL_OFF px off the face.
//
function wallHost(climb, floor) {
  const at = Climb.at(climb, 0, {})
  if (!floor || at.uy >= 0) return null
  const spots = [{ x: climb.x, y: Habitat.topY(floor, climb.x) - WALK_LIFT }]
  WALL_SPOTS.forEach(s => {
    const p = Climb.at(climb, s, {})
    spots.push({ x: p.x + p.nx * WALL_OFF, y: p.y + p.ny * WALL_OFF })
  })
  return chainHost(floor, climb.x, spots, WALL_TILT)
}
//
// A perch: its spots one chain from its foot (spot 0) up, each linked to
// the ones either side of it, each spot's way down the one before it;
// `top` its highest spot.
//
function chainHost(floor, x, spots, tilt) {
  const count = spots.length
  return {
    floor: floor.i,
    x,
    food: 0,
    sitters: 0,
    perch: true,
    tilt,
    top: spots.reduce((best, s, i) => (s.y < spots[best].y ? i : best), 0),
    count,
    xs: Float32Array.from(spots, s => s.x),
    ys: Float32Array.from(spots, s => s.y),
    links: spots.map((_, i) => [i - 1, i + 1].filter(j => j >= 0 && j < count)),
    parent: Int8Array.from(spots, (_, i) => Math.max(0, i - 1))
  }
}
//
// A perch on its floor within PERCH_REACH px of its host's foot, the one
// with the fewest sitters; -1 for none.
//
function perchNear(inst) {
  const from = inst.hosts[inst.host]
  let best = -1
  for (let i = 0; i < inst.hosts.length; i++) {
    const host = inst.hosts[i]
    if (!host.perch || host.floor !== from.floor || Math.abs(host.x - from.x) > PERCH_REACH || !canReach(inst, host) || isBarred(inst, host)) continue
    const better = best < 0 || host.sitters < inst.hosts[best].sitters || (host.sitters === inst.hosts[best].sitters && Math.random() < HALF)
    better && (best = i)
  }
  return best
}
function link(links, a, b) {
  links[a].push(b)
  links[b].push(a)
}
//
// Where a point of a plant's picture (u, v: shares of its box) lies in
// the world — as the plant is painted (cave-plants.js): scaled to its
// height, mirrored, turned about its pivot, its foot on its spot.
//
function worldX(pl, mask, u, v) {
  const lx = (u - HALF) * pl.h * mask.w / mask.h * (pl.flip ? -1 : 1)
  const ly = (v - (pl.pivot ?? HALF)) * pl.h
  return pl.x + lx * Math.cos(pl.angle || 0) - ly * Math.sin(pl.angle || 0)
}
function worldY(pl, mask, u, v) {
  const lx = (u - HALF) * pl.h * mask.w / mask.h * (pl.flip ? -1 : 1)
  const ly = (v - (pl.pivot ?? HALF)) * pl.h
  return pl.y - pl.h + (pl.pivot ?? HALF) * pl.h + lx * Math.sin(pl.angle || 0) + ly * Math.cos(pl.angle || 0)
}
//
// A plant picture's solid pixels (read once per picture, let go once the
// hosts are made).
//
function maskOf(name) {
  if (masks.has(name)) return masks.get(name)
  const src = Atlas.piece(name)
  const mask = src ? { w: src.width, h: src.height, data: src.getContext('2d').getImageData(0, 0, src.width, src.height).data } : null
  masks.set(name, mask)
  return mask
}
function isSolid(mask, u, v) {
  const x = Math.min(mask.w - 1, Math.max(0, Math.round(u * mask.w)))
  const y = Math.min(mask.h - 1, Math.max(0, Math.round(v * mask.h)))
  return mask.data[(y * mask.w + x) * RGBA + 3] >= SOLID_ALPHA
}
function isOnPlant(mask, u1, v1, u2, v2) {
  for (let n = 1; n <= LINK_CHECKS; n++) {
    const t = n / (LINK_CHECKS + 1)
    if (!isSolid(mask, u1 + (u2 - u1) * t, v1 + (v2 - v1) * t)) return false
  }
  return true
}
function anyLinked(host, at) {
  const links = host.links[at]
  return links[Math.floor(Math.random() * links.length)]
}
//
// The host to move to: on the same floor, near enough, with food enough,
// the one with the fewest sitters (the nearer of two alike); -1 for none.
//
function richerHost(inst) {
  const from = inst.hosts[inst.host]
  let best = -1
  for (let i = 0; i < inst.hosts.length; i++) {
    const host = inst.hosts[i]
    if (i === inst.host || host.floor !== from.floor || host.food < ENTER_FOOD || Math.abs(host.x - from.x) > HOST_REACH || !canReach(inst, host) || isBarred(inst, host)) continue
    const better = best < 0 || host.sitters < inst.hosts[best].sitters || (host.sitters === inst.hosts[best].sitters && Math.abs(host.x - from.x) < Math.abs(inst.hosts[best].x - from.x))
    better && (best = i)
  }
  return best
}
//
// The way past the guarding stalk-eye open, one still on its near side:
// the glade's plant it runs to (see GLADE_IN); -1: none (or it is past
// the eye already, or on its way there).
//
function gladeHost(inst) {
  if (!mayLeaveHome(inst) || inst.rushing) return -1
  let best = -1
  let far = -1
  for (let i = 0; i < inst.hosts.length; i++) {
    const host = inst.hosts[i]
    if (!isGlade(inst, host)) continue
    const d = gladeGap(inst, host)
    if (d <= far) continue
    far = d
    best = i
  }
  return best
}
function isGlade(inst, host) {
  return host.floor === inst.floor && isGladeHost(host) && canReach(inst, host)
}
//
// How far a glade's plant is from the nearest glade plant an aphid is on,
// and from the guarding eye (the home's light ends there).
//
function gladeGap(inst, host) {
  let gap = Layout.GUARD_EYE_X - host.x
  for (let i = 0; i < inst.hosts.length; i++) {
    const other = inst.hosts[i]
    other.sitters > 0 && isGlade(inst, other) && (gap = Math.min(gap, Math.abs(other.x - host.x)))
  }
  return gap
}
//
// A fence at a stalk-eye's foot (x), on its `side`, for FENCE_TIME..+RANGE s.
//
function fenceAt(x, side) {
  return { x, side, left: FENCE_TIME + Math.random() * FENCE_TIME_RANGE }
}
//
// The next plant on toward the guarding stalk-eye (see DRIFT_CHANCE): the
// nearest one on its floor between it and DRIFT_SHORT px short of the eye
// — the way past it open, between it and DRIFT_PAST px past the eye; -1:
// none.
//
function driftHost(inst) {
  const eye = Layout.GUARD_EYE_X
  const stop = inst.way.open && (inst.x < eye || mayLeaveHome(inst)) ? eye - DRIFT_PAST : eye + DRIFT_SHORT
  if (inst.x < stop) return -1
  let best = -1
  for (let i = 0; i < inst.hosts.length; i++) {
    const host = inst.hosts[i]
    if (i === inst.host || host.perch || host.floor !== inst.floor || host.x >= inst.x || host.x <= stop || inst.x - host.x > HOST_REACH || !canReach(inst, host)) continue
    best = best < 0 || host.x > inst.hosts[best].x ? i : best
  }
  return best
}
//
// A plant past the guarding stalk-eye to try to get to (see PROBE_CHANCE):
// the one nearest the eye on its floor past it; -1: none (or it lives too
// far off, or has been thrown back already).
//
function probeHost(inst) {
  const eye = Layout.GUARD_EYE_X
  if (inst.way.open || inst.fence || inst.x < eye || inst.x - eye > PROBE_REACH) return -1
  let best = -1
  for (let i = 0; i < inst.hosts.length; i++) {
    const host = inst.hosts[i]
    if (host.perch || host.floor !== inst.floor || host.x > eye - PROBE_PAST || !canReach(inst, host)) continue
    best = best < 0 || host.x > inst.hosts[best].x ? i : best
  }
  return best
}
//
// Whether it may go to a host: one on its side of its fence (see TOSS_X;
// no fence: any) that it gets to without wading the pool (see
// POOL_SHORE).
//
function canReach(inst, host) {
  const span = Habitat.poolSpan(Habitat.get()[host.floor])
  const dry = !span || Math.max(inst.x, host.x) < span.x1 - POOL_SHORE || Math.min(inst.x, host.x) > span.x2 + POOL_SHORE
  return dry && (!inst.fence || inst.way.open || (host.x - inst.fence.x) * inst.fence.side > 0)
}
//
// Whether a host lies past the guarding stalk-eye from it while it may
// not go by it that way (see mayLeaveHome: one come over never goes back).
//
function isBarred(inst, host) {
  const eye = Layout.GUARD_EYE_X
  return (inst.x - eye) * (host.x - eye) < 0 && !(mayLeaveHome(inst) && host.x < eye)
}
//
// Whether it may leave its home past the guarding stalk-eye: the way
// open, it on the home's side of it, more than `way.keep` there.
//
function mayLeaveHome(inst) {
  return inst.way.open && inst.x > Layout.GUARD_EYE_X && inst.way.home > inst.way.keep
}
//
// Whether going to a host takes it from its home's side of the guarding
// stalk-eye past it.
//
function leavesHome(inst, host) {
  return inst.x > Layout.GUARD_EYE_X && host.x < Layout.GUARD_EYE_X
}
//
// The plant on its floor past its fence nearest to it that has LEAVE_FOOD
// at least (else the nearest past it at all); -1 for none.
//
function hostPast(inst) {
  let best = -1
  let fed = false
  for (let i = 0; i < inst.hosts.length; i++) {
    const host = inst.hosts[i]
    if (host.perch || host.floor !== inst.floor || !canReach(inst, host) || isBarred(inst, host)) continue
    const rich = host.food >= LEAVE_FOOD
    const better = best < 0 || (rich && !fed) || (rich === fed && Math.abs(host.x - inst.x) < Math.abs(inst.hosts[best].x - inst.x))
    better && (best = i, fed = rich)
  }
  return best
}
function creepTo(inst, to) {
  inst.to = to
  inst.u = 0
  inst.state = STATE.CREEP
}
//
// From its old host's foot onto the floor, toward its new host.
//
function startWalk(inst) {
  inst.hosts[inst.host].sitters--
  inst.host = inst.dest
  inst.hosts[inst.host].sitters++
  inst.leaving = false
  inst.state = STATE.WALK
}
//
// Along a link to its far spot: there it feeds, or — leaving — goes on
// down, and from the foot out onto the floor.
//
function creep(inst, dt) {
  const host = inst.hosts[inst.host]
  const dx = host.xs[inst.to] - host.xs[inst.at]
  const dy = host.ys[inst.to] - host.ys[inst.at]
  inst.u = Math.min(1, inst.u + CREEP * paceOf(inst) * dt / (Math.hypot(dx, dy) || 1))
  inst.x = host.xs[inst.at] + dx * inst.u
  inst.y = host.ys[inst.at] + dy * inst.u
  heading(inst, dx, dy, dt)
  if (inst.u < 1) return
  inst.at = inst.to
  if (inst.leaving && inst.at === 0) return startWalk(inst)
  if (inst.leaving) return creepTo(inst, host.parent[inst.at])
  if (host.perch && inst.at < host.top) return creepTo(inst, inst.at + 1)
  inst.state = STATE.FEED
  inst.rushing = false
  inst.wait = FEED_TIME + Math.random() * FEED_TIME_RANGE
}
//
// How much faster than its own pace it goes now (see RUSH).
//
function paceOf(inst) {
  return inst.rushing ? RUSH : 1
}
//
// Along the floor to its new host's foot, then up onto it.
//
function walk(inst, dt) {
  const host = inst.hosts[inst.host]
  const floor = Habitat.get()[host.floor]
  const dx = host.x - inst.x
  inst.x += Math.sign(dx) * Math.min(Math.abs(dx), WALK * paceOf(inst) * dt)
  isAtBar(inst, host) && turnAtBar(inst)
  inst.y = Habitat.topY(floor, inst.x) - WALK_LIFT
  heading(inst, dx, Habitat.slope(floor, inst.x) * dx, dt)
  if (Math.abs(dx) > ARRIVE) return
  inst.at = 0
  creepTo(inst, anyLinked(host, 0))
}
//
// The way past the guarding stalk-eye shut, one going past it (a try:
// see PROBE_CHANCE) gets no nearer its foot than BAR px — the eye takes it
// on its way there; busy with other prey, or the aphid out of sight (it
// moves in long steps then), it turns back there instead, as one thrown
// back (its fence at the eye; on to a plant on its own side): none gets
// by the eye while it sees.
//
function isAtBar(inst, host) {
  const eye = Layout.GUARD_EYE_X
  return !inst.way.open && inst.floor === guardFloor() && host.x < eye && inst.x <= eye + BAR
}
function turnAtBar(inst) {
  inst.x = Layout.GUARD_EYE_X + BAR
  inst.fence = fenceAt(Layout.GUARD_EYE_X, 1)
  const to = hostPast(inst)
  if (to < 0) return
  inst.hosts[inst.host].sitters--
  inst.host = to
  inst.hosts[to].sitters++
}
function guardFloor() {
  return Habitat.floorOf(Layout.STALK_EYES.find(eye => eye.guard).on)
}
//
// Thrown off a stalk-eye: flying, tumbling, till it is down on its floor
// again (see FLY_STEP); its legs held under it as it flies.
//
function fly(inst, dt, seen) {
  for (let t = dt; t > 0 && inst.state === STATE.FLY; t -= FLY_STEP) flyStep(inst, Math.min(t, FLY_STEP))
  seen ? carry(inst, dt, true) : (inst.placed = false)
}
function flyStep(inst, dt) {
  const floor = Habitat.get()[inst.floor]
  inst.vy += TOSS_G * dt
  inst.x = Math.max(floor.x1, Math.min(floor.x2, inst.x + inst.vx * dt))
  inst.y += inst.vy * dt
  inst.angle += TUMBLE * Math.sign(inst.vx) * dt
  const ground = Habitat.topY(floor, inst.x) - WALK_LIFT
  inst.vy > 0 && inst.y >= ground && land(inst, ground)
}
//
// Down on its floor after a throw it walks to a plant past its fence
// (hostPast; none: on to the one it was going to), its body coming round
// upright again as it goes (heading).
//
function land(inst, ground) {
  const to = hostPast(inst)
  inst.y = ground
  inst.angle = Math.atan2(Math.sin(inst.angle), Math.cos(inst.angle))
  inst.state = STATE.WALK
  if (to < 0) return
  inst.hosts[inst.host].sitters--
  inst.host = to
  inst.hosts[to].sitters++
}
//
// The body turns toward the way it goes (never past its host's tilt:
// TILT_MAX on a plant, it does not stand on its head) and faces that way — coming round to it over
// TURN_TIME s (see EcoAtlas.pushTurn), never flipping at once.
//
function heading(inst, dx, dy, dt) {
  const tilt = inst.hosts[inst.host].tilt
  const want = Math.max(-tilt, Math.min(tilt, Math.atan2(dy, Math.abs(dx))))
  inst.angle += (want - inst.angle) * Math.min(1, TURN_RATE * dt)
  if (Math.abs(dx) <= ARRIVE * HALF || inst.mirrored === dx < 0) return
  inst.mirrored = dx < 0
  inst.turn = 0
}
//
// The legs under a body in sight: set down afresh when it comes into
// sight (and every frame of a throw: under it in the air), carried on
// while it moves.
//
function carry(inst, dt, moving) {
  const pose = inst.pose
  pose.x = inst.x
  pose.y = inst.y
  pose.fx = Math.cos(inst.angle) * (inst.mirrored ? -1 : 1)
  pose.fy = Math.sin(inst.angle)
  pose.side = inst.mirrored ? -1 : 1
  pose.speed = (inst.state === STATE.WALK ? WALK : CREEP) * paceOf(inst)
  pose.rays = inst.state === STATE.WALK
  if (inst.placed && !moving) return
  inst.placed && inst.state !== STATE.FLY ? Legs.onUpdate(inst.legs, pose, dt) : Legs.place(inst.legs, pose)
  inst.placed = true
}
function drawLegs(inst, k, parts, from, to, far, opacity) {
  const legs = inst.legs
  for (let i = from; i < to; i++) {
    const n = i % FAR_LEGS
    EcoAtlas.drawLimb(k, parts[`${NAMES.thigh}${n}`], legs.hx[i], legs.hy[i], legs.kx[i], legs.ky[i], inst.mirrored, far, opacity)
    EcoAtlas.drawLimb(k, parts[`${NAMES.shin}${n}`], legs.kx[i], legs.ky[i], legs.fx[i], legs.fy[i], inst.mirrored, far, opacity)
  }
}
//
// The glowing aphid's two feelers on its head, waving slowly.
//
function drawFeelers(inst, k, parts, now, opacity) {
  const pose = inst.pose
  const x = inst.x + pose.fx * FEELER_AT[0] - pose.fy * pose.side * FEELER_AT[1]
  const y = inst.y + pose.fy * FEELER_AT[0] + pose.fx * pose.side * FEELER_AT[1]
  const wave = Math.sin(now * FEELER_HZ * TAU + inst.phase) * FEELER_WAVE
  const turn = (inst.mirrored ? -inst.angle : inst.angle) + (FEELER_TURN + wave) * pose.side
  EcoAtlas.drawPart(k, parts.glowAphidFeeler0, x, y, turn, inst.mirrored, opacity)
  EcoAtlas.drawPart(k, parts.glowAphidFeeler1, x, y, turn + FEELER_SPREAD * pose.side, inst.mirrored, opacity)
}
