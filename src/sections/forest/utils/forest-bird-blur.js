import * as FadeLayer from '../../../utils/fade-layer.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import * as BirdBody from './forest-bird-body.js'
import * as TreeBird from './forest-tree-bird.js'
//
// The green birds among the backdrop's trees (components/tree-birds.js), as far out of focus as the trees they sit on: those are
// blurred once, as they are baked (forest-focus-depth.js), a bird is put together anew every frame. So before a frame's drawing
// begins all of them are drawn, sharp, each into a square of its own of one small layer; then a row's birds are
// laid from there where they are, each px the mean of TAPS places round it, weighed as a Gaussian of the row's radius is.
//
// The layer is COLS x ROWS squares of CELL px. A bird stands in the middle of its square, `denseOf` px a world px (the more it is
// blurred, the fewer it needs), with enough of nothing round it that no tap finds its neighbour.
//
const CELL = 126
const COLS = 6
const ROWS = 5
const DENSE = { most: 1.6, per: 0.25 }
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
  const inst = { k, body, layer, mesh: MeshSink.create(k), look: { shader: SHADER, uniform: { u_px: k.vec2(1 / layer.canvas.width, 1 / layer.canvas.height) } }, paint: null }
  inst.paint = () => paint(inst)
  return inst
}

/**
 * Draws the birds into the layer, sharp, each into its square: before anything of the frame is drawn (switching to a layer in the
 * middle of it costs a phone's GPU the whole screen).
 * @param {Object} inst - Blur inst
 * @param {Array<Object>} poses - forest-tree-bird.js lay()'s, and `blur`: the radius of its blur (world px)
 */
export function take(inst, poses) {
  const { body, layer } = inst
  BirdBody.clear(body)
  for (let i = 0; i < Math.min(poses.length, COLS * ROWS); i++) layInSquare(body, poses[i], i)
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
  for (let i = 0; i < Math.min(poses.length, COLS * ROWS); i++) isLaid(i) && laySquare(mesh, poses[i], i)
  MeshSink.onDraw(mesh, layer.canvas.fb.tex, look)
}
//
// A bird into the middle of its square: as big as it is there, for the time it is laid.
//
function layInSquare(body, pose, i) {
  const { x, y, size, lift } = pose
  const dense = denseOf(pose)
  pose.x = middleX(i)
  pose.y = middleY(i) + MIDDLE * size * dense
  pose.size = size * dense
  pose.lift = lift * dense
  TreeBird.lay(body, pose)
  pose.x = x
  pose.y = y
  pose.size = size
  pose.lift = lift
}
function laySquare(mesh, pose, i) {
  const dense = denseOf(pose)
  const half = Math.min(CELL / 2 / dense, REACH * pose.size + SPREAD * pose.blur)
  const light = SPREAD * pose.blur * dense / REACH_MOST * FULL
  for (let n = 0; n < 4; n++) {
    const right = n % 2 ? half : -half
    const down = n > 1 ? half : -half
    uv.x = (middleX(i) + right * dense) / (COLS * CELL)
    uv.y = 1 - (middleY(i) + down * dense) / (ROWS * CELL)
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
function paint({ k, body, layer }) {
  FadeLayer.clearLayer(k, layer.gl)
  k.pushTransform()
  k.pushMatrix(new k.Mat23(k.width() / layer.canvas.width, 0, 0, k.height() / layer.canvas.height, 0, 0))
  BirdBody.onDraw(body, FIXED)
  k.popTransform()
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
