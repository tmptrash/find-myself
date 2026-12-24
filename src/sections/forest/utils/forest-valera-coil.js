import { SIZE } from './forest-valera-picture.js'
import * as Unwind from './forest-valera-unwind.js'
import { along, measured, mix, pointAt } from '../../../utils/measured-way.js'

//
// Valera's tail wound round a branch (components/valera.js), as a snake or a
// chameleon holds on: a true screw round the wood, worked out in space. From the
// hips it comes down over the wood's face, goes under it, up behind it, over its
// top and down its face again, TURNS times round, coil by coil toward the trunk,
// each thinner than the last and GAP px from it; its last TIP px hang and stir.
//
// x goes along the branch, y down, z toward the viewer; `turn` is the angle round
// the wood (0 the middle of its face, a quarter on its lower edge, a half behind
// it, three quarters its top). The tail is soft: pressed to the bark it is flat, its
// edges on the bark and its middle OUT of its thickness off it, so at the wood's
// edges it stands out by just that. What is behind the wood is not drawn over
// it, only where it stands out past its edges. Wound, the tail is SLIM of its breadth (all of it at the hips, so from
// SLIM_AT of its length on) and drawn out longer than it is in the air. Its flat
// part goes over into its loose, round one within GRIP px.
//
const TAU = Math.PI * 2
const HALF = 0.5
const TURNS = 3.1
const GAP = 3
const OUT = 0.13
const GRIP = 9
const TIP = 17
const FROM = 1
const SLIM = 0.6
const SLIM_AT = 0.14
const STATIONS = 150
const ROWS = 7
const WAY_STEP = 0.5
const FITS = 6
const FIRST_LONG = 170
//
// What is not wound yet follows round the wood in a wide loose curl, LOOSE of the
// wound part's bend, drifting DRIFT px a px along the branch; the hanging tip's
// bend goes STIR either way of that, STIR_HZ times a second. Over the first
// EARLY of the hold's growth the tail goes over from hanging down to that. How it
// comes off the wood again: forest-valera-unwind.js.
//
const LOOSE = 0.5
const DRIFT = 0.12
const STIR = 0.35
const STIR_HZ = 0.35
const EARLY = 0.22
const LEAST = 0.05
//
// Its back, not its side, is what shows round the wood, its belly being on the
// bark: the one goes over into the other between these shares of the way from
// the hips to the wood's face. Drawn off the wood it shows its side again: over these
// shares (TURN_BACK) of its length gone from there. It is darker by DARK.under where it turns under
// the wood, by DARK.behind behind it, and casts a shade on the bark, moved off it by SHADE
// of its breadth there and SHADE.wide times as wide.
//
const TWIST = { from: 0.45, to: 1.05 }
const TURN_BACK = { from: 0.45, to: 0.9 }
const DARK = { under: 0.42, behind: 0.38 }
const SHADE = { x: 0.16, y: 0.12, wide: 1.15, opacity: 0.34 }
/**
 * The two branches it sits on, as painted round its spot there: every STEP px
 * from it toward the trunk (`side`: 1 to the right) the wood's upper and lower
 * edge, px from the spot. Read (topAt, bottomAt) in the body's own px, SIZE of
 * a world px each.
 */
export const WOOD = {
  LEFT_TREE: { side: 1, top: [-1, -1, -1, -1, -1, -0.5, 0, 0], bottom: [8, 8.7, 9.6, 10.2, 11.2, 12.6, 13.7, 14.2] },
  RIGHT_TREE: { side: -1, top: [3, 3, 2, 0, -1, -1, 1, 2], bottom: [14, 15, 15.6, 15, 13.4, 14, 16, 18] }
}
const WOOD_STEP = 8

/**
 * Creates the tail for the branches.
 * @param {Object} k - Kaplay instance
 * @param {Object} body - The baked body (forest-valera-picture.js load, `body`)
 * @returns {Object} Coil inst
 */
export function create(k, body) {
  const row = make => Array.from({ length: STATIONS * ROWS }, make)
  return {
    k,
    body,
    wood: null,
    way: null,
    near: 0,
    long: 0,
    unwind: Unwind.create(),
    line: Array.from({ length: STATIONS }, () => ({ x: 0, y: 0, z: 0, turn: 0, slant: 0, out: 0, held: 0, w: 0, full: 1, back: 0 })),
    front: row(() => k.vec2(0, 0)),
    above: row(() => k.vec2(0, 0)),
    below: row(() => k.vec2(0, 0)),
    shade: row(() => k.vec2(0, 0)),
    colors: row(() => k.rgb(0, 0, 0)),
    dark: k.rgb(0, 0, 0),
    clear: new Array(STATIONS * ROWS).fill(0),
    side: { uv: row(() => k.vec2(0, 0)), front: [], behind: [] },
    back: { uv: row(() => k.vec2(0, 0)), front: [], behind: [] },
    frame: null
  }
}

/**
 * Works out the way round a branch.
 * @param {Object} inst - Coil inst
 * @param {Object|null} wood - One of WOOD (null: it is not on a branch)
 * @param {number} hipsY - How high the hips are as it stands, px from the spot (up is less)
 */
export function settle(inst, wood, hipsY) {
  inst.wood = wood
  if (!wood) return
  const middle = middleAt(wood, FROM)
  inst.near = middle - hipsY
  inst.long = FIRST_LONG
  for (let i = 0; i < FITS; i++) {
    inst.way = windingWay(inst)
    inst.long = inst.way.at(-1).s + TIP
  }
}

/**
 * Lays the tail out for this frame.
 * @param {Object} inst - Coil inst
 * @param {{x: number, y: number, hold: number, time: number}} pose - The spot (world), how far it has taken hold (0 … 1), time (s)
 * @param {{x: number, y: number}} hips - Px from the spot
 * @param {Array<{x: number, y: number}>} loose - The tail as it hangs free, from the hips to its tip (px from the spot)
 * @param {number} side - Which side of its way its back is on: 1 the left hand, -1 the right
 */
export function lay(inst, pose, hips, loose, side) {
  layLine(inst, pose, hips, loose)
  layMesh(inst, pose, side)
}

/**
 * The tail begins to come off the branch.
 * @param {Object} inst - Coil inst
 */
export function letGo(inst) {
  Unwind.start(inst.unwind)
}

/**
 * Lays the tail out for this frame as it comes off the branch, the body sitting on
 * it yet or flying up from it.
 * @param {Object} inst - Coil inst
 * @param {Object} cfg
 * @param {{x: number, y: number}} cfg.spot - The place it sat at, in the body's own px
 * @param {{x: number, y: number}} cfg.hips - Px from that spot
 * @param {{x: number, y: number}} cfg.back - Which way the body goes on from the hips, away from the head (of length 1)
 * @param {number} cfg.air - How far it has gone over from standing to flying: 0 … 1
 * @param {number} cfg.slack - How far it has let go: 0 … 1
 * @param {number} cfg.time - s
 * @param {number} cfg.dt - Frame delta (s)
 * @param {number} cfg.side - Which side of its way its back is on, as in lay
 * @returns {boolean} False once it is off the wood (its last place stays in `line`)
 */
export function leave(inst, cfg) {
  const { unwind, line, way, near, body, wood } = inst
  const { spot, side, slack, time } = cfg
  const eased = Unwind.shrunk(unwind)
  const long = mix(inst.long, body.tail, eased)
  const isOn = Unwind.lay(unwind, { ...cfg, way, long, bend: endBend(way.at(-1).round, time), drift: wood.side * DRIFT })
  if (!isOn) return false
  const turned = mix(near, unwind.woodAt, smooth(slack))
  const whole = 1 - smooth((unwind.woodAt / long - TURN_BACK.from) / (TURN_BACK.to - TURN_BACK.from))
  let found = 0
  line.forEach((p, i) => {
    const u = i / (STATIONS - 1)
    const s = u * long
    found = Unwind.placeAt(unwind, s, found, p)
    p.w = body.thick * mix(slimAt(u), 1, eased)
    p.full = fullAt(inst, u)
    p.back = whole * smooth((s / turned - TWIST.from) / (TWIST.to - TWIST.from))
  })
  layMesh(inst, spot, side)
  return true
}

/**
 * Draws what of it is behind the branch.
 * @param {Object} inst - Coil inst
 */
export function onDrawBehind(inst) {
  if (!fitPicture(inst)) return
  drawMesh(inst, inst.above, 'behind')
  drawMesh(inst, inst.below, 'behind')
}

/**
 * Draws what of it is before the branch, over its shade on the bark.
 * @param {Object} inst - Coil inst
 */
export function onDraw(inst) {
  const { k, back, shade, dark, frame } = inst
  if (!fitPicture(inst)) return
  back.front.length && k.drawPolygon({ pts: shade, uv: back.uv, indices: back.front, tex: frame.tex, color: dark, opacity: SHADE.opacity })
  drawMesh(inst, inst.front, 'front')
}

/**
 * The branch's upper edge.
 * @param {Object} wood - One of WOOD
 * @param {number} x - Px from the spot toward the trunk
 * @returns {number} Px from the spot, down
 */
export function topAt(wood, x) {
  return along(wood.top, x * SIZE / WOOD_STEP / (wood.top.length - 1)) / SIZE
}
function bottomAt(wood, x) {
  return along(wood.bottom, x * SIZE / WOOD_STEP / (wood.bottom.length - 1)) / SIZE
}
function middleAt(wood, x) {
  return (topAt(wood, x) + bottomAt(wood, x)) * HALF
}
//
// Its breadth `u` of the way from the hips to the tip: of the picture's strip,
// and of the tail painted on it.
//
function slimAt(u) {
  return mix(1, SLIM, smooth(u / SLIM_AT))
}
function thickAt({ body }, u) {
  return along(body.taper, 1 - u) * slimAt(u)
}
//
// The screw from the wood's face on: points WAY_STEP px apart, each with its turn
// round the wood; `s` px from the hips.
//
function windingWay(inst) {
  const { wood, near, long } = inst
  const way = []
  let x = FROM
  let turn = 0
  for (let s = near; turn < TURNS * TAU - TAU * HALF * HALF; s += WAY_STEP) {
    const thick = thickAt(inst, s / long)
    const out = thick * OUT
    const round = (bottomAt(wood, x) - topAt(wood, x)) * HALF + out
    const drift = (thick + GAP) / TAU
    way.push({ x: wood.side * x, y: middleAt(wood, x) + round * Math.sin(turn), z: round * Math.cos(turn), turn, slant: Math.atan2(drift, round), out, round, s })
    const step = WAY_STEP / Math.hypot(round, drift)
    turn += step
    x += drift * step
  }
  return way
}
//
// The middle of the tail, station by station: wound as far as it holds, the rest
// curling loose on from there.
//
function layLine(inst, { hold, time }, hips, loose) {
  const { line, way, near, long, wood } = inst
  const held = smooth(hold)
  const wound = held * (long - TIP)
  const free = measured(loose)
  const total = mix(free.at(-1).s, long, held)
  const early = smooth(hold / EARLY)
  const step = total / (STATIONS - 1)
  const from = wayAt(inst, hips, wound)
  const bend = endBend(from.round, time)
  let { x, y, z, turn } = from
  let last = wound
  line.forEach((p, i) => {
    const u = i / (STATIONS - 1)
    const s = u * total
    if (s > wound) {
      const ds = Math.min(step, s - last)
      turn += bend * ds
      x += wood.side * DRIFT * ds
      y += Math.cos(turn) * ds
      z -= Math.sin(turn) * ds
      last = s
    }
    const at = s <= wound ? wayAt(inst, hips, s) : { x, y, z, turn, slant: from.slant, out: from.out }
    const hung = pointAt(free, u * free.at(-1).s)
    p.x = mix(hung.x, at.x, early)
    p.y = mix(hung.y, at.y, early)
    p.z = mix(way[0].z, at.z, early)
    p.turn = at.turn * early
    p.slant = at.slant
    p.out = at.out
    p.held = early * (1 - smooth((s - wound) / GRIP)) * smooth((s - near) / GRIP + 1)
    p.w = inst.body.thick * mix(1, slimAt(u), held)
    p.full = fullAt(inst, u)
    p.back = early * smooth((s / near - TWIST.from) / (TWIST.to - TWIST.from))
  })
}
//
// The bend of what is not wound, past a coil so wide.
//
function endBend(round, time) {
  return LOOSE / round * (1 + Math.sin(time * TAU * STIR_HZ) * STIR)
}
//
// How much of its picture's breadth the tail has there.
//
function fullAt({ body }, u) {
  return Math.max(LEAST, along(body.taper, 1 - u) / body.thick)
}
//
// Where the wound tail is `s` px from the hips: on its way down to the wood's
// face, or round the wood.
//
function wayAt({ way, near }, hips, s) {
  const first = way[0]
  if (s < near) return { x: mix(hips.x, first.x, s / near), y: mix(hips.y, first.y, s / near), z: first.z, turn: 0, slant: first.slant, out: first.out, round: first.round }
  return way[Math.min(way.length - 1, Math.round((s - near) / WAY_STEP))]
}
//
// The tail's skin round that line, ROWS points across it at each station, for
// each of the pictures: as it is, kept over or under the wood for what is behind
// it, and shifted for the shade.
//
function layMesh(inst, pose, side) {
  const { line, front, above, below, shade, wood, colors, clear } = inst
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(STATIONS - 1, i + 1)]
    const long = Math.max(Number.EPSILON, Math.hypot(b.x - a.x, b.y - a.y))
    const half = p.w * HALF
    const thick = p.w * p.full
    const acrossX = mix((b.y - a.y) / long, Math.cos(p.slant), p.held) * half * side
    const acrossY = mix((a.x - b.x) / long, -Math.sin(p.slant) * wood.side * Math.cos(p.turn), p.held) * half * side
    const sunk = 1 - DARK.under * Math.max(0, Math.sin(p.turn))
    const light = 255 * sunk * (p.z < 0 ? 1 - DARK.behind : 1)
    for (let n = 0; n < ROWS; n++) {
      const j = i * ROWS + n
      const v = 1 - n / (ROWS - 1) * 2
      const skin = Math.min(1, Math.abs(v) / p.full)
      const x = p.x + acrossX * v
      const y = p.y + acrossY * v - p.held * p.out * (1 - Math.sqrt(1 - skin * skin)) * Math.sin(p.turn)
      const top = topAt(wood, x * wood.side)
      const bottom = bottomAt(wood, x * wood.side)
      front[j].set(pose.x + x, pose.y + y)
      above[j].set(pose.x + x, pose.y + Math.min(y, top))
      below[j].set(pose.x + x, pose.y + Math.max(y, bottom))
      shade[j].set(pose.x + p.x + acrossX * v * SHADE.wide + SHADE.x * thick * wood.side, pose.y + Math.max(top, Math.min(bottom, y + SHADE.y * thick)))
      colors[j].r = colors[j].g = colors[j].b = light
      clear[j] = p.back
    }
  })
  sortSegments(inst)
}
//
// Which stretches are before the wood and which behind it, for the side's
// picture (where the back's does not cover it yet) and for the back's.
//
function sortSegments({ line, side, back }) {
  ;[side, back].forEach(mesh => {
    mesh.front.length = 0
    mesh.behind.length = 0
  })
  for (let i = 1; i < STATIONS; i++) {
    const where = line[i - 1].z + line[i].z >= 0 ? 'front' : 'behind'
    line[i - 1].back < 1 && pushStretch(side[where], i)
    line[i].back > 0 && pushStretch(back[where], i)
  }
}
function pushStretch(indices, i) {
  for (let n = 1; n < ROWS; n++) {
    const b = i * ROWS + n
    const a = b - ROWS
    indices.push(a - 1, a, b - 1, a, b, b - 1)
  }
}
function drawMesh({ k, side, back, colors, clear, frame }, pts, where) {
  side[where].length && k.drawPolygon({ pts, uv: side.uv, colors, indices: side[where], tex: frame.tex })
  back[where].length && k.drawPolygon({ pts, uv: back.uv, colors, opacities: clear, indices: back[where], tex: frame.tex })
}
//
// Where on the texture every point's picture lies, once it is there.
//
function fitPicture(inst) {
  const { k, body } = inst
  const frame = k.getSprite(body.tile.name)?.data?.frames?.[0]
  if (!frame || !inst.wood) return false
  if (frame === inst.frame) return true
  inst.frame = frame
  layPicture(inst.side.uv, frame.q, body.tile.quad, body.hips)
  layPicture(inst.back.uv, frame.q, body.tailBack.quad, 1)
  return true
}
function layPicture(uv, q, quad, from) {
  for (let i = 0; i < STATIONS; i++) {
    const x = q.x + (quad.x + from * (1 - i / (STATIONS - 1)) * quad.w) * q.w
    for (let n = 0; n < ROWS; n++) uv[i * ROWS + n].set(x, q.y + (quad.y + n / (ROWS - 1) * quad.h) * q.h)
  }
}
function smooth(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
