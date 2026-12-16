import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Habitat from './cave-habitat.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// What the burrows' animals have dug into the corridors' soil
// (cave-eco.js), laid out once per page and painted into the terrain's
// own bake (cave-scene.js) — nothing of it is drawn at run time:
//
// - the earthworms' tunnels: WORM_NETS, each a small net under one floor
//   between x1 and x2 — `nodes` chambers `deep` px under the soil's top
//   (by turns shallow and deep), joined one to the next by a bowed tunnel,
//   with a few short cuts (every BRANCH_EVERY-th chamber on to the next
//   but one), and from the chambers named in `exits` a tunnel up to a
//   mouth in the floor. No tunnel is a clean arc: it wanders off its bow
//   (WANDER px, a slow swing every WANDER_LEN px of it and a quicker,
//   smaller one), its two walls are torn — each point of a wall stands in
//   or out by up to JAG px, and here and there (BITE_CHANCE) a bite of
//   BITE..+RANGE px is gone out of it —, small stones stick out of the
//   walls (one every PEBBLE_GAP..+RANGE px, PEBBLE_H..+RANGE px tall) and
//   crumbs of soil lie in the bore; a chamber is a lumpy hollow, round
//   and never spiky: BLOB points round it, its radius swelling by a few
//   slow waves (BLOB_WAVES: [how many round it, share of the radius]
//   each) and a fine jag (BLOB_JAG). Past a mouth a worm lies out on the
//   floor for OUT_LEN px (an `open` stretch of its way: it is in plain
//   sight there). Tunnels are seen in the soil's cut: a dark bore with a
//   lit lower lip. All of it is laid out once, by the net's own seed —
//   every picture of the cave shows the same walls. A worm goes by the
//   nets' own ways only (hops: for every two points of a net, the tunnel
//   to take first). Both nets lie under the corridor's right part.
// - the woodlice's burrows (LOUSE_HOLES), each a den of its own (one by
//   the pool's left bank, a long `tunnel`, drops steeply by the bank and
//   bows on wide bends deep under the pool's bed, then out of the world
//   to the right: the pool's woodlice come in that way, cave-eco.js;
//   another in the depths' right part, down on wide bends out of the
//   world's bottom: the woodlice right of the depths' stalk-eye come in
//   that way; one at the foot of the depths' slope their `nest`, down
//   under the slope on wide bends out of the world's bottom too: those
//   left of that eye come in that way; both of the depths' are `inOnly`:
//   their woodlice come in by them and none goes down them again, to hide
//   or to sleep — they ran off out of the level that way), the burrow under the depths' stalk-eye
//   (PITS: a woodlice's burrow as a newts' is laid — a V, its two mouths
//   either side of the eye, out of its reach, their ways down to the one
//   chamber under its foot, Layout.PIT: each way down by uneven legs and
//   wandering (`wander` px), never a straight cut, flattening as it comes
//   to the chamber, so the V's bottom is a rounded bowl, no sharp corner;
//   `pit`: the eye's roots show across it darkened, not cut away behind
//   it — shadePitBores), and
//   the newts' (NEWT_BURROWS): each of theirs one deep chamber (`room`: its
//   middle at x, `deep` px under the floor's top there) with two mouths
//   or more in its floor, a way from each down to it — a newt goes in at
//   one and may come out at another (one with a single mouth, where the
//   floor has no room for more, has no `room`: its way's legs end at its
//   chamber; newcomers come up one of them out of sight, cave-eco.js — the
//   pool's woodlice's tunnel is the one way into the cave by the pool).
//   No two alike: each its own `shape` (its bore's width, its
//   chamber's size — a small cell, a wide hall, a long flat gallery, a
//   deep round one), ways steep or gently stepped. Seen whole in the soil's cut: a
//   mouth in a floor (DEN[kind].half px to either side, standing DEN_LIP
//   px open over the soil's top), a way going down from it by its `legs`
//   (the first never steeper than about 55°: a newt goes in along it
//   without its body folding at the lip)
//   ([px along, px down] each, to the side `side` says) — on from the
//   last one to the chamber it shares, if it has one — round every corner
//   on a bend no tighter than `bend` px (so its walls never fold over;
//   less only where its legs are too short for that), to a chamber at its
//   end (`room`: its half length and half height; a shared chamber is the
//   ways' chambers run into one). The bore is one outline round that way
//   (`wall`: its half width) — flaring to the mouth over DEN_FLARE px,
//   swelling smoothly (DEN_BLEND) into the chamber, an egg with a flatter
//   floor than roof (its middle CHAMBER_RISE of its growth over the way),
//   rounded off at the far end. Both walls are cut like a real cave's
//   and never smooth or spiky: two slow swells (DEN_SWELL: [px, wave
//   length px] each), a fine jag (DEN_JAG px from sample to sample) and,
//   now and then (DEN_CHIP_CHANCE of the samples), a flat-sided chip out
//   of the soil or a lip standing into the bore (DEN_CHIP: px deep
//   either way, px long; DEN_CHIP_RAMP of it slanting in and out); the
//   way itself wanders a little (DEN_WANDER px, DEN_WANDER_LEN px a
//   swing). The bore's back wall is cracked (a crack every IN_CRACK_EVERY
//   px of its way: IN_CRACK_KINKS..+RANGE kinks of IN_KINK..+RANGE px,
//   IN_CRACK_W..+RANGE px wide, a faint lit edge over it) and studded with
//   small dark stones (one every IN_STONE_EVERY px: IN_STONE_H..+RANGE px,
//   IN_STONE_SHADE darker than the walls' stones). Past its mouth
//   (DEN_FLARE + ROOF_FROM px on) its roof stays
//   ROOF px under the soil's top at least: where the floor falls away the
//   way its burrow runs, the burrow goes down deeper, never breaking
//   through as a long open trench. Stones stick out of its walls, crumbs
//   lie on its floor. An
//   animal crawls in along that way and lies in the chamber in plain
//   sight, on the bore's floor (floorAt); it comes out the way it went
//   in. A woodlouse's narrow
//   mouth may be plugged (`plug`: the curled woodlouse lying on it) —
//   then nothing goes in or out there; a newt's is wide enough for a
//   rolling ball to drop in and roll down to the chamber. A mouth is
//   moved off a stone lying on its spot (up to HOLE_SHIFT px, tried every
//   HOLE_SHIFT_STEP).
// All of it is painted a few shades under the soil's own brown, darker
// the deeper a den goes (COLORS.bore … boreDeep); nothing is black.
//
export const HOLE_KIND = { LOUSE: 'louse', NEWT: 'newt' }
const COLORS = CAVE_CFG.eco.colors
const WORM_NETS = [
  { floor: 'passage', x1: 1960, x2: 2320, deep: [26, 66], nodes: 6, exits: [0, 3, 5], seed: 37 },
  { floor: 'passage', x1: 2380, x2: 2700, deep: [26, 66], nodes: 6, exits: [1, 4], seed: 41 }
]
const LOUSE_HOLES = [
  { floor: 'passage', x: 470, side: -1 },
  { floor: 'passage', x: 700, side: 1 },
  { floor: 'passage', x: 1010, side: 1 },
  { floor: 'passage', x: 1150, side: -1 },
  { floor: 'passage', x: 1645, side: -1 },
  { floor: 'passage', x: 3960, side: -1 },
  { floor: 'passage', x: 4090, side: 1 },
  { floor: 'passage', x: 4128, side: 1, legs: [[18, 26], [26, 62], [42, 66], [56, 34], [70, 8], [70, -14], [60, -20]], shape: { bend: 44 }, tunnel: true },
  { floor: Layout.PIT.on, x: Layout.GLOW_POOL.x1 - 46, side: 1, legs: [[20, 24], [38, 28], [10, 56], [34, 42], [8, 74], [30, 52], [12, 70], [20, 48]], shape: { bend: 40 }, tunnel: true, inOnly: true },
  { floor: Layout.PIT.on, x: 1236, side: -1, legs: [[22, 26], [40, 30], [14, 58], [36, 44], [12, 76], [34, 56], [16, 72], [24, 50]], shape: { bend: 40 }, nest: true, inOnly: true }
]
//
// The pit's right way is sealed (`sealed`): its first PIT_SEALED px from
// the floor's top stay soil — its bore begins under it, its end there
// rounded off as a chamber's far end is (over the bore's half width) —,
// and it has no mouth: nothing goes in or out there, no ball rolls in.
//
const PIT_SEALED = 80
const PITS = [
  {
    floor: Layout.PIT.on,
    kind: HOLE_KIND.LOUSE,
    room: { x: Layout.PIT.x, deep: Layout.PIT.deep },
    shape: { half: 23, wall: 19, room: [44, 28], bend: 40, wander: 5 },
    mouths: [
      { x: Layout.PIT.x1, side: 1, legs: [[20, 28], [34, 40], [30, 26], [44, 38], [36, 22]] },
      { x: Layout.PIT.x2, side: -1, legs: [[24, 32], [28, 30], [40, 36], [32, 24], [42, 30]], sealed: PIT_SEALED }
    ]
  }
]
const PIT_SEED_AT = 50
const NEWT_BURROWS = [
  {
    floor: 'passage',
    shape: { wall: 12, room: [28, 16] },
    mouths: [
      { x: 840, side: -1, legs: [[28, 38], [30, 22], [36, 34], [22, 10], [18, -6]] }
    ]
  },
  {
    floor: 'passage',
    room: { x: 1460, deep: 185 },
    shape: { wall: 13, room: [34, 20] },
    mouths: [
      { x: 1390, side: 1, legs: [[24, 34], [18, 46], [12, 44]] },
      { x: 1530, side: -1, legs: [[24, 34], [18, 46], [12, 40]] }
    ]
  },
  {
    floor: 'passage',
    shape: { wall: 13, room: [32, 18] },
    mouths: [
      { x: 3560, side: -1, legs: [[18, 44], [12, 58], [24, 52], [34, 24]] }
    ]
  },
]
const DEN = {
  [HOLE_KIND.LOUSE]: { half: 9, wall: 9.5, legs: [[16, 25], [34, 7]], room: [19, 17], bend: 16 },
  [HOLE_KIND.NEWT]: { half: 17, wall: 13, legs: [], room: [34, 19], bend: 24 }
}
const DEN_LIP = 4
const DEN_SEED = 500
const DEN_FLARE = 12
const DEN_BLEND = 4
const CHAMBER_RISE = 0.4
const DEN_SWELL = [[1.4, 26], [0.7, 11]]
const DEN_JAG = 0.9
const DEN_CHIP_CHANCE = 0.06
const DEN_CHIP = { deep: [-1.6, 3], long: [5, 11] }
const DEN_CHIP_RAMP = 0.3
const DEN_WANDER = 2
const DEN_WANDER_LEN = 60
const DEN_CAP_STEP = 1
const DEN_PEBBLE_GAP = 26
const ROOF = 7
const IN_CRACK_EVERY = 26
const IN_CRACK_KINKS = 3
const IN_CRACK_KINKS_RANGE = 4
const IN_KINK = 3
const IN_KINK_RANGE = 6
const IN_KINK_TURN = 0.8
const IN_CRACK_W = 0.8
const IN_CRACK_W_RANGE = 0.8
const IN_LIT = 0.8
const IN_LIT_ALPHA = 0.35
const IN_ACROSS = 0.7
const IN_STONE_EVERY = 34
const IN_STONE_H = 2.5
const IN_STONE_H_RANGE = 3
const IN_STONE_SHADE = 0.6
const IN_SEED = 7700
const ROOF_FROM = 10
const HOLE_SHIFT = 70
const HOLE_SHIFT_STEP = 6
const HOLE_STONE_CLEAR = 8
const SAMPLE = 3
const BRANCH_EVERY = 3
const NODE_JITTER = 0.25
const SHALLOW = 0.3
const DEEP_FROM = 0.72
const BOW = 0.16
const BOW_RANGE = 0.1
const MOUTH_DX = 22
const OUT_LEN = 46
const OUT_UP = 3
const WALL = 3.2
const JAG = 2.4
const JAG_IN = 0.35
const BITE_CHANCE = 0.14
const BITE = 2.2
const BITE_RANGE = 2.4
const WANDER = 5
const WANDER_LEN = 70
const WANDER_FINE = 0.4
const PEBBLE_GAP = 34
const PEBBLE_GAP_RANGE = 56
const PEBBLE_H = 4
const PEBBLE_H_RANGE = 5
const PEBBLE_TURN = 0.7
const PEBBLE_SHADE = 0.3
const CRUMB_CHANCE = 0.1
const CRUMB_R = 0.8
const CRUMB_R_RANGE = 0.9
const BLOB = 28
const BLOB_WAVES = [[2, 0.13], [3, 0.08], [5, 0.04]]
const BLOB_JAG = 0.05
const RIM_DY = 1.5
const TAU = Math.PI * 2
const CHAMBER_RX = 8
const CHAMBER_RY = 5.5
const MOUTH_RX = 6
const MOUTH_RY = 3.5
const MOUTH_LIFT = 1
const RIM_ALPHA = 0.55
const PAINT_PAD = 60
const CLIP_STEP = 2
const DIG_OVER = 160
const HALF = 0.5
let burrows = null

/**
 * The burrows (laid out once per page).
 * @returns {{nets: Array<Object>, holes: Array<Object>, digs: Array<Object>}} The worms' nets — each its floor, its points (x, y, whether a chamber), its ways (`a`, `b`: its ends' points; xs, ys: its samples; len; open) and its hops —, the burrows' mouths (kind, floor, x, y of the mouth, half, side, plug, lodge: who lies in it — `who`, one for all the mouths of a chamber —, mates: the indices of all the mouths into its chamber, itself too; den: the way down to the chamber's middle — xs, ys, len, step —, at: the chamber's middle, bore: its cut walls, floorOff: how far under the way its floor lies) and the burrows as painted (each its floor, box and mouths)
 */
export function get() {
  if (burrows) return burrows
  const holes = LOUSE_HOLES.map((spec, i) => layHole(spec, HOLE_KIND.LOUSE, i, null))
  const digs = holes.map(hole => ({ floor: hole.floor, box: hole.box, holes: [hole] }))
  NEWT_BURROWS.forEach((spec, i) => digs.push(layBurrow(spec, i, holes)))
  PITS.forEach((spec, i) => digs.push(layBurrow({ ...spec, pit: true }, PIT_SEED_AT + i, holes)))
  burrows = { nets: WORM_NETS.map(layNet), holes, digs }
  return burrows
}

/**
 * Paints the burrows that reach into a world rect over the soil: the
 * worms' tunnels with their chambers and mouths, the holes — each only
 * under its floor's own top line: nothing dug stands out over the ground.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 */
export function paint(ctx, rect) {
  if (rect.y2 < topY()) return
  const all = get()
  all.nets.forEach(net => overlaps(net.box, rect) && paintUnderTop(ctx, net, paintNet))
  all.digs.forEach(dig => overlaps(dig.box, rect) && paintUnderTop(ctx, dig, paintDig))
}

/**
 * Every mouth dug in a floor — the burrows' and the worms' tunnels' (what
 * grows keeps off them: cave-plants.js) —, laid out once.
 * @returns {Array<{on: string, x: number, half: number}>} Each one's floor (its platform's id), its middle and half width
 */
export function mouths() {
  const all = get()
  const floors = Habitat.get()
  return [
    ...all.holes.map(hole => ({ on: floors[hole.floor].id, x: hole.x, half: hole.half })),
    ...all.nets.flatMap(net => net.points.filter(point => point.mouth).map(point => ({ on: floors[net.floor].id, x: point.x, half: MOUTH_RX })))
  ]
}

/**
 * Whether a world point lies in a burrow's bore (the worms' thin tunnels
 * are not counted, nor a pit's: what grows in the soil shows across it).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isDug(x, y) {
  const holes = get().holes
  for (let i = 0; i < holes.length; i++) {
    const box = holes[i].box
    if (!holes[i].pit && x >= box.x1 && x <= box.x2 && y >= box.y1 && y <= box.y2 && inBore(holes[i].bore, x, y)) return true
  }
  return false
}

/**
 * Cuts the burrows' bores reaching into a world rect out of what is drawn
 * on a context: what lies in the soil behind a burrow (a stalk-eye's
 * roots) shows across its hollow only as much as `keep` — the burrow lies
 * in front.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect it covers
 * @param {number} [keep=0] - How much of it still shows there (0: none … 1: all)
 */
export function cutBores(ctx, rect, keep = 0) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = 1 - keep
  ctx.fillStyle = COLORS.boreDeep
  get().holes.forEach(hole => !hole.pit && overlaps(hole.box, rect) && fillWay(ctx, hole.bore, 0))
  ctx.restore()
}

/**
 * Shades what is drawn on a context behind the pit's bores (the
 * stalk-eye's roots it runs through): pulled `shade` of the way toward the
 * bores' deep colour and `fade` of it gone — seen dark at the back of the
 * hollow, the burrow lying in front of them.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect it covers
 * @param {number} shade - How far toward the bores' deep colour (0 … 1)
 * @param {number} fade - How much of it is gone there (0 … 1)
 */
export function shadePitBores(ctx, rect, shade, fade) {
  const pits = get().holes.filter(hole => hole.pit && overlaps(hole.box, rect))
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = shade
  ctx.fillStyle = COLORS.boreDeep
  pits.forEach(hole => fillWay(ctx, hole.bore, 0))
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = fade
  pits.forEach(hole => fillWay(ctx, hole.bore, 0))
  ctx.restore()
}

/**
 * How far under a burrow's way its floor lies `s` px down it (an animal
 * lying in the burrow lies on that floor).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way (held at its ends)
 * @returns {number} Px
 */
export function floorAt(hole, s) {
  const at = Math.max(0, Math.min(hole.floorOff.length - 1, s / hole.den.step))
  const n = Math.min(hole.floorOff.length - 2, Math.floor(at))
  return hole.floorOff[n] + (hole.floorOff[n + 1] - hole.floorOff[n]) * (at - n)
}

/**
 * A point of a way at arc length s from its `a` end (held at its ends).
 * @param {Object} way - A net's way
 * @param {number} s - Px along it
 * @param {{x: number, y: number}} out - Written
 * @returns {{x: number, y: number}} out
 */
export function pointOn(way, s, out) {
  const at = Math.max(0, Math.min(way.xs.length - 1, s / way.step))
  const n = Math.min(way.xs.length - 2, Math.floor(at))
  out.x = way.xs[n] + (way.xs[n + 1] - way.xs[n]) * (at - n)
  out.y = way.ys[n] + (way.ys[n + 1] - way.ys[n]) * (at - n)
  return out
}
//
// Whether a point lies inside a bore's outline: its left wall on and its
// right wall back, one ring (crossings of a ray to its right counted).
//
function inBore(bore, x, y) {
  const ring = bore.lx.length * 2
  let inside = false
  for (let n = 0; n < ring; n++) {
    const ax = ringOf(bore.lx, bore.rx, n)
    const ay = ringOf(bore.ly, bore.ry, n)
    const bx = ringOf(bore.lx, bore.rx, (n + 1) % ring)
    const by = ringOf(bore.ly, bore.ry, (n + 1) % ring)
    ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay) && (inside = !inside)
  }
  return inside
}
function ringOf(left, right, n) {
  return n < left.length ? left[n] : right[left.length * 2 - 1 - n]
}
//
// Paints something dug (a net, a burrow) cut off along its floor's top
// line: the soil's very top across its box, every CLIP_STEP px.
//
function paintUnderTop(ctx, dug, paintDug) {
  const floor = Habitat.get()[dug.floor]
  const box = dug.box
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(box.x1, box.y2)
  for (let x = box.x1; x < box.x2; x += CLIP_STEP) ctx.lineTo(x, Habitat.topY(floor, x))
  ctx.lineTo(box.x2, Habitat.topY(floor, box.x2))
  ctx.lineTo(box.x2, box.y2)
  ctx.closePath()
  ctx.clip()
  paintDug(ctx, dug)
  ctx.restore()
}
//
// The burrows' top: nothing of them lies higher than DIG_OVER px over
// the highest point of the floors' base lines (a floor's knots, not its
// start: the corridor's floor climbs a long way up the chamber) — a
// picture of the cave above that (the menu's) is painted without laying
// them out at all.
//
function topY() {
  return Math.min(...CAVE_CFG.eco.floors.map(id => highestOf(Layout.PLATFORMS.find(p => p.id === id)))) - DIG_OVER
}
function highestOf(p) {
  return p.top ? Math.min(...p.top.map(([, y]) => y)) : p.y
}
//
// A worm net: its chambers, the tunnels between them, its mouths and the
// stretch of floor past each, then for every two points the way to take
// first from one toward the other.
//
function layNet(spec) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const rng = createSeededRandom(spec.seed)
  const points = []
  const ways = []
  const span = (spec.x2 - spec.x1) / spec.nodes
  for (let i = 0; i < spec.nodes; i++) {
    const x = spec.x1 + (i + HALF + (rng() - HALF) * 2 * NODE_JITTER) * span
    const share = i % 2 ? DEEP_FROM + rng() * (1 - DEEP_FROM) : rng() * SHALLOW
    points.push({ x, y: Habitat.topY(floor, x) + spec.deep[0] + (spec.deep[1] - spec.deep[0]) * share, chamber: true })
  }
  for (let i = 0; i + 1 < spec.nodes; i++) ways.push(layWay(rng, points, i, i + 1, bowOf(rng, i)))
  for (let i = 0; i + 2 < spec.nodes; i += BRANCH_EVERY) ways.push(layWay(rng, points, i, i + 2, bowOf(rng, i + 1) * 2))
  spec.exits.forEach(i => layExit(floor, rng, points, ways, i))
  const net = { floor: floor.i, points, ways, hops: null, box: boxOf(ways), pebbles: [], crumbs: [] }
  net.hops = points.map((_, from) => hopsFrom(net, from))
  ways.filter(way => !way.open).forEach(way => tear(rng, net, way, WALL))
  points.filter(point => point.chamber).forEach(point => { point.blob = lumps(rng) })
  return net
}
//
// How far a tunnel bows off the straight line between its ends (a share
// of its length), by turns to one side and the other.
//
function bowOf(rng, i) {
  return (i % 2 ? -1 : 1) * (BOW + rng() * BOW_RANGE)
}
//
// A tunnel between two points of a net, sampled every SAMPLE px: bowed,
// and wandering off its bow in a slow swing and a quicker, smaller one
// (none at its ends: it meets its chambers where they are).
//
function layWay(rng, points, a, b, bow) {
  const p = points[a]
  const q = points[b]
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
  const cx = (p.x + q.x) * HALF - (q.y - p.y) * bow
  const cy = (p.y + q.y) * HALF + (q.x - p.x) * bow
  const count = Math.max(2, Math.ceil(len / SAMPLE) + 1)
  const xs = new Float32Array(count)
  const ys = new Float32Array(count)
  const slow = { turns: len / WANDER_LEN, at: rng() * TAU }
  const quick = { turns: len / (WANDER_LEN * WANDER_FINE), at: rng() * TAU }
  for (let n = 0; n < count; n++) {
    const u = n / (count - 1)
    const off = Math.sin(u * Math.PI) * WANDER * (Math.sin(u * TAU * slow.turns + slow.at) + WANDER_FINE * Math.sin(u * TAU * quick.turns + quick.at))
    xs[n] = (1 - u) * (1 - u) * p.x + 2 * u * (1 - u) * cx + u * u * q.x - (q.y - p.y) / len * off
    ys[n] = (1 - u) * (1 - u) * p.y + 2 * u * (1 - u) * cy + u * u * q.y + (q.x - p.x) / len * off
  }
  return measured({ a, b, xs, ys, open: false })
}
//
// A tunnel's torn walls (lx / ly, rx / ry: a point of each wall per
// sample, `wall` px either side of its line), the small stones that
// stick out of them and the crumbs in its bore (kept with `net`: a worm
// net, or a burrow).
//
function tear(rng, net, way, wall) {
  const count = way.xs.length
  let pebbleIn = rng() * PEBBLE_GAP
  way.lx = new Float32Array(count)
  way.ly = new Float32Array(count)
  way.rx = new Float32Array(count)
  way.ry = new Float32Array(count)
  for (let n = 0; n < count; n++) {
    const from = Math.max(0, n - 1)
    const to = Math.min(count - 1, n + 1)
    const len = Math.hypot(way.xs[to] - way.xs[from], way.ys[to] - way.ys[from]) || 1
    const nx = -(way.ys[to] - way.ys[from]) / len
    const ny = (way.xs[to] - way.xs[from]) / len
    const left = wall + wallBite(rng)
    const right = wall + wallBite(rng)
    way.lx[n] = way.xs[n] + nx * left
    way.ly[n] = way.ys[n] + ny * left
    way.rx[n] = way.xs[n] - nx * right
    way.ry[n] = way.ys[n] - ny * right
    pebbleIn -= way.step
    rng() < CRUMB_CHANCE && net.crumbs.push({ x: way.xs[n] + nx * (rng() - HALF) * wall, y: way.ys[n] + ny * (rng() - HALF) * wall + wall * HALF, r: CRUMB_R + rng() * CRUMB_R_RANGE })
    if (pebbleIn > 0) continue
    pebbleIn = PEBBLE_GAP + rng() * PEBBLE_GAP_RANGE
    const side = rng() < HALF ? -1 : 1
    net.pebbles.push({ name: Atlas.GROUND_ROCKS[Math.floor(rng() * Atlas.GROUND_ROCKS.length)], x: way.xs[n] + nx * side * wall, y: way.ys[n] + ny * side * wall, h: PEBBLE_H + rng() * PEBBLE_H_RANGE, angle: (rng() - HALF) * 2 * PEBBLE_TURN, flip: rng() < HALF })
  }
}
//
// How far a point of a wall stands out past the bore's own half width:
// a little in or out, or — now and then — a bite gone out of the soil.
//
function wallBite(rng) {
  return rng() < BITE_CHANCE ? BITE + rng() * BITE_RANGE : (rng() - JAG_IN) * JAG
}
//
// A way's length along its samples, and the even step that stands for
// them all.
//
function measured(way) {
  let len = 0
  for (let n = 1; n < way.xs.length; n++) len += Math.hypot(way.xs[n] - way.xs[n - 1], way.ys[n] - way.ys[n - 1])
  way.len = len
  way.step = len / (way.xs.length - 1)
  return way
}
//
// A chamber's way out: a tunnel up to a mouth in the floor a little
// aside, and the stretch of floor a worm lies out on past it (to the
// side the mouth lies on).
//
function layExit(floor, rng, points, ways, i) {
  const side = rng() < HALF ? -1 : 1
  const mx = Math.max(floor.x1 + OUT_LEN, Math.min(floor.x2 - OUT_LEN, points[i].x + side * MOUTH_DX))
  const mouth = points.push({ x: mx, y: Habitat.topY(floor, mx), chamber: false, mouth: true }) - 1
  ways.push(layWay(rng, points, i, mouth, -side * BOW))
  const count = Math.ceil(OUT_LEN / SAMPLE) + 1
  const xs = new Float32Array(count)
  const ys = new Float32Array(count)
  for (let n = 0; n < count; n++) {
    xs[n] = mx + side * n * SAMPLE
    ys[n] = Habitat.topY(floor, xs[n]) - OUT_UP
  }
  const end = points.push({ x: xs[count - 1], y: ys[count - 1], chamber: false }) - 1
  ways.push(measured({ a: mouth, b: end, xs, ys, open: true }))
}
//
// From one point of a net, the way to take first toward every other
// (breadth first over its few points); -1 toward itself.
//
function hopsFrom(net, from) {
  const hops = new Int16Array(net.points.length).fill(-1)
  const seen = new Uint8Array(net.points.length)
  const queue = [from]
  seen[from] = 1
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head]
    net.ways.forEach((way, w) => {
      const next = way.a === at ? way.b : way.b === at ? way.a : -1
      if (next < 0 || seen[next]) return
      seen[next] = 1
      hops[next] = at === from ? w : hops[at]
      queue.push(next)
    })
  }
  return hops
}
function boxOf(ways) {
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  ways.forEach(way => {
    for (let n = 0; n < way.xs.length; n++) {
      box.x1 = Math.min(box.x1, way.xs[n] - PAINT_PAD)
      box.x2 = Math.max(box.x2, way.xs[n] + PAINT_PAD)
      box.y1 = Math.min(box.y1, way.ys[n] - PAINT_PAD)
      box.y2 = Math.max(box.y2, way.ys[n] + PAINT_PAD)
    }
  })
  return box
}
function overlaps(box, rect) {
  return box.x2 >= rect.x1 && box.x1 <= rect.x2 && box.y2 >= rect.y1 && box.y1 <= rect.y2
}
//
// A burrow on its floor: its mouth on the soil's top, off any stone lying
// there; from it the way down and along to its chamber (`den`: the way
// an animal goes, from the mouth DEN_LIP px over the top to the
// chamber's middle) and, round that way and on to the chamber's far
// end, its bore's cut walls.
//
function layHole(spec, kind, i, to) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const shape = { ...DEN[kind], ...spec.shape, legs: spec.legs ?? DEN[kind].legs, to }
  const stones = Platform.stoneSpansOn(floor.p)
  const rng = createSeededRandom(DEN_SEED + i + (kind === HOLE_KIND.NEWT ? DEN_SEED : 0))
  let x = spec.x
  for (let d = 0; d <= HOLE_SHIFT && onStone(stones, x, shape.half); d += HOLE_SHIFT_STEP) x = spec.x + (d % (HOLE_SHIFT_STEP * 2) ? -d : d)
  const y = Habitat.topY(floor, x)
  const need = undercut(floor, shape, x, y, spec.side)
  const deep = { ...shape, legs: shape.legs.map(([along, down], n) => [along, down + (n ? 0 : need)]) }
  const corners = cornersOf(deep, x, y, spec.side)
  const at = corners[corners.length - 1]
  const line = sealedLine(denLine(rng, deep, x, y, spec.side), spec.sealed ?? 0)
  const den = measured({ xs: line.xs.slice(0, line.mid + 1), ys: line.ys.slice(0, line.mid + 1) })
  const hole = { kind, floor: floor.i, x, y, half: shape.half, side: spec.side, tunnel: Boolean(spec.tunnel), nest: Boolean(spec.nest), inOnly: Boolean(spec.inOnly), pit: Boolean(spec.pit), gnawS: null, plug: null, lodge: { who: null }, mates: null, den, at, floorOff: null, bore: null, pebbles: [], crumbs: [], box: null }
  cutBore(rng, hole, line, { ...deep, cap: spec.sealed ? deep.wall : 0 })
  hole.box = boxOf([{ xs: hole.bore.lx, ys: hole.bore.ly }, { xs: hole.bore.rx, ys: hole.bore.ry }])
  return hole
}
//
// A way's line with its first `sealed` px (from the mouth) taken off: a
// sealed way begins that far down (see PIT_SEALED).
//
function sealedLine(line, sealed) {
  if (!sealed) return line
  let s = 0
  let n = 0
  while (n + 1 < line.mid && s < sealed) {
    n++
    s += Math.hypot(line.xs[n] - line.xs[n - 1], line.ys[n] - line.ys[n - 1])
  }
  return { xs: line.xs.slice(n), ys: line.ys.slice(n), mid: line.mid - n, toMid: line.toMid - s, total: line.total - s }
}
//
// A burrow of more mouths than one (a newts' — or, of `kind`, a pit):
// its mouths, each its way down to the one chamber (added to `holes`;
// mates: all their indices there; one lodge for all of them — a newt in
// it has the whole of it), and the burrow as painted — a sealed way
// (PIT_SEALED) painted with it, but no mouth.
//
function layBurrow(spec, i, holes) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const to = spec.room ? { x: spec.room.x, y: Habitat.topY(floor, spec.room.x) + spec.room.deep } : null
  const lodge = { who: null }
  const ways = spec.mouths.map((mouth, n) => layHole({ ...mouth, floor: spec.floor, pit: spec.pit, tunnel: spec.tunnel, shape: { ...spec.shape, ...mouth.shape } }, spec.kind ?? HOLE_KIND.NEWT, i * NEWT_BURROWS.length + n, to))
  const mouths = ways.filter((hole, n) => !spec.mouths[n].sealed)
  const mates = mouths.map((hole, n) => holes.length + n)
  mouths.forEach(hole => {
    hole.lodge = lodge
    hole.mates = mates
    holes.push(hole)
  })
  return { floor: floor.i, box: boxOf(ways.flatMap(hole => [{ xs: hole.bore.lx, ys: hole.bore.ly }, { xs: hole.bore.rx, ys: hole.bore.ry }])), holes: ways }
}
//
// How much deeper a burrow must go than its shape says for its roof to
// stay ROOF px under the soil's top all along past its mouth (the floor
// may fall away the way it runs): its line laid without wandering, and
// at every sample the bore's top against the soil's top there.
//
function undercut(floor, shape, x, y, side) {
  const line = denLine(createSeededRandom(0), { ...shape, wander: 0 }, x, y, side)
  let need = 0
  let s = 0
  for (let n = 1; n < line.xs.length; n++) {
    s += Math.hypot(line.xs[n] - line.xs[n - 1], line.ys[n] - line.ys[n - 1])
    if (s < DEN_FLARE + ROOF_FROM) continue
    const top = line.ys[n] - boreHalf(shape, s, line) * (1 + CHAMBER_RISE)
    need = Math.max(need, Habitat.topY(floor, line.xs[n]) + ROOF - top)
  }
  return need
}
//
// A burrow's middle line, every SAMPLE px (DEN_CAP_STEP px over the
// chamber's far half, so its end is round): from the mouth down its legs
// — round every corner on an arc that meets both stretches without a
// corner (see rounded) — to the chamber's middle (`mid`: its sample) and
// on the way it came in to the chamber's far end; wandering off that line
// a little, never at its two ends.
//
function denLine(rng, shape, x, y, side) {
  const corners = cornersOf(shape, x, y, side)
  const pieces = rounded(corners, shape.bend)
  const toMid = pieces.reduce((sum, piece) => sum + piece.len, 0)
  pieces.push({ len: shape.room[0], from: corners[corners.length - 1], way: pieces[pieces.length - 1].way })
  const total = toMid + shape.room[0]
  const xs = []
  const ys = []
  let mid = 0
  const wander = { at: rng() * TAU }
  for (let s = 0; s <= total + 1e-6;) {
    const point = pointAt(pieces, Math.min(s, total))
    const off = Math.sin(Math.min(1, s / toMid) * Math.PI) * (shape.wander ?? DEN_WANDER) * Math.sin(s / DEN_WANDER_LEN * TAU + wander.at)
    const t = denTangent(pieces, Math.min(s, total))
    xs.push(point.x - t.y * off)
    ys.push(point.y + t.x * off)
    s <= toMid && (mid = xs.length - 1)
    if (s >= total) break
    const step = s > toMid + shape.room[0] * HALF ? DEN_CAP_STEP : SAMPLE
    s = s < toMid && s + step > toMid ? toMid : s + step
  }
  return { xs: Float32Array.from(xs), ys: Float32Array.from(ys), mid, toMid, total }
}
//
// A burrow's corners: its mouth (DEN_LIP px over the soil's top), the end
// of each of its legs (from the soil's top there, to its side), and the
// chamber it runs on to (`to`), if it shares one — the last of them its
// chamber's middle.
//
function cornersOf(shape, x, y, side) {
  const corners = [{ x, y: y - DEN_LIP }]
  let cx = x
  let cy = y
  for (const [along, down] of shape.legs) {
    cx += side * along
    cy += down
    corners.push({ x: cx, y: cy })
  }
  shape.to && corners.push({ x: shape.to.x, y: shape.to.y })
  return corners
}
//
// A line through corners as pieces: straight stretches and, at every
// corner between, an arc of `bend` px radius meeting both without a
// corner — smaller where the stretches are too short for it (an arc
// takes no more than the stretch before it has left, nor more than half
// the one after it).
//
function rounded(corners, bend) {
  const pieces = []
  let from = corners[0]
  for (let n = 1; n < corners.length - 1; n++) {
    const p = corners[n]
    const next = corners[n + 1]
    const u = unit(p.x - from.x, p.y - from.y)
    const v = unit(next.x - p.x, next.y - p.y)
    const turn = Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y)
    const tan = Math.tan(Math.abs(turn) * HALF)
    const room = Math.min(Math.hypot(p.x - from.x, p.y - from.y), Math.hypot(next.x - p.x, next.y - p.y) * HALF)
    const r = tan > 0 ? Math.min(bend, room / tan) : bend
    const cut = r * tan
    const a = { x: p.x - u.x * cut, y: p.y - u.y * cut }
    const toCentre = Math.sign(turn)
    const c = { x: a.x - u.y * toCentre * r, y: a.y + u.x * toCentre * r }
    pieces.push({ len: Math.hypot(a.x - from.x, a.y - from.y), from, way: u })
    toCentre && pieces.push({ len: Math.abs(turn) * r, c, r, start: Math.atan2(a.y - c.y, a.x - c.x), turn: toCentre })
    from = { x: p.x + v.x * cut, y: p.y + v.y * cut }
  }
  const end = corners[corners.length - 1]
  pieces.push({ len: Math.hypot(end.x - from.x, end.y - from.y), from, way: unit(end.x - from.x, end.y - from.y) })
  return pieces
}
//
// The point `s` px along a burrow's middle line: on one of its pieces —
// a straight stretch (from, way) or the bend's arc (centre c, radius r,
// from the angle `start`, turning `turn`).
//
function pointAt(pieces, s) {
  let left = s
  let n = 0
  while (n < pieces.length - 1 && left > pieces[n].len) left -= pieces[n++].len
  const piece = pieces[n]
  const t = Math.min(left, piece.len)
  if (piece.c) {
    const angle = piece.start + piece.turn * t / piece.r
    return { x: piece.c.x + Math.cos(angle) * piece.r, y: piece.c.y + Math.sin(angle) * piece.r }
  }
  return { x: piece.from.x + piece.way.x * t, y: piece.from.y + piece.way.y * t }
}
function denTangent(pieces, s) {
  const a = pointAt(pieces, Math.max(0, s - 1))
  const b = pointAt(pieces, s + 1)
  return unit(b.x - a.x, b.y - a.y)
}
function unit(x, y) {
  const len = Math.hypot(x, y) || 1
  return { x: x / len, y: y / len }
}
//
// A burrow's bore round its middle line: its half width at every sample
// (the mouth's flare, the bore, the chamber's egg blended in, the round
// end), its middle lifted toward its roof over the chamber, both walls
// cut; how far under the way its floor lies (floorOff: for an animal on
// it); stones in the walls, crumbs on the floor.
//
function cutBore(rng, hole, line, shape) {
  const count = line.xs.length
  const bore = { lx: new Float32Array(count), ly: new Float32Array(count), rx: new Float32Array(count), ry: new Float32Array(count) }
  const left = cutEdge(rng, count)
  const right = cutEdge(rng, count)
  hole.floorOff = new Float32Array(line.mid + 1)
  let s = 0
  let pebbleIn = rng() * DEN_PEBBLE_GAP
  for (let n = 0; n < count; n++) {
    s += n ? Math.hypot(line.xs[n] - line.xs[n - 1], line.ys[n] - line.ys[n - 1]) : 0
    const from = Math.max(0, n - 1)
    const to = Math.min(count - 1, n + 1)
    const t = unit(line.xs[to] - line.xs[from], line.ys[to] - line.ys[from])
    const nx = t.y
    const ny = -t.x
    const roof = ny < 0 ? 1 : -1
    const wide = boreHalf(shape, s, line)
    const lift = CHAMBER_RISE * Math.max(0, wide - shape.wall) * roof
    const end = 1 - Math.max(0, (s - line.total + DEN_FLARE) / DEN_FLARE)
    const cx = line.xs[n] + nx * lift
    const cy = line.ys[n] + ny * lift
    const shut = shape.cap ? Math.min(1, s / shape.cap) : 1
    const l = Math.max(0, wide + left[n] * end * shut)
    const r = Math.max(0, wide + right[n] * end * shut)
    bore.lx[n] = cx + nx * l
    bore.ly[n] = cy + ny * l
    bore.rx[n] = cx - nx * r
    bore.ry[n] = cy - ny * r
    n <= line.mid && (hole.floorOff[n] = wide - Math.abs(lift))
    rng() < CRUMB_CHANCE && hole.crumbs.push({ x: cx - nx * roof * (wide - CRUMB_R * 2), y: cy - ny * roof * (wide - CRUMB_R * 2), r: CRUMB_R + rng() * CRUMB_R_RANGE })
    pebbleIn -= SAMPLE
    if (pebbleIn > 0 || s < DEN_FLARE) continue
    pebbleIn = DEN_PEBBLE_GAP + rng() * PEBBLE_GAP_RANGE
    const sideOf = rng() < HALF ? -1 : 1
    hole.pebbles.push({ name: Atlas.GROUND_ROCKS[Math.floor(rng() * Atlas.GROUND_ROCKS.length)], x: cx + nx * sideOf * wide, y: cy + ny * sideOf * wide, h: PEBBLE_H + rng() * PEBBLE_H_RANGE, angle: (rng() - HALF) * 2 * PEBBLE_TURN, flip: rng() < HALF })
  }
  hole.bore = bore
}
//
// A bore's half width `s` px along its middle line: the mouth's half
// width at the top drawn in to the bore's own over DEN_FLARE px; the
// chamber's egg round its middle (`room`), blended smoothly into the
// bore (a soft max: DEN_BLEND); past the chamber's middle the bore itself
// closes in, so the chamber's far end is round — and a sealed way's top
// end too, over its first `cap` px (no mouth's flare there).
//
function boreHalf(shape, s, line) {
  const flare = shape.cap ? 0 : Math.max(0, 1 - s / DEN_FLARE)
  const past = Math.max(0, s - line.toMid) / shape.room[0]
  const bore = (shape.wall + (shape.half - shape.wall) * flare * flare) * Math.sqrt(Math.max(0, 1 - past * past))
  const e = (s - line.toMid) / shape.room[0]
  const egg = shape.room[1] * Math.sqrt(Math.max(0, 1 - e * e))
  const shut = shape.cap ? Math.max(0, shape.cap - s) / shape.cap : 0
  return Math.pow(Math.pow(bore, DEN_BLEND) + Math.pow(egg, DEN_BLEND), 1 / DEN_BLEND) * Math.sqrt(1 - shut * shut)
}
//
// One wall's cut along a bore (px out past its half width at every
// sample): two slow swells, a fine jag, and here and there a flat-sided
// chip out of the soil or a lip into the bore.
//
function cutEdge(rng, count) {
  const out = new Float32Array(count)
  const swells = DEN_SWELL.map(([px, wave]) => ({ px, wave, at: rng() * TAU }))
  for (let n = 0; n < count; n++) {
    const s = n * SAMPLE
    out[n] += swells.reduce((sum, w) => sum + w.px * Math.sin(s / w.wave * TAU + w.at), 0) + (rng() - HALF) * DEN_JAG
    if (rng() >= DEN_CHIP_CHANCE) continue
    const deep = DEN_CHIP.deep[0] + rng() * (DEN_CHIP.deep[1] - DEN_CHIP.deep[0])
    const long = Math.max(2, Math.round((DEN_CHIP.long[0] + rng() * (DEN_CHIP.long[1] - DEN_CHIP.long[0])) / SAMPLE))
    for (let m = 0; m < long && n + m < count; m++) {
      const u = (m + HALF) / long
      out[n + m] += deep * Math.min(1, Math.min(u, 1 - u) / DEN_CHIP_RAMP)
    }
  }
  return out
}
//
// A chamber's lumps: its radius at each of BLOB points round it — a few
// slow waves and a fine jag, never a spike.
//
function lumps(rng) {
  const waves = BLOB_WAVES.map(([turns, share]) => ({ turns, share, at: rng() * TAU }))
  return Float32Array.from({ length: BLOB }, (_, n) => {
    const turn = n / BLOB * TAU
    return 1 + waves.reduce((sum, w) => sum + w.share * Math.sin(turn * w.turns + w.at), 0) + (rng() - HALF) * BLOB_JAG
  })
}
function onStone(stones, x, half) {
  return stones.some(span => x + half + HOLE_STONE_CLEAR > span.x1 && x - half - HOLE_STONE_CLEAR < span.x2)
}
//
// A worm net in the soil's cut: each tunnel's lit lower lip and its dark
// bore over it between its torn walls, the lumpy chambers, the crumbs in the bores, the stones in the
// walls, the mouths.
//
function paintNet(ctx, net) {
  const tunnels = net.ways.filter(way => !way.open)
  const chambers = net.points.filter(point => point.chamber)
  ctx.globalAlpha = RIM_ALPHA
  ctx.fillStyle = COLORS.tunnelRim
  tunnels.forEach(way => fillWay(ctx, way, RIM_DY))
  chambers.forEach(point => fillBlob(ctx, point, point.blob, CHAMBER_RX, CHAMBER_RY, RIM_DY))
  ctx.globalAlpha = 1
  ctx.fillStyle = COLORS.bore
  tunnels.forEach(way => fillWay(ctx, way, 0))
  chambers.forEach(point => fillBlob(ctx, point, point.blob, CHAMBER_RX, CHAMBER_RY, 0))
  net.points.filter(point => point.mouth).forEach(point => {
    ctx.beginPath()
    ctx.ellipse(point.x, point.y - MOUTH_LIFT, MOUTH_RX, MOUTH_RY, 0, 0, Math.PI)
    ctx.fill()
  })
  paintGrit(ctx, net)
}
//
// A tunnel's bore between its two torn walls, `dy` px lower.
//
function fillWay(ctx, way, dy) {
  outlineWay(ctx, way, dy)
  ctx.fill()
}
function outlineWay(ctx, way, dy) {
  ctx.beginPath()
  for (let n = 0; n < way.lx.length; n++) n ? ctx.lineTo(way.lx[n], way.ly[n] + dy) : ctx.moveTo(way.lx[n], way.ly[n] + dy)
  for (let n = way.rx.length - 1; n >= 0; n--) ctx.lineTo(way.rx[n], way.ry[n] + dy)
  ctx.closePath()
}
//
// A chamber: a lumpy hollow rx by ry px round a point, `dy` px lower.
//
function fillBlob(ctx, at, blob, rx, ry, dy) {
  ctx.beginPath()
  for (let n = 0; n < BLOB; n++) {
    const turn = n / BLOB * TAU
    const x = at.x + Math.cos(turn) * rx * blob[n]
    const y = at.y + dy + Math.sin(turn) * ry * blob[n]
    n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
}
//
// A burrow in the soil's cut: the bores of all its ways, lit lips first
// and the bores over them (each darker toward the chamber) — every way's
// lip under every bore, so where they run into one chamber no lip shows
// inside it —; their back walls; crumbs and stones.
//
function paintDig(ctx, dig) {
  ctx.globalAlpha = RIM_ALPHA
  ctx.fillStyle = COLORS.tunnelRim
  dig.holes.forEach(hole => fillWay(ctx, hole.bore, RIM_DY))
  ctx.globalAlpha = 1
  dig.holes.forEach(hole => paintBore(ctx, hole))
  dig.holes.forEach(hole => {
    ctx.save()
    outlineWay(ctx, hole.bore, 0)
    ctx.clip()
    paintBackWall(ctx, hole)
    ctx.restore()
  })
  dig.holes.forEach(hole => paintGrit(ctx, hole))
}
function paintBore(ctx, hole) {
  const shade = ctx.createLinearGradient(hole.x, hole.y, hole.at.x, hole.at.y)
  shade.addColorStop(0, COLORS.bore)
  shade.addColorStop(1, COLORS.boreDeep)
  ctx.fillStyle = shade
  fillWay(ctx, hole.bore, 0)
}
//
// A burrow's back wall, inside its bore: fine cracks with a faint lit
// edge, small dark stones (the same for every picture: by the burrow's
// own seed).
//
function paintBackWall(ctx, hole) {
  const rng = createSeededRandom(IN_SEED + Math.round(hole.x))
  const den = hole.den
  const at = { x: 0, y: 0 }
  for (let s = rng() * IN_CRACK_EVERY; s < den.len; s += IN_CRACK_EVERY * (HALF + rng())) {
    pointOn(den, s, at)
    const across = (rng() - HALF) * 2 * IN_ACROSS * floorAt(hole, s)
    paintInCrack(ctx, rng, at.x, at.y + across)
  }
  ctx.globalAlpha = 1
  for (let s = rng() * IN_STONE_EVERY; s < den.len; s += IN_STONE_EVERY * (HALF + rng())) {
    pointOn(den, s, at)
    const across = (rng() - HALF) * 2 * IN_ACROSS * floorAt(hole, s)
    Atlas.drawPiece(ctx, Atlas.GROUND_ROCKS[Math.floor(rng() * Atlas.GROUND_ROCKS.length)], at.x, at.y + across, IN_STONE_H + rng() * IN_STONE_H_RANGE, { angle: (rng() - HALF) * 2 * PEBBLE_TURN, flip: rng() < HALF, shade: COLORS.boreDeep, shadeAmount: IN_STONE_SHADE })
  }
}
//
// One fine crack in a burrow's back wall: a few short kinks from (x, y),
// dark, a faint lit edge just over it.
//
function paintInCrack(ctx, rng, x, y) {
  const kinks = IN_CRACK_KINKS + Math.floor(rng() * IN_CRACK_KINKS_RANGE)
  const xs = [x]
  const ys = [y]
  let way = rng() * TAU
  for (let i = 0; i < kinks; i++) {
    way += (rng() - HALF) * 2 * IN_KINK_TURN
    const long = IN_KINK + rng() * IN_KINK_RANGE
    xs.push(xs[i] + Math.cos(way) * long)
    ys.push(ys[i] + Math.sin(way) * long)
  }
  ctx.lineJoin = 'miter'
  ctx.globalAlpha = IN_LIT_ALPHA
  ctx.strokeStyle = COLORS.tunnelRim
  ctx.lineWidth = IN_CRACK_W
  strokeKinks(ctx, xs, ys, -IN_LIT)
  ctx.globalAlpha = 1
  ctx.strokeStyle = COLORS.boreCrack
  ctx.lineWidth = IN_CRACK_W + rng() * IN_CRACK_W_RANGE
  strokeKinks(ctx, xs, ys, 0)
}
function strokeKinks(ctx, xs, ys, dy) {
  ctx.beginPath()
  for (let i = 0; i < xs.length; i++) i ? ctx.lineTo(xs[i], ys[i] + dy) : ctx.moveTo(xs[i], ys[i] + dy)
  ctx.stroke()
}
//
// What lies in a bore and sticks out of its walls: crumbs of soil, small
// stones.
//
function paintGrit(ctx, dug) {
  ctx.globalAlpha = RIM_ALPHA
  ctx.fillStyle = COLORS.tunnelRim
  dug.crumbs.forEach(crumb => {
    ctx.beginPath()
    ctx.arc(crumb.x, crumb.y, crumb.r, 0, TAU)
    ctx.fill()
  })
  ctx.globalAlpha = 1
  dug.pebbles.forEach(pebble => Atlas.drawPiece(ctx, pebble.name, pebble.x, pebble.y + pebble.h * HALF, pebble.h, { angle: pebble.angle, flip: pebble.flip, shade: COLORS.boreDeep, shadeAmount: PEBBLE_SHADE }))
}
