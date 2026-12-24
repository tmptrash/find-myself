//
// What the hero does of his own accord while he stands still, and the one
// thing that happens to him: the state of it and its clock (hero.js draws it).
//
// LOOK: he looks down or up at something (setLook, given by the level:
// look-spots.js): his eyes go there first (EYES_SEC), then he turns side on
// after them over TURN_SEC (by TURN_FRAMES pictures, the last one all side on), his body leaning
// by LEAN deg down, up just as far as he has turned — his eye, on his body, goes round with
// it, and his feet follow by small steps in turn (STEPS); asked no more, he
// turns back to the player likewise. Asked to look the other way up
// meanwhile, he leans over to it at TILT_RATE.
// DIZZY: fallen from high, he sits down on the ground over DOWN_SEC, his eyes
// going round and white fireflies circling over his head, then gets up over
// RISE_SEC (see RISE).
// CROUCH: he squats down of his own accord, at a random moment (WAIT s of
// standing still: a dream he has dozed off into, a level's hint, has been seen
// by then, dream-bubble.js), over CROUCH.down s, narrows his eyes and peers to
// one side and the other (GLANCES: which way, how long), then stands up over
// CROUCH.up s; he breathes meanwhile, going down and up by CROUCH.breath of it.
//
// Any of them ends the moment he is told to run or jump: he does it at once.
//
const KIND = { LOOK: 'look', DIZZY: 'dizzy', CROUCH: 'crouch' }
const LEAN = { down: 9, up: -9 }
const TILT_RATE = 5
const EYES_SEC = 0.3
const TURN_SEC = 0.8
export const TURN_FRAMES = 24
const WAIT = { least: 6, range: 7 }
//
// Where the legs stand side on (px ahead of where a running body has them, the
// near one first): the near one shows whole, the far one a good half hidden
// behind it.
//
const STAND_AHEAD = [1.7, 0.4]
//
// A foot's steps in a turn: over which part of the turn's time each one goes
// (from, to) and how far round it sets the foot. The foot on the side he turns
// to goes first, the other a step after it: one always stands still.
//
const STEPS = [
  [{ from: 0, to: 0.25, share: 0.45 }, { from: 0.5, to: 0.75, share: 1 }],
  [{ from: 0.25, to: 0.5, share: 0.55 }, { from: 0.75, to: 1, share: 1 }]
]
const CROUCH = { down: 0.4, up: 0.45, breath: 0.05, breathSec: 1.9 }
const GLANCES = [
  { way: 0, sec: 0.35 },
  { way: -1, sec: 1.3 },
  { way: 1, sec: 1.4 },
  { way: -1, sec: 0.9 },
  { way: 0, sec: 0.3 }
]
const CROUCHED_SEC = CROUCH.down + GLANCES.reduce((sum, { sec }) => sum + sec, 0) + CROUCH.up
//
// His eyes narrow over the last part of the way down (from this share of it)
// and open again as he starts to rise.
//
const SQUINT_FROM = 0.5
const DOWN_SEC = 0.16
const SIT_SEC = 2.1
const RISE_SEC = 1.25
//
// Getting up as one who has a weight to lift, each part over its own stretch
// of RISE_SEC (from, to): he draws one leg in under him, its knee bent
// (gather), and leans over that foot till his weight is on it (over); it
// pushes him up, slowly at first (up), while the other leg, hanging
// till then, comes in and straightens with him (trail); his weight goes back
// onto both (back) as his knees give a little under it (settle, by
// SETTLE_GIVE of the height he has risen).
//
const RISE = {
  gather: { from: 0, to: 0.3 },
  over: { from: 0.1, to: 0.42 },
  up: { from: 0.28, to: 0.84 },
  trail: { from: 0.42, to: 0.88 },
  back: { from: 0.56, to: 0.95 },
  settle: { from: 0.8, to: 1 }
}
const SETTLE_GIVE = 0.1
const SEATED_SEC = DOWN_SEC + SIT_SEC + RISE_SEC
const EYE_TURNS = 1.15
const TAU = Math.PI * 2

/**
 * Creates the gestures' state, none on.
 * @returns {Object} Gesture inst
 */
export function create() {
  return {
    kind: null,
    t: 0,
    still: false,
    crouchIn: crouchWait(),
    side: 1,
    isUp: false,
    isAsked: false,
    turn: 0,
    tilt: 0,
    lean: 0,
    feet: STAND_AHEAD,
    rise: { side: 1, gather: 0, over: 0, up: 0, trail: 0 },
    steps: STEPS.map(() => ({ share: 0, lift: 0 })),
    eyes: { x: 0, y: 0 }
  }
}

/**
 * Runs the gesture on for a frame.
 * @param {Object} inst - Gesture inst
 * @param {boolean} still - Whether the hero stands still on the ground, told nothing
 * @param {boolean} told - Whether he is told to run or jump now
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, still, told, dt) {
  inst.still = still
  inst.t += dt
  if (told || (!still && !isDizzy(inst))) {
    end(inst)
    return
  }
  if (isSitting(inst)) {
    sit(inst)
    return
  }
  inst.kind === null && waitCrouch(inst, dt)
  isCrouching(inst) && inst.t >= CROUCHED_SEC && end(inst)
  inst.kind === KIND.LOOK && turn(inst, dt)
}

/**
 * Has the hero look side on up or down while he stands still, or turn back.
 * @param {Object} inst - Gesture inst
 * @param {{up: boolean}|null} look - Null: no more
 */
export function setLook(inst, look) {
  if (isSitting(inst) || isCrouching(inst)) return
  inst.isAsked = Boolean(look)
  if (!look) return
  const isOn = inst.kind === KIND.LOOK
  isOn || begin(inst, KIND.LOOK)
  inst.isUp = look.up
  isOn || (inst.tilt = tiltOf(inst))
}

/**
 * Sits the hero down, his head going round.
 * @param {Object} inst - Gesture inst
 */
export function dizzy(inst) {
  begin(inst, KIND.DIZZY)
}

/**
 * Whether he sits on the ground: dizzy after a fall.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isSitting(inst) {
  return isDizzy(inst)
}

/**
 * Whether he squats, peering about.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isCrouching(inst) {
  return inst.kind === KIND.CROUCH
}

/**
 * How far down he squats.
 * @param {Object} inst - Gesture inst
 * @returns {number} 0 standing … 1 all the way down
 */
export function crouchShare(inst) {
  if (!isCrouching(inst)) return 0
  const down = ease(Math.min(inst.t / CROUCH.down, (CROUCHED_SEC - inst.t) / CROUCH.up))
  return down * (1 - CROUCH.breath * (1 - Math.cos(inst.t / CROUCH.breathSec * TAU)) / 2)
}

/**
 * Which way he peers, his eyes narrowed; null: they are open.
 * @param {Object} inst - Gesture inst
 * @returns {number|null} -1 left, 0 ahead, 1 right
 */
export function squintWay(inst) {
  if (!isCrouching(inst) || inst.t < CROUCH.down * SQUINT_FROM || inst.t > CROUCHED_SEC - CROUCH.up) return null
  let left = inst.t - CROUCH.down
  for (const { way, sec } of GLANCES) {
    if (left < sec) return way * inst.side
    left -= sec
  }
  return 0
}

/**
 * Whether the hero is dizzy after a fall.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isDizzy(inst) {
  return inst.kind === KIND.DIZZY
}

/**
 * Whether he looks down or up at something now, turned to it or not yet.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isLooking(inst) {
  return inst.kind === KIND.LOOK
}

/**
 * How far round he is from facing the player to side on.
 * @param {Object} inst - Gesture inst
 * @returns {number} 0 … 1, eased
 */
export function turnShare(inst) {
  return inst.kind === KIND.LOOK ? ease(inst.turn) : 0
}

/**
 * Which of the TURN_FRAMES pictures of him turned he shows.
 * @param {Object} inst - Gesture inst
 * @returns {number} Its index, the last one all side on; -1: none, he faces the player
 */
export function turnFrame(inst) {
  return Math.ceil(turnShare(inst) * TURN_FRAMES) - 1
}

/**
 * How far down he sits.
 * @param {Object} inst - Gesture inst
 * @returns {number} 0 standing … 1 on the ground
 */
export function sitShare(inst) {
  if (!isSitting(inst)) return 0
  return ease(Math.min(inst.t / DOWN_SEC, (SEATED_SEC - inst.t) / RISE_SEC))
}

/**
 * How he is getting up, for his legs; null: he is not.
 * @param {Object} inst - Gesture inst
 * @returns {{side: number, gather: number, over: number, up: number, trail: number}|null} The side of the leg he gets up on (1 right, -1 left), how far it is drawn in under him, how far his weight is over it, how far up he is, how far the other leg has come in (0 … 1 each)
 */
export function riseOf(inst) {
  return isSitting(inst) && inst.t > SEATED_SEC - RISE_SEC ? inst.rise : null
}
//
// Round to what he looks at, or back to the player.
//
function turn(inst, dt) {
  const way = inst.isAsked ? 1 : -1
  if (way < 0 || inst.t >= EYES_SEC) inst.turn = Math.max(0, Math.min(1, inst.turn + way * dt / TURN_SEC))
  inst.tilt += (tiltOf(inst) - inst.tilt) * Math.min(1, dt * TILT_RATE)
  inst.lean = turnShare(inst) * inst.tilt
  STEPS.forEach((steps, i) => setStep(inst.steps[i], steps, inst.turn))
  !inst.isAsked && inst.turn === 0 && end(inst)
}
//
// Where a foot is at a moment of the turn: how far round it stands or is on its
// way to, and how high it is lifted (0 … 1).
//
function setStep(foot, steps, turned) {
  foot.share = 0
  foot.lift = 0
  for (const { from, to, share } of steps) {
    if (turned <= from) return
    const gone = Math.min(1, (turned - from) / (to - from))
    foot.share += (share - foot.share) * ease(gone)
    foot.lift = Math.sin(gone * Math.PI)
  }
}
function begin(inst, kind) {
  inst.kind = kind
  inst.t = 0
  inst.lean = 0
  inst.turn = 0
  inst.rise.side = Math.random() < 0.5 ? -1 : 1
  inst.side = inst.rise.side
}
function end(inst) {
  inst.kind = null
  inst.t = 0
  inst.lean = 0
  inst.turn = 0
  inst.crouchIn = crouchWait()
}
function crouchWait() {
  return WAIT.least + Math.random() * WAIT.range
}
function waitCrouch(inst, dt) {
  inst.crouchIn -= dt
  inst.crouchIn <= 0 && begin(inst, KIND.CROUCH)
}
//
// Sitting (dizzy, his eyes go round); then he has got up.
//
function sit(inst) {
  inst.eyes.x = Math.cos(inst.t * EYE_TURNS * TAU)
  inst.eyes.y = Math.sin(inst.t * EYE_TURNS * TAU)
  getUp(inst.rise, 1 - (SEATED_SEC - inst.t) / RISE_SEC)
  inst.t >= SEATED_SEC && end(inst)
}
//
// A moment `u` (0 … 1) of getting up (see RISE).
//
function getUp(rise, u) {
  const give = Math.sin(Math.PI * partOf(RISE.settle, u)) * SETTLE_GIVE
  rise.gather = ease(partOf(RISE.gather, u))
  rise.over = ease(partOf(RISE.over, u)) - ease(partOf(RISE.back, u))
  rise.up = heave(partOf(RISE.up, u)) - give
  rise.trail = ease(partOf(RISE.trail, u))
}
function partOf({ from, to }, u) {
  return Math.max(0, Math.min(1, (u - from) / (to - from)))
}
//
// A weight lifted: hardly moving at first, at rest again at the top.
//
function heave(u) {
  return u * u * u * (u * (u * 6 - 15) + 10)
}
function tiltOf(inst) {
  return inst.isUp ? LEAN.up : LEAN.down
}
function ease(share) {
  const u = Math.max(0, Math.min(1, share))
  return u * u * (3 - 2 * u)
}
