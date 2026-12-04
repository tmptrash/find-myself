//
// Canvas2D ragged ground rim: replaces a ruler-straight ground line with the
// reference's busy edge — a dark wavy soil lip, crumbly earth lumps, patches
// of moss and dry litter that change colour along the run, and a few
// fallen twigs. The walkable line itself stays at floorY.
// The light specks along a cushion's top (about every RIM_SPECK_SPACING
// px, RIM_SPECK_CHANCE of the spots) are no squares but small lumpy blots:
// SPECK_PTS points round each, SPECK_R..+RANGE px out, each SPECK_LUMP
// of that in or out, turned at random and set off its spot by up to
// SPECK_SHIFT px along and SPECK_DOWN px down; now and then (SPECK_TWIN)
// a smaller one (SPECK_TWIN_SIZE) SPECK_TWIN_OFF px by it. All of that is
// drawn from the spot itself (spotNoise, SPOT_HASH) so the rim's own
// random run — and every cushion it lays out — stays as it was.
//
const RIM_STEP = 3
const RIM_LIP_DEPTH_MIN = 2
const RIM_LIP_DEPTH_RANGE = 5
const RIM_LIP_WAVE_A = 0.09
const RIM_LIP_WAVE_B = 0.23
const RIM_LIP_WAVE_A_AMP = 1.6
const RIM_LIP_WAVE_B_AMP = 1
const RIM_LIP_JITTER = 1.4
const RIM_PATCH_MIN = 14
const RIM_PATCH_RANGE = 46
const RIM_PATCH_GAP_MAX = 18
const RIM_PATCH_MOSS_CHANCE = 0.5
const RIM_PATCH_DRY_CHANCE = 0.35
const RIM_PATCH_RISE_MIN = 1
const RIM_PATCH_RISE_RANGE = 3
const RIM_PATCH_SINK = 2
const RIM_PATCH_JITTER = 1.2
const RIM_SPECK_SPACING = 4
const MOSS_GAP_SHARE = 0.4
const RIM_SPECK_CHANCE = 0.6
const SPECK_PTS = 6
const SPECK_R = 0.55
const SPECK_R_RANGE = 0.75
const SPECK_LUMP = 0.4
const SPECK_SHIFT = 1.4
const SPECK_DOWN = 1.6
const SPECK_TWIN = 0.35
const SPECK_TWIN_SIZE = 0.6
const SPECK_TWIN_OFF = 1.6
const SPOT_HASH = { x: 12.9898, y: 78.233, k: 37.719, scale: 43758.5453 }
const TAU = Math.PI * 2
const HALF = 0.5
const RIM_LUMP_SPACING_MIN = 10
const RIM_LUMP_SPACING_RANGE = 22
const RIM_LUMP_R_MIN = 1.5
const RIM_LUMP_R_RANGE = 2.5
const RIM_TWIG_SPACING_MIN = 70
const RIM_TWIG_SPACING_RANGE = 120
const RIM_TWIG_LEN_MIN = 6
const RIM_TWIG_LEN_RANGE = 9
const RIM_TWIG_PX = 1.2
const RIM_BOUNDS_UP = 10
const RIM_BOUNDS_DOWN = 12

/**
 * Paints the ragged ground rim along [x1, x2] at floorY.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.x1 - Left world X
 * @param {number} opts.x2 - Right world X
 * @param {number} opts.floorY - Walkable ground Y
 * @param {() => number} opts.rng - Seeded random in [0, 1)
 * @param {Object} opts.colors - CSS colours
 * @param {string} opts.colors.soil - Dark soil lip
 * @param {string} opts.colors.earth - Crumbly lumps
 * @param {string} opts.colors.moss - Moss patches
 * @param {string} opts.colors.mossLight - Lit moss specks
 * @param {string} opts.colors.dry - Dry litter patches
 * @param {string} opts.colors.dryLight - Sunlit litter specks
 * @param {Object} [opts.parts] - Separate targets per part, painted with the
 *   same random run as the whole rim: {ground, cushions, twigs} contexts
 *   (ground = soil lip and lumps, cushions = moss and litter patches); a
 *   missing one falls back to ctx
 * @param {boolean} [opts.taper=false] - Each patch's ends come down to its
 *   foot (no upright cut ends), for patches laid apart over the soil lip
 *   rather than sunk into it
 */
export function drawGroundRimToCanvas(ctx, opts) {
  const { x1, x2, floorY, rng, colors, parts = {}, taper = false } = opts
  const ground = parts.ground ?? ctx
  paintSoilLip(ground, x1, x2, floorY, rng, colors.soil)
  paintLumps(ground, x1, x2, floorY, rng, colors.earth)
  paintPatches(parts.cushions ?? ctx, { x1, x2, floorY, rng, colors, taper })
  paintTwigs(parts.twigs ?? ctx, x1, x2, floorY, rng, colors.soil)
}

/**
 * Moss cushions alone along [x1, x2] at floorY (as the rim's moss
 * patches, tapered at their ends, laid end to end with MOSS_GAP_SHARE of
 * the rim's gaps between them), each `grow(x)` times as long and as high
 * at its start x — to lay over whatever stands on the ground line.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.x1 - Left world X
 * @param {number} opts.x2 - Right world X
 * @param {number} opts.floorY - Ground Y
 * @param {() => number} opts.rng - Random in [0, 1)
 * @param {{moss: string, mossLight: string}} opts.colors - CSS colours
 * @param {(x: number) => number} opts.grow - A cushion's size at an X (1: the rim's own)
 */
export function drawMossToCanvas(ctx, opts) {
  const { x1, x2, floorY, rng, colors, grow } = opts
  for (let x = x1; x < x2;) {
    const scale = grow(x)
    const len = (RIM_PATCH_MIN + rng() * RIM_PATCH_RANGE) * scale
    paintPatch(ctx, { floorY, rng, taper: true, scale }, x, Math.min(x2, x + len), colors.moss, colors.mossLight)
    x += len + rng() * RIM_PATCH_GAP_MAX * MOSS_GAP_SHARE
  }
}

/**
 * World bounds of a rim run.
 * @param {number} x1 - Left world X
 * @param {number} x2 - Right world X
 * @param {number} floorY - Walkable ground Y
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function groundRimBounds(x1, x2, floorY) {
  return { x1: x1 - RIM_BOUNDS_UP, y1: floorY - RIM_BOUNDS_UP, x2: x2 + RIM_BOUNDS_UP, y2: floorY + RIM_BOUNDS_DOWN }
}
//
// Dark band hugging the ground line; its lower edge waves and steps so the
// topsoil reads torn rather than ruled.
//
function paintSoilLip(ctx, x1, x2, floorY, rng, color) {
  const phase = rng() * Math.PI * 2
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x1, floorY - 1)
  ctx.lineTo(x2, floorY - 1)
  for (let x = x2; x >= x1; x -= RIM_STEP) {
    const wave = Math.sin(x * RIM_LIP_WAVE_A + phase) * RIM_LIP_WAVE_A_AMP + Math.sin(x * RIM_LIP_WAVE_B) * RIM_LIP_WAVE_B_AMP
    const depth = RIM_LIP_DEPTH_MIN + RIM_LIP_DEPTH_RANGE * (0.5 + wave / (2 * (RIM_LIP_WAVE_A_AMP + RIM_LIP_WAVE_B_AMP)))
    ctx.lineTo(x, floorY + depth + (rng() - 0.5) * RIM_LIP_JITTER)
  }
  ctx.closePath()
  ctx.fill()
}
function paintLumps(ctx, x1, x2, floorY, rng, color) {
  ctx.fillStyle = color
  for (let x = x1 + rng() * RIM_LUMP_SPACING_MIN; x < x2; x += RIM_LUMP_SPACING_MIN + rng() * RIM_LUMP_SPACING_RANGE) {
    const r = RIM_LUMP_R_MIN + rng() * RIM_LUMP_R_RANGE
    ctx.beginPath()
    ctx.arc(x, floorY + r * 0.3, r, Math.PI, 0)
    ctx.fill()
  }
}
//
// Alternating moss / dry-litter / bare runs, each a low wavy cushion on the
// line with lighter specks along its top.
//
function paintPatches(ctx, run) {
  const { x1, x2, colors, rng } = run
  let x = x1
  while (x < x2) {
    const len = RIM_PATCH_MIN + rng() * RIM_PATCH_RANGE
    const roll = rng()
    const kind = roll < RIM_PATCH_MOSS_CHANCE ? 'moss' : roll < RIM_PATCH_MOSS_CHANCE + RIM_PATCH_DRY_CHANCE ? 'dry' : null
    kind && paintPatch(ctx, run, x, Math.min(x2, x + len),
      kind === 'moss' ? colors.moss : colors.dry,
      kind === 'moss' ? colors.mossLight : colors.dryLight)
    x += len + rng() * RIM_PATCH_GAP_MAX
  }
}
//
// One cushion: its top arches up from the line (and, tapered, from its own
// foot RIM_PATCH_SINK px under it, its ragged edge calming toward the ends
// too, so both ends meet the foot in a point) — `run.scale` times as high
// (1 when not given).
//
function paintPatch(ctx, run, px1, px2, base, light) {
  const { floorY, rng, taper } = run
  const rise = (RIM_PATCH_RISE_MIN + rng() * RIM_PATCH_RISE_RANGE) * (run.scale ?? 1)
  const edge = taper ? RIM_PATCH_SINK : 0
  const w = px2 - px1
  const tops = []
  for (let x = px1; x <= px2; x += RIM_STEP) {
    const arch = Math.sin(Math.PI * (x - px1) / Math.max(1, w))
    tops.push({ x, y: floorY + edge - arch * (rise + edge) - rng() * RIM_PATCH_JITTER * (taper ? arch : 1) })
  }
  ctx.fillStyle = base
  ctx.beginPath()
  ctx.moveTo(px1, floorY + RIM_PATCH_SINK)
  tops.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.lineTo(px2, floorY + RIM_PATCH_SINK)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = light
  for (let i = 0; i < tops.length; i += Math.max(1, Math.round(RIM_SPECK_SPACING / RIM_STEP))) {
    rng() < RIM_SPECK_CHANCE && paintSpeck(ctx, tops[i].x, tops[i].y)
  }
}
//
// One light speck by a cushion's top spot (see the header): a lumpy blot,
// and now and then a smaller one by it.
//
function paintSpeck(ctx, x, y) {
  const cx = x + (spotNoise(x, y, 0) - HALF) * 2 * SPECK_SHIFT
  const cy = y + spotNoise(x, y, 1) * SPECK_DOWN
  const r = SPECK_R + spotNoise(x, y, 2) * SPECK_R_RANGE
  paintBlot(ctx, cx, cy, r, x, y)
  if (spotNoise(x, y, 3) >= SPECK_TWIN) return
  const a = spotNoise(x, y, 4) * TAU
  paintBlot(ctx, cx + Math.cos(a) * SPECK_TWIN_OFF, cy + Math.sin(a) * SPECK_TWIN_OFF, r * SPECK_TWIN_SIZE, y, x)
}
//
// A lumpy round blot `r` px across about (cx, cy): its SPECK_PTS points
// (drawn from the seed point sx, sy) joined by curves through their
// middles.
//
function paintBlot(ctx, cx, cy, r, sx, sy) {
  const turn = spotNoise(sx, sy, SPECK_PTS + 1) * TAU
  const pts = []
  for (let i = 0; i < SPECK_PTS; i++) {
    const a = turn + i * TAU / SPECK_PTS
    const out = r * (1 + (spotNoise(sx, sy, SPECK_PTS + 2 + i) - HALF) * 2 * SPECK_LUMP)
    pts.push([cx + Math.cos(a) * out, cy + Math.sin(a) * out])
  }
  const last = pts[SPECK_PTS - 1]
  ctx.beginPath()
  ctx.moveTo((last[0] + pts[0][0]) * HALF, (last[1] + pts[0][1]) * HALF)
  for (let i = 0; i < SPECK_PTS; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % SPECK_PTS]
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) * HALF, (p[1] + q[1]) * HALF)
  }
  ctx.fill()
}
//
// A number 0 … 1 fixed for a spot and a key (see SPOT_HASH).
//
function spotNoise(x, y, key) {
  const v = Math.sin(x * SPOT_HASH.x + y * SPOT_HASH.y + key * SPOT_HASH.k) * SPOT_HASH.scale
  return v - Math.floor(v)
}
function paintTwigs(ctx, x1, x2, floorY, rng, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = RIM_TWIG_PX
  ctx.lineCap = 'round'
  for (let x = x1 + rng() * RIM_TWIG_SPACING_MIN; x < x2; x += RIM_TWIG_SPACING_MIN + rng() * RIM_TWIG_SPACING_RANGE) {
    const len = RIM_TWIG_LEN_MIN + rng() * RIM_TWIG_LEN_RANGE
    const tilt = (rng() - 0.5) * 0.5
    ctx.beginPath()
    ctx.moveTo(x, floorY - 1)
    ctx.lineTo(x + Math.cos(tilt) * len, floorY - 1 + Math.sin(tilt) * len)
    ctx.stroke()
  }
}
