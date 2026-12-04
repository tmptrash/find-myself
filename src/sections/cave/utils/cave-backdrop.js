import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
import { LOOK_DOWN_FRAC } from './cave-view.js'
//
// The back of the cave: three planes of rock behind the platforms, each a
// parallax layer that moves only with the camera — its share of the
// camera's travel across (speed) and up and down (speedY) —, so where the
// world in front stands still, so does the back. They are drawn before the terrain bake, which hides them
// wherever the soil is: they show only where the cave is open.
// - The far plane (LAYERS: the far wall): the soil block (ground_block.png)
//   studded with the stones of ground_stones.png, each laid in it as in the
//   platforms, all pulled deep into the cave's dark petrol blue, its rock's
//   relief over that; in it huge soft masses of rock lit a little from
//   above, the dark mouths of distant tunnels and here and there a faint
//   cold light from a far opening. It is softened by painting it small and
//   scaling it up. It is painted in its own space — the window plus its
//   share of the travel — and baked once per live k, in columns under
//   2048 px, BAKE_DOWN times smaller than it is drawn (sampled smoothly).
// - The middle and the near plane (SPARSE): rock formations made of the
//   level's own soil (cave-earth.js soilLayer: the block, the stones laid
//   in it, the ragged edge pieces along its face) — masses hanging from
//   the ceilings with pointed stalactites under them, hills rising from
//   the floors (now and then a stalagmite on one or a natural arch
//   through it), each its own uneven, lopsided shape —, their hue
//   turned to their plane's (graphite, grey-green in the middle; a dark
//   grey-brown near) with their soil's light kept, so its stones still
//   show, darkened by their distance; fading out where they reach into the
//   soil, so their hidden ends never show as a cut when the parallax moves
//   them. The near plane also hangs thin roots (roots.png) and grows a
//   little moss and small mushrooms on its hills; the middle one, rarely, a
//   cluster of glowing ones (light painted in, no live light). They grow
//   where the cave is open (Surface.isOpenAir, read down a column every
//   RUN_STEP px): from its ceilings and floors, each set in its plane so it
//   stands right there when the camera looks at the hero on that floor
//   (camLeft, camTop), drifting with the parallax as the camera moves on:
//   across freely, up and down only a little (their speedY is near 1), so
//   their hidden ends stay hidden; across, where one slides off its
//   ceiling or floor, its hidden end shows only as rock fading into the
//   dark.
//   Only an opening's top and bottom fringes hold them (FILL_TOP,
//   FILL_BOTTOM of its height), so its middle — where the hero and the
//   animals go — stays clear behind them.
//   Each plane is painted once per live k, BAKE_DOWN smaller, cut into
//   CHUNK px squares; only those holding anything are kept, trimmed to what
//   they hold and packed onto one atlas (ATLAS_W wide; each with a PAD px
//   rim of its neighbours' pixels, so no seam shows between two), drawn as
//   quads of that one texture — those off the window skipped.
//
const COLORS = CAVE_CFG.backdrop
const SPRITE_PREFIX = 'cave0-backdrop-v13-'
const TILE_MAX = 2048
const BAKE_DOWN = 2
const GRAIN_SEED = 9100
//
// The far plane: speed and speedY (share of the travel across, up and
// down), seed, how much smaller it is painted.
//
const LAYERS = [
  { id: 'wall', speed: 0.25, speedY: 0.25, seed: 9101, blurDown: 3 }
]
//
// The far wall: ground stones of mixed sizes scattered at random over the
// soil (see Earth.scatter) and laid into it (Earth.embedStone) — a few
// big boulders among them —, all pulled toward the shade colour, and its
// rock's relief over that, in its own dark colours (so it still shows,
// soft and dim). The relief, so many per million px²
// of wall (PER_MPX): bulges (BULGE: radius px across, BULGE_FLAT of that
// up and down — a lumpy boss of BULGE_LUMPS points swelling by a few slow
// waves, lit from above: light at its top, dark at its foot, BULGE_ALPHA
// strong); ledges (LEDGE: px long, a ragged
// line across with a shadow under it, LEDGE_SHADOW px deep, and a lit lip
// over it); cracks (CRACK: a jagged line of a few kinks, each KINK px
// long, running mostly along the rock's grain (within GRAIN_TURN of
// level) and turned up to KINK_TURN rad at each kink, now and then
// (BRANCH) splitting, CRACK_W px wide, dark with a lit edge LIT_OFF px
// over it). Over it all, as many per million px²: huge masses of rock
// (MASS: radius px, MASS_FLAT of it up and down, lit at the top and dark
// at the foot, MASS_ALPHA strong), tunnels' mouths (TUNNEL: radius px,
// TUNNEL_FLAT of it up and down, dark at the middle fading out to their
// rim, TUNNEL_ALPHA) and cold lights (FAR_GLOW: radius px, FAR_GLOW_ALPHA
// at the middle).
//
const PER_MPX = { bulge: 5, ledge: 1.2, crack: 9, mass: 2.4, tunnel: 1.1, glow: 0.7 }
const BULGE = [50, 130]
const BULGE_FLAT = 0.5
const BULGE_LUMPS = 18
const BULGE_WAVES = [[2, 0.18], [3, 0.12], [5, 0.08], [7, 0.05]]
const BULGE_ALPHA = 0.35
const LEDGE = [160, 420]
const LEDGE_STEP = 14
const LEDGE_JAG = 6
const LEDGE_SHADOW = 16
const LEDGE_ALPHA = 0.32
const CRACK = [4, 9]
const KINK = [6, 14]
const KINK_TURN = 0.5
const GRAIN_TURN = 0.5
const BRANCH = 0.08
const CRACK_W = [1.2, 2.2]
const LIT_OFF = 1.2
const CRACK_ALPHA = 0.75
const MASS = [180, 420]
const MASS_FLAT = 0.6
const MASS_ALPHA = 0.3
const TUNNEL = [60, 170]
const TUNNEL_FLAT = 0.55
const TUNNEL_ALPHA = 0.8
const FAR_GLOW = [150, 320]
const FAR_GLOW_ALPHA = 0.1
const MPX = 1000000
const TAU = Math.PI * 2
const HALF = 0.5
const WALL_SIZES = [
  { hMin: 60, hRange: 50, density: 0.12 },
  { hMin: 30, hRange: 30, density: 0.6 },
  { hMin: 14, hRange: 12, density: 2.4 },
  { hMin: 6, hRange: 6, density: 6 }
]
const WALL_CLOSEST = 1
const WALL_SHADE = 0.74
//
// The middle and near planes, back to front: speed, speedY, seed, the gap
// between
// two formations along the cave (px, a clump or an open stretch: see
// nextGap), how often one hangs from a ceiling there and rises from a
// floor there, their size (share of HANG_W, RISE_W); its hue (tint, turned to by `hue`), how much darker (dim,
// multiplied), how much of its contrast is evened out toward the tint
// (flat), its stalactites' dark tips (shade), the light on its hills'
// tops (lit); how often a hill grows glowing mushrooms (glow), small ones
// (shroom) or moss (moss), how often a hanging mass trails roots (root).
//
const SPARSE = [
  { id: 'mid', speed: 0.5, speedY: 0.95, seed: 9201, gap: [140, 360], hang: 0.75, rise: 0.7, size: 1.4, tint: COLORS.midTint, hue: 0.9, dim: COLORS.midDim, flat: 0.12, shade: COLORS.midShade, lit: COLORS.midLit, glow: 0.12, shroom: 0, moss: 0, root: 0 },
  { id: 'near', speed: 0.74, speedY: 0.97, seed: 9301, gap: [170, 420], hang: 0.6, rise: 0.5, size: 0.75, tint: COLORS.nearTint, hue: 0.85, dim: COLORS.nearDim, flat: 0.15, shade: COLORS.nearShade, lit: COLORS.nearLit, glow: 0, shroom: 0.35, moss: 0.3, root: 0.55 }
]
//
// Where the cave is open: a column read every RUN_STEP px across, every
// SCAN_STEP px down; an opening at least RUN_MIN px tall holds
// formations (hills rise behind the lake from its surface: the water
// hides their feet). The hero stands HERO_UP px over a floor (his
// middle). Gaps are clumpy: CLUMP_CHANCE of them CLUMP_SHARE of the usual
// gap.
//
const RUN_STEP = 16
const SCAN_STEP = 4
const RUN_MIN = 140
const HERO_UP = 40
const CLUMP_CHANCE = 0.35
const CLUMP_SHARE = 0.35
//
// A formation's profile along it (see profileAt): a swell gone at both
// ends, its peak pushed off its middle (SKEW: up to that share of its
// length to either side, its slopes never sheer), roughened
// by a few slow waves (PROFILE_WAVES: turns over its length, share; each
// stretched by WAVE_STRETCH). Its edge jagged by up to JAG px every STEP px, the full jag
// only where it stands JAG_FULL px off the ceiling or floor (its ends lie
// on it).
//
const SKEW = [-0.6, 0.6]
const PROFILE_WAVES = [[1.5, 0.22], [3.5, 0.14], [7, 0.07]]
const WAVE_STRETCH = [0.8, 1.25]
const STEP = 12
const JAG = 6
const JAG_FULL = 20
//
// A hanging mass: HANG_W px wide (times its plane's size), reaching
// HANG_DEEP of the opening's height (at most DEEP_MAX px) under the
// ceiling, HIDDEN px up into the soil (whole for OPAQUE px, fading out
// over the rest) — no further than the soil over the ceiling all along it
// goes, less SOIL_MARGIN, and none at all where that is under HIDDEN_MIN px (a thin
// floating ledge: its hidden end would show over it) or where the ceiling
// over it lies more than DIP px higher than at its middle;
// SPIKES..+RANGE stalactites under it (within SPIKE_SPAN of its width),
// each SPIKE_W px wide at its root (times the size; one side SPIKE_LEAN
// times the other, so it leans), SPIKE_LONG of the opening's height long
// (at most SPIKE_MAX px), pointed (its sides curved by SPIKE_POW); it all
// within FILL_TOP of the opening's height.
// A hill: RISE_W px wide (times the size), RISE_TALL of the opening's
// height tall (at most TALL_MAX px), sunk HIDDEN px into the floor (where
// it fades out; as deep as the soil under it all along it goes, as for a
// hanging mass); now and then (STALAGMITE) a stalagmite on it (within
// MITE_SPAN of its width), STALAGMITE_LONG of its height over it; it all
// within FILL_BOTTOM of the opening's height. A wide one (ARCH_MIN_W px)
// now and then (ARCH) pierced by an arch (within ARCH_SPAN of its width),
// ARCH_W of its width across and ARCH_H of its height there up (if that
// is at least ARCH_MIN_H px), ARCH_PTS points round its vault, each
// ARCH_WOBBLE uneven. Its top is lit (LIT_DEEP px down, LIT_ALPHA), a
// hanging mass's tips darker (TIP_DARK).
//
const HANG_W = [120, 340]
const HANG_DEEP = [0.05, 0.14]
const DEEP_MAX = 70
const HIDDEN = 110
const OPAQUE = 36
const SOIL_MARGIN = 12
const HIDDEN_MIN = 70
const DIP = 40
const SPIKES = 1
const SPIKES_RANGE = 3
const SPIKE_SPAN = [0.12, 0.88]
const SPIKE_W = [18, 44]
const SPIKE_LEAN = [0.6, 1.4]
const SPIKE_LONG = [0.08, 0.26]
const SPIKE_MAX = 130
const SPIKE_POW = 1.6
const FILL_TOP = 0.36
const RISE_W = [150, 400]
const RISE_TALL = [0.08, 0.24]
const TALL_MAX = 110
const STALAGMITE = 0.2
const MITE_SPAN = [0.25, 0.75]
const STALAGMITE_LONG = [0.35, 0.8]
const FILL_BOTTOM = 0.28
const ARCH_MIN_W = 240
const ARCH = 0.3
const ARCH_SPAN = [0.35, 0.65]
const ARCH_W = 0.3
const ARCH_H = 0.62
const ARCH_MIN_H = 26
const ARCH_PTS = 18
const ARCH_WOBBLE = 0.08
const LIT_DEEP = 26
const LIT_ALPHA = 0.32
const TIP_DARK = 0.35
//
// The near plane's roots: ROOTS..+RANGE of them under a hanging mass,
// ROOT_H px long (times the size), shaded ROOT_SHADE toward its dark; its
// small mushrooms: SHROOMS..+RANGE on a hill's top, SHROOM_H px tall,
// shaded SHROOM_SHADE; its moss: MOSS..+RANGE tufts, MOSS_H px tall,
// shaded MOSS_SHADE. The middle plane's glowing mushrooms: GLOW_CAPS..
// +RANGE caps, GLOW_CAP px across (GLOW_CAP_FLAT of that tall, tilted up
// to GLOW_TILT rad), on stems GLOW_STEM px tall and GLOW_STEM_W of the
// cap thick, clustered along the top (within GLOW_REACH of its points of
// the cluster's middle, so none floats off a slope); a halo GLOW_HALO px
// round, GLOW_HALO_ALPHA at its middle. Each sits SINK px into the top.
//
const ROOT_PREFIX = 'root'
const SHROOM_PREFIX = 'shroom'
const MOSS_PREFIX = 'kitMoss'
const ROOTS = 1
const ROOTS_RANGE = 3
const ROOT_H = [40, 110]
const ROOT_SHADE = 0.78
const SHROOMS = 1
const SHROOMS_RANGE = 2
const SHROOM_H = [12, 22]
const SHROOM_SHADE = 0.6
const MOSS = 2
const MOSS_RANGE = 3
const MOSS_H = [8, 16]
const MOSS_SHADE = 0.55
const GLOW_CAPS = 3
const GLOW_CAPS_RANGE = 4
const GLOW_CAP = [5, 11]
const GLOW_CAP_FLAT = 0.3
const GLOW_TILT = 0.2
const GLOW_STEM = [4, 13]
const GLOW_STEM_W = 0.22
const GLOW_REACH = 2
const GLOW_HALO = 40
const GLOW_HALO_ALPHA = 0.14
const SINK = 3
//
// Packing a plane: CHUNK px squares (painted px), a pixel counting from
// ALPHA_MIN alpha, PAD px of rim, the atlas ATLAS_W wide and at most
// ATLAS_H tall (more in another one).
//
const CHUNK = 64
const ALPHA_MIN = 3
const PAD = 1
const ATLAS_W = 2048
const ATLAS_H = 2048
const RGBA = 4
const BYTE_MAX = 255
const HEX = 16
const bakedFor = new WeakMap()
let openings = null

/**
 * Bakes the planes on this k (once).
 * @param {Object} k - Kaplay instance
 * @param {{w: number, h: number}} view - Visible world window size
 * @returns {Object} Backdrop instance
 */
export function create(k, view) {
  const baked = bakedFor.get(k) ?? { tiles: bakeLayers(k, view), planes: SPARSE.map(plane => bakePlane(k, plane, view)) }
  bakedFor.set(k, baked)
  const pos = k.vec2(0, 0)
  return { k, tiles: baked.tiles, planes: baked.planes, pos, draw: { sprite: '', quad: null, pos, width: 0, height: 0 } }
}

/**
 * Draws the baked planes, far to near, for the window whose top-left world
 * point is left / top (one reused draw object: nothing allocated).
 * @param {Object} inst - Backdrop instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const draw = inst.draw
  draw.quad = null
  for (let i = 0; i < inst.tiles.length; i++) {
    const tile = inst.tiles[i]
    inst.pos.x = Math.round(view.left * (1 - tile.speed)) + tile.x
    inst.pos.y = Math.round(view.top * (1 - tile.speedY))
    draw.sprite = tile.name
    draw.width = tile.w
    draw.height = tile.h
    inst.k.drawSprite(draw)
  }
  for (let i = 0; i < inst.planes.length; i++) drawPlane(inst, inst.planes[i], view)
}

/**
 * Paints the far plane into a 2D canvas as seen by a window over rect (the
 * forest's peek, the menu picture).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - Window rect
 */
export function paintBackdrop(ctx, rect) {
  const view = { w: rect.x2 - rect.x1, h: rect.y2 - rect.y1 }
  LAYERS.forEach(layer => {
    ctx.save()
    ctx.translate(rect.x1 * (1 - layer.speed), rect.y1 * (1 - layer.speedY))
    paintLayer(ctx, layer, view)
    ctx.restore()
  })
}
//
// Layer size: the window plus its share of the camera's travel.
//
function layerSize(layer, view) {
  return {
    w: Math.ceil(view.w + Math.max(0, Layout.WORLD_W - view.w) * layer.speed),
    h: Math.ceil(view.h + Math.max(0, Layout.WORLD_H - view.h) * layer.speedY)
  }
}
//
// Each layer painted once, cut into columns under the texture limit (the
// screen size is fixed for a live k: a resize reboots the engine).
//
function bakeLayers(k, view) {
  const tiles = []
  LAYERS.forEach((layer, i) => {
    const size = layerSize(layer, view)
    const count = Math.ceil(size.w / TILE_MAX)
    const tileW = Math.ceil(size.w / count)
    for (let c = 0; c < count; c++) tiles.push({ name: `${SPRITE_PREFIX}${layer.id}-${c}`, speed: layer.speed, speedY: layer.speedY, x: c * tileW, w: Math.min(tileW, size.w - c * tileW), h: size.h, layer, seed: GRAIN_SEED + i * count + c })
  })
  tiles.forEach(tile => bakeTile(k, tile, view))
  return tiles
}
function bakeTile(k, tile, view) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(tile.w / BAKE_DOWN)
  canvas.height = Math.ceil(tile.h / BAKE_DOWN)
  const ctx = canvas.getContext('2d')
  ctx.scale(1 / BAKE_DOWN, 1 / BAKE_DOWN)
  ctx.translate(-tile.x, 0)
  paintLayer(ctx, tile.layer, view)
  applyForestFilmGrainToCanvas(canvas, tile.seed)
  k.loadSprite(tile.name, canvas, { singular: true, filter: 'linear' })
}
//
// A layer painted small (blurDown times) on a scratch canvas, then scaled
// up into place, which softens it.
//
function paintLayer(ctx, layer, view) {
  const size = layerSize(layer, view)
  const rng = createSeededRandom(layer.seed)
  const down = layer.blurDown
  const scratch = document.createElement('canvas')
  scratch.width = Math.ceil(size.w / down)
  scratch.height = Math.ceil(size.h / down)
  const sctx = scratch.getContext('2d')
  sctx.scale(1 / down, 1 / down)
  paintWall(sctx, rng, size)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(scratch, 0, 0, size.w, size.h)
  ctx.restore()
}
//
// The far wall: the soil block, the ground stones laid into it, all
// pulled toward the shade colour, its rock's relief over that, then its
// huge masses, its tunnels' mouths and its cold lights.
//
function paintWall(ctx, rng, size) {
  ctx.fillStyle = Earth.soilPattern(ctx)
  ctx.fillRect(0, 0, size.w, size.h)
  Earth.scatter(rng, { x1: 0, y1: 0, w: size.w, h: size.h }, Atlas.GROUND_ROCKS, WALL_SIZES, WALL_CLOSEST, () => true)
    .forEach(stone => Earth.embedStone(ctx, rng, stone))
  ctx.save()
  ctx.globalAlpha = WALL_SHADE
  ctx.fillStyle = COLORS.wallShade
  ctx.fillRect(0, 0, size.w, size.h)
  ctx.restore()
  paintRelief(ctx, rng, size)
  paintDepth(ctx, rng, size)
}
//
// The far wall's rock: bulges lit from above, ragged ledges with their
// shadows, jagged cracks — so many of each as its area holds.
//
function paintRelief(ctx, rng, size) {
  const area = size.w * size.h / MPX
  ctx.save()
  for (let n = Math.round(area * PER_MPX.bulge); n > 0; n--) paintLump(ctx, rng, rng() * size.w, rng() * size.h, between(rng, BULGE), BULGE_FLAT, COLORS.bulgeLight, COLORS.bulgeDark, BULGE_ALPHA)
  for (let n = Math.round(area * PER_MPX.ledge); n > 0; n--) paintLedge(ctx, rng, rng() * size.w, rng() * size.h)
  for (let n = Math.round(area * PER_MPX.crack); n > 0; n--) paintCrack(ctx, rng, rng() * size.w, rng() * size.h, between(rng, CRACK))
  ctx.restore()
}
//
// The far wall's depth: huge masses of rock, tunnels' mouths, faint cold
// lights from far openings — so many as its area holds.
//
function paintDepth(ctx, rng, size) {
  const area = size.w * size.h / MPX
  ctx.save()
  for (let n = Math.round(area * PER_MPX.mass); n > 0; n--) paintLump(ctx, rng, rng() * size.w, rng() * size.h, between(rng, MASS), MASS_FLAT, COLORS.massLight, COLORS.massDark, MASS_ALPHA)
  for (let n = Math.round(area * PER_MPX.tunnel); n > 0; n--) paintSoft(ctx, rng() * size.w, rng() * size.h, between(rng, TUNNEL), TUNNEL_FLAT, COLORS.tunnel, TUNNEL_ALPHA)
  for (let n = Math.round(area * PER_MPX.glow); n > 0; n--) paintSoft(ctx, rng() * size.w, rng() * size.h, between(rng, FAR_GLOW), 1, COLORS.farGlow, FAR_GLOW_ALPHA)
  ctx.restore()
}
//
// A lumpy round `r` px across, `flat` of that up and down, swelling by a
// few slow waves: `light` at its top, clear at its middle, `dark` at its
// foot, `alpha` strong.
//
function paintLump(ctx, rng, x, y, r, flat, light, dark, alpha) {
  const waves = BULGE_WAVES.map(([turns, share]) => ({ turns, share, at: rng() * TAU }))
  const fill = ctx.createLinearGradient(x, y - r * flat, x, y + r * flat)
  fill.addColorStop(0, light)
  fill.addColorStop(HALF, withAlpha(light, 0))
  fill.addColorStop(1, dark)
  ctx.globalAlpha = alpha
  ctx.fillStyle = fill
  ctx.beginPath()
  for (let i = 0; i < BULGE_LUMPS; i++) {
    const turn = i / BULGE_LUMPS * TAU
    const swell = 1 + waves.reduce((sum, w) => sum + w.share * Math.sin(turn * w.turns + w.at), 0)
    const px = x + Math.cos(turn) * r * swell
    const py = y + Math.sin(turn) * r * swell * flat
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}
//
// A soft oval `r` px across (`flat` of it up and down): `color` at
// `alpha` in its middle, fading out to its rim.
//
function paintSoft(ctx, x, y, r, flat, color, alpha) {
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  fill.addColorStop(0, color)
  fill.addColorStop(1, withAlpha(color, 0))
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.scale(1, flat)
  ctx.fillStyle = fill
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.restore()
}
//
// A ledge across the wall: a ragged line with a shadow under it and a
// lit lip along its top.
//
function paintLedge(ctx, rng, x, y) {
  const long = between(rng, LEDGE)
  const pts = []
  for (let d = 0; d <= long; d += LEDGE_STEP) pts.push([x + d, y + (rng() - HALF) * 2 * LEDGE_JAG])
  ctx.globalAlpha = LEDGE_ALPHA
  ctx.fillStyle = COLORS.crack
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + LEDGE_SHADOW * Math.sin((i + HALF) / pts.length * Math.PI))
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = COLORS.lit
  ctx.lineWidth = CRACK_W[0]
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py - LIT_OFF) : ctx.moveTo(px, py - LIT_OFF)))
  ctx.stroke()
}
//
// A crack: a jagged line of `kinks` pieces from (x, y), now and then
// splitting off a shorter one; dark, with a lit edge over it.
//
function paintCrack(ctx, rng, x, y, kinks) {
  const pts = [[x, y]]
  let way = (rng() < HALF ? 0 : Math.PI) + (rng() - HALF) * 2 * GRAIN_TURN
  for (let i = 0; i < kinks; i++) {
    way += (rng() - HALF) * 2 * KINK_TURN
    const [px, py] = pts[pts.length - 1]
    const long = between(rng, KINK)
    pts.push([px + Math.cos(way) * long, py + Math.sin(way) * long])
    rng() < BRANCH && kinks > 2 && paintCrack(ctx, rng, pts[pts.length - 1][0], pts[pts.length - 1][1], Math.floor(kinks * HALF))
  }
  ctx.globalAlpha = CRACK_ALPHA
  ctx.lineJoin = 'miter'
  ctx.strokeStyle = COLORS.lit
  ctx.lineWidth = CRACK_W[0]
  strokeLine(ctx, pts, -LIT_OFF)
  ctx.strokeStyle = COLORS.crack
  ctx.lineWidth = between(rng, CRACK_W)
  strokeLine(ctx, pts, 0)
}
function strokeLine(ctx, pts, dy) {
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py + dy) : ctx.moveTo(px, py + dy)))
  ctx.stroke()
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
function withAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX).padStart(2, '0')
}
//
// A middle or near plane: its formations painted (BAKE_DOWN smaller) into
// its own space, then packed (see the header).
//
function bakePlane(k, plane, view) {
  const size = layerSize(plane, view)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(size.w / BAKE_DOWN)
  canvas.height = Math.ceil(size.h / BAKE_DOWN)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(1 / BAKE_DOWN, 1 / BAKE_DOWN)
  const rng = createSeededRandom(plane.seed)
  formationsOf(rng, plane).forEach(form => paintFormation(ctx, rng, plane, form, view))
  return packPlane(k, plane, canvas)
}
//
// Where a plane's formations grow: along the cave (a clumpy gap at a time)
// from each opening at that column — hanging from its ceiling, rising from
// its floor, as often as the plane says.
//
function formationsOf(rng, plane) {
  const forms = []
  for (let x = between(rng, plane.gap) * HALF; x < Layout.WORLD_W; x += nextGap(rng, plane)) {
    runsAt(x).forEach(run => rng() < plane.hang && forms.push({ hang: true, x, run, seed: Math.floor(rng() * plane.seed) }))
    const riseX = x + (rng() - HALF) * between(rng, plane.gap)
    runsAt(riseX).forEach(run => rng() < plane.rise && forms.push({ hang: false, x: riseX, run, seed: Math.floor(rng() * plane.seed) }))
  }
  return forms
}
function runsAt(x) {
  const runs = openRuns()
  return runs[Math.max(0, Math.min(runs.length - 1, Math.round(x / RUN_STEP)))]
}
function nextGap(rng, plane) {
  const gap = between(rng, plane.gap)
  return rng() < CLUMP_CHANCE ? gap * CLUMP_SHARE : gap
}
//
// The cave's openings, column by column (once per page): each column's
// runs of open air at least RUN_MIN px tall, its ceiling (top) and floor
// (bottom).
//
function openRuns() {
  if (openings) return openings
  openings = []
  for (let x = 0; x <= Layout.WORLD_W; x += RUN_STEP) {
    const column = []
    let top = -1
    for (let y = 0; y <= Layout.WORLD_H; y += SCAN_STEP) {
      const open = y < Layout.WORLD_H && Surface.isOpenAir(x, y, 0)
      open && top < 0 && (top = y)
      !open && top >= 0 && y - top >= RUN_MIN && column.push({ top, bottom: y })
      open || (top = -1)
    }
    openings.push(column)
  }
  return openings
}
//
// One formation built of the level's soil, graded to its plane and set in
// the plane where the camera looking at the hero on its opening's floor
// shows it in place; with what grows on it.
//
function paintFormation(ctx, rng, plane, form, view) {
  const shape = form.hang ? hangShape(rng, plane, form) : riseShape(rng, plane, form)
  if (!shape) return
  const body = Earth.soilLayer(shape.body, form.seed)
  gradeFormation(body, plane, form, shape)
  const dx = (1 - plane.speed) * camLeft(form.x, view)
  const dy = (1 - plane.speedY) * camTop(form.run.bottom - HERO_UP, view)
  ctx.drawImage(body.canvas, body.x - dx, body.y - dy)
  ctx.save()
  ctx.translate(-dx, -dy)
  form.hang && rng() < plane.root && hangRoots(ctx, rng, plane, shape)
  !form.hang && rng() < plane.moss && growOn(ctx, rng, shape, MOSS_PREFIX, MOSS + Math.floor(rng() * (MOSS_RANGE + 1)), MOSS_H, plane.shade, MOSS_SHADE)
  !form.hang && rng() < plane.shroom && growOn(ctx, rng, shape, SHROOM_PREFIX, SHROOMS + Math.floor(rng() * (SHROOMS_RANGE + 1)), SHROOM_H, plane.shade, SHROOM_SHADE)
  !form.hang && rng() < plane.glow && growGlow(ctx, rng, shape)
  ctx.restore()
}
//
// Where the camera's window's left and top lie with the hero at a point
// (as cave-view.js puts it: centred on him, a little lower, kept in the
// world).
//
function camLeft(x, view) {
  return Math.max(0, Math.min(Math.max(0, Layout.WORLD_W - view.w), x - view.w * HALF))
}
function camTop(y, view) {
  return Math.max(0, Math.min(Math.max(0, Layout.WORLD_H - view.h), y + view.h * LOOK_DOWN_FRAC - view.h * HALF))
}
//
// A mass hanging from an opening's ceiling: its underside following its
// profile down from the ceiling and back (stalactites under it), its top
// hidden in the soil. Its outline is its envelope (the ragged edge pieces
// along its underside stay inside it), so its stalactites stay pointed.
//
function hangShape(rng, plane, form) {
  const runH = form.run.bottom - form.run.top
  const w = between(rng, HANG_W) * plane.size
  const x0 = form.x - w * HALF
  const x1 = x0 + w
  const ceil = form.run.top
  const hidden = soilDepth(x0, x1, ceil, -1) - SOIL_MARGIN
  if (hidden < HIDDEN_MIN) return null
  const deep = Math.min(DEEP_MAX, runH * between(rng, HANG_DEEP))
  const reach = runH * FILL_TOP
  const profile = profileOf(rng, 0)
  const spikes = Array.from({ length: SPIKES + Math.floor(rng() * (SPIKES_RANGE + 1)) }, () => spikeOf(rng, plane, x0 + w * between(rng, SPIKE_SPAN), Math.min(SPIKE_MAX, runH * between(rng, SPIKE_LONG))))
  const under = samplesAcross(x0, x1, spikes).map(x => {
    const body = deep * profileAt(profile, (x - x0) / w)
    const drop = spikeDrop(spikes, x)
    return { x, y: ceil + Math.min(reach, body + drop) + (drop > 0 ? 0 : jag(rng, body)) }
  })
  const top = ceil - hidden
  const outline = [{ x: x0, y: top }, ...under, { x: x1, y: top }]
  return { body: { core: outline, envelope: outline, edges: [{ name: 'edgeB', pts: under }] }, top, fade: hidden - OPAQUE, base: ceil + deep, bottom: Math.max(...under.map(p => p.y)), under }
}
//
// A hill rising from an opening's floor: its top following its profile up
// from the floor and down again (now and then a stalagmite on it), its
// foot sunk into the soil; a wide one now and then pierced by an arch.
//
function riseShape(rng, plane, form) {
  const runH = form.run.bottom - form.run.top
  const w = between(rng, RISE_W) * plane.size
  const x0 = form.x - w * HALF
  const x1 = x0 + w
  const floor = form.run.bottom
  const hidden = soilDepth(x0, x1, floor, 1) - SOIL_MARGIN
  if (hidden < HIDDEN_MIN) return null
  const tall = Math.min(TALL_MAX, runH * between(rng, RISE_TALL))
  const reach = runH * FILL_BOTTOM
  const profile = profileOf(rng)
  const spikes = rng() < STALAGMITE ? [spikeOf(rng, plane, x0 + w * between(rng, MITE_SPAN), tall * between(rng, STALAGMITE_LONG))] : []
  const over = samplesAcross(x0, x1, spikes).map(x => {
    const rise = tall * profileAt(profile, (x - x0) / w)
    const drop = spikeDrop(spikes, x)
    return { x, y: floor - Math.min(reach, rise + drop) - (drop > 0 ? 0 : jag(rng, rise)) }
  })
  const bottom = floor + hidden
  const outline = [{ x: x0, y: bottom }, ...over, { x: x1, y: bottom }]
  const body = { core: outline, envelope: outline, edges: [{ name: 'edgeT', pts: over }] }
  const archX = x0 + w * between(rng, ARCH_SPAN)
  const archH = tall * profileAt(profile, (archX - x0) / w) * ARCH_H
  w >= ARCH_MIN_W && archH >= ARCH_MIN_H && rng() < ARCH && pierce(body, rng, archX, w * ARCH_W * HALF, archH, floor, bottom)
  return { body, top: Math.min(...over.map(p => p.y)), bottom, fade: hidden - OPAQUE, over }
}
//
// How deep the soil goes from a ceiling (dir -1: up) or a floor (dir 1:
// down) at y all along x0 … x1 (the least of it, at most HIDDEN): at each
// column, from y to where the cave opens again past its soil; none where
// its soil begins more than DIP px past y (the formation would bridge a
// gap in front of the open cave).
//
function soilDepth(x0, x1, y, dir) {
  let least = HIDDEN
  for (let x = x0; x <= x1 && least > 0; x += RUN_STEP) {
    let solid = false
    let d = 0
    for (; d <= HIDDEN && (solid || d <= DIP); d += SCAN_STEP) {
      const open = Surface.isOpenAir(x, y + d * dir, 0)
      if (solid && open) break
      open || (solid = true)
    }
    least = Math.min(least, solid ? d : 0)
  }
  return least
}
//
// A profile: its skew and its waves.
//
function profileOf(rng) {
  return { skew: between(rng, SKEW), waves: PROFILE_WAVES.map(([turns, share]) => ({ turns: turns * between(rng, WAVE_STRETCH), share, at: rng() * TAU })) }
}
//
// A profile's height at u (0 … 1 along it): 0 at both ends, about 1 at
// its peak.
//
function profileAt(profile, u) {
  const v = Math.max(0, Math.min(1, u))
  const t = v + profile.skew * v * (1 - v)
  const swell = Math.sin(t * Math.PI)
  const rough = profile.waves.reduce((sum, w) => sum + w.share * Math.sin(t * TAU * w.turns + w.at), 0)
  return Math.max(0, swell * (1 + rough))
}
//
// An edge's jag where it stands `off` px from the ceiling or floor (none
// at its ends).
//
function jag(rng, off) {
  return (rng() - HALF) * 2 * JAG * Math.min(1, off / JAG_FULL)
}
//
// A stalactite or stalagmite at x, `long` px: its two sides' half widths
// (one leaning more).
//
function spikeOf(rng, plane, x, long) {
  const half = between(rng, SPIKE_W) * plane.size * HALF
  const lean = between(rng, SPIKE_LEAN)
  return { x, left: half * lean, right: half / lean, long }
}
//
// The points along a formation's edge: every STEP px, its ends, each
// spike's tip and the middle of its sides (so no tip is ever cut off).
//
function samplesAcross(x0, x1, spikes) {
  const xs = []
  for (let x = x0; x < x1; x += STEP) xs.push(x)
  xs.push(x1)
  spikes.forEach(s => xs.push(s.x, s.x - s.left * HALF, s.x + s.right * HALF))
  return xs.filter(x => x >= x0 && x <= x1).sort((a, b) => a - b)
}
//
// How far the spikes reach past the edge at x (the longest there): each
// pointed, its sides curved.
//
function spikeDrop(spikes, x) {
  let drop = 0
  spikes.forEach(s => {
    const u = 1 - Math.abs(x - s.x) / (x < s.x ? s.left : s.right)
    u > 0 && (drop = Math.max(drop, s.long * Math.pow(u, SPIKE_POW)))
  })
  return drop
}
//
// An arch through a hill: an uneven vault from the floor up, cut out of
// it, edged with the ragged pieces facing into it.
//
function pierce(body, rng, cx, rx, ry, floor, bottom) {
  const vault = []
  for (let i = 0; i <= ARCH_PTS; i++) {
    const a = Math.PI * (1 - i / ARCH_PTS)
    const wobble = 1 + (rng() - HALF) * 2 * ARCH_WOBBLE
    vault.push({ x: cx + Math.cos(a) * rx * wobble, y: floor - Math.sin(a) * ry * wobble })
  }
  const hole = [...vault, { x: cx + rx, y: bottom }, { x: cx - rx, y: bottom }]
  body.holes = [{ first: hole, last: hole }]
  body.edges.push({ name: 'edgeB', pts: vault })
}
//
// A formation graded to its plane: its hue turned to the plane's (its
// soil's light kept), darkened, its contrast evened out a little; its top
// lit (a hill) or its tips darker (a hanging mass); faded out where it
// goes into the soil. The blend fills colour its clear pixels too: its
// own shape (a copy) masks them out again.
//
function gradeFormation(body, plane, form, shape) {
  const { canvas, ctx } = body
  const w = canvas.width
  const h = canvas.height
  const own = document.createElement('canvas')
  own.width = w
  own.height = h
  own.getContext('2d').drawImage(canvas, 0, 0)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'color'
  ctx.globalAlpha = plane.hue
  ctx.fillStyle = plane.tint
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'multiply'
  ctx.globalAlpha = 1
  ctx.fillStyle = plane.dim
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(own, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = plane.flat
  ctx.fillStyle = plane.tint
  ctx.fillRect(0, 0, w, h)
  ctx.globalAlpha = 1
  ctx.fillStyle = form.hang ? tipShade(ctx, plane, shape, body.y) : topLight(ctx, plane, shape, body.y)
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = form.hang ? fadeDown(ctx, plane, shape.top - body.y, shape.fade) : fadeUp(ctx, plane, shape.bottom - body.y, shape.fade)
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}
function topLight(ctx, plane, shape, y0) {
  const g = ctx.createLinearGradient(0, shape.top - y0, 0, shape.top - y0 + LIT_DEEP)
  g.addColorStop(0, withAlpha(plane.lit, LIT_ALPHA))
  g.addColorStop(1, withAlpha(plane.lit, 0))
  return g
}
function tipShade(ctx, plane, shape, y0) {
  const g = ctx.createLinearGradient(0, shape.base - y0, 0, shape.bottom - y0)
  g.addColorStop(0, withAlpha(plane.shade, 0))
  g.addColorStop(1, withAlpha(plane.shade, TIP_DARK))
  return g
}
//
// Masks (only their alpha counts): opaque below a hanging mass's hidden
// top's fade (from `top`, `fade` px down); opaque above a hill's hidden
// foot's fade (up to `bottom`).
//
function fadeDown(ctx, plane, top, fade) {
  const g = ctx.createLinearGradient(0, top, 0, top + fade)
  g.addColorStop(0, withAlpha(plane.shade, 0))
  g.addColorStop(1, withAlpha(plane.shade, 1))
  return g
}
function fadeUp(ctx, plane, bottom, fade) {
  const g = ctx.createLinearGradient(0, bottom - fade, 0, bottom)
  g.addColorStop(0, withAlpha(plane.shade, 1))
  g.addColorStop(1, withAlpha(plane.shade, 0))
  return g
}
//
// Thin roots under a hanging mass (roots.png), out of its underside,
// shaded into its plane's dark.
//
function hangRoots(ctx, rng, plane, shape) {
  const names = Atlas.pieceNames(ROOT_PREFIX)
  if (!names.length) return
  for (let n = ROOTS + Math.floor(rng() * (ROOTS_RANGE + 1)); n > 0; n--) {
    const at = shape.under[Math.floor(rng() * shape.under.length)]
    Atlas.drawPiece(ctx, names[Math.floor(rng() * names.length)], at.x, at.y - SINK, between(rng, ROOT_H) * plane.size, { hang: true, flip: rng() < HALF, shade: plane.shade, shadeAmount: ROOT_SHADE })
  }
}
//
// `count` pieces (`prefix`: small mushrooms, moss) on a hill's top, `h` px
// tall, shaded into its plane's dark.
//
function growOn(ctx, rng, shape, prefix, count, h, shade, shadeAmount) {
  const names = Atlas.pieceNames(prefix)
  if (!names.length) return
  for (let n = count; n > 0; n--) {
    const at = shape.over[Math.floor(rng() * shape.over.length)]
    Atlas.drawPiece(ctx, names[Math.floor(rng() * names.length)], at.x, at.y + SINK, between(rng, h), { flip: rng() < HALF, shade, shadeAmount })
  }
}
//
// A cluster of glowing mushrooms on a hill's top: a soft halo, then small
// pale caps on stems.
//
function growGlow(ctx, rng, shape) {
  const mid = Math.floor(rng() * shape.over.length)
  const at = shape.over[mid]
  paintSoft(ctx, at.x, at.y, GLOW_HALO, 1, COLORS.glowHalo, GLOW_HALO_ALPHA)
  for (let n = GLOW_CAPS + Math.floor(rng() * (GLOW_CAPS_RANGE + 1)); n > 0; n--) {
    const on = shape.over[Math.max(0, Math.min(shape.over.length - 1, mid + Math.round((rng() - HALF) * 2 * GLOW_REACH)))]
    const x = on.x + (rng() - HALF) * STEP
    const stem = between(rng, GLOW_STEM)
    const cap = between(rng, GLOW_CAP)
    const foot = on.y + SINK
    ctx.strokeStyle = COLORS.glowStem
    ctx.lineWidth = Math.max(1, cap * GLOW_STEM_W)
    ctx.beginPath()
    ctx.moveTo(x, foot)
    ctx.lineTo(x + (rng() - HALF) * cap * HALF, foot - stem)
    ctx.stroke()
    ctx.fillStyle = COLORS.glowCap
    ctx.beginPath()
    ctx.ellipse(x, foot - stem, cap * HALF, cap * GLOW_CAP_FLAT, (rng() - HALF) * 2 * GLOW_TILT, Math.PI, TAU)
    ctx.fill()
  }
}
//
// A plane packed: its CHUNK squares that hold anything, each trimmed to
// what it holds (with its PAD rim), on shelves of an atlas (another once
// one is full), film-grained and loaded; each square's quad and place in
// the plane (world px) kept for drawing.
//
function packPlane(k, plane, canvas) {
  const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data
  const cells = []
  for (let cy = 0; cy < canvas.height; cy += CHUNK) {
    for (let cx = 0; cx < canvas.width; cx += CHUNK) {
      const box = inkBox(data, canvas.width, cx, cy, Math.min(CHUNK, canvas.width - cx), Math.min(CHUNK, canvas.height - cy))
      box && cells.push(cellOf(box, canvas))
    }
  }
  const atlases = shelve(cells)
  const chunks = []
  atlases.forEach((atlas, i) => {
    const name = `${SPRITE_PREFIX}${plane.id}-${i}`
    const img = document.createElement('canvas')
    img.width = atlas.w
    img.height = atlas.h
    const ctx = img.getContext('2d')
    atlas.cells.forEach(c => ctx.drawImage(canvas, c.sx, c.sy, c.sw, c.sh, c.ax, c.ay, c.sw, c.sh))
    applyForestFilmGrainToCanvas(img, GRAIN_SEED + plane.seed + i)
    k.loadSprite(name, img, { singular: true, filter: 'linear' })
    atlas.cells.forEach(c => chunks.push({
      sprite: name,
      quad: { x: (c.ax + c.box.x - c.sx) / img.width, y: (c.ay + c.box.y - c.sy) / img.height, w: c.box.w / img.width, h: c.box.h / img.height },
      x: c.box.x * BAKE_DOWN,
      y: c.box.y * BAKE_DOWN,
      w: c.box.w * BAKE_DOWN,
      h: c.box.h * BAKE_DOWN
    }))
  })
  return { speed: plane.speed, speedY: plane.speedY, chunks }
}
//
// A square's box with its PAD rim (kept within the canvas): what is
// copied onto the atlas.
//
function cellOf(box, canvas) {
  const sx = Math.max(0, box.x - PAD)
  const sy = Math.max(0, box.y - PAD)
  return { box, sx, sy, sw: Math.min(canvas.width, box.x + box.w + PAD) - sx, sh: Math.min(canvas.height, box.y + box.h + PAD) - sy, ax: 0, ay: 0 }
}
//
// Cells laid on shelves left to right, a new shelf once a row is full, a
// new atlas once one is full; each cell's place on its atlas (ax, ay).
//
function shelve(cells) {
  const atlases = []
  let atlas = null
  let shelf = null
  cells.forEach(cell => {
    shelf && shelf.x + cell.sw > ATLAS_W && (shelf = { x: 0, y: shelf.y + shelf.h, h: 0 })
    if (!atlas || shelf.y + cell.sh > ATLAS_H) {
      atlas = { cells: [], w: 0, h: 0 }
      atlases.push(atlas)
      shelf = { x: 0, y: 0, h: 0 }
    }
    cell.ax = shelf.x
    cell.ay = shelf.y
    atlas.cells.push(cell)
    atlas.w = Math.max(atlas.w, shelf.x + cell.sw)
    atlas.h = Math.max(atlas.h, shelf.y + cell.sh)
    shelf.x += cell.sw
    shelf.h = Math.max(shelf.h, cell.sh)
  })
  return atlases
}
//
// The box of a square's pixels from ALPHA_MIN alpha (null: none).
//
function inkBox(data, width, x0, y0, w, h) {
  let x1 = Infinity
  let y1 = Infinity
  let x2 = -1
  let y2 = -1
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (data[(y * width + x) * RGBA + 3] < ALPHA_MIN) continue
      x1 = Math.min(x1, x)
      x2 = Math.max(x2, x)
      y1 = Math.min(y1, y)
      y2 = Math.max(y2, y)
    }
  }
  return x2 < 0 ? null : { x: x1, y: y1, w: x2 - x1 + 1, h: y2 - y1 + 1 }
}
//
// A plane's squares in the window, at its shares of the camera's travel,
// all off one texture (its atlas): nothing allocated per frame.
//
function drawPlane(inst, plane, view) {
  const draw = inst.draw
  const ox = Math.round(view.left * (1 - plane.speed))
  const oy = Math.round(view.top * (1 - plane.speedY))
  for (let i = 0; i < plane.chunks.length; i++) {
    const c = plane.chunks[i]
    const x = ox + c.x
    const y = oy + c.y
    if (x > view.right || y > view.bottom || x + c.w < view.left || y + c.h < view.top) continue
    inst.pos.x = x
    inst.pos.y = y
    draw.sprite = c.sprite
    draw.quad = c.quad
    draw.width = c.w
    draw.height = c.h
    inst.k.drawSprite(draw)
  }
}
