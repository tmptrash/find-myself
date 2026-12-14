import { vecLen } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
//
// How the climber (cave-haggy.js) looks: one baked atlas (per page, loaded
// once per live k) of its head in three views — side on, turned half way
// toward the eye, face on — each with its lower jaw cut off to open and
// shut, the scales of its limbs as a tile, a lock of its hair, a button,
// its palm and its three fingers (each
// finger with its claw one strip that bends). Every frame: each limb is
// one textured strip along a smooth curve through its chain's points (no
// joints: it bends all along), thick at the head and tapering to the
// wrist, with its buttons riding its skin; each hand a palm over three
// bent finger strips; the head over
// the limbs' roots — turning round, it goes through its views one after
// another: the side it had, that side half turned, face on, the other
// side half turned, the other side — its jaw turned about the mouth's
// corner (half turned and face on: let down).
// No game objects, no masks, no textures made at run time; the vectors
// are the creature's own, reused.
//
const SPRITE = 'cave0-haggy-v10'
const GRAIN_SEED = 9710
const C = CAVE_CFG.haggy
const A = C.anatomy
const GIRTH = C.limb.girth
const TENSE_THIN = C.life.tension.thin
//
// Sizes: world px per sheet px of the head side on, half turned and face
// on (the sheet draws the three at different sizes: each is brought to
// the same height in the world) and of the arm (with its hand); the
// atlas is baked BAKE_OVER times finer, its pieces ATLAS_GAP px apart.
//
const HEAD_SCALE = 0.15
const QUARTER_SCALE = 0.1313
const FRONT_SCALE = 0.1204
const ARM_SCALE = 0.156
const BAKE_OVER = 2.5
const ATLAS_GAP = 4
//
// The pieces (Atlas): the head by its middle and the front of its mouth,
// between the jaws (head piece px); its lower jaw turning about the mouth's back corner
// (HINGE), the throat seen
// when it opens (CAVITY, painted in the mouth colour on the head under
// the jaw); the arm piece's place on the sheet (the hand's cuts below
// are in sheet px); the arm's scales: a stretch of its tube (TILE, in the
// arm piece) made into a tile that repeats along the arm, its last
// TILE_BLEND columns faded into the columns before its first.
//
const HEAD = { piece: 'haggyHead', pivot: { x: 311, y: 175 } }
//
// The head half turned toward the eye and face on (each its own piece,
// its px): by its middle, its lower jaw — the lip with its teeth — let
// down JAW_REACH world px per rad the side's jaw turns (half again the
// side's jaw's length from its hinge), the throat seen as it opens (the
// jaw's own outline, painted in the mouth colour under it).
//
const QUARTER = { piece: 'haggyQuarter', pivot: { x: 254, y: 199 } }
const QUARTER_JAW = [[33, 285], [63, 302], [118, 310], [173, 306], [213, 290], [228, 276], [236, 280], [224, 328], [186, 364], [128, 382], [76, 376], [40, 346], [22, 302], [16, 276]]
const FRONT = { piece: 'haggyFront', pivot: { x: 168, y: 216 } }
const FRONT_JAW = [[47, 289], [72, 312], [122, 329], [167, 334], [212, 329], [262, 312], [287, 289], [296, 294], [290, 334], [264, 379], [220, 406], [167, 414], [114, 406], [70, 379], [44, 334], [38, 294]]
const JAW_REACH = 30
const MOUTH_FRONT = { x: 20, y: 259 }
const JAW = [[26, 279], [52, 269], [86, 262], [126, 253], [159, 244], [176, 249], [189, 272], [183, 302], [153, 325], [106, 339], [59, 340], [26, 322], [18, 299]]
const HINGE = { x: 159, y: 244 }
const CAVITY = [[26, 279], [52, 269], [86, 262], [126, 253], [159, 244], [170, 262], [150, 285], [110, 300], [70, 305], [36, 298]]
const ARM_PIECE = 'haggyArm'
const BUTTON_PIECE = 'haggyButton'
const ARM_AT = { x: 478, y: 570 }
const TILE = { x: 46, y: 90, w: 516, h: 73 }
const TILE_BLEND = 64
const TILE_INSET = 0.01
//
// The hand (sheet px): the palm cut out (drawn over the fingers' roots,
// its pivot the wrist) and three fingers, each with its claw one strip of
// its own along its spine (root to claw tip, `widths` px each side at its
// points, smoothed into FINGER_SUBS pieces per span; cut out by its
// `cuts`). A finger bends smoothly, no rigid pieces and no notch at a
// joint: `turn` rad at a full curl (1) spread over KNUCKLE_BEND px from
// where it leaves the palm, its claw `hook` rad more over JOINT_BEND px
// round its joint; open wide they bend the other way (curl below 0).
// The palm's back (PALM_BACK: behind the wrist, over the arm's end) fades
// in from nothing at its edge to whole at the wrist, and over its last
// WRIST_FLARE px an arm widens (or narrows) to that back's width: arm and
// hand meet with no step and no seam across.
//
const WRIST = { x: 1050, y: 696 }
const PALM_BACK = { x: 1035, top: 660, bottom: 734 }
const PALM = { poly: [[PALM_BACK.x, PALM_BACK.top], [1080, 659], [1110, 652], [1130, 665], [1133, 690], [1133, 715], [1125, 735], [1105, 740], [1080, 734], [PALM_BACK.x, PALM_BACK.bottom]], pivot: WRIST }
const WRIST_FLARE = 26
const FINGERS = [
  {
    cuts: [
      [[1078, 658], [1105, 638], [1135, 608], [1170, 582], [1210, 575], [1230, 580], [1232, 610], [1200, 615], [1170, 635], [1145, 660], [1125, 685], [1095, 690]],
      [[1212, 575], [1240, 577], [1270, 587], [1292, 602], [1302, 620], [1290, 622], [1270, 615], [1250, 612], [1230, 615], [1215, 610]]
    ],
    spine: [[1085, 685], [1120, 652], [1152, 622], [1185, 600], [1222, 592], [1296, 617]],
    widths: [22, 21, 20, 19, 17, 12],
    joint: { x: 1222, y: 592 },
    turn: 0.55,
    hook: 0.75
  },
  {
    cuts: [
      [[1105, 671], [1160, 669], [1240, 667], [1255, 672], [1256, 707], [1242, 712], [1160, 714], [1105, 715]],
      [[1239, 669], [1265, 669], [1287, 680], [1305, 697], [1310, 710], [1300, 711], [1280, 702], [1260, 707], [1242, 712], [1237, 700]]
    ],
    spine: [[1085, 696], [1125, 692], [1165, 691], [1205, 690], [1245, 689], [1304, 705]],
    widths: [22, 21, 20, 19, 18, 12],
    joint: { x: 1245, y: 689 },
    turn: 0,
    hook: 0.55
  },
  {
    cuts: [
      [[1095, 700], [1125, 705], [1145, 727], [1170, 747], [1202, 760], [1232, 762], [1235, 797], [1210, 805], [1170, 797], [1135, 777], [1105, 750], [1080, 725]],
      [[1217, 767], [1240, 765], [1265, 767], [1285, 765], [1301, 764], [1295, 780], [1275, 795], [1250, 802], [1230, 804], [1217, 795]]
    ],
    spine: [[1085, 707], [1120, 737], [1152, 760], [1187, 777], [1225, 785], [1297, 767]],
    widths: [22, 21, 20, 19, 17, 12],
    joint: { x: 1225, y: 785 },
    turn: -0.55,
    hook: -0.75
  }
]
const FINGER_SUBS = 4
const ROOT_CAP_STEPS = 10
const ROOT_CAP = Array.from({ length: ROOT_CAP_STEPS }, (_, n) => Math.cos(n / ROOT_CAP_STEPS * Math.PI / 2))
//
// A limb grows out of the head as a limb of flesh does: thicker at its
// root (ROOT_FLARE more of its width there, easing off over ROOT_FLARE_LEN
// px), its skin darker toward the root (ROOT_DARK of its light gone right
// at it, all back ROOT_SHADE px along it: the crease where it meets the
// head).
// No root ever shows a hard end: a limb comes out of the head's skin —
// from the tip of its rounded end (a half circle behind its first point)
// to ROOT_FADE px along it, whatever of it lies on the head (inside
// ROOT_RIM of its outline as the view drawn now shows it) fades in out of
// the skin, so its end shows as a soft half circle; what lies off the
// head comes in whole over OUT_SOFT px past the outline (no gap between
// head and limb, no hard corner of a limb poking out past the head's
// edge) — but its rounded end never: that stays as faint as on the head,
// and is gone CAP_SOFT px past the outline (a limb lifted over the head
// points it down, out under the head's rim: no lip of it shows there).
// Its drawn root is pulled in so that the rounded end lies on the head
// (see rootIn: as far out as it has the room, found in ROOT_STEPS
// halvings) — its roots stay where they are on the head, the front ones
// before it, the hind ones behind it. Within ROOT_FADE px of its root a
// corner of the strip sticking out past the outline farther than the
// limb's middle there (the side of its end lying along the outline, as a
// limb running round the head's rim has it) fades out over CAP_SOFT px of
// that — so no corner of its end ever shows past the head, however the
// limb runs and the head is turned.
// Each view's outline is read off
// its picture once (RIM_ANGLES ways round its middle: how far out its
// picture is solid, RIM_SOLID of full alpha or more).
//
const ROOT_FLARE = 0.35
const ROOT_FLARE_LEN = 26
const ROOT_DARK = 0.45
const ROOT_SHADE = 22
const ROOT_RIM = 0.94
const ROOT_FADE = 14
const OUT_SOFT = 10
const CAP_SOFT = 3
const ROOT_STEPS = 12
const ROOT_ROOM = 0.6
const RIM_ANGLES = 64
const RIM_SOLID = 160
//
// The buttons on the limbs' skin: world px per sheet px; each sits up to
// BUTTON_SIDE of the limb's half width off its middle and is drawn out
// with the limb — its length times the limb's own over BUTTON_REST of a
// full one, within BUTTON_LONG.
//
const BUTTON_SCALE = 0.07
const BUTTON_SIDE = 0.45
const BUTTON_REST = 0.6
const BUTTON_LONG = [0.75, 1.3]
const KNUCKLE_BEND = 43
const JOINT_BEND = 39
//
// A limb's curve: a Catmull-Rom spline through its chain's points,
// `subdivide` pieces per chain piece; its strip is HALF_W px wide each
// side at the art's width (times the anatomy's thickness and taper).
//
const SPINE_POINTS = A.segments * A.subdivide + 1
const HALF_W = TILE.h * ARM_SCALE * 0.5 * A.thickness
const WRIST_HALF = (PALM_BACK.bottom - PALM_BACK.top) * ARM_SCALE * 0.5
//
// The head turning round (0: the side it had, 1: the side it turns to)
// goes through five pictures: the old side, that side half turned, face
// on, the new side half turned, the new side. Each comes in over the one
// before it during its own stretch of the turn (TURN_FADES: [from, to]
// for the second, third, fourth and fifth); what is under stays whole
// till then: never see-through, never a flat line. Each is drawn at its
// full size: the head never shrinks.
//
const TURN_FADES = [[0.1, 0.22], [0.34, 0.46], [0.54, 0.66], [0.78, 0.9]]
//
// Hunting, a stripe glows down the middle of each of its legs, from near
// its root on the head (STRIPE_FROM of its length) to near its wrist
// (STRIPE_TO) — a dim neon red (C.hunt, its core C.huntCore):
// STRIPE_GLOW layers, each [width px, opacity], widest and faintest
// first; it glows up and fades as inst.hunt does.
//
const STRIPE_FROM = 0.12
const STRIPE_TO = 0.86
const STRIPE_GLOW = [[4.5, 0.16], [2.4, 0.28], [1.1, 0.6]]
const STRIPE_LEAST = 0.02
//
// A hand's fingers: all of them, or — on a hold — the one that hooks in
// behind the edge it holds (BACK_FINGER, drawn behind the soil) and the
// other two before it.
//
export const HAND = { ALL: 0, FRONT: 1, BACK: 2 }
const BACK_FINGER = 0
//
// Its hair: dreadlocks, rooted all over its skull — its crown and both
// flanks, from over its brow to the back of its head, above where its
// legs are rooted, never along one line. A lock is a stretch of
// the limbs' own scales (LOCK_PX sheet px of the tile) cut to a matted
// rope: its edges lumpy (LOCK_LUMPS: each a share of its width and a
// wave length in sheet px), its root rounded (LOCK_ROUND px), its tip
// blunt (drawn in to LOCK_TIP of its width over the last LOCK_TIP_PX px),
// its two edges shaded (C.hairShade, LOCK_SHADE at the very edge) so it
// reads as a round rope, and a slanting crease across it every
// LOCK_KNOT px (LOCK_KNOT_ALPHA) where it is twisted; LOCK_SCALE world
// px per sheet px thick, each lock HAIR.thick[0] … [1] of that.
// Each flank carries the locks of HAIR.rows (the last along the crown,
// either side of the head's middle line, rooted a little over the skull's
// top line so no bare scalp shows over them; the rows start farther back
// the lower they lie, clear of the corner of the mouth) — a row lies `in` px in from
// the skull's top line (HAIR.dome: the top over the point `at` px behind
// the head's middle, falling away `round` px per px² either way), `n`
// locks of it from `from` to `to` px behind the head's middle (each
// nudged up to HAIR.nudge px off its even place), `wide` px off the
// head's middle line: face on, the rows fan out either side of its face.
// A lock is a chain of HAIR.joints points HAIR.step px apart (each lock
// its own length, HAIR.long[0] … [1] of that) that really hangs: its
// root is fixed to the head, the rest of it falls (HAIR.fall px/s²),
// keeps HAIR.keep of its speed a step, and swings behind whatever the
// head does. A lock is stiff where it leaves the scalp: it stands out of
// it its own way (HAIR.set[0] … [1] rad down from straight back, as the
// head lies — HAIR.sag of that pulled toward straight down, so however
// the head is turned, a head upright on a wall or upside down under a
// ceiling, the locks hang), its first joint drawn to that way by
// HAIR.firm of what it is off it a second, each joint after it by
// HAIR.stiff of the one before — so no two hang alike and each droops
// into a hanging rope toward its end. A lock is like a soft rubber cord:
// a jerk draws each piece of it out (only HAIR.give of what it is off
// its length is taken back each step, never longer than HAIR.most of
// it) and it springs back. The legs on its side of the head (the side
// turned to the eye: the legs drawn over the head; else the rest) push
// its joints out of their flesh — their half width there and LOCK_GAP px —
// along their first LEG_REACH px from the shoulder: a leg lifted into the
// hair lifts and parts it, a lock falling onto a leg lies on it. The push
// is soft (PUSH_SHARE of the way out each frame) and gives the lock no
// swing of its own (a firm lock is lifted, not flung).
// The locks of the flank turned to the eye are drawn over the legs of
// that side (the lowest row first, the crown's over it), the other
// flank's under the head.
//
const LOCK_PX = 420
const LOCK_ROUND = 30
const LOCK_TIP = 0.6
const LOCK_TIP_PX = 90
const LOCK_LUMPS = [[0.1, 47], [0.07, 19]]
const LOCK_BODY = 0.8
const LOCK_SHADE = 0.6
const LOCK_KNOT = 34
const LOCK_KNOT_ALPHA = 0.3
const LOCK_KNOT_W = 5
const LOCK_KNOT_SLANT = 16
const LOCK_STEP = 4
const LOCK_SCALE = 0.13
const HAIR = {
  rows: [
    { in: 17, wide: 20, from: -10, to: 43, n: 8 },
    { in: 10, wide: 13, from: -17, to: 41, n: 9 },
    { in: 3, wide: 7, from: -22, to: 38, n: 9 },
    { in: -4, wide: 2, from: -24, to: 34, n: 9 }
  ],
  dome: { at: 13, top: -24.8, round: 0.0115 },
  nudge: 2,
  joints: 7,
  step: 9,
  long: [0.49, 0.91],
  thick: [0.8, 1.25],
  set: [0.3, 1.25],
  sag: 0.55,
  firm: 6,
  stiff: 0.58,
  fall: 900,
  keep: 0.84,
  give: 0.55,
  most: 1.35,
  dtMost: 1 / 30,
  jump: 120
}
const HAIR_FLANKS = 2
const LEG_REACH = 90
const LOCK_GAP = 2
const PUSH_LEAST = 1e-3
const PUSH_SHARE = 0.3
const HAIR_PER = HAIR.rows.reduce((sum, row) => sum + row.n, 0)
const LOCK_SEED = 12.9898
const LOCK_SEEDS = { long: 1, thick: 2.7, set: 4.3, nudge: 6.1 }
const HALF = 0.5
const FULL_TURN = Math.PI * 2
const RIM_COS = Float64Array.from({ length: RIM_ANGLES }, (_, i) => Math.cos((i / RIM_ANGLES - HALF) * FULL_TURN))
const RIM_SIN = Float64Array.from({ length: RIM_ANGLES }, (_, i) => Math.sin((i / RIM_ANGLES - HALF) * FULL_TURN))
const DEG = 180 / Math.PI
const BYTE_MAX = 255
const HEX_RADIX = 16
const atlasFor = new WeakMap()
const indicesFor = new Map()
const hairFor = new WeakMap()
let atlas = null
let rigs = null

/**
 * The front of its mouth, between the jaws, from the head's middle (world
 * px): `x` ahead the way it faces, `y` down. Where a hand brings prey.
 */
export const MOUTH_AT = { x: (HEAD.pivot.x - MOUTH_FRONT.x) * HEAD_SCALE, y: (MOUTH_FRONT.y - HEAD.pivot.y) * HEAD_SCALE }

/**
 * Bakes the atlas (once per page) and loads it on this live k (once).
 * @param {Object} k - Kaplay instance
 */
export function bake(k) {
  if (atlasFor.has(k)) return
  atlas ??= buildAtlas()
  if (!atlas) return
  k.loadSprite(SPRITE, atlas.canvas, { singular: true, filter: 'linear' })
  atlasFor.set(k, Object.fromEntries(Object.entries(atlas.parts).map(([name, part]) => [name, withAnchor(k, part)])))
}

/**
 * The hand's measures, taken from the art (world px): `palm` from the
 * wrist to where the fingers leave the palm; `finger`, a finger's length
 * from there to its claw's tip; `depth`, how far past the palm's front the
 * fingers reach along the hand at a curl — how deep they sit in the soil
 * once the palm's front lies on its surface (never more than `finger`).
 * @param {number} curl - The gripping curl
 * @returns {{palm: number, finger: number, depth: number}}
 */
export function handMeasures(curl) {
  rigs ??= FINGERS.map(fingerRig)
  const mid = rigs[Math.floor(rigs.length * HALF)]
  const root = mid.points.find(p => p.knee > 0) ?? mid.points[0]
  const palm = root.x - WRIST.x
  const last = mid.points[mid.points.length - 1]
  const depth = Math.max(...rigs.map((rig, i) => curledReach(rig, FINGERS[i], curl))) - palm
  return { palm: palm * ARM_SCALE, finger: (last.s - root.s) * ARM_SCALE, depth: Math.min(depth, last.s - root.s) * ARM_SCALE }
}

/**
 * Lays a limb's curve through its chain's drawn points (arm.nx, arm.ny):
 * a Catmull-Rom spline, `subdivide` pieces per chain piece; its points
 * and their length from the shoulder.
 * @param {Object} arm - Limb (its drawn chain points and spine)
 */
export function layArm(arm) {
  const xs = arm.nx
  const ys = arm.ny
  const last = xs.length - 1
  let len = 0
  for (let i = 0; i < SPINE_POINTS; i++) {
    const at = Math.min(last - 1, Math.floor(i / A.subdivide))
    const t = i / A.subdivide - at
    const a = Math.max(0, at - 1)
    const d = Math.min(last, at + 2)
    const p = arm.spine[i]
    p.x = catmull(xs[a], xs[at], xs[at + 1], xs[d], t)
    p.y = catmull(ys[a], ys[at], ys[at + 1], ys[d], t)
    if (i) {
      const dx = p.x - arm.spine[i - 1].x
      const dy = p.y - arm.spine[i - 1].y
      len += Math.sqrt(dx * dx + dy * dy)
    }
    p.s = len
  }
  arm.len = len
}

/**
 * Measures a limb's curve again after its points were moved: their length
 * from the shoulder.
 * @param {Object} arm - Limb (its spine)
 */
export function measureArm(arm) {
  let len = 0
  for (let i = 1; i < SPINE_POINTS; i++) {
    len += vecLen(arm.spine[i].x - arm.spine[i - 1].x, arm.spine[i].y - arm.spine[i - 1].y)
    arm.spine[i].s = len
  }
  arm.len = len
}

/**
 * A limb's half width as drawn at a share of its length from the root
 * (its root's flare, its swell and taper, its own thickness; world px).
 * @param {Object} arm - Limb (its length as last laid)
 * @param {number} u - Share of its length from the root, 0 … 1
 * @returns {number}
 */
export function widthAt(arm, u) {
  return halfWidth(arm, u)
}

/**
 * Pulls a limb's drawn root (its chain's first drawn point, arm.nx[0] /
 * ny[0]) in toward the head's middle until it lies ROOT_ROOM of its root's
 * half width (at rest) off the head's outline as drawn this frame every
 * way round — so its rounded end lies on the head whichever way the limb
 * runs (the roots are placed for the head side on: turned, its picture is
 * narrower and a hind root lies out past it). How far in depends on the
 * head's pose alone, never on the limb: the root stays put on the head
 * however the limb moves.
 * @param {Object} inst - Climber instance (its pose for this frame)
 * @param {Object} arm - Limb (its chain's drawn points)
 */
export function rootIn(inst, arm) {
  if (!headFrame(inst)) return
  const p = inst.pose
  const strip = inst.strip
  const room = HALF_W * arm.own.wide * A.taper[0] * (1 + ROOT_FLARE) * ROOT_ROOM
  const x = arm.nx[0] - p.x
  const y = arm.ny[0] - p.y
  const far = vecLen(x, y)
  if (far <= 0) return
  const lx = (x * strip.c + y * strip.s) / far
  const ly = (y * strip.c - x * strip.s) / far
  if (roomAt(strip, lx, ly, far) >= room) return
  let lo = 0
  let hi = far
  for (let n = 0; n < ROOT_STEPS; n++) {
    const mid = (lo + hi) * HALF
    roomAt(strip, lx, ly, mid) >= room ? (lo = mid) : (hi = mid)
  }
  arm.nx[0] = p.x + x * lo / far
  arm.ny[0] = p.y + y * lo / far
}

/**
 * A new limb's curve points.
 * @returns {Array<{x: number, y: number, s: number}>}
 */
export function newSpine() {
  return Array.from({ length: SPINE_POINTS }, () => ({ x: 0, y: 0, s: 0 }))
}

/**
 * Draws an arm: one strip along its curve, its scales tiled along it from
 * the wrist back (each tile split off where it ends, so the texture never
 * wraps inside a quad).
 * @param {Object} inst - Climber instance
 * @param {Object} arm - Arm
 */
export function drawArm(inst, arm) {
  const parts = atlasFor.get(inst.k)
  const frame = inst.k.getSprite(SPRITE)?.data?.frames?.[0]
  if (!parts || !frame) return
  const tile = TILE.w * ARM_SCALE
  const spine = arm.spine
  arm.pts.length = 0
  arm.uv.length = 0
  const strip = inst.strip
  strip.arm = arm
  strip.q = frame.q
  strip.band = parts.band.quad
  const end = SPINE_POINTS - 1
  arm.colors.length = 0
  arm.opacities.length = 0
  headFrame(inst)
  strip.lit = rootLit(0)
  strip.from = -halfWidth(arm, 0)
  strip.cap = true
  pushRoot(inst, arm, tile)
  strip.cap = false
  for (let i = 0; i <= end; i++) {
    const p = spine[i]
    const a = spine[Math.max(0, i - 1)]
    const b = spine[Math.min(end, i + 1)]
    const tl = vecLen(b.x - a.x, b.y - a.y) || 1
    const half = halfWidth(arm, p.s / (arm.len || 1))
    const nx = (b.y - a.y) / tl * half
    const ny = -(b.x - a.x) / tl * half
    const back = arm.len - p.s
    const cell = Math.floor(back / tile)
    if (i > 0) {
      const prev = arm.len - spine[i - 1].s
      const edge = Math.floor(prev / tile)
      strip.lit = rootLit(arm.len - edge * tile)
      strip.fade = rootFade(strip, arm.len - edge * tile)
      edge !== cell && pushEdge(inst, spine[i - 1], p, nx, ny, edge * tile, prev, back)
    }
    strip.lit = rootLit(p.s)
    strip.fade = rootFade(strip, p.s)
    pushPair(inst, p.x, p.y, nx, ny, back / tile - cell)
  }
  inst.k.drawPolygon({ pts: arm.pts, uv: arm.uv, indices: stripIndices(arm.pts.length), tex: frame.tex, colors: arm.colors, opacities: arm.opacities })
}

/**
 * Draws a hand at its wrist, pointing its way: the fingers (each one
 * strip, bent smoothly by the curl) under the palm — all of it, or only
 * the finger that hooks in behind what it holds (HAND.BACK: for the
 * layer behind the soil), or the rest of it (HAND.FRONT).
 * @param {Object} inst - Climber instance
 * @param {Object} arm - Arm
 * @param {number} [which=HAND.ALL] - Which of its fingers (HAND)
 */
export function drawHand(inst, arm, which = HAND.ALL) {
  const parts = atlasFor.get(inst.k)
  const frame = inst.k.getSprite(SPRITE)?.data?.frames?.[0]
  if (!parts || !frame) return
  for (let i = 0; i < FINGERS.length; i++) {
    if (which !== HAND.ALL && (which === HAND.BACK) !== (i === BACK_FINGER)) continue
    const strip = poseFinger(inst, arm, i, parts[`finger${i}`], frame.q)
    inst.k.drawPolygon({ pts: strip.pts, uv: strip.uv, indices: stripIndices(strip.pts.length), tex: frame.tex, color: inst.color })
  }
  which === HAND.BACK || drawPart(inst, parts.palm, arm.d.wx, arm.d.wy, Math.atan2(arm.d.ay, arm.d.ax), false, 1, 1)
}

/**
 * Where a hand's fingers lie as it is drawn now: each finger's middle
 * line from its root in the palm to its claw's tip (what they close on
 * is pressed in along these).
 * @param {Object} inst - Climber instance
 * @param {Object} arm - Arm
 * @returns {Array<Array<number>>|null} A line per finger: its points' world x, y in turn (null before the art is loaded)
 */
export function clawLines(inst, arm) {
  const parts = atlasFor.get(inst.k)
  const frame = inst.k.getSprite(SPRITE)?.data?.frames?.[0]
  if (!parts || !frame) return null
  arm.claws ??= []
  for (let i = 0; i < FINGERS.length; i++) arm.claws[i] = poseFinger(inst, arm, i, parts[`finger${i}`], frame.q).line
  return arm.claws
}

/**
 * Draws the dreadlocks of one flank of its head: the flank turned to the
 * eye (`over`: after the legs of that side, they hang over their roots)
 * or the far one (before the head). The locks are moved on first, once a
 * frame (with the far flank): each hangs from its root on the head and
 * swings as the head moves.
 * @param {Object} inst - Climber instance
 * @param {boolean} over - The near flank's locks (else the far one's)
 */
export function drawHair(inst, over) {
  const part = atlasFor.get(inst.k)?.lock
  const frame = inst.k.getSprite(SPRITE)?.data?.frames?.[0]
  if (!part || !frame) return
  const hair = hairOf(inst)
  const near = inst.pose.face < 0 ? 0 : 1
  over || swingHair(inst, hair)
  for (let n = 0; n < HAIR_PER; n++) drawLock(inst, part, frame, hair, (over ? near : 1 - near) * HAIR_PER + n)
}

/**
 * Draws the head over the limbs' roots (its drawn pose: inst.pose), its
 * jaw opened by the mouth's share. Facing a side (pose.face -1 left … 1
 * right) it is drawn whole; turning round (to pose.want) its pictures
 * come in one over another: the side it had, that side half turned, face
 * on, the new side half turned, the new side. What it has in its mouth
 * is drawn by `inMouth` over the head and under the lower jaw (so the
 * jaw shuts over it); while it turns round, over the whole head.
 * @param {Object} inst - Climber instance
 * @param {((inst: Object) => void)|null} [inMouth] - Draws what is in its mouth
 */
export function drawHead(inst, inMouth = null) {
  const parts = atlasFor.get(inst.k)
  if (!parts) return
  const p = inst.pose
  const turn = (p.face * p.want + 1) * HALF
  const half = phase(turn, TURN_FADES[0])
  const front = phase(turn, TURN_FADES[1])
  const halfOn = phase(turn, TURN_FADES[2])
  const side = phase(turn, TURN_FADES[3])
  half < 1 && drawHeadSide(inst, parts, p.want < 0, 1, half > 0 ? null : inMouth)
  half > 0 && front < 1 && drawHeadLetDown(inst, parts.quarter, parts.quarterJaw, p.want < 0, half)
  front > 0 && halfOn < 1 && drawHeadLetDown(inst, parts.front, parts.frontJaw, false, front)
  halfOn > 0 && side < 1 && drawHeadLetDown(inst, parts.quarter, parts.quarterJaw, p.want > 0, halfOn)
  side > 0 && drawHeadSide(inst, parts, p.want > 0, side, null)
  half > 0 && inMouth?.(inst)
}

/**
 * Draws the stripe that glows down the middle of a leg while it hunts
 * (inst.hunt: 0 … 1): along the leg's curve as it lies now, over its
 * skin (drawn with the leg, so whatever lies over the leg covers it) —
 * each of its glows one ribbon of the stripe's own batch (PolyBatch: no
 * vector made a point, as Kaplay's drawLines made at every joint).
 * @param {Object} inst - Climber instance
 * @param {Object} arm - The leg (its curve laid and measured)
 */
export function drawStripe(inst, arm) {
  if (inst.hunt < STRIPE_LEAST || !arm.len) return
  const stripe = inst.stripe
  const spine = arm.spine
  stripe.pts.length = 0
  for (let i = 0; i < SPINE_POINTS; i++) {
    const u = spine[i].s / arm.len
    u >= STRIPE_FROM && u <= STRIPE_TO && stripe.pts.push((stripe.pool[stripe.pts.length] ??= inst.k.vec2(0, 0)).set(spine[i].x, spine[i].y))
  }
  if (stripe.pts.length < 2) return
  for (let n = 0; n < STRIPE_GLOW.length; n++) {
    const [width, alpha] = STRIPE_GLOW[n]
    PolyBatch.addTaperedRibbon(stripe.batch, stripe.pts, width, width, n === STRIPE_GLOW.length - 1 ? stripe.core : stripe.color, false)
    PolyBatch.flush(stripe.batch, inst.k, alpha * inst.hunt)
  }
}

/**
 * Draws a limb's buttons on its skin: each at its share of the limb's
 * length (so they move apart as it stretches), off its middle to its
 * side, turned along it, drawn out with it and thicker as it swells.
 * @param {Object} inst - Climber instance
 * @param {Object} arm - Limb (its curve laid and measured, its buttons)
 */
export function drawButtons(inst, arm) {
  const part = atlasFor.get(inst.k)?.button
  if (!part) return
  const spine = arm.spine
  const long = Math.max(BUTTON_LONG[0], Math.min(BUTTON_LONG[1], arm.len / (A.length * BUTTON_REST)))
  for (let n = 0; n < arm.buttons.length; n++) {
    const b = arm.buttons[n]
    const at = b.u * arm.len
    let i = 1
    while (i < SPINE_POINTS - 1 && spine[i].s < at) i++
    const p = spine[i - 1]
    const q = spine[i]
    const span = q.s - p.s || 1
    const t = (at - p.s) / span
    const tx = (q.x - p.x) / span
    const ty = (q.y - p.y) / span
    const off = b.side * BUTTON_SIDE * halfWidth(arm, b.u)
    drawPart(inst, part, p.x + (q.x - p.x) * t - ty * off, p.y + (q.y - p.y) * t + tx * off, Math.atan2(ty, tx), false, long, 1, arm.swell)
  }
}

//
// A limb's half width `u` of the way along it (0 the shoulder, 1 the
// wrist): the art's, tapered, times how thick its flesh is now
// (arm.swell: thinner drawn out, thicker drawn in) — toward the wrist
// only girth.wrist of that change, so it always fits the hand — times
// the limb's own thickness (arm.own.wide: no two are alike), and thinner
// the tenser it is (life.tension.thin of it at the most; its flared root
// not: where it leaves the head, a limb is as thick whatever it does) —
// eased over its last WRIST_FLARE px to the palm's back (WRIST_HALF).
//
function halfWidth(arm, u) {
  const len = arm.len || 1
  const girth = 1 + (arm.swell - 1) * (1 - (1 - GIRTH.wrist) * u)
  const root = Math.max(0, 1 - u * len / ROOT_FLARE_LEN)
  const tense = 1 - TENSE_THIN * arm.tension * (1 - root)
  const half = HALF_W * arm.own.wide * girth * tense * (A.taper[0] + (A.taper[1] - A.taper[0]) * u) * (1 + ROOT_FLARE * root * root)
  const t = Math.max(0, Math.min(1, (1 - u) * len / WRIST_FLARE))
  return WRIST_HALF + (half - WRIST_HALF) * t * t * (3 - 2 * t)
}
//
// How lit a limb's skin is `s` px from its root (the crease there, see
// ROOT_DARK).
//
function rootLit(s) {
  const t = Math.min(1, s / ROOT_SHADE)
  return 1 - ROOT_DARK * (1 - t * t * (3 - 2 * t))
}
//
// How far a limb has come out of the head's skin `s` px from its root
// (below 0: on its rounded end): 0 at that end's tip (strip.from), all
// the way at ROOT_FADE px — eased.
//
function rootFade(strip, s) {
  const t = Math.max(0, Math.min(1, (s - strip.from) / (ROOT_FADE - strip.from)))
  return t * t * (3 - 2 * t)
}
//
// Its hair's locks (made once per climber): every point of every lock,
// where it is and where it was a step ago, and each lock's own root on
// the skull, length, thickness and way out of the scalp.
//
function hairOf(inst) {
  if (hairFor.has(inst)) return hairFor.get(inst)
  const k = inst.k
  const count = HAIR_FLANKS * HAIR_PER
  const hair = {
    x: new Float32Array(count * HAIR.joints),
    y: new Float32Array(count * HAIR.joints),
    px: new Float32Array(count * HAIR.joints),
    py: new Float32Array(count * HAIR.joints),
    back: new Float32Array(count),
    down: new Float32Array(count),
    wide: new Float32Array(count),
    long: Float32Array.from({ length: count }, (_, n) => own(n, LOCK_SEEDS.long, HAIR.long)),
    thick: Float32Array.from({ length: count }, (_, n) => own(n, LOCK_SEEDS.thick, HAIR.thick)),
    set: Float32Array.from({ length: count }, (_, n) => own(n, LOCK_SEEDS.set, HAIR.set)),
    hung: false,
    pts: [],
    uv: [],
    pool: Array.from({ length: HAIR.joints * 2 }, () => k.vec2(0, 0)),
    uvPool: Array.from({ length: HAIR.joints * 2 }, () => k.vec2(0, 0))
  }
  for (let flank = 0; flank < HAIR_FLANKS; flank++) rootLocks(hair, flank)
  hairFor.set(inst, hair)
  return hair
}
//
// A flank's locks' roots on the skull, row by row.
//
function rootLocks(hair, flank) {
  let n = flank * HAIR_PER
  for (let r = 0; r < HAIR.rows.length; r++) {
    const row = HAIR.rows[r]
    for (let i = 0; i < row.n; i++, n++) {
      const back = row.from + (row.to - row.from) * i / (row.n - 1) + own(n, LOCK_SEEDS.nudge, [-HAIR.nudge, HAIR.nudge])
      hair.back[n] = back
      hair.down[n] = HAIR.dome.top + HAIR.dome.round * (back - HAIR.dome.at) * (back - HAIR.dome.at) + row.in
      hair.wide[n] = (flank ? 1 : -1) * row.wide
    }
  }
}
//
// A lock's own value between two ends (the same for that lock always).
//
function own(n, seed, [from, to]) {
  return from + (to - from) * (Math.sin((n + 1) * LOCK_SEED * seed) * HALF + HALF)
}
//
// Moves every lock on by a frame: its root to its place on the head (as
// the head lies and is turned now), the rest falling and carried on by
// its own speed, held toward the way it leaves the scalp (less and less
// down its length), then drawn back to its length joint by joint from
// the root. A head that has jumped (it was set down elsewhere) hangs its
// hair afresh.
//
function swingHair(inst, hair) {
  const p = inst.pose
  const dt = Math.min(HAIR.dtMost, inst.k.dt())
  const c = Math.cos(p.tilt)
  const s = Math.sin(p.tilt)
  const depth = Math.sqrt(Math.max(0, 1 - p.face * p.face))
  for (let n = 0; n < HAIR_FLANKS * HAIR_PER; n++) {
    const at = n * HAIR.joints
    const lx = -hair.back[n] * p.face + hair.wide[n] * depth
    const rx = p.x + lx * c - hair.down[n] * s
    const ry = p.y + lx * s + hair.down[n] * c
    const step = HAIR.step * hair.long[n]
    const outX = -p.face * Math.cos(hair.set[n])
    const outY = Math.sin(hair.set[n])
    const wayX = (outX * c - outY * s) * (1 - HAIR.sag)
    const wayY = (outX * s + outY * c) * (1 - HAIR.sag) + HAIR.sag
    const wayLen = Math.hypot(wayX, wayY) || 1
    const setX = wayX / wayLen * step
    const setY = wayY / wayLen * step
    const fresh = !hair.hung || Math.hypot(rx - hair.x[at], ry - hair.y[at]) > HAIR.jump
    let hold = Math.min(1, HAIR.firm * dt)
    hair.x[at] = rx
    hair.y[at] = ry
    for (let j = 1; j < HAIR.joints; j++) {
      const i = at + j
      const vx = fresh ? 0 : (hair.x[i] - hair.px[i]) * HAIR.keep
      const vy = fresh ? 0 : (hair.y[i] - hair.py[i]) * HAIR.keep
      hair.px[i] = fresh ? rx : hair.x[i]
      hair.py[i] = fresh ? ry + step * j : hair.y[i]
      const x = hair.px[i] + vx + (hair.x[i - 1] + setX - hair.px[i] - vx) * hold
      const y = hair.py[i] + vy + HAIR.fall * dt * dt + (hair.y[i - 1] + setY - hair.py[i] - vy) * hold
      hold *= HAIR.stiff
      const len = Math.hypot(x - hair.x[i - 1], y - hair.y[i - 1]) || 1
      const want = fresh ? step : Math.min(step * HAIR.most, len + (step - len) * HAIR.give)
      hair.x[i] = hair.x[i - 1] + (x - hair.x[i - 1]) / len * want
      hair.y[i] = hair.y[i - 1] + (y - hair.y[i - 1]) / len * want
    }
    pushOffLegs(inst, hair, at, Math.floor(n / HAIR_PER) === (p.face < 0 ? 0 : 1))
  }
  hair.hung = true
}
//
// A lock's joints pushed out of the legs on its own side of the head.
//
function pushOffLegs(inst, hair, at, near) {
  for (let a = 0; a < inst.arms.length; a++) {
    const arm = inst.arms[a]
    if (Boolean(arm.over) !== near || !arm.len) continue
    const sp = arm.spine
    for (let j = 1; j < HAIR.joints; j++) {
      for (let k = 1; k < sp.length && sp[k - 1].s < LEG_REACH; k++) pushOff(hair, at + j, sp[k - 1], sp[k], halfWidth(arm, sp[k].s / arm.len) + LOCK_GAP)
    }
  }
}
//
// A joint of a lock moved PUSH_SHARE of the way out of a stretch of a leg
// (a to b) to `r` px off it, the way it lies from it (straight up off it
// when right on it) — its last place moved alike, so the push is no swing.
//
function pushOff(hair, i, a, b, r) {
  const ex = b.x - a.x
  const ey = b.y - a.y
  const t = Math.max(0, Math.min(1, ((hair.x[i] - a.x) * ex + (hair.y[i] - a.y) * ey) / (ex * ex + ey * ey || 1)))
  const cx = a.x + ex * t
  const cy = a.y + ey * t
  const dx = hair.x[i] - cx
  const dy = hair.y[i] - cy
  const d = Math.hypot(dx, dy)
  if (d >= r) return
  const len = Math.hypot(ex, ey) || 1
  const up = ex < 0 ? 1 : -1
  const nx = d > PUSH_LEAST ? dx / d : -ey / len * up
  const ny = d > PUSH_LEAST ? dy / d : ex / len * up
  const mx = (cx + nx * r - hair.x[i]) * PUSH_SHARE
  const my = (cy + ny * r - hair.y[i]) * PUSH_SHARE
  hair.x[i] += mx
  hair.y[i] += my
  hair.px[i] += mx
  hair.py[i] += my
}
//
// One lock as a strip through its points, root to tip, as thick as that
// lock is.
//
function drawLock(inst, part, frame, hair, n) {
  const q = frame.q
  const half = part.h * HALF * hair.thick[n]
  const at = n * HAIR.joints
  hair.pts.length = 0
  hair.uv.length = 0
  for (let j = 0; j < HAIR.joints; j++) {
    const from = at + Math.max(0, j - 1)
    const to = at + Math.min(HAIR.joints - 1, j + 1)
    const len = Math.hypot(hair.x[to] - hair.x[from], hair.y[to] - hair.y[from]) || 1
    const nx = -(hair.y[to] - hair.y[from]) / len * half
    const ny = (hair.x[to] - hair.x[from]) / len * half
    const u = q.x + (part.quad.x + part.quad.w * j / (HAIR.joints - 1)) * q.w
    hair.pts.push(hair.pool[j * 2].set(hair.x[at + j] + nx, hair.y[at + j] + ny), hair.pool[j * 2 + 1].set(hair.x[at + j] - nx, hair.y[at + j] - ny))
    hair.uv.push(hair.uvPool[j * 2].set(u, q.y + part.quad.y * q.h), hair.uvPool[j * 2 + 1].set(u, q.y + (part.quad.y + part.quad.h) * q.h))
  }
  inst.k.drawPolygon({ pts: hair.pts, uv: hair.uv, indices: stripIndices(hair.pts.length), tex: frame.tex, color: inst.color })
}
//
// One side's picture of the head (mirrored or not), what is in its mouth
// (inMouth), then its jaw over that — swollen with its breath (pose.wide,
// pose.tall), its hinge with it.
//
function drawHeadSide(inst, parts, mirrored, opacity, inMouth) {
  const p = inst.pose
  drawPart(inst, parts.head, p.x, p.y, p.tilt, mirrored, p.wide, opacity, p.tall)
  inMouth?.(inst)
  const hx = (HINGE.x - HEAD.pivot.x) * HEAD_SCALE * (mirrored ? -1 : 1) * p.wide
  const hy = (HINGE.y - HEAD.pivot.y) * HEAD_SCALE * p.tall
  const c = Math.cos(p.tilt)
  const s = Math.sin(p.tilt)
  drawPart(inst, parts.jaw, p.x + hx * c - hy * s, p.y + hx * s + hy * c, p.tilt + p.jaw * (mirrored ? 1 : -1), mirrored, p.wide, opacity, p.tall)
}
//
// The head half turned or face on (its picture and its jaw's): its jaw
// let down by the side's jaw angle; swollen with its breath.
//
function drawHeadLetDown(inst, head, jaw, mirrored, opacity) {
  const p = inst.pose
  const drop = p.jaw * JAW_REACH
  drawPart(inst, head, p.x, p.y, p.tilt, mirrored, p.wide, opacity, p.tall)
  drawPart(inst, jaw, p.x - Math.sin(p.tilt) * drop, p.y + Math.cos(p.tilt) * drop, p.tilt, mirrored, p.wide, opacity, p.tall)
}
//
// How far on (0 … 1) a turn is through one of its stretches [from, to].
//
function phase(turn, span) {
  return Math.max(0, Math.min(1, (turn - span[0]) / (span[1] - span[0])))
}
//
// A pair of the strip's vertices across the limb at a point, (nx, ny)
// each side of it (its texture `u` of the way along a tile); the vectors
// are the limb's own, reused.
//
function pushPair(inst, x, y, nx, ny, u) {
  const { arm, q, band } = inst.strip
  const i = arm.pts.length
  arm.pool[i] ??= inst.k.vec2(0, 0)
  arm.pool[i + 1] ??= inst.k.vec2(0, 0)
  arm.uvPool[i] ??= inst.k.vec2(0, 0)
  arm.uvPool[i + 1] ??= inst.k.vec2(0, 0)
  arm.pts.push(arm.pool[i].set(x + nx, y + ny), arm.pool[i + 1].set(x - nx, y - ny))
  arm.colorPool[i] ??= inst.k.rgb(0, 0, 0)
  arm.colorPool[i + 1] ??= inst.k.rgb(0, 0, 0)
  arm.colors.push(litColor(arm.colorPool[i], inst.color, inst.strip.lit), litColor(arm.colorPool[i + 1], inst.color, inst.strip.lit))
  inst.strip.mid = inst.strip.fade < 1 && inst.strip.rim ? pastOf(inst.strip, x, y) : 0
  arm.opacities.push(opacityAt(inst.strip, x + nx, y + ny), opacityAt(inst.strip, x - nx, y - ny))
  const share = Math.max(TILE_INSET, Math.min(1 - TILE_INSET, u))
  const ux = q.x + (band.x + (1 - share) * band.w) * q.w
  arm.uv.push(arm.uvPool[i].set(ux, q.y + band.y * q.h), arm.uvPool[i + 1].set(ux, q.y + (band.y + band.h) * q.h))
}
//
// How opaque a corner of a limb's strip is drawn: the strip's own fade
// there (strip.fade, see ROOT_FADE) — on the head, and on its rounded
// root end (strip.cap) wherever it lies; off the head the rest comes in
// whole over OUT_SOFT px past the outline — but a corner out past the
// outline farther than the limb's middle there (strip.mid) fades out over
// CAP_SOFT px of that, as much as the strip is still faded there.
//
function opacityAt(strip, x, y) {
  if (strip.fade >= 1 || !strip.rim) return 1
  const past = pastOf(strip, x, y)
  if (strip.cap) return strip.fade * (1 - smoothStep(past / CAP_SOFT))
  const out = smoothStep(past / OUT_SOFT)
  const corner = smoothStep((past - Math.max(0, strip.mid)) / CAP_SOFT)
  return (strip.fade + (1 - strip.fade) * out) * (1 - (1 - strip.fade) * corner)
}
//
// How far a point lies out past the head's outline (below 0: on it).
//
function pastOf(strip, x, y) {
  const lx = (x - strip.hx) * strip.c + (y - strip.hy) * strip.s
  const ly = (y - strip.hy) * strip.c - (x - strip.hx) * strip.s
  return vecLen(lx, ly) - rimAt(strip, lx, ly)
}
//
// The head as drawn this frame, for its limbs' roots (written to
// inst.strip): its middle and turn, and the outline of the view that
// shows most now — side on, half turned, face on, the other side half
// turned, the other side (as drawHead fades them) — and whether that
// picture is drawn mirrored; false before the atlas is made.
//
function headFrame(inst) {
  const p = inst.pose
  const strip = inst.strip
  const rims = atlas?.rims
  strip.hx = p.x
  strip.hy = p.y
  strip.c = Math.cos(p.tilt)
  strip.s = Math.sin(p.tilt)
  strip.rim = null
  if (!rims) return false
  const turn = (p.face * p.want + 1) * HALF
  const at = TURN_FADES.findIndex(span => turn < (span[0] + span[1]) * HALF)
  const view = at < 0 ? TURN_FADES.length : at
  strip.rim = view === 0 || view === TURN_FADES.length ? rims.side : view === 2 ? rims.front : rims.quarter
  strip.flip = view < 2 ? p.want < 0 : view > 2 && p.want > 0
  return true
}
//
// How far out the head's outline lies (world px, ROOT_RIM of it) the way
// of a point in the head's own frame (lx ahead the head's picture's
// right, ly down): between the two nearest ways it was read along.
//
function rimAt(strip, lx, ly) {
  const at = (Math.atan2(ly, strip.flip ? -lx : lx) / FULL_TURN + HALF) * RIM_ANGLES
  const i = Math.floor(at)
  const t = at - i
  return (strip.rim[i % RIM_ANGLES] * (1 - t) + strip.rim[(i + 1) % RIM_ANGLES] * t) * ROOT_RIM
}
//
// How much room a point `at` px out from the head's middle along a way
// (lx, ly: a unit vector in the head's own frame) has round it: how far
// it lies from the head's outline the nearest way — below 0 out past it.
//
function roomAt(strip, lx, ly, at) {
  const near = clearance(strip, lx * at, ly * at)
  return at < rimAt(strip, lx, ly) ? near : -near
}
//
// How far a point on the head (in the head's own frame) lies from the
// head's outline, the nearest way (its RIM_ANGLES points; ROOT_RIM of it).
//
function clearance(strip, lx, ly) {
  let best = Infinity
  for (let i = 0; i < RIM_ANGLES; i++) {
    const r = strip.rim[i] * ROOT_RIM
    best = Math.min(best, vecLen(lx - RIM_COS[i] * r * (strip.flip ? -1 : 1), ly - RIM_SIN[i] * r))
  }
  return best
}
//
// A colour `lit` as bright as `base`.
//
function litColor(out, base, lit) {
  out.r = Math.round(base.r * lit)
  out.g = Math.round(base.g * lit)
  out.b = Math.round(base.b * lit)
  return out
}
//
// The limb's root end, rounded off to a half circle: ROOT_CAP's steps
// back from its first point — each a share of its half width there — the
// strip narrowing as a circle does, down to a point; faded in from that
// point on (see ROOT_FADE).
//
function pushRoot(inst, arm, tile) {
  const p = arm.spine[0]
  const q = arm.spine[1]
  const tl = vecLen(q.x - p.x, q.y - p.y) || 1
  const tx = (q.x - p.x) / tl
  const ty = (q.y - p.y) / tl
  const half = halfWidth(arm, 0)
  const u = arm.len / tile - Math.floor(arm.len / tile)
  for (let n = 0; n < ROOT_CAP.length; n++) {
    const back = ROOT_CAP[n] * half
    const wide = Math.sqrt(1 - ROOT_CAP[n] * ROOT_CAP[n]) * half
    inst.strip.fade = rootFade(inst.strip, -back)
    pushPair(inst, p.x - tx * back, p.y - ty * back, ty * wide, -tx * wide, u)
  }
}
//
// Where a tile ends between two points: the end of one tile and the start
// of the next at the same place.
//
function pushEdge(inst, a, b, nx, ny, edgeBack, backA, backB) {
  const u = (edgeBack - backA) / ((backB - backA) || 1)
  const x = a.x + (b.x - a.x) * u
  const y = a.y + (b.y - a.y) * u
  pushPair(inst, x, y, nx, ny, 0)
  pushPair(inst, x, y, nx, ny, 1)
}
//
// The strip's triangles for a count of vertices (kept per count: a strip
// has the same few counts every frame).
//
function stripIndices(count) {
  const cached = indicesFor.get(count)
  if (cached) return cached
  const out = []
  for (let i = 0; i + 3 < count; i += 2) out.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  indicesFor.set(count, out)
  return out
}
//
// A finger with its claw: its spine laid out again from its root, each
// piece turned by the bend there (the mean of its ends' bends), the strip
// across it turned with it; then from the hand's frame (sheet px from the
// wrist) into the world — the strip's points, where they lie in the
// atlas page (its quad `q`), and the finger's middle line between them.
//
function poseFinger(inst, arm, i, part, q) {
  const k = inst.k
  const spec = FINGERS[i]
  const rig = rigs[i]
  arm.fingers[i] ??= { pts: [], uv: [], line: [] }
  const out = arm.fingers[i]
  let x = rig.points[0].x - WRIST.x
  let y = rig.points[0].y - WRIST.y
  let before = 0
  for (let j = 0; j < rig.points.length; j++) {
    const p = rig.points[j]
    const bend = arm.curl * (spec.turn * p.knee + spec.hook * p.hook)
    if (j) {
      const mid = (bend + before) * HALF
      const dx = p.x - rig.points[j - 1].x
      const dy = p.y - rig.points[j - 1].y
      x += dx * Math.cos(mid) - dy * Math.sin(mid)
      y += dx * Math.sin(mid) + dy * Math.cos(mid)
    }
    before = bend
    const nx = (p.nx * Math.cos(bend) - p.ny * Math.sin(bend)) * p.w
    const ny = (p.nx * Math.sin(bend) + p.ny * Math.cos(bend)) * p.w
    const at = j * 2
    out.pts[at] = toWorld(arm, x + nx, y + ny, out.pts[at] ?? k.vec2(0, 0))
    out.pts[at + 1] = toWorld(arm, x - nx, y - ny, out.pts[at + 1] ?? k.vec2(0, 0))
    out.uv[at] = (out.uv[at] ?? k.vec2(0, 0)).set(q.x + (part.quad.x + p.u1 * part.quad.w) * q.w, q.y + (part.quad.y + p.v1 * part.quad.h) * q.h)
    out.uv[at + 1] = (out.uv[at + 1] ?? k.vec2(0, 0)).set(q.x + (part.quad.x + p.u2 * part.quad.w) * q.w, q.y + (part.quad.y + p.v2 * part.quad.h) * q.h)
    out.line[at] = (out.pts[at].x + out.pts[at + 1].x) * HALF
    out.line[at + 1] = (out.pts[at].y + out.pts[at + 1].y) * HALF
  }
  return out
}
//
// A point of the hand's frame (sheet px from the wrist) in the world.
//
function toWorld(arm, lx, ly, v) {
  const d = arm.d
  return v.set(d.wx + (lx * d.ax - ly * d.ay) * ARM_SCALE, d.wy + (lx * d.ay + ly * d.ax) * ARM_SCALE)
}
//
// One piece of the atlas at a world point (its pivot there), turned (rad),
// maybe mirrored, `wide` of its width and `tall` of its height, as
// see-through as `opacity`.
//
function drawPart(inst, part, x, y, angle, mirrored, wide, opacity, tall = 1) {
  inst.k.drawSprite({
    sprite: SPRITE,
    quad: part.quad,
    opacity,
    width: part.w * wide,
    height: part.h * tall,
    pos: inst.v.set(x, y),
    anchor: mirrored ? part.anchorMirrored : part.anchor,
    angle: angle * DEG,
    flipX: mirrored,
    color: inst.color
  })
}
function withAnchor(k, part) {
  const ax = part.pivot.x / part.sw * 2 - 1
  const ay = part.pivot.y / part.sh * 2 - 1
  return { ...part, anchor: k.vec2(ax, ay), anchorMirrored: k.vec2(-ax, ay) }
}
//
// The atlas: the pieces baked at BAKE_OVER times their drawn size (the
// head side on and face on, each without its jaw, and the jaws; the arm's scales as one seamless
// tile, the hand cut apart), grained; per piece its quad, drawn size and
// pivot.
//
function buildAtlas() {
  const head = Atlas.piece(HEAD.piece)
  const quarter = Atlas.piece(QUARTER.piece)
  const front = Atlas.piece(FRONT.piece)
  const arm = Atlas.piece(ARM_PIECE)
  const button = Atlas.piece(BUTTON_PIECE)
  if (!head || !quarter || !front || !arm || !button) return null
  const origin = { x: 0, y: 0 }
  const items = [
    { name: 'head', src: withoutJaw(head, JAW, CAVITY), pivot: HEAD.pivot, scale: HEAD_SCALE },
    cutOut('jaw', head, origin, [JAW], boxOf(JAW), HINGE, HEAD_SCALE),
    { name: 'quarter', src: withoutJaw(quarter, QUARTER_JAW, QUARTER_JAW), pivot: QUARTER.pivot, scale: QUARTER_SCALE },
    cutOut('quarterJaw', quarter, origin, [QUARTER_JAW], boxOf(QUARTER_JAW), QUARTER.pivot, QUARTER_SCALE),
    { name: 'front', src: withoutJaw(front, FRONT_JAW, FRONT_JAW), pivot: FRONT.pivot, scale: FRONT_SCALE },
    cutOut('frontJaw', front, origin, [FRONT_JAW], boxOf(FRONT_JAW), FRONT.pivot, FRONT_SCALE),
    { name: 'band', src: armTile(arm), pivot: origin, scale: ARM_SCALE },
    { name: 'lock', src: lockPicture(arm), pivot: origin, scale: LOCK_SCALE },
    fadeBack(cutOut('palm', arm, ARM_AT, [PALM.poly], boxOf(PALM.poly), PALM.pivot, ARM_SCALE), PALM_BACK.x, WRIST.x),
    { name: 'button', src: button, pivot: { x: button.width * HALF, y: button.height * HALF }, scale: BUTTON_SCALE }
  ]
  rigs ??= FINGERS.map(fingerRig)
  FINGERS.forEach((spec, i) => items.push(cutOut(`finger${i}`, arm, ARM_AT, spec.cuts, rigs[i].box, WRIST, ARM_SCALE)))
  const sizes = items.map(it => ({ w: Math.ceil(it.src.width * it.scale * BAKE_OVER), h: Math.ceil(it.src.height * it.scale * BAKE_OVER) }))
  const w = Math.max(...sizes.map(size => size.w)) + ATLAS_GAP * 2
  const h = sizes.reduce((sum, size) => sum + size.h + ATLAS_GAP, ATLAS_GAP)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const parts = {}
  let y = ATLAS_GAP
  items.forEach((it, i) => {
    const size = sizes[i]
    ctx.drawImage(it.src, ATLAS_GAP, y, size.w, size.h)
    parts[it.name] = { quad: { x: ATLAS_GAP / w, y: y / h, w: size.w / w, h: size.h / h }, w: it.src.width * it.scale, h: it.src.height * it.scale, sw: it.src.width, sh: it.src.height, pivot: it.pivot }
    y += size.h + ATLAS_GAP
  })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return { canvas, parts, rims: { side: rimOf(head, HEAD.pivot, HEAD_SCALE), quarter: rimOf(quarter, QUARTER.pivot, QUARTER_SCALE), front: rimOf(front, FRONT.pivot, FRONT_SCALE) } }
}
//
// A head picture's outline round its middle (see RIM_ANGLES): along each
// way out from its pivot, how far (world px) it stays solid.
//
function rimOf(src, pivot, scale) {
  const { data, width, height } = src.getContext('2d').getImageData(0, 0, src.width, src.height)
  const rim = new Float32Array(RIM_ANGLES)
  for (let i = 0; i < RIM_ANGLES; i++) {
    const dx = RIM_COS[i]
    const dy = RIM_SIN[i]
    let r = 0
    for (;;) {
      const x = Math.round(pivot.x + dx * (r + 1))
      const y = Math.round(pivot.y + dy * (r + 1))
      if (x < 0 || y < 0 || x >= width || y >= height || data[(y * width + x) * 4 + 3] < RIM_SOLID) break
      r++
    }
    rim[i] = r * scale
  }
  return rim
}
//
// A head picture with its lower jaw taken out and the throat painted where
// the mouth opens (the jaw is drawn over it, turned or let down).
//
function withoutJaw(head, jaw, cavity) {
  const canvas = document.createElement('canvas')
  canvas.width = head.width
  canvas.height = head.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(head, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  fillPoly(ctx, jaw, 0, 0)
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = C.mouth
  fillPoly(ctx, cavity, 0, 0)
  return canvas
}
//
// A piece cut out of a source canvas (its top left at `at`, in the
// outlines' px) by its outlines together, on a canvas the size of its box;
// its pivot in that canvas.
//
function cutOut(name, src, at, polys, box, pivot, scale) {
  const canvas = document.createElement('canvas')
  canvas.width = box.w
  canvas.height = box.h
  const ctx = canvas.getContext('2d')
  polys.forEach(poly => fillPoly(ctx, poly, box.x, box.y))
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(src, at.x - box.x, at.y - box.y)
  return { name, src: canvas, pivot: { x: pivot.x - box.x, y: pivot.y - box.y }, scale }
}
//
// A cut piece's back faded in (see PALM_BACK): nothing at sheet X `from`
// (its box's left edge), whole from `to` on.
//
function fadeBack(piece, from, to) {
  const ctx = piece.src.getContext('2d')
  const fade = ctx.createLinearGradient(0, 0, to - from, 0)
  fade.addColorStop(0, hexAlpha(C.tint, 0))
  fade.addColorStop(1, C.tint)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, piece.src.width, piece.src.height)
  return piece
}
function fillPoly(ctx, poly, ox, oy) {
  ctx.beginPath()
  poly.forEach(([x, y]) => ctx.lineTo(x - ox, y - oy))
  ctx.closePath()
  ctx.fill()
}
//
// The box (whole px) round some points.
//
function boxOf(points) {
  const xs = points.map(pt => pt[0])
  const ys = points.map(pt => pt[1])
  const x = Math.floor(Math.min(...xs))
  const y = Math.floor(Math.min(...ys))
  return { x, y, w: Math.ceil(Math.max(...xs)) - x, h: Math.ceil(Math.max(...ys)) - y }
}
//
// A finger's strip at rest (sheet px), once per page: its spine smoothed
// (Catmull-Rom, FINGER_SUBS pieces per span), at each point its width, the
// normal across it, how far along the knuckle's bend (from where the spine
// leaves the palm) and the claw's (round its joint) have got, and where
// its two edge vertices sit in its box (0 … 1) — the box round them all.
//
function fingerRig(spec) {
  const sp = spec.spine
  const points = []
  for (let j = 0; j < sp.length - 1; j++) {
    for (let n = 0; n < FINGER_SUBS; n++) {
      const t = n / FINGER_SUBS
      const at = catmullRom(sp[Math.max(0, j - 1)], sp[j], sp[j + 1], sp[Math.min(sp.length - 1, j + 2)], t)
      points.push({ x: at[0], y: at[1], w: spec.widths[j] + (spec.widths[j + 1] - spec.widths[j]) * t })
    }
  }
  const last = sp[sp.length - 1]
  points.push({ x: last[0], y: last[1], w: spec.widths[spec.widths.length - 1] })
  let s = 0
  points.forEach((p, j) => {
    const a = points[Math.max(0, j - 1)]
    const b = points[Math.min(points.length - 1, j + 1)]
    const len = vecLen(b.x - a.x, b.y - a.y) || 1
    p.nx = (b.y - a.y) / len
    p.ny = -(b.x - a.x) / len
    j && (s += vecLen(p.x - a.x, p.y - a.y))
    p.s = s
  })
  const inPalm = points.findLastIndex(p => isInPoly(PALM.poly, p.x, p.y))
  const exitS = points[Math.min(points.length - 1, inPalm + 1)].s
  const jointS = points.reduce((a, b) => (vecLen(b.x - spec.joint.x, b.y - spec.joint.y) < vecLen(a.x - spec.joint.x, a.y - spec.joint.y) ? b : a)).s
  const edges = points.flatMap(p => [[p.x + p.nx * p.w, p.y + p.ny * p.w], [p.x - p.nx * p.w, p.y - p.ny * p.w]])
  const box = boxOf(edges)
  points.forEach((p, j) => {
    p.knee = smoothStep((p.s - exitS) / KNUCKLE_BEND)
    p.hook = smoothStep((p.s - jointS) / JOINT_BEND + HALF)
    p.u1 = (edges[j * 2][0] - box.x) / box.w
    p.v1 = (edges[j * 2][1] - box.y) / box.h
    p.u2 = (edges[j * 2 + 1][0] - box.x) / box.w
    p.v2 = (edges[j * 2 + 1][1] - box.y) / box.h
  })
  return { points, box }
}
function catmullRom(p0, p1, p2, p3, t) {
  return [0, 1].map(i => HALF * (2 * p1[i] + (p2[i] - p0[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t * t * t))
}
//
// How far along the hand (sheet px from the wrist) a finger reaches at a
// curl: its spine laid out bent as it is drawn, its farthest point.
//
function curledReach(rig, spec, curl) {
  let x = rig.points[0].x - WRIST.x
  let far = x
  let before = 0
  for (let j = 1; j < rig.points.length; j++) {
    const p = rig.points[j]
    const bend = curl * (spec.turn * p.knee + spec.hook * p.hook)
    const mid = (bend + before) * HALF
    x += (p.x - rig.points[j - 1].x) * Math.cos(mid) - (p.y - rig.points[j - 1].y) * Math.sin(mid)
    before = bend
    far = Math.max(far, x)
  }
  return far
}
function catmull(p0, p1, p2, p3, t) {
  return HALF * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
}
function smoothStep(t) {
  const c = Math.max(0, Math.min(1, t))
  return c * c * (3 - 2 * c)
}
function isInPoly(poly, x, y) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi && (inside = !inside)
  }
  return inside
}
//
// A dreadlock: a stretch of the arm's scales cut to a matted rope — its
// root rounded (left), its edges lumpy, its tip drawn in and blunt —,
// its two edges shaded and slanting creases across it.
//
function lockPicture(arm) {
  const canvas = document.createElement('canvas')
  const h = TILE.h
  canvas.width = LOCK_PX
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.beginPath()
  ctx.moveTo(0, h * HALF)
  for (let x = 0; x <= LOCK_PX; x += LOCK_STEP) ctx.lineTo(x, h * HALF - lockHalf(x, h, 0))
  for (let x = LOCK_PX; x >= 0; x -= LOCK_STEP) ctx.lineTo(x, h * HALF + lockHalf(x, h, Math.PI))
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(arm, TILE.x, TILE.y, LOCK_PX, h, 0, 0, LOCK_PX, h)
  const shade = ctx.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, C.hairShade)
  shade.addColorStop(HALF, `${C.hairShade}00`)
  shade.addColorStop(1, C.hairShade)
  ctx.globalAlpha = LOCK_SHADE
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, LOCK_PX, h)
  ctx.globalAlpha = LOCK_KNOT_ALPHA
  ctx.strokeStyle = C.hairShade
  ctx.lineWidth = LOCK_KNOT_W
  ctx.beginPath()
  for (let x = LOCK_KNOT; x < LOCK_PX; x += LOCK_KNOT) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x + LOCK_KNOT_SLANT, h)
  }
  ctx.stroke()
  return canvas
}
//
// A dreadlock's half width `x` sheet px from its root: its body's, lumpy
// (`phase` sets one edge's lumps off the other's), rounded at the root
// and drawn in toward the tip, rounded there too.
//
function lockHalf(x, h, phase) {
  const lumps = LOCK_LUMPS.reduce((sum, [share, wave]) => sum + share * Math.sin(x / wave * Math.PI * 2 + phase), 0)
  const tip = LOCK_TIP + (1 - LOCK_TIP) * Math.min(1, (LOCK_PX - x) / LOCK_TIP_PX)
  const round = Math.sqrt(Math.min(1, x / LOCK_ROUND) * Math.min(1, (LOCK_PX - x) / LOCK_ROUND))
  return h * HALF * (LOCK_BODY + lumps) * tip * round
}
//
// The arm's scales as a tile that repeats along it without a seam: TILE
// of the arm piece, its last TILE_BLEND columns faded into the columns
// just before its first (so its end runs on into its start).
//
function armTile(arm) {
  const canvas = document.createElement('canvas')
  canvas.width = TILE.w
  canvas.height = TILE.h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(arm, TILE.x, TILE.y, TILE.w, TILE.h, 0, 0, TILE.w, TILE.h)
  const over = document.createElement('canvas')
  over.width = TILE_BLEND
  over.height = TILE.h
  const octx = over.getContext('2d')
  octx.drawImage(arm, TILE.x - TILE_BLEND, TILE.y, TILE_BLEND, TILE.h, 0, 0, TILE_BLEND, TILE.h)
  const fade = octx.createLinearGradient(0, 0, TILE_BLEND, 0)
  fade.addColorStop(0, hexAlpha(C.tint, 0))
  fade.addColorStop(1, C.tint)
  octx.globalCompositeOperation = 'destination-in'
  octx.fillStyle = fade
  octx.fillRect(0, 0, TILE_BLEND, TILE.h)
  ctx.drawImage(over, TILE.w - TILE_BLEND, 0)
  return canvas
}
function hexAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(2, '0')
}
