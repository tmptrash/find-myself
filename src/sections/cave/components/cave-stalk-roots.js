import { parseHex } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as RootNet from '../../../utils/root-net.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Growth from '../utils/cave-root-growth.js'
import * as Path from '../utils/cave-root-path.js'
import { dryTone, DRY_MIX } from '../utils/cave-creature-paint.js'
import * as Layout from '../utils/cave-layout.js'
import * as Scene from '../utils/cave-scene.js'
import * as Surface from '../utils/cave-surface.js'
//
// The stalk-eyes' roots in the soil — one living thing (utils/root-net.js:
// how its lines roam, round off, sweep into one another and are painted):
// a line (NET) through the lake hall's slab (its `hall` line: from under
// the tongue's root, under the lake, along to the cave's left wall and
// down it — past the shaft into the depths — round into the depths'
// floor; knots no farther apart down the wall than its narrow soil lets
// a line roam: it runs down it, never tangled), running on into the line
// under that floor (its `depths` line: on under the glowing pool, the
// passage and the stakes' hall, deep under their floors, into the slab's
// mass at the world's right end and up it to TRUNK_X), and that on into
// the trunk — down on out of the world's bottom there as one thick root.
// The depths' stalk-eye's own root goes down the pit's pocket under it
// (create `via`) into the depths' line, which runs on under the whole of
// the painted pit (its knots there no farther apart than a line roams,
// RootNet's ROAM_STEP: it never wanders up into the pit) — the root the woodlice gnaw there (painted, bitten and
// dried by cave-pit-roots.js: paintOwn) — and a root of its own branches
// off it to lie under the red pool's bed (create `branchTo`: BRANCH). Its roots
// are red as it is (create `inks`: CAVE_CFG.redEye), going over into the
// root system's brown where its root runs into the depths' line (TINT). The corridor's own line (`corridor`: under its floor) runs into the line under the chamber (`passage`: from
// JOIN_X on in the slab between the chamber's floor and the depths'
// ceiling, down the same mass to the trunk). Each stalk-eye's own root sweeps round into the trunk's
// line under it (lineFor: the corridor's left of JOIN_X, the chamber's
// right of it) — its one long root (layEye): out of its foot straight
// down, round by degrees and into the line the way that runs — no side
// roots spread out of its foot. Where a line runs out of another or into
// it, it runs along it there (Path.leave, Path.enter): roots fork and meet
// at sharp angles, never square.
// Every line keeps
// SOIL_PAD px of soil over and under it as it grows, and every rootlet is
// cut short where it would leave the soil or come into a burrow. More
// lines of it (LINKS) join those through the masses they leave bare —
// round the right end, up it to the ceiling, over the lake hall's vault,
// down the left wall — so one network runs through the whole world under
// ground. Its shape is grown over these lines (utils/cave-root-growth.js):
// each wanders and swells and thins along its length, side roots of three
// orders fork off it at uneven gaps, clear of one another, and faint ones are lost in the soil.
// Warm earth-brown inks (CAVE_CFG.soilRoot), painted as thick old roots,
// solid, the lesser ones nearer the soil's colour, drawn just over the soil,
// behind
// all that lives in the cave — and behind the burrows: across their
// hollows it shows only faintly (BORE_SHOW of it). Baked once per live k
// (film grain as on every bake): the roots are thin lines through a
// picture as big as the cave that is all but empty, so of the painted
// picture only the CELL px cells that hold any ink are kept, neighbours in
// a row as one strip (STRIP cells at the most), laid side by side on one
// atlas (ATLAS_W px wide at the most; each with EDGE px of the picture
// round it, so no seam shows where two meet) — a few MB of texture where
// the whole picture took 17 — and the strips in view are drawn from it in
// one batch.
//
const JOIN_X = 2760
//
// A root's branch of its own (create `branchTo`: the points it grows
// through, to its end): off its root BRANCH.below px under the last point
// that grows through (`via`; else its foot), BRANCH.w px thick where it
// leaves the root down to BRANCH.tip BRANCH.tail px short of its end, on
// down to a hair (BRANCH.end px) at its end, splitting up there into
// forking rootlets over its last BRANCH_FORKS.run px (BRANCH_FORKS), its
// rootlets from its start on. A root painted in inks of its own (create
// `inks`) turns to the root system's own as it runs into its line: none
// of its own within TINT.clear px of its end, all of them from TINT.fade
// px off it on. Its rootlets fewer, shorter and forking but once
// (BRANCH_ROOTLETS), so it lies as one layer.
//
const BRANCH = { below: 10, w: 8, tip: 4, tail: 90, end: 0.7 }
const BRANCH_FORKS = { ...RootNet.THICK.rootlets, run: 60, every: [14, 24], long: [26, 50], turn: [0.2, 0.6], w: 0.85, droop: 0.12 }
const BRANCH_ROOTLETS = { ...RootNet.THICK.rootlets, every: [34, 70], long: [14, 36], forks: RootNet.THICK.rootlets.forks.slice(0, 1) }
const TINT = { clear: 40, fade: 110 }
const TRUNK_X = 4344
const NET = {
  hall: { pts: grown([[2440, 1050], [2300, 1200], [2000, 1240], [1500, 1250], [1000, 1250], [600, 1220], [300, 1200], [120, 1230], [30, 1450], [34, 1650], [28, 1850], [34, 2050], [30, 2200], [36, 2330], [44, 2460], [80, 2575], [200, 2625]]), w: [6, 9] },
  depths: { pts: grown([[200, 2625], [700, 2610], [1150, 2616], [1600, 2632], [1760, 2642], [1930, 2646], [2100, 2646], [2260, 2642], [2420, 2632], [2800, 2624], [3250, 2632], [3700, 2632], [4060, 2622], [4230, 2578], [TRUNK_X, 2582]]), w: [9, 11] },
  corridor: { pts: grown([[900, 1832], [1500, 1835], [2100, 1830], [JOIN_X, 1835]]), w: [6, 10] },
  passage: { pts: grown([[JOIN_X, 1835], [3300, 1800], [3900, 1760], [4200, 1780], [4332, 1900], [4350, 2180], [TRUNK_X, 2410]]), w: [10, 15] },
  trunk: { pts: grown([[TRUNK_X, 2410], [4350, 2530]]), w: [15, 19], toBottom: true }
}
//
// The lines of NET that are one root, each running on from the last's end:
// shaped as one, no corner where one ends and the next begins, wandering
// `sway` px (see SWAY; the depths' line, between the pit and the world's
// bottom, wanders less); the last of them runs into the line `to`.
//
const CHAINS = [
  { names: ['corridor', 'passage', 'trunk'], sway: [36, 15] },
  { names: ['hall', 'depths'], sway: [20, 11], to: 'trunk' }
]
//
// The lines that join NET through the masses it leaves bare (world points):
// each out of the line or link `on` by where that comes nearest its first
// point (and into `to` by its last, where given: Path.leave, Path.enter),
// `w` px wide from its start to its end (its start LINK_BASE of what it
// leaves at the most; its last LINK_TAIL px, where it ends in the soil,
// thinning to a hair), `dim` paler, from its parent's paleness to that over
// LINK_DIM px — round the right end of the chamber and up to the ceiling, over the lake
// hall's vault and its left end, off the corridor's start, and down the
// left wall into the depths' floor, with a branch of that one into the mass.
//
const LINK_BASE = 0.85
const LINK_TAIL = 150
const LINK_DIM = 90
const LINKS = {
  right: { on: 'passage', to: 'passage', pts: [[3500, 2050], [3600, 1830], [3560, 1600], [3740, 1430], [4120, 1560], [4290, 1850], [4330, 2120]], w: [12, 10], dim: 0.08 },
  up: { on: 'right', pts: [[3740, 1430], [3820, 1230], [4180, 1080], [4340, 880], [4350, 520], [4385, 330]], w: [10, 3], dim: 0.14 },
  vault: { on: 'hall', pts: [[2440, 1050], [2580, 960], [2630, 810], [2780, 690], [2950, 635], [3300, 610]], w: [10, 3], dim: 0.14 },
  west: { on: 'hall', pts: [[40, 1300], [70, 1050], [230, 900], [430, 870], [640, 940]], w: [10, 3], dim: 0.12 },
  tail: { on: 'corridor', pts: [[940, 2062], [760, 1975], [560, 1925], [380, 1900]], w: [9, 2.5], dim: 0.14 },
  shaft: { on: 'hall', to: 'depths', pts: [[36, 2000], [200, 2150], [290, 2300], [460, 2430], [640, 2570], [900, 2720], [1150, 2855]], w: [10, 8], dim: 0.1 },
  deep: { on: 'shaft', pts: [[290, 2300], [230, 2440], [400, 2560], [380, 2700], [560, 2800]], w: [8, 2.5], dim: 0.2 }
}
//
// How the network's shape is grown (cave-root-growth.js): a link wanders
// SWAY px aside (slow and quick waves; CHAINS their own) and swells and
// thins by THICK of its width, the bond BOND_SWAY, a root's branch
// BRANCH_SWAY; the side roots of a line (LINE_LIMBS), of an eye's root
// (EYE_LIMBS, past its NECK; PIT_LIMBS: the depths' eye's, short — it is
// baked on its own, cave-pit-roots.js) and a bond's (BOND_LIMBS); FAINT of the faint ones.
// None comes within RIM_CLEAR px of the soil's top: its lit edge stays
// clear.
//
const SWAY = [30, 14]
const BOND_SWAY = [14, 8]
const BRANCH_SWAY = [13, 6]
const BRANCH_SEED = 7489
const THICK = 0.42
const EYE_THICK = 0.26
//
// An eye's root narrows from its stalk's foot to EYE_SLIM of that width and
// only over its last EYE_FLARE px swells out into the trunk's line it runs
// into (slim). The depths' root thins and swells less (PIT_THICK): the
// woodlice gnaw it through.
//
const EYE_SLIM = 0.74
const EYE_FLARE = 130
//
// An eye's root's way (layEye): from EYE_TOP px over its foot EYE_DIP px
// straight down, then in one curve into its line EYE_REACH of the line's
// depth under the foot on along it (EYE_REACH_LEAST … EYE_REACH_MOST px),
// wandering EYE_SWAY px; EYE_JOIN of the line's width as it comes into it,
// running on inside it EYE_RUN px, thinning to nothing there. Its soil's
// edge does not count in its first EYE_FREE px down.
//
const EYE_TOP = 4
const EYE_DIP = 14
const EYE_REACH = 0.9
const EYE_REACH_LEAST = 130
const EYE_REACH_MOST = 480
const EYE_SWAY = [22, 10]
const EYE_JOIN = 0.8
const EYE_RUN = 36
const EYE_FREE = 40
const PIT_THICK = 0.06
const LINE_LIMBS = { from: 20, gap: 70, odds: [0.34, 0.4] }
const EYE_LIMBS = { from: 70, gap: 62, odds: [0.14, 0.4], reach: 0.7 }
const PIT_LIMBS = { from: 70, gap: 46, odds: [0, 0.4], reach: 0.6 }
const BOND_LIMBS = { from: 70, gap: 70, odds: [0.12, 0.4], reach: 0.6 }
const FAINT = 56
const RIM_CLEAR = 12
const GROWTH_SEED = 7411
const LINK_SEED = 7457
const LIMB_SEED = 977
const SIDE_SEED = 7523
const NET_SEED = 7333
const ROOT_LINE = { passage: 'corridor', depths: 'depths', [Layout.START_PLATFORM]: 'hall' }
const SOIL_PAD = 10
const BORE_SHOW = 0.3
const CELL = 32
const STRIP = 8
const EDGE = 1
const ATLAS_W = 2048
const RGBA = 4
const ALPHA_AT = 3
const OPAQUE = 255
const PAD = 6
//
// A root goes behind the stones standing in front of the soil
// (hideBehindStones), dimmed by STONE_SHADE where it comes near one
// (STONE_SHADE_AT: how far, px, each way its shade falls). Where the stones
// are is marked on a mask MASK_SCALE of the picture's size: all of the root
// is hidden there or none of it — a stone's soft edge and thin spots count
// as stone from STONE_EDGE of its alpha on, or the root would show through.
//
const STONE_EDGE = 90
const STONE_SHADE = 0.3
const STONE_SHADE_AT = [[-3, 2], [3, 3]]
const MASK_SCALE = 0.5
const GRAIN_SEED = 7301
const SPRITE = 'cave0-stalk-roots'
//
// A bond (bond): a root of its own between two roots only, from about
// BOND_FROM px down one root's line to as far down the other's, sagging
// BOND_SAG px under the straight way between them (knots BOND_KNOTS apart
// along it), BOND_W px thick in its middle (seeded BOND_SEED), out of the
// one and into the other along their way (BOND_BACK: Path.leave's).
//
const BOND_FROM = 80
const BOND_BACK = 45
const BOND_SAG = 30
const BOND_KNOTS = 4
const BOND_W = 8
const BOND_SEED = 7369
//
// Roots that dry (create `dries`: the group of DRIES they dry with — the
// thorn shooters' own and the bond between them, the depths' stalk-eye's
// own): as their plants wither (setDry, a group at a time) they go the
// way the plants' colours go (dryTone) — a bake of their own for each
// group in the dry inks (DRY_INKS, film grain DRY_GRAIN on from the
// rest's seed), less every other line's body where one runs through them
// (cut out, Growth.paintSolid, no contour — a dried root's dark edge
// never crosses a living trunk), drawn over the rest as far as they have
// dried; impulses no longer run along them once they have begun to dry.
//
export const DRIES = { SHOOTERS: 'shooters', PIT: 'pit' }
const DRY_INKS = ['rootContour', 'root', 'rootLight', 'contour', 'stem', 'stemLight']
const DRY_GRAIN = 1
//
// A bake's cells are kept under its sprite's name and this after it (its
// atlas under the name itself; see packCells).
//
const CELLS_BAKE = '-cells'
const DRY_SPRITE = 'cave0-stalk-roots-dry'
const SOLID = '#000000'
const NONE = 'rgba(0, 0, 0, 0)'
//
// Impulses along the roots — the eye's alarm. One sets off by itself now
// and then (every PULSE.every s while the hero is within PULSE.near px of
// the foot) at the root system's very edge, out of the ground where its
// trunk runs out of the world, and runs up the trunk's lines (FEEDS: each
// into the one it runs on from, the trunk first) and the eye's own root
// to its foot — its whole way: its feed path — at PULSE.speed px/s, or
// faster on a long way, to come there within PULSE.most s; or one sets
// off where the hero lands over its own root (its line within PULSE.feel
// px of his feet) and runs on from there at PULSE.speed px/s; not again on
// that root for PULSE.rest s. It is as faint as its root where that runs
// behind a burrow. At the foot it goes on up into the stalk (onPulse). It
// is a glowing bead with a fading tail: PULSE.beads glows over PULSE.tail px
// behind it, the bead PULSE.r px round, its hot core PULSE.core of that
// (creature rootPulse, rootPulseCore). Both glows are baked once per
// live k (GLOW_PX across, grained; CLEAR: the hex alpha of their rim).
//
const PULSE = { speed: 320, most: 5, every: [16, 30], near: 1000, feel: 130, rest: 8, tail: 110, beads: 10, r: 15, core: 0.4 }
const FEEDS = { hall: 'depths', depths: 'trunk', corridor: 'passage', passage: 'trunk', trunk: null }
const GLOW_PX = 64
const GLOW_SPRITE = 'cave0-root-pulse'
const CORE_SPRITE = 'cave0-root-pulse-core'
const GLOW_SEED = 7417
const CLEAR = '00'
const HALF = 0.5
const C = CAVE_CFG.creature
const INKS = { ...C, ...CAVE_CFG.soilRoot, neck: RootNet.NECK }
const bakedFor = new WeakMap()
const glowFor = new WeakSet()

/**
 * Lays a stalk-eye's roots out under its foot (once) — the trunk bakes
 * and draws them with its own (createNet) — and draws the impulses along
 * them every frame.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - The stalk's foot X (world)
 * @param {number} cfg.y - The stalk's foot Y (the ground line)
 * @param {number} cfg.width - The stalk's width at its foot (world px)
 * @param {number} cfg.seed - Its own roots
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether its stalk-eye is shown (the layers panel)
 * @param {() => ({x: number, y: number}|null)} cfg.getHeroPos - Hero centre, null when there is none
 * @param {() => void} [cfg.onPulse] - An impulse has come to the stalk's foot
 * @param {Object} cfg.net - The root system's trunk (createNet) its root runs to (and is baked with)
 * @param {string} cfg.on - The floor it stands on (the trunk's line its root runs to: ROOT_LINE)
 * @param {string} [cfg.dries] - The group of DRIES its root dries with as its plant withers (see DRY_INKS); none: it never dries
 * @param {Array<{x: number, y: number}>} [cfg.via] - Points its root grows down through first (down the pit's pocket: RootNet.layRoot)
 * @param {Array<{x: number, y: number}>} [cfg.branchTo] - The points a branch of its root grows through, to its end (see BRANCH)
 * @param {Object<string, string>} [cfg.inks] - Inks of its own for its roots (see TINT; an `unseen` one's only: paintOwn)
 * @param {boolean} [cfg.unseen=false] - Its root is not baked with the root system's (cave-pit-roots.js paints it: paintOwn) — the impulses still run up it
 * @param {boolean} [cfg.drawn=true] - It draws its impulses on its own layer (false: none drawn — a backdrop's root, baked with its trunk only)
 * @returns {Object} Roots inst
 */
export function create(cfg) {
  const { k } = cfg
  const rng = createSeededRandom(cfg.seed)
  const line = lineFor(cfg.on, cfg.x)
  const growth = createSeededRandom(cfg.seed + LIMB_SEED)
  const root = cfg.via ? RootNet.layRoot(rng, cfg.x, cfg.y, cfg.width, cfg.net.lines[line], inSoil, cfg.via) : layEye(growth, cfg.x, cfg.y, cfg.width, cfg.net.lines[line])
  slim(root.main, cfg.width)
  cfg.via && Path.soften(root.main, inSoil)
  Growth.thicken(growth, root.main, cfg.via ? PIT_THICK : EYE_THICK, RootNet.NECK)
  cfg.via || fadeInto(root)
  Path.take(cfg.net.taken, root.main)
  markHid(root.main)
  const inst = {
    k,
    x: cfg.x,
    y: cfg.y,
    seed: cfg.seed,
    rng,
    getView: cfg.getView,
    getHeroPos: cfg.getHeroPos,
    isShown: cfg.isShown ?? null,
    onPulse: cfg.onPulse ?? null,
    net: cfg.net,
    dries: cfg.dries ?? null,
    roots: [[root.main]],
    lines: [],
    limbs: [],
    inks: cfg.inks ?? null,
    path: feedPath(root, cfg.net.lines, line),
    pulses: [],
    restUntil: [0],
    time: 0,
    nextIn: 0,
    at: k.vec2(0, 0)
  }
  inst.nextIn = between(rng, PULSE.every)
  inst.limbs = Growth.sprout(growth, root.main, keepsLimb, cfg.via ? PIT_LIMBS : EYE_LIMBS, cfg.net.taken)
  cfg.branchTo && layBranch(inst, cfg.via ? cfg.via[cfg.via.length - 1] : cfg, cfg.branchTo)
  cfg.unseen || paintWith(inst, cfg.net)
  cfg.drawn === false || k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Lays the stalk-eyes' root system's trunk out (once) and draws all of
 * the root system — the trunk and every eye's root (create, its
 * `branches`) — every frame from its bakes (see NET).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether the stalk-eyes are shown (the layers panel)
 * @param {boolean} [cfg.drawn=true] - It draws itself on its own layer (false: the caller draws it, onDrawNet — a backdrop drawn in a world of its own)
 * @param {string} [cfg.sprite] - Its bake's own name (one besides the level's: baked and freed on its own, release)
 * @param {{x1: number, y1: number, x2: number, y2: number}} [cfg.clip] - The world rect of it baked (none: all of it)
 * @param {string} [cfg.bakeScope] - The bake store's folder its bakes are kept in (bake-cache.js; Layout.BAKE_SCOPE when it is not clipped, none — not kept — when it is, unless given)
 * @param {string} [cfg.bakeTag] - Added to its bakes' names there (a clipped one's: its rect's own)
 * @returns {Object} The trunk: its lines (hall, passage) for the eyes' roots to join
 */
export function createNet(cfg) {
  const rng = createSeededRandom(NET_SEED)
  const growth = createSeededRandom(GROWTH_SEED)
  const lines = {}
  CHAINS.forEach(chain => layChain(rng, growth, chain, lines))
  const all = [...Object.values(lines), ...layLinks(createSeededRandom(LINK_SEED), growth, lines)]
  const taken = Path.crowd()
  all.forEach(pts => Path.take(taken, pts))
  const net = {
    k: cfg.k,
    seed: NET_SEED,
    lines,
    all,
    laid: all.slice(),
    taken,
    branches: [],
    limbs: [],
    faint: null,
    dry: Object.fromEntries(Object.values(DRIES).map(group => [group, { lines: [], roots: [], limbs: [], share: 0 }])),
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    sprite: cfg.sprite ?? SPRITE,
    clip: cfg.clip ?? null,
    bakeScope: cfg.bakeScope ?? (cfg.clip ? null : Layout.BAKE_SCOPE),
    bakeTag: cfg.bakeTag ?? ''
  }
  cfg.drawn === false || cfg.k.add([cfg.k.z(cfg.z), { draw: () => drawNet(net) }])
  return net
}

/**
 * Draws a root system made with `drawn: false` where its caller draws
 * (in its world's place): its bake's cells in view.
 * @param {Object} net - The root system's trunk (createNet)
 */
export function onDrawNet(net) {
  drawNet(net)
}

/**
 * Bakes a root system now, all its roots laid (else it is baked at its
 * first draw).
 * @param {Object} net - The root system's trunk (createNet)
 */
export function prepare(net) {
  bakesOf(net)
}

/**
 * Frees a root system's bake on a live k (by its own name: createNet's
 * `sprite`); a later draw of it bakes it again.
 * @param {Object} k - Kaplay instance
 * @param {string} sprite - The bake's name
 */
export function release(k, sprite) {
  const byName = bakedFor.get(k)
  if (!byName?.has(sprite)) return
  unloadSprite(k, sprite)
  byName.delete(sprite)
}

/**
 * How far a group of the drying roots (see DRY_INKS) has dried: 0 … 1.
 * @param {Object} net - The root system's trunk (createNet)
 * @param {string} group - One of DRIES
 * @param {number} share - As far as their plants have withered
 */
export function setDry(net, group, share) {
  net.dry[group].share = share
}

/**
 * Joins two roots with a root of their own, running between them alone
 * (see BOND_FROM) — baked with the rest of the root system.
 * @param {Object} net - The root system's trunk (createNet)
 * @param {Object} a - One roots inst (create)
 * @param {Object} b - The other
 */
export function bond(net, a, b) {
  const rng = createSeededRandom(BOND_SEED)
  const from = pointDown(a.roots[0][0], BOND_FROM)
  const to = pointDown(b.roots[0][0], BOND_FROM)
  const knots = []
  for (let i = 0; i <= BOND_KNOTS; i++) {
    const u = i / BOND_KNOTS
    knots.push([from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u + BOND_SAG * Math.sin(Math.PI * u)])
  }
  const straight = Path.even(RootNet.growLine(rng, knots, inSoil))
  const out = Path.even(Path.leave(straight, a.roots[0][0], BOND_BACK))
  const line = Path.even(Path.settled(Path.enter(out, b.roots[0][0], BOND_BACK), inSoil))
  RootNet.widen(line, BOND_W, BOND_W)
  Growth.meander(rng, line, inSoil, BOND_SWAY)
  Path.cutStart(line, a.roots[0][0])
  Path.cutEnd(line, b.roots[0][0])
  Growth.thicken(rng, line, THICK)
  easeLit(line, a.roots[0][0])
  markHid(line)
  Path.take(net.taken, line)
  const limbs = Growth.sprout(rng, line, keepsLimb, BOND_LIMBS, net.taken)
  net.all.push(line)
  net.limbs.push(...limbs)
  a.dries && a.dries === b.dries && (net.dry[a.dries].lines.push(line), net.dry[a.dries].limbs.push(...limbs))
}

/**
 * Runs the impulses along the roots: sets one off now and then while the
 * hero is near, moves each on and hands those come to the foot to the
 * stalk (onPulse). Call once per frame.
 * @param {Object} inst - Roots inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  if (inst.isShown && !inst.isShown()) {
    inst.pulses.length = 0
    return
  }
  const hero = inst.getHeroPos()
  const near = hero && Math.hypot(hero.x - inst.x, hero.y - inst.y) < PULSE.near
  inst.nextIn -= near ? dt : 0
  inst.nextIn <= 0 && sendPulse(inst)
  for (let i = inst.pulses.length - 1; i >= 0; i--) {
    const pulse = inst.pulses[i]
    pulse.s -= pulse.speed * dt
    if (pulse.s > 0) continue
    inst.pulses.splice(i, 1)
    inst.onPulse?.()
  }
}

/**
 * The hero has landed at a point: a root lying within PULSE.feel px of
 * his feet feels it, and an impulse runs from there to the stalk.
 * @param {Object} inst - Roots inst
 * @param {number} x - His feet (world)
 * @param {number} y
 */
export function feel(inst, x, y) {
  if ((inst.isShown && !inst.isShown()) || isDrying(inst)) return
  for (let r = 0; r < inst.roots.length; r++) {
    if (inst.time < inst.restUntil[r]) continue
    const s = nearestOn(inst.roots[r][0], x, y)
    s >= 0 && startPulse(inst, r, s, PULSE.speed)
  }
}

/**
 * Draws the impulses running along its roots in view (the roots
 * themselves are the trunk's to draw: createNet).
 * @param {Object} inst - Roots inst
 */
export function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  inst.pulses.length && drawPulses(inst, inst.getView())
}

/**
 * The world box round a stalk-eye's own root and its rootlets as painted
 * (their contour and `pad` px more round them).
 * @param {Object} inst - Roots inst
 * @param {number} pad - Px more round them
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function ownBox(inst, pad) {
  return RootNet.boxOf([...inst.roots[0], ...inst.lines, ...inst.limbs], pad)
}

/**
 * The branch of a root made with `branchTo`: its line's points, out of the
 * root first.
 * @param {Object} inst - Roots inst
 * @returns {Array<{x: number, y: number, s: number, w: number}>}
 */
export function branchOf(inst) {
  return inst.lines[0]
}

/**
 * Hides a painting of roots where stones stand in front of it (see
 * STONE_SHADE).
 * @param {CanvasRenderingContext2D} ctx - Context the roots are painted on
 * @param {number} ox - Canvas origin X (world)
 * @param {number} oy - Canvas origin Y (world)
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - The painting's world rect
 */
export function hideBehindStones(ctx, ox, oy, box) {
  const mask = document.createElement('canvas')
  mask.width = Math.ceil(ctx.canvas.width * MASK_SCALE)
  mask.height = Math.ceil(ctx.canvas.height * MASK_SCALE)
  const mctx = mask.getContext('2d', { willReadFrequently: true })
  //
  // All solid, the stones cut out of it, then only what was cut kept
  //
  mctx.fillStyle = SOLID
  mctx.fillRect(0, 0, mask.width, mask.height)
  mctx.scale(MASK_SCALE, MASK_SCALE)
  Scene.hideBehindFronts(mctx, ox, oy, box)
  mctx.globalCompositeOperation = 'source-out'
  mctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  harden(mctx, mask.width, mask.height)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = STONE_SHADE
  STONE_SHADE_AT.forEach(([dx, dy]) => ctx.drawImage(mask, dx, dy, mask.width / MASK_SCALE, mask.height / MASK_SCALE))
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = 1
  ctx.drawImage(mask, 0, 0, mask.width / MASK_SCALE, mask.height / MASK_SCALE)
  ctx.restore()
  mask.width = 0
  mask.height = 0
}

/**
 * Roots' and stalks' inks gone dry (see DRY_INKS), as canvas colours.
 * @param {Object<string, string>} [inks=CAVE_CFG.creature] - The living inks
 * @returns {Object<string, string>}
 */
export function dryInks(inks = C) {
  const [r, g, b] = parseHex(C.dry)
  const to = { r, g, b }
  return Object.fromEntries(DRY_INKS.map(key => [key, dryCss(inks[key], to)]))
}

/**
 * Paints a stalk-eye's own root (one made `unseen`) on a canvas whose top
 * left is world (ox, oy). Living: with the whole root system round it, as
 * the system's bake has it there — its root running into the trunk's
 * line inside one outline, no seam where the two pictures meet — then,
 * if it has inks of its own, its roots in them over that (see TINT). Dry:
 * its roots alone in the dry inks (DRY_INKS), less the system's lines'
 * bodies where they run through them — only the eye's own dry.
 * @param {Object} inst - Roots inst
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {number} ox - Canvas origin X (world)
 * @param {number} oy - Canvas origin Y (world)
 * @param {boolean} dry - Its dry copy
 */
export function paintOwn(inst, ctx, ox, oy, dry) {
  const net = inst.net
  growSides(net)
  if (!dry) {
    Growth.paint(ctx, { faint: net.faint, limbs: [...net.limbs, ...inst.limbs], lines: [...net.all, ...inst.lines], necks: [...net.branches.flat(), ...inst.roots[0]] }, INKS, ox, oy)
    inst.inks && tintOwn(inst, ctx, ox, oy)
    return
  }
  Growth.paint(ctx, { limbs: inst.limbs, lines: inst.lines, necks: inst.roots[0] }, driedInks(), ox, oy)
  ctx.globalCompositeOperation = 'destination-out'
  Growth.paintSolid(ctx, [...net.all, ...net.branches.flat()], ox, oy)
  ctx.globalCompositeOperation = 'source-over'
}
//
// A mask's every pixel all there or not at all (see STONE_EDGE).
//
function harden(ctx, w, h) {
  const image = ctx.getImageData(0, 0, w, h)
  const px = image.data
  for (let i = ALPHA_AT; i < px.length; i += RGBA) px[i] = px[i] >= STONE_EDGE ? OPAQUE : 0
  ctx.putImageData(image, 0, 0)
}
//
// The soil roots' inks gone dry, with what else the painting needs.
//
function driedInks() {
  return { ...INKS, ...dryInks(INKS) }
}
//
// A stalk-eye's root (with its branch and side roots) baked with the root
// system's — and with its drying group's.
//
function paintWith(inst, net) {
  net.branches.push(inst.roots[0])
  net.all.push(...inst.lines)
  net.limbs.push(...inst.limbs)
  inst.dries && (net.dry[inst.dries].roots.push(...inst.roots[0]), net.dry[inst.dries].lines.push(...inst.lines), net.dry[inst.dries].limbs.push(...inst.limbs))
}
//
// The branch of its root through points (see BRANCH): off the root's
// first point BRANCH.below px under `from`, on through `way` to its last
// point (grown in the soil; its last stretch on to that straight,
// wherever its soil ran out short of it — into a pool's bed); its
// rootlets.
//
function layBranch(inst, from, way) {
  const main = inst.roots[0][0]
  const start = main.find(p => p.y >= from.y + BRANCH.below) ?? main[main.length - 1]
  const to = way[way.length - 1]
  const knots = [[start.x, start.y], ...way.map(p => [p.x, p.y])]
  const line = RootNet.growLine(inst.rng, knots, inSoil)
  const last = line[line.length - 1]
  line.push({ x: to.x, y: to.y, s: last.s + Math.hypot(to.x - last.x, to.y - last.y), w: 0 })
  RootNet.widen(line, Math.min(BRANCH.w, start.w), BRANCH.tip)
  const len = line[line.length - 1].s
  line.forEach(p => p.s > len - BRANCH.tail && (p.w += (BRANCH.end - p.w) * (p.s - len + BRANCH.tail) / BRANCH.tail))
  const shaping = createSeededRandom(BRANCH_SEED)
  Growth.meander(shaping, line, inSoil, BRANCH_SWAY)
  Growth.thicken(shaping, line, EYE_THICK)
  markHid(line)
  inst.lines.push(line)
  inst.limbs.push(...RootNet.sproutAll(inst.rng, [line], 0, keepsRootlet, BRANCH_ROOTLETS))
  inst.limbs.push(...RootNet.sproutAll(inst.rng, [line], len - BRANCH_FORKS.run, keepsRootlet, BRANCH_FORKS))
}
//
// Its roots in its own inks over the root system's (see TINT): painted on
// a canvas of their own, less the system's lines' bodies where they run
// through them (the system's brown stays in front, as its dry copy leaves
// it), cleared round where its root runs into its line (its root's
// last point), laid over.
//
function tintOwn(inst, ctx, ox, oy) {
  const tint = document.createElement('canvas')
  tint.width = ctx.canvas.width
  tint.height = ctx.canvas.height
  const tctx = tint.getContext('2d')
  Growth.paint(tctx, { limbs: inst.limbs, lines: inst.lines, necks: inst.roots[0] }, { ...INKS, ...inst.inks }, ox, oy)
  tctx.globalCompositeOperation = 'destination-out'
  Growth.paintSolid(tctx, [...inst.net.all, ...inst.net.branches.flat()], ox, oy)
  const main = inst.roots[0][0]
  const end = main[main.length - 1]
  const fade = tctx.createRadialGradient(end.x - ox, end.y - oy, 0, end.x - ox, end.y - oy, TINT.fade)
  fade.addColorStop(0, SOLID)
  fade.addColorStop(TINT.clear / TINT.fade, SOLID)
  fade.addColorStop(1, NONE)
  tctx.fillStyle = fade
  tctx.fillRect(0, 0, tint.width, tint.height)
  ctx.drawImage(tint, 0, 0)
  tint.width = 0
  tint.height = 0
}
//
// The root system (none while the stalk-eyes are hidden): its baked cells
// in view, the drying roots' dry ones over them as far as they have dried
// (see DRY_INKS).
//
function drawNet(net) {
  if (net.isShown && !net.isShown()) return
  const bakes = bakesOf(net)
  const view = net.getView()
  drawCells(net, bakes.cells, net.sprite, 1, view)
  for (const group in bakes.dry) net.dry[group].share > 0 && drawCells(net, bakes.dry[group], dryName(group), net.dry[group].share, view)
}
function drawCells(net, cells, sprite, opacity, view) {
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]
    if (c.at.x > view.right || c.at.x + c.wide < view.left || c.at.y > view.bottom || c.at.y + CELL < view.top) continue
    net.k.drawSprite({ sprite, quad: c.quad, pos: c.at, width: c.wide, height: CELL, opacity })
  }
}
//
// A new impulse of its own: at the root system's edge, its whole feed path
// to go (see PULSE; none along a drying root).
//
function sendPulse(inst) {
  inst.nextIn = between(inst.rng, PULSE.every)
  const long = inst.path[inst.path.length - 1].s
  inst.time >= inst.restUntil[0] && !isDrying(inst) && startPulse(inst, 0, long, Math.max(PULSE.speed, long / PULSE.most))
}
function isDrying(inst) {
  return Boolean(inst.dries) && inst.net.dry[inst.dries].share > 0
}
function startPulse(inst, r, s, speed) {
  inst.restUntil[r] = inst.time + PULSE.rest
  inst.pulses.push({ r, s, speed })
}
//
// How far along a root's line (px from its foot) its point nearest (x, y)
// lies, when within PULSE.feel px of it; else -1.
//
function nearestOn(pts, x, y) {
  let best = PULSE.feel
  let s = -1
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - x, pts[i].y - y)
    if (d >= best) continue
    best = d
    s = pts[i].s
  }
  return s
}
//
// The impulses in view: each a bead of glow at its place on its root and
// a tail of fainter, smaller ones behind it, a hot core in the bead.
//
function drawPulses(inst, view) {
  glowOf(inst.k)
  for (let i = 0; i < inst.pulses.length; i++) {
    const pulse = inst.pulses[i]
    for (let b = PULSE.beads - 1; b >= 0; b--) {
      const fade = 1 - b / PULSE.beads
      drawGlow(inst, GLOW_SPRITE, inst.path, pulse.s + PULSE.tail * b / PULSE.beads, PULSE.r * (HALF + HALF * fade), fade * fade, view)
    }
    drawGlow(inst, CORE_SPRITE, inst.path, pulse.s, PULSE.r * PULSE.core, 1, view)
  }
}
function drawGlow(inst, sprite, pts, s, r, opacity, view) {
  const at = pointAt(pts, s, inst.at)
  if (!at || at.x + r < view.left || at.x - r > view.right || at.y + r < view.top || at.y - r > view.bottom) return
  inst.k.drawSprite({ sprite, pos: at, width: r * 2, height: r * 2, anchor: 'center', opacity: opacity * (pts[indexAt(pts, s)].hid ? BORE_SHOW : 1) })
}
//
// The point `s` px along a line from its first point (written to `out`;
// null past its end).
//
function pointAt(pts, s, out) {
  if (s > pts[pts.length - 1].s) return null
  const i = indexAt(pts, s)
  const u = (s - pts[i].s) / ((pts[i + 1].s - pts[i].s) || 1)
  return out.set(pts[i].x + (pts[i + 1].x - pts[i].x) * u, pts[i].y + (pts[i + 1].y - pts[i].y) * u)
}
//
// The index of a line's point at or just before `s` px along it (its last
// but one at the most).
//
function indexAt(pts, s) {
  let lo = 0
  let hi = pts.length - 2
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) * HALF)
    pts[mid].s <= s ? (lo = mid) : (hi = mid - 1)
  }
  return lo
}
//
// The impulse's glows on this live k (baked once): soft discs of its glow
// and of its core, grained.
//
function glowOf(k) {
  if (glowFor.has(k)) return
  glowFor.add(k)
  bakeGlow(k, GLOW_SPRITE, C.rootPulse, GLOW_SEED)
  bakeGlow(k, CORE_SPRITE, C.rootPulseCore, GLOW_SEED + 1)
}
function bakeGlow(k, sprite, ink, seed) {
  const canvas = document.createElement('canvas')
  canvas.width = GLOW_PX
  canvas.height = GLOW_PX
  const ctx = canvas.getContext('2d')
  const r = GLOW_PX * HALF
  const fill = ctx.createRadialGradient(r, r, 0, r, r, r)
  fill.addColorStop(0, ink)
  fill.addColorStop(1, `${ink}${CLEAR}`)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, GLOW_PX, GLOW_PX)
  applyForestFilmGrainToCanvas(canvas, seed)
  k.loadSprite(sprite, canvas)
}
//
// An eye's feed path (see PULSE): its own root out of its foot, on along
// its trunk's line past where its root runs on along it, and on along the
// lines that line runs on into (FEEDS) to the trunk's end out of the
// world — its points as in a line, their `s` from the foot.
//
function feedPath(root, lines, name) {
  const path = root.main.slice()
  onAlong(path, lines[name], root.last + 1)
  for (let from = name, on = FEEDS[name]; on; from = on, on = FEEDS[on]) onAlong(path, lines[on], (lines[from].into ?? 0) + 1)
  return path
}
//
// A path run on along a line's points from its point `from`.
//
function onAlong(path, line, from) {
  for (let i = from; i < line.length; i++) {
    const last = path[path.length - 1]
    const p = line[i]
    path.push({ x: p.x, y: p.y, s: last.s + Math.hypot(p.x - last.x, p.y - last.y), w: p.w, hid: p.hid })
  }
}
//
// The point of a root's line `s` px down it from its foot (its last, a
// root shorter than that).
//
function pointDown(pts, s) {
  return pts.find(p => p.s >= s) ?? pts[pts.length - 1]
}
//
// The lines of a chain (CHAINS), put into `lines` by their names: each
// grown through its knots, its width from w[0] to w[1], the trunk on down
// to the world's very bottom edge (`toBottom`: it runs on out of the world
// there); shaped as one, then parted again where one line's knots end and
// the next's begin. A line running into another knows the point of that it
// comes to (`into`: feedPath).
//
function layChain(rng, growth, chain, lines) {
  const parts = chain.names.map(name => layLine(rng, NET[name]))
  const ends = parts.map(pts => pts[pts.length - 1])
  const grownOn = Path.even(parts.flatMap((pts, i) => (i ? pts.slice(1) : pts)))
  const whole = Path.even(chain.to ? Path.settled(Path.enter(grownOn, lines[chain.to]), inSoil) : grownOn)
  Growth.meander(growth, whole, inSoil, chain.sway)
  chain.to && Path.cutEnd(whole, lines[chain.to])
  const last = parts.length - 1
  const cuts = ends.map((end, i) => (i === last ? whole.length - 1 : Path.nearest(whole, end)))
  const laid = chain.names.map((name, i) => {
    const pts = whole.slice(i ? cuts[i - 1] : 0, cuts[i] + 1).map(p => ({ ...p }))
    const from = pts[0].s
    pts.forEach(p => (p.s -= from))
    RootNet.widen(pts, NET[name].w[0], NET[name].w[1])
    return pts
  })
  laid.forEach((pts, i) => {
    Growth.thicken(growth, pts, THICK)
    i && (pts[0].w = laid[i - 1][laid[i - 1].length - 1].w)
    markHid(pts)
    lines[chain.names[i]] = pts
  })
  chain.to && (laid[last].into = Path.nearest(lines[chain.to], whole[whole.length - 1]))
}
function layLine(rng, spec) {
  const pts = RootNet.growLine(rng, spec.pts, inSoil)
  const last = pts[pts.length - 1]
  spec.toBottom && last.y < Layout.WORLD_H && pts.push({ ...last, y: Layout.WORLD_H })
  return pts
}
//
// The links (LINKS), each out of what is already laid.
//
function layLinks(rng, growth, lines) {
  const laid = { ...lines }
  return Object.entries(LINKS).map(([name, spec]) => {
    const on = laid[spec.on]
    const from = on[Path.nearest(on, at(spec.pts[0]))]
    const knots = [[from.x, from.y], ...spec.pts.slice(1)]
    const to = spec.to && laid[spec.to][Path.nearest(laid[spec.to], at(knots[knots.length - 1]))]
    to && (knots[knots.length - 1] = [to.x, to.y])
    const out = Path.even(Path.leave(Path.even(RootNet.growLine(rng, knots, inSoil)), on))
    const pts = Path.even(Path.settled(to ? Path.enter(out, laid[spec.to]) : out, inSoil))
    RootNet.widen(pts, Math.min(spec.w[0], from.w * LINK_BASE), spec.w[1])
    Growth.meander(growth, pts, inSoil, SWAY)
    Path.cutStart(pts, on)
    to && Path.cutEnd(pts, laid[spec.to])
    Growth.thicken(growth, pts, THICK)
    const long = pts[pts.length - 1].s
    to || pts.forEach(p => (p.w *= Math.min(1, Math.sqrt((long - p.s) / LINK_TAIL))))
    pts.forEach(p => (p.dim = (from.dim ?? 0) + (spec.dim - (from.dim ?? 0)) * Math.min(1, p.s / LINK_DIM)))
    easeLit(pts, on)
    markHid(pts)
    laid[name] = pts
    return pts
  })
}
function at([x, y]) {
  return { x, y }
}
//
// A root's lit top come in only as it leaves the root it runs out of: none
// where it still lies inside that.
//
function easeLit(pts, on) {
  const run = pts.findIndex(p => {
    const o = on[Path.nearest(on, p)]
    return Math.hypot(o.x - p.x, o.y - p.y) > (o.w + p.w) * HALF
  })
  pts.forEach((p, i) => i <= run && (p.lit = Math.max(0, i / run * 2 - 1)))
}
//
// An eye's root (see EYE_TOP): its points, and the index of the point of its
// line it runs on along that to.
//
function layEye(rng, x, y, width, line) {
  const soil = (px, py) => py < y + EYE_FREE || inSoil(px, py)
  const under = line.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(line[best].x - x) ? i : best), 0)
  const reach = Math.min(EYE_REACH_MOST, Math.max(EYE_REACH_LEAST, (line[under].y - y) * EYE_REACH))
  const join = Path.indexAt(line, line[under].s + reach)
  const foot = { x, y: y + EYE_DIP }
  const main = Path.even(Path.settled([{ x, y: y - EYE_TOP }, ...Path.sweep(foot, { x: 0, y: 1 }, line[join], Path.wayAt(line, join))], soil))
  Growth.meander(rng, main, soil, EYE_SWAY)
  Path.cutEnd(main, line)
  const met = Path.nearest(line, main[main.length - 1])
  RootNet.widen(main, width, line[met].w * EYE_JOIN)
  const last = Path.indexAt(line, line[met].s + EYE_RUN)
  return { main, last, run: line.slice(met + 1, last + 1) }
}
//
// An eye's root run on inside its line (see EYE_RUN), thinning to nothing.
//
function fadeInto({ main, run }) {
  const end = main[main.length - 1]
  run.forEach((p, i) => main.push({ x: p.x, y: p.y, s: 0, w: end.w * (1 - (i + 1) / run.length) }))
  Path.measure(main)
}
//
// An eye's root slimmed (see EYE_SLIM): no wider than its narrowing from
// the stalk's foot till it swells into its line.
//
function slim(pts, width) {
  const long = pts[pts.length - 1].s
  pts.forEach(p => {
    const thin = width * (1 - (1 - EYE_SLIM) * p.s / long)
    const join = Math.max(0, 1 - (long - p.s) / EYE_FLARE)
    p.w = Math.min(p.w, thin + (p.w - thin) * join * join)
  })
}
//
// Whether a burrow hides each point of a line (hid).
//
function markHid(pts) {
  pts.forEach(p => (p.hid = Burrow.isDug(p.x, p.y)))
}
//
// Where a line may grow: in the world and in the soil, with SOIL_PAD px
// of it over and under; where a rootlet may: in the soil, out of the
// burrows; and a side root: there, in the world, RIM_CLEAR px under the
// soil's top.
//
function inSoil(x, y) {
  const inWorld = x > SOIL_PAD && x < Layout.WORLD_W - SOIL_PAD && y > SOIL_PAD && y < Layout.WORLD_H - SOIL_PAD * 2
  return inWorld && Surface.isSoil(x, y) && Surface.isSoil(x, y - SOIL_PAD) && Surface.isSoil(x, y + SOIL_PAD)
}
function keepsRootlet(x, y) {
  return Surface.isSoil(x, y) && !Burrow.isDug(x, y)
}
function keepsLimb(x, y) {
  return x > 0 && x < Layout.WORLD_W && y < Layout.WORLD_H && keepsRootlet(x, y) && Surface.isSoil(x, y - RIM_CLEAR)
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
//
// The root system's bake on this live k (made once): the trunk's lines
// and every eye's root, painted as one (nothing of them past the world's
// bottom), its inked cells kept on one atlas — each cell's place in the
// world (`at`) and its part of the atlas (`quad`) come back; and the
// drying roots' dry bake the same way (see DRY_INKS).
//
function bakesOf(net) {
  const byName = bakedFor.get(net.k) ?? new Map()
  bakedFor.set(net.k, byName)
  const own = byName.get(net.sprite)
  if (own) return own
  const groups = Object.keys(net.dry)
  const bakes = {
    cells: keptCells(net, net.sprite) ?? bakeRoot(net),
    dry: Object.fromEntries(groups.map(group => [group, bakeDry(net, group)]))
  }
  byName.set(net.sprite, bakes)
  return bakes
}
//
// A bake's box cut to the world rect asked for (`clip`; none: whole).
//
function clipped(box, clip) {
  if (!clip) return box
  const x1 = Math.max(box.x1, Math.floor(clip.x1))
  const y1 = Math.max(box.y1, Math.floor(clip.y1))
  return { x1, y1, x2: Math.max(x1 + 1, Math.min(box.x2, Math.ceil(clip.x2))), y2: Math.max(y1 + 1, Math.min(box.y2, Math.ceil(clip.y2))) }
}
function bakeRoot(net) {
  growSides(net)
  const box = clipped(RootNet.boxOf([...net.all, ...net.branches.flat(), ...net.limbs, ...net.faint], PAD), net.clip)
  return packCells(net, paintRoot(net, box), box, net.sprite, GRAIN_SEED + net.seed)
}
//
// The side roots of the lines and the faint ones, grown once every eye's
// root and bond is laid (they keep clear of those), and only for a painting
// — with the bakes taken from the store nothing needs them.
//
function growSides(net) {
  if (net.faint) return
  const rng = createSeededRandom(SIDE_SEED)
  net.limbs.push(...net.laid.flatMap(pts => Growth.sprout(rng, pts, keepsLimb, LINE_LIMBS, net.taken)))
  net.faint = Growth.faint(rng, net.laid, keepsLimb, FAINT, net.taken)
}
function paintRoot(net, box) {
  const whole = rootCanvas(box)
  const ctx = whole.getContext('2d', { willReadFrequently: true })
  Growth.paint(ctx, { faint: net.faint, limbs: net.limbs, lines: net.all, necks: net.branches.flat() }, INKS, box.x1, box.y1)
  hideBehindStones(ctx, box.x1, box.y1, box)
  return whole
}
function bakeDry(net, group) {
  const dry = net.dry[group]
  if (!dry.lines.length && !dry.roots.length) return []
  const kept = keptCells(net, dryName(group))
  if (kept) return kept
  growSides(net)
  const box = RootNet.boxOf([...dry.lines, ...dry.roots, ...dry.limbs], PAD)
  return packCells(net, paintDry(net, dry, box), box, dryName(group), GRAIN_SEED + net.seed + DRY_GRAIN)
}
function paintDry(net, dry, box) {
  const canvas = rootCanvas(box)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  Growth.paint(ctx, { limbs: dry.limbs, lines: dry.lines, necks: dry.roots }, driedInks(), box.x1, box.y1)
  ctx.globalCompositeOperation = 'destination-out'
  Growth.paintSolid(ctx, [...net.all.filter(line => !dry.lines.includes(line)), ...net.branches.flat().filter(root => !dry.roots.includes(root))], box.x1, box.y1)
  ctx.globalCompositeOperation = 'source-over'
  hideBehindStones(ctx, box.x1, box.y1, box)
  return canvas
}
//
// A group's dry bake's sprite.
//
function dryName(group) {
  return `${DRY_SPRITE}-${group}`
}
function rootCanvas(box) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.x2 - box.x1)
  canvas.height = Math.ceil(Math.min(box.y2, Layout.WORLD_H) - box.y1)
  return canvas
}
//
// A painted picture (its top left at the box's) as cells: cut where the
// burrows hollow it, grained, its inked cells laid side by side on one
// atlas loaded as `sprite`; the picture freed. Kept between visits in the
// net's bake store, under the sprite's name and its tag (keptCells).
//
function packCells(net, whole, box, sprite, grain) {
  const k = net.k
  const w = whole.width
  const h = whole.height
  const ctx = whole.getContext('2d', { willReadFrequently: true })
  ctx.translate(-box.x1, -box.y1)
  Burrow.cutBores(ctx, { x1: box.x1, y1: box.y1, x2: box.x1 + w, y2: box.y1 + h }, BORE_SHOW)
  applyForestFilmGrainToCanvas(whole, grain)
  //
  // The longest strips first: shelf after shelf of one height, hardly any
  // room lost
  //
  const strips = inkedStrips(ctx.getImageData(0, 0, w, h)).sort((a, b) => b.n - a.n)
  const tall = CELL + EDGE * 2
  let x = 0
  let y = 0
  let widest = 1
  const places = strips.map(strip => {
    const wide = strip.n * CELL + EDGE * 2
    x + wide > ATLAS_W && (x = 0, y += tall)
    const place = { ...strip, ax: x, ay: y, wide }
    x += wide
    widest = Math.max(widest, x)
    return place
  })
  const atlas = document.createElement('canvas')
  atlas.width = widest
  atlas.height = y + tall
  const actx = atlas.getContext('2d')
  const cells = places.map(({ cx, cy, n, ax, ay, wide }) => {
    actx.drawImage(whole, cx * CELL - EDGE, cy * CELL - EDGE, wide, tall, ax, ay, wide, tall)
    return { at: k.vec2(box.x1 + cx * CELL, box.y1 + cy * CELL), wide: n * CELL, quad: k.quad((ax + EDGE) / atlas.width, (ay + EDGE) / atlas.height, n * CELL / atlas.width, CELL / atlas.height) }
  })
  k.loadSprite(sprite, atlas, { singular: true })
  whole.width = 0
  whole.height = 0
  net.bakeScope && BakeCache.keepImage(net.bakeScope, sprite + net.bakeTag, atlas)
  net.bakeScope && BakeCache.keepJson(net.bakeScope, sprite + net.bakeTag + CELLS_BAKE, cells.map(cell => [cell.at.x, cell.at.y, cell.wide, cell.quad.x, cell.quad.y, cell.quad.w, cell.quad.h]))
  return cells
}
//
// A bake's cells and atlas as kept (see packCells), its atlas loaded as
// `sprite`; null when it was not kept (or the net keeps none).
//
function keptCells(net, sprite) {
  if (!net.bakeScope) return null
  const kept = BakeCache.json(net.bakeScope, sprite + net.bakeTag + CELLS_BAKE)
  const atlas = kept && BakeCache.image(net.bakeScope, sprite + net.bakeTag)
  if (!atlas) return null
  net.k.loadSprite(sprite, atlas, { singular: true })
  BakeCache.freeCanvas(atlas)
  return kept.map(([x, y, wide, qx, qy, qw, qh]) => ({ at: net.k.vec2(x, y), wide, quad: net.k.quad(qx, qy, qw, qh) }))
}
//
// One ink gone dry (see dryInks), as a canvas colour.
//
function dryCss(hex, to) {
  const [r, g, b] = parseHex(hex)
  const c = dryTone({ r, g, b }, to, DRY_MIX, { r: 0, g: 0, b: 0 })
  return `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`
}
//
// The cells of a picture (CELL px a cell) that hold any ink, neighbours in
// a row as one strip of STRIP at the most: each strip's first column, its
// row, how many cells it takes.
//
function inkedStrips(image) {
  const { width: w, height: h, data: px } = image
  const cols = Math.ceil(w / CELL)
  const rows = Math.ceil(h / CELL)
  const has = new Uint8Array(cols * rows)
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / CELL) * cols
    for (let x = 0; x < w; x++) px[(y * w + x) * RGBA + RGBA - 1] && (has[row + Math.floor(x / CELL)] = 1)
  }
  const strips = []
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      if (!has[cy * cols + cx]) continue
      let n = 1
      while (n < STRIP && cx + n < cols && has[cy * cols + cx + n]) n++
      strips.push({ cx, cy, n })
      cx += n - 1
    }
  }
  return strips
}
//
// The trunk's line an eye standing on a floor at X sweeps its root into
// (ROOT_LINE): on the corridor's floor, its own line left of where that
// runs into the chamber's (JOIN_X), the chamber's right of it.
//
function lineFor(on, x) {
  return ROOT_LINE[on] === ROOT_LINE.passage && x >= JOIN_X ? 'passage' : ROOT_LINE[on]
}
//
// A net's points as drawn, their Y's moved down as the slabs over them
// grew (Layout.grownY).
//
function grown(pts) {
  return pts.map(([x, y]) => [x, Layout.grownY(y)])
}
