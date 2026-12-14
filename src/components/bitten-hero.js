import * as Hero from './hero.js'
//
// The hero squeezed or bitten, drawn by a level while he is out of its
// world (the same in both levels).
//
// Dented (drawDented, at his origin): his body drawn in BANDS bands
// across, each as wide as the bite leaves it — pinched in by `squeeze` of
// his width at the bite's height (`bite` px from his centre), easing out
// over PINCH_SPREAD px above and below it — and bulging out BULGE of his
// width BULGE_UP px over it, pressed up out of the bite (as much more as he
// is squeezed, at PINCH: all of BULGE); squeezed from both sides (side 0)
// or dented in from one (side -1 / 1: his whole body there pushed off
// that side — the dent pinched in from it, the bulge pressed out the other
// way — so he bends away from the biter, hollow on its side: the bulge
// swelling toward it bent him the other way, his hollow off the bite);
// each band BAND_OVERLAP px over the next (no seam shows between them); his
// legs as ever — dangling, or standing on the ground `groundY` px under his
// centre. In a funnel (`funnel`: `bite` its rim) it is his body under the
// rim that is squeezed, the full squeeze FUNNEL_RAMP px under it, and his
// head over it that is pressed out up to HEAD_SWELL of his width (at
// PINCH), HEAD_RAMP px over the rim on up. A look laid over him (`look`:
// the mud on him) stays on him all the while, his body's on its picture.
//
// A bite that kills him (start … onUpdate, onDraw): out of the world at
// once, he is drawn where he stood, his eyes shut, his body dented in from
// the biter's side where its jaws closed (kept on his body: BITE_BODY of
// his height down it at the highest and lowest) — deeper and deeper over
// SEC s, to BITE_DENT of his width; what comes then (his fireflies) is the
// level's.
//
export const PINCH = 0.38
export const PINCH_SPREAD = 14
export const SEC = 0.35
const BANDS = 18
const BULGE = 0.16
const BULGE_UP = 20
const BAND_OVERLAP = 0.6
const FUNNEL_RAMP = 26
const HEAD_SWELL = 0.12
const HEAD_RAMP = 18
const BITE_DENT = 0.42
const BITE_BODY = [0.35, 0.85]
const HALF = 0.5

/**
 * Creates the bitten hero's drawing for a level (nothing shows till a bite
 * starts or the level draws him dented).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Bitten hero instance
 */
export function create(k) {
  return { k, legs: null, quads: null, bite: null, pos: k.vec2(0, 0), cfg: { x: 0, y: 0, groundY: null, look: null } }
}

/**
 * Starts a bite that kills him: he is drawn dented at his spot from now on
 * (see SEC).
 * @param {Object} inst - Bitten hero instance
 * @param {number} x - World X of his middle
 * @param {number} y - World Y of his middle
 * @param {number} biteY - Where the jaws closed, px under his middle (over it: negative)
 * @param {number} side - The biter's side of him: -1 left, 1 right
 */
export function start(inst, x, y, biteY, side) {
  inst.bite = { x, y, bite: biteY, side, t: 0 }
}

/**
 * Whether a bite is going on.
 * @param {Object} inst - Bitten hero instance
 * @returns {boolean}
 */
export function isOn(inst) {
  return Boolean(inst.bite)
}

/**
 * Where he is being bitten.
 * @param {Object} inst - Bitten hero instance
 * @returns {{x: number, y: number}|null} His middle (null: no bite going on)
 */
export function spot(inst) {
  return inst.bite
}

/**
 * Drops the bite going on, if any (the level is left, he comes back).
 * @param {Object} inst - Bitten hero instance
 */
export function stop(inst) {
  inst.bite = null
}

/**
 * Runs the bite on.
 * @param {Object} inst - Bitten hero instance
 * @param {number} dt - Frame time (s)
 * @returns {{x: number, y: number}|null} His middle at the moment the bite is over (he breaks up there), else null
 */
export function onUpdate(inst, dt) {
  const bite = inst.bite
  if (!bite) return null
  bite.t += dt
  if (bite.t < SEC) return null
  inst.bite = null
  return bite
}

/**
 * Draws him bitten at his spot (nothing with no bite going on, or before
 * his picture is there).
 * @param {Object} inst - Bitten hero instance
 * @param {string} sprite - His picture, eyes shut
 * @param {Object|null} [look=null] - A look laid over him (the mud on him)
 */
export function onDraw(inst, sprite, look = null) {
  const { k, bite } = inst
  const data = bite && k.getSprite(sprite)?.data
  if (!data) return
  const u = Math.min(1, bite.t / SEC)
  const top = legsOf(inst).bodyDy - data.height * HALF
  const at = Math.max(top + data.height * BITE_BODY[0], Math.min(top + data.height * BITE_BODY[1], bite.bite))
  k.pushTransform()
  k.pushTranslate(k.vec2(bite.x, bite.y))
  drawDented(inst, sprite, at, BITE_DENT * u * (2 - u), bite.side, Hero.HERO_FEET_OFFSET_Y, false, look)
  k.popTransform()
}

/**
 * The legs he is drawn on (made at the first call): for a level drawing
 * him whole on the same legs between his squeezes.
 * @param {Object} inst - Bitten hero instance
 * @returns {Object} Legs from Hero.createStandLegs()
 */
export function legsOf(inst) {
  inst.legs ??= Hero.createStandLegs(inst.k)
  return inst.legs
}

/**
 * Draws him dented at the origin (see the header).
 * @param {Object} inst - Bitten hero instance
 * @param {string} sprite - His picture
 * @param {number} bite - The bite's height, px from his centre (in a funnel: its rim)
 * @param {number} squeeze - How far in he is pressed there (share of his width)
 * @param {number} side - 0: from both sides; -1 / 1: dented in from that side
 * @param {number|null} groundY - The ground under his centre (px); null: his legs dangle
 * @param {boolean} [funnel=false] - Squeezed under a funnel's rim
 * @param {Object|null} [look=null] - A look laid over him
 */
export function drawDented(inst, sprite, bite, squeeze, side, groundY, funnel = false, look = null) {
  const k = inst.k
  const legs = legsOf(inst)
  const data = k.getSprite(sprite)?.data
  const cfg = inst.cfg
  cfg.groundY = groundY
  cfg.look = look
  Hero.drawStandingHeroLegs(legs, cfg, false)
  inst.quads ??= Array.from({ length: BANDS }, (_, b) => k.quad(0, b / BANDS, 1, 1 / BANDS))
  const w = data.width
  const h = data.height / BANDS
  const top = legs.bodyDy - data.height * HALF
  for (let b = 0; b < BANDS; b++) {
    const y = top + (b + HALF) * h
    const wide = bandWide(y, bite, squeeze, funnel)
    inst.pos.x = -side * w * Math.abs(wide - 1) * HALF
    inst.pos.y = y
    k.drawSprite({ sprite, quad: inst.quads[b], width: w * wide, height: h + BAND_OVERLAP, pos: inst.pos, anchor: 'center', shader: look?.shader, uniform: Hero.framedUniform(k, look, sprite) })
  }
  Hero.drawStandingHeroLegs(legs, cfg, true)
}
//
// How wide a band of him is drawn (of his width) `y` px from his centre
// (see the header).
//
function bandWide(y, bite, squeeze, funnel) {
  if (funnel) {
    const d = y - bite
    return d > 0 ? 1 - squeeze * Math.min(1, d / FUNNEL_RAMP) : 1 + HEAD_SWELL * squeeze / PINCH * Math.min(1, -d / HEAD_RAMP)
  }
  const near = (y - bite) / PINCH_SPREAD
  const over = (y - bite + BULGE_UP) / PINCH_SPREAD
  return 1 - squeeze * Math.exp(-near * near) + BULGE * squeeze / PINCH * Math.exp(-over * over)
}
