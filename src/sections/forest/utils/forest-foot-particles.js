import * as BurstLeaf from './forest-burst-leaf.js'
import { forestRgb } from './forest-palette.js'
//
// Foot burst particles for forest level landings
//
//
// The leaves are drawn over the ground's front; the crumbs of soil over nothing that hides the hero who kicks them up (spawnLanding's z), a layer for each such z.
//
const PARTICLE_Z = 19
const GRAVITY = 540
//
// How crumbs of soil are thrown: `count` of them, from `from`..+`spread` px to either side, at `least`..+`range` px/s, `low`..+`arc` degrees up from the ground,
// `size` times as big. LANDING: by feet; BLAST: by a bomb, to all sides and higher.
//
const LANDING = { count: 8, from: 4, spread: 14, least: 70, range: 110, low: 5, arc: 28, size: 1 }
const BLAST = { count: 60, from: 1, spread: 20, least: 110, range: 290, low: 12, arc: 74, size: 1.5 }
//
// A crumb of soil is a small body: it comes down on the ground wherever that is under it, hops off it again (`hop` of its speed, `slip` of it along
// the ground, a little by chance), slower than `least` px/s no more, slides on, held by the ground (`hold` px/s²) and drawn down a slope, and lies there
// for `lies` s, then is gone in `fades` s. No part of it is ever under the ground's edge. Where there is no ground (over the lake) it is gone as it comes
// back down to the height it was kicked up from. It is `size` px wide, `flat` of that high, its corners rounded by `round` of its height, a little see-through (`shows`).
//
const CRUMB = { hop: 0.32, slip: 0.55, stray: 0.3, least: 34, hold: 420, lies: { least: 1.2, range: 1.4 }, fades: 0.7, size: { least: 1.5, range: 2.5 }, flat: { least: 0.6, range: 0.3 }, round: 0.4, shows: 0.85 }
const SLOPE_PX = 3
//
// What is fainter than LEAST_SEEN is not drawn, nor what is farther than SHOWN_PAD px off the view.
//
const LEAST_SEEN = 0.005
const SHOWN_PAD = 32
//
// Wide radial burst (death, big impacts) — angles cover a full arc from
// low-left to low-right through straight up, so plenty of particles always
// shoot upward instead of just a shallow forward-up puff like a footstep.
//
const BURST_SPEED_MIN = 110
const BURST_SPEED_RANGE = 220
const BURST_ANGLE_MIN_DEG = 15
const BURST_ANGLE_RANGE_DEG = 150
//
// A burst into the bomb tree's red leaves (petals of its blossoms: forest-burst-leaf.js; a bomb): tumbling outward with their own spin and falling slowly
// (reduced gravity), as big as those on the tree, give or take LEAF_SIZE; in the air it turns about its length
// too, seen no narrower than LEAF_EDGE_ON of its width.
//
const LEAF_SIZE_MIN = 0.8
const LEAF_SIZE_RANGE = 0.3
const LEAF_EDGE_ON = 0.4
const LEAF_ROT_SPEED_RANGE = 420
const LEAF_GRAVITY_SCALE = 0.55
//
// Once past the initial outward burst, leaves settle into a gentle
// wind-blown flutter down to the ground instead of continuing to
// accelerate: a capped descent speed plus a side-to-side
// sine sway, so they visibly drift down and land rather than just hanging
// mid-air fading out on a timer.
//
const LEAF_MAX_FALL_SPEED = 135
const LEAF_FLUTTER_SPEED_MIN = 1.5
const LEAF_FLUTTER_SPEED_RANGE = 2
const LEAF_FLUTTER_AMPLITUDE = 26
//
// Fraction of horizontal burst velocity still remaining after one full
// second — decays the initial outward scatter speed away so leaves settle
// into the gentle flutter above instead of drifting sideways indefinitely.
//
const LEAF_HORIZONTAL_DRAG_PER_SEC = 0.15
//
// Once a leaf reaches the ground it rests there (still gently spinning
// down) for LEAF_GROUND_LINGER seconds and only then fades out over
// LEAF_GROUND_FADE. Its spin dies away by LEAF_GROUND_SPIN_DECAY
// (1/s), as fast at any frame rate.
//
const LEAF_GROUND_LINGER = 1.4
const LEAF_GROUND_FADE = 0.55
const LEAF_GROUND_SPIN_DECAY = 6.3
//
// Creates the foot-particle pool and its draw passes for the level scene: the crumbs of soil, the leaves over them
//
export function create(cfg) {
  const { k } = cfg
  const inst = {
    k,
    particles: [],
    crumbLayers: new Map(),
    posScratch: k.vec2(0, 0),
    colorCache: new Map(),
    span: { x1: 0, x2: 0 }
  }
  k.add([k.z(PARTICLE_Z), { draw: () => drawLeaves(inst) }])
  return inst
}
//
// Ages and moves every live foot particle
//
export function onUpdate(inst, dt) {
  const list = inst?.particles
  if (!list?.length) return
  let write = 0
  for (let i = 0; i < list.length; i++) {
    const p = list[i]
    p.age += dt
    if (p.shape === 'leaf') {
      updateLeafParticle(p, dt)
    } else {
      updateCrumb(p, dt)
    }
    if (p.age < p.life) list[write++] = p
  }
  list.length = write
}
//
// Clears all live foot burst particles (e.g. water landing before drowning).
//
export function clear(inst) {
  inst && (inst.particles = [])
}

/**
 * Crumbs of soil kicked up by a landing or a start: they fall on the ground, lie there a while and are gone.
 * @param {Object} inst - Particles inst
 * @param {number} footX - World X of the feet
 * @param {number} footY - World Y of the feet
 * @param {Object|Object[]} color - One colour or several, each crumb one of them
 * @param {(x: number) => number|null} groundAt - The ground's world Y there (null: none)
 * @param {number} [countMult=1] - How many, over the usual
 * @param {number} [z] - The layer they are drawn on
 */
export function spawnLanding(inst, footX, footY, color, groundAt, countMult = 1, z = PARTICLE_Z) {
  inst && throwCrumbs(inst, LANDING, countMult, footX, footY, color, groundAt, z)
}

/**
 * Crumbs of soil a bomb tears out of the ground: thrown to all sides, they fall and lie as those from under feet.
 * @param {Object} inst - Particles inst
 * @param {number} x - World X of the burst
 * @param {number} y - World Y of the ground there
 * @param {Object|Object[]} color - One colour or several, each crumb one of them
 * @param {(x: number) => number|null} groundAt - The ground's world Y there (null: none)
 * @param {number} [z] - The layer they are drawn on
 */
export function spawnBlast(inst, x, y, color, groundAt, z = PARTICLE_Z) {
  inst && throwCrumbs(inst, BLAST, 1, x, y, color, groundAt, z)
}

/**
 * Bakes now (at level load) all that a burst into leaves is drawn with, so that the burst itself never bakes mid-game.
 * @param {Object} inst - Particles inst
 */
export function prewarmLeafBurst(inst) {
  BurstLeaf.bake(inst.k)
}

/**
 * Scatters the bomb tree's red leaves from a point, each fluttering down to the ground.
 * @param {Object} inst - Particles inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} count - How many
 * @param {number|null} [groundY=null] - The line they land on (none: they stay in the air till they fade)
 */
export function spawnLeafBurst(inst, x, y, count, groundY = null) {
  if (!inst) return
  for (let i = 0; i < count; i++) pushLeafBurstParticle(inst, x, y, groundY)
}
//
// Private helpers
//
function throwCrumbs(inst, kick, countMult, x, y, color, groundAt, z) {
  inst.crumbLayers.has(z) || inst.crumbLayers.set(z, inst.k.add([inst.k.z(z), { draw: () => drawCrumbs(inst, z) }]))
  const count = Math.round(kick.count * countMult)
  for (let i = 0; i < count; i++) pushCrumb(inst, kick, x, y, color, groundAt, z)
}
function pushCrumb(inst, kick, footX, footY, color, groundAt, z) {
  const side = Math.random() < 0.5 ? -1 : 1
  const angle = (kick.low + Math.random() * kick.arc) * (Math.PI / 180)
  const speed = kick.least + Math.random() * kick.range
  const size = (CRUMB.size.least + Math.random() * CRUMB.size.range) * kick.size
  const tall = size * (CRUMB.flat.least + Math.random() * CRUMB.flat.range)
  const x = footX + side * (kick.from + Math.random() * kick.spread)
  const c = (Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color) || forestRgb('void')
  const y = Math.min(footY, edgeAt(groundAt, x, size) ?? footY) - tall
  inst.particles.push({
    x,
    y,
    from: y,
    vx: Math.cos(angle) * speed * side,
    vy: -Math.sin(angle) * speed,
    life: Infinity,
    age: 0,
    fadeFrom: null,
    size,
    tall,
    groundAt,
    z,
    isDown: false,
    r: c.r,
    g: c.g,
    b: c.b
  })
}
function pushLeafBurstParticle(inst, x, y, groundY) {
  const look = BurstLeaf.pickOf(inst.k, BurstLeaf.KIND.PETAL)
  if (!look) return
  const side = Math.random() < 0.5 ? -1 : 1
  const angle = (BURST_ANGLE_MIN_DEG + Math.random() * BURST_ANGLE_RANGE_DEG) * (Math.PI / 180)
  const speed = BURST_SPEED_MIN + Math.random() * BURST_SPEED_RANGE
  inst.particles.push({
    x: x + side * (2 + Math.random() * 10),
    y: y - 4 + Math.random() * 8,
    vx: Math.cos(angle) * speed * side,
    vy: -Math.sin(angle) * speed,
    life: Infinity,
    age: 0,
    fadeFrom: null,
    size: LEAF_SIZE_MIN + Math.random() * LEAF_SIZE_RANGE,
    shape: 'leaf',
    look,
    angle: Math.random() * 360,
    rotSpeed: (Math.random() - 0.5) * LEAF_ROT_SPEED_RANGE,
    gravityScale: LEAF_GRAVITY_SCALE,
    groundY,
    landed: false,
    wavePhase: Math.random() * Math.PI * 2,
    waveSpeed: LEAF_FLUTTER_SPEED_MIN + Math.random() * LEAF_FLUTTER_SPEED_RANGE
  })
}
//
// A crumb of soil in the air, sliding on the ground or lying on it (see CRUMB).
//
function updateCrumb(p, dt) {
  if (p.fadeFrom !== null) return
  if (p.isDown) return slide(p, dt)
  p.vy += GRAVITY * dt
  p.x += p.vx * dt
  p.y += p.vy * dt
  const ground = edgeAt(p.groundAt, p.x, p.size)
  if (ground === null) {
    if (p.y > p.from) p.life = p.age
    return
  }
  if (p.y < ground - p.tall) return
  p.y = ground - p.tall
  if (p.vy < 0) return
  p.vx *= CRUMB.slip * (1 - Math.random() * CRUMB.stray)
  p.vy *= -CRUMB.hop * (1 - Math.random() * CRUMB.stray)
  p.isDown = -p.vy < CRUMB.least
}
function slide(p, dt) {
  const left = p.groundAt(p.x - SLOPE_PX)
  const right = p.groundAt(p.x + SLOPE_PX)
  const fall = left === null || right === null ? 0 : (right - left) / (SLOPE_PX * 2)
  p.vx += GRAVITY * fall * dt
  p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), CRUMB.hold * dt)
  p.x += p.vx * dt
  const ground = edgeAt(p.groundAt, p.x, p.size)
  if (ground === null) {
    p.life = p.age
    return
  }
  p.y = ground - p.tall
  if (p.vx !== 0) return
  p.fadeFrom = p.age + CRUMB.lies.least + Math.random() * CRUMB.lies.range
  p.life = p.fadeFrom + CRUMB.fades
}
//
// The highest of the ground under a crumb's width: lying on it, no corner of it is in the soil.
//
function edgeAt(groundAt, x, size) {
  const left = groundAt(x)
  const right = groundAt(x + size)
  return left === null || right === null ? null : Math.min(left, right)
}
function crumbOpacity({ age, life, fadeFrom }) {
  return fadeFrom === null ? CRUMB.shows : CRUMB.shows * Math.min(1, (life - age) / CRUMB.fades)
}
//
// Leaf particle — bursts outward same as dust, but once the outward
// velocity decays past the fall-speed cap it settles into a slow,
// wind-blown flutter (capped fall speed + side sway) down to groundY, then
// lingers briefly, spinning down, before fading out.
//
function updateLeafParticle(p, dt) {
  if (p.landed) {
    p.groundLinger = (p.groundLinger ?? 0) + dt
    p.rotSpeed *= Math.exp(-LEAF_GROUND_SPIN_DECAY * dt)
    p.angle += p.rotSpeed * dt
    p.groundLinger >= LEAF_GROUND_LINGER && startLeafFade(p)
    return
  }
  p.vy += GRAVITY * LEAF_GRAVITY_SCALE * dt
  p.vy > LEAF_MAX_FALL_SPEED && (p.vy = LEAF_MAX_FALL_SPEED)
  p.vx *= Math.pow(LEAF_HORIZONTAL_DRAG_PER_SEC, dt)
  p.wavePhase += p.waveSpeed * dt
  const flutter = Math.sin(p.wavePhase) * LEAF_FLUTTER_AMPLITUDE
  p.x += (p.vx + flutter) * dt
  p.y += p.vy * dt
  p.angle += p.rotSpeed * dt
  if (p.groundY != null && p.y >= p.groundY) {
    p.y = p.groundY
    p.landed = true
    p.groundLinger = 0
    p.vx = 0
    p.vy = 0
  }
}
function particleColor(inst, r, g, b) {
  const key = ((r & 255) << 16) | ((g & 255) << 8) | (b & 255)
  let c = inst.colorCache.get(key)
  if (!c) {
    c = inst.k.rgb(r, g, b)
    inst.colorCache.set(key, c)
  }
  return c
}
function drawCrumbs(inst, z) {
  const { k, particles, posScratch: pos } = inst
  if (!particles.length) return
  const { x1, x2 } = shownSpan(inst)
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    if (p.shape === 'leaf' || p.z !== z || p.x < x1 || p.x > x2) continue
    const opacity = crumbOpacity(p)
    if (opacity <= LEAST_SEEN) continue
    pos.x = p.x
    pos.y = p.y
    k.drawRect({ pos, width: p.size, height: p.tall, radius: p.tall * CRUMB.round, color: particleColor(inst, p.r, p.g, p.b), opacity })
  }
}
function drawLeaves(inst) {
  const { particles } = inst
  if (!particles.length) return
  const { x1, x2 } = shownSpan(inst)
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    if (p.shape !== 'leaf' || p.x < x1 || p.x > x2) continue
    const opacity = leafOpacity(p)
    opacity > LEAST_SEEN && drawLeafParticle(inst, p, opacity)
  }
}
//
// The world X span that shows, a little more to either side.
//
function shownSpan({ k, span }) {
  const camX = k.getCamPos().x
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const half = k.width() / (2 * zoom) + SHOWN_PAD
  span.x1 = camX - half
  span.x2 = camX + half
  return span
}
//
// Arms the fade-out: from here on the leaf has LEAF_GROUND_FADE seconds
// left, after which onUpdate() drops it from the pool.
//
function startLeafFade(p) {
  if (p.fadeFrom != null) return
  p.fadeFrom = p.age
  p.life = p.age + LEAF_GROUND_FADE
}
//
// Leaves stay fully opaque all the way down and only dissolve once resting
// on the ground.
//
function leafOpacity(p) {
  if (p.fadeFrom == null) return 1
  return Math.max(0, 1 - (p.age - p.fadeFrom) / LEAF_GROUND_FADE)
}
//
// One leaf turned in place, as wide as it is seen now.
//
function drawLeafParticle({ k, posScratch: pos }, p, opacity) {
  pos.x = p.x
  pos.y = p.y
  k.drawSprite({
    sprite: p.look.name,
    quad: p.look.quad,
    pos,
    anchor: 'center',
    angle: p.angle,
    width: p.look.long * p.look.wide * p.size * (LEAF_EDGE_ON + (1 - LEAF_EDGE_ON) * Math.abs(Math.cos(p.wavePhase))),
    height: p.look.long * p.size,
    opacity
  })
}
