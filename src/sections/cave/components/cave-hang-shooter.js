import * as ThornShooter from './cave-thorn-shooter.js'
//
// A thorn shooter hanging head down from the soil over the stakes' hall
// (Layout.HANG_SHOOTER): the corridor's own kin (cave-thorn-shooter.js), living
// in a world turned over about its foot's line — what it asks of the world
// and what it tells it go through here, turned over and back (y: its foot's
// twice, less y; an angle: the other way) —, and drawn turned over too
// (`hangs`). It minds the hero alone, and withers never.
//

/**
 * Creates the hanging thorn shooter.
 * @param {Object} cfg - As ThornShooter.create, in the world's own points, but:
 * @param {(out: {x: number, y: number}) => boolean} cfg.heroAt - Where the hero is and his pace along (written to out: x, y, vx); false: there is none
 * @param {(x: number, y: number, a: number) => boolean} cfg.strike - Whether a fang's tip hits the hero there (the level sees to what it does)
 * @returns {Object} Hanging shooter inst
 */
export function create(cfg) {
  const inst = { turn: cfg.y * 2, hero: { x: 0, y: 0, vx: 0 }, view: { left: 0, right: 0, top: 0, bottom: 0 }, cfg, shooter: null }
  inst.shooter = ThornShooter.create({
    k: cfg.k,
    x: cfg.x,
    y: cfg.y,
    scale: cfg.scale,
    seed: cfg.seed,
    hangs: true,
    findAround: (x, y, r, out) => findHero(inst, x, y, r, out),
    isClear: (x1, y1, x2, y2) => cfg.isClear(x1, inst.turn - y1, x2, inst.turn - y2),
    isSolid: (x, y) => cfg.isSolid(x, inst.turn - y),
    isStone: (x, y) => cfg.isStone(x, inst.turn - y),
    strike: (x, y, a) => cfg.strike(x, inst.turn - y, -a),
    onShoot: (x, y, aimX, aimY) => cfg.onShoot(x, inst.turn - y, aimX, inst.turn - aimY),
    onStick: (x, y) => cfg.onStick(x, inst.turn - y),
    getView: () => turnView(inst)
  })
  return inst
}

/**
 * It watches the hero, aims, shoots; its fangs fly. Call once per frame.
 * @param {Object} inst - Hanging shooter inst
 * @param {number} dt - Seconds since the last frame
 * @param {boolean} isShown - Whether it is there at all (the layers panel)
 */
export function onUpdate(inst, dt, isShown) {
  inst.shooter.hidden = !isShown
  ThornShooter.onUpdate(inst.shooter, dt)
  ThornShooter.onUpdateGroup(inst.shooter.group, dt)
}

/**
 * An impulse has come down its root: it wakes.
 * @param {Object} inst - Hanging shooter inst
 */
export function rouse(inst) {
  ThornShooter.rouse(inst.shooter)
}
//
// The hero, if he is within r px of a point of its own world: how many are
// about it (0 or 1).
//
function findHero(inst, x, y, r, out) {
  const { hero } = inst
  if (!inst.cfg.heroAt(hero)) return 0
  const at = out[0]
  at.x = hero.x
  at.y = inst.turn - hero.y
  at.vx = hero.vx
  at.d = Math.hypot(at.x - x, at.y - y)
  at.who = hero
  at.hero = true
  return at.d <= r ? 1 : 0
}
function turnView(inst) {
  const view = inst.cfg.getView()
  inst.view.left = view.left
  inst.view.right = view.right
  inst.view.top = inst.turn - view.bottom
  inst.view.bottom = inst.turn - view.top
  return inst.view
}
