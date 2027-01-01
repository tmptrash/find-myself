//
// How the stalk-eyes (forest-chain-buoy.js) bow to the hero. As he goes by on the ground one may lean over to him
// (ODDS of it, asked anew each time he comes within NEAR px of its foot), its upper lid half down, peering right at him, and follows him so till he
// is past FAR px. By one he stands at it always leans; once the two have looked at each other for STARE s, the eye calls the one next to it (no
// farther than NEXT px): it jerks over to it, looks at it and whistles, twice; the other looks back, and both lean to him and
// peer at him till he goes away. Off the ground he is let be: they stand up at once, so that he lands on them where they always are.
//
// A lean goes as a spring (PULL, DAMP; up again in the air: PULL.air); the tip goes over as far as MOST of the
// stalk's length, and stops STAND_OFF px short of him. SQUINT: how far its upper lid is down then. He counts as on the
// ground by it no more than LOW px off its level.
//
const NEAR = 190
const FAR = 250
const ODDS = 0.65
const STARE = { least: 5, range: 3 }
const NEXT = 430
const MOST = 0.42
const STAND_OFF = 42
const PULL = { lean: 22, air: 90 }
const DAMP = { lean: 7.5, air: 17 }
const SQUINT = { shut: 0.42, rate: 5 }
const LOW = 60
const STEP_MOST = 1 / 30
//
// The call: for `sec` s, with a whistle and a nod (px/s, NOD) at each of `at`, leaning a little to the other (CALL_LEAN of its length); the other one looks back from `heard` on.
//
const CALL = { sec: 1.9, at: [0.25, 0.85], heard: 1.05 }
const NOD = 150
const CALL_LEAN = 0.18

/**
 * What of its lean an eye keeps (spread into it as it is made).
 * @returns {Object} `lean`: how far its tip is over to a side (px), `leanV`: how fast it goes (px/s); `isNear`: he is by it, `mayLean`: it leans to him this time; `isCalled`: it is at him with another one; `leansTo`: over whom and how far of its length; `watches`: whom it looks at before all others; `squint`: how far its upper lid is down (0 … 1)
 */
export function newLean() {
  return { lean: 0, leanV: 0, isNear: false, mayLean: false, isCalled: false, leansTo: { x: 0, most: 0 }, watches: null, squint: 0 }
}

/**
 * Creates what they all share: who has looked at the hero for how long, and the call.
 * @param {Object} cfg
 * @param {(buoy: Object) => {x: number, y: number}} cfg.eyeOf - Where an eye is now
 * @param {(buoy: Object) => boolean} cfg.isShown - Whether an eye shows
 * @param {(buoy: Object, push: number) => void} cfg.onCall - One calls: a nod of so many px/s to a side
 * @returns {Object} Lean inst
 */
export function create({ eyeOf, isShown, onCall }) {
  return { eyeOf, isShown, onCall, near: null, stared: 0, stare: stareAnew(), caller: null, other: null, callT: 0 }
}

/**
 * Leans them for a frame.
 * @param {Object} inst - Lean inst
 * @param {Array<Object>} buoys - The eyes
 * @param {{x: number, y: number, footY: number, isGrounded: boolean, isStill: boolean}|null} hero - The hero (null: nobody they mind)
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, buoys, hero, dt) {
  for (const buoy of buoys) {
    heed(inst, buoy, hero)
    buoy.watches = null
    buoy.leansTo.most = 0
    const isAtHim = hero?.isGrounded && (buoy.isCalled || (buoy.isNear && (buoy.mayLean || hero.isStill)))
    isAtHim && peer(buoy, hero)
  }
  inst.caller ? call(inst, hero, dt) : stare(inst, buoys, hero, dt)
  for (const buoy of buoys) bow(buoy, hero, dt)
}
function stareAnew() {
  return STARE.least + Math.random() * STARE.range
}
//
// He has come by, or is gone.
//
function heed(inst, buoy, hero) {
  const off = hero && inst.isShown(buoy) && (!hero.isGrounded || Math.abs(hero.footY - buoy.groundY) < LOW) ? Math.abs(hero.x - buoy.x) : Infinity
  if (buoy.isNear) buoy.isNear = off < FAR
  else if (off < NEAR) {
    buoy.isNear = true
    buoy.mayLean = Math.random() < ODDS
  }
}
function peer(buoy, hero) {
  buoy.watches = hero
  buoy.leansTo.x = hero.x
  buoy.leansTo.most = MOST
}
//
// He stands by one and the two look at each other, till it has had enough of being alone with him.
//
function stare(inst, buoys, hero, dt) {
  const near = hero?.isGrounded && hero.isStill ? nearestTo(buoys, hero.x, buoy => buoy.isNear) : null
  inst.stared = near && near === inst.near ? inst.stared + dt : 0
  inst.near = near
  if (inst.stared < inst.stare) return
  const other = nearestTo(buoys, near.x, buoy => buoy !== near && inst.isShown(buoy) && Math.abs(buoy.x - near.x) < NEXT)
  if (!other) return
  inst.caller = near
  inst.other = other
  inst.callT = 0
}
function nearestTo(buoys, x, isFit) {
  let best = null
  for (const buoy of buoys) if (isFit(buoy) && (!best || Math.abs(buoy.x - x) < Math.abs(best.x - x))) best = buoy
  return best
}
//
// The call, then the two of them at him till he is gone from the one that called.
//
function call(inst, hero, dt) {
  const { caller, other, callT, eyeOf, onCall } = inst
  if (!hero || !caller.isNear || !inst.isShown(other)) return part(inst)
  inst.callT += dt
  const isOver = inst.callT >= CALL.sec
  caller.isCalled = isOver
  other.isCalled = isOver
  if (isOver) return
  const way = Math.sign(other.x - caller.x)
  CALL.at.forEach(at => callT < at && inst.callT >= at && onCall(caller, way * NOD))
  caller.watches = eyeOf(other)
  caller.leansTo.x = other.x
  caller.leansTo.most = hero.isGrounded ? CALL_LEAN : 0
  other.watches = inst.callT > CALL.heard ? eyeOf(caller) : other.watches
}
function part(inst) {
  inst.caller.isCalled = false
  inst.other.isCalled = false
  inst.caller = null
  inst.other = null
  inst.near = null
  inst.stared = 0
  inst.stare = stareAnew()
}
function bow(buoy, hero, dt) {
  const { leansTo, segmentCount, segmentLen } = buoy
  const off = leansTo.x - buoy.x
  const goal = Math.sign(off) * Math.min(leansTo.most * segmentCount * segmentLen, Math.max(0, Math.abs(off) - STAND_OFF))
  const isAir = Boolean(hero) && !hero.isGrounded
  const step = Math.min(STEP_MOST, dt)
  buoy.leanV += ((goal - buoy.lean) * (isAir ? PULL.air : PULL.lean) - buoy.leanV * (isAir ? DAMP.air : DAMP.lean)) * step
  buoy.lean += buoy.leanV * step
  const shut = hero && buoy.watches === hero ? SQUINT.shut : 0
  buoy.squint += (shut - buoy.squint) * Math.min(1, dt * SQUINT.rate)
}
