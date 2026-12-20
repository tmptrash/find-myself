import { growTreeRootSegments, clampRootSegmentsBelowGroundLine } from './grow-tree-root.js'
//
// Roots under what stands on the ready screen's ground line — its trees,
// hedge bushes and plants (grass tufts, ferns): each plant puts a few
// roots down into the soil from its foot, grown by the shared root
// algorithm (grow-tree-root.js). They are painted as the trees are: in the
// bark colour of their row's trunks, with no outline, a soft lighter middle
// on the thick ones — the row's depth finish and night tint are laid on
// them by the caller, as on its trees.
//
// A kind (KINDS) sets how deep its roots go (DEPTH of its height), how many
// (a base and one more per PER_ROOT_H px of height), how far they fan out
// either side of straight down (SPREAD rad), how thick they start (THICK of
// its height, MIN_THICK px at the least) and how wide the foot they leave
// from is (FOOT of its width or height). Their reach is the algorithm's:
// about REACH_PER_SEGMENT px for each of the segments they are grown in.
//
const KINDS = {
  tree: { depth: 0.55, base: 3, perRootH: 170, spread: 0.95, thick: 0.034, minThick: 2.4, foot: 0.09 },
  bush: { depth: 0.85, base: 2, perRootH: 90, spread: 0.8, thick: 0.065, minThick: 1.6, foot: 0.25 },
  plant: { depth: 1.4, base: 2, perRootH: 70, spread: 0.55, thick: 0.07, minThick: 1.5, foot: 0.12 }
}
const REACH_PER_SEGMENT = 22
const REACH_SLACK = 1.15
const MIN_SEGMENTS = 1.5
const LATERAL_BIAS = 0.025
const ANGLE_JITTER = 0.18
const WIDTH_LIFT = 0.8
//
// The lighter middle of a thick root (from LIT_MIN_WIDTH px): LIT_SHARE of
// its width, white at LIT_ALPHA over the bark.
//
const LIT_MIN_WIDTH = 3
const LIT_SHARE = 0.4
const LIT_ALPHA = 0.08
const LIT_INK = '#FFFFFF'
const HALF = 0.5
const RIGHT_ANGLE = Math.PI / 2

export const KIND = { TREE: 'tree', BUSH: 'bush', PLANT: 'plant' }

/**
 * Paints the roots of what stands on the ground line in one row, under the
 * ground line, in the row's bark colour.
 * @param {CanvasRenderingContext2D} ctx - Layer to paint on (view px)
 * @param {Array<{kind: string, x: number, w: number, h: number}>} plants - What stands there: its kind (KIND.*), foot's middle X, width and height (px)
 * @param {number} groundY - The ground line's Y
 * @param {string} bark - The row's bark colour (CSS)
 */
export function paint(ctx, plants, groundY, bark) {
  const segments = plants.flatMap(plant => grow(plant, groundY))
  ctx.lineCap = 'round'
  ctx.strokeStyle = bark
  segments.forEach(seg => strokeSegment(ctx, seg, seg.width))
  ctx.strokeStyle = LIT_INK
  ctx.globalAlpha = LIT_ALPHA
  segments.filter(seg => seg.width >= LIT_MIN_WIDTH).forEach(seg => strokeSegment(ctx, seg, seg.width * LIT_SHARE))
  ctx.globalAlpha = 1
}
//
// A plant's roots: a fan of lines leaving its foot (across: -1 the left
// edge of the foot, 1 the right one), outer ones leaning out and curling a
// little further, cut off at its depth.
//
function grow(plant, groundY) {
  const kind = KINDS[plant.kind]
  const height = plant.h
  const depth = height * kind.depth
  const count = kind.base + Math.floor(height / kind.perRootH)
  const footHalf = (plant.kind === KIND.TREE ? height : plant.w) * kind.foot * HALF
  const thickness = Math.max(kind.minThick, height * kind.thick)
  const out = []
  for (let i = 0; i < count; i++) {
    const across = count > 1 ? i / (count - 1) * 2 - 1 : 0
    const grown = growTreeRootSegments({
      x: plant.x + across * footHalf,
      y: groundY,
      angle: RIGHT_ANGLE - across * kind.spread + (Math.random() - HALF) * ANGLE_JITTER,
      segments: Math.max(MIN_SEGMENTS, depth / REACH_PER_SEGMENT),
      thickness: thickness * (1 - Math.abs(across) * WIDTH_LIFT * HALF),
      lateralBiasPerSegment: -Math.sign(across) * LATERAL_BIAS,
      rand: between
    })
    out.push(...clampRootSegmentsBelowGroundLine(grown, groundY).filter(seg => seg.startY - groundY < depth * REACH_SLACK))
  }
  return out
}
function between(min, max) {
  return min + Math.random() * (max - min)
}
function strokeSegment(ctx, seg, width) {
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(seg.startX, seg.startY)
  ctx.lineTo(seg.endX, seg.endY)
  ctx.stroke()
}
