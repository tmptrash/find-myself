import { CFG } from '../../../cfg.js'
import * as BentPlant from '../../../utils/bent-plant.js'
import * as Fish from '../components/cave-fish.js'
import * as Haggy from '../components/cave-haggy.js'
import * as Lurker from '../components/cave-lurker.js'
import * as Runner from '../components/cave-runner.js'
import * as Eco from './cave-eco.js'
import * as Layout from './cave-layout.js'
//
// What brushes everything that grows in the cave, for the level and for the
// menu's backdrop: the hero and every animal out in it — a newt's whole
// length, the climber's head and each of its hands, the slug's head, the
// lake's fish (their boxes a share of their length), the striders on its
// water, the lurker's head, the trumpeter's throat —, each a box round its point (`half` px either side, `up`
// px over and `down` px under it), its pace read off how far it went since the
// last frame (none past PACE_SNAP: put elsewhere at once), the pace that
// pushes a plant hardest (`full`, px/s: it pushes with all its weight only at
// its own run), how hard it knocks a stalk or bends a small plant then
// (`weight`, 1: as he does), and a small plant alone (`force`, when it is not
// the same: a fish). Only those within NEAR px of the view are listed (begin's
// `view`): what grows out of sight is not seen swaying, a touch that far off is
// not heard (CFG.audio.hear.hop), and every plant looked through every animal
// of the cave each frame.
//
export const PACE_SNAP = 60
const NEAR = 320
export const BRUSH = {
  hero: { half: 14, up: 32, down: Layout.HERO_FEET_DY, full: CFG.game.moveSpeed, weight: 1 },
  [Eco.KINDS.BLIND_NEWT]: { half: 66, up: 10, down: 14, full: 170, weight: 1 },
  [Eco.KINDS.LOUSE]: { half: 14, up: 9, down: 10, full: 130, weight: 0.35 },
  [Eco.KINDS.GLOW_APHID]: { half: 4, up: 4, down: 4, full: 130, weight: 0.1 },
  hopper: { half: 16, up: 16, down: 24, full: 300, weight: 0.3 },
  runner: { half: 30, up: 40, down: 60, full: 260, weight: 0.7 },
  climber: { half: 30, up: 30, down: 40, full: 200, weight: 1 },
  climberHand: { half: 10, up: 12, down: 10, full: 260, weight: 0.8 },
  slug: { half: 14, up: 18, down: 2, full: 40, weight: 0.4 },
  fly: { half: 4, up: 4, down: 4, full: 320, weight: 0.08 },
  strider: { half: 20, up: 8, down: 10, full: 160, weight: 0.3 },
  lurker: { half: 22, up: 22, down: 22, full: 240, weight: 0.8 },
  trumpet: { half: 30, up: 70, down: 50, full: 120, weight: 0.8 },
  fish: { half: 0.4, up: 0.16, down: 0.16, full: 80, weight: 0.5, force: BentPlant.FISH_FORCE }
}

/**
 * Creates the list of what brushes the plants, empty.
 * @returns {Object} Brushers inst (`bodies`: this frame's, as BentPlant.pushOn and Brush.onUpdate take them)
 */
export function create() {
  return { bodies: [], slots: new WeakMap(), near: { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity } }
}

/**
 * Starts a frame's list (call before the add functions).
 * @param {Object} inst - Brushers inst
 * @param {{left: number, top: number, right: number, bottom: number}|null} [view=null] - The world rect in sight: only what is near it is listed (null: everything)
 */
export function begin(inst, view = null) {
  inst.bodies.length = 0
  inst.near.left = view ? view.left - NEAR : -Infinity
  inst.near.top = view ? view.top - NEAR : -Infinity
  inst.near.right = view ? view.right + NEAR : Infinity
  inst.near.bottom = view ? view.bottom + NEAR : Infinity
}

/**
 * Adds one body: its slot (kept, keyed by it) placed anew.
 * @param {Object} inst - Brushers inst
 * @param {Object} key - Whose body it is
 * @param {Object} box - One of BRUSH
 * @param {number} x - Its point (world)
 * @param {number} y
 * @param {number} dt - Frame time (s)
 * @param {number} [size=1] - The box's size
 */
export function add(inst, key, box, x, y, dt, size = 1) {
  const { near } = inst
  if (x < near.left || x > near.right || y < near.top || y > near.bottom) return
  inst.slots.has(key) || inst.slots.set(key, { x, y, x1: 0, x2: 0, y1: 0, y2: 0, vx: 0, vy: 0, half: 0, full: box.full, weight: box.weight, force: box.force ?? box.weight })
  const slot = inst.slots.get(key)
  const went = dt > 0 && Math.abs(x - slot.x) <= PACE_SNAP && Math.abs(y - slot.y) <= PACE_SNAP
  slot.vx = went ? (x - slot.x) / dt : 0
  slot.vy = went ? (y - slot.y) / dt : 0
  slot.x = x
  slot.y = y
  slot.half = box.half * size
  slot.x1 = x - slot.half
  slot.x2 = x + slot.half
  slot.y1 = y - box.up * size
  slot.y2 = y + box.down * size
  inst.bodies.push(slot)
}

/**
 * Adds the runners that are about.
 * @param {Object} inst - Brushers inst
 * @param {Array<Object>} runners - Runner insts
 * @param {number} dt - Frame time (s)
 */
export function addRunners(inst, runners, dt) {
  runners.forEach(runner => Runner.isAbout(runner) && add(inst, runner, BRUSH.runner, runner.pos.x, runner.pos.y, dt))
}

/**
 * Adds the lake's fish swimming in it.
 * @param {Object} inst - Brushers inst
 * @param {Array<Object>} school - Fish insts
 * @param {number} dt - Frame time (s)
 */
export function addFish(inst, school, dt) {
  school.forEach(fish => {
    const body = Fish.swimmingBody(fish)
    body && add(inst, fish, BRUSH.fish, body.x, body.y, dt, body.len)
  })
}

/**
 * Adds what else lives in the lake and on it: every strider, the lurker's
 * head, the trumpeter's throat as it follows what it watches.
 * @param {Object} inst - Brushers inst
 * @param {Array<Object>|null} striders - Strider insts (null: none shown)
 * @param {Object|null} lurker - The lurker (null: not shown)
 * @param {Object|null} trumpet - The trumpeter (null: not shown)
 * @param {number} dt - Frame time (s)
 */
export function addLake(inst, striders, lurker, trumpet, dt) {
  striders?.forEach(strider => add(inst, strider, BRUSH.strider, strider.x, strider.y, dt))
  const head = lurker && Lurker.headOf(lurker)
  head && add(inst, lurker, BRUSH.lurker, head.x, head.y, dt)
  trumpet && add(inst, trumpet, BRUSH.trumpet, trumpet.x + trumpet.follow, trumpet.bodyTop, dt)
}

/**
 * Adds the blind climber: its head and each of its hands.
 * @param {Object} inst - Brushers inst
 * @param {Object} haggy - The climber
 * @param {number} dt - Frame time (s)
 */
export function addClimber(inst, haggy, dt) {
  if (!haggy.visible) return
  add(inst, haggy, BRUSH.climber, haggy.body.x, haggy.body.y, dt)
  Haggy.forEachHand(haggy, (arm, x, y) => add(inst, arm, BRUSH.climberHand, x, y, dt))
}
