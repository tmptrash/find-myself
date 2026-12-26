import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import * as JoinedLimb from '../../../utils/joined-limb.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as RoundTurn from './cave-round-turn.js'
//
// How the burrows' animals look (cave-eco.js): one small baked atlas
// (built once per page, loaded once per live k, grained like every bake)
// of every part of every one of them at its size in the world, BAKE_OVER
// times finer — so all of them draw from one texture, in one batch.
// PARTS: a part's name, its piece of the cave's sheets, its size (world
// px per sheet px) and what it is:
// - a body or another whole picture, turning about its `pivot` (shares
//   of its box);
// - a `limb` (a thigh, a shin): the sheet draws it hanging down from its
//   joint, so its two joints are found on the picture itself (the middle
//   of its top and of its bottom LIMB_END rows) — it is then drawn from
//   one world point to another (drawLimb);
// - a picture `rooted` at one of its ends (a feeler, a gill, a hand): its
//   pivot is the middle of the solid pixels in its outermost ROOT_END
//   share on that side (l, r, b), and its `sole` how far its lowest solid
//   pixels lie under that pivot (world px: a hand laid flat with its root
//   that far over the ground has its palm on it);
// - a `strip`: a long body drawn bent along its spine (drawStrip), the
//   middle of its picture's height on the spine — one marked `mid` has
//   the middle of its body found all along it too (midDrop: where the
//   body lies low or high in its box — a newt's tail hangs low, its head
//   is held high —, for its skeleton and its legs): between the first and
//   the last pixel more solid than MID_ALPHA down each of MID_COLS bands
//   across it, eased over MID_SOFT bands either side;
// - a `jaw` on a strip: its lower jaw cut out of it along its lip (the
//   lip's points as shares of the picture, the hinge — the mouth's corner —
//   first, its tip past the snout; the cut runs from the hinge down to
//   the picture's bottom at `throat`), a part of its own turning about
//   the hinge (`${prefix}Jaw`), and the strip without it (`${name}Open`)
//   for a mouth open.
// A grasshopper's legs (hopperBit0..3: what flies off one a newt chews)
// are parts of their own, as big as the grasshopper is drawn (SIZE.hopper).
// The woodlouse's shell is drawn as a strip too (it curls: see
// cave-woodlouse.js). The dark inside its picture shows at its front
// opening is cut out (LOUSE_HOLLOW, a `hollow`: shares of the picture): a
// ball's mouth is see-through. The glowing aphid's light is a soft round spot,
// GLOW_PX px across. A drop of blood (cave-eco-blood.js) is a round spot
// BLOOD_PX px across: a glossy red core (BLOOD_CORE of it) going dark
// toward its rim, soft at its edge (BLOOD_SOFT); a drop of an insect's or a
// woodlouse's (sap) the same in its own pale colours.
// A strip is laid so that it never folds over itself: where it bends
// more tightly than it is thick, its inner side is drawn in to
// STRIP_FOLD of the bend's radius (laid in pieces, see drawPieces: to
// its middle, its picture not squeezed in); where (side 0) the side its
// picture's top lies on swaps, it is cut in two at that point and laid
// on afresh —
// one strip ends where the next begins, its top on the other side — so
// it is never twisted into a bow; and it may show only the first `uTo`
// of its picture (a body bitten short) — or, laid with one side all along,
// only its picture from `uFrom` to `uTo` (a piece torn out of it) — an
// end of it torn (drawStrip's tornTail, tornHead) ragged: TEETH teeth of
// its own picture standing out of it to that depth (each TOOTH_MIN … 1
// of it), their widths off even by up to TOOTH_SPREAD of a tooth, their
// tips off their middles by up to TOOTH_LEAN of it — a bite's own
// (its seed: jag).
//
const SPRITE = 'cave0-eco-v2'
//
// A torn end's tatters (drawTorn): each [where across the end, of its
// half thickness; how wide it is there, of the same; how far out it
// stands, px] — each a dark rag (the torn rim's colour) with a pale strip
// of flesh along it, TORN_PALE as wide and TORN_PALE_OUT as long.
//
const TORN = [[-0.8, 0.24, 2.2], [-0.48, 0.3, 3.6], [-0.14, 0.26, 2.6], [0.16, 0.32, 4], [0.48, 0.24, 2.4], [0.8, 0.28, 3.2]]
const TORN_PALE = 0.5
const TORN_PALE_OUT = 0.8
//
// A bite's own tatters: each moved up to TORN_SHIFT of the half thickness
// across, TORN_WIDE of its width wider or narrower, TORN_OUT of its
// length longer or shorter (jag, by the bite's seed).
//
const TORN_SHIFT = 0.16
const STRANDS = [[-0.65, -0.4, 0.75], [-0.1, 0.15, 1], [0.6, 0.35, 0.9]]
const STRAND_WIDE = 1.7
const STRAND_DIM = 0.75
const STRAND_THINS = 0.7
const TORN_WIDE = 0.5
const TORN_OUT = 0.6
const TEETH = 6
const TOOTH_MIN = 0.3
const TOOTH_SPREAD = 0.7
const TOOTH_LEAN = 0.6
const JAG_A = 12.9898
const JAG_B = 78.233
const JAG_C = 43758.5453
const GRAIN_SEED = 9900
const BAKE_OVER = 2
const ATLAS_W = 512
const GAP = 2
const COLORS = CAVE_CFG.eco.colors
const SIZE = { glow: 0.022, worm: 0.04, louse: 0.045, newt: 0.089, newtLeg: 0.076, hopper: 0.064 }
const KIND = { LIMB: 'limb', STRIP: 'strip' }
const LIMB_END = 0.14
const ROOT_END = 0.14
const SOLID_ALPHA = 128
const RGBA = 4
const GLOW_PART = 'glow'
const GLOW_PX = 26
const GLOW_CORE = 0.15
const BLOOD_PART = 'blood'
const SAP_PART = 'sap'
const BLOOD_PX = 12
const BLOOD_CORE = 0.35
const BLOOD_SOFT = 0.2
const HALF = 0.5
const BYTE_MAX = 255
const DEG = 180 / Math.PI
const STRIP_MAX = 64
//
// A strip's picture drawn whole as a part (a newt's mouthful of worm) has
// no pivot of its own: it is drawn about its middle.
//
const CENTER = 'center'
const STRIP_FOLD = 0.9
const PIECE_FOLD = 1
//
// A body turning round towards the viewer (layRound) is no flat strip but a
// round one: rings of ROUND_ROWS points a flank round its spine, its picture
// laid on both its flanks, from its back over its side to its belly. Its
// breadth is a share of its height (ROUND_TAIL at its thin tail's tip, all
// of ROUND_BODY from ROUND_FULL of its length on), so its snout is as round
// seen from above as from its side (ROUND_TIP: more rings there). Its flanks
// are only what is solid of its picture (more than ROUND_ALPHA), ROUND_INSET
// of the way out to its edge: the soft rim would be a see-through seam down
// its face. Where its flank turns away from the viewer it is darker, by
// ROUND_EDGE at most.
//
const ROUND_ROWS = 11
const ROUND_TAIL = 0.35
const ROUND_BODY = 0.9
const ROUND_FULL = 0.45
const ROUND_TIP = [0.4, 0.7, 0.9]
const ROUND_EDGE = 0.14
const ROUND_COLS = 160
const ROUND_ALPHA = 200
const ROUND_INSET = 0.96
const ROUND_RINGS = STRIP_MAX + ROUND_TIP.length
const FLANKS = 2
const CAP_STEPS = 6
const CAP_CORE = 0.62
const CAP_LEAST = 0.5
const PIECE_ROWS = 6
const SWAPS_MOST = 4
const SWAP_EASE = 8
const STRIP_CORNERS = (STRIP_MAX + SWAPS_MOST * (CAP_STEPS * 2 + 1)) * (PIECE_ROWS + 1)
//
// The inside of the woodlouse's shell seen at its front opening, along the
// rim's inner edge and out past the picture's right and bottom.
//
const LOUSE_HOLLOW = [[0.846, 0.925], [0.854, 0.838], [0.87, 0.752], [0.893, 0.686], [0.924, 0.634], [0.951, 0.614], [1.02, 0.598], [1.02, 1.02], [0.846, 1.02]]
//
// The newt's lower jaw (cut out of its body's picture, see `jaw`): its
// lip does not show, so along the lower edge of its snout, under its
// nostrils. OPEN names a body's picture with its jaw cut out.
//
const BLIND_JAW = { name: 'blindNewtJaw', lip: [[0.8856, 0.7782], [0.9225, 0.7657], [0.9533, 0.7448], [0.9779, 0.7113], [1.0025, 0.6695]], throat: 0.8702 }
const OPEN = 'Open'
const MID_COLS = 64
const MID_ALPHA = 60
const MID_SOFT = 2
const SIDE_HOLD = 0.25
//
// How many legs, hands and gills a newt has.
//
const NEWT_LIMBS = 4
const PARTS = [
  { name: 'glowAphidBody', piece: 'glowAphidBody', size: SIZE.glow, pivot: [0.45, 0.6], round: true },
  { name: 'glowAphidFeeler0', piece: 'glowAphidFeeler0', size: SIZE.glow, root: 'b', rope: true },
  { name: 'glowAphidFeeler1', piece: 'glowAphidFeeler1', size: SIZE.glow, root: 'b', rope: true },
  { name: 'wormBody', piece: 'wormBody', size: SIZE.worm, kind: KIND.STRIP },
  { name: 'louseShell', piece: 'louseShell', size: SIZE.louse, kind: KIND.STRIP, hollow: LOUSE_HOLLOW, round: true },
  { name: 'louseHead', piece: 'louseHead', size: SIZE.louse, pivot: [0.2, 0.5], round: true },
  { name: 'blindNewtBody', piece: 'blindNewtBody', size: SIZE.newt, kind: KIND.STRIP, mid: true, jaw: BLIND_JAW },
  { name: 'hopperBit0', piece: 'hopperShin0', size: SIZE.hopper },
  { name: 'hopperBit1', piece: 'hopperFoot1', size: SIZE.hopper },
  { name: 'hopperBit2', piece: 'hopperThigh1', size: SIZE.hopper },
  { name: 'hopperBit3', piece: 'hopperTibia', size: SIZE.hopper },
  ...limbs('glowAphid', SIZE.glow, 3),
  ...limbs('louse', SIZE.louse, 5),
  ...limbs('blindNewt', SIZE.newtLeg, NEWT_LIMBS).map(spec => ({ ...spec, joined: true })),
  ...rooted('blindNewtHand', SIZE.newtLeg, 'l'),
  ...rooted('blindNewtGill', SIZE.newt, 'r')
]
//
// The newts' own parts: all a screen that shows a newt and nothing else
// of the cave needs (the ready screen) — its sheet alone loaded
// (loadNewts), an atlas of them alone baked (bakeNewts), loaded on a live
// k under the same name as the whole one, which takes its place there if
// the cave is built on that k later (bake).
//
const NEWT = 'blindNewt'
const NEWT_PARTS = PARTS.filter(spec => spec.name.startsWith(NEWT))
const bakedFor = new WeakMap()
let atlas = null
let newtAtlas = null

/**
 * Bakes the atlas (once per page) and loads it on this live k (once — in
 * place of the newts' alone, if that was loaded on it).
 * @param {Object} k - Kaplay instance
 * @returns {Object|null} The parts by name, each with its size in the world (w, h), its quad, its anchors and, for a limb, its length and the turn of its own axis; null before the sheets are in
 */
export function bake(k) {
  const own = bakedFor.get(k)
  if (own && !own.newtsOnly) return own.parts
  atlas ??= build(PARTS, true)
  return atlas && loadOn(k, atlas, false)
}

/**
 * Loads the sheet the newts' parts are cut from (alone: see NEWT_PARTS).
 * @returns {Promise<void>}
 */
export function loadNewts() {
  return Atlas.loadSheetsOf(NEWT_PARTS.map(spec => spec.piece))
}

/**
 * Bakes the newts' parts alone (once per page, after loadNewts) and loads
 * them on this live k (once; the whole atlas, if loaded on it, has them).
 * @param {Object} k - Kaplay instance
 * @returns {Object|null} The newts' parts by name (as bake gives them); null before their sheet is in
 */
export function bakeNewts(k) {
  if (bakedFor.has(k)) return bakedFor.get(k).parts
  newtAtlas ??= build(NEWT_PARTS, false)
  return newtAtlas && loadOn(k, newtAtlas, true)
}

/**
 * Where the middle of a strip's body lies across its picture at a point
 * along it: a share of the picture's height from its top (HALF for a
 * strip not laid along its body's middle).
 * @param {Object} part - A strip part
 * @param {number} u - How far along the picture, 0 (its tail) … 1
 * @returns {number}
 */
export function midOf(part, u) {
  return part.mids ? bandAt(part.mids, u) : HALF
}

/**
 * Where a row of a strip part's picture lies as drawStrip lays it, at a
 * point of its spine: `v` of the picture's height down from its top (the
 * strip squeezed on the inside of a tight bend just as drawn).
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A strip part
 * @param {Float32Array} xs - The spine's world X, tail first
 * @param {Float32Array} ys - The spine's world Y
 * @param {number} count - How many points
 * @param {number} i - The spine's point
 * @param {number} up - The side its top lies on there (1 / -1)
 * @param {Float32Array|null} girth - How thick it is at each point (null: all of it)
 * @param {number} v - 0 its top … 1 its bottom
 * @param {{x: number, y: number}} out - Written to
 * @returns {{x: number, y: number}} out
 */
export function stripRow(k, part, xs, ys, count, i, up, girth, v, out) {
  const c = crossOf(part, xs, ys, i, count, girth, up, bakedFor.get(k).cross)
  const off = c.top - (c.top + c.bottom) * v
  out.x = xs[i] + c.nx * off
  out.y = ys[i] + c.ny * off
  return out
}

/**
 * How far down a strip part's picture its back (the top of its body)
 * lies at a point along it: a share of the picture's height from its top
 * (0 for a strip without its bands).
 * @param {Object} part - A strip part
 * @param {number} u - How far along the picture, 0 (its tail) … 1
 * @returns {number}
 */
export function backOf(part, u) {
  return part.backs ? bandAt(part.backs, u) : 0
}

/**
 * Half the thickness of a strip part's body at a point along it, in world
 * px (its back to its middle; 0 before the atlas is built).
 * @param {string} name - The part's name
 * @param {number} u - How far along the picture, 0 (its tail) … 1
 * @returns {number}
 */
export function bodyHalf(name, u) {
  const part = builtPart(name)
  return part ? (midOf(part, u) - backOf(part, u)) * part.h : 0
}

/**
 * How far along a strip part's picture its body begins: the share of its
 * length left empty past its tail's tip (0 before the atlas is built).
 * @param {string} name - The part's name
 * @returns {number}
 */
export function tailFrom(name) {
  return builtPart(name)?.tailFrom ?? 0
}

/**
 * How far under the middle of its picture's height the middle of a strip
 * part's body lies at a point along it, in world px (0 before the atlas
 * is built): an animal laid by its picture's middle moves its spine down
 * by it onto its body's.
 * @param {string} name - The part's name
 * @param {number} u - How far along the picture, 0 (its tail) … 1
 * @returns {number}
 */
export function midDrop(name, u) {
  const part = builtPart(name)
  return part ? (midOf(part, u) - HALF) * part.h : 0
}

/**
 * The name of a body's picture with its jaw cut out (for a mouth open).
 * @param {string} name - The body part's name
 * @returns {string}
 */
export function openOf(name) {
  return `${name}${OPEN}`
}

/**
 * Draws a part turning about its pivot.
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A part (from bake)
 * @param {number} x - World X of its pivot
 * @param {number} y - World Y of its pivot
 * @param {number} angle - Its turn (rad)
 * @param {boolean} mirrored - Mirrored left to right
 * @param {number} [opacity=1]
 * @param {number} [scale=1] - Its size, of its own
 * @param {boolean} [far=false] - Tinted as a part on the animal's far side
 * @param {number} [long=1] - Drawn that much longer along its own width (as a strip squeezes its picture along it)
 * @param {Object} [tint] - A colour its picture is multiplied by (a dried woodlouse's), over the far side's
 */
export function drawPart(k, part, x, y, angle, mirrored, opacity = 1, scale = 1, far = false, long = 1, tint = undefined) {
  const own = bakedFor.get(k)
  k.drawSprite({
    sprite: SPRITE,
    quad: part.quad,
    opacity,
    width: part.w * scale * long,
    height: part.h * scale,
    pos: own.v.set(x, y),
    anchor: (mirrored ? part.anchorMirrored : part.anchor) ?? CENTER,
    angle: angle * DEG,
    flipX: mirrored,
    color: tint ?? (far ? own.far : undefined)
  })
}

/**
 * The atlas as Kaplay holds it (its texture and its quad on that), for what is
 * drawn off it as a mesh of its own.
 * @param {Object} k - Kaplay instance
 * @returns {{tex: Object, q: Object}|undefined} Undefined until it is loaded
 */
export function frameOf(k) {
  return k.getSprite(SPRITE)?.data?.frames?.[0]
}

/**
 * Draws a limb's part from one joint to the next (its own length is the
 * limb's: an animal's legs are solved to it).
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A limb part
 * @param {number} x1 - World X of its upper joint
 * @param {number} y1 - World Y of its upper joint
 * @param {number} x2 - World X of its lower joint
 * @param {number} y2 - World Y of its lower joint
 * @param {boolean} mirrored - Mirrored left to right
 * @param {boolean} far - Tinted as a limb on the far side
 * @param {number} [opacity=1]
 * @param {number} [scale=1] - Its size, of its own
 * @param {Object} [tint] - A colour its picture is multiplied by (see drawPart)
 */
export function drawLimb(k, part, x1, y1, x2, y2, mirrored, far, opacity = 1, scale = 1, tint = undefined) {
  const way = Math.atan2(y2 - y1, x2 - x1)
  drawPart(k, part, x1, y1, way - (mirrored ? Math.PI - part.axis : part.axis), mirrored, opacity, scale, far, 1, tint)
}

/**
 * Draws a thigh and a shin as one limb that bends (joined-limb.js: a newt's).
 * @param {Object} k - Kaplay instance
 * @param {Object} thigh - The thigh's limb part
 * @param {Object} shin - The shin's limb part
 * @param {number} hx - World X of the hip
 * @param {number} hy - World Y of it
 * @param {number} kx - World X of the knee
 * @param {number} ky - World Y of it
 * @param {number} fx - World X of the foot
 * @param {number} fy - World Y of it
 * @param {boolean} mirrored - Mirrored left to right
 * @param {boolean} far - Tinted as a limb on the far side
 * @param {number} [scale=1] - Its size, of its own
 * @param {Object} [tint] - A colour its pictures are multiplied by (see drawPart)
 * @param {number} [opacity=1]
 */
export function drawJoined(k, thigh, shin, hx, hy, kx, ky, fx, fy, mirrored, far, scale = 1, tint = undefined, opacity = 1) {
  JoinedLimb.onDraw(k, frameOf(k), thigh, shin, { x1: hx, y1: hy, x2: kx, y2: ky, x3: fx, y3: fy, size: thigh.size * scale, mirrored, color: tint ?? (far ? bakedFor.get(k).far : undefined), opacity })
}

/**
 * Draws a leg that stands on nothing (an animal on its back, or held in
 * the air): its thigh from its hip the way it points, its shin on from
 * the knee, bent off that way — and its hand, if it has one, on at the
 * shin's end the way the shin points.
 * @param {Object} k - Kaplay instance
 * @param {Object} thigh - The thigh's limb part
 * @param {Object} shin - The shin's limb part
 * @param {number} x - World X of the hip
 * @param {number} y - World Y of the hip
 * @param {number} way - The way the thigh points (rad)
 * @param {number} bend - How far the shin is bent off it (rad)
 * @param {boolean} mirrored - Mirrored left to right
 * @param {number} [opacity=1]
 * @param {number} [scale=1] - Its size, of its own
 * @param {Object|null} [hand=null] - Its hand's part (none: a leg that ends at its shin)
 * @param {Object} [tint] - A colour its pictures are multiplied by (see drawPart)
 */
export function drawLooseLeg(k, thigh, shin, x, y, way, bend, mirrored, opacity = 1, scale = 1, hand = null, tint = undefined) {
  const kx = x + Math.cos(way) * thigh.len * scale
  const ky = y + Math.sin(way) * thigh.len * scale
  const fx = kx + Math.cos(way + bend) * shin.len * scale
  const fy = ky + Math.sin(way + bend) * shin.len * scale
  hand && drawPart(k, hand, fx, fy, way + bend, mirrored, opacity, scale, false, 1, tint)
  if (thigh.band) return drawJoined(k, thigh, shin, x, y, kx, ky, fx, fy, mirrored, false, scale, tint, opacity)
  drawLimb(k, thigh, x, y, kx, ky, mirrored, false, opacity, scale, tint)
  drawLimb(k, shin, kx, ky, fx, fy, mirrored, false, opacity, scale, tint)
}

/**
 * Draws the torn flesh at the end of a body a piece was ripped off (a
 * woodlouse's): across the body at (x, y) — `half` px either way of it —
 * ragged tatters standing out of it along (tx, ty) (TORN: each tatter's
 * place across the end, of `half`, how wide it is there, and how far out
 * it stands, px times `size`), dark with pale flesh along them — drawn
 * under the shell's own torn teeth (drawStrip's tornTail, tornHead), so
 * they show between and past them.
 * @param {Object} k - Kaplay instance
 * @param {number} x - World X of the middle of the end
 * @param {number} y - World Y of it
 * @param {number} tx - The way out of the body there (a unit way), X
 * @param {number} ty - Y of it
 * @param {number} half - Half the body's thickness there (px)
 * @param {number} [size=1] - How big the tatters are drawn
 * @param {number} [opacity=1]
 * @param {number} [seed=0] - The bite's own (its tatters' places, widths and lengths, see TORN_SHIFT)
 */
export function drawTorn(k, x, y, tx, ty, half, size = 1, opacity = 1, seed = 0) {
  const torn = bakedFor.get(k).torn
  const nx = -ty
  const ny = tx
  for (let i = 0; i < TORN.length; i++) {
    const at = TORN[i][0] + (jag(seed, i) * 2 - 1) * TORN_SHIFT
    const wide = TORN[i][1] * (1 + (jag(seed, i + TORN.length) * 2 - 1) * TORN_WIDE)
    const out = TORN[i][2] * (1 + (jag(seed, i + TORN.length * 2) * 2 - 1) * TORN_OUT) * size
    const lean = (jag(seed, i + TORN.length * 3) * 2 - 1) * wide * half
    tatter(k, torn, torn.rim, x, y, nx, ny, tx, ty, half * at, half * wide, out, lean, opacity)
    tatter(k, torn, torn.flesh, x, y, nx, ny, tx, ty, half * at, half * wide * TORN_PALE, out * TORN_PALE_OUT, lean * TORN_PALE, opacity)
  }
}
//
// One rag of a torn end: `at` px across it, `wide` px either way, its tip
// `out` px out and `lean` px aside.
//
function tatter(k, torn, color, x, y, nx, ny, tx, ty, at, wide, out, lean, opacity) {
  const [a, b, c] = torn.p
  a.x = x + nx * (at - wide)
  a.y = y + ny * (at - wide)
  b.x = x + nx * (at + wide)
  b.y = y + ny * (at + wide)
  c.x = x + nx * (at + lean) + tx * out
  c.y = y + ny * (at + lean) + ty * out
  k.drawTriangle({ p1: a, p2: b, p3: c, color, opacity })
}

/**
 * Draws the strands of flesh drawn out between the two sides of a tear
 * (STRANDS: each its place across it on either side and how far the tear
 * goes till it snaps), the thinner the farther it has gone.
 * @param {Object} k - Kaplay instance
 * @param {number} x1 - World X of the middle of the one side
 * @param {number} y1 - World Y of it
 * @param {number} x2 - World X of the middle of the other side
 * @param {number} y2 - World Y of it
 * @param {number} half - Half the body's thickness there (px)
 * @param {number} share - How far the tear has gone, 0 … 1
 */
export function drawStrands(k, x1, y1, x2, y2, half, share) {
  const { torn } = bakedFor.get(k)
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = -(y2 - y1) / len * half
  const ny = (x2 - x1) / len * half
  const [p1, p2] = torn.p
  for (const [from, to, till] of STRANDS) {
    if (share >= till) continue
    p1.x = x1 + nx * from
    p1.y = y1 + ny * from
    p2.x = x2 + nx * to
    p2.y = y2 + ny * to
    k.drawLine({ p1, p2, width: STRAND_WIDE * (1 - share / till * STRAND_THINS), color: torn.flesh, opacity: STRAND_DIM })
  }
}

/**
 * Draws a strip part bent along a spine: `count` points from its tail to
 * its head, the picture's full height across it (times `girth` at each
 * point, when given) — drawn in on the inner side of a bend tighter than
 * it is thick; where the side its top lies on swaps, cut in two (a side
 * for the whole strip, or 0) or drawn in pieces meeting in rounded ends
 * (a side point by point: see drawPieces).
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A strip part
 * @param {Float32Array} xs - The spine's world X, tail first
 * @param {Float32Array} ys - The spine's world Y
 * @param {number} count - How many points (at most STRIP_MAX - 2)
 * @param {number|Int8Array} side - Which side of the spine the picture's top lies on: 1 its left as it runs (up, for a spine running right), -1 its right, 0 whichever is up at each point (a back that stays up as the body runs either way) — or that side point by point (1 / -1 each)
 * @param {Float32Array|null} [girth=null] - How thick it is at each point, of its own thickness
 * @param {number} [opacity=1]
 * @param {number} [uTo=1] - How much of its picture, from the tail, is laid along the spine
 * @param {Float32Array|null} [shade=null] - How much darker it is drawn at each point (0 … 1: black), for what lies farther from the eye
 * @param {number} [uFrom=0] - Where along its picture, from the tail, what is laid along the spine starts (only with one side for the whole strip)
 * @param {number} [tornTail=0] - How deep its tail end is torn ragged (px; 0: whole) — with one side for the whole strip
 * @param {number} [tornHead=0] - How deep its head end is
 * @param {number} [seed=0] - The bite's own (its teeth)
 * @param {Object} [tint] - A colour its picture is multiplied by (see drawPart; not with `shade`)
 */
export function drawStrip(k, part, xs, ys, count, side, girth = null, opacity = 1, uTo = 1, shade = null, uFrom = 0, tornTail = 0, tornHead = 0, seed = 0, tint = undefined) {
  const own = bakedFor.get(k)
  own.uFrom = uFrom
  const frame = frameOf(k)
  if (!frame) return
  const q = frame.q
  own.pts.length = 0
  own.uv.length = 0
  own.idx.length = 0
  own.colors.length = 0
  own.cross.fold = typeof side === 'number' ? STRIP_FOLD : PIECE_FOLD
  typeof side === 'number' ? drawRun(own, part, q, xs, ys, count, side, girth, uTo, shade) : drawPieces(own, part, q, xs, ys, count, side, girth, uTo, shade)
  const crosses = own.pts.length
  typeof side === 'number' && tornTail > 0 && addTeeth(own, xs, ys, count, 0, tornTail, seed)
  typeof side === 'number' && tornHead > 0 && addTeeth(own, xs, ys, count, crosses - 2, tornHead, seed + 1)
  k.drawPolygon({ pts: own.pts, uv: own.uv, indices: own.idx, tex: frame.tex, opacity, colors: shade ? own.colors : undefined, color: tint })
}

/**
 * Lays a strip part on a round body that is turning round towards the
 * viewer, to be drawn piece by piece (drawRound), tail first: what comes
 * later lies nearer.
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A strip part with its body's bands
 * @param {Object} body - Its spine, tail first
 * @param {number} body.count - How many points (at most STRIP_MAX)
 * @param {Float32Array} body.xs - World X of them
 * @param {Float32Array} body.ys - World Y of them
 * @param {Float32Array} body.nx - The way up out of its back on the screen, X (as long as it is seen)
 * @param {Float32Array} body.ny - Y of it
 * @param {Float32Array} body.wayX - The way it headed on the screen before the turn, X (a unit vector)
 * @param {Float32Array} body.wayY - Y of it
 * @param {Float32Array} body.c - How far each point heads that way now (1 … -1)
 * @param {Float32Array} body.s - How far each point heads towards the viewer (0 … 1)
 * @param {Float32Array} body.shade - How much darker it is drawn at each point (0 … 1: black)
 */
export function layRound(k, part, body) {
  const own = bakedFor.get(k)
  const frame = frameOf(k)
  own.round ??= newRound(k)
  own.round.frame = frame ?? null
  if (!frame) return
  own.round.count = body.count
  own.round.hand = body.wayY[0] * body.nx[0] - body.wayX[0] * body.ny[0] < 0 ? -1 : 1
  for (let ring = 0; ring < body.count + ROUND_TIP.length; ring++) layRing(own.round, part, frame.q, body, ring, ringAt(body.count, ring))
}

/**
 * Draws the round body laid last (layRound) between two points of its spine:
 * of both its flanks what is turned to the viewer.
 * @param {Object} k - Kaplay instance
 * @param {number} from - First point
 * @param {number} to - Last point (the last of all: its snout with it)
 */
export function drawRound(k, from, to) {
  const { round } = bakedFor.get(k)
  if (!round.frame || to <= from) return
  const last = to >= round.count - 1 ? to + ROUND_TIP.length : to
  round.idx.length = 0
  for (let ring = from; ring < last; ring++) {
    for (let flank = 0; flank < FLANKS; flank++) {
      const seen = flank === 0 ? round.hand : -round.hand
      for (let row = 0; row < ROUND_ROWS - 1; row++) addFacing(round, roundCorner(ring, flank, row), seen)
    }
  }
  round.idx.length && k.drawPolygon({ pts: round.pts, uv: round.uv, colors: round.colors, indices: round.idx, tex: round.frame.tex })
}

/**
 * The colour a leg's pictures are multiplied by on an animal turning round:
 * its far side's tint and its near side's none, and between them as the leg
 * comes round from the one to the other.
 * @param {Object} k - Kaplay instance
 * @param {number} near - How far it is on the near side, 0 … 1
 * @param {number} dark - How much darker it is (0 … 1: black)
 * @returns {Object} The colour (the same object every time)
 */
export function sideTint(k, near, dark) {
  const { far, side } = bakedFor.get(k)
  side.r = (far.r + (BYTE_MAX - far.r) * near) * (1 - dark)
  side.g = (far.g + (BYTE_MAX - far.g) * near) * (1 - dark)
  side.b = (far.b + (BYTE_MAX - far.b) * near) * (1 - dark)
  return side
}
//
// A round body's corners (layRound), made once per live k.
//
function newRound(k) {
  const corners = Array.from({ length: ROUND_RINGS * FLANKS * ROUND_ROWS })
  return {
    frame: null,
    count: 0,
    hand: 1,
    pts: corners.map(() => k.vec2(0, 0)),
    uv: corners.map(() => k.vec2(0, 0)),
    colors: corners.map(() => k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)),
    idx: []
  }
}
function roundCorner(ring, flank, row) {
  return (ring * FLANKS + flank) * ROUND_ROWS + row
}
//
// The point of the spine a ring lies at: one ring a point, and more of them
// just before its last one (its snout's round end).
//
function ringAt(count, ring) {
  if (ring < count - 1) return ring
  return ring - (count - 1) < ROUND_TIP.length ? count - 2 + ROUND_TIP[ring - (count - 1)] : count - 1
}
//
// One ring: on either flank a corner on its picture's top edge, a row of
// them from its back over its side to its belly, and one on its picture's
// bottom edge.
//
function layRing(round, part, q, body, ring, at) {
  const { count } = body
  const i = Math.min(count - 2, Math.floor(at))
  const f = at - i
  const u = at / (count - 1)
  const { solid } = part
  const mid = bandAt(solid.mids, u)
  const half = bandAt(solid.halves, u)
  const x = between(body.xs, i, f)
  const y = between(body.ys, i, f)
  const nx = between(body.nx, i, f)
  const ny = between(body.ny, i, f)
  const s = between(body.s, i, f)
  const shade = between(body.shade, i, f)
  const wide = half * part.h * breadthOf(u) * s
  const uvX = q.x + (part.quad.x + part.quad.w * u) * q.w
  for (let row = 0; row < ROUND_ROWS; row++) {
    const inside = row > 0 && row < ROUND_ROWS - 1
    const turn = Math.PI * (row - 1) / (ROUND_ROWS - 3)
    const v = inside ? mid - half * Math.cos(turn) : row / (ROUND_ROWS - 1)
    const out = inside ? Math.sin(turn) : 0
    const up = (HALF - v) * part.h
    for (let flank = 0; flank < FLANKS; flank++) {
      const n = roundCorner(ring, flank, row)
      const aside = (flank === 0 ? -wide : wide) * out
      round.pts[n].set(x + nx * up + body.wayX[i] * aside, y + ny * up + body.wayY[i] * aside)
      round.uv[n].set(uvX, q.y + (part.quad.y + part.quad.h * v) * q.h)
      lit(round.colors[n], 1 - (1 - shade) * (1 - ROUND_EDGE * out * s * s))
    }
  }
}
function between(values, i, f) {
  return values[i] + (values[i + 1] - values[i]) * f
}
//
// A round body's breadth as a share of its height, `u` of the way to its
// snout.
//
function breadthOf(u) {
  return ROUND_TAIL + (ROUND_BODY - ROUND_TAIL) * Math.min(1, u / ROUND_FULL)
}
//
// The four-cornered piece from corner `a` to the next ring's and the next
// row's, if it is turned to the viewer: its corners run round that way
// (`seen`: 1 or -1) on the screen.
//
function addFacing(round, a, seen) {
  const { pts, idx } = round
  const b = a + ROUND_ROWS * FLANKS
  const p = pts[a]
  const area = (pts[b + 1].x - p.x) * (pts[a + 1].y - pts[b].y) - (pts[b + 1].y - p.y) * (pts[a + 1].x - pts[b].x)
  area * seen > 0 && idx.push(a, b, a + 1, b, b + 1, a + 1)
}
//
// A torn end's teeth (see TEETH): on the end cross at `cross` (0: the
// tail's), each a triangle from a stretch of that cross out to a tip,
// its picture carried on past the end as far as the tip stands out.
//
function addTeeth(own, xs, ys, count, cross, depth, seed) {
  const tail = cross === 0
  const end = tail ? 0 : count - 1
  const prev = tail ? 1 : count - 2
  const inner = tail ? cross + 2 : cross - 2
  const dx = xs[end] - xs[prev]
  const dy = ys[end] - ys[prev]
  const len = Math.hypot(dx, dy) || 1
  const du = (own.uv[cross].x - own.uv[inner].x) / len
  let t0 = 0
  for (let j = 0; j < TEETH; j++) {
    const t1 = j === TEETH - 1 ? 1 : (j + 1 + (jag(seed, j) - HALF) * TOOTH_SPREAD) / TEETH
    const tm = (t0 + t1) * HALF + (jag(seed, j + TEETH) - HALF) * (t1 - t0) * TOOTH_LEAN
    const out = depth * (TOOTH_MIN + (1 - TOOTH_MIN) * jag(seed, j + TEETH * 2))
    const at = own.pts.length
    addCorner(own, cross, t0, 0, 0, 0)
    addCorner(own, cross, t1, 0, 0, 0)
    addCorner(own, cross, tm, dx / len * out, dy / len * out, du * out)
    own.idx.push(at, at + 1, at + 2)
    t0 = t1
  }
}
//
// A corner `t` of the way across an end cross (from its top), moved by
// (ox, oy), its picture by `du` along it.
//
function addCorner(own, cross, t, ox, oy, du) {
  const at = own.pts.length
  const a = own.pts[cross]
  const b = own.pts[cross + 1]
  const ua = own.uv[cross]
  const ub = own.uv[cross + 1]
  own.pts.push(own.pool[at].set(a.x + (b.x - a.x) * t + ox, a.y + (b.y - a.y) * t + oy))
  own.uv.push(own.uvPool[at].set(ua.x + (ub.x - ua.x) * t + du, ua.y + (ub.y - ua.y) * t))
  own.colors.length && own.colors.push(own.colors[cross])
}
//
// A bite's own value (0 … 1) for its i-th part.
//
function jag(seed, i) {
  const s = Math.sin(seed * JAG_A + i * JAG_B) * JAG_C
  return s - Math.floor(s)
}
//
// A strip whose top lies on one side all along (`side` 1 / -1) — or on
// whichever side is up at each point (0), cut in two where that swaps.
//
function drawRun(own, part, q, xs, ys, count, side, girth, uTo, shade) {
  let up = side || startSide(xs, count)
  let prev = -1
  for (let i = 0; i < count; i++) {
    const was = up
    up = side || sideAt(xs, ys, i, count, up)
    up !== was && (prev = addCross(own, part, q, xs, ys, i - 1, count, girth, up, uTo, shade))
    const at = addCross(own, part, q, xs, ys, i, count, girth, up, uTo, shade)
    prev >= 0 && own.idx.push(prev, prev + 1, at, prev + 1, at + 1, at)
    prev = at
  }
}
//
// A strip whose top's side is given point by point (`sides`), in pieces
// — one for each run of points on one side, the nearer drawn over the one
// before. Where the sides swap (the body coming round a turn, bent back
// on itself tighter than it is thick) no piece is cut straight across
// and none is twisted round the bend: each piece lies along its own
// points only (the way it runs at its ends read off them, not off the
// other piece's) and ends at the swap in a rounded end (a half circle
// as wide as the strip there, CAP_STEPS steps round, its picture's
// column there drawn round it) pointing on the way it ran; the two
// rounded ends round the bend between them. Each of its crosses is laid
// in PIECE_ROWS rows (half of them either side of its spine), and on a
// side drawn in round a bend its picture is not squeezed in: it lies at
// its own size as far out as that side is drawn, the rest of it (the
// see-through margin, and what of the body the fold hides) folded away
// at the edge — squeezed in, as two triangles a step, it would be torn
// into blades, and its inner side would pinch the body thin.
//
function drawPieces(own, part, q, xs, ys, count, sides, girth, uTo, shade) {
  const { sx, sy } = meetAtSwaps(own, part, xs, ys, count, sides, girth, uTo)
  let from = 0
  while (from < count && own.pts.length + (count + CAP_STEPS * 2) * (PIECE_ROWS + 1) <= STRIP_CORNERS) {
    let to = from
    while (to + 1 < count && sides[to + 1] === sides[from]) to++
    drawPiece(own, part, q, sx, sy, count, girth, sides[from], uTo, shade, from, to)
    from = to + 1
  }
}
//
// The spine a strip in pieces is laid on (own.sx, sy): its own — but
// about a swap where its body lies off its picture's middle by more than
// half its thickness (a strip with its body's bands: a newt's thin tail,
// hanging low in it), each piece's picture moved toward its back by as
// far as its body lies off, all of that at the swap and less and less
// over SWAP_EASE points from it. The body lies on its belly's side of the
// spine, and at a swap its belly's side swaps: laid as they were, the
// two pieces' bodies would part there by twice that, and there not meet.
//
function meetAtSwaps(own, part, xs, ys, count, sides, girth, uTo) {
  const { sx, sy } = own
  for (let i = 0; i < count; i++) {
    sx[i] = xs[i]
    sy[i] = ys[i]
  }
  if (!part.mids) return own
  for (let i = 1; i < count; i++) {
    if (sides[i] === sides[i - 1]) continue
    const along = uTo * i / (count - 1)
    Math.abs(midOf(part, along) - HALF) > midOf(part, along) - backOf(part, along) && easeToSwap(own, part, xs, ys, count, sides, girth, uTo, i)
  }
  return own
}
//
// The points about the swap before point `at` moved toward their pieces'
// backs (see meetAtSwaps).
//
function easeToSwap(own, part, xs, ys, count, sides, girth, uTo, at) {
  for (let i = Math.max(0, at - SWAP_EASE); i < Math.min(count, at + SWAP_EASE); i++) {
    const near = 1 - (i < at ? at - 1 - i : i - at) / SWAP_EASE
    const a = Math.max(0, i - 1)
    const b = Math.min(count - 1, i + 1)
    const tx = xs[b] - xs[a]
    const ty = ys[b] - ys[a]
    const len = Math.hypot(tx, ty) || 1
    const along = uTo * i / (count - 1)
    const drop = (midOf(part, along) - HALF) * part.h * (girth ? girth[i] : 1) * near * sides[i] / len
    own.sx[i] += ty * drop
    own.sy[i] -= tx * drop
  }
}
//
// One piece of a strip, points start..end with its top on side `up`: a
// rounded end before its first point where a piece comes before it
// (pointing back the way it runs) and after its last where one comes
// after it. A piece of one point lies the way the whole strip runs there.
//
function drawPiece(own, part, q, xs, ys, count, girth, up, uTo, shade, start, end) {
  const lo = end > start ? start : 0
  const hi = end > start ? end : count - 1
  let prev = -1
  if (start > 0) {
    const { tx, ty } = wayAt(own, xs, ys, start, lo, hi)
    for (let n = CAP_STEPS; n >= 1; n--) prev = linkRows(own, prev, capStep(own, part, q, xs, ys, start, count, girth, up, uTo, shade, -tx, -ty, n, lo, hi))
  }
  for (let i = start; i <= end; i++) prev = linkRows(own, prev, addCross(own, part, q, xs, ys, i, count, girth, up, uTo, shade, lo, hi))
  if (end >= count - 1) return
  const { tx, ty } = wayAt(own, xs, ys, end, lo, hi)
  for (let n = 1; n <= CAP_STEPS; n++) prev = linkRows(own, prev, capStep(own, part, q, xs, ys, end, count, girth, up, uTo, shade, tx, ty, n, lo, hi))
}
//
// A piece's cross (or a rounded end's step) just laid — its two edge
// corners at `at`; own.cross: its middle and the picture's row there
// (vMid), its way across, how far each side of it is drawn out (top,
// bottom) and how far off the picture's edges lie that way (upFull,
// downFull) — cut into PIECE_ROWS rows and joined row by row to the cross
// before it (`prev`, -1: none): its corners laid out from its middle, its
// picture at its own size as far as each side is drawn out, what is left
// of it folded away at the edge. Returns its first corner's index.
//
function linkRows(own, prev, at) {
  const u = own.uv[at].x
  const color = own.colors[at]
  const c = own.cross
  const side = PIECE_ROWS * HALF
  for (let r = 1; r < PIECE_ROWS; r++) {
    const n = own.pts.length
    const onTop = r < side
    const j = onTop ? side - r : r - side
    const edge = onTop ? c.upFull : c.downFull
    const shown = Math.min(1, (onTop ? c.top : c.bottom) / edge)
    const out = shown < 1 ? shown * j / (side - 1) : j / side
    const reach = edge * out * (onTop ? 1 : -1)
    own.pts.push(own.pool[n].set(c.x + c.nx * reach, c.y + c.ny * reach))
    own.uv.push(own.uvPool[n].set(u, c.vMid + ((onTop ? c.vTop : c.vBot) - c.vMid) * out))
    color && own.colors.push(copyColor(own.colorPool[n], color))
  }
  if (prev < 0) return at
  for (let r = 0; r < PIECE_ROWS; r++) {
    const a = rowCorner(prev, r)
    const b = rowCorner(prev, r + 1)
    const c = rowCorner(at, r)
    const d = rowCorner(at, r + 1)
    own.idx.push(a, b, c, b, d, c)
  }
  return at
}
function copyColor(to, from) {
  to.r = from.r
  to.g = from.g
  to.b = from.b
  return to
}
//
// The index of a piece's cross's corner `r` rows down it from its top (see
// linkRows): its two edge corners first, the ones between after them.
//
function rowCorner(at, r) {
  if (r === 0) return at
  return r === PIECE_ROWS ? at + 1 : at + 1 + r
}
//
// The way a spine runs at point i, its points lo..hi only (a unit vector,
// written to own.way).
//
function wayAt(own, xs, ys, i, lo, hi) {
  const out = own.way
  const a = Math.max(lo, i - 1)
  const b = Math.min(hi, i + 1)
  const len = Math.hypot(xs[b] - xs[a], ys[b] - ys[a]) || 1
  out.tx = (xs[b] - xs[a]) / len
  out.ty = (ys[b] - ys[a]) / len
  return out
}
//
// One step round a rounded end at point i (its top `up` side): a pair of
// corners `n` of CAP_STEPS round the half circle on the way (tx, ty) —
// the body there seen end on: a half disc about its body's middle (off
// its picture's: a newt's tail hangs low in it), as round as the body is
// thick there (a strip without its body's bands: CAP_CORE of its
// picture's height), a side drawn in round a bend there or not — its
// skin wrapped round it: the picture drawn there is the strip's own as
// far back toward its tail as the corner lies out past point i (a body's
// back, never its head again) — as far along its picture at its own size
// (its points lie a fraction of a px apart at a bend: counted by them, the
// whole of its tail was packed into the end), from its back to its belly
// there. Returns its first corner's index.
//
function capStep(own, part, q, xs, ys, i, count, girth, up, uTo, shade, tx, ty, n, lo, hi) {
  const c = crossOf(part, xs, ys, i, count, girth, up, own.cross, lo, hi)
  const angle = n / CAP_STEPS * Math.PI * HALF
  const along = uTo * i / (count - 1)
  const scale = part.h * (girth ? girth[i] : 1)
  const mid = part.mids ? midOf(part, along) : HALF
  const body = Math.max(CAP_LEAST, part.mids ? (mid - backOf(part, along)) * scale : c.full * CAP_CORE)
  const out = Math.sin(angle) * body
  const across = Math.cos(angle) * body
  const drop = (mid - HALF) * scale
  const quad = part.quad
  const wrap = Math.max(0, i - out * (count - 1) / (part.w * uTo))
  const skin = uTo * wrap / (count - 1)
  const skinMid = part.mids ? midOf(part, skin) : HALF
  const skinHalf = (part.mids ? skinMid - backOf(part, skin) : body / scale) * quad.h * q.h
  c.x = xs[i] + tx * out - c.nx * drop
  c.y = ys[i] + ty * out - c.ny * drop
  c.top = across
  c.bottom = across
  c.upFull = body
  c.downFull = body
  c.vMid = q.y + (quad.y + quad.h * skinMid) * q.h
  c.vTop = c.vMid - skinHalf
  c.vBot = c.vMid + skinHalf
  const at = own.pts.length
  const u = q.x + (quad.x + quad.w * skin) * q.w
  const high = skinHalf * Math.cos(angle)
  own.pts.push(own.pool[at].set(c.x + c.nx * across, c.y + c.ny * across), own.pool[at + 1].set(c.x - c.nx * across, c.y - c.ny * across))
  own.uv.push(own.uvPool[at].set(u, c.vMid - high), own.uvPool[at + 1].set(u, c.vMid + high))
  shade && own.colors.push(lit(own.colorPool[at], shade[i]), lit(own.colorPool[at + 1], shade[i]))
  return at
}
//
// Which side a strip's top lies on at a point when it keeps its back up:
// the side its spine runs to there — kept as it was where the spine runs
// up or down (less than SIDE_HOLD of it across), so it swaps only once
// through a turn.
//
function sideAt(xs, ys, i, count, was) {
  const a = Math.max(0, i - 1)
  const b = Math.min(count - 1, i + 1)
  const tx = xs[b] - xs[a]
  const len = Math.hypot(tx, ys[b] - ys[a]) || 1
  return Math.abs(tx) > len * SIDE_HOLD ? (tx < 0 ? -1 : 1) : was
}
function startSide(xs, count) {
  return xs[count - 1] < xs[0] ? -1 : 1
}
//
// The two corners of a strip across its spine at point i (its top `up`
// side of the spine), the picture's column there; the side on the inside
// of a bend tighter than the strip is thick drawn in to STRIP_FOLD of the
// bend's radius. Returns the first corner's index.
//
function addCross(own, part, q, xs, ys, i, count, girth, up, uTo, shade, lo = 0, hi = count - 1) {
  const { nx, ny, top, bottom } = crossOf(part, xs, ys, i, count, girth, up, own.cross, lo, hi)
  const at = own.pts.length
  const quad = part.quad
  own.cross.vTop = q.y + quad.y * q.h
  own.cross.vBot = q.y + (quad.y + quad.h) * q.h
  own.cross.vMid = (own.cross.vTop + own.cross.vBot) * HALF
  const u = q.x + (quad.x + quad.w * (own.uFrom + (uTo - own.uFrom) * i / (count - 1))) * q.w
  own.pts.push(own.pool[at].set(xs[i] + nx * top, ys[i] + ny * top), own.pool[at + 1].set(xs[i] - nx * bottom, ys[i] - ny * bottom))
  own.uv.push(own.uvPool[at].set(u, q.y + quad.y * q.h), own.uvPool[at + 1].set(u, q.y + (quad.y + quad.h) * q.h))
  shade && own.colors.push(lit(own.colorPool[at], shade[i]), lit(own.colorPool[at + 1], shade[i]))
  return at
}
//
// A strip across its spine at point i: its middle (x, y), the way its
// top side lies (nx, ny: off its own points lo..hi), how far its picture
// reaches either side (full; upFull, downFull) and how far its top and
// bottom edges lie from the spine — the side on the inside of a bend
// tighter than the strip is thick drawn in to STRIP_FOLD of the bend's
// radius (out.fold; a strip in pieces, whose picture is not squeezed in
// there, right to the bend's middle: PIECE_FOLD). A piece's end at a
// swap is drawn in as the point next to it is (drawn out to its full
// width beside its drawn-in neighbour it would fold back over it); the
// strip's own ends are not. Written to `out`.
//
function crossOf(part, xs, ys, i, count, girth, up, out, lo = 0, hi = count - 1) {
  const a = Math.max(lo, i - 1)
  const b = Math.min(hi, i + 1)
  const tx = xs[b] - xs[a]
  const ty = ys[b] - ys[a]
  const len = Math.hypot(tx, ty) || 1
  const half = part.h * HALF * (girth ? girth[i] : 1)
  out.x = xs[i]
  out.y = ys[i]
  out.nx = ty / len * up
  out.ny = -tx / len * up
  out.full = half
  out.top = half
  out.bottom = half
  out.upFull = half
  out.downFull = half
  const j = i === lo && lo > 0 ? i + 1 : (i === hi && hi < count - 1 ? i - 1 : i)
  if (j - 1 < lo || j + 1 > hi) return out
  const ax = xs[j] - xs[j - 1]
  const ay = ys[j] - ys[j - 1]
  const bx = xs[j + 1] - xs[j]
  const by = ys[j + 1] - ys[j]
  const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
  const radius = (Math.hypot(ax, ay) + Math.hypot(bx, by)) * HALF / Math.max(Math.abs(turn), 1e-4)
  const topInside = (turn > 0 ? 1 : -1) * (-ty * out.nx + tx * out.ny) > 0
  const most = radius * out.fold
  const drawnIn = Math.max(0, half - most)
  topInside ? (out.top = half - drawnIn) : (out.bottom = half - drawnIn)
  return out
}
//
// A strip corner's colour: its picture as it is, darkened by `dark`.
//
function lit(color, dark) {
  const v = Math.round(BYTE_MAX * (1 - Math.max(0, Math.min(1, dark))))
  color.r = v
  color.g = v
  color.b = v
  return color
}
//
// A leg's two parts per leg of an animal: its thigh and its shin.
//
function limbs(prefix, size, count) {
  return Array.from({ length: count }, (_, i) => [
    { name: `${prefix}Thigh${i}`, piece: `${prefix}Thigh${i}`, size, kind: KIND.LIMB },
    { name: `${prefix}Shin${i}`, piece: `${prefix}Shin${i}`, size, kind: KIND.LIMB }
  ]).flat()
}
function rooted(prefix, size, root) {
  return Array.from({ length: NEWT_LIMBS }, (_, i) => ({ name: `${prefix}${i}`, piece: `${prefix}${i}`, size, root }))
}
//
// An atlas loaded on a live k: its parts with their anchors, and what
// drawing them there reuses (newtsOnly: the newts' parts alone).
//
function loadOn(k, baked, newtsOnly) {
  k.loadSprite(SPRITE, baked.canvas, { singular: true, filter: 'linear' })
  const parts = Object.fromEntries(Object.entries(baked.parts).map(([name, part]) => [name, { ...part, anchor: k.vec2(part.ax, part.ay), anchorMirrored: k.vec2(-part.ax, part.ay) }]))
  bakedFor.set(k, { newtsOnly, parts, v: k.vec2(0, 0), far: getRGB(k, COLORS.farLeg), torn: { flesh: getRGB(k, COLORS.louseFlesh), rim: getRGB(k, COLORS.louseTorn), p: [k.vec2(0, 0), k.vec2(0, 0), k.vec2(0, 0)] }, pts: [], uv: [], idx: [], colors: [], uFrom: 0, cross: { x: 0, y: 0, nx: 0, ny: 0, full: 0, top: 0, bottom: 0, upFull: 0, downFull: 0, vTop: 0, vBot: 0, vMid: 0, fold: STRIP_FOLD }, way: { tx: 1, ty: 0 }, sx: new Float32Array(STRIP_MAX), sy: new Float32Array(STRIP_MAX), round: null, side: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX), pool: Array.from({ length: STRIP_CORNERS }, () => k.vec2(0, 0)), uvPool: Array.from({ length: STRIP_CORNERS }, () => k.vec2(0, 0)), colorPool: Array.from({ length: STRIP_CORNERS }, () => k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)) })
  return parts
}
//
// A part as baked, from the whole atlas or — on a screen that showed only
// newts so far (the ready screen, the menu's panel: bakeNewts) — from the
// newts' own: their bodies' bands are the same in both.
//
function builtPart(name) {
  return (atlas ?? newtAtlas)?.parts[name]
}
//
// The atlas of these parts (with the spots made here — the
// glow, the blood — when `spots`): every part drawn at its
// world size BAKE_OVER times finer, shelved left to right into rows; null
// before their sheets are in.
//
function build(specs, spots) {
  const items = specs.map(itemOf)
  if (items.some(item => !item)) return null
  items.push(...items.filter(item => item.jaw).flatMap(jawItems))
  spots && items.push(glowItem(), dropItem(BLOOD_PART, COLORS.blood, COLORS.bloodDark), dropItem(SAP_PART, COLORS.sap, COLORS.sapDark))
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  let x = GAP
  let y = GAP
  let row = 0
  items.forEach(item => {
    item.bw = Math.ceil(item.src.width * item.size * BAKE_OVER)
    item.bh = Math.ceil(item.src.height * item.size * BAKE_OVER)
    if (x + item.bw + GAP > ATLAS_W) {
      x = GAP
      y += row + GAP
      row = 0
    }
    item.bx = x
    item.by = y
    x += item.bw + GAP
    row = Math.max(row, item.bh)
  })
  canvas.height = y + row + GAP
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const parts = {}
  items.forEach(item => {
    ctx.drawImage(item.src, item.bx, item.by, item.bw, item.bh)
    parts[item.name] = {
      quad: { x: item.bx / canvas.width, y: item.by / canvas.height, w: item.bw / canvas.width, h: item.bh / canvas.height },
      w: item.src.width * item.size,
      h: item.src.height * item.size,
      ax: item.pivot[0] * 2 - 1,
      ay: item.pivot[1] * 2 - 1,
      axis: item.axis ?? 0,
      sole: item.sole ?? 0,
      len: item.len ?? 0,
      size: item.size,
      band: item.band ?? null,
      mids: item.mids ?? null,
      backs: item.backs ?? null,
      tailFrom: item.tailFrom ?? 0,
      solid: item.solid ?? null,
      rope: item.rope ?? null,
      pivot: { x: item.pivot[0] * item.src.width * item.size, y: item.pivot[1] * item.src.height * item.size },
      jaw: item.jaw ?? null
    }
  })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return { canvas, parts }
}
//
// One part's picture with its pivot (and, for a limb, its own axis: the
// turn and the length from its upper joint to its lower one).
//
function itemOf(spec) {
  const art = Atlas.piece(spec.piece)
  if (!art) return null
  const src = spec.hollow ? hollowOf(art, spec.hollow) : art
  const item = { name: spec.name, src, size: spec.size, pivot: spec.pivot ?? [HALF, HALF] }
  if (spec.kind === KIND.LIMB) {
    const top = middleOf(src, 't', LIMB_END)
    const low = middleOf(src, 'b', LIMB_END)
    item.pivot = [top.x / src.width, top.y / src.height]
    item.axis = Math.atan2(low.y - top.y, low.x - top.x)
    item.len = Math.hypot(low.x - top.x, low.y - top.y) * spec.size
    spec.joined && (item.band = JoinedLimb.bandOf(copyOf(src), top, low))
  }
  if (spec.root) {
    const at = middleOf(src, spec.root, ROOT_END)
    item.pivot = [at.x / src.width, at.y / src.height]
    item.sole = (solidBottom(src) - at.y) * spec.size
  }
  const bands = spec.mid ? bodyBands(src) : null
  bands && (item.mids = bands.mids)
  bands && (item.backs = bands.backs)
  bands && (item.tailFrom = bands.tailFrom)
  bands && (item.solid = bands.solid)
  spec.jaw && (item.jaw = spec.jaw)
  spec.round && (item.solid = RoundTurn.profileOf(copyOf(src).getContext('2d'), 0, 0, src.width, src.height))
  spec.rope && (item.rope = RoundTurn.ropeOf(copyOf(src).getContext('2d'), 0, 0, src.width, src.height, ...item.pivot))
  return item
}
//
// A body's jaw as a part of its own (its picture cropped to the jaw,
// turning about the hinge) and the body's picture without it.
//
function jawItems(item) {
  const { src, jaw } = item
  const w = src.width
  const h = src.height
  const open = copyOf(src)
  const openCtx = open.getContext('2d')
  openCtx.globalCompositeOperation = 'destination-out'
  openCtx.fill(jawPath(jaw, w, h))
  const alone = copyOf(src)
  const aloneCtx = alone.getContext('2d')
  aloneCtx.globalCompositeOperation = 'destination-in'
  aloneCtx.fill(jawPath(jaw, w, h))
  const x0 = Math.floor(Math.min(jaw.throat, jaw.lip[0][0]) * w)
  const y0 = Math.floor(Math.min(...jaw.lip.map(p => p[1])) * h)
  const cut = document.createElement('canvas')
  cut.width = w - x0
  cut.height = h - y0
  cut.getContext('2d').drawImage(alone, -x0, -y0)
  const hinge = jaw.lip[0]
  return [
    { name: openOf(item.name), src: open, size: item.size, pivot: [HALF, HALF], mids: item.mids, backs: item.backs, tailFrom: item.tailFrom },
    { name: jaw.name, src: cut, size: item.size, pivot: [(hinge[0] * w - x0) / cut.width, (hinge[1] * h - y0) / cut.height] }
  ]
}
//
// The jaw's outline on its body's picture: along the lip, on past the
// picture's side, down to its bottom and back to the throat.
//
function jawPath(jaw, w, h) {
  const path = new Path2D()
  jaw.lip.forEach(([u, v], i) => (i ? path.lineTo(u * w, v * h) : path.moveTo(u * w, v * h)))
  const tip = jaw.lip[jaw.lip.length - 1]
  const right = Math.max(w, tip[0] * w)
  path.lineTo(right, tip[1] * h)
  path.lineTo(right, h)
  path.lineTo(jaw.throat * w, h)
  path.closePath()
  return path
}
//
// A picture with the polygon `points` (shares of it) cut out of it.
//
function hollowOf(src, points) {
  const out = copyOf(src)
  const ctx = out.getContext('2d')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  points.forEach(([u, v]) => ctx.lineTo(u * out.width, v * out.height))
  ctx.fill()
  return out
}
function copyOf(src) {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  canvas.getContext('2d').drawImage(src, 0, 0)
  return canvas
}
//
// The middle of a strip's body and its back (its top) down each of
// MID_COLS bands across its picture (shares of its height), eased; a band
// with no body in it (the picture's very ends) takes the nearest band's —
// and the share of its length before the first band with body in it.
//
function bodyBands(src) {
  const { width: w, height: h } = src
  const data = src.getContext('2d').getImageData(0, 0, w, h).data
  const mids = new Float32Array(MID_COLS).fill(NaN)
  const backs = new Float32Array(MID_COLS).fill(NaN)
  for (let c = 0; c < MID_COLS; c++) {
    const x1 = Math.floor(c * w / MID_COLS)
    const x2 = Math.max(x1 + 1, Math.floor((c + 1) * w / MID_COLS))
    const band = solidRows(data, w, h, x1, x2, MID_ALPHA)
    band && (mids[c] = (band.top + band.bottom + 1) * HALF / h)
    band && (backs[c] = band.top / h)
  }
  const first = mids.findIndex(v => !Number.isNaN(v))
  return { mids: softened(mids), backs: softened(backs), tailFrom: Math.max(0, first) / (MID_COLS - 1), solid: solidBands(data, w, h) }
}
//
// The solid middle of a strip's body down ROUND_COLS columns of its picture
// (shares of its height): its middle and half its height — none past its
// ends, there its end's middle (see ROUND_ROWS).
//
function solidBands(data, w, h) {
  const mids = new Float32Array(ROUND_COLS).fill(NaN)
  const halves = new Float32Array(ROUND_COLS)
  for (let c = 0; c < ROUND_COLS; c++) {
    const x = Math.round(c * (w - 1) / (ROUND_COLS - 1))
    const band = solidRows(data, w, h, x, x + 1, ROUND_ALPHA)
    if (!band) continue
    mids[c] = (band.top + band.bottom + 1) * HALF / h
    halves[c] = (band.bottom + 1 - band.top) * HALF / h * ROUND_INSET
  }
  for (let c = 0; c < ROUND_COLS; c++) Number.isNaN(mids[c]) && (mids[c] = nearestSet(mids, c))
  return { mids, halves }
}
//
// A band's values over the picture's columns, gaps filled from the
// nearest column that has one, each eased with MID_SOFT columns either
// side.
//
function softened(raw) {
  for (let c = 0; c < MID_COLS; c++) Number.isNaN(raw[c]) && (raw[c] = nearestSet(raw, c))
  const out = new Float32Array(MID_COLS)
  for (let c = 0; c < MID_COLS; c++) {
    let sum = 0
    let n = 0
    for (let j = Math.max(0, c - MID_SOFT); j <= Math.min(MID_COLS - 1, c + MID_SOFT); j++) {
      sum += raw[j]
      n++
    }
    out[c] = sum / n
  }
  return out
}
//
// A band's value `u` of the way along its picture.
//
function bandAt(values, u) {
  const at = Math.max(0, Math.min(1, u)) * (values.length - 1)
  const i = Math.min(values.length - 2, Math.floor(at))
  return values[i] + (values[i + 1] - values[i]) * (at - i)
}
//
// The first and the last row with a pixel more solid than `alpha`
// between columns x1 and x2 (null: none).
//
function solidRows(data, w, h, x1, x2, alpha) {
  let top = -1
  let bottom = -1
  for (let y = 0; y < h; y++) {
    for (let x = x1; x < x2; x++) {
      if (data[(y * w + x) * RGBA + 3] <= alpha) continue
      top < 0 && (top = y)
      bottom = y
      break
    }
  }
  return top < 0 ? null : { top, bottom }
}
function nearestSet(values, at) {
  for (let d = 1; d < values.length; d++) {
    if (at - d >= 0 && !Number.isNaN(values[at - d])) return values[at - d]
    if (at + d < values.length && !Number.isNaN(values[at + d])) return values[at + d]
  }
  return HALF
}
//
// The middle of a picture's solid pixels in its outermost `share` on one
// side (t, b, l, r).
//
function middleOf(src, side, share) {
  const { width: w, height: h } = src
  const data = src.getContext('2d').getImageData(0, 0, w, h).data
  const box = solidBox(data, w, h)
  const x1 = side === 'r' ? box.x2 - (box.x2 - box.x1) * share : box.x1
  const x2 = side === 'l' ? box.x1 + (box.x2 - box.x1) * share : box.x2
  const y1 = side === 'b' ? box.y2 - (box.y2 - box.y1) * share : box.y1
  const y2 = side === 't' ? box.y1 + (box.y2 - box.y1) * share : box.y2
  let sx = 0
  let sy = 0
  let n = 0
  for (let y = Math.floor(y1); y <= y2; y++) {
    for (let x = Math.floor(x1); x <= x2; x++) {
      if (data[(y * w + x) * RGBA + 3] < SOLID_ALPHA) continue
      sx += x
      sy += y
      n++
    }
  }
  return n ? { x: sx / n, y: sy / n } : { x: w * HALF, y: h * HALF }
}
//
// The lowest solid row of a picture (its pixels SOLID_ALPHA opaque).
//
function solidBottom(src) {
  const { width: w, height: h } = src
  return solidBox(src.getContext('2d').getImageData(0, 0, w, h).data, w, h).y2
}
function solidBox(data, w, h) {
  const box = { x1: w, y1: h, x2: 0, y2: 0 }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * RGBA + 3] < SOLID_ALPHA) continue
      box.x1 = Math.min(box.x1, x)
      box.x2 = Math.max(box.x2, x)
      box.y1 = Math.min(box.y1, y)
      box.y2 = Math.max(box.y2, y)
    }
  }
  return box
}
//
// The glowing aphid's light: a soft round spot.
//
function glowItem() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GLOW_PX * BAKE_OVER
  const ctx = canvas.getContext('2d')
  const r = canvas.width * HALF
  const fade = ctx.createRadialGradient(r, r, 0, r, r, r)
  fade.addColorStop(0, COLORS.glow)
  fade.addColorStop(GLOW_CORE, `${COLORS.glow}aa`)
  fade.addColorStop(1, `${COLORS.glow}00`)
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return { name: GLOW_PART, src: canvas, size: 1 / BAKE_OVER, pivot: [HALF, HALF] }
}
//
// A drop of blood: a glossy core going dark toward its rim, soft at its
// edge.
//
function dropItem(name, core, dark) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = BLOOD_PX * BAKE_OVER
  const ctx = canvas.getContext('2d')
  const r = canvas.width * HALF
  const fade = ctx.createRadialGradient(r, r, 0, r, r, r)
  fade.addColorStop(0, core)
  fade.addColorStop(BLOOD_CORE, core)
  fade.addColorStop(1 - BLOOD_SOFT, dark)
  fade.addColorStop(1, `${dark}00`)
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return { name, src: canvas, size: 1 / BAKE_OVER, pivot: [HALF, HALF] }
}
