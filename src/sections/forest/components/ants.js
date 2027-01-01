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
// Now and then one finds a bit of a leaf, a white crumb, a seed or a dry needle, on the ground or on what stands there, and takes it home:
// down to the ground, by the nearest hole
// of the mound and the shortest way down to the stores, and is off for more. In the nest they carry the eggs about.
// Something may call one (visitorTo) and take it (take, leadTo, carry), throw it off (fling) or eat it (catchAnt):
// another comes out of the nest instead.
// On a branch in the crown one is lost to sight where leaves lie over it.
// Seen from above, the same at any turn: one little sheet of FRAMES steps, once with every
// load, all of the ants in one batch a layer. Those out of sight stand still.
//
export const LOAD = { NONE: 'none', EGG: 'egg', SEED: 'seed', NEEDLE: 'needle', LEAF: 'leaf', CRUMB: 'crumb' }
const LOADS = Object.values(LOAD)
const FINDS = [LOAD.LEAF, LOAD.CRUMB, LOAD.LEAF, LOAD.CRUMB, LOAD.SEED, LOAD.NEEDLE]
const SPRITE = 'forest-ant-v4'
const FRAMES = 4
const DENSITY = 2
const BODY = { w: 17, h: 9 }
//
// Its three parts along its body (px from the picture's middle, half sizes),
// its legs (where each pair stands, how far it swings), its feelers; what it carries, bigger than its head, for that is
// what is seen of it, with a contour LOAD_LINE wide; a leaf has a vein as well.
//
const PARTS = [{ x: -1.75, rx: 1.25, ry: 0.95 }, { x: 0, rx: 0.7, ry: 0.55 }, { x: 1.5, rx: 0.85, ry: 0.75 }]
const LEGS = { at: [-0.7, 0, 0.7], spread: [-0.8, 0, 0.8], reach: 2, swing: 0.55, wide: 0.32 }
const FEELER = { from: 2.1, to: 3.2, half: 0.8 }
const LOAD_SHAPE = {
  [LOAD.EGG]: { x: 3.5, rx: 1.25, ry: 0.85, turn: 0 },
  [LOAD.SEED]: { x: 3.7, rx: 1.6, ry: 1.2, turn: 0.4 },
  [LOAD.NEEDLE]: { x: 3.3, rx: 3.8, ry: 0.45, turn: 1.1 },
  [LOAD.LEAF]: { x: 4.4, rx: 3.2, ry: 1.9, turn: 0.6, isVeined: true },
  [LOAD.CRUMB]: { x: 4, rx: 1.95, ry: 1.7, turn: 0.3 }
}
const LOAD_LINE = 0.45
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
// Under the ground no more of them are than NEST_CROWD times those at first — with ROOMY of these there only those who
// bring something are let in, and those who carry nothing and do not live there go out — and a place is not left
// by the last STAY of its own.
//
const CROWD = 1.6
const NEST_CROWD = 1.25
const ROOMY = 0.65
const STAY = 0.6
//
// On a line it keeps to one side of it, goes for another one by CROSS as it picks a spot, over to it
// by SIDE_PACE a second.
//
const CROSS = 0.3
const SIDE_PACE = 0.9
const SETTLE_RATE = 5
//
// How often it takes up what is where it stops: out of the nest, in it; so many of those out of it have something at first;
// with it one goes CARRY_PACE as fast. Nothing is left to find within FIND_FAR px of the mound's holes.
//
const FIND = 0.3
const FIND_FAR = 130
const PICK_UP = 0.4
const AT_FIRST = 0.2
const CARRY_PACE = 0.8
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
// A bomb bursting no farther than BURST.reach px from it throws it away from there, the harder the nearer (`least` … `most` px/s, each by up
// to `mixed` of it harder or softer), up at least by `up` of it, each up to `fan` rad off the straight way. Down again it
// does not lie long (BURST.dazed of DAZED) but runs on the same way for RUN.sec s, RUN.pace times as fast as it walks.
//
const BURST = { reach: 190, least: 150, most: 380, mixed: 0.3, up: 0.75, fan: 0.5, dazed: 0.35 }
const RUN = { sec: 1.6, pace: 4, far: 400 }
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
 * @param {{x1: number, x2: number}|null} [cfg.stage=null] - With no view given to onUpdate, the X span drawn (they live past it all the same)
 * @returns {Object} Ants inst
 */
export function create({ k, places, grounds, groundAt, groundZ, scale = 1, carriedZ = null, count = null, stage = null }) {
  bakedFor.has(k) || bake(k)
  const inst = { k, groundAt, scale, carriedZ, isHidden: false, view: null, stage, ground: new Map(), groundAge: 0, ants: [], homes: [], usual: 0, v: k.vec2(0, 0), color: k.rgb(255, 255, 255), spot: {} }
  const homes = grounds.map(ground => ({ ...ground, isGround: true, z: groundZ, ants: Math.round((ground.x2 - ground.x1) / GROUND_STEP), doors: places.flatMap(({ doors }) => doors.filter(({ x }) => x > ground.x1 && x < ground.x2)) }))
  homes.forEach(ground => {
    ground.nests = ground.doors.flatMap(door => door.to.leads.filter(({ to }) => to.isNest).map(({ at }) => ({ ...door, way: Math.abs(at - door.at) * AntPlace.pointOn(door.to, at, 0, inst.spot).long })))
    ground.doors.forEach(({ to }) => (to.ground = ground))
  })
  inst.homes = [...homes, ...places]
  inst.out = waysTo(places.filter(place => !place.isNest && place.leads.some(({ to }) => to.isNest)))
  inst.stores = Object.fromEntries(FINDS.map(load => [load, waysTo(places.filter(({ takes }) => takes?.includes(load)))]))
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
 * A bomb has burst: all the ants about it fly apart and run away from there.
 * @param {Object} inst - Ants inst
 * @param {number} x - Where, world
 * @param {number} y
 */
export function onBurst(inst, x, y) {
  inst.ants.forEach(ant => {
    const far = Math.hypot(ant.x - x, ant.y - y)
    if (far > BURST.reach || !isFree(ant) || ant.home.isNest || !isShown(ant)) return
    const hard = (BURST.least + (BURST.most - BURST.least) * (1 - far / BURST.reach)) * (1 + (Math.random() * 2 - 1) * BURST.mixed)
    const way = Math.atan2(Math.min(ant.y - y, 0) - far * BURST.up, ant.x - x) + (Math.random() * 2 - 1) * BURST.fan
    fling(ant, Math.cos(way) * hard, Math.sin(way) * hard)
    ant.shown = 1
    ant.isScared = true
  })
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
    home, x: 0, y: 0, to: null, toX: 0, at: 0, side: 0, toAt: 0, toSide: 0, onAt: 0, offX: 0, offY: 0, from: null, outAt: null, shown: 1,
    wait: Math.random() * STOP.range, goneFor: 0, heading: Math.random() * Math.PI * 2, steps: Math.random() * FRAMES,
    pace: SPEED.least + Math.random() * SPEED.range, load: LOAD.NONE, isDweller, isLeaving: false, isCaught: false, rebornLeft: 0, isTaken: false, isCarried: false, isFlying: false, vx: 0, vy: 0, isScared: false, runLeft: 0
  }
  countIn(home, 1)
  pickSpot(ant, home, Infinity)
  ant.at = ant.toAt
  ant.side = ant.toSide
  settle(inst, ant)
  ant.shown = leafShare(ant)
  if (!home.isNest && nestsOf(home) && Math.random() < AT_FIRST) ant.load = anyFind()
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
  const { ants, v, carriedZ, isHidden } = inst
  if (isHidden) return
  const view = inst.view ?? inst.stage
  for (const ant of ants) {
    if ((ant.isCarried ? carriedZ : ant.home.z) !== z || ant.isCaught || (view && (ant.x < view.x1 - VIEW_PAD || ant.x > view.x2 + VIEW_PAD))) continue
    const { turn, showsUnder } = ant.home
    if (!isShown(ant) || ant.y < showsUnder) continue
    v.x = ant.x
    v.y = ant.y
    const angle = turn ? turnedBy(turn, v) : 0
    const fidget = ant.wait > 0 ? Math.sin(ant.wait * FIDGET.pace) * FIDGET.turn : 0
    drawAnt(inst, ant, ant.heading + fidget + angle)
  }
}
//
// One of them where `v` is (its looks handed over in the same object every time: there are dozens of them a frame).
//
function drawAnt(inst, ant, angle) {
  if (ant.shown <= 0) return
  const { k, v, scale, color } = inst
  const look = inst.look ??= { sprite: SPRITE, frame: 0, pos: v, width: BODY.w * scale, height: BODY.h * scale, anchor: 'center', angle: 0, color, opacity: 1 }
  look.frame = LOADS.indexOf(ant.load) * FRAMES + Math.floor(ant.steps) % FRAMES
  look.angle = angle * 180 / Math.PI
  look.opacity = ant.shown
  k.drawSprite(look)
}
//
// Takes a point along with what it is on, and tells how far that is turned there: bent by its own way, or rocking round its foot.
//
function turnedBy({ at, angle: angleNow, bend }, v) {
  if (bend) return bend(v)
  const angle = angleNow()
  angle && rockAbout(v, at, angle)
  return angle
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
  const pace = ant.pace * (ant.load === LOAD.NONE ? 1 : CARRY_PACE) * (ant.runLeft > 0 ? RUN.pace : 1) * inst.scale * dt
  ant.runLeft = Math.max(0, ant.runLeft - dt)
  ant.steps += pace / inst.scale * STEPS_PER_PX
  walk(inst, ant, pace, dt)
}
function walk(inst, ant, pace, dt) {
  if (ant.home.isGround) walkGround(inst, ant, pace, dt)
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
function leafShare({ home, at }) {
  return home.line ? AntPlace.seenAt(home, at) : 1
}
function farOff({ spot }, ant) {
  if (ant.home.isGround) return Math.abs(ant.toX - ant.x)
  return Math.abs(ant.toAt - ant.at) * AntPlace.pointOn(ant.home, ant.at, 0, spot).long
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
  if (ant.home.doors.length) ant.y = Math.min(ant.y, overGround(inst, ant.x))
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
  const ground = home.isGround ? home : groundUnder(inst, ant.x) ?? home.ground
  if (ground) ant.x = Math.max(ground.x1, Math.min(ground.x2, ant.x))
  const floor = overGround(inst, ant.x)
  if (ant.y < floor || ant.vy < 0) return
  ant.y = floor
  ant.isFlying = false
  ground && ground !== home && moveTo(ant, ground)
  letGo(ant)
  ant.wait = DAZED
  ant.isScared && runOn(ant)
}
//
// Thrown by a burst, on away from it.
//
function runOn(ant) {
  const { home, vx } = ant
  ant.isScared = false
  ant.wait = DAZED * BURST.dazed * (1 + Math.random())
  ant.runLeft = RUN.sec
  if (home.isGround) ant.toX = Math.max(home.x1, Math.min(home.x2, ant.x + Math.sign(vx) * RUN.far))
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
    ant.load === LOAD.NONE && findLoad(inst, ant)
  }
  ant.goneFor = 0
  pickNext(inst, ant)
}
//
// On to another place; what is wanted there is put down.
//
function enter(inst, ant, to) {
  moveTo(ant, to)
  if (to.takes?.includes(ant.load)) {
    ant.isLeaving = !ant.isDweller && ant.load !== LOAD.EGG
    ant.load = LOAD.NONE
  }
  if (!to.isNest) ant.isLeaving = false
  if (!to.line) return
  ant.at = ant.onAt
  if (ant.from.isNest && !to.isNest) {
    ant.outAt = ant.at
    ant.shown = 0
  }
  ant.side = 0
  ant.toSide = 0
  const spot = AntPlace.pointOn(to, ant.at, 0, inst.spot)
  ant.offX = ant.x - spot.x
  ant.offY = ant.y - spot.y
}
//
// It takes up what lies where it is — outside only while there is room in the nest for one more to bring it.
//
function findLoad({ scale }, ant) {
  const { home } = ant
  if (home.gives && Math.random() < PICK_UP) ant.load = home.gives
  const ground = !home.isNest && nestsOf(home)
  if (ground && ground.stores.n < ground.stores.most && Math.random() < FIND && ground.nests.every(({ x }) => Math.abs(x - ant.x) > FIND_FAR * scale)) ant.load = anyFind()
}
function anyFind() {
  return FINDS[Math.floor(Math.random() * FINDS.length)]
}
//
// The ground a home is on, or stands on, if a nest is to be reached from there.
//
function nestsOf(home) {
  const ground = home.isGround ? home : home.ground
  return ground?.nests.length ? ground : null
}
function pickNext(inst, ant) {
  const { home } = ant
  if (home.isGround) {
    pickOnGround(inst, ant)
    return
  }
  const isLoaded = ant.load !== LOAD.NONE
  const isOff = home.isNest && (ant.isLeaving || (!ant.isDweller && home.crew.n > home.crew.most * ROOMY))
  if (isLoaded && home.ground && !home.leads.some(({ to }) => to.isNest)) {
    goDown(ant)
    return
  }
  const way = home.isNest && (isLoaded ? inst.stores[ant.load]?.get(home) : isOff && inst.out.get(home))
  if (way) {
    goBy(ant, way)
    return
  }
  const leads = isLoaded || isOff || Math.random() < (home.lead ?? LEAD) ? home.leads.filter(({ to }) => mayGo(ant, to)) : []
  if (leads.length) {
    const onward = leads.filter(({ to }) => to !== ant.from)
    const ways = onward.length ? onward : leads
    goBy(ant, ways[Math.floor(Math.random() * ways.length)])
    return
  }
  if (home.ground && !isLoaded && !ant.isDweller && home.n > home.ants * STAY && Math.random() < (home.leave ?? LEAVE)) {
    goDown(ant)
    return
  }
  pickSpot(ant, home, NEAR_BY * inst.scale)
}
//
// The way through the nest to the nearest of some places: for each place of the nest, which of its leads to take.
//
function waysTo(goals) {
  const ways = new Map()
  const met = new Set(goals)
  met.forEach(place => place.leads.forEach(({ to }) => {
    if (!to.isNest || met.has(to)) return
    met.add(to)
    ways.set(to, to.leads.find(lead => lead.to === place))
  }))
  return ways
}
//
// Along its line down to the ground, by the nearer end that stands there.
//
function goDown(ant) {
  const { ground, doors } = ant.home
  goBy(ant, { to: ground, at: doors.reduce((best, { at }) => (Math.abs(at - ant.at) < Math.abs(best - ant.at) ? at : best), doors[0].at) })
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
  if (place.isNest && !ant.home.isNest && place.crew.n >= place.crew.most * ROOMY) return false
  return place.n < place.most
}
//
// Along its line to where that leads on to another place (`toAt`: where on that one).
//
function goBy(ant, { to, at, toAt = 0 }) {
  ant.to = to
  ant.toAt = at
  ant.onAt = toAt
}
//
// Along the ground to what stands there.
//
function goUp(ant, { to, x, at }) {
  ant.to = to
  ant.toX = x
  ant.onAt = at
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
  const part = reach === Infinity ? 1 : reach / AntPlace.pointOn(home, ant.at, 0, {}).long
  const from = Math.max(0, Math.min(home.top, ant.at) - part)
  ant.toAt = from + Math.random() * (Math.min(home.top, ant.at + part) - from)
  if (reach === Infinity || Math.random() < CROSS) ant.toSide = Math.random() * 2 - 1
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
  load !== LOAD.NONE && paintLoad(ctx, colors, load)
}
function paintLoad(ctx, colors, load) {
  const { x, rx, ry, turn, isVeined } = LOAD_SHAPE[load]
  ctx.fillStyle = colors[load]
  ctx.strokeStyle = colors.contour
  ctx.lineWidth = LOAD_LINE
  ctx.translate(x, 0)
  ctx.rotate(turn)
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  if (isVeined) {
    ctx.moveTo(-rx, 0)
    ctx.lineTo(rx, 0)
  }
  ctx.stroke()
}
