import { parseHex } from '../../../utils/helper.js'
//
// The queen of the anthill turning round by way of the viewer, painted as the solid she is (forest-anthill-picture.js bakes her, anthill-queen.js
// shows her): her painted body seen from the side is taken for a round one, every column of it a ring about the body's
// middle line, the painting lying on both its sides, and is turned about the upright; her legs and antennae are rods in space. What is nearer hides what is
// behind it (a depth a pixel). At either end she is the very picture of her standing, so that one goes over into the other.
//
// All in px of her painting: `u` along her (to her head), `v` down, `w` to her side that is nearer as she looks to the right. She turns about PIVOT. The floor is seen a little from above:
// what is nearer is lower by `tilt` of its depth.
//
const PIVOT = 74
const HIP_W = 9
const FOOT_W = 13
const HALF = 0.5
//
// Painted FINE times as large and scaled down; a dab of her body every DAB px of that; the painting is read no nearer to its edge than EDGE px. ROOM px more under her than in the painting: her
// forelegs as she faces the viewer. A pixel belongs to her body from SOLID of 255 on.
//
const FINE = 3
const DAB = 0.9
const EDGE = 1.3
const ROOM = 4
const SOLID = 128
//
// She treads round: her legs go by threes, SWINGS times in all, one three after the other.
//
const SWINGS = 6
//
// A knee is so much of the way out to the foot sideways. The rim of a rod is RIM_BACK px behind it, or the rims of a limb would lie over it.
//
const RIM_BACK = 1.6
//
// Her antennae, the nearer and the farther one (in the painting they are wiped off: WIPED, each point [u, v]), with how far aside each joint is.
//
const WIPED = [[102, 23], [107, 23.6], [111, 26], [115, 30], [148, 34], [148, 0], [102, 0]]
const ANTENNA = {
  near: [[110.3, 27, 4], [116, 15.2, 6], [125.5, 12.1, 8], [134.4, 22, 10]],
  far: [[107.6, 27, 4], [109.1, 14.8, 6], [117.2, 9.3, 8], [117.2, 9.3, 8]],
  wide: 2, rim: 0.7
}
const BYTES = 4

/**
 * Paints her turn from looking right to looking left, a canvas a picture.
 * @param {Object} cfg
 * @param {HTMLCanvasElement} cfg.painting - She, her legs wiped off, 1 px to a px of the painting
 * @param {Object} cfg.legs - Her legs as they are painted walking (LEGS of forest-anthill-picture.js)
 * @param {(share: number) => {x: number, up: number}} cfg.footAt - Where a foot is at a share of its two steps
 * @param {{leg: string, far: string, rim: string}} cfg.colors - Her legs' colours
 * @param {number} cfg.scale - Canvas px to a px of the painting
 * @param {number} cfg.count - How many pictures
 * @param {number} cfg.stands - Steps she has gone before it, as many kinds from 0 on: which three legs are before
 * @returns {Array<HTMLCanvasElement>} The pictures, moment after moment, of each moment one a stand, ROOM px of the painting higher than it at their bottom
 */
export function paint({ painting, legs, footAt, colors, scale, count, stands }) {
  const body = readBody(painting)
  const fine = scale * FINE
  const width = Math.ceil(painting.width * scale)
  const height = Math.ceil((painting.height + ROOM) * scale)
  const look = { leg: parseHex(colors.leg), far: parseHex(colors.far), rim: parseHex(colors.rim) }
  const walkers = Array.from({ length: stands }, (_, steps) => walkersOf(legs, footAt, steps))
  const views = []
  for (let i = 0; i < count; i++) {
    const view = newView(width * FINE, height * FINE, fine, legs)
    const share = (i + HALF) / count
    turnTo(view, share)
    layBody(view, body)
    layAntenna(view, ANTENNA.near, ANTENNA.far, 1, share, look)
    layAntenna(view, ANTENNA.far, ANTENNA.near, -1, share, look)
    walkers.forEach(six => {
      const stood = { ...view, px: view.px.slice(), depth: view.depth.slice() }
      six.forEach(walker => layLeg(stood, walker, legs, look, share))
      views.push(shrink(stood, width, height))
    })
  }
  return views
}
//
// How far round she is at a share of her turn (rad): softly into it and out of it.
//
function yawAt(share) {
  return Math.PI * share * share * (3 - 2 * share)
}
function newView(w, h, fine, { floor, deep }) {
  return { w, h, fine, px: new Uint8ClampedArray(w * h * BYTES), depth: new Float32Array(w * h).fill(-Infinity), cos: 1, sin: 0, tilt: deep * HALF / FOOT_W, floor: floor - deep * HALF }
}
function turnTo(view, share) {
  const yaw = yawAt(share)
  view.cos = Math.cos(yaw)
  view.sin = Math.sin(yaw)
}
//
// Her body off the painting: its pixels, and each column's ring, `mid` down and `r` round.
//
function readBody(painting) {
  const { width, height } = painting
  const ctx = painting.getContext('2d', { willReadFrequently: true })
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  WIPED.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.fill()
  ctx.restore()
  const { data } = ctx.getImageData(0, 0, width, height)
  const rings = []
  for (let u = 0; u < width; u++) {
    let top = -1
    let bottom = -1
    for (let v = 0; v < height; v++) {
      if (data[(v * width + u) * BYTES + 3] < SOLID) continue
      top < 0 && (top = v)
      bottom = v + 1
    }
    top >= 0 && rings.push({ u: u + HALF, mid: (top + bottom) * HALF, r: (bottom - top) * HALF })
  }
  return { data, width, rings }
}
//
// Ring after ring of her; the first and the last are closed with a disc.
//
function layBody(view, body) {
  const { rings } = body
  const step = DAB / view.fine
  const last = rings.length - 1
  for (let at = 0; at <= last; at += step) {
    const a = rings[Math.floor(at)]
    const b = rings[Math.min(last, Math.floor(at) + 1)]
    const share = at % 1
    layRing(view, body, a.u + (b.u - a.u) * share, a.mid + (b.mid - a.mid) * share, a.r + (b.r - a.r) * share, step)
  }
  ;[rings[0], rings[last]].forEach(({ u, mid, r }) => {
    for (let less = r; less > 0; less -= step) layRing(view, body, u, mid, less, step)
  })
}
function layRing(view, { data, width }, u, mid, r, step) {
  const { cos, sin, tilt } = view
  const count = Math.max(1, Math.ceil(Math.PI * 2 * r / step))
  const along = u - PIVOT
  const inside = Math.max(0, r - EDGE)
  for (let i = 0; i < count; i++) {
    const a = Math.PI * 2 * i / count
    const up = Math.cos(a)
    const w = Math.sin(a) * r
    const from = (Math.floor(mid - up * inside) * width + Math.floor(u)) * BYTES
    dab(view, along * cos - w * sin, mid - up * r + along * sin * tilt, along * sin + w * cos, data[from], data[from + 1], data[from + 2])
  }
}
//
// One fine pixel, unless something nearer is there.
//
function dab({ w, h, fine, px, depth }, x, y, near, r, g, b) {
  const col = Math.floor((x + PIVOT) * fine)
  const row = Math.floor(y * fine)
  if (col < 0 || row < 0 || col >= w || row >= h) return
  const at = row * w + col
  if (depth[at] > near) return
  depth[at] = near
  px[at * BYTES] = r
  px[at * BYTES + 1] = g
  px[at * BYTES + 2] = b
  px[at * BYTES + 3] = 255
}
//
// Her six legs: each begins where it stands on its side and ends where the one across stands, that being the nearer or the farther side by then.
//
function walkersOf({ near, far }, footAt, steps) {
  return [[near, far, 1], [far, near, -1]].flatMap(([own, across, side]) => own.map((leg, i) => ({
    side,
    first: (leg.turn + steps) % 2 === 1 ? 0 : 1,
    from: { hip: leg.hip, foot: leg.foot + footAt((steps + leg.turn) * HALF).x },
    to: { hip: across[i].hip, foot: across[i].foot + footAt((steps + across[i].turn) * HALF).x }
  })))
}
function layLeg(view, { side, first, from, to }, { top, knee, lift, wide, rim }, look, share) {
  const hip = turned(view, mix(from.hip, to.hip, share) - PIVOT, side * HIP_W)
  const foot = footOn(from, to, side, first, share)
  const hipY = top + (mix(from.hip, to.hip, share) - PIVOT) * view.sin * view.tilt
  const footY = view.floor + foot.near * view.tilt - Math.sin(foot.swing * Math.PI) * lift
  const out = knee.at + knee.out
  const bend = { x: mix(hip.x, foot.x, out), y: mix(hipY, footY, knee.at) - knee.up, near: mix(hip.near, foot.near, out) }
  const color = mixColor(look.far, look.leg, (hip.near / HIP_W + 1) * HALF)
  layRod(view, { ...hip, y: hipY }, bend, wide, rim, color, look.rim)
  layRod(view, bend, { ...foot, y: footY }, wide, rim, color, look.rim)
}
//
// Where a foot is on the floor: put down it stays there while she turns over it, till it swings on to where it will be wanted halfway through its next stand.
//
function footOn(from, to, side, first, share) {
  const at = share * SWINGS
  const slot = Math.min(SWINGS - 1, Math.floor(at))
  const isSwinging = slot % 2 === first
  const then = isSwinging ? slot : slot - 1
  const before = standAfter(from, to, side, then - 2)
  const after = standAfter(from, to, side, then)
  const swing = isSwinging ? at - slot : 1
  const gone = swing * swing * (3 - 2 * swing)
  return { x: mix(before.x, after.x, gone), near: mix(before.near, after.near, gone), swing }
}
function standAfter(from, to, side, swing) {
  const share = swing < 0 ? 0 : swing >= SWINGS - 2 ? 1 : (swing + 1 + HALF) / SWINGS
  const yaw = yawAt(share)
  return turned({ cos: Math.cos(yaw), sin: Math.sin(yaw) }, mix(from.foot, to.foot, share) - PIVOT, side * FOOT_W)
}
function turned({ cos, sin }, along, w) {
  return { x: along * cos - w * sin, near: along * sin + w * cos }
}
function layAntenna(view, from, to, side, share, look) {
  const joints = from.map(([u, v, w], i) => {
    const along = mix(u, to[i][0], share) - PIVOT
    const joint = turned(view, along, side * mix(w, to[i][2], share))
    return { ...joint, y: mix(v, to[i][1], share) + along * view.sin * view.tilt }
  })
  for (let i = 1; i < joints.length; i++) layRod(view, joints[i - 1], joints[i], ANTENNA.wide, ANTENNA.rim, look.leg, look.rim)
}
//
// A round rod with its dark rim.
//
function layRod(view, a, b, wide, rim, color, rimColor) {
  const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * view.fine / DAB))
  for (let i = 0; i <= count; i++) {
    const x = mix(a.x, b.x, i / count)
    const y = mix(a.y, b.y, i / count)
    const near = mix(a.near, b.near, i / count)
    layDisc(view, x, y, near - RIM_BACK, wide * HALF + rim, rimColor)
    layDisc(view, x, y, near, wide * HALF, color)
  }
}
function layDisc(view, x, y, near, r, [red, green, blue]) {
  const step = 1 / view.fine
  for (let dy = -r; dy <= r; dy += step) {
    const half = Math.sqrt(r * r - dy * dy)
    for (let dx = -half; dx <= half; dx += step) dab(view, x + dx, y + dy, near, red, green, blue)
  }
}
function shrink({ w, h, px }, width, height) {
  const fine = newCanvas(w, h)
  fine.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0)
  const canvas = newCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(fine, 0, 0, width, height)
  fine.width = 0
  return canvas
}
function newCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}
function mix(a, b, share) {
  return a + (b - a) * share
}
function mixColor(a, b, share) {
  return a.map((part, i) => mix(part, b[i], share))
}
