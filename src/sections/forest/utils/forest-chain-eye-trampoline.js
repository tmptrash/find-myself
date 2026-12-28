import { CFG } from '../../../cfg.js'
import { getChainBuoyEyePos, triggerBuoyLandBlink } from './forest-chain-buoy.js'
import { isHeroRidingPredator } from './forest-horiz-fall-twig.js'
import * as Sound from '../../../utils/sound.js'

//
// Cap colliders for the two leftmost stalk-eyes and the two either side of the anthill. A
// landing bounces the hero: on the left toward the next step (second eye from
// the left, then the first, then the shore-tree branch), on the tall one before the anthill
// (reached off the mushroom beside it) and on the short one past it (reached by a plain jump)
// up and down on it, high enough to clear the anthill either way. The short one he only touches coming down on it from
// above: jumping up beside it, or not high enough, he goes past it. Carried past on the stick on the
// centipede's back he touches none of them.
//
const CHAIN_EYE_PAD_W = 22
const CHAIN_EYE_PAD_HALF = CHAIN_EYE_PAD_W / 2
const CHAIN_EYE_HERO_HALF = 15
const CHAIN_EYE_CAP_STAND_HALF = CHAIN_EYE_PAD_HALF + CHAIN_EYE_HERO_HALF
const CHAIN_EYE_CAP_SNAP_BELOW = 44
const CHAIN_EYE_PAD_H = 10
const CHAIN_EYE_TRAMP_COOLDOWN = 0.4
const CHAIN_EYE_TRAMP_BOOST_MULT = 1.85
const CHAIN_EYE_FOOT_DETECT_Y = 38
const CHAIN_EYE_NEAR_X = 72
const CHAIN_EYE_CAP_Y_SLACK = 10
const CHAIN_EYE_LAUNCH_MIN_VEL_Y = -40
const PLATFORM_HIDE_X = -500
const PLATFORM_HIDE_Y = -5000

export const CHAIN_EYE_ROLE_SECOND = 'chainTrampSecond'
export const CHAIN_EYE_ROLE_FIRST = 'chainTrampFirst'
export const CHAIN_EYE_ROLE_PRIZE = 'chainTrampPrize'
export const CHAIN_EYE_ROLE_BACK = 'chainTrampBack'
const CHAIN_EYE_ROLES = [CHAIN_EYE_ROLE_SECOND, CHAIN_EYE_ROLE_FIRST, CHAIN_EYE_ROLE_PRIZE, CHAIN_EYE_ROLE_BACK]

/**
 * The stalk-eye trampolines: an invisible pad and its state for each.
 * @param {Object} k - Kaplay inst
 * @returns {Array<Object>} Level's chainEyeTramp
 */
export function create(k) {
  return CHAIN_EYE_ROLES.map(role => ({ role, pad: makePad(k), cooldown: 0, x: 0, capTopY: 0, wasOnCap: false, isFromAbove: false }))
}

/**
 * Syncs cap pads to the live stalk-eye positions.
 * @param {Object} inst - Forest level inst
 */
export function syncChainEyeTrampPads(inst) {
  const chain = inst.chainEyeTramp
  if (!chain || !inst.chainBuoys) return
  const char = inst.heroInst?.character
  inst.chainEyeBounceAir && char?.isGrounded?.() && !isHeroOnPad(chain, char) && (inst.chainEyeBounceAir = null)
  chain.forEach(state => syncOneChainEyePad(inst, state))
  updateStalkEyeLandBlinks(inst)
}

/**
 * Late-pass bounce attempts for the stalk-eye caps.
 * @param {Object} inst - Forest level inst
 * @returns {boolean} True if a bounce fired this frame
 */
export function tryChainEyeTrampBounces(inst) {
  const chain = inst.chainEyeTramp
  if (!chain || !inst.chainBuoys) return false
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos || isHeroRidingPredator(inst.shoreFallTwigs, char)) return false
  const heroX = char.pos.x
  let bounced = false
  chain.forEach(state => (bounced = tryOneChainEyeBounce(inst, state, hero, char, heroX) || bounced))
  return bounced
}

/**
 * Whether the hero stands on one of the stalk-eye cap pads (a landing
 * there bounces him off at once, so it is no place to come back to).
 * @param {Array<Object>|null} chain - Level's chainEyeTramp
 * @param {Object|null} char - Hero character
 * @returns {boolean}
 */
export function isHeroOnPad(chain, char) {
  const platform = char?.curPlatform?.()
  return Boolean(chain && platform) && chain.some(state => state.pad === platform)
}

function makePad(k) {
  return k.add([
    k.rect(CHAIN_EYE_PAD_W, CHAIN_EYE_PAD_H),
    k.pos(PLATFORM_HIDE_X, PLATFORM_HIDE_Y),
    k.anchor('center'),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName
  ])
}

function findChainBuoy(inst, role) {
  return inst.chainBuoys?.buoys?.find(b => b.chainTrampRole === role) ?? null
}

function syncOneChainEyePad(inst, state) {
  const { pad, role } = state
  const buoy = findChainBuoy(inst, role)
  const char = inst.heroInst?.character
  if (!buoy || inst.chainBuoys.hidden || isHeroRidingPredator(inst.shoreFallTwigs, char)) {
    state.capTopY = 0
    parkPad(char, pad)
    return
  }
  const eye = getChainBuoyEyePos(buoy, inst.chainBuoys.time ?? 0)
  state.x = eye.x
  state.capTopY = eye.y - 4
  noteFromAbove(state, char)
  const heroX = char?.pos?.x
  const footY = char ? char.pos.y + CHAIN_EYE_FOOT_DETECT_Y : 0
  const velY = char?.vel?.y ?? 0
  const canLand = char && canLandOn(state, char)
  const onCap = canLand && isHeroAtChainEyeCap(heroX, footY, state, char, pad)
  const bounceAir = inst.chainEyeBounceAir === role
  //
  // Never park the cap while the hero rises through the eye column from the
  // ground — only when he is on the pad, in post-bounce air, or descending
  // onto the cap from above.
  //
  const descendingOntoCap = canLand && shouldChainEyePadCatchHero(heroX, footY, velY, state)
  if (onCap || bounceAir || descendingOntoCap) {
    pad.pos.x = state.x
    pad.pos.y = state.capTopY
    return
  }
  parkPad(char, pad)
}

//
// Whether his feet have been over the cap since he last stood somewhere else.
//
function noteFromAbove(state, char) {
  if (!char?.pos) return
  if (char.isGrounded?.() && char.curPlatform?.() !== state.pad) state.isFromAbove = false
  else if (char.pos.y + CHAIN_EYE_FOOT_DETECT_Y <= state.capTopY) state.isFromAbove = true
}
//
// The short eye takes him only as he comes down on it from above, the others at any time.
//
function canLandOn(state, char) {
  if (state.role !== CHAIN_EYE_ROLE_BACK || char.curPlatform?.() === state.pad) return true
  return state.isFromAbove && (char.vel?.y ?? 0) >= 0
}
function shouldChainEyePadCatchHero(heroX, footY, velY, state) {
  if (heroX == null || !state?.capTopY) return false
  if (Math.abs(heroX - state.x) >= CHAIN_EYE_NEAR_X) return false
  if (velY < CHAIN_EYE_LAUNCH_MIN_VEL_Y) return false
  return footY >= state.capTopY - CHAIN_EYE_CAP_Y_SLACK &&
    footY <= state.capTopY + CHAIN_EYE_CAP_SNAP_BELOW
}

function isHeroAtChainEyeCap(heroX, footY, state, char, pad) {
  if (!state.capTopY) return false
  const yOk = footY >= state.capTopY - CHAIN_EYE_CAP_Y_SLACK &&
    footY <= state.capTopY + CHAIN_EYE_CAP_SNAP_BELOW
  if (!yOk) return false
  //
  // Standing anywhere on the invisible pad counts — the hero hitbox overhangs
  // the eye, so an X test narrower than pad-half + body-half leaves a dead edge.
  //
  if (pad && char?.curPlatform?.() === pad) return true
  return Math.abs(heroX - state.x) < CHAIN_EYE_CAP_STAND_HALF
}

function tryOneChainEyeBounce(inst, state, hero, char, heroX) {
  if (state.cooldown > 0) {
    state.cooldown -= inst.k.dt()
    return false
  }
  const footY = char.pos.y + CHAIN_EYE_FOOT_DETECT_Y
  if (!canLandOn(state, char) || !isHeroAtChainEyeCap(heroX, footY, state, char, state.pad)) return false
  if ((char.vel?.y ?? 0) < CHAIN_EYE_LAUNCH_MIN_VEL_Y) return false
  const launch = Math.round(CFG.game.jumpForce * CHAIN_EYE_TRAMP_BOOST_MULT)
  if (typeof char.jump === 'function') char.jump(launch)
  else char.vel.y = -launch
  char.vel.x = 0
  state.cooldown = CHAIN_EYE_TRAMP_COOLDOWN
  inst.chainEyeBounceAir = state.role
  hero.wasJumping = true
  hero.jumpPhase = 'jumping'
  hero.jumpCeilingBonk = false
  hero.postLandAirLock = 0
  hero.isSquashing = false
  hero.squashTimer = 0
  hero.canJump = false
  inst.sound && Sound.playJumpSound(inst.sound)
  return true
}

function parkPad(char, pad) {
  if (!pad) return
  const platform = char?.curPlatform?.()
  platform === pad && char.jump?.(1)
  pad.pos.x = PLATFORM_HIDE_X
  pad.pos.y = PLATFORM_HIDE_Y
}
//
// Closes stalk-eyes (and lets them huff) when the hero's feet first touch the
// cap.
//
function updateStalkEyeLandBlinks(inst) {
  const char = inst.heroInst?.character
  if (!char?.pos || !inst.chainBuoys || isHeroRidingPredator(inst.shoreFallTwigs, char)) return
  const heroX = char.pos.x
  const footY = char.pos.y + CHAIN_EYE_FOOT_DETECT_Y
  const time = inst.chainBuoys.time ?? 0
  const sound = inst.sound ?? null
  inst.chainEyeTramp.forEach(state => tryStalkEyeLandBlink(findChainBuoy(inst, state.role), state, heroX, footY, char, time, sound))
}
//
// On the first touch of the cap the eye shuts and huffs ("hmph").
//
function tryStalkEyeLandBlink(buoy, state, heroX, footY, char, time, sound) {
  if (!buoy) return
  const cap = buoyCapState(buoy, time)
  const onCap = canLandOn(state, char) && isHeroAtChainEyeCap(heroX, footY, cap, char, state.pad)
  const was = state.wasOnCap
  state.wasOnCap = onCap
  if (!onCap || was) return
  triggerBuoyLandBlink(buoy)
  sound && Sound.playStalkEyeHmph(sound)
}
function buoyCapState(buoy, time) {
  const eye = getChainBuoyEyePos(buoy, time)
  return { x: eye.x, capTopY: eye.y - 4 }
}
