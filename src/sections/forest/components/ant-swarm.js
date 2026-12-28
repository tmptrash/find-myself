import * as Hero from '../../../components/hero.js'
import * as CaveSound from '../../cave/utils/cave-sound.js'
import * as Plan from '../utils/forest-anthill-plan.js'
import * as Anthill from './anthill.js'
import * as Ants from './ants.js'
//
// The anthill defends itself: nobody walks over it or jumps over it. The hero up on its mound (components/anthill.js:
// he climbs it) or low over it, ants pour out of all its holes in no time, run under him faster than he does and climb him,
// legs first, higher and higher, till he is covered with them; then they have him (onCovered: the level kills him). Who has only
// set his foot on it and turns back is let go of: some way off they drop off him one after another, the quicker the more he
// moves, lie dazed a moment and run home into their holes. With more than half of him covered they hold on wherever he runs,
// spread all over him and have him all the same. High over it, off the stalk-eye beside it, he gets past them unseen; and with the
// centipede about they all keep down in their nest.
// These are ants of their own, apart from the ones that go about the forest (components/ants.js,
// which draws them).
//
// They notice him ALARM s after his feet are less than NOTICE px over the ground's line above its slope
// (Anthill.isUpMound): a jump off the ground is never higher. They get on to him with his feet within FEET px of where they are.
//
const FEET = 14
const NOTICE = 118
const ALARM = 0.07
const PHASE = { RUSH: 0, CLIMB: 1, SIT: 2, FALL: 3, HOME: 4 }
//
// So many come a second, so many are out at the most, and so many on him are the end of him. Over HALF of
// them on him he is rid of them no more: TAKEN s later it is the end of him, though no more come. The first
// ones keep to the lowest LOW of his height.
//
const RATE = 190
const MOST = 170
const FULL = 80
const HALF = FULL / 2
const TAKEN = 0.9
const LOW = 0.3
//
// How fast they run and climb (px/s, each by its own share of that), how near his feet they
// start to climb, how far from the mound's middle they still go after him and hold on to him.
//
const RUN = 330
const CLIMB = 190
const PACE = { least: 0.75, range: 0.5 }
const AT_FEET = 9
const CHASE = 210
const STEPS_PER_PX = 0.4
const TURN = 14
//
// His body as they see it (px): his soles under his middle, his height, half his width, how far
// in from his outline they keep; under `legs` they are on one leg or the other.
//
const BODY = { sole: Hero.HERO_FEET_OFFSET_Y, high: 66, half: 17, inset: 0.92, legs: 14, legFrom: 0.45 }
//
// In its place on him an ant creeps about it (px either way, at its own pace, rad/s).
//
const CREEP = { x: 3.2, y: 2.6, pace: 2.4, range: 2 }
const SWAY = 2.2
//
// Farther off each lets go of him by LET_GO a second, by MOVING more as he runs; falling so (px/s,
// px/s²) it lies DAZED s and goes home. He is dead: they sit on him HOLD s, then all fall.
//
const LET_GO = 1.5
const MOVING = { from: 60, more: 2.5 }
const FLING = { x: 70, y: 60, range: 70 }
const FALL = 620
const TUMBLE = 13
const DAZED = { least: 0.3, range: 0.7 }
//
// He is frightened by so many on him. Their patter is heard every PATTER s, the louder
// the more of them there are.
//
const FRIGHT = 8
const PATTER = { every: 0.075, loud: 0.5 }
const MAX_DT = 0.05

/**
 * Creates the swarm, nobody out.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.ants - Ants inst (draws them)
 * @param {{x: number, groundY: number}} cfg.anthill - Anthill inst
 * @param {number} cfg.z - Draw z of those on the mound and the ground
 * @param {number} cfg.heroZ - Draw z of those on the hero
 * @param {Object} cfg.sound - A cave sound bus (its rustles are their patter)
 * @param {number} cfg.hold - How long they stay on him once he is dead (s)
 * @param {() => void} cfg.onCovered - He is covered with them
 * @returns {Object} Swarm inst
 */
export function create({ k, ants, anthill, z, heroZ, sound, hold, onCovered }) {
  const inst = { k, ants, anthill, sound, hold, onCovered, list: [], due: 0, patterIn: 0, body: { x: 0, y: 0, vx: 0 }, dead: 0, taken: 0, felt: 0, isScared: false }
  k.add([k.z(z), { draw: () => onDraw(inst, false) }])
  k.add([k.z(heroZ), { draw: () => onDraw(inst, true) }])
  return inst
}

/**
 * Runs it on.
 * @param {Object|null} inst - Swarm inst
 * @param {Object|null} hero - Hero inst they may go for (null: he is not there for them)
 * @param {number} dt - Frame delta
 * @param {boolean} [isCalm=false] - They keep down in their nest whoever comes
 */
export function onUpdate(inst, hero, dt, isCalm = false) {
  if (!inst) return
  const step = Math.min(dt, MAX_DT)
  const char = hero?.character?.pos ? hero.character : null
  if (step <= 0) return
  char && inst.dead <= 0 && follow(inst, hero, char, step)
  inst.dead > 0 && (inst.dead -= step) <= 0 && inst.list.forEach(ant => isOnHero(ant) && letGo(inst, ant))
  const isOn = Boolean(char) && inst.dead <= 0 && isAtMound(inst, char, step)
  isOn && !isCalm && !inst.ants.isHidden && pourOut(inst, step)
  if (!inst.list.length) return
  const isThere = Boolean(char) || inst.dead > 0
  for (let i = 0; i < inst.list.length; i++) live(inst, inst.list[i], step, isThere, isOn)
  inst.list = inst.list.filter(ant => !ant.isGone)
  const on = countOn(inst)
  scare(inst, hero, on)
  patter(inst, on, step)
  if (!char || inst.dead > 0) {
    inst.taken = 0
    return
  }
  inst.taken > 0 || on <= HALF || takeHim(inst)
  inst.taken > 0 && (inst.taken += step)
  if (on < FULL && inst.taken < TAKEN) return
  inst.taken = 0
  inst.dead = inst.hold
  inst.isScared = false
  inst.onCovered()
}

/**
 * Whether any of them is on the hero, or on its way to him.
 * @param {Object|null} inst - Swarm inst
 * @returns {boolean}
 */
export function isOut(inst) {
  return Boolean(inst?.list.length)
}
//
// Where he is, and how fast he goes.
//
function follow(inst, hero, char, dt) {
  const { body } = inst
  const y = char.pos.y + Hero.bodyDy(hero)
  body.vx = (char.pos.x - body.x) / dt
  body.x = char.pos.x
  body.y = y
}
//
// Whether he is on the mound or low over it and they have noticed him.
//
function isAtMound(inst, char, dt) {
  const { anthill } = inst
  if (!Anthill.isUpMound(anthill, char.pos.x)) {
    inst.felt = 0
    return false
  }
  char.pos.y + BODY.sole > anthill.groundY - NOTICE && (inst.felt += dt)
  return inst.felt >= ALARM
}
function surfaceAt({ x: middle, groundY }, x) {
  return groundY - Plan.heightAt(x - middle)
}
function isOnHero({ phase }) {
  return phase === PHASE.CLIMB || phase === PHASE.SIT
}
function countOn({ list }) {
  let n = 0
  for (let i = 0; i < list.length; i++) list[i].phase === PHASE.SIT && n++
  return n
}
//
// Too many on him to be rid of: those on his legs go on up, all over him.
//
function takeHim(inst) {
  inst.taken = Number.EPSILON
  inst.list.forEach(ant => {
    if (!isOnHero(ant)) return
    ant.up = Math.max(ant.up, Math.random() * BODY.high)
    ant.phase = PHASE.CLIMB
  })
}
//
// More of them, each out of a hole, with its own place on him: the later, the higher.
//
function pourOut(inst, dt) {
  inst.due += RATE * dt
  while (inst.due >= 1 && inst.list.length < MOST) {
    inst.due--
    inst.list.push(newAnt(inst))
  }
  inst.due = Math.min(inst.due, 1)
}
function newAnt({ anthill, list }) {
  const hole = Plan.HOLES[Math.floor(Math.random() * Plan.HOLES.length)]
  const share = -hole.y / Plan.heightAt(hole.x)
  const reached = Math.min(1, (list.length + 1) / FULL)
  const up = Math.random() * BODY.high * Math.max(LOW, reached)
  const side = Math.random() * 2 - 1
  return {
    phase: PHASE.RUSH,
    hole,
    share,
    pace: PACE.least + Math.random() * PACE.range,
    x: anthill.x + hole.x,
    y: anthill.groundY + hole.y,
    heading: Math.random() * Math.PI * 2,
    steps: Math.random() * 4,
    load: Ants.LOAD.NONE,
    shown: 1,
    up,
    side,
    at: 0,
    beat: Math.random() * Math.PI * 2,
    creep: CREEP.pace + Math.random() * CREEP.range,
    vx: 0,
    vy: 0,
    dazed: 0,
    isDown: false,
    isGone: false
  }
}
//
// One of them. `isThere`: he, or what is left of him, is; `isOn`: he is at the mound.
//
function live(inst, ant, dt, isThere, isOn) {
  if (ant.phase === PHASE.FALL) return fall(inst, ant, dt)
  if (ant.phase === PHASE.HOME) return goHome(inst, ant, dt)
  if (ant.phase === PHASE.RUSH) return rush(inst, ant, dt, isThere && inst.dead <= 0)
  if (!isThere || (!isOn && inst.dead <= 0 && Math.random() < dt * letGoRate(inst))) return letGo(inst, ant)
  ant.phase === PHASE.CLIMB && climb(ant, dt)
  sit(inst, ant, dt)
}
function letGoRate({ body, anthill, taken }) {
  if (taken > 0 || Math.abs(body.x - anthill.x) < CHASE) return 0
  return LET_GO + (Math.abs(body.vx) > MOVING.from ? MOVING.more : 0)
}
//
// At his feet, up the mound's slope or down it and along the ground.
//
function rush(inst, ant, dt, isAfterHim) {
  const { body, anthill } = inst
  const dx = body.x - ant.x
  if (!isAfterHim || Math.abs(ant.x - anthill.x) > CHASE) {
    ant.phase = PHASE.HOME
    return
  }
  if (Math.abs(dx) < AT_FEET && body.y + BODY.sole > surfaceAt(anthill, body.x) - FEET) {
    ant.phase = PHASE.CLIMB
    return
  }
  ant.share = Math.min(1, ant.share + dt * 2)
  run(inst, ant, Math.abs(dx) < 1 ? 0 : Math.sign(dx), dt)
}
//
// Back to its hole and down it.
//
function goHome(inst, ant, dt) {
  const to = inst.anthill.x + ant.hole.x - ant.x
  const want = -ant.hole.y / Plan.heightAt(ant.hole.x)
  const near = Math.max(0, 1 - Math.abs(to) / Plan.MOUND.half)
  ant.share += (want * near - ant.share) * Math.min(1, dt * 6)
  if (Math.abs(to) < 3) {
    ant.isGone = true
    return
  }
  run(inst, ant, Math.sign(to), dt)
}
function run({ anthill }, ant, way, dt) {
  const { x, y } = ant
  ant.x += way * RUN * ant.pace * dt
  ant.y = anthill.groundY - Plan.heightAt(ant.x - anthill.x) * ant.share - 1
  walked(ant, x, y, dt)
}
function climb(ant, dt) {
  ant.at = Math.min(ant.up, ant.at + CLIMB * ant.pace * dt)
  ant.at >= ant.up && (ant.phase = PHASE.SIT)
}
//
// Where it is on him: as high as it has got, as far to its side as he is wide there.
//
function sit({ body }, ant, dt) {
  const { x, y } = ant
  ant.beat += ant.creep * dt
  const isUp = ant.phase === PHASE.SIT
  const up = Math.max(0, ant.at + (isUp ? Math.sin(ant.beat * 0.8) * CREEP.y : 0))
  const side = up < BODY.legs ? Math.sign(ant.side || 1) * Math.max(BODY.legFrom, Math.abs(ant.side)) : ant.side
  const wander = Math.cos(ant.beat) * (isUp ? CREEP.x : SWAY)
  const wide = halfAt(up) * BODY.inset
  ant.x = body.x + Math.max(-wide, Math.min(wide, side * wide + wander))
  ant.y = body.y + BODY.sole - up
  walked(ant, x + body.vx * dt, y, dt)
}
function halfAt(up) {
  const over = up - (BODY.high - BODY.half)
  return over <= 0 ? BODY.half : Math.sqrt(Math.max(0, BODY.half * BODY.half - over * over))
}
//
// Its legs go and it turns by the way it has come from (x, y).
//
function walked(ant, x, y, dt) {
  const dx = ant.x - x
  const dy = ant.y - y
  const far = Math.hypot(dx, dy)
  if (far <= 0) return
  ant.steps += far * STEPS_PER_PX
  const off = Math.atan2(dy, dx) - ant.heading
  ant.heading += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * TURN)
}
//
// Off him it goes, down to the ground or the mound's slope.
//
function letGo({ body }, ant) {
  ant.phase = PHASE.FALL
  ant.vx = Math.sign(ant.x - body.x || ant.side) * Math.random() * FLING.x + body.vx * 0.3
  ant.vy = -FLING.y - Math.random() * FLING.range
  ant.dazed = DAZED.least + Math.random() * DAZED.range
}
function fall({ anthill }, ant, dt) {
  if (ant.isDown) {
    ant.dazed -= dt
    ant.dazed <= 0 && (ant.phase = PHASE.HOME)
    return
  }
  ant.vy += FALL * dt
  ant.x += ant.vx * dt
  ant.y += ant.vy * dt
  ant.heading += Math.sign(ant.vx || 1) * TUMBLE * dt
  const floor = surfaceAt(anthill, ant.x) - 1
  if (ant.vy < 0 || ant.y < floor) return
  ant.y = floor
  ant.share = 1
  ant.isDown = true
}
//
// His eyes dart and he trembles with so many on him.
//
function scare(inst, hero, on) {
  const isScared = Boolean(hero) && inst.dead <= 0 && on >= FRIGHT
  if (isScared === inst.isScared) return
  inst.isScared = isScared
  hero && Hero.setPanic(hero, isScared)
}
function patter(inst, on, dt) {
  inst.patterIn -= dt
  if (inst.patterIn > 0) return
  inst.patterIn = PATTER.every
  const crowd = Math.min(1, Math.max(on, inst.list.length / 2) / FULL)
  CaveSound.playRustle(inst.sound, PATTER.loud * crowd, inst.body.x)
}
function onDraw({ ants, list }, isHeroLayer) {
  if (ants.isHidden) return
  for (let i = 0; i < list.length; i++) {
    const ant = list[i]
    const { phase } = ant
    const isFront = phase === PHASE.CLIMB || phase === PHASE.SIT || phase === PHASE.FALL
    isFront === isHeroLayer && Ants.drawAt(ants, ant, ant)
  }
}
