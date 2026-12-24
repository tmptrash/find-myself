import * as StripBundle from '../../../utils/strip-bundle.js'
import { PLANT } from './forest-valera-picture.js'
import { measured, mix, pointAt } from '../../../utils/measured-way.js'

//
// The root Valera's tail puts down where it has gone into the soil
// (forest-valera-body.js), painted skins (forest-valera-picture.js) laid
// along bending lines. The root itself is the tail going on: it begins under the
// tail's last points (the entry's lap), as thick as it, with its picture. It goes
// deep, wandering, side roots leaving it and hairs leaving those, and grows by its
// length, every side root from the moment the tip has passed the place it leaves. It
// starts as the tail run in like a spear, as long and straight down; it bends into its
// wandering way over the first BENT_BY of its growth, its side roots going with it.
//
// The root is DEEP px down (where nothing else is asked for), W px thick for
// what leaves it, thinning as the power PLANT.thin of what is left; it wanders
// WANDER px either way in waves of WAVE px (and smaller ones of FINE_WAVE), so wide
// that it bends round everywhere. Asked to go aside, it does so
// only after LEAN_AFTER px or so, going straight down out of the tail. SIDES leave it on alternate sides within
// SIDE_FROM..SIDE_TO of its way, SIDE_LONG..+RANGE px long (the deeper, the
// shorter), aslant by SIDE_OUT rad and turning down by SIDE_DOWN as they go;
// each has HAIRS hairs. What leaves a root goes along it first and bends off it
// roundly, over BEND of its own length or so.
//
const HALF = 0.5
const TAU = Math.PI * 2
const DEEP = 104
const W = 9.6
const TIP_W = 0.7
const WANDER = 7
const WAVE = 92
const FINE_WAVE = 56
const LEAN_AFTER = 34
const SIDES = 9
const SIDE_FROM = 0.1
const SIDE_TO = 0.86
const SIDE_LONG = 26
const SIDE_LONG_RANGE = 22
const SIDE_LEAST = 0.45
const SIDE_OUT = 1.15
const SIDE_DOWN = 0.75
const SIDE_W = 0.5
const SIDE_STATIONS = 14
const HAIRS = 2
const HAIR_LONG = 10
const HAIR_LONG_RANGE = 9
const HAIR_W = 1.1
const HAIR_STATIONS = 9
const BEND = 0.2
const BENT_BY = 0.7
const UNEVEN = 0.3

/**
 * Creates the root (none till settle).
 * @param {Object} k - Kaplay instance
 * @param {{skin: Object, tail: Object, room: number}} look - Its painted skins' atlas tiles (forest-valera-picture.js load)
 * @returns {Object} Root inst
 */
export function create(k, { skin, tail, room }) {
  const count = PLANT.lap + PLANT.stations
  const hairs = Array.from({ length: SIDES * HAIRS }, () => ({ tiles: [skin], count: HAIR_STATIONS, from: HALF }))
  const sides = Array.from({ length: SIDES }, () => ({ tiles: [skin], count: SIDE_STATIONS, from: SIDE_FROM }))
  return {
    strips: StripBundle.create(k, [...hairs, ...sides, { tiles: [tail], count }]),
    line: Array.from({ length: count }, () => ({ x: 0, y: 0, w: 0 })),
    room,
    bent: 1,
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
 * @param {{x: number, y: number, over: number, lap: Array<{x: number, y: number, w: number}>}} top - World point it goes down from, the tail's points before it and which way over the tail lies (the body's entry)
 * @param {number} grown - 0 (none) … 1
 * @param {number} spear - How long it is as it begins (px)
 */
export function onDraw(inst, top, grown, spear) {
  if (grown <= 0) return
  inst.bent = Math.min(1, grown / BENT_BY)
  inst.roots.forEach((root, i) => {
    if (!root.parent) return layMain(inst, root, i, mix(spear, inst.long, grown), top)
    layGrown(inst.line, 0, root, grown * inst.long - root.from, top, inst.bent)
    StripBundle.lay(inst.strips, i, inst.line, root.lit)
  })
  StripBundle.onDraw(inst.strips)
}

/**
 * A place inside the grown root, or in the soil beyond the tip of one.
 * @param {{x: number, y: number}} top - World point it goes down from
 * @param {Object} root - One of the inst's roots
 * @param {number} s - Px along it from where it leaves its parent
 * @param {{x: number, y: number, nx: number, ny: number, w: number}} out - Filled with the world point, the way across the root there and its breadth
 */
export function placeOn(top, { way, w }, s, out) {
  const long = way.at(-1).s
  const next = way.findIndex(p => p.s > s)
  const i = next < 0 ? way.length - 1 : Math.max(1, next)
  const a = way[i - 1]
  const b = way[i]
  const step = Math.max(Number.EPSILON, b.s - a.s)
  const u = (s - a.s) / step
  out.x = top.x + mix(a.x, b.x, u)
  out.y = top.y + mix(a.y, b.y, u)
  out.nx = (b.y - a.y) / step
  out.ny = (a.x - b.x) / step
  out.w = mix(TIP_W, w, Math.max(0, 1 - s / long) ** PLANT.thin)
}
//
// The root itself: the tail's last points, then its own way on from them.
//
function layMain({ line, strips, room, bent }, root, i, reach, { x, y, lap, over }) {
  lap.forEach((p, n) => {
    line[n].x = p.x
    line[n].y = p.y
    line[n].w = p.w * room
  })
  root.w = lap.at(-1).w
  layGrown(line, lap.length, root, reach, { x, y }, bent)
  for (let n = lap.length; n < line.length; n++) line[n].w *= room
  StripBundle.lay(strips, i, line, -over)
}
//
// The root and all that leaves it, in the order they are drawn (hairs, side
// roots, the root itself): each its way from the top, its width, and how far
// the tip has come when it starts (`from`), the one it leaves (`parent`, none for
// the root itself), how far along that (`at`) and how far aside of the top it leaves
// the root itself (`hangs`).
//
function groundRoots(lean, deep) {
  const phase = Math.random() * TAU
  const main = { from: 0, w: W, parent: null, at: 0, hangs: 0, way: measured(Array.from({ length: PLANT.stations }, (_, i) => mainAt(i / (PLANT.stations - 1), phase, lean, deep))) }
  const sides = Array.from({ length: SIDES }, (_, i) => sideRoot(main, i))
  const hairs = sides.flatMap(side => Array.from({ length: HAIRS }, (_, i) => hairRoot(side, i)))
  return [...hairs, ...sides, main]
}
function mainAt(u, phase, lean, deep) {
  const down = u * deep
  const sway = Math.sin(phase + down / WAVE * TAU) - Math.sin(phase) + UNEVEN * (Math.sin(phase * 2 + down / FINE_WAVE * TAU) - Math.sin(phase * 2))
  const aside = down - LEAN_AFTER * (1 - Math.exp(-down / LEAN_AFTER))
  return { x: sway * WANDER * Math.min(1, u * 2) + lean * aside, y: down }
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
  const next = from.way[Math.min(from.way.length - 1, at + 1)]
  const along = Math.atan2(next.x - start.x, next.y - start.y)
  const out = SIDE_OUT * (1 + (Math.random() - HALF) * UNEVEN * 2)
  const waves = Math.random() * TAU
  const step = long / (stations - 1)
  const way = [{ x: start.x, y: start.y }]
  for (let i = 1; i < stations; i++) {
    const u = i / (stations - 1)
    const off = 1 - Math.exp(-u / BEND)
    const turn = along + (dir * (out - down * u) + Math.sin(waves + u * TAU) * UNEVEN - along) * off
    const last = way.at(-1)
    way.push({ x: last.x + Math.sin(turn) * step, y: last.y + Math.cos(turn) * step })
  }
  return { from: from.from + start.s, w, parent: from, at: start.s, hangs: from.parent ? from.hangs : start.x, lit: dir > 0 ? 1 : -1, way: measured(way) }
}
//
// A root's stations with `reach` px of it grown, from the line's station `first`
// on: those past its tip lie on the tip, and it is thin there wherever that is.
// What leaves another is thinner while it is short; the root itself is ever as
// thick at its top as the tail there. `bent`: how far it has gone from straight down to
// its own way.
//
function layGrown(line, first, { way, w, parent, hangs }, reach, top, bent) {
  const long = way.at(-1).s
  const shown = Math.max(0, Math.min(long, reach))
  const thick = parent ? w * Math.min(1, HALF + HALF * shown / long) : w
  for (let i = 0; i < way.length; i++) {
    const p = way[i]
    const q = p.s > shown ? pointAt(way, shown) : p
    const left = shown > 0 ? Math.max(0, 1 - p.s / shown) : 0
    const out = line[first + i]
    out.x = top.x + (parent ? q.x - hangs * (1 - bent) : q.x * bent)
    out.y = top.y + q.y
    out.w = p.s > shown || shown <= 0 ? 0 : mix(TIP_W, thick, left ** PLANT.thin)
  }
}
