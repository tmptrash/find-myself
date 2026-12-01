import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import { closeness, creatureColors, eyeVeins, addVeinedEye, addStalk, addThorns, addBlade, fillArc, makePoints } from '../utils/cave-creature-paint.js'
//
// The stalk-eyes along the corridors under the lake: the forest's
// stalk-eye grown hostile, each drawn `scale` times as big as its art (its
// stalk, thorns, blades and eye, and how far its stab reaches). A tall blood-red contoured stalk with a lit line — thorns
// along it instead of the forest one's little side buds — out of a tuft of
// blades, topped by one big bloodshot eye whose red veins run in deep
// toward its iris. Each joint sways a little behind the one below it. The
// eye watches the hero within WATCH_REACH (else looks about); as he comes
// closer (TENSE_FAR → TENSE_NEAR, eased at TENSE_EASE per second) it sways
// faster and its pupil shrinks to a point — and it bows down toward him
// (see LEAN). A hero who lingers by it is stabbed with its thorns (see
// STAB_AFTER). An impulse come up its roots enrages it (see RAGE).
// Drawn live in one polygon batch, just behind the hero.
//
const Z = CFG.visual.zIndex.player - 0.5
const WATCH_REACH = 800
const TENSE_FAR = 600
const TENSE_NEAR = 200
const TENSE_EASE = 2
//
// Stalk: segments, segment length, widths, contour, lit line; at rest it
// leans REST_LEAN rad (toward the exit, where the hero comes from) and
// bows REST_BEND. Sway SWAY rad at
// SWAY_SPEED (faster by TENSE_SWAY_SPEED when tense), each joint
// SWAY_LAG behind the one below.
//
const SEGMENTS = 9
const SEG_LEN = 28
const W_BASE = 11
const W_TIP = 6
const CONTOUR_PAD = 2.4
const LIGHT_FRAC = 0.35
const REST_LEAN = -0.18
const REST_BEND = 0.3
const SWAY = 0.08
const SWAY_SPEED = 1.1
const TENSE_SWAY_SPEED = 2.4
const SWAY_LAG = 0.55
const THORNS = { step: 16, len: 15, tipLen: 9, from: 0.08, to: 0.9 }
//
// It bows toward the hero as he comes near: nothing from LEAN_FAR px off
// its foot, the whole stalk bent LEAN rad his way (its tip turned that
// much) at LEAN_NEAR px, eased at LEAN_EASE per second.
//
const LEAN_FAR = 520
const LEAN_NEAR = 170
const LEAN = 1.15
const LEAN_EASE = 3
//
// The stab. A victim (the hero, not while he is safe) who stops within
// STAB_R px (times its scale) of its foot — moving under STAB_STILL px/s; one who runs past
// is let be — for STAB_AFTER s on end is stabbed: it rears back
// (STAB_BACK rad the other way, STAB_WIND s), lashes down at him
// (STAB_HIT s) — the stalk bent just so far (STAB_BOW_MIN … STAB_BOW_MAX
// rad, the best of STAB_TRIES tried) that its eye comes down on him (never
// into the ground), its thorns STAB_THORNS times as long — holds there
// STAB_HOLD s and rises
// again over STAB_RECOVER s. He is hit (onStab) only where it comes down:
// on the side it bows to, within STAB_EYE_R px (times its scale) of its
// eye as it lands and STAB_HIT_R px of its foot — one who got round to
// its other side, or out from under it, is missed. Then it rests
// STAB_REST s before it counts again.
//
const STAB_R = 190
const STAB_HIT_R = 250
const STAB_EYE_R = 110
const STAB_AFTER = 2
const STAB_STILL = 40
const STAB_BACK = 0.55
const STAB_WIND = 0.24
const STAB_HIT = 0.09
const STAB_HOLD = 0.4
const STAB_RECOVER = 0.8
const STAB_REST = 2.5
const STAB_BOW_MIN = 1.3
const STAB_BOW_MAX = 3.4
const STAB_TRIES = 28
const STAB_THORNS = 1.8
//
// Enraged (an impulse has come up its roots: enrage): the impulse first
// runs on up the stalk (SURGE s, a glow SURGE_R of the eye's radius round,
// its core SURGE_CORE of that), then it flinches — a shudder of JOLT rad
// at JOLT_HZ rad/s, dying away at JOLT_FADE per s — and is furious for
// RAGE s (eased in and out at RAGE_EASE per s): tense whatever the hero's
// distance, its eye swollen RAGE_BULGE bigger, bowing at him from
// RAGE_REACH times as far off, and stabbing him within RAGE_REACH times
// its reach after RAGE_AFTER s by it, moving or not, resting RAGE_REST s
// between stabs.
//
const SURGE = 0.35
const SURGE_R = 0.55
const SURGE_CORE = 0.45
const JOLT = 0.14
const JOLT_HZ = 19
const JOLT_FADE = 1.6
const RAGE = 7
const RAGE_EASE = 4
const RAGE_BULGE = 0.18
const RAGE_REACH = 1.3
const RAGE_AFTER = 0.6
const RAGE_REST = 1
//
// The eye: radius, contour, veins (reaching in to VEIN_INNER of the
// radius), pupil share (relaxed → tense), how far the pupil moves off
// centre, wander clock, look easing, blink clock.
//
const EYE_R = 22
const EYE_CONTOUR = 1.8
const EYE_VEINS = 4
const VEIN_INNER = 0.3
const PUPIL_RELAXED = 0.34
const PUPIL_TENSE = 0.2
const LOOK_FRAC = 0.42
const WANDER_MIN = 1.5
const WANDER_RANGE = 3
const LOOK_EASE = 6
const BLINK_MIN = 5
const BLINK_RANGE = 8
const BLINK_SEC = 0.26
const SEED = 4251
//
// Tuft of blades at its foot (`dx` off it, `angle`, `len`, widest `w`).
//
const BLADES = [
  { dx: -10, angle: -2.5, len: 44, w: 8, phase: 0.6 },
  { dx: -4, angle: -2, len: 60, w: 9, phase: 1.7 },
  { dx: 3, angle: -1.25, len: 54, w: 9, phase: 2.5 },
  { dx: 9, angle: -0.7, len: 38, w: 7, phase: 0.2 }
]
const BLADE_SEGMENTS = 8
const BLADE_BEND = 0.3
const BLADE_SWAY = 0.05
const BLADE_SWAY_SPEED = 1.2
const CULL_PAD = 80

/**
 * Creates a stalk-eye standing on the ground at a point.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Foot X (world)
 * @param {number} cfg.y - Foot Y (ground line)
 * @param {number} [cfg.scale=1] - How big it is drawn (and how far it stabs)
 * @param {number} [cfg.seed] - Its own sway and veins (else all alike)
 * @param {() => ({x: number, y: number}|null)} cfg.getHeroPos - Hero centre, null when there is none
 * @param {() => ({x: number, y: number}|null)} [cfg.getVictim] - The hero while he may be stabbed (null: none, or safe for now)
 * @param {() => void} [cfg.onStab] - Its thorns have hit the victim
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @returns {Object} Stalk-eye inst
 */
export function create(cfg) {
  const { k, x, y } = cfg
  const scale = cfg.scale ?? 1
  const rng = createSeededRandom(cfg.seed ?? SEED)
  const inst = {
    k,
    x,
    y,
    segLen: SEG_LEN * scale,
    wBase: W_BASE * scale,
    wTip: W_TIP * scale,
    thornLen: THORNS.len * scale,
    thornTip: THORNS.tipLen * scale,
    stabR: STAB_R * scale,
    stabHitR: STAB_HIT_R * scale,
    stabEyeR: STAB_EYE_R * scale,
    getHeroPos: cfg.getHeroPos,
    getVictim: cfg.getVictim ?? null,
    onStab: cfg.onStab ?? null,
    getView: cfg.getView,
    tension: 0,
    bow: 0,
    nearFor: 0,
    restFor: 0,
    surge: -1,
    rage: 0,
    fury: 0,
    jolt: 0,
    joltT: 0,
    eyeR: EYE_R * scale,
    surgeColor: getRGB(k, CAVE_CFG.creature.rootPulse),
    surgeCore: getRGB(k, CAVE_CFG.creature.rootPulseCore),
    stab: { on: false, t: 0, side: 1, from: 0, bow: 0, hit: false },
    victimAt: { x: 0, y: 0 },
    tip: { x: 0, y: 0 },
    thorns: { ...THORNS, step: THORNS.step * scale, len: THORNS.len * scale, tipLen: THORNS.tipLen * scale },
    time: rng() * Math.PI * 2,
    pts: makePoints(SEGMENTS),
    blades: BLADES.map(def => ({ ...def, dx: def.dx * scale, len: def.len * scale, w: def.w * scale, pts: makePoints(BLADE_SEGMENTS) })),
    eye: { x: 0, y: 0, r: EYE_R * scale, lookX: 0, lookY: 0, pupilR: 0, close: 0, lidFromSide: true, veins: eyeVeins(rng, EYE_VEINS, VEIN_INNER) },
    wanderAt: 0,
    wanderX: 0,
    wanderY: 0,
    blinkWait: BLINK_MIN + rng() * BLINK_RANGE,
    blinkT: -1,
    batch: PolyBatch.create(),
    colors: creatureColors(k),
    hidden: false
  }
  k.add([
    k.z(Z),
    {
      draw() {
        onDraw(inst)
      }
    }
  ])
  return inst
}

/**
 * Sways the stalk and turns the eye. Call once per frame.
 * @param {Object} inst - Stalk-eye inst
 */
export function onUpdate(inst) {
  const dt = inst.k.dt()
  const hero = inst.getHeroPos()
  const dist = hero ? Math.hypot(hero.x - inst.x, hero.y - inst.y) : Infinity
  updateRage(inst, dt)
  inst.tension += (Math.max(inst.fury, closeness(TENSE_FAR, TENSE_NEAR, dist)) - inst.tension) * Math.min(1, dt * TENSE_EASE)
  inst.time += dt * (1 + (TENSE_SWAY_SPEED - 1) * inst.tension)
  watchVictim(inst, dt)
  inst.stab.on ? runStab(inst, dt) : leanToward(inst, hero, dist, dt)
  poseStalk(inst)
  inst.blades.forEach(blade => poseBlade(inst, blade))
  aimEye(inst, hero, dist, dt)
  tickBlink(inst, dt)
}

/**
 * An impulse has come up its roots to its foot: it runs on up the stalk
 * to the eye, which flinches and turns on the hero for a while (see RAGE).
 * @param {Object} inst - Stalk-eye inst
 */
export function enrage(inst) {
  inst.surge < 0 && (inst.surge = 0)
}
//
// Its rage: the impulse climbing the stalk, the flinch as it gets to the
// eye, the fury after (and the eye swollen with it).
//
function updateRage(inst, dt) {
  if (inst.surge >= 0) {
    inst.surge += dt / SURGE
    inst.surge >= 1 && flinch(inst)
  }
  inst.rage = Math.max(0, inst.rage - dt)
  inst.jolt = Math.max(0, inst.jolt - JOLT_FADE * dt)
  inst.joltT += dt
  inst.fury += ((inst.rage > 0 ? 1 : 0) - inst.fury) * Math.min(1, RAGE_EASE * dt)
  inst.eye.r = inst.eyeR * (1 + RAGE_BULGE * inst.fury)
}
function flinch(inst) {
  inst.surge = -1
  inst.rage = RAGE
  inst.jolt = 1
}
//
// How long a victim has stood by it: STAB_AFTER s within STAB_R px of
// its foot, all but still, and it stabs (not while it stabs already or
// rests after one) — enraged, RAGE_AFTER s within its longer reach,
// still or not.
//
function watchVictim(inst, dt) {
  inst.restFor = Math.max(0, inst.restFor - dt)
  const victim = inst.stab.on || inst.restFor > 0 ? null : inst.getVictim?.()
  const last = inst.victimAt
  const raging = inst.rage > 0
  const near = Boolean(victim) && Math.hypot(victim.x - inst.x, victim.y - inst.y) <= inst.stabR * reachOf(inst)
  const still = near && (raging || Math.hypot(victim.x - last.x, victim.y - last.y) <= STAB_STILL * dt)
  last.x = victim ? victim.x : last.x
  last.y = victim ? victim.y : last.y
  inst.nearFor = still ? inst.nearFor + dt : 0
  still && inst.nearFor >= (raging ? RAGE_AFTER : STAB_AFTER) && startStab(inst, victim)
}
//
// How much farther it reaches now (1 … RAGE_REACH, by its fury).
//
function reachOf(inst) {
  return 1 + (RAGE_REACH - 1) * inst.fury
}
//
// The stab begins: toward the victim's side, the bow picked that brings
// the eye down nearest him.
//
function startStab(inst, victim) {
  const stab = inst.stab
  const side = victim.x < inst.x ? -1 : 1
  let best = Infinity
  stab.bow = STAB_BOW_MIN * side
  for (let n = 0; n < STAB_TRIES; n++) {
    const bow = STAB_BOW_MIN + (STAB_BOW_MAX - STAB_BOW_MIN) * n / (STAB_TRIES - 1)
    const tip = tipAt(inst, bow, inst.tip)
    const d = Math.hypot(tip.x - (victim.x - inst.x) * side, tip.y - (victim.y - inst.y))
    if (tip.y > -inst.eye.r || d >= best) continue
    best = d
    stab.bow = bow * side
  }
  stab.on = true
  stab.t = 0
  stab.side = side
  stab.from = inst.bow
  stab.hit = false
  inst.nearFor = 0
}
//
// Where the stalk's tip ends, bowed `bow` rad to the right: to the right
// of its foot (x) and below it (y), written to `out`.
//
function tipAt(inst, bow, out) {
  out.x = 0
  out.y = 0
  for (let i = 1; i <= SEGMENTS; i++) {
    const a = -Math.PI / 2 + bow * i / SEGMENTS
    out.x += Math.cos(a) * inst.segLen
    out.y += Math.sin(a) * inst.segLen
  }
  return out
}
//
// The stab runs on: back, down on the victim (who is hit if still near),
// held, up again — its thorns long while it is down.
//
function runStab(inst, dt) {
  const stab = inst.stab
  stab.t += dt
  const back = -stab.side * STAB_BACK
  const down = stab.t - STAB_WIND
  const up = down - STAB_HIT - STAB_HOLD
  if (down < 0) inst.bow = stab.from + (back - stab.from) * ease(stab.t / STAB_WIND)
  else if (up < 0) inst.bow = back + (stab.bow - back) * Math.min(1, down / STAB_HIT) ** 2
  else inst.bow = stab.bow * (1 - ease(up / STAB_RECOVER))
  const long = down < 0 ? 0 : up < 0 ? Math.min(1, down / STAB_HIT) : 1 - Math.min(1, up / STAB_RECOVER)
  inst.thorns.len = inst.thornLen * (1 + (STAB_THORNS - 1) * long)
  inst.thorns.tipLen = inst.thornTip * (1 + (STAB_THORNS - 1) * long)
  down >= STAB_HIT && !stab.hit && hitVictim(inst)
  if (up < STAB_RECOVER) return
  stab.on = false
  inst.restFor = inst.rage > 0 ? RAGE_REST : STAB_REST
}
function hitVictim(inst) {
  const victim = inst.getVictim?.()
  inst.stab.hit = true
  if (!victim || (victim.x - inst.x) * inst.stab.side < 0) return
  const nearFoot = Math.hypot(victim.x - inst.x, victim.y - inst.y) <= inst.stabHitR * reachOf(inst)
  const nearEye = Math.hypot(victim.x - inst.eye.x, victim.y - inst.eye.y) <= inst.stabEyeR * reachOf(inst)
  nearFoot && nearEye && inst.onStab?.()
}
function ease(t) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}
//
// It bows toward the hero by how near he is (see LEAN; enraged, from
// farther off), eased.
//
function leanToward(inst, hero, dist, dt) {
  const reach = reachOf(inst)
  const want = hero ? Math.sign(hero.x - inst.x) * LEAN * closeness(LEAN_FAR * reach, LEAN_NEAR * reach, dist) : 0
  inst.bow += (want - inst.bow) * Math.min(1, dt * LEAN_EASE)
}
//
// Joint by joint from the foot: each turns by its share of the bow — its
// own at rest (less the more it bows at the hero), and the bow at him —
// and sways a little behind the one below (shuddering as it flinches).
//
function poseStalk(inst) {
  const pts = inst.pts
  const relax = Math.max(0, 1 - Math.abs(inst.bow) / LEAN)
  pts[0].x = inst.x
  pts[0].y = inst.y
  for (let i = 1; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS
    const sway = (Math.sin(inst.time * SWAY_SPEED - i * SWAY_LAG) * SWAY + Math.sin(inst.joltT * JOLT_HZ - i * SWAY_LAG) * JOLT * inst.jolt) * u
    const a = -Math.PI / 2 + (REST_LEAN + REST_BEND * u) * relax + sway + inst.bow * u
    pts[i].x = pts[i - 1].x + Math.cos(a) * inst.segLen
    pts[i].y = pts[i - 1].y + Math.sin(a) * inst.segLen
  }
  inst.eye.x = pts[SEGMENTS].x
  inst.eye.y = pts[SEGMENTS].y
}
function poseBlade(inst, blade) {
  const sway = Math.sin(inst.time * BLADE_SWAY_SPEED + blade.phase) * BLADE_SWAY
  fillArc(blade.pts, inst.x + blade.dx, inst.y, blade.angle + sway, BLADE_BEND * Math.sign(Math.cos(blade.angle)), 1, blade.len / BLADE_SEGMENTS)
}
//
// The pupil glides onto the hero (in reach) or to a spot it looks at.
//
function aimEye(inst, hero, dist, dt) {
  const eye = inst.eye
  const reach = eye.r * LOOK_FRAC
  let tx = inst.wanderX
  let ty = inst.wanderY
  if (hero && dist < WATCH_REACH) {
    const d = Math.hypot(hero.x - eye.x, hero.y - eye.y) || 1
    tx = (hero.x - eye.x) / d * reach
    ty = (hero.y - eye.y) / d * reach
  } else {
    tickWander(inst, reach)
  }
  const ease = Math.min(1, dt * LOOK_EASE)
  eye.lookX += (tx - eye.lookX) * ease
  eye.lookY += (ty - eye.lookY) * ease
  eye.pupilR = eye.r * (PUPIL_RELAXED + (PUPIL_TENSE - PUPIL_RELAXED) * inst.tension)
}
function tickWander(inst, reach) {
  if (inst.k.time() < inst.wanderAt) return
  const a = Math.random() * Math.PI * 2
  const r = Math.random() * reach
  inst.wanderX = Math.cos(a) * r
  inst.wanderY = Math.sin(a) * r
  inst.wanderAt = inst.k.time() + WANDER_MIN + Math.random() * WANDER_RANGE
}
function tickBlink(inst, dt) {
  if (inst.blinkT >= 0) {
    inst.blinkT += dt / BLINK_SEC
    inst.blinkT >= 1 && (inst.blinkT = -1, inst.blinkWait = BLINK_MIN + Math.random() * BLINK_RANGE)
  } else {
    inst.blinkWait -= dt
    inst.blinkWait <= 0 && (inst.blinkT = 0)
  }
  inst.eye.close = inst.blinkT >= 0 ? Math.sin(Math.PI * inst.blinkT) : 0
}
//
// Blades, the stalk, its thorns, the impulse climbing it, then the eye —
// one batch.
//
function onDraw(inst) {
  if (inst.hidden) return
  const view = inst.getView()
  if (inst.x + CULL_PAD < view.left || inst.x - CULL_PAD > view.right || inst.y < view.top || inst.y - SEGMENTS * inst.segLen - CULL_PAD > view.bottom) return
  const { batch, colors } = inst
  addStalk(batch, inst.pts, inst.wBase, inst.wTip, colors, CONTOUR_PAD, LIGHT_FRAC)
  addThorns(batch, inst.pts, inst.wBase, inst.wTip, inst.thorns, colors)
  inst.blades.forEach(blade => addBlade(batch, blade.pts, blade.w, colors))
  inst.surge >= 0 && addSurge(inst)
  addVeinedEye(batch, inst.eye, colors, EYE_CONTOUR)
  PolyBatch.flush(batch, inst.k)
}
//
// The impulse on its way up the stalk: a glow with a hot core at its
// place between the stalk's joints.
//
function addSurge(inst) {
  const at = inst.surge * SEGMENTS
  const i = Math.min(SEGMENTS - 1, Math.floor(at))
  const a = inst.pts[i]
  const b = inst.pts[i + 1]
  const x = a.x + (b.x - a.x) * (at - i)
  const y = a.y + (b.y - a.y) * (at - i)
  const r = inst.eyeR * SURGE_R
  PolyBatch.addDisc(inst.batch, x, y, r, inst.surgeColor)
  PolyBatch.addDisc(inst.batch, x, y, r * SURGE_CORE, inst.surgeCore)
}
