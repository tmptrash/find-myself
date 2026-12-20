import { getRGB } from '../utils/helper.js'

//
// Backdrop of a level the hero has not reached yet: plain near-black with
// "?" glyphs drifting slowly across it, each turning its own way at its own
// pace and casting a black shadow down-right (one light for all). A glyph
// leaving one edge comes back in at the opposite one.
//
// The glyphs spread evenly: the screen (with its wrap band) is cut into a
// grid of cells about GLYPH_SPACING design px a side, one glyph at a random
// spot of each. They all drift one shared way, each only a little off it
// in heading and speed, so the even spread holds instead of clumping over
// time.
//
// The menu's cells are small windows on the screen: a sparse field would
// leave them mostly empty, so each (a zone, a screen rect) has glyphs of
// its own too, a grid of about ZONE_SPACING design px, drifting the same
// way but wrapping round that rect grown by ZONE_MARGIN design px, and
// fading out toward the edge of that margin (a glyph never pops in or out
// where the rect's surroundings are in view). They are smaller than the
// rest (ZONE_LOOK): a cell is not much taller than one. They are brighter
// too: the chosen cell is shown out of focus and dimmed (menu.js), and in
// the field's greys its glyphs were all but lost there.
//
const GLYPH_SPACING = 340
const ZONE_SPACING = 36
const ZONE_MARGIN = 8
const CELL_JITTER = 0.5              // Share of a cell a glyph may sit anywhere in
const DRIFT_SPEED_MIN = 12           // px/s at the reference height
const DRIFT_SPEED_RANGE = 6
const DRIFT_HEADING_SPREAD = 0.35    // rad either side of the shared heading
const SPIN_SPEED_MAX = 40            // deg/s either way
const SPIN_CHANGE_MIN = 2            // Seconds before a glyph picks a new spin
const SPIN_CHANGE_RANGE = 4
const SPIN_EASE = 1.5                // How fast the spin follows its new pick (per s)
//
// How big and how bright a glyph may be, of the screen's field and of a
// zone. Glyphs differ in brightness (a grey tint over the baked glyph), not
// in opacity, so none shows its own shadow through itself.
//
const FIELD_LOOK = { scaleMin: 0.5, scaleRange: 1, brightMin: 0.3, brightRange: 0.45 }
const ZONE_LOOK = { scaleMin: 0.24, scaleRange: 0.16, brightMin: 0.8, brightRange: 0.2 }
const CHANNEL_MAX = 255
const EDGE_MARGIN = 60               // Off-screen band a glyph wraps through (px)
const FULL_TURN_DEG = 360
const SHADOW_OFFSET = 7              // px at the reference height and glyph scale 1
const SHADOW_OPACITY = 0.9

/**
 * Creates the drifting "?" field for a screen size.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.width - Screen width (px)
 * @param {number} cfg.height - Screen height (px)
 * @param {number} cfg.s - Layout scale (window height / reference height)
 * @param {string} cfg.sprite - Baked "?" glyph sprite
 * @param {string} cfg.color - Backdrop hex colour
 * @param {string} cfg.shadowColor - Glyph shadow hex colour
 * @param {Array<{x: number, y: number, w: number, h: number}>} [cfg.zones] - Screen rects that keep glyphs of their own
 * @returns {Object} Drift inst
 */
export function create(cfg) {
  const { k, width, height, s, sprite, color, shadowColor, zones = [] } = cfg
  return {
    k,
    width,
    height,
    sprite,
    color,
    shadowColor,
    glyphs: createGlyphs(k, width, height, s),
    zoneGlyphs: zones.map(zone => createZoneGlyphs(k, zone, s))
  }
}

/**
 * Moves and turns every glyph.
 * @param {Object} inst - Drift inst
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, dt) {
  inst.glyphs.forEach(glyph => stepGlyph(inst, glyph, dt))
  inst.zoneGlyphs.forEach(zone => zone.forEach(glyph => stepGlyph(inst, glyph, dt)))
}

/**
 * Draws the fill, then the field's glyphs (not the zones': onDrawZone),
 * every shadow (the glyph tinted black) before every glyph — both sprite
 * passes share one texture.
 * @param {Object} inst - Drift inst
 * @param {number} opacity - Backdrop opacity (0..1)
 */
export function onDraw(inst, opacity) {
  const { k } = inst
  k.drawRect({ pos: k.vec2(0, 0), width: inst.width, height: inst.height, color: getRGB(k, inst.color), opacity })
  drawGlyphs(inst, inst.glyphs, opacity)
}

/**
 * Draws one zone's own glyphs (over whatever fills that rect: a menu cell
 * of a level not reached).
 * @param {Object} inst - Drift inst
 * @param {number} i - The zone (its place in cfg.zones)
 * @param {number} opacity - 0..1
 */
export function onDrawZone(inst, i, opacity) {
  drawGlyphs(inst, inst.zoneGlyphs[i], opacity)
}
//
// Every shadow, then every glyph.
//
function drawGlyphs(inst, glyphs, opacity) {
  const { k } = inst
  const shadowColor = getRGB(k, inst.shadowColor)
  glyphs.forEach(glyph => k.drawSprite({
    sprite: inst.sprite,
    pos: k.vec2(glyph.x + glyph.shadowOffset, glyph.y + glyph.shadowOffset),
    anchor: 'center',
    angle: glyph.angle,
    scale: glyph.scale,
    color: shadowColor,
    opacity: SHADOW_OPACITY * opacity * glyph.fade
  }))
  glyphs.forEach(glyph => k.drawSprite({
    sprite: inst.sprite,
    pos: k.vec2(glyph.x, glyph.y),
    anchor: 'center',
    angle: glyph.angle,
    scale: glyph.scale,
    color: glyph.tint,
    opacity: opacity * glyph.fade
  }))
}
//
// Grid over the screen and its wrap band, its cells as close to square as
// the screen's aspect allows.
//
function createGlyphs(k, width, height, s) {
  const spanW = width + EDGE_MARGIN * 2
  const spanH = height + EDGE_MARGIN * 2
  const cols = Math.max(1, Math.round(spanW / (GLYPH_SPACING * s)))
  const rows = Math.max(1, Math.round(spanH / (GLYPH_SPACING * s)))
  const cellW = spanW / cols
  const cellH = spanH / rows
  const sharedHeading = Math.random() * Math.PI * 2
  const glyphs = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = -EDGE_MARGIN + cellW * (col + 0.5 + (Math.random() - 0.5) * CELL_JITTER)
      const y = -EDGE_MARGIN + cellH * (row + 0.5 + (Math.random() - 0.5) * CELL_JITTER)
      glyphs.push(createGlyph(k, x, y, s, sharedHeading, FIELD_LOOK))
    }
  }
  return glyphs
}
//
// A zone's glyphs: a grid over the rect and its margin, each glyph's own
// bounds that grown rect (see ZONE_MARGIN).
//
function createZoneGlyphs(k, zone, s) {
  const margin = ZONE_MARGIN * s
  const bounds = { x1: zone.x - margin, y1: zone.y - margin, x2: zone.x + zone.w + margin, y2: zone.y + zone.h + margin }
  const spanW = bounds.x2 - bounds.x1
  const spanH = bounds.y2 - bounds.y1
  const cols = Math.max(1, Math.round(spanW / (ZONE_SPACING * s)))
  const rows = Math.max(1, Math.round(spanH / (ZONE_SPACING * s)))
  const sharedHeading = Math.random() * Math.PI * 2
  const glyphs = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = bounds.x1 + spanW / cols * (col + 0.5 + (Math.random() - 0.5) * CELL_JITTER)
      const y = bounds.y1 + spanH / rows * (row + 0.5 + (Math.random() - 0.5) * CELL_JITTER)
      const glyph = createGlyph(k, x, y, s, sharedHeading, ZONE_LOOK)
      glyph.zone = { ...zone, bounds, margin }
      glyph.fade = zoneFade(glyph)
      glyphs.push(glyph)
    }
  }
  return glyphs
}
//
// Kaplay's drawSprite skips the draw when its scale is a plain number, so
// each glyph keeps its own vec2 (and its tint as a ready colour).
//
function createGlyph(k, x, y, s, sharedHeading, look) {
  const heading = sharedHeading + (Math.random() * 2 - 1) * DRIFT_HEADING_SPREAD
  const speed = (DRIFT_SPEED_MIN + Math.random() * DRIFT_SPEED_RANGE) * s
  const scale = look.scaleMin + Math.random() * look.scaleRange
  const level = Math.round((look.brightMin + Math.random() * look.brightRange) * CHANNEL_MAX)
  return {
    x,
    y,
    vx: Math.cos(heading) * speed,
    vy: Math.sin(heading) * speed,
    angle: Math.random() * FULL_TURN_DEG,
    spin: randomSpin(),
    spinTarget: randomSpin(),
    spinLeft: nextSpinChange(),
    scale: k.vec2(scale, scale),
    shadowOffset: SHADOW_OFFSET * s * scale,
    zone: null,
    fade: 1,
    tint: k.rgb(level, level, level)
  }
}
function stepGlyph(inst, glyph, dt) {
  if (glyph.zone) {
    const { bounds } = glyph.zone
    glyph.x = wrapBetween(glyph.x + glyph.vx * dt, bounds.x1, bounds.x2)
    glyph.y = wrapBetween(glyph.y + glyph.vy * dt, bounds.y1, bounds.y2)
    glyph.fade = zoneFade(glyph)
  } else {
    glyph.x = wrap(glyph.x + glyph.vx * dt, inst.width)
    glyph.y = wrap(glyph.y + glyph.vy * dt, inst.height)
  }
  glyph.spinLeft -= dt
  if (glyph.spinLeft <= 0) {
    glyph.spinLeft = nextSpinChange()
    glyph.spinTarget = randomSpin()
  }
  glyph.spin += (glyph.spinTarget - glyph.spin) * Math.min(1, dt * SPIN_EASE)
  glyph.angle = (glyph.angle + glyph.spin * dt) % FULL_TURN_DEG
}
function wrap(value, size) {
  if (value < -EDGE_MARGIN) return value + size + EDGE_MARGIN * 2
  if (value > size + EDGE_MARGIN) return value - size - EDGE_MARGIN * 2
  return value
}
function wrapBetween(value, min, max) {
  if (value < min) return value + max - min
  if (value > max) return value - (max - min)
  return value
}
//
// 1 while a zone glyph's middle is over its rect, down to 0 at the edge of
// its margin.
//
function zoneFade(glyph) {
  const { x, y, w, h, margin } = glyph.zone
  const out = Math.max(x - glyph.x, glyph.x - (x + w), y - glyph.y, glyph.y - (y + h), 0)
  return Math.max(0, 1 - out / margin)
}
function randomSpin() {
  return (Math.random() * 2 - 1) * SPIN_SPEED_MAX
}
function nextSpinChange() {
  return SPIN_CHANGE_MIN + Math.random() * SPIN_CHANGE_RANGE
}
