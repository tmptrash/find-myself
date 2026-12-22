//
// Spine. The head moves first. Each segment behind it chases the one in
// front with its own lag, so a turn or a stop ripples down the body instead
// of rotating the whole animal at once.
//

//
// Head-to-tail length and the number of body sections along it (one per
// segment behind the head). A section is the shorter the nearer the tail:
// the last one is SECTION_TAIL of the first (GAPS: from each segment to the
// one in front of it, OFFSETS: from the head to each).
//
const SEGMENT_COUNT = 17
const BODY_LENGTH = 150
const SECTION_TAIL = 0.42
const GAPS = sectionGaps()
const OFFSETS = GAPS.map((_, i) => GAPS.slice(0, i + 1).reduce((sum, gap) => sum + gap, 0))
//
// In the water the follow lag would pull the tail far behind a swimming head
// (the body read as stretched back to the shore), so gaps are capped there.
//
const SWIM_MAX_GAP_STRETCH = 1.1
//
// Speeding up it stretches: the gaps grow by up to SPEED_STRETCH_MAX at
// SPEED_STRETCH_FULL px/s, eased at SPEED_STRETCH_EASE per second.
//
const SPEED_STRETCH_MAX = 0.16
const SPEED_STRETCH_FULL = 400
const SPEED_STRETCH_EASE = 8
//
// However much the charge and the speed ask for, the body is never more than
// MAX_STRETCH times its length.
//
const MAX_STRETCH = 1.3
//
// Turning round, the body is inert: every segment chases the one in front,
// so the far ones turn later than the near ones. A segment still on the
// wrong side of the one in front arches up by up to FOLD_LIFT px, so the
// body folds over itself instead of sliding through.
//
const FOLD_LIFT = 5
//
// Drawn in with fright (inst.squeeze) its back arches up in the middle, by
// SQUEEZE_HUMP px for a body drawn in to nothing.
//
const SQUEEZE_HUMP = 15
//
// Its head thrown up, the body rises toward it evenly; in fright only its
// front does (REAR_CURVE), the legs further back keep to the ground.
//
const REAR_CURVE = 3
//
// Turning round with the hero on its back (the stick turn), it turns the
// same way, its head held still: the turn runs down the body as a wave —
// the head's end first, each segment later by its share of RIDE_TURN_WAVE
// of the turn — each segment crossing over the one in front arched up by
// up to RIDE_TURN_ARCH px, so the body folds over itself.
//
const RIDE_TURN_WAVE = 0.55
const RIDE_TURN_ARCH = 9
//
// It stands up and squats on its legs: its ride height grows by up to
// RISE_PX (inst.rise, 0..1). Standing still it rises to look round and
// drops again every RISE_HOLD_MIN..+RANGE seconds; on the move it keeps
// low (RISE_RUN). Eased at RISE_EASE per second.
//
const RISE_PX = 6
const RISE_RUN = 0.15
const RISE_STILL_SPEED = 30
const RISE_HOLD_MIN = 0.5
const RISE_HOLD_RANGE = 1.3
const RISE_EASE = 7
//
// Section radii: the head, then the body tapering evenly from BODY_R_FRONT
// to BODY_R_TAIL.
//
const HEAD_R = 11
const BODY_R_FRONT = 9.8
const BODY_R_TAIL = 3.6
//
// How high the head's and a body segment's centre ride above the ground; the
// head is carried higher so its mandibles hang down to the ground.
//
export const HEAD_RIDE = 12
const BODY_RIDE = 6
//
// The tail is carried lower than the front, on shorter legs: at its end
// everything under the body is SMALL_TAIL of what it is at the front.
//
const SMALL_TAIL = 0.62
//
// Gait bob: while it runs the body heaves up and down on its legs in sharp
// beats (one per stride, GAIT_PHASE_PER_PX rad per px run), a wave that
// reaches each segment later (GAIT_SEGMENT_LAG rad). The head heaves the
// most; the bob fades in with speed (full at GAIT_FULL_SPEED px/s).
//
const GAIT_PHASE_PER_PX = 0.3
const GAIT_SEGMENT_LAG = 0.55
const GAIT_HEAD_AMP = 2.6
const GAIT_BODY_AMP = 1.7
const GAIT_FULL_SPEED = 90
const GAIT_GAIN_EASE = 8
const GAIT_BEAT_POWER = 2.2

/**
 * Builds the spine parked on the ground at x.
 * @param {Object} inst
 */
export function initBody(inst) {
  inst.segments = []
  inst.gaitPhase = 0
  inst.gaitGain = 0
  inst.speedStretch = 1
  inst.rise = 0
  inst.riseTo = 0
  inst.riseHold = 0
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const x = inst.x - inst.dir * OFFSETS[i]
    inst.segments.push({
      x,
      y: inst.groundAt(x) - ride(inst, i),
      radius: segmentRadius(i),
      link: GAPS[i]
    })
  }
}

/**
 * How big the body is at a segment next to its front: 1 there … SMALL_TAIL
 * at the tail (its legs are that much shorter and thinner too).
 * @param {number} index - Segment
 * @returns {number}
 */
export function sizeAt(index) {
  return 1 - (1 - SMALL_TAIL) * Math.max(0, index - 1) / (SEGMENT_COUNT - 2)
}

/**
 * The body's stretch now: the charge's and the speed's, capped at MAX_STRETCH,
 * less what it is drawn in by (inst.squeeze: predator-fright.js).
 * @param {Object} inst - Predator inst
 * @returns {number}
 */
export function totalStretch(inst) {
  return Math.min(MAX_STRETCH, Math.max(1, inst.stretch ?? 1) * (inst.speedStretch ?? 1)) * inst.squeeze
}

/**
 * Spine sample for hit tests — full stretched length from the head, not lagging segment poses.
 * @param {Object} inst - Predator inst
 * @returns {Array<{x: number, y: number, radius: number, link: number}>} (`link`: how long its section is laid straight)
 */
export function samplePredatorSpineHitPoints(inst) {
  const n = inst.segments?.length ?? 0
  if (!n) return []
  const stretch = totalStretch(inst)
  const dir = inst.dir
  const pts = []
  for (let i = 0; i < n; i++) {
    const x = inst.x - dir * stretch * OFFSETS[i]
    const y = inst.groundAt(x) - ride(inst, i) - inst.headLift * (1 - i / (n - 1))
    pts.push({ x, y, radius: inst.segments[i].radius, link: GAPS[i] * stretch })
  }
  return pts
}

/**
 * Pulls the chain after the head. stretch lengthens the gaps during a charge.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function tickBody(inst, dt) {
  if (applyBlendedRideTurn(inst)) return
  const head = inst.segments[0]
  const ride0 = ride(inst, 0)
  tickGait(inst, dt)
  tickSpeedStretch(inst, dt)
  tickRise(inst, dt)
  head.x = inst.x
  head.y = inst.groundAt(inst.x) - ride0 - inst.headLift - gaitLift(inst, 0)
  const stretch = totalStretch(inst)
  const rear = inst.state === 'fright' ? REAR_CURVE : 1
  const followBase = 1 - Math.exp(-dt * (inst.spineFollowRate ?? 9))
  const maxStretch = inst.swimming ? Math.max(1, inst.stretch) * SWIM_MAX_GAP_STRETCH : Infinity
  for (let i = 1; i < inst.segments.length; i++) {
    const prev = inst.segments[i - 1]
    const seg = inst.segments[i]
    const aim = inst.dir
    const gap = GAPS[i] * stretch
    seg.link = gap
    const maxGap = GAPS[i] * maxStretch
    const wantX = prev.x - aim * gap
    const fold = Math.max(0, Math.min(1, 1 - aim * (prev.x - seg.x) / gap))
    const hump = Math.sin(Math.PI * i / inst.segments.length) * (1 - inst.squeeze) * SQUEEZE_HUMP
    const wantY = inst.groundAt(wantX) - ride(inst, i) - inst.headLift * (1 - i / inst.segments.length) ** rear - gaitLift(inst, i) - fold * FOLD_LIFT - hump
    const along = i / (inst.segments.length - 1)
    const follow = followBase * (1 - along * 0.4)
    seg.x += (wantX - seg.x) * follow
    seg.y += (wantY - seg.y) * follow
    const off = seg.x - prev.x
    Math.abs(off) > maxGap && (seg.x = prev.x + Math.sign(off) * maxGap)
    capSegmentDistance(seg, prev, GAPS[i])
  }
}

// However hard the head runs, a segment never lags further behind the one in
// front than the longest gap (its section × MAX_STRETCH), so the body never
// stretches past MAX_STRETCH of its length
function capSegmentDistance(seg, prev, gap) {
  const dx = seg.x - prev.x
  const dy = seg.y - prev.y
  const dist = Math.hypot(dx, dy)
  const cap = gap * MAX_STRETCH
  if (dist <= cap) return
  seg.x = prev.x + dx * cap / dist
  seg.y = prev.y + dy * cap / dist
}

// Stretches the gaps with the speed
function tickSpeedStretch(inst, dt) {
  const want = inst.swimming ? 1 : 1 + SPEED_STRETCH_MAX * Math.min(1, Math.abs(inst.vx) / SPEED_STRETCH_FULL)
  inst.speedStretch += (want - inst.speedStretch) * Math.min(1, dt * SPEED_STRETCH_EASE)
}

// Stands up while it is still (now tall, now low), keeps low on the move
function tickRise(inst, dt) {
  const still = !inst.swimming && Math.abs(inst.vx) < RISE_STILL_SPEED && inst.state !== 'feast'
  inst.riseHold -= dt
  if (!still) {
    inst.riseTo = RISE_RUN
    inst.riseHold = 0
  } else if (inst.riseHold <= 0) {
    inst.riseTo = inst.riseTo > 0.5 ? Math.random() * 0.3 : 0.7 + Math.random() * 0.3
    inst.riseHold = RISE_HOLD_MIN + Math.random() * RISE_HOLD_RANGE
  }
  inst.rise += (inst.riseTo - inst.rise) * Math.min(1, dt * RISE_EASE)
}

// Advances the stride by the distance run and eases the bob in and out with speed
function tickGait(inst, dt) {
  const speed = inst.swimming ? 0 : Math.abs(inst.vx)
  inst.gaitPhase += speed * dt * GAIT_PHASE_PER_PX
  inst.gaitGain += (Math.min(1, speed / GAIT_FULL_SPEED) - inst.gaitGain) * Math.min(1, dt * GAIT_GAIN_EASE)
}

// How far a segment is heaved up this frame: a sharp beat per stride, later down the body
function gaitLift(inst, index) {
  const beat = 0.5 + 0.5 * Math.sin(inst.gaitPhase - index * GAIT_SEGMENT_LAG)
  const amp = index === 0 ? GAIT_HEAD_AMP : GAIT_BODY_AMP
  return amp * inst.gaitGain * Math.pow(beat, GAIT_BEAT_POWER)
}

function ride(inst, index) {
  const legs = inst.bodyClear + (inst.rise ?? 0) * RISE_PX
  return index === 0 ? HEAD_RIDE + legs : (BODY_RIDE + legs) * sizeAt(index)
}

//
// The stick turn: the body goes from the pose captured when the turn began
// to the reversed spine link by link — every link (a segment's step from
// the one in front) turns from its old lie to its new one at its own point
// of the wave (see RIDE_TURN_WAVE), and the segment is set that link on
// from the one in front, arched up while it crosses over. So no link is
// ever longer than it was or will be: the body folds over itself and is
// drawn through the fold. Each segment sent on its own from its old place
// to its new one, the ones down the body left later across a longer way,
// and neighbours stood up to 32 px apart mid-turn (their link is 9 px).
//
function applyBlendedRideTurn(inst) {
  const from = inst.rideTurnFromSegs
  const blend = inst.rideTurnBlend
  if (!from?.length || blend == null) return false
  const dir = inst.rideTurnPoseDir ?? inst.dir
  const n = inst.segments.length
  const t = Math.max(0, Math.min(1, blend))
  let atX = 0
  let atY = 0
  let frontSrc = null
  let frontX = 0
  let frontY = 0
  for (let i = 0; i < n; i++) {
    const x = inst.x - dir * inst.stretch * OFFSETS[i]
    const y = inst.groundAt(x) - ride(inst, i) - inst.headLift * (1 - i / Math.max(1, n - 1))
    const seg = inst.segments[i]
    const src = from[i] ?? seg
    const u = rideTurnWave(t, i, n)
    seg.link = src.link + (GAPS[i] * inst.stretch - src.link) * u
    const oldX = frontSrc ? src.x - frontSrc.x : src.x
    const oldY = frontSrc ? src.y - frontSrc.y : src.y
    const newX = frontSrc ? x - frontX : x
    const newY = frontSrc ? y - frontY : y
    atX += oldX + (newX - oldX) * u
    atY += oldY + (newY - oldY) * u
    seg.x = atX
    seg.y = atY - Math.sin(u * Math.PI) * RIDE_TURN_ARCH
    frontSrc = src
    frontX = x
    frontY = y
  }
  return true
}
//
// A segment's point of the stick turn's wave (index along the body, from
// the head), eased.
//
function rideTurnWave(t, index, count) {
  const at = count > 1 ? Math.min(1, index / (count - 1)) : 0
  const u = Math.max(0, Math.min(1, (t - at * RIDE_TURN_WAVE) / (1 - RIDE_TURN_WAVE)))
  return u * u * (3 - 2 * u)
}

//
// The way from each segment to the one in front of it (none for the head):
// evenly shorter towards the tail, BODY_LENGTH in all.
//
function sectionGaps() {
  const last = SEGMENT_COUNT - 2
  const shares = Array.from({ length: SEGMENT_COUNT - 1 }, (_, i) => 1 - (1 - SECTION_TAIL) * i / last)
  const all = shares.reduce((sum, share) => sum + share, 0)
  return [0, ...shares.map(share => share * BODY_LENGTH / all)]
}
function segmentRadius(index) {
  if (index === 0) return HEAD_R
  return BODY_R_FRONT + (BODY_R_TAIL - BODY_R_FRONT) * (index - 1) / (SEGMENT_COUNT - 2)
}
