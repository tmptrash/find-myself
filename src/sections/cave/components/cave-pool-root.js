import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Growth from '../../../utils/root-growth.js'
import * as Path from '../../../utils/root-path.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as RootNet from '../../../utils/root-net.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Platform from '../utils/cave-platform.js'
import * as Sway from '../utils/cave-soft-sway.js'
import * as Surface from '../utils/cave-surface.js'
import * as StalkRoots from './cave-stalk-roots.js'
//
// A root of the stalk-eyes' put up out of the ground over a pool, or let
// down out of a ceiling, drops falling from its tip. The depths' red stalk-eye's over the red pool
// (Layout.POOL_ROOT) comes out of its own buried root that
// runs under the pool's bed (cave-stalk-roots.js), up through the soil of
// the right bank and on in the air, arching back over the water — no thicker
// than the root it comes out of, knotted, tapering to the tip the red drops gather on (`tip`:
// cave-drip.js). Rootlets hang from the arch (HANGING), a few short ones
// spread into the soil where it breaks out (ANCHOR). Painted in the eye's
// own inks (CAVE_CFG.redEye) as its other roots are (RootNet.THICK), a
// short stretch of that root round the fork painted with it, so both lie
// inside one outline. Only a picture: nothing of it is solid — the hero
// walks and jumps in front of it, and it gives way to him as the dry flowers
// do (cave-soft-sway.js): what stands in the air leans from where it comes
// out of the ground, what lies in the soil stays still; the tip goes with it.
// It dries with the eye (setDry): its dry
// copy, in the dry root inks, drawn over it as far as it has dried. Baked
// once per live k (film grain as on every bake), the two copies on one
// atlas. Those over the muddy waters (Layout.MUD_ROOTS) come off the
// brown root system itself and are its own kind, only thinner (BARK): grown and
// painted as its lines are (utils/root-growth.js: swelling and thinning, their
// bark in fibres, side roots off them), each in its own way (its `bark` over BARK, its `arms`: layArm), BARK.scale times as fine as the world; they never
// dry (one copy), and show in a burrow's hollow only as faintly as that system does. Those over the
// muddy rocks (Layout.ROCK_ROOTS) are the same turned over (`hangs`): down
// through the soil and out of the ceiling, hanging free to their tips, and
// they give way to the hero whose jump takes him up to them.
//
const PAD = 6
const ATLAS_GAP = 2
const SWAY_ROWS = 14
//
// Dry wood, it sways as a dry flower does: only as the hero goes by the
// place it comes out of the ground at (his feet no lower than UNDER px under
// it: on the pool's bed), not all the way under its arch. It takes GIVE of a
// flower's lean: its arch reaches far aside of its foot, and the same turn
// would throw its tip much wider than a flower's.
//
const UNDER = 140
const GIVE = 0.4
//
// How fast something light sets it going (px/s at its top), and every how many px a point of its line is kept.
//
const NUDGE = 14
const LINE_STEP = 6
//
// Its widths: FORK_W where it leaves the buried root (that one's own there
// at the most), GROUND_W where it comes out of the ground, TIP_W at its tip. KNOTS knuckles
// swell it in the air, each KNOT_W more of its width over KNOT_PX of it.
//
const FORK_W = 6
const GROUND_W = 5.5
const TIP_W = 2.4
const KNOTS = 5
const KNOT_W = 0.18
const KNOT_PX = 8
//
// The buried root's points this many either side of the fork painted with it.
//
const BURIED_AROUND = 4
//
// The rootlets hanging from the arch, drooping toward the water, and the
// ones it grips the soil with (RootNet.THICK's, shorter).
//
const HANGING = { ...RootNet.THICK.rootlets, every: [11, 52], long: [7, 46], turn: [0.35, 1.35], jag: 0.26, droop: 0.26, w: 0.46, forks: RootNet.THICK.rootlets.forks.slice(0, 2) }
const ANCHOR = { ...RootNet.THICK.rootlets, every: [12, 22], long: [14, 28], turn: [0.7, 1.3], droop: 0.12, forks: RootNet.THICK.rootlets.forks.slice(0, 1) }
//
// Px from the root's tip no rootlet hangs: the drop gathers there alone.
//
const TIP_CLEAR = 26
//
// Off a root painted by itself it starts CLEAR_SHARE of that one's width from
// its middle, on its body, and is FLARE.w px thicker there, FLARE.px px down to
// its own width: grown out of it, no gap between the two.
//
const CLEAR_SHARE = 0.3
const FLARE = { w: 2, px: 22 }
const ARM_W = 0.8
//
// Nowhere is it thicker than THINNER of the thinnest the buried root is within FORK_REACH px of the fork.
//
const THINNER = 0.85
const FORK_REACH = 90
const BARK = { scale: 2, w: [7, 6.5, 2.6], thick: 0.4, hanging: { from: 14, gap: 20, odds: [0, 0.2], reach: 0.5, droop: 0.5 }, anchor: { from: 6, gap: 26, odds: [0, 0.35], reach: 0.55 } }
//
// How far down under the ground it grips the soil (px): a long one is bare deeper.
//
const ANCHOR_DEEP = 120
const bakedFor = new WeakMap()
const INKS = { ...CAVE_CFG.creature, ...CAVE_CFG.soilRoot, neck: RootNet.NECK }

/**
 * The hanging root (baked on this k if it is not yet).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.spot - Which one: Layout.POOL_ROOT, one of Layout.MUD_ROOTS or of Layout.ROCK_ROOTS
 * @param {Array<{x: number, y: number, s: number, w: number}>} cfg.buried - The buried line it comes up out of
 * @param {boolean} [cfg.dries=false] - It is the red eye's, in its inks, and dries with it (setDry)
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether its stalk-eye is shown (the layers panel)
 * @returns {Object} Pool root inst; `tip`: the world point its drops gather on, as it is now
 */
export function create(cfg) {
  const { k } = cfg
  bakedFor.has(k) || bakedFor.set(k, new Map())
  const baked = bakedFor.get(k)
  baked.has(cfg.spot.key) || baked.set(cfg.spot.key, bakeRoot(k, cfg))
  const bake = baked.get(cfg.spot.key)
  const inst = {
    k,
    bake,
    tip: { ...bake.tip },
    sway: Sway.create({ tall: bake.hangs ? bake.y + bake.h - bake.foot.y : bake.foot.y - bake.y, give: GIVE, hangs: bake.hangs }),
    mesh: Sway.createMesh(k, cfg.spot.key, SWAY_ROWS),
    dry: 0,
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    draw: { sprite: cfg.spot.key, quad: null, pos: k.vec2(bake.x, bake.hangs ? bake.y : bake.foot.y), width: bake.w, height: bake.hangs ? bake.foot.y - bake.y : bake.y + bake.h - bake.foot.y, opacity: 1 },
    living: partsOf(k, bake, bake.living),
    dried: bake.dried && partsOf(k, bake, bake.dried)
  }
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Runs its sway on by a frame, its tip with it.
 * @param {Object} inst - Pool root inst
 * @param {Array<Object>} swayers - Who is about (Sway.onUpdate)
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, swayers, dt) {
  const { foot, tip, span } = inst.bake
  Sway.onUpdate(inst.sway, swayers, span, dt, inst.k.time())
  Sway.place(foot, tip.x - foot.x, tip.y - foot.y, Sway.turnAt(inst.sway, foot.y - tip.y), inst.tip)
}

/**
 * A point of it in the air as it sways now.
 * @param {Object} inst - Pool root inst
 * @param {number} i - Which of its line's points (0 … lineOf().length - 1: from the ground to its tip)
 * @param {{x: number, y: number}} out - Written: world point
 */
export function pointAt(inst, i, out) {
  const { foot, line } = inst.bake
  Sway.place(foot, line[i].x - foot.x, line[i].y - foot.y, Sway.turnAt(inst.sway, foot.y - line[i].y), out)
}

/**
 * What stands of it in the air, as it is at rest.
 * @param {Object} inst - Pool root inst
 * @returns {Array<{x: number, y: number, w: number}>} World points, how wide it is there
 */
export function lineOf(inst) {
  return inst.bake.line
}

/**
 * Something light came down on it, or sprang off: it gives a little.
 * @param {Object} inst - Pool root inst
 * @param {number} vx - How fast that went, across (px/s)
 */
export function nudge(inst, vx) {
  inst.sway.speed += Math.sign(vx) * NUDGE
}

/**
 * How far the root has dried (as far as its eye has withered).
 * @param {Object} inst - Pool root inst
 * @param {number} share - 0 … 1
 */
export function setDry(inst, share) {
  inst.dry = share
}

//
// The root in view (none while the stalk-eyes are hidden), its dry copy
// over it as far as it has dried.
//
function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  const view = inst.getView()
  const { bake } = inst
  if (bake.x > view.right || bake.x + bake.w < view.left || bake.y > view.bottom || bake.y + bake.h < view.top) return
  drawCopy(inst, inst.living, 1)
  inst.dried && inst.dry > 0 && drawCopy(inst, inst.dried, inst.dry)
}
//
// One copy of it: what lies in the soil as it is, what stands in the air
// swaying.
//
function drawCopy(inst, parts, opacity) {
  inst.draw.quad = parts.soil
  inst.draw.opacity = opacity
  inst.k.drawSprite(inst.draw)
  Sway.draw(inst.mesh, inst.sway, inst.bake.foot, parts.air, opacity)
}
//
// A copy cut at the ground it comes out of (`quad`: its place on the atlas):
// what is in the air, for its sway (Sway.draw), and what is in the soil.
//
function partsOf(k, bake, quad) {
  const up = bake.foot.y - bake.y
  const share = up / bake.h
  if (bake.hangs) {
    return {
      air: { quad: { ...quad, y: quad.y + quad.h * share, h: quad.h * (1 - share) }, x: bake.x - bake.foot.x, y: 0, w: bake.w, h: bake.h - up },
      soil: k.quad(quad.x, quad.y, quad.w, quad.h * share)
    }
  }
  return {
    air: { quad: { ...quad, h: quad.h * share }, x: bake.x - bake.foot.x, y: -up, w: bake.w, h: up },
    soil: k.quad(quad.x, quad.y + quad.h * share, quad.w, quad.h * (1 - share))
  }
}
//
// The root's lines and rootlets: from the buried root's point under the pool's
// bank up to the ground, on through the air to its tip, and, `isRed`, the
// stretch of the buried root round the fork (else it begins at that one's edge:
// that one is painted by itself, and would show there twice: layBark). One that
// `hangs` runs the other way: down to the ceiling's underside, and on down.
//
function layRoot(spot, buried, isRed) {
  const rng = createSeededRandom(spot.seed)
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const down = spot.hangs ? -1 : 1
  const groundAt = x => (spot.hangs ? Surface.slabEndAt(floor, x) : Platform.surfaceAt(floor, x))
  const ground = groundAt(spot.x)
  const at = nearestIndex(buried, spot.fork)
  const fork = buried[at]
  const under = RootNet.growLine(rng, [[fork.x, fork.y], ...spot.under.map(([dx, deep]) => [spot.x + dx, ground + deep * down]), [spot.x, ground]], anywhere)
  const bark = { ...BARK, ...spot.bark }
  const [forkW, groundW, tipW] = isRed ? [FORK_W, GROUND_W, TIP_W] : bark.w
  RootNet.widen(under, Math.min(forkW, fork.w), groundW)
  const air = RootNet.growLine(rng, [[spot.x, ground], ...spot.arch.map(([dx, out]) => [spot.x + dx, ground - out * down])], anywhere)
  RootNet.widen(air, groundW, tipW)
  const foot = { x: spot.x, y: Math.round(ground) }
  const isSoil = (x, y) => (y - groundAt(x)) * down > 0
  if (!isRed) {
    const arms = (spot.arms ?? []).map(arm => layArm(rng, air, arm.pts.map(([dx, out]) => [spot.x + dx, ground - out * down]), spot.arch[arm.at], foot, tipW))
    const most = THINNER * Math.min(...buried.filter(p => Math.abs(p.s - fork.s) <= FORK_REACH).map(p => p.w))
    return { ...layBark(rng, { under, air, arms }, fork, isSoil, bark, most), air, foot }
  }
  knot(rng, air)
  const length = air[air.length - 1].s
  const hanging = RootNet.sproutAll(rng, [air.filter(p => p.s < length - TIP_CLEAR)], HANGING.every[0], anywhere, HANGING)
  const anchor = RootNet.sproutAll(rng, [under.filter(p => under[under.length - 1].s - p.s < ANCHOR_DEEP)], 0, isSoil, ANCHOR)
  return { lines: [buried.slice(Math.max(0, at - BURIED_AROUND), at + BURIED_AROUND + 1), under, air], rootlets: [...hanging, ...anchor], air, foot }
}
//
// The same of one of the brown system's own kind (see BARK): one line from
// that one's edge to its tip, its lit top come in as it leaves it, side roots
// in the air drooping, a few in the soil by the ground; no thicker than `most` anywhere.
//
function layBark(rng, { under, air, arms }, fork, isSoil, bark, most) {
  const deep = under[under.length - 1].s
  Growth.thicken(rng, under, bark.thick, FLARE.px)
  Growth.thicken(rng, air, bark.thick)
  const taken = Path.crowd()
  const long = air[air.length - 1].s
  const hanging = Growth.sprout(rng, air.filter(p => p.s < long - TIP_CLEAR), anywhere, bark.hanging, taken)
  const anchor = Growth.sprout(rng, sinceStart(under.filter(p => deep - p.s < ANCHOR_DEEP)), isSoil, bark.anchor, taken)
  slim([under, air, ...arms, ...hanging, ...anchor], most)
  const buried = flared(clearOf(under, fork.w * CLEAR_SHARE))
  const from = buried[0].s
  buried.forEach(p => (p.lit = Math.min(1, (p.s - from) / FLARE.px)))
  return { lines: [[...buried, ...air.slice(1).map(p => ({ ...p, s: p.s + deep }))], ...arms], rootlets: [...hanging, ...anchor] }
}
//
// Lines thinned alike till the thickest place of them is `most` px.
//
function slim(lines, most) {
  const share = Math.min(1, most / Math.max(...lines.flat().map(p => p.w)))
  lines.forEach(line => line.forEach(p => (p.w *= share)))
}
//
// An arm of it: out of its arch by the point `from` of that (off its foot), through `pts`, thinner than it there.
//
function layArm(rng, air, pts, [dx, out], foot, tipW) {
  const start = air[nearestIndex(air, { x: foot.x + dx, y: foot.y - out })]
  const line = RootNet.growLine(rng, [[start.x, start.y], ...pts], anywhere)
  RootNet.widen(line, start.w * ARM_W, tipW)
  Growth.thicken(rng, line, BARK.thick, FLARE.px)
  return line
}
//
// The points of a stretch of a line measured from where it starts.
//
function sinceStart(pts) {
  return pts.map(p => ({ ...p, s: p.s - pts[0].s }))
}
//
// A line without what of it lies within `r` px of its start.
//
function clearOf(pts, r) {
  return pts.filter(p => p.s >= r)
}
//
// A line thickened toward its start (see FLARE).
//
function flared(pts) {
  const from = pts[0].s
  return pts.map(p => ({ ...p, w: p.w + FLARE.w * Math.max(0, 1 - (p.s - from) / FLARE.px) ** 2 }))
}
//
// Knuckles along a line: KNOTS places swollen by KNOT_W of its width there,
// each KNOT_PX long.
//
function knot(rng, pts) {
  const long = pts[pts.length - 1].s
  for (let i = 0; i < KNOTS; i++) {
    const at = long * (i + rng()) / (KNOTS + 1)
    pts.forEach(p => (p.w *= 1 + KNOT_W * Math.max(0, 1 - Math.abs(p.s - at) / KNOT_PX)))
  }
}
//
// The open air takes a root as the soil does: nothing stops its growth or
// its hanging rootlets.
//
function anywhere() {
  return true
}
//
// The index of a line's point nearest a world point (`y` left out: nearest
// its X).
//
function nearestIndex(pts, { x, y }) {
  const away = p => Math.hypot(p.x - x, y === undefined ? 0 : p.y - y)
  return pts.reduce((best, p, i) => (away(p) < away(pts[best]) ? i : best), 0)
}
//
// The bake on this k: the living copy and, for one that dries, the dry one
// beside it, grained, loaded.
//
function bakeRoot(k, { spot, buried, dries }) {
  const root = layRoot(spot, buried, dries)
  const box = RootNet.boxOf([...root.lines, ...root.rootlets], PAD)
  const w = box.x2 - box.x1
  const h = box.y2 - box.y1
  const fine = dries ? 1 : BARK.scale
  const atlas = document.createElement('canvas')
  atlas.width = (dries ? w * 2 + ATLAS_GAP * 3 : w + ATLAS_GAP * 2) * fine
  atlas.height = (h + ATLAS_GAP * 2) * fine
  const ctx = atlas.getContext('2d')
  ctx.scale(fine, fine)
  const copies = [ATLAS_GAP, w + ATLAS_GAP * 2]
  dries ? paintCopy(ctx, root, box, copies[0], CAVE_CFG.redEye) : paintBark(ctx, root, box, copies[0])
  dries && paintCopy(ctx, root, box, copies[1], StalkRoots.dryInks())
  applyForestFilmGrainToCanvas(atlas, spot.seed)
  k.loadSprite(spot.key, atlas, { singular: true, filter: 'linear' })
  const quad = ox => ({ x: ox * fine / atlas.width, y: ATLAS_GAP * fine / atlas.height, w: w * fine / atlas.width, h: h * fine / atlas.height })
  const bake = { x: box.x1, y: box.y1, w, h, living: quad(copies[0]), dried: dries ? quad(copies[1]) : null, foot: root.foot, tip: tipOf(root.air), line: thinned(root.air), span: spot.hangs ? hangSpanOf(root) : spanOf(root), hangs: Boolean(spot.hangs) }
  BakeCache.freeCanvas(atlas)
  return bake
}
//
// A line's points LINE_STEP px apart, its last one kept.
//
function thinned(pts) {
  let s = -LINE_STEP
  return pts.filter((p, i) => (p.s - s >= LINE_STEP || i === pts.length - 1) && ((s = p.s), true)).map(({ x, y, w }) => ({ x, y, w }))
}
//
// The end of the root in the air.
//
function tipOf(air) {
  const { x, y } = air[air.length - 1]
  return { x, y }
}
//
// Where the hero's feet are as he brushes the root: where it comes out of
// the ground, from the pool's bed up to its top.
//
function spanOf({ air, foot }) {
  return { x1: foot.x, x2: foot.x, y1: Math.min(...air.map(p => p.y)), y2: foot.y + UNDER }
}
//
// The same of one that hangs: any of him by it, from the ceiling to its tip.
//
function hangSpanOf({ air, foot }) {
  const xs = air.map(p => p.x)
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: foot.y, y2: Math.max(...air.map(p => p.y)) }
}
//
// One copy of the red eye's root in its inks, laid on the atlas at `ox`.
//
function paintCopy(ctx, root, box, ox, inks) {
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  RootNet.paint(canvas.getContext('2d'), { lines: root.lines, roots: [], rootlets: root.rootlets }, inks, box.x1, box.y1, RootNet.THICK.look)
  ctx.drawImage(canvas, ox, ATLAS_GAP)
  BakeCache.freeCanvas(canvas)
}
//
// One of the brown system's kind (see BARK), laid there: the burrows it crosses
// lie in front of it.
//
function paintBark(ctx, root, box, ox) {
  const w = box.x2 - box.x1
  const h = box.y2 - box.y1
  const canvas = document.createElement('canvas')
  canvas.width = w * BARK.scale
  canvas.height = h * BARK.scale
  const own = canvas.getContext('2d')
  own.scale(BARK.scale, BARK.scale)
  Growth.paint(own, { limbs: root.rootlets, lines: root.lines, necks: [] }, INKS, box.x1, box.y1)
  own.translate(-box.x1, -box.y1)
  Burrow.cutBores(own, box, StalkRoots.BORE_SHOW)
  ctx.drawImage(canvas, ox, ATLAS_GAP, w, h)
  BakeCache.freeCanvas(canvas)
}
