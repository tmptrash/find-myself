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
// the shaft to the right wall: low and level under the lake, then a long
// slope up through the chamber to a crest under the right wall, past it
// down into a pool at the wall's foot (POCKET_POOL), fed drop by drop
// from a lake over the chamber, in the ceiling's soil (UPPER_LAKE). The
// cave's small animals live along it (cave-eco.js); stalk-eyes stand
// along the way, the chamber's one guarding the way into the corridor
// (see STALK_EYES). Down the shaft (SHAFT_X: the corridor's left end)
// the hero goes into the depths under the corridor: a low cave on the
// world's bottom (`depths`), its ceiling the corridor slab's underside,
// its right wall that slab's mass coming down to the bottom (DEPTHS_END),
// its left wall a slope of soil (DEPTHS_SLOPE) rolling down from a ledge
// by the world's wall under the shaft to its floor — he walks it back up.
// There the woodlice live at the slope's foot (5), a stalk-eye stands over
// a V-shaped burrow (6, PIT) and a stone lies left of it (7, PIT_STONE).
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
export const WORLD_H = 3150
//
// Invisible wall bodies along both edges; the painted earth is wider and
// ragged, so the hero can tuck slightly into its broken outline.
//
export const WALL_COLLIDE_W = 56
//
// Ceiling over the hall and the chamber, a thin band of soil under the
// top of the world: a calm base line (x, Y knots, eased between them) —
// low over the entry alcove, rising and falling gently along the way, a
// shallow dip where the hall ends over the tongue's root (high enough
// over the stalk-eye standing there for it to rise to its full height
// with room over it) — shaped like a platform's underside (cave-platform.js):
// broad lobes and fine ones, and soil bulging down here and there.
//
const CEILING_KNOTS = [
  { x: -60, y: 520 },
  { x: 300, y: 550 },
  { x: 520, y: 480 },
  { x: 700, y: 380 },
  { x: 900, y: 340 },
  { x: 1100, y: 370 },
  { x: 1380, y: 355 },
  { x: 1650, y: 330 },
  { x: 1950, y: 345 },
  { x: 2140, y: 360 },
  { x: 2260, y: 410 },
  { x: 2350, y: 432 },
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
// `hollows` (hollows cut into it under its top, see
// BANK_HOLLOW_L). A float is `w` px wide, centred on `x`, the middle of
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
// a flat stretch or a small bump there, never an even wave —, never so
// low that the corridor under it gets narrow.
//
const HALL_UNDERSIDE = grownKnots([[0, 1314], [70, 1326], [150, 1318], [215, 1352], [280, 1340], [350, 1384], [420, 1361], [470, 1372], [560, 1330], [610, 1338], [690, 1324], [770, 1376], [830, 1352], [880, 1408], [960, 1366], [1030, 1342], [1120, 1350], [1170, 1336], [1240, 1372], [1300, 1360], [1350, 1330], [1450, 1340], [1520, 1322], [1600, 1360], [1650, 1344], [1720, 1392], [1790, 1404], [1850, 1368], [1930, 1336], [2010, 1352], [2080, 1342], [2140, 1384], [2190, 1372]])
//
// The tongue (world Y's): its top climbs from the bank's end up to a long
// level run out to its tip (TONGUE_TIP_X), never steeper than the hero
// walks; its underside rises from the lake slab's in a sweep up into the
// notch over the prong, then runs out under the top to the tip, a thick
// slab all the way. The prong (PRONG) runs out of the tongue's mass at the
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
// tongue's top over its tip trimmed flat as well, level with the top
// before it (TONGUE_TIP_CLIP: no bump past its last stone).
//
const TONGUE_TIP_X = 3780
const TONGUE_TOP = [[2330, 772], [2470, 724], [2620, 650], [2760, 590], [2900, 552], [3100, 536], [3350, 534], [3600, 540], [TONGUE_TIP_X, 548]]
const TONGUE_UNDER = [[2260, 1560], [2360, 1520], [2460, 1400], [2560, 1240], [2650, 1100], [2720, 1000], [2770, 966], [2805, 900], [2840, 800], [2890, 735], [2960, 690], [3150, 652], [3450, 640], [TONGUE_TIP_X, 636]]
const PRONG = { x1: 2600, x2: 2900, top: 1062, rootBottom: 1212, end: { round: 24, lean: 4, bow: 10, share: 1 }, clip: { from: 2865, along: 17 } }
const PRONG_TOP = [[PRONG.x1, PRONG.top], [2700, 1059], [2790, 1058], [2850, 1061], [PRONG.x2, 1066]]
const PRONG_BOTTOM = [[PRONG.x1, PRONG.rootBottom], [2650, 1206], [2690, 1194], [2725, 1179], [2762, 1167], [2800, 1159], [2838, 1153], [2870, 1150], [2894, 1149], [PRONG.x2, 1150]]
const TONGUE_TIP_CLIP = { from: 3710, y: 569 }
const PRONG_JOIN_PAD = 6
//
// Where the tongue's underside crosses the prong's root (PRONG_FADE.x1 …
// x2 px off the prong's left end) the tongue fades into the prong under it
// (the hall floor's `fadeUnder`, PRONG_FADE.width px in from its edge),
// and the prong runs PRONG_FADE.root px on into the mass (its `joinPad`),
// whole under all of that band — no seam where the tongue's underside
// crosses the prong: its outlines run from the wall onto it and back.
//
const PRONG_FADE = { x1: -20, x2: 110, width: 30, root: 100 }
//
// The corridor's floor (world Y's): level under the lake (a small mound
// under its middle stalk-eye), then from the tongue's root a long slope up
// through the chamber — never steeper than the hero walks (cave-ground.js
// WALK_MAX_SLOPE) — up onto a high mound under the chamber's stalk-eye
// (its sides uneven: short steep runs and small shelves by turns, no round
// dome), with a deep hollow right of it, its bottom a long level run (a woodlouse's ball
// rolling down the slope stops there, short of the eye, never rolling on
// past it), steeper again on up to a crest (PASSAGE_CREST_X: a short level run)
// under the right wall, past it down into a basin at the wall's foot —
// its bottom flat, water standing in it (POCKET_POOL).
//
export const GUARD_EYE_X = 2925
const PASSAGE_CREST_X = 4100
const PASSAGE_TOP = [[0, 1872], [180, 1868], [420, 1874], [640, 1868], [860, 1872], [1080, 1878], [1300, 1870], [1500, 1876], [1660, 1866], [1740, 1830], [1800, 1816], [1860, 1830], [1940, 1868], [2150, 1878], [2280, 1860], [2420, 1802], [2560, 1730], [2700, 1656], [2760, 1634], [2790, 1627], [2815, 1606], [2836, 1597], [2852, 1576], [2866, 1561], [2878, 1537], [2890, 1518], [2900, 1501], [2912, 1479], [GUARD_EYE_X, 1462], [2938, 1465], [2950, 1475], [2958, 1491], [2970, 1500], [2982, 1527], [2994, 1546], [3008, 1565], [3020, 1584], [3045, 1598], [3150, 1598], [3230, 1552], [3330, 1491], [3450, 1412], [3600, 1328], [3750, 1250], [3880, 1182], [3990, 1130], [4045, 1108], [PASSAGE_CREST_X, 1105], [4130, 1108], [4195, 1145], [4232, 1200], [4268, 1230], [4320, 1240], [WORLD_W, 1242]]
//
// The basin holds water (cave-pool.js): its surface at `level` — under
// the crest's top, so it never spills over — from where the basin's floor
// first dips under it (looked for from `from`, the crest's top) on to the
// wall (x2), shallow: the hero wades in it; x1 is where its basin is held
// to begin (what grows, walks and lands by it keeps to that).
//
export const POCKET_POOL = { on: 'passage', x1: 4140, x2: WORLD_W - WALL_COLLIDE_W, level: 1140, from: PASSAGE_CREST_X }
//
// Its floor lies POOL_DEEPEST px under its level at the most. The
// grasshoppers and the flies live from JUMPER_ABOVE_POOL px over its
// level down (JUMPER_TOP: none over the lake).
//
const POOL_DEEPEST = 110
const JUMPER_ABOVE_POOL = 150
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
const DEPTHS_MEET_Y = 2880
//
// Past the stone's rise (7) the depths run on to the right under the
// chamber's soil: the glowing pool's basin (GLOW_POOL), a low passage (8:
// the slab's underside dipping over it) and a tall hall (9) — its floor
// sunk STAKES_DEEP-odd px under the passage's, set with stakes from wall
// to wall (STAKES), small rocks hanging over them from the passage's end
// across to the far wall (PIT_ROCKS: each a hop from the last) — closed
// by the slab's mass coming down to the bottom at the world's right end.
// Over the pool's right part a small stalactite of the slab's soil hangs
// from its underside, its tip at GLOW_DRIP_X (a drop falls from it into
// the pool now and then: GLOW_POOL `drip`): its sides come down unevenly
// to a blunt tip, a little steeper on its right.
//
const GLOW_DRIP_X = 2399
const PASSAGE_UNDER = [[SHAFT_X, 1924], [344, 1946], [400, 1972], [470, 1998], [540, 2024], [610, 2058], [700, 2102], [800, 2150], [1040, 2198], [1320, 2170], [1600, 2214], [1900, 2186], [2200, 2228], [2370, 2286], [2384, 2296], [2392, 2318], [2397, 2342], [GLOW_DRIP_X, 2354], [2402, 2340], [2408, 2316], [2416, 2302], [2430, 2304], [2560, 2372], [2700, 2420], [2860, 2396], [3010, 2440], [3120, 2410], [3190, 2330], [3260, 2200], [3380, 2112], [3560, 2070], [3760, 2094], [3940, 2066], [4090, 2100], [DEPTHS_END - 84, 2180], [DEPTHS_END - 70, 2300], [DEPTHS_END - 26, 2380], [DEPTHS_END - 14, 2520], [DEPTHS_END + 14, 2600], [DEPTHS_END + 26, 2760], [DEPTHS_END + 56, 2960], [DEPTHS_END + 80, 3040], [DEPTHS_END + 90, 3100], [DEPTHS_END + 130, 3250]]
//
// The depths' left wall (world [x, y] knots of the floor's top line): a
// slope of soil from a ledge by the world's wall a little under the
// corridor's floor — the hero jumps over the shaft from it onto the
// corridor's end, a hop of a hundred px — rolling down to the depths'
// floor to the right as a ragged shore runs: one long fall, steeper and
// gentler by its own uneven turns, bumps and short rises all down it —
// waves of six sizes, from a few hundred px down to a dozen, laid over
// its smoothed way down; no two stretches alike, none of it a step (never
// steeper than the hero walks up: 56° at the most, no rise steeper than
// 26°), every bend eased round. Where it runs under the corridor's
// slab, the slab's end is a thin tip thickening on to the right
// (PASSAGE_UNDER): over the slope room for him all along. At its foot it
// ends in a shelf a hero's height over the floor, then falls to it no
// steeper than he walks: the depths' stone lies right at that fall's foot,
// and from the shelf's lip he jumps over it.
//
const DEPTHS_SLOPE = [[0, 1880], [200, 1884], [230, 1929], [245, 1952], [265, 1982], [290, 2019], [310, 2038], [335, 2042], [355, 2039], [375, 2060], [400, 2065], [420, 2086], [445, 2115], [465, 2136], [485, 2139], [510, 2151], [530, 2181], [555, 2218], [575, 2234], [595, 2231], [620, 2254], [640, 2244], [665, 2232], [685, 2241], [705, 2271], [730, 2309], [750, 2335], [775, 2356], [795, 2382], [815, 2380], [840, 2388], [860, 2418], [885, 2443], [905, 2444], [925, 2438], [950, 2462], [970, 2472], [995, 2505], [1015, 2535], [1035, 2565], [1060, 2602], [1080, 2630], [1105, 2643], [1125, 2673], [1145, 2685], [1170, 2697], [1195, 2704], [1220, 2702], [1242, 2706], [1262, 2722], [1282, 2746], [1300, 2770], [1316, 2790], [1330, 2799]]
const DEPTHS_FLOOR_Y = 2796
//
// The depths' floor (world Y's): from the slope's foot, where the woodlice
// live (5) and the stone lies (7: PIT_STONE, by the burrow's left mouth —
// pushed on to the right, it comes to that mouth and closes it), lightly
// rolling on past the burrow under the stalk-eye (6: its mouths at PIT x1
// and x2 — the right one sealed: its way stops short of the floor's top,
// see cave-burrow.js —, its chamber DEEP px under the eye) to a low rise,
// then down into the glowing pool's basin
// (GLOW_POOL: a shallow bowl, a low bump of soil past it), along the
// passage (8) and down a slope of scree into the stakes' hall (9), across
// its sunken floor to the slab's face, rising into it as a heap of scree
// (DEPTHS_MEET_Y at the floor's end and on up under the slab's mass): no
// square corner where the two meet.
//
export const PIT = { on: 'depths', x1: 1570, x: 1820, x2: 2070, deep: 210 }
//
// The depths' right wall (the corridor slab's face there): its face lies
// between x1 and x2 at any height a body over the depths' floor stands at
// (from y1 down: DEPTHS_WALL_UP px over where the floor meets it) — a
// wall the hero is kept off (cave-level.js keepOffWalls).
//
export const DEPTHS_WALL = { x1: DEPTHS_END, x2: DEPTHS_END + DEPTHS_WALK_ON, y1: DEPTHS_MEET_Y - DEPTHS_WALL_UP, on: 'passage' }
//
// The stone lies on the floor short of the slope's foot (`foot`: where
// the slope comes down to the floor) and never goes up it: pushed up the
// slope it could not be got round and pushed back down, and pushing it
// down off it shook the hero — it stops there as at a wall.
//
export const PIT_STONE = { on: 'depths', x: 1385, foot: 1330 }
const DEPTHS_TOP = [...DEPTHS_SLOPE, [PIT.x1, 2800], [PIT.x1 + 120, 2806], [PIT.x, 2800], [PIT.x + 130, 2806], [PIT.x2, 2798], [2130, 2770], [2190, 2773], [2222, 2781], [2250, 2800], [2276, 2820], [2304, 2834], [2334, 2839], [2362, 2832], [2388, 2814], [2410, 2794], [2432, 2776], [2456, 2766], [2474, 2762], [2494, 2776], [2540, 2786], [2660, 2794], [2780, 2782], [2900, 2792], [3020, 2784], [3120, 2792], [3172, 2800], [3215, 2850], [3262, 2905], [3304, 2940], [3500, 2950], [3740, 2944], [3990, 2952], [4170, 2944], [4212, 2916], [DEPTHS_END, DEPTHS_MEET_Y], [DEPTHS_END + 80, 2800]]
//
// The glowing pool in the depths' floor right of the stone's rise: its
// surface at `y`, its water where the bowl's soil lies under it (round
// `x`, from bank to bank: cave-glow-pool.js) — x1 and x2 where its banks
// come up out of it. A foot of the hero in it scares him — he walks its
// bed trembling — and kept in it he breaks into his fireflies (he comes
// back on the left bank at backX). Its bed lies GLOW_POOL_DEEPEST px
// under its surface at the most. A woodlouse rolled into it glows from then — his lamp for
// the dark past it — and walks its bed out to its left bank (`out` px
// past x1: cave-woodlouse.js), into `keepL`; only one shoved on out of it
// by its right bank (a row of balls pushed through it) is out on that
// side, and keeps to it from then on (`keep`: one rolled on into the
// dark, among the stakes, crawls back there). Over its right part a
// drop falls into it now and then from the ceiling's small stalactite
// (DRIP: the stalactite's tip at x, its soil the passage's underside).
//
export const GLOW_POOL = { on: PIT.on, x: 2334, x1: 2222, x2: 2425, y: 2806, backX: 2170, out: 60, keepL: { x1: PIT.x2 + 20, x2: 2205 }, keep: { x1: 2480, x2: 2660 }, drip: { x: GLOW_DRIP_X, on: 'passage' } }
const GLOW_POOL_DEEPEST = 90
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
// underside (`outlets`: their x; the last over the pool, the rest left of
// it), which the drops fall from (CHAMBER_DRIPS) — one's (`vine`) run on
// down a vine hanging from its hole and fall from the vine's tip.
//
export const UPPER_LAKE = { x1: 3720, x2: 4304, outlets: [3815, 3990, 4250], vine: 3990, bed: [[3720, -90], [3745, 60], [3790, 150], [3880, 198], [4020, 222], [4180, 232], [4240, 229], [4272, 212], [4290, 170], [4298, 100], [4302, 0], [4304, -90]] }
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
  { id: 'pitRock0', x: 3292, y: 2776, w: 84, piece: 'float3', kind: K.FLOAT, seed: 71 },
  { id: 'pitRock1', x: 3452, y: 2728, w: 72, piece: 'float3', kind: K.FLOAT, seed: 72 },
  { id: 'pitRock2', x: 3612, y: 2688, w: 66, piece: 'float3', kind: K.FLOAT, seed: 73 },
  { id: 'pitRock3', x: 3772, y: 2738, w: 72, piece: 'float3', kind: K.FLOAT, seed: 74 },
  { id: 'pitRock4', x: 3932, y: 2700, w: 64, piece: 'float3', kind: K.FLOAT, seed: 75 },
  { id: 'pitRock5', x: 4094, y: 2758, w: 84, piece: 'float3', kind: K.FLOAT, seed: 76 }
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
    topClip: TONGUE_TIP_CLIP,
    hollows: [BANK_HOLLOW_L, BANK_HOLLOW_R],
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
// keeps — everything it seizes it throws over there, the hero too),
// never dozing, the aphids walking by to the other side its prey too —
// only while it holds other prey may he slip by it; the slug falling off
// the prong's end onto its eye blinds it for good (`slug`); one on the
// tongue's root by
// the hall's end, asleep till he wakes it (`sleeps`) and woken only by
// what moves near it (`gentle`: he may creep by it); one in the depths
// over the burrow there (`pit`: drawn as painted, eye_roots.png, its
// painted roots spread round that burrow — the woodlice down in it gnaw
// them, and it withers: cave-stalk-eye-art.js, cave-pit-roots.js,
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
// middle.
//
export const THORN_SHOOTERS = [
  { x: 930, on: 'passage', scale: STALK_EYE_SCALE, seed: 4253 },
  { x: 1800, on: 'passage', scale: STALK_EYE_SCALE, seed: 4251 }
]
//
// The corridor's left end, past its left thorn shooter, where the shaft
// goes down to the depths (the layers panel's "last corridor" box
// unticked puts the hero there).
//
export const CORRIDOR_LEFT_END = { on: 'passage', x: SHAFT_X }
//
// Till the aphids come by the chamber's stalk-eye into the corridor and
// light it (cave-level.js: its dark lifted HAGGY_FREE), the climber keeps
// to the corridor between the left thorn shooter and that stalk-eye's
// mound (cave-haggy.js keepWithin), from over its ceiling down to its
// floor: all of the dark between the thorn shooters is its (penned from
// the right one on, it never came there, and the hero ran through it).
//
export const HAGGY_PEN = { x1: THORN_SHOOTERS[0].x, x2: GUARD_EYE_X, y1: 1250, y2: 2000 }
//
// The dark corridor past the chamber's stalk-eye (to the corridor's left
// end, from over its ceiling down to its floor): killed in it, the hero
// comes back by that stalk-eye's mound on the corridor's side of it, `x`
// on its floor — where the aphids come over from the chamber light him
// (cave-level.js).
//
export const DARK_CORRIDOR = { x1: 0, x2: GUARD_EYE_X, y1: 1250, y2: 2050, comebackX: GUARD_EYE_X - 200, on: 'passage' }
//
// The climber's own dark: in its pen from the left thorn shooter to
// HAGGY_DARK_SPARE px short of where the hero comes back by the mound —
// while the corridor is dark it feels him anywhere in there and rushes at
// him (cave-level.js); by the mound he may wait for the aphids' light.
//
const HAGGY_DARK_SPARE = 120
export const HAGGY_DARK = { x1: HAGGY_PEN.x1, x2: DARK_CORRIDOR.comebackX - HAGGY_DARK_SPARE, y1: HAGGY_PEN.y1, y2: HAGGY_PEN.y2 }
//
// The woodlice's pens (cave-eco.js): in each, `count` woodlice live,
// crawl to and fro along it and never go past its ends — nor up a wall.
// One by the corridor's left end, short of its first thorn shooter's reach;
// one in the chamber up its slope to its crest, by the pool in the pocket
// past it (POCKET_POOL) — not into the water; one in the depths from the
// slope's foot to the burrow's left mouth under the stalk-eye there (PIT),
// out of that eye's reach, and one from its right mouth on toward the
// depths' right end. A pen with a woodlice's tunnel in it (cave-burrow.js
// `tunnel`) is stocked through it with any of them gone right of `from`
// (cave-eco.js: the pool's right of the chamber's stalk-eye); one kept
// stocked (`stock`: the depths' two) gets a newcomer up its tunnel out of
// the world (its `nest` on the left, its `tunnel` on the right) whenever
// fewer than its count are about in it.
//
export const LOUSE_PENS = [
  { on: 'passage', x1: 430, x2: 690, count: 3 },
  { on: 'passage', x1: 3900, x2: 4180, count: 5, from: GUARD_EYE_X },
  { on: PIT.on, x1: 1220, x2: PIT.x1 + 10, count: 3, stock: true },
  { on: PIT.on, x1: PIT.x2 - 10, x2: 2200, count: 3, from: PIT.x, stock: true }
]
//
// The blind newt's pen in the chamber right of its stalk-eye, round the
// mouth of the burrow going down under the floor there (cave-burrow.js):
// `count` newts live there, never go past its ends, never climb, often
// hide down that burrow — kept for them alone — and come out at the hero
// the moment he steps into it, or runs or jumps by it (cave-eco.js
// PEN_HEAR; cave-newt.js keepWithin).
//
export const NEWT_PEN = { on: 'passage', x1: 3260, x2: 3860, count: 1 }
//
// Where the aphids live (cave-eco.js: a newcomer grows on a plant only
// here): the chamber right of its stalk-eye, by the light they give — on
// the chamber's own floor (`on`: the depths' dark hall lies under it, the
// plants down there are none of theirs).
//
export const APHID_HOME = { on: 'passage', x1: GUARD_EYE_X + 80, x2: WORLD_W }
//
// How far left they go once the way past that stalk-eye is open (the slug
// fallen on its head): all the way to the corridor's left thorn shooter
// and APHID_PAST px on past it (cave-aphid.js; cave-plants.js grows them
// plants to feed on up to there) — they spread out away from the far end
// of their reach, so with that end right at the shooter none came to the
// plants by it.
//
const APHID_PAST = 160
export const APHID_REACH_X = THORN_SHOOTERS[0].x - APHID_PAST
//
// The dark (cave-dark.js, src/utils/darkness.js), all of it lit only by
// what glows there: its outline (world [x, y], a shape of its own — never
// the soil's: its points read off the soil as drawn), its edge feathered
// `feather` px on its light side and `featherIn` px on into the dark (half
// the dark on the edge, coming on slowly past it):
// - along the lake hall's floor HALL_SINK px under it (its face lit) from
//   the tongue — the longest ledge going right from the lake — over to the
//   lake (HALL_FLOOR: that floor's face as drawn, left to right), then down
//   round the lake's bank by its stones, under the hollow in the bank and
//   along its bed, RIM_UNDER px out in the soil all the way (LAKE_RIM_PTS:
//   the water's edge, right bank down and the bed to the left; moved out
//   from the lake, easing in over its first RIM_EASE points — on the edge
//   itself the dark's soft side lay over the bed and the hollows' stones),
//   and on to the world's left edge as far under the left hollow, bending
//   up as it nears the edge (LEFT_BEND: up under the hall's left end, never
//   a level line run off the screen) — over the corridor its ceiling's
//   soil dark up to there;
// - along the tongue's top TONGUE_SINK px under it out to its tip, and
//   from the tip's cliff at that depth to the world's right edge;
// - down the right edge to the world's bottom and left along it to under
//   the glowing pool's far bank — the depths past that pool (8, 9) dark
//   from floor to ceiling, the soil under the chamber with them —, up
//   from there through the depths' air just past the pool (DEPTHS_RIM:
//   the dark's soft edge stands across the passage there, the pool and
//   all left of it in the light), and along the corridor's floor slab's
//   underside (SLAB_UNDER,
//   right to left: the ceiling of the hollows under it — all of the slab
//   dark) to the corridor's left end, where the way down leaves the dark,
//   down-left from there off the world's left edge (SHAFT_OUT).
// Round the upper lake (`lake`: its middle; the halo of the map's rect,
// over the tongue and on every side of it) all dark within `full` px of
// it, none past `edge`, eased between — the tongue's floor the darker the
// farther right along it —, but only under `line`: the hall floor's rise
// (its last HALL_RISE_PTS points' face, HALL_SINK px under it) carried on
// straight from the floor's end up to the right, all dark under it, to
// RISE_TO_X, where it meets the edge of the light under the lake (that
// edge the dark's on from there) — the chamber's air over it in the
// light. Left of `deepFrom` — the corridor past the chamber's stalk-eye on
// its mound — it deepens on to `deep`; and under the chamber (lower than
// `pastPool.y`) past the glowing pool it deepens from `pastPool.x1` on to
// `pastPool.x2`: the passage and the stakes' hall as dark as the dark
// gets (their hanging rocks unseen till something lights them). The rect
// its map covers: x1 … x2, y1 … y2 (up over the world's top: the upper
// lake's).
//
const TONGUE_SINK = 60
const HALL_SINK = 40
const HALL_FLOOR = [[2160, 815], [2200, 802], [2240, 799], [2280, 795], [2340, 783], [2400, 764], [2460, 742], [2520, 720], [2580, 691], [2640, 667], [2700, 639], [2760, 616], [2820, 597], [2880, 578]]
const HALL_RISE_PTS = 7
const HALL_RISE = [HALL_FLOOR[HALL_FLOOR.length - HALL_RISE_PTS], HALL_FLOOR[HALL_FLOOR.length - 1]].map(([x, y]) => [x, y + HALL_SINK])
const RISE_TO_X = 3585
const RISE_TO = [RISE_TO_X, HALL_RISE[1][1] + (RISE_TO_X - HALL_RISE[1][0]) * (HALL_RISE[1][1] - HALL_RISE[0][1]) / (HALL_RISE[1][0] - HALL_RISE[0][0])]
const LAKE_RIM_PTS = [[2140, 862], [2169, 880], [2220, 900], [2247, 920], [2262, 940], [2268, 960], [2267, 980], [2259, 1000], [2241, 1020], [2210, 1040], [2144, 1060], [2067, 1080], [2043, 1100], [1987, 1120], [1920, 1144], [1840, 1150], [1760, 1154], [1640, 1147], [1540, 1140], [1440, 1148], [1360, 1151], [1220, 1142], [1100, 1148], [1040, 1141], [980, 1128], [940, 1115], [900, 1086]]
const LEFT_BEND = [[640, 1142], [420, 1134], [260, 1100], [150, 1050], [70, 992], [10, 935], [-60, 880]]
const RIM_UNDER = 50
const RIM_EASE = 3
const SLAB_UNDER = [[2300, 2260], [2200, 2200], [2100, 2196], [2000, 2175], [1900, 2165], [1800, 2179], [1700, 2202], [1600, 2208], [1500, 2183], [1400, 2167], [1300, 2148], [1200, 2166], [1100, 2183], [1000, 2185], [900, 2157], [800, 2148], [750, 2124], [700, 2082], [650, 2057], [600, 2035], [550, 2005], [500, 1991], [450, 1974], [400, 1952], [340, 1935]]
const SHAFT_OUT = [[300, 1950], [240, 2010], [170, 2110], [80, 2260], [-60, 2480]]
const DEPTHS_RIM = [[2357, 2300], [2440, 2350], [2478, 2440], [2492, 2560], [2496, 2700], [2496, 2850]]
export const DARK = {
  x1: -64,
  x2: WORLD_W + 160,
  y1: -100,
  y2: WORLD_H + 200,
  outline: [
    [WORLD_W + 64, TONGUE_TOP[TONGUE_TOP.length - 1][1] + TONGUE_SINK],
    ...TONGUE_TOP.filter(([x]) => x > HALL_FLOOR[HALL_FLOOR.length - 1][0]).reverse().map(([x, y]) => [x, y + TONGUE_SINK]),
    ...HALL_FLOOR.slice().reverse().map(([x, y]) => [x, y + HALL_SINK]),
    ...movedOut(LAKE_RIM_PTS, RIM_UNDER, RIM_EASE),
    ...LEFT_BEND,
    ...SHAFT_OUT.slice().reverse(),
    ...SLAB_UNDER.slice().reverse(),
    ...DEPTHS_RIM,
    [DEPTHS_RIM[DEPTHS_RIM.length - 1][0], WORLD_H + 100],
    [WORLD_W + 64, WORLD_H + 100]
  ],
  lake: { x: (UPPER_LAKE.x1 + UPPER_LAKE.x2) / 2, y: 110, full: 450, edge: 2200 },
  line: [HALL_RISE[1], RISE_TO],
  feather: 90,
  featherIn: 230,
  deepFrom: 2950,
  deep: 2300,
  pastPool: { x1: 2500, x2: 2760, y: 2240 }
}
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
export const SEEP_SPOTS = [3815, 3905, 3990, 4075, 4250].map(x => ({ x, on: 'passage' }))
//
// A slug lives on the prong, over the chamber's stalk-eye (cave-slug.js),
// resting where it lies between x1 and x2 (`still`: it never creeps; x1:
// where the tongue's underside comes down into the notch over it). The
// hero shoves it only right (`push`), toward the tip and off it; going
// left he passes it by.
//
export const SLUG = { on: 'prong', x1: 2750, x2: PRONG.x2 + 2, push: 1, still: true }
//
// The prong's left end lies deep in the tongue's mass: walking left along
// its top the hero went into that mass and fell through it down to the
// corridor. Over the prong (his middle between its ends, his feet from
// PRONG_WALL.up px over its top to PRONG_WALL.down px under it — anywhere
// else at that height, by the lake, it put him over there) his body's
// left side is kept right of where
// the tongue's underside (TONGUE_UNDER, read every px along the prong:
// PRONG_UNDER) comes down to his head (prongWallX).
//
const PRONG_WALL = { up: 220, down: 40 }
const PRONG_UNDER = Array.from({ length: PRONG.x2 - PRONG.x1 + 1 }, (_, i) => easedAt(TONGUE_UNDER, PRONG.x1 + i))
//
// A cluster of glowing mushrooms on the prong (cave-glow-shroom.js),
// left of where the slug creeps (SLUG.x1): `h` px tall, their light the
// prong's in the dark.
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
export const CORRIDOR_SHROOM = { on: 'passage', x: 392, h: 42 }
const DEPTHS_SHROOMS = [
  { on: PIT.on, x: 122, h: 39 },
  { on: PIT.on, x: 338, h: 34 },
  { on: PIT.on, x: 652, h: 47 },
  { on: PIT.on, x: 818, h: 44 },
  { on: PIT.on, x: 915, h: 36 },
  { on: PIT.on, x: PIT.x1 + 120, h: 33 },
  { on: PIT.on, x: PIT.x + 100, h: 41 }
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
// the chamber's slope, the depths past their pit), the rest on tops of
// the soil cave-level.js picks — all under JUMPER_TOP; FLY_COUNT flies
// (cave-fly.js) swarm round the muddy pool in the chamber's pocket, in
// their zone (FLY_ZONE: over its water and the slope down to it, under
// JUMPER_TOP — room to scatter in, never toward the corridor's dark), each
// keeping round its own spot right over the pool (FLY_HOME: cave-level.js
// lays them out there). Lifting the hero
// (cave-level.js) they carry him where he steers them.
//
export const HOPPERS = [{ x: 4000, y: 1110 }, { x: 1350, y: 1860 }, { x: 3420, y: 1400 }, { x: 2050, y: 2780 }]
export const HOPPER_COUNT = 20
export const FLY_COUNT = 12
export const FLY_ZONE = { x1: 3820, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 1320 }
export const FLY_HOME = { x1: 3880, y1: JUMPER_TOP, x2: WORLD_W - WALL_COLLIDE_W, y2: 1150 }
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
 * Where the hero's left side is kept over the prong: right of where the
 * tongue's underside comes down to his head (see PRONG_WALL).
 * @param {number} x - World X of his middle
 * @param {number} top - World Y of his head
 * @param {number} feet - World Y of his feet
 * @returns {number} World X (-Infinity: he is not over the prong)
 */
export function prongWallX(x, top, feet) {
  if (x < PRONG.x1 || x > PRONG.x2 || feet < PRONG.top - PRONG_WALL.up || feet > PRONG.top + PRONG_WALL.down) return -Infinity
  const i = PRONG_UNDER.findIndex(y => y <= top)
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
//
// A line's points moved `out` px off its right side as it runs (each along
// the normal of the stretch through its neighbours), the move easing in
// over its first `ease` points.
//
function movedOut(pts, out, ease) {
  return pts.map(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const by = out * Math.min(1, i / ease)
    return [x + (b[1] - a[1]) / long * by, y - (b[0] - a[0]) / long * by]
  })
}
