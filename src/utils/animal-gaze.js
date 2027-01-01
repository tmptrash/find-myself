import * as Hero from '../components/hero.js'
//
// What a level's hero looks at of his own accord, with nothing else to look at: the nearest animal
// on the screen that nothing solid hides from him. Standing, he only turns his eyes to it (Hero.setLookAtPos), and all
// else comes before that: what winks at him, what he turns to (look-spots.js), what crawls on him, his dreams and
// thoughts, shaking himself. On his way he looks at one that is before him (seenAhead: for Hero.setGaze, after all
// the rest). Which one is the nearest is asked every CHOOSE s; he stays with the one he has till another is nearer than
// KEEP of its distance. At one that tires him (`isTiring`) he looks for TIRING.look s, then at the player for TIRING.rest s.
// With none about his eyes wander.
//
const CHOOSE = 0.2
const KEEP = 0.75
const TIRING = { look: 4, rest: 1 }

/**
 * Creates the gaze.
 * @param {Object} cfg
 * @param {(consider: (animal: Object, x: number, y: number, reach?: number) => void) => void} cfg.tell - Tells of every animal there is: which, its head's world point, from how far he minds it (any)
 * @param {(x1: number, y1: number, x2: number, y2: number) => boolean} [cfg.isClear] - Whether nothing hides a point from another
 * @param {(animal: Object) => boolean} [cfg.isTiring] - Whether he looks away from this one now and then
 * @returns {Object} Gaze inst
 */
export function create({ tell, isClear = null, isTiring = null }) {
  const inst = { tell, isClear, isTiring, consider: null, chooseIn: 0, timer: 0, kept: null, chosen: null, isSeen: false, isAhead: false, far: Infinity, hero: null, view: null, spot: { x: 0, y: 0 } }
  inst.consider = consider.bind(null, inst)
  return inst
}

/**
 * Chooses what he looks at and, while he stands, points his eyes there.
 * @param {Object} inst - Gaze inst
 * @param {Object} hero - Hero inst
 * @param {boolean} still - Whether he stands still
 * @param {{left: number, right: number, top: number, bottom: number}} view - The world rect that shows
 */
export function onUpdate(inst, hero, still, view) {
  const pos = Hero.isShaking(hero) ? null : hero.character?.pos ?? null
  const dt = hero.k.dt()
  inst.hero = pos
  inst.view = view
  inst.chooseIn -= dt
  const isChoosing = inst.chooseIn <= 0
  isChoosing && chooseAnew(inst)
  inst.isSeen = false
  pos && inst.tell(inst.consider)
  inst.kept = null
  if (!inst.isSeen) inst.chosen = null
  const isTiring = Boolean(inst.chosen) && Boolean(inst.isTiring?.(inst.chosen))
  inst.timer = still && isTiring ? (inst.timer + dt) % (TIRING.look + TIRING.rest) : 0
  inst.isAhead = Boolean(inst.chosen) && !still && !isTiring && (inst.spot.x - pos.x) * hero.direction > 0
  Hero.setLookAtPos(hero, still && inst.chosen ? lookSpot(inst) : null)
}

/**
 * The animal he looks at on his way.
 * @param {Object} inst - Gaze inst
 * @returns {{x: number, y: number}|null}
 */
export function seenAhead({ isAhead, spot }) {
  return isAhead ? spot : null
}
//
// Time to look round: the one he has is but one of them all now (`kept`).
//
function chooseAnew(inst) {
  inst.chooseIn = CHOOSE
  inst.kept = inst.chosen ?? inst
  inst.chosen = null
  inst.far = Infinity
}
//
// Resting from what tires him he looks at his own place: his pupils in the middle, at the player.
//
function lookSpot({ timer, spot, hero }) {
  return timer < TIRING.look ? spot : hero
}
//
// One animal: where it is now if he looks at it, else, as he looks round, whether it is the nearest so far.
//
function consider(inst, animal, x, y, reach = Infinity) {
  const { kept, hero, view, spot, isClear } = inst
  if (x < view.left || x > view.right || y < view.top || y > view.bottom) return
  if (kept) {
    const off = Math.hypot(x - hero.x, y - hero.y)
    const far = off * (animal === kept ? KEEP : 1)
    if (off >= reach || far >= inst.far || (isClear && !isClear(hero.x, hero.y, x, y))) return
    inst.far = far
    inst.chosen = animal
  } else if (animal !== inst.chosen) return
  inst.isSeen = true
  spot.x = x
  spot.y = y
}
