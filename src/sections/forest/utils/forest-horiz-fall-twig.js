import { CFG } from '../../../cfg.js'
import { predatorBackCatchPoint } from '../components/predator.js'
import * as EyeFlower from '../components/eye-flower.js'
import { beginIslandShoreRetreat, FLEE_RUN_SPEED, isAtShed, isWaitingAtIsland, RIDE_WALK_SPEED, startBearing } from '../components/predator-move.js'
import { getRGB } from '../../../utils/helper.js'
import { DEPTH_TILT, rideTurnShare, samplePredatorSpineHitPoints } from '../components/predator-body.js'

//
// The broken branch hung under the shore tree's horizontal branch (its
// picture comes with the tree, forest-shore-tree.js) — it drops on the
// second hero landing on that branch, then regrows after a pause with
// fade-in. TWIG_MAIN_LEN is the length of its stick (along its middle line
// from under the cut stump), TWIG_MAIN_W its thickness; it hangs at
// TWIG_HANG_ANGLE (as drawn), the start of its middle line this far under
// the branch top, so the stump reaches up into the branch.
//
const TWIG_ATTACH_BELOW_BRANCH = 15
const TWIG_HANG_AT = 0.62
const TWIG_MAIN_LEN = 64
const TWIG_MAIN_W = 10
const RAD_TO_DEG = 180 / Math.PI
const TWIG_HANG_ANGLE = 0.41
const TWIG_FALL_GRAVITY = 1900
const TWIG_LIES_OVER = 4
const TWIG_GROUND_LINGER_SEC = 5
const TWIG_FADE_SEC = 0.85
const TWIG_RESPAWN_PAUSE_SEC = 2.5
const TWIG_REGROW_FADE_SEC = 0.75
const TWIG_ROT_SPEED = 2.4
//
// Every hero landing on the branch shakes the hanging stick round its cut
// end: a kick (rad/s) into a stiff, quickly damped spring, so it trembles
// for a moment and settles back to its hang.
//
const TWIG_SHAKE_KICK = 3
//
// Winking at the hero (halo.js) it stirs less than small things do: this share.
//
const STIR_SHARE = 0.3
const TWIG_SHAKE_STIFFNESS = 400
const TWIG_SHAKE_DAMPING = 6
const TWIG_SHAKE_REST = 0.002
//
// A stick on the back lies on the part of the body from TWIG_BEHIND_HEAD px
// behind the head on, as long as itself, measured along the body laid
// straight (its sections' lengths: seg.link): however far the centipede
// stretches, it keeps its length and its place.
//
const TWIG_BEHIND_HEAD = 18
//
// A stick the back has caught stays where it fell and the way it lay (a
// falling stick runs to +X from its cut end: TWIG_FALL_FACE), and each of
// its ends slides to its place on the back — TWIG_SEAT_SLIDE_RATE of the
// way left a second, never slower than TWIG_SEAT_SLIDE_MIN px/s. Set
// straight on its seat, its middle leapt up to 85 px in the frame it was
// caught.
//
const TWIG_FALL_FACE = 1
const TWIG_SEAT_SLIDE_RATE = 6
const TWIG_SEAT_SLIDE_MIN = 60
//
// The centipede shakes a stick off that nobody rides: it bears it to its burrow (predator-move.js isAtShed), with a few short jerks on the way
// (SHED.tries: when, all before SHED.after; SHED.trySec long, SHED.tryHard strong), there it writhes for SHED.sec s, ever harder, till the
// stick slides toward its tail (SHED.slide px) and flies off. A rider sets the clock back to nothing, and after him, or once it has thrown itself at the hero, it goes
// straight to its burrow; on the run or in the water it stands still.
// Its writhing rises and dies away at SHED.ease a second.
//
const SHED = { after: 18, tries: [8, 13], trySec: 0.9, tryHard: 0.45, sec: 2.6, from: 0.35, slide: 26, ease: 9, still: 0.01 }
//
// Off the back it goes up and backwards (px/s), turning over (rad/s), about its middle; on the ground it
// bounces once, KEPT of its fall, and lies down flat at `flat` a second.
//
const THROW = { up: 330, back: 95, turn: 2.6, kept: 0.24, bounceFrom: 130, drag: 5, flat: 9, still: 0.03 }
//
// The stick's centre line sits this far above the back under it — midway
// between the highest and the lowest shell there: by the highest alone it
// hung over the back whenever the centipede raised its head.
//
const TWIG_BACK_REST = TWIG_MAIN_W * 0.5 + 0.5
//
// The stick's top, read off its picture: px along it from its cut end (`at`)
// and over its middle line (`up`) — from the sawn face of the stump, bent up at
// its thick end, down the bend, along the stick, to where its two ends fork in
// the leaves. The hero stands and walks on all of it.
//
const TWIG_TOP = [
  { at: -11, up: 9.5 },
  { at: -5, up: 12.5 },
  { at: 1, up: 15 },
  { at: 3, up: 14 },
  { at: 5.5, up: 10 },
  { at: 8, up: 7.5 },
  { at: 13, up: 5.8 },
  { at: 22, up: 5 },
  { at: 40, up: 5.2 },
  { at: 50, up: 6 },
  { at: 58, up: 7.8 },
  { at: 69, up: 8.6 }
]
const TWIG_TOP_FROM = TWIG_TOP[0].at
const TWIG_TOP_TO = TWIG_TOP[TWIG_TOP.length - 1].at
//
// Lying on the back, each of its ends goes with the very point of the body
// under it. How far they lie apart is how far the stick shows its side (its
// face: 1 full side on, 0 end on); the points are laid out by
// TWIG_REACH_GAIN over what the body gives, so one only a little bent still
// carries the stick straight. The stick lies as high as that same stretch of
// the body: on the drawn body while it is turned off its
// side (all the way from TWIG_DRAWN_FACE down), on the even one, without the
// beat of the steps, while it lies straight.
//
// The centipede turns round about the stick's middle, the stick and the body
// under it as one (predator-body.js), in TWIG_RIDE_TURN_DURATION s (running
// from a burst in TWIG_SCARED_TURN_DURATION, off at full speed out of it; at the
// island, letting him off, TWIG_ISLAND_DISBARK_TURN_DURATION). The stick's
// thick end by the head comes round towards the viewer, its leaves away from
// them; turned off its side (|face| under TWIG_SIDE_ON) it is drawn as the
// round thing it is: the leaves (LEAVES, a share of its picture) a tuft
// narrowing to no less than `least` of it (the wood's end painted on them,
// up to `whole`, fades out as they turn), over them the wood (WOOD): a row of
// round slices from the leaves down to the stump and up its bend to the sawn
// face. Each lies across the wood between two spots of its picture (px: its
// upper edge, its lower one), as wide towards the viewer as it is high, and
// wears the bark painted between them (WOOD_IN of the way to their edges),
// darker to its sides (WOOD_SHADE) as they come to be seen, the nearer slices
// over the farther ones; the last is the sawn face with its rim and rings
// (CUT_RIM, CUT_RINGS of it). The near end is let down and the far one lifted
// as the body under it is (DEPTH_TILT of its way to the viewer); across the
// slices the eye looks a little from above (WOOD_TILT). The rider's place on the
// stick turns over with it (his offset from its middle mirrored through
// none), so he keeps his place on the centipede instead of ending up at the
// stick's other end.
//
const TWIG_REACH_GAIN = 1.12
const TWIG_DRAWN_FACE = 0.7
const TWIG_SIDE_ON = 0.97
const LEAVES = { from: 0.62, whole: 0.78, to: 1, least: 0.88, turnsUnder: 0.25, fades: 1.6 }
const WOOD = [
  { top: [75, 47], low: [75, 59] },
  { top: [62, 46.8], low: [62, 57.8] },
  { top: [45, 47], low: [45, 57.6] },
  { top: [30, 47], low: [30, 57.8] },
  { top: [25, 46.4], low: [23, 58.4] },
  { top: [23.4, 45], low: [16.5, 59.2] },
  { top: [22.4, 43], low: [11, 57.6] },
  { top: [21.6, 40.4], low: [7.4, 50.4] },
  { top: [20.6, 37.6], low: [5.2, 43] }
]
const WOOD_STEP = 1.2
const WOOD_IN = 0.94
const WOOD_RIM = 18
const WOOD_SHADE = 0.45
const WOOD_TILT = 0.3
const CUT_RIM = 0.9
const CUT_RINGS = [0.62, 0.3]
const CUT_RING_WIDTH = 0.8
const BYTE_MAX = 255
const WOOD_ROUND = Array.from({ length: WOOD_RIM }, (_, i) => [Math.cos(Math.PI * 2 * i / WOOD_RIM), Math.sin(Math.PI * 2 * i / WOOD_RIM)])
const WOOD_FAN = Array.from({ length: WOOD_RIM }, (_, i) => [0, i + 1, (i + 1) % WOOD_RIM + 1]).flat()
const LEAVES_INDICES = [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]
const LEAVES_CORNERS = [0, 1, 2, 3, 4, 5]
//
// Under this face a rider coming onto the turning stick keeps his offset as
// it is: there is next to nothing of the stick to mirror it by.
//
const FACE_LEAST = 0.3
const TWIG_RIDE_TURN_DURATION = 1.7
const TWIG_SCARED_TURN_DURATION = 0.75
//
// Not frightened it does not stop to turn: it walks round in a bend, its pace
// eased to its walk with a rider (TURN_PACE_EASE per second), slower across as
// it comes round to the viewer and faster again the other way. Stopped dead and
// turned on the spot in half the time, it moved like a wooden one. Out of a
// chase it comes into the bend at TURN_PACE_MOST px/s at the most.
//
const TURN_PACE_EASE = 3
const TURN_PACE_MOST = 150
//
// The rider turns to the new way once the stick has gone this much of its
// turn: with it, not before it.
//
const RIDER_TURNS_AT = 0.25
//
// Running from a burst it does not wait for the turn: it runs as it turns, at
// its full speed SCARED_RUN_IN s after the burst.
//
const SCARED_RUN_IN = 0.1
//
// From the island the shore lies to the right.
//
const SHORE_DIR = 1
const TWIG_ISLAND_DISBARK_TURN_DURATION = 1.7
const HALF = 0.5
const TWIG_RIDE_EDGE_SLACK = 12
const TWIG_RIDE_EDGE_INSET = 2
const TWIG_RIDE_EDGE_NEAR = 0.5
const TWIG_RIDE_SHIELD_BELOW = 6
const TWIG_RIDE_JUMP_VEL_Y = -220
const TWIG_FALL_SUBSTEPS = 5
const TWIG_RIDE_PLAT_H = 8
const TWIG_RIDE_PLAT_HALF_W = (TWIG_TOP_TO - TWIG_TOP_FROM) * 0.5
const TWIG_RIDE_PLAT_MID = (TWIG_TOP_TO + TWIG_TOP_FROM) * 0.5
//
// The stick's collider holds only a hero coming down onto it: feet that
// were more than this far under its top one physics step ago (a hero
// standing on the ground as the centipede runs at him) pass through it,
// so the running stick never shoves him along — the centipede's own body
// reaches him and kills him (or passes through him while he is shielded).
// Its rider passes through it too: he is pinned to the stick, and the
// collider under him carried him along once more, a trembling step ahead.
// It is as high as the stick's top is right under the hero, and no surface for
// his feet: each finds the stick's own top (surfaceBelow).
//
const TWIG_RIDE_ONE_WAY_TOL = 6
//
// The stick on the centipede's back: over the centipede, under the hero, the
// mushrooms and the big trees (the level draws hanging, falling and lying
// twigs on a front layer of its own).
//
const TWIG_Z = CFG.visual.zIndex.player - 0.5
//
// The rider's feet stand on the round of the stick, this far (px) under its
// upper edge: right on the edge, the soft line round his soles left him
// hanging a little over the wood, seen side on most of all.
//
const RIDER_FEET_IN = 2.5
const PLATFORM_HIDE_X = -500
const PLATFORM_HIDE_Y = -5000

/**
 * Creates hanging twigs under the shore horizontal branch (world layout).
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.branchX1 - Branch platform left
 * @param {number} cfg.branchX2 - Branch platform right
 * @param {number} cfg.branchY - Branch walk surface Y
 * @param {{sprite: string, anchorX: number, anchorY: number}|null} cfg.look - The broken branch's sprite,
 *   its stick along +X from the cut end (anchor: the cut end, Kaplay anchor units)
 * @returns {Object} Twig inst
 */
export function create(cfg) {
  const { k, branchX1, branchX2, branchY, look } = cfg
  const inst = {
    k,
    branchX1,
    branchX2,
    branchY,
    twigs: [],
    look,
    dropped: false,
    regrowing: false,
    respawnWait: 0,
    regrowT: 0,
    onCycleReset: null,
    perches: [],
    shake: { angle: 0, velocity: 0 },
    stir: null,
    steppedOff: false,
    airMidX: null,
    carriedFor: 0,
    ridePlat: makeRidePlatform(k)
  }
  inst.ridePlat.onBeforePhysicsResolve(c => (inst.riderLocked || isRidePlatformPassed(k, c.target, inst.ridePlat)) && c.preventResolution())
  resetTwigsToHang(inst)
  return inst
}

/**
 * Starts the fall animation for every twig (when idle under the branch).
 * @param {Object} inst - Twig inst
 */
export function dropHorizFallTwigs(inst) {
  if (!inst || inst.dropped || inst.regrowing) return
  if (!inst.twigs.every(t => t.phase === 'idle')) return
  inst.dropped = true
  inst.respawnWait = 0
  inst.twigs.forEach(twig => {
    twig.phase = 'falling'
    twig.vy = 0
    twig.vx = (twig.seed - 0.5) * 28
    twig.rotVel = (twig.seed - 0.5) * TWIG_ROT_SPEED
  })
}

/**
 * Shakes the hanging stick (a hero landing on the branch); each landing adds
 * a fresh kick, alternating its side.
 * @param {Object} inst - Twig inst
 */
export function shakeHorizFallTwigs(inst) {
  if (!inst || inst.dropped || inst.regrowing) return
  const side = inst.shake.velocity > 0 ? -1 : 1
  inst.shake.velocity += TWIG_SHAKE_KICK * side
}

/**
 * Physics, fade-out on the ground, pause, then fade-in regrow under the branch.
 * @param {Object} inst - Twig inst
 * @param {number} dt - Frame delta
 * @param {function(number): number} groundAt - The ground's Y at a world X
 * @param {Object} [predator] - Centipede inst (twig may mount its back)
 */
/**
 * Advances a delayed stick turn and exposes pause flags for predator movement.
 * Call before Predator.update() each frame.
 * @param {Object} inst - Twig inst
 * @param {number} dt - Frame delta
 */
export function tickTwigPredatorRide(inst, dt) {
  if (!inst) return
  tickRideTurn(inst, dt)
}

/**
 * After a jump from the lake stick onto the eye-flower island, ease the
 * centipede into its turn once the hero has landed there.
 * @param {Object} twigInst - Twig inst
 * @param {Object} levelInst - Forest level inst (eye-flower island layout)
 * @param {Object} char - Hero character
 * @param {function(Object, number, number): boolean} isOnIsland - Feet on the island
 */
export function tryPredatorTurnTowardIslandAfterLanding(twigInst, levelInst, char, isOnIsland) {
  if (!twigInst?.turnTowardIslandPending || !char?.pos || !levelInst) return
  if (!mountedTwig(twigInst)) {
    twigInst.turnTowardIslandPending = false
    return
  }
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  if (!isOnIsland(levelInst, char.pos.x, footY)) return
  if (!(char.isGrounded?.() ?? false)) return
  const islandX = levelInst.eyeFlower?.x
  if (islandX == null) {
    twigInst.turnTowardIslandPending = false
    return
  }
  twigInst.turnTowardIslandPending = false
  armPredatorIslandRetreat(twigInst, levelInst, islandX)
}

/**
 * The island flower took the hero: his jump off the stick is over (his body
 * leaves physics, so the airborne flag would pause the centipede forever),
 * he is no rider any more (taken off the stick's edge over the island he
 * still was one: the centipede went on carrying nobody, and he kept
 * counting the stick as ground), and a crawler waiting at the island turns
 * and swims back to the shore.
 * @param {Object} twigInst - Twig inst
 * @param {Object} levelInst - Forest level inst
 */
export function releasePredatorAtIsland(twigInst, levelInst) {
  if (!twigInst) return
  //
  // No body to unhook from the stick's collider: the grab took it out of
  // physics already.
  //
  releaseRider(twigInst, null)
  twigInst.riderAirborne = false
  twigInst.turnTowardIslandPending = false
  const islandX = levelInst?.eyeFlower?.x
  mountedTwig(twigInst) && twigInst.predator?.swimming && islandX != null &&
    armPredatorIslandRetreat(twigInst, levelInst, islandX)
}

/**
 * When the hero stands on the island but the salute turn never started
 * (e.g. flee blocked scheduling), force the shore swim.
 * @param {Object} twigInst - Twig inst
 * @param {Object} levelInst - Forest level inst
 * @param {Object} char - Hero character
 * @param {function(Object, number, number): boolean} isOnIsland
 */
export function tickPredatorIslandRetreatFallback(twigInst, levelInst, char, isOnIsland) {
  if (!twigInst || !levelInst || !char?.pos) return
  const pred = twigInst.predator
  if (!pred || pred.islandRetreatX != null) return
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  if (!isOnIsland(levelInst, char.pos.x, footY)) return
  if (!(char.isGrounded?.() ?? false)) return
  if (!mountedTwig(twigInst)) return
  const minX = EyeFlower.predatorMinX(levelInst.eyeFlower)
  if (minX == null || pred.x < minX - 48) return
  if (twigInst.islandRetreatAfterTurn && !twigInst.rideTurnPending) {
    twigInst.islandRetreatAfterTurn = false
    beginIslandShoreRetreat(pred)
    clearRideTurnPose(twigInst, pred)
    return
  }
  if (
    !twigInst.islandRetreatAfterTurn &&
    !twigInst.rideTurnPending &&
    pred.islandRetreatX == null
  ) {
    const islandX = levelInst.eyeFlower?.x
    islandX != null && armPredatorIslandRetreat(twigInst, levelInst, islandX)
  }
}

/**
 * True while the centipede should hold position (hero jump off the stick).
 * @param {Object} predatorInst - Predator inst
 * @returns {boolean}
 */
export function isTwigPausingPredatorMove(predatorInst) {
  const tw = predatorInst?.levelInst?.shoreFallTwigs
  if (!tw || !mountedTwig(tw)) return false
  if (tw.rideTurnDisembark && tw.rideTurnPending) return true
  return Boolean(tw.riderAirborne)
}

export function onUpdate(inst, dt, groundAt, predator, heroChar) {
  if (!inst?.twigs?.length) return
  inst.predator = predator ?? inst.predator ?? null
  inst._heroChar = heroChar ?? inst._heroChar ?? null
  tickShedding(inst, dt)
  inst.twigs.forEach(twig => stepTwig(twig, dt, groundAt(twig.x), predator, inst))
  stepShake(inst.shake, dt)
  carryJumpingRider(inst)
  syncRidePlatform(inst)
  if (inst.regrowing) {
    inst.regrowT += dt / TWIG_REGROW_FADE_SEC
    const a = Math.min(1, inst.regrowT)
    inst.twigs.forEach(twig => {
      twig.phase = 'idle'
      twig.alpha = a
    })
    if (inst.regrowT >= 1) {
      inst.regrowing = false
      inst.regrowT = 0
      inst.respawnWait = 0
      inst.dropped = false
      inst.onCycleReset?.()
    }
    return
  }
  if (!inst.dropped || !allTwigsGone(inst)) return
  inst.respawnWait += dt
  if (inst.respawnWait < TWIG_RESPAWN_PAUSE_SEC) return
  beginTwigRegrow(inst)
}

/**
 * Draws the broken branch from its picture (the stick on the centipede
 * swings round as it turns, its thick end to the viewer).
 * @param {Object} inst - Twig inst
 * @param {{x1: number, x2: number}|null} view - Camera cull span
 * @param {boolean} [mounted=false] - Draw only the stick on the centipede's back (else only the others)
 */
export function onDraw(inst, view, mounted = false) {
  const look = inst?.look
  if (!look || !inst.twigs.length || (mounted && !carriedTwig(inst))) return
  const k = inst.k
  inst.twigs.forEach(twig => {
    if (twig.phase === 'gone' || (twig.phase === 'predatorMount') !== mounted) return
    if (view && (twig.x < view.x1 - 80 || twig.x > view.x2 + 80)) return
    const op = twig.alpha
    if (op <= 0.001) return
    const mountedStick = twig.phase === 'predatorMount'
    if (mountedStick && Math.abs(twig.face) < TWIG_SIDE_ON) {
      drawTurningStick(k, look, twig, op)
      return
    }
    const sx = mountedStick ? twig.face : twig.side
    const shake = twig.phase === 'idle' ? hangingTurn(inst) : 0
    k.drawSprite({
      sprite: look.sprite,
      pos: k.vec2(twig.x, twig.y),
      anchor: k.vec2(look.anchorX, look.anchorY),
      angle: (twig.rot + shake) * RAD_TO_DEG,
      scale: k.vec2(sx, 1),
      opacity: op
    })
  })
}

/**
 * The hanging branch stirs as it winks (halo.js).
 * @param {Object} inst - Twig inst
 * @param {{turn: number, wide: number, tall: number}} move - How, from now on: its turn, radians
 */
export function stir(inst, move) {
  inst.stir = move
}

/**
 * Draws the hanging branch once more as it winks (halo.js).
 * @param {Object} inst - Twig inst
 * @param {Object} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function onDrawLight(inst, paint) {
  const twig = hangingAt(inst)
  const { k, look } = inst
  if (!twig || !look) return
  k.drawSprite({
    sprite: look.sprite,
    pos: k.vec2(twig.x, twig.y),
    anchor: k.vec2(look.anchorX, look.anchorY),
    angle: (twig.rot + hangingTurn(inst)) * RAD_TO_DEG,
    ...paint
  })
}

/**
 * True when the hero stands on a twig riding the centipede.
 * @param {Object} inst - Twig inst
 * @param {Object} char - Hero character
 * @returns {boolean}
 */
export function isHeroRidingPredator(inst, char) {
  return Boolean(inst?.riderLocked && mountedTwig(inst) && char?.pos)
}

/**
 * Where on the stick a foot of the hero riding it stands under a point
 * (RIDER_FEET_IN under its top).
 * @param {Object} inst - Twig inst
 * @param {number} x - World X
 * @param {number} fromY - From here down (world Y)
 * @param {number} depth - How far down (px)
 * @returns {number|null} World Y, null where the stick is not
 */
export function surfaceBelow(inst, x, fromY, depth) {
  const twig = inst?.riderLocked ? carriedTwig(inst) : null
  if (!twig) return null
  const at = alongStick(twig, x)
  if (at < TWIG_TOP_FROM || at > TWIG_TOP_TO) return null
  const y = twigSurfaceY(twig, x) + RIDER_FEET_IN
  return y >= fromY && y <= fromY + depth ? y : null
}

/**
 * The stick while it still hangs from its branch.
 * @param {Object} inst - Twig inst
 * @returns {{x: number, y: number}|null} Where it hangs (null: down or growing anew)
 */
export function hangingAt(inst) {
  const twig = inst?.twigs[0]
  return twig && !inst.dropped && !inst.regrowing && twig.phase === 'idle' ? twig : null
}

/**
 * World X under the middle of the stick as it falls.
 * @param {Object|null} inst - Twig inst
 * @returns {number|null}
 */
export function fallX(inst) {
  return inst ? hangX(inst) + Math.cos(TWIG_HANG_ANGLE) * TWIG_MAIN_LEN / 2 : null
}

/**
 * True while the hero stands on the collider of the stick on the centipede's
 * back: the frame he lands on it he is on it and not yet its rider.
 * @param {Object} inst - Twig inst
 * @param {Object} char - Hero character
 * @returns {boolean}
 */
export function isHeroOnStick(inst, char) {
  return Boolean(inst?.ridePlat) && char?.curPlatform?.() === inst.ridePlat
}

/**
 * True while the fallen stick lies on the centipede's back (saved level state).
 * @param {Object} inst - Twig inst
 * @returns {boolean}
 */
export function isTwigOnPredator(inst) {
  return Boolean(mountedTwig(inst))
}

/**
 * Puts the stick straight onto the centipede's back (restoring a saved run).
 * @param {Object} inst - Twig inst
 * @param {Object} predator - Centipede inst
 */
export function restoreTwigOnPredator(inst, predator) {
  const twig = inst?.twigs?.[0]
  if (!twig || !predator) return
  inst.dropped = true
  inst.regrowing = false
  inst.predator = predator
  twig.phase = 'predatorMount'
  twig.vx = 0
  twig.vy = 0
  twig.rotVel = 0
  twig.alpha = 1
  twig.rot = 0
  twig.face = -(predator.dir || 1)
  twig.nearLeft = 0
  twig.farLeft = 0
  predator.segments?.length && placeTwigOnBack(twig, predator, 0)
}

/**
 * The centipede carrying the hero on its stick has walked into the end of
 * its ground: it turns round the way it turns when he lands on the stick
 * (a quick wave down its body, the stick and he staying on its back).
 * @param {Object} inst - Twig inst
 */
export function turnRideAround(inst) {
  if (!inst?.riderLocked || inst.rideTurnPending || !mountedTwig(inst)) return
  schedulePredatorMountedTurn(inst, false)
}

/**
 * Which way the centipede carries the hero on its stick (turning round: the way
 * it will go then, once it is some of the way there).
 * @param {Object} inst - Twig inst
 * @param {Object} char - Hero character
 * @returns {number} -1 left, 1 right; 0: he does not ride it
 */
export function rideWay(inst, char) {
  if (!isHeroRidingPredator(inst, char)) return 0
  const isRound = inst.rideTurnPending && rideTurnShare(rideTurnProgress(inst)) >= RIDER_TURNS_AT
  return isRound ? inst.rideTurnTargetDir : inst.predator.dir
}

/**
 * True while the centipede turns round with the stick on its back.
 * @param {Object} inst - Twig inst
 * @returns {boolean}
 */
export function isRideTurning(inst) {
  return Boolean(inst?.rideTurnPending)
}

/**
 * The centipede has waited at the island with the hero still on its
 * stick: it turns round with him (the same wave) and then swims back to
 * the shore.
 * @param {Object} inst - Twig inst
 */
export function turnBackFromIsland(inst) {
  if (!inst?.riderLocked || inst.rideTurnPending || !mountedTwig(inst)) return
  inst.islandRetreatAfterTurn = true
  inst.turnTowardIslandPending = false
  schedulePredatorMountedTurn(inst, false)
}

/**
 * True while the stick protects the hero from the centipede: standing on it,
 * airborne after jumping off it and still above the stick, or walking off it
 * into the lake (the water has him, not the centipede he slides down by).
 * @param {Object} inst - Twig inst
 * @param {Object} char - Hero character
 * @returns {boolean}
 */
export function isHeroShieldedByTwig(inst, char) {
  if (isHeroRidingPredator(inst, char)) return true
  return Boolean((inst?.riderAirborne || inst?.steppedOff) && mountedTwig(inst) && char?.pos)
}

/**
 * Pins the hero to the stick on the centipede's back: he keeps his own offset
 * along the stick (walking changes it) and otherwise moves with it 1:1.
 * @param {Object} inst - Twig inst
 * @param {Object} char - Hero character
 * @param {Object} [hero] - Hero inst (input shift, stick counts as ground)
 */
export function snapHeroPredatorTwigRide(inst, char, hero) {
  if (!inst) return
  const mounted = carriedTwig(inst)
  if (!mounted || !char?.pos) {
    releaseRider(inst, char)
    inst.riderAirborne = false
    return
  }
  const velY = char.vel?.y ?? 0
  const midX = twigMidX(mounted)
  if (!inst.riderLocked) {
    tryLockRider(inst, char, mounted, midX, velY, hero)
    if (!inst.riderLocked) {
      syncRiderAirborne(inst, char, mounted)
      return
    }
  } else if (velY < TWIG_RIDE_JUMP_VEL_Y) {
    //
    // Leave the stick where the jump started. A stuck platform link would
    // carry him with the next collider teleport (ride pad, mushroom cap).
    //
    releaseRider(inst, char)
    inst.riderAirborne = true
    inst.turnTowardIslandPending = true
    return
  } else if (heroLeftRideStick(inst, char, mounted, hero)) {
    //
    // Dropped to the ground or walked off the end. A turn moves the stick
    // under him — that is not leaving it.
    //
    inst.steppedOff = Boolean(inst.predator?.swimming)
    releaseRider(inst, char)
    inst.riderAirborne = false
    hideRidePlatform(inst)
    return
  }
  //
  // Keep the same point on the stick. Platform carry alone drifted him as
  // the centipede walked.
  //
  inst.rideOffset = clampRideOffset(mounted, (inst.rideOffset ?? 0) + riderInputShift(hero))
  keepRiderOffIslandSide(inst, mounted, midX)
  const rideX = midX + inst.rideOffset
  const rideY = twigSurfaceY(mounted, rideX) - HERO_SURFACE_DETECT_Y + HERO_LOG_SNAP_EMBED
  typeof char.moveTo === 'function' ? char.moveTo(rideX, rideY) : (char.pos.x = rideX, char.pos.y = rideY)
  char.vel && (char.vel.x = 0, char.vel.y = 0)
  char.stickToPlatform = false
  //
  // The rider platform is teleported every frame, so Kaplay keeps losing the
  // contact — the hero counts the stick as ground himself (idle/run frames,
  // landing crouch, jump squash and launch all work as on wood).
  //
  if (hero) {
    hero.carrierGrounded = true
    hero.carrierPinned = true
    inst._riderHero = hero
  }
}

export const HORIZ_FALL_TWIG_DRAW_Z = TWIG_Z
//
// World length of the broken branch's stick from its cut end (the shore
// tree bakes its picture at this length).
//
export const HORIZ_FALL_TWIG_STICK_LEN = TWIG_MAIN_LEN

const HERO_SURFACE_DETECT_Y = 38
const HERO_LOG_SNAP_EMBED = 1
const HERO_HALF_W = 20
//
// Over a perch the hero may leave the stick for (inst.perches: the stump) he
// boards nothing while his feet are no lower than PERCH_BELOW px under its
// top: the stick, risen nearly as high as it, caught him off the stump again.
//
const PERCH_BELOW = 8
const ISLAND_WALL_GAP = 1

function heroLeftRideStick(inst, char, mounted, hero) {
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  if (footY > twigSurfaceY(mounted, char.pos.x) + 28) return true
  const shift = riderInputShift(hero)
  if (!shift || hero?.isSquashing) return false
  if (!isPastRideEnd(mounted, inst.rideOffset ?? 0, shift)) return false
  //
  // Frightened by a burst or running from it, the centipede jerks the stick
  // along under him: a key held then took him off its end at once, as if he
  // was thrown. He holds on at the edge (and can still jump).
  //
  if (isPredatorScared(inst.predator)) return false
  //
  // Afloat, the end of the stick is open water: on the way he only steps off
  // onto the island top, otherwise he stays at the edge (and can still jump).
  // Once the centipede waits at the island he may walk off into the lake.
  //
  if (!inst.predator?.swimming || isWaitingAtIsland(inst.predator)) return true
  const island = inst.predator.levelInst?.eyeFlower
  return EyeFlower.isOnIsland(island, char.pos.x + Math.sign(shift) * HERO_HALF_W, twigSurfaceY(mounted, char.pos.x))
}

//
// Running from a burst on land (in the water the stick's end has a rule of
// its own).
//
function isPredatorScared(pred) {
  return pred?.state === 'flee' && !pred.swimming
}

//
// The island collider's side is a wall for a rider whose stick sits lower
// than the island top. Kaplay pushing the pinned body out of it every frame
// broke his ground contact and cancelled the jump crouch.
//
function keepRiderOffIslandSide(inst, mounted, midX) {
  const island = inst.predator?.levelInst?.eyeFlower
  const wallX = EyeFlower.sideWallX(island, twigSurfaceY(mounted, midX + (inst.rideOffset ?? 0)))
  if (wallX == null) return
  const minOffset = wallX + HERO_HALF_W + ISLAND_WALL_GAP - midX
  inst.rideOffset < minOffset && (inst.rideOffset = clampRideOffset(mounted, minOffset))
}

function tryLockRider(inst, char, mounted, midX, velY, hero) {
  if (velY < TWIG_RIDE_JUMP_VEL_Y) return
  //
  // Just walked off an end and still pushing that way: re-boarding inside
  // the edge slack flipped him on and off the stick every frame, which
  // cancelled every jump crouch there. One coming down from a jump boards it
  // whatever he pushes.
  //
  const shift = riderInputShift(hero)
  const offset = char.pos.x - midX
  if (shift && !inst.riderAirborne && isPastRideEnd(mounted, offset, shift)) return
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  if (isOverPerch(inst, char.pos.x, footY)) return
  const onPlat = char.curPlatform?.() === inst.ridePlat
  //
  // Standing on other solid ground next to the stick (the island top sits
  // at the stick's height) is not boarding it.
  //
  if (!onPlat && char.isGrounded?.() && char.curPlatform?.()) return
  if (!onPlat && EyeFlower.isOnIsland(inst.predator?.levelInst?.eyeFlower, char.pos.x, footY)) return
  const overStick = Math.abs(char.pos.x - platMidX(mounted)) <= TWIG_RIDE_PLAT_HALF_W + TWIG_RIDE_EDGE_SLACK
  const surfaceY = twigSurfaceY(mounted, char.pos.x)
  const atTop = footY >= surfaceY - 16 && footY <= surfaceY + 18
  if (!onPlat && !(overStick && atTop)) return
  inst.riderLocked = true
  inst.riderAirborne = false
  inst.steppedOff = false
  //
  // His place on the stick first: the turn his landing starts keeps it
  // (mirrored with the stick). Taken after, the turn went by the place of
  // the rider before him — the stick's middle — and he leapt there, up to
  // 25 px, a frame after he landed.
  //
  inst.rideOffset = clampRideOffset(mounted, char.pos.x - midX)
  scheduleRideTurnAfterTwigLand(inst)
  const rideX = midX + inst.rideOffset
  const rideY = twigSurfaceY(mounted, rideX) - HERO_SURFACE_DETECT_Y + HERO_LOG_SNAP_EMBED
  typeof char.moveTo === 'function' ? char.moveTo(rideX, rideY) : (char.pos.x = rideX, char.pos.y = rideY)
  char.vel && (char.vel.y = 0)
  //
  // The seat is the per-frame pin below. Leaving the platform link on would
  // drag him the next time that collider is parked off-screen.
  //
  detachHeroFromRidePlatform(char)
}

//
// Whether feet at a point are on or over one of the perches (PERCH_BELOW).
//
function isOverPerch(inst, x, footY) {
  return inst.perches.some(perch => x > perch.x1 - HERO_HALF_W && x < perch.x2 + HERO_HALF_W && footY <= perch.y + PERCH_BELOW)
}
//
// After a landing, ease into the reversed heading instead of snapping dir/vx.
//
function armPredatorIslandRetreat(twigInst, levelInst, islandX) {
  const pred = twigInst.predator
  if (!pred || islandX == null) return
  if (pred.islandRetreatX != null) return
  if (twigInst.rideTurnPending && twigInst.rideTurnTargetDir === SHORE_DIR) {
    twigInst.islandRetreatAfterTurn = true
    return
  }
  const minX = EyeFlower.predatorMinX(levelInst.eyeFlower)
  minX != null && pred.x < minX && (pred.x = minX, pred.vx = 0)
  const skipTurnAnim = pred.state === 'coast'
  if (skipTurnAnim) {
    twigInst.islandRetreatAfterTurn = false
    beginIslandShoreRetreat(pred)
    clearRideTurnPose(twigInst, pred)
    return
  }
  twigInst.islandRetreatAfterTurn = true
  schedulePredatorMountedTurn(twigInst, true)
}

//
// Same eased 180° squeeze as after a twig lands on the back — body spine blend
// plus stick face going through zero width.
//
function schedulePredatorMountedTurn(inst, disembark) {
  const pred = inst.predator
  if (!pred) {
    inst.rideDir == null && (inst.rideDir = 1)
    return
  }
  inst.rideTurnDisembark = Boolean(disembark)
  inst.rideTurnDurationSec = disembark ? TWIG_ISLAND_DISBARK_TURN_DURATION : null
  beginTurn(inst, pred, disembark ? SHORE_DIR : -(pred.dir || inst.rideDir || 1))
}
//
// Sets the turn off: from the way the body and the stick lie now to `next`,
// about the stick's middle. On land that is moved as far as the head needs
// to come round within the centipede's ground.
//
function beginTurn(inst, pred, next) {
  const mounted = mountedTwig(inst)
  if (!mounted) return
  const nearAt = pred.segments[0].radius + TWIG_BEHIND_HEAD
  const at = nearAt + TWIG_MAIN_LEN * HALF
  const headX = twigMidX(mounted) + next * at
  const x = (pred.swimming ? headX : Math.max(pred.minX, Math.min(pred.maxX, headX))) - next * at
  inst.rideTurnFrom = { face: mounted.face, x: twigMidX(mounted) }
  keepOffsetFrom(inst, mounted)
  inst.rideTurnTargetDir = next
  inst.rideTurnPending = true
  inst.rideTurnElapsed = 0
  mounted.nearLeft = mounted.farLeft = 0
  pred.rideTurnFromSegs = pred.segments.map(seg => ({ x: seg.x, y: seg.y, link: seg.link, yaw: seg.yaw, lane: seg.lane }))
  pred.rideTurnPivot = { at, nearAt, farAt: nearAt + TWIG_MAIN_LEN, x, run: 0 }
  pred.rideTurnPoseDir = next
  pred.rideTurnBlend = 0
  inst.rideTurnPace = Math.min(TURN_PACE_MOST, Math.abs(pred.vx))
  isPredatorScared(pred) && (pred.vx = 0)
  pred.holdFacing = true
}
//
// The rider's offset from the stick's middle and the face it is taken at.
//
function keepOffsetFrom(inst, mounted) {
  inst.rideTurnFromOffset = inst.rideOffset ?? 0
  inst.rideTurnOffsetFace = mounted.face
}

function scheduleRideTurnAfterTwigLand(inst) {
  const pred = inst.predator
  if (inst.rideTurnPending) {
    keepOffsetFrom(inst, mountedTwig(inst))
    return
  }
  if (!pred) {
    inst.rideDir == null && (inst.rideDir = 1)
    return
  }
  if (isPredatorSteeringItself(pred)) {
    inst.rideDir == null && (inst.rideDir = pred.dir ?? 1)
    return
  }
  schedulePredatorMountedTurn(inst, false)
}
//
// A flee or the swim back from the island owns the heading — the stick
// follows it instead of locking the crawler to the rider's facing, which
// pinned it at the island (retreat steered east, the ride lock steered west).
//
function isPredatorSteeringItself(pred) {
  return pred?.state === 'flee' || pred?.islandRetreatX != null
}

//
// A flee waypoint flips the heading in one frame. With a rider that snapped
// the stick across the head and threw him sideways, so the flip goes through
// the same eased turn as on land; without one too: the stick lies on the
// back the wrong way for its heading then.
//
function startOwnTurn(inst, pred) {
  const next = pred.dir
  pred.dir = -next
  inst.rideTurnDurationSec = isPredatorScared(pred) ? TWIG_SCARED_TURN_DURATION : null
  beginTurn(inst, pred, next)
}
function wantsOwnTurn(inst, pred, twig) {
  if (inst.rideTurnPending || twig.nearLeft || twig.farLeft) return false
  return twig.face * pred.dir > 0 && pred.islandRetreatX == null
}

//
// How far the ride turn has gone (0..1, even in time; the body eases each
// segment along its wave itself).
//
function rideTurnProgress(inst) {
  const dur = inst.rideTurnDurationSec ?? TWIG_RIDE_TURN_DURATION
  return Math.min(1, (inst.rideTurnElapsed ?? 0) / dur)
}

function tickRideTurn(inst, dt) {
  if (!inst.rideTurnPending) return
  const pred = inst.predator
  if (!pred) {
    clearRideTurnPose(inst, pred)
    return
  }
  isPredatorScared(pred) && scareTurn(inst, pred)
  inst.rideTurnElapsed = (inst.rideTurnElapsed ?? 0) + dt
  const blend = rideTurnProgress(inst)
  pred.rideTurnBlend = blend
  pred.rideTurnPoseDir = inst.rideTurnTargetDir
  runInTurn(inst, pred, dt)
  pred.holdFacing = true
  inst.rideTurnDisembark && (pred.stretch += (1 - pred.stretch) * Math.min(1, dt * 5))
  rideTurnShare(blend) >= HALF && (pred.dir = inst.rideTurnTargetDir)
  if (!mountedTwig(inst)) clearRideTurnPose(inst, pred)
}

//
// A burst has come upon it amid a turn: one that leads away from the burst it is through with in a hurry, out of one
// towards it it turns back at once, from as far round as it is by now.
//
function scareTurn(inst, pred) {
  if (pred.fleeDir !== inst.rideTurnTargetDir) {
    inst.rideTurnDurationSec = TWIG_SCARED_TURN_DURATION
    return beginTurn(inst, pred, pred.fleeDir)
  }
  if (inst.rideTurnDurationSec === TWIG_SCARED_TURN_DURATION) return
  inst.rideTurnElapsed = rideTurnProgress(inst) * TWIG_SCARED_TURN_DURATION
  inst.rideTurnDurationSec = TWIG_SCARED_TURN_DURATION
}
//
// How far on it runs in this frame of the turn: from a burst its head comes
// round no further than its ground goes; any other turn it walks (walkRound).
//
function runInTurn(inst, pred, dt) {
  if (!isPredatorScared(pred)) return walkRound(inst, pred, dt)
  const { rideTurnPivot: pivot, rideTurnPoseDir: dir } = pred
  const speed = FLEE_RUN_SPEED * Math.min(1, inst.rideTurnElapsed / SCARED_RUN_IN)
  const headX = pivot.x + dir * pivot.at
  const room = Math.max(0, dir > 0 ? pred.maxX - headX : headX - pred.minX)
  const run = Math.min(room, Math.abs(pivot.run) + speed * dt)
  pred.vx = run > Math.abs(pivot.run) ? dir * speed : 0
  pivot.run = dir * run
}

//
// Its way round the bend (see TURN_PACE_EASE): as fast across as it is turned
// that way, its head kept on its ground. Afloat it only goes the new way: the
// old one ends at the island.
//
function walkRound(inst, pred, dt) {
  const mounted = mountedTwig(inst)
  if (!mounted) return
  inst.rideTurnPace += (RIDE_WALK_SPEED - inst.rideTurnPace) * Math.min(1, dt * TURN_PACE_EASE)
  const headX = pred.segments[0].x
  const isBack = pred.swimming && mounted.face * pred.rideTurnPoseDir > 0
  const go = isBack ? 0 : -mounted.face * inst.rideTurnPace * dt
  const isOut = !pred.swimming && (go > 0 ? headX + go > pred.maxX : headX + go < pred.minX)
  pred.vx = isOut || dt <= 0 ? 0 : go / dt
  pred.rideTurnPivot.run += pred.vx * dt
}

function completeRideTurn(inst, pred) {
  if (inst.islandRetreatAfterTurn && pred) {
    inst.islandRetreatAfterTurn = false
    inst.rideDir = inst.rideTurnTargetDir ?? pred.dir
    const level = pred.levelInst
    const minX = level && EyeFlower.predatorMinX(level.eyeFlower)
    minX != null && pred.x < minX && (pred.x = minX)
    beginIslandShoreRetreat(pred)
    clearRideTurnPose(inst, pred)
    return
  }
  const next = inst.rideTurnTargetDir ?? pred?.dir ?? 1
  inst.rideDir = next
  if (pred) {
    pred.dir = next
    pred.holdFacing = !isPredatorSteeringItself(pred)
    isPredatorScared(pred) && (pred.vx = pred.dir * FLEE_RUN_SPEED)
  }
  clearRideTurnPose(inst, pred)
}

function clearRideTurnPose(inst, pred) {
  inst.rideTurnPending = false
  inst.rideTurnElapsed = 0
  inst.rideTurnDisembark = false
  inst.rideTurnDurationSec = null
  if (!pred) return
  pred.rideTurnFromSegs = null
  pred.rideTurnBlend = null
  pred.rideTurnPivot = null
  pred.rideTurnPoseDir = null
  pred.spineFollowRate = null
}

function detachHeroFromRidePlatform(char) {
  if (!char) return
  const vx = char.vel?.x ?? 0
  const vy = char.vel?.y ?? 0
  typeof char.jump === 'function' && char.jump(1)
  char.vel && (char.vel.x = vx, char.vel.y = vy)
  char.stickToPlatform = false
}

function releaseRider(inst, char) {
  if (!inst.riderLocked) return
  inst.riderLocked = false
  inst.rideDir = null
  inst.rideOffset = 0
  inst._riderHero && (inst._riderHero.carrierGrounded = inst._riderHero.carrierPinned = false)
  inst._riderHero = null
  //
  // jump() clears Kaplay's curPlatform. A raw vel write leaves the link, and
  // the next static-platform move (hide at x=-500, or a cap snapping home)
  // carries the body across the level — a hop off the right side landed in
  // the lake. A turn he leaves in goes on to its end without him.
  //
  detachHeroFromRidePlatform(char)
}

//
// In a jump off the stick he keeps the way the stick goes, as anyone jumping
// on something that moves does: the centipede swimming back from the island
// does not wait for him, and the stick went out from under him.
//
function carryJumpingRider(inst) {
  const mounted = inst.riderAirborne ? carriedTwig(inst) : null
  const midX = mounted ? twigMidX(mounted) : null
  const char = inst._heroChar
  midX !== null && inst.airMidX !== null && char?.pos && !char.isGrounded?.() && (char.pos.x += midX - inst.airMidX)
  inst.airMidX = midX
}

//
// A jump off the stick stays shielded while the hero is still above the
// stick — his feet start inside the shell, so the touch check killed him at
// take-off. Landing anywhere or dropping below the stick ends the shield.
//
function syncRiderAirborne(inst, char, mounted) {
  inst.steppedOff && !inst.predator?.swimming && (inst.steppedOff = false)
  if (!inst.riderAirborne) return
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  const landed = (char.isGrounded?.() ?? false) && (char.vel?.y ?? 0) >= 0
  if (landed || footY > twigSurfaceY(mounted, char.pos.x) + TWIG_RIDE_SHIELD_BELOW) inst.riderAirborne = false
}

function riderInputShift(hero) {
  if (!hero?._effectivelyMoving || !hero.k) return 0
  return (hero.direction ?? 0) * hero.speed * hero.k.dt()
}

//
// The rider's offset from the stick's middle kept on the stick, whichever way
// it lies.
//
function clampRideOffset(twig, offset) {
  const { least, most } = rideLimits(twig)
  return Math.max(least, Math.min(most, offset))
}
function rideLimits(twig) {
  const a = TWIG_TOP_FROM + TWIG_RIDE_EDGE_INSET - TWIG_MAIN_LEN * HALF
  const b = TWIG_TOP_TO - TWIG_RIDE_EDGE_INSET - TWIG_MAIN_LEN * HALF
  return twig.face < 0 ? { least: -b, most: -a } : { least: a, most: b }
}
//
// Whether a rider at this offset is at an end of the stick and goes on past it.
//
function isPastRideEnd(twig, offset, shift) {
  const { least, most } = rideLimits(twig)
  return shift > 0 ? offset >= most - TWIG_RIDE_EDGE_NEAR : offset <= least + TWIG_RIDE_EDGE_NEAR
}

function makeRidePlatform(k) {
  const plat = k.add([
    k.rect(TWIG_RIDE_PLAT_HALF_W * 2, TWIG_RIDE_PLAT_H),
    k.pos(PLATFORM_HIDE_X, PLATFORM_HIDE_Y),
    k.anchor('top'),
    k.area({ collisionIgnore: [CFG.game.platformName] }),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName,
    CFG.game.noCeilingTag
  ])
  plat.hidden = true
  return plat
}
//
// Whether a body meets the stick's collider from below or from the side:
// rising, or its feet already under the stick's top one physics step ago.
//
function isRidePlatformPassed(k, other, plat) {
  if (other.vel.y < 0) return true
  const box = other.worldArea().bbox()
  const prevFeetY = box.pos.y + box.height - other.vel.y * k.fixedDt()
  return prevFeetY > plat.pos.y + TWIG_RIDE_ONE_WAY_TOL
}

function resetTwigsToHang(inst) {
  inst.twigs.length = 0
  hideRidePlatform(inst)
  const x = hangX(inst)
  const y = inst.branchY + TWIG_ATTACH_BELOW_BRANCH
  inst.twigs.push(makeTwigState(x, y, 0, TWIG_HANG_ANGLE))
}

//
// Where on the branch it hangs.
//
function hangX({ branchX1, branchX2 }) {
  return branchX1 + (branchX2 - branchX1) * TWIG_HANG_AT
}
function beginTwigRegrow(inst) {
  resetTwigsToHang(inst)
  inst.regrowing = true
  inst.regrowT = 0
  inst.twigs.forEach(twig => {
    twig.alpha = 0
    twig.phase = 'idle'
  })
}

function allTwigsGone(inst) {
  return inst.twigs.every(twig => twig.phase === 'gone')
}

function makeTwigState(x, y, index, hangRot) {
  return {
    x,
    y,
    rot: hangRot,
    phase: 'idle',
    side: 1,
    middle: { x: 0, y: 0 },
    vy: 0,
    vx: 0,
    rotVel: 0,
    alpha: 1,
    seed: 0.22 + index * 0.41,
    groundTimer: 0,
    fadeT: 0,
    nearLeft: 0,
    farLeft: 0
  }
}

function mountedTwig(inst) {
  return inst?.twigs?.find(twig => twig.phase === 'predatorMount') ?? null
}

//
// The stick on the centipede's back while the centipede is about (hidden by
// the layers panel, it carries nobody).
//
function carriedTwig(inst) {
  return inst.predator?.obj?.hidden ? null : mountedTwig(inst)
}

function stepTwig(twig, dt, floorY, predator, inst) {
  if (twig.phase === 'idle') return
  if (twig.phase === 'predatorMount') {
    const riding = Boolean(inst.riderLocked)
    if (predator) {
      if (riding) {
        if (inst.rideTurnPending) {
          predator.holdFacing = true
        } else if (isPredatorSteeringItself(predator)) {
          inst.rideDir != null && predator.dir !== inst.rideDir
            ? startOwnTurn(inst, predator)
            : (inst.rideDir = predator.dir)
          !inst.rideTurnPending && (predator.holdFacing = false)
        } else {
          inst.rideDir == null && (inst.rideDir = predator.dir)
          predator.holdFacing = true
          predator.dir = inst.rideDir
        }
      } else {
        wantsOwnTurn(inst, predator, twig) && startOwnTurn(inst, predator)
        predator.holdFacing = Boolean(inst.rideTurnPending)
      }
    }
    placeTwigOnBack(twig, predator, dt, riding, inst)
    inst.rideTurnPending && rideTurnProgress(inst) >= 1 &&
      completeRideTurn(inst, predator)
    return
  }
  if (twig.phase === 'falling') {
    const slices = TWIG_FALL_SUBSTEPS
    const sdt = dt / slices
    for (let i = 0; i < slices; i++) {
      twig.vy += TWIG_FALL_GRAVITY * sdt
      twig.x += twig.vx * sdt
      twig.y += twig.vy * sdt
      twig.rot += twig.rotVel * sdt
      if (tryMountTwig(twig, predator)) return
      if (twig.y >= floorY - TWIG_LIES_OVER) {
        twig.y = floorY - TWIG_LIES_OVER
        twig.phase = 'ground'
        twig.vy = 0
        twig.vx *= 0.35
        twig.rotVel *= 0.2
        twig.rot = 0
        return
      }
    }
    return
  }
  if (twig.phase === 'thrown') {
    flyOff(twig, dt, floorY)
    return
  }
  if (twig.phase === 'ground') {
    twig.groundTimer += dt
    twig.groundTimer >= TWIG_GROUND_LINGER_SEC && (twig.phase = 'fade', twig.fadeT = 0)
    return
  }
  if (twig.phase === 'fade') {
    twig.fadeT += dt / TWIG_FADE_SEC
    twig.alpha = Math.max(0, 1 - twig.fadeT)
    twig.fadeT >= 1 && (twig.phase = 'gone')
  }
}

//
// The stick nobody rides wears the centipede's patience out (see SHED).
//
function tickShedding(inst, dt) {
  const pred = inst.predator
  const twig = mountedTwig(inst)
  if (!pred) return
  if (!twig || inst.riderLocked || inst.riderAirborne) {
    inst.carriedFor = 0
    startBearing(pred, twig ? 0 : undefined)
  }
  if (twig && pred.quarry) {
    inst.carriedFor = Math.min(inst.carriedFor, SHED.after - dt)
    startBearing(pred, 0)
  }
  const isAtEase = Boolean(twig) && !pred.quarry && !inst.riderLocked && !inst.riderAirborne && !inst.rideTurnPending && !isPredatorSteeringItself(pred) && !pred.swimming && !pred.obj.hidden
  isAtEase && (inst.carriedFor = borneFor(inst.carriedFor, dt, isAtShed(pred)))
  const wanted = isAtEase ? writheNow(inst.carriedFor) : 0
  pred.writhe += (wanted - pred.writhe) * Math.min(1, dt * SHED.ease)
  if (wanted === 0 && pred.writhe < SHED.still) pred.writhe = 0
  inst.carriedFor >= SHED.after + SHED.sec && throwOff(inst, twig, pred)
}
//
// Its patience is not at its end before it is by its burrow; there it is at once.
//
function borneFor(t, dt, isThere) {
  return isThere || t >= SHED.after ? Math.max(t, SHED.after) + dt : Math.min(t + dt, SHED.after - dt)
}
function writheNow(t) {
  if (t >= SHED.after) return SHED.from + (1 - SHED.from) * Math.min(1, (t - SHED.after) / SHED.sec * 2)
  const at = SHED.tries.find(from => t >= from && t < from + SHED.trySec)
  return at === undefined ? 0 : SHED.tryHard * Math.sin(Math.PI * (t - at) / SHED.trySec)
}
//
// Off its back, the way its tail lies.
//
function throwOff(inst, twig, pred) {
  const way = -pred.dir
  twig.phase = 'thrown'
  twig.side = twig.face < 0 ? -1 : 1
  twig.middle.x = twig.x + twig.face * TWIG_MAIN_LEN * HALF
  twig.middle.y = twig.y + Math.sin(twig.rot) * twig.side * TWIG_MAIN_LEN * HALF
  twig.vx = way * THROW.back
  twig.vy = -THROW.up
  twig.rotVel = way * THROW.turn
  twig.groundTimer = 0
  inst.carriedFor = 0
}
//
// In the air about its middle; its lower end meets the ground first, it bounces and lies down flat.
//
function flyOff(twig, dt, floorY) {
  const { middle } = twig
  twig.vy += TWIG_FALL_GRAVITY * dt
  middle.x += twig.vx * dt
  middle.y += twig.vy * dt
  twig.rot += twig.rotVel * dt
  const low = floorY - TWIG_LIES_OVER - Math.abs(Math.sin(twig.rot)) * TWIG_MAIN_LEN * HALF
  if (middle.y >= low) {
    middle.y = low
    twig.vy = twig.vy > THROW.bounceFrom ? -twig.vy * THROW.kept : 0
    twig.vx *= Math.exp(-dt * THROW.drag)
    twig.rotVel = 0
  }
  if (twig.rotVel === 0) twig.rot *= Math.exp(-dt * THROW.flat)
  twig.x = middle.x - Math.cos(twig.rot) * twig.side * TWIG_MAIN_LEN * HALF
  twig.y = middle.y - Math.sin(twig.rot) * twig.side * TWIG_MAIN_LEN * HALF
  if (twig.rotVel !== 0 || twig.vy !== 0 || Math.abs(twig.rot) > THROW.still) return
  twig.rot = 0
  twig.y = middle.y
  twig.x = middle.x - twig.side * TWIG_MAIN_LEN * HALF
  twig.phase = 'ground'
}

function tryMountTwig(twig, predator) {
  if (!predator || twig.vy < 30) return false
  const x2 = twig.x + Math.cos(twig.rot) * TWIG_MAIN_LEN
  const y2 = twig.y + Math.sin(twig.rot) * TWIG_MAIN_LEN
  const hit = predatorBackCatchPoint(predator, twig.x, twig.y, x2, y2)
  if (!hit) return false
  twig.phase = 'predatorMount'
  twig.vy = 0
  twig.vx = 0
  twig.rotVel = 0
  twig.alpha = 1
  twig.rot = 0
  twig.face = TWIG_FALL_FACE
  const under = bodyUnderStick(predator.segments)
  twig.nearLeft = twig.x - under.nearX
  twig.farLeft = twig.x + TWIG_FALL_FACE * TWIG_MAIN_LEN - under.farX
  placeTwigOnBack(twig, predator, 0)
  return true
}
//
// How far the hanging branch has swung: shaken, and stirring as it winks.
//
function hangingTurn({ shake, stir: move }) {
  return shake.angle + (move?.turn ?? 0) * STIR_SHARE
}
//
// A stick turning on the back, from its far end to the stump (see WOOD).
//
function drawTurningStick(k, look, twig, opacity) {
  const data = k.getSprite(look.sprite)?.data
  const frame = data?.frames[0]
  if (!frame) return
  look.wood ??= layWood(k, frame.q, data)
  const { wood } = look
  const { at } = wood
  const { face } = twig
  at.face = face
  at.deep = Math.sqrt(1 - face * face)
  at.slant = at.deep * DEPTH_TILT
  at.cutX = (look.anchorX + 1) * HALF * data.width
  at.x = twig.x
  at.y = twig.y - (look.anchorY + 1) * HALF * data.height
  drawLeaves(k, frame, data, wood, opacity)
  shadeWood(wood)
  wood.slices.forEach(slice => {
    layDisc(wood, slice, 1)
    k.drawPolygon({ pts: wood.pts, uv: slice.uv, colors: wood.colors, indices: WOOD_FAN, tex: frame.tex, opacity })
  })
  drawCut(k, wood, opacity)
}
//
// The wood's slices (WOOD, WOOD_STEP px apart), where each one's bark lies on the
// picture (`q`: its place on its texture), and the points they are laid out by: once
// a look.
//
function layWood(k, q, { width: w, height: h }) {
  const slices = []
  for (let i = 1; i < WOOD.length; i++) {
    const [a, b] = [WOOD[i - 1], WOOD[i]].map(newSlice)
    const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / WOOD_STEP)
    for (let n = 0; n < count; n++) slices.push(sliceBetween(a, b, n / count))
  }
  const cut = newSlice(WOOD[WOOD.length - 1])
  slices.push(cut)
  const uvAt = (x, y) => k.vec2(q.x + x / w * q.w, q.y + y / h * q.h)
  slices.forEach(slice => (slice.uv = [uvAt(slice.x, slice.y), ...WOOD_ROUND.map(([, up]) => uvAt(slice.x + slice.hx * up * WOOD_IN, slice.y + slice.hy * up * WOOD_IN))]))
  const pts = Array.from({ length: WOOD_RIM + 1 }, () => k.vec2(0, 0))
  const tones = CFG.visual.colors.palette.brokenBranch
  return {
    slices,
    cut,
    pts,
    ring: [...pts.slice(1), pts[1]],
    colors: pts.map(() => k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)),
    tones: { rim: getRGB(k, tones.rim), cut: getRGB(k, tones.cut), ring: getRGB(k, tones.ring) },
    leaves: {
      pts: LEAVES_CORNERS.map(() => k.vec2(0, 0)),
      uv: LEAVES_CORNERS.map(i => uvAt([LEAVES.from, LEAVES.whole, LEAVES.to][i % 3] * w, i < 3 ? 0 : h)),
      colors: LEAVES_CORNERS.map(() => k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)),
      opacities: LEAVES_CORNERS.map(() => 1)
    },
    at: { x: 0, y: 0, face: 1, deep: 0, slant: 0, cutX: 0 }
  }
}
//
// A slice by its two spots: its middle, half its way up, its radius.
//
function newSlice({ top, low }) {
  const hx = (top[0] - low[0]) * HALF
  const hy = (top[1] - low[1]) * HALF
  return { x: low[0] + hx, y: low[1] + hy, hx, hy, r: Math.hypot(hx, hy) }
}
//
// The slice `share` of the way from one to another.
//
function sliceBetween(a, b, share) {
  return Object.fromEntries(Object.keys(a).map(key => [key, a[key] + (b[key] - a[key]) * share]))
}
//
// The leaves behind the wood; end on, their picture turns over into its mirrored
// one softly.
//
function drawLeaves(k, { tex }, { width: w, height: h }, { at, leaves }, opacity) {
  const { from, whole, to, least, turnsUnder, fades } = LEAVES
  const mid = (from + to) * HALF * w
  const x = at.x + (mid - at.cutX) * at.face
  const y = at.y + (TWIG_MAIN_LEN * HALF + at.cutX - mid) * at.slant
  const half = (to - from) * w * HALF * Math.max(Math.abs(at.face), least)
  const over = Math.max(0, Math.min(1, at.face / turnsUnder * HALF + HALF))
  const inner = half * ((whole - from) / (to - from) * 2 - 1)
  layLeaves(leaves, x, y, h, -half, -inner)
  over < 1 && drawLeavesOnce(k, leaves, tex, opacity, 1 - at.deep * fades)
  layLeaves(leaves, x, y, h, half, inner)
  over > 0 && drawLeavesOnce(k, leaves, tex, opacity * over, 1 - at.deep * fades)
}
//
// The leaves' six corners; turned over, `half` and `inner` come negative.
//
function layLeaves({ pts }, x, y, h, half, inner) {
  const xs = [x - half, x + inner, x + half]
  LEAVES_CORNERS.forEach(i => {
    pts[i].x = xs[i % 3]
    pts[i].y = i < 3 ? y : y + h
  })
}
//
// The leaves one way round, their edge by the wood as strong as `edge`.
//
function drawLeavesOnce(k, { pts, uv, colors, opacities }, tex, opacity, edge) {
  LEAVES_CORNERS.forEach(i => (opacities[i] = opacity * (i % 3 ? 1 : Math.max(0, edge))))
  k.drawPolygon({ pts, uv, colors, opacities, indices: LEAVES_INDICES, tex })
}
//
// The sawn face: its rim, its wood, its rings.
//
function drawCut(k, wood, opacity) {
  const { cut, tones } = wood
  layDisc(wood, cut, 1)
  k.drawPolygon({ pts: wood.pts, indices: WOOD_FAN, color: tones.rim, opacity })
  layDisc(wood, cut, CUT_RIM)
  k.drawPolygon({ pts: wood.pts, indices: WOOD_FAN, color: tones.cut, opacity })
  CUT_RINGS.forEach(share => {
    layDisc(wood, cut, share)
    k.drawLines({ pts: wood.ring, width: CUT_RING_WIDTH, color: tones.ring, opacity: opacity * wood.at.deep })
  })
}
//
// The points of a slice as the stick is turned now, `share` of its size: its middle, then
// round its rim.
//
function layDisc({ at, pts }, { x, y, hx, hy, r }, share) {
  place(at, pts[0], x, y, 0)
  for (let i = 0; i < WOOD_RIM; i++) {
    const [across, up] = WOOD_ROUND[i]
    place(at, pts[i + 1], x + hx * up * share, y + hy * up * share, r * across * share)
  }
}
//
// Where a spot of its picture, `deep` px off it across the wood, stands on the world.
//
function place(at, out, x, y, deep) {
  out.x = at.x + (x - at.cutX) * at.face + deep * at.deep
  out.y = at.y + y + (TWIG_MAIN_LEN * HALF + at.cutX - x) * at.slant + deep * at.face * WOOD_TILT
}
//
// The slices' sides darker, the more they are seen.
//
function shadeWood({ at, colors }) {
  for (let i = 0; i < WOOD_RIM; i++) {
    const lit = BYTE_MAX * (1 - WOOD_SHADE * at.deep * WOOD_ROUND[i][0] ** 2)
    const color = colors[i + 1]
    color.r = color.g = color.b = lit
  }
}
//
// face: +1 = stick runs to +X from its end by the head, -1 = to -X (see
// TWIG_REACH_GAIN).
//
function placeTwigOnBack(twig, predator, dt, riderLocked, twigInst) {
  const head = predator?.segments?.[0]
  if (!head) return
  twig.nearLeft = slideToSeat(twig.nearLeft, dt)
  twig.farLeft = slideToSeat(twig.farLeft, dt)
  const under = bodyUnderStick(predator.segments)
  if (predator.rideTurnPivot) {
    turnWithBody(twig, twigInst, predator)
  } else {
    twig.x = under.nearX + twig.nearLeft - predator.dir * slipOf(twigInst)
    twig.face = Math.max(-1, Math.min(1, (under.farX + twig.farLeft - predator.dir * slipOf(twigInst) - twig.x) / TWIG_MAIN_LEN))
  }
  const shaken = Math.min(1, predator.writhe * 2)
  const way = twig.face < 0 ? -1 : 1
  twig.rot = shaken * Math.atan2((under.farTop - under.nearTop) * way, Math.max(TWIG_MAIN_LEN * HALF, Math.abs(under.farX - under.nearX)))
  twig.y = backTopUnderTwig(predator, under.top, twig.face, shaken) - TWIG_BACK_REST - Math.sin(twig.rot) * way * TWIG_MAIN_LEN * HALF
  const from = twigInst?.rideTurnOffsetFace ?? 0
  riderLocked && twigInst.rideTurnPending && Math.abs(from) > FACE_LEAST &&
    (twigInst.rideOffset = clampRideOffset(twig, (twigInst.rideTurnFromOffset ?? 0) * twig.face / from))
}
//
// How far the writhing has worked it down the back already.
//
function slipOf(inst) {
  const share = Math.max(0, Math.min(1, ((inst?.carriedFor ?? 0) - SHED.after) / SHED.sec))
  return SHED.slide * share * share
}
//
// The turning stick goes about its middle just as far round as the body
// under it has: both by the same angle, by way of the viewer; it goes on with
// the body that runs as it turns.
//
function turnWithBody(twig, { rideTurnFrom: from, rideTurnTargetDir: next }, { rideTurnPivot: pivot, rideTurnBlend: blend }) {
  const share = rideTurnShare(blend)
  const yaw = Math.acos(-from.face)
  twig.face = -Math.cos(yaw + ((next > 0 ? 0 : Math.PI) - yaw) * share)
  twig.x = pivot.run + from.x + (pivot.x - from.x) * share - twig.face * TWIG_MAIN_LEN * HALF
}
//
// The stretch of the body the stick lies on (points from the head back):
// where its two ends are and how high its shells are, midway between the
// highest and the lowest. All of it is read
// between the points, so nothing leaps as the body bends or stretches.
//
function bodyUnderStick(points) {
  const head = points[0]
  const nearAt = head.radius + TWIG_BEHIND_HEAD
  const farAt = nearAt + TWIG_MAIN_LEN
  const under = { nearX: head.x, farX: head.x, nearTop: 0, farTop: 0, top: 0 }
  let highest = Infinity
  let lowest = -Infinity
  let gone = 0
  for (let i = 1; i < points.length && gone < farAt; i++) {
    const a = points[i - 1]
    const b = points[i]
    const next = gone + b.link
    if (gone < nearAt && next >= nearAt) {
      const share = (nearAt - gone) / b.link
      under.nearX = reachedX(head, a, b, share, nearAt)
      highest = lowest = under.nearTop = topBetween(a, b, share)
    }
    if (next >= farAt) {
      const share = (farAt - gone) / b.link
      under.farX = reachedX(head, a, b, share, farAt)
      const top = topBetween(a, b, share)
      under.farTop = top
      highest = Math.min(highest, top)
      lowest = Math.max(lowest, top)
    } else if (next > nearAt) {
      highest = Math.min(highest, b.y - b.radius)
      lowest = Math.max(lowest, b.y - b.radius)
    }
    gone = next
  }
  under.top = (highest + lowest) * HALF
  return under
}
function reachedX(head, a, b, share, reach) {
  const off = (a.x + (b.x - a.x) * share - head.x) * TWIG_REACH_GAIN
  return head.x + Math.max(-reach, Math.min(reach, off))
}
function topBetween(a, b, share) {
  const top = a.y - a.radius
  return top + (b.y - b.radius - top) * share
}
//
// What is left of a caught stick's end's way to its place (px, signed) a frame on.
//
function slideToSeat(left, dt) {
  const step = Math.max(TWIG_SEAT_SLIDE_MIN, Math.abs(left) * TWIG_SEAT_SLIDE_RATE) * dt
  return Math.abs(left) <= step ? 0 : left - Math.sign(left) * step
}
//
// How high the back carries the stick: the drawn body's in a turn, the
// even one's while it lies straight (see TWIG_DRAWN_FACE); shaken (0 … 1), it goes with every jerk.
//
function backTopUnderTwig(predator, drawnTop, face, shaken) {
  const drawn = Math.max(shaken, Math.min(1, (1 - Math.abs(face)) / (1 - TWIG_DRAWN_FACE)))
  const even = bodyUnderStick(samplePredatorSpineHitPoints(predator)).top
  return even + (drawnTop - even) * drawn
}

//
// The stick's top at a world X (past an end: as high as that end).
//
function twigSurfaceY(twig, x) {
  const at = Math.max(TWIG_TOP_FROM, Math.min(TWIG_TOP_TO, alongStick(twig, x)))
  let i = 1
  while (i < TWIG_TOP.length - 1 && TWIG_TOP[i].at < at) i++
  const a = TWIG_TOP[i - 1]
  const b = TWIG_TOP[i]
  return twig.y - a.up - (b.up - a.up) * (at - a.at) / (b.at - a.at)
}
//
// How far along the stick from its cut end a world X is; end on to the viewer
// it is taken no shorter than FACE_LEAST of itself.
//
function alongStick(twig, x) {
  const way = twig.face < 0 ? -1 : 1
  return TWIG_MAIN_LEN * HALF + (x - twigMidX(twig)) * way / Math.max(FACE_LEAST, Math.abs(twig.face))
}
function platMidX(twig) {
  return twigMidX(twig) + (TWIG_RIDE_PLAT_MID - TWIG_MAIN_LEN * HALF) * twig.face
}

function twigMidX(twig) {
  return twig.phase === 'predatorMount'
    ? twig.x + twig.face * TWIG_MAIN_LEN * 0.5
    : twig.x + Math.cos(twig.rot) * TWIG_MAIN_LEN * 0.5
}

function syncRidePlatform(inst) {
  const plat = inst.ridePlat
  if (!plat) return
  const mounted = carriedTwig(inst)
  if (!mounted) {
    hideRidePlatform(inst)
    return
  }
  const platX = platMidX(mounted)
  const platY = twigSurfaceY(mounted, inst._heroChar?.pos?.x ?? platX)
  typeof plat.moveTo === 'function' ? plat.moveTo(platX, platY) : (plat.pos.x = platX, plat.pos.y = platY)
}

function hideRidePlatform(inst) {
  const plat = inst.ridePlat
  if (!plat) return
  typeof plat.moveTo === 'function'
    ? plat.moveTo(PLATFORM_HIDE_X, PLATFORM_HIDE_Y)
    : (plat.pos.x = PLATFORM_HIDE_X, plat.pos.y = PLATFORM_HIDE_Y)
}
//
// Damped spring of the landing shake (semi-implicit Euler); it snaps to
// rest once nearly still.
//
function stepShake(shake, dt) {
  if (shake.angle === 0 && shake.velocity === 0) return
  shake.velocity += (-TWIG_SHAKE_STIFFNESS * shake.angle - TWIG_SHAKE_DAMPING * shake.velocity) * dt
  shake.angle += shake.velocity * dt
  if (Math.abs(shake.angle) > TWIG_SHAKE_REST || Math.abs(shake.velocity) > TWIG_SHAKE_REST) return
  shake.angle = 0
  shake.velocity = 0
}

