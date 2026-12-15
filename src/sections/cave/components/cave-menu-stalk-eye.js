import * as PolyBatch from '../../../utils/poly-batch.js'
import { droopStalk, wrinklesOf, wrinkleStalk, getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import { creatureColors, driedInto, addBulbEye, addStalk, addStalkVein, addLeaflets, makePoints, LID_POOL } from '../utils/cave-creature-paint.js'
//
// Cave section icon on the menu: the level's stalk-eye (cave-stalk-eye.js)
// cut short and calm, as the forest icon is the forest's — a rose
// contoured stalk with a lit line and an ochre vein up it, small round
// leaves along it, swaying a little, topped by its eye in a fleshy bulb
// (tufts on its back, lit top), open over its whole head, behind lids that shut from above; its pupil
// follows the hero and it blinks now and then. Drawn live with the cave
// creatures' look (cave-creature-paint.js), in icon px round the pose's
// centre (scaled with the pose).
//
// The stalk: its foot ICON_FOOT_Y below the centre, laid through POINTS
// points up to the eye ICON_EYE_Y above it, bowed STALK_BOW px; it sways
// SWAY_PX at the eye (SWAY_SPEED rad/s), less toward the foot.
//
export const ICON_FOOT_Y = 40
const ICON_EYE_Y = -20
const POINTS = 16
const STALK_BOW = 4
const W_BASE = 7
const W_TIP = 4
const CONTOUR_PAD = 2
const LIGHT_FRAC = 0.35
const SWAY_PX = 2.5
const SWAY_SPEED = 1.4
//
// Up the stalk (icon px): its leaves (LEAFLETS: one every `step` px
// between its `from` and `to` shares, `len` long, `w` of that wide) and
// its vein (VEIN: `w` wide, wandering `wave` of its half width off its
// middle, `apart` rad a point).
//
const LEAFLETS = { step: 9, len: 7, w: 0.62, from: 0.1, to: 0.8 }
const VEIN = { w: 0.9, wave: 0.45, apart: 0.35 }
//
// The eye: its ball's radius (its bulb round it as the level's), the
// pupil's share of it, how far of it the pupil looks off its middle, its
// contour.
//
const EYE_R = 14
const PUPIL_SHARE = 0.3
const LOOK_FRAC = 0.42
const EYE_CONTOUR = 1.8
const SEED = 4252
//
// Blinks: a pause of BLINK_MIN..MAX s, then the lids shut and open again
// over BLINK_SEC.
//
const BLINK_MIN = 2.5
const BLINK_MAX = 6
const BLINK_SEC = 0.2
//
// An eye told to close (cfg.isOpen) shuts its lids and opens them again at
// LID_RATE per second, eased — and dries as far as it is shut (a level
// not chosen: only the chosen one keeps its life): its colours go the cave
// level's withered brown (driedInto: CAVE_CFG.creature.dry, each at its
// own lightness, as a withered stalk-eye does), its stalk droops
// (droopStalk), crooked (wrinkleStalk: WRINKLE_PX at its tip), and sways no
// more, its eye shrunk by DRY_SHRINK.
//
const WRINKLE_PX = 6
const DRY_SHRINK = 0.18
const LID_RATE = 8

/**
 * Creates the menu cave stalk-eye icon.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.z - Draw layer z
 * @param {function(): {x: number, y: number, scale: number, footY?: number}} cfg.getPose - Icon centre and scale; `footY`, if given: its stalk's foot stays there whatever the scale (it grows up from it)
 * @param {function(): ({x: number, y: number}|null)} cfg.getLookAt - Point the pupil follows (null: straight ahead)
 * @param {function(): boolean} cfg.isVisible - False hides the icon (scene leave)
 * @param {function(): boolean} [cfg.isOpen] - False shuts its eye (open when left out)
 * @returns {Object} Stalk-eye icon inst
 */
export function create(cfg) {
  const { k } = cfg
  const inst = {
    k,
    getPose: cfg.getPose,
    getLookAt: cfg.getLookAt,
    isVisible: cfg.isVisible,
    isOpen: cfg.isOpen ?? (() => true),
    batch: PolyBatch.create(),
    colors: creatureColors(k),
    points: makePoints(POINTS),
    veinPts: makePoints(POINTS),
    leaflets: { ...LEAFLETS },
    vein: { ...VEIN },
    eye: { x: 0, y: 0, r: 0, lookX: 0, lookY: 0, pupilR: 0, close: 0, squint: 0, way: -Math.PI / 2, lit: { x: 0, y: 0, r: 0 }, rim: { pool: makePoints(LID_POOL), run: [] } },
    time: 0,
    blinkWait: randomIn(BLINK_MIN, BLINK_MAX),
    blinkT: 0,
    shut: 0,
    dried: {},
    dryTo: getRGB(k, CAVE_CFG.creature.dry),
    wrinkles: wrinklesOf(POINTS + 1)
  }
  k.add([
    k.z(cfg.z),
    {
      update() {
        onUpdate(inst)
      },
      draw() {
        onDraw(inst)
      }
    }
  ])
  return inst
}
//
// Sway time, the lids shut or opened as told, and while open the blink:
// wait, then shut and open over BLINK_SEC.
//
function onUpdate(inst) {
  const dt = inst.k.dt()
  const open = inst.isOpen()
  inst.time += dt
  inst.shut += ((open ? 0 : 1) - inst.shut) * Math.min(1, dt * LID_RATE)
  inst.eye.close = Math.max(inst.shut, open ? blink(inst, dt) : 0)
}
function blink(inst, dt) {
  if (inst.blinkT > 0) {
    inst.blinkT = Math.max(0, inst.blinkT - dt)
    return Math.sin(Math.PI * (1 - inst.blinkT / BLINK_SEC))
  }
  inst.blinkWait -= dt
  if (inst.blinkWait > 0) return 0
  inst.blinkWait = randomIn(BLINK_MIN, BLINK_MAX)
  inst.blinkT = BLINK_SEC
  return 0
}
//
// The stalk with its lit line, its vein and its leaves, then the eye in its bulb on top, turned the way the stalk
// runs into it.
//
function onDraw(inst) {
  if (!inst.isVisible()) return
  const pose = inst.getPose()
  const s = pose.scale
  const pts = stalkPoints(inst, pose)
  const { batch, eye } = inst
  const colors = driedInto(inst.k, inst.colors, inst.dryTo, inst.shut, inst.dried)
  scaleParts(inst, s)
  addStalk(batch, pts, W_BASE * s, W_TIP * s, colors, CONTOUR_PAD * s, LIGHT_FRAC)
  addStalkVein(batch, pts, inst.veinPts, W_BASE * s, W_TIP * s, inst.vein, SEED, colors.stalkVein)
  addLeaflets(batch, pts, W_BASE * s, W_TIP * s, inst.leaflets, colors, 1)
  const top = pts[POINTS]
  const below = pts[POINTS - 1]
  eye.x = top.x
  eye.y = top.y
  eye.r = EYE_R * s * (1 - inst.shut * DRY_SHRINK)
  eye.pupilR = eye.r * PUPIL_SHARE
  eye.way = Math.atan2(top.y - below.y, top.x - below.x)
  lookAt(eye, inst.getLookAt())
  addBulbEye(batch, eye, colors, EYE_CONTOUR * s)
  PolyBatch.flush(batch, inst.k)
}
//
// Points from the foot up to the eye: a gentle bow plus the sway, both
// growing toward the eye.
//
function stalkPoints(inst, pose) {
  const s = pose.scale
  const sway = Math.sin(inst.time * SWAY_SPEED) * SWAY_PX * (1 - inst.shut)
  const footY = pose.footY ?? pose.y + ICON_FOOT_Y * s
  inst.points.forEach((p, i) => {
    const u = i / POINTS
    p.x = pose.x + (Math.sin(Math.PI * u) * STALK_BOW + sway * u * u) * s
    p.y = footY + (ICON_EYE_Y - ICON_FOOT_Y) * u * s
  })
  wrinkleStalk(inst.points, inst.wrinkles, inst.shut, WRINKLE_PX * s)
  droopStalk(inst.points, inst.shut)
  return inst.points
}
//
// The stalk's leaves and vein at the pose's scale.
//
function scaleParts(inst, s) {
  inst.leaflets.step = LEAFLETS.step * s
  inst.leaflets.len = LEAFLETS.len * s
  inst.vein.w = VEIN.w * s
}
//
// The pupil turned toward the look-at point, as far as LOOK_FRAC of the
// ball off its middle.
//
function lookAt(eye, look) {
  eye.lookX = 0
  eye.lookY = 0
  if (!look) return
  const dx = look.x - eye.x
  const dy = look.y - eye.y
  const dist = Math.hypot(dx, dy) || 1
  const reach = Math.min(dist, eye.r * LOOK_FRAC)
  eye.lookX = dx / dist * reach
  eye.lookY = dy / dist * reach
}
function randomIn(min, max) {
  return min + Math.random() * (max - min)
}
