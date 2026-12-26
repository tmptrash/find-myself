import * as JoinedLimb from '../../../utils/joined-limb.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as RoundTurn from './cave-round-turn.js'
//
// The jumpers' parts — the grasshopper's and the fly's pieces of
// jumpers.png (cave-atlas.js) — on one atlas: laid out once per page at
// BAKE_SCALE of their sheet size (as fine as the most the game draws them
// at, on a phone too), pulled toward the cave's dark (CAVE_CFG.jumpers:
// shade, shadeAmount), grained, and loaded once per live k. Every part is
// drawn from it (one texture: all the jumpers in one batch), each turned
// and sized about a pivot of its own (drawPart), a leg's pieces as one limb
// that bends (drawLeg), or folded about a hinge
// (drawFolded: a wing, its width drawn in across its own length). A far
// part (the far side's legs, wing and feeler) is drawn farShade as light;
// a creature of its own colours sets them for its own draw (tint).
// The fly's parts (GREYED; not its wings) are baked mostly grey
// (CAVE_CFG.jumpers.flyGrey: `keep` of their colours' saturation left,
// `lift` times as light), so a fly's own tint gives them any colour, not
// only shades of the painted orange.
// A jumper turned the other way is drawn mirrored as a whole (its own
// transform), never part by part — and comes round to that way over a time of
// its own (turnRound) as a thing with a body does (cave-round-turn.js: what is ROUND here
// has the outline of its picture read for it, what is a feeler its bent line, from its root, ROPES), as it
// does to a new lie: a body whose frame springs by more than TILT_SPRING rad in a frame (onto a wall,
// off a ceiling) is drawn turning there as long. One not drawn for
// TURN_GAP s is drawn as it is.
//
const ROUND = new Set(['hopperBody', 'flyBody'])
const ROPES = {
  hopperFeeler0: { x: 121, y: 277 },
  hopperFeeler1: { x: 27, y: 293 },
  flyFeeler0: { x: 136, y: 183 },
  flyFeeler1: { x: 12, y: 186 }
}
//
// Their legs' pieces, with their joints (sheet px in the piece): p at the body's end, q at the far
// one (`from`: its picture is drawn from there on: over it a big bead is painted,
// that read as a joint); and how far past its solid px a piece is drawn (px of the atlas: its soft edge).
//
export const BONES = {
  hopperFemur: { p: { x: 38, y: 32 }, q: { x: 172, y: 146 } },
  hopperTibia: { p: { x: 92, y: 8 }, q: { x: 17, y: 210 } },
  hopperHindFoot: { p: { x: 61, y: 10 }, q: { x: 5, y: 32 } },
  hopperThigh0: { p: { x: 57, y: 10 }, q: { x: 10, y: 67 } },
  hopperShin0: { p: { x: 15, y: 5 }, q: { x: 19, y: 51 } },
  hopperFoot0: { p: { x: 68, y: 10 }, q: { x: 4, y: 39 } },
  hopperThigh1: { p: { x: 43, y: 8 }, q: { x: 9, y: 55 } },
  hopperShin1: { p: { x: 15, y: 5 }, q: { x: 19, y: 49 } },
  hopperFoot1: { p: { x: 66, y: 9 }, q: { x: 4, y: 35 } },
  flyThigh: { p: { x: 103, y: 17 }, from: { x: 58, y: 78 }, q: { x: 14, y: 140 } },
  flyShin0: { p: { x: 76, y: 9 }, q: { x: 17, y: 142 } },
  flyShin1: { p: { x: 76, y: 9 }, q: { x: 17, y: 142 } }
}
const SOFT_EDGE = 0.75
const TILT_SPRING = 0.5
const TURN_GAP = 0.2
const SPRITE = 'cave0-jumpers'
const BAKE_SCALE = 0.3
const ATLAS_W = 512
const ATLAS_GAP = 3
const GRAIN_SEED = 9480
const BYTE_MAX = 255
const DEG = 180 / Math.PI
const COLOR = CAVE_CFG.jumpers
const NAMES = [
  'hopperBody', 'hopperWing0', 'hopperWing1', 'hopperFeeler0', 'hopperFeeler1', 'hopperFemur', 'hopperTibia', 'hopperHindFoot',
  'hopperThigh0', 'hopperThigh1', 'hopperShin0', 'hopperShin1', 'hopperFoot0', 'hopperFoot1',
  'flyBody', 'flyWing', 'flyFeeler0', 'flyFeeler1', 'flyThigh', 'flyShin0', 'flyShin1'
]
const GREYED = new Set(['flyBody', 'flyFeeler0', 'flyFeeler1', 'flyThigh', 'flyShin0', 'flyShin1'])
const LUMA = [0.299, 0.587, 0.114]
const RGBA = 4
let atlas = null
const loadedFor = new WeakSet()

/**
 * The parts on this k (their atlas baked once per page, loaded once per
 * live k).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Parts inst: what drawPart, drawLeg and drawFolded draw with
 */
export function create(k) {
  atlas ??= bakeAtlas()
  loadedFor.has(k) || k.loadSprite(SPRITE, atlas.canvas, { singular: true, filter: 'linear' })
  loadedFor.add(k)
  const far = Math.round(BYTE_MAX * COLOR.farShade)
  //
  // `sprite` is the one drawSprite options object every drawPart refills
  // (Kaplay reads it in the call and keeps nothing), so a part drawn costs
  // no allocation: a creature draws dozens of parts a frame.
  //
  const sprite = { sprite: SPRITE, quad: null, width: 0, height: 0, pos: null, anchor: null, angle: 0, color: null, opacity: 1 }
  return { k, parts: atlas.parts, anchors: new Map(), v: k.vec2(0, 0), s: k.vec2(1, 1), sprite, limb: { size: 1, mirrored: false, isOpen: true, fine: 2, color: null, opacity: 1 }, near: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX), far: k.rgb(far, far, far), tintNear: null, tintFar: null, mixed: null, between: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX), seen: 1 }
}

/**
 * Tints what is drawn next (a creature of its own colours: its near and
 * its far parts' colours; null: as painted).
 * @param {Object} inst - Parts inst
 * @param {Object|null} near - Colour of its near parts
 * @param {Object|null} far - Colour of its far parts
 */
export function tint(inst, near, far) {
  inst.tintNear = near
  inst.tintFar = far
}

/**
 * Colours what is drawn next as a part of a side coming round: between its far
 * parts' colour and its near ones'.
 * @param {Object} inst - Parts inst
 * @param {number|null} share - How far it is the near one, 0 … 1 (null: near and far told apart again)
 */
export function mix(inst, share) {
  inst.mixed = share === null ? null : RoundTurn.sideColor(inst.between, inst.tintFar ?? inst.far, inst.tintNear ?? inst.near, share)
}

/**
 * The colour a near part (or what mix has set) is drawn in now.
 * @param {Object} inst - Parts inst
 * @returns {Object} Kaplay colour
 */
export function colorOf(inst) {
  return inst.mixed ?? inst.tintNear ?? inst.near
}

/**
 * Fades what is drawn next (a creature sinking out of sight).
 * @param {Object} inst - Parts inst
 * @param {number} seen - Share of its opacity (1: as painted)
 */
export function fade(inst, seen) {
  inst.seen = seen
}

/**
 * Draws a part with its pivot (sheet px in its piece) at a world point,
 * turned and sized about it.
 * @param {Object} inst - Parts inst
 * @param {string} name - Piece name
 * @param {number} x - World X of its pivot
 * @param {number} y - World Y of its pivot
 * @param {{x: number, y: number}} pivot - Pivot in the piece (sheet px)
 * @param {number} angle - Turn (degrees)
 * @param {number} sx - World px per sheet px across (positive)
 * @param {number} [sy=sx] - World px per sheet px down (positive)
 * @param {boolean} [far=false] - A far side's part (darker)
 * @param {number} [opacity=1] - Opacity
 */
export function drawPart(inst, name, x, y, pivot, angle, sx, sy = sx, far = false, opacity = 1) {
  const part = inst.parts.get(name)
  const draw = inst.sprite
  draw.quad = part.quad
  draw.width = part.w * sx
  draw.height = part.h * sy
  draw.pos = inst.v.set(x, y)
  draw.anchor = anchorOf(inst, part, pivot)
  draw.angle = angle
  draw.color = tintOf(inst, far)
  draw.opacity = opacity * inst.seen
  inst.k.drawSprite(draw)
}

/**
 * A leg's pieces as drawLeg takes them.
 * @param {Object} inst - Parts inst
 * @param {string[]} names - Its pieces from the body out (BONES)
 * @returns {Array<{quad: Object, band: Array<Object>}>}
 */
export function legOf(inst, names) {
  return names.map(name => inst.parts.get(name))
}

/**
 * Draws a leg, its pieces one limb that bends at every joint (joined-limb.js).
 * @param {Object} inst - Parts inst
 * @param {Array<Object>} pieces - Its pieces (legOf)
 * @param {Array<{x: number, y: number}>} joints - Where its joints are, one more than its pieces
 * @param {number} size - World px per sheet px across it
 * @param {boolean} isMirrored - Its pictures mirrored
 * @param {boolean} far - A far side's leg (darker)
 */
export function drawLeg(inst, pieces, joints, size, isMirrored, far) {
  const { limb } = inst
  limb.size = size
  limb.mirrored = isMirrored
  limb.color = tintOf(inst, far)
  limb.opacity = inst.seen
  JoinedLimb.onDraw(inst.k, frameOf(inst), pieces, joints, limb)
}

/**
 * Draws a part folded about a hinge: its root (sheet px in its piece) on
 * a world point, its line from root to tip turned to `angle` and drawn
 * `long` world px per sheet px along it, `across` across it (a folded
 * wing: little; spread: as long).
 * @param {Object} inst - Parts inst
 * @param {string} name - Piece name
 * @param {{x: number, y: number}} root - Its root (sheet px)
 * @param {{x: number, y: number}} tip - Its tip (sheet px)
 * @param {number} x - World X of the root
 * @param {number} y - World Y of the root
 * @param {number} angle - Where its root-to-tip line points (rad)
 * @param {number} long - World px per sheet px along that line
 * @param {number} across - World px per sheet px across it (signed: below 0 turned over)
 * @param {boolean} [far=false] - A far side's part (darker)
 * @param {number} [opacity=1] - Opacity
 */
export function drawFolded(inst, name, root, tip, x, y, angle, long, across, far = false, opacity = 1) {
  const k = inst.k
  k.pushTransform()
  k.pushTranslate(inst.v.set(x, y))
  k.pushRotate(angle * DEG)
  k.pushScale(inst.s.set(long, across))
  k.pushRotate(-Math.atan2(tip.y - root.y, tip.x - root.x) * DEG)
  drawPart(inst, name, 0, 0, root, 0, 1, 1, far, opacity)
  k.popTransform()
}

/**
 * How a jumper's turning round and over is drawn, none yet (turnRound).
 * @returns {{at: number, handed: number, turn: number, up: number, off: number, round: Object, began: boolean}}
 */
export function createTurn() {
  return { at: -Infinity, handed: 1, turn: 1, up: 0, off: 0, round: RoundTurn.create(), began: false }
}

/**
 * Follows a jumper's frame from draw to draw: how far it has come round to the way it
 * faces (`turn`, 0 … 1; `round`: cave-round-turn.js), whether it has begun to
 * in this one (`began`) and how far its picture is turned from where its frame lies (`off`, rad).
 * Turned back in the middle of it, it comes back from where it is.
 * @param {Object} turn - From createTurn, kept by the jumper
 * @param {Object} k - Kaplay instance
 * @param {Object} body - The jumper: its frame (hx, hy along it, gx, gy down into the soil)
 * @param {number} time - How long a turn takes it (s)
 */
export function turnRound(turn, k, body, time) {
  const now = k.time()
  const gap = now - turn.at
  const handed = body.hx * body.gy - body.hy * body.gx < 0 ? -1 : 1
  const up = Math.atan2(-body.gx, body.gy)
  const fresh = gap > TURN_GAP
  const share = Math.min(1, gap / time)
  const sprung = wrap(turn.up - up)
  turn.began = !fresh && handed !== turn.handed
  turn.turn = fresh ? 1 : turn.began ? 1 - turn.turn : Math.min(1, turn.turn + share)
  turn.off = fresh ? 0 : turn.off * (1 - share)
  !fresh && Math.abs(sprung) > TILT_SPRING && (turn.off = wrap(turn.off + sprung))
  turn.at = now
  turn.handed = handed
  turn.up = up
  turn.turn < 1 && RoundTurn.setTurn(turn.round, turn.turn)
}

/**
 * The atlas page as Kaplay holds it (its texture and its quad on that),
 * for what is drawn off it as a mesh of its own (a bitten body's piece:
 * cave-torn-piece.js).
 * @param {Object} inst - Parts inst
 * @returns {{tex: Object, q: {x: number, y: number, w: number, h: number}}|undefined} Undefined until the page is loaded
 */
export function frameOf(inst) {
  return inst.k.getSprite(SPRITE)?.data?.frames?.[0]
}
function tintOf(inst, far) {
  return inst.mixed ?? (far ? inst.tintFar ?? inst.far : inst.tintNear ?? inst.near)
}
//
// A pivot as Kaplay's anchor (each axis -1 … 1 over the part), made once
// per part and pivot — kept by the part and the pivot's coordinates, not
// by the pivot object: a pivot made anew for every draw (a grasshopper's
// joint balls) grew the store without end, and one pivot shared by two
// parts of different sizes (the fly's shins) got the first one's anchor.
//
function anchorOf(inst, part, pivot) {
  const byY = entryOf(entryOf(inst.anchors, part), pivot.x)
  let anchor = byY.get(pivot.y)
  anchor || byY.set(pivot.y, (anchor = inst.k.vec2(pivot.x / part.w * 2 - 1, pivot.y / part.h * 2 - 1)))
  return anchor
}
//
// An angle between -PI and PI.
//
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}
//
// The map kept under `key` in a map of maps (made the first time).
//
function entryOf(map, key) {
  let entry = map.get(key)
  entry || map.set(key, (entry = new Map()))
  return entry
}
//
// Every part on one canvas (BAKE_SCALE of its sheet size, on shelves
// ATLAS_W px wide), pulled toward the cave's dark and grained; each
// part's quad on it and its sheet size.
//
function bakeAtlas() {
  const placed = []
  let x = ATLAS_GAP
  let y = ATLAS_GAP
  let shelf = 0
  for (const name of NAMES) {
    const src = Atlas.piece(name)
    const w = Math.ceil(src.width * BAKE_SCALE)
    const h = Math.ceil(src.height * BAKE_SCALE)
    if (x + w + ATLAS_GAP > ATLAS_W) {
      x = ATLAS_GAP
      y += shelf + ATLAS_GAP
      shelf = 0
    }
    placed.push({ name, src, x, y, w, h })
    x += w + ATLAS_GAP
    shelf = Math.max(shelf, h)
  }
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  canvas.height = y + shelf + ATLAS_GAP
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  placed.forEach(p => ctx.drawImage(p.src, p.x, p.y, p.w, p.h))
  placed.forEach(p => GREYED.has(p.name) && toGrey(ctx, p))
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = COLOR.shadeAmount
  ctx.fillStyle = COLOR.shade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  const parts = new Map()
  placed.forEach(p => parts.set(p.name, {
    quad: { x: p.x / canvas.width, y: p.y / canvas.height, w: p.w / canvas.width, h: p.h / canvas.height },
    w: p.src.width,
    h: p.src.height,
    band: BONES[p.name] ? JoinedLimb.bandOf(p.src, BONES[p.name].from ?? BONES[p.name].p, BONES[p.name].q, SOFT_EDGE / BAKE_SCALE) : null,
    solid: ROUND.has(p.name) ? RoundTurn.profileOf(ctx, p.x, p.y, p.w, p.h) : null,
    rope: ROPES[p.name] ? RoundTurn.ropeOf(ctx, p.x, p.y, p.w, p.h, ROPES[p.name].x / p.src.width, ROPES[p.name].y / p.src.height) : null
  }))
  return { canvas, parts }
}
//
// A part's colours drawn mostly to grey and lifted (see GREYED).
//
function toGrey(ctx, p) {
  const img = ctx.getImageData(p.x, p.y, p.w, p.h)
  const d = img.data
  const { keep, lift } = COLOR.flyGrey
  for (let i = 0; i < d.length; i += RGBA) {
    const l = d[i] * LUMA[0] + d[i + 1] * LUMA[1] + d[i + 2] * LUMA[2]
    d[i] = (l + (d[i] - l) * keep) * lift
    d[i + 1] = (l + (d[i + 1] - l) * keep) * lift
    d[i + 2] = (l + (d[i + 2] - l) * keep) * lift
  }
  ctx.putImageData(img, p.x, p.y)
}
