import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as SoilDetail from './cave-soil-detail.js'
import * as Strata from './cave-strata.js'
import * as Layout from './cave-layout.js'
import * as LayerScan from './cave-layer-scan.js'
//
// The cave's platforms, assembled from the soil kit (cave-earth.js):
//
// - a ledge is a slab of soil hanging in the air: the soil block inside,
//   a ragged underside (edgeB pieces) along its lobed bottom, at each free
//   end a ragged face (edgeB pieces on their side) with corner pieces,
//   the top strips along its base line (Layout) — fading out over the top
//   corner at a free end, running on into a wall or into the mass it joins;
// - a ground is the same soil down to the world's bottom;
// - a float is a short soil platform of platforms.png hanging in the air,
//   the middle of its top on its line (a top flat, sloping, dished or
//   arched: the hero walks it as drawn).
//
// A ledge's or a ground's top carries clusters of stones — one big, a
// few small round it — resting on the art's own surface, each on a heap
// of soil under it. The small ones are baked into the platform, so the
// walking surface is uneven (the hero walks over them); the big one is
// only recorded here (frontStones): cave-front.js draws it in front of
// the hero, who walks behind it. Each platform is built once per page into its own
// layer; cave-ground.js reads the walkable line off its top. A ledge's or
// a ground's layer then takes the soil's small life over it (clods, pits,
// patches, faint layers, its lit top edge, the shade under it:
// cave-soil-detail.js) — its solid pixels as they were.
// What is read off the layers (each top's line, its big stones and the
// stretches its stones take, a float's solid pixels) is kept between
// visits (DATA_BAKE, bake-cache.js: keepBakes): read from the store, no
// layer is built for it — only to be painted. The platforms are kept in
// the order their layers were built (the big stones come out so).
//
const DATA_BAKE = 'platforms'

const ART_PAD = 40
//
// A platform's soil is a world mass: what stands in front of the roots in
// it is kept under FRONT_KEY and its id (Earth.hideBehind).
//
const FRONT_KEY = 'platform-'
const OUTLINE_STEP = 6
//
// The top: a soft wave over the base line (Layout's knots), so no top
// runs ruler-straight.
//
const TOP_WAVE = 8
const TOP_WAVE_STRETCH = 1.6
const TOP_WAVE_SEED_MUL = 2.9
//
// The long floors (RELIEF_FLOORS) are no level ways: gentle rises and dips
// lie along them (RELIEF px, the noise drawn RELIEF_STRETCH times as long)
// with small lumps and hollows on those (LUMP px, LUMP_STRETCH) — eased to
// nothing over RELIEF_FADE px toward what stands on a floor by its own
// line: burrows' mouths and worms' nets (MOUTH_CLEAR, NET_CLEAR px either
// way), feet of the stalked creatures (FOOT_CLEAR), the pools and the lake
// (POOL_CLEAR past their banks), the stakes, the pit, the entry (ENTRY_CLEAR
// from the left wall), the mound at the corridor's left end (MOUND_CLEAR).
//
const RELIEF_FLOORS = ['hallFloor', 'passage', 'depths']
const RELIEF = 11
const RELIEF_STRETCH = 3.1
const RELIEF_SEED_MUL = 5.3
const LUMP = 3.5
const LUMP_STRETCH = 0.75
const LUMP_SEED_MUL = 7.7
const RELIEF_FADE = 90
const MOUTH_CLEAR = 70
const NET_CLEAR = 110
const FOOT_CLEAR = 45
const POOL_CLEAR = 50
const ENTRY_CLEAR = 260
const MOUND_CLEAR = 500
const clearings = new Map()
//
// A ledge: its thickness under the top line (unless it gives its
// underside: one Y, or knots — eased from one to the next by the
// smoothstep whose first factor is BOTTOM_EASE) — LEDGE_THICK give or take THICK_AMP, wandering slowly along
// it (THICK_STRETCH, THICK_SEED_MUL), so no slab is the same depth all
// along — how far it runs on into a mass it joins. Its underside is
// never straight: broad lobes and fine ones, and soil bulging down here
// and there (a bulge every BULGE_GAP..+RANGE px, BULGE_DEPTH..+RANGE deep,
// BULGE_HALF..+RANGE px either side).
//
const LEDGE_THICK = 140
const BOTTOM_EASE = 3
const THICK_AMP = 65
const THICK_STRETCH = 1.5
const THICK_SEED_MUL = 5.3
const JOIN_PAD = 40
const LOBE_AMP = 9
const LOBE_STRETCH = 1.2
const LOBE_SEED_MUL = 1.7
const LOBE_FINE_AMP = 2
const LOBE_FINE_STRETCH = 0.6
const LOBE_FINE_SEED_MUL = 3.3
const BULGE_GAP = 110
const BULGE_GAP_RANGE = 150
const BULGE_DEPTH = 3
const BULGE_DEPTH_RANGE = 7
const BULGE_HALF = 80
const BULGE_HALF_RANGE = 60
const BULGE_SEED = 9
//
// A free end is no square cut, and no two ends alike (each end's shape is
// picked from the platform's seed and its side; a platform's own `end`
// overrides any of it): its top rounds down into
// the face over END_ROUND..+RANGE px; the face leans in by
// END_LEAN..+RANGE px toward the bottom and bows out by up to END_BOW px
// on the way; over END_TAPER..+RANGE px the ledge thins to
// END_SHARE..+RANGE of its depth at the end (rounding its bottom corner),
// and its underside curves up into the face too (END_UNDER_ROUND times
// the top's radius: the only rounding a deep mass's bottom corner gets).
// Only ledges up to TAPER_MAX_THICK thick taper (a deep mass keeps its
// face whole). Where a platform runs into a side wall its top rises and
// its underside comes down into the wall's face (Layout.wallFillet, sized
// WALL_FILLET_MIN..+RANGE of it by the platform's seed).
//
const END_ROUND = 22
const END_ROUND_RANGE = 38
const END_TAPER = 90
const END_TAPER_RANGE = 130
const END_SHARE = 0.35
const END_SHARE_RANGE = 0.3
const END_LEAN = 8
const END_LEAN_RANGE = 34
const END_BOW = 20
const END_SEED = 13
const END_UNDER_ROUND = 1.6
//
// The depths' right wall is looked for every WALL_SCAN px from its start
// (depthsWallX).
//
const WALL_SCAN = 2
const WALL_FILLET_MIN = 0.7
const WALL_FILLET_RANGE = 0.6
const WALL_FILLET_STEPS = 7
const TAPER_MAX_THICK = 220
//
// A free end's face, shaped like an underside (broad lobes and fine ones,
// nothing sticking out) and edged with the underside's own ragged pieces
// turned on their side: its points' spacing, two waves of noise (stretch,
// height, seed), and how far down from the top corner it starts to wave.
//
const FACE_STEP = 6
const CLIP_STEP = 2
const FACE_STRETCH = 1.2
const FACE_AMP = 6
const FACE_SEED_MUL = 4.1
const FACE_FINE_STRETCH = 0.6
const FACE_FINE_AMP = 1.5
const FACE_FINE_SEED_MUL = 6.7
const FACE_CALM = 24
//
// At a free end the core reaches this close to the ends (the corner
// pieces there are see-through toward the inside; the core must fill
// under them so no slit shows).
//
const END_CORE_INSET = 6
//
// The core reaches this close to the underside (the underside's pieces
// fade into it, so it must fill right up to them, no holes); nothing of
// a ledge reaches more than ENVELOPE px out of its outline (ENVELOPE_TOP
// over its top, where the top strips' lumps stand) — a piece's end
// sticking farther out is cut.
//
const UNDER_CORE_INSET = 4
const ENVELOPE = 5
const ENVELOPE_TOP = 14
//
// A ledge running on under the mass beside it fades out over this many px.
//
const JOIN_FEATHER = 50
const FEATHER_ABOVE_UNDER = 40
//
// How far in from its end a bottom corner piece reaches (world px).
//
const CORNER_REACH = 110
//
// A big stone showing less than SHOWN_LEAST of itself over the soil (up a
// steep rise, sunk by the lowest ground under its foot) is not drawn in
// front: all that stood out was a dark sickle over the hero. Read off an
// ellipse of its size, SHOWN_STEP of its half-size apart.
//
const SHOWN_LEAST = 0.2
const SHOWN_STEP = 0.2
//
// Stone clusters on the top, CLUSTER_GAP px apart (with its spread): one
// big stone and SMALL_MIN..+SMALL_RANGE small ones (heights in world px,
// never bigger than on the sheet), the small ones either side of the big
// one, from SMALL_NEAR of its half width out to SMALL_SPREAD px past it.
// Each rests on the lowest soil under its foot (FOOT_SHARE of its half
// width either side of its middle, read every FOOT_STEP px — on a lumpy
// top no side of it hangs in the air), its foot REST_SINK..+RANGE of its
// height into it (sunk in, not laid on), bedded, its joints hiding the
// rest; its piece the next of all the stones in turn (a shuffled bag: no
// two clusters of the same stones); the deeper the floor lies the nearer the
// clusters (Strata.depthDensity), none nearer than CLUSTER_GAP_LEAST px; turn; how far from a free
// end the first cluster sits, how far from the lake's banks (and the
// glowing pool's: Layout.GLOW_POOL_STONE_CLEAR from its water to the nearest
// stone's edge, so GLOW_POOL_CLEAR to a cluster's middle: CLUSTER_REACH is
// as far as a cluster's stones reach from it) and from a
// creature, the lantern or the hero's landing spot; a pixel this opaque is
// the surface they rest on.
//
const CLUSTER_GAP = 230
const CLUSTER_GAP_JITTER = 0.6
const CLUSTER_GAP_LEAST = 120
const BIG_H_MIN = 22
const BIG_H_RANGE = 40
const SMALL_H_MIN = 5
const SMALL_H_RANGE = 12
const SMALL_MIN = 2
const SMALL_RANGE = 2
const SMALL_NEAR = 0.8
const SMALL_SPREAD = 22
const REST_SINK = 0.28
const REST_SINK_RANGE = 0.2
const FOOT_SHARE = 0.8
const FOOT_STEP = 2
const SURFACE_TURN = 0.2
const SURFACE_END_CLEAR = 50
const LAKE_CLEAR = 30
const CLUSTER_REACH = 80
const GLOW_POOL_CLEAR = Layout.GLOW_POOL_STONE_CLEAR + CLUSTER_REACH
const SPOT_CLEAR = 75
//
// A cluster keeps MOUTH_STONE_CLEAR px between its stones' edges and any
// burrow's mouth (Layout.BURROW_XS, BURROW_HALF wide to either side): its
// middle is that far plus CLUSTER_REACH, as far as its stones reach from
// it, off the mouth. No stone lies over a burrow's rim, and the mouth is
// never moved off its dug spot to dodge one.
//
const MOUTH_STONE_CLEAR = 16
const MOUTH_CLUSTER_CLEAR = CLUSTER_REACH + Layout.BURROW_HALF + MOUTH_STONE_CLEAR
const SPOTS = [Layout.LANTERN, ...Layout.STALK_EYES, { x: Layout.ENTRY_X, on: Layout.START_PLATFORM }, ...Layout.SEEP_SPOTS]
const RIB_LEN = 23
const CHIP_LEN = 6
const RIB_SHARE = 0.72
const EDGE_DARK = 6
const EDGE_SHADE = 0.35
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_OFFSET = 3
//
// A float's layer reaches this far round its piece.
//
const FLOAT_PAD = 8
const FLOAT_DEEP = 1.6
const layers = new Map()
//
// Where each platform's layer lies (world rect), kept once it has been
// built: its picture may be let go (releaseLayers) and a later bake of a
// small rect — the forest's glimpse of the cave — then builds only the
// platforms that reach it, not all of them to draw two.
//
const boxes = new Map()
const surfaces = new Map()
const floatSolids = new Map()
const MUD_COAT = { least: 5, more: 34, len: 6, edge: 2, glint: 5, lit: 0.45, alpha: 0.86, edgeAlpha: 0.6, sheenAlpha: 0.6 }
const bulges = new Map()
const bigStones = new Map()
const stoneSpans = new Map()
const endShapes = new Map()
const known = new Set()
const store = { tried: false, read: false }

/**
 * Paints a platform (its layer, built once per page) where it reaches into
 * a world rect; a platform known not to reach it is left unbuilt.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 * @param {Object} p - PLATFORMS entry
 */
export function paint(ctx, rect, p) {
  const known = boxes.get(p.id)
  if (known && !reaches(known, rect)) return
  const layer = layerOf(p)
  reaches(boxes.get(p.id), rect) && ctx.drawImage(layer.canvas, layer.x, layer.y)
}

/**
 * A platform's layer (built once per page): its canvas (its 2D context
 * reads back fast) and the world point of its top-left.
 * @param {Object} p - PLATFORMS entry
 * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}}
 */
export function layerOf(p) {
  if (layers.has(p.id)) return layers.get(p.id)
  const float = p.kind === Layout.PLATFORM_KIND.FLOAT
  const layer = float ? floatLayer(p) : Earth.soilLayer(bodyOf(p), p.seed, FRONT_KEY + p.id)
  p.topClip && [p.topClip].flat().forEach(clip => clipTop(layer, clip, p))
  p.roughFace && roughen(layer, p.roughFace, p.seed)
  p.muddy && coatInMud(layer, p)
  const { tops, lasts } = LayerScan.columns(layer)
  layer.surface = tops
  surfaces.set(p.id, { x0: layer.x, tops: layer.surface })
  float && floatSolids.set(p.id, solidOf(layer))
  float || SoilDetail.paint(layer, p, lasts)
  //
  // Built again after releaseLayers(): its stones are laid anew, not twice.
  //
  bigStones.delete(p.id)
  stoneSpans.delete(p.id)
  float || surfaceStones(layer, p)
  layers.set(p.id, layer)
  boxes.set(p.id, { x1: layer.x, y1: layer.y, x2: layer.x + layer.canvas.width, y2: layer.y + layer.canvas.height })
  known.add(p.id)
  return layer
}

/**
 * Keeps what was read off the platforms' layers for the next visit (see
 * DATA_BAKE) — once every platform's is known, and not when it was read
 * from the store itself.
 * @param {string} scope - The bake store's folder (Layout.BAKE_SCOPE)
 */
export function keepBakes(scope) {
  if (store.read || known.size < Layout.PLATFORMS.length) return
  BakeCache.keepJson(scope, DATA_BAKE, [...known].map(dataOf))
}

/**
 * Lets go of every platform's layer picture (bake inputs: once the scene's
 * pictures are baked nothing reads them); what was read off them (their
 * surfaces, stones, spans) stays, and a later bake builds them again.
 */
export function releaseLayers() {
  layers.forEach(layer => BakeCache.freeCanvas(layer.canvas))
  layers.clear()
}

/**
 * Whether a float's own art (a small platform hanging in the air) is
 * solid at a world point — read off every float built so far (each is
 * built with the level's soil, before anything asks).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isFloatAt(x, y) {
  known.size < Layout.PLATFORMS.length && Layout.PLATFORMS.forEach(ensureData)
  const px = Math.round(x)
  const py = Math.round(y)
  for (const solid of floatSolids.values()) {
    const c = px - solid.x
    const r = py - solid.y
    if (c >= 0 && r >= 0 && c < solid.w && r < solid.h && solid.cells[r * solid.w + c]) return true
  }
  return false
}

/**
 * The platform's own surface at world X before anything was laid on it
 * (its soil's top, not the stones half sunk in it); its base line where
 * the art has no column.
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - World X
 * @returns {number}
 */
export function surfaceAt(p, x) {
  ensureData(p)
  const surface = surfaces.get(p.id)
  const y = surface.tops[Math.round(x - surface.x0)]
  return y === undefined || Number.isNaN(y) ? baseAt(p, x) : y
}

/**
 * The big stones of every platform's clusters, resting on its top (drawn
 * in front of the hero by cave-front.js); builds the platforms' layers if
 * they are not yet built.
 * @returns {Array<{name: string, h: number, x: number, p: Object, surface: number, foot: number, flip: boolean, angle: number}>}
 */
export function frontStones() {
  Layout.PLATFORMS.forEach(ensureData)
  return [...bigStones.values()].flat()
}

/**
 * The stretches of a platform's top its cluster stones and their joints
 * take (plants keep off them); builds its layer if it is not yet built.
 * @param {Object} p - PLATFORMS entry
 * @returns {Array<{x1: number, x2: number}>}
 */
export function stoneSpansOn(p) {
  ensureData(p)
  return stoneSpans.get(p.id) ?? []
}

/**
 * The depths' right wall (Layout.DEPTHS_WALL) by a body from `top` to
 * `bottom` reaching right to `reach` — the hero, a woodlouse's ball: the
 * X of its face at the body's top (it leans away right toward the bottom:
 * the top meets it first) — the first X, every WALL_SCAN px from the
 * wall's start, where the slab's underside reaches down to that height;
 * Infinity anywhere else (over the depths, or short of the wall).
 * @param {number} reach - The body's right side (world X)
 * @param {number} top - Its top (world Y)
 * @param {number} bottom - Its bottom (world Y)
 * @returns {number} World X of the wall's face there
 */
export function depthsWallX(reach, top, bottom) {
  const wall = Layout.DEPTHS_WALL
  if (bottom < wall.y1 || reach < wall.x1) return Infinity
  const slab = Layout.PLATFORMS.find(p => p.id === wall.on)
  for (let x = wall.x1; x <= wall.x2; x += WALL_SCAN) {
    if (undersideAt(slab, x) >= top) return x
  }
  return Infinity
}

/**
 * The last hall's left wall (Layout.DEN_WALL) by a body from `top` to
 * `bottom` reaching left to `reach`: the X of its face at the body's top,
 * as depthsWallX of the right one; -Infinity anywhere else.
 * @param {number} reach - The body's left side (world X)
 * @param {number} top - Its top (world Y)
 * @param {number} bottom - Its bottom (world Y)
 * @returns {number} World X of the wall's face there
 */
export function denWallX(reach, top, bottom) {
  const wall = Layout.DEN_WALL
  if (top < wall.y1 || reach > wall.x2) return -Infinity
  const slab = Layout.PLATFORMS.find(p => p.id === wall.on)
  for (let x = wall.x2; x >= wall.x1; x -= WALL_SCAN) {
    if (undersideAt(slab, x) >= top) return x
  }
  return -Infinity
}

/**
 * A ledge's underside line at X (its ragged bottom runs along it).
 * @param {Object} p - PLATFORMS entry (a ledge)
 * @param {number} x - World X
 * @returns {number}
 */
export function undersideAt(p, x) {
  const top = baseAt(p, x)
  const base = bottomLine(p, x) ?? top + LEDGE_THICK + Layout.profileNoise(x / THICK_STRETCH, p.seed * THICK_SEED_MUL) * THICK_AMP
  const shape = p.under ? Layout.PLATFORMS.find(q => q.id === p.under) : p
  const y = base +
    Layout.profileNoise(x / LOBE_STRETCH, shape.seed * LOBE_SEED_MUL) * LOBE_AMP +
    Layout.profileNoise(x / LOBE_FINE_STRETCH, shape.seed * LOBE_FINE_SEED_MUL) * LOBE_FINE_AMP +
    bulgeAt(shape, x)
  return top + (y - top) * endShare(p, x, base - top) - endRound(p, x, END_UNDER_ROUND) + Layout.wallFillet(x, y, wallScale(p))
}

/**
 * A ledge's free end face as painted (side -1: its left end, 1: its
 * right one): the Y span from its top corner to its bottom and its X at
 * a Y on that span. Null where that end runs into a wall or a mass.
 * @param {Object} p - PLATFORMS entry (a ledge)
 * @param {number} side - -1 left end, 1 right end
 * @returns {{y1: number, y2: number, at: Function}|null}
 */
export function endFace(p, side) {
  const span = artSpan(p)
  const free = side < 0 ? span.freeL && p.faceTo === undefined : span.freeR
  if (!free) return null
  const x0 = side < 0 ? span.x1 : span.x2
  const x1 = x0 - side * endShape(p, side).lean
  const pts = facePoints(p, -side, x0, baseAt(p, x0), x1, undersideAt(p, x1))
  return { y1: pts[0].y, y2: pts[pts.length - 1].y, at: y => faceXAt(pts, y) }
}

/**
 * A platform's top line at X: its base line (Layout) with a soft wave.
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - World X
 * @returns {number}
 */
export function baseAt(p, x) {
  const y = Layout.topAt(p, x) + Layout.profileNoise(x / TOP_WAVE_STRETCH, p.seed * TOP_WAVE_SEED_MUL) * TOP_WAVE + reliefAt(p, x)
  return y + endRound(p, x, 1) - Layout.wallFillet(x, y, wallScale(p))
}
//
// A long floor's rises, dips and lumps at world X (see RELIEF).
//
function reliefAt(p, x) {
  if (!RELIEF_FLOORS.includes(p.id)) return 0
  const spans = clearings.get(p.id) ?? clearings.set(p.id, clearingsOf(p.id)).get(p.id)
  let share = 1
  for (const [from, to] of spans) share = Math.min(share, Math.max(0, Math.max(from - x, x - to)) / RELIEF_FADE)
  if (share <= 0) return 0
  const rise = Layout.profileNoise(x / RELIEF_STRETCH, p.seed * RELIEF_SEED_MUL) * RELIEF
  const lump = Layout.profileNoise(x / LUMP_STRETCH, p.seed * LUMP_SEED_MUL) * LUMP
  return (rise + lump) * share * share * (3 - 2 * share)
}
//
// The spans of a floor its relief keeps off (see RELIEF), as [from, to].
//
function clearingsOf(id) {
  const around = (x, clear) => [x - clear, x + clear]
  const spans = [...Layout.STALK_EYES, ...Layout.THORN_SHOOTERS].filter(spot => spot.on === id).map(spot => around(spot.x, FOOT_CLEAR))
  if (id === Layout.BURROW_AT.floor) {
    spans.push(...[Layout.BURROW_AT.corridor, Layout.BURROW_AT.slope, Layout.BURROW_AT.tunnel].map(x => around(x, MOUTH_CLEAR)))
    spans.push([Layout.POCKET_POOL.x1 - POOL_CLEAR, Layout.POCKET_POOL.x2 + POOL_CLEAR], [-Infinity, MOUND_CLEAR])
  }
  spans.push(...(Layout.WORM_XS[id] ?? []).map(x => around(x, NET_CLEAR)))
  if (id === Layout.GLOW_POOL.on) {
    spans.push([Layout.GLOW_POOL.x1 - POOL_CLEAR, Layout.GLOW_POOL.x2 + POOL_CLEAR], [Layout.PIT.x1, Layout.PIT.x2])
    spans.push([Layout.STAKES.x1, Layout.STAKES.x2])
  }
  id === Layout.lakeFloor().id && spans.push([-Infinity, ENTRY_CLEAR], [Layout.LAKE_X1 - POOL_CLEAR, Layout.LAKE_X2 + POOL_CLEAR])
  return spans
}
//
// What is read off a platform's layer known (see DATA_BAKE): from the
// store, the first time, if it was kept there — else by building it.
//
function ensureData(p) {
  if (known.has(p.id)) return
  store.tried || readStore()
  known.has(p.id) || layerOf(p)
}
function readStore() {
  store.tried = true
  const kept = BakeCache.json(Layout.BAKE_SCOPE, DATA_BAKE)
  if (!kept) return
  kept.forEach(restoreData)
  store.read = true
}
//
// One platform's data as kept (NaN, which JSON has not, as null) and as
// read back.
//
function dataOf(id) {
  const surface = surfaces.get(id)
  const solid = floatSolids.get(id)
  return {
    id,
    x0: surface.x0,
    tops: Array.from(surface.tops, y => (Number.isNaN(y) ? null : y)),
    stones: bigStones.get(id)?.map(({ name, h, x, surface: at, foot, flip, angle }) => ({ name, h, x, surface: at, foot, flip, angle })) ?? null,
    spans: stoneSpans.get(id) ?? null,
    solid: solid ? { ...solid, cells: Array.from(solid.cells) } : null
  }
}
function restoreData(entry) {
  const p = Layout.PLATFORMS.find(q => q.id === entry.id)
  surfaces.set(entry.id, { x0: entry.x0, tops: Float32Array.from(entry.tops, y => y ?? NaN) })
  entry.stones && bigStones.set(entry.id, entry.stones.map(stone => ({ ...stone, p })))
  entry.spans && stoneSpans.set(entry.id, entry.spans)
  entry.solid && floatSolids.set(entry.id, { ...entry.solid, cells: Uint8Array.from(entry.solid.cells) })
  known.add(entry.id)
}
//
// Whether a layer's world rect and a world rect overlap.
//
function reaches(box, rect) {
  return box.x1 < rect.x2 && box.x2 > rect.x1 && box.y1 < rect.y2 && box.y2 > rect.y1
}
//
// The soil body of a platform.
//
function bodyOf(p) {
  return p.kind === Layout.PLATFORM_KIND.LEDGE ? ledgeBody(p) : groundBody(p)
}
//
// Where the art runs: past the world's side at an end that runs into a
// wall, on into the mass a joined end runs into (JOIN_PAD px, or its own
// `joinPad`), else the platform's own end.
//
function artSpan(p) {
  const wallR = p.x2 >= Layout.WORLD_W
  return {
    x1: p.x1 <= 0 ? -ART_PAD : p.x1,
    x2: wallR ? Layout.WORLD_W + ART_PAD : p.x2 + (p.joinR ? p.joinPad ?? JOIN_PAD : 0),
    freeL: p.x1 > 0,
    freeR: !wallR && !p.joinR
  }
}
//
// The top strips along the base line, rounded at a free end.
//
function topOf(p, span) {
  return { x1: span.x1, x2: span.x2, at: x => baseAt(p, x), fadeL: span.freeL, fadeR: span.freeR }
}
//
// A ledge: its core between the top and the lobed underside, the
// underside's ragged chain, a ragged face with corners at each free end
// (a left end with `faceTo` shows its face and top corner only down to
// that Y and runs on into the mass beside it below).
//
function ledgeBody(p) {
  const span = artSpan(p)
  const bottomAt = x => undersideAt(p, x)
  const joinedBelow = span.freeL && p.faceTo !== undefined
  const leanL = span.freeL && !joinedBelow ? endShape(p, -1).lean : 0
  const leanR = span.freeR ? endShape(p, 1).lean : 0
  const underL = joinedBelow ? span.x1 - (p.joinPad ?? JOIN_PAD) : span.x1 + leanL
  const inL = span.freeL ? span.x1 + END_CORE_INSET : span.x1
  const inR = span.freeR ? span.x2 - END_CORE_INSET : span.x2
  const xl = span.x1 + leanL
  const xr = span.x2 - leanR
  const faceL = span.freeL ? facePoints(p, 1, span.x1, baseAt(p, span.x1), joinedBelow ? span.x1 : xl, joinedBelow ? p.faceTo : bottomAt(xl)) : []
  const faceR = span.freeR ? facePoints(p, -1, span.x2, baseAt(p, span.x2), xr, bottomAt(xr)) : []
  const top = line(inL, inR, x => baseAt(p, x) + Earth.TOP_INSET)
  const under = line(joinedBelow ? underL : inL + leanL, inR - leanR, x => bottomAt(x) - UNDER_CORE_INSET).reverse()
  const coreR = faceR.map(pt => ({ x: pt.x - END_CORE_INSET, y: pt.y }))
  const coreL = faceL.map(pt => ({ x: pt.x + END_CORE_INSET, y: pt.y })).reverse()
  const core = joinedBelow
    ? [...top, ...coreR, ...under, { x: underL, y: p.faceTo }, ...coreL]
    : [...top, ...coreR, ...under, ...coreL]
  const underEdge = line(underL, xr, bottomAt)
  const edges = (p.edgeGap ? chainsOutside(underEdge, p.edgeGap) : [underEdge]).map(pts => ({ name: 'edgeB', pts }))
  const corners = []
  span.freeL && edges.push({ name: 'edgeB', pts: faceL })
  span.freeR && edges.push({ name: 'edgeB', pts: faceR.slice().reverse() })
  span.freeL && corners.push({ name: 'cornerTL', x: span.x1, y: baseAt(p, span.x1) })
  span.freeL && !joinedBelow && corners.push({ name: 'cornerBL', x: xl, y: highestUnder(p, xl, 1) })
  span.freeR && corners.push({ name: 'cornerTR', x: span.x2, y: baseAt(p, span.x2) }, { name: 'cornerBR', x: xr, y: highestUnder(p, xr, -1) })
  const envelope = [
    ...line(span.x1, span.x2, x => baseAt(p, x) - ENVELOPE_TOP),
    ...faceR.map(pt => ({ x: pt.x + ENVELOPE, y: pt.y })),
    ...line(underL - (joinedBelow ? ENVELOPE : 0), xr, x => bottomAt(x) + ENVELOPE).reverse(),
    ...(joinedBelow ? [{ x: underL - ENVELOPE, y: p.faceTo }] : []),
    ...faceL.map(pt => ({ x: pt.x - ENVELOPE, y: pt.y })).reverse()
  ]
  const fades = p.fadeUnder ? [{ pts: line(p.fadeUnder.x1, p.fadeUnder.x2, bottomAt), width: p.fadeUnder.width }] : []
  return { core, edges, corners, top: topOf(p, span), envelope, feathers: joinedBelow ? [joinFeather(p, underL)] : [], fades }
}
//
// A chain with its points inside a box left out (a ledge's underside where
// another ledge grows out of it — `edgeGap`: no seam across that one's
// root, its own outline runs on from it), split where they were.
//
function chainsOutside(pts, box) {
  const chains = [[]]
  pts.forEach(pt => {
    const inside = pt.x >= box.x1 && pt.x <= box.x2 && pt.y >= box.y1 && pt.y <= box.y2
    if (!inside) return chains[chains.length - 1].push(pt)
    chains[chains.length - 1].length && chains.push([])
  })
  return chains.filter(chain => chain.length > 1)
}
//
// A free end's face from its top corner (x0, y0) down to its bottom
// (x1, y1): never a straight cut — it waves out and in (two waves of
// noise, FACE_AMP and FACE_FINE_AMP px), calm right at its top corner
// (over FACE_CALM px) so the top strips meet it. `inward` is +1 for a left
// end, -1 for a right one.
//
function facePoints(p, inward, x0, y0, x1, y1) {
  const pts = []
  const bow = endShape(p, -inward).bow
  const n = Math.max(1, Math.round((y1 - y0) / FACE_STEP))
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const y = y0 + (y1 - y0) * u
    const calm = Math.min(1, (y - y0) / FACE_CALM)
    const wave = Layout.profileNoise(y / FACE_STRETCH, p.seed * FACE_SEED_MUL + inward) * FACE_AMP +
      Layout.profileNoise(y / FACE_FINE_STRETCH, p.seed * FACE_FINE_SEED_MUL + inward) * FACE_FINE_AMP
    pts.push({ x: x0 + (x1 - x0) * u + (wave * calm - bow * Math.sin(Math.PI * u)) * inward, y })
  }
  return pts
}
//
// A free end's own shape (side -1: the left end, 1: the right one), picked
// once from the platform's seed: how its top rounds down, how its face
// leans and bows, how it tapers.
//
function endShape(p, side) {
  const key = `${p.id}${side}`
  if (endShapes.has(key)) return endShapes.get(key)
  const rng = createSeededRandom(p.seed * END_SEED + side + END_SEED)
  const shape = {
    round: END_ROUND + rng() * END_ROUND_RANGE,
    lean: END_LEAN + rng() * END_LEAN_RANGE,
    bow: rng() * END_BOW,
    taper: END_TAPER + rng() * END_TAPER_RANGE,
    share: END_SHARE + rng() * END_SHARE_RANGE,
    ...p.end
  }
  endShapes.set(key, shape)
  return shape
}
//
// How far a ledge's top (or underside) curves in at X as it rounds into a
// free end's face: a quarter circle of the end's radius times `scale`.
//
function endRound(p, x, scale) {
  if (p.kind !== Layout.PLATFORM_KIND.LEDGE) return 0
  const span = artSpan(p)
  const fromL = span.freeL ? x - span.x1 : Infinity
  const fromR = span.freeR ? span.x2 - x : Infinity
  if (fromL === Infinity && fromR === Infinity) return 0
  const r = endShape(p, fromL < fromR ? -1 : 1).round * scale
  const d = Math.max(0, Math.min(fromL, fromR))
  return d >= r ? 0 : r - Math.sqrt(r * r - (r - d) * (r - d))
}
//
// A platform's own wall-fillet size (by its seed).
//
function wallScale(p) {
  return WALL_FILLET_MIN + (p.seed % WALL_FILLET_STEPS) / WALL_FILLET_STEPS * WALL_FILLET_RANGE
}
//
// A ground: its core from its top down to the world's bottom, wall to
// wall.
//
function groundBody(p) {
  const span = artSpan(p)
  const bottom = Layout.WORLD_H + ART_PAD
  const core = [...line(span.x1, span.x2, x => baseAt(p, x) + Earth.TOP_INSET), { x: span.x2, y: bottom }, { x: span.x1, y: bottom }]
  return { core, top: topOf(p, span) }
}
//
// A float: its piece of platforms.png scaled to its width, the middle of
// its top on the platform's line — drawn FLOAT_DEEP times as deep
// as the piece is (stretched down from that line: a stone of some
// depth, no thin chip).
//
function floatLayer(p) {
  const src = Atlas.piece(p.piece)
  const scale = p.w / src.width
  const top = Atlas.profile(p.piece).top
  const mid = []
  for (let c = Math.floor(src.width / 4); c < src.width * 3 / 4; c++) Number.isNaN(top[c]) || mid.push(top[c])
  mid.sort((a, b) => a - b)
  const topRow = (mid[Math.floor(mid.length / 2)] ?? 0) * scale
  const h = src.height * scale
  const x = Math.floor(p.x1 - FLOAT_PAD)
  const y = Math.floor(p.y - topRow * FLOAT_DEEP - FLOAT_PAD)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(p.w + FLOAT_PAD * 2)
  canvas.height = Math.ceil(h * FLOAT_DEEP + FLOAT_PAD * 2)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(-x, -y)
  ctx.translate(0, p.y)
  ctx.scale(1, FLOAT_DEEP)
  ctx.translate(0, -p.y)
  Atlas.drawPiece(ctx, p.piece, p.x, p.y - topRow + h, h, { flip: p.seed % 2 === 0 })
  return { canvas, ctx, x, y }
}
//
// Mud dripped onto a rock (Layout `muddy`): over all of its top, running
// down its sides in tongues (MUD_COAT: `least` px deep, `more` by a noise
// `len` px a wave, longer still by its square for a few), thick at
// its lower edge, its wet lip catching the light.
//
function coatInMud(layer, p) {
  const { ctx } = layer
  const { tops } = LayerScan.columns({ ...layer, scan: null })
  const colors = CAVE_CFG.pool.coat
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  tops.forEach((top, i) => {
    if (Number.isNaN(top)) return
    const x = layer.x + i
    const n = noise1(x / MUD_COAT.len, p.seed)
    const deep = Math.round(MUD_COAT.least + MUD_COAT.more * n * n)
    fillMud(ctx, x, top, deep, colors.wet, MUD_COAT.alpha)
    fillMud(ctx, x, top + deep - MUD_COAT.edge, MUD_COAT.edge, colors.thick, MUD_COAT.edgeAlpha)
    noise1(x / MUD_COAT.glint, p.seed + 1) > MUD_COAT.lit && fillMud(ctx, x, top + 1, 1, colors.sheen, MUD_COAT.sheenAlpha)
  })
  ctx.restore()
}
function fillMud(ctx, x, y, h, color, alpha) {
  ctx.fillStyle = color
  ctx.globalAlpha = alpha
  ctx.fillRect(x, y, 1, h)
}
//
// Where a ledge runs on into the mass beside it below its face, its soil
// fades out over JOIN_FEATHER px toward its end, so no straight seam shows
// over the mass's own soil — down to FEATHER_ABOVE_UNDER px over its
// underside (its ragged underside stays whole there).
//
function joinFeather(p, x) {
  return { x1: x, x2: x + JOIN_FEATHER, y1: p.faceTo, y2: Math.min(undersideAt(p, x), undersideAt(p, x + JOIN_FEATHER)) - FEATHER_ABOVE_UNDER }
}
//
// The share of a ledge's depth kept at X: thinning toward a free end (not
// a joined one, not for a deep mass).
//
function endShare(p, x, thick) {
  if (p.kind !== Layout.PLATFORM_KIND.LEDGE || thick > TAPER_MAX_THICK) return 1
  const fromL = p.x1 > 0 && p.faceTo === undefined ? x - p.x1 : Infinity
  const fromR = p.x2 < Layout.WORLD_W && !p.joinR ? p.x2 - x : Infinity
  if (fromL === Infinity && fromR === Infinity) return 1
  const end = endShape(p, fromL < fromR ? -1 : 1)
  const f = Math.max(0, Math.min(1, Math.min(fromL, fromR) / end.taper))
  return end.share + (1 - end.share) * Math.sqrt(1 - (1 - f) * (1 - f))
}
//
// Soil bulging down from a ledge's underside at X: the sum of its bulges
// (placed once per platform), each a smooth bump.
//
function bulgeAt(p, x) {
  if (!bulges.has(p.id)) bulges.set(p.id, placeBulges(p))
  return bulges.get(p.id).reduce((sum, b) => {
    const u = Math.abs(x - b.x) / b.half
    return u >= 1 ? sum : sum + b.depth * (1 + Math.cos(Math.PI * u)) / 2
  }, 0)
}
function placeBulges(p) {
  const rng = createSeededRandom(p.seed + BULGE_SEED)
  const out = []
  for (let x = p.x1 + rng() * BULGE_GAP; x < p.x2; x += BULGE_GAP + rng() * BULGE_GAP_RANGE) {
    out.push({ x, depth: BULGE_DEPTH + rng() * BULGE_DEPTH_RANGE, half: BULGE_HALF + rng() * BULGE_HALF_RANGE })
  }
  return out
}
//
// The highest point of a ledge's underside within a corner piece's reach
// in from its end (dir 1: rightward from a left end), where a bottom
// corner sits so its fading tail never hangs under the underside.
//
function highestUnder(p, x, dir) {
  let y = Infinity
  for (let d = 0; d <= CORNER_REACH; d += OUTLINE_STEP) y = Math.min(y, undersideAt(p, x + dir * d))
  return y
}
//
// Points along a function of X from x1 to x2 (both ends included).
//
function line(x1, x2, yAt) {
  const pts = []
  for (let x = x1; x < x2; x += OUTLINE_STEP) pts.push({ x, y: yAt(x) })
  pts.push({ x: x2, y: yAt(x2) })
  return pts
}
//
// Clusters of stones resting on the top here and there (none in the lake,
// by the level's creatures, on the pit's mouth or in the puddle under the
// dripping hole), each
// stone on the art's own surface.
//
function surfaceStones(layer, p) {
  const rng = createSeededRandom(p.seed + 5)
  const span = artSpan(p)
  const names = Earth.soilRocks()
  const bag = []
  const from = span.freeL ? span.x1 + SURFACE_END_CLEAR : Math.max(span.x1, Layout.WALL_COLLIDE_W)
  const to = span.freeR ? span.x2 - SURFACE_END_CLEAR : Math.min(span.x2, Layout.WORLD_W - Layout.WALL_COLLIDE_W)
  const spots = SPOTS.filter(spot => spot.on === p.id)
  for (let x = from + rng() * CLUSTER_GAP; x < to; x += clusterGap(p, x, rng)) {
    const clear = !spots.some(spot => Math.abs(spot.x - x) < SPOT_CLEAR) && !byMouth(p, x) && !(p === Layout.lakeFloor() && x > Layout.LAKE_X1 - LAKE_CLEAR && x < Layout.LAKE_X2 + LAKE_CLEAR) && !inGlowPool(p, x) && !onPitMouth(p, x) && !inDenWater(p, x) && !onRampSlope(p, x)
    clear && stoneCluster(layer, p, rng, names, x, bag)
  }
}
//
// Whether a stone and its joints would lie by a dry flower (see
// Layout.DRY_FLOWER_CLEAR).
//
function byDryFlower(p, stone) {
  const span = spanOf(stone)
  return Layout.DRY_FLOWERS.some(flower => flower.on === p.id && span.x2 > flower.x - Layout.DRY_FLOWER_CLEAR && span.x1 < flower.x + Layout.DRY_FLOWER_CLEAR)
}
//
// How far on the next cluster lies from one at x of a platform: the gap
// shrinks with depth, but never under CLUSTER_GAP_LEAST (a big stone's
// width): the clusters would pile on one another.
//
function clusterGap(p, x, rng) {
  const gap = CLUSTER_GAP * (1 + (rng() - 0.5) * CLUSTER_GAP_JITTER) / Strata.depthDensity(Layout.topAt(p, x))
  return Math.max(gap, CLUSTER_GAP_LEAST)
}
//
// Whether a cluster at x of a platform would lie over a burrow's mouth
// (see MOUTH_CLUSTER_CLEAR).
//
function byMouth(p, x) {
  return Boolean(Layout.BURROW_XS[p.id]?.some(mouth => Math.abs(mouth - x) < MOUTH_CLUSTER_CLEAR))
}
//
// Whether a cluster at x would lie on the pit's open mouth (Layout.PIT mouth):
// the burrow's mouth keeps off stones, and one there pushed it far aside
// of the pit it was laid for.
//
function onPitMouth(p, x) {
  return p.id === Layout.PIT.on && Math.abs(x - Layout.PIT.mouth) < SPOT_CLEAR
}
//
// Whether a cluster at x would lie in the glowing pool's bowl (or within
// GLOW_POOL_CLEAR px of its banks): its bed takes pebbles of its own.
//
function inGlowPool(p, x) {
  const pool = Layout.GLOW_POOL
  return p.id === pool.on && x > pool.x1 - GLOW_POOL_CLEAR && x < pool.x2 + GLOW_POOL_CLEAR
}
//
// Whether a cluster at x would reach into one of the last hall's waters.
//
function inDenWater(p, x) {
  return Layout.DEN_WATERS.some(water => water.on === p.id && x > water.x1 - CLUSTER_REACH && x < water.x2 + CLUSTER_REACH)
}
//
// Whether a cluster at x would lie on the ramp's slope, in its cup or on
// its lip: the woodlice's balls roll there.
//
function onRampSlope(p, x) {
  return p.id === Layout.RAMP.id && x > Layout.RAMP.slopeX - CLUSTER_REACH
}
//
// One cluster round x: the big stone (recorded for the front), the small
// ones either side of it baked into the platform — but none of a cluster
// whose stones reach a dry flower: it is drawn all the same, the draws of
// every other stone unchanged, and left out.
//
function stoneCluster(layer, p, rng, names, x, bag) {
  const big = restingStone(layer, p, rng, names, x, BIG_H_MIN + rng() * BIG_H_RANGE, bag)
  const halfW = Atlas.widthAt(big.name, big.h) / 2
  const count = SMALL_MIN + Math.floor(rng() * (SMALL_RANGE + 1))
  const smalls = []
  for (let n = 0; n < count; n++) {
    const side = n % 2 ? -1 : 1
    smalls.push(restingStone(layer, p, rng, names, x + side * (halfW * SMALL_NEAR + rng() * (halfW * (1 - SMALL_NEAR) + SMALL_SPREAD)), SMALL_H_MIN + rng() * SMALL_H_RANGE, bag))
  }
  if ([big, ...smalls].some(stone => byDryFlower(p, stone))) return
  bigStones.has(p.id) || bigStones.set(p.id, [])
  shownShare(layer, p, big) >= SHOWN_LEAST && bigStones.get(p.id).push(big)
  stoneSpans.has(p.id) || stoneSpans.set(p.id, [])
  stoneSpans.get(p.id).push(spanOf(big))
  for (const small of smalls) {
    Earth.restStone(layer.ctx, small, gx => layerSurfaceAt(layer, p, gx))
    stoneSpans.get(p.id).push(spanOf(small))
  }
}
//
// The share of a resting stone left over the soil (see SHOWN_LEAST).
//
function shownShare(layer, p, stone) {
  const rx = Atlas.widthAt(stone.name, stone.h) / 2
  const ry = stone.h / 2
  let inside = 0
  let above = 0
  for (let u = SHOWN_STEP / 2 - 1; u < 1; u += SHOWN_STEP) {
    const ground = layerSurfaceAt(layer, p, stone.x + u * rx)
    for (let v = SHOWN_STEP / 2 - 1; v < 1; v += SHOWN_STEP) {
      if (u * u + v * v > 1) continue
      inside++
      stone.foot - ry + v * ry < ground && above++
    }
  }
  return above / inside
}
//
// The stretch of top a stone and its joints take.
//
function spanOf(stone) {
  const half = Earth.restSpread(Atlas.widthAt(stone.name, stone.h)) / 2
  return { x1: stone.x - half, x2: stone.x + half }
}
//
// A stone of the given height resting at x on the lowest soil under its
// foot (`surface`).
//
function restingStone(layer, p, rng, names, x, height, bag) {
  const name = nextStone(rng, names, bag)
  const h = Math.min(Atlas.naturalHeight(name), height)
  const half = Atlas.widthAt(name, h) / 2 * FOOT_SHARE
  let surface = -Infinity
  for (let dx = -half; dx <= half; dx += FOOT_STEP) surface = Math.max(surface, layerSurfaceAt(layer, p, x + dx))
  return { name, h, x, p, surface, foot: surface + h * (REST_SINK + rng() * REST_SINK_RANGE), flip: rng() < 0.5, angle: (rng() * 2 - 1) * SURFACE_TURN }
}
//
// The next stone of a platform's bag (see REST_SINK): all of them
// shuffled by its own draw, taken in turn, shuffled anew once all are out
// (built again, a platform lays the same stones).
//
function nextStone(rng, names, bag) {
  if (!bag.length) {
    bag.push(...names)
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const was = bag[i]
      bag[i] = bag[j]
      bag[j] = was
    }
  }
  return bag.pop()
}
//
// The soil's top in a layer at X (its scanned surface; the base line where
// a column is empty).
//
function layerSurfaceAt(layer, p, x) {
  const y = layer.surface[Math.round(x - layer.x)]
  return y === undefined || Number.isNaN(y) ? baseAt(p, x) : y
}
//
// An upright face of a layer broken in, row by row, from its outermost
// solid pixel (see Layout's `roughFace`): ribs by a slow noise (RIB_LEN
// px), rough edges on them by a quick one (CHIP_LEN), the whole less toward
// the face's ends; the bared edge a little darker for EDGE_DARK px in, as
// broken earth is.
//
function roughen(layer, { x1, x2, y1, y2, deep }, seed) {
  const w = x2 - x1
  const h = y2 - y1
  const image = layer.ctx.getImageData(x1 - layer.x, y1 - layer.y, w, h)
  const px = image.data
  for (let y = 0; y < h; y++) {
    const rib = noise1(y / RIB_LEN, seed) * RIB_SHARE + noise1(y / CHIP_LEN, seed + 1) * (1 - RIB_SHARE)
    const cut = Math.round(deep * rib * Math.min(1, y / RIB_LEN, (h - y) / RIB_LEN))
    let x = w - 1
    while (x >= 0 && px[(y * w + x) * RGBA + ALPHA_OFFSET] < SOLID_ALPHA) x--
    for (let n = 0; n < cut + EDGE_DARK && x - n >= 0; n++) {
      const at = (y * w + x - n) * RGBA
      if (n < cut) px[at + ALPHA_OFFSET] = 0
      else for (let c = 0; c < ALPHA_OFFSET; c++) px[at + c] *= 1 - EDGE_SHADE * (1 - (n - cut) / EDGE_DARK)
    }
  }
  layer.ctx.putImageData(image, x1 - layer.x, y1 - layer.y)
}
//
// A layer's solid pixels (one read of a canvas made for reading back):
// its top-left in the world, its size and a cell per pixel.
//
function solidOf(layer) {
  const { width: w, height: h } = layer.canvas
  const data = layer.ctx.getImageData(0, 0, w, h).data
  const cells = new Uint8Array(w * h)
  for (let i = 0; i < cells.length; i++) cells[i] = data[i * RGBA + ALPHA_OFFSET] >= SOLID_ALPHA ? 1 : 0
  return { x: layer.x, y: layer.y, w, h, cells }
}
//
// A face's X at a Y (between its points, held at its ends).
//
function faceXAt(pts, y) {
  const i = Math.min(pts.length - 1, Math.max(1, pts.findIndex(pt => pt.y >= y)))
  const a = pts[i - 1]
  const b = pts[i]
  const u = b.y === a.y ? 0 : Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)))
  return a.x + (b.x - a.x) * u
}
//
// A ledge's given underside at X before its lobes: its one Y, or its
// [x, y] knots eased from one to the next (held past the ends); undefined
// when the ledge gives none.
//
function bottomLine(p, x) {
  if (!Array.isArray(p.bottom)) return p.bottom
  const past = p.bottom.findIndex(knot => knot[0] >= x)
  const i = past < 0 ? p.bottom.length - 1 : Math.max(1, past)
  const [ax, ay] = p.bottom[i - 1]
  const [bx, by] = p.bottom[i]
  const u = bx === ax ? 0 : Math.max(0, Math.min(1, (x - ax) / (bx - ax)))
  return ay + (by - ay) * u * u * (BOTTOM_EASE - (BOTTOM_EASE - 1) * u)
}
//
// A platform's painted top trimmed (its `topClip`, one or several): from world X `from` on
// to its right end — or from its left end up to world X `to` —, nothing
// of it over world Y `y` — or, with `along`, over its top line (baseAt)
// and `along` px under it, every CLIP_STEP px: the cut follows its free
// end's rounding down — no lumps of the pieces at its free end standing
// up over its top there (its context draws in world px).
//
function clipTop(layer, clip, p) {
  const { ctx, canvas } = layer
  const from = clip.to === undefined ? clip.from : layer.x
  const to = clip.to === undefined ? layer.x + canvas.width : clip.to
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(from, layer.y)
  for (let x = from; x < to; x += CLIP_STEP) ctx.lineTo(x, clipY(clip, p, x))
  ctx.lineTo(to, clipY(clip, p, to))
  ctx.lineTo(to, layer.y)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}
function clipY(clip, p, x) {
  return clip.along === undefined ? clip.y : baseAt(p, x) + clip.along
}
