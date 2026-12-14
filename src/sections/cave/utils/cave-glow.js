import { CAVE_CFG } from '../cfg.js'
//
// Shared soft radial glow sprite (cream core falling off to transparent).
// Tinted per draw with a palette colour and drawn additively for mushroom
// halos, fireflies and water glints. Baked once per live k.
//
const GLOW_SPRITE = 'cave0-glow-v1'
const GLOW_BAKE_R = 64
const GLOW_MID_STOP = 0.35
const GLOW_MID_ALPHA = 0.35
const BYTE_MAX = 255
const HEX_RADIX = 16
const glowReadyFor = new WeakSet()
const drawOptsFor = new WeakMap()

/**
 * Ensures the glow sprite exists on this k and returns its name.
 * @param {Object} k - Kaplay instance
 * @returns {string} Sprite name
 */
export function create(k) {
  if (glowReadyFor.has(k)) return GLOW_SPRITE
  const size = GLOW_BAKE_R * 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(GLOW_BAKE_R, GLOW_BAKE_R, 0, GLOW_BAKE_R, GLOW_BAKE_R, GLOW_BAKE_R)
  const core = CAVE_CFG.colors.glowCore
  g.addColorStop(0, hexAlpha(core, 1))
  g.addColorStop(GLOW_MID_STOP, hexAlpha(core, GLOW_MID_ALPHA))
  g.addColorStop(1, hexAlpha(core, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  k.loadSprite(GLOW_SPRITE, canvas)
  glowReadyFor.add(k)
  return GLOW_SPRITE
}

/**
 * Draws one additive glow blob.
 * @param {Object} k - Kaplay instance
 * @param {number} x - Centre X (world)
 * @param {number} y - Centre Y (world)
 * @param {number} radius - Glow radius (px)
 * @param {Object} color - Kaplay rgb tint
 * @param {number} opacity - 0..1
 * @param {number} [squashY=1] - Vertical scale (flat reflections)
 */
export function drawGlow(k, x, y, radius, color, opacity, squashY = 1) {
  if (opacity <= 0) return
  const opt = drawOptsFor.get(k) ?? drawOpts(k)
  opt.pos.x = x
  opt.pos.y = y
  opt.width = radius * 2
  opt.height = radius * 2 * squashY
  opt.color = color
  opt.opacity = opacity
  k.drawSprite(opt)
}
//
// The draw's options for a live k, made once and filled in for every glow
// (Kaplay reads them as it draws: a new object and vector a glow, hundreds
// of glows a frame, was garbage).
//
function drawOpts(k) {
  const opt = { sprite: GLOW_SPRITE, pos: k.vec2(0, 0), anchor: 'center', width: 0, height: 0, color: null, opacity: 1, blend: k.BlendMode.Add }
  drawOptsFor.set(k, opt)
  return opt
}
//
// '#rrggbb' with an alpha byte for gradient stops.
//
function hexAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(2, '0')
}
