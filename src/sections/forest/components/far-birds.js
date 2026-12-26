import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
//
// Birds passing far away among the clouds, over the forest: a few small dark shapes, each on its own,
// across the whole sky its own way, at its own height and
// pace — the farther off, the smaller, the paler and the slower. A few beats of the wings, a glide on
// them held out, and again; on the way a bird sways gently up and down. They fly between the
// backdrop's rows of trees, and the camera moves them as it moves those (DEPTH of its own way; UP_DEPTH up
// and down): moved less, they went along with the running hero. They are no more than a look, worked out from
// the time alone; past one end of the sky a bird comes in again at the other.
//
// A bird is a small body in space (lengths in half-spans), looked at from under it by EYE rad, leaning
// by up to BANK rad as its way bends. Its shape is worked out anew every frame, for just the heading and the wings
// of that moment: painted beforehand in a number of poses the birds twitched from one to the next.
//
const HALF_SPAN = 17
const EYE = 0.42
const BANK = 0.3
const TAU = Math.PI * 2
const EYE_COS = Math.cos(EYE)
const EYE_SIN = Math.sin(EYE)
//
// Its points: how far ahead along the body, out along the wing and how high (with the wings
// level, and more by `beat` as they are up). A wing from its root's front edge round its tip to the root's back one.
//
const WING = [
  { ahead: 0.16, out: 0.05, high: 0, beat: 0 },
  { ahead: 0.27, out: 0.42, high: 0.1, beat: 0.26 },
  { ahead: -0.06, out: 1, high: 0.12, beat: 0.6 },
  { ahead: 0.04, out: 0.48, high: 0.08, beat: 0.26 },
  { ahead: -0.13, out: 0.05, high: 0, beat: 0 }
]
const WING_CUT = [0, 1, 3, 0, 3, 4, 1, 2, 3]
//
// The tail: a long fan with a notch in its end, well out behind the body, a little up: from the side it is seen too.
//
const TAIL = [{ ahead: -0.26, out: 0.05, high: 0 }, { ahead: -0.86, out: 0.23, high: 0.05 }, { ahead: -0.72, out: 0, high: 0.03 }, { ahead: -0.86, out: -0.23, high: 0.05 }, { ahead: -0.26, out: -0.05, high: 0 }]
const TAIL_CUT = [0, 1, 2, 0, 2, 4, 2, 3, 4]
//
// The body: a bar from neck to tail, and a round (ROUND_SIDES) in its middle, for a bird flying at the viewer.
//
const BAR_POINTS = 4
const BAR_CUT = [0, 1, 2, 0, 2, 3]
const BODY = { neck: 0.3, tail: -0.34, half: 0.07 }
const ROUND_SIDES = 6
const ROUND_POINTS = Array.from({ length: ROUND_SIDES }, (_, i) => ({ x: Math.cos(i / ROUND_SIDES * TAU) * BODY.half, y: Math.sin(i / ROUND_SIDES * TAU) * BODY.half }))
const ROUND_CUT = Array.from({ length: ROUND_SIDES - 2 }, (_, i) => [0, i + 1, i + 2]).flat()
//
// The head: a round of HEAD.r at the neck's end, a small beak on it (HEAD.beak out from its middle, `wide` each way at its
// root). Now and then, every LOOK.least..+range s, the bird looks at the ground: over LOOK.turn s the head goes round by LOOK.down rad and a
// little aside (LOOK.aside), sinking by LOOK.sink, stays so for LOOK.held s and comes back.
//
const HEAD = { ahead: 0.36, high: 0.045, r: 0.105, beak: 0.25, wide: 0.055 }
const HEAD_SIDES = 8
const HEAD_POINTS = Array.from({ length: HEAD_SIDES }, (_, i) => ({ x: Math.cos(i / HEAD_SIDES * TAU) * HEAD.r, y: Math.sin(i / HEAD_SIDES * TAU) * HEAD.r }))
const HEAD_CUT = Array.from({ length: HEAD_SIDES - 2 }, (_, i) => [0, i + 1, i + 2]).flat()
const BEAK_CUT = [0, 1, 2]
const BEAK_REST = 0.12
const LOOK = { least: 5, range: 6, turn: 0.7, held: 1.8, down: 0.85, aside: 0.5, sink: 0.035 }
const BIRD_POINTS = WING.length * 2 + TAIL.length + BAR_POINTS + ROUND_SIDES + HEAD_SIDES + BEAK_CUT.length
const LEAST_LONG = 0.001
//
// Its edge is soft: it is drawn once for each of SPOTS, moved there (eighths of EDGE px: all eight columns
// and rows of a square, so an edge lying any way moves on by eighths too), each as FAINT as the next: where all
// of them lie it is all but solid, towards its edge fainter and fainter.
//
const SPOTS = [[0.5, -1.5], [-0.5, 1.5], [2.5, 0.5], [-1.5, -2.5], [-2.5, 2.5], [-3.5, -0.5], [1.5, 3.5], [3.5, -3.5]]
const SOFT = SPOTS.length
const EDGE = 1.25
const FAINT = 0.32
const SHIFTS = SPOTS.map(([x, y]) => ({ x: x / SOFT * EDGE, y: y / SOFT * EDGE }))
//
// One bird for every BIRD_EVERY px of the sky. How far off it is (0 … 1) makes its size, its pace (px/s) and how
// much of it shows.
//
const BIRD_EVERY = 420
const SIZE = { near: 1.05, far: 0.56 }
const PACE = { near: 48, far: 15, stray: 0.35 }
const SHOWN = { near: 1, far: 0.6 }
const HEIGHT = { from: 34, range: 190 }
const DEPTH = { near: 0.38, far: 0.28 }
const UP_DEPTH = 0.14
const SKY_LEAST = 1500
const SKY_PAD = 240
//
// A bird's way: up and down by WAY.high px and, in the depth of the sky, to and fro by WAY.deep rad off straight
// across, once in WAY.least..+range s. SLANT: how far off straight across it flies at all.
//
const WAY = { high: 13, deep: 0.34, least: 16, range: 14 }
const SLANT = 0.4
//
// The wings: BEATS.least..+range beats, BEATS.hz a second (a smaller bird quicker), swelling and dying away
// gently, BEATS.wide of the wings' whole way at most, then a glide of GLIDE.least..+range s. Held out they are at
// WINGS_HELD (-1 down … 1 up). A beat lifts the bird by HEAVE px.
//
const BEATS = { least: 5, range: 6, hz: 1.9, wide: 0.8 }
const GLIDE = { least: 2.5, range: 5 }
const WINGS_HELD = 0.15
const HEAVE = 1.4
const SWELL = 2
//
// Deals the birds out near and far in no order.
//
const SHUFFLE = 2.618

/**
 * Lets the birds up into the sky.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.width - How wide the view is (world px)
 * @returns {Object} Birds inst
 */
export function create({ k, width }) {
  const sky = Math.max(SKY_LEAST, width + SKY_PAD * 2)
  const count = Math.round(sky / BIRD_EVERY)
  const birds = Array.from({ length: count }, (_, i) => newBird((i + Math.random()) / count * sky, (i + Math.random()) / count))
  return { k, sky, birds, hidden: false, shape: Array.from({ length: BIRD_POINTS }, () => ({ x: 0, y: 0 })), mesh: newMesh(k, birds) }
}

/**
 * Draws the birds where they are now.
 * @param {Object} inst - Birds inst
 */
export function onDraw({ k, sky, birds, shape, mesh, hidden }) {
  if (hidden) return
  const time = k.time()
  const cam = k.getCamPos()
  const scale = k.getCamScale().x || 1
  const left = cam.x - sky / 2
  const top = cam.y - k.height() / 2 / scale
  let n = 0
  for (const bird of birds) {
    const { way, size, depth } = bird
    const turn = (time / way.every + way.phase) * TAU
    const across = bird.x + time * bird.pace - cam.x * depth
    const x = left + across - Math.floor(across / sky) * sky
    const up = wingsOf(bird, time)
    const y = top * (1 - UP_DEPTH) + bird.y + WAY.high * Math.sin(turn) + HEAVE * size * up
    const heading = way.slant + WAY.deep * Math.cos(turn)
    layShape(shape, heading, BANK * Math.sin(turn), up)
    layHead(shape, heading, lookOf(bird, time), bird.aside)
    layBird(mesh.pts, n++, shape, x, y, bird)
  }
  k.drawPolygon(mesh)
}
//
// One bird, `off` its place among the others by how far away it is.
//
function newBird(x, off) {
  const far = (off * SHUFFLE) % 1
  const side = Math.random() < 0.5 ? -1 : 1
  const size = mix(SIZE, far)
  return {
    x,
    y: HEIGHT.from + Math.random() * HEIGHT.range,
    side,
    pace: mix(PACE, far) * (1 + (Math.random() - 0.5) * PACE.stray * 2) * side,
    way: { every: WAY.least + Math.random() * WAY.range, phase: Math.random(), slant: (Math.random() - 0.5) * 2 * SLANT },
    phase: Math.random(),
    size,
    shown: mix(SHOWN, far),
    depth: mix(DEPTH, far),
    beats: BEATS.least + Math.floor(Math.random() * BEATS.range),
    hz: BEATS.hz / Math.sqrt(size),
    glide: GLIDE.least + Math.random() * GLIDE.range,
    looks: LOOK.least + Math.random() * LOOK.range,
    aside: (Math.random() < 0.5 ? -1 : 1) * LOOK.aside
  }
}
function mix({ near, far }, off) {
  return near + (far - near) * off
}
//
// How far up a bird's wings are (-1 … 1): held out, or beating.
//
function wingsOf({ beats, hz, glide, phase }, time) {
  const lasts = beats / hz
  const round = lasts + glide
  const at = (time + phase * round) % round
  const swell = at < lasts ? Math.min(1, Math.sin(at / lasts * Math.PI) * SWELL) : 0
  const share = swell * swell * (3 - 2 * swell)
  return WINGS_HELD * (1 - share) + share * Math.sin(at * hz * TAU) * BEATS.wide
}
//
// How far a bird looks down now (0: ahead … 1), see LOOK.
//
function lookOf({ looks, phase }, time) {
  const lasts = LOOK.turn * 2 + LOOK.held
  const round = looks + lasts
  const at = (time + phase * round) % round
  const share = at < lasts ? Math.min(1, at / LOOK.turn, (lasts - at) / LOOK.turn) : 0
  return share * share * (3 - 2 * share)
}
//
// All the birds' triangles, made once: only the points move.
//
function newMesh(k, birds) {
  const count = birds.length * SOFT * BIRD_POINTS
  const color = getRGB(k, CFG.visual.colors.palette.farBird)
  const cut = birdCut()
  return {
    pts: Array.from({ length: count }, () => k.vec2(0, 0)),
    colors: Array.from({ length: count }, () => color),
    opacities: birds.flatMap(({ shown }) => Array.from({ length: SOFT * BIRD_POINTS }, () => FAINT * shown)),
    indices: Array.from({ length: birds.length * SOFT }, (_, i) => cut.map(point => point + i * BIRD_POINTS)).flat()
  }
}
//
// The triangles of one bird, its parts in layShape's order.
//
function birdCut() {
  const parts = [[WING_CUT, WING.length], [WING_CUT, WING.length], [TAIL_CUT, TAIL.length], [BAR_CUT, BAR_POINTS], [ROUND_CUT, ROUND_SIDES], [HEAD_CUT, HEAD_SIDES], [BEAK_CUT, BEAK_CUT.length]]
  let from = 0
  return parts.flatMap(([cut, points]) => {
    const start = from
    from += points
    return cut.map(point => point + start)
  })
}
//
// One bird's points round its middle (in half-spans): the wings, the tail, the body's bar and round.
//
function layShape(shape, heading, bank, up) {
  const cos = Math.cos(heading)
  const sin = Math.sin(heading)
  const bankCos = Math.cos(bank)
  const bankSin = Math.sin(bank)
  let n = 0
  for (const { ahead, out, high, beat } of WING) {
    lookAt(shape[n], cos, sin, ahead, out * bankCos - (high + beat * up) * bankSin, out * bankSin + (high + beat * up) * bankCos)
    lookAt(shape[n + WING.length], cos, sin, ahead, -out * bankCos - (high + beat * up) * bankSin, (high + beat * up) * bankCos - out * bankSin)
    n++
  }
  n += WING.length
  for (const { ahead, out, high } of TAIL) lookAt(shape[n++], cos, sin, ahead, out * bankCos - high * bankSin, out * bankSin + high * bankCos)
  layBar(shape, n, cos, sin)
  n += BAR_POINTS
  for (const { x, y } of ROUND_POINTS) {
    shape[n].x = x
    shape[n++].y = y
  }
}
//
// The head at the end of the body, `look` of the way to the ground, and the beak on the side it is turned to.
//
function layHead(shape, heading, look, aside) {
  const first = BIRD_POINTS - HEAD_SIDES - BEAK_CUT.length
  const cos = Math.cos(heading)
  const sin = Math.sin(heading)
  const middle = shape[BIRD_POINTS - 1]
  lookAt(middle, cos, sin, HEAD.ahead, 0, HEAD.high - LOOK.sink * look)
  const { x, y } = middle
  for (let i = 0; i < HEAD_SIDES; i++) setPoint(shape[first + i], x + HEAD_POINTS[i].x, y + HEAD_POINTS[i].y)
  const down = BEAK_REST + (LOOK.down - BEAK_REST) * look
  const flat = Math.cos(down) * HEAD.beak
  const turn = heading + aside * look
  const tip = shape[BIRD_POINTS - 2]
  lookAt(tip, Math.cos(turn), Math.sin(turn), flat, 0, -Math.sin(down) * HEAD.beak)
  const long = Math.max(LEAST_LONG, Math.hypot(tip.x, tip.y))
  const sideX = -tip.y / long * HEAD.wide
  const sideY = tip.x / long * HEAD.wide
  setPoint(tip, x + tip.x, y + tip.y)
  setPoint(shape[BIRD_POINTS - 3], x + sideX, y + sideY)
  setPoint(shape[BIRD_POINTS - 1], x - sideX, y - sideY)
}
function layBar(shape, n, cos, sin) {
  const x = cos
  const y = sin * EYE_SIN
  const long = Math.max(LEAST_LONG, Math.sqrt(x * x + y * y))
  const sideX = -y / long * BODY.half
  const sideY = x / long * BODY.half
  setPoint(shape[n], x * BODY.neck + sideX, y * BODY.neck + sideY)
  setPoint(shape[n + 1], x * BODY.neck - sideX, y * BODY.neck - sideY)
  setPoint(shape[n + 2], x * BODY.tail - sideX, y * BODY.tail - sideY)
  setPoint(shape[n + 3], x * BODY.tail + sideX, y * BODY.tail + sideY)
}
//
// A point of the bird as it is seen. Heading 0 is to the right, a quarter of a turn on away
// from the viewer; `flat` out to its left, `rise` over it, its lean reckoned in. Seen from under it, what is farther off lies lower.
//
function lookAt(point, cos, sin, ahead, flat, rise) {
  setPoint(point, ahead * cos + flat * sin, (ahead * sin - flat * cos) * EYE_SIN - rise * EYE_COS)
}
function setPoint(point, x, y) {
  point.x = x
  point.y = y
}
//
// Puts a bird's shape where it flies, once for each of the shifts (SHIFTS); the left turn is the right one's mirror image.
//
function layBird(pts, n, shape, x, y, { size, side }) {
  const span = HALF_SPAN * size
  let at = n * SOFT * BIRD_POINTS
  for (const shift of SHIFTS) {
    for (const point of shape) setPoint(pts[at++], x + point.x * span * side + shift.x, y + point.y * span + shift.y)
  }
}
