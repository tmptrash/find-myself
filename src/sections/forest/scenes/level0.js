import { CFG } from '../../../cfg.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Hero from '../../../components/hero.js'
import { set, get } from '../../../utils/progress.js'
import * as Sound from '../../../utils/sound.js'
import * as Hearing from '../../../utils/hearing.js'
import { initTouchInput, isTouchDevice } from '../../../utils/touch-input.js'
import * as TouchControls from '../../../utils/touch-controls.js'
import { goToMenuAfterAssets } from '../../../utils/lesson-assets.js'
import { registerForestNativeTeardown, getActiveEngine } from '../../../utils/engine-switch.js'
import { yieldForGpu, setLoaderBarPct, setLoaderBarCreepBoost } from '../../../utils/boot-loader.js'
import * as CanvasBackdrop from '../../../utils/canvas-backdrop.js'
import * as LevelIndicator from '../../../components/lesson-indicator.js'
import * as TrampMushroom from '../utils/forest-tramp-mushroom.js'
import * as Predator from '../components/predator.js'
import { toCanvas, getRGB, createCanvasAtlasBuilder, shuffledCopy, bindBackToMenuKeys, bindStartGameKeys, releaseGamePhysicalKeys } from '../../../utils/helper.js'
import {
  GROUND_RIGHT_STRIP_COUNT,
  groundRightStripIndexForX,
  groundRightAppearOpacity
} from '../utils/forest-ground-reveal.js'
import {
  FOREST_PAL,
  forestCaveEarthDeepRgb,
  forestGroundEarthBottomLayerRgb,
  forestRgb,
  forestContourRgb,
  snapToPalette,
  lerpForestRgb,
  getForestLightRgb,
  forestFlatSkyRgb
} from '../utils/forest-palette.js'
import {
  applyForestGameplaySharpBake,
  forestDepthBlurRadiusPx
} from '../utils/forest-focus-depth.js'
import * as StartBubble from '../components/start-bubble.js'
import * as CavePeek from '../../cave/components/cave-peek.js'
import * as CaveAtlas from '../../cave/utils/cave-atlas.js'
import * as DreamBubble from '../../../components/dream-bubble.js'
import { bindPointerActivate } from '../../../utils/pointer-activate.js'
import {
  createForestMidges,
  updateForestMidges,
  syncForestMidgesZones,
  createForestPit,
  prewarmForestPit,
  forestPitEarthSpan,
  updateForestPit,
  drawForestPit,
  drawForestPitCaveForegroundDecor,
  drawForestPitCaveSeamCoverRocks,
  drawForestPitCaveFrontStones,
  isCrackDecorExcluded,
  getCrackZone,
  getForestPitHeroStandY,
  getForestPitEarthBandMouthCutoutForPit,
  isForestOpenPitMouthWorldX,
  getForestPitFloorCollider,
  getForestCaveMouthFloorLeftX,
  getForestPitCaveTrampolineX
} from '../utils/forest-level-atmosphere.js'
import {
  createForestTreeApples,
  waterForestTreeApples,
  getForestTreeAppleCount,
  restoreForestTreeApples,
  hasForestRipeTreeApple,
  computeForestAnchorFruitDropX,
  forestAnchorFruitGroundClearSpan,
  mountForestTreeFruitLayer,
  hasForestAnchorFruitDropInWorld,
  releaseForestAnchorFruit,
  swingForestAnchorFruit,
  getFallenAnchorFruit,
  restoreFallenAnchorFruit,
  tickForestTreeFruits
} from '../utils/forest-tree-fruit.js'
import { bakeLeftTree, leftTreeBranch, leftTreeApples } from '../utils/forest-left-tree.js'
import * as WaterFlower from '../components/water-flower.js'
import * as AppleBug from '../components/apple-bug.js'
import * as DropHint from '../utils/forest-drop-hint.js'
import * as HeroGaze from '../utils/forest-hero-gaze.js'
import { TREE_SHEET, loadForestPictureTrees, drawForestPictureTrees } from '../utils/forest-picture-trees.js'
import { loadForestPlants } from '../utils/forest-plants.js'
import { loadForestMushrooms, drawForestMushroom, forestMushroomBounds } from '../utils/forest-mushrooms.js'
import * as Clouds from '../utils/forest-clouds.js'
import { BUSH_SHEET, loadForestPictureBushes, drawForestPictureBushes } from '../utils/forest-picture-bushes.js'
import { loadForestStones, forestBuriedStones, forestGroundStones, forestBareStones, forestGroundStoneScale, bakeForestGroundStone, forestLakeBedStones } from '../utils/forest-stones.js'
import * as ForestFootParticles from '../utils/forest-foot-particles.js'
import * as ChainBuoy from '../utils/forest-chain-buoy.js'
import { forestEyeBerryColors } from '../utils/forest-eye-berry.js'
import * as ChainEyeTramp from '../utils/forest-chain-eye-trampoline.js'
import * as BombTree from '../utils/forest-bomb-tree.js'
import * as EyeFlower from '../components/eye-flower.js'
import * as SoilSeam from '../utils/forest-soil-seam.js'
import * as Lake from '../../../components/lake.js'
import * as DeathFireflies from '../../../components/death-fireflies.js'
import * as BittenHero from '../../../components/bitten-hero.js'
import * as CaveSound from '../../cave/utils/cave-sound.js'
import * as CaveScene from '../../cave/utils/cave-scene.js'
import * as Underground from '../utils/forest-underground.js'
import * as BushStrip from '../utils/forest-bush-strip.js'
import { GROUND_LAYER_FRACS, groundEarthLayersColor, paintLayeredEarthBand } from '../utils/forest-earth-band.js'
import * as FlowerGrab from '../components/flower-grab.js'
import { createLevelTransition } from '../../../utils/transition.js'
import * as ShoreTree from '../utils/forest-shore-tree.js'
import * as Stump from '../utils/forest-stump.js'
import * as EarthMerge from '../utils/forest-earth-merge.js'
import * as HorizFallTwig from '../utils/forest-horiz-fall-twig.js'
import * as LakeBubbles from '../utils/forest-lake-bubbles.js'
import * as SpikyTomato from '../components/spiky-tomato.js'
import * as PropellerBud from '../components/propeller-bud.js'
import * as BudCine from '../utils/forest-bud-cine.js'
import { FOREST_CFG } from '../cfg.js'
import * as ForestFloor from '../components/forest-floor.js'
import * as ForestGrass from '../utils/forest-grass.js'
import * as PlantSway from '../utils/forest-plant-sway.js'
import * as PlantRoots from '../utils/forest-plant-roots.js'
import * as Layers from '../utils/forest-layers.js'
import { forestBuriedElements } from '../utils/forest-ground-element.js'
import * as ForestGroundLine from '../utils/forest-ground-line.js'
import { paintUndergroundDepthVignette } from '../utils/forest-atmosphere.js'
import * as ForestCamera from '../utils/forest-camera.js'
import { versioned } from '../../../utils/asset-url.js'
import * as StoneSeat from '../../../utils/stone-seat.js'
import {
  applyParallaxPostFxToContext,
  applyForestLayerGradeToCanvas,
  FOREST_LAYER_GRADE
} from '../utils/forest-parallax-grain.js'
//
// Palette-derived tones — every colour comes from CFG.visual.colors.palette.
//
const VOID = forestRgb('void')
const OUTER = forestRgb('playfieldOuter')
const FOREST_GOLD_HEX = FOREST_PAL.gold
//
// Colour-world backdrop split: sky above the ground line, dark earth below.
//
const GROUND_DARK = forestRgb('groundDark')
//
// Forest contour ink for trees, mushrooms, rocks, letters (not pure black).
//
const DECOR_OUTLINE_RGB = forestContourRgb('forest')
//
// Layout. Forest runs on its own native-resolution engine (see game-engine.js /
// engine-switch.js): one world pixel is one screen pixel, never scaled. The
// playfield is a fixed world rectangle (GAME_W x GAME_H inside the walls of
// the world) laid out against the fixed CFG.visual.screen /
// CFG.visual.forest design resolution — laying elements out against the live
// window size would drift them apart on other monitors. The playfield fills
// the whole screen and the camera shows the part of it round the hero; only
// on an axis where the screen is larger than the playfield does it sit
// centred, framed by void (rounded corners once it is smaller on both axes).
// SCREEN_W/SCREEN_H (the real, live window size) and what tracks it — the
// visible world width and the playfield's screen rectangle — are `let`
// bindings recomputed from the live k.width()/k.height() at scene start (see
// recomputeForestScreenLayout).
//
// The margins are the world's walls round the playfield (never on screen
// unless the screen is larger than the playfield).
//
const BOTTOM_MARGIN = 50
const TOP_MARGIN = BOTTOM_MARGIN
//
// Clouds float this far under the playfield top, on their own layer (under
// every world object, over the parallax forest).
//
const FOREST_CLOUD_TOP_GAP = 6
const FOREST_CLOUD_Z = CFG.visual.zIndex.background
const LEFT_MARGIN = 100
const RIGHT_MARGIN = 100
const FLOOR_PHYS_H = 20
const DESIGN_SCREEN_W = CFG.visual.screen.width
const DESIGN_SCREEN_H = CFG.visual.screen.height
let SCREEN_W = DESIGN_SCREEN_W
let SCREEN_H = DESIGN_SCREEN_H
const WORLD_W = CFG.visual.forest.worldWidth
const GAME_W = WORLD_W - LEFT_MARGIN - RIGHT_MARGIN
const GAME_H = CFG.visual.forest.playfieldHeight
const WORLD_H = TOP_MARGIN + GAME_H + BOTTOM_MARGIN
//
// Visible world width — the screen's, or the whole playfield's on a screen
// wider than it.
//
let VIEW_W = Math.min(SCREEN_W, GAME_W)
const GROUND_SURFACE_BASE_Y = 680
//
// Ground line sits lower in the playfield; the dark earth band below it
// fills the rest of the playfield down to the 50 px bottom margin.
//
const GROUND_LEVEL_OFFSET = 115
const PLAYFIELD_BOTTOM_WORLD_Y = TOP_MARGIN + GAME_H
const FLOOR_Y = GROUND_SURFACE_BASE_Y + GROUND_LEVEL_OFFSET
//
// Dark earth band runs from the ground line to the playfield bottom (50 px
// void strip below — BOTTOM_MARGIN). Tree roots stay shorter and spread wide.
//
const PLAYFIELD_EARTH_BOTTOM_Y = PLAYFIELD_BOTTOM_WORLD_Y
const CAVE_BAND_H = PLAYFIELD_EARTH_BOTTOM_Y - FLOOR_Y
//
// Where the playfield shows on screen ({ x1, y1, x2, y2 }): the whole screen,
// or a centred window on an axis where the screen is larger. It only frames
// with rounded corners once the screen is larger on both axes.
//
let PLAYFIELD_SCREEN = ForestCamera.playfieldScreenRect(SCREEN_W, SCREEN_H, GAME_W, GAME_H)
let PLAYFIELD_ROUNDED = false
let forestPlayfieldCornerObjs = null
//
// Original 1920-wide layout; right-side gameplay shifts by this amount into
// the extended 3000 px world (lake + main tree stay on the left).
//
const RIGHT_ZONE_SHIFT_X = WORLD_W - 1920
const CORNER_RADIUS = 20
const CORNER_SPRITE_OUTER = 'forest0-corner-mask-outer'
const PLAYFIELD_BOTTOM_CORNER_Z = CFG.visual.zIndex.ui + 2500
const PLATFORM_HIDE_Y = 9999
//
// Tree. Fixed to the design viewport's own centre (not the live window
// width) so every element positioned off it — branch, east ground, L/O/W
// platforms, mushrooms — lines up identically on any monitor.
//
const TREE_X = Math.round(DESIGN_SCREEN_W * 0.5)
//
// The left big tree's picture stands with its trunk's foot here (on the
// ground line, at TREE_X).
//
const LEFT_TREE_FOOT = { x: TREE_X, y: FLOOR_Y }
//
// The plants over the left tree's foot draw in front of the tree, behind its
// fruit and the hero.
//
const LEFT_TREE_PLANTS_Z_BELOW = 1.5
//
// The water flower stands on the ground line between the lake and the left
// tree's trunk, its flower hanging right over the trunk so the drop hangs in
// front of it, WATER_FLOWER_SHIFT left of the trunk's middle: it draws over
// the tree, under the plants at its foot. Its root runs through the soil into
// the lake and draws under the lake's water.
//
const WATER_FLOWER_SHIFT = 15
const WATER_FLOWER_X = WaterFlower.footXUnderHeart(LEFT_TREE_FOOT.x) - WATER_FLOWER_SHIFT
const WATER_FLOWER_Z_UNDER_PLANTS = 0.2
const WATER_FLOWER_Z = CFG.visual.zIndex.platforms - LEFT_TREE_PLANTS_Z_BELOW - WATER_FLOWER_Z_UNDER_PLANTS
//
// Ground round the flower and its puddle stays free of plants, stones
// and decor mushrooms, so the flower and its drop read by the tree.
//
const WATER_FLOWER_CLEAR_SPAN = WaterFlower.clearSpan(WATER_FLOWER_X)
//
// Its drop bursts among the plants over the left tree's foot, which draw
// in front of the hero; the spilt water draws just over them so the burst
// and the puddle stay visible.
//
const WATER_FLOWER_SPILT_Z_ABOVE_PLANTS = 0.1
const WATER_FLOWER_SPILT_Z = CFG.visual.zIndex.platforms - LEFT_TREE_PLANTS_Z_BELOW +
  WATER_FLOWER_SPILT_Z_ABOVE_PLANTS
//
// The apple bug's burrow sits on the ground line between the left tree's
// trunk and the trampoline mushroom right of it; its picture draws over the tree, just under the water
// flower (the bug itself at BUG_Z, by the shore). Its tunnel
// lies under a layer of soil below the burrow, running on right under the
// mushroom and the stump, and draws over the tree's roots and under the burrow's picture. Its ground stays free of plants
// and stones.
//
const BUG_HOLE_FROM_TRUNK = 94
const BUG_HOLE_X = LEFT_TREE_FOOT.x + BUG_HOLE_FROM_TRUNK
const BUG_HOLE_UNDER_FLOWER = 0.1
const BUG_HOLE_BACK_Z = WATER_FLOWER_Z - BUG_HOLE_UNDER_FLOWER
const BUG_TUNNEL_UNDER_HOLE = 0.1
const BUG_TUNNEL_Z = BUG_HOLE_BACK_Z - BUG_TUNNEL_UNDER_HOLE
const BUG_HOLE_CLEAR_SPAN = AppleBug.holeClearSpan(BUG_HOLE_X)
//
// The hero and the centipede pass in front of the burrow's picture but
// under the water flower and the plants at the left tree's foot. The hero
// is lifted there only while his body overlaps the burrow, and never past
// the bare ground between the burrow's last plants and the trunk (his
// centre this far right of the trunk's middle), so the trunk always covers
// him and the swap happens where he overlaps neither.
//
const BUG_HOLE_FRONT_Z_ABOVE = 0.05
const BUG_HOLE_FRONT_Z = BUG_HOLE_BACK_Z + BUG_HOLE_FRONT_Z_ABOVE
const BUG_HOLE_HERO_HALF_W = 24
const BUG_HOLE_HERO_TRUNK_GAP = 44
const BUG_HOLE_HERO_FRONT_X1 = LEFT_TREE_FOOT.x + BUG_HOLE_HERO_TRUNK_GAP
const BUG_HOLE_HERO_FRONT_X2 = BUG_HOLE_CLEAR_SPAN.x2 + BUG_HOLE_HERO_HALF_W
const LEFT_TREE_CLEAR_SPANS = [WATER_FLOWER_CLEAR_SPAN, BUG_HOLE_CLEAR_SPAN]
//
// Water spilt within this distance of the left tree's foot reaches its
// roots (they spread about this far to its right, under the flower).
//
const LEFT_TREE_ROOT_HALF = 180
//
// The centipede passes in front of the left big tree's trunk and the apple
// bug's burrow but behind the plants at the tree's foot; elsewhere it stays
// behind the hero.
//
const PREDATOR_LEFT_TREE_FRONT_Z = BUG_HOLE_FRONT_Z
//
// The centipede, the stick on its back and the hero riding it are one group
// among the level's objects: the stick draws just over the centipede's
// current layer and the rider just over the stick, wherever the centipede
// switches layer (in front of the left tree or behind the hero's plane).
//
const PREDATOR_STICK_DZ = 0
//
// The hero's dream bubble (components/dream-bubble.js: its picture
// DREAM_BUBBLE_URL, its dreams counted under DREAM_SECTION) is not drawn
// while he touches a big tree's trunk (his body reaches DREAM_HERO_HALF_W
// either side of his middle), nor when it would not fit the screen: it
// reaches this far right of him (and up, left).
//
const DREAM_BUBBLE_URL = 'forest/compact/level_end.webp'
const DREAM_SECTION = 'forest'
const DREAM_HERO_HALF_W = 15
const DREAM_BUBBLE_REACH_RIGHT = 206
const DREAM_BUBBLE_REACH_LEFT = 0
const DREAM_BUBBLE_REACH_UP = 240
const PREDATOR_RIDER_DZ = 0.02
//
// A trampoline mushroom within this many px (past its cap's half width) of a
// centipede body part draws TRAMP_UNDER_PREDATOR_DZ under the centipede.
//
const TRAMP_PREDATOR_REACH = 40
const TRAMP_UNDER_PREDATOR_DZ = 0.05
//
// The start branch sits ~205 px above the floor — a plain jump tops out just
// over 150 px at the feet, so it is reachable only via the left mushroom.
//
const TRUNK_EXCLUDE_HALF = 50
//
// The east ground starts this far past the branch trampoline's decor
// clearing; the stalk eyes, ear-trees and east rocks are laid out from there.
//
const EAST_GROUND_TRAMP_GAP = 42
//
// The stalk eyes (chain buoys) and the bomb trees stand behind the hero
// (and the bomb's burst shards), and just behind the centipede's layer
// (DECOR_UNDER_PREDATOR under it): the centipede, the stick on its back and
// the hero riding it pass in front of them as one group (on the same layer
// as the centipede they covered it and the stick but not the rider).
//
const DECOR_UNDER_PREDATOR = 0.05
const FOREST_CHAIN_BUOY_Z = CFG.visual.zIndex.player - 1 - DECOR_UNDER_PREDATOR
const FOREST_EAR_TREE_Z = CFG.visual.zIndex.player - 1 - DECOR_UNDER_PREDATOR
//
// Respawn uses a wider gap than bootstrap spawn — hero body half-width matches hero.js COLLISION_WIDTH.
//
const FOREST_HERO_HITBOX_HALF_W = 15
const HERO_TOUCH_DEATH_RESPAWN_CLEARANCE = 32
//
// After the hero dies and comes back (a respawn on the spot, or the level
// restarted after drowning — KEY_RESPAWN_GRACE carries that over), he blinks
// for RESPAWN_GRACE_SEC: nothing can kill him and nothing reacts to him (the
// centipede does not hunt, the water flower does not grab, landings do not
// jolt the bomb trees). He blinks only for the first RESPAWN_BLINK_SEC of it.
//
const RESPAWN_GRACE_SEC = CFG.game.respawnGraceSec
const RESPAWN_BLINK_SEC = CFG.game.respawnBlinkSec
//
// Extra margin kept past the mushroom's bounce-trigger band (see
// isHeroAtTrampolineCap's TRAMP_RADIUS + TRAMP_ADJACENT_X) when nudging a
// ground spawn clear of a trampoline — landing on the cap launches the hero
// immediately on level load.
//
const HERO_TRAMPOLINE_SPAWN_CLEARANCE = 20
//
// Touching the predator is fatal, and he dies as of a newt's bite in the
// cave: out of the world at once, he is drawn where he stood, his eyes
// shut, dented in from the centipede's side where its jaws closed
// (components/bitten-hero.js, drawn at BITTEN_HERO_Z, over the centipede),
// to the same wet bite (cave-sound.js playBite, DEATH_BITE_LOUD as loud,
// on a bus with no cave echo); BittenHero.SEC later he breaks into
// DEATH_FIREFLY_COUNT white fireflies where he was
// (components/death-fireflies.js, drawn at DEATH_FIREFLY_Z over the
// world), lining up along his outline first, to their sparkle
// (playSparkBurst) — then the in-level respawn. Drowned, he just sinks out
// of sight.
//
const DEATH_FIREFLY_COUNT = DeathFireflies.HERO_COUNT
const DEATH_FIREFLY_Z = CFG.visual.zIndex.platforms + 3
const BITTEN_HERO_Z = CFG.visual.zIndex.player
const DEATH_BITE_LOUD = 0.45
const HERO_TOUCH_DEATH_RESPAWN_SIDE_OFFSET = 80
const FOREST_TOUCH_DEATH_RESPAWN_DELAY = 2.48
//
// In-level respawn after a predator kill — past the tail plus a runway so the
// hero is not inside the body and has time to run before hunt speed closes
// the gap (see resolveForestPredatorRespawnX).
//
const FOREST_PREDATOR_BODY_LENGTH_PX = 84
const HERO_PREDATOR_RESPAWN_RUNWAY_PX = 110
const HERO_PREDATOR_RESPAWN_MIN_FROM_HEAD =
  FOREST_PREDATOR_BODY_LENGTH_PX +
  HERO_TOUCH_DEATH_RESPAWN_SIDE_OFFSET +
  HERO_TOUCH_DEATH_RESPAWN_CLEARANCE +
  FOREST_HERO_HITBOX_HALF_W +
  HERO_PREDATOR_RESPAWN_RUNWAY_PX
//
// Respawn strip half-width around the death spot when the crawler has no
// patrol bounds of its own.
//
const HERO_PREDATOR_RESPAWN_FALLBACK_SPAN = 200
//
// Parallax background — sky baked into the far row plus 2 forest planes (each
// scrolling at its own speed), then a static ground/underground strip at
// world speed 1.0. A depth row's bushes share their trees' canvas: same
// scroll speed, same horizontal bleed, and the bush strip sits entirely
// inside the tree row's world-Y crop, so one sprite covers both and the
// row costs a single draw call per frame instead of two.
//
const BG_PAR_TREE3_COLOR = 'forest0-bg-par-tree3-color'
const BG_PAR_TREE2_COLOR = 'forest0-bg-par-tree2-color'
const BG_PAR_TREE1_COLOR = 'forest0-bg-par-tree1-color'
const BG_STATIC_COLOR = 'forest0-bg-static-color-v14'
//
// The earth band carried on EDGE_EARTH_W px past the playfield's left side.
// Only a film's camera (Valera on the island) looks out there, never past it:
// the camera may pass the edge by up to EDGE_EARTH_W - EDGE_EARTH_CAM_SPARE.
//
const BG_EDGE_EARTH = 'forest0-bg-edge-earth'
//
// The rocks' and mushrooms' shared atlas: one stable name, so a level
// restart reuses the loaded one (see createCanvasAtlasBuilder).
//
const FOREST_DECOR_ATLAS = 'forest0-decor-atlas'
const EDGE_EARTH_W = 256
const EDGE_EARTH_CAM_SPARE = 16
const EDGE_EARTH_GRAIN_SEED = 9102
//
// Cropped parallax sprites only bake the world-Y band they actually paint —
// a depth row reaches from its own crown band down to the ground line rather
// than sharing a full 1080px-tall forest canvas. Underground earth (below
// FLOOR_Y) lives on BG_STATIC_*.
//
const PAR_LAYER_V_PAD = 12
const PAR_SKY_WORLD_Y = TOP_MARGIN
const PAR_SKY_WORLD_H = FLOOR_Y - TOP_MARGIN
const PAR_STATIC_WORLD_Y = FLOOR_Y
const PAR_STATIC_WORLD_H = CAVE_BAND_H
//
// The plain earth band, drawn until (or if) the merged earth sprite exists.
//
const FOREST_PLAIN_EARTH = { sprite: BG_STATIC_COLOR, y: PAR_STATIC_WORLD_Y, h: PAR_STATIC_WORLD_H }
//
// Layer follow speeds — fraction of camera scroll (1.0 = locked to the world).
// One speed per depth row, shared by that row's trees and bushes (they sit on
// the same baked canvas).
//
const PAR_SKY_SPEED = 0.06
const PAR_TREE2_SPEED = 0.26
const PAR_TREE1_SPEED = 0.40
//
// Extra horizontal bleed baked into parallax canvases so trees extend past the
// playfield edges and never run out on the right when the camera scrolls.
// Kept as tight as the widest crown reaches past a trunk: the bleed is paid
// twice per layer in texture width.
//
const PAR_TREE_HORIZ_BLEED = 200
//
// Safety margin added to the viewport when culling a layer's on-screen slice.
// The slice is already positioned via the layer's parallax drawX, so this
// only has to absorb camera shake — never the bake bleed.
//
const PARALLAX_DRAW_CULL_PAD = 48
//
// Width of one baked parallax column (px). Each column remembers the
// vertical span of its non-transparent pixels, so empty sky above short
// crowns and gaps between trunks are never blitted.
//
const PAR_COLUMN_W = 128
//
// A parallax layer spans the whole world plus its scroll padding (over
// 6000 px) — wider than many mobile GPUs take as one texture (often 4096),
// which leaves the texture empty and draws it black. Each layer is baked
// into tiles this wide (whole columns, so column runs only split at tile
// edges): with its PAR_TILE_PAD border a tile stays under 2048 px, the size
// every WebGL GPU takes.
//
const PAR_TILE_W = PAR_COLUMN_W * 15
//
// Tiles that size share a texture atlas with other sprites: each is baked
// with a PAR_TILE_PAD px border repeating its edge pixels, and drawn from
// inside it, so sampling at a drawn rect's edge (a scaled phone screen) never
// picks up a neighbour sprite's texels as a thin line.
//
const PAR_TILE_PAD = 1
//
// Fully opaque alpha — rows below a near-row column's solid run hide every
// farther layer, so those rows are trimmed from sky/far/mid draws.
//
const PAR_ALPHA_OPAQUE = 255
//
// Render scale of the offscreen backdrop (sky/far + mid rows) in
// the settled colour world. Those layers are depth-blurred at bake time, so
// half resolution quarters their fill cost without visible softening.
//
const PAR_OFFSCREEN_SCALE = 0.5
// Frames the view must stand still before the backdrop is cached in its framebuffer
const PAR_STILL_FRAMES = 3
//
// Extra pixels below the near-row occluder so the cropped backdrop blit
// still covers the seam where the nearer trees become opaque.
//
const PAR_BACKDROP_CROP_PAD = 4
//
// Per live Kaplay instance: baked parallax sprite name → column bounds.
// Keyed by k so a native-resolution engine reboot re-measures fresh bakes.
//
const parallaxColumnBoundsByK = new WeakMap()
//
// Per live Kaplay instance: offscreen backdrop framebuffer (GPU resource
// tied to that engine's GL context).
//
const parallaxOffscreenByK = new WeakMap()
//
// Parallax depth blur radii live in forest-focus-depth.js (background → nearground).
// Static ground / gameplay sprites stay sharp at bake time.
//
//
// Horizontal branch platform.
//
const HORIZ_PLATFORM_H = 16
//
// Hero branch collision sits slightly below the visible branch surface.
//
const BRANCH_PLAT_COLLISION_DROP_Y = 2
const SPAWN_MODE_BRANCH = 'branch'
const SPAWN_MODE_GROUND = 'ground'
const SPAWN_MODE_CAVE = 'cave'
//
// Anti-tunnel band below the start branch — catches falls before lake-floor snap
//
const BRANCH_SNAP_BELOW = 88
//
// A body whose feet are this far under a branch top meets it from below and
// passes through.
//
const BRANCH_ONE_WAY_TOL = 12
const HERO_BRANCH_FRACTION = 0.20
//
// Respawn point at the lower-right ground — used after a death once the
// hero has discovered the lower-right part of the level himself.
//
const LOG_W = 110
const LOG_H = 28
//
// The wooden log collision box sits slightly lower than the sprite so the
// hero visually stands ON the wood instead of hovering above it.
//
const LOG_COLLISION_DROP_Y = 2
//
// The L-log platform stands out from the plain W/O logs: a bare outline
// silhouette with no fill, only its cracks, rounded end cap and grain
// stripes painted in one single accent tone.
//
const RIGHT_PLAT_OFFSET_X = 100
//
// Reference corner tree families — left/right from playfield midline; top/bottom
// from canopy row (far + mid = upper pair, near = lower pair on screen).
//
const PAR_TREE_CORNER_KEYS = [
  'parallaxTreeCornerTL',
  'parallaxTreeCornerTR',
  'parallaxTreeCornerBL',
  'parallaxTreeCornerBR'
]
//
// Big trees sink slightly below the ground line (and get clipped at it), so
// the wobbly trunk base never leaves a gap above the ground — and never
// pokes below it either.
//
const PAR_BIG_GROUND_SINK = 8
const PAR_TRUNK_BOTTOM_Y = FLOOR_Y + PAR_BIG_GROUND_SINK
//
// The near row holds a handful of big picture trees.
//
const PAR_BIG_TREE_COUNT = 14
//
// Picture trees (forest-picture-trees.js) per parallax row, back to front:
// how many and at what scale (world px per picture px).
//
const PAR_SKY_TREE_COUNT = 52
const PAR_SKY_TREE_SCALE = 0.62
const PAR_FAR_TREE_COUNT = 17
const PAR_MID_TREE_SCALE = 0.8
const PAR_NEAR_TREE_SCALE = 0.96
//
// Three overlapping canopy bands: each deeper row starts lower so the strips
// stack with shared height. A sky gap above the nearest band stays bare.
//
const PAR_CANOPY_SKY_GAP = 132
const PAR_LEAF_SKY_FLOOR_Y = TOP_MARGIN + PAR_CANOPY_SKY_GAP
const PAR_LEAF_BAND_H_NEAR = 148
const PAR_LEAF_BAND_H_MID = 132
const PAR_LEAF_TIER_OVERLAP = 24
const PAR_NEAR_BAND_TOP = PAR_LEAF_SKY_FLOOR_Y
const PAR_NEAR_BAND_BOTTOM = PAR_NEAR_BAND_TOP + PAR_LEAF_BAND_H_NEAR
const PAR_MID_BAND_TOP = PAR_NEAR_BAND_BOTTOM - PAR_LEAF_TIER_OVERLAP
const PAR_MID_BAND_BOTTOM = PAR_MID_BAND_TOP + PAR_LEAF_BAND_H_MID
const PAR_FAR_BAND_TOP = PAR_MID_BAND_BOTTOM - PAR_LEAF_TIER_OVERLAP
//
// Pull parallax trunks toward the main tree; nearer rows hug the centre more.
//
const PAR_TREE_FOCUS_BIAS_NEAR = 0.46
const PAR_TREE_FOCUS_BIAS_MID = 0.32
//
// Random tree spacing: each next trunk advances by a random fraction of the
// average cell, so gaps between trees vary irregularly.
//
const PAR_TREE_EDGE_PAD = 30
const PAR_TREE_STEP_MIN_FRAC = 0.55
const PAR_TREE_STEP_RANGE_FRAC = 0.9
//
// Colour-world bush tones follow the same corner quadrant as the trees in that
// row (leaf swatch per mound centre X).
//
// Bush heights run OPPOSITE to the tree rows: the near (1st) strip is the
// lowest, each deeper strip is taller — three readable ground-level tiers.
// The near and middle strips are hedges of picture bushes
// (forest-picture-bushes.js) at these scales (world px per sheet px); the
// farthest one is drawn at BUSH_FARTHEST_HEIGHT_SCALE.
//
const PAR_NEAR_BUSH_SCALE = 0.36
const PAR_MID_BUSH_SCALE = 0.56
const BUSH_FARTHEST_HEIGHT_SCALE = 1.55
const PAR_FARTHEST_BAND_TOP = PAR_FAR_BAND_TOP
//
// World-Y crop for one parallax tree row (crowns + trunks down to ground).
//
function parTreeRowWorldY() {
  return TOP_MARGIN - PAR_LAYER_V_PAD
}
//
// Height from the playfield top through the ground line (no underground).
//
function parTreeRowWorldH() {
  return FLOOR_Y - (TOP_MARGIN - PAR_LAYER_V_PAD) + PAR_LAYER_V_PAD
}
//
// The three runtime parallax layers, back to front. The far row bake also
// carries the sky gradient (one draw, one scroll speed). Built once at module
// load instead of per frame.
//
const PAR_LAYER_FAR = {
  color: BG_PAR_TREE3_COLOR,
  speed: PAR_SKY_SPEED,
  bleed: PAR_TREE_HORIZ_BLEED,
  worldY: PAR_SKY_WORLD_Y,
  worldH: PAR_SKY_WORLD_H
}
const PAR_LAYER_MID = {
  color: BG_PAR_TREE2_COLOR,
  speed: PAR_TREE2_SPEED,
  bleed: PAR_TREE_HORIZ_BLEED,
  worldY: parTreeRowWorldY(),
  worldH: parTreeRowWorldH()
}
const PAR_LAYER_NEAR = {
  color: BG_PAR_TREE1_COLOR,
  speed: PAR_TREE1_SPEED,
  bleed: PAR_TREE_HORIZ_BLEED,
  worldY: parTreeRowWorldY(),
  worldH: parTreeRowWorldH()
}
const OUTER_BG_HEX = FOREST_PAL.playfieldOuter
const WALL_BORDER_R = OUTER.r
const WALL_BORDER_G = OUTER.g
const WALL_BORDER_B = OUTER.b
//
// Ground stones (forest-stones.js: the mossy ones, the ones with plants and
// the bits of wall) scattered at random along the whole strip the centipede
// runs on; where they lie and their baked pictures are kept per live k.
//
const GROUND_STONE_COUNT = 26
const groundStonePlansByK = new WeakMap()
//
// Seed of the decor mushrooms' layout per live k (see forestMushroomRandom).
//
const MUSHROOM_SEED_RANGE = 0x7fffffff
const mushroomSeedByK = new WeakMap()
//
// Every GROUND_STONE_FRONT_EVERY-th stone stands in front of the hero (under
// the front floor plants), smaller (GROUND_STONE_FRONT_SIZE of the others) and
// sunk GROUND_STONE_FRONT_SINK px deeper so it never hides him whole.
//
const GROUND_STONE_FRONT_EVERY = 4
const GROUND_STONE_FRONT_SIZE = 0.6
const GROUND_STONE_FRONT_SINK = 3
//
// A ground stone's bottom sinks this far (px, plus a little random) under
// the ground line; narrower ones than GROUND_STONE_SMALL_W count as small
// decor for the strip reveal.
//
const GROUND_STONE_SINK = 2
const GROUND_STONE_SINK_RANGE = 3
const GROUND_STONE_SMALL_W = 32
const GROUND_STONE_Z = 7
//
// Small pebbles (bare stones shrunk to GROUND_PEBBLE_H_MIN..+RANGE px tall)
// scattered along the same strip, sunk GROUND_PEBBLE_SINK..+RANGE px: they
// stay under the top of the hero's leg, so the feet step onto them.
//
const GROUND_PEBBLE_COUNT = 34
const GROUND_PEBBLE_H_MIN = 6
const GROUND_PEBBLE_H_RANGE = 6
const GROUND_PEBBLE_SINK = 1
const GROUND_PEBBLE_SINK_RANGE = 2
//
// The life eye sits inside the playfield's top-right corner, this far in from
// both playfield edges so it clears the rounded corner.
//
const FOREST_EYE_HUD_INSET = 24
//
// Skip lake fill when the camera is well off the water span.
//
const LAKE_SURFACE_CULL_MARGIN = 48
//
// Off-screen slack for world decor culling (ear-trees, chain-buoys).
//
const FOREST_DECOR_CULL_MARGIN = 64
//
// Hero body tone for lesson-forest.0.
//
const HERO_BODY_COLOR = FOREST_PAL.heroBodyGray
//
// Zone persistence keys (forest.* prefix).
//
const KEY_REVEALED_WATER = 'forest.revealedWater'
//
// Prize stalk-eye east of the right mushroom: tall enough that a plain jump
// never reaches the cap, close enough for a mushroom bounce with air control
// (its eye as big as every other stalk-eye's).
//
const FOREST_PRIZE_EYE_OFFSET_X = 150
const FOREST_PRIZE_EYE_SEGMENTS = 11
const FOREST_PRIZE_EYE_SEGMENT_LEN = 26
const FOREST_PRIZE_EYE_SEGMENT_WIDTH = 4.1
const FOREST_PRIZE_EYE_SWAY_AMP = 0.06
const FOREST_PRIZE_EYE_SWAY_SPEED = 0.9
const FOREST_PRIZE_EYE_SWAY_LAG = 0.55
const FOREST_PRIZE_EYE_SEED = 2.17
const FOREST_SHORE_TREE_BUOY_CLEAR_X = 78
//
// Two leftmost stalk-eyes form a bounce chain onto the shore-tree branch.
// The first (west) eye sits higher; the second sits lower, one jump east.
//
const FOREST_CHAIN_TRAMP_EYE_STEP_X = 148
const FOREST_CHAIN_TRAMP_MUSH_STEP_X = 168
const FOREST_CHAIN_TRAMP_PAIR_SHIFT_LEFT = 72
const FOREST_CHAIN_TRAMP_SEGMENT_LEN = 26
const FOREST_CHAIN_TRAMP_SECOND_SEGMENTS = 6
const FOREST_CHAIN_TRAMP_FIRST_SEGMENTS = 11
const FOREST_CHAIN_TRAMP_WEST_MARGIN = 240
const FOREST_CHAIN_TRAMP_SWAY_AMP = 0.11
const FOREST_CHAIN_TRAMP_SWAY_SPEED = 1.1
const FOREST_CHAIN_TRAMP_SWAY_LAG = 0.55
const SHORE_BRANCH_PLAT_HIDE_X = -500
const SHORE_BRANCH_PLAT_HIDE_Y = -5000
//
// Extra offset for the L log + right spikes — landing arc from the walking
// trampoline reads cleaner slightly higher and east of the chain-eye layout.
//
const KEY_REVEALED_GROUND_DECOR = 'forest.revealedGroundDecor'
const KEY_REVEALED_GROUND_DECOR_RIGHT = 'forest.revealedGroundDecorRight'
const KEY_REVEALED_GROUND_DECOR_LEFT = 'forest.revealedGroundDecorLeft'
const KEY_GROUND_RIGHT_STRIP_MAX = 'forest.groundRightStripMax'
const KEY_LIFE_SHOWN = 'forest.lifeShown'
const KEY_FLOWER_SEEN = 'forest.flowerSeen'
const KEY_INTRO_SHOWN = 'forest.introShown'
const KEY_LEVEL_STATE = 'forest.levelState'
const KEY_CAMERA_INTRO_DONE = 'forest.cameraIntroDone'
const KEY_RESPAWN_NEAR_TREE = 'forest.respawnNearTree'
const KEY_LAST_SPAWN_MODE = 'forest.lastSpawnMode'
const KEY_LAST_SPAWN_X = 'forest.lastSpawnX'
const KEY_LAST_SPAWN_Y = 'forest.lastSpawnY'
const KEY_RESPAWN_GRACE = 'forest.respawnGrace'
//
// The centipede leaves the hero alone until he first reaches the right big
// (shore) tree's trunk; from then on (kept across deaths) it hunts him over
// the whole ground.
//
const KEY_PREDATOR_HUNTS = 'forest.predatorHunts'
//
// Feet may rise above the mouth lip while jumping inside the collapsed pit.
//
const PIT_CAVE_AIR_ABOVE_LIP = 210
//
// Main playfield in front of the mouth — hero stays on the normal sprite here.
//
const PIT_CAVE_APPROACH_GROUND_FEET = 20
const DROWN_RESPAWN_LAKE_CLEARANCE = 56
//
// Ambient birds loop for the whole level.
//
const FOREST_BIRDS_AUDIO_SRC = './sounds/compact/birds.m4a'
const FOREST_BIRDS_PLAYBACK_RATE = 1
//
// Birds low-pass cutoff — high enough to keep the full, bright mix.
//
const FOREST_BIRDS_COLOR_LOWPASS_HZ = 14000
//
// While the browser still refuses to play (no touch yet), the loop is
// asked to start again only every FOREST_BIRDS_PLAY_RETRY_MS — not every
// frame: a request still on its way when the level is left could start
// the loop after it was stopped.
//
const FOREST_BIRDS_PLAY_RETRY_MS = 400
let forestBirdsLoopHandle = null
//
// The one birds element of the page (createForestBirdsLoopAudio): made
// anew at every level start (after every death in the forest), each one
// wired into Web Audio stayed in memory with its chain for good — an
// element once given to createMediaElementSource is never let go.
//
let forestBirdsAudio = null
//
// The first-visit controls bubble closes on deliberate confirm keys — not
// movement bindings.
//
const INTRO_ADVANCE_KEY_NAMES = ['space', 'enter']
//
// After the opening camera settles, wait this long before showing the controls bubble.
//
const CAMERA_INTRO_BUBBLE_DELAY = 1
const FOREST_PROXIMITY_SOUND_RADIUS = 120
const FOREST_PROXIMITY_SOUND_MAX_VOLUME = CFG.audio.ambient.volume
//
// A trampoline mushroom's idle plop is heard this far from the hero.
//
const TRAMP_SNAP_HEAR = CFG.audio.hear.splash
//
// Drowning — land on the lake floor, then sink under the fill. The water
// line sits a little under the ground line, so the water never stands
// above the banks.
//
const WATER_SURFACE_Y = FLOOR_Y + 2
const PREDATOR_GROUND_CLEARANCE = 0
const PREDATOR_STICK_EXTRA_LIFT = 4
//
// Drop from air onto the same floor Y as main-ground snap before sinking.
//
const DROWN_DESCEND_SPEED = 340
//
// Slow sink — the hero stays behind the lake fill and moves down until
// hidden: at DROWN_UNIFIED_SINK_SPEED px/s, or as much faster as gets him
// out of sight within DROWN_MAX_SEC s of his fall into the water (the drop
// to the lake floor counted; the sink itself never shorter than
// DROWN_MIN_SINK_SEC).
//
const DROWN_UNIFIED_SINK_SPEED = 48
const DROWN_MAX_SEC = CFG.game.drownMaxSec
const DROWN_MIN_SINK_SEC = 0.5
const DROWN_RESTART_DELAY = 1.1
//
// Where the hero goes under: he sinks behind the lake floor's far rim
// until his middle is DROWN_UNDER_RIM px under it (all of him out of sight
// behind the sand; he shows only over that rim, see
// drawForestDrownHeroUnderwater, in strips DROWN_MASK_STEP px wide), and
// falling in where the water is shallow (under DROWN_DEEP_ENOUGH px down
// to the bed) he drifts while sinking, within DROWN_MAX_DRIFT px, to the
// nearest spot that deep (else the deepest one in reach), looked for
// every DROWN_DRIFT_STEP px.
//
const DROWN_DEEP_ENOUGH = 60
const DROWN_MAX_DRIFT = 110
const DROWN_DRIFT_STEP = 2
const DROWN_UNDER_RIM = 26
const DROWN_MASK_STEP = 2
const HALF = 0.5
const WATER_STEPS_VOLUME = 0.42
//
// The cave art's bake inputs (cave-scene.js releaseBakeInputs) are let go
// this long after the level is built.
//
const CAVE_BAKE_INPUTS_HOLD = 2
//
// The hero falling into the lake breaks its surface this hard
// (Lake.disturb, 1: a full splash).
//
const HERO_FALL_WAVE = 1.6
const GROUND_REVEAL_TREE_PAST_X = TREE_X + TRUNK_EXCLUDE_HALF
//
// Front ground layer: the base the forest-floor front decor, the bomb trees'
// roots and trunks and the cave hero blit stack on.
//
const GROUND_FRONT_Z = 20
//
// Pit-cave hero blit — above trampoline bake (player + 22) and forest-floor front decor.
//
const PIT_CAVE_HERO_FOREGROUND_Z = GROUND_FRONT_Z + 14
const PIT_CAVE_FRONT_STONES_Z = PIT_CAVE_HERO_FOREGROUND_Z + 1
//
// Colour-world forest floor: hill and cream mushrooms behind the hero (under
// the decor mushrooms at z 7), ferns and plumes in front of him.
//
const FOREST_FLOOR_BACK_Z = 6.5
const FOREST_FLOOR_FRONT_Z = GROUND_FRONT_Z - 1
const GROUND_STONE_FRONT_Z = FOREST_FLOOR_FRONT_Z - 0.5
const FOREST_FLOOR_STALK_EYE_CLEAR_HALF = 22
//
// Grass: in front of the hero, the bug and the centipede; it ends before the
// hill. Things on the ground bend it within
// their reach (px); the hero counts as on the ground within GRASS_FOOT_TOL
// of the floor.
//
const GRASS_HILL_GAP = 12
const GRASS_HERO_REACH = 20
const GRASS_BUG_REACH = 30
const GRASS_PREDATOR_REACH = 26
//
// The small roots of plants nearer the open cave than this are left out.
//
const PLANT_ROOTS_PIT_GAP = 60
const GRASS_FOOT_TOL = 14
const FOREST_FLOOR_SHORE_TRUNK_CLEAR_HALF = 30
const FOREST_EAR_TREE_ROOTS_Z = GROUND_FRONT_Z + 1
const PIT_CAVE_WALL_STONES_Z = FOREST_EAR_TREE_ROOTS_Z + 0.5
const FOREST_EAR_TREE_TRUNK_OVERLAY_Z = GROUND_FRONT_Z + 2
const FOREST_FALL_TWIG_FRONT_Z = FOREST_EAR_TREE_TRUNK_OVERLAY_Z - 0.5
const FOREST_EAR_TREE_BRANCHES_Z = GROUND_FRONT_Z + 3
const FOREST_SPIKY_TOMATO_Z = FOREST_EAR_TREE_BRANCHES_Z + 0.5
//
// The knocked apple falls and lies in front of everything on the ground.
//
const FOREST_FRUIT_Z = FOREST_SPIKY_TOMATO_Z + 0.5
//
// It draws over the big trees' crowns and the fruit, so no foliage hides it.
//
const DREAM_BUBBLE_Z = FOREST_FRUIT_Z + 1
//
// Propeller bud: in front of the trees like the bombs, its roots with the
// bomb trees' under the ground. Its stops, in order: the left big tree's
// branch (PROPELLER_BUD_START_SHARE of the way in from its leafy tip), the
// right big tree's branch (PROPELLER_BUD_BRANCH_SHARE of the way out from
// the trunk), the ground PROPELLER_BUD_BOMB_TREE_GAP px left of the right
// bomb tree, and the lake's island (PROPELLER_BUD_ISLAND_SHARE of the way
// from the eye flower to the island's walkable end), which it leaves once
// the hero rides the centipede within PROPELLER_BUD_ISLAND_REACH px of it
// or steps on the island. Then it flies off PROPELLER_BUD_EXIT_PAST px past
// the world's right edge, PROPELLER_BUD_EXIT_RISE px over the ground.
//
const PROPELLER_BUD_Z = FOREST_SPIKY_TOMATO_Z
const PROPELLER_BUD_ROOTS_Z = FOREST_EAR_TREE_ROOTS_Z
const PROPELLER_BUD_START_SHARE = 0.3
const PROPELLER_BUD_BRANCH_SHARE = 0.4
const PROPELLER_BUD_BOMB_TREE_GAP = 70
const PROPELLER_BUD_ISLAND_SHARE = 1
const PROPELLER_BUD_ISLAND_REACH = 200
const PROPELLER_BUD_EXIT_PAST = 200
const PROPELLER_BUD_EXIT_RISE = 220
const TOMATO_BURST_HERO_SAFE_RADIUS = 100
const TOMATO_BURST_HERO_SAFE_SEC = 3.2
const FOREST_EAR_TREE_COUNT = 2
//
// Right-ground discovery fades into the unknown instead of cutting on a strip.
//
const GROUND_REVEAL_FADE_WIDTH = 220
const GROUND_REVEAL_LOOKAHEAD = 80
const GROUND_DETAIL_LOOKAHEAD = 28
//
// Fine organic specks in the upper topsoil (reference cross-section) — not
// square grit or coarse film-grain blocks.
//
const TOPSOIL_ORGANIC_SPECK_COUNT = 3200
const TOPSOIL_ORGANIC_SEED = 41827
const TOPSOIL_ORGANIC_ALPHA = 0.42
const EARTH_STATIC_BAKE_GRAIN = 0.26
const EARTH_STATIC_BAKE_GRAIN_BLOCK_PX = 2
const SKY_TOP_SAMPLE_INSET = 14
const SKY_TOP_SAMPLE_STEP = 16
const skyTopRgbByK = new WeakMap()
//
// Half the widest ground stone (forest-stones.js) and some.
//
const GROUND_STONE_HALF_W_MAX = 68
//
// Decor mushrooms: pictures from forest-mushrooms.js, this tall (a little
// random); the widest one keeps the trampolines clear.
//
const MUSHROOM_COUNT = 4
const MUSHROOM_SHORE_CLEAR = 110
const MUSHROOM_PICTURE_H_MIN = 22
const MUSHROOM_PICTURE_H_RANGE = 14
const MUSHROOM_CAP_W_MAX = forestMushroomBounds(0, 0, MUSHROOM_PICTURE_H_MIN + MUSHROOM_PICTURE_H_RANGE).x2 * 2
//
// A decor mushroom's base keeps this far off the water flower's clear span,
// so its cap does not hang over the flower or the puddle.
//
const MUSHROOM_FLOWER_CLEAR_PAD = 14
const MUSHROOM_EXTRA_LOWER = 2
const MUSHROOM_Z = 7
//
// Mushroom trampolines — mushroom pictures (forest-tramp-mushroom.js), one
// per trampoline (by the branch, on the ground to the right, in the cave),
// all baked to the same cap height and squashed as the hero lands on them.
//
const TRAMP_SIZE_SCALE = 0.7
const TRAMP_CAP_W = Math.round(56 * TRAMP_SIZE_SCALE)
const TRAMP_W = Math.round(70 * TRAMP_SIZE_SCALE)
const TRAMP_TOTAL_W = TRAMP_W + 4
//
// Sink the trampoline sprite a few px into the ground so it does not float
// (TRAMP_EXTRA_SINK of it lowers the newer pictures' feet into the soil);
// TRAMP_TOTAL_H is then how high its cap's top stands over the ground.
//
const TRAMP_EXTRA_SINK = 2
const TRAMP_SINK_Y = Math.round(2 * TRAMP_SIZE_SCALE) + 2 + TRAMP_EXTRA_SINK
const TRAMP_CAP_TOP_H = TrampMushroom.capHeight(TrampMushroom.TRAMP_MUSHROOM.BRANCH, TRAMP_TOTAL_W)
const TRAMP_TOTAL_H = Math.round(TRAMP_CAP_TOP_H - TRAMP_SINK_Y)
//
// Ground decor keeps this clear of the trampoline mushroom's centre so
// nothing covers its face.
//
const TRAMP_GROUND_CLEAR_HALF = TRAMP_TOTAL_W / 2 + 12
//
// Small decor mushrooms keep the same distance from the trampoline centre —
// wide enough that even the widest cap never overlaps the trampoline face.
//
const TRAMP_MUSHROOM_CLEAR_HALF = TRAMP_TOTAL_W / 2 + MUSHROOM_CAP_W_MAX / 2 + 10
//
// Ground stones keep clear of the trampoline too — even the widest stone
// never covers the mushroom face.
//
const TRAMP_ROCK_CLEAR_HALF = TRAMP_TOTAL_W / 2 + GROUND_STONE_HALF_W_MAX + 10
//
// Launch velocity — noticeably higher than a normal jump, not a separate physics mode
//
const TRAMP_BOOST_MULT = 1.85
const TRAMP_COOLDOWN = 0.4
const TRAMP_RADIUS = Math.round(38 * TRAMP_SIZE_SCALE)
//
// Collider matches the painted cap. Extra side slack used to hold the hero
// in the air beside the mushroom and then drop him through the floor.
//
const TRAMP_CAP_HALF = TRAMP_RADIUS
//
// Hero centre X span where his hitbox still rests on the cap pad — the pad is
// TRAMP_CAP_HALF wide each side, the body overhangs it by its own half-width.
// Bounce / on-cap checks use this so an edge landing launches too.
//
const TRAMP_CAP_STAND_HALF = TRAMP_CAP_HALF + FOREST_HERO_HITBOX_HALF_W
//
// Spawn clearance still steps back from the old wider band.
//
const TRAMP_ADJACENT_X = 22
//
// Invisible solid pad under the cap — top flush with capTopY, no wider than the art.
//
const TRAMP_PAD_W = TRAMP_CAP_HALF * 2
const TRAMP_PAD_H = Math.round(10 * TRAMP_SIZE_SCALE)
//
// Feet below this offset from capTop keep the pad hidden (walk through stem)
//
const TRAMP_PAD_FEET_BELOW = Math.round(20 * TRAMP_SIZE_SCALE)
//
// Horizontal reach for pad placement and fall-through guards
//
const TRAMP_NEAR_X = TRAMP_RADIUS + 80
//
// Anti-tunnel band below the cap when jumping onto the mushroom
//
const TRAMP_SNAP_BELOW = 48
const TRAMP_SQUASH_MAX = TrampMushroom.SQUASH_MAX
//
// Share of its height the picture loses at full squash.
//
const TRAMP_SQUASH_DRAW = TrampMushroom.SQUASH_DRAW
const TRAMP_OFFSET_FROM_L_PLAT = 50
//
// Static branch trampoline — right of the main tree (jump onto the start branch).
//
const BRANCH_TRAMP_OFFSET_X = 125
const BRANCH_TRAMP_BOOST_MULT = 1.68
//
// A stump right of the branch trampoline (forest-stump.js): a plain jump
// lands the hero on its cut, over the centipede's reach. It stands under the
// ground's stones, so under the hero and the centipede too. No big stone,
// decor mushroom, fern or plume of the floor within STUMP_CLEAR_HALF of it.
//
const STUMP_PAST_TRAMP = 115
const STUMP_X = TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X + STUMP_PAST_TRAMP
const STUMP_CLEAR_HALF = 58
const FOREST_STUMP_Z = GROUND_STONE_Z - 0.2
const FOREST_CAMERA_SHAKE_AMP = 5
const FOREST_CAMERA_SHAKE_DURATION = 0.22
const FOREST_BRANCH_JUMP_SHAKE_AMP = 4.5
const FOREST_BRANCH_JUMP_SHAKE_DURATION = 0.2
//
// Second landing on a big tree's branch drops its payload: the apple on the
// left tree, the dry stick onto the centipede's back on the right tree.
//
const FOREST_BRANCH_LANDINGS_TO_DROP = 2
const PREDATOR_LAKE_EDGE_PAD = 28
const PREDATOR_CAVE_MOUTH_PAD = 24
// How far left of the right big (shore) tree's trunk the idle centipede roams
const PREDATOR_ROAM_PAST_TREE_PX = 90
//
// The idle centipede keeps off the bomb trees: its roam strip ends — its
// home is — PREDATOR_BOMB_TREE_CLEAR_PX short of the leftmost one (no
// farther right than the right mushroom). Left to itself it never goes up
// to them; it gets there only hunting the hero or carrying him on its
// stick, and only carrying him it shakes their bombs loose
// (SpikyTomato.onPredatorPass).
//
const PREDATOR_BOMB_TREE_CLEAR_PX = 140
//
// Predator only tracks the hero when feet sit on the same ground band (branch / cave / air are other planes).
//
const FOREST_PREDATOR_HERO_VERTICAL_BAND_PX = 46
//
// Nor on the stump: over its cut, STUMP_HIDE_PAD px past its ends (he stands
// with his middle past an end) and that far into it, it does not see him.
//
const STUMP_HIDE_PAD = 10
//
// Keeps the invisible cap alive briefly after a shaky on-cap read (prevents yank to hide Y).
//
const TRAMP_CAP_PAD_LATCH_SEC = 0.28
//
// Lake. The right edge is trimmed a little so the water ends just before
// the shore rock instead of poking past it.
//
const WATER_RIGHT_TRIM = 10
//
// The lake's right shore (and its rock cluster) is laid out from the left
// tree's trunk foot, this far to the left — independent of how long the
// branch and its platform are.
//
const LAKE_SHORE_ANCHOR_FROM_TRUNK = 384
//
// The open water reaches this far right of that anchor (before the trim).
//
const LAKE_WATER_PAST_ANCHOR = 110
//
// The lake's right bank is undercut like the cave lake's: its water runs on
// this far under an overhang of soil (components/lake.js bankHollow).
//
const LAKE_BANK_HOLLOW_PX = 56
//
// The right bank's footing reaches this far out over the water past the
// bank's lip (the hero's half width and a little: he stands on the lip
// till all of him is past it).
//
const LAKE_BANK_STAND_OVER = 20
const LAKE_Z = 12
//
// Lake layers (see components/lake.js): the bed and the algae under the water
// fill. The sprite key keeps the level's baked lake names.
//
const LAKE_BED_Z = 11.6
const LAKE_ALGAE_Z = 11.7
//
// Over the lake the centipede draws just behind the lake's own layers (the
// bed with its stones and rim, the algae, the island and the water); what
// of it hangs under the water is cut off at the surface (predator.js).
//
const PREDATOR_LAKE_BEHIND_Z = LAKE_BED_Z - 0.1
const LAKE_SPRITE_KEY = 'forest0'
//
// Hair-root clearance around the cave mouth (left / right of the crack zone).
//
const FOREST_UG_CAVE_ROOTLET_CLEAR_L = 32
const FOREST_UG_CAVE_ROOTLET_CLEAR_R = 48
//
// Drowning: default hero sprite hidden; clipped draw shows only above the wave.
//
const DROWN_HERO_DRAW_Z = CFG.visual.zIndex.playerShadow
const FOREST_DROWN_HERO_CLIP_Z = LAKE_Z + 1
//
// The sunk part of a drowning hero is drawn under the see-through water.
//
const FOREST_DROWN_HERO_UNDERWATER_Z = LAKE_Z - 0.1
//
// Blocks every bootstrap yield frame until zone visibility and camera are ready.
//
const FOREST_BOOTSTRAP_CURTAIN_Z = CFG.visual.zIndex.ui + 50
//
// The apple bug draws over the front floor decor and the water fill (it
// hunts by the lake).
//
const BUG_Z = GROUND_FRONT_Z + 1.5
const GRASS_Z = BUG_Z + 0.2
//
// The layers panel (utils/forest-layers.js): the lines it draws in the world
// lie over everything, the hero hidden by it is this see-through; "before
// pit" puts him this far left of the pit's mouth, "lake shore" this far from
// the water.
//
const LAYERS_LINES_Z = CFG.visual.zIndex.ui - 2
const HIDDEN_HERO_OPACITY = 0.35
const SPOT_PIT_GAP = 90
const SPOT_SHORE_GAP = 60
//
// The hero counts as moving (drop hint's move time, gaze glance) once he
// moved more than this (world px) since the last frame.
//
const HERO_STILL_EPS = 0.5
//
// Decor mushrooms lean with the heroine's idle whistle
//
const FOREST_MUSHROOM_WHISTLE_AMP_DEG = 14
const FOREST_MUSHROOM_WHISTLE_SMOOTH = 7
//
// Hero foot offset — matches COLLISION_HEIGHT/2 + COLLISION_OFFSET_Y in hero.js.
//
const SURFACE_DETECT_Y = 38
//
// The hero stands this far under the ground line (his feet sink a little
// into the ground): the floor colliders' top and his ground spots.
//
const HERO_FLOOR_SINK = 2
const HERO_FLOOR_Y = FLOOR_Y + HERO_FLOOR_SINK
//
// Hero pos is above his feet by SURFACE_DETECT_Y; the plant aims at mid-body.
//
const FOREST_EYE_FLOWER_HERO_CENTER_DY = 12
//
// Eye-flower grab ends the level: hand-off into the cave.
//
const FLOWER_GRAB_TRANSITION_FROM = 'lesson-forest.0'
const FLOWER_GRAB_NEXT_LESSON = 'lesson-cave.0'
const KEY_FOREST_COMPLETED = 'forest.completed'
const KEY_LAST_LESSON = 'lastLesson'
const KEY_CAVE_SAFE_SPOT = 'cave.safeSpot'     // Cleared when the flower drops him in: the cave starts where he landed
//
// Slack around a wood surface when deciding "the hero's feet are on wood"
// for the foot-dust guard — wider than the surface detector's own window so
// a single off-by-a-frame sample can never leak a dust puff onto the branch.
//
const WOOD_FOOT_X_PAD = 14
const WOOD_FOOT_Y_PAD_ABOVE = 26
const WOOD_FOOT_Y_PAD_BELOW = 34
//
// A landing on a wooden perch (a tree's branch, the stick on the
// centipede's back) is heard once: no second knock within
// WOOD_LAND_MIN_GAP s of one (the early sound just before the feet touch
// and the one as they do are the same landing), and the hero's own land
// FX stays quiet for WOOD_LAND_FX_COOLDOWN s after it.
//
const WOOD_LAND_MIN_GAP = 0.25
const WOOD_LAND_FX_COOLDOWN = 0.2
//
// Log platform snap: anti-tunnel correction ONLY. Landing and standing are
// pure Kaplay physics — identical to the start branch, which never hovers.
// The snap merely lifts a hero whose feet sank INTO the log body back to
// the top; a hero above the log is always left to gravity.
//
const LOG_SNAP_TOLERANCE = 2
//
// While Kaplay already grounds the hero on a log, ignore shallow foot
// penetration — fighting it every frame caused constant twitch.
//
const LOG_SNAP_STANDING_MAX = 10
const MAIN_GROUND_SINK_RESCUE_MAX = 64 // deeper sinks are real falls (crack, water)
//
// Feet at or below this Y are on the main floor lane — never snap onto the
// cap or keep the invisible pad active while strolling past the stem.
//
const TRAMP_MAIN_LANE_FEET_MIN = FLOOR_Y - LOG_SNAP_STANDING_MAX - 6
//
// Anti-tunnel only when feet are clearly inside the log body. Shallow
// contact (landing / standing) stays pure Kaplay — same as the branch —
// so snap cannot zero jump velocity or cancel the crouch→jump squash.
//
const LOG_SNAP_DEEP_SINK = 14
//
// Horizontal slack beyond the log edges where the snap still applies — the
// hero's collider lets him stand with his centre slightly past the log end.
//
const LOG_SNAP_X_SLACK = 16
//
// How far below the log top the anti-tunnel check still catches the hero.
//
const LOG_SNAP_BELOW = LOG_H + 24
//
// The snap embeds the hero's feet this many px INTO the log top instead of
// placing them exactly on it: the 1 px overlap makes Kaplay resolve the
// contact itself (grounding, velocity zeroing, landing animation) — placing
// the hero exactly on top left him airborne with the jump tuck stuck on.
//
const LOG_SNAP_EMBED = 1
//
// The camera stands this much lower on the hero than his own height at rest
// (more of the ground shows under him): the burrows, which lie under the
// ground line, then fit a low screen, a phone held on its side, whole. As he
// climbs, the camera gives the drop back (it starts rising that much sooner),
// so up on the branches it shows what it always did: the branch with him and
// the ground with the centipede under it.
//
const CAMERA_REST_DROP = 60
//
// Wood logs sit 2 px above the collision top so the hero is not buried in the plank.
//
const WOOD_LOG_SNAP_EMBED = LOG_SNAP_EMBED - 2
//
// After snapping onto a log, lock out a second jump/land crouch briefly
//
const POST_LAND_AIR_LOCK_FOREST = 0.28
//
// Hover watchdog: a hero suspended above a log with zero vertical velocity
// and no ground contact for this many consecutive frames gets pulled down
// onto the log top. Normal jumps never trigger it (velocity is only ~0 for
// a single frame at the apex).
//
const LOG_HOVER_BAND = 30
const LOG_HOVER_FRAMES = 3
//
// Still falling through a jump arc — do not pin / idle-reset mid-air
//
const LOG_SNAP_FALL_VEL = 80
let forestLevel0BootstrapReporter = null
let forestLevel0BootstrapSlice = { start: 38, end: 100 }
let forestLevel0BootstrapPromise = null
let forestLevel0SceneSession = 0
let forestLevel0LiveHeroChar = null
//
// Serial of the running heavy-asset prewarm: bumped by every new prewarm and
// by cancelForestLevel0Prewarm, so a prewarm left behind (Esc during the
// loader, a rebooted engine) stops at its next step instead of baking on.
//
let forestPrewarmSerial = 0
const forestLevel0SceneRegisteredFor = new WeakSet()
//
// Maps scene-bootstrap local 0–100 progress onto the DOM loader bar slice
// reserved for initForestLevel0Scene (prewarm uses 5–38 %).
//
export function setForestLevel0BootstrapReporter(reporter, slice = { start: 38, end: 100 }) {
  forestLevel0BootstrapReporter = reporter
  forestLevel0BootstrapSlice = slice
  forestLevel0BootstrapLocalMax = 0
  setLoaderBarCreepBoost(true)
}
function clearForestLevel0BootstrapReporter() {
  forestLevel0BootstrapReporter = null
  setLoaderBarCreepBoost(false)
}
export function waitForForestLevel0Bootstrap() {
  return forestLevel0BootstrapPromise || Promise.resolve()
}
let forestLevel0BootstrapLocalMax = 0
function reportForestLevel0Bootstrap(localPct) {
  if (!forestLevel0BootstrapReporter) return
  const clamped = Math.min(100, Math.max(0, localPct))
  if (clamped <= forestLevel0BootstrapLocalMax) return
  forestLevel0BootstrapLocalMax = clamped
  const start = forestLevel0BootstrapSlice.start
  const end = forestLevel0BootstrapSlice.end
  const t = forestLevel0BootstrapLocalMax / 100
  forestLevel0BootstrapReporter(start + (end - start) * t)
}
function forestInitStale(session) {
  return session !== forestLevel0SceneSession
}
//
// A prewarm is left behind once cancelled or replaced by a newer one, or
// once its engine is no longer the live one (torn down or swapped).
//
function forestPrewarmStale(k, serial) {
  return serial !== forestPrewarmSerial || getActiveEngine() !== k
}
async function forestBootstrapPause(bootstrap, localPct, session) {
  if (forestInitStale(session)) return true
  bootstrap?.report?.(localPct)
  bootstrap?.yieldStep && await bootstrap.yieldStep()
  bootstrap?.yieldStep && await bootstrap.yieldStep()
  return forestInitStale(session)
}
function beginForestLevel0Scene(k) {
  const session = ++forestLevel0SceneSession
  forestLevel0BootstrapPromise = runForestLevel0SceneInit(k, session)
}
async function runForestLevel0SceneInit(k, session) {
  forestLevel0BootstrapLocalMax = 0
  const bootstrap = forestLevel0BootstrapReporter ? {
    report: reportForestLevel0Bootstrap,
    yieldStep: () => yieldForGpu(1)
  } : null
  try {
    await initForestLevel0Scene(k, bootstrap, session)
    if (!forestInitStale(session)) {
      bootstrap && reportForestLevel0Bootstrap(100)
      setLoaderBarPct(100)
    }
  } finally {
    !forestInitStale(session) && (forestLevel0BootstrapPromise = null)
    !forestInitStale(session) && clearForestLevel0BootstrapReporter()
  }
}
/**
 * Registers the FOREST section level 0 scene.
 * @param {Object} k - Kaplay instance
 */
export function sceneForestLevel0(k) {
  if (forestLevel0SceneRegisteredFor.has(k)) return
  forestLevel0SceneRegisteredFor.add(k)
  k.scene('lesson-forest.0', () => {
    beginForestLevel0Scene(k)
  })
}
/**
 * Stops a running prewarmForestLevel0HeavyAssets at its next step (the
 * transition into the forest was left, e.g. by Esc under the loader). The
 * loader's bootstrap reporter is dropped too unless the level's own
 * bootstrap already runs on it.
 */
export function cancelForestLevel0Prewarm() {
  forestPrewarmSerial++
  forestLevel0BootstrapPromise || clearForestLevel0BootstrapReporter()
}
/**
 * Bakes tree + parallax sprites during the menu→Forest transition (single
 * DOM loader). Stops early once cancelled (cancelForestLevel0Prewarm), once
 * another prewarm starts or once `k` is no longer the live engine.
 * @param {Object} k - Kaplay instance
 * @param {Function} [onProgress] - 0–100 bake progress
 * @returns {Promise<boolean>} True when every bake is done, false when stopped early
 */
export async function prewarmForestLevel0HeavyAssets(k, onProgress) {
  const serial = ++forestPrewarmSerial
  recomputeForestScreenLayout(k)
  onProgress?.(5)
  await yieldForGpu(1)
  if (forestPrewarmStale(k, serial)) return false
  await Promise.all([loadForestPlants(), loadForestMushrooms(), TrampMushroom.load(), DreamBubble.load(DREAM_BUBBLE_URL), StartBubble.load(), CaveAtlas.load(), CavePeek.load(), WaterFlower.load(k), AppleBug.load(k), PropellerBud.load(k)])
  if (forestPrewarmStale(k, serial)) return false
  await bakeLeftTree(k, LEFT_TREE_FOOT, LEFT_TREE_CLEAR_SPANS)
  if (forestPrewarmStale(k, serial)) return false
  await loadForestStones()
  if (forestPrewarmStale(k, serial)) return false
  onProgress?.(42)
  await yieldForGpu(1)
  if (forestPrewarmStale(k, serial)) return false
  onProgress?.(55)
  //
  // Every onProgress() above is followed by a yield before the next heavy
  // synchronous bake — without it, the DOM never gets a chance to actually
  // paint the updated percentage before the main thread blocks again, so
  // the bar visually sits frozen at the previous number for the whole bake
  // instead of advancing smoothly.
  //
  await yieldForGpu(1)
  if (forestPrewarmStale(k, serial)) return false
  if (!forestParallaxSpritesPrewarmed(k)) {
    await buildParallaxSprites(k, forestUndergroundSpec(k), async (done, total) => {
      onProgress?.(55 + Math.round(23 * done / total))
      await yieldForGpu(1)
    }, () => forestPrewarmStale(k, serial))
  }
  if (forestPrewarmStale(k, serial)) return false
  onProgress?.(78)
  await yieldForGpu(1)
  if (forestPrewarmStale(k, serial)) return false
  //
  // Hero frames bake here so the spawn never hitches the main thread.
  //
  Hero.loadHeroSprites(k)
  onProgress?.(90)
  await yieldForGpu(1)
  if (forestPrewarmStale(k, serial)) return false
  onProgress?.(100)
  return true
}
//
// Builds lesson-forest.0 — tree segments, parallax, decor and gameplay hooks.
//
async function initForestLevel0Scene(k, bootstrap, session) {
    if (forestInitStale(session)) return
    if (await forestBootstrapPause(bootstrap, 2, session)) return
    recomputeForestScreenLayout(k)
    const bootstrapCurtain = createForestBootstrapCurtain(k)
    set('lastLesson', 'lesson-forest.0')
    set('lastSection', 'forest')
    CanvasBackdrop.applyCanvasBackdrop(k, OUTER_BG_HEX)
    k.onSceneLeave(() => CanvasBackdrop.clearCanvasBackdrop(k))
    k.setGravity(CFG.game.gravity)
    const sound = Sound.create()
    Sound.startAudioContext(sound)
    sound._k = k
    const deathSound = CaveSound.createDry(sound)
    const birdsMusic = createForestBirdsLoopAudio()
    bindForestBirdsLoopAudio(birdsMusic)
    const stopForestLoopAudio = () => {
      leaveForestBirdsLoopAudio()
      Sound.stopPropellerHum(sound)
      Sound.stopForestPredatorHiss(sound)
      CaveSound.stop(deathSound)
    }
    const zones = loadForestZones()
    if (await forestBootstrapPause(bootstrap, 6, session)) return
    //
    // Draw callbacks on decor/tramps read zones._sceneRef before inst exists
    // (async bootstrap yields to the engine between setup steps).
    //
    zones._sceneRef = { k, zones }
    //
    // The left big tree is a picture (forest-left-tree.js); its start branch
    // and the hangs its watered apples grow on sit at fixed places on it.
    //
    await Promise.all([loadForestPlants(), loadForestMushrooms(), TrampMushroom.load(), DreamBubble.load(DREAM_BUBBLE_URL), StartBubble.load(), CaveAtlas.load(), CavePeek.load(), WaterFlower.load(k), AppleBug.load(k), PropellerBud.load(k)])
    if (forestInitStale(session)) return
    const leftTree = await bakeLeftTree(k, LEFT_TREE_FOOT, LEFT_TREE_CLEAR_SPANS)
    if (forestInitStale(session)) return
    const treeData = { horizBranch: leftTreeBranch(LEFT_TREE_FOOT) }
    const treeFruitAnchorCfg = buildForestTreeFruitAnchorCfg()
    const treeApples = leftTree ? createForestTreeApples(leftTreeApples(LEFT_TREE_FOOT), leftTree.apple) : null
    if (await forestBootstrapPause(bootstrap, 14, session)) return
    //
    // The underground decor spec is baked into the combined static earth band.
    //
    if (!forestParallaxSpritesPrewarmed(k)) {
      await loadForestStones()
      if (forestInitStale(session)) return
      await buildParallaxSprites(k, forestUndergroundSpec(k), async (done, total) => {
        const pct = 15 + Math.round(6 * (done - 1) / Math.max(1, total - 1))
        await forestBootstrapPause(bootstrap, pct, session)
      }, () => forestInitStale(session))
      if (forestInitStale(session)) return
    }
    if (await forestBootstrapPause(bootstrap, 20, session)) return
    if (await forestBootstrapPause(bootstrap, 24, session)) return
    //
    // Left big tree: the tree above ground on the ground line, plants over
    // the seam at its foot (none if the picture failed to load). Its roots
    // go into the merged earth sprite (mergeForestEarth).
    //
    const treeObj = leftTree && k.add([
      k.sprite(leftTree.crown.sprite),
      k.pos(leftTree.crown.x, leftTree.crown.y),
      k.z(CFG.visual.zIndex.platforms - 2)
    ])
    const plantSway = PlantSway.create(k)
    leftTree && createForestLeftTreeGreens(k, plantSway, leftTree.plants)
    const floorBounds = createLevelBounds(k)
    if (await forestBootstrapPause(bootstrap, 27, session)) return
    const floorPlat = floorBounds.floor
    createRoundedCorners(k)
    const { horizBranch } = treeData
    //
    // Platform top aligns with physY — the visible branch walk surface
    //
    const branchPlatBundle = createForestHorizBranchPlatforms(k, horizBranch, 'startBranch', BRANCH_PLAT_COLLISION_DROP_Y)
    const branchPlat = branchPlatBundle.plats[0]
    const branchPlatHome = branchPlatBundle.homes[0]
    const branchPlatY = branchPlatHome.y
    const branchTrampX = TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X
    const rightZoneBaseXEarly = TREE_X + RIGHT_PLAT_OFFSET_X + RIGHT_ZONE_SHIFT_X
    const trampXEarly = rightZoneBaseXEarly + LOG_W + TRAMP_OFFSET_FROM_L_PLAT
    const earTreeSpots = buildForestEarTreeSpots({ branchTrampX, trampX: trampXEarly })
    //
    // Right mushroom trampoline's X — computed early (same reason as
    // rightZoneBaseX above) so the spawn-clearance check right after can see
    // it; createMushroomTrampoline() reuses this same value further below.
    //
    const trampX = trampXEarly
    let heroSpawnY = HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED
    const forestFirstStartGroundSpawnX = computeForestFirstStartGroundSpawnX({
      branchTrampX,
      trampX,
      branchTrampVisible: isBranchTrampolineVisible(zones),
      trampVisible: isRightTrampolineVisible(zones)
    })
    const respawnNearTree = get(KEY_RESPAWN_NEAR_TREE, false)
    respawnNearTree && set(KEY_RESPAWN_NEAR_TREE, false)
    const lastSpawnMode = get(KEY_LAST_SPAWN_MODE, null)
    const lastSpawnX = get(KEY_LAST_SPAWN_X, null)
    const lastSpawnY = get(KEY_LAST_SPAWN_Y, null)
    //
    // Default start: on the ground between the left mushroom and the stump. A saved pose (ground, branch, tree, cave) from
    // a menu exit or reload is restored as is.
    //
    let heroSpawnX = forestFirstStartGroundSpawnX
    const groundSpawnY = heroSpawnY
    const hasSavedPose = !respawnNearTree && lastSpawnX != null && lastSpawnY != null && lastSpawnMode
    if (hasSavedPose) {
      heroSpawnX = lastSpawnX
      heroSpawnY = lastSpawnY
    }
    //
    // A ground-mode pose saved in the air over a mushroom (left mid-bounce)
    // would drop the hero onto its cap and bounce him for ever: it is put
    // down on the ground (and pulled clear of the cap below).
    //
    const overTrampoline = hasSavedPose && lastSpawnMode === SPAWN_MODE_GROUND && nudgeForestHeroSpawnAwayFromTrampolines({
      spawnX: heroSpawnX,
      spawnOnBranch: false,
      branchTrampX,
      trampX,
      branchTrampVisible: isBranchTrampolineVisible(zones),
      trampVisible: isRightTrampolineVisible(zones)
    }) !== heroSpawnX
    overTrampoline && (heroSpawnY = groundSpawnY)
    const spawnElevated = hasSavedPose && lastSpawnMode !== SPAWN_MODE_CAVE &&
      heroSpawnY + SURFACE_DETECT_Y < FLOOR_Y - LOG_SNAP_STANDING_MAX
    const wasInCaveSpawn = lastSpawnMode === SPAWN_MODE_CAVE
    const holdHeroOnSpawn = spawnElevated || wasInCaveSpawn
    //
    // A saved/derived ground spawn landing right on a mushroom's bounce cap
    // (branch tramp near the tree, or the far right tramp) would launch the
    // hero into the air the instant the level loads — pull it clear to
    // whichever side is closer.
    //
    lastSpawnMode !== SPAWN_MODE_CAVE && hasSavedPose && !spawnElevated &&
      (heroSpawnX = nudgeForestHeroSpawnAwayFromTrampolines({
        spawnX: heroSpawnX,
        spawnOnBranch: false,
        branchTrampX,
        trampX,
        branchTrampVisible: isBranchTrampolineVisible(zones),
        trampVisible: isRightTrampolineVisible(zones)
      }))
    //
    // Forest SFX and birds.mp3 from the first frame (see syncForestWorldBirdsVolume).
    //
    sound._forestSfxMuted = false
    sound.forestSfxGain && (sound.forestSfxGain.gain.value = 1)
    k.onSceneLeave(() => {
      Sound.stopAmbient(sound)
      k.setCamScale(1)
    })
    if (forestInitStale(session)) return
    destroyStrayForestHeroBody(k)
    const forestHeroCreateCfg = {
      type: Hero.HEROES.HERO,
      controllable: true,
      sfx: sound,
      footFx: false,
      stepSoundScene: 'lesson-forest.0',
      suppressFootprints: true,
      airAnimDuringFlicker: true,
      runDuringFlicker: true,
      suppressDust: true,
      //
      // No idle humming until the level's late-game beats — keeps the early
      // world quiet while the hero learns to see.
      //
      idleVocalization: null,
      idleNotePostBake: applyForestGameplaySharpBake,
      dozes: true
    }
    const heroInst = Hero.create({
      k,
      x: heroSpawnX,
      y: heroSpawnY,
      ...forestHeroCreateCfg
    })
    //
    // Forest level: no particle assembly on spawn (first visit or reload).
    //
    Hero.spawn(heroInst)
    holdHeroOnSpawn && holdForestHeroForElevatedSpawn(heroInst)
    forestLevel0LiveHeroChar = heroInst.character
    //
    // The camera keeps the height it has for the hero on the ground and only
    // rises once he climbs above the start branch.
    //
    const camera = ForestCamera.create({
      k,
      playX: LEFT_MARGIN,
      playY: TOP_MARGIN,
      playW: GAME_W,
      playH: GAME_H,
      filmPassLeft: EDGE_EARTH_W - EDGE_EARTH_CAM_SPARE,
      rest: {
        restY: HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED + CAMERA_REST_DROP,
        riseY: branchPlatBundle.startBranch.y - SURFACE_DETECT_Y + LOG_SNAP_EMBED + CAMERA_REST_DROP
      },
      groundY: FLOOR_Y
    })
    snapForestCameraToHero(camera, heroInst)
    if (await forestBootstrapPause(bootstrap, 29, session)) return
    if (await forestBootstrapPause(bootstrap, 30, session)) return
    if (await forestBootstrapPause(bootstrap, 36, session)) return
    //
    // footFx stays off (no dust) but run-step sounds still route through forest
    // ground/wood detection via sound._forestSurface.
    //
    bindForestHeroFootSounds(heroInst, sound)
    branchPlatBundle.plats.forEach(plat => tagWoodPlatform(plat, sound))
    tagGroundPlatform(floorPlat, sound)
    floorBounds.postCaveFloor && tagGroundPlatform(floorBounds.postCaveFloor, sound)
    const waterX2 = forestLakeWaterX2()
    const trampBundle = createMushroomTrampoline(k, trampX, FLOOR_Y, zones, {
      drawZ: CFG.visual.zIndex.player + 1,
      mushroom: TrampMushroom.TRAMP_MUSHROOM.RIGHT
    })
    const branchTrampBundle = createMushroomTrampoline(k, branchTrampX, FLOOR_Y, zones, {
      gateBranchTramp: true,
      drawZ: CFG.visual.zIndex.platforms + 2,
      mushroom: TrampMushroom.TRAMP_MUSHROOM.BRANCH
    })
    if (await forestBootstrapPause(bootstrap, 44, session)) return
    const lakeX1 = LEFT_MARGIN
    const lakeX2 = forestLakeOpenEndX()
    //
    // Rocks and mushrooms bake one or two canvases per instance (dozens of
    // decor pieces total). Registering them all into one shared atlas (built
    // right after both are placed) means every decor sprite on screen shares
    // a single texture bind instead of each piece forcing its own
    // bindTexture/useProgram GPU state change.
    //
    await loadForestStones()
    if (forestInitStale(session)) return
    const decorAtlas = createCanvasAtlasBuilder(FOREST_DECOR_ATLAS)
    //
    // The ground line under the hero's feet: low pieces lying on the ground
    // (stones, mushrooms, the floor's rim) are laid into it as they are made.
    //
    const groundLine = ForestGroundLine.create(HERO_FLOOR_Y)
    const rockObjs = createForestRocks(k, decorAtlas, computeForestPredatorPatrolBounds(lakeX2), forestAnchorFruitGroundClearSpan(treeFruitAnchorCfg), groundLine)
    const mushObjs = createForestMushrooms(k, lakeX1, lakeX2, trampX, branchTrampX, decorAtlas, groundLine)
    decorAtlas.build(k)
    if (await forestBootstrapPause(bootstrap, 54, session)) return
    const predatorPatrolBounds = computeForestPredatorPatrolBounds(lakeX2)
    const bombTreeXs = earTreeSpots.map(spot => spot.x)
    const predator = Predator.create({
      k,
      x: predatorHomeX(trampX, bombTreeXs),
      homeX: predatorHomeX(trampX, bombTreeXs),
      roamLeftX: predatorRoamLeftX(trampX),
      dir: -1,
      minX: predatorPatrolBounds.minX,
      maxX: predatorPatrolBounds.maxX,
      groundAt: () => FLOOR_Y - PREDATOR_GROUND_CLEARANCE,
      hero: heroInst,
      zones,
      sfx: sound,
      water: { x1: lakeX1, x2: lakeX2, surfaceY: WATER_SURFACE_Y },
      lakeBehindZ: PREDATOR_LAKE_BEHIND_Z,
      feastZ: FOREST_FRUIT_Z + 0.1,
      //
      // A left flight swims for the lake's far end; the eye flower's island
      // stops it first, the snout right against the island's slope.
      //
      fleeLeftX: lakeX1,
      frontSpan: {
        x1: LEFT_TREE_FOOT.x - LEFT_TREE_ROOT_HALF,
        x2: LEFT_TREE_FOOT.x + LEFT_TREE_ROOT_HALF,
        z: PREDATOR_LEFT_TREE_FRONT_Z
      }
    })
    if (zones.predatorAwake) {
      isForestSpawnTooCloseToPredator(predator, heroSpawnX, heroSpawnY) &&
        heroInst.character?.pos &&
        (heroInst.character.pos.x = resolveForestPredatorRespawnX(
          heroSpawnX,
          heroSpawnY,
          predator
        ))
    }
    if (await forestBootstrapPause(bootstrap, 62, session)) return
    const waterLayer = createWater(k, lakeX1, waterX2, zones)
    if (await forestBootstrapPause(bootstrap, 72, session)) return
    if (await forestBootstrapPause(bootstrap, 74, session)) return
    initTouchInput(k)
    TouchControls.create(k)
    const goldRgb = getRGB(k, FOREST_GOLD_HEX)
    const levelIndicator = createForestLevelIndicator(k)
    LevelIndicator.bindEyeHudLookAtHero(levelIndicator, heroInst)
    LevelIndicator.revealLifeHud(levelIndicator)
    set(KEY_LIFE_SHOWN, true)
    if (await forestBootstrapPause(bootstrap, 76, session)) return
    if (await forestBootstrapPause(bootstrap, 78, session)) return
    if (await forestBootstrapPause(bootstrap, 80, session)) return
    if (await forestBootstrapPause(bootstrap, 82, session)) return
    trampBundle.state.homeX = trampX
    trampBundle.state.x = trampX
    trampBundle.state.hasLegs = false
    trampBundle.state.walkDir = 0
    //
    // Thin solid pad under the right mushroom cap (bounce collider).
    //
    const trampPad = k.add([
      k.rect(TRAMP_PAD_W, TRAMP_PAD_H),
      k.pos(-500, PLATFORM_HIDE_Y),
      k.anchor('center'),
      k.area(),
      k.body({ isStatic: true }),
      k.opacity(0),
      CFG.game.platformName
    ])
    const branchTrampPad = k.add([
      k.rect(TRAMP_PAD_W, TRAMP_PAD_H),
      k.pos(-500, PLATFORM_HIDE_Y),
      k.anchor('center'),
      k.area(),
      k.body({ isStatic: true }),
      k.opacity(0),
      CFG.game.platformName
    ])
    if (await forestBootstrapPause(bootstrap, 84, session)) return
    if (await forestBootstrapPause(bootstrap, 86, session)) return
    const inst = {
      k,
      camera,
      sound,
      birdsMusic,
      heroInst,
      groundLine,
      zones,
      treeObj,
      treeData,
      treeStripEndX: WORLD_W - RIGHT_MARGIN - 20,
      wallObjs: floorBounds.walls,
      rockObjs,
      mushObjs,
      predator,
      bombTreeXs,
      touchDeathHandled: false,
      touchDeathCount: 0,
      predatorDeathCount: 0,
      touchDeathGraceUntil: 0,
      respawnGraceUntil: 0,
      earView: { left: 0, top: 0, right: 0, bottom: 0 },
      touchDeathRespawnWait: null,
      forestHeroCreateCfg,
      heroSpawnNudge: {
        branchTrampX,
        trampX
      },
      waterLayer,
      pitCaveHeroForeground: false,
      pitCaveTrampWasAboveCap: false,
      leftDecorFade: zones.groundDecorLeft ? 1 : 0,
      trampBundle,
      branchTrampBundle,
      trampPad,
      branchTrampPad,
      branchTrampBounceAir: false,
      branchJumpBehind: false,
      trampBounceAir: false,
      trampState: trampBundle.state,
      branchTrampState: branchTrampBundle.state,
      lakeX1,
      lakeX2,
      waterX2,
      lastHeroX: heroSpawnX,
      heroSpawnX,
      forestFirstStartGroundSpawnX,
      logHoverFrames: 0,
      wasGrounded: false,
      leftWoodPerchByAir: true,
      woodLandAt: -Infinity,
      expectBranchWoodLandSound: false,
      wasHeroRunning: false,
      drowning: false,
      forestDrownHeroClipLock: false,
      deathHandled: false,
      wasOnStartBranch: false,
      drownFromStartBranch: false,
      drownFromX: null,
      drownToX: null,
      drownSinkFromY: null,
      drownSinkEndY: null,
      levelIndicator,
      goldRgb,
      //
      // Thought bubble with the controls (introLock: it is on screen).
      //
      startBubble: StartBubble.create({ k, heroInst, z: DREAM_BUBBLE_Z }),
      dreamBubble: DreamBubble.create({ k, heroInst, z: DREAM_BUBBLE_Z, url: DREAM_BUBBLE_URL, section: DREAM_SECTION }),
      pendingForestIntro: false,
      introBubbleDelay: 0,
      introLock: false,
      introBubbleOnComplete: null,
      cancelIntroInput: null,
      startBranch: branchPlatBundle.startBranch,
      branchPlat,
      branchPlatHome,
      branchPlatSegs: branchPlatBundle,
      midges: createForestMidges(k, FLOOR_Y, WORLD_W, { treeX: TREE_X, lakeX2, trampX: branchTrampX }),
      pit: null,
      woodSurfaces: [
        { x1: horizBranch.x1, x2: horizBranch.x2, y: branchPlatY, h: HORIZ_PLATFORM_H }
      ],
      treeFruitSpots: [],
      treeApples,
      appleSpan: spanOfApples(leftTreeApples(LEFT_TREE_FOOT)),
      treeFruitAnchorCfg,
      branchTrampX,
      _startBranchLandingCount: 0,
      heroSettledAfterSpawn: false
    }
    inst.plantSway = plantSway
    predator.levelInst = inst
    heroInst.onPlayLandSound = h => onForestHeroLandSound(inst, h)
    predator.carryLift = () => forestPredatorCarryLift(inst)
    predator.canHuntHero = () => forestPredatorCanHuntHero(inst)
    predator.surfaceRay = (x, fromY, depth) => ForestGroundLine.raycast(groundLine, x, fromY, depth)
    inst.predatorHunts = get(KEY_PREDATOR_HUNTS, false)
    inst.fruitLayer = mountForestTreeFruitLayer(k, inst, FOREST_FRUIT_Z)
    inst.treeX = TREE_X
    inst.trunkExcludeHalf = TRUNK_EXCLUDE_HALF
    inst.floorY = FLOOR_Y
    const flowerSeen = get(KEY_FLOWER_SEEN, false)
    inst.waterFlower = WaterFlower.create({
      k,
      x: WATER_FLOWER_X,
      y: LEFT_TREE_FOOT.y,
      z: WATER_FLOWER_Z,
      waterZ: WATER_FLOWER_SPILT_Z,
      rootZ: LAKE_ALGAE_Z,
      sfx: sound,
      startDelay: flowerSeen ? 0 : FOREST_CFG.waterFlower.startDelay,
      rootArea: { x1: LEFT_TREE_FOOT.x - LEFT_TREE_ROOT_HALF, x2: LEFT_TREE_FOOT.x + LEFT_TREE_ROOT_HALF },
      onSoilWatered: () => waterForestTreeApples(inst)
    })
    flowerSeen || set(KEY_FLOWER_SEEN, true)
    inst.appleBug = AppleBug.create({
      k,
      holeX: BUG_HOLE_X,
      groundY: FLOOR_Y,
      groundLine,
      lakeX2,
      treeX: TREE_X,
      levelInst: inst,
      midges: inst.midges,
      flower: inst.waterFlower,
      predator,
      fieldTrampX: branchTrampX,
      tunnelZ: BUG_TUNNEL_Z,
      z: BUG_Z
    })
    inst.dropHint = DropHint.create({ bug: inst.appleBug })
    inst.eyeFlower = EyeFlower.create({
      k,
      x: EyeFlower.islandWorldX(lakeX1),
      waterY: WATER_SURFACE_Y,
      lakeX1,
      lakeX2,
      reachTriggerX: TREE_X,
      sway: plantSway,
      getHeroPos: () => forestEyeFlowerHeroPos(inst),
      isVisible: () => isForestEyeFlowerVisible(inst),
      getView: () => forestCameraViewXRange(k, inst, 0)
    })
    tagGroundPlatform(inst.eyeFlower.collider, sound)
    createGroundDecorAtlasLayers(k, inst, rockObjs, mushObjs)
    createForestHorizFallTwigLayer(k, inst)
    await Clouds.loadForestClouds()
    if (forestInitStale(session)) return
    createForestCloudLayer(k, inst, Clouds.create({ k, x1: LEFT_MARGIN, x2: WORLD_W - RIGHT_MARGIN, topY: TOP_MARGIN + FOREST_CLOUD_TOP_GAP }))
    if (await forestBootstrapPause(bootstrap, 87, session)) return
    zones._lakeX1 = lakeX1
    zones._lakeX2 = lakeX2
    zones._groundStripEndX = WORLD_W - RIGHT_MARGIN - 20
    if (await forestBootstrapPause(bootstrap, 89, session)) return
    applyZoneVisibility(inst)
    revealWaterZone(inst)
    maybeStartForestCameraIntro(inst)
    updateForestCamera(inst)
    updatePlayfieldBorderColors(inst)
    inst.zones._sceneRef = inst
    if (await forestBootstrapPause(bootstrap, 91, session)) return
    inst.pit = createForestPit({
      k,
      floorY: FLOOR_Y,
      screenW: WORLD_W,
      heroInst,
      sound,
      levelIndicator,
      heroBodyColor: HERO_BODY_COLOR,
      groundColor: GROUND_DARK
    })
    inst.pit.sceneRef = inst
    prewarmForestPit(k, inst.pit)
    applyForestCaveSpawnResume(inst, heroSpawnX, heroSpawnY, wasInCaveSpawn)
    setupForestPitCaveTrampoline(inst)
    inst.footParticles = ForestFootParticles.create({ k })
    inst.deathFlies = DeathFireflies.create({ k, z: DEATH_FIREFLY_Z })
    inst.bittenHero = BittenHero.create(k)
    inst.deathSound = deathSound
    k.add([k.z(BITTEN_HERO_Z), { draw: () => drawForestBittenHero(inst) }])
    inst.flowerGrab = FlowerGrab.create({
      k,
      flower: inst.eyeFlower,
      heroInst,
      earthBottomY: PLAYFIELD_EARTH_BOTTOM_Y,
      footParticles: inst.footParticles,
      camera,
      sound,
      onFinished: finishForestFlowerGrab
    })
    const chainBuoyWoodBands = buildForestChainBuoyWoodBands({
      horizBranch: treeData.horizBranch
    })
    const chainBuoySpots = buildForestChainBuoySpots(
      inst.lakeX1,
      inst.lakeX2,
      chainBuoyWoodBands,
      earTreeSpots,
      trampX,
      branchTrampX
    )
    inst.chainBuoys = ChainBuoy.create({
      k,
      spots: chainBuoySpots,
      woodPlatformBands: chainBuoyWoodBands,
      platformXMargin: FOREST_CHAIN_BUOY_PLATFORM_X_MARGIN,
      earthBottomY: PLAYFIELD_EARTH_BOTTOM_Y,
      rootSpan: forestChainBuoyRootSpan(inst.lakeX2)
    })
    ChainBuoy.prewarm(inst.chainBuoys)
    const shoreTreeLayout = ShoreTree.buildForestShoreTreeLayout(chainBuoySpots, FLOOR_Y)
    await ShoreTree.loadForestShoreTree()
    if (forestInitStale(session)) return
    inst.shoreTree = shoreTreeLayout ? ShoreTree.create({ k, layout: shoreTreeLayout, sway: plantSway }) : null
    const shoreBranch = inst.shoreTree?.treeData?.horizBranch
    if (shoreBranch) {
      const shorePlatBundle = createForestHorizBranchPlatforms(
        k, shoreBranch, 'shoreBranch', BRANCH_PLAT_COLLISION_DROP_Y, SHORE_BRANCH_PLAT_HIDE_X, SHORE_BRANCH_PLAT_HIDE_Y
      )
      inst.shoreBranchPlat = shorePlatBundle.plats[0]
      inst.shoreBranchPlatSegs = shorePlatBundle
      inst.shoreBranchPlatHome = {
        x: shoreBranch.x1,
        y: shorePlatBundle.homes[0].y,
        x2: shoreBranch.x2,
        homes: shorePlatBundle.homes
      }
      inst.shoreFallTwigs = HorizFallTwig.create({
        k,
        branchX1: shoreBranch.x1,
        branchX2: shoreBranch.x2,
        branchY: shorePlatBundle.homes[0].y,
        look: ShoreTree.fallTwigLook(inst.shoreTree, HorizFallTwig.HORIZ_FALL_TWIG_STICK_LEN)
      })
      inst.shoreFallTwigs.onCycleReset = () => {
        inst._shoreBranchLandingCount = 0
      }
      inst._shoreBranchTunnelArmed = true
    }
    const chainEyePads = ChainEyeTramp.createPads(k)
    inst.chainEyeTramp = {
      ...chainEyePads,
      ...ChainEyeTramp.createChainEyeTrampStates()
    }
    inst.chainEyeBounceAir = null
    await BombTree.loadForestBombTrees()
    if (forestInitStale(session)) return
    inst.earTrees = BombTree.create({ k, spots: earTreeSpots, sway: plantSway })
    inst.spikyTomatoes = SpikyTomato.create({
      k,
      earTrees: inst.earTrees,
      particles: inst.footParticles,
      sfx: sound,
      groundY: FLOOR_Y,
      onExplode: (x, y) => onForestTomatoExplode(inst, x, y)
    })
    inst.heroGaze = createForestHeroGaze(inst)
    inst.propellerBud = createForestPropellerBud(inst)
    inst.budCine = inst.propellerBud ? BudCine.create({ bud: inst.propellerBud }) : null
    createForestChainBuoyLayer(k, zones)
    createForestEarTreeLayer(k, inst)
    createForestShoreTreeLayer(k, inst)
    createForestStump(k, inst)
    const forestFloorBlockers = buildForestFloorBlockers(trampX, branchTrampX, chainBuoySpots, shoreTreeLayout, earTreeSpots, treeFruitAnchorCfg)
    const caveLeftX = getForestCaveMouthFloorLeftX(getCrackZone(WORLD_W, FLOOR_Y))
    await ForestFloor.loadForestFloorHill()
    if (forestInitStale(session)) return
    inst.forestFloor = ForestFloor.create({
      k,
      floorY: FLOOR_Y,
      xMin: TREE_X + TRUNK_EXCLUDE_HALF,
      xMax: WORLD_W - RIGHT_MARGIN,
      hillX2: WORLD_W,
      rimSpans: [{ x1: inst.lakeX2, x2: caveLeftX }],
      isSpotFree: (x, halfW) => isForestFloorSpotFree(inst, forestFloorBlockers, x, halfW),
      accentXs: earTreeSpots.map(spot => spot.x),
      sway: plantSway,
      getOpacity: () => 1,
      backZ: FOREST_FLOOR_BACK_Z,
      frontZ: FOREST_FLOOR_FRONT_Z
    })
    ForestFloor.addToGroundLine(inst.forestFloor, groundLine)
    Hero.setSurfaceRay(heroInst, ForestGroundLine.raycast.bind(null, groundLine))
    inst.grass = ForestGrass.create({
      k,
      x1: TREE_X + TRUNK_EXCLUDE_HALF,
      x2: inst.forestFloor.hill.x1 - GRASS_HILL_GAP,
      isSpotFree: (x, halfW) => isForestFloorSpotFree(inst, forestFloorBlockers, x, halfW),
      baseY: x => ForestGroundLine.surfaceY(groundLine, x, FLOOR_Y)
    })
    createForestGrassLayer(k, inst)
    ChainBuoy.clearRoots(inst.chainBuoys, forestTreeRootLayers(inst, leftTree), forestUndergroundSpec(k))
    inst.earth = mergeForestEarth(inst, leftTree)
    leftTree && !inst.earth?.merged.has(leftTree.roots.sprite) && k.add([
      k.sprite(leftTree.roots.sprite),
      k.pos(leftTree.roots.x, leftTree.roots.y),
      k.z(CFG.visual.zIndex.platforms - 2)
    ])
    if (await forestBootstrapPause(bootstrap, 93, session)) return
    syncForestAtmosphereZones(inst)
    inst.midges.worldLife = 1
    inst.pendingForestIntro = !get(KEY_INTRO_SHOWN, false)
    applyZoneVisibility(inst)
    inst.layers = Layers.create(forestLayersCfg(inst))
    inst.stopLayersTap = Layers.onToggleTap(() => toggleForestLayers(inst))
    showForestLayers(inst)
    k.add([k.z(LAYERS_LINES_Z), { draw() { Layers.onDraw(inst.layers) } }])
    restoreForestLevelState(inst)
    get(KEY_RESPAWN_GRACE, false) && startForestRespawnGrace(inst)
    spawnElevated && releaseForestHeroOnElevatedSpawn(inst, heroSpawnY)
    bindForestUnloadPersist(inst)
    Hero.suppressIdleVocalization()
    ensureForestBirdsBackgroundPlaying(inst)
    inst._forestBirdsBootstrapKick = true
    registerForestNativeTeardown(() => {
      forestLevel0LiveHeroChar = null
      closeForestLayers(inst)
      inst.cancelIntroInput?.()
      unbindForestUnloadPersist(inst)
      persistForestOnLeave(inst)
      stopForestLoopAudio()
    })
    const backToMenuCancel = bindBackToMenuKeys(k, () => {
      goToMenuAfterAssets(k)
    })
    k.onSceneLeave(() => {
      backToMenuCancel.cancel()
      closeForestLayers(inst)
      inst.cancelIntroInput?.()
      inst.touchDeathRespawnWait?.cancel?.()
      inst.touchDeathRespawnWait = null
      unbindForestUnloadPersist(inst)
      persistForestOnLeave(inst)
      stopForestLoopAudio()
    })
    if (await forestBootstrapPause(bootstrap, 95, session)) return
    if (forestInitStale(session)) return
    ensureForestPitDrawLayer(inst)
    if (await forestBootstrapPause(bootstrap, 96, session)) return
    k.onDraw(() => onDraw(inst))
    k.onUpdate(() => onUpdate(inst))
    registerForestTrampolineLateBounce(inst)
    if (await forestBootstrapPause(bootstrap, 97, session)) return
    createPlayfieldFrameOverlay(k, inst)
    //
    // Drowning — clipped hero blit (no extra water geometry on screen).
    //
    k.add([
      k.z(FOREST_DROWN_HERO_CLIP_Z),
      {
        draw() {
          drawForestDrownHeroClipped(inst)
        }
      }
    ])
    k.add([
      k.z(FOREST_DROWN_HERO_UNDERWATER_Z),
      {
        draw() {
          drawForestDrownHeroUnderwater(inst)
        }
      }
    ])
    //
    // Pit cave — hero blit after world decor (onDraw runs before the object tree).
    //
    k.add([
      k.z(PIT_CAVE_HERO_FOREGROUND_Z),
      {
        draw() {
          drawForestPitCaveHeroForeground(inst)
        }
      }
    ])
    k.add([
      k.z(PIT_CAVE_WALL_STONES_Z),
      {
        draw() {
          inst.pit && drawForestPitCaveRocksOverEarthBand(inst)
        }
      }
    ])
    k.add([
      k.z(PIT_CAVE_FRONT_STONES_Z),
      {
        draw() {
          inst.pit && drawForestPitCaveFrontStones(k, inst.pit)
        }
      }
    ])
    if (await forestBootstrapPause(bootstrap, 100, session)) return
    //
    // The whole level shows at once: the curtain goes only now that every
    // layer, the level's draw and its update (the lake's water moves with
    // it) have run under it.
    //
    destroyForestBootstrapCurtain(bootstrapCurtain)
    //
    // The run / jump buttons show once the whole level is built.
    //
    TouchControls.setVisible(true)
    //
    // The level bakes one picture from the cave's art (its glimpse of the
    // cave under the pit); once its first frames are through, what that
    // art is baked from goes.
    //
    k.wait(CAVE_BAKE_INPUTS_HOLD, CaveScene.releaseBakeInputs)
}
//
// Fixed overlay drawn on top of every world layer so nothing bleeds into the
// void round the playfield (on a screen larger than it) or past its rounded
// corners.
//
function createPlayfieldFrameOverlay(k, inst) {
  k.add([
    k.pos(0, 0),
    k.z(CFG.visual.zIndex.ui - 1),
    {
      fixed: true,
      draw() {
        drawPlayfieldTopBar(inst)
      }
    }
  ])
  k.add([
    k.pos(0, 0),
    k.z(CFG.visual.zIndex.ui + 25),
    {
      fixed: true,
      draw() {
        drawPlayfieldSideChrome(inst)
      }
    }
  ])
  k.add([
    k.pos(0, 0),
    k.z(PLAYFIELD_BOTTOM_CORNER_Z),
    {
      fixed: true,
      draw() {
        drawPlayfieldBottomCornerOverlay(inst)
      }
    }
  ])
}
//
// Shows the controls bubble once the opening delay has passed, and marks it
// shown as soon as the bubble is gone (timer or walk-away fallback).
//
function updateForestIntroBubble(inst, dt) {
  if (inst.pendingForestIntro) {
    inst.introBubbleDelay += dt
    if (inst.introBubbleDelay < CAMERA_INTRO_BUBBLE_DELAY) return
    inst.pendingForestIntro = false
    inst.introBubbleDelay = 0
    startForestIntro(inst)
  }
  inst.introLock && !StartBubble.isActive(inst.startBubble) && inst.introBubbleOnComplete?.()
}
//
// Plays the controls bubble until the player dismisses it (key, click,
// timer, or walking away). Its key and pointer handlers are page-wide:
// they are dropped on leaving the scene too (inst.cancelIntroInput), or
// through them the whole level stayed in memory.
//
function startForestIntro(inst) {
  if (get(KEY_INTRO_SHOWN, false) || isTouchDevice() || !StartBubble.show(inst.startBubble)) return
  inst.introLock = true
  const introCancels = []
  const cancelIntroInput = () => {
    introCancels.forEach(h => h.cancel())
    introCancels.length = 0
  }
  inst.cancelIntroInput = cancelIntroInput
  inst.introBubbleOnComplete = () => {
    cancelIntroInput()
    inst.introLock && finishForestIntro(inst)
  }
  //
  // Space / Enter or click dismisses and unlocks (timer still works as fallback).
  //
  const advance = (key) => {
    INTRO_ADVANCE_KEY_NAMES.includes(key) && advanceForestIntro(inst, { cancel: cancelIntroInput })
  }
  introCancels.push(bindStartGameKeys(inst.k, advance))
  introCancels.push(bindPointerActivate(inst.k, () => {
    if (!inst.introLock) return false
    advance(INTRO_ADVANCE_KEY_NAMES[0])
    return true
  }))
}
//
// One key press bursts the bubble immediately.
//
function advanceForestIntro(inst, introHandlers) {
  introHandlers.cancel()
  if (!inst.introLock) return
  StartBubble.dismiss(inst.startBubble)
  finishForestIntro(inst)
}
//
// Closes the controls bubble for good; it never shows again.
//
function finishForestIntro(inst) {
  set(KEY_INTRO_SHOWN, true)
  inst.introLock = false
  inst.introBubbleOnComplete = null
}
//
// The whole world is open from the first frame: colour, big tree, lake,
// both shores, every mushroom and the awake crawler.
//
function loadForestZones() {
  return {
    predatorAwake: true,
    groundDecorRight: true,
    groundDecorLeft: true,
    groundRightStripMax: GROUND_RIGHT_STRIP_COUNT - 1,
    branchTrampBounceLive: true,
    rightTrampRevealed: true,
    rightTrampBounceLive: true,
    water: false,
    waterDiscovered: true,
    branchTrampRevealed: true
  }
}
//
// Persists forest storage keys before scene leave or native engine teardown.
// Leaving through the island flower (to the cave) keeps the world as it was
// — the stick on the centipede's back, Valera's stop, the apples — so a
// return to the forest goes on from there; the hero comes back on the last
// solid ground he stood on (never the hole he was dragged down, so without
// such a pose his spawn is left as it was).
//
function persistForestOnLeave(inst) {
  persistForestLevelState(inst)
  if (FlowerGrab.isActive(inst.flowerGrab) && !inst.safeHeroPose) return
  persistForestLastSpawn(inst)
}
//
// World state that survives a reload: branch / bomb-tree landing counts, the
// apples grown on the left tree, the knocked apple on the ground, the
// stick on the centipede's back and the propeller bud's stop (read back
// when the bud is made).
//
function persistForestLevelState(inst) {
  set(KEY_LEVEL_STATE, {
    startBranchLandings: inst._startBranchLandingCount ?? 0,
    shoreBranchLandings: inst._shoreBranchLandingCount ?? 0,
    tomatoHits: inst.spikyTomatoes ? SpikyTomato.getHits(inst.spikyTomatoes) : [],
    treeApples: getForestTreeAppleCount(inst),
    fallenApple: getFallenAnchorFruit(inst, FLOOR_Y),
    twigOnPredator: HorizFallTwig.isTwigOnPredator(inst.shoreFallTwigs),
    propellerBudStop: inst.propellerBud ? PropellerBud.stopIndex(inst.propellerBud) : inst.propellerBudSavedStop ?? 0
  })
}
//
// Puts the saved world state back once every object it touches exists.
//
function restoreForestLevelState(inst) {
  const state = get(KEY_LEVEL_STATE, null)
  if (!state) return
  inst._startBranchLandingCount = state.startBranchLandings ?? 0
  inst._shoreBranchLandingCount = state.shoreBranchLandings ?? 0
  inst.spikyTomatoes && SpikyTomato.restoreHits(inst.spikyTomatoes, state.tomatoHits)
  restoreForestTreeApples(inst, state.treeApples ?? 0)
  state.fallenApple && restoreFallenAnchorFruit(inst, state.fallenApple.x, state.fallenApple.floorY)
  state.twigOnPredator && inst.zones?.predatorAwake &&
    HorizFallTwig.restoreTwigOnPredator(inst.shoreFallTwigs, inst.predator)
}
//
// A closed window or reload skips scene leave, so the same save runs on unload.
//
function bindForestUnloadPersist(inst) {
  inst.unloadPersist = persistForestOnLeave.bind(null, inst)
  window.addEventListener('pagehide', inst.unloadPersist)
  window.addEventListener('beforeunload', inst.unloadPersist)
}
//
// Drops the unload save once this level instance is gone.
//
function unbindForestUnloadPersist(inst) {
  if (!inst.unloadPersist) return
  window.removeEventListener('pagehide', inst.unloadPersist)
  window.removeEventListener('beforeunload', inst.unloadPersist)
  inst.unloadPersist = null
}
//
// Last pose where a reload may put the hero back: on solid ground, not on the
// centipede's stick, not in the lake, not on the flower island and not on a
// stalk-eye's cap (he is grounded there for the one frame before its bounce;
// put back there he was bounced on it again and again from the level's start).
//
function trackForestSafeHeroPose(inst, char, heroX, footY, grounded) {
  if (!grounded || isInWaterZone(inst, heroX, footY)) return
  if (HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char)) return
  //
  // Landing on the stick he stands on its collider a frame before he is its
  // rider: that frame's pose (the centipede's back, wherever it then was)
  // was kept as the place to come back to.
  //
  if (HorizFallTwig.isHeroOnStick(inst.shoreFallTwigs, char)) return
  if (ChainEyeTramp.isHeroOnPad(inst.chainEyeTramp, char)) return
  if (EyeFlower.isOnIsland(inst.eyeFlower, heroX, footY)) return
  if (inst.predator && Predator.overlapsHeroHitbox(inst.predator, heroX, footY)) return
  inst.safeHeroPose ??= { x: heroX, y: char.pos.y }
  inst.safeHeroPose.x = heroX
  inst.safeHeroPose.y = char.pos.y
}
//
// True while the hero stands inside the open pit cave (collapsed mouth).
//
function isHeroInsideForestPitCave(inst, heroX, heroY, footY = heroY + SURFACE_DETECT_Y) {
  const pit = inst.pit
  if (pit?.zone && pit.collapsed) {
    const { leftX, rightX } = getForestPitEarthBandMouthCutoutForPit(pit)
    const { innerX, innerW } = getForestPitFloorCollider(pit.zone)
    const minX = Math.min(leftX + 6, innerX + 6)
    const maxX = Math.max(rightX - 6, innerX + innerW - 6)
    if (heroX < minX || heroX > maxX) return false
    //
    // Walking on the outdoor lip left of the mouth is not “inside” — only past
    // the drop or airborne within the mouth column counts.
    //
    if (footY <= pit.floorY + PIT_CAVE_APPROACH_GROUND_FEET) return false
    const halfH = Hero.HERO_BAKE_SPRITE_SIZE * 0.5
    const topY = heroY - halfH
    return topY >= pit.floorY - PIT_CAVE_AIR_ABOVE_LIP
  }
  return isHeroInForestCaveVolume(heroX, footY)
}
//
// Keeps the in-pit-cave flag (camera follow) aligned with the hero pose,
// including mid-air jumps in the pit.
//
function syncForestPitCaveFlag(inst) {
  const char = inst.heroInst?.character
  if (!char?.pos) {
    inst._inForestPitCave = false
    return
  }
  const footY = char.pos.y + SURFACE_DETECT_Y
  inst._inForestPitCave = isHeroInsideForestPitCave(inst, char.pos.x, char.pos.y, footY)
}
//
// Crack-mouth volume before the pit inst exists (spawn persist on teardown).
//
function isHeroInForestCaveVolume(heroX, footY, floorY = FLOOR_Y, screenW = WORLD_W) {
  const zone = getCrackZone(screenW, floorY)
  if (heroX < zone.x1 + 8 || heroX > zone.x2 - 8) return false
  return footY >= floorY - 6
}
//
// Restores a saved cave pose after the pit collider is ready, and lets the
// hero held over the not yet built pit floor feel gravity again from rest.
//
function applyForestCaveSpawnResume(inst, heroSpawnX, heroSpawnY, wasInCave) {
  if (!wasInCave) return
  const ch = inst.heroInst?.character
  if (!ch?.exists?.()) return
  ch.pos.x = heroSpawnX
  ch.pos.y = inst.pit?.collapsed ? getForestPitHeroStandY(inst.pit) : heroSpawnY
  ch.vel && (ch.vel.x = 0, ch.vel.y = 0)
  ch.gravityScale = 1
  snapForestCameraToHero(inst.camera, inst.heroInst, true)
}
//
// Tree branches, other raised platforms and the cave's floor are built later
// in the bootstrap, so a hero saved up there (or in the cave) would fall
// during loading frames — through the cave's floor's place into the void.
// He hangs in place without gravity until they exist.
//
function holdForestHeroForElevatedSpawn(heroInst) {
  const char = heroInst?.character
  if (!char) return
  char.gravityScale = 0
  char.vel && (char.vel.x = 0, char.vel.y = 0)
}
//
// Every platform exists now: put the hero back on the saved spot and let
// gravity settle him onto it.
//
function releaseForestHeroOnElevatedSpawn(inst, heroSpawnY) {
  const char = inst.heroInst?.character
  if (!char?.exists?.()) return
  syncShoreBranchPlatform(inst)
  char.pos.y = heroSpawnY
  char.vel && (char.vel.x = 0, char.vel.y = 0)
  char.gravityScale = 1
  snapForestCameraToHero(inst.camera, inst.heroInst)
}
//
// Remembers whether the hero was on the start branch or the ground so the
// next visit can resume at the same place (menu exit or level reload).
//
function persistForestLastSpawn(inst) {
  if (inst.drowning || inst.deathHandled || inst.touchDeathHandled) return
  const char = inst.heroInst?.character
  const pose = inst.safeHeroPose ?? (char?.pos ? { x: char.pos.x, y: airborneSpawnY(inst, char) } : null)
  pose && writeForestLastSpawnKeys(inst, pose.x, pose.y)
}
//
// Where a hero left in the air over the ground (mid-jump, mid-bounce on a
// mushroom) is to come back: on the ground under him, not in the air.
//
function airborneSpawnY(inst, char) {
  const airborne = !(char.isGrounded?.() ?? true) || isOnTrampolineCap(inst, char, inst.trampState) || isOnTrampolineCap(inst, char, inst.branchTrampState)
  const overGround = char.pos.y + SURFACE_DETECT_Y < FLOOR_Y
  return airborne && overGround ? HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED : char.pos.y
}
//
// Stores spawn pose for the next reload (menu exit, death, or scene leave).
//
function writeForestLastSpawnKeys(inst, heroX, heroY) {
  const footY = heroY + SURFACE_DETECT_Y
  set(KEY_LAST_SPAWN_X, heroX)
  set(KEY_LAST_SPAWN_Y, heroY)
  const inCave = isHeroInsideForestPitCave(inst, heroX, heroY, footY) ||
    isHeroInForestCaveVolume(heroX, footY)
  if (inCave) {
    set(KEY_LAST_SPAWN_MODE, SPAWN_MODE_CAVE)
    return
  }
  if (isHeroOverStartBranchX(inst, heroX) &&
    footY <= inst.startBranch.y + LOG_SNAP_STANDING_MAX) {
    set(KEY_LAST_SPAWN_MODE, SPAWN_MODE_BRANCH)
    return
  }
  set(KEY_LAST_SPAWN_MODE, SPAWN_MODE_GROUND)
}
//
// Death reload: same pose as at the kill, then bootstrap nudges clear hazards.
//
function persistForestDeathSpawn(inst, deathX, deathY) {
  set(KEY_RESPAWN_NEAR_TREE, false)
  writeForestLastSpawnKeys(inst, deathX, deathY)
}
//
// Creates the forest HUD — the life eye, tucked into the playfield's
// top-right corner.
//
function createForestLevelIndicator(k) {
  return LevelIndicator.create({
    k,
    lifeHudPlayfieldRightX: PLAYFIELD_SCREEN.x2 - FOREST_EYE_HUD_INSET,
    lifeHudPlayfieldTopY: (PLAYFIELD_ROUNDED ? PLAYFIELD_SCREEN.y1 : 0) + FOREST_EYE_HUD_INSET
  })
}
//
// HTML5 loop for birds.mp3 — Kaplay k.play().stop() does not reliably restart
// the same asset after lesson-forest.0 reloads.
//
function ensureForestBirdsPlaybackRate(audio) {
  if (!audio) return
  audio.playbackRate = FOREST_BIRDS_PLAYBACK_RATE
  audio.defaultPlaybackRate = FOREST_BIRDS_PLAYBACK_RATE
  if ('preservesPitch' in audio) {
    audio.preservesPitch = true
  }
}
function createForestBirdsLoopAudio() {
  const audio = forestBirdsAudio ?? new Audio(versioned(FOREST_BIRDS_AUDIO_SRC))
  forestBirdsAudio || audio.addEventListener('playing', onForestBirdsPlaying)
  forestBirdsAudio = audio
  audio._forestBirdsStopped = false
  audio.muted = false
  audio.loop = true
  audio.preload = 'auto'
  audio.volume = 0
  audio.currentTime = 0
  ensureForestBirdsPlaybackRate(audio)
  return audio
}
//
// Stops the loop (the level left or started again: the same element is
// taken up anew, see forestBirdsAudio): paused, muted and silent in its
// chain — on a phone a play() asked just before can come through after
// the pause, and the birds then sang on in the menu and in the next level;
// a stopped loop that starts anyway is paused again at once
// (onForestBirdsPlaying).
//
function stopForestBirdsLoopAudio(audio) {
  if (!audio) return
  audio._forestBirdsStopped = true
  audio.loop = false
  audio.muted = true
  audio.pause()
  audio._forestBirdsChain?.gain.gain.setValueAtTime(0, audio._forestBirdsChain.gain.context.currentTime)
}
function onForestBirdsPlaying(event) {
  event.target._forestBirdsStopped && event.target.pause()
}
//
// Asks the loop to play (it is paused: not started yet, or refused so
// far) — never a stopped one, and not again within
// FOREST_BIRDS_PLAY_RETRY_MS of the last asking.
//
function playForestBirdsLoop(audio) {
  const now = performance.now()
  if (!audio.paused || audio._forestBirdsStopped || now < (audio._forestBirdsRetryAt ?? 0)) return
  audio._forestBirdsRetryAt = now + FOREST_BIRDS_PLAY_RETRY_MS
  audio.play().catch(ignoreForestBirdsAudioError)
}
function bindForestBirdsLoopAudio(audio) {
  forestBirdsLoopHandle && forestBirdsLoopHandle !== audio && stopForestBirdsLoopAudio(forestBirdsLoopHandle)
  forestBirdsLoopHandle = audio
}
function leaveForestBirdsLoopAudio() {
  stopForestBirdsLoopAudio(forestBirdsLoopHandle)
  forestBirdsLoopHandle = null
}
function setForestBirdsLoopVolume(audio, volume) {
  if (!audio) return
  ensureForestBirdsPlaybackRate(audio)
  const vol = Math.max(0, Math.min(1, volume))
  audio.volume = vol
  vol >= 0.001 && playForestBirdsLoop(audio)
}
//
// Web Audio chain for birds — volume on gain (not the element) so muffling works.
//
function ensureForestBirdsWebAudio(inst, audio) {
  if (!audio || audio._forestBirdsChain) return audio?._forestBirdsChain
  const ctx = inst?.sound?.audioContext
  //
  // createMediaElementSource detaches the element from the default output —
  // only wire the graph once the procedural context is running or birds stay
  // silent while suspended (common on level load before the first gesture).
  //
  if (!ctx || ctx.state !== 'running') return null
  try {
    const source = ctx.createMediaElementSource(audio)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = FOREST_BIRDS_COLOR_LOWPASS_HZ
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    audio._forestBirdsChain = { filter, gain }
    audio.volume = 1
    return audio._forestBirdsChain
  } catch {
    return null
  }
}
//
// Snaps birds.mp3 to its full volume (reload).
//
function ensureForestBirdsBackgroundPlaying(inst) {
  syncForestWorldBirdsVolume(inst)
}
//
// Emits the same continuous background ambience the menu scene plays while
// hovering an anti-hero (Sound.startAmbient's drone + noise pad) near still-
// hidden discovery spots. Only the horizontal distance to the nearest spot's
// centre matters: within FOREST_PROXIMITY_SOUND_RADIUS px to either side the
// current grows into a steady stream the closer the hero walks to the centre
// X (as every sound of the level fades with its distance: Hearing.fade),
// and fades back to silence outside that band. Branch and right mushroom
// pads stay silent.
//
function updateForestProximitySound(inst, char) {
  if (inst.drowning || inst.sound?._forestSfxMuted || !char?.pos) {
    Sound.stopAmbient(inst.sound)
    return
  }
  const targetXs = []
  if (!inst.pit?.collapsed) {
    const cave = getCrackZone(WORLD_W, FLOOR_Y)
    appendForestProximityTarget(targetXs, (cave.x1 + cave.x2) * 0.5)
  }
  if (!targetXs.length) {
    Sound.stopAmbient(inst.sound)
    return
  }
  const nearestX = targetXs.reduce((best, targetX) => (Math.abs(char.pos.x - targetX) < Math.abs(char.pos.x - best) ? targetX : best))
  const nearestDistance = Math.abs(char.pos.x - nearestX)
  if (nearestDistance >= FOREST_PROXIMITY_SOUND_RADIUS) {
    Sound.stopAmbient(inst.sound)
    return
  }
  const proximity = Hearing.fade(1 - nearestDistance / FOREST_PROXIMITY_SOUND_RADIUS)
  !Sound.isAmbientPlaying(inst.sound) && Sound.startAmbient(inst.sound)
  Sound.setAmbientVolume(inst.sound, FOREST_PROXIMITY_SOUND_MAX_VOLUME * proximity, nearestX)
}
//
// Adds a valid hidden discovery point's centre X to the proximity-sound
// target list.
//
function appendForestProximityTarget(targetXs, x) {
  x != null && targetXs.push(x)
}
//
// Full dry birds mix. Until the shared AudioContext runs, the bare element
// plays unfiltered so the start is never silent; the filtered chain takes
// over once it resumes.
//
function syncForestWorldBirdsVolume(inst) {
  const birds = inst.birdsMusic
  if (!birds || birds._forestBirdsStopped) return
  const targetVol = CFG.audio.backgroundMusic.birds
  const ctx = inst.sound?.audioContext
  Sound.wakeAudioContext(ctx)
  const chain = ensureForestBirdsWebAudio(inst, birds)
  ensureForestBirdsPlaybackRate(birds)
  if (!chain) {
    setForestBirdsLoopVolume(birds, targetVol)
    return
  }
  chain.filter.frequency.value = FOREST_BIRDS_COLOR_LOWPASS_HZ
  chain.gain.gain.value = targetVol
  birds.volume = 1
  playForestBirdsLoop(birds)
}
//
// Autoplay rejections are retried by a later frame's sync.
//
function ignoreForestBirdsAudioError() {}
function applyZoneVisibility(inst) {
  const z = inst.zones
  const leftGroundOpen = z.groundDecorLeft
  const showsMushrooms = shows(inst, Layers.LAYER.MUSHROOMS)
  inst.trampBundle.drawLayer.hidden = !isRightTrampolineVisible(z)
  inst.branchTrampBundle.drawLayer.hidden = !isBranchTrampolineVisible(z)
  syncPitCaveTrampolineDrawLayer(inst)
  inst.rockObjs.forEach(o => {
    const wxRock = o._decorWorldX ?? o._homeX ?? 0
    if (isForestOpenPitMouthWorldX(inst.pit, wxRock)) {
      setDecorObjVisible(o, false)
      return
    }
    const rightOp = forestRightDecorOpacity(inst, o)
    setDecorObjVisible(o, rightOp > 0.04, rightOp)
  })
  inst.mushObjs.forEach(o => {
    const wx = o._decorWorldX ?? o._homeX ?? 0
    if (isForestOpenPitMouthWorldX(inst.pit, wx)) {
      setDecorObjVisible(o, false)
      return
    }
    const inLake = z._lakeX1 != null && z._lakeX2 != null && wx >= z._lakeX1 && wx <= z._lakeX2
    if (o._side === 'left') {
      setDecorObjVisible(o, showsMushrooms && leftGroundOpen && !inLake, inst.leftDecorFade ?? 1)
      return
    }
    const rightOp = forestRightDecorOpacity(inst, o)
    setDecorObjVisible(o, showsMushrooms && rightOp > 0.04 && !inLake, rightOp)
  })
  inst.waterLayer && (inst.waterLayer.hidden = !z.water)
  rebuildWoodSurfaces(inst)
  syncForestMidgeDrawColor(inst)
  syncForestPredatorVisibility(inst)
}
//
// Shows or hides a floor decor sprite — moves off-screen when hidden so nothing
// peeks into the viewport before the zone is revealed.
//
function setDecorObjVisible(obj, visible, opacity = 1) {
  const show = visible && opacity > 0.04
  obj.hidden = !show
  const x = show && obj._homeX != null ? obj._homeX : obj.pos.x
  const y = obj._homeY == null ? obj.pos.y : (show ? obj._homeY : PLATFORM_HIDE_Y)
  //
  // moveTo, not a pos.x / pos.y write: only it marks Kaplay's cached
  // transform stale. An in-place write once a frame has drawn the decor
  // hidden left it drawn off-screen for good (entering from the menu).
  //
  obj.moveTo(x, y)
  obj.opacity = show ? opacity : 1
}
//
// Stalk-eye colours — the island eye-flower's berry look, tree-root ink below.
//
function forestChainBuoyColors(k) {
  return { ...forestEyeBerryColors(k), root: forestEarTreeRootKaplayRgb(k) }
}
//
// Root tone of the eye-berry stalks (the level's tree roots).
//
function forestEarTreeRootKaplayRgb(k) {
  const c = forestRgb(FOREST_PAL.treeColor.root)
  return k.rgb(c.r, c.g, c.b)
}
//
// World-layer draw hooks for the chain-buoy and ear-tree decor — created
// once in bootstrap, colors resolved live each frame from the current mode.
//
function createForestChainBuoyLayer(k, zones) {
  return k.add([
    k.z(FOREST_CHAIN_BUOY_Z),
    {
      draw() {
        const sc = zones._sceneRef
        if (!sc?.chainBuoys || !shows(sc, Layers.LAYER.STALK_EYES)) return
        const c = forestChainBuoyColors(k)
        ChainBuoy.onDraw(sc.chainBuoys, c, forestCameraViewXRange(k, sc, FOREST_DECOR_CULL_MARGIN))
      }
    }
  ])
}
//
// The shore branch is created parked off-screen; pin it to its home each frame.
//
function syncShoreBranchPlatform(inst) {
  const bundle = inst.shoreBranchPlatSegs
  if (bundle?.plats?.length) {
    bundle.plats.forEach((plat, i) => {
      const home = bundle.homes[i]
      if (!plat || !home) return
      plat.pos.x = home.x
      plat.pos.y = home.y
    })
    return
  }
  const plat = inst.shoreBranchPlat
  const home = inst.shoreBranchPlatHome
  if (!plat || !home) return
  plat.pos.x = home.x
  plat.pos.y = home.y
}
//
// The stick on the centipede's back draws under the hero; the hanging,
// falling and lying twigs behind the right big tree but over everything
// on the ground, so they always show.
//
//
// Clouds drift over the parallax forest (drawn in the scene's onDraw, before
// every object) and behind the level's big trees.
//
function createForestCloudLayer(k, inst, clouds) {
  k.add([k.z(FOREST_CLOUD_Z), { draw() { shows(inst, Layers.LAYER.BACKDROP) && Clouds.onDraw(clouds) } }])
}
function createForestGrassLayer(k, inst) {
  k.add([
    k.z(GRASS_Z),
    {
      draw() {
        const view = forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN)
        PlantSway.drawFront(inst.plantSway, view)
        shows(inst, Layers.LAYER.GRASS) && ForestGrass.onDraw(inst.grass, view)
      }
    }
  ])
}
//
// The greens over the seam at the left tree's foot.
//
function createForestLeftTreeGreens(k, sway, plants) {
  const greens = PlantSway.addFootPlants(sway, plants, LEFT_TREE_FOOT.x, LEFT_TREE_FOOT.y)
  k.add([
    k.z(CFG.visual.zIndex.platforms - LEFT_TREE_PLANTS_Z_BELOW),
    { draw() { PlantSway.drawRow(greens) } }
  ])
}
//
// Reports the hero, the apple bug and the centipede's segments that are on
// the ground to the grass (in a fixed order, so it can tell their speeds),
// then lets it and every other plant on the ground swing.
//
function tickForestGrass(inst, dt) {
  const grass = inst.grass
  if (!grass) return
  ForestGrass.beginMovers(grass)
  const char = inst.heroInst?.character
  const footY = (char?.pos?.y ?? 0) + SURFACE_DETECT_Y
  const heroOnFloor = char?.pos && (footY >= FLOOR_Y - GRASS_FOOT_TOL || EyeFlower.isOnIsland(inst.eyeFlower, char.pos.x, footY))
  ForestGrass.addMover(grass, char?.pos?.x ?? 0, heroOnFloor ? GRASS_HERO_REACH : 0)
  const bug = inst.appleBug
  ForestGrass.addMover(grass, bug?.x ?? 0, AppleBug.isOnSurface(bug) && shows(inst, Layers.LAYER.APPLE_BUG) ? GRASS_BUG_REACH : 0)
  const predator = inst.predator
  !predator?.obj?.hidden && predator?.segments.forEach(seg => ForestGrass.addMover(grass, seg.x, GRASS_PREDATOR_REACH))
  const view = forestCameraViewXRange(grass.k, inst, FOREST_DECOR_CULL_MARGIN)
  ForestGrass.onUpdate(grass, dt, view)
  PlantSway.onUpdate(inst.plantSway, grass.movers, grass.moverCount, dt, view)
  for (let i = 0; i < grass.moverCount; i++) WaterFlower.onBrushed(inst.waterFlower, grass.movers[i], dt)
}
function createForestHorizFallTwigLayer(k, inst) {
  inst.predatorStickLayer = k.add([
    k.z(HorizFallTwig.HORIZ_FALL_TWIG_DRAW_Z),
    {
      draw() {
        inst.shoreFallTwigs && HorizFallTwig.onDraw(inst.shoreFallTwigs, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN), true)
      }
    }
  ])
  k.add([
    k.z(FOREST_FALL_TWIG_FRONT_Z),
    {
      draw() {
        inst.shoreFallTwigs && HorizFallTwig.onDraw(inst.shoreFallTwigs, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
      }
    }
  ])
}
//
// Shore horizontal branch: camera shake on jump, dry twigs drop on 2nd landing.
// Landings while the stick is down or regrowing do not count.
//
function tickForestShoreBranchTwigs(inst, char, hero, grounded, justLanded) {
  if (!inst?.shoreFallTwigs) return
  const onShore = isHeroOnShoreBranch(inst, char)
  const jumpStarted = inst._shoreBranchGrounded && onShore && !grounded &&
    (hero?.jumpPhase === 'jumping' || (char?.vel?.y ?? 0) < -60)
  jumpStarted && triggerForestBranchLandingShake(inst)
  if (justLanded && grounded && onShore) {
    triggerForestBranchLandingShake(inst)
    const twigs = inst.shoreFallTwigs
    HorizFallTwig.shakeHorizFallTwigs(twigs)
    if (!twigs.dropped && !twigs.regrowing) {
      inst._shoreBranchLandingCount = (inst._shoreBranchLandingCount || 0) + 1
      inst._shoreBranchLandingCount >= FOREST_BRANCH_LANDINGS_TO_DROP &&
        HorizFallTwig.dropHorizFallTwigs(twigs)
      twigs.dropped && (inst._shoreBranchLandingCount = 0)
    }
  }
  inst._shoreBranchGrounded = onShore && grounded
}
//
// True when the hero stands on the shore tree's horizontal branch platform.
//
function isHeroOnShoreBranch(inst, char) {
  const home = inst.shoreBranchPlatHome
  if (!home || !char?.pos) return false
  const bundle = inst.shoreBranchPlatSegs
  const plats = bundle?.plats ?? (inst.shoreBranchPlat ? [inst.shoreBranchPlat] : [])
  const cur = char.curPlatform?.()
  if (cur && plats.some(plat => plat === cur && plat.pos.y > SHORE_BRANCH_PLAT_HIDE_Y + 1)) return true
  const footY = char.pos.y + SURFACE_DETECT_Y
  const homes = home.homes ?? bundle?.homes ?? [home]
  return homes.some(seg => {
    const x2 = seg.x2 ?? seg.x
    return char.pos.x >= seg.x && char.pos.x <= x2 &&
      footY >= seg.y - 8 && footY <= seg.y + LOG_SNAP_STANDING_MAX + 6
  })
}
//
// Ground spans the forest-floor plants must leave clear: trunks, both
// trampolines, stalk eyes and ear-trees (the hero needs to read all of them),
// the apple's landing strip and the water flower with its puddle.
//
function buildForestFloorBlockers(trampX, branchTrampX, buoySpots, shoreTreeLayout, earTreeSpots, treeFruitAnchorCfg) {
  const blockers = [
    { x: TREE_X, half: TRUNK_EXCLUDE_HALF },
    { x: trampX, half: TRAMP_MUSHROOM_CLEAR_HALF },
    { x: branchTrampX, half: TRAMP_MUSHROOM_CLEAR_HALF },
    { x: STUMP_X, half: STUMP_CLEAR_HALF },
    ...(buoySpots ?? []).map(s => ({ x: s.x, half: FOREST_FLOOR_STALK_EYE_CLEAR_HALF })),
    ...(earTreeSpots ?? []).map(s => ({ x: s.x, half: EAR_TREE_TRUNK_CLEAR_HALF }))
  ]
  treeFruitAnchorCfg && blockers.push(forestAnchorFruitForestFloorBlocker(treeFruitAnchorCfg))
  LEFT_TREE_CLEAR_SPANS.forEach(span => blockers.push(spanBlocker(span)))
  shoreTreeLayout && blockers.push({ x: shoreTreeLayout.x, half: FOREST_FLOOR_SHORE_TRUNK_CLEAR_HALF })
  return blockers
}
//
// Fern / plume patches and hill plants skip the anchor-apple landing strip.
//
function forestAnchorFruitForestFloorBlocker(cfg) {
  return spanBlocker(forestAnchorFruitGroundClearSpan(cfg))
}
function spanBlocker(span) {
  return { x: (span.x1 + span.x2) * 0.5, half: (span.x2 - span.x1) * 0.5 }
}
function isForestFloorSpotFree(inst, blockers, x, halfW) {
  const x1 = x - halfW
  const x2 = x + halfW
  if (x2 >= inst.lakeX1 && x1 <= inst.lakeX2) return false
  if (isCrackDecorExcluded(x1, WORLD_W) || isCrackDecorExcluded(x2, WORLD_W)) return false
  return blockers.every(b => x2 < b.x - b.half || x1 > b.x + b.half)
}
function createForestShoreTreeLayer(k, inst) {
  k.add([
    k.z(FOREST_EAR_TREE_TRUNK_OVERLAY_Z),
    {
      draw() {
        inst.shoreTree && ShoreTree.onDraw(inst.shoreTree, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
      }
    }
  ])
}
//
// The stump by the left mushroom: behind the centipede and the hero, a
// one-way pad on its cut as on the start branch, its knock a wooden one —
// a wooden perch, its landing heard as a branch's (isHeroOnForestWoodPerch).
//
function createForestStump(k, inst) {
  const cut = Stump.create({ k, x: STUMP_X, floorY: FLOOR_Y, sway: inst.plantSway, z: FOREST_STUMP_Z })
  if (!cut) return
  const bundle = createForestHorizBranchPlatforms(k, { x1: cut.x1, x2: cut.x2, physY: cut.y }, 'stump', BRANCH_PLAT_COLLISION_DROP_Y)
  bundle.plats.forEach(plat => tagWoodPlatform(plat, inst.sound))
  inst.stumpPlats = bundle.plats
  inst.stumpSurface = { x1: cut.x1, x2: cut.x2, y: bundle.homes[0].y, h: HORIZ_PLATFORM_H }
  inst.woodSurfaces.push(inst.stumpSurface)
  inst.shoreFallTwigs?.perches.push(inst.stumpSurface)
}
function createForestEarTreeLayer(k, inst) {
  k.add([
    k.z(FOREST_EAR_TREE_ROOTS_Z),
    {
      draw() {
        inst.earTrees && BombTree.onDrawRoots(inst.earTrees, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
      }
    }
  ])
  k.add([
    k.z(FOREST_EAR_TREE_Z),
    {
      draw() {
        inst.earTrees && BombTree.onDrawTrees(inst.earTrees, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
      }
    }
  ])
  //
  // Above the trees — the fork must stay hidden behind the bomb sitting in it.
  //
  k.add([
    k.z(FOREST_SPIKY_TOMATO_Z),
    {
      draw() {
        inst.spikyTomatoes && shows(inst, Layers.LAYER.BOMBS) && SpikyTomato.onDraw(inst.spikyTomatoes, 1)
      }
    }
  ])
}
//
// Rebuilds wood-surface list for footstep/dust detection.
//
function rebuildWoodSurfaces(inst) {
  const branch = inst.woodSurfaces[0]
  const list = branch ? [branch] : []
  inst.stumpSurface && list.push(inst.stumpSurface)
  inst.woodSurfaces = list
}
//
// Horizontal positions — random-walk placement: each next trunk advances by
// a random fraction of the average cell width, so the gaps between trees
// vary irregularly across the whole playfield width. Trees near the centre
// are removed / shrunk later by the centre-clearing height factor.
//
function buildParallaxTreeXs(count, gameLeft, gameRight, focusX = null, focusBias = 0) {
  const xs = []
  const left = gameLeft + PAR_TREE_EDGE_PAD
  const right = gameRight - PAR_TREE_EDGE_PAD
  const cell = (right - left) / count
  let x = left + Math.random() * cell * 0.6
  while (x < right) {
    const placed = focusX != null && focusBias > 0
      ? x + (focusX - x) * focusBias * (0.35 + Math.random() * 0.45)
      : x
    xs.push(placed)
    x += cell * (PAR_TREE_STEP_MIN_FRAC + Math.random() * PAR_TREE_STEP_RANGE_FRAC)
  }
  return xs
}
//
// Bakes three forest planes (each one's trees AND bushes on a single shared
// canvas) plus the haze backdrop and the static ground band. Depth comes from
// scroll speed and haze-blend steps; colour-world trees use the four reference
// corner palettes by playfield quadrant and canopy row. Stops between
// layers once isStale says its caller is left behind (the static band goes
// last, so a cut-short bake never counts as prewarmed).
//
async function buildParallaxSprites(k, undergroundSpec, onStep, isStale = null) {
  await loadForestPictureTrees()
  await loadForestPictureBushes()
  if (isStale?.()) return
  const maxScroll = WORLD_W - LEFT_MARGIN - RIGHT_MARGIN - VIEW_W
  bakeParallaxLayer(k, BG_PAR_TREE3_COLOR, PAR_SKY_SPEED, maxScroll, PAR_TREE_HORIZ_BLEED,
    PAR_SKY_WORLD_Y, PAR_SKY_WORLD_H, (ctx, pad) => {
      renderSkyBand(ctx)
      drawForestPictureTrees(ctx, TREE_SHEET.FAR, buildParallaxTreeXs(PAR_SKY_TREE_COUNT, LEFT_MARGIN - pad, WORLD_W - RIGHT_MARGIN + pad), PAR_TRUNK_BOTTOM_Y, PAR_SKY_TREE_SCALE)
      bakeParallaxBushes(ctx, pad, {
        cornerBandTop: PAR_FARTHEST_BAND_TOP,
        foliageDensityTier: 'background',
        heightScale: BUSH_FARTHEST_HEIGHT_SCALE
      })
    }, { blurRadius: forestDepthBlurRadiusPx('background'), grade: FOREST_LAYER_GRADE.far })
  onStep && await onStep(1, 4)
  if (isStale?.()) return
  bakeParallaxLayer(k, BG_PAR_TREE2_COLOR, PAR_TREE2_SPEED, maxScroll, PAR_TREE_HORIZ_BLEED,
    parTreeRowWorldY(), parTreeRowWorldH(), (ctx, pad) => {
      drawForestPictureTrees(ctx, TREE_SHEET.MID, buildParallaxTreeXs(PAR_FAR_TREE_COUNT, LEFT_MARGIN - pad, WORLD_W - RIGHT_MARGIN + pad, TREE_X, PAR_TREE_FOCUS_BIAS_MID), PAR_TRUNK_BOTTOM_Y, PAR_MID_TREE_SCALE)
      drawForestPictureBushes(ctx, BUSH_SHEET.MID, LEFT_MARGIN - pad, WORLD_W - RIGHT_MARGIN + pad, FLOOR_Y, PAR_MID_BUSH_SCALE)
    }, { blurRadius: forestDepthBlurRadiusPx('midground'), grade: FOREST_LAYER_GRADE.mid })
  onStep && await onStep(2, 4)
  if (isStale?.()) return
  bakeParallaxLayer(k, BG_PAR_TREE1_COLOR, PAR_TREE1_SPEED, maxScroll, PAR_TREE_HORIZ_BLEED,
    parTreeRowWorldY(), parTreeRowWorldH(), (ctx, pad) => {
      drawForestPictureTrees(ctx, TREE_SHEET.MID, buildParallaxTreeXs(PAR_BIG_TREE_COUNT, LEFT_MARGIN - pad, WORLD_W - RIGHT_MARGIN + pad, TREE_X, PAR_TREE_FOCUS_BIAS_NEAR), PAR_TRUNK_BOTTOM_Y, PAR_NEAR_TREE_SCALE)
      drawForestPictureBushes(ctx, BUSH_SHEET.NEAR, LEFT_MARGIN - pad, WORLD_W - RIGHT_MARGIN + pad, FLOOR_Y, PAR_NEAR_BUSH_SCALE)
    }, { blurRadius: forestDepthBlurRadiusPx('nearground'), grade: FOREST_LAYER_GRADE.near })
  onStep && await onStep(3, 4)
  if (isStale?.()) return
  const staticColor = document.createElement('canvas')
  staticColor.width = WORLD_W
  staticColor.height = PAR_STATIC_WORLD_H
  const staticColorCtx = staticColor.getContext('2d')
  staticColorCtx.translate(0, -PAR_STATIC_WORLD_Y)
  renderCombinedGroundBand(staticColorCtx, groundEarthLayersColor(), undergroundSpec, Underground.undergroundStaticEarthTones())
  cutEarthOverLake(staticColorCtx)
  applyForestLayerGradeToCanvas(staticColor, {
    ...FOREST_LAYER_GRADE.material,
    grain: EARTH_STATIC_BAKE_GRAIN,
    grainBlockSize: EARTH_STATIC_BAKE_GRAIN_BLOCK_PX
  }, 9101)
  k.loadSprite(BG_STATIC_COLOR, staticColor)
  staticColor.width = 0
  staticColor.height = 0
  bakeEdgeEarth(k)
  onStep && await onStep(4, 4)
}
//
// Bakes the earth band's strip left of the playfield (see EDGE_EARTH_W) with
// the band's own painters in world coordinates, so its strata seams run on
// from the band's without a join; no underground decor, the same grade.
//
function bakeEdgeEarth(k) {
  const x0 = LEFT_MARGIN - EDGE_EARTH_W
  const canvas = document.createElement('canvas')
  canvas.width = EDGE_EARTH_W
  canvas.height = PAR_STATIC_WORLD_H
  const ctx = canvas.getContext('2d')
  ctx.translate(-x0, -PAR_STATIC_WORLD_Y)
  const layers = groundEarthLayersColor()
  paintLayeredEarthBand(ctx, layers, x0, FLOOR_Y, EDGE_EARTH_W, CAVE_BAND_H)
  paintTopsoilOrganicTexture(ctx, layers, x0, FLOOR_Y, EDGE_EARTH_W, CAVE_BAND_H)
  const topRgb = layers[0]?.rgb
  paintUndergroundDepthVignette(ctx, x0, FLOOR_Y, EDGE_EARTH_W, CAVE_BAND_H)
  topRgb && paintFlatEarthGroundSeal(ctx, topRgb, x0, FLOOR_Y, EDGE_EARTH_W)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grain: EARTH_STATIC_BAKE_GRAIN,
    grainBlockSize: EARTH_STATIC_BAKE_GRAIN_BLOCK_PX
  }, EDGE_EARTH_GRAIN_SEED)
  k.loadSprite(BG_EDGE_EARTH, canvas)
  canvas.width = 0
  canvas.height = 0
}
//
// Paints the sky in one even colour (the top of the level's sky ramp): the
// ramp's palette-snapped steps read as stripes across the screen, and the
// band over a tall screen's playfield carries the same colour on.
//
function renderSkyBand(ctx) {
  const c = forestFlatSkyRgb()
  ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`
  ctx.fillRect(LEFT_MARGIN, TOP_MARGIN, GAME_W, FLOOR_Y - TOP_MARGIN)
}
//
// Renders one bush row into a parallax canvas with horizontal bleed.
//
function bakeParallaxBushes(ctx, pad, stripCfg) {
  const { cornerBandTop, ...rest } = stripCfg
  BushStrip.renderBushStrip(ctx, {
    ...rest,
    x1: LEFT_MARGIN - pad,
    x2: WORLD_W - RIGHT_MARGIN + pad,
    baseY: FLOOR_Y,
    eastX: (LEFT_MARGIN + WORLD_W - RIGHT_MARGIN) * 0.5,
    colorAt: cornerBandTop != null ? x => parallaxCornerLeafRgb(x, cornerBandTop) : null
  })
}
//
// Bakes one parallax depth layer with horizontal padding so it never gaps at
// either scroll limit. Optional postFxCfg bakes depth blur and film grain
// after trees and bushes are painted.
//
function bakeParallaxLayer(k, name, speed, maxScroll, horizBleed, worldY, worldH, drawFn, postFxCfg = null) {
  const pad = Math.ceil(maxScroll * (1 - speed)) + horizBleed
  const canvasW = WORLD_W + pad * 2
  const canvasH = worldH
  const canvas = document.createElement('canvas')
  canvas.width = canvasW
  canvas.height = canvasH
  const ctx = canvas.getContext('2d')
  ctx.translate(pad, -worldY)
  drawFn(ctx, pad)
  postFxCfg && applyParallaxPostFxToContext(ctx, canvasW, canvasH, postFxCfg)
  parallaxColumnBoundsMap(k).set(name, measureParallaxColumnBounds(canvas, name === PAR_LAYER_NEAR.color))
  name === BG_PAR_TREE3_COLOR && skyTopRgbByK.set(k, sampleSkyTop(canvas, worldY))
  loadParallaxTiles(k, name, canvas)
  canvas.width = 0
  canvas.height = 0
}
//
// Loads a baked parallax canvas as PAR_TILE_W wide tile sprites.
//
function loadParallaxTiles(k, name, canvas) {
  for (let i = 0; i * PAR_TILE_W < canvas.width; i++) {
    const w = Math.min(PAR_TILE_W, canvas.width - i * PAR_TILE_W)
    const tile = document.createElement('canvas')
    tile.width = w + PAR_TILE_PAD * 2
    tile.height = canvas.height + PAR_TILE_PAD * 2
    const ctx = tile.getContext('2d')
    ctx.drawImage(canvas, i * PAR_TILE_W, 0, w, canvas.height, PAR_TILE_PAD, PAR_TILE_PAD, w, canvas.height)
    extrudeTileEdges(ctx, tile.width, tile.height)
    k.loadSprite(parallaxTileName(name, i), tile)
    tile.width = 0
    tile.height = 0
  }
}
//
// Repeats a padded tile's outermost pixels into its PAR_TILE_PAD border.
//
function extrudeTileEdges(ctx, w, h) {
  const p = PAR_TILE_PAD
  const c = ctx.canvas
  ctx.drawImage(c, p, p, w - p * 2, 1, p, 0, w - p * 2, p)
  ctx.drawImage(c, p, h - p - 1, w - p * 2, 1, p, h - p, w - p * 2, p)
  ctx.drawImage(c, p, 0, 1, h, 0, 0, p, h)
  ctx.drawImage(c, w - p - 1, 0, 1, h, w - p, 0, p, h)
}
function parallaxTileName(name, index) {
  return `${name}-${index}`
}
//
// Column bounds registry for the live Kaplay instance (created on demand).
//
function parallaxColumnBoundsMap(k) {
  let bounds = parallaxColumnBoundsByK.get(k)
  if (!bounds) {
    bounds = new Map()
    parallaxColumnBoundsByK.set(k, bounds)
  }
  return bounds
}
//
// Scans one baked parallax canvas in PAR_COLUMN_W strips: top/bottom rows
// holding any ink, plus (optionally) the top of the fully opaque run that
// reaches the canvas bottom — used to hide farther layers behind the near row.
//
function measureParallaxColumnBounds(canvas, withSolid) {
  const w = canvas.width
  const h = canvas.height
  const data = canvas.getContext('2d').getImageData(0, 0, w, h).data
  const count = Math.ceil(w / PAR_COLUMN_W)
  const top = new Int32Array(count)
  const bottom = new Int32Array(count)
  const solidTop = withSolid ? new Int32Array(count) : null
  for (let c = 0; c < count; c++) {
    const x0 = c * PAR_COLUMN_W
    const x1 = Math.min(w, x0 + PAR_COLUMN_W)
    top[c] = firstInkRow(data, w, h, x0, x1, 0, 1)
    bottom[c] = top[c] >= h ? 0 : firstInkRow(data, w, h, x0, x1, h - 1, -1) + 1
    withSolid && (solidTop[c] = columnSolidTop(data, w, h, x0, x1))
  }
  return { top, bottom, solidTop, count, height: h }
}
//
// First row (scanning from startY by step) with any non-transparent pixel
// in [x0, x1); h when scanning down finds nothing, -1 when scanning up.
//
function firstInkRow(data, w, h, x0, x1, startY, step) {
  for (let y = startY; y >= 0 && y < h; y += step) {
    const row = y * w
    for (let x = x0; x < x1; x++) {
      if (data[(row + x) * 4 + 3] > 0) return y
    }
  }
  return step > 0 ? h : -1
}
//
// Top row of the fully opaque run touching the canvas bottom in [x0, x1);
// h when the bottom row itself has a see-through pixel.
//
function columnSolidTop(data, w, h, x0, x1) {
  for (let y = h - 1; y >= 0; y--) {
    const row = y * w
    for (let x = x0; x < x1; x++) {
      if (data[(row + x) * 4 + 3] < PAR_ALPHA_OPAQUE) return y + 1
    }
  }
  return 0
}
//
// Paints the root-zone part of a combined background canvas: the layered
// earth band (three strata, groundEarthLayersColor) inside the
// playfield margins, topped with the underground decor.
//
function renderCombinedGroundBand(ctx, layers, undergroundSpec, ugEntry) {
  paintLayeredEarthBand(ctx, layers, LEFT_MARGIN, FLOOR_Y, GAME_W, CAVE_BAND_H)
  paintTopsoilOrganicTexture(ctx, layers, LEFT_MARGIN, FLOOR_Y, GAME_W, CAVE_BAND_H)
  //
  // Flat seal along FLOOR_Y so the topsoil always meets the walkable ground
  // line with no sub-pixel gaps from the wavy interior seams below.
  //
  const topRgb = layers[0]?.rgb
  topRgb && paintFlatEarthGroundSeal(ctx, topRgb, LEFT_MARGIN, FLOOR_Y, GAME_W)
  Underground.renderUndergroundSpec(ctx, undergroundSpec, ugEntry)
  paintUndergroundDepthVignette(ctx, LEFT_MARGIN, FLOOR_Y, GAME_W, CAVE_BAND_H)
  topRgb && paintFlatEarthGroundSeal(ctx, topRgb, LEFT_MARGIN, FLOOR_Y, GAME_W)
}
//
// Over the lake's open water (from the island's shore to where it ends at
// the right bank) the earth band starts under the water's opaque skin,
// not on the ground line: no strip of soil shows between the water and
// what stands behind the lake, nor over a wave's trough.
//
function cutEarthOverLake(ctx) {
  const x1 = EyeFlower.islandShoreWorldX(LEFT_MARGIN, WATER_SURFACE_Y)
  ctx.clearRect(x1, FLOOR_Y, forestLakeOpenEndX() - x1, WATER_SURFACE_Y + Lake.LAKE_OPAQUE_SKIN_PX - FLOOR_Y)
}
//
// Where the lake's open water ends at its right bank: the lake's right end
// for everything on the level (the drowning band, what stands on the
// ground, the crawler's strip) — the ground starts there.
//
function forestLakeOpenEndX() {
  return Lake.openWaterEndXFor({
    x1: LEFT_MARGIN,
    x2Core: forestLakeWaterX2(),
    surfaceY: WATER_SURFACE_Y,
    floorY: FLOOR_Y,
    spriteKey: LAKE_SPRITE_KEY,
    waterStartX: EyeFlower.islandShoreWorldX(LEFT_MARGIN, WATER_SURFACE_Y)
  })
}
//
// The lake's water core ends this far right in the world (its shore bake
// runs on past it).
//
function forestLakeWaterX2() {
  return LEFT_TREE_FOOT.x - LAKE_SHORE_ANCHOR_FROM_TRUNK + LAKE_WATER_PAST_ANCHOR - WATER_RIGHT_TRIM
}
//
// Flat strip flush with the walkable ground line (covers sub-pixel gaps).
//
function paintFlatEarthGroundSeal(ctx, rgb, x0, y0, width) {
  ctx.fillStyle = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
  ctx.fillRect(x0, y0, width, 4)
}
//
// Soft elliptical flecks in the upper topsoil — reads like the reference
// cross-section instead of square grit or coarse grain blocks.
//
function paintTopsoilOrganicTexture(ctx, layers, x0, y0, width, height) {
  const base = layers[0]?.rgb
  if (!base) return
  const y1 = y0 + 5
  const y2 = y0 + height * GROUND_LAYER_FRACS[0] - 3
  if (y2 <= y1) return
  const darkRgb = forestRgb('groundLoam')
  const lightRgb = forestRgb('groundClay')
  for (let i = 0; i < TOPSOIL_ORGANIC_SPECK_COUNT; i++) {
    const seed = TOPSOIL_ORGANIC_SEED + i * 17.31
    const u = SoilSeam.seamHash01(seed)
    const v = SoilSeam.seamHash01(seed * 1.73)
    const x = x0 + u * width
    const y = y1 + v * (y2 - y1)
    const tone = SoilSeam.seamHash01(seed * 2.41)
    const rgb = tone < 0.52
      ? lerpForestRgb(base, darkRgb, 0.1 + tone * 0.55)
      : lerpForestRgb(base, lightRgb, (tone - 0.52) * 1.05)
    const rx = 0.75 + SoilSeam.seamHash01(seed * 3.17) * 2.4
    const ry = rx * (0.62 + SoilSeam.seamHash01(seed * 4.91) * 0.5)
    ctx.globalAlpha = TOPSOIL_ORGANIC_ALPHA * (0.3 + SoilSeam.seamHash01(seed * 5.83) * 0.7)
    ctx.fillStyle = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, SoilSeam.seamHash01(seed * 6.07) * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
//
// Picks one of the four reference corner tree palettes from world X and row.
//
function parallaxForestCornerKey(treeX, bandTop) {
  const midX = (LEFT_MARGIN + WORLD_W - RIGHT_MARGIN) * 0.5
  const left = treeX < midX
  const top = bandTop <= PAR_MID_BAND_TOP
  if (left && top) return PAR_TREE_CORNER_KEYS[0]
  if (!left && top) return PAR_TREE_CORNER_KEYS[1]
  if (left && !top) return PAR_TREE_CORNER_KEYS[2]
  return PAR_TREE_CORNER_KEYS[3]
}
//
// Dominant leaf swatch for a quadrant (bushes and flat colour strips).
//
function parallaxCornerLeafRgb(treeX, bandTop) {
  const corner = FOREST_PAL[parallaxForestCornerKey(treeX, bandTop)]
  return forestRgb(corner.leaf)
}
//
// Underground decor spec that dresses up the root-zone earth band: buried
// rocks, cracks, pebble clusters, hanging rootlets and a fossil spiral. It is
// generated once per live Kaplay instance and baked into the combined static
// earth band, so a prewarmed engine never regenerates it.
//
const undergroundSpecByK = new WeakMap()
//
// Level layout for the buried decor: the playfield band, the main tree, and
// no hair-roots west of the tree (the lake) or over the cave mouth / pit
// back wall, where they read as stray sticks on the void edge.
//
function forestUndergroundLayout() {
  const cave = getCrackZone(WORLD_W, FLOOR_Y)
  return {
    x1: LEFT_MARGIN,
    x2: WORLD_W - RIGHT_MARGIN,
    surfaceY: FLOOR_Y,
    bandH: CAVE_BAND_H,
    bottomY: PLAYFIELD_EARTH_BOTTOM_Y,
    treeX: TREE_X,
    treeClearHalf: TRUNK_EXCLUDE_HALF,
    skipRootlet: rx => rx >= cave.x1 - FOREST_UG_CAVE_ROOTLET_CLEAR_L && rx <= cave.x2 + FOREST_UG_CAVE_ROOTLET_CLEAR_R,
    stones: forestBuriedStones(),
    elements: forestBuriedElements()
  }
}
function forestUndergroundSpec(k) {
  const cached = undergroundSpecByK.get(k)
  if (cached) return cached
  const spec = Underground.buildUndergroundSpec(forestUndergroundLayout())
  undergroundSpecByK.set(k, spec)
  return spec
}
//
// Chain-buoy decor spots — spread across the level, skipping the band around
// the big tree (which gets the ear-trees instead, see buildForestEarTreeSpots).
//
const FOREST_CHAIN_BUOY_COUNT_MIN = 5
const FOREST_CHAIN_BUOY_COUNT_MAX = 7
const FOREST_CHAIN_BUOY_TREE_CLEAR_HALF = 260
const FOREST_CHAIN_BUOY_MIN_GAP = 150
const FOREST_CHAIN_BUOY_PLACE_ATTEMPTS = 80
//
// No stalk-eye within this distance of an ear-tree trunk, on either side.
//
const FOREST_CHAIN_BUOY_EAR_TREE_FAR_CLEAR = 118
const FOREST_CHAIN_BUOY_EAST_MIN = 4
//
// All buoys stand on the east ground, this far past its start — the same gap
// the ear-trees keep.
//
const FOREST_CHAIN_BUOY_EAST_GAP = 56
const FOREST_CHAIN_BUOY_PLATFORM_X_MARGIN = 36
const FOREST_CHAIN_BUOY_PLATFORM_SIDE_MIN = 88
const FOREST_CHAIN_BUOY_PLATFORM_SIDE_JITTER = 56
const FOREST_EAR_TREE_RIGHT_COUNT = 2
const FOREST_EAR_TREE_EAST_GAP = 56
const FOREST_EAR_TREE_RIGHT_CAVE_MARGIN = 0
const FOREST_EAR_TREE_MIN_GAP = 240
const FOREST_EAR_TREE_SCAN_STEP = 4
//
// Lip-trees must not sit on the shore accent trunk, through a mushroom
// trampoline cap, or on a fixed stalk-eye (bounce chain, prize eye). The
// mushroom is short, so the tree's branches pass above it — only the trunk
// needs to clear the cap.
//
const FOREST_SHORE_TREE_EAR_TREE_CLEAR_HALF = 210
const FOREST_EAR_TREE_MUSHROOM_TRAMP_CLEAR_HALF = 100
const FOREST_EAR_TREE_STALK_EYE_CLEAR_HALF = 110
//
// Front floor decor keeps clear of an ear-tree's trunk footprint (it draws
// over the trunk and would hide it). Covers the widest possible trunk base
// (EAR_TREE_TRUNK_W_BASE * max trunkWScale * base taper mult + wobble +
// outline pad) plus a little slack.
//
const EAR_TREE_TRUNK_CLEAR_HALF = 26
const FOREST_EARLY_LAND_FOOT_ABOVE = 26
//
// Clearance kept around the cave crack zone for both decor kinds — neither
// should ever spawn over the cave entrance.
//
const FOREST_CAVE_DECOR_CLEAR = 140
function buildForestChainBuoyWoodBands(cfg) {
  const { horizBranch } = cfg
  return horizBranch ? [{ x1: horizBranch.x1, x2: horizBranch.x2 }] : []
}
function forestChainBuoyXUnderWoodPlatform(x, woodBands) {
  const margin = FOREST_CHAIN_BUOY_PLATFORM_X_MARGIN
  return (woodBands ?? []).some(b => x >= b.x1 - margin && x <= b.x2 + margin)
}
function buildForestChainBuoySpot(x, opts = null) {
  return {
    x,
    groundY: FLOOR_Y,
    prizeEye: Boolean(opts?.prizeEye),
    chainTrampRole: opts?.chainTrampRole ?? null,
    seed: opts?.seed ?? Math.random() * Math.PI * 2,
    segmentCount: opts?.segmentCount ?? 5 + Math.floor(Math.random() * 4),
    segmentLen: opts?.segmentLen ?? 22 + Math.random() * 10,
    segmentWidth: opts?.segmentWidth ?? 3.85 + Math.random() * 0.55,
    swayAmp: opts?.swayAmp ?? 0.09 + Math.random() * 0.12,
    swaySpeed: opts?.swaySpeed ?? 0.75 + Math.random() * 0.65,
    swayLag: opts?.swayLag ?? 0.35 + Math.random() * 0.35,
    eyeRadius: opts?.eyeRadius,
    pupilRadius: opts?.pupilRadius
  }
}
//
// Where the stalk-eyes' roots may run under the ground: east of the lake,
// short of the cave's mouth by as much as the eyes keep off it.
//
function forestChainBuoyRootSpan(lakeX2) {
  return { x1: lakeX2, x2: getCrackZone(WORLD_W, FLOOR_Y).x1 - FOREST_CAVE_DECOR_CLEAR }
}
function tryAddForestChainBuoySpot(spots, x, lakeX1, lakeX2, eastX1, cave, woodBands, earTreeSpots, trampX, branchTrampX) {
  if (Math.abs(x - TREE_X) < FOREST_CHAIN_BUOY_TREE_CLEAR_HALF) return false
  if (forestChainBuoyXUnderWoodPlatform(x, woodBands)) return false
  if (x > forestPrizeEyeX(trampX) - FOREST_CHAIN_BUOY_MIN_GAP) return false
  if ((earTreeSpots ?? []).some(s => forestChainBuoyXBlockedNearEarTree(x, s.x))) return false
  //
  // Never right on top of a mushroom trampoline — the random search just
  // lands the buoy somewhere else nearby instead (left or right of it).
  //
  if (trampX != null && Math.abs(x - trampX) < TRAMP_ROCK_CLEAR_HALF) return false
  if (branchTrampX != null && Math.abs(x - branchTrampX) < TRAMP_ROCK_CLEAR_HALF) return false
  //
  // Every buoy stands on the east ground, never in or near the water — a
  // hard rule, not just one exclusion among several, since a whole-world
  // random search let a spot land inside the lake whenever the passed
  // lakeX1/lakeX2 didn't quite track the water's actual current extent.
  //
  if (x < eastX1 + FOREST_CHAIN_BUOY_EAST_GAP) return false
  if (x >= lakeX1 && x <= lakeX2) return false
  if (x >= cave.x1 - FOREST_CAVE_DECOR_CLEAR && x <= cave.x2 + FOREST_CAVE_DECOR_CLEAR) return false
  if (spots.some(s => Math.abs(s.x - x) < FOREST_CHAIN_BUOY_MIN_GAP)) return false
  spots.push(buildForestChainBuoySpot(x))
  return true
}
function buildForestChainBuoySpots(lakeX1, lakeX2, woodBands, earTreeSpots, trampX, branchTrampX) {
  const spots = []
  const eastX1 = forestEastGroundStartX()
  const cave = getCrackZone(WORLD_W, FLOOR_Y)
  const target = FOREST_CHAIN_BUOY_COUNT_MIN +
    Math.floor(Math.random() * (FOREST_CHAIN_BUOY_COUNT_MAX - FOREST_CHAIN_BUOY_COUNT_MIN + 1))
  const sideXs = []
  for (const band of woodBands ?? []) {
    const jitter = () => Math.random() * FOREST_CHAIN_BUOY_PLATFORM_SIDE_JITTER
    sideXs.push(band.x1 - FOREST_CHAIN_BUOY_PLATFORM_SIDE_MIN - jitter())
    sideXs.push(band.x2 + FOREST_CHAIN_BUOY_PLATFORM_SIDE_MIN + jitter())
  }
  for (let i = sideXs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = sideXs[i]
    sideXs[i] = sideXs[j]
    sideXs[j] = tmp
  }
  for (const x of sideXs) {
    if (spots.length >= target) break
    tryAddForestChainBuoySpot(spots, x, lakeX1, lakeX2, eastX1, cave, woodBands, earTreeSpots, trampX, branchTrampX)
  }
  //
  // Random fill only searches the east ground through to the cave — matches
  // the rule above and, being a much smaller span than the whole world,
  // reliably hits the 5-7 target instead of frequently running out of
  // attempts against every exclusion combined.
  //
  const fillX1 = eastX1 + FOREST_CHAIN_BUOY_EAST_GAP
  const fillX2 = cave.x1 - FOREST_CAVE_DECOR_CLEAR
  let attempts = 0
  while (spots.length < target && attempts < FOREST_CHAIN_BUOY_PLACE_ATTEMPTS && fillX2 > fillX1) {
    attempts += 1
    const x = fillX1 + Math.random() * (fillX2 - fillX1)
    tryAddForestChainBuoySpot(spots, x, lakeX1, lakeX2, eastX1, cave, woodBands, earTreeSpots, trampX, branchTrampX)
  }
  addForestPrizeEyeSpot(spots, trampX)
  addForestChainTrampEyes(spots, trampX)
  ensureForestChainBuoysOnEastGround(
    spots,
    fillX1,
    fillX2,
    lakeX1,
    lakeX2,
    eastX1,
    cave,
    woodBands,
    earTreeSpots,
    trampX,
    branchTrampX
  )
  pruneForestChainBuoysWestOfTrampPair(spots, trampX)
  pruneForestChainBuoysOverlappingShoreTree(spots)
  spots.sort((a, b) => a.x - b.x)
  return spots
}
//
// First (higher, west) and second (lower) stalk-eyes of the bounce chain.
//
function forestChainTrampLayout(trampX) {
  const secondX = trampX - FOREST_CHAIN_TRAMP_MUSH_STEP_X - FOREST_CHAIN_TRAMP_PAIR_SHIFT_LEFT
  const firstX = secondX - FOREST_CHAIN_TRAMP_EYE_STEP_X
  return { firstX, secondX }
}
function addForestChainTrampEyes(spots, trampX) {
  if (trampX == null) return
  const layout = forestChainTrampLayout(trampX)
  for (let i = spots.length - 1; i >= 0; i--) {
    const sx = spots[i].x
    if (spots[i].prizeEye) continue
    if (Math.abs(sx - layout.secondX) < FOREST_CHAIN_BUOY_MIN_GAP ||
      Math.abs(sx - layout.firstX) < FOREST_CHAIN_BUOY_MIN_GAP) {
      spots.splice(i, 1)
    }
  }
  const push = (x, role, segmentCount, seed) => {
    spots.push(buildForestChainBuoySpot(x, {
      chainTrampRole: role,
      segmentCount,
      segmentLen: FOREST_CHAIN_TRAMP_SEGMENT_LEN,
      segmentWidth: 4.1,
      swayAmp: FOREST_CHAIN_TRAMP_SWAY_AMP,
      swaySpeed: FOREST_CHAIN_TRAMP_SWAY_SPEED,
      swayLag: FOREST_CHAIN_TRAMP_SWAY_LAG,
      seed
    }))
  }
  push(layout.secondX, ChainEyeTramp.CHAIN_EYE_ROLE_SECOND, FOREST_CHAIN_TRAMP_SECOND_SEGMENTS, 2.17)
  push(layout.firstX, ChainEyeTramp.CHAIN_EYE_ROLE_FIRST, FOREST_CHAIN_TRAMP_FIRST_SEGMENTS, 4.83)
}
//
// Nothing else grows west of the first tramp eye — that span is the shore tree.
//
function pruneForestChainBuoysWestOfTrampPair(spots, trampX) {
  if (trampX == null || !spots?.length) return
  const westBound = forestChainTrampLayout(trampX).firstX - FOREST_CHAIN_TRAMP_WEST_MARGIN
  for (let i = spots.length - 1; i >= 0; i--) {
    if (spots[i].chainTrampRole || spots[i].prizeEye) continue
    spots[i].x < westBound && spots.splice(i, 1)
  }
}
//
// Keeps stalk-eyes off the shore tree trunk (left of the first tramp eye).
//
function pruneForestChainBuoysOverlappingShoreTree(spots) {
  const layout = ShoreTree.buildForestShoreTreeLayout(spots, FLOOR_Y)
  if (!layout) return
  for (let i = spots.length - 1; i >= 0; i--) {
    if (spots[i].prizeEye || spots[i].chainTrampRole) continue
    Math.abs(spots[i].x - layout.x) < FOREST_SHORE_TREE_BUOY_CLEAR_X && spots.splice(i, 1)
  }
}
//
// Stalk-eyes and ear-trees never share a spot — the tree's branches spread
// over a nearby stalk and read as one tangled prop.
//
function forestChainBuoyXBlockedNearEarTree(x, treeX) {
  return Math.abs(x - treeX) < FOREST_CHAIN_BUOY_EAR_TREE_FAR_CLEAR
}
//
// Guarantees at least four buoys on the east ground — random fill often misses
// targets once platform/trampoline exclusions eat the span.
//
function ensureForestChainBuoysOnEastGround(
  spots,
  fillX1,
  fillX2,
  lakeX1,
  lakeX2,
  eastX1,
  cave,
  woodBands,
  earTreeSpots,
  trampX,
  branchTrampX
) {
  const span = fillX2 - fillX1
  if (span <= FOREST_CHAIN_BUOY_MIN_GAP) return
  let eastCount = spots.filter(s => s.x >= fillX1).length
  if (eastCount >= FOREST_CHAIN_BUOY_EAST_MIN) return
  const slots = [0.14, 0.36, 0.58, 0.82]
  for (const slot of slots) {
    if (eastCount >= FOREST_CHAIN_BUOY_EAST_MIN) break
    let x = fillX1 + span * slot
    for (let attempt = 0; attempt < 6; attempt++) {
      if (tryAddForestChainBuoySpot(
        spots,
        x,
        lakeX1,
        lakeX2,
        eastX1,
        cave,
        woodBands,
        earTreeSpots,
        trampX,
        branchTrampX
      )) {
        eastCount += 1
        break
      }
      x += (Math.random() - 0.5) * FOREST_CHAIN_BUOY_MIN_GAP * 0.45
    }
  }
}
//
// The tall prize stalk-eye just east of the right mushroom — only a mushroom
// bounce reaches its cap, and it stays the rightmost stalk-eye in the level
// (every random buoy east of it is dropped).
//
function forestPrizeEyeX(trampX) {
  return trampX + FOREST_PRIZE_EYE_OFFSET_X
}
function addForestPrizeEyeSpot(spots, trampX) {
  const prizeX = forestPrizeEyeX(trampX)
  for (let i = spots.length - 1; i >= 0; i--) {
    spots[i].x > prizeX - FOREST_CHAIN_BUOY_MIN_GAP && spots.splice(i, 1)
  }
  spots.push(buildForestChainBuoySpot(prizeX, {
    prizeEye: true,
    segmentCount: FOREST_PRIZE_EYE_SEGMENTS,
    segmentLen: FOREST_PRIZE_EYE_SEGMENT_LEN,
    segmentWidth: FOREST_PRIZE_EYE_SEGMENT_WIDTH,
    swayAmp: FOREST_PRIZE_EYE_SWAY_AMP,
    swaySpeed: FOREST_PRIZE_EYE_SWAY_SPEED,
    swayLag: FOREST_PRIZE_EYE_SWAY_LAG,
    seed: FOREST_PRIZE_EYE_SEED
  }))
}
//
// Ear-tree decor spots — two trees clustered on the east ground.
//
function forestShoreTreeTrunkXFromTramp(trampX) {
  if (trampX == null) return null
  const layout = forestChainTrampLayout(trampX)
  const shoreLayout = ShoreTree.buildForestShoreTreeLayout([
    buildForestChainBuoySpot(layout.firstX, {
      chainTrampRole: ChainEyeTramp.CHAIN_EYE_ROLE_FIRST,
      segmentCount: FOREST_CHAIN_TRAMP_FIRST_SEGMENTS,
      segmentLen: FOREST_CHAIN_TRAMP_SEGMENT_LEN
    })
  ], FLOOR_Y)
  return shoreLayout?.x ?? null
}
function forestEarTreeSpotXAllowed(spots, x, branchTrampX, trampX, shoreTrunkX) {
  if (Math.abs(x - branchTrampX) < FOREST_EAR_TREE_MUSHROOM_TRAMP_CLEAR_HALF) return false
  if (trampX != null && Math.abs(x - trampX) < FOREST_EAR_TREE_MUSHROOM_TRAMP_CLEAR_HALF) return false
  if (forestEarTreeXOnFixedStalkEye(x, trampX)) return false
  if (shoreTrunkX != null && Math.abs(x - shoreTrunkX) < FOREST_SHORE_TREE_EAR_TREE_CLEAR_HALF) return false
  return !spots.some(s => Math.abs(s.x - x) < FOREST_EAR_TREE_MIN_GAP)
}
//
// The bounce-chain eyes and the prize eye are placed after the ear-trees
// without checking them, so the trees have to keep off those fixed spots.
//
function forestEarTreeXOnFixedStalkEye(x, trampX) {
  if (trampX == null) return false
  const layout = forestChainTrampLayout(trampX)
  const eyeXs = [layout.firstX, layout.secondX, forestPrizeEyeX(trampX)]
  return eyeXs.some(eyeX => Math.abs(x - eyeX) < FOREST_EAR_TREE_STALK_EYE_CLEAR_HALF)
}
function tryAddForestEarTreeSpot(spots, x, branchTrampX, trampX, shoreTrunkX) {
  if (!forestEarTreeSpotXAllowed(spots, x, branchTrampX, trampX, shoreTrunkX)) return false
  spots.push({ x, groundY: FLOOR_Y })
  return true
}
//
// Every allowed bomb tree X between x1 and x2 (scan step apart).
//
function freeForestEarTreeXs(spots, x1, x2, branchTrampX, trampX, shoreTrunkX) {
  const free = []
  for (let x = x1; x <= x2; x += FOREST_EAR_TREE_SCAN_STEP) {
    forestEarTreeSpotXAllowed(spots, x, branchTrampX, trampX, shoreTrunkX) && free.push(x)
  }
  return free
}
function buildForestEarTreeSpots(layoutCfg) {
  const branchTrampX = layoutCfg?.branchTrampX ??
    TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X
  const trampX = layoutCfg?.trampX ?? null
  const shoreTrunkX = forestShoreTreeTrunkXFromTramp(trampX)
  const cave = getCrackZone(WORLD_W, FLOOR_Y)
  //
  // The branch (left) mushroom trampoline sits at TREE_X + a modest offset —
  // well inside the right-side placement range below — and its own footprint
  // was never excluded, so a spot could land right on top of it: the
  // mushroom's cap/stem then visually covers the tree's thin trunk column
  // while its wider branches remain visible above, reading as "no trunk".
  //
  const rightXMin = forestEastGroundStartX() + FOREST_EAR_TREE_EAST_GAP
  const rightXMax = cave.x1 - FOREST_CAVE_DECOR_CLEAR - FOREST_EAR_TREE_RIGHT_CAVE_MARGIN
  const minSpan = FOREST_EAR_TREE_MIN_GAP * (FOREST_EAR_TREE_RIGHT_COUNT - 1) + 48
  const spots = []
  //
  // The left bomb tree stands right by the right mushroom trampoline, on its
  // left (the nearest free spot there); the right one takes a free spot
  // right of the trampoline after it.
  //
  const leftOfTramp = trampX == null ? [] : freeForestEarTreeXs(spots, rightXMin, Math.min(rightXMax, trampX), branchTrampX, trampX, shoreTrunkX)
  leftOfTramp.length && tryAddForestEarTreeSpot(spots, leftOfTramp[leftOfTramp.length - 1], branchTrampX, trampX, shoreTrunkX)
  const rightOfTramp = trampX == null ? [] : freeForestEarTreeXs(spots, Math.max(rightXMin, trampX), rightXMax, branchTrampX, trampX, shoreTrunkX)
  rightOfTramp.length && tryAddForestEarTreeSpot(spots, rightOfTramp[Math.floor(Math.random() * rightOfTramp.length)], branchTrampX, trampX, shoreTrunkX)
  let attempts = 0
  while (spots.length < FOREST_EAR_TREE_RIGHT_COUNT && attempts < 80) {
    attempts += 1
    if (rightXMax <= rightXMin + minSpan) break
    const x = rightXMin + Math.random() * (rightXMax - rightXMin)
    tryAddForestEarTreeSpot(spots, x, branchTrampX, trampX, shoreTrunkX)
  }
  //
  // The free windows between the shore tree, stalk-eyes and the mushroom are
  // only a few dozen px wide — random picks often miss them, so scan for
  // every allowed X and fill the remaining trees from those.
  //
  while (spots.length < FOREST_EAR_TREE_COUNT) {
    const free = freeForestEarTreeXs(spots, rightXMin, rightXMax, branchTrampX, trampX, shoreTrunkX)
    if (!free.length) break
    const x = free[Math.floor(Math.random() * free.length)]
    tryAddForestEarTreeSpot(spots, x, branchTrampX, trampX, shoreTrunkX)
  }
  spots.sort((a, b) => a.x - b.x)
  return spots
}
//
// The level's sounds are heard from where the hero is (Sound.heard: the
// farther a sound, the quieter) — from where he last was while he is gone
// (between a death and his coming back) — as far as the screen shows the
// world round him (its rect now: what is on the screen is heard).
//
function syncForestEar(inst) {
  const k = inst.k
  const cam = k.getCamPos()
  const view = inst.earView
  view.left = cam.x - k.width() * EAR_VIEW_HALF
  view.right = cam.x + k.width() * EAR_VIEW_HALF
  view.top = cam.y - k.height() * EAR_VIEW_HALF
  view.bottom = cam.y + k.height() * EAR_VIEW_HALF
  const pos = inst.heroInst?.character?.pos
  pos && Sound.setEar(inst.sound, pos, view)
}
//
// Plays ground/wood land SFX a few pixels before isGrounded flips — Kaplay
// collision often lags the visible foot plant by a frame.
//
function maybePlayForestEarlyLandSfx(inst, char, hero, footY, grounded) {
  if (inst.sound?._forestSfxMuted) return
  if (grounded) {
    inst._forestEarlyLandSfxDone = false
    return
  }
  if (inst._forestEarlyLandSfxDone) return
  const vy = char.vel?.y ?? 0
  if (vy < 52 || !hero.wasJumping || (hero.landFxCooldown ?? 0) > 0) return
  const onBranch = isHeroOnStartBranch(inst, char)
  const overWood = isOverForestWoodSurface(inst, char.pos.x, footY)
  if (onBranch && overWood) {
    inst._forestEarlyLandSfxDone = true
    playForestWoodLand(inst)
    return
  }
  const nearGround = footY >= FLOOR_Y - FOREST_EARLY_LAND_FOOT_ABOVE && footY <= FLOOR_Y + 8
  if (!onBranch && nearGround && !isInWaterZone(inst, char.pos.x, footY)) {
    inst._forestEarlyLandSfxDone = true
    hero.landFxCooldown = 0.2
    inst.sound._forestSurface = 'ground'
    Sound.playStepSound(inst.sound, 'lesson-forest.0')
  }
}
//
// The knock of a landing on a wooden perch, once per landing (see
// WOOD_LAND_MIN_GAP); the hero's own land FX is held off after it.
//
function playForestWoodLand(inst) {
  const now = inst.k.time()
  inst.expectBranchWoodLandSound = false
  if (inst.sound._forestSfxMuted || now - inst.woodLandAt < WOOD_LAND_MIN_GAP) return
  inst.woodLandAt = now
  inst.heroInst && (inst.heroInst.landFxCooldown = WOOD_LAND_FX_COOLDOWN)
  inst.sound._forestSurface = 'wood'
  Sound.playLandSound(inst.sound, 'lesson-forest.0')
}
//
// True when the hero is on a wooden perch: a tree's horizontal branch (the
// start tree's, the shore tree's), the stump's cut or the stick on the
// centipede's back.
//
function isHeroOnForestWoodPerch(inst, char) {
  const twigs = inst.shoreFallTwigs
  if (HorizFallTwig.isHeroRidingPredator(twigs, char)) return true
  if (!(char.isGrounded?.() ?? false)) return false
  return isHeroOnStartBranch(inst, char) || isHeroOnShoreBranch(inst, char) || isHeroOnStump(inst, char) ||
    Boolean(twigs) && char.curPlatform?.() === twigs.ridePlat
}
//
// True when the hero stands on the stump's cut.
//
function isHeroOnStump(inst, char) {
  const cur = char.curPlatform?.()
  return Boolean(cur) && Boolean(inst.stumpPlats?.includes(cur))
}
//
// True while the hero is on the stump or hopping over it: its cut is out of
// the centipede's sight.
//
function isHeroOverStump({ stumpSurface }, heroX, heroFootY) {
  return Boolean(stumpSurface) && heroX >= stumpSurface.x1 - STUMP_HIDE_PAD && heroX <= stumpSurface.x2 + STUMP_HIDE_PAD &&
    heroFootY <= stumpSurface.y + STUMP_HIDE_PAD
}
//
// A landing on a wooden perch is heard as wood: when he comes down onto
// one out of the air (or a branch-trampoline bounce has armed it), never
// while he only walks along it.
//
function tickForestWoodPerchLanding(inst, char) {
  const onPerch = isHeroOnForestWoodPerch(inst, char)
  onPerch && (inst.leftWoodPerchByAir || inst.expectBranchWoodLandSound) && playForestWoodLand(inst)
  inst.leftWoodPerchByAir = !onPerch && (inst.leftWoodPerchByAir || !(char.isGrounded?.() ?? false))
}
//
// The hero's own landing sound (his feet met a collider after a jump): a
// step on the ground; a wooden perch has its own knock
// (tickForestWoodPerchLanding). What he stood on before the jump is
// forgotten here — down from a branch he lands on earth, not on wood.
//
function onForestHeroLandSound(inst, hero) {
  if (!hero.sfx || inst.sound._forestSfxMuted) return
  if (hero.character?.pos && isHeroOnForestWoodPerch(inst, hero.character)) return
  inst.sound._forestSurface = 'ground'
  Sound.playStepSound(hero.sfx, hero.stepSoundScene)
}
//
// X where the east ground starts (past the branch trampoline's decor
// clearing) — a pure function of TREE_X and fixed offsets, so it can be
// computed this early in the bootstrap.
//
function forestEastGroundStartX() {
  const branchTrampX = TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X
  return branchTrampX + TRAMP_GROUND_CLEAR_HALF + EAST_GROUND_TRAMP_GAP
}
//
// Physics boundary walls, ceiling, and floor.
//
function createLevelBounds(k) {
  const walls = []
  const addWall = (x, y, w, h) => {
    const wall = k.add([
      k.rect(w, h),
      k.pos(x, y),
      k.anchor('center'),
      k.area(),
      k.body({ isStatic: true }),
      k.color(VOID.r, VOID.g, VOID.b),
      k.opacity(0),
      k.z(CFG.visual.zIndex.platforms),
      CFG.game.platformName
    ])
    walls.push(wall)
    return wall
  }
  addWall(LEFT_MARGIN / 2, WORLD_H / 2, LEFT_MARGIN, WORLD_H)
  addWall(WORLD_W - RIGHT_MARGIN / 2, WORLD_H / 2, RIGHT_MARGIN, WORLD_H)
  addWall(WORLD_W / 2, TOP_MARGIN / 2, WORLD_W, TOP_MARGIN)
  //
  // Main floor stops before the right-edge crack band (lid is a separate body)
  //
  const crack = getCrackZone(WORLD_W, FLOOR_Y)
  const floorEndX = getForestCaveMouthFloorLeftX(crack)
  const floorW = Math.max(40, floorEndX - LEFT_MARGIN)
  const floor = k.add([
    k.rect(floorW, FLOOR_PHYS_H),
    k.pos(LEFT_MARGIN, HERO_FLOOR_Y),
    k.anchor('topleft'),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName
  ])
  //
  // Ground strip past the cave mouth — decor continues to the edge.
  //
  const postCaveW = Math.max(0, WORLD_W - RIGHT_MARGIN - crack.x2)
  let postCaveFloor = null
  if (postCaveW > 0) {
    postCaveFloor = k.add([
      k.rect(postCaveW, FLOOR_PHYS_H),
      k.pos(crack.x2, HERO_FLOOR_Y),
      k.anchor('topleft'),
      k.area(),
      k.body({ isStatic: true }),
      k.opacity(0),
      CFG.game.platformName
    ])
  }
  return { floor, postCaveFloor, walls }
}
//
// Rounded corners — one baked mask sprite per corner, rotated into place.
//
function createRoundedCorners(k) {
  loadPlayfieldCornerSprites(k)
  const spriteName = CORNER_SPRITE_OUTER
  const TOP_CORNER_Z = CFG.visual.zIndex.ui + 30
  const { topY, bottomY, leftX, rightX } = playfieldCornerPositions()
  const corners = [
    k.add([k.sprite(spriteName), k.pos(leftX, topY), k.anchor('topleft'), k.z(TOP_CORNER_Z), { fixed: true }]),
    k.add([k.sprite(spriteName), k.pos(rightX, topY), k.rotate(90), k.anchor('topleft'), k.z(TOP_CORNER_Z), { fixed: true }]),
    k.add([k.sprite(spriteName), k.pos(leftX, bottomY), k.rotate(270), k.anchor('topleft'), k.z(PLAYFIELD_BOTTOM_CORNER_Z), { fixed: true }]),
    k.add([k.sprite(spriteName), k.pos(rightX, bottomY), k.rotate(180), k.anchor('topleft'), k.z(PLAYFIELD_BOTTOM_CORNER_Z), { fixed: true }])
  ]
  forestPlayfieldCornerObjs = corners
  updatePlayfieldCornerPositions()
}
//
// Screen-space anchor for each playfield corner mask.
//
function playfieldCornerPositions() {
  const topY = PLAYFIELD_SCREEN.y1 - CORNER_RADIUS
  const bottomY = PLAYFIELD_SCREEN.y2 + CORNER_RADIUS
  const leftX = PLAYFIELD_SCREEN.x1 - CORNER_RADIUS
  const rightX = PLAYFIELD_SCREEN.x2 + CORNER_RADIUS
  return { topY, bottomY, leftX, rightX }
}
//
// Repositions all four rounded-corner masks after a native-resolution relayout
// (shown only while the whole playfield is a window inside the screen).
//
function updatePlayfieldCornerPositions() {
  if (!forestPlayfieldCornerObjs?.length || forestPlayfieldCornerObjs.length < 4) return
  forestPlayfieldCornerObjs.forEach(corner => { corner.hidden = !PLAYFIELD_ROUNDED })
  const { topY, bottomY, leftX, rightX } = playfieldCornerPositions()
  forestPlayfieldCornerObjs[0].pos.x = leftX
  forestPlayfieldCornerObjs[0].pos.y = topY
  forestPlayfieldCornerObjs[1].pos.x = rightX
  forestPlayfieldCornerObjs[1].pos.y = topY
  forestPlayfieldCornerObjs[2].pos.x = leftX
  forestPlayfieldCornerObjs[2].pos.y = bottomY
  forestPlayfieldCornerObjs[3].pos.x = rightX
  forestPlayfieldCornerObjs[3].pos.y = bottomY
}
//
// Bakes the outer-frame corner mask (inner quarter-circle cut) once per
// scene entry.
//
function loadPlayfieldCornerSprites(k) {
  if (k.getSprite(CORNER_SPRITE_OUTER)) return
  const outerCanvas = makeRoundedCornerCanvas(CORNER_RADIUS, OUTER_BG_HEX)
  k.loadSprite(CORNER_SPRITE_OUTER, outerCanvas)
  outerCanvas.width = 0
  outerCanvas.height = 0
}
//
// Quarter-circle cut-out corner canvas.
//
function makeRoundedCornerCanvas(radius, colorHex) {
  const rgb = forestRgb(colorHex)
  const size = radius * 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
  ctx.fillRect(0, 0, size, size)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(size, size)
  ctx.arc(size, size, radius, Math.PI, Math.PI * 1.5, false)
  ctx.closePath()
  ctx.fill()
  return canvas
}
//
// Draws one rotated corner mask in fixed screen space.
//
function drawPlayfieldCornerMask(k, x, y, angleDeg) {
  const size = CORNER_RADIUS * 2
  k.drawSprite({
    sprite: CORNER_SPRITE_OUTER,
    pos: k.vec2(x, y),
    anchor: 'topleft',
    angle: angleDeg,
    width: size,
    height: size,
    fixed: true
  })
}
//
// Draws one shared-atlas decor tile (a rock or mushroom variant) at a live
// game object's own pos/angle/opacity/color — used instead of a plain
// k.sprite() component so many small decor pieces can share one texture.
//
function drawDecorAtlasSprite(k, baked, pos, anchor, angle, opacity, color) {
  if (!baked?.name) return
  k.drawSprite({
    sprite: baked.name,
    pos,
    anchor,
    angle,
    opacity,
    color,
    width: baked.tileW,
    height: baked.tileH,
    quad: baked.quad
  })
}
function tagGroundPlatform(platform, sound) {
  platform.onCollide('player', () => {
    sound._l2Surface = null
    sound._forestSurface = 'ground'
  })
}
//
// Marks wood surface on hero contact so landing/step sounds fire in the same frame.
//
function tagWoodPlatform(platform, sound) {
  platform.onCollide('player', () => {
    sound._l2Surface = 'wood'
    sound._forestSurface = 'wood'
  })
}
//
// Ground stones — the sheet's ground stones (forestGroundStones()), each
// round of them in a new random order, scattered at random along the whole
// strip the centipede runs on (one stone per even share of it, anywhere in
// that share), a few of them in front of the hero; none but small ones on
// the strip where the knocked apple lands (appleSpan), none round the water
// flower. The strip ends short of the cave mouth, so no stone lies
// above the entrance; none in the crack's decor gap either.
//
function createForestRocks(k, decorAtlas, bounds, appleSpan, groundLine) {
  let plans = groundStonePlansByK.get(k)
  if (!plans) {
    plans = planForestRocks(bounds, appleSpan)
    groundStonePlansByK.set(k, plans)
  }
  return plans.map(plan => placeGroundStone(k, plan, decorAtlas, groundLine))
}
//
// Where the stones lie and their baked pictures, chosen and baked once per
// live k: a scene restart lays the same stones again instead of baking
// them all over in one frame.
//
function planForestRocks(bounds, appleSpan) {
  const plans = []
  const stones = forestGroundStones()
  if (!stones.length) return plans
  const step = (bounds.maxX - bounds.minX) / GROUND_STONE_COUNT
  let round = []
  for (let i = 0; i < GROUND_STONE_COUNT; i++) {
    round.length || (round = shuffledCopy(stones))
    const x = bounds.minX + step * (i + Math.random())
    const front = i % GROUND_STONE_FRONT_EVERY === GROUND_STONE_FRONT_EVERY - 1
    const plan = isCrackDecorExcluded(x, WORLD_W) ? null : planGroundStone(x, round.pop(), bounds, front, appleSpan)
    plan && plans.push(plan)
  }
  return [...plans, ...planForestPebbles(bounds, appleSpan)]
}
//
// The small pebbles, one per even step along the strip with a random place
// inside it, cycling through the bare stones in random order.
//
function planForestPebbles(bounds, appleSpan) {
  const plans = []
  const stones = forestBareStones()
  if (!stones.length) return plans
  const step = (bounds.maxX - bounds.minX) / GROUND_PEBBLE_COUNT
  let round = []
  for (let i = 0; i < GROUND_PEBBLE_COUNT; i++) {
    round.length || (round = shuffledCopy(stones))
    const x = bounds.minX + step * (i + Math.random())
    const plan = isCrackDecorExcluded(x, WORLD_W) ? null : planGroundPebble(x, round.pop(), bounds, appleSpan)
    plan && plans.push(plan)
  }
  return plans
}
//
// One pebble: a bare stone baked at a random height under the hero's leg.
//
function planGroundPebble(x, stone, bounds, appleSpan) {
  const height = GROUND_PEBBLE_H_MIN + Math.random() * GROUND_PEBBLE_H_RANGE
  const sizeMul = height / (stone.canvas.height * forestGroundStoneScale())
  const canvas = bakeForestGroundStone(stone, Math.random, x * 3 | 0, sizeMul)
  return placeGroundStonePlan(canvas, x, bounds, false, appleSpan, GROUND_PEBBLE_SINK + Math.random() * GROUND_PEBBLE_SINK_RANGE)
}
//
// One ground stone standing on the ground line, sunk a little into it,
// wholly inside the strip, behind the hero or (front) smaller and in front
// of him. Null for a big stone that would lie on the apple's strip, and for
// any stone on the water flower's clear span.
//
function planGroundStone(x, stone, bounds, front, appleSpan) {
  const canvas = bakeForestGroundStone(stone, Math.random, x * 3 | 0, front ? GROUND_STONE_FRONT_SIZE : 1)
  const sink = GROUND_STONE_SINK + Math.random() * GROUND_STONE_SINK_RANGE + (front ? GROUND_STONE_FRONT_SINK : 0)
  //
  // One in front of him is let down till its underside is all in the ground:
  // his feet showed under the ones that taper to a side
  //
  const seat = front ? Math.max(sink, StoneSeat.sinkFor(canvas, canvas.height, () => canvas.height)) : sink
  return placeGroundStonePlan(canvas, x, bounds, front, appleSpan, seat)
}
//
// A baked stone's place on the ground line round x, sunk sink px, or null
// where it may not lie.
//
function placeGroundStonePlan(canvas, x, bounds, front, appleSpan, sink) {
  const half = canvas.width / 2
  const worldX = Math.max(bounds.minX + half, Math.min(bounds.maxX - half, x))
  const onAppleStrip = worldX + half >= appleSpan.x1 && worldX - half <= appleSpan.x2
  if (onAppleStrip && canvas.width >= GROUND_STONE_SMALL_W) return null
  if (Math.abs(worldX - STUMP_X) < STUMP_CLEAR_HALF + half && canvas.width >= GROUND_STONE_SMALL_W) return null
  if (LEFT_TREE_CLEAR_SPANS.some(span => worldX + half >= span.x1 && worldX - half <= span.x2)) return null
  return {
    canvas,
    front,
    worldX,
    posX: Math.round(worldX - half),
    posY: Math.round(FLOOR_Y + sink - canvas.height)
  }
}
//
// A planned stone in the shared decor atlas (a copy of its picture: the
// atlas build clears what it is given), off the draw list until its ground
// strip opens. A stone no taller than the hero's leg becomes part of the
// ground line (the feet step on it), so it lies behind the hero even when
// planned in front; a taller one only hides the line's pieces it stands in
// front of.
//
function placeGroundStone(k, plan, decorAtlas, groundLine) {
  const { canvas, front, posX, posY } = plan
  const low = ForestGroundLine.isLowPiece(groundLine, canvas, posY)
  const z = front && !low ? GROUND_STONE_FRONT_Z : GROUND_STONE_Z
  const obj = {
    pos: { x: posX, y: PLATFORM_HIDE_Y },
    z,
    hidden: true,
    opacity: 1,
    color: k.rgb(255, 255, 255),
    angle: 0,
    anchor: 'topleft',
    _baked: decorAtlas.register(copyCanvas(canvas)),
    _homeX: posX,
    _homeY: posY,
    _decorWorldX: plan.worldX,
    _cullX1: posX,
    _cullX2: posX + canvas.width,
    _detailRank: canvas.width < GROUND_STONE_SMALL_W ? 'small' : 'large',
    exists() {
      return true
    },
    moveTo(nx, ny) {
      this.pos.x = nx
      this.pos.y = ny
    }
  }
  ForestGroundLine.addPiece(groundLine, canvas, posX, posY, z, obj)
  return obj
}
//
// Two batched draw layers (z = 7 behind hero, z = 18.5 in front) for all
// shared-atlas ground stones and mushrooms, replacing ~50 individual Kaplay
// game objects in the scene tree while keeping exact painter's order.
//
function createGroundDecorAtlasLayers(k, inst, rockObjs, mushObjs) {
  const posScratch = k.vec2(0, 0)
  const backItems = [
    ...rockObjs.filter(o => o.z === GROUND_STONE_Z),
    ...mushObjs
  ]
  const frontItems = rockObjs.filter(o => o.z === GROUND_STONE_FRONT_Z)
  k.add([
    k.z(GROUND_STONE_Z),
    {
      draw() {
        drawGroundDecorAtlasList(k, inst, backItems, posScratch)
      }
    }
  ])
  frontItems.length > 0 && k.add([
    k.z(GROUND_STONE_FRONT_Z),
    {
      draw() {
        drawGroundDecorAtlasList(k, inst, frontItems, posScratch)
      }
    }
  ])
}
function drawGroundDecorAtlasList(k, inst, items, posScratch) {
  const { left, right } = visibleWorldXRange(inst)
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (item.hidden || item._cullX2 < left || item._cullX1 > right) continue
    posScratch.x = item.pos.x
    posScratch.y = item.pos.y
    drawDecorAtlasSprite(k, item._baked, posScratch, item.anchor, item.angle, item.opacity, item.color)
  }
}
function copyCanvas(src) {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  canvas.getContext('2d').drawImage(src, 0, 0)
  return canvas
}
//
// How much higher the centipede carries its body with the stick on its back.
//
function forestPredatorCarryLift(levelInst) {
  const mounted = levelInst.shoreFallTwigs?.twigs?.some(twig => twig.phase === 'predatorMount')
  return mounted ? PREDATOR_STICK_EXTRA_LIFT : 0
}
//
// The decor mushrooms' random generator: seeded once per live k, so a level
// restart (a death) lays the same mushrooms again and their shared atlas is
// reused instead of loaded anew (see createCanvasAtlasBuilder).
//
function forestMushroomRandom(k) {
  let seed = mushroomSeedByK.get(k)
  if (seed === undefined) {
    seed = Math.floor(Math.random() * MUSHROOM_SEED_RANGE)
    mushroomSeedByK.set(k, seed)
  }
  return createSeededRandom(seed)
}
//
// Mushrooms — value 5, excluded from water zone and from the lake's right
// bank MUSHROOM_SHORE_CLEAR px on from the water (its lip over the water:
// a mushroom there stood on the lake's very edge).
//
function createForestMushrooms(k, waterX1, waterX2, trampX, branchTrampX, decorAtlas, groundLine) {
  const objs = []
  const rng = forestMushroomRandom(k)
  const left = LEFT_MARGIN + 60
  //
  // Decor mushrooms stay left of the cave mouth (never above the entrance)
  //
  const right = getCrackZone(WORLD_W, FLOOR_Y).x1 - 88
  //
  // A random X is rejected while it falls inside the water band OR inside
  // the keep-out band around the trampoline mushroom (nothing may cover it).
  //
  const isBadSpot = (x) => (x >= waterX1 && x <= waterX2 + MUSHROOM_SHORE_CLEAR) ||
    Math.abs(x - trampX) <= TRAMP_MUSHROOM_CLEAR_HALF ||
    Math.abs(x - branchTrampX) <= TRAMP_MUSHROOM_CLEAR_HALF ||
    Math.abs(x - STUMP_X) <= STUMP_CLEAR_HALF ||
    LEFT_TREE_CLEAR_SPANS.some(span => x >= span.x1 - MUSHROOM_FLOWER_CLEAR_PAD && x <= span.x2 + MUSHROOM_FLOWER_CLEAR_PAD) ||
    isCrackDecorExcluded(x, WORLD_W)
  for (let i = 0; i < MUSHROOM_COUNT; i++) {
    const size = MUSHROOM_PICTURE_H_MIN + rng() * MUSHROOM_PICTURE_H_RANGE
    const bounds = forestMushroomBounds(0, 0, size)
    const totalW = Math.ceil(bounds.x2 - bounds.x1)
    const totalH = Math.ceil(bounds.y2 - bounds.y1)
    const capW = totalW
    const span = Math.max(40, right - left)
    let posX = left + rng() * span
    let safety = 0
    while (isBadSpot(posX) && safety < 40) {
      posX = left + rng() * span
      safety++
    }
    if (isBadSpot(posX)) continue
    //
    // One of the sheet's mushrooms (forest-mushrooms.js), its foot on the
    // canvas's ground row.
    //
    const mushColorCanvas = toCanvas({ width: totalW, height: totalH, pixelRatio: 1 }, (ctx) => {
      drawForestMushroom(ctx, { x: -bounds.x1, baseY: -bounds.y1, size, rng })
    })
    applyForestGameplaySharpBake(mushColorCanvas, posX * 2 + 2 | 0)
    const baked = decorAtlas.register(mushColorCanvas)
    //
    // Anchor at the base so whistle lean rotates around the ground, not the cap
    //
    const baseX = posX
    const baseY = FLOOR_Y + MUSHROOM_EXTRA_LOWER
    const halfW = totalW * 0.5
    const obj = {
      pos: { x: baseX, y: PLATFORM_HIDE_Y },
      z: MUSHROOM_Z,
      hidden: true,
      opacity: 1,
      color: k.rgb(255, 255, 255),
      angle: 0,
      leanAngle: 0,
      anchor: 'bot',
      _baked: baked,
      _side: posX >= TREE_X + TRUNK_EXCLUDE_HALF ? 'right' : 'left',
      _decorWorldX: posX,
      _homeX: baseX,
      _homeY: baseY,
      _cullX1: baseX - halfW - 6,
      _cullX2: baseX + halfW + 6,
      _detailRank: capW < 28 ? 'small' : 'large',
      _glowPhase: rng() * Math.PI * 2,
      exists() {
        return true
      },
      moveTo(nx, ny) {
        this.pos.x = nx
        this.pos.y = ny
      }
    }
    //
    // A mushroom no taller than the hero's leg bulges the ground line; a
    // taller one only hides what it stands in front of
    //
    ForestGroundLine.addPiece(groundLine, mushColorCanvas, baseX - totalW / 2, baseY - totalH, MUSHROOM_Z, obj)
    objs.push(obj)
  }
  return objs
}
//
// Mushroom trampoline — a mushroom picture (opts.mushroom, one of
// TrampMushroom.TRAMP_MUSHROOM) with its cap TRAMP_CAP_TOP_H over its foot.
// It squashes down as the hero lands on it (state.squash) and shakes while
// it endures.
//
function createMushroomTrampoline(k, trampX, floorY, zones, opts = {}) {
  const pitCaveTramp = Boolean(opts.pitCaveTramp)
  const gateBranchTramp = Boolean(opts.gateBranchTramp)
  const mushroom = opts.mushroom ?? TrampMushroom.TRAMP_MUSHROOM.BRANCH
  const sprite = TrampMushroom.bake(k, mushroom, TrampMushroom.widthForCapHeight(mushroom, TRAMP_CAP_TOP_H))
  const state = {
    squash: 0,
    cooldown: 0,
    x: trampX,
    homeX: trampX,
    floorY,
    pitCaveTramp,
    hasLegs: false,
    walkPhase: 0,
    leanAngle: 0
  }
  const colliderHome = { x: trampX - TRAMP_CAP_W / 2, y: floorY - TRAMP_TOTAL_H }
  const drawLayer = k.add([
    k.z(opts.drawZ ?? 6),
    {
      draw() {
        drawTrampoline(k, zones, state, sprite, { pitCaveTramp, gateBranchTramp })
      }
    }
  ])
  drawLayer.hidden = pitCaveTramp
    ? !isPitCaveTrampolineVisible(zones._sceneRef)
    : gateBranchTramp
      ? !isBranchTrampolineVisible(zones)
      : !isRightTrampolineVisible(zones)
  return { state, drawLayer, colliderHome, gateBranchTramp, pitCaveTramp, homeZ: drawLayer.z }
}
//
// The mushroom picture standing on its foot, squashed down while the
// landing presses it (or by the endure shake), leaning with its state.
//
function drawTrampoline(k, zones, state, sprite, kind) {
  if (!sprite) return
  if (kind.pitCaveTramp) {
    if (!isPitCaveTrampolineVisible(zones._sceneRef)) return
  } else if (kind.gateBranchTramp) {
    if (!isBranchTrampolineVisible(zones)) return
  } else if (!isRightTrampolineVisible(zones)) {
    return
  }
  const view = forestCameraViewXRange(k, zones._sceneRef, TRAMP_CAP_W)
  if (view && (state.x < view.x1 || state.x > view.x2)) return
  const enduring = Boolean(state.enduring)
  const angle = enduring ? 0 : (state.leanAngle || 0)
  const look = TrampMushroom.squeezeLook(sprite, state, state._lookScratch ?? (state._lookScratch = { sprite, frame: 0 }))
  const scaleY = enduring
    ? (state.endureScaleY || 1)
    : (state.squash > 0.01 ? 1 - state.squash * TRAMP_SQUASH_DRAW : 1)
  state.hasLegs && drawTrampolineLegs(k, state, state.floorY)
  const pos = state._posScratch ?? (state._posScratch = k.vec2(0, 0))
  const scaleVec = state._scaleScratch ?? (state._scaleScratch = k.vec2(1, 1))
  pos.x = state.x + (state.endureShakeX || 0)
  pos.y = state.floorY + TRAMP_SINK_Y
  scaleVec.x = 1
  scaleVec.y = scaleY
  k.drawSprite({
    sprite: enduring ? sprite : look.sprite,
    frame: enduring ? 0 : look.frame,
    pos,
    anchor: 'bot',
    scale: scaleVec,
    angle
  })
}
//
// A trampoline's idle squeeze; its snap back is heard only while it shows
// on screen, quieter the farther it is from the hero (TRAMP_SNAP_HEAR px:
// gone).
//
function tickTrampIdleSqueeze(k, inst, state, visible) {
  if (!TrampMushroom.tickIdleSqueeze(state, k.dt()) || !visible) return
  const view = forestCameraViewXRange(k, inst, 0)
  const onScreen = !view || (state.x > view.x1 && state.x < view.x2)
  onScreen && Sound.playTrampMushroomSnap(inst.sound, Sound.heard(inst.sound, state.x, state.floorY, TRAMP_SNAP_HEAR), state.x)
}
//
// Walking legs — alternating stride with a short shin kick
//
function drawTrampolineLegs(k, state, floorY) {
  const phase = state.walkPhase || 0
  const stride = Math.sin(phase)
  const stride2 = Math.sin(phase + Math.PI)
  const legC = k.rgb(DECOR_OUTLINE_RGB.r, DECOR_OUTLINE_RGB.g, DECOR_OUTLINE_RGB.b)
  const footC = k.rgb(VOID.r, VOID.g, VOID.b)
  const s = TRAMP_SIZE_SCALE
  drawOneTrampLeg(k, state.x - 9 * s, floorY, stride, legC, footC, s)
  drawOneTrampLeg(k, state.x + 9 * s, floorY, stride2, legC, footC, s)
}
function drawOneTrampLeg(k, hipX, floorY, stride, legC, footC, scale = 1) {
  const kneeX = hipX + stride * 5 * scale
  const kneeY = floorY - 10 * scale - Math.max(0, -stride) * 4 * scale
  const footX = hipX + stride * 9 * scale
  const footY = floorY - 1
  k.drawLine({
    p1: k.vec2(hipX, floorY - 14 * scale),
    p2: k.vec2(kneeX, kneeY),
    width: 3.2 * scale,
    color: legC
  })
  k.drawLine({
    p1: k.vec2(kneeX, kneeY),
    p2: k.vec2(footX, footY),
    width: 2.6 * scale,
    color: legC
  })
  k.drawEllipse({
    pos: k.vec2(footX + 2 * scale, footY),
    radiusX: 5.5 * scale,
    radiusY: 2.4 * scale,
    color: footC
  })
}
//
// Water — see-through fill bounded by the wave polygon, over the bed layer
// (murk, sandy bed, pebbles) and the swaying algae.
//
function createWater(k, x1, x2Core, zones) {
  const lake = Lake.create({
    k,
    x1,
    x2Core,
    surfaceY: WATER_SURFACE_Y,
    floorY: FLOOR_Y,
    spriteKey: LAKE_SPRITE_KEY,
    waterStartX: EyeFlower.islandShoreWorldX(x1, WATER_SURFACE_Y),
    bedStones: forestLakeBedStones(),
    bankHollow: LAKE_BANK_HOLLOW_PX
  })
  lake.x2Bake = x1 + lake.bakeSpan
  zones._lake = lake
  zones._lakeBubbles = LakeBubbles.create({ k, lake })
  k.add([
    k.z(LAKE_BED_Z),
    {
      draw() {
        isLakeLayerVisible(k, zones, lake) && Lake.drawBed(k, lake)
      }
    }
  ])
  k.add([
    k.z(LAKE_ALGAE_Z),
    {
      draw() {
        isLakeLayerVisible(k, zones, lake) && shows(zones._sceneRef, Layers.LAYER.ALGAE) && Lake.drawAlgae(k, lake)
      }
    }
  ])
  const layer = k.add([
    k.z(LAKE_Z),
    {
      draw() {
        drawForestLakeFill(k, zones, lake)
      }
    }
  ])
  //
  // Stay off the draw list until the left-of-tree water zone opens.
  //
  layer.hidden = !zones.water
  return layer
}
//
// The lake's see-through water, then the bubbles rising in it.
//
function drawForestLakeFill(k, zones, lake) {
  if (!isLakeLayerVisible(k, zones, lake)) return
  Lake.drawFill(k, lake)
  LakeBubbles.onDraw(zones._lakeBubbles)
}
//
// True while the lake is open and any part of it is on screen.
//
function isLakeLayerVisible(k, zones, lake) {
  return !!zones.water && isLakeFillInCameraView(k, zones._sceneRef, lake.x1, lake.x2Bake)
}
//
// Shared lake bed depth at normalized x (0 = left/deep, 1 = right/shallow)
//
function isLakeFillInCameraView(k, sc, x1, x2) {
  const view = forestCameraViewXRange(k, sc, LAKE_SURFACE_CULL_MARGIN)
  return !view || !(x2 < view.x1 || x1 > view.x2)
}
//
// Visible world X range of the forest camera (null before the camera exists,
// which callers treat as "everything visible").
//
function forestCameraViewXRange(k, sc, margin) {
  const cam = sc?.camera
  if (!cam) return null
  const halfW = cam.viewW / (2 * (cam.zoom || 1)) + margin
  const camX = k.getCamPos().x
  return { x1: camX - halfW, x2: camX + halfW }
}
//
// Lake surface world Y at a world X (the water's waves), the still water
// line before the lake exists.
//
function lakeSurfaceWorldYAt(inst, worldX) {
  const lake = inst.zones?._lake
  return lake ? Lake.surfaceAt(lake, worldX) : WATER_SURFACE_Y
}
//
// Full hero blit while the default sprite stays hidden in the pit (high-z draw pass).
//
function drawForestPitCaveHeroForeground(inst) {
  if (!inst.pitCaveHeroForeground) return
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  Hero.drawHero(hero)
}
//
// Draws only the hero pixels above the lake surface (default sprite stays
// hidden); once he has drowned he is gone (broken into fireflies).
//
function drawForestDrownHeroClipped(inst) {
  if (!inst.forestDrownHeroClipLock || inst.deathHandled) return
  const hero = inst.heroInst
  const char = hero.character
  if (!char?.pos) return
  const k = inst.k
  const surfaceY = lakeSurfaceWorldYAt(inst, char.pos.x)
  const outline = drownSprite(inst)
  const layers = []
  k.getSprite(outline) && layers.push({ sprite: outline, opacity: 1 })
  if (!layers.length) return
  const scale = char.scale?.x ?? 1
  const fullH = Hero.HERO_BAKE_SPRITE_SIZE * scale
  const fullW = fullH
  const halfH = fullH * 0.5
  const topY = char.pos.y - halfH
  const bottomY = char.pos.y + halfH
  //
  // Fully submerged — nothing should draw below the wave (avoid painting the
  // whole hidden sprite once the sink tween has passed the surface).
  //
  if (topY >= surfaceY - 0.25) return
  if (bottomY <= surfaceY + 0.25) return
  if (surfaceY >= bottomY) return
  let visibleH = fullH
  let drawY = char.pos.y
  let quad = null
  if (surfaceY > topY) {
    visibleH = surfaceY - topY
    if (visibleH <= 0) return
    quad = { x: 0, y: 0, w: 1, h: visibleH / fullH }
    drawY = topY + visibleH * 0.5
  }
  const baseOpacity = char.opacity ?? 1
  for (const layer of layers) {
    const opts = {
      sprite: layer.sprite,
      pos: k.vec2(char.pos.x + drownShakeX(inst), drawY),
      anchor: 'center',
      width: fullW,
      height: visibleH,
      flipX: char.flipX,
      opacity: baseOpacity * layer.opacity
    }
    quad && (opts.quad = quad)
    k.drawSprite(opts)
  }
}
//
// Part of the drowning hero below the wave, under the water fill so it reads
// through the tint (the part above is drawn by drawForestDrownHeroClipped),
// with his legs standing as in idle. He sinks behind the lake's floor:
// all of him is drawn only between the water line and the floor's far rim
// (a stencil mask along that rim), so legs first he goes out of sight
// behind the sand, never in front of it.
//
function drawForestDrownHeroUnderwater(inst) {
  if (!inst.forestDrownHeroClipLock || inst.deathHandled) return
  const char = inst.heroInst?.character
  if (!char?.pos || !inst.zones._lake) return
  if (!inst.k.getSprite(drownSprite(inst))) return
  inst.drownDraws ??= { hero: () => drawDrownHeroUnderWave(inst), mask: () => drawDrownHeroMask(inst) }
  inst.k.drawMasked(inst.drownDraws.hero, inst.drownDraws.mask)
}
//
// The sinking hero's picture: his idle frame, his eyes darting about in a
// panic (Hero.panicSprite) — shut till the first dart.
//
function drownSprite(inst) {
  const hero = inst.heroInst
  return inst.drownLook ?? `${hero.spritePrefix || hero.type}_closed`
}
//
// How far across the sinking hero trembles now (Hero.panicShake; across
// only: his cut at the water line stays on it).
//
function drownShakeX(inst) {
  return inst.drownShake?.x ?? 0
}
//
// The sinking hero from the water line down, whole: his legs behind and in
// front of his body's part under the wave.
//
function drawDrownHeroUnderWave(inst) {
  const k = inst.k
  const char = inst.heroInst.character
  const fullH = Hero.HERO_BAKE_SPRITE_SIZE * (char.scale?.x ?? 1)
  const topY = char.pos.y - fullH * HALF
  const surfaceY = Math.max(topY, lakeSurfaceWorldYAt(inst, char.pos.x))
  const visibleH = topY + fullH - surfaceY
  const x = char.pos.x + drownShakeX(inst)
  const legs = { x, y: char.pos.y, groundY: char.pos.y + Hero.HERO_FEET_OFFSET_Y, flipX: char.flipX, opacity: char.opacity ?? 1 }
  inst.drownHeroLegs ??= Hero.createStandLegs(k)
  Hero.drawStandingHeroLegs(inst.drownHeroLegs, legs, false)
  visibleH > 0 && k.drawSprite({
    sprite: drownSprite(inst),
    pos: k.vec2(x, surfaceY + visibleH * HALF),
    anchor: 'center',
    width: fullH,
    height: visibleH,
    flipX: char.flipX,
    opacity: char.opacity ?? 1,
    quad: { x: 0, y: (surfaceY - topY) / fullH, w: 1, h: visibleH / fullH }
  })
  Hero.drawStandingHeroLegs(inst.drownHeroLegs, legs, true)
}
//
// Where the sinking hero shows: across his width, from over his head down
// to the lake floor's far rim (in strips DROWN_MASK_STEP px wide, each down
// to the rim there).
//
function drawDrownHeroMask(inst) {
  const k = inst.k
  const char = inst.heroInst.character
  const half = Hero.HERO_BAKE_SPRITE_SIZE * HALF
  const top = char.pos.y - half
  for (let x = char.pos.x - half; x < char.pos.x + half; x += DROWN_MASK_STEP) {
    const rim = forestLakeRimY(inst, x + DROWN_MASK_STEP * HALF)
    rim > top && k.drawRect({ pos: k.vec2(x, top), width: DROWN_MASK_STEP, height: rim - top })
  }
}
//
// Detects which surface the hero stands on.
//
function detectForestSurface(inst) {
  const hero = inst.heroInst?.character
  if (!hero?.pos) return 'air'
  const grounded = hero.isGrounded?.() ?? false
  if (!grounded) return 'air'
  const x = hero.pos.x
  const footY = hero.pos.y + SURFACE_DETECT_Y
  for (const s of inst.woodSurfaces) {
    if (x >= s.x1 - 8 && x <= s.x2 + 8 && footY >= s.y - 18 && footY <= s.y + s.h + 28) {
      return 'wood'
    }
  }
  if (isHeroOnForestWoodPerch(inst, hero)) return 'wood'
  if (EyeFlower.isOnIsland(inst.eyeFlower, x, footY)) return 'ground'
  if (footY >= FLOOR_Y - 30) return 'ground'
  return 'air'
}
//
// True when the given feet position sits on any wood surface (branch or log
// platform), regardless of the hero's grounded state that frame.
//
function isOverForestWoodSurface(inst, footX, footY) {
  const list = inst?.woodSurfaces
  if (!list) return false
  return list.some(s => footX >= s.x1 - WOOD_FOOT_X_PAD && footX <= s.x2 + WOOD_FOOT_X_PAD &&
    footY >= s.y - WOOD_FOOT_Y_PAD_ABOVE && footY <= s.y + s.h + WOOD_FOOT_Y_PAD_BELOW)
}
//
// True when hero feet are inside the lake band at floor level — the whole
// lake is deep now, drowning applies from the left margin to the right
// bank's footing: the bank bears him till his middle is
// LAKE_BANK_STAND_OVER px out past its lip, so he goes under clear of the
// lip, all of him left of it (the bank is drawn in front of what sinks).
//
function isInWaterZone(inst, x, footY) {
  if (isOnForestLakeDryFooting(inst, x, footY)) return false
  return x >= inst.lakeX1 && x <= inst.lakeX2 - LAKE_BANK_STAND_OVER && footY >= FLOOR_Y - 40
}
//
// The eye-flower island is the only dry footing inside the lake band.
//
function isOnForestLakeDryFooting(inst, x, footY) {
  return EyeFlower.isOnIsland(inst.eyeFlower, x, footY)
}
//
// The island and its plant exist only in the colour world once the lake is open.
//
function isForestEyeFlowerVisible(inst) {
  return !!inst.zones.water && shows(inst, Layers.LAYER.EYE_FLOWER)
}
//
// Hero body centre for the eye-flower to watch and reach (null while gone).
//
function forestEyeFlowerHeroPos(inst) {
  const char = inst.heroInst?.character
  if (!char?.pos || inst.drowning || inst.deathHandled || isForestHeroUnseen(inst)) return null
  return { x: char.pos.x, y: char.pos.y + FOREST_EYE_FLOWER_HERO_CENTER_DY }
}
//
// Visible world X span for culling full-width baked layers to the viewport.
//
function visibleWorldXRange(inst, extraPad = PARALLAX_DRAW_CULL_PAD) {
  const k = inst?.k
  if (!k) return { left: -Infinity, right: Infinity }
  const camX = k.getCamPos().x
  const zoom = inst.camera?.zoom || 1
  const half = (inst.camera?.viewW || VIEW_W) / (2 * zoom) + extraPad
  return { left: camX - half, right: camX + half }
}
//
// Draws only the on-screen slice of a world-anchored sprite (0..WORLD_W).
//
function drawWorldSpriteClipped(k, inst, earth, opacity = 1) {
  const { left: visLeft, right: visRight } = visibleWorldXRange(inst)
  const clipLeft = Math.max(0, visLeft)
  const clipRight = Math.min(WORLD_W, visRight)
  if (clipRight <= clipLeft + 1) return
  const cutout = forestPitEarthBandCutoutForInst(inst)
  if (cutout && cutout.leftX < clipRight && cutout.rightX > clipLeft) {
    const leftEnd = Math.min(clipRight, cutout.leftX)
    leftEnd > clipLeft + 1 &&
      drawWorldSpriteSlice(k, clipLeft, leftEnd, earth, opacity)
    const rightStart = Math.max(clipLeft, cutout.rightX)
    clipRight > rightStart + 1 &&
      drawWorldSpriteSlice(k, rightStart, clipRight, earth, opacity)
    return
  }
  drawWorldSpriteSlice(k, clipLeft, clipRight, earth, opacity)
}
//
// One horizontal slice of the earth sprite ({sprite, y, h}: world top, height).
//
function drawWorldSpriteSlice(k, x1, x2, earth, opacity = 1) {
  const w = x2 - x1
  const opts = {
    sprite: earth.sprite,
    pos: k.vec2(x1, earth.y),
    width: w,
    height: earth.h,
    quad: { x: x1 / WORLD_W, y: 0, w: w / WORLD_W, h: 1 },
    anchor: 'topleft'
  }
  opacity < 0.999 && (opts.opacity = opacity)
  k.drawSprite(opts)
}
//
// Draws only the on-screen slice of one parallax layer sprite, split into
// baked columns so fully transparent rows are skipped. Rows at or below
// bottomWorldY are hidden by an opaque nearer layer and are not drawn.
//
function drawParallaxLayerSlice(inst, layer, spriteName, opacity = 1, rgbTint = null, bottomWorldY = Infinity) {
  const k = inst.k
  const drawX = ForestCamera.getParallaxDrawX(inst.camera, layer.speed, layer.bleed)
  const pad = ForestCamera.getParallaxLayerPad(inst.camera, layer.speed, layer.bleed)
  const spriteW = WORLD_W + pad * 2
  const { left: visLeft, right: visRight } = visibleWorldXRange(inst)
  const sx0 = Math.max(visLeft, drawX) - drawX
  const sx1 = Math.min(visRight, drawX + spriteW) - drawX
  if (sx1 <= sx0 + 1) return
  const slice = inst._parSlice ?? (inst._parSlice = {})
  slice.sprite = spriteName
  slice.drawX = drawX
  slice.spriteW = spriteW
  slice.worldY = layer.worldY
  slice.worldH = layer.worldH
  slice.opacity = opacity
  slice.color = rgbTint ? k.rgb(rgbTint.r, rgbTint.g, rgbTint.b) : null
  const yLimit = Math.min(layer.worldH, bottomWorldY - layer.worldY)
  const cols = parallaxColumnBoundsByK.get(k)?.get(spriteName)
  if (!cols) {
    drawParallaxColumnRun(k, slice, sx0, sx1, 0, yLimit)
    return
  }
  drawParallaxColumns(k, slice, cols, sx0, sx1, yLimit)
}
//
// Walks the visible baked columns and merges neighbours with identical
// vertical bounds into one draw — all runs share one texture, so they stay
// in a single GPU batch.
//
function drawParallaxColumns(k, slice, cols, sx0, sx1, yLimit) {
  const c0 = Math.max(0, Math.floor(sx0 / PAR_COLUMN_W))
  const c1 = Math.min(cols.count - 1, Math.floor((sx1 - 1) / PAR_COLUMN_W))
  let runX = sx0
  let runY0 = 0
  let runY1 = 0
  for (let c = c0; c <= c1; c++) {
    const y0 = cols.top[c]
    const y1 = Math.min(cols.bottom[c], yLimit)
    if (y0 === runY0 && y1 === runY1) continue
    const x0 = Math.max(sx0, c * PAR_COLUMN_W)
    drawParallaxColumnRun(k, slice, runX, x0, runY0, runY1)
    runX = x0
    runY0 = y0
    runY1 = y1
  }
  drawParallaxColumnRun(k, slice, runX, sx1, runY0, runY1)
}
//
// One sprite-space rectangle [x0, x1) × [y0, y1) of a parallax layer, cut
// at its tiles' edges.
//
function drawParallaxColumnRun(k, slice, x0, x1, y0, y1) {
  if (x1 <= x0 || y1 <= y0) return
  const last = Math.floor((x1 - 1) / PAR_TILE_W)
  for (let t = Math.floor(x0 / PAR_TILE_W); t <= last; t++) {
    const tileX = t * PAR_TILE_W
    drawParallaxTileRun(k, slice, t, Math.max(x0, tileX) - tileX, Math.min(x1, tileX + PAR_TILE_W) - tileX, y0, y1)
  }
}
//
// One rectangle inside one tile (tile-space x0..x1).
//
function drawParallaxTileRun(k, slice, tile, x0, x1, y0, y1) {
  const w = x1 - x0
  const h = y1 - y0
  const texW = Math.min(PAR_TILE_W, slice.spriteW - tile * PAR_TILE_W) + PAR_TILE_PAD * 2
  const texH = slice.worldH + PAR_TILE_PAD * 2
  const opts = {
    sprite: parallaxTileName(slice.sprite, tile),
    pos: k.vec2(slice.drawX + tile * PAR_TILE_W + x0, slice.worldY + y0),
    width: w,
    height: h,
    quad: { x: (x0 + PAR_TILE_PAD) / texW, y: (y0 + PAR_TILE_PAD) / texH, w: w / texW, h: h / texH },
    anchor: 'topleft'
  }
  slice.opacity < 0.999 && (opts.opacity = slice.opacity)
  slice.color && (opts.color = slice.color)
  k.drawSprite(opts)
}
//
// World Y from which the opaque near row hides everything behind it across
// the whole visible slice (deepest solid column top wins).
//
function parallaxNearOccluderWorldY(inst) {
  const layer = PAR_LAYER_NEAR
  const cols = parallaxColumnBoundsByK.get(inst.k)?.get(layer.color)
  if (!cols?.solidTop) return Infinity
  const drawX = ForestCamera.getParallaxDrawX(inst.camera, layer.speed, layer.bleed)
  const { left, right } = visibleWorldXRange(inst)
  const c0 = Math.max(0, Math.floor((left - drawX) / PAR_COLUMN_W))
  const c1 = Math.min(cols.count - 1, Math.floor((right - drawX) / PAR_COLUMN_W))
  if (c1 < c0) return Infinity
  let solid = 0
  for (let c = c0; c <= c1; c++) {
    solid = Math.max(solid, cols.solidTop[c])
  }
  return layer.worldY + solid
}
//
// Draws one parallax layer as a single opaque colour slice. Rows behind the
// near row are culled below the near row's solid top.
//
function drawParallaxLayer(inst, layer) {
  const occluderY = layer === PAR_LAYER_NEAR ? Infinity : inst._parOccluderY ?? Infinity
  drawParallaxLayerSlice(inst, layer, layer.color, 1, null, occluderY)
}
//
// Settled colour world: renders the sky+far and mid tree rows into a
// half-resolution framebuffer (same camera, viewport scaled down) and blits
// it once over the whole screen. Nothing is drawn before this in the frame,
// and the framebuffer clears to the same backdrop as the screen, so the
// blit is equivalent to drawing those layers directly at a quarter of the
// fill cost.
//
// Those layers only move with the camera. While the camera moves (a window
// smaller than the playfield follows the hero) they are drawn straight to the
// screen: switching the render target every frame flushes and reloads the
// screen's tiles on Apple and mobile GPUs and drops the frame rate. Once the
// view has stood still for PAR_STILL_FRAMES the framebuffer is drawn once and
// only blitted from then on.
//
function drawForestParallaxBackdropOffscreen(inst) {
  const k = inst.k
  const offscreen = forestParallaxOffscreenCanvas(k)
  const occluderY = parallaxNearOccluderWorldY(inst)
  const cam = k.getCamPos()
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const key = inst._parBackdropKey ??= { canvas: null, x: NaN, y: NaN, zoom: NaN, occluderY: NaN, still: 0, cached: false }
  const stale = key.canvas !== offscreen || key.x !== cam.x || key.y !== cam.y || key.zoom !== zoom ||
    key.occluderY !== occluderY
  inst._parOffscreen = offscreen
  inst._parOccluderY = occluderY
  if (stale) {
    key.canvas = offscreen
    key.x = cam.x
    key.y = cam.y
    key.zoom = zoom
    key.occluderY = occluderY
    key.still = 0
    key.cached = false
  }
  key.still++
  if (!key.cached && key.still >= PAR_STILL_FRAMES) {
    inst._drawParBackdrop ??= () => drawForestParallaxBackdropLayers(inst)
    offscreen.draw(inst._drawParBackdrop)
    key.cached = true
  }
  key.cached ? drawForestParallaxBackdropBlit(inst) : drawForestParallaxBackdropDirect(inst)
}
//
// Moving view: the backdrop layers go straight to the screen, same camera.
//
function drawForestParallaxBackdropDirect(inst) {
  drawSkyUnderlay(inst)
  drawParallaxLayer(inst, PAR_LAYER_FAR)
  drawParallaxLayer(inst, PAR_LAYER_MID)
}
//
// Blits the half-resolution backdrop. The near row hides everything below
// its solid top, so the blit stops there instead of filling the ground.
// drawCanvas flips the framebuffer around the full screen height, so a
// shorter quad is shifted up by the cropped amount and samples the top
// of the texture (high UV, which lands on screen y = 0).
//
function drawForestParallaxBackdropBlit(inst) {
  const k = inst.k
  const fullH = k.height()
  const cropH = forestParallaxBackdropScreenH(inst)
  if (cropH >= fullH - 1) {
    k.drawCanvas({
      canvas: inst._parOffscreen,
      width: k.width(),
      height: fullH,
      fixed: true
    })
    return
  }
  const frac = cropH / fullH
  const pos = inst._parBlitPos ??= k.vec2(0, 0)
  pos.x = 0
  pos.y = cropH - fullH
  const quad = inst._parBlitQuad ??= { x: 0, y: 0, w: 1, h: 1 }
  quad.y = 1 - frac
  quad.h = frac
  k.drawCanvas({
    canvas: inst._parOffscreen,
    pos,
    width: k.width(),
    height: cropH,
    quad,
    fixed: true
  })
}
//
// Screen-space height of the backdrop that is not covered by the near row.
//
function forestParallaxBackdropScreenH(inst) {
  const worldY = inst._parOccluderY
  if (!Number.isFinite(worldY)) return inst.k.height()
  const screenY = forestWorldToScreenY(inst, worldY) + PAR_BACKDROP_CROP_PAD
  return Math.max(1, Math.min(inst.k.height(), Math.ceil(screenY)))
}
//
// Kaplay's camera is centre-anchored: world Y maps to screen Y around camPos.
//
function forestWorldToScreenY(inst, worldY) {
  const k = inst.k
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.y : scale) || 1
  return (worldY - k.getCamPos().y) * zoom + k.height() / 2
}
//
// Offscreen pass body — runs with the framebuffer bound.
//
function drawForestParallaxBackdropLayers(inst) {
  inst._parOffscreen.clear()
  drawSkyUnderlay(inst)
  drawParallaxLayer(inst, PAR_LAYER_FAR)
  drawParallaxLayer(inst, PAR_LAYER_MID)
}
//
// Offscreen backdrop framebuffer for the live engine, recreated when the
// native window size changes.
//
function forestParallaxOffscreenCanvas(k) {
  const w = Math.max(1, Math.ceil(k.width() * PAR_OFFSCREEN_SCALE))
  const h = Math.max(1, Math.ceil(k.height() * PAR_OFFSCREEN_SCALE))
  const cached = parallaxOffscreenByK.get(k)
  if (cached && cached.width === w && cached.height === h) return cached
  cached?.free()
  const canvas = k.makeCanvas(w, h)
  enableCanvasLinearFilter(canvas)
  parallaxOffscreenByK.set(k, canvas)
  return canvas
}
//
// Kaplay creates framebuffer textures with the engine's crisp (nearest)
// filter; the upscaled backdrop needs bilinear sampling or every half-res
// texel turns into a hard 2×2 block.
//
function enableCanvasLinearFilter(canvas) {
  const tex = canvas.fb.tex
  const gl = tex.ctx.gl
  tex.bind()
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  tex.unbind()
}
//
// Pit mouth gap for onDraw earth/static layers (includes floor extended west).
//
function forestPitEarthBandCutoutForInst(inst) {
  const pit = inst.pit
  if (!pit?.zone) return null
  return getForestPitEarthBandMouthCutoutForPit(pit)
}
//
// Pit interior is painted at the start of onDrawWorld; the cave hero blit uses
// PIT_CAVE_HERO_FOREGROUND_Z so it stacks above mouth rocks and forest decor.
//
function ensureForestPitDrawLayer(inst) {
  inst._forestPitDrawInOnDrawWorld = true
}
//
// Paints the open cave and interior rocks at a low z-index.
//
function drawForestPitPass(inst) {
  if (!inst.pit) return
  const k = inst.k
  drawForestPitInteriorVoidBackdrop(inst, k)
  drawForestPit(k, inst.pit)
}
//
// Fills the earth-band cutout with cave void — never light playfield gray inside
// the open pit (that read as a wall in front of the hero).
//
function drawForestPitInteriorVoidBackdrop(inst, k) {
  const pit = inst.pit
  if (!pit?.collapsed || !pit.zone) return
  const { leftX, rightX } = getForestPitEarthBandMouthCutoutForPit(pit)
  const { left: visLeft, right: visRight } = visibleWorldXRange(inst)
  if (rightX <= visLeft || leftX >= visRight) return
  const w = rightX - leftX
  const interiorH = pit.zone.depth
  const voidRgb = forestCaveEarthDeepRgb()
  interiorH > 0 && k.drawRect({
    pos: k.vec2(leftX, pit.floorY),
    width: w,
    height: interiorH,
    color: k.rgb(voidRgb.r, voidRgb.g, voidRgb.b)
  })
}
function drawForestPitCutoutBelowFloorFill(inst, k) {
  const pit = inst.pit
  if (!pit?.collapsed || !pit.zone) return
  const bottomY = pit.floorY + pit.zone.depth
  const bandEndY = pit.floorY + CAVE_BAND_H
  if (bandEndY <= bottomY) return
  const { leftX, rightX } = getForestPitEarthBandMouthCutoutForPit(pit)
  const { left: visLeft, right: visRight } = visibleWorldXRange(inst)
  const clipLeft = Math.max(leftX, visLeft)
  const clipRight = Math.min(rightX, visRight)
  if (clipRight <= clipLeft) return
  //
  // Prefer the same baked static-earth slice the strip left of the cave uses
  // (film grain included).
  //
  if (k.getSprite(BG_STATIC_COLOR)) {
    drawWorldSpriteBandSlice(k, clipLeft, clipRight, bottomY, bandEndY, inst.earth ?? FOREST_PLAIN_EARTH)
    return
  }
  const rgb = forestPitBelowCaveEarthRgb()
  k.drawRect({
    pos: k.vec2(clipLeft, bottomY),
    width: clipRight - clipLeft,
    height: bandEndY - bottomY,
    color: k.rgb(rgb.r, rgb.g, rgb.b)
  })
}
//
// Earth-band fill under the cave floor — bottom tone of the baked static band.
//
function forestPitBelowCaveEarthRgb() {
  return forestGroundEarthBottomLayerRgb()
}
//
// Horizontal and vertical slice of the earth sprite ({sprite, y, h}).
//
function drawWorldSpriteBandSlice(k, x1, x2, y1, y2, earth, opacity = 1) {
  const w = x2 - x1
  const h = y2 - y1
  if (w <= 0 || h <= 0) return
  const opts = {
    sprite: earth.sprite,
    pos: k.vec2(x1, y1),
    width: w,
    height: h,
    quad: {
      x: x1 / WORLD_W,
      y: (y1 - earth.y) / earth.h,
      w: w / WORLD_W,
      h: h / earth.h
    },
    anchor: 'topleft'
  }
  opacity < 0.999 && (opts.opacity = opacity)
  k.drawSprite(opts)
}
//
// Merges the earth band and the static decor under the ground line into one
// sprite (forest-earth-merge.js), back to front in the order their z drew
// them: the small plants' roots, buoy stalks, left tree roots, the bug's tunnel,
// bomb tree roots, shore tree roots. Decor over the open cave stays apart.
//
function mergeForestEarth(inst, leftTree) {
  const k = inst.k
  const pitSpan = forestPitEarthSpan(k, inst.pit)
  //
  // The bomb trees' greens stand only once their sprites are baked, here.
  //
  const bombRoots = BombTree.undergroundLayers(inst.earTrees)
  const earth = EarthMerge.create({
    k,
    band: BG_STATIC_COLOR,
    bandY: PAR_STATIC_WORLD_Y,
    layers: [
      ...PlantRoots.layers(k, rootedForestPlants(inst, pitSpan), FLOOR_Y),
      ...ChainBuoy.undergroundLayers(inst.chainBuoys),
      ...leftTreeRootLayers(leftTree),
      ...AppleBug.undergroundLayers(inst.appleBug),
      ...bombRoots,
      ...shoreTreeRootLayers(inst)
    ],
    excludeSpans: pitSpan ? [pitSpan] : []
  })
  EarthMerge.markMerged([inst.chainBuoys, inst.appleBug, inst.earTrees, inst.shoreTree], earth)
  return earth
}
//
// Every plant of the ground with small roots of its own, clear of the open
// cave (what reaches into that is never merged into the earth).
//
function rootedForestPlants(inst, pitSpan) {
  const plants = [...ForestFloor.rootedPlants(inst.forestFloor), ...inst.plantSway.rooted, ...inst.grass.tufts]
  return pitSpan ? plants.filter(plant => plant.x < pitSpan.x1 - PLANT_ROOTS_PIT_GAP) : plants
}
//
// The trees' roots under the ground (the left tree's, the bomb trees',
// the shore tree's) as static layers: the stalk-eyes' roots keep clear of
// them (ChainBuoy.clearRoots).
//
function forestTreeRootLayers(inst, leftTree) {
  return [...leftTreeRootLayers(leftTree), ...BombTree.undergroundLayers(inst.earTrees), ...shoreTreeRootLayers(inst)]
}
function leftTreeRootLayers(leftTree) {
  return leftTree ? [{ sprite: leftTree.roots.sprite, x: leftTree.roots.x, y: leftTree.roots.y }] : []
}
function shoreTreeRootLayers(inst) {
  return inst.shoreTree ? ShoreTree.undergroundLayers(inst.shoreTree) : []
}
//
// Cave rocks/pebbles/seams — a layer over the tree roots (z PIT_CAVE_WALL_STONES_Z), so earth-band fills never clip them.
//
function drawForestPitCaveRocksOverEarthBand(inst) {
  const pit = inst.pit
  if (!pit) return
  drawForestPitCaveForegroundDecor(inst.k, pit)
  drawForestPitCaveSeamCoverRocks(inst.k, pit)
}
//
// Main draw — the world layers (the cave's stones are their own layer).
//
function onDraw(inst) {
  onDrawWorld(inst)
}
//
// World-layer draw pass (everything that scrolls with the camera).
//
function onDrawWorld(inst) {
  const k = inst.k
  //
  // Back-to-front: everything behind the near forest row goes through one
  // half-resolution offscreen pass, then the near row (its bushes are baked
  // onto its trees). Parallax tree sprites extend below the ground line, so
  // the baked static earth+underground sprite covers that bleed in one draw.
  //
  shows(inst, Layers.LAYER.BACKDROP) && drawForestParallaxRows(inst)
  drawWorldSpriteClipped(k, inst, inst.earth ?? FOREST_PLAIN_EARTH, 1)
  drawEdgeEarth(inst)
  drawForestPitCutoutBelowFloorFill(inst, k)
  drawForestPitMouthEarthGapFill(inst, k)
  //
  // Last in onDrawWorld — earth/static/parallax must not repaint over the pit;
  // pixel-snapped cave bake avoids a shimmering left wall while the hero jumps.
  //
  inst._forestPitDrawInOnDrawWorld && inst.pit && drawForestPitPass(inst)
}
//
// The forest behind the level: the far rows, then the near one.
//
function drawForestParallaxRows(inst) {
  drawForestParallaxBackdropOffscreen(inst)
  drawParallaxLayer(inst, PAR_LAYER_NEAR)
}
//
// The earth strip left of the playfield, only while the view reaches there.
//
function drawEdgeEarth(inst) {
  const k = inst.k
  if (visibleWorldXRange(inst, 0).left >= LEFT_MARGIN || !k.getSprite(BG_EDGE_EARTH)) return
  const pos = inst._edgeEarthPos ??= k.vec2(LEFT_MARGIN - EDGE_EARTH_W, PAR_STATIC_WORLD_Y)
  k.drawSprite({ sprite: BG_EDGE_EARTH, pos, anchor: 'topleft' })
}
function drawPlayfieldBottomCornerOverlay(inst) {
  const k = inst.k
  const transitionOverlay = k._transitionOverlay
  if (!PLAYFIELD_ROUNDED || (transitionOverlay?.exists?.() && transitionOverlay.opacity > 0.02)) return
  const { bottomY, leftX, rightX } = playfieldCornerPositions()
  drawPlayfieldCornerMask(k, leftX, bottomY, 270)
  drawPlayfieldCornerMask(k, rightX, bottomY, 180)
}
//
// Flat earth in the pit mouth cutout (earth band only) — matches the strip
// left of the cave; drawn in onDrawWorld before the pit void, not over the
// cave interior in onDraw. When the baked earth slice already covers the band
// below the pit floor and drawForestPitPass paints the void, both rects are
// redundant and skipped so no extra primitive batch is emitted.
//
function drawForestPitMouthEarthGapFill(inst, k) {
  if (!inst.zones.predatorAwake) return
  const pit = inst.pit
  if (!pit?.collapsed || !pit.zone) return
  const { leftX, rightX } = getForestPitEarthBandMouthCutoutForPit(pit)
  const { left: visLeft, right: visRight } = visibleWorldXRange(inst)
  if (rightX <= visLeft || leftX >= visRight) return
  const w = rightX - leftX
  if (w <= 0) return
  const interiorH = Math.min(pit.zone.depth, CAVE_BAND_H)
  const belowH = CAVE_BAND_H - interiorH
  if (!inst._forestPitDrawInOnDrawWorld && interiorH > 0) {
    const voidRgb = forestCaveEarthDeepRgb()
    k.drawRect({
      pos: k.vec2(leftX, FLOOR_Y),
      width: w,
      height: interiorH,
      color: k.rgb(voidRgb.r, voidRgb.g, voidRgb.b)
    })
  }
  if (!k.getSprite(BG_STATIC_COLOR) && belowH > 0) {
    const bottomRgb = forestPitBelowCaveEarthRgb()
    k.drawRect({
      pos: k.vec2(leftX, FLOOR_Y + interiorH),
      width: w,
      height: belowH,
      color: k.rgb(bottomRgb.r, bottomRgb.g, bottomRgb.b)
    })
  }
}
//
// Above the playfield (only on a screen taller than it): the void round a
// playfield shown as a rounded window (otherwise the sky underlay shows
// there) — sits below the HUD (z = ui - 1).
//
function drawPlayfieldTopBar(inst) {
  PLAYFIELD_ROUNDED && drawPlayfieldVoidRect(inst.k, 0, 0, SCREEN_W, PLAYFIELD_SCREEN.y1)
}
//
// The backdrop pass starts from a whole screen of the sky's finished colour
// (unless the playfield shows as a rounded window): the sky goes on over a
// tall screen's playfield (the clouds drift there too), and the sky
// layer's blurred edges fade into the same colour instead of a dark seam.
//
function drawSkyUnderlay(inst) {
  if (PLAYFIELD_ROUNDED) return
  const k = inst.k
  k.drawRect({ pos: k.vec2(0, 0), width: k.width(), height: k.height(), color: skyTopColor(inst), fixed: true })
}
function skyTopColor(inst) {
  if (inst._skyTopColor) return inst._skyTopColor
  const c = skyTopRgbByK.get(inst.k) ?? forestFlatSkyRgb()
  inst._skyTopColor = inst.k.rgb(c.r, c.g, c.b)
  return inst._skyTopColor
}
//
// The finished (blurred, graded) sky's colour SKY_TOP_SAMPLE_INSET px under
// its top edge, averaged across the layer — read once from the bake.
//
function sampleSkyTop(canvas, worldY) {
  const y = Math.max(0, Math.round(TOP_MARGIN - worldY + SKY_TOP_SAMPLE_INSET))
  const row = canvas.getContext('2d').getImageData(0, y, canvas.width, 1).data
  const sum = { r: 0, g: 0, b: 0, n: 0 }
  for (let i = 0; i < row.length; i += 4 * SKY_TOP_SAMPLE_STEP) {
    if (row[i + 3] < 250) continue
    sum.r += row[i]
    sum.g += row[i + 1]
    sum.b += row[i + 2]
    sum.n++
  }
  return sum.n ? { r: sum.r / sum.n, g: sum.g / sum.n, b: sum.b / sum.n } : null
}
//
// Void below and beside the playfield (only on an axis where the screen is
// larger than it) — masks the world's walls and whatever lies past them.
//
function drawPlayfieldSideChrome(inst) {
  const k = inst.k
  const { x1, y1, x2, y2 } = PLAYFIELD_SCREEN
  drawPlayfieldVoidRect(k, 0, y2, SCREEN_W, SCREEN_H - y2)
  drawPlayfieldVoidRect(k, 0, y1, x1, y2 - y1)
  drawPlayfieldVoidRect(k, x2, y1, SCREEN_W - x2, y2 - y1)
  drawPlayfieldBottomCornerOverlay(inst)
}
function drawPlayfieldVoidRect(k, x, y, w, h) {
  if (w <= 0 || h <= 0) return
  k.drawRect({ pos: k.vec2(x, y), width: w, height: h, color: k.rgb(OUTER.r, OUTER.g, OUTER.b), fixed: true })
}
//
// Tints border walls with the playfield border tone.
//
function updatePlayfieldBorderColors(inst) {
  if (!inst.wallObjs?.length) return
  const c = snapToPalette({ r: WALL_BORDER_R, g: WALL_BORDER_G, b: WALL_BORDER_B })
  inst.wallObjs.forEach(wall => {
    wall.color = inst.k.rgb(c.r, c.g, c.b)
  })
}
//
// Smooth lean toward each whistle note while the heroine sings idle
//
function updateMushroomWhistleLean(inst) {
  const dt = inst.k.dt()
  const lifeMul = 1
  //
  // Lean while the idle melody is active — including O-meditation countdown
  // (setEyesClosed clears eyesClosedBySinging, but the whistle keeps playing).
  //
  const singing = false
  const pulse = 0
  const side = 1
  const tramp = inst.trampState
  inst.mushObjs.forEach(obj => {
    if (obj.hidden) {
      obj.leanAngle = 0
      obj.angle = 0
      return
    }
    const target = singing
      ? side * FOREST_MUSHROOM_WHISTLE_AMP_DEG * pulse *
        (0.7 + 0.3 * Math.sin(obj._glowPhase || 0)) * lifeMul
      : 0
    obj.leanAngle += (target - obj.leanAngle) * Math.min(1, dt * FOREST_MUSHROOM_WHISTLE_SMOOTH)
    if (!singing && Math.abs(obj.leanAngle) < 0.15) obj.leanAngle = 0
    obj.angle = obj.leanAngle
  })
  //
  // Right trampoline stays still while the hero sings
  //
  tramp && (tramp.leanAngle = 0)
  const branchTramp = inst.branchTrampState
  if (branchTramp) {
    const target = singing
      ? side * FOREST_MUSHROOM_WHISTLE_AMP_DEG * pulse * 0.75 * lifeMul
      : 0
    branchTramp.leanAngle = (branchTramp.leanAngle ?? 0) +
      (target - (branchTramp.leanAngle ?? 0)) * Math.min(1, dt * FOREST_MUSHROOM_WHISTLE_SMOOTH)
    if (!singing && Math.abs(branchTramp.leanAngle) < 0.15) branchTramp.leanAngle = 0
  }
}
//
// Midge fill: warm gold.
//
function syncForestMidgeDrawColor(inst) {
  inst.midges && (inst.midges.midgeRgb = getForestLightRgb('bright'))
}
//
// True when hero should drown — anywhere in the lake band at floor level.
//
function shouldDrownInWater(inst, heroX, footY) {
  //
  // Mid-bounce over the lake — never treat as a floor-level drown
  //
  if (inst.trampBounceAir || inst.branchTrampBounceAir) return false
  //
  // Only the painted cap counts — isHeroAtTrampolineCap's foot band reaches the
  // lake floor under a docked mushroom, which used to block drowning there.
  //
  if (isHeroStandingOnTrampolineCap(inst, heroX, footY, inst.trampState) ||
    isHeroStandingOnTrampolineCap(inst, heroX, footY, inst.branchTrampState)) return false
  //
  // Over the start branch above the lake floor — not drowning yet
  //
  if (isHeroOverStartBranchX(inst, heroX) && footY < FLOOR_Y - 12) return false
  return isInWaterZone(inst, heroX, footY) && footY >= FLOOR_Y - LOG_SNAP_STANDING_MAX
}
//
// Feet on the cap surface only — not the lake floor under the mushroom's X.
//
function isHeroStandingOnTrampolineCap(inst, heroX, footY, state) {
  if (!state) return false
  const capTopY = FLOOR_Y - TRAMP_TOTAL_H
  if (Math.abs(heroX - state.x) >= TRAMP_CAP_STAND_HALF) return false
  if (footY < capTopY - 10 || footY > capTopY + LOG_SNAP_STANDING_MAX) return false
  const branchPad = state === inst.branchTrampState
  return branchPad
    ? isBranchTrampolineColliderActive(inst.zones)
    : isRightTrampolineColliderActive(inst.zones)
}
//
// Branch-to-lake arcs can leave bounce-air latched while the hero stands in water.
//
function syncTrampBounceAirForLakeFloor(inst, heroX, footY) {
  if (!isInWaterZone(inst, heroX, footY)) return
  if (footY < FLOOR_Y - LOG_SNAP_STANDING_MAX) return
  if (isHeroStandingOnTrampolineCap(inst, heroX, footY, inst.trampState)) return
  if (isHeroStandingOnTrampolineCap(inst, heroX, footY, inst.branchTrampState)) return
  inst.trampBounceAir = false
  inst.branchTrampBounceAir = false
}
//
// True when hero X sits over the invisible start branch span
//
//
// Whether the hero stays behind the left tree for a jump off its branch:
// from the branch until he lands off it, or while in the air over the
// branch with his feet above its top.
//
function isHeroBranchJumpBehind(inst, ch, onBranch) {
  if (onBranch) return true
  if (ch.isGrounded?.()) return false
  if (inst.branchJumpBehind) return true
  const footY = ch.pos.y + SURFACE_DETECT_Y
  return isHeroOverStartBranchX(inst, ch.pos.x) && footY <= inst.startBranch.y
}
//
// Whether the hero is up on the left tree's branch: standing on it, or in
// the air over it with his feet above its top (a jump on it) — the camera
// then shows the tree's apples (ForestCamera.showSpan).
//
function isHeroUpOnStartBranch(inst, ch) {
  if (isHeroOnStartBranch(inst, ch)) return true
  return !ch.isGrounded?.() && isHeroOverStartBranchX(inst, ch.pos.x) && ch.pos.y + SURFACE_DETECT_Y <= inst.startBranch.y
}
//
// The span of the world the left tree's apples hang across (their bodies).
//
function spanOfApples(apples) {
  return {
    x1: Math.min(...apples.map(apple => apple.x - apple.r)),
    x2: Math.max(...apples.map(apple => apple.x + apple.r))
  }
}
function isHeroOverStartBranchX(inst, heroX) {
  const branch = inst.startBranch
  if (!branch) return false
  const w = branch.x2 - branch.x1
  return heroX >= branch.x1 - LOG_SNAP_X_SLACK && heroX <= branch.x1 + w + LOG_SNAP_X_SLACK
}
//
// Launches the hero from a mushroom cap when he lands on it (manual bounce).
//
function tryMushroomTrampBounce(inst, state, boostMult, hero, char, heroX, afterBounce, bounceAirKey = 'trampBounceAir') {
  if (!state || state.cooldown > 0) return false
  if (HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char)) return false
  const heroFeet = char.pos.y + SURFACE_DETECT_Y
  const onCap = isHeroAtTrampolineCap(heroX, heroFeet, state)
  if (!wantsTrampolineCapLaunch(inst, char, onCap, state)) return false
  if ((char.vel?.y ?? 0) < -40) return false
  const launch = Math.round(CFG.game.jumpForce * boostMult)
  //
  // jump() drops the platform stick. A raw vel write left the hero glued to the
  // cap, so the next pad move carried him off the view and the camera followed.
  //
  if (typeof char.jump === 'function') char.jump(launch)
  else char.vel.y = -launch
  char.vel.x = 0
  state.cooldown = TRAMP_COOLDOWN
  state.squash = TRAMP_SQUASH_MAX
  inst[bounceAirKey] = true
  hero.wasJumping = true
  hero.jumpPhase = 'jumping'
  hero.jumpCeilingBonk = false
  hero.postLandAirLock = 0
  hero.landSquashTimer = 0
  hero.isSquashing = false
  hero.squashTimer = 0
  hero.canJump = false
  inst.sound && !inst.sound._forestSfxMuted && Sound.playJumpSound(inst.sound)
  afterBounce?.()
  return true
}
//
// True when the hero's feet sit over a mushroom cap (position only).
//
function trampolineCapFloorY(state) {
  return state?.floorY ?? FLOOR_Y
}
//
// Walk surface Y at the top of a mushroom cap (main floor or pit cave).
//
function trampolineCapTopY(state) {
  return trampolineCapFloorY(state) - TRAMP_TOTAL_H
}
function isHeroAtTrampolineCap(heroX, footY, state) {
  if (!state) return false
  const capTopY = trampolineCapTopY(state)
  const mDx = Math.abs(heroX - state.x)
  //
  // Below-cap tolerance widened to match TRAMP_SNAP_BELOW (the tunnel-through
  // rescue's own margin) — it used to be much tighter (+22) than what the
  // rescue considers "still on the cap" (+48), so a hero settling anywhere
  // in that gap (most likely landing near the cap's edge, off dead-centre)
  // read as "not on cap" here and never got a bounce, just stood there.
  //
  return mDx < TRAMP_CAP_STAND_HALF &&
    footY >= capTopY - 10 && footY <= capTopY + TRAMP_SNAP_BELOW
}
//
// True while the hero's feet sit on the trampoline mushroom cap
//
function isOnTrampolineCap(inst, char, state = inst.trampState) {
  if (!char?.pos || !state) return false
  const heroX = char.pos.x
  const heroFeet = char.pos.y + SURFACE_DETECT_Y
  if (!isHeroAtTrampolineCap(heroX, heroFeet, state)) return false
  if (state.pitCaveTramp) return isPitCaveTrampolineColliderActive(inst)
  const branchPad = state === inst.branchTrampState
  return branchPad
    ? isBranchTrampolineColliderActive(inst.zones)
    : isRightTrampolineColliderActive(inst.zones)
}
//
// True while the hero's feet sit on the branch trampoline cap (right of the tree).
//
function isOnBranchTrampolineCap(inst, char) {
  return isOnTrampolineCap(inst, char, inst.branchTrampState)
}
//
// moveTo marks the sprite transform dirty. A raw pos write can leave the
// drawing behind while the camera follows the new coordinates.
//
function moveForestHeroTo(char, x, y) {
  if (!char?.pos) return
  if (typeof char.moveTo === 'function') {
    char.moveTo(x, y)
    return
  }
  char.pos.x = x
  char.pos.y = y
}
//
// True while Kaplay still treats this pad as the ground under the hero.
//
function heroBodyOnPad(char, pad) {
  const platform = char?.curPlatform?.()
  return Boolean(pad && platform === pad)
}
//
// Drops the stick without changing the launch velocity.
//
function releaseHeroFromPad(char, pad) {
  if (!heroBodyOnPad(char, pad)) return
  const vx = char.vel?.x ?? 0
  const vy = char.vel?.y ?? 0
  if (typeof char.jump === 'function') char.jump(1)
  char.vel && (char.vel.x = vx, char.vel.y = vy)
}
//
// Unsticks the hero, then parks the cap collider off the playfield.
//
function parkTrampolinePad(char, pad) {
  if (!pad) return
  releaseHeroFromPad(char, pad)
  pad.pos.x = -500
  pad.pos.y = PLATFORM_HIDE_Y
}
//
// Keeps the invisible trampoline pad under the mushroom. The pad must NEVER
// teleport to PLATFORM_HIDE_Y / off-screen while the hero could be standing on
// it — Kaplay carries the body with a moved static platform (hero vanishes).
//
function syncTrampolinePad(inst) {
  syncOneTrampolinePad(inst, inst.trampPad, inst.trampState, 'trampBounceAir')
  syncOneTrampolinePad(inst, inst.branchTrampPad, inst.branchTrampState, 'branchTrampBounceAir')
  syncOneTrampolinePad(inst, inst.pitCaveTrampPad, inst.pitCaveTrampState, 'pitCaveTrampBounceAir')
}
//
// Positions one invisible cap collider — never hide it while the hero rides that cap.
//
function syncOneTrampolinePad(inst, pad, state, bounceAirKey) {
  const char = inst.heroInst?.character
  if (!pad || !state) return
  const pitPad = state.pitCaveTramp
  const branchPad = !pitPad && state === inst.branchTrampState
  const colliderActive = pitPad
    ? isPitCaveTrampolineColliderActive(inst)
    : branchPad
      ? isBranchTrampolineColliderActive(inst.zones)
      : isRightTrampolineColliderActive(inst.zones)
  //
  // A hero riding the centipede's stick passes the cap — a live pad here
  // shoved him up over the mushroom.
  //
  const riding = HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char)
  if (!colliderActive || riding) {
    state._capPadLatch = 0
    inst[bounceAirKey] = false
    parkTrampolinePad(char, pad)
    return
  }
  const capTop = trampolineCapTopY(state)
  const velY = char?.vel?.y ?? 0
  const onCap = isOnTrampolineCap(inst, char, state)
  const heroFeet = char?.pos ? char.pos.y + SURFACE_DETECT_Y : 0
  const nearX = char?.pos ? Math.abs(char.pos.x - state.x) < TRAMP_NEAR_X : false
  const grounded = typeof char?.isGrounded === 'function' && char.isGrounded()
  //
  // A bounce that lands away from the cap must end here — the clear further
  // down only runs while the pad is near, so the latch kept the hero drawn
  // in front of the mushroom for good.
  //
  grounded && !onCap && velY >= 0 && (inst[bounceAirKey] = false)
  const bounceAir = Boolean(inst[bounceAirKey])
  const inCapBand = heroFeet >= capTop - 14 && heroFeet <= capTop + TRAMP_PAD_FEET_BELOW
  const onMainFloorLane = !pitPad && isHeroFeetOnMainFloorLane(heroFeet)
  const onPitFloorLane = pitPad && grounded && isHeroOnForestPitFloor(inst, char, grounded, heroFeet)
  const onWalkLane = onMainFloorLane || onPitFloorLane
  const stickyCap = !onWalkLane && nearX && inCapBand &&
    (onCap || bounceAir || grounded || velY > -160)
  if (stickyCap || onCap || bounceAir) {
    state._capPadLatch = TRAMP_CAP_PAD_LATCH_SEC
  } else if (state._capPadLatch > 0) {
    state._capPadLatch = Math.max(0, state._capPadLatch - inst.k.dt())
  }
  //
  // Never yank the invisible pad off-screen while the hero rides the cap —
  // Kaplay carries static bodies with their platform (looks like he vanishes).
  //
  const walkingPastOnFloor = pitPad
    ? isHeroWalkingPastPitCaveTrampOnFloor(inst, char, heroFeet)
    : isHeroWalkingPastTrampOnMainFloor(char, heroFeet)
  const fallingOntoCap = !inst.wasGrounded && nearX && inCapBand && velY >= -40 && !onWalkLane
  const padLatch = (state._capPadLatch ?? 0) > 0
  const needsPad = colliderActive && !onWalkLane && (onCap || bounceAir || padLatch || stickyCap ||
    !walkingPastOnFloor && nearX && inCapBand &&
    (grounded || velY > -80 || fallingOntoCap))
  if (!needsPad) {
    parkTrampolinePad(char, pad)
    return
  }
  const nextX = state.x
  const nextY = capTop + TRAMP_PAD_H / 2
  //
  // A far pad jump while the hero still stands on it drags him with the body.
  //
  if (heroBodyOnPad(char, pad) && Math.hypot(nextX - pad.pos.x, nextY - pad.pos.y) > 24) {
    return
  }
  pad.pos.x = nextX
  pad.pos.y = nextY
  if (bounceAir) {
    const groundedNow = typeof char?.isGrounded === 'function' && char.isGrounded()
    if ((onCap && velY >= -40) || (groundedNow && !onCap)) {
      inst[bounceAirKey] = false
    }
  }
}
//
// Branch collider always stays active — only the tree sprite toggles visibility.
//
function syncBranchPlatHome(inst) {
  const bundle = inst.branchPlatSegs
  if (bundle?.plats?.length) {
    bundle.plats.forEach((plat, i) => {
      const home = bundle.homes[i]
      if (!plat || !home) return
      plat.pos.x = home.x
      plat.pos.y = home.y
    })
    return
  }
  const plat = inst.branchPlat
  const home = inst.branchPlatHome
  if (!plat || !home) return
  plat.pos.x = home.x
  plat.pos.y = home.y
}
//
// One or more static colliders that follow a curved horizontal branch. The
// collider is one-way: the hero passes up through it from below (no bump of
// the head) and lands on it from above.
//
function createForestHorizBranchPlatforms(k, horizBranch, platTag, dropY, hideX = null, hideY = null) {
  const segs = horizBranch.platSegs ?? [{
    x1: horizBranch.x1,
    x2: horizBranch.x2,
    y: horizBranch.physY
  }]
  //
  // One flat collider for the whole branch — segment Y drift is visual only.
  //
  const spanX1 = Math.min(...segs.map(s => s.x1))
  const spanX2 = Math.max(...segs.map(s => s.x2))
  const walkTopY = Math.min(...segs.map(s => s.y)) + dropY
  const w = Math.max(4, spanX2 - spanX1)
  const plat = k.add([
    k.rect(w, HORIZ_PLATFORM_H),
    k.pos(hideX ?? spanX1, hideY ?? walkTopY),
    k.anchor('topleft'),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName,
    CFG.game.noCeilingTag
  ])
  plat.tag(platTag)
  plat.onBeforePhysicsResolve(c => isBranchHitFromBelow(k, c.target, plat) && c.preventResolution())
  const plats = [plat]
  const homes = [{ x: spanX1, y: walkTopY, x2: spanX2 }]
  const startBranchY = walkTopY
  return {
    plats,
    homes,
    startBranch: { x1: horizBranch.x1, x2: horizBranch.x2, y: startBranchY }
  }
}
//
// Whether a body meets a one-way branch collider from below or inside it:
// rising, or its feet were already well under the branch top one physics
// step ago (a fast fall carries the feet deep into the collider within a
// step — that is a landing, not a pass from below).
//
function isBranchHitFromBelow(k, other, plat) {
  if (other.vel.y < 0) return true
  const box = other.worldArea().bbox()
  const prevFeetY = box.pos.y + box.height - other.vel.y * k.fixedDt()
  return prevFeetY > plat.pos.y + BRANCH_ONE_WAY_TOL
}
//
// Short chime when a new world segment unlocks.
//
function playSegmentRevealSound(inst) {
  if (inst.sound?._forestSfxMuted) return
  Sound.playLetterPickupSoft(inst.sound)
}
//
// Pins the hero to the manual sink tween (body is removed for the sequence).
//
function applyDrownSinkPose(inst) {
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos || inst.drownSinkY == null) return
  inst.drownToX != null && (inst.drownSinkX = drownDriftX(inst))
  const sinkX = Math.round(inst.drownSinkX ?? char.pos.x)
  hero.drownSinkX = sinkX
  hero.drownSinkY = inst.drownSinkY
  //
  // moveTo (not direct pos.x/pos.y mutation) so Kaplay marks the transform
  // dirty and actually redraws the sprite at its new position — a direct
  // char.pos.y = value write silently skips the render-transform cache
  // invalidation, leaving the hero visually frozen while sinking.
  //
  char.moveTo(sinkX, inst.drownSinkY)
  char.vel && (char.vel.x = 0, char.vel.y = 0)
  updateDrownHeroDrawLayer(char)
  char.hidden = true
  char.opacity = 1
}
//
// Where along the lake the sinking hero is: drifted from where he fell in
// toward his sink spot as far as he has sunk.
//
function drownDriftX(inst) {
  if (inst.drownSinkEndY == null) return inst.drownFromX
  const span = inst.drownSinkEndY - inst.drownSinkFromY
  const share = span > 0 ? Math.min(1, Math.max(0, (inst.drownSinkY - inst.drownSinkFromY) / span)) : 1
  return inst.drownFromX + (inst.drownToX - inst.drownFromX) * share
}
//
// The spot the hero sinks at: where he fell in if the water there takes
// all of him, else the nearest spot within DROWN_MAX_DRIFT that does (or
// the deepest one in reach).
//
function forestDrownSinkX(inst, x) {
  const surfaceY = lakeSurfaceWorldYAt(inst, x)
  let best = x
  let bestDepth = forestLakeBedY(inst, x) - surfaceY
  for (let d = 0; d <= DROWN_MAX_DRIFT && bestDepth < DROWN_DEEP_ENOUGH; d += DROWN_DRIFT_STEP) {
    [x - d, x + d].forEach(cx => {
      if (cx < inst.lakeX1 || cx > inst.lakeX2) return
      const depth = forestLakeBedY(inst, cx) - surfaceY
      depth > bestDepth && (best = cx, bestDepth = depth)
    })
  }
  return best
}
//
// World Y of the lake floor's far rim under a world X (the top of its
// sand: what sinks goes out of sight behind it).
//
function forestLakeRimY(inst, x) {
  const lake = inst.zones._lake
  return lake ? lake.originY + Lake.lakeBedRimLocalY(lake, x - lake.x1) : FLOOR_Y
}
//
// World Y of the lake's bed under a world X (the ground line off the lake).
//
function forestLakeBedY(inst, x) {
  const lake = inst.zones._lake
  return lake ? lake.originY + Lake.lakeBottomLocalY(lake, x - lake.x1) : FLOOR_Y
}
//
// World Y where the hero's feet rest on the main floor in the lake band.
//
function drownFloorStandY() {
  return HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED
}
//
// Hero stays behind the lake fill (LAKE_Z) for the whole drowning sequence.
//
function updateDrownHeroDrawLayer(char) {
  char.z = DROWN_HERO_DRAW_Z
}
//
// Late-frame trampoline bounce — runs after hero.js land-squash.
//
function registerForestTrampolineLateBounce(inst) {
  inst.trampLateBounce?.cancel?.()
  inst.trampLateBounce = null
  const char = inst.heroInst?.character
  if (!char) return
  //
  // Scene onUpdate runs before the hero body — bounce must fire after land-squash
  // or jump-6 freezes the hero above the mushroom cap.
  //
  inst.trampLateBounce = char.onUpdate(() => runForestTrampolineLatePass(inst))
}
//
// Launches from mushroom caps after hero.js has finished its grounded pose.
//
function runForestTrampolineLatePass(inst) {
  if (inst.drowning || inst.touchDeathHandled) return
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  clampHeroIntoTrampolineCapX(char, inst.trampState)
  clampHeroIntoTrampolineCapX(char, inst.branchTrampState)
  clampHeroIntoTrampolineCapX(char, inst.pitCaveTrampState)
  const heroX = char.pos.x
  const onRightTrampCap = isOnTrampolineCap(inst, char, inst.trampState)
  const onBranchTrampCap = isOnTrampolineCap(inst, char, inst.branchTrampState)
  let bounced = false
  if (isRightTrampolineColliderActive(inst.zones) &&
    wantsTrampolineCapLaunch(inst, char, onRightTrampCap, inst.trampState)) {
    bounced = tryMushroomTrampBounce(inst, inst.trampState, TRAMP_BOOST_MULT, hero, char, heroX, null) || bounced
  }
  if (isBranchTrampolineColliderActive(inst.zones) &&
    wantsTrampolineCapLaunch(inst, char, onBranchTrampCap, inst.branchTrampState)) {
    bounced = tryMushroomTrampBounce(
      inst,
      inst.branchTrampState,
      BRANCH_TRAMP_BOOST_MULT,
      hero,
      char,
      heroX,
      () => onBranchTrampolineBounce(inst),
      'branchTrampBounceAir'
    ) || bounced
  }
  const onPitCaveTrampCap = isOnTrampolineCap(inst, char, inst.pitCaveTrampState)
  if (isPitCaveTrampolineColliderActive(inst) &&
    wantsTrampolineCapLaunch(inst, char, onPitCaveTrampCap, inst.pitCaveTrampState)) {
    bounced = tryPitCaveTrampTeleport(inst, inst.pitCaveTrampState, char) || bounced
  }
  bounced = ChainEyeTramp.tryChainEyeTrampBounces(inst) || bounced
  bounced && syncTrampolinePad(inst)
  bounced && ChainEyeTramp.syncChainEyeTrampPads(inst)
}
//
// Late-frame sink pin — runs after the hero body so the tween is not undone.
//
function registerDrownLateSink(inst) {
  if (inst.drownLateSink) return
  const char = inst.heroInst?.character
  //
  // Kaplay runs fixedUpdate (body) before onUpdate; pin Y on the hero object
  // after its normal update so the sink tween wins over floor collision.
  //
  inst.drownLateSink = inst.k.onUpdate(() => {
    if (!inst.forestDrownHeroClipLock) return
    const ch = inst.heroInst?.character
    ch && (ch.hidden = true)
    inst.drowning && !inst.deathHandled && applyDrownSinkPose(inst)
    inst.drowning && !inst.deathHandled && (inst.drownLook = Hero.panicSprite(inst.heroInst, inst.k.dt()))
    inst.drowning && !inst.deathHandled && (inst.drownShake = Hero.panicShake(inst.heroInst, inst.k.dt()))
  })
  inst.drownCharSink = char?.onUpdate(() => {
    if (!inst.forestDrownHeroClipLock) return
    char.hidden = true
    inst.drowning && !inst.deathHandled && applyDrownSinkPose(inst)
  })
}
//
// Slow sink then sad death sound and level restart; water stays revealed.
//
function startDrowning(inst) {
  if (inst.drowning || isForestHeroShielded(inst)) return
  if (inst.deathHandled || inst.touchDeathHandled) return
  inst.drownFromStartBranch = Boolean(inst.wasOnStartBranch)
  inst.drowning = true
  inst.forestDrownHeroClipLock = true
  inst.trampBounceAir = false
  inst.branchTrampBounceAir = false
  inst.heroInst.controllable = false
  inst.heroInst.isSubmerging = true
  inst.heroInst.drownHeroDrawZ = DROWN_HERO_DRAW_Z
  //
  // Block jump/move key handlers — drowning is not a controllable state.
  //
  inst.heroInst.controlsDisabled = true
  inst.heroInst.suppressDust = true
  //
  // The sinking hero drops into a clean idle pose (drawn with his eyes
  // darting about in a panic: drownSprite) — enterCalmPose clears any
  // mid-air jump/run frame so the hero never rests on the water surface
  // sideways.
  //
  Hero.enterCalmPose(inst.heroInst)
  Hero.applyCalmIdleSprite(inst.heroInst)
  //
  // One water-steps take marks the fall into the lake.
  //
  Sound.unmuteProceduralSounds()
  Sound.resumeGlobalAudio()
  inst.sound && Sound.resumeAudioContext(inst.sound)
  Sound.playWaterStepsOnce(inst.sound, WATER_STEPS_VOLUME)
  inst.zones._lake && Lake.disturb(inst.zones._lake, inst.heroInst.character.pos.x, HERO_FALL_WAVE)
  revealWaterZone(inst)
  inst.footParticles && ForestFootParticles.clear(inst.footParticles)
  const char = inst.heroInst.character
  destroyStrayForestHeroBody(inst.k, char)
  //
  // Drop the body for the sink tween — floor collision otherwise wins every
  // fixedUpdate and the sprite stays on the surface while drownSinkY advances.
  //
  char.has('body') && char.unuse('body')
  char.gravityScale = 0
  char.hidden = true
  //
  // Sink tween starts at the hero's current pose; feet settle on the lake floor.
  //
  const drownX = Math.round(char.pos.x)
  const startY = char.pos.y
  inst.drownFromX = drownX
  inst.drownToX = forestDrownSinkX(inst, drownX)
  inst.drownSinkX = drownX
  inst.drownSinkY = startY
  inst.heroInst.drownSinkX = drownX
  inst.heroInst.drownSinkY = startY
  char.opacity = 1
  applyDrownSinkPose(inst)
  beginDrownSinkTween(inst)
  registerDrownLateSink(inst)
}
//
// Completes drowning sequence and reloads the scene.
//
function finishDrowning(inst) {
  if (inst.deathHandled) return
  inst.deathHandled = true
  inst.drownSinkTween?.cancel?.()
  inst.drownSinkTween = null
  const char = inst.heroInst?.character
  char && (char.hidden = true)
  bumpForestLifeHudOnDeath(inst)
  inst.dropHint && DropHint.onHeroDeath(inst.dropHint)
  inst.k.wait(DROWN_RESTART_DELAY, () => {
    //
    // A fall straight from the start branch always returns the hero to that
    // branch, no matter how much of the lower-right tree ground has already
    // been discovered. Spawning near the tree ground instead is reserved for
    // the Esc-to-menu resume flow (KEY_LAST_SPAWN_MODE / KEY_LAST_SPAWN_X set
    // on scene leave), never for a drowning death.
    //
    const resumeBranch = inst.drownFromStartBranch
    set(KEY_RESPAWN_NEAR_TREE, false)
    if (resumeBranch) {
      set(KEY_LAST_SPAWN_MODE, SPAWN_MODE_BRANCH)
      set(KEY_LAST_SPAWN_X, inst.startBranch.x1 + (inst.startBranch.x2 - inst.startBranch.x1) * HERO_BRANCH_FRACTION)
      set(KEY_LAST_SPAWN_Y, inst.startBranch.y - SURFACE_DETECT_Y + LOG_SNAP_EMBED)
    } else if (char?.pos) {
      const deathX = char.pos.x
      const deathFootY = char.pos.y + SURFACE_DETECT_Y
      const spawnX = isInWaterZone(inst, deathX, deathFootY)
        ? inst.lakeX2 + DROWN_RESPAWN_LAKE_CLEARANCE
        : deathX
      const spawnY = HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED
      persistForestDeathSpawn(inst, spawnX, spawnY)
    }
    set(KEY_RESPAWN_GRACE, true)
    inst.k.go('lesson-forest.0')
  })
}
//
// Shared life-HUD update for any death: a gentle chime once the life eye is
// shown (the eye itself stays as it is: no flash, no burst). Shared by
// drowning and touch death.
//
function bumpForestLifeHudOnDeath(inst) {
  if (!inst.levelIndicator) {
    inst.levelIndicator = createForestLevelIndicator(inst.k)
  }
  if (!inst.levelIndicator?.lifeRevealed) return
  Sound.playGentleLifeSound(inst.sound)
  syncForestPitCaveFlag(inst)
}
//
// True once the predator's body overlaps the hero's feet, or the hero
// has landed on the hidden spikes at the L-log's right edge.
//
function checkForestTouchDeath(inst, heroX, heroFootY) {
  if (inst.deathHandled) return
  if (inst.drowning) return
  //
  // Lake drown beats predator overlap — same frame used to start drowning and
  // trigger touch death, which left drowning stuck with no hero and no respawn.
  //
  if (shouldDrownInWater(inst, heroX, heroFootY)) return
  if (inst.k.time() < (inst.touchDeathGraceUntil ?? 0)) return
  if (isForestHeroShielded(inst)) return
  if (inst.shoreFallTwigs?.riderLocked) return
  if (HorizFallTwig.isHeroShieldedByTwig(inst.shoreFallTwigs, inst.heroInst?.character)) return
  if (isOnForestLakeDryFooting(inst, heroX, heroFootY)) return
  if (Predator.isTouchingHero(inst.predator, heroX, heroFootY)) {
    Predator.notifyKill(inst.predator)
    triggerForestTouchDeath(inst, 'predator')
    return
  }
}
//
// The hero's safe blinking moment after he comes back from a death (see
// RESPAWN_GRACE_SEC); the flag carried over a restart is used up here.
//
function startForestRespawnGrace(inst) {
  set(KEY_RESPAWN_GRACE, false)
  inst.respawnGraceUntil = inst.k.time() + RESPAWN_GRACE_SEC
  inst.touchDeathGraceUntil = Math.max(inst.touchDeathGraceUntil ?? 0, inst.respawnGraceUntil)
  inst.heroInst && Hero.startBlink(inst.heroInst, RESPAWN_BLINK_SEC)
}
function isForestRespawnGrace(inst) {
  return inst.k.time() < (inst.respawnGraceUntil ?? 0)
}
//
// Touching the predator or falling on the spikes is fatal — the hero
// shatters exactly like in any other level (Hero.death), but with the
// level's own dusty ground-burst (bigger, and spread upward too) instead of
// the generic body-square explosion.
//
function triggerForestTouchDeath(inst, cause) {
  if (inst.deathHandled || isForestHeroShielded(inst)) return
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  inst.deathHandled = true
  inst.touchDeathHandled = true
  const deathX = char.pos.x
  const deathY = char.pos.y
  hero.isDying = true
  hero.controllable = false
  hero.controlsDisabled = true
  destroyStrayForestHeroBody(inst.k, char)
  Hero.destroy(hero)
  forestLevel0LiveHeroChar = null
  triggerForestCameraShake(inst)
  biteForestHero(inst, deathX, deathY)
  finishForestTouchDeath(inst, cause, deathX, deathY)
}
//
// The centipede's jaws have closed on the hero (his middle at x, y): the
// wet bite, and he is drawn dented in from its side where its head is,
// till he breaks into his fireflies (tickForestBittenHero).
//
function biteForestHero(inst, x, y) {
  const pred = inst.predator
  inst.sound._forestSfxMuted || CaveSound.playBite(inst.deathSound, DEATH_BITE_LOUD)
  BittenHero.start(inst.bittenHero, x, y, pred ? pred.y - y : 0, pred && pred.x > x ? 1 : -1)
}
//
// The bitten hero, dented deeper and deeper; at the end of it he breaks
// into his fireflies there, to their sparkle.
//
function tickForestBittenHero(inst) {
  const end = BittenHero.onUpdate(inst.bittenHero, inst.k.dt())
  if (!end) return
  inst.sound._forestSfxMuted || CaveSound.playSparkBurst(inst.deathSound)
  DeathFireflies.burst(inst.deathFlies, end.x, end.y, DEATH_FIREFLY_COUNT)
}
//
// The level while the hero is gone (bitten): the camera shakes with the
// bite, the stalk-eyes sway and look at the others, the midges fly, the
// tomato trees sway, his dream bursts — all of it stood still till he was
// back, the shake coming only then.
//
function tickForestWithoutHero(inst, dt) {
  const buoys = inst.chainBuoys
  inst.camera && ForestCamera.shakeInPlace(inst.camera, dt)
  buoys && ChainBuoy.onUpdate(buoys, buoys.prevHeroX ?? 0, 0, dt, ChainBuoy.collectSights(buoys, inst.predator, inst.propellerBud), false, inst.predator)
  inst.earTrees && BombTree.onUpdate(inst.earTrees, dt)
  inst.dreamBubble && DreamBubble.onUpdate(inst.dreamBubble, dt, false)
  updateForestMidges(inst.midges, dt, 1)
}
function drawForestBittenHero(inst) {
  const hero = inst.heroInst
  hero && BittenHero.onDraw(inst.bittenHero, `${hero.spritePrefix || hero.type}_closed`)
}
//
// Life-HUD bump, then in-level respawn beside the kill.
//
function finishForestTouchDeath(inst, cause, deathX, deathY) {
  bumpForestLifeHudOnDeath(inst)
  inst.dropHint && DropHint.onHeroDeath(inst.dropHint)
  inst.touchDeathCount = (inst.touchDeathCount || 0) + 1
  if (cause === 'predator') {
    inst.predatorDeathCount = (inst.predatorDeathCount || 0) + 1
  }
  inst.touchDeathRespawnWait?.cancel?.()
  inst.touchDeathRespawnWait = inst.k.wait(BittenHero.SEC + FOREST_TOUCH_DEATH_RESPAWN_DELAY, () => {
    inst.touchDeathRespawnWait = null
    inst.touchDeathHandled && respawnForestHeroAfterTouchDeath(inst, deathX, deathY, cause)
  })
}
//
// Respawn beside the death spot (offset away from the hog, or clear of the
// spike zone), with bootstrap nudges. The trampoline nudge comes last: a
// second placing by the crawler after it undid the nudge and could set him
// back on a mushroom's cap, which then bounced him for ever (each bounce
// lands him on it again). The respawn grace keeps the crawler off him
// should the nudge leave him close to it.
//
function computeForestTouchDeathRespawnPose(inst, deathX, deathY, cause) {
  if (cause === 'predator') {
    const pred = inst.predator
    if (!pred) return { x: deathX, y: deathY }
    let spawnX = resolveForestPredatorRespawnX(deathX, deathY, pred)
    const spawnY = deathY
    const footY = spawnY + SURFACE_DETECT_Y
    const spawnOnBranch = isHeroOverStartBranchX(inst, spawnX) &&
      footY <= inst.startBranch.y + LOG_SNAP_STANDING_MAX
    const nudge = inst.heroSpawnNudge
    spawnX = nudgeForestHeroSpawnAwayFromTrampolines({
      spawnX,
      spawnOnBranch,
      branchTrampX: nudge.branchTrampX,
      trampX: nudge.trampX,
      branchTrampVisible: isBranchTrampolineVisible(inst.zones),
      trampVisible: isRightTrampolineVisible(inst.zones)
    })
    return { x: spawnX, y: spawnY }
  }
  return { x: deathX, y: deathY }
}
//
// Picks ground X behind the crawler (opposite its facing) at the current head
// position, then slides along its patrol strip until the hitbox clears the
// body.
//
function resolveForestPredatorRespawnX(deathX, deathY, pred) {
  const predX = pred.x
  const footY = deathY + SURFACE_DETECT_Y
  const minX = pred.minX ?? deathX - HERO_PREDATOR_RESPAWN_FALLBACK_SPAN
  const maxX = pred.maxX ?? deathX + HERO_PREDATOR_RESPAWN_FALLBACK_SPAN
  const push = HERO_PREDATOR_RESPAWN_MIN_FROM_HEAD
  const awayFromDeath = deathX <= predX ? -1 : 1
  let away = -(pred.dir || awayFromDeath)
  //
  // Behind the crawler there must be the full runway: wedged against the
  // lake (or the far end of its strip) the hero could neither run nor jump
  // over it, so he comes back on its other side, the roomier one.
  //
  const room = side => (side < 0 ? predX - minX : maxX - predX)
  room(away) < push && room(-away) > room(away) && (away = -away)
  //
  // Killed on its right the hero always comes back on its left: the crawler
  // chases anyone on its right at full speed, so a right respawn is a trap.
  //
  deathX > predX && (away = -1)
  let spawnX = clampForestPredatorRespawnX(predX + away * push, minX, maxX)
  spawnX = slideForestPredatorRespawnClearOfBody(pred, spawnX, footY, away, minX, maxX)
  if (Predator.overlapsHeroHitbox(pred, spawnX, footY)) {
    away = -away
    spawnX = clampForestPredatorRespawnX(predX + away * push, minX, maxX)
    spawnX = slideForestPredatorRespawnClearOfBody(pred, spawnX, footY, away, minX, maxX)
  }
  return spawnX
}
//
// A restored spawn must not drop the hero into the crawler's body or right
// in front of its head on the ground it patrols (branches above are fine).
//
function isForestSpawnTooCloseToPredator(pred, heroX, heroY) {
  const footY = heroY + SURFACE_DETECT_Y
  if (Predator.overlapsHeroHitbox(pred, heroX, footY)) return true
  if (footY < FLOOR_Y - LOG_SNAP_STANDING_MAX) return false
  if (heroX < pred.minX || heroX > pred.maxX) return false
  return Math.abs(heroX - pred.x) < HERO_PREDATOR_RESPAWN_MIN_FROM_HEAD
}
//
// Keeps a respawn X inside the predator patrol band.
//
function clampForestPredatorRespawnX(x, minX, maxX) {
  return Math.max(minX, Math.min(maxX, x))
}
//
// Nudges spawn along the patrol strip until the hero feet box clears the body.
//
function slideForestPredatorRespawnClearOfBody(pred, spawnX, footY, sign, minX, maxX) {
  let x = spawnX
  for (let i = 0; i < 16 && Predator.overlapsHeroHitbox(pred, x, footY); i++) {
    x += sign * 28
    x = clampForestPredatorRespawnX(x, minX, maxX)
  }
  return x
}
//
// Forest routes landings through the same step timbre as running (footFx is off).
//
function bindForestHeroFootSounds(heroInst, sound) {
  heroInst.onPlayStepSound = (h) => {
    h.sfx && !sound._forestSfxMuted && Sound.playStepSound(h.sfx, h.stepSoundScene)
  }
  heroInst.onPlayLandSound = (h) => {
    h.sfx && !sound._forestSfxMuted && Sound.playStepSound(h.sfx, h.stepSoundScene)
  }
}
//
// Rebuilds the hero body in-place after a touch death (no scene reload).
//
function respawnForestHeroAfterTouchDeath(inst, deathX, deathY, cause) {
  const k = inst.k
  const cfg = inst.forestHeroCreateCfg
  if (!cfg) return
  inst.startBubble && StartBubble.dismiss(inst.startBubble)
  releaseGamePhysicalKeys()
  const pose = computeForestTouchDeathRespawnPose(inst, deathX, deathY, cause)
  writeForestLastSpawnKeys(inst, pose.x, pose.y)
  const prev = inst.heroInst
  const stepSound = prev?.onPlayStepSound
  const landSound = prev?.onPlayLandSound
  destroyStrayForestHeroBody(k)
  Hero.destroy(prev)
  const fresh = Hero.create({
    ...cfg,
    k,
    x: pose.x,
    y: pose.y
  })
  Hero.spawn(fresh)
  Hero.setSurfaceRay(fresh, ForestGroundLine.raycast.bind(null, inst.groundLine))
  fresh.onPlayStepSound = stepSound
  fresh.onPlayLandSound = landSound
  inst.heroInst = fresh
  inst.startBubble && (inst.startBubble.heroInst = fresh)
  inst.dreamBubble && (inst.dreamBubble.heroInst = fresh)
  inst.flowerGrab && (inst.flowerGrab.heroInst = fresh)
  inst.pit && (inst.pit.heroInst = fresh)
  inst.predator && (inst.predator.hero = fresh)
  //
  // The HUD eye keeps watching the respawned hero, not the destroyed body.
  //
  inst.levelIndicator && LevelIndicator.bindEyeHudLookAtHero(inst.levelIndicator, fresh)
  forestLevel0LiveHeroChar = fresh.character
  inst.deathHandled = false
  inst.touchDeathHandled = false
  inst.drowning = false
  inst.forestDrownHeroClipLock = false
  inst.drownSinkTween?.cancel?.()
  inst.drownSinkTween = null
  startForestRespawnGrace(inst)
  inst.lastHeroX = pose.x
  inst.wasGrounded = false
  inst.heroSettledAfterSpawn = false
  inst.trampBounceAir = false
  inst.branchTrampBounceAir = false
  registerForestTrampolineLateBounce(inst)
  snapForestCameraToHero(inst.camera, fresh)
}
//
// First-visit ground X: between the branch tramp and the stump, just right of
// the tramp's bounce cap plus spawn clearance (left of it lies the apple
// bug's burrow), then the same trampoline nudge as the hero
// spawn. Light shafts stay anchored here for the whole level.
//
function computeForestFirstStartGroundSpawnX(cfg) {
  const { branchTrampX, trampX, branchTrampVisible, trampVisible } = cfg
  const x = branchTrampX + TRAMP_RADIUS + TRAMP_ADJACENT_X + HERO_TRAMPOLINE_SPAWN_CLEARANCE
  return nudgeForestHeroSpawnAwayFromTrampolines({
    spawnX: x,
    spawnOnBranch: false,
    branchTrampX,
    trampX,
    branchTrampVisible,
    trampVisible
  })
}
//
// Pulls a ground spawn X clear of an active mushroom trampoline's bounce cap
// (same horizontal band as isHeroAtTrampolineCap) — landing on it would fire
// the automatic bounce the instant the level loads. Branch spawns are left
// alone: the branch sits well above floor Y, outside either cap's Y band.
//
function nudgeForestHeroSpawnAwayFromTrampolines(cfg) {
  const { spawnX, spawnOnBranch, branchTrampX, trampX, branchTrampVisible, trampVisible } = cfg
  if (spawnOnBranch) return spawnX
  let x = spawnX
  const clearHalf = TRAMP_RADIUS + TRAMP_ADJACENT_X + HERO_TRAMPOLINE_SPAWN_CLEARANCE
  const clearOf = (capX) => {
    if (Math.abs(x - capX) >= clearHalf) return
    x = x >= capX ? capX + clearHalf : capX - clearHalf
  }
  branchTrampVisible && clearOf(branchTrampX)
  trampVisible && clearOf(trampX)
  return x
}
//
// Reveals the lake after the hero drowns in it (or when reloading a save that
// already discovered water).
//
function revealWaterZone(inst) {
  if (inst.zones.water) {
    applyZoneVisibility(inst)
    return
  }
  inst.zones.water = true
  inst.zones.waterDiscovered = true
  set(KEY_REVEALED_WATER, true)
  revealGroundDecorLeft(inst, true)
  syncForestAtmosphereZones(inst)
  applyZoneVisibility(inst)
}
//
// Reveals ground decor on the left side (water / branch area).
//
function revealGroundDecorLeft(inst, silent = false) {
  if (inst.zones.groundDecorLeft) return
  inst.zones.groundDecorLeft = true
  set(KEY_REVEALED_GROUND_DECOR_LEFT, true)
  !silent && playSegmentRevealSound(inst)
  applyZoneVisibility(inst)
  syncForestAtmosphereZones(inst)
}
//
// Midges follow which sides of the ground the hero has opened.
//
function syncForestAtmosphereZones(inst) {
  syncForestMidgesZones(inst.midges, Boolean(inst.pit?.collapsed))
}
//
// Checks whether the hero position should unlock left/right ground decor.
// Decor only appears when the hero is on the floor — not on the start branch.
//
function checkGroundDecorReveal(inst, heroX, footY, grounded) {
  if (!grounded || footY < FLOOR_Y - 28) return
  updateGroundRightStripReveal(inst, heroX)
}
//
// Pit level indicator ref — keep the live HUD pointer on the pit state.
//
function syncForestPitLevelIndicator(inst) {
  if (!inst.pit || !inst.levelIndicator) return
  inst.pit.levelIndicator = inst.levelIndicator
}
//
// True when the hero's feet are on the open cave pit floor collider.
//
function isHeroOnForestPitFloor(inst, char, grounded, footY) {
  const pit = inst.pit
  if (!pit?.collapsed || !char?.pos) return false
  const bottomY = pit.floorY + pit.zone.depth
  return grounded && footY >= bottomY - 28 && footY <= bottomY + 10
}
//
// Keeps jump input alive on the cave pit floor — Kaplay grounded flicker
// there used to leave canJump false between frames.
//
function refreshForestPitFloorJumpState(inst, char, grounded, footY) {
  if (!isHeroOnForestPitFloor(inst, char, grounded, footY)) return
  const hero = inst.heroInst
  if (!hero || hero.isSquashing || hero.jumpPhase === 'jumping') return
  hero.canJump = true
  hero.jumpDisabled = false
  hero.controllable = true
  hero.controlsDisabled = false
}
//
// Kaplay grounded flicker on the thin start-branch collider can leave
// canJump false — refresh every frame while the hero stands on the branch.
//
function refreshForestBranchJumpState(inst, char) {
  if (!char?.pos || !isHeroOnStartBranch(inst, char)) return
  const hero = inst.heroInst
  if (!hero || hero.isSquashing) return
  const grounded = char.isGrounded?.() ?? false
  const velY = char.vel?.y ?? 0
  if (!grounded && Math.abs(velY) > 64) return
  if (grounded && inst._pitMushroomBranchLaunchLatch) {
    Hero.syncPlatformLanding(hero)
    hero.jumpPhase = 'none'
    hero.wasJumping = false
    hero.postLandAirLock = 0
    inst._pitMushroomBranchLaunchLatch = false
  }
  hero.canJump = true
  hero.jumpKeyReleaseGate = false
  hero.jumpDisabled = false
  hero.controllable = true
  hero.controlsDisabled = false
}
//
// Thin colliders near the branch trampoline can flicker isGrounded — clear a
// stuck jump pose once the hero is firmly on the main floor (not the cap).
//
function refreshForestMainGroundJumpState(inst, char, grounded, footY) {
  if (!char?.pos || !grounded) return
  if (footY < FLOOR_Y - LOG_SNAP_STANDING_MAX) return
  if (isInWaterZone(inst, char.pos.x, footY)) return
  if (isHeroOnStartBranch(inst, char)) return
  if (inst.trampBounceAir || inst.branchTrampBounceAir) return
  if (isOnTrampolineCap(inst, char, inst.trampState)) return
  if (isOnTrampolineCap(inst, char, inst.branchTrampState)) return
  const hero = inst.heroInst
  if (!hero || hero.isSquashing || forestHeroInTrampLandingPose(hero)) return
  const velY = char.vel?.y ?? 0
  if (Math.abs(velY) > 48) return
  if (grounded && inst._pitMushroomBranchLaunchLatch) {
    Hero.syncPlatformLanding(hero)
    hero.jumpPhase = 'none'
    hero.wasJumping = false
    hero.postLandAirLock = 0
    inst._pitMushroomBranchLaunchLatch = false
    hero.canJump = true
    hero.jumpKeyReleaseGate = false
    hero.jumpDisabled = false
    hero.controllable = true
    hero.controlsDisabled = false
    return
  }
  if (hero.jumpPhase !== 'jumping') return
  Hero.syncPlatformLanding(hero)
  hero.wasJumping = false
  hero.postLandAirLock = 0
}
//
// Per-frame camera follow — horizontal scroll only.
//
const RIDE_CAM_STEP_PX = 1

//
// Whole-pixel camera while the hero rides the centipede. Only advances once
// the head has actually travelled a pixel, so decor never shimmers.
//
function stepForestRideCameraX(inst, raw) {
  const prev = inst._rideCamX
  if (prev == null) {
    inst._rideCamX = Math.round(raw)
    return inst._rideCamX
  }
  if (raw >= prev + RIDE_CAM_STEP_PX) inst._rideCamX = Math.floor(raw)
  else if (raw <= prev - RIDE_CAM_STEP_PX) inst._rideCamX = Math.ceil(raw)
  return inst._rideCamX
}

function updateForestCamera(inst) {
  const ch = inst.heroInst?.character
  if (!ch?.pos || !inst.camera) return
  inst.camera && ForestCamera.updateShake(inst.camera, inst.k.dt())
  const inPitCave = Boolean(inst._inForestPitCave)
  const grounded = typeof ch.isGrounded === 'function' && ch.isGrounded()
  //
  // Riding the stick is not a Kaplay ground contact, so the camera dropped
  // pixel alignment and the whole ground layer shimmered by a pixel.
  //
  const ridingStick = HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, ch)
  //
  // The stick point the hero is pinned to wobbles by a fraction of a pixel.
  // Following that wobble made every ground sprite shimmer. The camera steps
  // in whole pixels with the centipede's head instead.
  //
  const followX = ridingStick
    ? stepForestRideCameraX(inst, inst.predator?.x ?? ch.pos.x)
    : (inst._rideCamX = null, ch.pos.x)
  //
  // While Valera flies the camera leaves the hero for the bud (see forest-bud-cine.js).
  //
  const filmView = inst.budCineView ??= { x: 0, y: 0 }
  const filmShare = BudCine.focusPoint(inst.budCine, followX, ch.pos.y, filmView)
  const filmed = filmShare > 0
  const pixelAlignCamX = !ridingStick && !inPitCave && grounded && !filmed
  ForestCamera.showSpan(inst.camera, isHeroUpOnStartBranch(inst, ch) ? inst.appleSpan : null)
  ForestCamera.followHero(inst.camera, filmView.x, filmView.y, pixelAlignCamX, inPitCave || filmed, Math.min(1, filmShare))
  !inst.heroInst?.isSubmerging && !inPitCave && !ridingStick && !filmed &&
    ForestCamera.snapHeroScreenY(inst.k, inst.heroInst, inst.k.getCamPos().y)
}
//
// First visit with no explored zones: ease the camera from a tight view to full width.
//
function maybeStartForestCameraIntro(inst) {
  const k = inst.k
  k.setCamScale(1)
  set(KEY_CAMERA_INTRO_DONE, true)
  snapForestCameraToHero(inst.camera, inst.heroInst)
  updateForestCamera(inst)
}
function snapForestCameraToHero(camera, heroInst, inPitCave = false) {
  const ch = heroInst?.character
  if (!ch?.pos || !camera) return
  ForestCamera.snapToHero(camera, ch.pos.x, ch.pos.y, inPitCave)
}
//
// Full-screen void curtain — async bootstrap yields to the engine between
// k.add() calls, so without this the wrong colour phase can flash for a frame.
//
function createForestBootstrapCurtain(k) {
  const voidColor = k.rgb(OUTER.r, OUTER.g, OUTER.b)
  return k.add([
    k.fixed(),
    k.pos(0, 0),
    k.z(FOREST_BOOTSTRAP_CURTAIN_Z),
    k.rect(k.width(), k.height()),
    k.color(voidColor)
  ])
}
function destroyForestBootstrapCurtain(curtain) {
  curtain?.destroy?.()
}
//
// Removes a duplicate hero body left by an aborted scene bootstrap.
//
function destroyStrayForestHeroBody(k, keep = null) {
  const stray = forestLevel0LiveHeroChar
  if (!stray || stray === keep || !stray.exists?.()) return
  k.destroy(stray)
  forestLevel0LiveHeroChar = keep
}
//
// Trampoline pad sync + cap snap — must run every frame so the invisible cap
// moves off once the hero walks away.
//
function syncForestHeroTrampolinePads(inst, char, heroX, footY) {
  isRightTrampolineColliderActive(inst.zones) &&
    snapHeroToOneTrampolineCap(inst, char, heroX, footY, inst.trampState)
  isBranchTrampolineColliderActive(inst.zones) &&
    snapHeroToOneTrampolineCap(inst, char, heroX, footY, inst.branchTrampState)
  isPitCaveTrampolineColliderActive(inst) &&
    snapHeroToOneTrampolineCap(inst, char, heroX, footY, inst.pitCaveTrampState)
  pinHeroToMainFloorOverTrampoline(inst, char, inst.trampState)
  pinHeroToMainFloorOverTrampoline(inst, char, inst.branchTrampState)
  syncTrampolinePad(inst)
}
//
// Per-frame update.
//
function onUpdate(inst) {
  const k = inst.k
  syncForestEar(inst)
  Layers.onUpdate(inst.layers)
  inst.zones._sceneRef = inst
  inst.zones._lake && Lake.onUpdate(inst.zones._lake)
  inst.zones.water && inst.zones._lakeBubbles && LakeBubbles.onUpdate(inst.zones._lakeBubbles)
  EyeFlower.syncVisible(inst.eyeFlower)
  if (inst._forestBirdsBootstrapKick) {
    inst._forestBirdsBootstrapKick = false
    ensureForestBirdsBackgroundPlaying(inst)
  }
  if (inst.drowning) {
    const drownChar = inst.heroInst?.character
    inst.forestDrownHeroClipLock && drownChar && (drownChar.hidden = true)
    Predator.hush(inst.predator)
    updateForestCamera(inst)
    return
  }
  if (!inst.deathHandled && tryStartForestFlowerGrab(inst)) return
  syncForestPredatorPatrolBounds(inst)
  tickForestTreeFruits(inst, k.dt(), FLOOR_Y)
  inst.spikyTomatoes && SpikyTomato.onUpdate(inst.spikyTomatoes, k.dt())
  inst.shoreFallTwigs && HorizFallTwig.tickTwigPredatorRide(inst.shoreFallTwigs, k.dt())
  inst.predator && (inst.predator.homeX = predatorHomeX(inst.trampState?.x ?? inst.predator.homeX, inst.bombTreeXs))
  inst.budCine && BudCine.onUpdate(inst.budCine, k.dt(), !inst.deathHandled && !inst.drowning)
  inst.predator && !inst.predator.obj?.hidden && Predator.update(inst.predator, k.dt())
  syncPredatorStickDrawOrder(inst)
  syncTrampsBehindPredator(inst)
  inst.spikyTomatoes && shows(inst, Layers.LAYER.BOMBS) && inst.predator && !inst.predator.obj?.hidden &&
    SpikyTomato.onPredatorPass(inst.spikyTomatoes, inst.predator.x, HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, inst.heroInst?.character))
  tickForestGrass(inst, k.dt())
  inst.shoreFallTwigs && HorizFallTwig.onUpdate(
    inst.shoreFallTwigs, k.dt(), FLOOR_Y, inst.predator, inst.heroInst?.character
  )
  if (inst.touchDeathHandled) {
    tickForestBittenHero(inst)
    tickForestWithoutHero(inst, k.dt())
    inst.footParticles && ForestFootParticles.onUpdate(inst.footParticles, k.dt())
    return
  }
  if (FlowerGrab.isActive(inst.flowerGrab)) {
    updateForestFlowerGrabFrame(inst)
    return
  }
  updateForestIntroBubble(inst, k.dt())
  if (inst._mushroomLeanActive) {
    updateMushroomWhistleLean(inst)
    inst._mushroomLeanActive = inst.mushObjs.some(obj => !obj.hidden && Math.abs(obj.leanAngle ?? 0) > 0.2)
  }
  syncShoreBranchPlatform(inst)
  ChainEyeTramp.syncChainEyeTrampPads(inst)
  syncForestPitLevelIndicator(inst)
  inst.trampState.cooldown > 0 && (inst.trampState.cooldown = Math.max(0, inst.trampState.cooldown - k.dt()))
  inst.branchTrampState?.cooldown > 0 &&
    (inst.branchTrampState.cooldown = Math.max(0, inst.branchTrampState.cooldown - k.dt()))
  inst.pitCaveTrampState?.cooldown > 0 &&
    (inst.pitCaveTrampState.cooldown = Math.max(0, inst.pitCaveTrampState.cooldown - k.dt()))
  tickTrampIdleSqueeze(k, inst, inst.trampState, isRightTrampolineVisible(inst.zones))
  tickTrampIdleSqueeze(k, inst, inst.branchTrampState, isBranchTrampolineVisible(inst.zones))
  tickTrampIdleSqueeze(k, inst, inst.pitCaveTrampState, isPitCaveTrampolineVisible(inst))
  inst.trampState.squash > 0 && (inst.trampState.squash = Math.max(0, inst.trampState.squash - k.dt() * TrampMushroom.SQUASH_RELAX))
  inst.branchTrampState?.squash > 0 &&
    (inst.branchTrampState.squash = Math.max(0, inst.branchTrampState.squash - k.dt() * TrampMushroom.SQUASH_RELAX))
  inst.pitCaveTrampState?.squash > 0 &&
    (inst.pitCaveTrampState.squash = Math.max(0, inst.pitCaveTrampState.squash - k.dt() * TrampMushroom.SQUASH_RELAX))
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  //
  // Forest owns all foot FX — block hero.js dust for the whole frame.
  //
  hero.suppressDust = true
  //
  // The hero is playable from the first frame, the controls bubble included.
  //
  hero.controllable = true
  hero.controlsDisabled = false
  hero.jumpDisabled = false
  const heroX = char.pos.x
  const footY = char.pos.y + SURFACE_DETECT_Y
  inst.chainBuoys &&
    ChainBuoy.onUpdate(inst.chainBuoys, heroX, char.pos.y, k.dt(), ChainBuoy.collectSights(inst.chainBuoys, inst.predator, inst.propellerBud), !isForestHeroUnseen(inst), inst.predator)
  inst.earTrees && BombTree.onUpdate(inst.earTrees, k.dt())
  //
  // No dozing off while the controls bubble at the start is up or still to
  // come: the dream's timer starts once it is gone.
  //
  inst.dreamBubble && DreamBubble.onUpdate(inst.dreamBubble, k.dt(), isDreamBubbleAllowed(k, inst, char, heroX), !inst.pendingForestIntro && !StartBubble.isActive(inst.startBubble))
  StartBubble.onUpdate(inst.startBubble, k.dt(), forestBubbleView(k, inst))
  updateForestProximitySound(inst, char)
  const grounded = char.isGrounded?.() ?? false
  const justLanded = grounded && !inst.wasGrounded
  trackForestSafeHeroPose(inst, char, heroX, footY, grounded)
  //
  // refreshForestMainGroundJumpState clears wasJumping before foot bursts run —
  // latch landing dust here while jump state is still intact.
  //
  const landingFootBurst = justLanded && (hero.wasJumping || hero.jumpPhase === 'jumping')
  refreshForestBranchJumpState(inst, char)
  refreshForestMainGroundJumpState(inst, char, grounded, footY)
  syncForestBranchJumpReady(inst, char, grounded)
  const inStartBranchBand = isHeroOverStartBranchX(inst, heroX) &&
    footY >= inst.startBranch.y - LOG_HOVER_BAND &&
    footY <= inst.startBranch.y + BRANCH_SNAP_BELOW
  //
  // Only a real landing back on the main ground level clears the "fell from
  // the branch" flag — bouncing on the branch trampoline cap on the way down
  // is still mid-air transit, not settling on solid ground, and landing on
  // the lake floor is the drowning trigger itself (must survive to be read
  // by startDrowning() later this same frame).
  //
  const onMainGroundLevel = grounded && !isInWaterZone(inst, heroX, footY) &&
    footY >= FLOOR_Y - LOG_SNAP_STANDING_MAX
  if (inStartBranchBand) {
    inst.wasOnStartBranch = true
  } else if (onMainGroundLevel) {
    inst.wasOnStartBranch = false
  }
  syncForestHeroTrampolinePads(inst, char, heroX, footY)
  inst.wasGrounded = char.isGrounded?.() ?? false
  //
  // Bounce is the main L-log trigger; a jump-land on the cap is the backup.
  //
  const surface = detectForestSurface(inst)
  inst.sound._l2Surface = surface === 'wood' ? 'wood' : null
  if (surface === 'wood' || surface === 'ground') {
    inst.sound._forestSurface = surface
  }
  maybePlayForestEarlyLandSfx(inst, char, hero, footY, grounded)
  //
  // Landing SFX backup (collide path can miss on wood flicker / air-lock).
  // The start branch has its own dedicated wood-land trigger below — this
  // backup must skip it, or the very first landing (and any later branch
  // landing) fires both, smearing a single thump into an audible double-hit.
  //
  if (justLanded && !inst._forestEarlyLandSfxDone && (surface === 'wood' || surface === 'ground') &&
    !inst.sound._forestSfxMuted &&
    !inst.expectBranchWoodLandSound && !isHeroOnForestWoodPerch(inst, char)) {
    if ((hero.landFxCooldown || 0) <= 0) {
      hero.landFxCooldown = 0.2
      surface === 'ground'
        ? Sound.playStepSound(inst.sound, 'lesson-forest.0')
        : Sound.playLandSound(inst.sound, 'lesson-forest.0')
    }
  }
  //
  // A small puff also kicks up right as the hero starts running from a
  // standstill, not just on landing — hero.js's own run-start dust is
  // suppressed for forest (suppressDust), so it needs its own trigger here.
  //
  const startedRunning = grounded && hero.isRunning && !inst.wasHeroRunning
  inst.wasHeroRunning = hero.isRunning
  syncBranchPlatHome(inst)
  char.hidden && !inst.forestDrownHeroClipLock && !inst.pitCaveHeroForeground &&
    (char.hidden = false)
  typeof char.opacity === 'number' && char.opacity < 1 && !Hero.isBlinking(hero) &&
    (char.opacity = 1)
  isForestHeroHidden(inst) && (char.opacity = Math.min(char.opacity ?? 1, HIDDEN_HERO_OPACITY))
  snapHeroToLogPlatforms(inst, char)
  !isOnForestLakeDryFooting(inst, heroX, footY) && HorizFallTwig.snapHeroPredatorTwigRide(inst.shoreFallTwigs, char, inst.heroInst)
  inst.shoreFallTwigs && HorizFallTwig.tryPredatorTurnTowardIslandAfterLanding(
    inst.shoreFallTwigs,
    inst,
    char,
    isOnForestLakeDryFooting
  )
  inst.shoreFallTwigs && HorizFallTwig.tickPredatorIslandRetreatFallback(
    inst.shoreFallTwigs,
    inst,
    char,
    isOnForestLakeDryFooting
  )
  snapHeroToStartBranch(inst, char, heroX, footY)
  snapHeroToShoreBranch(inst, char, heroX, footY)
  snapHeroToMainGround(inst, char, heroX, footY)
  refreshForestBranchJumpState(inst, char)
  refreshForestMainGroundJumpState(inst, char, grounded, footY)
  tickForestWoodPerchLanding(inst, char)
  //
  // Foot bursts run after wood snaps so feet position and surface match the
  // solid collider — spawning earlier misread branch/log landings as ground.
  //
  const snapHeroX = char.pos.x
  const snapFootY = char.pos.y + SURFACE_DETECT_Y
  const snapSurface = detectForestSurface(inst)
  const allowFootBurst = canSpawnForestFootBurst(inst, char)
  if (landingFootBurst && allowFootBurst) {
    const lakeFloorLand = isInWaterZone(inst, snapHeroX, snapFootY) &&
      snapFootY >= FLOOR_Y - LOG_SNAP_STANDING_MAX
    !lakeFloorLand &&
      spawnForestFootLanding(inst.footParticles, snapHeroX, snapFootY, snapSurface, inst, char)
  }
  if (startedRunning && allowFootBurst && !isInWaterZone(inst, snapHeroX, snapFootY)) {
    spawnForestFootLanding(inst.footParticles, snapHeroX, snapFootY, snapSurface, inst, char)
  }
  syncForestWorldBirdsVolume(inst)
  syncForestPredatorVisibility(inst)
  syncForestPitCaveFlag(inst)
  justLanded && !isForestHeroUnseen(inst) && AppleBug.onHeroLanded(inst.appleBug, heroX)
  tickForestStartBranchFatigue(inst, char, grounded, justLanded)
  tickForestShoreBranchTwigs(inst, char, hero, grounded, justLanded)
  tickForestTomatoTreeLanding(inst, char, grounded, justLanded)
  tickForestWaterFlowerLanding(inst, char, grounded, justLanded)
  updateForestDropHint(inst, char, grounded)
  inst.heroGaze && HeroGaze.onUpdate(inst.heroGaze, hero, isForestHeroStill(inst, char, grounded))
  updateForestMidges(inst.midges, k.dt(), 1)
  updateForestPit(inst.pit, char)
  refreshForestPitFloorJumpState(inst, char, grounded, footY)
  inst.footParticles && ForestFootParticles.onUpdate(inst.footParticles, k.dt())
  syncForestAtmosphereZones(inst)
  //
  // Platform zone reveals — detect descending hero over trigger volumes.
  //
  checkGroundDecorReveal(inst, heroX, footY, grounded)
  //
  // Lake drowning — after ground snap so the hero stands on the floor first.
  //
  syncTrampBounceAirForLakeFloor(inst, heroX, footY)
  !inst.deathHandled && !inst.drowning &&
    shouldDrownInWater(inst, heroX, footY) && startDrowning(inst)
  //
  // Camera tracks the hero after all movement (drowning may have started above).
  //
  syncForestBranchJumpReady(inst, char, grounded)
  syncHeroTrampDrawOrder(inst)
  syncForestPitCaveHeroForegroundDraw(inst, char, footY)
  syncForestPitHeroDrawOrder(inst, char, footY)
  updateForestCamera(inst)
  inst.lastHeroX = char.pos.x
  //
  // Predator touch death — last check of the frame since it may destroy
  // the hero's character outright.
  //
  !inst.deathHandled && checkForestTouchDeath(inst, heroX, footY)
}
//
// Predator patrol strip — between the lake's east edge and the cave mouth.
//
//
// The idle centipede's roam strip starts a little left of the right big (shore) tree.
//
function predatorRoamLeftX(trampX) {
  const shoreTrunkX = forestShoreTreeTrunkXFromTramp(trampX)
  return shoreTrunkX == null ? null : shoreTrunkX - PREDATOR_ROAM_PAST_TREE_PX
}
//
// The idle centipede's home, the right end of its roam strip: the right
// mushroom, or short of the leftmost bomb tree where that is nearer (see
// PREDATOR_BOMB_TREE_CLEAR_PX).
//
function predatorHomeX(trampX, bombTreeXs) {
  return bombTreeXs.reduce((home, x) => Math.min(home, x - PREDATOR_BOMB_TREE_CLEAR_PX), trampX)
}
function computeForestPredatorPatrolBounds(lakeX2) {
  const crack = getCrackZone(WORLD_W, FLOOR_Y)
  const caveMouthX = getForestCaveMouthFloorLeftX(crack)
  let minX = LEFT_MARGIN + 36
  let maxX = caveMouthX - PREDATOR_CAVE_MOUTH_PAD
  if (lakeX2 != null) {
    minX = Math.max(minX, lakeX2 + PREDATOR_LAKE_EDGE_PAD)
  }
  if (maxX <= minX + 80) {
    maxX = minX + 80
  }
  return { minX, maxX }
}
function syncForestPredatorPatrolBounds(inst) {
  const pred = inst.predator
  if (!pred) return
  const bounds = computeForestPredatorPatrolBounds(inst.lakeX2)
  pred.minX = bounds.minX
  pred.maxX = bounds.maxX
  //
  // A fleeing centipede may swim past the patrol strip across the lake, and so
  // may one swimming back from the island — clamping that one snapped its
  // head onto the shore and dragged the body across the water.
  //
  if (pred.state === 'flee' || pred.islandRetreatX != null) return
  pred.x < pred.minX && (pred.x = pred.minX)
  pred.x > pred.maxX && (pred.x = pred.maxX)
}
//
// A hero jumping onto the island is taken only once he lands on it: standing
// on something, or falling with his feet down to the island's top
// (ISLAND_LAND_SLACK px above it). Rising through the island's band from the
// centipede's stick he is still in mid-air over the water — a grab there
// froze him over the lake short of the island.
//
const ISLAND_LAND_SLACK = 4
const EAR_VIEW_HALF = 0.5
function isHeroLandingOnIsland(inst, char, footY) {
  if (char.isGrounded?.()) return true
  return (char.vel?.y ?? 0) >= 0 && footY >= inst.eyeFlower.colliderTopY - ISLAND_LAND_SLACK
}
//
// Hero landed on the island means grabbed — however he got there and whatever the
// physics, stick or input state says. Runs first in the level update, before
// the stick, the centipede and the lake checks can move or drown him.
//
function tryStartForestFlowerGrab(inst) {
  if (!inst.flowerGrab || FlowerGrab.isActive(inst.flowerGrab)) return false
  if (isForestRespawnGrace(inst) || isForestHeroShielded(inst)) return false
  const char = inst.heroInst?.character
  if (!char?.pos) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  if (!EyeFlower.containsHero(inst.eyeFlower, char.pos.x, footY)) return false
  if (!isHeroLandingOnIsland(inst, char, footY)) return false
  //
  // The bank strip reaches the centipede's head: a rider still on the stick
  // there has not left it yet. Standing on the island's own ground he is no
  // rider, wherever on it he stands — on its very edge too: held for one
  // there (the stick's hold not yet let go), he stood by the plant untaken.
  //
  const onIsland = Boolean(char.isGrounded?.()) && char.curPlatform?.() === inst.eyeFlower.collider
  const riding = !onIsland && HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char)
  if (riding && !EyeFlower.isOnIsland(inst.eyeFlower, char.pos.x, footY)) return false
  //
  // Turning round to swim him home (and swimming him there) the centipede
  // carries its rider over the island: that is no landing on it.
  //
  if (riding && (HorizFallTwig.isRideTurning(inst.shoreFallTwigs) || inst.predator?.islandRetreatX != null)) return false
  destroyStrayForestHeroBody(inst.k, char)
  StartBubble.dismiss(inst.startBubble)
  FlowerGrab.start(inst.flowerGrab)
  HorizFallTwig.releasePredatorAtIsland(inst.shoreFallTwigs, inst)
  return true
}
//
// While the flower drags the hero away the level only runs the sequence,
// particles, the bursting controls bubble and camera. The camera
// follows him a little way down the root tunnel on top of its regular
// horizontal follow.
//
function updateForestFlowerGrabFrame(inst) {
  const k = inst.k
  FlowerGrab.onUpdate(inst.flowerGrab, k.dt())
  StartBubble.onUpdate(inst.startBubble, k.dt(), forestBubbleView(k, inst))
  inst.footParticles && ForestFootParticles.onUpdate(inst.footParticles, k.dt())
  updateForestCamera(inst)
  FlowerGrab.turnCamera(inst.flowerGrab)
  const drop = FlowerGrab.cameraDropY(inst.flowerGrab)
  drop > 0 && k.setCamPos(k.getCamPos().x, k.getCamPos().y + drop)
}
//
// The swallowed hero ends the forest section: he drops into the cave below
// (which then starts where the glimpse showed him land).
//
function finishForestFlowerGrab(k) {
  set(KEY_FOREST_COMPLETED, true)
  set(KEY_LAST_LESSON, FLOWER_GRAB_NEXT_LESSON)
  set(KEY_CAVE_SAFE_SPOT, null)
  createLevelTransition(k, FLOWER_GRAB_TRANSITION_FROM)
}
function isForestHeroUnseen(inst) {
  return BudCine.isHeroUnseen(inst.budCine) || isForestHeroHidden(inst)
}
//
// While Valera's film takes the camera away from the hero — leaving him, on
// the bud and coming back — nothing in the level can hurt him (the
// centipede, the lake, the island flower, the spikes): he is not on the
// screen.
//
function isForestHeroShielded(inst) {
  return BudCine.isHeroUnseen(inst.budCine) || isForestHeroHidden(inst)
}
function forestPredatorCanHuntHero(inst) {
  const char = inst.heroInst?.character
  const pred = inst.predator
  if (!char?.pos || inst.drowning || inst.deathHandled || !pred) return false
  if (!hasForestPredatorHuntBegun(inst, char.pos.x)) return false
  if (isForestRespawnGrace(inst) || isForestHeroUnseen(inst)) return false
  if (FlowerGrab.isActive(inst.flowerGrab)) return false
  if (HorizFallTwig.isHeroShieldedByTwig(inst.shoreFallTwigs, char)) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  if (isOnForestLakeDryFooting(inst, char.pos.x, footY) || isHeroOverStump(inst, char.pos.x, footY)) return false
  const predatorGroundY = pred.groundAt(char.pos.x)
  return Math.abs(footY - predatorGroundY) <= FOREST_PREDATOR_HERO_VERTICAL_BAND_PX
}
//
// Whether the centipede hunts yet: once the hero has reached the shore tree's
// trunk, for good.
//
function hasForestPredatorHuntBegun(inst, heroX) {
  if (inst.predatorHunts) return true
  const trunkX = inst.shoreTree?.x
  if (trunkX != null && heroX < trunkX) return false
  inst.predatorHunts = true
  set(KEY_PREDATOR_HUNTS, true)
  return true
}
function triggerForestBranchLandingShake(inst) {
  inst.camera && ForestCamera.triggerShake(inst.camera, FOREST_BRANCH_JUMP_SHAKE_AMP, FOREST_BRANCH_JUMP_SHAKE_DURATION)
}
//
// Ground landings near a lip-tree jolt it; the third jolt drops its tomato.
//
function tickForestTomatoTreeLanding(inst, char, grounded, justLanded) {
  if (!justLanded || !grounded || !inst.spikyTomatoes || !shows(inst, Layers.LAYER.BOMBS)) return
  if (isForestRespawnGrace(inst)) return
  if (!isOnForestMainGroundFoot(char.pos.y + SURFACE_DETECT_Y)) return
  SpikyTomato.onHeroLanded(inst.spikyTomatoes, char.pos.x)
}
//
// A ground landing by the water flower's stem shakes the flower; a full-size
// drop falls once the shake dies down.
//
function tickForestWaterFlowerLanding(inst, char, grounded, justLanded) {
  if (!justLanded || !grounded || !shows(inst, Layers.LAYER.WATER_FLOWER)) return
  if (!isOnForestMainGroundFoot(char.pos.y + SURFACE_DETECT_Y)) return
  WaterFlower.onHeroLanded(inst.waterFlower, char.pos.x) && inst.dropHint &&
    DropHint.onHeroShookDrop(inst.dropHint)
}
//
// The idle hero's gaze guide: the nearest stalk-eye, then the player.
//
function createForestHeroGaze(inst) {
  return HeroGaze.create({ buoys: inst.chainBuoys })
}
//
// The propeller bud runs from the hero along its stops (see
// PROPELLER_BUD_START_SHARE) and starts from the one saved last time.
//
function createForestPropellerBud(inst) {
  const stops = buildForestPropellerBudStops(inst)
  inst.propellerBudSavedStop = get(KEY_LEVEL_STATE, null)?.propellerBudStop ?? 0
  return PropellerBud.create({
    k: inst.k,
    stops,
    exit: { x: WORLD_W + PROPELLER_BUD_EXIT_PAST, y: FLOOR_Y - PROPELLER_BUD_EXIT_RISE },
    startStop: inst.propellerBudSavedStop,
    getHeroPos: () => isForestHeroUnseen(inst) ? null : inst.heroInst?.character?.pos ?? null,
    getEarPos: () => inst.heroInst?.character?.pos ?? null,
    isVisible: () => shows(inst, Layers.LAYER.BUD),
    sound: inst.sound,
    z: PROPELLER_BUD_Z,
    rootsZ: PROPELLER_BUD_ROOTS_Z
  })
}
//
// The bud's stops in order; one whose place is missing from the level is
// left out.
//
function buildForestPropellerBudStops(inst) {
  const perch = PropellerBud.PERCH
  const stops = []
  const start = inst.startBranch
  start && stops.push({
    x: start.x1 + (start.x2 - start.x1) * PROPELLER_BUD_START_SHARE,
    y: start.y,
    perch: perch.BRANCH,
    heroOn: () => isHeroOnStartBranch(inst, inst.heroInst?.character)
  })
  const shore = inst.shoreTree?.treeData?.horizBranch
  shore && stops.push({
    x: shore.x1 + (shore.x2 - shore.x1) * PROPELLER_BUD_BRANCH_SHARE,
    y: shore.physY,
    perch: perch.BRANCH,
    heroOn: () => isHeroOnShoreBranch(inst, inst.heroInst?.character)
  })
  const trees = inst.earTrees?.trees ?? []
  const bombTree = trees.length ? trees.reduce((best, tree) => (tree.x > best.x ? tree : best)) : null
  bombTree && stops.push({ x: bombTree.x - PROPELLER_BUD_BOMB_TREE_GAP, y: FLOOR_Y, perch: perch.GROUND })
  const flower = inst.eyeFlower
  if (!flower) return stops
  const islandX = flower.baseX + (flower.walkX2 - flower.baseX) * PROPELLER_BUD_ISLAND_SHARE
  stops.push({
    x: islandX,
    y: EyeFlower.surfaceY(flower, islandX),
    perch: perch.GROUND,
    heroOn: () => isHeroAtForestIsland(inst, islandX)
  })
  return stops
}
//
// The dream bubble may show: the camera is on the hero (not away showing
// where Valera flew), he is off the start branch and clear of the big trees'
// trunks, and the bubble fits the screen.
//
function isDreamBubbleAllowed(k, inst, char, heroX) {
  return !BudCine.isCameraAway(inst.budCine) && !isHeroOnStartBranch(inst, char) &&
    !isHeroTouchingBigTreeTrunk(inst, heroX) && isDreamBubbleOnScreen(k, inst, char)
}
//
// The hero rides the centipede up to the island or is on it already.
//
function isHeroAtForestIsland(inst, islandX) {
  const char = inst.heroInst?.character
  if (!char?.pos) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  if (EyeFlower.containsHero(inst.eyeFlower, char.pos.x, footY)) return true
  return HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char) &&
    Math.abs(char.pos.x - islandX) < PROPELLER_BUD_ISLAND_REACH
}
//
// The drop hint counts only time the hero actually runs or jumps.
//
function updateForestDropHint(inst, char, grounded) {
  inst.dropHint && DropHint.onUpdate(inst.dropHint, inst.k.dt(), !isForestHeroStill(inst, char, grounded))
}
//
// Standing still: on a surface and not moved since the last frame (after a
// run or a landing alike).
//
function isForestHeroStill(inst, char, grounded) {
  return grounded && Math.abs(char.pos.x - inst.lastHeroX) <= HERO_STILL_EPS
}
//
// Tomato burst on the ground — camera jolt, and a nearby centipede bolts away.
//
function onForestTomatoExplode(inst, x, y) {
  triggerForestCameraShake(inst)
  grantForestTomatoBurstHeroSafety(inst, x, y)
  inst.predator && !inst.predator.obj?.hidden && Predator.startFlee(inst.predator, x)
  isAppleBugBomb(inst, x) && AppleBug.onBombBurst(inst.appleBug)
}
//
// The apple bug only fears the bomb of the tree nearest its burrow (a bomb
// falls straight down from its fork, so the burst marks its tree).
//
function isAppleBugBomb(inst, burstX) {
  const trees = inst.earTrees?.trees
  if (!inst.appleBug || !trees?.length) return false
  return nearestForestTree(trees, burstX) === nearestForestTree(trees, BUG_HOLE_X)
}
function nearestForestTree(trees, x) {
  return trees.reduce((best, tree) => (Math.abs(tree.x - x) < Math.abs(best.x - x) ? tree : best))
}
//
// A burst under the hero used to overlap with flee touch-kill — keep him alive
// and in place while the centipede bolts away.
//
function grantForestTomatoBurstHeroSafety(inst, burstX, burstY) {
  const char = inst.heroInst?.character
  if (!char?.pos) return
  const footY = char.pos.y + SURFACE_DETECT_Y
  const by = burstY ?? FLOOR_Y
  const d = Math.hypot(char.pos.x - burstX, footY - by)
  if (d > TOMATO_BURST_HERO_SAFE_RADIUS) return
  inst.touchDeathGraceUntil = inst.k.time() + TOMATO_BURST_HERO_SAFE_SEC
}
//
// Left big tree: every second landing on its branch knocks a ripe apple
// loose. Landings while the tree has no ripe apple or the last apple still
// waits for the centipede do not count, nor does the hero first touching
// down where he spawns (level start, respawn).
//
function tickForestStartBranchFatigue(inst, char, grounded, justLanded) {
  if (!inst.heroSettledAfterSpawn) {
    inst.heroSettledAfterSpawn = grounded
    return
  }
  if (!justLanded || !grounded || !isHeroOnStartBranch(inst, char)) return
  triggerForestBranchLandingShake(inst)
  if (hasForestAnchorFruitDropInWorld(inst) || !hasForestRipeTreeApple(inst)) return
  inst._startBranchLandingCount = (inst._startBranchLandingCount || 0) + 1
  if (inst._startBranchLandingCount < FOREST_BRANCH_LANDINGS_TO_DROP) {
    swingForestAnchorFruit(inst)
    return
  }
  releaseForestAnchorFruit(inst) && (inst._startBranchLandingCount = 0)
}
//
// True when the hero touches a big tree's trunk — the left one (its trunk is
// TRUNK_EXCLUDE_HALF either side of its middle) or the right, shore one (its
// own trunk width): his body (DREAM_HERO_HALF_W either side of his middle)
// overlaps the trunk's span. A trunk stands the whole height he can be at.
//
function isHeroTouchingBigTreeTrunk(inst, heroX) {
  const trunks = [
    { x: inst.treeX ?? TREE_X, half: inst.trunkExcludeHalf ?? TRUNK_EXCLUDE_HALF },
    inst.shoreTree && { x: inst.shoreTree.x, half: ShoreTree.trunkHalfWidth(inst.shoreTree) }
  ]
  return trunks.some(trunk => trunk && Math.abs(heroX - trunk.x) < trunk.half + DREAM_HERO_HALF_W)
}
//
// True when the whole dream bubble over the hero's head fits in what the
// camera shows: DREAM_BUBBLE_REACH_RIGHT px right of him, DREAM_BUBBLE_REACH_UP
// above him (DREAM_BUBBLE_REACH_LEFT left of him), each inside the view.
//
function isDreamBubbleOnScreen(k, inst, char) {
  const cam = inst.camera
  if (!cam) return true
  const zoom = cam.zoom || 1
  const halfW = cam.viewW / (2 * zoom)
  const halfH = cam.viewH / (2 * zoom)
  const camPos = k.getCamPos()
  const { x, y } = char.pos
  return x - DREAM_BUBBLE_REACH_LEFT >= camPos.x - halfW &&
    x + DREAM_BUBBLE_REACH_RIGHT <= camPos.x + halfW &&
    y - DREAM_BUBBLE_REACH_UP >= camPos.y - halfH
}
//
// What the camera shows of the world (null before the camera exists): the
// controls bubble keeps inside it.
//
function forestBubbleView(k, inst) {
  const cam = inst.camera
  if (!cam) return null
  const zoom = cam.zoom || 1
  const halfW = cam.viewW / (2 * zoom)
  const halfH = cam.viewH / (2 * zoom)
  const camPos = k.getCamPos()
  return { left: camPos.x - halfW, top: camPos.y - halfH, right: camPos.x + halfW }
}
//
// True when the hero's feet stand on the invisible start-branch collider
//
function isHeroOnStartBranch(inst, char) {
  if (!char?.pos) return false
  const bundle = inst.branchPlatSegs
  const plats = bundle?.plats ?? (inst.branchPlat ? [inst.branchPlat] : [])
  const cur = char.curPlatform?.()
  if (cur && plats.some(plat => plat === cur)) return true
  const branch = inst.startBranch
  if (!branch) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  const homes = bundle?.homes
  if (homes?.length) {
    return homes.some(seg => {
      const x2 = seg.x2 ?? seg.x
      return char.pos.x >= seg.x && char.pos.x <= x2 &&
        footY >= seg.y - 8 && footY <= seg.y + LOG_SNAP_STANDING_MAX + 6
    })
  }
  return char.pos.x >= branch.x1 && char.pos.x <= branch.x2 &&
    footY >= branch.y - 8 && footY <= branch.y + LOG_SNAP_STANDING_MAX + 6
}
//
// Blocks foot bursts on any wood collider (branch, L/O/W logs, bonus log).
//
function isForestWoodFootPosition(inst, footX, footY, char) {
  if (!inst) return false
  if (inst.sound?._forestSurface === 'wood') return true
  if (isOverForestWoodSurface(inst, footX, footY)) return true
  if (char && isHeroOnStartBranch(inst, char)) return true
  if (isHeroOverStartBranchX(inst, footX) && footY < FLOOR_Y - 24) return true
  return false
}
//
// Foot bursts only belong on the main forest floor — never on the start
// branch, letter logs or any other elevated wood collider.
//
function isOnForestMainGroundFoot(footY) {
  return footY >= FLOOR_Y - LOG_SNAP_STANDING_MAX && footY <= FLOOR_Y + 36
}
//
// True when a landing/run-start foot burst is allowed this frame.
//
function canSpawnForestFootBurst(inst, char) {
  if (!char?.pos || inst?.drowning) return false
  const footX = char.pos.x
  const footY = char.pos.y + SURFACE_DETECT_Y
  if (detectForestSurface(inst) === 'wood') return false
  if (isForestWoodFootPosition(inst, footX, footY, char)) return false
  return isOnForestMainGroundFoot(footY)
}
//
// A branch-trampoline bounce lands on wood next — arm the wood land sound.
//
function onBranchTrampolineBounce(inst) {
  inst.expectBranchWoodLandSound = true
}
//
// True when parallax static layer exists from prewarm.
//
function forestParallaxSpritesPrewarmed(k) {
  return Boolean(k.getSprite(BG_STATIC_COLOR) && k.getSprite(parallaxTileName(BG_PAR_TREE1_COLOR, 0)))
}
//
// Soft right-ground opacity: opened land is solid, the unknown fades out.
//
function forestRightWorldOpacity(sc, x, rank) {
  if (!sc?.zones) return 0
  if (!sc.zones.predatorAwake) return 0
  const lakeX1 = sc.zones._lakeX1
  const lakeX2 = sc.zones._lakeX2
  if (sc.zones.water && lakeX1 != null && lakeX2 != null && x >= lakeX1 - 48 && x <= lakeX2 + 120) {
    return 1
  }
  if (sc.zones.groundDecorRight) return 1
  const stripMax = sc.zones.groundRightStripMax ?? -1
  //
  // Nothing on the right ground peeks in from the start branch. The first
  // landing past the tree opens strip 0 and the fade/lookahead can begin.
  //
  if (stripMax < 0) return 0
  const lookahead = rank === 'small' ? GROUND_DETAIL_LOOKAHEAD : GROUND_REVEAL_LOOKAHEAD
  return groundRightAppearOpacity(x, {
    stripStartX: GROUND_REVEAL_TREE_PAST_X,
    stripEndX: sc.treeStripEndX ?? sc.zones._groundStripEndX ?? WORLD_W,
    stripMax,
    heroX: sc.heroInst?.character?.pos.x ?? GROUND_REVEAL_TREE_PAST_X,
    fadeWidth: GROUND_REVEAL_FADE_WIDTH,
    lookahead
  })
}
function forestRightDecorOpacity(inst, obj) {
  const x = obj._decorWorldX ?? obj._homeX ?? 0
  return forestRightWorldOpacity(inst, x, obj._detailRank === 'small' ? 'small' : 'large')
}
//
// Opens ground strips to the right of the tree based on hero X.
//
function updateGroundRightStripReveal(inst, heroX) {
  const z = inst.zones
  const idx = groundRightStripIndexForX(heroX, GROUND_REVEAL_TREE_PAST_X, inst.treeStripEndX)
  if (idx < 0 || idx <= z.groundRightStripMax) return
  const firstStrip = z.groundRightStripMax < 0
  z.groundRightStripMax = idx
  set(KEY_GROUND_RIGHT_STRIP_MAX, idx)
  if (idx >= GROUND_RIGHT_STRIP_COUNT - 1) {
    z.groundDecorRight = true
    set(KEY_REVEALED_GROUND_DECOR_RIGHT, true)
    set(KEY_REVEALED_GROUND_DECOR, true)
  }
  firstStrip && playSegmentRevealSound(inst)
  applyZoneVisibility(inst)
  syncForestAtmosphereZones(inst)
}
//
// Right trampoline collider — visible mushroom with a live bounce.
//
function isRightTrampolineColliderActive(z) {
  return isRightTrampolineVisible(z) && Boolean(z?.rightTrampBounceLive)
}
//
// Branch trampoline collider — visible mushroom with a live bounce.
//
function isBranchTrampolineColliderActive(z) {
  return isBranchTrampolineVisible(z) && Boolean(z?.branchTrampBounceLive)
}
//
// Right trampoline mushroom is visible once revealed.
//
function isRightTrampolineVisible(z) {
  return Boolean(z?.rightTrampRevealed) && !z.trampsHidden
}
//
// Branch trampoline mushroom uses the same reveal gate.
//
function isBranchTrampolineVisible(z) {
  return Boolean(z?.branchTrampRevealed) && !z.trampsHidden
}
//
// Layout for anchor-fruit placement on the main tree canopy.
//
function buildForestTreeFruitAnchorCfg() {
  return {
    trunkX: TREE_X,
    trunkHalf: TRUNK_EXCLUDE_HALF,
    branchTrampX: TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X,
    trampClearHalf: TRAMP_GROUND_CLEAR_HALF
  }
}
//
// Short camera bump for tree reveals, tramp landings and letter pickups.
//
function triggerForestCameraShake(inst) {
  inst.camera && ForestCamera.triggerShake(inst.camera, FOREST_CAMERA_SHAKE_AMP, FOREST_CAMERA_SHAKE_DURATION)
}
//
// True while hero.js holds the landing crouch (jump-6) or pre-jump squash.
//
function forestHeroInTrampLandingPose(hero) {
  if (!hero) return false
  return (hero.landSquashTimer ?? 0) > 0 || hero.isSquashing
}
//
// True when the hero should launch from a mushroom cap (not stroll past on
// the floor). Landing on the cap always launches — no "already grounded last
// frame" / "hasn't jumped recently" exception. onCap itself already requires
// footY within a tight band right at the cap surface (isHeroAtTrampolineCap),
// which a main-floor walker's footY (~47px lower, at FLOOR_Y) can never
// satisfy, and isHeroWalkingPastTrampOnMainFloor below excludes that lane by
// height too — so nothing here needs an extra "was this a real air landing"
// guard, and adding one (a wasGroundedRef / hero.jumpPhase check) only
// re-introduces the "hero can stand motionless on part of the cap without
// bouncing" bug: once landSquashTimer/jumpPhase reset a few frames after
// settling, such a guard silently stops firing again for as long as the hero
// stays there, exactly the "no dead zones — the whole cap must always work
// as a trampoline" requirement this must not regress.
//
function wantsTrampolineCapLaunch(inst, char, onCap, state) {
  if (!onCap || !state || state.cooldown > 0) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  //
  // Pit-cave caps sit on the underground floor — not the main-lane band the
  // surface tramps use to ignore walkers on FLOOR_Y.
  //
  if (state.pitCaveTramp) return wantsPitCaveTrampolineCapLaunch(inst, char, onCap, state)
  if (isHeroWalkingPastTrampOnMainFloor(char, footY)) return false
  if ((char.isGrounded?.() ?? false) && isHeroFeetOnMainFloorLane(footY)) return false
  return true
}
//
// True while the hero strolls on the main floor lane (not a drop onto the
// cap) — true for ANY main-floor-grounded walker regardless of X, including
// directly under/beside a mushroom. The trampoline must only ever engage
// once the hero's feet are actually up at cap height (onCap in
// wantsTrampolineCapLaunch requires a tight footY band right at the cap
// surface, which main-floor footY never reaches); walking through or past a
// mushroom at floor level (scenario 2) must never snap the hero's Y up onto
// the cap or launch a bounce, no matter how close he passes. A previous
// round carved an exception out of this for hero X inside the cap's own
// footprint, intending to fix "walking onto the cap doesn't bounce" — that
// turned out to be a misdiagnosis: per the confirmed spec, walking near/into
// a mushroom is supposed to do nothing at all, so that carve-out was itself
// the bug (it let snapHeroToOneTrampolineCap's rescue logic run for plain
// floor walkers and yank them up onto the cap mid-stride).
//
function isHeroFeetOnMainFloorLane(footY) {
  return footY >= TRAMP_MAIN_LANE_FEET_MIN
}
function isHeroWalkingPastTrampOnMainFloor(char, footY) {
  const grounded = char.isGrounded?.() ?? false
  return grounded && isHeroFeetOnMainFloorLane(footY)
}
//
// Pit cave — grounded on the cave floor but not on the mushroom cap (walk past).
//
function isHeroWalkingPastPitCaveTrampOnFloor(inst, char, footY) {
  const grounded = char.isGrounded?.() ?? false
  if (!grounded || !isHeroOnForestPitFloor(inst, char, grounded, footY)) return false
  const state = inst.pitCaveTrampState
  if (!state) return false
  const onCap = isHeroAtTrampolineCap(char.pos.x, footY, state)
  !onCap && (inst.pitCaveTrampWasAboveCap = false)
  return !onCap
}
//
// Pit cave mushroom — teleport only after a fall/jump onto the cap from above.
//
function wantsPitCaveTrampolineCapLaunch(inst, char, onCap, state) {
  if (!onCap || !char?.pos) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  const capTopY = trampolineCapTopY(state)
  if (footY > capTopY + TRAMP_SNAP_BELOW) return false
  if (isHeroWalkingPastPitCaveTrampOnFloor(inst, char, footY)) return false
  const heroX = char.pos.x
  const grounded = char.isGrounded?.() ?? false
  const velY = char.vel?.y ?? 0
  const overCapX = Math.abs(heroX - state.x) < TRAMP_CAP_STAND_HALF
  const descendingOntoCap = overCapX && !grounded && velY > 24
  const aboveCap = overCapX && footY < capTopY + 6
  if (descendingOntoCap || aboveCap) inst.pitCaveTrampWasAboveCap = true
  if (!inst.pitCaveTrampWasAboveCap) return false
  inst.pitCaveTrampWasAboveCap = false
  return true
}
//
// Snaps the hero onto one mushroom cap when feet tunnel through the collider.
//
function snapHeroToOneTrampolineCap(inst, char, heroX, footY, state) {
  if (!state) return
  const pitPad = state.pitCaveTramp
  const branchPad = !pitPad && state === inst.branchTrampState
  const colliderActive = pitPad
    ? isPitCaveTrampolineColliderActive(inst)
    : branchPad
      ? isBranchTrampolineColliderActive(inst.zones)
      : isRightTrampolineColliderActive(inst.zones)
  if (!colliderActive) return
  if (forestHeroInTrampLandingPose(inst.heroInst)) return
  if (isHeroWalkingPastTrampOnMainFloor(char, footY)) return
  if (pitPad && isHeroWalkingPastPitCaveTrampOnFloor(inst, char, footY)) return
  if (!pitPad && isHeroFeetOnMainFloorLane(footY)) return
  if (Math.abs(heroX - state.x) >= TRAMP_CAP_HALF) return
  const velY = char.vel?.y ?? 0
  if (velY < 0) return
  const capTop = trampolineCapTopY(state)
  //
  // syncTrampolinePad already keeps a real static collider under the cap, so
  // Kaplay resolves an ordinary landing there on its own — this only needs to
  // rescue a genuine high-speed tunnel-through (feet clearly *below* the cap
  // surface), not repin every frame the feet are merely hovering near it.
  // Re-pinning every frame here used to fight Kaplay's own landing resolve
  // exactly like the old pinHeroToMainFloorOverTrampoline bug: forcing pos.y
  // / vel.y back every frame never gave isGrounded() a frame to settle true,
  // so every grounded-gated follow-up (the late bounce pass, hero.js's own
  // land-squash) never fired and the hero froze in mid-air above the cap —
  // jumpPhase stuck on 'jumping' forever, most visible right after a bounce
  // launches the hero back down onto its own still-cooling-down cap.
  //
  // A previous round added a second, unbounded clause here ("grounded and
  // below cap Y, pin regardless of margin") to catch a walking approach — but
  // per the confirmed spec (see isHeroWalkingPastTrampOnMainFloor) walking
  // near/onto a mushroom must never snap the hero onto the cap at all, and
  // that clause was true for virtually any grounded hero in the X-zone
  // (main-floor footY sits only ~1px under the TRAMP_SNAP_BELOW margin),
  // which is exactly what made the hero appear to "walk onto the trampoline"
  // instead of walking past it. Removed — this rescue only ever needs the
  // narrow high-speed-tunnel margin below.
  //
  const pitFloorFeetY = trampolineCapFloorY(state)
  const sunkPastCap = pitPad
    ? footY > capTop + TRAMP_SNAP_BELOW && footY < pitFloorFeetY - PIT_CAVE_TRAMP_TUNNEL_FLOOR_CLEAR
    : footY > capTop + TRAMP_SNAP_BELOW && footY < TRAMP_MAIN_LANE_FEET_MIN
  //
  // Only a fall that already passed through the cap from above. A sideways
  // pass must not be pinned onto the pad — that left the hero standing in
  // the air beside the mushroom, then sinking through the floor.
  //
  if (sunkPastCap) {
    pitPad && (inst.pitCaveTrampWasAboveCap = true)
    pinHeroOnTrampolineCap(char, capTop, state)
  }
}
//
// Margin kept inside the existing cap X-zone when the late bounce pass
// clamps X back in after an edge-catch pin (see clampHeroIntoTrampolineCapX
// below) — not a zone widening, just slack so the clamped position reliably
// still reads as "on cap" (a strict `<` compare against the same zone
// half-width) on the check that follows.
//
const TRAMP_PIN_X_CLAMP_MARGIN = 4
//
// Pins feet on the mushroom cap — bypasses land-squash guards in settleHeroOnLog.
// Flags state._edgeCatchPinned so runForestTrampolineLatePass (which runs
// later in the SAME frame, after hero.js's character.move() has already
// applied this frame's horizontal step — horizontal movement never goes
// through char.vel.x in this game, so it cannot be caught/clamped here) can
// clamp X back into the zone before checking onCap. Without that, the Y-snap
// alone left X free to keep sliding out of the zone via that same-frame
// move() call, so a fast horizontal approach carried the hero back outside
// the cap's X range before the bounce check ever saw him "on" it — he'd sink
// onto the main floor beside the mushroom without ever bouncing, and sit
// there motionless afterward.
//
function pinHeroOnTrampolineCap(char, capTop, state = null) {
  moveForestHeroTo(char, char.pos.x, capTop - SURFACE_DETECT_Y + WOOD_LOG_SNAP_EMBED)
  char.vel && (char.vel.y = 0)
  state && (state._edgeCatchPinned = true)
}
//
// Clamps the hero's X back into a pad's cap zone after an edge-catch pin —
// called from the late bounce pass, after this frame's character.move() has
// already run, so it undoes exactly the drift described above. Only ever
// pulls the hero toward the cap center, never past its existing radius —
// not a zone widening.
//
function clampHeroIntoTrampolineCapX(char, state) {
  if (!state?._edgeCatchPinned || !char?.pos) return
  state._edgeCatchPinned = false
  const half = TRAMP_CAP_HALF - TRAMP_PIN_X_CLAMP_MARGIN
  //
  // Never drag a hero who only brushed the side of the pad onto the cap.
  //
  if (Math.abs(char.pos.x - state.x) > TRAMP_CAP_HALF) return
  const clamped = Math.min(state.x + half, Math.max(state.x - half, char.pos.x))
  clamped !== char.pos.x && moveForestHeroTo(char, clamped, char.pos.y)
}
//
// First mushroom reveal — collider off, hero passes through to FLOOR_Y.
//
function pinHeroToMainFloorOverTrampoline(inst, char, state) {
  if (!state || !char?.pos) return
  const branchPad = state === inst.branchTrampState
  const colliderActive = branchPad
    ? isBranchTrampolineColliderActive(inst.zones)
    : isRightTrampolineColliderActive(inst.zones)
  if (colliderActive) return
  const hero = inst.heroInst
  if (forestHeroInTrampLandingPose(hero)) return
  const heroX = char.pos.x
  if (Math.abs(heroX - state.x) >= TRAMP_NEAR_X) return
  //
  // createLevelBounds's real "floor" body already spans this X with no gap,
  // so an ordinary jump or fall near an inactive/unarmed trampoline lands on
  // it exactly like anywhere else in the level — this only needs to catch a
  // genuine tunnel-through-the-floor glitch (feet clearly *below* FLOOR_Y),
  // not the whole "mushroom cap height down to the floor" band a normal
  // jump's descent naturally passes through. This used to force-write pos.y
  // / zero vel.y every single frame the feet were anywhere in that generous
  // band — cancelling every takeoff outright (jumpPhase snapped back to
  // 'none' next frame with the hero still glued to the ground) and, even
  // once only guarded on the way up, still fighting Kaplay's own landing
  // resolve on the way down (isGrounded stuck oscillating a few px above
  // the floor forever, jumpPhase wedged on 'jumping').
  //
  // Mid-jump frames tuck the hitbox up, so pos.y + SURFACE_DETECT_Y sits well
  // below the real collider bottom. Testing that sprite foot line pinned a
  // slow fall over a hidden mushroom back up every few frames before the
  // tucked box ever reached the floor — the hero never grounded and hung on
  // a jump frame.
  //
  const bottomY = forestHeroHitboxBottomY(char)
  const sunkThroughFloor = bottomY > FLOOR_Y + LOG_SNAP_STANDING_MAX
  if (!sunkThroughFloor) return
  moveForestHeroTo(char, char.pos.x, char.pos.y - (bottomY - FLOOR_Y))
  char.vel && (char.vel.y = 0)
}
//
// World Y of the hero collider's bottom edge (follows the jump tuck).
//
function forestHeroHitboxBottomY(char) {
  const box = char.worldArea?.()?.bbox?.()
  return box ? box.pos.y + box.height : char.pos.y + SURFACE_DETECT_Y
}
//
// Catches the hero on the shore tree horizontal branch (same band logic as start branch).
//
function snapHeroToShoreBranch(inst, char, heroX, footY) {
  //
  // Only a hero who was over the branch top last frame is caught.
  //
  const prevFootY = inst._shoreBranchPrevFootY ?? footY
  inst._shoreBranchPrevFootY = footY
  const home = inst.shoreBranchPlatHome
  if (!home || inst.drowning) return
  const x2 = home.x2 ?? home.x
  if (heroX < home.x || heroX > x2) {
    inst._shoreBranchTunnelArmed = true
    return
  }
  const hero = inst.heroInst
  if (hero?.isSquashing || hero?.jumpPhase === 'jumping') return
  const velY = char.vel?.y ?? 0
  if (velY < 0) {
    inst._shoreBranchTunnelArmed = true
    return
  }
  const platTop = home.y
  const grounded = char.isGrounded?.() ?? false
  if (grounded && footY <= platTop + LOG_SNAP_STANDING_MAX) {
    inst._shoreBranchTunnelArmed = true
    return
  }
  const wasAbove = prevFootY <= platTop + LOG_SNAP_TOLERANCE
  const inCatchBand = footY >= platTop - LOG_HOVER_BAND && footY <= platTop + BRANCH_SNAP_BELOW
  if (!inCatchBand || !wasAbove) {
    inst._shoreBranchTunnelArmed = true
    return
  }
  if (inst._shoreBranchTunnelArmed === false) return
  inst._shoreBranchTunnelArmed = false
  settleHeroOnLog(inst, char, platTop)
}
function snapHeroToStartBranch(inst, char, heroX, footY) {
  //
  // Only a hero who was over the branch top last frame is caught (one that
  // jumps up through the branch from below is not pulled onto it).
  //
  const prevFootY = inst._startBranchPrevFootY ?? footY
  inst._startBranchPrevFootY = footY
  if (!inst.startBranch || inst.drowning) return
  if (!isHeroOverStartBranchX(inst, heroX)) {
    inst._startBranchTunnelArmed = true
    return
  }
  const hero = inst.heroInst
  if (hero?.isSquashing || hero?.jumpPhase === 'jumping') return
  const velY = char.vel?.y ?? 0
  if (velY < 0) {
    inst._startBranchTunnelArmed = true
    return
  }
  const platTop = inst.startBranch.y
  const grounded = char.isGrounded?.() ?? false
  if (grounded && footY <= platTop + LOG_SNAP_STANDING_MAX) {
    inst._startBranchTunnelArmed = true
    return
  }
  const wasAbove = prevFootY <= platTop + LOG_SNAP_TOLERANCE
  const inCatchBand = footY >= platTop - LOG_HOVER_BAND && footY <= platTop + BRANCH_SNAP_BELOW
  if (!inCatchBand || !wasAbove) {
    inst._startBranchTunnelArmed = true
    return
  }
  if (inst._startBranchTunnelArmed === false) return
  inst._startBranchTunnelArmed = false
  settleHeroOnLog(inst, char, platTop)
}
//
// Prevents rare fall-through on the main floor (hero sinks below the floor line).
//
function isHeroOverOpenCaveMouth(inst, heroX) {
  const pit = inst.pit
  if (!pit?.collapsed) return false
  const crack = getCrackZone(WORLD_W, FLOOR_Y)
  return heroX >= crack.x1 - 12 && heroX <= crack.x2 + 12
}
function snapHeroToMainGround(inst, char, heroX, footY) {
  if (inst.drowning) return
  const crack = getCrackZone(WORLD_W, FLOOR_Y)
  //
  // Never snap over the crack mouth — the hero must fall through into the pit.
  //
  const floorEndX = getForestCaveMouthFloorLeftX(crack)
  if (heroX < LEFT_MARGIN + 8 || heroX >= floorEndX - 16) return
  if (isHeroOverOpenCaveMouth(inst, heroX)) return
  if (isHeroStandingOnTrampolineCap(inst, heroX, footY, inst.trampState)) return
  if (isHeroStandingOnTrampolineCap(inst, heroX, footY, inst.branchTrampState)) return
  const velY = char.vel?.y ?? 0
  if (velY < 0) return
  //
  // Standing on the floor — Kaplay owns the pose; never re-pin (caused bounce loops).
  //
  // The sink test reads the collider bottom, not footY: a slow fall keeps the
  // jump-tucked hitbox well above the sprite feet, and footY used to repin the
  // hero up before the box ever touched the floor (endless frozen jump frame).
  //
  const bottomY = forestHeroHitboxBottomY(char)
  if (bottomY <= HERO_FLOOR_Y + LOG_SNAP_STANDING_MAX) return
  //
  // Feet under the floor line, including a shallow sink beside a mushroom.
  //
  if (bottomY <= HERO_FLOOR_Y + MAIN_GROUND_SINK_RESCUE_MAX) {
    moveForestHeroTo(char, char.pos.x, char.pos.y - (bottomY - HERO_FLOOR_Y))
    char.vel && char.vel.y > 0 && (char.vel.y = 0)
  }
}
//
// Keeps the hero standing on solid log platforms (prevents fall-through).
//
function snapHeroToLogPlatforms(inst, char) {
  //
  // The snap keeps running while a dialog is open — otherwise a hero that
  // tunnelled into a log during the pickup frame stays sunk until close.
  //
  if (inst.drowning) return
  const hero = inst.heroInst
  //
  // Never interrupt crouch→jump squash — that left the hero unable to leave
  // the log (jump "broke" after landing on wood).
  //
  if (hero?.isSquashing) {
    inst.logHoverFrames = 0
    return
  }
  const velY = char.vel?.y ?? 0
  //
  // Never touch a rising hero — jumps must launch untouched, like on the branch.
  //
  if (velY < 0) {
    inst.logHoverFrames = 0
    return
  }
  const heroX = char.pos.x
  const footY = char.pos.y + SURFACE_DETECT_Y
  const grounded = typeof char.isGrounded === 'function' && char.isGrounded()
  const homes = []
  //
  // Start branch — always solid even while the tree sprite is hidden
  //
  if (inst.startBranch) {
    homes.push({
      x: inst.startBranch.x1,
      y: inst.startBranch.y,
      w: inst.startBranch.x2 - inst.startBranch.x1,
      dropY: 0
    })
  }
  let hoverHome = null
  for (const home of homes) {
    const w = home.w ?? LOG_W
    const dropY = home.dropY ?? LOG_COLLISION_DROP_Y
    const isStartBranch = inst.startBranch &&
      home.x === inst.startBranch.x1 &&
      home.y === inst.startBranch.y
    //
    // Mid-air branch jumps must not be pinned at apex (hover / anti-tunnel)
    //
    if (isStartBranch && hero?.jumpPhase === 'jumping' && !grounded) {
      continue
    }
    if (heroX < home.x - LOG_SNAP_X_SLACK || heroX > home.x + w + LOG_SNAP_X_SLACK) continue
    //
    // Physics top of the log = sprite top + the collision drop offset.
    //
    const platTop = home.y + dropY
    //
    // Standing on the log like on the branch / ground: Kaplay owns the pose.
    //
    if (grounded && footY <= platTop + LOG_SNAP_STANDING_MAX) {
      inst.logHoverFrames = 0
      return
    }
    //
    // Trampoline arcs onto the thin L log can rest in this band without
    // isGrounded — jump-6 stays up and Space never arms. One settle, then idle.
    //
    const stuckOnContact = !isStartBranch && !grounded && velY >= 0 && velY < LOG_SNAP_FALL_VEL &&
      footY >= platTop - LOG_SNAP_TOLERANCE && footY <= platTop + LOG_SNAP_DEEP_SINK &&
      (hero?.jumpPhase === 'jumping' || hero?.wasJumping || (hero?.landSquashTimer ?? 0) > 0)
    if (stuckOnContact) {
      settleHeroOnLog(inst, char, platTop)
      inst.trampBounceAir = false
      inst.branchTrampBounceAir = false
      inst.logHoverFrames = 0
      return
    }
    //
    // Anti-tunnel: only deep sinks. Shallow overlap is normal landing contact.
    //
    if (footY > platTop + LOG_SNAP_DEEP_SINK && footY <= platTop + LOG_SNAP_BELOW) {
      //
      // Still in a real fall — let Kaplay land; pinning mid-fall broke jumps.
      // Start branch: always snap — thin collider over the lake must not tunnel.
      //
      if (velY >= LOG_SNAP_FALL_VEL && !isStartBranch) continue
      settleHeroOnLog(inst, char, platTop)
      inst.logHoverFrames = 0
      return
    }
    //
    // Hover candidate: suspended above the log, no vertical motion, no ground
    // contact — counted across frames by the watchdog below.
    //
    const suspended = footY < platTop - LOG_SNAP_TOLERANCE && footY >= platTop - LOG_HOVER_BAND
    suspended && velY < 1 && !grounded && (hoverHome = home)
  }
  //
  // Hover watchdog: only a genuinely stuck hero stays motionless above a log
  // for several consecutive frames — pull him down onto the surface.
  //
  if (!hoverHome) {
    inst.logHoverFrames = 0
    return
  }
  const hoverIsStartBranch = inst.startBranch &&
    hoverHome.x === inst.startBranch.x1 &&
    hoverHome.y === inst.startBranch.y
  if (hoverIsStartBranch && (hero?.jumpPhase === 'jumping' || hero?.wasJumping)) {
    inst.logHoverFrames = 0
    return
  }
  inst.logHoverFrames += 1
  if (inst.logHoverFrames >= LOG_HOVER_FRAMES) {
    const dropY = hoverHome.dropY ?? LOG_COLLISION_DROP_Y
    settleHeroOnLog(inst, char, hoverHome.y + dropY)
    inst.logHoverFrames = 0
  }
}
//
// Pins the hero on a log top with a 1 px embed so Kaplay keeps him grounded
// (exact surface placement left isGrounded false → jump squash never fired).
// postLandAirLock blocks a snap-induced second crouch.
//
function settleHeroOnLog(inst, char, platTop, skipPostLandLock = false) {
  const hero = inst.heroInst
  //
  // During letter dialogs always settle — land-squash must not leave the hero
  // hovering / twitching on wood while controls are locked.
  //
  if (hero?.isSquashing && !skipPostLandLock) return
  char.pos.y = platTop - SURFACE_DETECT_Y + WOOD_LOG_SNAP_EMBED
  if (char.vel) char.vel.y = 0
  if (!hero) return
  !skipPostLandLock && (hero.postLandAirLock = Math.max(hero.postLandAirLock || 0, POST_LAND_AIR_LOCK_FOREST))
  hero.landFxCooldown = Math.max(hero.landFxCooldown || 0, 0.2)
  hero.canJump = true
  //
  // Only force idle when still marked airborne after a deep snap — never
  // mid-fall (caller already gated on low velY).
  //
  if (hero.jumpPhase === 'jumping') {
    Hero.syncPlatformLanding(hero)
  }
}
//
// Drives the visible lake sink — Kaplay tween so Y is not fought by physics.
//
function beginDrownSinkTween(inst) {
  const k = inst.k
  const floorY = drownFloorStandY()
  const sinkTargetY = forestLakeRimY(inst, inst.drownToX ?? inst.drownSinkX) + DROWN_UNDER_RIM
  const fromY = inst.drownSinkY
  inst.drownSinkFromY = fromY
  inst.drownSinkEndY = sinkTargetY
  inst.drownSinkTween?.cancel?.()
  const runSinkPhase = (startY, endY, speed, onComplete) => {
    const distance = endY - startY
    if (distance <= 0.01) {
      onComplete?.()
      return
    }
    const duration = distance / speed
    inst.drownSinkTween = k.tween(startY, endY, duration, (y) => {
      inst.drownSinkY = y
      inst.heroInst.drownSinkY = y
      applyDrownSinkPose(inst)
    }, k.easings.linear)
    inst.drownSinkTween.onEnd(() => {
      inst.drownSinkY = endY
      inst.heroInst.drownSinkY = endY
      applyDrownSinkPose(inst)
      onComplete?.()
    })
  }
  const completeDrown = () => !inst.deathHandled && finishDrowning(inst)
  if (fromY < floorY - 0.5) {
    const dropSec = (floorY - fromY) / DROWN_DESCEND_SPEED
    runSinkPhase(fromY, floorY, DROWN_DESCEND_SPEED, () => {
      runSinkPhase(floorY, sinkTargetY, drownSinkSpeed(sinkTargetY - floorY, dropSec), completeDrown)
    })
  } else {
    runSinkPhase(fromY, sinkTargetY, drownSinkSpeed(sinkTargetY - fromY, 0), completeDrown)
  }
}
//
// How fast the hero sinks `distance` px out of sight, `spent` s of his
// drowning gone already (see DROWN_MAX_SEC).
//
function drownSinkSpeed(distance, spent) {
  return Math.max(DROWN_UNIFIED_SINK_SPEED, distance / Math.max(DROWN_MIN_SINK_SEC, DROWN_MAX_SEC - spent))
}
//
// Spawns a landing/run-start dust burst tinted to the surface under the
// hero's feet.
//
function spawnForestFootLanding(inst, footX, footY, surface, sceneInst, char) {
  if (!inst || sceneInst?.drowning || surface === 'wood') return
  //
  // Wood guard: surface tags and foot position can disagree for a frame
  // before/after log snaps — never leave dust on branch or log platforms.
  //
  if (isForestWoodFootPosition(sceneInst, footX, footY, char)) return
  //
  // Only the main ground gets a puff — branch and log tops stay clean.
  //
  if (!isOnForestMainGroundFoot(footY)) return
  ForestFootParticles.spawnLanding(
    inst,
    footX,
    footY,
    footParticleColor(surface)
  )
}
//
// Picks earth or bark tone for foot particles based on the landing surface
//
function footParticleColor(surface) {
  return surface === 'wood' ? forestRgb(FOREST_PAL.treeGray.trunk) : GROUND_DARK
}
//
// The layers panel's hooks into the level (forest-layers.js create).
//
function forestLayersCfg(inst) {
  return { k: inst.k, level: inst, onLines: () => showForestLayers(inst), onPlace: (spot, on) => placeForestHero(inst, spot, on) }
}
//
// Whether a layer is shown (always, with no panel and while the level is
// being built).
//
function shows(inst, key) {
  return Layers.shows(inst?.layers ?? null, key)
}
//
// What is shown by the level's own switches, as the panel's boxes have it.
//
function showForestLayers(inst) {
  inst.zones.trampsHidden = !shows(inst, Layers.LAYER.TRAMPOLINES)
  inst.chainBuoys && (inst.chainBuoys.hidden = !shows(inst, Layers.LAYER.STALK_EYES))
  inst.fruitLayer.hidden = !shows(inst, Layers.LAYER.APPLES)
  applyZoneVisibility(inst)
}
//
// A tap with three fingers opens the panel there and then, or closes it.
//
function toggleForestLayers(inst) {
  inst.layers = Layers.toggle(inst.layers, forestLayersCfg(inst))
  showForestLayers(inst)
}
//
// The level left: the panel taken off the page, its tap no more listened for.
//
function closeForestLayers(inst) {
  inst.stopLayersTap?.()
  Layers.destroy(inst.layers)
  inst.layers = null
}
//
// The panel's "hidden hero": nothing sees or hurts him.
//
function isForestHeroHidden(inst) {
  return Layers.isOn(inst.layers, Layers.LAYER.HIDDEN_HERO)
}
//
// One of the panel's hero's boxes ticked (he is put at its place) or
// unticked (at the level's start), while he is in play.
//
function placeForestHero(inst, spot, on) {
  const char = inst.heroInst?.character
  if (!char?.exists?.() || inst.drowning || inst.deathHandled || inst.touchDeathHandled || FlowerGrab.isActive(inst.flowerGrab)) return
  inst.shoreFallTwigs && HorizFallTwig.snapHeroPredatorTwigRide(inst.shoreFallTwigs, null, inst.heroInst)
  moveForestHeroTo(char, on ? forestSpotX(inst, spot) : inst.forestFirstStartGroundSpawnX, HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED)
  char.vel && (char.vel.x = 0, char.vel.y = 0)
  char.hidden = false
  inst._inForestPitCave = false
  inst.pitCaveHeroForeground = false
  snapForestCameraToHero(inst.camera, inst.heroInst)
}
function forestSpotX(inst, spot) {
  if (spot === Layers.HERO_SPOT.LAKE_SHORE) return inst.lakeX2 + SPOT_SHORE_GAP
  return getForestPitEarthBandMouthCutoutForPit(inst.pit).leftX - SPOT_PIT_GAP
}
//
// Shows the crawler once the branch mushroom has woken it.
//
function syncForestPredatorVisibility(inst) {
  const pred = inst.predator
  pred?.obj &&
    (pred.obj.hidden = !(inst.zones.predatorAwake && shows(inst, Layers.LAYER.CENTIPEDE)))
}
//
// Hides the Kaplay hero sprite; PIT_CAVE_HERO_FOREGROUND_Z redraws it above decor.
//
function syncForestPitCaveHeroForegroundDraw(inst, char, footY) {
  if (!char?.pos || inst.drowning || inst.deathHandled || inst.touchDeathHandled ||
    inst.forestDrownHeroClipLock) {
    inst.pitCaveHeroForeground && (char.hidden = false, inst.pitCaveHeroForeground = false)
    return
  }
  const inCave = isHeroInsideForestPitCave(inst, char.pos.x, char.pos.y, footY)
  if (inCave) {
    inst.pitCaveHeroForeground = true
    char.hidden = true
    return
  }
  if (inst.pitCaveHeroForeground) {
    char.hidden = false
    inst.pitCaveHeroForeground = false
  }
}
//
// Lifts the hero above the cave mouth lip drawn in onDrawWorld.
//
function syncForestPitHeroDrawOrder(inst, char, footY) {
  if (!char?.pos || inst.drowning || inst.deathHandled || inst.touchDeathHandled) return
  const pit = inst.pit
  if (!pit?.zone || !pit.collapsed) return
  if (inst.pitCaveHeroForeground) return
  if (isHeroInsideForestPitCave(inst, char.pos.x, char.pos.y, footY)) {
    char.z = CFG.visual.zIndex.player + 24
    return
  }
  const inMouthX = char.pos.x >= pit.zone.x1 && char.pos.x <= pit.zone.x2
  const pastLip = footY > pit.floorY + 3
  inMouthX && pastLip && (char.z = CFG.visual.zIndex.player + 8)
}
//
// Start-branch collider is thin — keep jump armed whenever the hero stands on it.
//
function syncForestBranchJumpReady(inst, char, grounded) {
  if (!char?.pos) return
  if (!isHeroOnStartBranch(inst, char)) return
  const hero = inst.heroInst
  if (!hero || hero.isSquashing) return
  const velY = char.vel?.y ?? 0
  if (!grounded && Math.abs(velY) > 48) return
  if (grounded && (hero.jumpPhase === 'jumping' || hero.wasJumping)) {
    Hero.syncPlatformLanding(hero)
    hero.jumpPhase = 'none'
    hero.wasJumping = false
    hero.postLandAirLock = 0
  }
  hero.canJump = true
  hero.jumpKeyReleaseGate = false
  hero.jumpDisabled = false
}
//
// Draw the hero above log platforms while bouncing on a trampoline.
//
function syncHeroTrampDrawOrder(inst) {
  syncPredatorStickDrawOrder(inst)
  syncTrampsBehindPredator(inst)
  const ch = inst.heroInst?.character
  if (!ch) return
  if (inst.drowning) {
    const drownZ = inst.heroInst.drownHeroDrawZ ?? DROWN_HERO_DRAW_Z
    ch.z !== drownZ && (ch.z = drownZ)
    return
  }
  const onBranch = isHeroOnStartBranch(inst, ch)
  const onBranchCap = isOnBranchTrampolineCap(inst, ch)
  onBranch && !onBranchCap && inst.branchTrampBounceAir &&
    (inst.branchTrampBounceAir = false)
  const rightInFront = inst.trampBounceAir
  let targetZ = CFG.visual.zIndex.player
  //
  // The left tree covers the hero on the branch, in the whole flight of a
  // jump from it (until he lands somewhere else) and in the air over the
  // branch on his way onto it, and in the whole flight of a
  // branch-trampoline bounce; only standing on the cap lifts him above it.
  //
  inst.branchJumpBehind = isHeroBranchJumpBehind(inst, ch, onBranch)
  const behindLeftTree = onBranch || inst.branchJumpBehind || inst.branchTrampBounceAir
  behindLeftTree && (targetZ = CFG.visual.zIndex.platforms - 3)
  !behindLeftTree && ch.pos.x > BUG_HOLE_HERO_FRONT_X1 && ch.pos.x < BUG_HOLE_HERO_FRONT_X2 &&
    (targetZ = BUG_HOLE_FRONT_Z)
  onBranchCap &&
    (targetZ = CFG.visual.zIndex.platforms + 2)
  !onBranch && rightInFront &&
    (targetZ = CFG.visual.zIndex.player + 2)
  //
  // On the centipede's stick he rides in its group, just over the stick
  // (behind both trampoline caps, like the centipede itself).
  //
  const predatorZ = inst.predator?.obj?.z
  predatorZ !== undefined && HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, ch) &&
    (targetZ = predatorZ + PREDATOR_RIDER_DZ)
  const footY = ch.pos.y + SURFACE_DETECT_Y
  !inst.pitCaveHeroForeground &&
    isHeroInsideForestPitCave(inst, ch.pos.x, ch.pos.y, footY) &&
    (targetZ = CFG.visual.zIndex.player + 24)
  ch.z !== targetZ && (ch.z = targetZ)
}
//
// A trampoline mushroom the centipede is at (any body part within
// TRAMP_PREDATOR_REACH of its cap) draws just under the centipede's layer,
// whatever layer that is (feasting it rises over the fruit, and drops back
// once the feast is broken off): the mushroom is always behind it. Away from
// it the mushroom keeps its own layer.
//
function syncTrampsBehindPredator(inst) {
  const pred = inst.predator
  const predatorZ = pred && !pred.obj?.hidden ? pred.obj?.z : undefined
  syncTrampBehindPredator(inst.trampBundle, pred, predatorZ)
  syncTrampBehindPredator(inst.branchTrampBundle, pred, predatorZ)
}
function syncTrampBehindPredator(bundle, pred, predatorZ) {
  if (!bundle) return
  const reach = TRAMP_CAP_W / 2 + TRAMP_PREDATOR_REACH
  const x = bundle.state.x
  const near = predatorZ !== undefined && pred.segments.some(seg => Math.abs(seg.x - x) < reach)
  const z = near ? Math.min(bundle.homeZ, predatorZ - TRAMP_UNDER_PREDATOR_DZ) : bundle.homeZ
  bundle.drawLayer.z !== z && (bundle.drawLayer.z = z)
}
//
// The stick on the centipede's back has exactly the centipede's layer (it is
// made after it, so it draws over it), re-synced right after the centipede moves
// so it never lags a frame behind a layer change.
//
function syncPredatorStickDrawOrder(inst) {
  const layer = inst.predatorStickLayer
  const predatorZ = inst.predator?.obj?.z
  if (!layer || predatorZ === undefined) return
  const z = predatorZ + PREDATOR_STICK_DZ
  layer.z !== z && (layer.z = z)
}
//
// Pit cave mushroom trampoline — same exit as the old ground portal: the hero
// pops onto the strip between the big tree and the branch trampoline.
//
const PIT_MUSH_GROUND_LAUNCH_MULT = 1.12
//
// Pit cave snap — only between the cap lip and the cave floor, never while
// walking the pit floor under the mushroom (that used to yank him onto the cap).
//
const PIT_CAVE_TRAMP_TUNNEL_FLOOR_CLEAR = LOG_SNAP_STANDING_MAX + 6
function setupForestPitCaveTrampoline(inst) {
  const pit = inst.pit
  if (!pit?.zone) return
  const k = inst.k
  const pitFloorY = pit.floorY + pit.zone.depth
  const trampX = getForestPitCaveTrampolineX(pit) ?? pit.portalX
  const bundle = createMushroomTrampoline(k, trampX, pitFloorY, inst.zones, {
    pitCaveTramp: true,
    drawZ: PIT_CAVE_FRONT_STONES_Z - 0.5,
    mushroom: TrampMushroom.TRAMP_MUSHROOM.CAVE
  })
  inst.pitCaveTrampBundle = bundle
  inst.pitCaveTrampState = bundle.state
  inst.pitCaveTrampPad = k.add([
    k.rect(TRAMP_PAD_W, TRAMP_PAD_H),
    k.pos(-500, PLATFORM_HIDE_Y),
    k.anchor('center'),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName
  ])
  inst.pitCaveTrampBounceAir = false
  syncPitCaveTrampolineDrawLayer(inst)
}
function isPitCaveTrampolineVisible(inst) {
  return Boolean(inst?.pit)
}
function isPitCaveTrampolineColliderActive(inst) {
  return isPitCaveTrampolineVisible(inst)
}
function syncPitCaveTrampolineDrawLayer(inst) {
  const layer = inst.pitCaveTrampBundle?.drawLayer
  layer && (layer.hidden = !isPitCaveTrampolineVisible(inst))
}
//
// Pit cave mushroom — same exit as the old ground portal: teleport between the
// big tree and the branch trampoline, then launch upward (cap landing only,
// same late pass as the other trampoline mushrooms).
//
function tryPitCaveTrampTeleport(inst, state, char) {
  if (!state || state.cooldown > 0 || !char?.pos) return false
  const onCap = isOnTrampolineCap(inst, char, state)
  if (!wantsTrampolineCapLaunch(inst, char, onCap, state)) return false
  if ((char.vel?.y ?? 0) < -40) return false
  launchHeroFromPitCaveMushroom(inst)
  state.cooldown = TRAMP_COOLDOWN
  state.squash = TRAMP_SQUASH_MAX
  inst.pitCaveTrampBounceAir = true
  return true
}
function forestPitCaveExitX(inst) {
  const cfg = inst.treeFruitAnchorCfg
  if (cfg) return computeForestAnchorFruitDropX(cfg)
  const trunkX = inst.treeX ?? TREE_X
  const trunkHalf = inst.trunkExcludeHalf ?? TRUNK_EXCLUDE_HALF
  const branchTrampX = inst.branchTrampX ?? trunkX + trunkHalf + BRANCH_TRAMP_OFFSET_X
  return computeForestAnchorFruitDropX({
    trunkX,
    trunkHalf,
    branchTrampX,
    trampClearHalf: TRAMP_GROUND_CLEAR_HALF
  })
}
function launchHeroFromPitCaveMushroom(inst) {
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  const exitX = forestPitCaveExitX(inst)
  moveForestHeroTo(char, exitX, HERO_FLOOR_Y - SURFACE_DETECT_Y + LOG_SNAP_EMBED)
  char.vel.x = 0
  char.hidden = false
  inst._inForestPitCave = false
  inst.pitCaveHeroForeground = false
  const launch = Math.round(CFG.game.jumpForce * PIT_MUSH_GROUND_LAUNCH_MULT)
  if (typeof char.jump === 'function') char.jump(launch)
  else char.vel.y = -launch
  hero.wasJumping = true
  hero.jumpPhase = 'jumping'
  hero.jumpCeilingBonk = false
  hero.postLandAirLock = 0
  hero.canJump = false
  inst._pitMushroomBranchLaunchLatch = true
  snapForestCameraToHero(inst.camera, inst.heroInst)
  updateForestCamera(inst)
  inst.sound && !inst.sound._forestSfxMuted && Sound.playJumpSound(inst.sound)
  applyZoneVisibility(inst)
  syncForestAtmosphereZones(inst)
}
//
// Forest runs on its own native-resolution engine, so the real window size is
// only known once that engine is booted — refreshes SCREEN_W/SCREEN_H and the
// handful of values that legitimately track the live window (the visible
// world width and the playfield's screen rectangle the HUD and the void
// frame hang off) right at scene start, before any layout math runs. Every element's own world position
// (TREE_X and everything derived from it) stays pinned to the fixed design
// resolution instead — see the Layout comment near TOP_MARGIN/SCREEN_W above.
//
function recomputeForestScreenLayout(k) {
  SCREEN_W = k.width()
  SCREEN_H = k.height()
  VIEW_W = Math.min(SCREEN_W, GAME_W)
  PLAYFIELD_SCREEN = ForestCamera.playfieldScreenRect(SCREEN_W, SCREEN_H, GAME_W, GAME_H)
  PLAYFIELD_ROUNDED = PLAYFIELD_SCREEN.x1 > 0 && PLAYFIELD_SCREEN.y1 > 0
  updatePlayfieldCornerPositions()
}
