import * as StripBundle from '../../../utils/strip-bundle.js'
import { measured, mix, pointAt } from '../../../utils/measured-way.js'

//
// The root Valera's tail puts down where it has gone into the soil
// (forest-valera-body.js), a painted skin (forest-valera-picture.js) laid
// along bending lines. It goes deep, wandering, side roots leaving it and
// hairs leaving those, and grows by its length, every side root from the
// moment the tip has passed the place it leaves.
//
// The root is DEEP px down (where nothing else is asked for), W px thick at its
// top, thinning as the power THIN of what is left; it wanders WANDER px either
// way in waves of WAVE px. SIDES leave it on alternate sides within
// SIDE_FROM..SIDE_TO of its way, SIDE_LONG..+RANGE px long (the deeper, the
// shorter), aslant by SIDE_OUT rad and turning down by SIDE_DOWN as they go;
// each has HAIRS hairs.
//
const HALF = 0.5
const TAU = Math.PI * 2
const DEEP = 104
const W = 9.6
const THIN = 0.72
const TIP_W = 0.7
const WANDER = 7
const WAVE = 58
const ROOT_STATIONS = 30
const SIDES = 9
const SIDE_FROM = 0.1
const SIDE_TO = 0.86
const SIDE_LONG = 26
const SIDE_LONG_RANGE = 22
const SIDE_LEAST = 0.45
const SIDE_OUT = 1.15
const SIDE_DOWN = 0.75
const SIDE_W = 0.5
const SIDE_STATIONS = 9
const HAIRS = 2
const HAIR_LONG = 10
const HAIR_LONG_RANGE = 9
const HAIR_W = 1.1
const HAIR_STATIONS = 5
const UNEVEN = 0.3

/**
 * Creates the root (none till settle).
 * @param {Object} k - Kaplay instance
 * @param {Object} skin - Its painted skin's atlas tile
 * @returns {Object} Root inst
 */
export function create(k, skin) {
  const hairs = Array.from({ length: SIDES * HAIRS }, () => ({ tiles: [skin], count: HAIR_STATIONS, from: HALF }))
  const sides = Array.from({ length: SIDES }, () => ({ tiles: [skin], count: SIDE_STATIONS, from: SIDE_FROM }))
  return {
    strips: StripBundle.create(k, [...hairs, ...sides, { tiles: [skin], count: ROOT_STATIONS }]),
    line: Array.from({ length: ROOT_STATIONS }, () => ({ x: 0, y: 0, w: 0 })),
    roots: [],
    long: 1
  }
}

/**
 * A new root of its own for the place it has sat down at.
 * @param {Object} inst - Root inst
 * @param {{lean?: number, deep?: number}} [soil={}] - The ground there: how far the root goes aside a px of its depth (under 0: to the left), how deep it goes (px)
 */
export function settle(inst, { lean = 0, deep = DEEP } = {}) {
  inst.roots = groundRoots(lean, deep)
  inst.long = Math.max(...inst.roots.map(root => root.from + root.way.at(-1).s))
}

/**
 * Draws the root as far as it has grown.
 * @param {Object} inst - Root inst
 * @param {{x: number, y: number}} top - World point it goes down from
 * @param {number} grown - 0 (none) … 1
 */
export function onDraw(inst, top, grown) {
  if (grown <= 0) return
  inst.roots.forEach((root, i) => {
    layGrown(inst.line, root, grown * inst.long - root.from, top)
    StripBundle.lay(inst.strips, i, inst.line, root.lit)
  })
  StripBundle.onDraw(inst.strips)
}
//
// The root and all that leaves it, in the order they are drawn (hairs, side
// roots, the root itself): each its way from the top, its width, and how far
// the tip has come when it starts (`from`).
//
function groundRoots(lean, deep) {
  const phase = Math.random() * TAU
  const main = { from: 0, w: W, thin: THIN, lit: -1, way: measured(Array.from({ length: ROOT_STATIONS }, (_, i) => mainAt(i / (ROOT_STATIONS - 1), phase, lean, deep))) }
  const sides = Array.from({ length: SIDES }, (_, i) => sideRoot(main, i))
  const hairs = sides.flatMap(side => Array.from({ length: HAIRS }, (_, i) => hairRoot(side, i)))
  return [...hairs, ...sides, main]
}
function mainAt(u, phase, lean, deep) {
  const down = u * deep
  const sway = Math.sin(phase + down / WAVE * TAU) - Math.sin(phase) + UNEVEN * Math.sin(phase * 2 + down / WAVE * TAU * 2.3)
  return { x: sway * WANDER * Math.min(1, u * 2) + lean * down, y: down }
}
function sideRoot(main, i) {
  const share = SIDE_FROM + (SIDE_TO - SIDE_FROM) * (i + Math.random() * HALF) / SIDES
  const dir = i % 2 ? 1 : -1
  const long = (SIDE_LONG + Math.random() * SIDE_LONG_RANGE) * (1 - (1 - SIDE_LEAST) * share)
  return branchOff(main, share, dir, long, W * SIDE_W * (1 - share * HALF), SIDE_STATIONS, SIDE_DOWN)
}
function hairRoot(side, i) {
  const share = (i + 1) / (HAIRS + 1) + (Math.random() - HALF) * UNEVEN
  const dir = i % 2 ? side.lit : -side.lit
  return branchOff(side, share, dir, HAIR_LONG + Math.random() * HAIR_LONG_RANGE, HAIR_W, HAIR_STATIONS, UNEVEN)
}
//
// A root leaving another at a share of its way, to the side `dir`, turning
// down by `down` rad as it goes.
//
function branchOff(from, share, dir, long, w, stations, down) {
  const at = Math.round(share * (from.way.length - 1))
  const start = from.way[at]
  const out = SIDE_OUT * (1 + (Math.random() - HALF) * UNEVEN * 2)
  const waves = Math.random() * TAU
  const step = long / (stations - 1)
  const way = [{ x: start.x, y: start.y }]
  for (let i = 1; i < stations; i++) {
    const u = i / (stations - 1)
    const turn = dir * (out - down * u) + Math.sin(waves + u * TAU) * UNEVEN
    const last = way.at(-1)
    way.push({ x: last.x + Math.sin(turn) * step, y: last.y + Math.cos(turn) * step })
  }
  return { from: from.from + start.s, w, thin: THIN, lit: dir > 0 ? 1 : -1, way: measured(way) }
}
//
// A root's stations with `reach` px of it grown: those past its tip lie on the
// tip, and it is thin there wherever that is.
//
function layGrown(line, { way, w, thin }, reach, top) {
  const long = way.at(-1).s
  const shown = Math.max(0, Math.min(long, reach))
  const thick = w * Math.min(1, HALF + HALF * shown / long)
  for (let i = 0; i < way.length; i++) {
    const p = way[i]
    const q = p.s > shown ? pointAt(way, shown) : p
    const left = shown > 0 ? Math.max(0, 1 - p.s / shown) : 0
    line[i].x = top.x + q.x
    line[i].y = top.y + q.y
    line[i].w = p.s > shown || shown <= 0 ? 0 : mix(TIP_W, thick, left ** thin)
  }
}
