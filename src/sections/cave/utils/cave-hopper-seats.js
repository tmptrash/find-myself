import * as DenRoot from '../components/cave-den-root.js'
import * as DryFlowers from '../components/cave-dry-flowers.js'
import * as GlowShroom from '../components/cave-glow-shroom.js'
import * as Lantern from '../components/cave-lantern.js'
import * as PoolRoot from '../components/cave-pool-root.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as ThornShooter from '../components/cave-thorn-shooter.js'
import * as Front from './cave-front.js'
//
// Everything a grasshopper leaps at and sits on besides the soil, which it
// walks (Hopper's cfg.eyes): the living stalk-eyes, the dry flowers' heads, a
// withered thorn shooter's dry stalk, the big stones, the
// small plants' tops, the glowing mushrooms' caps, the lantern mushroom's cap, the
// roots drops fall from (ROOT) and the last hall's big root (TREE: TREE_PARTS, one on each)
// — and the hero himself, his head, while he stands still (HERO_STILL s
// before the first leaps at him; two at the most, one a side): the moment he
// moves or jumps they spring off him.
//
// A leap goes at a kind first (CHANCE: how often each is taken of those within
// reach), then at any of that kind there: picked all alike, the many small
// plants would leave nothing for the few flowers and for him. But for a
// stalk-eye none carries two of them. The stakes' points are no seat: among them it comes down
// onto the soil itself.
//
export const KIND = { EYE: 'eye', FLOWER: 'flower', STICK: 'stick', STONE: 'stone', PLANT: 'plant', SHROOM: 'shroom', CAP: 'cap', ROOT: 'root', TREE: 'tree', HERO: 'hero' }
const CHANCE = { eye: 1, flower: 1.2, stick: 1.2, stone: 1, plant: 0.8, shroom: 1, cap: 0.7, root: 1.2, tree: 1.2, hero: 3 }
const HERO_STILL = 1.2
//
// Nearer than LEAP_LEAST px it does not leap at a thing: it is there.
//
const LEAP_LEAST = 40
//
// His head: a circle of HEAD_R px, its middle HEAD_DY px from his; each of the
// two sits within HEAD_FAN rad of its top, on its side of it.
//
const HEAD_R = 17
const HEAD_DY = -7
const HEAD_FAN = 0.85
//
// A dry stalk is sat on from STALK_FROM of its height up, STALK_HALF of its
// foot's width out of its middle line.
//
const STALK_FROM = 0.35
const STALK_HALF = 0.3
//
// Of a root it takes this part of its way from the ground to its tip (share: the drops' own end is let be), of the big
// one these, standing ROOT_OUT of its width out of its middle line.
//
const ROOT_PART = [0.12, 0.84]
const TREE_PARTS = [[0.18, 0.4], [0.42, 0.62], [0.64, 0.97]]
const ROOT_OUT = 0.55
const UP = -Math.PI / 2

/**
 * Gathers all there is to sit on.
 * @param {Object} cfg
 * @param {Array<Object>} cfg.eyes - The living stalk-eyes
 * @param {Object} cfg.flowers - The dry flowers (DryFlowers inst)
 * @param {Array<Object>} cfg.shooters - The thorn shooters
 * @param {Object} cfg.front - The stones and the plants (Front inst)
 * @param {Array<Object>} cfg.shrooms - The glowing mushrooms
 * @param {Object} cfg.lantern - The lantern mushroom
 * @param {Array<Object>} cfg.roots - The roots drops fall from (PoolRoot insts)
 * @param {Object} cfg.tree - The last hall's big root (DenRoot inst)
 * @param {() => {x: number, y: number, still: number}|null} cfg.heroAt - The hero's middle as he is drawn and how long he has stood still (s); null while he is not about
 * @param {(kind: string) => boolean} cfg.isShown - Whether a kind is drawn (the layers panel)
 * @param {(seat: number) => boolean} cfg.isTaken - Whether a grasshopper sits on it
 * @returns {Object} Seats inst
 */
export function create(cfg) {
  const seats = [
    ...cfg.eyes.map((eye, i) => ({ kind: KIND.EYE, i })),
    ...cfg.flowers.flowers.map((flower, i) => ({ kind: KIND.FLOWER, i })),
    ...cfg.shooters.map((shooter, i) => ({ kind: KIND.STICK, i })),
    ...Front.stoneTops().map(top => ({ kind: KIND.STONE, x: top.x, y: top.y })),
    ...Front.plantTops().map(perch => ({ kind: KIND.PLANT, perch })),
    ...cfg.shrooms.flatMap((shroom, i) => shroom.caps.map(cap => ({ kind: KIND.SHROOM, i, cap }))),
    ...Lantern.capSpots(cfg.lantern).map(spot => ({ kind: KIND.CAP, x: spot.x, y: spot.y })),
    ...cfg.roots.map(root => ({ kind: KIND.ROOT, root, x: PoolRoot.lineOf(root)[0].x, y: PoolRoot.lineOf(root)[0].y, part: ROOT_PART })),
    ...TREE_PARTS.map(part => ({ kind: KIND.TREE, part })),
    { kind: KIND.HERO, side: -1 },
    { kind: KIND.HERO, side: 1 }
  ]
  return { ...cfg, seats, at: { x: 0, y: 0, nx: 0, ny: -1 }, ends: [{ x: 0, y: 0 }, { x: 0, y: 0 }], spot: { bulb: true, a: UP, u: 1, side: 1 } }
}

/**
 * What kind of thing a seat is on.
 * @param {Object} inst - Seats inst
 * @param {number} i - Its number (-1: none)
 * @returns {string|null} One of KIND
 */
export function kindOf(inst, i) {
  return inst.seats[i]?.kind ?? null
}

/**
 * A seat to leap at from a point (see CHANCE).
 * @param {Object} inst - Seats inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - How far off at the most (px)
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 * @returns {number} Its number (-1: none)
 */
export function pick(inst, x, y, r, view) {
  const found = new Map()
  for (let i = 0; i < inst.seats.length; i++) {
    const d = distanceTo(inst, i, x, y, r, view)
    if (d > r || d < LEAP_LEAST) continue
    const { kind } = inst.seats[i]
    found.has(kind) || found.set(kind, [])
    found.get(kind).push(i)
  }
  let roll = Math.random() * [...found.keys()].reduce((sum, kind) => sum + CHANCE[kind], 0)
  for (const [kind, list] of found) {
    roll -= CHANCE[kind]
    if (roll < 0) return list[Math.floor(Math.random() * list.length)]
  }
  return -1
}

/**
 * The seat nearest a point.
 * @param {Object} inst - Seats inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - How far off at the most (px)
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 * @returns {number} Its number (-1: none)
 */
export function nearest(inst, x, y, r, view) {
  let best = -1
  let near = r
  for (let i = 0; i < inst.seats.length; i++) {
    const d = distanceTo(inst, i, x, y, near, view)
    d <= near && (near = d, best = i)
  }
  return best
}

/**
 * How far a point is from the place on a seat nearest to it.
 * @param {Object} inst - Seats inst
 * @param {number} i - Its number
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{bulb: boolean, a: number, u: number, side: number}} spot - Written: that place
 * @returns {number} Px (Infinity: it may not be sat on now)
 */
export function near(inst, i, x, y, spot) {
  const seat = inst.seats[i]
  if (seat.kind === KIND.EYE) return StalkEye.nearestSpot(inst.eyes[seat.i], x, y, spot)
  if (inst.isTaken(i)) return Infinity
  if (seat.kind === KIND.FLOWER) return DryFlowers.nearestSeat(inst.flowers, seat.i, x, y, spot)
  spot.bulb = !isLong(seat)
  spot.a = seat.kind === KIND.HERO ? angleFrom(inst, x, y) : UP
  seat.part && nearestOnRoot(inst, seat, x, y, spot)
  seat.kind === KIND.STICK && nearestOnStalk(inst.shooters[seat.i], x, y, spot)
  return placeOf(inst, i, spot, inst.at) ? Math.hypot(x - inst.at.x, y - inst.at.y) : Infinity
}

/**
 * The place on the hero's head nearest a point, free and to be sat on right now (he stands, however short a
 * time: a cornered one's leap at him).
 * @param {Object} inst - Seats inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{bulb: boolean, a: number, u: number, side: number}} spot - Written: that place
 * @returns {number} The seat's number (-1: none)
 */
export function onHero(inst, x, y, spot) {
  const first = inst.seats.findIndex(seat => seat.kind === KIND.HERO)
  const best = near(inst, first, x, y, spot) <= near(inst, first + 1, x, y, spot) ? first : first + 1
  return near(inst, best, x, y, spot) < Infinity ? best : -1
}

/**
 * Where a place on a seat is now, as it sways or walks.
 * @param {Object} inst - Seats inst
 * @param {number} i - Its number
 * @param {{bulb: boolean, a: number, u: number, side: number}} spot - The place
 * @param {{x: number, y: number, nx: number, ny: number}} out - Written: the point, the way out of it there
 * @returns {boolean} False when it may not be sat on now
 */
export function placeOf(inst, i, spot, out) {
  const seat = inst.seats[i]
  if (!inst.isShown(seat.kind)) return false
  if (seat.kind === KIND.EYE) return StalkEye.landingAt(inst.eyes[seat.i], spot, out)
  if (seat.kind === KIND.STICK) return onStalk(inst.shooters[seat.i], spot, out)
  if (seat.part) return onRoot(inst, seat, spot, out)
  if (seat.kind === KIND.HERO) return onHead(inst, seat, spot, out)
  out.nx = 0
  out.ny = -1
  spot.bulb = true
  if (seat.kind === KIND.FLOWER) DryFlowers.seatAt(inst.flowers, seat.i, spot, out)
  else if (seat.kind === KIND.PLANT) Front.topAt(inst.front, seat.perch, out)
  else if (seat.kind === KIND.SHROOM) GlowShroom.capAt(inst.shrooms[seat.i], seat.cap, out)
  else {
    out.x = seat.x
    out.y = seat.y
  }
  return true
}

/**
 * Whether nothing shakes it off there: it leaves by itself.
 * @param {Object} inst - Seats inst
 * @param {number} i - Seat number
 * @returns {boolean}
 */
export function isCalm(inst, i) {
  return kindOf(inst, i) !== KIND.EYE
}

/**
 * A grasshopper came down on a seat, or sprang off it: what is light dips.
 * @param {Object} inst - Seats inst
 * @param {number} i - Seat number
 * @param {number} vx - How fast it went, across (px/s)
 */
export function nudge(inst, i, vx) {
  const seat = inst.seats[i]
  seat.kind === KIND.FLOWER && DryFlowers.nudge(inst.flowers, seat.i, vx)
  seat.kind === KIND.PLANT && Front.nudge(inst.front, seat.perch, vx)
  seat.kind === KIND.ROOT && PoolRoot.nudge(seat.root, vx)
  seat.kind === KIND.SHROOM && GlowShroom.nudge(inst.shrooms[seat.i], vx)
}

/**
 * A grasshopper's time on a seat is up: a stalk-eye jerks it off.
 * @param {Object} inst - Seats inst
 * @param {number} i - Seat number
 * @param {number} vx - How fast it leaves, across (px/s)
 */
export function shake(inst, i, vx) {
  const seat = inst.seats[i]
  seat.kind === KIND.EYE ? StalkEye.shake(inst.eyes[seat.i], true) : nudge(inst, i, -vx)
}
//
// How far a seat is from a point: Infinity for one out of sight, taken, or
// not to be sat on now — or, for the hero, not standing long enough yet.
//
function distanceTo(inst, i, x, y, r, view) {
  const seat = inst.seats[i]
  if (seat.x !== undefined && !seat.part && (Math.abs(seat.x - x) > r || Math.abs(seat.y - y) > r)) return Infinity
  if (seat.perch && (Math.abs(seat.perch.x - x) > r || Math.abs(seat.perch.y - y) > r)) return Infinity
  if (seat.kind === KIND.HERO && !((inst.heroAt()?.still ?? 0) >= HERO_STILL)) return Infinity
  const { at, spot } = inst
  spot.bulb = !isLong(seat)
  spot.a = UP
  spot.u = seat.part ? (seat.part[0] + seat.part[1]) / 2 : 1
  if (!placeOf(inst, i, spot, at)) return Infinity
  if (at.x < view.left || at.x > view.right || at.y < view.top || at.y > view.bottom) return Infinity
  const d = Math.hypot(at.x - x, at.y - y)
  return d > r || (seat.kind !== KIND.EYE && inst.isTaken(i)) ? Infinity : d
}
//
// On the hero's head while he stands, on the seat's side of it.
//
function onHead(inst, seat, spot, out) {
  const hero = inst.heroAt()
  if (!hero || hero.still <= 0) return false
  const off = Math.max(0, Math.min(HEAD_FAN, Math.abs(spot.a - UP)))
  spot.a = UP + seat.side * off
  out.nx = Math.cos(spot.a)
  out.ny = Math.sin(spot.a)
  out.x = hero.x + out.nx * HEAD_R
  out.y = hero.y + HEAD_DY + out.ny * HEAD_R
  return true
}
function angleFrom(inst, x, y) {
  const hero = inst.heroAt()
  return hero ? Math.atan2(y - hero.y - HEAD_DY, x - hero.x) : UP
}
//
// Whether it is sat on along its length, on one side of it.
//
function isLong(seat) {
  return seat.kind === KIND.STICK || Boolean(seat.part)
}
//
// On a root, `spot.u` of the way along it (within the seat's part of it), on its `spot.side`.
//
function onRoot(inst, seat, spot, out) {
  const last = lastOf(seat)
  const at = Math.max(seat.part[0], Math.min(seat.part[1], spot.u)) * last
  const i = Math.min(last - 1, Math.floor(at))
  const [a, b] = inst.ends
  pointOf(inst, seat, i, a)
  pointOf(inst, seat, i + 1, b)
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const off = widthOf(seat, i) * ROOT_OUT
  spot.bulb = false
  out.nx = -(b.y - a.y) / len * spot.side
  out.ny = (b.x - a.x) / len * spot.side
  out.x = a.x + (b.x - a.x) * (at - i) + out.nx * off
  out.y = a.y + (b.y - a.y) * (at - i) + out.ny * off
  return true
}
function nearestOnRoot(inst, seat, x, y, spot) {
  const last = lastOf(seat)
  const [a, b] = inst.ends
  let best = Infinity
  let near = 0
  for (let i = Math.ceil(seat.part[0] * last); i <= seat.part[1] * last; i++) {
    pointOf(inst, seat, i, a)
    const d = Math.hypot(a.x - x, a.y - y)
    d < best && (best = d, near = i)
  }
  const i = Math.min(near, last - 1)
  pointOf(inst, seat, i, a)
  pointOf(inst, seat, i + 1, b)
  spot.u = near / last
  spot.side = (x - a.x) * -(b.y - a.y) + (y - a.y) * (b.x - a.x) < 0 ? -1 : 1
}
function lastOf(seat) {
  return seat.kind === KIND.TREE ? DenRoot.BIG_ROWS : PoolRoot.lineOf(seat.root).length - 1
}
function pointOf(inst, seat, i, out) {
  seat.kind === KIND.TREE ? DenRoot.pointAt(inst.tree, i, out) : PoolRoot.pointAt(seat.root, i, out)
}
function widthOf(seat, i) {
  return seat.kind === KIND.TREE ? DenRoot.widthAt(i) : PoolRoot.lineOf(seat.root)[i].w
}
//
// On a withered shooter's stalk, `spot.u` of the way up it, on its
// `spot.side`.
//
function onStalk(shooter, spot, out) {
  const pts = ThornShooter.dryStalk(shooter)
  if (!pts) return false
  const at = Math.max(STALK_FROM, Math.min(1, spot.u)) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(at))
  const a = pts[i]
  const b = pts[i + 1]
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
  out.nx = -(b.y - a.y) / len * spot.side
  out.ny = (b.x - a.x) / len * spot.side
  out.x = a.x + (b.x - a.x) * (at - i) + out.nx * shooter.wBase * STALK_HALF
  out.y = a.y + (b.y - a.y) * (at - i) + out.ny * shooter.wBase * STALK_HALF
  return true
}
function nearestOnStalk(shooter, x, y, spot) {
  const pts = ThornShooter.dryStalk(shooter)
  if (!pts) return
  let best = Infinity
  pts.forEach((pt, i) => {
    const d = Math.hypot(pt.x - x, pt.y - y)
    if (d >= best || i / (pts.length - 1) < STALK_FROM) return
    best = d
    spot.u = i / (pts.length - 1)
    spot.side = x < pt.x ? -1 : 1
  })
}
