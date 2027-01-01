import * as StalkMood from './forest-stalk-mood.js'
//
// How the stalk-eyes (forest-chain-buoy.js) bow to whoever is by them. As the hero goes by on the ground one may bow over to him
// (ODDS of it, asked anew each time he comes within NEAR px of its foot), its upper lid half down, peering right at him, and follows him so till he
// is past FAR px. By one he stands at it always bows; once the two have looked at each other for STARE s, the eye calls the one next to it (no
// farther than NEXT px): it jerks over to it, looks at it and whistles, twice; the other looks back (one asleep wakes), and both bow to him and
// peer at him till he goes away. Off the ground he is let be: they stand up at once, so that he lands on them where they always are.
//
// The others near it (GUEST: the runner birds, the birds of the trees) it bows to less and looks at with its eye wide open, `odds` of it each time
// another one comes nearest, for LOOKS s; then it has seen enough of that one.
//
// The stalk bows in an arc: each of its segments lies over by `bend` (rad, its tip's) by its height to the power of `curl`. The tip always
// turns right over, by FULL rad if it can: to come down near by it keeps straight below and curls at its top, farther off all of it is one round bow.
// The bend goes as a spring (PULL, DAMP; up again in the air, and in a fright: `quick`); the tip goes aside by MOST of the stalk's length at the most, and stops
// STAND_OFF px short of whom it bows to. SQUINT: how far its upper lid is down then. He counts as on the
// ground by it no more than LOW px off its level.
//
const NEAR = 190
const FAR = 250
const ODDS = 0.65
const STARE = { least: 5, range: 3 }
const NEXT = 430
const MOST = 0.6
const GUEST = { reach: 190, keeps: 1.25, odds: 0.75, most: 0.42 }
const LOOKS = { least: 3.5, range: 3.5 }
const STAND_OFF = 34
const FULL = 1.5
const CURL = { least: 1, most: 3.6, tries: 7, rate: 5 }
const PULL = { lean: 20, quick: 90 }
const DAMP = { lean: 7.2, quick: 17 }
const SQUINT = { shut: 0.42, rate: 5, quick: 14 }
const LOW = 60
const STEP_MOST = 1 / 30
//
// The call: for `sec` s, with a whistle and a nod (px/s, NOD) at each of `at`, bowing a little to the other (CALL_LEAN of its length); the other one looks back from `heard` on.
//
const CALL = { sec: 1.9, at: [0.25, 0.85], heard: 1.05 }
const NOD = 150
const CALL_LEAN = 0.2
const goal = { bend: 0, curl: 1 }

/**
 * What of its bow an eye keeps (spread into it as it is made).
 * @returns {Object} `bend`: how far its tip lies over (rad, to the right positive), `curl`: how much of that is at its top, `bendV`: how fast it goes (rad/s); `isNear`: the hero is by it, `mayLean`: it bows to him this time; `isCalled`: it is at him with another one; `guest`: who of the others is the nearest, and how long it still looks at them; `leansTo`: over whom and how far of its length; `watches`: whom it looks at before all others; `squint`: how far its upper lid is down (0 … 1)
 */
export function newLean() {
  return { bend: 0, curl: CURL.least, bendV: 0, isNear: false, mayLean: false, isCalled: false, guest: { who: null, left: 0 }, leansTo: { x: 0, most: 0 }, watches: null, squint: 0 }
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
 * Bows them for a frame.
 * @param {Object} inst - Lean inst
 * @param {Array<Object>} buoys - The eyes
 * @param {{x: number, y: number, footY: number, isGrounded: boolean, isStill: boolean}|null} hero - The hero (null: nobody they mind)
 * @param {Array<{who: Object, x: number, y: number}>} guests - The others they may bow to
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, buoys, hero, guests, dt) {
  for (const buoy of buoys) {
    heed(inst, buoy, hero)
    buoy.watches = null
    buoy.leansTo.most = 0
    if (!StalkMood.isCalm(buoy)) continue
    const isAtHim = hero?.isGrounded && (buoy.isCalled || (buoy.isNear && (buoy.mayLean || hero.isStill)))
    isAtHim ? peer(buoy, hero, MOST) : inst.isShown(buoy) && visit(inst, buoy, guests, dt)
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
function peer(buoy, whom, most) {
  buoy.watches = whom
  buoy.leansTo.x = whom.x
  buoy.leansTo.most = most
}
//
// The nearest of the others, by the foot of its stalk or by its eye; it keeps to one till another is nearer by a good deal.
//
function visit({ eyeOf }, buoy, guests, dt) {
  const { guest } = buoy
  const eye = eyeOf(buoy)
  let best = null
  let least = GUEST.reach
  for (const one of guests) {
    const far = Math.hypot(one.x - buoy.x, Math.max(0, eye.y - one.y)) / (one.who === guest.who ? GUEST.keeps : 1)
    if (far >= least) continue
    least = far
    best = one
  }
  if (!best || best.who !== guest.who) {
    guest.who = best?.who ?? null
    guest.left = best && Math.random() < GUEST.odds ? LOOKS.least + Math.random() * LOOKS.range : 0
  }
  guest.left -= dt
  best && guest.left > 0 && peer(buoy, best, GUEST.most)
}
//
// He stands by one and the two look at each other, till it has had enough of being alone with him.
//
function stare(inst, buoys, hero, dt) {
  const near = hero?.isGrounded && hero.isStill ? nearestTo(buoys, hero.x, buoy => buoy.isNear && StalkMood.isCalm(buoy)) : null
  inst.stared = near && near === inst.near ? inst.stared + dt : 0
  inst.near = near
  if (inst.stared < inst.stare) return
  const other = nearestTo(buoys, near.x, buoy => buoy !== near && inst.isShown(buoy) && !StalkMood.isAfraid(buoy) && Math.abs(buoy.x - near.x) < NEXT)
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
// The call, then the two of them at him till he is gone from the one that called, or one of them is frightened.
//
function call(inst, hero, dt) {
  const { caller, other, callT, eyeOf, onCall } = inst
  if (!hero || !caller.isNear || !inst.isShown(other) || StalkMood.isAfraid(caller) || StalkMood.isAfraid(other)) return part(inst)
  inst.callT += dt
  const isOver = inst.callT >= CALL.sec
  caller.isCalled = isOver
  other.isCalled = isOver
  if (isOver) return
  const way = Math.sign(other.x - caller.x)
  CALL.at.forEach(at => callT < at && inst.callT >= at && onCall(caller, way * NOD))
  peer(caller, eyeOf(other), hero.isGrounded ? CALL_LEAN : 0)
  if (inst.callT < CALL.heard) return
  StalkMood.wake(other)
  other.watches = eyeOf(caller)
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
//
// Where its bend and its lid are to be: afraid, asleep, or over whom it looks at.
//
function bow(buoy, hero, dt) {
  const isAfraid = StalkMood.isAfraid(buoy)
  const isQuick = isAfraid || (Boolean(hero) && !hero.isGrounded)
  StalkMood.droopOf(buoy, goal) || arcTo(buoy, goal)
  const step = Math.min(STEP_MOST, dt)
  buoy.bendV += ((goal.bend - buoy.bend) * (isQuick ? PULL.quick : PULL.lean) - buoy.bendV * (isQuick ? DAMP.quick : DAMP.lean)) * step
  buoy.bend += buoy.bendV * step
  buoy.curl += (goal.curl - buoy.curl) * Math.min(1, dt * CURL.rate)
  const shut = Math.max(StalkMood.shutOf(buoy), hero && buoy.watches === hero ? SQUINT.shut : 0)
  buoy.squint += (shut - buoy.squint) * Math.min(1, dt * (isAfraid ? SQUINT.quick : SQUINT.rate))
}
//
// The bow whose tip comes so far aside (see FULL): by its curl, by less of a bend once it can curl no more.
//
function arcTo(buoy, out) {
  const { leansTo, segmentCount, segmentLen } = buoy
  const off = leansTo.x - buoy.x
  const aside = Math.min(leansTo.most, Math.max(0, Math.abs(off) - STAND_OFF) / (segmentCount * segmentLen))
  out.bend = 0
  out.curl = buoy.curl
  if (aside <= 0) return
  let low = CURL.least
  let high = CURL.most
  for (let i = 0; i < CURL.tries; i++) {
    const curl = (low + high) / 2
    if (reachOf(segmentCount, FULL, curl) > aside) low = curl
    else high = curl
  }
  out.curl = (low + high) / 2
  out.bend = Math.sign(off) * FULL * Math.min(1, aside / reachOf(segmentCount, FULL, out.curl))
}
//
// How far aside the tip of a bow comes, in shares of the stalk's length.
//
function reachOf(count, bend, curl) {
  let sum = 0
  for (let i = 0; i < count; i++) sum += Math.sin(bend * ((i + 0.5) / count) ** curl)
  return sum / count
}
