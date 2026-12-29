import { CFG } from '../../../cfg.js'
import { parseHex } from '../../../utils/helper.js'
import * as JoinedLimb from '../../../utils/joined-limb.js'
import { solveTwoBone } from '../../../utils/two-bone-ik.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Parts from '../utils/cave-jumper-parts.js'
import * as RoundTurn from '../utils/cave-round-turn.js'
import * as Surface from '../utils/cave-surface.js'
//
// The fly (jumpers.png's lower insect, cave-jumper-parts.js): a domed
// orange body with its eyes, two forked feelers, a pair of wings, three
// pairs of legs (a thigh and a shin each). It flies as a fly does: it
// hangs in the air a while (HOVER..+RANGE s; its first hover, put at its
// home, up to START_HOVER s only), trembling there (JITTER px
// at JITTER_HZ) as its spot drifts (HOVER_DRIFT px, a new drift every
// DRIFT_EVERY s), then darts off on one way to a spot DART..+RANGE px off
// in open air, the way there clear (isAir: Surface.isOpenAir, AIR_PAD px
// clear, and no water — not the lake's, nor the pool's or POOL_PAD px over
// it —, read every WAY_STEP px; back toward home once it is HOME_R px from where
// it was put; TRIES tries) — at one of three paces (PACE: up
// to `top` px/s, its `pull` a second, slowing down over `brake` px): about its own business
// slowly, taking its way up and leaving it off softly (it shot off at twice the hero's run and
// stopped dead: every move of it was a jerk) —, weaving a little either side of its way
// (WOBBLE px/s at WOBBLE_HZ) — and hangs
// there again; a dart that meets soil or takes longer than DART_MOST s
// ends where it is. After a hover it now and then (LAND_CHANCE) lands
// instead: on anything within LAND_R px of it with open air off it — the
// soil (cave-surface.js crawl runs: a top, a wall, a ceiling alike) or a
// perch the level gives (cfg.perches: the plants' and stones' spots the
// aphids sit on) —, sits LIFT sheet px off it, its legs on it, its wings
// folded back, for SIT..+RANGE s — rubbing its front legs together now
// and then (RUB_CHANCE, RUB_HZ, RUB s) — and flies off again. The spots
// it may land on are laid out by CELL px cells (every LAND_EVERY-th
// point of the runs; the perches apart), built once per page: it looks
// among the perches near it first (PERCH_SHARE of its landings: there
// are far fewer of them), else among the soil's spots — only one it can
// come in to on a clear way (to a point AIR_PAD × APPROACH off it: never
// through a platform).
// After the hero (lured, drawn) and from a fear it is quicker than he runs (LURE_PACE, FLEE_PACE). It never flies
// through him (onUpdate's body: an ellipse round him): no way it takes
// runs through it, and met on the way it slides round it. It keeps under
// a height of its own (cfg.top: no way of it, nor spot to land on,
// above). A spot of the soil it lands on only where a ray in from the
// way it comes meets the soil (APPROACH + 1 of AIR_PAD long) — never in
// the air off it.
// A hero that draws the flies (onUpdate's rest: his ellipse, its `full`
// once all of them sit on him — the level's bait: muddy and still) cuts
// its hover short (BAIT_HOVER s at the most) — off its spot too, sitting
// anywhere else —, and its next move is a landing on him — anywhere on him
// but under his feet (BAIT_ARC rad either side of straight up, BAIT_TRIES
// spots looked at), coming in through his margin — and it sits there;
// once he no longer draws them it is off at once. A hero luring it (onUpdate's
// lure: muddy, but not still yet) has it at once: up off its spot if it
// sits, its hover cut short (LURE_HOVER..+RANGE s at the most), and no
// landing anywhere while he lures it. Its darts go after him as often as
// he lures it (`pull`: the muddier, the oftener; else it goes about its
// own way, homeward when far): round over him — each to a spot
// `r`..LURE_SPREAD more px off him, on round its own way (`lureWay`) by
// LURE_TURN..+RANGE rad from the last one (`lureA`: off straight up),
// turning back at LURE_ARC rad either side of straight up (over him
// rather than under) — and it hangs there only LURE_HOVER..+RANGE s: they
// circle over him. On him, or on a plant in
// front of him (a
// perch with `front`), it is drawn over him or over those plants (overOf:
// the level's own passes) — till it is out of his margin again, or
// FRONT_LEAVE px off that perch.
// Its colours: jumpers.flyTints (one, the same for all) times its picture's, flyLight of
// it (cfg.js), its far parts farShade of that; its wings only lit.
// It fears everyone and everything (onUpdate's threats: the hero, every
// animal about — each with its own reach): anything
// within its reach sends it off at once, sitting or flying, FLEE..+RANGE
// px away from all of them together (a fly's own turn of up to
// FLEE_SPREAD rad either way); it then hangs there only FLEE_HOVER..+RANGE s
// — and off again at once if anything is still within reach.
// A bubble bursting on the mud under it (startle) only shoos it: its steam and
// drops go up, so it is felt POP.high times as far over it as beside it. It
// goes a little way aside (POP.far px, at PACE.shoo) and keeps about that place
// from then on, no farther than POP.most px from where it was put, till one
// bursts there too.
// Another fly close by is no fright: it is only eased aside, up to APART px/s (a swarm
// frightened of itself jerked about all the time).
// It darts to, and lands on, nothing within WARY times the reach of what
// it fears.
// One given a zone (cfg.zone) keeps in it: none of its ways nor spots out
// of it (outside it, back home straight off); one of a swarm (cfg.swarm)
// hardly hangs anywhere (SWARM_HOVER..+RANGE s), seldom lands (SWARM_LAND
// of its moves) and makes back toward its home once SWARM_HOME_R px off
// it: always on the wing about its home, scattering and drawn back.
// Luring them, the hero takes them along past it, as far as `lureZone`
// goes; he gone, one left out there makes its way back home by darts.
// Carried (carry: the flies on the hero lifting him), it stays where it
// sat on him as he goes, wings beating, its feet on him (with no bobbing
// of its own); let go (release) it flies off.
// Out of sight (onUpdate's seen) it lives on coarsely: every
// OFF_EVERY..+RANGE s its time so far is spent at once — a dart ends
// where it was going, a landing on its spot, a hover or a sit runs down —
// with no fear, no flight and no legs worked out; it is not drawn.
// In the air its body leans with its pull (PITCH rad at most) and turns
// to face the way it goes (once faster than FACE_SPEED that way) — round, over
// TURN_TIME s, as a thing with a body does (cave-round-turn.js: its body BROAD of its height
// broad, its legs' hips, knees and feet LEG_OUT, its wings WING_OUT and its feelers FEELER_OUT
// px out to its two sides: narrowed as one flat picture it showed a paper fly edge on); its
// legs hang under it (HANG), swinging a little; its wings buzz — each
// one's tip aimed at a point swung round its root BUZZ_HZ times a second
// up and back (WING_UP rad off its body's line, BUZZ_AMP either way) —
// slow enough to be seen beating at any frame rate (at 30 a second, 60
// frames caught them at the same two places every frame: they stood
// still) —, see-through (GHOST), a fainter one GHOST_LAG of a beat behind
// (GHOST_TRAIL): a blur trailing the beat. Its legs are solved by two-bone IK in its own frame (sheet
// px: x to its head, y toward what it stands on; UNIT world px each; all
// of it mirrored when it faces the other way); sitting, each foot rests
// where a ray from RAY_UP sheet px over its spot meets the soil (on a
// perch, the perch's own level). Drawn only near the view (VIEW_PAD px).
// Each one has a buzz of its own (`tone`: its pitch, its timbre and how
// fast it flutters, each 0 … 1 — cave-sound.js setBuzz hears them).
//
const UNIT = 0.042
const BODY = { piece: 'flyBody', origin: { x: 250, y: 228 } }
const LIFT = 75
const TINTS = CAVE_CFG.jumpers.flyTints.map(hex => parseHex(hex)).map(([r, g, b]) => ({ r, g, b }))
const LIGHT = CAVE_CFG.jumpers.flyLight
const PARTS_FAR = CAVE_CFG.jumpers.farShade
const BYTE_MAX = 255
const LURE_PACE = 1.35
const FLEE_PACE = 1.6
const PACE = {
  calm: { top: 190, pull: 4, brake: 110 },
  lured: { top: CFG.game.moveSpeed * LURE_PACE, pull: 7, brake: 150 },
  flee: { top: CFG.game.moveSpeed * FLEE_PACE, pull: 8, brake: 120 },
  shoo: { top: 260, pull: 6, brake: 80 }
}
const POP = { reach: 75, wide: 3, high: 2.6, far: [45, 90], most: 110, turn: 1.1 }
const APART = 70
const ARRIVE = 4
const HOVER = 6
const HOVER_RANGE = 8
const START_HOVER = 2
const HOVER_DRIFT = 3
const DRIFT_EVERY = 1.2
const DART = 60
const DART_RANGE = 160
const DART_MOST = 4
const WOBBLE = 26
const WOBBLE_HZ = 1.4
const TRIES = 12
const WAY_STEP = 8
const AIR_PAD = 14
const POOL_PAD = 12
const HOME_R = 300
const HOME_SPREAD = 1
const JITTER = 1
const JITTER_HZ = 3
const LAND_CHANCE = 0.6
const APPROACH = 1.5
const OFF_EVERY = 0.4
const OFF_RANGE = 0.3
const LAND_R = 320
const LAND_SAMPLES = 16
const LAND_NEAR = 3
const BAIT_ARC = 2.2
const BAIT_TRIES = 6
const BAIT_HOVER = 0.3
const SWARM_HOVER = 0.5
const SWARM_HOVER_RANGE = 1.2
const SWARM_LAND = 0.15
const SWARM_HOME_R = 150
const LAND_MOST = 6
const LAND_EVERY = 3
const PERCH_SHARE = 0.65
const CELL = 128
const CELL_KEY = 100000
const SIT = 12
const SIT_RANGE = 18
const FRONT_LEAVE = 24
const RUB_CHANCE = 0.5
const RUB_HZ = 5
const RUB = 1.2
const FLEE = 240
const FLEE_RANGE = 160
const FLEE_TAIL = 0.8
const FLEE_SPREAD = 0.9
const FLEE_NEAR = 0.4
const CORNER_TRIES = 4
const FLEE_HOVER = 0.3
const FLEE_HOVER_RANGE = 0.5
const WARY = 1.5
const LURE_SPREAD = 1
const LURE_ARC = 1.9
const LURE_HOVER = 0.1
const LURE_HOVER_RANGE = 0.3
const LURE_TURN = 0.45
const LURE_TURN_RANGE = 0.5
const PITCH = 0.35
const FACE_SPEED = 30
const TURN_TIME = 0.24
const BROAD = 0.85
const LEG_OUT = [24, 80, 95]
const TURN_LIFT = 12
const WING_OUT = { root: 22, folded: 0.15, spread: 0.75, across: -0.5 }
const FEELER_OUT = { root: 16, lean: 0.4 }
const BUZZ_HZ = 13
const BUZZ_AMP = 0.85
const WING_UP = -2.05
const GHOST = 0.75
const GHOST_TRAIL = 0.3
const GHOST_LAG = 0.15
const WING = { piece: 'flyWing', root: { x: 348, y: 40 }, tip: { x: 5, y: 130 }, scale: 0.75 }
const WING_ROOT = { x: 262, y: 24 }
const FOLD_ANGLE = Math.PI - 0.28
const FOLD_LONG = 0.62
const FOLD_ACROSS = 0.42
const FAR_WING_UP = -0.25
const FEELERS = [
  { piece: 'flyFeeler0', root: { x: 136, y: 183 }, tip: { x: 9, y: 7 }, far: true },
  { piece: 'flyFeeler1', root: { x: 12, y: 186 }, tip: { x: 141, y: 7 }, far: false }
]
const FEELER_ROOT = { x: 405, y: 92 }
const FEELER_ANGLE = -0.55
const FEELER_FAR = -0.25
const FEELER_SCALE = 0.45
//
// Legs, per pair rear to front: the hip (a point of the body's sprite),
// where its foot rests ahead of it on what it sits on, the way its knee
// bends; the thigh and the shin (pieces, their joints: p at the body's
// end, q at the far end), drawn LEG_SCALE times their size. The far
// side's legs: hips FAR_HIP off, feet FAR_LIFT over the surface, darker.
// Hanging in the air the feet hang HANG sheet px under their hips,
// HANG_BACK behind them, swinging HANG_SWING at HANG_HZ.
//
const LEGS = [
  { hip: { x: 205, y: 226 }, rest: -55, bend: 1, shin: 'flyShin0' },
  { hip: { x: 255, y: 222 }, rest: 5, bend: 1, shin: 'flyShin1' },
  { hip: { x: 305, y: 212 }, rest: 60, bend: -1, shin: 'flyShin0' }
]
const THIGH = 'flyThigh'
const LEG_SCALE = 0.6
const FAR_HIP = { x: -12, y: -14 }
const FAR_LIFT = 10
const HANG = 150
const HANG_BACK = 60
const HANG_SWING = 14
const HANG_HZ = 2.4
const RAY_UP = 50
const IK_MARGIN = 0.5
const VIEW_PAD = 60
const TAU = Math.PI * 2
const HALF = 0.5
const DEG = 180 / Math.PI
const MODE = { FLY: 'fly', LAND: 'land', SIT: 'sit', CARRY: 'carry' }
const HIPS = LEGS.map(leg => toFrame(leg.hip))
const WING_AT = toFrame(WING_ROOT)
const FEELER_AT = toFrame(FEELER_ROOT)
//
// The spots to land on by cells (landCells), laid out once for all the
// flies of a page.
//
const landIndex = { runs: null, perches: null, soil: null, perch: null }

//
// What a fly is drawn over (overOf).
//
export const OVER = { NONE: 0, HERO: 1, FRONT: 2 }

/**
 * A fly at a spot in open air (its home).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.parts - The jumpers' parts (cave-jumper-parts.js create)
 * @param {number} cfg.x - World X of its spot
 * @param {number} cfg.y - World Y of its spot
 * @param {Array<{x: number, y: number}>} cfg.perches - Spots it may land on besides the soil (one array for all the flies: the spots are indexed once)
 * @param {number} cfg.top - World Y it keeps under
 * @param {{x1: number, y1: number, x2: number, y2: number}} [cfg.zone] - The rect it keeps within (none: anywhere)
 * @param {{x1: number, y1: number, x2: number, y2: number}} [cfg.lureZone] - The wider rect it follows the hero luring it in (none: `zone`)
 * @param {boolean} [cfg.swarm=false] - One of a swarm (see SWARM_HOVER)
 * @returns {Object} Fly inst
 */
export function create(cfg) {
  const tint = TINTS[Math.floor(Math.random() * TINTS.length)]
  const light = LIGHT[0] + Math.random() * LIGHT[1]
  const far = light * PARTS_FAR
  return {
    nearColor: cfg.k.rgb(Math.min(BYTE_MAX, tint.r * light), Math.min(BYTE_MAX, tint.g * light), Math.min(BYTE_MAX, tint.b * light)),
    farColor: cfg.k.rgb(tint.r * far, tint.g * far, tint.b * far),
    wingColor: cfg.k.rgb(Math.min(BYTE_MAX, BYTE_MAX * light), Math.min(BYTE_MAX, BYTE_MAX * light), Math.min(BYTE_MAX, BYTE_MAX * light)),
    wingFarColor: cfg.k.rgb(BYTE_MAX * far, BYTE_MAX * far, BYTE_MAX * far),
    tone: { pitch: Math.random(), band: Math.random(), flap: Math.random() },
    top: cfg.top,
    body: null,
    rest: null,
    lure: null,
    lureA: (Math.random() * 2 - 1) * LURE_ARC,
    lureWay: Math.random() < HALF ? -1 : 1,
    over: OVER.NONE,
    overX: 0,
    overY: 0,
    k: cfg.k,
    parts: cfg.parts,
    legs: LEGS.map(({ shin }) => Parts.legOf(cfg.parts, [THIGH, shin])),
    home: { x: cfg.x, y: cfg.y },
    nest: { x: cfg.x, y: cfg.y },
    isShooed: false,
    runs: Surface.crawlRuns(),
    perches: cfg.perches,
    mode: MODE.FLY,
    dart: false,
    x: cfg.x,
    y: cfg.y,
    vx: 0,
    vy: 0,
    tx: cfg.x,
    ty: cfg.y,
    ax: cfg.x,
    ay: cfg.y,
    hoverFor: Math.random() * START_HOVER,
    driftIn: 0,
    dartFor: 0,
    landFor: 0,
    fleeFor: 0,
    sitFor: 0,
    rubFor: 0,
    face: Math.random() < HALF ? -1 : 1,
    turned: Parts.createTurn(),
    hx: 1,
    hy: 0,
    gx: 0,
    gy: 1,
    spot: null,
    near: [],
    threats: null,
    threatCount: 0,
    zone: cfg.zone ?? null,
    lureZone: cfg.lureZone ?? cfg.zone ?? null,
    isAway: false,
    swarm: Boolean(cfg.swarm),
    anchor: null,
    ox: 0,
    oy: 0,
    seen: false,
    lag: 0,
    offIn: Math.random() * OFF_EVERY,
    awayX: 0,
    awayY: 0,
    asideX: 0,
    asideY: 0,
    t: Math.random() * TAU,
    feet: LEGS.flatMap(() => [false, true]).map(far => ({ far, x: 0, y: 0, joints: LEG_OUT.map(() => ({ x: 0, y: 0 })), kept: JoinedLimb.createKept() })),
    joints: LEG_OUT.map(() => ({ x: 0, y: 0 })),
    p: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0 },
    q: { x: 0, y: 0 },
    knee: { x: 0, y: 0 }
  }
}

/**
 * Runs it on by a frame: its fear first, then its hovering, darts,
 * landing and sitting — out of sight, coarsely now and then.
 * @param {Object} inst - Fly inst
 * @param {number} dt - Frame time (s)
 * @param {Array<{x: number, y: number, r: number, who: Object|null}>} threats - What it fears now: each one's middle, how near it may come, and who it is (a fly is none of its own fears)
 * @param {number} count - How many of `threats` hold now (the first ones)
 * @param {boolean} seen - Whether it is near the view
 * @param {{x: number, y: number, rx: number, ry: number}|null} body - The hero's ellipse it keeps out of (null: none)
 * @param {{x: number, y: number, rx: number, ry: number, full: boolean}|null} rest - The hero drawing the flies: his own ellipse it lands on (null: he does not)
 * @param {{x: number, y: number, r: number, pull: number}|null} [lure=null] - The hero luring it after him: his middle, how near it comes (px), how often it follows (0 … 1)
 */
export function onUpdate(inst, dt, threats, count, seen, body, rest, lure = null) {
  if (inst.mode === MODE.CARRY) return carried(inst, dt)
  inst.threats = threats
  inst.threatCount = count
  inst.body = body
  inst.rest = rest
  inst.lure = lure
  inst.seen = seen
  followHero(inst)
  if (!seen) return offSight(inst, dt)
  inst.t += dt + inst.lag
  inst.lag = 0
  inst.fleeFor <= 0 && scared(inst) && flee(inst)
  baited(inst) && inst.mode === MODE.FLY && !inst.dart && (inst.hoverFor = Math.min(inst.hoverFor, BAIT_HOVER))
  lure && inst.mode === MODE.FLY && !inst.dart && (inst.hoverFor = Math.min(inst.hoverFor, LURE_HOVER + LURE_HOVER_RANGE))
  inst.mode === MODE.SIT ? sit(inst, dt) : fly(inst, dt)
}

/**
 * A bubble bursts on the mud: near by, the fly goes a little aside and stays about there (see POP).
 * @param {Object} inst - Fly inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - The bubble's radius (px)
 */
export function startle(inst, x, y, r) {
  const dx = inst.x - x
  const dy = inst.y - y
  const isBusy = inst.mode === MODE.CARRY || inst.over === OVER.HERO || inst.fleeFor > 0 || inst.lure || inst.rest
  if (!inst.seen || isBusy || inst.isShooed || Math.hypot(dx, dy / POP.high) > POP.reach + POP.wide * r) return
  const away = Math.atan2(dy, dx)
  for (let n = 0; n < TRIES; n++) {
    const a = away + (Math.random() * 2 - 1) * POP.turn * (1 + n / TRIES)
    const far = POP.far[0] + Math.random() * (POP.far[1] - POP.far[0])
    const tx = inst.x + Math.cos(a) * far
    const ty = inst.y + Math.sin(a) * far
    if (!isAir(inst, tx, ty, AIR_PAD) || wary(inst, tx, ty) || !clearWay(inst, tx, ty)) continue
    takeOff(inst)
    dartTo(inst, tx, ty)
    inst.isShooed = true
    settleBy(inst, tx, ty)
    return
  }
}

/**
 * Whether it sits on the hero now.
 * @param {Object} inst - Fly inst
 * @returns {boolean}
 */
export function isOnHero(inst) {
  return inst.mode === MODE.SIT && inst.over === OVER.HERO
}

/**
 * Lifting the hero with the others: from now on where it sits on him it
 * stays as he goes (`anchor`: his middle, moved by the level), its wings
 * beating.
 * @param {Object} inst - Fly inst
 * @param {{x: number, y: number}} anchor - The hero's middle
 */
export function carry(inst, anchor) {
  inst.mode = MODE.CARRY
  inst.anchor = anchor
  inst.ox = inst.x - anchor.x
  inst.oy = inst.y - anchor.y
  for (let i = 0; i < inst.feet.length; i++) {
    inst.feet[i].ox = inst.feet[i].x - anchor.x
    inst.feet[i].oy = inst.feet[i].y - anchor.y
  }
}

/**
 * The hero set down: it lets go of him and flies off.
 * @param {Object} inst - Fly inst
 */
export function release(inst) {
  if (inst.mode !== MODE.CARRY) return
  inst.mode = MODE.FLY
  inst.anchor = null
  inst.spot = null
  hangAt(inst, 0)
}

/**
 * What it is drawn over (OVER): the hero or the plants in front of him
 * while it sits on them, comes in to them or is just off them; else
 * nothing (the level draws it under him).
 * @param {Object} inst - Fly inst
 * @returns {number} One of OVER
 */
export function overOf(inst) {
  return inst.over
}

/**
 * Whether it is in the air near the view (buzzing).
 * @param {Object} inst - Fly inst
 * @returns {boolean}
 */
export function isFlying(inst) {
  return inst.seen && inst.mode !== MODE.SIT
}

/**
 * Whether it is near the view now (as its last update was told).
 * @param {Object} inst - Fly inst
 * @returns {boolean}
 */
export function isSeen(inst) {
  return inst.seen
}

/**
 * Draws it, near the view.
 * @param {Object} inst - Fly inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  if (inst.x < view.left - VIEW_PAD || inst.x > view.right + VIEW_PAD || inst.y < view.top - VIEW_PAD || inst.y > view.bottom + VIEW_PAD) return
  const k = inst.k
  const mirror = inst.hx * inst.gy - inst.hy * inst.gx < 0 ? -1 : 1
  const jitter = inst.mode === MODE.SIT ? 0 : Math.sin(inst.t * JITTER_HZ * TAU) * JITTER
  Parts.tint(inst.parts, inst.nearColor, inst.farColor)
  Parts.turnRound(inst.turned, k, inst, TURN_TIME)
  k.pushTransform()
  k.pushTranslate(inst.parts.v.set(inst.x, inst.y + jitter))
  k.pushRotate((Math.atan2(inst.hy, inst.hx) + inst.turned.off) * DEG)
  k.pushScale(inst.parts.s.set(UNIT, UNIT * mirror))
  inst.turned.turn < 1 ? drawTurning(inst) : drawSideOn(inst)
  k.popTransform()
  Parts.tint(inst.parts, null, null)
}
function drawSideOn(inst) {
  drawSide(inst, true)
  Parts.drawPart(inst.parts, BODY.piece, 0, 0, BODY.origin, 0, 1)
  drawSide(inst, false)
}
//
// What it carries on one of its sides: the far one behind its body, the
// near one over it.
//
function drawSide(inst, far) {
  const side = far ? 1 : 0
  far && drawFeeler(inst, FEELERS[0])
  far && drawWings(inst, true)
  for (let i = 0; i < LEGS.length; i++) drawLeg(inst, i * 2 + side)
  far || drawWings(inst, false)
  far || drawFeeler(inst, FEELERS[1])
}
//
// Turning round: what stands out to either side of it behind its middle, its round
// body, what stands before it.
//
function drawTurning(inst) {
  const { parts } = inst
  for (let i = 0; i < inst.feet.length; i++) poseLeg(inst, i)
  drawTurnedSides(inst, false)
  RoundTurn.drawRound(inst.k, Parts.frameOf(parts), parts.parts.get(BODY.piece), inst.turned.round, { x: 0, y: 0, pivot: BODY.origin, breadth: BROAD, color: Parts.colorOf(parts) })
  drawTurnedSides(inst, true)
}
function drawTurnedSides(inst, before) {
  const { parts, turned: { round } } = inst
  for (let side = -1; side <= 1; side += 2) {
    const share = RoundTurn.nearness(round, side)
    Parts.mix(parts, share)
    LEGS.forEach((leg, n) => RoundTurn.depth(round, HIPS[n].x, side * LEG_OUT[0]) > 0 === before && drawTurnedLeg(inst, n, side))
    RoundTurn.depth(round, FEELER_AT.x, side * FEELER_OUT.root) > 0 === before && drawTurnedFeeler(inst, side, share)
    RoundTurn.depth(round, -WING_OUT.root, side * WING_OUT.root) > 0 === before && drawTurnedWings(inst, side, share)
  }
  Parts.mix(parts, null)
}
function drawTurnedLeg(inst, n, side) {
  const { round } = inst.turned
  const at = RoundTurn.layLeg(round, side, (n + (side > 0 ? 0 : 1)) % 2, inst.feet[n * 2].joints, inst.feet[n * 2 + 1].joints, LEG_OUT, inst.mode === MODE.SIT ? TURN_LIFT : 0, inst.joints)
  layLeg(inst, n, at, round.c < 0, false)
}
function drawTurnedWings(inst, side, share) {
  Parts.tint(inst.parts, inst.wingColor, inst.wingFarColor)
  Parts.mix(inst.parts, share)
  const up = FAR_WING_UP * (1 - share)
  const sits = inst.mode === MODE.SIT
  sits && drawTurnedWing(inst, side, FOLD_ANGLE + up, FOLD_LONG, FOLD_ACROSS, WING_OUT.folded, 1)
  for (let ghost = 0; ghost < 2 && !sits; ghost++) drawTurnedWing(inst, side, WING_UP + up + beatOf(inst, ghost), 1, 1, WING_OUT.spread, ghost ? GHOST_TRAIL : GHOST)
  Parts.tint(inst.parts, inst.nearColor, inst.farColor)
  Parts.mix(inst.parts, share)
}
function drawTurnedWing(inst, side, angle, long, across, lean, opacity) {
  const { parts } = inst
  RoundTurn.drawPlate(inst.k, Parts.frameOf(parts), parts.parts.get(WING.piece), inst.turned.round, {
    root: WING.root,
    tip: WING.tip,
    x: WING_AT.x,
    y: WING_AT.y,
    z: side * WING_OUT.root,
    angle,
    long: WING.scale * long,
    across: WING.scale * across,
    outward: side * lean,
    slant: side * WING_OUT.across,
    color: Parts.colorOf(parts),
    opacity
  })
}
function drawTurnedFeeler(inst, side, share) {
  const { parts } = inst
  const feeler = FEELERS[share > HALF ? 1 : 0]
  RoundTurn.drawRope(inst.k, Parts.frameOf(parts), parts.parts.get(feeler.piece), inst.turned.round, {
    x: FEELER_AT.x,
    y: FEELER_AT.y,
    z: side * FEELER_OUT.root,
    angle: FEELER_ANGLE + FEELER_FAR * (1 - share) - Math.atan2(feeler.tip.y - feeler.root.y, feeler.tip.x - feeler.root.x),
    outward: side * FEELER_OUT.lean,
    size: FEELER_SCALE,
    color: Parts.colorOf(parts)
  })
}
//
// How far a beating wing is off the middle of its beat now (rad); `ghost`: the fainter
// one trailing it.
//
function beatOf(inst, ghost) {
  return Math.sin((inst.t * BUZZ_HZ - ghost * GHOST_LAG) * TAU) * BUZZ_AMP
}
//
// Whether anything it fears is within its reach of it: the way away from
// all of them, each the more the nearer (awayX, awayY); and the way aside from the flies by it (asideX, asideY).
//
function scared(inst) {
  let any = false
  inst.asideX = 0
  inst.asideY = 0
  inst.awayX = 0
  inst.awayY = 0
  for (let i = 0; i < inst.threatCount; i++) {
    const th = inst.threats[i]
    const dx = inst.x - th.x
    const dy = inst.y - th.y
    if (th.who === inst || Math.abs(dx) >= th.r || Math.abs(dy) >= th.r) continue
    const d = Math.hypot(dx, dy)
    if (d >= th.r) continue
    const w = (th.r - d) / th.r / (d || 1)
    if (th.who) {
      inst.asideX += dx * w
      inst.asideY += dy * w
      continue
    }
    inst.awayX += dx * w
    inst.awayY += dy * w
    any = true
  }
  return any
}
//
// Whether a spot lies within WARY times the reach of anything it fears.
//
function wary(inst, x, y) {
  for (let i = 0; i < inst.threatCount; i++) {
    const th = inst.threats[i]
    if (th.who !== inst && Math.hypot(th.x - x, th.y - y) < th.r * WARY) return true
  }
  return false
}
//
// Off at once, away from what frightened it (see FLEE_SPREAD): a spot
// FLEE..+RANGE px off in open air, at PACE.flee — cornered (none that
// way), FLEE_NEAR of that far any way at all, the one of TRIES × (CORNER_TRIES - 1) tries
// that keeps farthest from what it fears (a cramped corridor's ends leave few: past it, too).
//
function flee(inst) {
  const away = Math.atan2(inst.awayY, inst.awayX)
  const turn = (Math.random() * 2 - 1) * FLEE_SPREAD
  for (let n = 0; n < TRIES; n++) {
    const a = away + turn + (Math.random() - HALF) * Math.PI * (n / TRIES)
    const r = FLEE + Math.random() * FLEE_RANGE
    const x = inst.x + Math.cos(a) * r
    const y = inst.y + Math.sin(a) * r
    if (isAir(inst, x, y, AIR_PAD) && clearWay(inst, x, y)) return fleeTo(inst, x, y, r)
  }
  let best = -Infinity
  let bx = 0
  let by = 0
  let br = 0
  for (let n = TRIES; n < TRIES * CORNER_TRIES; n++) {
    const a = Math.random() * TAU
    const r = (FLEE + Math.random() * FLEE_RANGE) * FLEE_NEAR
    const x = inst.x + Math.cos(a) * r
    const y = inst.y + Math.sin(a) * r
    if (!isAir(inst, x, y, AIR_PAD) || !clearWay(inst, x, y)) continue
    const room = roomOf(inst, x, y)
    if (room <= best) continue
    best = room
    bx = x
    by = y
    br = r
  }
  best > -Infinity && fleeTo(inst, bx, by, br)
}
function fleeTo(inst, x, y, r) {
  takeOff(inst)
  dartTo(inst, x, y)
  inst.fleeFor = r / PACE.flee.top + FLEE_TAIL
}
//
// How well a straight way there keeps clear of what it fears: the room left (px) at the
// nearest of them, half-way and at its end.
//
function roomOf(inst, x, y) {
  let room = Infinity
  for (let i = 0; i < inst.threatCount; i++) {
    const th = inst.threats[i]
    if (th.who) continue
    const half = Math.hypot(th.x - (inst.x + x) * HALF, th.y - (inst.y + y) * HALF)
    room = Math.min(room, Math.min(half, Math.hypot(th.x - x, th.y - y)) - th.r)
  }
  return room
}
//
// In the air: hanging about its spot, or darting on its way, or coming
// in to land; its pose.
//
function fly(inst, dt) {
  inst.fleeFor -= dt
  inst.dartFor -= dt
  inst.landFor -= dt
  inst.dart || hover(inst, dt)
  const blocked = !steer(inst, dt)
  lean(inst)
  if (inst.mode === MODE.LAND) return landing(inst, blocked)
  inst.over !== OVER.NONE && offOver(inst) && (inst.over = OVER.NONE)
  hangLegs(inst)
  if (!inst.dart) return inst.hoverFor <= 0 && nextMove(inst)
  const arrived = Math.hypot(inst.tx - inst.x, inst.ty - inst.y) < ARRIVE
  if (!arrived && !blocked && inst.dartFor > 0) return
  hangAt(inst, hoverTime(inst))
  inst.fleeFor = 0
}
//
// How long it hangs where a dart ended: a while — but only a moment after
// a flight from a fear (then off again if need be), lured after the hero,
// and hardly at all in a swarm.
//
function hoverTime(inst) {
  if (inst.fleeFor > 0) return FLEE_HOVER + Math.random() * FLEE_HOVER_RANGE
  if (inst.lure) return LURE_HOVER + Math.random() * LURE_HOVER_RANGE
  return inst.swarm ? SWARM_HOVER + Math.random() * SWARM_HOVER_RANGE : HOVER + Math.random() * HOVER_RANGE
}
//
// Its spot on the hero (coming in to land on him, or sitting there) kept
// where it is on him as he goes — at its own angle round his ellipse as
// that lies now: its landing's end moved with it, a fly sitting there
// moved with it, feet and all (left where it sat down, it hung off him
// once he walked on, and the flies lifted him from yards away).
//
function followHero(inst) {
  const spot = inst.spot
  const r = inst.rest
  if (!spot?.hero || !r) return
  const dx = r.x + Math.cos(spot.a) * r.rx - spot.x
  const dy = r.y + Math.sin(spot.a) * r.ry - spot.y
  if (!dx && !dy) return
  spot.x += dx
  spot.y += dy
  if (inst.mode === MODE.LAND) {
    inst.tx += dx
    inst.ty += dy
    return
  }
  inst.mode === MODE.SIT && shiftSeated(inst, dx, dy)
}
function shiftSeated(inst, dx, dy) {
  inst.x += dx
  inst.y += dy
  inst.p.x += dx
  inst.p.y += dy
  for (let i = 0; i < inst.feet.length; i++) {
    inst.feet[i].x += dx
    inst.feet[i].y += dy
  }
}
//
// Whether the hero draws it now (onUpdate's rest), and there is room on
// him yet.
//
function baited(inst) {
  return Boolean(inst.rest) && !inst.rest.full
}
//
// Carried with the hero: right where it sat on him as he goes, its feet on
// him too — no bobbing of its own: every fly bobbing in its own time, a px
// up and down against his outline, they looked out of step with him.
//
function carried(inst, dt) {
  const a = inst.anchor
  inst.t += dt
  inst.x = a.x + inst.ox
  inst.y = a.y + inst.oy
  for (let i = 0; i < inst.feet.length; i++) {
    inst.feet[i].x = a.x + inst.feet[i].ox
    inst.feet[i].y = a.y + inst.feet[i].oy
  }
}
//
// Hanging in the air: its spot drifting a little now and then.
//
function hover(inst, dt) {
  inst.hoverFor -= dt
  inst.driftIn -= dt
  if (inst.driftIn > 0) return
  inst.driftIn = DRIFT_EVERY * (HALF + Math.random())
  const x = inst.ax + (Math.random() * 2 - 1) * HOVER_DRIFT
  const y = inst.ay + (Math.random() * 2 - 1) * HOVER_DRIFT
  isAir(inst, x, y, AIR_PAD * HALF) && ((inst.tx = x), (inst.ty = y))
}
//
// Whether the straight way from it to a spot runs through open air (read
// every WAY_STEP px; its own start may lie in the soil's margin, just up
// off its spot).
//
function clearWay(inst, x, y) {
  if (y < inst.top || inBody(inst, x, y)) return false
  const d = Math.hypot(x - inst.x, y - inst.y)
  for (let t = WAY_STEP; t < d; t += WAY_STEP) {
    const px = inst.x + (x - inst.x) * t / d
    const py = inst.y + (y - inst.y) * t / d
    if (!isAir(inst, px, py, AIR_PAD * HALF) || inBody(inst, px, py)) return false
  }
  return true
}
//
// Open air `pad` px clear of the soil, and no water: not the lake's, nor
// the pool's or POOL_PAD px over it — within its zone, if it has one.
//
function isAir(inst, x, y, pad) {
  return inZone(inst, x, y, pad) && Surface.isOpenAir(x, y, pad) && !Layout.isInLake(x, y) && !Layout.isInPool(x, y, POOL_PAD)
}
function inZone(inst, x, y, pad) {
  return isWithin(inst.lure || inst.isAway ? inst.lureZone : inst.zone, x, y, pad)
}
function isWithin(z, x, y, pad) {
  return !z || (x - pad >= z.x1 && x + pad <= z.x2 && y - pad >= z.y1 && y + pad <= z.y2)
}
//
// Where a ray meets the soil (null: within maxDist it does not).
//
function ray(x, y, dx, dy, maxDist) {
  return Surface.raycast(x, y, dx, dy, maxDist)
}
//
// Whether a point lies in the hero's ellipse (onUpdate's body).
//
function inBody(inst, x, y) {
  const b = inst.body
  if (!b) return false
  const u = (x - b.x) / b.rx
  const v = (y - b.y) / b.ry
  return u * u + v * v < 1
}
//
// Its home from now on at a spot, or as near that as POP.most lets it.
//
function settleBy({ home, nest }, x, y) {
  const off = Math.hypot(x - nest.x, y - nest.y)
  const share = Math.min(1, POP.most / (off || 1))
  home.x = nest.x + (x - nest.x) * share
  home.y = nest.y + (y - nest.y) * share
}
function hangAt(inst, time) {
  inst.dart = false
  inst.isShooed = false
  inst.hoverFor = time
  inst.driftIn = 0
  inst.ax = inst.x
  inst.ay = inst.y
  inst.tx = inst.x
  inst.ty = inst.y
}
function dartTo(inst, x, y) {
  inst.dart = true
  inst.tx = x
  inst.ty = y
  inst.dartFor = DART_MOST
}
//
// On toward its spot (braking, see PACE; weaving while it
// darts; slid round the hero met on the way): false where the way on runs
// out of open air into the soil's
// margin (it stops there) — but coming in to land it goes on to the soil
// it lands on, and one still in that margin (just up off its spot) goes
// on out of it.
//
function steer(inst, dt) {
  const { top, pull, brake } = paceOf(inst)
  const dx = inst.tx - inst.x
  const dy = inst.ty - inst.y
  const d = Math.hypot(dx, dy) || 1
  const want = Math.min(top, top * d / brake)
  const weave = inst.dart && inst.mode === MODE.FLY ? Math.sin(inst.t * WOBBLE_HZ * TAU) * WOBBLE * Math.min(1, d / brake) : 0
  const ease = Math.min(1, pull * dt)
  inst.vx += ((dx * want - dy * weave) / d + inst.asideX * APART - inst.vx) * ease
  inst.vy += ((dy * want + dx * weave) / d + inst.asideY * APART - inst.vy) * ease
  let nx = inst.x + inst.vx * dt
  let ny = inst.y + inst.vy * dt
  if (!(inst.over === OVER.HERO && inst.mode === MODE.LAND) && inBody(inst, nx, ny)) {
    const b = inst.body
    const u = (nx - b.x) / b.rx
    const v = (ny - b.y) / b.ry
    const len = Math.hypot(u, v) || 1
    nx = b.x + u / len * b.rx
    ny = b.y + v / len * b.ry
  }
  if (inst.mode !== MODE.LAND && !isAir(inst, nx, ny, AIR_PAD * HALF) && isAir(inst, inst.x, inst.y, AIR_PAD * HALF)) {
    inst.vx = 0
    inst.vy = 0
    return false
  }
  inst.x = nx
  inst.y = ny
  return true
}
//
// How fast it goes now (see PACE).
//
function paceOf(inst) {
  if (inst.fleeFor > 0) return PACE.flee
  if (inst.isShooed) return PACE.shoo
  return inst.lure || inst.rest ? PACE.lured : PACE.calm
}
//
// Its body leaning with its pull and facing the way it goes.
//
function lean(inst) {
  Math.abs(inst.vx) > FACE_SPEED && (inst.face = Math.sign(inst.vx))
  const pitch = Math.max(-PITCH, Math.min(PITCH, inst.vy / PACE.lured.top * PITCH))
  inst.hx = Math.cos(pitch) * inst.face
  inst.hy = Math.sin(pitch)
  inst.gx = -inst.hy * inst.face
  inst.gy = inst.hx * inst.face
}
//
// Coming in to land: down once at its spot; given up (back to hanging in
// the air) once it takes longer than LAND_MOST s.
//
function landing(inst, blocked) {
  if (Math.hypot(inst.tx - inst.x, inst.ty - inst.y) < LAND_NEAR) return sitDown(inst)
  if (!blocked && inst.landFor > 0) return
  inst.mode = MODE.FLY
  hangAt(inst, HOVER)
}
//
// Its hover over: a landing on the hero drawing it; out of its zone, home
// straight off; round over the hero luring it, as often as he does (see
// LURE_SPREAD); else now and then a landing (none while he lures it),
// else a dart DART..+RANGE px off in open air (home-ward when far), clear
// of what it fears.
//
function nextMove(inst) {
  if (baited(inst) && landOnHero(inst)) return
  inst.isAway = !inst.lure && !isWithin(inst.zone, inst.x, inst.y, 0)
  if (!inZone(inst, inst.x, inst.y, 0) || (inst.isAway && clearWay(inst, inst.home.x, inst.home.y))) return dartTo(inst, inst.home.x, inst.home.y)
  if (inst.lure && Math.random() < inst.lure.pull && dartToLure(inst)) return
  if (!inst.lure && Math.random() < (inst.swarm ? SWARM_LAND : LAND_CHANCE) && landSpot(inst)) return
  const homeward = Math.hypot(inst.x - inst.home.x, inst.y - inst.home.y) > (inst.swarm ? SWARM_HOME_R : HOME_R)
  const toHome = Math.atan2(inst.home.y - inst.y, inst.home.x - inst.x)
  for (let n = 0; n < TRIES; n++) {
    const a = homeward ? toHome + (Math.random() * 2 - 1) * HOME_SPREAD : Math.random() * TAU
    const r = DART + Math.random() * DART_RANGE
    const x = inst.x + Math.cos(a) * r
    const y = inst.y + Math.sin(a) * r
    if (!isAir(inst, x, y, AIR_PAD) || wary(inst, x, y) || !clearWay(inst, x, y)) continue
    dartTo(inst, x, y)
    return
  }
  hangAt(inst, HOVER)
}
//
// A dart after the hero luring it: to a spot in open air in its zone,
// clear of what it fears, `r`..LURE_SPREAD more px off him over him —
// on round its way from its last one (LURE_TURN), back the other way past
// LURE_ARC; the first try that way, the rest anywhere over him; false
// where none is found.
//
function dartToLure(inst) {
  const lure = inst.lure
  const next = inst.lureA + inst.lureWay * (LURE_TURN + Math.random() * LURE_TURN_RANGE)
  Math.abs(next) > LURE_ARC && (inst.lureWay = -inst.lureWay)
  for (let n = 0; n < TRIES; n++) {
    const off = n ? (Math.random() * 2 - 1) * LURE_ARC : Math.max(-LURE_ARC, Math.min(LURE_ARC, next))
    const a = -Math.PI * HALF + off
    const r = lure.r * (1 + Math.random() * LURE_SPREAD)
    const x = lure.x + Math.cos(a) * r
    const y = lure.y + Math.sin(a) * r
    if (!isAir(inst, x, y, AIR_PAD) || !inZone(inst, x, y, 0) || wary(inst, x, y) || !clearWay(inst, x, y)) continue
    inst.lureA = off
    dartTo(inst, x, y)
    return true
  }
  return false
}
//
// Out of sight: its time kept (lag) and spent at once every OFF_EVERY..
// +RANGE s — a dart or a landing is over (it is where it was going), a
// sit or a hover runs down and its next move is chosen.
//
function offSight(inst, dt) {
  inst.lag += dt
  inst.offIn -= dt
  if (inst.offIn > 0) return
  inst.offIn = OFF_EVERY + Math.random() * OFF_RANGE
  const spent = inst.lag
  inst.lag = 0
  inst.t += spent
  inst.fleeFor = 0
  if (inst.mode === MODE.LAND) return sitDown(inst)
  if (inst.mode === MODE.SIT) {
    inst.sitFor -= spent
    inst.sitFor <= 0 && takeOff(inst)
    return
  }
  if (inst.dart) {
    inst.x = inst.tx
    inst.y = inst.ty
    hangAt(inst, HOVER + Math.random() * HOVER_RANGE)
    return
  }
  inst.hoverFor -= spent
  inst.hoverFor <= 0 && nextMove(inst)
}
//
// A spot to land on within LAND_R px: a perch now and then (PERCH_SHARE),
// else a spot of the soil.
//
function landSpot(inst) {
  const index = landCells(inst)
  return (Math.random() < PERCH_SHARE && landOn(inst, nearSpots(inst, index.perch))) || landOn(inst, nearSpots(inst, index.soil))
}
//
// The spots of a kind within LAND_R px of it (into inst.near).
//
function nearSpots(inst, cells) {
  const near = inst.near
  near.length = 0
  for (let cx = Math.floor((inst.x - LAND_R) / CELL); cx <= Math.floor((inst.x + LAND_R) / CELL); cx++) {
    for (let cy = Math.floor((inst.y - LAND_R) / CELL); cy <= Math.floor((inst.y + LAND_R) / CELL); cy++) {
      const cell = cells.get(cx * CELL_KEY + cy)
      for (let i = 0; cell && i < cell.length; i++) Math.hypot(cell[i].x - inst.x, cell[i].y - inst.y) <= LAND_R && near.push(cell[i])
    }
  }
  return near
}
//
// One of the spots (LAND_SAMPLES looks): open air off it, not in the
// lake, clear of what it fears; it comes in to sit LIFT off it.
//
function landOn(inst, spots) {
  for (let n = 0; n < LAND_SAMPLES && spots.length; n++) {
    const spot = spots[Math.floor(Math.random() * spots.length)]
    const ax = spot.x + spot.nx * LIFT * UNIT
    const ay = spot.y + spot.ny * LIFT * UNIT
    const px = spot.x + spot.nx * AIR_PAD * APPROACH
    const py = spot.y + spot.ny * AIR_PAD * APPROACH
    if (spot.y < inst.top || !isAir(inst, spot.x + spot.nx * AIR_PAD, spot.y + spot.ny * AIR_PAD, AIR_PAD * HALF) || Layout.isInLake(ax, ay) || wary(inst, spot.x, spot.y) || !clearWay(inst, px, py)) continue
    if (spot.soil && !ray(px, py, -spot.nx, -spot.ny, AIR_PAD * (APPROACH + 1))) continue
    inst.mode = MODE.LAND
    inst.dart = true
    inst.spot = spot
    inst.tx = ax
    inst.ty = ay
    inst.landFor = LAND_MOST
    inst.over = overFor(spot)
    inst.overX = spot.x
    inst.overY = spot.y
    return true
  }
  return false
}
//
// What a fly on a spot is drawn over (OVER).
//
function overFor(spot) {
  if (spot.hero) return OVER.HERO
  return spot.front ? OVER.FRONT : OVER.NONE
}
//
// Whether it has left what it was drawn over: out of the hero's margin,
// or FRONT_LEAVE px off its perch.
//
function offOver(inst) {
  if (inst.over === OVER.HERO) return !inBody(inst, inst.x, inst.y)
  return Math.hypot(inst.x - inst.overX, inst.y - inst.overY) > FRONT_LEAVE
}
//
// A landing on the hero drawing it (see BAIT_ARC): BAIT_TRIES spots of
// him, each with his outline's outward normal there and its angle round
// his ellipse (`a`: it goes with him, followHero).
//
function landOnHero(inst) {
  const r = inst.rest
  const spots = inst.near
  spots.length = 0
  for (let n = 0; n < BAIT_TRIES; n++) {
    const a = -Math.PI * HALF + (Math.random() * 2 - 1) * BAIT_ARC
    const nx = Math.cos(a) / r.rx
    const ny = Math.sin(a) / r.ry
    const len = Math.hypot(nx, ny)
    spots.push({ x: r.x + Math.cos(a) * r.rx, y: r.y + Math.sin(a) * r.ry, nx: nx / len, ny: ny / len, soil: false, hero: true, a })
  }
  return landOn(inst, spots)
}
//
// The spots it may land on, by CELL px cells: every LAND_EVERY-th point
// of the crawl runs (their outward normals; `soil`), every perch (facing
// up; `perch`) — laid out once for all the flies (anew only for other
// runs or perches).
//
function landCells(inst) {
  if (landIndex.runs === inst.runs && landIndex.perches === inst.perches) return landIndex
  const soil = new Map()
  const perch = new Map()
  inst.runs.forEach(run => run.pts.forEach((p, i) => i % LAND_EVERY || addSpot(soil, p.x, p.y, p.nx, p.ny, true)))
  inst.perches.forEach(p => addSpot(perch, p.x, p.y, 0, -1, false, Boolean(p.front)))
  landIndex.runs = inst.runs
  landIndex.perches = inst.perches
  landIndex.soil = soil
  landIndex.perch = perch
  return landIndex
}
function addSpot(cells, x, y, nx, ny, soil, front = false) {
  const key = Math.floor(x / CELL) * CELL_KEY + Math.floor(y / CELL)
  cells.has(key) || cells.set(key, [])
  cells.get(key).push({ x, y, nx, ny, soil, front })
}
//
// Down on its spot: its body along it (facing as it came: the spot's
// tangent, its normal turned), its feet put on it, its wings folded.
//
function sitDown(inst) {
  const spot = inst.spot
  const p = inst.p
  inst.mode = MODE.SIT
  inst.dart = false
  inst.vx = 0
  inst.vy = 0
  inst.sitFor = SIT + Math.random() * SIT_RANGE
  inst.rubFor = 0
  p.x = spot.x
  p.y = spot.y
  p.nx = spot.nx
  p.ny = spot.ny
  p.tx = -spot.ny
  p.ty = spot.nx
  const way = Math.sign(p.tx * inst.face + p.ty * inst.face) || 1
  inst.hx = p.tx * way
  inst.hy = p.ty * way
  inst.gx = -p.nx
  inst.gy = -p.ny
  seat(inst, p)
  for (let i = 0; i < inst.feet.length; i++) restFoot(inst, i)
}
//
// Its body LIFT off the soil itself: found by a ray in from AIR_PAD px
// off its spot (a smoothed run lies a px or two off the soil — the fly's
// legs are hardly longer than that); the spot itself when the ray meets
// none (a perch) and on the hero.
//
function seat(inst, p) {
  const hit = inst.over === OVER.HERO ? null : ray(p.x + p.nx * AIR_PAD, p.y + p.ny * AIR_PAD, inst.gx, inst.gy, AIR_PAD * 2)
  const x = hit ? hit.x : p.x
  const y = hit ? hit.y : p.y
  inst.x = x - inst.gx * LIFT * UNIT
  inst.y = y - inst.gy * LIFT * UNIT
}
//
// Sitting: its time on its spot, rubbing its front legs now and then;
// off again once its time is up — at once off the hero no longer drawing
// it, or off anything else while he does.
//
function sit(inst, dt) {
  if (inst.over === OVER.HERO ? !inst.rest : baited(inst) || inst.lure) return takeOff(inst)
  inst.sitFor -= dt
  inst.rubFor -= dt
  inst.rubFor <= 0 && Math.random() < RUB_CHANCE * dt && (inst.rubFor = RUB)
  inst.sitFor <= 0 && takeOff(inst)
}
//
// Up off its spot into the air (its hover over at once: off it goes).
//
function takeOff(inst) {
  if (inst.mode === MODE.FLY) return
  inst.mode = MODE.FLY
  inst.spot = null
  inst.y -= inst.gy * LIFT * UNIT * HALF
  inst.x -= inst.gx * LIFT * UNIT * HALF
  hangAt(inst, 0)
}
//
// A foot sitting: where a ray from over its rest spot meets the soil.
//
function restFoot(inst, i) {
  const leg = LEGS[i >> 1]
  const hip = HIPS[i >> 1]
  const far = inst.feet[i].far
  const lx = hip.x + leg.rest + (far ? FAR_HIP.x : 0)
  const sx = toWorldX(inst, lx, LIFT - RAY_UP)
  const sy = toWorldY(inst, lx, LIFT - RAY_UP)
  const hit = ray(sx, sy, inst.gx, inst.gy, RAY_UP * 2 * UNIT)
  const lift = far ? FAR_LIFT * UNIT : 0
  inst.feet[i].x = hit ? hit.x - inst.gx * lift : toWorldX(inst, lx, LIFT)
  inst.feet[i].y = hit ? hit.y - inst.gy * lift : toWorldY(inst, lx, LIFT)
}
//
// Its legs hanging under it in flight, swinging a little.
//
function hangLegs(inst) {
  for (let i = 0; i < inst.feet.length; i++) {
    const hip = hipOf(inst, i)
    const swing = Math.sin(inst.t * HANG_HZ * TAU + i) * HANG_SWING
    const lx = hip.x - HANG_BACK + swing
    const ly = hip.y + HANG
    inst.feet[i].x = toWorldX(inst, lx, ly)
    inst.feet[i].y = toWorldY(inst, lx, ly)
  }
}
function drawLeg(inst, i) {
  layLeg(inst, i >> 1, poseLeg(inst, i), false, inst.feet[i].far, inst.feet[i].kept)
}
//
// A leg's joints in its frame: its hip, its knee solved from hip and foot, its
// foot; a front foot rubbing (its spot swung to and fro) while it rubs.
//
function poseLeg(inst, i) {
  const leg = LEGS[i >> 1]
  const hip = hipOf(inst, i)
  const rub = inst.mode === MODE.SIT && inst.rubFor > 0 && i >> 1 === LEGS.length - 1 ? Math.sin(inst.t * RUB_HZ * TAU + i) * HANG_SWING * 2 : 0
  const fx = toLocalX(inst, inst.feet[i].x, inst.feet[i].y) + rub
  const fy = toLocalY(inst, inst.feet[i].x, inst.feet[i].y) - Math.abs(rub)
  const a = boneLen(THIGH) * LEG_SCALE
  const b = boneLen(leg.shin) * LEG_SCALE
  const knee = solveTwoBone(hip.x, hip.y, fx, fy, a, b, leg.bend, IK_MARGIN, inst.knee)
  const reach = Math.hypot(fx - knee.x, fy - knee.y) || 1
  const on = Math.min(1, b / reach)
  const [top, middle, end] = inst.feet[i].joints
  top.x = hip.x
  top.y = hip.y
  middle.x = knee.x
  middle.y = knee.y
  end.x = knee.x + (fx - knee.x) * on
  end.y = knee.y + (fy - knee.y) * on
  return inst.feet[i].joints
}
function layLeg(inst, n, joints, isMirrored, far, kept = null) {
  Parts.drawLeg(inst.parts, inst.legs[n], joints, LEG_SCALE, isMirrored, far, kept)
}
//
// Its wings (the near pair over its body, or the far one behind it), in
// their own colours (only lit): sitting, folded back along it; flying,
// beating — drawn see-through, a fainter one trailing it.
//
function drawWings(inst, far) {
  Parts.tint(inst.parts, inst.wingColor, inst.wingFarColor)
  drawWingPair(inst, far)
  Parts.tint(inst.parts, inst.nearColor, inst.farColor)
}
function drawWingPair(inst, far) {
  const up = far ? FAR_WING_UP : 0
  if (inst.mode === MODE.SIT) {
    Parts.drawFolded(inst.parts, WING.piece, WING.root, WING.tip, WING_AT.x, WING_AT.y, FOLD_ANGLE + up, WING.scale * FOLD_LONG, WING.scale * FOLD_ACROSS, far)
    return
  }
  for (let ghost = 0; ghost < 2; ghost++) {
    const angle = WING_UP + up + beatOf(inst, ghost)
    Parts.drawFolded(inst.parts, WING.piece, WING.root, WING.tip, WING_AT.x, WING_AT.y, angle, WING.scale, WING.scale, far, ghost ? GHOST_TRAIL : GHOST)
  }
}
function drawFeeler(inst, feeler) {
  Parts.drawFolded(inst.parts, feeler.piece, feeler.root, feeler.tip, FEELER_AT.x, FEELER_AT.y, FEELER_ANGLE + (feeler.far ? FEELER_FAR : 0), FEELER_SCALE, FEELER_SCALE, feeler.far)
}
function hipOf(inst, i) {
  const hip = HIPS[i >> 1]
  const far = inst.feet[i].far
  inst.q.x = hip.x + (far ? FAR_HIP.x : 0)
  inst.q.y = hip.y + (far ? FAR_HIP.y : 0)
  return inst.q
}
function boneLen(name) {
  const bone = Parts.BONES[name]
  return Math.hypot(bone.q.x - bone.p.x, bone.q.y - bone.p.y)
}
//
// Its frame and the world (see the hopper's: sheet px, UNIT world px each).
//
function toWorldX(inst, lx, ly) {
  return inst.x + (inst.hx * lx + inst.gx * ly) * UNIT
}
function toWorldY(inst, lx, ly) {
  return inst.y + (inst.hy * lx + inst.gy * ly) * UNIT
}
function toLocalX(inst, x, y) {
  return ((x - inst.x) * inst.hx + (y - inst.y) * inst.hy) / UNIT
}
function toLocalY(inst, x, y) {
  return ((x - inst.x) * inst.gx + (y - inst.y) * inst.gy) / UNIT
}
//
// A point of the body's sprite in its frame (off the body's origin).
//
function toFrame(pt) {
  return { x: pt.x - BODY.origin.x, y: pt.y - BODY.origin.y }
}
