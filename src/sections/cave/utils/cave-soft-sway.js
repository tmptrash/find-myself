//
// The soft sway of what grows out of the cave's soil and gives way to the
// hero and the animals going by: the dry flowers (cave-dry-flowers.js) and the roots over
// the pools and the muddy rocks (cave-pool-root.js). The whole of it leans from its foot: its
// top `bend` px aside, on a soft spring (STIFF, DAMP: slow, all but spent
// after one swing) toward its rest — a slow breath (BREATH of its height, BREATH_HZ)
// and, the hero passing by, up to LEAN of its height at his run speed (never
// over LEAN_MOST of it; the same share for all: a tall one sways wider), coming on as
// he comes near and off as he goes (nothing over BRUSH_R px from him; the
// lighter the one going by, the less and the nearer): no flick, it only gives
// way, and one standing against it holds it off himself (HELD of that lean).
// A tall one swings slower than a low one (STIFF, DAMP are those of one
// TALL px high; LONG: within these times). The foot turns CURVE less than the top: dry wood
// hardly bends. Drawn as a mesh of rows, each turned about the foot as a
// whole, so it is nowhere sheared nor thinned. What hangs from a ceiling
// (`hangs`) sways the same, turned over: its lowest end the most.
//
const TALL = 90
const LONG = [0.55, 1.6]
const HELD = 0.3
const STIFF = 22
const DAMP = 5.2
const DT_MOST = 1 / 30
const BREATH_HZ = 0.23
const BRUSH_R = 44
const CURVE = 0.25
const LEAN = 0.4
const LEAN_MOST = 0.18
const BREATH = 0.009
const TAU = Math.PI * 2

/**
 * Creates one thing's sway.
 * @param {Object} cfg
 * @param {number} cfg.tall - How high it stands over its foot, or how far it hangs under it (px)
 * @param {boolean} [cfg.hangs=false] - It hangs down from its foot
 * @param {number} [cfg.phase=0] - Where in its breath it starts (rad)
 * @param {number} [cfg.give=1] - How much of the common sway it takes (a stiffer one: less)
 * @returns {Object} Sway inst; `bend`: how far aside its top is now, `speed`: how fast it goes there (a knock adds to it)
 */
export function create(cfg) {
  const give = cfg.tall * (cfg.give ?? 1)
  const quick = Math.sqrt(Math.max(LONG[0], Math.min(LONG[1], TALL / cfg.tall)))
  return { tall: cfg.tall, up: cfg.hangs ? -1 : 1, stiff: STIFF * quick * quick, damp: DAMP * quick, lean: give * LEAN, most: give * LEAN_MOST, breath: give * BREATH, phase: cfg.phase ?? 0, bend: 0, speed: 0 }
}

/**
 * Runs the sway on by a frame.
 * @param {Object} inst - Sway inst
 * @param {Array<{x: number, y1: number, y2: number, vx: number, half: number, full: number, force: number}>} swayers - Who is about: middle, top and foot, pace (px/s), half width (px), the pace that pushes hardest, how hard it pushes then (`force`, 1: as the hero)
 * @param {{x1: number, y1: number, x2: number, y2: number}} span - Where their feet are when they are at it (world rect)
 * @param {number} dt - Frame time (s)
 * @param {number} time - The scene's time (s)
 */
export function onUpdate(inst, swayers, span, dt, time) {
  const step = Math.min(dt, DT_MOST)
  let push = 0
  for (let i = 0; i < swayers.length; i++) {
    push += pushOf(swayers[i], span)
  }
  const rest = Math.sin(time * BREATH_HZ * TAU + inst.phase) * inst.breath + Math.max(-1, Math.min(1, push)) * inst.lean
  inst.speed += ((rest - inst.bend) * inst.stiff - inst.speed * inst.damp) * step
  inst.bend = Math.max(-inst.most, Math.min(inst.most, inst.bend + inst.speed * step))
}

/**
 * How far it is turned about its foot `up` px over it (below 0: under it).
 * @param {Object} inst - Sway inst
 * @param {number} up - Px over the foot
 * @returns {number} Radians, over 0: to the right
 */
export function turnAt(inst, up) {
  return inst.up * inst.bend / inst.tall * (1 - CURVE + CURVE * inst.up * up / inst.tall)
}

/**
 * Where a point of a swaying thing is now.
 * @param {{x: number, y: number}} foot - World point of its foot
 * @param {number} x - The point as it stands at rest, px off the foot
 * @param {number} y - The same, down
 * @param {number} turn - How far it is turned there (turnAt)
 * @param {{x: number, y: number}} out - Written: world point
 */
export function place(foot, x, y, turn, out) {
  out.x = foot.x + x * Math.cos(turn) - y * Math.sin(turn)
  out.y = foot.y + x * Math.sin(turn) + y * Math.cos(turn)
}

/**
 * Creates the mesh swaying pictures of one sprite are drawn by.
 * @param {Object} k - Kaplay instance
 * @param {string} sprite - The sprite (an atlas) they lie on
 * @param {number} rows - How many rows a picture is turned by
 * @returns {Object} Mesh
 */
export function createMesh(k, sprite, rows) {
  return {
    k,
    sprite,
    rows,
    frame: null,
    pts: Array.from({ length: rows * 2 }, () => k.vec2(0, 0)),
    uv: Array.from({ length: rows * 2 }, () => k.vec2(0, 0)),
    indices: Array.from({ length: rows - 1 }, (_, r) => [r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2]).flat()
  }
}

/**
 * Draws a picture swaying.
 * @param {Object} mesh - Mesh
 * @param {Object} sway - Sway inst
 * @param {{x: number, y: number}} foot - World point of its foot
 * @param {Object} pic - The picture
 * @param {{x: number, y: number, w: number, h: number}} pic.quad - Its place on the sprite (0 … 1)
 * @param {number} pic.x - Its left side, px off the foot
 * @param {number} pic.y - Its top, px off the foot (down)
 * @param {number} pic.w - Its width (px)
 * @param {number} pic.h - Its height (px)
 * @param {number} [opacity=1]
 */
export function draw(mesh, sway, foot, pic, opacity = 1) {
  mesh.frame ??= mesh.k.getSprite(mesh.sprite)?.data?.frames?.[0] ?? null
  if (!mesh.frame) return
  const { q, tex } = mesh.frame
  const { quad } = pic
  for (let r = 0; r < mesh.rows; r++) {
    const share = r / (mesh.rows - 1)
    const y = pic.y + pic.h * share
    const turn = turnAt(sway, -y)
    const v = q.y + q.h * (quad.y + quad.h * share)
    place(foot, pic.x, y, turn, mesh.pts[r * 2])
    place(foot, pic.x + pic.w, y, turn, mesh.pts[r * 2 + 1])
    mesh.uv[r * 2].x = q.x + q.w * quad.x
    mesh.uv[r * 2].y = v
    mesh.uv[r * 2 + 1].x = q.x + q.w * (quad.x + quad.w)
    mesh.uv[r * 2 + 1].y = v
  }
  mesh.k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, indices: mesh.indices, tex, opacity })
}
//
// How hard one going by pushes it (-1 … 1, over 0: to the right).
//
function pushOf(who, span) {
  if (who.y2 <= span.y1 || who.y1 >= span.y2) return 0
  const off = Math.max(span.x1 - who.x - who.half, who.x - who.half - span.x2, 0)
  const share = Math.max(-1, Math.min(1, who.vx / who.full))
  const side = off > 0 ? 0 : Math.max(-1, Math.min(1, ((span.x1 + span.x2) / 2 - who.x) / who.half))
  return (Math.max(0, 1 - off / (BRUSH_R * who.force)) * share + side * HELD * (1 - Math.abs(share))) * who.force
}
