import * as FpsCounter from '../../../utils/fps-counter.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Slug from '../components/cave-slug.js'
import * as Atlas from '../utils/cave-atlas.js'
//
// Dev scene for the slug (/?scene=dev-cave-slug): a few test floors (a
// level one ending in an edge, a slope, a long low one) and SLUGS slugs on
// them — creeping, resting, looking at an edge and turning there; a
// pusher (a stand-in for the hero, PUSH_FROM s in, PUSH_SPEED px/s) shoves
// the first one over its floor's edge, and it falls to the floor under it
// and lands. The view is CAM_SCALE times the world, on CAM_AT; the FPS
// counter shows how the slugs cost. Not reachable from the game; Escape
// goes back to the menu.
//
const SCENE_NAME = 'dev-cave-slug'
const FLOORS = [
  { x1: 200, x2: 900, y1: 600, y2: 600 },
  { x1: 1000, x2: 1500, y1: 650, y2: 540 },
  { x1: 100, x2: 1800, y1: 820, y2: 820 }
]
const SLUGS = [
  { floor: 0, x: 600, dir: 1 },
  { floor: 1, x: 1250, dir: -1 },
  { floor: 2, x: 400, dir: 1, x1: 250, x2: 700 },
  { floor: 2, x: 1300, dir: -1 },
  { floor: 2, x: 1600, dir: 1 }
]
const PUSH_FROM = 6
const PUSH_START = 420
const PUSH_SPEED = 45
const PUSH_R = 6
const FLOOR_DEPTH = 60
const CAM_AT = { x: 900, y: 680 }
const CAM_SCALE = 1.4

/**
 * Registers the slug's dev scene.
 * @param {Object} k - Kaplay instance
 */
export function sceneCaveSlugDev(k) {
  k.scene(SCENE_NAME, () => {
    const inst = { k, slugs: [], pusher: { x: PUSH_START, feet: FLOORS[0].y1, vx: 0 }, t: 0, fps: FpsCounter.create({ k, fpsOnly: true }), soil: getRGB(k, CAVE_CFG.colors.devSoil), mark: getRGB(k, CAVE_CFG.colors.slime) }
    FpsCounter.pinScreenFixed(inst.fps)
    k.setBackground(getRGB(k, CAVE_CFG.colors.frame))
    k.camPos(CAM_AT.x, CAM_AT.y)
    k.camScale(CAM_SCALE)
    Atlas.load().then(() => build(inst))
    k.onUpdate(() => onUpdate(inst))
    k.onDraw(() => onDraw(inst))
    k.onKeyPress('escape', () => k.go('menu'))
  })
}
//
// The slugs, once the cave's pictures are in.
//
function build(inst) {
  inst.slugs = SLUGS.map((spot, i) => Slug.create({ k: inst.k, support: FLOORS[spot.floor], surface, landing, x: spot.x, x1: spot.x1, x2: spot.x2, dir: spot.dir, seed: i }))
}
function onUpdate(inst) {
  const dt = inst.k.dt()
  inst.t += dt
  FpsCounter.onUpdate(inst.fps)
  const pushing = inst.t > PUSH_FROM && inst.pusher.x < FLOORS[0].x2
  inst.pusher.vx = pushing ? PUSH_SPEED : 0
  inst.pusher.x += inst.pusher.vx * dt
  inst.slugs.forEach((slug, i) => Slug.onUpdate(slug, dt, i === 0 ? inst.pusher : null))
}
function onDraw(inst) {
  const k = inst.k
  FLOORS.forEach(f => k.drawPolygon({ pts: [k.vec2(f.x1, f.y1), k.vec2(f.x2, f.y2), k.vec2(f.x2, f.y2 + FLOOR_DEPTH), k.vec2(f.x1, f.y1 + FLOOR_DEPTH)], color: inst.soil }))
  inst.slugs.forEach(Slug.onDraw)
  k.drawCircle({ pos: k.vec2(inst.pusher.x, inst.pusher.feet - PUSH_R), radius: PUSH_R, color: inst.mark })
}
//
// A test floor's top at a world X (null off its ends), and what a falling
// slug comes down on.
//
function surface(f, x) {
  return x < f.x1 || x > f.x2 ? null : f.y1 + (f.y2 - f.y1) * (x - f.x1) / (f.x2 - f.x1)
}
function landing(x, y1, y2) {
  const f = FLOORS.find(floor => {
    const y = surface(floor, x)
    return y !== null && y >= y1 && y <= y2
  })
  return f ? { support: f, y: surface(f, x) } : null
}
