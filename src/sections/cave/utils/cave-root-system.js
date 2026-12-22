import { CAVE_CFG } from '../cfg.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as StalkRoots from '../components/cave-stalk-roots.js'
import * as ThornShooter from '../components/cave-thorn-shooter.js'
import * as Burrow from './cave-burrow.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// The roots of all the thorn shooters and stalk-eyes run into the cave's one
// root system. Each looks for its way among those laid before it, so they
// are always laid all of them and in one order: the level and the menu's
// picture of it (cave-menu-bg.js) then have the same roots.
//
// The depths' stalk-eye's root's branch to the red pool lies under it in
// one layer (underPool): from POOL_LAYER.out px short of its left bank to
// as far past its right, a knot every POOL_LAYER.step px, POOL_LAYER.under
// px under its bed — hugging the bowl —, then on down into the soil past
// it (POOL_LAYER.tail: px on from the last of those) where it thins out.
//
const POOL_LAYER = { out: 30, step: 36, under: 14, tail: [{ x: 50, y: 30 }, { x: 115, y: 58 }] }
//
// The depths' stalk-eye's own root goes straight down from its foot,
// across the painted pit's way under the floor (a woodlouse there gnaws
// it: Burrow.pitFloorUnder), bending away to the right, in through the left
// wall of the pit's pocket and out of it by its floor — where another can
// gnaw it — (ROOT_WAY: px off its foot across, under the pit's lowest point;
// pitRootVia), then into the root system's line there;
// its branch to the red pool round under and past the pit's pocket
// (PIT_BRANCH_WAY, world points), never through it.
//
const ROOT_WAY = [{ x: 3, y: -140 }, { x: 13, y: -100 }, { x: 34, y: -66 }, { x: 64, y: -38 }, { x: 100, y: -19 }, { x: 146, y: 2 }, { x: 205, y: 30 }]
const PIT_BRANCH_WAY = [{ x: 2160, y: 2868 }, { x: 2320, y: 2800 }]

/**
 * Lays the roots of every shooter and stalk-eye into the root system.
 * @param {Object} cfg - What every one of them is made with (StalkRoots.create: k, z, net, getView, getHeroPos, isShown, drawn), and:
 * @param {(i: number) => void} [cfg.onShooterPulse] - An impulse has come to the i-th shooter's foot
 * @param {(i: number) => void} [cfg.onEyePulse] - An impulse has come to the i-th stalk-eye's foot
 * @returns {{shooters: Array<Object>, eyes: Array<Object>}} Their roots, in the order of Layout.THORN_SHOOTERS and Layout.STALK_EYES
 */
export function create(cfg) {
  const { onShooterPulse, onEyePulse, ...common } = cfg
  const shooters = Layout.THORN_SHOOTERS.map((spot, i) => StalkRoots.create({
    ...common,
    ...rootOf(spot, ThornShooter.widthAt(spot.scale)),
    dries: StalkRoots.DRIES.SHOOTERS,
    onPulse: () => onShooterPulse?.(i)
  }))
  StalkRoots.bond(cfg.net, shooters[0], shooters[1])
  const eyes = Layout.STALK_EYES.map((spot, i) => StalkRoots.create({
    ...common,
    ...rootOf(spot, StalkEye.widthAt(spot.scale)),
    ...(spot.pit ? pitRoot(spot) : null),
    onPulse: () => onEyePulse?.(i)
  }))
  return { shooters, eyes }
}

/**
 * A creature's foot: its spot's x on the top of the platform it names.
 * @param {{x: number, on: string}} spot - A spot of the layout
 * @returns {{x: number, y: number}}
 */
export function rootedOn(spot) {
  return { x: spot.x, y: Ground.topAt(Layout.PLATFORMS.find(p => p.id === spot.on), spot.x) }
}
function rootOf(spot, width) {
  return { ...rootedOn(spot), width, seed: spot.seed, on: spot.on }
}
//
// What is the depths' stalk-eye's root's own.
//
function pitRoot(spot) {
  return { dries: StalkRoots.DRIES.PIT, via: pitRootVia(spot), branchTo: [...PIT_BRANCH_WAY, ...underPool()], inks: CAVE_CFG.redEye, unseen: true }
}
//
// Where it goes down through (see ROOT_WAY).
//
function pitRootVia(spot) {
  const { x } = rootedOn(spot)
  const bottom = Burrow.pitBottom()
  return ROOT_WAY.map(at => ({ x: x + at.x, y: bottom + at.y }))
}
//
// The knots of its branch's layer under the red pool (see POOL_LAYER).
//
function underPool() {
  const pool = Layout.GLOW_POOL
  const on = Layout.PLATFORMS.find(p => p.id === pool.on)
  const x1 = pool.x1 - POOL_LAYER.out
  const n = Math.round((pool.x2 + POOL_LAYER.out - x1) / POOL_LAYER.step)
  const layer = Array.from({ length: n + 1 }, (_, i) => underBed(on, x1 + i * (pool.x2 + POOL_LAYER.out - x1) / n))
  const last = layer[n]
  return [...layer, ...POOL_LAYER.tail.map(p => ({ x: last.x + p.x, y: last.y + p.y }))]
}
function underBed(on, x) {
  return { x, y: Platform.surfaceAt(on, x) + POOL_LAYER.under }
}
