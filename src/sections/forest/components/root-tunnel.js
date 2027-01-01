import { toCanvas, getRGB } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import * as Soil from '../utils/forest-soil.js'
import * as SoilEdge from '../utils/forest-soil-edge.js'
import { applyForestFilmGrainToCanvas } from '../utils/forest-parallax-grain.js'
import * as EarthBand from '../utils/forest-earth-band.js'
//
// Tunnel the eye-flower's vines tear through the island while they drag the
// hero under. Nothing of it exists before the pull: a narrow ragged crack
// splits the turf, then the cut runs down through the soil and past the
// bottom of the playfield, winding a little, widening and darkening.
// The walls are the edge of the cave level's grounds (forest-soil-edge.js):
// torn soil with moss on it and ledges. No roots in it: the flower's vines alone hold
// the hero and go down with him (eye-flower.js drawPulled).
// Its pictures are made as the level loads and kept in the bake store: made as he landed, they held that frame up by 0.1 s, on a tablet by half a second.
//
// Layer sits above the lake fill (12) and the island (11.8) so the cut also
// shows through the soil under the waterline.
//
const TUNNEL_Z = 12.3
const TAU = Math.PI * 2
//
// Spine of the cut, sampled every few px from the turf down to the bottom.
//
const SPINE_STEP = 4
const SURFACE_OVERLAP = 6
const HW_TOP = 32
const HW_BOTTOM = 50
const HW_MIN = 11
//
// It widens as it goes down, and over its last FLARE.px it opens out into the
// cave, each side by up to its own px more: no neck where he drops out of it.
//
const FLARE = { px: 80, left: 2, right: 26 }
const LEAN_PX = 30
const LEAN_POW = 1.3
const WIGGLE_AMP = 8
const WIGGLE_LEN = 58
const WIGGLE_NOISE_AMP = 5
const WIGGLE_NOISE_STEP = 40
const WIGGLE_IN_PX = 60
//
// No symmetry: each wall gets its own slow width drift, fine jags and
// a few ledges that bite into the cavity.
//
const EDGE_NOISE_STEP = 22
const EDGE_NOISE_AMP = 0.2
const EDGE_JAG_STEP = 5
const EDGE_JAG_PX = 2.4
//
// The walls' own soil is as deep as anywhere from WALL_FULL px under the turf
// on and thin over it (WALL_THIN of that), and runs out over the last WALL_END
// px, where the cut breaks into the cave.
//
const WALL_THIN = 0.55
const WALL_FULL = 60
const WALL_END = 80
//
// The cut opens into the cave with no edge of its own: it goes clear over END_FADE.px,
// all of it gone the last END_FADE.bare px, where the cave's own ceiling shows.
//
const END_FADE = { px: 14, bare: 15 }
const LEDGE_COUNT = 7
const LEDGE_DEPTH_MIN = 4
const LEDGE_DEPTH_RANGE = 6
const LEDGE_LEN_MIN = 10
const LEDGE_LEN_RANGE = 14
//
// The crack is a touch wider at the turf.
//
const MOUTH_DEPTH = 22
const MOUTH_OPEN_PX = 3
const BAKE_PAD = 10
const CLOD_HEADROOM = 20
const SURFACE_SAMPLE_STEP = 4
const SURFACE_CUT_PX = 1
//
// Stones of the lip and of the deep earth.
//
const FLECK_SIZE_MIN = 1
const FLECK_SIZE_RANGE = 1.5
const WALL_STONE_R_MIN = 2.5
const WALL_STONE_R_RANGE = 4.5
const STONE_SIDES_MIN = 6
const STONE_SIDES_RANGE = 3
const STONE_JIT_MIN = 0.75
const STONE_JIT_RANGE = 0.4
const STONE_FLAT = 0.8
const STONE_LIGHT_SCALE = 0.5
const STONE_LIGHT_DX = -0.28
const STONE_LIGHT_DY = -0.32
const STONE_CONTOUR_W = 1.2
//
// Cavity: warm daylight spill under the crack, darkness growing with depth.
//
const CAVITY_BAND_H = 16
const CAVITY_DARK_MIN = 0.12
const CAVITY_DARK_MAX = 0.8
const CAVITY_DARK_PX = 360
const CAVITY_GLOW_BANDS = 4
const CAVITY_GLOW_BAND_H = 9
const CAVITY_GLOW_ALPHA = 0.55
//
// The cavity goes on CAVITY_UNDER px under the torn walls; along them it is
// darker, by EDGE_SHADES (px wide, opacity each).
//
const CAVITY_UNDER = 7
const EDGE_SHADES = [[34, 0.14], [22, 0.16], [12, 0.2]]
//
// Torn lip: chipped clods, pebbles and crumbs, up to LIP_REACH px off the
// crack.
//
const LIP_REACH = 22
const TURF_H = 5
const CLODS_PER_SIDE = 3
const CLOD_W_MIN = 6
const CLOD_W_RANGE = 6
const CLOD_H_MIN = 4
const CLOD_H_RANGE = 4
const CLOD_LIFT = 7
const CLOD_TILT_MIN = 0.3
const CLOD_TILT_RANGE = 0.5
const CLOD_SIDES = 6
const CLOD_TURF_CHANCE = 0.5
const CLOD_TURF_FRAC = 0.35
const INNER_CLODS = 3
const INNER_CLOD_DEPTH = 14
const PEBBLE_COUNT = 8
const PEBBLE_R_MIN = 1.5
const PEBBLE_R_RANGE = 2
const PEBBLE_LIFT = 3
const LIP_CRUMBS = 16
const LIP_CRUMB_SPREAD = 8
//
// Deep earth under the playfield floor, baked across the view once.
//
const DEEP_STONE_SPACING = 70
const DEEP_GRAIN_SEED = 7121
//
// Reveal: the crack splits open sideways, then the vines tear the cut down
// ahead of the hero with a ragged front.
//
const OPEN_SCALE_MIN = 0.3
const MOUTH_REVEAL = MOUTH_DEPTH + 8
const TEAR_SPEED = 620
const REVEAL_COLUMNS = 16
const REVEAL_JAG_PX = 12
//
// Crumbs shaken loose from the walls while he is dragged past.
//
const CRUMB_GAP = 0.035
const CRUMB_LIFE = 0.8
const CRUMB_GRAVITY = 900
const CRUMB_R_MIN = 1
const CRUMB_R_RANGE = 1.6
const CRUMB_VX = 50
const CRUMB_SPREAD_Y = 34
const CRUMB_MAX = 60
//
// The crack is a hole things fall into from this much of its opening on.
//
const OPEN_ENOUGH = 0.4

/**
 * Makes one tunnel and its draw layer (hidden until setOpen() is called). Called in the level's loading, before the
 * bake store is settled: nothing is painted later.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - Crack centre X (world)
 * @param {number} cfg.groundY - Soil line under the turf at x
 * @param {function(Object, number): number} cfg.surfaceAt - Turf top Y for (surfaceTarget, x)
 * @param {Object} cfg.surfaceTarget - First argument of surfaceAt
 * @param {number} cfg.bottomY - Deepest world Y the cut must reach
 * @param {number} cfg.earthBottomY - World Y where the playfield earth band ends
 * @param {number} cfg.leanDir - -1 leans left with depth, 1 right
 * @param {number} [cfg.leanPx] - How far the cut leans over its depth (default LEAN_PX)
 * @param {Object|null} cfg.deep - The earth under the playfield's floor (bakeDeepEarth)
 * @param {function(): void} [cfg.drawUnder] - Draws what the cut breaks into (under the cut, over the deep earth)
 * @param {number} cfg.seed - Bake seed
 * @param {function(): void} cfg.drawPrey - Draws the hero in the cut, his vines with him
 * @returns {Object} Root-tunnel inst
 */
export function create(cfg) {
  const { k } = cfg
  const pal = FOREST_PAL.forestRootTunnel
  const surfaceY = cfg.surfaceAt(cfg.surfaceTarget, cfg.x)
  const inst = {
    k,
    x: cfg.x,
    groundY: cfg.groundY,
    surfaceY,
    topY: surfaceY - SURFACE_OVERLAP,
    bottomY: cfg.bottomY,
    earthBottomY: cfg.earthBottomY,
    leanDir: cfg.leanDir,
    leanPx: cfg.leanPx ?? LEAN_PX,
    drawUnder: cfg.drawUnder ?? null,
    seed: cfg.seed,
    surfaceAt: cfg.surfaceAt,
    surfaceTarget: cfg.surfaceTarget,
    drawPrey: cfg.drawPrey,
    pal,
    spine: [],
    probeOut: { x: 0, l: 0, r: 0 },
    bake: null,
    deep: cfg.deep,
    open: 0,
    revealY: surfaceY,
    tearing: false,
    revealJag: [],
    preyY: surfaceY,
    dragging: false,
    crumbIn: 0,
    crumbs: [],
    batch: PolyBatch.create(),
    crumbColors: [pal.crumb, pal.cavity, pal.stone, pal.clod].map(hex => getRGB(k, hex))
  }
  const rng = createSeededRandom(cfg.seed)
  buildSpine(inst, rng)
  inst.revealJag = Array.from({ length: REVEAL_COLUMNS }, () => rng() * REVEAL_JAG_PX)
  inst.bake = bakeTunnel(inst, rng)
  k.add([
    k.z(TUNNEL_Z),
    {
      draw() {
        onDraw(inst)
      }
    }
  ])
  return inst
}

/**
 * Makes the earth below the playfield's floor, as wide as the view at the island: the level's
 * own soil carried on down (no other layer begins under the playfield), a
 * few stones in it, film grain once. One for all the tunnels; made in the level's loading too.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x1 - World X of its left side
 * @param {number} cfg.y1 - World Y where the playfield's earth ends
 * @param {number} cfg.w - Its width
 * @param {number} cfg.h - How far down it goes
 * @param {number} cfg.seed - Bake seed
 * @returns {{name: string, ox: number, oy: number, w: number, h: number}}
 */
export function bakeDeepEarth({ k, x1, y1, w, h, seed }) {
  const box = { x1, y1, x2: x1 + w, y2: y1 + h, w, h }
  const name = `forest-root-tunnel-deep-${x1}-${y1}-${w}x${h}`
  EarthBand.keepPicture(k, name, () => {
    const canvas = toCanvas({ width: w, height: h }, ctx => paintDeepEarth(ctx, createSeededRandom(seed), box))
    applyForestFilmGrainToCanvas(canvas, seed + DEEP_GRAIN_SEED)
    return canvas
  })
  return { name, ox: x1, oy: y1, w, h }
}

/**
 * Splits the crack open (0 closed … 1 open). Fully open, the vines start
 * tearing the cut downward.
 * @param {Object} inst - Root-tunnel inst
 * @param {number} u - Opening progress
 */
export function setOpen(inst, u) {
  inst.open = Math.max(inst.open, Math.min(1, u))
  inst.revealY = Math.max(inst.revealY, inst.groundY + MOUTH_REVEAL * inst.open)
  inst.open >= 1 && (inst.tearing = true)
}

/**
 * How deep the hero is this frame.
 * @param {Object} inst - Root-tunnel inst
 * @param {number} y - Sprite centre Y
 */
export function setPrey(inst, y) {
  inst.preyY = y
}

/**
 * Crumbs rain off the walls while he is dragged down.
 * @param {Object} inst - Root-tunnel inst
 * @param {boolean} on
 */
export function setDragging(inst, on) {
  inst.dragging = on
}

/**
 * Cut centre X at a world Y (follows the winding spine).
 * @param {Object} inst - Root-tunnel inst
 * @param {number} y - World Y
 * @returns {number}
 */
export function spineX(inst, y) {
  return probe(inst, y).x
}

/**
 * Half the cavity width at a world Y.
 * @param {Object} inst - Root-tunnel inst
 * @param {number} y - World Y
 * @returns {number}
 */
export function halfWidth(inst, y) {
  const p = probe(inst, y)
  return (p.r - p.l) * 0.5
}

/**
 * The hole's walls at a world Y, for what falls into it.
 * @param {Object} inst - Root-tunnel inst
 * @param {number} y - World Y
 * @param {{l: number, r: number, end: number}} out - Written: its walls' X, and the world Y it is torn down to so far
 * @returns {boolean} False while it is not open yet
 */
export function wallsAt(inst, y, out) {
  const { l, r } = probe(inst, y)
  out.l = l
  out.r = r
  out.end = inst.revealY
  return inst.open >= OPEN_ENOUGH
}

/**
 * Advances the tearing front and loose crumbs.
 * @param {Object} inst - Root-tunnel inst
 * @param {number} dt - Frame time in seconds
 */
export function onUpdate(inst, dt) {
  inst.tearing && (inst.revealY = Math.min(inst.bottomY, inst.revealY + TEAR_SPEED * dt))
  updateCrumbs(inst, dt)
}

//
// One sample per SPINE_STEP: centre and cavity edges (l, r), each wall
// drifting on its own noise.
//
function buildSpine(inst, rng) {
  const length = inst.bottomY - inst.topY + SPINE_STEP * 2
  const noise = {
    wig: makeNoise(rng, length, WIGGLE_NOISE_STEP),
    left: makeNoise(rng, length, EDGE_NOISE_STEP),
    right: makeNoise(rng, length, EDGE_NOISE_STEP),
    jagL: makeNoise(rng, length, EDGE_JAG_STEP),
    jagR: makeNoise(rng, length, EDGE_JAG_STEP)
  }
  const ledgeTop = inst.groundY + MOUTH_DEPTH
  const ledges = Array.from({ length: LEDGE_COUNT }, () => ({
    y: ledgeTop + rng() * (inst.bottomY - ledgeTop),
    side: rng() < 0.5 ? -1 : 1,
    depth: LEDGE_DEPTH_MIN + rng() * LEDGE_DEPTH_RANGE,
    len: LEDGE_LEN_MIN + rng() * LEDGE_LEN_RANGE
  }))
  const phase = rng() * TAU
  const depthSpan = Math.max(1, inst.bottomY - inst.groundY)
  const mouthSpan = inst.groundY + MOUTH_DEPTH - inst.topY
  for (let y = inst.topY; y <= inst.bottomY + SPINE_STEP; y += SPINE_STEP) {
    const d = y - inst.topY
    const t = clamp01((y - inst.groundY) / depthSpan)
    const mouth = clamp01(1 - d / mouthSpan)
    const mouth2 = mouth * mouth
    const wigIn = clamp01((y - inst.groundY) / WIGGLE_IN_PX)
    const wiggle = WIGGLE_AMP * Math.sin(y / WIGGLE_LEN + phase) + WIGGLE_NOISE_AMP * noiseAt(noise.wig, WIGGLE_NOISE_STEP, d)
    const x = inst.x + inst.leanDir * inst.leanPx * Math.pow(t, LEAN_POW) + wiggle * wigIn
    const hw = HW_TOP + (HW_BOTTOM - HW_TOP) * t
    const flare = clamp01(1 - (inst.bottomY - y) / FLARE.px) ** 2
    const hwL = Math.max(HW_MIN, hw * (1 + EDGE_NOISE_AMP * noiseAt(noise.left, EDGE_NOISE_STEP, d)) +
      EDGE_JAG_PX * noiseAt(noise.jagL, EDGE_JAG_STEP, d) - ledgeBite(ledges, -1, y) + mouth2 * MOUTH_OPEN_PX + flare * FLARE.left)
    const hwR = Math.max(HW_MIN, hw * (1 + EDGE_NOISE_AMP * noiseAt(noise.right, EDGE_NOISE_STEP, d)) +
      EDGE_JAG_PX * noiseAt(noise.jagR, EDGE_JAG_STEP, d) - ledgeBite(ledges, 1, y) + mouth2 * MOUTH_OPEN_PX + flare * FLARE.right)
    inst.spine.push({ y, x, t, l: x - hwL, r: x + hwR })
  }
}
function ledgeBite(ledges, side, y) {
  let bite = 0
  ledges.forEach(ledge => {
    if (ledge.side !== side) return
    const u = (y - ledge.y) / ledge.len
    if (u <= -1 || u >= 1) return
    bite = Math.max(bite, ledge.depth * (1 - u * u))
  })
  return bite
}
//
// Interpolated spine sample at a world Y (shared output object).
//
function probe(inst, y) {
  const spine = inst.spine
  const f = Math.max(0, Math.min(spine.length - 1, (y - inst.topY) / SPINE_STEP))
  const i = Math.min(spine.length - 2, Math.floor(f))
  const u = f - i
  const a = spine[i]
  const b = spine[i + 1]
  const out = inst.probeOut
  out.x = a.x + (b.x - a.x) * u
  out.l = a.l + (b.l - a.l) * u
  out.r = a.r + (b.r - a.r) * u
  return out
}
function makeNoise(rng, length, step) {
  return Array.from({ length: Math.ceil(length / step) + 2 }, () => rng() * 2 - 1)
}
function noiseAt(knots, step, d) {
  const f = Math.max(0, d / step)
  const i = Math.min(knots.length - 2, Math.floor(f))
  const u = f - i
  const s = u * u * (3 - 2 * u)
  return knots[i] + (knots[i + 1] - knots[i]) * s
}
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

//
// Bake: soil walls, cavity, then the lip debris on top,
// all cut along the turf line; film grain once.
//
function bakeTunnel(inst, rng) {
  const box = tunnelBox(inst)
  const name = `forest-root-tunnel-${inst.seed}`
  EarthBand.keepPicture(inst.k, name, () => {
    const canvas = toCanvas({ width: box.w, height: box.h }, ctx => paintTunnel(inst, ctx, rng, box))
    applyForestFilmGrainToCanvas(canvas, inst.seed)
    return canvas
  })
  return { name, ox: box.x1, oy: box.y1, w: box.w, h: box.h }
}
function tunnelBox(inst) {
  let x1 = Infinity
  let x2 = -Infinity
  inst.spine.forEach(s => {
    x1 = Math.min(x1, s.l - SoilEdge.REACH)
    x2 = Math.max(x2, s.r + SoilEdge.REACH)
  })
  const left = Math.floor(x1 - BAKE_PAD)
  const top = Math.floor(inst.surfaceY - CLOD_HEADROOM)
  const right = Math.ceil(x2 + BAKE_PAD)
  const bottom = Math.ceil(inst.bottomY)
  return { x1: left, y1: top, x2: right, y2: bottom, w: right - left, h: bottom - top }
}
function paintTunnel(inst, ctx, rng, box) {
  ctx.translate(-box.x1, -box.y1)
  ctx.save()
  traceBelowSurface(inst, ctx, box)
  ctx.clip()
  paintCavity(inst, ctx, box)
  paintWalls(inst, ctx, box)
  ctx.restore()
  fadeEnd(inst, ctx, box)
  paintLip(inst, ctx, rng)
}
//
// The cut's bottom thinning out to nothing (see END_FADE).
//
function fadeEnd(inst, ctx, box) {
  const gone = inst.bottomY - END_FADE.bare
  const from = gone - END_FADE.px
  const fade = ctx.createLinearGradient(0, from, 0, gone)
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
  fade.addColorStop(1, 'rgba(0, 0, 0, 1)')
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fillRect(box.x1, from, box.w, box.y2 - from)
  ctx.restore()
}
//
// Clip region: everything below the turf line, so the cut follows the
// mound's slope instead of ending in a straight lid.
//
function traceBelowSurface(inst, ctx, box) {
  ctx.beginPath()
  ctx.moveTo(box.x1, box.y2)
  for (let x = box.x1; x <= box.x2 + SURFACE_SAMPLE_STEP; x += SURFACE_SAMPLE_STEP) {
    ctx.lineTo(x, inst.surfaceAt(inst.surfaceTarget, x) + SURFACE_CUT_PX)
  }
  ctx.lineTo(box.x2, box.y2)
  ctx.closePath()
}
function traceCavity(ctx, spine) {
  ctx.beginPath()
  spine.forEach((s, i) => i ? ctx.lineTo(s.l - CAVITY_UNDER, s.y) : ctx.moveTo(s.l - CAVITY_UNDER, s.y))
  for (let i = spine.length - 1; i >= 0; i--) ctx.lineTo(spine[i].r + CAVITY_UNDER, spine[i].y)
  ctx.closePath()
}
//
// The walls: the soil round the cavity with its torn edge (see WALL_FULL).
//
function paintWalls(inst, ctx, box) {
  const canvas = SoilEdge.paint({
    box,
    openAt: (x, y) => SoilEdge.openBy(wallDistance(inst, x, y)),
    paintEdges: layer => SoilEdge.paintWalls(layer, wallLine(inst, box, -1), wallLine(inst, box, 1), inst.seed),
    keepAt: (x, y) => SoilEdge.beltAt(wallDistance(inst, x, y), x, y, wallShare(inst, y))
  })
  ctx.drawImage(canvas, box.x1, box.y1)
  canvas.width = 0
}
function wallDistance(inst, x, y) {
  const p = probe(inst, y)
  return Math.max(p.l - x, x - p.r) + SoilEdge.tornBy(x, y)
}
function wallShare(inst, y) {
  const top = WALL_THIN + (1 - WALL_THIN) * clamp01((y - inst.surfaceY) / WALL_FULL)
  return top * clamp01((inst.bottomY - y) / WALL_END)
}
//
// The torn wall on a side, its world X a row of the box.
//
function wallLine(inst, box, side) {
  return Float32Array.from({ length: box.h }, (_, row) => {
    const y = box.y1 + row
    let x = Math.round(probe(inst, y).x)
    while (x > box.x1 && x < box.x2 && wallDistance(inst, x, y) <= 0) x += side
    return x
  })
}
function paintStone(ctx, rng, x, y, r, fill, light, contour) {
  const sides = STONE_SIDES_MIN + Math.floor(rng() * STONE_SIDES_RANGE)
  const rot = rng() * TAU
  const pts = Array.from({ length: sides }, (_, i) => {
    const a = rot + (i / sides) * TAU
    const rr = r * (STONE_JIT_MIN + rng() * STONE_JIT_RANGE)
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * STONE_FLAT]
  })
  fillPoly(ctx, pts, fill)
  const lx = x + r * STONE_LIGHT_DX
  const ly = y + r * STONE_LIGHT_DY
  fillPoly(ctx, pts.map(([px, py]) => [lx + (px - x) * STONE_LIGHT_SCALE, ly + (py - y) * STONE_LIGHT_SCALE]), light)
  strokePoly(ctx, pts, contour, STONE_CONTOUR_W)
}
function fillPoly(ctx, pts, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fill()
}
function strokePoly(ctx, pts, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineJoin = 'round'
  ctx.beginPath()
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.stroke()
}
//
// Cavity: dark earth interior, warm spill under the crack, stepped
// darkness with depth, a soft shade along the walls.
//
function paintCavity(inst, ctx, box) {
  const pal = inst.pal
  ctx.save()
  traceCavity(ctx, inst.spine)
  ctx.clip()
  ctx.fillStyle = pal.cavity
  ctx.fillRect(box.x1, box.y1, box.w, box.h)
  ctx.fillStyle = pal.cavityGlow
  for (let i = 0; i < CAVITY_GLOW_BANDS; i++) {
    ctx.globalAlpha = CAVITY_GLOW_ALPHA * (1 - i / CAVITY_GLOW_BANDS)
    ctx.fillRect(box.x1, inst.surfaceY + i * CAVITY_GLOW_BAND_H, box.w, CAVITY_GLOW_BAND_H)
  }
  ctx.fillStyle = pal.cavityDeep
  for (let y = inst.groundY; y < box.y2; y += CAVITY_BAND_H) {
    const u = clamp01((y - inst.groundY) / CAVITY_DARK_PX)
    ctx.globalAlpha = CAVITY_DARK_MIN + (CAVITY_DARK_MAX - CAVITY_DARK_MIN) * u * u * (3 - 2 * u)
    ctx.fillRect(box.x1, y, box.w, CAVITY_BAND_H)
  }
  shadeWalls(inst, ctx)
  ctx.restore()
}
//
// The cavity darker along both walls (see EDGE_SHADES).
//
function shadeWalls(inst, ctx) {
  ctx.strokeStyle = inst.pal.cavityDeep
  ctx.lineJoin = 'round'
  EDGE_SHADES.forEach(([width, alpha]) => {
    ctx.globalAlpha = alpha
    ctx.lineWidth = width
    strokeEdge(ctx, inst.spine, 'l')
    strokeEdge(ctx, inst.spine, 'r')
  })
  ctx.globalAlpha = 1
}
function strokeEdge(ctx, spine, key) {
  ctx.beginPath()
  spine.forEach((s, i) => i ? ctx.lineTo(s[key], s.y) : ctx.moveTo(s[key], s.y))
  ctx.stroke()
}
//
// Torn lip above the turf line: chipped clods tilted away from the crack,
// a few hanging into it, pebbles and crumbs.
//
function paintLip(inst, ctx, rng) {
  const pal = inst.pal
  const top = sampleAt(inst, inst.surfaceY)
  for (let side = -1; side <= 1; side += 2) {
    const edge = side < 0 ? top.l : top.r
    for (let i = 0; i < CLODS_PER_SIDE; i++) {
      const x = edge + side * rng() * LIP_REACH
      const y = inst.surfaceAt(inst.surfaceTarget, x) - rng() * CLOD_LIFT
      paintClod(inst, ctx, rng, x, y, side * (CLOD_TILT_MIN + rng() * CLOD_TILT_RANGE))
    }
  }
  for (let i = 0; i < INNER_CLODS; i++) {
    const y = inst.surfaceY + TURF_H + rng() * INNER_CLOD_DEPTH
    const s = sampleAt(inst, y)
    const side = rng() < 0.5 ? -1 : 1
    paintClod(inst, ctx, rng, side < 0 ? s.l : s.r, y, -side * CLOD_TILT_MIN)
  }
  const left = top.l - LIP_REACH
  const span = top.r + LIP_REACH - left
  for (let i = 0; i < PEBBLE_COUNT; i++) {
    const x = left + rng() * span
    const y = inst.surfaceAt(inst.surfaceTarget, x) - rng() * PEBBLE_LIFT
    const fill = rng() < 0.5 ? pal.stone : pal.stoneLight
    paintStone(ctx, rng, x, y, PEBBLE_R_MIN + rng() * PEBBLE_R_RANGE, fill, pal.stoneLight, pal.contour)
  }
  for (let i = 0; i < LIP_CRUMBS; i++) {
    const x = left + rng() * span
    const y = inst.surfaceAt(inst.surfaceTarget, x) - rng() * LIP_CRUMB_SPREAD
    const size = FLECK_SIZE_MIN + rng() * FLECK_SIZE_RANGE
    ctx.fillStyle = rng() < 0.5 ? pal.clod : pal.wall
    ctx.fillRect(x, y, size, size)
  }
}
function paintClod(inst, ctx, rng, x, y, tilt) {
  const pal = inst.pal
  const w = CLOD_W_MIN + rng() * CLOD_W_RANGE
  const h = CLOD_H_MIN + rng() * CLOD_H_RANGE
  const cos = Math.cos(tilt)
  const sin = Math.sin(tilt)
  const pts = Array.from({ length: CLOD_SIDES }, (_, i) => {
    const a = (i / CLOD_SIDES) * TAU
    const jit = STONE_JIT_MIN + rng() * STONE_JIT_RANGE
    const lx = Math.cos(a) * w * 0.5 * jit
    const ly = Math.sin(a) * h * 0.5 * jit
    return [x + lx * cos - ly * sin, y + lx * sin + ly * cos]
  })
  fillPoly(ctx, pts, rng() < 0.5 ? pal.clod : pal.wall)
  if (rng() < CLOD_TURF_CHANCE) {
    const capY = -h * 0.5 + h * CLOD_TURF_FRAC
    fillPoly(ctx, [
      [x + (-w * 0.5) * cos - (-h * 0.5) * sin, y + (-w * 0.5) * sin + (-h * 0.5) * cos],
      [x + (w * 0.5) * cos - (-h * 0.5) * sin, y + (w * 0.5) * sin + (-h * 0.5) * cos],
      [x + (w * 0.5) * cos - capY * sin, y + (w * 0.5) * sin + capY * cos],
      [x + (-w * 0.5) * cos - capY * sin, y + (-w * 0.5) * sin + capY * cos]
    ], pal.turf)
  }
  strokePoly(ctx, pts, pal.contour, STONE_CONTOUR_W)
}
//
// Raw spine sample nearest to a world Y (bake time only).
//
//
// Raw spine sample nearest to a world Y (bake time only).
//
function sampleAt(inst, y) {
  const i = Math.max(0, Math.min(inst.spine.length - 1, Math.round((y - inst.topY) / SPINE_STEP)))
  return inst.spine[i]
}
function paintDeepEarth(ctx, rng, box) {
  const pal = FOREST_PAL.forestRootTunnel
  ctx.translate(-box.x1, -box.y1)
  Soil.paintBare(ctx, box)
  const stones = Math.floor(box.w / DEEP_STONE_SPACING)
  for (let i = 0; i < stones; i++) {
    const r = WALL_STONE_R_MIN + rng() * WALL_STONE_R_RANGE
    paintStone(ctx, rng, box.x1 + rng() * box.w, box.y1 + rng() * box.h, r, pal.stoneDark, pal.stone, pal.contour)
  }
}
//
// Draw order: deep earth, the cut, its crumbs, the hero.
//
function onDraw(inst) {
  if (inst.open <= 0) return
  drawDeepEarth(inst)
  inst.drawUnder?.()
  drawCut(inst)
  inst.crumbs.forEach(({ x, y, r, color }) => PolyBatch.addDisc(inst.batch, x, y, r, color))
  PolyBatch.flush(inst.batch, inst.k)
  inst.drawPrey?.()
}
//
// The deep earth was made across the view the camera has of the island; it
// may stand a little aside of that: past either end of the bake its mirror image goes on
// (the same at the seam), never the void.
//
function drawDeepEarth(inst) {
  const deep = inst.deep
  const k = inst.k
  const cam = k.getCamPos()
  if (!deep || cam.y + k.height() * 0.5 <= inst.earthBottomY) return
  const left = cam.x - k.width() * 0.5
  const right = left + k.width()
  k.drawSprite({ sprite: deep.name, pos: k.vec2(deep.ox, deep.oy), width: deep.w, height: deep.h })
  left < deep.ox && k.drawSprite({ sprite: deep.name, pos: k.vec2(deep.ox - deep.w, deep.oy), width: deep.w, height: deep.h, flipX: true })
  right > deep.ox + deep.w && k.drawSprite({ sprite: deep.name, pos: k.vec2(deep.ox + deep.w, deep.oy), width: deep.w, height: deep.h, flipX: true })
}
//
// The cut in vertical slices, each revealed to a slightly different depth
// so the tearing front stays ragged; the crack splits open sideways first.
//
function drawCut(inst) {
  const k = inst.k
  const bake = inst.bake
  const ease = 1 - (1 - inst.open) * (1 - inst.open)
  const sx = OPEN_SCALE_MIN + (1 - OPEN_SCALE_MIN) * ease
  const left = inst.x - (inst.x - bake.ox) * sx
  const colW = bake.w / REVEAL_COLUMNS
  for (let i = 0; i < REVEAL_COLUMNS; i++) {
    const h = Math.min(bake.h, inst.revealY - inst.revealJag[i] - bake.oy)
    if (h <= 0) continue
    k.drawSprite({
      sprite: bake.name,
      pos: k.vec2(left + i * colW * sx, bake.oy),
      width: colW * sx,
      height: h,
      quad: { x: i / REVEAL_COLUMNS, y: 0, w: 1 / REVEAL_COLUMNS, h: h / bake.h }
    })
  }
}
//
// Loose crumbs: spawned at the walls beside the hero while dragged, fall
// under gravity and expire.
//
function updateCrumbs(inst, dt) {
  const crumbs = inst.crumbs
  for (let i = crumbs.length - 1; i >= 0; i--) {
    const crumb = crumbs[i]
    crumb.life -= dt
    crumb.vy += CRUMB_GRAVITY * dt
    crumb.x += crumb.vx * dt
    crumb.y += crumb.vy * dt
    crumb.life <= 0 && crumbs.splice(i, 1)
  }
  if (!inst.dragging) return
  inst.crumbIn -= dt
  if (inst.crumbIn > 0 || crumbs.length >= CRUMB_MAX) return
  inst.crumbIn = CRUMB_GAP
  const y = inst.preyY + (Math.random() * 2 - 1) * CRUMB_SPREAD_Y
  const p = probe(inst, y)
  const side = Math.random() < 0.5 ? -1 : 1
  const colors = inst.crumbColors
  crumbs.push({
    x: side < 0 ? p.l : p.r,
    y,
    vx: -side * Math.random() * CRUMB_VX,
    vy: 0,
    r: CRUMB_R_MIN + Math.random() * CRUMB_R_RANGE,
    life: CRUMB_LIFE,
    color: colors[Math.floor(Math.random() * colors.length)]
  })
}
