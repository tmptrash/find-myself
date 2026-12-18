import { CFG } from '../cfg.js'
import { parseHex, getColor, bindStartGameKeys } from '../utils/helper.js'
import { pageHeight, topInset } from '../utils/page-size.js'
import * as CanvasBackdrop from '../utils/canvas-backdrop.js'
import * as Sound from '../utils/sound.js'
import * as NightSounds from '../utils/night-sounds.js'
import { goToMenuAfterAssets } from '../utils/lesson-assets.js'
import * as BootLoader from '../utils/boot-loader.js'
import * as BakeCache from '../utils/bake-cache.js'
import { loadMenuArt } from './menu.js'
import { holdPictureWork, releasePictureWork } from '../sections/forest/utils/forest-picture.js'
import * as NoMouse from '../utils/no-mouse.js'
import * as Fullscreen from '../utils/fullscreen.js'
import { registerEngineTeardown } from '../utils/engine-teardown.js'
import { getActiveSceneName } from '../utils/engine-switch.js'
import { unloadSprite } from '../utils/sprite-unload.js'
import { loadHeroSprites, HERO_SPRITE_PREFIX, HERO_FEET_OFFSET_Y, heroLookSpriteName, heroWinkSpriteName, createRunLegs, drawRunningHero, createStandLegs, drawStandingHero } from '../components/hero.js'
import { renderHintWithEnter, renderHintLine } from '../utils/touch-tap-button.js'
import { isTouchDevice } from '../utils/touch-input.js'
import {
  generateMenuBackgroundLayers,
  loadMenuBackgroundArt,
  recomputeMenuBgLayout,
  drawMenuMoon,
  MENU_BG_GROUND_Y,
  MENU_BG_CANVAS_W,
  MENU_BG_CANVAS_H,
  MENU_BG_MOON_CENTER_X,
  MENU_BG_MOON_CENTER_Y,
  MENU_BG_MOON_HALO_KEEPOUT
} from '../utils/menu-bg-generator.js'
import { drawForestFilmGrainWorldPatch } from '../sections/forest/utils/forest-parallax-grain.js'
import * as EyeHud from '../utils/eye-hud.js'
import * as ReadyNewt from '../components/ready-newt.js'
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
// thin cut (CAPTION_FONT), the hint and the title in the regular one.
//
const CAPTION_FONT = `${CFG.visual.fonts.thinFull}, ${CFG.visual.fonts.regularFull}`
//
// The ground as in the key art: the soil under its line laid over with
// the night soil (SOIL_ALPHA at the top, SOIL_DEEP_ALPHA at the bottom);
// the corners darkened (VIGNETTE_ALPHA, from VIGNETTE_FROM of the half
// diagonal).
//
const SOIL_ALPHA = 0.55
const SOIL_DEEP_ALPHA = 0.8
const VIGNETTE_ALPHA = 0.55
const VIGNETTE_FROM = 0.45
//
// Phones and tablets have no keys to press: a tap anywhere starts the game.
//
const TOUCH_HINT = 'tap anywhere to start'
const TOUCH_HINT_SPRITE = 'ready-touch-hint'
//
// The loader stays up till the built screen has been drawn SHOWN_FRAMES
// times; its bar then runs out to LOADER_DONE_PCT.
//
const SHOWN_FRAMES = 2
const LOADER_DONE_PCT = 100
const TOUCH_HINT_SHADOW_OFFSET = 1
const TOUCH_HINT_PAD = 4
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
// Crawling letter title — centred at the very top of the canvas,
// well above the central monster illustration.
//
const INSTRUCTIONS_TITLE = 'rootward'
//
// The title: warm cream letters (TITLE_FONT_SIZE px, TITLE_SPACING px
// between them), lit golden toward their foot and glowing (TITLE_GLOW px
// of blur, TITLE_GLOW_PASSES times over) — baked once per live k into one
// sprite, TITLE_PAD px of room round the letters for the glow.
// Out of the edge of a few letters grows a sprig (SPRIGS: which `letter`
// of the title, at its left (-1) or right (1) `side`, leaning `lean` rad
// off upright, the picture `kind` of SPRIG_KINDS): a thin twig with a
// leaf or two, its foot SPRIG_IN px in from the letter's ink on that side,
// SPRIG_SINK px inside the ink's top there (found on the letters' own
// picture, inked from SPRIG_INK of full opacity), and drawn under the
// letters, so it comes out from behind them. They sway a little, as in a
// light wind: SPRIG_SWAY rad either way at SPRIG_HZ rad/s, each
// SPRIG_PHASE rad on from the one before, harder and softer as gusts come
// and go (GUST_HZ rad/s; never under GUST_LEAST of the sway). Their
// pictures (SPRIG_KINDS: the twig as a run of [x, y] points up from its
// foot; its leaves — at which point of that run, to which side, how long)
// are drawn as a live plant's: the stem a smooth curve through those
// points (STEM_STEPS a stretch), STEM_FOOT px thick at its foot thinning
// to STEM_TIP, its bark going green up it and lit along one side
// (STEM_LIT px, STEM_LIT_ALPHA); a leaf on a stalk PETIOLE of its length,
// out from the stem LEAF_OUT rad, its blade a pointed oval LEAF_WIDE of
// its length wide (its upper half the wider by LEAF_ASYM), its tip bent
// up LEAF_CURL of its length — lit along its upper edge, shaded along
// its lower, rimmed dark (LEAF_RIM px), a lit midrib (LEAF_RIB of it,
// RIB_ALPHA) and LEAF_VEINS pairs of side veins (VEIN_ALPHA); a bud at
// the stem's tip (BUD_LEN px, BUD_WIDE of that across). They are baked
// side by side on one sheet, SPRIG_CELL
// px a cell, the foot at the middle of a cell's bottom edge, sampled
// smoothly (they turn) — a texture of its own: packed, it would open a
// whole 2048² page for the smoothly sampled sprites.
// A letter that has sprouted has put down roots as well: under its foot
// (the lowest ink of the letter nearest its sprig, FOOT_SLACK px of
// leeway) hang ROOTLETS — each `dx` px off that spot, `long` px down,
// drifting `lean` px aside (mirrored to the sprig's side), wavering
// ROOT_WAVE px, thinning from ROOT_W px to ROOT_TIP, a hair ROOT_HAIR px
// long off its middle — baked into the title's sprite under the letters
// (from ROOT_SINK px inside their ink), in ROOT_STEPS strokes each.
//
const TITLE_FONT_SIZE = 84
const TITLE_FONT = `400 ${TITLE_FONT_SIZE}px ${CFG.visual.fonts.regularFull}`
const TITLE_SPACING = 4
const TITLE_GLOW = 14
const TITLE_GLOW_PASSES = 2
const TITLE_SPRITE = 'ready-title'
const TITLE_PAD = 44
const SPRIGS = [
  { letter: 0, side: -1, lean: -0.3, kind: 1 },
  { letter: 3, side: -1, lean: -0.55, kind: 0 },
  { letter: 7, side: 1, lean: 0.3, kind: 2 }
]
const SPRIG_KINDS = [
  { twig: [[0, 0], [-2, -11], [1, -22]], leaves: [{ at: 2, side: -1, len: 15 }, { at: 2, side: 1, len: 15 }] },
  { twig: [[0, 0], [3, -10], [2, -20], [6, -30]], leaves: [{ at: 3, side: 1, len: 13 }, { at: 1, side: -1, len: 10 }] },
  { twig: [[0, 0], [-1, -9], [-5, -17], [-4, -27]], leaves: [{ at: 3, side: -1, len: 10 }, { at: 1, side: 1, len: 12 }] }
]
const SPRIG_SPRITE = 'ready-title-sprigs'
const SPRIG_CELL = 64
const STEM_STEPS = 6
const STEM_FOOT = 2.6
const STEM_TIP = 0.9
const STEM_LIT = 0.6
const STEM_LIT_ALPHA = 0.55
const PETIOLE = 0.16
const LEAF_OUT = 0.95
const LEAF_WIDE = 0.42
const LEAF_ASYM = 0.12
const LEAF_CURL = 0.12
const LEAF_RIM = 0.7
const LEAF_RIB = 0.85
const RIB_ALPHA = 0.7
const LEAF_VEINS = 2
const VEIN_ALPHA = 0.4
const VEIN_W = 0.45
const BUD_LEN = 4.5
const BUD_WIDE = 0.45
//
// The shapes: a blade's upper and lower edge as bezier handles (each
// [share of its length along, share of that half's width out] twice); a
// side vein running VEIN_RUN of the length on and VEIN_REACH of its half
// out; a bud's foot BUD_FOOT of its half width across, its belly at
// BUD_BELLY of its length swelling BUD_SWELL of it out, its seam from
// BUD_SEAM[0] to [1] of it.
//
const BLADE_UP = [0.18, 1.1, 0.62, 1.05]
const BLADE_DOWN = [0.66, 0.95, 0.2, 1.05]
const VEIN_RUN = 0.14
const VEIN_REACH = 0.55
const BUD_FOOT = 0.6
const BUD_BELLY = 0.55
const BUD_SWELL = 1.2
const BUD_SEAM = [0.25, 0.85]
const SPRIG_SINK = 4
const SPRIG_IN = 3
const SPRIG_INK = 0.5
const SPRIG_SWAY = 0.06
const SPRIG_HZ = 1.6
const SPRIG_PHASE = 1.9
const ROOTLETS = [{ dx: -2, long: 24, lean: -7 }, { dx: 3, long: 15, lean: 5 }]
const ROOT_W = 2
const ROOT_TIP = 0.5
const ROOT_WAVE = 1.6
const ROOT_HAIR = 6
const ROOT_SINK = 3
const ROOT_STEPS = 10
const FOOT_SLACK = 1
const GUST_HZ = 0.55
const GUST_LEAST = 0.35
const HALF_SHARE = 0.5
const RGBA = 4
const BYTE_MAX = 255
const DEG = 180 / Math.PI
const titleFor = new WeakMap()
//
// The title flickers softly: TITLE_FLICKER_MIN..MAX of its light at
// TITLE_FLICKER_SPEED rad/s.
//
const TITLE_FLICKER_SPEED = 1.5
const TITLE_FLICKER_MIN = 0.85
const TITLE_FLICKER_MAX = 1.0
//
// Layout z-layers. Background pieces (clouds, stars, fireflies)
// stack between the baked menu-bg sprite and the foreground
// illustration; foreground UI (text, title, spiders, hint) sits on
// top of everything. The baked scenery (trees, soil, ground decor,
// description) stands over the sky's stars and the moon, so the moon hangs
// behind the trees; the sky itself is the plain background plane under
// them.
//
const Z_SCENERY = CFG.visual.zIndex.background + 4
//
// Combined static background — ONE baked full-screen image holding every
// static element of the scene: the darkened menu-bg picture (moon, all tree
// layers, rocks, roots, mushrooms) plus the bottom description text. Drawn
// as a single sprite each frame instead of many separate objects.
//
const READY_STATIC_SPRITE = 'ready-static-bg'
const READY_MOON_SPRITE = 'ready-moon'
const READY_DESC_SPRITE = 'ready-description'
//
// The big ground stones on their own sprite, in front of the hero and the
// newt (their ground passes behind them: generateMenuBackgroundLayers'
// `over`).
//
const READY_STONES_SPRITE = 'ready-front-stones'
//
// The background, the front stones and the ground line under them are kept
// between visits (READY_BAKE_SCOPE, bake-cache.js), named by the bake's
// size (readyBakeNames): kept, the screen does not wait for the forest
// pictures they are made of (loaded on meanwhile, for the menu).
//
const READY_BAKE_SCOPE = 'ready'
const READY_SCREEN_SPRITES = [READY_STATIC_SPRITE, READY_MOON_SPRITE, READY_DESC_SPRITE, READY_STONES_SPRITE]
const READY_BG_DARKEN_ALPHA = 0.5
//
// The farther a row of trees stands, the nearer it comes to the scene's
// background colour: how far each row (back to front) is tinted toward it
// before the darkening of all behind the front plane — the far row all but
// melts into the night. The front row takes no tint: the front plane (the
// front row, the ground rim and the decor on it) is darkened toward the
// night's teal-black instead (READY_FRONT_DIM of the way), so its dark
// lines stay dark and it keeps its colours, with no haze over it. No row
// is blurred: their depth is told by colour alone. The far rows stand
// thicker than in the menu (READY_TREE_GAP: each row's gap times this),
// and one more row of small trees stands behind them all
// (READY_BACK_TREES), the nearest of all to the night.
//
const READY_TREE_NIGHT = [0.9, 0.74, 0]
const READY_FRONT_DIM = 0.5
const READY_TREE_GAP = [0.62, 0.8, 1]
const READY_BACK_TREES = { scale: 0.25, gap: 30, night: 0.95 }
const READY_TEXT_SHADOW_OFFSET = 1
//
// Full-screen sprites live in a texture atlas: linear sampling at the very
// edge rows pulls in neighbour texels, which reads as thin horizontal lines
// at the top/bottom of the canvas. Drawing the sprite overscanned by one
// pixel pushes those edge rows off-screen.
//
const READY_BG_EDGE_OVERSCAN = 1
//
// Stars sit BELOW the drifting cloud layer so twinkles never punch
// through the cloud puffs — clouds read as the nearer sky element.
// Moon sits ABOVE the stars so the disc occludes any twinkles near it,
// and under the baked scenery, behind the trees.
//
const Z_STARS = CFG.visual.zIndex.background + 2
const Z_MOON = CFG.visual.zIndex.background + 3
const Z_FIREFLIES = CFG.visual.zIndex.background + 7
const Z_ILLUSTRATION = CFG.visual.zIndex.background + 6
const Z_TITLE = 15
//
// The blind newt on the ground: over the backdrop, behind the eye (it
// floats over the ground the newt runs along) and the hero.
//
const Z_NEWT = Z_ILLUSTRATION - 0.5
const Z_SPIDER = 50
const Z_FRONT_STONES = Z_SPIDER + 1
const Z_HINT = 100
const Z_FILM_GRAIN = Z_HINT + 5
//
// Left for the menu, one more frame is drawn and taken for the loader's
// backdrop (BootLoader.setLeaveBackdrop) once it is through, then the
// scene goes: drawn last (Z_LEAVE_SNAP), it asks for that after the frame.
//
const Z_LEAVE_SNAP = Z_FILM_GRAIN + 1
//
// Blinking stars (sky overlay above the menu-bg sprite). Each star is a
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
const STAR_WHITE = 255
const STAR_AREA_TOP_RATIO = 0.05
const STAR_AREA_BOTTOM_RATIO = 0.55
const STAR_AREA_LEFT_RATIO = 0.03
const STAR_AREA_RIGHT_RATIO = 0.97
//
// Moon zone (in the baked menu-bg). Stars are repelled from this circle so
// none of them ever twinkles over the moon disc or its halo. Reads the
// exported moon geometry directly (both are already absolute pixel
// coordinates the bg generator keeps in sync with the live resolution via
// recomputeMenuBgLayout — see recomputeReadyLayout()), plus a flat safety
// margin.
//
const MOON_ZONE_MARGIN = 40
//
// Wandering fireflies over the whole height of the screen — the sky, the
// trees and the dark ground band under them — FIREFLY_EDGE_INSET px clear
// of its edges. Each firefly drifts on a slowly rotating velocity vector
// and twinkles independently.
//
const FIREFLY_COUNT = 40
const FIREFLY_EDGE_INSET = 80
let FIREFLY_MIN_Y = FIREFLY_EDGE_INSET
let FIREFLY_MAX_Y = CFG.visual.screen.height - FIREFLY_EDGE_INSET
let FIREFLY_MIN_X = FIREFLY_EDGE_INSET
let FIREFLY_MAX_X = MENU_BG_CANVAS_W - FIREFLY_EDGE_INSET
const FIREFLY_SPEED_MIN = 12
const FIREFLY_SPEED_RANGE = 14
const FIREFLY_DIR_CHANGE_INTERVAL_MIN = 2.5
const FIREFLY_DIR_CHANGE_INTERVAL_RANGE = 3.5
const FIREFLY_TURN_SMOOTHNESS = 1.6
const FIREFLY_RADIUS_MIN = 1.7
const FIREFLY_RADIUS_RANGE = 1.4
const FIREFLY_GLOW_RADIUS_MULT = 3.0
const FIREFLY_TWINKLE_FREQ_MIN = 0.6
const FIREFLY_TWINKLE_FREQ_RANGE = 1.5
const FIREFLY_BASE_ALPHA_MIN = 0.45
const FIREFLY_BASE_ALPHA_RANGE = 0.45
const FIREFLY_COLOR_R = 244
const FIREFLY_COLOR_G = 192
const FIREFLY_COLOR_B = 96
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
// eye lifted LIFE_RAISE px off it, hovering over the ground.
//
const LIFE_HEIGHT = 287
let LIFE_WIDTH = LIFE_HEIGHT
let LIFE_X = Math.round(MENU_BG_CANVAS_W / 2 - LIFE_WIDTH / 2)
const LIFE_Y_SINK = 4
const LIFE_RAISE = 74
let LIFE_Y = MENU_BG_GROUND_Y - LIFE_HEIGHT + LIFE_Y_SINK - LIFE_RAISE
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
// On a phone or a tablet the hero and the newt are drawn
// READY_CREATURE_SCALE times their own size on this screen (they looked
// small beside the eye; at their own size, as in the levels, on a
// desktop: creatureScale, set as the scene starts): the hero scaled
// about the ground under him, his steps and pace grown with him (his feet
// never slide); the newt in a world of its own px (ReadyNewt cfg.scale).
//
const READY_CREATURE_SCALE = 1.5
let creatureScale = 1
//
// Height of the hero's eyes in its 96 px sprite (the watch aims from there).
//
const HERO_EYE_CANVAS_Y = 28
//
// Departure sequence. The hero watches the eye until the input has rested
// for HERO_N_MOUSE_STILL_DELAY seconds, then walks off-screen right in short
// bursts (a RANDOM 4–8 steps each, then a stop) — any mouse movement while
// it walks freezes it in a closed-eyes idle until the input rests again.
// The scene stays whole till it turns back at the right margin to look at
// the eye: then everything but the eye, the title and the texts goes out
// over DEPART_FADE_TIME s (see updateReadyDepartureFade), the newt with it
// (not drawn once less than NEWT_SEEN of the scene is left).
//
const HERO_N_MOUSE_STILL_DELAY = 10
const DEPART_FADE_TIME = 1.2
const NEWT_SEEN = 0.5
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
// Final beat: stop this far from the right edge, face the centre eye, then
// walk off-screen while the eye fades out over the same horizontal span.
//
const HERO_N_LOOK_LEFT_TRIGGER_MARGIN = 80
const HERO_N_LOOK_LEFT_DURATION = 5
const HERO_N_LOOK_LEFT_RUN_FRAME = 2
//
// Now drawn at the native 96px bake resolution (see HERO_N_SPRITE_SIZE),
// the same scale as the central illustration hero, so the lone hero
// reuses its HERO_FEET_PADDING for the same feet-on-the-ground-line fix.
// Lifted an extra few pixels above that so it stands a bit clear of the
// ground line while walking/standing on it.
//
const HERO_N_GROUND_LIFT_PX = 3
let HERO_N_GROUND_CENTER_Y = MENU_BG_GROUND_Y + HERO_FEET_PADDING - HERO_N_SPRITE_SIZE / 2 - HERO_N_GROUND_LIFT_PX
//
// Centered description layout. All narrative + section labels live in
// a single centred block placed BELOW the black horizon strip so the
// upper half of the canvas stays clean for the hint, title and the
// monster + hero illustration. Each text line uses anchor 'center'
// pinned at the canvas centre column.
//
let CENTER_X = Math.round(MENU_BG_CANVAS_W / 2)
let TITLE_TEXT_X = CENTER_X
//
// On short screens keep the title's letters clear of the eye's sprout.
//
const TITLE_TOP_Y = 130
const TITLE_EYE_GAP = 30
//
// Under a phone's status bar (or notch: the screen's top inset) the title's
// middle stays TITLE_UNDER_INSET px lower — its sprigs and letters clear of
// the clock and the icons (an iPhone's home-screen app draws the page under
// them).
//
const TITLE_UNDER_INSET = 62
let TITLE_TEXT_Y = TITLE_TOP_Y
//
// Description block geometry. Three-line narrative block vertically
// centred between the horizon line and the bottom hint.
//
const READY_DESC_LINES = [
  'Fear lives in each of us,',
  'but only a few dare to meet',
  'it face to face...'
]
const BLOCK_LINE_COUNT = 5
const TEXT_FONT_SIZE = 36
const TEXT_LINE_HEIGHT = 50
//
// Actual rendered block height: two inter-line gaps + one font height.
// Using font height (not line-height) for the last line gives the true
// visual bottom so the formula creates equal top/bottom gaps.
//
const BLOCK_HEIGHT = (BLOCK_LINE_COUNT - 1) * TEXT_LINE_HEIGHT + TEXT_FONT_SIZE
let AVAILABLE_H = HINT_Y - MENU_BG_GROUND_Y
let DESCRIPTION_START_Y = Math.round(MENU_BG_GROUND_Y + (AVAILABLE_H - BLOCK_HEIGHT) / 2) + 20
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
 * live kaplay viewport. Must run before recomputeMenuBgLayout()'s exports
 * are read, and before any of the sprite baking / field creation calls
 * below it — mirrors Forest's recomputeForestScreenLayout() pattern, since
 * "ready" now shares the native-resolution engine with menu/Forest/touch
 * lesson 0 (see engine-switch.js) instead of a fixed 1920x1080 canvas.
 * @param {Object} k - Kaplay inst
 */
function recomputeReadyLayout(k) {
  creatureScale = isTouchDevice() ? READY_CREATURE_SCALE : 1
  const shortScale = k.height() < READY_COMPACT_MAX_H ? k.height() / READY_VIEW_H : 1
  VIEW_SCALE = Math.min(shortScale, k.width() / READY_VIEW_MIN_W, 1)
  VIEW_W = Math.round(k.width() / VIEW_SCALE)
  VIEW_H = Math.round(k.height() / VIEW_SCALE)
  recomputeMenuBgLayout(VIEW_W, VIEW_H)
  HINT_Y = VIEW_H - HINT_BOTTOM_MARGIN
  FIREFLY_MIN_Y = FIREFLY_EDGE_INSET
  FIREFLY_MAX_Y = VIEW_H - FIREFLY_EDGE_INSET
  FIREFLY_MIN_X = FIREFLY_EDGE_INSET
  FIREFLY_MAX_X = MENU_BG_CANVAS_W - FIREFLY_EDGE_INSET
  LIFE_WIDTH = EyeHud.widthAt(EyeHud.EYE_ART.FOREST, LIFE_HEIGHT)
  LIFE_X = Math.round(MENU_BG_CANVAS_W / 2 - LIFE_WIDTH / 2)
  LIFE_Y = MENU_BG_GROUND_Y - LIFE_HEIGHT + LIFE_Y_SINK - LIFE_RAISE
  HERO_N_GROUND_CENTER_Y = MENU_BG_GROUND_Y + HERO_FEET_PADDING - HERO_N_SPRITE_SIZE / 2 - HERO_N_GROUND_LIFT_PX
  CENTER_X = Math.round(MENU_BG_CANVAS_W / 2)
  TITLE_TEXT_X = CENTER_X
  const top = Math.min(TITLE_TOP_Y, LIFE_Y - TITLE_EYE_GAP)
  const inset = topInset() * k.height() / pageHeight() / VIEW_SCALE
  TITLE_TEXT_Y = inset > 0 ? Math.max(top, inset + TITLE_UNDER_INSET) : top
  AVAILABLE_H = HINT_Y - MENU_BG_GROUND_Y
  DESCRIPTION_START_Y = Math.round(MENU_BG_GROUND_Y + (AVAILABLE_H - BLOCK_HEIGHT) / 2) + 20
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
    // Release the page controls and the newt's footfalls in either case.
    //
    const leave = () => {
      entry.left = true
      entry.stopInput?.()
      entry.stopNewt?.()
      entry.stopNight?.()
      Fullscreen.setBackVisible(true)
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
    // The forest pictures the baked background is made of (trees, stones,
    // mushrooms), and the newt's sheet.
    //
    await BakeCache.open(READY_BAKE_SCOPE)
    const art = loadMenuBackgroundArt()
    const kept = Object.values(readyBakeNames()).every(name => BakeCache.has(READY_BAKE_SCOPE, name))
    kept && art.catch(() => {})
    await Promise.all([kept ? null : art, ReadyNewt.load()])
    await BootLoader.yieldForGpu(1)
    if (entry.left) return
    //
    // Hero frames (shared by every hero; a no-op once baked on this k)
    //
    loadHeroSprites(k)
    CanvasBackdrop.applyCanvasBackdrop(k, CFG.visual.colors.ready.background)
    k.onSceneLeave(() => CanvasBackdrop.clearCanvasBackdrop(k))
    k.get("word-pile-text").forEach(obj => obj.destroy())
    k.get("word-pile-outline").forEach(obj => obj.destroy())
    k.get("flying-word").forEach(obj => obj.destroy())
    k.flyingWordsInstance = null
    const centerX = VIEW_W / 2
    const sound = Sound.create()
    Sound.startAudioContext(sound)
    const spiderState = {
      timer: 0,
      titleFlicker: 1,
      departureFade: 1
    }
    const bgPlane = k.add([
      k.rect(VIEW_W, VIEW_H),
      getColor(k, CFG.visual.colors.ready.background),
      k.pos(0, 0),
      k.fixed(),
      k.z(CFG.visual.zIndex.background)
    ])
    //
    // Combined static background — the darkened menu-bg picture plus the
    // bottom description text, baked once into a single full-screen sprite.
    //
    const ground = buildReadyStaticSprite(k)
    k.add([k.pos(0, 0), k.z(Z_SCENERY), { draw() { onDrawBg(k, spiderState, READY_STATIC_SPRITE) } }])
    k.add([k.pos(0, 0), k.z(Z_FRONT_STONES), { draw() { onDrawBg(k, spiderState, READY_STONES_SPRITE) } }])
    k.add([k.pos(0, 0), k.z(Z_SCENERY + 0.5), { draw() { onDrawDescription(k) } }])
    //
    // Twinkling star field overlaid on the baked menu-bg so the ready
    // scene gets a living night sky on top of the static composition.
    //
    const starField = createStarField()
    k.add([k.pos(0, 0), k.z(Z_STARS), { draw() { drawStarField(k, starField, spiderState) } }])
    //
    // Moon above the stars and behind the trees — baked without the moon in
    // the static bg so the disc and halo sit in front of any nearby twinkles.
    //
    buildReadyMoonSprite(k)
    k.add([k.pos(0, 0), k.z(Z_MOON), { draw() { onDrawMoon(k, spiderState) } }])
    //
    // Wandering fireflies — flicker through the lower sky band among
    // the front-layer tree silhouettes, never rising above the canopy.
    //
    const fireflyField = createFireflyField()
    k.add([k.pos(0, 0), k.z(Z_FIREFLIES), {
      update() { updateFireflyField(k, fireflyField) },
      draw() { drawFireflyField(k, fireflyField) }
    }])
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
    // drawn here, off the GPU again with the scene (a level loads its own
    // small one).
    //
    EyeHud.load(k, EyeHud.EYE_ART.FOREST, LIFE_HEIGHT)
    k.onSceneLeave(() => EyeHud.unload(k, EyeHud.EYE_ART.FOREST))
    const readyEyeState = { blink: EyeHud.create(k), hero: null }
    k.add([k.pos(0, 0), k.z(Z_ILLUSTRATION), { draw() { onDrawIllustration(k, readyEyeState) } }])
    //
    // Hint text — the keys on desktop, a tap anywhere on touch devices.
    //
    const hintRgb = parseHex(CFG.visual.colors.ready.hint)
    const hintCfg = { k, centerX, y: HINT_Y, fontSize: HINT_FONT_SIZE, color: hintRgb, z: Z_HINT }
    const hint = isTouchDevice()
      ? createTouchHint(hintCfg)
      : renderHintWithEnter({ ...hintCfg, prefix: 'press Space or ', suffix: ' to start', onTap: () => exitToMenu() })
    //
    // The title's letters, one baked sprite, and the sprigs growing out of
    // them.
    //
    const title = bakeReadyTitle(k)
    const hero = createReadyHero(k)
    readyEyeState.hero = hero
    //
    // The blind newt darting to and fro over the moss and the stones on the
    // ground (it never bites the hero), the hero walking that ground too.
    //
    const newt = ReadyNewt.create({ k, w: VIEW_W, h: VIEW_H, ground, scale: creatureScale, sfx: sound, heard: () => spiderState.departureFade > NEWT_SEEN, ear: () => resolveReadyEyeLookTarget(hero) })
    entry.stopNewt = () => ReadyNewt.destroy(newt)
    hero.walkY = x => ReadyNewt.walkY(newt, x)
    hero.groundAt = x => heroGroundAt(hero, newt, x)
    standOnGround(hero)
    k.add([k.pos(0, 0), k.z(Z_NEWT), {
      update() { ReadyNewt.onUpdate(newt, k.dt()) },
      draw() { spiderState.departureFade > NEWT_SEEN && ReadyNewt.onDraw(newt) }
    }])
    k.add([k.pos(0, 0), k.z(Z_TITLE), { draw() { onDrawTitle(k, spiderState, title) } }])
    //
    // Shared input-stillness tracker driving the hero departure logic.
    // Both mouse motion and key presses count as player activity.
    //
    const heroLetterState = { lastMouseX: -1, lastMouseY: -1, mouseMoved: false, mouseStillTime: 0, keyPulse: false, heroGoneTime: 0, heroGoneExited: false, leave: { wanted: false, asked: false, ambient } }
    k.add([k.z(Z_LEAVE_SNAP), { draw() { snapOnLeave(k, heroLetterState.leave) } }])
    k.onKeyPress(() => { heroLetterState.keyPulse = true })
    let hintFlickerTime = HINT_FLICKER_DURATION
    let hintDirection = -1
    let titleFlickerPhase = 0
    k.onUpdate(() => {
      const dt = k.dt()
      spiderState.timer += dt
      updateReadyHero(k, hero, spiderState, heroLetterState, sound, dt)
      EyeHud.onUpdate(readyEyeState.blink, dt)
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
      hint.setOpacity(hintOp)
      //
      // Title subtle flicker
      //
      titleFlickerPhase += dt * TITLE_FLICKER_SPEED
      const titleFlicker = TITLE_FLICKER_MIN + (TITLE_FLICKER_MAX - TITLE_FLICKER_MIN) * (0.5 + 0.5 * Math.sin(titleFlickerPhase))
      spiderState.titleFlicker = titleFlicker
      bgPlane.opacity = spiderState.departureFade ?? 1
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
          const op = spiderState.departureFade ?? 1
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
    isTouchDevice() && k.onTouchEnd(exitToMenu)
    //
    // A left click goes to the menu too (the mouse itself stays hidden).
    //
    const stopMouse = NoMouse.onMousePress(exitToMenu)
    entry.stopInput = () => {
      startGameInputCancel.cancel()
      stopMouse()
    }
    k.onSceneLeave(() => {
      //
      // Its screen-sized pictures are baked on every entry: they go off
      // the GPU with the scene, not stay there under the menu and levels.
      //
      READY_SCREEN_SPRITES.forEach(name => unloadSprite(k, name))
      releasePictureWork()
    })
    //
    // Built: once drawn, the loader goes (it covered this screen's
    // pictures coming in) and the menu's pictures load while it shows.
    //
    await showReadyScreen(k)
  }
}
//
// Draws a full-screen baked layer of the background (the combined static
// one or the big stones in front: full opacity — the darkening is already
// baked in), fading with the hero's departure.
//
function onDrawBg(k, spiderState, sprite) {
  const op = spiderState?.departureFade ?? 1
  if (op <= 0.001) return
  k.drawSprite({
    sprite,
    pos: k.vec2(-edgeOverscan(), -edgeOverscan()),
    width: VIEW_W + edgeOverscan() * 2,
    height: VIEW_H + edgeOverscan() * 2,
    opacity: op
  })
}
//
// The description under the ground stays while everything else fades with
// the hero's departure (its own sprite, drawn at full opacity).
//
function onDrawDescription(k) {
  k.drawSprite({ sprite: READY_DESC_SPRITE, pos: k.vec2(0, 0), width: VIEW_W, height: VIEW_H })
}
//
// Bakes every static element of the ready scene into ONE full-screen
// canvas and loads it as a sprite: the scene background colour, the
// menu-bg picture (moon, tree layers, rocks, roots, mushrooms) at the
// darkening alpha the scene used to apply per frame, and the centred
// description block with its drop shadow. Returns the ground its newt
// walks (the moss and the stones' tops: each column's Y).
//
function buildReadyStaticSprite(k) {
  const names = readyBakeNames()
  const kept = keptReadyBackground(k, names)
  if (kept) {
    buildReadyDescriptionSprite(k)
    return kept
  }
  const { canvas, ctx } = newBakeCanvas(MENU_BG_CANVAS_W, MENU_BG_CANVAS_H)
  //
  // Base fill, the darkened picture behind the front plane, then the front
  // plane dimmed with no haze (see READY_FRONT_DIM).
  //
  ctx.fillStyle = CFG.visual.colors.ready.background
  ctx.fillRect(0, 0, MENU_BG_CANVAS_W, MENU_BG_CANVAS_H)
  const { back, front, over, ground } = generateMenuBackgroundLayers(CFG.visual.colors.ready.background, { skipMoon: true, clearSky: true, treeNight: READY_TREE_NIGHT, sharpTrees: true, treeGap: READY_TREE_GAP, backTrees: READY_BACK_TREES, walk: true })
  ctx.globalAlpha = READY_BG_DARKEN_ALPHA
  ctx.drawImage(back, 0, 0)
  ctx.globalAlpha = 1
  dimFrontPlane(front)
  buildReadyStonesSprite(k, over, names.stones)
  ctx.drawImage(front, 0, 0)
  paintNightSoil(ctx)
  //
  // Only the scenery stays: the sky is cut away (transparent) so the stars
  // and the moon drawn under this sprite show through it.
  //
  back.getContext('2d').drawImage(front, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(back, 0, 0)
  ctx.globalCompositeOperation = 'source-over'
  for (const layer of [back, front]) {
    layer.width = 0
    layer.height = 0
  }
  paintVignette(ctx)
  //
  // Bottom description block — centred lines with a glow-style drop shadow
  // (single black copy offset right+down), on its own sprite.
  //
  k.loadSprite(READY_STATIC_SPRITE, canvas, bakeSpriteOpts())
  BakeCache.keepImage(READY_BAKE_SCOPE, names.picture, canvas)
  BakeCache.keepJson(READY_BAKE_SCOPE, names.ground, Array.from(ground, y => (Number.isNaN(y) ? null : y)))
  BakeCache.save(READY_BAKE_SCOPE)
  canvas.width = 0
  canvas.height = 0
  buildReadyDescriptionSprite(k)
  return ground
}
//
// The kept bakes' names, by the bake's size (the screen's: see
// newBakeCanvas).
//
function readyBakeNames() {
  const size = `${Math.round(MENU_BG_CANVAS_W * VIEW_SCALE)}x${Math.round(MENU_BG_CANVAS_H * VIEW_SCALE)}`
  return { picture: `${READY_STATIC_SPRITE}-${size}`, stones: `${READY_STONES_SPRITE}-${size}`, ground: `ready-ground-${size}` }
}
//
// The background and its front stones loaded as kept, and the ground line
// under them (NaN kept as null); null unless all three were kept.
//
function keptReadyBackground(k, names) {
  const ground = BakeCache.json(READY_BAKE_SCOPE, names.ground)
  const picture = ground && BakeCache.image(READY_BAKE_SCOPE, names.picture)
  const stones = picture && BakeCache.image(READY_BAKE_SCOPE, names.stones)
  BakeCache.release(READY_BAKE_SCOPE)
  if (!stones) return null
  k.loadSprite(READY_STATIC_SPRITE, picture, bakeSpriteOpts())
  k.loadSprite(READY_STONES_SPRITE, stones, bakeSpriteOpts())
  return Float32Array.from(ground, y => y ?? NaN)
}
//
// The soil under the ground line laid over with the night soil (see
// SOIL_ALPHA), deeper toward the bottom.
//
function paintNightSoil(ctx) {
  const deep = ctx.createLinearGradient(0, MENU_BG_GROUND_Y, 0, MENU_BG_CANVAS_H)
  const soil = parseHex(CFG.visual.colors.ready.soil)
  deep.addColorStop(0, `rgba(${soil.join(',')}, ${SOIL_ALPHA})`)
  deep.addColorStop(1, `rgba(${soil.join(',')}, ${SOIL_DEEP_ALPHA})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = deep
  ctx.fillRect(0, MENU_BG_GROUND_Y, MENU_BG_CANVAS_W, MENU_BG_CANVAS_H - MENU_BG_GROUND_Y)
  ctx.globalCompositeOperation = 'source-over'
}
//
// Darkens the front plane toward the night's teal-black (the night soil's
// colour, READY_FRONT_DIM of the way): a share of black over its own
// pixels only, so its darks stay dark and its colours keep their contrast.
//
function dimFrontPlane(front) {
  const fctx = front.getContext('2d')
  fctx.globalCompositeOperation = 'source-atop'
  fctx.globalAlpha = READY_FRONT_DIM
  fctx.fillStyle = CFG.visual.colors.ready.soil
  fctx.fillRect(0, 0, front.width, front.height)
}
//
// The big ground stones on their own sprite (in front of the hero and the
// newt), dimmed as the front plane and darkened at the corners as the rest;
// their layer let go of.
//
function buildReadyStonesSprite(k, over, name) {
  const { canvas, ctx } = newBakeCanvas(MENU_BG_CANVAS_W, MENU_BG_CANVAS_H)
  dimFrontPlane(over)
  ctx.drawImage(over, 0, 0)
  over.width = 0
  over.height = 0
  ctx.globalCompositeOperation = 'source-atop'
  paintVignette(ctx)
  k.loadSprite(READY_STONES_SPRITE, canvas, bakeSpriteOpts())
  BakeCache.keepImage(READY_BAKE_SCOPE, name, canvas)
  canvas.width = 0
  canvas.height = 0
}
//
// The corners darkened (see VIGNETTE_ALPHA).
//
function paintVignette(ctx) {
  const half = Math.hypot(MENU_BG_CANVAS_W, MENU_BG_CANVAS_H) * HALF_SHARE
  const dark = ctx.createRadialGradient(CENTER_X, MENU_BG_CANVAS_H * HALF_SHARE, half * VIGNETTE_FROM, CENTER_X, MENU_BG_CANVAS_H * HALF_SHARE, half)
  dark.addColorStop(0, 'rgba(0, 0, 0, 0)')
  dark.addColorStop(1, `rgba(0, 0, 0, ${VIGNETTE_ALPHA})`)
  ctx.fillStyle = dark
  ctx.fillRect(0, 0, MENU_BG_CANVAS_W, MENU_BG_CANVAS_H)
}
function buildReadyDescriptionSprite(k) {
  const { canvas, ctx } = newBakeCanvas(MENU_BG_CANVAS_W, MENU_BG_CANVAS_H)
  ctx.font = `${TEXT_FONT_SIZE}px ${CAPTION_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let cursorY = DESCRIPTION_START_Y + 40
  for (const line of READY_DESC_LINES) {
    ctx.fillStyle = '#000000'
    ctx.fillText(line, CENTER_X + READY_TEXT_SHADOW_OFFSET, cursorY + READY_TEXT_SHADOW_OFFSET)
    ctx.fillStyle = CFG.visual.colors.ready.text
    ctx.fillText(line, CENTER_X, cursorY)
    cursorY += TEXT_LINE_HEIGHT
  }
  k.loadSprite(READY_DESC_SPRITE, canvas, bakeSpriteOpts())
  canvas.width = 0
  canvas.height = 0
}
//
// The touch hint line: a live text at 1:1, or on a scaled-down view a smooth
// bake of it (like the description), with the same setOpacity.
//
function createTouchHint(cfg) {
  if (VIEW_SCALE === 1) return renderHintLine({ ...cfg, text: TOUCH_HINT })
  const { k, centerX, y, fontSize, color, z } = cfg
  const font = `${fontSize}px ${CFG.visual.fonts.regularFull}`
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = font
  const w = Math.ceil(probe.measureText(TOUCH_HINT).width) + TOUCH_HINT_PAD * 2
  const h = fontSize + TOUCH_HINT_PAD * 2
  const { canvas, ctx } = newBakeCanvas(w, h)
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#000000'
  ctx.fillText(TOUCH_HINT, w / 2 + TOUCH_HINT_SHADOW_OFFSET, h / 2 + TOUCH_HINT_SHADOW_OFFSET)
  ctx.fillStyle = `rgb(${color.join(',')})`
  ctx.fillText(TOUCH_HINT, w / 2, h / 2)
  k.loadSprite(TOUCH_HINT_SPRITE, canvas, bakeSpriteOpts())
  const hint = { k, x: centerX, y, w, h, opacity: 1 }
  k.add([k.z(z), { draw() { drawTouchHint(hint) } }])
  return { setOpacity: op => (hint.opacity = op) }
}
function drawTouchHint(hint) {
  hint.k.drawSprite({ sprite: TOUCH_HINT_SPRITE, pos: hint.k.vec2(hint.x, hint.y), anchor: 'center', width: hint.w, height: hint.h, opacity: hint.opacity })
}
//
// A canvas for a bake of w × h view px. On a scaled-down view it holds the
// picture at the screen's own resolution (the context pre-scaled), and the
// sprite samples smoothly (bakeSpriteOpts): text and the title rim keep
// their rounded, anti-aliased edges instead of losing every other pixel to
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
// Bakes the menu moon onto a transparent full-screen sprite so the ready
// scene can draw it above the star field (same geometry as the menu bg).
//
function buildReadyMoonSprite(k) {
  const { canvas, ctx } = newBakeCanvas(MENU_BG_CANVAS_W, MENU_BG_CANVAS_H)
  drawMenuMoon(ctx)
  k.loadSprite(READY_MOON_SPRITE, canvas, bakeSpriteOpts())
  canvas.width = 0
  canvas.height = 0
}
//
// Pre-computes the star field once per scene enter so the per-frame
// drawer only modulates alpha. Returns an array of star descriptors
// with viewport-pixel positions, so the field follows window resizes
// implicitly via the same pos-recompute path the rest of the scene
// uses (re-entering the scene rebuilds the field).
//
function createStarField() {
  const w = VIEW_W
  const h = VIEW_H
  const stars = []
  //
  // Moon-zone repulsion: stars whose centre falls within
  // `MENU_BG_MOON_HALO_KEEPOUT + MOON_ZONE_MARGIN` of the moon centre get
  // re-rolled up to a few times. Avoids visual clutter around the moon's halo.
  //
  const moonCx = MENU_BG_MOON_CENTER_X
  const moonCy = MENU_BG_MOON_CENTER_Y
  const moonRadius = MENU_BG_MOON_HALO_KEEPOUT + MOON_ZONE_MARGIN
  const xMin = STAR_AREA_LEFT_RATIO * w
  const xMax = STAR_AREA_RIGHT_RATIO * w
  const yMin = STAR_AREA_TOP_RATIO * h
  const yMax = STAR_AREA_BOTTOM_RATIO * h
  const tryPlace = () => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const x = xMin + Math.random() * (xMax - xMin)
      const y = yMin + Math.random() * (yMax - yMin)
      if (Math.hypot(x - moonCx, y - moonCy) > moonRadius) return { x, y }
    }
    return null
  }
  //
  // Small twinkling dots — the bulk of the field
  //
  for (let i = 0; i < STAR_COUNT_SMALL; i++) {
    const pos = tryPlace()
    if (!pos) continue
    stars.push(buildStar(pos.x, pos.y, false))
  }
  //
  // Larger stars with cross flares — sparse highlights
  //
  for (let i = 0; i < STAR_COUNT_LARGE; i++) {
    const pos = tryPlace()
    if (!pos) continue
    stars.push(buildStar(pos.x, pos.y, true))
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
    r: STAR_WHITE,
    g: STAR_WHITE,
    b: STAR_WHITE,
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
function drawStarField(k, stars, spiderState) {
  const sceneOp = spiderState?.departureFade ?? 1
  if (sceneOp <= 0.001) return
  const time = k.time()
  for (const star of stars) {
    //
    // Twinkle: sin gives [-1, 1]; remap to [0.25, 1] so even the dim
    // part of the cycle keeps the star visible (avoids strobe-like
    // on/off flicker which reads as broken pixels).
    //
    const cycle = 0.5 * (1 + Math.sin(time * star.twinkleFreq + star.twinklePhase))
    const alpha = star.baseAlpha * (0.25 + 0.75 * cycle)
    const color = k.rgb(star.r, star.g, star.b)
    //
    // Large stars get a wider, brighter dot during the peak of the
    // twinkle cycle (`radius * (1 + 0.6 * cycle)`) instead of an
    // explicit cross flare — keeps the field free of vertical /
    // horizontal lines while still letting big stars feel "bright".
    //
    const radius = star.isLarge ? star.radius * (1 + 0.6 * cycle) : star.radius
    k.drawCircle({
      pos: k.vec2(star.x, star.y),
      radius,
      color,
      opacity: alpha * sceneOp
    })
  }
}
//
// Moon overlay — drawn above the star field so the disc occludes twinkles.
// Full opacity (not READY_BG_DARKEN_ALPHA) so stars cannot show through the disc.
//
function onDrawMoon(k, spiderState) {
  const op = spiderState?.departureFade ?? 1
  if (op <= 0.001) return
  const over = edgeOverscan()
  k.drawSprite({
    sprite: READY_MOON_SPRITE,
    pos: k.vec2(-over, -over),
    width: MENU_BG_CANVAS_W + over * 2,
    height: MENU_BG_CANVAS_H + over * 2,
    opacity: op
  })
}
//
// Draws the title (see TITLE_FONT_SIZE) on its place, at its soft flicker:
// its sprigs first, swaying, then its letters over their feet.
//
function onDrawTitle(k, spiderState, title) {
  const op = spiderState.titleFlicker ?? 1
  if (op <= 0.001) return
  const t = spiderState.timer
  const gust = GUST_LEAST + (1 - GUST_LEAST) * (HALF_SHARE + HALF_SHARE * Math.sin(t * GUST_HZ))
  for (let i = 0; i < title.sprigs.length; i++) {
    const sprig = title.sprigs[i]
    const sway = Math.sin(t * SPRIG_HZ + i * SPRIG_PHASE) * SPRIG_SWAY * gust
    k.drawSprite({ sprite: SPRIG_SPRITE, frame: sprig.kind, pos: k.vec2(TITLE_TEXT_X + sprig.x, TITLE_TEXT_Y + sprig.y), anchor: 'bot', angle: (sprig.lean + sway) * DEG, width: SPRIG_CELL, height: SPRIG_CELL, opacity: op, fixed: true })
  }
  k.drawSprite({ sprite: TITLE_SPRITE, pos: k.vec2(TITLE_TEXT_X - title.ox, TITLE_TEXT_Y - title.oy), width: title.w, height: title.h, opacity: op, fixed: true })
}
//
// The title for a live k (baked once): its letters' sprite — its size and
// where the middle of its letters lies in it (ox, oy), the sprouted
// letters' rootlets under them — and its sprigs, each where its foot
// stands off that middle (x, y), its lean and its picture's kind.
//
function bakeReadyTitle(k) {
  if (titleFor.has(k)) return titleFor.get(k)
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = TITLE_FONT
  probe.letterSpacing = `${TITLE_SPACING}px`
  const w = Math.ceil(probe.measureText(INSTRUCTIONS_TITLE).width) + TITLE_PAD * 2
  const h = TITLE_FONT_SIZE + TITLE_PAD * 2
  const spots = sprigSpots(readTitleInk(w, h))
  const title = { w, h, ox: w / 2, oy: h / 2, sprigs: spots.map(spot => ({ x: spot.x - w / 2, y: spot.y - h / 2, lean: spot.lean, kind: spot.kind })) }
  const { canvas, ctx } = newBakeCanvas(w, h)
  spots.forEach(spot => ROOTLETS.forEach(root => drawRootlet(ctx, spot.footX + root.dx, spot.footY - ROOT_SINK, root, spot.side)))
  drawTitleText(ctx, title)
  k.loadSprite(TITLE_SPRITE, canvas, bakeSpriteOpts())
  canvas.width = 0
  canvas.height = 0
  bakeSprigSheet(k)
  titleFor.set(k, title)
  return title
}
//
// The title's letters: their glow first (TITLE_GLOW_PASSES blurred golden
// copies; none: the bare letters), then the letters lit cream at the top,
// golden at the foot.
//
function drawTitleText(ctx, title, glow = true) {
  const colors = CFG.visual.colors.ready
  const x = title.ox + TITLE_SPACING / 2
  const y = title.oy
  ctx.font = TITLE_FONT
  ctx.letterSpacing = `${TITLE_SPACING}px`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.save()
  ctx.shadowColor = colors.titleDeep
  ctx.shadowBlur = TITLE_GLOW
  ctx.fillStyle = colors.titleDeep
  for (let i = 0; i < TITLE_GLOW_PASSES && glow; i++) ctx.fillText(INSTRUCTIONS_TITLE, x, y)
  ctx.restore()
  const lit = ctx.createLinearGradient(0, y - TITLE_FONT_SIZE / 2, 0, y + TITLE_FONT_SIZE / 2)
  lit.addColorStop(0, colors.title)
  lit.addColorStop(1, colors.titleDeep)
  ctx.fillStyle = lit
  ctx.fillText(INSTRUCTIONS_TITLE, x, y)
}
//
// The title's bare letters on a picture w × h px, read once (never off a
// canvas the GPU has drawn): their ink (`px`) and where each letter's
// cell begins (`cells`: the x of its left edge; one more, the last
// letter's right edge).
//
function readTitleInk(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  drawTitleText(ctx, { ox: w / 2, oy: h / 2 }, false)
  const left = w / 2 + TITLE_SPACING / 2 - ctx.measureText(INSTRUCTIONS_TITLE).width / 2
  const cells = Array.from({ length: INSTRUCTIONS_TITLE.length + 1 }, (_, i) => Math.round(left + ctx.measureText(INSTRUCTIONS_TITLE.slice(0, i)).width))
  return { px: ctx.getImageData(0, 0, w, h).data, w, h, cells }
}
//
// Where the title's sprigs stand (see SPRIGS), in the ink's picture: each
// just inside its letter's edge on its side, on the top of the ink there
// (x, y: sunk SPRIG_SINK px into it) — with its lean, kind and side, and
// the letter's foot nearest it (footX, footY), where its rootlets hang. A
// letter with no ink is left out.
//
function sprigSpots(ink) {
  const spots = []
  for (const sprig of SPRIGS) {
    const x1 = ink.cells[sprig.letter]
    const x2 = ink.cells[sprig.letter + 1] - 1
    const edge = edgeColumn(ink, x1, x2, sprig.side)
    if (edge < 0) continue
    const x = inkTop(ink, edge - sprig.side * SPRIG_IN) < 0 ? edge : edge - sprig.side * SPRIG_IN
    const foot = footOf(ink, x1, x2, x)
    spots.push({ x, y: inkTop(ink, x) + SPRIG_SINK, lean: sprig.lean, kind: sprig.kind, side: sprig.side, footX: foot.x, footY: foot.y })
  }
  return spots
}
//
// The first inked column of a letter's cell (x1 … x2) from its left
// (side -1) or its right (1); -1: none.
//
function edgeColumn(ink, x1, x2, side) {
  for (let x = side < 0 ? x1 : x2; x >= x1 && x <= x2; x -= side) if (inkTop(ink, x) >= 0) return x
  return -1
}
//
// A letter's foot nearest column `near`: of the columns of its cell whose
// ink reaches its lowest row (FOOT_SLACK px of leeway), the nearest one,
// and that row.
//
function footOf(ink, x1, x2, near) {
  let low = -1
  for (let x = x1; x <= x2; x++) low = Math.max(low, inkBottom(ink, x))
  let best = -1
  for (let x = x1; x <= x2; x++) {
    if (inkBottom(ink, x) < low - FOOT_SLACK) continue
    best = best < 0 || Math.abs(x - near) < Math.abs(best - near) ? x : best
  }
  return { x: best, y: low }
}
function inkTop(ink, x) {
  if (x < 0 || x >= ink.w) return -1
  for (let y = 0; y < ink.h; y++) if (isInked(ink, x, y)) return y
  return -1
}
function inkBottom(ink, x) {
  for (let y = ink.h - 1; y >= 0; y--) if (isInked(ink, x, y)) return y
  return -1
}
function isInked(ink, x, y) {
  return ink.px[(y * ink.w + x) * RGBA + RGBA - 1] >= BYTE_MAX * SPRIG_INK
}
//
// One rootlet down from (x, y) (see ROOTLETS; `side` mirrors its drift):
// thinning strokes, a hair off its middle.
//
function drawRootlet(ctx, x, y, root, side) {
  const lean = root.lean * -side
  ctx.strokeStyle = CFG.visual.colors.ready.twig
  ctx.lineCap = 'round'
  let px = x
  let py = y
  for (let i = 1; i <= ROOT_STEPS; i++) {
    const u = i / ROOT_STEPS
    const nx = x + lean * u + Math.sin(u * Math.PI * 2) * ROOT_WAVE
    const ny = y + root.long * u
    ctx.lineWidth = ROOT_W + (ROOT_TIP - ROOT_W) * u
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(nx, ny)
    ctx.stroke()
    px = nx
    py = ny
  }
  ctx.lineWidth = ROOT_TIP
  ctx.beginPath()
  ctx.moveTo(x + lean * HALF_SHARE, y + root.long * HALF_SHARE)
  ctx.lineTo(x + lean * HALF_SHARE + Math.sign(lean) * ROOT_HAIR, y + root.long * HALF_SHARE + ROOT_HAIR * HALF_SHARE)
  ctx.stroke()
}
//
// The sprigs' pictures side by side on one sheet (see SPRIG_KINDS).
//
function bakeSprigSheet(k) {
  const { canvas, ctx } = newBakeCanvas(SPRIG_CELL * SPRIG_KINDS.length, SPRIG_CELL)
  SPRIG_KINDS.forEach((kind, i) => drawSprig(ctx, kind, (i + HALF_SHARE) * SPRIG_CELL, SPRIG_CELL))
  k.loadSprite(SPRIG_SPRITE, canvas, { sliceX: SPRIG_KINDS.length, sliceY: 1, anims: {}, singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
}
//
// One sprig up from its foot at (x, y) (see the header): its stem, its
// leaves on it, its bud at its tip.
//
function drawSprig(ctx, kind, x, y) {
  const colors = CFG.visual.colors.ready
  const stem = stemOf(kind, x, y)
  drawStem(ctx, stem, colors)
  kind.leaves.forEach(leaf => drawLeaf(ctx, stem[leaf.at * STEM_STEPS], leaf.side, leaf.len, colors))
  drawBud(ctx, stem[stem.length - 1], colors)
}
//
// A sprig's stem: a Catmull-Rom curve through its kind's points (STEM_STEPS
// points a stretch), each with the way it heads there (a, rad).
//
function stemOf(kind, x, y) {
  const p = kind.twig.map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
  const pts = []
  for (let i = 0; i < p.length - 1; i++) {
    for (let s = 0; s < STEM_STEPS; s++) pts.push(catmullAt(p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)], s / STEM_STEPS))
  }
  pts.push({ ...p[p.length - 1] })
  for (let i = 0; i < pts.length; i++) {
    const from = pts[Math.max(0, i - 1)]
    const to = pts[Math.min(pts.length - 1, i + 1)]
    pts[i].a = Math.atan2(to.y - from.y, to.x - from.x)
  }
  return pts
}
function catmullAt(p0, p1, p2, p3, t) {
  return { x: catmull(p0.x, p1.x, p2.x, p3.x, t), y: catmull(p0.y, p1.y, p2.y, p3.y, t) }
}
function catmull(a, b, c, d, t) {
  return HALF_SHARE * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
}
//
// The stem: its outline from its foot's thickness to its tip's, bark
// going green up it, a lit line along its left.
//
function drawStem(ctx, pts, colors) {
  const n = pts.length - 1
  const sides = pts.map((p, i) => ({ p, half: (STEM_FOOT + (STEM_TIP - STEM_FOOT) * i / n) * HALF_SHARE, nx: -Math.sin(p.a), ny: Math.cos(p.a) }))
  const bark = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[n].x, pts[n].y)
  bark.addColorStop(0, colors.twig)
  bark.addColorStop(1, colors.sproutDark)
  ctx.fillStyle = bark
  ctx.beginPath()
  sides.forEach((s, i) => (i ? ctx.lineTo(s.p.x + s.nx * s.half, s.p.y + s.ny * s.half) : ctx.moveTo(s.p.x + s.nx * s.half, s.p.y + s.ny * s.half)))
  for (let i = n; i >= 0; i--) ctx.lineTo(sides[i].p.x - sides[i].nx * sides[i].half, sides[i].p.y - sides[i].ny * sides[i].half)
  ctx.closePath()
  ctx.fill()
  ctx.save()
  ctx.globalAlpha = STEM_LIT_ALPHA
  ctx.strokeStyle = colors.twigLight
  ctx.lineWidth = STEM_LIT
  ctx.lineCap = 'round'
  ctx.beginPath()
  sides.forEach((s, i) => (i ? ctx.lineTo(s.p.x - s.nx * s.half * HALF_SHARE, s.p.y - s.ny * s.half * HALF_SHARE) : ctx.moveTo(s.p.x - s.nx * s.half * HALF_SHARE, s.p.y - s.ny * s.half * HALF_SHARE)))
  ctx.stroke()
  ctx.restore()
}
//
// One leaf out of the stem at `at`, `len` px long to `side` (see the
// header): its stalk, then its blade — its upper edge (the sky's side,
// either way it points) lit.
//
function drawLeaf(ctx, at, side, len, colors) {
  const a = at.a + side * LEAF_OUT
  const stalk = len * PETIOLE
  const blade = len - stalk
  ctx.save()
  ctx.translate(at.x, at.y)
  ctx.rotate(a)
  ctx.scale(1, Math.cos(a) > 0 ? -1 : 1)
  ctx.strokeStyle = colors.sproutDark
  ctx.lineWidth = STEM_TIP
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(stalk, 0)
  ctx.stroke()
  ctx.translate(stalk, 0)
  drawBlade(ctx, blade, colors)
  ctx.restore()
}
//
// A leaf's blade `len` px long from the origin along +x, its upper (+y)
// half the lit one: filled light to dark across it, rimmed, its midrib
// and side veins.
//
function drawBlade(ctx, len, colors) {
  const up = len * LEAF_WIDE * (HALF_SHARE + LEAF_ASYM)
  const down = len * LEAF_WIDE * (HALF_SHARE - LEAF_ASYM)
  const tip = len * LEAF_CURL
  const shade = ctx.createLinearGradient(0, up, 0, -down)
  shade.addColorStop(0, colors.sproutLight)
  shade.addColorStop(HALF_SHARE, colors.sprout)
  shade.addColorStop(1, colors.sproutDark)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(len * BLADE_UP[0], up * BLADE_UP[1], len * BLADE_UP[2], up * BLADE_UP[3], len, tip)
  ctx.bezierCurveTo(len * BLADE_DOWN[0], -down * BLADE_DOWN[1], len * BLADE_DOWN[2], -down * BLADE_DOWN[3], 0, 0)
  ctx.fillStyle = shade
  ctx.fill()
  ctx.lineWidth = LEAF_RIM
  ctx.strokeStyle = colors.sproutEdge
  ctx.stroke()
  ctx.globalAlpha = RIB_ALPHA
  ctx.strokeStyle = colors.sproutLight
  ctx.lineWidth = VEIN_W
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(len * HALF_SHARE, tip * HALF_SHARE * HALF_SHARE, len * LEAF_RIB, tip * LEAF_RIB * LEAF_RIB)
  ctx.stroke()
  ctx.globalAlpha = VEIN_ALPHA
  ctx.strokeStyle = colors.sproutDark
  ctx.beginPath()
  for (let k = 1; k <= LEAF_VEINS; k++) {
    const u = k / (LEAF_VEINS + 1) * LEAF_RIB
    const y = tip * u * u
    ctx.moveTo(len * u, y)
    ctx.lineTo(len * (u + VEIN_RUN), y + up * VEIN_REACH * (1 - u))
    ctx.moveTo(len * u, y)
    ctx.lineTo(len * (u + VEIN_RUN), y - down * VEIN_REACH * (1 - u))
  }
  ctx.stroke()
}
//
// The bud at the stem's tip `at`, heading on its way: a pale teardrop,
// rimmed, its two folded leaves' seam down its middle.
//
function drawBud(ctx, at, colors) {
  const w = BUD_LEN * BUD_WIDE * HALF_SHARE
  ctx.save()
  ctx.translate(at.x, at.y)
  ctx.rotate(at.a)
  ctx.beginPath()
  ctx.moveTo(0, -w * BUD_FOOT)
  ctx.quadraticCurveTo(BUD_LEN * BUD_BELLY, -w * BUD_SWELL, BUD_LEN, 0)
  ctx.quadraticCurveTo(BUD_LEN * BUD_BELLY, w * BUD_SWELL, 0, w * BUD_FOOT)
  ctx.closePath()
  ctx.fillStyle = colors.sproutLight
  ctx.fill()
  ctx.lineWidth = LEAF_RIM
  ctx.strokeStyle = colors.sproutEdge
  ctx.stroke()
  ctx.globalAlpha = VEIN_ALPHA
  ctx.strokeStyle = colors.sproutDark
  ctx.lineWidth = VEIN_W
  ctx.beginPath()
  ctx.moveTo(BUD_LEN * BUD_SEAM[0], 0)
  ctx.lineTo(BUD_LEN * BUD_SEAM[1], 0)
  ctx.stroke()
  ctx.restore()
}
//
// Draws the center illustration: the watching eye centred on the horizon,
// its pupil on the hero.
//
function onDrawIllustration(k, readyEyeState) {
  const target = resolveReadyEyeLookTarget(readyEyeState?.hero)
  EyeHud.onDraw(k, {
    art: EyeHud.EYE_ART.FOREST,
    x: LIFE_X,
    y: LIFE_Y,
    height: LIFE_HEIGHT,
    frame: readyEyeState.blink.frame,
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
// Lone hero state — starts on the ground line right of the eye, watching it.
//
function createReadyHero(k) {
  return {
    heroLegs: createRunLegs(k),
    heroStandLegs: createStandLegs(k),
    heroPhase: 'watch',
    heroX: LIFE_X + LIFE_WIDTH + HERO_WATCH_GAP_X + HERO_CHAR_WIDTH * creatureScale / 2,
    heroY: HERO_N_GROUND_CENTER_Y,
    heroRunFrame: 0,
    heroRunTimer: 0,
    heroBurstDuration: HERO_N_STEP_DURATION * HERO_N_RUN_STEPS_MIN,
    heroFrameTimer: 0,
    heroPauseTimer: 0,
    heroWakeTimer: 0,
    heroGone: false,
    heroLookLeftDone: false,
    heroLookLeftTimer: 0
  }
}

//
// ────────── Animated overlay helpers (clouds / fireflies / ambient sound) ──────────
//
// Each helper pair (`create…` + `update…` / `draw…`) builds its data
// once on scene enter and then updates/draws it per frame. State stays
// inside the returned field object — no module-level mutation.
//


/**
 * Builds a wandering-firefly field. Each firefly has a 2D position,
 * a velocity that periodically retargets to a new random direction,
 * and a twinkle phase that modulates its alpha. Fireflies fly over the
 * whole height of the screen (FIREFLY_MIN_Y..FIREFLY_MAX_Y).
 */
function createFireflyField() {
  const fireflies = []
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = FIREFLY_SPEED_MIN + Math.random() * FIREFLY_SPEED_RANGE
    fireflies.push({
      x: FIREFLY_MIN_X + Math.random() * (FIREFLY_MAX_X - FIREFLY_MIN_X),
      y: FIREFLY_MIN_Y + Math.random() * (FIREFLY_MAX_Y - FIREFLY_MIN_Y),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      targetVx: Math.cos(angle) * speed,
      targetVy: Math.sin(angle) * speed,
      speed,
      dirChangeTimer: FIREFLY_DIR_CHANGE_INTERVAL_MIN + Math.random() * FIREFLY_DIR_CHANGE_INTERVAL_RANGE,
      radius: FIREFLY_RADIUS_MIN + Math.random() * FIREFLY_RADIUS_RANGE,
      twinkleFreq: FIREFLY_TWINKLE_FREQ_MIN + Math.random() * FIREFLY_TWINKLE_FREQ_RANGE,
      twinklePhase: Math.random() * Math.PI * 2,
      baseAlpha: FIREFLY_BASE_ALPHA_MIN + Math.random() * FIREFLY_BASE_ALPHA_RANGE
    })
  }
  return { fireflies }
}

function updateFireflyField(k, field) {
  const dt = k.dt()
  for (const fly of field.fireflies) {
    //
    // Retarget direction periodically so the firefly wanders organically.
    //
    fly.dirChangeTimer -= dt
    if (fly.dirChangeTimer <= 0) {
      const angle = Math.random() * Math.PI * 2
      fly.targetVx = Math.cos(angle) * fly.speed
      fly.targetVy = Math.sin(angle) * fly.speed
      fly.dirChangeTimer = FIREFLY_DIR_CHANGE_INTERVAL_MIN + Math.random() * FIREFLY_DIR_CHANGE_INTERVAL_RANGE
    }
    //
    // Smooth velocity toward the target so direction changes feel
    // floaty rather than jerky.
    //
    const lerp = Math.min(1, FIREFLY_TURN_SMOOTHNESS * dt)
    fly.vx += (fly.targetVx - fly.vx) * lerp
    fly.vy += (fly.targetVy - fly.vy) * lerp
    fly.x += fly.vx * dt
    fly.y += fly.vy * dt
    //
    // Bounce off the bounding box (sky band between the tree canopy
    // and the horizon) so fireflies never rise above the trees and
    // never sink below the ground.
    //
    if (fly.x < FIREFLY_MIN_X) { fly.x = FIREFLY_MIN_X; fly.vx = Math.abs(fly.vx); fly.targetVx = Math.abs(fly.targetVx) }
    else if (fly.x > FIREFLY_MAX_X) { fly.x = FIREFLY_MAX_X; fly.vx = -Math.abs(fly.vx); fly.targetVx = -Math.abs(fly.targetVx) }
    if (fly.y < FIREFLY_MIN_Y) { fly.y = FIREFLY_MIN_Y; fly.vy = Math.abs(fly.vy); fly.targetVy = Math.abs(fly.targetVy) }
    else if (fly.y > FIREFLY_MAX_Y) { fly.y = FIREFLY_MAX_Y; fly.vy = -Math.abs(fly.vy); fly.targetVy = -Math.abs(fly.targetVy) }
  }
}

function drawFireflyField(k, field) {
  const time = k.time()
  const color = k.rgb(FIREFLY_COLOR_R, FIREFLY_COLOR_G, FIREFLY_COLOR_B)
  for (const fly of field.fireflies) {
    //
    // Twinkle: cosine wave remapped to [0.25, 1] so the firefly never
    // disappears entirely (avoids strobe-like on/off flicker).
    //
    const cycle = 0.5 * (1 + Math.sin(time * fly.twinkleFreq + fly.twinklePhase))
    const alpha = fly.baseAlpha * (0.25 + 0.75 * cycle)
    //
    // Soft outer glow + bright core — two concentric circles, the
    // outer one wider but faint, the inner one solid.
    //
    k.drawCircle({
      pos: k.vec2(fly.x, fly.y),
      radius: fly.radius * FIREFLY_GLOW_RADIUS_MULT,
      color,
      opacity: alpha * 0.18
    })
    k.drawCircle({
      pos: k.vec2(fly.x, fly.y),
      radius: fly.radius,
      color,
      opacity: alpha
    })
  }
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
  Sound.stopAmbient(ambient.sound)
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
  queueMicrotask(() => leaveAfterSnap(k, leave.ambient))
}
function leaveAfterSnap(k, ambient) {
  BootLoader.setLeaveBackdrop(k.canvas)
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
// stones, the newt, the film grain — and stays out for his last walk off;
// the centre eye, the title, the description and the hint stay lit all
// the way.
//
function updateReadyDepartureFade(runner, spiderState) {
  spiderState.departureFade = 1
  if (!runner) return
  if (runner.heroGone || runner.heroPhase === 'finalWalk') spiderState.departureFade = 0
  if (runner.heroPhase === 'lookLeft') spiderState.departureFade = Math.max(0, 1 - runner.heroLookLeftTimer / DEPART_FADE_TIME)
}
//
// Hero departure state machine: watch the eye → run bursts / pauses, with
// an interruptible closed-eyes idle whenever the mouse moves while walking,
// then a look-left beat at the right margin and a final walk off-screen.
//
function updateHeroN(spider, state, sound, dt) {
  if (spider.heroGone) return
  if (spider.heroPhase === 'watch') {
    state.mouseStillTime >= HERO_N_MOUSE_STILL_DELAY && startHeroNBurst(spider)
    return
  }
  //
  // Ground phases — mouse movement freezes the hero unless the ending beat
  // (look left at the centre eye, then final walk) has already started.
  //
  const endingStarted = spider.heroPhase === 'lookLeft' || spider.heroPhase === 'finalWalk'
  !endingStarted && state.mouseMoved && (spider.heroPhase = 'idle')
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
    spider.heroWakeTimer >= HERO_N_WAKE_BOTH_EYES_DURATION && startHeroNBurst(spider)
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
      return
    }
    if (spider.heroRunTimer >= spider.heroBurstDuration) {
      spider.heroPhase = 'pause'
      spider.heroPauseTimer = 0
    }
    return
  }
  if (spider.heroPhase === 'pause') {
    spider.heroPauseTimer += dt
    spider.heroPauseTimer >= HERO_N_RUN_PAUSE && startHeroNBurst(spider)
    return
  }
  if (spider.heroPhase === 'lookLeft') {
    spider.heroLookLeftTimer += dt
    spider.heroLookLeftTimer >= HERO_N_LOOK_LEFT_DURATION && startHeroNFinalWalk(spider)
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
// Turns back right and walks the last span off-screen (eye fades on this leg).
//
function startHeroNFinalWalk(spider) {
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
  if (phase === 'run' || phase === 'finalWalk' || phase === 'lookLeft') {
    drawTitleRunner(k, spider)
    return
  }
  drawStandingHero(k, spider.heroStandLegs, {
    x: spider.heroX,
    y: spider.heroY,
    sprite: heroFrameName(spider),
    groundY: spider.heroY + HERO_FEET_OFFSET_Y,
    groundAt: spider.groundAt
  })
}
//
// The running hero on its live legs: the gait follows the burst's frame
// clock smoothly; facing left it holds one mid-stride pose (both legs
// clearly apart).
//
function drawTitleRunner(k, spider) {
  const lookLeft = spider.heroPhase === 'lookLeft'
  const frame = lookLeft ? HERO_N_LOOK_LEFT_RUN_FRAME : spider.heroRunFrame + spider.heroFrameTimer / HERO_N_RUN_FRAME_TIME
  drawRunningHero(k, spider.heroLegs, {
    x: spider.heroX,
    y: spider.heroY,
    facing: lookLeft ? -1 : 1,
    phase: frame / HERO_N_RUN_FRAME_COUNT,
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
  return `${P}_0_0`
}
//
// Pupils turned toward the centre eye while the hero waits beside it.
//
function heroWatchSpriteName(spider) {
  const dx = LIFE_X + LIFE_WIDTH / 2 - spider.heroX
  const dy = LIFE_Y + LIFE_HEIGHT / 2 - heroViewY(spider, spider.heroY - HERO_N_SPRITE_SIZE / 2 + HERO_EYE_CANVAS_Y)
  const len = Math.hypot(dx, dy) || 1
  return heroLookSpriteName(HERO_SPRITE_PREFIX, dx / len, dy / len)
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
// out and it goes; the menu's pictures start downloading — only that while
// this screen shows (holdPictureWork: decoded and cut up at once, on a
// tablet they made its first seconds stutter); the rest once the menu is
// asked for, under its loader (leaveAfterSnap). A picture it could not
// load the menu bakes without: nothing to do here.
//
async function showReadyScreen(k) {
  await BootLoader.yieldForGpu(SHOWN_FRAMES)
  if (!k.canvas.isConnected) return
  BootLoader.stopFollowingLoads()
  BootLoader.setLoaderBarPct(LOADER_DONE_PCT)
  await BootLoader.hideLoader()
  if (!k.canvas.isConnected || BootLoader.isLoaderVisible()) return
  holdPictureWork()
  loadMenuArt(k).catch(ignoreLoadError)
}
function ignoreLoadError() {}
