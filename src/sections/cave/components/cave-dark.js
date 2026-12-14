import * as Darkness from '../../../utils/darkness.js'
import * as NoMouse from '../../../utils/no-mouse.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Surface from '../utils/cave-surface.js'
//
// The dark under the tongue and in it (Layout.DARK), lit by what lives there
// (src/utils/darkness.js does the dark and its light):
// - its map: Layout.DARK's outline all dark (`feather` px soft) and round
//   the upper lake (its halo, `lake`: all of it within `full`, fading out
//   to `edge` — but for the lake itself and the soil it seeps through,
//   seen through the dark: LAKE_LIT; and none over the straight edge over
//   the tongue, `line`: haloAt), deepening from `deepFrom` to `deep`
//   (eased), the cave's soil blocking light;
// - every glowing aphid a little lamp APHID_REACH px round, APHID_POWER strong,
//   in its glow's muted turquoise, wavering APHID_FLICKER of that (its own
//   breath: its phase) — the hero gives none;
// - and the aphids' light carried far and soft: those of every GLOW_BIN px
//   wide stretch of the dark together a faint lamp GLOW_REACH px round
//   (GLOW_POWER an aphid), GLOW_LIFT px over their middle — their strip
//   lit, the dark round it the deeper the farther from them, up to the
//   ledges over them and on to the left (one wide lamp a stretch: as cheap
//   as a few more aphids);
// - the level's own lamps (cfg.lamps: the glowing mushrooms on the prong);
// - for trying it out (`?darklight=1` in the URL only; the game takes no
//   mouse otherwise): a light as an aphid's (TEST_REACH, TEST_POWER) going
//   to and fro along the corridor TEST_LIFT px over its floor between
//   TEST_FROM and TEST_TO at TEST_SPEED px/s, a click leaving another one
//   where it is, CLEAR_KEY taking those away again.
// The still things' shadows come in two groups (STILL_GROUP), each shown
// or hidden as one: the plants', the stones'.
//
export const STILL_GROUP = { PLANTS: Darkness.STILL_GROUP.FIRST, STONES: Darkness.STILL_GROUP.SECOND }
const APHID_REACH = 320
const APHID_POWER = 1.6
const APHID_FLICKER = 0.12
const GLOW_BIN = 160
const BINS = Math.ceil((Layout.DARK.x2 - Layout.DARK.x1) / GLOW_BIN) + 1
const GLOW_REACH = 900
const GLOW_POWER = 0.05
const GLOW_LIFT = 30
const HALF = 0.5
const TEST_REACH = 240
const TEST_POWER = 1.4
const TEST_FLICKER = 0.12
const TEST_LIFT = 40
const TEST_FROM = 380
const TEST_TO = 2860
const TEST_SPEED = 70
const CLEAR_KEY = 'k'
//
// The upper lake is seen in the dark: in its water (Layout.UPPER_LAKE)
// LAKE_LIT of the dark is gone — all of it —, easing over LAKE_SOFT px out
// of it to SEEP_LIT in the soil under and round it, where its water seeps
// down in channels — all of that soil down to SEEP_UNDER px under the
// ceiling's underside, so the edge its drops fall from is seen, and on
// as level SEEP_SIDE px out at the lake's left side (there the straight
// edge over the tongue meets it: Layout.DARK `line`); on its right the
// light's edge rounds up (edgeY: SEEP_CORNER, SEEP_TOP). It goes out
// slowly, over its last SEEP_FADE px: a long soft falloff, no line drawn
// round the light.
//
const LAKE_LIT = 1
const SEEP_LIT = 0.62
const LAKE_SOFT = 80
const SEEP_SIDE = 400
const SEEP_UNDER = 150
const SEEP_MOST = 400
const SEEP_CORNER = 530
const SEEP_TOP = -120
const SEEP_EVEN = 90
const SEEP_EASE = 80
const SEEP_EVEN_STEP = 30
const SEEP_FADE = 190
const EDGE_DX = 2
const LAKE_DEEPEST = Math.max(...Layout.UPPER_LAKE.bed.map(knot => knot[1]))
const edges = new Map()
const URL_FLAG = 'darklight'
const FLAG_ON = '1'
const FLOOR = Layout.PLATFORMS.find(p => p.id === 'passage')
const C = CAVE_CFG.dark
const D = Layout.DARK
//
// The straight edge over the tongue (Layout.DARK `line`): along it the
// dark is half there, softening off it either way just as the outline's
// own feathered edge does (Darkness.featherAt: no seam where the line
// takes over from the outline, LINE_EASE px either side of its start).
// Under it, from its start to its end, the halo's own depth of dark (no
// seam where the line ends); over it (carried on both ways) none of the lake's halo —
// but from the left end of the lake's light (SEEP_SIDE px out from the
// lake) on to the line's end the halo's own soft side comes back over it,
// eased in (the dim soil round the lake fades out to the left, no seam);
// past the line's end, where the edge under the lake is the dark's, the
// halo is kept whole up to the line (LINE_REACH: the feather's reach),
// untouched by the line close over that edge.
//
const LINE_A = D.line[0]
const LINE_B = D.line[1]
const LINE_DX = LINE_B[0] - LINE_A[0]
const LINE_DY = LINE_B[1] - LINE_A[1]
const LINE_LEN = Math.hypot(LINE_DX, LINE_DY)
const LINE_REACH = Darkness.featherReach(D)
const LINE_EASE = 40
const AREA = {
  id: 'cave0-corridor',
  x: D.x1,
  y: D.y1,
  w: D.x2 - D.x1,
  h: D.y2 - D.y1,
  outline: D.outline,
  feather: D.feather,
  featherIn: D.featherIn,
  coverAt: () => 1,
  halo: haloAt,
  depthAt: (x, y) => y > D.pastPool.y ? Math.max(ramp(D.deepFrom, D.deep, x), ramp(D.pastPool.x1, D.pastPool.x2, x)) : ramp(D.deepFrom, D.deep, x),
  solidAt: (x, y) => Surface.isSoil(x, y)
}

/**
 * The corridor's dark and its lights.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw layer (over the world, under the HUD)
 * @param {number} cfg.under - Draw layer of the bodies' shadows (right over the far walls)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => Array<{x: number, y: number, live: boolean, phase: number, lit: number}>} cfg.aphids - The glowing aphids (none while they are hidden); `lit`: how far its light has come up (0 … 1, a newcomer's)
 * @param {(out: Array<{x: number, y: number, r: number}>) => number} cfg.shades - Writes the bodies throwing shadows; how many
 * @param {Object} [cfg.stills] - The still things throwing shadows in their own shapes (Darkness' cfg.stills; groups: STILL_GROUP)
 * @param {Array<Object>} [cfg.lamps=[]] - The level's own lamps (Darkness.makeLight's cfg each)
 * @param {() => boolean} [cfg.isShown] - Whether the dark is there at all (the layers panel takes it away: nothing drawn, every spot lit)
 * @param {() => boolean} cfg.showEdge - Whether its edge is drawn over it now (laying it out: the layers panel's)
 * @returns {Object} Dark inst
 */
export function create(cfg) {
  const { k } = cfg
  const inst = {
    k,
    aphids: cfg.aphids,
    lit: [],
    pool: [],
    lamps: (cfg.lamps ?? []).map(lamp => Darkness.makeLight(lamp)),
    glows: [],
    bins: Array.from({ length: BINS }, () => ({ n: 0, x: 0, y: 0 })),
    test: null,
    testWay: 1,
    dropped: [],
    stopPress: null,
    isShown: cfg.isShown ?? null,
    dark: null
  }
  inst.dark = Darkness.create({
    k,
    z: cfg.z,
    under: cfg.under,
    area: AREA,
    look: { near: C.near, far: C.far, tint: C.tint, air: C.air, glow: C.glow },
    lights: () => lightsOf(inst),
    shades: cfg.shades,
    stills: cfg.stills,
    getView: cfg.getView,
    edge: C.edge,
    showEdge: cfg.showEdge,
    isShown: cfg.isShown
  })
  new URLSearchParams(window.location.search).get(URL_FLAG) === FLAG_ON && startTest(inst)
  return inst
}

/**
 * How lit a spot in the dark is now (see Darkness.lightAt).
 * @param {Object} inst - Dark inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {number} 0 … 1
 */
export function lightAt(inst, x, y) {
  return inst.isShown && !inst.isShown() ? 1 : Darkness.lightAt(inst.dark, x, y)
}

/**
 * The level gone: what it listened to let go of.
 * @param {Object} inst - Dark inst
 */
export function destroy(inst) {
  inst.stopPress?.()
  inst.stopPress = null
}
//
// The lights it keeps this frame: one for every glowing aphid (kept in a
// pool, one a slot), the one going along the corridor while trying it out.
//
function lightsOf(inst) {
  const lit = inst.lit
  lit.length = 0
  const aphids = inst.aphids()
  for (let i = 0; i < aphids.length; i++) aphids[i].live && lit.push(aphidLight(inst, lit.length, aphids[i]))
  glowsOf(inst, aphids)
  inst.lamps.forEach(lamp => lit.push(lamp))
  inst.test && lit.push(inst.test)
  return lit
}
//
// The aphids' far soft light (see GLOW_BIN): every stretch with aphids in
// it one lamp at their middle, as strong as they are many — each counted
// as far as its own light has come up (a newcomer's `lit`: it lights up,
// the dark round it does not jump back at once), and shared between the
// two stretches whose middles it lies between, the nearer the more (one
// crossing from a stretch into the next moved its whole light over in a
// frame: the dark and the shadows jumped, the aphid itself glowing on).
//
function glowsOf(inst, aphids) {
  const bins = inst.bins
  for (let i = 0; i < bins.length; i++) {
    bins[i].n = 0
    bins[i].x = 0
    bins[i].y = 0
  }
  for (let i = 0; i < aphids.length; i++) aphids[i].live && addToBin(bins, aphids[i])
  let n = 0
  for (let i = 0; i < bins.length; i++) bins[i].n > 0 && inst.lit.push(glowLight(inst, n++, bins[i]))
}
function addToBin(bins, aphid) {
  const at = (aphid.x - D.x1) / GLOW_BIN - HALF
  const key = Math.floor(at)
  const share = at - key
  addShare(bins, key, aphid, aphid.lit * (1 - share))
  addShare(bins, key + 1, aphid, aphid.lit * share)
}
function addShare(bins, key, aphid, weight) {
  if (weight <= 0) return
  const bin = bins[Math.max(0, Math.min(bins.length - 1, key))]
  bin.n += weight
  bin.x += aphid.x * weight
  bin.y += aphid.y * weight
}
function glowLight(inst, n, bin) {
  inst.glows[n] ??= Darkness.makeLight({ x: 0, y: 0, r: GLOW_REACH, power: 0, color: C.aphid })
  inst.glows[n].power = bin.n * GLOW_POWER
  return placed(inst.glows[n], bin.x / bin.n, bin.y / bin.n - GLOW_LIFT)
}
function aphidLight(inst, n, aphid) {
  inst.pool[n] ??= Darkness.makeLight({ x: 0, y: 0, r: APHID_REACH, power: APHID_POWER, color: C.aphid, flicker: APHID_FLICKER })
  inst.pool[n].seed = aphid.phase
  inst.pool[n].power = APHID_POWER * aphid.lit
  return placed(inst.pool[n], aphid.x, aphid.y)
}
function placed(light, x, y) {
  light.x = x
  light.y = y
  return light
}
//
// Trying it out (see the header): the light going along the corridor,
// the clicks and the key.
//
function startTest(inst) {
  inst.test = Darkness.makeLight({ x: TEST_FROM, y: 0, r: TEST_REACH, power: TEST_POWER, color: C.aphid, flicker: TEST_FLICKER })
  inst.stopPress = NoMouse.onMousePress(at => dropTest(inst, at))
  inst.k.onKeyPress(CLEAR_KEY, () => clearTest(inst))
  inst.k.onUpdate(() => moveTest(inst))
}
function moveTest(inst) {
  const light = inst.test
  light.x += inst.testWay * TEST_SPEED * inst.k.dt()
  light.x > TEST_TO && (inst.testWay = -1)
  light.x < TEST_FROM && (inst.testWay = 1)
  light.y = Layout.topAt(FLOOR, light.x) - TEST_LIFT
}
//
// A click (page px) leaves a light where it is in the world.
//
function dropTest(inst, at) {
  const k = inst.k
  const box = k.canvas.getBoundingClientRect()
  const world = k.toWorld(k.vec2((at.x - box.left) * k.width() / box.width, (at.y - box.top) * k.height() / box.height))
  const light = Darkness.makeLight({ x: world.x, y: world.y, r: TEST_REACH, power: TEST_POWER, color: C.aphid, flicker: TEST_FLICKER })
  inst.dropped.push(Darkness.addLight(inst.dark, light))
}
function clearTest(inst) {
  inst.dropped.forEach(light => Darkness.removeLight(inst.dark, light))
  inst.dropped.length = 0
}
//
// 0 at `from`, 1 at `to` (either way), eased between them.
//
//
// How much of the dark the upper lake's own glow takes away at a point
// (see LAKE_LIT): all of LAKE_LIT in its water, easing over LAKE_SOFT px
// out of it to the seeps' SEEP_LIT — which goes out over the last
// SEEP_FADE px before their light's edge (seepEdge; how far inside it the
// point lies is its height over the edge, less where the edge is steep).
//
function lakeLight(x, y) {
  const lake = Layout.UPPER_LAKE
  if (x < lake.x1 - SEEP_SIDE || x > lake.x2 + SEEP_CORNER || y > LAKE_DEEPEST + SEEP_MOST) return 0
  const edge = seepEdge(x)
  const steep = Math.hypot(1, edge.slope)
  const seep = SEEP_LIT * ramp(0, SEEP_FADE, (edge.y - y) / steep)
  const d = x >= lake.x1 && x <= lake.x2 && y <= Layout.upperBedAt(x) ? 0 : fromBed(lake.bed, x, y)
  return seep + (LAKE_LIT - seep) * (1 - ramp(0, LAKE_SOFT, d))
}
//
// The edge of the seeps' light at an X (kept per X): its Y and its slope
// there.
//
function seepEdge(x) {
  if (edges.has(x)) return edges.get(x)
  const edge = { y: edgeY(x), slope: (edgeY(x + EDGE_DX) - edgeY(x - EDGE_DX)) / (2 * EDGE_DX) }
  edges.set(x, edge)
  return edge
}
//
// That edge's Y: under the lake SEEP_UNDER px under the ceiling's underside
// (evened out, evenUnder: a smooth line — read no nearer the lake's ends
// than SEEP_EVEN px: by the world's wall the underside turns down into
// it; eased onto that last X over SEEP_EASE px, so the line bends no
// corner where it stops following), level on out to the left, and past
// the lake's right end — where the world's wall stands by it — round up
// to SEEP_TOP: a quarter of an ellipse SEEP_CORNER px wide, no corner in
// it.
//
function edgeY(x) {
  const lake = Layout.UPPER_LAKE
  const low = evenUnder(Math.max(lake.x1 + SEEP_EVEN, easedUnder(x, lake.x2 - SEEP_EVEN, SEEP_EASE))) + SEEP_UNDER
  const out = Math.max(0, x - lake.x2) / SEEP_CORNER
  return SEEP_TOP + (low - SEEP_TOP) * Math.sqrt(Math.max(0, 1 - out * out))
}
//
// x kept under `cap`, easing onto it over `soft` px either side of it.
//
function easedUnder(x, cap, soft) {
  if (x <= cap - soft) return x
  if (x >= cap + soft) return cap
  return cap - (cap + soft - x) * (cap + soft - x) / (4 * soft)
}
//
// The ceiling's underside at an X evened out over SEEP_EVEN px either way
// (read every SEEP_EVEN_STEP px).
//
function evenUnder(x) {
  let sum = 0
  let n = 0
  for (let dx = -SEEP_EVEN; dx <= SEEP_EVEN; dx += SEEP_EVEN_STEP) {
    sum += Layout.ceilingBottomAt(x + dx)
    n++
  }
  return sum / n
}
//
// The dark round the upper lake at a point (see Layout.DARK `lake`), under
// the straight edge over the tongue only (see LINE_REACH). Along the
// line, from its start (taking over from the outline over LINE_EASE px
// either side of it) to its end, the dark is half there on it, softening
// off over it as the outline's edge does and under it on to the halo's
// own depth of dark there (at least half): no other dark under the line
// than to either side of it.
//
function haloAt(x, y) {
  const lake = (1 - ramp(D.lake.full, D.lake.edge, Math.hypot(x - D.lake.x, y - D.lake.y))) * (1 - lakeLight(x, y))
  const under = lineDepth(x, y)
  const edge = Darkness.featherAt(D, under)
  const back = ramp(Layout.UPPER_LAKE.x1 - SEEP_SIDE, LINE_B[0], x) * Darkness.featherAt(D, under + LINE_REACH)
  const cut = lake * Math.max(edge, back)
  if (x > LINE_B[0]) return cut
  const line = under < 0 ? edge : HALF + (Math.max(lake, HALF) - HALF) * (edge * 2 - 1)
  return cut + (Math.max(line, cut) - cut) * ramp(LINE_A[0] - LINE_EASE, LINE_A[0] + LINE_EASE, x)
}
//
// How far under the straight edge over the tongue a point lies (px; over
// it under 0).
//
function lineDepth(x, y) {
  return ((y - LINE_A[1]) * LINE_DX - (x - LINE_A[0]) * LINE_DY) / LINE_LEN
}
//
// How far a point lies from the lake's bed (its knots' line).
//
function fromBed(bed, x, y) {
  let near = Infinity
  for (let i = 1; i < bed.length; i++) {
    const ax = bed[i - 1][0]
    const ay = bed[i - 1][1]
    const dx = bed[i][0] - ax
    const dy = bed[i][1] - ay
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    near = Math.min(near, Math.hypot(x - ax - dx * u, y - ay - dy * u))
  }
  return near
}
function ramp(from, to, x) {
  const u = Math.max(0, Math.min(1, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
