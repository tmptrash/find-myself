import * as StalkMood from './forest-stalk-mood.js'
//
// How the stalk-eyes (forest-chain-buoy.js) bow to whoever is by them. They steal up on the hero only behind his back: all of them within NEAR px of
// him (till he is past FAR px) that he stands or runs with his back to bow over to him, each after a moment of its own (DARES, s), its upper lid half
// down, and peer at him. Once he turns to one, or to the player, it is caught: it snaps up straight and for POSES s makes believe it has nothing to do
// with him — eye wide open, looking anywhere but at him and not where the one next to it looks (ASIDE: the ways, rad; none within SHY of the way to him),
// another way every GLANCES s. Then it goes about its own business again, but never looks at him while he could see it.
// Off the ground he is let be: they stand up at once, so that he lands on them where they always are.
//
// The others near it (GUEST: the runner birds, the birds of the trees) it bows to less and looks at with its eye wide open, `odds` of it each time
// another one comes nearest, for LOOKS s; then it has seen enough of that one. With the hero by it and able to see it, only to one on its other side: else it would seem to bow to him.
//
// The stalk bows in an arc: each of its segments lies over by `bend` (rad, its tip's) by its height to the power of `curl`. The tip always
// turns right over, by FULL rad if it can (to the hero, past lying flat, so that the eye hangs over his back and looks down at him): to come down near by it keeps
// straight below and curls at its top, farther off all of it is one round bow. With him right by its foot one over HIGH px tall still comes LEAST of its length aside, over his head.
// The bend goes as a spring (PULL, DAMP; up again in the air, and in a fright: `quick`; `caught`: a little past straight and back); the tip goes aside by MOST of the stalk's length at the most, and stops
// STAND_OFF px short of whom it bows to. SQUINT: how far its upper lid is down then. He counts as on the
// ground by it no more than LOW px off its level.
//
const NEAR = 520
const FAR = 580
const DARES = { least: 0.15, range: 0.45 }
const POSES = { least: 4, range: 4 }
const GLANCES = { least: 1.1, range: 1.5 }
const ASIDE = [-2.9, -2.3, -1.57, -0.85, -0.25, 0.5, 2.65]
const SHY = 0.9
const MOST = 0.72
const LEAST = 0.36
const HIGH = 150
const GUEST = { reach: 190, keeps: 1.25, odds: 0.75, most: 0.42 }
const LOOKS = { least: 3.5, range: 3.5 }
const STAND_OFF = 34
const FULL = { hero: 2.25, guest: 1.5 }
const CURL = { least: 1, most: 4.2, tries: 7, rate: 5 }
const PULL = { lean: 20, quick: 90, caught: 190 }
const DAMP = { lean: 7.2, quick: 17, caught: 19 }
const SQUINT = { shut: 0.42, rate: 5, quick: 14 }
const LOW = 60
const STEP_MOST = 1 / 30
const TAU = Math.PI * 2
const goal = { bend: 0, curl: 1 }

/**
 * What of its bow an eye keeps (spread into it as it is made).
 * @returns {Object} `bend`: how far its tip lies over (rad, to the right positive), `curl`: how much of that is at its top, `bendV`: how fast it goes (rad/s); `isNear`: the hero is by it, `isBehind`: and has his back to it, `behindFor`: for how long (s), `dare`: after how long it bows to him; `posesFor`: how long it still makes believe it does not see him (s), `aside`: which of ASIDE it looks then, `glanceLeft`: for how long; `guest`: who of the others is the nearest, and how long it still looks at them; `leansTo`: over whom, how far of its length at the most and at the least, its tip turned by how much; `watches`: whom it looks at before all others; `squint`: how far its upper lid is down (0 … 1)
 */
export function newLean() {
  return { bend: 0, curl: CURL.least, bendV: 0, isNear: false, isBehind: false, behindFor: 0, dare: 0, posesFor: 0, aside: 0, glanceLeft: 0, guest: { who: null, left: 0 }, leansTo: { x: 0, most: 0, full: FULL.guest, least: 0 }, watches: null, squint: 0 }
}

/**
 * Bows them for a frame.
 * @param {Object} inst
 * @param {(buoy: Object) => {x: number, y: number}} inst.eyeOf - Where an eye is now
 * @param {(buoy: Object) => boolean} inst.isShown - Whether an eye shows
 * @param {Array<Object>} buoys - The eyes, from left to right
 * @param {{x: number, y: number, footY: number, isGrounded: boolean, side: number}|null} hero - The hero, `side`: the way he is turned (0: to the player); null: nobody they mind
 * @param {Array<{who: Object, x: number, y: number}>} guests - The others they may bow to
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, buoys, hero, guests, dt) {
  for (const buoy of buoys) {
    heed(inst, buoy, hero, dt)
    buoy.watches = null
    buoy.leansTo.most = 0
    if (!StalkMood.isCalm(buoy) || isPosing(buoy)) continue
    const isAtHim = hero?.isGrounded && buoy.isBehind && buoy.behindFor > buoy.dare
    isAtHim ? peer(buoy, hero, MOST, FULL.hero, buoy.segmentCount * buoy.segmentLen > HIGH ? LEAST : 0) : inst.isShown(buoy) && visit(inst, buoy, hero, guests, dt)
  }
  for (const buoy of buoys) bow(buoy, hero, dt)
}

/**
 * Whether it makes believe it does not see the hero: it looks at nothing and nobody in particular.
 * @param {Object} buoy - The eye
 * @returns {boolean}
 */
export function isPosing({ posesFor }) {
  return posesFor > 0
}

/**
 * Which way it looks to seem not to see the hero: never at him, nor where the ones next to it look.
 * @param {Array<Object>} buoys - The eyes, from left to right
 * @param {number} index - Which of them
 * @param {number} toHim - The way from it to him (rad)
 * @param {number} dt - Frame delta
 * @returns {number} The way (rad)
 */
export function lookAside(buoys, index, toHim, dt) {
  const buoy = buoys[index]
  buoy.glanceLeft -= dt
  if (buoy.glanceLeft <= 0 || isAtHim(ASIDE[buoy.aside], toHim)) {
    buoy.glanceLeft = pick(GLANCES)
    const ways = ASIDE.map((_, i) => i).filter(i => i !== buoy.aside && i !== buoys[index - 1]?.aside && i !== buoys[index + 1]?.aside && !isAtHim(ASIDE[i], toHim))
    buoy.aside = ways[Math.floor(Math.random() * ways.length)]
  }
  return ASIDE[buoy.aside]
}
function isAtHim(way, toHim) {
  const off = Math.abs(way - toHim) % TAU
  return Math.min(off, TAU - off) < SHY
}
function pick({ least, range }) {
  return least + Math.random() * range
}
//
// He has come by, or is gone; has his back to it, or has turned round.
//
function heed(inst, buoy, hero, dt) {
  const off = hero && inst.isShown(buoy) && (!hero.isGrounded || Math.abs(hero.footY - buoy.groundY) < LOW) ? Math.abs(hero.x - buoy.x) : Infinity
  const wasNear = buoy.isNear
  const wasBehind = buoy.isBehind
  buoy.isNear = off < (wasNear ? FAR : NEAR)
  buoy.isBehind = buoy.isNear && hero.side !== 0 && (hero.x - buoy.x) * hero.side > 0
  buoy.posesFor -= dt
  if (buoy.isBehind) {
    if (!wasBehind) buoy.dare = pick(DARES)
    buoy.behindFor = wasBehind ? buoy.behindFor + dt : 0
    buoy.posesFor = 0
  } else if (buoy.isNear && (wasBehind || !wasNear)) {
    buoy.posesFor = pick(POSES)
    buoy.glanceLeft = 0
  } else if (!buoy.isNear) buoy.posesFor = 0
}
function peer(buoy, whom, most, full, least) {
  const { leansTo } = buoy
  buoy.watches = whom
  leansTo.x = whom.x
  leansTo.most = most
  leansTo.full = full
  leansTo.least = least
}
//
// The nearest of the others, by the foot of its stalk or by its eye; it keeps to one till another is nearer by a good deal.
//
function visit({ eyeOf }, buoy, hero, guests, dt) {
  const { guest } = buoy
  const shutSide = buoy.isNear && !buoy.isBehind ? Math.sign(hero.x - buoy.x) : 0
  const eye = eyeOf(buoy)
  let best = null
  let least = GUEST.reach
  for (const one of guests) {
    if (shutSide !== 0 && (one.x - buoy.x) * shutSide > 0) continue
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
  best && guest.left > 0 && peer(buoy, best, GUEST.most, FULL.guest, 0)
}
//
// Where its bend and its lid are to be: afraid, asleep, caught, or over whom it looks at.
//
function bow(buoy, hero, dt) {
  const isAfraid = StalkMood.isAfraid(buoy)
  const isCaught = !isAfraid && isPosing(buoy)
  const pace = isCaught ? 'caught' : isAfraid || (Boolean(hero) && !hero.isGrounded) ? 'quick' : 'lean'
  StalkMood.droopOf(buoy, goal) || arcTo(buoy, goal)
  const step = Math.min(STEP_MOST, dt)
  buoy.bendV += ((goal.bend - buoy.bend) * PULL[pace] - buoy.bendV * DAMP[pace]) * step
  buoy.bend += buoy.bendV * step
  buoy.curl += (goal.curl - buoy.curl) * Math.min(1, dt * CURL.rate)
  const shut = Math.max(StalkMood.shutOf(buoy), hero && buoy.watches === hero ? SQUINT.shut : 0)
  buoy.squint += (shut - buoy.squint) * Math.min(1, dt * (isAfraid || isCaught ? SQUINT.quick : SQUINT.rate))
}
//
// The bow whose tip comes so far aside (see FULL): by its curl, by less of a bend once it can curl no more.
//
function arcTo(buoy, out) {
  const { leansTo, segmentCount, segmentLen } = buoy
  const off = leansTo.x - buoy.x
  const { full } = leansTo
  const aside = Math.min(leansTo.most, Math.max(leansTo.least, (Math.abs(off) - STAND_OFF) / (segmentCount * segmentLen)))
  out.bend = 0
  out.curl = buoy.curl
  if (aside <= 0) return
  let low = CURL.least
  let high = CURL.most
  for (let i = 0; i < CURL.tries; i++) {
    const curl = (low + high) / 2
    if (reachOf(segmentCount, full, curl) > aside) low = curl
    else high = curl
  }
  out.curl = (low + high) / 2
  out.bend = Math.sign(off) * full * Math.min(1, aside / reachOf(segmentCount, full, out.curl))
}
//
// How far aside the tip of a bow comes, in shares of the stalk's length.
//
function reachOf(count, bend, curl) {
  let sum = 0
  for (let i = 0; i < count; i++) sum += Math.sin(bend * ((i + 0.5) / count) ** curl)
  return sum / count
}
