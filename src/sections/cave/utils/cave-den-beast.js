import * as DenRoot from '../components/cave-den-root.js'
import * as Haggy from '../components/cave-haggy.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as Nav from './cave-haggy-nav.js'
import * as Layout from './cave-layout.js'
//
// What the cave's climber (cave-haggy.js) is about: it lives in the last hall. It paces the bank between the
// muddy pool and the lake to and fro (PHASE.PACE), and climbs off it along the underside of the ramp over it (HOME): over the
// pool to its left part, over the lake to the ramp's lip — there only till the big root has come down (HOME_CUT) —, from one of these
// places (ENDS) to any other. It feels the hero anywhere on the bank (ZONE) — a clean one it rushes at and eats;
// covered with mud he is foul to it (prey `foul`): it feels him over and draws its hand back, and does not
// hear him off its bank at all.
//
// Once the big root hangs over the lake (cave-den-root.js) and there is enough running about on the far
// bank — the hero's, its newt's: HEARD s of it, the two at once counting twice — it comes over by the
// root (COME) for it, and runs into the stalk-eye there. It fights it (FIGHT), tears it out, roots and all
// (PULL), throws it aside (FLING) and goes back to its own bank (BACK), never to come over again. While it
// is busy with all that it does not mind the hero — but coming over, it takes a clean one
// that it runs into, one alone.
//
export const PHASE = { PACE: 'pace', COME: 'come', FIGHT: 'fight', PULL: 'pull', FLING: 'fling', BACK: 'back' }
export const START = { x: 2790, y: 3460 }
export const ROOMY = 6
export const BANK = { x1: 2612, x2: 2950, y1: 3380, y2: 3600 }
export const HOME = { x1: 2380, x2: 3118, y1: 3320, y2: 3600 }
const HOME_CUT = { ...HOME, x2: BANK.x2 }
const ENDS = [{ ...BANK, x2: 2690 }, { ...BANK, x1: 2870 }, { ...HOME, x2: 2470 }, { ...HOME, x1: 3030 }]
const LIP_END = 3
const ZONE = { x1: 2606, x2: 2958, y1: 3400, y2: 3640 }
const CROSSING = { x1: 2612, x2: 4000, y1: 3300, y2: 3600 }
const HEARD = 3.2
const HEARD_FADE = 0.25
const CALL_EVERY = 0.8
const COME_MOST = 30
//
// It has the eye once its head is within AT_EYE px of its foot across or a hand of it on its stalk; it stands up to it from there,
// AT_SIDE px to its left, its hands going for the stalk AT_UP px over the foot. A blow falls
// every BLOW..+RANGE s, wrenching its body by WRENCH px/s.
//
const AT_EYE = 150
const AT_SIDE = 60
const AT_UP = 110
const FIGHT_TIME = 4.2
const BLOW = 0.34
const BLOW_RANGE = 0.3
const WRENCH = 260
//
// Torn out: up PULL_UP px in PULL_TIME s by jerks (JERKS of them); then thrown over to the right:
// FLING_X px across in an arc FLING_UP px high, turning by FLING_TURN rad, to lie there, dry.
//
const PULL_TIME = 1.5
const PULL_UP = 96
const JERKS = 3
const FLING_TIME = 0.95
const FLING_X = 84
const FLING_UP = 70
const FLING_TURN = Math.PI / 2
const LIES_OVER = 5
const PULL_DRY = 0.45
const HALF = 0.5

/**
 * Creates it.
 * @param {Object} cfg
 * @param {Object} cfg.haggy - The climber (made at START, ROOMY its `least`; moved on by the level, after this)
 * @param {Object} cfg.root - The big root (DenRoot inst)
 * @param {Object|null} cfg.eye - The stalk-eye on the far bank (null: torn out already)
 * @param {Object} cfg.heroPrey - What it knows the hero by (kind, …)
 * @param {(strength: number) => void} cfg.onBlow - A blow falls in the fight
 * @param {() => void} cfg.onTear - The eye comes out of the ground
 * @param {() => void} cfg.onFall - Thrown, it falls to the ground
 * @returns {Object} Den beast inst
 */
export function create(cfg) {
  Nav.setBridge(null)
  Haggy.pace(cfg.haggy, true)
  return { ...cfg, phase: PHASE.PACE, t: 0, end: 1, heard: 0, hadHero: false, callIn: 0, blowIn: 0, at: { x: 0, y: 0 } }
}

/**
 * Runs it on by a frame, before the climber itself moves on.
 * @param {Object} inst - Den beast inst
 * @param {number} dt - Frame time (s)
 * @param {Object} now
 * @param {{x: number, y: number}|null} now.hero - The hero where he is about for it
 * @param {boolean} now.isFoul - He is covered with mud
 * @param {boolean} now.shakes - He runs or lands
 * @param {boolean} now.isNewtOut - The far bank's newt is out of its burrow
 * @returns {Object|null} The hero, if the climber may know of him now
 */
export function onUpdate(inst, dt, now) {
  inst.t += dt
  const step = STEPS[inst.phase]
  step(inst, dt, now)
  DenRoot.setLoad(inst.root, inst.phase !== PHASE.PACE && isOverLake(inst.haggy.body.x))
  return tellHero(inst, now)
}

/**
 * Whether a stalk-eye is torn out and out of its hands.
 * @param {Object} inst - Den beast inst
 * @param {Object} eye - Stalk-eye inst
 * @returns {boolean}
 */
export function isThrown(inst, eye) {
  return Boolean(eye.torn) && inst.phase !== PHASE.PULL
}
const STEPS = { [PHASE.PACE]: pace, [PHASE.COME]: come, [PHASE.FIGHT]: fight, [PHASE.PULL]: pull, [PHASE.FLING]: fling, [PHASE.BACK]: goBack }
function setPhase(inst, phase) {
  inst.phase = phase
  inst.t = 0
  inst.callIn = 0
}
//
// What it is told of the hero (see the header); him, if it may know of him.
//
function tellHero(inst, { hero, isFoul, shakes }) {
  const { heroPrey, haggy } = inst
  const paces = inst.phase === PHASE.PACE
  inst.hadHero = !paces && (inst.hadHero || Haggy.isEating(haggy))
  const isThere = Boolean(hero) && (paces || inst.phase === PHASE.COME) && !inst.hadHero && (isFoul ? paces && isIn(ZONE, hero) : true)
  heroPrey.foul = isFoul
  heroPrey.always = !Haggy.isEating(haggy)
  heroPrey.felt = paces && isThere && heroPrey.always && !isFoul && isIn(ZONE, hero)
  heroPrey.shake = paces && shakes
  Haggy.rush(haggy, heroPrey.felt || !paces)
  Haggy.calm(haggy, !paces)
  return isThere ? hero : null
}
function pace(inst, dt, now) {
  const isAtEnd = inst.haggy.body.x > ENDS[inst.end].x1 && inst.haggy.body.x < ENDS[inst.end].x2
  const count = inst.root.isCut ? LIP_END : ENDS.length
  ;(isAtEnd || inst.end >= count) && (inst.end = (inst.end + 1 + Math.floor(Math.random() * (count - 1))) % count)
  Haggy.keepWithin(inst.haggy, inst.haggy.mood === Haggy.MOOD.EXPLORE ? ENDS[inst.end] : inst.root.isCut ? HOME_CUT : HOME)
  if (!inst.eye || !inst.root.isCut) return
  const isFar = Boolean(now.hero) && now.hero.x > Layout.DEN_LAKE.x2 && now.hero.y > ZONE.y1
  const noise = isFar ? (now.shakes ? 1 : 0) + (now.isNewtOut ? 1 : 0) : 0
  inst.heard = Math.max(0, inst.heard + (noise > 0 ? noise : -HEARD_FADE) * dt)
  if (inst.heard < HEARD || Haggy.isEating(inst.haggy)) return
  inst.heard = 0
  Nav.setBridge(DenRoot.bridge())
  setPhase(inst, PHASE.COME)
}
//
// Over by the root, called on again and again to the eye's foot; not there
// in COME_MOST s, it gives it up.
//
function come(inst, dt) {
  Haggy.keepWithin(inst.haggy, CROSSING)
  callTo(inst, dt)
  if (inst.t > COME_MOST) return setPhase(inst, PHASE.BACK)
  const isAtIt = Math.abs(inst.haggy.body.x - inst.eye.x) <= AT_EYE || Haggy.holdsPole(inst.haggy, inst.eye)
  if (!isAtIt || Haggy.isEating(inst.haggy)) return
  inst.blowIn = 0
  setPhase(inst, PHASE.FIGHT)
}
//
// The fight: its hands at the stalk, blow after blow, the eye tossing.
//
function fight(inst, dt) {
  callTo(inst, dt)
  strikeOn(inst, dt, 1)
  if (inst.t < FIGHT_TIME) return
  StalkEye.uproot(inst.eye)
  inst.onTear()
  setPhase(inst, PHASE.PULL)
}
function strikeOn(inst, dt, hard) {
  inst.blowIn -= dt
  if (inst.blowIn > 0) return
  inst.blowIn = BLOW + Math.random() * BLOW_RANGE
  const side = Math.random() < HALF ? -1 : 1
  Haggy.wrench(inst.haggy, side * WRENCH * hard, -WRENCH * hard * Math.random())
  StalkEye.shake(inst.eye, true)
  StalkEye.enrage(inst.eye)
  inst.onBlow(hard)
}
function pull(inst, dt) {
  const share = Math.min(1, inst.t / PULL_TIME)
  const jerk = Math.min(1, share * JERKS % 1 * 2)
  const step = (Math.floor(share * JERKS) + jerk * jerk * (3 - 2 * jerk)) / JERKS
  callTo(inst, dt)
  strikeOn(inst, dt, 1 - share)
  StalkEye.carry(inst.eye, 0, -PULL_UP * Math.min(1, step), 0)
  StalkEye.setDry(inst.eye, share * PULL_DRY)
  share >= 1 && setPhase(inst, PHASE.FLING)
}
function fling(inst) {
  const t = Math.min(1, inst.t / FLING_TIME)
  StalkEye.carry(inst.eye, FLING_X * t, -PULL_UP * (1 - t * t) - Math.sin(t * Math.PI) * FLING_UP - LIES_OVER * t, FLING_TURN * t * t, t * t)
  StalkEye.setDry(inst.eye, PULL_DRY + (1 - PULL_DRY) * t)
  if (t < 1) return
  inst.onFall()
  inst.eye = null
  setPhase(inst, PHASE.BACK)
}
//
// Back over the root to its own bank.
//
function goBack(inst, dt) {
  Haggy.keepWithin(inst.haggy, CROSSING)
  if (inst.haggy.body.x < BANK.x2) {
    Haggy.setMood(inst.haggy, Haggy.MOOD.EXPLORE)
    return setPhase(inst, PHASE.PACE)
  }
  inst.callIn -= dt
  if (inst.callIn > 0) return
  inst.callIn = CALL_EVERY
  Haggy.setMood(inst.haggy, Haggy.MOOD.STALK, START)
}
//
// It is after what is at the eye's foot (told anew every CALL_EVERY s, or it would give the hunt up).
//
function callTo(inst, dt) {
  inst.callIn -= dt
  if (inst.callIn > 0 || !inst.eye) return
  inst.callIn = CALL_EVERY
  inst.at.x = inst.eye.x - (inst.phase === PHASE.COME ? AT_SIDE : 0)
  inst.at.y = inst.eye.y - AT_UP
  Haggy.setMood(inst.haggy, Haggy.MOOD.STALK, inst.at)
}
function isOverLake(x) {
  return x > Layout.RAMP.x2 && x < Layout.DEN_LAKE.x2
}
function isIn(box, { x, y }) {
  return x >= box.x1 && x <= box.x2 && y >= box.y1 && y <= box.y2
}
