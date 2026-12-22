import * as BakeCache from '../../../utils/bake-cache.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
import * as Sway from '../utils/cave-soft-sway.js'
//
// The dry flowers of the corridor under the lake (Layout.DRY_FLOWERS):
// sunflowers gone to straw, shaped to recall the stalk-eyes — a stalk bent
// over at its top, a heavy head hanging on it: a dark seed disc, pitted as a
// honeycomb, in a ring of shrivelled petals — with no eye in them. At its
// foot a long dry leaf arches out on either side and roots where it comes
// down (a hump), and from there, on some sides, a second one goes on (an
// outer hump: ARCH): that is where the woodlice come to gnaw (cave-eco.js:
// spots). A bite takes a mouthful out of the hump, a wide gap through it at
// the third (it grows back a step every REGROW s), crumbs fly and the
// flower shudders; it leans softly from its foot when the hero passes by.
//
// They are painted (dry_flowers.png): two flowers (LOOKS), each in three
// pieces — its head, its stalk with the leaves on it, and what lies on and
// in the ground — in cells of a sheet, PER_PX of its px a world px, the
// flower's foot at the same place of every cell (SHEET). Each was painted
// on its own slope (`soilX`: the spot it stood on): the ground piece is
// laid over the soil of where it stands now, column by column. No two of
// them look one: each has a height of its own, its stalk bowed more or less
// (bowAt: the more the higher up), its head bigger or smaller, and some a
// second, smaller flower (TWIN of its size, of the other look, so it leans
// the other way) branching off the stalk.
//
// Baked once per live k into atlases of PAGE_ROWS flowers (grained): for every flower its
// stalk (a strip, turned about its foot as a mesh when it sways; with a
// leaf over a hump, in every state of that too), its head (turned with the
// stalk's top) and the two halves of its ground piece, each with its hump
// in every state. All of one draws from one texture.
//
const SPRITE = 'cave0-dry-flowers'
const PAGE_ROWS = 8
const TWIN = 0.5
const SOIL_FLOOR = 'passage'
const BAKE_OVER = 2
const GRAIN_SEED = 5821
const C = CAVE_CFG.dryFlower
const PER_PX = 2.985
const SHEET = { w: 360, h: 550, footX: 180, footY: 300, head: 0, stalk: 1, ground: 2 }
//
// The two painted flowers: the way each leans, how tall it was painted
// (Layout.DRY_FLOWERS' `tall`), the middle of its head off its foot (px of
// the sheet), the corridor's X it was painted at, the side its low broad leaf is
// painted on with the stalk, over that side's hump (`leaf`; 0: none), where
// the middle of its stalk lies half way up (`stem`, px off the foot).
//
const LOOKS = [
  { lean: -1, tall: 84, head: { x: -67, y: -215 }, soilX: 2360, leaf: 0, stem: 26 },
  { lean: 1, tall: 68, head: { x: 59, y: -172 }, soilX: 2700, leaf: -1, stem: -16 }
]
const TAU = Math.PI * 2
const HALF = 0.5
const RAD_TO_DEG = 180 / Math.PI
//
// The stalk's picture is STALK_W px wide, with STALK_PAD px over its height
// and STALK_FOOT px under its foot; turned as a mesh of BEND_ROWS rows. It is bowed a strip of BOW_STEP canvas px at a time.
//
const STALK_W = 76
const BOW_STEP = 2
const STALK_PAD = 14
const STALK_FOOT = 6
const BEND_ROWS = 9
//
// The head's picture: HEAD_PIC px square round its middle.
//
const HEAD_PIC = 48
//
// A grasshopper sits on a head's upper side (nearestSeat, seatAt): HEAD_R
// sheet px off its middle, no lower down its sides than SEAT_SIDE rad off
// level. It comes down on it with SEAT_KICK of its speed; the head dips
// that way.
//
const HEAD_R = 40
const SEAT_SIDE = 0.6
const SEAT_KICK = 0.09
const GOLDEN = 2.39996
//
// The ground piece: GROUND_HALF px either side of the foot, from GROUND_UP
// over it to GROUND_DOWN under it, in two halves (each GROUND_LAP px over
// the middle: no seam between them), laid GROUND_STEP px at a time. A
// hump is gnawed HUMP_X px off the foot; its leaf is looked for down a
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
// foot, `deep` of the leaf's thickness down from its top there (1: through
// all of it, BITE_THROUGH px past either side: no shreds left in the air) —
// in from where the woodlouse stands, its own body never over them; from
// BITE_TEETH-toothed edges (uneven by BITE_RAGGED of r) CUT_RIM px of pale
// fresh leaf shows. The soil under it stays (BITE_OVER_SOIL px short of it).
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
const MOUTH_REACH = 21
//
// An outer hump: one of the painted ground halves on its own (either look's
// either side: ARCHES), as it lies on level ground, without the flower's
// middle roots (its leaf from ARCH.leafX px off its start, in the soil only
// what is past ARCH.rootX, down to ARCH.down px), its start ARCH.at px off
// the foot, ARCH.size of the first one's size, turned to the soil's slope
// there (over ARCH.span px), sunk ARCH.sink px. In every state, on an atlas
// for all the flowers.
//
const ARCH = { at: 34, size: 0.86, leafX: 3, rootX: 27, down: 40, span: 40, sink: 1 }
const ARCHES = [{ row: 0, side: 1 }, { row: 1, side: 1 }, { row: 0, side: -1 }, { row: 1, side: -1 }]
const ARCH_SPRITE = 'cave0-dry-flower-roots'
const ARCH_SEED = 5839
//
// The sway (cave-soft-sway.js): the whole stalk leans from its foot as the
// hero runs by (his feet no higher than its tip nor STALK_PAD px under its
// foot). A bite flicks it BITE_KICK px/s, a chew trembles it CHEW_KICK.
//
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
const bakedFor = new WeakMap()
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
      sway: Sway.create({ tall: look.tall, phase: i * GOLDEN }),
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
 * The flower whose head is nearest a point and in view.
 * @param {Object} inst - Dry flowers inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - How far off at the most (px)
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 * @param {(i: number) => boolean} isFree - Whether the i-th one may be sat on
 * @returns {number} Which one (-1: none)
 */
export function nearest(inst, x, y, r, view, isFree) {
  let best = -1
  let near = r
  for (let i = 0; i < inst.flowers.length; i++) {
    const head = headOf(inst, i)
    if (head.x < view.left || head.x > view.right || head.y < view.top || head.y > view.bottom) continue
    const d = Math.hypot(head.x - x, head.y - y)
    d <= near && isFree(i) && (near = d, best = i)
  }
  return best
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
 * Draws the ground pieces of the flowers in sight — their roots in the
 * soil, their humps (under every animal).
 * @param {Object} inst - Dry flowers inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawRoots(inst, view) {
  for (let i = 0; i < inst.flowers.length; i++) {
    const flower = inst.flowers[i]
    if (isUnseen(flower, view)) continue
    for (let n = SIDES.length; n < flower.humps.length; n++) drawArch(inst, flower.humps[n])
    drawCell(inst, flower, flower.cells.ground[0][flower.humps[0].state], flower.x - GROUND_HALF, flower.ground - GROUND_UP)
    drawCell(inst, flower, flower.cells.ground[1][flower.humps[1].state], flower.x - GROUND_LAP, flower.ground - GROUND_UP)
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
    drawStalk(inst, flower)
    drawHead(inst, flower)
  }
  for (let i = 0; i < inst.crumbs.length; i++) drawCrumb(inst, inst.crumbs[i])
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
  return flower.x + half < view.left || flower.x - half > view.right || flower.ground + GROUND_DOWN < view.top || flower.ground - flower.tall - HEAD_PIC > view.bottom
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
//
// A crumb, fading as it goes.
//
function drawCrumb(inst, crumb) {
  if (crumb.left <= 0) return
  inst.k.drawRect({ pos: inst.pos.set(crumb.x, crumb.y - CRUMB_SIZE), width: CRUMB_SIZE, height: CRUMB_SIZE, color: crumb.pale ? inst.crumbPale : inst.crumbDark, opacity: Math.min(1, crumb.left * 2) })
}
//
// One cell of the atlas drawn at a world top-left.
//
function drawCell(inst, flower, cell, x, y) {
  inst.k.drawSprite({ sprite: flower.sprite, quad: cell.quad, width: cell.w, height: cell.h, pos: inst.pos.set(x, y) })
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
function drawStalk(inst, flower) {
  const cell = flower.cells.stalk[flower.leafSide < 0 ? 0 : flower.humps[flower.leafSide].state]
  Sway.draw(flower.mesh, flower.sway, flower.foot, cell)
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
// Some flowers on one atlas (a row a flower), grained, loaded on this k.
//
function bakePage(k, sprite, plans) {
  const sets = plans.map(cellsOf)
  bakeAtlas(k, sprite, sets.map(set => [...set.stalk, set.head, ...set.ground[0], ...set.ground[1]]), GRAIN_SEED)
  plans.forEach(plan => [plan.laid, plan.leaf].forEach(BakeCache.freeCanvas))
  return plans.map((plan, i) => ({
    sprite,
    on: plan.floor.id,
    x: plan.x,
    ground: plan.ground,
    tall: plan.tall,
    head: { x: headX(plan) * plan.scale * plan.side, y: plan.look.head.y * plan.scale },
    headR: HEAD_R * plan.scale * plan.headSize,
    humpFeet: plan.humpFeet,
    outer: plan.outer,
    leafSide: plan.leafSide,
    cells: sets[i]
  }))
}
//
// The outer humps' pictures (ARCHES, each in every state) on an atlas.
//
function bakeArches(k) {
  const sheet = Atlas.dryFlowers()
  const plans = ARCHES.map(({ row, side }, i) => ({ level: true, sheet, look: LOOKS[row], row, side, seed: ARCH_SEED + i }))
  plans.forEach(plan => (plan.laid = layGround(plan)))
  const rows = plans.map(plan => Array.from({ length: HUMP_STATES }, (_, state) => ({ w: GROUND_HALF, h: GROUND_UP + ARCH.down, paint: ctx => paintArch(ctx, plan, state) })))
  bakeAtlas(k, ARCH_SPRITE, rows, ARCH_SEED)
  plans.forEach(plan => BakeCache.freeCanvas(plan.laid))
  return rows
}
//
// Rows of cells painted on one atlas, grained, loaded on this k; each cell
// given its place on it (`quad`).
//
function bakeAtlas(k, sprite, cells, seed) {
  const width = Math.max(...cells.map(row => row.reduce((sum, cell) => sum + cell.w + 1, 0)))
  const rows = cells.map(row => Math.ceil(Math.max(...row.map(cell => cell.h))) + 1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * BAKE_OVER)
  canvas.height = Math.ceil(rows.reduce((sum, h) => sum + h, 0) * BAKE_OVER)
  const ctx = canvas.getContext('2d')
  let y = 0
  cells.forEach((row, i) => {
    let x = 0
    for (const cell of row) {
      ctx.save()
      ctx.scale(BAKE_OVER, BAKE_OVER)
      ctx.translate(x, y)
      ctx.beginPath()
      ctx.rect(0, 0, cell.w, cell.h)
      ctx.clip()
      cell.paint(ctx)
      ctx.restore()
      cell.quad = k.quad(x * BAKE_OVER / canvas.width, y * BAKE_OVER / canvas.height, cell.w * BAKE_OVER / canvas.width, cell.h * BAKE_OVER / canvas.height)
      x += cell.w + 1
    }
    y += rows[i]
  })
  applyForestFilmGrainToCanvas(canvas, seed)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  BakeCache.freeCanvas(canvas)
}
//
// What a flower is: where it stands, the soil under its humps, the look it
// is painted in (`side` -1: mirrored; `scale`: world px a sheet's px), its
// ground piece laid over the soil there.
//
function planOf(spot, sheet) {
  const floor = floorOf(spot.on)
  const look = LOOKS[spot.look]
  const plan = {
    floor,
    sheet,
    look,
    row: spot.look,
    side: spot.lean * look.lean,
    scale: spot.tall / look.tall / PER_PX,
    x: spot.x,
    seed: spot.seed,
    bow: spot.bow,
    headSize: spot.head,
    twin: spot.twin ?? 0,
    ground: Ground.topAt(floor, spot.x),
    leafSide: SIDES.indexOf(look.leaf * spot.lean * look.lean),
    tall: spot.tall,
    humpFeet: SIDES.map(way => Ground.topAt(floor, spot.x + way * HUMP_X))
  }
  plan.laid = layGround(plan)
  plan.leaf = layLeaf(plan)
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
  const share = Math.max(0, Math.min(1, up / (plan.look.tall * PER_PX)))
  return plan.look.lean * plan.bow / plan.scale * share * share
}
//
// The middle of its head off its foot, bowed with the stalk (sheet px).
//
function headX(plan) {
  return plan.look.head.x + bowAt(plan, -plan.look.head.y)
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
// A flower's ground piece on a canvas of its own (BAKE_OVER px a world px),
// its columns moved down or up by as much as the soil here lies lower or
// higher than where it was painted.
//
function layGround(plan) {
  const { sheet, look, side } = plan
  const canvas = document.createElement('canvas')
  canvas.width = GROUND_HALF * 2 * BAKE_OVER
  canvas.height = (GROUND_UP + GROUND_DOWN) * BAKE_OVER
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE_OVER, BAKE_OVER)
  ctx.imageSmoothingQuality = 'high'
  const top = GROUND_UP - SHEET.footY / PER_PX
  const piece = pieceAt(sheet, SHEET.ground, plan.row, BAKE_OVER / PER_PX)
  const painted = floorOf(SOIL_FLOOR)
  for (let x = -GROUND_HALF; x < GROUND_HALF; x += GROUND_STEP) {
    const from = side > 0 ? x : -x - GROUND_STEP
    const drop = groundOff(plan, x) - soilOff(painted, look.soilX, from)
    ctx.drawImage(piece, SHEET.footX / PER_PX * BAKE_OVER + from * BAKE_OVER, 0, GROUND_STEP * BAKE_OVER, piece.height, x + GROUND_HALF, top + drop, GROUND_STEP, SHEET.h / PER_PX)
  }
  BakeCache.freeCanvas(piece)
  return canvas
}
//
// A painted piece at `scale` canvas px a sheet's px, once: what is laid down
// strip by strip is cut from it — scaled out of the big sheet every strip, it
// took seconds in Safari's engine.
//
function pieceAt(sheet, piece, row, scale) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(SHEET.w * scale)
  canvas.height = Math.ceil(SHEET.h * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(sheet, piece * SHEET.w, row * SHEET.h, SHEET.w, SHEET.h, 0, 0, SHEET.w * scale, SHEET.h * scale)
  return canvas
}
//
// A flower's stalk on a canvas as its ground piece's, cut to the same rect:
// its low leaf is found there as a hump is (leafAt).
//
function layLeaf(plan) {
  const canvas = document.createElement('canvas')
  canvas.width = plan.laid.width
  canvas.height = plan.laid.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE_OVER, BAKE_OVER)
  paintBowed(ctx, plan, GROUND_HALF, GROUND_UP)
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
// Where a hump's leaf lies in a laid piece (layGround, layLeaf) `x` px off
// the foot (its top, px off the foot) and how thick it is there: the first
// solid run down that column, down to the soil at most.
//
function leafAt(plan, laid, x) {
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
// Its cells: its stalk (whole, and its leaf over a hump in every state of
// that), its head, then each half of the ground piece with its hump in
// every state.
//
function cellsOf(plan) {
  const { tall } = plan
  const states = Array.from({ length: HUMP_STATES }, (_, state) => state)
  return {
    stalk: states.slice(0, plan.leafSide < 0 ? 1 : HUMP_STATES).map(state => ({ x: -STALK_W * HALF, y: -tall - STALK_PAD, w: STALK_W, h: tall + STALK_PAD + STALK_FOOT, paint: ctx => paintStalk(ctx, plan, state) })),
    head: { w: HEAD_PIC, h: HEAD_PIC, paint: ctx => paintHead(ctx, plan, HEAD_PIC * HALF, HEAD_PIC * HALF) },
    ground: SIDES.map((_, half) => states.map(state => ({ w: GROUND_HALF + GROUND_LAP, h: GROUND_UP + GROUND_DOWN, paint: ctx => paintGround(ctx, plan, half, state) })))
  }
}
//
// The stalk, its leaf over a hump eaten down as far as that hump is.
//
function paintStalk(ctx, plan, state) {
  plan.twin && paintTwin(ctx, plan)
  ctx.save()
  paintBowed(ctx, plan, STALK_W * HALF, plan.tall + STALK_PAD)
  ctx.restore()
  ctx.translate(STALK_W * HALF, plan.tall + STALK_PAD)
  state && biteOut(ctx, plan, plan.leaf, plan.leafSide, state)
}
//
// Its stalk, its foot at (x, y) of the cell, bowed: strip by strip, each
// aside by as much as the bow puts it there.
//
function paintBowed(ctx, plan, x, y) {
  const size = plan.scale * BAKE_OVER
  const piece = pieceAt(plan.sheet, SHEET.stalk, plan.row, size)
  ctx.translate(x, y)
  ctx.scale(plan.side / BAKE_OVER, 1 / BAKE_OVER)
  for (let row = 0; row < piece.height; row += BOW_STEP) {
    const h = Math.min(BOW_STEP, piece.height - row)
    ctx.drawImage(piece, 0, row, piece.width, h, (bowAt(plan, SHEET.footY - row / size) - SHEET.footX) * size, row - SHEET.footY * size, piece.width, h)
  }
  BakeCache.freeCanvas(piece)
}
//
// Its head, its middle at (x, y) of the cell, at its own size.
//
function paintHead(ctx, { sheet, look, row, scale, side, headSize }, x, y) {
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(x, y)
  ctx.scale(scale * side * headSize, scale * headSize)
  ctx.drawImage(sheet, SHEET.head * SHEET.w, row * SHEET.h, SHEET.w, SHEET.h, -SHEET.footX - look.head.x, -SHEET.footY - look.head.y, SHEET.w, SHEET.h)
}
//
// The smaller flower branching off its stalk (`twin` of its height up),
// behind it.
//
function paintTwin(ctx, plan) {
  const up = plan.twin * plan.look.tall * PER_PX
  const row = 1 - plan.row
  const twin = { ...plan, row, look: LOOKS[row], scale: plan.scale * TWIN, bow: 0, headSize: 1 }
  const x = STALK_W * HALF + (plan.look.stem + bowAt(plan, up)) * plan.scale * plan.side
  const y = plan.tall + STALK_PAD - up * plan.scale
  ctx.save()
  paintBowed(ctx, twin, x, y)
  ctx.restore()
  ctx.save()
  paintHead(ctx, twin, x + twin.look.head.x * twin.scale * twin.side, y + twin.look.head.y * twin.scale)
  ctx.restore()
}
//
// A half of the ground piece, its hump eaten down as far as `state` (BITES),
// the mouthfuls' edges pale.
//
function paintGround(ctx, plan, half, state) {
  ctx.translate(half ? GROUND_LAP : GROUND_HALF, GROUND_UP)
  ctx.drawImage(plan.laid, -GROUND_HALF, -GROUND_UP, GROUND_HALF * 2, GROUND_UP + GROUND_DOWN)
  state && biteOut(ctx, plan, plan.laid, half, state)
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
  ctx.rect(ARCH.leafX, -GROUND_UP, GROUND_HALF - ARCH.leafX, GROUND_UP + 1)
  ctx.rect(ARCH.rootX, 0, GROUND_HALF - ARCH.rootX, ARCH.down)
  ctx.clip()
  ctx.drawImage(plan.laid, -GROUND_HALF, -GROUND_UP, GROUND_HALF * 2, GROUND_UP + GROUND_DOWN)
  state && biteOut(ctx, plan, plan.laid, 1, state)
  ctx.restore()
  state && paintCrumbs(ctx, plan, 1, state)
}
//
// The mouthfuls a hump has lost by `state` taken out of what is drawn of it
// (`laid`: the piece it is painted in, leafAt).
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
// A mouthful (BITES) laid on a hump's leaf: its middle, the reach of each of
// its teeth, how much taller than wide it is.
//
function mouthfulOf(plan, laid, way, bite, rng) {
  const x = way * bite.x
  const leaf = leafAt(plan, laid, x)
  const through = bite.deep === 1
  const tall = through ? Math.max(1, (leaf.thick * HALF + BITE_THROUGH) / bite.r) : 1
  return { x, y: leaf.y + leaf.thick * (through ? HALF : bite.deep), tall, teeth: Array.from({ length: BITE_TEETH }, () => bite.r * (1 - rng() * BITE_RAGGED)) }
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
