//
// Which side a sound is heard from: one with a place in the world sounds
// from its own side of the hero — in the left ear with its place left of
// him, in the right one right of him —, the farther off the more, all the
// way (PAN_MOST: never in one ear alone) by the screen's edge: PAN_VIEW of
// the shown width off, PAN_SPAN px at the most (a phone held upright shows
// so little to his sides that by those alone all of it sounded in the
// middle). One rule for
// every level, as its loudness has one (utils/hearing.js); the hero's own
// sounds, the ambience and all heard with no hero about (no ear: hear) go
// straight out, in the middle.
//
// A side is where a sound is let out: `out` and `send` (its echo's way
// out, where the bus has an echo). No panner is made for a sound:
// - a short one goes through the nearest of a few kept panners (at), PAN_STEPS
//   to either side, made as they are first needed;
// - one that lasts through a kept panner of its own while it sounds
//   (follow), turned with the hero running by it (hear);
// - a voice kept for good has its own (own), turned by whoever drives it
//   (turn: eased, put: at once, for a voice silent just then).
//
// A panner lets a mono sound through at 1 / sqrt 2 an ear where the
// middle is let straight out at 1: EVEN makes up for it, so a sound is as
// loud to the side as it was in the middle. All of them take their sound as
// mono: a stereo recording among the others on a panner would change its
// law, and their loudness with it.
//
const PAN_SPAN = 900
const PAN_VIEW = 0.5625
const PAN_MOST = 0.8
const PAN_STEPS = 5
const PAN_SMOOTH = 0.08
const PAN_LEAST = 0.005
const EVEN = Math.SQRT2

/**
 * Creates the sides of a sound bus.
 * @param {AudioContext} ctx - The audio context
 * @param {AudioNode} out - The bus's output
 * @param {AudioNode} [send=null] - Its echo's input (null: no echo)
 * @returns {Object} Sides inst
 */
export function create(ctx, out, send = null) {
  return {
    ctx,
    ear: null,
    middle: { out, send },
    wide: evenGain(ctx, out),
    wideSend: send && evenGain(ctx, send),
    steps: [],
    followed: []
  }
}

/**
 * Tells where the hero is now; the lasting sounds turn with him.
 * @param {Object} inst - Sides inst
 * @param {{x: number, view?: {left: number, right: number}}|null} ear - Where the hero is, and what the screen shows (null: nobody, all in the middle)
 */
export function hear(inst, ear) {
  inst.ear = ear
  const now = inst.ctx.currentTime
  for (let i = 0; i < inst.followed.length; i++) inst.followed[i].until > now && turn(inst, inst.followed[i], inst.followed[i].x)
}

/**
 * Where a short sound at x is let out.
 * @param {Object} inst - Sides inst
 * @param {number} [x] - World X of the sound (none: the middle)
 * @returns {{out: AudioNode, send: AudioNode|null}}
 */
export function at(inst, x) {
  const step = Math.round(panOf(inst, x) / PAN_MOST * PAN_STEPS)
  if (step === 0) return inst.middle
  inst.steps[step + PAN_STEPS] ??= createSide(inst, step / PAN_STEPS * PAN_MOST, inst.wideSend)
  return inst.steps[step + PAN_STEPS]
}

/**
 * Where a lasting sound at x is let out: it keeps to its place while the
 * hero moves (hear).
 * @param {Object} inst - Sides inst
 * @param {number} x - World X of the sound (none: the middle)
 * @param {number} time - How long it sounds (s)
 * @returns {{out: AudioNode, send: AudioNode|null}}
 */
export function follow(inst, x, time) {
  if (x === undefined) return inst.middle
  const now = inst.ctx.currentTime
  let side = inst.followed.find(kept => kept.until <= now)
  if (!side) {
    side = createSide(inst, 0, inst.wideSend)
    inst.followed.push(side)
  }
  side.x = x
  side.until = now + time
  put(inst, side, x)
  return side
}

/**
 * Moves a lasting sound (follow) to x: a creature on its way while it is
 * heard.
 * @param {Object} inst - Sides inst
 * @param {Object} side - The side (follow)
 * @param {number} x - World X of the sound now
 */
export function move(inst, side, x) {
  side.x = x
  turn(inst, side, x)
}

/**
 * A side of a kept voice's own (no echo), in the middle till it is turned.
 * @param {Object} inst - Sides inst
 * @returns {Object} The side
 */
export function own(inst) {
  return createSide(inst, 0, null)
}

/**
 * Turns a kept side to a sound at x, eased so it never clicks (nothing
 * written while it stays where it is).
 * @param {Object} inst - Sides inst
 * @param {Object} side - The side (own)
 * @param {number} [x] - World X of the sound (none: left where it is)
 */
export function turn(inst, side, x) {
  const pan = panOf(inst, x)
  if (x === undefined || Math.abs(pan - side.pan) < PAN_LEAST) return
  side.pan = pan
  const now = inst.ctx.currentTime
  side.out.pan.setTargetAtTime(pan, now, PAN_SMOOTH)
  side.send?.pan.setTargetAtTime(pan, now, PAN_SMOOTH)
}

/**
 * Sets a kept side to a sound at x at once (its voice silent just then).
 * @param {Object} inst - Sides inst
 * @param {Object} side - The side (own)
 * @param {number} [x] - World X of the sound (none: the middle)
 */
export function put(inst, side, x) {
  side.pan = panOf(inst, x)
  setPan(side.out, side.pan, inst.ctx.currentTime)
  side.send && setPan(side.send, side.pan, inst.ctx.currentTime)
}

/**
 * How far to the hero's side a sound at x lies (-PAN_MOST … PAN_MOST; 0
 * with no place, or nobody to hear it).
 * @param {Object} inst - Sides inst
 * @param {number} [x] - World X of the sound
 * @returns {number}
 */
export function panOf(inst, x) {
  if (!inst.ear || x === undefined) return 0
  return Math.max(-PAN_MOST, Math.min(PAN_MOST, (x - inst.ear.x) / spanOf(inst.ear.view)))
}
//
// How far off a sound is all the way to its side (see PAN_VIEW).
//
function spanOf(view) {
  const wide = view ? view.right - view.left : 0
  return wide > 0 ? Math.min(PAN_SPAN, wide * PAN_VIEW) : PAN_SPAN
}
function createSide(inst, pan, send) {
  return { out: createPanner(inst.ctx, pan, inst.wide), send: send && createPanner(inst.ctx, pan, send), pan, x: 0, until: 0 }
}
function createPanner(ctx, pan, to) {
  const panner = ctx.createStereoPanner()
  panner.channelCount = 1
  panner.channelCountMode = 'explicit'
  panner.pan.value = pan
  panner.connect(to)
  return panner
}
function setPan(panner, pan, now) {
  panner.pan.cancelScheduledValues(now)
  panner.pan.setValueAtTime(pan, now)
}
//
// The panners' common way out, making up for their law (see EVEN).
//
function evenGain(ctx, to) {
  const gain = ctx.createGain()
  gain.gain.value = EVEN
  gain.connect(to)
  return gain
}
