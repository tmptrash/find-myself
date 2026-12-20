import { CFG } from '../cfg.js'
import { getRGB } from '../utils/helper.js'
import { loadPictureCopy } from '../sections/forest/utils/forest-picture.js'
//
// The ready screen's title, "rootward": a painted picture (title.png, the
// game loads its compact copy) — cream letters with moss, sprouts,
// mushrooms and roots hanging under them. It is drawn LETTERS_W view px
// across its letters (their cream runs from LETTERS_X1 to LETTERS_X2 px
// of the picture), placed by its letters' middle: across, the middle of
// that run; up and down, the middle of their x-height (MIDDLE_Y px of the
// picture, the round letters' cream from top to foot). What is painted
// of it lies from PAINT_TOP (the mushrooms' caps) to PAINT_FOOT (the
// roots' tips) px of the picture: ABOVE view px over the letters' middle
// and BELOW under it, at full size (a short screen draws it smaller: the
// size a create is given).
// Its sprouts' leaves live: each (LEAVES: its outline in the picture's px,
// the foot of its stalk it turns about, the leaf it shares a sprout with)
// is cut out of the picture once a live k and drawn over the rest. No wind
// moves them: each holds still a while (LEAF.rest), then of its own accord
// lifts or droops to a new lean (leanDeg), springing there a little past
// it (spring, damp), now and then with a quick shiver or turning half
// edge-on (turn); it breathes all the while (breath), and a sprout's two
// leaves sometimes move against each other, as two hands (answer).
// Its two mushrooms over the "d" (STALKS: each its outline, the foot of its
// stalk, its cap's middle and white's radius) are eyes on stalks: cut out
// as the leaves are, they hold still and jerk to a new lean far quicker
// (STALK: a stiffer spring, startled shivers more often, never turning
// edge-on nor breathing — their caps stay round), the other one now and
// then jerking back; on each cap a small pupil (PUPIL: a share of the
// white's radius, a glint on it) looks about — darting to a new spot of the
// white every while, both of them now and then to the same side, as if
// something caught their eye.
//
const URL = 'compact/title.webp'
const SPRITE = 'ready-title'
const LETTERS_W = 450
const LETTERS_X1 = 433
const LETTERS_X2 = 1751
const MIDDLE_Y = 406
const PAINT_TOP = 112
const PAINT_FOOT = 637
const SCALE = LETTERS_W / (LETTERS_X2 - LETTERS_X1)
export const ABOVE = (MIDDLE_Y - PAINT_TOP) * SCALE
export const BELOW = (PAINT_FOOT - MIDDLE_Y) * SCALE
const HALF = 0.5
const MIN_OPACITY = 0.001
const LEAF_SPRITE = 'ready-title-leaf'
const LEAF = {
  rest: { least: 0.5, range: 2.2 },
  leanDeg: 9,
  spring: 55,
  damp: 6.5,
  shiver: { share: 0.3, deg: 3.5, hz: 8, sec: 0.55 },
  turn: { share: 0.25, narrow: 0.3, sec: 0.9 },
  breath: { depth: 0.035, pace: 1.9 },
  answer: { share: 0.6, delay: 0.18 }
}
const STALK_SPRITE = 'ready-title-stalk'
const STALK = {
  rest: { least: 0.35, range: 1.8 },
  leanDeg: 8,
  spring: 170,
  damp: 11,
  shiver: { share: 0.4, deg: 4.5, hz: 11, sec: 0.35 },
  turn: { share: 0, narrow: 0, sec: 1 },
  breath: { depth: 0, pace: 1 },
  answer: { share: 0.45, delay: 0.12 }
}
const PUPIL = { r: 0.34, reach: 0.44, rest: { least: 0.35, range: 1.9 }, ease: 22, together: 0.4, glint: 0.32, glintOff: 0.35 }
const TAU = Math.PI * 2
const DEG = Math.PI / 180
const DT_MOST = 1 / 30
const LEAVES = [
  { edge: [[315, 260], [345, 243], [375, 240], [402, 248], [420, 266], [430, 282], [437, 293], [430, 301], [416, 299], [400, 309], [370, 313], [344, 306], [320, 291]], pivot: [431, 296], mate: 1 },
  { edge: [[444, 175], [466, 184], [488, 214], [489, 246], [477, 269], [456, 289], [453, 298], [441, 298], [433, 281], [418, 263], [412, 240], [414, 214], [430, 188]], pivot: [446, 299], mate: 0 },
  { edge: [[934, 118], [975, 111], [1011, 124], [1036, 149], [1049, 175], [1049, 205], [1045, 220], [1036, 218], [1019, 209], [994, 199], [973, 181], [953, 150]], pivot: [1043, 222], mate: 3 },
  { edge: [[1044, 220], [1049, 195], [1057, 174], [1071, 154], [1095, 137], [1125, 126], [1167, 132], [1162, 146], [1141, 176], [1119, 196], [1095, 209], [1070, 213], [1057, 219], [1049, 228]], pivot: [1045, 222], mate: 2 },
  { edge: [[1429, 209], [1460, 204], [1491, 207], [1521, 224], [1541, 254], [1541, 286], [1534, 299], [1523, 304], [1514, 297], [1494, 295], [1474, 286], [1459, 269], [1444, 240]], pivot: [1524, 300], mate: -1 }
]
const STALKS = [
  { edge: [[1626, 187], [1637, 178], [1645, 167], [1649, 154], [1650, 141], [1646, 127], [1639, 116], [1629, 107], [1616, 101], [1603, 99], [1590, 101], [1577, 107], [1567, 116], [1560, 127], [1556, 141], [1557, 154], [1561, 167], [1569, 178], [1580, 187], [1588, 192], [1589, 210], [1591, 240], [1595, 260], [1599, 270], [1605, 280], [1612, 290], [1620, 300], [1649, 300], [1647, 290], [1641, 280], [1634, 270], [1629, 260], [1624, 250], [1621, 240], [1620, 210], [1627, 192]], pivot: [1634, 300], ball: [1603, 145, 34], mate: 1 },
  { edge: [[1689, 238], [1697, 232], [1702, 224], [1705, 215], [1706, 205], [1703, 196], [1698, 187], [1691, 181], [1682, 176], [1672, 175], [1662, 176], [1653, 181], [1646, 187], [1641, 196], [1638, 205], [1639, 215], [1642, 224], [1647, 232], [1655, 238], [1652, 248], [1649, 262], [1647, 280], [1647, 300], [1670, 300], [1670, 280], [1671, 262], [1676, 248]], pivot: [1658, 300], ball: [1672, 209, 22], mate: 0 }
]
//
// The picture as loaded on each live engine (a fresh engine has an empty
// sprite registry): the promise of its load, then its crop.
//
const loads = new WeakMap()

/**
 * Creates the title on the loaded picture (see load): its size and the
 * place of its letters' middle in it, in view px.
 * @param {Object} cfg - Title configuration
 * @param {Object} cfg.k - Kaplay instance (the picture loaded on it)
 * @param {number} cfg.size - Its size, a share of the full one (ABOVE, BELOW)
 * @returns {Object} Title inst: k, w, h (view px), ox, oy (where its letters' middle lies in it)
 */
export function create(cfg) {
  const { k, size } = cfg
  const crop = loads.get(k).crop
  const scale = SCALE * size
  return {
    k,
    w: crop.cw * scale,
    h: crop.ch * scale,
    ox: ((LETTERS_X1 + LETTERS_X2) * HALF - crop.x) * scale,
    oy: (MIDDLE_Y - crop.y) * scale,
    leaves: LEAVES.map((leaf, i) => layLeaf(k, leaf, `${LEAF_SPRITE}-${i}`, crop, scale, LEAF)),
    stalks: STALKS.map((stalk, i) => layStalk(k, stalk, i, crop, scale)),
    pupil: getRGB(k, CFG.visual.colors.ready.titlePupil),
    glint: getRGB(k, CFG.visual.colors.ready.titleGlint),
    at: k.vec2(0, 0)
  }
}

/**
 * Loads the title's picture as a sprite of its own on this engine (once a
 * live k): a texture of its exact size (a packed one would open a whole
 * 2048² page), sampled smoothly (it is drawn scaled down).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<void>} Resolves once the sprite is loaded
 */
export function load(k) {
  if (loads.has(k)) return loads.get(k).promise
  const entry = { crop: null, promise: null }
  entry.promise = loadPictureCopy(URL).then(copy => onLoaded(k, entry, copy))
  loads.set(k, entry)
  return entry.promise
}

/**
 * Moves the leaves and the eyes on their stalks on by a frame (see the
 * header).
 * @param {Object} inst - Title inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  const step = Math.min(dt, DT_MOST)
  for (let i = 0; i < inst.leaves.length; i++) live(inst.leaves, inst.leaves[i], step)
  for (let i = 0; i < inst.stalks.length; i++) {
    live(inst.stalks, inst.stalks[i], step)
    lookAbout(inst.stalks, inst.stalks[i], step)
  }
}

/**
 * Draws the title with its letters' middle at (x, y) (screen-fixed), at
 * `opacity`.
 * @param {Object} inst - Title inst
 * @param {number} x - The letters' middle X (view px)
 * @param {number} y - The letters' middle Y (view px)
 * @param {number} opacity - Its light now (its flicker)
 */
export function onDraw(inst, x, y, opacity) {
  if (opacity <= MIN_OPACITY) return
  const k = inst.k
  const left = x - inst.ox
  const top = y - inst.oy
  k.drawSprite({ sprite: SPRITE, pos: k.vec2(left, top), width: inst.w, height: inst.h, opacity, fixed: true })
  for (let i = 0; i < inst.leaves.length; i++) drawLeaf(k, inst.leaves[i], left, top, opacity)
  for (let i = 0; i < inst.stalks.length; i++) drawLeaf(k, inst.stalks[i], left, top, opacity)
  for (let i = 0; i < inst.stalks.length; i++) drawPupil(inst, inst.stalks[i], opacity)
}
//
// A leaf as drawn: its box in the title (view px) and the foot it turns
// about, as an anchor of that box; how it moves (`motion`: LEAF, STALK).
//
function layLeaf(k, leaf, sprite, crop, scale, motion) {
  const box = boxOf(leaf.edge)
  return {
    sprite,
    motion,
    x: (leaf.pivot[0] - crop.x) * scale,
    y: (leaf.pivot[1] - crop.y) * scale,
    w: (box.x2 - box.x1) * scale,
    h: (box.y2 - box.y1) * scale,
    anchor: k.vec2((leaf.pivot[0] - box.x1) / (box.x2 - box.x1) / HALF - 1, (leaf.pivot[1] - box.y1) / (box.y2 - box.y1) / HALF - 1),
    pos: k.vec2(0, 0),
    mate: leaf.mate,
    angle: 0,
    speed: 0,
    lean: 0,
    wait: Math.random() * motion.rest.range,
    shiver: 0,
    turn: 0,
    age: Math.random() * motion.rest.range
  }
}
//
// An eye on its stalk: laid as a leaf is (STALK's motion), and its cap's
// middle off the foot it turns about, its white's radius (view px) and its
// pupil, looking straight out.
//
function layStalk(k, stalk, i, crop, scale) {
  const [bx, by, br] = stalk.ball
  return {
    ...layLeaf(k, stalk, `${STALK_SPRITE}-${i}`, crop, scale, STALK),
    ballX: (bx - stalk.pivot[0]) * scale,
    ballY: (by - stalk.pivot[1]) * scale,
    ballR: br * scale,
    lookX: 0,
    lookY: 0,
    toX: 0,
    toY: 0,
    lookIn: Math.random() * PUPIL.rest.range
  }
}
//
// One leaf's frame: its rest run down, a new gesture; its lean sprung
// toward, its shiver and turn running out.
//
function live(list, leaf, dt) {
  const m = leaf.motion
  leaf.age += dt
  leaf.wait -= dt
  leaf.wait <= 0 && gesture(list, leaf)
  leaf.speed += ((leaf.lean - leaf.angle) * m.spring - leaf.speed * m.damp) * dt
  leaf.angle += leaf.speed * dt
  leaf.shiver = Math.max(0, leaf.shiver - dt)
  leaf.turn = Math.max(0, leaf.turn - dt)
}
//
// A new thing it does of itself: another lean, perhaps with a shiver or a
// turn; its sprout's other leaf (an eye's other eye) may answer a moment
// later, the other way.
//
function gesture(list, leaf) {
  const m = leaf.motion
  leaf.wait = m.rest.least + Math.random() * m.rest.range
  leaf.lean = (Math.random() * 2 - 1) * m.leanDeg
  Math.random() < m.shiver.share && (leaf.shiver = m.shiver.sec)
  Math.random() < m.turn.share && (leaf.turn = m.turn.sec)
  const mate = list[leaf.mate]
  if (!mate || Math.random() >= m.answer.share) return
  mate.lean = -leaf.lean
  mate.wait = m.answer.delay + m.rest.least
}
//
// A pupil's frame: every while it darts to a new spot of the white (now and
// then its mate's too, the same spot), gliding there fast.
//
function lookAbout(list, eye, dt) {
  eye.lookIn -= dt
  if (eye.lookIn <= 0) {
    eye.lookIn = PUPIL.rest.least + Math.random() * PUPIL.rest.range
    const a = Math.random() * TAU
    const d = Math.sqrt(Math.random())
    eye.toX = Math.cos(a) * d
    eye.toY = Math.sin(a) * d
    const mate = list[eye.mate]
    mate && Math.random() < PUPIL.together && (mate.toX = eye.toX, mate.toY = eye.toY, mate.lookIn = eye.lookIn)
  }
  const t = 1 - Math.exp(-PUPIL.ease * dt)
  eye.lookX += (eye.toX - eye.lookX) * t
  eye.lookY += (eye.toY - eye.lookY) * t
}
function drawLeaf(k, leaf, left, top, opacity) {
  leaf.pos.x = left + leaf.x
  leaf.pos.y = top + leaf.y
  leaf.turnNow = leaf.angle + shiverOf(leaf)
  const m = leaf.motion
  const breath = m.breath.depth * Math.sin(leaf.age * m.breath.pace)
  const edgeOn = m.turn.narrow * Math.sin(leaf.turn / m.turn.sec * Math.PI)
  k.drawSprite({ sprite: leaf.sprite, pos: leaf.pos, width: leaf.w * (1 + breath - edgeOn), height: leaf.h * (1 - breath * HALF), anchor: leaf.anchor, angle: leaf.turnNow, opacity, fixed: true })
}
function shiverOf(leaf) {
  const s = leaf.motion.shiver
  return s.deg * (leaf.shiver / s.sec) * Math.sin(leaf.shiver * s.hz * TAU)
}
//
// An eye's pupil on its cap, where its stalk has turned the cap to, a
// glint on it.
//
function drawPupil(inst, eye, opacity) {
  const k = inst.k
  const a = eye.turnNow * DEG
  const reach = eye.ballR * PUPIL.reach
  const r = eye.ballR * PUPIL.r
  inst.at.x = eye.pos.x + eye.ballX * Math.cos(a) - eye.ballY * Math.sin(a) + eye.lookX * reach
  inst.at.y = eye.pos.y + eye.ballX * Math.sin(a) + eye.ballY * Math.cos(a) + eye.lookY * reach
  k.drawCircle({ pos: inst.at, radius: r, color: inst.pupil, opacity, fixed: true })
  inst.at.x -= r * PUPIL.glintOff
  inst.at.y -= r * PUPIL.glintOff
  k.drawCircle({ pos: inst.at, radius: r * PUPIL.glint, color: inst.glint, opacity, fixed: true })
}
//
// The box round an outline (the picture's px).
//
function boxOf(edge) {
  const xs = edge.map(p => p[0])
  const ys = edge.map(p => p[1])
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) }
}
//
// The picture is in: its sprite loaded, its crop kept (a picture that
// failed to load is an error the scene shows, never a missing title).
//
function onLoaded(k, entry, copy) {
  if (!copy) throw new Error(`Title picture failed to load: ${URL}`)
  entry.crop = copy.compact
  //
  // The picture without its leaves, and each leaf alone: what is in a
  // leaf's outline is taken from the one and given to the other.
  //
  const rest = document.createElement('canvas')
  rest.width = copy.img.width
  rest.height = copy.img.height
  const ctx = rest.getContext('2d')
  ctx.drawImage(copy.img, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  LEAVES.forEach((leaf, i) => cutAway(k, ctx, copy, leaf, `${LEAF_SPRITE}-${i}`))
  STALKS.forEach((stalk, i) => cutAway(k, ctx, copy, stalk, `${STALK_SPRITE}-${i}`))
  k.loadSprite(SPRITE, rest, { singular: true, filter: 'linear' })
}
//
// A leaf (or an eye on its stalk) loaded as a sprite of its own and taken
// out of the rest of the picture.
//
function cutAway(k, ctx, copy, leaf, sprite) {
  k.loadSprite(sprite, cutLeaf(copy, leaf), { singular: true, filter: 'linear' })
  traceOutline(ctx, copy, leaf.edge, 0, 0)
  ctx.fill()
}
//
// A leaf on a canvas of its own box, clipped to its outline.
//
function cutLeaf(copy, leaf) {
  const box = boxOf(leaf.edge)
  const { x, y, cw, ch } = copy.compact
  const sx = copy.img.width / cw
  const sy = copy.img.height / ch
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((box.x2 - box.x1) * sx)
  canvas.height = Math.ceil((box.y2 - box.y1) * sy)
  const ctx = canvas.getContext('2d')
  traceOutline(ctx, copy, leaf.edge, (box.x1 - x) * sx, (box.y1 - y) * sy)
  ctx.clip()
  ctx.drawImage(copy.img, -(box.x1 - x) * sx, -(box.y1 - y) * sy)
  return canvas
}
//
// An outline (the original picture's px) as a path on a canvas of the
// loaded copy, shifted back by (dx, dy) of the copy's px.
//
function traceOutline(ctx, copy, edge, dx, dy) {
  const { x, y, cw, ch } = copy.compact
  ctx.beginPath()
  edge.forEach(([px, py]) => ctx.lineTo((px - x) * copy.img.width / cw - dx, (py - y) * copy.img.height / ch - dy))
  ctx.closePath()
}
