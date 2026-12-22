import * as Fright from './predator-fright.js'
//
// The centipede's eye and mood: one large eye with a vertical pupil that
// runs about.
//
// The pupil darts between look targets in saccades and locks onto the hero
// once the creature has noticed him, or onto a bomb burst that frightened it
// (predator-fright.js). Its rage (inst.anger, 0..1, by state,
// eased at ANGER_EASE per second) makes the back plates bristle; the eye itself
// stays wide open.
//
const SPOTS = [
  { x: 1, y: -0.1 },
  { x: 0.2, y: 0.8 },
  { x: -0.7, y: 0.15 },
  { x: 0.6, y: -0.7 },
  { x: -0.2, y: 0.9 },
  { x: 0.9, y: 0.4 }
]
const ANGER_BY_STATE = { stalk: 0.5, hunt: 0.85, lunge: 1 }
const ANGER_EASE = 10

/**
 * @param {Object} inst
 */
export function initEyes(inst) {
  inst.anger = 0
  inst.eyes = [
    { ox: 4.2, oy: -3.6, bias: 0.15, hold: 0.12, px: 0.2, py: -0.15 }
  ]
}

/**
 * @param {Object} inst
 * @param {number} dt
 * @param {{ x: number, y: number }|null} hero
 */
export function tickEyes(inst, dt, hero) {
  inst.anger += ((ANGER_BY_STATE[inst.state] ?? 0) - inst.anger) * Math.min(1, dt * ANGER_EASE)
  const lock = inst.state === 'stalk' || inst.state === 'hunt' || inst.state === 'lunge' || inst.state === 'feast'
  inst.eyes.forEach(eye => {
    if (inst.state === Fright.STATE) {
      eye.px = Math.sign(inst.fright.fromX - inst.x) * inst.dir
      eye.py = 0
      return
    }
    if (lock && hero) {
      const dx = hero.x - inst.x
      const dy = (hero.y - 16) - inst.segments[0].y
      const len = Math.hypot(dx, dy) || 1
      eye.px = (dx / len) * 1.05 * inst.dir + eye.bias * 0.35
      eye.py = (dy / len) * 0.85
      return
    }
    eye.hold -= dt
    if (eye.hold > 0) return
    const spot = SPOTS[Math.floor(Math.random() * SPOTS.length)]
    eye.px = spot.x * (0.55 + Math.abs(eye.bias))
    eye.py = spot.y * (0.4 + Math.random() * 0.5)
    eye.hold = Math.random() < 0.25
      ? 0.04 + Math.random() * 0.05
      : 0.12 + Math.random() * 0.38
  })
}
