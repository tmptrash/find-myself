import * as FadeLayer from '../../../utils/fade-layer.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import * as BirdBody from './forest-bird-body.js'
import * as BirdStill from './forest-bird-still.js'
import * as TreeBird from './forest-tree-bird.js'
//
// The green birds among the backdrop's trees (components/tree-birds.js), as far out of focus as the trees they sit on: those are
// blurred once, as they are baked (forest-focus-depth.js), a bird moves. So before a frame's drawing
// begins those that have stirred are drawn, sharp, each into a square of its own of one small layer; then a row's birds are
// laid from there where they are, each px the mean of TAPS places round it, weighed as a Gaussian of the row's radius is.
//
// The layer is COLS x ROWS squares of CELL px. A bird stands in the middle of its square, `denseOf` px a world px (the more it is
// blurred, the fewer it needs), with enough of nothing round it that no tap finds its neighbour.
//
const CELL = 126
const COLS = 6
const ROWS = 5
export const SQUARES = COLS * ROWS
const DENSE = { most: 1.6, per: 0.25 }
//
// A bird is drawn into its square anew only once something of its pose is STIRS off what is there: less than that
// cannot be seen through the blur (radians and shares; `lift` in px, `puff` a share that swells it by little). They sit still
// most of the time, and putting all of them together every frame took a quarter of the forest's frame.
//
const STIRS = { yaw: 0.03, pitch: 0.03, headYaw: 0.05, nod: 0.05, open: 0.04, beat: 0.04, follow: 0.05, tuck: 0.05, tail: 0.04, crest: 0.06, gape: 0.08, shut: 0.1, puff: 0.1, lift: 0.2, pale: 0.01, size: 0.004, blur: 0.02 }
const GAZE_STIRS = 0.1
//
// Blurred this far (world px) a bird is 10 - 17 px long in its square: its body is laid by the thinned grid (forest-bird-body.js).
//
const COARSE_FROM = 2
//
// One that sits (its wings opened less than SITS) is looked at every other frame only, half of them in the one and half in
// the other: its turns and nods are slow, and blurred.
//
const SITS = 0.02
//
// How far a bird of size 1 reaches from its middle, and how high that is over its feet (world px).
//
const REACH = 50
const MIDDLE = 18
//
// The taps lie on a spiral (GOLDEN rad apart), out to SPREAD of the blur's radii. A vertex tells its own reach in its colour, of REACH_MOST px.
//
const TAPS = 32
const GOLDEN = 2.39996
const SPREAD = 2.3
const REACH_MOST = 32
const FULL = 255
const SHADER = 'forest-bird-blur'
const FRAG = `
uniform vec2 u_px;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  vec4 sum = vec4(0.0);
  float all = 0.0;
  for (int i = 0; i < ${TAPS}; i++) {
    float share = (float(i) + 0.5) / ${TAPS}.0;
    float turn = float(i) * ${GOLDEN};
    float weight = exp(share * ${(-SPREAD * SPREAD / 2).toFixed(4)});
    sum += weight * texture2D(tex, uv + vec2(cos(turn), sin(turn)) * sqrt(share) * color.r * ${REACH_MOST}.0 * u_px);
    all += weight;
  }
  return sum / all;
}
`
const FIXED = { fixed: true }
const layers = new WeakMap()
const uv = { x: 0, y: 0 }

/**
 * What the blurred birds are drawn with.
 * @param {Object} k - Kaplay inst
 * @returns {Object|null} Blur inst, null if the bird's picture is not there
 */
export function create(k) {
  const body = TreeBird.create(k)
  if (!body) return null
  const layer = layerOf(k)
  const inst = { k, body, layer, laid: Array(SQUARES).fill(null), stirred: [], frame: 0, mesh: MeshSink.create(k), look: { shader: SHADER, uniform: { u_px: k.vec2(1 / layer.canvas.width, 1 / layer.canvas.height) } }, paint: null }
  inst.paint = () => paint(inst)
  return inst
}

/**
 * Draws the birds that have stirred into the layer, sharp, each into its square: before anything of the frame is drawn (switching to a layer in the
 * middle of it costs a phone's GPU the whole screen).
 * @param {Object} inst - Blur inst
 * @param {Array<Object>} poses - forest-tree-bird.js lay()'s, and `blur`: the radius of its blur (world px), `square`: the bird's own (under SQUARES)
 */
export function take(inst, poses) {
  const { body, layer, stirred } = inst
  stirred.length = 0
  inst.frame++
  for (let i = 0; i < poses.length; i++) hasStirred(inst, poses[i]) && stirred.push(poses[i].square)
  if (!stirred.length) return
  BirdBody.clear(body)
  for (let i = 0; i < poses.length; i++) stirred.includes(poses[i].square) && layInSquare(body, poses[i])
  layer.canvas.draw(inst.paint)
}

/**
 * Lays some of the birds taken where they are in the world, blurred.
 * @param {Object} inst - Blur inst
 * @param {Array<Object>} poses - What take() was given
 * @param {(index: number) => boolean} isLaid - Which of them
 */
export function onDraw({ mesh, layer, look }, poses, isLaid) {
  MeshSink.clear(mesh)
  for (let i = 0; i < poses.length; i++) isLaid(i) && laySquare(mesh, poses[i])
  MeshSink.onDraw(mesh, layer.canvas.fb.tex, look)
}
//
// Whether a bird is to be drawn into its square anew (see STIRS, SITS).
//
function hasStirred({ laid, frame }, pose) {
  const still = laid[pose.square] ??= BirdStill.create(STIRS, GAZE_STIRS)
  if (still.isLaid && pose.open < SITS && still.had.open < SITS && (frame + pose.square) % 2) return false
  return BirdStill.hasStirred(still, pose)
}
//
// A bird into the middle of its square: as big as it is there, for the time it is laid.
//
function layInSquare(body, pose) {
  const { x, y, size, lift, square } = pose
  const dense = denseOf(pose)
  pose.x = middleX(square)
  pose.y = middleY(square) + MIDDLE * size * dense
  pose.size = size * dense
  pose.lift = lift * dense
  body.isCoarse = pose.blur >= COARSE_FROM
  TreeBird.lay(body, pose)
  pose.x = x
  pose.y = y
  pose.size = size
  pose.lift = lift
}
function laySquare(mesh, pose) {
  const dense = denseOf(pose)
  const half = Math.min(CELL / 2 / dense, REACH * pose.size + SPREAD * pose.blur)
  const light = SPREAD * pose.blur * dense / REACH_MOST * FULL
  for (let n = 0; n < 4; n++) {
    const right = n % 2 ? half : -half
    const down = n > 1 ? half : -half
    uv.x = (middleX(pose.square) + right * dense) / (COLS * CELL)
    uv.y = 1 - (middleY(pose.square) + down * dense) / (ROWS * CELL)
    MeshSink.addPoint(mesh, pose.x + right, pose.y - MIDDLE * pose.size + down, uv, light, 1)
  }
  const a = mesh.count - 4
  MeshSink.addTriangle(mesh, a, a + 1, a + 2)
  MeshSink.addTriangle(mesh, a + 1, a + 3, a + 2)
}
function middleX(i) {
  return (i % COLS + 0.5) * CELL
}
function middleY(i) {
  return (Math.floor(i / COLS) + 0.5) * CELL
}
function denseOf({ blur }) {
  return DENSE.most / (1 + blur * DENSE.per)
}
//
// The layer's px stretched to the screen's size: the engine maps that onto the layer.
//
function paint({ k, body, layer, stirred }) {
  clearSquares(k, layer.gl, stirred)
  k.pushTransform()
  k.pushMatrix(new k.Mat23(k.width() / layer.canvas.width, 0, 0, k.height() / layer.canvas.height, 0, 0))
  BirdBody.onDraw(body, FIXED)
  k.popTransform()
}
//
// The squares of those drawn anew emptied, the others left as they are (the GL counts rows from the bottom).
//
function clearSquares(k, gl, squares) {
  gl.enable(gl.SCISSOR_TEST)
  for (let i = 0; i < squares.length; i++) {
    gl.scissor(squares[i] % COLS * CELL, (ROWS - 1 - Math.floor(squares[i] / COLS)) * CELL, CELL, CELL)
    FadeLayer.clearLayer(k, gl)
  }
  gl.disable(gl.SCISSOR_TEST)
}
//
// One layer a live engine.
//
function layerOf(k) {
  const had = layers.get(k)
  if (had) return had
  k.loadShader(SHADER, null, FRAG)
  const layer = { canvas: k.makeCanvas(COLS * CELL, ROWS * CELL), gl: k.canvas.getContext('webgl') }
  FadeLayer.sampleSmoothly(k, layer.canvas)
  layers.set(k, layer)
  return layer
}
