import { applyForestLayerGradeToCanvas, FOREST_LAYER_GRADE } from './forest-parallax-grain.js'
import { forestRgb } from './forest-palette.js'
//
// Foot burst particles for forest level landings
//
const LANDING_COUNT = 10
//
// The leaves are drawn over the ground's front; the dust over nothing that hides the hero who kicks it up (spawnLanding's z).
//
const PARTICLE_Z = 19
const GRAVITY = 540
const LANDING_SPEED_MIN = 90
const LANDING_SPEED_RANGE = 140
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
// Leaf-shaped burst (hero death) — teardrop leaves instead of dust squares,
// tumbling outward with their own spin, so it reads as a clear
// "the hero scattered into leaves" beat rather than a quick dust puff —
// big enough to read at a glance and slow-falling enough (reduced gravity)
// to stay on screen through the death countdown.
//
const LEAF_SIZE_MIN = 10
const LEAF_SIZE_RANGE = 9
//
// Leaf sprites are baked per half pixel of size (see ensureForestLeafSprite).
//
const LEAF_SIZE_STEPS_PER_PX = 2
const LEAF_ROT_SPEED_RANGE = 420
const LEAF_BEZIER_STEPS = 6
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
// LEAF_GROUND_FADE — the hero visibly scatters into leaves that settle on
// the floor before disappearing. Its spin dies away by LEAF_GROUND_SPIN_DECAY
// (1/s), as fast at any frame rate.
//
const LEAF_GROUND_LINGER = 1.4
const LEAF_GROUND_FADE = 0.55
const LEAF_GROUND_SPIN_DECAY = 6.3
//
// Cache of pre-built leaf polygon point sets, keyed by rounded size —
// avoids rebuilding the same small point array for every particle.
//
const leafPointsCache = new Map()
const FOREST_LEAF_SPRITE_PREFIX = 'forest-leaf-'
//
// Baked leaf sprite metadata keyed by the live Kaplay instance — resolution
// swaps tear the engine down and empty the sprite registry, so a plain Map
// would hand stale names to a fresh k and drawSprite() would throw.
//
const forestLeafSpriteMetaByK = new WeakMap()
//
// Creates the foot-particle pool and its two draw passes for the level scene: the dust, the leaves over it
//
export function create(cfg) {
  const { k } = cfg
  const inst = {
    k,
    particles: [],
    posScratch: k.vec2(0, 0),
    whiteColor: k.rgb(255, 255, 255),
    colorCache: new Map(),
    span: { x1: 0, x2: 0 }
  }
  inst.dustLayer = k.add([k.z(PARTICLE_Z), { draw: () => drawDust(inst) }])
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
      updateDustParticle(p, dt)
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
//
// Splash on landing: `color` one colour or several, each crumb one of them;
// countMult scales density (crack stomps use a higher mult); z: the layer the dust is drawn on from now on
//
export function spawnLanding(inst, footX, footY, color, countMult = 1, z = PARTICLE_Z) {
  if (!inst) return
  inst.dustLayer.z !== z && (inst.dustLayer.z = z)
  const count = Math.round(LANDING_COUNT * countMult)
  for (let i = 0; i < count; i++) {
    pushParticle(inst, footX, footY, color, LANDING_SPEED_MIN, LANDING_SPEED_RANGE, true)
  }
}
/**
 * Bakes now (at level load) every leaf sprite a burst of these colours can
 * use, one per size step, so the burst itself (a death, a bomb) never bakes
 * mid-game.
 * @param {Object} inst - Particles inst
 * @param {Array<{r: number, g: number, b: number}>} colors - Burst palette
 */
export function prewarmLeafBurst(inst, colors) {
  const steps = Math.round(LEAF_SIZE_RANGE * LEAF_SIZE_STEPS_PER_PX)
  colors.forEach(c => {
    for (let i = 0; i <= steps; i++) {
      ensureForestLeafSprite(inst.k, LEAF_SIZE_MIN + i / LEAF_SIZE_STEPS_PER_PX, c.r, c.g, c.b)
    }
  })
}
//
// Leaf-shaped radial burst (e.g. forest touch deaths) — wide arc with
// tumbling teardrop leaves instead of squares. colors may
// be a single colour or a palette array; each leaf picks one at random so
// the burst reads as a scatter of individual leaves. groundY, if given, is
// the line each leaf actually flutters down to and lands on (see
// updateLeafParticle) rather than just hanging in the air until it fades.
//
export function spawnLeafBurst(inst, x, y, colors, count, groundY = null) {
  if (!inst) return
  const palette = Array.isArray(colors) ? colors : [colors || forestRgb('void')]
  for (let i = 0; i < count; i++) {
    pushLeafBurstParticle(inst, x, y, palette[Math.floor(Math.random() * palette.length)], groundY)
  }
}
//
// Private helpers
//
function pushParticle(inst, footX, footY, color, speedMin, speedRange, splash) {
  const side = splash ? (Math.random() < 0.5 ? -1 : 1) : (Math.random() < 0.5 ? -1 : 1)
  const angle = (5 + Math.random() * 28) * (Math.PI / 180)
  const speed = speedMin + Math.random() * speedRange
  const c = (Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color) || forestRgb('void')
  inst.particles.push({
    x: footX + side * (4 + Math.random() * 14),
    y: footY - 2 + Math.random() * 4,
    vx: Math.cos(angle) * speed * side * (splash ? 1 : 0.65),
    vy: -Math.sin(angle) * speed * (splash ? 1 : 1.15),
    life: 0.35 + Math.random() * 0.45,
    age: 0,
    size: 2 + Math.random() * 4,
    r: c.r,
    g: c.g,
    b: c.b
  })
}
function pushLeafBurstParticle(inst, x, y, color, groundY) {
  const side = Math.random() < 0.5 ? -1 : 1
  const angle = (BURST_ANGLE_MIN_DEG + Math.random() * BURST_ANGLE_RANGE_DEG) * (Math.PI / 180)
  const speed = BURST_SPEED_MIN + Math.random() * BURST_SPEED_RANGE
  const c = color || forestRgb('void')
  const size = LEAF_SIZE_MIN + Math.random() * LEAF_SIZE_RANGE
  ensureForestLeafSprite(inst.k, size, c.r, c.g, c.b)
  inst.particles.push({
    x: x + side * (2 + Math.random() * 10),
    y: y - 4 + Math.random() * 8,
    vx: Math.cos(angle) * speed * side,
    vy: -Math.sin(angle) * speed,
    life: Infinity,
    age: 0,
    fadeFrom: null,
    size,
    r: c.r,
    g: c.g,
    b: c.b,
    shape: 'leaf',
    pts: buildLeafPoints(inst.k, size),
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
// Plain dust/spark particle — unmodified ballistic arc under full gravity.
//
function updateDustParticle(p, dt) {
  p.vy += GRAVITY * dt
  p.x += p.vx * dt
  p.y += p.vy * dt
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
//
// Builds a small teardrop leaf polygon (two quadratic-bezier halves) at
// local origin, cached by rounded size so repeated bursts reuse the array.
//
function buildLeafPoints(k, size) {
  const key = Math.round(size * 2) / 2
  if (leafPointsCache.has(key)) return leafPointsCache.get(key)
  const pts = []
  for (let i = 0; i <= LEAF_BEZIER_STEPS; i++) {
    const t = i / LEAF_BEZIER_STEPS
    const oneMinusT = 1 - t
    const px = 2 * oneMinusT * t * (-size * 0.6)
    const py = 2 * oneMinusT * t * (-size * 0.3) + t * t * (-size)
    pts.push(k.vec2(px, py))
  }
  for (let i = 0; i <= LEAF_BEZIER_STEPS; i++) {
    const t = i / LEAF_BEZIER_STEPS
    const oneMinusT = 1 - t
    const px = 2 * oneMinusT * t * (size * 0.6)
    const py = oneMinusT * oneMinusT * (-size) + 2 * oneMinusT * t * (-size * 0.3)
    pts.push(k.vec2(px, py))
  }
  leafPointsCache.set(key, pts)
  return pts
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
function drawDust(inst) {
  const { k, particles, posScratch: pos } = inst
  if (!particles.length) return
  const { x1, x2 } = shownSpan(inst)
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    if (p.shape === 'leaf' || p.x < x1 || p.x > x2) continue
    const opacity = Math.max(0, 1 - p.age / p.life)
    if (opacity <= LEAST_SEEN) continue
    pos.x = p.x
    pos.y = p.y
    k.drawRect({ pos, width: p.size, height: p.size, color: particleColor(inst, p.r, p.g, p.b), opacity })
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
// Draws one leaf particle rotated in place around its own centre. Points
// are rotated/translated by hand into world space rather than through
// k.pushTransform()/popTransform() — that push-matrix stack doesn't end up
// applied to drawPolygon() in this Kaplay build, which silently drew every
// leaf at the wrong (invisible) spot.
//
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
// on the ground, unlike dust which fades across its whole lifespan.
//
function leafOpacity(p) {
  if (p.fadeFrom == null) return 1
  return Math.max(0, 1 - (p.age - p.fadeFrom) / LEAF_GROUND_FADE)
}
function drawLeafParticle(inst, p, opacity) {
  const k = inst.k
  const baked = ensureForestLeafSprite(k, p.size, p.r, p.g, p.b)
  if (baked && k.getSprite(baked.name)) {
    const pos = inst.posScratch
    pos.x = p.x
    pos.y = p.y
    k.drawSprite({
      sprite: baked.name,
      pos,
      anchor: 'center',
      angle: p.angle,
      width: baked.w,
      height: baked.h,
      color: inst.whiteColor,
      opacity
    })
    return
  }
  const rad = p.angle * Math.PI / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const pts = p.pts.map(pt => k.vec2(p.x + pt.x * cos - pt.y * sin, p.y + pt.x * sin + pt.y * cos))
  k.drawPolygon({ pts, color: particleColor(inst, p.r, p.g, p.b), opacity })
}
//
// Bakes a coloured leaf sprite with grain for one size + RGB key — same bake
// pattern as other forest decor (colour on canvas, grain once, white-tint blit).
//
function forestLeafSpriteCache(k) {
  let cache = forestLeafSpriteMetaByK.get(k)
  if (!cache) {
    cache = new Map()
    forestLeafSpriteMetaByK.set(k, cache)
  }
  return cache
}
function ensureForestLeafSprite(k, size, r, g, b) {
  const sizeKey = Math.round(size * LEAF_SIZE_STEPS_PER_PX) / LEAF_SIZE_STEPS_PER_PX
  const name = FOREST_LEAF_SPRITE_PREFIX +
    String(sizeKey).replace('.', '_') + '_' + r + '_' + g + '_' + b
  const cache = forestLeafSpriteCache(k)
  const cached = cache.get(name)
  if (cached && k.getSprite(name)) return cached
  const pts = buildLeafPoints(k, size)
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  pts.forEach(pt => {
    minX = Math.min(minX, pt.x)
    minY = Math.min(minY, pt.y)
    maxX = Math.max(maxX, pt.x)
    maxY = Math.max(maxY, pt.y)
  })
  const pad = 2
  const w = Math.ceil(maxX - minX + pad * 2)
  const h = Math.ceil(maxY - minY + pad * 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, w)
  canvas.height = Math.max(1, h)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`
  ctx.beginPath()
  pts.forEach((pt, i) => {
    const x = pt.x - minX + pad
    const y = pt.y - minY + pad
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.fill()
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, 7500 + (sizeKey * 10) + (r * 3 + g * 5 + b * 7) | 0)
  k.loadSprite(name, canvas)
  canvas.width = 0
  canvas.height = 0
  const meta = { name, w, h }
  cache.set(name, meta)
  return meta
}
