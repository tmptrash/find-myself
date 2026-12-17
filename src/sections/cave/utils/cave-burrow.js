import { parseHex } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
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
//   none leads into the depths from out of the world: the woodlice there
//   are only those the hero brings down from the corridor), the burrow
//   under the depths' stalk-eye
//   (PITS: painted, HOLE_ART — its mouth left of the eye, out of its
//   reach, its way down a shaft, on under the floor to the eye and down
//   into a deep pocket under it, its chamber — the woodlice gnawing the
//   eye's own root lie in a row down that root there, every one of them
//   at it; `pit`: the eye's roots show across its hollow darkened, not
//   cut away behind it — shadePitBores), and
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
  { floor: 'passage', x: 4128, side: 1, legs: [[18, 26], [26, 62], [42, 66], [56, 34], [70, 8], [70, -14], [60, -20]], shape: { bend: 44 }, tunnel: true }
]
//
// The pit under the depths' stalk-eye is painted (HOLE_ART: hole0.png,
// Atlas.holePicture, `w` × `h` px): drawn `scale` world px a picture px,
// its point `mouth` (the middle of its mouth at the soil's top) on the
// pit's mouth (Layout.PIT.x1, the floor's top there). Its one way (PITS)
// is laid along the painted one — its legs the painted way's middle
// (ART_WAY, picture px) from its mouth down its shaft, on under the floor,
// down into its pocket to its chamber (Layout.PIT x and deep: the
// pocket's middle, low in it) —, its bore as wide as the painted one,
// none of its own wandering: what the woodlice crawl along and lie in.
// The painted way's right branch, a dead end, is the picture's alone.
// Only its hollow (its opaque pixels — `alpha` at least — darker than
// `hollow`) is a bore to the roots behind it (shadePitBores,
// showInBores): its rim of earth is soil.
//
const HOLE_ART = { w: 1672, h: 941, mouth: [400, 95], scale: 0.42, hollow: 78, alpha: 200 }
const ART_WAY = [[402, 215], [470, 300], [580, 335], [700, 336], [820, 324], [900, 350], [960, 410], [985, 480], [968, 570]]
const PITS = [
  {
    floor: Layout.PIT.on,
    kind: HOLE_KIND.LOUSE,
    art: true,
    room: { x: Layout.PIT.x, deep: Layout.PIT.deep },
    shape: { half: 15, wall: 23, room: [40, 42], bend: 16, wander: 0 },
    mouths: [{ x: Layout.PIT.x1, side: 1, legs: artLegs(ART_WAY) }]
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
const IN_CRACK_EVERY = 60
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
//
// How a burrow looks in the soil's cut (paintDig): round its whole bore a
// crumbly rim of earth (RIM): `w` px out past its wall, `lit` px more
// where the wall is its roof (as far as the wall's outward way points
// up), swelling by up to `lump` of that over `lumpLen` px and jagged by up
// to `jag` px from sample to sample, in RIM_TONES steps from rimShade (a
// floor's) to rimLight (a roof's: lit from above) — running out into the
// soil, no line round it —, speckled with crumbs (SPECK: one in `chance`
// samples, `r`..+`range` px round, out over its width, a dark one
// (rimEdge) or a light one (rimLight), `alpha` strong). Inside it a dark
// crevice along its walls (INNER.crevice px, INNER.creviceAlpha of
// boreShadow: where the rim drops into the hollow), a shadow under its
// roof (INNER.shadow px deep, two steps of INNER.shadowAlpha: soft) and a
// lit band along its floor (INNER.floor px, INNER.floorAlpha of
// boreFloor). Fine rootlets
// hang from its roof (HANG: where the wall's outward way points up more
// than `roofFrom`, one every `every` px, `long` px long, `w` px thick, in
// `kinks` kinks turning up to `turn` rad, drawn `droop` of the way down,
// one in `fork` forking half way along). Field stones lie on its floor where the
// way is no steeper than STONE_STEEP, and on its chamber's bottom
// (STONE_ROOM: `count` of them, `gap` px apart at least, bigger), each
// sunk STONE_SINK px into it
// with a shadow under it (STONE_SHADOW: `alpha` of boreShadow, `rx`, `ry`
// of its height round).
//
const RIM = { w: 2.6, lit: 3.6, lump: 0.35, lumpLen: 16, jag: 0.35, seed: 7810 }
const SPECK = { chance: 0.35, r: 0.5, range: 0.7, alpha: 0.55, seed: 7815 }
const RIM_TONES = 4
const RIM_FILLS = rimFills()
const WALL_LEAST = 0.5
const INNER = { crevice: 2, creviceAlpha: 0.85, shadow: 7, shadowAlpha: 0.3, floor: 4, floorAlpha: 0.3 }
const HANG = { every: [10, 26], long: [6, 16], w: 0.9, kinks: 4, turn: 0.45, droop: 0.5, fork: 0.35, roofFrom: 0.3, seed: 7820 }
const STONE_STEEP = 0.6
const STONE_ROOM = { count: 4, gap: 10, h: [7, 6] }
const STONE_SINK = 1
const STONE_SHADOW = { alpha: 0.45, rx: 0.7, ry: 0.22 }
const AT = { x: 0, y: 0, nx: 0, ny: 0 }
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
const STONE_H = 6
const STONE_H_RANGE = 4
const STONE_SHADE = 0.08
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
const RGBA = 4
const BYTE_MAX = 255
const LUM_R = 0.3
const LUM_G = 0.59
const LUM_B = 0.11
let burrows = null
let hollow = null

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
  all.digs.forEach(dig => overlaps(dig.box, rect) && paintUnderTop(ctx, dig, dig.art ? paintArt : paintDig))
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
  const mask = boreMask(ctx, get().holes.filter(hole => !hole.pit && overlaps(hole.box, rect)))
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = 1 - keep
  ctx.drawImage(mask, 0, 0)
  ctx.restore()
  freeCanvas(mask)
}

/**
 * Lays a picture back over a context within the burrows' bores reaching
 * into a world rect: what the stones in front of the soil hid there
 * (Scene.hideBehindFronts) shows again — those stones are dug through
 * there, nothing of them lies in front of a bore's hollow.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {HTMLCanvasElement} from - The picture as it was (as big as the context's canvas)
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect it covers
 */
export function showInBores(ctx, from, rect) {
  const mask = boreMask(ctx, get().holes.filter(hole => overlaps(hole.box, rect)))
  const mctx = mask.getContext('2d')
  mctx.setTransform(1, 0, 0, 1, 0, 0)
  mctx.globalCompositeOperation = 'source-in'
  mctx.drawImage(from, 0, 0)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(mask, 0, 0)
  ctx.restore()
  freeCanvas(mask)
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
  const mask = boreMask(ctx, get().holes.filter(hole => hole.pit && overlaps(hole.box, rect)))
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = shade
  ctx.drawImage(mask, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = fade
  ctx.drawImage(mask, 0, 0)
  ctx.restore()
  freeCanvas(mask)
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
  const line = denLine(rng, deep, x, y, spec.side)
  const den = measured({ xs: line.xs.slice(0, line.mid + 1), ys: line.ys.slice(0, line.mid + 1) })
  const hole = { kind, floor: floor.i, x, y, half: shape.half, side: spec.side, tunnel: Boolean(spec.tunnel), pit: Boolean(spec.pit), gnawS: null, plug: null, lodge: { who: null }, mates: null, den, at, floorOff: null, bore: null, stones: [], crumbs: [], box: null, art: null }
  cutBore(rng, hole, line, deep)
  hole.box = boxOf([{ xs: hole.bore.lx, ys: hole.bore.ly }, { xs: hole.bore.rx, ys: hole.bore.ry }])
  return hole
}
//
// A burrow of more mouths than one (a newts' — or, of `kind`, a pit):
// its mouths, each its way down to the one chamber (added to `holes`;
// mates: all their indices there; one lodge for all of them — a newt in
// it has the whole of it), and the burrow as painted — one painted from
// a picture (`art`: HOLE_ART) covers the picture's rect, and so do its
// ways (their masks: boreMask).
//
function layBurrow(spec, i, holes) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const to = spec.room ? { x: spec.room.x, y: Habitat.topY(floor, spec.room.x) + spec.room.deep } : null
  const lodge = { who: null }
  const ways = spec.mouths.map((mouth, n) => layHole({ ...mouth, floor: spec.floor, pit: spec.pit, tunnel: spec.tunnel, shape: { ...spec.shape, ...mouth.shape } }, spec.kind ?? HOLE_KIND.NEWT, i * NEWT_BURROWS.length + n, to))
  const mates = ways.map((hole, n) => holes.length + n)
  const art = spec.art ? artRect(ways[0]) : null
  ways.forEach(hole => {
    hole.lodge = lodge
    hole.mates = mates
    art && (hole.art = art, hole.box = art)
    holes.push(hole)
  })
  return { floor: floor.i, box: art ?? boxOf(ways.flatMap(hole => [{ xs: hole.bore.lx, ys: hole.bore.ly }, { xs: hole.bore.rx, ys: hole.bore.ry }])), holes: ways, art }
}
//
// The world rect the painted pit covers (see HOLE_ART): its mouth on its
// way's mouth.
//
function artRect(hole) {
  const x1 = hole.x - HOLE_ART.mouth[0] * HOLE_ART.scale
  const y1 = hole.y - HOLE_ART.mouth[1] * HOLE_ART.scale
  return { x1, y1, x2: x1 + HOLE_ART.w * HOLE_ART.scale, y2: y1 + HOLE_ART.h * HOLE_ART.scale }
}
//
// The painted way's legs (see HOLE_ART): from its mouth on through its
// middle's points (picture px), each [px along, px down] in the world.
//
function artLegs(pts) {
  let [x, y] = HOLE_ART.mouth
  return pts.map(([px, py]) => {
    const leg = [(px - x) * HOLE_ART.scale, (py - y) * HOLE_ART.scale]
    x = px
    y = py
    return leg
  })
}
//
// The painted pit (see HOLE_ART), over its rect.
//
function paintArt(ctx, dig) {
  const r = dig.art
  ctx.drawImage(Atlas.holePicture(), r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1)
}
//
// The painted pit's hollow as a mask (see HOLE_ART) in the bores' deep
// colour, once a page: a canvas of the picture's size.
//
function hollowMask() {
  if (hollow) return hollow
  const src = Atlas.holePicture()
  hollow = document.createElement('canvas')
  hollow.width = src.width
  hollow.height = src.height
  const ctx = hollow.getContext('2d')
  ctx.drawImage(src, 0, 0)
  const image = ctx.getImageData(0, 0, src.width, src.height)
  const px = image.data
  const [r, g, b] = parseHex(COLORS.boreDeep)
  for (let i = 0; i < px.length; i += RGBA) {
    const inside = px[i + 3] >= HOLE_ART.alpha && LUM_R * px[i] + LUM_G * px[i + 1] + LUM_B * px[i + 2] < HOLE_ART.hollow
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = inside ? BYTE_MAX : 0
  }
  ctx.putImageData(image, 0, 0)
  return hollow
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
  const roomFloor = []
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
    const l = Math.max(0, wide + left[n] * end)
    const r = Math.max(0, wide + right[n] * end)
    bore.lx[n] = cx + nx * l
    bore.ly[n] = cy + ny * l
    bore.rx[n] = cx - nx * r
    bore.ry[n] = cy - ny * r
    n <= line.mid && (hole.floorOff[n] = wide - Math.abs(lift))
    rng() < CRUMB_CHANCE && hole.crumbs.push({ x: cx - nx * roof * (wide - CRUMB_R * 2), y: cy - ny * roof * (wide - CRUMB_R * 2), r: CRUMB_R + rng() * CRUMB_R_RANGE })
    const room = s > line.toMid - shape.room[0] * HALF
    room && roomFloor.push({ x: bore.lx[n], y: bore.ly[n] }, { x: bore.rx[n], y: bore.ry[n] })
    pebbleIn -= SAMPLE
    if (room || pebbleIn > 0 || s < DEN_FLARE || Math.abs(t.y) > STONE_STEEP) continue
    pebbleIn = DEN_PEBBLE_GAP + rng() * PEBBLE_GAP_RANGE
    const floorL = roof < 0
    hole.stones.push(floorStone(rng, floorL ? bore.lx[n] : bore.rx[n], floorL ? bore.ly[n] : bore.ry[n], STONE_H + rng() * STONE_H_RANGE))
  }
  roomStones(rng, hole, roomFloor)
  hole.bore = bore
}
//
// A field stone lying on a bore's floor at (x, y), `h` px tall.
//
function floorStone(rng, x, y, h) {
  return { name: Atlas.FIELD_STONES[Math.floor(rng() * Atlas.FIELD_STONES.length)], x, y: y + STONE_SINK, h, angle: (rng() - HALF) * PEBBLE_TURN, flip: rng() < HALF }
}
//
// The stones lying in a chamber (see STONE_ROOM): on the lowest points of
// its walls, no two within STONE_ROOM.gap px across — on its bottom,
// whichever way its burrow comes into it.
//
function roomStones(rng, hole, floor) {
  floor.sort(byDepth)
  const laid = []
  for (let i = 0; i < floor.length && laid.length < STONE_ROOM.count; i++) {
    const p = floor[i]
    if (laid.some(q => Math.abs(q.x - p.x) < STONE_ROOM.gap)) continue
    laid.push(p)
    hole.stones.push(floorStone(rng, p.x, p.y, STONE_ROOM.h[0] + rng() * STONE_ROOM.h[1]))
  }
}
function byDepth(a, b) {
  return b.y - a.y
}
//
// A bore's half width `s` px along its middle line: the mouth's half
// width at the top drawn in to the bore's own over DEN_FLARE px; the
// chamber's egg round its middle (`room`), blended smoothly into the
// bore (a soft max: DEN_BLEND); past the chamber's middle the bore itself
// closes in, so the chamber's far end is round.
//
function boreHalf(shape, s, line) {
  const flare = Math.max(0, 1 - s / DEN_FLARE)
  const past = Math.max(0, s - line.toMid) / shape.room[0]
  const bore = (shape.wall + (shape.half - shape.wall) * flare * flare) * Math.sqrt(Math.max(0, 1 - past * past))
  const e = (s - line.toMid) / shape.room[0]
  const egg = shape.room[1] * Math.sqrt(Math.max(0, 1 - e * e))
  return Math.pow(Math.pow(bore, DEN_BLEND) + Math.pow(egg, DEN_BLEND), 1 / DEN_BLEND)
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
//
// The bores of some burrows as one mask on a canvas as big as a context's
// (its transform taken over), in the bores' deep colour: every way laid
// down piece by piece, each piece between two of its samples filled on its
// own, whole — the union of them all. Filled as one outline a way's torn
// walls crossing at a tight bend left holes in it, and two ways (or a
// way's pieces) laid over each other with a share of alpha each put on
// twice as much there: the roots behind showed bands across.
//
function boreMask(ctx, holes) {
  const mask = document.createElement('canvas')
  mask.width = ctx.canvas.width
  mask.height = ctx.canvas.height
  const mctx = mask.getContext('2d')
  mctx.setTransform(ctx.getTransform())
  mctx.fillStyle = COLORS.boreDeep
  holes.forEach(hole => (hole.art ? fillArt(mctx, hole.art) : fillPieces(mctx, hole.bore)))
  return mask
}
function fillArt(ctx, art) {
  ctx.drawImage(hollowMask(), art.x1, art.y1, art.x2 - art.x1, art.y2 - art.y1)
}
function fillPieces(ctx, way) {
  for (let n = 0; n + 1 < way.lx.length; n++) {
    ctx.beginPath()
    ctx.moveTo(way.lx[n], way.ly[n])
    ctx.lineTo(way.lx[n + 1], way.ly[n + 1])
    ctx.lineTo(way.rx[n + 1], way.ry[n + 1])
    ctx.lineTo(way.rx[n], way.ry[n])
    ctx.closePath()
    ctx.fill()
  }
}
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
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
// A burrow in the soil's cut (see RIM): the rims of all its ways and
// their crumbs, the bores over them (each
// darker toward the chamber): every way's rim under every bore, so where
// they run into one chamber no rim shows inside it; inside each, the
// shadow under its roof and the lit band on its floor, its back wall, the
// rootlets hanging from its roof; crumbs and the stones on its floor.
//
function paintDig(ctx, dig) {
  dig.holes.forEach(hole => paintRim(ctx, hole))
  dig.holes.forEach(hole => paintSpecks(ctx, hole))
  dig.holes.forEach(hole => paintBore(ctx, hole))
  dig.holes.forEach(hole => {
    ctx.save()
    outlineWay(ctx, hole.bore, 0)
    ctx.clip()
    paintInner(ctx, hole)
    paintBackWall(ctx, hole)
    paintHanging(ctx, hole)
    ctx.restore()
  })
  dig.holes.forEach(hole => paintCrumbs(ctx, hole))
  dig.holes.forEach(hole => paintStones(ctx, hole))
}
//
// A point of a bore's wall (`side` 0 its left, 1 its right; the n-th
// sample) and its outward way (away from the other wall) — into AT; false
// where the walls meet (its ends).
//
function wallAt(bore, side, n) {
  AT.x = side ? bore.rx[n] : bore.lx[n]
  AT.y = side ? bore.ry[n] : bore.ly[n]
  const dx = AT.x - (side ? bore.lx[n] : bore.rx[n])
  const dy = AT.y - (side ? bore.ly[n] : bore.ry[n])
  const len = Math.hypot(dx, dy)
  if (len < WALL_LEAST) return false
  AT.nx = dx / len
  AT.ny = dy / len
  return true
}
//
// A bore's rim (see RIM) tone by tone (a roof's lit, a floor's shaded),
// each a union of rounds along its walls, as wide as the rim is there.
//
function paintRim(ctx, hole) {
  const bore = hole.bore
  const seed = RIM.seed + Math.round(hole.x)
  for (let tone = 0; tone < RIM_TONES; tone++) {
    ctx.fillStyle = RIM_FILLS[tone]
    ctx.beginPath()
    for (let side = 0; side < 2; side++) {
      for (let n = 0; n < bore.lx.length; n++) {
        if (!wallAt(bore, side, n)) continue
        const up = Math.max(0, -AT.ny)
        if (Math.min(RIM_TONES - 1, Math.floor(up * RIM_TONES)) !== tone) continue
        const r = rimWidth(n, side, up, seed)
        ctx.moveTo(AT.x + r, AT.y)
        ctx.arc(AT.x, AT.y, r, 0, TAU)
      }
    }
    ctx.fill()
  }
}
//
// The crumbs speckling a bore's rim (see SPECK): the same for every
// picture (by the burrow's own seed).
//
function paintSpecks(ctx, hole) {
  const bore = hole.bore
  const seed = RIM.seed + Math.round(hole.x)
  const rng = createSeededRandom(SPECK.seed + Math.round(hole.x))
  ctx.globalAlpha = SPECK.alpha
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < bore.lx.length; n++) {
      if (!wallAt(bore, side, n) || rng() >= SPECK.chance) continue
      const out = rimWidth(n, side, Math.max(0, -AT.ny), seed) * rng()
      ctx.fillStyle = rng() < HALF ? COLORS.rimEdge : COLORS.rimLight
      ctx.beginPath()
      ctx.arc(AT.x + AT.nx * out, AT.y + AT.ny * out, SPECK.r + rng() * SPECK.range, 0, TAU)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}
function rimWidth(n, side, up, seed) {
  const swell = noise1(n * SAMPLE / RIM.lumpLen, seed + side) * 2 - 1
  const jag = noise1(n, seed + side + 2) * 2 - 1
  return Math.max(0, (RIM.w + RIM.lit * up) * (1 + RIM.lump * swell) + RIM.jag * jag)
}
//
// The rim's tones, from a floor's to a roof's (see RIM_TONES).
//
function rimFills() {
  const [r1, g1, b1] = parseHex(COLORS.rimShade)
  const [r2, g2, b2] = parseHex(COLORS.rimLight)
  const out = []
  for (let i = 0; i < RIM_TONES; i++) {
    const u = i / (RIM_TONES - 1)
    out.push(`rgb(${Math.round(r1 + (r2 - r1) * u)}, ${Math.round(g1 + (g2 - g1) * u)}, ${Math.round(b1 + (b2 - b1) * u)})`)
  }
  return out
}
//
// Inside a bore (see INNER): the shadow under its roof — two steps, so it
// fades in — and the lit band along its floor, each a union of rounds on
// its walls (one alpha all over it, no overlap darker).
//
function paintInner(ctx, hole) {
  ctx.fillStyle = COLORS.boreShadow
  ctx.globalAlpha = INNER.creviceAlpha
  wallBand(ctx, hole.bore, INNER.crevice)
  ctx.globalAlpha = INNER.shadowAlpha
  wallRounds(ctx, hole.bore, -1, INNER.shadow)
  wallRounds(ctx, hole.bore, -1, INNER.shadow * HALF)
  ctx.fillStyle = COLORS.boreFloor
  ctx.globalAlpha = INNER.floorAlpha
  wallRounds(ctx, hole.bore, 1, INNER.floor)
  ctx.globalAlpha = 1
}
//
// A band `r` px round a bore's walls (a union of rounds on them, its
// outer half under the rim).
//
function wallBand(ctx, bore, r) {
  ctx.beginPath()
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < bore.lx.length; n++) {
      if (!wallAt(bore, side, n)) continue
      ctx.moveTo(AT.x + r, AT.y)
      ctx.arc(AT.x, AT.y, r, 0, TAU)
    }
  }
  ctx.fill()
}
//
// A union of rounds on a bore's walls, each as big as `r` times how far
// its outward way points along `way` (-1 up: its roof; 1 down: its floor).
//
function wallRounds(ctx, bore, way, r) {
  ctx.beginPath()
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < bore.lx.length; n++) {
      if (!wallAt(bore, side, n) || AT.ny * way <= 0) continue
      const rr = r * AT.ny * way
      ctx.moveTo(AT.x + rr, AT.y)
      ctx.arc(AT.x, AT.y, rr, 0, TAU)
    }
  }
  ctx.fill()
}
//
// The rootlets hanging from a bore's roof (see HANG): the same for every
// picture (by the burrow's own seed).
//
function paintHanging(ctx, hole) {
  const bore = hole.bore
  const rng = createSeededRandom(HANG.seed + Math.round(hole.x))
  ctx.strokeStyle = COLORS.rootlet
  ctx.lineWidth = HANG.w
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let side = 0; side < 2; side++) {
    let next = (HANG.every[0] + rng() * (HANG.every[1] - HANG.every[0])) / SAMPLE
    for (let n = 0; n < bore.lx.length; n++) {
      if (--next > 0 || !wallAt(bore, side, n) || -AT.ny < HANG.roofFrom) continue
      next = (HANG.every[0] + rng() * (HANG.every[1] - HANG.every[0])) / SAMPLE
      const dx = -AT.nx * (1 - HANG.droop)
      const dy = -AT.ny * (1 - HANG.droop) + HANG.droop
      hangRootlet(ctx, rng, AT.x, AT.y, Math.atan2(dy, dx), HANG.long[0] + rng() * (HANG.long[1] - HANG.long[0]), true)
    }
  }
}
//
// One rootlet from (x, y) heading `a`, `long` px in HANG.kinks kinks — a
// first one forking half way along, one in HANG.fork.
//
function hangRootlet(ctx, rng, x, y, a, long, first) {
  const step = long / HANG.kinks
  const forkAt = first && rng() < HANG.fork ? Math.floor(HANG.kinks * HALF) : -1
  let px = x
  let py = y
  let way = a
  ctx.beginPath()
  ctx.moveTo(px, py)
  for (let i = 0; i < HANG.kinks; i++) {
    way += (rng() - HALF) * 2 * HANG.turn
    px += Math.cos(way) * step
    py += Math.sin(way) * step
    ctx.lineTo(px, py)
    if (i !== forkAt) continue
    ctx.stroke()
    hangRootlet(ctx, rng, px, py, way + (rng() < HALF ? -1 : 1) * HANG.turn * 2, long * HALF, false)
    ctx.beginPath()
    ctx.moveTo(px, py)
  }
  ctx.stroke()
}
//
// Crumbs of soil in a bore.
//
function paintCrumbs(ctx, dug) {
  ctx.globalAlpha = RIM_ALPHA
  ctx.fillStyle = COLORS.tunnelRim
  dug.crumbs.forEach(crumb => {
    ctx.beginPath()
    ctx.arc(crumb.x, crumb.y, crumb.r, 0, TAU)
    ctx.fill()
  })
  ctx.globalAlpha = 1
}
//
// The stones lying on a bore's floor, each its shadow under it first (see
// STONE_SHADOW).
//
function paintStones(ctx, hole) {
  ctx.fillStyle = COLORS.boreShadow
  ctx.globalAlpha = STONE_SHADOW.alpha
  hole.stones.forEach(stone => {
    ctx.beginPath()
    ctx.ellipse(stone.x, stone.y, stone.h * STONE_SHADOW.rx, stone.h * STONE_SHADOW.ry, 0, 0, TAU)
    ctx.fill()
  })
  ctx.globalAlpha = 1
  hole.stones.forEach(stone => Atlas.drawPiece(ctx, stone.name, stone.x, stone.y, stone.h, { angle: stone.angle, flip: stone.flip, shade: COLORS.boreDeep, shadeAmount: STONE_SHADE }))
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
