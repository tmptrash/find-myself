import { SIZE } from './forest-valera-picture.js'
import * as Unwind from './forest-valera-unwind.js'
import { along, measured, mix, pointAt } from '../../../utils/measured-way.js'
import * as MeshSink from '../../../utils/mesh-sink.js'

//
// Valera's tail wound round a branch (components/valera.js), as a snake or a
// chameleon holds on: a true screw round the wood, worked out in space, always behind it, away
// from its feet. From the hips it goes back and down over the wood's face BACK px behind them, goes under it, up behind it, over its
// top and down its face again, TURNS times round, coil by coil on away from the feet,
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
const BACK = 9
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
//
// Wound for good, only its tip stirs, and slowly: it is laid out anew once that, its hips or its spot are UNSEEN px off.
//
const UNSEEN = 0.2
const LEAST = 0.05
//
// Its back, not its side, is what shows round the wood, its belly being on the
// bark: the one goes over into the other between these shares of the way from
// the hips to the wood's face. Drawn off the wood it shows its side again: over these
// shares (TURN_BACK) of its length gone from there. It is darker by DARK.under where it turns under
// the wood, by DARK.behind behind it (what hangs loose there, off the bark in the open light, DARK.loose of
// that), and casts a shade on the bark, moved off it by SHADE
// of its breadth there and SHADE.wide times as wide.
//
const TWIST = { from: 0.45, to: 1.05 }
const TURN_BACK = { from: 0.45, to: 0.9 }
const DARK = { under: 0.42, behind: 0.38, loose: 0.3 }
const SHADE = { x: 0.16, y: 0.12, wide: 1.15, opacity: 0.34 }
//
// What is drawn of it: past the wood's upper and lower edge what is behind it, its
// shade, the tail before the wood.
//
const SHOWS = { OVER: 'over', UNDER: 'under', SHADE: 'shade', FACE: 'face' }
/**
 * The two branches it sits on, as painted to either side of its spot there: every
 * WOOD_STEP px from it (`side`: 1 to the right) the wood's upper and lower
 * edge, px from the spot. Read (topAt, bottomAt) in the body's own px, SIZE of
 * a world px each.
 */
export const WOOD = {
  LEFT_TREE: {
    left: { side: -1, top: [-1, -1, -1, -0.5, 0.5, 1, 1, 0], bottom: [8, 8, 8, 8.5, 8.7, 8.5, 6, 4] },
    right: { side: 1, top: [-1, -1, -1, -1, -1, -0.5, 0, 0], bottom: [8, 8.7, 9.6, 10.2, 11.2, 12.6, 13.7, 14.2] }
  },
  RIGHT_TREE: {
    left: { side: -1, top: [3, 3, 2, 0, -1, -1, 1, 2], bottom: [14, 15, 15.6, 15, 13.4, 14, 16, 18] },
    right: { side: 1, top: [3, 2.5, 2.5, 2.8, 3, 3, 3.2, 4], bottom: [14, 13.2, 12.8, 12.5, 11, 10.8, 9.8, 8.5] }
  }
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
    skin: { x: new Float64Array(STATIONS * ROWS), y: new Float64Array(STATIONS * ROWS), across: new Float64Array(STATIONS), light: new Float64Array(STATIONS) },
    laid: { isOn: false, x: 0, y: 0, hipsX: 0, hipsY: 0, bend: 0, side: 0, frame: null },
    behind: MeshSink.create(k),
    front: MeshSink.create(k),
    behindLook: { kept: { isNew: true } },
    frontLook: { kept: { isNew: true } },
    side: { uv: row(() => k.vec2(0, 0)) },
    back: { uv: row(() => k.vec2(0, 0)) },
    frame: null
  }
}

/**
 * The part of a branch behind it, that its tail goes round.
 * @param {Object} branch - One of WOOD
 * @param {number} facing - Which way it faces: -1 left, 1 right
 * @returns {{side: number, top: number[], bottom: number[]}}
 */
export function behind(branch, facing) {
  return facing > 0 ? branch.left : branch.right
}

/**
 * Works out the way round a branch.
 * @param {Object} inst - Coil inst
 * @param {Object|null} wood - The part of a branch it goes round (behind; null: it is not on a branch)
 * @param {number} hipsY - How high the hips are as it stands, px from the spot (up is less)
 */
export function settle(inst, wood, hipsY) {
  inst.wood = wood
  inst.laid.isOn = false
  if (!wood) return
  inst.near = Math.hypot(middleAt(wood, BACK) - hipsY, BACK)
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
  if (isLaidSo(inst, pose, hips, side)) return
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
  inst.laid.isOn = false
  layMesh(inst, spot, side)
  return true
}

/**
 * Draws what of it is behind the branch.
 * @param {Object} inst - Coil inst
 */
export function onDrawBehind(inst) {
  inst.frame && MeshSink.onDraw(inst.behind, inst.frame.tex, inst.behindLook)
}

/**
 * Draws what of it is before the branch, over its shade on the bark.
 * @param {Object} inst - Coil inst
 */
export function onDraw(inst) {
  inst.frame && MeshSink.onDraw(inst.front, inst.frame.tex, inst.frontLook)
}

/**
 * The branch's upper edge.
 * @param {Object} wood - The part of a branch it goes round (behind)
 * @param {number} x - Px from the spot along it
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
  let x = BACK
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
// Whether the tail, wound all the way, lies as it was last laid out by what can be seen; notes how it lies now if not.
//
function isLaidSo({ k, body, way, laid }, { x, y, hold, time }, hips, side) {
  const bend = endBend(way.at(-1).round, time)
  const frame = k.getSprite(body.tile.name)?.data?.frames?.[0]
  const tipOff = Math.abs(bend - laid.bend) * TIP * TIP * HALF
  const isSame = laid.isOn && hold >= 1 && laid.side === side && laid.frame === frame && tipOff < UNSEEN
  if (isSame && Math.max(Math.abs(x - laid.x), Math.abs(y - laid.y), Math.abs(hips.x - laid.hipsX), Math.abs(hips.y - laid.hipsY)) < UNSEEN) return true
  laid.isOn = hold >= 1
  laid.x = x
  laid.y = y
  laid.hipsX = hips.x
  laid.hipsY = hips.y
  laid.bend = bend
  laid.side = side
  laid.frame = frame
  return false
}
//
// The middle of the tail, station by station: wound as far as it holds, the rest
// curling loose on from there.
//
function layLine(inst, { hold, time }, hips, loose) {
  const { line, way, near, long, wood } = inst
  const held = smooth(hold)
  const wound = held * (long - TIP)
  const early = smooth(hold / EARLY)
  const free = early < 1 ? measured(loose) : null
  const total = free ? mix(free.at(-1).s, long, held) : long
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
    const isWound = s <= wound
    const at = isWound ? wayAt(inst, hips, s) : from
    const hung = free ? pointAt(free, u * free.at(-1).s) : at
    p.x = mix(hung.x, isWound ? at.x : x, early)
    p.y = mix(hung.y, isWound ? at.y : y, early)
    p.z = mix(way[0].z, isWound ? at.z : z, early)
    p.turn = (isWound ? at.turn : turn) * early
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
// Where the wound tail is `s` px from the hips: on its way back and down to the wood's
// face, or round the wood.
//
function wayAt({ way, near }, hips, s) {
  const first = way[0]
  if (s < near) return { x: mix(hips.x, first.x, smooth(s / near)), y: mix(hips.y, first.y, s / near), z: first.z, turn: 0, slant: first.slant, out: first.out, round: first.round }
  return way[Math.min(way.length - 1, Math.round((s - near) / WAY_STEP))]
}
//
// The tail's skin round that line, ROWS points across it at each station, put
// together of what shows: what is behind the wood as far as it stands out over it
// and under it, then, before the wood, its shade on the bark and the tail itself —
// each the side's picture (where the back's does not cover it yet), then the
// back's.
//
function layMesh(inst, pose, side) {
  const { behind, front } = inst
  MeshSink.clear(behind)
  MeshSink.clear(front)
  inst.behindLook.kept.isNew = true
  inst.frontLook.kept.isNew = true
  if (!fitPicture(inst)) return
  laySkin(inst, side)
  addPass(inst, behind, pose, SHOWS.OVER, false)
  addPass(inst, behind, pose, SHOWS.OVER, true)
  addPass(inst, behind, pose, SHOWS.UNDER, false)
  addPass(inst, behind, pose, SHOWS.UNDER, true)
  addPass(inst, front, pose, SHOWS.SHADE, true)
  addPass(inst, front, pose, SHOWS.FACE, false)
  addPass(inst, front, pose, SHOWS.FACE, true)
}
//
// Every point of the skin (px from the spot), and how lit each station is.
//
function laySkin({ line, wood, skin }, side) {
  for (let i = 0; i < STATIONS; i++) {
    const p = line[i]
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(STATIONS - 1, i + 1)]
    const long = Math.max(Number.EPSILON, Math.hypot(b.x - a.x, b.y - a.y))
    const half = p.w * HALF
    const acrossX = mix((b.y - a.y) / long, Math.cos(p.slant), p.held) * half * side
    const acrossY = mix((a.x - b.x) / long, -Math.sin(p.slant) * wood.side * Math.cos(p.turn), p.held) * half * side
    skin.across[i] = acrossX
    const dark = mix(DARK.loose, 1, p.held)
    skin.light[i] = 255 * (1 - DARK.under * dark * Math.max(0, Math.sin(p.turn))) * (p.z < 0 ? 1 - DARK.behind * dark : 1)
    for (let n = 0; n < ROWS; n++) {
      const v = shareAcross(n)
      const flat = Math.min(1, Math.abs(v) / p.full)
      skin.x[i * ROWS + n] = p.x + acrossX * v
      skin.y[i * ROWS + n] = p.y + acrossY * v - p.held * p.out * (1 - Math.sqrt(1 - flat * flat)) * Math.sin(p.turn)
    }
  }
}
function shareAcross(n) {
  return 1 - n / (ROWS - 1) * 2
}
//
// The stretches of one kind (SHOWS), with the back's picture or the side's.
//
function addPass(inst, mesh, pose, kind, isBack) {
  const { line } = inst
  const isBehind = kind === SHOWS.OVER || kind === SHOWS.UNDER
  let last = -1
  for (let i = 1; i < STATIONS; i++) {
    const a = line[i - 1]
    const b = line[i]
    if (a.z + b.z < 0 !== isBehind || (isBack ? b.back <= 0 : a.back >= 1)) continue
    if (isBehind && !standsOut(inst, i - 1, kind) && !standsOut(inst, i, kind)) continue
    last === i - 1 || addRow(inst, mesh, pose, kind, isBack, i - 1)
    addRow(inst, mesh, pose, kind, isBack, i)
    MeshSink.joinRows(mesh, ROWS)
    last = i
  }
}
//
// Whether a station behind the wood shows past its edge at all.
//
function standsOut({ skin, wood }, i, kind) {
  for (let j = i * ROWS; j < (i + 1) * ROWS; j++) {
    const x = skin.x[j] * wood.side
    if (kind === SHOWS.OVER ? skin.y[j] < topAt(wood, x) : skin.y[j] > bottomAt(wood, x)) return true
  }
  return false
}
function addRow({ line, skin, wood, back, side }, mesh, pose, kind, isBack, i) {
  const { uv } = isBack ? back : side
  const p = line[i]
  const isShade = kind === SHOWS.SHADE
  const light = isShade ? 0 : skin.light[i]
  const opacity = isShade ? SHADE.opacity : isBack ? p.back : 1
  const thick = p.w * p.full
  for (let n = 0; n < ROWS; n++) {
    const j = i * ROWS + n
    let x = skin.x[j]
    let y = skin.y[j]
    if (kind !== SHOWS.FACE) {
      const top = topAt(wood, x * wood.side)
      const bottom = bottomAt(wood, x * wood.side)
      if (kind === SHOWS.OVER) y = Math.min(y, top)
      else if (kind === SHOWS.UNDER) y = Math.max(y, bottom)
      else {
        x = p.x + skin.across[i] * shareAcross(n) * SHADE.wide + SHADE.x * thick * wood.side
        y = Math.max(top, Math.min(bottom, y + SHADE.y * thick))
      }
    }
    MeshSink.addPoint(mesh, pose.x + x, pose.y + y, uv[j], light, opacity)
  }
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
