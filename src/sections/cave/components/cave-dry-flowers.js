import { CFG } from '../../../cfg.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The dry flowers of the corridor under the lake (Layout.DRY_FLOWERS):
// sunflowers gone to straw, shaped to recall the stalk-eyes — a stalk bent
// over at its top, a heavy head hanging on it: a dark seed disc, pitted as a
// honeycomb, in a ring of shrivelled petals — with no eye in them. At its
// foot a long dry leaf arches out on either side and roots where it comes
// down (a hump): that is where the woodlice come to gnaw (cave-eco.js:
// spots). A bite takes a notch out of the hump, through it at the third
// (it grows back a step every REGROW s), crumbs fly and the flower
// shudders; it sways when the hero passes by.
//
// They are painted (dry_flowers.png): two flowers (LOOKS), each in three
// pieces — its head, its stalk with the leaves on it, and what lies on and
// in the ground — in cells of a sheet, PER_PX of its px a world px, the
// flower's foot at the same place of every cell (SHEET). Each was painted
// on its own slope (`soilX`: the spot it stood on): the ground piece is
// laid over the soil of where it stands now, column by column.
//
// Baked once per live k into one atlas (grained): for every flower its
// stalk (a strip, bent as a mesh when it sways), its head (laid rigidly on
// the stalk's tip) and the two halves of its ground piece, each with its
// hump in every state. All of it draws from that one texture.
//
const SPRITE = 'cave0-dry-flowers'
const BAKE_OVER = 2
const GRAIN_SEED = 5821
const C = CAVE_CFG.dryFlower
const PER_PX = 2.985
const SHEET = { w: 360, h: 550, footX: 180, footY: 300, head: 0, stalk: 1, ground: 2 }
//
// The two painted flowers: the way each leans, how tall it was painted
// (Layout.DRY_FLOWERS' `tall`), the middle of its head off its foot (px of
// the sheet), the world X it was painted at.
//
const LOOKS = [
  { lean: -1, tall: 84, head: { x: -67, y: -215 }, soilX: 2360 },
  { lean: 1, tall: 68, head: { x: 59, y: -172 }, soilX: 2700 }
]
const TAU = Math.PI * 2
const HALF = 0.5
const RAD_TO_DEG = 180 / Math.PI
//
// The stalk's picture is STALK_W px wide, with STALK_PAD px over its height
// and STALK_FOOT px under its foot; bent as a mesh of BEND_ROWS rows.
//
const STALK_W = 72
const STALK_PAD = 14
const STALK_FOOT = 6
const BEND_ROWS = 9
//
// The head's picture: HEAD_PIC px square round its middle.
//
const HEAD_PIC = 44
const GOLDEN = 2.39996
//
// The ground piece: GROUND_HALF px either side of the foot, from GROUND_UP
// over it to GROUND_DOWN under it, in two halves (each GROUND_LAP px over
// the middle: no seam between them), laid GROUND_STEP px at a time. A
// hump's top is HUMP_X px off the foot; looked for from HUMP_UP px over the
// ground there, it is HUMP_LEAST … HUMP_MOST px thick.
//
const GROUND_HALF = 60
const GROUND_UP = 34
const GROUND_DOWN = 84
const GROUND_LAP = 1
const GROUND_STEP = 0.5
const HUMP_X = 22
const HUMP_UP = 18
const HUMP_LEAST = 3
const HUMP_MOST = 8
const HUMP_SOLID = 128
const CRUMB_LIE = 11
const RGBA = 4
const HUMP_STATES = 4
const NOTCH_W = [0, 4.5, 7, 7.5]
const NOTCH_DEEP = [0, 0.45, 0.75, 1.2]
const REGROW = 40
//
// A woodlouse gnawing a hump stands with its mouth at it: its middle
// MOUTH_REACH px farther out from the foot than the hump's top, its head
// toward the flower.
//
const MOUTH_REACH = 15
//
// The sway: the stalk's tip `bend` px aside, on a spring (STIFF, DAMP)
// toward its rest — a slow breath (BREATH px, BREATH_HZ) and, the hero
// passing through it (within BRUSH_HALF px of it), LEAN px at his run
// speed; his coming into it flicks it KICK px/s the way he goes. A bite
// flicks it BITE_KICK px/s, a chew trembles it CHEW_KICK.
//
const STIFF = 80
const DAMP = 4.6
const DT_MOST = 1 / 30
const BREATH = 0.7
const BREATH_HZ = 0.23
const BRUSH_HALF = 18
const BRUSH_LEAST = 20
const LEAN = 7
const KICK = 70
const BITE_KICK = 55
const CHEW_KICK = 9
const BEND_MOST = 14
//
// Crumbs off a bitten root: thrown up, falling at CRUMB_G, gone after
// CRUMB_LIFE s on the ground they fell to.
//
const CRUMB_SLOTS = 24
const CRUMBS_A_BITE = 6
const CRUMB_G = 260
const CRUMB_LIFE = 1.4
const CRUMB_SIZE = 1.8
const CRUMB_SPREAD = 34
const CRUMB_UP = 30
const bakedFor = new WeakMap()

/**
 * The dry flowers standing on their platform's soil, their pictures baked
 * on this live k once.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Dry flowers inst
 */
export function create(k) {
  if (!bakedFor.has(k)) bakedFor.set(k, bake(k))
  return {
    k,
    flowers: bakedFor.get(k).map((look, i) => ({
      ...look,
      bend: 0,
      speed: 0,
      brushed: false,
      phase: i * GOLDEN,
      humps: [{ state: 0, regrow: REGROW }, { state: 0, regrow: REGROW }]
    })),
    crumbs: Array.from({ length: CRUMB_SLOTS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, floor: 0, left: 0, pale: false })),
    crumbNext: 0,
    pos: k.vec2(0, 0),
    frame: null,
    pts: Array.from({ length: BEND_ROWS * 2 }, () => k.vec2(0, 0)),
    uv: Array.from({ length: BEND_ROWS * 2 }, () => k.vec2(0, 0)),
    indices: meshIndices(),
    crumbDark: k.Color.fromHex(C.crumb),
    crumbPale: k.Color.fromHex(C.cut)
  }
}

/**
 * Where a woodlouse stands to gnaw each hump: its middle's world X, the way
 * it faces (toward the flower), which flower and which of its humps (0:
 * left, 1: right).
 * @param {Object} inst - Dry flowers inst
 * @returns {Array<{x: number, dir: number, flower: number, side: number}>}
 */
export function spots(inst) {
  return inst.flowers.flatMap((flower, i) => [-1, 1].map((way, side) => ({ x: flower.x + way * (HUMP_X + MOUTH_REACH), dir: -way, flower: i, side })))
}

/**
 * Runs the sway, the humps growing back and the crumbs on by a frame.
 * @param {Object} inst - Dry flowers inst
 * @param {{x: number, y: number, vx: number}|null} hero - His feet and pace (px/s), null while he is gone
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, hero, dt) {
  const step = Math.min(dt, DT_MOST)
  const time = inst.k.time()
  for (let i = 0; i < inst.flowers.length; i++) {
    swing(inst.flowers[i], hero, step, time)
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
  flower.speed += spot.dir * BITE_KICK
  for (let i = 0; i < CRUMBS_A_BITE; i++) throwCrumb(inst, x, y, flower.humpFeet[spot.side], i % 2 === 0)
}

/**
 * A woodlouse chews at a hump (at every dip of its head): the flower
 * trembles.
 * @param {Object} inst - Dry flowers inst
 * @param {{flower: number}} spot - The spot it gnaws at
 */
export function chew(inst, spot) {
  inst.flowers[spot.flower].speed += (Math.random() < HALF ? -1 : 1) * CHEW_KICK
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
    drawCell(inst, flower.cells.ground[0][flower.humps[0].state], flower.x - GROUND_HALF, flower.ground - GROUND_UP)
    drawCell(inst, flower.cells.ground[1][flower.humps[1].state], flower.x - GROUND_LAP, flower.ground - GROUND_UP)
  }
}

/**
 * Draws the flowers in sight: their swaying stalks and heads, and the
 * crumbs.
 * @param {Object} inst - Dry flowers inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  inst.frame ??= inst.k.getSprite(SPRITE)?.data?.frames?.[0] ?? null
  if (!inst.frame) return
  for (let i = 0; i < inst.flowers.length; i++) {
    const flower = inst.flowers[i]
    if (isUnseen(flower, view)) continue
    drawStalk(inst, flower)
    drawHead(inst, flower)
  }
  for (let i = 0; i < inst.crumbs.length; i++) drawCrumb(inst, inst.crumbs[i])
}
//
// Whether nothing of a flower shows in the view.
//
function isUnseen(flower, view) {
  return flower.x + GROUND_HALF < view.left || flower.x - GROUND_HALF > view.right || flower.ground + GROUND_DOWN < view.top || flower.ground - flower.tall - HEAD_PIC > view.bottom
}
//
// The spring of its sway, pushed by the hero going through it.
//
function swing(flower, hero, dt, time) {
  const inside = Boolean(hero) && Math.abs(hero.x - flower.x) <= BRUSH_HALF && hero.y > flower.ground - flower.tall && hero.y < flower.ground + STALK_PAD
  const pace = inside && Math.abs(hero.vx) > BRUSH_LEAST ? Math.max(-1, Math.min(1, hero.vx / CFG.game.moveSpeed)) : 0
  pace && !flower.brushed && (flower.speed += pace * KICK)
  flower.brushed = pace !== 0
  const rest = Math.sin(time * BREATH_HZ * TAU + flower.phase) * BREATH + pace * LEAN
  flower.speed += ((rest - flower.bend) * STIFF - flower.speed * DAMP) * dt
  flower.bend = Math.max(-BEND_MOST, Math.min(BEND_MOST, flower.bend + flower.speed * dt))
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
function drawCell(inst, cell, x, y) {
  inst.k.drawSprite({ sprite: SPRITE, quad: cell.quad, width: cell.w, height: cell.h, pos: inst.pos.set(x, y) })
}
//
// The stalk as a mesh of BEND_ROWS rows: every row shifted aside as the
// square of its height over the foot, the tip by the whole bend.
//
function drawStalk(inst, flower) {
  const cell = flower.cells.stalk
  const q = inst.frame.q
  const top = flower.ground - flower.tall - STALK_PAD
  for (let r = 0; r < BEND_ROWS; r++) {
    const y = top + cell.h * r / (BEND_ROWS - 1)
    const up = Math.max(0, flower.ground - y) / flower.tall
    const x = flower.x - STALK_W * HALF + flower.bend * up * up
    const v = q.y + q.h * (cell.quad.y + cell.quad.h * r / (BEND_ROWS - 1))
    inst.pts[r * 2].x = x
    inst.pts[r * 2].y = y
    inst.pts[r * 2 + 1].x = x + STALK_W
    inst.pts[r * 2 + 1].y = y
    inst.uv[r * 2].x = q.x + q.w * cell.quad.x
    inst.uv[r * 2].y = v
    inst.uv[r * 2 + 1].x = q.x + q.w * (cell.quad.x + cell.quad.w)
    inst.uv[r * 2 + 1].y = v
  }
  inst.k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.indices, tex: inst.frame.tex })
}
//
// The head on the stalk's tip, turned as the tip bends.
//
function drawHead(inst, flower) {
  const cell = flower.cells.head
  inst.k.drawSprite({
    sprite: SPRITE,
    quad: cell.quad,
    width: cell.w,
    height: cell.h,
    anchor: 'center',
    angle: flower.bend / flower.tall * 2 * RAD_TO_DEG,
    pos: inst.pos.set(flower.x + flower.head.x + flower.bend, flower.ground + flower.head.y)
  })
}
//
// The stalk mesh's triangles: two between every row and the next.
//
function meshIndices() {
  return Array.from({ length: BEND_ROWS - 1 }, (_, r) => [r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2]).flat()
}
//
// Every flower's pictures on one atlas (a row a flower), grained, loaded on
// this k; returns for each what drawing it needs.
//
function bake(k) {
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.DRY_FLOWERS_ON)
  const sheet = Atlas.dryFlowers()
  if (!sheet) throw new Error('Could not load the dry flowers sheet')
  const plans = Layout.DRY_FLOWERS.map(spot => planOf(floor, spot, sheet))
  const cells = plans.map(plan => cellsOf(plan))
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
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  plans.forEach(plan => BakeCache.freeCanvas(plan.laid))
  BakeCache.freeCanvas(canvas)
  return plans.map((plan, i) => ({
    x: plan.x,
    ground: plan.ground,
    tall: plan.tall,
    head: { x: plan.look.head.x * plan.scale * plan.side, y: plan.look.head.y * plan.scale },
    humpFeet: plan.humpFeet,
    cells: {
      stalk: cells[i][0],
      head: cells[i][1],
      ground: [cells[i].slice(2, 2 + HUMP_STATES), cells[i].slice(2 + HUMP_STATES)]
    }
  }))
}
//
// What a flower is: where it stands, the soil under its humps, the look it
// is painted in (`side` -1: mirrored; `scale`: world px a sheet's px), its
// ground piece laid over the soil there.
//
function planOf(floor, spot, sheet) {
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
    ground: Ground.topAt(floor, spot.x),
    tall: spot.tall,
    humpFeet: [-1, 1].map(way => Ground.topAt(floor, spot.x + way * HUMP_X))
  }
  plan.laid = layGround(plan)
  plan.humps = [-1, 1].map(way => humpOf(plan, way))
  return plan
}
//
// The soil's top `x` px off a world X, px down from the soil there.
//
function soilOff(floor, at, x) {
  return Ground.topAt(floor, at + x) - Ground.topAt(floor, at)
}
//
// A flower's ground piece on a canvas of its own (BAKE_OVER px a world px),
// its columns moved down or up by as much as the soil here lies lower or
// higher than where it was painted.
//
function layGround(plan) {
  const { floor, sheet, look, side } = plan
  const canvas = document.createElement('canvas')
  canvas.width = GROUND_HALF * 2 * BAKE_OVER
  canvas.height = (GROUND_UP + GROUND_DOWN) * BAKE_OVER
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE_OVER, BAKE_OVER)
  ctx.imageSmoothingQuality = 'high'
  const top = GROUND_UP - SHEET.footY / PER_PX
  for (let x = -GROUND_HALF; x < GROUND_HALF; x += GROUND_STEP) {
    const from = side > 0 ? x : -x - GROUND_STEP
    const drop = soilOff(floor, plan.x, x) - soilOff(floor, look.soilX, from)
    ctx.drawImage(sheet, SHEET.ground * SHEET.w + SHEET.footX + from * PER_PX, plan.row * SHEET.h, GROUND_STEP * PER_PX, SHEET.h, x + GROUND_HALF, top + drop, GROUND_STEP, SHEET.h / PER_PX)
  }
  return canvas
}
//
// Where a hump's top lies in the laid ground piece (px off the foot) and how
// thick it is there: the first solid run down its column.
//
function humpOf(plan, way) {
  const x = way * HUMP_X
  const from = soilOff(plan.floor, plan.x, x) - HUMP_UP
  const rows = (HUMP_UP + HUMP_MOST) * BAKE_OVER
  const { data } = plan.laid.getContext('2d').getImageData((x + GROUND_HALF) * BAKE_OVER, Math.round((from + GROUND_UP) * BAKE_OVER), 1, rows)
  const solid = row => data[row * RGBA + RGBA - 1] >= HUMP_SOLID
  let top = 0
  while (top < rows && !solid(top)) top++
  let end = top
  while (end < rows && solid(end)) end++
  return { x, y: from + top / BAKE_OVER, thick: Math.max(HUMP_LEAST, Math.min(HUMP_MOST, (end - top) / BAKE_OVER)) }
}
//
// Its cells: stalk, head, then each half of the ground piece with its hump
// in every state.
//
function cellsOf(plan) {
  const ground = [0, 1].flatMap(half => Array.from({ length: HUMP_STATES }, (_, state) => ({ w: GROUND_HALF + GROUND_LAP, h: GROUND_UP + GROUND_DOWN, paint: ctx => paintGround(ctx, plan, half, state) })))
  return [
    { w: STALK_W, h: plan.tall + STALK_PAD + STALK_FOOT, paint: ctx => paintPiece(ctx, plan, SHEET.stalk, STALK_W * HALF, plan.tall + STALK_PAD) },
    { w: HEAD_PIC, h: HEAD_PIC, paint: ctx => paintPiece(ctx, plan, SHEET.head, HEAD_PIC * HALF - plan.look.head.x * plan.scale * plan.side, HEAD_PIC * HALF - plan.look.head.y * plan.scale) },
    ...ground
  ]
}
//
// One of a flower's painted pieces, its foot at (x, y) of the cell.
//
function paintPiece(ctx, plan, piece, x, y) {
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(x, y)
  ctx.scale(plan.scale * plan.side, plan.scale)
  ctx.drawImage(plan.sheet, piece * SHEET.w, plan.row * SHEET.h, SHEET.w, SHEET.h, -SHEET.footX, -SHEET.footY, SHEET.w, SHEET.h)
}
//
// A half of the ground piece, its hump bitten into from above — a pale
// notch, deeper each state, through it at the last.
//
function paintGround(ctx, plan, half, state) {
  ctx.translate(half ? GROUND_LAP : GROUND_HALF, GROUND_UP)
  ctx.drawImage(plan.laid, -GROUND_HALF, -GROUND_UP, GROUND_HALF * 2, GROUND_UP + GROUND_DOWN)
  state && paintBite(ctx, plan, half, state)
}
function paintBite(ctx, plan, half, state) {
  const { x, y, thick } = plan.humps[half]
  const rng = createSeededRandom(plan.seed + half * HUMP_STATES + state)
  const wide = NOTCH_W[state] * HALF
  const bottom = y + thick * NOTCH_DEEP[state]
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(x - wide - 1, y - 2)
  ctx.lineTo(x + wide + 1, y - 2)
  ctx.lineTo(x + wide * 0.4, bottom)
  ctx.lineTo(x - wide * 0.4, bottom)
  ctx.closePath()
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  //
  // The bitten faces: pale and fresh, with a ragged edge.
  //
  const low = Math.min(y + thick, bottom)
  ctx.strokeStyle = C.cut
  ctx.lineWidth = 1.2
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(x + side * (wide + 0.3), y + 0.4)
    ctx.lineTo(x + side * wide * (0.55 + rng() * 0.3), y + (low - y) * 0.55)
    ctx.lineTo(x + side * wide * 0.3, low)
    ctx.stroke()
  }
  //
  // Splinters and crumbs of it on the ground round the bite.
  //
  for (let i = 0; i < state * 3; i++) {
    const at = x + (rng() * 2 - 1) * CRUMB_LIE
    ctx.fillStyle = i % 2 ? C.cut : C.crumb
    ctx.fillRect(at, soilOff(plan.floor, plan.x, at) - 1.4 + rng(), 1.4, 1.4)
  }
}
