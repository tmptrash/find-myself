//
// Spine. The head moves first. Each segment behind it chases the one in
// front with its own lag, so a stop ripples down the body; turning round, it
// bends round after the head (see TURN_BEND).
//
// Head-to-tail length and the number of body sections along it (one per
// segment behind the head). A section is the shorter the nearer the tail:
// the last one is SECTION_TAIL of the first (GAPS: from each segment to the
// one in front of it, OFFSETS: from the head to each). The head is only HEAD_GAP of a section before the first segment: it lies on its plate.
//
const SEGMENT_COUNT = 17
const BODY_LENGTH = 171
const SECTION_TAIL = 0.42
const HEAD_GAP = 0.72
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
// It turns round as a long animal does on the ground: the head swings round
// towards the viewer and the body goes round the same bend after it, down to
// the tail's tip. Every segment has a heading of its own (`yaw`, radians: 0
// to the right, PI to the left, PI / 2 at the viewer): the head's, as it was
// when the head was there. The bend is TURN_BEND px of the body long and runs
// down it as fast as the head runs, and TURN_FLOW px/s more, so it turns
// round standing still too (slower where the spine is told to follow slower
// than FOLLOW_RATE). Walking round a bend of the ground (inst.turnPace: how fast
// its head goes along it, px/s) it runs down the body just as fast as that:
// every segment comes by where the head went. The head's heading is kept every TRAIL_STEP px of its
// way. What lies nearer to the viewer is drawn lower, by DEPTH_TILT of how
// much nearer it is (a segment's `lane`). In the bend the segments keep to
// their places closely (TIGHT_EASE per second).
//
const TURN_BEND = 78
const TURN_FLOW = 230
const TURN_FLOW_LEAST = 0.4
const FOLLOW_RATE = 9
const TRAIL_STEP = 3
export const DEPTH_TILT = 0.17
const TIGHT_EASE = 14
//
// Its head thrown up, the body rises toward it evenly.
//
// How soon the head comes up to where it is thrown (per second).
//
const LIFT_EASE = 22
//
// Led along its trail (layOnTrail), it rears up with its front part only (REAR_CURVE), softer.
//
const LED_LIFT_EASE = 9
const REAR_CURVE = 2.6
//
// Turning round with a stick on its back (the stick turn), it turns about
// the stick's middle: its head goes first, the part under the stick
// RIDE_TURN_LEAD of the turn after it, all of it as one with the stick, and
// the tail follows as a wave, its tip RIDE_TURN_WAVE of the turn behind the
// head. So it bends into an S round the stick, its head coming by on the
// viewer's side and its tail on the far one. It takes up the lanes of that
// bend within RIDE_TURN_LANES of the turn.
//
const RIDE_TURN_LEAD = 0.16
const RIDE_TURN_WAVE = 0.42
const RIDE_TURN_LANES = 0.2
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
const BODY_R_FRONT = 11.2
const BODY_R_TAIL = 4.1
//
// How high the head's and a body segment's centre ride above the ground; the
// head only so much higher that it sits right on the first segment, with no neck.
//
export const HEAD_RIDE = 10.4
const BODY_RIDE = 7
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
//
// Shaking a stick off its back (inst.writhe, 0 … 1) it bends to the sides and arches up in waves that run down it
// (WRITHE.lag rad later at every segment), at two paces (rad/s) so that no two jerks are alike: so many px up, along
// and to the viewer and back at the most; its front throws itself about more than its tail (WRITHE.tail of it).
//
const WRITHE = { up: 13, along: 5, lane: 6, fast: 21, slow: 8.3, lag: 0.62, tail: 0.45 }
//
// Led again after it went by itself (den-centipede.js) it does not leap onto its trail: what lies between goes away over SEAM_SEC s.
//
const SEAM_SEC = 0.45
const TRAIL_COUNT = Math.ceil(BODY_LENGTH * MAX_STRETCH / TRAIL_STEP) + 1
const HALF = 0.5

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
  inst.liftNow = inst.headLift
  inst.turn = { at: inst.dir > 0 ? 0 : 1, trail: new Float32Array(TRAIL_COUNT), rest: 0, left: 0, tight: 0 }
  inst.writheT = 0
  inst.seam = null
  settleTurn(inst)
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const x = inst.x - inst.dir * OFFSETS[i]
    inst.segments.push({
      x,
      y: inst.groundAt(x) - ride(inst, i),
      radius: segmentRadius(i),
      link: GAPS[i],
      yaw: headYaw(inst),
      lane: 0,
      z: 0,
      isBehind: false,
      vx: 0,
      wx: 0,
      wy: 0,
      up: 0,
      upSpeed: 0,
      upPull: 0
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
 * The body's stretch now: the charge's and the speed's, capped at MAX_STRETCH.
 * @param {Object} inst - Predator inst
 * @returns {number}
 */
export function totalStretch(inst) {
  return Math.min(MAX_STRETCH, Math.max(1, inst.stretch ?? 1) * (inst.speedStretch ?? 1))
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
    const y = inst.groundAt(x) - ride(inst, i) - inst.liftNow * (1 - i / (n - 1)) - inst.segments[i].up
    pts.push({ x, y, radius: inst.segments[i].radius, link: GAPS[i] * stretch })
  }
  return pts
}

/**
 * True while any of the body is still going round a turn, or may be (one led by its trail).
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isTurning(inst) {
  return inst.isLed || inst.turn.left > 0 || Boolean(inst.rideTurnPivot)
}

/**
 * Lays the body on its head's trail (a centipede led along it: Predator.lead), instead of tickBody.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 * @param {(gone: number, out: Object) => Object} trailAt - Fills a point `gone` px behind the head: `x`, `yaw`, `lane` (px lower for being nearer to the viewer), `z` (how much nearer it is)
 */
export function layOnTrail(inst, dt, trailAt) {
  const { segments, trailPoint, seam } = inst
  const isSeamNew = seam?.left === 1
  const seamShare = seam ? smoothstep(seam.left) : 0
  inst.liftNow += (inst.headLift + inst.nod.lift - inst.liftNow) * Math.min(1, dt * LED_LIFT_EASE)
  tickGait(inst, dt)
  tickRise(inst, dt)
  segments.forEach((seg, i) => {
    const { x, yaw, lane, z } = trailAt(OFFSETS[i], trailPoint)
    const wasX = seg.x
    const wasY = seg.y
    seg.x = x
    seg.yaw = yaw
    seg.lane = lane
    seg.z = z
    seg.link = GAPS[i]
    seg.y = inst.groundAt(x) - ride(inst, i) - inst.liftNow * (1 - i / segments.length) ** REAR_CURVE - gaitLift(inst, i) + lane
    if (seam) {
      if (isSeamNew) seam.off[i] = { x: wasX - seg.x, y: wasY - seg.y }
      seg.x += seam.off[i].x * seamShare
      seg.y += seam.off[i].y * seamShare
    }
    seg.vx = dt > 0 ? (seg.x - wasX) / dt : 0
  })
  if (!seam) return
  seam.left -= dt / SEAM_SEC
  seam.left <= 0 && (inst.seam = null)
}

/**
 * It is to be laid on a trail from now on: from where it lies now over to it softly.
 * @param {Object} inst - Predator inst
 */
export function beginSeam(inst) {
  dropWrithe(inst)
  inst.seam = { left: 1, off: [] }
}

/**
 * It goes by itself again (tickBody), just as it lies: whatever bend it is in runs on down its body.
 * @param {Object} inst - Predator inst
 */
export function takeOver(inst) {
  inst.seam = null
  inst.speedStretch = 1
  keepTurn(inst)
}

/**
 * How far behind the head each segment is on a body at rest.
 * @returns {number[]} Px along it
 */
export function segmentOffsets() {
  return OFFSETS
}

/**
 * How far the stick (and the body under it) has turned in a stick turn.
 * @param {number} blend - The turn's time, 0..1
 * @returns {number} 0 as it lay … 1 turned round
 */
export function rideTurnShare(blend) {
  return easedShare(blend, RIDE_TURN_LEAD)
}

/**
 * Pulls the chain after the head. stretch lengthens the gaps during a charge.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function tickBody(inst, dt) {
  dropWrithe(inst)
  layBody(inst, dt)
  addWrithe(inst, dt)
}
function layBody(inst, dt) {
  inst.liftNow += (inst.headLift + inst.nod.lift - inst.liftNow) * Math.min(1, dt * LIFT_EASE)
  if (applyBlendedRideTurn(inst, dt)) return
  tickTurn(inst, dt)
  const turning = inst.turn.left > 0
  inst.turn.tight += ((turning ? 1 : 0) - inst.turn.tight) * Math.min(1, dt * TIGHT_EASE)
  const head = inst.segments[0]
  const ride0 = ride(inst, 0)
  tickGait(inst, dt)
  tickSpeedStretch(inst, dt)
  tickRise(inst, dt)
  head.x = inst.x
  head.vx = inst.vx
  head.yaw = headYaw(inst)
  head.y = inst.groundAt(inst.x) - ride0 - inst.liftNow - gaitLift(inst, 0)
  const stretch = totalStretch(inst)
  const followBase = 1 - Math.exp(-dt * (inst.spineFollowRate ?? FOLLOW_RATE))
  const maxStretch = inst.swimming ? Math.max(1, inst.stretch) * SWIM_MAX_GAP_STRETCH : Infinity
  for (let i = 1; i < inst.segments.length; i++) {
    const prev = inst.segments[i - 1]
    const seg = inst.segments[i]
    const wasX = seg.x
    const gap = GAPS[i] * stretch
    seg.link = gap
    const maxGap = GAPS[i] * maxStretch
    seg.yaw = turning ? yawAt(inst.turn, (OFFSETS[i] - GAPS[i] * HALF) * stretch) : head.yaw
    const wantX = prev.x - Math.cos(seg.yaw) * gap
    const wantY = inst.groundAt(wantX) - ride(inst, i) - inst.liftNow * (1 - i / inst.segments.length) - gaitLift(inst, i)
    const along = i / (inst.segments.length - 1)
    const loose = followBase * (1 - along * 0.4)
    const follow = loose + (1 - loose) * inst.turn.tight
    seg.y -= seg.lane
    seg.x += (wantX - seg.x) * follow
    seg.y += (wantY - seg.y) * follow
    const off = seg.x - prev.x
    Math.abs(off) > maxGap && (seg.x = prev.x + Math.sign(off) * maxGap)
    capSegmentDistance(seg, prev, GAPS[i])
    seg.vx = turning && dt > 0 ? (seg.x - wasX) / dt : inst.vx
  }
  layLanes(inst)
}
//
// The writhing (see WRITHE) laid over the body as it is, and taken off again before the next frame lays it.
//
function addWrithe(inst, dt) {
  const { writhe, segments } = inst
  if (writhe <= 0) return
  inst.writheT += dt
  const t = inst.writheT
  segments.forEach((seg, i) => {
    const size = writhe * (1 - (1 - WRITHE.tail) * i / segments.length)
    const bend = Math.sin(t * WRITHE.slow - i * WRITHE.lag)
    const jerk = Math.sin(t * WRITHE.fast - i * WRITHE.lag * 2) * Math.sin(t * WRITHE.slow * HALF + 1)
    seg.wx = size * WRITHE.along * (bend + jerk) * HALF
    seg.wy = size * (WRITHE.lane * bend - WRITHE.up * Math.max(0, bend * HALF + jerk))
    seg.x += seg.wx
    seg.y += seg.wy
  })
}
function dropWrithe({ segments }) {
  segments.forEach(seg => {
    seg.x -= seg.wx
    seg.y -= seg.wy
    seg.wx = seg.wy = 0
  })
}
function smoothstep(u) {
  return u * u * (3 - 2 * u)
}
//
// Swings the head round to the way it goes and lets its heading run down the
// body (see TURN_BEND).
//
function tickTurn(inst, dt) {
  const { turn } = inst
  const to = inst.dir > 0 ? 0 : 1
  if (turn.at === to && turn.left <= 0) return
  const flow = Math.min(1, Math.max(TURN_FLOW_LEAST, (inst.spineFollowRate ?? FOLLOW_RATE) / FOLLOW_RATE))
  const way = (inst.turnPace ?? Math.abs(inst.vx) + TURN_FLOW * flow) * dt
  const before = headYaw(inst)
  const step = Math.min(Math.abs(to - turn.at), way / TURN_BEND)
  turn.left = step > 0 ? TRAIL_COUNT * TRAIL_STEP : turn.left - way
  turn.at = Math.abs(to - turn.at) <= step ? to : turn.at + Math.sign(to - turn.at) * step
  if (turn.left <= 0) {
    settleTurn(inst)
    return
  }
  runTrail(turn, way, before, headYaw(inst))
}
//
// The head has gone `way` px on, its heading from `before` to `now`.
//
function runTrail(turn, way, before, now) {
  const { trail } = turn
  turn.rest += way
  const fresh = Math.min(TRAIL_COUNT, Math.floor(turn.rest / TRAIL_STEP))
  turn.rest -= Math.floor(turn.rest / TRAIL_STEP) * TRAIL_STEP
  if (fresh <= 0) return
  trail.copyWithin(fresh, 0, TRAIL_COUNT - fresh)
  for (let i = 0; i < fresh; i++) trail[i] = now + (before - now) * Math.min(1, (turn.rest + i * TRAIL_STEP) / way)
}
function settleTurn(inst) {
  inst.turn.trail.fill(headYaw(inst))
  inst.turn.rest = 0
  inst.turn.left = 0
}
//
// The head's heading: it starts into the turn and out of it softly.
//
function headYaw(inst) {
  return Math.PI * (1 - Math.cos(Math.PI * inst.turn.at)) * HALF
}
//
// The heading `gone` px of the body behind the head.
//
function yawAt(turn, gone) {
  const { trail, rest } = turn
  const at = Math.max(0, (gone - rest) / TRAIL_STEP)
  const i = Math.min(TRAIL_COUNT - 2, Math.floor(at))
  return trail[i] + (trail[i + 1] - trail[i]) * Math.min(1, at - i)
}
//
// Sets every segment as much lower as it is nearer to the viewer than the
// tail, which keeps to its lane.
//
function layLanes(inst) {
  const { segments } = inst
  let near = 0
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i]
    seg.lane = near * DEPTH_TILT
    seg.y += seg.lane
    near += Math.sin(seg.yaw) * seg.link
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
  const still = !inst.swimming && !inst.isLying && Math.abs(inst.vx) < RISE_STILL_SPEED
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
  const speed = inst.swimming ? 0 : inst.turnPace ?? Math.abs(inst.vx)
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
// the one in front) swings round from its old heading to its new one, by way
// of the viewer, at its own point of the turn, and the segment is set that
// link on from the one in front. So the body bends and is never longer than
// it was or will be. The whole of it is then moved so that the point under
// the stick's middle (`pivot.at` px of the body behind the head) goes its
// even way to `pivot.x` and keeps to its lane. Going on as it turns, all of it
// is `pivot.run` px further on by now, over the ground that is there, still
// heaving with its steps.
//
function applyBlendedRideTurn(inst, dt) {
  const from = inst.rideTurnFromSegs
  const blend = inst.rideTurnBlend
  const pivot = inst.rideTurnPivot
  if (!from?.length || blend == null || !pivot) return false
  tickGait(inst, dt)
  tickSpeedStretch(inst, dt)
  const stretch = totalStretch(inst)
  const dir = inst.rideTurnPoseDir ?? inst.dir
  const nextYaw = dir > 0 ? 0 : Math.PI
  const headX = pivot.x + pivot.run + dir * pivot.at
  const { segments } = inst
  const last = segments.length - 1
  let bodyAt = 0
  let near = 0
  segments.forEach((seg, i) => {
    const src = from[i]
    const front = from[i - 1] ?? src
    const u = rideTurnShareAt(blend, bodyAt, pivot)
    const x = headX - dir * stretch * OFFSETS[i]
    const y = inst.groundAt(x) - ride(inst, i) - inst.liftNow * (1 - i / last) - gaitLift(inst, i)
    const hill = inst.groundAt(src.x + pivot.run) - inst.groundAt(src.x)
    const fromY = src.y - src.lane + hill
    const slack = i ? src.x - front.x + Math.cos(src.yaw) * src.link : 0
    seg.vx = seg.x
    seg.yaw = src.yaw + (nextYaw - src.yaw) * u
    seg.link = src.link + (GAPS[i] * stretch - src.link) * u
    i && (near -= Math.sin(seg.yaw) * seg.link)
    seg.x = i ? segments[i - 1].x - Math.cos(seg.yaw) * seg.link + slack * (1 - u) : 0
    seg.y = fromY + (y - fromY) * u
    seg.lane = near * DEPTH_TILT
    bodyAt += seg.link
  })
  const middle = alongBody(segments, pivot.at, segmentX)
  const middleLane = alongBody(segments, pivot.at, segmentLane)
  const lanes = Math.min(1, blend / RIDE_TURN_LANES)
  pivot.fromX ??= from[0].x + middle - segments[0].x
  const shift = pivot.run + pivot.fromX + (pivot.x - pivot.fromX) * rideTurnShare(blend) - middle
  segments.forEach((seg, i) => {
    seg.x += shift
    seg.vx = dt > 0 ? (seg.x - seg.vx) / dt : 0
    seg.lane = from[i].lane + (seg.lane - middleLane - from[i].lane) * lanes
    seg.y += seg.lane
  })
  inst.x = segments[0].x
  keepTurn(inst)
  return true
}
//
// The body's own turn goes on from where the stick turn leaves the body, so
// one cut short does not throw it.
//
function keepTurn(inst) {
  const { turn, segments } = inst
  turn.at = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * segments[0].yaw / Math.PI))) / Math.PI
  turn.rest = 0
  turn.left = TRAIL_COUNT * TRAIL_STEP
  turn.tight = 1
  for (let i = 0; i < TRAIL_COUNT; i++) turn.trail[i] = alongBody(segments, i * TRAIL_STEP, segmentYaw)
}
//
// How far a place `at` px behind the head has turned: with the head, with
// the stick, or later down the tail.
//
function rideTurnShareAt(blend, at, { nearAt, farAt }) {
  if (at < nearAt) return easedShare(blend, RIDE_TURN_LEAD * at / nearAt)
  if (at <= farAt) return rideTurnShare(blend)
  const down = Math.min(1, (at - farAt) / (BODY_LENGTH - farAt))
  return easedShare(blend, RIDE_TURN_LEAD + (RIDE_TURN_WAVE - RIDE_TURN_LEAD) * down)
}
function easedShare(blend, late) {
  const u = Math.max(0, Math.min(1, (blend - late) / (1 - RIDE_TURN_WAVE)))
  return u * u * (3 - 2 * u)
}
//
// What a segment has (`read`), read `at` px behind the head, between two of
// them too.
//
function alongBody(segments, at, read) {
  let gone = 0
  for (let i = 1; i < segments.length; i++) {
    const { link } = segments[i]
    const front = read(segments[i - 1])
    if (gone + link >= at) return front + (read(segments[i]) - front) * (at - gone) / link
    gone += link
  }
  return read(segments[segments.length - 1])
}
function segmentX(seg) {
  return seg.x
}
function segmentLane(seg) {
  return seg.lane
}
function segmentYaw(seg) {
  return seg.yaw
}

//
// The way from each segment to the one in front of it (none for the head):
// evenly shorter towards the tail, BODY_LENGTH in all.
//
function sectionGaps() {
  const last = SEGMENT_COUNT - 2
  const shares = Array.from({ length: SEGMENT_COUNT - 1 }, (_, i) => i ? 1 - (1 - SECTION_TAIL) * i / last : HEAD_GAP)
  const all = shares.reduce((sum, share) => sum + share, 0)
  return [0, ...shares.map(share => share * BODY_LENGTH / all)]
}
function segmentRadius(index) {
  if (index === 0) return HEAD_R
  return BODY_R_FRONT + (BODY_R_TAIL - BODY_R_FRONT) * (index - 1) / (SEGMENT_COUNT - 2)
}
