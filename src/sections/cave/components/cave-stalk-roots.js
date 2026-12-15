import { parseHex } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as RootNet from '../../../utils/root-net.js'
import * as Burrow from '../utils/cave-burrow.js'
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
// Under the depths' stalk-eye it rises into that eye's own painted roots
// (PIT_DIP). The corridor's own line (`corridor`: from its first thorn shooter on
// under its floor) runs into the line under the chamber (`passage`: from
// JOIN_X on in the slab between the chamber's floor and the depths'
// ceiling, down the same mass to the trunk). Each stalk-eye's own root sweeps round into the trunk's
// line under it (lineFor: the corridor's left of JOIN_X, the chamber's
// right of it) — its one long root: no side roots spread out of its foot.
// No root ends anywhere. Every line keeps
// SOIL_PAD px of soil over and under it as it grows, and every rootlet is
// cut short where it would leave the soil or come into a burrow. Warm
// earth-brown inks (CAVE_CFG.creature root…), painted as thick old roots
// (RootNet.THICK: a lit top, rootlets hanging and forking into hairs),
// solid, drawn just over the soil, behind
// all that lives in the cave — and behind the burrows: across their
// hollows it shows only faintly (BORE_SHOW of it). Baked once per live k
// (film grain as on every bake): the roots are thin lines through a
// picture as big as the cave that is all but empty, so of the painted
// picture only the CELL px cells that hold any ink are kept, side by side
// on one atlas (ATLAS_W px wide at the most; each with EDGE px of the
// picture round it, so no seam shows where two meet) — a few MB of texture
// where the whole picture took 17 — and the cells in view are drawn from
// it in one batch.
//
const JOIN_X = 2760
//
// Under the depths' stalk-eye (Layout.PIT) the depths' line rises into its
// painted roots (cave-pit-roots.js) and down again: from PIT_DIP.out px
// either side of it up through `shoulder` (PIT_DIP.side px off it) to
// `top` under it (the Y's as drawn: grown) — the cave's one root runs
// into that eye's roots too, drawn under them.
//
const PIT_DIP = { out: 330, side: 140, shoulder: 2790, top: 2730 }
const TRUNK_X = 4344
const NET = {
  hall: { pts: grown([[2440, 1050], [2300, 1200], [2000, 1240], [1500, 1250], [1000, 1250], [600, 1220], [300, 1200], [120, 1230], [30, 1450], [34, 1650], [28, 1850], [34, 2050], [30, 2250], [36, 2450], [44, 2650], [80, 2800], [200, 2855]]), w: [7, 10] },
  depths: { pts: grown([[200, 2855], [700, 2850], [1150, 2862], [Layout.PIT.x - PIT_DIP.out, 2852], [Layout.PIT.x - PIT_DIP.side, PIT_DIP.shoulder], [Layout.PIT.x, PIT_DIP.top], [Layout.PIT.x + PIT_DIP.side, PIT_DIP.shoulder], [Layout.PIT.x + PIT_DIP.out, 2856], [2300, 2858], [2800, 2870], [3250, 2880], [3700, 2885], [4100, 2880], [4300, 2840], [TRUNK_X, 2640]]), w: [9, 11] },
  corridor: { pts: grown([[900, 1832], [1500, 1835], [2100, 1830], [JOIN_X, 1835]]), w: [7, 10] },
  passage: { pts: grown([[JOIN_X, 1835], [3300, 1800], [3900, 1760], [4200, 1780], [4332, 1900], [4350, 2300], [TRUNK_X, 2640]]), w: [10, 11] },
  trunk: { pts: grown([[TRUNK_X, 2640], [4350, 2760]]), w: [13, 15], toBottom: true }
}
const NET_SEED = 7333
const ROOT_LINE = { passage: 'corridor', depths: 'depths', [Layout.START_PLATFORM]: 'hall' }
const SOIL_PAD = 10
const BORE_SHOW = 0.3
const ROOTLET_SEED = 7351
const CELL = 64
const EDGE = 1
const ATLAS_W = 2048
const RGBA = 4
const PAD = 6
const GRAIN_SEED = 7301
const SPRITE = 'cave0-stalk-roots'
//
// A bond (bond): a root of its own between two roots only, from BOND_FROM
// px down one root's line to as far down the other's, sagging BOND_SAG px
// under the straight way between them (knots BOND_KNOTS apart along it),
// BOND_W px thick (seeded BOND_SEED).
//
const BOND_FROM = 60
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
// (ERASE: drawn out with SOLID, no contour — a dried root's dark edge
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
const ERASE = { rootContour: NONE, contour: NONE, root: SOLID, stem: SOLID, rootLight: SOLID, stemLight: SOLID }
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
// The roots lie under the level's dark, and a glow shows through the
// dark: where the dark lies on an impulse it is drawn again over it
// (onDrawOver), as much of it as the dark hides there — unseen in the
// corridor otherwise.
//
const PULSE = { speed: 320, most: 5, every: [16, 30], near: 1000, feel: 130, rest: 8, tail: 110, beads: 10, r: 15, core: 0.4 }
const FEEDS = { hall: 'depths', depths: 'trunk', corridor: 'passage', passage: 'trunk', trunk: null }
//
// In the dark the roots themselves glow a little (onDrawNetOver): the
// root system's cells in view are drawn again over the dark, added to it
// — NET_GLOW of ROOT_GLOW of their own colours, breathing ROOT_BREATH of
// that at ROOT_HZ — each as much as the dark hides it at its middle: what
// joins the stalk-eyes shows faintly where nothing else is seen. The
// stalks growing out of them glow with them, ROOT_GLOW of theirs
// (glowNow). A root gone dry glows no more: as a group of them dries, the
// picture's cells round it give way to its own two bakes (bakeGroupGlow)
// — all else there glowing on, the group's living roots as much as is
// left alive of them. The thorn shooters do not glow, and their group's
// glow fades out on its way to their feet (FADE: the group's two bakes
// always drawn for its part of the picture — grown to FADE.far px round
// every foot —, all of them there going out from FADE.far px off a foot to
// nothing FADE.near px off it, eased over FADE.steps stops).
//
const ROOT_GLOW = 1
const NET_GLOW = 0.28
const FADE = { groups: [DRIES.SHOOTERS], near: 36, far: 340, steps: 8 }
const ROOT_BREATH = 0.3
const ROOT_HZ = 0.18
const REST = 'rest'
const LIVE = 'live'
const TAU = Math.PI * 2
const GLOW_PX = 64
const GLOW_SPRITE = 'cave0-root-pulse'
const CORE_SPRITE = 'cave0-root-pulse-core'
const GLOW_SEED = 7417
const CLEAR = '00'
const HALF = 0.5
const C = CAVE_CFG.creature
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
 * @param {boolean} [cfg.unseen=false] - Its root is not painted (a picture of its roots shows them: cave-pit-roots.js) — the impulses still run up it
 * @param {boolean} [cfg.drawn=true] - It draws its impulses on its own layer (false: none drawn — a backdrop's root, baked with its trunk only)
 * @returns {Object} Roots inst
 */
export function create(cfg) {
  const { k } = cfg
  const rng = createSeededRandom(cfg.seed)
  const line = lineFor(cfg.on, cfg.x)
  const root = RootNet.layRoot(rng, cfg.x, cfg.y, cfg.width, cfg.net.lines[line], inSoil)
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
    path: feedPath(root, cfg.net.lines, line),
    pulses: [],
    restUntil: [0],
    time: 0,
    nextIn: 0,
    at: k.vec2(0, 0)
  }
  inst.nextIn = between(rng, PULSE.every)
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
  const lines = Object.fromEntries(Object.entries(NET).map(([name, spec]) => [name, layLine(rng, spec)]))
  const all = Object.values(lines)
  const net = {
    k: cfg.k,
    glowOpt: null,
    seed: NET_SEED,
    lines,
    all,
    branches: [],
    rootlets: RootNet.sproutAll(createSeededRandom(ROOTLET_SEED), all, 0, keepsRootlet, RootNet.THICK.rootlets),
    dry: Object.fromEntries(Object.values(DRIES).map(group => [group, { lines: [], roots: [], rootlets: [], feet: [], share: 0 }])),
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
  const line = RootNet.growLine(rng, knots, inSoil)
  RootNet.widen(line, BOND_W, BOND_W)
  markHid(line)
  const rootlets = RootNet.sproutAll(rng, [line], 0, keepsRootlet, RootNet.THICK.rootlets)
  net.all.push(line)
  net.rootlets.push(...rootlets)
  a.dries && a.dries === b.dries && (net.dry[a.dries].lines.push(line), net.dry[a.dries].rootlets.push(...rootlets))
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
  inst.pulses.length && drawPulses(inst, inst.getView(), null)
}

/**
 * How bright the roots glow through the dark now (see ROOT_GLOW): for the
 * stalks growing out of them, glowing with them.
 * @param {Object} net - From createNet()
 * @returns {number} Share of their own colours
 */
export function glowNow(net) {
  return ROOT_GLOW * (1 - ROOT_BREATH * (HALF + HALF * Math.sin(net.k.time() * ROOT_HZ * TAU)))
}

/**
 * Draws the root system glowing faintly through the dark that lies on it
 * (see ROOT_GLOW).
 * @param {Object} net - From createNet()
 * @param {(x: number, y: number) => number} hiddenAt - How much of a world point the dark hides (0 … 1)
 */
export function onDrawNetOver(net, hiddenAt) {
  if (net.isShown && !net.isShown()) return
  const bakes = bakesOf(net)
  const view = net.getView()
  const glow = glowNow(net) * NET_GLOW
  glowCells(net, bakes.cells, net.sprite, glow, view, hiddenAt, bakes.glow)
  for (const group in bakes.glow) {
    const share = net.dry[group].share
    if (!bakes.glow[group] || !ownsGlow(net, group)) continue
    glowCells(net, bakes.glow[group].rest, glowName(group, REST), glow, view, hiddenAt, null)
    glowCells(net, bakes.glow[group].live, glowName(group, LIVE), glow * (1 - share), view, hiddenAt, null)
  }
}

/**
 * Draws its impulses again over the dark that lies on them (see the
 * impulses' note): each as much as the dark hides it where it runs.
 * @param {Object} inst - Roots inst
 * @param {(x: number, y: number) => number} hiddenAt - How much of a world point the dark hides (0 … 1)
 */
export function onDrawOver(inst, hiddenAt) {
  if (inst.isShown && !inst.isShown()) return
  inst.pulses.length && drawPulses(inst, inst.getView(), hiddenAt)
}
//
// A stalk-eye's root (its rootlets sprouted) baked with the root system's
// — and with its drying group's.
//
function paintWith(inst, net) {
  const rootlets = RootNet.sproutAll(inst.rng, inst.roots[0], RootNet.NECK, keepsRootlet, RootNet.THICK.rootlets)
  net.branches.push(inst.roots[0])
  net.rootlets.push(...rootlets)
  inst.dries && (net.dry[inst.dries].roots.push(...inst.roots[0]), net.dry[inst.dries].rootlets.push(...rootlets))
  FADE.groups.includes(inst.dries) && net.dry[inst.dries].feet.push({ x: inst.x, y: inst.y })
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
//
// Cells in view drawn again over the dark, added to it: each as bright as
// `glow` times what the dark hides of it at its middle — but for those in
// a drying group's part of the picture (`drying`: the groups' glow bakes;
// null: none left out), which that group's own bakes draw. One draw's
// options (net.glowOpt) are filled in for every cell.
//
function glowCells(net, cells, sprite, glow, view, hiddenAt, drying) {
  if (glow <= 0) return
  const k = net.k
  const opt = net.glowOpt ??= { sprite, quad: null, pos: null, width: CELL, height: CELL, opacity: 1, blend: k.BlendMode.Add }
  opt.sprite = sprite
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]
    if (c.at.x > view.right || c.at.x + CELL < view.left || c.at.y > view.bottom || c.at.y + CELL < view.top) continue
    if (drying && isGroupCell(net, drying, c.at)) continue
    const share = hiddenAt(c.at.x + CELL * HALF, c.at.y + CELL * HALF)
    if (share <= 0) continue
    opt.quad = c.quad
    opt.pos = c.at
    opt.opacity = glow * share
    k.drawSprite(opt)
  }
}
//
// Whether a cell (its top left) lies in the part of the picture a group
// that has begun to dry bakes for itself.
//
function isGroupCell(net, glows, at) {
  for (const group in glows) {
    const box = glows[group]?.box
    if (box && ownsGlow(net, group) && at.x >= box.x1 && at.x < box.x2 && at.y >= box.y1 && at.y < box.y2) return true
  }
  return false
}
//
// Whether a group's own glow bakes draw its part of the picture over the
// dark now: it has begun to dry, or its glow fades to its plants' feet.
//
function ownsGlow(net, group) {
  return net.dry[group].share > 0 || net.dry[group].feet.length > 0
}
function drawCells(net, cells, sprite, opacity, view) {
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]
    if (c.at.x > view.right || c.at.x + CELL < view.left || c.at.y > view.bottom || c.at.y + CELL < view.top) continue
    net.k.drawSprite({ sprite, quad: c.quad, pos: c.at, width: CELL, height: CELL, opacity })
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
// a tail of fainter, smaller ones behind it, a hot core in the bead —
// `hiddenAt` given (drawn over the dark), as much of each as the dark
// hides at its bead.
//
function drawPulses(inst, view, hiddenAt) {
  glowOf(inst.k)
  for (let i = 0; i < inst.pulses.length; i++) {
    const pulse = inst.pulses[i]
    const head = hiddenAt && pointAt(inst.path, pulse.s, inst.at)
    const share = hiddenAt ? (head ? hiddenAt(head.x, head.y) : 0) : 1
    if (share <= 0) continue
    for (let b = PULSE.beads - 1; b >= 0; b--) {
      const fade = 1 - b / PULSE.beads
      drawGlow(inst, GLOW_SPRITE, inst.path, pulse.s + PULSE.tail * b / PULSE.beads, PULSE.r * (HALF + HALF * fade), fade * fade * share, view)
    }
    drawGlow(inst, CORE_SPRITE, inst.path, pulse.s, PULSE.r * PULSE.core, share, view)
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
  for (let on = FEEDS[name]; on; on = FEEDS[on]) onAlong(path, lines[on], 1)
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
// One of the trunk's lines (NET): grown from point to point of it, its
// width from w[0] to w[1]; the trunk on down to the world's very bottom
// edge (`toBottom`: it runs on out of the world there).
//
function layLine(rng, spec) {
  const pts = RootNet.growLine(rng, spec.pts, inSoil)
  if (spec.toBottom) {
    const last = pts[pts.length - 1]
    pts.push({ x: last.x, y: Layout.WORLD_H, s: last.s + Layout.WORLD_H - last.y, w: 0 })
  }
  RootNet.widen(pts, spec.w[0], spec.w[1])
  markHid(pts)
  return pts
}
//
// Whether a burrow hides each point of a line (hid).
//
function markHid(pts) {
  pts.forEach(p => (p.hid = Burrow.isDug(p.x, p.y)))
}
//
// Where a line may grow: in the world and in the soil, with SOIL_PAD px
// of it over and under; and where a rootlet may: in the soil, out of the
// burrows.
//
function inSoil(x, y) {
  const inWorld = x > SOIL_PAD && x < Layout.WORLD_W - SOIL_PAD && y > SOIL_PAD && y < Layout.WORLD_H - SOIL_PAD * 2
  return inWorld && Surface.isSoil(x, y) && Surface.isSoil(x, y - SOIL_PAD) && Surface.isSoil(x, y + SOIL_PAD)
}
function keepsRootlet(x, y) {
  return Surface.isSoil(x, y) && !Burrow.isDug(x, y)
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
  const box = clipped(RootNet.boxOf([...net.all, ...net.branches.flat(), ...net.rootlets], PAD), net.clip)
  const groups = Object.keys(net.dry)
  const bakes = {
    cells: bakeRoot(net, box),
    dry: Object.fromEntries(groups.map(group => [group, bakeDry(net, group)])),
    glow: Object.fromEntries(groups.map(group => [group, bakeGroupGlow(net, group, box)]))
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
function bakeRoot(net, box) {
  return keptCells(net, net.sprite) ?? packCells(net, paintRoot(net, box), box, net.sprite, GRAIN_SEED + net.seed)
}
function paintRoot(net, box) {
  const whole = rootCanvas(box)
  const ctx = whole.getContext('2d', { willReadFrequently: true })
  RootNet.paint(ctx, { lines: net.all, roots: net.branches.flat(), rootlets: net.rootlets }, C, box.x1, box.y1, RootNet.THICK.look)
  Scene.hideBehindFronts(ctx, box.x1, box.y1, box)
  return whole
}
function bakeDry(net, group) {
  const dry = net.dry[group]
  if (!dry.lines.length && !dry.roots.length) return []
  const box = RootNet.boxOf([...dry.lines, ...dry.roots, ...dry.rootlets], PAD)
  return keptCells(net, dryName(group)) ?? packCells(net, paintDry(net, dry, box), box, dryName(group), GRAIN_SEED + net.seed + DRY_GRAIN)
}
function paintDry(net, dry, box) {
  const canvas = rootCanvas(box)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  RootNet.paint(ctx, { lines: dry.lines, roots: dry.roots, rootlets: dry.rootlets }, dryInks(), box.x1, box.y1, RootNet.THICK.look)
  ctx.globalCompositeOperation = 'destination-out'
  RootNet.paint(ctx, { lines: net.all.filter(line => !dry.lines.includes(line)), roots: net.branches.flat().filter(root => !dry.roots.includes(root)), rootlets: [] }, ERASE, box.x1, box.y1, RootNet.THICK.look)
  ctx.globalCompositeOperation = 'source-over'
  Scene.hideBehindFronts(ctx, box.x1, box.y1, box)
  return canvas
}
//
// A drying group's glow (see ROOT_GLOW's note on the dried): the part of
// the picture its roots lie in — their box, grown out to the picture's own
// cells (`main`: the whole picture's box) — baked twice more, as the
// picture is: all that is not theirs there (`rest`), and they alone in
// their living inks, less every other line's body where one runs through
// them (`live`); null for a group with no roots.
//
function bakeGroupGlow(net, group, main) {
  const dry = net.dry[group]
  if (!dry.lines.length && !dry.roots.length) return null
  const own = grownToFeet(RootNet.boxOf([...dry.lines, ...dry.roots, ...dry.rootlets], PAD), dry.feet)
  const box = {
    x1: main.x1 + Math.floor((own.x1 - main.x1) / CELL) * CELL,
    y1: main.y1 + Math.floor((own.y1 - main.y1) / CELL) * CELL,
    x2: main.x1 + Math.ceil((own.x2 - main.x1) / CELL) * CELL,
    y2: main.y1 + Math.ceil((own.y2 - main.y1) / CELL) * CELL
  }
  const keptRest = keptCells(net, glowName(group, REST))
  const keptLive = keptCells(net, glowName(group, LIVE))
  if (keptRest && keptLive) return { box, rest: keptRest, live: keptLive }
  const others = { lines: net.all.filter(line => !dry.lines.includes(line)), roots: net.branches.flat().filter(root => !dry.roots.includes(root)), rootlets: net.rootlets.filter(rootlet => !dry.rootlets.includes(rootlet)) }
  const rest = rootCanvas(box)
  const restCtx = rest.getContext('2d', { willReadFrequently: true })
  RootNet.paint(restCtx, others, C, box.x1, box.y1, RootNet.THICK.look)
  Scene.hideBehindFronts(restCtx, box.x1, box.y1, box)
  const live = rootCanvas(box)
  const ctx = live.getContext('2d', { willReadFrequently: true })
  RootNet.paint(ctx, { lines: dry.lines, roots: dry.roots, rootlets: dry.rootlets }, C, box.x1, box.y1, RootNet.THICK.look)
  ctx.globalCompositeOperation = 'destination-out'
  RootNet.paint(ctx, { lines: others.lines, roots: others.roots, rootlets: [] }, ERASE, box.x1, box.y1, RootNet.THICK.look)
  ctx.globalCompositeOperation = 'source-over'
  Scene.hideBehindFronts(ctx, box.x1, box.y1, box)
  fadeToFeet(rest, box, dry.feet)
  fadeToFeet(live, box, dry.feet)
  return { box, rest: packCells(net, rest, box, glowName(group, REST), GRAIN_SEED + net.seed), live: packCells(net, live, box, glowName(group, LIVE), GRAIN_SEED + net.seed) }
}
//
// A box grown to take in FADE.far px round every foot.
//
function grownToFeet(box, feet) {
  for (const foot of feet) {
    box.x1 = Math.min(box.x1, foot.x - FADE.far)
    box.y1 = Math.min(box.y1, foot.y - FADE.far)
    box.x2 = Math.max(box.x2, foot.x + FADE.far)
    box.y2 = Math.max(box.y2, foot.y + FADE.far)
  }
  return box
}
//
// A glow bake going out toward every foot (see FADE): taken away round
// each, all of it within FADE.near px, none past FADE.far, eased between.
//
function fadeToFeet(canvas, box, feet) {
  if (!feet.length) return
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.globalCompositeOperation = 'destination-out'
  for (const foot of feet) {
    const x = foot.x - box.x1
    const y = foot.y - box.y1
    const fade = ctx.createRadialGradient(x, y, FADE.near, x, y, FADE.far)
    for (let i = 0; i <= FADE.steps; i++) {
      const u = i / FADE.steps
      fade.addColorStop(u, `rgba(0, 0, 0, ${1 - u * u * (3 - 2 * u)})`)
    }
    ctx.fillStyle = fade
    ctx.fillRect(x - FADE.far, y - FADE.far, FADE.far * 2, FADE.far * 2)
  }
  ctx.globalCompositeOperation = 'source-over'
}
//
// A group's dry bake's sprite.
//
function dryName(group) {
  return `${DRY_SPRITE}-${group}`
}
//
// A drying group's glow bake's sprite (`part`: REST or LIVE).
//
function glowName(group, part) {
  return `${SPRITE}-${part}-${group}`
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
  const inked = inkedCells(ctx.getImageData(0, 0, w, h))
  const slot = CELL + EDGE * 2
  const cols = Math.floor(ATLAS_W / slot)
  const atlas = document.createElement('canvas')
  atlas.width = Math.min(cols, inked.length) * slot || slot
  atlas.height = Math.ceil(inked.length / cols) * slot || slot
  const actx = atlas.getContext('2d')
  const cells = inked.map(([cx, cy], i) => {
    const ax = i % cols * slot
    const ay = Math.floor(i / cols) * slot
    actx.drawImage(whole, cx * CELL - EDGE, cy * CELL - EDGE, slot, slot, ax, ay, slot, slot)
    return { at: k.vec2(box.x1 + cx * CELL, box.y1 + cy * CELL), quad: k.quad((ax + EDGE) / atlas.width, (ay + EDGE) / atlas.height, CELL / atlas.width, CELL / atlas.height) }
  })
  k.loadSprite(sprite, atlas, { singular: true })
  whole.width = 0
  whole.height = 0
  net.bakeScope && BakeCache.keepImage(net.bakeScope, sprite + net.bakeTag, atlas)
  net.bakeScope && BakeCache.keepJson(net.bakeScope, sprite + net.bakeTag + CELLS_BAKE, cells.map(cell => [cell.at.x, cell.at.y, cell.quad.x, cell.quad.y, cell.quad.w, cell.quad.h]))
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
  return kept.map(([x, y, qx, qy, qw, qh]) => ({ at: net.k.vec2(x, y), quad: net.k.quad(qx, qy, qw, qh) }))
}
//
// The roots' and stalks' inks gone dry (see DRY_INKS), as canvas colours.
//
function dryInks() {
  const [r, g, b] = parseHex(C.dry)
  const to = { r, g, b }
  return Object.fromEntries(DRY_INKS.map(key => [key, dryCss(C[key], to)]))
}
function dryCss(hex, to) {
  const [r, g, b] = parseHex(hex)
  const c = dryTone({ r, g, b }, to, DRY_MIX, { r: 0, g: 0, b: 0 })
  return `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`
}
//
// The cells of a picture ([column, row] each, CELL px a cell) that hold
// any ink.
//
function inkedCells(image) {
  const { width: w, height: h, data: px } = image
  const cols = Math.ceil(w / CELL)
  const has = new Uint8Array(cols * Math.ceil(h / CELL))
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / CELL) * cols
    for (let x = 0; x < w; x++) px[(y * w + x) * RGBA + RGBA - 1] && (has[row + Math.floor(x / CELL)] = 1)
  }
  const cells = []
  has.forEach((on, i) => on && cells.push([i % cols, Math.floor(i / cols)]))
  return cells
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
