import * as Hero from './hero.js'
import { forgetOncePerPage, get, set } from '../utils/progress.js'
import * as ThoughtBubble from './thought-bubble.js'
//
// The hero's dream — a level's hint at how it is passed: as he dozes off and
// his lids close (Hero.lidShare), in step with them, a thought bubble
// (thought-bubble.js) with the level's own picture (cfg.url: the forest's
// assets/forest/level_end.png, the cave's assets/cave0/level_start.png)
// swells up beside his head and bobs gently. He may wake and stir under it: it hides while he
// moves (as he stands still again it is back and his eyes shut at once: Hero.setDreams); it
// bursts into fireflies once he has jumped twice or left its place
// (ThoughtBubble.isLeft).
//
// It dreams up only SHOWS_MAX times in a level (counted in the saved
// progress under the level's section, SHOWS_KEY), and never while the caller says no (the forest: the
// hero on the left tree's branch). After a dream has burst the hero stays
// awake SHOW_GAP_SEC at the least (his doze timer does not run): only
// then, once he stands still again, he dozes off into the next one. Once
// it has dreamt them all, the hero no longer dozes off at all. All the
// dreams come back with every reload of the page, when the level is started over
// from the menu (that wipes its section's progress) and after
// AWAKE_RESET_SEC more in the level since the last one (that time is saved
// under AWAKE_KEY every AWAKE_SAVE_SEC, so deaths and the menu keep it).
//
const SPRITE_PREFIX = 'dream-bubble'
const GRAIN_SEED = 9310
const BUBBLE_W = 200
const SHOWS_MAX = 4
const SHOW_GAP_SEC = 10
const SHOWS_KEY = 'dreamShows'
const AWAKE_KEY = 'dreamAwakeSec'
const AWAKE_RESET_SEC = 30 * 60
const AWAKE_SAVE_SEC = 30

/**
 * Waits for a level's bubble picture (once per page).
 * @param {string} url - Its picture's URL
 * @returns {Promise<void>}
 */
export function load(url) {
  return ThoughtBubble.load(url, BUBBLE_W)
}

/**
 * Creates the dream bubble over a hero (its sprite baked once per live k;
 * nothing shows until load() has resolved).
 * @param {Object} cfg - Bubble configuration
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object|null} cfg.heroInst - Hero instance it dreams over (swap it on respawn)
 * @param {string} cfg.url - The level's bubble picture (loaded with load())
 * @param {string} cfg.section - The level's section in the saved progress (its dreams are counted under it)
 * @param {number} [cfg.z] - Draw z (the level puts it over what stands before the hero); default just over the hero
 * @returns {Object} Bubble inst
 */
export function create(cfg) {
  const { k, heroInst, z, url, section } = cfg
  const showsKey = `${section}.${SHOWS_KEY}`
  const awakeKey = `${section}.${AWAKE_KEY}`
  forgetOncePerPage(showsKey)
  forgetOncePerPage(awakeKey)
  return {
    heroInst,
    bubble: ThoughtBubble.create({ k, url, spritePrefix: `${SPRITE_PREFIX}-${section}`, grainSeed: GRAIN_SEED, width: BUBBLE_W, appearSec: Hero.DOZE_CLOSE_SEC, z }),
    showsKey,
    awakeKey,
    shows: get(showsKey, 0),
    awakeSec: get(awakeKey, 0),
    awakeSavedSec: 0,
    dreamedThisDoze: false,
    wasShown: false,
    gapT: 0
  }
}

/**
 * Shows the bubble as the hero's eyes close (if it still may), bursts
 * it into fireflies once he has left it, and drifts the fireflies.
 * @param {Object} inst - Bubble inst
 * @param {number} dt - Seconds since the last frame
 * @param {boolean} isAbout - False (he is dead, carried off, out of sight) bursts a bubble that shows and keeps the hero awake (his eyes stay open)
 * @param {boolean} [mayShow=isAbout] - False keeps a new bubble from showing here, and the hero awake
 * @param {boolean} [mayDoze=true] - False keeps the hero awake (his doze timer does not run)
 * @param {{left: number, top: number, right: number}|null} [view=null] - Visible world rect the bubble stays inside as he moves
 */
export function onUpdate(inst, dt, isAbout, mayShow = isAbout, mayDoze = true, view = null) {
  const shown = ThoughtBubble.isShown(inst.bubble)
  inst.gapT = inst.wasShown && !shown ? SHOW_GAP_SEC : Math.max(0, inst.gapT - dt)
  inst.wasShown = shown
  inst.shows >= SHOWS_MAX && !shown && tickAwake(inst, dt)
  Hero.setDozes(inst.heroInst, isAbout && (shown || (mayShow && mayDoze && inst.gapT <= 0 && inst.shows < SHOWS_MAX)))
  Hero.dozeShare(inst.heroInst) <= 0 && (inst.dreamedThisDoze = false)
  if (shown) {
    (!isAbout || ThoughtBubble.isLeft(inst.bubble, inst.heroInst)) && ThoughtBubble.burst(inst.bubble)
  } else if (isAbout && mayShow && Hero.lidShare(inst.heroInst) > 0 && !inst.dreamedThisDoze && inst.shows < SHOWS_MAX) {
    startDream(inst)
  }
  Hero.setDreams(inst.heroInst, ThoughtBubble.isShown(inst.bubble))
  ThoughtBubble.onUpdate(inst.bubble, dt, inst.heroInst, view)
}
//
// A new dream: counted for this run of the app.
//
function startDream(inst) {
  if (!ThoughtBubble.show(inst.bubble, inst.heroInst)) return
  inst.dreamedThisDoze = true
  inst.shows++
  set(inst.showsKey, inst.shows)
}
//
// Time in the level since the last dream: saved now and then; once it
// reaches AWAKE_RESET_SEC all the dreams come back.
//
function tickAwake(inst, dt) {
  inst.awakeSec += dt
  if (inst.awakeSec >= AWAKE_RESET_SEC) {
    inst.shows = 0
    inst.awakeSec = 0
    inst.awakeSavedSec = 0
    set(inst.showsKey, 0)
    set(inst.awakeKey, 0)
    return
  }
  inst.awakeSec - inst.awakeSavedSec >= AWAKE_SAVE_SEC && saveAwake(inst)
}
function saveAwake(inst) {
  inst.awakeSavedSec = inst.awakeSec
  set(inst.awakeKey, inst.awakeSec)
}
