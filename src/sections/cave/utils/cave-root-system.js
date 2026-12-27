import { CAVE_CFG } from '../cfg.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as StalkRoots from '../components/cave-stalk-roots.js'
import * as ThornShooter from '../components/cave-thorn-shooter.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Surface from './cave-surface.js'
//
// The roots of all the thorn shooters and stalk-eyes run into the cave's one
// root system. Each looks for its way among those laid before it, so they
// are always laid all of them and in one order: the level and the menu's
// picture of it (cave-menu-bg.js) then have the same roots.
//
// The depths' stalk-eye's own root is red: from its foot it goes
// down across the painted pit's upper way — the woodlice there gnaw it
// (Layout.PIT gnawX) — and straight on to the red pool (ROOT_WAY, world
// points), then under that in one layer (underPool): from POOL_LAYER.out px
// short of its left bank to as far past its right, a knot every
// POOL_LAYER.step px, POOL_LAYER.under px under its bed — hugging the bowl —,
// then on down into the soil past it (POOL_LAYER.tail: px on from the last of
// those) where it thins out. Past where it is gnawed a root as red runs off
// it down round the burrow into the depths' line (PIT_JOIN): only there it is
// the system's brown.
//
const ROOT_WAY = [{ x: 1040, y: 2450 }, { x: 1070, y: 2530 }, { x: 1122, y: 2598 }, { x: 1180, y: 2642 }, { x: 1238, y: 2692 }, { x: 1330, y: 2722 }, { x: 1450, y: 2724 }, { x: 1570, y: 2704 }, { x: 1670, y: 2670 }]
const PIT_JOIN = { line: 'depths', way: [{ x: 1244, y: 2691 }, { x: 1262, y: 2745 }, { x: 1248, y: 2805 }, { x: 1231, y: 2862 }, { x: 1244, y: 2920 }, { x: 1228, y: 2980 }, { x: 1196, y: 3024 }] }
const POOL_LAYER = { out: 30, step: 36, under: 14, tail: [{ x: 50, y: 30 }, { x: 115, y: 58 }] }

/**
 * Lays the roots of every shooter and stalk-eye into the root system.
 * @param {Object} cfg - What every one of them is made with (StalkRoots.create: k, z, net, getView, getHeroPos, isShown, drawn), and:
 * @param {(i: number) => void} [cfg.onShooterPulse] - An impulse has come to the i-th shooter's foot
 * @param {(i: number) => void} [cfg.onEyePulse] - An impulse has come to the i-th stalk-eye's foot
 * @param {() => void} [cfg.onHangPulse] - An impulse has come to the hanging shooter's foot
 * @returns {{shooters: Array<Object>, eyes: Array<Object>, hang: Object}} Their roots, in the order of Layout.THORN_SHOOTERS and Layout.STALK_EYES, and the hanging shooter's
 */
export function create(cfg) {
  const { onShooterPulse, onEyePulse, onHangPulse, ...common } = cfg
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
    ...(spot.pit ? pitRoot() : null),
    onPulse: () => onEyePulse?.(i)
  }))
  const { x, scale, seed, on, way } = Layout.HANG_SHOOTER
  const hang = StalkRoots.create({ ...common, x, y: hangsAt().y, width: ThornShooter.widthAt(scale), seed, on, way, hangs: true, onPulse: () => onHangPulse?.() })
  StalkRoots.join(cfg.net, eyes[Layout.STALK_EYES.findIndex(spot => spot.pit)], PIT_JOIN.line, PIT_JOIN.way)
  return { shooters, eyes, hang }
}

/**
 * A creature's foot: its spot's x on the top of the platform it names.
 * @param {{x: number, on: string}} spot - A spot of the layout
 * @returns {{x: number, y: number}}
 */
export function rootedOn(spot) {
  return { x: spot.x, y: Ground.topAt(Layout.PLATFORMS.find(p => p.id === spot.on), spot.x) }
}

/**
 * Where the hanging thorn shooter's foot is (Layout.HANG_SHOOTER): on the
 * underside of the soil it hangs from.
 * @returns {{x: number, y: number}}
 */
export function hangsAt() {
  const { x, on } = Layout.HANG_SHOOTER
  return { x, y: Surface.slabEndAt(Layout.PLATFORMS.find(p => p.id === on), x) }
}
function rootOf(spot, width) {
  return { ...rootedOn(spot), width, seed: spot.seed, on: spot.on }
}
//
// What is the depths' stalk-eye's root's own.
//
function pitRoot() {
  return { dries: StalkRoots.DRIES.PIT, way: [...ROOT_WAY, ...underPool()], inks: CAVE_CFG.redEye, unseen: true }
}
//
// The knots of its layer under the red pool (see POOL_LAYER).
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
