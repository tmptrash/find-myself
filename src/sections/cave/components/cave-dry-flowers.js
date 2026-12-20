import { CFG } from '../../../cfg.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { parseHex } from '../../../utils/helper.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The dry flowers of the corridor under the lake (Layout.DRY_FLOWERS):
// ordinary flowers gone to straw, shaped to recall the stalk-eyes — a thin
// stalk bent over at its top, a round head on it: a brown seed disc in a
// ring of shrivelled petals — with no eye in them. Their roots show in
// the soil under them, and on either side one root arches up out of the
// ground (a hump): that is where the woodlice come to gnaw (cave-eco.js:
// spots). A bite takes a notch out of the hump, through it at the third
// (it grows back a step every REGROW s), crumbs fly and the flower
// shudders; it sways when the hero passes by.
//
// Baked once per live k into one atlas (grained): for every flower its
// roots (as the soil lies under it), its stalk (a strip, bent as a mesh
// when it sways), its head (laid rigidly on the stalk's tip) and the two
// humps in each of their states. All of it draws from that one texture.
//
const SPRITE = 'cave0-dry-flowers'
const BAKE_OVER = 2
const GRAIN_SEED = 5821
const C = CAVE_CFG.dryFlower
const TAU = Math.PI * 2
const HALF = 0.5
const RAD_TO_DEG = 180 / Math.PI
//
// The stalk: FOOT_W px wide at its foot, TIP_W at its top, contoured
// CONTOUR px, a lit line along it. Its picture is STALK_W px wide, with
// STALK_PAD px over its tip and STALK_FOOT px under its foot (the dry
// leaves lying there); bent as a mesh of BEND_ROWS rows.
//
const FOOT_W = 5.2
const TIP_W = 2.6
const CONTOUR = 1.6
const STALK_W = 72
const STALK_PAD = 14
const STALK_FOOT = 6
const STALK_STEPS = 24
const BEND_ROWS = 9
//
// The head: HEAD_PIC px square round its middle, which lies HEAD_DROP px
// off the stalk's tip (down and on the way it leans: it hangs its head).
//
const HEAD_PIC = 44
const HEAD_DROP = { x: 3, y: 4 }
const DISC_R = 7
const PETALS = 13
const PETAL_LEN = 8
const PETAL_DROOP = 6
const PETAL_W = 3.6
const PETAL_GONE = 0.12
const SEEDS = 26
const GOLDEN = 2.39996
//
// The roots' picture: ROOT_HALF px either side of the foot, from ROOT_UP
// over it to ROOT_DOWN under it. A hump's root leaves the foot just under
// the soil, comes up HUMP_X px off it, HUMP_UP px over the ground, and goes
// down again; HUMP_HALF px either side of its top are the hump's own picture
// (HUMP_PIC_UP over the ground line to HUMP_PIC_DOWN under it).
//
const ROOT_HALF = 58
const ROOT_UP = 14
const ROOT_DOWN = 82
const HUMP_X = 22
const HUMP_UP = 6
const HUMP_HALF = 13
const HUMP_END_DEEP = 6
const HUMP_W = 4.4
const HUMP_PIC_UP = 14
const HUMP_PIC_DOWN = 14
//
// The deeper a root lies, the more it sinks into the soil's dark: from
// SHADE_FROM px under the foot, SHADE of the way at the picture's bottom.
//
const SHADE_FROM = 2
const SHADE = 0.72
const HUMP_STATES = 4
const NOTCH_W = [0, 4.5, 7, 7.5]
const NOTCH_DEEP = [0, 0.45, 0.75, 1.6]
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
    crumbDark: k.Color.fromHex(C.rootContour),
    crumbPale: k.Color.fromHex(C.rootCut)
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
 * Draws the roots in the soil of the flowers in sight (under every animal).
 * @param {Object} inst - Dry flowers inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawRoots(inst, view) {
  for (let i = 0; i < inst.flowers.length; i++) {
    const flower = inst.flowers[i]
    isUnseen(flower, view) || drawCell(inst, flower.cells.roots, flower.x - ROOT_HALF, flower.ground - ROOT_UP)
  }
}

/**
 * Draws the flowers in sight: their humps, their swaying stalks and heads,
 * and the crumbs.
 * @param {Object} inst - Dry flowers inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  inst.frame ??= inst.k.getSprite(SPRITE)?.data?.frames?.[0] ?? null
  if (!inst.frame) return
  for (let i = 0; i < inst.flowers.length; i++) {
    const flower = inst.flowers[i]
    if (isUnseen(flower, view)) continue
    drawHump(inst, flower, 0)
    drawHump(inst, flower, 1)
    drawStalk(inst, flower)
    drawHead(inst, flower)
  }
  for (let i = 0; i < inst.crumbs.length; i++) drawCrumb(inst, inst.crumbs[i])
}
//
// Whether nothing of a flower shows in the view.
//
function isUnseen(flower, view) {
  return flower.x + ROOT_HALF < view.left || flower.x - ROOT_HALF > view.right || flower.ground + ROOT_DOWN < view.top || flower.ground - flower.tall - HEAD_PIC > view.bottom
}
//
// The spring of its sway, pushed by the hero going through it.
//
function swing(flower, hero, dt, time) {
  const inside = Boolean(hero) && Math.abs(hero.x - flower.x) <= BRUSH_HALF && hero.y > flower.ground - flower.tall && hero.y < flower.ground + HUMP_PIC_DOWN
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
// One of a flower's humps in the state it is in.
//
function drawHump(inst, flower, side) {
  const way = side ? 1 : -1
  drawCell(inst, flower.cells.humps[side][flower.humps[side].state], flower.x + way * HUMP_X - HUMP_HALF, flower.humpFeet[side] - HUMP_PIC_UP)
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
  const plans = Layout.DRY_FLOWERS.map(spot => planOf(floor, spot))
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
  return plans.map((plan, i) => ({
    x: plan.x,
    ground: plan.ground,
    tall: plan.tall,
    head: { x: plan.tip.x + plan.lean * HEAD_DROP.x, y: plan.tip.y + HEAD_DROP.y },
    humpFeet: plan.humpFeet,
    cells: {
      roots: cells[i][0],
      stalk: cells[i][1],
      head: cells[i][2],
      humps: [cells[i].slice(3, 3 + HUMP_STATES), cells[i].slice(3 + HUMP_STATES)]
    }
  }))
}
//
// What a flower is: where it stands, the soil under its humps, its stalk's
// line (from its foot, px).
//
function planOf(floor, spot) {
  const ground = Ground.topAt(floor, spot.x)
  const { tall, lean } = spot
  const tip = { x: lean * tall * 0.24, y: -tall * 0.93 }
  return {
    floor,
    x: spot.x,
    seed: spot.seed,
    ground,
    tall,
    lean,
    tip,
    line: curve({ x: 0, y: 1 }, { x: -lean * tall * 0.14, y: -tall * 0.5 }, { x: lean * tall * 0.02, y: -tall * 1.12 }, tip),
    humpFeet: [-1, 1].map(way => Ground.topAt(floor, spot.x + way * HUMP_X))
  }
}
//
// The soil's top `x` px off a flower's foot, px down from the foot.
//
function soilAt(plan, x) {
  return Ground.topAt(plan.floor, plan.x + x) - plan.ground
}
//
// Its cells: roots, stalk, head, then each hump in every state.
//
function cellsOf(plan) {
  const humps = [-1, 1].flatMap(way => Array.from({ length: HUMP_STATES }, (_, state) => ({ w: HUMP_HALF * 2, h: HUMP_PIC_UP + HUMP_PIC_DOWN, paint: ctx => paintHump(ctx, plan, way, state) })))
  return [
    { w: ROOT_HALF * 2, h: ROOT_UP + ROOT_DOWN, paint: ctx => paintRoots(ctx, plan) },
    { w: STALK_W, h: plan.tall + STALK_PAD + STALK_FOOT, paint: ctx => paintStalk(ctx, plan) },
    { w: HEAD_PIC, h: HEAD_PIC, paint: ctx => paintHead(ctx, plan) },
    ...humps
  ]
}
//
// The roots in the soil: a crooked tap root and its side roots going down,
// and on each side the surface root that runs out to the hump and, past it,
// on down into the soil.
//
function paintRoots(ctx, plan) {
  const rng = createSeededRandom(plan.seed + 1)
  ctx.translate(ROOT_HALF, ROOT_UP)
  const tap = wander(rng, { x: 0, y: 1 }, { x: (rng() - HALF) * 18, y: ROOT_DOWN - 12 }, 7, 5)
  strand(ctx, tap, FOOT_W, 0.8)
  for (let i = 1; i < 6; i++) {
    const from = tap[i]
    const way = i % 2 ? 1 : -1
    const to = { x: from.x + way * (14 + rng() * 24), y: Math.min(ROOT_DOWN - 6, from.y + 8 + rng() * 22) }
    const side = wander(rng, from, to, 4, 4)
    strand(ctx, side, 2.6 - i * 0.2, 0.6)
    strand(ctx, wander(rng, side[2], { x: side[2].x + way * (4 + rng() * 9), y: side[2].y + 7 + rng() * 10 }, 3, 3), 1.1, 0.4)
  }
  for (const way of [-1, 1]) {
    const near = way * (HUMP_X - HUMP_HALF + 1)
    const far = way * (HUMP_X + HUMP_HALF - 1)
    strand(ctx, wander(rng, { x: way * 2, y: 3 }, { x: near, y: soilAt(plan, near) + HUMP_END_DEEP - 1 }, 3, 1.5), HUMP_W + 0.6, HUMP_W)
    const end = { x: way * (ROOT_HALF - 6 - rng() * 8), y: 22 + rng() * 20 }
    strand(ctx, wander(rng, { x: far, y: soilAt(plan, far) + HUMP_END_DEEP }, end, 5, 4), HUMP_W * 0.8, 0.6)
  }
  shade(ctx)
}
//
// What is painted of the roots darkened by its depth (see SHADE).
//
function shade(ctx) {
  const dark = ctx.createLinearGradient(0, SHADE_FROM, 0, ROOT_DOWN)
  const [r, g, b] = parseHex(C.rootContour)
  dark.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
  dark.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${SHADE})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = dark
  ctx.fillRect(-ROOT_HALF, SHADE_FROM, ROOT_HALF * 2, ROOT_DOWN - SHADE_FROM)
  ctx.globalCompositeOperation = 'source-over'
}
//
// The dry stalk with its two curled leaves, and the dead leaves lying at its
// foot.
//
function paintStalk(ctx, plan) {
  const rng = createSeededRandom(plan.seed + 2)
  ctx.translate(STALK_W * HALF, plan.tall + STALK_PAD)
  for (const way of [-1, 1]) {
    const reach = 9 + rng() * 6
    leaf(ctx, { x: 0, y: 0 }, { x: way * reach, y: 1 + rng() * 2 }, -3 - rng() * 3, 3.2, C.leaf)
  }
  strand(ctx, plan.line, FOOT_W, TIP_W, C.stalk, C.stalkLight)
  for (const [at, way] of [[0.34, -plan.lean], [0.56, plan.lean]]) {
    const from = plan.line[Math.round(at * STALK_STEPS)]
    const to = { x: from.x + way * (10 + rng() * 5), y: from.y + 3 + rng() * 8 }
    leaf(ctx, from, to, -5 - rng() * 3, 3, at < HALF ? C.leaf : C.leafLight)
  }
}
//
// The head: dry sepals behind, a ring of shrivelled petals hanging down (a
// few gone), and the seed disc, its seeds in a spiral.
//
function paintHead(ctx, plan) {
  const rng = createSeededRandom(plan.seed + 3)
  ctx.translate(HEAD_PIC * HALF, HEAD_PIC * HALF)
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + rng() * 0.4
    leaf(ctx, { x: 0, y: 0 }, { x: Math.cos(a) * (DISC_R + 4), y: Math.sin(a) * (DISC_R + 4) }, 0, 2.2, C.leaf)
  }
  for (let i = 0; i < PETALS; i++) {
    const a = i / PETALS * TAU + (rng() - HALF) * 0.3
    if (rng() < PETAL_GONE) continue
    const low = HALF + HALF * Math.sin(a)
    const len = DISC_R + PETAL_LEN * (0.6 + rng() * 0.5) * (0.7 + low * 0.6)
    const from = { x: Math.cos(a) * DISC_R * 0.7, y: Math.sin(a) * DISC_R * 0.7 }
    const to = { x: Math.cos(a) * len * (1 - low * 0.25), y: Math.sin(a) * len * 0.8 + PETAL_DROOP * (0.3 + rng() * 0.7) }
    leaf(ctx, from, to, -3 - rng() * 2, PETAL_W * (0.7 + rng() * 0.6), rng() < HALF ? C.petal : C.petalShade, C.petalTip)
  }
  ctx.fillStyle = C.contour
  disc(ctx, 0, 0, DISC_R + CONTOUR)
  ctx.fillStyle = C.disc
  disc(ctx, 0, 0, DISC_R)
  for (let i = 1; i <= SEEDS; i++) {
    const r = Math.sqrt(i / SEEDS) * (DISC_R - 1.2)
    ctx.fillStyle = i % 3 ? C.discDot : C.discDark
    disc(ctx, Math.cos(i * GOLDEN) * r, Math.sin(i * GOLDEN) * r, 0.75)
  }
}
//
// One hump in a state: the arched root, bitten into from above — a pale
// notch, deeper each state, through it at the last.
//
function paintHump(ctx, plan, way, state) {
  const off = way * HUMP_X
  const ground = soilAt(plan, off)
  ctx.translate(HUMP_HALF, HUMP_PIC_UP)
  const ends = [-HUMP_HALF, HUMP_HALF].map(x => ({ x, y: soilAt(plan, off + x) - ground + HUMP_END_DEEP }))
  const top = -HUMP_UP
  const arch = curve(ends[0], { x: -HUMP_HALF * 0.55, y: top - 3 }, { x: HUMP_HALF * 0.55, y: top - 3 }, ends[1])
  strand(ctx, arch, HUMP_W, HUMP_W)
  if (!state) return
  const crest = arch[STALK_STEPS / 2].y
  const half = NOTCH_W[state] * HALF
  const deep = HUMP_W * NOTCH_DEEP[state]
  const rng = createSeededRandom(plan.seed + 4 + way + state)
  const bottom = crest - HUMP_W * HALF + deep
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(-half - 1, crest - HUMP_W - 2)
  ctx.lineTo(half + 1, crest - HUMP_W - 2)
  ctx.lineTo(half * 0.4, bottom)
  ctx.lineTo(-half * 0.4, bottom)
  ctx.closePath()
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  //
  // The bitten faces: pale fresh wood with a ragged edge.
  //
  ctx.strokeStyle = C.rootCut
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(side * (half + 0.3), crest - HUMP_W * HALF)
    ctx.lineTo(side * half * (0.55 + rng() * 0.3), Math.min(crest + HUMP_W * HALF, crest - HUMP_W * HALF + deep * 0.55))
    ctx.lineTo(side * half * 0.3, Math.min(crest + HUMP_W * HALF, bottom))
    ctx.stroke()
  }
  //
  // Splinters and crumbs of it on the ground round the bite.
  //
  for (let i = 0; i < state * 3; i++) {
    const x = (rng() * 2 - 1) * (HUMP_HALF - 2)
    ctx.fillStyle = i % 2 ? C.rootCut : C.root
    ctx.fillRect(x, soilAt(plan, off + x) - ground - 1.4 + rng(), 1.4, 1.4)
  }
}
//
// A tapered, contoured strand along a line of points, with a lit line along
// its upper left.
//
function strand(ctx, pts, from, to, core = C.root, light = C.rootLight) {
  ctx.lineCap = 'round'
  for (const [color, grow, shift, share] of [[C.rootContour, CONTOUR * 2, 0, 1], [core, 0, 0, 1], [light, 0, -0.6, 0.35]]) {
    ctx.strokeStyle = color
    for (let i = 1; i < pts.length; i++) {
      ctx.lineWidth = Math.max(0.6, (from + (to - from) * i / (pts.length - 1)) * share + grow)
      ctx.beginPath()
      ctx.moveTo(pts[i - 1].x + shift, pts[i - 1].y + shift)
      ctx.lineTo(pts[i].x + shift, pts[i].y + shift)
      ctx.stroke()
    }
  }
}
//
// A dry leaf or petal from a point to its tip, `curl` px of its middle bent
// off the straight line, `wide` px across, contoured, with its midrib.
//
function leaf(ctx, from, to, curl, wide, color, tip = color) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const mid = { x: (from.x + to.x) * HALF + nx * curl * HALF, y: (from.y + to.y) * HALF + ny * curl * HALF }
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.quadraticCurveTo(mid.x + nx * wide, mid.y + ny * wide, to.x, to.y)
  ctx.quadraticCurveTo(mid.x - nx * wide, mid.y - ny * wide, from.x, from.y)
  ctx.lineJoin = 'round'
  ctx.lineWidth = CONTOUR * 1.4
  ctx.strokeStyle = C.contour
  ctx.stroke()
  const shade = ctx.createLinearGradient(from.x, from.y, to.x, to.y)
  shade.addColorStop(HALF, color)
  shade.addColorStop(1, tip)
  ctx.fillStyle = shade
  ctx.fill()
  ctx.lineWidth = 0.6
  ctx.strokeStyle = C.petalTip
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.quadraticCurveTo(mid.x, mid.y, (from.x + to.x * 3) * 0.25, (from.y + to.y * 3) * 0.25)
  ctx.stroke()
}
//
// A filled circle.
//
function disc(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
//
// STALK_STEPS + 1 points of a cubic curve.
//
function curve(a, b, c, d) {
  return Array.from({ length: STALK_STEPS + 1 }, (_, i) => {
    const t = i / STALK_STEPS
    const u = 1 - t
    return {
      x: a.x * u * u * u + 3 * b.x * u * u * t + 3 * c.x * u * t * t + d.x * t * t * t,
      y: a.y * u * u * u + 3 * b.y * u * u * t + 3 * c.y * u * t * t + d.y * t * t * t
    }
  })
}
//
// A crooked line from one point to another: `steps` legs, its joints
// thrown `by` px off the straight way.
//
function wander(rng, from, to, steps, by) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const off = i && i < steps ? (rng() * 2 - 1) * by : 0
    return { x: from.x + (to.x - from.x) * t + off, y: from.y + (to.y - from.y) * t + off * HALF }
  })
}
