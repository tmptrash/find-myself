//
// What the hero does of his own accord while he stands still, and the one
// thing that happens to him: the state of it and its clock (hero.js draws it).
//
// LOOK: he looks down or up at something (setLook, given by the level:
// look-spots.js): his eyes go there first (EYES_SEC), then he turns side on
// after them over TURN_SEC (by TURN_FRAMES pictures, the last one all side on), his body leaning
// by LEAN deg at the most, down or up as steeply as it lies (`pitch`), as far as he has turned — his eye, on his body, goes round with
// it, and his feet follow by small steps in turn (STEPS); asked no more, he
// turns back to the player likewise (as he does come to a stop side on: turnBack).
// Asked to look the other way up
// meanwhile, he leans over to it at TILT_RATE. Asked to look ahead (carried along on
// something) he turns so at once and does not lean.
// ASIDE: come to a stop after a run or a jump to a side, he stands on side on to that side, looking ahead, for ASIDE s (standAside), and then turns to the player as from
// any look; meanwhile he may look up or down at something on that side from there.
// DIZZY: fallen from high, he drops into the same squat over DIZZY.down s, his
// eyes going round (DIZZY.eyeTurns a second) and white fireflies circling over
// his head, stays in it for DIZZY.sit s and stands up as he does from any.
// CROUCH: he squats down of his own accord, at a random moment (WAIT s of
// standing still: a dream he has dozed off into, a level's hint, has been seen
// by then, dream-bubble.js), over CROUCH.down s, narrows his eyes and peers to
// one side and the other (GLANCES: which way, how long), then stands up over
// CROUCH.up s; he breathes meanwhile, going down and up by CROUCH.breath of it.
// SHAKE: something has crawled up his leg (shakeLeg): he jerks that foot up, kicks it out
// to its side SHAKE.kicks times and puts it down, all in SHAKE.sec s.
// Something sits on him all over (shudder): he shakes himself as a wet dog does, his body swinging SHUDDER.lean deg to
// either side on his standing legs SHUDDER.hz times a second for SHUDDER.sec s, up to the most over `rise` s and dying
// down over the last `fall` s, his eyes narrowed. It goes over a look too: he need not turn back for it.
// FEAR: something he dreads is near (setFear): turned round to the player first (FEAR.turn times as quick as else), he
// shuts his eyes over FEAR.shut s and shrinks down by FEAR.squat of a squat over FEAR.down s, shivering. FEAR.hold s after it has gone
// he opens one eye (over FEAR.lid s) and looks after it for FEAR.peek s, shivering yet; then he opens the other one too, and
// has risen FEAR.up s later. Should it come back meanwhile, his eyes are shut again.
//
// Any of them ends the moment he is told to run or jump: he does it at once.
//
const KIND = { LOOK: 'look', DIZZY: 'dizzy', CROUCH: 'crouch', SHAKE: 'shake', FEAR: 'fear' }
const LEAN = 9
const TILT_RATE = 5
const EYES_SEC = 0.3
const TURN_SEC = 0.8
export const TURN_FRAMES = 24
const ASIDE = { least: 3, range: 1.5 }
const WAIT = { least: 6, range: 7 }
const PUT_OFF = 1.5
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
//
// They go one after another, all as long: a foot comes down at the end of each.
//
const STEPS_IN_TURN = STEPS.flat().length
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
const DIZZY = { down: 0.16, sit: 2.9, eyeTurns: 1.15 }
const DIZZY_SEC = DIZZY.down + DIZZY.sit + CROUCH.up
const SHAKE = { sec: 0.8, up: 0.13, down: 0.2, kicks: 3 }
const SHUDDER = { sec: 0.9, lean: 9, hz: 6.5, rise: 0.1, fall: 0.5 }
const FEAR = { turn: 2, shut: 0.12, down: 0.22, squat: 0.85, hold: 0.5, lid: 0.22, peek: 1.7, up: 0.55 }
const PEEK_FROM = FEAR.hold
const WAKE_FROM = PEEK_FROM + FEAR.lid + FEAR.peek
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
    pitch: 0,
    isAsked: false,
    asideLeft: 0,
    turn: 0,
    tilt: 0,
    lean: 0,
    feet: STAND_AHEAD,
    steps: STEPS.map(() => ({ share: 0, lift: 0 })),
    hasStepped: false,
    hasSatDown: false,
    eyes: { x: 0, y: 0 },
    shaken: { leg: 0, lift: 0, out: 0 },
    shudderT: null,
    fear: { isOn: false, side: 1, calmFor: 0, from: 0, eyes: { one: 1, other: 1 } }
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
  inst.hasStepped = false
  inst.hasSatDown = false
  inst.t += dt
  if (told || (!still && !isDizzy(inst))) {
    end(inst)
    inst.shudderT = null
    return
  }
  if (isDizzy(inst)) {
    reel(inst)
    return
  }
  dread(inst, dt)
  isShuddering(inst) && (inst.shudderT += dt) >= SHUDDER.sec && (inst.shudderT = null)
  inst.kind === null && !isShuddering(inst) && waitCrouch(inst, dt)
  isCrouching(inst) && inst.t >= CROUCHED_SEC && end(inst)
  inst.kind === KIND.SHAKE && inst.t >= SHAKE.sec && end(inst)
  if (isAside(inst)) {
    inst.asideLeft = Math.max(0, inst.asideLeft - dt)
    inst.isAsked = inst.asideLeft > 0
  }
  inst.kind === KIND.LOOK && turn(inst, dt)
}

/**
 * Has the hero look side on up, down or ahead while he stands still, or turn back.
 * @param {Object} inst - Gesture inst
 * @param {{up?: boolean, ahead?: boolean, pitch?: number}|null} look - `pitch`: how steeply it lies, -1 right over him … 1 right under (none: all the way `up` or down; `ahead`: level). Null: no more
 */
export function setLook(inst, look) {
  if (isDizzy(inst) || isCrouching(inst) || isAfraid(inst) || inst.kind === KIND.SHAKE) return
  inst.isAsked = Boolean(look) || isAside(inst)
  if (!look) return
  inst.asideLeft = 0
  const isOn = inst.kind === KIND.LOOK
  isOn || begin(inst, KIND.LOOK)
  inst.pitch = look.pitch ?? (look.ahead ? 0 : look.up ? -1 : 1)
  inst.isUp = inst.pitch < 0
  if (isOn) return
  inst.tilt = inst.pitch * LEAN
  look.ahead && (inst.t = EYES_SEC)
}

/**
 * Tells the hero whether something he dreads is near him: if he stands still, he is afraid of it.
 * @param {Object} inst - Gesture inst
 * @param {boolean} isBy - Whether it is near now
 * @param {number} side - Which side of him it is on, -1 left, 1 right
 */
export function setFear({ fear }, isBy, side) {
  fear.isOn = isBy
  fear.side = side
}

/**
 * Whether he is afraid, until he has risen again.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isAfraid(inst) {
  return inst.kind === KIND.FEAR
}

/**
 * Whether he shivers for fear: till he opens his second eye.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isShivering(inst) {
  return isAfraid(inst) && inst.fear.calmFor < WAKE_FROM
}

/**
 * How far each of his eyes is open as he is afraid.
 * @param {Object} inst - Gesture inst
 * @returns {{one: number, other: number}|null} 0 shut … 1 open: the one he looks out with first, the other one; null: he is not afraid
 */
export function fearEyes(inst) {
  if (!isAfraid(inst)) return null
  const { eyes, calmFor } = inst.fear
  const shutting = Math.max(0, 1 - inst.t / FEAR.shut)
  eyes.one = Math.max(shutting, Math.min(1, Math.max(0, calmFor - PEEK_FROM) / FEAR.lid))
  eyes.other = Math.max(shutting, Math.min(1, Math.max(0, calmFor - WAKE_FROM) / FEAR.lid))
  return eyes
}

/**
 * Has the hero, stopped side on (from a run), turn round to the player as he
 * does after a look up.
 * @param {Object} inst - Gesture inst
 */
export function turnBack(inst) {
  begin(inst, KIND.LOOK)
  inst.isAsked = false
  inst.isUp = true
  inst.tilt = 0
  inst.turn = 1
  turn(inst, 0)
}

/**
 * Has the hero, come to a stop, stand on side on for a while (see ASIDE), if he does nothing else.
 * @param {Object} inst - Gesture inst
 */
export function standAside(inst) {
  if (inst.kind !== null || isShuddering(inst)) return
  turnBack(inst)
  inst.isUp = false
  inst.isAsked = true
  inst.pitch = 0
  inst.t = EYES_SEC
  inst.asideLeft = ASIDE.least + Math.random() * ASIDE.range
}

/**
 * Whether he stands side on after a run.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isAside(inst) {
  return inst.kind === KIND.LOOK && inst.asideLeft > 0
}

/**
 * Has him turn to the player from standing side on, its time up or not.
 * @param {Object} inst - Gesture inst
 */
export function leaveAside(inst) {
  isAside(inst) && (inst.isAsked = false)
  inst.asideLeft = 0
}

/**
 * Ends whatever he does: he runs from the pose he is in.
 * @param {Object} inst - Gesture inst
 */
export function stop(inst) {
  end(inst)
  inst.shudderT = null
}

/**
 * Whether he has turned all the way side on.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isTurnedAside(inst) {
  return inst.kind === KIND.LOOK && inst.turn === 1
}

/**
 * Whether a foot of his has come down this frame as he turns round.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function hasStepped(inst) {
  return inst.hasStepped
}

/**
 * Whether he has begun to squat down of his own accord this frame.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function hasSatDown(inst) {
  return inst.hasSatDown
}

/**
 * Drops the hero into a squat, his head going round.
 * @param {Object} inst - Gesture inst
 */
export function dizzy(inst) {
  inst.shudderT = null
  begin(inst, KIND.DIZZY)
}

/**
 * Has him shake a leg, if he does nothing else.
 * @param {Object} inst - Gesture inst
 * @param {number} leg - Which of his legs
 * @returns {boolean} Whether he does
 */
export function shakeLeg(inst, leg) {
  if (!isAtEase(inst)) return false
  begin(inst, KIND.SHAKE)
  inst.shaken.leg = leg
  return true
}

/**
 * How he holds the leg he shakes now.
 * @param {Object} inst - Gesture inst
 * @returns {{leg: number, lift: number, out: number}|null} Which leg, how high (0 … 1), how far out to its side (0 … 1); null: he shakes none
 */
export function legShake({ kind, t, shaken }) {
  if (kind !== KIND.SHAKE) return null
  shaken.lift = ease(Math.min(t / SHAKE.up, (SHAKE.sec - t) / SHAKE.down))
  shaken.out = shaken.lift * (1 - Math.cos(t / SHAKE.sec * SHAKE.kicks * TAU)) / 2
  return shaken
}

/**
 * Has him shake himself all over, if he stands doing nothing or only looks at something.
 * @param {Object} inst - Gesture inst
 * @returns {boolean} Whether he does
 */
export function shudder(inst) {
  if (!inst.still || isShuddering(inst) || (inst.kind !== null && inst.kind !== KIND.LOOK)) return false
  inst.shudderT = 0
  return true
}

/**
 * Whether he shakes himself all over now.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isShuddering({ shudderT }) {
  return shudderT !== null
}

/**
 * How far his body has swung aside as he shakes himself.
 * @param {Object} inst - Gesture inst
 * @returns {number} Deg, below 0 to the left
 */
export function shudderLean({ shudderT: t }) {
  if (t === null) return 0
  return Math.sin(t * SHUDDER.hz * TAU) * SHUDDER.lean * ease(Math.min(t / SHUDDER.rise, (SHUDDER.sec - t) / SHUDDER.fall))
}

/**
 * Whether he stands still and does nothing.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isAtEase(inst) {
  return inst.still && inst.kind === null && !isShuddering(inst)
}

/**
 * Has him not squat of his own accord for a while yet.
 * @param {Object} inst - Gesture inst
 */
export function putOffCrouch(inst) {
  inst.crouchIn = Math.max(inst.crouchIn, PUT_OFF)
}

/**
 * Whether he squats of his own accord, peering about.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isCrouching(inst) {
  return inst.kind === KIND.CROUCH
}

/**
 * How far down he squats, peering about, dizzy or afraid.
 * @param {Object} inst - Gesture inst
 * @returns {number} 0 standing … 1 all the way down
 */
export function crouchShare(inst) {
  if (isAfraid(inst)) return shrunk(inst)
  if (!isCrouching(inst) && !isDizzy(inst)) return 0
  const [downSec, wholeSec] = isDizzy(inst) ? [DIZZY.down, DIZZY_SEC] : [CROUCH.down, CROUCHED_SEC]
  const down = ease(Math.min(inst.t / downSec, (wholeSec - inst.t) / CROUCH.up))
  return down * (1 - CROUCH.breath * (1 - Math.cos(inst.t / CROUCH.breathSec * TAU)) / 2)
}

/**
 * Which way he peers, his eyes narrowed (straight ahead as he shakes himself); null: they are open.
 * @param {Object} inst - Gesture inst
 * @returns {number|null} -1 left, 0 ahead, 1 right
 */
export function squintWay(inst) {
  if (inst.kind === null && isShuddering(inst)) return 0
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
 * Whether he turns back to the player from what he looked at.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isTurningBack(inst) {
  return isLooking(inst) && !inst.isAsked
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

//
// What he dreads is near: he is afraid once he faces the player, and goes on being so till it has been gone for long enough.
//
function dread(inst, dt) {
  const { fear } = inst
  if (isAfraid(inst)) {
    fear.calmFor = fear.isOn ? 0 : fear.calmFor + dt
    fear.calmFor >= WAKE_FROM + FEAR.up && end(inst)
    return
  }
  if (!fear.isOn) return
  if (inst.kind === KIND.LOOK) {
    inst.isAsked = false
    inst.asideLeft = 0
    turn(inst, dt * (FEAR.turn - 1))
    return
  }
  const from = crouchShare(inst)
  inst.shudderT = null
  begin(inst, KIND.FEAR)
  fear.calmFor = 0
  fear.from = from
}
//
// How far down he has shrunk for fear, from wherever he was as it began.
//
function shrunk({ t, fear }) {
  const down = fear.from + (FEAR.squat - fear.from) * ease(t / FEAR.down)
  return down * (1 - ease((fear.calmFor - WAKE_FROM) / FEAR.up))
}
//
// Round to what he looks at, or back to the player.
//
function turn(inst, dt) {
  const way = inst.isAsked ? 1 : -1
  const was = stepsDone(inst.turn, way)
  if (way < 0 || inst.t >= EYES_SEC) inst.turn = Math.max(0, Math.min(1, inst.turn + way * dt / TURN_SEC))
  inst.hasStepped = stepsDone(inst.turn, way) !== was
  inst.isAsked && (inst.tilt += (inst.pitch * LEAN - inst.tilt) * Math.min(1, dt * TILT_RATE))
  inst.lean = turnShare(inst) * inst.tilt
  STEPS.forEach((steps, i) => setStep(inst.steps[i], steps, inst.turn))
  !inst.isAsked && inst.turn === 0 && end(inst)
}
//
// How many steps of the turn are behind him, turning side on (`way` 1) or back (-1: how many are left).
//
function stepsDone(turned, way) {
  return way > 0 ? Math.floor(turned * STEPS_IN_TURN) : Math.ceil(turned * STEPS_IN_TURN)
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
  inst.asideLeft = 0
  inst.side = Math.random() < 0.5 ? -1 : 1
}
function end(inst) {
  inst.kind = null
  inst.t = 0
  inst.lean = 0
  inst.turn = 0
  inst.asideLeft = 0
  inst.crouchIn = crouchWait()
}
function crouchWait() {
  return WAIT.least + Math.random() * WAIT.range
}
function waitCrouch(inst, dt) {
  inst.crouchIn -= dt
  if (inst.crouchIn > 0) return
  begin(inst, KIND.CROUCH)
  inst.hasSatDown = true
}
//
// Dizzy, his eyes go round; then he has got up.
//
function reel(inst) {
  inst.eyes.x = Math.cos(inst.t * DIZZY.eyeTurns * TAU)
  inst.eyes.y = Math.sin(inst.t * DIZZY.eyeTurns * TAU)
  inst.t >= DIZZY_SEC && end(inst)
}
function ease(share) {
  const u = Math.max(0, Math.min(1, share))
  return u * u * (3 - 2 * u)
}
