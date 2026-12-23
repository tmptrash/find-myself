import {
  applyForestLayerGradeToCanvas,
  FOREST_LAYER_GRADE,
  FOREST_GRAIN_BLOCK_PX
} from './forest-parallax-grain.js'

//
// Depth-of-field blur baked into parallax (not removed — guides focus).
// Gameplay plane stays sharp.
//
const FOREST_FOCUS_BLUR_PX = {
  background: 5.5,
  midground: 2.5,
  nearground: 0.5
}

/**
 * Gaussian blur radius for a parallax depth tier (px).
 * @param {'background'|'midground'|'nearground'} tier
 * @returns {number}
 */
export function forestDepthBlurRadiusPx(tier) {
  return FOREST_FOCUS_BLUR_PX[tier]
}

/**
 * Gameplay-plane decor bake — full sharpness, gameplay grain scale.
 * @param {HTMLCanvasElement} canvas
 * @param {number} [seedOffset=0]
 */
export function applyForestGameplaySharpBake(canvas, seedOffset = 0) {
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.decor,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, seedOffset)
}
