import * as Hero from '../../../components/hero.js'
import * as TreeBirds from './tree-birds.js'
//
// Once the hero has stood still for long a little bird of the trees (tree-birds.js) that flies by, or sits not far off, comes
// and sits down on his head, as on a stump: it minds everybody else as ever, but not him. He looks up at it for as
// long as it is there. As he runs or jumps, or whatever else stirs him, it is off in a fright; left alone it
// flies on by itself by and by, and another may come after as long a wait.
//
// WAIT: how long he stands first (s); from how far one comes (px), and how much longer he waits for one on the wing
// before one that sits is asked (s). The bird's feet are SINK px down into his outline; he looks EYES_TO px over them.
//
const WAIT = { least: 7, range: 6 }
const REACH = { flying: 520, sitting: 900 }
const WING_FIRST = 2.5
const SINK = 2
const EYES_TO = 14
const CROWN = { up: 1, round: 0 }

/**
 * Creates it, with nobody on his head.
 * @param {Object} birds - Tree birds inst
 * @returns {Object} Head bird inst
 */
export function create(birds) {
  const inst = { birds, hero: null, shape: Hero.newShape(), stood: 0, wait: waitAnew(), perch: null, eyesTo: { x: 0, y: 0 } }
  inst.perch = TreeBirds.newPerch(out => crownAt(inst, out))
  return inst
}

/**
 * Runs it on, before the birds' own update.
 * @param {Object} inst - Head bird inst
 * @param {Object|null} hero - Hero inst while a bird may sit on him (null: he runs, jumps, shakes himself or is not there)
 * @param {number} dt - Frame delta
 * @param {Array<{x: number, y: number}>} dangers - What the birds are afraid of
 * @param {{x: number, y: number}|null} heroPos - Which of them is he
 */
export function onUpdate(inst, hero, dt, dangers, heroPos) {
  const { birds, perch } = inst
  inst.hero = hero ?? inst.hero
  perch.friend = heroPos
  if (perch.bird) {
    inst.stood = 0
    hero || TreeBirds.startleOff(birds, perch, dangers)
    return
  }
  inst.stood = hero ? inst.stood + dt : 0
  if (inst.stood < inst.wait) return
  const sitting = inst.stood > inst.wait + WING_FIRST ? REACH.sitting : 0
  if (TreeBirds.invite(birds, perch, REACH.flying, sitting, dangers)) inst.wait = waitAnew()
}

/**
 * Whether one sits on his head or is on its way there.
 * @param {Object|null} inst - Head bird inst
 * @returns {boolean}
 */
export function isOn(inst) {
  return Boolean(inst?.perch.bird)
}

/**
 * What he looks at: the bird on his head.
 * @param {Object|null} inst - Head bird inst
 * @returns {{x: number, y: number}|null}
 */
export function lookAt(inst) {
  if (!inst || !TreeBirds.sitsOn(inst.perch)) return null
  crownAt(inst, inst.eyesTo)
  inst.eyesTo.y -= EYES_TO
  return inst.eyesTo
}
//
// The top of his head as he is now; while he is gone, where it was.
//
function crownAt({ hero, shape, perch }, out) {
  if (hero?.character?.exists?.()) {
    Hero.shapeNow(hero, shape)
    Hero.spotRound(shape, CROWN.up, CROWN.round, out)
    perch.x = out.x
    perch.y = out.y + SINK
  }
  out.x = perch.x
  out.y = perch.y
}
function waitAnew() {
  return WAIT.least + Math.random() * WAIT.range
}
