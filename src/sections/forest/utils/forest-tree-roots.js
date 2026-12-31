import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { FOREST_PAL } from './forest-palette.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootBark from '../../../utils/root-bark.js'
import * as RootNet from '../../../utils/root-net.js'
import * as Growth from '../../../utils/root-growth.js'
import * as Path from '../../../utils/root-path.js'
//
// The roots of the forest's trees and its stumps, drawn by code as the
// cave's stalk-eyes' are (utils/root-growth.js: how they wander, swell, fork
// off three orders of side roots) and then clad in the bark of the tree's own
// picture (utils/root-bark.js). A tree has a few main
// roots, side by side the whole width of its trunk at the ground line: each
// is the trunk itself going on into the ground and thins to TIP px along its
// way.
//
// Everything is laid in the level's px from the trunk's foot (x right, y
// down). A main root leaves the ground `at` px off the foot's middle, `w` px
// thick, and grows through the points of `way`; `deep` is as far down as any
// of the tree's roots goes, `faint` how many faint ones are lost in the soil
// round it (none by the stalk-eyes, whose own roots keep clear of a tree's).
// `left` and `right`: they keep between those. A caller may close boxes to them (`shut`: a
// lake, the open cave) and give the room there is on the right (`right`):
// the main roots going that way are then drawn in to it. A bomb tree's main
// roots together are a little narrower than its trunk; the wide one's go
// left and into the lip of the cave it stands by.
//
export const TREE = { LEFT: 'left', SHORE: 'shore', STUMP: 'stump', RIGHT_STUMP: 'rightStump', BOMB_SLIM: 'bombSlim', BOMB_WIDE: 'bombWide' }
const TREES = {
  [TREE.LEFT]: {
    seed: 8103,
    deep: 262,
    faint: 6,
    mains: [
      { at: -22, w: 13, way: [[-62, 30], [-118, 58], [-176, 104]] },
      { at: -13, w: 20, way: [[-48, 76], [-122, 122], [-214, 158], [-300, 188]] },
      { at: 0, w: 21, way: [[-14, 88], [-58, 162], [-120, 238]] },
      { at: 10, w: 19, way: [[24, 86], [18, 168], [52, 250]] },
      { at: 21, w: 15, way: [[54, 58], [76, 140], [84, 206], [112, 254]] }
    ]
  },
  [TREE.SHORE]: {
    seed: 8111,
    deep: 206,
    right: 134,
    mains: [
      { at: -27, w: 17, way: [[-74, 38], [-138, 60], [-216, 92]] },
      { at: -15, w: 21, way: [[-52, 82], [-108, 134], [-186, 172]] },
      { at: 0, w: 23, way: [[-8, 78], [18, 136], [-16, 198]] },
      { at: 14, w: 20, way: [[38, 74], [62, 132], [92, 190]] },
      { at: 27, w: 16, way: [[62, 40], [98, 74], [128, 122]] }
    ]
  },
  [TREE.STUMP]: {
    seed: 8123,
    deep: 330,
    faint: 5,
    mains: [
      { at: -24, w: 17, way: [[-62, 44], [-88, 112], [-86, 200], [-132, 276]] },
      { at: 0, w: 27, way: [[8, 70], [-12, 150], [12, 226], [-34, 318]] },
      { at: 23, w: 18, way: [[66, 42], [112, 104], [128, 190], [196, 262]] }
    ]
  },
  [TREE.RIGHT_STUMP]: {
    seed: 8139,
    deep: 272,
    left: -156,
    right: 96,
    faint: 3,
    mains: [
      { at: -25, w: 14, way: [[-56, 26], [-98, 48], [-148, 84]] },
      { at: -11, w: 19, way: [[-26, 60], [-70, 106], [-62, 164], [-106, 220]] },
      { at: 7, w: 21, way: [[8, 56], [-14, 118], [10, 184], [-18, 262]] },
      { at: 25, w: 13, way: [[42, 20], [60, 28], [68, 44]] }
    ]
  },
  [TREE.BOMB_SLIM]: {
    seed: 8149,
    deep: 146,
    left: -92,
    mains: [
      { at: -8, w: 8, way: [[-22, 34], [-52, 62], [-80, 96]] },
      { at: 0, w: 11, way: [[-9, 54], [6, 92], [-22, 138]] },
      { at: 8, w: 8, way: [[20, 40], [60, 66], [106, 98]] }
    ]
  },
  [TREE.BOMB_WIDE]: {
    seed: 8161,
    deep: 146,
    left: -110,
    mains: [
      { at: -14, w: 9, way: [[-28, 24], [-64, 34], [-104, 52]] },
      { at: -5, w: 12, way: [[-14, 26], [-56, 44], [-80, 84], [-92, 138]] },
      { at: 5, w: 11, way: [[4, 20], [-16, 34], [-56, 52], [-70, 98]] },
      { at: 14, w: 8, way: [[24, 16], [44, 21], [62, 20]] }
    ]
  }
}
//
// How a tree's roots grow: a main root wanders SWAY px aside (slow and quick
// waves), swells and thins by THICK, narrows by the power TAPER of the way
// left; LIMBS lays its side roots, TWIGS the small ones filling in between, on
// it and on its big side roots. The bark lies on them BARK_SEEN strong: part
// the trunk's, part a stalk-eye's root (Growth.paint). None but a main root's first FREE px comes nearer the ground
// line than TOP px.
//
const TOP_IN = 3
const DIP = 12
const TIP = 1.2
const TAPER = 0.95
const SWAY = [16, 9]
const THICK = 0.3
const LIMBS = { from: 26, gap: 12, odds: [0.32, 0.42], reach: 0.55 }
const TWIGS = { from: 14, gap: 12, odds: [0, 0.3], reach: 0.5 }
const BARK_SEEN = 0.38
const TOP = 9
const FREE = 30
const PAD = 5
const LEAST_PTS = 6
const GRAIN_SEED = 8171
const SPRITE_PREFIX = 'forest0-tree-roots'
const bakedByK = new WeakMap()

/**
 * Bakes a tree's roots (once per live k and `id`), graded and grained like
 * the forest's other baked material.
 * @param {Object} k - Kaplay instance
 * @param {Object} cfg
 * @param {string} cfg.id - Whose roots they are (one sprite each)
 * @param {string} cfg.tree - Which tree's (TREE)
 * @param {{img: CanvasImageSource, rect: Object}} cfg.bark - The tree's picture and a stretch of its trunk on it (RootBark.take)
 * @param {{x: number, y: number}} cfg.foot - World point where the trunk meets the ground
 * @param {Array<{x1: number, y1: number, x2: number, y2: number}>} [cfg.shut] - World boxes no root comes into
 * @param {number} [cfg.right] - World X they stay left of
 * @returns {{sprite: string, x: number, y: number, w: number, h: number}} The sprite and its world top-left
 */
export function bake(k, cfg) {
  const { id, tree, foot } = cfg
  const cached = madeOn(k, id)
  if (cached) return cached
  const net = grow(tree, foot, cfg, 1)
  const box = RootNet.boxOf([...net.mains, ...net.limbs, ...net.faint], PAD)
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 + TOP_IN
  paintNet(canvas.getContext('2d'), net, tree, cfg.bark, box.x1)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, GRAIN_SEED + TREES[tree].seed)
  const sprite = `${SPRITE_PREFIX}-${id}`
  k.loadSprite(sprite, canvas)
  const out = { sprite, x: Math.round(foot.x + box.x1), y: Math.round(foot.y - TOP_IN), w: canvas.width, h: canvas.height }
  bakedByK.has(k) || bakedByK.set(k, new Map())
  bakedByK.get(k).set(id, out)
  return out
}

/**
 * The roots this engine has already baked, or none: a level entered again has given back the pictures their bark is cut from.
 * @param {Object} k - Kaplay instance
 * @param {string} id - Whose roots they are
 * @returns {Object|undefined} Result of bake
 */
export function madeOn(k, id) {
  return bakedByK.get(k)?.get(id)
}

/**
 * Paints a tree's roots on a canvas at the level's size times a scale, not
 * graded (the menu's backdrop grains its whole picture at once).
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {string} tree - Which tree's (TREE)
 * @param {{img: CanvasImageSource, rect: Object}} bark - As bake's
 * @param {{x: number, y: number}} foot - Where the trunk meets the ground (canvas px)
 * @param {number} scale - Size over the level's
 * @param {{shut?: Array<Object>, right?: number}} [room] - As bake's, in canvas px
 */
export function paint(ctx, tree, bark, foot, scale, room = {}) {
  const net = grow(tree, foot, room, scale)
  const box = RootNet.boxOf([...net.mains, ...net.limbs, ...net.faint], PAD)
  const own = document.createElement('canvas')
  own.width = Math.ceil((box.x2 - box.x1) * scale)
  own.height = Math.ceil((box.y2 + TOP_IN) * scale)
  const octx = own.getContext('2d')
  octx.scale(scale, scale)
  paintNet(octx, net, tree, bark, box.x1)
  ctx.drawImage(own, foot.x + box.x1 * scale, foot.y - TOP_IN * scale)
  own.width = 0
  own.height = 0
}
//
// A tree's roots laid out round its foot, seeded: the same every time.
//
function grow(tree, foot, { shut = [], right = Infinity }, scale) {
  const spec = TREES[tree]
  const rng = createSeededRandom(spec.seed)
  const boxes = shut.map(box => ({ x1: (box.x1 - foot.x) / scale, y1: (box.y1 - foot.y) / scale, x2: (box.x2 - foot.x) / scale, y2: (box.y2 - foot.y) / scale }))
  const room = Math.min(spec.right ?? Infinity, (right - foot.x) / scale)
  const soil = (x, y) => y >= TOP && y <= spec.deep && x >= (spec.left ?? -Infinity) && x <= room && !boxes.some(box => x > box.x1 && x < box.x2 && y > box.y1 && y < box.y2)
  const taken = Path.crowd()
  const mains = spec.mains.map(main => growMain(rng, main, soil, room)).filter(pts => pts.length >= LEAST_PTS)
  mains.forEach(pts => Path.take(taken, pts))
  const limbs = mains.flatMap(pts => Growth.sprout(rng, pts, soil, LIMBS, taken))
  const big = limbs.filter(pts => pts.order === 1)
  limbs.push(...[...mains, ...big].flatMap(pts => Growth.sprout(rng, pts, soil, TWIGS, taken)))
  return { mains, limbs, faint: spec.faint ? Growth.faint(rng, mains, soil, spec.faint, taken) : [] }
}
//
// One main root: out of the trunk straight down, on through its points, cut
// where it would leave its soil, thinning along what is left.
//
function growMain(rng, { at, w, way }, soil, room) {
  const farthest = Math.max(...way.map(([x]) => x))
  const drawnIn = farthest > room ? Math.max(0, room) / farthest : 1
  const open = (x, y) => (y < FREE && Math.abs(x - at) < FREE) || soil(x, y)
  const knots = [[at, -TOP_IN], [at, DIP], ...way.map(([x, y]) => [x > 0 ? x * drawnIn : x, y])]
  const pts = RootNet.growLine(rng, knots, open)
  Growth.meander(rng, pts, open, SWAY)
  const out = pts.findIndex(p => p.y > 0 && !open(p.x, p.y))
  out >= 0 && pts.splice(out)
  if (pts.length < LEAST_PTS) return pts
  const long = pts[pts.length - 1].s
  pts.forEach(p => { p.w = TIP + (w - TIP) * Math.pow(1 - p.s / long, TAPER) })
  Growth.thicken(rng, pts, THICK, FREE)
  return pts
}
//
// The roots painted in the bark's inks, then the bark itself on them, the
// least first; their tops flat again, where the trunk stands on them.
//
function paintNet(ctx, net, tree, { img, rect }, x1) {
  const inks = inksOf(tree)
  Growth.paint(ctx, { faint: net.faint, limbs: net.limbs, lines: net.mains, necks: [] }, inks, x1, -TOP_IN)
  const skins = RootBark.take(img, rect, inks.rootContour)
  const limbs = [...net.limbs].sort((a, b) => b.order - a.order)
  RootBark.lay(ctx, [...limbs, ...net.mains], skins, x1, -TOP_IN, BARK_SEEN)
  RootBark.release(skins)
}
//
// The roots' inks: the bark of the tree over them.
//
function inksOf(tree) {
  const inks = FOREST_PAL.forestTreeRoots
  if (tree === TREE.RIGHT_STUMP) return { soil: inks.soil, ...inks.walnutBark }
  const pale = tree === TREE.BOMB_SLIM || tree === TREE.BOMB_WIDE
  return { soil: inks.soil, ...(pale ? inks.paleBark : inks.redBark) }
}
