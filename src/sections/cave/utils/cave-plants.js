import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Burrow from './cave-burrow.js'
import * as Layout from './cave-layout.js'
import * as Isles from './cave-plant-isles.js'
import * as Tone from './cave-plant-tone.js'
import * as Platform from './cave-platform.js'
import * as Surface from './cave-surface.js'
//
// The cave's plants (plants_big.png and plants_big2.png first, plants.png
// and plants2.png, the greenery kit of small_plants.png and the roots of
// roots.png), in the underground's own tones (cave-plant-tone.js), set by
// how each one grows:
// - up from a walkable top: clumps, leafy plants and sprouts over moss
//   cushions, mushrooms;
// - hanging from a ledge's underside or from the ceiling: curtains of
//   leaves, vines, and here and there roots instead of leaves;
// - out of a wall or a ledge's free end sideways (side; a side plant's
//   root is on its left, so it is mirrored on a face that looks left);
// - small ones (FLOAT_KINDS) on the small platforms over the lake and in
//   the shaft.
// Along every surface they grow in islands with bare stretches between
// them, thinner in leaves the deeper they lie (cave-plant-isles.js).
// Every one grows out of the soil's very edge: its foot (where its art
// meets what it grows from: the middle of its last rows, or of its first
// for one hanging) set on the painted edge (a platform's top is read off
// its painted soil), sunk a little into it and turned square to it —
// perpendicular to the edge's curve there, plus its island's own lean —
// and what of it would be in the soil is cut off along the edge (the
// plants are painted over the soil). Where the edge falls away under its
// foot (a dip, a rounded end) it sinks that much deeper, so none of it
// hangs in the air; where that would bury too much of it (more than
// DIP_SHARE of its height) or the edge turns steeper than TILT_MAX,
// nothing grows there.
// Never on a stone of the platforms' tops: a plant that would stand on one
// moves on to beside it (STONE_CLEAR px clear of it and its joints) —
// never at the creatures, the lantern, the roots' hole or the exit; pulled
// toward the cave's shade like everything in it. Placed once per page and
// painted into the terrain bake (behind the hero).
//
const SHADE = CAVE_CFG.earth.shade
const SHADE_AMOUNT = 0.2
const SEED = 7300
const DEN_SEED = 9137
const GARDEN_SEED = 7450
const GARDEN_LEFT_FROM = 2380
const GARDEN_LEFT_CLEAR = 30
const GARDEN_GAP = 70
const GARDEN_GAP_RANGE = 40
const GARDEN_TILT = 0.75
const GARDEN_LEFT_GAP = 34
const GARDEN_LEFT_GAP_RANGE = 20
const GARDEN_LEFT_DIP = 0.5
const GARDEN_LEFT_TILT = 1.15
const GARDEN_FAR_GAP = 80
const GARDEN_FAR_GAP_RANGE = 70
const GARDEN_MOUTH_CLEAR = 6
//
// Growing out of the soil: the edge's slope is read SLOPE_SPAN px (or the
// foot's half width, if wider) either side of the foot; a plant leans at
// most TILT_MAX rad off its upright; it is cut CLIP_DROP px past the edge;
// the edge may fall away under its foot by at most DIP_SHARE of its
// height; a pixel counts as part of a piece from BASE_ALPHA alpha.
//
const SLOPE_SPAN = 14
const TILT_MAX = 0.5
const CLIP_DROP = 1
const DIP_SHARE = 0.3
const BASE_ALPHA = 128
//
// Mushrooms stand on stems of their own (STEMMED prefixes): every stem's
// foot — each column of the art whose lowest px lies within its lower
// STEM_FEET of its height (not a cap's rim) — reaches the soil under it,
// the plant sunk as much deeper as the highest of them stood over the
// edge: on a bump, square to the edge at the middle, a cluster's outer
// stems ended in the air.
//
const STEMMED = ['shroom']
const STEM_FEET = 0.25
//
// How far a plant sinks into what it grows from: standing UP_SINK px, a
// hanging plant HANG_SINK, a root ROOT_SINK px and ROOT_SINK_SHARE of its
// height more (the thin tip its strands come together at goes in), a side
// plant SIDE_SINK, a top's plant turned on a wall WALL_UP_SINK.
//
const UP_SINK = 3
const HANG_SINK = 10
const ROOT_SINK = 12
const ROOT_SINK_SHARE = 0.06
const SIDE_SINK = 10
const WALL_UP_SINK = 6
//
// How far (rad) a side plant leans off the square to its face.
//
const SIDE_LEAN = 0.16
//
// The smaller plants of a small platform (FLOAT_KINDS; a low one in the
// shaft takes LOW_FLOAT_KINDS, FLOAT_SHRINK of their size) and of the
// aphids' garden (GARDEN_KINDS: the big sheets' clumps kept small,
// mushrooms — none of the low greenery in front of the hero: the aphids
// climb what stands behind him). Where the clumps grow among mushrooms
// (marked `big`), every clump is followed by SMALL_AFTER_BIG..+
// SMALL_AFTER_BIG_RANGE of the others before another one may grow. The
// garden's tone changes every GARDEN_TONE_RUN plants or so.
//
const FLOAT_KINDS = [
  { prefixes: ['sprout', 'sproutB'], hMin: 16, hRange: 8, weight: 1 },
  { prefixes: ['tiny', 'tinyB'], hMin: 12, hRange: 6, weight: 1 }
]
const LOW_FLOAT_KINDS = [
  { prefixes: ['shroom'], hMin: 22, hRange: 14, weight: 2 },
  { prefixes: ['sproutC', 'sproutD'], hMin: 18, hRange: 10, weight: 1, bag: true }
]
const FLOAT_SHRINK = 0.6
const GARDEN_KINDS = [
  { prefixes: ['upC', 'upD'], hMin: 26, hRange: 16, weight: 3, bag: true, big: true },
  { prefixes: ['shroom'], hMin: 20, hRange: 12, weight: 1 }
]
const SMALL_AFTER_BIG = 1
const SMALL_AFTER_BIG_RANGE = 2
const GARDEN_TONE_RUN = 3
//
// Under the hall's floor the plants are BURROW_SIZE of their size, so that
// what lives in the corridors is seen.
//
const BURROW_SIZE = 0.85
//
// The islands' own cuts: over the lake's right bank (from its tip
// RIGHT_BANK_BARE px on) nothing big hangs and no root; and no moss, vine
// or root reaches more than ENTRY_HANG_REACH px into the roots' hole's
// opening: nothing is over it there, so from the hall it hung in the air.
//
const RIGHT_BANK_BARE = 150
const ENTRY_HANG_REACH = 6
const SIDE = { prefixes: ['side', 'sideB'], hMin: 45, hRange: 20, weight: 1 }
//
// Pieces that grow nowhere: the hanging cushions of blue glowing bulbs
// round grey rock (hangC0) and of pale bells over dark rock (hangC1) —
// their painted rock reads as a stone stuck to the soil —, the
// jellyfish-like dome strung with beads (upD10), a hanging plant's look
// on one growing up, and the heap of ruffled shelves (upD11): nobody could
// tell what it was.
//
const LEFT_OUT = ['hangC0', 'hangC1', 'upD10', 'upD11']
//
// Pieces grown as another one: the hanging moss (hangC5) is painted with
// its strands' ends cut off by the piece under it on its sheet — the leafy
// one with pale flowers (hangC9) hangs wherever it would (taken in its
// place as it is drawn from the bag: every other plant of the level grows
// what and where it did).
//
const GROWN_AS = { hangC5: 'hangC9' }
//
// A root is drawn 1:1 with its picture as the game loads it (ROOT_SCALE:
// the scale of roots.png's compact copy, scripts/compact-assets.js —
// drawn bigger, a painting blown up, they looked soft): its size is its
// own at the most (ROOT_SIZE..1 of it: roots of every length). Only the
// pieces no taller than ROOT_MAX_H px so grow (the longest ones, twice as
// thick, hung like a tree's trunk over the way). One leaves ROOT_ROOM px of
// air under its tip at the least; else another is tried (ROOT_TRIES of
// them at the most).
//
const ROOT_SCALE = 0.65
const ROOT_SIZE = 0.6
const ROOT_MAX_H = 140
const ROOT_ROOM = 90
const ROOT_TRIES = 6
const ROOT_PREFIX = 'root'
const ROOT_TONE = 'root'
const KIT_SIZE_JITTER = 0.15
const KIT_MIN_H = 6
//
// The low greenery grows in front of the hero (cave-front.js paints it):
// all of the kit's pieces on the tops and the vines and moss hanging, and
// of the bigger plants the low ones (FRONT_KINDS: sprouts and tiny ones);
// the tall ones (bushes, mushrooms, stems) stand behind him, hiding
// nothing of him (the glow aphids live on them, cave-aphid.js).
//
const FRONT_KINDS = ['sprout', 'tiny']
//
// One of the upper lake's channels (Layout.UPPER_LAKE.vine) has one of the
// kit's vines (DRIP_VINE, at DRIP_VINE_SCALE world px per sheet px)
// hanging from its hole, in front of the hero: its drops run on down it and
// fall from its tip (dripVineTip: the lowest solid row of its piece, its
// middle) — laid apart from the rest, after them.
//
const DRIP_VINE = 'kitVine4'
const DRIP_VINE_SCALE = 0.46
const DRIP_VINE_TONE = 'olive'
//
// Round the muddy pool's way in (Layout.POCKET_POOL) grow two of the
// muddy mushrooms (dirty_mushrooms.png): one standing (MUD_SHROOMS: its
// piece, x, height) partly in its water by the way in, and one out of the
// wall over the pool (MUD_WALL_SHROOM: its piece, the wall's Y it grows
// from, its height), turned a quarter round to grow out of it; the wall's
// own plants within MUD_WALL_CLEAR px of it dropped once laid (`bare`).
// Laid apart from the rest, after them (none of the others moves for
// them); no aphid lives on them (upright).
//
const MUD_SHROOMS = [{ name: 'dirtyShroom2', x: 3850, h: 58 }]
const MUD_WALL_SHROOM = { name: 'dirtyShroom1', y: 744, h: 46 }
const MUD_WALL_CLEAR = 6
//
// On Layout.FRONT_GROWTH's stretch every plant standing on the top (its
// foot within FRONT_GROWTH_NEAR px of it) grows in front of the hero, the
// tall ones too.
//
const THIN_KEEP = 4
const FRONT_GROWTH_NEAR = 24
const BYTE_ALPHA = 3
const RGBA = 4
//
// How far from a free end or a wall a plant keeps; the gap round a stone.
//
const STONE_CLEAR = 6
const END_CLEAR = 30
const WALL_CLEAR = 20
//
// A garden plant whose spot is kept clear (a burrow's mouth, the pool's
// edge) is moved on CLEAR_STEP px at a time till it is past it.
//
const CLEAR_STEP = 8
const HALF = 0.5
//
// The soil is read every STEP px. A plant (a root) moved on past a stone
// (a hanging plant) goes STEP px further than just clear of it: its new
// box edge, worked out in floats, could land a hair short of the line and
// find the same stone again forever.
//
const STEP = 2
//
// A short free end gets a side plant at its middle this often; an end face at
// least TALL_FACE px tall is grown over like a wall, END_FACE_CLEAR px
// clear of its top and bottom. The roots' hole (ENTRY_*: its islands close
// together, thick with green as the way in) and the right bank's drop
// to the water (BANK_*) are grown over too (placeInEntry, placeOnBank).
// The hole's right side keeps its last ENTRY_LIP_BARE px over its lip
// bare of side plants (dropped once laid): seen from the hall under it,
// the ferns and the shelf fungus there stood out on the hole's dark as
// hanging in the air.
// The hole's plants' face line lies ENTRY_DEPTH px inside the soil: its
// ragged edge (the edge pieces) wanders a few px off the side's line, and
// a plant cut off exactly along the line left a black pocket wherever
// the soil's edge lay behind it.
//
const END_SIDE_CHANCE = 0.6
const TALL_FACE = 90
const END_FACE_CLEAR = 30
const ENTRY_TOP = 30
const ENTRY_SHRINK = 0.7
const ENTRY_RIM = 8
const ENTRY_LIP_BARE = 130
const ENTRY_BEND = 60
const ENTRY_DEPTH = 4
const BANK_REACH = 70
const BANK_FACE_CLEAR = 12
const BANK_SHRINK = 0.75
const BANK_FIND_STEPS = 12
//
// Plants keep this far from the lake's ends (and its surface's height);
// its bowl reaches LAKE_DEPTH px under its surface. A small platform at
// least FLOAT_PLANT_MIN_W wide gets a plant this often, off its middle by
// up to FLOAT_PLANT_SPREAD of its width.
//
const LAKE_CLEAR = 20
const LAKE_DEPTH = 300
const FLOAT_PLANT_MIN_W = 60
const FLOAT_PLANT_CHANCE = 0.75
const FLOAT_PLANT_SPREAD = 0.3
//
// A wall's face is open between the ceiling (WALL_CEIL_CLEAR under it)
// and the platforms running into it (kept WALL_PLATFORM_CLEAR clear) —
// the right one's down to POOL_WALL_CLEAR px over the pool's level only:
// the pool's far bank climbs into it that high, and nothing grows in the
// bank or the water.
//
const WALL_CEIL_CLEAR = 60
const WALL_PLATFORM_CLEAR = 40
const POOL_WALL_CLEAR = 200
//
// Spots kept clear, each on what it is on (a platform's id, or CEILING):
// x and half width round it — the stalk-eyes on the corridors' floors, the
// lantern on the hall's, the roots' hole (the ledge the hero lands on; on
// the ceiling only the hole itself and ENTRY_RIM px round it, so plants
// hang round its mouth), the pools in the chamber's pocket and in the
// depths' floor (Layout.POCKET_POOL, Layout.GLOW_POOL: POOL_CLEAR px past
// either end — nothing grows in their water), on the ceiling the
// damp spots the upper lake seeps through (Layout.SEEP_SPOTS, the holes its
// drops fall from among them: no plant's root within DRIP_CLEAR px of one,
// its leaves clear of it — no drop falls through a plant but the vine one
// hole's drops run down, DRIP_VINE), the slug's prong — all of it, from
// its root to PRONG_END_CLEAR
// px past its tip (bare soil the slug creeps on, its glowing mushrooms
// alone on it: cave-glow-shroom.js) — and
// the narrower half width the greenery kit's small plants
// keep (kitR: they may grow round the lantern's foot and where the hero
// lands). Nothing grows on a burrow's mouth either (Burrow.mouths: MOUTH_CLEAR
// px past either side of one, the kit's small plants MOUTH_KIT_CLEAR): a
// plant's root standing in a hole dug in the floor. The dry flowers on the
// floors (Layout.DRY_FLOWERS) keep DRY_FLOWER_CLEAR px of it to
// themselves (the kit's small plants DRY_FLOWER_KIT_CLEAR).
//
const CEILING = 'ceiling'
const STALK_EYE_CLEAR = 110
const STALK_EYE_KIT_CLEAR = 40
const POOL_CLEAR = 20
const DRIP_CLEAR = 36
const PRONG_END_CLEAR = 90
const SLUG_PRONG = Layout.PLATFORMS.find(p => p.id === Layout.SLUG.on)
const MOUTH_CLEAR = 46
const MOUTH_KIT_CLEAR = 30
const DRY_FLOWER_KIT_CLEAR = 34
//
// The depths' stalk-eye and its pit stand in bare soil: nothing grows
// from PIT_BARE.left px short of the eye to
// PIT_BARE.right px past the pit's open mouth.
//
const PIT_BARE = { left: 150, right: 130 }
const PIT_BARE_X1 = Layout.PIT.x - PIT_BARE.left
const PIT_BARE_X2 = Layout.PIT.mouth + PIT_BARE.right
//
// The nook in the hall's ceiling to the left of the roots' hole (from the
// left wall to the hole's side) has no plants at all on its ceiling: the
// owner took the bulb plant hanging in its top for clutter over the
// fossil and the mushroom below. NOOK_PAD px past its ends are kept bare too.
//
const NOOK_PAD = 30
const NOOK_X1 = Layout.WALL_COLLIDE_W
const NOOK_X2 = Layout.entryLip(-1).x
//
// The bank the lurker of the lake lunges over is kept low (no tall plant
// hides its head): LURKER_CLEAR px round a point LURKER_IN px in from the
// bank's tip.
//
const LURKER_IN = 150
const MUD_CLEAR = 42
const BY_TUNNEL = { x1: Layout.CRAWL_TUNNEL_X - 150, x2: Layout.CRAWL_TUNNEL_X + 40, y1: 2900, y2: 3010 }
const MUD_ROOF = { y1: 1960, y2: 2260 }
const LURKER_CLEAR = 130
const CLEAR = [
  { x: Layout.BANK_TIP_X - LURKER_IN, r: LURKER_CLEAR, kitR: 0, on: [Layout.lakeFloor().id] },
  ...Layout.STALK_EYES.map(eye => ({ x: eye.x, r: STALK_EYE_CLEAR * eye.scale, kitR: STALK_EYE_KIT_CLEAR * eye.scale, on: [eye.on] })),
  { x: Layout.LANTERN.x, r: 70, kitR: 45, on: [Layout.LANTERN.on] },
  { x: Layout.ENTRY_X, r: Layout.ENTRY_HALF_W + 50, kitR: 0, on: [Layout.START_PLATFORM] },
  { x: (Layout.entryLip(-1).x + Layout.entryLip(1).x) * HALF, r: (Layout.entryLip(1).x - Layout.entryLip(-1).x) * HALF + ENTRY_RIM, kitR: 0, on: [CEILING] },
  { x: (NOOK_X1 + NOOK_X2) * HALF, r: (NOOK_X2 - NOOK_X1) * HALF + NOOK_PAD, kitR: (NOOK_X2 - NOOK_X1) * HALF + NOOK_PAD, on: [CEILING] },
  ...[Layout.POCKET_POOL, Layout.GLOW_POOL, ...Layout.DEN_WATERS].map(pool => ({ x: (pool.x1 + pool.x2) * HALF, r: (pool.x2 - pool.x1) * HALF + POOL_CLEAR, kitR: (pool.x2 - pool.x1) * HALF + POOL_CLEAR, on: [pool.on] })),
  { x: Layout.DEN_HOLE.x, r: Layout.DEN_HOLE.bare, kitR: Layout.DEN_HOLE.bare, on: [Layout.DEN_HOLE.on] },
  ...Layout.SEEP_SPOTS.map(spot => ({ x: spot.x, r: DRIP_CLEAR, kitR: DRIP_CLEAR, on: [CEILING] })),
  ...Layout.DRY_FLOWERS.map(flower => ({ x: flower.x, r: Layout.DRY_FLOWER_CLEAR, kitR: DRY_FLOWER_KIT_CLEAR, on: [flower.on] })),
  { x: (SLUG_PRONG.x1 + SLUG_PRONG.x2) * HALF, r: (SLUG_PRONG.x2 - SLUG_PRONG.x1) * HALF + PRONG_END_CLEAR, kitR: (SLUG_PRONG.x2 - SLUG_PRONG.x1) * HALF + PRONG_END_CLEAR, on: [Layout.SLUG.on] },
  { x: (PIT_BARE_X1 + PIT_BARE_X2) * HALF, r: (PIT_BARE_X2 - PIT_BARE_X1) * HALF, kitR: (PIT_BARE_X2 - PIT_BARE_X1) * HALF, on: [Layout.PIT.on] }
]
//
// Every plant as placed is kept between visits (PLANTS_BAKE, bake-cache.js:
// keepBakes): read from the store, none is placed anew.
//
const PLANTS_BAKE = 'plants'
let plants = null
let plantsFromStore = false
let burrowMouths = null
let vineTip = null
const stems = new Map()
const bags = new Map()

/**
 * Paints the plants behind the hero that reach into a world rect (placed
 * once per page).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 */
export function paint(ctx, rect) {
  allPlants().forEach(pl => !pl.front && overlaps(pl.box, rect) && paintPlant(ctx, pl))
}

/**
 * The plants that grow in front of the hero (cave-front.js bakes them).
 * @returns {Array<{box: {x1: number, y1: number, x2: number, y2: number}}>} Plants, each with its world box
 */
export function frontPlants() {
  return allPlants().filter(pl => pl.front)
}

/**
 * Every plant painted into the rock (all but the low ones in front of the
 * hero: cave-front.js cuts those away where these lie over them, and bakes
 * these again to draw them over the hero and what walks behind them).
 * @returns {Array<{box: {x1: number, y1: number, x2: number, y2: number}}>} Plants, each with its world box
 */
export function inRock() {
  return allPlants().filter(pl => !pl.front)
}

/**
 * The plants that grow up out of the soil's top behind the hero (what the
 * aphids live on, cave-aphid.js), each as it is painted.
 * @returns {Array<{name: string, x: number, y: number, h: number, flip: boolean, angle: number, pivot: number}>}
 */
export function upright() {
  return allPlants().filter(pl => pl.up && !pl.front && !pl.prop)
}

/**
 * Where the drops of the upper lake's vine-hung channel fall from: its
 * vine's tip (see DRIP_VINE).
 * @returns {{x: number, y: number}} World point
 */
export function dripVineTip() {
  vineTip ??= tipOf(dripVine())
  return vineTip
}

/**
 * Paints one plant at its world place (cut off along the soil it grows
 * from).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {Object} pl - A plant (from frontPlants)
 */
export function paintPlant(ctx, pl) {
  clipTo(ctx, pl.clip)
  Atlas.drawPiece(ctx, pl.name, pl.x, pl.y, pl.h, { flip: pl.flip, hang: pl.hang, angle: pl.angle, pivot: pl.pivot, tone: pl.tone, shade: SHADE, shadeAmount: SHADE_AMOUNT })
  ctx.restore()
}
/**
 * Keeps every plant as placed for the next visit (see PLANTS_BAKE) — once
 * they are placed, not when they were read from the store itself.
 * @param {string} scope - The bake store's folder (Layout.BAKE_SCOPE)
 */
export function keepBakes(scope) {
  plants && !plantsFromStore && BakeCache.keepJson(scope, PLANTS_BAKE, plants)
}
//
// Every plant: read from the store (PLANTS_BAKE) or placed, once per page.
//
function allPlants() {
  if (plants) return plants
  plants = BakeCache.json(Layout.BAKE_SCOPE, PLANTS_BAKE)
  plantsFromStore = Boolean(plants)
  plants ??= place()
  return plants
}
function overlaps(box, rect) {
  return box.x2 >= rect.x1 && box.x1 <= rect.x2 && box.y2 >= rect.y1 && box.y1 <= rect.y2
}
//
// Only what is inside the outline is painted (until ctx.restore()).
//
function clipTo(ctx, pts) {
  ctx.save()
  ctx.beginPath()
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))
  ctx.closePath()
  ctx.clip()
}
//
// Every plant: hanging in islands under the ledges and the ceiling,
// standing in islands on the tops, in islands on the walls and the ledges'
// free ends, one here and there on the small platforms, the aphids'
// garden. The hanging ones come after the tops' in the list (painted over
// them).
//
function place() {
  const rng = createSeededRandom(SEED)
  const hangs = []
  const out = []
  Layout.PLATFORMS.filter(p => p.kind === Layout.PLATFORM_KIND.LEDGE && !isDen(p) && p.id !== Layout.PIT.on).forEach(p => {
    growUnder(rng, hangs, { ...runOf(p), on: p.id }, x => Platform.undersideAt(p, x))
    placeOnEnd(rng, hangs, p, -1)
    placeOnEnd(rng, hangs, p, 1)
  })
  const ceiling = { from: Layout.WALL_COLLIDE_W + WALL_CLEAR, to: Layout.WORLD_W - Layout.WALL_COLLIDE_W - WALL_CLEAR, on: CEILING }
  growUnder(rng, hangs, ceiling, Layout.ceilingBottomAt)
  Layout.PLATFORMS.filter(p => p.kind !== Layout.PLATFORM_KIND.FLOAT && !isDen(p)).forEach(p => growOnTop(rng, out, p))
  hangs.forEach(pl => out.push(pl))
  growInDen(out)
  placeOnWall(rng, out, -1)
  placeOnWall(rng, out, 1)
  placeInEntry(rng, out)
  placeOnBank(rng, out)
  Layout.PLATFORMS.filter(p => p.kind === Layout.PLATFORM_KIND.FLOAT && p.w >= FLOAT_PLANT_MIN_W).forEach(p => placeOnFloat(rng, p.bare ? [] : out, p))
  const garden = gardenOf(out)
  const all = [...out, ...garden].map(pl => (pl.box.y2 < Layout.PASSAGE_TOP_Y || pl.turned ? pl : shrunk(pl, BURROW_SIZE)))
  const growth = Layout.FRONT_GROWTH
  const top = topOf(Layout.PLATFORMS.find(p => p.id === growth.on))
  all.forEach(pl => pl.up && pl.x >= growth.x1 && pl.x <= growth.x2 && Math.abs(pl.y - top(pl.x)) <= FRONT_GROWTH_NEAR && (pl.front = true))
  const kept = oneByTunnel(thinned(all.filter(pl => !pl.bare)).filter(pl => !isByMud(pl)))
  kept.push(dripVine(), ...mudShrooms())
  return kept
}
//
// Whether a plant hangs by a root that drips mud there, or by the
// thorn shooter hanging there (within MUD_CLEAR px of its foot).
//
function isByMud(pl) {
  return !pl.up && pl.y > MUD_ROOF.y1 && pl.y < MUD_ROOF.y2 && [...Layout.ROCK_ROOTS, Layout.HANG_SHOOTER].some(spot => Math.abs(spot.x - pl.x) < MUD_CLEAR)
}
//
// Before the mouth of the woodlice's tunnel onto the low way (BY_TUNNEL) only one plant is left
// standing, the one farthest from it: a thicket there hid who comes out.
//
function oneByTunnel(all) {
  const by = all.filter(pl => pl.up && pl.x > BY_TUNNEL.x1 && pl.x < BY_TUNNEL.x2 && pl.y > BY_TUNNEL.y1 && pl.y < BY_TUNNEL.y2)
  const left = by.reduce((best, pl) => (best && best.x <= pl.x ? best : pl), null)
  return all.filter(pl => pl === left || !by.includes(pl))
}
//
// The last hall's plants (see Layout.DEN_GROUNDS): under the depths' slab — its low way in —, under and
// on the soil of the hall itself.
//
function growInDen(out) {
  const rng = createSeededRandom(DEN_SEED)
  const hangs = []
  Layout.PLATFORMS.filter(p => p.kind === Layout.PLATFORM_KIND.LEDGE && (isDen(p) || p.id === Layout.PIT.on)).forEach(p => {
    const run = runOf(p)
    growUnder(rng, hangs, { ...run, from: Math.max(run.from, Layout.DEN_X1), on: p.id }, x => Platform.undersideAt(p, x))
  })
  Layout.PLATFORMS.filter(isDen).forEach(p => growOnTop(rng, out, p))
  hangs.forEach(pl => out.push(pl))
}
function isDen(p) {
  return Layout.DEN_GROUNDS.includes(p.id)
}
//
// Between the two thorn shooters only one of THIN_KEEP of the plants on the soil's top is left: they hid what goes on there.
//
function thinned(all) {
  const [left, right] = Layout.THORN_SHOOTERS
  const ground = topOf(Layout.PLATFORMS.find(p => p.id === left.on))
  let n = 0
  return all.filter(pl => {
    const isThere = pl.up && !pl.front && pl.x > left.x && pl.x < right.x && Math.abs(pl.y - ground(pl.x)) <= FRONT_GROWTH_NEAR
    return !isThere || n++ % THIN_KEEP === 0
  })
}
//
// The islands standing along a platform's top.
//
function growOnTop(rng, out, p) {
  const run = runOf(p)
  const from = p.id === Layout.DEN_FLOOR ? Layout.DEN_X1 : run.from
  const top = { from, to: run.to, on: p.id, stones: Platform.stoneSpansOn(p), bigStones: bigStonesOn(p), ground: topOf(p) }
  Isles.along(rng, top.from, top.to, Isles.SURFACE.TOP, top.ground).forEach(isle => isle.members.forEach(member => {
    const n = Isles.countOf(rng, member, isle.depth)
    for (let i = 0; i < n; i++) standIn(rng, out, isle, member, top)
  }))
}
//
// One of an island's standing plants on a top ({from, to, on, stones,
// bigStones, ground}), moved on past a stone it would stand on (the kit's
// small ones grow over the small stones as on the soil) — if it can grow
// there.
//
function standIn(rng, out, isle, member, top) {
  const spot = Isles.spotIn(rng, isle, member)
  const name = member.names ? anyOf(rng, member.names) : member.scale ? anyOf(rng, pieceNames(member.prefixes[0])) : pickName(rng, member)
  const h = heightOf(rng, member, name, spot.size)
  const flip = rng() < HALF
  const stones = member.scale ? top.bigStones : top.stones
  let x = spot.at
  let plant = standing(name, x, h, flip, top.ground, spot.lean)
  for (let stone = onStone(plant, stones); stone; stone = onStone(plant, stones)) {
    x = stone.x2 + STONE_CLEAR + (x - plant.box.x1) + STEP
    plant = standing(name, x, h, flip, top.ground, spot.lean)
  }
  plant.front = Boolean(member.scale) || isLowGreen(name)
  plant.tone = toneOf(name, spot.tone)
  const ok = x >= top.from && x <= top.to && plant.fits && isClear(x, top.on, Boolean(member.scale)) && !inLake(x, top.ground(x))
  ok && out.push(plant)
}
//
// The islands hanging along an underside run ({from, to, on}) from what is
// over it (`ceilingAt`: the soil's lower edge at an X).
//
function growUnder(rng, out, run, ceilingAt) {
  Isles.along(rng, run.from, run.to, Isles.SURFACE.UNDER, ceilingAt).forEach(isle => isle.members.forEach(member => {
    const n = Isles.countOf(rng, member, isle.depth)
    for (let i = 0; i < n; i++) hangIn(rng, out, isle, member, run, ceilingAt)
  }))
}
//
// One of an island's hanging plants: a root, a moss cushion turned over, a
// vine or a leafy hanging piece.
//
function hangIn(rng, out, isle, member, run, ceilingAt) {
  const spot = Isles.spotIn(rng, isle, member)
  if (member.as === Isles.MEMBER.ROOT) return hangRoot(rng, out, spot.at, run, ceilingAt)
  const name = member.names ? anyOf(rng, member.names) : member.scale ? anyOf(rng, pieceNames(member.prefixes[0])) : pickName(rng, member)
  const h = heightOf(rng, member, name, spot.size)
  const flip = rng() < HALF
  const kit = Boolean(member.scale)
  const at = kit ? spot.at : pastEntry(spot.at, Atlas.widthAt(name, h), run.on)
  const plant = member.as === Isles.MEMBER.MOSS
    ? turned(name, at, h, flip, ceilingAt, UP_SINK)
    : hanging(name, at, h, flip, ceilingAt, kit ? UP_SINK : HANG_SINK, spot.lean)
  plant.front = kit
  plant.tone = spot.tone
  plant.bare = kit && intoEntry(plant, run.on)
  const banked = member.prefixes[0] === Isles.HANG_BIG && overRightBank(spot.at, run.on)
  const ok = !banked && plant.fits && !intoWall(plant) && spot.at >= run.from && spot.at <= run.to && isClear(spot.at, run.on, kit)
  ok && out.push(plant)
}
//
// A hanging plant `w` px wide kept whole under the ceiling right of the
// roots' hole: moved on till none of it hangs off the hole's lip.
//
function pastEntry(x, w, on) {
  const lip = Layout.entryLip(1).x
  return on === CEILING && x > Layout.ENTRY_X ? Math.max(x, lip + ENTRY_RIM + w * HALF) : x
}
//
// A root hanging at x (see ROOT_SCALE, ROOT_MAX_H), its thin top sunk into
// the soil (ROOT_SINK, ROOT_SINK_SHARE); none over the right bank.
//
function hangRoot(rng, out, x, run, ceilingAt) {
  if (x < run.from || x > run.to || !isClear(x, run.on) || overRightBank(x, run.on)) return
  const names = pieceNames(ROOT_PREFIX).filter(name => Atlas.naturalHeight(name) * ROOT_SCALE <= ROOT_MAX_H)
  for (let n = 0; n < ROOT_TRIES; n++) {
    const name = anyOf(rng, names)
    const h = Atlas.naturalHeight(name) * ROOT_SCALE * (ROOT_SIZE + rng() * (1 - ROOT_SIZE))
    const root = hanging(name, x, h, rng() < HALF, ceilingAt, ROOT_SINK + h * ROOT_SINK_SHARE)
    if (!root.fits) return
    if (Surface.raycast(x, ceilingAt(x) + h, 0, 1, ROOT_ROOM)) continue
    root.bare = intoEntry(root, run.on)
    root.tone = ROOT_TONE
    out.push(root)
    return
  }
}
//
// A member's plant's height, `size` times its usual one.
//
function heightOf(rng, member, name, size) {
  return (member.scale ? kitHeight(rng, name, member.scale) : member.hMin + rng() * member.hRange) * size
}
//
// A piece's tone: its island's, but mushrooms keep their own paint.
//
function toneOf(name, tone) {
  return STEMMED.some(prefix => name.startsWith(prefix)) ? null : tone
}
function anyOf(rng, names) {
  return names[Math.floor(rng() * names.length)]
}
//
// The muddy mushrooms round the muddy pool's way in (see MUD_SHROOMS).
//
function mudShrooms() {
  const ground = topOf(Layout.PLATFORMS.find(p => p.id === Layout.POCKET_POOL.on))
  const shrooms = MUD_SHROOMS.map(spot => standing(spot.name, spot.x, spot.h, false, ground))
  shrooms.push(mudWallShroom())
  shrooms.forEach(shroom => (shroom.prop = true))
  return shrooms
}
//
// The muddy mushroom growing out of the wall over the pool (see
// MUD_WALL_SHROOM).
//
function mudWallShroom() {
  const spot = MUD_WALL_SHROOM
  return turnedOut(spot.name, spot.h, false, Layout.rightWallX(spot.y), spot.y, -1, Layout.rightWallX)
}
//
// The vine hanging from the upper lake's channel hole (see DRIP_VINE).
//
function dripVine() {
  const x = Layout.UPPER_LAKE.vine
  const vine = hanging(DRIP_VINE, x, Atlas.piece(DRIP_VINE).height * DRIP_VINE_SCALE, false, Layout.ceilingBottomAt, UP_SINK)
  vine.front = true
  vine.tone = DRIP_VINE_TONE
  return vine
}
//
// A hanging plant's tip in the world: the lowest solid row of its piece
// (its middle), turned and placed as it is painted (Atlas.drawPiece).
//
function tipOf(pl) {
  const src = Atlas.piece(pl.name)
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data
  let row = src.height - 1
  while (row > 0 && !rowHas(data, src.width, row)) row--
  let sum = 0
  let n = 0
  for (let x = 0; x < src.width; x++) data[(row * src.width + x) * RGBA + BYTE_ALPHA] >= BASE_ALPHA && (sum += x, n++)
  const w = Atlas.widthAt(pl.name, pl.h)
  const lx = (sum / Math.max(1, n) / src.width - HALF) * w * (pl.flip ? -1 : 1)
  const pivot = pl.h * pl.pivot
  const ly = (row + 1) / src.height * pl.h - pivot
  const c = Math.cos(pl.angle)
  const sn = Math.sin(pl.angle)
  return { x: pl.x + lx * c - ly * sn, y: pl.y + pivot + lx * sn + ly * c }
}
//
// The aphids' home (Layout.APHID_HOME) on the pool's floor, up to short of
// the pool, grows thicker with plants they feed on: one of GARDEN_KINDS
// (a big one followed by small ones, see nextKind) every
// GARDEN_GAP..+RANGE px where none stands within `gap` * HALF px yet on
// that floor (its foot within its height of the new one's; moved on past
// a big stone; over the small ones baked into the soil, as the kit's
// greenery grows; moved on past a spot kept clear too — a burrow's
// mouth, here only GARDEN_MOUTH_CLEAR px past its lips: the woodlice's
// burrows lie close by the pool —, so the aphids living on them are spread
// all along it, up to the pool), up its slope too (no steeper than
// GARDEN_TILT rad).
// Thicker still the slope up to the chamber's stalk-eye on its left,
// from GARDEN_LEFT_FROM up to GARDEN_LEFT_CLEAR px short of its foot: one
// every GARDEN_LEFT_GAP..+RANGE px, up to GARDEN_LEFT_TILT rad steep (its
// edge falling away under its foot by GARDEN_LEFT_DIP of its height at the
// most), behind the big stones there too (their foot hidden by them), as
// near the stalk-eye as the kit's small greenery grows (`kit`, see CLEAR).
// And on down the corridor from there (to Layout.GARDEN_LEFT_X): one every
// GARDEN_FAR_GAP..+RANGE px where none stands yet — few.
// Its own draw: the rest of the cave's greenery stays as it was; sized
// down under the hall's floor as the corridors' plants are.
//
function gardenOf(all) {
  const rng = createSeededRandom(GARDEN_SEED)
  const p = Layout.PLATFORMS.find(q => q.id === Layout.POCKET_POOL.on)
  const stones = Platform.frontStones().filter(stone => stone.p === p).map(stone => ({ x1: stone.x - Atlas.widthAt(stone.name, stone.h) * HALF, x2: stone.x + Atlas.widthAt(stone.name, stone.h) * HALF }))
  const ground = topOf(p)
  const out = []
  const spans = [
    { x1: Layout.APHID_HOME.x1, x2: Layout.POCKET_POOL.x1, gap: GARDEN_GAP, range: GARDEN_GAP_RANGE, tilt: GARDEN_TILT, dip: DIP_SHARE, kit: false, rocks: true, mouth: GARDEN_MOUTH_CLEAR },
    { x1: GARDEN_LEFT_FROM, x2: Layout.GUARD_EYE_X - GARDEN_LEFT_CLEAR, gap: GARDEN_LEFT_GAP, range: GARDEN_LEFT_GAP_RANGE, tilt: GARDEN_LEFT_TILT, dip: GARDEN_LEFT_DIP, kit: true, rocks: false },
    { x1: Layout.GARDEN_LEFT_X, x2: GARDEN_LEFT_FROM, gap: GARDEN_FAR_GAP, range: GARDEN_FAR_GAP_RANGE, tilt: GARDEN_LEFT_TILT, dip: GARDEN_LEFT_DIP, kit: true, rocks: false }
  ]
  spans.forEach(span => plantSpan(rng, all, out, p, stones, ground, span))
  return out
}
//
// The garden's plants over one stretch of its floor (see gardenOf).
//
function plantSpan(rng, all, out, p, stones, ground, span) {
  const state = { small: 0 }
  let tone = Tone.pick(rng)
  for (let x = span.x1 + rng() * span.gap; x < span.x2; x += span.gap + rng() * span.range) {
    const kind = nextKind(rng, GARDEN_KINDS, state)
    const name = pickName(rng, kind)
    const h = kind.hMin + rng() * kind.hRange
    const flip = rng() < HALF
    tone = rng() * GARDEN_TONE_RUN < 1 ? Tone.pick(rng) : tone
    let plant = standing(name, x, h, flip, ground)
    for (let stone = span.rocks && onStone(plant, stones); stone || (x < span.x2 && !isClear(x, p.id, span.kit, span.mouth)); stone = span.rocks && onStone(plant, stones)) {
      x = stone ? stone.x2 + STONE_CLEAR + (x - plant.box.x1) + STEP : x + CLEAR_STEP
      plant = standing(name, x, h, flip, ground)
    }
    const crowded = all.some(pl => pl.up && !pl.front && Math.abs(pl.x - x) < span.gap * HALF && Math.abs(pl.y - plant.y) < plant.h)
    const grows = plant.dip <= plant.h * span.dip && Math.abs(Math.atan(plant.slope)) <= span.tilt
    plant.tone = toneOf(name, tone)
    x < span.x2 && grows && !crowded && out.push(plant)
  }
}
//
// A plant made smaller about the point it grows from (its foot, or —
// hanging — its top): its height and its box; it is still cut off along
// the same soil. It is painted with the soil, behind everything alive.
//
function shrunk(pl, size) {
  const box = { x1: pl.x + (pl.box.x1 - pl.x) * size, x2: pl.x + (pl.box.x2 - pl.x) * size, y1: pl.y + (pl.box.y1 - pl.y) * size, y2: pl.y + (pl.box.y2 - pl.y) * size }
  return { ...pl, h: pl.h * size, box }
}
//
// A small platform's one plant: over the lake one of FLOAT_KINDS; in the
// shaft (low, under the hall's floor) one of LOW_FLOAT_KINDS, smaller.
//
function placeOnFloat(rng, out, p) {
  if (rng() > FLOAT_PLANT_CHANCE) return
  const x = p.x + (rng() * 2 - 1) * p.w * FLOAT_PLANT_SPREAD
  const low = p.y > Layout.lakeFloor().y + LAKE_DEPTH
  const kind = pickKind(rng, low ? LOW_FLOAT_KINDS : FLOAT_KINDS)
  const name = pickName(rng, kind)
  const plant = standing(name, x, (kind.hMin + rng() * kind.hRange) * (low ? FLOAT_SHRINK : 1), rng() < HALF, topOf(p))
  plant.front = isLowGreen(plant.name)
  plant.tone = toneOf(name, Tone.pick(rng))
  plant.fits && out.push(plant)
}
//
// The next kind among kinds some of which are big (see SMALL_AFTER_BIG):
// a small one while some are still owed after the last big one.
//
function nextKind(rng, kinds, state) {
  const small = kinds.filter(kind => !kind.big)
  const kind = pickKind(rng, state.small > 0 && small.length ? small : kinds)
  state.small = kind.big ? SMALL_AFTER_BIG + Math.floor(rng() * (SMALL_AFTER_BIG_RANGE + 1)) : Math.max(0, state.small - 1)
  return kind
}
function kitHeight(rng, name, scale) {
  return Math.max(KIT_MIN_H, Atlas.piece(name).height * scale * (1 + (rng() * 2 - 1) * KIT_SIZE_JITTER))
}
//
// Whether a hanging piece's tip lies in a side wall's soil.
//
function intoWall({ box }) {
  return box.x1 < Layout.leftWallX(box.y2) || box.x2 > Layout.rightWallX(box.y2)
}
//
// Whether a piece hung from the ceiling reaches more than ENTRY_HANG_REACH
// px into the roots' hole's opening, measured at its lip.
//
function intoEntry(plant, on) {
  if (on !== CEILING) return false
  return plant.box.x2 > Layout.entryLip(-1).x + ENTRY_HANG_REACH && plant.box.x1 < Layout.entryLip(1).x - ENTRY_HANG_REACH
}
//
// Whether x on an underside lies over the lake's right bank (see
// RIGHT_BANK_BARE).
//
function overRightBank(x, on) {
  return on === CEILING && x >= Layout.BANK_TIP_X2 && x <= Layout.BANK_TIP_X2 + RIGHT_BANK_BARE
}
//
// A platform's big stones (the ones in front of the hero) as spans along
// its top.
//
function bigStonesOn(p) {
  return Platform.frontStones().filter(stone => stone.p === p).map(stone => ({ x1: stone.x - Atlas.widthAt(stone.name, stone.h) / 2, x2: stone.x + Atlas.widthAt(stone.name, stone.h) / 2 }))
}
//
// Whether a plant is of the low greenery that grows in front of the hero
// (see FRONT_KINDS).
//
function isLowGreen(name) {
  return FRONT_KINDS.some(prefix => name.startsWith(prefix))
}
//
// The stone (with its joints) a plant would stand on, if any.
//
function onStone(plant, stones) {
  return stones.find(s => plant.box.x2 > s.x1 - STONE_CLEAR && plant.box.x1 < s.x2 + STONE_CLEAR)
}
//
// A ledge's free end (side -1: the left one): a short face gets a side
// plant at its middle now and then, if it is no taller than the face (on a
// thin tip it hung in the air beside it, cut off upright); a face at least TALL_FACE px tall is
// grown over like a wall, END_FACE_CLEAR px clear of its top and bottom —
// none where the end is kept clear.
//
function placeOnEnd(rng, out, p, side) {
  const face = Platform.endFace(p, side)
  if (!face || !isClear(side < 0 ? p.x1 : p.x2, p.id)) return
  if (face.y2 - face.y1 >= TALL_FACE) {
    placeAlong(rng, out, { at: face.at, out: side, y1: face.y1 + END_FACE_CLEAR, y2: face.y2 - END_FACE_CLEAR })
    return
  }
  if (rng() > END_SIDE_CHANCE) return
  const mid = (face.y1 + face.y2) * HALF
  const plant = sideways(rng, face.at(mid), mid, side, face.at, pickName(rng, SIDE), SIDE.hMin + rng() * SIDE.hRange)
  plant.tone = Tone.pick(rng)
  plant.h <= face.y2 - face.y1 && out.push(plant)
}
//
// A plant standing with its foot at x on the ground under it (`groundAt`:
// the soil's top edge at an X), square to that edge, sunk UP_SINK px into
// it (and as much deeper as the edge falls away under its foot), leaning
// `lean` rad off the square, cut off along the edge.
//
function standing(name, x, h, flip, groundAt, lean = 0) {
  return rooted(name, x, h, flip, { lineAt: groundAt, up: true, sink: UP_SINK, lean })
}
//
// A plant (a root) hanging with its foot at x from what is over it
// (`ceilingAt`: the soil's lower edge at an X), square to that edge, sunk
// `sink` px into it, leaning `lean` rad off the square, cut off along the
// edge.
//
function hanging(name, x, h, flip, ceilingAt, sink, lean = 0) {
  return rooted(name, x, h, flip, { lineAt: ceilingAt, up: false, sink, lean })
}
//
// A piece painted standing (its foot its art's last rows) hung upside
// down off an underside (`ceilingAt`, its Y at an X): turned over about
// its foot, square to the edge, the foot `sink` px up in the soil — and
// as much higher as the edge rises from its line over the foot —, cut off
// along the edge; it grows in front of the hero (the kit on a ceiling).
//
function turned(name, x, h, flip, ceilingAt, sink) {
  const w = Atlas.widthAt(name, h)
  const foot = Atlas.footOf(name, true)
  const half = foot.w * w * HALF
  const span = Math.max(SLOPE_SPAN, half)
  const slope = (ceilingAt(x + span) - ceilingAt(x - span)) / (2 * span)
  const tilt = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(slope)))
  let gap = 0
  for (let dx = -half; dx <= half; dx += STEP) gap = Math.max(gap, ceilingAt(x) + slope * dx - ceilingAt(x + dx))
  const off = (foot.cx - HALF) * w * (flip ? -1 : 1)
  const cx = x + off * Math.cos(tilt)
  const py = ceilingAt(x) + off * Math.sin(tilt)
  const pivot = foot.at * h - sink - gap
  const angle = Math.PI + tilt
  const box = turnedBox(cx, py, w, h, pivot, angle)
  const clip = [{ x: box.x1, y: box.y2 }]
  for (let ex = box.x1; ex < box.x2 + STEP; ex += STEP) clip.push({ x: ex, y: ceilingAt(ex) - CLIP_DROP })
  clip.push({ x: box.x2 + STEP, y: box.y2 })
  const fits = gap <= h * DIP_SHARE && Math.abs(Math.atan(slope)) <= TILT_MAX
  return { name, x: cx, y: py - pivot + h, h, flip, hang: false, up: false, turned: true, front: true, angle, pivot: pivot / h, box, clip, fits, dip: gap, slope }
}
//
// A plant growing out of a soil edge at x (`edge.lineAt`, the edge's Y at
// an X; `edge.up`: it grows up off a top, else hangs down off an
// underside): its foot (the middle of its art's first or last rows) at
// the edge, the plant turned square to the edge about the foot (the edge
// sloping down to the right turns it clockwise), `edge.sink` px into the
// soil — and deeper by as far as the edge falls away from its line under
// the foot, so no part of the foot is in the air; `fits` unless that
// would bury too much of it or the edge is too steep (`dip`: how far the
// edge falls away, `slope`: its slope, kept for a looser test). Cut off
// along the edge: its outline runs along the edge over its width
// (CLIP_DROP px on the open side) and round its far side.
//
function rooted(name, x, h, flip, edge) {
  const w = Atlas.widthAt(name, h)
  const foot = Atlas.footOf(name, edge.up)
  const span = Math.max(SLOPE_SPAN, foot.w * w * HALF)
  const slope = (edge.lineAt(x + span) - edge.lineAt(x - span)) / (2 * span)
  const angle = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(slope))) + (edge.lean ?? 0)
  const away = edge.up ? 1 : -1
  //
  // A leaning foot lifts one of its corners off the edge: sunk that much
  // deeper.
  //
  let gap = 0
  for (let dx = -foot.w * w * HALF; dx <= foot.w * w * HALF; dx += STEP) gap = Math.max(gap, (edge.lineAt(x + dx) - edge.lineAt(x) - slope * dx) * away)
  gap += Math.abs(Math.sin(edge.lean ?? 0)) * foot.w * w * HALF
  const off = (foot.cx - HALF) * w * (flip ? -1 : 1)
  const cx = x - off * Math.cos(angle)
  const py = edge.lineAt(x) - off * Math.sin(angle)
  edge.up && (gap += stemLift(name, edge, { cx, py, w, h, flip, angle, pivot: (foot.at * h - edge.sink - gap) / h }))
  const sink = edge.sink + gap
  const fits = gap <= h * DIP_SHARE && Math.abs(Math.atan(slope)) <= TILT_MAX
  const pivot = (edge.up ? foot.at * h - sink : foot.at * h + sink) / h
  const top = py - pivot * h
  const box = turnedBox(cx, py, w, h, pivot * h, angle)
  const clip = [{ x: box.x1, y: edge.up ? box.y1 : box.y2 }]
  for (let ex = box.x1; ex < box.x2 + STEP; ex += STEP) clip.push({ x: ex, y: edge.lineAt(ex) + CLIP_DROP * away })
  clip.push({ x: box.x2 + STEP, y: edge.up ? box.y1 : box.y2 })
  return { name, x: cx, y: edge.up ? top + h : top, h, flip, hang: !edge.up, up: edge.up, angle, pivot, box, clip, fits, dip: gap, slope }
}
//
// How much deeper a mushroom standing as `at` says (its pivot point at
// cx, py; `pivot` its share of the height down to it) sinks so every
// stem's foot reaches the soil under it (see STEM_FEET); 0 for any other
// plant.
//
function stemLift(name, edge, at) {
  if (!STEMMED.some(prefix => name.startsWith(prefix))) return 0
  const c = Math.cos(at.angle)
  const s = Math.sin(at.angle)
  let lift = 0
  for (const stem of stemsOf(name)) {
    const lx = (stem.u - HALF) * at.w * (at.flip ? -1 : 1)
    const ly = (stem.v - at.pivot) * at.h
    const x = at.cx + lx * c - ly * s
    const y = at.py + lx * s + ly * c
    lift = Math.max(lift, edge.lineAt(x) - y)
  }
  return lift / c
}
//
// A mushroom piece's stems' feet (see STEM_FEET): the middle of each such
// column and its lowest px (shares of its width and height); read once.
//
function stemsOf(name) {
  if (stems.has(name)) return stems.get(name)
  const src = Atlas.piece(name)
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data
  const out = []
  for (let x = 0; x < src.width; x++) {
    let y = src.height - 1
    while (y >= 0 && data[(y * src.width + x) * RGBA + BYTE_ALPHA] < BASE_ALPHA) y--
    y >= src.height * (1 - STEM_FEET) && out.push({ u: (x + HALF) / src.width, v: (y + 1) / src.height })
  }
  stems.set(name, out)
  return out
}
//
// The box round a piece w × h turned by `angle` about a point `pivot` px
// down its middle line, that point at (px, py).
//
function turnedBox(px, py, w, h, pivot, angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const xs = []
  const ys = []
  for (const lx of [-w / 2, w / 2]) {
    for (const ly of [-pivot, h - pivot]) {
      xs.push(px + lx * c - ly * s)
      ys.push(py + lx * s + ly * c)
    }
  }
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) }
}
function rowHas(data, w, y) {
  for (let x = 0; x < w; x++) if (data[(y * w + x) * RGBA + BYTE_ALPHA] >= BASE_ALPHA) return true
  return false
}
//
// Plants up an open stretch of a wall's face (dir -1: the left wall, its
// face looking right): the side plants, and between them the tops' own
// plants turned to grow out of the face.
//
function placeOnWall(rng, out, dir) {
  const at = y => dir < 0 ? Layout.leftWallX(y) : Layout.rightWallX(y)
  const grown = []
  wallOpenings(dir).forEach(open => placeAlong(rng, grown, { at, out: -dir, y1: open.y1, y2: open.y2 }))
  const shroom = dir > 0 ? padded(mudWallShroom().box, MUD_WALL_CLEAR) : null
  grown.forEach(plant => {
    shroom && overlaps(plant.box, shroom) && (plant.bare = true)
    out.push(plant)
  })
}
function padded(box, pad) {
  return { x1: box.x1 - pad, y1: box.y1 - pad, x2: box.x2 + pad, y2: box.y2 + pad }
}
//
// Both sides of the roots' hole the hero drops in through, from ENTRY_TOP
// down to END_FACE_CLEAR px over where they bend away into the ceiling's
// underside (its last ENTRY_BEND px);
// smaller (ENTRY_SHRINK) so the hole stays open; the right side's last
// stretch over its lip without side plants (ENTRY_LIP_BARE).
//
function placeInEntry(rng, out) {
  ;[-1, 1].forEach(side => {
    const at = y => Layout.entrySideX(y, side) + side * ENTRY_DEPTH
    const lip = Layout.entryLip(side).y - ENTRY_BEND
    const grown = []
    placeAlong(rng, grown, { at, out: -side, y1: ENTRY_TOP, y2: lip - END_FACE_CLEAR, shrink: ENTRY_SHRINK, surface: Isles.SURFACE.ENTRY })
    grown.forEach(plant => (side < 0 || !isSideways(plant) || plant.y - plant.h * HALF < lip - ENTRY_LIP_BARE) && out.push(plant))
  })
}
//
// Whether a plant is a side plant (SIDE), grown out of a face sideways.
//
function isSideways(plant) {
  return SIDE.prefixes.some(prefix => plant.name.startsWith(prefix))
}
//
// The right bank's steep drop to the water: from BANK_FACE_CLEAR px under
// the bank's top down to LAKE_CLEAR px over the water; smaller
// (BANK_SHRINK). Its face is found on the bank's soil (BANK_FIND_STEPS
// halvings between the water's end and BANK_REACH px past it).
//
function placeOnBank(rng, out) {
  const p = Layout.lakeFloor()
  const x1 = Layout.LAKE_X2 - BANK_REACH
  const x2 = Layout.LAKE_X2 + BANK_REACH
  const at = y => bankFaceAt(p, x1, x2, y)
  placeAlong(rng, out, { at, out: -1, y1: Platform.surfaceAt(p, x2) + BANK_FACE_CLEAR, y2: Layout.LAKE_SURFACE_Y - LAKE_CLEAR, shrink: BANK_SHRINK })
}
function bankFaceAt(p, x1, x2, y) {
  let a = x1
  let b = x2
  for (let i = 0; i < BANK_FIND_STEPS; i++) {
    const m = (a + b) * HALF
    Platform.surfaceAt(p, m) > y ? (a = m) : (b = m)
  }
  return (a + b) * HALF
}
//
// Islands of plants up a stretch of a face ({at: its X at a Y, out: the way
// it looks, y1..y2, shrink, surface: of Isles.SURFACE}).
//
function placeAlong(rng, out, face) {
  const shrink = face.shrink ?? 1
  Isles.along(rng, face.y1, face.y2, face.surface ?? Isles.SURFACE.WALL, y => y).forEach(isle => isle.members.forEach(member => {
    const n = Isles.countOf(rng, member, isle.depth)
    for (let i = 0; i < n; i++) growOut(rng, out, isle, member, face, shrink)
  }))
}
//
// One of an island's plants on a face: a side plant growing out of it, or a
// small top plant turned a quarter round.
//
function growOut(rng, out, isle, member, face, shrink) {
  const spot = Isles.spotIn(rng, isle, member)
  if (spot.at < face.y1 || spot.at > face.y2) return
  const name = pickName(rng, member)
  const h = heightOf(rng, member, name, spot.size) * shrink
  const x = face.at(spot.at)
  const plant = member.as === Isles.MEMBER.SIDE
    ? sideways(rng, x, spot.at, face.out, face.at, name, h)
    : turnedOut(name, h, rng() < HALF, x, spot.at, face.out, face.at)
  plant.tone = spot.tone
  out.push(plant)
}
//
// Where a wall's face is bare: from under the ceiling down, less the
// platforms that run into it (and on the right, the pool by it).
//
function wallOpenings(dir) {
  const wallX = dir < 0 ? Layout.WALL_COLLIDE_W : Layout.WORLD_W - Layout.WALL_COLLIDE_W
  const taken = Layout.PLATFORMS
    .filter(p => dir < 0 ? p.x1 <= 0 : p.x2 >= Layout.WORLD_W)
    .map(p => ({
      y1: Layout.topAt(p, wallX) - WALL_PLATFORM_CLEAR,
      y2: p.kind === Layout.PLATFORM_KIND.LEDGE ? Platform.undersideAt(p, wallX) + WALL_PLATFORM_CLEAR : Infinity
    }))
  dir > 0 && taken.push({ y1: Layout.POCKET_POOL.level - POOL_WALL_CLEAR, y2: Infinity })
  taken.sort((a, b) => a.y1 - b.y1)
  const open = []
  let y = Layout.ceilingBottomAt(wallX) + WALL_CEIL_CLEAR
  taken.forEach(t => {
    t.y1 > y && open.push({ y1: y, y2: t.y1 })
    y = Math.max(y, t.y2)
  })
  y < Layout.WORLD_H && open.push({ y1: y, y2: Layout.WORLD_H })
  return open
}
//
// A side plant `h` px tall rooted in a face at (x, y) (`faceAt`: the face's X at a Y),
// growing out toward `out` (1: right, as on its sheet; -1: left,
// mirrored), turned square to the face there (about its middle, set off
// the root), SIDE_SINK px into it and cut off along it.
//
function sideways(rng, x, y, out, faceAt, name, h) {
  const w = Atlas.widthAt(name, h)
  const lean = (faceAt(y + SLOPE_SPAN) - faceAt(y - SLOPE_SPAN)) / (2 * SLOPE_SPAN)
  const angle = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(-lean) + (rng() * 2 - 1) * SIDE_LEAN))
  const reach = out * (w / 2 - SIDE_SINK)
  const cx = x + reach * Math.cos(angle)
  const cy = y + reach * Math.sin(angle)
  const box = turnedBox(cx, cy, w, h, h * HALF, angle)
  return { name, x: cx, y: cy + h * HALF, h, flip: out < 0, hang: false, sideways: true, angle, pivot: HALF, box, clip: faceClip(box, out, faceAt) }
}
//
// A plant `h` px tall rooted in a face at (x, y), turned a quarter round to
// grow out toward `out` (1: right) square to the
// face there, its foot WALL_UP_SINK px into it, cut off along it.
//
function turnedOut(name, h, flip, x, y, out, faceAt) {
  const w = Atlas.widthAt(name, h)
  const foot = Atlas.footOf(name, true)
  const lean = (faceAt(y + SLOPE_SPAN) - faceAt(y - SLOPE_SPAN)) / (2 * SLOPE_SPAN)
  const angle = out * Math.PI * HALF + Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(-lean)))
  const pivot = (foot.at * h - WALL_UP_SINK) / h
  const off = (foot.cx - HALF) * w * (flip ? -1 : 1)
  const px = x - off * Math.cos(angle)
  const py = y - off * Math.sin(angle)
  const box = turnedBox(px, py, w, h, pivot * h, angle)
  return { name, x: px, y: py - pivot * h + h, h, flip, hang: false, angle, pivot, box, clip: faceClip(box, out, faceAt) }
}
//
// The outline a plant growing out of a face is cut off along: the face
// over the plant's box (CLIP_DROP px out of it), round the box's far side.
//
function faceClip(box, out, faceAt) {
  const far = out > 0 ? box.x2 : box.x1
  const clip = [{ x: far, y: box.y1 }]
  for (let ey = box.y1; ey < box.y2 + STEP; ey += STEP) clip.push({ x: faceAt(ey) + CLIP_DROP * out, y: ey })
  clip.push({ x: far, y: box.y2 + STEP })
  return clip
}
//
// The soil's top edge of a platform at an X (read off its painted soil).
//
function topOf(p) {
  return x => Platform.surfaceAt(p, x)
}
//
// The stretch of a platform's top plants may take: clear of free ends and
// walls.
//
function runOf(p) {
  return {
    from: p.x1 > 0 ? p.x1 + END_CLEAR : Layout.WALL_COLLIDE_W + WALL_CLEAR,
    to: p.x2 < Layout.WORLD_W ? p.x2 - END_CLEAR : Layout.WORLD_W - Layout.WALL_COLLIDE_W - WALL_CLEAR
  }
}
function isClear(x, on, kit = false, mouth = kit ? MOUTH_KIT_CLEAR : MOUTH_CLEAR) {
  burrowMouths ??= Burrow.mouths()
  return CLEAR.every(c => !c.on.includes(on) || Math.abs(x - c.x) > (kit ? c.kitR : c.r)) &&
    burrowMouths.every(m => m.on !== on || Math.abs(x - m.x) > m.half + mouth)
}
//
// Nothing grows up out of the lake's bowl or right at its edge (its algae
// are the lake's); ledges high over it and the passage deep under it are
// not in it.
//
function inLake(x, y) {
  return x > Layout.LAKE_X1 - LAKE_CLEAR && x < Layout.LAKE_X2 + LAKE_CLEAR && y > Layout.LAKE_SURFACE_Y - LAKE_CLEAR && y < Layout.LAKE_SURFACE_Y + LAKE_DEPTH
}
function pickKind(rng, kinds) {
  let roll = rng() * kinds.reduce((sum, kind) => sum + kind.weight, 0)
  return kinds.find(kind => (roll -= kind.weight) < 0) ?? kinds[kinds.length - 1]
}
//
// A kind's piece: at random — or, for a kind drawn from a bag (`bag`),
// the next of all its pieces shuffled (none again till every one has been
// taken; then they are shuffled anew), some grown as another (GROWN_AS).
//
function pickName(rng, kind) {
  const names = kind.prefixes.flatMap(prefix => pieceNames(prefix))
  if (!kind.bag) return names[Math.floor(rng() * names.length)]
  const key = kind.prefixes.join()
  const bag = bags.get(key) ?? []
  bag.length || bag.push(...shuffled(rng, names))
  bags.set(key, bag)
  const name = bag.pop()
  return GROWN_AS[name] ?? name
}
//
// A prefix's pieces but those left out (see LEFT_OUT).
//
function pieceNames(prefix) {
  return Atlas.pieceNames(prefix).filter(name => !LEFT_OUT.includes(name))
}
function shuffled(rng, names) {
  const out = names.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const was = out[i]
    out[i] = out[j]
    out[j] = was
  }
  return out
}
