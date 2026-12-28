import * as BakeCache from '../../../utils/bake-cache.js'
import { parseHex } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Habitat from './cave-habitat.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// What the burrows' animals have dug into the corridors' soil
// (cave-eco.js), laid out once per page and painted into the terrain's
// own bake (cave-scene.js) — nothing of it is drawn at run time:
//
// - the earthworms' tunnels: nets of three painted ones (WORM_NETS: see
//   WORM_ART), under the corridor's floor where it climbs toward the
//   chamber, each tunnel that comes up to the floor's top cut open there
//   as a mouth. A worm goes by its net's own ways only, read off the
//   picture's tunnels (hops: for every two points of a net, the way to
//   take first).
// - the woodlice's burrows (LOUSE_HOLES), each a den of its own (now
//   one, on the crest by the pool's left bank: a long `tunnel` — painted,
//   ARTS.TUNNEL —, going steeply down and on under the pool's bed, then
//   out of the world to the right: the pool's woodlice come in that way,
//   cave-eco.js; the corridor's woodlice have none: they curl up where
//   they are;
//   none leads into the depths from out of the world: the woodlice there
//   are only those the hero brings down from the corridor), the burrow
//   under the depths' stalk-eye
//   (PITS: painted, ARTS.PIT — its mouth right of the eye, out of its
//   reach, its way down a short shaft, on under the floor to under the
//   eye and down into a deep pocket there, its chamber — the woodlice
//   gnawing the eye's own root lie in a row down that root along its
//   floor, every one of them at it; `pit`: the eye's roots show across its
//   hollow as they do in the soil, not cut away behind it — cutBores), and
//   the newts' (NEWT_BURROWS: now the two painted ones, the corridor's
//   ARTS.CORRIDOR and the pen's on the slope ARTS.SLOPE): one laid out
//   in code has one deep chamber (`room`: its middle at x, `deep` px
//   under the floor's top there) with two mouths or more in its floor, a
//   way from each down to it — a newt goes in at one and may come out at
//   another (one with a single mouth, where the floor has no room for
//   more, has no `room`: its way's legs end at its chamber); newcomers
//   come up one of them out of sight, cave-eco.js — the pool's
//   woodlice's tunnel is the one way into the cave by the pool.
//   No two alike: each its own `shape` (its bore's width, its
//   chamber's size — a small cell, a wide hall, a long flat gallery, a
//   deep round one), ways steep or gently stepped. Seen whole in the soil's cut: a
//   mouth in a floor (DEN[kind].half px to either side, standing DEN_LIP
//   px open over the soil's top), a way going down from it by its `legs`
//   (the first never steeper than about 55°: a newt goes in along it
//   without its body folding at the lip)
//   ([px along, px down] each, to the side `side` says) — on from the
//   last one to the chamber it shares, if it has one — round every corner
//   on a bend no tighter than `bend` px (so its walls never fold over;
//   less only where its legs are too short for that), to a chamber at its
//   end (`room`: its half length and half height; a shared chamber is the
//   ways' chambers run into one). The bore is one outline round that way
//   (`wall`: its half width) — flaring to the mouth over DEN_FLARE px,
//   swelling smoothly (DEN_BLEND) into the chamber, an egg with a flatter
//   floor than roof (its middle CHAMBER_RISE of its growth over the way),
//   rounded off at the far end. Both walls are cut like a real cave's
//   and never smooth or spiky: two slow swells (DEN_SWELL: [px, wave
//   length px] each), a fine jag (DEN_JAG px from sample to sample) and,
//   now and then (DEN_CHIP_CHANCE of the samples), a flat-sided chip out
//   of the soil or a lip standing into the bore (DEN_CHIP: px deep
//   either way, px long; DEN_CHIP_RAMP of it slanting in and out); the
//   way itself wanders a little (DEN_WANDER px, DEN_WANDER_LEN px a
//   swing). The bore's back wall is cracked (a crack every IN_CRACK_EVERY
//   px of its way: IN_CRACK_KINKS..+RANGE kinks of IN_KINK..+RANGE px,
//   IN_CRACK_W..+RANGE px wide, a faint lit edge over it) and studded with
//   small dark stones (one every IN_STONE_EVERY px: IN_STONE_H..+RANGE px,
//   IN_STONE_SHADE darker than the walls' stones). Past its mouth
//   (DEN_FLARE + ROOF_FROM px on) its roof stays
//   ROOF px under the soil's top at least: where the floor falls away the
//   way its burrow runs, the burrow goes down deeper, never breaking
//   through as a long open trench. Stones stick out of its walls, crumbs
//   lie on its floor. An
//   animal crawls in along that way and lies in the chamber in plain
//   sight, on the bore's floor (floorAt); it comes out the way it went
//   in. A woodlouse's narrow
//   mouth may be plugged (`plug`: the curled woodlouse lying on it) —
//   then nothing goes in or out there; a newt's is wide enough for a
//   rolling ball to drop in and roll down to the chamber. A mouth is
//   moved off a stone lying on its spot (up to HOLE_SHIFT px, tried every
//   HOLE_SHIFT_STEP).
// All of it is painted a few shades under the soil's own brown, darker
// the deeper a den goes (COLORS.bore … boreDeep); nothing is black.
//
export const HOLE_KIND = { LOUSE: 'louse', NEWT: 'newt' }
const COLORS = CAVE_CFG.eco.colors
//
// The earthworms' nets are painted (WORM_ART: worm_holes.png, three nets
// side by side): each net of the cave a piece of the picture (NET_CUTS:
// `cut`, picture px x, y, w, h), drawn WORM_ART.scale world px a picture px —
// mirrored (`flip`) and turned round its mouth (`turn`, rad) to lie along
// its floor's slope, deeper the farther from its mouth —, its point
// `mouth` (picture px, on its tunnel's middle near the tip) on its
// floor's top at world X `x`: the floor's top cuts the tunnel open there.
// Its ways are read off the picture once a page (wormGraph): its opaque
// px (alpha at least HOLE_ART.alpha, on a HOLE_ART.grid px grid; the
// largest piece of them, see-through specks in it under WORM_ART.speck
// grid px filled) thinned down to lines one px wide (Zhang-Suen: ZS), the
// tunnels' middle lines — their ends and forks the net's points, a stub
// off a fork under WORM_ART.spur grid px (a bump of its rim) dropped,
// forks under WORM_ART.join grid px apart (and a loop that short) made
// one. In the world every way is cut off where it comes up over its
// floor's top (a mouth there: only the net's largest piece kept) — a
// tunnel's end its thinned line stops short of (the tip's last px thin
// away) run on the way it heads (from WORM_ART.aim points back) up to the
// top within WORM_ART.reach px, a mouth there too —, eased
// over WORM_ART.ease points either way, laid a point every DEN_STEP px
// and split by chambers into ways of WORM_ART.split px at the most (a
// loop round to its own fork into two at least): every point but a mouth
// is a chamber a worm rests at. Past a mouth a worm lies out on the floor
// for OUT_LEN px (an `open` stretch of its way, on the side its tunnel
// comes up toward: in plain sight there). The tunnels' hollow (opaque px
// farther than WORM_ART.rim px from the see-through) is outlined round
// each part of it and round the soil inside each loop (wormRings): the
// layers panel's red line (innerEdges). A net's picture is cut off under
// its floor's top as it lies WORM_ART.flat px either way at its lowest: a
// narrow peak of the top line (where the soil's picture has none) never
// lets a tunnel show over the soil.
//
const WORM_ART = { picture: 'worms', scale: 0.4, rim: 8, speck: 300, spur: 20, join: 12, ease: 3, split: 70, reach: 30, aim: 8, flat: 8 }
const NET_CUTS = {
  TAIL: { cut: [22, 552, 462, 188], mouth: [428, 582] },
  LOOP: { cut: [520, 250, 312, 472], mouth: [767, 308] },
  CHAIN: { cut: [872, 286, 562, 434], mouth: [1266, 342] }
}
const [CORRIDOR_XS, DEPTHS_XS, DEN_XS] = [Layout.WORM_XS.passage, Layout.WORM_XS.depths, Layout.WORM_XS[Layout.DEN_FLOOR]]
const WORM_NETS = [
  { floor: 'passage', x: CORRIDOR_XS[0], ...NET_CUTS.TAIL, flip: true, turn: 0.3 },
  { floor: 'passage', x: CORRIDOR_XS[1], ...NET_CUTS.LOOP, flip: false, turn: 0 },
  { floor: 'passage', x: CORRIDOR_XS[2], ...NET_CUTS.CHAIN, flip: false, turn: 0 },
  { floor: 'depths', x: DEPTHS_XS[0], ...NET_CUTS.LOOP, flip: true, turn: 0 },
  { floor: 'depths', x: DEPTHS_XS[1], ...NET_CUTS.TAIL, flip: false, turn: 0 },
  { floor: 'depths', x: DEPTHS_XS[2], ...NET_CUTS.CHAIN, flip: true, turn: 0 },
  { floor: Layout.DEN_FLOOR, x: DEN_XS[0], ...NET_CUTS.LOOP, flip: false, turn: 0 },
  { floor: Layout.DEN_FLOOR, x: DEN_XS[1], ...NET_CUTS.CHAIN, flip: true, turn: 0 }
]
const ZS = { dx: [0, 1, 1, 1, 0, -1, -1, -1], dy: [-1, -1, 0, 1, 1, 1, 0, -1], least: 2, most: 6 }
const NEAR = new Uint8Array(ZS.dx.length)
const LOOP_PIECES = 2
//
// Four burrows are painted (ARTS, Atlas.holePicture by `picture`): the
// pit under the depths' stalk-eye (PIT: hole0.png), the newts' burrow on
// the slope left of the passage's pool (SLOPE: hole1.png), the
// woodlice's tunnel from the crest under that pool (TUNNEL: hole2.png)
// and the newts' burrow in the corridor (CORRIDOR: hole3.png, drawn
// smaller: the slab under the corridor is thin there) — each a closed burrow on its own,
// ringed by its rim of earth: drawn `scale` world px a picture px, its
// point `mouth` on its mouth (the floor's top there) — so the floor's top
// runs across its end, cut open there as a mouth. Its hollow is read off
// the picture once a page (artOutline): every opaque px (its alpha at
// least HOLE_ART.alpha) farther than `rim` px from its edge (the rim's
// width: on a HOLE_ART.grid px grid, the distances chamfered), its
// outline traced round, eased over HOLE_ART.smooth points either way and
// laid a point every HOLE_ART.step px — the walls the woodlice crawl
// along (the layers panel's red line: innerEdges) and the only bore of it
// to the roots behind it (showInBores; its rim is soil).
// The slope's, the tunnel's and the corridor's ways (artDen) run from their mouths over
// their lower lips and down their lower walls (the one by `floor`,
// picture px) to `end` (the slope's chamber's bottom, the tunnel's far
// end out of the world): a woodlouse there lies on that wall, its back
// to the hollow, in and out alike (one `climbs` span all along it,
// `whole`); a newt goes down the bore's middle (midWay).
// The pit's way runs along its floor as painted — the woodlice crawl along
// its hollow's lower edge, never across it from wall to wall, and fall
// where it falls away: from its mouth straight down onto its short
// shaft's floor, along the floor under the floor to where it breaks off
// over the pocket (`ledge`, picture px: the outline's point nearest
// it), off that ledge (LEDGE_OUT picture px out from it) straight down
// onto the pocket's bottom, and along that to its chamber (`end`) — its
// falls `drops` (spans of the way: none stops in the air there,
// cave-woodlouse.js); a woodlouse on the floor lies its own height over
// the floor's line, one falling on the line itself (DROP_LIE). Up its way
// none falls: by each fall it climbs the wall from where the fall lands
// up to where it falls from (`climbs`: along the outline the shorter way
// round, its side to the hollow; climbAt, climbPace). The eye's
// root runs aslant across its way under the floor, where a woodlouse on
// that gnaws it (pitFloorUnder). The painted way's left branch, a dead
// end, is the picture's alone.
// The tunnel's picture is drawn longer than painted (`run`: [from, to],
// picture px — see artImage): its mouth lies so far up in the crest that the
// painted tube ended short of the world's edge, in the soil under the pool.
//
const HOLE_ART = { alpha: 128, grid: 2, smooth: 4, step: 6 }
const ARTS = {
  PIT: { picture: 'pit', mirror: true, mouth: [1258, 240], scale: 0.38, rim: 36, ledge: [628, 527], end: [568, 884], floor: null },
  SLOPE: { picture: 'slope', mouth: [865, 190], scale: 0.38, rim: 26, ledge: null, end: [310, 1280], floor: [770, 600] },
  TUNNEL: { picture: 'tunnel', mouth: [175, 425], scale: 0.38, rim: 24, ledge: null, end: [1820, 980], floor: [700, 1110], run: [600, 1000] },
  CORRIDOR: { picture: 'corridor', mouth: [712, 360], scale: 0.26, rim: 38, ledge: null, end: [250, 870], floor: [600, 620] }
}
ARTS.CRAWL = { ...ARTS.TUNNEL, scale: 0.27, run: null }
ARTS.SHELF = { ...ARTS.CORRIDOR, scale: 0.23 }
const LEDGE_OUT = 8
const DROP_LIE = 6
const DEN_STEP = 3
const WALL_PROBE = 4
const LIP_RISE = 8
const MID_CAP = 1.2
const MID_SMOOTH = 6
const EDGE_UNDER = 2
//
// What a woodlouse crawls along in a burrow (surfaceAt): the red line
// itself — a painted way's walls and floors, its falls climbed down the
// wall beside them (`climbs`) —, then, from the lip where the wall comes
// up to the floor's top (lipOf), the floor's own line going on away from
// the hole (its way out; its height over the ground drawn from the
// hole's to the floor's over LIP_BLEND px). The whole line is eased over
// SURFACE_REACH px either way (sampled every SURFACE_EASE_STEP px), so a
// corner of it — the lip, the foot of a shaft — is rounded: a body laid
// along it bends round it and never folds. It is worked out once, a
// point every SURFACE_STEP px of the way from SURFACE_OUT px out past the
// lip to SURFACE_OUT px past the way's end, and read between them.
//
const LIP_BLEND = 10
const SURFACE_REACH = 14
const SURFACE_EASE_STEP = 0.5
const SURFACE_STEP = 0.5
const SURFACE_OUT = 90
const SURFACE_TAN = 1.5
const PITS = [
  {
    floor: Layout.PIT.on,
    kind: HOLE_KIND.LOUSE,
    art: ARTS.PIT,
    shape: { half: 15, wall: 23, room: [40, 42], bend: 16, wander: 0 },
    mouths: [{ x: Layout.PIT.mouth, side: -1 }]
  }
]
const LOUSE_HOLES = [
  { floor: Layout.BURROW_AT.floor, x: Layout.BURROW_AT.tunnel, side: 1, tunnel: true, art: ARTS.TUNNEL },
  { floor: Layout.CRAWL.id, x: Layout.CRAWL_TUNNEL_X, side: 1, tunnel: true, art: ARTS.CRAWL }
]
const TRACE = { dx: [-1, -1, 0, 1, 1, 1, 0, -1], dy: [0, -1, -1, -1, 0, 1, 1, 1], diag: Math.SQRT2, most: 100000, straightFirst: [0, 2, 4, 6, 1, 3, 5, 7] }
const PIT_SEED_AT = 50
const NEWT_BURROWS = [
  {
    floor: Layout.BURROW_AT.floor,
    art: ARTS.CORRIDOR,
    shape: { wall: 12, room: [28, 16] },
    mouths: [
      { x: Layout.BURROW_AT.corridor, side: -1 }
    ]
  },
  {
    floor: Layout.BURROW_AT.floor,
    art: ARTS.SLOPE,
    shape: { wall: 13, room: [32, 18] },
    mouths: [
      { x: Layout.BURROW_AT.slope, side: -1 }
    ]
  },
  {
    floor: Layout.DEN_FLOOR,
    art: ARTS.CORRIDOR,
    shape: { wall: 12, room: [28, 16] },
    mouths: [
      { x: Layout.DEN_BURROW_X, side: -1 }
    ]
  },
  {
    floor: Layout.HALL_FLOOR_ID,
    art: ARTS.SHELF,
    shape: { wall: 12, room: [28, 16] },
    mouths: [
      { x: Layout.SHELF_BURROW_X, side: -1 }
    ]
  }
]
const DEN = {
  [HOLE_KIND.LOUSE]: { half: 9, wall: 9.5, legs: [[16, 25], [34, 7]], room: [19, 17], bend: 16 },
  [HOLE_KIND.NEWT]: { half: 17, wall: 13, legs: [], room: [34, 19], bend: 24 }
}
const DEN_LIP = 4
const DEN_SEED = 500
const DEN_FLARE = 12
const DEN_BLEND = 4
const CHAMBER_RISE = 0.4
const DEN_SWELL = [[1.4, 26], [0.7, 11]]
const DEN_JAG = 0.9
const DEN_CHIP_CHANCE = 0.06
const DEN_CHIP = { deep: [-1.6, 3], long: [5, 11] }
const DEN_CHIP_RAMP = 0.3
const DEN_WANDER = 2
const DEN_WANDER_LEN = 60
const DEN_CAP_STEP = 1
const DEN_PEBBLE_GAP = 26
const ROOF = 7
const IN_CRACK_EVERY = 60
const IN_CRACK_KINKS = 3
const IN_CRACK_KINKS_RANGE = 4
const IN_KINK = 3
const IN_KINK_RANGE = 6
const IN_KINK_TURN = 0.8
const IN_CRACK_W = 0.8
const IN_CRACK_W_RANGE = 0.8
const IN_LIT = 0.8
const IN_LIT_ALPHA = 0.35
const IN_ACROSS = 0.7
const IN_STONE_EVERY = 34
const IN_STONE_H = 2.5
const IN_STONE_H_RANGE = 3
const IN_STONE_SHADE = 0.6
const IN_SEED = 7700
//
// How a burrow looks in the soil's cut (paintDig): round its whole bore a
// crumbly rim of earth (RIM): `w` px out past its wall, `lit` px more
// where the wall is its roof (as far as the wall's outward way points
// up), swelling by up to `lump` of that over `lumpLen` px and jagged by up
// to `jag` px from sample to sample, in RIM_TONES steps from rimShade (a
// floor's) to rimLight (a roof's: lit from above) — running out into the
// soil, no line round it —, speckled with crumbs (SPECK: one in `chance`
// samples, `r`..+`range` px round, out over its width, a dark one
// (rimEdge) or a light one (rimLight), `alpha` strong). Inside it a dark
// crevice along its walls (INNER.crevice px, INNER.creviceAlpha of
// boreShadow: where the rim drops into the hollow), a shadow under its
// roof (INNER.shadow px deep, two steps of INNER.shadowAlpha: soft) and a
// lit band along its floor (INNER.floor px, INNER.floorAlpha of
// boreFloor). Fine rootlets
// hang from its roof (HANG: where the wall's outward way points up more
// than `roofFrom`, one every `every` px, `long` px long, `w` px thick, in
// `kinks` kinks turning up to `turn` rad, drawn `droop` of the way down,
// one in `fork` forking half way along). Field stones lie on its floor where the
// way is no steeper than STONE_STEEP, and on its chamber's bottom
// (STONE_ROOM: `count` of them, `gap` px apart at least, bigger), each
// sunk STONE_SINK px into it
// with a shadow under it (STONE_SHADOW: `alpha` of boreShadow, `rx`, `ry`
// of its height round).
//
const RIM = { w: 2.6, lit: 3.6, lump: 0.35, lumpLen: 16, jag: 0.35, seed: 7810 }
const SPECK = { chance: 0.35, r: 0.5, range: 0.7, alpha: 0.55, seed: 7815 }
const RIM_TONES = 4
const RIM_FILLS = rimFills()
const WALL_LEAST = 0.5
const INNER = { crevice: 2, creviceAlpha: 0.85, shadow: 7, shadowAlpha: 0.3, floor: 4, floorAlpha: 0.3 }
const HANG = { every: [10, 26], long: [6, 16], w: 0.9, kinks: 4, turn: 0.45, droop: 0.5, fork: 0.35, roofFrom: 0.3, seed: 7820 }
const STONE_STEEP = 0.6
const STONE_ROOM = { count: 4, gap: 10, h: [7, 6] }
const STONE_SINK = 1
const STONE_SHADOW = { alpha: 0.45, rx: 0.7, ry: 0.22 }
const AT = { x: 0, y: 0, nx: 0, ny: 0 }
const RAW = { x: 0, y: 0, nx: 0, ny: 0, open: 0 }
const WALL = { x: 0, y: 0, nx: 0, ny: 0, tx: 0, ty: 0 }
const TAN = { x: 0, y: 0 }
const TAN_BACK = { x: 0, y: 0 }
const ROOF_FROM = 10
const HOLE_SHIFT = 70
const HOLE_SHIFT_STEP = 6
const HOLE_STONE_CLEAR = 8
const SAMPLE = 3
const OUT_LEN = 46
const OUT_UP = 3
const PEBBLE_GAP_RANGE = 56
const STONE_H = 6
const STONE_H_RANGE = 4
const STONE_SHADE = 0.08
const PEBBLE_TURN = 0.7
const CRUMB_CHANCE = 0.1
const CRUMB_R = 0.8
const CRUMB_R_RANGE = 0.9
const TAU = Math.PI * 2
const MOUTH_RX = 6
const RIM_ALPHA = 0.55
const PAINT_PAD = 60
const CLIP_STEP = 2
const DIG_OVER = 160
const HALF = 0.5
const RGBA = 4
const ALPHA_AT = 3
let burrows = null
const outlines = new Map()
const longArt = new Map()
const wormGraphs = new Map()
//
// What is read off the paintings — the hollows' outlines, the worm nets'
// graphs — is kept in the bake store under this name: read anew it took
// 0.2 s of every visit. `asked`: the store has been asked; `isKept`: it had it.
//
const TRACE_BAKE = 'burrow-traces'
const traces = { asked: false, isKept: false }

/**
 * The burrows (laid out once per page).
 * @returns {{nets: Array<Object>, holes: Array<Object>, digs: Array<Object>}} The worms' nets — each its floor, its points (x, y, whether a chamber, whether a mouth), its ways (`a`, `b`: its ends' points; xs, ys: its samples; len; step; open), its hops, its picture's place and box and its hollow's outlines (rings) —, the burrows' mouths (kind, floor, x, y of the mouth, half, side, plug, lodge: who lies in it — `who`, one for all the mouths of a chamber —, mates: the indices of all the mouths into its chamber, itself too; den: the way down to the chamber's middle — xs, ys, len, step —, at: the chamber's middle, bore: its cut walls, floorOff: how far under the way its floor lies) and the burrows as painted (each its floor, box and mouths)
 */
export function get() {
  if (burrows) return burrows
  takeTraces()
  const holes = LOUSE_HOLES.map((spec, i) => layHole(spec, HOLE_KIND.LOUSE, i, null))
  const digs = holes.map(hole => ({ floor: hole.floor, box: hole.box, holes: [hole], art: hole.art }))
  NEWT_BURROWS.forEach((spec, i) => digs.push(layBurrow(spec, i, holes)))
  PITS.forEach((spec, i) => digs.push(layBurrow({ ...spec, pit: true }, PIT_SEED_AT + i, holes)))
  burrows = { nets: WORM_NETS.map(layWormNet), holes, digs }
  return burrows
}

/**
 * Keeps what was read off the paintings for the next visit (bake-cache.js),
 * unless it came from there or the burrows are not laid out yet.
 * @param {string} scope - The bake store's folder
 */
export function keepBakes(scope) {
  if (!burrows || traces.isKept) return
  const rings = Object.entries(ARTS).filter(([, spec]) => outlines.has(spec)).map(([name, spec]) => [name, outlines.get(spec)])
  BakeCache.keepJson(scope, TRACE_BAKE, { outlines: Object.fromEntries(rings), graphs: WORM_NETS.map(spec => wormGraphs.get(spec)) })
}

/**
 * Paints the burrows that reach into a world rect over the soil: the
 * worms' nets, the holes — each only under its floor's own top line:
 * nothing dug stands out over the ground (a tunnel coming up to it is cut
 * open there as a mouth).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 */
export function paint(ctx, rect) {
  if (rect.y2 < topY() && rect.x2 < Layout.SHELF.x1) return
  const all = get()
  all.nets.forEach(net => overlaps(net.box, rect) && paintUnderTop(ctx, net, paintWorms, WORM_ART.flat))
  all.digs.forEach(dig => overlaps(dig.box, rect) && paintUnderTop(ctx, dig, dig.art ? paintArt : paintDig, 0))
}

/**
 * Every mouth dug in a floor — the burrows' and the worms' tunnels' (what
 * grows keeps off them: cave-plants.js) —, laid out once.
 * @returns {Array<{on: string, x: number, half: number}>} Each one's floor (its platform's id), its middle and half width
 */
export function mouths() {
  const all = get()
  const floors = Habitat.get()
  return [
    ...all.holes.map(hole => ({ on: floors[hole.floor].id, x: hole.x, half: hole.half })),
    ...all.nets.flatMap(net => net.points.filter(point => point.mouth).map(point => ({ on: floors[net.floor].id, x: point.x, half: MOUTH_RX })))
  ]
}

/**
 * Whether a world point lies in a burrow's bore (the worms' thin tunnels
 * are not counted — they lie clear of the stalk-eyes' roots —, nor a
 * pit's: what grows in the soil shows across it).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isDug(x, y) {
  const holes = get().holes
  for (let i = 0; i < holes.length; i++) {
    const box = holes[i].box
    if (!holes[i].pit && x >= box.x1 && x <= box.x2 && y >= box.y1 && y <= box.y2 && inBore(holes[i].bore, x, y)) return true
  }
  return false
}

/**
 * Cuts the burrows' bores reaching into a world rect (but the pit's) out of
 * what is drawn on a context: what lies in the soil behind a burrow (a
 * stalk-eye's roots) shows across its hollow only as much as `keep` — the
 * burrow lies in front.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect it covers
 * @param {number} [keep=0] - How much of it still shows there (0: none … 1: all)
 */
export function cutBores(ctx, rect, keep = 0) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = 1 - keep
  ctx.fillStyle = COLORS.boreDeep
  traceBores(ctx, get().holes.filter(hole => !hole.pit && overlaps(hole.box, rect)))
  ctx.fill()
  ctx.restore()
}

/**
 * Lays a picture back over a context within the burrows' bores reaching
 * into a world rect: what the stones in front of the soil hid there
 * (Scene.hideBehindFronts) shows again — those stones are dug through
 * there, nothing of them lies in front of a bore's hollow.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {HTMLCanvasElement} from - The picture as it was (as big as the context's canvas)
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect it covers
 */
export function showInBores(ctx, from, rect) {
  ctx.save()
  traceBores(ctx, get().holes.filter(hole => overlaps(hole.box, rect)))
  ctx.clip()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(from, 0, 0)
  ctx.restore()
}

/**
 * How far under a burrow's way its floor lies `s` px down it (an animal
 * lying in the burrow lies on that floor).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way (held at its ends)
 * @returns {number} Px
 */
export function floorAt(hole, s) {
  const at = Math.max(0, Math.min(hole.floorOff.length - 1, s / hole.den.step))
  const n = Math.min(hole.floorOff.length - 2, Math.floor(at))
  return hole.floorOff[n] + (hole.floorOff[n + 1] - hole.floorOff[n]) * (at - n)
}

/**
 * Lets go of the long burrow's picture drawn out of its art (artImage): a
 * bake input, drawn again when a later bake asks.
 */
export function releaseArt() {
  longArt.forEach(canvas => freeCanvas(canvas))
  longArt.clear()
}

/**
 * The inner edges of the painted burrows' hollows (see ARTS): the
 * walls their woodlice crawl along — and of the worms' tunnels (see
 * WORM_ART) — the layers panel's red line —, under their floor's top only
 * (a mouth cut open there).
 * @returns {Array<Array<{x: number, y: number}>>} Lines along them (world)
 */
export function innerEdges() {
  const floors = Habitat.get()
  const all = get()
  return [
    ...all.digs.filter(dig => dig.art).flatMap(dig => underTop(dig.art.ring, floors[dig.floor])),
    ...all.nets.flatMap(net => net.rings.flatMap(ring => underTop(ring, floors[net.floor])))
  ]
}

/**
 * The point of the painted pit's way on its floor (out of its falls)
 * nearest a world X: where a woodlouse there lies under it.
 * @param {number} x - World X
 * @returns {{x: number, y: number}}
 */
export function pitFloorUnder(x) {
  const hole = pitHole()
  const den = hole.den
  let best = -1
  for (let i = 0; i < den.xs.length; i++) {
    if (isFalling(hole, i * den.step)) continue
    best = best < 0 || Math.abs(den.xs[i] - x) < Math.abs(den.xs[best] - x) ? i : best
  }
  return { x: den.xs[best], y: den.ys[best] }
}

/**
 * Where a woodlouse may stop on a way at `s` px down it: there — or, in
 * one of its falls (a painted way's: see ARTS), on the ledge it
 * falls from.
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way
 * @returns {number} Px down its way
 */
export function stopAt(hole, s) {
  const fall = hole.drops.find(([a, b]) => s > a && s < b)
  return fall ? fall[0] : s
}

/**
 * Whether `s` px down a way lies in one of its falls (see stopAt).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way
 * @returns {boolean}
 */
export function isFalling(hole, s) {
  return hole.drops.some(([a, b]) => s > a && s < b)
}

/**
 * Where a ball falling at `s` px down a way may roll on to at least: the
 * foot of the fall it is in (there; out of the falls, `s` itself).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way
 * @returns {number} Px down its way
 */
export function fallEnd(hole, s) {
  const fall = hole.drops.find(([a, b]) => s > a && s < b)
  return fall ? fall[1] : s
}

/**
 * Where one on a wall of a way lies at `s` px down it — climbing up it
 * (`up`) in one of its falls (a painted way's: see ARTS): on the wall
 * beside the fall, as far up it as `s` is up the fall; anywhere on a way
 * that is one wall all along (the slope's, either way) — the wall's
 * point, the hollow's side of it (nx, ny: a unit normal) and the way up
 * it (tx, ty: a unit tangent).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way
 * @param {boolean} up - Headed up its way
 * @param {{x: number, y: number, nx: number, ny: number, tx: number, ty: number}} out - Written
 * @returns {Object|null} out — or null off its walls
 */
export function climbAt(hole, s, up, out) {
  const climb = climbHolding(hole, s, up, true)
  if (!climb) return null
  const way = climb.way
  const at = Math.max(0, Math.min(way.xs.length - 1, (s - climb.a) / (climb.b - climb.a) * (way.xs.length - 1)))
  const n = Math.min(way.xs.length - 2, Math.floor(at))
  const u = at - n
  out.x = way.xs[n] + (way.xs[n + 1] - way.xs[n]) * u
  out.y = way.ys[n] + (way.ys[n + 1] - way.ys[n]) * u
  const tx = way.xs[n] - way.xs[n + 1]
  const ty = way.ys[n] - way.ys[n + 1]
  const long = Math.hypot(tx, ty) || 1
  out.tx = tx / long
  out.ty = ty / long
  out.nx = -out.ty * climb.side
  out.ny = out.tx * climb.side
  return out
}

/**
 * How fast one climbing up a way goes along it at `s` px down it, of its
 * pace on the wall: a fall's length to its wall's (1 out of the falls).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way
 * @returns {number}
 */
export function climbPace(hole, s) {
  const climb = climbHolding(hole, s, true, false)
  return climb ? (climb.b - climb.a) / climb.way.len : 1
}

/**
 * A point of a way at arc length s from its `a` end (held at its ends).
 * @param {Object} way - A net's way
 * @param {number} s - Px along it
 * @param {{x: number, y: number}} out - Written
 * @returns {{x: number, y: number}} out
 */
export function pointOn(way, s, out) {
  const at = Math.max(0, Math.min(way.xs.length - 1, s / way.step))
  const n = Math.min(way.xs.length - 2, Math.floor(at))
  out.x = way.xs[n] + (way.xs[n + 1] - way.xs[n]) * (at - n)
  out.y = way.ys[n] + (way.ys[n + 1] - way.ys[n]) * (at - n)
  return out
}

/**
 * Where a woodlouse's body lies in a burrow at `s` px down its way (see
 * the surface notes at LIP_BLEND): the point on the crawl surface and its
 * unit normal out of it into the hollow, both eased round corners, and
 * how far its way out has brought it from the hole to the open floor
 * (`open`, 0 … 1).
 * @param {Object} hole - A burrow
 * @param {number} s - Px down its way (under the lip's: out on the floor)
 * @param {{x: number, y: number, nx: number, ny: number, open: number}} out - Written
 * @returns {Object} out
 */
export function surfaceAt(hole, s, out) {
  const line = hole.crawl ?? (hole.crawl = crawlLine(hole))
  const at = Math.max(0, Math.min(line.xs.length - 1.001, (s - line.from) / SURFACE_STEP))
  const n = Math.floor(at)
  const u = at - n
  //
  // Past the far end of a way in from out of the world it runs on straight,
  // as it ends: its newcomers crawl in from there.
  //
  const on = hole.tunnel ? Math.max(u, (s - line.from) / SURFACE_STEP - n) : u
  out.x = line.xs[n] + (line.xs[n + 1] - line.xs[n]) * on
  out.y = line.ys[n] + (line.ys[n + 1] - line.ys[n]) * on
  const nx = line.nxs[n] + (line.nxs[n + 1] - line.nxs[n]) * u
  const ny = line.nys[n] + (line.nys[n + 1] - line.nys[n]) * u
  const long = Math.hypot(nx, ny) || 1
  out.nx = nx / long
  out.ny = ny / long
  out.open = line.opens[n] + (line.opens[n + 1] - line.opens[n]) * u
  return out
}
/**
 * Where a burrow's wall comes up to the floor's top: the lip a woodlouse
 * climbs out over — the first point of its wall more than EDGE_UNDER px
 * under the floor's top —, its place along its way (`s`), its point and
 * the side the floor lies on from it (`way`: -1 left, 1 right: away from
 * the hole).
 * @param {Object} hole - A burrow
 * @returns {{s: number, x: number, y: number, way: number}}
 */
export function lipOf(hole) {
  if (hole.lip) return hole.lip
  const climb = hole.climbs[0]
  const xs = climb.way.xs
  const ys = climb.way.ys
  const floor = Habitat.get()[hole.floor]
  let at = 0
  while (at < xs.length - 1 && ys[at] < Habitat.topY(floor, xs[at]) + EDGE_UNDER) at++
  hole.lip = { s: climb.a + at / (xs.length - 1) * (climb.b - climb.a), x: xs[at], y: ys[at], way: -hole.side }
  return hole.lip
}
//
// The crawl surface of a burrow, eased (see LIP_BLEND) and laid out a
// point every SURFACE_STEP px of its way: each point the mean of the raw
// surface SURFACE_REACH px either way, the nearer the more.
//
function crawlLine(hole) {
  const from = lipOf(hole).s - SURFACE_OUT
  const count = Math.ceil((hole.den.len + SURFACE_OUT - from) / SURFACE_STEP) + 1
  const line = { from, xs: new Float32Array(count), ys: new Float32Array(count), nxs: new Float32Array(count), nys: new Float32Array(count), opens: new Float32Array(count) }
  for (let i = 0; i < count; i++) {
    let all = 0
    let x = 0
    let y = 0
    let nx = 0
    let ny = 0
    let open = 0
    for (let d = -SURFACE_REACH; d <= SURFACE_REACH; d += SURFACE_EASE_STEP) {
      const w = 1 - Math.abs(d) / (SURFACE_REACH + SURFACE_EASE_STEP)
      rawSurface(hole, from + i * SURFACE_STEP + d, RAW)
      x += RAW.x * w
      y += RAW.y * w
      nx += RAW.nx * w
      ny += RAW.ny * w
      open += RAW.open * w
      all += w
    }
    const long = Math.hypot(nx, ny) || 1
    line.xs[i] = x / all
    line.ys[i] = y / all
    line.nxs[i] = nx / long
    line.nys[i] = ny / long
    line.opens[i] = open / all
  }
  return line
}
//
// The climb of a way over `s` px down it (null: none): a wall that is the whole way (`whole`:
// looked at too), a fall only on the way up. A loop: asked for some hundreds of times a frame.
//
function climbHolding({ climbs }, s, up, whole) {
  for (let i = 0; i < climbs.length; i++) {
    const c = climbs[i]
    if (c.whole ? whole && s >= c.a && s <= c.b : up && s > c.a && s < c.b) return c
  }
  return null
}
//
// The crawl surface at `s` before it is eased (see LIP_BLEND): the wall
// or floor of the painted way (the climb's wall wherever one covers `s`),
// past the lip the floor's own line.
//
function rawSurface(hole, s, out) {
  const lip = lipOf(hole)
  if (s < lip.s) return groundOut(hole, lip, lip.s - s, out)
  out.open = 0
  //
  // Past the end of a way that is one wall all along, that wall runs on as it
  // ends: the bore's middle out there, eased in, would draw the surface up off
  // the floor — and one resting at the end would hang in the air.
  //
  const past = hole.climbs[0]?.whole ? Math.max(0, s - hole.den.len) : 0
  if (climbAt(hole, s - past, true, WALL)) {
    out.x = WALL.x - WALL.tx * past
    out.y = WALL.y - WALL.ty * past
    out.nx = WALL.nx
    out.ny = WALL.ny
    return out
  }
  const at = Math.min(hole.den.len, s)
  pointOn(hole.den, at, out)
  pointOn(hole.den, at + SURFACE_TAN, TAN)
  pointOn(hole.den, at - SURFACE_TAN, TAN_BACK)
  const tx = TAN.x - TAN_BACK.x
  const ty = TAN.y - TAN_BACK.y
  const long = Math.hypot(tx, ty) || 1
  const up = tx >= 0 ? 1 : -1
  out.x += tx / long * (s - at)
  out.y += ty / long * (s - at)
  out.nx = ty / long * up
  out.ny = -tx / long * up
  return out
}
//
// The floor's line `u` px out from the lip: its height eased from the
// wall's end there to the floor's soil top, its normal that of the
// floor's slope, `open` rising to 1 over LIP_BLEND px.
//
function groundOut(hole, lip, u, out) {
  const floor = Habitat.get()[hole.floor]
  const x = lip.x + lip.way * u
  const open = Math.min(1, u / LIP_BLEND)
  const slope = (Habitat.topY(floor, x + SURFACE_TAN) - Habitat.topY(floor, x - SURFACE_TAN)) / (SURFACE_TAN * 2)
  const long = Math.hypot(slope, 1)
  out.x = x
  out.y = lip.y + (Habitat.topY(floor, x) - lip.y) * open * open * (3 - 2 * open)
  out.nx = slope / long
  out.ny = -1 / long
  out.open = open
  return out
}
//
// Whether a point lies inside a bore's outline: its left wall on and its
// right wall back, one ring (crossings of a ray to its right counted).
//
function inBore(bore, x, y) {
  const ring = bore.lx.length * 2
  let inside = false
  for (let n = 0; n < ring; n++) {
    const ax = ringOf(bore.lx, bore.rx, n)
    const ay = ringOf(bore.ly, bore.ry, n)
    const bx = ringOf(bore.lx, bore.rx, (n + 1) % ring)
    const by = ringOf(bore.ly, bore.ry, (n + 1) % ring)
    ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay) && (inside = !inside)
  }
  return inside
}
function ringOf(left, right, n) {
  return n < left.length ? left[n] : right[left.length * 2 - 1 - n]
}
//
// Paints something dug (a net, a burrow) cut off along its floor's top
// line: the soil's very top across its box, every CLIP_STEP px — at its
// lowest within `flat` px either way.
//
function paintUnderTop(ctx, dug, paintDug, flat) {
  const floor = Habitat.get()[dug.floor]
  const box = dug.box
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(box.x1, box.y2)
  for (let x = box.x1; x < box.x2; x += CLIP_STEP) ctx.lineTo(x, lowestTop(floor, x, flat))
  ctx.lineTo(box.x2, lowestTop(floor, box.x2, flat))
  ctx.lineTo(box.x2, box.y2)
  ctx.closePath()
  ctx.clip()
  paintDug(ctx, dug)
  ctx.restore()
}
//
// A floor's top at x as it lies `flat` px either way at its lowest.
//
function lowestTop(floor, x, flat) {
  let y = Habitat.topY(floor, x)
  for (let d = CLIP_STEP; d <= flat; d += CLIP_STEP) y = Math.max(y, Habitat.topY(floor, x - d), Habitat.topY(floor, x + d))
  return y
}
//
// The burrows' top: nothing of them lies higher than DIG_OVER px over
// the highest point of the floors' base lines (a floor's knots, not its
// start: the corridor's floor climbs a long way up the chamber) — a
// picture of the cave above that (the menu's) is painted without laying
// them out at all, as is one left of the tongue's shelf (Layout.SHELF), the only place dug higher up.
//
function topY() {
  return Math.min(...CAVE_CFG.eco.floors.filter(id => !Layout.FLOOR_SPANS[id]).map(id => highestOf(Layout.PLATFORMS.find(p => p.id === id)))) - DIG_OVER
}
function highestOf(p) {
  return p.top ? Math.min(...p.top.map(([, y]) => y)) : p.y
}
//
// A worm net (see WORM_ART): its picture's place on its floor, its graph
// read off the picture laid in the world — cut off at the floor's top,
// its largest piece, every way eased, laid evenly and split by chambers
// —, the stretch of floor past each mouth, its hollow's outlines, then
// for every two points the way to take first from one toward the other.
//
function layWormNet(spec) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const graph = wormGraph(spec)
  const place = { x: spec.x, y: Habitat.topY(floor, spec.x), cos: Math.cos(spec.turn), sin: Math.sin(spec.turn), spec }
  const net = { floor: floor.i, points: [], ways: [], hops: null, box: pictureBox(place), place, rings: graph.rings.map(ring => ring.map(p => inWorld(place, p))) }
  const lines = largestPiece(net, cutAtTop(net, floor, graph))
  reachTop(net, floor, lines)
  lines.forEach(line => splitLine(net, line, laidEvery(easedLine(line.pts))))
  net.points.forEach((point, i) => point.mouth && layOut(net, floor, i))
  net.hops = net.points.map((_, from) => hopsFrom(net, from))
  return net
}
//
// A point of a net's picture (picture px) in the world: round its mouth
// on its floor's top, mirrored and turned (see WORM_NETS).
//
function inWorld(place, [px, py]) {
  const spec = place.spec
  const dx = (px - spec.mouth[0]) * WORM_ART.scale * (spec.flip ? -1 : 1)
  const dy = (py - spec.mouth[1]) * WORM_ART.scale
  return { x: place.x + dx * place.cos - dy * place.sin, y: place.y + dx * place.sin + dy * place.cos }
}
//
// The world rect round a net's piece of the picture, as it lies there.
//
function pictureBox(place) {
  const [x, y, w, h] = place.spec.cut
  const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(p => inWorld(place, p))
  return { x1: Math.min(...corners.map(p => p.x)), y1: Math.min(...corners.map(p => p.y)), x2: Math.max(...corners.map(p => p.x)), y2: Math.max(...corners.map(p => p.y)) }
}
//
// A net's ways in the world, cut off where they come up over its floor's
// top: each stretch of one under the top a line (`pts`), from point `a`
// to point `b` of the net — a point of the graph it ends at (a chamber),
// or a mouth where it crosses the top (on the top there).
//
function cutAtTop(net, floor, graph) {
  const at = new Int32Array(graph.nodes.length).fill(-1)
  const lines = []
  graph.ways.forEach(way => {
    const pts = way.pts.map(p => inWorld(net.place, p))
    let run = null
    let from = -1
    for (let n = 0; n < pts.length; n++) {
      const under = pts[n].y > Habitat.topY(floor, pts[n].x)
      if (under && !run) {
        from = n ? addMouth(net, floor, pts[n - 1], pts[n]) : chamberOf(net, at, way.a, pts[0])
        run = n ? [net.points[from]] : []
      }
      if (under) {
        run.push(pts[n])
        continue
      }
      if (!run) continue
      const to = addMouth(net, floor, pts[n - 1], pts[n])
      lines.push({ a: from, b: to, pts: [...run, net.points[to]] })
      run = null
    }
    run && lines.push({ a: from, b: chamberOf(net, at, way.b, pts[pts.length - 1]), pts: run })
  })
  return lines
}
//
// The net's point for a point of its graph (`at`: by the graph's points,
// -1 for none yet): a chamber, added the first time.
//
function chamberOf(net, at, node, p) {
  if (at[node] < 0) at[node] = net.points.push({ x: p.x, y: p.y, chamber: true, mouth: false }) - 1
  return at[node]
}
//
// A mouth where a way crosses its floor's top between two of its points
// (one over it, one under it): on the top there.
//
function addMouth(net, floor, p, q) {
  return net.points.push(mouthAt(floor, p, q)) - 1
}
function mouthAt(floor, p, q) {
  const dp = p.y - Habitat.topY(floor, p.x)
  const dq = q.y - Habitat.topY(floor, q.x)
  const x = p.x + (q.x - p.x) * dp / (dp - dq)
  return { x, y: Habitat.topY(floor, x), chamber: false, mouth: true }
}
//
// Only the largest piece of a net's lines (by their length: a tunnel
// coming up over the top and down again leaves a scrap), its points
// numbered anew.
//
function largestPiece(net, lines) {
  const root = net.points.map((_, i) => i)
  lines.forEach(line => (root[rootOf(root, line.a)] = rootOf(root, line.b)))
  const size = new Float32Array(net.points.length)
  lines.forEach(line => (size[rootOf(root, line.a)] += lengthOf(line.pts)))
  const best = size.indexOf(Math.max(...size))
  const index = new Int32Array(net.points.length).fill(-1)
  const points = []
  net.points.forEach((point, i) => rootOf(root, i) === best && (index[i] = points.push(point) - 1))
  net.points = points
  return lines.filter(line => index[line.a] >= 0).map(line => ({ ...line, a: index[line.a], b: index[line.b] }))
}
function rootOf(root, i) {
  let r = i
  while (root[r] !== r) r = root[r]
  return r
}
function lengthOf(pts) {
  let len = 0
  for (let n = 1; n < pts.length; n++) len += Math.hypot(pts[n].x - pts[n - 1].x, pts[n].y - pts[n - 1].y)
  return len
}
//
// Every end of a net's tunnels (a chamber with one way) run on the way
// its line heads up to its floor's top, if the top lies within
// WORM_ART.reach px that way: a mouth there instead (see WORM_ART).
//
function reachTop(net, floor, lines) {
  const degree = new Int32Array(net.points.length)
  lines.forEach(line => {
    degree[line.a]++
    degree[line.b]++
  })
  lines.forEach(line => {
    degree[line.a] === 1 && net.points[line.a].chamber && runOn(net, floor, line, true)
    degree[line.b] === 1 && net.points[line.b].chamber && runOn(net, floor, line, false)
  })
}
//
// A line's end (its start: `atA`) run on up to the top (see reachTop).
//
function runOn(net, floor, line, atA) {
  const pts = line.pts
  const last = pts.length - 1
  const end = atA ? pts[0] : pts[last]
  const back = atA ? pts[Math.min(last, WORM_ART.aim)] : pts[Math.max(0, last - WORM_ART.aim)]
  const way = unit(end.x - back.x, end.y - back.y)
  for (let d = DEN_STEP; d <= WORM_ART.reach; d += DEN_STEP) {
    const p = { x: end.x + way.x * d, y: end.y + way.y * d }
    if (p.y > Habitat.topY(floor, p.x)) continue
    const i = atA ? line.a : line.b
    net.points[i] = mouthAt(floor, { x: p.x - way.x * DEN_STEP, y: p.y - way.y * DEN_STEP }, p)
    line.pts = atA ? [net.points[i], ...pts] : [...pts, net.points[i]]
    return
  }
}
//
// A line's points each the mean of WORM_ART.ease points either side of
// it (fewer near its ends, its ends where they are): the thinned px'
// steps smoothed out.
//
function easedLine(pts) {
  const last = pts.length - 1
  return pts.map((_, n) => {
    const r = Math.min(WORM_ART.ease, n, last - n)
    return meanOf(pts, n - r, n + r)
  })
}
//
// A laid line of a net (from point `a` to point `b`) as its ways: split
// into pieces of WORM_ART.split px at the most (a loop into LOOP_PIECES
// at least), a chamber between each two.
//
function splitLine(net, line, laid) {
  const last = laid.xs.length - 1
  const pieces = Math.max(line.a === line.b ? LOOP_PIECES : 1, Math.ceil(last * DEN_STEP / WORM_ART.split))
  let from = line.a
  let start = 0
  for (let k = 1; k <= pieces; k++) {
    const end = k === pieces ? last : Math.round(k * last / pieces)
    const to = k === pieces ? line.b : net.points.push({ x: laid.xs[end], y: laid.ys[end], chamber: true, mouth: false }) - 1
    net.ways.push(measured({ a: from, b: to, xs: laid.xs.slice(start, end + 1), ys: laid.ys.slice(start, end + 1), open: false }))
    from = to
    start = end
  }
}
//
// The stretch of floor a worm lies out on past a mouth: OUT_LEN px on,
// OUT_UP px over the soil's top, the way its tunnel comes up toward.
//
function layOut(net, floor, i) {
  const mouth = net.points[i]
  const tunnel = net.ways.find(way => way.a === i || way.b === i)
  const side = mouth.x >= tunnel.xs[tunnel.a === i ? 1 : tunnel.xs.length - 2] ? 1 : -1
  const count = Math.ceil(OUT_LEN / SAMPLE) + 1
  const xs = new Float32Array(count)
  const ys = new Float32Array(count)
  for (let n = 0; n < count; n++) {
    xs[n] = mouth.x + side * n * SAMPLE
    ys[n] = Habitat.topY(floor, xs[n]) - OUT_UP
  }
  const end = net.points.push({ x: xs[count - 1], y: ys[count - 1], chamber: false, mouth: false }) - 1
  net.ways.push(measured({ a: i, b: end, xs, ys, open: true }))
}
//
// A way's length along its samples, and the even step that stands for
// them all.
//
function measured(way) {
  let len = 0
  for (let n = 1; n < way.xs.length; n++) len += Math.hypot(way.xs[n] - way.xs[n - 1], way.ys[n] - way.ys[n - 1])
  way.len = len
  way.step = len / (way.xs.length - 1)
  return way
}
//
// From one point of a net, the way to take first toward every other
// (breadth first over its few points); -1 toward itself.
//
function hopsFrom(net, from) {
  const hops = new Int16Array(net.points.length).fill(-1)
  const seen = new Uint8Array(net.points.length)
  const queue = [from]
  seen[from] = 1
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head]
    net.ways.forEach((way, w) => {
      const next = way.a === at ? way.b : way.b === at ? way.a : -1
      if (next < 0 || seen[next]) return
      seen[next] = 1
      hops[next] = at === from ? w : hops[at]
      queue.push(next)
    })
  }
  return hops
}
function boxOf(ways) {
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  ways.forEach(way => {
    for (let n = 0; n < way.xs.length; n++) {
      box.x1 = Math.min(box.x1, way.xs[n] - PAINT_PAD)
      box.x2 = Math.max(box.x2, way.xs[n] + PAINT_PAD)
      box.y1 = Math.min(box.y1, way.ys[n] - PAINT_PAD)
      box.y2 = Math.max(box.y2, way.ys[n] + PAINT_PAD)
    }
  })
  return box
}
function overlaps(box, rect) {
  return box.x2 >= rect.x1 && box.x1 <= rect.x2 && box.y2 >= rect.y1 && box.y1 <= rect.y2
}
//
// A burrow on its floor: its mouth on the soil's top, off any stone lying
// there; from it the way down and along to its chamber (`den`: the way
// an animal goes, from the mouth DEN_LIP px over the top to the
// chamber's middle) and, round that way and on to the chamber's far
// end, its bore's cut walls.
//
function layHole(spec, kind, i, to) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const shape = { ...DEN[kind], ...spec.shape, legs: spec.legs ?? DEN[kind].legs, to }
  const stones = Platform.stoneSpansOn(floor.p)
  const rng = createSeededRandom(DEN_SEED + i + (kind === HOLE_KIND.NEWT ? DEN_SEED : 0))
  let x = spec.x
  for (let d = 0; d <= HOLE_SHIFT && onStone(stones, x, shape.half); d += HOLE_SHIFT_STEP) x = spec.x + (d % (HOLE_SHIFT_STEP * 2) ? -d : d)
  const y = Habitat.topY(floor, x)
  const need = undercut(floor, shape, x, y, spec.side)
  const deep = { ...shape, legs: shape.legs.map(([along, down], n) => [along, down + (n ? 0 : need)]) }
  const corners = cornersOf(deep, x, y, spec.side)
  const at = corners[corners.length - 1]
  const line = denLine(rng, deep, x, y, spec.side)
  const den = measured({ xs: line.xs.slice(0, line.mid + 1), ys: line.ys.slice(0, line.mid + 1) })
  const hole = { kind, floor: floor.i, x, y, half: shape.half, side: spec.side, tunnel: Boolean(spec.tunnel), pit: Boolean(spec.pit), gnawS: null, plug: null, lodge: { who: null }, mates: null, den, at, floorOff: null, bore: null, stones: [], crumbs: [], box: null, art: null, drops: [], climbs: [] }
  cutBore(rng, hole, line, deep)
  hole.box = boxOf([{ xs: hole.bore.lx, ys: hole.bore.ly }, { xs: hole.bore.rx, ys: hole.bore.ry }])
  spec.art && paintedAs(hole, spec.art)
  return hole
}
//
// A burrow painted from a picture (see ARTS): the picture's rect for its
// box, its way read off it (artDen).
//
function paintedAs(hole, spec) {
  hole.art = artRect(hole, spec)
  hole.box = hole.art
  artDen(hole)
}
//
// What the store has of the paintings' outlines and graphs, asked once.
//
function takeTraces() {
  if (traces.asked) return
  traces.asked = true
  const kept = BakeCache.json(Layout.BAKE_SCOPE, TRACE_BAKE)
  if (!kept) return
  traces.isKept = true
  Object.entries(kept.outlines).forEach(([name, ring]) => outlines.set(ARTS[name], ring))
  kept.graphs.forEach((graph, i) => wormGraphs.set(WORM_NETS[i], graph))
}
//
// A burrow of more mouths than one (a newts' — or, of `kind`, a pit):
// its mouths, each its way down to the one chamber (added to `holes`;
// mates: all their indices there; one lodge for all of them — a newt in
// it has the whole of it), and the burrow as painted — one painted from
// a picture (`art`: ARTS) covers the picture's rect, and so do its
// ways (their shape: traceBores), their chamber and their floors its own.
//
function layBurrow(spec, i, holes) {
  const floor = Habitat.get().find(f => f.id === spec.floor)
  const room = spec.art ? artPoint(spec.art, spec.mouths[0].x, Habitat.topY(floor, spec.mouths[0].x), spec.art.end) : null
  const to = spec.room ? { x: spec.room.x, y: Habitat.topY(floor, spec.room.x) + spec.room.deep } : room
  const lodge = { who: null }
  const ways = spec.mouths.map((mouth, n) => layHole({ ...mouth, floor: spec.floor, pit: spec.pit, tunnel: spec.tunnel, shape: { ...spec.shape, ...mouth.shape } }, spec.kind ?? HOLE_KIND.NEWT, i * NEWT_BURROWS.length + n, to))
  const mates = ways.map((hole, n) => holes.length + n)
  const art = spec.art ? artRect(ways[0], spec.art) : null
  ways.forEach(hole => {
    hole.lodge = lodge
    hole.mates = mates
    art && (hole.art = art, hole.box = art, artDen(hole))
    holes.push(hole)
  })
  return { floor: floor.i, box: art ?? boxOf(ways.flatMap(hole => [{ xs: hole.bore.lx, ys: hole.bore.ly }, { xs: hole.bore.rx, ys: hole.bore.ry }])), holes: ways, art }
}
//
// The world rect a painted burrow covers (see ARTS): its mouth on its
// way's mouth — and its hollow's outline there (world points, closed),
// the picture it is painted from (`spec`).
//
function artRect(hole, spec) {
  const x1 = hole.x - spec.mouth[0] * spec.scale
  const y1 = hole.y - spec.mouth[1] * spec.scale
  const ring = artOutline(spec).map(([px, py]) => ({ x: x1 + px * spec.scale, y: y1 + py * spec.scale }))
  const { width, height } = artSize(spec)
  return { x1, y1, x2: x1 + width * spec.scale, y2: y1 + height * spec.scale, ring, spec }
}
//
// A painted burrow's picture as it is drawn: its painting — the other way
// round where `mirror` is set (its points in ARTS are the mirrored ones) —, or — with a
// `run` [from, to] — the painting with that stretch of its tube laid in
// twice more, once mirrored and once as it is, the tube's far end after
// them: at each seam the same column of the painting meets itself, so the
// tube runs on unbroken (made once a page a picture).
//
function artImage(spec) {
  const src = Atlas.holePicture(spec.picture)
  if (!spec.run && !spec.mirror) return src
  if (longArt.has(spec)) return longArt.get(spec)
  if (spec.mirror) return mirrored(spec, src)
  const [from, to] = spec.run
  const stretch = to - from
  const canvas = document.createElement('canvas')
  canvas.width = to + stretch + src.width - from
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0, to, src.height, 0, 0, to, src.height)
  ctx.save()
  ctx.translate(to + stretch, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(src, from, 0, stretch, src.height, 0, 0, stretch, src.height)
  ctx.restore()
  ctx.drawImage(src, from, 0, src.width - from, src.height, to + stretch, 0, src.width - from, src.height)
  longArt.set(spec, canvas)
  return canvas
}
//
// How large that picture is, without drawing it.
//
function artSize({ picture, run }) {
  const { w, h } = Atlas.holeSize(picture)
  return { width: run ? w + (run[1] - run[0]) * 2 : w, height: h }
}
function mirrored(spec, src) {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.translate(src.width, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(src, 0, 0)
  longArt.set(spec, canvas)
  return canvas
}
//
// A point of a picture (picture px) in the world, its mouth on (x, y).
//
function artPoint(spec, x, y, [px, py]) {
  return { x: x + (px - spec.mouth[0]) * spec.scale, y: y + (py - spec.mouth[1]) * spec.scale }
}
//
// The stretches of a closed outline more than EDGE_UNDER px under a
// floor's top (the whole of it, closed, if none rises over it).
//
function underTop(ring, floor) {
  const under = ring.map(p => p.y > Habitat.topY(floor, p.x) + EDGE_UNDER)
  const start = under.indexOf(false)
  if (start < 0) return [[...ring, ring[0]]]
  const runs = []
  let run = []
  for (let k = 1; k <= ring.length; k++) {
    const i = (start + k) % ring.length
    if (under[i]) {
      run.push(ring[i])
      continue
    }
    run.length > 1 && runs.push(run)
    run = []
  }
  run.length > 1 && runs.push(run)
  return runs
}
//
// The painted pit's way (see ARTS).
//
function pitHole() {
  return get().holes.find(hole => hole.art && hole.pit)
}
//
// A painted way (see ARTS): from its mouth down onto its shaft's floor,
// along its floor to its ledge, off that down onto the pocket's bottom,
// along that to its chamber (the slope's, the tunnel's: over its lip and
// down its wall: wallDen) — laid a point every DEN_STEP px; a
// woodlouse's floor all along it (floorOff: 0 on the floor's line,
// DROP_LIE where it falls), its falls (`drops`) and the walls climbed up
// by them (`climbs`), its chamber (`at`).
//
function artDen(hole) {
  const spec = hole.art.spec
  if (!spec.ledge) return wallDen(hole)
  const ring = hole.art.ring
  const mouth = { x: hole.x, y: hole.y }
  const shaft = dropOnto(ring, mouth)
  const ledge = nearestOn(ring, artPoint(spec, hole.x, hole.y, spec.ledge))
  const off = { x: ring[ledge].x + hole.side * LEDGE_OUT * spec.scale, y: ring[ledge].y }
  const bottom = dropOnto(ring, off)
  const end = nearestOn(ring, artPoint(spec, hole.x, hole.y, spec.end))
  const pieces = [
    { pts: [mouth, shaft.p], drop: true },
    { pts: [shaft.p, ...shorterRun(ring, shaft.i, ledge)], drop: false },
    { pts: [ring[ledge], off, bottom.p], drop: true },
    { pts: [bottom.p, ...shorterRun(ring, bottom.i, end)], drop: false }
  ]
  const drops = layDen(hole, pieces)
  hole.climbs = [climbOf(ring, drops[0], mouth, nearestOn(ring, mouth), shaft), climbOf(ring, drops[1], ring[ledge], ledge, bottom)]
}
//
// A painted way along one wall (see ARTS: the slope's, the tunnel's):
// from its mouth onto the wall by `floor` where it comes up to the
// floor's top (its lip: the red line's end on that side; the longest
// stretch of it under the top), down that wall to `end` — one wall all
// along it (`climbs`: whole; the woodlice keep to it, from LIP_RISE px
// over the lip down: they come up over the lip, never along the mouth's
// top on their backs) —, its way down the
// bore's middle over that wall (midWay: a newt's), its floor how far
// under it the nearest wall lies.
//
function wallDen(hole) {
  const spec = hole.art.spec
  const ring = hole.art.ring
  const run = underTop(ring, Habitat.get()[hole.floor]).reduce((a, b) => (b.length > a.length ? b : a))
  const end = nearestOn(run, artPoint(spec, hole.x, hole.y, spec.end))
  const floor = nearestOn(run, artPoint(spec, hole.x, hole.y, spec.floor))
  const mouth = { x: hole.x, y: hole.y }
  const along = floor < end ? run.slice(0, end + 1) : run.slice(end).reverse()
  const wall = laidEvery([{ x: along[0].x, y: along[0].y - LIP_RISE }, ...along])
  const side = sideOf(ring, wall.xs, wall.ys)
  layDen(hole, [{ pts: [mouth, ...midWay(ring, wall, side)], drop: false }])
  hole.floorOff = Float32Array.from(hole.den.xs, (x, i) => nearestOff(ring, x, hole.den.ys[i]))
  hole.climbs = [{ a: 0, b: hole.den.len, way: measured(wall), side, whole: true }]
}
//
// The way down a bore's middle over its wall (see wallDen): from each of
// the wall's points across the bore along its normal (the hollow's
// `side`) to the wall over it, half way — the bore's width taken at
// MID_CAP times its median at the most (in a chamber, at a closed end) —,
// eased over MID_SMOOTH points either way.
//
function midWay(ring, wall, side) {
  const spans = []
  for (let n = 1; n < wall.xs.length; n++) {
    const tx = wall.xs[n - 1] - wall.xs[n]
    const ty = wall.ys[n - 1] - wall.ys[n]
    const long = Math.hypot(tx, ty) || 1
    const nx = -ty / long * side
    const ny = tx / long * side
    const hit = rayHit(ring, wall.xs[n] + nx * WALL_PROBE, wall.ys[n] + ny * WALL_PROBE, nx, ny)
    spans.push({ x: wall.xs[n], y: wall.ys[n], nx, ny, t: hit ? hit.t + WALL_PROBE : 0 })
  }
  const widths = spans.map(p => p.t).sort((a, b) => a - b)
  const most = widths[Math.floor(widths.length * HALF)] * MID_CAP
  const mids = spans.map(p => ({ x: p.x + p.nx * Math.min(p.t, most) * HALF, y: p.y + p.ny * Math.min(p.t, most) * HALF }))
  return mids.map((_, n) => meanOf(mids, Math.max(0, n - MID_SMOOTH), Math.min(mids.length - 1, n + MID_SMOOTH)))
}
function meanOf(pts, from, to) {
  let x = 0
  let y = 0
  for (let n = from; n <= to; n++) {
    x += pts[n].x
    y += pts[n].y
  }
  return { x: x / (to - from + 1), y: y / (to - from + 1) }
}
//
// How far a point lies from a ring's nearest point.
//
function nearestOff(ring, x, y) {
  let best = Infinity
  for (const p of ring) best = Math.min(best, Math.hypot(p.x - x, p.y - y))
  return best
}
//
// A line through points laid a point every DEN_STEP px (its last point
// too).
//
function laidEvery(pts) {
  const xs = []
  const ys = []
  let left = 0
  for (let n = 1; n < pts.length; n++) {
    const long = Math.hypot(pts[n].x - pts[n - 1].x, pts[n].y - pts[n - 1].y)
    for (; left <= long; left += DEN_STEP) {
      xs.push(pts[n - 1].x + (pts[n].x - pts[n - 1].x) * left / (long || 1))
      ys.push(pts[n - 1].y + (pts[n].y - pts[n - 1].y) * left / (long || 1))
    }
    left -= long
  }
  const last = pts[pts.length - 1]
  xs.push(last.x)
  ys.push(last.y)
  return { xs: Float32Array.from(xs), ys: Float32Array.from(ys) }
}
//
// A painted way laid out of its pieces (see artDen): its points, its
// floor, its chamber; its falls returned (spans along it).
//
function layDen(hole, pieces) {
  const xs = []
  const ys = []
  const lie = []
  const drops = []
  let left = 0
  for (const piece of pieces) {
    const from = xs.length
    for (let n = 1; n < piece.pts.length; n++) {
      const a = piece.pts[n - 1]
      const b = piece.pts[n]
      const long = Math.hypot(b.x - a.x, b.y - a.y)
      for (; left <= long; left += DEN_STEP) {
        xs.push(a.x + (b.x - a.x) * left / (long || 1))
        ys.push(a.y + (b.y - a.y) * left / (long || 1))
        lie.push(piece.drop ? DROP_LIE : 0)
      }
      left -= long
    }
    piece.drop && drops.push([from * DEN_STEP, xs.length * DEN_STEP])
  }
  hole.den = measured({ xs: Float32Array.from(xs), ys: Float32Array.from(ys) })
  hole.floorOff = Float32Array.from(lie)
  hole.drops = drops
  hole.at = { x: xs[xs.length - 1], y: ys[ys.length - 1] }
  return drops
}
//
// The wall climbed up by a fall (see climbAt): from the top it falls from
// (ring index `topI`) the shorter way round the ring down to where it
// lands (`foot`: dropOnto's), laid a point every DEN_STEP px (listed top
// first); the hollow's side of it (`side`: sideOf).
//
function climbOf(ring, [a, b], top, topI, foot) {
  const way = laidEvery([top, ...shorterRun(ring, topI, foot.i), foot.p])
  return { a, b, way: measured(way), side: sideOf(ring, way.xs, way.ys), whole: false }
}
//
// The hollow's side of a line along a ring's wall, listed from its top
// (1 or -1, as most of its points' normals have it, probed WALL_PROBE px
// off: see climbAt).
//
function sideOf(ring, xs, ys) {
  let vote = 0
  for (let n = 1; n < xs.length; n++) {
    const tx = xs[n - 1] - xs[n]
    const ty = ys[n - 1] - ys[n]
    const long = Math.hypot(tx, ty) || 1
    vote += inRing(ring, xs[n] - ty / long * WALL_PROBE, ys[n] + tx / long * WALL_PROBE) ? 1 : -1
  }
  return vote >= 0 ? 1 : -1
}
//
// Whether a point lies inside a closed ring (crossings of a ray to its
// right counted).
//
function inRing(ring, x, y) {
  let inside = false
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    a.y > y !== b.y > y && x < a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y) && (inside = !inside)
  }
  return inside
}
//
// Where a fall straight down from a point lands on a ring: the point
// and the index of the ring's piece it lands on (the point itself, on
// none, when nothing lies under it).
//
function dropOnto(ring, p) {
  const hit = rayHit(ring, p.x, p.y, 0, 1)
  return hit ? { p: { x: p.x, y: p.y + hit.t }, i: hit.i } : { p, i: nearestOn(ring, p) }
}
//
// The ring's point nearest a point.
//
function nearestOn(ring, p) {
  let best = 0
  for (let i = 1; i < ring.length; i++) Math.hypot(ring[i].x - p.x, ring[i].y - p.y) < Math.hypot(ring[best].x - p.x, ring[best].y - p.y) && (best = i)
  return best
}
//
// The ring's points from index `from` on to `to`, the shorter way round
// (along the floor between them, not round all the rest of the hollow).
//
function shorterRun(ring, from, to) {
  const n = ring.length
  const ahead = []
  const back = []
  for (let i = (from + 1) % n; ; i = (i + 1) % n) {
    ahead.push(ring[i])
    if (i === to) break
  }
  for (let i = from; ; i = (i - 1 + n) % n) {
    back.push(ring[i])
    if (i === to) break
  }
  return ahead.length < back.length ? ahead : back
}
//
// Where a ray from (x, y) heading (dx, dy) first meets a ring: how far
// along it, and the index of the ring's piece it meets (null: none).
//
function rayHit(ring, x, y, dx, dy) {
  let best = null
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]
    const q = ring[(i + 1) % ring.length]
    const ex = q.x - p.x
    const ey = q.y - p.y
    const den = dx * ey - dy * ex
    if (!den) continue
    const t = ((p.x - x) * ey - (p.y - y) * ex) / den
    const u = ((p.x - x) * dy - (p.y - y) * dx) / den
    t > 0 && u >= 0 && u <= 1 && (!best || t < best.t) && (best = { t, i })
  }
  return best
}
//
// A painted burrow (see ARTS), over its rect.
//
function paintArt(ctx, dig) {
  const r = dig.art
  ctx.drawImage(artImage(r.spec), r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1)
}
//
// A painted burrow's hollow's outline (see ARTS), once a page a picture:
// picture px points round it, closed.
//
function artOutline(spec) {
  if (outlines.has(spec)) return outlines.get(spec)
  const src = artImage(spec)
  const g = HOLE_ART.grid
  const w = Math.floor(src.width / g)
  const h = Math.floor(src.height / g)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0, w, h)
  const px = ctx.getImageData(0, 0, w, h).data
  freeCanvas(canvas)
  const dist = edgeDistances(px, w, h)
  const inside = new Uint8Array(w * h)
  for (let i = 0; i < inside.length; i++) inside[i] = dist[i] >= spec.rim / g ? 1 : 0
  const traced = traceRing(inside, w, h)
  const outline = resampled(eased(traced.map(([x, y]) => [(x + HALF) * g, (y + HALF) * g])))
  outlines.set(spec, outline)
  return outline
}
//
// A worm net's piece of the picture (see WORM_ART), over its box: drawn
// round its mouth, mirrored and turned as it lies.
//
function paintWorms(ctx, net) {
  const place = net.place
  const spec = place.spec
  const [x, y, w, h] = spec.cut
  ctx.translate(place.x, place.y)
  ctx.rotate(spec.turn)
  ctx.scale(spec.flip ? -WORM_ART.scale : WORM_ART.scale, WORM_ART.scale)
  ctx.drawImage(Atlas.holePicture(WORM_ART.picture), x, y, w, h, x - spec.mouth[0], y - spec.mouth[1], w, h)
}
//
// A worm net's graph read off its piece of the picture (see WORM_ART),
// once a page a net: its points (`nodes`: the tunnels' ends and forks)
// and its ways (`a`, `b`: their ends' points; pts: picture px along the
// tunnel's middle), and its hollow's outlines (rings: picture px).
//
function wormGraph(spec) {
  if (wormGraphs.has(spec)) return wormGraphs.get(spec)
  const g = HOLE_ART.grid
  const [x0, y0, cw, ch] = spec.cut
  const w = Math.ceil(cw / g)
  const h = Math.ceil(ch / g)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(Atlas.holePicture(WORM_ART.picture), x0, y0, w * g, h * g, 0, 0, w, h)
  const px = ctx.getImageData(0, 0, w, h).data
  freeCanvas(canvas)
  const solid = new Uint8Array(w * h)
  for (let i = 0; i < solid.length; i++) solid[i] = px[i * RGBA + ALPHA_AT] >= HOLE_ART.alpha ? 1 : 0
  keepLargest(solid, w, h)
  fillSpecks(solid, w, h)
  const dist = edgeDistances(px, w, h)
  const hollow = solid.map((v, i) => (v && dist[i] >= WORM_ART.rim / g ? 1 : 0))
  thin(solid, w, h)
  const graph = pruned(skeletonGraph(solid, w, h))
  const out = {
    nodes: graph.nodes.map(p => inPicture(spec, [p.x, p.y])),
    ways: graph.ways.map(way => ({ a: way.a, b: way.b, pts: way.pts.map(p => inPicture(spec, p)) })),
    rings: wormRings(hollow, w, h).map(ring => resampled(eased(ring.map(p => inPicture(spec, p)))))
  }
  wormGraphs.set(spec, out)
  return out
}
//
// A grid px of a net's piece (see wormGraph) in picture px: its middle.
//
function inPicture(spec, [x, y]) {
  return [(x + HALF) * HOLE_ART.grid + spec.cut[0], (y + HALF) * HOLE_ART.grid + spec.cut[1]]
}
//
// The parts of a grid's px of value `v`, joined across their corners too
// (`corners`) or not: each px's part (`label`: 1 on; 0 for the other
// value) and every part's size and whether it touches the grid's edge.
//
function partsOf(m, w, h, v, corners) {
  const label = new Int32Array(w * h)
  const parts = [null]
  const stack = []
  const by = corners ? 1 : 2
  for (let i = 0; i < m.length; i++) {
    if (m[i] !== v || label[i]) continue
    const part = { size: 0, edge: false }
    const id = parts.push(part) - 1
    label[i] = id
    stack.push(i)
    while (stack.length) {
      const k = stack.pop()
      const x = k % w
      const y = (k - x) / w
      part.size++
      part.edge = part.edge || x === 0 || y === 0 || x === w - 1 || y === h - 1
      for (let d = 0; d < TRACE.dx.length; d += by) {
        const nx = x + TRACE.dx[d]
        const ny = y + TRACE.dy[d]
        const j = ny * w + nx
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || m[j] !== v || label[j]) continue
        label[j] = id
        stack.push(j)
      }
    }
  }
  return { label, parts }
}
//
// Only the largest part of a mask's px left on.
//
function keepLargest(m, w, h) {
  const { label, parts } = partsOf(m, w, h, 1, true)
  let best = 1
  parts.forEach((part, id) => part && part.size > parts[best].size && (best = id))
  for (let i = 0; i < m.length; i++) m[i] = label[i] === best ? 1 : 0
}
//
// A mask's see-through specks (parts off, inside it, under WORM_ART.speck
// px) filled: no tunnel thinned round them.
//
function fillSpecks(m, w, h) {
  const { label, parts } = partsOf(m, w, h, 0, false)
  for (let i = 0; i < m.length; i++) label[i] && !parts[label[i]].edge && parts[label[i]].size < WORM_ART.speck && (m[i] = 1)
}
//
// A mask thinned down to lines one px wide, by Zhang-Suen's two passes
// in turn until neither takes a px away (none on the grid's edge).
//
function thin(m, w, h) {
  const gone = []
  for (let changed = true; changed;) {
    changed = false
    for (let pass = 0; pass < 2; pass++) {
      gone.length = 0
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) m[y * w + x] && isThinnedAway(m, w, x, y, pass) && gone.push(y * w + x)
      }
      gone.forEach(i => (m[i] = 0))
      changed = changed || gone.length > 0
    }
  }
}
//
// Zhang-Suen's test for a px of a pass: its 8 neighbours (ZS, from the
// north round clockwise), ZS.least..ZS.most of them on, in one run, and
// the pass's own two of its four sides not all on.
//
function isThinnedAway(m, w, x, y, pass) {
  let count = 0
  for (let d = 0; d < NEAR.length; d++) {
    NEAR[d] = m[(y + ZS.dy[d]) * w + x + ZS.dx[d]]
    count += NEAR[d]
  }
  if (count < ZS.least || count > ZS.most || risesOf(NEAR) !== 1) return false
  return pass ? !(NEAR[0] && NEAR[2] && NEAR[6]) && !(NEAR[0] && NEAR[4] && NEAR[6]) : !(NEAR[0] && NEAR[2] && NEAR[4]) && !(NEAR[2] && NEAR[4] && NEAR[6])
}
function risesOf(near) {
  let rises = 0
  for (let d = 0; d < near.length; d++) rises += !near[d] && near[(d + 1) % near.length] ? 1 : 0
  return rises
}
//
// A thinned mask's graph (grid px): its points — every end (one
// neighbour on) and every fork (three or more: those touching made one,
// at their middle) —, and its ways, each walked from a point along its
// px to the point it comes to (a way that runs out nowhere dropped).
//
function skeletonGraph(m, w, h) {
  const node = new Int32Array(w * h).fill(-1)
  const nodes = []
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || node[i] >= 0) continue
    const count = neighboursOn(m, w, h, i)
    count === 1 && (node[i] = nodes.push({ x: i % w, y: Math.floor(i / w) }) - 1)
    count >= 3 && forkAt(m, w, h, node, nodes, i)
  }
  const seen = new Uint8Array(w * h)
  const ways = []
  for (let i = 0; i < node.length; i++) node[i] >= 0 && waysFrom(m, w, h, node, nodes, seen, ways, node[i], i)
  return { nodes, ways }
}
function neighboursOn(m, w, h, i) {
  const x = i % w
  const y = (i - x) / w
  let count = 0
  for (let d = 0; d < TRACE.dx.length; d++) isInside(m, w, h, x + TRACE.dx[d], y + TRACE.dy[d]) && count++
  return count
}
//
// A fork: every fork px touching it on (see skeletonGraph), one point at
// their middle.
//
function forkAt(m, w, h, node, nodes, start) {
  const id = nodes.length
  const stack = [start]
  let sx = 0
  let sy = 0
  let n = 0
  node[start] = id
  while (stack.length) {
    const k = stack.pop()
    const x = k % w
    const y = (k - x) / w
    sx += x
    sy += y
    n++
    for (let d = 0; d < TRACE.dx.length; d++) {
      const j = (y + TRACE.dy[d]) * w + x + TRACE.dx[d]
      if (!isInside(m, w, h, x + TRACE.dx[d], y + TRACE.dy[d]) || node[j] >= 0 || neighboursOn(m, w, h, j) < 3) continue
      node[j] = id
      stack.push(j)
    }
  }
  nodes.push({ x: sx / n, y: sy / n })
}
//
// The ways out of a point's px `i` (see skeletonGraph): one along each of
// its neighbours not walked yet — or, a neighbour another point's, a way
// of no length to it (once).
//
function waysFrom(m, w, h, node, nodes, seen, ways, a, i) {
  const x = i % w
  const y = (i - x) / w
  for (let d = 0; d < TRACE.dx.length; d++) {
    const nx = x + TRACE.dx[d]
    const ny = y + TRACE.dy[d]
    const j = ny * w + nx
    if (!isInside(m, w, h, nx, ny) || node[j] === a || seen[j]) continue
    const b = node[j]
    if (b >= 0) {
      a < b && !ways.some(way => (way.a === a && way.b === b) || (way.a === b && way.b === a)) && ways.push({ a, b, pts: [[nodes[a].x, nodes[a].y], [nodes[b].x, nodes[b].y]] })
      continue
    }
    const way = walk(m, w, h, node, nodes, seen, a, j)
    way && ways.push(way)
  }
}
//
// A way walked from point `a` on from its px `start`: px by px (straight
// neighbours before corner ones) until a point's px is next to it — its
// own only once the way is WORM_ART.join px long (a loop back to it) —,
// null where it runs out.
//
function walk(m, w, h, node, nodes, seen, a, start) {
  const pts = [[nodes[a].x, nodes[a].y]]
  let at = start
  for (;;) {
    const x = at % w
    const y = (at - x) / w
    seen[at] = 1
    pts.push([x, y])
    const end = pointNear(m, w, h, node, x, y, a, pts.length > WORM_ART.join)
    if (end >= 0) return { a, b: end, pts: [...pts, [nodes[end].x, nodes[end].y]] }
    at = nextOn(m, w, h, node, seen, x, y)
    if (at < 0) return null
  }
}
function pointNear(m, w, h, node, x, y, a, home) {
  for (let d = 0; d < TRACE.dx.length; d++) {
    const nx = x + TRACE.dx[d]
    const ny = y + TRACE.dy[d]
    const b = isInside(m, w, h, nx, ny) ? node[ny * w + nx] : -1
    if (b >= 0 && (b !== a || home)) return b
  }
  return -1
}
function nextOn(m, w, h, node, seen, x, y) {
  for (const d of TRACE.straightFirst) {
    const nx = x + TRACE.dx[d]
    const ny = y + TRACE.dy[d]
    const j = ny * w + nx
    if (isInside(m, w, h, nx, ny) && node[j] < 0 && !seen[j]) return j
  }
  return -1
}
//
// A net's graph with what the thinning made of its rim's bumps taken
// out, until none is left: a loop under WORM_ART.spur px (a ring round a
// lump) and a way under WORM_ART.join px between two forks (one fork,
// thinned apart: made one at their middle) dropped, a stub under
// WORM_ART.spur px from a fork to an end dropped, a point with only two
// ways left joining them into one.
//
function pruned(graph) {
  for (let again = true; again;) {
    const degree = degreesOf(graph)
    const i = graph.ways.findIndex(way => isBump(way, degree))
    i >= 0 && dropWay(graph, graph.ways[i], degree)
    again = i >= 0 || joinThrough(graph, degreesOf(graph))
  }
  return graph
}
function degreesOf(graph) {
  const degree = new Int32Array(graph.nodes.length)
  graph.ways.forEach(way => {
    degree[way.a]++
    degree[way.b]++
  })
  return degree
}
function isBump(way, degree) {
  const len = lengthOfGrid(way.pts)
  if (way.a === way.b) return len < WORM_ART.spur
  if (degree[way.a] === 1 || degree[way.b] === 1) return (degree[way.a] === 1) !== (degree[way.b] === 1) && len < WORM_ART.spur
  return len < WORM_ART.join
}
//
// A bump's way out of its graph — one between two forks drawn together
// into one point at their middle (the ways at the second one moved to the
// first).
//
function dropWay(graph, way, degree) {
  graph.ways.splice(graph.ways.indexOf(way), 1)
  if (way.a === way.b || degree[way.a] === 1 || degree[way.b] === 1) return
  const keep = graph.nodes[way.a]
  keep.x = (keep.x + graph.nodes[way.b].x) * HALF
  keep.y = (keep.y + graph.nodes[way.b].y) * HALF
  graph.ways.forEach(other => {
    other.a === way.b && (other.a = way.a)
    other.b === way.b && (other.b = way.a)
    other.a === way.a && (other.pts[0] = [keep.x, keep.y])
    other.b === way.a && (other.pts[other.pts.length - 1] = [keep.x, keep.y])
  })
}
//
// The first point with exactly two ways (not one loop) joined through:
// its two ways made one. False when there is none.
//
function joinThrough(graph, degree) {
  for (let n = 0; n < degree.length; n++) {
    if (degree[n] !== 2) continue
    const two = graph.ways.filter(way => way.a === n || way.b === n)
    if (two.length !== 2) continue
    const [first, second] = two
    const into = first.b === n ? first.pts : [...first.pts].reverse()
    const on = second.a === n ? second.pts : [...second.pts].reverse()
    graph.ways = graph.ways.filter(way => way !== first && way !== second)
    graph.ways.push({ a: first.b === n ? first.a : first.b, b: second.a === n ? second.b : second.a, pts: [...into, ...on.slice(1)] })
    return true
  }
  return false
}
function lengthOfGrid(pts) {
  let len = 0
  for (let n = 1; n < pts.length; n++) len += Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1])
  return len
}
//
// The outlines of a net's hollow (see WORM_ART): round each of its parts
// and round each part of the rest it closes in (a loop's soil inside),
// none under WORM_ART.speck px — grid px points, closed.
//
function wormRings(hollow, w, h) {
  const rings = []
  const inside = new Uint8Array(w * h)
  for (const v of [1, 0]) {
    const { label, parts } = partsOf(hollow, w, h, v, v === 1)
    parts.forEach((part, id) => {
      if (!part || part.size < WORM_ART.speck || (!v && part.edge)) return
      for (let i = 0; i < inside.length; i++) inside[i] = label[i] === id ? 1 : 0
      rings.push(traceRing(inside, w, h))
    })
  }
  return rings
}
//
// Every px's distance from the nearest see-through one (grid px, chamfered:
// two passes, a step 1 straight and TRACE.diag across).
//
function edgeDistances(px, w, h) {
  const dist = new Float32Array(w * h)
  for (let i = 0; i < dist.length; i++) dist[i] = px[i * RGBA + ALPHA_AT] >= HOLE_ART.alpha ? Infinity : 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      dist[i] && (dist[i] = Math.min(dist[i], distAt(dist, w, h, x - 1, y) + 1, distAt(dist, w, h, x, y - 1) + 1, distAt(dist, w, h, x - 1, y - 1) + TRACE.diag, distAt(dist, w, h, x + 1, y - 1) + TRACE.diag))
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x
      dist[i] && (dist[i] = Math.min(dist[i], distAt(dist, w, h, x + 1, y) + 1, distAt(dist, w, h, x, y + 1) + 1, distAt(dist, w, h, x + 1, y + 1) + TRACE.diag, distAt(dist, w, h, x - 1, y + 1) + TRACE.diag))
    }
  }
  return dist
}
function distAt(dist, w, h, x, y) {
  return x < 0 || y < 0 || x >= w || y >= h ? 0 : dist[y * w + x]
}
//
// The outline round the first region of `inside` met going along its
// rows (Moore's neighbour tracing, clockwise: TRACE's eight ways, from
// the west round; done back at its start as it set out): grid px points.
//
function traceRing(inside, w, h) {
  const start = inside.indexOf(1)
  const sx = start % w
  const sy = Math.floor(start / w)
  let cx = sx
  let cy = sy
  let bx = sx - 1
  let by = sy
  const ring = []
  for (let n = 0; n < TRACE.most; n++) {
    ring.push([cx, cy])
    const from = wayOf(bx - cx, by - cy)
    let moved = false
    for (let k = 1; k <= TRACE.dx.length && !moved; k++) {
      const d = (from + k) % TRACE.dx.length
      if (!isInside(inside, w, h, cx + TRACE.dx[d], cy + TRACE.dy[d])) continue
      const back = (d + TRACE.dx.length - 1) % TRACE.dx.length
      bx = cx + TRACE.dx[back]
      by = cy + TRACE.dy[back]
      cx += TRACE.dx[d]
      cy += TRACE.dy[d]
      moved = true
    }
    if (!moved || (cx === sx && cy === sy && bx === sx - 1 && by === sy)) break
  }
  return ring
}
function isInside(inside, w, h, x, y) {
  return x >= 0 && y >= 0 && x < w && y < h && inside[y * w + x] === 1
}
function wayOf(dx, dy) {
  for (let d = 0; d < TRACE.dx.length; d++) if (TRACE.dx[d] === dx && TRACE.dy[d] === dy) return d
  return 0
}
//
// A ring's points each the mean of HOLE_ART.smooth points either side of
// it (round its ends: closed).
//
function eased(ring) {
  const n = ring.length
  const r = HOLE_ART.smooth
  return ring.map((_, i) => {
    let x = 0
    let y = 0
    for (let k = -r; k <= r; k++) {
      const p = ring[(i + k + n) % n]
      x += p[0]
      y += p[1]
    }
    return [x / (r * 2 + 1), y / (r * 2 + 1)]
  })
}
//
// A ring laid a point every HOLE_ART.step px along it.
//
function resampled(ring) {
  const out = [ring[0]]
  let left = HOLE_ART.step
  for (let i = 1; i <= ring.length; i++) {
    const a = ring[i - 1]
    const b = ring[i % ring.length]
    let piece = Math.hypot(b[0] - a[0], b[1] - a[1])
    let ax = a[0]
    let ay = a[1]
    while (piece >= left) {
      const u = left / piece
      ax += (b[0] - ax) * u
      ay += (b[1] - ay) * u
      out.push([ax, ay])
      piece -= left
      left = HOLE_ART.step
    }
    left -= piece
  }
  return out
}
//
// How much deeper a burrow must go than its shape says for its roof to
// stay ROOF px under the soil's top all along past its mouth (the floor
// may fall away the way it runs): its line laid without wandering, and
// at every sample the bore's top against the soil's top there.
//
function undercut(floor, shape, x, y, side) {
  const line = denLine(createSeededRandom(0), { ...shape, wander: 0 }, x, y, side)
  let need = 0
  let s = 0
  for (let n = 1; n < line.xs.length; n++) {
    s += Math.hypot(line.xs[n] - line.xs[n - 1], line.ys[n] - line.ys[n - 1])
    if (s < DEN_FLARE + ROOF_FROM) continue
    const top = line.ys[n] - boreHalf(shape, s, line) * (1 + CHAMBER_RISE)
    need = Math.max(need, Habitat.topY(floor, line.xs[n]) + ROOF - top)
  }
  return need
}
//
// A burrow's middle line, every SAMPLE px (DEN_CAP_STEP px over the
// chamber's far half, so its end is round): from the mouth down its legs
// — round every corner on an arc that meets both stretches without a
// corner (see rounded) — to the chamber's middle (`mid`: its sample) and
// on the way it came in to the chamber's far end; wandering off that line
// a little, never at its two ends.
//
function denLine(rng, shape, x, y, side) {
  const corners = cornersOf(shape, x, y, side)
  const pieces = rounded(corners, shape.bend)
  const toMid = pieces.reduce((sum, piece) => sum + piece.len, 0)
  pieces.push({ len: shape.room[0], from: corners[corners.length - 1], way: pieces[pieces.length - 1].way })
  const total = toMid + shape.room[0]
  const xs = []
  const ys = []
  let mid = 0
  const wander = { at: rng() * TAU }
  for (let s = 0; s <= total + 1e-6;) {
    const point = pointAt(pieces, Math.min(s, total))
    const off = Math.sin(Math.min(1, s / toMid) * Math.PI) * (shape.wander ?? DEN_WANDER) * Math.sin(s / DEN_WANDER_LEN * TAU + wander.at)
    const t = denTangent(pieces, Math.min(s, total))
    xs.push(point.x - t.y * off)
    ys.push(point.y + t.x * off)
    s <= toMid && (mid = xs.length - 1)
    if (s >= total) break
    const step = s > toMid + shape.room[0] * HALF ? DEN_CAP_STEP : SAMPLE
    s = s < toMid && s + step > toMid ? toMid : s + step
  }
  return { xs: Float32Array.from(xs), ys: Float32Array.from(ys), mid, toMid, total }
}
//
// A burrow's corners: its mouth (DEN_LIP px over the soil's top), the end
// of each of its legs (from the soil's top there, to its side), and the
// chamber it runs on to (`to`), if it shares one — the last of them its
// chamber's middle.
//
function cornersOf(shape, x, y, side) {
  const corners = [{ x, y: y - DEN_LIP }]
  let cx = x
  let cy = y
  for (const [along, down] of shape.legs) {
    cx += side * along
    cy += down
    corners.push({ x: cx, y: cy })
  }
  shape.to && corners.push({ x: shape.to.x, y: shape.to.y })
  return corners
}
//
// A line through corners as pieces: straight stretches and, at every
// corner between, an arc of `bend` px radius meeting both without a
// corner — smaller where the stretches are too short for it (an arc
// takes no more than the stretch before it has left, nor more than half
// the one after it).
//
function rounded(corners, bend) {
  const pieces = []
  let from = corners[0]
  for (let n = 1; n < corners.length - 1; n++) {
    const p = corners[n]
    const next = corners[n + 1]
    const u = unit(p.x - from.x, p.y - from.y)
    const v = unit(next.x - p.x, next.y - p.y)
    const turn = Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y)
    const tan = Math.tan(Math.abs(turn) * HALF)
    const room = Math.min(Math.hypot(p.x - from.x, p.y - from.y), Math.hypot(next.x - p.x, next.y - p.y) * HALF)
    const r = tan > 0 ? Math.min(bend, room / tan) : bend
    const cut = r * tan
    const a = { x: p.x - u.x * cut, y: p.y - u.y * cut }
    const toCentre = Math.sign(turn)
    const c = { x: a.x - u.y * toCentre * r, y: a.y + u.x * toCentre * r }
    pieces.push({ len: Math.hypot(a.x - from.x, a.y - from.y), from, way: u })
    toCentre && pieces.push({ len: Math.abs(turn) * r, c, r, start: Math.atan2(a.y - c.y, a.x - c.x), turn: toCentre })
    from = { x: p.x + v.x * cut, y: p.y + v.y * cut }
  }
  const end = corners[corners.length - 1]
  pieces.push({ len: Math.hypot(end.x - from.x, end.y - from.y), from, way: unit(end.x - from.x, end.y - from.y) })
  return pieces
}
//
// The point `s` px along a burrow's middle line: on one of its pieces —
// a straight stretch (from, way) or the bend's arc (centre c, radius r,
// from the angle `start`, turning `turn`).
//
function pointAt(pieces, s) {
  let left = s
  let n = 0
  while (n < pieces.length - 1 && left > pieces[n].len) left -= pieces[n++].len
  const piece = pieces[n]
  const t = Math.min(left, piece.len)
  if (piece.c) {
    const angle = piece.start + piece.turn * t / piece.r
    return { x: piece.c.x + Math.cos(angle) * piece.r, y: piece.c.y + Math.sin(angle) * piece.r }
  }
  return { x: piece.from.x + piece.way.x * t, y: piece.from.y + piece.way.y * t }
}
function denTangent(pieces, s) {
  const a = pointAt(pieces, Math.max(0, s - 1))
  const b = pointAt(pieces, s + 1)
  return unit(b.x - a.x, b.y - a.y)
}
function unit(x, y) {
  const len = Math.hypot(x, y) || 1
  return { x: x / len, y: y / len }
}
//
// A burrow's bore round its middle line: its half width at every sample
// (the mouth's flare, the bore, the chamber's egg blended in, the round
// end), its middle lifted toward its roof over the chamber, both walls
// cut; how far under the way its floor lies (floorOff: for an animal on
// it); stones in the walls, crumbs on the floor.
//
function cutBore(rng, hole, line, shape) {
  const count = line.xs.length
  const bore = { lx: new Float32Array(count), ly: new Float32Array(count), rx: new Float32Array(count), ry: new Float32Array(count) }
  const left = cutEdge(rng, count)
  const right = cutEdge(rng, count)
  hole.floorOff = new Float32Array(line.mid + 1)
  let s = 0
  let pebbleIn = rng() * DEN_PEBBLE_GAP
  const roomFloor = []
  for (let n = 0; n < count; n++) {
    s += n ? Math.hypot(line.xs[n] - line.xs[n - 1], line.ys[n] - line.ys[n - 1]) : 0
    const from = Math.max(0, n - 1)
    const to = Math.min(count - 1, n + 1)
    const t = unit(line.xs[to] - line.xs[from], line.ys[to] - line.ys[from])
    const nx = t.y
    const ny = -t.x
    const roof = ny < 0 ? 1 : -1
    const wide = boreHalf(shape, s, line)
    const lift = CHAMBER_RISE * Math.max(0, wide - shape.wall) * roof
    const end = 1 - Math.max(0, (s - line.total + DEN_FLARE) / DEN_FLARE)
    const cx = line.xs[n] + nx * lift
    const cy = line.ys[n] + ny * lift
    const l = Math.max(0, wide + left[n] * end)
    const r = Math.max(0, wide + right[n] * end)
    bore.lx[n] = cx + nx * l
    bore.ly[n] = cy + ny * l
    bore.rx[n] = cx - nx * r
    bore.ry[n] = cy - ny * r
    n <= line.mid && (hole.floorOff[n] = wide - Math.abs(lift))
    rng() < CRUMB_CHANCE && hole.crumbs.push({ x: cx - nx * roof * (wide - CRUMB_R * 2), y: cy - ny * roof * (wide - CRUMB_R * 2), r: CRUMB_R + rng() * CRUMB_R_RANGE })
    const room = s > line.toMid - shape.room[0] * HALF
    room && roomFloor.push({ x: bore.lx[n], y: bore.ly[n] }, { x: bore.rx[n], y: bore.ry[n] })
    pebbleIn -= SAMPLE
    if (room || pebbleIn > 0 || s < DEN_FLARE || Math.abs(t.y) > STONE_STEEP) continue
    pebbleIn = DEN_PEBBLE_GAP + rng() * PEBBLE_GAP_RANGE
    const floorL = roof < 0
    hole.stones.push(floorStone(rng, floorL ? bore.lx[n] : bore.rx[n], floorL ? bore.ly[n] : bore.ry[n], STONE_H + rng() * STONE_H_RANGE))
  }
  roomStones(rng, hole, roomFloor)
  hole.bore = bore
}
//
// A stone lying on a bore's floor at (x, y), `h` px tall.
//
function floorStone(rng, x, y, h) {
  return { name: Atlas.SOIL_STONES[Math.floor(rng() * Atlas.SOIL_STONES.length)], x, y: y + STONE_SINK, h, angle: (rng() - HALF) * PEBBLE_TURN, flip: rng() < HALF }
}
//
// The stones lying in a chamber (see STONE_ROOM): on the lowest points of
// its walls, no two within STONE_ROOM.gap px across — on its bottom,
// whichever way its burrow comes into it.
//
function roomStones(rng, hole, floor) {
  floor.sort(byDepth)
  const laid = []
  for (let i = 0; i < floor.length && laid.length < STONE_ROOM.count; i++) {
    const p = floor[i]
    if (laid.some(q => Math.abs(q.x - p.x) < STONE_ROOM.gap)) continue
    laid.push(p)
    hole.stones.push(floorStone(rng, p.x, p.y, STONE_ROOM.h[0] + rng() * STONE_ROOM.h[1]))
  }
}
function byDepth(a, b) {
  return b.y - a.y
}
//
// A bore's half width `s` px along its middle line: the mouth's half
// width at the top drawn in to the bore's own over DEN_FLARE px; the
// chamber's egg round its middle (`room`), blended smoothly into the
// bore (a soft max: DEN_BLEND); past the chamber's middle the bore itself
// closes in, so the chamber's far end is round.
//
function boreHalf(shape, s, line) {
  const flare = Math.max(0, 1 - s / DEN_FLARE)
  const past = Math.max(0, s - line.toMid) / shape.room[0]
  const bore = (shape.wall + (shape.half - shape.wall) * flare * flare) * Math.sqrt(Math.max(0, 1 - past * past))
  const e = (s - line.toMid) / shape.room[0]
  const egg = shape.room[1] * Math.sqrt(Math.max(0, 1 - e * e))
  return Math.pow(Math.pow(bore, DEN_BLEND) + Math.pow(egg, DEN_BLEND), 1 / DEN_BLEND)
}
//
// One wall's cut along a bore (px out past its half width at every
// sample): two slow swells, a fine jag, and here and there a flat-sided
// chip out of the soil or a lip into the bore.
//
function cutEdge(rng, count) {
  const out = new Float32Array(count)
  const swells = DEN_SWELL.map(([px, wave]) => ({ px, wave, at: rng() * TAU }))
  for (let n = 0; n < count; n++) {
    const s = n * SAMPLE
    out[n] += swells.reduce((sum, w) => sum + w.px * Math.sin(s / w.wave * TAU + w.at), 0) + (rng() - HALF) * DEN_JAG
    if (rng() >= DEN_CHIP_CHANCE) continue
    const deep = DEN_CHIP.deep[0] + rng() * (DEN_CHIP.deep[1] - DEN_CHIP.deep[0])
    const long = Math.max(2, Math.round((DEN_CHIP.long[0] + rng() * (DEN_CHIP.long[1] - DEN_CHIP.long[0])) / SAMPLE))
    for (let m = 0; m < long && n + m < count; m++) {
      const u = (m + HALF) / long
      out[n + m] += deep * Math.min(1, Math.min(u, 1 - u) / DEN_CHIP_RAMP)
    }
  }
  return out
}
function onStone(stones, x, half) {
  return stones.some(span => x + half + HOLE_STONE_CLEAR > span.x1 && x - half - HOLE_STONE_CLEAR < span.x2)
}
//
// The bores of some burrows as one path, their union once it is filled: every
// way laid down piece by piece, each piece between two of its samples two
// triangles, all of them wound the same way round. Filled as one outline a
// way's torn walls crossing at a tight bend left holes in it, and two ways
// (or a way's pieces) laid over each other with a share of alpha each put on
// twice as much there: the roots behind showed bands across. A mask for it,
// as big as the roots' whole picture, was 63 MB.
//
function traceBores(ctx, holes) {
  ctx.beginPath()
  holes.forEach(hole => (hole.art ? traceOutline(ctx, hole.art.ring) : tracePieces(ctx, hole.bore)))
}
function traceOutline(ctx, ring) {
  const way = ring.reduce((sum, p, i) => sum + crossOf(p, ring[(i + 1) % ring.length]), 0) < 0 ? -1 : 1
  for (let i = 0; i < ring.length; i++) {
    const p = ring[way > 0 ? i : ring.length - 1 - i]
    i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
  }
  ctx.closePath()
}
function crossOf(p, q) {
  return p.x * q.y - q.x * p.y
}
function tracePieces(ctx, { lx, ly, rx, ry }) {
  for (let n = 0; n + 1 < lx.length; n++) {
    traceTriangle(ctx, lx[n], ly[n], lx[n + 1], ly[n + 1], rx[n + 1], ry[n + 1])
    traceTriangle(ctx, lx[n], ly[n], rx[n + 1], ry[n + 1], rx[n], ry[n])
  }
}
function traceTriangle(ctx, ax, ay, bx, by, cx, cy) {
  const isTurned = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay) < 0
  ctx.moveTo(ax, ay)
  isTurned ? ctx.lineTo(cx, cy) : ctx.lineTo(bx, by)
  isTurned ? ctx.lineTo(bx, by) : ctx.lineTo(cx, cy)
  ctx.closePath()
}
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
function fillWay(ctx, way) {
  outlineWay(ctx, way)
  ctx.fill()
}
function outlineWay(ctx, way) {
  ctx.beginPath()
  for (let n = 0; n < way.lx.length; n++) n ? ctx.lineTo(way.lx[n], way.ly[n]) : ctx.moveTo(way.lx[n], way.ly[n])
  for (let n = way.rx.length - 1; n >= 0; n--) ctx.lineTo(way.rx[n], way.ry[n])
  ctx.closePath()
}
//
// A burrow in the soil's cut (see RIM): the rims of all its ways and
// their crumbs, the bores over them (each
// darker toward the chamber): every way's rim under every bore, so where
// they run into one chamber no rim shows inside it; inside each, the
// shadow under its roof and the lit band on its floor, its back wall, the
// rootlets hanging from its roof; crumbs and the stones on its floor.
//
function paintDig(ctx, dig) {
  dig.holes.forEach(hole => paintRim(ctx, hole))
  dig.holes.forEach(hole => paintSpecks(ctx, hole))
  dig.holes.forEach(hole => paintBore(ctx, hole))
  dig.holes.forEach(hole => {
    ctx.save()
    outlineWay(ctx, hole.bore)
    ctx.clip()
    paintInner(ctx, hole)
    paintBackWall(ctx, hole)
    paintHanging(ctx, hole)
    ctx.restore()
  })
  dig.holes.forEach(hole => paintCrumbs(ctx, hole))
  dig.holes.forEach(hole => paintStones(ctx, hole))
}
//
// A point of a bore's wall (`side` 0 its left, 1 its right; the n-th
// sample) and its outward way (away from the other wall) — into AT; false
// where the walls meet (its ends).
//
function wallAt(bore, side, n) {
  AT.x = side ? bore.rx[n] : bore.lx[n]
  AT.y = side ? bore.ry[n] : bore.ly[n]
  const dx = AT.x - (side ? bore.lx[n] : bore.rx[n])
  const dy = AT.y - (side ? bore.ly[n] : bore.ry[n])
  const len = Math.hypot(dx, dy)
  if (len < WALL_LEAST) return false
  AT.nx = dx / len
  AT.ny = dy / len
  return true
}
//
// A bore's rim (see RIM) tone by tone (a roof's lit, a floor's shaded),
// each a union of rounds along its walls, as wide as the rim is there.
//
function paintRim(ctx, hole) {
  const bore = hole.bore
  const seed = RIM.seed + Math.round(hole.x)
  for (let tone = 0; tone < RIM_TONES; tone++) {
    ctx.fillStyle = RIM_FILLS[tone]
    ctx.beginPath()
    for (let side = 0; side < 2; side++) {
      for (let n = 0; n < bore.lx.length; n++) {
        if (!wallAt(bore, side, n)) continue
        const up = Math.max(0, -AT.ny)
        if (Math.min(RIM_TONES - 1, Math.floor(up * RIM_TONES)) !== tone) continue
        const r = rimWidth(n, side, up, seed)
        ctx.moveTo(AT.x + r, AT.y)
        ctx.arc(AT.x, AT.y, r, 0, TAU)
      }
    }
    ctx.fill()
  }
}
//
// The crumbs speckling a bore's rim (see SPECK): the same for every
// picture (by the burrow's own seed).
//
function paintSpecks(ctx, hole) {
  const bore = hole.bore
  const seed = RIM.seed + Math.round(hole.x)
  const rng = createSeededRandom(SPECK.seed + Math.round(hole.x))
  ctx.globalAlpha = SPECK.alpha
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < bore.lx.length; n++) {
      if (!wallAt(bore, side, n) || rng() >= SPECK.chance) continue
      const out = rimWidth(n, side, Math.max(0, -AT.ny), seed) * rng()
      ctx.fillStyle = rng() < HALF ? COLORS.rimEdge : COLORS.rimLight
      ctx.beginPath()
      ctx.arc(AT.x + AT.nx * out, AT.y + AT.ny * out, SPECK.r + rng() * SPECK.range, 0, TAU)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}
function rimWidth(n, side, up, seed) {
  const swell = noise1(n * SAMPLE / RIM.lumpLen, seed + side) * 2 - 1
  const jag = noise1(n, seed + side + 2) * 2 - 1
  return Math.max(0, (RIM.w + RIM.lit * up) * (1 + RIM.lump * swell) + RIM.jag * jag)
}
//
// The rim's tones, from a floor's to a roof's (see RIM_TONES).
//
function rimFills() {
  const [r1, g1, b1] = parseHex(COLORS.rimShade)
  const [r2, g2, b2] = parseHex(COLORS.rimLight)
  const out = []
  for (let i = 0; i < RIM_TONES; i++) {
    const u = i / (RIM_TONES - 1)
    out.push(`rgb(${Math.round(r1 + (r2 - r1) * u)}, ${Math.round(g1 + (g2 - g1) * u)}, ${Math.round(b1 + (b2 - b1) * u)})`)
  }
  return out
}
//
// Inside a bore (see INNER): the shadow under its roof — two steps, so it
// fades in — and the lit band along its floor, each a union of rounds on
// its walls (one alpha all over it, no overlap darker).
//
function paintInner(ctx, hole) {
  ctx.fillStyle = COLORS.boreShadow
  ctx.globalAlpha = INNER.creviceAlpha
  wallBand(ctx, hole.bore, INNER.crevice)
  ctx.globalAlpha = INNER.shadowAlpha
  wallRounds(ctx, hole.bore, -1, INNER.shadow)
  wallRounds(ctx, hole.bore, -1, INNER.shadow * HALF)
  ctx.fillStyle = COLORS.boreFloor
  ctx.globalAlpha = INNER.floorAlpha
  wallRounds(ctx, hole.bore, 1, INNER.floor)
  ctx.globalAlpha = 1
}
//
// A band `r` px round a bore's walls (a union of rounds on them, its
// outer half under the rim).
//
function wallBand(ctx, bore, r) {
  ctx.beginPath()
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < bore.lx.length; n++) {
      if (!wallAt(bore, side, n)) continue
      ctx.moveTo(AT.x + r, AT.y)
      ctx.arc(AT.x, AT.y, r, 0, TAU)
    }
  }
  ctx.fill()
}
//
// A union of rounds on a bore's walls, each as big as `r` times how far
// its outward way points along `way` (-1 up: its roof; 1 down: its floor).
//
function wallRounds(ctx, bore, way, r) {
  ctx.beginPath()
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < bore.lx.length; n++) {
      if (!wallAt(bore, side, n) || AT.ny * way <= 0) continue
      const rr = r * AT.ny * way
      ctx.moveTo(AT.x + rr, AT.y)
      ctx.arc(AT.x, AT.y, rr, 0, TAU)
    }
  }
  ctx.fill()
}
//
// The rootlets hanging from a bore's roof (see HANG): the same for every
// picture (by the burrow's own seed).
//
function paintHanging(ctx, hole) {
  const bore = hole.bore
  const rng = createSeededRandom(HANG.seed + Math.round(hole.x))
  ctx.strokeStyle = COLORS.rootlet
  ctx.lineWidth = HANG.w
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let side = 0; side < 2; side++) {
    let next = (HANG.every[0] + rng() * (HANG.every[1] - HANG.every[0])) / SAMPLE
    for (let n = 0; n < bore.lx.length; n++) {
      if (--next > 0 || !wallAt(bore, side, n) || -AT.ny < HANG.roofFrom) continue
      next = (HANG.every[0] + rng() * (HANG.every[1] - HANG.every[0])) / SAMPLE
      const dx = -AT.nx * (1 - HANG.droop)
      const dy = -AT.ny * (1 - HANG.droop) + HANG.droop
      hangRootlet(ctx, rng, AT.x, AT.y, Math.atan2(dy, dx), HANG.long[0] + rng() * (HANG.long[1] - HANG.long[0]), true)
    }
  }
}
//
// One rootlet from (x, y) heading `a`, `long` px in HANG.kinks kinks — a
// first one forking half way along, one in HANG.fork.
//
function hangRootlet(ctx, rng, x, y, a, long, first) {
  const step = long / HANG.kinks
  const forkAt = first && rng() < HANG.fork ? Math.floor(HANG.kinks * HALF) : -1
  let px = x
  let py = y
  let way = a
  ctx.beginPath()
  ctx.moveTo(px, py)
  for (let i = 0; i < HANG.kinks; i++) {
    way += (rng() - HALF) * 2 * HANG.turn
    px += Math.cos(way) * step
    py += Math.sin(way) * step
    ctx.lineTo(px, py)
    if (i !== forkAt) continue
    ctx.stroke()
    hangRootlet(ctx, rng, px, py, way + (rng() < HALF ? -1 : 1) * HANG.turn * 2, long * HALF, false)
    ctx.beginPath()
    ctx.moveTo(px, py)
  }
  ctx.stroke()
}
//
// Crumbs of soil in a bore.
//
function paintCrumbs(ctx, dug) {
  ctx.globalAlpha = RIM_ALPHA
  ctx.fillStyle = COLORS.tunnelRim
  dug.crumbs.forEach(crumb => {
    ctx.beginPath()
    ctx.arc(crumb.x, crumb.y, crumb.r, 0, TAU)
    ctx.fill()
  })
  ctx.globalAlpha = 1
}
//
// The stones lying on a bore's floor, each its shadow under it first (see
// STONE_SHADOW).
//
function paintStones(ctx, hole) {
  ctx.fillStyle = COLORS.boreShadow
  ctx.globalAlpha = STONE_SHADOW.alpha
  hole.stones.forEach(stone => {
    ctx.beginPath()
    ctx.ellipse(stone.x, stone.y, stone.h * STONE_SHADOW.rx, stone.h * STONE_SHADOW.ry, 0, 0, TAU)
    ctx.fill()
  })
  ctx.globalAlpha = 1
  hole.stones.forEach(stone => Atlas.drawPiece(ctx, stone.name, stone.x, stone.y, stone.h, { angle: stone.angle, flip: stone.flip, shade: COLORS.boreDeep, shadeAmount: STONE_SHADE }))
}
function paintBore(ctx, hole) {
  const shade = ctx.createLinearGradient(hole.x, hole.y, hole.at.x, hole.at.y)
  shade.addColorStop(0, COLORS.bore)
  shade.addColorStop(1, COLORS.boreDeep)
  ctx.fillStyle = shade
  fillWay(ctx, hole.bore)
}
//
// A burrow's back wall, inside its bore: fine cracks with a faint lit
// edge, small dark stones (the same for every picture: by the burrow's
// own seed).
//
function paintBackWall(ctx, hole) {
  const rng = createSeededRandom(IN_SEED + Math.round(hole.x))
  const den = hole.den
  const at = { x: 0, y: 0 }
  for (let s = rng() * IN_CRACK_EVERY; s < den.len; s += IN_CRACK_EVERY * (HALF + rng())) {
    pointOn(den, s, at)
    const across = (rng() - HALF) * 2 * IN_ACROSS * floorAt(hole, s)
    paintInCrack(ctx, rng, at.x, at.y + across)
  }
  ctx.globalAlpha = 1
  for (let s = rng() * IN_STONE_EVERY; s < den.len; s += IN_STONE_EVERY * (HALF + rng())) {
    pointOn(den, s, at)
    const across = (rng() - HALF) * 2 * IN_ACROSS * floorAt(hole, s)
    Atlas.drawPiece(ctx, Atlas.SOIL_STONES[Math.floor(rng() * Atlas.SOIL_STONES.length)], at.x, at.y + across, IN_STONE_H + rng() * IN_STONE_H_RANGE, { angle: (rng() - HALF) * 2 * PEBBLE_TURN, flip: rng() < HALF, shade: COLORS.boreDeep, shadeAmount: IN_STONE_SHADE })
  }
}
//
// One fine crack in a burrow's back wall: a few short kinks from (x, y),
// dark, a faint lit edge just over it.
//
function paintInCrack(ctx, rng, x, y) {
  const kinks = IN_CRACK_KINKS + Math.floor(rng() * IN_CRACK_KINKS_RANGE)
  const xs = [x]
  const ys = [y]
  let way = rng() * TAU
  for (let i = 0; i < kinks; i++) {
    way += (rng() - HALF) * 2 * IN_KINK_TURN
    const long = IN_KINK + rng() * IN_KINK_RANGE
    xs.push(xs[i] + Math.cos(way) * long)
    ys.push(ys[i] + Math.sin(way) * long)
  }
  ctx.lineJoin = 'miter'
  ctx.globalAlpha = IN_LIT_ALPHA
  ctx.strokeStyle = COLORS.tunnelRim
  ctx.lineWidth = IN_CRACK_W
  strokeKinks(ctx, xs, ys, -IN_LIT)
  ctx.globalAlpha = 1
  ctx.strokeStyle = COLORS.boreCrack
  ctx.lineWidth = IN_CRACK_W + rng() * IN_CRACK_W_RANGE
  strokeKinks(ctx, xs, ys, 0)
}
function strokeKinks(ctx, xs, ys, dy) {
  ctx.beginPath()
  for (let i = 0; i < xs.length; i++) i ? ctx.lineTo(xs[i], ys[i] + dy) : ctx.moveTo(xs[i], ys[i] + dy)
  ctx.stroke()
}
