import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Burrow from './cave-burrow.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Surface from './cave-surface.js'
//
// The cave's plants (plants_big.png and plants_big2.png first, plants.png
// and plants2.png, and the greenery kit of small_plants.png), set by how
// each one grows:
// - up from a walkable top: now and then a group (UP_GROUP) — one of the
//   big sheets' clumps (upC, upD — taken in turn from all of them: none
//   again till every one has grown somewhere) with a few small plants
//   (sproutC, sproutD) or mushrooms at its sides —, and round them the
//   kit's low greenery in front of the hero: moss cushions with leafy
//   plants and sprouts over them, small sparse islands and lone plants;
// - hanging from a ledge's underside or from the ceiling: in islands
//   (ISLE_HANG) — one big hanging plant (hangC, taken in turn) with a few
//   of the older sheets' small hang pieces at its sides —, and apart from
//   them bunches of roots (roots.png, their strands drawn together at the
//   top) of every length midway between two islands — bare soil between;
// - out of a wall or a ledge's free end sideways (side; a side plant's
//   root is on its left, so it is mirrored on a face that looks left);
// - small ones (FLOAT_KINDS) on the small platforms over the lake and in
//   the shaft.
// The low ground (the passage's floor under the hall) is no even lawn: it
// is laid out in beds (BEDS), each its own small community of a few
// species — a mushroom glade, a fern bed, tall stems, a sprout meadow,
// leaves with mushrooms among them — each bed growing only a couple of
// pieces of each of its kinds over its own share of the kit's moss,
// leaves and sprouts, no two beds side by side alike; the shaft's small
// platforms take one plant each from a bed's kinds.
// Every one grows out of the soil's very edge: its foot (where its art
// meets what it grows from: the middle of its last rows, or of its first
// for one hanging) set on the painted edge (a platform's top is read off
// its painted soil), sunk a little into it and turned square to it —
// perpendicular to the edge's curve there — and what of it would be in the
// soil is cut off along the edge (the plants are painted over the soil).
// Where the edge falls away under its foot (a dip, a rounded end) it sinks
// that much deeper, so none of it hangs in the air; where that would bury
// too much of it (more than DIP_SHARE of its height) or the edge turns
// steeper than TILT_MAX, nothing grows there.
// About every SIDE_GAP px (the kit: its densities; the tops' groups:
// UP_GROUP; the hanging islands: ISLE_HANG) — in clumps and
// open stretches, never evenly spaced (nextGap) — never on a stone of the
// platforms' tops: a plant that would stand on one moves on to beside it
// (STONE_CLEAR px clear of it and its joints) — never at the creatures,
// the lantern, the roots' hole or the exit; pulled toward the cave's shade
// like everything in it. Placed once per page and painted into the
// terrain bake (behind the hero).
//
const SHADE = CAVE_CFG.earth.shade
const SHADE_AMOUNT = 0.35
const SEED = 7300
const BURROW_SEED = 7400
const BURROW_KEEP = 0.85
const BURROW_KEEP_HUNG = 1
const BURROW_SIZE = 0.85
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
// height. A foot is the art's last (first, hanging) FOOT_ROWS of its
// height; a pixel counts as part of a piece from BASE_ALPHA alpha.
//
const SLOPE_SPAN = 14
const TILT_MAX = 0.5
const CLIP_DROP = 1
const DIP_SHARE = 0.3
const FOOT_ROWS = 0.06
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
// Kinds by how they grow: piece prefixes (a piece is picked from all of
// them), drawn height (world px) and how often a kind is picked.
//
const UP_BIG = { prefixes: ['upC', 'upD'], hMin: 34, hRange: 26, weight: 1, bag: true, big: true }
const UP_SMALL = [
  { prefixes: ['shroom'], hMin: 18, hRange: 10, weight: 1 },
  { prefixes: ['sproutC', 'sproutD'], hMin: 14, hRange: 10, weight: 2, bag: true }
]
//
// Up on a top the plants grow in groups (UP_GROUP), one about every
// gap..+gapRange px: one big plant (UP_BIG) and small..+smallRange small
// ones (UP_SMALL) at its sides, each `overlap` of its width over the one
// next in — never two big ones side by side. Where the big sheets' clumps
// grow among other kinds (a low ground's bed, the aphids' garden: those
// kinds marked `big`), every big one is followed by SMALL_AFTER_BIG..+
// SMALL_AFTER_BIG_RANGE of the small kinds before another big one may
// grow.
//
const UP_GROUP = { gap: 260, gapRange: 320, small: 1, smallRange: 2, overlap: 0.3 }
const SMALL_AFTER_BIG = 1
const SMALL_AFTER_BIG_RANGE = 2
//
// A top's plants turned to grow out of a wall's face, and the aphids'
// garden: the smaller kinds (WALL_KINDS: sprouts, tiny ones; GARDEN_KINDS:
// the big sheets' clumps kept small, mushrooms — none of the low greenery
// in front of the hero: the aphids climb what stands behind him).
//
const WALL_KINDS = [
  { prefixes: ['sprout', 'sproutB', 'sproutC', 'sproutD'], hMin: 18, hRange: 10, weight: 2 },
  { prefixes: ['tiny', 'tinyB'], hMin: 12, hRange: 8, weight: 1 }
]
const GARDEN_KINDS = [
  { prefixes: ['upC', 'upD'], hMin: 26, hRange: 16, weight: 3, bag: true, big: true },
  { prefixes: ['shroom'], hMin: 20, hRange: 12, weight: 1 }
]
//
// The hanging islands (see the header): one about every gap..+gapRange px
// along an underside (`ledge` under a ledge, `ceiling` under the ceiling),
// each one big hanging plant (ISLE_BIG) in its middle and small..+
// smallRange small ones (ISLE_SMALL) at its sides, every one `overlap` of
// its width over the one next in, behind it — never two big ones side by
// side. The roots' bunches (ROOT_BUNCH: roots..+rootsRange roots within
// `spread` px of its middle, midway between two islands, where it keeps
// `clear` px clear of both) are laid all the same, then dropped — no
// bunch of roots hangs anywhere (see below).
//
const ISLE_HANG = {
  ledge: { gap: 230, gapRange: 300 },
  ceiling: { gap: 280, gapRange: 380 },
  small: 2,
  smallRange: 2,
  overlap: 0.35
}
const ISLE_BIG = { prefixes: ['hangC'], hMin: 74, hRange: 46, weight: 1, bag: true }
const ISLE_SMALL = { prefixes: ['hang', 'hangB'], hMin: 34, hRange: 22, weight: 1, bag: true }
const ROOT_BUNCH = { roots: 1, rootsRange: 2, spread: 30, clear: 90 }
//
// Thinned out once laid (dropped after all their draws, so the rest of the
// cave's greenery keeps its places): every bunch of roots (marked `bare`;
// over the start of the hall — the ceiling from the left wall to
// HALL_ROOTS_TO, over the lake's middle — all but the one nearest that
// stretch's middle left out of the list from the first, as they ever
// were); over the lake's right bank (from its tip RIGHT_BANK_BARE px on)
// no island hangs its big plant, only its small ones; and the ceiling's
// kit reaching more than ENTRY_HANG_REACH px into the roots' hole's
// opening: nothing is over it there, so from the hall it hung in the air.
//
const HALL_ROOTS_TO = 1800
const RIGHT_BANK_BARE = 150
const ENTRY_HANG_REACH = 6
const SIDE = { prefixes: ['side', 'sideB'], hMin: 45, hRange: 20, weight: 1 }
const FLOAT_KINDS = [
  { prefixes: ['sprout', 'sproutB'], hMin: 16, hRange: 8, weight: 1 },
  { prefixes: ['tiny', 'tinyB'], hMin: 12, hRange: 6, weight: 1 }
]
//
// The low ground's beds: per community its kinds (as UP_SMALL), the gap
// between its plants and its share of the kit (moss: a patch's chance of a
// cushion; leaves: leafy plants a patch, up to; sprouts: sprouts a patch,
// up to). A bed is BED_LEN..+RANGE px long, BED_GAP..+RANGE px of bare
// soil after it; it grows BED_NAMES pieces of each of its kinds (and of
// each of the kit's), so it reads as one community. A plant on a shaft's
// small platform is FLOAT_SHRINK of its bed size. LOW_SEED seeds the beds.
//
const BEDS = [
  { kinds: [{ prefixes: ['shroom'], hMin: 22, hRange: 14, weight: 3 }, { prefixes: ['sproutC', 'sproutD'], hMin: 14, hRange: 8, weight: 1, bag: true }], gap: 90, kit: { moss: 0.6, leaves: 2, sprouts: 4 } },
  { kinds: [{ prefixes: ['upC'], hMin: 30, hRange: 20, weight: 2, bag: true, big: true }, { prefixes: ['sproutC'], hMin: 16, hRange: 8, weight: 1, bag: true }], gap: 120, kit: { moss: 0.8, leaves: 2, sprouts: 3 } },
  { kinds: [{ prefixes: ['upD'], hMin: 30, hRange: 22, weight: 2, bag: true, big: true }, { prefixes: ['shroom'], hMin: 20, hRange: 10, weight: 1 }], gap: 110, kit: { moss: 0.7, leaves: 3, sprouts: 3 } },
  { kinds: [{ prefixes: ['sproutD', 'sproutC'], hMin: 16, hRange: 10, weight: 3, bag: true }, { prefixes: ['tinyB'], hMin: 12, hRange: 8, weight: 1 }], gap: 80, kit: { moss: 0.8, leaves: 2, sprouts: 5 } },
  { kinds: [{ prefixes: ['upC', 'upD'], hMin: 28, hRange: 20, weight: 2, bag: true, big: true }, { prefixes: ['shroom'], hMin: 20, hRange: 12, weight: 1 }], gap: 130, kit: { moss: 0.8, leaves: 3, sprouts: 3 } }
]
const BED_LEN = 120
const BED_LEN_RANGE = 160
const BED_GAP = 0
const BED_GAP_RANGE = 24
const BED_NAMES = 2
const FLOAT_SHRINK = 0.6
const LOW_SEED = 7350
const ROOT_PREFIX = 'root'
//
// Pieces that grow nowhere: the hanging cushions of blue glowing bulbs
// round grey rock (hangC0) and of pale bells over dark rock (hangC1) —
// their painted rock reads as a stone stuck to the soil —, and the
// jellyfish-like dome strung with beads (upD10), a hanging plant's look
// on one growing up.
//
const LEFT_OUT = ['hangC0', 'hangC1', 'upD10']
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
// own. Only the pieces no taller than ROOT_MAX_H px so grow (the longest
// ones, twice as thick, hung like a tree's trunk over the way). One leaves
// ROOT_ROOM px of air under its tip at the least; else another is tried
// (ROOT_TRIES of them at the most).
//
const ROOT_SCALE = 0.65
const ROOT_MAX_H = 140
const ROOT_ROOM = 90
const ROOT_TRIES = 6
//
// The greenery kit (small_plants.png), drawn at its pieces' own sizes
// (KIT_SCALE world px per sheet px, the tiny sprouts SPROUT_SCALE so they
// are seen, the moss MOSS_SCALE so it does not cover the plants, give or
// take KIT_SIZE_JITTER, at least KIT_MIN_H tall), strewn as thick as a
// top's density says (KIT_GROUND; KIT_FLOAT on a small floating platform,
// far sparser): a patch every gap..+gapRange px along it — a moss cushion
// first (`moss` of them) near its middle, then leavesMin..+leavesRange
// leafy plants within KIT_SPREAD px of it (so they stand over the moss),
// `sprouts` sprouts at most round it (within SPROUT_SPREAD px); between
// the patches the tiniest sprouts strewn on their own about every
// sproutGap..+sproutGapRange px (none if sproutGap is 0); small sparse
// islands — ISLE_MIN..+RANGE plants within ISLE_SPREAD px — about every
// ISLE_GAP..+RANGE px (where `isles`); and lone plants, evenly at random
// every loneGap..+loneGapRange px (LONE_LEAF_SHARE of the islands' and
// lone ones leafy, the rest sprouts), so no stretch of a top is bare. Each
// where it can grow (moved on past a stone, else left out; the spots kept
// clear keep only their kitR clear of it). The low greenery grows in
// front of the hero (cave-front.js paints it): FRONT_SHARE of the kit's
// pieces on the tops — all of them —, and of the bigger plants the low
// ones (FRONT_KINDS: sprouts and tiny ones); the tall ones (bushes,
// mushrooms, stems) stand behind him, hiding nothing of him (the glow
// aphids live on them, cave-aphid.js).
//
const KIT_MOSS = 'kitMoss'
const KIT_LEAF = 'kitLeaf'
const KIT_SPROUT = 'kitSprout'
const KIT_SCALE = 0.36
const SPROUT_SCALE = 0.48
const MOSS_SCALE = 0.24
const KIT_SIZE_JITTER = 0.15
const KIT_MIN_H = 6
const KIT_GROUND = { gap: 22, gapRange: 32, moss: 0.75, leavesMin: 1, leavesRange: 2, sprouts: 4, sproutGap: 13, sproutGapRange: 18, isles: true, loneGap: 20, loneGapRange: 38 }
const KIT_FLOAT = { gap: 40, gapRange: 56, moss: 0.3, leavesMin: 0, leavesRange: 2, sprouts: 2, sproutGap: 0, sproutGapRange: 0, isles: false, loneGap: 34, loneGapRange: 48 }
const KIT_SPREAD = 26
const SPROUT_SPREAD = 42
const MOSS_SPREAD = 0.5
const ISLE_GAP = 48
const ISLE_GAP_RANGE = 60
const ISLE_MIN = 2
const ISLE_RANGE = 1
const ISLE_SPREAD = 14
const LONE_LEAF_SHARE = 0.5
const FRONT_SHARE = 1
const FRONT_KINDS = ['sprout', 'tiny']
//
// The kit grows on the undersides too — under the ledges and the ceiling,
// in front of the hero as on the tops: a patch every gap..+gapRange px
// (KIT_CEILING): a moss cushion (`moss` of them) turned over, hanging off
// the soil by its foot (turned), and vinesMin..+vinesRange of the kit's
// vines hanging from their tops (HANG_VINES: the ones painted that way;
// VINE_SCALE world px per sheet px) within KIT_SPREAD px of it — none of
// its leafy plants or sprouts turned upside down: they read as plants
// grown the wrong way.
//
const KIT_CEILING = { gap: 34, gapRange: 60, moss: 0.8, vinesMin: 1, vinesRange: 1 }
const KIT_VINE = 'kitVine'
const VINE_SCALE = 0.46
const HANG_VINES = [0, 1, 2, 3, 4, 5, 6, 11, 14, 19, 24].map(n => `${KIT_VINE}${n}`)
//
// One of the upper lake's channels (Layout.UPPER_LAKE.vine) has one of the
// kit's vines (DRIP_VINE, at its own size) hanging from its hole, in front
// of the hero: its drops run on down it and fall from its tip (dripVineTip:
// the lowest solid row of its piece, its middle) — laid apart from the
// rest, after them: none of the others moves for it.
//
const DRIP_VINE = 'kitVine4'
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
const FRONT_GROWTH_NEAR = 24
const KIT_SCALES = { [KIT_SPROUT]: SPROUT_SCALE, [KIT_MOSS]: MOSS_SCALE }
const BYTE_ALPHA = 3
const RGBA = 4
//
// Spacing along a wall (WALL_UP_GAP: the tops' plants turned on a wall):
// the least gap and its spread; how far from a free end or a wall it
// keeps.
//
const SIDE_GAP = 80
const WALL_UP_GAP = 60
const GAP_RANGE = 60
const STONE_CLEAR = 6
const END_CLEAR = 30
const WALL_CLEAR = 20
//
// A garden plant whose spot is kept clear (a burrow's mouth, the pool's
// edge) is moved on CLEAR_STEP px at a time till it is past it.
//
const CLEAR_STEP = 8
//
// Gaps between plants are uneven: most come short — a clump, CLUMP_SHARE
// ..+CLUMP_RANGE of the usual gap — the rest leave an open stretch,
// OPEN_SHARE..+OPEN_RANGE of it (skewed toward its short end).
//
const CLUMP_CHANCE = 0.6
const CLUMP_SHARE = 0.25
const CLUMP_RANGE = 0.6
const OPEN_SHARE = 1.2
const OPEN_RANGE = 3
const HALF = 0.5
//
// The soil is read every STEP px. A plant (a root) moved on past a stone
// (a hanging plant) goes STEP px further than just clear of it: its new
// box edge, worked out in floats, could land a hair short of the line and
// find the same stone again forever.
//
const STEP = 2
//
// A free end gets a side plant at its middle this often; an end face at
// least TALL_FACE px tall is grown over like a wall, END_FACE_CLEAR px
// clear of its top and bottom. The roots' hole (ENTRY_*: ENTRY_DENSE of a
// wall's gaps, thick with green as the way in) and the right bank's drop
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
const END_SIDE_CHANCE = 1
const TALL_FACE = 90
const END_FACE_CLEAR = 30
const ENTRY_TOP = 30
const ENTRY_SHRINK = 0.7
const ENTRY_DENSE = 0.55
const ENTRY_RIM = 8
const ENTRY_LIP_BARE = 130
const ENTRY_DEPTH = 4
const BANK_REACH = 70
const BANK_FACE_CLEAR = 12
const BANK_SHRINK = 0.75
const BANK_FIND_STEPS = 12
//
// Plants keep this far from the lake's ends (and its surface's height);
// its bowl reaches LAKE_DEPTH px under its surface. A small platform at
// least FLOAT_PLANT_MIN_W wide gets a plant this often, off its middle by
// up to FLOAT_PLANT_SPREAD of its width; the kit's patches keep their
// middle FLOAT_KIT_CLEAR px off its ends.
//
const LAKE_CLEAR = 20
const LAKE_DEPTH = 300
const FLOAT_PLANT_MIN_W = 60
const FLOAT_PLANT_CHANCE = 0.75
const FLOAT_PLANT_SPREAD = 0.3
const FLOAT_KIT_CLEAR = 8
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
// corridor's floor (Layout.DRY_FLOWERS) keep DRY_FLOWER_CLEAR px of it to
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
// The depths' stalk-eye over its pit stands in bare soil: nothing grows
// from PIT_BARE.left px short of the pit's open mouth
// to PIT_BARE.right px past the eye.
//
const PIT_BARE = { left: 130, right: 300 }
const PIT_BARE_X1 = Layout.PIT.x1 - PIT_BARE.left
const PIT_BARE_X2 = Layout.PIT.x + PIT_BARE.right
//
// The nook in the hall's ceiling to the left of the roots' hole (from the
// left wall to the hole's side) has no plants at all on its ceiling: the
// owner took the bulb plant hanging in its top for clutter over the
// fossil and the mushroom below. NOOK_PAD px past its ends are kept bare too.
//
const NOOK_PAD = 30
const NOOK_X1 = Layout.WALL_COLLIDE_W
const NOOK_X2 = Layout.ENTRY_X - Layout.ENTRY_HALF_W
const CLEAR = [
  ...Layout.STALK_EYES.map(eye => ({ x: eye.x, r: STALK_EYE_CLEAR * eye.scale, kitR: STALK_EYE_KIT_CLEAR * eye.scale, on: [eye.on] })),
  { x: Layout.LANTERN.x, r: 70, kitR: 45, on: [Layout.LANTERN.on] },
  { x: Layout.ENTRY_X, r: Layout.ENTRY_HALF_W + 50, kitR: 0, on: [Layout.START_PLATFORM] },
  { x: Layout.ENTRY_X, r: Layout.ENTRY_HALF_W + ENTRY_RIM, kitR: 0, on: [CEILING] },
  { x: (NOOK_X1 + NOOK_X2) * HALF, r: (NOOK_X2 - NOOK_X1) * HALF + NOOK_PAD, kitR: (NOOK_X2 - NOOK_X1) * HALF + NOOK_PAD, on: [CEILING] },
  ...[Layout.POCKET_POOL, Layout.GLOW_POOL].map(pool => ({ x: (pool.x1 + pool.x2) * HALF, r: (pool.x2 - pool.x1) * HALF + POOL_CLEAR, kitR: (pool.x2 - pool.x1) * HALF + POOL_CLEAR, on: [pool.on] })),
  ...Layout.SEEP_SPOTS.map(spot => ({ x: spot.x, r: DRIP_CLEAR, kitR: DRIP_CLEAR, on: [CEILING] })),
  ...Layout.DRY_FLOWERS.map(flower => ({ x: flower.x, r: Layout.DRY_FLOWER_CLEAR, kitR: DRY_FLOWER_KIT_CLEAR, on: [Layout.DRY_FLOWERS_ON] })),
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
const feet = new Map()
const stems = new Map()
const beds = new Map()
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
  Atlas.drawPiece(ctx, pl.name, pl.x, pl.y, pl.h, { flip: pl.flip, hang: pl.hang, angle: pl.angle, pivot: pl.pivot, shade: SHADE, shadeAmount: SHADE_AMOUNT })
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
// Every plant: up on the tops (the kit's patches behind the bigger ones),
// hanging in islands under the ledges and the ceiling (the kit's moss and
// vines under them too), sideways on the
// walls and the ledges' free ends. The roots' bunches come first in the
// list (painted behind everything).
//
function place() {
  const rng = createSeededRandom(SEED)
  const hangs = []
  const out = []
  Layout.PLATFORMS.filter(p => p.kind === Layout.PLATFORM_KIND.LEDGE).forEach(p => placeUnder(rng, out, hangs, p))
  const ceiling = { from: Layout.WALL_COLLIDE_W + WALL_CLEAR, to: Layout.WORLD_W - Layout.WALL_COLLIDE_W - WALL_CLEAR, on: CEILING }
  placeIslands(rng, out, hangs, ceiling, Layout.ceilingBottomAt, ISLE_HANG.ceiling)
  Layout.PLATFORMS.forEach(p => placeKit(rng, out, p))
  Layout.PLATFORMS.filter(p => p.kind === Layout.PLATFORM_KIND.LEDGE).forEach(p => hangKit(rng, out, { ...runOf(p), on: p.id }, x => Platform.undersideAt(p, x)))
  hangKit(rng, out, ceiling, Layout.ceilingBottomAt)
  Layout.PLATFORMS.filter(p => p.kind !== Layout.PLATFORM_KIND.FLOAT).forEach(p => placeOnTop(rng, out, p))
  hangs.forEach(pl => out.push(pl))
  placeOnWall(rng, out, -1)
  placeOnWall(rng, out, 1)
  placeInEntry(rng, out)
  placeOnBank(rng, out)
  Layout.PLATFORMS.filter(p => p.kind === Layout.PLATFORM_KIND.FLOAT && p.w >= FLOAT_PLANT_MIN_W).forEach(p => placeOnFloat(rng, out, p))
  const garden = gardenOf(out)
  const all = [...thinBurrows(out), ...garden.map(pl => (pl.box.y2 < Layout.PASSAGE_TOP_Y ? pl : shrunk(pl, BURROW_SIZE)))]
  const growth = Layout.FRONT_GROWTH
  const top = topOf(Layout.PLATFORMS.find(p => p.id === growth.on))
  all.forEach(pl => pl.up && pl.x >= growth.x1 && pl.x <= growth.x2 && Math.abs(pl.y - top(pl.x)) <= FRONT_GROWTH_NEAR && (pl.front = true))
  const kept = all.filter(pl => !pl.bare)
  kept.push(dripVine(), ...mudShrooms())
  return kept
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
  const vine = hanging(DRIP_VINE, x, Atlas.piece(DRIP_VINE).height * VINE_SCALE, false, Layout.ceilingBottomAt, UP_SINK)
  vine.front = true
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
  for (let x = span.x1 + rng() * span.gap; x < span.x2; x += span.gap + rng() * span.range) {
    const kind = nextKind(rng, GARDEN_KINDS, state)
    const name = pickName(rng, kind)
    const h = kind.hMin + rng() * kind.hRange
    const flip = rng() < HALF
    let plant = standing(name, x, h, flip, ground)
    for (let stone = span.rocks && onStone(plant, stones); stone || (x < span.x2 && !isClear(x, p.id, span.kit, span.mouth)); stone = span.rocks && onStone(plant, stones)) {
      x = stone ? stone.x2 + STONE_CLEAR + (x - plant.box.x1) + STEP : x + CLEAR_STEP
      plant = standing(name, x, h, flip, ground)
    }
    const crowded = all.some(pl => pl.up && !pl.front && Math.abs(pl.x - x) < span.gap * HALF && Math.abs(pl.y - plant.y) < plant.h)
    const grows = plant.dip <= plant.h * span.dip && Math.abs(Math.atan(plant.slope)) <= span.tilt
    x < span.x2 && grows && !crowded && out.push(plant)
  }
}
//
// The corridors under the lake hall are a little barer than the hall, so
// that what lives there is seen: of the plants that reach below the
// hall's underside BURROW_KEEP stay — of those that hang from a ceiling
// or a ledge's underside (roots too) only BURROW_KEEP_HUNG — picked by a
// draw of their own (the hall's greenery is as it was), and those that
// stay are BURROW_SIZE of their size (the low greenery still in front of
// the hero).
//
function thinBurrows(all) {
  const rng = createSeededRandom(BURROW_SEED)
  return all.filter(pl => pl.box.y2 < Layout.PASSAGE_TOP_Y || rng() < (pl.hang ? BURROW_KEEP_HUNG : BURROW_KEEP)).map(pl => (pl.box.y2 < Layout.PASSAGE_TOP_Y || pl.turned ? pl : shrunk(pl, BURROW_SIZE)))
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
// shaft (low, under the hall's floor) one of a bed's kinds, smaller.
//
function placeOnFloat(rng, out, p) {
  if (rng() > FLOAT_PLANT_CHANCE) return
  const x = p.x + (rng() * 2 - 1) * p.w * FLOAT_PLANT_SPREAD
  const low = isLow(p)
  const kind = pickKind(rng, low ? BEDS[Math.floor(rng() * BEDS.length)].kinds : FLOAT_KINDS)
  const plant = standing(pickName(rng, kind), x, (kind.hMin + rng() * kind.hRange) * (low ? FLOAT_SHRINK : 1), rng() < HALF, topOf(p))
  plant.front = isLowGreen(plant.name)
  plant.fits && out.push(plant)
}
function placeOnTop(rng, out, p) {
  if (isLow(p)) {
    const state = { small: 0 }
    bedsOf(p).forEach(bed => placeBed(rng, out, p, bed, state))
    return
  }
  const { from, to } = runOf(p)
  const top = { from, to, on: p.id, stones: Platform.stoneSpansOn(p), ground: topOf(p) }
  let x = from + rng() * UP_GROUP.gap
  while (x < to) x = placeGroup(rng, out, x, top) + UP_GROUP.gap + rng() * UP_GROUP.gapRange
}
//
// One group round x on a top (see UP_GROUP): its big plant (moved on past
// a stone it would stand on), its small ones at either side by turns,
// each further out than the last there (one that would stand on a stone
// is left out) — the outer ones painted first, the big one last; the X
// it grew round (the next one is spaced from there).
//
function placeGroup(rng, out, x, top) {
  const name = pickName(rng, UP_BIG)
  const h = UP_BIG.hMin + rng() * UP_BIG.hRange
  const big = upOn(name, h, rng() < HALF, x, top, true)
  const at = big ? big.x : x
  const half = big ? Atlas.widthAt(name, h) * HALF : 0
  const reach = { [-1]: at - half, 1: at + half }
  const count = UP_GROUP.small + Math.floor(rng() * (UP_GROUP.smallRange + 1))
  const smalls = []
  let side = rng() < HALF ? -1 : 1
  for (let i = 0; i < count; i++) {
    const kind = pickKind(rng, UP_SMALL)
    const piece = pickName(rng, kind)
    const ph = kind.hMin + rng() * kind.hRange
    const w = Atlas.widthAt(piece, ph)
    const px = reach[side] + side * w * (HALF - UP_GROUP.overlap)
    reach[side] = px + side * w * HALF
    smalls.unshift(upOn(piece, ph, rng() < HALF, px, top, false))
    side = -side
  }
  smalls.forEach(plant => plant && out.push(plant))
  big && out.push(big)
  return at
}
//
// A plant standing at x on a top ({from, to, on, stones, ground}) — moved
// on past a stone it would stand on (`moveOn`) — or null where it cannot
// grow (on a stone, off the top, at a spot kept clear, in the lake).
//
function upOn(name, h, flip, x, top, moveOn) {
  let plant = standing(name, x, h, flip, top.ground)
  for (let stone = moveOn && onStone(plant, top.stones); stone; stone = onStone(plant, top.stones)) {
    x = stone.x2 + STONE_CLEAR + (x - plant.box.x1) + STEP
    plant = standing(name, x, h, flip, top.ground)
  }
  plant.front = isLowGreen(name)
  const grows = x >= top.from && x < top.to && plant.fits && !onStone(plant, top.stones) && isClear(x, top.on) && !inLake(x, top.ground(x))
  return grows ? plant : null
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
//
// Whether a platform lies low, under the hall's floor (the passage, the
// depths' floor, the shaft's lower platforms): its greenery grows in beds.
//
function isLow(p) {
  return p.y > Layout.lakeFloor().y + LAKE_DEPTH
}
//
// A low platform's beds along its top (laid out once): each a stretch with
// its community (never the one before it) and the few pieces of each of
// its kinds (and of the kit's) it grows.
//
function bedsOf(p) {
  if (beds.has(p.id)) return beds.get(p.id)
  const rng = createSeededRandom(LOW_SEED + p.seed)
  const { from, to } = runOf(p)
  const out = []
  let last = -1
  for (let x = from; x < to;) {
    const pick = Math.floor(rng() * (BEDS.length - 1))
    const at = last >= 0 && pick >= last ? pick + 1 : pick
    const len = BED_LEN + rng() * BED_LEN_RANGE
    const bed = BEDS[at]
    out.push({
      x1: x,
      x2: Math.min(to, x + len),
      bed,
      names: bed.kinds.map(kind => pickSome(rng, kind.prefixes.flatMap(prefix => pieceNames(prefix)))),
      kitNames: Object.fromEntries([KIT_MOSS, KIT_LEAF, KIT_SPROUT].map(prefix => [prefix, pickSome(rng, pieceNames(prefix))]))
    })
    last = at
    x += len + BED_GAP + rng() * BED_GAP_RANGE
  }
  beds.set(p.id, out)
  return out
}
//
// BED_NAMES of a list, picked at random.
//
function pickSome(rng, names) {
  return Array.from({ length: BED_NAMES }, () => names[Math.floor(rng() * names.length)])
}
//
// A bed's own plants: its kinds (a big one followed by small ones, see
// nextKind; `state` carried on from bed to bed along the top), every one
// of them one of its few pieces.
//
function placeBed(rng, out, p, bed, state) {
  const stones = Platform.stoneSpansOn(p)
  const ground = topOf(p)
  for (let x = bed.x1 + rng() * bed.bed.gap; x < bed.x2; x += nextGap(rng, bed.bed.gap, GAP_RANGE * HALF)) {
    const i = bed.bed.kinds.indexOf(nextKind(rng, bed.bed.kinds, state))
    const kind = bed.bed.kinds[i]
    const name = bed.names[i][Math.floor(rng() * BED_NAMES)]
    const h = kind.hMin + rng() * kind.hRange
    const flip = rng() < HALF
    let plant = standing(name, x, h, flip, ground)
    for (let stone = onStone(plant, stones); stone; stone = onStone(plant, stones)) {
      x = stone.x2 + STONE_CLEAR + (x - plant.box.x1) + STEP
      plant = standing(name, x, h, flip, ground)
    }
    plant.front = isLowGreen(name)
    x < bed.x2 && plant.fits && isClear(x, p.id) && out.push(plant)
  }
}
//
// The kit's patches along a platform's top: a moss cushion, leafy plants
// over it, sprouts round them; sprouts strewn between them, small sparse
// islands and lone plants
// — each one only where it can grow (on the soil, off the big stones —
// over the small ones baked into the top it grows on as on the soil —, the
// lake and the spots kept clear).
//
function placeKit(rng, out, p) {
  const float = p.kind === Layout.PLATFORM_KIND.FLOAT
  const run = runOf(p)
  const from = float ? p.x1 + FLOAT_KIT_CLEAR : run.from
  const to = float ? p.x2 - FLOAT_KIT_CLEAR : run.to
  const top = { from, to, on: p.id, stones: bigStonesOn(p), ground: topOf(p) }
  const d = float ? KIT_FLOAT : KIT_GROUND
  const low = !float && isLow(p) ? bedsOf(p) : null
  for (let x = from + rng() * d.gap; x < to; x += nextGap(rng, d.gap, d.gapRange)) {
    const bed = low?.find(b => x >= b.x1 && x < b.x2)
    if (low && !bed) continue
    const kit = bed ? bedKit(bed) : d
    rng() < kit.moss && growKit(rng, out, KIT_MOSS, x + (rng() * 2 - 1) * KIT_SPREAD * MOSS_SPREAD, top, bed)
    const leaves = kit.leavesMin + Math.floor(rng() * (kit.leavesRange + 1))
    for (let i = 0; i < leaves; i++) growKit(rng, out, KIT_LEAF, x + (rng() * 2 - 1) * KIT_SPREAD, top, bed)
    const sprouts = Math.floor(rng() * (kit.sprouts + 1))
    for (let i = 0; i < sprouts; i++) growKit(rng, out, KIT_SPROUT, x + (rng() * 2 - 1) * SPROUT_SPREAD, top, bed)
  }
  if (low) return
  d.sproutGap && strewSprouts(rng, out, top, d)
  d.isles && strewIsles(rng, out, top)
  d.loneGap && strewLone(rng, out, top, d)
}
//
// Lone small plants along a top, evenly at random.
//
function strewLone(rng, out, top, d) {
  for (let x = top.from + rng() * d.loneGap; x < top.to; x += d.loneGap + rng() * d.loneGapRange) growKit(rng, out, strayKind(rng), x, top)
}
//
// A bed's share of the kit, as a top's density.
//
function bedKit(bed) {
  return { moss: bed.bed.kit.moss, leavesMin: 0, leavesRange: bed.bed.kit.leaves, sprouts: bed.bed.kit.sprouts }
}
//
// The tiniest sprouts strewn on their own along a top.
//
function strewSprouts(rng, out, top, d) {
  for (let x = top.from + rng() * d.sproutGap; x < top.to; x += nextGap(rng, d.sproutGap, d.sproutGapRange)) growKit(rng, out, KIT_SPROUT, x, top)
}
//
// Small sparse islands along a top.
//
function strewIsles(rng, out, top) {
  for (let x = top.from + rng() * ISLE_GAP; x < top.to; x += nextGap(rng, ISLE_GAP, ISLE_GAP_RANGE)) {
    const count = ISLE_MIN + Math.floor(rng() * (ISLE_RANGE + 1))
    for (let i = 0; i < count; i++) growKit(rng, out, strayKind(rng), x + (rng() * 2 - 1) * ISLE_SPREAD, top)
  }
}
//
// A lone plant's or a sparse island's kind: leafy or a sprout.
//
function strayKind(rng) {
  return rng() < LONE_LEAF_SHARE ? KIT_LEAF : KIT_SPROUT
}
//
// One of the kit's pieces of a kind at x on a top ({from, to, on, stones,
// ground}) — one of a bed's few, in a bed — moved on past a stone it would
// stand on, by up to KIT_SPREAD px more (so the ones that met the same
// stone do not pile up past it) — if it can grow there.
//
function growKit(rng, out, prefix, x, top, bed = null) {
  const names = bed?.kitNames[prefix] ?? pieceNames(prefix)
  const name = names[Math.floor(rng() * names.length)]
  const h = kitHeight(rng, name, KIT_SCALES[prefix] ?? KIT_SCALE)
  const flip = rng() < HALF
  let plant = standing(name, x, h, flip, top.ground)
  for (let stone = onStone(plant, top.stones); stone; stone = onStone(plant, top.stones)) {
    x = stone.x2 + STONE_CLEAR + (x - plant.box.x1) + STEP + rng() * KIT_SPREAD
    plant = standing(name, x, h, flip, top.ground)
  }
  plant.front = rng() < FRONT_SHARE
  const ok = x >= top.from && x <= top.to && plant.fits && isClear(x, top.on, true) && !inLake(x, top.ground(x))
  ok && out.push(plant)
}
//
// The kit's patches along an underside run ({from, to, on}) under what
// they hang from (`ceilingAt`): see KIT_CEILING.
//
function hangKit(rng, out, run, ceilingAt) {
  const d = KIT_CEILING
  for (let x = run.from + rng() * d.gap; x < run.to; x += nextGap(rng, d.gap, d.gapRange)) {
    rng() < d.moss && hangMoss(rng, out, x + (rng() * 2 - 1) * KIT_SPREAD * MOSS_SPREAD, run, ceilingAt)
    const vines = d.vinesMin + Math.floor(rng() * (d.vinesRange + 1))
    for (let i = 0; i < vines; i++) hangVine(rng, out, x + (rng() * 2 - 1) * KIT_SPREAD, run, ceilingAt)
  }
}
function hangMoss(rng, out, x, run, ceilingAt) {
  const names = pieceNames(KIT_MOSS)
  const name = names[Math.floor(rng() * names.length)]
  keepUnder(out, turned(name, x, kitHeight(rng, name, MOSS_SCALE), rng() < HALF, ceilingAt, UP_SINK), x, run)
}
function hangVine(rng, out, x, run, ceilingAt) {
  const name = HANG_VINES[Math.floor(rng() * HANG_VINES.length)]
  const vine = hanging(name, x, kitHeight(rng, name, VINE_SCALE), rng() < HALF, ceilingAt, UP_SINK)
  vine.front = true
  keepUnder(out, vine, x, run)
}
//
// A piece of an underside's kit kept where it can grow on the run — one
// reaching into the roots' hole's opening (see ENTRY_HANG_REACH) marked `bare`: dropped once every plant is laid (not
// now: the burrows' thinning and the aphids' garden go by the list as it
// was, and keep their places).
//
function keepUnder(out, plant, x, run) {
  plant.bare = intoEntry(plant, run.on)
  plant.fits && x >= run.from && x <= run.to && isClear(x, run.on, true) && out.push(plant)
}
//
// Whether a piece of the ceiling's kit reaches more than ENTRY_HANG_REACH
// px into the roots' hole's opening, measured at its lip.
//
function intoEntry(plant, on) {
  if (on !== CEILING) return false
  const lip = Layout.ceilingBottomAt(Layout.ENTRY_X + Layout.ENTRY_HALF_W)
  return plant.box.x2 > Layout.entrySideX(lip, -1) + ENTRY_HANG_REACH && plant.box.x1 < Layout.entrySideX(lip, 1) - ENTRY_HANG_REACH
}
function kitHeight(rng, name, scale) {
  return Math.max(KIT_MIN_H, Atlas.piece(name).height * scale * (1 + (rng() * 2 - 1) * KIT_SIZE_JITTER))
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
function placeUnder(rng, out, hangs, p) {
  placeIslands(rng, out, hangs, { ...runOf(p), on: p.id }, x => Platform.undersideAt(p, x), ISLE_HANG.ledge)
  placeOnEnd(rng, hangs, p, -1)
  placeOnEnd(rng, hangs, p, 1)
}
//
// A ledge's free end (side -1: the left one): a short face gets a side
// plant at its middle now and then; a face at least TALL_FACE px tall is
// grown over like a wall, END_FACE_CLEAR px clear of its top and bottom —
// none kept where the end is kept clear (they are picked all the same:
// what grows after them stays as it was).
//
function placeOnEnd(rng, out, p, side) {
  const face = Platform.endFace(p, side)
  if (!face) return
  const kept = isClear(side < 0 ? p.x1 : p.x2, p.id) ? out : []
  if (face.y2 - face.y1 < TALL_FACE) {
    const mid = (face.y1 + face.y2) * HALF
    rng() < END_SIDE_CHANCE && kept.push(sideways(rng, face.at(mid), mid, side, face.at))
    return
  }
  placeAlong(rng, kept, { at: face.at, out: side, y1: face.y1 + END_FACE_CLEAR, y2: face.y2 - END_FACE_CLEAR })
}
//
// The hanging islands along a run ({from, to, on}) under what they hang
// from (`ceilingAt`: the soil's lower edge at an X), `spacing` apart (see
// ISLE_HANG) — none where its middle is kept clear —, and a bunch of roots
// midway between two of them where it keeps clear of both (ROOT_BUNCH:
// laid, then dropped).
//
function placeIslands(rng, out, hangs, run, ceilingAt, spacing) {
  let last = null
  const bunches = []
  for (let x = run.from + rng() * spacing.gap; x < run.to; x += spacing.gap + rng() * spacing.gapRange) {
    if (!isClear(x, run.on)) continue
    const span = placeIsland(rng, hangs, x, run, ceilingAt)
    last && span.x1 - last.x2 >= ROOT_BUNCH.clear * 2 && bunches.push(placeRootBunch(rng, (last.x2 + span.x1) * HALF, run, ceilingAt))
    last = span
  }
  const hall = run.on === CEILING ? bunches.filter(bunch => bunch.x < HALL_ROOTS_TO) : []
  const kept = hallBunch(hall, (run.from + HALL_ROOTS_TO) * HALF)
  bunches.forEach(bunch => bunch.roots.forEach(root => (root.bare = true)))
  bunches.forEach(bunch => (bunch === kept || !hall.includes(bunch)) && bunch.roots.forEach(root => out.push(root)))
}
//
// Of the bunches of roots over the hall's start, the one nearest its
// middle (see HALL_ROOTS_TO); null if none hangs there.
//
function hallBunch(hall, middle) {
  return hall.reduce((best, bunch) => (!best || Math.abs(bunch.x - middle) < Math.abs(best.x - middle) ? bunch : best), null)
}
//
// One island round x (into `hangs`): its big plant in the middle (none
// over the lake's right bank: see RIGHT_BANK_BARE), its small ones at
// either side by turns, each further out than the last there — the outer
// ones painted first, the big one last; the span it takes along the run.
//
function placeIsland(rng, hangs, x, run, ceilingAt) {
  const name = pickName(rng, ISLE_BIG)
  const h = ISLE_BIG.hMin + rng() * ISLE_BIG.hRange
  const half = Atlas.widthAt(name, h) * HALF
  const reach = { [-1]: x - half, 1: x + half }
  const count = ISLE_HANG.small + Math.floor(rng() * (ISLE_HANG.smallRange + 1))
  const big = hanging(name, x, h, rng() < HALF, ceilingAt, HANG_SINK)
  const plants = [big]
  let side = rng() < HALF ? -1 : 1
  for (let i = 0; i < count; i++) {
    const piece = pickName(rng, ISLE_SMALL)
    const ph = ISLE_SMALL.hMin + rng() * ISLE_SMALL.hRange
    const w = Atlas.widthAt(piece, ph)
    const at = reach[side] + side * w * (HALF - ISLE_HANG.overlap)
    reach[side] = at + side * w * HALF
    plants.unshift(hanging(piece, at, ph, rng() < HALF, ceilingAt, HANG_SINK))
    side = -side
  }
  plants.forEach(plant => plant.fits && isClear(plant.x, run.on) && (plant !== big || !overRightBank(x, run.on)) && hangs.push(plant))
  return { x1: reach[-1], x2: reach[1] }
}
//
// Whether x on an underside lies over the lake's right bank (see
// RIGHT_BANK_BARE).
//
function overRightBank(x, on) {
  return on === CEILING && x >= Layout.BANK_TIP_X2 && x <= Layout.BANK_TIP_X2 + RIGHT_BANK_BARE
}
//
// A bunch of roots hanging round x (see ROOT_BUNCH): its middle and the
// roots that grew.
//
function placeRootBunch(rng, x, run, ceilingAt) {
  const roots = []
  const count = ROOT_BUNCH.roots + Math.floor(rng() * (ROOT_BUNCH.rootsRange + 1))
  for (let i = 0; i < count; i++) placeRoot(rng, roots, x + (rng() * 2 - 1) * ROOT_BUNCH.spread, run, ceilingAt)
  return { x, roots }
}
//
// A root hanging at x at its own size (see ROOT_SCALE, ROOT_MAX_H), its
// thin top sunk into the soil (ROOT_SINK, ROOT_SINK_SHARE).
//
function placeRoot(rng, out, x, run, ceilingAt) {
  const names = pieceNames(ROOT_PREFIX).filter(name => Atlas.naturalHeight(name) * ROOT_SCALE <= ROOT_MAX_H)
  for (let n = 0; n < ROOT_TRIES; n++) {
    const name = names[Math.floor(rng() * names.length)]
    const h = Atlas.naturalHeight(name) * ROOT_SCALE
    const root = hanging(name, x, h, rng() < HALF, ceilingAt, ROOT_SINK + h * ROOT_SINK_SHARE)
    if (!root.fits || !isClear(x, run.on)) return
    if (!Surface.raycast(x, ceilingAt(x) + h, 0, 1, ROOT_ROOM)) {
      out.push(root)
      return
    }
  }
}
//
// A plant standing with its foot at x on the ground under it (`groundAt`:
// the soil's top edge at an X), square to that edge, sunk UP_SINK px into
// it (and as much deeper as the edge falls away under its foot), cut off
// along the edge.
//
function standing(name, x, h, flip, groundAt) {
  return rooted(name, x, h, flip, { lineAt: groundAt, up: true, sink: UP_SINK })
}
//
// A plant (a root) hanging with its foot at x from what is over it
// (`ceilingAt`: the soil's lower edge at an X), square to that edge, sunk
// `sink` px into it, cut off along the edge.
//
function hanging(name, x, h, flip, ceilingAt, sink) {
  return rooted(name, x, h, flip, { lineAt: ceilingAt, up: false, sink })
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
  const foot = footOf(name, true)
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
  const foot = footOf(name, edge.up)
  const span = Math.max(SLOPE_SPAN, foot.w * w * HALF)
  const slope = (edge.lineAt(x + span) - edge.lineAt(x - span)) / (2 * span)
  const angle = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(slope)))
  const away = edge.up ? 1 : -1
  let gap = 0
  for (let dx = -foot.w * w * HALF; dx <= foot.w * w * HALF; dx += STEP) gap = Math.max(gap, (edge.lineAt(x + dx) - edge.lineAt(x) - slope * dx) * away)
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
//
// A piece's foot: the middle and width of its last (`up`) or first rows
// (shares of its width) and the share of its height down to that end;
// read once.
//
function footOf(name, up) {
  const key = `${name}:${up}`
  if (feet.has(key)) return feet.get(key)
  const src = Atlas.piece(name)
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data
  const rows = Math.max(1, Math.round(src.height * FOOT_ROWS))
  let end = up ? src.height - 1 : 0
  while (end > 0 && end < src.height - 1 && !rowHas(data, src.width, end)) end += up ? -1 : 1
  let x1 = src.width
  let x2 = 0
  for (let i = 0; i < rows; i++) {
    const y = up ? end - i : end + i
    if (y < 0 || y >= src.height) break
    for (let x = 0; x < src.width; x++) {
      if (data[(y * src.width + x) * RGBA + BYTE_ALPHA] < BASE_ALPHA) continue
      x1 = Math.min(x1, x)
      x2 = Math.max(x2, x)
    }
  }
  const at = (up ? end + 1 : end) / src.height
  const foot = x2 >= x1 ? { at, w: (x2 - x1 + 1) / src.width, cx: (x1 + x2 + 1) * HALF / src.width } : { at, w: 1, cx: HALF }
  feet.set(key, foot)
  return foot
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
// down to END_FACE_CLEAR px over where the ceiling's underside meets them;
// smaller (ENTRY_SHRINK) so the hole stays open; the right side's last
// stretch over its lip without side plants (ENTRY_LIP_BARE).
//
function placeInEntry(rng, out) {
  ;[-1, 1].forEach(side => {
    const at = y => Layout.entrySideX(y, side) + side * ENTRY_DEPTH
    const lip = Layout.ceilingBottomAt(Layout.ENTRY_X + side * Layout.ENTRY_HALF_W)
    const grown = []
    placeAlong(rng, grown, { at, out: -side, y1: ENTRY_TOP, y2: lip - END_FACE_CLEAR, shrink: ENTRY_SHRINK, dense: ENTRY_DENSE })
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
// Plants up a stretch of a face ({at: its X at a Y, out: the way it looks,
// y1..y2, shrink, dense: its gaps' share}): the side plants, and between
// them the tops' own plants turned to grow out of the face.
//
function placeAlong(rng, out, face) {
  const shrink = face.shrink ?? 1
  const dense = face.dense ?? 1
  for (let y = face.y1 + rng() * SIDE_GAP * dense; y < face.y2; y += nextGap(rng, SIDE_GAP * dense, GAP_RANGE * dense)) out.push(sideways(rng, face.at(y), y, face.out, face.at, shrink))
  for (let y = face.y1 + rng() * WALL_UP_GAP * dense; y < face.y2; y += nextGap(rng, WALL_UP_GAP * dense, GAP_RANGE * dense)) out.push(turnedUp(rng, face.at(y), y, face.out, face.at, shrink))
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
// A side plant rooted in a face at (x, y) (`faceAt`: the face's X at a Y),
// growing out toward `out` (1: right, as on its sheet; -1: left,
// mirrored), turned square to the face there (about its middle, set off
// the root), SIDE_SINK px into it and cut off along it.
//
function sideways(rng, x, y, out, faceAt, shrink = 1) {
  const name = pickName(rng, SIDE)
  const h = (SIDE.hMin + rng() * SIDE.hRange) * shrink
  const w = Atlas.widthAt(name, h)
  const lean = (faceAt(y + SLOPE_SPAN) - faceAt(y - SLOPE_SPAN)) / (2 * SLOPE_SPAN)
  const angle = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(-lean)))
  const reach = out * (w / 2 - SIDE_SINK)
  const cx = x + reach * Math.cos(angle)
  const cy = y + reach * Math.sin(angle)
  const box = turnedBox(cx, cy, w, h, h * HALF, angle)
  return { name, x: cx, y: cy + h * HALF, h, flip: out < 0, hang: false, angle, pivot: HALF, box, clip: faceClip(box, out, faceAt) }
}
//
// A small plant (WALL_KINDS) rooted in a wall's face at (x, y), turned
// a quarter round to grow out toward `out` (1: right) square to the face
// there, its foot WALL_UP_SINK px into it, cut off along it.
//
function turnedUp(rng, x, y, out, faceAt, shrink = 1) {
  const kind = pickKind(rng, WALL_KINDS)
  const name = pickName(rng, kind)
  const h = (kind.hMin + rng() * kind.hRange) * shrink
  return turnedOut(name, h, rng() < HALF, x, y, out, faceAt)
}
//
// A plant `h` px tall rooted in a face at (x, y), turned a quarter round to
// grow out toward `out` square to the face there (see turnedUp).
//
function turnedOut(name, h, flip, x, y, out, faceAt) {
  const w = Atlas.widthAt(name, h)
  const foot = footOf(name, true)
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
//
// The gap to the next plant: around gap + half its range, short in a
// clump or long over an open stretch.
//
function nextGap(rng, gap, range) {
  const usual = gap + range * HALF
  return rng() < CLUMP_CHANCE ? usual * (CLUMP_SHARE + rng() * CLUMP_RANGE) : usual * (OPEN_SHARE + rng() * rng() * OPEN_RANGE)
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
