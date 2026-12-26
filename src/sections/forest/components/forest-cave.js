import { CFG } from '../../../cfg.js'
import * as Hero from '../../../components/hero.js'
import * as AntPlace from '../utils/forest-ant-place.js'
import * as CavePicture from '../utils/forest-cave-picture.js'
import * as PlantSway from '../utils/forest-plant-sway.js'
import { drawStaticDecorSprite, ensureStaticDecorSprite, staticBakeHolder } from '../utils/forest-static-bake.js'
//
// The open cave at the forest's right end: its picture
// (forest-cave-picture.js: the shape is there), the bodies of its floor, its
// roof and its walls, and the ground under the hero's feet in it. The roof is
// a row of slabs as deep as the painted one: the mossy lip on the left, the
// big rock on the right, which stands up over the ground to the sky as well. The
// level goes on ROOM px past the point the cave is laid from (originX).
//
const ROOM = CFG.visual.forest.caveRoom
const EDGE_MARGIN = CFG.visual.forest.sideMargin + ROOM
const FLOOR_H = 16
const ROOF = [
  { x1: -386, x2: -338, y2: 50 },
  { x1: -338, x2: -298, y2: 39 },
  { x1: -298, x2: -260, y2: 31 },
  { x1: -260, x2: CavePicture.MOUTH.x1, y2: 22 }
]
const ROCK = [
  { x1: CavePicture.MOUTH.x2 + 4, x2: -56, y2: 22 },
  { x1: -56, x2: 24, y2: 30 },
  { x1: 24, x2: 62, y2: 45 },
  { x1: 62, x2: 90, y2: 72 },
  { x1: 90, x2: ROOM, y2: 95 }
]
const ROOF_TOP = 3
const ROCK_TOP = -900
const ROCK_OVER = 7
const WALL = { x1: -386, x2: -364, y1: 50 }
const FAR_WALL = { x1: 102, y1: 95 }
//
// The mushroom stands under the lip: nobody falls on it through the mouth,
// and there is room over its cap to jump on it.
//
const TRAMP_X = -296
const BAKE_ID = 'forest-cave'
const BAKE_KEY = 'v12'
const LAYERS = {
  back: { paint: CavePicture.paint, seed: 0.71 },
  plants: { paint: CavePicture.paintPlants, seed: 0.63, up: 78 },
  front: { paint: CavePicture.paintFront, seed: 0.57, up: 34 },
  low: { paint: CavePicture.paintLow, seed: 0.49, up: 50 }
}
//
// The big rock over the ground, for the ants: its edge, from its foot over its top, from
// the level's edge and the ground's line ([x, y]).
//
const ROCK_EDGE = [[-54, -9], [-84, -48], [-80, -78], [-74, -98], [-82, -125], [-79, -145], [-66, -157], [20, -159]]
const ROCK_ANTS = { n: 6, step: 9, half: 1 }
//
// Where birds sit on it, from the same corner: in the bushes on its top, on its ledge.
//
const ROCK_PERCHES = [[-56, -166], [-26, -172], [2, -168], [-62, -93], [-22, -90]]
const EDGE_OVER = ROOM + 24
const VIEW_SPAN = { x1: -396, x2: 116 }
const HERO_VIEW_SIDE = 0.06
const FLOOR_DOWN = 16
const VIEW_PAD = 80
//
// The hero brushing past its plants: how far he reaches (px), the speed he
// bends them with all his strength at (px/s), and how many times harder than
// the forest's grass he does it: there are few of them, each one is seen.
//
const BRUSH_REACH = 20
const BRUSH_FULL_SPEED = 300
const BRUSH_PUSH = 3.8
//
// The hero counts as under the ground once his feet are FEET_IN px under its
// line and he is within the hollow; a body fallen SUNK px through the floor
// at over SUNK_SPEED px/s is put back on it.
//
const FEET_IN = 20
const HERO_FEET_DY = 38
const SUNK = 2
const SUNK_SPEED = 80

/**
 * Creates the cave: bakes its picture (once per live k) and lays its bodies.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.floorY - Its ground line's Y
 * @returns {Object} Cave inst
 */
export function create(cfg) {
  const { k, worldW, floorY } = cfg
  const edgeX = worldW - EDGE_MARGIN
  const inst = {
    k,
    edgeX,
    floorY,
    bottomY: floorY + CavePicture.DEPTH,
    back: null,
    front: null,
    sway: PlantSway.create(k),
    plants: null,
    low: null,
    brush: [{ x: 0, reach: 0, vx: 0, share: 0 }],
    isFalling: false
  }
  bake(inst)
  addBody(inst, WALL.x1, CavePicture.DEPTH, ROOM - WALL.x1, FLOOR_H)
  addBody(inst, WALL.x1, WALL.y1, WALL.x2 - WALL.x1, CavePicture.DEPTH - WALL.y1)
  addBody(inst, FAR_WALL.x1, FAR_WALL.y1, ROOM - FAR_WALL.x1, CavePicture.DEPTH - FAR_WALL.y1)
  ROOF.forEach(({ x1, x2, y2 }) => addBody(inst, x1, ROOF_TOP, x2 - x1, y2 - ROOF_TOP))
  ROCK.forEach(({ x1, x2, y2 }) => addBody(inst, x1, ROCK_TOP, x2 - x1, y2 - ROCK_TOP))
  return inst
}

/**
 * The point the cave is laid from, on the ground's line.
 * @param {number} worldW - The level's width
 * @returns {number} World X
 */
export function originX(worldW) {
  return worldW - EDGE_MARGIN
}

/**
 * Where the ground ends at the cave's mouth.
 * @param {number} worldW - The level's width
 * @returns {number} World X
 */
export function mouthLeftX(worldW) {
  return worldW - EDGE_MARGIN + CavePicture.MOUTH.x1
}

/**
 * The same of a made cave.
 * @param {Object} inst - Cave inst
 * @returns {number} World X
 */
export function mouthX(inst) {
  return inst.edgeX + CavePicture.MOUTH.x1
}

/**
 * World X where the rock over the cave's right side begins.
 * @param {number} worldW - The level's width
 * @returns {number}
 */
export function rockX(worldW) {
  return worldW - EDGE_MARGIN + CavePicture.MOUTH.x2 - ROCK_OVER
}

/**
 * What of it the forest's ants crawl over: the edge of the big rock over the ground.
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @param {number} z - The rock's draw z
 * @returns {Object} Place (utils/forest-ant-place.js)
 */
export function antPlace(worldW, floorY, z) {
  const edgeX = worldW - EDGE_MARGIN
  const line = AntPlace.evenly(ROCK_EDGE.map(([x, y]) => ({ x: edgeX + x, y: floorY + y })), ROCK_ANTS.step)
  return AntPlace.onLine({ line, half: [ROCK_ANTS.half], z, ants: ROCK_ANTS.n, isAloft: true })
}

/**
 * Where birds sit on the big rock.
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @returns {Array<{x: number, y: number}>}
 */
export function birdPerches(worldW, floorY) {
  return ROCK_PERCHES.map(([x, y]) => ({ x: worldW - EDGE_MARGIN + x, y: floorY + y }))
}

/**
 * The world X span of the whole hollow under the ground.
 * @param {number} worldW - The level's width
 * @returns {{x1: number, x2: number}}
 */
export function hollowSpan(worldW) {
  return { x1: worldW - EDGE_MARGIN + CavePicture.bounds(0).x1, x2: worldW - EDGE_MARGIN + ROOM }
}

/**
 * What the camera keeps in view while the hero is in the cave: the open hollow from wall to wall
 * (it just fits a phone held upright), he let nearly to the screen's sides (ForestCamera.showSpan).
 * @param {number} worldW - The level's width
 * @returns {{x1: number, x2: number, margin: number, side: number}}
 */
export function viewSpan(worldW) {
  const edgeX = worldW - EDGE_MARGIN
  return { x1: edgeX + VIEW_SPAN.x1, x2: edgeX + VIEW_SPAN.x2, margin: 0, side: HERO_VIEW_SIDE }
}

/**
 * The hollow as world boxes no root may grow into.
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @returns {Array<{x1: number, y1: number, x2: number, y2: number}>}
 */
export function rootBoxes(worldW, floorY) {
  const edgeX = worldW - EDGE_MARGIN
  return CavePicture.boxes().map(box => ({ x1: box.x1 + edgeX, y1: box.y1 + floorY, x2: box.x2 + edgeX, y2: box.y2 + floorY }))
}

/**
 * Whether the hero is down in the cave (his feet well under the ground line).
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @param {number} x - His X
 * @param {number} footY - His feet's Y
 * @returns {boolean}
 */
export function isInside(worldW, floorY, x, footY) {
  const { x1, x2 } = hollowSpan(worldW)
  return x > x1 && x < x2 && footY > floorY + FEET_IN
}

/**
 * The hero body's Y as he stands on the cave's floor.
 * @param {Object} inst - Cave inst
 * @returns {number}
 */
export function heroStandY(inst) {
  return inst.bottomY - HERO_FEET_DY
}

/**
 * Where the cave's mushroom stands, sunk a little in the uneven floor.
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @returns {{x: number, y: number}} World point
 */
export function trampSpot(worldW, floorY) {
  return { x: worldW - EDGE_MARGIN + TRAMP_X, y: floorY + CavePicture.DEPTH - CavePicture.floorRise(TRAMP_X) }
}

/**
 * The cave's uneven floor under a foot, for the hero's legs.
 * @param {Object} inst - Cave inst
 * @param {number} x - World X
 * @param {number} fromY - Ray start Y
 * @param {number} depth - Ray length (px, downwards)
 * @returns {number|null} Surface Y
 */
export function raycast(inst, x, fromY, depth) {
  if (fromY < inst.floorY + FEET_IN || x < inst.edgeX + WALL.x1) return null
  const y = inst.bottomY - CavePicture.floorRise(x - inst.edgeX)
  return y >= fromY && y <= fromY + depth ? y : null
}

/**
 * The floor's line across the hollow.
 * @param {Object} inst - Cave inst
 * @param {number} step - Px between its points
 * @returns {Array<{x: number, y: number}>} World points, left to right
 */
export function floorPoints(inst, step) {
  const pts = []
  for (let x = WALL.x1; x <= FAR_WALL.x1; x += step) pts.push({ x: inst.edgeX + x, y: inst.bottomY - CavePicture.floorRise(x) })
  return pts
}

/**
 * Keeps the hero within the cave once he is down on its floor, and lets its
 * plants swing as he brushes past them; come down from the ground above, he
 * sits there dizzy for a while.
 * @param {Object} inst - Cave inst
 * @param {Object} heroInst - Hero inst
 */
export function onUpdate(inst, heroInst) {
  const char = heroInst?.character
  isInView(inst) && brushPlants(inst, char)
  char?.pos && heroInst.isSpawned && watchFall(inst, heroInst)
  if (!char?.pos || char.pos.y + HERO_FEET_DY < inst.bottomY - FEET_IN || char.pos.x < inst.edgeX + WALL.x1) return
  char.pos.x = Math.max(inst.edgeX + CavePicture.WALK.x1, Math.min(inst.edgeX + CavePicture.WALK.x2, char.pos.x))
  const speed = char.vel?.y ?? 0
  if (heroInst.isSquashing || heroInst.jumpPhase === 'jumping' || speed < SUNK_SPEED || char.pos.y <= heroStandY(inst) + SUNK) return
  char.pos.y = heroStandY(inst)
  char.vel.y = 0
}

/**
 * Draws the cave over the soil, behind the hero.
 * @param {Object} inst - Cave inst
 */
export function onDraw(inst) {
  if (!isInView(inst)) return
  drawStaticDecorSprite(inst.k, inst.back)
}

/**
 * Draws what lies and grows along its floor in front of the hero.
 * @param {Object} inst - Cave inst
 */
export function onDrawFront(inst) {
  if (!isInView(inst)) return
  drawStaticDecorSprite(inst.k, inst.front)
  PlantSway.drawRow(inst.plants)
  PlantSway.drawRow(inst.low)
}

/**
 * Paints the cave as the level shows it, for the menu's backdrop.
 * @param {CanvasRenderingContext2D} ctx - Context whose origin is the point the cave is laid from
 * @param {number} right - How far past that point it is seen (px)
 * @param {{x: number, y: number}} origin - That point in the level's world
 */
export function paintStill(ctx, right, origin) {
  CavePicture.paint(ctx, right, origin)
  CavePicture.paintPlants(ctx)
  CavePicture.paintFront(ctx)
  CavePicture.paintLow(ctx)
}
//
// Its pictures, kept as long as the live k is: the hollow, and in front of the
// hero the stones and the plants, which sway.
//
function bake(inst) {
  inst.back = bakeLayer(inst, 'back')
  inst.front = bakeLayer(inst, 'front')
  inst.plants = addPlants(inst, 'plants')
  inst.low = addPlants(inst, 'low')
}
//
// One of LAYERS baked: the whole box, or `up` px over the floor only.
//
function bakeLayer(inst, name) {
  const { k, edgeX, floorY } = inst
  const { paint, seed, up } = LAYERS[name]
  const box = CavePicture.bounds(EDGE_OVER)
  const span = up ? { y1: inst.bottomY - up, y2: inst.bottomY + FLOOR_DOWN } : { y1: floorY + box.y1, y2: floorY + box.y2 }
  return ensureStaticDecorSprite(k, staticBakeHolder(k, BAKE_ID), name, BAKE_KEY, { x1: edgeX + box.x1, x2: edgeX + box.x2, ...span }, ctx => paintAt(ctx, inst, paint), edgeX * seed)
}
function paintAt(ctx, inst, paint) {
  ctx.save()
  ctx.translate(inst.edgeX, inst.floorY)
  paint(ctx, EDGE_OVER, { x: inst.edgeX, y: inst.floorY })
  ctx.restore()
}
function addPlants(inst, name) {
  const { sprite, x, y } = bakeLayer(inst, name)
  const plants = CavePicture.plantsOf(name === 'low').map(plant => ({ ...plant, x: plant.x + inst.edgeX }))
  return PlantSway.addRow(inst.sway, { sprite, x, y, plants, baseAt: wx => inst.bottomY - CavePicture.floorRise(wx - inst.edgeX) })
}
//
// The hero running through the cave's plants (he reaches none from above).
//
function brushPlants(inst, char) {
  const dt = inst.k.dt()
  if (dt <= 0) return
  const [mover] = inst.brush
  const x = char?.pos?.x ?? mover.x
  mover.vx = mover.reach ? (x - mover.x) / dt : 0
  mover.share = Math.min(1, Math.abs(mover.vx) / BRUSH_FULL_SPEED) * BRUSH_PUSH
  mover.x = x
  mover.reach = char?.pos && char.pos.y + HERO_FEET_DY > inst.bottomY - FEET_IN ? BRUSH_REACH : 0
  PlantSway.onUpdate(inst.sway, inst.brush, inst.brush.length, dt, null)
}
//
// He falls in from the ground above — the last thing he stood on —, down to
// the cave's floor: a jump off that floor or off its mushroom is no fall.
//
function watchFall(inst, heroInst) {
  const char = heroInst.character
  if (!char.isGrounded?.()) return
  const feet = char.pos.y + HERO_FEET_DY
  feet > inst.bottomY - FEET_IN && inst.isFalling && Hero.sitDizzy(heroInst)
  inst.isFalling = feet < inst.floorY + FEET_IN
}
//
// An unseen body of the cave, given from the level's edge and ground line.
//
function addBody({ k, edgeX, floorY }, x, y, w, h) {
  k.add([k.rect(w, h), k.pos(edgeX + x, floorY + y), k.anchor('topleft'), k.area(), k.body({ isStatic: true }), k.opacity(0), CFG.game.platformName])
}
function isInView({ k, back }) {
  const half = k.width() / (2 * (k.getCamScale().x || 1)) + VIEW_PAD
  const camX = k.getCamPos().x
  return back.x + back.w > camX - half && back.x < camX + half
}
