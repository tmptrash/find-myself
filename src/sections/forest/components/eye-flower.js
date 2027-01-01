import { CFG } from '../../../cfg.js'
import * as VineShape from '../utils/forest-vine-shape.js'
import * as StripBundle from '../../../utils/strip-bundle.js'
import * as Picture from '../utils/forest-eye-flower-picture.js'
import * as StalkBark from '../utils/forest-stalk-bark.js'
import * as HeroLegs from '../../../utils/hero-legs.js'
import { createSeededRandom, nextSeed } from '../../../utils/seeded-random.js'
import { hillBounds, hillTopY } from '../../../utils/hill-shape.js'
import * as PlantSway from '../utils/forest-plant-sway.js'
import { ensureStaticDecorSprite, isWorldSpanInView, staticBakeHolder } from '../utils/forest-static-bake.js'
import * as SoilSeam from '../utils/forest-soil-seam.js'
import { drawForestPlant, measureForestPlant } from '../utils/forest-plants.js'
import * as IslandStones from '../utils/forest-island-stones.js'
import * as BakeCache from '../../../utils/bake-cache.js'

//
// Hill island in the left lake carrying a doll's-eyes bush: a stalk of the
// thorny bark (forest-stalk-bark.js) whose top branches into short stems of it, each holding a white eye-berry with a
// dark pupil, over long toothed leaves. The closer the hero comes, the harder
// the whole bush bends and stretches to him, and every berry watches him.
//
// The island runs off the left edge of the playfield (its left part sits under
// the frame) and is a heap of the forest's painted mossy stones
// (forest-island-stones.js): a flat crest under the frame, then a slope
// ISLAND_SLOPE_W px wide that slides into the lake instead of a cut bank.
//
// The crest reaches ISLAND_GROW_W px further right than it first did, and
// the bush, the island's plants and the grab's hole (flower-grab.js) moved
// right with it: on a phone held sideways its camera cut-out hides the
// screen's left edge, where they stood.
//
const ISLAND_GROW_W = 30
const ISLAND_W = 275 + ISLAND_GROW_W
const ISLAND_OFFSCREEN_W = 80
const ISLAND_ABOVE_WATER = 28
const ISLAND_BELOW_WATER = 30
const ISLAND_SLOPE_W = 116
//
// The crest runs on ISLAND_PAST_FRAME_W px further left, past the world's
// side, so a camera that looks past the playfield's left edge (a film of
// Valera on the island) finds the island going on, not cut off. Its slope
// into the lake keeps its width (see buildIslandHill).
//
const ISLAND_PAST_FRAME_W = 260
//
// Walkable span ends once the slope has dropped this far below the crest, so
// the hero never hovers over the descending bank.
//
const ISLAND_WALK_DROP = 4
const ISLAND_SAMPLE_STEP = 2
const ISLAND_BAKE_PAD = 4
const ISLAND_DECOR_UP = 96
const ISLAND_BAKE_SEED = 0x65796566
const ISLAND_BAKE_SLOT = 'island'
const ISLAND_BAKE_KEY = 'v14'
const ISLAND_BAKE_BELOW_WATER = 10
//
// Rock-to-soil seam: centred this far under the water line so even its
// highest tongue stays below the ground line (water line + 8 px); the last
// stretch before the shore eases up to ISLAND_BAKE_BELOW_WATER.
//
const ISLAND_SEAM_BELOW_WATER = 21
const ISLAND_SEAM_INDEX = 7
const ISLAND_SEAM_SHORE_BLEND = 24
//
// Plants stop above the lake surface; the stones go lower.
//
const ISLAND_GREENERY_ABOVE_WATER = 12
//
// Surface dressing, placed by offset from the lake's left edge (negative = under
// the frame; all moved ISLAND_GROW_W right). Same painters as the forest floor
// right of the tree. Each is rooted PLANT_BEHIND px behind the stones' top.
//
const KIND = { FERN: 'fern', PLUME: 'plume' }
const ISLAND_PLANTS = [
  { kind: KIND.FERN, dx: -34, size: 60 },
  { kind: KIND.PLUME, dx: -6, size: 42 },
  { kind: KIND.FERN, dx: 7, size: 48 },
  { kind: KIND.PLUME, dx: 42, size: 36 },
  { kind: KIND.FERN, dx: 53, size: 52 },
  { kind: KIND.PLUME, dx: 69, size: 30 }
]
const ISLAND_TUFT_STEP = 13
const ISLAND_TUFT_CHANCE = 0.55
const PLANT_BEHIND = 9
//
// Island sits under the lake fill (LAKE_Z = 12) so the water hides its
// submerged half; the plant draws just behind the hero.
//
export const ISLAND_Z = 11.8
const PLANT_Z = CFG.visual.zIndex.player - 0.5
//
// The edge over what is run into it (drawLip): `half` px to either side, its top `under` px below that of its painted moss, uneven by `rough` px
// (`waves`: how many px long each of its waves is), down to `deep` px below it, a corner every `step` px.
//
const LIP = { half: 15, under: 10, rough: 1.3, waves: [9.4, 4.3], deep: 30, step: 1 }
//
// Static collider over the walkable top (hidden far away while the plant is off).
//
const COLLIDER_H = 10
//
// Walkable box extends past the hill crest on the right, over the last slab of
// the heap. Its top sits COLLIDER_DROP px under the crest: the hero stands on
// the stones, his soles in their moss.
//
const COLLIDER_EXTEND_RIGHT = 52
const COLLIDER_DROP = 3
//
// Painted soil line (grab hole, landing crumbs) sits this far under the
// mossy crest, above the waterline collider.
//
const SOIL_LINE_DROP = 14
const COLLIDER_HIDE_POS = -5000
const STAND_X_SLACK = 6
const STAND_ABOVE = 14
const STAND_BELOW = Math.min(ISLAND_ABOVE_WATER, HeroLegs.LEG_TOP_HEIGHT) + 14
//
// A swimming centipede's head stops this far past the island's waterline
// point, so its snout rests right against the slope.
//
const PREDATOR_CLEAR_X = 10
//
// Past the collider the grab still takes the hero anywhere up to a little
// past the centipede's stop line: a short hop off the stick lands in that
// strip with the body against the painted shore, and it must read as "on
// the island".
//
const BANK_BODY_REACH = 28
//
// Hero body height: feet below the collider top by less than this put the
// body against the collider's right side.
//
const SIDE_WALL_HERO_H = 74
//
// Plant root just right of the frame (and ISLAND_GROW_W further), so the
// flower and its buds are on screen.
//
const PLANT_BASE_DX = ISLAND_OFFSCREEN_W + 22 + ISLAND_GROW_W
const PLANT_BASE_SINK = 2
//
// Whole bush leans toward the hero as he approaches (0 = standing like an
// ordinary plant, 1 = stretched almost to him). Distances are from the plant
// root to the hero; the lean comes on softly (LEAN_SPRING), never snaps.
//
const LEAN_FAR = 1300
const LEAN_NEAR = 600
//
// Stretched blades and the stem bow upward over the water: each is a circular
// arc whose chord points at its target and whose half-turn is this angle.
//
const LEAN_ARC_HALF = 0.42
const LEAN_MIN_LEN_FRAC = 0.6
//
// Nothing stretches past this gap short of the big tree.
//
const REACH_TREE_GAP = 70
//
// Stem: an arc drooping toward the lake at rest; leaning, it stretches so the
// berry cluster stops just short of the hero (berries + a small gap).
//
const STEM_SEGMENTS = 14
const STEM_LEN = 156
const STEM_REST_BEND = 2
const STEM_BEND_POW = 1.6
const STEM_SWAY_AMP = 0.08
const STEM_SWAY_SPEED = 0.9
const STEM_HERO_GAP = 104
//
// Main stalk — at full lean its tip stops at this fraction of the lake
// width (blades may reach farther).
//
const STEM_LAKE_REACH_FRAC = 0.5
const STEM_W_BASE = 8
const STEM_W_TIP = 5
const STEM_JOINT = STEM_LEN / STEM_SEGMENTS
const STEM_KIN = 0.37
//
// What the dark rim adds to a vine's or a leaf's width (px).
//
const RIM_W = 2
const RAD_TO_DEG = 180 / Math.PI
//
// Eye-berries on short stems branching off the upper stalk, like the
// doll's-eyes reference: big berries on long stems at the top, smaller ones
// lower down. `at` is where the stem leaves the stalk (0 = root, 1 = tip),
// `turn` its angle off the stalk heading (negative = left of it), `len` the
// stem length and `r` the berry radius.
//
const BERRIES = [
  { at: 1, turn: -0.3, len: 26, r: 10, phase: 0.3 },
  { at: 1, turn: 0.45, len: 20, r: 8.5, phase: 1.1 },
  { at: 0.95, turn: -1, len: 38, r: 9.5, phase: 2.4 },
  { at: 0.91, turn: 1.05, len: 40, r: 10, phase: 0.8 },
  { at: 0.86, turn: -0.6, len: 18, r: 6, phase: 1.9 },
  { at: 0.82, turn: 0.7, len: 22, r: 7, phase: 2.9 },
  { at: 0.77, turn: -1.15, len: 32, r: 8.5, phase: 0.5 },
  { at: 0.72, turn: 1.1, len: 18, r: 5.5, phase: 1.5 },
  { at: 0.67, turn: -0.8, len: 22, r: 6.5, phase: 2.2 },
  { at: 0.62, turn: 0.95, len: 26, r: 7, phase: 3.1 },
  { at: 0.56, turn: -1, len: 15, r: 5, phase: 0.1 },
  { at: 0.52, turn: 0.85, len: 17, r: 5.5, phase: 1.7 }
]
const BERRY_STEM_SEGMENTS = 4
const BERRY_STEM_W_BASE = 5
const BERRY_STEM_W_TIP = 4
//
// Berry stems curl upward toward their tips and sway on their own.
//
const BERRY_STEM_CURL = 0.45
const BERRY_SWAY_AMP = 0.12
const BERRY_SWAY_SPEED = 1.4
//
// Berry look: a painted ball and one pupil off centre. Pupils drift
// at rest and lock onto the hero as the bush wakes (openness).
//
const BERRY_CONTOUR_W = 1.5
const BERRY_PUPIL_FRAC = 0.48
const BERRY_LOOK_FRAC = 0.4
//
// Bent down to a hero low over the lake, the stalk, the leaves and every eye stay over its water: nothing of them comes
// nearer its line than OVER_WATER px (its waves reach that high) — a stem is lifted the more the farther out along it.
//
const OVER_WATER = 9
const BERRY_REST_LOOK = Math.PI / 2
const BERRY_REST_LOOK_SPREAD = 1.2
//
// Openness follows distance from hero to the berry cluster (far = asleep).
//
const OPEN_FAR = 850
const OPEN_NEAR = 450
const OPEN_SPEED = 1.2
//
// The bush's long toothed leaves. `follow` is how far a blade turns toward
// the hero at full lean (back blades on the far side barely move), `reach` the
// share of the root-to-hero distance it stretches over.
//
const BLADES = [
  { dx: -14, angle: -2.55, len: 70, phase: 0.4, follow: 0.25, reach: 0.18 },
  { dx: -9, angle: -2.2, len: 92, phase: 1.3, follow: 0.45, reach: 0.3 },
  { dx: -5, angle: -1.9, len: 64, phase: 2.2, follow: 0.6, reach: 0.38 },
  { dx: -2, angle: -1.65, len: 104, phase: 0.2, follow: 0.75, reach: 0.5 },
  { dx: 2, angle: -1.4, len: 96, phase: 0.9, follow: 0.9, reach: 0.62 },
  { dx: 5, angle: -1.15, len: 84, phase: 2.8, follow: 1, reach: 0.72 },
  { dx: 8, angle: -0.9, len: 76, phase: 1.9, follow: 1, reach: 0.58 },
  { dx: 11, angle: -0.6, len: 58, phase: 3.4, follow: 0.85, reach: 0.42 }
]
const BLADE_SEGMENTS = 14
const BLADE_REST_BEND = 0.35
const BLADE_SWAY_AMP = 0.05
const BLADE_SWAY_SPEED = 1.3
//
// Grab sequence (timeline in flower-grab.js). Red vines uncurl from the
// foot of the bush: they coil back, whip out on curved paths one after
// another, wind round and round the hero and drag him under; the stem
// rears, lunges and wobbles on damped springs. Everything integrates in
// fixed sub-steps so the motion is the same at any frame rate.
//
export const GRAB_PHASE = {
  AWARE: 'aware',
  STRIKE: 'strike',
  LIFT: 'lift',
  HOLD: 'hold',
  PULL: 'pull',
  DRAG: 'drag',
  RELEASE: 'release'
}
const GRAB_STEP = 1 / 240
const GRAB_MAX_DT = 1 / 20
const GRAB_TURN_SEC = 0.35
//
// Per vine: root offset from the plant's foot, how it rests curled in the
// bush (angle, length), strike delay (staggered, never in sync), where its
// coil starts on the hero's body (px from the middle of his body's
// picture, negative = up; every coil kept on the body itself — under his
// eyes, none round his dangling legs: in two belts, GRIPS), coil direction and how many turns
// it winds (few: his body shows between them), bow of the reach arc (sign
// = over / under swing), wind-up scale and thickness.
//
const GRAB_VINES = [
  { dx: 6, angle: -1.25, restLen: 52, delay: 0, bandDY: -7, wrapDir: 1, turns: 1.5, bow: 0.95, windup: 1, w: 4.5 },
  { dx: -2, angle: -1.5, restLen: 48, delay: 0.06, bandDY: -5.5, wrapDir: -1, turns: 1.2, bow: -0.6, windup: 0.8, w: 4 },
  { dx: 10, angle: -1.1, restLen: 56, delay: 0.11, bandDY: 5, wrapDir: -1, turns: 1, bow: 1.2, windup: 1.2, w: 3.6 },
  { dx: 2, angle: -1.35, restLen: 46, delay: 0.17, bandDY: 7, wrapDir: 1, turns: 1.4, bow: -0.85, windup: 0.9, w: 4 },
  { dx: -6, angle: -1.7, restLen: 50, delay: 0.23, bandDY: -3.5, wrapDir: 1, turns: 1.1, bow: 0.7, windup: 1.1, w: 3.4 }
]
//
// A vine is many short links (plastic, not a rod): the reach part is an arc
// (utils/forest-vine-shape.js), the last links, loose, curl like a young fern's
// tip and become the coil round the hero.
//
const GRAB_REACH_SEGMENTS = 24
const GRAB_WRAP_SEGMENTS = 22
const GRAB_VINE_SEGMENTS = GRAB_REACH_SEGMENTS + GRAB_WRAP_SEGMENTS
const GRAB_VINE_LIFT = 4
const GRAB_VINE_TIP_W = 1.6
//
// Soft follow: every link chases its spot on a spring that is stiff at the
// root and at the grip and loose in the middle and at the loose end, so the
// vine lags, overshoots and ripples; link lengths are then restored (a rope, not
// rubber). It is drawn with its bends rounded, never folded.
//
const GRAB_SOFT_K_ROOT = 900
const GRAB_SOFT_K_MID = 140
const GRAB_SOFT_C = 16
const GRAB_SOFT_LEN_PASSES = 2
const GRAB_GRIP_LINKS = 2
const GRAB_GRIP_LOOSE = 0.55
//
// Coil: a band around the body seen slightly from above (flat ellipse)
// that winds down the body over its turns (GRAB_BAND_SPIRAL px from its
// first link to its tip); links on its lower half pass in front of him.
// Across, it lies right on his contour — his body's outline as it is
// drawn: GRAB_HERO_HALF_W px either side of its picture's middle,
// rounded off over GRAB_HERO_DOME_Y (his head a half circle of that
// radius) — in the very frame his picture is drawn in (about its middle,
// prey.bodyY; turned as he swings — turned about another point, the
// coils slid off him as he swung) and GRAB_BAND_IN px inside it: pressed
// into him a little on both sides. He is narrowed right under them, by prey.pinch of his width at the middle of each
// belt (GRIPS: px from his picture's middle) and not at all GRIP_HALF px off it, and is as tall as ever (gripWidth).
//
const GRAB_HERO_HALF_W = 18
const GRAB_HERO_DOME_Y = -11
const GRAB_BAND_IN = 1
const GRAB_BAND_RY = 2.5
const GRAB_BAND_SPIRAL = 3
const GRIPS = [-4, 8]
const GRIP_HALF = 9
const TAU = Math.PI * 2
const HALF = 0.5
const GRAB_WRAP_SEC = 0.2
const GRAB_UNWRAP_SEC = 0.35
const GRAB_HOLDING_WRAP = 0.85
const GRAB_SQUEEZE = 0.12
const GRAB_SQUEEZE_PULSE = 0.06
const GRAB_SQUEEZE_PULSE_SPEED = 9
//
// Anticipation: tips draw back away from the hero and up before the strike.
//
const GRAB_WINDUP_BACK = 34
const GRAB_WINDUP_UP = 24
//
// Tip springs (stiffness, damping) — soft coil-back, snappy overshooting
// strike, lazy retreat out of the soil afterwards.
//
const GRAB_TIP_SPRING = {
  windup: { k: 55, c: 9 },
  strike: { k: 340, c: 15 },
  release: { k: 26, c: 6 }
}
//
// Strike path: the target starts displaced sideways and slides onto the grip,
// so the tip travels a curve; the catch radius grows if a tip lags behind.
//
const GRAB_STRIKE_ARC_PX = 70
const GRAB_STRIKE_ARC_SEC = 0.22
const GRAB_CATCH_PX = 9
const GRAB_CATCH_GROW_PER_SEC = 120
//
// The reach's length follows the distance to its target with some slack, which
// bows it (more or less by the vine's own bow, not a rigid rod): coiled while
// waiting, taut while hauling. A slow wave runs in it: WOBBLE of its reach.
//
const GRAB_LEN_SLACK = { aware: 1.25, strike: 1.18, lift: 1.08, hold: 1.04, pull: 1, drag: 1, release: 1.2 }
const GRAB_LEN_SPRING = { k: 260, c: 24 }
const GRAB_WOBBLE_SPEED = 7
const GRAB_WOBBLE = 0.035
//
// The loose end's curl (rad a link, each at most TAIL_LINK px): tight as it lies
// in wait, thrown open at the strike; it comes to it at GRAB_CURL_RATE a second.
//
const GRAB_CURL = { aware: 0.2, strike: 0.035 }
const GRAB_CURL_RATE = 9
//
// Stem springs: tilt (radians, positive = toward the hero and down) and
// length multiplier. The plant crouches back, lunges at the strike, leans
// back with the weight, trembles before the pull, slams down over the hole,
// heaves there at every tug, then settles with a loose, wobbling follow-through.
//
const GRAB_BODY = {
  aware: { tilt: -0.2, stretch: 0.88, k: 70, c: 9 },
  strike: { tilt: 0.1, stretch: 1.12, k: 140, c: 10 },
  lift: { tilt: -0.16, stretch: 1.04, k: 110, c: 12 },
  hold: { tilt: -0.22, stretch: 0.94, k: 160, c: 14 },
  pull: { tilt: 0.34, stretch: 0.72, k: 260, c: 16 },
  drag: { tilt: 0.16, stretch: 0.9, k: 55, c: 5 },
  release: { tilt: 0.05, stretch: 0.96, k: 26, c: 3 }
}
const GRAB_STRIKE_TILT_KICK = 2.4
const GRAB_PULL_TILT_KICK = 4
const GRAB_HOLD_TREMBLE = 120
const GRAB_AIM_SPRING = { k: 90, c: 15 }
//
// While the hero is hauled the stem aims no lower than this above the ground
// line, and stalk and berries are held above it (the lake under the island
// is see-through).
//
const GRAB_AIM_ABOVE_GROUND = 44
const GRAB_STEM_CLEAR = 4
const GRAB_HEAD_CLEAR = 34
const GRAB_BERRY_CLEAR = 12
const GRAB_STEM_GAP = 64
const GRAB_LEAN_SPEED = 2.5
const GRAB_OPEN_SPEED = 3.2
const GRAB_BLADE_TILT_FOLLOW = 0.6
//
// Coils that pass in front of the hero draw over him; the grabbed hero is
// drawn just behind the island (flower-grab), so the coils sit above both,
// still under the lake fill.
//
const GRAB_FRONT_Z = ISLAND_Z + 0.18
//
// The hero is dragged under, the plant stays where it grows, bent over the
// hole: its vines alone go down the cut after him, paid out as he sinks —
// from its foot up over the turf (HOLE_HUMP px and up to HUMP_RANGE more), over
// the cut's lip and down between its walls (HOLE_LANE of the way to them at the
// most), a slow ripple running down them (HOLE_WAVE); held out by the hole's own
// way within HOLE_IN px under the lip. At every tug on him the plant heaves (TUG).
// No two go down side by side: from its lane at the lip each strays by two long
// bends of its own (STRAY: how far, in shares of the lane's room; rad a px down;
// rad/s they slide), over WAY_IN px coming to all of that, now by one wall, now by
// the other, across its neighbours; it comes to the hero from its own HOLE_TIP_EASE
// to TIP_EASE_RANGE px more over him.
// He dropped, each vine opens where it held him and draws itself back up out
// of the hole after a pause of its own (VINE_BACK: s, px/s², px/s at the most,
// by spells of PULSE rad/s), its loose end trailing by links no longer than
// TAIL_LINK px, curling (TAIL_CURL rad a link), and coils up in the bush again.
//
const HOLE_HUMP = 14
const HUMP_RANGE = 14
const HOLE_LANE = 0.56
const HOLE_IN = 34
const HOLE_WAVE = { px: 2.4, turn: 0.055, hz: 5 }
const HOLE_TIP_EASE = 26
const TIP_EASE_RANGE = 34
const HOLE_SLACK = 1.03
const STRAY = [
  { far: 0.62, farRange: 0.3, turn: 0.022, turnRange: 0.012, slide: 0.35 },
  { far: 0.2, farRange: 0.16, turn: 0.044, turnRange: 0.014, slide: -0.6 }
]
const STRAY_APART = 0.382
const STRAY_CHANCE = 0.12
const WAY_IN = 46
const TUG = { tilt: 2.1, stretch: 1.5 }
const VINE_BACK = { wait: 0.12, waitRange: 0.45, speedUp: 520, most: 300, pulse: 9, pulseShare: 0.45 }
const TAIL_LINK = 3.4
const TAIL_CURL = 0.1
const VINE_LANE_DX = 12
//
// Nothing of the plant moves as one stiff piece. Its lean and what it leans at
// come on and settle on soft springs (LEAN_SPRING, LEAN_AIM_SPRING: no faster than
// LEAN_AIM_MOST px/s); as the stalk turns, its top trails behind and whips over
// (WHIP); every eye swings on its stem by its own weight as the stalk jerks
// under it (BERRY_SWING: `heavy` of the jerk, bent by `most` rad at the most);
// every leaf gives after the stalk in its own time (BLADE_SWING), its tip
// trailing (BLADE_TRAIL). The breath it
// sways with is two waves that never fall together (SWAY_2: the second one's
// pace and share).
//
const LEAN_SPRING = { k: 1.6, c: 2.5 }
const LEAN_REST = 0.002
const LEAN_AIM_SPRING = { k: 5, c: 4.2 }
const LEAN_AIM_MOST = 160
const WHIP = { share: 0.16, most: 0.8, k: 70, c: 7 }
const BERRY_SWING = { heavy: 0.55, most: 0.8, k: 110, c: 6.5, jerkMost: 900 }
const BLADE_SWING = { k: 42, kRange: 70, c: 5.5 }
const BLADE_TRAIL = 0.06
const SWAY_2 = { pace: 1.73, share: 0.45 }
//
// The eyes do not slide after the hero: each looks at where he was, holds it
// for GAZE_HOLD..+GAZE_RANGE s (GAZE_QUICK of that once it has seized him), then
// darts there (GAZE_RATE per s), a little off now and then (GAZE_OFF rad).
//
const GAZE_HOLD = 0.12
const GAZE_RANGE = 0.5
const GAZE_QUICK = 0.4
const GAZE_RATE = 22
const GAZE_OFF = 0.16
//
// Each eye blinks at a pace of its own: every `gap` s or so (`vary` of it more or less each time), a blink of `sec` s.
//
const BLINK = { gap: { least: 1.4, range: 5 }, sec: { least: 0.2, range: 0.22 }, vary: 0.45 }
//
// Scratch points for the vines' way and coil sampling (no per-segment allocations).
//
const WAY_PT = { x: 0, y: 0 }
const COIL_PT = { x: 0, y: 0, front: false }
const SOFT_DT = 1 / 240
//
// The plant is skipped while every point of it is this far off the visible
// span (its widest blade or berry stays inside the pad).
//
const DRAW_CULL_PAD = 24

/**
 * Loads the plant's pictures, before create().
 * @param {Object} k - Kaplay inst
 * @returns {Promise<void>}
 */
export async function load(k) {
  await Promise.all([Picture.load(k), StalkBark.load()])
}

/**
 * Creates the island, its walkable collider and the eye-flower plant.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - Island centre X (see islandWorldX)
 * @param {number} cfg.waterY - Lake surface Y at rest
 * @param {number} cfg.lakeX1 - Lake left edge (world X)
 * @param {number} cfg.lakeX2 - Lake right edge (world X)
 * @param {number} cfg.reachTriggerX - Big tree X: stretched blades and the flower head never pass just short of it
 * @param {function(): ({x: number, y: number}|null)} cfg.getHeroPos - Hero body centre
 * @param {Object} cfg.sway - The level's swaying plants (forest-plant-sway.js)
 * @param {function(): boolean} cfg.isVisible - True while the island exists (colour world + lake)
 * @param {function(): ({x1: number, x2: number}|null)} [cfg.getView] - Visible world X span (null: always draw)
 * @returns {Object} Eye-flower inst
 */
export function create(cfg) {
  const { k, x, waterY } = cfg
  const x1 = x - ISLAND_W * 0.5
  const x2 = x1 + ISLAND_W
  const topY = waterY - ISLAND_ABOVE_WATER
  const hill = buildIslandHill(x1, waterY)
  const walkX2 = hillXWhereTopReaches(hill, topY + ISLAND_WALK_DROP)
  const colliderWalkX2 = walkX2 + COLLIDER_EXTEND_RIGHT
  const colliderTopY = topY + COLLIDER_DROP
  const baseX = x1 + PLANT_BASE_DX
  const baseY = hillTopY(hill, baseX) + PLANT_BASE_SINK
  const reachLimitX = cfg.reachTriggerX - REACH_TREE_GAP
  const lakeSpan = cfg.lakeX2 - cfg.lakeX1
  const stemReachMaxX = cfg.lakeX1 + lakeSpan * STEM_LAKE_REACH_FRAC
  const collider = k.add([
    k.rect(colliderWalkX2 - x1, COLLIDER_H),
    k.pos(COLLIDER_HIDE_POS, COLLIDER_HIDE_POS),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName,
    CFG.game.noCeilingTag
  ])
  const inst = {
    k,
    x,
    x1,
    x2,
    waterY,
    topY,
    hill,
    walkX2,
    colliderWalkX2,
    colliderTopY,
    shoreX: hillXWhereTopReaches(hill, waterY),
    baseX,
    baseY,
    collider,
    reachLimitX,
    stemReachMaxX,
    getHeroPos: cfg.getHeroPos,
    isVisible: cfg.isVisible,
    getView: cfg.getView ?? null,
    viewScratch: { x1: 0, x2: 0 },
    visible: false,
    posed: false,
    open: 0,
    lean: 0,
    leanV: 0,
    leanHero: { x: baseX, y: baseY, vx: 0, vy: 0 },
    whip: { v: 0, vel: 0 },
    stemAngle: null,
    stemPts: makePoints(STEM_SEGMENTS + 1),
    bark: StalkBark.create(k),
    thorns: StalkBark.thornsOf(STEM_KIN, STEM_SEGMENTS, STEM_JOINT),
    head: { x: baseX, y: baseY - STEM_LEN },
    berries: BERRIES.map(berry => ({ ...berry, pts: makePoints(BERRY_STEM_SEGMENTS + 1), swing: { v: 0, vel: 0 }, at0: null, gaze: { x: 0, y: 0, tx: 0, ty: 0, hold: 0 }, blink: newBlink() })),
    blades: BLADES.map(blade => ({ ...blade, w: blade.len * Picture.LEAF_BROAD, pts: makePoints(BLADE_SEGMENTS + 1), swing: { v: 0, vel: 0 }, k: BLADE_SWING.k + BLADE_SWING.kRange * Math.abs(Math.sin(blade.phase)) })),
    ...createStrips(k, Picture.lookOf(k), BLADES),
    lip: { x: null, tex: null, pts: [], uv: [], indices: [] },
    grab: null
  }
  k.add([
    k.z(ISLAND_Z),
    {
      draw() {
        drawIsland(inst)
      }
    }
  ])
  k.add([
    k.z(PLANT_Z),
    {
      update() {
        onUpdate(inst)
      },
      draw() {
        onDraw(inst)
      }
    }
  ])
  k.add([
    k.z(GRAB_FRONT_Z),
    {
      draw() {
        drawGrabFront(inst)
      }
    }
  ])
  const island = bakeIsland(inst)
  island && (inst.islandRow = PlantSway.addRow(cfg.sway, {
    sprite: island.sprite,
    x: island.x,
    y: island.y,
    staysShown: true,
    baseAt: x => Math.min(inst.waterY, IslandStones.topAt(islandHeap(inst), x)),
    plants: islandPlants(inst).map(measureForestPlant).filter(Boolean)
  }))
  return inst
}

/**
 * Turns the bush into a hunter: red vines uncurl from its foot, aimed at
 * `prey`. From here on the plant is driven by tickGrab() (its own update
 * stops) so the grip and the hero move in the same frame.
 * @param {Object} inst - Eye-flower inst
 * @param {Object} prey - Hero body the vines hold, mutated by the caller
 * @param {number} prey.x - Body centre X
 * @param {number} prey.y - Body centre Y
 * @param {number} prey.scale - Hero sprite scale (band size)
 * @param {number} prey.bodyY - His body picture's middle Y (what he is turned about)
 * @param {number} prey.angle - Body rotation in radians
 * @param {number} prey.pinch - How much the vines squeeze him (gripWidth)
 * @param {number} clipY - Ground line: the plant bends no lower while the hero is held over it
 * @param {Object} way - The cut he is dragged down
 * @param {function(number): number} way.xAt - Its middle X at a world Y
 * @param {function(number): number} way.halfAt - Half its width there
 */
export function startGrab(inst, prey, clipY, way) {
  if (inst.grab) return
  const side = prey.x >= inst.baseX ? 1 : -1
  inst.grab = {
    prey,
    clipY,
    way,
    isPulled: false,
    side,
    phase: GRAB_PHASE.AWARE,
    phaseTime: 0,
    turned: 0,
    time: 0,
    tilt: { v: 0, vel: 0 },
    stretch: { v: 1, vel: 0 },
    aim: { x: inst.leanHero.x, y: inst.leanHero.y, vx: 0, vy: 0 },
    vines: GRAB_VINES.map((spec, n) => createVine(inst, spec, side, n))
  }
}

/**
 * How wide the grabbed hero's body is somewhere, the vines round him.
 * @param {number} pinch - How much they squeeze him: the share of his width gone under the middle of a belt
 * @param {number} y - Px under his picture's middle
 * @returns {number} 1: as wide as ever
 */
export function gripWidth(pinch, y) {
  let gone = 0
  for (const at of GRIPS) {
    const off = Math.abs(y - at) / GRIP_HALF
    if (off < 1) gone = Math.max(gone, Math.cos(off * Math.PI * HALF) ** 2)
  }
  return 1 - pinch * gone
}

/**
 * Moves the grab to its next beat (see GRAB_PHASE); kicks the stem springs.
 * @param {Object} inst - Eye-flower inst
 * @param {string} phase - GRAB_PHASE value
 */
export function setGrabPhase(inst, phase) {
  const grab = inst.grab
  if (!grab || grab.phase === phase) return
  grab.phase = phase
  grab.phaseTime = 0
  phase === GRAB_PHASE.PULL && (grab.isPulled = true)
  phase === GRAB_PHASE.STRIKE && (grab.tilt.vel += GRAB_STRIKE_TILT_KICK * grab.side)
  phase === GRAB_PHASE.PULL && (grab.tilt.vel += GRAB_PULL_TILT_KICK * grab.side)
  phase === GRAB_PHASE.RELEASE && grab.vines.forEach(tent => releaseVine(tent, grab.prey))
}

/**
 * The hero under the ground is tugged at: the plant bent over the hole
 * heaves with it (see TUG).
 * @param {Object} inst - Eye-flower inst
 */
export function heaveGrab(inst) {
  const { grab } = inst
  if (!grab) return
  grab.tilt.vel += TUG.tilt * grab.side
  grab.stretch.vel -= TUG.stretch
}

/**
 * True once every vine has caught the hero and mostly coiled around him.
 * @param {Object} inst - Eye-flower inst
 * @returns {boolean}
 */
export function isGrabHolding(inst) {
  return !!inst.grab?.vines.every(tent => tent.caught && tent.wrap >= GRAB_HOLDING_WRAP)
}

/**
 * Advances the grab by dt (fixed sub-steps) and rebuilds the plant pose.
 * Call after updating the prey position for this frame.
 * @param {Object} inst - Eye-flower inst
 * @param {number} dt - Frame time in seconds
 */
export function tickGrab(inst, dt) {
  const grab = inst.grab
  if (!grab || !inst.visible) return
  const step = Math.min(dt, GRAB_MAX_DT)
  grab.phaseTime += step
  grab.time += step
  for (let left = step; left > 0; left -= GRAB_STEP) stepGrab(inst, Math.min(GRAB_STEP, left))
  const t = inst.k.time()
  inst.lean = approach(inst.lean, 1, GRAB_LEAN_SPEED * step)
  inst.open = approach(inst.open, 1, GRAB_OPEN_SPEED * step)
  inst.leanHero.x = grab.aim.x
  inst.leanHero.y = grab.aim.y
  posePlant(inst, t, step)
  grab.vines.forEach(tent => poseVine(inst, tent, t))
  for (let left = step; left > 0; left -= SOFT_DT) grab.vines.forEach(tent => softFollow(tent, Math.min(SOFT_DT, left)))
  grab.vines.forEach(showVine)
}

/**
 * Draws the vines gone down the cut after the hero (from GRAB_PHASE.PULL on),
 * in it: all of them but the coils in front of him, or those alone.
 * @param {Object} inst - Eye-flower inst
 * @param {boolean} front - The coils in front of him
 */
export function drawPulled(inst, front) {
  if (!inst.visible || !inst.grab?.isPulled) return
  front ? drawCoils(inst) : drawVines(inst)
}

/**
 * Refreshes island visibility and parks / places its collider. The level
 * calls this before its own island checks: the plant's update runs after the
 * level's, so on a spawn right on the island the first frame would still see
 * no island and drown the hero.
 * @param {Object|null} inst - Eye-flower inst
 */
export function syncVisible(inst) {
  if (!inst) return
  inst.visible = inst.isVisible()
  inst.collider.pos.x = inst.visible ? inst.x1 : COLLIDER_HIDE_POS
  inst.collider.pos.y = inst.visible ? inst.colliderTopY : COLLIDER_HIDE_POS
}

/**
 * Island centre X: the island starts under the left frame and runs out into
 * the lake from its left edge.
 * @param {number} lakeX1 - Lake left edge
 * @returns {number}
 */
export function islandWorldX(lakeX1) {
  return lakeX1 - ISLAND_OFFSCREEN_W + ISLAND_W * 0.5
}

/**
 * World X where the island's east slope meets the water line, known before
 * the island exists so the lake bake can start shore ripples there.
 * @param {number} lakeX1 - Lake left edge X
 * @param {number} waterY - Lake surface Y
 * @returns {number}
 */
export function islandShoreWorldX(lakeX1, waterY) {
  return hillXWhereTopReaches(buildIslandHill(islandWorldX(lakeX1) - ISLAND_W * 0.5, waterY), waterY)
}

/**
 * Minimum centipede head X while the island exists: the crawler stops in the
 * water just east of it so a rider can hop over, never wading onto it.
 * @param {Object|null} inst - Eye-flower inst
 * @returns {number|null}
 */
export function predatorMinX(inst) {
  if (!inst?.visible) return null
  return inst.shoreX + PREDATOR_CLEAR_X
}

/**
 * True when the feet stand on the island top (lake checks must not drown him).
 * @param {Object|null} inst - Eye-flower inst
 * @param {number} footX - Feet world X
 * @param {number} footY - Feet world Y
 * @returns {boolean}
 */
export function isOnIsland(inst, footX, footY) {
  if (!inst?.visible) return false
  if (footX < inst.x1 - STAND_X_SLACK || footX > inst.colliderWalkX2 + STAND_X_SLACK) return false
  return isInIslandStandBand(inst, footY)
}

/**
 * True when the feet are anywhere over the island (collider top and the bank
 * up to the shore) at island height — the flower's grab trigger, regardless
 * of velocity or what he stands on.
 * @param {Object|null} inst - Eye-flower inst
 * @param {number} footX - Feet world X
 * @param {number} footY - Feet world Y
 * @returns {boolean}
 */
export function containsHero(inst, footX, footY) {
  if (!inst?.visible) return false
  if (footX < inst.x1 - STAND_X_SLACK || footX > inst.shoreX + BANK_BODY_REACH) return false
  return isInIslandStandBand(inst, footY)
}

/**
 * Right edge of the island collider when a hero with feet at footY would
 * hit its side instead of walking over it (null when he passes above/below).
 * @param {Object} inst - Eye-flower inst
 * @param {number} footY - Hero feet Y
 * @returns {number|null}
 */
export function sideWallX(inst, footY) {
  if (!inst?.visible) return null
  const topY = inst.colliderTopY
  if (footY <= topY || footY - SIDE_WALL_HERO_H >= topY + COLLIDER_H) return null
  return inst.colliderWalkX2
}

/**
 * The top of the island as it is painted, its stones and all, for what lies
 * on it.
 * @param {Object} inst - Eye-flower inst
 * @param {number} x - World X
 * @returns {number} World Y (Infinity: past the island)
 */
export function paintedTopY(inst, x) {
  return IslandStones.topAt(islandHeap(inst), x)
}

/**
 * Painted island soil line at world X (never below the lake surface).
 * @param {Object} inst - Eye-flower inst
 * @param {number} x - World X
 * @returns {number}
 */
export function soilLineY(inst, x) {
  return Math.min(inst.waterY, hillTopY(inst.hill, Math.max(inst.x1, x)) + SOIL_LINE_DROP)
}

/**
 * Top of the island turf at world X (the mound outline above the soil line).
 * @param {Object} inst - Eye-flower inst
 * @param {number} x - World X
 * @returns {number}
 */
export function surfaceY(inst, x) {
  return Math.min(inst.waterY, hillTopY(inst.hill, Math.max(inst.x1, x)))
}

/**
 * Draws the mossy edge of the island over what is run in between its stones at
 * a place: the island's own picture again there, from an uneven line down (see LIP).
 * @param {Object} inst - Eye-flower inst
 * @param {number} x - World X of the middle of it
 */
export function drawLip(inst, x) {
  const { k, lip } = inst
  const baked = bakeIsland(inst)
  const frame = baked && k.getSprite(baked.sprite)?.data?.frames?.[0]
  if (!frame || !inst.visible) return
  lip.x === x && lip.tex === frame.tex || layLip(inst, x, baked, frame)
  k.drawPolygon({ pts: lip.pts, uv: lip.uv, indices: lip.indices, tex: frame.tex })
}

//
// Shows / hides the island, then leans the bush and animates stalk and berries.
//
function onUpdate(inst) {
  syncVisible(inst)
  if (!inst.visible || inst.grab) return
  const dt = inst.k.dt()
  const t = inst.k.time()
  const hero = inst.getHeroPos()
  const heroDist = hero ? Math.hypot(hero.x - inst.baseX, hero.y - inst.baseY) : Infinity
  const targetLean = smoothstep(LEAN_FAR, LEAN_NEAR, heroDist)
  easeLean(inst, targetLean, dt)
  tickLeanHeroAim(inst, hero, dt)
  const headDist = hero ? Math.hypot(hero.x - inst.head.x, hero.y - inst.head.y) : Infinity
  const targetOpen = smoothstep(OPEN_FAR, OPEN_NEAR, headDist)
  inst.open = approach(inst.open, targetOpen, OPEN_SPEED * dt)
  if (inst.posed && inst.lean === 0 && inst.open === 0 && targetLean === 0 && targetOpen === 0 && !isPlantInView(inst)) return
  posePlant(inst, t, Math.min(dt, GRAB_MAX_DT))
  inst.posed = true
}
//
// How far it leans to the hero, on its soft spring; at rest it is at rest.
//
function easeLean(inst, target, dt) {
  const step = Math.min(dt, GRAB_MAX_DT)
  inst.leanV += ((target - inst.lean) * LEAN_SPRING.k - inst.leanV * LEAN_SPRING.c) * step
  inst.lean = Math.max(0, Math.min(1, inst.lean + inst.leanV * step))
  if (target > 0 || inst.lean > LEAN_REST) return
  inst.lean = 0
  inst.leanV = 0
}
//
// The stalk, then what it carries: the eyes swinging by its jerks, the leaves
// giving after it.
//
function posePlant(inst, t, dt) {
  updateStem(inst, t, dt)
  for (let i = 0; i < inst.berries.length; i++) updateBerry(inst, inst.berries[i], t, dt)
  for (let i = 0; i < inst.blades.length; i++) updateBlade(inst, inst.blades[i], t, dt)
}
//
// A breath of its sway: two waves (see SWAY_2).
//
function breath(t, phase) {
  return (Math.sin(t + phase) + SWAY_2.share * Math.sin(t * SWAY_2.pace + phase * 2)) / (1 + SWAY_2.share)
}

//
// Drooping rest arc blended with an upward-bowed arc whose tip stops just
// short of the hero, so the flower head reaches out to him.
//
function updateStem(inst, t, dt) {
  const sway = breath(t * STEM_SWAY_SPEED, 0) * STEM_SWAY_AMP
  const rest = { angle: -Math.PI / 2, bend: STEM_REST_BEND + sway, len: STEM_LEN, pow: STEM_BEND_POW }
  const gap = inst.grab ? GRAB_STEM_GAP : STEM_HERO_GAP
  const pose = blendArc(rest, leanArc(inst, inst.leanHero, inst.baseX, inst.baseY, 1, gap, STEM_LEN * LEAN_MIN_LEN_FRAC), inst.lean)
  if (inst.grab) {
    pose.angle += inst.grab.tilt.v
    pose.len *= inst.grab.stretch.v
  }
  pose.bend += whipOf(inst, pose.angle, dt)
  fillArc(inst.stemPts, inst.baseX, inst.baseY, pose.angle, pose.bend, pose.pow, pose.len / STEM_SEGMENTS)
  const pts = inst.stemPts
  const tip = pts[STEM_SEGMENTS]
  liftOver(pts, inst.waterY - OVER_WATER - STEM_W_BASE)
  if (inst.grab) {
    keepAboveGround(pts, inst.grab.clipY - GRAB_STEM_CLEAR)
    tip.y = Math.min(tip.y, inst.grab.clipY - GRAB_HEAD_CLEAR)
  }
  inst.head.x = tip.x
  inst.head.y = tip.y
}

//
// How far the stalk's top trails behind its foot as it turns (see WHIP).
//
function whipOf(inst, angle, dt) {
  const turned = inst.stemAngle === null || dt <= 0 ? 0 : angleDelta(inst.stemAngle, angle) / dt
  inst.stemAngle = angle
  const want = Math.max(-WHIP.most, Math.min(WHIP.most, -turned * WHIP.share))
  stepSpring(inst.whip, want, WHIP.k, WHIP.c, dt)
  return inst.whip.v
}
//
// Berry stem: leaves the stalk at its `at` point, angled off the stalk's
// local heading, curling upward toward the berry.
//
function updateBerry(inst, berry, t, dt) {
  const pts = inst.stemPts
  const f = Math.min(berry.at * STEM_SEGMENTS, STEM_SEGMENTS - 0.001)
  const i = Math.floor(f)
  const a = pts[i]
  const b = pts[i + 1]
  const u = f - i
  const heading = Math.atan2(b.y - a.y, b.x - a.x)
  const sway = breath(t * BERRY_SWAY_SPEED, berry.phase) * BERRY_SWAY_AMP
  const curl = -Math.sign(berry.turn) * BERRY_STEM_CURL
  const x = a.x + (b.x - a.x) * u
  const y = a.y + (b.y - a.y) * u
  const swing = swingOf(berry, x, y, heading + berry.turn, dt)
  fillArc(berry.pts, x, y, heading + berry.turn + sway + swing * HALF, curl + swing, 1, berry.len / BERRY_STEM_SEGMENTS)
  liftOver(berry.pts, inst.waterY - OVER_WATER - BERRY_CONTOUR_W - berry.r)
  inst.grab && keepAboveGround(berry.pts, inst.grab.clipY - GRAB_BERRY_CLEAR)
  lookOn(inst, berry, dt)
  blinkOn(berry, dt)
}
//
// How far an eye has swung on its stem (rad), the stem's foot being at (x, y)
// now and running `along`: it hangs back as that jerks aside (see BERRY_SWING).
//
function swingOf(berry, x, y, along, dt) {
  const was = berry.at0 ?? (berry.at0 = { x, y, vx: 0, vy: 0 })
  if (dt > 0) {
    const vx = (x - was.x) / dt
    const vy = (y - was.y) / dt
    const jerk = (vy - was.vy) * Math.cos(along) - (vx - was.vx) * Math.sin(along)
    berry.swing.vel -= Math.max(-BERRY_SWING.jerkMost, Math.min(BERRY_SWING.jerkMost, jerk)) / berry.len * BERRY_SWING.heavy
    stepSpring(berry.swing, 0, BERRY_SWING.k, BERRY_SWING.c, dt)
    berry.swing.v = Math.max(-BERRY_SWING.most, Math.min(BERRY_SWING.most, berry.swing.v))
    was.vx = vx
    was.vy = vy
  }
  was.x = x
  was.y = y
  return berry.swing.v
}
//
// An eye's own pace of blinking; `wait`: till the next one, `left`: of the one going on (s).
//
function newBlink() {
  const gap = BLINK.gap.least + Math.random() * BLINK.gap.range
  return { gap, sec: BLINK.sec.least + Math.random() * BLINK.sec.range, wait: Math.random() * gap, left: 0 }
}
function blinkOn({ blink }, dt) {
  if (blink.left > 0) {
    blink.left -= dt
    return
  }
  blink.wait -= dt
  if (blink.wait > 0) return
  blink.wait = blink.gap * (1 + (Math.random() * 2 - 1) * BLINK.vary)
  blink.left = blink.sec
}
//
// How far down its lid is: 0 … 1.
//
function lidOf({ blink }) {
  return blink.left > 0 ? Math.sin(Math.PI * blink.left / blink.sec) : 0
}
//
// Where an eye looks (`gaze`: its pupil's way off its middle, 1 at the most),
// in darts (see GAZE_HOLD): drifting down at rest, at the hero as the bush wakes.
//
function lookOn(inst, berry, dt) {
  const { gaze } = berry
  gaze.hold -= dt
  if (gaze.hold <= 0) {
    const eye = berry.pts[BERRY_STEM_SEGMENTS]
    const hero = inst.grab?.prey ?? inst.getHeroPos()
    const rest = BERRY_REST_LOOK + Math.sin(berry.phase * 2) * BERRY_REST_LOOK_SPREAD
    const at = hero ? Math.atan2(hero.y - eye.y, hero.x - eye.x) : rest
    const look = rest + angleDelta(rest, at) * inst.open + (Math.random() * 2 - 1) * GAZE_OFF
    gaze.tx = Math.cos(look)
    gaze.ty = Math.sin(look)
    gaze.hold = (GAZE_HOLD + Math.random() * GAZE_RANGE) * (inst.grab ? GAZE_QUICK : 1)
  }
  const share = 1 - Math.exp(-GAZE_RATE * dt)
  gaze.x += (gaze.tx - gaze.x) * share
  gaze.y += (gaze.ty - gaze.y) * share
}

//
// Calla stem aim — toward the hero but never past the middle of the lake.
//
function stemLeanHeroTarget(inst, hero) {
  if (!hero) return null
  const maxX = inst.stemReachMaxX
  if (hero.x <= maxX) return hero
  const dx = hero.x - inst.baseX
  if (dx <= 1) return hero
  const t = (maxX - inst.baseX) / dx
  return { x: maxX, y: inst.baseY + (hero.y - inst.baseY) * t }
}
//
// The lean's aim after the hero (capped stem target) or back to the root, on
// its spring (see LEAN_AIM_SPRING).
//
function tickLeanHeroAim(inst, hero, dt) {
  const step = Math.min(dt, GRAB_MAX_DT)
  const aim = stemLeanHeroTarget(inst, hero)
  const lag = inst.leanHero
  stepSpring2D(lag, aim ? aim.x : inst.baseX, aim ? aim.y : inst.baseY, LEAN_AIM_SPRING, step)
  const pace = Math.hypot(lag.vx, lag.vy)
  if (pace <= LEAN_AIM_MOST) return
  lag.vx *= LEAN_AIM_MOST / pace
  lag.vy *= LEAN_AIM_MOST / pace
}
//
// A leaf: a slightly curved rest pose blended toward a bowed arc that
// stretches over its share of the way to the hero.
//
function updateBlade(inst, blade, t, dt) {
  const rootX = inst.baseX + blade.dx
  const sway = breath(t * BLADE_SWAY_SPEED, blade.phase) * BLADE_SWAY_AMP
  const rest = { angle: blade.angle + sway, bend: BLADE_REST_BEND * Math.sign(Math.cos(blade.angle)), len: blade.len, pow: 1 }
  const pose = blendArc(rest, leanArc(inst, inst.leanHero, rootX, inst.baseY, blade.reach, 0, blade.len * LEAN_MIN_LEN_FRAC), inst.lean * blade.follow)
  stepSpring(blade.swing, inst.grab ? inst.grab.tilt.v * GRAB_BLADE_TILT_FOLLOW : 0, blade.k, BLADE_SWING.c, dt)
  pose.angle += blade.swing.v
  pose.bend += blade.swing.vel * -BLADE_TRAIL
  fillArc(blade.pts, rootX, inst.baseY, pose.angle, pose.bend, pose.pow, pose.len / BLADE_SEGMENTS)
  liftOver(blade.pts, inst.waterY - OVER_WATER)
}

//
// Vine state: it starts curled in the bush at its rest pose, its reach
// chain on that pose so it uncurls from there.
//
function createVine(inst, spec, side, n) {
  const rootX = inst.baseX + spec.dx
  const rootY = inst.baseY - GRAB_VINE_LIFT
  const angle = spec.angle * (side > 0 ? 1 : -1) - (side > 0 ? 0 : Math.PI)
  const tip = { x: rootX + Math.cos(angle) * spec.restLen, y: rootY + Math.sin(angle) * spec.restLen }
  const curl = spec.wrapDir * GRAB_CURL.aware
  const pts = makePoints(GRAB_VINE_SEGMENTS + 1)
  const arc = VineShape.layArc(pts, GRAB_REACH_SEGMENTS, { root: { x: rootX, y: rootY }, tip, long: spec.restLen, side: vineSide(spec, side), ripple: 0 })
  layTail(pts, arc, spec.restLen / GRAB_REACH_SEGMENTS, curl)
  return {
    ...spec,
    pts,
    soft: pts.map(p => ({ x: p.x, y: p.y, vx: 0, vy: 0 })),
    shown: makePoints(GRAB_VINE_SEGMENTS + 1),
    held: new Array(GRAB_VINE_SEGMENTS + 1).fill(0),
    curl,
    frontMask: new Array(GRAB_VINE_SEGMENTS).fill(false),
    rootX,
    rootY,
    root: { x: rootX, y: rootY },
    tip: { x: tip.x, y: tip.y, vx: 0, vy: 0 },
    home: { x: tip.x, y: tip.y },
    lane: Math.max(-1, Math.min(1, spec.dx / VINE_LANE_DX)),
    strays: STRAY.map((bend, i) => strayOf(bend, n * (i + 1))),
    hump: HOLE_HUMP + Math.random() * HUMP_RANGE,
    tipEase: HOLE_TIP_EASE + Math.random() * TIP_EASE_RANGE,
    hold: null,
    backIn: VINE_BACK.wait + Math.random() * VINE_BACK.waitRange,
    backV: 0,
    len: { v: spec.restLen, vel: 0 },
    windupX: tip.x - side * GRAB_WINDUP_BACK * spec.windup,
    windupY: tip.y - GRAB_WINDUP_UP * spec.windup,
    caught: false,
    released: false,
    wrap: 0
  }
}
//
// One of a vine's long bends down the hole (STRAY): the vines' own are set
// STRAY_APART of a turn from each other, give or take STRAY_CHANCE, so that they
// never fall together.
//
function strayOf({ far, farRange, turn, turnRange, slide }, n) {
  return {
    far: far + Math.random() * farRange,
    turn: turn + Math.random() * turnRange,
    slide,
    from: (n * STRAY_APART + (Math.random() - HALF) * STRAY_CHANCE) * TAU
  }
}
//
// The side a vine bows to: over or under its way to the hero (its bow's sign);
// once he is down the hole only over it, clear of the turf and the stones.
//
function vineSide(spec, side, isPulled = false) {
  return isPulled ? side : Math.sign(spec.bow) * side
}
//
// The loose end laid on from the arc's tip.
//
function layTail(pts, { dir, turn }, segLen, curl) {
  const link = Math.min(segLen, TAIL_LINK)
  let way = dir
  for (let j = 1; j <= GRAB_WRAP_SEGMENTS; j++) {
    const from = pts[GRAB_REACH_SEGMENTS + j - 1]
    const p = pts[GRAB_REACH_SEGMENTS + j]
    way = VineShape.tailWay(j, way, turn, curl)
    p.x = from.x + Math.cos(way) * link
    p.y = from.y + Math.sin(way) * link
  }
}

//
// Lets go: the coil opens where it held him (`hold`) as he drops out of it, and
// the vine draws itself back up to the plant.
//
function releaseVine(tent, prey) {
  tent.hold = { ...prey }
  tent.caught = false
  tent.released = true
}

//
// One fixed sub-step of every grab spring: stem tilt / stretch, the aim the
// stem leans at, and each vine tip and length.
//
function stepGrab(inst, h) {
  const grab = inst.grab
  const body = GRAB_BODY[grab.phase]
  stepSpring(grab.tilt, body.tilt * grab.side, body.k, body.c, h)
  stepSpring(grab.stretch, body.stretch, body.k, body.c, h)
  grab.phase === GRAB_PHASE.HOLD && (grab.tilt.vel += (Math.random() - 0.5) * GRAB_HOLD_TREMBLE * h)
  stepSpring2D(grab.aim, grab.prey.x, Math.min(grab.prey.y, grab.clipY - GRAB_AIM_ABOVE_GROUND), GRAB_AIM_SPRING, h)
  grab.phase === GRAB_PHASE.DRAG && (grab.turned = Math.min(1, grab.turned + h / GRAB_TURN_SEC))
  grab.vines.forEach(tent => stepVine(inst, tent, h))
}
//
// Where a vine goes down the cut at a world Y: its lane at the lip, then
// straying from it (STRAY), never past the lane's room.
//
function laneX(inst, tent, y) {
  const { way, clipY, time } = inst.grab
  const down = Math.max(0, y - clipY)
  const strayed = tent.strays.reduce((sum, bend) => sum + bend.far * Math.sin(down * bend.turn + time * bend.slide + bend.from), 0)
  const at = tent.lane + (strayed - tent.lane) * smoothstep(0, WAY_IN, down)
  return way.xAt(y) + Math.max(-1, Math.min(1, at)) * way.halfAt(y) * HOLE_LANE
}
//
// How long a vine's way is from the plant's foot over the cut's lip down to its
// tip (px): its part over the turf, all of it.
//
function overTurf(inst, tent) {
  const { clipY } = inst.grab
  return Math.hypot(laneX(inst, tent, clipY) - tent.rootX, clipY - tent.rootY) + tent.hump
}
function depthOf(inst, tent) {
  return inst.grab.isPulled ? Math.max(0, tent.tip.y - inst.grab.clipY) : 0
}
//
// The point `at` px along that way, `over` px of it over the turf: a hump from
// the foot to the lip, then down the lane to the tip's own X.
//
function wayPointInto(out, inst, tent, at, over, t) {
  const { clipY } = inst.grab
  const lipX = laneX(inst, tent, clipY)
  if (at <= over) {
    const u = at / over
    const v = 1 - u
    const topY = Math.min(tent.rootY, clipY) - tent.hump
    out.x = tent.rootX * (v * v * v + 3 * v * v * u) + lipX * (3 * v * u * u + u * u * u)
    out.y = tent.rootY * v * v * v + topY * 3 * v * u + clipY * u * u * u
    return
  }
  const y = clipY + at - over
  const near = smoothstep(tent.tipEase, 0, tent.tip.y - y)
  const wave = HOLE_WAVE.px * Math.sin(y * HOLE_WAVE.turn - t * HOLE_WAVE.hz + tent.delay * TAU)
  out.x = laneX(inst, tent, y) + wave
  out.x += (tent.tip.x - out.x) * near
  out.y = y
}
//
// Wind-up, curved strike, pinned grip with a tightening coil, or retreat.
// Once the hero is being hauled every vine holds (a late one snaps on).
//
function stepVine(inst, tent, h) {
  const grab = inst.grab
  const phase = grab.phase
  const hauling = phase === GRAB_PHASE.LIFT || phase === GRAB_PHASE.HOLD || phase === GRAB_PHASE.PULL || phase === GRAB_PHASE.DRAG
  hauling && !tent.caught && !tent.released && (tent.caught = true)
  coilPointInto(COIL_PT, inst, tent, 0)
  const tip = tent.tip
  if (tent.caught) {
    tent.wrap = Math.min(1, tent.wrap + h / GRAB_WRAP_SEC)
    tip.x = COIL_PT.x
    tip.y = COIL_PT.y
    tip.vx = 0
    tip.vy = 0
  } else if (tent.released) {
    tent.wrap = Math.max(0, tent.wrap - h / GRAB_UNWRAP_SEC)
    retreat(inst, tent, h)
  } else if (phase === GRAB_PHASE.STRIKE && grab.phaseTime >= tent.delay) {
    strikeVine(inst, tent, h)
  } else {
    stepSpring2D(tip, tent.windupX, tent.windupY, GRAB_TIP_SPRING.windup, h)
  }
  const dist = Math.hypot(tip.x - tent.rootX, tip.y - tent.rootY)
  const depth = depthOf(inst, tent)
  const reach = depth > 0 ? Math.max(dist, overTurf(inst, tent) + depth) : dist
  const target = Math.max(tent.restLen * (tent.released ? 1 : LEAN_MIN_LEN_FRAC), reach * (depth > 0 ? HOLE_SLACK : 1 + (GRAB_LEN_SLACK[phase] - 1) * Math.abs(tent.bow)))
  stepSpring(tent.len, target, GRAB_LEN_SPRING.k, GRAB_LEN_SPRING.c, h)
  tent.len.v = Math.max(tent.len.v, reach)
  tent.curl += (tent.wrapDir * (tent.released ? TAIL_CURL : GRAB_CURL[phase] ?? GRAB_CURL.strike) - tent.curl) * Math.min(1, h * GRAB_CURL_RATE)
}
//
// A vine that has let go: its tip waits, then draws up along its lane by
// spells, faster and faster, and over the lip springs back to where it lay
// curled in the bush.
//
function retreat(inst, tent, h) {
  const { tip } = tent
  if (depthOf(inst, tent) <= 0) return stepSpring2D(tip, tent.home.x, tent.home.y, GRAB_TIP_SPRING.release, h)
  tent.backIn -= h
  if (tent.backIn > 0) return
  tent.backV = Math.min(VINE_BACK.most, tent.backV + VINE_BACK.speedUp * h)
  const pace = tent.backV * (1 - VINE_BACK.pulseShare * (HALF + HALF * Math.sin(tent.backIn * VINE_BACK.pulse)))
  const x = tip.x + (laneX(inst, tent, tip.y) - tip.x) * Math.min(1, h * VINE_BACK.pulse)
  tip.vx = (x - tip.x) / h
  tip.vy = -pace
  tip.x = x
  tip.y -= pace * h
}

//
// Strike: the target slides onto the grip from a sideways offset (curved
// path), the stiff spring overshoots a touch, and the tip latches on.
//
function strikeVine(inst, tent, h) {
  const grab = inst.grab
  const since = grab.phaseTime - tent.delay
  const arcT = Math.min(1, since / GRAB_STRIKE_ARC_SEC)
  const gx = COIL_PT.x
  const gy = COIL_PT.y
  const ox = gx - tent.rootX
  const oy = gy - tent.rootY
  const d = Math.max(Math.hypot(ox, oy), 1)
  const off = -tent.bow * grab.side * GRAB_STRIKE_ARC_PX * (1 - arcT) * (1 - arcT)
  stepSpring2D(tent.tip, gx - oy / d * off, gy + ox / d * off, GRAB_TIP_SPRING.strike, h)
  const catchR = GRAB_CATCH_PX + Math.max(0, since - GRAB_STRIKE_ARC_SEC) * GRAB_CATCH_GROW_PER_SEC
  arcT >= 1 && Math.hypot(tent.tip.x - gx, tent.tip.y - gy) < catchR && (tent.caught = true)
}

//
// Point `s` (0 = where the vine meets the body, 1 = its tip) along the
// coil winding round the hero, rotated with his body. `front` marks the
// half of each turn that passes in front of him. It starts on the plant's side; down the hole the vines always come to
// him from the left, and wound on his right they go over behind him to there (GRAB_TURN_SEC), not across his face.
//
function coilPointInto(out, inst, tent, s) {
  const grab = inst.grab
  const prey = tent.hold ?? grab.prey
  const scale = prey.scale
  const wrapE = smoothstep(0, 1, tent.wrap)
  const hauling = grab.phase === GRAB_PHASE.LIFT || grab.phase === GRAB_PHASE.HOLD
  const pulse = hauling ? GRAB_SQUEEZE_PULSE * (0.5 + 0.5 * Math.sin(grab.time * GRAB_SQUEEZE_PULSE_SPEED + tent.delay * TAU)) : 0
  const squeeze = 1 - GRAB_SQUEEZE * wrapE - pulse
  const a = (grab.side > 0 ? Math.PI : -Math.PI * smoothstep(0, 1, grab.turned)) + tent.wrapDir * s * tent.turns * TAU * wrapE
  const at = tent.bandDY + Math.sin(a) * GRAB_BAND_RY * squeeze + s * GRAB_BAND_SPIRAL * wrapE
  const lx = Math.cos(a) * (heroHalfAt(at) - GRAB_BAND_IN) * gripWidth(prey.pinch, at) * scale
  const ly = at * scale
  const cos = Math.cos(prey.angle)
  const sin = Math.sin(prey.angle)
  out.x = prey.x + lx * cos - ly * sin
  out.y = prey.bodyY + lx * sin + ly * cos
  out.front = Math.sin(a) > 0
}
//
// Half the width of the hero's body `y` px from its picture's middle (see
// GRAB_HERO_HALF_W): over its head's centre, the half circle's.
//
function heroHalfAt(y) {
  const up = GRAB_HERO_DOME_Y - y
  return up <= 0 ? GRAB_HERO_HALF_W : Math.sqrt(Math.max(0, GRAB_HERO_HALF_W * GRAB_HERO_HALF_W - up * up))
}

//
// The reach laid in an arc to the tip (down the hole: along its way there), then
// the coil links, going over from the loose end into the turns round the hero.
// These are the targets the soft links chase.
//
function poseVine(inst, tent, t) {
  const grab = inst.grab
  const segLen = Math.max(1, tent.len.v / GRAB_REACH_SEGMENTS)
  const { root, tip } = tent
  const ripple = Math.sin(t * GRAB_WOBBLE_SPEED + tent.delay * TAU) * GRAB_WOBBLE * Math.hypot(tip.x - root.x, tip.y - root.y)
  const out = tent.pts
  const arc = VineShape.layArc(out, GRAB_REACH_SEGMENTS, { root, tip, long: tent.len.v, side: vineSide(tent, grab.side, grab.isPulled), ripple })
  const depth = depthOf(inst, tent)
  const inHole = smoothstep(0, HOLE_IN, depth)
  const over = depth > 0 ? overTurf(inst, tent) : 0
  for (let i = 0; i <= GRAB_REACH_SEGMENTS && inHole > 0; i++) {
    wayPointInto(WAY_PT, inst, tent, (over + depth) * i / GRAB_REACH_SEGMENTS, over, t)
    out[i].x += (WAY_PT.x - out[i].x) * inHole
    out[i].y += (WAY_PT.y - out[i].y) * inHole
  }
  if (inHole > 0) {
    const end = out[GRAB_REACH_SEGMENTS]
    const prev = out[GRAB_REACH_SEGMENTS - 1]
    arc.dir = Math.atan2(end.y - prev.y, end.x - prev.x)
    arc.turn *= 1 - inHole
  }
  layTail(out, arc, segLen, tent.curl)
  const wrapE = smoothstep(0, 1, tent.wrap)
  tent.held[GRAB_REACH_SEGMENTS] = wrapE
  for (let j = 1; j <= GRAB_WRAP_SEGMENTS; j++) {
    const s = j / GRAB_WRAP_SEGMENTS
    const p = out[GRAB_REACH_SEGMENTS + j]
    inHole > 0 && (p.x = betweenWalls(inst, p.x, p.y))
    coilPointInto(COIL_PT, inst, tent, s)
    const w = Math.min(1, Math.max(0, 2 * wrapE - s))
    p.x += (COIL_PT.x - p.x) * w
    p.y += (COIL_PT.y - p.y) * w
    tent.held[GRAB_REACH_SEGMENTS + j] = w
    tent.frontMask[GRAB_REACH_SEGMENTS + j - 1] = COIL_PT.front && w > 0.5
  }
}
//
// An X kept between the cut's walls at a world Y (over the lip: as it is).
//
function betweenWalls(inst, x, y) {
  const { way, clipY } = inst.grab
  if (y <= clipY) return x
  const mid = way.xAt(y)
  const most = way.halfAt(y) * HOLE_LANE
  return Math.max(mid - most, Math.min(mid + most, x))
}
//
// Every link springs toward its spot (stiff at the root and at the grip, loose
// mid-way and to the loose end's tip), the ones wound round the body sit on it;
// then the link lengths are restored from the root out.
//
function softFollow(tent, h) {
  const { soft, pts, held } = tent
  const last = GRAB_REACH_SEGMENTS
  soft[0].x = pts[0].x
  soft[0].y = pts[0].y
  for (let i = 1; i < soft.length; i++) {
    const p = soft[i]
    const q = pts[i]
    const u = i <= last ? Math.abs(1 - 2 * i / last) : 1 - (i - last) / GRAB_WRAP_SEGMENTS
    const k = GRAB_SOFT_K_MID + (GRAB_SOFT_K_ROOT - GRAB_SOFT_K_MID) * u
    p.vx += ((q.x - p.x) * k - p.vx * GRAB_SOFT_C) * h
    p.vy += ((q.y - p.y) * k - p.vy * GRAB_SOFT_C) * h
    p.x += p.vx * h
    p.y += p.vy * h
    hold(p, q, held[i])
  }
  const segLen = Math.max(1, tent.len.v / last)
  const link = Math.min(segLen, TAIL_LINK)
  for (let pass = 0; pass < GRAB_SOFT_LEN_PASSES; pass++) {
    for (let i = 1; i < last; i++) keepLink(soft[i - 1], soft[i], segLen)
    for (let i = last + 1; i < soft.length; i++) held[i] <= 0 && keepLink(soft[i - 1], soft[i], link)
  }
}
//
// A link's end held on its spot as far as `share` has it.
//
function hold(p, q, share) {
  if (share <= 0) return
  p.x += (q.x - p.x) * share
  p.y += (q.y - p.y) * share
  p.vx *= 1 - share
  p.vy *= 1 - share
}
//
// The vine as it is drawn: the soft links with every bend rounded, the one
// where it comes onto the body too (its first links there give a little).
//
function showVine(tent) {
  const { soft, shown, held } = tent
  soft.forEach((p, i) => {
    shown[i].x = p.x
    shown[i].y = p.y
  })
  VineShape.roundBends(shown, i => Math.max(1 - held[i], GRAB_GRIP_LOOSE * (1 - Math.abs(i - GRAB_REACH_SEGMENTS) / GRAB_GRIP_LINKS)))
}
function keepLink(a, b, len) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy) || 1
  b.x = a.x + dx / d * len
  b.y = a.y + dy / d * len
}

//
// A stem bent up as a whole till its end is no lower than maxY (see OVER_WATER).
//
function liftOver(pts, maxY) {
  const last = pts.length - 1
  const lift = pts[last].y - maxY
  for (let i = 1; i <= last && lift > 0; i++) pts[i].y -= lift * i / last
}
//
// Flattens any point that dipped below `maxY` back onto that line.
//
function keepAboveGround(pts, maxY) {
  pts.forEach(p => {
    p.y > maxY && (p.y = maxY)
  })
}

//
// Damped spring on a scalar { v, vel } (stiffness k, damping c).
//
function stepSpring(s, target, k, c, h) {
  s.vel += ((target - s.v) * k - s.vel * c) * h
  s.v += s.vel * h
}

function stepSpring2D(p, tx, ty, spring, h) {
  p.vx += ((tx - p.x) * spring.k - p.vx * spring.c) * h
  p.vy += ((ty - p.y) * spring.k - p.vy * spring.c) * h
  p.x += p.vx * h
  p.y += p.vy * h
}

//
// Arc from the root toward the hero, ending `share` of the way there minus
// `gap` (never past the big tree, never shorter than `minReach`). The bow
// always rises over the chord.
//
function leanArc(inst, hero, rootX, rootY, share, gap, minReach) {
  if (!hero) return null
  const dx = hero.x - rootX
  const dy = hero.y - rootY
  const dist = Math.max(Math.hypot(dx, dy), 1)
  let reach = dist * share - gap
  if (dx > 0) reach = Math.min(reach, (inst.reachLimitX - rootX) * dist / dx)
  reach = Math.max(minReach, reach)
  const aim = Math.atan2(dy, dx)
  const side = Math.cos(aim) >= 0 ? 1 : -1
  return {
    angle: aim - side * LEAN_ARC_HALF,
    bend: side * LEAN_ARC_HALF * 2,
    len: reach * LEAN_ARC_HALF / Math.sin(LEAN_ARC_HALF),
    pow: 1
  }
}

function blendArc(rest, lean, amount) {
  if (!lean || amount <= 0) return rest
  return {
    angle: rest.angle + angleDelta(rest.angle, lean.angle) * amount,
    bend: rest.bend + (lean.bend - rest.bend) * amount,
    len: rest.len + (lean.len - rest.len) * amount,
    pow: rest.pow + (lean.pow - rest.pow) * amount
  }
}

function onDraw(inst) {
  if (!inst.visible || !isPlantInView(inst)) return
  drawPlant(inst)
}
function drawPlant(inst) {
  inst.blades.forEach((blade, i) => layBlade(inst, blade, i))
  StripBundle.onDraw(inst.leaves)
  inst.grab && !inst.grab.isPulled && drawVines(inst)
  inst.bark && drawStalk(inst)
  inst.berries.forEach((berry, i) => drawBerry(inst, berry, i))
}
function drawVines(inst) {
  drawVineStrips(inst, inst.vines, false)
}
//
// Visible world X span from the caller's callback or the live Kaplay camera.
//
function flowerViewRange(inst) {
  if (inst.getView) return inst.getView()
  const k = inst.k
  const camX = k.getCamPos().x
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const half = k.width() / (2 * zoom)
  const out = inst.viewScratch
  out.x1 = camX - half
  out.x2 = camX + half
  return out
}
//
// Whether any point of the stalk, blades or berries comes near the visible
// span (the plant reaches far when it stretches for the hero).
//
function isPlantInView(inst) {
  const view = flowerViewRange(inst)
  if (!view) return true
  const x1 = view.x1 - DRAW_CULL_PAD
  const x2 = view.x2 + DRAW_CULL_PAD
  if (!inst.posed) return inst.x2 >= x1 && inst.hill.x1 <= x2
  const stem = inst.stemPts
  for (let i = 0; i < stem.length; i++) {
    if (stem[i].x >= x1 && stem[i].x <= x2) return true
  }
  const blades = inst.blades
  for (let b = 0; b < blades.length; b++) {
    const pts = blades[b].pts
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].x >= x1 && pts[i].x <= x2) return true
    }
  }
  const berries = inst.berries
  for (let b = 0; b < berries.length; b++) {
    const pts = berries[b].pts
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].x >= x1 && pts[i].x <= x2) return true
    }
  }
  return false
}
//
// The stalk with its berries' stems behind it, so that each comes out of it.
//
function drawStalk({ bark, thorns, stemPts, berries, open }) {
  StalkBark.clear(bark)
  berries.forEach(({ pts, phase }) => StalkBark.layBark(bark, pts, BERRY_STEM_W_BASE, BERRY_STEM_W_TIP, phase))
  StalkBark.lay(bark, stemPts, STEM_W_BASE, STEM_W_TIP, STEM_KIN, thorns, open, STEM_JOINT)
  StalkBark.onDraw(bark)
}
//
// A line's points with the widths a strip is laid along them with.
//
function tapered(pts, wBase, wTip) {
  const last = pts.length - 1
  pts.forEach((p, i) => (p.w = Picture.stripWide(wBase + (wTip - wBase) * i / last + RIM_W)))
  return pts
}
//
// An eye at the end of its stem: the ball, always lit from the same side, the cup the
// stem holds it by, turned as the stem comes to it, and the pupil where it looks
// (lookOn); over them its lid as it blinks (blinkOn).
//
function drawBerry(inst, berry, i) {
  const { look, k } = inst
  const eye = berry.pts[BERRY_STEM_SEGMENTS]
  const from = berry.pts[BERRY_STEM_SEGMENTS - 1]
  const { gaze, r } = berry
  const size = (r + BERRY_CONTOUR_W) * 2
  const angle = Math.atan2(eye.y - from.y, eye.x - from.x) * RAD_TO_DEG
  drawTile(k, look.balls[i % look.balls.length], eye.x, eye.y, size, 0)
  const lid = Math.round(lidOf(berry) * Picture.LIDS)
  lid < Picture.LIDS && drawTile(k, look.pupil, eye.x + gaze.x * r * BERRY_LOOK_FRAC, eye.y + gaze.y * r * BERRY_LOOK_FRAC, r * BERRY_PUPIL_FRAC * 2, 0)
  lid > 0 && drawTile(k, look.lids[lid - 1], eye.x, eye.y, size, 0)
  drawTile(k, look.cup, eye.x, eye.y, size, angle)
}
function drawTile(k, { name, quad }, x, y, size, angle) {
  k.drawSprite({ sprite: name, quad, pos: k.vec2(x, y), anchor: 'center', width: size, height: size, angle })
}
//
// The vines, thinning to their tips. `isFront`: only the coil links in front of
// the hero.
//
function drawVineStrips(inst, bundle, isFront) {
  const { vines, side } = inst.grab
  vines.forEach((tent, i) => {
    StripBundle.lay(bundle, i, tapered(tent.shown, tent.w, GRAB_VINE_TIP_W), side)
    isFront && tent.frontMask.forEach((shows, link) => (shows && tent.wrap > 0) || StripBundle.hide(bundle, i, link))
  })
  StripBundle.onDraw(bundle)
}
function layBlade(inst, blade, i) {
  StripBundle.lay(inst.leaves, i, tapered(blade.pts, blade.w, blade.w), blade.pts.at(-1).x < blade.pts[0].x ? -1 : 1)
}
//
// The strips the flower is drawn with, all of its one atlas: its leaves; its vines, and
// those once more in front of the hero.
//
function createStrips(k, look, blades) {
  const vines = () => StripBundle.create(k, GRAB_VINES.map(() => ({ tiles: [look.vine], count: GRAB_VINE_SEGMENTS + 1 })))
  return {
    look,
    leaves: StripBundle.create(k, blades.map((_, i) => ({ tiles: [look.leaves[i % look.leaves.length]], count: BLADE_SEGMENTS + 1 }))),
    vines: vines(),
    frontVines: vines()
  }
}
//
// Coil segments that pass in front of the hero, drawn over him.
//
function drawGrabFront(inst) {
  const grab = inst.grab
  if (!inst.visible || !grab || grab.isPulled) return
  drawCoils(inst)
}
function drawCoils(inst) {
  drawVineStrips(inst, inst.frontVines, true)
}

function drawIsland(inst) {
  if (!inst.visible) return
  const baked = bakeIsland(inst)
  if (!baked || !isWorldSpanInView(baked.x, baked.x + baked.w, flowerViewRange(inst))) return
  PlantSway.drawRow(inst.islandRow)
}
//
// The edge's corners, a pair a step: on its uneven top and right under it, and where they are on the island's picture.
//
function layLip(inst, x, { x: left, y: top, w, h }, { q, tex }) {
  const { k, lip } = inst
  Object.assign(lip, { x, tex, pts: [], uv: [], indices: [] })
  for (let at = x - LIP.half, i = 0; at <= x + LIP.half; at += LIP.step, i += 2) {
    const turf = paintedTopY(inst, at)
    const wave = LIP.waves.reduce((sum, long) => sum + Math.sin(at / long * Math.PI * 2), 0) / LIP.waves.length
    for (const y of [turf + LIP.under + wave * LIP.rough, turf + LIP.deep]) {
      lip.pts.push(k.vec2(at, y))
      lip.uv.push(k.vec2(q.x + (at - left) / w * q.w, q.y + (y - top) / h * q.h))
    }
    i > 0 && lip.indices.push(i - 2, i - 1, i, i, i - 1, i + 1)
  }
}
//
// The island is baked as the flower is created (not on its first frame on
// screen) and kept per live k and place, so a scene restart reuses it.
//
function bakeIsland(inst) {
  if (inst._islandBake && inst._islandBakeK === inst.k) return inst._islandBake
  inst._islandBakeK = inst.k
  inst._islandBake = ensureStaticDecorSprite(inst.k, islandHolder(inst), ISLAND_BAKE_SLOT,
    ISLAND_BAKE_KEY, islandBounds(inst), ctx => paintIsland(ctx, inst), ISLAND_BAKE_SEED)
  return inst._islandBake
}

function islandBounds(inst) {
  const ground = hillBounds(inst.hill, ISLAND_DECOR_UP)
  return {
    x1: ground.x1 - ISLAND_BAKE_PAD,
    y1: ground.y1,
    x2: ground.x2 + ISLAND_BAKE_PAD,
    y2: Math.min(ground.y2 + ISLAND_BAKE_PAD, inst.waterY + ISLAND_SEAM_BELOW_WATER + SoilSeam.seamFringeMaxOffset())
  }
}

//
// Where the island's rock gives way to the soil: rounded tongues like the
// topsoil/subsoil seam, kept below the ground line. Towards the shore it eases
// up to just under the water line, so no cut-off underwater mound shows
// through the see-through lake.
//
function islandSeamY(inst, x) {
  const soilY = inst.waterY + ISLAND_SEAM_BELOW_WATER + SoilSeam.seamFringeOffset(x, ISLAND_SEAM_INDEX)
  const shoreT = Math.max(0, Math.min(1, (x - inst.shoreX + ISLAND_SEAM_SHORE_BLEND) / ISLAND_SEAM_SHORE_BLEND))
  return soilY + (inst.waterY + ISLAND_BAKE_BELOW_WATER - soilY) * shoreT
}

//
// Erases everything under the seam (the bake has no grain yet at this point).
//
function cutIslandSeam(ctx, inst) {
  const x1 = inst.hill.x1 - ISLAND_BAKE_PAD
  const x2 = inst.hill.x2 + ISLAND_BAKE_PAD
  const bottomY = inst.waterY + ISLAND_SEAM_BELOW_WATER + SoilSeam.seamFringeMaxOffset() + ISLAND_BAKE_PAD
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(x1, islandSeamY(inst, x1))
  for (let x = x1 + 1; x <= x2; x++) ctx.lineTo(x, islandSeamY(inst, x))
  ctx.lineTo(x2, bottomY)
  ctx.lineTo(x1, bottomY)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

//
// The plants first, rooted behind the stones, then the heap of stones over
// their feet: they grow round the stones, none on them.
//
function paintIsland(ctx, inst) {
  const heap = islandHeap(inst)
  islandPlants(inst).forEach(plant => drawForestPlant(ctx, plant))
  ctx.drawImage(heap.canvas, heap.x, heap.y)
  BakeCache.freeCanvas(heap.canvas)
  cutIslandSeam(ctx, inst)
}
//
// The island's plants, back to front, as drawForestPlant takes them: behind the
// stones, PLANT_BEHIND px down behind their top, none by the water.
//
function islandPlants(inst) {
  const rng = createSeededRandom(ISLAND_BAKE_SEED)
  const lakeX1 = inst.x1 + ISLAND_OFFSCREEN_W + ISLAND_GROW_W
  const plants = []
  ISLAND_PLANTS.filter(p => p.kind === KIND.PLUME).forEach(p => addIslandPlant(inst, plants, rng, lakeX1 + p.dx, p.size))
  for (let x = inst.hill.x1 + ISLAND_TUFT_STEP; x < inst.walkX2; x += ISLAND_TUFT_STEP) {
    rng() < ISLAND_TUFT_CHANCE && addIslandPlant(inst, plants, rng, x)
  }
  ISLAND_PLANTS.filter(p => p.kind === KIND.FERN).forEach(p => addIslandPlant(inst, plants, rng, lakeX1 + p.dx, p.size))
  return plants
}
function addIslandPlant(inst, plants, rng, x, size) {
  const baseY = Math.min(IslandStones.topAt(islandHeap(inst), x), hillTopY(inst.hill, x)) + PLANT_BEHIND
  baseY < inst.waterY - ISLAND_GREENERY_ABOVE_WATER && plants.push({ x, baseY, size, rng: createSeededRandom(nextSeed(rng)) })
}
//
// The heap of stones, laid once per live k and place like the island's bake.
//
function islandHeap(inst) {
  const holder = islandHolder(inst)
  holder.heap ??= IslandStones.create({ lakeX1: inst.x1 + ISLAND_OFFSCREEN_W, waterY: inst.waterY, bounds: islandBounds(inst) })
  return holder.heap
}
function islandHolder(inst) {
  return staticBakeHolder(inst.k, `eye-flower-island-${inst.x}`)
}

//
// The shape of the island's ground, its left edge (under the frame) at `x1`:
// its crest starts ISLAND_PAST_FRAME_W further left, the plateau share set
// so the slope stays ISLAND_SLOPE_W wide.
//
function buildIslandHill(x1, waterY) {
  const fullW = ISLAND_W + ISLAND_PAST_FRAME_W
  return {
    x1: x1 - ISLAND_PAST_FRAME_W,
    x2: x1 + ISLAND_W,
    floorY: waterY + ISLAND_BELOW_WATER,
    height: ISLAND_ABOVE_WATER + ISLAND_BELOW_WATER,
    peakLeft: true,
    plateau: 1 - ISLAND_SLOPE_W / fullW
  }
}

//
// First X (walking right from the crest) where the hill top sinks to `y`.
//
function hillXWhereTopReaches(hill, y) {
  for (let x = hill.x1; x <= hill.x2; x += ISLAND_SAMPLE_STEP) {
    if (hillTopY(hill, x) >= y) return x
  }
  return hill.x2
}

//
// Fills `out` with an arc of equal segments whose heading turns by `bend`
// from root to tip (eased by `pow` so the curl gathers near the tip).
//
function fillArc(out, x, y, angle, bend, pow, segLen) {
  const last = out.length - 1
  out[0].x = x
  out[0].y = y
  for (let i = 1; i <= last; i++) {
    const a = angle + bend * Math.pow((i - 0.5) / last, pow)
    out[i].x = out[i - 1].x + Math.cos(a) * segLen
    out[i].y = out[i - 1].y + Math.sin(a) * segLen
  }
}

function makePoints(count) {
  return Array.from({ length: count }, () => ({ x: 0, y: 0 }))
}

//
// Feet anywhere from the stick a rider docks with (a little over the crest)
// down to about the waterline count: he may come down past the stones' side.
//
function isInIslandStandBand(inst, footY) {
  return footY >= inst.topY - STAND_ABOVE && footY <= inst.topY + STAND_BELOW
}

function smoothstep(edge0, edge1, v) {
  const u = Math.min(1, Math.max(0, (v - edge0) / (edge1 - edge0)))
  return u * u * (3 - 2 * u)
}

function approach(v, target, step) {
  return v < target ? Math.min(target, v + step) : Math.max(target, v - step)
}

function angleDelta(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}
