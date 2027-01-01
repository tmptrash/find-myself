import { CFG } from '../../../cfg.js'
import { parseHex } from '../../../utils/helper.js'
import * as BirdBody from './forest-bird-body.js'
import { cutsOf } from './forest-picture.js'
//
// The spotted bird that runs about the forest's ground, put together from the pieces of assets/forest/runner.png: the
// body with the head, the lower half of the beak, which opens, and two legs, each cut at the ankle into a shin and a foot. The
// painting's eye is blank: the pupil is drawn on it. How it lives is told in components/runner-birds.js.
//
const URL = 'forest/compact/runner.webp'
const KIND = BirdBody.kindOf({
  sprite: 'forest0-runner-bird-v2',
  scale: 0.056,
  seed: 8850,
  body: [248, 22, 936, 610],
  egg: { x: 690, y: 335, long: 362, high: 222, lean: -0.1, deep: 225 },
  axis: { x: 690, y: 872 },
  middle: { x: 690, y: 380 },
  neck: { x: 880, y: 330 },
  head: { x: 0.99, y: -0.14, from: 110, to: 310 },
  eye: { x: 1000, y: 278, r: 28, pupil: 23 },
  cheek: [925, 298, 36, 36],
  mouth: {
    hole: [[1074, 311.5], [1097, 308], [1130, 302], [1155, 296.5], [1182, 294], [1182, 299], [1160, 310], [1135, 325], [1114, 337], [1103, 341]],
    maw: [[1074, 311], [1097, 307], [1140, 299.5], [1124, 317], [1104, 338]]
  },
  pieces: {
    jaw: { rect: [1066, 286, 122, 60], root: [1074, 311], along: 0, box: [-8, -25, 114, 35], clip: [[1074, 310.5], [1097, 306.5], [1130, 300.5], [1155, 295], [1178, 293], [1181, 296], [1160, 309], [1135, 324], [1114, 336], [1103, 341]] },
    shinNear: { rect: [352, 762, 156, 232], root: [478, 795], along: 2.09, box: [-34, -36, 214, 36] },
    footNear: { rect: [304, 940, 204, 156], root: [375, 975], along: 0, box: [-74, -26, 134, 120] },
    shinFar: { rect: [806, 776, 190, 190], root: [838, 808], along: 0.778, box: [-34, -36, 196, 36] },
    footFar: { rect: [928, 876, 204, 142], root: [972, 940], along: -0.75, box: [-92, -44, 160, 128] }
  }
})
//
// A leg: its foot's place by the axis as it stands, its hip's, how far out of the picture (z), its shin's length and how high its
// ankle is over the ground. The hip is wherever the shin's length has it, up inside the body.
//
const LEGS = [
  { shin: 'shinFar', foot: 'footFar', x: 52, hip: 34, z: -84, long: 188, up: 104 },
  { shin: 'shinNear', foot: 'footNear', x: -34, hip: -2, z: 84, long: 207, up: 113 }
]
//
// The toes stand in the moss and the crumbs of the ground this deep, their claws dug into the soil (picture px).
//
const SINK = 46
//
// A step, in picture px: the foot on the ground goes back from REACH before its place to REACH behind it, and is swung
// forward LIFT high, its toes hanging by HANG rad. In a leap they do not step: how they are held then comes with the
// pose (forest-runner-leap.js), and they stand closer together by CLOSER of it.
//
const REACH = { walk: 105, run: 165 }
const LIFT = { walk: 55, run: 120 }
const HANG = 1.1
const CLOSER = 0.6
const TOES = 0.3
//
// The shin leans no farther than this share of its length: then the hip goes along.
//
const MOST_ASIDE = 0.86
//
// The beak: its lower half turns down round JAW, by `open` rad at the most; what it holds is at GRIP, between its halves by their tips.
//
const JAW = { x: 1074, y: 311, open: 0.62 }
const GRIP = { x: 1158, y: 301, drop: 24 }
//
// The two runners are told apart by the spots on their backs: one has them as painted, the other in a colour of its own (SPOTTED). SPOTS: where they are in the picture ([x, y, half its length,
// half its height, turned by rad], px), a little more than each of them; of that only what is pale is coloured, as far as its green is over `from` .. `to` of its red, its own light and shade kept:
// BRIGHT is the painted spots' own brightness.
//
const SPOTS = [[580, 70, 74, 30, -0.4], [764, 87, 104, 50, -0.05], [957, 122, 48, 26, 0.5], [558, 147, 32, 20, -0.35], [428, 197, 68, 34, -0.75], [639, 237, 108, 68, -0.25], [884, 191, 50, 34, -0.15], [407, 355, 86, 60, -0.6], [567, 377, 42, 28, -0.35]]
const PALE = { from: 0.58, to: 0.74 }
const BRIGHT = 212
const SPOTTED = { ...KIND, sprite: 'forest0-runner-bird-spotted-v1' }
const KINDS = [KIND, SPOTTED]
const RGBA = 4
const from = { x: 0, y: 0, z: 0 }
const right = { x: 0, y: 0, z: 0 }
const down = { x: 0, y: 0, z: 0 }
const step = { x: 0, up: 0, turn: 0 }
let sheets = null

/**
 * Waits for the runners' sheets (once per page: they are small, and kept).
 * @returns {Promise<void>}
 */
export async function loadRunnerBird() {
  sheets ??= await cutsOf(URL, cutSheets)
}

/**
 * What a runner is drawn with.
 * @param {Object} k - Kaplay inst
 * @param {number} i - Which of the two it is
 * @returns {Object|null} Body inst (forest-bird-body.js), null if the picture is not there
 */
export function create(k, i) {
  return sheets && BirdBody.create(k, KINDS[i], sheets[i])
}

/**
 * How far a runner goes in one round of its legs (world px) so that its feet do not slide.
 * @param {number} rush - 0 walking … 1 at full run
 * @returns {number}
 */
export function strideOf(rush) {
  return 2 * mix(REACH, rush) * KIND.scale / dutyOf(rush)
}

/**
 * Lays one runner into the mesh.
 * @param {Object} inst - Body inst
 * @param {Object} pose - As forest-bird-body.js take()'s, and
 * @param {number} pose.phase - Where its legs are in their round (1 is a whole one)
 * @param {number} pose.going - How much it steps: 0 standing … 1
 * @param {number} pose.rush - 0 walking … 1 at full run
 * @param {number} pose.leap - How far it is in a leap: 0 … 1
 * @param {Array<{x: number, up: number, turn: number}>} pose.legs - Its two legs in it: ahead of and over where they stand (picture px), the toes' turn (rad)
 * @param {number[]} pose.feet - How much lower than pose.y the ground under each foot is (world px)
 * @param {number[]} pose.tilts - The ground's fall ahead under each foot (rad)
 * @param {number} pose.gape - How wide its beak is open: 0 … 1
 */
export function lay(inst, pose) {
  BirdBody.take(inst, pose)
  LEGS.forEach((leg, i) => layLeg(inst, leg, i))
  BirdBody.layBody(inst)
  layJaw(inst)
}

/**
 * Where a foot of a runner is across the world now.
 * @param {Object} pose - As lay()'s
 * @param {number} i - Which foot (of two)
 * @returns {number} World X
 */
export function footX(pose, i) {
  return pose.x + (footAhead(pose, i) * Math.cos(pose.yaw) - LEGS[i].z * Math.sin(pose.yaw)) * KIND.scale * pose.size
}

/**
 * Where what a runner holds in its beak is.
 * @param {Object} inst - Body inst
 * @param {Object} pose - As lay()'s
 * @returns {{x: number, y: number}} World point, the same object at every call
 */
export function beakAt(inst, pose) {
  BirdBody.take(inst, pose)
  return BirdBody.place(inst, GRIP.x, GRIP.y + GRIP.drop * pose.gape, 0, 1)
}
function mix({ walk, run }, rush) {
  return walk + (run - walk) * rush
}
//
// The share of a round a foot is on the ground.
//
function dutyOf(rush) {
  return 0.56 - rush * 0.36
}
//
// How far before the axis a foot is (picture px); the rest of its step into `step`.
//
function footAhead(pose, i) {
  stepAt(pose, (pose.phase + i / LEGS.length) % 1)
  return LEGS[i].x * (1 - pose.rush * pose.going) * (1 - CLOSER * pose.leap) + step.x * (1 - pose.leap) + pose.legs[i].x * pose.leap
}
function layLeg(inst, leg, i) {
  const { pose, kind } = inst
  const { axis } = kind
  const x = footAhead(pose, i)
  const held = pose.legs[i]
  const up = step.up * (1 - pose.leap) + held.up * pose.leap
  const ankleY = axis.y - leg.up - up + SINK + pose.feet[i] / (kind.scale * pose.size)
  const reach = Math.max(-leg.long * MOST_ASIDE, Math.min(leg.long * MOST_ASIDE, x - leg.hip))
  const hipY = ankleY - Math.sqrt(leg.long * leg.long - reach * reach)
  layPart(inst, leg.shin, axis.x + x - reach, hipY, Math.atan2(ankleY - hipY, reach), 0, leg.z)
  layPart(inst, leg.foot, axis.x + x, ankleY, step.turn * (1 - pose.leap) + held.turn * pose.leap + pose.tilts[i], TOES, leg.z)
}
function layJaw(inst) {
  const turn = inst.pose.gape * JAW.open
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  set(from, JAW.x, JAW.y, 0)
  set(right, cos, sin, 0)
  set(down, -sin, cos, 0)
  BirdBody.layPiece(inst, 'jaw', from, right, down, 1)
}
function layPart(inst, name, x, y, turn, toes, z) {
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  set(from, x, y, z)
  set(right, cos, sin, toes)
  set(down, -sin, cos, 0)
  BirdBody.layPiece(inst, name, from, right, down, 0, true)
}
//
// Where a foot is at a part of its round, into `step`.
//
function stepAt({ going, rush }, at) {
  const duty = dutyOf(rush)
  const reach = mix(REACH, rush) * going
  if (at < duty) {
    step.x = reach * (1 - 2 * at / duty)
    step.up = 0
    step.turn = 0
    return
  }
  const swing = (at - duty) / (1 - duty)
  step.x = reach * (swing * swing * (3 - 2 * swing) * 2 - 1)
  step.up = Math.sin(swing * Math.PI) * mix(LIFT, rush) * going
  step.turn = Math.sin(Math.min(1, swing * 1.25) * Math.PI) * HANG * going
}
function set(v, x, y, z) {
  v.x = x
  v.y = y
  v.z = z
}
function cutSheets(img) {
  return [BirdBody.cutSheet(img, KIND), BirdBody.cutSheet(colourSpots(img), SPOTTED)]
}
//
// The painting with the spots in the other colour.
//
function colourSpots(img) {
  const { width, height } = img
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const colour = parseHex(CFG.visual.colors.palette.forestBird.runnerSpots)
  SPOTS.forEach(spot => colourSpot(ctx, spot, colour))
  return canvas
}
function colourSpot(ctx, [cx, cy, long, high, turn], colour) {
  const half = Math.max(long, high)
  const data = ctx.getImageData(cx - half, cy - half, half * 2, half * 2)
  const pixels = data.data
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  for (let i = 0; i < pixels.length; i += RGBA) {
    const n = i / RGBA
    const x = n % data.width - half
    const y = Math.floor(n / data.width) - half
    if (((x * cos + y * sin) / long) ** 2 + ((y * cos - x * sin) / high) ** 2 > 1) continue
    const share = Math.max(0, Math.min(1, (pixels[i + 1] / Math.max(1, pixels[i]) - PALE.from) / (PALE.to - PALE.from)))
    const light = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3 / BRIGHT
    for (let c = 0; c < colour.length; c++) pixels[i + c] += (Math.min(255, colour[c] * light) - pixels[i + c]) * share
  }
  ctx.putImageData(data, cx - half, cy - half)
}
