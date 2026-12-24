import { forgetPicture, lazyPicture, pictureOf, cutSheetPieces } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, applyForestFilmGrainToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { createCanvasAtlasBuilder, parseHex } from '../../../utils/helper.js'
import { fbm2, perlin2 } from '../../../utils/gradient-noise.js'
import { along } from '../../../utils/measured-way.js'
import * as Turn from './forest-valera-turn.js'

//
// Valera's parts cut from assets/forest/valera.png — the long body with the
// head, two pairs of wings, four legs of three parts each —, baked at world
// size into one atlas once per live k, graded and grained like the forest's
// other baked material. The picture loads once first asked for (lazyPicture).
//
// The body lies on the sheet almost straight, tail to the left: it is baked
// straightened out, its middle line (MIDDLE: sheet y every MIDDLE_STEP px from
// BODY_FROM) put on the middle of a strip, to be bent along any line. The strip
// ends under the head, which is a piece of its own (an ellipse round the face
// with its hood), turned round HEAD_MID; where it is cut off the neck it gets
// the drawing's own outline, OUTLINE sheet px wide. Both are baked as seen while
// it turns round too (forest-valera-turn.js).
//
const URL = 'forest/compact/valera.webp'
const GRAIN_SEED = 7301
const BODY = { x: 30, y: 126, w: 1464, h: 124 }
const BODY_FROM = 35
const BODY_TO = 1365
const HIPS = 930
const OUTLINE = 5
const MIDDLE_STEP = 45
const MIDDLE = [187, 187, 187.5, 187.5, 188, 188.5, 188, 188.5, 189, 189, 189, 189, 188.5, 189, 189, 188.5, 188.5, 188.5, 188, 187.5, 187.5, 187.5, 188, 188, 187.5, 188.5, 189, 189, 188.5, 187.5, 187]
const BODY_THICK = 108
const HEAD = { x: 1334, y: 127, w: 158, h: 121 }
const HEAD_MID = { x: 1413, y: 187 }
const HEAD_CUT = { x: 1413, y: 187, rx: 77, ry: 59 }
//
// World px a sheet px: along the body and across it, the head, the wings, the
// legs — the hind and the fore ones, their paws smaller yet.
//
const SCALE = { long: 0.125, thick: 0.165, head: 0.2, wing: 0.115, hind: [0.112, 0.112, 0.085], fore: [0.08, 0.08, 0.064] }
//
// How large it is drawn, all of it, and how many baked px a world px has: its
// outlines are thinner than a world px.
//
export const SIZE = 0.88
export const DENSE = 2
//
// The tail seen on its back, for where it is wound round a branch: the green
// upper part of the painted side (it is half as thick as TAIL_HALF, sheet px,
// from the tip to the hips; down to BACK_TO of that past its middle) spread over
// its whole breadth, its spots along the middle, rounded by a shade toward both
// edges (BACK_SHADE: how dark, from where on) and outlined.
//
const TAIL_HALF = [3, 13, 19, 24.5, 29.5, 33.5, 38, 43.5, 47.5]
const BACK_TO = 0.1
const BACK_LINE = 0.8
const BACK_SHADE = { by: 0.62, from: 0.35 }
//
// Its tail gone into the ground goes on there as its root: the same picture,
// from the place it is cut off at. The tail is a row of TAIL_STATIONS points; it
// goes into the soil at the one PLANT.cut, the root begins PLANT.lap of them
// higher, under it, and has PLANT.stations of its own, a station of the picture
// as long as one of the tail's. It thins as the power PLANT.thin of what is left.
//
export const TAIL_STATIONS = 30
export const PLANT = { cut: 15, lap: 5, stations: 36, thin: 0.72 }
//
// On the root the painted tail gets smaller all over as the root thins, down to
// PLANTED.least sheet px of its half; bark comes over it from PLANTED.from of the
// root's way on, up to PLANTED.bark of it at the tip. PLANTED.room: how much
// broader than the painted tail the picture is, clear of its edge.
//
const PLANTED = { h: 20, least: 11, from: 0.3, bark: 0.85, room: 1.05 }
//
// A grain the root draws up: a disc GRAIN_SIZE px across, soft from GRAIN_CORE of
// its radius on.
//
const GRAIN_SIZE = 12
const GRAIN_CORE = 0.35
//
// The wings (sheet px), each turned round its root; they are a little see-through.
//
const WINGS = [
  { x: 28, y: 332, w: 709, h: 183, root: { x: 727, y: 467 } },
  { x: 78, y: 553, w: 605, h: 120, root: { x: 673, y: 621 } },
  { x: 791, y: 331, w: 713, h: 185, root: { x: 1494, y: 468 } },
  { x: 838, y: 558, w: 608, h: 116, root: { x: 1436, y: 620 } }
]
const WING_ALPHA = 0.86
//
// The legs: the near hind one, the near fore one, the far hind and the far fore
// one, each a thigh, a shin and a paw (their boxes' corners), and in such a box
// the joint a part hangs by and its other end. Each is baked without its outline
// too (INNER sheet px in from its edge): laid over the whole leg, it hides the
// outlines inside the joints, and the leg has one round it all.
//
const LEGS = [
  [[31, 784], [158, 801], [242, 814]],
  [[413, 784], [541, 801], [624, 815]],
  [[789, 787], [918, 801], [1004, 815]],
  [[1172, 786], [1303, 801], [1389, 814]]
]
const INNER = { by: 6.5, ways: 16 }
const LEG_PARTS = [
  { w: 122, h: 116, from: { x: 91, y: 31 }, to: { x: 29, y: 93 } },
  { w: 81, h: 114, from: { x: 58, y: 21 }, to: { x: 19, y: 93 } },
  { w: 113, h: 115, from: { x: 90, y: 21 }, to: { x: 23, y: 91 } }
]
//
// The black eyes on the head (sheet px): where a pupil rests, how far it may
// roam inside the black (rx, ry), its own size (pr). A pupil is only a few
// world px across, so it is baked as a smoothed disc with PUPIL_PAD px of clear
// room and drawn 1:1. Shut, an eye is under a lid: skin over the black (lid:
// middle, half sizes, turn), a dark line of lashes along its lower edge.
//
const EYES = [
  { x: 1402, y: 190, rx: 15, ry: 7, pr: 8, lid: { rx: 40, ry: 23, turn: 0.45 } },
  { x: 1475, y: 192, rx: 3, ry: 8, pr: 6, lid: { rx: 9, ry: 21, turn: 0.22 } }
]
const PUPIL_PAD = 1
//
// The parts are turned every way: read unsmoothed, their thin outlines would
// come out dashed.
//
const ATLAS = { filter: 'linear', singular: true }
const LASH_W = 6
const LASH_BOW = 0.55
const LASH_LONG = 0.82
//
// The root's skin, w px long and h px thick: a round stem lit from its upper
// edge (LIT of its thickness off the middle), its tone going from one row of
// tones to the next along it, FIBRES streaks of bark along it, a crease with a
// swelling after it every CREASE px or so, its outline a little uneven and soft,
// dark toward the lower edge.
//
const ROOT_SKIN = { w: 168, h: 10 }
const SKIN_LIT = 0.36
const SKIN_FIBRES = { along: 0.055, across: 0.62, by: 0.34 }
const SKIN_CREASE = { every: 19, uneven: 0.5, wide: 1.8, by: 0.15 }
const SKIN_EDGE = { along: 0.16, by: 0.16, soft: 0.3 }
const SKIN_SHADE = 0.52
const SKIN_ROUND = 0.62
const image = lazyPicture(URL)
const bakedByK = new WeakMap()

/**
 * Bakes the parts once per live k into one atlas (waits for the picture to
 * load). A part turned round a point comes with that point's anchor
 * ({ x, y } in -1..1 across its tile).
 * @param {Object} k - Kaplay instance
 * @param {{pupil: string, lid: string, lash: string, shade: string, outline: string, grain: string, rootTones: string[][]}} colors - Hex colours: the pupils', a shut eye's, the shade on the tail's back, the outline, the grains its root draws up, the root's (from its top to its tip; each dark, middle, light)
 * @returns {Promise<Object|null>} Baked parts (px of their tiles are DENSE a world px, their other sizes world px): body (its strip's `tiles`, one a rolled view: Turn.rollView, `tile` the painted side, `tailBack` the tail's seen on its back, tip to hips, `hips` the
 *   share of it from the tail's tip to the hips, `tail` and `torso` px long,
 *   `taper` a row of the painted tail's thickness from its tip to the hips,
 *   `thick` px across the tile), heads: the head's views as it turns (Turn.faceView),
 *   each its tile, its tile with the eyes shut and the eyes on it (off the head's middle; roam radii), headAnchor, pupils (a tile an eye), wings (fore, hind; near,
 *   far; each `long` px), legs (near hind, near fore, far hind, far fore: three
 *   parts each, `fill` its tile without the outline, `turn` the way it points on its tile, `long` px), root: the `skin` of what leaves it, its own `tail` picture (`room` times as broad as the root), a `grain` (null if the picture failed to load)
 */
export async function load(k, colors) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const legBoxes = LEGS.flatMap(leg => leg.map(([x, y], i) => ({ x, y, w: LEG_PARTS[i].w, h: LEG_PARTS[i].h })))
  const [body, ...rest] = cutSheetPieces(img, [BODY, ...WINGS, ...legBoxes])
  const atlas = createCanvasAtlasBuilder(null, ATLAS)
  let seed = GRAIN_SEED
  const bake = canvas => atlas.register(graded(canvas, seed++))
  const alike = canvases => {
    const same = seed++
    return canvases.map(canvas => atlas.register(graded(canvas, same)))
  }
  const strips = alike(Turn.rolledViews(straightBody(body), OUTLINE * SCALE.thick * DENSE, colors.outline))
  const tailBack = bake(tailFromBack(body, colors))
  const [open, shut] = [false, true].map(isShut => alike(Turn.turnedHeads(cutHead(body, colors, isShut), { x: HEAD_CUT.x - HEAD.x, y: HEAD_CUT.y - HEAD.y, rx: HEAD_CUT.rx }, OUTLINE, colors.outline).map(canvas => scaled(canvas, SCALE.head))))
  const wings = WINGS.map((wing, i) => ({ tile: bake(scaled(rest[i], SCALE.wing, WING_ALPHA)), anchor: anchorOf(wing, wing.root), long: (wing.root.x - wing.x) * SCALE.wing }))
  const legs = LEGS.map((leg, l) => leg.map((_, i) => legPart(bake, rest[WINGS.length + l * LEG_PARTS.length + i], LEG_PARTS[i], (l % 2 ? SCALE.fore : SCALE.hind)[i])))
  const eyes = Turn.turnedEyes(EYES.map(eye => ({ x: (eye.x - HEAD_MID.x) * SCALE.head, y: (eye.y - HEAD_MID.y) * SCALE.head, rx: eye.rx * SCALE.head, ry: eye.ry * SCALE.head })), HEAD_CUT.rx * SCALE.head)
  const pupils = EYES.map(eye => atlas.register(bakePupil(eye.pr * SCALE.head * DENSE, colors.pupil, seed++)))
  const root = {
    skin: bake(paintSkin(ROOT_SKIN, colors.rootTones, seed)),
    tail: bake(plantedTail(body, colors.rootTones, seed)),
    room: PLANTED.room,
    grain: bake(softDisc(GRAIN_SIZE, colors.grain))
  }
  atlas.build(k)
  body.width = 0
  const out = {
    body: { tiles: strips, tile: strips[(strips.length - 1) / 2], tailBack, hips: (HIPS - BODY_FROM) / (BODY_TO - BODY_FROM), taper: TAIL_HALF.map(half => half * 2 * SCALE.thick), tail: (HIPS - BODY_FROM) * SCALE.long, torso: (BODY_TO - HIPS) * SCALE.long, thick: BODY_THICK * SCALE.thick },
    heads: open.map((tile, i) => ({ tile, shut: shut[i], eyes: eyes[i] })),
    headAnchor: anchorOf(HEAD, HEAD_MID),
    pupils,
    wings,
    legs,
    root
  }
  bakedByK.set(k, out)
  return out
}

/**
 * Gives the picture back (a level that never draws it is running): what is
 * baked of it stays; load takes it anew for a k it has not baked for.
 */
export function release() {
  forgetPicture(image)
}
//
// The body straightened out: every column of the strip is a slice of the sheet
// round the body's middle there.
//
function straightBody(cut) {
  const canvas = newCanvas((BODY_TO - BODY_FROM) * SCALE.long * DENSE, BODY_THICK * SCALE.thick * DENSE)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const slice = 1 / (SCALE.long * DENSE)
  for (let i = 0; i < canvas.width; i++) {
    const x = BODY_FROM + i * slice
    const middle = along(MIDDLE, (x + slice / 2 - BODY_FROM) / MIDDLE_STEP / (MIDDLE.length - 1))
    ctx.drawImage(cut, x - BODY.x, middle - BODY_THICK / 2 - BODY.y, slice, BODY_THICK, i, 0, 1, canvas.height)
  }
  return canvas
}
//
// The tail's strip as seen on its back.
//
function tailFromBack(cut, { shade, outline }) {
  const canvas = newCanvas((HIPS - BODY_FROM) * SCALE.long * DENSE, BODY_THICK * SCALE.thick * DENSE)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const slice = 1 / (SCALE.long * DENSE)
  for (let i = 0; i < canvas.width; i++) {
    const x = BODY_FROM + i * slice
    const middle = along(MIDDLE, (x + slice / 2 - BODY_FROM) / MIDDLE_STEP / (MIDDLE.length - 1))
    const half = along(TAIL_HALF, i / (canvas.width - 1))
    const out = half * SCALE.thick * DENSE
    ctx.globalAlpha = 1
    const from = Math.min(OUTLINE, half)
    ctx.drawImage(cut, x - BODY.x, middle - half + from - BODY.y, slice, half * (1 + BACK_TO) - from, i, canvas.height / 2 - out, 1, out * 2)
    for (let y = Math.floor(canvas.height / 2 - out); y < canvas.height / 2 + out; y++) {
      const off = Math.min(1, Math.abs(y + 0.5 - canvas.height / 2) / out)
      const isEdge = (1 - off) * out < BACK_LINE * DENSE
      ctx.fillStyle = isEdge ? outline : shade
      ctx.globalAlpha = isEdge ? 1 : BACK_SHADE.by * Math.max(0, (off - BACK_SHADE.from) / (1 - BACK_SHADE.from)) ** 2
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillRect(i, y, 1, 1)
      ctx.globalCompositeOperation = 'source-over'
    }
  }
  return canvas
}
//
// The picture of the root the tail goes on as: slice by slice from where the
// tail is cut off, each spread over the whole height (the root's own breadth is
// laid by its line), as far along the tail as keeps its spots in shape; bark
// over it further down.
//
function plantedTail(cut, tones, seed) {
  const { cut: at, lap, stations, thin } = PLANT
  const { h, least, from, bark, room } = PLANTED
  const station = (HIPS - BODY_FROM) / (TAIL_STATIONS - 1)
  const w = Math.round((lap + stations - 1) * station * SCALE.long * SIZE * DENSE)
  const canvas = newCanvas(w, h)
  const ctx = canvas.getContext('2d')
  const slice = (lap + stations - 1) * station / w
  const top = HIPS - at * station
  const thick = halfAt(top)
  const skin = paintSkin({ w, h }, tones, seed)
  let x = HIPS - (at - lap) * station
  ctx.imageSmoothingQuality = 'high'
  for (let i = 0; i < w; i++) {
    const down = Math.max(0, i * slice / station - lap) / (stations - 1)
    const half = Math.max(least, halfAt(x))
    const middle = along(MIDDLE, (x - BODY_FROM) / MIDDLE_STEP / (MIDDLE.length - 1))
    ctx.drawImage(cut, x - slice - BODY.x, middle - half * room - BODY.y, slice, half * room * 2, i, 0, 1, h)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = bark * Math.max(0, (down - from) / (1 - from)) ** 0.5
    ctx.drawImage(skin, i, 0, 1, h, i, 0, 1, h)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    halfAt(x) > least && (x -= down > 0 ? slice * Math.min(1, half / (thick * (1 - down) ** thin)) : slice)
  }
  skin.width = 0
  return canvas
}
function halfAt(x) {
  return along(TAIL_HALF, (x - BODY_FROM) / (HIPS - BODY_FROM))
}
function softDisc(size, hex) {
  const canvas = newCanvas(size, size)
  const ctx = canvas.getContext('2d')
  const light = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  light.addColorStop(GRAIN_CORE, hex)
  light.addColorStop(1, `${hex}00`)
  ctx.fillStyle = light
  ctx.fillRect(0, 0, size, size)
  return canvas
}
//
// The head on its own, outlined where it is cut off the neck, its eyes shut or not.
//
function cutHead(cut, colors, isShut) {
  const canvas = newCanvas(HEAD.w, HEAD.h)
  const ctx = canvas.getContext('2d')
  ctx.translate(-HEAD.x, -HEAD.y)
  ctx.beginPath()
  ctx.ellipse(HEAD_CUT.x, HEAD_CUT.y, HEAD_CUT.rx, HEAD_CUT.ry, 0, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(cut, BODY.x, BODY.y)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.strokeStyle = colors.outline
  ctx.lineWidth = OUTLINE * 2
  ctx.beginPath()
  ctx.ellipse(HEAD_CUT.x, HEAD_CUT.y, HEAD_CUT.rx, HEAD_CUT.ry, 0, Math.PI / 2, Math.PI * 3 / 2)
  ctx.stroke()
  if (!isShut) return canvas
  EYES.forEach(eye => shutEye(ctx, eye, colors))
  return canvas
}
function shutEye(ctx, { x, y, lid }, colors) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(lid.turn)
  ctx.fillStyle = colors.lid
  ctx.beginPath()
  ctx.ellipse(0, 0, lid.rx, lid.ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = colors.lash
  ctx.lineWidth = LASH_W
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-lid.rx * LASH_LONG, 0)
  ctx.quadraticCurveTo(0, lid.ry * LASH_BOW * 2, lid.rx * LASH_LONG, 0)
  ctx.stroke()
  ctx.restore()
}
function legPart(bake, cut, { w, h, from, to }, scale) {
  const fill = bake(scaled(withoutOutline(cut), scale))
  return {
    tile: bake(scaled(cut, scale)),
    fill,
    anchor: anchorOf({ x: 0, y: 0, w, h }, from),
    turn: Math.atan2(to.y - from.y, to.x - from.x),
    long: Math.hypot(to.x - from.x, to.y - from.y) * scale
  }
}
//
// A part's picture without its outline: only what is inside it however it is
// shifted by the outline's width.
//
function withoutOutline(cut) {
  const canvas = newCanvas(cut.width, cut.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(cut, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  for (let i = 0; i < INNER.ways; i++) {
    const a = i / INNER.ways * Math.PI * 2
    ctx.drawImage(cut, Math.cos(a) * INNER.by, Math.sin(a) * INNER.by)
  }
  return canvas
}
function newCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(w))
  canvas.height = Math.max(1, Math.ceil(h))
  return canvas
}
//
// A sheet piece at world size; the piece itself is given back.
//
function scaled(cut, scale, alpha = 1) {
  const canvas = newCanvas(cut.width * scale * DENSE, cut.height * scale * DENSE)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.globalAlpha = alpha
  ctx.drawImage(cut, 0, 0, canvas.width, canvas.height)
  cut.width = 0
  cut.height = 0
  return canvas
}
function graded(canvas, seed) {
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX * DENSE
  }, seed)
  return canvas
}
//
// A smoothed disc of the given world radius in the middle of its canvas,
// grained like the rest.
//
function bakePupil(radius, hex, seed) {
  const size = Math.ceil(radius * 2) + PUPIL_PAD * 2
  const canvas = newCanvas(size, size)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = hex
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2)
  ctx.fill()
  applyForestFilmGrainToCanvas(canvas, seed)
  return canvas
}
//
// One skin, to be graded and grained like the sheet's pieces.
//
function paintSkin({ w, h }, tones, seed) {
  const canvas = newCanvas(w, h)
  const ctx = canvas.getContext('2d')
  const pixels = ctx.createImageData(w, h)
  const rows = tones.map(row => row.map(parseHex))
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) paintSkinPixel(pixels, (y * w + x) * 4, x, (y + 0.5) / h * 2 - 1, x / (w - 1) * (rows.length - 1), rows, seed)
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}
//
// One pixel of a skin: `v` across it (-1 its upper edge … 1 its lower), `at`
// between the rows of tones.
//
function paintSkinPixel({ data }, i, x, v, at, rows, seed) {
  const round = Math.sqrt(Math.max(0, 1 - (v + SKIN_LIT) ** 2 / (1 + SKIN_LIT) ** 2))
  const fibre = fbm2(x * SKIN_FIBRES.along, v / SKIN_FIBRES.across, seed, 2) * SKIN_FIBRES.by
  const crease = SKIN_CREASE.every * (Math.floor(x / SKIN_CREASE.every) + 0.5 + perlin2(Math.floor(x / SKIN_CREASE.every) * 1.7, 0.5, seed) * SKIN_CREASE.uneven)
  const past = (x - crease - v * v) / SKIN_CREASE.wide
  const fold = -past * Math.exp(1 - past * past) * SKIN_CREASE.by
  const tone = Math.max(0, Math.min(1, SKIN_ROUND * round * round + 0.3 + fibre - fold - Math.max(0, v) * SKIN_SHADE))
  const edge = 1 + (perlin2(x * SKIN_EDGE.along, v > 0 ? 3.5 : 8.5, seed) - 1) * SKIN_EDGE.by
  const row = Math.min(rows.length - 2, Math.floor(at))
  for (let c = 0; c < 3; c++) data[i + c] = toneOf(rows[row], tone, c) + (toneOf(rows[row + 1], tone, c) - toneOf(rows[row], tone, c)) * (at - row)
  data[i + 3] = 255 * Math.max(0, Math.min(1, (edge - Math.abs(v)) / SKIN_EDGE.soft))
}
//
// A tone (0 dark … 0.5 middle … 1 light) of a row, one channel of it.
//
function toneOf([dark, middle, light], tone, c) {
  return tone < 0.5 ? dark[c] + (middle[c] - dark[c]) * tone * 2 : middle[c] + (light[c] - middle[c]) * (tone * 2 - 1)
}
//
// The anchor of a point on a sheet box, in -1..1 across it.
//
function anchorOf(box, point) {
  return { x: (point.x - box.x) / box.w * 2 - 1, y: (point.y - box.y) / box.h * 2 - 1 }
}
