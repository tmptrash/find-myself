import { CFG } from '../cfg.js'
import { getRGB, bindStartGameKeys, onPhysicalKeyPress } from '../utils/helper.js'
import { pageHeight, topInset } from '../utils/page-size.js'
import * as CanvasBackdrop from '../utils/canvas-backdrop.js'
import * as Sound from '../utils/sound.js'
import * as NightSounds from '../utils/night-sounds.js'
import { goToMenuAfterAssets } from '../utils/lesson-assets.js'
import * as BootLoader from '../utils/boot-loader.js'
import * as BakeCache from '../utils/bake-cache.js'
import { loadPlayCode } from '../utils/play-code.js'
import { holdPictureWork, releasePictureWork } from '../sections/forest/utils/forest-picture.js'
import * as NoMouse from '../utils/no-mouse.js'
import * as Fullscreen from '../utils/fullscreen.js'
import { registerEngineTeardown } from '../utils/engine-teardown.js'
import { getActiveSceneName } from '../utils/engine-switch.js'
import { unloadSprite } from '../utils/sprite-unload.js'
import * as DiscMesh from '../utils/disc-mesh.js'
import * as InkAtlas from '../utils/ink-atlas.js'
import * as HeroGesture from '../utils/hero-gesture.js'
import { TURN_LOUD } from '../utils/hero-foot-fx.js'
import { loadHeroSprites, loadHeroGlances, HERO_SPRITE_PREFIX, HERO_FEET_OFFSET_Y, heroLookSpriteName, heroWinkSpriteName, createRunLegs, drawRunningHero, createStandLegs, drawStandingHero } from '../components/hero.js'
import * as Locale from '../utils/locale.js'
import * as TextLine from '../utils/text-line.js'
import { isTouchDevice } from '../utils/touch-input.js'
import * as Scenery from '../utils/ready-scenery.js'
import * as ReadyRest from '../utils/ready-rest.js'
import { createDeepFireflies, createStrewnMidges, setMidgesCalm, updateForestMidges } from '../sections/forest/utils/forest-fireflies.js'
import { drawForestFilmGrainWorldPatch } from '../sections/forest/utils/forest-parallax-grain.js'
import * as EyeHud from '../utils/eye-hud.js'
import * as ReadyBirds from '../components/ready-birds.js'
import * as ReadyFrontBird from '../components/ready-front-bird.js'
import * as ReadyNewt from '../components/ready-newt.js'
import * as ReadyTitle from '../components/ready-title.js'
import * as LanguageSwitch from '../components/language-switch.js'
import { settledWithin, FONT_WAIT_MS } from '../utils/settled-within.js'

//
// Hint flicker — pinned at the very bottom of the screen so the
// "press Space" callout sits below the description block, with the
// title and monster occupying the upper half of the canvas.
//
const HINT_FLICKER_DURATION = 1.2
const HINT_MIN_OPACITY = 0.4
const HINT_MAX_OPACITY = 0.75
const HINT_FONT_SIZE = 20
//
// The scene's lettering is the game's JetBrains Mono: the caption in its
// bold cut (CAPTION_FONT), the hint in the regular one (the title is a
// picture: ReadyTitle).
//
const CAPTION_FONT = `${CFG.visual.fonts.boldFull}, ${CFG.visual.fonts.regularFull}`
//
// The soil's corners darkened (VIGNETTE_ALPHA, from VIGNETTE_FROM of the half
// diagonal).
//
const VIGNETTE_ALPHA = 0.55
const VIGNETTE_FROM = 0.45
const HALF_SHARE = 0.5
//
// The hint: the keys on desktop; phones and tablets have none to press, a tap
// anywhere starts the game. No wider than HINT_MOST of the view. After the
// keys that start it, HINT_GAP on, stand the arrow keys that change the
// language — held in the order they have on the keyboard (HINT_ARROWS: a
// left-to-right run) in a language written from the right too.
//
const HINT_KEYS = 'start'
const HINT_TAP = 'tapStart'
const HINT_LANGUAGE = 'changeLanguage'
const HINT_ARROWS = '\u2066← →\u2069'
const HINT_GAP = '    '
const HINT_MOST = 0.94
const HINT_SHADOW = '#000000'
//
// The loader stays up till the built screen has been drawn SHOWN_FRAMES
// times; its bar then runs out to LOADER_DONE_PCT.
//
const SHOWN_FRAMES = 2
const LOADER_DONE_PCT = 100
//
// Fixed pixel margin from the bottom edge (matches the moon's fixed-margin
// corner anchoring) so the hint sits the same distance off the bottom at
// any resolution. Recomputed by recomputeReadyLayout() from the laid-out
// view height (VIEW_H) — every `let` below this comment is resolution-derived and
// updated the same way, mirroring Forest's recomputeForestScreenLayout pattern.
//
const HINT_BOTTOM_MARGIN = 35
let HINT_Y = CFG.visual.screen.height - HINT_BOTTOM_MARGIN
//
// The title flickers softly: TITLE_FLICKER_MIN..MAX of its light at
// TITLE_FLICKER_SPEED rad/s.
//
const TITLE_FLICKER_SPEED = 1.5
const TITLE_FLICKER_MIN = 0.85
const TITLE_FLICKER_MAX = 1.0
//
// Layout z-layers. Background pieces (clouds, stars, fireflies)
// stack between the baked scenery and the foreground
// illustration; foreground UI (text, title, spiders, hint) sits on
// top of everything. The baked scenery (the forest's two sides, the soil,
// the moss) stands over the sky and its stars, see-through where the open
// sky is.
//
const Z_SCENERY = CFG.visual.zIndex.background + 4
//
// The static background: the scenery (ready-scenery.js) and the night sky
// under it, a baked full-screen picture each.
//
const READY_STATIC_SPRITE = 'ready-static-bg'
const READY_SKY_SPRITE = 'ready-sky'
//
// The boulders on their own sprite, in front of the hero and the newt
// (they pass behind them).
//
const READY_STONES_SPRITE = 'ready-front-stones'
//
// The sky, the scenery, the front stones and the ground line are kept
// between visits (READY_BAKE_SCOPE, bake-cache.js), named by the bake's
// size (readyBakeNames): kept, the scenery's pictures are not loaded.
//
const READY_BAKE_SCOPE = 'ready'
const READY_SCREEN_SPRITES = [READY_STATIC_SPRITE, READY_SKY_SPRITE, READY_STONES_SPRITE]
const READY_TEXT_RIM = 7
const READY_TEXT_RIM_INK = 'rgba(0, 0, 0, 0.55)'
//
// Full-screen sprites live in a texture atlas: linear sampling at the very
// edge rows pulls in neighbour texels, which reads as thin horizontal lines
// at the top/bottom of the canvas. Drawing the sprite overscanned by one
// pixel pushes those edge rows off-screen.
//
const READY_BG_EDGE_OVERSCAN = 1
//
// The sky lies over the plain background plane, its stars over it and under
// the scenery.
//
const Z_SKY = CFG.visual.zIndex.background + 1
const Z_STARS = CFG.visual.zIndex.background + 2
const Z_FIREFLIES = CFG.visual.zIndex.background + 7
const Z_ILLUSTRATION = CFG.visual.zIndex.background + 6
const Z_TITLE = 15
//
// The blind newt on the ground: over the backdrop, behind the eye (it
// floats over the ground the newt runs along) and the hero. Over it the
// veil the scene goes out under (drawDepartureVeil); over that the
// description, which stays.
//
const Z_DEEP_FIREFLIES = [Z_SCENERY + 0.03, Z_SCENERY + 0.02]
const Z_BIRDS = Z_SCENERY + 0.05
const Z_RESTING = Z_SCENERY + 0.1
const Z_NEWT = Z_SCENERY + 0.2
const Z_VEIL = Z_SCENERY + 0.3
const Z_DESCRIPTION = Z_SCENERY + 0.5
const Z_SPIDER = 50
const Z_FRONT_STONES = Z_SPIDER + 1
const Z_FRONT_RESTING = Z_FRONT_STONES + 0.1
const Z_FRONT_BIRD = Z_FRONT_RESTING + 0.1
const Z_HINT = 100
const Z_FILM_GRAIN = Z_HINT + 5
//
// Left for the menu, one more frame is drawn and taken for the loader's
// backdrop (BootLoader.setLeaveBackdrop) once it is through, then the
// scene goes: drawn last (Z_LEAVE_SNAP), it asks for that after the frame.
//
const Z_LEAVE_SNAP = Z_FILM_GRAIN + 1
//
// Blinking stars (over the sky, behind the scenery). Each star is a
// tiny dot whose alpha (and, for the largest ones, a faint 4-point cross
// flare) is modulated by `sin(time * freq + phase)` so the field reads
// as a slow shimmering night sky rather than fixed dots. Configuration
// constants below stay declarative so the scene file keeps no per-star
// state of its own — the field is generated once on scene enter.
//
const STAR_COUNT_SMALL = 38
const STAR_COUNT_LARGE = 7
const STAR_RADIUS_SMALL_MIN = 0.9
const STAR_RADIUS_SMALL_RANGE = 1.3
const STAR_RADIUS_LARGE_MIN = 1.6
const STAR_RADIUS_LARGE_RANGE = 1.4
const STAR_TWINKLE_FREQ_MIN = 0.5
const STAR_TWINKLE_FREQ_RANGE = 2.4
const STAR_BASE_ALPHA_MIN = 0.35
const STAR_BASE_ALPHA_RANGE = 0.45
const STAR_WHITE = { r: 255, g: 255, b: 255 }
//
// The part of the screen the stars are strewn over (shares of its size).
//
const STAR_AREA = { x: 0.03, y: 0.05, w: 0.94, h: 0.5 }
//
// The forest's own fireflies (forest-fireflies.js) over the whole height of the screen — the sky, the
// trees and the dark ground band under them — FIREFLY_EDGE_INSET px clear
// of its edges. They rest on the big trees, the boulders, the flowers and the grass, the title and the eye (firefly-perch.js),
// till the hero leaves and the forest goes dark.
// More of them fly farther back (DEEP_FIREFLIES: before the near trees, before the middle ones), the farther the
// smaller, the fainter and the more of those trees' own blue (cfg `ready.birdAir`), DEEP_OVER_GROUND px clear of the ground.
//
const FIREFLY_COUNT = 40
const FIREFLY_EDGE_INSET = 80
const DEEP_FIREFLIES = [{ count: 13, size: 0.72, light: 0.6, share: 0.5 }, { count: 13, size: 0.5, light: 0.42, share: 0.7 }]
const DEEP_OVER_GROUND = 40
const DEEP_EDGE_INSET = 12
let FIREFLY_MIN_Y = FIREFLY_EDGE_INSET
let FIREFLY_MAX_Y = CFG.visual.screen.height - FIREFLY_EDGE_INSET
let FIREFLY_MIN_X = FIREFLY_EDGE_INSET
let FIREFLY_MAX_X = CFG.visual.screen.width - FIREFLY_EDGE_INSET
//
// The night's sounds (night-sounds.js): the crickets sing on all along;
// an owl calls far off now and then — first OWL_FIRST..+RANGE s in, then
// every OWL_INTERVAL_MIN..+RANGE s.
//
const OWL_INTERVAL_MIN = 14.0
const OWL_INTERVAL_RANGE = 18.0
const OWL_FIRST = 4
const OWL_FIRST_RANGE = 6
//
// Left for the menu, the night goes on sounding under the loader: its
// crickets and owls kept on a page timer (CARRY_TICK_MS a step — the scene
// and even its engine may be gone meanwhile) till the loader goes, or the
// menu shows with none — and never on into a level (a scene named
// LESSON_PREFIX…: one asked for from the menu under that loader).
//
const CARRY_TICK_MS = 100
const LESSON_PREFIX = 'lesson-'
const MS = 1000
//
// Central illustration: the forest's watching eye (EyeHud), LIFE_HEIGHT px
// tall (its width follows its picture: set in recomputeReadyLayout),
// centred on the horizon — its picture's bottom LIFE_Y_SINK px under the
// ground line (the see-through margin under its roots' tips), the whole
// eye lifted LIFE_RAISE px off it, hovering over the ground; on a desktop
// by LIFE_RAISE_MORE of the view's height more, as far as the title over it
// keeps its full size (raiseEye). The loader stands on it: a change of
// LIFE_HEIGHT or of the view's scale (READY_VIEW_H) goes
// into index.html's --loader-side and --loader-lift too.
//
const LIFE_HEIGHT = 287
let LIFE_WIDTH = LIFE_HEIGHT
let LIFE_X = Math.round(CFG.visual.screen.width / 2 - LIFE_WIDTH / 2)
const LIFE_Y_SINK = 4
const LIFE_RAISE = 74
const LIFE_RAISE_MORE = 0.04
let LIFE_Y = Scenery.GROUND_Y - LIFE_HEIGHT + LIFE_Y_SINK - LIFE_RAISE
const LIFE_OPACITY = 1.0
//
// The hero sprite canvas (96×96) has ~12 px of empty padding below
// the legs, so when the sprite is drawn with its BOTTOM at HERO_Y the
// visible feet end above HERO_Y at the illustration display scale.
// Push HERO_Y down by that padding so the hero's actual feet land
// ON the black horizon strip rather than floating above it.
//
const HERO_FEET_PADDING = 17
//
// Lone hero rendered at its native 96px bake resolution (1:1 pixel scale).
// It stands on the ground line HERO_WATCH_GAP_X right of the centre eye
// (HERO_CHAR_WIDTH is the hero's body width).
//
const HERO_N_SPRITE_SIZE = 96
const HERO_WATCH_GAP_X = 40
const HERO_CHAR_WIDTH = 30
//
// The hero and the newt are drawn READY_CREATURE_SCALE times their own size
// on this screen (they looked small beside the eye), and bigger still on a
// desktop taller than CREATURE_VIEW_H px, as the forest is there, by up to
// CREATURE_GROWN, and on a phone, where the whole scene is scaled down to the
// screen (VIEW_SCALE), by up to PHONE_GROWN held on its side and PHONE_GROWN_UPRIGHT
// held upright (little room there); a tablet, scaled down little, hardly changes
// (creatureScale, set as the scene starts): the hero scaled about the ground
// under him, his steps and pace grown with him (his feet never slide); the newt
// in a world of its own px (ReadyNewt cfg.scale).
//
const READY_CREATURE_SCALE = 1.5
const CREATURE_VIEW_H = 1080
const CREATURE_GROWN = 1.25
const PHONE_GROWN = 1.6
const PHONE_GROWN_UPRIGHT = 1.3
let creatureScale = READY_CREATURE_SCALE
//
// Height of the hero's eyes in its 96 px sprite (the watch aims from there).
//
const HERO_EYE_CANVAS_Y = 28
//
// Departure sequence. The hero watches the eye until the input has rested
// for HERO_N_MOUSE_STILL_DELAY seconds, then walks off-screen right in short
// bursts (a RANDOM 4–8 steps each, then a stop) — a key or a mouse movement while
// it walks freezes it for a while in the very step it is in (see FREEZE), one
// while it stands between two bursts puts it in a closed-eyes idle until the input
// rests again.
// The scene stays whole till it turns back at the right margin to look at
// the eye: then everything but the eye, the title and the fireflies goes out
// slowly, over DEPART_FADE_TIME s (see updateReadyDepartureFade), the words and the newt
// with it (its feet unheard once less than NEWT_HEARD of the scene is left).
//
const HERO_N_MOUSE_STILL_DELAY = 10
const DEPART_FADE_TIME = 4.5
const NEWT_HEARD = 0.5
const HERO_N_RUN_SPEED = 42
const HERO_N_RUN_FRAME_TIME = 0.09
const HERO_N_RUN_FRAME_COUNT = 8
const HERO_N_RUN_STEPS_MIN = 4
const HERO_N_RUN_STEPS_RANGE = 5
//
// Passed as the "current level" to Sound.playStepSound so it takes the same
// branch as an actual ground step in the forest level — no real scene change,
// just routing into the same procedural ground-footstep sound.
//
const HERO_N_STEP_SOUND_LEVEL = 'lesson-forest.0'
//
// The 8-frame run cycle contains TWO foot contacts, so one visible step
// lasts half a full sprite cycle.
//
const HERO_N_STEP_DURATION = HERO_N_RUN_FRAME_TIME * HERO_N_RUN_FRAME_COUNT / 2
const HERO_N_RUN_PAUSE = 4
//
// Interrupted while it walks, the hero stops in that step for FREEZE.still s, then,
// side on as he is, takes his pupil over to the player (in FREEZE.eyes s), looks at him for
// FREEZE.look s, takes it back likewise, stands FREEZE.wait s more and walks on from
// that step.
//
const FREEZE = { still: 1, eyes: 0.18, look: 3, wait: 3 }
const FREEZE_BACK_AT = FREEZE.still + FREEZE.eyes + FREEZE.look
const FREEZE_SEC = FREEZE_BACK_AT + FREEZE.eyes + FREEZE.wait
//
// Wake-up sequence after an idle interruption: the hero first opens ONE eye
// and glances left/right with the pupil for a few seconds, then opens the
// second eye briefly, and only then resumes running.
//
const HERO_N_WAKE_ONE_EYE_DURATION = 3
const HERO_N_WAKE_BOTH_EYES_DURATION = 1
//
// After hero-n disappears past the right screen edge the scene waits this
// long and then switches to the menu on its own.
//
const HERO_N_GONE_MENU_DELAY = 2
const HERO_N_WAKE_PUPIL_FREQ = 0.7
//
// Final beat: he stops this far from the right edge, turns side on to the
// centre eye by small steps, as the levels have him look up at something
// (hero-gesture.js), looks at it, turns back likewise and walks off-screen.
//
const HERO_N_LOOK_LEFT_TRIGGER_MARGIN = 80
const HERO_N_LOOK_LEFT_DURATION = 10
const EYE_LOOK = { up: true }
//
// Before he walks off right he turns that way by small steps likewise.
//
const WAY_LOOK = { ahead: true }
//
// Now drawn at the native 96px bake resolution (see HERO_N_SPRITE_SIZE),
// the same scale as the central illustration hero, so the lone hero
// reuses its HERO_FEET_PADDING for the same feet-on-the-ground-line fix.
// Lifted an extra few pixels above that so it stands a bit clear of the
// ground line while walking/standing on it.
//
const HERO_N_GROUND_LIFT_PX = 3
let HERO_N_GROUND_CENTER_Y = Scenery.GROUND_Y + HERO_FEET_PADDING - HERO_N_SPRITE_SIZE / 2 - HERO_N_GROUND_LIFT_PX
//
// Centered description layout. All narrative + section labels live in
// a single centred block placed BELOW the black horizon strip so the
// upper half of the canvas stays clean for the hint, title and the
// monster + hero illustration. Each text line uses anchor 'center'
// pinned at the canvas centre column.
//
let CENTER_X = Math.round(CFG.visual.screen.width / 2)
let TITLE_TEXT_X = CENTER_X
//
// The title stands in the sky over the eye: from the screen's top (under a
// phone's status bar or notch, the screen's top inset: an iPhone's
// home-screen app draws the page under them) down to TITLE_EYE_GAP px over
// the eye, the room left over it shared above and under it, but no less
// than TITLE_MARGIN_LEAST px and no more than TITLE_MARGIN_MOST px over it.
// Where it does not fit so (a short screen), it is drawn smaller
// (TITLE_SIZE of its full size: ReadyTitle.ABOVE, BELOW).
//
const TITLE_EYE_GAP = 12
const TITLE_MARGIN_LEAST = 12
const TITLE_MARGIN_MOST = 64
let TITLE_TEXT_Y = TITLE_MARGIN_MOST + ReadyTitle.ABOVE
let TITLE_SIZE = 1
//
// Description block geometry. Three-line narrative block vertically
// centred between the horizon line and the bottom hint.
//
const READY_DESC_LINES = ['fear1', 'fear2', 'fear3']
//
// The caption's first line runs CAPTION_FIRST_LINE px under its block's top;
// it is set smaller where its longest line is past CAPTION_MOST of the view.
// The roots fade and no stone lies under it, the language switch and the
// hint: CAPTION_ROOM_W, SWITCH_ROOM_W and HINT_ROOM_W px across (on touch
// devices, its words fewer, HINT_ROOM_W_TOUCH), about what they take in most
// languages (the picture is one for all: they change over it), the switch
// and the hint HINT_H px tall each.
//
const CAPTION_FIRST_LINE = 40
const CAPTION_MOST = 0.94
const CAPTION_ROOM_W = 720
const SWITCH_ROOM_W = 460
const HINT_ROOM_W = 780
const HINT_ROOM_W_TOUCH = 460
const HINT_H = 50
//
// The language switch stands between the caption and the hint, SWITCH_SINK px
// under the middle between their lines (the caption's letters are bigger).
// Its name is bigger on touch devices, where the whole view is drawn small;
// a press takes it as tall as the gap lets, SWITCH_PRESS_MOST px at the most.
//
const SWITCH_SINK = 4
const SWITCH_SIZE = 22
const SWITCH_SIZE_TOUCH = 28
const SWITCH_PRESS_MOST = 120
const SWITCH_KEYS = [['ArrowLeft', -1], ['KeyA', -1], ['ArrowRight', 1], ['KeyD', 1]]
const BLOCK_LINE_COUNT = 5
const TEXT_FONT_SIZE = 36
const TEXT_LINE_HEIGHT = 50
//
// Actual rendered block height: two inter-line gaps + one font height.
// Using font height (not line-height) for the last line gives the true
// visual bottom so the formula creates equal top/bottom gaps; the block
// stands DESCRIPTION_SINK px lower than that.
//
const DESCRIPTION_SINK = 11
const BLOCK_HEIGHT = (BLOCK_LINE_COUNT - 1) * TEXT_LINE_HEIGHT + TEXT_FONT_SIZE
let AVAILABLE_H = HINT_Y - Scenery.GROUND_Y
let DESCRIPTION_START_Y = Math.round(Scenery.GROUND_Y + (AVAILABLE_H - BLOCK_HEIGHT) / 2) + DESCRIPTION_SINK
//
// Short views (a phone in landscape shows ~560 world px top to bottom): the
// scene is laid out in a view READY_VIEW_H world px tall (as on a desktop
// window) and the whole scene tree is scaled down to the screen (the tree
// root's scale, so screen-fixed pieces shrink too) — everything fits, at the
// screen's full resolution. Narrow views (a phone held upright) are laid out
// at least READY_VIEW_MIN_W wide the same way, so the title and the
// description lines fit across. VIEW_W / VIEW_H are the laid-out view.
//
const READY_COMPACT_MAX_H = 700
const READY_VIEW_H = 900
const READY_VIEW_MIN_W = 820
let VIEW_SCALE = 1
let VIEW_W = CFG.visual.screen.width
let VIEW_H = CFG.visual.screen.height
//
// Narrative body copy — cool teal-gray (ready.text) on the deep teal frame.
//
/**
 * Recomputes every resolution-derived ready-scene layout value from the
 * live kaplay viewport. Must run before Scenery.GROUND_Y
 * is read, and before any of the sprite baking / field creation calls
 * below it — mirrors Forest's recomputeForestScreenLayout() pattern, since
 * "ready" now shares the native-resolution engine with menu/Forest/touch
 * lesson 0 (see engine-switch.js) instead of a fixed 1920x1080 canvas.
 * @param {Object} k - Kaplay inst
 */
function recomputeReadyLayout(k) {
  const shortScale = k.height() < READY_COMPACT_MAX_H ? k.height() / READY_VIEW_H : 1
  VIEW_SCALE = Math.min(shortScale, k.width() / READY_VIEW_MIN_W, 1)
  VIEW_W = Math.round(k.width() / VIEW_SCALE)
  VIEW_H = Math.round(k.height() / VIEW_SCALE)
  const phoneGrown = VIEW_H > VIEW_W ? PHONE_GROWN_UPRIGHT : PHONE_GROWN
  creatureScale = READY_CREATURE_SCALE * (isTouchDevice()
    ? Math.min(phoneGrown, 1 / VIEW_SCALE)
    : Math.min(CREATURE_GROWN, Math.max(1, VIEW_H / CREATURE_VIEW_H)))
  Scenery.recomputeLayout(VIEW_W, VIEW_H)
  HINT_Y = VIEW_H - HINT_BOTTOM_MARGIN
  FIREFLY_MIN_Y = FIREFLY_EDGE_INSET
  FIREFLY_MAX_Y = VIEW_H - FIREFLY_EDGE_INSET
  FIREFLY_MIN_X = FIREFLY_EDGE_INSET
  FIREFLY_MAX_X = VIEW_W - FIREFLY_EDGE_INSET
  LIFE_WIDTH = EyeHud.widthAt(LIFE_HEIGHT)
  LIFE_X = Math.round(VIEW_W / 2 - LIFE_WIDTH / 2)
  LIFE_Y = Scenery.GROUND_Y - LIFE_HEIGHT + LIFE_Y_SINK - LIFE_RAISE
  HERO_N_GROUND_CENTER_Y = Scenery.GROUND_Y + HERO_FEET_PADDING - HERO_N_SPRITE_SIZE / 2 - HERO_N_GROUND_LIFT_PX
  CENTER_X = Math.round(VIEW_W / 2)
  TITLE_TEXT_X = CENTER_X
  const inset = topInset() * k.height() / pageHeight() / VIEW_SCALE
  isTouchDevice() || raiseEye(inset)
  placeTitle(inset)
  AVAILABLE_H = HINT_Y - Scenery.GROUND_Y
  DESCRIPTION_START_Y = Math.round(Scenery.GROUND_Y + (AVAILABLE_H - BLOCK_HEIGHT) / 2) + DESCRIPTION_SINK
}
//
// Lifts the eye higher, but never so high that the title would shrink.
//
function raiseEye(inset) {
  const least = inset + TITLE_MARGIN_LEAST * 2 + ReadyTitle.ABOVE + ReadyTitle.BELOW + TITLE_EYE_GAP
  LIFE_Y -= Math.round(Math.max(0, Math.min(VIEW_H * LIFE_RAISE_MORE, LIFE_Y - least)))
}
//
// Places the title in the sky over the eye, below the screen's top inset
// (view px): see TITLE_EYE_GAP.
//
function placeTitle(inset) {
  const space = LIFE_Y - TITLE_EYE_GAP - inset
  const full = ReadyTitle.ABOVE + ReadyTitle.BELOW
  TITLE_SIZE = Math.min(1, (space - TITLE_MARGIN_LEAST - TITLE_MARGIN_LEAST) / full)
  const margin = Math.min(TITLE_MARGIN_MOST, Math.max(TITLE_MARGIN_LEAST, (space - full * TITLE_SIZE) * HALF_SHARE))
  TITLE_TEXT_Y = inset + margin + ReadyTitle.ABOVE * TITLE_SIZE
}
//
// Scales the whole scene tree to the screen (see READY_VIEW_H); back to 1:1
// when the scene is left (menu and the levels share this engine). The root
// gets a scale component, set through its setter: that marks the root's
// transform stale, so the engine rebuilds it with the scale (a matrix written
// by hand is overwritten by the next rebuild).
//
function applyReadyViewScale(k) {
  if (VIEW_SCALE === 1) return
  setTreeRootScale(k, VIEW_SCALE)
  k.onSceneLeave(() => setTreeRootScale(k, 1))
}
//
// The overscan in view px: a whole screen pixel past each edge however far
// the scene is scaled down (a fixed view px would shrink below one there).
//
function edgeOverscan() {
  return Math.ceil(READY_BG_EDGE_OVERSCAN / VIEW_SCALE)
}
function setTreeRootScale(k, scale) {
  const root = k.getTreeRoot()
  root.scale === undefined && root.use(k.scale(1))
  root.scale = k.vec2(scale, scale)
}

export function sceneReady(k) {
  k.scene('ready', () => {
    const entry = { left: false, stopInput: null, stopNewt: null }
    //
    // A fullscreen resize can replace the engine without a scene leave.
    // Release the page controls and the newt's footfalls in either case,
    // and let the held pictures go (showReadyScreen holds them while this
    // screen shows): a hold left on by an engine gone kept the next ready
    // screen's own title picture waiting for good — after a rotation or a
    // fullscreen change the loader went and nothing was ever built.
    //
    const leave = () => {
      entry.left = true
      entry.stopInput?.()
      entry.stopNewt?.()
      entry.stopNight?.()
      Fullscreen.setBackVisible(true)
      Fullscreen.setFullscreenShare(1)
      releasePictureWork()
    }
    k.onSceneLeave(leave)
    registerEngineTeardown(leave)
    return build(entry).catch(error => {
      if (!entry.left) BootLoader.showStartupError(error)
    })
  })
  async function build(entry) {
    //
    // Ready shares the native-resolution engine with menu, Forest and
    // Cave — recompute the whole baked-background + layout state
    // from the live window size before anything below reads it.
    //
    recomputeReadyLayout(k)
    applyReadyViewScale(k)
    //
    // The screen is built after waits (fonts, pictures). Left meanwhile — a
    // resize rebooted the engine into this scene while a tap's way out of
    // the last one went on into the menu — nothing more of it is built: it
    // was built into the menu instead (the title over its backdrop, the
    // back button hidden there). Ready is the first screen: Back would
    // lead nowhere, so it goes at once, not after the waits.
    //
    Fullscreen.setBackVisible(false)
    //
    // Wait for @font-face fonts to finish loading before any canvas text
    // sampling — FONT_WAIT_MS at the most: a stalled font request never
    // keeps the loader up.
    //
    if (document.fonts && document.fonts.ready) {
      try { await settledWithin(document.fonts.ready, FONT_WAIT_MS) } catch {}
    }
    if (entry.left) return
    //
    // The scenery's pictures (unless the background made of them is kept),
    // the newt's sheet and the title's picture.
    //
    await BakeCache.open(READY_BAKE_SCOPE)
    const kept = Object.values(readyBakeNames()).every(name => BakeCache.has(READY_BAKE_SCOPE, name))
    await Promise.all([kept ? null : Scenery.load(), ReadyNewt.load(), ReadyTitle.load(k), ReadyBirds.load()])
    await BootLoader.yieldForGpu(1)
    if (entry.left) return
    //
    // Hero frames (shared by every hero; a no-op once baked on this k)
    //
    loadHeroSprites(k)
    loadHeroGlances(k)
    CanvasBackdrop.applyCanvasBackdrop(k, skyTop())
    k.onSceneLeave(() => CanvasBackdrop.clearCanvasBackdrop(k))
    const centerX = VIEW_W / 2
    const sound = Sound.create()
    Sound.startAudioContext(sound)
    Sound.setEar(sound, { x: centerX, y: VIEW_H / 2 }, { left: 0, top: 0, right: VIEW_W, bottom: VIEW_H })
    const onFlap = (x, y, loud) => Sound.playBirdFlap(sound, Sound.heard(sound, x, y, CFG.audio.hear.wings) * loud * spiderState.departureFade, x)
    const spiderState = {
      timer: 0,
      titleFlicker: 1,
      departureFade: 1
    }
    //
    // The static background, baked once into full-screen sprites, and the
    // sky under it.
    //
    const title = ReadyTitle.create({ k, size: TITLE_SIZE })
    const { ground, rests, perches, covers, stones } = buildReadyStaticSprite(k)
    k.add([k.pos(0, 0), k.z(Z_SKY), { draw() { spiderState.departureFade > 0 && onDrawBg(k, READY_SKY_SPRITE, Scenery.skyShare()) } }])
    k.add([k.pos(0, 0), k.z(Z_SCENERY), { draw() { spiderState.departureFade > 0 && onDrawBg(k, READY_STATIC_SPRITE, 1) } }])
    k.add([k.pos(0, 0), k.z(Z_FRONT_STONES), { draw() { onDrawStones(stones, spiderState.departureFade) } }])
    //
    // Twinkling star field over the sky.
    //
    const starField = createStarField()
    const starDiscs = DiscMesh.create(k)
    k.add([k.pos(0, 0), k.z(Z_STARS), { draw() { spiderState.departureFade > 0 && drawStarField(k, starField, starDiscs) } }])
    //
    // Wandering fireflies over the whole screen (see FIREFLY_COUNT).
    //
    const fireflies = createStrewnMidges(k, { minX: FIREFLY_MIN_X, maxX: FIREFLY_MAX_X, minY: FIREFLY_MIN_Y, maxY: FIREFLY_MAX_Y }, FIREFLY_COUNT, Z_FIREFLIES, { spots: [...rests.spots, ReadyTitle.rests(title, TITLE_TEXT_X, TITLE_TEXT_Y), EyeHud.rests(LIFE_X, LIFE_Y, LIFE_HEIGHT)], z: Z_RESTING, frontZ: Z_FRONT_RESTING })
    const deepFireflies = createReadyDeepFireflies(k, covers)
    k.onUpdate(() => updateFireflies(k, fireflies, deepFireflies, spiderState))
    //
    // The green birds on the trees behind.
    //
    const birds = ReadyBirds.create({ k, perches, scale: Scenery.size(), z: Z_BIRDS, w: VIEW_W, onFlap })
    k.onUpdate(() => ReadyBirds.onUpdate(birds, k.dt(), spiderState.departureFade > 0))
    //
    // The night's sounds — the crickets and the owl (see OWL_INTERVAL_MIN).
    // Silent until the first user gesture unlocks the audio context (web
    // audio policy).
    //
    const ambient = {
      sound,
      night: NightSounds.create(sound),
      owlTimer: OWL_FIRST + Math.random() * OWL_FIRST_RANGE,
      carry: null,
      dropWatch: null
    }
    k.onUpdate(() => onUpdateAmbientSounds(k, ambient))
    //
    // Left any other way than for the menu (whose loader the night goes on
    // sounding under: carryAmbient), its crickets stop with the scene.
    //
    entry.stopNight = () => ambient.carry || NightSounds.stop(ambient.night)
    //
    // Central illustration: the watching eye — its sprite as big as it is
    // drawn here, off the GPU again with the scene.
    //
    EyeHud.load(k, LIFE_HEIGHT)
    BootLoader.standEye(k.canvas, eyeOnScreen())
    k.onSceneLeave(() => EyeHud.unload(k))
    const readyEyeState = { eye: EyeHud.create(k, LIFE_HEIGHT), hero: null, leave: null }
    k.add([k.pos(0, 0), k.z(Z_ILLUSTRATION), { draw() { onDrawIllustration(k, readyEyeState) } }])
    //
    // Hint text — the keys on desktop, a tap anywhere on touch devices.
    //
    const hint = TextLine.create({ k, text: hintText(), x: centerX, y: HINT_Y, size: HINT_FONT_SIZE, font: CFG.visual.fonts.regularFull, color: CFG.visual.colors.ready.hint, shadowColor: HINT_SHADOW, z: Z_HINT, most: VIEW_W * HINT_MOST, scale: VIEW_SCALE })
    const caption = createCaption(k)
    const languages = LanguageSwitch.create({
      k,
      x: centerX,
      y: switchY(),
      z: Z_HINT,
      size: isTouchDevice() ? SWITCH_SIZE_TOUCH : SWITCH_SIZE,
      pressH: Math.min(SWITCH_PRESS_MOST, HINT_Y - captionLineY(READY_DESC_LINES.length - 1) - HINT_FONT_SIZE),
      shadowColor: HINT_SHADOW,
      scale: VIEW_SCALE,
      onSwitch: () => entry.left || sayAnew(caption, hint)
    })
    const hero = createReadyHero(k)
    readyEyeState.hero = hero
    //
    // The blind newt darting to and fro over the moss and the stones on the
    // ground (it never bites the hero), the hero walking that ground too.
    //
    const newt = ReadyNewt.create({ k, w: VIEW_W, h: VIEW_H, ground, scale: creatureScale, sfx: sound, heard: () => spiderState.departureFade > NEWT_HEARD, ear: () => resolveReadyEyeLookTarget(hero) })
    entry.stopNewt = () => ReadyNewt.destroy(newt)
    hero.walkY = x => ReadyNewt.walkY(newt, x)
    hero.groundAt = x => heroGroundAt(hero, newt, x)
    standOnGround(hero)
    k.add([k.pos(0, 0), k.z(Z_NEWT), {
      update() { ReadyNewt.onUpdate(newt, k.dt()) },
      draw() { spiderState.departureFade > 0 && ReadyNewt.onDraw(newt) }
    }])
    //
    // The green bird of the front trees, afraid of the hero and the newt.
    //
    const frontBird = ReadyFrontBird.create({ k, trees: Scenery.laidFrontPerches(), stones: rests.stoneTops, groundAt: x => ReadyNewt.topY(newt, x), letters: ReadyTitle.perches(title, TITLE_TEXT_X, TITLE_TEXT_Y), scale: Scenery.size(), z: Z_FRONT_BIRD, w: VIEW_W, onFlap })
    const scares = { newtHead: { x: 0, y: 0 }, newtBody: { x: 0, y: 0 } }
    k.onUpdate(() => ReadyFrontBird.onUpdate(frontBird, k.dt(), spiderState.departureFade, scaresOf(scares, hero, newt)))
    k.add([k.pos(0, 0), k.z(Z_VEIL), { draw() { drawDepartureVeil(k, spiderState) } }])
    k.add([k.pos(0, 0), k.z(Z_TITLE), { draw() { onDrawTitle(spiderState, title) } }])
    //
    // Shared input-stillness tracker driving the hero departure logic.
    // Both mouse motion and key presses count as player activity.
    //
    const heroLetterState = { lastMouseX: -1, lastMouseY: -1, mouseMoved: false, mouseStillTime: 0, keyPulse: false, heroGoneTime: 0, heroGoneExited: false, leave: { wanted: false, asked: false, ambient, laidOut: BootLoader.frameSizeOf(k.canvas) } }
    readyEyeState.leave = heroLetterState.leave
    k.add([k.z(Z_LEAVE_SNAP), { draw() { snapOnLeave(k, heroLetterState.leave) } }])
    k.onKeyPress(() => { heroLetterState.keyPulse = true })
    let hintFlickerTime = HINT_FLICKER_DURATION
    let hintDirection = -1
    let titleFlickerPhase = 0
    k.onUpdate(() => {
      const dt = k.dt()
      spiderState.timer += dt
      updateReadyHero(k, hero, spiderState, heroLetterState, sound, dt)
      EyeHud.onUpdate(readyEyeState.eye, dt, scares.newtHead)
      ReadyTitle.onUpdate(title, dt)
      //
      // Hint flicker
      //
      hintFlickerTime += dt * hintDirection
      if (hintFlickerTime >= HINT_FLICKER_DURATION) {
        hintDirection = -1
        hintFlickerTime = HINT_FLICKER_DURATION
      } else if (hintFlickerTime <= 0) {
        hintDirection = 1
        hintFlickerTime = 0
      }
      const hintOp = HINT_MIN_OPACITY + (HINT_MAX_OPACITY - HINT_MIN_OPACITY) * (hintFlickerTime / HINT_FLICKER_DURATION)
      TextLine.setOpacity(hint, hintOp * spiderState.departureFade)
      caption.forEach(line => TextLine.setOpacity(line, spiderState.departureFade))
      LanguageSwitch.setOpacity(languages, spiderState.departureFade)
      Fullscreen.setFullscreenShare(spiderState.departureFade)
      //
      // Title subtle flicker
      //
      titleFlickerPhase += dt * TITLE_FLICKER_SPEED
      const titleFlicker = TITLE_FLICKER_MIN + (TITLE_FLICKER_MAX - TITLE_FLICKER_MIN) * (0.5 + 0.5 * Math.sin(titleFlickerPhase))
      spiderState.titleFlicker = titleFlicker
    })
    //
    // Hero draw layer — rendered above all text and title (Z_SPIDER)
    //
    k.add([k.pos(0, 0), k.z(Z_SPIDER), { draw() { drawTitleHero(k, hero) } }])
    //
    // Forest film grain — same look as lesson-forest.0, drawn over the whole scene.
    //
    k.add([
      k.fixed(),
      k.z(Z_FILM_GRAIN),
      {
        draw() {
          const op = spiderState.departureFade
          if (op <= 0.001) return
          drawForestFilmGrainWorldPatch(k, 0, 0, VIEW_W, VIEW_H, 0.14 * op)
        }
      }
    ])
    //
    // Controls
    //
    const exitToMenu = () => leaveForMenu(heroLetterState.leave)
    const startGameInputCancel = bindStartGameKeys(k, () => exitToMenu())
    //
    // On a phone or tablet a tap anywhere goes to the menu (the corner HUD
    // buttons are page elements over the canvas, so their taps never get here).
    //
    // Not a tap on the language switch: that turns it, as the left and right
    // keys do.
    //
    const switcher = { k, languages, sound, leave: heroLetterState.leave, exitToMenu }
    isTouchDevice() && k.onTouchEnd(pos => onPress(switcher, pos.x / VIEW_SCALE, pos.y / VIEW_SCALE))
    const switchKeys = SWITCH_KEYS.map(([code, way]) => onPhysicalKeyPress(code, () => turnLanguage(switcher, way)))
    //
    // A left click does what a tap does; the cursor shows all over the scene.
    //
    const stopMouse = NoMouse.onMousePress(at => onPress(switcher, ...viewPoint(k, at.x, at.y)))
    const stopCursor = NoMouse.showCursor()
    entry.stopInput = () => {
      startGameInputCancel.cancel()
      switchKeys.forEach(key => key.cancel())
      stopMouse()
      stopCursor()
    }
    k.onSceneLeave(() => {
      //
      // Its screen-sized pictures are baked on every entry: they go off
      // the GPU with the scene, not stay there under the menu and levels.
      //
      READY_SCREEN_SPRITES.forEach(name => unloadSprite(k, name))
    })
    //
    // Built: once drawn, the loader goes (it covered this screen's
    // pictures coming in) and the menu's pictures load while it shows.
    //
    await showReadyScreen(k, heroLetterState.leave)
  }
}
function skyTop() {
  return CFG.visual.colors.ready.skyTop
}
//
// Draws a full-screen baked layer of the background: the sky or the scenery, down to `share` of its height
// (what is under that is empty). What is behind them is the canvas's own colour (applyCanvasBackdrop).
//
function onDrawBg(k, sprite, share) {
  k.drawSprite({
    sprite,
    pos: k.vec2(-edgeOverscan(), -edgeOverscan()),
    width: VIEW_W + edgeOverscan() * 2,
    height: (VIEW_H + edgeOverscan() * 2) * share,
    quad: { x: 0, y: 0, w: 1, h: share }
  })
}
//
// The boulders in front of the scenery (over the hero, so over the veil: they
// fade by their own opacity), just as large: a picture of the whole screen
// with ink at its two sides only.
//
function onDrawStones(stones, opacity) {
  const over = edgeOverscan()
  opacity > 0 && InkAtlas.onDraw(stones, -over, -over, (VIEW_W + over * 2) / stones.w, null, opacity, (VIEW_H + over * 2) / stones.h)
}
//
// The night the scene goes out into as the hero leaves: one veil of the
// backdrop's colour over the sky, the scenery and the newt, so they fade as
// one picture (with all of them gone the backdrop itself is there).
//
function drawDepartureVeil(k, { departureFade }) {
  if (departureFade <= 0 || departureFade >= 1) return
  k.drawRect({ width: VIEW_W, height: VIEW_H, color: getRGB(k, skyTop()), opacity: 1 - departureFade })
}
//
// Bakes the sky, the scenery and the boulders before it into sprites (or
// takes them as kept). The ground the hero and the newt walk comes back,
// where the fireflies rest, where birds may sit and what hides the trees behind.
//
function buildReadyStaticSprite(k) {
  const names = readyBakeNames()
  const kept = keptReadyBackground(k, names)
  if (kept) return kept
  const ground = Scenery.walkedGround()
  const rests = ReadyRest.lay(ground)
  const over = Scenery.overRows()
  const perches = Scenery.laidPerches(over)
  const covers = Scenery.laidCovers(over)
  bakeScenery(k, READY_SKY_SPRITE, names.sky, Scenery.paintSky)
  bakeScenery(k, READY_STATIC_SPRITE, names.picture, ctx => Scenery.paint(ctx, paintVignette, textSpots()))
  const stones = bakeScenery(k, READY_STONES_SPRITE, names.stones, Scenery.paintFront, packStones)
  Scenery.release()
  BakeCache.keepJson(READY_BAKE_SCOPE, names.ground, Array.from(ground))
  BakeCache.keepJson(READY_BAKE_SCOPE, names.rests, rests)
  BakeCache.keepJson(READY_BAKE_SCOPE, names.perches, perches)
  BakeCache.keepJson(READY_BAKE_SCOPE, names.covers, covers)
  BakeCache.save(READY_BAKE_SCOPE)
  return { ground, rests, perches, covers, stones }
}
//
// Where the words lie over the soil: the caption, the language switch and the
// hint.
//
function textSpots() {
  const middle = (READY_DESC_LINES.length - 1) * HALF_SHARE
  return [
    { x: CENTER_X, y: captionLineY(middle), w: Math.min(VIEW_W, CAPTION_ROOM_W), h: READY_DESC_LINES.length * TEXT_LINE_HEIGHT },
    { x: CENTER_X, y: switchY(), w: SWITCH_ROOM_W, h: HINT_H },
    { x: CENTER_X, y: HINT_Y, w: Math.min(VIEW_W, isTouchDevice() ? HINT_ROOM_W_TOUCH : HINT_ROOM_W), h: HINT_H }
  ]
}
function captionLineY(i) {
  return DESCRIPTION_START_Y + CAPTION_FIRST_LINE + i * TEXT_LINE_HEIGHT
}
function switchY() {
  return Math.round((captionLineY(READY_DESC_LINES.length - 1) + HINT_Y) * HALF_SHARE) + SWITCH_SINK
}
//
// The caption's lines, each with a soft dark rim round its letters: the roots
// and the strata run under them.
//
function createCaption(k) {
  const { lines, size } = captionSet()
  return lines.map((text, i) => TextLine.create({ k, text, x: CENTER_X, y: captionLineY(i), size, font: CAPTION_FONT, color: CFG.visual.colors.ready.text, shadowColor: HINT_SHADOW, rim: READY_TEXT_RIM, rimColor: READY_TEXT_RIM_INK, z: Z_DESCRIPTION, scale: VIEW_SCALE }))
}
//
// Every word on the screen, said anew in the language just chosen.
//
function sayAnew(caption, hint) {
  const { lines, size } = captionSet()
  caption.forEach((line, i) => TextLine.setText(line, lines[i], size))
  TextLine.setText(hint, hintText())
  Fullscreen.relabel()
}
//
// A tap or a click at a view point: on the language switch it turns it,
// anywhere else it starts the game.
//
function onPress(switcher, x, y) {
  const way = LanguageSwitch.wayAt(switcher.languages, x, y)
  way ? turnLanguage(switcher, way) : switcher.exitToMenu()
}
function turnLanguage({ languages, sound, leave }, way) {
  if (leave.wanted || !LanguageSwitch.isShown(languages)) return
  LanguageSwitch.turn(languages, way)
  Sound.playMenuClickSound(sound)
}
//
// A page point (CSS px) in the view.
//
function viewPoint(k, x, y) {
  const rect = k.canvas.getBoundingClientRect()
  return [(x - rect.left) / rect.width * VIEW_W, (y - rect.top) / rect.height * VIEW_H]
}
//
// The caption's lines in the player's language and the size they are set in.
//
function captionSet() {
  const lines = READY_DESC_LINES.map(Locale.text)
  return { lines, size: TextLine.fitSize(lines, TEXT_FONT_SIZE, CAPTION_FONT, VIEW_W * CAPTION_MOST) }
}
function hintText() {
  if (isTouchDevice()) return Locale.text(HINT_TAP)
  return `${Locale.text(HINT_KEYS)}${HINT_GAP}${HINT_ARROWS} ${Locale.text(HINT_LANGUAGE)}`
}
//
// One full-screen picture painted, loaded as a sprite (as `load` does it) and kept.
//
function bakeScenery(k, sprite, name, paint, load = loadScenery) {
  const { canvas, ctx } = newBakeCanvas(VIEW_W, VIEW_H)
  paint(ctx)
  const loaded = load(k, sprite, canvas)
  BakeCache.keepImage(READY_BAKE_SCOPE, name, canvas, true)
  return loaded
}
function loadScenery(k, sprite, canvas) {
  return k.loadSprite(sprite, canvas, bakeSpriteOpts())
}
function packStones(k, sprite, canvas) {
  return InkAtlas.create(k, sprite, canvas, { opts: bakeSpriteOpts() })
}
//
// The kept bakes' names, by the bake's size (the screen's: see
// newBakeCanvas).
//
function readyBakeNames() {
  const size = `${Math.round(VIEW_W * VIEW_SCALE)}x${Math.round(VIEW_H * VIEW_SCALE)}`
  return { sky: `${READY_SKY_SPRITE}-${size}`, picture: `${READY_STATIC_SPRITE}-${size}`, stones: `${READY_STONES_SPRITE}-${size}`, ground: `ready-ground-${size}`, rests: `ready-rests-${size}`, perches: `ready-perches-${size}`, covers: `ready-covers-${size}` }
}
//
// The sky, the scenery and its front stones loaded as kept, the ground
// line, the fireflies' rests, the birds' perches and what hides the trees behind; null unless all of them were kept.
//
function keptReadyBackground(k, names) {
  const ground = BakeCache.json(READY_BAKE_SCOPE, names.ground)
  const rests = ground && BakeCache.json(READY_BAKE_SCOPE, names.rests)
  const perches = rests && BakeCache.json(READY_BAKE_SCOPE, names.perches)
  const covers = perches && BakeCache.json(READY_BAKE_SCOPE, names.covers)
  const sky = covers && BakeCache.image(READY_BAKE_SCOPE, names.sky)
  const picture = sky && BakeCache.image(READY_BAKE_SCOPE, names.picture)
  const stones = picture && BakeCache.image(READY_BAKE_SCOPE, names.stones)
  BakeCache.release(READY_BAKE_SCOPE)
  if (!stones) return null
  k.loadSprite(READY_SKY_SPRITE, sky, bakeSpriteOpts())
  k.loadSprite(READY_STATIC_SPRITE, picture, bakeSpriteOpts())
  const pack = packStones(k, READY_STONES_SPRITE, stones)
  BakeCache.freeCanvas(stones)
  return { ground: Float32Array.from(ground), rests, perches, covers, stones: pack }
}
//
// The soil's corners darkened (see VIGNETTE_ALPHA).
//
function paintVignette(ctx) {
  const half = Math.hypot(VIEW_W, VIEW_H) * HALF_SHARE
  const dark = ctx.createRadialGradient(CENTER_X, VIEW_H * HALF_SHARE, half * VIGNETTE_FROM, CENTER_X, VIEW_H * HALF_SHARE, half)
  dark.addColorStop(0, 'rgba(0, 0, 0, 0)')
  dark.addColorStop(1, `rgba(0, 0, 0, ${VIGNETTE_ALPHA})`)
  ctx.fillStyle = dark
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
}
//
// A canvas for a bake of w × h view px. On a scaled-down view it holds the
// picture at the screen's own resolution (the context pre-scaled), and the
// sprite samples smoothly (bakeSpriteOpts): text keeps its rounded,
// anti-aliased edges instead of losing every other pixel to
// the engine's nearest-neighbour minification.
//
function newBakeCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * VIEW_SCALE))
  canvas.height = Math.max(1, Math.round(h * VIEW_SCALE))
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / w, canvas.height / h)
  return { canvas, ctx }
}
function bakeSpriteOpts() {
  return { sliceX: 1, sliceY: 1, anims: {}, ...(VIEW_SCALE < 1 ? { filter: 'linear' } : {}) }
}
//
// Pre-computes the star field once per scene enter so the per-frame
// drawer only modulates alpha. Returns an array of star descriptors
// with viewport-pixel positions, so the field follows window resizes
// implicitly via the same pos-recompute path the rest of the scene
// uses (re-entering the scene rebuilds the field).
//
function createStarField() {
  const sky = { x: STAR_AREA.x * VIEW_W, y: STAR_AREA.y * VIEW_H, w: STAR_AREA.w * VIEW_W, h: STAR_AREA.h * VIEW_H }
  const stars = []
  //
  // Small twinkling dots — the bulk of the field
  //
  for (let i = 0; i < STAR_COUNT_SMALL; i++) {
    stars.push(buildStar(sky.x + Math.random() * sky.w, sky.y + Math.random() * sky.h, false))
  }
  //
  // Larger stars with cross flares — sparse highlights
  //
  for (let i = 0; i < STAR_COUNT_LARGE; i++) {
    stars.push(buildStar(sky.x + Math.random() * sky.w, sky.y + Math.random() * sky.h, true))
  }
  return stars
}
//
// Builds a single star descriptor. Large stars get a wider radius and
// a flag enabling the cross flare; small stars stay as simple dots.
//
function buildStar(x, y, isLarge) {
  const radius = isLarge
    ? STAR_RADIUS_LARGE_MIN + Math.random() * STAR_RADIUS_LARGE_RANGE
    : STAR_RADIUS_SMALL_MIN + Math.random() * STAR_RADIUS_SMALL_RANGE
  return {
    x,
    y,
    radius,
    isLarge,
    baseAlpha: STAR_BASE_ALPHA_MIN + Math.random() * STAR_BASE_ALPHA_RANGE,
    twinkleFreq: STAR_TWINKLE_FREQ_MIN + Math.random() * STAR_TWINKLE_FREQ_RANGE,
    twinklePhase: Math.random() * Math.PI * 2
  }
}
//
// Draws every star with alpha modulated by sin(time * freq + phase).
// Large stars also draw a faint 4-point cross flare at the brightest
// part of their cycle so the field reads as actual stars rather than
// uniformly flickering dots.
//
function drawStarField(k, stars, discs) {
  const time = k.time()
  DiscMesh.clear(discs)
  for (const star of stars) {
    //
    // Twinkle: sin gives [-1, 1]; remap to [0.25, 1] so even the dim
    // part of the cycle keeps the star visible (avoids strobe-like
    // on/off flicker which reads as broken pixels).
    //
    const cycle = 0.5 * (1 + Math.sin(time * star.twinkleFreq + star.twinklePhase))
    const alpha = star.baseAlpha * (0.25 + 0.75 * cycle)
    //
    // Large stars get a wider, brighter dot during the peak of the
    // twinkle cycle (`radius * (1 + 0.6 * cycle)`) instead of an
    // explicit cross flare — keeps the field free of vertical /
    // horizontal lines while still letting big stars feel "bright".
    //
    const radius = star.isLarge ? star.radius * (1 + 0.6 * cycle) : star.radius
    DiscMesh.add(discs, star.x, star.y, radius, STAR_WHITE, alpha)
  }
  DiscMesh.onDraw(discs)
}
//
// Draws the title on its place, at its soft flicker.
//
function onDrawTitle(spiderState, title) {
  ReadyTitle.onDraw(title, TITLE_TEXT_X, TITLE_TEXT_Y, spiderState.titleFlicker ?? 1)
}
//
// Draws the center illustration: the watching eye centred on the horizon,
// its pupil on the hero. The one frame taken for the loader's backdrop
// (snapOnLeave) goes without it: the loader stands its hero right there,
// and the two would show one over the other.
//
function onDrawIllustration(k, readyEyeState) {
  const { leave } = readyEyeState
  if (leave?.wanted && !leave.asked) return
  const target = resolveReadyEyeLookTarget(readyEyeState?.hero)
  EyeHud.onDraw(readyEyeState.eye, {
    x: LIFE_X,
    y: LIFE_Y,
    targetX: target?.x ?? (LIFE_X + LIFE_WIDTH / 2),
    targetY: target?.y ?? (LIFE_Y + LIFE_HEIGHT / 2),
    opacity: LIFE_OPACITY
  })
}
//
// The central eye tracks the hero from the first frame until it is gone.
//
function resolveReadyEyeLookTarget(hero) {
  if (!hero || hero.heroGone) return null
  return { x: hero.heroX, y: heroViewY(hero, hero.heroY) }
}
//
// Whom the front trees' bird is afraid of, where they are now.
//
function scaresOf({ newtHead, newtBody }, hero, newt) {
  ReadyNewt.placeOf(newt, newtHead, newtBody)
  const heroAt = resolveReadyEyeLookTarget(hero)
  return heroAt ? [newtHead, newtBody, heroAt] : [newtHead, newtBody]
}
//
// Lone hero state — starts on the ground line right of the eye, watching it.
//
function createReadyHero(k) {
  return {
    heroLegs: createRunLegs(k),
    heroStandLegs: createStandLegs(k),
    heroGesture: HeroGesture.create(),
    heroPhase: 'watch',
    heroX: LIFE_X + LIFE_WIDTH + HERO_WATCH_GAP_X + HERO_CHAR_WIDTH * creatureScale / 2,
    heroY: HERO_N_GROUND_CENTER_Y,
    heroRunFrame: 0,
    heroRunTimer: 0,
    heroBurstDuration: HERO_N_STEP_DURATION * HERO_N_RUN_STEPS_MIN,
    heroFrameTimer: 0,
    heroPauseTimer: 0,
    heroWakeTimer: 0,
    heroFreezeTimer: 0,
    heroGone: false,
    heroLookLeftDone: false,
    heroLookLeftTimer: 0
  }
}

//
// The fireflies: as the forest goes with the hero they have nothing to rest on.
//
function updateFireflies(k, fireflies, deepFireflies, { departureFade }) {
  setMidgesCalm(fireflies, departureFade >= 1)
  updateForestMidges(fireflies, k.dt(), 1)
  deepFireflies.forEach(swarm => updateForestMidges(swarm, k.dt(), departureFade))
}
//
// Those far behind, among the trees there (see DEEP_FIREFLIES): they go out with the forest.
//
function createReadyDeepFireflies(k, covers) {
  const band = { minX: DEEP_EDGE_INSET, maxX: VIEW_W - DEEP_EDGE_INSET, minY: DEEP_EDGE_INSET, maxY: Scenery.GROUND_Y - DEEP_OVER_GROUND }
  return DEEP_FIREFLIES.map(({ count, ...depth }, i) => createDeepFireflies(k, band, count, Z_DEEP_FIREFLIES[i], { ...depth, air: CFG.visual.colors.ready.birdAir[i] }, (x, y) => Scenery.coveredAt(covers[i], x, y)))
}
//
// The night's sounds while the ready scene is on: the crickets' chirps
// written ahead, the owl's calls now and then.
//
function onUpdateAmbientSounds(k, ambient) {
  ambient.carry || stepAmbient(ambient, k.dt())
}
function stepAmbient(ambient, dt) {
  NightSounds.onUpdate(ambient.night)
  ambient.owlTimer -= dt
  if (ambient.owlTimer > 0) return
  NightSounds.playOwl(ambient.night)
  ambient.owlTimer = OWL_INTERVAL_MIN + Math.random() * OWL_INTERVAL_RANGE
}
//
// The menu asked for (a tap, a key, the hero gone): the scene goes once its
// next frame is taken for the loader (snapOnLeave), its night sounding on
// under the loader (carryAmbient).
//
function leaveForMenu(leave) {
  if (leave.wanted) return
  leave.wanted = true
  carryAmbient(leave.ambient)
}
//
// The crickets and owls on a page timer (see CARRY_TICK_MS) till the
// loader goes (or the menu shows with none: leaveAfterSnap).
//
function carryAmbient(ambient) {
  if (ambient.carry) return
  ambient.carry = setInterval(() => carryStep(ambient), CARRY_TICK_MS)
  ambient.dropWatch = BootLoader.onceHidden(() => endAmbient(ambient))
}
function carryStep(ambient) {
  if (getActiveSceneName()?.startsWith(LESSON_PREFIX)) return endAmbient(ambient)
  stepAmbient(ambient, CARRY_TICK_MS / MS)
}
function endAmbient(ambient) {
  if (!ambient.carry) return
  clearInterval(ambient.carry)
  ambient.carry = null
  ambient.dropWatch()
  NightSounds.stop(ambient.night)
}
//
// Drawn last each frame: once the menu is asked for, the frame just drawn
// is taken for the loader's backdrop right after it (a WebGL canvas holds
// its picture only till that frame is shown), and the way to the menu
// starts.
//
function snapOnLeave(k, leave) {
  if (!leave.wanted || leave.asked) return
  leave.asked = true
  queueMicrotask(() => leaveAfterSnap(k, leave))
}
//
// Where the centre eye is on the screen, for the loader to stand on
// it (BootLoader.standEye).
//
function eyeOnScreen() {
  const white = EyeHud.whiteAt(LIFE_HEIGHT)
  return { x: (LIFE_X + white.x) / VIEW_W, y: (LIFE_Y + white.y) / VIEW_H }
}
function leaveAfterSnap(k, { ambient, laidOut }) {
  BootLoader.setLeaveBackdrop(k.canvas, eyeOnScreen(), laidOut)
  releasePictureWork()
  goToMenuAfterAssets(k).finally(() => BootLoader.isLoaderVisible() || endAmbient(ambient))
}
//
// Tracks input stillness (mouse motion + key presses), advances the hero and
// hands the scene over to the menu shortly after it walks off-screen.
//
function updateReadyHero(k, hero, spiderState, state, sound, dt) {
  const mp = k.mousePos()
  const keyActivity = state.keyPulse
  state.keyPulse = false
  if (mp.x !== state.lastMouseX || mp.y !== state.lastMouseY || keyActivity) {
    state.lastMouseX = mp.x
    state.lastMouseY = mp.y
    state.mouseMoved = true
    state.mouseStillTime = 0
  } else {
    state.mouseMoved = false
    state.mouseStillTime += dt
  }
  updateHeroN(hero, state, sound, dt)
  standOnGround(hero)
  if (hero.heroGone) {
    state.heroGoneTime += dt
    if (state.heroGoneTime >= HERO_N_GONE_MENU_DELAY && !state.heroGoneExited) {
      state.heroGoneExited = true
      leaveForMenu(state.leave)
    }
  }
  updateReadyDepartureFade(hero, spiderState)
}
//
// The hero's feet on the ground he walks (the moss and the stones, as the
// newt walks them: hero.walkY), wherever he is along it — each foot on
// its very top under it (hero.groundAt, drawTitleHero).
//
function standOnGround(hero) {
  hero.walkY && (hero.heroY = hero.walkY(hero.heroX) - HERO_FEET_OFFSET_Y)
}
//
// The backdrop stays whole while the hero walks right. As he turns back at
// the right margin to look at the eye (lookLeft) it goes out over
// DEPART_FADE_TIME s — the stars, the moon, the baked scenery with its big
// stones, the newt, the film grain, the description, the language switch, the
// hint and the fullscreen button — and stays out for his last walk off; the centre eye, the title
// and the fireflies stay lit all the way.
//
function updateReadyDepartureFade(runner, spiderState) {
  spiderState.departureFade = 1
  if (!runner) return
  if (runner.heroGone || isWalkingOff(runner)) spiderState.departureFade = 0
  if (runner.heroPhase === 'lookLeft') spiderState.departureFade = easedLeft(Math.min(1, runner.heroLookLeftTimer / DEPART_FADE_TIME))
}
//
// How much is left at a share of the way, starting and ending gently.
//
function easedLeft(gone) {
  return 1 - gone * gone * (3 - 2 * gone)
}
//
// He turns side on or back on the spot, heard as each foot comes down.
//
function turnHeroN({ heroGesture }, sound, dt) {
  HeroGesture.onUpdate(heroGesture, true, false, dt)
  HeroGesture.hasStepped(heroGesture) && Sound.playStepSound(sound, HERO_N_STEP_SOUND_LEVEL, TURN_LOUD)
}
//
// Hero departure state machine: watch the eye → run bursts / pauses, with
// a freeze in his step on any input while he walks and a closed-eyes idle on one
// while he pauses, then a look-left beat at the right margin and a final walk off-screen.
//
function updateHeroN(spider, state, sound, dt) {
  if (spider.heroGone) return
  if (spider.heroPhase === 'watch') {
    state.mouseStillTime >= HERO_N_MOUSE_STILL_DELAY && turnHeroNRight(spider, 'turn')
    return
  }
  //
  // Ground phases — input stops the hero unless the ending beat
  // (look left at the centre eye, then final walk) has already started.
  //
  const endingStarted = spider.heroPhase === 'lookLeft' || isWalkingOff(spider)
  if (!endingStarted) {
    state.mouseMoved && spider.heroPhase !== 'freeze' && stopHeroN(spider)
    HeroGesture.isLooking(spider.heroGesture) && turnHeroN(spider, sound, dt)
  }
  if (spider.heroPhase === 'freeze') {
    spider.heroFreezeTimer += dt
    spider.heroFreezeTimer >= FREEZE_SEC && (spider.heroPhase = 'run')
    return
  }
  if (spider.heroPhase === 'idle') {
    //
    // After the mouse rests long enough the hero wakes up gradually: one eye
    // first, glancing around, before committing to the run.
    //
    if (state.mouseStillTime >= HERO_N_MOUSE_STILL_DELAY) {
      spider.heroPhase = 'wakeOneEye'
      spider.heroWakeTimer = 0
    }
    return
  }
  if (spider.heroPhase === 'wakeOneEye') {
    spider.heroWakeTimer += dt
    if (spider.heroWakeTimer >= HERO_N_WAKE_ONE_EYE_DURATION) {
      spider.heroPhase = 'wakeBothEyes'
      spider.heroWakeTimer = 0
    }
    return
  }
  if (spider.heroPhase === 'wakeBothEyes') {
    spider.heroWakeTimer += dt
    spider.heroWakeTimer >= HERO_N_WAKE_BOTH_EYES_DURATION && turnHeroNRight(spider, 'turn')
    return
  }
  if (spider.heroPhase === 'turn') {
    HeroGesture.isTurnedAside(spider.heroGesture) && startHeroNBurst(spider)
    return
  }
  if (spider.heroPhase === 'finalTurn') {
    turnHeroN(spider, sound, dt)
    HeroGesture.isTurnedAside(spider.heroGesture) && startHeroNFinalWalk(spider)
    return
  }
  if (spider.heroPhase === 'run') {
    spider.heroRunTimer += dt
    spider.heroX += HERO_N_RUN_SPEED * creatureScale * dt
    //
    // Cycle the run animation frames while the burst lasts.
    //
    spider.heroFrameTimer += dt
    if (spider.heroFrameTimer >= HERO_N_RUN_FRAME_TIME) {
      spider.heroFrameTimer = 0
      spider.heroRunFrame = (spider.heroRunFrame + 1) % HERO_N_RUN_FRAME_COUNT
      //
      // Two foot contacts per 8-frame cycle, same as the in-game hero.
      //
      spider.heroRunFrame % (HERO_N_RUN_FRAME_COUNT / 2) === 0 &&
        Sound.playStepSound(sound, HERO_N_STEP_SOUND_LEVEL)
    }
    const lookLeftX = VIEW_W - HERO_N_LOOK_LEFT_TRIGGER_MARGIN
    if (!spider.heroLookLeftDone && spider.heroX >= lookLeftX) {
      spider.heroPhase = 'lookLeft'
      spider.heroLookLeftDone = true
      spider.heroLookLeftTimer = 0
      spider.heroX = lookLeftX
      HeroGesture.setLook(spider.heroGesture, EYE_LOOK)
      return
    }
    if (spider.heroRunTimer >= spider.heroBurstDuration) {
      spider.heroPhase = 'pause'
      spider.heroPauseTimer = 0
      HeroGesture.turnBack(spider.heroGesture)
    }
    return
  }
  if (spider.heroPhase === 'pause') {
    spider.heroPauseTimer += dt
    spider.heroPauseTimer >= HERO_N_RUN_PAUSE && turnHeroNRight(spider, 'turn')
    return
  }
  if (spider.heroPhase === 'lookLeft') {
    spider.heroLookLeftTimer += dt
    spider.heroLookLeftTimer >= HERO_N_LOOK_LEFT_DURATION && HeroGesture.setLook(spider.heroGesture, null)
    turnHeroN(spider, sound, dt)
    HeroGesture.isLooking(spider.heroGesture) || turnHeroNRight(spider, 'finalTurn')
    return
  }
  if (spider.heroPhase === 'finalWalk') {
    spider.heroX += HERO_N_RUN_SPEED * creatureScale * dt
    spider.heroFrameTimer += dt
    if (spider.heroFrameTimer >= HERO_N_RUN_FRAME_TIME) {
      spider.heroFrameTimer = 0
      spider.heroRunFrame = (spider.heroRunFrame + 1) % HERO_N_RUN_FRAME_COUNT
      spider.heroRunFrame % (HERO_N_RUN_FRAME_COUNT / 2) === 0 &&
        Sound.playStepSound(sound, HERO_N_STEP_SOUND_LEVEL)
    }
    spider.heroX >= VIEW_W + HERO_N_SPRITE_SIZE * creatureScale * HALF_SHARE && (spider.heroGone = true)
    return
  }
}
//
// From facing the player he turns side on, the way he walks off: `phase` is 'turn'
// before a burst, 'finalTurn' before his last walk.
//
function turnHeroNRight(spider, phase) {
  spider.heroPhase = phase
  HeroGesture.setLook(spider.heroGesture, WAY_LOOK)
}
//
// Whether he goes off for good: nothing stops him any more.
//
function isWalkingOff({ heroPhase }) {
  return heroPhase === 'finalTurn' || heroPhase === 'finalWalk'
}
//
// Input: walking, he freezes in his step (its frame and his burst's clock are kept
// for him to go on from); standing, he shuts his eyes, turned back to the player.
//
function stopHeroN(spider) {
  HeroGesture.setLook(spider.heroGesture, null)
  spider.heroPhase = spider.heroPhase === 'run' ? 'freeze' : 'idle'
  spider.heroFreezeTimer = 0
}
//
// How far the frozen hero's pupil has gone over to the player (0 … 1).
//
function heroGlance({ heroPhase, heroFreezeTimer: t }) {
  if (heroPhase !== 'freeze') return 0
  const share = t < FREEZE_BACK_AT ? (t - FREEZE.still) / FREEZE.eyes : 1 - (t - FREEZE_BACK_AT) / FREEZE.eyes
  return Math.max(0, Math.min(1, share))
}
//
// Walks the last span off-screen.
//
function startHeroNFinalWalk(spider) {
  HeroGesture.stop(spider.heroGesture)
  spider.heroPhase = 'finalWalk'
  spider.heroFrameTimer = 0
  spider.heroRunFrame = 0
}
//
// Resets the burst timers and switches the runner into the running phase.
// Every burst rolls its own length — a random 4–8 steps — so no two runs
// match. Also used to resume running after each pause.
//
function startHeroNBurst(spider) {
  HeroGesture.stop(spider.heroGesture)
  spider.heroPhase = 'run'
  spider.heroRunTimer = 0
  spider.heroFrameTimer = 0
  spider.heroRunFrame = 0
  spider.heroBurstDuration = HERO_N_STEP_DURATION * (HERO_N_RUN_STEPS_MIN + Math.floor(Math.random() * HERO_N_RUN_STEPS_RANGE))
}
//
// Draws the lone hero on live legs: running, else its baked idle frame for
// the current phase (eyes and all) standing on them — creatureScale
// times its size about the ground under it (heroGroundAt: its feet still on
// the ground as drawn).
//
function drawTitleHero(k, spider) {
  if (spider.heroGone) return
  const pivot = k.vec2(spider.heroX, spider.heroY + HERO_FEET_OFFSET_Y)
  k.pushTransform()
  k.pushTranslate(pivot)
  k.pushScale(k.vec2(creatureScale, creatureScale))
  k.pushTranslate(k.vec2(-pivot.x, -pivot.y))
  drawTitleHeroPose(k, spider)
  k.popTransform()
}
//
// The hero in the phase's pose, in his own px (drawTitleHero scales him).
//
function drawTitleHeroPose(k, spider) {
  const phase = spider.heroPhase
  if (phase === 'run' || phase === 'freeze' || phase === 'finalWalk') {
    drawTitleRunner(k, spider)
    return
  }
  drawStandingHero(k, spider.heroStandLegs, {
    x: spider.heroX,
    y: spider.heroY,
    sprite: heroFrameName(spider),
    flipX: phase === 'lookLeft',
    gesture: spider.heroGesture,
    groundY: spider.heroY + HERO_FEET_OFFSET_Y,
    groundAt: spider.groundAt
  })
}
//
// The running hero on its live legs: the gait follows the burst's frame
// clock smoothly, and stands with it.
//
function drawTitleRunner(k, spider) {
  const frame = spider.heroRunFrame + spider.heroFrameTimer / HERO_N_RUN_FRAME_TIME
  drawRunningHero(k, spider.heroLegs, {
    x: spider.heroX,
    y: spider.heroY,
    facing: 1,
    phase: frame / HERO_N_RUN_FRAME_COUNT,
    glance: heroGlance(spider),
    groundY: spider.heroY + HERO_FEET_OFFSET_Y,
    groundAt: spider.groundAt
  })
}
//
// Standing sprite for the current phase: shut eyes while idling, one eye
// open glancing left and right while waking, pupils on the centre eye while
// watching it, and straight ahead while pausing.
//
function heroFrameName(spider) {
  const P = HERO_SPRITE_PREFIX
  const phase = spider.heroPhase
  if (phase === 'idle' || phase === 'wakeBothEyes') return `${P}_closed`
  if (phase === 'wakeOneEye') return heroWinkSpriteName(P, Math.sin(spider.heroWakeTimer * HERO_N_WAKE_PUPIL_FREQ * Math.PI * 2))
  if (phase === 'watch') return heroWatchSpriteName(spider)
  if (phase === 'lookLeft') return heroWatchSpriteName(spider, -1)
  return `${P}_0_0`
}
//
// Pupils turned toward the centre eye while the hero waits beside it, or
// before he turns to it (`side` -1: drawn mirrored).
//
function heroWatchSpriteName(spider, side = 1) {
  const dx = LIFE_X + LIFE_WIDTH / 2 - spider.heroX
  const dy = LIFE_Y + LIFE_HEIGHT / 2 - heroViewY(spider, spider.heroY - HERO_N_SPRITE_SIZE / 2 + HERO_EYE_CANVAS_Y)
  const len = Math.hypot(dx, dy) || 1
  return heroLookSpriteName(HERO_SPRITE_PREFIX, dx / len * side, dy / len)
}
//
// Where a height on the hero's sprite (its own px about the ground under
// it) is drawn on the screen, he being creatureScale times bigger.
//
function heroViewY(spider, y) {
  const ground = spider.heroY + HERO_FEET_OFFSET_Y
  return ground + (y - ground) * creatureScale
}
//
// The ground's top under a foot of the hero, X and Y in his own px about
// the ground under him (as drawTitleHero scales him): the screen's ground
// there, brought into those px.
//
function heroGroundAt(spider, newt, x) {
  const ground = spider.heroY + HERO_FEET_OFFSET_Y
  const y = ReadyNewt.topY(newt, spider.heroX + (x - spider.heroX) * creatureScale)
  return ground + (y - ground) / creatureScale
}
//
// The ready screen has been drawn (SHOWN_FRAMES on): the loader's bar runs
// out and it goes; the menu's and the levels' code comes in (play-code.js),
// then the menu's pictures start downloading — only that while
// this screen shows (holdPictureWork: decoded and cut up at once, on a
// tablet they made its first seconds stutter); the rest once the menu is
// asked for, under its loader (leaveAfterSnap). A picture it could not
// load the menu bakes without: nothing to do here. The menu asked for before
// that (a key while the loader is still up): the loader stays for the way there and no
// picture is held — held after they were let go, nobody let them go again, and the
// screen stood there for good, deaf to every key.
//
async function showReadyScreen(k, leave) {
  await BootLoader.yieldForGpu(SHOWN_FRAMES)
  if (!k.canvas.isConnected || leave.wanted) return
  BootLoader.stopFollowingLoads()
  BootLoader.setLoaderBarPct(LOADER_DONE_PCT)
  await BootLoader.hideLoader()
  if (!k.canvas.isConnected || leave.wanted || BootLoader.isLoaderVisible()) return
  holdPictureWork()
  loadPlayCode().then(play => k.canvas.isConnected && play.loadMenuArt(k)).catch(ignoreLoadError)
}
function ignoreLoadError() {}
