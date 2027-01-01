import { CFG } from '../../../cfg.js'
import * as Sound from '../../../utils/sound.js'
import * as Body from './forest-fruit-body.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import { applyForestFilmGrainToCanvas } from './forest-parallax-grain.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'

//
// The apples of the left big forest tree: the tree starts bare and every
// watering of its roots grows one more apple in the crown (drawn from a
// picture), up to one on each of its hangs. A ripe one is what the hero
// knocks loose from the start branch; it falls, rests and is eaten.
//
// Any other fallen fruit vanishes after this.
// Its thud on the ground is heard FALL_HEAR px from the hero, quieter the
// farther it is (Sound.heard).
//
const FRUIT_GROUND_LINGER_SEC = 10
const FALL_HEAR = CFG.audio.hear.splash
//
// The cut edge of a bite (forest-fruit-body.js) shows the pale flesh, so wide (px of the picture).
//
const BITE_FLESH_W = 2
//
// Its stem and leaf stand on its top (all of the picture over its body) and bend: turned over, they lie
// along the ground beside it, no deeper in it than `deep` px; the stem's tip leans `stemX` of the
// apple's radius to its left. They are gone once their root is bitten off (`root` of the radius up from its middle).
// They are drawn over the apple, so that they show all the way round as it rolls; pressed to the ground on one side of it they go over to the
// other, up across it, while their root is no farther than `under` rad from its lowest point.
//
const LEAF = { root: 0.85, deep: 2, stemX: -0.35, tries: 7, under: 0.8 }
const FRUIT_GROUND_FADE_SEC = 0.9
//
// A knocked apple that has been bitten and then left alone, neither bitten nor rolled, for `after` s fades away over `fade` s.
// Down in the centipede's cave (`appleGround.keptFrom` on) it never does: the centipede comes back for it, however far it has run after whoever bit it.
//
const LEFT = { after: 14, fade: 3 }
//
// Two of them on the ground do not lie in one place: nearer to each other than `near` of their radii they are moved clear of each other, the one that came up giving way, two at
// rest by `pace` px/s. One that comes up slower than `soft` px/s stops there, or goes on with it, a faster one hands the other `gives` of its pace and keeps `keeps` of it. Nobody is
// ever kicked: kept apart by pushes, two in the dip down in the centipede's cave trembled against each other and the cave's end for as long as the hero was after them.
//
const APART = { near: 0.95, pace: 70, soft: 60, gives: 0.62, keeps: 0.38 }
//
// Bouncing no higher than this many of its radii over the ground it can be grasped there.
//
const GRASP_HIGH = 3.5
//
// A piece bitten out of it: pale flesh with a crust of its skin, PIECE.r px in radius, lumpy (its outline's radii, shares of that), the
// flesh reaching up to `crust` of the radius under the skin's edge; the skin is taken off the picture `off` of the apple's radius from its middle.
//
const PIECE = { r: 3.6, lumps: [1, 0.86, 0.98, 0.8, 0.94, 1.02, 0.84, 0.95], crust: 0.42, off: { x: 0.25, y: 0.1 }, seed: 0.37 }
const piecesByK = new WeakMap()
//
// A watering sprouts its apple this long after it. The apple swells from
// its stem over APPLE_GROW_SEC (from APPLE_GROW_FROM of its size, a little
// past it before it settles), fading in over the first APPLE_FADE_IN share
// of that, and turns from green to red over APPLE_RIPEN_SEC from
// APPLE_RIPEN_AFTER on; only a ripe apple can be knocked down. From
// APPLE_SEEN_AGE on it is big enough to be noticed: then it is the fresh one.
//
const APPLE_SPROUT_DELAY = 3
const APPLE_GROW_SEC = 2.4
const APPLE_GROW_FROM = 0.12
const APPLE_GROW_OVERSHOOT = 1.2
const APPLE_FADE_IN = 0.25
const APPLE_RIPEN_AFTER = 1.2
const APPLE_RIPEN_SEC = 3
const APPLE_SEEN_AGE = 0.7
const APPLE_RIPE_AGE = Math.max(APPLE_GROW_SEC, APPLE_RIPEN_AFTER + APPLE_RIPEN_SEC)
//
// The apple a branch landing shook but did not knock off swings on its
// stem: each landing kicks it (rad/s, the other way each time, ~0.15 rad
// out), a spring (1/s²) pulls it back and damping (1/s) calms it within a
// few swings; under APPLE_SWING_REST it hangs still.
//
const APPLE_SWING_KICK = 0.8
const APPLE_SWING_STIFFNESS = 30
const APPLE_SWING_DAMPING = 2.2
const APPLE_SWING_REST = 0.002
//
// A bird's pecks (forest-bird-apple.js): each swings the apple by `kick` rad/s and leaves a little nick in its skin, `size` px in half its length, `thin` of that
// across, aslant, its upper edge in the shade by `rim` px (a round pale one with a dark rim all round looked like an eye); `out` of
// the apple's radius from its middle, up or down by up to `stray` of it. It holds `holds` of them; from then on every one may
// bring it down, each the likelier by `falls`.
// A nick is not a bite: the apple still rolls.
//
const PECKED = { kick: 0.7, size: { least: 1.4, range: 1.1 }, thin: 0.5, rim: 0.6, out: { least: 0.5, range: 0.32 }, stray: 0.45, holds: 7, falls: 0.3 }
const RAD_TO_DEG = 180 / Math.PI
//
// The knocked apple's ground strip: this far from the trunk and from the
// branch trampoline's grass clearing.
//
const ANCHOR_DROP_LEFT_PAD = 16
const ANCHOR_DROP_RIGHT_PAD = 12
const FRUIT_FALL_GRAVITY = 1650
//
// Once down it is a body that rolls (forest-fruit-body.js), never farther than ROLL_ROOM px either way
// from where it came down, nor nearer than SHORE_ROOM px to the lake, STEM_ROOM px to the stem of the
// trampoline mushroom under the branch. Once the hero has rolled it (forest-apple-roll.js) it may go
// all the way between the lake and the end of the level's ground (levelInst.appleGround: its right end and
// the ground's top at an X, where it is trodden bare).
//
const ROLL_ROOM = 48
const SHORE_ROOM = 30
const STEM_ROOM = 24
//
// One knocked off the tree does not come to lie at the apple bug's burrow nor under that mushroom, where nobody can stand by it
// (levelInst.appleClear): it rolls on to the right at CLEAR_PACE px/s, out on the open ground.
//
const CLEAR_PACE = 62
const FRUIT_BOUNCE_RESTITUTION_FIRST = 0.36
const FRUIT_BOUNCE_RESTITUTION_SECOND = 0.2
const FRUIT_BOUNCE_MIN_VY = 95
const FRUIT_BOUNCE_MAX_COUNT = 2
const FRUIT_LAND_ROLL_SPEED = 46
//
// A bitten fruit's picture is baked anew after every bite under a name of
// its own on the live k (a serial: two apples bitten as far, or a meal
// broken off and another begun, once shared a name and one apple took the
// other's picture), and the bake it replaces is freed.
//
const bittenSerialByK = new WeakMap()
const rollScratch = { span: { x1: 0, x2: 0 } }
//
// How many apples have come since the game started: each new one winks at the
// hero once (halo.js), on whichever visit of the level it has grown.
//
let applesGrown = 0
let applesFallen = 0

/**
 * World X span on the ground kept clear for the knocked anchor apple (between
 * trunk and branch-trampoline pads). Matches the foliage pick gap.
 * @param {Object} cfg
 * @param {number} cfg.trunkX
 * @param {number} cfg.trunkHalf
 * @param {number} cfg.branchTrampX
 * @param {number} cfg.trampClearHalf
 * @returns {{ x1: number, x2: number }}
 */
export function forestAnchorFruitGroundClearSpan(cfg) {
  const { trunkX, trunkHalf, branchTrampX, trampClearHalf } = cfg
  return {
    x1: trunkX + trunkHalf + ANCHOR_DROP_LEFT_PAD,
    x2: branchTrampX - trampClearHalf - ANCHOR_DROP_RIGHT_PAD
  }
}

/**
 * The tree's apple crop: where apples grow and the picture they are drawn
 * from. The tree starts bare; apples come with waterForestTreeApples().
 * @param {Array<{x: number, y: number, r: number}>} hangs - Their bodies' centres (in the order they come) and radius
 * @param {{sprite: string, unripe: string, w: number, h: number, dx: number, dy: number}} picture - Its ripe and
 *   young sprites, size and top-left offset from the body's centre
 * @returns {Object} Crop inst (levelInst.treeApples)
 */
export function createForestTreeApples(hangs, picture) {
  return { hangs, picture, sprouts: [], fresh: null }
}

/**
 * The roots were watered: one more apple sprouts APPLE_SPROUT_DELAY later,
 * unless every hang already has an apple on it or on its way.
 * @param {Object} levelInst - Forest level inst (needs treeApples)
 */
export function waterForestTreeApples(levelInst) {
  const crop = levelInst.treeApples
  if (!crop || getForestTreeAppleCount(levelInst) >= crop.hangs.length) return
  crop.sprouts.push(APPLE_SPROUT_DELAY)
}

/**
 * Apples on the tree and on their way (saved level state).
 * @param {Object} levelInst - Forest level inst
 * @returns {number}
 */
export function getForestTreeAppleCount(levelInst) {
  const onTree = levelInst.treeFruitSpots?.filter(f => f.attached).length ?? 0
  return onTree + (levelInst.treeApples?.sprouts.length ?? 0)
}

/**
 * Hangs saved apples back on the tree, already ripe.
 * @param {Object} levelInst - Forest level inst (needs treeApples)
 * @param {number} count - How many
 */
export function restoreForestTreeApples(levelInst, count) {
  if (!levelInst.treeApples) return
  for (let i = 0; i < count; i++) sproutTreeApple(levelInst, APPLE_RIPE_AGE)
}

/**
 * True while a ripe apple hangs on the tree (one the branch can knock down).
 * @param {Object} levelInst - Forest level inst
 * @returns {boolean}
 */
export function hasForestRipeTreeApple(levelInst) {
  return levelInst.treeFruitSpots?.some(isRipeTreeApple) ?? false
}

/**
 * The apple that has come last, while it hangs on the tree (null: none has
 * since the level was entered — the saved ones hang there ripe —, or it is off).
 * @param {Object} levelInst - Forest level inst
 * @returns {{x: number, y: number, stage: number}|null} Its middle; how many have come with it since the game started
 */
export function freshForestTreeApple(levelInst) {
  const crop = levelInst.treeApples
  if (!crop?.fresh?.attached) return null
  return { x: crop.fresh.x, y: crop.fresh.y, r: crop.fresh.picture.w / 2, stage: crop.fresh.grown }
}

/**
 * That apple stirs as it winks (halo.js).
 * @param {Object} levelInst - Forest level inst
 * @param {{turn: number, wide: number, tall: number}} move - How, from now on: turned (radians) and its size's shares
 */
export function stirFreshApple(levelInst, move) {
  levelInst.treeApples.fresh.stir = move
}

/**
 * Draws that apple once more as it winks (halo.js).
 * @param {Object} levelInst - Forest level inst
 * @param {Object} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function onDrawFreshAppleLight(levelInst, paint) {
  const fresh = levelInst.treeApples?.fresh
  fresh?.attached && drawTreeApple(levelInst.k, fresh, paint.opacity, paint)
}

/**
 * True while an apple knocked off the branch is still falling or on the ground.
 * @param {Object} levelInst - Forest level inst
 * @returns {boolean}
 */
export function hasForestAnchorFruitDropInWorld(levelInst) {
  const spots = levelInst.treeFruitSpots
  if (!spots?.length) return false
  return spots.some(f => f.fromAnchorDrop && !f.removed)
}

/**
 * Knocks the oldest ripe apple off the tree (start-branch knock), wherever the ones before it lie.
 * @param {Object} levelInst - Forest level inst
 * @returns {boolean} True when an apple was knocked loose
 */
export function releaseForestAnchorFruit(levelInst) {
  const fruit = nextAnchorFruit(levelInst)
  if (!fruit) return false
  comeLoose(levelInst, fruit)
  return true
}

/**
 * The ripe apples that hang on the tree.
 * @param {Object} levelInst - Forest level inst
 * @returns {Array<Object>} Tree fruit spots
 */
export function ripeForestTreeApples(levelInst) {
  return levelInst.treeFruitSpots?.filter(isRipeTreeApple) ?? []
}

/**
 * Where the middle of an apple on the tree is now, swinging on its stem.
 * @param {Object} fruit - Tree fruit spot
 * @param {{x: number, y: number}} out - Written
 */
export function forestTreeAppleAt({ x, y, picture, swingAngle = 0 }, out) {
  out.x = x + Math.sin(swingAngle) * picture.dy
  out.y = y + (1 - Math.cos(swingAngle)) * picture.dy
}

/**
 * A bird pecks an apple on the tree: it swings, a dent is left in it, and pecked often enough it comes down like one the hero knocks off.
 * @param {Object} levelInst - Forest level inst
 * @param {Object} fruit - Tree fruit spot, on the tree
 * @param {number} side - The bird's side of it: -1 or 1
 */
export function peckForestTreeApple(levelInst, fruit, side) {
  const { kick, size, out, stray, holds, falls } = PECKED
  fruit.swingVel = (fruit.swingVel ?? 0) + kick * side
  fruit.swingAngle ??= 0
  const dent = { x: side * (out.least + Math.random() * out.range) * fruit.r, y: (Math.random() - 0.5) * 2 * stray * fruit.r, r: size.least + Math.random() * size.range, turn: Math.random() * Math.PI }
  fruit.dents = [...(fruit.dents ?? []), dent]
  Math.random() < (fruit.dents.length + 1 - holds) * falls && comeLoose(levelInst, fruit)
}

/**
 * A start-branch landing that does not knock the apple off yet: the apple
 * that falls next swings a little left and right on its stem and settles.
 * @param {Object} levelInst - Forest level inst
 */
export function swingForestAnchorFruit(levelInst) {
  const fruit = nextAnchorFruit(levelInst)
  if (!fruit) return
  fruit.swingDir = -(fruit.swingDir || -1)
  fruit.swingVel = (fruit.swingVel ?? 0) + APPLE_SWING_KICK * fruit.swingDir
  fruit.swingAngle ??= 0
}

/**
 * Where the knocked apples still in the world lie (falling or on the
 * ground), the first fallen first — saved level state.
 * @param {Object} levelInst - Forest level inst
 * @returns {Array<{x: number}>}
 */
export function getFallenAnchorFruits(levelInst) {
  return (levelInst.treeFruitSpots ?? [])
    .filter(f => f.fromAnchorDrop && !f.removed && !f.carried && !isForestFruitFading(f))
    .sort((a, b) => a.fallen - b.fallen)
    .map(({ x }) => ({ x }))
}

/**
 * Puts a saved knocked apple back on the ground at x, already settled.
 * @param {Object} levelInst - Forest level inst
 * @param {number} x - Ground X of the apple
 * @param {number} floorY - Ground surface Y
 */
export function restoreFallenAnchorFruit(levelInst, x, floorY) {
  const crop = levelInst.treeApples
  if (!crop) return
  const r = crop.hangs[0].r
  levelInst.treeFruitSpots.push({
    fromAnchorDrop: true,
    fallen: ++applesFallen,
    attached: false,
    x,
    y: floorY - r + Body.SINK,
    r,
    vy: 0,
    vx: 0,
    rollDir: pickFruitLandRollDir(x, floorY),
    picture: crop.picture,
    airborne: false,
    settled: true,
    isRolledFar: true,
    _restFloorY: floorY
  })
}

/**
 * Grows the tree's apples and steps falling fruit physics.
 * @param {Object} levelInst - Forest level inst
 * @param {number} dt - Frame delta
 * @param {function(number): number} groundAt - Ground surface Y at a world X
 */
export function tickForestTreeFruits(levelInst, dt, groundAt) {
  growTreeApples(levelInst, dt)
  const spots = levelInst.treeFruitSpots
  if (!spots?.length) return
  const now = levelInst.k?.time?.() ?? 0
  let prune = false
  const left = []
  spots.forEach(fruit => {
    if (fruit.removed) return
    if (fruit.attached || fruit.carried) return
    if (!fruit.settled) {
      stepFallingFruit(fruit, dt, groundAt(fruit.x), levelInst)
      return
    }
    rollFruit(fruit, dt, levelInst)
    fruit.settledAt == null && (fruit.settledAt = now)
    //
    // The knocked apple waits on the ground until it is eaten, or bitten and left (see LEFT).
    //
    if (fruit.fromAnchorDrop) {
      tickLeft(fruit, dt, fruit.x > (levelInst.appleGround?.keptFrom ?? Infinity))
      fruit.leftFor >= LEFT.after + LEFT.fade && left.push(fruit)
      return
    }
    const linger = now - fruit.settledAt
    if (!fruit.fadeOutStarted && linger >= FRUIT_GROUND_LINGER_SEC) {
      fruit.fadeOutStarted = true
      fruit.fadeOutT = 0
    }
    if (fruit.fadeOutStarted) {
      fruit.fadeOutT = (fruit.fadeOutT ?? 0) + dt
      fruit.fadeOutT >= FRUIT_GROUND_FADE_SEC && (fruit.removed = true, prune = true)
    }
  })
  keepApart(spots, dt, levelInst)
  prune && (levelInst.treeFruitSpots = spots.filter(f => !f.removed))
  left.forEach(fruit => finishForestFruit(levelInst, fruit))
}

/**
 * The apple that lies or rolls on the ground past a place: of several the one nearest to it, one that has been bitten before the others.
 * @param {Object} levelInst - Forest level inst
 * @param {number} fromX - World X it is right of
 * @returns {Object|null} Tree fruit spot, null when none does
 */
export function forestFruitOnGround(levelInst, fromX) {
  let best = null
  levelInst.treeFruitSpots?.forEach(f => {
    if (f.attached || f.removed || f.carried || !f.settled || f.x <= fromX || isForestFruitFading(f)) return
    const isBitten = Boolean(f.biteVersion)
    const isBetter = !best || (isBitten === Boolean(best.biteVersion) ? f.x < best.x : isBitten)
    isBetter && (best = f)
  })
  return best
}

/**
 * Bitten and left alone for long, it is fading away: nobody goes for it any more (see LEFT).
 * @param {Object} fruit - Tree fruit spot
 * @returns {boolean}
 */
export function isForestFruitFading({ leftFor = 0 }) {
  return leftFor >= LEFT.after
}

/**
 * The apple that is down on the ground, be it still bouncing and rolling; of several the last fallen.
 * @param {Object} levelInst - Forest level inst
 * @returns {Object|null} Tree fruit spot, null when none is
 */
export function forestFruitDown(levelInst) {
  let last = null
  levelInst.treeFruitSpots?.forEach(f => {
    if (f.attached || f.removed || f.carried || f._restFloorY == null || isForestFruitFading(f)) return
    if (!last || (f.fallen ?? 0) > (last.fallen ?? 0)) last = f
  })
  return last
}

/**
 * The apple has been eaten up: it and its picture are gone.
 * @param {Object} levelInst - Forest level inst
 * @param {Object} fruit - Tree fruit spot
 */
export function finishForestFruit(levelInst, fruit) {
  forgetForestFruitBites(levelInst.k, fruit)
  removeForestCarriedFruit(levelInst, fruit)
}

/**
 * The hero rolls it: from now on it may roll far from where it came down.
 * @param {Object} fruit - Tree fruit spot (on the ground)
 */
export function letForestFruitRollFar(fruit) {
  fruit.isRolledFar = true
}

/**
 * Where a fruit may be rolled by the hero: from the lake's shore to the end of the ground.
 * @param {Object} levelInst - Forest level inst
 * @param {{x1: number, x2: number}} span - Written: where its middle may be
 */
export function forestFruitRollSpan(levelInst, span) {
  span.x1 = (levelInst?.lakeX2 ?? -Infinity) + SHORE_ROOM
  span.x2 = levelInst?.appleGround?.x2 ?? Infinity
}

/**
 * Whether an apple is down on the ground: lying, rolling, or in its last low bounces there.
 * @param {Object} fruit - Tree fruit spot
 * @returns {boolean}
 */
export function isForestFruitOnGround(fruit) {
  if (!isDown(fruit)) return false
  return !fruit.airborne || (fruit._restFloorY != null && fruit._restFloorY - fruit.y < fruit.r * GRASP_HIGH)
}

/**
 * A creature picks a fallen fruit up: the fruit layer stops drawing it and
 * its physics stop until it is dropped or taken away for good.
 * @param {Object} fruit - Tree fruit spot (fallen)
 */
export function carryForestFruit(fruit) {
  fruit.carried = true
  Body.halt(fruit)
}

/**
 * A carried fruit is dropped from a point: it falls straight down and rests
 * on the ground again (no bounce).
 * @param {Object} fruit - Carried tree fruit spot
 * @param {number} x - World X it drops from
 * @param {number} y - World Y of its centre when dropped
 */
export function dropForestCarriedFruit(fruit, x, y) {
  Object.assign(fruit, {
    carried: false,
    settled: false,
    airborne: true,
    x,
    y,
    vx: 0,
    vy: 0,
    bounceCount: FRUIT_BOUNCE_MAX_COUNT,
    _restFloorY: null,
    landX: null,
    settledAt: null
  })
}

/**
 * A fruit is taken away for good (it leaves the level's fruit list
 * on the next tick).
 * @param {Object} levelInst - Forest level inst
 * @param {Object} fruit - Tree fruit spot
 */
export function removeForestCarriedFruit(levelInst, fruit) {
  fruit.removed = true
  levelInst.treeFruitSpots = levelInst.treeFruitSpots.filter(f => !f.removed)
}

/**
 * Frees the bitten picture a fruit is drawn with (the fruit is gone: eaten
 * up), so no eaten apple keeps a texture on the GPU.
 * @param {Object} k - Kaplay instance
 * @param {Object} fruit - Tree fruit spot
 */
export function forgetForestFruitBites(k, fruit) {
  fruit._bitten?.k === k && unloadSprite(k, fruit._bitten.sprite)
  fruit._bitten = null
}

/**
 * Draws a fallen fruit (bites and all, turned as it is) with its body's centre at a point,
 * for a creature carrying it.
 * @param {Object} k - Kaplay instance
 * @param {Object} fruit - Tree fruit spot with a picture
 * @param {number} x - World X of its body's centre
 * @param {number} y - World Y of its body's centre
 * @param {Object} [look] - How the carrier shows it
 * @param {number} [look.zoom=1] - Size factor round its centre
 * @param {number} [look.turned=0] - Turned with the carrier (radians), over its own turn
 * @param {number} [look.opacity=1] - Opacity
 * @param {Object} [look.color] - Tint (Kaplay color), none by default
 * @param {number} [look.groundY] - World Y its leaf does not hang under (its own lowest by default)
 */
export function drawForestFruitAt(k, fruit, x, y, { zoom = 1, turned = 0, opacity = 1, color = null, groundY = y + fruit.r * zoom } = {}) {
  const pic = fruit.picture
  if (!pic) return
  const { r } = fruit
  const angle = (fruit.angle ?? 0) + turned
  const sprite = bittenPicture(k, fruit)
  const paint = color ? { opacity, color } : { opacity }
  const share = (-r - pic.dy) / pic.h
  drawPiece(k, sprite, { x, y, turn: angle, zoom, pic, from: share, share: 1 - share, top: -r, paint })
  if (!Body.has(fruit, 0, -r * LEAF.root)) return
  const footX = x + Math.sin(angle) * r * zoom
  const footY = y - Math.cos(angle) * r * zoom
  const turn = leafAngle(pic, r, angle, (groundY - footY) / zoom)
  drawPiece(k, sprite, { x: footX, y: footY, turn, zoom, pic, from: 0, share, top: pic.dy + r, paint })
}

/**
 * The picture of a piece bitten out of an apple, for whoever chews it (baked once per live k).
 * @param {Object} k - Kaplay inst
 * @param {{canvas: HTMLCanvasElement, sprite: string, w: number, dx: number, dy: number}} picture - The apple's
 * @returns {{sprite: string, size: number}} Its sprite and how wide and high it is (world px)
 */
export function forestFruitPiece(k, picture) {
  if (piecesByK.has(k)) return piecesByK.get(k)
  const scale = picture.canvas.width / picture.w
  const canvas = paintPiece(picture, scale)
  const piece = { sprite: `${picture.sprite}-piece`, size: canvas.width / scale }
  k.loadSprite(piece.sprite, canvas)
  piecesByK.set(k, piece)
  return piece
}

/**
 * Registers the draw layers for tree fruits: the ones on the tree and falling, and the ones that have come down.
 * @param {Object} k - Kaplay inst
 * @param {Object} levelInst - Forest level inst (needs treeFruitSpots)
 * @param {number} z - Draw layer of the first
 * @param {number} groundZ - Of the others: with the animals that go about the ground
 * @returns {Array<Object>} The layers' game objects
 */
export function mountForestTreeFruitLayers(k, levelInst, z, groundZ) {
  return [
    k.add([k.z(z), { draw: () => drawForestTreeFruits(levelInst, false) }]),
    k.add([k.z(groundZ), { draw: () => drawForestTreeFruits(levelInst, true) }])
  ]
}

//
// Draws the fruits that show, of those that have come down to the ground or of the others.
//
function drawForestTreeFruits(inst, areDown) {
  const spots = inst.treeFruitSpots
  if (!spots?.length) return
  const k = inst.k
  const camX = k.getCamPos().x
  const camScale = k.getCamScale()
  const zoom = (typeof camScale === 'object' ? camScale.x : camScale) || 1
  const half = k.width() / (2 * zoom) + 48
  const minX = camX - half
  const maxX = camX + half
  for (let i = 0; i < spots.length; i++) {
    const fruit = spots[i]
    if (fruit.removed || fruit.carried || isDown(fruit) !== areDown) continue
    if (fruit.x < minX || fruit.x > maxX) continue
    let op = 1
    isForestFruitFading(fruit) && (op *= Math.max(0, 1 - (fruit.leftFor - LEFT.after) / LEFT.fade))
    fruit.fadeOutStarted && (op *= Math.max(0, 1 - (fruit.fadeOutT ?? 0) / FRUIT_GROUND_FADE_SEC))
    if (op <= 0.02) continue
    drawFruitPicture(k, fruit, op)
  }
}

//
// Whether it has touched the ground.
//
function isDown({ attached, settled, bounceCount = 0 }) {
  return !attached && (Boolean(settled) || bounceCount > 0)
}
//
// A fruit drawn from its picture: its body's centre on the fruit, at its
// full size once off the tree; eating it only cuts bites out of it.
//
function drawFruitPicture(k, fruit, op) {
  if (fruit.attached) return drawTreeApple(k, fruit, op)
  drawForestFruitAt(k, fruit, fruit.x, fruit.y, { opacity: op, groundY: (fruit._restFloorY ?? Infinity) + LEAF.deep })
}
//
// One of its picture's two parts, `share` of its height from `from` on, `top` px under the point it
// is turned round.
//
function drawPiece(k, sprite, { x, y, turn, zoom, pic, from, share, top, paint }) {
  const height = pic.h * share
  k.drawSprite({
    sprite,
    quad: k.quad(0, from, 1, share),
    pos: k.vec2(x, y),
    anchor: k.vec2(-2 * pic.dx / pic.w - 1, -2 * top / height - 1),
    angle: turn * RAD_TO_DEG,
    width: pic.w * zoom,
    height: height * zoom,
    ...paint
  })
}
//
// How its leaf is turned: with the apple, but bent back as far as the ground, `room` px under its foot,
// lets it (see LEAF); near the apple's lowest point on its way from one side to the other.
//
function leafAngle(pic, r, angle, room) {
  const turned = Math.atan2(Math.sin(angle), Math.cos(angle))
  const past = Math.PI - Math.abs(turned)
  if (past >= LEAF.under) return bentBack(pic, r, turned, room)
  const edge = Math.PI - LEAF.under
  const right = bentBack(pic, r, edge, room)
  if (right === edge) return turned
  const gone = 0.5 - Math.sign(turned) * past / LEAF.under / 2
  return right + (bentBack(pic, r, -edge, room) - right) * gone * gone * (3 - 2 * gone)
}
//
// As far of the way round as it does not go into the ground.
//
function bentBack({ w, dx, dy }, r, turned, room) {
  const up = dy + r
  const fits = a => Math.max((dx + w) * Math.sin(a) + up * Math.cos(a), LEAF.stemX * r * Math.sin(a) + up * Math.cos(a)) <= room
  if (fits(turned)) return turned
  let free = 0
  let bad = 1
  for (let i = 0; i < LEAF.tries; i++) {
    const at = (free + bad) / 2
    fits(turned * at) ? (free = at) : (bad = at)
  }
  return turned * free
}
//
// An apple on the tree swells from its stem (the picture's top stays put)
// and its green copy gives way to the red one as it ripens. `paint`: their
// colour, shader and blend as it winks.
//
function drawTreeApple(k, fruit, op, paint = null) {
  const pic = fruit.picture
  const age = fruit.age
  const s = appleGrowScale(age) * (fruit.stir?.tall ?? 1)
  const fade = op * Math.min(1, age / (APPLE_GROW_SEC * APPLE_FADE_IN))
  const ripe = clamp01((age - APPLE_RIPEN_AFTER) / APPLE_RIPEN_SEC)
  const width = pic.w * s
  const height = pic.h * s
  const swing = (fruit.swingAngle ?? 0) + (fruit.stir?.turn ?? 0)
  const sprite = bittenPicture(k, fruit)
  if (swing === 0) {
    const pos = k.vec2(fruit.x + pic.dx * s, fruit.y + pic.dy)
    ripe < 1 && k.drawSprite({ sprite: pic.unripe, pos, width, height, ...paint, opacity: fade })
    ripe > 0 && k.drawSprite({ sprite, pos, width, height, ...paint, opacity: fade * ripe })
    return
  }
  //
  // Swinging: turned round its stem, the top of the picture over the apple.
  //
  const pos = k.vec2(fruit.x, fruit.y + pic.dy)
  const anchor = k.vec2(-2 * pic.dx / pic.w - 1, -1)
  const angle = swing * RAD_TO_DEG
  ripe < 1 && k.drawSprite({ sprite: pic.unripe, pos, anchor, angle, width, height, ...paint, opacity: fade })
  ripe > 0 && k.drawSprite({ sprite, pos, anchor, angle, width, height, ...paint, opacity: fade * ripe })
}
//
// Size share of a growing apple: an ease-out that goes a little past full
// size and settles back.
//
function appleGrowScale(age) {
  const u = clamp01(age / APPLE_GROW_SEC) - 1
  const ease = 1 + (APPLE_GROW_OVERSHOOT + 1) * u * u * u + APPLE_GROW_OVERSHOOT * u * u
  return APPLE_GROW_FROM + (1 - APPLE_GROW_FROM) * ease
}
//
// Sprouts due apples and ages the ones on the tree.
//
function growTreeApples(levelInst, dt) {
  const crop = levelInst.treeApples
  if (!crop) return
  const { sprouts } = crop
  let left = 0
  for (const due of sprouts) {
    const t = due - dt
    t > 0 ? (sprouts[left++] = t) : sproutTreeApple(levelInst, 0)
  }
  sprouts.length = left
  levelInst.treeFruitSpots.forEach(f => f.attached && f.age < APPLE_RIPE_AGE && ageApple(crop, f, dt))
  levelInst.treeFruitSpots.forEach(f => f.attached && f.swingVel != null && stepAppleSwing(f, dt))
}
//
// An apple grows older; once it can be seen it is the crop's fresh one.
//
function ageApple(crop, fruit, dt) {
  fruit.age = Math.min(APPLE_RIPE_AGE, fruit.age + dt)
  if (fruit.grown || fruit.age < APPLE_SEEN_AGE) return
  crop.fresh = fruit
  fruit.grown = ++applesGrown
}
//
// A swinging apple is a damped pendulum round its stem; once it has all
// but stopped it hangs still again.
//
function stepAppleSwing(fruit, dt) {
  const accel = -APPLE_SWING_STIFFNESS * fruit.swingAngle - APPLE_SWING_DAMPING * fruit.swingVel
  fruit.swingVel += accel * dt
  fruit.swingAngle += fruit.swingVel * dt
  if (Math.abs(fruit.swingAngle) > APPLE_SWING_REST || Math.abs(fruit.swingVel) > APPLE_SWING_REST) return
  fruit.swingAngle = 0
  fruit.swingVel = null
}
//
// The ripe apple the start branch knocks off next (the oldest one).
//
function nextAnchorFruit(levelInst) {
  return levelInst.treeFruitSpots?.find(isRipeTreeApple) ?? null
}
//
// Off the tree, from where it has swung to.
//
function comeLoose(levelInst, fruit) {
  forestTreeAppleAt(fruit, fruit)
  fruit.angle = fruit.swingAngle ?? 0
  fruit.attached = false
  fruit.fromAnchorDrop = true
  fruit.fallen = ++applesFallen
  fruit.vy = 0
  fruit.vx = 0
  fruit.rollDir = hasToClear(levelInst, fruit) ? 1 : pickFruitLandRollDir(fruit.x, fruit.y)
}
//
// A new apple on the first free hang, already this old.
//
function sproutTreeApple(levelInst, age) {
  const { hangs, picture } = levelInst.treeApples
  const spots = levelInst.treeFruitSpots
  const slot = hangs.findIndex((_, i) => !spots.some(f => f.attached && f.slot === i))
  if (slot < 0) return
  const { x, y, r } = hangs[slot]
  spots.push({ attached: true, slot, x, y, r, picture, age })
}
function isRipeTreeApple(fruit) {
  return fruit.attached && fruit.age >= APPLE_RIPE_AGE
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}
//
// The fruit's picture with its bites cut out and the dents birds have pecked in it, re-baked only when a new one
// is made (a handful of times per apple). Each has a texture of its own: room given back on a page of many is never
// filled again, so the bites took a new page of 4 MB every few minutes.
//
function bittenPicture(k, fruit) {
  const { biteVersion = 0, biteLines = [], biteMarks = [], dents = [] } = fruit
  const version = biteVersion + dents.length
  if (!version) return fruit.picture.sprite
  if (fruit._bitten?.k === k && fruit._bitten.version === version) return fruit._bitten.sprite
  const src = fruit.picture.canvas
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0)
  const scale = src.width / fruit.picture.w
  const cx = -fruit.picture.dx * scale
  const cy = -fruit.picture.dy * scale
  dents.forEach(dent => paintDent(ctx, cx + dent.x * scale, cy + dent.y * scale, dent.r * scale, dent.turn, PECKED.rim * scale))
  biteLines.forEach(line => cutPastLine(ctx, cx, cy, line, line.at * scale))
  biteMarks.forEach(mark => cutBite(ctx, cx + mark.x * scale, cy + mark.y * scale, mark.r * scale))
  const serial = (bittenSerialByK.get(k) ?? 0) + 1
  bittenSerialByK.set(k, serial)
  const sprite = `${fruit.picture.sprite}-bitten-${serial}`
  forgetForestFruitBites(k, fruit)
  k.loadSprite(sprite, canvas, { singular: true })
  BakeCache.freeCanvas(canvas)
  fruit._bitten = { k, version, sprite }
  return sprite
}
//
// Everything of the picture past a line across it: `at` px from its body's middle along the line's way.
//
function cutPastLine(ctx, cx, cy, { x, y }, at) {
  const far = ctx.canvas.width + ctx.canvas.height
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(Math.atan2(y, x))
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillRect(at, -far, far, far * 2)
  ctx.restore()
}
//
// One round bite cut out of the picture, the pale flesh showing along its
// edge on what is left.
//
function cutBite(ctx, x, y, r) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-atop'
  const flesh = forestRgb(FOREST_PAL.forestTreeFruit.light)
  ctx.strokeStyle = `rgb(${flesh.r}, ${flesh.g}, ${flesh.b})`
  ctx.lineWidth = BITE_FLESH_W * 2
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}
//
// A nick pecked in the skin: the flesh, its upper edge in the apple's shade.
//
function paintDent(ctx, x, y, r, turn, rim) {
  const { dent, dentRim } = FOREST_PAL.forestTreeFruit
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ;[[dentRim, y - rim], [dent, y]].forEach(([color, top]) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, top, r, r * PECKED.thin, turn, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.restore()
}
//
// A lump of flesh, the skin along its upper edge.
//
function paintPiece({ canvas: src, w, dx, dy }, scale) {
  const r = PIECE.r * scale
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.ceil(r * 2) + 2
  const middle = canvas.width / 2
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const flesh = forestRgb(FOREST_PAL.forestTreeFruit.light)
  ctx.beginPath()
  PIECE.lumps.forEach((lump, i) => {
    const turn = i / PIECE.lumps.length * Math.PI * 2
    ctx.lineTo(middle + Math.cos(turn) * r * lump, middle + Math.sin(turn) * r * lump)
  })
  ctx.closePath()
  ctx.clip()
  const { off } = PIECE
  const apple = w / 2 * scale
  ctx.drawImage(src, middle + dx * scale + off.x * apple, middle + dy * scale + off.y * apple)
  ctx.fillStyle = `rgb(${flesh.r}, ${flesh.g}, ${flesh.b})`
  ctx.beginPath()
  ctx.arc(middle, middle + r * PIECE.crust, r, 0, Math.PI * 2)
  ctx.fill()
  applyForestFilmGrainToCanvas(canvas, PIECE.seed)
  return canvas
}
//
// None of them lies in another (see APART).
//
function keepApart(spots, dt, levelInst) {
  for (let i = 0; i < spots.length; i++) {
    if (!isLying(spots[i])) continue
    for (let j = i + 1; j < spots.length; j++) isLying(spots[j]) && partTwo(spots[i], spots[j], dt, levelInst)
  }
}
function partTwo(one, other, dt, levelInst) {
  const [left, right] = one.x < other.x ? [one, other] : [other, one]
  const deep = (left.r + right.r) * APART.near - (right.x - left.x)
  if (deep <= 0) return
  const wasAtRest = !Body.isRolling(left) && !Body.isRolling(right)
  const isLeftMoving = Math.abs(Body.pace(left)) > Math.abs(Body.pace(right))
  meet(left, right)
  const way = wasAtRest ? Math.min(deep, APART.pace * dt) : deep
  const { x2 } = rollSpanOf(right, levelInst)
  const { x1 } = rollSpanOf(left, levelInst)
  const roomRight = Math.max(0, x2 - right.x)
  const roomLeft = Math.max(0, left.x - x1)
  const toRight = Math.min(roomRight, Math.max(way - roomLeft, wasAtRest ? way / 2 : isLeftMoving ? 0 : way))
  Body.shift(right, toRight, groundOf(right, levelInst))
  Body.shift(left, -Math.min(roomLeft, way - toRight), groundOf(left, levelInst))
}
//
// One coming up to the other: softly, and it stops by that if it lies still, or goes on with it; else it hands its pace on.
//
function meet(left, right) {
  const [a, b] = [Body.pace(left), Body.pace(right)]
  const closing = a - b
  const mean = (a + b) / 2
  if (closing <= 0) return
  if (closing < APART.soft) {
    if (!Body.isRolling(right)) return Body.halt(left)
    if (!Body.isRolling(left)) return Body.halt(right)
    Body.push(left, mean)
    Body.push(right, mean)
    return
  }
  const { gives, keeps } = APART
  const after = closing / 2 * (gives - keeps)
  Body.push(left, mean - after)
  Body.push(right, mean + after)
}
function isLying({ settled, attached, removed, carried }) {
  return Boolean(settled) && !attached && !removed && !carried
}
//
// How long a bitten apple has been left alone (see LEFT); once it fades nobody can touch it any more.
//
function tickLeft(fruit, dt, isKept) {
  const version = fruit.biteVersion ?? 0
  const isLeft = !isKept && version > 0 && version === fruit.leftVersion && !Body.isRolling(fruit)
  fruit.leftVersion = version
  fruit.leftFor = isLeft || isForestFruitFading(fruit) ? (fruit.leftFor ?? 0) + dt : 0
}
function stepFallingFruit(fruit, dt, floorY, levelInst) {
  const restY = floorY - fruit.r + Body.SINK
  fruit.vx = fruit.vx ?? 0
  if (fruit.airborne == null) fruit.airborne = true
  if (fruit.airborne) {
    fruit.vy = (fruit.vy ?? 0) + FRUIT_FALL_GRAVITY * dt
    fruit.y += fruit.vy * dt
    fruit.x += fruit.vx * dt
    fruit.angle = (fruit.angle ?? 0) + fruit.vx / fruit.r * dt
    if (fruit.y >= restY && fruit.vy >= 0) {
      fruit.y = restY
      fruit._restFloorY = restY + fruit.r - Body.SINK
      fruit.fromAnchorDrop && !fruit._anchorFallSoundPlayed &&
        levelInst?.sound &&
        (fruit._anchorFallSoundPlayed = true, Sound.playForestAppleSoftFall(levelInst.sound, Sound.heard(levelInst.sound, fruit.x, fruit.y, FALL_HEAR), fruit.x))
      const nextVy = applyFruitGroundImpact(fruit, fruit.vy)
      fruit.vy = nextVy
      fruit.airborne = nextVy !== 0
    }
    return
  }
  fruit._restFloorY == null && (fruit._restFloorY = restY + fruit.r - Body.SINK)
  fruit.vy = 0
  fruit.vx && Body.push(fruit, fruit.vx)
  fruit.vx = 0
  hasToClear(levelInst, fruit) && rollClear(fruit)
  rollFruit(fruit, dt, levelInst)
  if (Body.isRolling(fruit)) return
  fruit.settled = true
}
//
// Whether it is where a fallen one is not to stay.
//
function hasToClear({ appleClear }, { x, fromAnchorDrop }) {
  return Boolean(appleClear && fromAnchorDrop) && x > appleClear.x1 && x < appleClear.x2
}
function rollClear(fruit) {
  fruit.isRolledFar = true
  Body.pace(fruit) < CLEAR_PACE && Body.push(fruit, CLEAR_PACE)
}
//
// Rolling on the ground, within its room there (see ROLL_ROOM).
//
function rollFruit(fruit, dt, levelInst) {
  const span = rollSpanOf(fruit, levelInst)
  if (!fruit.isRolledFar) return Body.roll(fruit, dt, span)
  const { at, slopeAt, bare } = levelInst?.appleGround ?? {}
  Body.roll(fruit, dt, span, at, bare, slopeAt)
}
function rollSpanOf(fruit, levelInst) {
  fruit.landX ??= fruit.x
  const { span } = rollScratch
  if (fruit.isRolledFar) {
    forestFruitRollSpan(levelInst, span)
    return span
  }
  span.x1 = Math.max(fruit.landX - ROLL_ROOM, (levelInst?.lakeX2 ?? -Infinity) + SHORE_ROOM)
  span.x2 = Math.max(fruit.landX, Math.min(fruit.landX + ROLL_ROOM, (levelInst?.branchTrampState?.x ?? Infinity) - STEM_ROOM))
  return span
}
function groundOf({ isRolledFar }, levelInst) {
  return isRolledFar ? levelInst?.appleGround?.at : undefined
}

function applyFruitGroundImpact(fruit, impactVy) {
  const bounceN = fruit.bounceCount ?? 0
  if (impactVy >= FRUIT_BOUNCE_MIN_VY && bounceN < FRUIT_BOUNCE_MAX_COUNT) {
    const rest = bounceN === 0 ? FRUIT_BOUNCE_RESTITUTION_FIRST : FRUIT_BOUNCE_RESTITUTION_SECOND
    if (bounceN === 0) {
      const roll = (fruit.rollDir ?? 1) * FRUIT_LAND_ROLL_SPEED * Math.min(1.15, impactVy / 420)
      fruit.vx = (fruit.vx ?? 0) + roll
    }
    fruit.bounceCount = bounceN + 1
    return -impactVy * rest
  }
  if (bounceN === 0 && Math.abs(fruit.vx ?? 0) < 8) {
    fruit.vx = (fruit.vx ?? 0) + (fruit.rollDir ?? 1) * FRUIT_LAND_ROLL_SPEED * 0.45
  }
  return 0
}

function pickFruitLandRollDir(x, y) {
  const h = mulberry32((Math.round(x * 2.7) ^ Math.round(y * 4.1)) >>> 0)()
  return h < 0.42 ? -1 : 1
}

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6D2B79F5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
