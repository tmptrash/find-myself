import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import { predatorBackCatchPoint } from '../components/predator.js'
import * as EyeFlower from '../components/eye-flower.js'
import { beginIslandShoreRetreat } from '../components/predator-move.js'
import { samplePredatorSpineHitPoints, rideTurnWaveAt } from '../components/predator-body.js'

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
const TWIG_MAIN_LEN = 64
const TWIG_MAIN_W = 10
const RAD_TO_DEG = 180 / Math.PI
const TWIG_HANG_ANGLE = 0.41
const TWIG_FALL_GRAVITY = 1900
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
const TWIG_SHAKE_STIFFNESS = 400
const TWIG_SHAKE_DAMPING = 6
const TWIG_SHAKE_REST = 0.002
//
// The near end of a mounted stick is pinned this far behind the head centre;
// the stick never follows the lagging body segments, so its length on the back
// stays the same however far the centipede stretches.
//
const TWIG_BEHIND_HEAD = 6
//
// A stick the back has caught stays where it fell and the way it lay (a
// falling stick runs to +X from its cut end: TWIG_FALL_FACE): it slides
// along the back to its seat behind the head — TWIG_SEAT_SLIDE_RATE of the
// way left a second, never slower than TWIG_SEAT_SLIDE_MIN px/s — and
// swings round to the tail side no faster than TWIG_TURN_RATE. Set
// straight on its seat, its middle leapt up to 85 px in the frame it was
// caught.
//
const TWIG_FALL_FACE = 1
const TWIG_SEAT_SLIDE_RATE = 4
const TWIG_SEAT_SLIDE_MIN = 60
//
// The stick's centre line sits this far above the highest shell top under it,
// so it lies on the back instead of sinking into the segments.
//
const TWIG_BACK_REST = TWIG_MAIN_W * 0.5 + 0.5
//
// The hero stands on the stick's top face, not on its centre line.
//
const TWIG_TOP_ABOVE_AXIS = TWIG_MAIN_W * 0.5
//
// A turn swings the stick round a vertical line through its pinned end
// instead of tilting it, together with the back it lies on: its face is how
// far to a side the body under its far end lies from the head, a share of
// that stretch laid straight (TWIG_FACE_GAIN over it, so a body only a
// little bent still carries it full side on), followed no faster than
// TWIG_TURN_RATE a second. Its side foreshortens with the face, and
// its far end's cut — a round of TWIG_MAIN_W across — turns into view as an
// ellipse TWIG_MAIN_W × sqrt(1 - face²) wide (bark round it, the wood
// inside it TWIG_CUT_WOOD of it, a ring TWIG_CUT_RING of it), so seen
// end-on the stick is a round log end, never a flat line. Turned off its
// side (|face| under TWIG_SIDE_ON) it is drawn as a round log: its picture
// cut into TWIG_SLICE_PX wide upright slices, each set where the turn
// takes that point of the stick and widened to the stick's thickness as
// seen from there, so in every in-between pose it keeps its body. A
// turn with the hero on it is a quick wave down the centipede's body
// (predator-body.js) over TWIG_RIDE_TURN_DURATION s (at the island,
// letting him off, TWIG_ISLAND_DISBARK_TURN_DURATION); the stick turns
// over with the segments under its middle, so it stays on the back — and
// the rider's place on it turns over with it (his offset from its middle
// mirrored through none), so he keeps his place on the centipede instead of
// ending up at the stick's other end.
//
const TWIG_TURN_RATE = 9
const TWIG_FACE_GAIN = 1.12
const TWIG_SIDE_ON = 0.97
const TWIG_SLICE_PX = 2
const TWIG_CUT_WOOD = 0.72
const TWIG_CUT_RING = 0.38
const TWIG_CUT_COLORS = CFG.visual.colors.palette.predatorTwigCut
const FACE_EPS = 0.01
const TWIG_RIDE_TURN_DURATION = 0.5
const TWIG_ISLAND_DISBARK_TURN_DURATION = 0.8
const HALF = 0.5
const TWIG_RIDE_EDGE_SLACK = 12
const TWIG_RIDE_EDGE_INSET = 4
const TWIG_RIDE_SHIELD_BELOW = 6
const TWIG_RIDE_JUMP_VEL_Y = -220
const TWIG_RIDE_TURN_MIN_SPEED = 40
const TWIG_FALL_SUBSTEPS = 5
const TWIG_RIDE_PLAT_H = 8
const TWIG_RIDE_PLAT_HALF_W = TWIG_MAIN_LEN * 0.46
//
// The stick's collider holds only a hero coming down onto it: feet that
// were more than this far under its top one physics step ago (a hero
// standing on the ground as the centipede runs at him) pass through it,
// so the running stick never shoves him along — the centipede's own body
// reaches him and kills him (or passes through him while he is shielded).
//
const TWIG_RIDE_ONE_WAY_TOL = 6
//
// The stick on the centipede's back: over the centipede, under the hero, the
// mushrooms and the big trees (the level draws hanging, falling and lying
// twigs on a front layer of its own).
//
const TWIG_Z = CFG.visual.zIndex.player - 0.5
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
    ridePlat: makeRidePlatform(k)
  }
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
 * @param {number} floorY - Ground line Y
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

export function onUpdate(inst, dt, floorY, predator, heroChar) {
  if (!inst?.twigs?.length) return
  inst.predator = predator ?? inst.predator ?? null
  inst._heroChar = heroChar ?? inst._heroChar ?? null
  inst.twigs.forEach(twig => stepTwig(twig, dt, floorY, predator, inst))
  stepShake(inst.shake, dt)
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
 * swings round with its cut end turning into view as it turns).
 * @param {Object} inst - Twig inst
 * @param {number} opacity - Scene fade multiplier
 * @param {{x1: number, x2: number}|null} view - Camera cull span
 * @param {boolean} [mounted=false] - Draw only the stick on the centipede's back (else only the others)
 */
export function onDraw(inst, opacity, view, mounted = false) {
  const look = inst?.look
  if (!look || !inst.twigs.length || opacity <= 0 || (mounted && !carriedTwig(inst))) return
  const k = inst.k
  inst.twigs.forEach(twig => {
    if (twig.phase === 'gone' || (twig.phase === 'predatorMount') !== mounted) return
    if (view && (twig.x < view.x1 - 80 || twig.x > view.x2 + 80)) return
    const op = opacity * twig.alpha
    if (op <= 0.001) return
    const mountedStick = twig.phase === 'predatorMount'
    if (mountedStick && Math.abs(twig.face) < TWIG_SIDE_ON) {
      drawTurningStick(k, look, twig, op)
      drawStickCut(k, twig, op)
      return
    }
    const sx = mountedStick ? twig.face : 1
    const shake = twig.phase === 'idle' ? inst.shake.angle : 0
    k.drawSprite({
      sprite: look.sprite,
      pos: k.vec2(twig.x, twig.y),
      anchor: k.vec2(look.anchorX, look.anchorY),
      angle: (twig.rot + shake) * RAD_TO_DEG,
      scale: k.vec2(sx, 1),
      opacity: op
    })
    mountedStick && drawStickCut(k, twig, op)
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
  twig.seatSlide = 0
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
 * or airborne after jumping off it and still above the stick.
 * @param {Object} inst - Twig inst
 * @param {Object} char - Hero character
 * @returns {boolean}
 */
export function isHeroShieldedByTwig(inst, char) {
  if (isHeroRidingPredator(inst, char)) return true
  return Boolean(inst?.riderAirborne && mountedTwig(inst) && char?.pos)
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
    releaseRider(inst, char)
    inst.riderAirborne = false
    hideRidePlatform(inst)
    return
  }
  //
  // Keep the same point on the stick. Platform carry alone drifted him as
  // the centipede walked.
  //
  inst.rideOffset = clampRideOffset((inst.rideOffset ?? 0) + riderInputShift(hero))
  keepRiderOffIslandSide(inst, mounted, midX)
  const rideX = midX + inst.rideOffset
  const rideY = twigSurfaceY(mounted) - HERO_SURFACE_DETECT_Y + HERO_LOG_SNAP_EMBED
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
  if (footY > twigSurfaceY(mounted) + 28) return true
  const shift = riderInputShift(hero)
  if (!shift || hero?.isSquashing) return false
  const offset = inst.rideOffset ?? 0
  const limit = TWIG_RIDE_PLAT_HALF_W - TWIG_RIDE_EDGE_INSET
  if (Math.abs(offset) < limit - 0.5 || Math.sign(shift) !== Math.sign(offset)) return false
  //
  // Afloat, the end of the stick is open water: he only steps off onto the
  // island top, otherwise he stays at the edge (and can still jump).
  //
  if (!inst.predator?.swimming) return true
  const island = inst.predator.levelInst?.eyeFlower
  return EyeFlower.isOnIsland(island, char.pos.x + Math.sign(shift) * HERO_HALF_W, twigSurfaceY(mounted))
}

//
// The island collider's side is a wall for a rider whose stick sits lower
// than the island top. Kaplay pushing the pinned body out of it every frame
// broke his ground contact and cancelled the jump crouch.
//
function keepRiderOffIslandSide(inst, mounted, midX) {
  const island = inst.predator?.levelInst?.eyeFlower
  const wallX = EyeFlower.sideWallX(island, twigSurfaceY(mounted))
  if (wallX == null) return
  const minOffset = wallX + HERO_HALF_W + ISLAND_WALL_GAP - midX
  inst.rideOffset < minOffset && (inst.rideOffset = clampRideOffset(minOffset))
}

function tryLockRider(inst, char, mounted, midX, velY, hero) {
  if (velY < TWIG_RIDE_JUMP_VEL_Y) return
  //
  // Just walked off an end and still pushing that way: re-boarding inside
  // the edge slack flipped him on and off the stick every frame, which
  // cancelled every jump crouch there.
  //
  const shift = riderInputShift(hero)
  const offset = char.pos.x - midX
  if (shift && Math.sign(shift) === Math.sign(offset) &&
    Math.abs(offset) >= TWIG_RIDE_PLAT_HALF_W - TWIG_RIDE_EDGE_INSET - 0.5) return
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  if (isOverPerch(inst, char.pos.x, footY)) return
  const onPlat = char.curPlatform?.() === inst.ridePlat
  //
  // Standing on other solid ground next to the stick (the island top sits
  // at the stick's height) is not boarding it.
  //
  if (!onPlat && char.isGrounded?.() && char.curPlatform?.()) return
  if (!onPlat && EyeFlower.isOnIsland(inst.predator?.levelInst?.eyeFlower, char.pos.x, footY)) return
  const overStick = Math.abs(char.pos.x - midX) <= TWIG_RIDE_PLAT_HALF_W + TWIG_RIDE_EDGE_SLACK
  const surfaceY = twigSurfaceY(mounted)
  const atTop = footY >= surfaceY - 16 && footY <= surfaceY + 18
  if (!onPlat && !(overStick && atTop)) return
  inst.riderLocked = true
  inst.riderAirborne = false
  //
  // His place on the stick first: the turn his landing starts keeps it
  // (mirrored with the stick). Taken after, the turn went by the place of
  // the rider before him — the stick's middle — and he leapt there, up to
  // 25 px, a frame after he landed.
  //
  inst.rideOffset = clampRideOffset(char.pos.x - midX)
  scheduleRideTurnAfterTwigLand(inst)
  const rideX = midX + inst.rideOffset
  const rideY = surfaceY - HERO_SURFACE_DETECT_Y + HERO_LOG_SNAP_EMBED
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
  const minX = EyeFlower.predatorMinX(levelInst.eyeFlower)
  minX != null && pred.x < minX && (pred.x = minX, pred.vx = 0)
  const skipTurnAnim = pred.state === 'feast' || pred.state === 'coast'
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
  const mounted = mountedTwig(inst)
  const next = -(pred.dir || inst.rideDir || 1)
  inst.rideTurnFromFace = mounted?.face ?? -(pred.dir || 1)
  inst.rideTurnFromOffset = inst.rideOffset ?? 0
  inst.rideTurnTargetDir = next
  inst.rideTurnPending = true
  inst.rideTurnElapsed = 0
  inst.rideTurnDisembark = Boolean(disembark)
  inst.rideTurnDurationSec = disembark ? TWIG_ISLAND_DISBARK_TURN_DURATION : null
  pred.rideTurnFromSegs = pred.segments?.map(seg => ({ x: seg.x, y: seg.y })) ?? null
  pred.rideTurnPoseDir = next
  pred.rideTurnBlend = 0
  pred.vx = 0
  pred.holdFacing = true
}

function scheduleRideTurnAfterTwigLand(inst) {
  const pred = inst.predator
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
// the same eased turn as on land.
//
function startFleeRideTurn(inst, pred, mounted) {
  inst.rideTurnFromFace = mounted.face
  inst.rideTurnFromOffset = inst.rideOffset ?? 0
  inst.rideTurnTargetDir = pred.dir
  inst.rideTurnPending = true
  inst.rideTurnElapsed = 0
  pred.rideTurnFromSegs = pred.segments?.map(seg => ({ x: seg.x, y: seg.y })) ?? null
  pred.rideTurnPoseDir = pred.dir
  pred.rideTurnBlend = 0
  pred.dir = inst.rideDir
  pred.vx = 0
  pred.holdFacing = true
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
  if (!inst.riderLocked && !inst.rideTurnDisembark) return
  const pred = inst.predator
  if (!pred) {
    clearRideTurnPose(inst, pred)
    return
  }
  inst.rideTurnElapsed = (inst.rideTurnElapsed ?? 0) + dt
  const blend = rideTurnProgress(inst)
  pred.rideTurnBlend = blend
  pred.rideTurnPoseDir = inst.rideTurnTargetDir
  pred.vx = 0
  pred.holdFacing = true
  inst.rideTurnDisembark && (pred.stretch += (1 - pred.stretch) * Math.min(1, dt * 5))
  blend >= HALF && (pred.dir = inst.rideTurnTargetDir)
  if (!mountedTwig(inst)) clearRideTurnPose(inst, pred)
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
    pred.vx = pred.dir * TWIG_RIDE_TURN_MIN_SPEED
  }
  clearRideTurnPose(inst, pred)
}

function clearRideTurnPose(inst, pred) {
  inst.rideTurnPending = false
  inst.rideTurnElapsed = 0
  inst.rideTurnAnchorX = null
  inst.rideTurnDisembark = false
  inst.rideTurnDurationSec = null
  if (!pred) return
  pred.rideTurnFromSegs = null
  pred.rideTurnBlend = null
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
  const pred = inst.predator
  const wasTurning = inst.rideTurnPending
  inst.riderLocked = false
  inst.rideDir = null
  inst.rideOffset = 0
  inst._riderHero && (inst._riderHero.carrierGrounded = false)
  inst._riderHero = null
  //
  // jump() clears Kaplay's curPlatform. A raw vel write leaves the link, and
  // the next static-platform move (hide at x=-500, or a cap snapping home)
  // carries the body across the level — a hop off the right side landed in
  // the lake.
  //
  detachHeroFromRidePlatform(char)
  if (wasTurning && pred) {
    pred.dir = inst.rideTurnTargetDir ?? pred.dir
    pred.vx = (pred.dir || 1) * TWIG_RIDE_TURN_MIN_SPEED
  }
  clearRideTurnPose(inst, pred)
}

//
// A jump off the stick stays shielded while the hero is still above the
// stick — his feet start inside the shell, so the touch check killed him at
// take-off. Landing anywhere or dropping below the stick ends the shield.
//
function syncRiderAirborne(inst, char, mounted) {
  if (!inst.riderAirborne) return
  const footY = char.pos.y + HERO_SURFACE_DETECT_Y
  const landed = (char.isGrounded?.() ?? false) && (char.vel?.y ?? 0) >= 0
  if (landed || footY > twigSurfaceY(mounted) + TWIG_RIDE_SHIELD_BELOW) inst.riderAirborne = false
}

function riderInputShift(hero) {
  if (!hero?._effectivelyMoving || !hero.k) return 0
  return (hero.direction ?? 0) * hero.speed * hero.k.dt()
}

function clampRideOffset(offset) {
  const half = TWIG_RIDE_PLAT_HALF_W - TWIG_RIDE_EDGE_INSET
  return Math.max(-half, Math.min(half, offset))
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
  plat.onBeforePhysicsResolve(c => isRidePlatformPassed(k, c.target, plat) && c.preventResolution())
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
  const span = inst.branchX2 - inst.branchX1
  inst.twigs.length = 0
  hideRidePlatform(inst)
  const x = inst.branchX1 + span * 0.62
  const y = inst.branchY + TWIG_ATTACH_BELOW_BRANCH
  inst.twigs.push(makeTwigState(x, y, 0, TWIG_HANG_ANGLE))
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
    hangRot,
    phase: 'idle',
    vy: 0,
    vx: 0,
    rotVel: 0,
    alpha: 1,
    seed: 0.22 + index * 0.41,
    groundTimer: 0,
    fadeT: 0,
    seatSlide: 0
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
            ? startFleeRideTurn(inst, predator, twig)
            : (inst.rideDir = predator.dir)
          !inst.rideTurnPending && (predator.holdFacing = false)
        } else {
          inst.rideDir == null && (inst.rideDir = predator.dir)
          predator.holdFacing = true
          predator.dir = inst.rideDir
        }
      } else if (inst.rideTurnDisembark && inst.rideTurnPending) {
        predator.holdFacing = true
      } else {
        predator.holdFacing = false
      }
    }
    placeTwigOnBack(twig, predator, dt, riding, inst.rideDir, inst)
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
      if (twig.y >= floorY - 4) {
        twig.y = floorY - 4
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
  twig.seatSlide = twig.x - twigSeatX(twig, predator.segments[0])
  placeTwigOnBack(twig, predator, 0)
  return true
}
//
// A stick turning on the back as a round log: its picture slice by slice
// from the cut stump out, each slice where the turn puts that point of the
// stick (its offset from the stump times the face) and as wide as the
// stick's thickness shows from there.
//
function drawTurningStick(k, look, twig, opacity) {
  const data = k.getSprite(look.sprite)?.data
  if (!data) return
  const w = data.width
  const h = data.height
  const stumpX = (look.anchorX + 1) * HALF * w
  const top = twig.y - (look.anchorY + 1) * HALF * h
  const thick = TWIG_MAIN_W * Math.sqrt(Math.max(0, 1 - twig.face * twig.face))
  const sliceW = Math.abs(twig.face) * TWIG_SLICE_PX + thick
  for (let sx = 0; sx < w; sx += TWIG_SLICE_PX) {
    k.drawSprite({
      sprite: look.sprite,
      pos: k.vec2(twig.x + (sx - stumpX) * twig.face - sliceW * HALF, top),
      width: sliceW,
      height: h,
      quad: { x: sx / w, y: 0, w: TWIG_SLICE_PX / w, h: 1 },
      opacity
    })
  }
}
//
// The far end's cut of a stick turning on the back: an ellipse as wide as
// the turn shows it (none with the stick side-on), bark round the wood and
// its ring.
//
function drawStickCut(k, twig, opacity) {
  const across = TWIG_MAIN_W * Math.sqrt(Math.max(0, 1 - twig.face * twig.face))
  if (across < 1) return
  const pos = k.vec2(twig.x + twig.face * TWIG_MAIN_LEN, twig.y)
  const ry = TWIG_MAIN_W * HALF
  k.drawEllipse({ pos, radiusX: across * HALF, radiusY: ry, color: getRGB(k, TWIG_CUT_COLORS.bark), opacity })
  k.drawEllipse({ pos, radiusX: across * HALF * TWIG_CUT_WOOD, radiusY: ry * TWIG_CUT_WOOD, color: getRGB(k, TWIG_CUT_COLORS.wood), opacity })
  k.drawEllipse({ pos, radiusX: across * HALF * TWIG_CUT_RING, radiusY: ry * TWIG_CUT_RING, color: getRGB(k, TWIG_CUT_COLORS.ring), opacity })
}
//
// face: +1 = stick runs to +X from its pinned end, -1 = to -X. It swings
// toward the tail side at TWIG_TURN_RATE, so a turn squeezes the
// horizontal stick short and widens it again on the other side.
//
function placeTwigOnBack(twig, predator, dt, riderLocked, rideDir, twigInst) {
  const head = predator?.segments?.[0]
  if (!head) return
  const turning = Boolean(
    twigInst?.rideTurnPending && (riderLocked || twigInst.rideTurnDisembark)
  )
  let tailDir = -(predator.dir || 1)
  if (riderLocked && !turning && rideDir != null) tailDir = -rideDir
  if (turning) {
    const from = twigInst.rideTurnFromFace ?? twig.face ?? tailDir
    const to = -(twigInst.rideTurnTargetDir || 1)
    const under = head.radius + TWIG_BEHIND_HEAD + TWIG_MAIN_LEN * HALF
    twig.face = from + (to - from) * rideTurnWaveAt(predator, rideTurnProgress(twigInst), under)
    tailDir = to
    riderLocked && Math.abs(from) > FACE_EPS && (twigInst.rideOffset = clampRideOffset((twigInst.rideTurnFromOffset ?? 0) * twig.face / from))
  } else if (riderLocked && rideDir != null) {
    twig.face = tailDir
  } else {
    twig.face == null && (twig.face = tailDir)
    twig.face += Math.max(-TWIG_TURN_RATE * dt, Math.min(TWIG_TURN_RATE * dt, bodyFace(predator) - twig.face))
  }
  twig.rot = 0
  twig.seatSlide = slideToSeat(twig.seatSlide, dt)
  twig.x = twigSeatX(twig, head) + twig.seatSlide
  twig.y = backTopUnderTwig(predator, twig.x, twig.x + twig.face * TWIG_MAIN_LEN) - TWIG_BACK_REST
}
//
// Which way the body under the stick lies from the head (-1 … 1, see
// TWIG_FACE_GAIN): from the head to the segment under the stick's far end.
//
function bodyFace({ segments }) {
  const head = segments[0]
  const span = head.radius + TWIG_BEHIND_HEAD + TWIG_MAIN_LEN
  let straight = 0
  let i = 0
  while (i < segments.length - 1 && straight < span) {
    i++
    straight += Math.hypot(segments[i].x - segments[i - 1].x, segments[i].y - segments[i - 1].y)
  }
  return Math.max(-1, Math.min(1, (segments[i].x - head.x) / straight * TWIG_FACE_GAIN))
}
//
// Where the stick's pinned end sits: behind the head, on the side it faces.
//
function twigSeatX(twig, head) {
  return head.x + twig.face * (head.radius + TWIG_BEHIND_HEAD)
}
//
// What is left of a caught stick's way to its seat (px, signed) a frame on.
//
function slideToSeat(left, dt) {
  const step = Math.max(TWIG_SEAT_SLIDE_MIN, Math.abs(left) * TWIG_SEAT_SLIDE_RATE) * dt
  return Math.abs(left) <= step ? 0 : left - Math.sign(left) * step
}

//
// Highest shell top along the stick span on the ideal spine. The drawn
// segments lag and pop in and out of the span, which made the rider
// platform jitter and shove the hero sideways.
//
function backTopUnderTwig(predator, xa, xb) {
  const lo = Math.min(xa, xb)
  const hi = Math.max(xa, xb)
  //
  // During a shared turn the drawn spine is the blend, not the ideal heading,
  // so the stick rests on the shell the player actually sees.
  //
  const pts = predator.rideTurnBlend != null
    ? predator.segments
    : samplePredatorSpineHitPoints(predator)
  let top = Infinity
  for (const pt of pts) {
    pt.x >= lo && pt.x <= hi && (top = Math.min(top, pt.y - pt.radius))
  }
  if (top === Infinity) {
    const seg = predator.segments[1] ?? predator.segments[0]
    top = seg.y - seg.radius
  }
  return top
}

function twigSurfaceY(twig) {
  return twig.y - TWIG_TOP_ABOVE_AXIS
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
  const platX = twigMidX(mounted)
  const platY = twigSurfaceY(mounted)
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








