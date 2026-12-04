import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// Cave lesson 0 geometry: the hero drops in from the forest down the
// tunnel the forest eye-flower's roots tore through the thick ceiling by
// the left wall, onto the lake's left bank — a lantern mushroom left of
// where he lands. The lake hall: a wide, deep lake between two low banks
// (BANK_Y, a little over the water); past the right bank a shaft drops by the right wall,
// stone steps zigzagging down it into the burrows under the lake hall:
// two corridors one over the other, each a natural cave of hills, dips
// and ledges, where the cave's small animals live (cave-eco.js). The
// upper one's floor is one slab of soil from the right wall to a shaft
// by the left wall (stone steps down it) into the lower one, whose floor
// is the bottom of the world; stalk-eyes stand along the way through
// both.
//
//
// The slabs of soil are thick: the hall's floor (the lake's bed) grows
// HALL_GROW px down from the shape it was drawn at, the upper corridor's
// PASSAGE_GROW, the soil under the lower one GROUND_GROW — everything
// under each moved down that much (grownY: the Y's below are written as
// they were drawn, under HALL_LINE the upper corridor's, under
// PASSAGE_LINE the lower one's), the world that much taller.
//
const HALL_GROW = 230
const PASSAGE_GROW = 240
const GROUND_GROW = 200
const HALL_LINE = 1300
const PASSAGE_LINE = 1860
const DRAWN_H = 2380
export const WORLD_W = 2760
export const WORLD_H = DRAWN_H + HALL_GROW + PASSAGE_GROW + GROUND_GROW
//
// Invisible wall bodies along both edges; the painted earth is wider and
// ragged, so the hero can tuck slightly into its broken outline.
//
export const WALL_COLLIDE_W = 56
//
// Ceiling over the upper corridor, a thin band of soil under the top of
// the world: a calm base line (x, Y knots, eased between them) — low over
// the entry alcove, rising and falling gently
// along the way — shaped like a platform's underside (cave-platform.js):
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
  { x: 2200, y: 350 },
  { x: 2500, y: 370 },
  { x: 2820, y: 360 }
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
//
export const LAKE_SURFACE_Y = 860
const HOLLOW_UNDER = 12
export const LAKE_X1 = 904
export const LAKE_X2 = 2076
export const BANK_TIP_X = 900
export const BANK_TIP_X2 = 2080
const BANK_TIP_Y = 822
export const BANK_HOLLOW_L = { x: 890, y: LAKE_SURFACE_Y + HOLLOW_UNDER + 96, rx: 170, ry: 96, side: -1, tip: { x: BANK_TIP_X, y: BANK_TIP_Y }, floor: { x: BANK_TIP_X + 16, y: 1068 } }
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
// `joinR` (its right end runs on into the mass next to it), `faceTo` (its
// free left end shows a face only down to that Y; below it the ledge runs
// on into the mass next to it), `under` (its underside continues that
// platform's) and `hollows` (hollows cut into it under its top, see
// BANK_HOLLOW_L). A float is `w` px wide, centred on `x`, the middle of
// its top at `y`, cut from piece `piece` of platforms.png.
// Floats step within a run-jump of each other (reach ≈ 147 px, rise
// ≈ 100 px) down the shaft, zigzagging between two columns of floats —
// and far enough apart for the climber's head to pass between one and
// the next (cave-haggy-nav.js), so the hall and the burrows are one cave
// to it.
// The banks stand BANK_Y high; the left one runs on into the left wall,
// the right one ends at the shaft (SHAFT_X1).
//
const BANK_Y = 780
export const PASSAGE_TOP_Y = grownY(1310)
const SHAFT_X1 = 2500
//
// The lake hall's underside — the upper burrow's ceiling — hangs in
// uneven bulges and hollows from PASSAGE_TOP_Y down ([x, y] knots, eased
// between): knots at uneven steps and of uneven depth — a deep lobe here,
// a flat stretch or a small bump there, never an even wave —, never so
// low that the corridor under it gets narrow.
//
const HALL_UNDERSIDE = grownKnots([[0, 1314], [70, 1326], [150, 1318], [215, 1352], [280, 1340], [350, 1384], [420, 1361], [470, 1372], [560, 1330], [610, 1338], [690, 1324], [770, 1376], [830, 1352], [880, 1408], [960, 1366], [1030, 1342], [1120, 1350], [1170, 1336], [1240, 1372], [1300, 1360], [1350, 1330], [1450, 1340], [1520, 1322], [1600, 1360], [1650, 1344], [1720, 1392], [1790, 1404], [1850, 1368], [1930, 1336], [2010, 1352], [2080, 1342], [2140, 1384], [2190, 1372], [2260, 1330], [2330, 1346], [2400, 1372], [2450, 1358], [SHAFT_X1, 1330]])
//
// The burrows: the upper corridor's floor is one slab (`passage`, which
// the shaft by the right wall comes down to) from the right wall to a
// single shaft by the left wall (BURROW_SHAFT: [x1, x2]) down into the
// lower corridor — the only way between the two; stone steps climb it,
// zigzagging either side of its middle (SHAFT_STEP_DX: the left column
// that far in from it, the right one that far out — the left one clear
// of the wall by room for a newt climbing it), the topmost in the middle
// of its throat between the wall and the slab's end: within a jump of the
// slab's top, and with room either side of it for the climber's head
// (cave-haggy-nav.js) — a throat narrower than that held it up for a
// minute. A few more stones hang in both corridors: a way up for the
// hero, and a place no tremor of the ground reaches. The slab is thick
// and the lower corridor's floor (DEEP_FLOOR_Y) lies deep, the soil under
// it as thick again down to the world's bottom.
//
const BURROW_SHAFT = [WALL_COLLIDE_W, 310]
const SHAFT_STEP_DX = { left: 18, right: 44 }
const DEEP_FLOOR_Y = grownY(2180)
//
// The shaft's last step stands out in the lower corridor, past the slab's
// end: within a jump of the floor there and of the step above it.
//
const GAP7_X = 300
//
// The shaft by the right wall, between the right bank's mass and the wall:
// its floats zigzag between a left column SHAFT_L_IN px off the bank's
// end and a right one SHAFT_R_IN px in from the world's edge — each
// column near its wall, so the two stand far enough apart for the
// climber's head to pass slanting between one float and the next
// (cave-haggy-nav.js: the hall and the burrows are one cave to it only
// through this shaft) —, each float nudged off its column, clear of the
// wall's broken face by its lobes there (never stuck to it).
//
const SHAFT_L_IN = 34
//
// A small platform hangs just right of the dry mushroom, low enough for the
// hero to jump onto from the bank and high enough for a runner to run
// under it.
//
const PERCH_X = 410
const PERCH_Y = 688
const SHAFT_R_IN = 114
//
// Where the slabs grew (see HALL_GROW) the shafts grew longer: three
// more stones step down each of them there, as far apart as the stones
// above (a closer step leaves the climber's head no way between them) —
// SHAFT_FILL in the right shaft, between its stone at 1275 and the next
// one, GAP_FILL in the burrows' shaft, between its third stone and its
// fourth (world Y's); the zigzag goes on, the last of the three in the
// shaft's middle.
//
const SHAFT_FILL = [1354, 1433, 1512]
const GAP_FILL = [2142, 2220, 2298]
export const PLATFORMS = [
  {
    id: HALL_FLOOR_ID,
    x1: 0,
    x2: SHAFT_X1,
    y: BANK_Y,
    top: [[0, BANK_Y], [395, BANK_Y], [470, 800], [520, 814], [700, 818], [820, 820], [BANK_TIP_X, BANK_TIP_Y], [BANK_HOLLOW_L.floor.x, BANK_HOLLOW_L.floor.y], [1010, 1100], [1100, 1117], [1200, 1110], [1400, 1122], [1550, 1112], [1700, 1120], [1850, 1110], [1880, 1117], [1970, 1100], [BANK_HOLLOW_R.floor.x, BANK_HOLLOW_R.floor.y], [BANK_TIP_X2, BANK_TIP_Y], [2140, 802], [2185, BANK_Y], [SHAFT_X1, BANK_Y]],
    bottom: HALL_UNDERSIDE,
    hollows: [BANK_HOLLOW_L, BANK_HOLLOW_R],
    kind: K.LEDGE,
    seed: 31
  },
  {
    id: 'passage',
    x1: BURROW_SHAFT[1],
    x2: WORLD_W,
    y: grownY(1640),
    top: grownKnots([[BURROW_SHAFT[1], 1640], [390, 1626], [470, 1578], [540, 1592], [640, 1648], [780, 1652], [860, 1640], [980, 1630], [1100, 1636], [1190, 1640], [1290, 1590], [1400, 1556], [1520, 1562], [1620, 1610], [1760, 1630], [1880, 1640], [2000, 1632], [2080, 1618], [2150, 1596], [2228, 1646], [2300, 1655], [2460, 1648], [2600, 1655], [WORLD_W, 1651]]),
    bottom: grownKnots([[BURROW_SHAFT[1], 1885], [600, 1865], [860, 1880], [1100, 1880], [1300, 1920], [1600, 1890], [1880, 1870], [2120, 1875], [2400, 1910], [WORLD_W, 1890]]),
    kind: K.LEDGE,
    seed: 59
  },
  {
    id: 'deep',
    x1: 0,
    x2: WORLD_W,
    y: DEEP_FLOOR_Y,
    top: [[0, DEEP_FLOOR_Y - 4], [220, DEEP_FLOOR_Y - 12], [380, DEEP_FLOOR_Y - 50], [520, DEEP_FLOOR_Y - 40], [640, DEEP_FLOOR_Y + 12], [820, DEEP_FLOOR_Y + 24], [980, DEEP_FLOOR_Y + 18], [1100, DEEP_FLOOR_Y - 24], [1290, DEEP_FLOOR_Y - 48], [1420, DEEP_FLOOR_Y - 36], [1560, DEEP_FLOOR_Y + 10], [1760, DEEP_FLOOR_Y + 28], [1930, DEEP_FLOOR_Y + 20], [2080, DEEP_FLOOR_Y - 22], [2250, DEEP_FLOOR_Y - 30], [2420, DEEP_FLOOR_Y], [2600, DEEP_FLOOR_Y + 4], [WORLD_W, DEEP_FLOOR_Y - 10]],
    kind: K.GROUND,
    seed: 97
  },
  { id: 'perch', x: PERCH_X, y: PERCH_Y, w: 56, piece: 'float3', kind: K.FLOAT, seed: 64 },
  { id: 'shaft5', x: shaftR(7), y: 815, w: 50, piece: 'float5', kind: K.FLOAT, seed: 65 },
  { id: 'shaft6', x: shaftL(5), y: 880, w: 60, piece: 'float7', kind: K.FLOAT, seed: 66 },
  { id: 'shaft7', x: shaftR(20), y: 960, w: 47, piece: 'float6', kind: K.FLOAT, seed: 67 },
  { id: 'shaft8', x: shaftL(13), y: 1040, w: 60, piece: 'float5', kind: K.FLOAT, seed: 68 },
  { id: 'shaft9', x: shaftR(20), y: 1120, w: 60, piece: 'float7', kind: K.FLOAT, seed: 69 },
  { id: 'shaft10', x: shaftL(5), y: 1202, w: 55, piece: 'float6', kind: K.FLOAT, seed: 70 },
  { id: 'shaft11', x: shaftR(27), y: 1275, w: 60, piece: 'float5', kind: K.FLOAT, seed: 71 },
  { id: 'shaft11a', x: shaftL(8), y: SHAFT_FILL[0], w: 55, piece: 'float7', kind: K.FLOAT, seed: 76 },
  { id: 'shaft11b', x: shaftR(14), y: SHAFT_FILL[1], w: 60, piece: 'float6', kind: K.FLOAT, seed: 77 },
  { id: 'shaft11c', x: shaftMid(), y: SHAFT_FILL[2], w: 60, piece: 'float5', kind: K.FLOAT, seed: 78 },
  { id: 'shaft12', x: shaftL(0), y: grownY(1360), w: 60, piece: 'float7', kind: K.FLOAT, seed: 72 },
  { id: 'shaft13', x: shaftR(11), y: grownY(1440), w: 60, piece: 'float6', kind: K.FLOAT, seed: 73 },
  { id: 'shaft14', x: shaftL(0), y: grownY(1514), w: 55, piece: 'float5', kind: K.FLOAT, seed: 74 },
  { id: 'shaft15', x: shaftR(35), y: grownY(1544), w: 60, piece: 'float7', kind: K.FLOAT, seed: 75 },
  { id: 'gap1', x: shaftStep(0), y: grownY(1700), w: 60, piece: 'float1', kind: K.FLOAT, seed: 101 },
  { id: 'gap2', x: shaftStep(1), y: grownY(1772), w: 45, piece: 'float2', kind: K.FLOAT, seed: 102 },
  { id: 'gap3', x: shaftStep(-1), y: grownY(1834), w: 60, piece: 'float0', kind: K.FLOAT, seed: 103 },
  { id: 'gap3a', x: shaftStep(1), y: GAP_FILL[0], w: 45, piece: 'float1', kind: K.FLOAT, seed: 119 },
  { id: 'gap3b', x: shaftStep(-1), y: GAP_FILL[1], w: 60, piece: 'float2', kind: K.FLOAT, seed: 120 },
  { id: 'gap3c', x: shaftStep(0), y: GAP_FILL[2], w: 60, piece: 'float0', kind: K.FLOAT, seed: 121 },
  { id: 'gap4', x: shaftStep(1), y: grownY(1906), w: 60, piece: 'float1', kind: K.FLOAT, seed: 104 },
  { id: 'gap5', x: shaftStep(-1), y: grownY(1978), w: 55, piece: 'float2', kind: K.FLOAT, seed: 105 },
  { id: 'gap6', x: shaftStep(1), y: grownY(2050), w: 60, piece: 'float0', kind: K.FLOAT, seed: 117 },
  { id: 'gap7', x: GAP7_X, y: grownY(2068), w: 55, piece: 'float0', kind: K.FLOAT, seed: 118 },
  { id: 'burrowA', x: 700, y: grownY(1573), w: 60, piece: 'float4', kind: K.FLOAT, seed: 111 },
  { id: 'burrowB', x: 1705, y: grownY(1531), w: 60, piece: 'float3', kind: K.FLOAT, seed: 112 },
  { id: 'deepA', x: 440, y: grownY(2039), w: 60, piece: 'float0', kind: K.FLOAT, seed: 113 },
  { id: 'deepB', x: 1340, y: grownY(2058), w: 60, piece: 'float8', kind: K.FLOAT, seed: 114 },
  { id: 'deepC', x: 1480, y: grownY(2026), w: 55, piece: 'float2', kind: K.FLOAT, seed: 115 },
  { id: 'deepD', x: 2330, y: grownY(2060), w: 60, piece: 'float1', kind: K.FLOAT, seed: 116 }
].map(p => (p.kind === K.FLOAT ? { ...p, x1: p.x - p.w / 2, x2: p.x + p.w / 2 } : p))
//
// The stalk-eyes along the hero's way through both corridors under the
// lake (STALK_EYE_SCALE of their art; in the upper one two, one in its
// left part and one in its right, PASSAGE_RIGHT_EYE_X — the floor rising
// steeply just left of that one, up into a hump —), each clear of
// the burrows' mouths and the worms' nets, and one on the right bank by
// the drop to the shafts, asleep till he wakes it (`sleeps`) and woken
// only by what moves near it (`gentle`: he may creep by it); the dormant
// lantern mushroom left of where the
// hero lands (`on` names the platform each stands on; `y` is its base
// line, the art's own top is cave-ground.js's).
//
const STALK_EYE_SCALE = 0.6
const PASSAGE_RIGHT_EYE_X = 2240
const PASSAGE_LEFT_EYE_X = 1090
export const STALK_EYES = [
  { x: PASSAGE_RIGHT_EYE_X, on: 'passage', scale: STALK_EYE_SCALE, seed: 4251 },
  { x: PASSAGE_LEFT_EYE_X, on: 'passage', scale: STALK_EYE_SCALE, seed: 4253 },
  { x: 820, on: 'deep', scale: STALK_EYE_SCALE, seed: 4254 },
  { x: 1580, on: 'deep', scale: STALK_EYE_SCALE, seed: 4255 },
  { x: 2450, on: 'deep', scale: STALK_EYE_SCALE, seed: 4256 },
  { x: 2420, on: HALL_FLOOR_ID, scale: STALK_EYE_SCALE, seed: 4257, sleeps: true, gentle: true }
]
//
// The woodlice's pens in the upper corridor (cave-eco.js): in each,
// `count` woodlice live, crawl to and fro along it and never go past its
// ends — nor up a wall. One in front of its right stalk-eye (from
// LOUSE_PEN_GAP px on from its foot — just out of its reach while it is
// calm, cave-stalk-eye.js COIL_R at its scale — to LOUSE_PEN_END: just
// past the mouth of the woodlice's hole there, cave-burrow.js, and short
// of the foot of the corridor's right wall) — kept stocked while the
// hero has not gone past that stalk-eye (`refill`: its x): with none of
// its own left alive, the woodlouse nearest it on its left moves into it
// (cave-eco.js); one between its two stalk-eyes (LOUSE_PEN_GAP px clear
// of either).
//
const LOUSE_PEN_GAP = 130
const LOUSE_PEN_END = 2632
export const LOUSE_PENS = [
  { on: 'passage', x1: PASSAGE_RIGHT_EYE_X + LOUSE_PEN_GAP, x2: LOUSE_PEN_END, count: 2, refill: PASSAGE_RIGHT_EYE_X },
  { on: 'passage', x1: PASSAGE_LEFT_EYE_X + LOUSE_PEN_GAP, x2: PASSAGE_RIGHT_EYE_X - LOUSE_PEN_GAP, count: 5 }
]
//
// The blind newt's pen in the upper corridor right of its left stalk-eye:
// the stretch round the deep two-mouthed burrow on the hill's flat top
// there (cave-burrow.js, its mouths at 1390 and 1530 — a ball rolls into
// them easily), wide enough for it to come out of either mouth all the
// way; `count` newts live there, never go past its ends, never climb,
// often hide down that burrow — kept for them alone — and come out at
// the hero the moment he steps into it (cave-newt.js keepWithin).
//
export const NEWT_PEN = { on: 'passage', x1: 1220, x2: 1700, count: 1 }
export const LANTERN = { x: 195, y: BANK_Y, on: HALL_FLOOR_ID }
//
// Bounds for ambient fireflies: the hall under its ceiling.
//
export const FIREFLY_BOUNDS = { x1: 70, y1: 360, x2: WORLD_W - 70, y2: LAKE_SURFACE_Y - 20 }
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
 * A world Y under the hall as it was drawn, moved down as the slabs over
 * it have grown (see HALL_GROW): by HALL_GROW under HALL_LINE (the upper
 * corridor's), by PASSAGE_GROW more under PASSAGE_LINE (the lower one's);
 * above them as it is.
 * @param {number} y - Y as drawn
 * @returns {number} World Y
 */
export function grownY(y) {
  return y + (y > HALL_LINE ? HALL_GROW : 0) + (y > PASSAGE_LINE ? PASSAGE_GROW : 0)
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
  return WORLD_W - WALL_COLLIDE_W - WALL_ART_INSET - wallWave(y, RIGHT_WALL_SEED)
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
//
// A shaft float's X in the left or right column, `dx` px toward the
// shaft's middle.
//
function shaftL(dx) {
  return SHAFT_X1 + SHAFT_L_IN + dx
}
//
// A stone step's X in the burrows' shaft: `side` -1 / 1 for its left /
// right column, 0 for its middle.
//
function shaftStep(side) {
  return (BURROW_SHAFT[0] + BURROW_SHAFT[1]) / 2 + (side < 0 ? -SHAFT_STEP_DX.left : side * SHAFT_STEP_DX.right)
}
function shaftR(dx) {
  return WORLD_W - SHAFT_R_IN - dx
}
//
// The middle between the right shaft's two columns.
//
function shaftMid() {
  return (shaftL(0) + shaftR(0)) / 2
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
