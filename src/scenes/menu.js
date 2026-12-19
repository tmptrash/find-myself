import * as Sound from "../utils/sound.js"
import { CFG } from "../cfg.js"
import { getRGB, bindBackToMenuKeys, bindStartGameKeys } from "../utils/helper.js"
import * as Hero from "../components/hero.js"
import { showTransitionToLevel } from "../utils/transition.js"
import { goAfterPreparingAssets } from "../utils/lesson-assets.js"
import { getProgress, get, set, normalizeSceneName } from "../utils/progress.js"
import * as BootLoader from "../utils/boot-loader.js"
import * as BakeCache from "../utils/bake-cache.js"
import * as CanvasBackdrop from "../utils/canvas-backdrop.js"
import { bindPointerActivate } from '../utils/pointer-activate.js'
import * as NoMouse from '../utils/no-mouse.js'
import { unloadSprite } from '../utils/sprite-unload.js'
import { registerEngineTeardown, unregisterEngineTeardown } from '../utils/engine-teardown.js'
import { generateMenuBackgroundCanvas, recomputeMenuBgLayout, loadMenuBackgroundArt } from '../utils/menu-bg-generator.js'
import { generateForestMenuBackdrop, forestMenuLayout, loadForestMenuBackdropArt } from '../sections/forest/utils/forest-menu-bg.js'
import * as Clouds from '../sections/forest/utils/forest-clouds.js'
import * as ChainBuoy from '../sections/forest/utils/forest-chain-buoy.js'
import { forestEyeBerryColors } from '../sections/forest/utils/forest-eye-berry.js'
import { FOREST_PAL, getForestLightRgb } from '../sections/forest/utils/forest-palette.js'
import * as Lake from '../components/lake.js'
import * as BombTree from '../sections/forest/utils/forest-bomb-tree.js'
import * as Predator from '../sections/forest/components/predator.js'
import * as SpikyTomato from '../sections/forest/components/spiky-tomato.js'
import * as TrampMushroom from '../sections/forest/utils/forest-tramp-mushroom.js'
import * as AppleBug from '../sections/forest/components/apple-bug.js'
import * as WaterFlower from '../sections/forest/components/water-flower.js'
import * as PropellerBud from '../sections/forest/components/propeller-bud.js'
import * as TreeFruit from '../sections/forest/utils/forest-tree-fruit.js'
import { bakeLeftTreeApple, leftTreeApplePicture, leftTreeApples } from '../sections/forest/utils/forest-left-tree.js'
import { createForestMidges, updateForestMidges } from '../sections/forest/utils/forest-level-atmosphere.js'
import * as CaveAtlas from '../sections/cave/utils/cave-atlas.js'
import * as CaveMenuBg from '../sections/cave/utils/cave-menu-bg.js'
import * as CaveLayout from '../sections/cave/utils/cave-layout.js'
import * as CaveBakes from '../sections/cave/utils/cave-bakes.js'
import * as CaveScene from '../sections/cave/utils/cave-scene.js'
import * as CaveSound from '../sections/cave/utils/cave-sound.js'
import { paintPlate, FACE_DROP as PLATE_FACE_DROP } from '../sections/cave/utils/cave-plate.js'
import * as CaveDialogRoot from '../sections/cave/utils/cave-dialog-root.js'
import * as ConfirmDialog from '../components/confirm-dialog.js'
import * as MenuFrame from '../components/menu-frame.js'
import * as SoftLayer from '../utils/soft-layer.js'
import * as QuestionDrift from '../components/question-drift.js'
import { addForestFilmGrainOverlayLayer, applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { isTouchDevice } from '../utils/touch-input.js'
import { hudRightWorldX } from '../utils/fullscreen.js'
import { settledWithin, FONT_WAIT_MS } from '../utils/settled-within.js'
//
// Level list: the menu's frame (menu-frame.js) at the left — four rings
// one over another, a level's cell in each —, the hero standing in the
// chosen one as the cursor. A level the player can enter shows the
// backdrop through its cell; one hidden until reached, and one not made
// yet, a "?" in it (it cannot be entered). Each level owns a backdrop — a
// level hidden until reached a black one of drifting "?" glyphs, one not
// made yet the darkened night forest —: on a switch the old one fades
// out, then the selected one fades in.
//
const BACKDROP_FOREST = 'forest'
const BACKDROP_CAVE = 'cave'
const BACKDROP_NIGHT = 'night'
const BACKDROP_MYSTERY = 'mystery'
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
  { section: null, backdrop: BACKDROP_NIGHT },
  { section: null, backdrop: BACKDROP_NIGHT }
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
// screen's height: MENU_FRAME_HEIGHT of it tall — less where that would
// take it past MENU_FRAME_WIDTH_MOST of the width (a phone held upright);
// one that reaches across the key hint (centred, MENU_HINT_HALF_W design
// px either way) stands in the middle of what is left over the hint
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
const MENU_HINT_HALF_W = 280
const MENU_HINT_CLEAR = 22
//
// The hero in a cell: his feet MENU_HERO_SINK px of the frame's picture
// under the ring's lower rim (behind it: the frame is drawn over him), in
// the middle of the opening — in a cell with a "?", MENU_HERO_ASIDE of
// its width left of the middle, the "?" as far right of it, its middle
// MENU_MARK_UP of the cell's height over its floor, its glyph
// MENU_MARK_SIZE of that height. He is drawn at his own size while the
// lowest opening is MENU_HERO_ROOM times his height tall at the least,
// else as much smaller. His eyes wander as they do in a level.
//
const MENU_HERO_SINK = 6
const MENU_HERO_ASIDE = 0.13
const MENU_HERO_ROOM = 1.35
const MENU_HERO_HEIGHT = Hero.HERO_FEET_OFFSET_Y * 2
const MENU_MARK_UP = 0.47
const MENU_MARK_SIZE = 0.55
//
// The chosen cell's backdrop goes out of focus behind the hero, as a
// level's does under the loader: blurred MENU_CELL_BLUR view px and dimmed
// to MENU_CELL_SHADE of its light, eased in and out at MENU_CELL_FADE_RATE
// per second (soft-layer.js: the blur and the shade grow, no cross-fade).
//
const MENU_CELL_BLUR = 2.4
const MENU_CELL_SHADE = 0.68
const MENU_CELL_FADE_RATE = 6
//
// A selected "?" (a level not reached or locked) rocks side to side round
// its centre (degrees, radians per second); in a cell not chosen it settles
// upright.
//
const MENU_QUESTION_ROCK_AMP = 12
const MENU_QUESTION_ROCK_SPEED = 3.2
const MENU_QUESTION_ROCK_EASE = 8
//
// Backdrop switch: the old level's picture fades out first (seconds), and
// only once it is gone the new one fades in. Texts fade (per second,
// eased).
//
const BG_FADE_OUT_TIME = 0.35
const BG_FADE_IN_TIME = 0.5
const MENU_FADE_EPS = 0.01
//
// Night backdrop for the levels without their own picture: the darkened
// menu-bg forest blended over the scene base colour, baked once per k.
//
const MENU_NIGHT_SPRITE = 'menu-night-bg'
//
// The menu's screen-sized bakes are kept between visits (MENU_BAKE_SCOPE,
// bake-cache.js), named by the screen's size: the night picture, the
// forest's layers (with their places), the cave's tiles and roots
// (cave-menu-bg.js). Its cave is the cave level's world: what of that is
// kept with the level (Layout.BAKE_SCOPE: the back wall's picture, the
// soil's mask, the plants…) it takes from there, and keeps there what it
// bakes of it first.
//
const MENU_BAKE_SCOPE = 'menu'
const NIGHT_BAKE = 'night'
const FOREST_BAKE = 'forest'
const MENU_NIGHT_ALPHA = 0.35
//
// Full-screen sprites live in a texture atlas: linear sampling at the very
// edge rows pulls in neighbour texels. Drawing overscanned by one pixel
// pushes those rows off-screen.
//
const MENU_BG_EDGE_OVERSCAN = 1
const MENU_FOREST_LAYER_SPRITE = 'menu-forest-layer'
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
// The apple tree lives as in the level: apples hang in its crown
// (MENU_TREE_APPLES at first). The water flower at the trunk
// (MENU_WATER_FLOWER_SHIFT design px right of it) grows its drop from the
// start (MENU_FLOWER_START_DELAY); once it is full it falls on its own
// after MENU_FLOWER_WAIT_MIN..+RANGE s, waters the tree, a new apple grows
// and MENU_APPLE_FALL_AFTER s later an apple falls (again MENU_APPLE_RETRY
// s later while one still lies on the ground); then the next drop. The
// apple bug lives in its burrow by the tree (its cave under it) and midges
// hang over the lake for the bug's tongue. All of it draws over the baked
// forest, under the frame.
//
const MENU_TREE_APPLES = 3
const MENU_FLOWER_START_DELAY = 1
const MENU_FLOWER_WAIT_MIN = 1
const MENU_FLOWER_WAIT_RANGE = 2
const MENU_APPLE_FALL_AFTER = 7
const MENU_APPLE_RETRY = 2
const MENU_WATER_FLOWER_SHIFT = 15
const MENU_BUG_TUNNEL_Z = 1
const MENU_WATER_FLOWER_Z = 2.5
const MENU_FRUIT_Z = 3
const MENU_BUG_Z = 3.5
const MENU_MIDGE_Z = 4
const MENU_MIDGE_LIGHT = 'bright'
//
// Valera the propeller bud flies to and fro between the two big trees'
// branches, resting MENU_BUD_REST seconds on each: on the left one
// MENU_BUD_LEFT_SHARE of the way in from its leafy tip, on the right one
// MENU_BUD_RIGHT_SHARE of the way out from the trunk (as in the level).
// It is drawn at the backdrop's scale, in front of the trees.
//
const MENU_BUD_REST = { min: 3, max: 10 }
const MENU_BUD_LEFT_SHARE = 0.3
const MENU_BUD_RIGHT_SHARE = 0.4
const MENU_BUD_Z = 3.6
const MENU_BUD_ROOTS_Z = MENU_BUG_TUNNEL_Z
//
// Valera's propeller whirr in the backdrop: no hero walks near it there, so
// it whirrs as if the hero stood this near (loudness goes with its square:
// about half of its full whirr) whenever it flies.
//
const MENU_BUD_HUM_LEVEL = 0.7
//
// Draw layers.
//
const MENU_BG_Z = 0
//
// A backdrop comes in and goes out whole — its picture and everything
// living in it at once — under a veil of the screen's base colour, drawn
// over all of it (the crawler included, MENU_VEIL_Z) and under the frame:
// the chosen cell's backdrop out of focus (MENU_CELL_Z), the "?" marks,
// the hero (the hero's own layer), then the frame over them.
//
const MENU_VEIL_Z = 9.5
const MENU_CELL_Z = 9.7
const OPAQUE = 1
const MENU_MARK_Z = 9.9
const MENU_FRAME_Z = CFG.visual.zIndex.player + 1
const MENU_TEXT_Z = 20
const MENU_FILM_GRAIN_Z = CFG.visual.zIndex.ui + 20
const MENU_LEAVE_COVER_Z = CFG.visual.zIndex.ui + 1000
//
// "?" glyph: baked into a canvas sized to its ink box, so its centre is
// the glyph's (MENU_QUESTION_MARK_SIZE design px: the drifting ones of the
// mystery backdrop; a cell's own is sized by the cell).
//
const MENU_QUESTION_MARK_TEXT = '?'
const MENU_QUESTION_MARK_SIZE = 72
const MENU_QUESTION_MARK_HEX = FOREST_PAL.lightGray
const MENU_QUESTION_MARK_SPRITE = 'menu-question-mark'
const MENU_QUESTION_MARK_SHADOW_OFFSET = 3
const MENU_QUESTION_MARK_PAD = 4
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
// a restart is asked about when a level with saved progress is entered).
//
const MENU_HINT_SIZE = 16
const MENU_HINT_OPACITY = 0.8
const MENU_HINT_ITEMS = [
  { key: '↑ ↓', label: 'choose' },
  { key: 'space', label: 'play' },
  { key: 'enter', label: 'restart' },
  { key: 'esc', label: 'back' }
]
const MENU_TOUCH_HINT_ITEMS = [
  { key: 'tap a ring', label: 'choose' },
  { key: 'tap inside it', label: 'play' }
]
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
// (MENU_RESTART_NOTE: its own level named); the cave's hangs on two of the
// cave's roots gone through it (cave-dialog-root.js).
//
const MENU_RESTART_QUESTION = 'Restart current level?'
const MENU_RESTART_NOTE = {
  [ConfirmDialog.LOOKS.FOREST]: "You'll return to the beginning of the forest.",
  [ConfirmDialog.LOOKS.CAVE]: "You'll return to the beginning of the cave."
}
const MENU_RESTART_YES = 'Restart'
const MENU_RESTART_NO = 'Cancel'
const MENU_DIALOG_Z = CFG.visual.zIndex.ui + 10
const MENU_KEY_RESTART = 'enter'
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
// drips and the draught) fades in the same way on the cave's cell, its drips
// heard as from MENU_CAVE_EAR of the level (the upper hall, over the lake).
//
const MENU_BIRDS_VOLUME = CFG.audio.backgroundMusic.birds
const MENU_BIRDS_FADE_SEC = 1.5
const MENU_CAVE_FADE_SEC = 1.5
const MENU_CAVE_EAR = { x: 1400, y: 700 }
//
// Section-complete markers saved as lastLesson point at the next section's
// first lesson.
//
const MENU_COMPLETE_NEXT_LESSON = {
  'forest-complete': CAVE_FIRST_LESSON
}
const MENU_SCENE_GUARD_DELAY = 0.2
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
    recomputeMenuBgLayout(k.width(), k.height())
    endHeardMenu()
    if (k.transitionCleanup) {
      try { k.transitionCleanup() } catch (_) { /* stale cleanup */ }
      k.transitionCleanup = null
    }
    k.volume(1)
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
    const selected = Math.max(0, levels.findIndex(level => level.section && lastLevel?.startsWith(level.lessonPrefix)))
    const heroInst = Hero.create({
      k,
      x: levels[selected].heroX,
      y: levels[selected].heroY,
      type: Hero.HEROES.HERO,
      controllable: false,
      isStatic: true,
      idleVocalization: null,
      sfx: sound,
      drawScale: layout.heroScale
    })
    Hero.setAwakeOverride(heroInst, true)
    const forestLayout = forestMenuLayout(k.width(), k.height())
    const forestPieces = loadMenuForestLayerSprites(k)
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
      lastLevel,
      heroInst,
      lastMouse: { x: k.mousePos().x, y: k.mousePos().y },
      cell: { i: 0, focus: 0, rect: { x: 0, y: 0, w: 0, h: 0 }, mark: { sprite: questionMarkSpriteName(layout.markS), pos: k.vec2(0, 0), anchor: 'center', angle: 0 } },
      cellDraws: null,
      lastKey: null,
      lastKeyAt: 0,
      continueOnNo: false,
      isLeavingScene: false,
      snap: null,
      keeper: null,
      teardown: null,
      entered: false,
      sceneReady: false,
      bgOpacity: { [BACKDROP_FOREST]: 0, [BACKDROP_CAVE]: 0, [BACKDROP_NIGHT]: 0, [BACKDROP_MYSTERY]: 0 },
      caveBg: CaveMenuBg.create({ k, width: k.width(), height: k.height(), bakeScope: MENU_BAKE_SCOPE, onSplash: (strength, near) => CaveSound.playFishSplash(caveSound, strength, near), onSnap: near => CaveSound.playSnap(caveSound, near), onSnapUnder: near => CaveSound.playSnapUnder(caveSound, near), onBubble: (r, near) => CaveSound.playBubble(caveSound, r, near), onCrunch: (near, strength, time) => CaveSound.playCrunch(caveSound, near, strength, time), onGrip: near => CaveSound.playGrip(caveSound, near) }),
      mysteryBg: QuestionDrift.create({
        k,
        width: k.width(),
        height: k.height(),
        s: layout.s,
        sprite: questionMarkSpriteName(layout.s),
        color: CFG.visual.colors.menu.mysteryBg,
        shadowColor: CFG.visual.colors.menu.mysteryShadow
      }),
      forestLayout,
      forestPieces,
      forestEyes: ChainBuoy.create({ k, spots: forestLayout.eyeSpots, earthBottomY: k.height() }),
      lake: createMenuLake(k, forestLayout),
      earTrees: BombTree.create({
        k,
        spots: forestLayout.earTreeSpots.map(spot => ({ x: spot.x, groundY: forestLayout.groundY }))
      }),
      clouds: Clouds.create({ k, x1: 0, x2: k.width(), topY: MENU_CLOUD_TOP }),
      crawlerT: 0,
      forestLife: null,
      closed: false,
      lifeReady: false,
      revealIn: MENU_REVEAL_FRAMES,
      revealWait: 0,
      cover: 1
    }
    inst.tomatoes = SpikyTomato.create({
      k,
      earTrees: inst.earTrees,
      particles: null,
      sfx: sound,
      groundY: forestLayout.groundY
    })
    inst.crawler = createMenuCrawler(inst)
    inst.menuTramps = createMenuTramps(k, forestLayout)
    startMenuForestLife(inst)
    inst.bgOpacity[levels[selected].backdrop] = 1
    levels[selected].focus = 1
    inst.cellDraws = createCellDraws(inst)
    k.add([k.z(MENU_BG_Z), { draw: () => drawBackdrops(inst) }])
    k.add([k.z(MENU_VEIL_Z), { draw: () => drawBackdropVeil(inst) }])
    k.add([k.z(MENU_CELL_Z), { draw: () => drawCells(inst) }])
    k.add([k.z(MENU_MARK_Z), { draw: () => drawLevelMarks(inst) }])
    k.add([k.z(MENU_FRAME_Z), { draw: () => drawFrame(inst) }])
    k.add([k.z(MENU_TEXT_Z), { draw: () => drawLevelTexts(inst) }])
    inst.dialogs = Object.fromEntries(Object.values(ConfirmDialog.LOOKS).map(look => [look, createRestartDialog(inst, look)]))
    inst.dialog = inst.dialogs[ConfirmDialog.LOOKS.FOREST]
    k.add([k.z(MENU_LEAVE_COVER_Z), { draw: () => drawLeaveCover(inst) }])
    k.add([k.z(MENU_LEAVE_COVER_Z), { draw: () => drawRevealCover(inst) }])
    addForestFilmGrainOverlayLayer(k, MENU_FILM_GRAIN_Z)
    k.onUpdate(() => onUpdate(inst))
    bindMenuInput(inst)
    k.wait(MENU_SCENE_GUARD_DELAY, () => { inst.sceneReady = true })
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
 * Kaplay instance — the backdrops (night, forest, cave) for the current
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
  const loads = menuArtLoads.get(k) ?? Promise.all([loadForestMenuBackdropArt(), loadMenuBackgroundArt(), Clouds.loadForestClouds(), ConfirmDialog.loadConfirmDialogArt(), loadMenuForestLife(k), CaveAtlas.load(), MenuFrame.load(k)])
  menuArtLoads.set(k, loads)
  return loads
}

/**
 * Frees the menu's screen-sized backdrops once a level is running (the
 * night picture, the forest layers, the cave picture: the level never
 * draws them, yet their textures stayed on the GPU and their canvases in
 * memory all through it). The menu is no longer prewarmed after this:
 * going back to it paints and loads them again under the loader
 * (goToMenuAfterAssets).
 * @param {Object} k - Kaplay inst
 */
export function releaseMenuAssets(k) {
  unloadSprite(k, MENU_NIGHT_SPRITE)
  menuNightBakedFor.delete(k)
  menuNightCanvasCache.forEach(freeCanvas)
  menuNightCanvasCache.clear()
  menuForestPiecesByK.get(k)?.forEach(piece => unloadSprite(k, piece.sprite))
  menuForestPiecesByK.delete(k)
  menuForestBackdropCache.forEach(layers => layers.forEach(layer => freeCanvas(layer.canvas)))
  menuForestBackdropCache.clear()
  CaveMenuBg.release(k)
  menuPrewarmedSize.delete(k)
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
//
// Gives a canvas's pixels back at once (not when it is collected: a left
// menu scene may still hold the layer it was painted for).
//
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
function menuBakeSize(k) {
  return `${Math.round(k.width())}x${Math.round(k.height())}`
}

//
// Per-level state: its cell of the frame, what it shows and whether it can
// be entered; where the hero stands in it and where its "?" hangs.
//
function buildMenuLevel(level, index, frame, layout, progress) {
  const cell = frame.cells[index]
  const section = level.section ? progress[level.section] : null
  const completed = Boolean(section?.completed)
  const reached = completed || Boolean(section?.reached) || Boolean(level.section && progress.lastLesson?.startsWith(level.lessonPrefix))
  const mystery = Boolean(level.hiddenUntilReached) && !reached
  const playable = Boolean(level.section) && !mystery
  const aside = playable ? 0 : cell.w * MENU_HERO_ASIDE
  return {
    ...level,
    index,
    completed,
    reached,
    mystery,
    backdrop: mystery ? BACKDROP_MYSTERY : level.backdrop,
    playable,
    heroX: Math.round(cell.cx - aside),
    heroY: Math.round(cell.floor + MENU_HERO_SINK * frame.scale - Hero.HERO_FEET_OFFSET_Y * layout.heroScale),
    markX: cell.cx + aside,
    markY: cell.floor - cell.h * MENU_MARK_UP,
    focus: 0,
    questionAngle: 0
  }
}
//
// Window-derived layout: the texts' scale and the hint's line, the
// frame's place and height (see MENU_FRAME_HEIGHT), the hero's size in its
// cells and the scale of a cell's "?".
//
function computeMenuLayout(k) {
  const touch = isTouchDevice()
  const small = touch || Math.min(window.innerWidth, window.innerHeight) < MENU_SMALL_SIDE
  const long = small ? Math.max(k.width(), k.height()) : k.height()
  const across = small ? Math.min(k.width(), k.height()) : k.width()
  const s = Math.min(long / MENU_REF_HEIGHT, across / MENU_REF_WIDTH)
  const hintY = k.height() - MENU_HINT_BOTTOM * s
  const left = Math.max(MENU_FRAME_MARGIN, k.width() * MENU_FRAME_LEFT) + (touch ? hudRightWorldX(k) : 0)
  const tall = Math.min(k.height() * MENU_FRAME_HEIGHT, (k.width() * MENU_FRAME_WIDTH_MOST - left) / MenuFrame.ASPECT)
  const room = left + tall * MenuFrame.ASPECT > k.width() / 2 - MENU_HINT_HALF_W * s ? hintY - MENU_HINT_CLEAR * s : k.height()
  const frameH = Math.min(tall, room * MENU_FRAME_HEIGHT)
  const opening = MenuFrame.leastOpening(frameH)
  return {
    s,
    hintY,
    frameX: Math.round(left),
    frameY: Math.round((room - frameH) / 2),
    frameH,
    heroScale: Math.min(1, opening / (MENU_HERO_HEIGHT * MENU_HERO_ROOM)),
    markS: opening * MENU_MARK_SIZE / MENU_QUESTION_MARK_SIZE
  }
}
//
// Keyboard and mouse bindings. Menu: up/down (w/s) choose, Space enters the
// selected level, Enter asks to restart it, Esc goes back; a touch on a
// cell selects it, on its opening enters it; a click or tap off the frame
// enters the selected level. While the dialog is open every key and
// click goes to it instead.
//
function bindMenuInput(inst) {
  const { k } = inst
  inst.keyCancels = [
    k.onKeyPress('up', () => moveSelection(inst, -1)),
    k.onKeyPress('w', () => moveSelection(inst, -1)),
    k.onKeyPress('down', () => moveSelection(inst, 1)),
    k.onKeyPress('s', () => moveSelection(inst, 1)),
    k.onKeyPress('left', () => ConfirmDialog.moveSelection(inst.dialog, -1)),
    k.onKeyPress('a', () => ConfirmDialog.moveSelection(inst.dialog, -1)),
    k.onKeyPress('right', () => ConfirmDialog.moveSelection(inst.dialog, 1)),
    k.onKeyPress('d', () => ConfirmDialog.moveSelection(inst.dialog, 1))
  ]
  inst.startCancel = bindStartGameKeys(k, key => onStartKey(inst, key))
  inst.pointerCancel = bindPointerActivate(k, () => onPointerActivate(inst))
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
// Drops the level's restart board ("Restart" highlighted), its vines
// creaking as they stretch. A board raised by a click (continueOnNo) also
// answers "Cancel" by continuing the level, because the click meant "play".
//
function openRestartDialog(inst, level, continueOnNo) {
  inst.continueOnNo = continueOnNo
  inst.dialog = inst.dialogs[level.dialog ?? ConfirmDialog.LOOKS.FOREST]
  const shown = ConfirmDialog.isOpen(inst.dialog)
  ConfirmDialog.open(inst.dialog)
  shown || Sound.playVineStretch(inst.sound)
}
//
// The restart question in one look (each level asks in its own: the forest
// signboard, the cave's soil plate).
//
function createRestartDialog(inst, look) {
  const cave = look === ConfirmDialog.LOOKS.CAVE && CaveAtlas.isLoaded()
  return ConfirmDialog.create({
    k: inst.k,
    question: MENU_RESTART_QUESTION,
    note: MENU_RESTART_NOTE[look],
    yesLabel: MENU_RESTART_YES,
    noLabel: MENU_RESTART_NO,
    onYes: () => restartLevel(inst),
    onNo: () => inst.continueOnNo && enterLevel(inst, inst.levels[inst.selected]),
    defaultYes: true,
    onSelect: () => Sound.playMenuClickSound(inst.sound),
    z: MENU_DIALOG_Z,
    look,
    paintPlate: cave ? paintPlate : null,
    plateFaceDrop: PLATE_FACE_DROP,
    rootArt: cave ? CaveDialogRoot : null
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
  Sound.playMenuClickSound(inst.sound)
}
//
// A tap on a cell selects that level (the hero comes up in it) and — in
// its opening, not on the ring round it: there the cell is only chosen —
// enters it, asking whether to start it over (Restart) or continue it
// (Cancel) when it has saved progress — that level, whichever was played
// last. A tap off the frame enters the selected level (the one last
// played, till another is picked).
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
  const pointer = inst.k.mousePos()
  selectLevel(inst, level.index)
  MenuFrame.isInOpening(inst.frame, level.index, pointer.x, pointer.y) && askRestartOrEnter(inst, level)
  return true
}
//
// A level with saved progress asks first; a fresh one just starts.
//
function askRestartOrEnter(inst, level) {
  if (!level.playable || inst.isLeavingScene || isMenuTransitionBlocking(inst.k)) return
  const saved = get('lastLesson', null)
  if (!saved?.startsWith(level.lessonPrefix)) {
    enterLevel(inst, level)
    return
  }
  openRestartDialog(inst, level, true)
}
//
// The mouse never reaches Kaplay (see no-mouse.js), so its click comes with
// the page point: off the frame it does what Space does.
//
function onMousePress(inst, point) {
  const rect = inst.k.canvas.getBoundingClientRect()
  const x = (point.x - rect.left) * inst.k.width() / rect.width
  const y = (point.y - rect.top) * inst.k.height() / rect.height
  MenuFrame.cellAt(inst.frame, x, y) < 0 && onStartKey(inst, MENU_KEY_START)
}
function onBackKey(inst) {
  if (!inst.sceneReady || inst.isLeavingScene || isMenuTransitionBlocking(inst.k)) return
  if (isRepeatedKeyPress(inst, MENU_KEY_BACK)) return
  if (ConfirmDialog.isOpen(inst.dialog)) {
    ConfirmDialog.close(inst.dialog)
    return
  }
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
// transition starts.
//
function snapForLevel(inst, section, lesson) {
  beginMenuSceneLeave(inst)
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
  BootLoader.setLevelBackdrop(snap.section, k.canvas)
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
// birds are heard on (the propeller's whirr, the whisper and the cave's
// sounds stop), into the cave all of the cave but its flies' buzz.
//
function quietUnderLoader(inst, section) {
  if (section === CAVE_SECTION) return CaveSound.hushFlies(inst.caveSound)
  Sound.stopPropellerHum(inst.sound)
  Sound.setEarTreeWhisperVolume(0)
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
// threw, and "Restart" ended on the engine's error screen).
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
  inst.levels.slice(level.index + 1).filter(later => later.section).forEach(later => set(later.section, { completed: false }))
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
  const level = inst.levels[inst.selected]
  //
  // The hero stands in the selected level's cell. A fresh vec2, not an
  // in-place edit: Kaplay only refreshes the transform of a fixed object
  // when its pos is assigned.
  //
  const hero = inst.heroInst.character
  hero.pos = k.vec2(level.heroX, level.heroY)
  inst.levels.forEach(row => updateLevelRow(inst, row, dt))
  updateBackdropFade(inst, level.backdrop, dt)
  inst.bgOpacity[BACKDROP_CAVE] > MENU_FADE_EPS && CaveMenuBg.onUpdate(inst.caveBg)
  inst.bgOpacity[BACKDROP_MYSTERY] > MENU_FADE_EPS && QuestionDrift.onUpdate(inst.mysteryBg, dt)
  ChainBuoy.onUpdate(inst.forestEyes, hero.pos.x, hero.pos.y, dt, ChainBuoy.collectSights(inst.forestEyes, inst.crawler, inst.forestLife?.bud), true, inst.crawler)
  BombTree.onUpdate(inst.earTrees, dt)
  SpikyTomato.onUpdate(inst.tomatoes, dt)
  updateMenuCrawler(inst, dt)
  updateMenuForestLife(inst, dt)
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
// The crawler is shown with the forest only; while shown it heads for a new
// random spot of its strip every few seconds.
//
function updateMenuCrawler(inst, dt) {
  const crawler = inst.crawler
  crawler.obj.hidden = inst.bgOpacity[BACKDROP_FOREST] <= MENU_FADE_EPS
  inst.crawlerT -= dt
  if (inst.crawlerT <= 0) {
    inst.crawlerT = MENU_CRAWLER_RETARGET_MIN + Math.random() * MENU_CRAWLER_RETARGET_RANGE
    crawler.homeX = crawler.minX + Math.random() * (crawler.maxX - crawler.minX)
  }
  Predator.update(crawler, dt)
}
//
// The lake's water, the tree's apples, the bug, the flower and the midges
// live all the while; they show with the forest only (the veil fades them
// with it).
//
function updateMenuForestLife(inst, dt) {
  inst.lake && Lake.onUpdate(inst.lake)
  const life = inst.forestLife
  if (!life) return
  const forest = inst.bgOpacity[BACKDROP_FOREST]
  const hidden = forest <= MENU_FADE_EPS
  inst.menuTramps.forEach(t => updateMenuTramp(inst, t, dt, hidden))
  AppleBug.setHidden(life.bug, hidden)
  WaterFlower.setHidden(life.flower, hidden)
  life.fruitLayer.hidden = hidden
  updateForestMidges(life.midges, dt, hidden ? 0 : OPAQUE)
  //
  // An apple falls with the level's soft thud, heard with the forest only.
  //
  life.orchard.sound = hidden ? null : inst.sound
  TreeFruit.tickForestTreeFruits(life.orchard, dt, inst.forestLayout.groundY)
  updateMenuWaterCycle(life, dt)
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
  TreeFruit.releaseForestAnchorFruit(life.orchard) || (life.appleLeft = MENU_APPLE_RETRY)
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
// A level's cell: the selected one's backdrop goes out of focus, the
// others' come back (see MENU_CELL_BLUR); a selected "?" rocks, the rest
// settle upright.
//
function updateLevelRow(inst, row, dt) {
  const chosen = row.index === inst.selected
  row.focus += ((chosen ? 1 : 0) - row.focus) * Math.min(1, dt * MENU_CELL_FADE_RATE)
  const angleTarget = chosen && !row.playable ? MENU_QUESTION_ROCK_AMP * Math.sin(inst.k.time() * MENU_QUESTION_ROCK_SPEED) : 0
  row.questionAngle += (angleTarget - row.questionAngle) * Math.min(1, dt * MENU_QUESTION_ROCK_EASE)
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
  inst.caveVolume > 0 && CaveSound.onUpdate(inst.caveSound, dt, MENU_CAVE_EAR)
}
//
// Night picture under the forest, cave and "?" ones (a switch fades the old
// one out, then the new one in): the night and "?" ones with their own
// opacity, the forest and the cave whole — every part at once — under the
// veil (drawBackdropVeil).
//
function drawBackdrops(inst) {
  if (!backdropShown(inst)) return
  const { k } = inst
  const night = inst.bgOpacity[BACKDROP_NIGHT]
  night > MENU_FADE_EPS && k.drawSprite({
    sprite: MENU_NIGHT_SPRITE,
    pos: k.vec2(-MENU_BG_EDGE_OVERSCAN, -MENU_BG_EDGE_OVERSCAN),
    width: k.width() + MENU_BG_EDGE_OVERSCAN * 2,
    height: k.height() + MENU_BG_EDGE_OVERSCAN * 2,
    opacity: night
  })
  const forest = inst.bgOpacity[BACKDROP_FOREST]
  forest > MENU_FADE_EPS && drawForestBackdrop(inst)
  inst.bgOpacity[BACKDROP_CAVE] > MENU_FADE_EPS && CaveMenuBg.onDraw(inst.caveBg)
  const mystery = inst.bgOpacity[BACKDROP_MYSTERY]
  mystery > MENU_FADE_EPS && QuestionDrift.onDraw(inst.mysteryBg, mystery)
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
// The forest goes back to front like the level: baked sky and parallax
// rows, the drifting clouds, the baked front scene, the lake (bed, algae,
// water), the bomb trees' roots and trees with their bombs, then the stalk
// eyes — all of it opaque (the veil fades it).
//
function drawForestBackdrop(inst) {
  const { k } = inst
  const pieces = inst.forestPieces
  drawForestPieces(k, pieces.slice(0, -1), OPAQUE)
  Clouds.onDraw(inst.clouds, OPAQUE)
  drawForestPieces(k, pieces.slice(-1), OPAQUE)
  inst.menuTramps.forEach(t => drawMenuTramp(k, t, OPAQUE))
  Lake.drawBed(k, inst.lake, OPAQUE)
  Lake.drawAlgae(k, inst.lake, OPAQUE)
  Lake.drawFill(k, inst.lake, OPAQUE)
  BombTree.onDrawRoots(inst.earTrees, OPAQUE)
  BombTree.onDrawTrees(inst.earTrees, OPAQUE)
  SpikyTomato.onDraw(inst.tomatoes, OPAQUE)
  ChainBuoy.onDraw(inst.forestEyes, forestEyeBerryColors(k))
}
function drawForestPieces(k, pieces, opacity) {
  pieces.forEach(piece => k.drawSprite({
    sprite: piece.sprite,
    pos: k.vec2(piece.x, piece.y),
    opacity
  }))
}
//
// The chosen cell's backdrop out of focus (and that of the one just left,
// coming back): what the frame has drawn of it so far within the cell's
// box — its pictures, what lives in it, its veil — taken into the soft
// layer, then laid back blurred and dimmed through the cell's mask (the
// frame, drawn over it, hides the rest of the mask). None in the frame
// taken for the loader.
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
// The "?" in the cell of every level that cannot be entered (not reached
// yet, or not made).
//
function drawLevelMarks(inst) {
  if (inst.isLeavingScene) return
  const mark = inst.cell.mark
  for (let i = 0; i < inst.levels.length; i++) {
    const level = inst.levels[i]
    if (level.playable) continue
    mark.pos.x = level.markX
    mark.pos.y = level.markY
    mark.angle = level.questionAngle
    inst.k.drawSprite(mark)
  }
}
//
// The frame, over the cells and the hero.
//
function drawFrame(inst) {
  inst.isLeavingScene || MenuFrame.onDraw(inst.frame)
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
}
//
// Stops the menu's looping sounds: its music, the cave ambience and
// Valera's propeller whirr (the bud's own update, which would fade it out,
// stops with the scene).
//
function stopMenuLoops(music, sound, caveSound) {
  stopMenuMusic(music)
  Sound.stopPropellerHum(sound)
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
// The menu's sound tracks, all silent until their level is selected.
//
function startMenuMusic(k) {
  return {
    birds: k.play("birds", { loop: true, volume: 0 })
  }
}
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
  Object.values(music).forEach(play => {
    if (!play) return
    const hush = () => {
      play.volume = 0
      play.loop = false
      play.paused = true
      play.stop?.()
    }
    hush()
    const timer = setInterval(hush, MENU_HUSH_INTERVAL_MS)
    setTimeout(() => clearInterval(timer), MENU_HUSH_DURATION_MS)
  })
}
//
// Every bake the scene draws: night backdrop, forest layers, hero cursor
// frames and the texts — each a no-op once loaded on this k.
//
function loadMenuAssets(k) {
  buildMenuNightSprite(k)
  loadMenuForestLayerSprites(k)
  Hero.loadHeroSprites(k)
  loadMenuTextSprites(k)
}
//
// Hint / "?" sprites at the window's text scale, and the cells' "?" at
// theirs.
//
function loadMenuTextSprites(k) {
  const layout = computeMenuLayout(k)
  loadQuestionMarkSprite(k, layout.s)
  loadQuestionMarkSprite(k, layout.markS)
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
  const items = touch ? MENU_TOUCH_HINT_ITEMS : MENU_HINT_ITEMS
  const size = Math.round(MENU_HINT_SIZE * s)
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = `${size}px ${MENU_TEXT_FONT}`
  const runs = []
  items.forEach((item, i) => {
    runs.push({ text: item.key, color: FOREST_PAL.menuHintKey })
    runs.push({ text: MENU_HINT_KEY_GAP + item.label, color: MENU_TEXT_HEX })
    i < items.length - 1 && runs.push({ text: MENU_HINT_ITEM_GAP, color: null })
  })
  const width = runs.reduce((sum, run) => sum + probe.measureText(run.text).width, 0)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width + MENU_HINT_PAD * 2)
  canvas.height = Math.ceil(size * 1.3 + MENU_HINT_PAD * 2)
  const ctx = canvas.getContext('2d')
  ctx.font = probe.font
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
function menuHintSpriteName(s, touch) {
  return `${MENU_HINT_SPRITE}-v3-${touch ? MENU_HINT_KIND.TOUCH : MENU_HINT_KIND.KEYS}-${Math.round(MENU_HINT_SIZE * s)}`
}
//
// "?" baked into a canvas sized to the glyph's ink box (measured, not the
// font's line box), with its drop shadow — drawn centred it sits in the
// middle of the prohibition ring.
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
function questionMarkSpriteName(s) {
  return `${MENU_QUESTION_MARK_SPRITE}-v2-${Math.round(MENU_QUESTION_MARK_SIZE * s)}`
}
//
// Forest backdrop layers for the current screen size, painted once and
// cached, so a new engine only re-uploads them.
//
const menuForestBackdropCache = new Map()
function forestMenuBackdrop(width, height) {
  const cacheKey = `${width}x${height}`
  const cached = menuForestBackdropCache.get(cacheKey)
  if (cached) return cached
  const layers = keptForestLayers(cacheKey) ?? keepForestLayers(generateForestMenuBackdrop({ width, height }), cacheKey)
  menuForestBackdropCache.set(cacheKey, layers)
  return layers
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
// Uploads the forest layers once per live k (keyed by k, so a fresh engine
// after a resolution swap re-uploads instead of finding an empty registry).
// Returns the draw list (under the lake).
//
const menuForestPiecesByK = new WeakMap()
function loadMenuForestLayerSprites(k) {
  const loaded = menuForestPiecesByK.get(k)
  if (loaded) return loaded
  const pieces = forestMenuBackdrop(k.width(), k.height()).map((piece, i) => {
    const sprite = `${MENU_FOREST_LAYER_SPRITE}-v2-${i}`
    k.loadSprite(sprite, piece.canvas)
    return { ...piece, sprite }
  })
  menuForestPiecesByK.set(k, pieces)
  return pieces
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
// The level's crawler on the ground east of the lake; it never hunts.
//
function createMenuCrawler(inst) {
  const { k, forestLayout } = inst
  const { minX, maxX } = forestLayout.crawler
  return Predator.create({
    k,
    x: minX + Math.random() * (maxX - minX),
    minX,
    maxX,
    groundAt: () => forestLayout.groundY,
    hero: inst.heroInst,
    canHuntHero: () => false,
    sfx: inst.sound
  })
}
//
// The two ground trampolines, live like the level's: swaying now and
// then on their own (their contact shadows are baked into the backdrop).
//
function createMenuTramps(k, forestLayout) {
  return forestLayout.tramps.map(t => {
    const sprite = TrampMushroom.bake(k, t.kind, t.width)
    return { ...t, sprite, squash: 0, pos: k.vec2(t.x, t.footY), scale: k.vec2(1, 1), look: { sprite, frame: 0 } }
  })
}
function updateMenuTramp(inst, tramp, dt, hidden) {
  tramp.squash > 0 && (tramp.squash = Math.max(0, tramp.squash - dt * TrampMushroom.SQUASH_RELAX))
  TrampMushroom.tickIdleSqueeze(tramp, dt) && !hidden && Sound.playTrampMushroomSnap(inst.sound)
}
function drawMenuTramp(k, tramp, opacity) {
  if (!tramp.sprite) return
  const look = TrampMushroom.squeezeLook(tramp.sprite, tramp, tramp.look)
  tramp.scale.y = 1 - tramp.squash * TrampMushroom.SQUASH_DRAW
  k.drawSprite({ sprite: look.sprite, frame: look.frame, pos: tramp.pos, anchor: 'bot', scale: tramp.scale, opacity })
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
// the menu may show.
//
function onMenuForestLifeLoaded(inst, ready) {
  ready && !inst.closed && createMenuForestLife(inst)
  inst.lifeReady = true
}
function loadMenuForestLife(k) {
  return Promise.all([AppleBug.load(k), WaterFlower.load(k), bakeLeftTreeApple(k), PropellerBud.load(k)]).then(baked => baked.every(Boolean))
}
//
// The level's apple tree crop on the menu's tree (its "level" for the
// bug), the midges over the lake, the water flower at the trunk, the
// apple bug in its burrow and Valera on the big trees' branches.
//
function createMenuForestLife(inst) {
  const { k, forestLayout } = inst
  const { groundY, lake, appleTreeX, bugHoleX, branchTrampX, scale } = forestLayout
  const hangs = leftTreeApples({ x: appleTreeX, y: groundY }, scale)
  const orchard = { k, treeFruitSpots: [], treeApples: TreeFruit.createForestTreeApples(hangs, leftTreeApplePicture(k)) }
  TreeFruit.restoreForestTreeApples(orchard, MENU_TREE_APPLES)
  const midges = createForestMidges(k, groundY, k.width(), { treeX: appleTreeX, lakeX2: lake.x2, trampX: branchTrampX, lakeOnly: true, z: MENU_MIDGE_Z })
  //
  // The level's warm gold (left unset, midges fall back to the void green).
  //
  midges.midgeRgb = getForestLightRgb(MENU_MIDGE_LIGHT)
  const flower = WaterFlower.create({
    k,
    x: WaterFlower.footXUnderHeart(appleTreeX) + Math.round(MENU_WATER_FLOWER_SHIFT * scale),
    y: groundY,
    z: MENU_WATER_FLOWER_Z,
    startDelay: MENU_FLOWER_START_DELAY,
    rootArea: { x1: 0, x2: k.width() },
    sfx: inst.sound,
    onSoilWatered: () => onMenuDropLanded(inst)
  })
  inst.forestLife = {
    orchard,
    midges,
    flower,
    fruitLayer: TreeFruit.mountForestTreeFruitLayer(k, orchard, MENU_FRUIT_Z),
    bug: AppleBug.create({
      k,
      holeX: bugHoleX,
      groundY,
      lakeX2: lake.x2,
      treeX: appleTreeX,
      levelInst: orchard,
      midges,
      flower,
      predator: inst.crawler,
      fieldTrampX: branchTrampX,
      tunnelZ: MENU_BUG_TUNNEL_Z,
      z: MENU_BUG_Z
    }),
    bud: createMenuPropellerBud(inst),
    flowerWait: nextMenuFlowerWait(),
    appleLeft: 0
  }
}
//
// Valera between the two branches (see MENU_BUD_REST), in its own space:
// the backdrop's screen px over its scale. It wakes for a menu hero near
// and shows with the forest only.
//
function createMenuPropellerBud(inst) {
  const { k, forestLayout } = inst
  const { leftBranch, rightBranch, scale } = forestLayout
  const toBud = v => v / scale
  return PropellerBud.create({
    k,
    stops: [
      {
        x: toBud(leftBranch.x1 + (leftBranch.x2 - leftBranch.x1) * MENU_BUD_LEFT_SHARE),
        y: toBud(leftBranch.y),
        perch: PropellerBud.PERCH.BRANCH
      },
      {
        x: toBud(rightBranch.x1 + (rightBranch.x2 - rightBranch.x1) * MENU_BUD_RIGHT_SHARE),
        y: toBud(rightBranch.y),
        perch: PropellerBud.PERCH.BRANCH
      }
    ],
    rest: MENU_BUD_REST,
    scale,
    getHeroPos: () => menuHeroInBudSpace(inst),
    isVisible: () => backdropShown(inst) && inst.bgOpacity[BACKDROP_FOREST] > MENU_FADE_EPS,
    sound: inst.sound,
    humFloor: MENU_BUD_HUM_LEVEL,
    z: MENU_BUD_Z,
    rootsZ: MENU_BUD_ROOTS_Z
  })
}
function menuHeroInBudSpace(inst) {
  const pos = inst.heroInst.character?.pos
  return pos ? { x: pos.x / inst.forestLayout.scale, y: pos.y / inst.forestLayout.scale } : null
}
//
// Night backdrop: scene base colour plus the darkened menu-bg forest, baked
// once per live k; the composed canvas is cached per size.
//
const menuNightBakedFor = new WeakSet()
const menuNightCanvasCache = new Map()
function buildMenuNightSprite(k) {
  if (menuNightBakedFor.has(k)) return
  menuNightBakedFor.add(k)
  const cacheKey = `${k.width()}x${k.height()}`
  const canvas = menuNightCanvasCache.get(cacheKey) ?? BakeCache.image(MENU_BAKE_SCOPE, `${NIGHT_BAKE}-${cacheKey}`) ?? keptNight(composeMenuNightCanvas(k.width(), k.height()), cacheKey)
  menuNightCanvasCache.set(cacheKey, canvas)
  k.loadSprite(MENU_NIGHT_SPRITE, canvas)
}
//
// The night picture as baked, kept for the next visit (see MENU_BAKE_SCOPE).
//
function keptNight(canvas, cacheKey) {
  BakeCache.keepImage(MENU_BAKE_SCOPE, `${NIGHT_BAKE}-${cacheKey}`, canvas)
  return canvas
}
//
// The menu's bakes (see MENU_BAKE_SCOPE) settled: what of the cave's world
// it baked kept with the level's, all of it written, and what was read
// from either store and not taken let go.
//
function settleMenuBakes() {
  CaveBakes.keepWorld(CaveLayout.BAKE_SCOPE)
  BakeCache.release(MENU_BAKE_SCOPE)
  BakeCache.release(CaveLayout.BAKE_SCOPE)
  BakeCache.save(MENU_BAKE_SCOPE)
  BakeCache.save(CaveLayout.BAKE_SCOPE)
}
function composeMenuNightCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = CFG.visual.colors.ready.background
  ctx.fillRect(0, 0, width, height)
  const picture = generateMenuBackgroundCanvas(CFG.visual.colors.ready.background)
  ctx.globalAlpha = MENU_NIGHT_ALPHA
  ctx.drawImage(picture, 0, 0)
  picture.width = 0
  picture.height = 0
  return canvas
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
  recomputeMenuBgLayout(k.width(), k.height())
  buildMenuNightSprite(k)
  await BootLoader.yieldForGpu(MENU_PREWARM_YIELD_FRAMES)
  if (!k.canvas.isConnected) return
  loadMenuForestLayerSprites(k)
  await BootLoader.yieldForGpu(MENU_PREWARM_YIELD_FRAMES)
  if (!k.canvas.isConnected) return
  await CaveMenuBg.prewarm(k, k.width(), k.height(), MENU_BAKE_SCOPE)
  settleMenuBakes()
  await BootLoader.yieldForGpu(MENU_PREWARM_YIELD_FRAMES)
  if (!k.canvas.isConnected) return
  await settledWithin(document.fonts?.load?.(`${MENU_HINT_SIZE}px ${MENU_TEXT_FONT}`), FONT_WAIT_MS)
  if (!k.canvas.isConnected) return
  loadMenuAssets(k)
  menuPrewarmedSize.set(k, size)
}
