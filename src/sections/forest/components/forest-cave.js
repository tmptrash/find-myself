import { CFG } from '../../../cfg.js'
import * as Hero from '../../../components/hero.js'
import * as AntPlace from '../utils/forest-ant-place.js'
import * as CavePicture from '../utils/forest-cave-picture.js'
import * as DenNest from '../utils/forest-den-nest.js'
import * as EarthBand from '../utils/forest-earth-band.js'
import * as PlantSway from '../utils/forest-plant-sway.js'
import { drawStaticDecorSprite, ensureStaticDecorSprite, staticBakeHolder } from '../utils/forest-static-bake.js'
//
// The cave at the forest's right end, the lair of a centipede (den-centipede.js): its picture
// (forest-cave-picture.js: the shape is there) with the nest in it (forest-den-nest.js), the bodies of the earth over it and
// of its far wall, and the ground under the hero's feet in it. The earth over it is
// a row of slabs as deep as the painted one, their top the bank he can leap over to; the big rock behind that is only painted. The
// level goes on ROOM px past the point the cave is laid from (originX).
//
const ROOM = CFG.visual.forest.caveRoom
const EDGE_MARGIN = CFG.visual.forest.sideMargin + ROOM
const ROCK_OVER = 7
const BANK = { x1: CavePicture.MOUTH.x2 - ROCK_OVER, h: 28 }
const ROOF = [
  { x1: -72, x2: -58, y2: 38 },
  { x1: -58, x2: -44, y2: 46 },
  { x1: -44, x2: -24, y2: 53 },
  { x1: -24, x2: 14, y2: 58 },
  { x1: 14, x2: 56, y2: 62 },
  { x1: 56, x2: ROOM, y2: 76 }
]
const ROOF_TOP = 20
//
// Its underside is torn: so many px higher than the slabs here and there.
//
const ROOF_TORN = 10
const FAR_WALL = { x1: 78, y1: 76 }
//
// The hero walks its uneven floor on a slab kept under him (bear), its top at the floor's line where he is.
// Going out he must clear the corner of the forest's ground: within LIP.from..to the line is taken up to
// LIP.half px nearer to the way out, so that he is up on the ground's level before his box comes to it.
// The slab goes on SLAB.over px past the mouth, under the ground there; HOLD is how far (px) a frame may take his feet
// off the line with him still standing on it.
//
const LIP = { from: -144, to: -176, half: 16 }
const SLAB = { over: 60, h: 40 }
const HOLD = 26
const WALK_X2 = 56
//
// The middle of the nest on its floor.
//
const NEST_X = 10
const BAKE_ID = 'forest-cave'
const BAKE_KEY = 'v15'
const LAYERS = {
  back: { paint: CavePicture.paint, seed: 0.71, isKept: true },
  plants: { paint: CavePicture.paintPlants, seed: 0.63 },
  front: { paint: CavePicture.paintFront, seed: 0.57 },
  low: { paint: CavePicture.paintLow, seed: 0.49 }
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
//
// The bare middle of its top, where Valera sits.
//
const ROCK_TOP_AT = { x: -18, y: -156 }
//
// How the tail of whoever sits there lies: down to the right over the rock's bare top, through the moss and over its edge (px from that spot).
//
const ROCK_LIE = [[5, 1], [18, 12], [34, 19.5], [52, 25], [71, 30.5], [85, 38], [93.5, 50], [97, 66]]
const EDGE_OVER = ROOM + 24
const VIEW_SPAN = { x1: -396, x2: 116 }
const HERO_VIEW_SIDE = 0.06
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
// line and he is within the hollow.
//
const FEET_IN = 20
const HERO_FEET_DY = 38

/**
 * Creates the cave: bakes its picture (once per live k) and lays its bodies.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.floorY - Its ground line's Y
 * @param {(x: number) => number} cfg.bankAt - Y of what bears the hero on the ground past the mouth at a world X
 * @returns {Object} Cave inst
 */
export function create(cfg) {
  const { k, worldW, floorY, bankAt } = cfg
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
    slab: null,
    bank: null,
    bankAt,
    isBearing: false
  }
  bake(inst)
  inst.slab = addBody(inst, CavePicture.MOUTH.x1 - SLAB.over, CavePicture.DEPTH, ROOM - CavePicture.MOUTH.x1 + SLAB.over, SLAB.h)
  addBody(inst, FAR_WALL.x1, FAR_WALL.y1, ROOM - FAR_WALL.x1, CavePicture.DEPTH - FAR_WALL.y1)
  inst.bank = addBody(inst, BANK.x1, 0, ROOM - BANK.x1, BANK.h)
  inst.bank.pos.y = bankAt(edgeX + BANK.x1)
  ROOF.forEach(({ x1, x2, y2 }) => addBody(inst, x1, ROOF_TOP, x2 - x1, y2 - ROOF_TOP))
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
 * World X where the ground begins again past the cave's mouth.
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
 * The top of the big rock, for whoever sits on it.
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @returns {{x: number, y: number, drape: Array<[number, number]>}} `drape`: the way a tail lies from there over the rock, px from it
 */
export function rockTop(worldW, floorY) {
  return { x: worldW - EDGE_MARGIN + ROCK_TOP_AT.x, y: floorY + ROCK_TOP_AT.y, drape: ROCK_LIE }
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
 * The middle of the nest, on the cave's floor.
 * @param {number} worldW - The level's width
 * @param {number} floorY - Its ground line's Y
 * @returns {{x: number, y: number}} World point
 */
export function nestSpot(worldW, floorY) {
  return { x: worldW - EDGE_MARGIN + NEST_X, y: floorY + CavePicture.DEPTH - CavePicture.floorRise(NEST_X) }
}

/**
 * The floor under an X from the mouth on.
 * @param {Object} inst - Cave inst
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function floorAt(inst, x) {
  return inst.bottomY - CavePicture.floorRise(x - inst.edgeX)
}

/**
 * Whether the hero stands on the cave's floor.
 * @param {Object} inst - Cave inst
 * @param {number} x - His X
 * @param {number} footY - His feet's Y
 * @returns {boolean}
 */
export function isOnFloor(inst, x, footY) {
  return x > mouthX(inst) && Math.abs(footY - standLine(inst, x)) < HOLD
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
  if (x < mouthX(inst)) return null
  const y = floorAt(inst, x)
  return y >= fromY && y <= fromY + depth ? y : null
}

/**
 * What grows on its floor in front of the hero, for its roots (forest-plant-roots.js).
 * @param {Object} inst - Cave inst
 * @returns {Array<{x: number, y: number, size: number}>} Feet (world) and heights
 */
export function rootedPlants(inst) {
  return [...inst.plants.plants, ...inst.low.plants].map(({ x, size }) => ({ x, y: floorAt(inst, x), size }))
}

/**
 * How deep the earth of the bank past its mouth is over its roof.
 * @param {Object} inst - Cave inst
 * @param {number} x - World X
 * @param {number} groundY - The bank's top there
 * @returns {number} Px, 0 by the mouth
 */
export function roofRoom(inst, x, groundY) {
  const slab = ROOF.find(({ x1, x2 }) => x >= inst.edgeX + x1 && x < inst.edgeX + x2)
  return slab ? Math.max(0, inst.floorY + slab.y2 - ROOF_TORN - groundY) : 0
}

/**
 * The floor's line across the hollow.
 * @param {Object} inst - Cave inst
 * @param {number} step - Px between its points
 * @returns {Array<{x: number, y: number}>} World points, left to right
 */
export function floorPoints(inst, step) {
  const pts = []
  for (let x = mouthX(inst); x <= inst.edgeX + FAR_WALL.x1; x += step) pts.push({ x, y: floorAt(inst, x) })
  return pts
}

/**
 * Bears the hero along the cave's floor and the bank past its mouth and lets its plants swing as he brushes past them.
 * @param {Object} inst - Cave inst
 * @param {Object} heroInst - Hero inst
 */
export function onUpdate(inst, heroInst) {
  const char = heroInst?.character
  isInView(inst) && brushPlants(inst, char)
  if (!char?.pos) return
  bear(inst, heroInst)
  bearOnBank(inst, char)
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
  DenNest.paint(ctx, NEST_X, CavePicture.DEPTH - CavePicture.floorRise(NEST_X))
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
// One of LAYERS baked; the slow one (`isKept`) is taken from the bake store at the next visit.
//
function bakeLayer(inst, name) {
  const { k, edgeX, floorY } = inst
  const { paint, seed, isKept } = LAYERS[name]
  const box = CavePicture.bounds(EDGE_OVER)
  return ensureStaticDecorSprite(k, staticBakeHolder(k, BAKE_ID), name, BAKE_KEY, { x1: edgeX + box.x1, x2: edgeX + box.x2, y1: floorY + box.y1, y2: floorY + box.y2 }, ctx => paintAt(ctx, inst, paint), edgeX * seed, isKept ? { scope: EarthBand.SCOPE, name: `${BAKE_ID}-${name}` } : null)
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
  return PlantSway.addRow(inst.sway, { sprite, x, y, plants, baseAt: floorAt.bind(null, inst) })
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
  mover.reach = char?.pos && isOnFloor(inst, x, char.pos.y + HERO_FEET_DY) ? BRUSH_REACH : 0
  PlantSway.onUpdate(inst.sway, inst.brush, inst.brush.length, dt, null)
}
//
// The slab under the hero: its top at the floor's line where he is now; standing on it he goes up and
// down with it at once (Kaplay carrying him as well, he went twice the way), and one whom a long frame has taken
// through the line is set back on it. In a jump up it only waits under him.
//
function bear(inst, heroInst) {
  const char = heroInst.character
  const x = char.pos.x
  const isIn = x > mouthX(inst) && !isOverBank(inst, char)
  isIn === inst.isBearing || Hero.setCarried(heroInst, !isIn)
  inst.isBearing = isIn
  if (!isIn) {
    char.curPlatform?.() === inst.slab || (inst.slab.pos.y = inst.bottomY)
    return
  }
  const wall = inst.edgeX + WALK_X2
  x > wall && char.pos.y + HERO_FEET_DY > inst.floorY + FEET_IN && Hero.shift(heroInst, wall - x, 0)
  const top = Math.round(standLine(inst, Math.min(x, wall)))
  const feet = char.pos.y + Hero.feetEdgeDy(heroInst)
  const isRising = (char.vel?.y ?? 0) < 0
  const stands = !isRising && char.isGrounded?.() && char.curPlatform?.() === inst.slab
  inst.slab.pos.y = top
  if (!stands && feet <= top) return
  Hero.shift(heroInst, 0, top - feet)
  isRising || (char.vel.y = 0)
}
//
// The bank past the mouth is flat, as the forest's floor is: it goes up and down under him with the hill he is over.
//
function bearOnBank(inst, char) {
  if (!isOverBank(inst, char)) return
  const y = inst.bankAt(char.pos.x)
  inst.bank.pos.y !== y && (inst.bank.pos.y = y)
}
function isOverBank({ edgeX, floorY }, { pos }) {
  return pos.x > edgeX + CavePicture.MOUTH.x2 && pos.y + HERO_FEET_DY <= floorY + FEET_IN
}
//
// The line the hero stands on at an X (see LIP).
//
function standLine(inst, x) {
  const share = Math.max(0, Math.min(1, (LIP.from - x + inst.edgeX) / (LIP.from - LIP.to)))
  return floorAt(inst, x - LIP.half * share)
}
//
// An unseen body of the cave, given from the level's edge and ground line.
//
function addBody({ k, edgeX, floorY }, x, y, w, h) {
  return k.add([k.rect(w, h), k.pos(edgeX + x, floorY + y), k.anchor('topleft'), k.area(), k.body({ isStatic: true }), k.opacity(0), CFG.game.platformName])
}
function isInView({ k, back }) {
  const half = k.width() / (2 * (k.getCamScale().x || 1)) + VIEW_PAD
  const camX = k.getCamPos().x
  return back.x + back.w > camX - half && back.x < camX + half
}
