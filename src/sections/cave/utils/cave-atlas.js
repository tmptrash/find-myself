import { loadPictureCopy, expandPicture } from '../../forest/utils/forest-picture.js'
import { loadForestGroundElements, forestBuriedElements } from '../../forest/utils/forest-ground-element.js'
import * as GroundDarkening from '../../../utils/ground-darkening.js'
import { CAVE_CFG } from '../cfg.js'
import * as Tone from './cave-plant-tone.js'
//
// The cave's painted art cut into named pieces. The soil the cave is built
// of: ground_block.png (a block of soil, tiled), ground_top.png (two long
// top strips the hero walks on), corners.png (the soil's top, side and
// bottom edges, its corners, a rising and a falling top), ground_stones.png
// and stones.png (stones laid into the soil), joints_ground_stones.png
// (arcs that bed a ground stone, heaps at its foot) and joints.png (the
// same for the stones of stones.png: heaps, long beds, and loose wedges
// and patches); plants.png (plants growing up, out of a wall sideways and
// hanging down) and plants2.png (more of each kind: upB, sideB, hangB,
// sproutB, tinyB), roots.png (roots hanging from soil, their strands
// drawn together at each one's top: root), small_plants.png (a kit of
// greenery without soil, to be put together on the platforms: moss
// cushions kitMoss, leafy plants and grass tufts kitLeaf, hanging vines
// kitVine, tiny sprouts kitSprout),
// platforms.png (short soil platforms hanging in the
// air), runner.png (the runner insect taken apart: its body, head, tail
// leaf, two feelers, and per pair of legs a hip ball, a thigh, a shin and
// a clawed foot, rear pair first; its neck is a second cut of a shin),
// mushroom.png (the lantern mushroom, its cap and stem full of holes),
// strider.png (the water strider taken apart: its body under its wings,
// its head with one big eye, a feeler — the sheet's right one, the left
// one is its mirror —, a bent femur and a straight tibia), creature.png
// (the lake's giant taken apart: its body — bent as a mesh — with the
// sockets of its paddles, and the front and the hind paddle),
// haggy_waggy.png (the climber taken apart: its bald head three times —
// side on, turned half way toward the eye, and face on —, one arm with a
// three-clawed hand, and a button that rides the arms' skin),
// the burrows' animals taken apart (cave-eco.js), each its body and one
// thigh and one shin per leg: aphid_light.png (the glowing aphid: its
// spotted dome with its head, two feelers), worm.png
// (the earthworm, one long ringed body), woodlouse.png (the woodlouse:
// its plated shell and its head), triton_no_eyes.png (the blind newt:
// the body with its head and tail, per leg a hand too, its four feathery
// gills), slug.png (the slug on the chamber's prong, whole),
// jumpers.png (two flying insects taken apart: the grasshopper —
// cave-hopper.js: its body with its eye, a big and a small wing, two
// feathery feelers, its jumping leg's femur, toothed tibia and clawed
// foot, the joints' balls, and of its two walking pairs a thigh, a shin
// and a clawed foot each — and the fly — cave-fly.js: its domed body
// with its eyes, a wing, two forked feelers, a thigh and two shins),
// plant_left.png (the lurker plant under the left bank taken apart: its
// upper and lower jaw, an eye on its stalk, its long scaled neck with the
// collar at its top, the rosette of leaves it grows out of and one leaf
// of it on its own),
// plant_mid.png (the pad plant in the lake: stems up from the bed to a
// flat crown of round leaves lying on the water), plant_right.png (the
// trumpeter: a body in a ring of leaves with two eyes, a stalk and a
// funnel on it), plants_big.png (big plants painted on white: clumps
// growing up — upC; not those grown on a rock: their rock runs on into
// their neighbours' and is cut off flat —, ones hanging down from a mossy
// cushion — hangC —,
// small ones — sproutC; its white cleared as a checker's) and
// plants_big2.png (big plants growing up — upD — and small ones —
// sproutD), stones_all.png (the stones in the soil and on its tops, from
// pebbles to boulders: soilStone) and soil_roots.png (the big roots lying
// in the soil: soilRoot, see cave-soil-roots.js); plus
// the forest's buried elements
// (bones, fossils, shells: elements_ground.png, cut by the forest).
//
// The sheets are not clean, so each is prepared as it is cut: faint haze
// and fringes at low alpha are remapped away (below lo gone, above hi
// solid), the soil sheets' colour is pulled to the block's (their own
// soil is lighter), the white haze corners.png fades into is turned into
// transparency, and a stone or a patch keeps only its own island (a
// neighbour reaching into its box is cleared). Two sheets came with no
// transparency at all, a white-and-grey checkerboard painted behind their
// parts (`checker`): what of it reaches a piece's box edge is cleared —
// every pixel grey enough (its channels within CHECKER_SAT of one
// another) and light enough (none under CHECKER_LUM) that joins the edge
// through such pixels; the parts' own light spots, shut in by their
// colour, stay. On a sheet with `gaps` the checker shut in between a
// plant's stems and leaves goes too: a region of such pixels is a gap when
// it is flat white (GAP_WHITE of it has no channel under GAP_WHITE_LUM) and
// dark paint rings it (the middle lightness of what lies GAP_RING px round
// it is under GAP_RING_LUM) — a lit spot of a part shades off into light
// paint. A gap takes with it its pale fringe: the px next to it lighter
// than GAP_FRINGE_LUM. Pieces are plain canvases,
// cached per page (they do not belong to a Kaplay instance); the bakes
// that use them carry the grain.
//
const SHEET = {
  PLANTS: 'plants',
  PLANTS2: 'plants2',
  ROOTS: 'roots',
  SMALL: 'smallPlants',
  ROCKS: 'rocks',
  GROUND_STONES: 'groundStones',
  JOINTS: 'joints',
  GROUND_JOINTS: 'groundJoints',
  CORNERS: 'corners',
  FLOATS: 'floats',
  TOP: 'top',
  RUNNER: 'runner',
  MUSHROOM: 'mushroom',
  STRIDER: 'strider',
  CREATURE: 'creature',
  LURKER: 'lurker',
  PADS: 'pads',
  TRUMPET: 'trumpet',
  HAGGY: 'haggy',
  APHID_LIGHT: 'aphidLight',
  WORM: 'worm',
  WOODLOUSE: 'woodlouse',
  NEWT_BLIND: 'newtBlind',
  SLUG: 'slug',
  JUMPERS: 'jumpers',
  BIG: 'plantsBig',
  BIG2: 'plantsBig2',
  SOIL_STONES: 'soilStones',
  SOIL_ROOTS: 'soilRoots',
  DIRTY_SHROOMS: 'dirtyShrooms'
}
//
// Per sheet: its file, its alpha remap [lo, hi], whether its colour is
// pulled to the soil block's, whether its white haze is turned into
// transparency (`dewhite`: the outer band in px, see OUTER_SIDES), how much its fades are shortened (alpha to that power: a
// long soft fade over the textured block reads as a flat veil), and the
// island a piece keeps: solid from `alpha` up, with `keep` px of soft
// edge round it. The greenery kit's plants have leaves standing apart
// from their stems: a kit piece keeps all within SMALL_KEEP px of its
// biggest island (as it was cut out of the sheet), not only its soft edge.
// The big plants' sheets are packed tight, their leaves reaching past
// their boxes and into their neighbours' (`seams`, see parted).
//
const SMALL_KEEP = 14
//
// A sheet marked `copy` (its creatures and plants painted big, kept as a
// small compact copy: scripts/compact-assets.js) is not drawn back to its
// original's size as it loads (loadPictureCopy): a piece of it is cut and
// prepared in the copy's own pixels (its isolating `keep` scaled with it,
// a pixel at the least) and only then drawn out to its size in the
// original's — 4 to 100 times fewer pixels read and worked through, no
// sheet at its full size held at all. Its edges come out a little softer
// than cut from the sheet drawn out first.
//
// A piece of a sheet with `seams` is cut SEAM_REACH px wider all round
// than its box and parted from its neighbours at each side along a seam
// instead of the box's straight edge (a leaf reaching past the box was
// cut off flat): the path, a px a step along that side (a px across at
// most a step), within SEAM_REACH px of its edge, that crosses the least
// of the sheet's solid px (from the isolating alpha; SEAM_FREE of one
// out of the box's own span along the side: the next row's ground), the
// nearest the edge of those (SEAM_DRIFT a px off it a step). All past it
// is cleared and the piece cropped to what is left. A side within
// SEAM_REACH of the sheet's own edge keeps the sheet's edge. Such a piece
// keeps only SEAM_KEEP px round its own island (the specks of its
// neighbours' leaves left on its side of a seam go).
//
const SEAM_REACH = 24
const SEAM_KEEP = 6
const SEAM_FREE = 0.2
const SEAM_DRIFT = 0.0005
const SIDES = [
  { edge: 'x1', from: 'y1', to: 'y2', across: 'x', back: true },
  { edge: 'x2', from: 'y1', to: 'y2', across: 'x', back: false },
  { edge: 'y1', from: 'x1', to: 'x2', across: 'y', back: true },
  { edge: 'y2', from: 'x1', to: 'x2', across: 'y', back: false }
]
const SHEETS = {
  [SHEET.PLANTS]: { url: 'cave0/compact/plants.webp', alpha: [40, 200] },
  [SHEET.PLANTS2]: { url: 'cave0/compact/plants2.webp', alpha: [40, 200], isolate: { alpha: 20, keep: 4 } },
  [SHEET.ROOTS]: { url: 'cave0/compact/roots.webp', alpha: [40, 200], isolate: { alpha: 20, keep: 4 } },
  [SHEET.SMALL]: { url: 'cave0/compact/small_plants.webp', alpha: [40, 200], isolate: { alpha: 20, keep: SMALL_KEEP } },
  [SHEET.ROCKS]: { url: 'cave0/compact/stones.webp', alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.GROUND_STONES]: { url: 'cave0/compact/ground_stones.webp', alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.JOINTS]: { url: 'cave0/compact/joints.webp', alpha: [6, 170], soil: true, isolate: { alpha: 100, keep: 8 } },
  [SHEET.GROUND_JOINTS]: { url: 'cave0/compact/joints_ground_stones.webp', alpha: [6, 170], soil: true, isolate: { alpha: 100, keep: 8 } },
  [SHEET.CORNERS]: { url: 'cave0/compact/corners.webp', soil: true, dewhite: 30, sharpen: 2.5 },
  [SHEET.FLOATS]: { url: 'cave0/compact/platforms.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.TOP]: { url: 'cave0/compact/ground_top.webp', alpha: [6, 250], soil: true, dewhite: 170, sharpen: 3 },
  [SHEET.RUNNER]: { url: 'cave0/compact/runner.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.MUSHROOM]: { url: 'cave0/compact/mushroom.webp', copy: true, alpha: [40, 200] },
  [SHEET.DIRTY_SHROOMS]: { url: 'cave0/compact/dirty_mushrooms.webp', copy: true, alpha: [40, 200] },
  [SHEET.STRIDER]: { url: 'cave0/compact/strider.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.CREATURE]: { url: 'cave0/compact/creature.webp', copy: true, alpha: [8, 240], isolate: { alpha: 40, keep: 3 } },
  [SHEET.LURKER]: { url: 'cave0/compact/plant_left.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.PADS]: { url: 'cave0/compact/plant_mid.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.TRUMPET]: { url: 'cave0/compact/plant_right.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.HAGGY]: { url: 'cave0/compact/haggy_waggy.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 3 } },
  [SHEET.APHID_LIGHT]: { url: 'cave0/compact/aphid_light.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.WORM]: { url: 'cave0/compact/worm.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.WOODLOUSE]: { url: 'cave0/compact/woodlouse.webp', copy: true, checker: true, isolate: { alpha: 128, keep: 1 } },
  [SHEET.NEWT_BLIND]: { url: 'cave0/compact/triton_no_eyes.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.SLUG]: { url: 'cave0/compact/slug.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.JUMPERS]: { url: 'cave0/compact/jumpers.webp', copy: true, alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.BIG]: { url: 'cave0/compact/plants_big.webp', alpha: [40, 200], checker: true, gaps: true, isolate: { alpha: 20, keep: SEAM_KEEP }, seams: SEAM_REACH },
  [SHEET.BIG2]: { url: 'cave0/compact/plants_big2.webp', alpha: [40, 200], isolate: { alpha: 20, keep: SEAM_KEEP }, seams: SEAM_REACH },
  [SHEET.SOIL_STONES]: { url: 'cave0/compact/stones_all.webp', alpha: [40, 200], isolate: { alpha: 128, keep: 2 } },
  [SHEET.SOIL_ROOTS]: { url: 'cave0/compact/soil_roots.webp', alpha: [40, 200], isolate: { alpha: 20, keep: 4 } }
}
const BLOCK_URL = 'cave0/compact/ground_block.webp'
const FLOWERS_URL = 'cave0/compact/dry_flowers.webp'
//
// The painted burrows (cave-burrow.js ARTS) by name: the pit under the
// depths' stalk-eye (hole0.png), the newts' burrow on the slope left of
// the passage's pool (hole1.png), the woodlice's tunnel from the crest
// under that pool (hole2.png), the newts' burrow in the corridor
// (hole3.png) and the earthworms' three nets of tunnels side by side
// (worm_holes.png: cave-burrow.js WORM_NETS) — loaded with the rest.
//
const HOLE_URLS = { pit: 'cave0/compact/hole0.webp', slope: 'cave0/compact/hole1.webp', tunnel: 'cave0/compact/hole2.webp', corridor: 'cave0/compact/hole3.webp', worms: 'cave0/compact/worm_holes.webp' }
const BYTE_MAX = 255
const HALF_SHARE = 0.5
const RGBA = 4
const CHECKER_SAT = 18
const CHECKER_LUM = 170
const GAP_LEAST_PX = 12
const GAP_WHITE = 0.4
const GAP_WHITE_LUM = 225
const GAP_RING = 3
const GAP_RING_LUM = 150
const GAP_FRINGE_LUM = 175
//
// Soil colour match: a sheet's soil is its opaque pixels darker than
// SOIL_LUM_MAX (every SAMPLE_STEP-th pixel read); its mean is pulled onto
// the block's mean.
//
const SOIL_ALPHA_MIN = 240
const SOIL_LUM_MAX = 130
const SAMPLE_STEP = 7
//
// White haze into transparency: a pixel is read as the sheet's soil mixed
// with white — its white share from how far its luminance lies above the
// soil's toward white. Within the sheet's outer band (px) of a piece's
// ragged outer sides (OUTER_SIDES) an opaque pixel (alpha from HAZE_ALPHA
// up) is the soil's own lit lump and is kept as it is, less and less so
// over OUTER_SOFT px past the band. The white is taken
// out of its colour (the share kept at least WHITE_KEEP) and it loses
// alpha by (1 - share × WHITE_ALPHA_GAIN)^WHITE_FADE_POW. The top strips'
// fades are lighter dust and are cleared the same way.
//
const HAZE_ALPHA = 240
const OUTER_SOFT = 30
const WHITE_FADE_POW = 3
const WHITE_ALPHA_GAIN = 2
const WHITE_KEEP = 0.15
const OUTER_SIDES = {
  top0: 't',
  top1: 't',
  edgeT: 't',
  edgeL: 'l',
  edgeR: 'r',
  edgeB: 'b',
  slopeUp: 'tr',
  slopeDown: 'tl',
  cornerTL: 'tl',
  cornerTR: 'tr',
  cornerBL: 'bl',
  cornerBR: 'br'
}
//
// A soil sheet's see-through pixels (its fades) are lighter dust over
// nothing; their colour goes toward the block's the more see-through they
// are: weight 1 - alpha^FADE_POW (SOIL_FADE: that weight for each whole
// alpha, as most pixels have it — a power a pixel was a tenth of a
// second of every level's loading).
//
const FADE_POW = 2.5
const SOIL_FADE = Float64Array.from({ length: BYTE_MAX + 1 }, (_, alpha) => 1 - Math.pow(alpha / BYTE_MAX, FADE_POW))
//
// A pixel this opaque counts as solid in a piece's outline.
//
const SOLID_ALPHA = 128
//
// Pieces: sheet, then x, y, w, h of the piece on its sheet (found by
// cutting the sheet's solid parts into islands). The soil edges: edgeT /
// edgeL / edgeR / edgeB have their ragged face on the top / left / right /
// bottom and fade into the soil on the other side; a corner (cornerTL...)
// is ragged on its two outer sides; slopeUp / slopeDown are top edges
// rising / falling to the right. Joints: jointMound (heaps), jointBed
// (long beds) for stones.png;
// groundArc (arcs, bedding a stone upside down) and groundHeap (heaps)
// for ground_stones.png. float: soil platforms of platforms.png that
// hang in the air, narrowest first — three lumps (the last two hanging
// to a point), a wide one with a crater in its top, a dish, a slope, one
// with drips hanging under it, an arch, a block (the sheet's two long
// thin ledges are left out: as narrow as a float is they would be a
// sliver).
//
const PIECES = {
  top0: [SHEET.TOP, 5, 39, 2162, 306],
  top1: [SHEET.TOP, 5, 402, 2162, 302],
  edgeT: [SHEET.CORNERS, 17, 168, 373, 212],
  edgeL: [SHEET.CORNERS, 420, 75, 179, 378],
  edgeR: [SHEET.CORNERS, 737, 73, 181, 377],
  edgeB: [SHEET.CORNERS, 951, 254, 378, 206],
  slopeUp: [SHEET.CORNERS, 1362, 136, 397, 274],
  cornerTL: [SHEET.CORNERS, 24, 516, 311, 319],
  cornerTR: [SHEET.CORNERS, 381, 516, 287, 322],
  cornerBL: [SHEET.CORNERS, 702, 517, 294, 315],
  cornerBR: [SHEET.CORNERS, 1032, 523, 290, 307],
  slopeDown: [SHEET.CORNERS, 1355, 527, 404, 283],
  rock0: [SHEET.ROCKS, 18, 13, 289, 232],
  rock1: [SHEET.ROCKS, 349, 29, 133, 78],
  rock2: [SHEET.ROCKS, 468, 13, 392, 231],
  rock3: [SHEET.ROCKS, 887, 27, 175, 122],
  rock4: [SHEET.ROCKS, 1118, 12, 391, 245],
  rock5: [SHEET.ROCKS, 328, 129, 105, 70],
  rock6: [SHEET.ROCKS, 754, 173, 209, 114],
  rock7: [SHEET.ROCKS, 1023, 134, 69, 43],
  rock8: [SHEET.ROCKS, 205, 233, 160, 81],
  rock9: [SHEET.ROCKS, 372, 231, 160, 143],
  rock10: [SHEET.ROCKS, 977, 203, 173, 117],
  rock11: [SHEET.ROCKS, 20, 282, 162, 106],
  rock12: [SHEET.ROCKS, 547, 278, 155, 96],
  rock13: [SHEET.ROCKS, 1183, 241, 114, 91],
  rock14: [SHEET.ROCKS, 1298, 261, 220, 155],
  rock15: [SHEET.ROCKS, 136, 339, 211, 174],
  rock16: [SHEET.ROCKS, 583, 320, 384, 230],
  rock17: [SHEET.ROCKS, 856, 300, 97, 52],
  rock18: [SHEET.ROCKS, 1062, 344, 208, 168],
  rock19: [SHEET.ROCKS, 362, 401, 187, 104],
  rock20: [SHEET.ROCKS, 967, 362, 81, 49],
  rock21: [SHEET.ROCKS, 13, 422, 98, 91],
  rock22: [SHEET.ROCKS, 992, 461, 65, 47],
  rock23: [SHEET.ROCKS, 1239, 444, 283, 193],
  rock24: [SHEET.ROCKS, 272, 519, 181, 93],
  rock25: [SHEET.ROCKS, 490, 535, 92, 64],
  rock26: [SHEET.ROCKS, 797, 535, 259, 224],
  rock27: [SHEET.ROCKS, 37, 539, 189, 169],
  rock28: [SHEET.ROCKS, 563, 576, 227, 129],
  rock29: [SHEET.ROCKS, 1087, 542, 111, 59],
  rock30: [SHEET.ROCKS, 241, 636, 76, 69],
  rock31: [SHEET.ROCKS, 316, 627, 233, 150],
  rock32: [SHEET.ROCKS, 1072, 631, 201, 114],
  rock33: [SHEET.ROCKS, 1324, 637, 187, 129],
  rock34: [SHEET.ROCKS, 22, 744, 289, 234],
  rock35: [SHEET.ROCKS, 29, 736, 91, 58],
  rock36: [SHEET.ROCKS, 553, 731, 139, 96],
  rock37: [SHEET.ROCKS, 723, 720, 69, 55],
  rock38: [SHEET.ROCKS, 977, 750, 143, 93],
  rock39: [SHEET.ROCKS, 1222, 740, 99, 53],
  rock40: [SHEET.ROCKS, 338, 792, 74, 51],
  rock41: [SHEET.ROCKS, 344, 816, 236, 176],
  rock42: [SHEET.ROCKS, 606, 816, 203, 142],
  rock43: [SHEET.ROCKS, 829, 784, 110, 65],
  rock44: [SHEET.ROCKS, 1209, 784, 304, 215],
  rock45: [SHEET.ROCKS, 874, 867, 207, 132],
  rock46: [SHEET.ROCKS, 1097, 841, 128, 80],
  rock47: [SHEET.ROCKS, 249, 945, 78, 42],
  rock48: [SHEET.ROCKS, 772, 921, 74, 45],
  ground0: [SHEET.GROUND_STONES, 8, 9, 259, 202],
  ground1: [SHEET.GROUND_STONES, 268, 22, 79, 60],
  ground2: [SHEET.GROUND_STONES, 327, 23, 229, 138],
  ground3: [SHEET.GROUND_STONES, 573, 16, 54, 39],
  ground4: [SHEET.GROUND_STONES, 619, 24, 158, 164],
  ground5: [SHEET.GROUND_STONES, 797, 22, 53, 38],
  ground6: [SHEET.GROUND_STONES, 843, 9, 181, 136],
  ground7: [SHEET.GROUND_STONES, 1067, 21, 79, 65],
  ground8: [SHEET.GROUND_STONES, 1133, 10, 202, 170],
  ground9: [SHEET.GROUND_STONES, 1363, 23, 90, 62],
  ground10: [SHEET.GROUND_STONES, 1437, 14, 228, 162],
  ground11: [SHEET.GROUND_STONES, 1004, 111, 107, 70],
  ground12: [SHEET.GROUND_STONES, 281, 157, 52, 39],
  ground13: [SHEET.GROUND_STONES, 530, 121, 81, 62],
  ground14: [SHEET.GROUND_STONES, 784, 124, 45, 36],
  ground15: [SHEET.GROUND_STONES, 941, 143, 42, 30],
  ground16: [SHEET.GROUND_STONES, 1344, 123, 66, 44],
  ground17: [SHEET.GROUND_STONES, 18, 228, 62, 52],
  ground18: [SHEET.GROUND_STONES, 177, 214, 97, 66],
  ground19: [SHEET.GROUND_STONES, 303, 223, 69, 56],
  ground20: [SHEET.GROUND_STONES, 395, 187, 134, 95],
  ground21: [SHEET.GROUND_STONES, 575, 194, 89, 75],
  ground22: [SHEET.GROUND_STONES, 686, 216, 43, 35],
  ground23: [SHEET.GROUND_STONES, 751, 188, 80, 65],
  ground24: [SHEET.GROUND_STONES, 847, 179, 94, 79],
  ground25: [SHEET.GROUND_STONES, 958, 222, 50, 40],
  ground26: [SHEET.GROUND_STONES, 1032, 203, 94, 71],
  ground27: [SHEET.GROUND_STONES, 1149, 216, 65, 44],
  ground28: [SHEET.GROUND_STONES, 1227, 193, 124, 85],
  ground29: [SHEET.GROUND_STONES, 1374, 184, 141, 91],
  ground30: [SHEET.GROUND_STONES, 1525, 228, 39, 30],
  ground31: [SHEET.GROUND_STONES, 1582, 198, 77, 68],
  ground32: [SHEET.GROUND_STONES, 14, 291, 101, 99],
  ground33: [SHEET.GROUND_STONES, 102, 240, 48, 39],
  ground34: [SHEET.GROUND_STONES, 541, 258, 32, 30],
  ground35: [SHEET.GROUND_STONES, 669, 273, 179, 142],
  ground36: [SHEET.GROUND_STONES, 872, 281, 78, 68],
  ground37: [SHEET.GROUND_STONES, 971, 288, 31, 24],
  ground38: [SHEET.GROUND_STONES, 1125, 287, 97, 70],
  ground39: [SHEET.GROUND_STONES, 1332, 289, 40, 33],
  ground40: [SHEET.GROUND_STONES, 1368, 286, 184, 133],
  ground41: [SHEET.GROUND_STONES, 142, 300, 125, 98],
  ground42: [SHEET.GROUND_STONES, 285, 302, 38, 33],
  ground43: [SHEET.GROUND_STONES, 343, 300, 92, 65],
  ground44: [SHEET.GROUND_STONES, 465, 301, 77, 54],
  ground45: [SHEET.GROUND_STONES, 575, 298, 85, 59],
  ground46: [SHEET.GROUND_STONES, 994, 303, 99, 71],
  ground47: [SHEET.GROUND_STONES, 1255, 311, 56, 42],
  ground48: [SHEET.GROUND_STONES, 1582, 302, 76, 56],
  ground49: [SHEET.GROUND_STONES, 14, 414, 70, 51],
  ground50: [SHEET.GROUND_STONES, 105, 400, 45, 33],
  ground51: [SHEET.GROUND_STONES, 179, 417, 53, 35],
  ground52: [SHEET.GROUND_STONES, 271, 372, 116, 88],
  ground53: [SHEET.GROUND_STONES, 402, 402, 29, 27],
  ground54: [SHEET.GROUND_STONES, 449, 371, 130, 87],
  ground55: [SHEET.GROUND_STONES, 604, 392, 48, 36],
  ground56: [SHEET.GROUND_STONES, 844, 385, 47, 40],
  ground57: [SHEET.GROUND_STONES, 913, 370, 91, 74],
  ground58: [SHEET.GROUND_STONES, 1021, 399, 32, 24],
  ground59: [SHEET.GROUND_STONES, 1079, 373, 78, 61],
  ground60: [SHEET.GROUND_STONES, 1197, 375, 55, 38],
  ground61: [SHEET.GROUND_STONES, 1279, 379, 70, 58],
  ground62: [SHEET.GROUND_STONES, 1551, 386, 39, 32],
  ground63: [SHEET.GROUND_STONES, 1614, 399, 41, 31],
  ground64: [SHEET.GROUND_STONES, 63, 468, 142, 101],
  ground65: [SHEET.GROUND_STONES, 225, 469, 75, 61],
  ground66: [SHEET.GROUND_STONES, 333, 466, 94, 58],
  ground67: [SHEET.GROUND_STONES, 528, 464, 106, 84],
  ground68: [SHEET.GROUND_STONES, 648, 445, 67, 49],
  ground69: [SHEET.GROUND_STONES, 755, 421, 57, 37],
  ground70: [SHEET.GROUND_STONES, 812, 453, 133, 114],
  ground71: [SHEET.GROUND_STONES, 975, 455, 100, 66],
  ground72: [SHEET.GROUND_STONES, 1106, 458, 54, 41],
  ground73: [SHEET.GROUND_STONES, 1187, 439, 112, 97],
  ground74: [SHEET.GROUND_STONES, 1332, 450, 73, 51],
  ground75: [SHEET.GROUND_STONES, 1439, 423, 86, 63],
  ground76: [SHEET.GROUND_STONES, 1500, 456, 160, 133],
  ground77: [SHEET.GROUND_STONES, 16, 493, 37, 27],
  ground78: [SHEET.GROUND_STONES, 361, 530, 165, 110],
  ground79: [SHEET.GROUND_STONES, 455, 483, 45, 30],
  ground80: [SHEET.GROUND_STONES, 724, 491, 66, 41],
  ground81: [SHEET.GROUND_STONES, 1014, 533, 191, 110],
  ground82: [SHEET.GROUND_STONES, 1378, 518, 96, 77],
  ground83: [SHEET.GROUND_STONES, 14, 569, 47, 36],
  ground84: [SHEET.GROUND_STONES, 166, 565, 79, 53],
  ground85: [SHEET.GROUND_STONES, 275, 547, 67, 55],
  ground86: [SHEET.GROUND_STONES, 565, 578, 47, 31],
  ground87: [SHEET.GROUND_STONES, 631, 545, 120, 84],
  ground88: [SHEET.GROUND_STONES, 778, 562, 46, 31],
  ground89: [SHEET.GROUND_STONES, 901, 571, 37, 36],
  ground90: [SHEET.GROUND_STONES, 954, 550, 44, 35],
  ground91: [SHEET.GROUND_STONES, 1237, 577, 53, 38],
  ground92: [SHEET.GROUND_STONES, 1297, 539, 55, 36],
  ground93: [SHEET.GROUND_STONES, 13, 610, 191, 133],
  ground94: [SHEET.GROUND_STONES, 224, 631, 72, 51],
  ground95: [SHEET.GROUND_STONES, 335, 637, 44, 31],
  ground96: [SHEET.GROUND_STONES, 481, 631, 102, 76],
  ground97: [SHEET.GROUND_STONES, 614, 642, 37, 27],
  ground98: [SHEET.GROUND_STONES, 687, 654, 64, 60],
  ground99: [SHEET.GROUND_STONES, 779, 600, 129, 99],
  ground100: [SHEET.GROUND_STONES, 943, 625, 69, 48],
  ground101: [SHEET.GROUND_STONES, 1175, 638, 93, 66],
  ground102: [SHEET.GROUND_STONES, 1291, 614, 167, 116],
  ground103: [SHEET.GROUND_STONES, 1480, 611, 37, 28],
  ground104: [SHEET.GROUND_STONES, 1522, 626, 92, 78],
  ground105: [SHEET.GROUND_STONES, 1624, 599, 32, 25],
  ground106: [SHEET.GROUND_STONES, 288, 694, 62, 40],
  ground107: [SHEET.GROUND_STONES, 382, 671, 71, 57],
  ground108: [SHEET.GROUND_STONES, 595, 697, 67, 41],
  ground109: [SHEET.GROUND_STONES, 892, 691, 56, 38],
  ground110: [SHEET.GROUND_STONES, 973, 693, 93, 82],
  ground111: [SHEET.GROUND_STONES, 1080, 660, 62, 53],
  ground112: [SHEET.GROUND_STONES, 1461, 689, 56, 46],
  ground113: [SHEET.GROUND_STONES, 1625, 675, 36, 27],
  ground114: [SHEET.GROUND_STONES, 17, 749, 59, 38],
  ground115: [SHEET.GROUND_STONES, 54, 770, 138, 101],
  ground116: [SHEET.GROUND_STONES, 186, 744, 38, 32],
  ground117: [SHEET.GROUND_STONES, 239, 745, 77, 59],
  ground118: [SHEET.GROUND_STONES, 350, 748, 62, 38],
  ground119: [SHEET.GROUND_STONES, 448, 735, 113, 81],
  ground120: [SHEET.GROUND_STONES, 576, 765, 35, 36],
  ground121: [SHEET.GROUND_STONES, 639, 741, 152, 112],
  ground122: [SHEET.GROUND_STONES, 800, 727, 71, 53],
  ground123: [SHEET.GROUND_STONES, 876, 763, 69, 60],
  ground124: [SHEET.GROUND_STONES, 1080, 747, 50, 35],
  ground125: [SHEET.GROUND_STONES, 1150, 729, 146, 101],
  ground126: [SHEET.GROUND_STONES, 1326, 763, 54, 45],
  ground127: [SHEET.GROUND_STONES, 1406, 747, 64, 51],
  ground128: [SHEET.GROUND_STONES, 1474, 733, 182, 141],
  ground129: [SHEET.GROUND_STONES, 212, 824, 41, 28],
  ground130: [SHEET.GROUND_STONES, 246, 816, 150, 106],
  ground131: [SHEET.GROUND_STONES, 398, 808, 38, 28],
  ground132: [SHEET.GROUND_STONES, 527, 829, 86, 71],
  ground133: [SHEET.GROUND_STONES, 957, 811, 48, 35],
  ground134: [SHEET.GROUND_STONES, 1020, 803, 138, 115],
  ground135: [SHEET.GROUND_STONES, 1308, 837, 125, 82],
  ground136: [SHEET.GROUND_STONES, 13, 871, 60, 38],
  ground137: [SHEET.GROUND_STONES, 162, 880, 57, 40],
  ground138: [SHEET.GROUND_STONES, 427, 847, 71, 62],
  ground139: [SHEET.GROUND_STONES, 625, 874, 56, 46],
  ground140: [SHEET.GROUND_STONES, 727, 855, 93, 61],
  ground141: [SHEET.GROUND_STONES, 839, 863, 60, 46],
  ground142: [SHEET.GROUND_STONES, 918, 862, 75, 48],
  ground143: [SHEET.GROUND_STONES, 1181, 865, 71, 47],
  ground144: [SHEET.GROUND_STONES, 1264, 842, 37, 28],
  ground145: [SHEET.GROUND_STONES, 1455, 880, 36, 27],
  ground146: [SHEET.GROUND_STONES, 1598, 877, 50, 34],
  jointMound0: [SHEET.JOINTS, 11, 10, 257, 122],
  jointMound1: [SHEET.JOINTS, 287, 16, 180, 104],
  jointMound2: [SHEET.JOINTS, 485, 19, 188, 106],
  jointMound3: [SHEET.JOINTS, 697, 10, 199, 113],
  jointMound4: [SHEET.JOINTS, 909, 6, 227, 114],
  jointMound5: [SHEET.JOINTS, 1155, 22, 171, 99],
  jointMound6: [SHEET.JOINTS, 1379, 11, 208, 101],
  jointMound7: [SHEET.JOINTS, 1601, 25, 165, 86],
  jointMound8: [SHEET.JOINTS, 1226, 75, 250, 133],
  jointMound9: [SHEET.JOINTS, 23, 142, 161, 92],
  jointMound10: [SHEET.JOINTS, 196, 135, 151, 86],
  jointMound11: [SHEET.JOINTS, 365, 139, 145, 92],
  jointMound12: [SHEET.JOINTS, 530, 127, 144, 100],
  jointMound13: [SHEET.JOINTS, 688, 136, 104, 77],
  jointMound14: [SHEET.JOINTS, 811, 137, 172, 74],
  jointMound15: [SHEET.JOINTS, 1002, 135, 201, 85],
  jointMound16: [SHEET.JOINTS, 1496, 130, 244, 90],
  jointBed0: [SHEET.JOINTS, 563, 222, 358, 106],
  jointBed1: [SHEET.JOINTS, 1308, 222, 453, 104],
  jointBed2: [SHEET.JOINTS, 11, 251, 546, 115],
  jointBed3: [SHEET.JOINTS, 934, 250, 364, 109],
  jointBed4: [SHEET.JOINTS, 348, 337, 557, 117],
  jointBed5: [SHEET.JOINTS, 853, 346, 542, 127],
  jointBed6: [SHEET.JOINTS, 1409, 333, 349, 122],
  jointBed7: [SHEET.JOINTS, 12, 372, 372, 106],
  groundArc0: [SHEET.GROUND_JOINTS, 31, 15, 88, 35],
  groundArc1: [SHEET.GROUND_JOINTS, 144, 17, 75, 31],
  groundArc2: [SHEET.GROUND_JOINTS, 242, 17, 73, 36],
  groundArc3: [SHEET.GROUND_JOINTS, 331, 13, 73, 35],
  groundArc4: [SHEET.GROUND_JOINTS, 421, 15, 91, 39],
  groundArc5: [SHEET.GROUND_JOINTS, 531, 12, 110, 42],
  groundArc6: [SHEET.GROUND_JOINTS, 664, 12, 114, 44],
  groundArc7: [SHEET.GROUND_JOINTS, 796, 11, 103, 44],
  groundArc8: [SHEET.GROUND_JOINTS, 916, 10, 88, 40],
  groundArc9: [SHEET.GROUND_JOINTS, 1017, 8, 129, 55],
  groundArc10: [SHEET.GROUND_JOINTS, 1162, 8, 105, 63],
  groundArc11: [SHEET.GROUND_JOINTS, 1282, 9, 119, 46],
  groundArc12: [SHEET.GROUND_JOINTS, 1417, 7, 100, 51],
  groundArc13: [SHEET.GROUND_JOINTS, 1548, 10, 113, 49],
  groundArc14: [SHEET.GROUND_JOINTS, 1677, 8, 95, 55],
  groundArc15: [SHEET.GROUND_JOINTS, 1789, 8, 110, 50],
  groundArc16: [SHEET.GROUND_JOINTS, 17, 88, 58, 33],
  groundArc17: [SHEET.GROUND_JOINTS, 92, 78, 85, 42],
  groundArc18: [SHEET.GROUND_JOINTS, 191, 75, 93, 45],
  groundArc19: [SHEET.GROUND_JOINTS, 300, 72, 106, 54],
  groundArc20: [SHEET.GROUND_JOINTS, 422, 74, 111, 48],
  groundArc21: [SHEET.GROUND_JOINTS, 549, 75, 109, 48],
  groundArc22: [SHEET.GROUND_JOINTS, 676, 72, 127, 54],
  groundArc23: [SHEET.GROUND_JOINTS, 817, 73, 153, 60],
  groundArc24: [SHEET.GROUND_JOINTS, 986, 75, 140, 51],
  groundArc25: [SHEET.GROUND_JOINTS, 1153, 80, 125, 44],
  groundArc26: [SHEET.GROUND_JOINTS, 1295, 72, 136, 59],
  groundArc27: [SHEET.GROUND_JOINTS, 1449, 71, 139, 58],
  groundArc28: [SHEET.GROUND_JOINTS, 1619, 79, 134, 45],
  groundArc29: [SHEET.GROUND_JOINTS, 1774, 77, 123, 51],
  groundArc30: [SHEET.GROUND_JOINTS, 15, 148, 116, 53],
  groundArc31: [SHEET.GROUND_JOINTS, 147, 149, 103, 52],
  groundArc32: [SHEET.GROUND_JOINTS, 264, 149, 110, 51],
  groundArc33: [SHEET.GROUND_JOINTS, 392, 149, 123, 53],
  groundArc34: [SHEET.GROUND_JOINTS, 531, 149, 126, 52],
  groundArc35: [SHEET.GROUND_JOINTS, 673, 151, 131, 51],
  groundArc36: [SHEET.GROUND_JOINTS, 823, 142, 163, 70],
  groundArc37: [SHEET.GROUND_JOINTS, 999, 146, 149, 67],
  groundArc38: [SHEET.GROUND_JOINTS, 1165, 153, 154, 61],
  groundArc39: [SHEET.GROUND_JOINTS, 1333, 147, 177, 64],
  groundArc40: [SHEET.GROUND_JOINTS, 1525, 149, 175, 64],
  groundArc41: [SHEET.GROUND_JOINTS, 1713, 148, 184, 66],
  groundArc42: [SHEET.GROUND_JOINTS, 14, 228, 179, 69],
  groundArc43: [SHEET.GROUND_JOINTS, 390, 228, 179, 77],
  groundArc44: [SHEET.GROUND_JOINTS, 586, 224, 201, 89],
  groundArc45: [SHEET.GROUND_JOINTS, 808, 217, 206, 98],
  groundArc46: [SHEET.GROUND_JOINTS, 1033, 224, 172, 103],
  groundArc47: [SHEET.GROUND_JOINTS, 1599, 229, 155, 77],
  groundArc48: [SHEET.GROUND_JOINTS, 1772, 221, 134, 95],
  groundArc49: [SHEET.GROUND_JOINTS, 212, 236, 160, 61],
  groundArc50: [SHEET.GROUND_JOINTS, 1219, 234, 143, 83],
  groundArc51: [SHEET.GROUND_JOINTS, 1378, 237, 204, 63],
  groundArc52: [SHEET.GROUND_JOINTS, 14, 322, 109, 72],
  groundArc53: [SHEET.GROUND_JOINTS, 124, 329, 149, 63],
  groundArc54: [SHEET.GROUND_JOINTS, 290, 329, 150, 64],
  groundArc55: [SHEET.GROUND_JOINTS, 457, 326, 194, 84],
  groundArc56: [SHEET.GROUND_JOINTS, 668, 325, 208, 84],
  groundArc57: [SHEET.GROUND_JOINTS, 894, 324, 266, 70],
  groundArc58: [SHEET.GROUND_JOINTS, 1188, 326, 219, 89],
  groundArc59: [SHEET.GROUND_JOINTS, 1421, 321, 150, 98],
  groundArc60: [SHEET.GROUND_JOINTS, 1587, 329, 159, 71],
  groundArc61: [SHEET.GROUND_JOINTS, 1761, 325, 143, 68],
  groundArc62: [SHEET.GROUND_JOINTS, 13, 411, 185, 96],
  groundArc63: [SHEET.GROUND_JOINTS, 213, 409, 193, 108],
  groundArc64: [SHEET.GROUND_JOINTS, 1698, 410, 207, 113],
  groundArc65: [SHEET.GROUND_JOINTS, 426, 419, 198, 78],
  groundArc66: [SHEET.GROUND_JOINTS, 642, 416, 218, 85],
  groundArc67: [SHEET.GROUND_JOINTS, 878, 417, 219, 102],
  groundArc68: [SHEET.GROUND_JOINTS, 1114, 415, 152, 105],
  groundArc69: [SHEET.GROUND_JOINTS, 1288, 433, 168, 65],
  groundArc70: [SHEET.GROUND_JOINTS, 1473, 418, 199, 103],
  groundArc71: [SHEET.GROUND_JOINTS, 13, 526, 192, 126],
  groundArc72: [SHEET.GROUND_JOINTS, 212, 510, 237, 157],
  groundArc73: [SHEET.GROUND_JOINTS, 462, 515, 214, 105],
  groundArc74: [SHEET.GROUND_JOINTS, 692, 518, 276, 132],
  groundArc75: [SHEET.GROUND_JOINTS, 960, 520, 276, 174],
  groundArc76: [SHEET.GROUND_JOINTS, 1238, 519, 276, 164],
  groundArc77: [SHEET.GROUND_JOINTS, 1531, 524, 202, 142],
  groundArc78: [SHEET.GROUND_JOINTS, 1732, 535, 175, 117],
  groundHeap0: [SHEET.GROUND_JOINTS, 534, 649, 212, 70],
  groundHeap1: [SHEET.GROUND_JOINTS, 17, 669, 185, 55],
  groundHeap2: [SHEET.GROUND_JOINTS, 226, 687, 97, 44],
  groundHeap3: [SHEET.GROUND_JOINTS, 347, 655, 161, 66],
  groundHeap4: [SHEET.GROUND_JOINTS, 776, 669, 168, 59],
  groundHeap5: [SHEET.GROUND_JOINTS, 1001, 677, 121, 52],
  groundHeap6: [SHEET.GROUND_JOINTS, 1139, 668, 129, 53],
  groundHeap7: [SHEET.GROUND_JOINTS, 1305, 667, 147, 54],
  groundHeap8: [SHEET.GROUND_JOINTS, 1477, 672, 141, 47],
  groundHeap9: [SHEET.GROUND_JOINTS, 1647, 673, 137, 47],
  groundHeap10: [SHEET.GROUND_JOINTS, 1791, 679, 103, 39],
  groundHeap11: [SHEET.GROUND_JOINTS, 17, 768, 61, 34],
  groundHeap12: [SHEET.GROUND_JOINTS, 90, 756, 87, 45],
  groundHeap13: [SHEET.GROUND_JOINTS, 188, 756, 100, 46],
  groundHeap14: [SHEET.GROUND_JOINTS, 302, 752, 142, 51],
  groundHeap15: [SHEET.GROUND_JOINTS, 468, 740, 199, 67],
  groundHeap16: [SHEET.GROUND_JOINTS, 691, 738, 213, 69],
  groundHeap17: [SHEET.GROUND_JOINTS, 927, 740, 222, 70],
  groundHeap18: [SHEET.GROUND_JOINTS, 1174, 742, 208, 67],
  groundHeap19: [SHEET.GROUND_JOINTS, 1413, 729, 254, 77],
  groundHeap20: [SHEET.GROUND_JOINTS, 1696, 743, 197, 62],
  float0: [SHEET.FLOATS, 18, 64, 265, 162],
  float1: [SHEET.FLOATS, 949, 962, 287, 209],
  float2: [SHEET.FLOATS, 17, 951, 319, 250],
  float3: [SHEET.FLOATS, 365, 941, 551, 278],
  float4: [SHEET.FLOATS, 13, 735, 582, 183],
  float5: [SHEET.FLOATS, 657, 246, 586, 218],
  float6: [SHEET.FLOATS, 621, 700, 622, 227],
  float7: [SHEET.FLOATS, 16, 273, 628, 178],
  float8: [SHEET.FLOATS, 15, 472, 633, 236],
  upB0: [SHEET.PLANTS2, 2, 16, 172, 126],
  upB1: [SHEET.PLANTS2, 170, 26, 189, 118],
  upB2: [SHEET.PLANTS2, 360, 22, 148, 119],
  upB3: [SHEET.PLANTS2, 504, 15, 174, 126],
  upB4: [SHEET.PLANTS2, 681, 4, 183, 136],
  upB5: [SHEET.PLANTS2, 861, 12, 161, 129],
  upB6: [SHEET.PLANTS2, 1016, 33, 175, 109],
  upB7: [SHEET.PLANTS2, 1176, 7, 202, 144],
  upB8: [SHEET.PLANTS2, 1366, 21, 168, 112],
  upB9: [SHEET.PLANTS2, 4, 163, 155, 117],
  upB10: [SHEET.PLANTS2, 162, 164, 162, 114],
  upB11: [SHEET.PLANTS2, 331, 182, 133, 100],
  upB12: [SHEET.PLANTS2, 469, 159, 155, 122],
  upB13: [SHEET.PLANTS2, 625, 164, 139, 118],
  upB14: [SHEET.PLANTS2, 767, 167, 157, 114],
  upB15: [SHEET.PLANTS2, 926, 164, 134, 118],
  upB16: [SHEET.PLANTS2, 1071, 171, 137, 109],
  upB17: [SHEET.PLANTS2, 1212, 169, 157, 111],
  upB18: [SHEET.PLANTS2, 1368, 164, 164, 116],
  sideB0: [SHEET.PLANTS2, 3, 290, 146, 188],
  sideB1: [SHEET.PLANTS2, 152, 290, 121, 183],
  sideB2: [SHEET.PLANTS2, 276, 291, 122, 183],
  sideB3: [SHEET.PLANTS2, 408, 293, 141, 181],
  sideB4: [SHEET.PLANTS2, 561, 295, 131, 178],
  sideB5: [SHEET.PLANTS2, 702, 294, 120, 176],
  sideB6: [SHEET.PLANTS2, 839, 301, 147, 167],
  sideB7: [SHEET.PLANTS2, 996, 290, 135, 183],
  sideB8: [SHEET.PLANTS2, 1142, 292, 130, 180],
  sideB9: [SHEET.PLANTS2, 1279, 292, 137, 177],
  sideB10: [SHEET.PLANTS2, 1423, 295, 111, 173],
  hangB0: [SHEET.PLANTS2, 7, 483, 145, 225],
  hangB1: [SHEET.PLANTS2, 154, 481, 122, 237],
  hangB2: [SHEET.PLANTS2, 284, 479, 127, 238],
  hangB3: [SHEET.PLANTS2, 410, 483, 109, 226],
  hangB4: [SHEET.PLANTS2, 654, 478, 150, 228],
  hangB5: [SHEET.PLANTS2, 795, 481, 145, 237],
  hangB6: [SHEET.PLANTS2, 937, 481, 103, 229],
  hangB7: [SHEET.PLANTS2, 1045, 481, 119, 234],
  hangB8: [SHEET.PLANTS2, 1279, 485, 107, 227],
  hangB9: [SHEET.PLANTS2, 525, 484, 122, 239],
  hangB10: [SHEET.PLANTS2, 1167, 484, 107, 233],
  hangB11: [SHEET.PLANTS2, 1387, 484, 143, 234],
  upB19: [SHEET.PLANTS2, 4, 713, 147, 123],
  upB20: [SHEET.PLANTS2, 155, 716, 152, 119],
  upB21: [SHEET.PLANTS2, 309, 691, 119, 146],
  upB22: [SHEET.PLANTS2, 432, 721, 145, 115],
  upB23: [SHEET.PLANTS2, 581, 706, 128, 130],
  upB24: [SHEET.PLANTS2, 716, 697, 117, 138],
  upB25: [SHEET.PLANTS2, 838, 724, 134, 110],
  upB26: [SHEET.PLANTS2, 972, 699, 137, 137],
  upB27: [SHEET.PLANTS2, 1112, 712, 121, 123],
  upB28: [SHEET.PLANTS2, 1241, 714, 128, 122],
  upB29: [SHEET.PLANTS2, 1373, 722, 159, 116],
  sproutB0: [SHEET.PLANTS2, 7, 866, 93, 65],
  sproutB1: [SHEET.PLANTS2, 105, 861, 78, 71],
  sproutB2: [SHEET.PLANTS2, 190, 859, 79, 71],
  sproutB3: [SHEET.PLANTS2, 281, 860, 70, 75],
  sproutB4: [SHEET.PLANTS2, 361, 863, 101, 68],
  sproutB5: [SHEET.PLANTS2, 547, 865, 90, 67],
  sproutB6: [SHEET.PLANTS2, 645, 863, 85, 68],
  sproutB7: [SHEET.PLANTS2, 902, 865, 76, 64],
  sproutB8: [SHEET.PLANTS2, 986, 854, 74, 78],
  sproutB9: [SHEET.PLANTS2, 1068, 866, 75, 65],
  sproutB10: [SHEET.PLANTS2, 1151, 864, 94, 65],
  sproutB11: [SHEET.PLANTS2, 1258, 864, 73, 69],
  sproutB12: [SHEET.PLANTS2, 1349, 860, 65, 71],
  sproutB13: [SHEET.PLANTS2, 1423, 863, 101, 69],
  sproutB14: [SHEET.PLANTS2, 467, 873, 69, 59],
  sproutB15: [SHEET.PLANTS2, 736, 872, 87, 59],
  sproutB16: [SHEET.PLANTS2, 833, 871, 59, 61],
  tinyB0: [SHEET.PLANTS2, 7, 955, 64, 53],
  tinyB1: [SHEET.PLANTS2, 77, 957, 75, 52],
  tinyB2: [SHEET.PLANTS2, 165, 953, 58, 58],
  tinyB3: [SHEET.PLANTS2, 235, 961, 79, 48],
  tinyB4: [SHEET.PLANTS2, 323, 963, 51, 46],
  tinyB5: [SHEET.PLANTS2, 383, 958, 59, 51],
  tinyB6: [SHEET.PLANTS2, 452, 963, 49, 43],
  tinyB7: [SHEET.PLANTS2, 513, 954, 55, 56],
  tinyB8: [SHEET.PLANTS2, 580, 957, 63, 52],
  tinyB9: [SHEET.PLANTS2, 652, 954, 65, 55],
  tinyB10: [SHEET.PLANTS2, 726, 956, 56, 55],
  tinyB11: [SHEET.PLANTS2, 789, 963, 66, 46],
  tinyB12: [SHEET.PLANTS2, 863, 964, 60, 43],
  tinyB13: [SHEET.PLANTS2, 932, 958, 66, 50],
  tinyB14: [SHEET.PLANTS2, 1009, 954, 65, 58],
  tinyB15: [SHEET.PLANTS2, 1084, 958, 77, 51],
  tinyB16: [SHEET.PLANTS2, 1167, 963, 67, 46],
  tinyB17: [SHEET.PLANTS2, 1239, 958, 73, 52],
  tinyB18: [SHEET.PLANTS2, 1318, 956, 54, 55],
  tinyB19: [SHEET.PLANTS2, 1381, 956, 70, 54],
  tinyB20: [SHEET.PLANTS2, 1459, 955, 67, 55],
  root0: [SHEET.ROOTS, 9, 28, 192, 347],
  root1: [SHEET.ROOTS, 200, 30, 148, 331],
  root2: [SHEET.ROOTS, 358, 29, 181, 330],
  root3: [SHEET.ROOTS, 541, 30, 142, 340],
  root4: [SHEET.ROOTS, 690, 30, 183, 347],
  root5: [SHEET.ROOTS, 881, 29, 121, 344],
  root6: [SHEET.ROOTS, 1010, 28, 176, 339],
  root7: [SHEET.ROOTS, 1189, 30, 105, 343],
  root8: [SHEET.ROOTS, 1298, 31, 148, 342],
  root9: [SHEET.ROOTS, 8, 374, 115, 177],
  root10: [SHEET.ROOTS, 134, 373, 96, 193],
  root11: [SHEET.ROOTS, 246, 372, 121, 183],
  root12: [SHEET.ROOTS, 379, 371, 124, 191],
  root13: [SHEET.ROOTS, 517, 374, 106, 195],
  root14: [SHEET.ROOTS, 644, 373, 128, 203],
  root15: [SHEET.ROOTS, 776, 374, 145, 206],
  root16: [SHEET.ROOTS, 937, 374, 103, 197],
  root17: [SHEET.ROOTS, 1054, 372, 160, 192],
  root18: [SHEET.ROOTS, 1230, 376, 92, 194],
  root19: [SHEET.ROOTS, 1332, 381, 114, 181],
  root20: [SHEET.ROOTS, 10, 575, 134, 295],
  root21: [SHEET.ROOTS, 143, 578, 84, 234],
  root22: [SHEET.ROOTS, 211, 579, 124, 275],
  root23: [SHEET.ROOTS, 340, 577, 112, 290],
  root24: [SHEET.ROOTS, 450, 579, 142, 291],
  root25: [SHEET.ROOTS, 586, 577, 119, 280],
  root26: [SHEET.ROOTS, 705, 581, 174, 279],
  root27: [SHEET.ROOTS, 886, 577, 118, 282],
  root28: [SHEET.ROOTS, 1013, 581, 98, 249],
  root29: [SHEET.ROOTS, 1120, 577, 156, 293],
  root30: [SHEET.ROOTS, 1279, 579, 164, 311],
  root31: [SHEET.ROOTS, 9, 884, 78, 168],
  root32: [SHEET.ROOTS, 97, 882, 84, 184],
  root33: [SHEET.ROOTS, 194, 884, 80, 159],
  root34: [SHEET.ROOTS, 282, 881, 119, 194],
  root35: [SHEET.ROOTS, 413, 881, 101, 196],
  root36: [SHEET.ROOTS, 530, 882, 98, 191],
  root37: [SHEET.ROOTS, 648, 878, 95, 183],
  root38: [SHEET.ROOTS, 754, 883, 120, 193],
  root39: [SHEET.ROOTS, 887, 883, 112, 182],
  root40: [SHEET.ROOTS, 1017, 882, 92, 195],
  root41: [SHEET.ROOTS, 1126, 883, 107, 195],
  root42: [SHEET.ROOTS, 1248, 880, 94, 181],
  root43: [SHEET.ROOTS, 1350, 888, 94, 187],
  kitMoss0: [SHEET.SMALL, 33, 16, 245, 95],
  kitMoss1: [SHEET.SMALL, 295, 35, 169, 82],
  kitMoss2: [SHEET.SMALL, 480, 22, 161, 75],
  kitMoss3: [SHEET.SMALL, 657, 23, 184, 91],
  kitMoss4: [SHEET.SMALL, 861, 38, 155, 67],
  kitMoss5: [SHEET.SMALL, 1030, 16, 209, 105],
  kitMoss6: [SHEET.SMALL, 1259, 29, 166, 65],
  kitMoss7: [SHEET.SMALL, 459, 108, 104, 58],
  kitMoss8: [SHEET.SMALL, 714, 116, 78, 51],
  kitMoss9: [SHEET.SMALL, 1292, 98, 135, 88],
  kitMoss10: [SHEET.SMALL, 28, 124, 136, 62],
  kitMoss11: [SHEET.SMALL, 183, 131, 163, 54],
  kitMoss12: [SHEET.SMALL, 367, 127, 68, 40],
  kitMoss13: [SHEET.SMALL, 578, 120, 109, 58],
  kitMoss14: [SHEET.SMALL, 814, 123, 106, 44],
  kitMoss15: [SHEET.SMALL, 936, 118, 93, 52],
  kitMoss16: [SHEET.SMALL, 1060, 128, 72, 34],
  kitMoss17: [SHEET.SMALL, 1163, 139, 43, 32],
  kitMoss18: [SHEET.SMALL, 1230, 130, 39, 29],
  kitLeaf0: [SHEET.SMALL, 13, 225, 81, 50],
  kitLeaf1: [SHEET.SMALL, 106, 211, 95, 56],
  kitLeaf2: [SHEET.SMALL, 216, 203, 102, 69],
  kitLeaf3: [SHEET.SMALL, 333, 195, 88, 74],
  kitLeaf4: [SHEET.SMALL, 432, 187, 156, 94],
  kitLeaf5: [SHEET.SMALL, 600, 202, 92, 73],
  kitLeaf6: [SHEET.SMALL, 706, 181, 115, 103],
  kitLeaf7: [SHEET.SMALL, 839, 190, 154, 94],
  kitLeaf8: [SHEET.SMALL, 1003, 179, 119, 104],
  kitLeaf9: [SHEET.SMALL, 1129, 214, 82, 65],
  kitLeaf10: [SHEET.SMALL, 1222, 182, 89, 94],
  kitLeaf11: [SHEET.SMALL, 1316, 202, 118, 75],
  kitLeaf12: [SHEET.SMALL, 125, 289, 143, 85],
  kitLeaf13: [SHEET.SMALL, 272, 289, 132, 83],
  kitLeaf14: [SHEET.SMALL, 665, 293, 87, 80],
  kitLeaf15: [SHEET.SMALL, 742, 248, 33, 32],
  kitLeaf16: [SHEET.SMALL, 933, 295, 97, 79],
  kitLeaf17: [SHEET.SMALL, 13, 310, 66, 64],
  kitLeaf18: [SHEET.SMALL, 78, 327, 52, 48],
  kitLeaf19: [SHEET.SMALL, 416, 298, 82, 77],
  kitLeaf20: [SHEET.SMALL, 425, 352, 32, 23],
  kitLeaf21: [SHEET.SMALL, 513, 298, 139, 79],
  kitLeaf22: [SHEET.SMALL, 766, 305, 157, 77],
  kitLeaf23: [SHEET.SMALL, 1045, 305, 95, 69],
  kitLeaf24: [SHEET.SMALL, 1148, 301, 91, 71],
  kitLeaf25: [SHEET.SMALL, 1210, 341, 30, 30],
  kitLeaf26: [SHEET.SMALL, 1255, 317, 42, 55],
  kitLeaf27: [SHEET.SMALL, 1305, 298, 130, 75],
  kitLeaf28: [SHEET.SMALL, 19, 396, 89, 80],
  kitLeaf29: [SHEET.SMALL, 151, 395, 55, 82],
  kitLeaf30: [SHEET.SMALL, 216, 385, 103, 92],
  kitLeaf31: [SHEET.SMALL, 324, 412, 47, 49],
  kitLeaf32: [SHEET.SMALL, 382, 384, 66, 89],
  kitLeaf33: [SHEET.SMALL, 463, 382, 83, 104],
  kitLeaf34: [SHEET.SMALL, 561, 411, 51, 65],
  kitLeaf35: [SHEET.SMALL, 626, 379, 110, 107],
  kitLeaf36: [SHEET.SMALL, 755, 397, 53, 75],
  kitLeaf37: [SHEET.SMALL, 822, 399, 79, 84],
  kitLeaf38: [SHEET.SMALL, 909, 405, 85, 68],
  kitLeaf39: [SHEET.SMALL, 1009, 386, 93, 98],
  kitLeaf40: [SHEET.SMALL, 1117, 402, 44, 75],
  kitLeaf41: [SHEET.SMALL, 1183, 391, 47, 88],
  kitLeaf42: [SHEET.SMALL, 1244, 396, 110, 84],
  kitLeaf43: [SHEET.SMALL, 1367, 403, 63, 76],
  kitLeaf44: [SHEET.SMALL, 103, 426, 33, 46],
  kitLeaf45: [SHEET.SMALL, 741, 432, 36, 46],
  kitLeaf46: [SHEET.SMALL, 13, 497, 107, 83],
  kitLeaf47: [SHEET.SMALL, 126, 534, 34, 51],
  kitLeaf48: [SHEET.SMALL, 169, 490, 168, 97],
  kitLeaf49: [SHEET.SMALL, 339, 494, 157, 92],
  kitLeaf50: [SHEET.SMALL, 513, 501, 148, 86],
  kitLeaf51: [SHEET.SMALL, 680, 491, 152, 98],
  kitLeaf52: [SHEET.SMALL, 839, 493, 122, 96],
  kitLeaf53: [SHEET.SMALL, 979, 500, 91, 82],
  kitLeaf54: [SHEET.SMALL, 1088, 496, 137, 91],
  kitLeaf55: [SHEET.SMALL, 1242, 509, 99, 67],
  kitLeaf56: [SHEET.SMALL, 1356, 511, 71, 61],
  kitLeaf57: [SHEET.SMALL, 17, 598, 119, 70],
  kitLeaf58: [SHEET.SMALL, 156, 608, 84, 54],
  kitLeaf59: [SHEET.SMALL, 259, 605, 79, 63],
  kitLeaf60: [SHEET.SMALL, 351, 608, 81, 51],
  kitLeaf61: [SHEET.SMALL, 449, 609, 74, 55],
  kitLeaf62: [SHEET.SMALL, 539, 608, 93, 59],
  kitLeaf63: [SHEET.SMALL, 646, 611, 100, 59],
  kitLeaf64: [SHEET.SMALL, 761, 600, 102, 71],
  kitLeaf65: [SHEET.SMALL, 884, 613, 36, 53],
  kitLeaf66: [SHEET.SMALL, 936, 603, 118, 64],
  kitLeaf67: [SHEET.SMALL, 1070, 605, 142, 60],
  kitLeaf68: [SHEET.SMALL, 1226, 603, 94, 64],
  kitLeaf69: [SHEET.SMALL, 1333, 600, 99, 61],
  kitVine0: [SHEET.SMALL, 14, 694, 77, 112],
  kitVine1: [SHEET.SMALL, 97, 680, 78, 144],
  kitVine2: [SHEET.SMALL, 197, 680, 114, 157],
  kitVine3: [SHEET.SMALL, 334, 679, 77, 156],
  kitVine4: [SHEET.SMALL, 429, 681, 108, 177],
  kitVine5: [SHEET.SMALL, 557, 684, 85, 126],
  kitVine6: [SHEET.SMALL, 660, 680, 87, 178],
  kitVine7: [SHEET.SMALL, 765, 699, 72, 60],
  kitVine8: [SHEET.SMALL, 795, 694, 24, 19],
  kitVine9: [SHEET.SMALL, 860, 683, 89, 123],
  kitVine10: [SHEET.SMALL, 981, 683, 67, 139],
  kitVine11: [SHEET.SMALL, 1083, 680, 59, 152],
  kitVine12: [SHEET.SMALL, 1163, 676, 76, 137],
  kitVine13: [SHEET.SMALL, 1253, 694, 54, 118],
  kitVine14: [SHEET.SMALL, 1327, 683, 108, 168],
  kitVine15: [SHEET.SMALL, 786, 767, 51, 55],
  kitVine16: [SHEET.SMALL, 27, 828, 45, 113],
  kitVine17: [SHEET.SMALL, 109, 814, 64, 134],
  kitVine18: [SHEET.SMALL, 185, 829, 29, 97],
  kitVine19: [SHEET.SMALL, 302, 778, 51, 144],
  kitVine20: [SHEET.SMALL, 478, 828, 92, 105],
  kitVine21: [SHEET.SMALL, 625, 807, 61, 142],
  kitVine22: [SHEET.SMALL, 822, 806, 47, 106],
  kitVine23: [SHEET.SMALL, 893, 802, 89, 140],
  kitVine24: [SHEET.SMALL, 1010, 834, 86, 117],
  kitVine25: [SHEET.SMALL, 1190, 828, 92, 128],
  kitVine26: [SHEET.SMALL, 244, 858, 45, 70],
  kitVine27: [SHEET.SMALL, 391, 840, 59, 104],
  kitVine28: [SHEET.SMALL, 555, 873, 44, 75],
  kitVine29: [SHEET.SMALL, 709, 862, 119, 83],
  kitVine30: [SHEET.SMALL, 1118, 851, 54, 97],
  kitVine31: [SHEET.SMALL, 1303, 848, 47, 99],
  kitVine32: [SHEET.SMALL, 1374, 864, 58, 92],
  kitSprout0: [SHEET.SMALL, 26, 962, 62, 37],
  kitSprout1: [SHEET.SMALL, 114, 971, 53, 37],
  kitSprout2: [SHEET.SMALL, 191, 968, 52, 34],
  kitSprout3: [SHEET.SMALL, 274, 960, 39, 42],
  kitSprout4: [SHEET.SMALL, 351, 964, 39, 38],
  kitSprout5: [SHEET.SMALL, 418, 968, 50, 38],
  kitSprout6: [SHEET.SMALL, 492, 958, 36, 41],
  kitSprout7: [SHEET.SMALL, 562, 971, 87, 35],
  kitSprout8: [SHEET.SMALL, 675, 965, 38, 41],
  kitSprout9: [SHEET.SMALL, 740, 966, 43, 34],
  kitSprout10: [SHEET.SMALL, 811, 970, 49, 38],
  kitSprout11: [SHEET.SMALL, 887, 968, 63, 43],
  kitSprout12: [SHEET.SMALL, 981, 970, 52, 43],
  kitSprout13: [SHEET.SMALL, 1060, 971, 49, 41],
  kitSprout14: [SHEET.SMALL, 1141, 972, 56, 40],
  kitSprout15: [SHEET.SMALL, 1226, 969, 51, 43],
  kitSprout16: [SHEET.SMALL, 1303, 974, 49, 32],
  kitSprout17: [SHEET.SMALL, 1380, 981, 45, 24],
  kitSprout18: [SHEET.SMALL, 20, 1020, 57, 42],
  kitSprout19: [SHEET.SMALL, 100, 1026, 58, 34],
  kitSprout20: [SHEET.SMALL, 181, 1022, 41, 42],
  kitSprout21: [SHEET.SMALL, 242, 1021, 47, 42],
  kitSprout22: [SHEET.SMALL, 312, 1022, 50, 40],
  kitSprout23: [SHEET.SMALL, 384, 1025, 48, 39],
  kitSprout24: [SHEET.SMALL, 454, 1019, 39, 42],
  kitSprout25: [SHEET.SMALL, 517, 1023, 55, 41],
  kitSprout26: [SHEET.SMALL, 596, 1027, 51, 36],
  kitSprout27: [SHEET.SMALL, 674, 1028, 42, 34],
  kitSprout28: [SHEET.SMALL, 748, 1019, 53, 43],
  kitSprout29: [SHEET.SMALL, 822, 1032, 34, 31],
  kitSprout30: [SHEET.SMALL, 873, 1026, 36, 38],
  kitSprout31: [SHEET.SMALL, 933, 1032, 41, 30],
  kitSprout32: [SHEET.SMALL, 999, 1033, 40, 31],
  kitSprout33: [SHEET.SMALL, 1064, 1034, 42, 28],
  kitSprout34: [SHEET.SMALL, 1125, 1039, 23, 21],
  kitSprout35: [SHEET.SMALL, 1171, 1032, 35, 29],
  kitSprout36: [SHEET.SMALL, 1229, 1029, 42, 33],
  kitSprout37: [SHEET.SMALL, 1289, 1037, 29, 23],
  kitSprout38: [SHEET.SMALL, 1339, 1037, 32, 25],
  kitSprout39: [SHEET.SMALL, 1395, 1035, 34, 27],
  grow0: [SHEET.PLANTS, 9, 60, 128, 76],
  grow1: [SHEET.PLANTS, 139, 38, 105, 95],
  grow2: [SHEET.PLANTS, 242, 21, 177, 114],
  grow3: [SHEET.PLANTS, 423, 50, 120, 85],
  grow4: [SHEET.PLANTS, 549, 14, 189, 118],
  grow5: [SHEET.PLANTS, 738, 9, 115, 127],
  grow6: [SHEET.PLANTS, 847, 72, 78, 61],
  grow7: [SHEET.PLANTS, 919, 27, 80, 104],
  grow8: [SHEET.PLANTS, 995, 17, 143, 116],
  grow9: [SHEET.PLANTS, 1139, 29, 149, 104],
  grow10: [SHEET.PLANTS, 1282, 8, 129, 123],
  grow11: [SHEET.PLANTS, 1408, 39, 117, 88],
  shroom0: [SHEET.PLANTS, 14, 168, 83, 92],
  shroom1: [SHEET.PLANTS, 107, 168, 133, 92],
  shroom2: [SHEET.PLANTS, 252, 165, 156, 97],
  shroom3: [SHEET.PLANTS, 422, 167, 96, 93],
  shroom4: [SHEET.PLANTS, 528, 175, 114, 87],
  shroom5: [SHEET.PLANTS, 655, 167, 120, 96],
  shroom6: [SHEET.PLANTS, 786, 188, 95, 73],
  shroom7: [SHEET.PLANTS, 878, 156, 149, 105],
  shroom8: [SHEET.PLANTS, 1021, 176, 35, 82],
  shroom9: [SHEET.PLANTS, 1069, 155, 81, 107],
  shroom10: [SHEET.PLANTS, 1161, 155, 127, 105],
  shroom11: [SHEET.PLANTS, 1292, 167, 117, 94],
  shroom12: [SHEET.PLANTS, 1418, 175, 107, 83],
  side0: [SHEET.PLANTS, 11, 292, 119, 155],
  side1: [SHEET.PLANTS, 152, 285, 121, 157],
  side2: [SHEET.PLANTS, 287, 284, 114, 166],
  side3: [SHEET.PLANTS, 408, 288, 149, 159],
  side4: [SHEET.PLANTS, 569, 285, 122, 177],
  side5: [SHEET.PLANTS, 704, 288, 114, 164],
  side6: [SHEET.PLANTS, 839, 289, 144, 153],
  side7: [SHEET.PLANTS, 998, 282, 109, 167],
  side8: [SHEET.PLANTS, 1126, 291, 117, 142],
  side9: [SHEET.PLANTS, 1255, 281, 150, 171],
  side10: [SHEET.PLANTS, 1418, 289, 108, 163],
  hang0: [SHEET.PLANTS, 14, 479, 130, 216],
  hang1: [SHEET.PLANTS, 157, 475, 112, 225],
  hang2: [SHEET.PLANTS, 280, 475, 93, 233],
  hang3: [SHEET.PLANTS, 385, 479, 132, 216],
  hang4: [SHEET.PLANTS, 520, 479, 124, 224],
  hang5: [SHEET.PLANTS, 647, 477, 125, 221],
  hang6: [SHEET.PLANTS, 787, 477, 124, 200],
  hang7: [SHEET.PLANTS, 926, 480, 109, 221],
  hang8: [SHEET.PLANTS, 1056, 480, 88, 227],
  hang9: [SHEET.PLANTS, 1159, 475, 93, 233],
  hang10: [SHEET.PLANTS, 1266, 477, 115, 212],
  hang11: [SHEET.PLANTS, 1391, 479, 133, 226],
  bush0: [SHEET.PLANTS, 10, 708, 114, 118],
  bush1: [SHEET.PLANTS, 136, 716, 113, 111],
  bush2: [SHEET.PLANTS, 260, 702, 90, 121],
  bush3: [SHEET.PLANTS, 364, 705, 117, 136],
  bush4: [SHEET.PLANTS, 501, 711, 105, 116],
  bush5: [SHEET.PLANTS, 615, 713, 129, 118],
  bush6: [SHEET.PLANTS, 753, 710, 115, 117],
  bush7: [SHEET.PLANTS, 878, 716, 105, 110],
  bush8: [SHEET.PLANTS, 996, 710, 87, 114],
  bush9: [SHEET.PLANTS, 1086, 719, 141, 106],
  bush10: [SHEET.PLANTS, 1230, 719, 82, 99],
  bush11: [SHEET.PLANTS, 1318, 710, 120, 115],
  bush12: [SHEET.PLANTS, 1449, 717, 81, 112],
  sprout0: [SHEET.PLANTS, 16, 873, 65, 67],
  sprout1: [SHEET.PLANTS, 80, 862, 76, 75],
  sprout2: [SHEET.PLANTS, 159, 873, 42, 63],
  sprout3: [SHEET.PLANTS, 213, 873, 71, 63],
  sprout4: [SHEET.PLANTS, 291, 870, 61, 69],
  sprout5: [SHEET.PLANTS, 357, 864, 94, 75],
  sprout6: [SHEET.PLANTS, 462, 873, 98, 59],
  sprout7: [SHEET.PLANTS, 570, 864, 60, 72],
  sprout8: [SHEET.PLANTS, 636, 866, 75, 64],
  sprout9: [SHEET.PLANTS, 722, 868, 89, 64],
  sprout10: [SHEET.PLANTS, 821, 860, 81, 78],
  sprout11: [SHEET.PLANTS, 908, 877, 80, 59],
  sprout12: [SHEET.PLANTS, 990, 876, 62, 60],
  sprout13: [SHEET.PLANTS, 1060, 864, 85, 63],
  sprout14: [SHEET.PLANTS, 1157, 865, 58, 71],
  sprout15: [SHEET.PLANTS, 1228, 868, 49, 68],
  sprout16: [SHEET.PLANTS, 1298, 863, 70, 74],
  sprout17: [SHEET.PLANTS, 1378, 874, 83, 55],
  sprout18: [SHEET.PLANTS, 1469, 851, 54, 85],
  tiny0: [SHEET.PLANTS, 16, 957, 51, 52],
  tiny1: [SHEET.PLANTS, 81, 960, 51, 50],
  tiny2: [SHEET.PLANTS, 153, 960, 61, 51],
  tiny3: [SHEET.PLANTS, 228, 964, 61, 42],
  tiny4: [SHEET.PLANTS, 306, 963, 46, 44],
  tiny5: [SHEET.PLANTS, 368, 957, 52, 53],
  tiny6: [SHEET.PLANTS, 433, 968, 62, 41],
  tiny7: [SHEET.PLANTS, 509, 966, 43, 38],
  tiny8: [SHEET.PLANTS, 567, 956, 52, 56],
  tiny9: [SHEET.PLANTS, 633, 962, 44, 47],
  tiny10: [SHEET.PLANTS, 686, 966, 38, 42],
  tiny11: [SHEET.PLANTS, 733, 959, 62, 51],
  tiny12: [SHEET.PLANTS, 815, 958, 42, 48],
  tiny13: [SHEET.PLANTS, 872, 967, 28, 40],
  tiny14: [SHEET.PLANTS, 920, 962, 33, 46],
  tiny15: [SHEET.PLANTS, 969, 961, 55, 43],
  tiny16: [SHEET.PLANTS, 1038, 962, 54, 44],
  tiny17: [SHEET.PLANTS, 1104, 964, 68, 39],
  tiny18: [SHEET.PLANTS, 1176, 958, 66, 51],
  tiny19: [SHEET.PLANTS, 1252, 957, 43, 52],
  tiny20: [SHEET.PLANTS, 1311, 966, 38, 40],
  tiny21: [SHEET.PLANTS, 1357, 964, 37, 41],
  tiny22: [SHEET.PLANTS, 1410, 964, 43, 42],
  tiny23: [SHEET.PLANTS, 1466, 963, 55, 43],
  runnerBody: [SHEET.RUNNER, 238, 52, 749, 364],
  runnerHead: [SHEET.RUNNER, 1059, 236, 194, 181],
  runnerTail: [SHEET.RUNNER, 51, 237, 187, 111],
  runnerNeck: [SHEET.RUNNER, 417, 701, 87, 207],
  runnerFeeler0: [SHEET.RUNNER, 1055, 33, 142, 201],
  runnerFeeler1: [SHEET.RUNNER, 1220, 58, 198, 178],
  runnerHip0: [SHEET.RUNNER, 162, 424, 92, 92],
  runnerHip1: [SHEET.RUNNER, 508, 426, 92, 92],
  runnerHip2: [SHEET.RUNNER, 837, 426, 94, 92],
  runnerHip3: [SHEET.RUNNER, 1170, 426, 93, 92],
  runnerThigh0: [SHEET.RUNNER, 111, 513, 152, 174],
  runnerThigh1: [SHEET.RUNNER, 440, 515, 175, 187],
  runnerThigh2: [SHEET.RUNNER, 779, 515, 156, 189],
  runnerThigh3: [SHEET.RUNNER, 1182, 514, 109, 182],
  runnerShin0: [SHEET.RUNNER, 83, 696, 88, 200],
  runnerShin1: [SHEET.RUNNER, 417, 701, 87, 207],
  runnerShin2: [SHEET.RUNNER, 784, 709, 90, 198],
  runnerShin3: [SHEET.RUNNER, 1225, 694, 92, 203],
  runnerFoot0: [SHEET.RUNNER, 46, 896, 104, 142],
  runnerFoot1: [SHEET.RUNNER, 380, 903, 110, 143],
  runnerFoot2: [SHEET.RUNNER, 832, 903, 99, 143],
  runnerFoot3: [SHEET.RUNNER, 1259, 899, 109, 142],
  lantern: [SHEET.MUSHROOM, 46, 94, 1167, 1128],
  dirtyShroom1: [SHEET.DIRTY_SHROOMS, 1116, 27, 305, 313],
  dirtyShroom2: [SHEET.DIRTY_SHROOMS, 716, 721, 285, 332],
  slug: [SHEET.SLUG, 196, 58, 1340, 792],
  hopperBody: [SHEET.JUMPERS, 20, 194, 396, 219],
  hopperWing0: [SHEET.JUMPERS, 377, 64, 325, 229],
  hopperWing1: [SHEET.JUMPERS, 425, 285, 252, 131],
  hopperFeeler0: [SHEET.JUMPERS, 678, 115, 151, 282],
  hopperFeeler1: [SHEET.JUMPERS, 835, 98, 142, 299],
  hopperFemur: [SHEET.JUMPERS, 1098, 21, 186, 160],
  hopperTibia: [SHEET.JUMPERS, 959, 170, 108, 219],
  hopperHindFoot: [SHEET.JUMPERS, 907, 431, 69, 43],
  hopperBall0: [SHEET.JUMPERS, 1050, 127, 40, 39],
  hopperBall1: [SHEET.JUMPERS, 958, 397, 33, 33],
  hopperBall2: [SHEET.JUMPERS, 1232, 195, 42, 41],
  hopperBall3: [SHEET.JUMPERS, 1160, 325, 35, 34],
  hopperBall4: [SHEET.JUMPERS, 1372, 222, 38, 38],
  hopperBall5: [SHEET.JUMPERS, 1320, 335, 32, 33],
  hopperThigh0: [SHEET.JUMPERS, 1179, 239, 70, 77],
  hopperThigh1: [SHEET.JUMPERS, 1333, 264, 54, 63],
  hopperShin0: [SHEET.JUMPERS, 1164, 366, 33, 57],
  hopperShin1: [SHEET.JUMPERS, 1327, 373, 32, 55],
  hopperFoot0: [SHEET.JUMPERS, 1114, 423, 74, 49],
  hopperFoot1: [SHEET.JUMPERS, 1280, 427, 71, 46],
  flyBody: [SHEET.JUMPERS, 44, 510, 431, 243],
  flyWing: [SHEET.JUMPERS, 49, 793, 354, 175],
  flyFeeler0: [SHEET.JUMPERS, 519, 535, 148, 193],
  flyFeeler1: [SHEET.JUMPERS, 713, 535, 152, 196],
  flyThigh: [SHEET.JUMPERS, 906, 481, 129, 154],
  flyShin0: [SHEET.JUMPERS, 1005, 589, 97, 152],
  flyShin1: [SHEET.JUMPERS, 1129, 589, 96, 152],
  striderBody: [SHEET.STRIDER, 95, 30, 653, 316],
  striderHead: [SHEET.STRIDER, 811, 159, 198, 169],
  striderFeeler: [SHEET.STRIDER, 1260, 179, 179, 122],
  striderFemur: [SHEET.STRIDER, 559, 353, 174, 263],
  striderTibia: [SHEET.STRIDER, 559, 632, 49, 365],
  giantBody: [SHEET.CREATURE, 37, 154, 1699, 401],
  lurkerJawTop: [SHEET.LURKER, 18, 18, 548, 258],
  lurkerJawLow: [SHEET.LURKER, 17, 372, 549, 252],
  lurkerEye: [SHEET.LURKER, 272, 669, 118, 355],
  lurkerNeck: [SHEET.LURKER, 596, 80, 156, 872],
  lurkerBase: [SHEET.LURKER, 286, 940, 731, 550],
  lurkerLeaf: [SHEET.LURKER, 742, 940, 110, 125],
  padPlant: [SHEET.PADS, 150, 150, 1175, 922],
  trumpet: [SHEET.TRUMPET, 0, 0, 1774, 887],
  giantFinFront: [SHEET.CREATURE, 920, 530, 372, 297],
  giantFinHind: [SHEET.CREATURE, 468, 538, 309, 174],
  haggyHead: [SHEET.HAGGY, 1121, 135, 622, 350],
  haggyQuarter: [SHEET.HAGGY, 52, 100, 508, 397],
  haggyFront: [SHEET.HAGGY, 668, 86, 337, 431],
  haggyButton: [SHEET.HAGGY, 234, 635, 145, 115],
  haggyArm: [SHEET.HAGGY, 478, 570, 838, 245],
  glowAphidBody: [SHEET.APHID_LIGHT, 235, 43, 754, 463],
  glowAphidFeeler0: [SHEET.APHID_LIGHT, 995, 112, 328, 285],
  glowAphidFeeler1: [SHEET.APHID_LIGHT, 1039, 232, 355, 230],
  glowAphidThigh0: [SHEET.APHID_LIGHT, 151, 532, 156, 245],
  glowAphidThigh1: [SHEET.APHID_LIGHT, 346, 532, 157, 245],
  glowAphidThigh2: [SHEET.APHID_LIGHT, 542, 532, 155, 245],
  glowAphidShin0: [SHEET.APHID_LIGHT, 140, 798, 132, 242],
  glowAphidShin1: [SHEET.APHID_LIGHT, 338, 798, 130, 242],
  glowAphidShin2: [SHEET.APHID_LIGHT, 539, 798, 126, 242],
  wormBody: [SHEET.WORM, 15, 453, 1419, 181],
  louseShell: [SHEET.WOODLOUSE, 115, 41, 985, 402],
  louseHead: [SHEET.WOODLOUSE, 1143, 218, 245, 221],
  louseThigh0: [SHEET.WOODLOUSE, 185, 497, 189, 203],
  louseThigh1: [SHEET.WOODLOUSE, 433, 495, 186, 207],
  louseThigh2: [SHEET.WOODLOUSE, 685, 491, 170, 211],
  louseThigh3: [SHEET.WOODLOUSE, 922, 486, 169, 214],
  louseThigh4: [SHEET.WOODLOUSE, 1161, 492, 166, 208],
  louseShin0: [SHEET.WOODLOUSE, 201, 749, 124, 208],
  louseShin1: [SHEET.WOODLOUSE, 443, 746, 116, 214],
  louseShin2: [SHEET.WOODLOUSE, 685, 752, 120, 204],
  louseShin3: [SHEET.WOODLOUSE, 924, 753, 119, 202],
  louseShin4: [SHEET.WOODLOUSE, 1161, 745, 117, 210],
  blindNewtBody: [SHEET.NEWT_BLIND, 76, 139, 1626, 239],
  blindNewtThigh0: [SHEET.NEWT_BLIND, 210, 386, 163, 150],
  blindNewtThigh1: [SHEET.NEWT_BLIND, 488, 386, 170, 147],
  blindNewtThigh2: [SHEET.NEWT_BLIND, 764, 386, 168, 150],
  blindNewtThigh3: [SHEET.NEWT_BLIND, 1029, 386, 170, 147],
  blindNewtShin0: [SHEET.NEWT_BLIND, 225, 534, 123, 201],
  blindNewtShin1: [SHEET.NEWT_BLIND, 491, 534, 119, 201],
  blindNewtShin2: [SHEET.NEWT_BLIND, 760, 534, 123, 201],
  blindNewtShin3: [SHEET.NEWT_BLIND, 1018, 534, 120, 201],
  blindNewtHand0: [SHEET.NEWT_BLIND, 225, 742, 168, 112],
  blindNewtHand1: [SHEET.NEWT_BLIND, 483, 742, 167, 112],
  blindNewtHand2: [SHEET.NEWT_BLIND, 745, 742, 163, 112],
  blindNewtHand3: [SHEET.NEWT_BLIND, 1012, 742, 165, 110],
  blindNewtGill0: [SHEET.NEWT_BLIND, 1345, 358, 291, 151],
  blindNewtGill1: [SHEET.NEWT_BLIND, 1241, 419, 363, 159],
  blindNewtGill2: [SHEET.NEWT_BLIND, 1268, 555, 327, 137],
  blindNewtGill3: [SHEET.NEWT_BLIND, 1265, 679, 329, 132],
  hangC0: [SHEET.BIG, 418, 372, 174, 212],
  hangC1: [SHEET.BIG, 1218, 372, 220, 212],
  hangC2: [SHEET.BIG, 212, 592, 188, 228],
  hangC3: [SHEET.BIG, 388, 592, 174, 238],
  hangC4: [SHEET.BIG, 1262, 590, 182, 220],
  hangC5: [SHEET.BIG, 2, 592, 210, 208],
  hangC6: [SHEET.BIG, 560, 588, 170, 206],
  hangC7: [SHEET.BIG, 730, 588, 180, 226],
  hangC8: [SHEET.BIG, 910, 588, 180, 210],
  hangC9: [SHEET.BIG, 1090, 588, 172, 206],
  upC0: [SHEET.BIG, 0, 6, 336, 190],
  upC1: [SHEET.BIG, 334, 2, 310, 196],
  upC2: [SHEET.BIG, 626, 4, 306, 194],
  upC3: [SHEET.BIG, 920, 2, 228, 190],
  upC4: [SHEET.BIG, 1136, 2, 310, 194],
  upC5: [SHEET.BIG, 2, 192, 312, 180],
  upC6: [SHEET.BIG, 312, 196, 268, 178],
  upC7: [SHEET.BIG, 580, 192, 296, 180],
  upC8: [SHEET.BIG, 858, 194, 292, 180],
  upC9: [SHEET.BIG, 1152, 192, 290, 180],
  upC15: [SHEET.BIG, 2, 800, 210, 170],
  upC16: [SHEET.BIG, 210, 812, 176, 158],
  upC17: [SHEET.BIG, 384, 802, 192, 164],
  upC18: [SHEET.BIG, 578, 802, 222, 168],
  upC19: [SHEET.BIG, 800, 800, 192, 170],
  upC20: [SHEET.BIG, 992, 806, 218, 164],
  upC21: [SHEET.BIG, 1210, 796, 236, 174],
  sproutC0: [SHEET.BIG, 2, 970, 150, 110],
  sproutC1: [SHEET.BIG, 152, 970, 110, 110],
  sproutC2: [SHEET.BIG, 262, 970, 74, 110],
  sproutC3: [SHEET.BIG, 324, 968, 128, 110],
  sproutC4: [SHEET.BIG, 452, 968, 130, 110],
  sproutC5: [SHEET.BIG, 580, 980, 120, 98],
  sproutC6: [SHEET.BIG, 700, 980, 96, 98],
  sproutC7: [SHEET.BIG, 786, 974, 82, 102],
  sproutC8: [SHEET.BIG, 866, 974, 184, 104],
  sproutC9: [SHEET.BIG, 1044, 970, 124, 110],
  sproutC10: [SHEET.BIG, 1166, 968, 130, 110],
  sproutC11: [SHEET.BIG, 1290, 976, 154, 102],
  upD0: [SHEET.BIG2, 4, 6, 222, 220],
  upD1: [SHEET.BIG2, 224, 8, 236, 216],
  upD2: [SHEET.BIG2, 448, 6, 228, 218],
  upD3: [SHEET.BIG2, 676, 6, 194, 218],
  upD4: [SHEET.BIG2, 860, 8, 218, 216],
  upD5: [SHEET.BIG2, 1080, 8, 248, 216],
  upD6: [SHEET.BIG2, 1316, 4, 216, 220],
  upD7: [SHEET.BIG2, 4, 236, 238, 202],
  upD8: [SHEET.BIG2, 234, 232, 202, 204],
  upD9: [SHEET.BIG2, 438, 232, 216, 202],
  upD10: [SHEET.BIG2, 660, 236, 220, 198],
  upD11: [SHEET.BIG2, 882, 236, 188, 198],
  upD12: [SHEET.BIG2, 1078, 240, 216, 194],
  upD13: [SHEET.BIG2, 1296, 234, 236, 200],
  upD14: [SHEET.BIG2, 8, 450, 226, 188],
  upD15: [SHEET.BIG2, 232, 444, 222, 196],
  upD16: [SHEET.BIG2, 448, 446, 210, 194],
  upD17: [SHEET.BIG2, 652, 442, 210, 200],
  upD18: [SHEET.BIG2, 868, 442, 190, 198],
  upD19: [SHEET.BIG2, 1056, 440, 274, 200],
  upD20: [SHEET.BIG2, 1316, 442, 214, 196],
  upD21: [SHEET.BIG2, 624, 650, 208, 198],
  upD22: [SHEET.BIG2, 1298, 648, 234, 198],
  upD23: [SHEET.BIG2, 4, 650, 208, 202],
  upD24: [SHEET.BIG2, 202, 658, 246, 192],
  upD25: [SHEET.BIG2, 448, 652, 172, 196],
  upD26: [SHEET.BIG2, 814, 654, 272, 198],
  upD27: [SHEET.BIG2, 1090, 650, 204, 200],
  sproutD0: [SHEET.BIG2, 14, 866, 124, 102],
  sproutD1: [SHEET.BIG2, 136, 854, 120, 114],
  sproutD2: [SHEET.BIG2, 264, 860, 116, 108],
  sproutD3: [SHEET.BIG2, 390, 868, 100, 98],
  sproutD4: [SHEET.BIG2, 492, 860, 114, 106],
  sproutD5: [SHEET.BIG2, 598, 856, 136, 112],
  sproutD6: [SHEET.BIG2, 734, 870, 100, 98],
  sproutD7: [SHEET.BIG2, 838, 864, 96, 104],
  sproutD8: [SHEET.BIG2, 934, 856, 112, 112],
  sproutD9: [SHEET.BIG2, 1052, 866, 86, 102],
  sproutD10: [SHEET.BIG2, 1144, 856, 134, 112],
  sproutD11: [SHEET.BIG2, 1288, 862, 102, 106],
  sproutD12: [SHEET.BIG2, 1396, 858, 132, 110],
  soilStone0: [SHEET.SOIL_STONES, 530, 6, 298, 184],
  soilStone1: [SHEET.SOIL_STONES, 7, 8, 300, 180],
  soilStone2: [SHEET.SOIL_STONES, 1061, 12, 226, 166],
  soilStone3: [SHEET.SOIL_STONES, 1548, 23, 218, 157],
  soilStone4: [SHEET.SOIL_STONES, 300, 24, 244, 155],
  soilStone5: [SHEET.SOIL_STONES, 1292, 40, 257, 132],
  soilStone6: [SHEET.SOIL_STONES, 834, 67, 229, 92],
  soilStone7: [SHEET.SOIL_STONES, 781, 185, 231, 172],
  soilStone8: [SHEET.SOIL_STONES, 1534, 193, 232, 167],
  soilStone9: [SHEET.SOIL_STONES, 282, 198, 247, 153],
  soilStone10: [SHEET.SOIL_STONES, 7, 203, 277, 147],
  soilStone11: [SHEET.SOIL_STONES, 1014, 221, 242, 121],
  soilStone12: [SHEET.SOIL_STONES, 1253, 221, 276, 125],
  soilStone13: [SHEET.SOIL_STONES, 531, 241, 249, 105],
  soilStone14: [SHEET.SOIL_STONES, 579, 373, 141, 91],
  soilStone15: [SHEET.SOIL_STONES, 10, 374, 181, 89],
  soilStone16: [SHEET.SOIL_STONES, 224, 374, 150, 86],
  soilStone17: [SHEET.SOIL_STONES, 1261, 379, 154, 83],
  soilStone18: [SHEET.SOIL_STONES, 1434, 380, 163, 81],
  soilStone19: [SHEET.SOIL_STONES, 1630, 380, 128, 77],
  soilStone20: [SHEET.SOIL_STONES, 929, 385, 123, 72],
  soilStone21: [SHEET.SOIL_STONES, 740, 388, 168, 76],
  soilStone22: [SHEET.SOIL_STONES, 1075, 395, 164, 67],
  soilStone23: [SHEET.SOIL_STONES, 400, 401, 156, 57],
  soilStone24: [SHEET.SOIL_STONES, 11, 476, 160, 98],
  soilStone25: [SHEET.SOIL_STONES, 565, 476, 174, 92],
  soilStone26: [SHEET.SOIL_STONES, 1267, 476, 153, 92],
  soilStone27: [SHEET.SOIL_STONES, 402, 477, 140, 84],
  soilStone28: [SHEET.SOIL_STONES, 935, 478, 144, 88],
  soilStone29: [SHEET.SOIL_STONES, 1605, 483, 149, 84],
  soilStone30: [SHEET.SOIL_STONES, 191, 486, 192, 75],
  soilStone31: [SHEET.SOIL_STONES, 757, 489, 158, 79],
  soilStone32: [SHEET.SOIL_STONES, 1097, 495, 150, 62],
  soilStone33: [SHEET.SOIL_STONES, 1442, 503, 146, 54],
  soilStone34: [SHEET.SOIL_STONES, 552, 576, 165, 92],
  soilStone35: [SHEET.SOIL_STONES, 1444, 578, 144, 89],
  soilStone36: [SHEET.SOIL_STONES, 1056, 579, 162, 86],
  soilStone37: [SHEET.SOIL_STONES, 359, 581, 173, 84],
  soilStone38: [SHEET.SOIL_STONES, 898, 584, 140, 76],
  soilStone39: [SHEET.SOIL_STONES, 215, 585, 123, 82],
  soilStone40: [SHEET.SOIL_STONES, 10, 589, 186, 81],
  soilStone41: [SHEET.SOIL_STONES, 1231, 589, 194, 75],
  soilStone42: [SHEET.SOIL_STONES, 1606, 589, 154, 79],
  soilStone43: [SHEET.SOIL_STONES, 737, 609, 139, 49],
  soilStone44: [SHEET.SOIL_STONES, 368, 694, 100, 54],
  soilStone45: [SHEET.SOIL_STONES, 955, 694, 90, 52],
  soilStone46: [SHEET.SOIL_STONES, 11, 695, 105, 56],
  soilStone47: [SHEET.SOIL_STONES, 731, 695, 87, 52],
  soilStone48: [SHEET.SOIL_STONES, 1423, 695, 105, 55],
  soilStone49: [SHEET.SOIL_STONES, 140, 696, 91, 49],
  soilStone50: [SHEET.SOIL_STONES, 1177, 696, 95, 50],
  soilStone51: [SHEET.SOIL_STONES, 1556, 698, 88, 47],
  soilStone52: [SHEET.SOIL_STONES, 496, 700, 90, 44],
  soilStone53: [SHEET.SOIL_STONES, 850, 700, 72, 45],
  soilStone54: [SHEET.SOIL_STONES, 1675, 700, 82, 44],
  soilStone55: [SHEET.SOIL_STONES, 1303, 701, 96, 45],
  soilStone56: [SHEET.SOIL_STONES, 260, 704, 83, 35],
  soilStone57: [SHEET.SOIL_STONES, 618, 706, 84, 35],
  soilStone58: [SHEET.SOIL_STONES, 1074, 709, 73, 32],
  soilStone59: [SHEET.SOIL_STONES, 807, 761, 72, 41],
  soilStone60: [SHEET.SOIL_STONES, 124, 762, 73, 41],
  soilStone61: [SHEET.SOIL_STONES, 500, 762, 68, 42],
  soilStone62: [SHEET.SOIL_STONES, 315, 763, 59, 40],
  soilStone63: [SHEET.SOIL_STONES, 600, 764, 79, 35],
  soilStone64: [SHEET.SOIL_STONES, 1011, 764, 69, 32],
  soilStone65: [SHEET.SOIL_STONES, 1606, 764, 55, 37],
  soilStone66: [SHEET.SOIL_STONES, 1491, 765, 74, 37],
  soilStone67: [SHEET.SOIL_STONES, 912, 766, 61, 35],
  soilStone68: [SHEET.SOIL_STONES, 1200, 766, 58, 32],
  soilStone69: [SHEET.SOIL_STONES, 1283, 766, 65, 36],
  soilStone70: [SHEET.SOIL_STONES, 1385, 766, 69, 33],
  soilStone71: [SHEET.SOIL_STONES, 11, 767, 75, 36],
  soilStone72: [SHEET.SOIL_STONES, 708, 770, 71, 29],
  soilStone73: [SHEET.SOIL_STONES, 1111, 770, 56, 26],
  soilStone74: [SHEET.SOIL_STONES, 1703, 770, 59, 27],
  soilStone75: [SHEET.SOIL_STONES, 401, 772, 68, 30],
  soilStone76: [SHEET.SOIL_STONES, 223, 775, 54, 26],
  soilStone77: [SHEET.SOIL_STONES, 595, 813, 52, 28],
  soilStone78: [SHEET.SOIL_STONES, 1074, 813, 42, 29],
  soilStone79: [SHEET.SOIL_STONES, 101, 814, 56, 29],
  soilStone80: [SHEET.SOIL_STONES, 990, 814, 39, 27],
  soilStone81: [SHEET.SOIL_STONES, 1336, 814, 60, 27],
  soilStone82: [SHEET.SOIL_STONES, 1165, 815, 43, 26],
  soilStone83: [SHEET.SOIL_STONES, 1536, 816, 42, 25],
  soilStone84: [SHEET.SOIL_STONES, 1713, 816, 49, 23],
  soilStone85: [SHEET.SOIL_STONES, 13, 817, 52, 26],
  soilStone86: [SHEET.SOIL_STONES, 1250, 817, 43, 25],
  soilStone87: [SHEET.SOIL_STONES, 1627, 817, 44, 22],
  soilStone88: [SHEET.SOIL_STONES, 204, 818, 52, 27],
  soilStone89: [SHEET.SOIL_STONES, 304, 818, 55, 25],
  soilStone90: [SHEET.SOIL_STONES, 800, 818, 48, 24],
  soilStone91: [SHEET.SOIL_STONES, 1440, 818, 50, 25],
  soilStone92: [SHEET.SOIL_STONES, 403, 819, 47, 22],
  soilStone93: [SHEET.SOIL_STONES, 704, 819, 45, 21],
  soilStone94: [SHEET.SOIL_STONES, 895, 819, 48, 22],
  soilStone95: [SHEET.SOIL_STONES, 501, 820, 45, 23],
  soilStone96: [SHEET.SOIL_STONES, 577, 855, 32, 23],
  soilStone97: [SHEET.SOIL_STONES, 1631, 855, 32, 21],
  soilStone98: [SHEET.SOIL_STONES, 386, 856, 36, 22],
  soilStone99: [SHEET.SOIL_STONES, 1063, 856, 33, 21],
  soilStone100: [SHEET.SOIL_STONES, 1155, 856, 29, 21],
  soilStone101: [SHEET.SOIL_STONES, 1535, 856, 33, 20],
  soilStone102: [SHEET.SOIL_STONES, 482, 857, 33, 21],
  soilStone103: [SHEET.SOIL_STONES, 677, 857, 34, 20],
  soilStone104: [SHEET.SOIL_STONES, 781, 857, 30, 20],
  soilStone105: [SHEET.SOIL_STONES, 879, 857, 30, 21],
  soilStone106: [SHEET.SOIL_STONES, 1336, 857, 28, 20],
  soilStone107: [SHEET.SOIL_STONES, 1433, 857, 38, 19],
  soilStone108: [SHEET.SOIL_STONES, 1724, 857, 36, 19],
  soilStone109: [SHEET.SOIL_STONES, 14, 858, 39, 19],
  soilStone110: [SHEET.SOIL_STONES, 295, 858, 32, 20],
  soilStone111: [SHEET.SOIL_STONES, 973, 858, 31, 19],
  soilStone112: [SHEET.SOIL_STONES, 1243, 858, 31, 19],
  soilStone113: [SHEET.SOIL_STONES, 204, 859, 33, 19],
  soilStone114: [SHEET.SOIL_STONES, 109, 860, 34, 18],
  soilRoot0: [SHEET.SOIL_ROOTS, 1041, 61, 442, 362],
  soilRoot1: [SHEET.SOIL_ROOTS, 549, 101, 370, 282],
  soilRoot2: [SHEET.SOIL_ROOTS, 189, 117, 182, 266],
  soilRoot3: [SHEET.SOIL_ROOTS, 21, 493, 486, 462],
  soilRoot4: [SHEET.SOIL_ROOTS, 565, 509, 342, 434],
  soilRoot5: [SHEET.SOIL_ROOTS, 917, 513, 598, 414]
}
const sheets = new Map()
const copies = new Map()
//
// A sheet the pieces are cut from in its original's pixels is drawn back to
// that size from its small compact copy only when a piece is cut from it,
// and only EXPANDED_MOST of them stay so at a time (the one used longest
// ago is given back first): all of them drawn back at once were 130 MB of
// canvases through a whole build — a phone's tab was killed for it.
//
const EXPANDED_MOST = 4
const expanded = []
//
// A piece's foot (footOf) is the last (first, hanging) FOOT_ROWS of its
// height; a pixel counts as part of it from FOOT_ALPHA alpha.
//
const FOOT_ROWS = 0.06
const FOOT_ALPHA = 128
const feet = new Map()
const pieces = new Map()
const scaledPieces = new Map()
const shadedPieces = new Map()
const profiles = new Map()
const matches = new Map()
const named = new Map()
const scratch = { label: new Int32Array(0), stack: new Int32Array(0) }
//
// The whole pictures (the soil block, the dry flowers, the painted burrows):
// each its compact copy and, while something bakes from it, that copy drawn
// back to its original's size (pictureOf) — given back with the sheets
// (release) and drawn again when asked for: held for good they were 50 MB
// of canvases nothing read after the bakes.
//
const PICTURE = { BLOCK: 'block', FLOWERS: 'flowers' }
//
// The painted burrows are repainted in the soil's browns (cfg plantTones).
//
const HOLE_TONE = 'burrow'
const pictures = new Map()
let soilOwn = null
let loading = null
//
// The stones of ground_stones.png, of stones.png and of stones_all.png
// (the soil's), the joints of the first two, the top strips. Plants are named by how they grow: up from the ground
// (grow, shroom, bush, sprout, tiny), out of a wall sideways (side: their
// root on the left, growing right), hanging down (hang).
//
export const GROUND_ROCKS = pieceNames('ground')
export const SOIL_STONES = pieceNames('soilStone')
export const JOINT_BEDS = pieceNames('jointBed')
export const GROUND_ARCS = pieceNames('groundArc')
export const TOPS = pieceNames('top')

/**
 * Names of the pieces called prefix + number (plants by how they grow:
 * 'grow', 'hang', 'side'...) — found once a prefix (plants ask for them
 * plant after plant), the same frozen list each time.
 * @param {string} prefix - Name prefix
 * @returns {ReadonlyArray<string>}
 */
export function pieceNames(prefix) {
  if (named.has(prefix)) return named.get(prefix)
  const numbered = new RegExp(`^${prefix}\\d+$`)
  const names = Object.freeze(Object.keys(PIECES).filter(name => numbered.test(name)))
  named.set(prefix, names)
  return names
}

/**
 * Loads every sheet, the soil block and the painted burrows (once per
 * page).
 * @returns {Promise<void>}
 */
export function load() {
  const keys = Object.keys(SHEETS)
  loading ??= Promise.all([...keys.map(key => isSheetLoaded(key) || loadSheet(key)), loadPicture(PICTURE.BLOCK, BLOCK_URL), loadPicture(PICTURE.FLOWERS, FLOWERS_URL), ...Object.entries(HOLE_URLS).map(([name, url]) => loadPicture(name, url, HOLE_TONE)), loadForestGroundElements()])
  return loading
}

/**
 * Loads only the sheets the named pieces are cut from (each once per
 * page): for a screen that shows a few of the cave's animals and nothing
 * else of it (the ready screen's newt). load() takes them as they are.
 * @param {Array<string>} names - PIECES keys
 * @returns {Promise<void>}
 */
export function loadSheetsOf(names) {
  const keys = [...new Set(names.map(name => PIECES[name][0]))].filter(key => !isSheetLoaded(key))
  return Promise.all(keys.map(loadSheet))
}

/**
 * Lets go of every prepared piece (cut, resized, shaded): once a scene's
 * pictures are baked they are only bake inputs, tens of MB of small
 * canvases — and so are the sheets drawn back to their originals' size,
 * a hundred MB or more (a phone's tab was killed for less): they are given
 * back at once and made again from their small compact copies when a later
 * bake cuts from them (sheetOf). Whatever bakes later cuts what it needs
 * again from the sheets. The shaded copies never leave this module, so
 * their memory is given back at once; cut and resized pieces may still be
 * held by who asked for them.
 */
export function release() {
  while (expanded.length) letGoOf(expanded[0])
  pictures.forEach(letGoOfPicture)
  shadedPieces.forEach(freeCanvas)
  shadedPieces.clear()
  scaledPieces.clear()
  pieces.clear()
  scratch.label = new Int32Array(0)
  scratch.stack = new Int32Array(0)
}

/**
 * True once every sheet is loaded.
 * @returns {boolean}
 */
export function isLoaded() {
  return Object.keys(SHEETS).every(isSheetLoaded) && pictures.size === Object.keys(HOLE_URLS).length + Object.keys(PICTURE).length && forestBuriedElements().length > 0
}

/**
 * A painted burrow's picture (see HOLE_URLS: a canvas of the original's
 * size); throws before load() — the level shows the error, never a
 * burrow missing.
 * @param {string} name - Its name (HOLE_URLS: 'pit', 'slope', 'tunnel', 'corridor', 'worms')
 * @returns {HTMLCanvasElement}
 */
export function holePicture(name) {
  if (!pictures.has(name)) throw new Error(`Picture not loaded: ${HOLE_URLS[name]}`)
  return pictureOf(name)
}

/**
 * The seamless soil block (ground_block.png) every soil mass is tiled
 * with; null before load().
 * @returns {HTMLImageElement|HTMLCanvasElement|null}
 */
export function soilBlock() {
  return pictureOf(PICTURE.BLOCK)
}

/**
 * The painted dry flowers (dry_flowers.png, cave-dry-flowers.js), at the
 * original's size.
 * @returns {HTMLCanvasElement|HTMLImageElement|null} The sheet (null before load())
 */
export function dryFlowers() {
  return pictureOf(PICTURE.FLOWERS)
}

/**
 * The soil's colour before the ground's light is taken off (cfg earth.soil;
 * what the soil sheets are matched to).
 * @returns {{r: number, g: number, b: number}}
 */
export function soilColor() {
  const [r, g, b] = soilMean()
  return { r, g, b }
}

/**
 * The forest's buried elements (bones, fossils, shells...), cut at sheet
 * size; empty before load().
 * @returns {Array<HTMLCanvasElement>}
 */
export function elements() {
  return forestBuriedElements()
}

/**
 * A piece's outline per column of its own pixels: the first and the last
 * solid row (NaN where the column is empty).
 * @param {string} name - PIECES key
 * @returns {{top: Float32Array, bottom: Float32Array}|null}
 */
export function profile(name) {
  if (profiles.has(name)) return profiles.get(name)
  const src = piece(name)
  if (!src) return null
  const { width: w, height: h } = src
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
  const top = new Float32Array(w).fill(NaN)
  const bottom = new Float32Array(w).fill(NaN)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * RGBA + 3] < SOLID_ALPHA) continue
      Number.isNaN(top[x]) && (top[x] = y)
      bottom[x] = y
    }
  }
  const out = { top, bottom }
  profiles.set(name, out)
  return out
}

/**
 * Draws columns u…u+w of a piece (optionally mirrored, so column 0 of the
 * slice is its right end on the sheet), scaled and turned round a pivot
 * of the slice that lands on x / y.
 * @param {CanvasRenderingContext2D} ctx - Target context (world-translated)
 * @param {string} name - PIECES key
 * @param {Object} slice
 * @param {number} slice.u - First sheet column of the slice (in the piece)
 * @param {number} slice.w - Columns in the slice
 * @param {boolean} [slice.flip=false] - Mirrored
 * @param {boolean} [slice.flipY=false] - Upside down
 * @param {number} slice.scale - World px per piece px
 * @param {number} slice.angle - Turn (radians)
 * @param {number} slice.px - Pivot X in the slice (piece px, from its left as drawn)
 * @param {number} slice.py - Pivot Y in the slice (piece px)
 * @param {number} slice.x - World X of the pivot
 * @param {number} slice.y - World Y of the pivot
 * @param {HTMLCanvasElement} [slice.src] - A prepared copy of the piece to draw instead
 * @param {number} [slice.alpha=1] - Opacity
 */
export function drawSlice(ctx, name, slice) {
  const src = slice.src ?? piece(name)
  if (!src) return
  const h = src.height
  ctx.save()
  ctx.globalAlpha = slice.alpha ?? 1
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(slice.x, slice.y)
  ctx.rotate(slice.angle)
  ctx.scale(slice.scale, slice.scale)
  ctx.translate(-slice.px, -slice.py)
  slice.flip && ctx.translate(slice.w, 0)
  slice.flip && ctx.scale(-1, 1)
  slice.flipY && ctx.translate(0, h)
  slice.flipY && ctx.scale(1, -1)
  ctx.drawImage(src, slice.u, 0, slice.w, h, 0, 0, slice.w, h)
  ctx.restore()
}

/**
 * A cut piece, prepared for its sheet (null before load()).
 * @param {string} name - PIECES key
 * @returns {HTMLCanvasElement|null}
 */
export function piece(name) {
  if (pieces.has(name)) return pieces.get(name)
  const spec = PIECES[name]
  const img = spec && sheetOf(spec[0])
  if (!img) return null
  const key = spec[0]
  const sheet = SHEETS[key]
  if (isCopy(key)) {
    const out = copyPiece(img, spec, sheet)
    pieces.set(name, out)
    return out
  }
  const cut = sheet.seams ? widened(img, spec, sheet.seams) : { x: spec[1], y: spec[2], w: spec[3], h: spec[4] }
  const { w, h } = cut
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: !img.getContext })
  const image = cutPixels(img, ctx, cut.x, cut.y, w, h)
  sheet.soil && matchSoil(image.data, soilMatchOf(key), sheet.dewhite && whiteBand(name, w, h, sheet.dewhite))
  sheet.checker && clearChecker(image.data, w, h, sheet.gaps)
  sheet.alpha && remapAlpha(image.data, sheet.alpha)
  sheet.sharpen && sharpenFades(image.data, sheet.sharpen)
  sheet.seams && SIDES.forEach(side => cut.open[side.edge] && parted(image.data, cut, side, sheet))
  sheet.isolate && isolate(image.data, w, h, sheet.isolate)
  ctx.putImageData(image, 0, 0)
  const out = sheet.seams ? cropped(canvas, image.data) : canvas
  sheet.seams || measureFeet(name, image)
  pieces.set(name, out)
  return out
}

/**
 * A piece's foot: the middle and width of its last (`up`) or first rows
 * (shares of its width) and the share of its height down to that end;
 * measured as the piece is cut, or read off it once.
 * @param {string} name - PIECES key
 * @param {boolean} up - It stands on its foot (false: it hangs from it)
 * @returns {{at: number, w: number, cx: number}}
 */
export function footOf(name, up) {
  if (!feet.has(name)) {
    const src = piece(name)
    feet.has(name) || measureFeet(name, src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height))
  }
  return up ? feet.get(name).up : feet.get(name).hung
}

/**
 * A piece resized once to `scale`, maybe mirrored (cached per page), for
 * bakes that copy it pixel for pixel.
 * @param {string} name - PIECES key
 * @param {number} scale - Drawn px per piece px
 * @param {boolean} [flip=false] - Mirrored
 * @returns {HTMLCanvasElement|null}
 */
export function scaledPiece(name, scale, flip = false) {
  const key = `${name}@${scale}${flip ? 'f' : ''}`
  if (scaledPieces.has(key)) return scaledPieces.get(key)
  const src = piece(name)
  if (!src) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(src.width * scale))
  canvas.height = Math.max(1, Math.round(src.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  flip && ctx.translate(canvas.width, 0)
  flip && ctx.scale(-1, 1)
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height)
  scaledPieces.set(key, canvas)
  return canvas
}

/**
 * A piece's own height on its sheet (the most it may be drawn at; a
 * piece parted along seams: as cut).
 * @param {string} name - PIECES key
 * @returns {number}
 */
export function naturalHeight(name) {
  return seamed(name)?.height ?? PIECES[name]?.[4] ?? 0
}

/**
 * Width a piece gets when drawn at a given height (its aspect kept; a
 * piece parted along seams: as cut, once its sheet is loaded).
 * @param {string} name - PIECES key
 * @param {number} h - Drawn height
 * @returns {number}
 */
export function widthAt(name, h) {
  const spec = PIECES[name]
  const src = seamed(name)
  if (src) return h * src.width / src.height
  return spec ? h * spec[3] / spec[4] : 0
}

/**
 * Draws a piece into a 2D canvas: its foot (bottom centre) at x / y, or
 * hanging from that point when `hang` is set; optionally mirrored, faded,
 * repainted into one of the plants' tones and shaded toward a colour
 * (distance, darkness).
 * @param {CanvasRenderingContext2D} ctx - Target context (world-translated)
 * @param {string} name - PIECES key
 * @param {number} x - Foot X
 * @param {number} y - Foot Y (top Y when hanging)
 * @param {number} h - Drawn height
 * @param {Object} [opts]
 * @param {boolean} [opts.flip=false] - Mirror horizontally
 * @param {boolean} [opts.hang=false] - Anchor at the top centre instead
 * @param {number} [opts.angle=0] - Turn (radians) round a point on its centre line
 * @param {number} [opts.pivot=0.5] - That point's share of the height down from the top
 * @param {number} [opts.alpha=1] - Opacity
 * @param {string} [opts.tone] - Plants' tone to repaint it in (cave-plant-tone.js)
 * @param {string} [opts.shade] - Colour to shade toward ('#rrggbb')
 * @param {number} [opts.shadeAmount=0] - 0 = untouched, 1 = flat colour
 */
export function drawPiece(ctx, name, x, y, h, opts = {}) {
  const src = piece(name)
  if (!src) return
  const w = widthAt(name, h)
  const paint = opts.tone ? toned(name, src, opts.tone) : src
  const img = opts.shade && opts.shadeAmount > 0 ? shaded(opts.tone ? `${name}|${opts.tone}` : name, paint, opts.shade, opts.shadeAmount) : paint
  ctx.save()
  ctx.globalAlpha = opts.alpha ?? 1
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(x, opts.hang ? y : y - h)
  if (opts.angle) {
    const pivot = h * (opts.pivot ?? HALF_SHARE)
    ctx.translate(0, pivot)
    ctx.rotate(opts.angle)
    ctx.translate(0, -pivot)
  }
  opts.flip && ctx.scale(-1, 1)
  ctx.drawImage(img, -w / 2, 0, w, h)
  ctx.restore()
}
//
// Haze and fringes out: alpha below lo gone, above hi solid.
//
//
// Clears a painted checkerboard round a piece: from the box's edge in,
// through every pixel that is checker-like — and (`gaps`) the gaps of it
// shut in by the part's own paint.
//
function clearChecker(data, w, h, gaps) {
  const queue = new Int32Array(w * h)
  const seen = new Uint8Array(w * h)
  let tail = 0
  for (let x = 0; x < w; x++) tail = queueChecker(data, seen, queue, tail, x)
  for (let x = 0; x < w; x++) tail = queueChecker(data, seen, queue, tail, (h - 1) * w + x)
  for (let y = 0; y < h; y++) tail = queueChecker(data, seen, queue, queueChecker(data, seen, queue, tail, y * w), y * w + w - 1)
  clearRegion(data, queue, floodChecker(data, seen, queue, tail, w, h))
  for (let p = 0; gaps && p < w * h; p++) {
    const first = queueChecker(data, seen, queue, 0, p)
    if (!first) continue
    const size = floodChecker(data, seen, queue, first, w, h)
    if (!isGap(data, seen, queue, size, w, h)) continue
    clearRegion(data, queue, size)
    clearFringe(data, queue, size, w, h)
  }
}
//
// Floods on from the queue's first `tail` pixels through every checker-like
// pixel joined to them; how many the queue then holds.
//
function floodChecker(data, seen, queue, tail, w, h) {
  for (let head = 0; head < tail; head++) {
    const p = queue[head]
    const x = p % w
    x > 0 && (tail = queueChecker(data, seen, queue, tail, p - 1))
    x < w - 1 && (tail = queueChecker(data, seen, queue, tail, p + 1))
    p >= w && (tail = queueChecker(data, seen, queue, tail, p - w))
    p < w * (h - 1) && (tail = queueChecker(data, seen, queue, tail, p + w))
  }
  return tail
}
function clearRegion(data, queue, size) {
  for (let i = 0; i < size; i++) data[queue[i] * RGBA + 3] = 0
}
//
// The pale px beside a gap's (half checker, half paint) cleared with it.
//
function clearFringe(data, queue, size, w, h) {
  for (let i = 0; i < size; i++) {
    const p = queue[i]
    const x = p % w
    x > 0 && fadeFringe(data, p - 1)
    x < w - 1 && fadeFringe(data, p + 1)
    p >= w && fadeFringe(data, p - w)
    p < w * (h - 1) && fadeFringe(data, p + w)
  }
}
function fadeFringe(data, p) {
  const at = p * RGBA
  data[at] + data[at + 1] + data[at + 2] > GAP_FRINGE_LUM * 3 && (data[at + 3] = 0)
}
//
// Whether a region shut in by the part's paint is a gap the checker shows
// through (see GAP_WHITE): the ring round it is read off the pixels that
// are not checker-like (never seen).
//
function isGap(data, seen, queue, size, w, h) {
  if (size < GAP_LEAST_PX) return false
  let white = 0
  for (let i = 0; i < size; i++) {
    const at = queue[i] * RGBA
    Math.min(data[at], data[at + 1], data[at + 2]) >= GAP_WHITE_LUM && white++
  }
  if (white < size * GAP_WHITE) return false
  const ring = new Map()
  for (let i = 0; i < size; i++) {
    const x = queue[i] % w
    const y = (queue[i] - x) / w
    for (let v = Math.max(0, y - GAP_RING); v <= Math.min(h - 1, y + GAP_RING); v++) {
      for (let u = Math.max(0, x - GAP_RING); u <= Math.min(w - 1, x + GAP_RING); u++) {
        const q = v * w + u
        const at = q * RGBA
        seen[q] || ring.set(q, (data[at] + data[at + 1] + data[at + 2]) / 3)
      }
    }
  }
  const light = [...ring.values()].sort((a, b) => a - b)
  return light.length > 0 && light[light.length >> 1] < GAP_RING_LUM
}
//
// Puts pixel p on the queue if it is checker-like and not yet seen; the
// queue's new tail.
//
function queueChecker(data, seen, queue, tail, p) {
  if (seen[p]) return tail
  const i = p * RGBA
  const hi = Math.max(data[i], data[i + 1], data[i + 2])
  const lo = Math.min(data[i], data[i + 1], data[i + 2])
  if (hi - lo > CHECKER_SAT || lo < CHECKER_LUM) return tail
  seen[p] = 1
  queue[tail] = p
  return tail + 1
}
function remapAlpha(data, [lo, hi]) {
  const to = alphaTable(a => Math.max(0, Math.min(BYTE_MAX, (a - lo) * BYTE_MAX / (hi - lo))))
  for (let i = 3; i < data.length; i += RGBA) data[i] = to[data[i]]
}
//
// Fades shortened: alpha raised to a power.
//
function sharpenFades(data, pow) {
  const to = alphaTable(a => BYTE_MAX * Math.pow(a / BYTE_MAX, pow))
  for (let i = 3; i < data.length; i += RGBA) data[i] = to[data[i]]
}
//
// What each alpha becomes, looked up (set in a clamped byte array: rounded
// as one set into a pixel's would be).
//
function alphaTable(map) {
  const to = new Uint8ClampedArray(BYTE_MAX + 1)
  for (let a = 0; a <= BYTE_MAX; a++) to[a] = map(a)
  return to
}
//
// A soil sheet's colour pulled onto the block's, its fades toward the
// block's colour; with `dewhite`, its white haze turned into transparency
// over the block's colour.
//
function matchSoil(data, match, dewhite) {
  const target = soilMean()
  const [gainR, gainG, gainB] = match.gain
  const [toR, toG, toB] = target
  for (let i = 0; i < data.length; i += RGBA) {
    const t = dewhite ? whiteShare(data, i, match, dewhite) : 0
    //
    // No white in it: its alpha stays whole, its weight is the table's
    // (the same numbers as below, without the two powers)
    //
    if (t === 0) {
      const toSoil = SOIL_FADE[data[i + 3]]
      const r = data[i] * gainR
      const g = data[i + 1] * gainG
      const b = data[i + 2] * gainB
      data[i] = r + (toR - r) * toSoil
      data[i + 1] = g + (toG - g) * toSoil
      data[i + 2] = b + (toB - b) * toSoil
      continue
    }
    const keep = Math.max(WHITE_KEEP, 1 - t)
    const alpha = data[i + 3] * Math.pow(Math.max(0, 1 - t * WHITE_ALPHA_GAIN), WHITE_FADE_POW)
    const toSoil = 1 - Math.pow(alpha / BYTE_MAX, FADE_POW)
    for (let c = 0; c < 3; c++) {
      const own = Math.max(0, (data[i + c] - BYTE_MAX * t) / keep) * match.gain[c]
      data[i + c] = own + (target[c] - own) * toSoil
    }
    data[i + 3] = alpha
  }
}
//
// A pixel's white share (see WHITE_FADE_POW).
//
function whiteShare(data, i, match, piece) {
  const p = i / RGBA
  const x = p % piece.w
  const y = (p - x) / piece.w
  const fromOuter = Math.min(
    piece.l ? x : Infinity,
    piece.r ? piece.w - 1 - x : Infinity,
    piece.t ? y : Infinity,
    piece.b ? piece.h - 1 - y : Infinity
  )
  const lum = (data[i] + data[i + 1] + data[i + 2]) / 3
  const share = Math.max(0, Math.min(1, (lum - match.lum) / (BYTE_MAX - match.lum)))
  if (data[i + 3] < HAZE_ALPHA) return share
  return share * Math.max(0, Math.min(1, (fromOuter - piece.band) / OUTER_SOFT))
}
//
// What whiteShare reads of a piece: its size, its sheet's outer band and
// which of its sides are ragged outer ones (looked up once a piece, not
// once a pixel).
//
function whiteBand(name, w, h, band) {
  const sides = OUTER_SIDES[name] ?? ''
  return { w, h, band, l: sides.includes('l'), r: sides.includes('r'), t: sides.includes('t'), b: sides.includes('b') }
}
//
// A sheet's soil: the per-channel gain that takes its mean onto the
// block's and its own mean luminance (once per sheet).
//
function soilMatchOf(key) {
  if (matches.has(key)) return matches.get(key)
  const target = soilMean()
  const mean = meanSoil(imageData(sheetOf(key)))
  const match = { gain: mean.map((m, c) => m ? target[c] / m : 1), lum: (mean[0] + mean[1] + mean[2]) / 3 }
  matches.set(key, match)
  return match
}
function soilMean() {
  soilOwn ??= GroundDarkening.undarkened(CAVE_CFG.earth.soil.color)
  return soilOwn
}
function imageData(img) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, img.width, img.height).data
  freeCanvas(canvas)
  return data
}
//
// Both of a piece's feet (see footOf), from its pixels.
//
function measureFeet(name, image) {
  feet.set(name, { up: footIn(image, true), hung: footIn(image, false) })
}
function footIn({ data, width: w, height: h }, up) {
  const rows = Math.max(1, Math.round(h * FOOT_ROWS))
  let x1 = w
  let x2 = 0
  for (let i = 0; i < rows; i++) {
    const span = solidSpan(data, w, up ? h - 1 - i : i)
    if (!span) continue
    x1 = Math.min(x1, span.x1)
    x2 = Math.max(x2, span.x2)
  }
  const at = up ? 1 : 0
  return x2 >= x1 ? { at, w: (x2 - x1 + 1) / w, cx: (x1 + x2 + 1) * HALF_SHARE / w } : { at, w: 1, cx: HALF_SHARE }
}
//
// The first and the last solid pixel of a row (null: none in it).
//
function solidSpan(data, w, y) {
  const row = y * w * RGBA + RGBA - 1
  let x1 = 0
  while (x1 < w && data[row + x1 * RGBA] < FOOT_ALPHA) x1++
  if (x1 === w) return null
  let x2 = w - 1
  while (data[row + x2 * RGBA] < FOOT_ALPHA) x2--
  return { x1, x2 }
}
//
// A rect of a sheet's pixels: read straight off the sheet where it is a
// canvas (a compact copy comes as one, forest-picture.js) — drawn into a
// piece's canvas first and read back from that, every piece cost a read
// of the sheet off the GPU, most of a level's loading time; a sheet that
// is a plain image is drawn into `ctx` (the rect's own canvas) and read
// there. A piece cut the first way gets a canvas not set for frequent
// reading (piece()): set so and only ever written to, Chrome scales it by
// another filter than the canvas the old way left, and every bake made
// of the pieces came out a shade different from the ones the level was
// tuned by.
//
function cutPixels(img, ctx, sx, sy, w, h) {
  const own = img.getContext?.('2d')
  if (own) return own.getImageData(sx, sy, w, h)
  ctx.drawImage(img, sx, sy, w, h, 0, 0, w, h)
  return ctx.getImageData(0, 0, w, h)
}
//
// A sheet loaded: its compact copy kept — a `copy` one's pieces are cut
// from it as it is (sheets), any other's from it drawn back to its
// original's size when one is wanted (copies, sheetOf).
//
async function loadSheet(key) {
  const copy = await loadPictureCopy(SHEETS[key].url)
  copy && (isCopy(key) ? sheets : copies).set(key, copy)
  return Boolean(copy)
}
//
// A whole picture loaded: its compact copy kept (see PICTURE).
//
async function loadPicture(name, url, tone = null) {
  const copy = await loadPictureCopy(url)
  copy && pictures.set(name, { copy, tone, canvas: null })
}
//
// A whole picture at its original's size (null: not loaded), drawn back
// from its compact copy if it is not held.
//
function pictureOf(name) {
  const picture = pictures.get(name)
  if (!picture) return null
  picture.canvas ??= tonedPicture(expandPicture(picture.copy), picture)
  return picture.canvas
}
//
// A whole picture in its tone (none: as it is), its silhouette kept.
//
function tonedPicture(src, { copy, tone }) {
  if (!tone) return src
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  Tone.paint(canvas.getContext('2d'), src, tone)
  src.getContext && src !== copy.img && freeCanvas(src)
  return canvas
}
function letGoOfPicture(picture) {
  picture.canvas?.getContext && picture.canvas !== picture.copy.img && freeCanvas(picture.canvas)
  picture.canvas = null
}
//
// A sheet as the cuts need it (null: not loaded): a `copy` one as it came;
// any other drawn back to its original's size from its compact copy — the
// one drawn before, or drawn now, the sheet used longest ago given back
// once more than EXPANDED_MOST are held (see EXPANDED_MOST).
//
function sheetOf(key) {
  if (sheets.has(key)) {
    const at = expanded.indexOf(key)
    at >= 0 && expanded.push(expanded.splice(at, 1)[0])
    return sheets.get(key)
  }
  const copy = copies.get(key)
  if (!copy) return null
  expanded.length >= EXPANDED_MOST && letGoOf(expanded[0])
  const sheet = expandPicture(copy)
  sheets.set(key, sheet)
  expanded.push(key)
  return sheet
}
//
// A drawn-back sheet given back (its compact copy stays: sheetOf draws it
// again).
//
function letGoOf(key) {
  const sheet = sheets.get(key)
  sheet?.getContext && sheet !== copies.get(key).img && freeCanvas(sheet)
  sheets.delete(key)
  expanded.splice(expanded.indexOf(key), 1)
}
function isSheetLoaded(key) {
  return sheets.has(key) || copies.has(key)
}
function isCopy(key) {
  return Boolean(SHEETS[key].copy)
}
//
// A piece of a `copy` sheet: its box in the copy's pixels
// (fractions of one at its sides) and the whole pixels round it read out
// of the copy, prepared there — checker, alpha, its own island — and
// drawn out to its box's size in the original's pixels.
//
function copyPiece(copy, spec, sheet) {
  const { img, compact } = copy
  const kx = img.naturalWidth / compact.cw
  const ky = img.naturalHeight / compact.ch
  const fx = (spec[1] - compact.x) * kx
  const fy = (spec[2] - compact.y) * ky
  const fw = spec[3] * kx
  const fh = spec[4] * ky
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const lw = Math.max(1, Math.ceil(fx + fw) - x0)
  const lh = Math.max(1, Math.ceil(fy + fh) - y0)
  const low = document.createElement('canvas')
  low.width = lw
  low.height = lh
  const lctx = low.getContext('2d', { willReadFrequently: true })
  lctx.drawImage(img, x0, y0, lw, lh, 0, 0, lw, lh)
  const image = lctx.getImageData(0, 0, lw, lh)
  sheet.checker && clearChecker(image.data, lw, lh)
  sheet.alpha && remapAlpha(image.data, sheet.alpha)
  sheet.isolate && isolate(image.data, lw, lh, { alpha: sheet.isolate.alpha, keep: Math.max(1, Math.round(sheet.isolate.keep * Math.min(kx, ky))) })
  lctx.putImageData(image, 0, 0)
  const canvas = document.createElement('canvas')
  canvas.width = spec[3]
  canvas.height = spec[4]
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(low, fx - x0, fy - y0, fw, fh, 0, 0, spec[3], spec[4])
  freeCanvas(low)
  return canvas
}
//
// Mean colour of the opaque, dark (soil) pixels.
//
function meanSoil(data) {
  const sum = [0, 0, 0]
  let n = 0
  for (let i = 0; i < data.length; i += RGBA * SAMPLE_STEP) {
    if (data[i + 3] < SOIL_ALPHA_MIN || (data[i] + data[i + 1] + data[i + 2]) / 3 >= SOIL_LUM_MAX) continue
    sum[0] += data[i]
    sum[1] += data[i + 1]
    sum[2] += data[i + 2]
    n++
  }
  return sum.map(s => n ? s / n : 0)
}
//
// Only the piece's own island stays: the biggest solid island and `keep`
// px round it (any pixel of it within `keep` px across and as many down);
// whatever else reaches into the box is cleared. Only a pixel with some
// alpha off that island is looked round (nearIsland): the island's own
// are kept as they are.
//
function isolate(data, w, h, opts) {
  const n = w * h
  const { label, stack } = scratchOf(n)
  const solid = opts.alpha
  let best = 0
  let bestSize = 0
  let id = 0
  for (let p = 0, a = 3; p < n; p++, a += RGBA) {
    if (data[a] < solid || label[p]) continue
    id++
    const size = floodFill(data, solid, label, stack, w, p, id, n)
    size > bestSize && (best = id)
    bestSize = Math.max(bestSize, size)
  }
  for (let p = 0, a = 3; p < n; p++, a += RGBA) {
    if (!data[a] || label[p] === best) continue
    nearIsland(label, w, h, p, opts.keep, best) || (data[a] = 0)
  }
}
//
// The labels and the stack of isolate, kept from piece to piece (grown as
// a bigger one needs; given back by release()): the labels cleared for a
// piece of n pixels.
//
function scratchOf(n) {
  if (scratch.label.length < n) {
    scratch.label = new Int32Array(n)
    scratch.stack = new Int32Array(n)
  }
  scratch.label.fill(0, 0, n)
  return scratch
}
//
// Whether a pixel of island `id` lies within r px of pixel p across and
// as many down.
//
function nearIsland(label, w, h, p, r, id) {
  const x = p % w
  const y = (p - x) / w
  const x1 = Math.max(0, x - r)
  const x2 = Math.min(w - 1, x + r)
  const y2 = Math.min(h - 1, y + r)
  for (let row = Math.max(0, y - r); row <= y2; row++) {
    const at = row * w
    for (let col = x1; col <= x2; col++) if (label[at + col] === id) return true
  }
  return false
}
//
// A piece of a sheet with seams, as cut (null for any other piece, or
// before its sheet is loaded).
//
function seamed(name) {
  const spec = PIECES[name]
  return spec && SHEETS[spec[0]].seams && isSheetLoaded(spec[0]) ? piece(name) : null
}
//
// The rect a seamed piece is cut from (see SEAM_REACH): its box and
// `reach` px round it, within the sheet; its box in it, and which of its
// sides lie far enough off the sheet's edge to be parted along a seam.
//
function widened(img, spec, reach) {
  const [, sx, sy, sw, sh] = spec
  const x = Math.max(0, sx - reach)
  const y = Math.max(0, sy - reach)
  const x2 = Math.min(img.width, sx + sw + reach)
  const y2 = Math.min(img.height, sy + sh + reach)
  const box = { x1: sx - x, y1: sy - y, x2: sx + sw - x, y2: sy + sh - y }
  const open = { x1: box.x1 >= reach, y1: box.y1 >= reach, x2: x2 - x - box.x2 >= reach, y2: y2 - y - box.y2 >= reach }
  return { x, y, w: x2 - x, h: y2 - y, box, open, reach }
}
//
// Clears all past one side's seam (see SEAM_REACH): the seam's cost a px
// laid out step by step along the side (rows of the band across it), the
// cheapest path through them, and every px from it outward gone.
//
function parted(data, cut, side, sheet) {
  const { w, h, box, reach } = cut
  const across = side.across === 'x'
  const steps = across ? h : w
  const edge = box[side.edge]
  const lo = Math.max(0, edge - reach)
  const band = Math.min(across ? w : h, edge + reach) - lo
  const cost = new Float32Array(steps * band)
  for (let s = 0; s < steps; s++) {
    const weight = s >= box[side.from] && s < box[side.to] ? 1 : SEAM_FREE
    for (let b = 0; b < band; b++) {
      const p = across ? s * w + lo + b : (lo + b) * w + s
      cost[s * band + b] = (data[p * RGBA + 3] >= sheet.isolate.alpha ? weight : 0) + Math.abs(lo + b - edge) * SEAM_DRIFT
    }
  }
  const path = seamThrough(cost, steps, band)
  for (let s = 0; s < steps; s++) {
    const at = lo + path[s]
    const from = side.back ? 0 : at
    const to = side.back ? at : (across ? w : h) - 1
    for (let c = from; c <= to; c++) data[(across ? s * w + c : c * w + s) * RGBA + 3] = 0
  }
}
//
// The cheapest path through a cost grid (steps × band), one cell a step,
// moving at most one cell across from step to step; its cell each step.
//
function seamThrough(cost, steps, band) {
  const acc = new Float32Array(steps * band)
  const from = new Int8Array(steps * band)
  acc.set(cost.subarray(0, band))
  for (let s = 1; s < steps; s++) {
    for (let b = 0; b < band; b++) {
      const prev = (s - 1) * band + b
      let best = acc[prev]
      let move = 0
      b > 0 && acc[prev - 1] < best && (move = -1)
      move < 0 && (best = acc[prev - 1])
      b < band - 1 && acc[prev + 1] < best && (move = 1)
      move > 0 && (best = acc[prev + 1])
      acc[s * band + b] = cost[s * band + b] + best
      from[s * band + b] = move
    }
  }
  const path = new Int32Array(steps)
  let b = 0
  for (let i = 1; i < band; i++) acc[(steps - 1) * band + i] < acc[(steps - 1) * band + b] && (b = i)
  for (let s = steps - 1; s >= 0; s--) {
    path[s] = b
    b += from[s * band + b]
  }
  return path
}
//
// A canvas cropped to its pixels that are not clear (itself when none of
// its edge rows or columns is clear all through).
//
function cropped(canvas, data) {
  const { width: w, height: h } = canvas
  let x1 = w
  let y1 = h
  let x2 = -1
  let y2 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!data[(y * w + x) * RGBA + 3]) continue
      x1 = Math.min(x1, x)
      x2 = Math.max(x2, x)
      y1 = Math.min(y1, y)
      y2 = Math.max(y2, y)
    }
  }
  if (x2 < 0 || (x1 === 0 && y1 === 0 && x2 === w - 1 && y2 === h - 1)) return canvas
  const out = document.createElement('canvas')
  out.width = x2 - x1 + 1
  out.height = y2 - y1 + 1
  out.getContext('2d', { willReadFrequently: true }).drawImage(canvas, x1, y1, out.width, out.height, 0, 0, out.width, out.height)
  freeCanvas(canvas)
  return out
}
//
// Labels the solid island round `start` (8-connected: a pixel of alpha
// `solid` or more is solid); its size — a run at a time: a pixel off the stack is run out left and right along its
// row as far as the island goes unlabelled, and of the rows over and
// under it (one more pixel either side: the corners touch) each pixel
// that starts a stretch of unlabelled solid ones is labelled and put on
// the stack (the rest of its stretch is run out from it in turn). `stack`
// is the caller's, a pixel long for every pixel of the piece (each one is
// pushed once at most).
//
function floodFill(data, solid, label, stack, w, start, id, n) {
  let top = 0
  let size = 1
  stack[top++] = start
  label[start] = id
  const lastRow = n - w
  while (top) {
    const p = stack[--top]
    const x = p % w
    const row = p - x
    let x1 = x
    let x2 = x
    while (x1 > 0 && data[(row + x1 - 1) * RGBA + 3] >= solid && !label[row + x1 - 1]) label[row + --x1] = id
    while (x2 < w - 1 && data[(row + x2 + 1) * RGBA + 3] >= solid && !label[row + x2 + 1]) label[row + ++x2] = id
    const from = Math.max(0, x1 - 1)
    const to = Math.min(w - 1, x2 + 1)
    const before = top
    row > 0 && (top = seedRow(data, solid, label, stack, top, row - w, from, to, id))
    row < lastRow && (top = seedRow(data, solid, label, stack, top, row + w, from, to, id))
    size += x2 - x1 + top - before
  }
  return size
}
//
// Of a row's pixels `from` … `to`, each solid unlabelled one that starts
// a stretch of them is labelled and put on the stack; the stack's new top.
//
function seedRow(data, solid, label, stack, top, row, from, to, id) {
  let open = false
  for (let x = from; x <= to; x++) {
    const q = row + x
    const free = data[q * RGBA + 3] >= solid && !label[q]
    if (free && !open) {
      label[q] = id
      stack[top++] = q
    }
    open = free
  }
  return top
}
//
// Gives a canvas's pixels back at once (not when it is collected).
//
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
//
// Copy of a piece repainted into one of the plants' tones, cached.
//
function toned(name, src, tone) {
  const key = `${name}|${tone}`
  if (shadedPieces.has(key)) return shadedPieces.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  Tone.paint(canvas.getContext('2d'), src, tone)
  shadedPieces.set(key, canvas)
  return canvas
}
//
// Copy of a piece pulled toward a colour (its silhouette kept), cached.
//
function shaded(name, src, color, amount) {
  const key = `${name}|${color}|${amount}`
  if (shadedPieces.has(key)) return shadedPieces.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = amount
  ctx.fillStyle = color
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  shadedPieces.set(key, canvas)
  return canvas
}
