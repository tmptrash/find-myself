import * as Darkness from '../../../utils/darkness.js'
import * as NoMouse from '../../../utils/no-mouse.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Surface from '../utils/cave-surface.js'
//
// The dark corridor past the chamber's stalk-eyes (Layout.DARK), lit by
// what lives there (src/utils/darkness.js does the dark and its light):
// - its map: Layout.DARK's outline, coming in over the entrance from
//   `clear` to `full` and deepening from `full` to `deep` (eased), the
//   cave's soil blocking light;
// - every glowing aphid a light APHID_REACH px round, APHID_POWER strong,
//   in its glow's muted turquoise, wavering APHID_FLICKER of that (its own
//   breath: its phase); the hero a faint one of his own (HERO_REACH,
//   HERO_POWER) — enough to see him, not the way;
// - for trying it out (`?darklight=1` in the URL only; the game takes no
//   mouse otherwise): a light as an aphid's (TEST_REACH, TEST_POWER) going
//   to and fro along the corridor TEST_LIFT px over its floor between
//   TEST_FROM and TEST_TO at TEST_SPEED px/s, a click leaving another one
//   where it is, CLEAR_KEY taking those away again.
//
const APHID_REACH = 240
const APHID_POWER = 1.4
const APHID_FLICKER = 0.12
const HERO_REACH = 64
const HERO_POWER = 0.55
const TEST_REACH = 240
const TEST_POWER = 1.4
const TEST_FLICKER = 0.12
const TEST_LIFT = 40
const TEST_FROM = 380
const TEST_TO = 2860
const TEST_SPEED = 70
const CLEAR_KEY = 'k'
const URL_FLAG = 'darklight'
const FLAG_ON = '1'
const FLOOR = Layout.PLATFORMS.find(p => p.id === 'passage')
const C = CAVE_CFG.dark
const D = Layout.DARK
const AREA = {
  id: 'cave0-corridor',
  x: D.x1,
  y: D.y1,
  w: D.x2 - D.x1,
  h: D.y2 - D.y1,
  outline: D.outline,
  feather: D.feather,
  coverAt: x => 1 - ramp(D.full, D.clear, x),
  depthAt: x => ramp(D.full, D.deep, x),
  solidAt: (x, y) => Surface.isSoil(x, y)
}

/**
 * The corridor's dark and its lights.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw layer (over the world, under the HUD)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => Array<{x: number, y: number, live: boolean, phase: number}>} cfg.aphids - The glowing aphids (none while they are hidden)
 * @param {() => {x: number, y: number}|null} cfg.heroAt - The hero's middle (null: not about)
 * @param {(out: Array<{x: number, y: number, r: number}>) => number} cfg.shades - Writes the bodies throwing shadows; how many
 * @param {() => number} cfg.ambient - How much light the aphids come into it bring to all of it (0 … 1)
 * @returns {Object} Dark inst
 */
export function create(cfg) {
  const { k } = cfg
  const inst = {
    k,
    aphids: cfg.aphids,
    heroAt: cfg.heroAt,
    lit: [],
    pool: [],
    hero: Darkness.makeLight({ x: 0, y: 0, r: HERO_REACH, power: HERO_POWER, color: C.hero }),
    test: null,
    testWay: 1,
    dropped: [],
    stopPress: null,
    dark: null
  }
  inst.dark = Darkness.create({
    k,
    z: cfg.z,
    area: AREA,
    look: { near: C.near, far: C.far, tint: C.tint, air: C.air, ambient: C.ambient },
    lights: () => lightsOf(inst),
    shades: cfg.shades,
    ambient: cfg.ambient,
    getView: cfg.getView
  })
  new URLSearchParams(window.location.search).get(URL_FLAG) === FLAG_ON && startTest(inst)
  return inst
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
// pool, one a slot), the hero's, the pointer's while trying it out.
//
function lightsOf(inst) {
  const lit = inst.lit
  lit.length = 0
  const aphids = inst.aphids()
  for (let i = 0; i < aphids.length; i++) aphids[i].live && lit.push(aphidLight(inst, lit.length, aphids[i]))
  const hero = inst.heroAt()
  hero && lit.push(placed(inst.hero, hero.x, hero.y))
  inst.test && lit.push(inst.test)
  return lit
}
function aphidLight(inst, n, aphid) {
  inst.pool[n] ??= Darkness.makeLight({ x: 0, y: 0, r: APHID_REACH, power: APHID_POWER, color: C.aphid, flicker: APHID_FLICKER })
  inst.pool[n].seed = aphid.phase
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
function ramp(from, to, x) {
  const u = Math.max(0, Math.min(1, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
