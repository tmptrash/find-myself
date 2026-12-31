import * as BakeCache from '../../../utils/bake-cache.js'
import * as InkAtlas from '../../../utils/ink-atlas.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
import * as Sway from '../utils/cave-soft-sway.js'
//
// The dry flowers of the corridor under the lake (Layout.DRY_FLOWERS):
// flowers of eight kinds gone to straw (LOOKS) — a papery lantern, bells
// with curled rims, a bud sunk among its leaves, a fan of stiff rays, a
// closed bud with its petals' tips turned out, a frilled hood, a seed cone
// under drooping rays, a string of pods —, most with their heads hanging
// heavy off a bent-over stalk, rusty olive leaves on it. At its foot a root
// arches out on either side and goes into the soil where it comes
// down (a hump), and from there, on some sides, a second one goes on (an
// outer hump: ARCH): that is where the woodlice come to gnaw (cave-eco.js:
// spots). A bite takes a mouthful out of the hump, a wide gap through it at
// the third (it grows back a step every REGROW s), crumbs fly and the
// flower shudders; it leans softly from its foot when the hero passes by.
//
// They are painted (wilted_flowers.png): each kind in two pieces — its
// stalk with the leaves and the smaller heads on it, its main head —, and
// four root pieces for any of them, in cells of a sheet, PER_PX of its px a
// world px (SHEET). The root piece is painted on level ground and
// laid over the soil of where it stands, column by column. No two of
// them look one: each has a height of its own, its stalk bowed more or less
// (bowAt: the more the higher up), its head bigger or smaller.
//
// Baked once per live k into atlases of PAGE_ROWS flowers (grained): for every flower its
// stalk (a strip, turned about its foot as a mesh when it sways), its head
// (turned with the stalk's top) and the two halves of its root piece, each
// with its hump in every state. All of one draws from one texture.
//
const SPRITE = 'cave0-dry-flowers'
const PAGE_ROWS = 7
const BAKE_OVER = 2
const CELL_EDGE = 1
const GRAIN_SEED = 5821
const C = CAVE_CFG.dryFlower
//
// The sheet: SHEET.cols cells of `w` px in a row — the stalks, `stalk.h` px
// high, their foot at (footX, footY) of the cell, from `stalk.y` down; the
// heads, HEAD_PX px square round the middle of cells `head.h` high; the
// root pieces, their foot at (footX, root.footY) of the cell.
//
const PER_PX = 3
const SHEET = { cols: 4, w: 360, footX: 180, footY: 300, stalk: { y: 0, h: 320 }, head: { y: 640, h: 240 }, root: { y: 1120, h: 354 } }
const HEAD_PX = 192
const ROOT_PIECES = 4
//
// The painted flowers, in the sheet's order: the way each leans, how high
// it was painted (`top`), its head's middle and the end of the stalk
// it hangs from (`neck`), both off its foot, how far off the head's middle
// a grasshopper sits (`seat`) — all in px of the sheet.
//
const LOOKS = {
  [Layout.FLOWER.LANTERN]: { cell: 0, lean: 1, top: 277, head: { x: 64, y: -157 }, neck: { x: 58, y: -214 }, seat: 50 },
  [Layout.FLOWER.BELLS]: { cell: 1, lean: -1, top: 281, head: { x: -69, y: -163 }, neck: { x: -62, y: -218 }, seat: 44 },
  [Layout.FLOWER.ROSETTE]: { cell: 2, lean: 1, top: 180, head: { x: 7, y: -87 }, neck: { x: 4, y: -34 }, seat: 48 },
  [Layout.FLOWER.FAN]: { cell: 3, lean: 1, top: 288, head: { x: 74, y: -196 }, neck: { x: 40, y: -176 }, seat: 76 },
  [Layout.FLOWER.BUD]: { cell: 4, lean: -1, top: 280, head: { x: -55, y: -149 }, neck: { x: -52, y: -218 }, seat: 54 },
  [Layout.FLOWER.HOOD]: { cell: 5, lean: 1, top: 278, head: { x: 67, y: -164 }, neck: { x: 62, y: -218 }, seat: 50 },
  [Layout.FLOWER.CONE]: { cell: 6, lean: -1, top: 269, head: { x: -63, y: -161 }, neck: { x: -58, y: -208 }, seat: 54 },
  [Layout.FLOWER.PODS]: { cell: 7, lean: 1, top: 273, head: { x: 102, y: -156 }, neck: { x: 98, y: -196 }, seat: 36 }
}
const TAU = Math.PI * 2
const HALF = 0.5
const RAD_TO_DEG = 180 / Math.PI
//
// The stalk's picture is as wide as its cell, with STALK_PAD px over its height
// and STALK_FOOT px under its foot; turned as a mesh of BEND_ROWS rows. It is bowed a strip of BOW_STEP canvas px at a time.
//
const BOW_STEP = 2
const STALK_PAD = 14
const STALK_FOOT = 6
const BEND_ROWS = 9
//
// A grasshopper sits on a head's upper side (nearestSeat, seatAt):
// its look's `seat` off its middle, no lower down its sides than SEAT_SIDE rad off
// level. It comes down on it with SEAT_KICK of its speed; the head dips
// that way.
//
const SEAT_SIDE = 0.6
const SEAT_KICK = 0.09
const GOLDEN = 2.39996
//
// The root piece: GROUND_HALF px either side of the foot, from GROUND_UP
// over it to GROUND_DOWN under it, in two halves (each GROUND_LAP px over
// the middle: no seam between them), laid GROUND_STEP px at a time. A
// hump is gnawed HUMP_X px off the foot; its root is looked for down a
// column from HUMP_UP px over the ground there, at most HUMP_MOST px thick.
//
const GROUND_HALF = 60
const GROUND_UP = 34
const GROUND_DOWN = 84
const GROUND_LAP = 1
const GROUND_STEP = 0.5
const SIDES = [-1, 1]
const HUMP_X = 22
const HUMP_UP = 30
const HUMP_MOST = 14
const HUMP_SOLID = 128
const CRUMB_LIE = 11
const CRUMB_LAID = 1.4
const CRUMBS_A_STATE = 3
const RGBA = 4
const HUMP_STATES = 4
//
// What each state's bite takes out of the hump, on top of those before it:
// round mouthfuls `r` px wide either side of their middle, `x` px off the
// foot, `deep` of the root's thickness down from its top there (1: through
// all of it, BITE_THROUGH px past either side: no shreds left in the air) —
// in from where the woodlouse stands, its own body never over them; from
// BITE_TEETH-toothed edges (uneven by BITE_RAGGED of r) CUT_RIM px of pale
// fresh wood shows. The soil under it stays (BITE_OVER_SOIL px short of it).
//
const BITES = [
  [],
  [{ x: 22, r: 4.4, deep: 0.3 }],
  [{ x: 21, r: 4.8, deep: 1 }, { x: 16.5, r: 4, deep: 0.35 }],
  [{ x: 15.5, r: 4.8, deep: 1 }, { x: 25, r: 4.2, deep: 1 }]
]
const BITE_THROUGH = 4
const BITE_TEETH = 11
const BITE_RAGGED = 0.3
const BITE_OVER_SOIL = 0.5
const CUT_RIM = 1.3
const REGROW = 20
//
// A woodlouse gnawing a hump stands with its jaws at its outer side: its
// middle MOUTH_REACH px farther out from the foot than HUMP_X, its head
// toward the flower.
//
const MOUTH_REACH = 27
//
// An outer hump: one half of a painted root piece on its own (ARCHES),
// as it lies on level ground, without the flower's
// middle roots (over the ground from ARCH.archX px off its start, in the soil only
// what is past ARCH.rootX, down to ARCH.down px), its start ARCH.at px off
// the foot, ARCH.size of the first one's size, turned to the soil's slope
// there (over ARCH.span px), sunk ARCH.sink px. In every state, on an atlas
// for all the flowers.
//
const ARCH = { at: 34, size: 0.86, archX: 3, rootX: 27, down: 40, span: 40, sink: 1 }
const ARCHES = [{ root: 0, side: 1 }, { root: 1, side: 1 }, { root: 2, side: -1 }, { root: 3, side: -1 }]
const ARCH_SPRITE = 'cave0-dry-flower-roots'
const ARCH_SEED = 5839
//
// The sway (cave-soft-sway.js): the whole stalk leans from its foot as the
// hero runs by (his feet no higher than its tip nor STALK_PAD px under its
// foot), GIVE of the common sway: dry, they give way only a little. A bite flicks it BITE_KICK px/s, a chew trembles it CHEW_KICK.
//
const GIVE = 0.65
const BITE_KICK = 14
const CHEW_KICK = 3
//
// Crumbs off a bitten root: thrown up, falling at CRUMB_G, gone after
// CRUMB_LIFE s on the ground they fell to.
//
const CRUMB_SLOTS = 32
const CRUMBS_A_BITE = 8
const CRUMB_G = 260
const DT_MOST = 1 / 30
const CRUMB_LIFE = 1.4
const CRUMB_SIZE = 1.8
const CRUMB_SPREAD = 34
const CRUMB_UP = 30
//
// A body is on a stalk within TOUCH_HALF px of its middle (meets).
//
const TOUCH_HALF = 4
const bakedFor = new WeakMap()
const ROWS_BAKE = '-rows'
const laidPixels = new WeakMap()

/**
 * The dry flowers standing on their platform's soil, their pictures baked
 * on this live k once.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Dry flowers inst
 */
export function create(k) {
  if (!bakedFor.has(k)) bakedFor.set(k, { looks: bake(k), arches: bakeArches(k) })
  const { looks, arches } = bakedFor.get(k)
  return {
    k,
    arches,
    flowers: looks.map((look, i) => ({
      ...look,
      foot: { x: look.x, y: look.ground },
      mesh: Sway.createMesh(k, look.sprite, BEND_ROWS),
      span: { x1: look.x, x2: look.x, y1: look.ground - look.tall, y2: look.ground + STALK_PAD },
      sway: Sway.create({ tall: look.tall, phase: i * GOLDEN, give: GIVE }),
      humps: [...SIDES.map((way, side) => ({ way, x: way * HUMP_X, feet: look.humpFeet[side], state: 0, regrow: REGROW })), ...look.outer.map(hump => ({ ...hump }))]
    })),
    crumbs: Array.from({ length: CRUMB_SLOTS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, floor: 0, left: 0, pale: false })),
    crumbNext: 0,
    pos: k.vec2(0, 0),
    headAt: { x: 0, y: 0 },
    crumbDark: k.Color.fromHex(C.crumb),
    crumbPale: k.Color.fromHex(C.cut)
  }
}

/**
 * Where a woodlouse stands to gnaw each hump: on which floor (its id), its middle's world X, the way
 * it faces (toward the flower), which flower and which of its humps (0:
 * left, 1: right, the outer ones after them).
 * @param {Object} inst - Dry flowers inst
 * @returns {Array<{on: string, x: number, dir: number, flower: number, side: number}>}
 */
export function spots(inst) {
  return inst.flowers.flatMap((flower, i) => flower.humps.map((hump, side) => ({ on: flower.on, x: flower.x + hump.x + hump.way * MOUTH_REACH, dir: -hump.way, flower: i, side })))
}

/**
 * How many steps the hump at a spot is eaten down by now (0: whole).
 * @param {Object} inst - Dry flowers inst
 * @param {{flower: number, side: number}} spot - The spot (see spots)
 * @returns {number}
 */
export function eaten(inst, spot) {
  return inst.flowers[spot.flower].humps[spot.side].state
}

/**
 * Whether a body is on a flower now: on its stalk or on its head as they
 * sway.
 * @param {Object} inst - Dry flowers inst
 * @param {number} i - Which flower
 * @param {{x1: number, x2: number, y1: number, y2: number}} body - The body's box (world px)
 * @returns {boolean}
 */
export function meets(inst, i, body) {
  const { foot, tall, headR } = inst.flowers[i]
  if (body.y1 > foot.y || body.y2 < foot.y - tall) return false
  if (body.x1 <= foot.x + TOUCH_HALF && body.x2 >= foot.x - TOUCH_HALF) return true
  const head = headOf(inst, i)
  return body.x1 <= head.x + headR && body.x2 >= head.x - headR && body.y1 <= head.y + headR && body.y2 >= head.y - headR
}

/**
 * Runs the sway, the humps growing back and the crumbs on by a frame.
 * @param {Object} inst - Dry flowers inst
 * @param {Array<Object>} swayers - Who is about (Sway.onUpdate)
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, swayers, dt) {
  const step = Math.min(dt, DT_MOST)
  const time = inst.k.time()
  for (let i = 0; i < inst.flowers.length; i++) {
    Sway.onUpdate(inst.flowers[i].sway, swayers, inst.flowers[i].span, dt, time)
    regrow(inst.flowers[i], dt)
  }
  for (let i = 0; i < inst.crumbs.length; i++) fall(inst.crumbs[i], step)
}

/**
 * A woodlouse bites a piece off a hump: a deeper notch, crumbs, the flower
 * shudders.
 * @param {Object} inst - Dry flowers inst
 * @param {{flower: number, side: number, dir: number}} spot - The spot it gnaws at (see spots)
 * @param {number} x - World X of its mouth
 * @param {number} y - World Y of its mouth
 */
export function bite(inst, spot, x, y) {
  const flower = inst.flowers[spot.flower]
  const hump = flower.humps[spot.side]
  hump.state = Math.min(HUMP_STATES - 1, hump.state + 1)
  hump.regrow = REGROW
  flower.sway.speed += spot.dir * BITE_KICK
  for (let i = 0; i < CRUMBS_A_BITE; i++) throwCrumb(inst, x, y, hump.feet, i % 2 === 0)
}

/**
 * A woodlouse chews at a hump (at every dip of its head): the flower
 * trembles.
 * @param {Object} inst - Dry flowers inst
 * @param {{flower: number}} spot - The spot it gnaws at
 */
export function chew(inst, spot) {
  inst.flowers[spot.flower].sway.speed += (Math.random() < HALF ? -1 : 1) * CHEW_KICK
}

/**
 * How far a point is from the place on a flower's head nearest to it that
 * can be sat on (see SEAT_SIDE).
 * @param {Object} inst - Dry flowers inst
 * @param {number} i - Which flower
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{bulb: boolean, a: number}} spot - Written: that place
 * @returns {number} Px
 */
export function nearestSeat(inst, i, x, y, spot) {
  const head = headOf(inst, i)
  const r = inst.flowers[i].headR
  spot.bulb = true
  spot.a = upperAngle(Math.atan2(y - head.y, x - head.x))
  return Math.hypot(x - head.x - Math.cos(spot.a) * r, y - head.y - Math.sin(spot.a) * r)
}

/**
 * Where a place on a flower's head is now, as it sways.
 * @param {Object} inst - Dry flowers inst
 * @param {number} i - Which flower
 * @param {{bulb: boolean, a: number}} spot - The place (its angle brought onto the head's upper side)
 * @param {{x: number, y: number, nx: number, ny: number}} out - Written: the point, the way out of the head there
 */
export function seatAt(inst, i, spot, out) {
  const head = headOf(inst, i)
  const r = inst.flowers[i].headR
  spot.bulb = true
  spot.a = upperAngle(spot.a)
  out.nx = Math.cos(spot.a)
  out.ny = Math.sin(spot.a)
  out.x = head.x + out.nx * r
  out.y = head.y + out.ny * r
}

/**
 * Something light came down on a flower's head, or sprang off it: it dips.
 * @param {Object} inst - Dry flowers inst
 * @param {number} i - Which flower
 * @param {number} vx - How fast it went, across (px/s)
 */
export function nudge(inst, i, vx) {
  inst.flowers[i].sway.speed += vx * SEAT_KICK
}

/**
 * Draws the root pieces of the flowers in sight — their roots in the
 * soil, their humps (under every animal).
 * @param {Object} inst - Dry flowers inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawRoots(inst, view) {
  for (let i = 0; i < inst.flowers.length; i++) {
    const flower = inst.flowers[i]
    if (isUnseen(flower, view)) continue
    for (let n = SIDES.length; n < flower.humps.length; n++) drawArch(inst, flower.humps[n])
    InkAtlas.onDraw(flower.cells.ground[0][flower.humps[0].state].ink, flower.x - GROUND_HALF, flower.ground - GROUND_UP, 1 / BAKE_OVER, view)
    InkAtlas.onDraw(flower.cells.ground[1][flower.humps[1].state].ink, flower.x - GROUND_LAP, flower.ground - GROUND_UP, 1 / BAKE_OVER, view)
  }
}

/**
 * Draws the flowers in sight: their swaying stalks and heads, and the
 * crumbs.
 * @param {Object} inst - Dry flowers inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  for (let i = 0; i < inst.flowers.length; i++) {
    const flower = inst.flowers[i]
    if (isUnseen(flower, view)) continue
    drawStalk(flower)
    drawHead(inst, flower)
  }
  for (let i = 0; i < inst.crumbs.length; i++) isInView(inst.crumbs[i], view) && drawCrumb(inst, inst.crumbs[i])
}
//
// The middle of a flower's head as it sways now (inst.headAt).
//
function headOf(inst, i) {
  const flower = inst.flowers[i]
  Sway.place(flower.foot, flower.head.x, flower.head.y, Sway.turnAt(flower.sway, flower.tall), inst.headAt)
  return inst.headAt
}
//
// An angle about a head's middle brought onto its upper side.
//
function upperAngle(a) {
  if (Math.sin(a) >= 0) return Math.cos(a) < 0 ? SEAT_SIDE - Math.PI : -SEAT_SIDE
  return Math.max(SEAT_SIDE - Math.PI, Math.min(-SEAT_SIDE, a))
}
//
// Whether nothing of a flower shows in the view.
//
function isUnseen(flower, view) {
  const half = ARCH.at + GROUND_HALF
  return flower.x + half < view.left || flower.x - half > view.right || flower.ground + GROUND_DOWN < view.top || flower.ground - flower.tall - GROUND_UP > view.bottom
}
//
// A bitten hump grows back a step at a time.
//
function regrow(flower, dt) {
  for (let i = 0; i < flower.humps.length; i++) {
    const hump = flower.humps[i]
    if (!hump.state) continue
    hump.regrow -= dt
    if (hump.regrow > 0) continue
    hump.state--
    hump.regrow = REGROW
  }
}
//
// A crumb thrown off a bite at (x, y), to fall to `floor`.
//
function throwCrumb(inst, x, y, floor, pale) {
  const crumb = inst.crumbs[inst.crumbNext]
  inst.crumbNext = (inst.crumbNext + 1) % inst.crumbs.length
  crumb.x = x
  crumb.y = y
  crumb.vx = (Math.random() * 2 - 1) * CRUMB_SPREAD
  crumb.vy = -(HALF + Math.random() * HALF) * CRUMB_UP
  crumb.floor = floor
  crumb.left = CRUMB_LIFE * (HALF + Math.random())
  crumb.pale = pale
}
//
// A crumb falls to the ground and lies its time out there.
//
function fall(crumb, dt) {
  if (crumb.left <= 0) return
  if (crumb.y >= crumb.floor) {
    crumb.left -= dt
    return
  }
  crumb.vy += CRUMB_G * dt
  crumb.x += crumb.vx * dt
  crumb.y = Math.min(crumb.floor, crumb.y + crumb.vy * dt)
}
function isInView({ x, y }, view) {
  return x < view.right && x + CRUMB_SIZE > view.left && y - CRUMB_SIZE < view.bottom && y > view.top
}
//
// A crumb, fading as it goes.
//
function drawCrumb(inst, crumb) {
  if (crumb.left <= 0) return
  inst.k.drawRect({ pos: inst.pos.set(crumb.x, crumb.y - CRUMB_SIZE), width: CRUMB_SIZE, height: CRUMB_SIZE, color: crumb.pale ? inst.crumbPale : inst.crumbDark, opacity: Math.min(1, crumb.left * 2) })
}
//
// An outer hump (see ARCH) from where it starts, laid on the soil's slope.
//
function drawArch(inst, hump) {
  const { k } = inst
  const cell = inst.arches[hump.arch][hump.state]
  k.pushTransform()
  k.pushTranslate(inst.pos.set(hump.from.x, hump.from.y))
  k.pushRotate(hump.from.angle)
  k.pushScale(inst.pos.set(hump.way * ARCH.size, ARCH.size))
  k.drawSprite({ sprite: ARCH_SPRITE, quad: cell.quad, width: cell.w, height: cell.h, pos: inst.pos.set(0, -GROUND_UP) })
  k.popTransform()
}
//
// The stalk, leaning from the flower's foot.
//
function drawStalk(flower) {
  Sway.draw(flower.mesh, flower.sway, flower.foot, flower.cells.stalk)
}
//
// The head, turned about the flower's foot as the stalk's top it hangs on
// is: the two move as one there, no gap opens between them.
//
function drawHead(inst, flower) {
  const cell = flower.cells.head
  const turn = Sway.turnAt(flower.sway, flower.tall)
  Sway.place(flower.foot, flower.head.x, flower.head.y, turn, inst.pos)
  inst.k.drawSprite({ sprite: flower.sprite, quad: cell.quad, width: cell.w, height: cell.h, anchor: 'center', angle: turn * RAD_TO_DEG, pos: inst.pos })
}
//
// Every flower's pictures, a page of PAGE_ROWS of them after another;
// returns for each what drawing it needs.
//
function bake(k) {
  const sheet = Atlas.dryFlowers()
  if (!sheet) throw new Error('Could not load the dry flowers sheet')
  const out = []
  for (let from = 0; from < Layout.DRY_FLOWERS.length; from += PAGE_ROWS) {
    out.push(...bakePage(k, `${SPRITE}-${out.length}`, Layout.DRY_FLOWERS.slice(from, from + PAGE_ROWS).map(spot => planOf(spot, sheet))))
  }
  return out
}
//
// Some flowers painted on one canvas (a row a flower), grained: the stalks,
// no wider than what is painted of them, and the heads are laid side by side; the root pieces, mostly
// empty in all their states, without their empty part (ink-atlas.js).
//
function bakePage(k, sprite, plans) {
  const sets = plans.map(cellsOf)
  const canvas = paintRows(sets.map(set => [set.stalk, set.head, ...set.ground[0], ...set.ground[1]]), GRAIN_SEED, sprite)
  sets.forEach(({ stalk }) => narrow(canvas, stalk))
  const tops = sets.flatMap(set => [set.stalk, set.head])
  loadCells(k, sprite, sideBySide(canvas, tops), tops)
  const pieces = sets.flatMap(set => set.ground.flat())
  InkAtlas.createSheet(k, `${sprite}-roots`, canvas, pieces.map(({ ax, ay, w, h }) => ({ x: ax * BAKE_OVER, y: ay * BAKE_OVER, w: w * BAKE_OVER, h: h * BAKE_OVER }))).forEach((ink, i) => (pieces[i].ink = ink))
  BakeCache.freeCanvas(canvas)
  plans.forEach(plan => plan.laid && BakeCache.freeCanvas(plan.laid))
  return plans.map((plan, i) => ({
    sprite,
    on: plan.floor.id,
    x: plan.x,
    ground: plan.ground,
    tall: plan.tall,
    head: headAt(plan),
    headR: plan.look.seat * plan.scale * plan.headSize,
    humpFeet: plan.humpFeet,
    outer: plan.outer,
    cells: sets[i]
  }))
}
//
// A stalk's cell without the empty columns at its two sides.
//
function narrow(canvas, cell) {
  const w = Math.ceil(cell.w * BAKE_OVER)
  const h = Math.ceil(cell.h * BAKE_OVER)
  const { data } = canvas.getContext('2d').getImageData(cell.ax * BAKE_OVER, cell.ay * BAKE_OVER, w, h)
  let from = 0
  let to = w
  while (from < to && isColumnClear(data, w, from)) from++
  while (to > from && isColumnClear(data, w, to - 1)) to--
  cell.x += from / BAKE_OVER
  cell.ax += from / BAKE_OVER
  cell.w = Math.min(cell.w - from / BAKE_OVER, (to - from) / BAKE_OVER)
}
function isColumnClear(data, w, x) {
  for (let i = x * RGBA + RGBA - 1; i < data.length; i += w * RGBA) {
    if (data[i]) return false
  }
  return true
}
//
// Cells of a canvas on a new one in one row, CELL_EDGE px of what lies round each with it; each keeps its part of a px.
//
function sideBySide(canvas, cells) {
  const spots = cells.map(({ ax, ay, w, h }) => {
    const left = Math.floor(ax * BAKE_OVER) - CELL_EDGE
    const top = Math.floor(ay * BAKE_OVER) - CELL_EDGE
    return { left, top, w: Math.ceil((ax + w) * BAKE_OVER) + CELL_EDGE - left, h: Math.ceil((ay + h) * BAKE_OVER) + CELL_EDGE - top }
  })
  const out = document.createElement('canvas')
  out.width = spots.reduce((sum, spot) => sum + spot.w, 0)
  out.height = Math.max(...spots.map(spot => spot.h))
  const ctx = out.getContext('2d')
  let x = 0
  cells.forEach((cell, i) => {
    const { left, top, w, h } = spots[i]
    ctx.drawImage(canvas, left, top, w, h, x, 0, w, h)
    cell.ax += (x - left) / BAKE_OVER
    cell.ay -= top / BAKE_OVER
    x += w
  })
  return out
}
//
// The outer humps' pictures (ARCHES, each in every state) on an atlas.
//
function bakeArches(k) {
  const sheet = Atlas.dryFlowers()
  const plans = ARCHES.map(({ root, side }, i) => ({ level: true, sheet, root, side, seed: ARCH_SEED + i }))
  const rows = plans.map(plan => Array.from({ length: HUMP_STATES }, (_, state) => ({ w: GROUND_HALF, h: GROUND_UP + ARCH.down, paint: ctx => paintArch(ctx, plan, state) })))
  loadCells(k, ARCH_SPRITE, paintRows(rows, ARCH_SEED, ARCH_SPRITE), rows.flat())
  plans.forEach(plan => plan.laid && BakeCache.freeCanvas(plan.laid))
  return rows
}
//
// Rows of cells painted on one canvas, grained; each cell given its place on
// it (`ax`, `ay`, not yet BAKE_OVER). The canvas is kept in the bake store under the sprite's name, and the next visit paints nothing.
//
function paintRows(cells, seed, sprite) {
  const width = Math.max(...cells.map(row => row.reduce((sum, cell) => sum + cell.w + 1, 0)))
  const rows = cells.map(row => Math.ceil(Math.max(...row.map(cell => cell.h))) + 1)
  let y = 0
  cells.forEach((row, i) => {
    let x = 0
    row.forEach(cell => {
      cell.ax = x
      cell.ay = y
      x += cell.w + 1
    })
    y += rows[i]
  })
  const name = sprite + ROWS_BAKE
  const kept = BakeCache.image(Layout.BAKE_SCOPE, name)
  if (kept) return kept
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * BAKE_OVER)
  canvas.height = Math.ceil(y * BAKE_OVER)
  const ctx = canvas.getContext('2d')
  cells.flat().forEach(cell => paintCell(ctx, cell))
  applyForestFilmGrainToCanvas(canvas, seed)
  BakeCache.keepImage(Layout.BAKE_SCOPE, name, canvas)
  return canvas
}
function paintCell(ctx, { ax, ay, w, h, paint }) {
  ctx.save()
  ctx.scale(BAKE_OVER, BAKE_OVER)
  ctx.translate(ax, ay)
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.clip()
  paint(ctx)
  ctx.restore()
}
//
// Such a canvas loaded on this k whole, each of the cells given its `quad`.
//
function loadCells(k, sprite, canvas, cells) {
  const share = BAKE_OVER / canvas.width
  const down = BAKE_OVER / canvas.height
  cells.forEach(cell => (cell.quad = k.quad(cell.ax * share, cell.ay * down, cell.w * share, cell.h * down)))
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  BakeCache.freeCanvas(canvas)
}
//
// What a flower is: where it stands, the soil under its humps, the look it
// is painted in (`side` -1: mirrored; `scale`: world px a sheet's px).
//
function planOf(spot, sheet) {
  const floor = floorOf(spot.on)
  const look = LOOKS[spot.look]
  const plan = {
    floor,
    sheet,
    look,
    root: spot.seed % ROOT_PIECES,
    side: spot.lean * look.lean,
    scale: spot.tall / look.top,
    x: spot.x,
    seed: spot.seed,
    bow: spot.bow,
    headSize: spot.head,
    ground: Ground.topAt(floor, spot.x),
    tall: spot.tall,
    humpFeet: SIDES.map(way => Ground.topAt(floor, spot.x + way * HUMP_X))
  }
  plan.outer = (spot.outer ?? []).map((way, i) => outerHump(plan, way, i))
  return plan
}
//
// An outer hump on the side `way` of a flower: where it starts, the soil's
// slope there, where it is gnawed (px off the foot) and the soil under that.
//
function outerHump({ floor, x, seed }, way, i) {
  const from = x + way * ARCH.at
  const off = way * (ARCH.at + HUMP_X * ARCH.size)
  const rise = Ground.topAt(floor, from + way * ARCH.span) - Ground.topAt(floor, from)
  return {
    way,
    x: off,
    from: { x: from, y: Ground.topAt(floor, from) + ARCH.sink, angle: Math.atan2(rise, ARCH.span) * way * RAD_TO_DEG },
    feet: Ground.topAt(floor, x + off),
    arch: (seed + i) % ARCHES.length,
    state: 0,
    regrow: REGROW
  }
}
function floorOf(id) {
  return Layout.PLATFORMS.find(p => p.id === id)
}
//
// How far aside its bow puts its stalk `up` sheet px over the foot (sheet
// px, toward the look's own lean): none at the foot, all of it at the top.
//
function bowAt(plan, up) {
  const share = Math.max(0, Math.min(1, up / plan.look.top))
  return plan.look.lean * plan.bow / plan.scale * share * share
}
//
// The middle of its head off its foot (world px): hung from its stalk's end,
// bowed with it, at its own size.
//
function headAt({ look, headSize, scale, side, ...plan }) {
  const x = look.neck.x + bowAt({ look, scale, ...plan }, -look.neck.y) + (look.head.x - look.neck.x) * headSize
  return { x: x * scale * side, y: (look.neck.y + (look.head.y - look.neck.y) * headSize) * scale }
}
//
// The soil's top `x` px off a world X, px down from the soil there.
//
function soilOff(floor, at, x) {
  return Ground.topAt(floor, at + x) - Ground.topAt(floor, at)
}
//
// The same under a flower's plan (on level ground: an outer hump's).
//
function groundOff(plan, x) {
  return plan.level ? 0 : soilOff(plan.floor, plan.x, x)
}
//
// A flower's root piece on a canvas of its own (BAKE_OVER px a world px),
// its columns moved down or up by as much as the soil lies lower or
// higher there than at its foot: laid once it is first painted from (`laid`).
//
function laidOf(plan) {
  plan.laid ??= layGround(plan)
  return plan.laid
}
function layGround(plan) {
  const canvas = document.createElement('canvas')
  canvas.width = GROUND_HALF * 2 * BAKE_OVER
  canvas.height = (GROUND_UP + GROUND_DOWN) * BAKE_OVER
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE_OVER, BAKE_OVER)
  ctx.imageSmoothingQuality = 'high'
  const piece = pieceAt(plan.sheet, SHEET.root, plan.root, BAKE_OVER / PER_PX)
  for (let x = -GROUND_HALF; x < GROUND_HALF; x += GROUND_STEP) {
    const from = plan.side > 0 ? x : -x - GROUND_STEP
    ctx.drawImage(piece, (GROUND_HALF + from) * BAKE_OVER, 0, GROUND_STEP * BAKE_OVER, piece.height, x + GROUND_HALF, groundOff(plan, x), GROUND_STEP, SHEET.root.h / PER_PX)
  }
  BakeCache.freeCanvas(piece)
  return canvas
}
//
// A painted piece at `scale` canvas px a sheet's px, once: what is laid down
// strip by strip is cut from it — scaled out of the big sheet every strip, it
// took seconds in Safari's engine.
//
function pieceAt(sheet, { y, h }, cell, scale) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(SHEET.w * scale)
  canvas.height = Math.ceil(h * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(sheet, cell % SHEET.cols * SHEET.w, y + Math.floor(cell / SHEET.cols) * h, SHEET.w, h, 0, 0, SHEET.w * scale, h * scale)
  return canvas
}
//
// A laid piece's pixels, read back once for all its humps' bites: a column at
// a time took seconds in Safari's engine.
//
function pixelsOf(laid) {
  if (!laidPixels.has(laid)) laidPixels.set(laid, laid.getContext('2d').getImageData(0, 0, laid.width, laid.height))
  return laidPixels.get(laid)
}
//
// Where a hump's root lies in a laid piece (layGround) `x` px off
// the foot (its top, px off the foot) and how thick it is there: the first
// solid run down that column, down to the soil at most.
//
function rootAt(plan, laid, x) {
  const soil = groundOff(plan, x)
  const from = Math.max(-GROUND_UP, soil - HUMP_UP)
  const rows = Math.max(1, Math.round((soil - from) * BAKE_OVER))
  const { data, width, height } = pixelsOf(laid)
  const col = Math.round((x + GROUND_HALF) * BAKE_OVER)
  const first = Math.round((from + GROUND_UP) * BAKE_OVER)
  const solid = row => first + row < height && data[((first + row) * width + col) * RGBA + RGBA - 1] >= HUMP_SOLID
  let top = 0
  while (top < rows && !solid(top)) top++
  let end = top
  while (end < rows && solid(end)) end++
  return { y: from + top / BAKE_OVER, thick: Math.min(HUMP_MOST, (end - top) / BAKE_OVER) }
}
//
// Its cells: its stalk, its head, then each half of the root piece with its
// hump in every state.
//
function cellsOf(plan) {
  const { tall, scale, headSize } = plan
  const states = Array.from({ length: HUMP_STATES }, (_, state) => state)
  const w = SHEET.w * scale
  const head = HEAD_PX * scale * headSize
  return {
    stalk: { x: -w * HALF, y: -tall - STALK_PAD, w, h: tall + STALK_PAD + STALK_FOOT, paint: ctx => paintBowed(ctx, plan, w * HALF, tall + STALK_PAD) },
    head: { w: head, h: head, paint: ctx => paintHead(ctx, plan, head) },
    ground: SIDES.map((_, half) => states.map(state => ({ w: GROUND_HALF + GROUND_LAP, h: GROUND_UP + GROUND_DOWN, paint: ctx => paintGround(ctx, plan, half, state) })))
  }
}
//
// Its stalk, its foot at (x, y) of the cell, bowed: strip by strip, each
// aside by as much as the bow puts it there.
//
function paintBowed(ctx, plan, x, y) {
  const size = plan.scale * BAKE_OVER
  const piece = pieceAt(plan.sheet, SHEET.stalk, plan.look.cell, size)
  ctx.translate(x, y)
  ctx.scale(plan.side / BAKE_OVER, 1 / BAKE_OVER)
  for (let row = 0; row < piece.height; row += BOW_STEP) {
    const h = Math.min(BOW_STEP, piece.height - row)
    ctx.drawImage(piece, 0, row, piece.width, h, (bowAt(plan, SHEET.footY - row / size) - SHEET.footX) * size, row - SHEET.footY * size, piece.width, h)
  }
  BakeCache.freeCanvas(piece)
}
//
// Its head at its own size, filling a cell of `size` px.
//
function paintHead(ctx, { sheet, look, side }, size) {
  const { cols, w, head } = SHEET
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(size * HALF, size * HALF)
  ctx.scale(side, 1)
  ctx.drawImage(sheet, look.cell % cols * w + (w - HEAD_PX) * HALF, head.y + Math.floor(look.cell / cols) * head.h + (head.h - HEAD_PX) * HALF, HEAD_PX, HEAD_PX, -size * HALF, -size * HALF, size, size)
}
//
// A half of the root piece, its hump eaten down as far as `state` (BITES),
// the mouthfuls' edges pale.
//
function paintGround(ctx, plan, half, state) {
  ctx.translate(half ? GROUND_LAP : GROUND_HALF, GROUND_UP)
  ctx.drawImage(laidOf(plan), -GROUND_HALF, -GROUND_UP, GROUND_HALF * 2, GROUND_UP + GROUND_DOWN)
  state && biteOut(ctx, plan, laidOf(plan), half, state)
  state && paintCrumbs(ctx, plan, half, state)
}
//
// An outer hump, its start at the cell's left side (see ARCH), eaten down as
// far as `state`.
//
function paintArch(ctx, plan, state) {
  ctx.translate(0, GROUND_UP)
  ctx.save()
  ctx.beginPath()
  ctx.rect(ARCH.archX, -GROUND_UP, GROUND_HALF - ARCH.archX, GROUND_UP + 1)
  ctx.rect(ARCH.rootX, 0, GROUND_HALF - ARCH.rootX, ARCH.down)
  ctx.clip()
  ctx.drawImage(laidOf(plan), -GROUND_HALF, -GROUND_UP, GROUND_HALF * 2, GROUND_UP + GROUND_DOWN)
  state && biteOut(ctx, plan, laidOf(plan), 1, state)
  ctx.restore()
  state && paintCrumbs(ctx, plan, 1, state)
}
//
// The mouthfuls a hump has lost by `state` taken out of what is drawn of it
// (`laid`: the piece it is painted in, rootAt).
//
function biteOut(ctx, plan, laid, half, state) {
  const rng = createSeededRandom(plan.seed + half * HUMP_STATES)
  const mouthfuls = BITES.slice(1, state + 1).flat().map(bite => mouthfulOf(plan, laid, SIDES[half], bite, rng))
  ctx.save()
  clipOverSoil(ctx, plan)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = C.cut
  mouthfuls.forEach(mouthful => fillMouthful(ctx, mouthful, CUT_RIM))
  ctx.globalCompositeOperation = 'destination-out'
  mouthfuls.forEach(mouthful => fillMouthful(ctx, mouthful, 0))
  ctx.restore()
}
//
// Splinters and crumbs of a hump on the ground round its bite.
//
function paintCrumbs(ctx, plan, half, state) {
  const rng = createSeededRandom(plan.seed + half * HUMP_STATES + state)
  for (let i = 0; i < state * CRUMBS_A_STATE; i++) {
    const at = SIDES[half] * HUMP_X + (rng() * 2 - 1) * CRUMB_LIE
    ctx.fillStyle = i % 2 ? C.cut : C.crumb
    ctx.fillRect(at, groundOff(plan, at) - CRUMB_LAID + rng(), CRUMB_LAID, CRUMB_LAID)
  }
}
//
// A mouthful (BITES) laid on a hump's root: its middle, the reach of each of
// its teeth, how much taller than wide it is.
//
function mouthfulOf(plan, laid, way, bite, rng) {
  const x = way * bite.x
  const root = rootAt(plan, laid, x)
  const through = bite.deep === 1
  const tall = through ? Math.max(1, (root.thick * HALF + BITE_THROUGH) / bite.r) : 1
  return { x, y: root.y + root.thick * (through ? HALF : bite.deep), tall, teeth: Array.from({ length: BITE_TEETH }, () => bite.r * (1 - rng() * BITE_RAGGED)) }
}
//
// A mouthful's ragged round, `rim` px wider all round.
//
function fillMouthful(ctx, { x, y, tall, teeth }, rim) {
  ctx.beginPath()
  teeth.forEach((r, i) => ctx.lineTo(x + Math.cos(i / teeth.length * TAU) * (r + rim), y + Math.sin(i / teeth.length * TAU) * (r * tall + rim)))
  ctx.closePath()
  ctx.fill()
}
//
// Only what stands over the soil is bitten: the drawing kept to it.
//
function clipOverSoil(ctx, plan) {
  ctx.beginPath()
  ctx.moveTo(-GROUND_HALF, -GROUND_UP)
  for (let x = -GROUND_HALF; x <= GROUND_HALF; x++) ctx.lineTo(x, groundOff(plan, x) - BITE_OVER_SOIL)
  ctx.lineTo(GROUND_HALF, -GROUND_UP)
  ctx.closePath()
  ctx.clip()
}
