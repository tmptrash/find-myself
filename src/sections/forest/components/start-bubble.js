import * as ThoughtBubble from '../../../components/thought-bubble.js'
import * as Locale from '../../../utils/locale.js'
import { forgetOncePerPage, get, set } from '../../../utils/progress.js'
import { loadPictureImage } from '../utils/forest-picture.js'
import * as StartCloud from '../utils/forest-start-cloud.js'
//
// The level's opening controls hint: a thought bubble with the hot keys
// (painted by forest-start-cloud.js, its letters by the player's language;
// thought-bubble.js) over the hero's head.
// The hero can move while it is up: it hides then, and is back where he stands still again — but it comes
// up no more than SHOWS_MOST times in all, whatever hid it (a step, a jump, a death, the menu): counted
// under SHOWS_KEY, anew when the page is reloaded or the level restarted. It bursts
// into fireflies when the player dismisses it (the level calls dismiss), once the hero
// has jumped twice (ThoughtBubble.isLeft), or after
// DURATION_SEC of standing under it: time enough to read it.
//
// It is BUBBLE_W world px wide — wider than the dream so its lettering reads —
// and not see-through at all (OPACITY), unlike the dreams.
//
const HEROES_URL = 'forest/compact/start_heroes.webp'
const SPRITE_PREFIX = 'forest0-start-bubble'
const GRAIN_SEED = 9320
const BUBBLE_W = 260
const OPACITY = 1
const DURATION_SEC = 8
const SHOWS_MOST = 2
const SHOWS_KEY = 'forest.introShows'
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
  forgetOncePerPage(SHOWS_KEY)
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
    shows: get(SHOWS_KEY, 0),
    isUp: false
  }
}

/**
 * Brings the bubble up over the hero.
 * @param {Object} inst - Start bubble inst
 * @returns {boolean} True if it shows (its picture is loaded, and it has not come up SHOWS_MOST times yet)
 */
export function show(inst) {
  if (inst.shows >= SHOWS_MOST) return false
  inst.age = 0
  return ThoughtBubble.show(inst.bubble, inst.heroInst)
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
 * over him anew, if it still may.
 * @param {Object} inst - Start bubble inst
 * @param {Object} heroInst - The new hero instance
 */
export function follow(inst, heroInst) {
  inst.heroInst = heroInst
  isActive(inst) && !show(inst) && dismiss(inst)
}

/**
 * Bursts the bubble once the hero has jumped under it or its time is up, and
 * runs its swell, bob and fireflies. Call once per frame.
 * @param {Object} inst - Start bubble inst
 * @param {number} dt - Seconds since the last frame
 * @param {{left: number, top: number, right: number}|null} view - Visible world rect the bubble stays inside
 */
export function onUpdate(inst, dt, view) {
  isActive(inst) && ThoughtBubble.isStanding(inst.heroInst) && (inst.age += dt)
  if (inst.age >= DURATION_SEC || ThoughtBubble.isLeft(inst.bubble, inst.heroInst, Infinity)) dismiss(inst)
  ThoughtBubble.onUpdate(inst.bubble, dt, inst.heroInst, view)
  countShows(inst)
}
//
// Come up from nothing, it is shown once more; gone from sight the last time it may show, it is gone for good.
//
function countShows(inst) {
  const wasUp = inst.isUp
  inst.isUp = ThoughtBubble.isSeen(inst.bubble)
  if (inst.isUp === wasUp) return
  inst.isUp && set(SHOWS_KEY, ++inst.shows)
  !inst.isUp && inst.shows >= SHOWS_MOST && dismiss(inst)
}
