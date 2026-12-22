import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// Cave lesson 0 geometry: the hero drops in from the forest down the
// tunnel the forest eye-flower's roots tore through the thick ceiling by
// the left wall, onto the lake's left bank — a lantern mushroom left of
// where he lands. The lake hall: a wide, deep lake between two low banks
// (BANK_Y, a little over the water). Past the lake the right bank rises
// into a long tongue of soil (the hall floor's own slab, running on) that
// reaches far out over a great chamber on the right — under a dip of the
// ceiling where the hall ends —, its tip high over the chamber's floor,
// a short prong (PRONG) out of its bend with a notch between the two.
// Under the lake hall one corridor runs from a shaft by the left wall
// into that chamber, its floor (`passage`) one thick slab of soil from
// the shaft to the right wall: low and level under the lake, then up
// through the chamber in steep steps and ledges to a crest, past it a long
// dip holding a muddy pool (POCKET_POOL), and on up into the right wall;
// the pool is fed drop by drop from a lake over the chamber, in the
// ceiling's soil (UPPER_LAKE). The
// cave's small animals live along it (cave-eco.js); stalk-eyes stand
// along the way, the chamber's one guarding the way into the corridor
// (see STALK_EYES). Down the shaft (SHAFT_X: the corridor's left end)
// the hero goes into the depths under the corridor: a low cave on the
// world's bottom (`depths`), its ceiling the corridor slab's underside,
// its right wall that slab's mass coming down to the bottom (DEPTHS_END),
// its left wall a slope of soil (DEPTHS_SLOPE) rolling down from a ledge
// by the world's wall under the shaft to its floor — he walks it back up.
// There the woodlice live at the slope's foot (5), a stalk-eye stands over
// a V-shaped burrow (6, PIT).
//
//
// The slab under the lake is thick: it grows HALL_GROW px down from the
// shape it was drawn at, everything under it moved down that much
// (grownY: the Y's under HALL_LINE are written as they were drawn). The
// soil under the depths' floor reaches down to the world's bottom
// (WORLD_H).
//
const HALL_GROW = 230
const HALL_LINE = 1300
export const WORLD_W = 4400
//
// The folder the level's bakes are kept in between visits (bake-cache.js).
//
export const BAKE_SCOPE = 'cave0'
export const WORLD_H = 2920
//
// Invisible wall bodies along both edges; the painted earth is wider and
// ragged, so the hero can tuck slightly into its broken outline.
//
export const WALL_COLLIDE_W = 56
//
// Ceiling over the hall and the chamber, a thin band of soil under the
// top of the world: a calm base line (x, Y knots, eased between them) —
// low over the entry alcove and over the lake (the camera comes down to
// show its bed: a higher one left empty dark over him), rising and
// falling gently along the way, a
// shallow dip where the hall ends over the tongue's root (high enough
// over the stalk-eye standing there for it to rise to its full height
// with room over it) — shaped like a platform's underside (cave-platform.js):
// broad lobes and fine ones, and soil bulging down here and there.
//
const CEILING_KNOTS = [
  { x: -60, y: 520 },
  { x: 300, y: 550 },
  { x: 520, y: 480 },
  { x: 700, y: 430 },
  { x: 900, y: 474 },
  { x: 1100, y: 506 },
  { x: 1380, y: 492 },
  { x: 1650, y: 470 },
  { x: 1950, y: 486 },
  { x: 2140, y: 474 },
  { x: 2260, y: 446 },
  { x: 2350, y: 438 },
  { x: 2440, y: 424 },
  { x: 2540, y: 390 },
  { x: 2680, y: 350 },
  { x: 2900, y: 320 },
  { x: 3200, y: 300 },
  { x: 3500, y: 310 },
  { x: 3800, y: 320 },
  { x: 4100, y: 340 },
  { x: 4300, y: 370 },
  { x: WORLD_W + 60, y: 380 }
]
//
// The roots' hole through the ceiling the hero dropped through (the
// forest's root tunnel ends here, its lower lip at ENTRY_Y); he starts
// standing on the ledge right under it (START_PLATFORM). Its sides are no plumb cut: they
// wander in and out by ENTRY_WAVE_AMP px (and finer by ENTRY_FINE_AMP).
//
export const ENTRY_X = 300
export const ENTRY_HALF_W = 46
export const ENTRY_Y = 550
const HALL_FLOOR_ID = 'hallFloor'
export const START_PLATFORM = HALL_FLOOR_ID
const ENTRY_WAVE_STRETCH = 0.5
const ENTRY_WAVE_AMP = 12
const ENTRY_FINE_STRETCH = 0.3
const ENTRY_FINE_AMP = 3
const ENTRY_SEED = 4.4
const ENTRY_FINE_SEED = 7.9
//
// The lake in the hall's floor: between its banks, its surface a little
// under the banks' top; the floor dips into a deep bowl under it (about
// 255 px under the surface, the soil under it thick), deep enough to
// drown in.
// Its left bank runs on far out into the lake past where the hero drops
// in, sloping gently down to a wide flat edge (its tip at BANK_TIP_X),
// its face dropping into the water; the right bank
// (its tip at BANK_TIP_X2) the same the other way round. Under the water
// each bank is hollowed out in a concave arc (BANK_HOLLOW_L / _R: an
// ellipse's half on the bank's side — its middle, half width and half
// height, `side` -1 for the left bank's —; its top HOLLOW_UNDER px under
// the surface, so the surface meets the bank's face over the bend, at
// LAKE_X1 and LAKE_X2), the lake's bed running on from its bottom (the
// bank's top drops from its `tip` straight to `floor`, the bed's first
// knot: that drop lies inside the hollow, cut away with it; where the
// bank's face comes down to the hollow's top the corner is rounded off).
// The left bank's edge was later drawn out 15 px further over the water
// (its tip, and its face under it, now that far right of LAKE_X1): the
// lake's open water and all kept clear of it (stones, crawlers, the
// climber's way round) still begin at LAKE_X1; the lake's own surface and
// the lurker go by the tip.
//
export const LAKE_SURFACE_Y = 860
const HOLLOW_UNDER = 12
export const LAKE_X1 = 904
export const LAKE_X2 = 2076
export const BANK_TIP_X = 915
export const BANK_TIP_X2 = 2080
const BANK_TIP_Y = 822
export const BANK_HOLLOW_L = { x: 890, y: LAKE_SURFACE_Y + HOLLOW_UNDER + 96, rx: 170, ry: 96, side: -1, tip: { x: BANK_TIP_X, y: BANK_TIP_Y }, floor: { x: 916, y: 1068 } }
export const BANK_HOLLOW_R = { x: 2090, y: LAKE_SURFACE_Y + HOLLOW_UNDER + 96, rx: 170, ry: 96, side: 1, tip: { x: BANK_TIP_X2, y: BANK_TIP_Y }, floor: { x: BANK_TIP_X2 - 16, y: 1068 } }
//
// Hero feet sit this far below the character anchor.
//
export const HERO_FEET_DY = 38
//
// Platform kinds: ledge (a slab of soil in the air, maybe running into a
// wall or into another mass), ground (soil down to the world bottom),
// float (a short soil platform of platforms.png hanging in the air).
//
export const PLATFORM_KIND = {
  LEDGE: 'ledge',
  GROUND: 'ground',
  FLOAT: 'float'
}
const K = PLATFORM_KIND
//
// Platforms. `y` is the top at the platform's start; `top` (when given) is
// its base line as [x, y] knots — flat runs joined by slopes. The line the
// hero walks is the art's own top (cave-ground.js), not these knots. A
// ledge may give `bottom` (its underside's line: one Y, or [x, y] knots
// eased between; else a fixed thickness),
// `joinR` (its right end runs on into the mass next to it — a ground's
// too: the depths' floor into the corridor slab's —, `joinPad` px on into
// it, if given — a `faceTo` end that far into its mass as well; the hero's walking line runs on to `walkTo`, if given:
// under that mass, so its face stops him — the animals stop at `x2`),
// `faceTo` (its
// free left end shows a face only down to that Y; below it the ledge runs
// on into the mass next to it), `under` (its underside continues that
// platform's), `fadeUnder` (from x1 to x2 its underside fades into the
// ledge growing out of it there — a soft band `width` px in from it, see
// cave-earth.js fades), `edgeGap` (a box its underside's edge is not laid
// in) and
// `closeFeet` (a stretch from x1 to x2 where the hero's feet keep close to
// steep soil: cave-ground.js), `hollows` (hollows cut into it under its
// top, see BANK_HOLLOW_L), `roughFace` (an upright face of it broken into
// ribs: see PRONG_FACE). A float is `w` px wide, centred on `x`, the middle of
// its top at `y`, cut from piece `piece` of platforms.png. Platforms are
// painted in this order (a later one over an earlier one: the tongue over
// the prong's root in its mass, the corridor slab over the depths' floor's
// right end).
// The banks stand BANK_Y high; the left one runs on into the left wall,
// the right one rises into the tongue (TONGUE_TOP: its top on from the
// bank's end, TONGUE_UNDER: its underside on from the lake slab's, up
// to the tip — the chamber's air under it, the corridor's at its root).
//
const BANK_Y = 780
export const PASSAGE_TOP_Y = grownY(1310)
//
// The lake hall's underside — the corridor's ceiling — hangs in uneven
// bulges and hollows from PASSAGE_TOP_Y down ([x, y] knots, eased
// between): knots at uneven steps and of uneven depth — a deep lobe here,
// a flat stretch or a small bump there, never an even wave —, sagging low
// by x 1190 so the corridor under it narrows and opens again, never so low
// that it gets in the way there; over the right thorn shooter (x 1800) it
// stays high: hung low, the shooter's neck found no room to aim.
//
const HALL_UNDERSIDE = grownKnots([[0, 1314], [70, 1326], [150, 1318], [215, 1352], [280, 1340], [350, 1384], [420, 1361], [470, 1372], [560, 1330], [610, 1338], [690, 1324], [770, 1376], [830, 1352], [880, 1408], [960, 1366], [1030, 1352], [1085, 1424], [1150, 1486], [1190, 1458], [1250, 1470], [1315, 1368], [1350, 1330], [1450, 1340], [1520, 1322], [1600, 1360], [1650, 1344], [1720, 1380], [1790, 1384], [1850, 1352], [1930, 1330], [2010, 1352], [2080, 1342], [2140, 1384], [2190, 1372]])
//
// The tongue (world Y's): its top climbs from the bank's end up to a long
// level run out to its tip (TONGUE_TIP_X), never steeper than the hero
// walks; its underside rises from the lake slab's in a sweep up to the
// prong, over it as a steep wall (the hero jumps up along it:
// PRONG_WALL), then runs out under the top to the tip, a thick slab all
// the way. The prong (PRONG) runs out of the tongue's mass at the
// bottom of that sweep, its left end deep in that mass (`faceTo`: no face
// shows there; the tongue's underside comes down past the prong's own
// there, so it grows out of it as thick as it is), halfway down to the
// floor under it — thickest at its root (its underside swept down there
// to `rootBottom`, a bracket under it), thinning in a sweep out to its
// tip (PRONG_TOP, PRONG_BOTTOM: never a wedge), the tip a round nose
// (its `end`, cave-platform.js: the top curving down into a face that
// bows out under it and hardly leans in); its painted top over the tip
// trimmed along that curve (`clip`: from its X on, nothing over the top
// line and `along` px under it — the top strip's cut lies that low along
// the prong, and a lump of it stood up over the tip like a horn). The tongue's underside is no seam
// across the prong's root (its `edgeGap`: no edge laid there,
// PRONG_JOIN_PAD px past the prong's top and bottom): its outline runs
// on into the prong's own. The prong's tip stands right over the head of
// the chamber's stalk-eye (GUARD_EYE_X): what falls off it falls onto
// that eye. The
// tongue's tip is such a round nose too (TONGUE_END, trimmed along its own
// curve: TONGUE_TIP_CLIP).
//
const TONGUE_TIP_X = 3780
const TONGUE_TOP = [[2330, 772], [2470, 724], [2620, 650], [2760, 590], [2900, 552], [3100, 536], [3350, 534], [3600, 540], [TONGUE_TIP_X, 548]]
const TONGUE_UNDER = [[2260, 1560], [2360, 1520], [2460, 1400], [2560, 1240], [2640, 1136], [2680, 1112], [2691, 1102], [2695, 1066], [2706, 846], [2730, 802], [2795, 764], [2880, 728], [2960, 690], [3150, 652], [3450, 640], [TONGUE_TIP_X, 636]]
const PRONG = { x1: 2600, x2: 2900, top: 1062, rootBottom: 1212, end: { round: 24, lean: 4, bow: 10, share: 1 }, clip: { from: 2865, along: 17 } }
const PRONG_TOP = [[PRONG.x1, PRONG.top], [2700, 1059], [2790, 1058], [2850, 1061], [PRONG.x2, 1066]]
const PRONG_BOTTOM = [[PRONG.x1, PRONG.rootBottom], [2650, 1206], [2690, 1194], [2725, 1179], [2762, 1167], [2800, 1159], [2838, 1153], [2870, 1150], [2894, 1149], [PRONG.x2, 1150]]
const TONGUE_END = { round: 26, lean: 6, bow: 10, share: 1 }
const TONGUE_TIP_CLIP = { from: 3738, along: 17 }
const PRONG_JOIN_PAD = 6
//
// The wall over the prong is no straight cut: its face, between y1 and y2
// (looked for left of x2, no farther than x1), is broken in by up to
// `deep` px — ribs and small shelves of uneven height (cave-platform.js
// roughen). Its outermost points stay where they are: the hero comes up
// against those.
//
const PRONG_FACE = { x1: 2660, x2: 2760, y1: 800, y2: 1058, deep: 18 }
//
// Where the tongue's underside crosses the prong's root (PRONG_FADE.x1 …
// x2 px off the prong's left end) the tongue fades into the prong under it
// (the hall floor's `fadeUnder`, PRONG_FADE.width px in from its edge),
// and the prong runs PRONG_FADE.root px on into the mass (its `joinPad`),
// whole under all of that band — no seam where the tongue's underside
// crosses the prong: its outlines run from the wall onto it and back. It
// ends where the wall over the prong begins (that stays hard).
//
const PRONG_FADE = { x1: -20, x2: 76, width: 30, root: 100 }
//
// The corridor's floor (world Y's): its free left end is a low lip — the
// hero jumps up onto it from the slope down to the depths, a good way down
// it — and right behind it a mound of soil (LOUSE_RIDGES), so no woodlouse gets down into the depths on its own; past it the floor
// is level under the lake (a small mound under its middle stalk-eye), then
// from past its middle a long gentle slope up (no steeper than
// WALK_MAX_SLOPE's way, cave-ground.js; uneven: steeper runs and flatter
// ones by turns, never a straight line) to the
// chamber's stalk-eye, standing on its top at its right end — no mound
// round it: the slope runs on up to its very foot (its height there as
// the mound's top was: the prong's tip still right over the eye's head).
// From the mound's foot the chamber's floor climbs the way the owner drew
// it: ever steeper, by ledges — short shelves and steep risers, no two
// alike —, onto a long shelf and a gentler rise to the crest
// (PASSAGE_CREST_X), even between the two burrows' mouths there — a mound
// at the shelf's left end, over its last ledge (LOUSE_RIDGES' second, some
// 30 px over the hollow right of it), so no woodlouse of the chamber's pen
// rolls off down the ledges —, then down into the long dip of the muddy pool (its
// bed dug under the line, its water standing at that line: POCKET_POOL)
// and up out of it, curving into the right wall (wallFillet lifts it there,
// over these knots). No riser is steeper than the hero walks up without
// jumping (the sides of soil stop him only from about 61 degrees).
//
export const GUARD_EYE_X = 2925
const PASSAGE_CREST_X = 3790
const PASSAGE_TOP = [[0, 1872], [180, 1868], [300, 1886], [340, 1884], [356, 1876], [372, 1856], [390, 1832], [406, 1814], [420, 1808], [434, 1812], [452, 1832], [472, 1854], [494, 1869], [640, 1868], [860, 1872], [1080, 1878], [1300, 1870], [1500, 1876], [1660, 1866], [1740, 1830], [1800, 1816], [1860, 1830], [1940, 1868], [2060, 1828], [2160, 1790], [2250, 1758], [2340, 1720], [2430, 1686], [2520, 1647], [2600, 1615], [2680, 1579], [2750, 1549], [2810, 1521], [2860, 1496], [2895, 1479], [GUARD_EYE_X, 1462], [2938, 1465], [2950, 1475], [2975, 1481], [3000, 1473], [3040, 1461], [3075, 1438], [3110, 1401], [3140, 1360], [3180, 1316], [3215, 1287], [3252, 1266], [3284, 1228], [3300, 1216], [3330, 1193], [3355, 1163], [3380, 1123], [3405, 1081], [3430, 1040], [3448, 1010], [3462, 996], [3474, 1000], [3490, 1022], [3510, 1026], [3530, 1020], [3600, 998], [3650, 990], [3680, 973], [3712, 957], [3744, 941], [3772, 930], [PASSAGE_CREST_X, 926], [3815, 928], [3842, 948], [3865, 976], [3888, 1004], [3915, 1021], [3950, 1029], [3990, 1026], [4030, 1031], [4068, 1025], [4095, 1013], [4125, 990], [4150, 959], [4175, 931], [4200, 916], [4230, 898], [4262, 888], [4300, 885], [WORLD_W, 886]]
//
// The crests of the mounds no woodlouse gets over on its own — only shoved
// by the hero (cave-woodlouse.js): at the corridor's left end and at the
// chamber's shelf's left end (their knots above).
//
export const LOUSE_RIDGES = [{ on: 'passage', x: 420 }, { on: 'passage', x: 3462 }]
//
// The basin holds water (cave-pool.js): its surface at `level` — under
// the crest's top, so it never spills over — from where the basin's floor
// first dips under it (looked for from `from`, the crest's top) on to where
// the rising floor comes out of it (x2 is the wall's face), shallow enough
// to wade in; x1 is where its basin is held to begin (what grows, walks and
// lands by it keeps to that).
//
export const POCKET_POOL = { on: 'passage', x1: 3835, x2: WORLD_W - WALL_COLLIDE_W, level: 972, from: PASSAGE_CREST_X }
//
// Its floor lies POOL_DEEPEST px under its level at the most. The
// grasshoppers and the flies live from JUMPER_ABOVE_POOL px over its
// level down (JUMPER_TOP: a little under the lake's surface, so none ever
// lives over the lake).
//
const POOL_DEEPEST = 110
const JUMPER_ABOVE_POOL = 110
export const JUMPER_TOP = POCKET_POOL.level - JUMPER_ABOVE_POOL
//
// The shaft by the left wall: the corridor's floor ends at SHAFT_X, short
// of the wall's face, and past its end the hero drops onto the depths'
// slope (DEPTHS_SLOPE) — the slab's underside high enough over the slope
// where it runs under it to walk it up.
// The slab's underside (PASSAGE_UNDER, world Y's, eased between the knots
// as a ledge's are) is the depths' ceiling, high over their floor all
// along; past it the slab's mass comes down steeply to under the world's
// bottom — by uneven steps (knots close and of uneven rise, steep runs
// and small shelves by turns, each eased: a broken rock face, no smooth
// curve) — its face meeting the depths'
// floor a little right of
// DEPTHS_END (where that floor runs on into it, DEPTHS_JOIN_PAD px on: its
// soil fills under the slab's face as that leans away right toward the
// bottom; the hero's walking line DEPTHS_WALK_ON px on under the slab, up
// to its face; no ragged underside of
// the slab is laid under that floor's top, JOIN_EDGE_PAD px over it at
// the most — no seam through the soil there).
//
const SHAFT_X = 300
//
// The corridor's free left end rounds off down into the shaft: nothing of
// its pieces stands up over its top there (PASSAGE_END_CLIP: up to `to`,
// `along` px under its top line).
//
const PASSAGE_END_CLIP = { to: SHAFT_X + 62, along: 15 }
const DEPTHS_END = 4250
const JOIN_EDGE_PAD = 20
const DEPTHS_JOIN_PAD = 140
const DEPTHS_WALK_ON = 100
const DEPTHS_WALL_UP = 300
const DEPTHS_MEET_Y = 2650
//
// Past the pit and a low rise the depths run on to the right under the
// chamber's soil: the glowing pool's basin (GLOW_POOL), a low passage (8:
// the slab's underside dipping over it) and a tall hall (9) — its floor
// sunk STAKES_DEEP-odd px under the passage's, set with stakes from wall
// to wall (STAKES), small rocks hanging over them from the passage's end
// across to the far wall (PIT_ROCKS: each a hop from the last) — closed
// by the slab's mass coming down to the bottom at the world's right end.
//
const PASSAGE_UNDER = [[SHAFT_X, 1924], [344, 1938], [400, 1950], [470, 1968], [540, 1998], [610, 2040], [650, 2066], [700, 2084], [800, 2124], [1040, 2168], [1320, 2142], [1600, 2184], [1900, 2146], [2200, 2192], [2570, 2204], [2630, 2196], [2664, 2214], [2700, 2240], [2860, 2222], [3010, 2256], [3120, 2234], [3190, 2196], [3260, 2150], [3380, 2100], [3560, 2064], [3760, 2090], [3940, 2062], [4090, 2096], [DEPTHS_END - 84, 2180], [DEPTHS_END - 70, 2261], [DEPTHS_END - 26, 2314], [DEPTHS_END - 14, 2408], [DEPTHS_END + 14, 2462], [DEPTHS_END + 26, 2569], [DEPTHS_END + 56, 2730], [DEPTHS_END + 80, 2810], [DEPTHS_END + 90, 2870], [DEPTHS_END + 130, 3020]]
//
// The depths' left wall (world [x, y] knots of the floor's top line): a
// slope of soil from a ledge by the world's wall a little under the
// corridor's floor — the hero jumps over the shaft from it onto the
// corridor's end, a hop of a hundred px — rolling down to the depths'
// floor to the right as a ragged shore runs: one long fall, steeper and
// gentler by its own uneven turns, bumps and short rises all down it —
// waves of six sizes, from a few hundred px down to a dozen, laid over
// its smoothed way down (some 28° past the shaft); no two stretches
// alike, none of it a step (never steeper than the hero walks up),
// every bend eased round. Where it runs under the corridor's
// slab, the slab's end is a thin tip thickening on to the right
// (PASSAGE_UNDER): over the slope room for him all along. At its foot it
// ends in a shelf a hero's height over the floor, then falls to it no
// steeper than he walks.
//
const DEPTHS_SLOPE = [[0, 1880], [200, 1884], [230, 1924], [245, 1945], [265, 1971], [290, 2004], [310, 2019], [335, 2023], [355, 2023], [375, 2038], [400, 2043], [420, 2057], [445, 2077], [465, 2092], [485, 2095], [510, 2104], [530, 2124], [555, 2149], [575, 2161], [595, 2160], [620, 2177], [640, 2172], [665, 2166], [685, 2174], [705, 2194], [730, 2219], [750, 2237], [775, 2252], [795, 2269], [815, 2270], [840, 2277], [860, 2297], [885, 2314], [905, 2316], [925, 2314], [950, 2331], [970, 2339], [995, 2361], [1015, 2381], [1035, 2401], [1060, 2426], [1080, 2445], [1105, 2455], [1125, 2475], [1145, 2484], [1170, 2493], [1195, 2500], [1220, 2500], [1242, 2505], [1262, 2516], [1282, 2532], [1300, 2549], [1316, 2562], [1330, 2569]]
const DEPTHS_FLOOR_Y = 2566
//
// The depths' floor (world Y's): from the slope's foot, where the woodlice
// live (5), lightly rolling on to the burrow under the stalk-eye (6:
// painted, hole0.png — its mouth at PIT x1, the eye at PIT x over its
// pocket, see cave-burrow.js ARTS.PIT) and up onto a mound of its own, the
// eye on its top; from there it falls all the way (past PIT x2) down into
// the glowing pool's basin (GLOW_POOL: a shallow bowl, its water well under
// the eye's foot, a low bump of soil past it), along the passage (8) and down
// a slope of scree into the stakes' hall (9), across its sunken floor to
// the slab's face, rising into it as a heap of scree (DEPTHS_MEET_Y at the
// floor's end and on up under the slab's mass): no square corner where the
// two meet.
//
export const PIT = { on: 'depths', x1: 1730, x: 1880, x2: 2270 }
//
// The depths' right wall (the corridor slab's face there): its face lies
// between x1 and x2 at any height a body over the depths' floor stands at
// (from y1 down: DEPTHS_WALL_UP px over where the floor meets it) — a
// wall the hero is kept off (cave-level.js keepOffWalls).
//
export const DEPTHS_WALL = { x1: DEPTHS_END, x2: DEPTHS_END + DEPTHS_WALK_ON, y1: DEPTHS_MEET_Y - DEPTHS_WALL_UP, on: 'passage' }
const DEPTHS_TOP = [...DEPTHS_SLOPE, [PIT.x1, 2570], [1768, 2566], [1786, 2556], [1806, 2534], [1830, 2502], [1856, 2467], [PIT.x, 2442], [1908, 2438], [1944, 2448], [1988, 2474], [2040, 2508], [2098, 2540], [2160, 2564], [2214, 2578], [PIT.x2, 2588], [2330, 2586], [2390, 2593], [2422, 2601], [2450, 2620], [2476, 2640], [2504, 2654], [2534, 2659], [2562, 2652], [2588, 2634], [2610, 2614], [2632, 2594], [2656, 2580], [2674, 2574], [2694, 2576], [2740, 2570], [2860, 2564], [2900, 2562], [3020, 2554], [3120, 2562], [3172, 2570], [3215, 2620], [3262, 2675], [3304, 2710], [3500, 2720], [3740, 2714], [3990, 2722], [4170, 2714], [4212, 2686], [DEPTHS_END, DEPTHS_MEET_Y], [DEPTHS_END + 80, 2570]]
//
// The glowing pool in the depths' floor right of the low rise: its
// surface at `y`, its water where the bowl's soil lies under it (round
// `x`, from bank to bank: cave-glow-pool.js) — x1 and x2 where its banks
// come up out of it. A foot of the hero in it scares him — he walks its
// bed trembling — and kept in it he breaks into his fireflies (he comes
// back on the left bank at backX). Its bed lies GLOW_POOL_DEEPEST px
// under its surface at the most. A woodlouse rolled into it runs out of
// it at once by its nearer bank (`out` px past it: cave-woodlouse.js) —
// by its left one into `keepL`; one out by its right bank (or shoved on
// out of it there by a row of balls pushed through it) keeps to that side
// from then on (`keep`: one rolled on among the stakes crawls back there).
// All that while it is red: once the depths' stalk-eye is dead it clears
// into ordinary water that harms none (cave-level.js clearPool).
//
export const GLOW_POOL = { on: PIT.on, x: 2534, x1: 2422, x2: 2625, y: 2626, backX: 2370, out: 60, keepL: { x1: PIT.x2 + 20, x2: 2405 }, keep: { x1: 2680, x2: 2860 } }
const GLOW_POOL_DEEPEST = 90
//
// The root the depths' red stalk-eye puts up over that pool
// (cave-pool-root.js): off the buried branch of its roots at x `fork`, up
// through the soil of the right bank by `under` ([dx from x, px under the
// ground] knots) to come out of the ground at x, and on through the air by
// `arch` ([dx from x, px over the ground] knots) to its tip over the
// water — high enough there for the hero to pass under it on the pool's
// bed. The red drops fall from that tip.
//
export const POOL_ROOT = { fork: 2668, x: 2648, under: [[7, 20]], arch: [[1, 22], [-13, 46], [-18, 74], [-44, 86], [-62, 103], [-88, 98], [-108, 104], [-121, 93], [-127, 78]] }
//
// No stone, pebble or rock lies on the depths' floor within this many px of
// the glowing pool's water either side (cave-platform.js, cave-soil-detail.js):
// the red water lies between bare banks.
//
export const GLOW_POOL_STONE_CLEAR = 120
//
// The stakes on the hall's sunken floor (cave-stakes.js): from x1 to x2,
// wall to wall under the rocks; killed on them the hero comes back at
// `backX`, on the passage's floor before their hall.
//
export const STAKES = { on: PIT.on, x1: 3322, x2: 4168, backX: 3110 }
//
// A lake lies over the chamber's right end in the ceiling's soil, seen cut
// away from the side, its water up out of the world's top: from its steep
// left bank (x1) its bed runs on to its steep right bank (x2), short of
// the right wall's face (`bed`: [x, y] knots, eased between them as the
// ceiling's are; past its banks, over its water's surface), BED_SINK px of soil
// lies under it down to the ceiling's underside at least; stones and
// algae on its bed, small fish now and then swimming by (cave-upper-lake.js).
// Through that soil its water seeps down in channels like roots upside
// down (cave-channels.js), each into a small hole in the ceiling's
// underside (`outlets`: their x, all three over the muddy pool's water,
// POCKET_POOL), which the drops fall from
// (CHAMBER_DRIPS) — one's (`vine`) run on down a vine hanging from its hole
// and fall from the vine's tip.
//
export const UPPER_LAKE = { x1: 3720, x2: 4304, outlets: [3895, 3990, 4090], vine: 3990, bed: [[3720, -90], [3745, 60], [3790, 150], [3880, 198], [4020, 222], [4180, 232], [4240, 229], [4272, 212], [4290, 170], [4298, 100], [4302, 0], [4304, -90]] }
//
// A small platform hangs just right of the dry mushroom, low enough for the
// hero to jump onto from the bank and high enough for a runner to run
// under it.
//
const PERCH_X = 410
const PERCH_Y = 710
//
// The rocks hanging over the stakes (9): from the passage's end across to
// the far wall, each within a hop of the last (no more than 95 px between
// their ends, no more than 50 px up from one to the next), none at the
// height of its neighbours (all the perch's own rock, the one piece of
// its sheet the compact pictures keep: scripts/compact-assets.js).
//
const PIT_ROCKS = [
  { id: 'pitRock0', x: 3292, y: 2546, w: 84, piece: 'float3', kind: K.FLOAT, seed: 71 },
  { id: 'pitRock1', x: 3452, y: 2498, w: 72, piece: 'float3', kind: K.FLOAT, seed: 72 },
  { id: 'pitRock2', x: 3612, y: 2458, w: 66, piece: 'float3', kind: K.FLOAT, seed: 73 },
  { id: 'pitRock3', x: 3772, y: 2508, w: 72, piece: 'float3', kind: K.FLOAT, seed: 74 },
  { id: 'pitRock4', x: 3932, y: 2470, w: 64, piece: 'float3', kind: K.FLOAT, seed: 75 },
  { id: 'pitRock5', x: 4094, y: 2528, w: 84, piece: 'float3', kind: K.FLOAT, seed: 76 }
]
export const PLATFORMS = [
  {
    id: 'prong',
    x1: PRONG.x1,
    x2: PRONG.x2,
    y: PRONG.top,
    top: PRONG_TOP,
    bottom: PRONG_BOTTOM,
    faceTo: PRONG.top,
    joinPad: PRONG_FADE.root,
    end: PRONG.end,
    topClip: PRONG.clip,
    kind: K.LEDGE,
    seed: 47
  },
  {
    id: HALL_FLOOR_ID,
    x1: 0,
    x2: TONGUE_TIP_X,
    y: BANK_Y,
    top: [[0, BANK_Y], [395, BANK_Y], [470, 800], [520, 814], [700, 818], [820, 820], [BANK_TIP_X, BANK_TIP_Y], [BANK_HOLLOW_L.floor.x, BANK_HOLLOW_L.floor.y], [1010, 1100], [1100, 1117], [1200, 1110], [1400, 1122], [1550, 1112], [1700, 1120], [1850, 1110], [1880, 1117], [1970, 1100], [BANK_HOLLOW_R.floor.x, BANK_HOLLOW_R.floor.y], [BANK_TIP_X2, BANK_TIP_Y], [2140, 802], [2185, BANK_Y], ...TONGUE_TOP],
    bottom: [...HALL_UNDERSIDE, ...TONGUE_UNDER],
    edgeGap: { x1: PRONG.x1, x2: PRONG.x2, y1: PRONG.top - PRONG_JOIN_PAD, y2: PRONG.rootBottom + PRONG_JOIN_PAD },
    fadeUnder: { x1: PRONG.x1 + PRONG_FADE.x1, x2: PRONG.x1 + PRONG_FADE.x2, width: PRONG_FADE.width },
    end: TONGUE_END,
    topClip: TONGUE_TIP_CLIP,
    hollows: [BANK_HOLLOW_L, BANK_HOLLOW_R],
    roughFace: PRONG_FACE,
    kind: K.LEDGE,
    seed: 31
  },
  {
    id: PIT.on,
    x1: 0,
    x2: DEPTHS_END,
    y: DEPTHS_FLOOR_Y,
    top: DEPTHS_TOP,
    joinR: true,
    joinPad: DEPTHS_JOIN_PAD,
    walkTo: DEPTHS_END + DEPTHS_WALK_ON,
    kind: K.GROUND,
    seed: 67
  },
  {
    id: 'passage',
    x1: SHAFT_X,
    x2: WORLD_W,
    y: PASSAGE_TOP[0][1],
    top: PASSAGE_TOP,
    bottom: PASSAGE_UNDER,
    closeFeet: { x1: GUARD_EYE_X, x2: WORLD_W },
    topClip: PASSAGE_END_CLIP,
    edgeGap: { x1: DEPTHS_END - JOIN_EDGE_PAD, x2: WORLD_W, y1: DEPTHS_MEET_Y - JOIN_EDGE_PAD, y2: WORLD_H * 2 },
    kind: K.LEDGE,
    seed: 59
  },
  { id: 'perch', x: PERCH_X, y: PERCH_Y, w: 56, piece: 'float3', kind: K.FLOAT, seed: 64 },
  ...PIT_ROCKS
].map(p => (p.kind === K.FLOAT ? { ...p, x1: p.x - p.w / 2, x2: p.x + p.w / 2 } : p))
//
// The stalk-eyes along the hero's way (STALK_EYE_SCALE of their art),
// each throwing what it seizes back the way that came: the
// chamber's one on the crest of its slope under the prong's tip
// (GUARD_EYE_X) guards the way into the corridor (`guard`: the side it
// keeps — every animal it seizes it throws over there; the hero it
// throws back the way he came, from either side),
// never dozing, dropping whatever else it holds for him — he never slips
// by it; the slug falling off
// the prong's end onto its eye blinds it for good (`slug`); one on the
// tongue's root by
// the hall's end, asleep till he wakes it (`sleeps`) and woken only by
// what moves near it (`gentle`: he may creep by it); one in the depths
// over the burrow there (`pit`: its own root goes down through that
// burrow's chamber into the root system — the woodlice down in it gnaw
// it, and it withers: cave-stalk-roots.js, cave-pit-roots.js,
// cave-eco.js); the dormant lantern
// mushroom left of where the hero lands (`on` names the platform each
// stands on; `y` is its base line, the art's own top is cave-ground.js's).
//
const STALK_EYE_SCALE = 0.6
export const STALK_EYES = [
  { x: GUARD_EYE_X, on: 'passage', scale: STALK_EYE_SCALE, seed: 4254, guard: 1, slug: true },
  { x: 2420, on: HALL_FLOOR_ID, scale: STALK_EYE_SCALE, seed: 4257, sleeps: true, gentle: true },
  { x: PIT.x, on: PIT.on, scale: STALK_EYE_SCALE, seed: 4259, pit: true }
]
//
// The thorn shooters in the corridor (cave-thorn-shooter.js; as big as
// the stalk-eyes): one by its left end, one on the mound under its
// middle. The left one guards the way down to the depths (`guard`: the
// side it keeps him from, left): never by it on foot (cave-level.js).
//
export const THORN_SHOOTERS = [
  { x: 930, on: 'passage', scale: STALK_EYE_SCALE, seed: 4253, guard: -1 },
  { x: 1800, on: 'passage', scale: STALK_EYE_SCALE, seed: 4251 }
]
//
// The corridor's left end, past its left thorn shooter, where the shaft
// goes down to the depths (the layers panel's "last corridor" box
// unticked puts the hero there).
//
export const CORRIDOR_LEFT_END = { on: 'passage', x: SHAFT_X }
//
// The dry flowers (cave-dry-flowers.js): ordinary flowers gone to straw,
// `tall` px high, leaning `lean` (-1: left, 1: right), each of one of the
// two painted ones (`look`; mirrored where it leans the other way) and no
// two of one shape: its stalk bowed `bow` px more to its lean at the top
// (under 0: straighter), its head `head` times as big, a smaller flower
// branching off it `twin` of its height up, a second root arching out over
// the ground past its first one on the sides `outer` (none where another
// flower, a burrow's mouth or a worm's is by). Their roots are in the soil,
// where the woodlice come to gnaw them (cave-eco.js). Most stand along the
// corridor under the lake: two in the lice's pen at its left end, two
// between the thorn shooters, the rest on up the slope to the guard eye —
// clear of the earthworms' nets (WORM_XS) —, one on the chamber's shelf;
// three in the depths. No cluster of stones lies within DRY_FLOWER_CLEAR px
// of one (cave-platform.js): a woodlouse gnawing behind a stone was not seen.
//
export const DRY_FLOWERS = [
  { on: 'passage', x: 556, tall: 58, lean: 1, look: 1, bow: -3, head: 0.85, outer: [-1], seed: 311 },
  { on: 'passage', x: 662, tall: 92, lean: -1, look: 1, bow: 4, head: 1.1, twin: 0.42, outer: [1], seed: 327 },
  { on: 'passage', x: 1190, tall: 102, lean: 1, look: 0, bow: 6, head: 1.2, outer: [-1, 1], seed: 331 },
  { on: 'passage', x: 1500, tall: 46, lean: -1, look: 1, bow: 0, head: 1, outer: [-1, 1], seed: 337 },
  { on: 'passage', x: 1925, tall: 76, lean: 1, look: 0, bow: 0, head: 1, outer: [-1], seed: 343 },
  { on: 'passage', x: 2140, tall: 52, lean: -1, look: 0, bow: -4, head: 0.8, outer: [-1, 1], seed: 349 },
  { on: 'passage', x: 2360, tall: 88, lean: -1, look: 0, bow: 3, head: 1.05, twin: 0.5, outer: [1], seed: 359 },
  { on: 'passage', x: 2690, tall: 68, lean: 1, look: 1, bow: 0, head: 1, outer: [-1], seed: 373 },
  { on: 'passage', x: 2800, tall: 42, lean: -1, look: 1, bow: 2, head: 0.9, outer: [1], seed: 379 },
  { on: 'passage', x: 3582, tall: 72, lean: -1, look: 0, bow: 5, head: 1.15, outer: [-1], seed: 383 },
  { on: 'depths', x: 1560, tall: 84, lean: 1, look: 1, bow: 5, head: 1.1, twin: 0.45, outer: [1], seed: 389 },
  { on: 'depths', x: 2780, tall: 62, lean: -1, look: 0, bow: -3, head: 1, outer: [-1, 1], seed: 397 },
  { on: 'depths', x: 3120, tall: 94, lean: 1, look: 0, bow: 2, head: 0.95, outer: [-1], seed: 401 }
]
export const DRY_FLOWER_CLEAR = 80
//
// The climber keeps to the last corridor (cave-haggy.js keepWithin): the
// depths past the glowing pool — from where its woodlice keep past it
// (GLOW_POOL.keep) through the stakes' hall to the depths' end — from
// over their ceiling (HAGGY_PEN_TOP) down to under the stakes' floor
// (HAGGY_PEN_BOTTOM).
//
const HAGGY_PEN_TOP = 2040
const HAGGY_PEN_BOTTOM = 2770
export const HAGGY_PEN = { x1: GLOW_POOL.keep.x1, x2: DEPTHS_END, y1: HAGGY_PEN_TOP, y2: HAGGY_PEN_BOTTOM }
//
// The climber's own stretch of it: in its pen from HAGGY_ZONE_PAST px past
// where the hero comes back before the stakes' hall (STAKES.backX) to the
// depths' end — it feels the hero anywhere in there and rushes at him
// (cave-level.js); come back by the hall, he is out of it.
//
const HAGGY_ZONE_PAST = 150
export const HAGGY_ZONE = { x1: STAKES.backX + HAGGY_ZONE_PAST, x2: DEPTHS_END, y1: HAGGY_PEN.y1, y2: HAGGY_PEN.y2 }
//
// The woodlice's pens (cave-eco.js): in each, `count` woodlice live,
// crawl to and fro along it and never go past its ends — nor up a wall.
// One by the corridor's left end, short of its first thorn shooter's reach;
// one in the chamber on the long shelf and the crest left of the pool
// (POCKET_POOL) — not into the water —, always
// that many there: knocked down off it, more come up its tunnel from out
// of the world (up in the crest, every `every` s: cave-burrow.js `tunnel`,
// cave-eco.js) whenever fewer than its count are about in it. None lives
// in the depths: the woodlice there are only those the hero brings down
// from the corridor (rolled down the shaft, they keep to no pen). The
// chamber's pen has `most` woodlice at the most — its own wherever they
// are (knocked down its slope, past its stalk-eye), and any other on its
// floor in its `room`, right of that eye: while it has that many none
// comes up the tunnel — each one rolled out of the pen was made up for by
// a newcomer and then crawled back, and they gathered by the pool without
// end.
//
const CHAMBER_LICE_MOST = 7
const CREST_PEN_X1 = 3724
export const LOUSE_PENS = [
  { on: 'passage', x1: 490, x2: 742, count: 3 },
  { on: 'passage', x1: CREST_PEN_X1, x2: POCKET_POOL.x1 - 10, count: 5, every: 4, most: CHAMBER_LICE_MOST, room: { x1: GUARD_EYE_X, x2: WORLD_W } }
]
//
// The blind newt's pen in the chamber right of its stalk-eye, up to the
// mouth of the burrow going down under the slope there (cave-burrow.js:
// painted, hole1.png):
// `count` newts live there, never go past its ends, never climb, often
// hide down that burrow — kept for them alone — and come out at the hero
// the moment he steps into it, or runs or jumps by it (cave-eco.js
// PEN_HEAR; cave-newt.js keepWithin).
//
export const NEWT_PEN = { on: 'passage', x1: 3300, x2: 3800, count: 1 }
//
// Where the burrows' mouths are dug into the passage's floor (cave-burrow.js
// lays each from here): the newts' corridor burrow, the pen's burrow on the
// slope under the crest's shelf, the woodlice's tunnel up in the crest (its
// way goes on under the pool's bed and out of the world);
// BURROW_HALF px is the widest half width of one.
// No stone, pebble or rock plant lies on or by any of them (cave-platform.js,
// cave-soil-detail.js, cave-plants.js).
//
export const BURROW_AT = { floor: 'passage', corridor: 770, slope: 3650, tunnel: 3770 }
export const BURROW_HALF = 17
//
// The earthworms' nets' mouths, by floor: three in the corridor, three in
// the depths (one by the slope's foot, two past the red pool); and every
// mouth dug into a floor.
//
export const WORM_XS = { passage: [2000, 2300, 2560], depths: [1470, 2900, 2990] }
export const BURROW_XS = { passage: [BURROW_AT.corridor, BURROW_AT.slope, BURROW_AT.tunnel, ...WORM_XS.passage], depths: WORM_XS.depths }
//
// Where the aphids live (cave-eco.js: a newcomer grows on a plant only
// here): the chamber right of its stalk-eye — on the chamber's own floor (`on`: the depths' dark hall lies under it, the
// plants down there are none of theirs).
//
export const APHID_HOME = { on: 'passage', x1: GUARD_EYE_X + 80, x2: WORLD_W }
//
// How far down the corridor its plants grow (cave-plants.js): to its left
// thorn shooter and GARDEN_PAST px on past it.
//
const GARDEN_PAST = 160
export const GARDEN_LEFT_X = THORN_SHOOTERS[0].x - GARDEN_PAST
//
// The holes in the ceiling the upper lake's channels come out of: now and
// then a drop gathers in each and falls (cave-drip.js) onto the floor
// under it (`on`), or into the pool. The ceiling under the lake's bed is
// damp where its water seeps through (SEEP_SPOTS: its channels' holes and
// two spots of soil between them): nothing hangs from it there
// (cave-plants.js), and no stone lies on the floor under those spots
// (cave-platform.js).
//
export const CHAMBER_DRIPS = UPPER_LAKE.outlets.map(x => ({ x, on: 'passage' }))
export const SEEP_SPOTS = [...UPPER_LAKE.outlets, 3942, 4040].map(x => ({ x, on: 'passage' }))
//
// Seeps in the ceiling's soil (cave-seeps.js): thin channels like the upper
// lake's, with no lake over them (`x` of the hole they end in, `h` px up the
// soil; none: up through all of it, past the top of the world), each
// dripping now and then: scattered over the long platform right of the
// hall's lake, and two over that lake, coming from beyond the screen.
//
export const SOIL_SEEPS = [{ x: 1440 }, { x: 1732 }, { x: 2282, h: 100 }, { x: 2480, h: 135 }, { x: 2600, h: 170 }, { x: 2958, h: 120 }, { x: 3054, h: 195 }, { x: 3318, h: 150 }, { x: 3478, h: 105 }]
//
// A slug lives on the prong, over the chamber's stalk-eye (cave-slug.js),
// resting where it lies between x1 and x2 (`still`: it never creeps; x1:
// where the tongue's underside comes down into the notch over it). The
// hero shoves it only right (`push`), toward the tip and off it; going
// left he passes it by.
//
export const SLUG = { on: 'prong', x1: 2750, x2: PRONG.x2 + 2, push: 1, still: true }
//
// The air over the chamber's guarding stalk-eye under the prong: from the
// prong's underside at its tip (GUARD_SKY.top) down, GUARD_SKY_HALF px
// either side of the eye's foot. The hero carried by the flies in there
// is dropped by them onto the eye, and it seizes him (cave-level.js); over
// the prong's top he flies on as ever, onto it too.
//
const GUARD_SKY_HALF = 90
export const GUARD_SKY = { x1: GUARD_EYE_X - GUARD_SKY_HALF, x2: GUARD_EYE_X + GUARD_SKY_HALF, top: PRONG_BOTTOM[PRONG_BOTTOM.length - 1][1] }
//
// The prong's left end lies deep in the tongue's mass: walking left along
// its top the hero went into that mass and fell through it down to the
// corridor. Over the prong (his middle between its ends, his feet from
// PRONG_WALL.up px over its top to PRONG_WALL.down px under it — anywhere
// else at that height, by the lake, it put him over there) his body's
// left side is kept right of where the tongue's underside comes down to
// his head (prongWallX) — the underside as it is drawn (prongUnderOf: the
// soil's lowest px over the prong every px along it, from PRONG_UNDER_FROM
// px over its top up): its knots (TONGUE_UNDER) ran lower than the soil
// drawn by them, and he stopped short of the notch, at a wall not there.
// The underside comes down there as a steep wall, and he is kept off it as
// far as it reaches out anywhere up his whole jump (PRONG_WALL.jump: his
// height and his rise, px over the prong's top): pressed against it he
// jumps straight up along it, neither stopped by it nor shoved off.
//
const PRONG_WALL = { up: 220, down: 40, jump: 185 }
const PRONG_UNDER_FROM = 7
//
// A cluster of glowing mushrooms on the prong (cave-glow-shroom.js),
// left of where the slug creeps (SLUG.x1): `h` px tall.
//
export const GLOW_SHROOM = { on: 'prong', x: 2735, h: 42 }
//
// Another such cluster at the corridor's left end, past both thorn
// shooters, by the shaft down: its light shows where the corridor ends
// and the way on. And clusters of them all through the depths, the last
// hall (DEPTHS_SHROOMS): at its way in — on the ledge the shaft comes down
// to and on the first shelves under it —, on the shelves of its slope and
// along its floor, clear of the burrows' mouths there, none as tall as the
// next, no two as far apart. GLOW_SHROOMS: all of them.
//
const CORRIDOR_SHROOM = { on: 'passage', x: 392, h: 42 }
const DEPTHS_SHROOMS = [
  { on: PIT.on, x: 122, h: 39 },
  { on: PIT.on, x: 338, h: 34 },
  { on: PIT.on, x: 652, h: 47 },
  { on: PIT.on, x: 818, h: 44 },
  { on: PIT.on, x: 915, h: 36 }
]
export const GLOW_SHROOMS = [GLOW_SHROOM, CORRIDOR_SHROOM, ...DEPTHS_SHROOMS]
//
// The long stretch of the hall's floor right of the lake — its right bank
// and the tongue up to its tip: every plant standing on its top grows in
// front of the hero (cave-plants.js), the tall ones too.
//
export const FRONT_GROWTH = { on: HALL_FLOOR_ID, x1: BANK_TIP_X2, x2: TONGUE_TIP_X }
export const LANTERN = { x: 195, y: BANK_Y, on: HALL_FLOOR_ID }
//
// HOPPER_COUNT grasshoppers (cave-hopper.js): the first put on the soil
// nearest each of HOPPERS (the passage's crest by the pool, the corridor,
// the chamber's steps, the depths past their pit), the rest on tops of
// the soil cave-level.js picks — all under JUMPER_TOP; FLY_COUNT flies
// (cave-fly.js) swarm round the muddy pool in the chamber's pocket, in
// their zone (FLY_ZONE: over its water and the slope down to it, under
// JUMPER_TOP — room to scatter in, never toward the corridor), each
// keeping round its own spot right over the pool (FLY_HOME: cave-level.js
// lays them out there). Lifting the hero
// (cave-level.js) they carry him where he steers them.
//
export const HOPPERS = [{ x: 3780, y: 945 }, { x: 1350, y: 1860 }, { x: 3420, y: 1060 }, { x: 2050, y: 2780 }]
export const HOPPER_COUNT = 20
export const FLY_COUNT = 8
export const FLY_ZONE = { x1: 3600, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 1150 }
export const FLY_HOME = { x1: 3850, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 980 }
//
// Ambient fireflies: FIREFLY_COUNT of them (by default: the layers panel
// sets it), in the hall under its ceiling (FIREFLY_X2: its right end,
// short of the tongue's rise).
//
const FIREFLY_X2 = 2690
export const FIREFLY_BOUNDS = { x1: 70, y1: 360, x2: FIREFLY_X2, y2: LAKE_SURFACE_Y - 20 }
export const FIREFLY_COUNT = 44
//
// Wall profile, shaped like a platform's underside: inset past the
// collider, broad lobes and fine ones (stretch, height) — and broken like
// rock: straight stretches WALL_JAG_STEP..+RANGE px long between kinks,
// each kink stood WALL_JAG px in or out at most — nothing sticking out of
// the face (the inset is never eaten up past the collider).
//
const WALL_ART_INSET = 34
const WALL_LOBE_STRETCH = 1.2
const WALL_LOBE_AMP = 12
const WALL_FINE_STRETCH = 0.6
const WALL_FINE_AMP = 4
const WALL_FINE_SEED = 2.2
const WALL_JAG = 10
const WALL_JAG_STEP = 22
const WALL_JAG_STEP_RANGE = 30
const WALL_JAG_SEED = 401
const FACE_SAMPLE = 6
const LEFT_WALL_SEED = 1.7
const RIGHT_WALL_SEED = 3.1
//
// The right wall's face over the pool's pocket bends this way and that
// (RIGHT_BENDS: world Y, px into the room; eased between, none past its
// ends) so it does not stand plumb over it — not down by the pool: there
// it comes down onto the floor's edge as it was.
//
const RIGHT_BENDS = [[470, 0], [540, 22], [620, 50], [700, 34], [770, 4], [850, -6], [920, 26], [980, 14], [1040, 0]]
//
// Ceiling underside: broad lobes and fine ones (stretch, height), soil
// bulging down every BULGE_GAP..+RANGE px, BULGE_DEPTH..+RANGE deep,
// BULGE_HALF..+RANGE px either side.
//
const CEILING_SEED = 2.6
const CEILING_LOBE_STRETCH = 1.2
const CEILING_LOBE_AMP = 9
const CEILING_FINE_STRETCH = 0.6
const CEILING_FINE_AMP = 2
const CEILING_FINE_SEED = 5.3
const CEILING_BULGE_GAP = 110
const CEILING_BULGE_GAP_RANGE = 150
const CEILING_BULGE_DEPTH = 3
const CEILING_BULGE_DEPTH_RANGE = 7
const CEILING_BULGE_HALF = 80
const CEILING_BULGE_HALF_RANGE = 60
const CEILING_BULGE_SEED = 6161
//
// A base line's knots are no sharp bends: each is rounded off by a curve
// cutting its corner, KNOT_ROUND..+RANGE px along each side of it (picked
// per knot from the platform's seed, never more than KNOT_SHARE of either
// segment); a bend gentler than KNOT_STRAIGHT (cosine) stays as it is.
//
const KNOT_ROUND = 16
const KNOT_ROUND_RANGE = 40
const KNOT_SHARE = 0.45
const KNOT_STRAIGHT = 0.9995
const KNOT_SEED = 17
const KNOT_EPS = 1e-6
const knotCurves = new Map()
//
// Where soil meets a side wall it is no square corner: it curves into the
// wall's face over a quarter circle WALL_FILLET px round (a floor rising
// to it, an underside or the ceiling coming down to it).
//
const WALL_FILLET = 110
//
// Profile noise octaves: wavelength (px), weight and seed multiplier.
//
const NOISE_OCTAVES = [
  { len: 97, weight: 0.55, seedMul: 1 },
  { len: 41, weight: 0.3, seedMul: 2.3 },
  { len: 13, weight: 0.15, seedMul: 5.1 }
]
//
// A hollow's arc is traced in HOLLOW_STEPS points; its outline closes
// HOLLOW_OPEN px out past its floor's knot (into the open water); the
// face's corner over it is rounded HOLLOW_CORNER px round (CORNER_STEPS
// points).
//
const HOLLOW_STEPS = 32
const HOLLOW_OPEN = 40
const HOLLOW_CORNER = 14
const CORNER_STEPS = 8
const HALF = 0.5
let ceilingBulges = null
const wallJags = new Map()

/**
 * A world Y under the hall as it was drawn, moved down as the slab over it
 * has grown (see HALL_GROW): by HALL_GROW under HALL_LINE; above it as it
 * is.
 * @param {number} y - Y as drawn
 * @returns {number} World Y
 */
export function grownY(y) {
  return y + (y > HALL_LINE ? HALL_GROW : 0)
}

/**
 * The upper lake's bed at world X (UPPER_LAKE.bed's knots eased between;
 * past its ends, its end knots').
 * @param {number} x - World X
 * @returns {number} World Y of the bed
 */
export function upperBedAt(x) {
  return easedAt(UPPER_LAKE.bed, x)
}

/**
 * Ragged underside of the ceiling at world X (the entry hole not cut).
 * @param {number} x - World X
 * @returns {number}
 */
export function ceilingBottomAt(x) {
  const i = Math.max(1, CEILING_KNOTS.findIndex(knot => knot.x >= x))
  const a = CEILING_KNOTS[i - 1]
  const b = CEILING_KNOTS[Math.min(i, CEILING_KNOTS.length - 1)]
  const u = b.x === a.x ? 0 : Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x)))
  const ease = u * u * (3 - 2 * u)
  ceilingBulges ??= placeCeilingBulges()
  const bulge = ceilingBulges.reduce((sum, c) => {
    const d = Math.abs(x - c.x) / c.half
    return d >= 1 ? sum : sum + c.depth * (1 + Math.cos(Math.PI * d)) / 2
  }, 0)
  const y = a.y + (b.y - a.y) * ease +
    profileNoise(x / CEILING_LOBE_STRETCH, CEILING_SEED) * CEILING_LOBE_AMP +
    profileNoise(x / CEILING_FINE_STRETCH, CEILING_FINE_SEED) * CEILING_FINE_AMP +
    bulge
  return y + wallFillet(x, y)
}

/**
 * How far soil at (x, y) curves toward a side wall's face it meets: a
 * quarter circle WALL_FILLET (times `scale`) round, 0 farther than that
 * from both walls.
 * @param {number} x - World X
 * @param {number} y - World Y of the soil's line there
 * @param {number} [scale=1] - The fillet's size share
 * @returns {number} Px toward the open side of the line (up for a floor, down for an underside)
 */
export function wallFillet(x, y, scale = 1) {
  const r = WALL_FILLET * scale
  const d = Math.max(0, Math.min(x - leftWallX(y), rightWallX(y) - x))
  return d >= r ? 0 : r - Math.sqrt(r * r - (r - d) * (r - d))
}

/**
 * X of a side of the roots' hole at world Y: its plumb line wandering in
 * and out (each side its own wave).
 * @param {number} y - World Y
 * @param {number} dir - -1 for the hole's left side, 1 for its right side
 * @returns {number}
 */
export function entrySideX(y, dir) {
  const seed = ENTRY_SEED + dir
  return ENTRY_X + dir * ENTRY_HALF_W +
    profileNoise(y / ENTRY_WAVE_STRETCH, seed) * ENTRY_WAVE_AMP +
    profileNoise(y / ENTRY_FINE_STRETCH, seed + ENTRY_FINE_SEED) * ENTRY_FINE_AMP
}

/**
 * A platform's base line Y at world X from its knots (clamped to its
 * span), every bend rounded off; the hero walks the art's own top
 * (cave-ground.js).
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - World X
 * @returns {number}
 */
export function topAt(p, x) {
  const curve = curvesOf(p).find(c => x > c.ax && x < c.bx)
  if (curve) return curveY(curve, x)
  const knots = baseKnots(p)
  const i = Math.max(1, knots.findIndex(k => k[0] >= x))
  const [ax, ay] = knots[i - 1]
  const [bx, by] = knots[Math.min(i, knots.length - 1)]
  const u = bx === ax ? 0 : Math.max(0, Math.min(1, (x - ax) / (bx - ax)))
  return ay + (by - ay) * u
}

/**
 * The outline of a platform's hollow (see BANK_HOLLOW_L): the ellipse's
 * half on its bank's side, `shrink` px inside it, then out past its open
 * edge and down to its floor on the bed (closing round the soil the hollow
 * opens through).
 * @param {Object} hollow - BANK_HOLLOW_L or BANK_HOLLOW_R
 * @param {number} [shrink=0] - Px in from the outline
 * @returns {Array<{x: number, y: number}>} Closed outline
 */
export function hollowOutline(hollow, shrink = 0) {
  const pts = hollowArc(hollow, shrink)
  const corner = roundCorner(hollow)
  const open = { x: hollow.floor.x - hollow.side * HOLLOW_OPEN, y: corner[corner.length - 1].y }
  const floor = { x: hollow.floor.x, y: hollow.floor.y - shrink }
  return hollow.side < 0 ? [...pts, ...corner, open, floor] : [...corner.reverse(), ...pts, floor, open]
}

/**
 * The hollow's arc round its back between its top and its bottom, run so
 * the soil lies on its left (as a ragged edge's chain runs: the left
 * bank's from the bottom up, the right bank's from the top down), `shrink`
 * px inside.
 * @param {Object} hollow - BANK_HOLLOW_L or BANK_HOLLOW_R
 * @param {number} [shrink=0] - Px in from the outline
 * @returns {Array<{x: number, y: number}>}
 */
export function hollowArc(hollow, shrink = 0) {
  const pts = []
  const from = hollow.side < 0 ? Math.PI * HALF : -Math.PI * HALF
  for (let i = 0; i <= HOLLOW_STEPS; i++) {
    const t = from + Math.PI * i / HOLLOW_STEPS
    pts.push({ x: hollow.x + Math.cos(t) * (hollow.rx - shrink), y: hollow.y + Math.sin(t) * (hollow.ry - shrink) })
  }
  return pts
}

//
// The bank's face meets the hollow's top in a corner: rounded off by a
// quarter circle HOLLOW_CORNER px round (its points from the hollow's top
// round to the face, the soil inside it kept).
//
function roundCorner(hollow) {
  const top = hollow.y - hollow.ry
  const faceX = hollowCorner(hollow).x
  const cx = faceX + hollow.side * HOLLOW_CORNER
  const cy = top - HOLLOW_CORNER
  const pts = []
  for (let i = 0; i <= CORNER_STEPS; i++) {
    const a = Math.PI * HALF * (1 - i / CORNER_STEPS)
    pts.push({ x: cx - hollow.side * Math.cos(a) * HOLLOW_CORNER, y: cy + Math.sin(a) * HOLLOW_CORNER })
  }
  return pts
}

/**
 * Where a bank's face comes down to its hollow's top (the corner over the
 * hollow's mouth, before it is rounded off).
 * @param {Object} hollow - BANK_HOLLOW_L or BANK_HOLLOW_R
 * @returns {{x: number, y: number}}
 */
export function hollowCorner(hollow) {
  const top = hollow.y - hollow.ry
  const t = (top - hollow.tip.y) / (hollow.floor.y - hollow.tip.y)
  return { x: hollow.tip.x + (hollow.floor.x - hollow.tip.x) * t, y: top }
}

/**
 * Whether a point lies in one of the banks' hollows (or within `margin` px
 * round it).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} [margin=0] - Px round it
 * @returns {boolean}
 */
export function inHollow(x, y, margin = 0) {
  return isInOval(BANK_HOLLOW_L, x, y, margin) || isInOval(BANK_HOLLOW_R, x, y, margin)
}

/**
 * A platform's base line as segments.
 * @param {Object} p - PLATFORMS entry
 * @returns {Array<{x1: number, y1: number, x2: number, y2: number}>}
 */
export function baseSegments(p) {
  return segmentsOf(baseKnots(p))
}

/**
 * The platform whose floor holds the lake (its bowl is the lake's bed).
 * @returns {Object} PLATFORMS entry
 */
export function lakeFloor() {
  return PLATFORMS.find(p => p.id === HALL_FLOOR_ID)
}

/**
 * True as soon as the hero's feet touch the lake's water (not when he
 * walks the passage under it).
 * @param {number} x - Hero anchor X
 * @param {number} y - Hero anchor Y
 * @returns {boolean}
 */
export function isInLake(x, y) {
  const feet = y + HERO_FEET_DY
  return x > LAKE_X1 && x < LAKE_X2 && feet > LAKE_SURFACE_Y && feet < PASSAGE_TOP_Y
}

/**
 * Whether a point lies in the pocket's pool (POCKET_POOL): in its water,
 * or within `pad` px over its level.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} [pad=0] - Px over its level counted in
 * @returns {boolean}
 */
export function isInPool(x, y, pad = 0) {
  return x > POCKET_POOL.x1 && x < POCKET_POOL.x2 && y > POCKET_POOL.level - pad && y < POCKET_POOL.level + POOL_DEEPEST
}

/**
 * Whether a point lies in the glowing pool (GLOW_POOL): in its water, or
 * within `pad` px over its surface.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} [pad=0] - Px over its surface counted in
 * @returns {boolean}
 */
export function isInGlowPool(x, y, pad = 0) {
  return x > GLOW_POOL.x1 && x < GLOW_POOL.x2 && y > GLOW_POOL.y - pad && y < GLOW_POOL.y + GLOW_POOL_DEEPEST
}

/**
 * Seeded value noise for profiles (sum of shifted sines).
 * @param {number} v - Coordinate along the profile
 * @param {number} seed - Profile seed
 * @returns {number} Roughly in [-1, 1]
 */
export function profileNoise(v, seed) {
  return NOISE_OCTAVES.reduce((sum, o) => sum + Math.sin(v / o.len + seed * o.seedMul) * o.weight, 0)
}

/**
 * Inner X of the left wall at world Y.
 * @param {number} y - World Y
 * @returns {number}
 */
export function leftWallX(y) {
  return WALL_COLLIDE_W + WALL_ART_INSET + wallWave(y, LEFT_WALL_SEED)
}

/**
 * Inner X of the right wall at world Y.
 * @param {number} y - World Y
 * @returns {number}
 */
export function rightWallX(y) {
  return WORLD_W - WALL_COLLIDE_W - WALL_ART_INSET - wallWave(y, RIGHT_WALL_SEED) - easedAt(RIGHT_BENDS, y)
}

/**
 * A side wall's face farthest out into the room over a span of heights
 * (the face is broken rock: what stands by it clears its outmost point
 * there, read every FACE_SAMPLE px).
 * @param {number} side - -1 for the left wall, 1 for the right one
 * @param {number} y1 - World Y of the span's top
 * @param {number} y2 - World Y of the span's bottom
 * @returns {number} World X
 */
export function wallFaceOver(side, y1, y2) {
  let face = side < 0 ? leftWallX(y2) : rightWallX(y2)
  for (let y = y1; y < y2; y += FACE_SAMPLE) face = side < 0 ? Math.max(face, leftWallX(y)) : Math.min(face, rightWallX(y))
  return face
}

/**
 * The tongue's underside over the prong as it is drawn: the soil's lowest
 * px over it every px along it (see PRONG_WALL).
 * @param {(x: number, y: number) => boolean} isSoil - Whether a world point is soil
 * @returns {Float32Array} World Y, one a px from the prong's left end
 */
export function prongUnderOf(isSoil) {
  const highest = PRONG.top - PRONG_WALL.up
  return Float32Array.from({ length: PRONG.x2 - PRONG.x1 + 1 }, (_, i) => {
    let y = PRONG.top - PRONG_UNDER_FROM
    while (y > highest && !isSoil(PRONG.x1 + i, y)) y--
    return y
  })
}

/**
 * Where the hero's left side is kept over the prong: right of where the
 * tongue's underside comes down to his head, or to where it would be at
 * the top of his jump (see PRONG_WALL).
 * @param {number} x - World X of his middle
 * @param {number} top - World Y of his head
 * @param {number} feet - World Y of his feet
 * @param {Float32Array} under - The underside (prongUnderOf)
 * @returns {number} World X (-Infinity: he is not over the prong)
 */
export function prongWallX(x, top, feet, under) {
  if (x < PRONG.x1 || x > PRONG.x2 || feet < PRONG.top - PRONG_WALL.up || feet > PRONG.top + PRONG_WALL.down) return -Infinity
  const reach = Math.min(top, PRONG.top - PRONG_WALL.jump)
  const i = under.findIndex(y => y <= reach)
  return i < 0 ? -Infinity : PRONG.x1 + i
}
//
// A value along knots ([at, value], `at` rising) at `at`: eased between
// two knots; past either end, that end knot's.
//
function easedAt(knots, at) {
  const i = knots.findIndex(([k]) => k >= at)
  if (i <= 0) return knots[i < 0 ? knots.length - 1 : 0][1]
  const [a, av] = knots[i - 1]
  const [b, bv] = knots[i]
  const u = (at - a) / (b - a)
  return av + (bv - av) * u * u * (3 - 2 * u)
}
//
// A wall face's wave at Y (positive: into the room): its lobes and its
// broken rock.
//
function wallWave(y, seed) {
  return profileNoise(y / WALL_LOBE_STRETCH, seed) * WALL_LOBE_AMP + profileNoise(y / WALL_FINE_STRETCH, seed + WALL_FINE_SEED) * WALL_FINE_AMP + wallJag(y, seed)
}
//
// A wall's broken rock at Y: straight between kinks (laid once per wall).
//
function wallJag(y, seed) {
  const kinks = jagsOf(seed)
  const at = Math.max(0, y)
  let i = 1
  while (i < kinks.length - 1 && kinks[i].y < at) i++
  const a = kinks[i - 1]
  const b = kinks[i]
  const u = b.y === a.y ? 0 : Math.max(0, Math.min(1, (at - a.y) / (b.y - a.y)))
  return a.off + (b.off - a.off) * u
}
function jagsOf(seed) {
  if (wallJags.has(seed)) return wallJags.get(seed)
  const rng = createSeededRandom(Math.round(seed * WALL_JAG_SEED))
  const kinks = []
  for (let y = 0; y <= WORLD_H + WALL_JAG_STEP + WALL_JAG_STEP_RANGE; y += WALL_JAG_STEP + rng() * WALL_JAG_STEP_RANGE) kinks.push({ y, off: (rng() * 2 - 1) * WALL_JAG })
  wallJags.set(seed, kinks)
  return kinks
}
//
// The ceiling's bulges along the world, placed once.
//
function placeCeilingBulges() {
  const rng = createSeededRandom(CEILING_BULGE_SEED)
  const out = []
  for (let x = rng() * CEILING_BULGE_GAP; x < WORLD_W; x += CEILING_BULGE_GAP + rng() * CEILING_BULGE_GAP_RANGE) {
    out.push({ x, depth: CEILING_BULGE_DEPTH + rng() * CEILING_BULGE_DEPTH_RANGE, half: CEILING_BULGE_HALF + rng() * CEILING_BULGE_HALF_RANGE })
  }
  return out
}
function baseKnots(p) {
  return p.top ?? [[p.x1, p.y], [p.x2, p.y]]
}
//
// The curves rounding a platform's bends (once per platform): each from a
// point on the segment before its knot to one on the segment after, the
// knot their control point.
//
function curvesOf(p) {
  if (knotCurves.has(p.id)) return knotCurves.get(p.id)
  const rng = createSeededRandom(p.seed * KNOT_SEED)
  const knots = baseKnots(p)
  const curves = []
  for (let i = 1; i < knots.length - 1; i++) {
    const r = KNOT_ROUND + rng() * KNOT_ROUND_RANGE
    const [px, py] = knots[i - 1]
    const [kx, ky] = knots[i]
    const [nx, ny] = knots[i + 1]
    const la = Math.hypot(kx - px, ky - py)
    const lb = Math.hypot(nx - kx, ny - ky)
    if (la < KNOT_EPS || lb < KNOT_EPS) continue
    const cos = ((kx - px) * (nx - kx) + (ky - py) * (ny - ky)) / (la * lb)
    if (cos > KNOT_STRAIGHT) continue
    const ra = Math.min(r, la * KNOT_SHARE) / la
    const rb = Math.min(r, lb * KNOT_SHARE) / lb
    curves.push({ ax: kx - (kx - px) * ra, ay: ky - (ky - py) * ra, kx, ky, bx: kx + (nx - kx) * rb, by: ky + (ny - ky) * rb })
  }
  knotCurves.set(p.id, curves)
  return curves
}
//
// A rounding curve's Y at X (its parameter solved from X: the curve runs
// left to right).
//
function curveY(c, x) {
  const a = c.ax - 2 * c.kx + c.bx
  const b = 2 * (c.kx - c.ax)
  const k = c.ax - x
  const t = Math.abs(a) < KNOT_EPS ? -k / b : (-b + Math.sqrt(Math.max(0, b * b - 4 * a * k))) / (2 * a)
  const u = 1 - t
  return u * u * c.ay + 2 * u * t * c.ky + t * t * c.by
}
function segmentsOf(knots) {
  return knots.slice(1).map((k, i) => ({ x1: knots[i][0], y1: knots[i][1], x2: k[0], y2: k[1] }))
}
//
// Whether a point lies in a hollow's oval grown by a margin (asked many
// times a frame: nothing is allocated).
//
function isInOval(h, x, y, margin) {
  const hx = (x - h.x) / (h.rx + margin)
  const hy = (y - h.y) / (h.ry + margin)
  return hx * hx + hy * hy < 1
}
//
// [x, y] knots as drawn, their Y's moved down as the slabs over them grew
// (grownY).
//
function grownKnots(knots) {
  return knots.map(([x, y]) => [x, grownY(y)])
}
