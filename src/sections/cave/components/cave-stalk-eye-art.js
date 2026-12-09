import { parseHex } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import * as SkinMesh from '../../../utils/skin-mesh.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import { dryTone, DRY_MIX } from '../utils/cave-creature-paint.js'
import * as Art from '../utils/cave-eye-roots-art.js'
//
// A stalk-eye drawn as painted (eye_roots.png, cave-eye-roots-art.js) —
// the depths' one — in place of the drawn-by-code look
// (cave-stalk-eye.js keeps all it does; this only draws it). Its stalk
// is a mesh skinned over the picture's stalk (utils/skin-mesh.js): the
// picture's spine's joints follow the stalk's own (foot to eye), so it
// sways, bows and lunges as the other stalk-eyes do, its leaves and buds
// riding along. Its head is the picture's, turned with the stalk's last
// joint about the eye's middle, the eye in it drawn live in the painted
// opening (an ellipse: rx, ry, tilt): its white with a shaded top
// (SHADE_TOP of its height), the iris (its rim, body and the olive ring
// round its pupil: IRIS_BODY, IRIS_INNER of its radius) gliding across
// it as the eye looks about (LOOK_ACROSS of the way to the opening's end,
// LOOK_UPDOWN of its half height), the pupil as wide as the stalk-eye's
// own is to its rest (its glint GLINT_AT off it), all of it kept inside
// the opening (EYE_COLS columns across it), and the lids that shut over
// it as a man's do (the upper one onto the lower, which rises to SEAM of
// its half height down from the middle, the two MEET over each other;
// squinting, both close in onto a slit SLIT_AT of it down, SLIT_GAP open
// at its middle) — each lid's edge with a lit rim (LID_RIM of the half
// height, RIM_LEAST px at the least: thinner, it broke up into dots).
// Under the eye the painted opening is filled with the lid's flesh
// (OPENING_PAD times as big as the opening), so no painted white shows
// past the eye's edge, nor round its shut lids. Coiled round prey, its loops
// are a ribbon of the picture's stalk (RIBBON_HALF px either side of its
// spine, from RIBBON_FROM to RIBBON_TO along it, back and forth as long
// as the loops run), its eye on their end. The picture (stalk and head)
// is pulled toward the cave's dark (CAVE_CFG.rootEye shade), as are the
// eye's colours; withering, a dry copy (Art.dryOut, as the drawn
// stalk-eyes go) is drawn over it as far as it has withered, the eye's
// colours going the same way. Baked once per live k (film grain as on every bake): the
// stalk and the head and their dry copies on one atlas.
//
const SPRITE = 'cave0-eye-roots-stalk'
const GRAIN_SEED = 9520
const ATLAS_GAP = 2
const MESH = { cols: 5, rows: 24, blend: 0.35 }
const RIBBON_HALF = 22
const RIBBON_FROM = 60
const RIBBON_TO = 800
const EYE_COLS = 24
const SHADE_TOP = 0.22
const IRIS_BODY = 0.86
const IRIS_INNER = 0.55
const LOOK_ACROSS = 0.7
const LOOK_UPDOWN = 0.25
const GLINT_AT = { x: 0.9, y: -0.9, r: 0.35 }
const SEAM = 0.3
const MEET = 0.06
const SLIT_AT = 0.1
const SLIT_GAP = 0.16
const LID_RIM = 0.14
const RIM_LEAST = 1.5
const OPENING_PAD = 1.06
const DRY_STEPS = 64
const DEG = 180 / Math.PI
const C = CAVE_CFG.rootEye
const EYE_INKS = ['sclera', 'scleraShade', 'irisRim', 'iris', 'irisInner', 'pupil', 'glint', 'lid', 'lidLight']
const bakedFor = new WeakMap()

/**
 * The look of a stalk-eye as painted, for a stalk `length` world px long
 * from its foot to its eye's middle (the picture's spine scaled to it),
 * baked on this k if it is not yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.length - The stalk's length, foot to eye (world px)
 * @returns {Object} Art inst
 */
export function create(cfg) {
  const { k } = cfg
  const scale = cfg.length / Art.LENGTH
  const atlas = atlasOf(k, scale)
  const [sx1, sy1] = Art.STALK.box
  const joints = Art.STALK.joints.map(([x, y]) => ({ x: (x - sx1) * scale, y: (y - sy1) * scale })).reverse()
  return {
    k,
    scale,
    atlas,
    mesh: SkinMesh.create({ k, picture: { w: atlas.stalk.w, h: atlas.stalk.h }, scale: 1, cols: MESH.cols, rows: MESH.rows, joints, anchor: joints.length - 1, blend: MESH.blend }),
    pose: { joints: [], mirrored: false },
    batch: PolyBatch.create(),
    inks: null,
    inksAt: -1,
    living: livingInks(),
    dryTo: hexRgb(CAVE_CFG.creature.dry),
    tone: { r: 0, g: 0, b: 0 },
    at: { x: 0, y: 0, tx: 0, ty: 0 },
    ribbon: { pts: [], uv: [], indices: [], run: [], neck: [null, null] },
    head: { sprite: SPRITE, quad: kQuad(k, atlas.head.quad), pos: k.vec2(0, 0), width: atlas.head.w, height: atlas.head.h, angle: 0, anchor: k.vec2(atlas.head.ax, atlas.head.ay), opacity: 1 },
    headDry: kQuad(k, atlas.headDry.quad)
  }
}

/**
 * Draws the stalk along its joints (foot first: the stalk-eye's reach),
 * its dry copy over it as far as it has withered.
 * @param {Object} inst - Art inst
 * @param {Array<{x: number, y: number}>} joints - World joints, foot to eye
 * @param {number} dry - How far it has withered (0 … 1)
 */
export function drawStalk(inst, joints, dry) {
  const tex = texOf(inst)
  if (!tex) return
  const pose = inst.pose
  for (let i = 0; i < joints.length; i++) pose.joints[i] = joints[joints.length - 1 - i]
  SkinMesh.setJoints(inst.mesh, pose)
  SkinMesh.onDraw(inst.mesh, tex, inst.atlas.stalk.quad)
  dry > 0 && SkinMesh.onDraw(inst.mesh, tex, inst.atlas.stalkDry.quad, { opacity: dry })
}

/**
 * Draws the stalk on from its neck: from its last joint but one through
 * its tip and on along its loops round prey — the loops on one side only
 * (`front`: the near halves, else the far ones with the neck), as a ribbon
 * of the picture's stalk, its dry copy over it.
 * @param {Object} inst - Art inst
 * @param {{x: number, y: number}} neck - The stalk's last joint but one
 * @param {{x: number, y: number}} tip - Its tip (where its loops begin)
 * @param {Array<{x: number, y: number}>} loops - Its loops' points
 * @param {ArrayLike<number>} sides - Each loop point's side (1: near)
 * @param {number} count - How many loop points there are
 * @param {boolean} front - The near halves (else the far ones and the neck)
 * @param {number} dry - How far it has withered (0 … 1)
 */
export function drawCoil(inst, neck, tip, loops, sides, count, front, dry) {
  const tex = texOf(inst)
  if (!tex) return
  const { run, neck: top } = inst.ribbon
  let prev = tip
  let s = Math.hypot(tip.x - neck.x, tip.y - neck.y)
  top[0] = neck
  top[1] = tip
  front || drawRun(inst, tex, top, 0, dry)
  let i = 0
  while (i < count) {
    const side = sides[i]
    run.length = 0
    run.push(prev)
    while (i < count && sides[i] === side) run.push(loops[i++])
    prev = run[run.length - 1]
    side === (front ? 1 : 0) && drawRun(inst, tex, run, s, dry)
    s += pathLength(run)
  }
}

/**
 * Draws the head (turned the stalk's last bone's way, `way` rad, about
 * the eye's middle) and the eye in its opening: looking `lookX`, `lookY`
 * of the way it may (-1 … 1 each, world), its pupil `pupil` times as wide
 * as at rest, shut as far as `close`, squinting as far as `squint`.
 * @param {Object} inst - Art inst
 * @param {Object} eye - {x, y: the eye's middle, way: the way its stalk runs into it (rad), close, squint}
 * @param {number} lookX - Across (-1 … 1)
 * @param {number} lookY - Up and down (-1 … 1)
 * @param {number} pupil - Pupil width to its rest's
 * @param {number} dry - How far it has withered (0 … 1)
 */
export function drawHead(inst, eye, lookX, lookY, pupil, dry) {
  const tex = texOf(inst)
  if (!tex) return
  const turn = eye.way - Art.NECK_WAY
  const head = inst.head
  const living = head.quad
  head.pos.x = eye.x
  head.pos.y = eye.y
  head.angle = turn * DEG
  head.opacity = 1
  inst.k.drawSprite(head)
  if (dry > 0) {
    head.quad = inst.headDry
    head.opacity = dry
    inst.k.drawSprite(head)
    head.quad = living
  }
  addEye(inst, eye, turn + Art.HEAD.eye.tilt, lookX, lookY, pupil, inksOf(inst, dry))
  PolyBatch.flush(inst.batch, inst.k)
}
//
// The atlas on this k (baked if it is not yet, or for another size).
//
function atlasOf(k, scale) {
  const own = bakedFor.get(k)
  if (own && own.scale === scale) return own
  const atlas = bakeAtlas(k, scale)
  bakedFor.set(k, atlas)
  return atlas
}
//
// The stalk and the head cut at `scale`, pulled toward the cave's dark,
// the head faded out over its lowest rows; each with its dry copy beside
// it; film-grained; loaded.
//
function bakeAtlas(k, scale) {
  const stalk = Art.cut(Art.STALK, scale)
  const head = Art.cut(Art.HEAD, scale)
  fillOpening(head.ctx, scale)
  fadeBottom(head, (Art.HEAD.fadeFrom - Art.HEAD.box[1]) * scale)
  const parts = [stalk, head]
  parts.forEach(part => Art.toneToward(part.ctx, C.shade, C.shadeAmount))
  const w = stalk.canvas.width + head.canvas.width + ATLAS_GAP * 3
  const rowH = Math.max(stalk.canvas.height, head.canvas.height)
  const canvas = document.createElement('canvas')
  canvas.width = w * 2
  canvas.height = rowH + ATLAS_GAP * 2
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const places = { stalk: ATLAS_GAP, head: stalk.canvas.width + ATLAS_GAP * 2 }
  ctx.drawImage(stalk.canvas, places.stalk, ATLAS_GAP)
  ctx.drawImage(head.canvas, places.head, ATLAS_GAP)
  ctx.drawImage(stalk.canvas, w + places.stalk, ATLAS_GAP)
  ctx.drawImage(head.canvas, w + places.head, ATLAS_GAP)
  Art.dryOut(ctx, w, 0, w, canvas.height)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  const [hx1, hy1, hx2, hy2] = Art.HEAD.box
  const eyeX = (Art.HEAD.eye.x - hx1) / (hx2 - hx1)
  const eyeY = (Art.HEAD.eye.y - hy1) / (hy2 - hy1)
  const atlas = {
    scale,
    stalk: partOf(canvas, places.stalk, stalk.canvas),
    stalkDry: partOf(canvas, w + places.stalk, stalk.canvas),
    head: { ...partOf(canvas, places.head, head.canvas), ax: eyeX * 2 - 1, ay: eyeY * 2 - 1 },
    headDry: partOf(canvas, w + places.head, head.canvas)
  }
  parts.forEach(part => {
    part.canvas.width = 0
    part.canvas.height = 0
  })
  return atlas
}
//
// A part's place on the atlas (px) and its quad there.
//
function partOf(canvas, x, part) {
  const y = ATLAS_GAP
  return { x, y, w: part.width, h: part.height, quad: { x: x / canvas.width, y: y / canvas.height, w: part.width / canvas.width, h: part.height / canvas.height } }
}
//
// A part's quad as Kaplay's own (drawSprite takes no other).
//
function kQuad(k, quad) {
  return k.quad(quad.x, quad.y, quad.w, quad.h)
}
//
// The painted opening (OPENING_PAD times as big) filled with the lid's
// flesh: the eye is drawn live over it.
//
function fillOpening(ctx, scale) {
  const spec = Art.HEAD.eye
  ctx.save()
  ctx.fillStyle = C.lid
  ctx.beginPath()
  ctx.ellipse((spec.x - Art.HEAD.box[0]) * scale, (spec.y - Art.HEAD.box[1]) * scale, spec.rx * scale * OPENING_PAD, spec.ry * scale * OPENING_PAD, spec.tilt, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
//
// A part faded out from `from` px down to its bottom.
//
function fadeBottom(part, from) {
  const { ctx, canvas } = part
  const g = ctx.createLinearGradient(0, from, 0, canvas.height)
  g.addColorStop(0, 'rgba(0, 0, 0, 0)')
  g.addColorStop(1, 'rgba(0, 0, 0, 1)')
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = g
  ctx.fillRect(0, from, canvas.width, canvas.height - from)
  ctx.restore()
}
//
// The atlas's texture on this k (null before it is loaded).
//
function texOf(inst) {
  return inst.k.getSprite(SPRITE)?.data?.frames?.[0]?.tex ?? null
}
//
// One run of the stalk's ribbon (its points, `s0` world px on from the
// neck): a strip RIBBON_HALF scaled either side of the run, mapped onto
// the picture's stalk along its spine (back and forth between RIBBON_FROM
// and RIBBON_TO); its dry copy over it.
//
function drawRun(inst, tex, run, s0, dry) {
  if (run.length < 2) return
  const r = inst.ribbon
  const k = inst.k
  const half = RIBBON_HALF * inst.scale
  const part = inst.atlas.stalk
  const [bx, by] = Art.STALK.box
  const n = run.length
  let s = s0
  for (let i = 0; i < n; i++) {
    i > 0 && (s += Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y))
    const a = run[Math.max(0, i - 1)]
    const b = run[Math.min(n - 1, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / len
    const ny = (b.x - a.x) / len
    Art.spineAt(bounce(s / inst.scale), inst.at)
    const at = inst.at
    vec(r.pts, i * 2, k).set(run[i].x + nx * half, run[i].y + ny * half)
    vec(r.pts, i * 2 + 1, k).set(run[i].x - nx * half, run[i].y - ny * half)
    const ux = -at.ty * RIBBON_HALF
    const uy = at.tx * RIBBON_HALF
    vec(r.uv, i * 2, k).set(uvX(part, (at.x + ux - bx) * inst.scale), uvY(part, (at.y + uy - by) * inst.scale))
    vec(r.uv, i * 2 + 1, k).set(uvX(part, (at.x - ux - bx) * inst.scale), uvY(part, (at.y - uy - by) * inst.scale))
  }
  r.pts.length = n * 2
  r.uv.length = n * 2
  r.indices.length = 0
  for (let i = 0; i < n - 1; i++) r.indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  k.drawPolygon({ pts: r.pts, uv: r.uv, tex, indices: r.indices })
  if (dry <= 0) return
  const shift = inst.atlas.stalkDry.quad.x - part.quad.x
  for (let i = 0; i < r.uv.length; i++) r.uv[i].x += shift
  k.drawPolygon({ pts: r.pts, uv: r.uv, tex, indices: r.indices, opacity: dry })
}
//
// A place along the picture's stalk for one along the ribbon: back and
// forth between RIBBON_FROM and RIBBON_TO (no seam where it turns).
//
function bounce(s) {
  const span = RIBBON_TO - RIBBON_FROM
  const t = ((s % (span * 2)) + span * 2) % (span * 2)
  return RIBBON_FROM + (t <= span ? t : span * 2 - t)
}
function uvX(part, px) {
  return part.quad.x + Math.max(0, Math.min(part.w, px)) / part.w * part.quad.w
}
function uvY(part, py) {
  return part.quad.y + Math.max(0, Math.min(part.h, py)) / part.h * part.quad.h
}
function vec(list, i, k) {
  return list[i] ?? (list[i] = k.vec2(0, 0))
}
function pathLength(pts) {
  let sum = 0
  for (let i = 1; i < pts.length; i++) sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  return sum
}
//
// The eye in the painted opening (see the header), column by column
// across it, in its own frame turned `angle` rad about its middle: the
// white and its shaded top, the iris's rim, body and inner ring, the
// pupil, its glint; then the lids.
//
function addEye(inst, eye, angle, lookX, lookY, pupil, inks) {
  const spec = Art.HEAD.eye
  const s = inst.scale
  const rx = spec.rx * s
  const ry = spec.ry * s
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const lx = lookX * cos + lookY * sin
  const ly = -lookX * sin + lookY * cos
  const irisR = Art.HEAD.iris.r * s
  const ix = Math.max(-1, Math.min(1, lx)) * (rx - irisR * IRIS_BODY) * LOOK_ACROSS
  const iy = Math.max(-1, Math.min(1, ly)) * ry * LOOK_UPDOWN
  const pupilR = Art.HEAD.pupil * s * pupil
  const frame = { x: eye.x, y: eye.y, cos, sin, rx, ry }
  for (let i = 0; i < EYE_COLS; i++) {
    const u0 = i / EYE_COLS * 2 - 1
    const u1 = (i + 1) / EYE_COLS * 2 - 1
    const h0 = Math.sqrt(Math.max(0, 1 - u0 * u0)) * ry
    const h1 = Math.sqrt(Math.max(0, 1 - u1 * u1)) * ry
    addBand(inst, frame, u0 * rx, u1 * rx, -h0, -h1, h0, h1, inks.sclera)
    addBand(inst, frame, u0 * rx, u1 * rx, -h0, -h1, -h0 + h0 * 2 * SHADE_TOP, -h1 + h1 * 2 * SHADE_TOP, inks.scleraShade)
    addDiscColumn(inst, frame, u0 * rx, u1 * rx, h0, h1, ix, iy, irisR, inks.irisRim)
    addDiscColumn(inst, frame, u0 * rx, u1 * rx, h0, h1, ix, iy, irisR * IRIS_BODY, inks.iris)
    addDiscColumn(inst, frame, u0 * rx, u1 * rx, h0, h1, ix, iy, irisR * IRIS_INNER, inks.irisInner)
    addDiscColumn(inst, frame, u0 * rx, u1 * rx, h0, h1, ix, iy, pupilR, inks.pupil)
  }
  const gx = ix + pupilR * GLINT_AT.x
  const gy = iy + pupilR * GLINT_AT.y
  ;(gx / rx) ** 2 + (gy / ry) ** 2 < 1 && PolyBatch.addDisc(inst.batch, toX(frame, gx, gy), toY(frame, gx, gy), pupilR * GLINT_AT.r, inks.glint)
  addLids(inst, frame, eye.close, eye.squint, inks)
}
//
// The lids over the opening, column by column (see the header): the
// upper one from the top down to its edge, the lower one from its edge
// down; each edge's lit rim.
//
function addLids(inst, frame, close, squint, inks) {
  const { rx, ry } = frame
  const rim = Math.max(RIM_LEAST, ry * LID_RIM)
  for (let i = 0; i < EYE_COLS; i++) {
    const u0 = i / EYE_COLS * 2 - 1
    const u1 = (i + 1) / EYE_COLS * 2 - 1
    const h0 = Math.sqrt(Math.max(0, 1 - u0 * u0))
    const h1 = Math.sqrt(Math.max(0, 1 - u1 * u1))
    const up0 = Math.max(-h0, Math.min(h0, upperEdge(u0, h0, close, squint))) * ry
    const up1 = Math.max(-h1, Math.min(h1, upperEdge(u1, h1, close, squint))) * ry
    const lo0 = Math.max(-h0, Math.min(h0, lowerEdge(u0, h0, close, squint))) * ry
    const lo1 = Math.max(-h1, Math.min(h1, lowerEdge(u1, h1, close, squint))) * ry
    const x0 = u0 * rx
    const x1 = u1 * rx
    ;(up0 > -h0 * ry || up1 > -h1 * ry) && addUpper(inst, frame, x0, x1, -h0 * ry, -h1 * ry, up0, up1, rim, inks)
    ;(lo0 < h0 * ry || lo1 < h1 * ry) && addLower(inst, frame, x0, x1, h0 * ry, h1 * ry, lo0, lo1, rim, inks)
  }
}
function addUpper(inst, frame, x0, x1, top0, top1, e0, e1, rim, inks) {
  addBand(inst, frame, x0, x1, top0, top1, e0, e1, inks.lid)
  addBand(inst, frame, x0, x1, Math.max(top0, e0 - rim), Math.max(top1, e1 - rim), e0, e1, inks.lidLight)
}
function addLower(inst, frame, x0, x1, bottom0, bottom1, e0, e1, rim, inks) {
  addBand(inst, frame, x0, x1, e0, e1, bottom0, bottom1, inks.lid)
  addBand(inst, frame, x0, x1, e0, e1, Math.min(bottom0, e0 + rim), Math.min(bottom1, e1 + rim), inks.lidLight)
}
//
// The upper and the lower lid's edges `u` of the way across the opening
// (-1 … 1; h: its half height there, the opening's half height 1).
//
function upperEdge(u, h, close, squint) {
  const open = -h + (SLIT_AT * h - SLIT_GAP * (1 - u * u) + h) * squint
  return open + (lowerEdge(u, h, close, squint) + MEET - open) * close
}
function lowerEdge(u, h, close, squint) {
  const open = h + (SLIT_AT * h + SLIT_GAP * (1 - u * u) - h) * squint
  return open + (SEAM * h - open) * close
}
//
// One column (x0 … x1 in the eye's frame) of a band from its top to its
// bottom edge at either side (nothing where it is empty).
//
function addBand(inst, frame, x0, x1, top0, top1, bottom0, bottom1, color) {
  if (bottom0 <= top0 && bottom1 <= top1) return
  PolyBatch.addQuad(inst.batch, toX(frame, x0, top0), toY(frame, x0, top0), toX(frame, x1, top1), toY(frame, x1, top1), toX(frame, x1, Math.max(top1, bottom1)), toY(frame, x1, Math.max(top1, bottom1)), toX(frame, x0, Math.max(top0, bottom0)), toY(frame, x0, Math.max(top0, bottom0)), color)
}
//
// One column of a disc (middle cx, cy, radius r) kept inside the opening
// (its half heights h0, h1 at the column's sides).
//
function addDiscColumn(inst, frame, x0, x1, h0, h1, cx, cy, r, color) {
  const c0 = chord(r, x0 - cx)
  const c1 = chord(r, x1 - cx)
  if (c0 < 0 && c1 < 0) return
  const m0 = Math.max(0, c0)
  const m1 = Math.max(0, c1)
  addBand(inst, frame, x0, x1, Math.max(-h0, cy - m0), Math.max(-h1, cy - m1), Math.min(h0, cy + m0), Math.min(h1, cy + m1), color)
}
//
// A disc's half chord `dx` off its middle (negative: it does not reach).
//
function chord(r, dx) {
  return r * r >= dx * dx ? Math.sqrt(r * r - dx * dx) : -1
}
function toX(frame, x, y) {
  return frame.x + x * frame.cos - y * frame.sin
}
function toY(frame, x, y) {
  return frame.y + x * frame.sin + y * frame.cos
}
//
// The eye's colours as far as it has withered (made again only when that
// has moved by a DRY_STEPS-th).
//
function inksOf(inst, dry) {
  const at = Math.round(dry * DRY_STEPS)
  if (inst.inks && at === inst.inksAt) return inst.inks
  inst.inksAt = at
  const mix = DRY_MIX * at / DRY_STEPS
  inst.inks = Object.fromEntries(EYE_INKS.map(key => {
    const tone = dryTone(inst.living[key], inst.dryTo, mix, inst.tone)
    return [key, inst.k.rgb(tone.r, tone.g, tone.b)]
  }))
  return inst.inks
}
//
// The eye's living colours, pulled toward the cave's dark as the picture
// is (see CAVE_CFG.rootEye).
//
function livingInks() {
  const shade = hexRgb(C.shade)
  return Object.fromEntries(EYE_INKS.map(key => {
    const c = hexRgb(C[key])
    return [key, { r: c.r + (shade.r - c.r) * C.shadeAmount, g: c.g + (shade.g - c.g) * C.shadeAmount, b: c.b + (shade.b - c.b) * C.shadeAmount }]
  }))
}
function hexRgb(hex) {
  const [r, g, b] = parseHex(hex)
  return { r, g, b }
}
