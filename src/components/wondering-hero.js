import * as Hero from './hero.js'
import * as FadeLayer from '../utils/fade-layer.js'
import { getRGB } from '../utils/helper.js'

//
// Backdrop of a level closed yet (not reached, not made): plain near-black, the hero standing big
// in the middle of the screen (HERO_SCALE of his size at the reference
// height) on a soft shadow, a "?" hanging over his head (GAP design px over
// it). It rocks about its foot — two slow waves of unlike pace (SWAY), so it
// never swings like a pendulum — and bobs by BOB design px. He looks about
// (ahead, to a side) and every LOOK_UP_EVERY..+RANGE s up at it, following it
// with his eyes for LOOK_UP_FOR..+RANGE s; his pupils ease there at EYE_RATE.
//
// Where the menu's frame reaches near the middle (a phone held upright) he
// stands in the middle of what is left beside it, as much smaller as that
// takes (SIDE_ROOM of its width).
//
// Coming in or going out with the backdrop he and his shadow are drawn whole
// first, then faded as one (fade-layer.js; within REACH of his own px round his
// middle): his body and his legs, each faded by itself, showed a line where
// they lie over one another.
//
const HERO_SCALE = 2.6
const HERO_HALF_W = 26
const HERO_HEAD_UP = 29
const SIDE_ROOM = 0.62
const REACH = 48
const GAP = 16
const SWAY = [{ deg: 7, hz: 0.31 }, { deg: 3.5, hz: 0.53 }]
const BOB = 4
const BOB_HZ = 0.42
const LOOK_UP_EVERY = 2.6
const LOOK_UP_EVERY_RANGE = 3.2
const LOOK_UP_FOR = 1.3
const LOOK_UP_FOR_RANGE = 1.3
const LOOK_ASIDE_FOR = 0.9
const LOOK_ASIDE_FOR_RANGE = 1.6
const LOOKS_ABOUT = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: -1, y: 0 }, { x: 1, y: 0 }]
const EYE_RATE = 7
const SHADOW = { rx: 30, ry: 4.5, opacity: 0.55 }
const TAU = Math.PI * 2
const DEG = Math.PI / 180
const HALF = 0.5

/**
 * Creates the wondering hero for a screen size.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.width - Screen width (px)
 * @param {number} cfg.height - Screen height (px)
 * @param {number} cfg.s - Layout scale (window height / reference height)
 * @param {number} cfg.left - Where the menu's frame ends (screen X)
 * @param {string} cfg.sprite - Baked "?" glyph sprite
 * @param {string} cfg.color - Backdrop hex colour
 * @param {string} cfg.shadowColor - Hex colour of the shadow he stands on
 * @returns {Object} Wondering hero inst
 */
export function create(cfg) {
  const { k, width, height, s, left, sprite, color, shadowColor } = cfg
  const room = (width - left) * HALF * SIDE_ROOM
  const scale = Math.min(HERO_SCALE * s, room / HERO_HALF_W)
  const half = HERO_HALF_W * scale
  const x = Math.round(width * HALF - half > left ? width * HALF : (width + left) * HALF)
  const y = Math.round(height * HALF)
  const inst = {
    k,
    width,
    height,
    sprite,
    color,
    shadowColor,
    s,
    scale: k.vec2(scale, scale),
    x,
    y,
    rect: { x: x - REACH * scale, y: y - REACH * scale, w: REACH * 2 * scale, h: REACH * 2 * scale },
    drawFn: null,
    headUp: HERO_HEAD_UP * scale,
    legs: Hero.createStandLegs(k),
    t: Math.random() * TAU,
    up: false,
    upIn: LOOK_UP_EVERY,
    lookFor: 0,
    aim: LOOKS_ABOUT[0],
    eyeX: 0,
    eyeY: 0
  }
  inst.drawFn = drawHero.bind(null, inst)
  return inst
}

/**
 * Rocks the "?" and moves his eyes.
 * @param {Object} inst - Wondering hero inst
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, dt) {
  inst.t += dt
  inst.lookFor -= dt
  inst.up || (inst.upIn -= dt)
  if (inst.lookFor <= 0) chooseLook(inst)
  const { x, y } = inst.up ? lookUp(inst) : inst.aim
  const share = 1 - Math.exp(-EYE_RATE * dt)
  inst.eyeX += (x - inst.eyeX) * share
  inst.eyeY += (y - inst.eyeY) * share
}

/**
 * Draws the fill, his shadow, him and the "?" over his head.
 * @param {Object} inst - Wondering hero inst
 * @param {number} opacity - Backdrop opacity (0..1)
 */
export function onDraw(inst, opacity) {
  const { k } = inst
  k.drawRect({ pos: k.vec2(0, 0), width: inst.width, height: inst.height, color: getRGB(k, inst.color), opacity })
  opacity < 1 ? FadeLayer.drawFaded(k, inst.rect, opacity, inst.drawFn) : drawHero(inst)
  k.drawSprite({ sprite: inst.sprite, pos: k.vec2(inst.x, inst.y - inst.headUp - GAP * inst.s + bobOf(inst)), anchor: 'bot', angle: swayOf(inst), opacity })
}
//
// Him on his shadow.
//
function drawHero(inst) {
  const { k, legs } = inst
  k.pushTransform()
  k.pushTranslate(k.vec2(inst.x, inst.y))
  k.pushScale(inst.scale)
  k.drawEllipse({ pos: k.vec2(0, Hero.HERO_FEET_OFFSET_Y), radiusX: SHADOW.rx, radiusY: SHADOW.ry, color: getRGB(k, inst.shadowColor), opacity: SHADOW.opacity })
  Hero.drawStandingHero(k, legs, { x: 0, y: 0, sprite: Hero.heroLookSpriteName(Hero.HERO_SPRITE_PREFIX, inst.eyeX, inst.eyeY), groundY: Hero.HERO_FEET_OFFSET_Y })
  k.popTransform()
}
//
// His next look: up at the "?" once it is time, else about.
//
function chooseLook(inst) {
  const wasUp = inst.up
  inst.up = !wasUp && inst.upIn <= 0
  wasUp && (inst.upIn = LOOK_UP_EVERY + Math.random() * LOOK_UP_EVERY_RANGE)
  inst.lookFor = inst.up ? LOOK_UP_FOR + Math.random() * LOOK_UP_FOR_RANGE : LOOK_ASIDE_FOR + Math.random() * LOOK_ASIDE_FOR_RANGE
  inst.aim = LOOKS_ABOUT[Math.floor(Math.random() * LOOKS_ABOUT.length)]
}
//
// The way up to the "?" as it leans now.
//
function lookUp(inst) {
  const a = swayOf(inst) * DEG
  return { x: Math.sin(a), y: -Math.cos(a) }
}
function swayOf(inst) {
  return SWAY.reduce((sum, wave) => sum + wave.deg * Math.sin(inst.t * wave.hz * TAU), 0)
}
function bobOf(inst) {
  return BOB * inst.s * Math.sin(inst.t * BOB_HZ * TAU)
}
