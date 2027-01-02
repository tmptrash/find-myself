import { drawGroundRimToCanvas, groundRimBounds } from '../../../utils/draw-ground-rim.js'
import { createSeededRandom, nextSeed, textSeed } from '../../../utils/seeded-random.js'
import { forestContactShadowRgb, paintForestContactShadow } from '../utils/forest-atmosphere.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import * as PlantSway from '../utils/forest-plant-sway.js'
import { drawStaticDecorSprite, ensureStaticDecorSprite, isWorldSpanInView, staticBakeHolder } from '../utils/forest-static-bake.js'
import { forgetPicture, lazyPicture, pictureOf } from '../utils/forest-picture.js'
import { SMALL_PLANT_MAX_H, drawForestPlant, forestPlantBounds, measureForestPlant } from '../utils/forest-plants.js'
import { drawForestMushroom, forestMushroomBounds, measureForestMushroom } from '../utils/forest-mushrooms.js'
import * as ForestGroundLine from '../utils/forest-ground-line.js'
import * as Relief from '../utils/forest-ground-relief.js'
//
// Colour-world forest floor dressing from the reference art: the ragged
// ground's uneven top (forest-ground-relief.js) with its rim and one mossy hill of rock by the cave (a picture,
// assets/forest/hill.png, loaded with this module), patches of picture
// plants (forest-plants.js) mostly behind him and some low ones in front of
// him, and picture mushrooms (forest-mushrooms.js) on the ground. This
// module only lays the pieces out. The hill stands behind the hero, behind the ground's rim that goes on along its foot: past the cave's mouth lies a
// bank he can leap over to, with plants of its own behind him and in front of him. Everything is baked once per live Kaplay instance into
// a few chunk sprites (film grain applied by forest-static-bake), then blitted
// with one drawSprite per visible chunk — no per-plant objects or draws.
//
const LAYOUT_SEED = 40213
const CHUNK_W = 420
const BAKE_VARIANT = 'v21'
const KEPT_AS = 'floor'
const BAKE_HOLDER_ID = 'forest-floor'
const SEED_GROUND = 7100
const SEED_BACK = 7200
const SEED_FRONT = 7300
const SEED_LOW = 7400
const SEED_HILL = 7500
const VIEW_CULL_PAD = 80
const MIN_DRAW_OPACITY = 0.02
const KIND = { HILL: 'hill', FERN: 'fern', PLUME: 'plume', MUSHROOMS: 'mushrooms', RIM: 'rim' }
//
// Foreground plants grow in separate patches, not a mixed even scatter:
// a teal fern patch (a few big fronds in the middle, smaller ones at its
// edges) or a smaller patch of light spike bushes, then open ground.
// Patches keep clear of the red ear-tree accents so the two never mingle.
//
const PATCH_GAP_MIN = 150
const PATCH_GAP_RANGE = 190
const PATCH_FERN_COUNT_MIN = 3
const PATCH_FERN_COUNT_RANGE = 3
const PATCH_PLUME_COUNT_MIN = 2
const PATCH_PLUME_COUNT_RANGE = 2
const PATCH_PLUME_CHANCE = 0.3
const PATCH_STEP_MIN = 20
const PATCH_STEP_RANGE = 18
const PATCH_EDGE_SIZE_MULT = 0.68
const PATCH_ACCENT_CLEAR_HALF = 110
const FRONT_FERN_HALF_W = 28
const FRONT_PLUME_HALF_W = 14
const FERN_SIZE_MIN = 42
const FERN_SIZE_RANGE = 22
const PLUME_H_MIN = 36
const PLUME_H_RANGE = 20
//
// Patch plants grow FOREGROUND_SCALE times the sizes above. Most patches
// stand behind the hero; FRONT_PATCH_SHARE of them stand in front of him,
// their plants never taller than FRONT_PLANT_MAX_H (the hero is taller) —
// and so does every small plant (SMALL_PLANT_MAX_H) and mushroom.
//
const FOREGROUND_SCALE = 1.2
const FRONT_PATCH_SHARE = 0.35
const FRONT_PLANT_MAX_H = 56
//
// Ordinary mushroom groups.
//
const MUSH_STEP_MIN = 210
const MUSH_STEP_RANGE = 170
const MUSH_GROUP_HALF_W = 16
//
// The hill on its picture (px; its bottom row stands on the ground line,
// HILL_SINK px under it) and its width in the world. It is drawn mirrored:
// its steep side stands at its left end, over the cave's mouth.
//
const HILL_URL = 'forest/compact/hill.webp'
const HILL_RECT = { x: 33, y: 128, w: 1979, h: 555 }
const HILL_W = 680
const HILL_SINK = 3
const HILL_BOUNDS_PAD = 2
const GROUND_STEP = 2
//
// Along the hill's foot: a plant every FOOT_STEP px, most of them small (its height goes by the FOOT_SMALL-th power of the lot), here and there
// mushrooms (FOOT_MUSH of them), all in front of the hero; behind him bigger ones every FOOT_BACK.step px, FOOT_BACK.fern of them ferns. The ground's swells there go on
// FOOT_PAST px past the level's end.
//
const FOOT_SEED = 40961
const FOOT_STEP = { least: 16, range: 62 }
const FOOT_SIZE = { least: 14, range: 24 }
const FOOT_SMALL = 1.7
const FOOT_MUSH = 0.16
const FOOT_FROM = 20
const FOOT_BACK = { step: { least: 26, range: 40 }, size: { least: 36, range: 38 }, fern: 0.6 }
const FOOT_PAST = 60
const hillPicture = lazyPicture(HILL_URL)
let hillImage = null

/**
 * Waits for the hill picture (once per page); create() needs it to bake the hill.
 * @returns {Promise<void>}
 */
export async function loadForestFloorHill() {
  hillImage ??= await pictureOf(hillPicture)
}

/**
 * Gives the hill picture back (a level that never draws it is running);
 * loadForestFloorHill loads it again.
 */
export function releaseForestFloorHill() {
  forgetPicture(hillPicture)
  hillImage = null
}

/**
 * Paints the level's mossy hill onto a canvas (the menu backdrop), its steep side at x1, with the uneven ground
 * before it and what grows at its foot, as the level has it. Needs loadForestFloorHill first.
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {number} x1 - X of the hill's left (steep) side
 * @param {number} floorY - Ground line Y
 * @param {number} scale - Size relative to the level's hill
 * @param {{x1: number, edgeX: number, hills: Object}} level - World X of that side and of the ground's end in the level, its hills (forest-hills.js)
 */
export function paintForestFloorHill(ctx, x1, floorY, scale, level) {
  const inst = { floorY: 0, hill: hillAt(level.x1, 0, level.edgeX), foot: footRelief(level.x1, level.edgeX, level.hills), colors: floorColors() }
  ctx.save()
  ctx.translate(x1 - level.x1 * scale, floorY)
  ctx.scale(scale, scale)
  const foot = buildFootItems(level)
  paintHill(ctx, inst)
  foot.filter(item => !isGround(item) && !item.front).forEach(item => paintItem(ctx, inst, item))
  foot.filter(isGround).forEach(item => paintItem(ctx, inst, item))
  foot.filter(item => item.front).forEach(item => paintItem(ctx, inst, item))
  ctx.restore()
}

/**
 * How high the ground stands along the hill's foot.
 * @param {Object} inst - Forest-floor inst
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function footY(inst, x) {
  return inst.floorY - Relief.riseAt(inst.foot, x)
}

/**
 * Creates the forest-floor dressing (ground rim, hill, ferns, spike bushes,
 * mushrooms) and its two draw layers — one behind the hero, one in front.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.floorY - Walkable ground Y
 * @param {number} cfg.xMin - Leftmost world X for scattered plants
 * @param {number} cfg.xMax - Rightmost world X for scattered plants
 * @param {number} cfg.hillX1 - World X of the hill's steep left side
 * @param {number} cfg.edgeX - World X past which nothing of it is baked (the level's end)
 * @param {Object} cfg.relief - The ground's uneven top (forest-ground-relief.js)
 * @param {Array<{x1: number, x2: number}>} cfg.rimSpans - Ground runs that get the ragged rim
 * @param {Function} cfg.isSpotFree - (x, halfW) => boolean, false over water, trampolines, trunks, cave
 * @param {Function} cfg.isOnStone - (x) => boolean, a stone lies there: nothing low grows on it
 * @param {number[]} [cfg.accentXs] - World X of red accent plants (ear-trees) that fern / spike patches keep clear of
 * @param {Object} cfg.sway - The level's swaying plants (forest-plant-sway.js)
 * @param {Function} cfg.getOpacity - () => number, 0 outside the colour world
 * @param {number} cfg.backZ - Z of the layer behind the hero
 * @param {number} cfg.groundZ - Z of the ground's top (under the stones lying on it, behind the hero)
 * @param {number} cfg.hillZ - Z of the hill (behind all that grows there)
 * @param {number} cfg.frontZ - Z of the layer in front of the hero
 * @param {function(function(): void): void} cfg.drawOverHero - Draws that layer, given what draws it (Hero.drawPlantsOver)
 * @param {string|null} [cfg.keepIn=null] - The open bake store's scope its pictures are kept in for the next visit: only for a floor laid the same at every visit
 * @returns {Object} Forest-floor inst
 */
export function create(cfg) {
  const { k, floorY, xMin, xMax, hillX1, edgeX, relief, rimSpans, isSpotFree, isOnStone, getOpacity, backZ, groundZ, hillZ, frontZ } = cfg
  const inst = {
    k,
    floorY,
    relief,
    foot: footRelief(hillX1, edgeX, relief.hills),
    getOpacity,
    isSpotFree,
    isOnStone,
    sway: cfg.sway,
    keepIn: cfg.keepIn ?? null,
    accentXs: cfg.accentXs ?? [],
    colors: floorColors(),
    hill: hillAt(hillX1, floorY, edgeX),
    backZ,
    groundZ,
    hillZ,
    frontZ,
    items: [],
    ground: [],
    rock: [],
    back: [],
    front: []
  }
  const rng = createSeededRandom(LAYOUT_SEED)
  const patchItems = buildPatchItems(inst, rng, xMin, xMax)
  const items = [...buildRimItems(rimSpans, rng), ...buildBackItems(inst, rng, xMin, xMax), ...patchItems, ...buildFootItems(inst.hill)]
  const backItems = items.filter(item => !item.front && item.kind !== KIND.HILL)
  const frontItems = items.filter(item => item.front && !isSmall(item))
  const lowItems = items.filter(item => item.front && isSmall(item))
  const hillItems = items.filter(item => item.kind === KIND.HILL)
  inst.items = [...backItems, ...frontItems, ...lowItems]
  inst.ground = bakeChunks(inst, backItems.filter(isGround), 'ground', SEED_GROUND)
  inst.rock = bakeChunks(inst, hillItems, 'hill', SEED_HILL)
  inst.back = rowsOf(inst, bakeChunks(inst, backItems.filter(item => !isGround(item)), 'back', SEED_BACK), backZ)
  inst.front = [
    ...rowsOf(inst, bakeChunks(inst, frontItems, 'front', SEED_FRONT), frontZ),
    ...rowsOf(inst, bakeChunks(inst, lowItems, 'low', SEED_LOW), frontZ)
  ]
  k.add([k.z(backZ), { draw() { onDraw(inst, 'back') } }])
  k.add([k.z(groundZ), { draw() { drawGround(inst, inst.ground) } }])
  k.add([k.z(hillZ), { draw() { drawGround(inst, inst.rock) } }])
  const front = () => onDraw(inst, 'front')
  k.add([k.z(frontZ), { draw() { cfg.drawOverHero(front) } }])
  return inst
}

/**
 * Lays the floor's pieces into the level's ground line, each painted alone
 * once: the rim's soil as the ground's own surface; its moss
 * cushions and all that grows never lift it, they only hide what they are drawn
 * over (each at its layer's z).
 * @param {Object} inst - Forest-floor inst
 * @param {Object} groundLine - Ground line inst (forest-ground-line.js)
 */
export function addToGroundLine(inst, groundLine) {
  inst.items.forEach(item => addItemToGroundLine(inst, item, groundLine))
}

/**
 * The ferns and bushes of the floor, for their roots (forest-plant-roots.js).
 * @param {Object} inst - Forest-floor inst
 * @returns {Array<{x: number, size: number}>} Their feet (world X) and heights
 */
export function rootedPlants(inst) {
  return inst.items.filter(({ kind }) => kind === KIND.FERN || kind === KIND.PLUME)
}

/**
 * Blits one layer's visible chunks at the colour-world opacity.
 * @param {Object} inst - Forest-floor inst
 * @param {'back'|'front'} layer - Which layer to draw
 */
function onDraw(inst, layer) {
  const opacity = inst.getOpacity()
  if (opacity < MIN_DRAW_OPACITY) return
  const view = viewXRange(inst.k)
  inst[layer].forEach(chunk => isChunkInView(chunk, view) && PlantSway.drawRow(chunk.row, opacity))
}

/**
 * Painter colour contracts of the forest floor, shared with other ground
 * pieces (the lake island) so their surface matches the right-side ground.
 * @returns {Object} Colours keyed by painter (fern, hill, rim)
 */
export function forestFloorPainterColors() {
  return buildPainterColors(FOREST_PAL.forestFloor)
}
//
// The ground's top, or the hill.
//
function drawGround(inst, chunks) {
  const view = viewXRange(inst.k)
  chunks.forEach(chunk => isChunkInView(chunk, view) && drawStaticDecorSprite(inst.k, chunk.baked, inst.getOpacity()))
}
//
// Maps the flat forestFloor cfg block onto each painter's colour contract.
//
function buildPainterColors(c) {
  return {
    fern: { contour: c.contour, stem: c.fernDark, dark: c.fernDark, mid: c.fernMid, light: c.fernLight },
    rim: {
      edge: c.rimEdge, moss: c.rimMoss, dry: c.rimDry
    }
  }
}
//
// Ground rim pieces cut at chunk edges so each chunk bakes its own slice.
//
function buildRimItems(rimSpans, rng) {
  const items = []
  const spans = rimSpans ?? []
  spans.forEach(span => {
    for (let x1 = span.x1; x1 < span.x2; x1 = (Math.floor(x1 / CHUNK_W) + 1) * CHUNK_W) {
      const x2 = Math.min(span.x2, (Math.floor(x1 / CHUNK_W) + 1) * CHUNK_W)
      items.push({ kind: KIND.RIM, x: (x1 + x2) / 2, x1, x2, seed: nextSeed(rng) })
    }
  })
  return items
}
//
// The rim along the hill's foot, laid over the rock, and what grows there.
//
function buildFootItems({ x1, edgeX }) {
  const rng = createSeededRandom(FOOT_SEED)
  const items = buildRimItems([{ x1, x2: edgeX }], rng)
  for (let x = x1 + FOOT_FROM; x < edgeX; x += FOOT_STEP.least + rng() * FOOT_STEP.range) {
    const isMushroom = rng() < FOOT_MUSH
    const size = FOOT_SIZE.least + rng() ** FOOT_SMALL * FOOT_SIZE.range
    items.push({ kind: isMushroom ? KIND.MUSHROOMS : KIND.PLUME, x, size, seed: nextSeed(rng), front: true })
  }
  for (let x = x1 + FOOT_FROM; x < edgeX; x += FOOT_BACK.step.least + rng() * FOOT_BACK.step.range) {
    items.push({ kind: rng() < FOOT_BACK.fern ? KIND.FERN : KIND.PLUME, x, size: FOOT_BACK.size.least + rng() * FOOT_BACK.size.range, seed: nextSeed(rng) })
  }
  return items
}
function footRelief(x1, edgeX, hills) {
  return Relief.create({ x1, x2: edgeX + FOOT_PAST, flats: [], hills })
}
function reliefAt({ relief, foot, hill }, x) {
  return x >= hill.x1 ? foot : relief
}
function floorColors() {
  return { ...forestFloorPainterColors(), contactShadow: forestContactShadowRgb() }
}
//
// Hill plus mushroom groups on the free ground around it.
//
function buildBackItems(inst, rng, xMin, xMax) {
  const items = [{ kind: KIND.HILL, x: inst.hill.x1, seed: nextSeed(rng) }]
  for (let x = xMin + rng() * MUSH_STEP_MIN; x < xMax; x += MUSH_STEP_MIN + rng() * MUSH_STEP_RANGE) {
    if (isInHill(inst, x, MUSH_GROUP_HALF_W) || !inst.isSpotFree(x, MUSH_GROUP_HALF_W) || inst.isOnStone(x)) continue
    items.push({ kind: KIND.MUSHROOMS, x, seed: nextSeed(rng), front: true })
  }
  return items
}
function buildPatchItems(inst, rng, xMin, xMax) {
  const items = []
  let x = xMin + rng() * PATCH_GAP_MIN
  while (x < xMax) {
    const front = rng() < FRONT_PATCH_SHARE
    const isPlume = rng() < PATCH_PLUME_CHANCE
    const count = isPlume
      ? PATCH_PLUME_COUNT_MIN + Math.floor(rng() * PATCH_PLUME_COUNT_RANGE)
      : PATCH_FERN_COUNT_MIN + Math.floor(rng() * PATCH_FERN_COUNT_RANGE)
    for (let i = 0; i < count; i++) {
      const edge = i === 0 || i === count - 1
      const plant = buildPatchPlant(inst, rng, x, isPlume, edge, front)
      plant && items.push(plant)
      x += PATCH_STEP_MIN + rng() * PATCH_STEP_RANGE
    }
    x += PATCH_GAP_MIN + rng() * PATCH_GAP_RANGE
  }
  return items
}
//
// One plant of a patch; edge plants are smaller so the patch fades out, and
// plants in front of the hero stay lower than him.
//
function buildPatchPlant(inst, rng, x, isPlume, edge, front) {
  const halfW = isPlume ? FRONT_PLUME_HALF_W : FRONT_FERN_HALF_W
  const base = (isPlume ? PLUME_H_MIN + rng() * PLUME_H_RANGE : FERN_SIZE_MIN + rng() * FERN_SIZE_RANGE) * FOREGROUND_SCALE
  const grown = edge ? base * PATCH_EDGE_SIZE_MULT : base
  const size = front ? Math.min(grown, FRONT_PLANT_MAX_H) : grown
  const seed = nextSeed(rng)
  if (isInHill(inst, x, halfW) || !inst.isSpotFree(x, halfW) || isNearAccent(inst, x, halfW)) return null
  const isInFront = front || size <= SMALL_PLANT_MAX_H
  if (isInFront && inst.isOnStone(x)) return null
  return { kind: isPlume ? KIND.PLUME : KIND.FERN, x, size, seed, front: isInFront }
}
//
// Whether a piece in front of the hero is low enough to sway as grass does.
//
function isSmall(item) {
  return item.kind === KIND.MUSHROOMS || item.size <= SMALL_PLANT_MAX_H
}
function isNearAccent(inst, x, halfW) {
  return inst.accentXs.some(ax => Math.abs(ax - x) < PATCH_ACCENT_CLEAR_HALF + halfW)
}
//
// What a chunk's bake depends on: its items' kinds, places and seeds, and
// the ground's relief.
//
function chunkSignature(inst, group) {
  return group.map(item => `${item.kind}@${Math.round(item.x)}#${item.seed}`).join(',') + inst.relief.key
}
function isInHill(inst, x, halfW) {
  return x + halfW >= inst.hill.x1 && x - halfW <= inst.hill.x2
}
//
// Groups items into CHUNK_W-wide strips and bakes each strip once per live
// k: the bakes are held by k (not by this inst, which a level restart makes
// anew), each keyed by its items, so a restart reuses them instead of loading
// new sprites into the atlas every time. A floor that is the same at every visit (cfg.keepIn) keeps its strips' pictures in
// the bake store, each under a name of its items: painted, they took 80 ms of every load.
//
function bakeChunks(inst, items, slot, seedBase) {
  const holder = staticBakeHolder(inst.k, BAKE_HOLDER_ID)
  const groups = new Map()
  items.forEach(item => {
    const key = Math.floor(item.x / CHUNK_W)
    groups.has(key) ? groups.get(key).push(item) : groups.set(key, [item])
  })
  const chunks = []
  groups.forEach((group, key) => {
    const bounds = group.reduce((b, item) => mergeBounds(b, itemBounds(inst, item)), null)
    const signature = chunkSignature(inst, group)
    const baked = ensureStaticDecorSprite(
      inst.k, holder, `${slot}-${key}`, `${BAKE_VARIANT}:${signature}`, bounds,
      ctx => group.forEach(item => paintItem(ctx, inst, item)),
      seedBase + key,
      inst.keepIn && { scope: inst.keepIn, name: `${KEPT_AS}-${slot}-${key}-${textSeed(signature) >>> 0}` }
    )
    baked && chunks.push({ baked, group })
  })
  return chunks
}
//
// The ground's own pieces (the rim, the hill): baked apart from the plants,
// which sway when something brushes past.
//
function isGround(item) {
  return item.kind === KIND.RIM || item.kind === KIND.HILL
}
//
// Chunks of plants as rows that sway over the ground line.
//
function rowsOf(inst, chunks, z) {
  return chunks.map(({ baked, group }) => ({
    baked,
    row: PlantSway.addRow(inst.sway, { sprite: baked.sprite, x: baked.x, y: baked.y, baseAt: x => groundYAt(inst, x), plants: group.map(plantOf).filter(Boolean), z })
  }))
}
//
// A piece as paintItem paints it, for its sway.
//
function plantOf({ kind, x, size, seed }) {
  const rng = createSeededRandom(seed)
  return kind === KIND.MUSHROOMS ? measureForestMushroom({ x, rng }) : measureForestPlant({ x, size, rng })
}
function isChunkInView({ baked }, view) {
  return isWorldSpanInView(baked.x, baked.x + baked.w, view)
}
function itemBounds(inst, item) {
  if (item.kind === KIND.RIM) return groundRimBounds(item.x1, item.x2, inst.floorY, Relief.mostRise(reliefAt(inst, item.x1), item.x1, item.x2))
  if (item.kind === KIND.HILL) return hillBounds(inst.hill)
  const y = groundYAt(inst, item.x)
  return item.kind === KIND.MUSHROOMS ? forestMushroomBounds(item.x, y) : forestPlantBounds(item.x, y, item.size)
}
//
// One piece painted alone on a canvas of its bounds, then scanned. The rim
// splits into the ground's surface and its low cushions.
//
function addItemToGroundLine(inst, item, groundLine) {
  const b = itemBounds(inst, item)
  const z = isGround(item) ? inst.groundZ : item.front ? inst.frontZ : inst.backZ
  if (item.kind !== KIND.RIM) {
    const canvas = itemCanvas(b)
    paintItem(canvas.getContext('2d'), inst, item)
    const add = isGround(item) ? ForestGroundLine.addPiece : ForestGroundLine.addCover
    add(groundLine, canvas, b.x1, b.y1, z)
    releaseCanvas(canvas)
    return
  }
  const ground = itemCanvas(b)
  const cushions = itemCanvas(b)
  const parts = { ground: ground.getContext('2d'), cushions: cushions.getContext('2d') }
  paintRim(parts.ground, inst, item, parts)
  ForestGroundLine.addGround(groundLine, ground, b.x1, b.y1, z)
  ForestGroundLine.addCover(groundLine, cushions, b.x1, b.y1, z)
  releaseCanvas(ground)
  releaseCanvas(cushions)
}
//
// A blank canvas over bounds b, already shifted to world coordinates.
//
function itemCanvas(b) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(b.x2 - b.x1)
  canvas.height = Math.ceil(b.y2 - b.y1)
  canvas.getContext('2d').translate(-b.x1, -b.y1)
  return canvas
}
function releaseCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
function mergeBounds(a, b) {
  if (!a) return { ...b }
  return { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) }
}
function paintItem(ctx, inst, item) {
  const rng = createSeededRandom(item.seed)
  const { colors } = inst
  const { x, size } = item
  const floorY = groundYAt(inst, x)
  if (item.kind === KIND.RIM) paintRim(ctx, inst, item)
  else if (item.kind === KIND.HILL) paintHill(ctx, inst)
  else if (item.kind === KIND.FERN) {
    paintForestFloorContactShadow(ctx, x, floorY, size * 0.42, 5, colors)
    drawForestPlant(ctx, { x, baseY: floorY, size, rng })
  }
  else if (item.kind === KIND.PLUME) {
    paintForestFloorContactShadow(ctx, x, floorY, size * 0.22, 4, colors)
    drawForestPlant(ctx, { x, baseY: floorY, size, rng })
  }
  else {
    paintForestFloorContactShadow(ctx, x, floorY, 14, 4.5, colors)
    drawForestMushroom(ctx, { x, baseY: floorY, rng })
  }
}
//
// The ground's top along one run: the swelling soil, the rim on it.
//
function paintRim(ctx, inst, item, parts) {
  const { colors, floorY } = inst
  const { x1, x2, seed } = item
  const relief = reliefAt(inst, x1)
  Relief.paint(ctx, relief, x1, x2, floorY)
  drawGroundRimToCanvas(ctx, { x1, x2, floorY, riseAt: x => Relief.riseAt(relief, x), rng: createSeededRandom(seed), colors: colors.rim, parts })
}
//
// Where what grows at an X stands: the ground's own top.
//
function groundYAt(inst, x) {
  return inst.floorY - Relief.riseAt(reliefAt(inst, x), x)
}
//
// The hill picture standing on the ground line (nothing if it failed to load), cut off along the ground's top before it.
//
function paintHill(ctx, inst) {
  const { hill } = inst
  if (!hillImage) return
  ctx.save()
  clipOverGround(ctx, inst)
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(hill.x1 + hill.x2, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(hillImage, HILL_RECT.x, HILL_RECT.y, HILL_RECT.w, HILL_RECT.h,
    hill.x1, hill.floorY + HILL_SINK - hill.height, hill.x2 - hill.x1, hill.height)
  ctx.restore()
}
function clipOverGround(ctx, inst) {
  const { hill } = inst
  const top = hill.floorY - hill.height
  ctx.beginPath()
  ctx.moveTo(hill.x1, top)
  for (let x = hill.x1; x <= hill.edgeX; x += GROUND_STEP) ctx.lineTo(x, footY(inst, x) + HILL_SINK)
  ctx.lineTo(hill.edgeX, top)
  ctx.clip()
}
//
// The hill's place in the world.
//
function hillAt(x1, floorY, edgeX) {
  return { x1, x2: x1 + HILL_W, edgeX, floorY, height: HILL_W * HILL_RECT.h / HILL_RECT.w }
}
//
// World rect of the hill picture.
//
function hillBounds(hill) {
  return {
    x1: hill.x1 - HILL_BOUNDS_PAD,
    y1: hill.floorY + HILL_SINK - hill.height - HILL_BOUNDS_PAD,
    x2: Math.min(hill.x2 + HILL_BOUNDS_PAD, hill.edgeX),
    y2: hill.floorY + HILL_SINK + HILL_BOUNDS_PAD
  }
}
function paintForestFloorContactShadow(ctx, x, baseY, rx, ry, colors) {
  colors.contactShadow && paintForestContactShadow(ctx, x, baseY, rx, ry, colors.contactShadow)
}
function viewXRange(k) {
  const cam = k.getCamPos()
  const half = k.width() / 2 / (k.getCamScale().x || 1)
  return { x1: cam.x - half - VIEW_CULL_PAD, x2: cam.x + half + VIEW_CULL_PAD }
}
