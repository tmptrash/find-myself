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
// as the leaves are, they now and then writhe like two snakes, never with
// a jerk — bends run up each stalk from its foot to its cap (SNAKE:
// slow waves, each its lean, its pace and how many of it the stalk holds,
// out of step with each other; the second eye's `behind` the first one's),
// the cap riding on the end of it, round as it is. Each bout of it lasts
// a while (`bout`), swelling from nothing and dying away again (`ease` s
// each), then the stalk stands as painted for a longer while (`rest`);
// each eye in its own time, the other one often joining in (`together`). On each cap a small
// pupil (PUPIL: a share of the white's radius, a glint on it) looks about
// — gliding to a new spot of the white every while, both of them now and
// then to the same side, as if something caught their eye.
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
const SNAKE = {
  waves: [{ leanDeg: 24, hz: 0.31, along: 0.6 }, { leanDeg: 13, hz: 0.47, along: 1.05 }],
  behind: 0.9,
  bout: { least: 2.6, range: 2.2 },
  rest: { least: 3.5, range: 5 },
  ease: 0.9,
  together: 0.5
}
//
// A stalk is drawn as a strip bent along its line: SNAKE_ROWS rows of it
// from its foot to its cap, the cap in one piece over the last of them.
//
const SNAKE_ROWS = 14
//
// Where a bird may sit on it: tops of letters with no leaf or mushroom over them (the picture's px).
//
const PERCHES = [[650, 332], [824, 332], [1385, 334], [1735, 246]]
const PUPIL = { r: 0.34, reach: 0.44, rest: { least: 0.8, range: 2.4 }, ease: 4, together: 0.4, glint: 0.32, glintOff: 0.35 }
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
 * @returns {Object} Title inst: k, size, w, h (view px), ox, oy (where its letters' middle lies in it)
 */
export function create(cfg) {
  const { k, size } = cfg
  const crop = loads.get(k).crop
  const scale = SCALE * size
  return {
    k,
    size,
    w: crop.cw * scale,
    h: crop.ch * scale,
    ox: ((LETTERS_X1 + LETTERS_X2) * HALF - crop.x) * scale,
    oy: (MIDDLE_Y - crop.y) * scale,
    leaves: LEAVES.map((leaf, i) => layLeaf(k, leaf, `${LEAF_SPRITE}-${i}`, crop, scale)),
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
    writhe(inst.stalks, inst.stalks[i], step)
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
  for (let i = 0; i < inst.stalks.length; i++) drawStalk(k, inst.stalks[i], left, top, opacity)
  for (let i = 0; i < inst.stalks.length; i++) drawPupil(inst, inst.stalks[i], opacity)
}

/**
 * Where a bird may sit on the title with its letters' middle at (x, y).
 * @param {Object} inst - Title inst
 * @param {number} x - The letters' middle X (view px)
 * @param {number} y - The letters' middle Y (view px)
 * @returns {Array<{x: number, y: number}>}
 */
export function perches({ size }, x, y) {
  const scale = SCALE * size
  return PERCHES.map(([px, py]) => ({ x: x + (px - (LETTERS_X1 + LETTERS_X2) * HALF) * scale, y: y + (py - MIDDLE_Y) * scale }))
}
//
// A leaf as drawn: its box in the title (view px) and the foot it turns
// about, as an anchor of that box.
//
function layLeaf(k, leaf, sprite, crop, scale) {
  const box = boxOf(leaf.edge)
  return {
    sprite,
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
    wait: Math.random() * LEAF.rest.range,
    shiver: 0,
    turn: 0,
    age: Math.random() * LEAF.rest.range
  }
}
//
// An eye on its stalk (view px): its foot in the title, the strip it is
// drawn as — a pair of corners a row, x1 / x2 off its foot's line, their
// places on its picture —, how long its stalk is up to its cap (`neck`),
// its cap's middle off its foot (across, up) and its white's radius; its
// pupil, looking straight out.
//
function layStalk(k, stalk, i, crop, scale) {
  const [bx, by, br] = stalk.ball
  const [px, py] = stalk.pivot
  const box = boxOf(stalk.edge)
  const neck = (py - by - br) * scale
  const tall = (py - box.y1) * scale
  const rows = Array.from({ length: SNAKE_ROWS + 1 }, (_, r) => neck * r / SNAKE_ROWS).concat(tall)
  return {
    sprite: `${STALK_SPRITE}-${i}`,
    x: (px - crop.x) * scale,
    y: (py - crop.y) * scale,
    x1: (box.x1 - px) * scale,
    x2: (box.x2 - px) * scale,
    neck,
    tall,
    rows,
    pts: rows.flatMap(() => [k.vec2(0, 0), k.vec2(0, 0)]),
    uv: rows.flatMap(() => [k.vec2(0, 0), k.vec2(0, 0)]),
    indices: rows.slice(1).flatMap((_, r) => [r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2]),
    cap: { x: 0, y: 0, lean: 0 },
    age: -i * SNAKE.behind,
    bout: 0,
    boutFor: 1,
    rest: Math.random() * SNAKE.rest.least,
    mate: stalk.mate,
    ballX: (bx - px) * scale,
    ballY: (py - by) * scale,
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
  leaf.age += dt
  leaf.wait -= dt
  leaf.wait <= 0 && gesture(list, leaf)
  leaf.speed += ((leaf.lean - leaf.angle) * LEAF.spring - leaf.speed * LEAF.damp) * dt
  leaf.angle += leaf.speed * dt
  leaf.shiver = Math.max(0, leaf.shiver - dt)
  leaf.turn = Math.max(0, leaf.turn - dt)
}
//
// A new thing it does of itself: another lean, perhaps with a shiver or a
// turn; its sprout's other leaf may answer a moment later, the other way.
//
function gesture(list, leaf) {
  const m = LEAF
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
// A stalk's frame: its rest run down, a new bout of writhing (its mate, if
// it rests, may join in); in a bout its waves run on.
//
function writhe(list, eye, dt) {
  if (eye.bout > 0) {
    eye.bout -= dt
    eye.age += dt
    return
  }
  eye.rest -= dt
  if (eye.rest > 0) return
  startBout(eye)
  const mate = list[eye.mate]
  mate.bout <= 0 && Math.random() < SNAKE.together && startBout(mate)
}
function startBout(eye) {
  eye.boutFor = SNAKE.bout.least + Math.random() * SNAKE.bout.range
  eye.bout = eye.boutFor
  eye.rest = SNAKE.rest.least + Math.random() * SNAKE.rest.range
}
//
// How much of its writhing a stalk does now (0 … 1): swelling as a bout
// begins, dying away as it ends, none between two.
//
function boutShare(eye) {
  const t = Math.max(0, Math.min(1, eye.bout / SNAKE.ease, (eye.boutFor - eye.bout) / SNAKE.ease))
  return t * t * (3 - 2 * t)
}
//
// A pupil's frame: every while it glides to a new spot of the white (now
// and then its mate's too, the same spot).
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
  const m = LEAF
  const breath = m.breath.depth * Math.sin(leaf.age * m.breath.pace)
  const edgeOn = m.turn.narrow * Math.sin(leaf.turn / m.turn.sec * Math.PI)
  k.drawSprite({ sprite: leaf.sprite, pos: leaf.pos, width: leaf.w * (1 + breath - edgeOn), height: leaf.h * (1 - breath * HALF), anchor: leaf.anchor, angle: leaf.angle + shiverOf(leaf), opacity, fixed: true })
}
function shiverOf(leaf) {
  const s = LEAF.shiver
  return s.deg * (leaf.shiver / s.sec) * Math.sin(leaf.shiver * s.hz * TAU)
}
//
// An eye's stalk drawn along its line as it writhes now: walked up from
// its foot a row at a time, each row square to the way the line runs
// there; past its neck straight on, its cap in one piece (eye.cap: where
// the neck ends and its lean there).
//
function drawStalk(k, eye, left, top, opacity) {
  const frame = k.getSprite(eye.sprite)?.data?.frames?.[0]
  if (!frame) return
  const q = frame.q
  const at = eye.cap
  at.x = left + eye.x
  at.y = top + eye.y
  let up = 0
  const writhing = boutShare(eye)
  eye.rows.forEach((row, r) => {
    const onCap = row > eye.neck
    if (!onCap) {
      at.lean = writhing * leanAt(eye, (up + row) * HALF / eye.neck)
      at.x += Math.sin(at.lean) * (row - up)
      at.y -= Math.cos(at.lean) * (row - up)
      up = row
    }
    placeOff(at, eye.x1, onCap ? row - eye.neck : 0, eye.pts[r * 2])
    placeOff(at, eye.x2, onCap ? row - eye.neck : 0, eye.pts[r * 2 + 1])
    const v = q.y + q.h * (1 - row / eye.tall)
    eye.uv[r * 2].x = q.x
    eye.uv[r * 2].y = v
    eye.uv[r * 2 + 1].x = q.x + q.w
    eye.uv[r * 2 + 1].y = v
  })
  k.drawPolygon({ pts: eye.pts, uv: eye.uv, indices: eye.indices, tex: frame.tex, opacity, fixed: true })
}
//
// How far a stalk's line leans off upright (rad) `share` of the way up it:
// its waves running up it, nothing of them at its foot.
//
function leanAt(eye, share) {
  let lean = 0
  for (const wave of SNAKE.waves) lean += wave.leanDeg * Math.sin(TAU * (wave.hz * eye.age - wave.along * share))
  return lean * DEG * Math.sin(Math.min(1, share) * Math.PI * HALF)
}
//
// The point `across` and `up` px off a place on a stalk's line (x, y, its
// lean there), written to `out`.
//
function placeOff(at, across, up, out) {
  const c = Math.cos(at.lean)
  const s = Math.sin(at.lean)
  out.x = at.x + across * c + up * s
  out.y = at.y + across * s - up * c
}
//
// An eye's pupil on its cap, where its stalk has turned the cap to, a
// glint on it.
//
function drawPupil(inst, eye, opacity) {
  const k = inst.k
  const reach = eye.ballR * PUPIL.reach
  const r = eye.ballR * PUPIL.r
  placeOff(eye.cap, eye.ballX, eye.ballY - eye.neck, inst.at)
  inst.at.x += eye.lookX * reach
  inst.at.y += eye.lookY * reach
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
