import * as ThoughtBubble from '../../../components/thought-bubble.js'
import * as Locale from '../../../utils/locale.js'
import { loadPictureImage } from '../utils/forest-picture.js'
import * as StartCloud from '../utils/forest-start-cloud.js'
//
// The level's opening controls hint: a thought bubble with the hot keys
// (painted by forest-start-cloud.js, its letters by the player's language;
// thought-bubble.js) over the hero's head.
// The hero can move while it is up, and trying out what it tells never clears
// it: not a jump, not a step or two, nor anything that pushes or carries him.
// It bursts into fireflies when the player dismisses it (the level calls
// dismiss), once he has run DISMISS_DISTANCE px in all on his own legs, or
// after DURATION_SEC: time enough to read it.
//
// It is BUBBLE_W world px wide — wider than the dream so its lettering reads —
// and not see-through at all (OPACITY), unlike the dreams.
//
const HEROES_URL = 'forest/compact/start_heroes.webp'
const SPRITE_PREFIX = 'forest0-start-bubble'
const GRAIN_SEED = 9320
const BUBBLE_W = 260
const OPACITY = 1
const DISMISS_DISTANCE = 400
const DURATION_SEC = 8
let heroes = null

/**
 * Waits for the picture of the bubble's heroes (once per page).
 * @returns {Promise<void>}
 */
export async function load() {
  heroes ??= await loadPictureImage(HEROES_URL)
}

/**
 * Creates the controls bubble over a hero (hidden until show()).
 * @param {Object} cfg - Bubble configuration
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.heroInst - Hero instance it hangs over (swap it on respawn)
 * @param {number} [cfg.z] - Draw z
 * @returns {Object} Start bubble inst
 */
export function create(cfg) {
  const { k, heroInst, z } = cfg
  return {
    heroInst,
    bubble: ThoughtBubble.create({
      k,
      drawing: heroes && StartCloud.create(heroes),
      spritePrefix: `${SPRITE_PREFIX}-${Locale.language()}`,
      grainSeed: GRAIN_SEED,
      width: BUBBLE_W,
      opacity: OPACITY,
      z
    }),
    age: 0,
    walked: 0,
    lastX: null
  }
}

/**
 * Brings the bubble up over the hero.
 * @param {Object} inst - Start bubble inst
 * @returns {boolean} True if it shows (its picture is loaded)
 */
export function show(inst) {
  inst.age = 0
  inst.walked = 0
  inst.lastX = null
  return ThoughtBubble.show(inst.bubble)
}

/**
 * True while the bubble is up.
 * @param {Object} inst - Start bubble inst
 * @returns {boolean}
 */
export function isActive(inst) {
  return ThoughtBubble.isShown(inst.bubble)
}

/**
 * Bursts the bubble now (no-op when it is not up).
 * @param {Object} inst - Start bubble inst
 */
export function dismiss(inst) {
  ThoughtBubble.burst(inst.bubble)
}

/**
 * Hangs the bubble over the hero's new body after a death: up, it swells
 * over him anew.
 * @param {Object} inst - Start bubble inst
 * @param {Object} heroInst - The new hero instance
 */
export function follow(inst, heroInst) {
  inst.heroInst = heroInst
  isActive(inst) && show(inst)
}

/**
 * Bursts the bubble once the hero has run away with it or its time is up, and
 * runs its swell, bob and fireflies. Call once per frame.
 * @param {Object} inst - Start bubble inst
 * @param {number} dt - Seconds since the last frame
 * @param {{left: number, top: number, right: number}|null} view - Visible world rect the bubble stays inside
 */
export function onUpdate(inst, dt, view) {
  const pos = inst.heroInst?.character?.pos ?? null
  isActive(inst) && pos && wearOut(inst, dt, pos.x)
  ThoughtBubble.onUpdate(inst.bubble, dt, pos, view)
}
//
// Its time, and his way: only what he runs himself counts, to either side.
//
function wearOut(inst, dt, x) {
  inst.age += dt
  inst.heroInst.isRunning && inst.lastX !== null && (inst.walked += Math.abs(x - inst.lastX))
  inst.lastX = x
  if (inst.walked >= DISMISS_DISTANCE || inst.age >= DURATION_SEC) dismiss(inst)
}
