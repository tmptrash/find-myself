import { CFG } from '../../../cfg.js'
import * as Hero from '../../../components/hero.js'
import { forgetOncePerPage, set, get } from '../../../utils/progress.js'
import * as Sound from '../../../utils/sound.js'
import { TURN_LOUD } from '../../../utils/hero-foot-fx.js'
import { initTouchInput, isTouchDevice } from '../../../utils/touch-input.js'
import * as TouchControls from '../../../utils/touch-controls.js'
import { goToMenuAfterAssets } from '../../../utils/lesson-assets.js'
import { registerForestNativeTeardown, getActiveEngine } from '../../../utils/engine-switch.js'
import { isLoaderVisible, yieldForGpu, setLoaderBarPct } from '../../../utils/boot-loader.js'
import * as CanvasBackdrop from '../../../utils/canvas-backdrop.js'
import * as TrampMushroom from '../utils/forest-tramp-mushroom.js'
import { downloadPicture } from '../utils/forest-picture.js'
import * as Predator from '../components/predator.js'
import * as DenCentipede from '../components/den-centipede.js'
import * as EndStone from '../components/end-stone.js'
import { toCanvas, createCanvasAtlasBuilder, shuffledCopy, bindBackToMenuKeys, bindStartGameKeys, isAnyKeyDown, releaseGamePhysicalKeys } from '../../../utils/helper.js'
import {
  FOREST_PAL,
  forestRgb,
  snapToPalette,
  forestFlatSkyRgb
} from '../utils/forest-palette.js'
import {
  applyForestGameplaySharpBake,
  forestDepthBlurRadiusPx
} from '../utils/forest-focus-depth.js'
import * as StartBubble from '../components/start-bubble.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as CavePeek from '../../cave/components/cave-peek.js'
import { releaseForestArt } from '../utils/forest-menu-bg.js'
import * as CaveAtlas from '../../cave/utils/cave-atlas.js'
import * as DreamBubble from '../../../components/dream-bubble.js'
import { STUMP_FLIES_UP, createForestMidges, gatherForestMidges, updateForestMidges } from '../utils/forest-fireflies.js'
import { isCrackDecorExcluded, getCrackZone } from '../utils/forest-level-atmosphere.js'
import * as ForestCave from '../components/forest-cave.js'
import {
  createForestTreeApples,
  waterForestTreeApples,
  getForestTreeAppleCount,
  restoreForestTreeApples,
  hasForestRipeTreeApple,
  forestAnchorFruitGroundClearSpan,
  freshForestTreeApple,
  forestFruitPiece,
  mountForestTreeFruitLayers,
  onDrawFreshAppleLight,
  stirFreshApple,
  releaseForestAnchorFruit,
  ripeForestTreeApples,
  peckForestTreeApple,
  swingForestAnchorFruit,
  getFallenAnchorFruits,
  restoreFallenAnchorFruit,
  finishForestFruit,
  forestFruitDown,
  forestFruitOnGround,
  tickForestTreeFruits
} from '../utils/forest-tree-fruit.js'
import { antPlaces as leftTreeAntPlaces, birdPerches as leftTreePerches, bakeLeftTree, leftTreeBranch, leftTreeApples } from '../utils/forest-left-tree.js'
import * as AntPlace from '../utils/forest-ant-place.js'
import * as WaterFlower from '../components/water-flower.js'
import * as Anthill from '../components/anthill.js'
import * as AntTickle from '../components/ant-tickle.js'
import * as FlyShake from '../components/fly-shake.js'
import * as AntSwarm from '../components/ant-swarm.js'
import * as Ants from '../components/ants.js'
import * as AppleBug from '../components/apple-bug.js'
import * as DropHint from '../utils/forest-drop-hint.js'
import * as HeadBird from '../components/head-bird.js'
import * as FallingLeaves from '../components/falling-leaves.js'
import * as BurstLeaf from '../utils/forest-burst-leaf.js'
import * as Feathers from '../components/feathers.js'
import * as HeroGaze from '../utils/forest-hero-gaze.js'
import * as ForestLookSpots from '../utils/forest-look-spots.js'
import * as LookSpots from '../../../utils/look-spots.js'
import * as Halo from '../../../utils/halo.js'
import * as StalkLook from '../utils/forest-stalk-look.js'
import { loadTreeBird } from '../utils/forest-tree-bird.js'
import { loadRunnerBird } from '../utils/forest-runner-bird.js'
import * as RunnerBirds from '../components/runner-birds.js'
import * as Dangers from '../utils/forest-dangers.js'
import * as TreeBirds from '../components/tree-birds.js'
import { loadForestPictureTrees } from '../utils/forest-picture-trees.js'
import { loadForestPlants } from '../utils/forest-plants.js'
import { loadForestMushrooms, drawForestMushroom, forestMushroomBounds } from '../utils/forest-mushrooms.js'
import * as Clouds from '../utils/forest-clouds.js'
import { loadForestPictureBushes } from '../utils/forest-picture-bushes.js'
import { loadForestStones, forestGroundStones, forestBareStones, forestGroundStoneScale, bakeForestGroundStone, forestLakeBedStones } from '../utils/forest-stones.js'
import * as ForestFootParticles from '../utils/forest-foot-particles.js'
import * as ChainBuoy from '../utils/forest-chain-buoy.js'
import { forestEyeBerryColors } from '../utils/forest-eye-berry.js'
import * as ChainEyeTramp from '../utils/forest-chain-eye-trampoline.js'
import * as AppleCrumb from '../utils/forest-apple-crumb.js'
import * as AppleRoll from '../utils/forest-apple-roll.js'
import * as BombTree from '../utils/forest-bomb-tree.js'
import * as EyeFlower from '../components/eye-flower.js'
import * as Lake from '../../../components/lake.js'
import * as DeathFireflies from '../../../components/death-fireflies.js'
import * as BittenHero from '../../../components/bitten-hero.js'
import * as CaveSound from '../../cave/utils/cave-sound.js'
import * as CaveScene from '../../cave/utils/cave-scene.js'
import * as Soil from '../utils/forest-soil.js'
import * as WoodRow from '../utils/forest-wood-row.js'
import * as LayoutRandom from '../utils/forest-layout-random.js'
import * as RowStrip from '../utils/forest-row-strip.js'
import * as FlowerGrab from '../components/flower-grab.js'
import { createLevelTransition } from '../../../utils/transition.js'
import * as ShoreTree from '../utils/forest-shore-tree.js'
import * as Stump from '../utils/forest-stump.js'
import * as EarthBand from '../utils/forest-earth-band.js'
import * as RowStore from '../utils/forest-row-store.js'
import * as EarthMerge from '../utils/forest-earth-merge.js'
import * as HorizFallTwig from '../utils/forest-horiz-fall-twig.js'
import * as LakeBubbles from '../utils/forest-lake-bubbles.js'
import * as LakeWade from '../utils/forest-lake-wade.js'
import * as SpikyTomato from '../components/spiky-tomato.js'
import * as Valera from '../components/valera.js'
import * as ValeraCine from '../utils/forest-valera-cine.js'
import { FOREST_CFG } from '../cfg.js'
import * as ForestFloor from '../components/forest-floor.js'
import * as ForestGrass from '../utils/forest-grass.js'
import * as PlantSway from '../utils/forest-plant-sway.js'
import * as PlantRoots from '../utils/forest-plant-roots.js'
import * as Layers from '../utils/forest-layers.js'
import * as GroundRelief from '../utils/forest-ground-relief.js'
import * as ReturnSpot from '../utils/forest-return-spot.js'
import * as Hills from '../utils/forest-hills.js'
import * as Topsoil from '../utils/forest-topsoil.js'
import * as LakeSlide from '../../../utils/lake-slide.js'
import * as ForestGroundLine from '../utils/forest-ground-line.js'
import * as ForestCamera from '../utils/forest-camera.js'
import { versioned } from '../../../utils/asset-url.js'
import { alphaOf } from '../../../utils/canvas-strips.js'
import * as StripPage from '../../../utils/strip-page.js'
import * as StoneSeat from '../../../utils/stone-seat.js'
import {
  applyParallaxPostFxToContext,
  FOREST_LAYER_GRADE
} from '../utils/forest-parallax-grain.js'
//
// Palette-derived tones — every colour comes from CFG.visual.colors.palette.
//
const VOID = forestRgb('void')
const OUTER = forestRgb('playfieldOuter')
//
// Colour-world backdrop split: sky above the ground line, dark earth below.
//
const SOIL_DUST = FOREST_PAL.soilDust.map(forestRgb)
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
// Clouds float this far under the top of what the view shows of the playfield,
// on their own layer (under every world object, over the parallax forest).
//
const FOREST_CLOUD_TOP_GAP = 6
const FOREST_CLOUD_Z = CFG.visual.zIndex.background
const LEFT_MARGIN = CFG.visual.forest.sideMargin
const RIGHT_MARGIN = CFG.visual.forest.sideMargin
const FLOOR_PHYS_H = 20
const DESIGN_SCREEN_W = CFG.visual.screen.width
const DESIGN_SCREEN_H = CFG.visual.screen.height
let SCREEN_W = DESIGN_SCREEN_W
let SCREEN_H = DESIGN_SCREEN_H
const WORLD_W = CFG.visual.forest.worldWidth
const GAME_W = WORLD_W - LEFT_MARGIN - RIGHT_MARGIN
//
// Out of sight past the level's right end, where a bird frightened by a bomb flies when there is no tree farther off: one bird each.
//
const BIRD_REFUGES = [[90, 470], [130, 540], [170, 430], [210, 510], [250, 580], [290, 460]].map(([out, y]) => [{ x: WORLD_W + out, y, isRefuge: true }])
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
// Original 1920-wide layout; the right mushroom and what is laid out from it
// (the stalk-eyes, the shore tree, the left bomb tree) stand this much farther
// right (lake + main tree stay on the left). Past them lies open ground with
// the anthill, then the right bomb tree and the cave, laid out from the
// world's right edge.
//
const RIGHT_ZONE_SHIFT_X = 1080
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
// ground, at TREE_X).
//
const LEFT_TREE_FOOT = { x: TREE_X, y: FLOOR_Y - Hills.UP.leftTree }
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
// An apple fallen between the burrow and the trampoline mushroom beside it rolls on till it is so far past the mushroom's stem (px).
//
const APPLE_PAST_TRAMP = 22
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
//
// The anthill's mound stands in the open ground between the prize eye and the right bomb tree, this
// far right of the right trampoline mushroom: a jump off the ground never clears it, a bounce off that eye does. Nothing is near enough to cover it: no plant or
// stone within ANTHILL_CLEAR_PAD px of what it keeps clear itself. Its nest runs under it, clear of
// the bomb trees' roots, drawn as the burrow is; the mound just behind the ground's stones.
//
const ANTHILL_FROM_TRAMP = 350
const ANTHILL_CLEAR_PAD = 26
const ANTHILL_NEST_Z = BUG_TUNNEL_Z
const LEFT_TREE_CLEAR_SPANS = [WATER_FLOWER_CLEAR_SPAN, BUG_HOLE_CLEAR_SPAN]
//
// Water spilt within this distance of the left tree's foot reaches its
// roots (they spread about this far to its right, under the flower).
//
const LEFT_TREE_ROOT_HALF = 180
//
// The left tree's roots keep LEFT_TREE_ROOTS_LAKE_GAP px off the lake's
// right end and pass LEFT_TREE_ROOTS_UNDER_LAKE px under its water line.
//
const LEFT_TREE_ROOTS_LAKE_GAP = 34
const LEFT_TREE_ROOTS_UNDER_LAKE = 104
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
// DREAM_BUBBLE_URL, its dreams counted under SECTION) is not drawn
// while he touches a big tree's trunk (his body reaches DREAM_HERO_HALF_W
// either side of his middle), nor when it would not fit the screen: it
// reaches this far right of him (and up, left).
//
const DREAM_BUBBLE_URL = 'forest/compact/level_end.webp'
const SECTION = 'forest'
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
// as the centipede they covered it and the stick but not the rider). The eyes
// stand in front of the trees (EYES_OVER_TREE).
//
const DECOR_UNDER_PREDATOR = 0.05
const EYES_OVER_TREE = 0.02
const FOREST_EAR_TREE_Z = CFG.visual.zIndex.player - 1 - DECOR_UNDER_PREDATOR
const FOREST_CHAIN_BUOY_Z = FOREST_EAR_TREE_Z + EYES_OVER_TREE
//
// Respawn uses a wider gap than bootstrap spawn — hero body half-width matches hero.js COLLISION_WIDTH.
//
const FOREST_HERO_HITBOX_HALF_W = 15
const HERO_TOUCH_DEATH_RESPAWN_CLEARANCE = 32
//
// After the hero dies and comes back, he blinks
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
// (playSparkBurst) — then he comes back where he died, or as near to it as is safe (forestDeathSpawnPose), the camera gliding
// over there in the last DEATH_CAMERA_GLIDE_SEC before that. Drowned, he just sinks out
// of sight, and the camera glides over DROWN_GONE_SEC later: the level is never started anew, it lives on
// all the while.
//
const DEATH_FIREFLY_COUNT = DeathFireflies.HERO_COUNT
const DEATH_FIREFLY_Z = CFG.visual.zIndex.platforms + 3
const BITTEN_HERO_Z = CFG.visual.zIndex.player
const DEATH_BITE_LOUD = 0.45
//
// Covered with the anthill's ants (ant-swarm.js) he is pressed in a little from both sides, with no bite.
//
const DEATH_BY_ANTS = 'ants'
const DEATH_BY_LAKE = 'lake'
const ANTS_DENT = 0.12
const HERO_TOUCH_DEATH_RESPAWN_SIDE_OFFSET = 80
const FOREST_TOUCH_DEATH_RESPAWN_DELAY = 2.48
const DEATH_CAMERA_GLIDE_SEC = 1.1
//
// How far from the anthill's middle he comes back (px): its ants run after him no farther than 210; and how far past the far edge of the centipede's
// cave and before the level's end, on the bank there.
//
const RETURN_FROM_ANTHILL = 240
const RETURN_BANK_GAP = 40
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
const BG_STATIC_COLOR = 'forest0-bg-static-color-v20'
//
// The earth band carried on EDGE_EARTH_W px past the playfield's left side.
// Only a film's camera (Valera on the island) looks out there, never past it:
// the camera may pass the edge by up to EDGE_EARTH_W - EDGE_EARTH_CAM_SPARE.
//
const BG_EDGE_EARTH = 'forest0-bg-edge-earth-v3'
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
// than sharing a full 1080px-tall forest canvas. The earth, from the hills'
// tops down, lives on BG_STATIC_*.
//
const PAR_LAYER_V_PAD = 12
const PAR_SKY_WORLD_Y = TOP_MARGIN
const PAR_SKY_WORLD_H = FLOOR_Y - TOP_MARGIN
const PAR_STATIC_WORLD_Y = FLOOR_Y - Hills.ROOM
const PAR_STATIC_WORLD_H = CAVE_BAND_H + Hills.ROOM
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
// How finely the near row is asked how high it is solid from its bottom (px a column).
//
const PAR_COLUMN_W = 128
const WORLD_MID_X = (LEFT_MARGIN + WORLD_W - RIGHT_MARGIN) * 0.5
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
// The top rows of the near row's solid columns, by engine (measureSolidTops).
//
const nearSolidTopsByK = new WeakMap()
//
// Where the far row is solid, by engine (solidBandOf).
//
const farSolidByK = new WeakMap()
//
// The trees of the backdrop's middle and near rows as birds need them, by engine and by
// row (drawForestPictureTrees' answer).
//
const backdropTreesByK = new WeakMap()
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
//
// The right tree's branch falls away to its end: on the flat collider he stands this much lower, else a foot hangs over the bark.
//
const SHORE_BRANCH_COLLISION_DROP_Y = 5
const SPAWN_MODE_BRANCH = 'branch'
const SPAWN_MODE_GROUND = 'ground'
//
// Anti-tunnel band below the start branch — catches falls before lake-floor snap
//
const BRANCH_SNAP_BELOW = 88
//
// A body whose feet are this far under a branch top meets it from below and
// passes through.
//
const BRANCH_ONE_WAY_TOL = 12
//
// Respawn point at the lower-right ground — used after a death once the
// hero has discovered the lower-right part of the level himself.
//
const LOG_W = 110
const LOG_H = 28
const RIGHT_PLAT_OFFSET_X = 100
//
// The rows of wood behind the level (forest-wood-row.js): about one big tree every so many world px.
//
const PAR_SKY_TREE_EVERY = 109
const PAR_MID_TREE_EVERY = 304
const PAR_NEAR_TREE_EVERY = 343
//
// The trees stand nearer to the main tree than planned, by this share of the way; nearer rows hug it more.
//
const PAR_TREE_PULL_NEAR = { x: TREE_X, share: 0.26 }
const PAR_TREE_PULL_MID = { x: TREE_X, share: 0.18 }
//
// World-Y crop for one parallax tree row (crowns + trunks down to ground): a tall screen shows them over the playfield's top too.
//
function parTreeRowWorldY() {
  return TOP_MARGIN - PAR_LAYER_V_PAD - (PLAYFIELD_ROUNDED ? 0 : PLAYFIELD_SCREEN.y1)
}
//
// Height from there through the ground line (no underground).
//
function parTreeRowWorldH() {
  return FLOOR_Y - parTreeRowWorldY() + PAR_LAYER_V_PAD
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
const PAR_ROWS = [PAR_LAYER_FAR, PAR_LAYER_MID, PAR_LAYER_NEAR]
const OUTER_BG_HEX = FOREST_PAL.playfieldOuter
const WALL_BORDER_R = OUTER.r
const WALL_BORDER_G = OUTER.g
const WALL_BORDER_B = OUTER.b
//
// Ground stones (forest-stones.js: the mossy ones, the ones with plants and
// the bits of wall) scattered at random along the whole strip the centipede
// runs on; where they lie and their baked pictures are kept per live k.
//
const GROUND_STONE_COUNT = 34
const GRASS_STONE_GAP = 5
const GRASS_STONE_STEP = 130
const GRASS_TUFT_GAP = 9
const groundStonePlansByK = new WeakMap()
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
const GROUND_STONE_Z = 7.55
//
// Small pebbles (bare stones shrunk to GROUND_PEBBLE_H_MIN..+RANGE px tall)
// scattered along the same strip, sunk GROUND_PEBBLE_SINK..+RANGE px: they
// stay under the top of the hero's leg, so the feet step onto them.
//
const GROUND_PEBBLE_COUNT = 45
const GROUND_PEBBLE_H_MIN = 6
const GROUND_PEBBLE_H_RANGE = 6
const GROUND_PEBBLE_SINK = 1
const GROUND_PEBBLE_SINK_RANGE = 2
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
//
// The short stalk-eye past the anthill, the way back over it: so far right of its middle, off the ground the apple rolls
// by on; low enough for a plain jump to reach its cap, and a bounce off it clears the mound.
//
const FOREST_BACK_EYE_FROM_ANTHILL = 160
const FOREST_BACK_EYE_SEGMENTS = 4
const FOREST_BACK_EYE_SEGMENT_LEN = 20
const FOREST_BACK_EYE_SEED = 3.6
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
const KEY_FLOWER_SEEN = 'forest.flowerSeen'
const KEY_INTRO_SHOWN = 'forest.introShown'
const KEY_LEVEL_STATE = 'forest.levelState'
const KEY_LEFT_BRANCH_REACHED = 'forest.leftBranchReached'
const KEY_RIGHT_BRANCH_REACHED = 'forest.rightBranchReached'
const KEY_CAMERA_INTRO_DONE = 'forest.cameraIntroDone'
const KEY_LAST_SPAWN_MODE = 'forest.lastSpawnMode'
const KEY_LAST_SPAWN_X = 'forest.lastSpawnX'
const KEY_LAST_SPAWN_Y = 'forest.lastSpawnY'
//
// The world's width the place was saved in, less what lies past the cave (caveRoom): each time the level grew, the ground
// past the place it grew from moved right with the cave, and a place saved there in the narrower world moves with it. GROWTHS: from
// where (`openX`) in the worlds no wider than `upTo`, the narrowest first; the oldest saves tell no width: FORMER_WORLD_W.
//
const KEY_LAST_SPAWN_WORLD_W = 'forest.lastSpawnWorldW'
const CAVE_VIEW_SPAN = ForestCave.viewSpan(WORLD_W)
const WORLD_W_TO_CAVE = WORLD_W - CFG.visual.forest.caveRoom
const FORMER_WORLD_W = 3000
const GROWTHS = [{ upTo: 3000, openX: 2500 }, { upTo: 3600, openX: 2850 }]
//
// The pictures the level works on one after another, long after its first
// ones: all of them are downloaded from its start on (a slow line stood
// idle between them for seconds), once a page.
//
const FOREST_LATER_PICTURES = ['left_tree', 'stones', 'trees_far', 'trees_mid', 'trees_big', 'trees_dry', 'bushes', 'bushes_mid', 'clouds', 'right_tree', 'bombs', 'hill'].map(name => `forest/compact/${name}.webp`)
let laterPicturesAsked = false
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
// The first-visit controls bubble closes on a deliberate confirm key — not
// a movement binding.
//
const INTRO_ADVANCE_KEY = 'enter'
//
// After the opening camera settles, wait this long before showing the controls bubble.
//
const CAMERA_INTRO_BUBBLE_DELAY = 1
const WINK_HEAR = CFG.audio.hear.splash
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
// Slow sink — the hero stays behind the lake fill and goes down at
// DROWN_UNIFIED_SINK_SPEED px/s till his feet are on the lake's floor; there
// he stands, shaking, and is gone DROWN_MAX_SEC s after his fall into the
// water.
//
const DROWN_UNIFIED_SINK_SPEED = 48
const DROWN_MAX_SEC = CFG.game.drownMaxSec
const DROWN_GONE_SEC = 0.35
//
// Where the hero goes under: he stands on the lake floor's sand
// DROWN_FOOTING of the way from its far rim to its near edge, never lower,
// and falling in where the water over that is too shallow for all of him
// (under DROWN_DEEP_ENOUGH px) or the sand too steep (over DROWN_STEEP px
// between his feet, DROWN_FEET_HALF px either side of him) he goes down the
// bed's slope while sinking, within DROWN_MAX_DRIFT px, to the nearest spot
// that will do (else the deepest one in reach), looked for every
// DROWN_DRIFT_STEP px.
//
const DROWN_FOOTING = 0.75
const DROWN_DEEP_ENOUGH = 73
const DROWN_STEEP = 7
const DROWN_FEET_HALF = 11
const DROWN_MAX_DRIFT = 230
const DROWN_DRIFT_STEP = 2
//
// Going down the slope so, he slides on his back (lake-slide.js),
// kicking his legs DROWN_KICKS times a second.
//
const DROWN_KICKS = 2.2
const HALF = 0.5
const WATER_STEPS_VOLUME = 0.42
//
// The cave art's bake inputs (cave-scene.js releaseBakeInputs) are let go
// this long after the level is built.
//
const CAVE_BAKE_INPUTS_HOLD = 2
//
// The engines whose forest is baked whole: entered again, it needs none of the
// sheets it was baked from.
//
const settledFor = new WeakSet()
//
// Where its bomb trees and stalk-eyes stand is drawn by lot once an engine, not at
// every entry: the forest the hero comes back to after a death is the one he died
// in, and nothing round them is baked again (their pictures stayed on the GPU,
// some 4 MB more a death).
//
const spotsByK = new WeakMap()
//
// The backdrop's rows on the GPU, by engine (releaseForestBackdrop).
//
const parallaxRowsByK = new WeakMap()
//
// The hero falling into the lake breaks its surface this hard
// (Lake.disturb, 1: a full splash).
//
const HERO_FALL_WAVE = 1.6
//
// Wading (forest-lake-wade.js): how loud its splashes are at a wave of 1, and from what speed down (px/s) he falls into
// the shallows, not walks in.
//
const WADE_VOLUME = 0.55
const WADE_FALL = 250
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
// A hero saved nearer than DEN_SPAWN_GAP px to
// the centipede's cave, or in it, comes back that far off.
//
const DEN_SPAWN_GAP = 260
//
// Colour-world forest floor: ground and cream mushrooms behind the hero (under
// the stones and the decor mushrooms, GROUND_STONE_Z), the hill past the cave behind them all, ferns and plumes in front of him.
//
const FOREST_FLOOR_BACK_Z = 6.5
const FOREST_FLOOR_GROUND_Z = 7.5
const FOREST_PLANT_ROOTS_Z = FOREST_FLOOR_GROUND_Z + 0.1
//
// The ants: how many, and this much over what they crawl on.
//
const FOREST_ANT_Z = FOREST_PLANT_ROOTS_Z + 0.05
const FOREST_ANT_OVER = 0.01
const FOREST_ANT_COUNT = 90
const ANTHILL_MOUND_Z = FOREST_FLOOR_GROUND_Z - 0.6
const ANT_ON_HERO_Z = CFG.visual.zIndex.player + 0.05
const FOREST_FLOOR_FRONT_Z = GROUND_FRONT_Z - 1
const GROUND_STONE_FRONT_Z = FOREST_FLOOR_FRONT_Z - 0.5
const FOREST_HILL_Z = FOREST_FLOOR_BACK_Z - 0.2
//
// The leaves at a stalk-eye's foot reach this far to either side: the ground is flat under them, no stone stands before them
// and no small one hides behind them (whoever walks there would step up on nothing),
// no plant of the forest floor grows among them.
//
const STALK_EYE_LEAVES_HALF = 38
//
// Grass: in front of the hero, the bug and the centipede; it ends before the
// cave's mouth. Things on the ground bend it within
// their reach (px); the hero counts as on the ground within GRASS_FOOT_TOL
// of the floor.
//
const GRASS_MOUTH_GAP = 12
const GRASS_HERO_REACH = 20
//
// The small roots of plants nearer the open cave's mouth than this are left out.
//
const PLANT_ROOTS_PIT_GAP = 36
const PLANT_ROOTS_OF = 'level'
//
// Over the cave's roof: none where the earth is thinner than this (px).
//
const PLANT_ROOTS_LEAST_ROOM = 8
const GRASS_FOOT_TOL = 14
const FOREST_FLOOR_SHORE_TRUNK_CLEAR_HALF = 30
const FOREST_EAR_TREE_ROOTS_Z = GROUND_FRONT_Z + 1
const FOREST_EAR_TREE_TRUNK_OVERLAY_Z = GROUND_FRONT_Z + 2
const FOREST_FALL_TWIG_FRONT_Z = FOREST_EAR_TREE_TRUNK_OVERLAY_Z - 0.5
const FOREST_EAR_TREE_BRANCHES_Z = GROUND_FRONT_Z + 3
const FOREST_SPIKY_TOMATO_Z = FOREST_EAR_TREE_BRANCHES_Z + 0.5
//
// A bird pecking an apple on the tree: how loud (of a runner's peck), crumbs at the most.
//
const APPLE_PECK = { loud: 0.6, crumbs: 2 }
//
// The knocked apple falls and lies in front of everything on the ground.
//
const FOREST_FRUIT_Z = FOREST_SPIKY_TOMATO_Z + 0.5
//
// Rolled into the centipede's cave the apple comes to rest APPLE_BY_NEST px before the nest's middle, down by the eggs themselves (APPLE_BY_EGGS)
// while the centipede is off them; it is in the cave from
// APPLE_IN_DEN px past the mouth's lip on.
//
const APPLE_BY_NEST = 62
const APPLE_BY_EGGS = 30
const APPLE_IN_DEN = 40
//
// Behind a stone in front of it it lies `up` px higher, coming there over `ease` px by the stone: the stones end at the soil's very edge, and its
// foot, a little in the soil, would show under them.
//
const APPLE_BEHIND_STONE = { up: 3, ease: 14 }
//
// Asleep in its cave over DEN_FAR px off the view the centipede runs on every DEN_EVERY-th frame only, by the time gone since.
//
const DEN_FAR = 400
//
// The centipede awake with any part of it this near to the hero (px aside, px over or under him) frightens him (Hero.setFear); it
// is gone for him once all of it is `gone` times as far.
//
const HERO_DREAD = { x: 230, y: 150, gone: 1.3 }
const DEN_EVERY = 3
//
// It draws over the big trees' crowns and the fruit, so no foliage hides it.
//
const DREAM_BUBBLE_Z = FOREST_FRUIT_Z + 1
//
// Valera: in front of the trees like the bombs, its root under the ground
// right before the bomb trees'. Its stops, in order: the left big tree's
// branch (VALERA_START_SHARE of the way in from its leafy tip), the top of the rock over the
// centipede's cave (which does not mind it), the
// right big tree's branch (VALERA_BRANCH_SHARE of the way out from
// the trunk), the ground VALERA_BOMB_TREE_GAP px left of the right
// bomb tree, and the lake's island (VALERA_ISLAND_SHARE of the way
// from the eye flower to the island's walkable end), where it stays. It
// leaves a branch once the hero has come to it there, the cave once he has rolled an apple into it, and the bomb tree as soon as
// he stands on the stick on the centipede's back, showing him where to ride.
//
const VALERA_Z = FOREST_SPIKY_TOMATO_Z
//
// The trees' birds are drawn over the trees and the bombs; the rows of TreeBirds: the level's, then
// the backdrop's near and middle one. The runners keep off the lake and
// the cave's mouth by RUNNER_…_GAP px and are drawn right behind the hero, the apples lying on the ground right behind them.
//
const TREE_BIRD_Z = FOREST_SPIKY_TOMATO_Z + 0.05
//
// A bomb bursting within reach px of the hero, who stands or runs on the ground, throws him up a little: at most px/s by it,
// least px/s at the reach's end.
//
const BOMB_KICK = { reach: 460, most: 400, least: 170 }
//
// The leaves that fall off the trees come out from under their boughs, before the trunks, and go down behind the grass. Which (BurstLeaf.KIND): the
// bomb trees' are leaves more often than petals.
//
const FALLING_LEAF_Z = FOREST_EAR_TREE_TRUNK_OVERLAY_Z + 0.05
const BIG_TREE_LEAVES = [[BurstLeaf.KIND.LEFT], [BurstLeaf.KIND.RIGHT]]
const BOMB_TREE_LEAVES = [BurstLeaf.KIND.LEAF, BurstLeaf.KIND.LEAF, BurstLeaf.KIND.PETAL]
const FEATHER_LIES_Z = CFG.visual.zIndex.player - 0.6
//
// How big those are who go by a feather (feathers.js addBody): half their width and height, and how far their middle is over
// the point they are told of by (their feet; a bird's of the trees, a centipede's segment: nearly itself), px.
//
const FEATHER_BODY = {
  hero: { rx: 18, ry: 36, up: 36 },
  bird: { rx: 13, ry: 10, up: 8 },
  runner: { rx: 17, ry: 14, up: 15 },
  bug: { rx: 42, ry: 20, up: 20 },
  valera: { rx: 20, ry: 32, up: 30 },
  segment: { rx: 15, ry: 11, up: 4 }
}
const RUNNER_Z = CFG.visual.zIndex.player - 0.5
const FALLEN_FRUIT_Z = RUNNER_Z - 0.01
//
// The soil its feet throw up as it leaps and lands, as a share of what the hero's do.
//
const RUNNER_DUST = 0.7
const RUNNER_LAKE_GAP = 45
const RUNNER_MOUTH_GAP = 40
const BIRD_ROW = { LEVEL: 0, NEAR: 1, MID: 2, FAR: 3 }
const VALERA_ROOTS_Z = FOREST_EAR_TREE_ROOTS_Z + 0.01
const VALERA_START_SHARE = 0.3
const VALERA_BRANCH_SHARE = 0.4
const VALERA_BOMB_TREE_GAP = 70
const VALERA_ISLAND_SHARE = 1
//
// The hero swimming up to the island on the centipede's stick, nearer than `from` px to its place there, drives it up: it hangs
// in the air `up` px over the island till he is `to` px away again, or gone: `under` px below the island's top, where the flower drags him.
//
const VALERA_OVER_ISLAND = { from: 420, to: 470, up: 270, under: 50 }
//
// Its root by the bomb tree: aslant to the left, away from the cave; on the island deeper, behind the stones it is heaped of, its tail run in between them. On the rock over the cave it has none.
//
const VALERA_BOMB_TREE_SOIL = { lean: -0.6 }
const VALERA_ISLAND_SOIL = { deep: 150, z: EyeFlower.ISLAND_Z - 0.02 }
const FOREST_EAR_TREE_COUNT = 2
const EARTH_GRAIN_SEED = 9101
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
const MUSHROOM_COUNT = 5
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
const MUSHROOM_Z = GROUND_STONE_Z
//
// Mushroom trampolines — mushroom pictures (forest-tramp-mushroom.js), one
// per trampoline (by the branch, on the ground to the right, in the cave),
// all baked to the same cap height.
//
const TRAMP_SIZE_SCALE = 0.7
const TRAMP_CAP_W = Math.round(56 * TRAMP_SIZE_SCALE)
//
// Half the width of its stem at the ground, its roots in it.
//
const TRAMP_FOOT_HALF = Math.round(17 * TRAMP_SIZE_SCALE)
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
const TRAMP_OFFSET_FROM_L_PLAT = 50
//
// Static branch trampoline — right of the main tree (jump onto the start
// branch): near the branch, or the flight back to it is too long for a first
// try, and clear of the apple bug's burrow.
//
const BRANCH_TRAMP_OFFSET_X = 100
const BRANCH_TRAMP_BOOST_MULT = 1.68
//
// A stump right of the branch trampoline (forest-stump.js): a plain jump
// lands the hero on its cut, over the centipede's reach. It stands under the
// ground's stones, so under the hero and the centipede too. No big stone,
// decor mushroom, fern or plume of the floor within STUMP_CLEAR_HALF of it.
//
const STUMP_PAST_TRAMP = 140
const STUMP_X = TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X + STUMP_PAST_TRAMP
const STUMP_CLEAR_HALF = 58
const FOREST_STUMP_Z = FOREST_FLOOR_GROUND_Z - 0.7
//
// The right stump stands so far past the anthill, before the right bomb tree. On it neither the centipede nor the runner birds mind the hero.
// Its roots keep off that tree's: ROOTS_OFF_BOMB_TREE, from the tree's foot.
//
const RIGHT_STUMP_FROM_ANTHILL = 520
const ROOTS_OFF_BOMB_TREE = [{ x1: -74, y1: 0, x2: 80, y2: 60 }, { x1: -114, y1: 40, x2: 80, y2: 150 }]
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
// How far left of the right big (shore) tree's trunk the centipede roams with the stick on its back
const PREDATOR_ROAM_PAST_TREE_PX = 90
//
// The centipede with the stick on its back keeps off the bomb trees: its roam strip ends — its
// home is — PREDATOR_BOMB_TREE_CLEAR_PX short of the leftmost one (no
// farther right than the right mushroom). Left to itself it never goes up
// to them; it gets there only carrying the hero on its
// stick, and then it shakes their bombs loose
// (SpikyTomato.onPredatorPass).
//
const PREDATOR_BOMB_TREE_CLEAR_PX = 140
//
// The centipede minds no hero on a stump: over its cut, STUMP_HIDE_PAD px past its ends (he stands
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
// The lake's right bank goes down into the water this gently: its slope is
// as many px wide (components/lake.js bankRun), as in the menu's backdrop.
//
const LAKE_BANK_RUN_PX = 130
//
// The right bank bears the hero this far past the water's edge: over its
// first shallows, a few px deep.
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
// Who bends the lake's algae: the hero and each of the centipede's first
// ALGAE_SEGMENTS segments, as boxes round their points (px) with the pace that
// pushes hardest (px/s); a way over ALGAE_PACE_SNAP px in a frame is no pace.
//
const ALGAE_HERO = { half: 14, up: 32, down: 34, full: 260 }
const ALGAE_SEGMENT = { half: 12, up: 12, down: 12, full: 160 }
const ALGAE_SEGMENTS = 40
const ALGAE_PACE_SNAP = 60
const ALGAE_AWAY = -1e5
//
// Over the lake the centipede draws just behind the lake's own layers (the
// bed with its stones and rim, the algae, the island and the water); what
// of it hangs under the water is cut off at the surface (predator.js).
//
const PREDATOR_LAKE_BEHIND_Z = LAKE_BED_Z - 0.1
const LAKE_SPRITE_KEY = 'forest0'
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
// hunts by the lake). The grass and the small plants stand over it and over
// the shore tree's trunk too: under that, only their roots would show.
//
const BUG_Z = GROUND_FRONT_Z + 1.5
const GRASS_Z = FOREST_EAR_TREE_TRUNK_OVERLAY_Z + 0.1
const FOOT_DUST_OVER_HERO = 0.01
//
// What the hero needs now winks at him (halo.js), its light this far under and
// over the thing's own layer; the hanging stick's middle lies this share of the stick
// from the cut. The radii the flower's and the stick's glows are measured by, and how far
// from its heart all of the flower lies, px.
//
const HALO_GAP = 0.01
const STICK_MIDDLE = 0.85
const APPLE_WINK_NEAR = 620
const STICK_WINK_NEAR = 900
const FLOWER_WINK_R = 24
const FLOWER_HALF = 90
const STICK_WINK_R = 26
const THING = { BRANCH_TRAMP: 'branchTramp', RIGHT_TRAMP: 'rightTramp', FLOWER: 'flower', DROP: 'drop', STICK: 'stick', BOMB: 'bomb', APPLE: 'apple' }
//
// The two trampoline mushrooms' own layers.
//
const RIGHT_TRAMP_Z = CFG.visual.zIndex.player + 1
const BRANCH_TRAMP_Z = CFG.visual.zIndex.platforms + 2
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
// Hero foot offset — matches COLLISION_HEIGHT/2 + COLLISION_OFFSET_Y in hero.js.
//
const SURFACE_DETECT_Y = 38
//
// How far over a foot's ray the ground is looked for (see forestHeroRay).
//
const HERO_RAY_UP = 14
//
// How deep his round soles press into the ground (px): on a slope only a side of one touches it.
//
const SOLE_IN = 1.5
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
// A sound asked for is heard about WOOD_HEARD_AFTER s later (its own swell, the way to the
// speakers), so the knock is asked for that long before the falling feet touch the wood.
//
const WOOD_HEARD_AFTER = 0.045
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
// Feet no more than this over the ground are on the main floor lane — never snap onto the
// cap or keep the invisible pad active while strolling past the stem.
//
const TRAMP_MAIN_LANE_OVER = LOG_SNAP_STANDING_MAX + 6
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
const FOREST_HILLS = layForestHills()
//
// Maps scene-bootstrap local 0–100 progress onto the DOM loader bar slice
// reserved for initForestLevel0Scene (prewarm uses 5–38 %).
//
export function setForestLevel0BootstrapReporter(reporter, slice = { start: 38, end: 100 }) {
  forestLevel0BootstrapReporter = reporter
  forestLevel0BootstrapSlice = slice
  forestLevel0BootstrapLocalMax = 0
}
function clearForestLevel0BootstrapReporter() {
  forestLevel0BootstrapReporter = null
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
//
// The ground's Y at a world X: its hills' line, over which it swells a little (forest-ground-relief.js).
//
function groundYAt(x) {
  return FLOOR_Y - Hills.heightAt(FOREST_HILLS, x)
}
//
// Y of what bears the hero there, and of his middle as he stands on it.
//
function heroFloorYAt(x) {
  return groundYAt(x) + HERO_FLOOR_SINK
}
function groundStandY(x) {
  return heroFloorYAt(x) - SURFACE_DETECT_Y + LOG_SNAP_EMBED
}
//
// The hills between all that stands in the same place at every entry.
//
function layForestHills() {
  const trampX = rightTrampX()
  const { firstX, secondX } = forestChainTrampLayout(trampX)
  return Hills.ofForest({
    lakeX2: forestLakeOpenEndX(),
    flowerX: WATER_FLOWER_X,
    leftTreeX: TREE_X,
    burrow: BUG_HOLE_CLEAR_SPAN,
    leftTrampX: TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X,
    stumpX: STUMP_X,
    rightTreeX: ShoreTree.trunkX(firstX),
    eyeXs: [firstX, secondX, forestPrizeEyeX(trampX)],
    trampX,
    anthill: Anthill.clearSpan(anthillX()),
    backEyeX: anthillX() + FOREST_BACK_EYE_FROM_ANTHILL,
    rightStumpX: rightStumpX(),
    mouthX: ForestCave.mouthLeftX(WORLD_W),
    bank: { x1: ForestCave.rockX(WORLD_W), x2: WORLD_W }
  }, Hills.ROOM - GroundRelief.MOST)
}
//
// The floor that bears the hero is flat: it goes up and down under him with the hill he is over, down the lake's bank as he wades in.
//
function bearForestFloor(inst) {
  const { floorPlat, heroInst } = inst
  const x = heroInst?.character?.pos?.x
  if (x === undefined) return
  const y = bearingYAt(inst, x)
  floorPlat.pos.y !== y && (floorPlat.pos.y = y)
}
function bearingYAt({ wade }, x) {
  return Math.max(heroFloorYAt(x), (wade && LakeWade.bedY(wade, x)) ?? -Infinity)
}
//
// The hero in the shallows by the lake's bank: slowed by the water, breaking its surface at his steps; not while he drowns.
//
function wadeForestHero(inst, char) {
  const { wade, heroInst, sound } = inst
  if (inst.drowning || inst.deathHandled) return
  const { x, y } = char.pos
  const footY = y + SURFACE_DETECT_Y
  const wave = LakeWade.onUpdate(wade, x, footY, (char.vel?.y ?? 0) > WADE_FALL)
  Hero.setPace(heroInst, LakeWade.paceAt(wade, footY))
  if (wave <= 0) return
  Lake.disturb(inst.zones._lake, x, wave)
  Sound.playWaterStroke(sound, WADE_VOLUME * wave, x)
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
  //
  // Opened by its link it has nobody's reporter: it tells the bar of itself, with no pause for it (the loader is drawn off the page's thread).
  //
  const isAlone = !forestLevel0BootstrapReporter && isLoaderVisible()
  isAlone && setForestLevel0BootstrapReporter(setLoaderBarPct)
  const bootstrap = forestLevel0BootstrapReporter ? {
    report: reportForestLevel0Bootstrap,
    yieldStep: isAlone ? null : () => yieldForGpu(1)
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
 * Gives the backdrop's rows of trees, the plain earth and the glimpse of the
 * cave back to the GPU, most of what the forest holds there: called as another
 * level starts (a phone's GPU held both levels whole once the hero had been pulled
 * down into the cave). The next entry bakes them anew.
 * @param {Object} k - Kaplay instance
 */
export function releaseForestBackdrop(k) {
  const rows = parallaxRowsByK.get(k)
  if (!rows) return
  rows.forEach(StripPage.release)
  letGoOfEarthBand(k)
  parallaxRowsByK.delete(k)
  CavePeek.release(k)
}
//
// The level's later pictures (FOREST_LATER_PICTURES) on their way.
//
function downloadLaterPictures() {
  if (laterPicturesAsked) return
  laterPicturesAsked = true
  FOREST_LATER_PICTURES.forEach(downloadPicture)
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
  downloadLaterPictures()
  onProgress?.(5)
  await yieldForGpu(1)
  if (forestPrewarmStale(k, serial)) return false
  await Promise.all([loadForestPlants(), loadForestMushrooms(), TrampMushroom.load(), DreamBubble.load(DREAM_BUBBLE_URL), StartBubble.load(), Soil.load(), WaterFlower.load(k), AppleBug.load(k), Predator.load(k), Valera.load(k), Anthill.load(k), loadTreeBird(), loadRunnerBird(), StalkLook.load(), BurstLeaf.load(), EyeFlower.load(k)])
  if (forestPrewarmStale(k, serial)) return false
  await bakeForestLeftTree(k)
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
    await EarthBand.open()
    await buildParallaxSprites(k, async (done, total) => {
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
    Sound.prepareForest(sound)
    Sound.startAudioContext(sound)
    sound._k = k
    const deathSound = CaveSound.createDry(sound)
    const birdsMusic = createForestBirdsLoopAudio()
    bindForestBirdsLoopAudio(birdsMusic)
    const stopForestLoopAudio = () => {
      leaveForestBirdsLoopAudio()
      Sound.stopWingHum(sound)
      Sound.stopForestPredatorHiss(sound)
      CaveSound.stop(deathSound)
    }
    //
    // What the level's draw callbacks read: the scene inst, the lake with its
    // bubbles, the mushrooms put away by the layers panel.
    //
    const zones = { trampsHidden: false }
    downloadLaterPictures()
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
    await Promise.all([loadForestPlants(), loadForestMushrooms(), TrampMushroom.load(), DreamBubble.load(DREAM_BUBBLE_URL), StartBubble.load(), Soil.load(), WaterFlower.load(k), AppleBug.load(k), Predator.load(k), Valera.load(k), Anthill.load(k), loadTreeBird(), loadRunnerBird(), StalkLook.load(), BurstLeaf.load(), EyeFlower.load(k)])
    if (forestInitStale(session)) return
    const leftTree = await bakeForestLeftTree(k)
    if (forestInitStale(session)) return
    const treeData = { horizBranch: leftTreeBranch(LEFT_TREE_FOOT) }
    const treeFruitAnchorCfg = buildForestTreeFruitAnchorCfg()
    const treeApples = leftTree ? createForestTreeApples(leftTreeApples(LEFT_TREE_FOOT), leftTree.apple) : null
    if (await forestBootstrapPause(bootstrap, 14, session)) return
    //
    // The underground decor spec is baked into the combined static earth band.
    //
    if (!forestParallaxSpritesPrewarmed(k)) {
      await Promise.all([loadForestStones(), EarthBand.open()])
      if (forestInitStale(session)) return
      await buildParallaxSprites(k, async (done, total) => {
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
    const leftCrown = leftTree && k.add([
      k.sprite(leftTree.crown.sprite),
      k.pos(leftTree.crown.x, leftTree.crown.y),
      k.z(CFG.visual.zIndex.platforms - 2)
    ])
    const plantSway = PlantSway.create(k, GRASS_Z)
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
    const trampXEarly = rightTrampX()
    const earTreeSpots = keptSpots(k, 'bombTrees', rng => buildForestEarTreeSpots({ branchTrampX, trampX: trampXEarly }, rng))
    //
    // Right mushroom trampoline's X — computed early (same reason as
    // anthillX) so the spawn-clearance check right after can see
    // it; createMushroomTrampoline() reuses this same value further below.
    //
    const trampX = trampXEarly
    const forestFirstStartGroundSpawnX = computeForestFirstStartGroundSpawnX({
      branchTrampX,
      trampX
    })
    const lastSpawnMode = get(KEY_LAST_SPAWN_MODE, null)
    const lastSpawnX = savedForestSpawnX()
    const lastSpawnY = get(KEY_LAST_SPAWN_Y, null)
    //
    // Default start: on the ground between the left mushroom and the stump. A saved pose (ground, branch, tree, cave) from
    // a menu exit or reload is restored as is; after a death it is where he was to come back (saveForestDeathSpawn).
    //
    let heroSpawnX = forestFirstStartGroundSpawnX
    let heroSpawnY = groundStandY(heroSpawnX)
    const hasSavedPose = lastSpawnX != null && lastSpawnY != null && lastSpawnMode
    if (hasSavedPose) {
      heroSpawnX = lastSpawnX
      heroSpawnY = overGroundY(lastSpawnX, lastSpawnY)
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
      trampX
    }) !== heroSpawnX
    overTrampoline && (heroSpawnY = groundStandY(heroSpawnX))
    const spawnElevated = hasSavedPose && heroSpawnY + SURFACE_DETECT_Y < groundYAt(heroSpawnX) - LOG_SNAP_STANDING_MAX
    //
    // A saved/derived ground spawn landing right on a mushroom's bounce cap
    // (branch tramp near the tree, or the far right tramp) would launch the
    // hero into the air the instant the level loads — pull it clear to
    // whichever side is closer.
    //
    hasSavedPose && !spawnElevated &&
      (heroSpawnX = nudgeForestHeroSpawnAwayFromTrampolines({
        spawnX: heroSpawnX,
        spawnOnBranch: false,
        branchTrampX,
        trampX
      }))
    //
    // Forest SFX and birds.mp3 from the first frame (see syncForestWorldBirdsVolume).
    //
    sound.forestSfxGain && (sound.forestSfxGain.gain.value = 1)
    k.onSceneLeave(() => {
      k.setCamScale(1)
    })
    if (forestInitStale(session)) return
    destroyStrayForestHeroBody(k)
    const forestHeroCreateCfg = {
      controllable: true,
      sfx: sound,
      footFx: false,
      stepSoundScene: 'lesson-forest.0',
      airAnimDuringFlicker: true,
      runDuringFlicker: true,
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
    spawnElevated && holdForestHeroForElevatedSpawn(heroInst)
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
    bindForestHeroFootSounds(heroInst)
    branchPlatBundle.plats.forEach(plat => tagWoodPlatform(plat, sound))
    tagGroundPlatform(floorPlat, sound)
    floorPlat.isUnderLine = true
    const trampBundle = createMushroomTrampoline(k, trampX, groundYAt(trampX), zones, {
      drawZ: RIGHT_TRAMP_Z,
      mushroom: TrampMushroom.TRAMP_MUSHROOM.RIGHT
    })
    const branchTrampBundle = createMushroomTrampoline(k, branchTrampX, groundYAt(branchTrampX), zones, {
      drawZ: BRANCH_TRAMP_Z,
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
    // (stones, the floor's rim) are laid into it as they are made; it runs
    // along the foot of every mushroom.
    //
    const groundLine = ForestGroundLine.create(heroFloorYAt)
    ForestGroundLine.addFoot(groundLine, trampX, TRAMP_FOOT_HALF)
    ForestGroundLine.addFoot(groundLine, branchTrampX, TRAMP_FOOT_HALF)
    stumpXs().forEach(x => ForestGroundLine.addFoot(groundLine, x, STUMP_CLEAR_HALF))
    const relief = createForestRelief(lakeX2, trampX, branchTrampX, earTreeSpots)
    const rockObjs = createForestRocks(k, decorAtlas, computeForestPredatorPatrolBounds(lakeX2), forestAnchorFruitGroundClearSpan(treeFruitAnchorCfg), groundLine, relief)
    const mushObjs = createForestMushrooms(k, lakeX1, lakeX2, trampX, branchTrampX, decorAtlas, groundLine, relief, rockObjs)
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
      groundAt: x => groundYAt(x) - PREDATOR_GROUND_CLEARANCE,
      hero: heroInst,
      zones,
      sfx: sound,
      water: { x1: lakeX1, x2: lakeX2, surfaceY: WATER_SURFACE_Y },
      lakeBehindZ: PREDATOR_LAKE_BEHIND_Z,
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
    //
    // It is out on the ground as the level starts only with the stick on its back.
    //
    get(KEY_LEVEL_STATE, null)?.twigOnPredator && isForestSpawnTooCloseToPredator(predator, heroSpawnX, heroSpawnY) &&
      heroInst.character?.pos &&
      (heroInst.character.pos.x = resolveForestPredatorRespawnX(heroSpawnX, heroSpawnY, predator))
    if (await forestBootstrapPause(bootstrap, 62, session)) return
    createWater(k, zones)
    if (await forestBootstrapPause(bootstrap, 72, session)) return
    if (await forestBootstrapPause(bootstrap, 74, session)) return
    initTouchInput(k)
    TouchControls.create(k)
    if (await forestBootstrapPause(bootstrap, 76, session)) return
    if (await forestBootstrapPause(bootstrap, 78, session)) return
    if (await forestBootstrapPause(bootstrap, 80, session)) return
    if (await forestBootstrapPause(bootstrap, 82, session)) return
    trampBundle.state.homeX = trampX
    trampBundle.state.x = trampX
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
      relief,
      zones,
      treeData,
      floorPlat,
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
      death: null,
      stumps: [],
      returnPose: null,
      forestHeroCreateCfg,
      pitCaveHeroForeground: false,
      trampBundle,
      branchTrampBundle,
      trampPad,
      branchTrampPad,
      branchTrampBounceAir: false,
      isHeroUp: false,
      isByIsland: false,
      branchJumpBehind: false,
      trampBounceAir: false,
      trampState: trampBundle.state,
      branchTrampState: branchTrampBundle.state,
      lakeX1,
      lakeX2,
      lastHeroX: heroSpawnX,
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
      drownFromX: null,
      drownToX: null,
      drownSinkFromY: null,
      drownSinkEndY: null,
      //
      // Thought bubble with the controls (introLock: it is on screen).
      //
      startBubble: StartBubble.create({ k, heroInst, z: DREAM_BUBBLE_Z }),
      dreamBubble: DreamBubble.create({ k, heroInst, z: DREAM_BUBBLE_Z, url: DREAM_BUBBLE_URL, section: SECTION }),
      pendingForestIntro: false,
      introBubbleDelay: 0,
      introLock: false,
      cancelIntroInput: null,
      startBranch: branchPlatBundle.startBranch,
      branchPlat,
      leftCrown,
      branchPlatHome,
      branchPlatSegs: branchPlatBundle,
      midges: createForestMidges(k, FLOOR_Y, { lakeX1, lakeX2, areFlies: true }),
      valeraOverGround: { x: 0, up: 0, beat: 0 },
      pit: null,
      woodSurfaces: [
        { x1: horizBranch.x1, x2: horizBranch.x2, y: branchPlatY, h: HORIZ_PLATFORM_H }
      ],
      treeFruitSpots: [],
      appleRoll: AppleRoll.create(),
      treeApples,
      appleClear: { x1: BUG_HOLE_CLEAR_SPAN.x1, x2: branchTrampX + APPLE_PAST_TRAMP },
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
    inst.fruitLayers = mountForestTreeFruitLayers(k, inst, FOREST_FRUIT_Z, FALLEN_FRUIT_Z)
    inst.treeX = TREE_X
    inst.trunkExcludeHalf = TRUNK_EXCLUDE_HALF
    inst.floorY = FLOOR_Y
    const flowerSeen = get(KEY_FLOWER_SEEN, false)
    inst.waterFlower = WaterFlower.create({
      k,
      x: WATER_FLOWER_X,
      y: LEFT_TREE_FOOT.y,
      lakeX2,
      z: WATER_FLOWER_Z,
      waterZ: WATER_FLOWER_SPILT_Z,
      rootZ: LAKE_ALGAE_Z,
      sfx: sound,
      startDelay: flowerSeen ? 0 : FOREST_CFG.waterFlower.startDelay,
      rootArea: { x1: LEFT_TREE_FOOT.x - LEFT_TREE_ROOT_HALF, x2: LEFT_TREE_FOOT.x + LEFT_TREE_ROOT_HALF },
      onSoilWatered: () => onForestSoilWatered(inst)
    })
    flowerSeen || set(KEY_FLOWER_SEEN, true)
    inst.appleBug = AppleBug.create({
      k,
      holeX: BUG_HOLE_X,
      groundY: groundYAt(BUG_HOLE_X),
      groundAt: groundYAt,
      groundLine,
      lakeX2,
      treeX: TREE_X,
      levelInst: inst,
      midges: inst.midges,
      flower: inst.waterFlower,
      predator,
      sound,
      fieldTrampX: branchTrampX,
      lastTreeX: forestShoreTreeTrunkXFromTramp(trampX),
      appleEndX: AppleBug.appleEnd(stumpXs()[0], rockObjs.map(({ _cullX1, _cullX2 }) => ({ x1: _cullX1, x2: _cullX2 }))),
      onStep: (x, y, run) => Sound.playBugStep(sound, Sound.heard(sound, x, y, CFG.audio.hear.step), run, x),
      isCrawlerAsleep: () => Boolean(inst.den) && DenCentipede.isAsleep(inst.den),
      heroAt: () => (isForestHeroUnseen(inst) ? null : inst.heroInst?.character?.pos ?? null),
      runnersAt: () => RunnerBirds.placesOf(inst.runners),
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
    settledFor.has(k) || await Clouds.loadForestClouds()
    if (forestInitStale(session)) return
    const isLow = Clouds.isLowView(inst.camera.viewH)
    inst.clouds = Clouds.create({
      k,
      x1: LEFT_MARGIN,
      x2: LEFT_MARGIN + VIEW_W,
      topY: TOP_MARGIN + FOREST_CLOUD_TOP_GAP,
      bandShare: isLow ? 1 : inst.camera.viewH / GAME_H,
      travel: GAME_W - VIEW_W,
      paces: PAR_ROWS.map(layer => layer.speed),
      shiftAt: pace => ForestCamera.getParallaxDrawX(inst.camera, pace),
      dropAt: isLow ? null : () => ForestCamera.getHangingDrawY(inst.camera),
      rng: LayoutRandom.create('clouds')
    })
    createForestCloudLayer(k, inst)
    if (await forestBootstrapPause(bootstrap, 87, session)) return
    if (await forestBootstrapPause(bootstrap, 89, session)) return
    applyLayerVisibility(inst)
    maybeStartForestCameraIntro(inst)
    updateForestCamera(inst)
    updatePlayfieldBorderColors(inst)
    inst.zones._sceneRef = inst
    if (await forestBootstrapPause(bootstrap, 91, session)) return
    inst.wade = LakeWade.create({ x1: inst.lakeX1, x2: inst.lakeX2, surfaceY: WATER_SURFACE_Y, bedAt: drownFootingY.bind(null, inst) })
    inst.pit = ForestCave.create({ k, worldW: WORLD_W, floorY: FLOOR_Y, bankAt: heroFloorYAt })
    inst.endStone = EndStone.create({ k, worldW: WORLD_W, z: GROUND_STONE_FRONT_Z, groundAt: groundYAt, viewOf: visibleWorldXRange.bind(null, inst) })
    createForestDen(inst, groundLine)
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
      getLake: () => inst.zones._lake,
      groundAt: x => (x > inst.lakeX2 ? FLOOR_Y - GroundRelief.riseAt(inst.relief, x) : Infinity),
      camera,
      sound,
      onFinished: finishForestFlowerGrab
    })
    const chainBuoyWoodBands = buildForestChainBuoyWoodBands({
      horizBranch: treeData.horizBranch
    })
    const chainBuoySpots = keptSpots(k, 'stalkEyes', rng => buildForestChainBuoySpots(
      inst.lakeX1,
      inst.lakeX2,
      chainBuoyWoodBands,
      earTreeSpots,
      trampX,
      branchTrampX,
      rng
    ))
    inst.chainBuoys = ChainBuoy.create({
      k,
      spots: chainBuoySpots,
      woodPlatformBands: chainBuoyWoodBands,
      platformXMargin: FOREST_CHAIN_BUOY_PLATFORM_X_MARGIN,
      earthBottomY: PLAYFIELD_EARTH_BOTTOM_Y,
      rootSpan: forestChainBuoyRootSpan(inst.lakeX2),
      shut: ForestCave.rootBoxes(WORLD_W, FLOOR_Y),
      onBreath: (x, y, isOut) => Sound.playEyeSnore(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.hop), isOut, x)
    })
    const shoreTreeLayout = ShoreTree.buildForestShoreTreeLayout(chainBuoySpots, groundYAt)
    settledFor.has(k) || await ShoreTree.loadForestShoreTree()
    if (forestInitStale(session)) return
    inst.shoreTree = shoreTreeLayout ? ShoreTree.create({ k, layout: shoreTreeLayout, sway: plantSway, z: FOREST_EAR_TREE_TRUNK_OVERLAY_Z }) : null
    const shoreBranch = inst.shoreTree?.treeData?.horizBranch
    if (shoreBranch) {
      const shorePlatBundle = createForestHorizBranchPlatforms(
        k, shoreBranch, 'shoreBranch', SHORE_BRANCH_COLLISION_DROP_Y, SHORE_BRANCH_PLAT_HIDE_X, SHORE_BRANCH_PLAT_HIDE_Y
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
        branchY: shoreBranch.physY + BRANCH_PLAT_COLLISION_DROP_Y,
        look: ShoreTree.fallTwigLook(inst.shoreTree, HorizFallTwig.HORIZ_FALL_TWIG_STICK_LEN)
      })
      inst.shoreFallTwigs.onCycleReset = () => {
        inst._shoreBranchLandingCount = 0
      }
      inst._shoreBranchTunnelArmed = true
    }
    inst.chainEyeTramp = ChainEyeTramp.create(k)
    inst.chainEyeBounceAir = null
    settledFor.has(k) || await BombTree.loadForestBombTrees()
    if (forestInitStale(session)) return
    inst.earTrees = BombTree.create({
      k,
      spots: earTreeSpots,
      groundAt: x => FLOOR_Y - GroundRelief.riseAt(relief, x),
      sway: plantSway,
      z: FOREST_EAR_TREE_Z,
      shut: ForestCave.rootBoxes(WORLD_W, FLOOR_Y)
    })
    inst.spikyTomatoes = SpikyTomato.create({
      k,
      earTrees: inst.earTrees,
      particles: inst.footParticles,
      sfx: sound,
      groundAt: groundYAt,
      onDrop: x => onForestBombDrop(inst, x),
      onExplode: (x, y) => onForestTomatoExplode(inst, x, y)
    })
    inst.heroGaze = createForestHeroGaze(inst)
    inst.lookSpots = ForestLookSpots.create({ branches: forestBranchGoals(inst), lakeX2, worldW: WORLD_W, floorY: FLOOR_Y, hills: Hills.ROOM, next: at => Halo.nextTo(inst.halo, at) })
    inst.shoreTreeClimbs = 0
    inst.halo = Halo.create({ k, section: SECTION, onWink: (x, y) => playForestWink(inst, x, y), things: forestHaloThings(inst) })
    inst.hasAppleBeenInDen = Boolean(get(KEY_LEVEL_STATE, null)?.appleInDen)
    inst.valera = createForestValera(inst)
    inst.valeraCine = inst.valera ? ValeraCine.create({ valera: inst.valera }) : null
    createForestChainBuoyLayer(k, zones)
    createForestEarTreeLayer(k, inst)
    createForestShoreTreeLayer(k, inst)
    createForestStump(inst, Stump.LOOK.LEFT, STUMP_X)
    createForestStump(inst, Stump.LOOK.RIGHT, rightStumpX())
    gatherMidgesOverThings(inst)
    const forestFloorBlockers = buildForestFloorBlockers(trampX, branchTrampX, chainBuoySpots, shoreTreeLayout, earTreeSpots, treeFruitAnchorCfg)
    await ForestFloor.loadForestFloorHill()
    if (forestInitStale(session)) return
    inst.forestFloor = ForestFloor.create({
      k,
      floorY: FLOOR_Y,
      xMin: TREE_X + TRUNK_EXCLUDE_HALF,
      xMax: WORLD_W - RIGHT_MARGIN,
      hillX1: ForestCave.rockX(WORLD_W),
      edgeX: WORLD_W,
      relief,
      rimSpans: [{ x1: inst.lakeX2, x2: ForestCave.mouthLeftX(WORLD_W) }],
      isSpotFree: (x, halfW) => isForestFloorSpotFree(inst, forestFloorBlockers, x, halfW),
      isOnStone: x => Boolean(forestStoneAt(inst, x)),
      accentXs: earTreeSpots.map(spot => spot.x),
      keepIn: LayoutRandom.isFixed() ? EarthBand.SCOPE : null,
      sway: plantSway,
      getOpacity: () => 1,
      backZ: FOREST_FLOOR_BACK_Z,
      groundZ: FOREST_FLOOR_GROUND_Z,
      hillZ: FOREST_HILL_Z,
      frontZ: FOREST_FLOOR_FRONT_Z,
      drawOverHero: draw => Hero.drawPlantsOver(heroInst, draw)
    })
    ForestFloor.addToGroundLine(inst.forestFloor, groundLine)
    Hero.setSurfaceRay(heroInst, forestHeroRay.bind(null, inst))
    inst.grass = ForestGrass.create({
      k,
      x1: TREE_X + TRUNK_EXCLUDE_HALF,
      x2: ForestCave.mouthLeftX(WORLD_W) - GRASS_MOUTH_GAP,
      isSpotFree: (x, halfW) => isForestFloorSpotFree(inst, forestFloorBlockers, x, halfW),
      footAt: forestGrassFoot.bind(null, inst, forestStoneFeet(inst, forestFloorBlockers)),
      baseY: x => FLOOR_Y - GroundRelief.riseAt(relief, x),
      far: { x1: ForestCave.rockX(WORLD_W) + GRASS_MOUTH_GAP, x2: WORLD_W, baseY: x => ForestFloor.footY(inst.forestFloor, x) }
    })
    createForestGrassLayer(k, inst)
    inst.anthill = Anthill.create({ k, x: anthillX(), groundY: groundYAt(anthillX()), z: ANTHILL_NEST_Z, moundZ: ANTHILL_MOUND_Z, floorAt: heroFloorYAt })
    ChainBuoy.clearRoots(inst.chainBuoys, [...forestTreeRootLayers(inst, leftTree), Anthill.nestLayer(inst.anthill)].filter(Boolean), soilFrontsByK.get(k))
    inst.earth = mergeForestEarth(inst, leftTree)
    inst.ants = createForestAnts(inst)
    createForestTreeBirds(inst)
    letGoOfHiddenBranches(inst)
    AppleBug.setAnts(inst.appleBug, inst.ants)
    createForestRunners(inst, groundLine)
    inst.antTickle = AntTickle.create(inst.ants)
    inst.antSwarm = AntSwarm.create({
      k,
      ants: inst.ants,
      anthill: inst.anthill,
      z: ANTHILL_MOUND_Z + FOREST_ANT_OVER,
      heroZ: ANT_ON_HERO_Z,
      sound: inst.deathSound,
      hold: BittenHero.SEC,
      onCovered: () => triggerForestTouchDeath(inst, DEATH_BY_ANTS)
    })
    createForestPlantRootsLayer(k, inst)
    leftTree && !inst.earth.merged.has(leftTree.roots.sprite) && k.add([
      k.sprite(leftTree.roots.sprite),
      k.pos(leftTree.roots.x, leftTree.roots.y),
      k.z(CFG.visual.zIndex.platforms - 2)
    ])
    if (await forestBootstrapPause(bootstrap, 93, session)) return
    inst.midges.worldLife = 1
    inst.flyShake = FlyShake.create(inst.midges)
    forgetOncePerPage(KEY_INTRO_SHOWN)
    inst.pendingForestIntro = !get(KEY_INTRO_SHOWN, false)
    applyLayerVisibility(inst)
    inst.layers = Layers.create(forestLayersCfg(inst))
    inst.stopLayersTap = Layers.onToggleTap(() => toggleForestLayers(inst))
    showForestLayers(inst)
    k.add([k.z(LAYERS_LINES_Z), { draw() { Layers.onDraw(inst.layers) } }])
    restoreForestLevelState(inst)
    spawnElevated && releaseForestHeroOnElevatedSpawn(inst, heroSpawnY)
    bindForestUnloadPersist(inst)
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
      inst.settling?.cancel()
      goToMenuAfterAssets(k)
    })
    k.onSceneLeave(() => {
      backToMenuCancel.cancel()
      inst.settling?.cancel()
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
      k.z(PIT_CAVE_FRONT_STONES_Z),
      {
        draw() {
          inst.pit && ForestCave.onDrawFront(inst.pit)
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
    // Once its first frames are through, what the level was baked from goes (not
    // if the menu, which paints with it too, is being got ready by then), and what
    // comes next is loaded while he plays: the glimpse of the cave under the pit,
    // the cave's pictures.
    //
    inst.settling = k.wait(CAVE_BAKE_INPUTS_HOLD, () => settleForest(k))
}
//
// The spots `draw` chose by the forest's luck the first time on this engine (spotsByK), as copies.
//
function keptSpots(k, kind, draw) {
  spotsByK.has(k) || spotsByK.set(k, {})
  const kept = spotsByK.get(k)
  kept[kind] ??= draw(LayoutRandom.create(kind))
  return kept[kind].map(spot => ({ ...spot }))
}
function settleForest(k) {
  CaveScene.releaseBakeInputs()
  releaseForestArt()
  EarthBand.settle()
  RowStore.settle()
  settledFor.add(k)
  CavePeek.load(k)
  CaveAtlas.load()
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
// shown as soon as it is gone.
//
function updateForestIntroBubble(inst, dt) {
  if (inst.pendingForestIntro) {
    inst.introBubbleDelay += dt
    if (inst.introBubbleDelay < CAMERA_INTRO_BUBBLE_DELAY) return
    inst.pendingForestIntro = false
    inst.introBubbleDelay = 0
    startForestIntro(inst)
  }
  inst.introLock && !StartBubble.isActive(inst.startBubble) && finishForestIntro(inst)
}
//
// Plays the controls bubble until the player dismisses it (Enter or two jumps), has read it or has seen it as often as it comes up. Not Space: that is the jump the bubble itself tells to try.
// Its key handler is page-wide: it is dropped on leaving the scene too
// (inst.cancelIntroInput), or through it the whole level stayed in memory.
//
function startForestIntro(inst) {
  if (get(KEY_INTRO_SHOWN, false) || isTouchDevice() || !StartBubble.show(inst.startBubble)) return
  inst.introLock = true
  inst.cancelIntroInput = bindStartGameKeys(inst.k, key => key === INTRO_ADVANCE_KEY && StartBubble.dismiss(inst.startBubble)).cancel
}
//
// Closes the controls bubble: it shows no more till the page is reloaded or
// the level restarted.
//
function finishForestIntro(inst) {
  inst.cancelIntroInput()
  set(KEY_INTRO_SHOWN, true)
  inst.introLock = false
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
// apples grown on the left tree, the knocked apples on the ground (older saves have one, `fallenApple`) and the world's width they lie in, the
// stick on the centipede's back, Valera's stop (read back
// when it is made) and whether an apple has ever been in the centipede's cave.
//
function persistForestLevelState(inst) {
  set(KEY_LEVEL_STATE, {
    startBranchLandings: inst._startBranchLandingCount ?? 0,
    shoreBranchLandings: inst._shoreBranchLandingCount ?? 0,
    tomatoHits: inst.spikyTomatoes ? SpikyTomato.getHits(inst.spikyTomatoes) : [],
    treeApples: getForestTreeAppleCount(inst),
    fallenApples: getFallenAnchorFruits(inst),
    worldW: WORLD_W_TO_CAVE,
    twigOnPredator: HorizFallTwig.isTwigOnPredator(inst.shoreFallTwigs),
    propellerBudStop: inst.valera ? Valera.stopIndex(inst.valera) : inst.valeraSavedStop ?? 0,
    appleInDen: inst.hasAppleBeenInDen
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
  const fallen = state.fallenApples ?? (state.fallenApple ? [state.fallenApple] : [])
  const worldW = state.worldW ?? get(KEY_LAST_SPAWN_WORLD_W, FORMER_WORLD_W)
  fallen.forEach(({ x: savedX }) => {
    const x = savedX + movedBy(savedX, worldW)
    restoreFallenAnchorFruit(inst, x, inst.appleGround.at(x))
  })
  if (!state.twigOnPredator || !inst.den) return
  DenCentipede.putOut(inst.den, inst.predator.homeX)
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
// Last pose where a reload may put the hero back, which tells also from which side he came to the anthill: on solid ground, not on the
// anthill nor with its ants after him, not on the centipede's stick, not in the lake, not on the flower island and not on a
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
  if (Anthill.isUpMound(inst.anthill, heroX) || AntSwarm.isOut(inst.antSwarm)) return
  if (EyeFlower.isOnIsland(inst.eyeFlower, heroX, footY)) return
  if (inst.predator && Predator.overlapsHeroHitbox(inst.predator, heroX, footY)) return
  inst.safeHeroPose ??= { x: heroX, y: char.pos.y }
  inst.safeHeroPose.x = heroX
  inst.safeHeroPose.y = char.pos.y
}
//
// True while the hero is down in the open cave (never on the ground by its
// mouth, nor in the air over it).
//
function isHeroInsideForestPitCave(footX, footY) {
  return ForestCave.isInside(WORLD_W, FLOOR_Y, footX, footY)
}
//
// The surface under one of the hero's feet: the cave's floor when he is down
// there, else the ground line — looked for from HERO_RAY_UP px over the ray's
// start: a swell of the ground may stand higher than his hip, and a ray
// started inside it went through to the flat line, his foot sunk in the soil.
// Riding the stick on the centipede's back, it is the stick's top; on the anthill its slope.
//
function forestHeroRay(inst, x, fromY, depth) {
  const stickY = HorizFallTwig.surfaceBelow(inst.shoreFallTwigs, x, fromY - HERO_RAY_UP, depth + HERO_RAY_UP)
  if (stickY !== null) return stickY
  const moundY = Anthill.raycast(inst.anthill, x, fromY - HERO_RAY_UP, depth + HERO_RAY_UP)
  if (moundY !== null) return moundY
  const caveY = inst.pit ? ForestCave.raycast(inst.pit, x, fromY - HERO_RAY_UP, depth + HERO_RAY_UP) : null
  if (caveY !== null) return caveY
  const bedY = LakeWade.bedY(inst.wade, x)
  if (bedY !== null && bedY > groundYAt(x)) return bedY
  const lineY = ForestGroundLine.raycast(inst.groundLine, x, fromY - HERO_RAY_UP, depth + HERO_RAY_UP)
  return lineY === null ? null : lineY + SOLE_IN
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
  inst._inForestPitCave = isHeroInsideForestPitCave(char.pos.x, footY)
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
  const overGround = char.pos.y + SURFACE_DETECT_Y < groundYAt(char.pos.x)
  return airborne && overGround ? groundStandY(char.pos.x) : char.pos.y
}
//
// Where he was last left, in this world's width (see KEY_LAST_SPAWN_WORLD_W), but not where the end stone lies now.
//
function savedForestSpawnX() {
  const x = get(KEY_LAST_SPAWN_X, null)
  const moved = movedBy(x, get(KEY_LAST_SPAWN_WORLD_W, FORMER_WORLD_W))
  if (moved) return Math.min(x + moved, ForestCave.mouthLeftX(WORLD_W) - DEN_SPAWN_GAP)
  return x === null ? null : Math.min(x, EndStone.wallX(WORLD_W) - RETURN_BANK_GAP)
}
//
// How far right a place saved in a world so wide has moved since.
//
function movedBy(x, worldW) {
  const grown = GROWTHS.find(({ upTo }) => worldW <= upTo)
  return grown && x > grown.openX ? WORLD_W_TO_CAVE - worldW : 0
}
//
// Stores spawn pose for the next reload (menu exit, death, or scene leave).
//
function writeForestLastSpawnKeys(inst, heroX, heroY) {
  const footY = heroY + SURFACE_DETECT_Y
  set(KEY_LAST_SPAWN_X, heroX)
  set(KEY_LAST_SPAWN_Y, heroY)
  set(KEY_LAST_SPAWN_WORLD_W, WORLD_W_TO_CAVE)
  if (isHeroOverStartBranchX(inst, heroX) &&
    footY <= inst.startBranch.y + LOG_SNAP_STANDING_MAX) {
    set(KEY_LAST_SPAWN_MODE, SPAWN_MODE_BRANCH)
    return
  }
  set(KEY_LAST_SPAWN_MODE, SPAWN_MODE_GROUND)
}
//
// Where the hero has died, and where he comes back then, kept from the moment
// he dies, so that leaving for the menu before he is back changes nothing.
//
function saveForestDeathSpawn(inst, cause, { x, y }) {
  inst.death = { x, y, cause }
  const pose = forestDeathSpawnPose(inst)
  writeForestLastSpawnKeys(inst, pose.x, pose.y)
}
//
// Where he died, or as near to it as is safe (forest-return-spot.js); over a stump, on the middle of its cut.
//
function forestDeathSpawnPose(inst) {
  const { death, stumps } = inst
  const x = ReturnSpot.find({ x: death.x, runs: forestReturnRuns(inst), shut: forestReturnShut(inst), foe: forestCentipedeSpan(inst) }) ?? inst.forestFirstStartGroundSpawnX
  const cut = stumps.map(({ surface }) => surface).find(({ x1, x2 }) => x > x1 - FOREST_HERO_HITBOX_HALF_W && x < x2 + FOREST_HERO_HITBOX_HALF_W)
  if (!cut) return { x, y: groundStandY(x) }
  return { x: Math.round((cut.x1 + cut.x2) / 2), y: cut.y - SURFACE_DETECT_Y + LOG_SNAP_EMBED }
}
//
// The ground from the lake to the anthill and from there to the centipede's cave, the one he died on first: by the anthill, or
// by its ants, the one he came to it from, for no death takes him past it. The bank past the cave only for one who died up there.
//
function forestReturnRuns({ death, safeHeroPose, lakeX2 }) {
  const hillX = anthillX()
  const bankX = ForestCave.rockX(WORLD_W)
  const left = { x1: lakeX2 + SPOT_SHORE_GAP, x2: hillX - RETURN_FROM_ANTHILL }
  const right = { x1: hillX + RETURN_FROM_ANTHILL, x2: ForestCave.mouthLeftX(WORLD_W) - DEN_SPAWN_GAP }
  const isByHill = death.cause === DEATH_BY_ANTS || Math.abs(death.x - hillX) < RETURN_FROM_ANTHILL
  const cameFrom = isByHill ? safeHeroPose?.x ?? left.x2 : death.x
  if (death.x > bankX && !isHeroInsideForestPitCave(death.x, death.y + SURFACE_DETECT_Y)) return [{ x1: bankX + RETURN_BANK_GAP, x2: EndStone.wallX(WORLD_W) - RETURN_BANK_GAP }, right, left]
  return cameFrom < hillX ? [left, right] : [right, left]
}
//
// Over the mushrooms he would be flung up at once.
//
function forestReturnShut({ trampState, branchTrampState }) {
  const half = TRAMP_RADIUS + TRAMP_ADJACENT_X + HERO_TRAMPOLINE_SPAWN_CLEARANCE
  return [trampState, branchTrampState].map(({ x }) => ({ x1: x - half, x2: x + half }))
}
//
// The centipede out on the ground, from end to end.
//
function forestCentipedeSpan(inst) {
  const crawler = forestCentipedeOut(inst)
  if (!crawler || crawler.obj.hidden) return null
  const xs = crawler.segments.map(({ x }) => x)
  return { x1: Math.min(...xs), x2: Math.max(...xs), dir: crawler.dir }
}
//
// HTML5 loop for birds.mp3 — Kaplay k.play().stop() does not reliably restart
// the same asset after lesson-forest.0 reloads. Its recording comes in only
// as it is asked to play, the level built: before that it took the line from
// the level's pictures.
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
  audio.preload = 'none'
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
// Full dry birds mix. Until the shared AudioContext runs, the bare element
// plays unfiltered so the start is never silent; the filtered chain takes
// over once it resumes, and is set only once: a write a frame to the audio's
// thread is not free.
//
function syncForestWorldBirdsVolume(inst) {
  const birds = inst.birdsMusic
  if (!birds || birds._forestBirdsStopped) return
  const targetVol = CFG.audio.backgroundMusic.birds
  const ctx = inst.sound?.audioContext
  Sound.wakeAudioContext(ctx)
  if (birds._forestBirdsMixed) {
    playForestBirdsLoop(birds)
    return
  }
  const chain = ensureForestBirdsWebAudio(inst, birds)
  ensureForestBirdsPlaybackRate(birds)
  if (!chain) {
    setForestBirdsLoopVolume(birds, targetVol)
    return
  }
  chain.filter.frequency.value = FOREST_BIRDS_COLOR_LOWPASS_HZ
  chain.gain.gain.value = targetVol
  birds.volume = 1
  birds._forestBirdsMixed = true
  playForestBirdsLoop(birds)
}
//
// Autoplay rejections are retried by a later frame's sync.
//
function ignoreForestBirdsAudioError() {}
//
// Shows what the layers panel leaves on; the decor stands clear of the cave,
// the mushrooms of the lake too.
//
function applyLayerVisibility(inst) {
  const showsMushrooms = shows(inst, Layers.LAYER.MUSHROOMS)
  const caveX = ForestCave.mouthLeftX(WORLD_W)
  inst.trampBundle.drawLayer.hidden = inst.zones.trampsHidden
  inst.branchTrampBundle.drawLayer.hidden = inst.zones.trampsHidden
  const showsStones = shows(inst, Layers.LAYER.STONES)
  inst.rockObjs.forEach(o => setDecorObjVisible(o, showsStones && o._decorWorldX < caveX))
  inst.mushObjs.forEach(o => {
    const inLake = o._decorWorldX >= inst.lakeX1 && o._decorWorldX <= inst.lakeX2
    setDecorObjVisible(o, showsMushrooms && o._decorWorldX < caveX && !inLake)
  })
  rebuildWoodSurfaces(inst)
  syncForestPredatorVisibility(inst)
}
//
// Shows or hides a floor decor sprite — a hidden one is moved off-screen.
//
function setDecorObjVisible(obj, show) {
  obj.hidden = !show
  const x = show && obj._homeX != null ? obj._homeX : obj.pos.x
  const y = obj._homeY == null ? obj.pos.y : (show ? obj._homeY : PLATFORM_HIDE_Y)
  //
  // moveTo, not a pos.x / pos.y write: only it marks Kaplay's cached
  // transform stale. An in-place write once a frame has drawn the decor
  // hidden left it drawn off-screen for good (entering from the menu).
  //
  obj.moveTo(x, y)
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
  const c = forestRgb(FOREST_PAL.berryRoot)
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
// The nearest clouds drift over the parallax forest (drawn in the scene's onDraw, before
// every object, with the clouds between its rows) and behind the level's big trees.
//
function createForestCloudLayer(k, inst) {
  k.add([k.z(FOREST_CLOUD_Z), { draw: () => shows(inst, Layers.LAYER.BACKDROP) && Clouds.onDraw(inst.clouds, Clouds.DEPTH.FRONT) }])
}
function createForestGrassLayer(k, inst) {
  const draw = () => drawForestGrass(k, inst)
  k.add([k.z(GRASS_Z), { draw: () => Hero.drawPlantsOver(inst.heroInst, draw) }])
}
function drawForestGrass(k, inst) {
  const view = forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN)
  PlantSway.drawFront(inst.plantSway, view)
  shows(inst, Layers.LAYER.GRASS) && ForestGrass.onDraw(inst.grass, view)
}
//
// The greens over the seam at the left tree's foot.
//
function createForestLeftTreeGreens(k, sway, plants) {
  const greens = PlantSway.addFootPlants(sway, plants, LEFT_TREE_FOOT.x, LEFT_TREE_FOOT.y, CFG.visual.zIndex.platforms - LEFT_TREE_PLANTS_Z_BELOW)
  k.add([
    k.z(CFG.visual.zIndex.platforms - LEFT_TREE_PLANTS_Z_BELOW),
    { draw() { PlantSway.drawRow(greens) } }
  ])
}
//
// Reports the hero, the apple bug, the centipede's segments that are on
// the ground, Valera by it and the runner birds to the grass (in a fixed order, so it can tell their speeds),
// then lets it and every other plant on the ground swing.
//
function tickForestGrass(inst, dt) {
  const grass = inst.grass
  if (!grass) return
  ForestGrass.beginMovers(grass)
  const char = inst.heroInst?.character
  const footY = (char?.pos?.y ?? 0) + SURFACE_DETECT_Y
  const heroOnFloor = char?.pos && !isHeroInsideForestPitCave(char.pos.x, footY) && (footY >= groundYAt(char.pos.x) - GRASS_FOOT_TOL || EyeFlower.isOnIsland(inst.eyeFlower, char.pos.x, footY))
  ForestGrass.addMover(grass, char?.pos?.x ?? 0, heroOnFloor ? GRASS_HERO_REACH : 0)
  ForestGrass.addAnimals(grass, inst.appleBug, AppleBug.isOnSurface(inst.appleBug) && shows(inst, Layers.LAYER.APPLE_BUG), forestCentipedeOut(inst))
  ForestGrass.addFlyer(grass, Valera.overGround(inst.valera, inst.valeraOverGround), grass.k.time())
  ForestGrass.addBirds(grass, inst.runners)
  const view = forestCameraViewXRange(grass.k, inst, FOREST_DECOR_CULL_MARGIN)
  ForestGrass.onUpdate(grass, dt, view)
  PlantSway.onUpdate(inst.plantSway, grass.movers, grass.moverCount, dt, view)
  inst.chainBuoys && ChainBuoy.brushLeaves(inst.chainBuoys, grass.movers, 1, grass.moverCount, dt)
  inst.chainBuoys && ChainBuoy.onBirdsPassing(inst.chainBuoys, inst.runners, dt)
  WaterFlower.onHeroPassing(inst.waterFlower, char?.pos ? { x: char.pos.x, footY } : null, dt)
  for (let i = 1; i < grass.moverCount; i++) WaterFlower.onBrushed(inst.waterFlower, grass.movers[i], dt)
  WaterFlower.onCentipede(inst.waterFlower, forestCentipedeOut(inst)?.segments[0] ?? null, dt)
}
//
// The lake's algae bend where the hero wades or sinks through them and where
// the centipede swims.
//
function tickForestAlgae(inst, dt) {
  const lake = inst.zones._lake
  if (!lake?.algae) return
  const bodies = inst._algaeBodies ??= []
  const char = inst.heroInst?.character
  const segments = inst.predator?.obj?.hidden ? null : inst.predator?.segments
  setAlgaeBody(bodies, 0, char?.pos, ALGAE_HERO, dt)
  for (let i = 0; i < ALGAE_SEGMENTS; i++) setAlgaeBody(bodies, i + 1, segments?.[i], ALGAE_SEGMENT, dt)
  Lake.brushAlgae(lake.algae, bodies, dt)
}
//
// Writes a body's box (`size`) round its point, its pace read off its way
// since the last frame (none for one put elsewhere at once, or not there).
//
function setAlgaeBody(bodies, i, at, { half, up, down, full }, dt) {
  const body = bodies[i] ??= { x: 0, y: 0, x1: 0, x2: 0, y1: 0, y2: 0, vx: 0, vy: 0, full: 1 }
  const x = at?.x ?? ALGAE_AWAY
  const y = at?.y ?? ALGAE_AWAY
  const isMoved = dt > 0 && Math.abs(x - body.x) < ALGAE_PACE_SNAP
  body.vx = isMoved ? (x - body.x) / dt : 0
  body.vy = isMoved ? (y - body.y) / dt : 0
  body.x = x
  body.y = y
  body.x1 = x - half
  body.x2 = x + half
  body.y1 = y - up
  body.y2 = y + down
  body.full = full
}
function createForestHorizFallTwigLayer(k, inst) {
  inst.predatorStickLayer = k.add([
    k.z(HorizFallTwig.HORIZ_FALL_TWIG_DRAW_Z),
    {
      draw() {
        showsStick(inst) && HorizFallTwig.onDraw(inst.shoreFallTwigs, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN), true)
      }
    }
  ])
  k.add([
    k.z(FOREST_FALL_TWIG_FRONT_Z),
    {
      draw() {
        showsStick(inst) && HorizFallTwig.onDraw(inst.shoreFallTwigs, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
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
  if (!home || !char?.pos || !shows(inst, Layers.LAYER.BIG_TREES)) return false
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
    ...stumpXs().map(x => ({ x, half: STUMP_CLEAR_HALF })),
    ...(buoySpots ?? []).map(s => ({ x: s.x, half: STALK_EYE_LEAVES_HALF })),
    ...(earTreeSpots ?? []).map(s => ({ x: s.x, half: EAR_TREE_TRUNK_CLEAR_HALF }))
  ]
  treeFruitAnchorCfg && blockers.push(forestAnchorFruitForestFloorBlocker(treeFruitAnchorCfg))
  ;[...LEFT_TREE_CLEAR_SPANS, anthillClearSpan()].forEach(span => blockers.push(spanBlocker(span)))
  shoreTreeLayout && blockers.push({ x: shoreTreeLayout.x, half: FOREST_FLOOR_SHORE_TRUNK_CLEAR_HALF })
  return blockers
}
//
// The uneven top of the ground from the lake to the cave, flat where
// something stands right on the ground line.
//
function createForestRelief(lakeX2, trampX, branchTrampX, earTreeSpots) {
  const flats = [
    { x: TREE_X, half: TRUNK_EXCLUDE_HALF },
    { x: trampX, half: TRAMP_CAP_HALF },
    { x: branchTrampX, half: TRAMP_CAP_HALF },
    ...stumpXs().map(x => ({ x, half: STUMP_CLEAR_HALF })),
    ...earTreeSpots.map(spot => ({ x: spot.x, half: EAR_TREE_TRUNK_CLEAR_HALF })),
    ...LEFT_TREE_CLEAR_SPANS.map(spanBlocker),
    ...forestStalkEyeXs(trampX).map(x => ({ x, half: STALK_EYE_LEAVES_HALF })),
    spanBlocker(Anthill.clearSpan(anthillX()))
  ]
  const shoreX = forestShoreTreeTrunkXFromTramp(trampX)
  shoreX != null && flats.push({ x: shoreX, half: FOREST_FLOOR_SHORE_TRUNK_CLEAR_HALF })
  return GroundRelief.create({ x1: lakeX2, x2: ForestCave.mouthLeftX(WORLD_W), flats, hills: FOREST_HILLS })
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
//
// The ground stone lying at a world X, null for none.
//
function forestStoneAt(inst, x) {
  return inst.rockObjs.find(stone => x > stone._cullX1 - GRASS_STONE_GAP && x < stone._cullX2 + GRASS_STONE_GAP) ?? null
}
//
// The free feet of the ground stones, where grass grows by them: GRASS_STONE_GAP
// px off a stone's side, on no other stone and nothing else.
//
function forestStoneFeet(inst, blockers) {
  return inst.rockObjs
    .flatMap(stone => [stone._cullX1 - GRASS_STONE_GAP, stone._cullX2 + GRASS_STONE_GAP])
    .filter(x => !forestStoneAt(inst, x) && isForestFloorSpotFree(inst, blockers, x, GRASS_STONE_GAP))
}
//
// Where a tuft of grass meant for an X stands: grass does not grow on a stone,
// so it goes to the nearest free foot of one — no farther than
// GRASS_STONE_STEP px, GRASS_TUFT_GAP px clear of the tufts planted already (null: no tuft).
//
function forestGrassFoot(inst, feet, x, tufts) {
  if (!forestStoneAt(inst, x)) return x
  const free = feet.filter(foot => Math.abs(foot - x) <= GRASS_STONE_STEP && tufts.every(tuft => Math.abs(tuft.x - foot) >= GRASS_TUFT_GAP))
  return free.reduce((best, foot) => (best !== null && Math.abs(best - x) <= Math.abs(foot - x) ? best : foot), null)
}
function createForestShoreTreeLayer(k, inst) {
  k.add([
    k.z(FOREST_EAR_TREE_TRUNK_OVERLAY_Z),
    {
      draw() {
        inst.shoreTree && shows(inst, Layers.LAYER.BIG_TREES) && ShoreTree.onDraw(inst.shoreTree, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
      }
    }
  ])
}
//
// The flies' swarms over the tall stalk-eye by the anthill and over the left stump (those over the lake: createForestMidges).
// None by the apple bug's burrow: they hung about the flower with the drop.
//
function gatherMidgesOverThings({ midges, chainBuoys, stumps }) {
  const tall = chainBuoys.buoys.find(buoy => buoy.prizeEye)
  gatherForestMidges(midges, 'eye', ChainBuoy.getChainBuoyEyePos(tall))
  const stump = stumps.find(({ look }) => look === Stump.LOOK.LEFT)
  gatherForestMidges(midges, 'stump', { x: STUMP_X, y: (stump?.surface.y ?? groundYAt(STUMP_X)) - STUMP_FLIES_UP })
}
//
// Where the stumps stand: the one by the left mushroom, and the one before the right bomb tree.
//
function stumpXs() {
  return [STUMP_X, rightStumpX()]
}
function rightStumpX() {
  return anthillX() + RIGHT_STUMP_FROM_ANTHILL
}
//
// A stump: behind the centipede and the hero, a
// one-way pad on its cut as on the start branch, its knock a wooden one —
// a wooden perch, its landing heard as a branch's (isHeroOnForestWoodPerch).
//
function createForestStump(inst, look, x) {
  const { k } = inst
  const cut = Stump.create({ k, look, x, floorY: groundYAt(x), sway: inst.plantSway, z: FOREST_STUMP_Z })
  if (!cut) return
  const { plats, homes } = createForestHorizBranchPlatforms(k, { x1: cut.x1, x2: cut.x2, physY: cut.y }, `${look}-stump`, BRANCH_PLAT_COLLISION_DROP_Y)
  plats.forEach(plat => tagWoodPlatform(plat, inst.sound))
  const surface = { x1: cut.x1, x2: cut.x2, y: homes[0].y, h: HORIZ_PLATFORM_H }
  inst.stumps.push({ look, x, plats, surface })
  look === Stump.LOOK.LEFT && inst.appleBug && AppleBug.setStump(inst.appleBug, surface)
  inst.woodSurfaces.push(surface)
  inst.shoreFallTwigs?.perches.push(surface)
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
        inst.earTrees && shows(inst, Layers.LAYER.BOMB_TREES) && BombTree.onDrawTrees(inst.earTrees, 1, forestCameraViewXRange(k, inst, FOREST_DECOR_CULL_MARGIN))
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
        inst.spikyTomatoes && showsBombs(inst) && SpikyTomato.onDraw(inst.spikyTomatoes, 1)
      }
    }
  ])
}
//
// The big trees' branches carry nobody while the trees are hidden (the layers panel).
//
function letGoOfHiddenBranches(inst) {
  const plats = [...(inst.branchPlatSegs?.plats ?? [inst.branchPlat]), ...(inst.shoreBranchPlatSegs?.plats ?? [])]
  plats.forEach(plat => plat.onBeforePhysicsResolve(collision => shows(inst, Layers.LAYER.BIG_TREES) || collision.preventResolution()))
}
//
// Rebuilds wood-surface list for footstep/dust detection.
//
function rebuildWoodSurfaces(inst) {
  const branch = inst.woodSurfaces[0]
  const list = branch ? [branch] : []
  inst.stumps.forEach(({ surface }) => list.push(surface))
  inst.woodSurfaces = list
}
//
// Bakes three forest planes (each one's trees AND bushes on a single shared
// canvas) plus the haze backdrop and the static ground band. Depth comes from
// scroll speed and haze-blend steps; colour-world trees use the four reference
// corner palettes by playfield quadrant and canopy row. Stops between
// layers once isStale says its caller is left behind (the static band goes
// last, so a cut-short bake never counts as prewarmed).
//
async function buildParallaxSprites(k, onStep, isStale = null) {
  await RowStore.open(VIEW_W)
  if (!RowStore.hasAll(PAR_ROWS.map(({ color }) => color))) {
    await loadForestPictureTrees()
    await loadForestPictureBushes()
  }
  if (isStale?.()) return
  const stood = {}
  backdropTreesByK.set(k, stood)
  stood.far = bakeParallaxLayer(k, PAR_LAYER_FAR, (ctx, box) => {
    renderSkyBand(ctx, box)
    return WoodRow.paint(ctx, 'far', { ...box, every: PAR_SKY_TREE_EVERY, bushColorAt: farBushColorAt, eastX: WORLD_MID_X, rng: LayoutRandom.create('farWood') })
  }, { blurRadius: forestDepthBlurRadiusPx('background'), grade: FOREST_LAYER_GRADE.far })
  onStep && await onStep(1, 4)
  if (isStale?.()) return
  stood.mid = bakeParallaxLayer(k, PAR_LAYER_MID, (ctx, box) => {
    return WoodRow.paint(ctx, 'mid', { ...box, every: PAR_MID_TREE_EVERY, pull: PAR_TREE_PULL_MID, rng: LayoutRandom.create('midWood') })
  }, { blurRadius: forestDepthBlurRadiusPx('midground'), grade: FOREST_LAYER_GRADE.mid })
  onStep && await onStep(2, 4)
  if (isStale?.()) return
  stood.near = bakeParallaxLayer(k, PAR_LAYER_NEAR, (ctx, box) => {
    return WoodRow.paint(ctx, 'near', { ...box, every: PAR_NEAR_TREE_EVERY, pull: PAR_TREE_PULL_NEAR, rng: LayoutRandom.create('nearWood') })
  }, { blurRadius: forestDepthBlurRadiusPx('nearground'), grade: FOREST_LAYER_GRADE.near })
  onStep && await onStep(3, 4)
  if (isStale?.()) return
  const { canvas, fronts } = EarthBand.picture({
    sprite: BG_STATIC_COLOR,
    box: { x1: LEFT_MARGIN, y1: PAR_STATIC_WORLD_Y, x2: LEFT_MARGIN + GAME_W, y2: PLAYFIELD_EARTH_BOTTOM_Y },
    room: { x: 0, y: PAR_STATIC_WORLD_Y, w: WORLD_W, h: PAR_STATIC_WORLD_H },
    seed: EARTH_GRAIN_SEED,
    trim: cutEarthToGround
  })
  soilFrontsByK.set(k, fronts)
  earthBandByK.set(k, canvas)
  bakeEdgeEarth(k)
  Soil.release()
  onStep && await onStep(4, 4)
}
//
// Bakes the earth band's strip left of the playfield (see EDGE_EARTH_W) with
// the band's own soil in world coordinates, so it runs on from the band's
// without a join.
//
function bakeEdgeEarth(k) {
  const x = LEFT_MARGIN - EDGE_EARTH_W
  EarthBand.create({
    k,
    sprite: BG_EDGE_EARTH,
    box: { x1: x, y1: PAR_STATIC_WORLD_Y, x2: LEFT_MARGIN, y2: PLAYFIELD_EARTH_BOTTOM_Y },
    room: { x, y: PAR_STATIC_WORLD_Y, w: EDGE_EARTH_W, h: PAR_STATIC_WORLD_H },
    seed: EDGE_EARTH_GRAIN_SEED,
    trim: ctx => cutEarthOverHills(ctx, x, LEFT_MARGIN),
    singular: true
  })
}
//
// Paints the sky in one even colour (the top of the level's sky ramp): the
// ramp's palette-snapped steps read as stripes across the screen, and the
// band over a tall screen's playfield carries the same colour on.
//
function renderSkyBand(ctx, { x1, x2 }) {
  const c = forestFlatSkyRgb()
  ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`
  ctx.fillRect(x1, TOP_MARGIN, x2 - x1, FLOOR_Y - TOP_MARGIN)
}
//
// The farthest row of bushes: one tone over the level's left half, another over its right one.
//
function farBushColorAt(x) {
  return forestRgb(x < WORLD_MID_X ? FOREST_PAL.farBush.left : FOREST_PAL.farBush.right)
}
//
// Puts one parallax depth layer on the GPU, just as wide as the camera's travel shows of
// it (parallaxLayerW) and its bleed past either end: the one kept at an earlier visit (forest-row-store.js), else painted
// anew and kept. Gives the row's trees as birds need them (drawFn's answer).
//
function bakeParallaxLayer(k, layer, drawFn, postFxCfg) {
  const { color: name, speed, bleed, worldH: canvasH } = layer
  const canvasW = parallaxLayerW(speed, bleed)
  const kept = RowStore.take(name, canvasW, canvasH)
  const { canvas, facts } = kept ?? paintParallaxLayer(layer, canvasW, drawFn, postFxCfg)
  kept || RowStore.keep(name, canvas, facts)
  facts.solidTops && nearSolidTopsByK.set(k, Int32Array.from(facts.solidTops))
  facts.skyTop && skyTopRgbByK.set(k, facts.skyTop)
  facts.solid && farSolidByK.set(k, facts.solid)
  parallaxRowsOf(k).set(name, RowStrip.create(k, name, canvas))
  BakeCache.freeCanvas(canvas)
  return facts.trees
}
//
// Paints a layer: drawFn is given its box and answers with its trees; postFxCfg bakes depth blur and film grain after trees
// and bushes are painted. What is read off the finished picture goes with it as plain data (`facts`), the same as it comes
// back from the store.
//
function paintParallaxLayer({ color: name, bleed, worldY, worldH: canvasH }, canvasW, drawFn, postFxCfg) {
  const canvas = document.createElement('canvas')
  canvas.width = canvasW
  canvas.height = canvasH
  const ctx = canvas.getContext('2d')
  ctx.translate(bleed, -worldY)
  const trees = drawFn(ctx, { x1: -bleed, x2: canvasW - bleed, floorY: FLOOR_Y, top: worldY, bottom: worldY + canvasH })
  applyParallaxPostFxToContext(ctx, canvasW, canvasH, postFxCfg)
  const isNear = name === PAR_LAYER_NEAR.color
  const isFar = name === PAR_LAYER_FAR.color
  const facts = {
    trees,
    solidTops: isNear ? Array.from(measureSolidTops(canvas)) : null,
    skyTop: isFar ? sampleSkyTop(canvas, worldY) : null,
    solid: isFar ? solidBandOf(canvas, bleed) : null
  }
  return { canvas, facts: JSON.parse(JSON.stringify(facts)) }
}
//
// How wide a parallax layer is: the screen's width of it, and as far as it
// runs behind the camera from the level's one end to the other.
//
function parallaxLayerW(speed, horizBleed) {
  return LEFT_MARGIN + VIEW_W + Math.ceil((GAME_W - VIEW_W) * speed) + horizBleed * 2
}
//
// The rows as they lie on the GPU of this k, by their names.
//
function parallaxRowsOf(k) {
  parallaxRowsByK.has(k) || parallaxRowsByK.set(k, new Map())
  return parallaxRowsByK.get(k)
}
//
// How high each PAR_COLUMN_W px wide column of the near row is solid from its bottom up (its top row there):
// farther layers are hidden behind that.
//
function measureSolidTops(canvas) {
  const { width, height } = canvas
  const alpha = alphaOf(canvas.getContext('2d'), width, height)
  return Int32Array.from({ length: Math.ceil(width / PAR_COLUMN_W) }, (_, c) => columnSolidTop(alpha, width, height, c * PAR_COLUMN_W, Math.min(width, (c + 1) * PAR_COLUMN_W)))
}
//
// The part of the far row nothing is seen through: all of it between its two bleeds, but for the blurred
// rows at its top and bottom.
//
function solidBandOf(canvas, bleed) {
  const { width, height } = canvas
  const alpha = alphaOf(canvas.getContext('2d'), width, height)
  const right = width - bleed
  const mid = height >> 1
  let top = mid
  while (top > 0 && isRowSolid(alpha, width, top - 1, bleed, right)) top--
  let bottom = mid
  while (bottom < height && isRowSolid(alpha, width, bottom, bleed, right)) bottom++
  return { left: bleed, right, top, bottom }
}
function isRowSolid(alpha, w, y, x1, x2) {
  for (let x = x1; x < x2; x++) {
    if (alpha[y * w + x] < PAR_ALPHA_OPAQUE) return false
  }
  return true
}
//
// Top row of the fully opaque run touching the canvas bottom in [x0, x1);
// h when the bottom row itself has a see-through pixel.
//
function columnSolidTop(alpha, w, h, x0, x1) {
  for (let y = h - 1; y >= 0; y--) {
    const row = y * w
    for (let x = x0; x < x1; x++) {
      if (alpha[row + x] < PAR_ALPHA_OPAQUE) return y + 1
    }
  }
  return 0
}
//
// The soil is there up to the hills' line only, and over the lake not even that far.
//
function cutEarthToGround(ctx) {
  Topsoil.paint(ctx, { x1: forestLakeOpenEndX(), x2: ForestCave.mouthLeftX(WORLD_W), lineAt: groundYAt })
  Topsoil.paint(ctx, { x1: ForestCave.rockX(WORLD_W), x2: WORLD_W, lineAt: groundYAt })
  cutEarthOverHills(ctx, LEFT_MARGIN, LEFT_MARGIN + GAME_W)
  cutEarthOverLake(ctx)
}
function cutEarthOverHills(ctx, x1, x2) {
  for (let x = Math.floor(x1); x < x2; x++) ctx.clearRect(x, PAR_STATIC_WORLD_Y, 1, groundYAt(x) - PAR_STATIC_WORLD_Y)
}
//
// Over the lake's open water (from the island's shore to where it ends at
// the right bank) the earth band starts under the water's opaque skin — in
// the shallows on their bed —, not on the ground line: no strip of soil
// shows between the water and what stands behind the lake, nor over a
// wave's trough.
//
function cutEarthOverLake(ctx) {
  const depthAt = Lake.depthsFor(forestLakeCfg())
  const x2 = forestLakeOpenEndX()
  for (let x = Math.ceil(EyeFlower.islandShoreWorldX(LEFT_MARGIN, WATER_SURFACE_Y)); x < x2; x++) {
    ctx.clearRect(x, FLOOR_Y, 1, WATER_SURFACE_Y - FLOOR_Y + Math.min(Lake.LAKE_OPAQUE_SKIN_PX, depthAt(x)))
  }
}
//
// Where the lake's open water ends at its right bank: the lake's right end
// for everything on the level (the drowning band, what stands on the
// ground, the crawler's strip) — the ground starts there.
//
function forestLakeOpenEndX() {
  return Lake.openWaterEndXFor(forestLakeCfg())
}
//
// The lake's place and shape in the world (components/lake.js).
//
function forestLakeCfg() {
  return {
    x1: LEFT_MARGIN,
    x2Core: forestLakeWaterX2(),
    surfaceY: WATER_SURFACE_Y,
    floorY: FLOOR_Y,
    spriteKey: LAKE_SPRITE_KEY,
    waterStartX: EyeFlower.islandShoreWorldX(LEFT_MARGIN, WATER_SURFACE_Y),
    bankRun: LAKE_BANK_RUN_PX
  }
}
//
// The lake's water core ends this far right in the world (its shore bake
// runs on past it).
//
function forestLakeWaterX2() {
  return LEFT_TREE_FOOT.x - LAKE_SHORE_ANCHOR_FROM_TRUNK + LAKE_WATER_PAST_ANCHOR - WATER_RIGHT_TRIM
}
//
// The earth band's stones that stand in front of the stalk-eyes' roots,
// found as the band is painted, once per live Kaplay instance.
//
const soilFrontsByK = new WeakMap()
//
// The earth band painted for this k, till it is merged with what lies in it (mergeForestEarth).
//
const earthBandByK = new WeakMap()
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
const FOREST_EAR_TREE_RIGHT_CAVE_MARGIN = 70
const FOREST_EAR_TREE_RIGHT_SPREAD = 60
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
function buildForestChainBuoySpot(x, rng, opts = null) {
  return {
    x,
    groundY: groundYAt(x),
    prizeEye: Boolean(opts?.prizeEye),
    ownRoot: Boolean(opts?.ownRoot),
    chainTrampRole: opts?.chainTrampRole ?? null,
    seed: opts?.seed ?? rng() * Math.PI * 2,
    segmentCount: opts?.segmentCount ?? 5 + Math.floor(rng() * 4),
    segmentLen: opts?.segmentLen ?? 22 + rng() * 10,
    segmentWidth: opts?.segmentWidth ?? 3.85 + rng() * 0.55,
    swayAmp: opts?.swayAmp ?? 0.09 + rng() * 0.12,
    swaySpeed: opts?.swaySpeed ?? 0.75 + rng() * 0.65,
    swayLag: opts?.swayLag ?? 0.35 + rng() * 0.35
  }
}
//
// Where the stalk-eyes' roots may run under the ground: east of the lake,
// short of the cave's mouth by as much as the eyes keep off it.
//
function forestChainBuoyRootSpan(lakeX2) {
  return { x1: lakeX2, x2: getCrackZone(WORLD_W).x1 - FOREST_CAVE_DECOR_CLEAR }
}
function tryAddForestChainBuoySpot(spots, x, lakeX1, lakeX2, eastX1, cave, woodBands, earTreeSpots, trampX, branchTrampX, rng) {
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
  spots.push(buildForestChainBuoySpot(x, rng))
  return true
}
function buildForestChainBuoySpots(lakeX1, lakeX2, woodBands, earTreeSpots, trampX, branchTrampX, rng) {
  const spots = []
  const eastX1 = forestEastGroundStartX()
  const cave = getCrackZone(WORLD_W)
  const target = FOREST_CHAIN_BUOY_COUNT_MIN +
    Math.floor(rng() * (FOREST_CHAIN_BUOY_COUNT_MAX - FOREST_CHAIN_BUOY_COUNT_MIN + 1))
  const sideXs = []
  for (const band of woodBands ?? []) {
    const jitter = () => rng() * FOREST_CHAIN_BUOY_PLATFORM_SIDE_JITTER
    sideXs.push(band.x1 - FOREST_CHAIN_BUOY_PLATFORM_SIDE_MIN - jitter())
    sideXs.push(band.x2 + FOREST_CHAIN_BUOY_PLATFORM_SIDE_MIN + jitter())
  }
  for (let i = sideXs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = sideXs[i]
    sideXs[i] = sideXs[j]
    sideXs[j] = tmp
  }
  for (const x of sideXs) {
    if (spots.length >= target) break
    tryAddForestChainBuoySpot(spots, x, lakeX1, lakeX2, eastX1, cave, woodBands, earTreeSpots, trampX, branchTrampX, rng)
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
    const x = fillX1 + rng() * (fillX2 - fillX1)
    tryAddForestChainBuoySpot(spots, x, lakeX1, lakeX2, eastX1, cave, woodBands, earTreeSpots, trampX, branchTrampX, rng)
  }
  addForestPrizeEyeSpot(spots, trampX, rng)
  addForestBackEyeSpot(spots, rng)
  addForestChainTrampEyes(spots, trampX, rng)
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
    branchTrampX,
    rng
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
function addForestChainTrampEyes(spots, trampX, rng) {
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
    spots.push(buildForestChainBuoySpot(x, rng, {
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
  const layout = ShoreTree.buildForestShoreTreeLayout(spots, groundYAt)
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
  branchTrampX,
  rng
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
        branchTrampX,
        rng
      )) {
        eastCount += 1
        break
      }
      x += (rng() - 0.5) * FOREST_CHAIN_BUOY_MIN_GAP * 0.45
    }
  }
}
//
// The tall prize stalk-eye just east of the right mushroom — only a mushroom
// bounce reaches its cap; past it there is only the short one behind the anthill
// (every random buoy east of it is dropped).
//
function forestPrizeEyeX(trampX) {
  return trampX + FOREST_PRIZE_EYE_OFFSET_X
}
function addForestPrizeEyeSpot(spots, trampX, rng) {
  const prizeX = forestPrizeEyeX(trampX)
  for (let i = spots.length - 1; i >= 0; i--) {
    spots[i].x > prizeX - FOREST_CHAIN_BUOY_MIN_GAP && spots.splice(i, 1)
  }
  spots.push(buildForestChainBuoySpot(prizeX, rng, {
    prizeEye: true,
    chainTrampRole: ChainEyeTramp.CHAIN_EYE_ROLE_PRIZE,
    segmentCount: FOREST_PRIZE_EYE_SEGMENTS,
    segmentLen: FOREST_PRIZE_EYE_SEGMENT_LEN,
    segmentWidth: FOREST_PRIZE_EYE_SEGMENT_WIDTH,
    swayAmp: FOREST_PRIZE_EYE_SWAY_AMP,
    swaySpeed: FOREST_PRIZE_EYE_SWAY_SPEED,
    swayLag: FOREST_PRIZE_EYE_SWAY_LAG,
    seed: FOREST_PRIZE_EYE_SEED
  }))
}
function addForestBackEyeSpot(spots, rng) {
  spots.push(buildForestChainBuoySpot(anthillX() + FOREST_BACK_EYE_FROM_ANTHILL, rng, {
    ownRoot: true,
    chainTrampRole: ChainEyeTramp.CHAIN_EYE_ROLE_BACK,
    segmentCount: FOREST_BACK_EYE_SEGMENTS,
    segmentLen: FOREST_BACK_EYE_SEGMENT_LEN,
    segmentWidth: FOREST_PRIZE_EYE_SEGMENT_WIDTH,
    swayAmp: FOREST_PRIZE_EYE_SWAY_AMP,
    swaySpeed: FOREST_PRIZE_EYE_SWAY_SPEED,
    swayLag: FOREST_PRIZE_EYE_SWAY_LAG,
    seed: FOREST_BACK_EYE_SEED
  }))
}
//
// Ear-tree decor spots — two trees clustered on the east ground.
//
function forestShoreTreeTrunkXFromTramp(trampX) {
  if (trampX == null) return null
  const layout = forestChainTrampLayout(trampX)
  const shoreLayout = ShoreTree.buildForestShoreTreeLayout([
    buildForestChainBuoySpot(layout.firstX, LayoutRandom.create('shoreTree'), {
      chainTrampRole: ChainEyeTramp.CHAIN_EYE_ROLE_FIRST,
      segmentCount: FOREST_CHAIN_TRAMP_FIRST_SEGMENTS,
      segmentLen: FOREST_CHAIN_TRAMP_SEGMENT_LEN
    })
  ], groundYAt)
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
  return forestStalkEyeXs(trampX).some(eyeX => Math.abs(x - eyeX) < FOREST_EAR_TREE_STALK_EYE_CLEAR_HALF)
}
//
// Where the stalk-eyes that always stand in the same place stand, left to right.
//
function forestStalkEyeXs(trampX) {
  const { firstX, secondX } = forestChainTrampLayout(trampX)
  return [firstX, secondX, forestPrizeEyeX(trampX), anthillX() + FOREST_BACK_EYE_FROM_ANTHILL]
}
function tryAddForestEarTreeSpot(spots, x, branchTrampX, trampX, shoreTrunkX) {
  if (!forestEarTreeSpotXAllowed(spots, x, branchTrampX, trampX, shoreTrunkX)) return false
  spots.push({ x, groundY: groundYAt(x) })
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
function buildForestEarTreeSpots(layoutCfg, rng) {
  const branchTrampX = layoutCfg?.branchTrampX ??
    TREE_X + TRUNK_EXCLUDE_HALF + BRANCH_TRAMP_OFFSET_X
  const trampX = layoutCfg?.trampX ?? null
  const shoreTrunkX = forestShoreTreeTrunkXFromTramp(trampX)
  const cave = getCrackZone(WORLD_W)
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
  // by the cave, within FOREST_EAR_TREE_RIGHT_SPREAD px of the last it may
  // stand at: open ground lies between the two.
  //
  const leftOfTramp = trampX == null ? [] : freeForestEarTreeXs(spots, rightXMin, Math.min(rightXMax, trampX), branchTrampX, trampX, shoreTrunkX)
  leftOfTramp.length && tryAddForestEarTreeSpot(spots, leftOfTramp[leftOfTramp.length - 1], branchTrampX, trampX, shoreTrunkX)
  const rightOfTramp = trampX == null ? [] : freeForestEarTreeXs(spots, Math.max(rightXMin, trampX, rightXMax - FOREST_EAR_TREE_RIGHT_SPREAD), rightXMax, branchTrampX, trampX, shoreTrunkX)
  rightOfTramp.length && tryAddForestEarTreeSpot(spots, rightOfTramp[Math.floor(rng() * rightOfTramp.length)], branchTrampX, trampX, shoreTrunkX)
  let attempts = 0
  while (spots.length < FOREST_EAR_TREE_RIGHT_COUNT && attempts < 80) {
    attempts += 1
    if (rightXMax <= rightXMin + minSpan) break
    const x = rightXMin + rng() * (rightXMax - rightXMin)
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
    const x = free[Math.floor(rng() * free.length)]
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
// What winks at the hero (halo.js) is heard, from where it is.
//
function playForestWink({ sound }, x, y) {
  Sound.playWink(sound, Sound.heard(sound, x, y, WINK_HEAR), x)
}
//
// Plays ground/wood land SFX a few pixels before isGrounded flips — Kaplay
// collision often lags the visible foot plant by a frame.
//
function maybePlayForestEarlyLandSfx(inst, char, hero, footY, grounded) {
  if (grounded) {
    inst._forestEarlyLandSfxDone = false
    return
  }
  if (inst._forestEarlyLandSfxDone) return
  const vy = char.vel?.y ?? 0
  if (vy < 52) return
  if (landsOnWoodSoon(inst, char, vy)) {
    inst._forestEarlyLandSfxDone = true
    playForestWoodLand(inst)
    return
  }
  if (!hero.wasJumping || (hero.landFxCooldown ?? 0) > 0) return
  const onBranch = isHeroOnStartBranch(inst, char)
  const groundY = groundYAt(char.pos.x)
  const nearGround = footY >= groundY - FOREST_EARLY_LAND_FOOT_ABOVE && footY <= groundY + 8
  if (!onBranch && nearGround && !isInWaterZone(inst, char.pos.x, footY)) {
    inst._forestEarlyLandSfxDone = true
    hero.landFxCooldown = 0.2
    inst.sound._forestSurface = 'ground'
    Sound.playStepSound(inst.sound, 'lesson-forest.0')
  }
}
//
// True when the falling hero's feet are to touch a wooden perch within WOOD_HEARD_AFTER s.
//
function landsOnWoodSoon(inst, char, vy) {
  const feet = char.pos.y + SURFACE_DETECT_Y - LOG_SNAP_EMBED
  const down = vy * WOOD_HEARD_AFTER
  return [inst.branchPlatSegs?.plats[0], inst.shoreBranchPlatSegs?.plats[0], ...inst.stumps.map(({ plats }) => plats[0]), inst.shoreFallTwigs?.ridePlat]
    .some(plat => plat && isUnderFeet(plat, char.pos.x, feet, down))
}
//
// True when a perch's top is at the feet or no more than `down` px under them.
//
function isUnderFeet({ pos, width, anchor }, x, feet, down) {
  const left = anchor === 'top' ? pos.x - width / 2 : pos.x
  return x >= left && x <= left + width && pos.y >= feet && pos.y - feet <= down
}
//
// The knock of a landing on a wooden perch, once per landing (see
// WOOD_LAND_MIN_GAP); the hero's own land FX is held off after it.
//
function playForestWoodLand(inst) {
  const now = inst.k.time()
  inst.expectBranchWoodLandSound = false
  if (now - inst.woodLandAt < WOOD_LAND_MIN_GAP) return
  inst.woodLandAt = now
  inst.heroInst && (inst.heroInst.landFxCooldown = WOOD_LAND_FX_COOLDOWN)
  inst.sound._forestSurface = 'wood'
  Sound.playLandSound(inst.sound, 'lesson-forest.0')
}
//
// True when the hero is on a wooden perch: a tree's horizontal branch (the
// start tree's, the shore tree's), a stump's cut or the stick on the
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
// True when the hero stands on a stump's cut.
//
function isHeroOnStump(inst, char) {
  const cur = char.curPlatform?.()
  return Boolean(cur) && inst.stumps.some(({ plats }) => plats.includes(cur))
}
//
// True while the hero is on a stump or hopping over it: its cut is out of
// the centipede's sight.
//
function isHeroOverStump({ stumps }, heroX, heroFootY) {
  return stumps.some(stump => isOverStump(stump, heroX, heroFootY))
}
function isOverStump({ surface }, heroX, heroFootY) {
  return heroX >= surface.x1 - STUMP_HIDE_PAD && heroX <= surface.x2 + STUMP_HIDE_PAD && heroFootY <= surface.y + STUMP_HIDE_PAD
}
//
// The hero as the runner birds see him: not at all while he is on the right stump, so they run past him into the centipede's cave.
//
function heroForRunners(inst) {
  const pos = isForestHeroUnseen(inst) ? null : inst.heroInst?.character?.pos ?? null
  const right = pos && inst.stumps.find(({ look }) => look === Stump.LOOK.RIGHT)
  return right && isOverStump(right, pos.x, pos.y + SURFACE_DETECT_Y) ? null : pos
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
  if (!hero.sfx) return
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
  // The main floor ends at the open cave's mouth.
  //
  const floorW = ForestCave.mouthLeftX(WORLD_W) - LEFT_MARGIN
  const floor = k.add([
    k.rect(floorW, FLOOR_PHYS_H),
    k.pos(LEFT_MARGIN, HERO_FLOOR_Y),
    k.anchor('topleft'),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName
  ])
  return { floor, walls }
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
  ;[PAR_LAYER_MID, PAR_LAYER_NEAR].forEach(layer => Object.assign(layer, { worldY: parTreeRowWorldY(), worldH: parTreeRowWorldH() }))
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
    sound._forestSurface = 'ground'
  })
}
//
// Marks wood surface on hero contact so landing/step sounds fire in the same frame.
//
function tagWoodPlatform(platform, sound) {
  platform.onCollide('player', () => {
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
function createForestRocks(k, decorAtlas, bounds, appleSpan, groundLine, relief) {
  let plans = groundStonePlansByK.get(k)
  if (!plans) {
    plans = planForestRocks(bounds, appleSpan)
    groundStonePlansByK.set(k, plans)
  }
  const stones = []
  plans.forEach(plan => stones.push(placeGroundStone(k, plan, decorAtlas, groundLine, relief, stones)))
  return stones
}
//
// Where the stones lie and their baked pictures, chosen and baked once per
// live k: a scene restart lays the same stones again instead of baking
// them all over in one frame.
//
function planForestRocks(bounds, appleSpan) {
  const plans = []
  const stones = forestGroundStones()
  const rng = LayoutRandom.create('stones')
  if (!stones.length) return plans
  const step = (bounds.maxX - bounds.minX) / GROUND_STONE_COUNT
  let round = []
  for (let i = 0; i < GROUND_STONE_COUNT; i++) {
    round.length || (round = shuffledCopy(stones, rng))
    const x = bounds.minX + step * (i + rng())
    const front = i % GROUND_STONE_FRONT_EVERY === GROUND_STONE_FRONT_EVERY - 1
    const plan = isCrackDecorExcluded(x, WORLD_W) ? null : planGroundStone(x, round.pop(), bounds, front, appleSpan, rng)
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
  const rng = LayoutRandom.create('pebbles')
  if (!stones.length) return plans
  const step = (bounds.maxX - bounds.minX) / GROUND_PEBBLE_COUNT
  let round = []
  for (let i = 0; i < GROUND_PEBBLE_COUNT; i++) {
    round.length || (round = shuffledCopy(stones, rng))
    const x = bounds.minX + step * (i + rng())
    const plan = isCrackDecorExcluded(x, WORLD_W) ? null : planGroundPebble(x, round.pop(), bounds, appleSpan, rng)
    plan && plans.push(plan)
  }
  return plans
}
//
// One pebble: a bare stone baked at a random height under the hero's leg.
//
function planGroundPebble(x, stone, bounds, appleSpan, rng) {
  const height = GROUND_PEBBLE_H_MIN + rng() * GROUND_PEBBLE_H_RANGE
  const sizeMul = height / (stone.canvas.height * forestGroundStoneScale())
  const canvas = bakeForestGroundStone(stone, rng, x * 3 | 0, sizeMul)
  return placeGroundStonePlan(canvas, x, bounds, false, appleSpan, GROUND_PEBBLE_SINK + rng() * GROUND_PEBBLE_SINK_RANGE)
}
//
// One ground stone standing on the ground line, sunk a little into it,
// wholly inside the strip, behind the hero or (front) smaller and in front
// of him, but before no stalk-eye. Null for a big stone that would lie on the apple's strip, and for
// any stone on the water flower's clear span.
//
function planGroundStone(x, stone, bounds, front, appleSpan, rng) {
  const canvas = bakeForestGroundStone(stone, rng, x * 3 | 0, front ? GROUND_STONE_FRONT_SIZE : 1)
  const sink = GROUND_STONE_SINK + rng() * GROUND_STONE_SINK_RANGE + (front ? GROUND_STONE_FRONT_SINK : 0)
  //
  // One in front of him is let down till its underside is all in the ground:
  // his feet showed under the ones that taper to a side
  //
  const seat = front ? Math.max(sink, StoneSeat.sinkFor(canvas, canvas.height, () => canvas.height)) : sink
  return placeGroundStonePlan(canvas, x, bounds, front, appleSpan, seat)
}
//
// Where the right mushroom trampoline and the anthill by it stand.
//
function rightTrampX() {
  return TREE_X + RIGHT_PLAT_OFFSET_X + RIGHT_ZONE_SHIFT_X + LOG_W + TRAMP_OFFSET_FROM_L_PLAT
}
function anthillX() {
  return rightTrampX() + ANTHILL_FROM_TRAMP
}
function anthillClearSpan() {
  const { x1, x2 } = Anthill.clearSpan(anthillX())
  return { x1: x1 - ANTHILL_CLEAR_PAD, x2: x2 + ANTHILL_CLEAR_PAD }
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
  if (stumpXs().some(stumpX => Math.abs(worldX - stumpX) < STUMP_CLEAR_HALF + half) && canvas.width >= GROUND_STONE_SMALL_W) return null
  if ([...LEFT_TREE_CLEAR_SPANS, anthillClearSpan()].some(span => worldX + half >= span.x1 && worldX - half <= span.x2)) return null
  if ((front || canvas.width < GROUND_STONE_SMALL_W) && forestStalkEyeXs(rightTrampX()).some(eyeX => Math.abs(worldX - eyeX) < STALK_EYE_LEAVES_HALF + half)) return null
  return {
    canvas,
    front,
    worldX,
    sink
  }
}
//
// A planned stone in the shared decor atlas (a copy of its picture, bent to the hill: the
// atlas build clears what it is given), off the draw list until its ground
// strip opens. The ground line runs along its foot: he walks before it; only over a small one no taller
// than his leg it goes up. A low one lies behind him even when planned in front.
//
function placeGroundStone(k, plan, decorAtlas, groundLine, relief, before) {
  const { front } = plan
  const { canvas, x: posX, y: posY } = GroundRelief.lay(relief, plan.canvas, plan.worldX, plan.sink, FLOOR_Y)
  const low = ForestGroundLine.isLowPiece(groundLine, canvas, posX, posY)
  const z = front && !low ? GROUND_STONE_FRONT_Z : GROUND_STONE_Z
  const obj = {
    pos: { x: posX, y: PLATFORM_HIDE_Y },
    z,
    hidden: true,
    opacity: 1,
    color: k.rgb(255, 255, 255),
    angle: 0,
    anchor: 'topleft',
    _baked: decorAtlas.register(canvas),
    _homeX: posX,
    _homeY: posY,
    _decorWorldX: plan.worldX,
    _cullX1: posX,
    _cullX2: posX + canvas.width,
    exists() {
      return true
    },
    moveTo(nx, ny) {
      this.pos.x = nx
      this.pos.y = ny
    }
  }
  const lay = low && canvas.width < GROUND_STONE_SMALL_W ? ForestGroundLine.addPiece : ForestGroundLine.addCover
  lay(groundLine, canvas, posX, posY, z, obj)
  layOverStones(before, z, canvas, posX, posY)
  obj._antEdge = AntPlace.edgeOf(AntPlace.stoneLine(canvas, posX, posY, groundYAt(plan.worldX)))
  return obj
}
//
// Hides the ants of the stones placed before where this picture, drawn later on the same layer, covers them.
//
function layOverStones(stones, z, canvas, left, top) {
  AntPlace.layOver(stones.filter(stone => stone.z === z).map(stone => stone._antEdge), canvas, left, top)
}
//
// Two batched draw layers (GROUND_STONE_Z behind the hero, GROUND_STONE_FRONT_Z before him) for all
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
//
// How much higher the centipede carries its body with the stick on its back.
//
function forestPredatorCarryLift(levelInst) {
  const mounted = levelInst.shoreFallTwigs?.twigs?.some(twig => twig.phase === 'predatorMount')
  return mounted ? PREDATOR_STICK_EXTRA_LIFT : 0
}
//
// Mushrooms — value 5, excluded from water zone and from the lake's right
// bank MUSHROOM_SHORE_CLEAR px on from the water (its lip over the water:
// a mushroom there stood on the lake's very edge).
//
function createForestMushrooms(k, waterX1, waterX2, trampX, branchTrampX, decorAtlas, groundLine, relief, rockObjs) {
  const objs = []
  //
  // The same run at every entry, so a restart lays the same mushrooms and their shared atlas is reused
  // (see createCanvasAtlasBuilder).
  //
  const rng = LayoutRandom.create('mushrooms')
  const left = LEFT_MARGIN + 60
  //
  // Decor mushrooms stay left of the cave mouth (never above the entrance)
  //
  const right = getCrackZone(WORLD_W).x1 - 88
  //
  // A random X is rejected while it falls inside the water band OR inside
  // the keep-out band around the trampoline mushroom (nothing may cover it).
  //
  const isBadSpot = (x) => (x >= waterX1 && x <= waterX2 + MUSHROOM_SHORE_CLEAR) ||
    Math.abs(x - trampX) <= TRAMP_MUSHROOM_CLEAR_HALF ||
    Math.abs(x - branchTrampX) <= TRAMP_MUSHROOM_CLEAR_HALF ||
    stumpXs().some(stumpX => Math.abs(x - stumpX) <= STUMP_CLEAR_HALF) ||
    [...LEFT_TREE_CLEAR_SPANS, anthillClearSpan()].some(span => x >= span.x1 - MUSHROOM_FLOWER_CLEAR_PAD && x <= span.x2 + MUSHROOM_FLOWER_CLEAR_PAD) ||
    isCrackDecorExcluded(x, WORLD_W)
  for (let i = 0; i < MUSHROOM_COUNT; i++) {
    const size = MUSHROOM_PICTURE_H_MIN + rng() * MUSHROOM_PICTURE_H_RANGE
    const bounds = forestMushroomBounds(0, 0, size)
    const totalW = Math.ceil(bounds.x2 - bounds.x1)
    const totalH = Math.ceil(bounds.y2 - bounds.y1)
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
    const baseX = posX
    const baseY = FLOOR_Y + MUSHROOM_EXTRA_LOWER - Math.round(GroundRelief.riseAt(relief, posX))
    const halfW = totalW * 0.5
    const obj = {
      pos: { x: baseX, y: PLATFORM_HIDE_Y },
      z: MUSHROOM_Z,
      hidden: true,
      opacity: 1,
      color: k.rgb(255, 255, 255),
      angle: 0,
      anchor: 'bot',
      _baked: baked,
      _decorWorldX: posX,
      _homeX: baseX,
      _homeY: baseY,
      _cullX1: baseX - halfW - 6,
      _cullX2: baseX + halfW + 6,
      exists() {
        return true
      },
      moveTo(nx, ny) {
        this.pos.x = nx
        this.pos.y = ny
      }
    }
    //
    // The ground line runs along a mushroom's foot, never up over it
    //
    ForestGroundLine.addCover(groundLine, mushColorCanvas, baseX - totalW / 2, baseY - totalH, MUSHROOM_Z, obj)
    layOverStones(rockObjs, MUSHROOM_Z, mushColorCanvas, baseX - totalW / 2, baseY - totalH)
    objs.push(obj)
  }
  return objs
}
//
// Mushroom trampoline — a mushroom picture (opts.mushroom, one of
// TrampMushroom.TRAMP_MUSHROOM) with its cap TRAMP_CAP_TOP_H over its foot.
//
function createMushroomTrampoline(k, trampX, floorY, zones, opts = {}) {
  const mushroom = opts.mushroom ?? TrampMushroom.TRAMP_MUSHROOM.BRANCH
  const sprite = TrampMushroom.bake(k, mushroom, TrampMushroom.widthForCapHeight(mushroom, TRAMP_CAP_TOP_H))
  const state = {
    cooldown: 0,
    x: trampX,
    homeX: trampX,
    floorY,
    spring: TrampMushroom.createSpring()
  }
  const drawLayer = k.add([
    k.z(opts.drawZ ?? 6),
    {
      draw() {
        drawTrampoline(k, zones, state, sprite)
      }
    }
  ])
  return { state, sprite, drawLayer, homeZ: drawLayer.z }
}
//
// The mushroom picture standing on its foot, springing after a bounce.
//
function drawTrampoline(k, zones, state, sprite, paint = null) {
  if (!sprite) return
  if (zones.trampsHidden) return
  const view = forestCameraViewXRange(k, zones._sceneRef, TRAMP_CAP_W)
  if (view && (state.x < view.x1 || state.x > view.x2)) return
  const pos = state._posScratch ?? (state._posScratch = k.vec2(0, 0))
  const scaleVec = state._scaleScratch ?? (state._scaleScratch = k.vec2(1, 1))
  pos.x = state.x
  pos.y = state.floorY + TRAMP_SINK_Y
  scaleVec.x = (state.stir?.wide ?? 1) * state.spring.wide
  scaleVec.y = (state.stir?.tall ?? 1) * state.spring.tall
  k.drawSprite({
    sprite,
    pos,
    anchor: 'bot',
    scale: scaleVec,
    ...paint
  })
}
//
// Water — see-through fill bounded by the wave polygon, over the bed layer
// (murk, sandy bed, pebbles) and the swaying algae.
//
function createWater(k, zones) {
  const lake = Lake.create({ k, bedStones: forestLakeBedStones(), ...forestLakeCfg() })
  lake.x2Bake = lake.x1 + lake.bakeSpan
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
  k.add([
    k.z(LAKE_Z),
    {
      draw() {
        drawForestLakeFill(k, zones, lake)
      }
    }
  ])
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
// True while any part of the lake is on screen.
//
function isLakeLayerVisible(k, zones, lake) {
  return isLakeFillInCameraView(k, zones._sceneRef, lake.x1, lake.x2Bake)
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
  if (!inst.forestDrownHeroClipLock || inst.deathHandled || inst.drownSlide) return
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
// kicking with his legs.
//
function drawForestDrownHeroUnderwater(inst) {
  if (!inst.forestDrownHeroClipLock || inst.deathHandled) return
  const char = inst.heroInst?.character
  if (!char?.pos || !inst.zones._lake) return
  if (inst.drownSlide) {
    drawSlidingHero(inst)
    return
  }
  if (!inst.k.getSprite(drownSprite(inst))) return
  drawDrownHeroUnderWave(inst)
}
//
// The hero sliding down the lake's edge on his back, whole: what of him is
// under the water is seen through it, drawn over him.
//
function drawSlidingHero(inst) {
  const { k, heroInst, drownSlide } = inst
  inst.drownSlideLegs ??= Hero.createRunLegs(k)
  Hero.drawTurnedHero(k, inst.drownSlideLegs, {
    x: drownSlide.x + drownShakeX(inst),
    y: drownSlide.y,
    facing: drownSlide.dir,
    angle: drownSlide.angle,
    phase: k.time() * DROWN_KICKS,
    dart: heroInst.panicDir
  })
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
  const legs = { x, y: char.pos.y, kickAt: k.time(), flipX: char.flipX, opacity: char.opacity ?? 1 }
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
// Detects which surface the hero stands on (the anthill, higher than the ground, is earth too).
//
function detectForestSurface(inst) {
  const hero = inst.heroInst?.character
  if (!hero?.pos) return 'air'
  const grounded = hero.isGrounded?.() ?? false
  if (!grounded) return 'air'
  const x = hero.pos.x
  const footY = hero.pos.y + SURFACE_DETECT_Y
  if (LakeWade.isWading(inst.wade, x, footY)) return 'water'
  for (const s of inst.woodSurfaces) {
    if (x >= s.x1 - 8 && x <= s.x2 + 8 && footY >= s.y - 18 && footY <= s.y + s.h + 28) {
      return 'wood'
    }
  }
  if (isHeroOnForestWoodPerch(inst, hero)) return 'wood'
  if (EyeFlower.isOnIsland(inst.eyeFlower, x, footY)) return 'ground'
  if (footY >= groundYAt(x) - 30 || Anthill.isUpMound(inst.anthill, x)) return 'ground'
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
// LAKE_BANK_STAND_OVER px past the water's edge.
//
function isInWaterZone(inst, x, footY) {
  if (isOnForestLakeDryFooting(inst, x, footY)) return false
  return x >= inst.lakeX1 && x <= inst.lakeX2 - LAKE_BANK_STAND_OVER && footY >= FLOOR_Y - 40
}
//
// The same past the shallows he can wade in: where he drowns.
//
function isInDeepWater(inst, x, footY) {
  return x < inst.wade.deepX && isInWaterZone(inst, x, footY)
}
//
// The eye-flower island is the only dry footing inside the lake band.
//
function isOnForestLakeDryFooting(inst, x, footY) {
  return EyeFlower.isOnIsland(inst.eyeFlower, x, footY)
}
//
// The island and its plant are shown unless the layers panel hides them.
//
function isForestEyeFlowerVisible(inst) {
  return shows(inst, Layers.LAYER.EYE_FLOWER)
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
// Draws what is in sight of the level's earth ({strips, y}: its picture's strips, its world top).
//
function drawForestEarth(inst, earth) {
  if (!earth) return
  const { left, right } = visibleWorldXRange(inst)
  const view = inst._earthView ??= { left: 0, top: -Infinity, right: 0, bottom: Infinity }
  view.left = left
  view.right = right
  StripPage.onDraw(earth.strips, view, 0, earth.y)
}
//
// World Y from which the opaque near row hides everything behind it across
// the whole visible slice (deepest solid column top wins).
//
function parallaxNearOccluderWorldY(inst) {
  const layer = PAR_LAYER_NEAR
  const tops = nearSolidTopsByK.get(inst.k)
  if (!tops) return Infinity
  const drawX = ForestCamera.getParallaxDrawX(inst.camera, layer.speed, layer.bleed)
  const { left, right } = visibleWorldXRange(inst)
  const c0 = Math.max(0, Math.floor((left - drawX) / PAR_COLUMN_W))
  const c1 = Math.min(tops.length - 1, Math.floor((right - drawX) / PAR_COLUMN_W))
  if (c1 < c0) return Infinity
  let solid = 0
  for (let c = c0; c <= c1; c++) {
    solid = Math.max(solid, tops[c])
  }
  return layer.worldY + solid
}
//
// Draws what is in sight of one parallax layer; of those behind the
// near row nothing under the near row's solid top.
//
function drawParallaxLayer(inst, layer) {
  const row = parallaxRowsByK.get(inst.k)?.get(layer.color)
  if (!row) return
  const occluderY = layer === PAR_LAYER_NEAR ? Infinity : inst._parOccluderY ?? Infinity
  const drawX = ForestCamera.getParallaxDrawX(inst.camera, layer.speed, layer.bleed)
  const { left, right } = visibleWorldXRange(inst)
  const view = inst._parView ??= { left: 0, top: -Infinity, right: 0, bottom: 0 }
  view.left = left - drawX
  view.right = right - drawX
  view.bottom = occluderY - layer.worldY
  StripPage.onDraw(row, view, drawX, layer.worldY)
}
//
// Settled colour world: renders the sky and the far tree row into a
// half-resolution framebuffer (same camera, viewport scaled down) and blits
// it once over the whole screen. Nothing is drawn before this in the frame,
// and the framebuffer clears to the same backdrop as the screen, so the
// blit is equivalent to drawing those layers directly at a quarter of the
// fill cost. The middle row comes straight to the screen: the far row's birds fly between.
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
// Merges the earth band and the static decor under the ground line into one
// picture (forest-earth-merge.js), back to front in the order their z drew
// them: buoy stalks, left tree and stumps' roots, the bug's tunnel,
// bomb tree roots, shore tree roots. Decor over the open cave stays apart.
//
function mergeForestEarth(inst, leftTree) {
  const k = inst.k
  const pitSpan = ForestCave.hollowSpan(WORLD_W)
  //
  // The bomb trees' greens stand only once their sprites are baked, here.
  //
  const bombRoots = BombTree.undergroundLayers(inst.earTrees)
  const earth = EarthMerge.create({
    k,
    band: earthBandByK.get(k),
    bandY: PAR_STATIC_WORLD_Y,
    layers: [
      ...ChainBuoy.undergroundLayers(inst.chainBuoys),
      ...leftTreeRootLayers(leftTree),
      ...Stump.undergroundLayers(k, Stump.LOOK.LEFT, STUMP_X, groundYAt(STUMP_X)),
      ...Stump.undergroundLayers(k, Stump.LOOK.RIGHT, rightStumpX(), groundYAt(rightStumpX()), bombTreeRootBoxes(inst.earTrees)),
      ...AppleBug.undergroundLayers(inst.appleBug),
      ...bombRoots,
      ...shoreTreeRootLayers(inst)
    ],
    excludeSpans: [pitSpan]
  })
  EarthMerge.markMerged([inst.chainBuoys, inst.appleBug, inst.earTrees, inst.shoreTree], earth)
  //
  // What only the merged picture was made of is let go of: the plain
  // band and the stalk-eyes' roots are never drawn again.
  //
  letGoOfEarthBand(k)
  ChainBuoy.releaseRoots(inst.chainBuoys)
  return earth
}
function letGoOfEarthBand(k) {
  const band = earthBandByK.get(k)
  band && BakeCache.freeCanvas(band)
  earthBandByK.delete(k)
}
//
// Where the bomb trees' roots are, for the right stump's to keep off.
//
function bombTreeRootBoxes({ trees }) {
  return trees.flatMap(({ x, groundY }) => ROOTS_OFF_BOMB_TREE.map(box => ({ x1: x + box.x1, y1: groundY + box.y1, x2: x + box.x2, y2: groundY + box.y2 })))
}
//
// The tiny ants on the ground from the lake to the cave, on either side of the
// burrow, on the trees, the stumps, the stones that show, the plants, the grass and the
// anthill.
//
function createForestAnts(inst) {
  const { k, lakeX2, groundLine, shoreTree, stumps, earTrees, rockObjs, chainBuoys, waterFlower, anthill, plantSway, grass } = inst
  const caveX = ForestCave.mouthLeftX(WORLD_W)
  const stones = z => AntPlace.onStones(rockObjs.filter(stone => stone.z === z && stone._cullX2 < caveX).map(stone => stone._antEdge), z + FOREST_ANT_OVER, () => shows(inst, Layers.LAYER.STONES))
  const isTreeShown = () => shows(inst, Layers.LAYER.BIG_TREES)
  return Ants.create({
    k,
    grounds: [{ x1: lakeX2, x2: BUG_HOLE_CLEAR_SPAN.x1 }, { x1: BUG_HOLE_CLEAR_SPAN.x2, x2: caveX }],
    groundAt: x => ForestGroundLine.surfaceY(groundLine, x, groundYAt(x)),
    groundZ: FOREST_ANT_Z,
    carriedZ: ANT_ON_HERO_Z,
    count: FOREST_ANT_COUNT,
    places: [
      ...leftTreeAntPlaces(LEFT_TREE_FOOT, CFG.visual.zIndex.platforms - 2 + FOREST_ANT_OVER, 1, isTreeShown),
      ...(shoreTree ? ShoreTree.antPlaces({ x: shoreTree.x, y: shoreTree.groundY }, shoreTree.scale, FOREST_EAR_TREE_TRUNK_OVERLAY_Z + FOREST_ANT_OVER, isTreeShown) : []),
      ...(earTrees ? BombTree.antPlaces(earTrees, FOREST_EAR_TREE_Z + FOREST_ANT_OVER, () => shows(inst, Layers.LAYER.BOMB_TREES)) : []),
      ...stumps.flatMap(({ look, x, surface }) => Stump.antPlaces(look, surface, groundYAt(x), FOREST_STUMP_Z + FOREST_ANT_OVER)),
      ...stones(GROUND_STONE_Z),
      ...stones(GROUND_STONE_FRONT_Z),
      ...ChainBuoy.antPlaces(chainBuoys, FOREST_CHAIN_BUOY_Z + FOREST_ANT_OVER, () => shows(inst, Layers.LAYER.STALK_EYES)),
      WaterFlower.antPlace(waterFlower, WATER_FLOWER_Z + FOREST_ANT_OVER),
      ForestCave.antPlace(WORLD_W, FLOOR_Y, FOREST_HILL_Z + FOREST_ANT_OVER),
      ...AntPlace.onPlants(plantSway, FOREST_ANT_OVER),
      ...ForestGrass.antPlaces(grass, GRASS_Z + FOREST_ANT_OVER, () => shows(inst, Layers.LAYER.GRASS)),
      ...Anthill.antPlaces(anthill, FOREST_ANT_OVER)
    ]
  })
}
//
// The little birds of the trees, the level's own and those of the two nearer rows behind it. They
// live on whatever happens to the hero.
//
function createForestTreeBirds(inst) {
  const { k, shoreTree, earTrees, camera } = inst
  const isTreeShown = () => shows(inst, Layers.LAYER.BIG_TREES)
  const isBombTreeShown = () => shows(inst, Layers.LAYER.BOMB_TREES)
  const isBombTreeFree = index => isBombTreeShown() && !(showsBombs(inst) && inst.spikyTomatoes && SpikyTomato.isThere(inst.spikyTomatoes, index))
  const bigTrees = [leftTreePerches(LEFT_TREE_FOOT, isTreeShown), shoreTree ? ShoreTree.birdPerches(shoreTree, isTreeShown) : []]
  const bombTrees = earTrees ? BombTree.birdPerches(earTrees, isBombTreeFree) : []
  const trees = [...bigTrees, ...bombTrees, ForestCave.birdPerches(WORLD_W, FLOOR_Y)]
  const eyes = ChainBuoy.birdPerches(inst.chainBuoys, () => shows(inst, Layers.LAYER.STALK_EYES), (x, y) => Sound.playEyeWhistle(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.step), x))
  const { near, mid, far } = backdropTreesByK.get(k) ?? {}
  inst.treeBirds = TreeBirds.create({
    k,
    flies: inst.midges,
    apples: inst.treeApples && {
      ripe: () => (showsApples(inst) ? ripeForestTreeApples(inst) : []),
      onPeck: (apple, x, y, side) => onForestApplePeck(inst, apple, x, y, side)
    },
    onSing: (song, x, y, loud, dull) => Sound.playBirdSong(inst.sound, song, Sound.heard(inst.sound, x, y, CFG.audio.hear.song) * loud, dull, x),
    onFlap: (x, y, loud) => Sound.playBirdFlap(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.wings) * loud, x),
    onShed: (x, y, vx, vy, tint) => Feathers.shed(inst.feathers, x, y, vx, vy, tint),
    rows: [
      { trees: [...trees, ...eyes, ...BIRD_REFUGES], crowns: TreeBirds.crownsOver(trees), shift: () => 0 },
      backdropBirdRow(camera, PAR_LAYER_NEAR, near),
      backdropBirdRow(camera, PAR_LAYER_MID, mid),
      backdropBirdRow(camera, PAR_LAYER_FAR, far)
    ]
  })
  inst.headBird = inst.treeBirds && HeadBird.create(inst.treeBirds)
  const groundAt = x => dustGroundAt(inst, x) ?? lakeSurfaceWorldYAt(inst, x)
  inst.feathers = Feathers.create({ k, groundAt })
  inst.peckCrumbs = inst.treeApples && AppleCrumb.create({ k, piece: forestFruitPiece(k, inst.treeApples.picture), groundAt })
  inst.fallingLeaves = FallingLeaves.create({
    k,
    groundAt,
    trees: [...bigTrees.map((spots, i) => ({ spots, kinds: BIG_TREE_LEAVES[i] })), ...bombTrees.map(spots => ({ spots: spots.map(({ x, y }) => ({ x, y, isShown: isBombTreeShown })), kinds: BOMB_TREE_LEAVES }))]
  })
  k.add([k.z(FALLING_LEAF_Z), {
    update: () => FallingLeaves.onUpdate(inst.fallingLeaves, forestCameraViewXRange(k, inst, 0), k.dt()),
    draw: () => FallingLeaves.onDraw(inst.fallingLeaves, forestCameraViewXRange(k, inst, 0))
  }])
  k.add([k.z(FEATHER_LIES_Z), { draw: () => Feathers.onDraw(inst.feathers, true, forestCameraViewXRange(k, inst, 0)) }])
  k.add([k.z(TREE_BIRD_Z), {
    update: () => updateForestTreeBirds(inst, k.dt()),
    draw: () => drawForestTreeBirds(inst, forestCameraViewXRange(k, inst, 0))
  }])
}
function updateForestTreeBirds(inst, dt) {
  const dangers = forestDangers(inst)
  inst.headBird && HeadBird.onUpdate(inst.headBird, heroForHeadBird(inst), dt, dangers, inst.heroInst?.character?.pos ?? null)
  TreeBirds.onUpdate(inst.treeBirds, dt, dangers)
  Feathers.isAny(inst.feathers) && tellForestFeathers(inst)
  Feathers.onUpdate(inst.feathers, dt)
  inst.peckCrumbs && AppleCrumb.onUpdate(inst.peckCrumbs, dt)
}
//
// A bird of the trees pecks an apple: a crumb or two of it fall, and by and by the apple itself.
//
function onForestApplePeck(inst, apple, x, y, side) {
  Sound.playBugChew(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.step) * APPLE_PECK.loud, x)
  AppleCrumb.spill(inst.peckCrumbs, x, y, 0, APPLE_PECK.crumbs)
  peckForestTreeApple(inst, apple, side)
}
//
// Who goes by the feathers that come down: the hero, the birds of the trees and on the ground, the apple bug, Valera, the centipede.
//
function tellForestFeathers(inst) {
  const { feathers, treeBirds, runners, appleBug, valera, predator, heroInst } = inst
  const pos = isForestHeroUnseen(inst) ? null : heroInst?.character?.pos
  tellFeathersOf(feathers, FEATHER_BODY.hero, pos?.x, pos?.y + SURFACE_DETECT_Y, Boolean(pos))
  TreeBirds.tellSeen(treeBirds, (_, x, y) => tellFeathersOf(feathers, FEATHER_BODY.bird, x, y, true))
  runners?.birds.forEach(({ pose }) => tellFeathersOf(feathers, FEATHER_BODY.runner, pose.x, pose.y, !runners.hidden))
  tellFeathersOf(feathers, FEATHER_BODY.bug, appleBug?.x, groundYAt(appleBug?.x ?? 0), AppleBug.isOnSurface(appleBug) && shows(inst, Layers.LAYER.APPLE_BUG))
  const isValera = Boolean(valera?.isVisible())
  tellFeathersOf(feathers, FEATHER_BODY.valera, valera?.pose.x * valera?.scale, valera?.pose.y * valera?.scale, isValera)
  predator?.segments.forEach(seg => tellFeathersOf(feathers, FEATHER_BODY.segment, seg.x, seg.y, !predator.obj.hidden))
}
function tellFeathersOf(feathers, { rx, ry, up }, x, y, isThere) {
  Feathers.addBody(feathers, isThere ? x : 0, isThere ? y - up : 0, isThere ? rx : 0, ry)
}
function drawForestTreeBirds(inst, view) {
  inst.peckCrumbs && AppleCrumb.onDraw(inst.peckCrumbs)
  Feathers.onDraw(inst.feathers, false, view)
  TreeBirds.onDraw(inst.treeBirds, BIRD_ROW.LEVEL, view)
}
//
// The hero while a bird may sit down on his head: he stands still in the open, thinks or dreams of nothing, and nothing
// crawls on him, shakes him or is after him.
//
function heroForHeadBird(inst) {
  const { heroInst: hero, camera, flowerGrab, startBubble, antTickle, antSwarm, shoreFallTwigs } = inst
  const char = hero?.character
  if (!char?.exists?.() || !camera || inst.deathHandled || inst.drowning || inst.touchDeathHandled || FlowerGrab.isActive(flowerGrab) || StartBubble.isActive(startBubble)) return null
  if (hero.dreams || Hero.isShaking(hero) || AntTickle.isOn(antTickle) || AntSwarm.isOut(antSwarm) || HorizFallTwig.rideWay(shoreFallTwigs, char)) return null
  const footY = char.pos.y + SURFACE_DETECT_Y
  return isInWaterZone(inst, char.pos.x, footY) || isHeroInsideForestPitCave(char.pos.x, footY) ? null : standingForestHero(inst, hero, char)
}
//
// The birds that run about the ground between the lake and the cave.
//
function createForestRunners(inst, groundLine) {
  const { k, lakeX2, ants } = inst
  inst.runners = RunnerBirds.create({
    k,
    x1: lakeX2 + RUNNER_LAKE_GAP,
    x2: ForestCave.mouthLeftX(WORLD_W) - RUNNER_MOUTH_GAP,
    gaps: [BUG_HOLE_CLEAR_SPAN],
    groundAt: x => (x > inst.den.mouthX ? ForestCave.floorAt(inst.pit, x) : ForestGroundLine.surfaceY(groundLine, x, groundYAt(x), 0)),
    ants,
    food: {
      find: () => (showsApples(inst) ? forestFruitDown(inst) : null),
      findInDen: () => (showsApples(inst) ? forestAppleInDen(inst) : null),
      finish: fruit => finishForestFruit(inst, fruit),
      onPeck: x => Sound.playBugChew(inst.sound, Sound.heard(inst.sound, x, FLOOR_Y, CFG.audio.hear.step), x),
      piece: forestFruitPiece(k, inst.treeApples.picture)
    },
    moundX: anthillX(),
    den: {
      mouthX: inst.den.mouthX,
      isClear: () => !DenCentipede.isOnGround(inst.den) && !DenCentipede.wantsApple(inst.den),
      goneTo: () => DenCentipede.goneTo(inst.den),
      isQuiet: () => (DenCentipede.isLying(inst.den) || DenCentipede.goneTo(inst.den) !== null) && !ValeraCine.isCameraAway(inst.valeraCine),
      isAstir: () => DenCentipede.isAstir(inst.den),
      wake: bird => DenCentipede.wake(inst.den, bird),
      shoo: () => DenCentipede.shoo(inst.den),
      chaser: () => DenCentipede.chaserOf(inst.den)
    },
    stones: inst.rockObjs.filter(stone => stone.z === GROUND_STONE_Z && stone._antEdge).map(stone => ({ edge: stone._antEdge, isShown: () => !stone.hidden })),
    onStep: (x, y, run) => Sound.playBirdStep(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.step), run, x),
    onKick: (x, y, share) => ForestFootParticles.spawnLanding(inst.footParticles, x, y, SOIL_DUST, at => dustGroundAt(inst, at), share * RUNNER_DUST, RUNNER_Z + FOOT_DUST_OVER_HERO)
  })
  k.add([k.z(RUNNER_Z), {
    update: () => RunnerBirds.onUpdate(inst.runners, k.dt(), forestDangers(inst), heroForRunners(inst), inst.valera, inst.dangers.bug, isForestHeroUp(inst)),
    draw: () => RunnerBirds.onDraw(inst.runners, forestCameraViewXRange(k, inst, 0))
  }])
}
//
// Whether the hero is off the ground: on wood, or bouncing on a mushroom or a stalk-eye, till he stands on the ground again; a mere jump is not it.
//
function isForestHeroUp(inst) {
  const char = inst.heroInst?.character
  if (!char?.pos || isForestHeroUnseen(inst)) return inst.isHeroUp = false
  if (inst.trampBounceAir || inst.branchTrampBounceAir || inst.chainEyeBounceAir || isHeroOnForestWoodPerch(inst, char)) inst.isHeroUp = true
  else if (char.isGrounded?.()) inst.isHeroUp = false
  return inst.isHeroUp
}
//
// A row's trees whose perches the camera ever comes to.
//
function backdropBirdRow(camera, { speed, bleed }, stood) {
  const x2 = parallaxLayerW(speed, bleed) - bleed * 2
  const trees = (stood?.perches ?? []).map(tree => tree.filter(({ x }) => x > LEFT_MARGIN && x < x2))
  return { trees, crowns: stood?.crowns ?? [], shift: () => ForestCamera.getParallaxDrawX(camera, speed) }
}
//
// All the birds are afraid of now (forest-dangers.js): whoever is not hidden in the layers panel. The centipede
// is told of by its den: down there it scares nobody.
//
function forestDangers(inst) {
  const { appleBug, valera, den, spikyTomatoes } = inst
  inst.dangers ??= Dangers.create()
  return Dangers.gather(
    inst.dangers,
    heroForRunners(inst),
    null,
    shows(inst, Layers.LAYER.APPLE_BUG) ? appleBug : null,
    shows(inst, Layers.LAYER.VALERA) ? valera : null,
    shows(inst, Layers.LAYER.CENTIPEDE) ? den : null,
    showsBombs(inst) ? spikyTomatoes : null,
    inst.k.time()
  )
}
//
// The animals that may run up to Valera.
//
function forestComers(inst) {
  inst.dangers ??= Dangers.create()
  return Dangers.gatherComers(inst.dangers, inst.runners, shows(inst, Layers.LAYER.APPLE_BUG) ? inst.appleBug : null)
}
function updateForestAnts(inst, dt) {
  if (!inst.ants) return
  Ants.onUpdate(inst.ants, dt, forestCameraViewXRange(inst.k, inst, 0))
  Anthill.onUpdate(inst.anthill, dt)
  const hero = isForestHeroUnseen(inst) ? null : inst.heroInst
  Anthill.bear(inst.anthill, hero?.character)
  AntTickle.onUpdate(inst.antTickle, AntSwarm.isOut(inst.antSwarm) || HeadBird.isOn(inst.headBird) ? null : hero, dt)
  const isRiding = HorizFallTwig.isHeroShieldedByTwig(inst.shoreFallTwigs, hero?.character)
  AntSwarm.onUpdate(inst.antSwarm, isForestRespawnGrace(inst) || inst.deathHandled || !shows(inst, Layers.LAYER.ANTHILL) ? null : hero, dt, Boolean(inst.chainEyeBounceAir), isRiding)
}
//
// The left tree, its roots clear of the lake.
//
function bakeForestLeftTree(k) {
  return bakeLeftTree(k, LEFT_TREE_FOOT, LEFT_TREE_CLEAR_SPANS, [{
    x1: LEFT_MARGIN,
    y1: FLOOR_Y,
    x2: forestLakeOpenEndX() + LEFT_TREE_ROOTS_LAKE_GAP,
    y2: FLOOR_Y + LEFT_TREE_ROOTS_UNDER_LAKE
  }])
}
//
// The small roots of the ground's plants, over its uneven top.
//
function createForestPlantRootsLayer(k, inst) {
  const strips = PlantRoots.strips(k, PLANT_ROOTS_OF, rootedForestPlants(inst), x => FLOOR_Y - GroundRelief.riseAt(inst.relief, x))
  const items = strips.map(strip => ({ x1: strip.x, x2: strip.x + strip.w, opts: { sprite: strip.sprite, pos: k.vec2(strip.x, strip.y) } }))
  k.add([k.z(FOREST_PLANT_ROOTS_Z), { draw() { drawForestPlantRoots(inst, items) } }])
}
function drawForestPlantRoots(inst, items) {
  const { left, right } = visibleWorldXRange(inst)
  items.forEach(item => item.x2 > left && item.x1 < right && inst.k.drawSprite(item.opts))
}
//
// Every plant of the ground with small roots of its own, clear of the open
// cave (what reaches into that is never merged into the earth); on the bank past it no longer than the earth over its roof
// is deep; and those on the cave's own floor.
//
function rootedForestPlants(inst) {
  const mouthX = ForestCave.mouthLeftX(WORLD_W)
  const bankX = ForestCave.rockX(WORLD_W)
  const plants = [...ForestFloor.rootedPlants(inst.forestFloor), ...inst.plantSway.rooted, ...inst.grass.tufts, ...inst.grass.farTufts]
  const onBank = plants.filter(({ x }) => x > bankX).map(({ x, size }) => {
    const y = ForestFloor.footY(inst.forestFloor, x)
    return { x, y, size, room: ForestCave.roofRoom(inst.pit, x, y) }
  })
  return [...plants.filter(({ x }) => x < mouthX - PLANT_ROOTS_PIT_GAP), ...onBank.filter(({ room }) => room > PLANT_ROOTS_LEAST_ROOM), ...ForestCave.rootedPlants(inst.pit)]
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
  // the baked static earth+underground picture covers that bleed in one draw.
  //
  shows(inst, Layers.LAYER.BACKDROP) && drawForestParallaxRows(inst)
  drawForestEarth(inst, inst.earth ?? EarthMerge.madeOn(k))
  drawEdgeEarth(inst)
  inst.pit && ForestCave.onDraw(inst.pit)
}
//
// The forest behind the level: the far rows, the birds far away, then the near row, each
// with the birds on its trees, clouds between them.
//
function drawForestParallaxRows(inst) {
  drawForestParallaxBackdropOffscreen(inst)
  const view = forestCameraViewXRange(inst.k, inst, 0)
  TreeBirds.onDraw(inst.treeBirds, BIRD_ROW.FAR, view)
  inst.clouds && Clouds.onDraw(inst.clouds, Clouds.DEPTH.FAR)
  drawParallaxLayer(inst, PAR_LAYER_MID)
  TreeBirds.onDraw(inst.treeBirds, BIRD_ROW.MID, view)
  inst.clouds && Clouds.onDraw(inst.clouds, Clouds.DEPTH.MID)
  drawParallaxLayer(inst, PAR_LAYER_NEAR)
  TreeBirds.onDraw(inst.treeBirds, BIRD_ROW.NEAR, view)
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
// layer's blurred edges fade into the same colour instead of a dark seam. Only where that layer leaves it in sight: over
// its solid part (farSolidByK) and under it, down to where the near row hides everything.
//
function drawSkyUnderlay(inst) {
  if (PLAYFIELD_ROUNDED) return
  const full = inst.k.height()
  const solid = farSolidByK.get(inst.k)
  if (!solid || !isFarSolidAcross(inst, solid)) return drawSkyBand(inst, 0, full)
  drawSkyBand(inst, 0, Math.min(full, Math.ceil(forestWorldToScreenY(inst, PAR_LAYER_FAR.worldY + solid.top))))
  drawSkyBand(inst, Math.max(0, Math.floor(forestWorldToScreenY(inst, PAR_LAYER_FAR.worldY + solid.bottom))), Math.min(full, Math.ceil(forestWorldToScreenY(inst, inst._parOccluderY))))
}
function drawSkyBand(inst, y1, y2) {
  const { k } = inst
  y2 > y1 && k.drawRect({ pos: k.vec2(0, y1), width: k.width(), height: y2 - y1, color: skyTopColor(inst), fixed: true })
}
//
// Whether the far row is solid from the view's one side to the other.
//
function isFarSolidAcross(inst, solid) {
  const drawX = ForestCamera.getParallaxDrawX(inst.camera, PAR_LAYER_FAR.speed, PAR_LAYER_FAR.bleed)
  const { left, right } = visibleWorldXRange(inst, 0)
  return left >= drawX + solid.left && right <= drawX + solid.right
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
// True when hero should drown — anywhere in the lake band at floor level.
//
function shouldDrownInWater(inst, heroX, footY) {
  //
  // Mid-bounce over the lake — never treat as a floor-level drown
  //
  if (inst.trampBounceAir || inst.branchTrampBounceAir) return false
  //
  // Riding the centipede he is held on its stick, whatever his feet read: they
  // are read before he is pinned to it, and a longer frame's fall took them
  // under the water's line — he drowned halfway over the lake.
  //
  if (HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, inst.heroInst?.character)) return false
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
  return isInDeepWater(inst, heroX, footY) && footY >= FLOOR_Y - LOG_SNAP_STANDING_MAX
}
//
// Feet on the cap surface only — not the lake floor under the mushroom's X.
//
function isHeroStandingOnTrampolineCap(inst, heroX, footY, state) {
  if (!state) return false
  const capTopY = trampolineCapTopY(state)
  if (Math.abs(heroX - state.x) >= TRAMP_CAP_STAND_HALF) return false
  if (footY < capTopY - 10 || footY > capTopY + LOG_SNAP_STANDING_MAX) return false
  return !inst.zones.trampsHidden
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
  TrampMushroom.bounce(state.spring)
  inst[bounceAirKey] = true
  hero.wasJumping = true
  hero.jumpPhase = 'jumping'
  hero.jumpCeilingBonk = false
  hero.postLandAirLock = 0
  hero.isSquashing = false
  hero.squashTimer = 0
  hero.canJump = false
  inst.sound && Sound.playJumpSound(inst.sound)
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
  return !inst.zones.trampsHidden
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
}
//
// Positions one invisible cap collider — never hide it while the hero rides that cap.
//
function syncOneTrampolinePad(inst, pad, state, bounceAirKey) {
  const char = inst.heroInst?.character
  if (!pad || !state) return
  const colliderActive = !inst.zones.trampsHidden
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
  const onWalkLane = Boolean(char?.pos) && isHeroFeetOnMainFloorLane(char.pos.x, heroFeet)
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
  const walkingPastOnFloor = isHeroWalkingPastTrampOnMainFloor(char, heroFeet)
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
// Pins the hero to the manual sink tween (body is removed for the sequence).
//
function applyDrownSinkPose(inst) {
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos || inst.drownSinkY == null) return
  if (inst.drownSlide) {
    pinSlidingHero(inst, char)
    return
  }
  inst.drownToX != null && (inst.drownSinkX = drownDriftX(inst))
  const sinkX = Math.round(inst.drownSinkX ?? char.pos.x)
  const sinkY = Math.min(inst.drownSinkY, drownStandY(inst, sinkX))
  hero.drownSinkX = sinkX
  hero.drownSinkY = sinkY
  //
  // moveTo (not direct pos.x/pos.y mutation) so Kaplay marks the transform
  // dirty and actually redraws the sprite at its new position — a direct
  // char.pos.y = value write silently skips the render-transform cache
  // invalidation, leaving the hero visually frozen while sinking.
  //
  char.moveTo(sinkX, sinkY)
  char.vel && (char.vel.x = 0, char.vel.y = 0)
  updateDrownHeroDrawLayer(char)
  char.hidden = true
  char.opacity = 1
}
//
// The same of a hero sliding on his back: where the slide has him.
//
function pinSlidingHero(inst, char) {
  const { heroInst, drownSlide } = inst
  heroInst.drownSinkX = drownSlide.x
  heroInst.drownSinkY = drownSlide.y
  char.moveTo(drownSlide.x, drownSlide.y)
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
// The spot the hero sinks at: where he fell in if he can stand there all
// under water, else the nearest spot within DROWN_MAX_DRIFT where he can (or the
// deepest one in reach).
//
function forestDrownSinkX(inst, x) {
  const surfaceY = lakeSurfaceWorldYAt(inst, x)
  let best = x
  let bestDepth = 0
  for (let d = 0; d <= DROWN_MAX_DRIFT; d += DROWN_DRIFT_STEP) {
    for (const cx of [x - d, x + d]) {
      if (cx < inst.lakeX1 || cx > inst.lakeX2) continue
      const depth = drownFootingY(inst, cx) - surfaceY
      const steep = Math.abs(drownFootingY(inst, cx - DROWN_FEET_HALF) - drownFootingY(inst, cx + DROWN_FEET_HALF))
      if (depth >= DROWN_DEEP_ENOUGH && steep <= DROWN_STEEP) return cx
      depth > bestDepth && (best = cx, bestDepth = depth)
    }
  }
  return best
}
//
// World Y the hero's feet stand at on the lake's sand under a world X (see
// DROWN_FOOTING; the ground line off the lake).
//
function drownFootingY(inst, x) {
  const lake = inst.zones._lake
  if (!lake) return FLOOR_Y
  const rim = Lake.lakeBedRimLocalY(lake, x - lake.x1)
  return lake.originY + rim + (Lake.lakeBottomLocalY(lake, x - lake.x1) - rim) * DROWN_FOOTING
}
//
// World Y of the hero's middle as he stands there, neither foot in the sand.
//
function drownStandY(inst, x) {
  return Math.min(drownFootingY(inst, x - DROWN_FEET_HALF), drownFootingY(inst, x), drownFootingY(inst, x + DROWN_FEET_HALF)) - Hero.HERO_FEET_OFFSET_Y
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
  // or the hero freezes in the air above the mushroom cap.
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
  const heroX = char.pos.x
  const onRightTrampCap = isOnTrampolineCap(inst, char, inst.trampState)
  const onBranchTrampCap = isOnTrampolineCap(inst, char, inst.branchTrampState)
  let bounced = false
  if (!inst.zones.trampsHidden &&
    wantsTrampolineCapLaunch(inst, char, onRightTrampCap, inst.trampState)) {
    bounced = tryMushroomTrampBounce(inst, inst.trampState, TRAMP_BOOST_MULT, hero, char, heroX, null) || bounced
  }
  if (!inst.zones.trampsHidden &&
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
  bounced = ChainEyeTramp.tryChainEyeTrampBounces(inst) || bounced
  bounced && syncTrampolinePad(inst)
  bounced && ChainEyeTramp.syncChainEyeTrampPads(inst)
}
//
// Late-frame sink pin — runs after the hero body so the tween is not undone.
//
function registerDrownLateSink(inst) {
  const char = inst.heroInst?.character
  //
  // Kaplay runs fixedUpdate (body) before onUpdate; pin Y on the hero object
  // after its normal update so the sink tween wins over floor collision.
  //
  inst.drownLateSink ??= inst.k.onUpdate(() => {
    if (!inst.forestDrownHeroClipLock) return
    const ch = inst.heroInst?.character
    ch && (ch.hidden = true)
    inst.drowning && !inst.deathHandled && applyDrownSinkPose(inst)
    inst.drowning && !inst.deathHandled && (inst.drownLook = Hero.panicSprite(inst.heroInst, inst.k.dt()))
    inst.drowning && !inst.deathHandled && (inst.drownShake = Hero.panicShake(inst.heroInst, inst.k.dt()))
  })
  char?.onUpdate(() => {
    if (!inst.forestDrownHeroClipLock) return
    char.hidden = true
    inst.drowning && !inst.deathHandled && applyDrownSinkPose(inst)
  })
}
//
// Slow sink, then the sad death sound and the way back to the bank.
//
function startDrowning(inst) {
  if (inst.drowning || isForestHeroShielded(inst)) return
  if (inst.deathHandled || inst.touchDeathHandled) return
  inst.drowning = true
  saveForestDeathSpawn(inst, DEATH_BY_LAKE, inst.heroInst.character.pos)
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
  inst.drownSlide = LakeSlide.create({ fromX: drownX, toX: inst.drownToX, bedAt: drownFootingY.bind(null, inst), feet: Hero.HERO_FEET_OFFSET_Y })
  inst.drownSlide && (inst.drownSlide.y = startY)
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
// He has drowned: he is out of the world, the camera glides over to the bank and he comes back there.
//
function finishDrowning(inst) {
  if (inst.deathHandled) return
  inst.deathHandled = true
  inst.touchDeathHandled = true
  inst.drowning = false
  inst.drownSinkTween?.cancel?.()
  inst.drownSinkTween = null
  destroyStrayForestHeroBody(inst.k, inst.heroInst.character)
  Hero.destroy(inst.heroInst)
  forestLevel0LiveHeroChar = null
  chimeForestDeath(inst)
  inst.dropHint && DropHint.onHeroDeath(inst.dropHint)
  inst.touchDeathRespawnWait?.cancel?.()
  inst.touchDeathRespawnWait = inst.k.wait(DROWN_GONE_SEC, glideForestCameraToReturn.bind(null, inst))
}
//
// Any death's gentle chime (drowning and touch death).
//
function chimeForestDeath(inst) {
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
  if (isOnForestLakeDryFooting(inst, heroX, heroFootY) || isHeroOverStump(inst, heroX, heroFootY)) return
  if (!inst.den || !DenCentipede.isTouchingHero(inst.den, heroX, heroFootY)) return
  DenCentipede.onBite(inst.den)
  triggerForestTouchDeath(inst, 'predator', inst.predator)
}
//
// The centipede lives in the cave: it hears the hero, the birds and the apple bug by its
// mouth, and lives on whatever becomes of him.
//
function createForestDen(inst, groundLine) {
  const { k, pit, predator } = inst
  const mouthX = ForestCave.mouthLeftX(WORLD_W)
  const fronts = inst.rockObjs.filter(({ z }) => z === GROUND_STONE_FRONT_Z).map(({ _cullX1, _cullX2 }) => ({ x1: _cullX1, x2: _cullX2 }))
  inst.appleGround = {
    x2: ForestCave.nestSpot(WORLD_W, FLOOR_Y).x - APPLE_BY_NEST,
    keptFrom: mouthX + APPLE_IN_DEN,
    bare: FOREST_HILLS.bare,
    at: x => (x > mouthX ? ForestCave.floorAt(pit, x) : appleGroundY(inst.relief, fronts, x)),
    slopeAt: x => (x > mouthX ? ForestCave.floorAt(pit, x) : groundYAt(x))
  }
  inst.dustGround = new Map()
  inst.denLag = { time: 0, frames: 0 }
  inst.den = DenCentipede.create({
    k,
    body: predator,
    lakeX: inst.lakeX2,
    mouthX,
    rockX: ForestCave.rockX(WORLD_W),
    groundY: FLOOR_Y,
    nest: ForestCave.nestSpot(WORLD_W, FLOOR_Y),
    floorAt: x => (x > mouthX ? ForestCave.floorAt(pit, x) : groundYAt(x)),
    surfaceRay: (x, fromY, depth) => ForestCave.raycast(pit, x, fromY, depth) ?? ForestGroundLine.raycast(groundLine, x, fromY, depth),
    food: {
      find: () => (showsApples(inst) ? forestAppleInDen(inst) : null),
      finish: (fruit, isOwn) => finishForestDenMeal(inst, fruit, isOwn),
      isAwaited: () => RunnerBirds.isComingToDen(inst.runners),
      piece: forestFruitPiece(k, inst.treeApples.picture),
      onBite: x => Sound.playBugChew(inst.sound, Sound.heard(inst.sound, x, FLOOR_Y, CFG.audio.hear.step), x)
    },
    stickX: () => HorizFallTwig.fallX(inst.shoreFallTwigs),
    heroOverhead: () => (isHeroOnRightTree(inst) ? inst.heroInst.character.pos : null)
  })
  predator.onFall = onForestPredatorFall.bind(null, inst)
}
//
// The hero is up on the right big tree's branch, be it that he leaps on it just now.
//
function isHeroOnRightTree(inst) {
  const { heroInst, shoreBranchPlatHome: home } = inst
  if (!home || !isForestHeroUp(inst)) return false
  const { x, y } = heroInst.character.pos
  return x > home.x && x < home.x2 && y + SURFACE_DETECT_Y < home.y + LOG_SNAP_STANDING_MAX
}
//
// Thrown up by a bomb it comes down on the ground there, part after part.
//
function onForestPredatorFall(inst, x, y, hard) {
  Sound.playForestAppleSoftFall(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.splash) * hard, x)
  ForestFootParticles.spawnLanding(inst.footParticles, x, y, SOIL_DUST, at => dustGroundAt(inst, at), hard, forestGroundHeroZ(x) + FOOT_DUST_OVER_HERO)
}
//
// What an apple lies on: the soil as it is painted, swellings and all, a little over it behind a stone in front.
//
function appleGroundY(relief, fronts, x) {
  const { up, ease } = APPLE_BEHIND_STONE
  const near = fronts.reduce((most, { x1, x2 }) => Math.max(most, 1 - Math.max(x1 - x, x - x2, 0) / ease), 0)
  return FLOOR_Y - GroundRelief.riseAt(relief, x) - up * near * near * (3 - 2 * near)
}
function tickForestDen(inst, dt) {
  const { den, predator, appleBug, runners, treeBirds } = inst
  if (!den || predator.obj.hidden) return
  const pos = inst.heroInst?.character?.pos
  const isHunted = pos && canForestDenHuntHero(inst, pos)
  DenCentipede.hearHero(den, isHunted ? pos : null, isHunted && isHeroInsideForestPitCave(pos.x, pos.y + SURFACE_DETECT_Y), isForestHeroUp(inst))
  const hear = den.hear
  RunnerBirds.tellLoud(runners, hear, groundYAt)
  Predator.minds(predator, RunnerBirds.placesOf(runners))
  TreeBirds.tellSitting(treeBirds, hear)
  AppleBug.isOnSurface(appleBug) && shows(inst, Layers.LAYER.APPLE_BUG) && hear(appleBug.x, groundYAt(appleBug.x))
  runForestDen(inst, dt)
  inst.appleGround.x2 = den.nest.x - (DenCentipede.wantsApple(den) ? APPLE_BY_EGGS : APPLE_BY_NEST)
}
//
// The centipede lives it on, in fewer frames while it is asleep far off the view (see DEN_FAR).
//
function runForestDen(inst, dt) {
  const { den, denLag } = inst
  denLag.time += dt
  denLag.frames++
  const view = forestCameraViewXRange(inst.k, inst, DEN_FAR)
  const isUnseen = view && DenCentipede.isLying(den) && den.mouthX > view.x2
  if (isUnseen && denLag.frames < DEN_EVERY) return
  DenCentipede.onUpdate(den, denLag.time)
  denLag.time = 0
  denLag.frames = 0
}
function canForestDenHuntHero(inst, pos) {
  if (inst.drowning || inst.deathHandled) return false
  if (isForestRespawnGrace(inst) || isForestHeroUnseen(inst) || FlowerGrab.isActive(inst.flowerGrab)) return false
  if (HorizFallTwig.isHeroShieldedByTwig(inst.shoreFallTwigs, inst.heroInst.character)) return false
  const footY = pos.y + SURFACE_DETECT_Y
  return !isOnForestLakeDryFooting(inst, pos.x, footY) && !isHeroOverStump(inst, pos.x, footY)
}
//
// The centipede while any of it is over the ground, null while it is down in its cave.
//
function forestCentipedeOut(inst) {
  return inst.den && DenCentipede.isOut(inst.den) ? inst.predator : null
}
//
// The apple down in the centipede's cave, null when none is there. That one has ever been there is
// remembered: Valera and the right mushroom show the way on from then.
//
function forestAppleInDen(inst) {
  return inst.den ? forestFruitOnGround(inst, inst.den.mouthX + APPLE_IN_DEN) : null
}
//
// The centipede has eaten up the apple in its cave: the birds that never got at it come to look.
//
function finishForestDenMeal(inst, fruit, isOwn) {
  finishForestFruit(inst, fruit)
  isOwn && RunnerBirds.onRobbed(inst.runners)
}
function noteForestAppleInDen(inst) {
  if (inst.hasAppleBeenInDen || !forestAppleInDen(inst)) return
  inst.hasAppleBeenInDen = true
}
//
// The hero's safe blinking moment after he comes back from a death (see
// RESPAWN_GRACE_SEC).
//
function startForestRespawnGrace(inst) {
  inst.respawnGraceUntil = inst.k.time() + RESPAWN_GRACE_SEC
  inst.touchDeathGraceUntil = Math.max(inst.touchDeathGraceUntil ?? 0, inst.respawnGraceUntil)
  inst.heroInst && Hero.startBlink(inst.heroInst, RESPAWN_BLINK_SEC)
}
function isForestRespawnGrace(inst) {
  return inst.k.time() < (inst.respawnGraceUntil ?? 0)
}
//
// Touching the predator, falling on the spikes or being covered with ants is fatal — the hero
// shatters exactly like in any other level (Hero.death), but with the
// level's own dusty ground-burst (bigger, and spread upward too) instead of
// the generic body-square explosion.
//
function triggerForestTouchDeath(inst, cause, biter = null) {
  if (inst.deathHandled || isForestHeroShielded(inst)) return
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  inst.deathHandled = true
  inst.touchDeathHandled = true
  const deathX = char.pos.x
  const deathY = char.pos.y
  saveForestDeathSpawn(inst, cause, char.pos)
  hero.controllable = false
  hero.controlsDisabled = true
  destroyStrayForestHeroBody(inst.k, char)
  Hero.destroy(hero)
  forestLevel0LiveHeroChar = null
  triggerForestCameraShake(inst)
  cause === DEATH_BY_ANTS ? BittenHero.start(inst.bittenHero, deathX, deathY, 0, 0, ANTS_DENT) : biteForestHero(inst, biter, deathX, deathY)
  finishForestTouchDeath(inst, cause)
}
//
// A centipede's jaws have closed on the hero (his middle at x, y): the
// wet bite, and he is drawn dented in from its side where its head is,
// till he breaks into his fireflies (tickForestBittenHero).
//
function biteForestHero(inst, biter, x, y) {
  CaveSound.playBite(inst.deathSound, DEATH_BITE_LOUD)
  BittenHero.start(inst.bittenHero, x, y, biter ? biter.y - y : 0, biter && biter.x > x ? 1 : -1)
}
//
// The bitten hero, dented deeper and deeper; at the end of it he breaks
// into his fireflies there, to their sparkle.
//
function tickForestBittenHero(inst) {
  const end = BittenHero.onUpdate(inst.bittenHero, inst.k.dt())
  if (!end) return
  CaveSound.playSparkBurst(inst.deathSound)
  DeathFireflies.burst(inst.deathFlies, end.x, end.y, DEATH_FIREFLY_COUNT)
}
//
// The level while the hero is gone (bitten) or drowns: the camera shakes with the
// bite, the stalk-eyes sway and look at the others, the midges fly, the
// tomato trees sway, his dream bursts — all of it stood still till he was
// back, the shake coming only then.
//
function tickForestWithoutHero(inst, dt) {
  const buoys = inst.chainBuoys
  inst.camera && ForestCamera.shakeInPlace(inst.camera, dt)
  buoys && ChainBuoy.onUpdate(buoys, buoys.prevHeroX ?? 0, 0, dt, ChainBuoy.collectSights(buoys, forestCentipedeOut(inst), inst.valera), false, inst.predator)
  inst.earTrees && BombTree.onUpdate(inst.earTrees, dt)
  inst.dreamBubble && DreamBubble.onUpdate(inst.dreamBubble, dt, false)
  updateForestMidges(inst.midges, dt, 1)
  bearForestFloor(inst)
  updateForestAnts(inst, dt)
}
function drawForestBittenHero(inst) {
  const hero = inst.heroInst
  hero && BittenHero.onDraw(inst.bittenHero, `${hero.spritePrefix || hero.type}_closed`)
}
//
// Life-HUD bump, then in-level respawn by where he died; the camera glides over
// there before it, so that it is on him as he appears.
//
function finishForestTouchDeath(inst, cause) {
  chimeForestDeath(inst)
  inst.dropHint && DropHint.onHeroDeath(inst.dropHint)
  inst.touchDeathCount = (inst.touchDeathCount || 0) + 1
  if (cause === 'predator') {
    inst.predatorDeathCount = (inst.predatorDeathCount || 0) + 1
  }
  inst.touchDeathRespawnWait?.cancel?.()
  inst.touchDeathRespawnWait = inst.k.wait(BittenHero.SEC + FOREST_TOUCH_DEATH_RESPAWN_DELAY - DEATH_CAMERA_GLIDE_SEC, glideForestCameraToReturn.bind(null, inst))
}
function glideForestCameraToReturn(inst) {
  inst.returnPose = forestDeathSpawnPose(inst)
  const { x, y } = inst.returnPose
  inst.camera && ForestCamera.beginGlide(inst.camera, x, y, DEATH_CAMERA_GLIDE_SEC)
  inst.touchDeathRespawnWait = inst.k.wait(DEATH_CAMERA_GLIDE_SEC, () => {
    inst.touchDeathRespawnWait = null
    inst.touchDeathHandled && respawnForestHeroAfterTouchDeath(inst)
  })
}
//
// A saved Y, never down in the soil: one saved in the cave is no place on the ground before it.
//
function overGroundY(x, y) {
  return Math.min(y, groundYAt(x) - SURFACE_DETECT_Y)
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
  if (footY < groundYAt(heroX) - LOG_SNAP_STANDING_MAX) return false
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
function bindForestHeroFootSounds(heroInst) {
  heroInst.onPlayStepSound = (h) => {
    h.sfx && Sound.playStepSound(h.sfx, h.stepSoundScene)
  }
  heroInst.onPlayTurnStepSound = h => Sound.playStepSound(h.sfx, h.stepSoundScene, TURN_LOUD)
  heroInst.onPlayLandSound = (h) => {
    h.sfx && Sound.playStepSound(h.sfx, h.stepSoundScene)
  }
}
//
// Rebuilds the hero body in-place after a touch death (no scene reload).
//
function respawnForestHeroAfterTouchDeath(inst) {
  const k = inst.k
  const cfg = inst.forestHeroCreateCfg
  if (!cfg) return
  releaseGamePhysicalKeys()
  //
  // The centipede may have come there while the camera was on its way.
  //
  const pose = ReturnSpot.isTaken(forestCentipedeSpan(inst), inst.returnPose.x) ? forestDeathSpawnPose(inst) : inst.returnPose
  const prev = inst.heroInst
  const stepSound = prev?.onPlayStepSound
  const turnStepSound = prev?.onPlayTurnStepSound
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
  Hero.setSurfaceRay(fresh, forestHeroRay.bind(null, inst))
  fresh.onPlayStepSound = stepSound
  fresh.onPlayTurnStepSound = turnStepSound
  fresh.onPlayLandSound = landSound
  inst.heroInst = fresh
  inst.isUpShoreTree = false
  Halo.restart(inst.halo)
  inst.startBubble && StartBubble.follow(inst.startBubble, fresh)
  inst.dreamBubble && (inst.dreamBubble.heroInst = fresh)
  inst.flowerGrab && (inst.flowerGrab.heroInst = fresh)
  inst.predator && (inst.predator.hero = fresh)
  forestLevel0LiveHeroChar = fresh.character
  bearForestFloor(inst)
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
  const { branchTrampX, trampX } = cfg
  const x = branchTrampX + TRAMP_RADIUS + TRAMP_ADJACENT_X + HERO_TRAMPOLINE_SPAWN_CLEARANCE
  return nudgeForestHeroSpawnAwayFromTrampolines({
    spawnX: x,
    spawnOnBranch: false,
    branchTrampX,
    trampX
  })
}
//
// Pulls a ground spawn X clear of an active mushroom trampoline's bounce cap
// (same horizontal band as isHeroAtTrampolineCap) — landing on it would fire
// the automatic bounce the instant the level loads. Branch spawns are left
// alone: the branch sits well above floor Y, outside either cap's Y band.
//
function nudgeForestHeroSpawnAwayFromTrampolines(cfg) {
  const { spawnX, spawnOnBranch, branchTrampX, trampX } = cfg
  if (spawnOnBranch) return spawnX
  let x = spawnX
  const clearHalf = TRAMP_RADIUS + TRAMP_ADJACENT_X + HERO_TRAMPOLINE_SPAWN_CLEARANCE
  const clearOf = (capX) => {
    if (Math.abs(x - capX) >= clearHalf) return
    x = x >= capX ? capX + clearHalf : capX - clearHalf
  }
  clearOf(branchTrampX)
  clearOf(trampX)
  return x
}
//
// True when the hero's feet are on the open cave pit floor collider.
//
function isHeroOnForestPitFloor(inst, char, grounded, footY) {
  const pit = inst.pit
  if (!pit || !char?.pos) return false
  const { bottomY } = pit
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
  hero.canJump = true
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
  if (footY < groundYAt(char.pos.x) - LOG_SNAP_STANDING_MAX) return
  if (isInDeepWater(inst, char.pos.x, footY)) return
  if (isHeroOnStartBranch(inst, char)) return
  if (inst.trampBounceAir || inst.branchTrampBounceAir) return
  if (isOnTrampolineCap(inst, char, inst.trampState)) return
  if (isOnTrampolineCap(inst, char, inst.branchTrampState)) return
  const hero = inst.heroInst
  if (!hero || forestHeroInTrampLandingPose(hero)) return
  const velY = char.vel?.y ?? 0
  if (Math.abs(velY) > 48) return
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
  // While Valera flies the camera goes with it (see forest-valera-cine.js).
  //
  const filmView = inst.valeraCineView ??= { x: 0, y: 0 }
  const filmShare = ValeraCine.focusPoint(inst.valeraCine, followX, ch.pos.y, filmView)
  const filmed = filmShare > 0
  const pixelAlignCamX = !ridingStick && !inPitCave && grounded && !filmed
  ForestCamera.showSpan(inst.camera, inPitCave ? CAVE_VIEW_SPAN : isHeroUpOnStartBranch(inst, ch) ? inst.appleSpan : null)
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
  inst.zones.trampsHidden ||
    snapHeroToOneTrampolineCap(inst, char, heroX, footY, inst.trampState)
  inst.zones.trampsHidden ||
    snapHeroToOneTrampolineCap(inst, char, heroX, footY, inst.branchTrampState)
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
  tickForestAlgae(inst, k.dt())
  inst.zones._lakeBubbles && LakeBubbles.onUpdate(inst.zones._lakeBubbles)
  EyeFlower.syncVisible(inst.eyeFlower)
  if (inst._forestBirdsBootstrapKick) {
    inst._forestBirdsBootstrapKick = false
    ensureForestBirdsBackgroundPlaying(inst)
  }
  if (!inst.deathHandled && !inst.drowning && tryStartForestFlowerGrab(inst)) return
  syncForestPredatorPatrolBounds(inst)
  tickForestTreeFruits(inst, k.dt(), inst.appleGround.at)
  inst.spikyTomatoes && SpikyTomato.onUpdate(inst.spikyTomatoes, k.dt())
  inst.shoreFallTwigs && HorizFallTwig.tickTwigPredatorRide(inst.shoreFallTwigs, k.dt())
  inst.predator && (inst.predator.homeX = predatorHomeX(inst.trampState?.x ?? inst.predator.homeX, inst.bombTreeXs))
  inst.flowerGrab && FlowerGrab.onUpdate(inst.flowerGrab, k.dt())
  inst.valeraCine && ValeraCine.onUpdate(inst.valeraCine, k.dt(), !inst.deathHandled && !inst.drowning, isForestHeroSteered(k))
  tickForestDen(inst, k.dt())
  noteForestAppleInDen(inst)
  syncPredatorStickDrawOrder(inst)
  syncTrampsBehindPredator(inst)
  inst.spikyTomatoes && showsBombs(inst) && inst.predator && !inst.predator.obj?.hidden &&
    SpikyTomato.onPredatorPass(inst.spikyTomatoes, inst.predator.x, HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, inst.heroInst?.character))
  tickForestGrass(inst, k.dt())
  inst.shoreFallTwigs && HorizFallTwig.onUpdate(
    inst.shoreFallTwigs, k.dt(), groundYAt, inst.predator, inst.heroInst?.character
  )
  if (inst.drowning) {
    const drownChar = inst.heroInst?.character
    drownChar && (drownChar.hidden = true)
    tickForestWithoutHero(inst, k.dt())
    updateForestCamera(inst)
    return
  }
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
  syncShoreBranchPlatform(inst)
  ChainEyeTramp.syncChainEyeTrampPads(inst)
  inst.trampState.cooldown > 0 && (inst.trampState.cooldown = Math.max(0, inst.trampState.cooldown - k.dt()))
  inst.branchTrampState?.cooldown > 0 &&
    (inst.branchTrampState.cooldown = Math.max(0, inst.branchTrampState.cooldown - k.dt()))
  TrampMushroom.onUpdate(inst.trampState.spring, k.dt())
  inst.branchTrampState && TrampMushroom.onUpdate(inst.branchTrampState.spring, k.dt())
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  //
  // The hero is playable from the first frame, the controls bubble included.
  //
  hero.controllable = true
  hero.controlsDisabled = false
  hero.jumpDisabled = false
  const heroX = char.pos.x
  const footY = char.pos.y + SURFACE_DETECT_Y
  inst.chainBuoys &&
    ChainBuoy.onUpdate(inst.chainBuoys, heroX, char.pos.y, k.dt(), ChainBuoy.collectSights(inst.chainBuoys, forestCentipedeOut(inst), inst.valera), !isForestHeroUnseen(inst), inst.predator, forestStance(inst, hero, char, footY), forestEyeGuests(inst))
  inst.earTrees && BombTree.onUpdate(inst.earTrees, k.dt())
  //
  // No dozing off while the controls bubble at the start is up or still to
  // come: the dream's timer starts once it is gone.
  //
  const bubbleView = forestBubbleView(k, inst)
  inst.dreamBubble && DreamBubble.onUpdate(inst.dreamBubble, k.dt(), !ValeraCine.isCameraAway(inst.valeraCine), isDreamBubbleAllowed(k, inst, char, heroX), !inst.pendingForestIntro && !StartBubble.isActive(inst.startBubble), bubbleView)
  StartBubble.onUpdate(inst.startBubble, k.dt(), bubbleView)
  const grounded = char.isGrounded?.() ?? false
  const justLanded = grounded && !inst.wasGrounded
  const justJumped = !grounded && inst.wasGrounded && char.vel.y < 0
  AppleRoll.onUpdate(inst.appleRoll, inst, { x: heroX, footY, grounded }, FLOOR_Y, k.dt())
  trackForestSafeHeroPose(inst, char, heroX, footY, grounded)
  //
  // refreshForestMainGroundJumpState clears wasJumping before foot bursts run —
  // latch landing dust here while jump state is still intact.
  //
  const landingFootBurst = justLanded && (hero.wasJumping || hero.jumpPhase === 'jumping')
  refreshForestBranchJumpState(inst, char)
  refreshForestMainGroundJumpState(inst, char, grounded, footY)
  syncForestBranchJumpReady(inst, char, grounded)
  syncForestHeroTrampolinePads(inst, char, heroX, footY)
  inst.wasGrounded = char.isGrounded?.() ?? false
  //
  // Bounce is the main L-log trigger; a jump-land on the cap is the backup.
  //
  const surface = detectForestSurface(inst)
  if (surface !== 'air') {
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
  // standstill, not just on landing.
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
  const isSeen = !isForestHeroUnseen(inst)
  isSeen && AppleBug.onHeroNear(inst.appleBug, heroX, footY)
  justLanded && isSeen && AppleBug.onHeroLanded(inst.appleBug, heroX)
  ;(justLanded || justJumped) && isSeen && AppleBug.onHeroJumped(inst.appleBug, heroX, footY)
  tickForestStartBranchFatigue(inst, char, grounded, justLanded)
  tickForestShoreBranchTwigs(inst, char, hero, grounded, justLanded)
  tickForestTomatoTreeLanding(inst, char, grounded, justLanded)
  tickForestWaterFlowerLanding(inst, char, grounded, justLanded)
  updateForestDropHint(inst, char, grounded)
  inst.heroGaze && HeroGaze.onUpdate(inst.heroGaze, hero, isForestHeroStill(inst, char, grounded), forestGazeView(inst))
  noteForestBranches(inst, char)
  Halo.onUpdate(inst.halo, k.dt(), isForestHeroUnseen(inst) ? null : char.pos, Hero.canLook(hero))
  updateForestHeroLook(inst, hero, char)
  inst.flyShake && FlyShake.onUpdate(inst.flyShake, hero, k.dt())
  updateForestMidges(inst.midges, k.dt(), 1, isForestHeroUnseen(inst) ? null : char.pos, HeadBird.isOn(inst.headBird) ? null : standingForestHero(inst, hero, char))
  wadeForestHero(inst, char)
  bearForestFloor(inst)
  updateForestAnts(inst, k.dt())
  inst.pit && ForestCave.onUpdate(inst.pit, hero)
  refreshForestPitFloorJumpState(inst, char, grounded, footY)
  inst.footParticles && ForestFootParticles.onUpdate(inst.footParticles, k.dt())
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
// The roam strip of the centipede with the stick on its back starts a little left of the right big (shore) tree.
//
function predatorRoamLeftX(trampX) {
  const shoreTrunkX = forestShoreTreeTrunkXFromTramp(trampX)
  return shoreTrunkX == null ? null : shoreTrunkX - PREDATOR_ROAM_PAST_TREE_PX
}
//
// Its home then, the right end of its roam strip: the right
// mushroom, or short of the leftmost bomb tree where that is nearer (see
// PREDATOR_BOMB_TREE_CLEAR_PX).
//
function predatorHomeX(trampX, bombTreeXs) {
  return bombTreeXs.reduce((home, x) => Math.min(home, x - PREDATOR_BOMB_TREE_CLEAR_PX), trampX)
}
function computeForestPredatorPatrolBounds(lakeX2) {
  const caveMouthX = ForestCave.mouthLeftX(WORLD_W)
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
  if (pred.isLed || pred.state === 'flee' || pred.islandRetreatX != null) return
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
// particles, the bursting bubbles and camera. The camera
// follows him a little way down the root tunnel on top of its regular
// horizontal follow.
//
function updateForestFlowerGrabFrame(inst) {
  const k = inst.k
  FlowerGrab.onUpdate(inst.flowerGrab, k.dt())
  inst.dreamBubble && DreamBubble.onUpdate(inst.dreamBubble, k.dt(), false)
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
//
// Whether the player tells the hero to run or to jump, by a key or a button on the screen.
//
function isForestHeroSteered(k) {
  const { moveLeft, moveRight, jump } = CFG.controls
  return isAnyKeyDown(k, moveLeft) || isAnyKeyDown(k, moveRight) || isAnyKeyDown(k, jump) || TouchControls.isJumpHeld()
}
function isForestHeroUnseen(inst) {
  return ValeraCine.isHeroUnseen(inst.valeraCine) || isForestHeroHidden(inst)
}
//
// While Valera's film takes the camera away from the hero — leaving him, on
// Valera and coming back — nothing in the level can hurt him (the
// centipede, the lake, the island flower, the spikes): he is not on the
// screen.
//
function isForestHeroShielded(inst) {
  return ValeraCine.isHeroUnseen(inst.valeraCine) || isForestHeroHidden(inst)
}
function triggerForestBranchLandingShake(inst) {
  inst.camera && ForestCamera.triggerShake(inst.camera, FOREST_BRANCH_JUMP_SHAKE_AMP, FOREST_BRANCH_JUMP_SHAKE_DURATION)
}
//
// Ground landings near a lip-tree jolt it; the third jolt drops its tomato.
//
function tickForestTomatoTreeLanding(inst, char, grounded, justLanded) {
  if (!justLanded || !grounded || !inst.spikyTomatoes || !showsBombs(inst)) return
  if (isForestRespawnGrace(inst)) return
  if (!isOnForestMainGroundFoot(char.pos.x, char.pos.y + SURFACE_DETECT_Y)) return
  SpikyTomato.onHeroLanded(inst.spikyTomatoes, char.pos.x)
}
//
// A ground landing by the water flower's stem shakes the flower; a full-size
// drop falls once the shake dies down.
//
function tickForestWaterFlowerLanding(inst, char, grounded, justLanded) {
  if (!justLanded || !grounded || !shows(inst, Layers.LAYER.WATER_FLOWER)) return
  if (!isOnForestMainGroundFoot(char.pos.x, char.pos.y + SURFACE_DETECT_Y)) return
  WaterFlower.onHeroLanded(inst.waterFlower, char.pos.x) && inst.dropHint &&
    DropHint.onHeroShookDrop(inst.dropHint)
}
//
// What winks at the hero (halo.js), in the order he needs it on his way through
// the level: the water flower, till an apple grows of it or he has been
// up on a branch; the mushroom up to the left tree's branch; the far mushroom, once an apple has been rolled into the centipede's cave;
// the stick, once he is up on the right tree it hangs from, till it lies on the
// centipede's back, every time he gets up there and it hangs; then the bombs in their trees, both at once, but while it
// runs from one with him. All of it is told by how the level is now, so a game
// taken up again winks at him with what he needs in it. An apple winks out of that order, as soon
// as it has grown on the tree, every new one (he sees it from the ground: APPLE_WINK_NEAR px); so does the
// flower's drop, every one of them, the moment it is full.
//
function forestHaloThings(inst) {
  const { branchTrampBundle, trampBundle, spikyTomatoes } = inst
  const isRight = () => HorizFallTwig.isTwigOnPredator(inst.shoreFallTwigs) || isForestBranchReached(inst, KEY_RIGHT_BRANCH_REACHED)
  const isLeft = () => isRight() || isForestBranchReached(inst, KEY_LEFT_BRANCH_REACHED)
  return [
    { ...haloThing(THING.APPLE, FOREST_FRUIT_Z, () => false, () => (showsApples(inst) ? freshForestTreeApple(inst) : null), Halo.WAY.HANGS, move => stirFreshApple(inst, move), paint => onDrawFreshAppleLight(inst, paint)), near: APPLE_WINK_NEAR, isAside: true, isAnew: true },
    { ...haloThing(THING.DROP, WATER_FLOWER_Z, () => false, () => dropHaloAt(inst), Halo.WAY.HANGS, move => WaterFlower.stir(inst.waterFlower, move), paint => WaterFlower.onDrawDropLight(inst.waterFlower, paint)), isAside: true, isAnew: true },
    { ...haloThing(THING.FLOWER, WATER_FLOWER_Z, () => isLeft() || getForestTreeAppleCount(inst) > 0, () => flowerHaloAt(inst), Halo.WAY.HANGS, move => WaterFlower.stir(inst.waterFlower, move), paint => WaterFlower.onDrawLight(inst.waterFlower, paint)), where: () => dropHaloAt(inst) ?? flowerSpot(inst) },
    haloThing(THING.BRANCH_TRAMP, BRANCH_TRAMP_Z, isLeft, () => trampHaloAt(inst, branchTrampBundle), Halo.WAY.STANDS, move => (branchTrampBundle.state.stir = move), paint => drawTrampLight(inst, branchTrampBundle, paint)),
    haloThing(THING.RIGHT_TRAMP, RIGHT_TRAMP_Z, isRight, () => (inst.hasAppleBeenInDen ? trampHaloAt(inst, trampBundle) : null), Halo.WAY.STANDS, move => (trampBundle.state.stir = move), paint => drawTrampLight(inst, trampBundle, paint)),
    { ...haloThing(THING.STICK, FOREST_FALL_TWIG_FRONT_Z, () => HorizFallTwig.isTwigOnPredator(inst.shoreFallTwigs), () => stickHaloAt(inst), Halo.WAY.HANGS, move => HorizFallTwig.stir(inst.shoreFallTwigs, move), paint => HorizFallTwig.onDrawLight(inst.shoreFallTwigs, paint)), where: () => stickMiddle(inst), near: STICK_WINK_NEAR, isAnew: true },
    ...(spikyTomatoes?.tomatoes ?? []).map(({ index }) => haloThing(THING.BOMB, FOREST_SPIKY_TOMATO_Z, () => Predator.isFleeing(inst.predator), () => bombHaloAt(inst, index), Halo.WAY.HANGS, move => SpikyTomato.stir(spikyTomatoes, index, move), paint => SpikyTomato.onDrawLight(spikyTomatoes, index, paint)))
  ]
}
function haloThing(name, z, isDone, at, way, stir, draw) {
  return { name, under: z - HALO_GAP, over: z + HALO_GAP, isDone, at, way, stir, draw }
}
function isForestBranchReached(inst, key) {
  return inst.branchGoals.some(goal => goal.key === key && goal.reached)
}
function drawTrampLight(inst, bundle, paint) {
  drawTrampoline(inst.k, inst.zones, bundle.state, bundle.sprite, paint)
}
function trampHaloAt(inst, { state }) {
  return inst.zones.trampsHidden ? null : { x: state.x, y: trampolineCapFloorY(state) - TRAMP_TOTAL_H / 2, r: TRAMP_CAP_W / 2, half: TRAMP_TOTAL_H }
}
//
// The flower's drop, once it is full.
//
function dropHaloAt(inst) {
  return shows(inst, Layers.LAYER.WATER_FLOWER) && WaterFlower.isRipe(inst.waterFlower) ? WaterFlower.ripeSpot(inst.waterFlower) : null
}
//
// The flower the drop still grows in; with a full one it is that which winks, once the flower is done.
//
function flowerHaloAt(inst) {
  return dropHaloAt(inst) && !Halo.isWinking(inst.halo, THING.FLOWER) ? null : flowerSpot(inst)
}
function flowerSpot(inst) {
  const flower = inst.waterFlower
  return shows(inst, Layers.LAYER.WATER_FLOWER) ? { x: flower.heartX, y: flower.heartY - FLOWER_WINK_R / 2, r: FLOWER_WINK_R, half: FLOWER_HALF } : null
}
function stickHaloAt(inst) {
  const spot = isHeroUpShoreTree(inst) && !isValeraLeavingShoreTree(inst) ? stickMiddle(inst) : null
  return spot && { ...spot, stage: inst.shoreTreeClimbs }
}
//
// Whether Valera is on the right tree's branch still or the camera is away after it: it flies off
// as he comes up there, and what is by him waits till the camera is back on him.
//
function isValeraLeavingShoreTree({ valera, valeraCine }) {
  return ValeraCine.isHeroUnseen(valeraCine) || Boolean(valera) && Valera.isOnTree(valera, Valera.WOOD.RIGHT_TREE)
}
function stickMiddle(inst) {
  const stick = HorizFallTwig.hangingAt(inst.shoreFallTwigs)
  if (!stick) return null
  const along = HorizFallTwig.HORIZ_FALL_TWIG_STICK_LEN * STICK_MIDDLE
  return { x: stick.x + Math.cos(stick.rot) * along, y: stick.y + Math.sin(stick.rot) * along, r: STICK_WINK_R, half: HorizFallTwig.HORIZ_FALL_TWIG_STICK_LEN }
}
//
// Whether he is up on the right tree's branch — jumping on it too: till he has
// landed somewhere else. How many times he has got up there is counted.
//
function isHeroUpShoreTree(inst) {
  const char = inst.heroInst?.character
  const wasUp = inst.isUpShoreTree
  char?.isGrounded?.() && (inst.isUpShoreTree = isHeroOnShoreBranch(inst, char))
  !wasUp && inst.isUpShoreTree && inst.shoreTreeClimbs++
  return Boolean(inst.isUpShoreTree)
}
function bombHaloAt(inst, index) {
  if (!showsBombs(inst)) return null
  const bomb = SpikyTomato.hangingAt(inst.spikyTomatoes, index)
  return bomb
}
//
// The drop's water in the soil under the left tree: an apple starts to grow.
//
function onForestSoilWatered(inst) {
  waterForestTreeApples(inst)
}
//
// What the hero stands turned to and looks at: carried on the centipede's back,
// the way it goes; else the places by him. Before all he looks up at the bird on his head; what winks at him he looks
// right at too, an ant on his leg, a fly between his eyes, the bitten place of an apple that did not roll for him, and the centipede that goes for him from afar: if he stands still for it, he trembles; near him, he is afraid of it (HERO_DREAD). He turns
// after Valera flying off from him, for as long as he is on the screen the camera leaves him by.
//
function updateForestHeroLook(inst, hero, char) {
  const perched = HeadBird.lookAt(inst.headBird)
  const winked = perched ?? Halo.lookAt(inst.halo)
  const attacker = forestAttacker(inst)
  const fly = FlyShake.lookAt(inst.flyShake, char.pos)
  const way = HorizFallTwig.rideWay(inst.shoreFallTwigs, char)
  inst.isHeroDreading = !way && isForestCentipedeBy(inst, char, inst.isHeroDreading ? HERO_DREAD.gone : 1)
  Hero.setFear(hero, inst.isHeroDreading, inst.predator?.segments?.[0]?.x < char.pos.x ? -1 : 1)
  Hero.setTrembling(hero, Hero.isShivering(hero) || (Boolean(attacker) && Hero.standsStill(hero)))
  const flown = forestSeenOff(inst, char)
  const bitten = Hero.canLook(hero) ? AppleRoll.lookAt(inst.appleRoll) : null
  const side = flown ? { dir: Math.sign(Valera.goalX(inst.valera) - char.pos.x) || hero.direction, pitch: Hero.pitchTo(hero, flown) } : way ? { dir: way, ahead: true } : bitten && !attacker ? { dir: Math.sign(bitten.x - char.pos.x) || hero.direction, pitch: Hero.pitchTo(hero, bitten) } : null
  side ? Hero.setSideLook(hero, side) : LookSpots.onUpdate(inst.lookSpots, hero, inst.k.dt(), !perched && !attacker && !FlyShake.isFaceWanted(inst.flyShake) && !AntTickle.isOn(inst.antTickle), winked)
  const first = flown ?? winked ?? (fly?.sits ? fly : null) ?? AntTickle.lookAt(inst.antTickle) ?? attacker ?? bitten
  Hero.setGaze(hero, first ?? fly ?? (way ? Hero.aheadOf(hero, way) : LookSpots.glancedAt(inst.lookSpots) ?? (inst.heroGaze ? HeroGaze.seenAhead(inst.heroGaze) : null)), Boolean(fly?.sits) && first === fly)
}
//
// Valera's head as it flies off and the camera goes after it, while the hero shows yet.
//
function forestSeenOff(inst, char) {
  const head = ValeraCine.flownAt(inst.valeraCine)
  if (!head) return null
  const { left, right } = forestGazeView(inst)
  return char.pos.x > left && char.pos.x < right ? head : null
}
//
// The head of the centipede going for him, once it shows on the screen.
//
function forestAttacker(inst) {
  const { den, predator } = inst
  if (!DenCentipede.goesForHero(den) || !shows(inst, Layers.LAYER.CENTIPEDE) || predator.obj.hidden || isForestHeroUnseen(inst)) return null
  const { left, right } = forestGazeView(inst)
  const head = predator.segments[0]
  return head.x > left && head.x < right ? head : null
}
//
// Whether any of the centipede, awake, is within `share` of HERO_DREAD of the hero, both on the ground or both down in its cave.
//
function isForestCentipedeBy(inst, char, share) {
  const { den, predator } = inst
  if (!predator?.segments?.length || predator.obj?.hidden || !shows(inst, Layers.LAYER.CENTIPEDE) || isForestHeroUnseen(inst) || (den && DenCentipede.isAsleep(den))) return false
  const { x, y } = char.pos
  const isDown = isHeroInsideForestPitCave(x, y)
  return predator.segments.some(part => Math.abs(part.x - x) < HERO_DREAD.x * share && Math.abs(part.y - y) < HERO_DREAD.y * share && isHeroInsideForestPitCave(part.x, part.y) === isDown)
}
//
// What the hero looks at with nothing else to look at: the nearest animal.
//
function createForestHeroGaze(inst) {
  const animals = {}
  return HeroGaze.create({ getAnimals: () => forestAnimals(inst, animals), worldW: WORLD_W, floorY: FLOOR_Y })
}
//
// Who is there and shown now, written into `out`.
//
function forestAnimals(inst, out) {
  const { predator, den, appleBug, runners, treeBirds, valera, chainBuoys } = inst
  out.centipede = shows(inst, Layers.LAYER.CENTIPEDE) && predator?.segments?.length && !predator.obj?.hidden ? predator : null
  out.den = den
  out.appleBug = shows(inst, Layers.LAYER.APPLE_BUG) ? appleBug : null
  out.runners = runners
  out.treeBirds = treeBirds
  out.valera = shows(inst, Layers.LAYER.VALERA) ? valera : null
  out.buoys = shows(inst, Layers.LAYER.STALK_EYES) ? chainBuoys : null
  return out
}
//
// The world the screen shows across, as the gaze wants it: up and down all of it.
//
function forestGazeView(inst) {
  const view = forestCameraViewXRange(inst.k, inst, 0)
  const all = inst.gazeView ??= { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity }
  all.left = view?.x1 ?? -Infinity
  all.right = view?.x2 ?? Infinity
  return all
}
//
// Valera runs from the hero along its stops (see
// VALERA_START_SHARE) and starts from the one saved last time — with the
// stick saved on the centipede's back, past the stops shut to it
// then (the stick itself is put there later: restoreForestLevelState).
//
function createForestValera(inst) {
  const stops = buildForestValeraStops(inst)
  const saved = get(KEY_LEVEL_STATE, null)
  const least = saved?.twigOnPredator ? stops.findIndex(stop => !stop.isShut) : 0
  inst.valeraSavedStop = Math.max(least, saved?.propellerBudStop ?? 0)
  return Valera.create({
    k: inst.k,
    stops,
    startStop: inst.valeraSavedStop,
    getHeroPos: () => isForestHeroUnseen(inst) ? null : inst.heroInst?.character?.pos ?? null,
    getEarPos: () => inst.heroInst?.character?.pos ?? null,
    getComers: () => forestComers(inst),
    getFoe: () => shows(inst, Layers.LAYER.CENTIPEDE) && (forestCentipedeOut(inst) || DenCentipede.isChasing(inst.den)) ? inst.predator.segments : null,
    isFoeChasing: () => DenCentipede.isChasing(inst.den),
    isVisible: () => shows(inst, Layers.LAYER.VALERA),
    onStab: x => inst.flowerGrab && FlowerGrab.throwEarth(inst.flowerGrab, x),
    sound: inst.sound,
    z: VALERA_Z,
    rootsZ: VALERA_ROOTS_Z
  })
}
//
// Its stops in order; one whose place is missing from the level is
// left out. The big trees' branches are behind the hero once their stick lies
// on the centipede's back, and so is its cave: it sits on none of them then, but by the bomb tree.
//
function buildForestValeraStops(inst) {
  const perch = Valera.PERCH
  const isShut = () => HorizFallTwig.isTwigOnPredator(inst.shoreFallTwigs)
  const stops = []
  const start = inst.startBranch
  start && stops.push({
    x: start.x1 + (start.x2 - start.x1) * VALERA_START_SHARE,
    y: start.y,
    perch: perch.BRANCH,
    wood: Valera.WOOD.LEFT_TREE,
    heroOn: () => isHeroOnStartBranch(inst, inst.heroInst?.character),
    isShut
  })
  stops.push({
    ...ForestCave.rockTop(WORLD_W, FLOOR_Y),
    perch: perch.GROUND,
    heroOn: () => inst.hasAppleBeenInDen,
    isShut
  })
  const shore = inst.shoreTree?.treeData?.horizBranch
  shore && stops.push({
    x: shore.x1 + (shore.x2 - shore.x1) * VALERA_BRANCH_SHARE,
    y: shore.physY,
    perch: perch.BRANCH,
    wood: Valera.WOOD.RIGHT_TREE,
    heroOn: () => isHeroOnShoreBranch(inst, inst.heroInst?.character),
    isShut
  })
  const trees = inst.earTrees?.trees ?? []
  const bombTree = trees.length ? trees.reduce((best, tree) => (tree.x > best.x ? tree : best)) : null
  bombTree && stops.push({
    x: bombTree.x - VALERA_BOMB_TREE_GAP,
    y: groundYAt(bombTree.x - VALERA_BOMB_TREE_GAP),
    perch: perch.GROUND,
    soil: VALERA_BOMB_TREE_SOIL,
    heroOn: () => HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, inst.heroInst?.character)
  })
  const flower = inst.eyeFlower
  if (!flower) return stops
  const islandX = flower.baseX + (flower.walkX2 - flower.baseX) * VALERA_ISLAND_SHARE
  stops.push({ x: islandX, y: EyeFlower.surfaceY(flower, islandX), perch: perch.GROUND, soil: VALERA_ISLAND_SOIL, drawLip: x => EyeFlower.drawLip(flower, x), isTaken: () => isHeroByIsland(inst), hoverUp: VALERA_OVER_ISLAND.up })
  return stops
}
//
// The hero has come to the flower's island and is still there (see VALERA_OVER_ISLAND).
//
function isHeroByIsland(inst) {
  const char = inst.heroInst?.character
  const stop = inst.valera?.stops.at(-1)
  if (!stop || !char?.pos || inst.deathHandled || inst.drowning || char.pos.y > stop.y + VALERA_OVER_ISLAND.under) return inst.isByIsland = false
  const isCarried = HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char) || FlowerGrab.isActive(inst.flowerGrab)
  const far = Math.abs(char.pos.x - stop.x)
  return inst.isByIsland = inst.isByIsland ? far < VALERA_OVER_ISLAND.to : isCarried && far < VALERA_OVER_ISLAND.from
}
//
// A dream bubble may come up: the hero is off the start branch and clear of the
// big trees' trunks, and the bubble fits the screen.
//
function isDreamBubbleAllowed(k, inst, char, heroX) {
  return !HeadBird.isOn(inst.headBird) && !forestAttacker(inst) && !inst.isHeroDreading && !isHeroOnStartBranch(inst, char) &&
    !isHeroTouchingBigTreeTrunk(inst, heroX) && isDreamBubbleOnScreen(k, inst, char)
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
// The birds the stalk-eyes bow to: the runners and the trees' own, each where its head is.
//
function forestEyeGuests(inst) {
  const guests = inst.eyeGuests ??= { list: [], spare: [], tell: null }
  guests.tell ??= (who, x, y) => {
    const one = guests.spare.pop() ?? { who: null, x: 0, y: 0 }
    one.who = who
    one.x = x
    one.y = y
    guests.list.push(one)
  }
  guests.spare.push(...guests.list)
  guests.list.length = 0
  RunnerBirds.tellHeads(inst.runners, guests.tell)
  TreeBirds.tellSeen(inst.treeBirds, guests.tell)
  return guests.list
}
//
// How the hero is there for the stalk-eyes to lean to: carried by the centipede he is no more on the ground than in the air.
//
function forestStance(inst, hero, char, footY) {
  const stance = inst.stance ??= { x: 0, y: 0, footY: 0, isGrounded: false, side: 0 }
  stance.x = char.pos.x
  stance.y = char.pos.y
  stance.footY = footY
  stance.isGrounded = Boolean(char.isGrounded?.()) && !HorizFallTwig.isHeroRidingPredator(inst.shoreFallTwigs, char)
  stance.side = Hero.turnedTo(hero)
  return stance
}
//
// The hero while he stands still: the flies settle on him then, but not on a big tree's
// branch, where he is behind the leaves and they would be before them.
//
function standingForestHero(inst, hero, char) {
  if (isForestHeroUnseen(inst) || !Hero.standsStill(hero) || isHeroOnStartBranch(inst, char) || isHeroOnShoreBranch(inst, char)) return null
  return hero
}
//
// Tomato burst on the ground — camera jolt, the hero by it is thrown up a little, the centipede is too and bolts from it, the ants fly apart and every bird of the forest flies up.
//
function onForestTomatoExplode(inst, x, y) {
  triggerForestCameraShake(inst)
  inst.den && !inst.predator.obj.hidden && DenCentipede.startle(inst.den, x)
  isAppleBugBomb(inst, x) && AppleBug.onBombBurst(inst.appleBug)
  inst.dangers && Dangers.onBurst(inst.dangers, x, y, inst.k.time())
  TreeBirds.startle(inst.treeBirds, x, y)
  RunnerBirds.startle(inst.runners, x)
  ChainBuoy.onBomb(inst.chainBuoys, x, true)
  inst.ants && Ants.onBurst(inst.ants, x, y)
  ForestFootParticles.spawnBlast(inst.footParticles, x, dustGroundAt(inst, x) ?? y, SOIL_DUST, at => dustGroundAt(inst, at), forestGroundHeroZ(x) + FOOT_DUST_OVER_HERO)
  kickForestHero(inst, x)
}
//
// One comes loose: Valera flies up, the stalk-eyes by its tree shut.
//
function onForestBombDrop(inst, x) {
  Valera.startle(inst.valera)
  ChainBuoy.onBomb(inst.chainBuoys, x, false)
}
//
// The bomb's kick under the hero's feet, the harder the nearer it burst: not on a branch, in the water, under the
// ground or on the centipede.
//
function kickForestHero(inst, burstX) {
  const { heroInst: hero, shoreFallTwigs } = inst
  const char = hero?.character
  if (!char?.isGrounded?.() || hero.isSquashing || inst.deathHandled || inst.drowning || inst.touchDeathHandled || FlowerGrab.isActive(inst.flowerGrab) || HorizFallTwig.isHeroRidingPredator(shoreFallTwigs, char)) return
  const { x, y } = char.pos
  const footY = y + SURFACE_DETECT_Y
  const near = 1 - Math.abs(x - burstX) / BOMB_KICK.reach
  if (near <= 0 || isHeroOnStartBranch(inst, char) || isHeroOnShoreBranch(inst, char) || isInWaterZone(inst, x, footY) || isHeroInsideForestPitCave(x, footY)) return
  const launch = BOMB_KICK.least + (BOMB_KICK.most - BOMB_KICK.least) * near
  char.jump(launch)
  hero.wasJumping = true
  hero.jumpPhase = 'jumping'
  hero.jumpCeilingBonk = false
  hero.jumpTakeoffSpeed = launch
  hero.postLandAirLock = 0
  hero.canJump = false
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
// The big trees' branches he is to climb, left to right, for where he looks as
// he stands (forest-look-spots.js): whether he has been on each is saved. One
// he is past counts as reached too: he has been on the next.
//
function forestBranchGoals(inst) {
  inst.branchGoals = [
    { branch: inst.startBranch, key: KEY_LEFT_BRANCH_REACHED, isOn: isHeroOnStartBranch },
    { branch: inst.shoreTree?.treeData?.horizBranch, key: KEY_RIGHT_BRANCH_REACHED, isOn: isHeroOnShoreBranch }
  ].filter(goal => goal.branch).map(goal => ({ ...goal, reached: get(goal.key, false) }))
  return inst.branchGoals.map((goal, i) => ({
    at: (goal.branch.x1 + goal.branch.x2) / 2,
    isReached: () => inst.branchGoals.slice(i).some(({ reached }) => reached)
  }))
}
//
// Notes the branch he stands on. The stick lying on the centipede's back fell
// off the right one under him: he has been on it, whatever is saved.
//
function noteForestBranches(inst, char) {
  const goal = inst.branchGoals.find(({ key, reached, isOn }) => !reached && (isOn(inst, char) || (key === KEY_RIGHT_BRANCH_REACHED && HorizFallTwig.isTwigOnPredator(inst.shoreFallTwigs))))
  if (!goal) return
  goal.reached = true
  set(goal.key, true)
}
//
// Left big tree: every second landing on its branch knocks a ripe apple
// loose, wherever the ones before it lie. Landings while the tree has no
// ripe apple do not count, nor does the hero first touching down where he
// spawns (level start, respawn).
//
function tickForestStartBranchFatigue(inst, char, grounded, justLanded) {
  if (!inst.heroSettledAfterSpawn) {
    inst.heroSettledAfterSpawn = grounded
    return
  }
  if (!justLanded || !grounded || !isHeroOnStartBranch(inst, char)) return
  triggerForestBranchLandingShake(inst)
  if (!hasForestRipeTreeApple(inst)) return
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
// thought bubbles keep inside it.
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
  if (!char?.pos || !shows(inst, Layers.LAYER.BIG_TREES)) return false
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
  if (isHeroOverStartBranchX(inst, footX) && footY < groundYAt(footX) - 24) return true
  return false
}
//
// Foot bursts only belong on the main forest floor — never on the start
// branch, letter logs or any other elevated wood collider.
//
function isOnForestMainGroundFoot(footX, footY) {
  const groundY = groundYAt(footX)
  return footY >= groundY - LOG_SNAP_STANDING_MAX && footY <= groundY + 36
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
  return isOnForestMainGroundFoot(footX, footY)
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
  return Boolean((earthBandByK.has(k) || EarthMerge.madeOn(k)) && parallaxRowsByK.get(k)?.has(BG_PAR_TREE1_COLOR))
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
// True while hero.js holds the pre-jump squash.
//
function forestHeroInTrampLandingPose(hero) {
  return Boolean(hero?.isSquashing)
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
// bouncing" bug: once jumpPhase resets a few frames after
// settling, such a guard silently stops firing again for as long as the hero
// stays there, exactly the "no dead zones — the whole cap must always work
// as a trampoline" requirement this must not regress.
//
function wantsTrampolineCapLaunch(inst, char, onCap, state) {
  if (!onCap || !state || state.cooldown > 0) return false
  const footY = char.pos.y + SURFACE_DETECT_Y
  if (isHeroWalkingPastTrampOnMainFloor(char, footY)) return false
  if ((char.isGrounded?.() ?? false) && isHeroFeetOnMainFloorLane(char.pos.x, footY)) return false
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
function isHeroFeetOnMainFloorLane(footX, footY) {
  return footY >= groundYAt(footX) - TRAMP_MAIN_LANE_OVER
}
function isHeroWalkingPastTrampOnMainFloor(char, footY) {
  const grounded = char.isGrounded?.() ?? false
  return grounded && isHeroFeetOnMainFloorLane(char.pos.x, footY)
}
//
// Snaps the hero onto one mushroom cap when feet tunnel through the collider.
//
function snapHeroToOneTrampolineCap(inst, char, heroX, footY, state) {
  if (!state) return
  if (inst.zones.trampsHidden) return
  if (forestHeroInTrampLandingPose(inst.heroInst)) return
  if (isHeroWalkingPastTrampOnMainFloor(char, footY)) return
  if (isHeroFeetOnMainFloorLane(heroX, footY)) return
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
  const sunkPastCap = footY > capTop + TRAMP_SNAP_BELOW && footY < trampolineCapFloorY(state) - TRAMP_MAIN_LANE_OVER
  //
  // Only a fall that already passed through the cap from above. A sideways
  // pass must not be pinned onto the pad — that left the hero standing in
  // the air beside the mushroom, then sinking through the floor.
  //
  sunkPastCap && pinHeroOnTrampolineCap(char, capTop, state)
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
// A mushroom hidden by the layers panel: collider off, the hero passes
// through to FLOOR_Y.
//
function pinHeroToMainFloorOverTrampoline(inst, char, state) {
  if (!state || !char?.pos) return
  if (!inst.zones.trampsHidden) return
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
  const floorY = groundYAt(char.pos.x)
  const sunkThroughFloor = bottomY > floorY + LOG_SNAP_STANDING_MAX
  if (!sunkThroughFloor) return
  moveForestHeroTo(char, char.pos.x, char.pos.y - (bottomY - floorY))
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
  if (!home || inst.drowning || !shows(inst, Layers.LAYER.BIG_TREES)) return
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
  if (!inst.startBranch || inst.drowning || !shows(inst, Layers.LAYER.BIG_TREES)) return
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
function snapHeroToMainGround(inst, char, heroX, footY) {
  if (inst.drowning) return
  //
  // Never over the cave's mouth or within it — there the hero is to fall, or
  // stands on the cave's own floor.
  //
  if (heroX < LEFT_MARGIN + 8 || heroX >= ForestCave.mouthLeftX(WORLD_W) - 16 || isHeroInsideForestPitCave(heroX, footY)) return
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
  const floorY = bearingYAt(inst, heroX)
  if (bottomY <= floorY + LOG_SNAP_STANDING_MAX) return
  //
  // Feet under the floor line, including a shallow sink beside a mushroom.
  //
  if (bottomY <= floorY + MAIN_GROUND_SINK_RESCUE_MAX) {
    moveForestHeroTo(char, char.pos.x, char.pos.y - (bottomY - floorY))
    char.vel && char.vel.y > 0 && (char.vel.y = 0)
  }
}
//
// Keeps the hero standing on the start branch (prevents fall-through).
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
  const branch = inst.startBranch
  const heroX = char.pos.x
  const footY = char.pos.y + SURFACE_DETECT_Y
  const grounded = typeof char.isGrounded === 'function' && char.isGrounded()
  const jumping = hero?.jumpPhase === 'jumping'
  const over = branch && heroX >= branch.x1 - LOG_SNAP_X_SLACK && heroX <= branch.x2 + LOG_SNAP_X_SLACK
  //
  // Standing on the branch, Kaplay owns the pose; a jump over it must not be
  // pinned at its apex.
  //
  if (!over || (jumping && !grounded) || (grounded && footY <= branch.y + LOG_SNAP_STANDING_MAX)) {
    inst.logHoverFrames = 0
    return
  }
  //
  // Anti-tunnel: only deep sinks (its thin collider over the lake must not
  // let him through). Shallow overlap is normal landing contact.
  //
  if (footY > branch.y + LOG_SNAP_DEEP_SINK && footY <= branch.y + LOG_SNAP_BELOW) {
    settleHeroOnLog(inst, char, branch.y)
    inst.logHoverFrames = 0
    return
  }
  //
  // Hover watchdog: only a genuinely stuck hero stays motionless above the
  // branch for several consecutive frames — pull him down onto it.
  //
  const suspended = footY < branch.y - LOG_SNAP_TOLERANCE && footY >= branch.y - LOG_HOVER_BAND && velY < 1 && !grounded
  if (!suspended || jumping || hero?.wasJumping) {
    inst.logHoverFrames = 0
    return
  }
  inst.logHoverFrames += 1
  if (inst.logHoverFrames >= LOG_HOVER_FRAMES) {
    settleHeroOnLog(inst, char, branch.y)
    inst.logHoverFrames = 0
  }
}
//
// Pins the hero on a log top with a 1 px embed so Kaplay keeps him grounded
// (exact surface placement left isGrounded false → jump squash never fired).
// postLandAirLock blocks a snap-induced second crouch.
//
function settleHeroOnLog(inst, char, platTop) {
  const hero = inst.heroInst
  if (hero?.isSquashing) return
  char.pos.y = platTop - SURFACE_DETECT_Y + WOOD_LOG_SNAP_EMBED
  if (char.vel) char.vel.y = 0
  if (!hero) return
  hero.postLandAirLock = Math.max(hero.postLandAirLock || 0, POST_LAND_AIR_LOCK_FOREST)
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
  const sinkTargetY = drownStandY(inst, inst.drownToX)
  const fromY = inst.drownSinkY
  inst.drownSinkFromY = fromY
  inst.drownSinkEndY = sinkTargetY
  inst.drownSinkTween?.cancel?.()
  if (inst.drownSlide) {
    beginDrownSlide(inst)
    return
  }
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
  const dropSec = Math.max(0, floorY - fromY) / DROWN_DESCEND_SPEED
  const sinkFromY = Math.max(fromY, floorY)
  const spent = dropSec + Math.max(0, sinkTargetY - sinkFromY) / DROWN_UNIFIED_SINK_SPEED
  const standTillGone = () => {
    inst.drownSinkTween = k.wait(Math.max(0, DROWN_MAX_SEC - spent), () => !inst.deathHandled && finishDrowning(inst))
  }
  runSinkPhase(fromY, floorY, DROWN_DESCEND_SPEED, () => runSinkPhase(sinkFromY, sinkTargetY, DROWN_UNIFIED_SINK_SPEED, standTillGone))
}
//
// The hero dropped onto the lake's edge, then sliding down it on his back;
// where that ends he lies till he is gone.
//
function beginDrownSlide(inst) {
  const { k, drownSlide } = inst
  const fromY = drownSlide.y
  const bedY = drownFootingY(inst, drownSlide.x) - Hero.HERO_FEET_OFFSET_Y
  const dropSec = Math.max(0, bedY - fromY) / DROWN_DESCEND_SPEED
  const slide = () => {
    inst.drownSinkTween = k.tween(0, 1, drownSlide.sec, LakeSlide.place.bind(null, drownSlide), k.easings.linear)
    inst.drownSinkTween.onEnd(() => {
      inst.drownSinkTween = k.wait(Math.max(0, DROWN_MAX_SEC - dropSec - drownSlide.sec), () => !inst.deathHandled && finishDrowning(inst))
    })
  }
  if (dropSec <= 0) {
    slide()
    return
  }
  inst.drownSinkTween = k.tween(fromY, bedY, dropSec, y => (drownSlide.y = y), k.easings.linear)
  inst.drownSinkTween.onEnd(slide)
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
  if (!isOnForestMainGroundFoot(footX, footY)) return
  ForestFootParticles.spawnLanding(
    inst,
    footX,
    footY,
    SOIL_DUST,
    x => dustGroundAt(sceneInst, x),
    1,
    forestGroundHeroZ(footX) + FOOT_DUST_OVER_HERO
  )
}
//
// What the soil kicked up, a feather or a leaf falls on: the soil's edge as it is painted, the low stones on it too (asked once a px), the cave's
// floor past its mouth; over the lake nothing.
//
function dustGroundAt({ lakeX2, appleGround, groundLine, den, dustGround }, x) {
  if (x <= lakeX2) return null
  if (x > den.mouthX) return appleGround.at(x)
  const col = Math.round(x)
  let y = dustGround.get(col)
  y === undefined && dustGround.set(col, (y = ForestGroundLine.surfaceY(groundLine, col, groundYAt(col), 0)))
  return y
}
//
// The layer the hero is on where he stands on the ground: the dust from under his feet keeps to it too, so
// the same stones and grass hide both.
//
function forestGroundHeroZ(x) {
  return x > BUG_HOLE_HERO_FRONT_X1 && x < BUG_HOLE_HERO_FRONT_X2 ? BUG_HOLE_FRONT_Z : CFG.visual.zIndex.player
}
//
// The layers panel's hooks into the level (forest-layers.js create).
//
function forestLayersCfg(inst) {
  return { k: inst.k, level: inst, onLines: () => showForestLayers(inst), onPlace: (spot, on) => placeForestHero(inst, spot, on), onCave: () => goToCave(inst) }
}
//
// The panel's button to the cave: there at once, the forest kept as it is and
// not marked completed.
//
function goToCave(inst) {
  if (inst.isLeavingToCave || FlowerGrab.isActive(inst.flowerGrab)) return
  inst.isLeavingToCave = true
  createLevelTransition(inst.k, FLOWER_GRAB_TRANSITION_FROM)
}
//
// Whether a layer is shown (always, with no panel and while the level is
// being built).
//
function shows(inst, key) {
  return Layers.shows(inst?.layers ?? null, key)
}
//
// What hangs on a tree goes with it.
//
function showsApples(inst) {
  return shows(inst, Layers.LAYER.APPLES) && shows(inst, Layers.LAYER.BIG_TREES)
}
function showsBombs(inst) {
  return shows(inst, Layers.LAYER.BOMBS) && shows(inst, Layers.LAYER.BOMB_TREES)
}
function showsStick(inst) {
  return Boolean(inst.shoreFallTwigs) && (shows(inst, Layers.LAYER.BIG_TREES) || !HorizFallTwig.hangingAt(inst.shoreFallTwigs))
}
//
// What is shown by the level's own switches, as the panel's boxes have it.
//
function showForestLayers(inst) {
  inst.zones.trampsHidden = !shows(inst, Layers.LAYER.TRAMPOLINES)
  inst.chainBuoys && (inst.chainBuoys.hidden = !shows(inst, Layers.LAYER.STALK_EYES))
  inst.fruitLayers.forEach(layer => (layer.hidden = !showsApples(inst)))
  inst.leftCrown && (inst.leftCrown.hidden = !shows(inst, Layers.LAYER.BIG_TREES))
  applyLayerVisibility(inst)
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
// The panel's "hidden hero", or its way to the cave taken: nothing sees or
// hurts him.
//
function isForestHeroHidden(inst) {
  return Boolean(inst.isLeavingToCave) || Layers.isOn(inst.layers, Layers.LAYER.HIDDEN_HERO)
}
//
// One of the panel's hero's boxes ticked (he is put at its place) or
// unticked (at the level's start), while he is in play.
//
function placeForestHero(inst, spot, on) {
  const char = inst.heroInst?.character
  if (!char?.exists?.() || inst.drowning || inst.deathHandled || inst.touchDeathHandled || FlowerGrab.isActive(inst.flowerGrab)) return
  inst.shoreFallTwigs && HorizFallTwig.snapHeroPredatorTwigRide(inst.shoreFallTwigs, null, inst.heroInst)
  const x = on ? forestSpotX(inst, spot) : inst.forestFirstStartGroundSpawnX
  moveForestHeroTo(char, x, groundStandY(x))
  char.vel && (char.vel.x = 0, char.vel.y = 0)
  char.hidden = false
  inst._inForestPitCave = false
  inst.pitCaveHeroForeground = false
  snapForestCameraToHero(inst.camera, inst.heroInst)
}
function forestSpotX(inst, spot) {
  if (spot === Layers.HERO_SPOT.LAKE_SHORE) return inst.lakeX2 + SPOT_SHORE_GAP
  return ForestCave.mouthLeftX(WORLD_W) - SPOT_PIT_GAP
}
//
// Shows the crawler unless the layers panel hides it.
//
function syncForestPredatorVisibility(inst) {
  const pred = inst.predator
  pred?.obj &&
    (pred.obj.hidden = !shows(inst, Layers.LAYER.CENTIPEDE))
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
  const inCave = isHeroInsideForestPitCave(char.pos.x, footY)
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
  if (!pit) return
  if (inst.pitCaveHeroForeground) return
  if (isHeroInsideForestPitCave(char.pos.x, footY)) {
    char.z = CFG.visual.zIndex.player + 24
    return
  }
  const inMouthX = char.pos.x >= ForestCave.mouthLeftX(WORLD_W) && char.pos.x < ForestCave.rockX(WORLD_W)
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
  let targetZ = forestGroundHeroZ(ch.pos.x)
  //
  // The left tree covers the hero on the branch, in the whole flight of a
  // jump from it (until he lands somewhere else) and in the air over the
  // branch on his way onto it, and in the whole flight of a
  // branch-trampoline bounce; only standing on the cap lifts him above it.
  //
  inst.branchJumpBehind = isHeroBranchJumpBehind(inst, ch, onBranch)
  const behindLeftTree = onBranch || inst.branchJumpBehind || inst.branchTrampBounceAir
  behindLeftTree && (targetZ = CFG.visual.zIndex.platforms - 3)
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
  LakeWade.isWading(inst.wade, ch.pos.x, footY) && (targetZ = FOREST_DROWN_HERO_UNDERWATER_Z)
  !inst.pitCaveHeroForeground &&
    isHeroInsideForestPitCave(ch.pos.x, footY) &&
    (targetZ = CFG.visual.zIndex.player + 24)
  ch.z !== targetZ && (ch.z = targetZ)
}
//
// A trampoline mushroom the centipede is at (any body part within
// TRAMP_PREDATOR_REACH of its cap) draws just under the centipede's layer,
// whatever layer that is: the mushroom is always behind it. Away from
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
  ;[PAR_LAYER_MID, PAR_LAYER_NEAR].forEach(layer => Object.assign(layer, { worldY: parTreeRowWorldY(), worldH: parTreeRowWorldH() }))
}
