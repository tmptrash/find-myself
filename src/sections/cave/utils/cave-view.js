import { getRGB } from '../../../utils/helper.js'
import * as Lead from '../../../utils/camera-lead.js'
import * as Layout from './cave-layout.js'
import { CAVE_CFG } from '../cfg.js'
//
// Playfield window and camera of cave lesson 0. The window fills the whole
// screen; only on an axis where the screen is bigger than the world is the
// world centred with a void band beside it, and only when it is bigger on
// both axes does the window get rounded corners. The camera follows the
// hero on both axes and keeps world pixels on whole screen pixels so baked
// art and the hero outline stay crisp.
//
const CORNER_RADIUS = 20
const CORNER_SPRITE = 'cave0-corner-v1'
const CORNER_ARC_END = 1.5
//
// Camera: the hero sits just under the window's middle, the ground he walks
// on by it (lookOf), smooth follow speed, and a faster catch-up while
// falling — blended in
// with the fall speed (between FALL_SPEED_FROM and FALL_SPEED_TO) and eased
// over time, so the camera never lurches when the rate changes. On a
// screen held upright, and on a phone or a tablet held on its side, it
// also leads the running hero (camera-lead.js, as in the forest): he sits
// toward the trailing edge, more of the cave shows ahead of him — and
// there it holds him tight across (no easing after him on that axis, as
// in the forest): eased, he first drifted ahead on the screen as the
// camera fell behind, then back as the lead took over, and moved on the
// screen by a pixel this frame and none the next as the eased camera and
// he each kept to whole pixels. Coming to rest (he has stopped), the
// camera never creeps slower than MIN_PACE px/s: its last pixels go by at
// a steady beat, not ever further apart — the world stepping a pixel now
// and then at uneven gaps read as the camera jerking. Up and down it aims
// at his height smoothed (aimY): running over the ground's rises and dips
// it follows them only at GROUND_RATE a second — the camera glides on, not
// jolted up and down by every bump under him — the faster the further he
// has got from it (the rate grown by the square of that over GROUND_LAG
// px: up a long slope he never leaves the screen's middle far behind);
// off the ground (a jump, a fall) the aim keeps to him (AIR_RATE), and
// the change between the two is eased (RATE_EASE); the aim, too, never
// creeps slower than AIM_MIN_PACE px/s as it comes to him.
//
const LOOK_DOWN_FRAC = -0.02
const FOLLOW_RATE = 6
const FALL_FOLLOW_RATE = 11
const FALL_SPEED_FROM = 300
const FALL_SPEED_TO = 900
const RATE_EASE = 4
const MIN_PACE = 120
const GROUND_RATE = 1.8
const GROUND_LAG = 50
const AIR_RATE = 30
const AIM_MIN_PACE = 24
//
// Over the lake (standing or jumping on its leaves, striders and the rest)
// the camera comes down till the view reaches LAKE_VIEW_BOTTOM — a little
// under the deepest of its bed, where the trumpeter's eyes are — though
// never so far that the hero stands less than LAKE_HEAD_ROOM px under the
// view's top; a view tall enough to show the bed already is left as it is.
// How far it has come down (0 … 1) grows over LAKE_RAMP px of his way from
// LAKE_SHORE px short of a bank's tip, and eases at LAKE_EASE per s, there
// and back. None of it higher than LAKE_ABOVE px over the water, nor in
// the corridor under the lake.
//
const LAKE_VIEW_BOTTOM = 1240
const LAKE_HEAD_ROOM = 90
const LAKE_SHORE = 40
const LAKE_RAMP = 120
const LAKE_ABOVE = 400
const LAKE_EASE = 2
//
// Two things of the world the level names for a while (`pair`: the thorn
// shooters with the hero between them) are both kept in view: the camera
// stands no farther to either side than still shows PAIR_MARGIN px past each
// — midway between them where the view has no room for that —, as far as it
// has gone over to them: from PAIR_OUT px outside either all the way within
// PAIR_RAMP px of his way, eased at PAIR_EASE per s, there and back. A view
// narrower than the two are apart (a screen held upright) is left as it is.
// Held (`heldFor` > 0: they die) they are kept in view wherever he goes, however
// fast — he himself PAIR_HERO px inside it —, and a narrow view goes over to one of
// them (`lookX`).
//
const PAIR_MARGIN = 90
const PAIR_OUT = 60
const PAIR_RAMP = 180
const PAIR_EASE = 3
const PAIR_HERO = 60
const ROTATE_TR = 90
const ROTATE_BR = 180
const ROTATE_BL = 270
const cornerFor = new WeakSet()

/**
 * Computes the window rectangle for the live screen and sets up the camera.
 * @param {Object} k - Kaplay instance
 * @returns {Object} View instance
 */
export function create(k) {
  const screenW = k.width()
  const screenH = k.height()
  const { w: winW, h: winH } = sizeOn(k)
  bakeCorner(k)
  return {
    k,
    screenW,
    screenH,
    rounded: screenW > Layout.WORLD_W && screenH > Layout.WORLD_H,
    winX: Math.round((screenW - winW) / 2),
    winY: Math.round((screenH - winH) / 2),
    winW,
    winH,
    camX: winW / 2,
    camY: winH / 2,
    look: lookOf(winH),
    rate: FOLLOW_RATE,
    aimY: winH / 2,
    aimRate: AIR_RATE,
    lake: 0,
    pairDx: 0,
    ledX: 0,
    lead: Lead.create(k),
    frameRgb: getRGB(k, CAVE_CFG.colors.frame)
  }
}

/**
 * How much of the world a window of the live screen shows.
 * @param {Object} k - Kaplay instance
 * @returns {{w: number, h: number}} World px
 */
export function sizeOn(k) {
  return { w: Math.min(k.width(), Layout.WORLD_W), h: Math.min(k.height(), Layout.WORLD_H) }
}

/**
 * Snaps the camera straight onto a world point (spawn, respawn).
 * @param {Object} inst - View instance
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function snapTo(inst, x, y) {
  Lead.reset(inst.lead, x)
  inst.pairDx = 0
  inst.camX = clampX(inst, x)
  inst.aimY = y
  inst.lake = lakeShare(x, y)
  inst.camY = clampY(inst, overLake(inst, y + inst.look, y))
  apply(inst)
}

/**
 * How far under the hero (world px) the camera centres for a window this
 * tall (see LOOK_DOWN_FRAC; negative: over him).
 * @param {number} h - Window height (world px)
 * @returns {number}
 */
export function lookOf(h) {
  return h * LOOK_DOWN_FRAC
}

/**
 * Smoothly follows a world point; faster while it falls, its height
 * smoothed while it runs on the ground (see GROUND_RATE), lower over the
 * lake (see LAKE_VIEW_BOTTOM).
 * @param {Object} inst - View instance
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} vy - Vertical speed (px/s)
 * @param {boolean} [grounded=false] - Whether it stands or runs on the ground
 * @param {{x1: number, x2: number, heldFor: number, lookX: number}|null} [pair=null] - Two things to keep in view both (see PAIR_MARGIN)
 */
export function follow(inst, x, y, vy, grounded = false, pair = null) {
  const dt = inst.k.dt()
  const lag = y - inst.aimY
  const aimRate = grounded ? GROUND_RATE * (1 + (lag / GROUND_LAG) ** 2) : AIR_RATE
  inst.aimRate += (aimRate - inst.aimRate) * (1 - Math.exp(-RATE_EASE * dt))
  inst.aimY = approach(inst.aimY, y, 1 - Math.exp(-inst.aimRate * dt), dt, AIM_MIN_PACE)
  const fall = Math.max(0, Math.min(1, (vy - FALL_SPEED_FROM) / (FALL_SPEED_TO - FALL_SPEED_FROM)))
  inst.rate += (FOLLOW_RATE + (FALL_FOLLOW_RATE - FOLLOW_RATE) * fall - inst.rate) * (1 - Math.exp(-RATE_EASE * dt))
  const t = 1 - Math.exp(-inst.rate * dt)
  const ledX = clampX(inst, x + Lead.update(inst.lead, inst.k, x, inst.winW))
  const leads = Lead.leads(inst.lead)
  leads && Lead.settle(inst.lead, x, ledX)
  if (pair?.heldFor > 0) inst.pairDx -= ledX - inst.ledX
  inst.ledX = ledX
  inst.pairDx += (toPair(inst, x, ledX, pair) - inst.pairDx) * (1 - Math.exp(-PAIR_EASE * dt))
  const aimX = clampX(inst, ledX + inst.pairDx)
  inst.camX = leads ? aimX : approach(inst.camX, aimX, t, dt)
  leads || Lead.settle(inst.lead, x, inst.camX)
  inst.lake += (lakeShare(x, y) - inst.lake) * (1 - Math.exp(-LAKE_EASE * dt))
  inst.camY = approach(inst.camY, clampY(inst, overLake(inst, inst.aimY + inst.look, y)), t, dt)
  apply(inst)
}

/**
 * Visible world rectangle for culling.
 * @param {Object} inst - View instance
 * @param {Object} [out] - Rectangle to fill (reused by per-frame callers); a new one if left out
 * @returns {{left: number, top: number, right: number, bottom: number}}
 */
export function worldRect(inst, out = {}) {
  out.left = Math.round(inst.camX - inst.winW / 2)
  out.top = Math.round(inst.camY - inst.winH / 2)
  out.right = out.left + inst.winW
  out.bottom = out.top + inst.winH
  return out
}

/**
 * Size of the visible world window.
 * @param {Object} inst - View instance
 * @returns {{w: number, h: number}}
 */
export function windowSize(inst) {
  return { w: inst.winW, h: inst.winH }
}

/**
 * Screen-space void bands beside a world smaller than the screen, rounded
 * corners when it is smaller on both axes.
 * @param {Object} inst - View instance
 */
export function onDrawFrame(inst) {
  const k = inst.k
  const { winX, winY, winW, winH, screenW, screenH } = inst
  const rect = (x, y, w, h) => w > 0 && h > 0 && k.drawRect({ pos: k.vec2(x, y), width: w, height: h, color: inst.frameRgb, fixed: true })
  rect(0, 0, screenW, winY)
  rect(0, winY + winH, screenW, screenH - winY - winH)
  rect(0, winY, winX, winH)
  rect(winX + winW, winY, screenW - winX - winW, winH)
  if (!inst.rounded) return
  const r = CORNER_RADIUS
  const corner = (x, y, angle) => k.drawSprite({ sprite: CORNER_SPRITE, pos: k.vec2(x, y), angle, fixed: true })
  corner(winX - r, winY - r, 0)
  corner(winX + winW + r, winY - r, ROTATE_TR)
  corner(winX + winW + r, winY + winH + r, ROTATE_BR)
  corner(winX - r, winY + winH + r, ROTATE_BL)
}

//
// Kaplay camPos is the world point drawn at the screen centre; the window
// centre is offset from it, and the result is rounded to whole pixels.
//
function apply(inst) {
  const r = worldRect(inst)
  const camPosX = r.left - inst.winX + inst.screenW / 2
  const camPosY = r.top - inst.winY + inst.screenH / 2
  inst.k.setCamPos(camPosX, camPosY)
}
//
// One frame of the camera's (or its aim's) way toward where it aims: `t`
// of the way there, but `least` px/s at the least (MIN_PACE; never past
// it).
//
function approach(from, to, t, dt, least = MIN_PACE) {
  const d = to - from
  const step = Math.max(Math.abs(d) * t, least * dt)
  return Math.abs(d) <= step ? to : from + Math.sign(d) * step
}
//
// How far across from where it leads the camera goes to show a pair, the
// hero at x (see PAIR_MARGIN).
//
function toPair({ winW }, x, ledX, pair) {
  if (!pair) return 0
  const isHeld = pair.heldFor > 0
  if (winW < pair.x2 - pair.x1) return isHeld ? pair.lookX - ledX : 0
  const least = pair.x2 + PAIR_MARGIN - winW / 2
  const most = pair.x1 - PAIR_MARGIN + winW / 2
  const at = least > most ? (least + most) / 2 : Math.max(least, Math.min(most, ledX))
  if (isHeld) return Math.max(x + PAIR_HERO - winW / 2, Math.min(x - PAIR_HERO + winW / 2, at)) - ledX
  const share = Math.max(0, Math.min(1, (Math.min(x - pair.x1, pair.x2 - x) + PAIR_OUT) / PAIR_RAMP))
  return (at - ledX) * share * share * (3 - 2 * share)
}
//
// How much the camera comes down for the lake with the hero at a point
// (see LAKE_VIEW_BOTTOM).
//
function lakeShare(x, y) {
  const feet = y + Layout.HERO_FEET_DY
  if (feet < Layout.LAKE_SURFACE_Y - LAKE_ABOVE || feet >= Layout.PASSAGE_TOP_Y) return 0
  const past = Math.min(x - Layout.BANK_TIP_X, Layout.BANK_TIP_X2 - x) + LAKE_SHORE
  return Math.max(0, Math.min(1, past / LAKE_RAMP))
}
//
// The camera's height `at` brought down toward the lake's view by as much
// as it has come down for it (inst.lake); `y`: the hero's.
//
function overLake(inst, at, y) {
  const half = inst.winH / 2
  const low = Math.min(LAKE_VIEW_BOTTOM - half, y + half - LAKE_HEAD_ROOM)
  return at + Math.max(0, low - at) * inst.lake
}
function clampX(inst, x) {
  const half = inst.winW / 2
  return Math.max(half, Math.min(Layout.WORLD_W - half, x))
}
function clampY(inst, y) {
  const half = inst.winH / 2
  return Math.max(half, Math.min(Layout.WORLD_H - half, y))
}
//
// Square in the frame tone with a quarter-circle cut toward the window.
//
function bakeCorner(k) {
  if (cornerFor.has(k)) return
  const size = CORNER_RADIUS * 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = CAVE_CFG.colors.frame
  ctx.fillRect(0, 0, size, size)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(size, size)
  ctx.arc(size, size, CORNER_RADIUS, Math.PI, Math.PI * CORNER_ARC_END, false)
  ctx.closePath()
  ctx.fill()
  k.loadSprite(CORNER_SPRITE, canvas)
  cornerFor.add(k)
}
