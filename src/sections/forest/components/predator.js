import { CFG } from '../../../cfg.js'
import { initBody, isTurning, samplePredatorSpineHitPoints, sizeAt, takeOver, tickBody } from './predator-body.js'
import * as PredatorDraw from './predator-draw.js'
import { bodyGround, isOverLake, tickLegs } from './predator-ik.js'
import { initEyes, tickEyes } from './predator-eyes.js'
import * as Fright from './predator-fright.js'
import * as Nod from './predator-nod.js'
import * as Toss from './predator-toss.js'
import { BEAR_PASSES, RUSH_PACE, secToSpan, tickMove, startFleeMove } from './predator-move.js'
import * as Sound from '../../../utils/sound.js'

//
// Low predatory crawler. Pose is computed every frame from the spine, the
// leg targets and the eye targets — there is no baked walk cycle.
//
const LEG_PAIRS = 15
//
// One leg pair on every segment from LEG_FIRST_SEG but the last one: the
// tail's claws are its own.
//
const LEG_FIRST_SEG = 1
//
// Near-side legs start half a stride ahead so the two rows alternate.
//
const NEAR_FOOT_LEAD = 5
const NEAR_STEP_DELAY = 0.08
const DRAW_Z = CFG.visual.zIndex.player - 1
//
// The head turns to what it goes for, as if the jaws were an arrow pointing at
// it: the upper jaw (the head's axis) and the lower one make a sector, and
// the sector's bisector points at the target, so the head tilts up by half
// the opening as the mouth opens. Its target is whom it attacks (aimAt, in
// HEAD_AIM_STATES), within HEAD_PITCH_MAX rad up or
// down (GAZE_PITCH_MAX at whom it only looks up at), eased at HEAD_PITCH_EASE per second; otherwise it
// carries the head as the ground under it slopes (SLOPE_PX px to either side) and nods, sniffs and looks about
// (predator-nod.js). The upper jaw is part of the head and
// never moves on its own: only the lower jaw — the poison claws — opens
// (PredatorDraw.JAW_OPEN).
//
// The mouth is open while it attacks (MOUTH_BY_STATE) as it writhes under a stick and as far as its owner has it open to eat (`bite`). It opens at MOUTH_OPEN_EASE and shuts
// at MOUTH_SHUT_EASE per second.
//
const HEAD_PITCH_MAX = 1
const GAZE_PITCH_MAX = 1.5
const HEAD_PITCH_EASE = 14
const SLOPE_PX = 6
const HEAD_AIM_STATES = ['hunt', 'lunge', 'stalk']
const MOUTH_OPEN_EASE = 12
const MOUTH_SHUT_EASE = 40
//
// Attacking, it runs with its mouth open (how wide, by state); catching the
// hero (coast) it snaps shut.
//
const MOUTH_BY_STATE = { hunt: 0.8, lunge: 1 }
//
// The tail's two legs snap shut twice within TAIL_SNAP_SEC every
// TAIL_SNAP_MIN..+RANGE seconds, and much oftener (TAIL_ATTACK_MIN..+RANGE)
// while it attacks (inst.tailShut: 0 spread … 1 shut).
//
const TAIL_SNAP_MIN = 2.5
const TAIL_SNAP_RANGE = 4
const TAIL_SNAP_SEC = 0.5
const TAIL_ATTACK_MIN = 0.35
const TAIL_ATTACK_RANGE = 0.5
//
// Its tongue, forked as a snake's, tastes the air: every TONGUE_MIN..+RANGE s
// it darts out TONGUE_FLICKS times, TONGUE_SEC s each (inst.tongue: 0 in … 1
// out). It works its jaw now and then as well: every GNASH_MIN..+RANGE s it
// drops and shuts it GNASH_TIMES times within GNASH_SEC s (inst.gnash:
// 0 shut … 1 dropped).
//
const TONGUE_MIN = 2.2
const TONGUE_RANGE = 3.6
const TONGUE_FLICKS = 3
const TONGUE_SEC = 0.42
const GNASH_MIN = 3
const GNASH_RANGE = 4.5
const GNASH_TIMES = 3
const GNASH_SEC = 1.1
const HERO_HIT_HALF_W = 15
const HERO_HIT_H = 69
const SNOUT_HALF = 4.1
//
// Its foot taps are heard by their distance from the hero, as every sound
// of the level (Sound.heard): gone FOOT_HEAR px off; their loudness is set
// anew once it has changed by FOOT_NEAR_STEP.
//
const FOOT_HEAR = CFG.audio.hear.step
const FOOT_NEAR_STEP = 0.02
//
// It hisses all the while it attacks the hero (ATTACK_STATES), heard
// HISS_HEAR px off, and HISS_LINGER s on once it has broken off (a hero
// hopping beside it is lost and found at every hop: its hiss does not
// stutter with him); a burst by it it hisses at for a moment too
// (predator-fright.js). Swimming, its strokes are heard: a take of the water
// steps (the hero's own splash as he falls into the lake), no two played
// alike (Sound.playWaterStroke), every STROKE_EVERY s — sooner or later
// by up to STROKE_EVERY_JITTER of that —, STROKE_VOLUME loud right by him,
// gone STROKE_HEAR px off — only under way, STROKE_MIN_SPEED px/s at least
// (resting in the water by the island, or turning round there, it makes
// none).
//
const ATTACK_STATES = ['hunt', 'lunge']
//
// Whatever it is about, it hisses at a runner bird no farther than SPITE.from px from any part of it, till that is SPITE.to px off
// (inst.spite: where the bird is), its mouth open and its eye on it; SPITE.up px over its feet is what it looks at.
//
const SPITE = { from: 230, to: 280, up: 22 }
const HISS_HEAR = CFG.audio.hear.splash
const HISS_LINGER = 0.25
const STROKE_EVERY = 0.8
const STROKE_EVERY_JITTER = 0.3
const STROKE_MIN_SPEED = 20
const STROKE_VOLUME = 0.42
const STROKE_HEAR = CFG.audio.hear.splash
//
// A burst closer than this (to the body centre) frightens the crawler off.
//
const FLEE_TRIGGER_RADIUS = 460
//
// Swimming body rides half under the water line.
//
const SWIM_SURFACE_SINK = 16
//
// Width inside the shore over which the swim line eases down from the ground.
//
const SWIM_SHORE_RAMP_PX = 56

/**
 * Bakes its picture once per live k (before it is first drawn).
 * @param {Object} k - Kaplay inst
 * @returns {Promise<boolean>} Whether it is there
 */
export function load(k) {
  return PredatorDraw.load(k)
}

/**
 * Creates the crawler on the ground line.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - Head start X
 * @param {number} cfg.minX - Left wander bound
 * @param {number} cfg.maxX - Right wander bound
 * @param {function(number): number} cfg.groundAt - Flat ground's Y under a world X (up is smaller); its bumps come from inst.surfaceRay, set by the level
 * @param {Object} cfg.hero - Hero inst
 * @param {Object} cfg.zones - Level zones
 * @param {Object} [cfg.sfx] - Shared Sound inst for foot taps
 * @param {number} [cfg.dir=-1] - Initial facing, -1 left, 1 right
 * @param {{x1: number, x2: number, surfaceY: number}} [cfg.water] - Lake span the crawler can swim across
 * @param {number} [cfg.fleeLeftX] - Far-left swim target when fleeing left
 * @param {number} [cfg.homeX] - Roam-home X (the roam strip's right end)
 * @param {number} [cfg.roamLeftX] - Left end of the roam strip; set, the crawler with a stick on its back walks to and fro between it and homeX
 * @param {number} [cfg.rushPace] - The most it ever runs (px/s): what the apple bug reckons with
 * @param {number} [cfg.lakeBehindZ] - Draw z while any body part is over the lake (or it swims): behind the water, its bed, its stones and rim
 * @param {{x1: number, x2: number, z: number}} [cfg.frontSpan] - While any body part is within x1..x2 it draws at z (in front of a big prop there)
 * @returns {Object} Predator inst
 */
export function create(cfg) {
  const inst = {
    k: cfg.k,
    sfx: cfg.sfx,
    x: cfg.x,
    y: cfg.groundAt(cfg.x),
    dir: cfg.dir ?? -1,
    minX: cfg.minX,
    maxX: cfg.maxX,
    landAt: cfg.groundAt,
    groundAt: null,
    water: cfg.water ?? null,
    fleeLeftX: cfg.fleeLeftX ?? cfg.minX,
    homeX: cfg.homeX ?? cfg.x,
    roamLeftX: cfg.roamLeftX ?? null,
    roamGoalX: null,
    passesLeft: BEAR_PASSES,
    quarry: null,
    shedX: null,
    rushPace: cfg.rushPace ?? RUSH_PACE,
    frontSpan: cfg.frontSpan ?? null,
    lakeZ: cfg.lakeBehindZ ?? null,
    overLake: false,
    swimming: false,
    fleePath: null,
    fleeDir: 0,
    hero: cfg.hero,
    zones: cfg.zones,
    state: 'search',
    stateTime: 0.4,
    vx: 0,
    ax: 0,
    speedTarget: 0,
    burst: 0.2,
    stretch: 1,
    headLift: 0,
    bodyClear: 7,
    idleTime: 0,
    wobblePhase: Math.random() * 6,
    orientKick: false,
    turnPace: null,
    look: PredatorDraw.create(cfg.k),
    tailSnapIn: TAIL_SNAP_MIN + Math.random() * TAIL_SNAP_RANGE,
    tailSnapLeft: 0,
    tailShut: 0,
    tongueIn: TONGUE_MIN + Math.random() * TONGUE_RANGE,
    tongueLeft: 0,
    tongue: 0,
    gnashIn: GNASH_MIN + Math.random() * GNASH_RANGE,
    gnashLeft: 0,
    gnash: 0,
    mouth: 0,
    headPitch: 0,
    footHearable: false,
    footNear: 0,
    hissLeft: 0,
    spite: null,
    spiteAt: { x: 0, y: 0 },
    isAtMeal: false,
    strokeIn: 0,
    isLed: false,
    isLying: false,
    trailPoint: { x: 0, yaw: 0, lane: 0, z: 0 },
    aimAt: null,
    gazeAt: null,
    slopePitch: 0,
    nod: Nod.create(),
    nodHow: { isCalm: true, isLying: false, isSwimming: false, isGazing: false },
    drawAmid: null,
    isAfterPrey: false,
    writhe: 0,
    bite: 0,
    mouthful: 0,
    drawMorsel: null
  }
  inst.groundAt = x => predatorSurfaceAt(inst, x)
  Fright.init(inst)
  Toss.init(inst)
  initBody(inst)
  initLegs(inst)
  initEyes(inst)
  inst.obj = cfg.k.add([
    cfg.k.z(DRAW_Z),
    {
      draw() {
        PredatorDraw.onDraw(inst)
      }
    }
  ])
  return inst
}

/**
 * From now on its owner leads it (den-centipede.js): it goes nowhere of itself, its body is laid on its
 * head's trail. The owner sets its `state` (how it looks and sounds), `vx`, `headLift`, `bodyClear`, `isLying` (it never stands up),
 * `isAfraid`, `aimAt` (what it looks at, null: nothing), `gazeAt` (whom it raises its head to look up at while it is calm, led or not) and `slopePitch` (rad its head is bowed by the ground), then calls updateLed.
 * @param {Object} inst - Predator inst
 */
export function lead(inst) {
  inst.isLed = true
  inst.holdFacing = false
  inst.stretch = 1
  inst.fleePath = null
}

/**
 * It is let go of: it goes by itself again, on from where it is and as it lies (update).
 * @param {Object} inst - Predator inst
 */
export function letGo(inst) {
  inst.isLed = false
  inst.isLying = false
  inst.isAfterPrey = false
  inst.isAtMeal = false
  inst.aimAt = null
  inst.turnPace = null
  inst.slopePitch = 0
  inst.segments.forEach(seg => (seg.isBehind = false))
  inst.state = 'search'
  inst.stateTime = 0
  inst.burst = 0
  inst.speedTarget = Math.abs(inst.vx)
  takeOver(inst)
}

/**
 * Puts it somewhere else at once, stretched out along the ground there (as a level is entered).
 * @param {Object} inst - Predator inst
 * @param {number} x - World X of its head
 * @param {number} dir - The way it looks, -1 left, 1 right
 */
export function placeAt(inst, x, dir) {
  inst.x = x
  inst.dir = dir
  inst.vx = 0
  initBody(inst)
  standLegs(inst)
}

/**
 * Puts its feet down where its body is, at one go.
 * @param {Object} inst - Predator inst
 */
export function standLegs(inst) {
  inst.legs.forEach(leg => {
    leg.footX = inst.segments[leg.seg].x
    leg.plantX = leg.footX
  })
}

/**
 * Tells it where the runner birds are this frame: at one near it, it hisses (see SPITE).
 * @param {Object} inst - Predator inst
 * @param {Array<{x: number, y: number}>} birds - World points of their feet
 */
export function minds(inst, birds) {
  const { segments, spite, spiteAt } = inst
  let near = spite ? SPITE.to : SPITE.from
  inst.spite = null
  for (const { x, y } of birds) {
    for (const seg of segments) {
      const far = Math.hypot(x - seg.x, y - seg.y)
      if (far >= near) continue
      near = far
      spiteAt.x = x
      spiteAt.y = y - SPITE.up
      inst.spite = spiteAt
    }
  }
}

/**
 * Lives a led crawler on.
 * @param {Object} inst - Predator inst (lead)
 * @param {number} dt - Seconds
 * @param {(inst: Object, dt: number) => void} lay - Lays its body where it is now (layOnTrail)
 */
export function updateLed(inst, dt, lay) {
  syncFootstepAudibility(inst)
  Fright.settle(inst, dt)
  tickHiss(inst, dt)
  tickNod(inst, dt)
  Toss.drop(inst)
  lay(inst, dt)
  Toss.onUpdate(inst, dt)
  tickLegs(inst, dt, inst.state === 'lunge')
  tickEyes(inst, dt, inst.aimAt ?? inst.spite ?? inst.gazeAt)
  tickTail(inst, dt)
  tickMouth(inst, dt)
  tickTongue(inst, dt)
  tickGnash(inst, dt)
  inst.y = inst.segments[0].y
  syncDrawZ(inst)
}

/**
 * Steps controller, spine, legs and eyes.
 * @param {Object} inst
 * @param {number} dt
 */
export function update(inst, dt) {
  if (!inst) return
  syncFootstepAudibility(inst)
  tickMove(inst, dt)
  Fright.settle(inst, dt)
  tickHiss(inst, dt)
  tickStrokes(inst, dt)
  tickNod(inst, dt)
  Toss.drop(inst)
  tickBody(inst, dt)
  Toss.onUpdate(inst, dt)
  inst.slopePitch = slopeUnder(inst)
  tickLegs(inst, dt, inst.writhe > 0 || inst.state === 'lunge')
  tickEyes(inst, dt, inst.quarry ?? inst.spite ?? inst.gazeAt)
  tickTail(inst, dt)
  tickMouth(inst, dt)
  tickTongue(inst, dt)
  tickGnash(inst, dt)
  inst.y = inst.segments[0].y
  syncDrawZ(inst)
}

/**
 * True when the hero's live hitbox overlaps any body segment, including the snout.
 * @param {Object} inst
 * @param {number} heroX - Fallback center X when the live area is unavailable
 * @param {number} heroFootY - Fallback foot Y
 * @returns {boolean}
 */
export function isTouchingHero(inst, heroX, heroFootY) {
  if (!inst || inst.state === 'coast' || inst.obj?.hidden) return false
  return overlapsHeroHitbox(inst, heroX, heroFootY)
}

/**
 * Same geometry as isTouchingHero, but ignores coast/hidden — for respawn nudge.
 * @param {Object} inst
 * @param {number} heroX
 * @param {number} heroFootY
 * @returns {boolean}
 */
/**
 * True when a falling twig segment crosses the crawler's back.
 * @param {Object} inst - Predator inst
 * @param {number} x1 - Twig start X
 * @param {number} y1 - Twig start Y
 * @param {number} x2 - Twig end X
 * @param {number} y2 - Twig end Y
 * @returns {{ x: number, y: number, index: number }|null} Mount point on the back
 */
export function predatorBackCatchPoint(inst, x1, y1, x2, y2) {
  if (!inst?.segments?.length || inst.obj?.hidden) return null
  let best = null
  let bestD = 22
  for (let i = 1; i < inst.segments.length - 1; i++) {
    const seg = inst.segments[i]
    const topX = seg.x
    const topY = seg.y - seg.radius * 0.45
    const d = pointSegDistance(topX, topY, x1, y1, x2, y2)
    if (d < bestD) {
      bestD = d
      best = { x: topX, y: topY - 2, index: i }
    }
  }
  return best
}

export function overlapsHeroHitbox(inst, heroX, heroFootY) {
  if (!inst || inst.obj?.hidden) return false
  const box = heroHitbox(inst, heroX, heroFootY)
  if (!box) return false
  const stretch = Math.max(1, inst.stretch ?? 1)
  //
  // Turning round it is only where it is drawn: the straight spine behind
  // its head would lie on the side its body has not come round to yet.
  //
  const chains = isTurning(inst) ? [inst.segments] : [inst.segments, samplePredatorSpineHitPoints(inst)]
  for (let c = 0; c < chains.length; c++) {
    const spine = chains[c]
    if (!spine?.length) continue
    if (spineHitsHero(spine, box, stretch, Math.cos(inst.segments[0].yaw))) return true
  }
  return false
}

/**
 * After a kill the body keeps its velocity for a moment, then searches again.
 * @param {Object} inst
 */
export function notifyKill(inst) {
  if (!inst) return
  inst.state = 'coast'
  inst.stateTime = 0.35 + Math.random() * 0.25
  inst.speedTarget = 0
}

/**
 * Burst at fromX — a crawler within range flees at once; one on land and not
 * on the run yet takes fright too (predator-fright.js).
 * @param {Object} inst - Predator inst
 * @param {number} fromX - Burst world X
 */
export function startFlee(inst, fromX) {
  //
  // Swimming back from the island it is already on its way out of reach,
  // and that swim owns it till it is ashore: a flight begun now only waited
  // and then ran its stale way, back out to the island.
  //
  if (!inst || inst.obj?.hidden || inst.islandRetreatX != null) return
  const centerX = predatorBodyCenterX(inst)
  if (Math.abs(centerX - fromX) > FLEE_TRIGGER_RADIUS) return
  !inst.swimming && inst.state !== 'flee' && Fright.start(inst)
  startFleeMove(inst, centerX >= fromX ? 1 : -1)
}

/**
 * A burst by it throws up what of it stands on the ground (predator-toss.js).
 * @param {Object} inst - Predator inst
 * @param {number} fromX - Burst world X
 * @param {number} toX - World X its cave begins at: in there it is safe
 * @param {boolean} isLoaded - A stick lies on its back
 */
export function throwUp(inst, fromX, toX, isLoaded) {
  if (inst.obj.hidden || inst.swimming) return
  Toss.start(inst, fromX, { x1: inst.water?.x2 ?? -Infinity, x2: toX }, isLoaded)
}

/**
 * The bang of a burst it is safe from: it starts at it where it is, all along its body (predator-toss.js).
 * @param {Object} inst - Predator inst
 * @param {number} hard - How hard: 0 … 1
 */
export function twitch(inst, hard) {
  inst.obj.hidden || Toss.twitch(inst, hard)
}

/**
 * Whether a burst has it on the run now: fleeing or swimming back from the
 * island.
 * @param {Object|null} inst - Predator inst
 * @returns {boolean}
 */
export function isFleeing(inst) {
  return Boolean(inst) && (inst.state === 'flee' || inst.islandRetreatX != null)
}

/**
 * Whether it is running west now, to the left big tree or the lake by it: after a bird (den-centipede.js) or
 * from a burst, not yet in the water.
 * @param {Object|null} inst - Predator inst
 * @returns {boolean}
 */
export function isRunningToLake(inst) {
  if (inst?.isAfterPrey) return true
  return Boolean(inst) && inst.state === 'flee' && !inst.swimming && Boolean(inst.fleePath?.some(point => point.swim))
}

/**
 * How long it needs till any part of it is over a stretch of ground; never
 * while it is not shown.
 * @param {Object|null} inst - Predator inst
 * @param {number} x1 - The stretch's left end
 * @param {number} x2 - Its right end
 * @param {boolean} atWorst - At the most it can run; else at its pace now
 * @returns {number} Seconds
 */
export function secTo(inst, x1, x2, atWorst) {
  return inst?.segments?.length && !inst.obj?.hidden ? secToSpan(inst, x1, x2, atWorst) : Infinity
}

function initLegs(inst) {
  inst.legs = []
  for (let i = 0; i < LEG_PAIRS; i++) {
    const seg = LEG_FIRST_SEG + i
    for (const side of [-1, 1]) {
      const hipX = inst.segments[seg].x
      const footX = hipX + side * 4 + (side === PredatorDraw.NEAR_SIDE ? inst.dir * NEAR_FOOT_LEAD : 0)
      inst.legs.push({
        seg,
        side,
        front: i < 3,
        size: sizeAt(seg),
        reach: (0.85 + Math.random() * 0.3) * sizeAt(seg),
        haste: Math.random() * 1.4,
        jitter: Math.random() * 4,
        lead: 0,
        swing: 0,
        isHanging: false,
        swingFromX: footX,
        swingFromY: inst.groundAt(footX),
        footX,
        footY: inst.groundAt(footX),
        plantX: footX,
        stepWait: Math.random() * 0.2 + (side === PredatorDraw.NEAR_SIDE ? NEAR_STEP_DELAY : 0),
        fidgetAt: 0.4 + Math.random()
      })
    }
  }
}

function predatorBodyCenterX(inst) {
  const segs = inst.segments
  if (!segs?.length) return inst.x
  return (segs[0].x + segs[segs.length - 1].x) * 0.5
}
//
// The whole body switches layer at once — a half-switched body would split
// across the prop.
//
function syncDrawZ(inst) {
  //
  // Over the lake it is always behind the water and everything of the lake,
  // however it is drawn elsewhere.
  //
  const water = inst.water
  inst.overLake = Boolean(water) && (inst.swimming || inst.segments.some(seg => isOverLake(inst, seg.x)))
  if (inst.lakeZ != null && inst.overLake) {
    inst.obj.z !== inst.lakeZ && (inst.obj.z = inst.lakeZ)
    return
  }
  const span = inst.frontSpan
  if (!span) {
    inst.obj.z !== DRAW_Z && (inst.obj.z = DRAW_Z)
    return
  }
  const inFront = inst.segments.some(seg => seg.x >= span.x1 && seg.x <= span.x2)
  const z = inFront ? span.z : DRAW_Z
  inst.obj.z !== z && (inst.obj.z = z)
}
function syncFootstepAudibility(inst) {
  const sfx = inst.sfx
  if (!sfx?.predatorFootGain) return
  //
  // Heard by the hero whether or not it may hunt him, quieter the farther
  // it is; never while it is hidden (the
  // menu's forest faded out).
  //
  const about = (inst.isLed || Boolean(inst.hero?.character?.pos)) && !inst.obj.hidden
  const x = predatorBodyCenterX(inst)
  const near = about ? Sound.heard(sfx, x, inst.y, FOOT_HEAR) : 0
  near > 0 && Sound.turnForestPredatorFoot(sfx, x)
  inst.footHearable = near > 0
  if (Math.abs(near - inst.footNear) < FOOT_NEAR_STEP && (near > 0) === (inst.footNear > 0)) return
  inst.footNear = near
  Sound.setForestPredatorFootGain(sfx, near)
}
//
// The hiss of its attack (see ATTACK_STATES) or at a bird by it, from where its head is, as
// loud as it is heard there.
//
function tickHiss(inst, dt) {
  if (!inst.sfx) return
  const hissing = (ATTACK_STATES.includes(inst.state) || Fright.isHissing(inst) || inst.spite) && !inst.obj.hidden
  inst.hissLeft = hissing ? HISS_LINGER : Math.max(0, inst.hissLeft - dt)
  Sound.setForestPredatorHiss(inst.sfx, inst.hissLeft > 0 ? Sound.heard(inst.sfx, inst.x, inst.y, HISS_HEAR) : 0, inst.x)
}
//
// Its strokes in the water (see STROKE_EVERY), from where its head is.
//
function tickStrokes(inst, dt) {
  const stroking = inst.swimming && Math.abs(inst.vx) >= STROKE_MIN_SPEED
  inst.strokeIn = stroking ? inst.strokeIn - dt : 0
  if (!stroking || inst.strokeIn > 0 || !inst.sfx || inst.obj.hidden) return
  inst.strokeIn = STROKE_EVERY * (1 + (Math.random() * 2 - 1) * STROKE_EVERY_JITTER)
  const near = Sound.heard(inst.sfx, inst.x, inst.y, STROKE_HEAR)
  near > 0 && Sound.playWaterStroke(inst.sfx, STROKE_VOLUME * near, inst.x)
}
//
// The mouth: open while it attacks (MOUTH_BY_STATE), hisses at a burst or a bird or writhes, shut otherwise. The jaws it
// eats with are its meal's.
//
function tickMouth(inst, dt) {
  const target = mouthTarget(inst)
  const rate = target < inst.mouth ? MOUTH_SHUT_EASE : MOUTH_OPEN_EASE
  inst.mouth += (target - inst.mouth) * Math.min(1, dt * rate)
  inst.headPitch += (headPitchTarget(inst) - inst.headPitch) * Math.min(1, dt * HEAD_PITCH_EASE)
}
function mouthTarget(inst) {
  return Fright.isHissing(inst) || isSpitting(inst) ? 1 : MOUTH_BY_STATE[inst.state] ?? Math.max(inst.writhe, inst.bite)
}
function isSpitting({ spite, isAtMeal, mouthful, state }) {
  return Boolean(spite) && !isAtMeal && mouthful <= 0 && state !== 'coast'
}
//
// Its head's own moves, while it goes for nobody and has nothing in its jaws' way.
//
function tickNod(inst, dt) {
  const { nod, nodHow } = inst
  nodHow.isCalm = inst.state === 'search' && !inst.spite && !inst.isAtMeal && inst.writhe <= 0 && !Fright.isAfraid(inst)
  nodHow.isLying = inst.isLying
  nodHow.isSwimming = inst.swimming
  nodHow.isGazing = nodHow.isCalm && !inst.swimming && inst.gazeAt !== null
  Nod.onUpdate(nod, dt, nodHow)
}
//
// How steep the ground goes down before its head (rad), none in the water.
//
function slopeUnder({ segments, swimming, landAt }) {
  if (swimming) return 0
  const { x, yaw } = segments[0]
  return Math.atan((landAt(x + SLOPE_PX) - landAt(x - SLOPE_PX)) / (SLOPE_PX * 2)) * Math.cos(yaw)
}
//
// The angle (rad, down positive) of the line from the head to what it goes
// for, to the bird before it that it hisses at or to whom it looks up at, the ground's slope and its nod when there is none.
//
function headPitchTarget(inst) {
  const head = inst.segments[0]
  const { spite } = inst
  const isBefore = isSpitting(inst) && (spite.x - head.x) * inst.dir > 0
  const target = (HEAD_AIM_STATES.includes(inst.state) ? inst.aimAt : null) ?? (isBefore ? spite : null)
  if (!target && inst.nodHow.isGazing) return Math.max(-GAZE_PITCH_MAX, pitchTo(head, inst.gazeAt, inst.dir))
  if (!target) return clamp(inst.slopePitch + inst.nod.pitch, -HEAD_PITCH_MAX, HEAD_PITCH_MAX)
  const aim = pitchTo(head, target, inst.dir)
  const gap = inst.mouth * PredatorDraw.JAW_OPEN
  return clamp(aim - gap / 2, -HEAD_PITCH_MAX, HEAD_PITCH_MAX)
}
function pitchTo(head, { x, y }, dir) {
  return Math.atan2(y - head.y, (x - head.x) * dir)
}
//
// Counts down to the tail's next snap and runs it.
//
function tickTail(inst, dt) {
  if (inst.tailSnapLeft > 0) {
    inst.tailSnapLeft = Math.max(0, inst.tailSnapLeft - dt)
    inst.tailShut = Math.sin(Math.PI * 2 * inst.tailSnapLeft / TAIL_SNAP_SEC) ** 2
    return
  }
  inst.tailSnapIn -= dt
  if (inst.tailSnapIn > 0) return
  const attacking = inst.state === 'hunt' || inst.state === 'lunge'
  inst.tailSnapIn = attacking ? TAIL_ATTACK_MIN + Math.random() * TAIL_ATTACK_RANGE : TAIL_SNAP_MIN + Math.random() * TAIL_SNAP_RANGE
  inst.tailSnapLeft = TAIL_SNAP_SEC
}
//
// Counts down to the tongue's next flicks and runs them.
//
function tickTongue(inst, dt) {
  inst.tongueLeft = Math.max(0, inst.tongueLeft - dt)
  inst.tongue = Math.sin(Math.PI * inst.tongueLeft / TONGUE_SEC) ** 2
  if (inst.tongueLeft > 0) return
  inst.tongueIn -= dt
  if (inst.tongueIn > 0) return
  inst.tongueIn = TONGUE_MIN + Math.random() * TONGUE_RANGE
  inst.tongueLeft = TONGUE_SEC * TONGUE_FLICKS
}
//
// Counts down to the fangs' next working and runs it.
//
function tickGnash(inst, dt) {
  inst.gnashLeft = Math.max(0, inst.gnashLeft - dt)
  inst.gnash = Math.sin(Math.PI * GNASH_TIMES * inst.gnashLeft / GNASH_SEC) ** 2
  if (inst.gnashLeft > 0) return
  inst.gnashIn -= dt
  if (inst.gnashIn > 0) return
  inst.gnashIn = GNASH_MIN + Math.random() * GNASH_RANGE
  inst.gnashLeft = GNASH_SEC
}
function heroHitbox(inst, heroX, heroFootY) {
  const live = liveHeroAabb(inst.hero?.character)
  if (live) return live
  if (heroX == null || heroFootY == null) return null
  return {
    left: heroX - HERO_HIT_HALF_W,
    right: heroX + HERO_HIT_HALF_W,
    top: heroFootY - HERO_HIT_H,
    bottom: heroFootY
  }
}

function liveHeroAabb(character) {
  if (!character?.worldArea) return null
  let shape = null
  try {
    shape = character.worldArea()
  } catch {
    return null
  }
  const box = shape?.bbox?.() ?? shape
  if (!box?.width || !box?.height) return null
  const left = box.pos?.x ?? box.x ?? 0
  const top = box.pos?.y ?? box.y ?? 0
  return {
    left,
    top,
    right: left + box.width,
    bottom: top + box.height
  }
}

function spineHitsHero(spine, box, stretch, dir) {
  const tailReach = (PredatorDraw.TAIL_REACH + 10) * stretch
  for (let i = 0; i < spine.length; i++) {
    const seg = spine[i]
    const next = spine[i + 1]
    const radius = Math.max(8, seg.radius * 0.95) * (1 + (stretch - 1) * 0.35)
    if (circleHitsRect(seg.x, seg.y, radius, box)) return true
    if (!next) continue
    const linkR = Math.max(radius, next.radius * 0.95)
    if (capsuleHitsRect(seg.x, seg.y, next.x, next.y, linkR, box)) return true
  }
  const head = spine[0]
  const tail = spine[spine.length - 1]
  const prev = spine[spine.length - 2]
  if (head) {
    const snoutX = head.x + dir * (head.radius + PredatorDraw.SNOUT_REACH)
    const snoutY = head.y + PredatorDraw.SNOUT_DROP
    if (capsuleHitsRect(head.x, head.y, snoutX, snoutY, Math.max(SNOUT_HALF, 6), box)) return true
  }
  if (tail && prev) {
    const dx = tail.x - prev.x
    const dy = tail.y - prev.y
    const len = Math.hypot(dx, dy) || 1
    const tipX = tail.x + dx / len * tailReach
    const tipY = tail.y + dy / len * tailReach
    if (capsuleHitsRect(tail.x, tail.y, tipX, tipY, 9 * stretch, box)) return true
  }
  return false
}

function pointSegDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len2 = dx * dx + dy * dy || 1
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2))
  const qx = x1 + dx * t
  const qy = y1 + dy * t
  return Math.hypot(px - qx, py - qy)
}

function capsuleHitsRect(x1, y1, x2, y2, radius, box) {
  return segmentHitsRect(
    x1, y1, x2, y2,
    box.left - radius, box.top - radius, box.right + radius, box.bottom + radius
  )
}

function segmentHitsRect(x1, y1, x2, y2, left, top, right, bottom) {
  if (x1 >= left && x1 <= right && y1 >= top && y1 <= bottom) return true
  if (x2 >= left && x2 <= right && y2 >= top && y2 <= bottom) return true
  return segmentsCross(x1, y1, x2, y2, left, top, right, top) ||
    segmentsCross(x1, y1, x2, y2, right, top, right, bottom) ||
    segmentsCross(x1, y1, x2, y2, right, bottom, left, bottom) ||
    segmentsCross(x1, y1, x2, y2, left, bottom, left, top)
}

function segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const abx = bx - ax
  const aby = by - ay
  const cdx = dx - cx
  const cdy = dy - cy
  const denom = abx * cdy - aby * cdx
  if (Math.abs(denom) < 1e-6) return false
  const t = ((cx - ax) * cdy - (cy - ay) * cdx) / denom
  const u = ((cx - ax) * aby - (cy - ay) * abx) / denom
  return t >= 0 && t <= 1 && u >= 0 && u <= 1
}

function circleHitsRect(cx, cy, radius, box) {
  const nx = clamp(cx, box.left, box.right)
  const ny = clamp(cy, box.top, box.bottom)
  const dx = cx - nx
  const dy = cy - ny
  return dx * dx + dy * dy <= radius * radius
}

//
// Ground under x — as uneven as it is (bodyGround) —, or, over the lake, the
// line it swims along: whatever its head does, what of it is still over the lake
// is in the water, and comes out only at the shore, part after part.
//
function predatorSurfaceAt(inst, x) {
  const water = inst.water
  const land = bodyGround(inst, x)
  if (!water) return land
  //
  // A short eased ramp inside the shore keeps the spine (and the
  // stick on it) from kinking at the water edge.
  //
  const inset = Math.min(x - water.x1, water.x2 - x)
  if (inset <= 0) return land
  const t = Math.min(1, inset / SWIM_SHORE_RAMP_PX)
  const ease = t * t * (3 - 2 * t)
  return land + (water.surfaceY + SWIM_SURFACE_SINK - land) * ease
}
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}
