import * as Sound from "../utils/sound.js"
import { CFG } from "../cfg.js"
import { getRGB, bindBackToMenuKeys, bindStartGameKeys, onPhysicalKeyPress } from "../utils/helper.js"
import * as Hero from "../components/hero.js"
import * as Halo from "../utils/halo.js"
import { showTransitionToLevel } from "../utils/transition.js"
import { goAfterPreparingAssets } from "../utils/lesson-assets.js"
import { getProgress, get, set, normalizeSceneName } from "../utils/progress.js"
import * as BootLoader from "../utils/boot-loader.js"
import * as BakeCache from "../utils/bake-cache.js"
import * as CanvasBackdrop from "../utils/canvas-backdrop.js"
import { bindPointerActivate } from '../utils/pointer-activate.js'
import * as NoMouse from '../utils/no-mouse.js'
import { unloadSprite } from '../utils/sprite-unload.js'
import * as StripPage from '../utils/strip-page.js'
import { registerEngineTeardown, unregisterEngineTeardown } from '../utils/engine-teardown.js'
import * as RowStrip from '../sections/forest/utils/forest-row-strip.js'
import { PART, generateForestMenuBackdrop, forestMenuLayout, forestMenuAntWays, forestMenuBirdTrees, loadForestMenuBackdropArt, releaseForestArt } from '../sections/forest/utils/forest-menu-bg.js'
import * as Clouds from '../sections/forest/utils/forest-clouds.js'
import { releaseForestBackdrop } from '../sections/forest/scenes/level0.js'
import * as ChainBuoy from '../sections/forest/utils/forest-chain-buoy.js'
import { forestEyeBerryColors } from '../sections/forest/utils/forest-eye-berry.js'
import { FOREST_PAL } from '../sections/forest/utils/forest-palette.js'
import * as Lake from '../components/lake.js'
import * as PlantRoots from '../sections/forest/utils/forest-plant-roots.js'
import * as PlantSway from '../sections/forest/utils/forest-plant-sway.js'
import * as ForestGrass from '../sections/forest/utils/forest-grass.js'
import * as AntPlace from '../sections/forest/utils/forest-ant-place.js'
import * as Stump from '../sections/forest/utils/forest-stump.js'
import * as BombTree from '../sections/forest/utils/forest-bomb-tree.js'
import * as Anthill from '../sections/forest/components/anthill.js'
import * as Ants from '../sections/forest/components/ants.js'
import * as Predator from '../sections/forest/components/predator.js'
import * as SpikyTomato from '../sections/forest/components/spiky-tomato.js'
import * as TrampMushroom from '../sections/forest/utils/forest-tramp-mushroom.js'
import * as AppleBug from '../sections/forest/components/apple-bug.js'
import * as WaterFlower from '../sections/forest/components/water-flower.js'
import * as Valera from '../sections/forest/components/valera.js'
import * as TreeBirds from '../sections/forest/components/tree-birds.js'
import * as RunnerBirds from '../sections/forest/components/runner-birds.js'
import { loadTreeBird } from '../sections/forest/utils/forest-tree-bird.js'
import { loadRunnerBird } from '../sections/forest/utils/forest-runner-bird.js'
import * as Dangers from '../sections/forest/utils/forest-dangers.js'
import * as TreeFruit from '../sections/forest/utils/forest-tree-fruit.js'
import { bakeLeftTreeApple, leftTreeApplePicture, leftTreeApples } from '../sections/forest/utils/forest-left-tree.js'
import { STUMP_FLIES_UP, createForestMidges, gatherForestMidges, updateForestMidges } from '../sections/forest/utils/forest-fireflies.js'
import * as CaveAtlas from '../sections/cave/utils/cave-atlas.js'
import * as CaveMenuBg from '../sections/cave/utils/cave-menu-bg.js'
import * as CaveLayout from '../sections/cave/utils/cave-layout.js'
import * as CaveBakes from '../sections/cave/utils/cave-bakes.js'
import * as CaveScene from '../sections/cave/utils/cave-scene.js'
import * as CaveSound from '../sections/cave/utils/cave-sound.js'
import * as CaveTerrain from '../sections/cave/utils/cave-terrain.js'
import * as Locale from '../utils/locale.js'
import * as TextLine from '../utils/text-line.js'
import * as ConfirmDialog from '../components/confirm-dialog.js'
import * as MenuFrame from '../components/menu-frame.js'
import * as SoftLayer from '../utils/soft-layer.js'
import * as WonderingHero from '../components/wondering-hero.js'
import { addForestFilmGrainOverlayLayer, applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import * as StalkLook from '../sections/forest/utils/forest-stalk-look.js'
import { isTouchDevice } from '../utils/touch-input.js'
import { hudRightWorldX } from '../utils/fullscreen.js'
import { settledWithin, FONT_WAIT_MS } from '../utils/settled-within.js'
import { versioned } from '../utils/asset-url.js'
//
// Level list: the menu's frame (menu-frame.js) at the left — four rings
// one under another, a level's painted cell in each —, the hero standing in
// the chosen one as the cursor. Each level owns a backdrop — one closed yet
// (not reached, or not made: it cannot be entered) the hero wondering at a
// "?" over his head (wondering-hero.js) —: on a switch the old one fades
// out, then the selected one fades in.
//
const BACKDROP_FOREST = 'forest'
const BACKDROP_CAVE = 'cave'
const BACKDROP_CLOSED = 'closed'
const CAVE_SECTION = 'cave'
const FOREST_LESSON_PREFIX = 'lesson-forest.'
const FOREST_FIRST_LESSON = 'lesson-forest.0'
const CAVE_LESSON_PREFIX = 'lesson-cave.'
const CAVE_FIRST_LESSON = 'lesson-cave.0'
const LEVELS = [
  {
    section: 'forest',
    backdrop: BACKDROP_FOREST,
    dialog: ConfirmDialog.LOOKS.FOREST,
    lessonPrefix: FOREST_LESSON_PREFIX,
    firstLesson: FOREST_FIRST_LESSON
  },
  {
    section: CAVE_SECTION,
    hiddenUntilReached: true,
    backdrop: BACKDROP_CAVE,
    dialog: ConfirmDialog.LOOKS.CAVE,
    lessonPrefix: CAVE_LESSON_PREFIX,
    firstLesson: CAVE_FIRST_LESSON
  },
  { section: null, backdrop: BACKDROP_CLOSED },
  { section: null, backdrop: BACKDROP_CLOSED }
]
//
// Layout. The texts are laid out in design px at MENU_REF_HEIGHT, scaled
// with the window height (and with the width on a narrow window — a phone
// held upright — so the key hint fits across at MENU_REF_WIDTH); a phone
// or a tablet (a touch device, or a window under MENU_SMALL_SIDE CSS px
// across its short side) by its long and short sides whichever way it is
// held.
// The frame stands at the left, MENU_FRAME_LEFT of the width off the edge
// (MENU_FRAME_MARGIN px at the least; on a touch device right of the
// fullscreen and back buttons at that edge), in the middle of the
// screen's height: no taller than lets the hero, at his own size, just
// stand in its tightest cell (see MENU_HERO_GAP): the cells are his size —
// and less than that where MENU_FRAME_HEIGHT of the screen's height, or
// MENU_FRAME_WIDTH_MOST of its width, is less;
// one that reaches across the key hint (centred, MENU_HINT_SIDE design px
// more than its words either way) stands in the middle of what is left over the hint
// (MENU_HINT_CLEAR design px over its line), as tall a share of that.
//
const MENU_REF_HEIGHT = 1080
const MENU_REF_WIDTH = 760
const MENU_SMALL_SIDE = 600
const MENU_FRAME_HEIGHT = 0.94
const MENU_FRAME_WIDTH_MOST = 0.94
const MENU_FRAME_LEFT = 0.03
const MENU_FRAME_MARGIN = 12
const MENU_HINT_BOTTOM = 26
const MENU_HINT_SIDE = 16
const MENU_HINT_CLEAR = 22
//
// The hero in a cell: in the middle of its painting's height, in the same
// column in every cell, so a choice only slides him up or down (his height
// eases to the new cell at MENU_HERO_SLIDE_RATE per second). He is drawn
// over the frame, at his own size, his head MENU_HERO_GAP view px under the
// tightest cell's top; where the window leaves the frame less height than
// that takes, he is as much smaller — MENU_HERO_HEAD_UP px of him
// lie over his middle (head outline included), Hero.HERO_FEET_OFFSET_Y
// under it. His eyes wander as they do in a level.
//
const MENU_HERO_HEAD_UP = 29
const HALF_HERO = 0.5
const MENU_HERO_HEIGHT = MENU_HERO_HEAD_UP + Hero.HERO_FEET_OFFSET_Y
const MENU_HERO_GAP = 1
const MENU_HERO_SLIDE_RATE = 14
const MENU_HERO_SNAP = 0.5
//
// The chosen cell's painting goes out of focus behind the hero, as a
// level's does under the loader: blurred MENU_CELL_BLUR view px and dimmed
// to MENU_CELL_SHADE of its light, eased in and out at MENU_CELL_FADE_RATE
// per second (soft-layer.js: the blur and the shade grow, no cross-fade).
//
const MENU_CELL_BLUR = 3.2
const MENU_CELL_SHADE = 0.6
const MENU_CELL_FADE_RATE = 6
//
// Backdrop switch: the old level's picture fades out first (seconds), and
// only once it is gone the new one fades in. Texts fade (per second,
// eased).
//
const BG_FADE_OUT_TIME = 0.35
const BG_FADE_IN_TIME = 0.5
const MENU_FADE_EPS = 0.01
//
// The menu's screen-sized bakes are kept between visits (MENU_BAKE_SCOPE,
// bake-cache.js), named by the screen's size: the forest's layers (with their places), the cave's tiles and roots
// (cave-menu-bg.js). Its cave is the cave level's world: what of that is
// kept with the level (Layout.BAKE_SCOPE: the back wall's picture, the
// soil's mask, the plants…) it takes from there, and keeps there what it
// bakes of it first.
//
const MENU_BAKE_SCOPE = 'menu'
const FOREST_BAKE = 'forest'
//
// Full-screen sprites live in a texture atlas: linear sampling at the very
// edge rows pulls in neighbour texels. Drawing overscanned by one pixel
// pushes those rows off-screen.
//
const MENU_BG_EDGE_OVERSCAN = 1
const MENU_FOREST_LAYER_SPRITE = 'menu-forest-layer'
//
// The forest's layers that bend as rows of plants; the others stand still, each all in sight.
//
const SWAYING_PARTS = [PART.TALL, PART.LOW]
const WHOLE_VIEW = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity }
const MENU_LAKE_SPRITE_KEY = 'menu'
//
// The level's clouds drift this far under the screen top.
//
const MENU_CLOUD_TOP = 24
//
// The crawler roams the ground east of the lake, heading for a new random
// spot every few seconds; it never hunts the menu hero.
//
const MENU_CRAWLER_RETARGET_MIN = 2.5
const MENU_CRAWLER_RETARGET_RANGE = 4
//
// It goes for a fallen apple there and never hunts: this is the most it runs (px/s).
//
const MENU_CRAWLER_RUSH = 290
//
// The apple tree lives as in the level: apples hang in its crown
// (MENU_TREE_APPLES at first). The water flower at the trunk
// grows
// its drop from the start (MENU_FLOWER_START_DELAY); once it is full it falls
// on its own after MENU_FLOWER_WAIT_MIN..+RANGE s, waters the tree, a new
// apple grows and MENU_APPLE_FALL_AFTER s later an apple falls (again
// MENU_APPLE_RETRY s later while one still lies on the ground); then the next
// drop. The apple bug lives in its burrow by the tree (its cave under it) and
// midges hang over the lake for the bug's tongue. All of it draws over the baked
// forest, under the frame.
//
const MENU_TREE_APPLES = 3
const MENU_FLOWER_START_DELAY = 1
const MENU_FLOWER_WAIT_MIN = 1
const MENU_FLOWER_WAIT_RANGE = 2
const MENU_APPLE_FALL_AFTER = 7
const MENU_APPLE_RETRY = 2
const MENU_BUG_TUNNEL_Z = 1
const MENU_WATER_FLOWER_Z = 2.5
//
// The ants: those on the ground, the trunks and the stones just over all that is painted into the backdrop; over them
// what stands before these (the tall plants, the bomb trees, the stalk-eyes…), and the ants on that.
//
const MENU_GROUND_ANT_Z = 0.1
//
// The small roots of the live grass and of the greens by the bomb trees, over the painted ground (those of the painted plants are in it).
//
const MENU_PLANT_ROOTS_Z = 0.05
const MENU_PLANT_ROOTS_OF = 'menu'
const MENU_STANDING_Z = 0.2
const MENU_ANT_Z = 0.5
const MENU_ANT_OVER = 0.01
const MENU_ANTHILL_Z = 0.4
const MENU_FRUIT_Z = 3
const MENU_BUG_Z = 3.5
const MENU_MIDGE_Z = 4
//
// A fallen apple rolls on till it is so far past the stem of the trampoline mushroom by the burrow (px of the level).
//
const MENU_APPLE_PAST_TRAMP = 22
//
// The forest's birds, as in the level: the green ones in front of the trees and their apples (those of the rows behind
// are drawn with their row), the runners in front of the other animals, keeping off the lake and the cave's mouth by
// MENU_RUNNER_GAP px.
//
const MENU_TREE_BIRD_Z = 3.7
const MENU_RUNNER_Z = 3.55
const MENU_FALLEN_FRUIT_Z = 3.54
const MENU_RUNNER_GAP = 42
const BIRD_ROW = { LEVEL: 0, NEAR: 1, MID: 2, FAR: 3 }
//
// The small plants and the grass stand in front of the animals, as in the
// level.
//
const MENU_GRASS_Z = 9.4
const MENU_GRASS_DENSE = 1.1
//
// Valera flies to and fro between the two big trees'
// branches, resting MENU_VALERA_REST seconds on each: on the left one
// MENU_VALERA_LEFT_SHARE of the way in from its leafy tip, on the right one
// MENU_VALERA_RIGHT_SHARE of the way out from the trunk (as in the level).
// It is drawn at the backdrop's scale, in front of the trees. The menu's
// branches are painted off the level's against their flat tops, the left one
// lower, the right one higher: it sits MENU_VALERA_SEAT world px lower (less
// than 0: higher), or its tail lies off the bark.
//
const MENU_VALERA_REST = { min: 15, max: 35 }
const MENU_VALERA_SEAT = { left: 2, right: -2 }
const MENU_VALERA_LEFT_SHARE = 0.3
const MENU_VALERA_RIGHT_SHARE = 0.4
const MENU_VALERA_Z = 3.6
const MENU_VALERA_ROOTS_Z = MENU_BUG_TUNNEL_Z
//
// No hero walks in the backdrop's forest: all its sounds are heard as if he stood on the stump, his
// middle this far over its cut, by the level's own rules (Sound.setEar).
//
const MENU_EAR_OVER_STUMP = 37
//
// Draw layers.
//
const MENU_BG_Z = 0
//
// A backdrop comes in and goes out whole — its picture and everything
// living in it at once — under a veil of the screen's base colour, drawn
// over all of it (the crawler included, MENU_VEIL_Z) and under the frame:
// the frame over the backdrop (MENU_FRAME_Z), the chosen cell's painting out
// of focus on it (MENU_CELL_Z), then the hero (the hero's own layer).
//
const MENU_VEIL_Z = 9.5
const MENU_CELL_Z = 9.7
const OPAQUE = 1
const MENU_FRAME_Z = 9.6
const MENU_TEXT_Z = 20
//
// The film grain laid over the menu greys and lightens it: only the closed
// level's plain backdrop has it, the forest's and the cave's colours are
// their levels'.
//
const MENU_FILM_GRAIN_Z = CFG.visual.zIndex.ui + 20
//
// The little stones coming off the cave's ceiling are heard this loud
// (cave-level.js CRUMBLE_LOUD).
//
const MENU_CRUMBLE_LOUD = 0.45
const MENU_LEAVE_COVER_Z = CFG.visual.zIndex.ui + 1000
//
// "?" glyph over the wondering hero: baked into a canvas sized to its ink
// box, so its centre is the glyph's (MENU_QUESTION_MARK_SIZE design px). The one in a closed
// cell of the frame is MENU_CLOSED_MARK of the least cell's room.
//
const MENU_QUESTION_MARK_TEXT = '?'
const MENU_QUESTION_MARK_SIZE = 72
const MENU_QUESTION_MARK_HEX = FOREST_PAL.lightGray
const MENU_QUESTION_MARK_SPRITE = 'menu-question-mark'
const MENU_QUESTION_MARK_SHADOW_OFFSET = 3
const MENU_QUESTION_MARK_PAD = 4
const MENU_CLOSED_MARK = 0.62
//
// Baked texts: the key hint (centred), in the regular font with a dark drop
// shadow.
//
const MENU_TEXT_FONT = CFG.visual.fonts.regularFull
const MENU_TEXT_HEX = CFG.visual.colors.hero.eyeWhite
const MENU_TEXT_SHADOW_HEX = CFG.visual.colors.outline
//
// Key hint at the bottom: key names in the hint gold, their meaning in the
// text cream, pairs spaced apart — on a phone or a tablet what a tap does
// instead (MENU_TOUCH_HINT_ITEMS: the back button is on the screen's edge,
// a restart is asked about when a level with saved progress is entered). They
// are keys of the words (locale.js); no key: MENU_HINT_ARROWS.
//
const MENU_HINT_SIZE = 16
const MENU_HINT_OPACITY = 0.8
const MENU_HINT_ITEMS = [
  { key: null, label: 'choose' },
  { key: 'keySpace', label: 'play' },
  { key: 'keyEnter', label: 'restart' },
  { key: 'keyEsc', label: 'back' }
]
const MENU_TOUCH_HINT_ITEMS = [
  { key: 'tapRing', label: 'choose' },
  { key: 'tapAgain', label: 'play' }
]
const MENU_HINT_ARROWS = '↑ ↓'
const RIGHT_TO_LEFT = 'rtl'
const MENU_HINT_KIND = { KEYS: 'keys', TOUCH: 'touch' }
const MENU_HINT_KEY_GAP = ' '
const MENU_HINT_ITEM_GAP = '     '
const MENU_HINT_SPRITE = 'menu-hint'
const MENU_HINT_PAD = 4
const MENU_HINT_SHADOW_OFFSET = 1.5
const MENU_HINT_GRAIN_SEED = 4411
//
// Restart confirm dialog (Enter on a playable level): Restart clears that
// level's saved state and starts it from its first lesson. The board opens
// with Restart highlighted (a second Enter or Space restarts). Each
// level's says what is lost under its question in small letters
// (MENU_RESTART_NOTE: its own level named).
//
const MENU_RESTART_NOTE = {
  [ConfirmDialog.LOOKS.FOREST]: 'restartForest',
  [ConfirmDialog.LOOKS.CAVE]: 'restartCave'
}
const MENU_DIALOG_Z = CFG.visual.zIndex.ui + 10
const MENU_KEY_RESTART = 'enter'
//
// The keys that choose a level (up, down) and a dialog's button (left,
// right), by their places on the keyboard (KeyboardEvent.code).
//
const MENU_KEY_CODES = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'] }
const MENU_KEY_START = 'space'
const MENU_KEY_BACK = 'escape'
//
// Space / Enter / Esc are heard twice per press (window keydown before the
// canvas has focus, then Kaplay's own key press): a repeat of the same key
// within this window is the same press.
//
const MENU_KEY_REPEAT_GUARD = 0.25
//
// Menu sound follows the selected level: the forest level's birds.mp3
// fades in (over MENU_BIRDS_FADE_SEC) while the forest's cell is selected
// and out on any other; the cave level's own ambience (cave-sound.js: the
// drips and the draught) fades in the same way on the cave's cell, all of
// it heard from the backdrop's own ear (cave-menu-bg.js).
//
const MENU_BIRDS_VOLUME = CFG.audio.backgroundMusic.birds
const MENU_BIRDS_URL = './sounds/compact/birds.m4a'
const MENU_BIRDS_SOUND = 'birds'
const MENU_BIRDS_FADE_SEC = 1.5
const MENU_CAVE_FADE_SEC = 1.5
//
// Section-complete markers saved as lastLesson point at the next section's
// first lesson.
//
const MENU_COMPLETE_NEXT_LESSON = {
  'forest-complete': CAVE_FIRST_LESSON
}
const MENU_SCENE_GUARD_DELAY = 0.2
//
// How long a tap on the level the menu opened with waits for a second one (s):
// alone it enters the level, a double tap asks about a restart. Entered at
// once, that level could not be started over on a phone at all.
//
const MENU_DOUBLE_TAP_WAIT = 0.4
//
// Two presses closer than this (s) are one finger's: a quick double tap's second
// one comes no sooner.
//
const MENU_TAP_DEBOUNCE = 0.06
const MENU_BAKE_INPUTS_HOLD = 2
const MENU_PREWARM_YIELD_FRAMES = 2
const menuPrewarmedSize = new WeakMap()
//
// The menu's bakes under way per live k (its size and promise: see
// prewarmMenuAssets), and its pictures' loads (loadMenuArt).
//
const menuPrewarming = new WeakMap()
const menuArtLoads = new WeakMap()
//
// The menu whose sounds are heard on under the loader on the way into a
// level, till the level shows (leaveForLevel).
//
let heardMenu = null
//
// What was chosen in a menu whose engine was torn down under it (keepChoice),
// till the menu of the next engine takes it up.
//
let keptChoice = null
const MENU_LEAVE_BG_HEX = '#1A1A1A'
//
// The menu shows all at once: a solid cover (the leave cover's colour)
// stays over it until its living parts are made and every asset has
// loaded, then MENU_REVEAL_FRAMES more frames drawn under it (never longer
// than MENU_REVEAL_MAX s in all, should an asset never come); it then
// fades out over MENU_REVEAL_FADE s.
//
const MENU_REVEAL_FRAMES = 2
const MENU_REVEAL_FADE = 0.2
const MENU_REVEAL_MAX = 3
const MENU_HUSH_INTERVAL_MS = 200
const MENU_HUSH_DURATION_MS = 8000

/**
 * Menu scene: the levels' frame at the left with the hero in the chosen
 * level's cell.
 * @param {Object} k - Kaplay instance
 */
export function sceneMenu(k) {
  k.scene("menu", () => {
    //
    // Native-resolution engine: every layout value comes from the live window.
    //
    endHeardMenu()
    if (k.transitionCleanup) {
      try { k.transitionCleanup() } catch (_) { /* stale cleanup */ }
      k.transitionCleanup = null
    }
    k.setVolume(1)
    k.setGravity(0)
    CanvasBackdrop.applyCanvasBackdrop(k, CFG.visual.colors.ready.background)
    const lastLevel = syncMenuLastLesson()
    const progress = getProgress()
    const sound = Sound.create()
    Sound.startAudioContext(sound)
    const music = startMenuMusic(k)
    const caveSound = startMenuCaveSound(sound)
    loadMenuAssets(k)
    const layout = computeMenuLayout(k)
    const frame = MenuFrame.create({ k, x: layout.frameX, y: layout.frameY, h: layout.frameH })
    const levels = LEVELS.map((level, i) => buildMenuLevel(level, i, frame, layout, progress))
    const kept = keptChoice
    keptChoice = null
    const selected = kept?.selected ?? Math.max(0, levels.findIndex(level => level.section && lastLevel?.startsWith(level.lessonPrefix)))
    const heroX = Math.round(frame.heroX)
    const heroInst = Hero.create({
      k,
      x: heroX,
      y: levels[selected].heroY,
      controllable: false,
      isStatic: true,
      sfx: sound,
      drawScale: layout.heroScale
    })
    const forestLayout = forestMenuLayout(k.width(), k.height())
    const forestEar = forestEarOnStump(forestLayout)
    Sound.setEar(sound, forestEar, { left: 0, top: 0, right: k.width(), bottom: k.height() })
    const forestPieces = loadMenuForestLayerSprites(k)
    const plantSway = PlantSway.create(k, MENU_GRASS_Z)
    const inst = {
      hintSprite: menuHintSpriteName(layout.s, isTouchDevice()),
      k,
      sound,
      music,
      caveSound,
      caveVolume: 0,
      layout,
      frame,
      levels,
      selected,
      heroInst,
      lastMouse: { x: k.mousePos().x, y: k.mousePos().y },
      cell: { i: 0, focus: 0, rect: { x: 0, y: 0, w: 0, h: 0 } },
      closedMark: questionMarkSpriteName(closedMarkScale(layout)),
      heroX,
      heroAtY: levels[selected].heroY,
      cellDraws: null,
      pressed: kept?.pressed ?? -1,
      entryIn: kept?.entryIn ?? 0,
      lastKey: null,
      lastKeyAt: 0,
      continueOnNo: false,
      isLeavingScene: false,
      snap: null,
      laidOut: BootLoader.frameSizeOf(k.canvas),
      keeper: null,
      teardown: null,
      entered: false,
      sceneReady: false,
      bgOpacity: { [BACKDROP_FOREST]: 0, [BACKDROP_CAVE]: 0, [BACKDROP_CLOSED]: 0 },
      caveBg: isCaveShown(progress) && CaveMenuBg.create({ k, width: k.width(), height: k.height(), bakeScope: MENU_BAKE_SCOPE, onSplash: (strength, near, x) => CaveSound.playFishSplash(caveSound, strength, near, x), onDrip: (ear, x, y) => CaveSound.playSeenDrop(caveSound, ear, x, y), onBreak: (near, x) => CaveSound.playRustle(caveSound, near * MENU_CRUMBLE_LOUD, x), onSnap: (near, x) => CaveSound.playSnap(caveSound, near, x), onSnapUnder: (near, x) => CaveSound.playSnapUnder(caveSound, near, x), onBubble: (r, near, x) => CaveSound.playBubble(caveSound, r, near, x), onCrunch: (near, strength, time, x) => CaveSound.playCrunch(caveSound, near, strength, time, true, x), onGrip: (near, x) => CaveSound.playGrip(caveSound, near, x) }),
      wonderer: WonderingHero.create({
        k,
        width: k.width(),
        height: k.height(),
        s: layout.s,
        left: layout.frameX + layout.frameH * MenuFrame.ASPECT,
        sprite: questionMarkSpriteName(layout.s),
        color: CFG.visual.colors.menu.closedBg,
        shadowColor: CFG.visual.colors.menu.closedShadow
      }),
      forestLayout,
      forestEar,
      forestPieces,
      forestEyes: ChainBuoy.create({ k, spots: forestLayout.eyeSpots, earthBottomY: k.height() }),
      lake: createMenuLake(k, forestLayout),
      plantSway,
      plantRows: createMenuPlantRows(plantSway, forestPieces, forestLayout),
      grass: createMenuGrass(k, forestLayout),
      grassLayer: null,
      earTrees: BombTree.create({
        k,
        sway: plantSway,
        z: MENU_ANT_Z,
        spots: forestLayout.earTreeSpots,
        groundAt: forestLayout.groundAt
      }),
      clouds: Clouds.create({ k, x1: 0, x2: k.width(), topY: menuCloudTop(k.height()) }),
      ants: null,
      view: { x1: 0, x2: k.width() },
      crawlerT: 0,
      forestLife: null,
      closed: false,
      lifeReady: false,
      valeraOverGround: { x: 0, up: 0, beat: 0 },
      revealIn: MENU_REVEAL_FRAMES,
      revealWait: 0,
      cover: 1
    }
    inst.tomatoes = SpikyTomato.create({
      k,
      earTrees: inst.earTrees,
      particles: null,
      sfx: sound,
      groundAt: forestLayout.footAt
    })
    inst.crawler = createMenuCrawler(inst)
    inst.menuTramps = createMenuTramps(k, forestLayout)
    createMenuPlantRoots(inst)
    inst.grassLayer = k.add([k.z(MENU_GRASS_Z), { draw: () => drawMenuGrass(inst) }])
    startMenuForestLife(inst)
    inst.bgOpacity[levels[selected].backdrop] = 1
    levels[selected].focus = 1
    inst.cellDraws = createCellDraws(inst)
    k.add([k.z(MENU_BG_Z), { draw: () => drawBackdrops(inst) }])
    k.add([k.z(MENU_STANDING_Z), { draw: () => drawForestStanding(inst) }])
    k.add([k.z(MENU_VEIL_Z), { draw: () => drawBackdropVeil(inst) }])
    k.add([k.z(MENU_CELL_Z), { draw: () => drawCells(inst) }])
    k.add([k.z(MENU_FRAME_Z), { draw: () => drawFrame(inst) }])
    k.add([k.z(MENU_TEXT_Z), { draw: () => drawLevelTexts(inst) }])
    inst.dialogs = Object.fromEntries(dialogLooks(progress).map(look => [look, createRestartDialog(inst, look)]))
    inst.dialog = inst.dialogs[ConfirmDialog.LOOKS.FOREST]
    k.add([k.z(MENU_LEAVE_COVER_Z), { draw: () => drawLeaveCover(inst) }])
    k.add([k.z(MENU_LEAVE_COVER_Z), { draw: () => drawRevealCover(inst) }])
    addForestFilmGrainOverlayLayer(k, MENU_FILM_GRAIN_Z, () => inst.bgOpacity[BACKDROP_CLOSED])
    k.onUpdate(() => onUpdate(inst))
    bindMenuInput(inst)
    k.wait(MENU_SCENE_GUARD_DELAY, () => onSceneReady(inst, kept))
    //
    // The cave picture is baked and its first frames are through: what it
    // was baked from goes (the cave level builds what it needs again).
    //
    k.wait(MENU_BAKE_INPUTS_HOLD, CaveScene.releaseBakeInputs)
    k.onSceneLeave(() => onMenuLeave(inst))
    //
    // The engine torn down under the menu (a window resized, a phone
    // turned) leaves no scene: what the menu holds outside it goes here.
    //
    inst.teardown = () => onMenuEngineGone(inst)
    registerEngineTeardown(inst.teardown)
  })
}

/**
 * Bakes the menu's heavy static assets ahead of time on the given live
 * Kaplay instance — the backdrops (forest, cave) for the current
 * window size, the hero cursor and the baked texts — loading their
 * pictures first. Started while the ready screen shows (in the
 * background) or under the loader on the way to the menu; asked again
 * while it is under way, it is the same work (menuPrewarming), so the
 * first menu visit only reuses loaded sprites.
 * @param {Object} k - Kaplay inst (native-resolution engine)
 * @returns {Promise<void>} Resolves when every bake is loaded into k
 */
export function prewarmMenuAssets(k) {
  const size = menuBakeSize(k)
  const going = menuPrewarming.get(k)
  if (going?.size === size) return going.promise
  const promise = bakeMenuAssets(k, size)
  menuPrewarming.set(k, { size, promise })
  promise.then(() => forgetPrewarm(k, promise), () => forgetPrewarm(k, promise))
  return promise
}

/**
 * Loads the menu's pictures and the sprites cut from them that do not
 * depend on the screen's size (its bakes do: prewarmMenuAssets) — asked
 * for again while under way or done, the same loads. The ready screen
 * starts them, so on a slow line the menu's pictures come in while the
 * player reads it.
 * @param {Object} k - Kaplay inst
 * @returns {Promise<Array>} Resolves once all of them are in
 */
export function loadMenuArt(k) {
  const loads = menuArtLoads.get(k) ?? Promise.all([loadForestMenuBackdropArt(), Clouds.loadForestClouds(), ...dialogLooks(getProgress()).map(ConfirmDialog.loadConfirmDialogArt), loadMenuForestLife(k), StalkLook.load(), CaveAtlas.load(), MenuFrame.load(k)])
  menuArtLoads.set(k, loads)
  return loads
}

/**
 * Frees the menu's screen-sized backdrops once a level is running (the
 * forest layers, the cave picture: the level never
 * draws them, yet their textures stayed on the GPU and their canvases in
 * memory all through it). The menu is no longer prewarmed after this:
 * going back to it paints and loads them again under the loader
 * (goToMenuAfterAssets). Unless the forest runs, the forest's pictures
 * the menu loaded go too (releaseForestArt): it gives them back itself, once
 * it is built. So does the biggest of the other level's own.
 * @param {Object} k - Kaplay inst
 * @param {boolean} forestRuns - The level started is the forest (it draws those pictures)
 */
export function releaseMenuAssets(k, forestRuns) {
  releaseForestPieces(k)
  CaveMenuBg.release(k)
  menuPrewarmedSize.delete(k)
  menuArtLoads.delete(k)
  if (forestRuns) {
    CaveTerrain.release(k)
    return
  }
  releaseForestArt()
  releaseForestBackdrop(k)
}

/**
 * Whether the menu's bakes are ready for this live k at its current screen
 * size (the window may have changed since — a tablet's browser bar, the
 * fullscreen button — and then the menu would bake everything again while
 * entering, freezing the screen).
 * @param {Object} k - Kaplay inst
 * @returns {boolean}
 */
export function isMenuPrewarmed(k) {
  return menuPrewarmedSize.get(k) === menuBakeSize(k)
}
function menuBakeSize(k) {
  return `${Math.round(k.width())}x${Math.round(k.height())}`
}

//
// Whether the player has got to a level (played it, or finished it).
//
function isLevelReached(level, progress) {
  const section = level.section ? progress[level.section] : null
  return Boolean(section?.completed) || Boolean(section?.reached) || Boolean(level.section && progress.lastLesson?.startsWith(level.lessonPrefix))
}
//
// Whether the cave's picture can show in the menu: only once its level is
// reached (till then its backdrop is never drawn). A new
// player's menu bakes none of it: baking the cave's whole world for a
// picture nobody could see was most of a first load's time and memory — a
// phone's tab was killed under the menu's loader.
//
function isCaveShown(progress) {
  return isLevelReached(LEVELS.find(level => level.section === CAVE_SECTION), progress)
}
//
// The looks of the levels' restart dialogs: the cave's is not asked for either till then.
//
function dialogLooks(progress) {
  return isCaveShown(progress) ? Object.values(ConfirmDialog.LOOKS) : [ConfirmDialog.LOOKS.FOREST]
}
//
// Per-level state: its cell of the frame, what it shows and whether it can
// be entered; where the hero stands in it.
//
function buildMenuLevel(level, index, frame, layout, progress) {
  const cell = frame.cells[index]
  const section = level.section ? progress[level.section] : null
  const completed = Boolean(section?.completed)
  const reached = isLevelReached(level, progress)
  const hidden = Boolean(level.hiddenUntilReached) && !reached
  const playable = Boolean(level.section) && !hidden
  return {
    ...level,
    index,
    completed,
    reached,
    backdrop: hidden ? BACKDROP_CLOSED : level.backdrop,
    playable,
    heroY: Math.round(cell.mid - (Hero.HERO_FEET_OFFSET_Y - MENU_HERO_HEAD_UP) * HALF_HERO * layout.heroScale),
    focus: 0
  }
}
//
// Window-derived layout: the texts' scale and the hint's line, the
// frame's place and height (see MENU_FRAME_HEIGHT), the hero's size in its
// cells.
//
function computeMenuLayout(k) {
  const touch = isTouchDevice()
  const small = touch || Math.min(window.innerWidth, window.innerHeight) < MENU_SMALL_SIDE
  const long = small ? Math.max(k.width(), k.height()) : k.height()
  const across = small ? Math.min(k.width(), k.height()) : k.width()
  const s = Math.min(long / MENU_REF_HEIGHT, across / MENU_REF_WIDTH)
  const hintY = k.height() - MENU_HINT_BOTTOM * s
  //
  // Held upright, the frame stands well under the buttons in the corner:
  // it goes by the left edge, not beside them.
  //
  const left = k.height() > k.width() ? MENU_FRAME_MARGIN : Math.max(MENU_FRAME_MARGIN, k.width() * MENU_FRAME_LEFT) + (touch ? hudRightWorldX(k) : 0)
  const fit = MenuFrame.heightFor(MENU_HERO_HEIGHT + MENU_HERO_GAP)
  const most = Math.min(fit, k.height() * MENU_FRAME_HEIGHT, (k.width() * MENU_FRAME_WIDTH_MOST - left) / MenuFrame.ASPECT)
  const room = left + most * MenuFrame.ASPECT > k.width() / 2 - hintLine(k, s, touch).width / 2 - MENU_HINT_SIDE * s ? hintY - MENU_HINT_CLEAR * s : k.height()
  const frameH = Math.min(most, room * MENU_FRAME_HEIGHT)
  return {
    s,
    hintY,
    frameX: Math.round(left),
    frameY: Math.round((room - frameH) / 2),
    frameH,
    heroScale: Math.min(1, (MenuFrame.leastRoom(frameH) - MENU_HERO_GAP) / MENU_HERO_HEIGHT)
  }
}
//
// Keyboard and mouse bindings. Menu: up/down (w/s) choose — by the keys'
// places (MENU_KEY_CODES), not their letters: on a Cyrillic layout W gives
// another letter and the menu did not move —, Space enters the
// selected level, Enter asks to restart it, Esc goes back; a click or a
// touch on a cell chooses it, enters it or asks about a restart (see
// onCellPress); a click or tap off the frame enters the selected level. While the dialog is open every key and
// click goes to it instead.
//
function bindMenuInput(inst) {
  const { k } = inst
  inst.keyCancels = [
    ...MENU_KEY_CODES.up.map(code => onPhysicalKeyPress(code, () => moveSelection(inst, -1))),
    ...MENU_KEY_CODES.down.map(code => onPhysicalKeyPress(code, () => moveSelection(inst, 1))),
    ...MENU_KEY_CODES.left.map(code => onPhysicalKeyPress(code, () => ConfirmDialog.moveSelection(inst.dialog, -1))),
    ...MENU_KEY_CODES.right.map(code => onPhysicalKeyPress(code, () => ConfirmDialog.moveSelection(inst.dialog, 1)))
  ]
  inst.startCancel = bindStartGameKeys(k, key => onStartKey(inst, key))
  inst.pointerCancel = bindPointerActivate(k, () => onPointerActivate(inst), MENU_TAP_DEBOUNCE)
  inst.mouseCancel = NoMouse.onMousePress(point => onMousePress(inst, point))
  inst.backCancel = bindBackToMenuKeys(k, () => onBackKey(inst))
}
//
// Space plays the selected level, Enter asks to restart it (playable
// levels only); with the dialog open both confirm its highlighted button.
//
function onStartKey(inst, key) {
  if (inst.isLeavingScene || isMenuTransitionBlocking(inst.k)) return
  if (isRepeatedKeyPress(inst, key)) return
  if (ConfirmDialog.isOpen(inst.dialog)) {
    ConfirmDialog.confirm(inst.dialog)
    return
  }
  const level = inst.levels[inst.selected]
  if (key !== MENU_KEY_RESTART) {
    enterLevel(inst, level)
    return
  }
  if (!level.playable) return
  openRestartDialog(inst, level, false)
}
//
// The menu takes presses from now on. A board that hung open as the engine was
// torn down hangs again.
//
function onSceneReady(inst, kept) {
  inst.sceneReady = true
  kept?.isAsking && openRestartDialog(inst, inst.levels[inst.selected], kept.continueOnNo)
}
//
// Drops the level's restart board ("Restart" highlighted), its vines
// creaking as they stretch. A board raised by a click (continueOnNo) also
// answers "Cancel" by continuing the level, because the click meant "play".
//
function openRestartDialog(inst, level, continueOnNo) {
  inst.continueOnNo = continueOnNo
  inst.entryIn = 0
  inst.dialog = inst.dialogs[level.dialog ?? ConfirmDialog.LOOKS.FOREST]
  const shown = ConfirmDialog.isOpen(inst.dialog)
  ConfirmDialog.open(inst.dialog)
  shown || Sound.playVineStretch(inst.sound)
}
//
// The restart question in one look (each level asks in its own: the forest
// signboard, the cave's slab of soil).
//
function createRestartDialog(inst, look) {
  return ConfirmDialog.create({
    k: inst.k,
    question: Locale.text('restartQuestion'),
    note: Locale.text(MENU_RESTART_NOTE[look]),
    yesLabel: Locale.text('restartYes'),
    noLabel: Locale.text('restartNo'),
    onYes: () => restartLevel(inst),
    onNo: () => inst.continueOnNo && enterLevel(inst, inst.levels[inst.selected]),
    onSelect: () => Sound.playMenuClickSound(inst.sound),
    z: MENU_DIALOG_Z,
    look
  })
}
//
// Steps the selection with wrap-around (last → first and back); with the
// dialog open, up/down move its highlight instead.
//
function moveSelection(inst, delta) {
  if (inst.isLeavingScene) return
  if (ConfirmDialog.isOpen(inst.dialog)) {
    ConfirmDialog.moveSelection(inst.dialog, delta)
    return
  }
  const count = inst.levels.length
  selectLevel(inst, (inst.selected + delta + count) % count)
}
function selectLevel(inst, index) {
  if (index === inst.selected) return
  inst.selected = index
  inst.pressed = -1
  inst.entryIn = 0
  Sound.playMenuClickSound(inst.sound)
}
//
// A press on a cell (a mouse click or a touch). On a level not chosen it
// chooses it (the hero comes up in its cell). On the chosen one it enters
// it when the choice was not made by a press — the level the menu
// opened with, or one chosen by the arrows: a click at once, a touch unless
// another follows it (MENU_DOUBLE_TAP_WAIT) —, and asks whether to start it
// over (Restart) or continue it (Cancel) when it was: a second press on a
// level. A press off the frame enters the chosen level.
//
function onPointerActivate(inst) {
  if (inst.isLeavingScene) return false
  if (ConfirmDialog.isOpen(inst.dialog)) {
    ConfirmDialog.click(inst.dialog)
    return true
  }
  const level = levelUnderPointer(inst)
  if (!level) {
    enterLevel(inst, inst.levels[inst.selected])
    return true
  }
  onCellPress(inst, level.index, true)
  return true
}
//
// Not before the scene is ready: a tap left over from the screen before
// would start a level (see MENU_SCENE_GUARD_DELAY).
//
function onCellPress(inst, index, isTouch) {
  if (!inst.sceneReady) return
  if (index !== inst.selected) {
    selectLevel(inst, index)
    inst.pressed = index
    return
  }
  const level = inst.levels[index]
  if (inst.pressed !== index) {
    if (!isTouch) return enterLevel(inst, level)
    inst.pressed = index
    inst.entryIn = MENU_DOUBLE_TAP_WAIT
    return
  }
  if (!level.playable || inst.isLeavingScene || isMenuTransitionBlocking(inst.k)) return
  openRestartDialog(inst, level, true)
}
//
// A tap no other has followed in time enters its level.
//
function updateTapEntry(inst, dt) {
  if (inst.entryIn <= 0 || !inst.sceneReady) return
  inst.entryIn -= dt
  inst.entryIn <= 0 && enterLevel(inst, inst.levels[inst.selected])
}
//
// The mouse never reaches Kaplay (see no-mouse.js), so its click comes with
// the page point: on a cell it is a press on that cell (see onCellPress,
// none while the restart dialog is open or the menu is leaving), off the
// frame it does what Space does.
//
function onMousePress(inst, point) {
  const rect = inst.k.canvas.getBoundingClientRect()
  const x = (point.x - rect.left) * inst.k.width() / rect.width
  const y = (point.y - rect.top) * inst.k.height() / rect.height
  const index = MenuFrame.cellAt(inst.frame, x, y)
  if (index < 0) return onStartKey(inst, MENU_KEY_START)
  if (inst.isLeavingScene || ConfirmDialog.isOpen(inst.dialog) || isMenuTransitionBlocking(inst.k)) return
  onCellPress(inst, index, false)
}
function onBackKey(inst) {
  if (!inst.sceneReady || inst.isLeavingScene || isMenuTransitionBlocking(inst.k)) return
  if (isRepeatedKeyPress(inst, MENU_KEY_BACK)) return
  if (ConfirmDialog.isOpen(inst.dialog)) {
    ConfirmDialog.close(inst.dialog)
    return
  }
  inst.entryIn = 0
  stopMenuLoops(inst.music, inst.sound, inst.caveSound)
  goAfterPreparingAssets(inst.k, "ready")
}
//
// Enters a playable level: it continues the saved lesson of that level or
// starts from its first one; locked levels ignore the press.
//
function enterLevel(inst, level) {
  if (!level.playable || inst.isLeavingScene || isMenuTransitionBlocking(inst.k)) return
  const saved = get('lastLesson', null)
  const lesson = saved?.startsWith(level.lessonPrefix) ? saved : level.firstLesson
  leaveForLevel(inst, level.section, lesson)
}
//
// Leaves for a level once nothing of the restart dialog is left on screen
// (ConfirmDialog.whenGone): "Cancel" on a board raised by a tap continues
// the level while that board is only on its way up — the loader came in
// over it, and the board with its tags stood in the loader's backdrop.
//
function leaveForLevel(inst, section, lesson) {
  ConfirmDialog.whenGone(inst.dialog, () => snapForLevel(inst, section, lesson))
}
//
// The menu goes: one more frame of the backdrop alone (no frame, hero or
// cover: `snap`) is drawn and kept for that level's loader
// (BootLoader.setLevelBackdrop) once the frame is through, then the
// transition starts. A level chosen and entered at once is still fading in, or
// the one before it out: its backdrop is shown whole for that frame.
//
function snapForLevel(inst, section, lesson) {
  beginMenuSceneLeave(inst)
  const { backdrop } = inst.levels.find(level => level.section === section)
  Object.keys(inst.bgOpacity).forEach(key => (inst.bgOpacity[key] = Number(key === backdrop)))
  showForestLife(inst, 0)
  inst.snap = { section, lesson, asked: false }
}
//
// The backdrop's frame is through: kept for the loader, which comes in
// over it at once (the frame eased into its blurred self: the level never
// leaves the screen) and stays up till the level shows; the way into the
// level starts, the menu's sounds heard on (eased by a keeper that stays
// through the scene change) till then — only those of the level's own
// ambience (quietUnderLoader).
//
function snapBackdrop(inst) {
  const { k, snap } = inst
  BootLoader.setLevelBackdrop(snap.section, k.canvas, inst.laidOut)
  BootLoader.setLoaderScene(snap.lesson)
  BootLoader.showLoader({ fromBackdrop: true })
  inst.snap = null
  endHeardMenu()
  quietUnderLoader(inst, snap.section)
  heardMenu = inst
  inst.keeper = k.add([k.stay(), { update: () => updateMenuMusic(inst, k.dt()) }])
  inst.keeper.on('sceneEnter', () => (inst.entered = true))
  BootLoader.setHideWatcher(() => onLoaderHidden(inst))
  showTransitionToLevel(k, snap.lesson, { keepSound: true, underLoader: true })
}
//
// Under a level's loader the menu stands still, and its living sounds would
// hang on at their last loudness: on the way into the forest only its
// birds are heard on (the buzz of Valera's wings and the cave's
// sounds stop), into the cave all of the cave but its flies' buzz
// and its drips (no water is heard under a loader).
//
function quietUnderLoader(inst, section) {
  if (section === CAVE_SECTION) {
    CaveSound.hushFlies(inst.caveSound)
    CaveSound.hushDrips(inst.caveSound)
    return
  }
  Sound.stopWingHum(inst.sound)
  CaveSound.stop(inst.caveSound)
}
//
// The loader went: once the level's scene has come in, the level shows —
// the menu's sounds stop.
//
function onLoaderHidden(inst) {
  inst.entered && endHeardMenu()
}
//
// The menu's sounds heard on under the loader (see snapBackdrop) stop —
// the level shows, or the menu is back (Esc under the loader).
//
function endHeardMenu() {
  const inst = heardMenu
  if (!inst) return
  heardMenu = null
  BootLoader.setHideWatcher(null)
  stopMenuLoops(inst.music, inst.sound, inst.caveSound)
  inst.keeper.exists() && inst.keeper.destroy()
  unregisterEngineTeardown(inst.teardown)
}
//
// True for the second hearing of one key press (see MENU_KEY_REPEAT_GUARD).
//
function isRepeatedKeyPress(inst, key) {
  const now = inst.k.time()
  const repeated = inst.lastKey === key && now - inst.lastKeyAt < MENU_KEY_REPEAT_GUARD
  inst.lastKey = key
  inst.lastKeyAt = now
  return repeated
}
//
// "Yes" in the restart dialog: the selected level's saved state is cleared
// (its completed mark stays) and it starts from its first lesson. Every
// level after it is forgotten whole, so it is a "?" again until reached —
// a level, not a cell with none yet (no section: saving under no name
// threw, and "Restart" ended on the engine's error screen). What winks at
// the hero in them (halo.js) winks again.
//
function restartLevel(inst) {
  const level = inst.levels[inst.selected]
  if (inst.isLeavingScene || !level.playable) return
  const fresh = { completed: level.completed, ...(level.hiddenUntilReached && level.reached ? { reached: true } : {}) }
  //
  // A restart is not the first start: the forest flower fills at once.
  //
  level.section === 'forest' && (fresh.flowerSeen = true)
  set(level.section, fresh)
  const later = inst.levels.slice(level.index + 1).filter(({ section }) => section)
  later.forEach(({ section }) => set(section, { completed: false }))
  ;[level, ...later].forEach(({ section }) => Halo.forget(section))
  set('lastLesson', level.firstLesson)
  leaveForLevel(inst, level.section, level.firstLesson)
}
//
// The level under the pointer: the one whose cell of the frame it is in
// (MenuFrame.cellAt); off the frame none.
//
function levelUnderPointer(inst) {
  const mouse = inst.k.mousePos()
  return inst.levels[MenuFrame.cellAt(inst.frame, mouse.x, mouse.y)] ?? null
}
function onUpdate(inst) {
  if (inst.isLeavingScene) return
  const { k } = inst
  const dt = k.dt()
  updatePointerHover(inst)
  updateTapEntry(inst, dt)
  if (inst.isLeavingScene) return
  const level = inst.levels[inst.selected]
  //
  // The hero stands in the selected level's cell, sliding there from the
  // one he left. A fresh vec2, not an in-place edit: Kaplay only refreshes
  // the transform of a fixed object when its pos is assigned.
  //
  const hero = inst.heroInst.character
  hero.pos = k.vec2(inst.heroX, slideHero(inst, level.heroY, dt))
  inst.levels.forEach(row => updateLevelRow(inst, row, dt))
  updateBackdropFade(inst, level.backdrop, dt)
  inst.caveBg && inst.bgOpacity[BACKDROP_CAVE] > MENU_FADE_EPS && CaveMenuBg.onUpdate(inst.caveBg)
  inst.bgOpacity[BACKDROP_CLOSED] > MENU_FADE_EPS && WonderingHero.onUpdate(inst.wonderer, dt)
  ChainBuoy.onUpdate(inst.forestEyes, hero.pos.x, hero.pos.y, dt, ChainBuoy.collectSights(inst.forestEyes, inst.crawler, inst.forestLife?.valera), true, inst.crawler)
  BombTree.onUpdate(inst.earTrees, dt)
  SpikyTomato.onUpdate(inst.tomatoes, dt)
  showForestLife(inst, dt)
  updateMenuCrawler(inst, dt)
  updateMenuForestLife(inst, dt)
  updateMenuGrass(inst, dt)
  updateMenuMusic(inst, dt)
  updateReveal(inst, dt)
}
//
// The cover over a menu still coming up: held until its living parts are
// made and every asset has loaded (and a few frames drawn under it), then
// faded away — everything appears together.
//
function updateReveal(inst, dt) {
  if (inst.cover <= 0) return
  inst.revealWait += dt
  if (inst.revealIn > 0 && inst.revealWait < MENU_REVEAL_MAX) {
    inst.lifeReady && inst.k.loadProgress() >= 1 && inst.revealIn--
    return
  }
  inst.cover = Math.max(0, inst.cover - dt / MENU_REVEAL_FADE)
}
//
// Switching backdrops one after the other: every other picture fades out
// first; the selected one fades in only when none of them is left.
//
function updateBackdropFade(inst, shown, dt) {
  const others = Object.keys(inst.bgOpacity).filter(key => key !== shown)
  others.forEach(key => {
    inst.bgOpacity[key] = Math.max(0, inst.bgOpacity[key] - dt / BG_FADE_OUT_TIME)
  })
  if (others.some(key => inst.bgOpacity[key] > 0)) return
  inst.bgOpacity[shown] = Math.min(1, inst.bgOpacity[shown] + dt / BG_FADE_IN_TIME)
}
//
// The crawler heads for a new
// random spot of its strip every few seconds.
//
function updateMenuCrawler(inst, dt) {
  const crawler = inst.crawler
  inst.crawlerT -= dt
  if (inst.crawlerT <= 0) {
    inst.crawlerT = MENU_CRAWLER_RETARGET_MIN + Math.random() * MENU_CRAWLER_RETARGET_RANGE
    crawler.homeX = crawler.minX + Math.random() * (crawler.maxX - crawler.minX)
  }
  Predator.update(crawler, dt)
}
//
// The crawler and all that lives in the forest shows with it only (the veil
// fades them with it).
//
function showForestLife(inst, dt) {
  const hidden = inst.bgOpacity[BACKDROP_FOREST] <= MENU_FADE_EPS
  inst.crawler.obj.hidden = hidden
  inst.grassLayer.hidden = hidden
  const life = inst.forestLife
  if (!life) return
  Ants.setHidden(life.ants, hidden)
  Anthill.setHidden(life.anthill, hidden)
  AppleBug.setHidden(life.bug, hidden)
  WaterFlower.setHidden(life.flower, hidden)
  for (const layer of life.fruitLayers) layer.hidden = hidden
  life.birds && (life.birds.hidden = hidden)
  life.runners && (life.runners.hidden = hidden)
  updateForestMidges(life.midges, dt, hidden ? 0 : OPAQUE)
}
//
// The lake's water, the tree's apples, the bug, the flower and the midges
// live all the while.
//
function updateMenuForestLife(inst, dt) {
  inst.lake && Lake.onUpdate(inst.lake)
  const life = inst.forestLife
  if (!life) return
  Ants.onUpdate(life.ants, dt)
  Anthill.onUpdate(life.anthill, dt)
  updateMenuBirds(inst, life, dt)
  //
  // An apple falls with the level's soft thud, heard with the forest only.
  //
  life.orchard.sound = life.fruitLayers[0].hidden ? null : inst.sound
  TreeFruit.tickForestTreeFruits(life.orchard, dt, inst.forestLayout.groundAt)
  updateMenuWaterCycle(life, dt)
}
//
// The crawler, the bug, the runner birds and Valera by the ground bend the plants, the grass
// and the flower they brush past, as in the level.
//
function updateMenuGrass(inst, dt) {
  const { grass, forestLife } = inst
  ForestGrass.beginMovers(grass)
  ForestGrass.addAnimals(grass, forestLife?.bug, AppleBug.isOnSurface(forestLife?.bug), inst.crawler)
  ForestGrass.addFlyer(grass, Valera.overGround(forestLife?.valera, inst.valeraOverGround), inst.k.time())
  ForestGrass.addBirds(grass, forestLife?.runners)
  ForestGrass.onUpdate(grass, dt, null)
  PlantSway.onUpdate(inst.plantSway, grass.movers, grass.moverCount, dt, null)
  ChainBuoy.brushLeaves(inst.forestEyes, grass.movers, 0, grass.moverCount, dt)
  ChainBuoy.onBirdsPassing(inst.forestEyes, forestLife?.runners, dt)
  for (let i = 0; forestLife && i < grass.moverCount; i++) WaterFlower.onBrushed(forestLife.flower, grass.movers[i], dt)
}
//
// Nobody shakes the flower or knocks the apples down in the menu: a full
// drop falls on its own after a short wait; once it has watered the tree
// (onMenuDropLanded) an apple falls a little later.
//
function updateMenuWaterCycle(life, dt) {
  if (life.appleLeft > 0) {
    life.appleLeft -= dt
    life.appleLeft <= 0 && dropMenuApple(life)
    return
  }
  if (!WaterFlower.isRipe(life.flower)) return
  life.flowerWait -= dt
  if (life.flowerWait > 0) return
  life.flowerWait = nextMenuFlowerWait()
  WaterFlower.pierce(life.flower)
}
//
// The drop splashed down by the tree: a new apple starts growing, and an
// apple falls once it has had time to ripen.
//
function onMenuDropLanded(inst) {
  const life = inst.forestLife
  if (!life) return
  TreeFruit.waterForestTreeApples(life.orchard)
  life.appleLeft = MENU_APPLE_FALL_AFTER
}
function dropMenuApple(life) {
  const hasDropped = !TreeFruit.hasForestAnchorFruitDropInWorld(life.orchard) && TreeFruit.releaseForestAnchorFruit(life.orchard)
  hasDropped || (life.appleLeft = MENU_APPLE_RETRY)
}
function nextMenuFlowerWait() {
  return MENU_FLOWER_WAIT_MIN + Math.random() * MENU_FLOWER_WAIT_RANGE
}
//
// A touch sliding over a cell selects it (the game takes no mouse; touches
// arrive through the pointer); a resting touch never fights the keyboard.
//
function updatePointerHover(inst) {
  if (ConfirmDialog.isOpen(inst.dialog)) {
    ConfirmDialog.updatePointer(inst.dialog)
    inst.lastMouse = { x: inst.k.mousePos().x, y: inst.k.mousePos().y }
    return
  }
  const mouse = inst.k.mousePos()
  const moved = mouse.x !== inst.lastMouse.x || mouse.y !== inst.lastMouse.y
  inst.lastMouse = { x: mouse.x, y: mouse.y }
  const level = levelUnderPointer(inst)
  moved && level && selectLevel(inst, level.index)
}
//
// The hero's height eased toward the chosen cell's (see MENU_HERO_SLIDE_RATE),
// settling on it exactly (whole px: his picture is crisp only there).
//
function slideHero(inst, targetY, dt) {
  const gap = targetY - inst.heroAtY
  inst.heroAtY = Math.abs(gap) < MENU_HERO_SNAP ? targetY : inst.heroAtY + gap * Math.min(1, dt * MENU_HERO_SLIDE_RATE)
  return inst.heroAtY
}
//
// A level's cell: the selected one's backdrop goes out of focus, the
// others' come back (see MENU_CELL_BLUR).
//
function updateLevelRow(inst, row, dt) {
  const chosen = row.index === inst.selected
  row.focus += ((chosen ? 1 : 0) - row.focus) * Math.min(1, dt * MENU_CELL_FADE_RATE)
}
//
// Fades the birds toward full volume on the forest's cell, toward silence
// on any other (and the cave ambience on the cave's cell).
//
function updateMenuMusic(inst, dt) {
  const backdrop = inst.levels[inst.selected].backdrop
  updateMenuCaveSound(inst, backdrop === BACKDROP_CAVE, dt)
  const birds = inst.music.birds
  if (!birds) return
  const target = backdrop === BACKDROP_FOREST ? MENU_BIRDS_VOLUME : 0
  const step = MENU_BIRDS_VOLUME * dt / MENU_BIRDS_FADE_SEC
  birds.volume = birds.volume < target ? Math.min(target, birds.volume + step) : Math.max(target, birds.volume - step)
}
//
// Fades the cave's drips and draught in on the cave's cell, out elsewhere;
// they only run while they can be heard.
//
function updateMenuCaveSound(inst, shown, dt) {
  const step = dt / MENU_CAVE_FADE_SEC
  inst.caveVolume = shown ? Math.min(1, inst.caveVolume + step) : Math.max(0, inst.caveVolume - step)
  CaveSound.setVolume(inst.caveSound, inst.caveVolume)
  inst.caveBg && inst.caveVolume > 0 && CaveSound.onUpdate(inst.caveSound, dt, inst.caveBg.ear)
}
//
// The forest's, the cave's and the wondering hero's backdrops (a switch
// fades the old one out, then the new one in): the last with its own
// opacity, the forest and the cave whole — every part at once — under the veil (drawBackdropVeil).
//
function drawBackdrops(inst) {
  if (!backdropShown(inst)) return
  const forest = inst.bgOpacity[BACKDROP_FOREST]
  forest > MENU_FADE_EPS && drawForestBackdrop(inst)
  inst.caveBg && inst.bgOpacity[BACKDROP_CAVE] > MENU_FADE_EPS && CaveMenuBg.onDraw(inst.caveBg)
  const closed = inst.bgOpacity[BACKDROP_CLOSED]
  closed > MENU_FADE_EPS && WonderingHero.onDraw(inst.wonderer, closed)
}
//
// The veil over a forest or cave backdrop still coming in or going out:
// the screen's base colour, as thick as the backdrop is still missing.
//
function drawBackdropVeil(inst) {
  if (!backdropShown(inst)) return
  const shown = Math.max(inst.bgOpacity[BACKDROP_FOREST], inst.bgOpacity[BACKDROP_CAVE])
  if (shown <= MENU_FADE_EPS || shown >= OPAQUE) return
  const { k } = inst
  k.drawRect({
    pos: k.vec2(-MENU_BG_EDGE_OVERSCAN, -MENU_BG_EDGE_OVERSCAN),
    width: k.width() + MENU_BG_EDGE_OVERSCAN * 2,
    height: k.height() + MENU_BG_EDGE_OVERSCAN * 2,
    color: getRGB(k, CFG.visual.colors.ready.background),
    opacity: OPAQUE - shown
  })
}
//
// The clouds' top: the screen's, but in a low view that of the sky over the trees, past it (Clouds.isLowView).
//
function menuCloudTop(height) {
  return Clouds.isLowView(height) ? MENU_CLOUD_TOP + height - CFG.visual.forest.playfieldHeight : MENU_CLOUD_TOP
}
//
// The forest goes back to front like the level: baked sky and parallax
// rows, the trees' birds and the drifting clouds among them, the baked front scene
// — all of it opaque (the veil fades it).
//
function drawForestBackdrop(inst) {
  const birds = inst.forestLife?.birds
  drawForestPieces(inst, PART.FAR)
  TreeBirds.onDraw(birds, BIRD_ROW.FAR, inst.view)
  Clouds.onDraw(inst.clouds, Clouds.DEPTH.FAR)
  drawForestPieces(inst, PART.MID)
  TreeBirds.onDraw(birds, BIRD_ROW.MID, inst.view)
  Clouds.onDraw(inst.clouds, Clouds.DEPTH.MID)
  drawForestPieces(inst, PART.NEAR)
  TreeBirds.onDraw(birds, BIRD_ROW.NEAR, inst.view)
  Clouds.onDraw(inst.clouds, Clouds.DEPTH.FRONT)
  drawForestPieces(inst, PART.GROUND)
}
//
// What stands before the ground's stones and trunks and the ants on them: the tall plants, the trampolines, the lake (bed,
// algae, water), the bomb trees' roots and trees with their bombs, then the stalk-eyes.
//
function drawForestStanding(inst) {
  if (!backdropShown(inst) || inst.bgOpacity[BACKDROP_FOREST] <= MENU_FADE_EPS) return
  const { k } = inst
  inst.plantRows[PART.TALL].forEach(row => PlantSway.drawRow(row))
  inst.menuTramps.forEach(t => drawMenuTramp(k, t, OPAQUE))
  Lake.drawBed(k, inst.lake, OPAQUE)
  Lake.drawAlgae(k, inst.lake, OPAQUE)
  Lake.drawFill(k, inst.lake, OPAQUE)
  BombTree.onDrawRoots(inst.earTrees, OPAQUE)
  BombTree.onDrawTrees(inst.earTrees, OPAQUE)
  SpikyTomato.onDraw(inst.tomatoes, OPAQUE)
  ChainBuoy.onDraw(inst.forestEyes, forestEyeBerryColors(k))
}
//
// The small plants and the grass, in front of the animals.
//
function drawMenuGrass(inst) {
  inst.plantRows[PART.LOW].forEach(row => PlantSway.drawRow(row))
  PlantSway.drawFront(inst.plantSway, null)
  ForestGrass.onDraw(inst.grass, null)
}
function drawForestPieces(inst, part) {
  const { forestPieces } = inst
  for (let i = 0; i < forestPieces.length; i++) {
    const { part: own, row, x, y } = forestPieces[i]
    own === part && StripPage.onDraw(row, WHOLE_VIEW, x, y)
  }
}
//
// The chosen cell's painting out of focus (and that of the one just left,
// coming back): what the frame has drawn within the cell's box, taken into
// the soft layer, then laid back blurred and dimmed through the cell's mask;
// none in the frame taken for the loader.
//
function drawCells(inst) {
  if (inst.isLeavingScene) return
  const { k, frame, cell } = inst
  for (let i = 0; i < inst.levels.length; i++) {
    if (inst.levels[i].focus <= MENU_FADE_EPS) continue
    cell.i = i
    cell.focus = inst.levels[i].focus
    SoftLayer.capture(k, MenuFrame.maskBox(frame, i, cell.rect))
    k.drawMasked(inst.cellDraws.soft, inst.cellDraws.mask)
  }
}
//
// The drawing passes a cell takes (made once: no new functions every
// frame).
//
function createCellDraws(inst) {
  return {
    soft: () => SoftLayer.onDraw(inst.k, MENU_CELL_BLUR * inst.cell.focus, OPAQUE - (OPAQUE - MENU_CELL_SHADE) * inst.cell.focus),
    mask: () => MenuFrame.onDrawMask(inst.frame, inst.cell.i)
  }
}
//
// The frame with its painted cells, over the backdrop: its dark halo only as
// far as a painted backdrop shows (on the plain near-black one it was a
// stain round the frame). The cells of the levels closed yet are dark, a "?" in each, but
// for the one the hero stands in.
//
function drawFrame(inst) {
  const painted = Math.max(inst.bgOpacity[BACKDROP_FOREST], inst.bgOpacity[BACKDROP_CAVE])
  if (inst.isLeavingScene) return
  MenuFrame.onDraw(inst.frame, painted)
  for (const level of inst.levels) level.playable || MenuFrame.onDrawClosed(inst.frame, level.index, inst.closedMark, OPAQUE - level.focus)
}
//
// The key hint centred at the bottom.
//
function drawLevelTexts(inst) {
  if (inst.isLeavingScene) return
  const { k, layout } = inst
  k.drawSprite({
    sprite: inst.hintSprite,
    pos: k.vec2(k.width() / 2, layout.hintY),
    anchor: 'center',
    opacity: MENU_HINT_OPACITY
  })
}
//
// Whether the backdrop is drawn: till the menu leaves, and in the frame
// taken for the loader (leaveForLevel).
//
function backdropShown(inst) {
  return !inst.isLeavingScene || Boolean(inst.snap)
}
//
// Solid cover while leaving — the menu art never flashes during level load
// (none in the frame taken for the loader: it is taken once that frame is
// all drawn, after Kaplay's frame callback).
//
function drawLeaveCover(inst) {
  if (!inst.isLeavingScene) return
  if (inst.snap) {
    inst.snap.asked || queueMicrotask(() => snapBackdrop(inst))
    inst.snap.asked = true
    return
  }
  const { k } = inst
  k.drawRect({ pos: k.vec2(0, 0), width: k.width(), height: k.height(), color: getRGB(k, MENU_LEAVE_BG_HEX) })
}
//
// The same cover while the menu comes up (fading away once it is all there).
//
function drawRevealCover(inst) {
  if (inst.cover <= 0 || inst.isLeavingScene) return
  const { k } = inst
  k.drawRect({ pos: k.vec2(0, 0), width: k.width(), height: k.height(), color: getRGB(k, MENU_LEAVE_BG_HEX), opacity: inst.cover })
}
function beginMenuSceneLeave(inst) {
  if (inst.isLeavingScene) return
  inst.isLeavingScene = true
  inst.pointerCancel?.cancel()
  inst.heroInst.character.hidden = true
}
function onMenuLeave(inst) {
  inst.closed = true
  inst.keyCancels.forEach(c => c?.cancel?.())
  inst.startCancel.cancel()
  inst.backCancel.cancel()
  inst.pointerCancel?.cancel()
  inst.mouseCancel?.()
  CanvasBackdrop.clearCanvasBackdrop(inst.k)
  heardMenu === inst || stopMenuLoops(inst.music, inst.sound, inst.caveSound)
  heardMenu === inst || unregisterEngineTeardown(inst.teardown)
  inst.heroInst.character.destroy()
}
//
// The engine goes with the menu still on it (or heard on under a level's
// loader): its loops stop, and its click listener comes off the page —
// no-mouse.js keeps those for the page's whole life, and through it every
// engine a window resize or a turn of the phone tore down under the menu
// stayed in memory whole (5 MB of heap and its decoded sounds a time).
//
function onMenuEngineGone(inst) {
  inst.mouseCancel?.()
  if (heardMenu === inst) return endHeardMenu()
  stopMenuLoops(inst.music, inst.sound, inst.caveSound)
  keepChoice(inst)
}
//
// The same menu comes back on the next engine: it goes on with the level
// chosen, a tap waiting for its second and a board hanging open. On a phone the
// first tap brings the fullscreen back, and the new engine with it.
//
function keepChoice(inst) {
  if (inst.isLeavingScene) return
  const { selected, pressed, entryIn, continueOnNo } = inst
  keptChoice = { selected, pressed, entryIn, continueOnNo, isAsking: ConfirmDialog.isHanging(inst.dialog) }
}
//
// Stops the menu's looping sounds: its music, the cave ambience and
// Valera's wings (its own update, which would fade it out,
// stops with the scene).
//
function stopMenuLoops(music, sound, caveSound) {
  stopMenuMusic(music)
  Sound.stopWingHum(sound)
  CaveSound.stop(caveSound)
}
//
// True while a live pre-level transition overlay owns input. Clears a stale
// transitionCleanup handle left behind after a broken leave.
//
function isMenuTransitionBlocking(k) {
  if (!k.transitionCleanup) return false
  if (k._transitionOverlay?.exists?.()) return true
  try { k.transitionCleanup() } catch (_) { /* stale cleanup */ }
  k.transitionCleanup = null
  return false
}
//
// Normalises the saved lesson (legacy 'lastLevel' key, stale names,
// section-complete markers) and writes it back when it changed.
//
function syncMenuLastLesson() {
  const legacy = get('lastLevel', null)
  if (legacy) {
    get('lastLesson', null) || set('lastLesson', legacy.replace(/^level-/, 'lesson-'))
    localStorage.removeItem('lastLevel')
  }
  const saved = get('lastLesson', null)
  const normalized = normalizeSceneName(saved)
  const next = normalized in MENU_COMPLETE_NEXT_LESSON ? MENU_COMPLETE_NEXT_LESSON[normalized] : normalized
  //
  // A save from a removed level (word / touch / time) has no scene to resume.
  //
  const lastLevel = LEVELS.some(level => next?.startsWith(level.lessonPrefix)) ? next : null
  lastLevel !== saved && set('lastLesson', lastLevel)
  return lastLevel
}
//
// The menu's birds, silent until the forest is selected. No load waits for
// them: they join in once they have come in.
//
function startMenuMusic(k) {
  const music = { birds: null, over: false }
  startMenuBirds(k, music).catch(ignoreMenuBirdsError)
  return music
}
//
// Decoded, the recording takes 17 MB: it lives as long as the menu plays
// it — taken off the engine's list of sounds at once, or it would stay
// there through every level.
//
async function startMenuBirds(k, music) {
  const response = await fetch(versioned(MENU_BIRDS_URL))
  if (!response.ok || music.over) return
  const buffer = await k.audioCtx.decodeAudioData(await response.arrayBuffer())
  if (music.over) return
  const birds = k.loadSound(MENU_BIRDS_SOUND, buffer)
  k._k?.assets?.sounds?.assets?.delete?.(MENU_BIRDS_SOUND)
  music.birds = k.play(birds, { loop: true, volume: 0 })
}
function ignoreMenuBirdsError() {}
//
// The cave level's ambience, running silent until the cave's cell is
// selected.
//
function startMenuCaveSound(sound) {
  const caveSound = CaveSound.create(sound, 0)
  CaveSound.startAmbience(caveSound)
  return caveSound
}
//
// HTML music can resume after pause() if play() resolves late, and then keeps
// sounding once the Web Audio graph is torn down for the Forest loader — so
// the tracks are hushed repeatedly for a while.
//
function stopMenuMusic(music) {
  const { birds } = music
  music.over = true
  music.birds = null
  if (!birds) return
  hushMenuBirds(birds)
  const timer = setInterval(hushMenuBirds, MENU_HUSH_INTERVAL_MS, birds)
  setTimeout(clearInterval, MENU_HUSH_DURATION_MS, timer)
}
function hushMenuBirds(birds) {
  birds.volume = 0
  birds.loop = false
  birds.paused = true
  birds.stop?.()
}
//
// Every bake the scene draws: the frame's halo, forest layers, hero cursor frames and the
// texts — each a no-op once loaded on this k.
//
function loadMenuAssets(k) {
  MenuFrame.loadHalo(k, computeMenuLayout(k).frameH, MENU_BAKE_SCOPE)
  loadMenuForestLayerSprites(k)
  Hero.loadHeroSprites(k)
  loadMenuTextSprites(k)
}
//
// Hint and "?" sprites at the window's text scale.
//
function loadMenuTextSprites(k) {
  const layout = computeMenuLayout(k)
  loadQuestionMarkSprite(k, layout.s)
  loadQuestionMarkSprite(k, closedMarkScale(layout))
  loadMenuHintSprite(k, layout.s)
}
//
// Key hint line (or, on a touch device, the tap hint): each key in the
// hint gold, then its meaning in the text cream, with a dark drop shadow
// under both.
//
function loadMenuHintSprite(k, s) {
  const touch = isTouchDevice()
  const name = menuHintSpriteName(s, touch)
  if (k.getSprite(name)) return
  const { runs, size, width } = hintLine(k, s, touch)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width + MENU_HINT_PAD * 2)
  canvas.height = Math.ceil(size * 1.3 + MENU_HINT_PAD * 2)
  const ctx = canvas.getContext('2d')
  ctx.font = `${size}px ${MENU_TEXT_FONT}`
  ctx.direction = Locale.direction()
  ctx.textBaseline = 'top'
  let x = MENU_HINT_PAD
  runs.forEach(run => {
    if (run.color) {
      ctx.fillStyle = MENU_TEXT_SHADOW_HEX
      ctx.fillText(run.text, x + MENU_HINT_SHADOW_OFFSET, MENU_HINT_PAD + MENU_HINT_SHADOW_OFFSET)
      ctx.fillStyle = run.color
      ctx.fillText(run.text, x, MENU_HINT_PAD)
    }
    x += ctx.measureText(run.text).width
  })
  applyForestFilmGrainToCanvas(canvas, MENU_HINT_GRAIN_SEED)
  k.loadSprite(name, canvas)
}
//
// The hint's pieces as they stand from left to right (a language written from
// the right has its first one there), the size they are set in — smaller where
// the words would not fit across the screen — and how wide they are.
//
function hintLine(k, s, touch) {
  const items = touch ? MENU_TOUCH_HINT_ITEMS : MENU_HINT_ITEMS
  const runs = []
  items.forEach((item, i) => {
    runs.push({ text: item.key ? Locale.text(item.key) : MENU_HINT_ARROWS, color: FOREST_PAL.menuHintKey })
    runs.push({ text: MENU_HINT_KEY_GAP, color: null })
    runs.push({ text: Locale.text(item.label), color: MENU_TEXT_HEX })
    i < items.length - 1 && runs.push({ text: MENU_HINT_ITEM_GAP, color: null })
  })
  Locale.direction() === RIGHT_TO_LEFT && runs.reverse()
  const wanted = Math.round(MENU_HINT_SIZE * s)
  const wide = runs.reduce((sum, run) => sum + TextLine.widthOf(run.text, wanted, MENU_TEXT_FONT), 0)
  const fit = Math.min(1, (k.width() - MENU_FRAME_MARGIN * 2) / wide)
  return { runs, size: wanted * fit, width: wide * fit }
}
function menuHintSpriteName(s, touch) {
  return `${MENU_HINT_SPRITE}-v3-${touch ? MENU_HINT_KIND.TOUCH : MENU_HINT_KIND.KEYS}-${Locale.language()}-${Math.round(MENU_HINT_SIZE * s)}`
}
//
// "?" baked into a canvas sized to the glyph's ink box (measured, not the
// font's line box), with its drop shadow.
//
function loadQuestionMarkSprite(k, s) {
  const name = questionMarkSpriteName(s)
  if (k.getSprite(name)) return
  const size = Math.round(MENU_QUESTION_MARK_SIZE * s)
  const font = `${size}px ${MENU_TEXT_FONT}`
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = font
  const m = probe.measureText(MENU_QUESTION_MARK_TEXT)
  const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
  const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
  const shadow = MENU_QUESTION_MARK_SHADOW_OFFSET * s
  const pad = MENU_QUESTION_MARK_PAD
  const canvas = document.createElement('canvas')
  //
  // The shadow offset pads both sides, so the glyph itself stays centred.
  //
  canvas.width = Math.ceil(inkW + (shadow + pad) * 2)
  canvas.height = Math.ceil(inkH + (shadow + pad) * 2)
  const ctx = canvas.getContext('2d')
  ctx.font = font
  ctx.textBaseline = 'alphabetic'
  const x = pad + shadow + m.actualBoundingBoxLeft
  const y = pad + shadow + m.actualBoundingBoxAscent
  ctx.fillStyle = MENU_TEXT_SHADOW_HEX
  ctx.fillText(MENU_QUESTION_MARK_TEXT, x + shadow, y + shadow)
  ctx.fillStyle = MENU_QUESTION_MARK_HEX
  ctx.fillText(MENU_QUESTION_MARK_TEXT, x, y)
  k.loadSprite(name, canvas)
}
//
// The "?" of a closed cell: its scale to the wondering hero's.
//
function closedMarkScale({ frameH }) {
  return MenuFrame.leastRoom(frameH) * MENU_CLOSED_MARK / MENU_QUESTION_MARK_SIZE
}
function questionMarkSpriteName(s) {
  return `${MENU_QUESTION_MARK_SPRITE}-v2-${Math.round(MENU_QUESTION_MARK_SIZE * s)}`
}
//
// Forest backdrop layers for the current screen size: as an earlier visit kept them, else painted.
//
function forestMenuBackdrop(width, height) {
  const cacheKey = `${width}x${height}`
  return keptForestLayers(cacheKey) ?? keepForestLayers(generateForestMenuBackdrop({ width, height }), cacheKey)
}
//
// The forest's layers as kept (see MENU_BAKE_SCOPE): each one's picture
// and, in one list, their places; null unless all of them were kept.
//
function keptForestLayers(cacheKey) {
  const places = BakeCache.json(MENU_BAKE_SCOPE, `${FOREST_BAKE}-${cacheKey}`)
  const layers = places?.map((place, i) => ({ ...place, canvas: BakeCache.image(MENU_BAKE_SCOPE, `${FOREST_BAKE}-${cacheKey}-${i}`) }))
  return layers?.every(layer => layer.canvas) ? layers : null
}
function keepForestLayers(layers, cacheKey) {
  layers.forEach((layer, i) => BakeCache.keepImage(MENU_BAKE_SCOPE, `${FOREST_BAKE}-${cacheKey}-${i}`, layer.canvas))
  BakeCache.keepJson(MENU_BAKE_SCOPE, `${FOREST_BAKE}-${cacheKey}`, layers.map(layer => Object.fromEntries(Object.entries(layer).filter(([key]) => key !== 'canvas'))))
  return layers
}
//
// Uploads the forest layers once per live k and screen size (keyed by k, so a fresh engine
// after a resolution swap re-uploads instead of finding an empty registry; a phone turned over may
// change the canvas under the same k: the layers baked for the size before stood with their ground
// under the screen's bottom edge, the rest of the menu hanging in the sky).
// Returns the draw list (under the lake). Each has textures of its own, given back
// whole as the menu is left (releaseMenuAssets): the plants that sway one (SWAYING_PARTS), the others the strips of them that hold anything
// no nearer one hides (`row`): so the nearest is taken first. Their canvases are given back at once: 20 MB stood in memory all the menu through.
//
const menuForestPiecesByK = new WeakMap()
function loadMenuForestLayerSprites(k) {
  const size = menuBakeSize(k)
  const loaded = menuForestPiecesByK.get(k)
  if (loaded?.size === size) return loaded.pieces
  releaseForestPieces(k)
  const cover = RowStrip.newCover(Math.ceil(k.width()), Math.ceil(k.height()))
  const pieces = forestMenuBackdrop(k.width(), k.height()).reduceRight((nearer, piece, i) => [loadForestPiece(k, piece, i, cover), ...nearer], [])
  menuForestPiecesByK.set(k, { size, pieces })
  return pieces
}
function loadForestPiece(k, { canvas, ...piece }, i, cover) {
  const sprite = `${MENU_FOREST_LAYER_SPRITE}-v3-${i}`
  const isSwaying = SWAYING_PARTS.includes(piece.part)
  const row = isSwaying ? null : RowStrip.create(k, sprite, canvas, { cover, x: piece.x, y: piece.y })
  isSwaying && k.loadSprite(sprite, canvas, { singular: true })
  BakeCache.freeCanvas(canvas)
  return isSwaying ? { ...piece, sprite } : { ...piece, row }
}
function releaseForestPieces(k) {
  menuForestPiecesByK.get(k)?.pieces.forEach(({ row, sprite }) => (row ? StripPage.release(row) : unloadSprite(k, sprite)))
  menuForestPiecesByK.delete(k)
}
//
// The backdrop's plants as rows that bend (PlantSway), by their layer.
//
function createMenuPlantRows(sway, pieces, { groundAt }) {
  const rowsOf = (part, z) => pieces
    .filter(piece => piece.part === part)
    .map(({ sprite, x, y, plants }) => PlantSway.addRow(sway, { sprite, x, y, baseAt: groundAt, plants, z }))
  return { [PART.TALL]: rowsOf(PART.TALL, MENU_ANT_Z), [PART.LOW]: rowsOf(PART.LOW, MENU_GRASS_Z) }
}
//
// The grass along the whole ground, about as thick as the level's.
// It stands before the stones, the trunks and the mushrooms too.
//
function createMenuGrass(k, { ground, scale, isGrassy, groundAt }) {
  return ForestGrass.create({ k, x1: ground.x1, x2: ground.x2, isSpotFree: isGrassy, footAt: x => (isGrassy(x) ? x : null), baseY: groundAt, scale, dense: MENU_GRASS_DENSE })
}
//
// The roots of what grows live on the backdrop's ground.
//
function createMenuPlantRoots(inst) {
  const { k, grass, plantSway, forestLayout } = inst
  const rooted = [...plantSway.rooted, ...grass.tufts]
  const strips = PlantRoots.strips(k, MENU_PLANT_ROOTS_OF, rooted, forestLayout.groundAt, forestLayout.scale)
  k.add([k.z(MENU_PLANT_ROOTS_Z), { draw: () => drawMenuPlantRoots(inst, strips) }])
}
function drawMenuPlantRoots(inst, strips) {
  if (!backdropShown(inst) || inst.bgOpacity[BACKDROP_FOREST] <= MENU_FADE_EPS) return
  strips.forEach(({ sprite, x, y }) => inst.k.drawSprite({ sprite, pos: inst.k.vec2(x, y) }))
}
//
// The level's tiny ants on the backdrop's ground, trees, stump, stones, plants, grass, stalk-eyes and
// flower, and in their anthill.
//
function createMenuAnts({ k, forestLayout, forestPieces, earTrees, forestEyes, plantSway, grass }, flower, anthill) {
  const lived = [
    ...AntPlace.onPlants(plantSway, MENU_ANT_OVER),
    ...ForestGrass.antPlaces(grass, MENU_GRASS_Z + MENU_ANT_OVER),
    ...Anthill.antPlaces(anthill, MENU_ANT_OVER),
    ...ChainBuoy.antPlaces(forestEyes, MENU_ANT_Z),
    WaterFlower.antPlace(flower, MENU_WATER_FLOWER_Z + MENU_ANT_OVER)
  ]
  const ways = forestMenuAntWays(forestLayout, menuStones(forestPieces), earTrees, { ground: MENU_GROUND_ANT_Z, trees: MENU_ANT_Z }, lived)
  return Ants.create({ k, ...ways, groundAt: forestLayout.groundAt, groundZ: MENU_GROUND_ANT_Z, scale: forestLayout.scale, stage: { x1: 0, x2: k.width() } })
}
//
// What the stones on the backdrop's ground take up of it.
//
function menuStones(pieces) {
  return pieces.flatMap(piece => piece.stones ?? [])
}
//
// The level's lake for the menu layout (sprites keyed by window size, since
// the layout follows it).
//
function createMenuLake(k, forestLayout) {
  const { lake, groundY } = forestLayout
  return Lake.create({
    k,
    x1: lake.x1,
    x2Core: lake.x2Core,
    surfaceY: lake.surfaceY,
    floorY: groundY,
    spriteKey: `${MENU_LAKE_SPRITE_KEY}-${k.width()}x${k.height()}`
  })
}
//
// The level's crawler on the ground east of the lake.
//
function createMenuCrawler(inst) {
  const { k, forestLayout } = inst
  const { minX, maxX } = forestLayout.crawler
  const crawler = Predator.create({
    k,
    x: minX + Math.random() * (maxX - minX),
    minX,
    maxX,
    groundAt: forestLayout.footAt,
    hero: inst.heroInst,
    rushPace: MENU_CRAWLER_RUSH,
    sfx: inst.sound
  })
  //
  // Its feet stand on the uneven ground, as on the level's ground line.
  //
  crawler.surfaceRay = forestLayout.groundAt
  return crawler
}
//
// The two ground trampolines (their contact shadows are baked into the backdrop).
//
function createMenuTramps(k, forestLayout) {
  return forestLayout.tramps.map(t => ({ sprite: TrampMushroom.bake(k, t.kind, t.width), pos: k.vec2(t.x, t.footY) }))
}
function drawMenuTramp(k, tramp, opacity) {
  if (!tramp.sprite) return
  k.drawSprite({ sprite: tramp.sprite, pos: tramp.pos, anchor: 'bot', opacity })
}
//
// The forest's live life is created once its pictures are baked on this k
// (prewarmed at boot; a fresh engine bakes them on the first visit), unless
// the menu is gone by then.
//
function startMenuForestLife(inst) {
  loadMenuForestLife(inst.k).then(ready => onMenuForestLifeLoaded(inst, ready))
}
//
// The forest life's art is in: it is made (unless the menu is gone), and
// the menu may show — even if the making fails: waiting for it, the menu
// stood under its cover till MENU_REVEAL_MAX, an empty screen for seconds.
//
function onMenuForestLifeLoaded(inst, ready) {
  inst.lifeReady = true
  ready && !inst.closed && createMenuForestLife(inst)
}
function loadMenuForestLife(k) {
  const birds = Promise.all([loadTreeBird(), loadRunnerBird()])
  return Promise.all([AppleBug.load(k), Predator.load(k), WaterFlower.load(k), bakeLeftTreeApple(k), Valera.load(k), Anthill.load(k)]).then(baked => birds.then(() => baked.every(Boolean)))
}
//
// The level's apple tree crop on the menu's tree (its "level" for the
// bug and the crawler), the flies over the lake, the water flower at the trunk, the
// apple bug in its burrow and Valera on the big trees' branches.
//
function createMenuForestLife(inst) {
  const { k, forestLayout } = inst
  const { groundY, footAt, stumpX, flowerX, anthillX, lake, appleTreeX, bugHoleX, branchTrampX, scale } = forestLayout
  const hangs = leftTreeApples({ x: appleTreeX, y: footAt(appleTreeX) }, scale)
  const orchard = { k, treeFruitSpots: [], treeApples: TreeFruit.createForestTreeApples(hangs, leftTreeApplePicture(k)), appleClear: { x1: AppleBug.holeClearSpan(bugHoleX).x1, x2: branchTrampX + MENU_APPLE_PAST_TRAMP * scale } }
  TreeFruit.restoreForestTreeApples(orchard, MENU_TREE_APPLES)
  const midges = createForestMidges(k, groundY, { lakeX1: lake.x1, lakeX2: lake.x2, z: MENU_MIDGE_Z, areFlies: true })
  const tallEye = inst.forestEyes.buoys.find(buoy => buoy.prizeEye)
  gatherForestMidges(midges, 'eye', ChainBuoy.getChainBuoyEyePos(tallEye), scale)
  gatherForestMidges(midges, 'stump', { x: stumpX, y: footAt(stumpX) - (Stump.STUMP_H + STUMP_FLIES_UP) * scale }, scale)
  const flower = WaterFlower.create({
    k,
    x: flowerX,
    y: footAt(flowerX),
    lakeX2: lake.x2,
    z: MENU_WATER_FLOWER_Z,
    startDelay: MENU_FLOWER_START_DELAY,
    rootArea: { x1: 0, x2: k.width() },
    sfx: inst.sound,
    onSoilWatered: () => onMenuDropLanded(inst)
  })
  const anthill = Anthill.create({ k, x: anthillX, groundY: footAt(anthillX), z: MENU_ANTHILL_Z, moundZ: MENU_ANTHILL_Z })
  const ants = createMenuAnts(inst, flower, anthill)
  inst.crawler.levelInst = orchard
  inst.forestLife = {
    orchard,
    midges,
    flower,
    anthill,
    ants,
    fruitLayers: TreeFruit.mountForestTreeFruitLayers(k, orchard, MENU_FRUIT_Z, MENU_FALLEN_FRUIT_Z),
    bug: AppleBug.create({
      k,
      holeX: bugHoleX,
      groundY: footAt(bugHoleX),
      groundAt: footAt,
      lakeX2: lake.x2,
      treeX: appleTreeX,
      lastTreeX: forestLayout.rightTreeX,
      appleEndX: AppleBug.appleEnd(forestLayout.stumpX, menuStones(inst.forestPieces), forestLayout.scale),
      levelInst: orchard,
      midges,
      ants,
      flower,
      predator: inst.crawler,
      fieldTrampX: branchTrampX,
      onStep: (x, y, run) => Sound.playBugStep(inst.sound, menuBirdHeard(inst, x, y, CFG.audio.hear.step), run, x),
      tunnelZ: MENU_BUG_TUNNEL_Z,
      z: MENU_BUG_Z
    }),
    valera: createMenuValera(inst),
    birds: createMenuBirds(inst, midges),
    runners: createMenuRunners(inst, ants, orchard),
    dangers: Dangers.create(),
    flowerWait: nextMenuFlowerWait(),
    appleLeft: 0
  }
}
//
// The little green birds on the backdrop's trees and those of the three rows behind them: as many
// as the level has on so much of its ground.
//
function createMenuBirds(inst, midges) {
  const { k, forestLayout, forestPieces, earTrees, tomatoes, forestEyes } = inst
  const trees = forestMenuBirdTrees(forestLayout, k.width(), k.height(), earTrees, index => !SpikyTomato.isThere(tomatoes, index))
  const backRows = [PART.NEAR, PART.MID, PART.FAR].map(row => forestPieces.find(({ part, trees }) => part === row && trees)?.trees)
  const onShake = (x, y) => Sound.playEyeWhistle(inst.sound, menuBirdHeard(inst, x, y, CFG.audio.hear.step), x)
  const birds = TreeBirds.create({
    k,
    flies: midges,
    share: k.width() / CFG.visual.forest.worldWidth,
    onSing: (song, x, y, loud, dull) => Sound.playBirdSong(inst.sound, song, menuBirdHeard(inst, x, y, CFG.audio.hear.song) * loud, dull, x),
    onFlap: (x, y, loud) => Sound.playBirdFlap(inst.sound, menuBirdHeard(inst, x, y, CFG.audio.hear.wings) * loud, x),
    rows: [
      { trees: [...trees, ...onScreen(k, ChainBuoy.birdPerches(forestEyes, () => true, onShake))], crowns: TreeBirds.crownsOver(trees), shift: () => 0 },
      ...backRows.map(row => ({ trees: onScreen(k, row?.perches ?? []), crowns: row?.crowns ?? [], shift: () => 0 }))
    ]
  })
  k.add([k.z(MENU_TREE_BIRD_Z), { draw: () => TreeBirds.onDraw(birds, BIRD_ROW.LEVEL, inst.view) }])
  return birds
}
//
// Only the trees and perches that show: the menu's view never moves.
//
function onScreen(k, trees) {
  return trees.map(tree => tree.filter(({ x }) => x > 0 && x < k.width())).filter(tree => tree.length)
}
//
// The runners (they eat the apples that fall) between the lake and the cave, also where the screen ends before it: they run in and out of it.
//
function createMenuRunners(inst, ants, orchard) {
  const { k, forestLayout } = inst
  const runners = RunnerBirds.create({
    k,
    x1: forestLayout.lake.x2 + MENU_RUNNER_GAP,
    x2: forestLayout.caveX - MENU_RUNNER_GAP,
    gaps: [AppleBug.holeClearSpan(forestLayout.bugHoleX)],
    groundAt: forestLayout.groundAt,
    ants,
    food: {
      find: () => TreeFruit.forestFruitDown(orchard),
      finish: fruit => TreeFruit.finishForestFruit(orchard, fruit),
      onPeck: x => Sound.playBugChew(inst.sound, menuBirdHeard(inst, x, forestLayout.groundY, CFG.audio.hear.step), x),
      piece: TreeFruit.forestFruitPiece(k, orchard.treeApples.picture)
    },
    onStep: (x, y, run) => Sound.playBirdStep(inst.sound, menuBirdHeard(inst, x, y, CFG.audio.hear.step), run, x)
  })
  k.add([k.z(MENU_RUNNER_Z), { draw: () => RunnerBirds.onDraw(runners, inst.view) }])
  return runners
}
//
// Where the backdrop's forest is heard from: the hero's middle, were he on the stump.
//
function forestEarOnStump({ stumpX, footAt, scale }) {
  return { x: stumpX, y: footAt(stumpX) - (Stump.STUMP_H + MENU_EAR_OVER_STUMP) * scale }
}
//
// The birds and the apple bug are heard with the forest only.
//
function menuBirdHeard(inst, x, y, reach) {
  return Sound.heard(inst.sound, x, y, reach) * inst.bgOpacity[BACKDROP_FOREST]
}
function updateMenuBirds(inst, life, dt) {
  const dangers = Dangers.gather(life.dangers, null, inst.crawler, life.bug, life.valera, null, inst.tomatoes, inst.k.time())
  TreeBirds.onUpdate(life.birds, dt, dangers)
  RunnerBirds.onUpdate(life.runners, dt, dangers, null, life.valera, life.dangers.bug)
  Predator.minds(inst.crawler, RunnerBirds.placesOf(life.runners))
}
//
// Valera between the two branches (see MENU_VALERA_REST), in its own space:
// the backdrop's screen px over its scale. It wakes for a menu hero near
// and shows with the forest only. The crawler comes near neither branch: it is not told of it.
//
function createMenuValera(inst) {
  const { k, forestLayout } = inst
  const { leftBranch, rightBranch, scale } = forestLayout
  const toOwn = v => v / scale
  return Valera.create({
    k,
    stops: [
      {
        x: toOwn(leftBranch.x1 + (leftBranch.x2 - leftBranch.x1) * MENU_VALERA_LEFT_SHARE),
        y: toOwn(leftBranch.y) + MENU_VALERA_SEAT.left,
        perch: Valera.PERCH.BRANCH,
        wood: Valera.WOOD.LEFT_TREE
      },
      {
        x: toOwn(rightBranch.x1 + (rightBranch.x2 - rightBranch.x1) * MENU_VALERA_RIGHT_SHARE),
        y: toOwn(rightBranch.y) + MENU_VALERA_SEAT.right,
        perch: Valera.PERCH.BRANCH,
        wood: Valera.WOOD.RIGHT_TREE
      }
    ],
    rest: MENU_VALERA_REST,
    scale,
    getHeroPos: () => inValeraSpace(inst, inst.heroInst.character?.pos),
    getEarPos: () => inValeraSpace(inst, inst.forestEar),
    getComers: () => menuComers(inst.forestLife),
    isVisible: () => backdropShown(inst) && inst.bgOpacity[BACKDROP_FOREST] > MENU_FADE_EPS,
    sound: inst.sound,
    z: MENU_VALERA_Z,
    rootsZ: MENU_VALERA_ROOTS_Z
  })
}
function menuComers(life) {
  return life ? Dangers.gatherComers(life.dangers, life.runners, life.bug) : []
}
function inValeraSpace({ forestLayout }, pos) {
  return pos ? { x: pos.x / forestLayout.scale, y: pos.y / forestLayout.scale } : null
}
//
// The menu's bakes (see MENU_BAKE_SCOPE) settled: what of the cave's world
// it baked (`cave`: its picture was) kept with the level's, all of it written, and what was read
// from either store and not taken let go.
//
function settleMenuBakes(cave) {
  cave && CaveBakes.keepWorld(CaveLayout.BAKE_SCOPE)
  BakeCache.release(MENU_BAKE_SCOPE)
  BakeCache.release(CaveLayout.BAKE_SCOPE)
  BakeCache.save(MENU_BAKE_SCOPE)
  BakeCache.save(CaveLayout.BAKE_SCOPE)
}
//
// The menu's bakes under way are done (or failed): asked again, they run
// anew (see prewarmMenuAssets).
//
function forgetPrewarm(k, promise) {
  menuPrewarming.get(k)?.promise === promise && menuPrewarming.delete(k)
}
//
// The menu's bakes for one size (see prewarmMenuAssets). A fullscreen
// resize can replace the canvas at any yield. Drop the remaining uploads
// to the old engine as soon as it has been detached.
//
async function bakeMenuAssets(k, size) {
  await Promise.all([loadMenuArt(k), BakeCache.open(MENU_BAKE_SCOPE), BakeCache.open(CaveLayout.BAKE_SCOPE)])
  if (!k.canvas.isConnected) return
  await BootLoader.yieldForGpu(MENU_PREWARM_YIELD_FRAMES)
  if (!k.canvas.isConnected) return
  loadMenuForestLayerSprites(k)
  MenuFrame.loadHalo(k, computeMenuLayout(k).frameH, MENU_BAKE_SCOPE)
  await BootLoader.yieldForGpu(MENU_PREWARM_YIELD_FRAMES)
  if (!k.canvas.isConnected) return
  const cave = isCaveShown(getProgress())
  cave && await CaveMenuBg.prewarm(k, k.width(), k.height(), MENU_BAKE_SCOPE)
  settleMenuBakes(cave)
  await BootLoader.yieldForGpu(MENU_PREWARM_YIELD_FRAMES)
  if (!k.canvas.isConnected) return
  await settledWithin(document.fonts?.load?.(`${MENU_HINT_SIZE}px ${MENU_TEXT_FONT}`), FONT_WAIT_MS)
  if (!k.canvas.isConnected) return
  loadMenuAssets(k)
  menuPrewarmedSize.set(k, size)
}
