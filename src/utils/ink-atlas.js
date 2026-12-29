//
// A still picture that is mostly empty (roots, a lake's bed, the stones at a
// screen's two corners), kept on the GPU without its empty part: only the
// CELL px cells that hold any ink are taken out of it, neighbours in a row as
// one strip (RUN cells at the most), and laid side by side on an atlas of its
// own, each with EDGE px of what lies round it (smoothed, a strip never shows
// its neighbour's edge). Drawn, the strips lie where they were: the same
// picture, only what is in sight of it.
//
const CELL = 32
const RUN = 8
const EDGE = 1
//
// A strip as it lies on the atlas: with its edges, and a px more where its picture starts at a part of one.
//
const TALL = CELL + EDGE * 2 + 1
const ATLAS_W = 1024
const ALPHA_MASK = 0xff000000

/**
 * Packs a picture and loads it as a sprite. The picture's canvas is no longer needed then: its owner gives it back.
 * @param {Object} k - Kaplay instance
 * @param {string} sprite - Sprite name
 * @param {HTMLCanvasElement} canvas - The picture
 * @param {Object} [cfg]
 * @param {Object} [cfg.opts] - How the sprite is loaded (its filter)
 * @param {boolean} [cfg.isChanged=false] - It is painted over later (rework): its atlas's canvas is kept
 * @returns {Object} Ink atlas inst
 */
export function create(k, sprite, canvas, cfg) {
  return createSheet(k, sprite, canvas, [{ x: 0, y: 0, w: canvas.width, h: canvas.height }], cfg)[0]
}

/**
 * Packs several pictures lying on one canvas onto one atlas, loaded as a sprite.
 * @param {Object} k - Kaplay instance
 * @param {string} sprite - Sprite name
 * @param {HTMLCanvasElement} canvas - The canvas they lie on
 * @param {Array<{x: number, y: number, w: number, h: number}>} rects - Each one's place on it (a part of a px too)
 * @param {Object} [cfg] - As create's
 * @returns {Array<Object>} An ink atlas inst for each
 */
export function createSheet(k, sprite, canvas, rects, { opts = { filter: 'linear' }, isChanged = false } = {}) {
  const from = canvas.getContext('2d', { willReadFrequently: true })
  const sets = rects.map(rect => inkedStrips(from, canvas, rect))
  const all = sets.flat()
  layOut(all)
  const atlas = document.createElement('canvas')
  atlas.width = all.reduce((most, { ax, w }) => Math.max(most, ax + widthOf(w)), 1)
  atlas.height = all.reduce((most, { ay }) => Math.max(most, ay + TALL), 1)
  const ctx = atlas.getContext('2d', { willReadFrequently: true })
  all.forEach(({ left, top, ax, ay, w }) => ctx.drawImage(canvas, left, top, widthOf(w), TALL, ax, ay, widthOf(w), TALL))
  k.loadSprite(sprite, atlas, { singular: true, ...opts })
  const placed = sets.map((strips, i) => strips.map(({ x, y, w, h, left, top, ax, ay }) => {
    const quad = k.quad((ax + rects[i].x + x - left) / atlas.width, (ay + rects[i].y + y - top) / atlas.height, w / atlas.width, h / atlas.height)
    return { x, y, w, h, quad, ax: ax + rects[i].x - left, ay: ay + rects[i].y - top }
  }))
  isChanged || (atlas.width = 0)
  const draw = { sprite, quad: null, pos: k.vec2(0, 0), width: 0, height: 0, opacity: 1 }
  return rects.map(({ w, h }, i) => ({ k, sprite, w, h, strips: placed[i], ctx: isChanged ? ctx : null, draw }))
}

/**
 * Draws the picture, those of its strips that are in sight.
 * @param {Object} inst - Ink atlas inst
 * @param {number} x - World X of its left
 * @param {number} y - World Y of its top
 * @param {number} scale - World px a px of it
 * @param {{left: number, right: number, top: number, bottom: number}|null} view - Visible world rect (null: all of it is in sight)
 * @param {number} [opacity=1] - Opacity
 * @param {number} [scaleY=scale] - World px a px of it, down
 */
export function onDraw(inst, x, y, scale, view, opacity = 1, scaleY = scale) {
  const { k, strips, draw } = inst
  draw.opacity = opacity
  for (let i = 0; i < strips.length; i++) {
    const strip = strips[i]
    const left = x + strip.x * scale
    const top = y + strip.y * scaleY
    if (view && (left > view.right || top > view.bottom || left + strip.w * scale < view.left || top + strip.h * scaleY < view.top)) continue
    draw.quad = strip.quad
    draw.pos.x = left
    draw.pos.y = top
    draw.width = strip.w * scale
    draw.height = strip.h * scaleY
    k.drawSprite(draw)
  }
}

/**
 * Paints over a part of the picture (made `isChanged`), and sends only that to the GPU.
 * @param {Object} inst - Ink atlas inst (its picture at whole px of its canvas)
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - The part, in the picture's px
 * @param {(ctx: CanvasRenderingContext2D) => void} paint - Paints it, in the picture's px: once a strip it lies on
 */
export function rework(inst, box, paint) {
  const { k, ctx, sprite, strips } = inst
  const tex = k.getSprite(sprite)?.data?.frames?.[0]?.tex
  for (let i = 0; i < strips.length; i++) {
    const { x, y, w, h, ax, ay } = strips[i]
    const x1 = Math.max(x - EDGE, Math.floor(box.x1))
    const y1 = Math.max(y - EDGE, Math.floor(box.y1))
    const wide = Math.min(x + w + EDGE, Math.ceil(box.x2)) - x1
    const tall = Math.min(y + h + EDGE, Math.ceil(box.y2)) - y1
    if (wide <= 0 || tall <= 0) continue
    const left = ax + x1
    const top = ay + y1
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, wide, tall)
    ctx.clip()
    ctx.translate(ax, ay)
    paint(ctx)
    ctx.restore()
    tex?.update(ctx.getImageData(left, top, wide, tall), left, top)
  }
}
//
// Every strip's place on the atlas: the longest first, shelf after shelf of
// one height, so hardly any room is lost.
//
function layOut(strips) {
  let ax = 0
  let ay = 0
  const longFirst = [...strips].sort((a, b) => b.w - a.w)
  longFirst.forEach(strip => {
    const wide = widthOf(strip.w)
    ax + wide > ATLAS_W && (ax = 0, ay += TALL)
    strip.ax = ax
    strip.ay = ay
    ax += wide
  })
}
//
// The cells of a picture that hold any ink, as strips: each one's place in
// it, none past its own edges, and where on the canvas what is taken for it
// starts. A cell with ink only just past its side (EDGE px) counts too:
// smoothed, that ink reaches into it.
//
function inkedStrips(ctx, canvas, rect) {
  const strips = []
  const x1 = Math.max(0, Math.floor(rect.x) - EDGE)
  const wide = Math.min(canvas.width, Math.ceil(rect.x + rect.w) + EDGE) - x1
  for (let y = 0; y < rect.h; y += CELL) {
    const h = Math.min(CELL, rect.h - y)
    const top = Math.floor(rect.y + y) - EDGE
    const y1 = Math.max(0, top)
    const px = new Uint32Array(ctx.getImageData(x1, y1, wide, Math.min(canvas.height, Math.ceil(rect.y + y + h) + EDGE) - y1).data.buffer)
    let strip = null
    for (let x = 0; x < rect.w; x += CELL) {
      const w = Math.min(CELL, rect.w - x)
      const left = Math.floor(rect.x + x) - EDGE
      if (!hasInk(px, wide, Math.max(0, left - x1), Math.min(wide, Math.ceil(rect.x + x + w) + EDGE - x1))) {
        strip = null
        continue
      }
      if (strip && strip.w < RUN * CELL) strip.w += w
      else strips.push(strip = { x, y, w, h, left, top, ax: 0, ay: 0 })
    }
  }
  return strips
}
function widthOf(w) {
  return Math.ceil(w) + EDGE * 2 + 1
}
function hasInk(px, width, x1, x2) {
  for (let row = 0; row < px.length; row += width) {
    for (let at = row + x1; at < row + x2; at++) {
      if (px[at] & ALPHA_MASK) return true
    }
  }
  return false
}
