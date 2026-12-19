import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as RootNet from '../../../utils/root-net.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as StalkRoots from './cave-stalk-roots.js'
//
// The root the depths' red stalk-eye puts up out of the ground over the
// red pool (Layout.POOL_ROOT): out of the buried branch of its roots that
// runs under the pool's bed (cave-stalk-roots.js), up through the soil of
// the right bank and on in the air, arching back over the water — thick at
// the ground, knotted, tapering to the tip the red drops gather on (`tip`:
// cave-drip.js). Rootlets hang from the arch (HANGING), a few short ones
// spread into the soil where it breaks out (ANCHOR). Painted in the eye's
// own inks (CAVE_CFG.redEye) as its other roots are (RootNet.THICK), a
// short stretch of the branch round the fork painted with it, so both lie
// inside one outline. Only a picture: nothing of it is solid — the hero
// walks and jumps in front of it. It dries with the eye (setDry): its dry
// copy, in the dry root inks, drawn over it as far as it has dried. Baked
// once per live k (film grain as on every bake), the two copies on one
// atlas.
//
const SPRITE = 'cave0-pool-root'
const PAD = 6
const ATLAS_GAP = 2
const GRAIN_SEED = 9562
const SEED = 9573
//
// Its widths: FORK_W where it leaves the buried branch, GROUND_W where it
// comes out of the ground (the thickest), TIP_W at its tip. KNOTS knuckles
// swell it in the air, each KNOT_W more of its width over KNOT_PX of it.
//
const FORK_W = 6
const GROUND_W = 11
const TIP_W = 3
const KNOTS = 5
const KNOT_W = 0.45
const KNOT_PX = 8
//
// The branch's points this many either side of the fork painted with it.
//
const BRANCH_AROUND = 4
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
const bakedFor = new WeakMap()

/**
 * The hanging root (baked on this k if it is not yet).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.root - The depths' stalk-eye's roots inst (StalkRoots.create): its buried branch is what the root comes up out of
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether its stalk-eye is shown (the layers panel)
 * @returns {Object} Pool root inst; `tip`: the world point its drops gather on
 */
export function create(cfg) {
  const { k } = cfg
  const bake = bakedFor.get(k) ?? bakeRoot(k, StalkRoots.branchOf(cfg.root))
  const inst = {
    k,
    bake,
    tip: bake.tip,
    dry: 0,
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    draw: { sprite: SPRITE, quad: null, pos: k.vec2(bake.x, bake.y), width: bake.w, height: bake.h, opacity: 1 },
    living: k.quad(bake.living.x, bake.living.y, bake.living.w, bake.living.h),
    dried: k.quad(bake.dried.x, bake.dried.y, bake.dried.w, bake.dried.h)
  }
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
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
  const { bake, draw } = inst
  if (bake.x > view.right || bake.x + bake.w < view.left || bake.y > view.bottom || bake.y + bake.h < view.top) return
  draw.quad = inst.living
  draw.opacity = 1
  inst.k.drawSprite(draw)
  if (inst.dry <= 0) return
  draw.quad = inst.dried
  draw.opacity = inst.dry
  inst.k.drawSprite(draw)
}
//
// The root's lines and rootlets: from the branch's point under the pool's
// right bank up to the ground, on through the air to its tip, and the
// stretch of the branch round the fork.
//
function layRoot(branch) {
  const rng = createSeededRandom(SEED)
  const spot = Layout.POOL_ROOT
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.GLOW_POOL.on)
  const ground = Platform.surfaceAt(floor, spot.x)
  const at = nearestIndex(branch, spot.fork)
  const fork = branch[at]
  const under = RootNet.growLine(rng, [[fork.x, fork.y], ...spot.under.map(([dx, down]) => [spot.x + dx, ground + down]), [spot.x, ground]], anywhere)
  RootNet.widen(under, FORK_W, GROUND_W)
  const air = RootNet.growLine(rng, [[spot.x, ground], ...spot.arch.map(([dx, up]) => [spot.x + dx, ground - up])], anywhere)
  RootNet.widen(air, GROUND_W, TIP_W)
  knot(rng, air)
  const length = air[air.length - 1].s
  const hanging = RootNet.sproutAll(rng, [air.filter(p => p.s < length - TIP_CLEAR)], HANGING.every[0], anywhere, HANGING)
  const anchor = RootNet.sproutAll(rng, [under], 0, (x, y) => y > Platform.surfaceAt(floor, x), ANCHOR)
  const lines = [branch.slice(Math.max(0, at - BRANCH_AROUND), at + BRANCH_AROUND + 1), under, air]
  return { lines, rootlets: [...hanging, ...anchor], tip: air[air.length - 1] }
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
// The index of a line's point nearest a world X.
//
function nearestIndex(pts, x) {
  return pts.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(pts[best].x - x) ? i : best), 0)
}
//
// The bake on this k: the living copy and the dry one side by side,
// grained, loaded.
//
function bakeRoot(k, branch) {
  const root = layRoot(branch)
  const box = RootNet.boxOf([...root.lines, ...root.rootlets], PAD)
  const w = box.x2 - box.x1
  const h = box.y2 - box.y1
  const atlas = document.createElement('canvas')
  atlas.width = w * 2 + ATLAS_GAP * 3
  atlas.height = h + ATLAS_GAP * 2
  const ctx = atlas.getContext('2d')
  const copies = [ATLAS_GAP, w + ATLAS_GAP * 2]
  paintCopy(ctx, root, box, copies[0], CAVE_CFG.redEye)
  paintCopy(ctx, root, box, copies[1], StalkRoots.dryInks())
  applyForestFilmGrainToCanvas(atlas, GRAIN_SEED)
  k.loadSprite(SPRITE, atlas, { singular: true, filter: 'linear' })
  const quad = ox => ({ x: ox / atlas.width, y: ATLAS_GAP / atlas.height, w: w / atlas.width, h: h / atlas.height })
  const bake = { x: box.x1, y: box.y1, w, h, living: quad(copies[0]), dried: quad(copies[1]), tip: { x: root.tip.x, y: root.tip.y } }
  bakedFor.set(k, bake)
  return bake
}
//
// One copy of the root in its inks, laid on the atlas at `ox`.
//
function paintCopy(ctx, root, box, ox, inks) {
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const cctx = canvas.getContext('2d')
  RootNet.paint(cctx, { lines: root.lines, roots: [], rootlets: root.rootlets }, inks, box.x1, box.y1, RootNet.THICK.look)
  ctx.drawImage(canvas, ox, ATLAS_GAP)
  canvas.width = 0
  canvas.height = 0
}
