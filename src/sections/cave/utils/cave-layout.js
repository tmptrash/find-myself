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
// Past the stakes at its right end its floor stops short of the wall: a hole down into a low
// way back to the left through the soil under it (CRAWL), out into the last hall (the den: see DEN_FLOOR).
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
export const WORLD_H = 3750
//
// Invisible wall bodies along both edges; the painted earth is wider and
// ragged, so the hero can tuck slightly into its broken outline.
//
export const WALL_COLLIDE_W = 56
//
// Ceiling over the hall and the chamber, a thin band of soil under the
// top of the world: an uneven base line (x, Y knots, eased between them) —
// low over the entry alcove, over the lake up into hollows and down in
// lobes of uneven width and depth, no two alike, one of them a long tooth
// of soil a seep runs down to the tip of (CEILING_TOOTH_X) — nowhere so
// high that the view shows empty dark over the lake (the camera comes down
// to show its bed), nor so low that the hero hits it leaping over the
// water; a shallow dip where the hall ends over the tongue's root (high
// enough over the stalk-eye standing there for it to rise to its full
// height with room over it) — shaped like a platform's underside
// (cave-platform.js): broad lobes and fine ones, and soil bulging down
// here and there.
//
const CEILING_TOOTH_X = 1734
const CEILING_KNOTS = [
  [-60, 520], [120, 530], [215, 552], [300, 560], [385, 546], [445, 508], [520, 468], [615, 442], [700, 418], [775, 440], [840, 492], [905, 518], [960, 508],
  [1030, 456], [1120, 424], [1205, 436], [1270, 486], [1325, 494], [1390, 452], [1470, 426], [1545, 446], [1596, 482], [1638, 506], [1688, 544],
  [CEILING_TOOTH_X, 572], [1782, 550], [1836, 504], [1900, 476], [1975, 436], [2050, 448], [2120, 488], [2175, 474], [2255, 432], [2350, 438],
  [2440, 424], [2540, 390], [2680, 350], [2900, 320], [3200, 300], [3500, 310], [3800, 320], [4100, 340], [4300, 370], [WORLD_W + 60, 380]
].map(([x, y]) => ({ x, y }))
//
// The roots' hole through the ceiling the hero dropped through (the
// forest's root tunnel ends here, its lower lip at ENTRY_Y); he starts
// standing on the ledge right under it (START_PLATFORM). It is no plumb
// cut: its middle wanders to and fro on its way down (ENTRY_WAY: world Y,
// px off ENTRY_X; eased between), each side is broken rock of its own
// (kinks as a wall's, ENTRY_JAG times as deep; waves of ENTRY_WAVE_AMP px
// and finer ones of ENTRY_FINE_AMP), and at the bottom it opens out into
// the hall in a curve, no corner: over the last ENTRY_FLARE.up px each side
// bends away by ENTRY_FLARE.left / .right px (entryLip: where it meets the
// ceiling's underside).
//
export const ENTRY_X = 300
export const ENTRY_HALF_W = 46
export const ENTRY_Y = 550
export const HALL_FLOOR_ID = 'hallFloor'
export const START_PLATFORM = HALL_FLOOR_ID
const ENTRY_WAVE_STRETCH = 0.5
const ENTRY_WAVE_AMP = 9
const ENTRY_FINE_STRETCH = 0.3
const ENTRY_FINE_AMP = 3
const ENTRY_SEED = 4.4
const ENTRY_FINE_SEED = 7.9
const ENTRY_JAG = 0.9
const ENTRY_WAY = [[0, 10], [90, -16], [170, -24], [250, 4], [330, 22], [410, 12], [480, -4], [560, 0]]
const ENTRY_FLARE = { up: 120, left: 52, right: 96 }
//
// The lake in the hall's floor. Its shores go in as a sea's do: the land
// comes down to the water in low humps, runs on under it as a shallow the
// hero wades in, and only then falls off, by uneven steps, into the deep —
// the same from the left (the waterline at BANK_TIP_X) and, by its own
// steps, from the right (BANK_TIP_X2). The bed between them is
// nearly even, a wide bowl with low swells in it (LAKE_BED), the deepest
// some 245 px under the surface, the soil under it thick. LAKE_X1 and
// LAKE_X2 bound the open water for what must keep clear of it; what stands
// in the water is asked for LAKE_SHORE px past them too (isInLake: the
// soil comes up out of it unevenly there). The hero walks on all along
// its bed, down into the deep.
//
export const LAKE_SURFACE_Y = 860
export const LAKE_X1 = 904
export const LAKE_X2 = 2090
export const BANK_TIP_X = 915
export const BANK_TIP_X2 = 2080
const LAKE_SHORE = 60
const LEFT_BANK = [[0, 780], [150, 777], [240, 781], [345, 783], [405, 778], [450, 790], [500, 807], [548, 803], [600, 812], [652, 824], [705, 812], [765, 805], [815, 818], [862, 841]]
const LAKE_BED = [[BANK_TIP_X, LAKE_SURFACE_Y + 1], [962, 880], [1004, 891], [1040, 907], [1080, 932], [1114, 949], [1152, 976], [1196, 1000], [1240, 1031], [1290, 1050], [1344, 1062], [1400, 1083], [1452, 1080], [1508, 1093], [1566, 1106], [1622, 1097], [1676, 1089], [1730, 1092], [1782, 1070], [1830, 1044], [1872, 1026], [1916, 994], [1958, 970], [1996, 940], [2030, 914], [2058, 887], [BANK_TIP_X2, LAKE_SURFACE_Y + 1]]
const RIGHT_BANK = [[2112, 838], [2152, 826], [2192, 802], [2236, 798], [2282, 780]]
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
// `drop` (from x1 to x2 its top falls to the right by a face nobody stands on: off its lip one falls,
// from its foot one only jumps up: cave-ground.js),
// `buried` (left of this X its top lies inside the mass next to it: no edge is laid along it),
// `closeFeet` (a stretch from x1 to x2 where the hero's feet keep close to
// steep soil: cave-ground.js), `roughFace` (an upright face of it broken into
// ribs: see PRONG_FACE). A float is `w` px wide, centred on `x`, the middle of
// its top at `y`, cut from piece `piece` of platforms.png. Platforms are
// painted in this order (a later one over an earlier one: the tongue over
// the prong's root in its mass, the corridor slab over the depths' floor's
// right end).
// The land by the lake stands BANK_Y high; the left bank runs on into the left wall,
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
// Short of its tip the tongue's top steps down (SHELF) onto a shelf, by a face the hero jumps back
// up (he rises some 97 px): three woodlice crawl about there under it among dry flowers (LOUSE_PENS,
// DRY_FLOWERS); past them a blind newt lives (NEWT_PENS), its small burrow (SHELF_BURROW_X) in the
// belly the underside hangs down there in; from it the shelf swells a little and sinks to the tip.
//
const TONGUE_TIP_X = 3780
const TONGUE_TOP = [[2330, 772], [2470, 724], [2620, 650], [2760, 590], [2860, 560], [2930, 547], [2984, 545], [3001, 550], [3010, 561], [3015, 578], [3019, 595], [3027, 609], [3038, 618], [3056, 623], [3104, 626], [3180, 621], [3270, 625], [3350, 616], [3440, 620], [3520, 613], [3590, 617], [3650, 612], [3692, 607], [3720, 602], [3750, 606], [TONGUE_TIP_X, 612]]
export const SHELF = { x1: 3040, x2: TONGUE_TIP_X }
const SHELF_DROP = { x1: 2998, x2: 3060 }
export const SHELF_BURROW_X = 3672
const TONGUE_UNDER = [[2260, 1560], [2360, 1520], [2460, 1400], [2560, 1240], [2640, 1136], [2672, 1112], [2682, 1102], [2687, 1066], [2694, 985], [2700, 940], [2714, 880], [2722, 838], [2748, 796], [2795, 774], [2870, 762], [2945, 742], [3040, 748], [3110, 726], [3205, 742], [3290, 718], [3350, 734], [3430, 724], [3500, 744], [3560, 770], [3630, 778], [3694, 758], [3740, 728], [TONGUE_TIP_X, 708]]
const PRONG = { x1: 2600, x2: 2900, top: 1062, rootBottom: 1212, end: { round: 24, lean: 4, bow: 10, share: 1 }, clip: { from: 2865, along: 17 } }
const PRONG_TOP = [[PRONG.x1, 1026], [2682, 1026], [2694, 1031], [2704, 1041], [2716, 1046], [2734, 1054], [2756, 1056], [2790, 1058], [2850, 1061], [PRONG.x2, 1066]]
const PRONG_BOTTOM = [[PRONG.x1, PRONG.rootBottom], [2650, 1206], [2690, 1194], [2725, 1179], [2762, 1167], [2800, 1159], [2838, 1153], [2870, 1150], [2894, 1149], [PRONG.x2, 1150]]
const TONGUE_END = { round: 26, lean: 6, bow: 10, share: 1 }
const TONGUE_TIP_CLIP = { from: 3738, along: 17 }
const PRONG_JOIN_PAD = 6
//
// The wall over the prong is no straight cut: its face, between y1 and y2
// (looked for left of x2, no farther than x1), is broken in by up to
// `deep` px — ribs and small shelves of uneven height (cave-platform.js
// roughen). Its outermost points stay where they are: the hero comes up
// against those. At its foot the prong's top rises to it as a heap of what
// fell off it (PRONG_TOP): no square corner between the two.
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
// The corridor's floor (world Y's): its free left end is a low lip turned up a little — the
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
// it: one long even climb by low ledges — short shelves and risers, no two
// alike —, onto a nearly straight top rising a little to the crest
// (PASSAGE_CREST_X), a burrow's mouth at either end of it — its left edge
// (RIDGE_X, LOUSE_RIDGES' second) is where no woodlouse of the chamber's pen
// rolls off down the ledges —, then down into the long dip of the muddy pool (its
// bed dug under the line, its water standing at that line: POCKET_POOL)
// and up out of it, curving into the right wall (wallFillet lifts it there,
// over these knots). No riser is steeper than the hero walks up without
// jumping (the sides of soil stop him only from about 61 degrees).
//
export const GUARD_EYE_X = 2925
const PASSAGE_CREST_X = 3790
const RIDGE_X = 3584
const PASSAGE_TOP = [[0, 1872], [180, 1868], [300, 1850], [312, 1856], [326, 1867], [342, 1876], [356, 1872], [372, 1856], [390, 1832], [406, 1814], [420, 1808], [434, 1812], [452, 1832], [472, 1854], [494, 1869], [640, 1868], [860, 1872], [1080, 1878], [1300, 1870], [1500, 1876], [1660, 1866], [1740, 1830], [1800, 1816], [1860, 1830], [1940, 1868], [2060, 1828], [2160, 1790], [2250, 1758], [2340, 1720], [2430, 1686], [2520, 1647], [2600, 1615], [2680, 1579], [2750, 1549], [2810, 1521], [2860, 1496], [2895, 1479], [GUARD_EYE_X, 1462], [2942, 1461], [2968, 1454], [2998, 1443], [3026, 1424], [3056, 1405], [3090, 1394], [3126, 1380], [3158, 1358], [3188, 1339], [3224, 1328], [3262, 1310], [3294, 1287], [3326, 1269], [3362, 1258], [3398, 1239], [3428, 1217], [3458, 1199], [3492, 1181], [3520, 1155], [3546, 1133], [3568, 1120], [RIDGE_X, 1115], [3606, 1117], [3632, 1116], [3664, 1111], [3700, 1108], [3734, 1101], [3764, 1094], [PASSAGE_CREST_X, 1086], [3815, 1088], [3840, 1106], [3860, 1132], [3882, 1168], [3904, 1191], [3930, 1204], [3954, 1228], [3978, 1246], [4004, 1249], [4036, 1236], [4072, 1222], [4104, 1228], [4134, 1240], [4152, 1232], [4170, 1208], [4186, 1192], [4206, 1178], [4224, 1148], [4240, 1120], [4258, 1090], [4280, 1064], [4304, 1050], [WORLD_W, 1046]]
const GLOW_RIDGE_X = 1666
//
// The crests of the mounds no woodlouse gets over on its own — only shoved
// by the hero (cave-woodlouse.js), going the way `way` (-1: to the left): at
// the corridor's left end, at the chamber's shelf's left end (their knots
// above) and on the glowing pool's left bank (DEPTHS_TOP).
//
export const LOUSE_RIDGES = [{ on: 'passage', x: 420, way: -1 }, { on: 'passage', x: RIDGE_X, way: -1 }, { on: 'depths', x: GLOW_RIDGE_X, way: 1 }]
//
// The basin holds water (cave-pool.js): its surface at `level` — under
// the crest's top, so it never spills over — from where the basin's floor
// first dips under it (looked for from `from`, the crest's top) on to where
// the rising floor comes out of it (x2 is the wall's face), too deep and
// long to be crossed along its bed (POOL_DEEP of cave-level.js); x1 is where its basin is held to begin (what grows, walks and
// lands by it keeps to that).
//
export const POCKET_POOL = { key: 'cave0-pool', on: 'passage', x1: 3835, x2: WORLD_W - WALL_COLLIDE_W, level: 1132, from: PASSAGE_CREST_X }
//
// Its floor lies POOL_DEEPEST px under its level at the most. The
// grasshoppers and the flies live from JUMPER_ABOVE_POOL px over its
// level down (JUMPER_TOP: a little under the lake's surface, so none ever
// lives over the lake).
//
const POOL_DEEPEST = 190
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
// curve) — its face the far side of the hole at the depths' right end
// (from DEPTHS_LIP, where their floor ends, to a little right of
// DEPTHS_END); from SLAB_IN_WALL_Y down it lies in the right wall's soil (no ragged
// underside of the slab is laid there: no seam through that soil).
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
const DEPTHS_LIP = 4150
const SLAB_IN_WALL_Y = 2840
const DEPTHS_WALL_WIDE = 100
const DEPTHS_WALL_UP = 300
const DEPTHS_MEET_Y = 2650
//
// Past the pit and a low rise the depths run on to the right under the
// chamber's soil: the glowing pool's basin (GLOW_POOL), a low passage (8:
// the slab's underside dipping over it) and a tall hall (9) — its floor
// sunk STAKES_DEEP-odd px under the passage's, set with stakes nearly from wall
// to wall (STAKES), small rocks hanging over them from the passage's end
// across to the hole by the far wall (PIT_ROCKS: each a hop from the last) — closed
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
const DEPTHS_SLOPE = [[0, 1880], [200, 1884], [230, 1924], [245, 1945], [265, 1971], [290, 2004], [310, 2019], [335, 2023], [355, 2023], [375, 2038], [400, 2043], [420, 2057], [445, 2077], [465, 2092], [485, 2095], [510, 2104], [530, 2124], [555, 2149], [575, 2161], [595, 2160], [620, 2177], [640, 2172], [665, 2166], [685, 2174], [705, 2194], [730, 2219], [750, 2237], [775, 2252], [795, 2269], [815, 2270], [840, 2277], [860, 2297], [885, 2314], [905, 2316], [925, 2314], [950, 2331], [970, 2346], [995, 2370], [1010, 2383], [1030, 2388], [1052, 2391], [1068, 2403], [1090, 2425], [1112, 2447], [1132, 2466], [1150, 2483], [1170, 2493], [1195, 2500], [1220, 2500], [1242, 2505], [1262, 2516], [1282, 2532], [1300, 2549], [1316, 2562], [1330, 2569]]
const DEPTHS_FLOOR_Y = 2566
//
// The depths' floor (world Y's): from the slope's foot, where the woodlice
// live (5) — over it, on a shelf of the slope, the stalk-eye (PIT x; its
// root crosses the burrow by gnawX, where they gnaw it), and
// at the foot the mouth of the burrow going back in under it (6: painted,
// hole0.png mirrored — its mouth at PIT mouth, see cave-burrow.js
// ARTS.PIT) —, lightly rolling on to a mound of soil on the glowing pool's
// left bank (GLOW_RIDGE_X: LOUSE_RIDGES' third, some 40 px over the floor), so
// no woodlouse rolls into it on its own, and from there down into its basin
// (GLOW_POOL: an uneven bowl, a shelf by its left bank, a hump on its bed),
// along the passage (8) and down
// a slope of scree into the stakes' hall (9), across its sunken floor to
// a heap of scree, off which the hole by the slab's face goes down (DEPTHS_LIP).
//
export const PIT = { on: 'depths', x1: 1120, x: 1032, gnawX: 1190, mouth: 1358, x2: 1420 }
//
// The depths' right wall (the corridor slab's face there): its face lies
// between x1 and x2 at any height a body over the depths' floor stands at
// (from y1 down: DEPTHS_WALL_UP px over where the floor meets it) — a
// wall the hero is kept off (cave-level.js keepOffWalls).
//
export const DEPTHS_WALL = { x1: DEPTHS_END, x2: DEPTHS_END + DEPTHS_WALL_WIDE, y1: DEPTHS_MEET_Y - DEPTHS_WALL_UP, on: 'passage' }
const DEPTHS_TOP = [...DEPTHS_SLOPE, [PIT.mouth, 2570], [1412, 2574], [1470, 2571], [1560, 2568], [1590, 2566], [1608, 2559], [1624, 2547], [1638, 2537], [1652, 2530], [GLOW_RIDGE_X, 2528], [1680, 2533], [1692, 2543], [1706, 2553], [1718, 2567], [1732, 2583], [1742, 2600], [1756, 2619], [1766, 2631], [1774, 2636], [1799, 2638], [1812, 2652], [1832, 2669], [1854, 2673], [1876, 2660], [1900, 2664], [1922, 2651], [1935, 2637], [1950, 2632], [1960, 2610], [1976, 2588], [1998, 2574], [2030, 2577], [2078, 2569], [2190, 2563], [2270, 2570], [2352, 2560], [2440, 2566], [2530, 2577], [2610, 2571], [2676, 2575], [2740, 2570], [2860, 2564], [2900, 2562], [3020, 2554], [3120, 2562], [3172, 2570], [3215, 2620], [3262, 2675], [3304, 2710], [3500, 2720], [3740, 2714], [3990, 2722], [4056, 2716], [4084, 2698], [4108, 2682], [4128, 2676], [DEPTHS_LIP, 2680]]
//
// The glowing pool in the depths' floor right of the slope's foot: its
// surface at `y`, its water where the bowl's soil lies under it (round
// `x`, from bank to bank: cave-glow-pool.js) — x1 and x2 where its banks
// come up out of it. A foot of the hero in it scares him — he walks its
// bed trembling — and kept in it he breaks into his fireflies (he comes
// back on the left bank at backX). Its bed lies 90 px
// under its surface at the most. A woodlouse rolled into it runs out of
// it at once by its nearer bank (`out` px past it: cave-woodlouse.js) —
// by its left one into `keepL`, over the mound there; one out by its right bank (or shoved on
// out of it there by a row of balls pushed through it) keeps to that side
// from then on (`keep`: one rolled on among the stakes crawls back there).
// All that while it is red: once the depths' stalk-eye is dead it clears
// into ordinary water that harms none (cave-level.js clearPool).
//
export const GLOW_POOL = { on: PIT.on, x: 1862, x1: 1758, x2: 1954, y: 2626, backX: 1610, out: 60, keepL: { x1: 1460, x2: 1640 }, keep: { x1: 2680, x2: 2860 } }
//
// The root the depths' red stalk-eye puts up over that pool
// (cave-pool-root.js): off its own buried root at x `fork`, up
// through the soil of the right bank by `under` ([dx from x, px under the
// ground] knots) to come out of the ground at x, and on through the air by
// `arch` ([dx from x, px over the ground] knots) to its tip over the
// water — high enough there for the hero to pass under it on the pool's
// bed. The red drops fall from that tip.
//
export const POOL_ROOT = { key: 'cave0-pool-root', on: PIT.on, seed: 9573, fork: { x: 1996 }, x: 1978, under: [[7, 20]], arch: [[1, 22], [-13, 46], [-18, 74], [-44, 86], [-62, 103], [-88, 98], [-108, 104], [-121, 93], [-127, 78]] }
//
// No stone, pebble or rock lies on the depths' floor within this many px of
// the glowing pool's water either side (cave-platform.js, cave-soil-detail.js):
// the red water lies between bare banks.
//
export const GLOW_POOL_STONE_CLEAR = 120
//
// The stakes on the hall's sunken floor (cave-stakes.js): from x1 to x2,
// under the rocks; killed on them the hero comes back at
// `backX`, on the passage's floor before their hall.
//
export const STAKES = { on: PIT.on, x1: 3322, x2: 4062, backX: 3110 }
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
// The same small bare rock over the muddy pool's left part: the hero leaps down onto it off the tongue's tip.
//
const POOL_PERCH = { x: 3932, y: 782 }
//
// The rocks hanging over the stakes (9): from the passage's end across to
// the far wall, each within a hop of the last (no more than 95 px between
// their ends, no more than 50 px up from one to the next), none at the
// height of its neighbours (all the perch's own rock, the one piece of
// its sheet the compact pictures keep: scripts/compact-assets.js).
// Mud drips onto each off a root over it (ROCK_ROOTS): bare of moss and
// plants (`bare`), coated in mud (`muddy`), and slippery (cave-slip.js).
//
const PIT_ROCKS = [
  { id: 'pitRock0', x: 3292, y: 2546, w: 84, piece: 'float3', kind: K.FLOAT, seed: 71, bare: true, muddy: true },
  { id: 'pitRock1', x: 3452, y: 2498, w: 72, piece: 'float3', kind: K.FLOAT, seed: 72, bare: true, muddy: true },
  { id: 'pitRock2', x: 3612, y: 2458, w: 66, piece: 'float3', kind: K.FLOAT, seed: 73, bare: true, muddy: true },
  { id: 'pitRock3', x: 3772, y: 2508, w: 72, piece: 'float3', kind: K.FLOAT, seed: 74, bare: true, muddy: true },
  { id: 'pitRock4', x: 3932, y: 2470, w: 64, piece: 'float3', kind: K.FLOAT, seed: 75, bare: true, muddy: true },
  { id: 'pitRock5', x: 4094, y: 2528, w: 84, piece: 'float3', kind: K.FLOAT, seed: 76, bare: true, muddy: true }
]
//
// The roots the eyes' root system lets down over those rocks, one a rock
// (`rock`), out of the ceiling of their hall (cave-pool-root.js, `hangs`:
// as POOL_ROOT, but turned over — `under`: px over the ceiling's underside,
// `arch`: px down under it). Each comes off the system's line in the soil over
// that ceiling, from the left and from the right in turn, no two as long;
// drops of mud fall from its tip onto its rock.
//
export const ROCK_ROOTS = [
  { key: 'cave0-rock-root-0', rock: 'pitRock0', on: 'passage', hangs: true, seed: 9601, fork: { x: 3236, y: 2002 }, x: 3306, under: [[-38, 96], [-12, 50], [4, 20]], arch: [[0, 16], [-7, 40], [2, 66], [-6, 92], [-16, 112], [-12, 128]] },
  { key: 'cave0-rock-root-1', rock: 'pitRock1', on: 'passage', hangs: true, seed: 9607, fork: { x: 3500, y: 1998 }, x: 3440, under: [[44, 70], [14, 40], [-4, 16]], arch: [[2, 14], [10, 34], [4, 58], [14, 78], [12, 94]] },
  { key: 'cave0-rock-root-2', rock: 'pitRock2', on: 'passage', hangs: true, seed: 9613, fork: { x: 3560, y: 1992 }, x: 3622, under: [[-38, 60], [-8, 34], [6, 14]], arch: [[0, 18], [-10, 42], [-4, 70], [-14, 96], [-10, 118], [-16, 138]] },
  { key: 'cave0-rock-root-3', rock: 'pitRock3', on: 'passage', hangs: true, seed: 9619, fork: { x: 3836, y: 1967 }, x: 3764, under: [[52, 92], [16, 54], [-2, 20]], arch: [[-3, 16], [8, 38], [2, 60], [10, 76]] },
  { key: 'cave0-rock-root-4', rock: 'pitRock4', on: 'passage', hangs: true, seed: 9623, fork: { x: 3862, y: 1972 }, x: 3922, under: [[-36, 74], [-6, 42], [6, 16]], arch: [[0, 16], [8, 40], [0, 66], [10, 92], [6, 110]] },
  { key: 'cave0-rock-root-5', rock: 'pitRock5', on: 'passage', hangs: true, seed: 9629, fork: { x: 4206, y: 2038 }, x: 4134, under: [[42, 74], [10, 42], [-4, 16]], arch: [[-3, 16], [-14, 38], [-10, 62], [-20, 84], [-17, 100]] }
]
//
// A thorn shooter hanging from the soil over those rocks, by the hall's
// right end, its root going up through the soil (`way`): it shoots only
// at the hero (cave-hang-shooter.js).
//
export const HANG_SHOOTER = { on: 'passage', x: 4010, scale: 0.6, seed: 4263, way: [{ x: 4016, y: 2000 }, { x: 3976, y: 1910 }, { x: 4022, y: 1810 }, { x: 3990, y: 1710 }, { x: 4050, y: 1610 }] }
//
// The last hall (the den), under the depths. Off the depths' right end the
// hero drops through a hole onto CRAWL: a low way (its floor one slab, the hall's ceiling its underside,
// the depths' own underside, DEPTHS_UNDER, its ceiling) back to the left through
// all of the soil over the hall, broken in two by a pit (CRAWL_PIT: down through it onto RAMP; the hero jumps
// over it) — the woodlice come onto its right part by a tunnel in the wall there (cave-burrow.js) and live
// on it (LOUSE_PENS). Its left piece (CRAWL_TIP) ends free over a slope of broken soil, DEN_TOP's left end: right
// of it he has the choice of the way up — a hop across onto RAMP — or on down the slope, under it, to
// the hall's floor (DEN_FLOOR); off the slope's crest he jumps back up onto CRAWL_TIP. Left of the slope all is solid soil.
// RAMP: a long shelf, level at first (two woodlice live there), then falling away as a slope into a
// cup and curling up out of it to a lip over the lake: what rolls down it flies off that lip across.
// The floor, from the slope's foot (DEN_FOOT_X) to the right wall: a muddy pool (DEN_MUD), a
// bank, a lake of the same mud too deep to wade (DEN_LAKE), and the far bank with a newt's burrow (DEN_BURROW_X) and
// a stalk-eye standing over the way down out of the cave (DEN_EYE_X, DEN_HOLE).
//
export const DEN_FLOOR = 'den'
export const DEN_EYE_X = 3930
export const DEN_BURROW_X = 3700
export const DEN_MUD = { key: 'cave0-den-mud', on: DEN_FLOOR, from: 2300, x1: 2336, x2: 2650, level: 3601 }
export const DEN_LAKE = { key: 'cave0-den-lake', on: DEN_FLOOR, from: 2944, x1: 2962, x2: 3452, level: 3594 }
export const RAMP = { id: 'ramp', x1: 1806, x2: 3124, slopeX: 2492, cupX: 2920 }
const CRAWL_PIT = { x1: 2012, x2: 2104 }
export const CRAWL_TIP = { id: 'crawlTip', x1: 1660, x2: CRAWL_PIT.x1 }
export const CRAWL = { id: 'crawl', x1: CRAWL_PIT.x2 }
export const CRAWL_TUNNEL_X = 4240
//
// Where the small root that holds the big one up (cave-den-root.js) grows out of the ramp's lip: how
// deep in its soil it begins, and where a woodlouse stands to gnaw it (`stand` px either side).
//
export const DEN_ROOT = { x: 3072, deep: 3282, stand: 22 }
//
// The way down out of the cave under the stalk-eye, once that is torn out (cave-den-hole.js): the hero falls in
// `half` px either side of its middle.
//
export const DEN_HOLE = { on: DEN_FLOOR, x: DEN_EYE_X, half: 33, bare: 80 }
const DEN_FOOT_X = 2220
//
// Where its air begins: right of all the solid soil.
//
export const DEN_X1 = 1340
//
// The new hall's left wall: the depths' underside come down to the crest of the slope, its face between x1
// and x2 for a body lower than y1; left of it that floor's top lies buried in the soil (`buried`). The floor
// sweeps up into the wall's face, steeper and steeper: they meet in no corner.
//
export const DEN_WALL = { x1: 1290, x2: 1400, y1: 2790, on: 'depths' }
//
// Whose middle is lower than this is on the way into it or in it.
//
export const DEN_FROM_Y = 2780
//
// The roots the eyes' root system puts up over the muddy waters, as
// POOL_ROOT (`fork`: near where in the system each comes off), no two alike: over the upper
// pool out of the cave's right wall a long thin one with a beard of rootlets, over the last hall's off its left bank a
// short thick gnarled one, bare, bent back at its tip, over its lake off the right one a tall one parted into
// `arms` (each from the `at`th point of its arch). `bark`: what is its own of cave-pool-root.js BARK. Drops
// of the pool's own mud fall from their tips onto its water (`level`).
//
export const MUD_ROOTS = [
  { key: 'cave0-mud-root', on: POCKET_POOL.on, level: POCKET_POOL.level, seed: 9581, fork: { x: 4215, y: 1700 }, x: 4262, under: [[4, 490], [44, 380], [70, 275], [78, 170], [62, 80], [28, 30]], arch: [[-3, 18], [-18, 40], [-24, 64], [-50, 78], [-70, 93], [-97, 88], [-124, 92], [-145, 80], [-156, 56]], bark: { hanging: { from: 10, gap: 7, odds: [0, 0.3], reach: 0.85, droop: 1.6 } } },
  { key: 'cave0-den-mud-root', on: DEN_FLOOR, level: DEN_MUD.level, seed: 9587, fork: { x: 2262, y: 3680 }, x: 2294, under: [[-20, 58], [-6, 24]], arch: [[10, 14], [12, 34], [-4, 50], [-8, 70], [10, 86], [36, 84], [58, 94], [86, 98], [110, 88], [122, 68], [114, 50], [101, 42]], bark: { w: [10, 10, 3], thick: 0.85, hanging: { from: 60, gap: 90, odds: [0, 0], reach: 0.3, droop: 0.4 } } },
  { key: 'cave0-den-lake-root', on: DEN_FLOOR, level: DEN_LAKE.level, seed: 9593, fork: { x: 3530, y: 3722 }, x: 3482, under: [[34, 96], [12, 58], [6, 24]], arch: [[2, 20], [-5, 48], [2, 78], [-8, 106], [-28, 130], [-56, 141], [-84, 134], [-106, 114], [-118, 90], [-115, 66]], arms: [{ at: 2, pts: [[18, 98], [26, 122], [46, 139], [68, 136], [82, 116], [84, 96]] }, { at: 4, pts: [[-24, 152], [-36, 170], [-58, 176], [-74, 166]] }], bark: { w: [8, 7.5, 2.4], hanging: { from: 30, gap: 40, odds: [0, 0.4], reach: 0.5, droop: 0.7 } } }
]
const DEN_END = { round: 14, lean: 6, bow: 9, share: 0.8 }
const DEN_CLIP_ALONG = 15
const DEPTHS_END_CLIP = 110
const RAMP_LIP_CLIP = 112
const RAMP_END_CLIP = 60
const CRAWL_LIP_CLIP = 44
const DEPTHS_UNDER = [[0, 3080], [1230, 3080], [1296, 3052], [1318, 2996], [1346, 2936], [1358, 2880], [1384, 2822], [1420, 2778], [1480, 2742], [1560, 2728], [1650, 2736], [1740, 2744], [1840, 2750], [1960, 2742], [2060, 2716], [2170, 2694], [2290, 2706], [2400, 2690], [2540, 2712], [2680, 2700], [2810, 2716], [2950, 2708], [3060, 2726], [3150, 2752], [3240, 2788], [3330, 2816], [3460, 2806], [3600, 2826], [3750, 2812], [3880, 2822], [4000, 2806], [4090, 2792], [DEPTHS_LIP, 2766]]
const CRAWL_TIP_TOP = [[CRAWL_TIP.x1, 2894], [1730, 2888], [1800, 2896], [1920, 2902], [CRAWL_TIP.x2, 2895]]
const CRAWL_TIP_UNDER = [[CRAWL_TIP.x1, 2972], [1760, 2992], [1880, 3006], [1950, 2992], [CRAWL_TIP.x2, 2970]]
const CRAWL_TOP = [[CRAWL.x1, 2890], [2180, 2880], [2300, 2888], [2440, 2882], [2580, 2898], [2720, 2892], [2860, 2908], [3000, 2914], [3110, 2932], [3220, 2962], [3370, 2982], [3540, 2974], [3720, 2986], [3900, 2978], [4060, 2990], [4180, 2984], [WORLD_W, 2966]]
const CRAWL_UNDER = [[CRAWL.x1, 2962], [2160, 2984], [2320, 3002], [2460, 2988], [2600, 3012], [2780, 3004], [2930, 3022], [3060, 3034], [3180, 3068], [3320, 3092], [3500, 3080], [3680, 3104], [3850, 3088], [4020, 3108], [4180, 3096], [WORLD_W, 3112]]
const RAMP_TOP = [[RAMP.x1, 3126], [1846, 3118], [1910, 3114], [2000, 3121], [2110, 3116], [2230, 3123], [2340, 3117], [2430, 3113], [2492, 3120], [2536, 3136], [2590, 3162], [2640, 3190], [2700, 3216], [2750, 3246], [2800, 3270], [2846, 3292], [2890, 3303], [2946, 3306], [2992, 3300], [3030, 3286], [3064, 3266], [3096, 3245], [RAMP.x2, 3228]]
const RAMP_UNDER = [[RAMP.x1, 3176], [1860, 3204], [1990, 3214], [2140, 3206], [2290, 3222], [2420, 3214], [2520, 3232], [2610, 3272], [2700, 3318], [2790, 3356], [2870, 3376], [2950, 3378], [3014, 3362], [3070, 3330], [RAMP.x2, 3288]]
const DEN_TOP = [[0, 2846], [1330, 2846], [1346, 2862], [1353, 2882], [1361, 2900], [1375, 2915], [1396, 2927], [1424, 2934], [1470, 2938], [1516, 2931], [1548, 2936], [1572, 2952], [1590, 2978], [1604, 3008], [1624, 3036], [1648, 3066], [1672, 3096], [1694, 3118], [1716, 3134], [1736, 3168], [1752, 3202], [1780, 3224], [1802, 3252], [1824, 3286], [1852, 3302], [1880, 3328], [1902, 3362], [1932, 3382], [1964, 3406], [1988, 3438], [2018, 3454], [2050, 3480], [2076, 3512], [2110, 3530], [2150, 3548], [DEN_FOOT_X, 3574], [2290, 3580], [2322, 3584], [2346, 3604], [2374, 3630], [2406, 3650], [2440, 3656], [2486, 3658], [2524, 3652], [2556, 3630], [2582, 3604], [2608, 3584], [2650, 3576], [2740, 3580], [2840, 3574], [2914, 3578], [2944, 3586], [2966, 3604], [2990, 3632], [3022, 3654], [3060, 3676], [3110, 3690], [3170, 3696], [3240, 3700], [3300, 3692], [3344, 3672], [3380, 3646], [3408, 3620], [3436, 3600], [3462, 3582], [3510, 3576], [3600, 3580], [DEN_BURROW_X, 3574], [3800, 3578], [DEN_EYE_X, 3572], [4040, 3577], [4160, 3572], [4260, 3576], [WORLD_W, 3570]]
//
// What of the new hall's soil grows its own plants, by a lot of its own (cave-plants.js): the lot of all
// the rest is drawn as it was before the hall was dug.
//
export const DEN_GROUNDS = [DEN_FLOOR, RAMP.id, CRAWL_TIP.id, CRAWL.id]
export const DEN_WATERS = [DEN_MUD, DEN_LAKE]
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
    top: [...LEFT_BANK, ...LAKE_BED, ...RIGHT_BANK, ...TONGUE_TOP],
    bottom: [...HALL_UNDERSIDE, ...TONGUE_UNDER],
    edgeGap: { x1: PRONG.x1, x2: PRONG.x2, y1: PRONG.top - PRONG_JOIN_PAD, y2: PRONG.rootBottom + PRONG_JOIN_PAD },
    fadeUnder: { x1: PRONG.x1 + PRONG_FADE.x1, x2: PRONG.x1 + PRONG_FADE.x2, width: PRONG_FADE.width },
    end: TONGUE_END,
    topClip: TONGUE_TIP_CLIP,
    drop: SHELF_DROP,
    roughFace: PRONG_FACE,
    kind: K.LEDGE,
    seed: 31
  },
  {
    id: PIT.on,
    x1: 0,
    x2: DEPTHS_LIP,
    y: DEPTHS_FLOOR_Y,
    top: DEPTHS_TOP,
    bottom: DEPTHS_UNDER,
    end: DEN_END,
    topClip: { from: DEPTHS_LIP - DEPTHS_END_CLIP, along: DEN_CLIP_ALONG },
    kind: K.LEDGE,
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
    edgeGap: { x1: DEPTHS_END - JOIN_EDGE_PAD, x2: WORLD_W, y1: SLAB_IN_WALL_Y, y2: WORLD_H * 2 },
    kind: K.LEDGE,
    seed: 59
  },
  { id: 'perch', x: PERCH_X, y: PERCH_Y, w: 56, piece: 'float3', kind: K.FLOAT, seed: 64 },
  { id: 'poolPerch', ...POOL_PERCH, w: 56, piece: 'float3', kind: K.FLOAT, seed: 64, bare: true },
  ...PIT_ROCKS,
  {
    id: DEN_FLOOR,
    x1: 0,
    x2: WORLD_W,
    y: DEN_TOP[0][1],
    top: DEN_TOP,
    buried: DEN_X1,
    closeFeet: { x1: 0, x2: DEN_FOOT_X },
    kind: K.GROUND,
    seed: 83
  },
  {
    id: RAMP.id,
    x1: RAMP.x1,
    x2: RAMP.x2,
    y: RAMP_TOP[0][1],
    top: RAMP_TOP,
    bottom: RAMP_UNDER,
    end: DEN_END,
    topClip: [{ to: RAMP.x1 + RAMP_END_CLIP, along: DEN_CLIP_ALONG }, { from: RAMP.x2 - RAMP_LIP_CLIP, along: DEN_CLIP_ALONG }],
    kind: K.LEDGE,
    seed: 89
  },
  {
    id: CRAWL_TIP.id,
    x1: CRAWL_TIP.x1,
    x2: CRAWL_TIP.x2,
    y: CRAWL_TIP_TOP[0][1],
    top: CRAWL_TIP_TOP,
    bottom: CRAWL_TIP_UNDER,
    end: DEN_END,
    topClip: [{ to: CRAWL_TIP.x1 + CRAWL_LIP_CLIP, along: DEN_CLIP_ALONG }, { from: CRAWL_TIP.x2 - CRAWL_LIP_CLIP, along: DEN_CLIP_ALONG }],
    kind: K.LEDGE,
    seed: 101
  },
  {
    id: CRAWL.id,
    x1: CRAWL.x1,
    x2: WORLD_W,
    y: CRAWL_TOP[0][1],
    top: CRAWL_TOP,
    bottom: CRAWL_UNDER,
    end: DEN_END,
    topClip: { to: CRAWL.x1 + CRAWL_LIP_CLIP, along: DEN_CLIP_ALONG },
    kind: K.LEDGE,
    seed: 97
  }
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
// up the slope from the burrow there (`pit`: its own root goes down across
// that burrow and on to the red pool — the woodlice down in it gnaw
// it, and it withers: cave-stalk-roots.js, cave-pit-roots.js,
// cave-eco.js); the dormant lantern
// mushroom left of where the hero lands (`on` names the platform each
// stands on; `y` is its base line, the art's own top is cave-ground.js's).
//
// The last hall's far bank has the tallest of them (`den`), over the way
// down out of the cave: whatever comes to it it strangles; busy with that it lets the
// hero by.
//
const STALK_EYE_SCALE = 0.6
const DEN_EYE_SCALE = 0.72
export const STALK_EYES = [
  { x: GUARD_EYE_X, on: 'passage', scale: STALK_EYE_SCALE, seed: 4254, guard: 1, slug: true },
  { x: 2420, on: HALL_FLOOR_ID, scale: STALK_EYE_SCALE, seed: 4257, sleeps: true, gentle: true },
  { x: PIT.x, on: PIT.on, scale: STALK_EYE_SCALE, seed: 4259, pit: true },
  { x: DEN_EYE_X, on: DEN_FLOOR, scale: DEN_EYE_SCALE, seed: 4261, den: true }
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
// The dry flowers (cave-dry-flowers.js): flowers gone to straw,
// `tall` px high, leaning `lean` (-1: left, 1: right), each of one of the
// painted kinds (`look`: FLOWER; mirrored where it leans the other way) and no
// two of one shape: its stalk bowed `bow` px more to its lean at the top
// (under 0: straighter), its head `head` times as big, a second root arching out over
// the ground past its first one on the sides `outer` (none where another
// flower, a burrow's mouth or a worm's is by). Their roots are in the soil,
// where the woodlice come to gnaw them (cave-eco.js). Most stand along the
// corridor under the lake: two in the lice's pen at its left end, two
// between the thorn shooters, the rest on up the slope to the guard eye —
// clear of the earthworms' nets (WORM_XS) —, one on the chamber's shelf;
// three in the depths. No cluster of stones lies within DRY_FLOWER_CLEAR px
// of one (cave-platform.js): a woodlouse gnawing behind a stone was not seen.
//
export const FLOWER = { LANTERN: 'lantern', BELLS: 'bells', ROSETTE: 'rosette', FAN: 'fan', BUD: 'bud', HOOD: 'hood', CONE: 'cone', PODS: 'pods' }
export const DRY_FLOWERS = [
  { on: 'passage', x: 556, tall: 52, lean: 1, look: FLOWER.PODS, bow: -2, head: 0.95, outer: [-1], seed: 311 },
  { on: 'passage', x: 662, tall: 94, lean: -1, look: FLOWER.BELLS, bow: 3, head: 1.05, outer: [1], seed: 327 },
  { on: 'passage', x: 1190, tall: 102, lean: 1, look: FLOWER.HOOD, bow: 4, head: 1.05, outer: [-1, 1], seed: 331 },
  { on: 'passage', x: 1500, tall: 46, lean: -1, look: FLOWER.ROSETTE, bow: 0, head: 1, outer: [-1, 1], seed: 337 },
  { on: 'passage', x: 1925, tall: 84, lean: 1, look: FLOWER.FAN, bow: 0, head: 1, outer: [-1], seed: 343 },
  { on: 'passage', x: 2140, tall: 56, lean: -1, look: FLOWER.CONE, bow: -2, head: 0.9, outer: [-1, 1], seed: 349 },
  { on: 'passage', x: 2360, tall: 92, lean: -1, look: FLOWER.BUD, bow: 2, head: 1, outer: [1], seed: 359 },
  { on: 'passage', x: 2690, tall: 70, lean: 1, look: FLOWER.LANTERN, bow: 0, head: 1.05, outer: [-1], seed: 373 },
  { on: 'passage', x: 2800, tall: 36, lean: -1, look: FLOWER.ROSETTE, bow: 0, head: 0.95, outer: [1], seed: 379 },
  { on: 'passage', x: 3582, tall: 80, lean: -1, look: FLOWER.PODS, bow: 3, head: 1.1, outer: [-1], seed: 383 },
  { on: 'depths', x: 1560, tall: 90, lean: 1, look: FLOWER.CONE, bow: 4, head: 1.05, outer: [1], seed: 389 },
  { on: 'depths', x: 2780, tall: 62, lean: -1, look: FLOWER.BELLS, bow: -2, head: 0.95, outer: [-1, 1], seed: 397 },
  { on: HALL_FLOOR_ID, x: 3150, tall: 46, lean: 1, look: FLOWER.ROSETTE, bow: 0, head: 0.9, outer: [], seed: 409 },
  { on: HALL_FLOOR_ID, x: 3350, tall: 88, lean: -1, look: FLOWER.BELLS, bow: 3, head: 1, outer: [-1, 1], seed: 419 },
  { on: 'depths', x: 3120, tall: 98, lean: 1, look: FLOWER.LANTERN, bow: 2, head: 1.1, outer: [-1], seed: 401 }
]
export const DRY_FLOWER_CLEAR = 80
//
// The woodlice's pens (cave-eco.js): in each, `count` woodlice live,
// crawl to and fro along it and never go past its ends — nor up a wall.
// One by the corridor's left end, short of its first thorn shooter's reach, which always has them all
// (`isKept`, newcomers from no farther right than `from`: cave-eco.js) and is let be too; one between the two
// thorn shooters, HERD_CLEAR px short of either's foot, which let them be (`spared`: cave-level.js);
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
// The hall floor's pen is the shelf at the tongue's end, short of its newt's: its three never leave it, gnaw
// now and then at the roots of the flowers there, and are always made up for out of
// sight, never by one crawling in. No landing on the top over them scares them; one on the shelf
// itself throws those near him on their backs (`shaken`: after `air` s in the air already — he drops off
// the step —, within `reach` px of it, no more than `up` px over or under them).
//
const CHAMBER_LICE_MOST = 7
const CREST_PEN_X1 = 3724
const HERD_CLEAR = 110
//
// The last hall's: two up on its ramp's level part; those flown off its lip
// keep to the far bank (DEN_FAR: of its own none, `kin`: they still count as the
// ramp's, so no more come up there meanwhile), short of its newt's burrow. Of several there a landing
// throws only the nearest on its back (`isApart`).
// The low way's right part: they come onto it by its tunnel out of the world, one every `every` s, till there are
// `count` of them there (`most` with strangers); `start` of them live there at first, and with fewer than `least` left
// more are made up for at once, out of sight (`isKept`).
//
const DEN_FAR = { on: DEN_FLOOR, x1: 3486, x2: 3650, count: 0, isApart: true }
export const LOUSE_PENS = [
  { on: 'passage', x1: 490, x2: 742, count: 5, spared: true, isKept: true, from: GUARD_EYE_X - HERD_CLEAR },
  { on: 'passage', x1: CREST_PEN_X1, x2: POCKET_POOL.x1 - 10, count: 5, every: 4, most: CHAMBER_LICE_MOST, room: { x1: GUARD_EYE_X, x2: WORLD_W } },
  { on: 'passage', x1: THORN_SHOOTERS[0].x + HERD_CLEAR, x2: THORN_SHOOTERS[1].x - HERD_CLEAR, count: 6, spared: true },
  { on: HALL_FLOOR_ID, x1: SHELF.x1 + 12, x2: 3456, count: 3, isKept: true, from: -Infinity, shaken: { air: 0.15, reach: 170, up: 45 } },
  { on: RAMP.id, x1: 1860, x2: 2430, count: 2, isKept: true, from: -Infinity, kin: DEN_FAR },
  DEN_FAR,
  { on: CRAWL.id, x1: CRAWL.x1 + 40, x2: CRAWL_TUNNEL_X + 12, count: 10, start: 5, least: 4, every: 14, most: 10, room: { x1: CRAWL.x1, x2: WORLD_W }, isKept: true, from: -Infinity }
]
//
// The stretch of a platform its animals live on, where that is not all of
// it (cave-habitat.js): of the hall's floor only the tongue's shelf.
//
export const FLOOR_SPANS = { [HALL_FLOOR_ID]: SHELF }
//
// The blind newt's pen in the chamber right of its stalk-eye, up to the
// mouth of the burrow going down under the slope there (cave-burrow.js:
// painted, hole1.png):
// `count` newts live there, never go past its ends, never climb, often
// hide down that burrow — kept for them alone — and come out at the hero
// the moment he steps into it, or runs or jumps by it (cave-eco.js
// PEN_ALARM; cave-newt.js keepWithin).
//
// One more has the end of the tongue's shelf, right of the woodlice there, and a small burrow of its own in
// it; it comes at the hero once he is in its pen, hearing no step of his before.
// The last hall's far bank has another: it lies down in its burrow (`lurks`)
// till a woodlouse lies on its back on the bank, or the hero comes to its
// burrow (`guard`: between these x's), hearing no step of his (`hear`: how far off).
//
export const NEWT_PENS = [
  { on: 'passage', x1: 3300, x2: 3800, count: 1, hear: 350 },
  { on: DEN_FLOOR, x1: 3486, x2: 3800, count: 1, hear: 0, lurks: true, guard: { x1: 3616, x2: 3800 } },
  { on: HALL_FLOOR_ID, x1: 3510, x2: 3756, count: 1, hear: 0 }
]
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
export const BURROW_XS = { passage: [BURROW_AT.corridor, BURROW_AT.slope, BURROW_AT.tunnel, ...WORM_XS.passage], depths: WORM_XS.depths, [DEN_FLOOR]: [DEN_BURROW_X], [HALL_FLOOR_ID]: [SHELF_BURROW_X], [CRAWL.id]: [CRAWL_TUNNEL_X] }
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
// lake's, with no lake over them (the X of the hole each ends in), coming
// down through all of the soil from beyond the screen, each dripping now
// and then: two over the hall's lake, the rest scattered over the long
// platform right of it.
//
export const SOIL_SEEPS = [1440, CEILING_TOOTH_X, 2282, 2480, 2600, 2958, 3054, 3318, 3478]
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
// left of where the slug creeps (SLUG.x1): `h` px tall, of one of the
// painted kinds that shine of themselves (`look`: GLOW_LOOK), mirrored
// where `flip` is set.
//
const GLOW_LOOK = { DOMES: 'upB12', PARASOLS: 'upC3', FANS: 'upD13', FRILLS: 'sproutD8' }
export const GLOW_SHROOM = { on: 'prong', x: 2735, h: 48, look: GLOW_LOOK.FANS, flip: true }
//
// Another such cluster at the corridor's left end, past both thorn
// shooters, by the shaft down: its light shows where the corridor ends
// and the way on. And clusters of them all through the depths, the last
// hall (DEPTHS_SHROOMS): at its way in — on the ledge the shaft comes down
// to and on the first shelves under it —, on the shelves of its slope and
// along its floor, clear of the burrows' mouths there, small and big, no two
// side by side of one kind or one height, no two as far apart. GLOW_SHROOMS: all of them.
//
const CORRIDOR_SHROOM = { on: 'passage', x: 424, h: 64, look: GLOW_LOOK.DOMES }
const DEPTHS_SHROOMS = [
  { on: PIT.on, x: 122, h: 34, look: GLOW_LOOK.FRILLS },
  { on: PIT.on, x: 345, h: 47, look: GLOW_LOOK.PARASOLS, flip: true },
  { on: PIT.on, x: 652, h: 84, look: GLOW_LOOK.FANS },
  { on: PIT.on, x: 818, h: 27, look: GLOW_LOOK.FRILLS, flip: true },
  { on: PIT.on, x: 905, h: 40, look: GLOW_LOOK.PARASOLS }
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
// the soil cave-level.js picks — all under JUMPER_TOP. The flies
// (cave-fly.js) are two swarms (FLY_SWARMS). The first swarms round the muddy pool in the chamber's pocket, in
// their zone (`zone`: over its water and the slope down to it, under
// JUMPER_TOP — room to scatter in, never toward the corridor), each
// keeping round its own spot right over the pool (`home`: cave-level.js
// lays them out there). Lifting the hero
// (cave-level.js) they carry him where he steers them. Muddy, the hero
// takes them along out of it (`lure`): up to the slope's foot by the
// guarding stalk-eye, still not toward the corridor.
//
// The other swarms over the last hall's muddy pool. It carries him no farther
// than `until`, the lake's far bank: his mud lasts just that far from wherever
// they lift him.
//
export const HOPPERS = [{ x: 3780, y: 1105 }, { x: 1350, y: 1860 }, { x: 3420, y: 1217 }, { x: 2050, y: 2780 }]
export const HOPPER_COUNT = 20
export const FLY_SWARMS = [
  {
    count: 8,
    zone: { x1: 3600, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 1310 },
    lure: { x1: 2990, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 1480 },
    home: { x1: 3850, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 1140 }
  },
  {
    count: 7,
    zone: { x1: 2230, y1: 3330, x2: 2760, y2: 3590 },
    lure: { x1: 2150, y1: 3300, x2: 2960, y2: 3640 },
    home: { x1: 2300, y1: 3370, x2: 2690, y2: 3600 },
    until: 3480
  }
]
export const FLY_COUNT = FLY_SWARMS.reduce((sum, swarm) => sum + swarm.count, 0)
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
 * X of a side of the roots' hole at world Y (see ENTRY_WAY).
 * @param {number} y - World Y
 * @param {number} dir - -1 for the hole's left side, 1 for its right side
 * @returns {number}
 */
export function entrySideX(y, dir) {
  const seed = ENTRY_SEED + dir
  const flare = ENTRY_FLARE.up
  const u = Math.max(0, Math.min(1, (y - lipHeight(dir) + flare) / flare))
  return ENTRY_X + easedAt(ENTRY_WAY, y) + dir * (ENTRY_HALF_W + flareOf(dir) * (1 - Math.sqrt(1 - u * u))) +
    profileNoise(y / ENTRY_WAVE_STRETCH, seed) * ENTRY_WAVE_AMP +
    profileNoise(y / ENTRY_FINE_STRETCH, seed + ENTRY_FINE_SEED) * ENTRY_FINE_AMP +
    wallJag(y, seed) * ENTRY_JAG
}

/**
 * Where a side of the roots' hole has opened out into the ceiling's
 * underside.
 * @param {number} dir - -1 for the hole's left side, 1 for its right side
 * @returns {{x: number, y: number}}
 */
export function entryLip(dir) {
  const y = lipHeight(dir)
  return { x: entrySideX(y, dir), y }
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
  const at = knots.findIndex(k => k[0] >= x)
  const i = Math.min(knots.length - 1, at < 0 ? knots.length : Math.max(1, at))
  const [ax, ay] = knots[Math.max(0, i - 1)]
  const [bx, by] = knots[i]
  const u = bx === ax ? 0 : Math.max(0, Math.min(1, (x - ax) / (bx - ax)))
  return ay + (by - ay) * u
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
  return x > LAKE_X1 - LAKE_SHORE && x < LAKE_X2 + LAKE_SHORE && feet > LAKE_SURFACE_Y && feet < PASSAGE_TOP_Y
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
  const prong = PLATFORMS.find(p => p.id === SLUG.on)
  return Float32Array.from({ length: PRONG.x2 - PRONG.x1 + 1 }, (_, i) => {
    let y = Math.floor(topAt(prong, PRONG.x1 + i)) - PRONG_UNDER_FROM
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
// How far a side of the roots' hole bends away at the bottom, and the
// height it meets the ceiling's underside at.
//
function flareOf(dir) {
  return dir < 0 ? ENTRY_FLARE.left : ENTRY_FLARE.right
}
function lipHeight(dir) {
  return ceilingBottomAt(ENTRY_X + dir * (ENTRY_HALF_W + flareOf(dir)))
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
//
// [x, y] knots as drawn, their Y's moved down as the slabs over them grew
// (grownY).
//
function grownKnots(knots) {
  return knots.map(([x, y]) => [x, grownY(y)])
}
