import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as EcoAtlas from '../utils/cave-eco-atlas.js'
import * as Habitat from '../utils/cave-habitat.js'
import * as Legs from '../utils/cave-eco-legs.js'
import * as Plants from '../utils/cave-plants.js'
//
// The aphids of the burrows (cave-eco.js), the plain one and the glowing
// one — the same animal in all it does: it lives on a plant, creeps very
// slowly from one spot of it to the next and sits there feeding; once
// its plant is eaten bare it climbs down, walks along the floor to a
// richer one near by and climbs that. Everything else in the burrows
// eats it; it only keeps still while something big is close.
// A plant that can carry aphids is a host: an upright plant of the cave
// at least HOST_MIN_H px tall, standing on one of the burrows' floors.
// Its spots are found on its own picture: up to SPOTS points of its
// leaves and stems at least SPOT_GAP px apart (SPOT_TRIES tries, never
// in its top or bottom SPOT_EDGE share), and its foot on the floor
// (spot 0). Two spots are linked when the straight way between them
// stays on the plant (LINK_CHECKS points of it); the foot is linked to
// the FOOT_LINKS lowest. A spot the foot cannot be reached from is
// dropped. An aphid only ever goes along links; `parent` is each spot's
// next one down toward the foot.
// A host's food (0 … 1) is eaten by those that sit on it and grows back
// slowly (cave-eco.js). An aphid's hunger (0 … 1) grows by HUNGER a
// second and falls as it feeds. It sits FEED_TIME..+RANGE s at a spot,
// then creeps on (CREEP px/s); from a host with less than LEAVE_FOOD it
// goes to the nearest one on its floor within HOST_REACH px that has at
// least ENTER_FOOD and the fewest sitters (WALK px/s on the floor).
// Something big within FREEZE_R px keeps it still for FREEZE s.
//
export const KIND = { PLAIN: 0, GLOW: 1 }
const STATE = { FEED: 0, CREEP: 1, WALK: 2 }
const HOST_MIN_H = 13
const HOST_FLOOR_REACH = 30
const HOST_SEED = 5100
const SPOTS = 6
const SPOT_TRIES = 70
const SPOT_GAP = 6
const SPOT_EDGE = 0.1
const LINK_CHECKS = 4
const FOOT_LINKS = 2
const SOLID_ALPHA = 128
const RGBA = 4
const HUNGER = 0.012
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
const FREEZE_R = 38
const FREEZE = 1.6
const TILT_MAX = 1.1
const TURN_RATE = 5
const TURN_TIME = 0.45
//
// The body's look: where its legs are hinged ([px ahead of its middle, px
// toward the ground], the far side's three first), how far a step goes
// and how high; a newcomer grows in over GROW s; the glowing one's light
// breathes between GLOW_DIM and GLOW_LIT at GLOW_HZ, its feelers set
// FEELER_AT ahead of its middle, turned FEELER_TURN (the second one
// FEELER_SPREAD more) and waving FEELER_WAVE rad at FEELER_HZ.
//
const HIPS = [[-3, 1.6], [1, 1.6], [5, 1.6], [-4, 2.2], [0, 2.2], [4, 2.2]]
const FAR_LEGS = 3
const STRIDE = 4
const LIFT = 1.4
const GROW = 1.2
const GLOW_DIM = 0.3
const GLOW_LIT = 0.6
const GLOW_HZ = 0.35
const FEELER_AT = [7.4, -1.2]
const FEELER_TURN = -0.5
const FEELER_SPREAD = 0.35
const FEELER_WAVE = 0.16
const FEELER_HZ = 0.9
const NAMES = [
  { body: 'aphidBody', thigh: 'aphidThigh', shin: 'aphidShin' },
  { body: 'glowAphidBody', thigh: 'glowAphidThigh', shin: 'glowAphidShin' }
]
const DRAW_PAD = 20
const HALF = 0.5
const TAU = Math.PI * 2
const masks = new Map()

/**
 * Creates an aphid sitting on a host.
 * @param {Object} cfg
 * @param {number} cfg.kind - KIND
 * @param {Array<Object>} cfg.hosts - Every host (from createHosts)
 * @param {number} cfg.host - The index of the host it sits on
 * @param {Object} cfg.parts - The animals' parts (EcoAtlas.bake)
 * @param {boolean} [cfg.grown=true] - False for a newcomer: it grows in
 * @param {number} [cfg.at] - The host's point it sits at (where it was kept; else one at random)
 * @returns {Object} Aphid
 */
export function create(cfg) {
  const host = cfg.hosts[cfg.host]
  const kept = Number.isInteger(cfg.at) && cfg.at >= 0 && cfg.at < host.count
  const at = kept ? cfg.at : Math.floor(Math.random() * host.count)
  const names = NAMES[cfg.kind]
  const inst = {
    kind: cfg.kind,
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
    hunger: Math.random() * HALF,
    leaving: false,
    dest: -1,
    age: cfg.grown === false ? 0 : GROW,
    phase: Math.random() * TAU,
    thinkAt: 0,
    lag: 0,
    legs: Legs.create({ hips: HIPS, thigh: cfg.parts[`${names.thigh}0`].len, shin: cfg.parts[`${names.shin}0`].len, stride: STRIDE, lift: LIFT, bend: 1 }),
    pose: { x: 0, y: 0, fx: 1, fy: 0, side: 1, speed: 0, rays: false },
    placed: false
  }
  host.sitters++
  return inst
}

/**
 * The hosts of the burrows: every upright plant tall enough that stands
 * on one of their floors, with its spots and their links (built once per
 * level; the plants' pictures are read here and never again).
 * @returns {Array<Object>} Hosts: floor, x (its foot), food, sitters, count, xs / ys (its spots' world places), links (per spot: the spots it is linked to), parent (per spot: the next one toward the foot)
 */
export function createHosts() {
  const floors = Habitat.get()
  const hosts = []
  Plants.upright().forEach((pl, i) => {
    const floor = pl.h >= HOST_MIN_H ? Habitat.near(pl.x, pl.y, HOST_FLOOR_REACH) : -1
    const host = floor >= 0 ? hostOf(pl, floors[floor], HOST_SEED + i) : null
    host && host.count > 1 && hosts.push(host)
  })
  masks.clear()
  return hosts
}

/**
 * The aphid's slow thoughts: its hunger, its feeding, whether to creep on
 * or leave for a richer plant, and keeping still by something big.
 * @param {Object} inst - Aphid
 * @param {number} dt - Seconds since it last thought
 * @param {boolean} scared - Something big is within FREEZE_R px of it
 */
export function think(inst, dt, scared) {
  const host = inst.hosts[inst.host]
  inst.hunger = Math.min(1, inst.hunger + HUNGER * dt)
  scared && (inst.still = FREEZE)
  if (inst.state !== STATE.FEED) return
  const bite = Math.min(host.food, EAT * dt)
  host.food -= bite
  inst.hunger = Math.max(0, inst.hunger - bite * FOOD_VALUE)
  inst.wait -= dt
  if (inst.wait > 0 || inst.still > 0) return
  inst.dest = host.food < LEAVE_FOOD ? richerHost(inst) : -1
  inst.leaving = inst.dest >= 0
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
  inst.turn = Math.min(1, inst.turn + dt / TURN_TIME)
  inst.still = Math.max(0, inst.still - dt)
  const moving = inst.still <= 0 && inst.state !== STATE.FEED
  moving && inst.state === STATE.CREEP && creep(inst, dt)
  moving && inst.state === STATE.WALK && walk(inst, dt)
  seen ? carry(inst, dt, moving) : (inst.placed = false)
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
  const names = NAMES[inst.kind]
  const grown = inst.age / GROW
  const glow = inst.kind === KIND.GLOW
  const turning = inst.turn < 1
  turning && EcoAtlas.pushTurn(k, inst.x, inst.y, inst.turn)
  glow && EcoAtlas.drawPart(k, parts.glow, inst.x, inst.y, 0, false, (GLOW_DIM + (GLOW_LIT - GLOW_DIM) * (HALF + HALF * Math.sin(now * GLOW_HZ * TAU + inst.phase))) * grown)
  drawLegs(inst, k, parts, names, 0, FAR_LEGS, true, grown)
  EcoAtlas.drawPart(k, parts[names.body], inst.x, inst.y, inst.mirrored ? -inst.angle : inst.angle, inst.mirrored, grown, grown)
  glow && drawFeelers(inst, k, parts, now, grown)
  drawLegs(inst, k, parts, names, FAR_LEGS, inst.legs.n, false, grown)
  turning && k.popTransform()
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
    const v = SPOT_EDGE + rng() * (1 - SPOT_EDGE * 2)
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
    if (i === inst.host || host.floor !== from.floor || host.food < ENTER_FOOD || Math.abs(host.x - from.x) > HOST_REACH) continue
    const better = best < 0 || host.sitters < inst.hosts[best].sitters || (host.sitters === inst.hosts[best].sitters && Math.abs(host.x - from.x) < Math.abs(inst.hosts[best].x - from.x))
    better && (best = i)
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
  inst.u = Math.min(1, inst.u + CREEP * dt / (Math.hypot(dx, dy) || 1))
  inst.x = host.xs[inst.at] + dx * inst.u
  inst.y = host.ys[inst.at] + dy * inst.u
  heading(inst, dx, dy, dt)
  if (inst.u < 1) return
  inst.at = inst.to
  if (inst.leaving && inst.at === 0) return startWalk(inst)
  if (inst.leaving) return creepTo(inst, host.parent[inst.at])
  inst.state = STATE.FEED
  inst.wait = FEED_TIME + Math.random() * FEED_TIME_RANGE
}
//
// Along the floor to its new host's foot, then up onto it.
//
function walk(inst, dt) {
  const host = inst.hosts[inst.host]
  const floor = Habitat.get()[host.floor]
  const dx = host.x - inst.x
  inst.x += Math.sign(dx) * Math.min(Math.abs(dx), WALK * dt)
  inst.y = Habitat.topY(floor, inst.x) - WALK_LIFT
  heading(inst, dx, Habitat.slope(floor, inst.x) * dx, dt)
  if (Math.abs(dx) > ARRIVE) return
  inst.at = 0
  creepTo(inst, anyLinked(host, 0))
}
//
// The body turns toward the way it goes (never past TILT_MAX: it does not
// stand on its head) and faces that way — coming round to it over
// TURN_TIME s (see EcoAtlas.pushTurn), never flipping at once.
//
function heading(inst, dx, dy, dt) {
  const want = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan2(dy, Math.abs(dx))))
  inst.angle += (want - inst.angle) * Math.min(1, TURN_RATE * dt)
  if (Math.abs(dx) <= ARRIVE * HALF || inst.mirrored === dx < 0) return
  inst.mirrored = dx < 0
  inst.turn = 0
}
//
// The legs under a body in sight: set down afresh when it comes into
// sight, carried on while it moves.
//
function carry(inst, dt, moving) {
  const pose = inst.pose
  pose.x = inst.x
  pose.y = inst.y
  pose.fx = Math.cos(inst.angle) * (inst.mirrored ? -1 : 1)
  pose.fy = Math.sin(inst.angle)
  pose.side = inst.mirrored ? -1 : 1
  pose.speed = inst.state === STATE.WALK ? WALK : CREEP
  pose.rays = inst.state === STATE.WALK
  if (inst.placed && !moving) return
  inst.placed ? Legs.onUpdate(inst.legs, pose, dt) : Legs.place(inst.legs, pose)
  inst.placed = true
}
function drawLegs(inst, k, parts, names, from, to, far, opacity) {
  const legs = inst.legs
  for (let i = from; i < to; i++) {
    const n = i % FAR_LEGS
    EcoAtlas.drawLimb(k, parts[`${names.thigh}${n}`], legs.hx[i], legs.hy[i], legs.kx[i], legs.ky[i], inst.mirrored, far, opacity)
    EcoAtlas.drawLimb(k, parts[`${names.shin}${n}`], legs.kx[i], legs.ky[i], legs.fx[i], legs.fy[i], inst.mirrored, far, opacity)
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
