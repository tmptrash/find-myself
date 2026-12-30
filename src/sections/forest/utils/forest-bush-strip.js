import { forestRgb, lerpForestRgb } from './forest-palette.js'
//
// Bush strips of the forest parallax planes, shared by the forest level and
// the menu backdrop.
//
const FOREST_SHADOW = forestRgb('forestShadow')
//
// Background bushes — leafy mounds cut by the ground line, drawn IN FRONT of
// the tree planes. Each mound is a filled dome scattered with small oval
// leaves (a different leaf shape than the tree teardrops), so the strip
// reads as real bushes instead of plain semicircles — in every mode.
// The radius spread is kept narrow, so every strip holds one roughly even
// height with only a small random step up/down — three uniform horizontal
// hedge bands, like the reference picture.
//
const BUSH_RADIUS_MIN = 54
const BUSH_RADIUS_MAX = 72
const BUSH_STEP_MIN_FRAC = 0.45
const BUSH_STEP_RANGE_FRAC = 0.5
//
// East half: hedges break into uneven clumps of a few mounds with open gaps
// between them (about half the mounds of the old continuous band), so the
// forest behind shows through.
//
const BUSH_EAST_CLUMP_MIN = 2
const BUSH_EAST_CLUMP_RANGE = 3
const BUSH_EAST_GAP_MIN_FRAC = 1.4
const BUSH_EAST_GAP_RANGE_FRAC = 1.9
//
// Bush leaf texture: oval leaves scattered across each dome plus a ragged
// leafy rim along the arc. Shades vary only in brightness (darkened base
// tone), so the colour composition of every strip stays unchanged.
//
const BUSH_LEAF_SIZE_MIN = 9
const BUSH_LEAF_SIZE_RANGE = 8
const BUSH_LEAF_DENSITY = 0.009
//
// The strips stand far off: fewer leaves, drawn larger.
//
const BUSH_LEAF_SIZE_SCALE = 1.42
const BUSH_LEAF_DENSITY_SCALE = 0.55
const BUSH_RIM_LEAF_SPACING = 18
const BUSH_LEAF_DARKEN_STEPS = [0, 0.08]

/**
 * Renders one bush strip: leafy mounds of varying radii centred on the
 * ground line, each a filled dome with oval leaves and a ragged leafy rim.
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {Object} stripCfg - Strip configuration
 * @param {number} stripCfg.x1 - Strip left X
 * @param {number} stripCfg.x2 - Strip right X
 * @param {(x: number) => number} stripCfg.baseAt - Ground line Y the mounds sit on, by X
 * @param {number} stripCfg.heightScale - Mound radius scale
 * @param {function(number): {r: number, g: number, b: number}} stripCfg.colorAt - Mound tone by X
 * @param {number} [stripCfg.eastX=Infinity] - From here on the strip breaks into clumps
 */
export function renderBushStrip(ctx, stripCfg) {
  renderStrip(ctx, stripCfg)
}
//
// Generates the geometry of one leafy bush mound: the dome plus the exact
// position, size, tilt and shade index of every inner and rim leaf, so the
// same mound can be painted identically with different tones.
//
function buildLeafyBushMoundSpec(x, baseY, radius) {
  const leaves = []
  //
  // Inner leaves — density scales with the dome area; sqrt keeps the radial
  // distribution uniform so no thin spots appear near the rim.
  //
  const innerCount = Math.round(radius * radius * BUSH_LEAF_DENSITY * BUSH_LEAF_DENSITY_SCALE)
  for (let i = 0; i < innerCount; i++) {
    const a = Math.PI + Math.random() * Math.PI
    const dist = radius * Math.sqrt(Math.random())
    leaves.push({
      x: x + Math.cos(a) * dist,
      y: baseY + Math.sin(a) * dist,
      size: (BUSH_LEAF_SIZE_MIN + Math.random() * BUSH_LEAF_SIZE_RANGE) * BUSH_LEAF_SIZE_SCALE,
      angle: Math.random() * Math.PI * 2,
      shadeIdx: Math.floor(Math.random() * BUSH_LEAF_DARKEN_STEPS.length)
    })
  }
  //
  // Rim leaves — spaced along the arc, tilted along it, poking past the dome
  // edge so the silhouette gets an organic leafy fringe.
  //
  const rimCount = Math.max(4, Math.round(Math.PI * radius / BUSH_RIM_LEAF_SPACING))
  for (let i = 0; i < rimCount; i++) {
    const a = Math.PI + ((i + 0.5) / rimCount) * Math.PI + (Math.random() - 0.5) * 0.14
    leaves.push({
      x: x + Math.cos(a) * radius,
      y: baseY + Math.sin(a) * radius,
      size: (BUSH_LEAF_SIZE_MIN + Math.random() * BUSH_LEAF_SIZE_RANGE) * BUSH_LEAF_SIZE_SCALE,
      angle: a + Math.PI / 2 + (Math.random() - 0.5) * 0.6,
      shadeIdx: Math.floor(Math.random() * 2)
    })
  }
  return { x, baseY, radius, leaves }
}
//
// One bush leaf — a plain rounded oval, deliberately a different shape than
// the teardrop tree leaves.
//
function drawBushLeaf(ctx, x, y, size, angle, rgb) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
  ctx.beginPath()
  ctx.ellipse(0, 0, size * 0.55, size * 0.32, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
//
// Paints one prebuilt mound spec: a solid dome in the base tone (keeps the
// silhouette closed) and the leaf scatter with brightness-only shade
// variation resolved from the shade index of each leaf.
//
function drawLeafyBushMound(ctx, mound, rgb) {
  const shades = BUSH_LEAF_DARKEN_STEPS.map(t => lerpForestRgb(rgb, FOREST_SHADOW, t))
  ctx.fillStyle = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
  ctx.beginPath()
  ctx.arc(mound.x, mound.baseY, mound.radius, Math.PI, 0)
  ctx.closePath()
  ctx.fill()
  mound.leaves.forEach(leaf => drawBushLeaf(ctx, leaf.x, leaf.y, leaf.size, leaf.angle, shades[leaf.shadeIdx]))
}
//
// Renders one bush strip into its combined canvas: leafy mounds of varying
// radii centred on the ground line (everything below baseY is cleared
// afterwards, so every mound is cut by the ground). Each mound is a filled
// dome plus scattered oval leaves and a ragged leaf rim, so the strip reads
// as real bushes.
//
function renderStrip(ctx, stripCfg) {
  const {
    heightScale,
    colorAt,
    x1,
    x2,
    baseAt,
    eastX = Infinity
  } = stripCfg
  let x = x1
  const right = x2
  let clumpLeft = 0
  while (x < right) {
    const radius = (BUSH_RADIUS_MIN + Math.random() * (BUSH_RADIUS_MAX - BUSH_RADIUS_MIN)) * heightScale
    if (x >= eastX && clumpLeft <= 0) {
      x += radius * (BUSH_EAST_GAP_MIN_FRAC + Math.random() * BUSH_EAST_GAP_RANGE_FRAC)
      clumpLeft = BUSH_EAST_CLUMP_MIN + Math.floor(Math.random() * BUSH_EAST_CLUMP_RANGE)
      continue
    }
    clumpLeft--
    drawLeafyBushMound(ctx, buildLeafyBushMoundSpec(x, baseAt(x), radius), colorAt(x))
    //
    // Advance less than a radius so each mound overlaps the next one.
    //
    x += radius * (BUSH_STEP_MIN_FRAC + Math.random() * BUSH_STEP_RANGE_FRAC)
  }
}
