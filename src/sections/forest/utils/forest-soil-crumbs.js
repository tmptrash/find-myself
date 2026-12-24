import * as PolyBatch from '../../../utils/poly-batch.js'
//
// The earth and pebbles thrown out as the eye flower pulls the hero under the
// island (components/flower-grab.js). Every lump is on its own: it flies
// tumbling, hits the island where its painted stones and turf are, hops,
// rolls down where it is steep and lies where it is not, each a little nearer
// the viewer than the next (INSET) so no line of them forms. Over the hole there
// is nothing to lie on: it goes down between its walls. In the lake it breaks
// the surface — waves run off from it —, throws up droplets and sinks to the
// bed.
//
// Their numbers: px, s, px/s, px/s².
//
const LAYER_Z = 19
const GRAVITY = 920
const DT_MAX = 1 / 30
const FLY = 0
const ROLL = 1
const LIE = 2
const SHAFT = 3
const SINK = 4
const DROP = 5
const GONE = 6
const HALF = 0.5
const TAU = Math.PI * 2
const INSET = 9
const SPIN = 11
//
// The ground under a lump: its steepness read over SLOPE_REACH px either way,
// SLOPE_MOST at the most. A hit harder than HOP_FROM throws it back with HOP
// of that speed and leaves ALONG of its speed along the ground, the hit turned by up
// to ROUGH rad: no stone is smooth.
//
const SLOPE_REACH = 4
const SLOPE_MOST = 1.6
const HOP_FROM = 55
const HOP = { min: 0.16, range: 0.24 }
const ALONG = { min: 0.5, range: 0.4 }
const ROUGH = 0.3
//
// Rolling: slowed by its own friction, stopped where the ground is no steeper
// than that and it is slower than STILL_SPEED; a ledge higher than STEP_UP px
// turns it back with BACK of its speed, one deeper than STEP_DOWN px lets it
// fall.
//
const FRICTION = { min: 0.1, range: 0.3 }
const STILL_SPEED = 9
const STEP_UP = 5
const STEP_DOWN = 3
const BACK = 0.3
//
// In the hole: off a wall with WALL_BACK of its speed. It is gone, smaller and
// smaller, VANISH s after it is where the cut ends for now.
//
const WALL_BACK = 0.45
const VANISH = 0.25
//
// In the lake: how hard it breaks the surface goes by its size and its
// speed (WAVE for WAVE_SIZE px at WAVE_SPEED); it goes on with SINK_ALONG of its
// way, down at SINK_SPEED and more the bigger it is, swaying, for SINK_SEC, its
// tone going over to the water's in SHADES steps.
//
const WAVE = 0.3
const WAVE_SIZE = 5
const WAVE_SPEED = 450
const WAVE_LEAST = 0.04
const SINK_ALONG = 0.2
const SINK_DRAG = 2.4
const SINK_SPEED = 16
const SINK_PER_PX = 5
const SINK_SWAY = 7
const SINK_SWAY_SPEED = 5
const SINK_SEC = { min: 1.5, range: 1 }
const SINK_TINT = 0.8
const SHADES = 8
const BED_OFF = 2
//
// Droplets thrown up where one goes in; falling back they stir the water a
// little.
//
const DROPS = { min: 1, perPx: 0.5, spread: 0.6, speed: 60, speedRange: 110, size: 0.8, sizeRange: 1 }
const DROP_WAVE = 0.02
//
// A lump: CORNERS of them round it, each LUMPY of its radius nearer at the
// most.
//
const CORNERS = 5
const LUMPY = 0.4

/**
 * Creates the lumps' pool and the layer they are drawn on.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {function(number): number} cfg.topAt - The island's painted top at a world X (Infinity: none there)
 * @param {function(number): number} cfg.waterAt - The lake's surface at a world X
 * @param {function(number): number} cfg.bedAt - Its bed there
 * @param {function(number, number): void} cfg.stir - Breaks the lake's surface at a world X, so hard
 * @param {function(number, Object): boolean} cfg.wallsAt - Writes the hole's walls (`l`, `r`) and the end of its cut
 *   (`end`) at a world Y; false while there is no hole
 * @param {Object} cfg.waterColor - What a lump's tone goes to as it sinks
 * @param {Object} cfg.dropColor - The droplets' colour
 * @returns {Object} Crumbs inst
 */
export function create(cfg) {
  const { k } = cfg
  const inst = {
    ...cfg,
    lumps: [],
    tones: new Map(),
    walls: { l: 0, r: 0, end: 0 },
    batch: PolyBatch.create(),
    corners: Array.from({ length: CORNERS }, () => ({ x: 0, y: 0 }))
  }
  k.add([k.z(LAYER_Z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Throws lumps up out of the ground inside a cone.
 * @param {Object} inst - Crumbs inst
 * @param {Object} burst
 * @param {number} burst.x - World X they come out at, `halfW` px either way
 * @param {number} burst.halfW
 * @param {number} burst.count - How many
 * @param {number} burst.speedMin - The slowest's speed
 * @param {number} burst.speedRange - How much faster the fastest is
 * @param {number} burst.sizeMin - The smallest's width
 * @param {number} burst.sizeRange - How much wider the widest is
 * @param {number} burst.spreadDeg - The cone's half angle
 * @param {number} burst.tiltDeg - How far it leans to the right
 * @param {number} burst.drag - The share of the sideways speed left after a second in the air
 * @param {Array<Object>} burst.colors - Their colours
 */
export function burst(inst, { x, halfW, count, speedMin, speedRange, sizeMin, sizeRange, spreadDeg, tiltDeg, drag, colors }) {
  for (let i = 0; i < count; i++) {
    const at = x + between(-halfW, halfW)
    const angle = (tiltDeg + between(-spreadDeg, spreadDeg)) * Math.PI / 180
    const speed = speedMin + Math.random() * speedRange
    const r = (sizeMin + Math.random() * sizeRange) * HALF
    inst.lumps.push({
      state: FLY,
      x: at,
      y: Math.min(inst.topAt(at), inst.waterAt(at)) - r,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      r,
      drag,
      inset: Math.random() * INSET,
      friction: pick(FRICTION),
      angle: Math.random() * TAU,
      spin: between(-SPIN, SPIN),
      shape: Array.from({ length: CORNERS }, () => 1 - Math.random() * LUMPY),
      tones: tonesOf(inst, colors[Math.floor(Math.random() * colors.length)]),
      left: 0,
      sinks: 0
    })
  }
}

/**
 * Moves every lump on.
 * @param {Object} inst - Crumbs inst
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, dt) {
  const { lumps } = inst
  const step = Math.min(dt, DT_MAX)
  const count = lumps.length
  for (let i = 0; i < count; i++) moveLump(inst, lumps[i], step)
  let kept = 0
  for (let i = 0; i < lumps.length; i++) lumps[i].state !== GONE && (lumps[kept++] = lumps[i])
  lumps.length = kept
}
function moveLump(inst, lump, dt) {
  if (lump.state === FLY) return fly(inst, lump, dt)
  if (lump.state === ROLL) return roll(inst, lump, dt)
  if (lump.state === LIE) return isOverHole(inst, lump.x) && letFall(lump, 0, 0)
  if (lump.state === SHAFT) return fallInHole(inst, lump, dt)
  if (lump.state === SINK) return sink(inst, lump, dt)
  lump.state === DROP && flyDrop(inst, lump, dt)
}
function letFall(lump, vx, vy) {
  lump.state = FLY
  lump.vx = vx
  lump.vy = vy
}
function moveInAir(lump, dt) {
  lump.vy += GRAVITY * dt
  lump.vx *= Math.pow(lump.drag, dt)
  lump.x += lump.vx * dt
  lump.y += lump.vy * dt
  lump.angle += lump.spin * dt
}
//
// In the air: into the hole, into the lake or onto the island, whichever is
// under it.
//
function fly(inst, lump, dt) {
  moveInAir(lump, dt)
  const lies = lieAt(inst, lump, lump.x)
  const water = inst.waterAt(lump.x)
  if (isOverHole(inst, lump.x)) {
    lump.vy > 0 && lump.y > lies && (lump.state = SHAFT)
    return
  }
  if (lies >= water - lump.r) return lump.vy > 0 && lump.y >= water && dive(inst, lump, water)
  lump.y >= lies && hit(inst, lump, lies)
}
function hit(inst, lump, lies) {
  const slope = Math.atan(slopeAt(inst, lump.x)) + between(-ROUGH, ROUGH)
  const cos = Math.cos(slope)
  const sin = Math.sin(slope)
  const along = lump.vx * cos + lump.vy * sin
  const into = lump.vy * cos - lump.vx * sin
  if (into <= 0) return
  lump.y = lies
  if (into < HOP_FROM) {
    lump.state = ROLL
    lump.vx = along
    return
  }
  const back = into * pick(HOP)
  const on = along * pick(ALONG)
  lump.vx = on * cos + back * sin
  lump.vy = on * sin - back * cos
  lump.spin = on / lump.r * HALF
}
//
// Rolling along the island's top, `vx` its speed along it.
//
function roll(inst, lump, dt) {
  const slope = Math.atan(slopeAt(inst, lump.x))
  const slow = lump.friction * GRAVITY * Math.cos(slope) * dt
  lump.vx += GRAVITY * Math.sin(slope) * dt
  if (Math.abs(lump.vx) <= Math.max(slow, STILL_SPEED) && Math.abs(Math.tan(slope)) <= lump.friction) {
    lump.state = LIE
    return
  }
  lump.vx -= Math.sign(lump.vx) * Math.min(Math.abs(lump.vx), slow)
  const way = lump.vx * Math.cos(slope) * dt
  const lies = lieAt(inst, lump, lump.x + way)
  if (lies < lump.y - STEP_UP) {
    lump.vx *= -BACK
    return
  }
  lump.x += way
  lump.angle += way / lump.r
  const down = lump.vx * Math.sin(slope)
  if (isOverHole(inst, lump.x) || lies > lump.y + Math.max(0, down * dt) + STEP_DOWN) return letFall(lump, lump.vx * Math.cos(slope), Math.max(0, down))
  lump.y = lies
  const water = inst.waterAt(lump.x)
  lies >= water - lump.r && dive(inst, lump, water)
}
//
// Where a lump lies on the island at a world X (its middle; past the island:
// under everything).
//
function lieAt(inst, lump, x) {
  return inst.topAt(x) + lump.inset - lump.r
}
function slopeAt(inst, x) {
  const rise = inst.topAt(x + SLOPE_REACH) - inst.topAt(x - SLOPE_REACH)
  if (!Number.isFinite(rise)) return SLOPE_MOST
  return Math.max(-SLOPE_MOST, Math.min(SLOPE_MOST, rise / (SLOPE_REACH * 2)))
}
function isOverHole(inst, x) {
  const { walls } = inst
  return inst.wallsAt(inst.topAt(x), walls) && x > walls.l && x < walls.r
}
//
// Down the hole between its walls.
//
function fallInHole(inst, lump, dt) {
  const { walls } = inst
  moveInAir(lump, dt)
  inst.wallsAt(lump.y, walls)
  if (lump.x < walls.l + lump.r) turnBack(lump, walls.l + lump.r, 1)
  if (lump.x > walls.r - lump.r) turnBack(lump, walls.r - lump.r, -1)
  if (lump.y < walls.end) return
  lump.r -= lump.r * Math.min(1, dt / VANISH)
  lump.left += dt
  lump.left >= VANISH && (lump.state = GONE)
}
function turnBack(lump, x, way) {
  lump.x = x
  lump.vx = way * Math.abs(lump.vx) * WALL_BACK
  lump.spin = -lump.spin
}
//
// Into the lake.
//
function dive(inst, lump, water) {
  const speed = Math.hypot(lump.vx, lump.vy)
  inst.stir(lump.x, Math.max(WAVE_LEAST, WAVE * lump.r * 2 / WAVE_SIZE * speed / WAVE_SPEED))
  splash(inst, lump, water, speed)
  lump.state = SINK
  lump.y = water + lump.r
  lump.vx *= SINK_ALONG
  lump.vy *= SINK_ALONG
  lump.sinks = lump.left = pick(SINK_SEC)
}
function splash(inst, { x, r }, water, speed) {
  const count = Math.round(DROPS.min + r * 2 * DROPS.perPx * Math.min(1, speed / WAVE_SPEED))
  for (let i = 0; i < count; i++) {
    const angle = between(-DROPS.spread, DROPS.spread)
    const up = DROPS.speed + Math.random() * DROPS.speedRange * Math.min(1, speed / WAVE_SPEED)
    inst.lumps.push({ state: DROP, x, y: water, vx: Math.sin(angle) * up, vy: -Math.cos(angle) * up, r: DROPS.size + Math.random() * DROPS.sizeRange, drag: 1, angle: 0, spin: 0 })
  }
}
function flyDrop(inst, lump, dt) {
  moveInAir(lump, dt)
  const water = inst.waterAt(lump.x)
  const lands = Math.min(water, inst.topAt(lump.x))
  if (lump.vy < 0 || lump.y < lands) return
  lands === water && inst.stir(lump.x, DROP_WAVE)
  lump.state = GONE
}
function sink(inst, lump, dt) {
  const share = Math.min(1, SINK_DRAG * dt)
  lump.left -= dt
  lump.vx -= lump.vx * share
  lump.vy += (SINK_SPEED + SINK_PER_PX * lump.r - lump.vy) * share
  lump.angle += lump.spin * SINK_ALONG * dt
  const bed = inst.bedAt(lump.x) - BED_OFF - lump.r
  if (lump.y < bed) {
    lump.x += (lump.vx + Math.sin(lump.left * SINK_SWAY_SPEED + lump.inset) * SINK_SWAY) * dt
    lump.y = Math.min(bed, lump.y + lump.vy * dt)
  }
  lump.left <= 0 && (lump.state = GONE)
}
//
// A colour's tones on its way to the water's, made once.
//
function tonesOf(inst, color) {
  const { tones, waterColor, k } = inst
  tones.has(color) || tones.set(color, Array.from({ length: SHADES }, (_, i) => {
    const u = i / (SHADES - 1)
    return k.rgb(mix(color.r, waterColor.r, u), mix(color.g, waterColor.g, u), mix(color.b, waterColor.b, u))
  }))
  return tones.get(color)
}
function onDraw(inst) {
  if (!inst.lumps.length) return
  inst.lumps.forEach(lump => drawLump(inst, lump))
  PolyBatch.flush(inst.batch, inst.k)
}
//
// One lump: a fan of triangles round its first corner. Sinking, it is the
// water's more and more and at last too small to see.
//
function drawLump(inst, { state, x, y, r, angle, shape, tones, left, sinks }) {
  if (r <= 0) return
  const { corners, batch } = inst
  const gone = state === SINK ? 1 - left / sinks : 0
  const size = r * (1 - gone * gone * gone)
  const color = state === DROP ? inst.dropColor : tones[Math.round(Math.min(1, SINK_TINT * (state === SINK ? HALF + gone * HALF : 0)) * (SHADES - 1))]
  for (let i = 0; i < CORNERS; i++) {
    const at = angle + i / CORNERS * TAU
    const far = size * (shape?.[i] ?? 1)
    corners[i].x = x + Math.cos(at) * far
    corners[i].y = y + Math.sin(at) * far
  }
  for (let i = 2; i < CORNERS; i++) PolyBatch.addTriangle(batch, corners[0].x, corners[0].y, corners[i - 1].x, corners[i - 1].y, corners[i].x, corners[i].y, color)
}
function pick({ min, range }) {
  return min + Math.random() * range
}
function between(a, b) {
  return a + Math.random() * (b - a)
}
function mix(a, b, u) {
  return a + (b - a) * u
}
