import { CFG } from '../../../cfg.js'
import * as AntPlace from '../utils/forest-ant-place.js'
//
// Tiny ants crawling all over the forest, always along something that is painted there: the
// ground's line, the grooves of the trunks and their branches, blades of grass, leaves,
// stems and stalks, the edges of the stones and the stump's cut, the
// passages of their anthill (utils/forest-ant-place.js: their places). Under the ground they
// are nowhere else: a place standing on it ends where its line runs.
// An ant goes to a spot it has picked, stops there now
// and then for a moment, its feelers going, and picks the next: on the same place
// mostly, else down to the ground, or on to a place it leads to. Along the ground it goes over its
// line, and may climb whatever stands by the spot it has come to.
// Now and then one finds a seed, a bit of a leaf or a dry needle on the ground and takes it home: by the nearest hole
// of the mound down to the stores, and does not come out with it again. In the nest they carry the eggs about.
// Something may call one (visitorTo) and take it (take, leadTo, carry), throw it off (fling) or eat it (catchAnt):
// another comes out of the nest instead.
// On a branch in the crown one is lost to sight where leaves lie over it.
// Over a round trunk's bark (AntPlace's `bark`) one goes any way, not along a line: it lies on it as on a round thing, narrower
// toward an edge, and goes out of sight behind it. Its `heading` is told there from the trunk's own way on.
// Seen from above, the same at any turn: one little sheet of FRAMES steps, once with every
// load, all of the ants in one batch a layer. Those out of sight stand still.
//
export const LOAD = { NONE: 'none', EGG: 'egg', SEED: 'seed', NEEDLE: 'needle', LEAF: 'leaf' }
const LOADS = Object.values(LOAD)
const FINDS = [LOAD.SEED, LOAD.NEEDLE, LOAD.LEAF]
const SPRITE = 'forest-ant-v3'
const FRAMES = 4
const DENSITY = 2
const BODY = { w: 13, h: 7 }
//
// Its three parts along its body (px from the picture's middle, half sizes),
// its legs (where each pair stands, how far it swings), its feelers; what it carries.
//
const PARTS = [{ x: -1.75, rx: 1.25, ry: 0.95 }, { x: 0, rx: 0.7, ry: 0.55 }, { x: 1.5, rx: 0.85, ry: 0.75 }]
const LEGS = { at: [-0.7, 0, 0.7], spread: [-0.8, 0, 0.8], reach: 2, swing: 0.55, wide: 0.32 }
const FEELER = { from: 2.1, to: 3.2, half: 0.8 }
const LOAD_SHAPE = {
  [LOAD.EGG]: { x: 3.5, rx: 1.25, ry: 0.85, turn: 0 },
  [LOAD.SEED]: { x: 3.4, rx: 1.15, ry: 0.9, turn: 0.4 },
  [LOAD.NEEDLE]: { x: 3, rx: 3, ry: 0.35, turn: 1.1 },
  [LOAD.LEAF]: { x: 3.9, rx: 2.3, ry: 1.25, turn: 0.6 }
}
const SPEED = { least: 11, range: 13 }
const STEPS_PER_PX = 0.9
const TURN_RATE = 7
const REACHED = 3
//
// It walks with its middle so far over the ground's line (px).
//
const GROUND_LIFT = 1.8
const GROUND_KEPT = 1
//
// How long it goes for one spot at the most (s), how often it stops once there and for
// how long; its feelers go FIDGET rad either way meanwhile.
//
const GIVE_UP = 14
const STOP = { chance: 0.45, least: 0.3, range: 1.7 }
const FIDGET = { turn: 0.22, pace: 9 }
//
// Where it goes next: down to the ground, or on to another place, by these chances (a place may have a
// `leave` or a `lead` of its own), else NEAR_BY px off at the most on its place; on the ground WALK px along
// it, or, by CLIMB, up what stands within CLIMB_NEAR px. No more go on to a place than
// CROWD times those it had at first and two.
//
const LEAVE = 0.16
const LEAD = 0.25
const NEAR_BY = 130
const WALK = { least: 30, range: 190 }
const CLIMB = 0.55
const CLIMB_NEAR = 110
//
// Under the ground no more of them are than NEST_CROWD times those at first — with ROOMY of these there, those
// who carry nothing and do not live there go on and on till they are out — and a place is not left
// by the last STAY of its own.
//
const CROWD = 1.6
const NEST_CROWD = 1.25
const ROOMY = 0.85
const STAY = 0.6
//
// On a line it keeps to one side of it, goes for another one by CROSS as it picks a spot, over to it
// by SIDE_PACE a second.
//
const CROSS = 0.3
const SIDE_PACE = 0.9
const SETTLE_RATE = 5
//
// On a trunk it goes round it no farther at once than ROUND of what it goes along it; seen from the side it is still BODY_HIGH of
// its breadth: that is how high it stands.
//
const ROUND = 0.6
const BODY_HIGH = 0.4
//
// How often it takes up what is where it stops: on the ground, in the nest.
//
const FIND = 0.14
const PICK_UP = 0.4
//
// Going into a hole of the mound, or coming out of it, it is lost in its dark over so many px.
//
const HOLE_DEEP = 6
const VIEW_PAD = 12
//
// One ant every GROUND_STEP px of the ground.
//
const GROUND_STEP = 55
//
// Thrown off, it falls so fast (px/s²), turning so fast (rad/s), and lies DAZED s; eaten,
// it is another one that comes out so much later (s). Led somewhere, it hurries.
//
const FALL = 620
const TUMBLE = 14
const DAZED = 0.9
const REBORN = { least: 4, range: 6 }
const HURRY = 62
//
// A place goes by a point when its line comes this near to it (px).
//
const BY = 9
const bakedFor = new WeakSet()

/**
 * Creates the ants on their places.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<Object>} cfg.places - What they crawl over (AntPlace); of a nest's own: `isNest` under the ground, `birth` where on it a new one starts, `dwellers` how many never leave it, `gives` what is carried from there and `takes` all that is brought there (LOAD), `lead` how readily they go on from it
 * @param {Array<{x1: number, x2: number}>} cfg.grounds - The stretches of the ground they go along, no gap in one
 * @param {(x: number) => number} cfg.groundAt - The ground's top at an X
 * @param {number} cfg.groundZ - The draw z of those on the ground
 * @param {number} [cfg.scale=1] - Their size and pace over the level's
 * @param {number|null} [cfg.carriedZ=null] - The draw z of one carried (carry)
 * @param {number|null} [cfg.count=null] - How many there are in all (none: as many as their places have)
 * @returns {Object} Ants inst
 */
export function create({ k, places, grounds, groundAt, groundZ, scale = 1, carriedZ = null, groundStep = GROUND_STEP, count = null }) {
  bakedFor.has(k) || bake(k)
  const inst = { k, groundAt, scale, carriedZ, isHidden: false, fade: 1, view: null, ground: new Map(), groundAge: 0, ants: [], homes: [], usual: 0, v: k.vec2(0, 0), squash: k.vec2(1, 1), color: k.rgb(255, 255, 255), spot: {} }
  const homes = grounds.map(ground => ({ ...ground, isGround: true, z: groundZ, ants: Math.round((ground.x2 - ground.x1) / groundStep), doors: places.flatMap(({ doors }) => doors.filter(({ x }) => x > ground.x1 && x < ground.x2)) }))
  homes.forEach(ground => {
    ground.nests = ground.doors.flatMap(door => door.to.leads.filter(({ to }) => to.isNest).map(({ at }) => ({ ...door, way: Math.abs(at - door.at) * AntPlace.pointOn(door.to, at, 0, inst.spot).long })))
    ground.doors.forEach(({ to }) => (to.ground = ground))
  })
  inst.homes = [...homes, ...places]
  const crew = { n: 0, most: 0 }
  homes.forEach(ground => (ground.stores = crew))
  places.filter(({ isNest }) => isNest).forEach(place => {
    place.crew = crew
    crew.most += place.ants * NEST_CROWD
  })
  inst.homes.forEach(home => {
    home.n = 0
    home.most = Math.ceil((home.ants + 2) * CROWD)
    for (let i = 0; i < home.ants; i++) inst.ants.push(newAnt(inst, home, i < (home.dwellers ?? 0)))
  })
  count === null || setCount(inst, count)
  inst.usual = inst.ants.length
  const zs = [...new Set([groundZ, ...places.map(({ z }) => z), ...(carriedZ === null ? [] : [carriedZ])])]
  inst.layers = zs.map(z => k.add([k.z(z), { draw: () => onDraw(inst, z) }]))
  return inst
}

/**
 * Runs the ants on.
 * @param {Object} inst - Ants inst
 * @param {number} dt - Frame delta
 * @param {{x1: number, x2: number}|null} [view=null] - The world X span that shows (null: all of it)
 */
export function onUpdate(inst, dt, view = null) {
  inst.view = view
  inst.groundAge += dt
  if (inst.groundAge > GROUND_KEPT) {
    inst.ground.clear()
    inst.groundAge = 0
  }
  if (inst.isHidden) return
  for (let i = 0; i < inst.ants.length; i++) live(inst, inst.ants[i], dt)
}

/**
 * Hides or shows them.
 * @param {Object} inst - Ants inst
 * @param {boolean} hidden
 */
export function setHidden(inst, hidden) {
  inst.isHidden = hidden
  inst.layers.forEach(layer => (layer.hidden = hidden))
}

/**
 * How much of them shows as their scene fades.
 * @param {Object} inst - Ants inst
 * @param {number} fade - 0 … 1
 */
export function setFade(inst, fade) {
  inst.fade = fade
}

/**
 * Makes or takes away ants till there are n: new ones as they were spread at first.
 * @param {Object} inst - Ants inst
 * @param {number} n - How many
 */
export function setCount(inst, n) {
  while (inst.ants.length > n) {
    const at = Math.floor(Math.random() * inst.ants.length)
    const [ant] = inst.ants.splice(at, 1)
    countIn(ant.home, -1)
    ant.isCaught = true
  }
  while (inst.ants.length < n) inst.ants.push(newAnt(inst, likelyHome(inst), false))
}

/**
 * The ants out of the nest near a world X that go about their own business (a hunter picks its prey).
 * @param {Object|null} inst - Ants inst
 * @param {number} x - World X
 * @param {number} reach - Farthest to either side
 * @returns {Array<Object>} Ants
 */
export function freeNear(inst, x, reach) {
  if (!inst || inst.isHidden) return []
  return inst.ants.filter(ant => Math.abs(ant.x - x) < reach && !ant.home.isNest && isFree(ant) && isShown(ant))
}

/**
 * The nearest ant that can walk to a point as it is, along the ground or the line it is on, which goes by
 * there. Takes it: it does only what it is told (leadTo, carry) till it is let go or thrown off.
 * @param {Object} inst - Ants inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} reach - Farthest it may be now
 * @returns {Object|null} Ant
 */
export function visitorTo(inst, x, y, reach) {
  if (inst.isHidden || !groundUnder(inst, x)) return null
  const near = inst.ants
    .filter(ant => !ant.home.isNest && isFree(ant) && isShown(ant) && Math.hypot(ant.x - x, ant.y - y) < reach && goesBy(inst, ant.home, x, y))
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))
  if (!near.length) return null
  const [ant] = near
  ant.isTaken = true
  ant.outAt = null
  ant.shown = 1
  ant.load = LOAD.NONE
  ant.wait = 0
  return ant
}

/**
 * An ant is eaten: it is gone, and after a while another comes out of the nest.
 * @param {Object} ant - Ant
 */
export function catchAnt(ant) {
  ant.isCaught = true
  ant.rebornLeft = REBORN.least + Math.random() * REBORN.range
}

/**
 * Draws an ant somewhere (on a hunter's tongue).
 * @param {Object} inst - Ants inst
 * @param {Object} ant - Ant
 * @param {{x: number, y: number}} at - World point
 */
export function drawAt(inst, ant, at) {
  inst.v.x = at.x
  inst.v.y = at.y
  drawAnt(inst, ant, ant.heading)
}

/**
 * Has a taken ant hurry to a point the ground or its line goes by.
 * @param {Object} inst - Ants inst
 * @param {Object} ant - Ant
 * @param {{x: number, y: number}} to - World point
 * @param {number} dt - Frame delta
 * @returns {boolean} Whether it is there
 */
export function leadTo(inst, ant, to, dt) {
  const pace = HURRY * inst.scale * dt
  ant.toX = to.x
  ant.toSide = 0
  if (ant.home.line) ant.toAt = AntPlace.nearestOn(ant.home, to.x, to.y).at
  const left = farOff(inst, ant)
  if (left < Math.max(1, pace)) return true
  ant.steps += pace / inst.scale * STEPS_PER_PX
  walk(inst, ant, pace, dt)
  return false
}

/**
 * Puts a taken ant on something that carries it, drawn at the layer of those (carriedZ).
 * @param {Object} inst - Ants inst
 * @param {Object} ant - Ant
 * @param {{x: number, y: number}} at - World point
 * @param {number} heading - Which way it looks (rad)
 * @param {number} dt - Frame delta
 */
export function carry(inst, ant, at, heading, dt) {
  ant.steps += Math.hypot(at.x - ant.x, at.y - ant.y) * STEPS_PER_PX
  ant.isCarried = true
  ant.x = at.x
  ant.y = at.y
  turnTo(ant, heading, dt)
}

/**
 * Throws an ant off: it tumbles through the air down to the ground, lies there a
 * moment and goes on its way.
 * @param {Object} ant - Ant
 * @param {number} vx - Px/s to the right
 * @param {number} vy - Px/s down
 */
export function fling(ant, vx, vy) {
  ant.isFlying = true
  ant.vx = vx
  ant.vy = vy
}

/**
 * Lets a taken ant go its own way again.
 * @param {Object} ant - Ant
 */
export function letGo(ant) {
  ant.isTaken = false
  ant.isCarried = false
  ant.to = null
  ant.toX = ant.x
  ant.goneFor = 0
}
//
// Whether it is about its own business.
//
function isFree(ant) {
  return !ant.isCaught && !ant.isTaken && !ant.isFlying
}
function isShown({ home }) {
  return !home.isShown || home.isShown()
}
//
// Whether a home's line, or the ground, runs by a point.
//
function goesBy(inst, home, x, y) {
  if (home.isGround) return x > home.x1 && x < home.x2 && Math.abs(overGround(inst, x) - y) < BY
  return AntPlace.nearestOn(home, x, y).far < BY
}
function groundUnder({ homes }, x) {
  return homes.find(home => home.isGround && x > home.x1 && x < home.x2) ?? null
}
//
// A home by how many it had at first.
//
function likelyHome({ homes }) {
  const all = homes.reduce((sum, home) => sum + home.ants, 0)
  let left = Math.random() * all
  return homes.find(home => (left -= home.ants) < 0) ?? homes[0]
}
function newAnt(inst, home, isDweller) {
  const ant = {
    home, x: 0, y: 0, to: null, toX: 0, at: 0, side: 0, toAt: 0, toSide: 0, onAt: 0, onSide: 0, lie: { tx: 0, ty: 0, nx: 0, ny: 0, flat: 1 }, offX: 0, offY: 0, from: null, outAt: null, shown: 1,
    wait: Math.random() * STOP.range, goneFor: 0, heading: Math.random() * Math.PI * 2, steps: Math.random() * FRAMES,
    pace: SPEED.least + Math.random() * SPEED.range, load: LOAD.NONE, isDweller, isCaught: false, rebornLeft: 0, isTaken: false, isCarried: false, isFlying: false, vx: 0, vy: 0
  }
  countIn(home, 1)
  pickSpot(ant, home, Infinity)
  ant.at = ant.toAt
  ant.side = ant.toSide
  settle(inst, ant)
  ant.shown = leafShare(ant)
  return ant
}
//
// Puts it where it has got to at once.
//
function settle(inst, ant) {
  ant.offX = 0
  ant.offY = 0
  if (ant.home.line) standOnLine(inst, ant, 0)
  else {
    ant.x = ant.toX
    ant.y = overGround(inst, ant.x)
  }
}
//
// How high an ant stands on the ground at x: the ground there, kept by the px
// for GROUND_KEPT s (see onUpdate) — a walking ant asks for the same px frame
// after frame, and the level answers each time with a ray down through all
// that lies there.
//
function overGround(inst, x) {
  const col = Math.round(x)
  let y = inst.ground.get(col)
  y === undefined && inst.ground.set(col, (y = inst.groundAt(col)))
  return y - GROUND_LIFT * inst.scale
}
function onDraw(inst, z) {
  const { ants, view, v, carriedZ, isHidden } = inst
  if (isHidden) return
  for (const ant of ants) {
    if ((ant.isCarried ? carriedZ : ant.home.z) !== z || ant.isCaught || (view && (ant.x < view.x1 - VIEW_PAD || ant.x > view.x2 + VIEW_PAD))) continue
    const { turn, showsUnder } = ant.home
    if (!isShown(ant) || ant.y < showsUnder) continue
    const angle = turn ? turn.angle() : 0
    v.x = ant.x
    v.y = ant.y
    angle && rockAbout(v, turn.at, angle)
    const fidget = ant.wait > 0 ? Math.sin(ant.wait * FIDGET.pace) * FIDGET.turn : 0
    if (ant.home.bark) drawOnBark(inst, ant, ant.heading + fidget)
    else drawAnt(inst, ant, ant.heading + fidget + angle)
  }
}
//
// One of them where `v` is.
//
function drawAnt({ k, v, scale, color, fade }, ant, angle) {
  if (ant.shown <= 0) return
  const frame = LOADS.indexOf(ant.load) * FRAMES + Math.floor(ant.steps) % FRAMES
  k.drawSprite({ sprite: SPRITE, frame, pos: v, width: BODY.w * scale, height: BODY.h * scale, anchor: 'center', angle: angle * 180 / Math.PI, color, opacity: ant.shown * fade })
}
//
// One of them where `v` is, lying on a round trunk: what is across the trunk is squeezed by as much as it is turned away there. That
// is a turn, a squeeze and another turn.
//
function drawOnBark(inst, ant, angle) {
  if (ant.shown <= 0) return
  const { k, v, squash } = inst
  const { tx, ty, nx, ny } = ant.lie
  const flat = Math.max(BODY_HIGH, ant.lie.flat)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const ax = tx * cos + nx * flat * sin
  const ay = ty * cos + ny * flat * sin
  const bx = nx * flat * cos - tx * sin
  const by = ny * flat * cos - ty * sin
  const even = Math.hypot(ax + by, ay - bx) / 2
  const odd = Math.hypot(ax - by, ay + bx) / 2
  const sum = Math.atan2(ay - bx, ax + by)
  const gap = Math.atan2(ay + bx, ax - by)
  k.pushTransform()
  k.pushTranslate(v)
  k.pushRotate((sum + gap) / 2 * 180 / Math.PI)
  squash.x = even + odd
  squash.y = Math.max(BODY_HIGH * BODY_HIGH, even - odd)
  k.pushScale(squash)
  v.x = 0
  v.y = 0
  drawAnt(inst, ant, (sum - gap) / 2)
  k.popTransform()
}
function rockAbout(v, at, angle) {
  const dx = v.x - at.x
  const dy = v.y - at.y
  v.x = at.x + dx * Math.cos(angle) - dy * Math.sin(angle)
  v.y = at.y + dx * Math.sin(angle) + dy * Math.cos(angle)
}
function isSeen({ view }, { x }) {
  return !view || (x > view.x1 - NEAR_BY && x < view.x2 + NEAR_BY)
}
//
// One ant's frame, whatever it is at.
//
function live(inst, ant, dt) {
  if (ant.isCaught) reborn(inst, ant, dt)
  else if (ant.isFlying) fly(inst, ant, dt)
  else if (!ant.isTaken && isSeen(inst, ant)) crawl(inst, ant, dt)
}
//
// It stands, or goes on to its spot.
//
function crawl(inst, ant, dt) {
  const { home } = ant
  if (ant.wait > 0) {
    ant.wait -= dt
    home.line && standOnLine(inst, ant, dt)
    return
  }
  ant.goneFor += dt
  if (farOff(inst, ant) < REACHED * inst.scale || ant.goneFor > GIVE_UP) {
    arrive(inst, ant)
    return
  }
  const pace = ant.pace * inst.scale * dt
  ant.steps += pace / inst.scale * STEPS_PER_PX
  walk(inst, ant, pace, dt)
}
function walk(inst, ant, pace, dt) {
  if (ant.home.isGround) walkGround(inst, ant, pace, dt)
  else if (ant.home.bark) walkBark(inst, ant, pace, dt)
  else walkLine(inst, ant, pace, dt)
  ant.shown = ant.home.isNest ? 1 : shownBy(inst, ant) * leafShare(ant)
}
//
// How much of it shows by a hole of the mound it goes into, or has come out of (see HOLE_DEEP).
//
function shownBy(inst, ant) {
  const isGoingIn = Boolean(ant.to?.isNest)
  if (!isGoingIn && ant.outAt === null) return 1
  const far = isGoingIn ? farOff(inst, ant) - REACHED * inst.scale : Math.abs(ant.at - ant.outAt) * AntPlace.pointOn(ant.home, ant.at, 0, inst.spot).long
  const share = Math.max(0, Math.min(1, far / HOLE_DEEP / inst.scale))
  if (!isGoingIn && share === 1) ant.outAt = null
  return share
}
//
// Leaves lie over some branches here and there.
//
function leafShare({ home, at, side }) {
  return home.line ? AntPlace.seenAt(home, at, side) : 1
}
function farOff({ spot }, ant) {
  if (ant.home.isGround) return Math.abs(ant.toX - ant.x)
  const { long, round } = AntPlace.pointOn(ant.home, ant.at, ant.side, spot)
  const along = Math.abs(ant.toAt - ant.at) * long
  return ant.home.bark ? Math.hypot(along, (ant.toSide - ant.side) * round) : along
}
//
// Along the ground's line, turned as it rises and falls.
//
function walkGround(inst, ant, pace, dt) {
  const way = Math.sign(ant.toX - ant.x)
  const y = overGround(inst, ant.x + way * REACHED * inst.scale)
  const steep = Math.atan2(y - ant.y, way * REACHED * inst.scale)
  turnTo(ant, steep, dt)
  ant.x += way * pace * Math.max(Math.abs(Math.cos(steep)), 1 / REACHED)
  const ground = overGround(inst, ant.x)
  ant.y = Math.min(ground, ant.y + (ground - ant.y) * Math.min(1, dt * TURN_RATE * 2))
}
//
// Along a line, over to one side of it and the other.
//
function walkLine(inst, ant, pace, dt) {
  const { long } = AntPlace.pointOn(ant.home, ant.at, ant.side, inst.spot)
  const way = Math.sign(ant.toAt - ant.at)
  const off = Math.max(-SIDE_PACE * dt, Math.min(SIDE_PACE * dt, ant.toSide - ant.side))
  ant.at += way * Math.min(pace / long, Math.abs(ant.toAt - ant.at))
  ant.side += off
  standOnLine(inst, ant, dt)
  const lean = Math.atan2(off * inst.scale, pace) * way
  turnTo(ant, inst.spot.a + (way < 0 ? Math.PI : 0) + lean, dt)
}
//
// Over a round trunk's bark, straight to its spot: as straight as one goes on a round thing.
//
function walkBark(inst, ant, pace, dt) {
  const { long, round } = AntPlace.pointOn(ant.home, ant.at, ant.side, inst.spot)
  const along = (ant.toAt - ant.at) * long
  const across = (ant.toSide - ant.side) * round
  const share = Math.min(1, pace / (Math.hypot(along, across) || 1))
  ant.at += (ant.toAt - ant.at) * share
  ant.side += (ant.toSide - ant.side) * share
  standOnLine(inst, ant, dt)
  turnTo(ant, Math.atan2(across, along), dt)
}
//
// Where its line is now; just come on to it, it gets there by and by. On one that stands on
// the ground it is never lower than the ground's line.
//
function standOnLine(inst, ant, dt) {
  const spot = AntPlace.pointOn(ant.home, ant.at, ant.side, inst.spot)
  const left = Math.max(0, 1 - dt * SETTLE_RATE)
  ant.offX *= left
  ant.offY *= left
  ant.x = spot.x + ant.offX
  ant.y = spot.y + ant.offY
  ant.home.bark && lieOnBark(ant, spot)
  if (ant.home.doors.length) ant.y = Math.min(ant.y, overGround(inst, ant.x))
}
//
// How the bark lies where it is (drawOnBark).
//
function lieOnBark({ lie }, { tx, ty, nx, ny, flat }) {
  lie.tx = tx
  lie.ty = ty
  lie.nx = nx
  lie.ny = ny
  lie.flat = flat
}
//
// Which way it looks on the screen.
//
function lookOf({ home, heading, lie }) {
  if (!home.bark) return heading
  const cos = Math.cos(heading)
  const sin = Math.sin(heading) * Math.max(BODY_HIGH, lie.flat)
  return Math.atan2(lie.ty * cos + lie.ny * sin, lie.tx * cos + lie.nx * sin)
}
function turnTo(ant, want, dt) {
  const off = want - ant.heading
  ant.heading += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * TURN_RATE)
}
//
// Tumbling down to the ground, whatever it was on.
//
function fly(inst, ant, dt) {
  const { home } = ant
  ant.vy += FALL * dt
  ant.x += ant.vx * dt
  ant.y += ant.vy * dt
  ant.heading += Math.sign(ant.vx) * TUMBLE * dt
  const ground = home.isGround ? home : groundUnder(inst, ant.x)
  if (ground) ant.x = Math.max(ground.x1, Math.min(ground.x2, ant.x))
  const floor = overGround(inst, ant.x)
  if (ant.y < floor || ant.vy < 0) return
  ant.y = floor
  ant.isFlying = false
  ground && ground !== home && moveTo(ant, ground)
  letGo(ant)
  ant.wait = DAZED
}
//
// Another one in place of the eaten: out of the nest, or anywhere where there is none.
//
function reborn(inst, ant, dt) {
  ant.rebornLeft -= dt
  if (ant.rebornLeft > 0) return
  const nest = inst.homes.find(({ birth }) => birth !== undefined)
  ant.isCaught = false
  ant.load = LOAD.NONE
  letGo(ant)
  moveTo(ant, nest ?? likelyHome(inst))
  pickSpot(ant, ant.home, Infinity)
  if (nest) ant.toAt = nest.birth
  ant.at = ant.toAt
  settle(inst, ant)
}
function moveTo(ant, home) {
  ant.from = ant.home
  ant.outAt = null
  ant.shown = 1
  countIn(ant.home, -1)
  ant.home = home
  countIn(home, 1)
}
function countIn(home, n) {
  home.n += n
  home.crew && (home.crew.n += n)
}
//
// At its spot: onto what it was going for, if anything; a stop, now and then; the next spot.
//
function arrive(inst, ant) {
  const isThere = ant.goneFor <= GIVE_UP
  if (isThere && ant.to) enter(inst, ant, ant.to)
  else if (isThere) {
    if (Math.random() < STOP.chance) ant.wait = STOP.least + Math.random() * STOP.range
    ant.load === LOAD.NONE && findLoad(ant)
  }
  ant.goneFor = 0
  pickNext(inst, ant)
}
//
// On to another place; what is wanted there is put down.
//
function enter(inst, ant, to) {
  const look = lookOf(ant)
  moveTo(ant, to)
  ant.heading = look
  if (to.takes?.includes(ant.load)) ant.load = LOAD.NONE
  if (!to.line) return
  ant.at = ant.onAt
  if (ant.from.isNest && !to.isNest) {
    ant.outAt = ant.at
    ant.shown = 0
  }
  ant.side = ant.onSide
  ant.toSide = ant.onSide
  const spot = AntPlace.pointOn(to, ant.at, ant.side, inst.spot)
  if (to.bark) ant.heading -= spot.a
  ant.offX = ant.x - spot.x
  ant.offY = ant.y - spot.y
}
//
// It takes up what lies where it is — outside only while there is room in the nest for one more to bring it.
//
function findLoad(ant) {
  const { home } = ant
  if (home.gives && Math.random() < PICK_UP) ant.load = home.gives
  if (home.nests?.length && home.stores.n < home.stores.most && Math.random() < FIND) ant.load = FINDS[Math.floor(Math.random() * FINDS.length)]
}
function pickNext(inst, ant) {
  const { home } = ant
  if (home.isGround) {
    pickOnGround(inst, ant)
    return
  }
  const isLoaded = ant.load !== LOAD.NONE
  const isCrowded = home.isNest && !ant.isDweller && home.crew.n > home.crew.most * ROOMY
  const leads = isLoaded || isCrowded || Math.random() < (home.lead ?? LEAD) ? home.leads.filter(({ to }) => mayGo(ant, to)) : []
  if (leads.length) {
    const onward = leads.filter(({ to }) => to !== ant.from)
    const ways = onward.length ? onward : leads
    goBy(ant, ways[Math.floor(Math.random() * ways.length)])
    return
  }
  if (home.ground && !isLoaded && !ant.isDweller && home.n > home.ants * STAY && Math.random() < (home.leave ?? LEAVE)) {
    const [door] = [...home.doors].sort((a, b) => Math.abs(a.at - ant.at) - Math.abs(b.at - ant.at) || Math.abs(doorSide(a) - ant.side) - Math.abs(doorSide(b) - ant.side))
    goBy(ant, { to: home.ground, at: door.at })
    if (home.bark) ant.toSide = doorSide(door)
    return
  }
  pickSpot(ant, home, NEAR_BY * inst.scale)
}
//
// Along the ground: home with what it carries, by the hole it has the least way to; up something near, or just on.
//
function pickOnGround(inst, ant) {
  const { home } = ant
  if (ant.load !== LOAD.NONE && home.nests.length) {
    goUp(ant, home.nests.reduce((best, door) => (Math.abs(door.x - ant.x) + door.way < Math.abs(best.x - ant.x) + best.way ? door : best)))
    return
  }
  const near = home.doors.filter(({ x, to }) => Math.abs(x - ant.x) < CLIMB_NEAR * inst.scale && mayGo(ant, to))
  if (near.length && Math.random() < CLIMB) {
    goUp(ant, near[Math.floor(Math.random() * near.length)])
    return
  }
  ant.to = null
  ant.toX = Math.max(home.x1, Math.min(home.x2, ant.x + (Math.random() < 0.5 ? -1 : 1) * (WALK.least + Math.random() * WALK.range) * inst.scale))
}
//
// Whether it goes on to a place: the nest's own keep to the nest, so does all that is carried there; one that brings
// something is let in, however many there are.
//
function mayGo(ant, place) {
  const isLoaded = ant.load !== LOAD.NONE
  if (!place.isNest && ant.home.isNest && (ant.isDweller || isLoaded)) return false
  if (place.isNest && isLoaded) return true
  if (place.isNest && !ant.home.isNest && place.crew.n >= place.crew.most) return false
  return place.n < place.most
}
//
// Along its line to where that leads on to another place (`toAt`: where on that one).
//
function goBy(ant, { to, at, toAt = 0 }) {
  ant.to = to
  ant.toAt = at
  ant.onAt = toAt
  ant.onSide = 0
}
//
// How far round a trunk a door at its foot is.
//
function doorSide({ side = 0 }) {
  return side
}
//
// Along the ground to what stands there.
//
function goUp(ant, door) {
  ant.to = door.to
  ant.toX = door.x
  ant.onAt = door.at
  ant.onSide = doorSide(door)
}
//
// Any spot of its place no farther than `reach`.
//
function pickSpot(ant, home, reach) {
  ant.to = null
  if (home.isGround) {
    ant.toX = home.x1 + Math.random() * (home.x2 - home.x1)
    return
  }
  const { long, round } = AntPlace.pointOn(home, ant.at, 0, {})
  const part = reach === Infinity ? 1 : reach / long
  const from = Math.max(0, Math.min(home.top, ant.at) - part)
  ant.toAt = from + Math.random() * (Math.min(home.top, ant.at + part) - from)
  if (home.bark && reach !== Infinity) ant.toSide = Math.max(-1, Math.min(1, ant.side + (Math.random() * 2 - 1) * reach * ROUND / round))
  else if (reach === Infinity || Math.random() < CROSS) ant.toSide = Math.random() * 2 - 1
}
//
// The sheet of its steps, side by side: too small a picture for the film grain to show on.
//
function bake(k) {
  bakedFor.add(k)
  const canvas = document.createElement('canvas')
  const frames = FRAMES * LOADS.length
  canvas.width = BODY.w * DENSITY * frames
  canvas.height = BODY.h * DENSITY
  const ctx = canvas.getContext('2d')
  ctx.scale(DENSITY, DENSITY)
  for (let i = 0; i < frames; i++) {
    ctx.save()
    ctx.translate(BODY.w * (i + 0.5), BODY.h / 2)
    paintAnt(ctx, Math.sin(i / FRAMES * Math.PI * 2), LOADS[Math.floor(i / FRAMES)])
    ctx.restore()
  }
  k.loadSprite(SPRITE, canvas, { sliceX: frames, singular: true, filter: 'linear' })
}
//
// One step of it, headed right: its legs by threes in turn (`swing` -1 … 1), what it
// carries held up before its head.
//
function paintAnt(ctx, swing, load) {
  const colors = CFG.visual.colors.palette.ant
  ctx.strokeStyle = colors.leg
  ctx.lineWidth = LEGS.wide
  ctx.beginPath()
  LEGS.at.forEach((x, i) => [-1, 1].forEach(side => {
    const turn = (i % 2 ? -side : side) * swing * LEGS.swing
    ctx.moveTo(x, 0)
    ctx.lineTo(x + LEGS.spread[i] + turn, side * LEGS.reach)
  }))
  ;[-1, 1].forEach(side => {
    ctx.moveTo(FEELER.from, 0)
    ctx.lineTo(FEELER.to, side * FEELER.half)
  })
  ctx.stroke()
  PARTS.forEach(({ x, rx, ry }) => {
    ctx.fillStyle = colors.body
    ctx.beginPath()
    ctx.ellipse(x, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = colors.shine
  ctx.beginPath()
  ctx.ellipse(PARTS[0].x, -PARTS[0].ry / 3, PARTS[0].rx / 2, PARTS[0].ry / 4, 0, 0, Math.PI * 2)
  ctx.fill()
  load !== LOAD.NONE && paintLoad(ctx, colors[load], LOAD_SHAPE[load])
}
function paintLoad(ctx, color, { x, rx, ry, turn }) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, 0, rx, ry, turn, 0, Math.PI * 2)
  ctx.fill()
}
