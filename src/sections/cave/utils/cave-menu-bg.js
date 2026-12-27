import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as Hearing from '../../../utils/hearing.js'
import * as Bubbles from '../components/cave-bubbles.js'
import * as Crumble from '../components/cave-crumble.js'
import * as Drip from '../components/cave-drip.js'
import * as Fireflies from '../components/cave-fireflies.js'
import * as Fish from '../components/cave-fish.js'
import * as Haggy from '../components/cave-haggy.js'
import * as Lantern from '../components/cave-lantern.js'
import * as Lurker from '../components/cave-lurker.js'
import * as Pads from '../components/cave-pads.js'
import * as Runner from '../components/cave-runner.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as StalkRoots from '../components/cave-stalk-roots.js'
import * as Strider from '../components/cave-strider.js'
import * as StriderBridge from '../components/cave-strider-bridge.js'
import * as Trumpet from '../components/cave-trumpet.js'
import * as Front from './cave-front.js'
import * as Atlas from './cave-atlas.js'
import * as Backdrop from './cave-backdrop.js'
import * as Brushers from './cave-brushers.js'
import * as CaveLake from './cave-lake.js'
import * as Ground from './cave-ground.js'
import * as HaggyPrey from './cave-haggy-prey.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as RootSystem from './cave-root-system.js'
import * as Scene from './cave-scene.js'
import * as Seeps from './cave-seeps.js'
import * as Surface from './cave-surface.js'
//
// The cave level as the menu's backdrop: the room round the hero's landing
// spot (back layers, the earth ledge with its moss and props, the ceiling
// with the roots' hole), painted by the level's own painters at the
// level's own size (one world px to one screen unit, as in the level) and
// baked once per live k and screen size (the lake's bed tinted under its
// water as in the level), with the level's life as in the level, only no
// hero: the dry mushroom on the hall's floor; the lake's fish leaping for
// the yellow fireflies over the water,
// the trumpeter on the bed catching them as they leap, the lurker by the
// left bank pouncing on the runners sent out to its edge now and then, the
// pad plant's leaves and the striders on the water (lining up now and
// then), its algae and water; the level's runners scurrying over it, the
// blind climber roaming the rock on its long limbs, feeling for them
// (it starts in view, at HAGGY_AT of the screen, and hunts the runners as
// in the level: they flee it, the one it catches it eats),
// fireflies drifting in the open air between its platforms (never over
// the soil), its big stones in front, and the stalk-eyes whose foot lies
// within EYE_REACH px of the rect shown — asleep as the level starts them,
// watching the runners if they wake — and the level's own root system in
// the soil, every shooter's and eye's roots run into it (RootSystem: only
// then do they go the same ways as in the level), baked for the rect
// shown only, under a name of its own (MENU_ROOTS); what grows gives way to the animals going
// through it, the seeps' grooves in
// the ceiling's soil with their drops, and the little stones that fall off
// it into the lake (all drawn live in its world).
// Nothing is laid over it: its colours are the level's. The picture is baked in two layers — the back, then the soil over it — so
// the fish swim between them, behind the soil, as in the level.
//
const SPRITE_PREFIX = 'cave0-menu-v7-'
const BACK = '-back'
const SOIL = '-soil'
const GRAIN_SEED = 9400
const MIN_SCREEN_PX = 64
const TILE_MAX = 2048
//
// World rect shown, as big as the screen: the lake's left end (FOCUS_IN px
// in from it) sits at FOCUS_SHARE of the screen width (right of the level
// list), the hall FOCUS_UP px over the lake's surface at FOCUS_Y_SHARE of
// its height (kept in the world).
//
const FOCUS_IN = 40
const FOCUS_X = Layout.LAKE_X1 + FOCUS_IN
const FOCUS_SHARE = 0.68
const FOCUS_UP = 120
const FOCUS_Y = Layout.LAKE_SURFACE_Y - FOCUS_UP
const FOCUS_Y_SHARE = 0.5
//
// Fireflies: how many, kept WATER_CLEAR px over the lake's surface; one a
// fish ate lights up again over the lake (in view) from LAKE_SKY_TOP down
// to LAKE_SKY_LOW px over the surface (where the fish can reach it). They
// keep FIREFLY_PAD px clear of the soil and the water.
//
const FIREFLY_COUNT = 34
const FIREFLY_PAD = 10
const WATER_CLEAR = 20
const LAKE_SKY_TOP = 140
const LAKE_SKY_LOW = 30
//
// What happens in the view is heard by the levels' rule (Hearing.nearOf:
// what the screen shows is heard, the fainter the nearer its edge) — SPLASH_HEAR
// px its reach were no view known —, each from its side. No hero is here:
// all of it is heard as if he stood on the small platform EAR_ON, right of
// the dry mushroom (the backdrop's `ear`).
//
const SPLASH_HEAR = 900
const EAR_ON = 'perch'
//
// Softer sounds off the same splash: a drop from the lurker's mouth
// (DRIP_SPLASH of a fish's), the trumpeter's gulp (GULP_SPLASH), the
// lurker's head breaking the surface (LURKER_SPLASH).
//
const DRIP_SPLASH = 0.3
const GULP_SPLASH = 0.6
const LURKER_SPLASH = 1
//
// A popping bubble breaks the lake's surface BUBBLE_WAVE per px of its
// radius (CaveLake.disturb, 1: a full fish splash).
//
const BUBBLE_WAVE = 0.04
//
// A seep's drop rings the lake DRIP_WAVE as hard as a fish's splash; none
// of the falling stones comes down within CRUMBLE_SPARE px of the trumpeter.
//
const DRIP_WAVE = 0.25
const CRUMBLE_SPARE = 70
//
// Every VISIT_EVERY..+RANGE s a runner is sent out onto the lake's left
// bank, VISIT_IN..+RANGE px short of its edge (one on the bank's run, else
// one out of sight, coming in by the way in: Runner.entrySpot) — for the
// lurker to pounce on.
//
const VISIT_EVERY = 10
const VISIT_EVERY_RANGE = 10
const VISIT_IN = 20
const VISIT_IN_RANGE = 70
const HAGGY_SEED = 4711
const HAGGY_AT = { x: 0.6, y: 0.3 }
const EYE_REACH = 260
const MENU_ROOTS = 'cave0-menu-stalk-roots'
const bakedFor = new WeakMap()

/**
 * Creates the backdrop for a screen size (baking it on first use).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.width - Screen width
 * @param {number} cfg.height - Screen height
 * @param {string} [cfg.bakeScope] - The bake store's folder its screen-sized bakes are kept in (bake-cache.js: its tiles under their sprites' names, its roots' bakes tagged by the screen's size; none: not kept)
 * @param {(strength: number, near: number, x: number) => void} [cfg.onSplash] - A fish broke the lake's surface (its strength, how loud it is heard: 0 … 1, see SPLASH_HEAR, its world X), to be heard as in the level
 * @param {(r: number, near: number, x: number) => void} [cfg.onBubble] - A bubble popped on the surface (its radius, how loud it is heard, its world X), to be heard as in the level
 * @param {(ear: Object, x: number, y: number) => void} [cfg.onDrip] - A seep's drop fell at a world point (the point it is heard from), to be heard as in the level
 * @param {(near: number, x: number) => void} [cfg.onBreak] - Little stones come off the ceiling (how loud it is heard, its world X), to be heard as in the level
 * @param {(near: number, x: number) => void} [cfg.onSnap] - The lurker's jaws snapped shut on a runner (how loud it is heard, its world X), to be heard as in the level
 * @param {(near: number, x: number) => void} [cfg.onSnapUnder] - Its jaws snapped at a fish under the water (how loud it is heard, its world X), to be heard as in the level (dull, through the water)
 * @param {(near: number, strength: number, time: number, x: number) => void} [cfg.onCrunch] - The climber's jaws work on a runner (how loud it is heard, 1: a bite or less: a chew, how long they take, its world X), to be heard as in the level
 * @param {(near: number, x: number) => void} [cfg.onGrip] - A hand of the climber took a hold (how loud it is heard, its world X), to be heard as in the level
 * @returns {Object} Backdrop instance
 */
export function create(cfg) {
  const { k } = cfg
  const w = Math.max(MIN_SCREEN_PX, Math.round(cfg.width))
  const h = Math.max(MIN_SCREEN_PX, Math.round(cfg.height))
  const place = placement(w, h)
  const ready = Atlas.isLoaded()
  const lake = ready ? CaveLake.create(k) : null
  const pads = lake ? Pads.create({ k, lake }) : null
  const world = { left: place.x1, top: place.y1, right: place.x2, bottom: place.y2 }
  const ear = { ...earSpot(), view: world }
  const inst = {
    k,
    place,
    world,
    tiles: bake(k, w, h, place, cfg.bakeScope ?? null),
    bakeScope: cfg.bakeScope ?? null,
    bakeTag: `-${w}x${h}`,
    front: ready ? Front.create(k) : null,
    lake,
    fish: lake ? Fish.createAll(k, lake) : [],
    striders: lake ? Strider.createAll(k, lake, [Pads.crownSpan(pads)]) : [],
    strideFears: [],
    pads,
    bubbles: lake ? Bubbles.create({ k, lake, onPop: (x, r) => bubblePop(lake, cfg.onBubble, ear, x, r) }) : null,
    fishMouths: [],
    lurker: lake ? Lurker.create({ k, lake }) : null,
    trumpet: lake ? Trumpet.create({ k, lake }) : null,
    lantern: ready ? createLantern(k) : null,
    bridge: null,
    seeps: ready ? Seeps.create(k) : null,
    seepDrip: null,
    crumble: null,
    visitIn: VISIT_EVERY,
    fishCtx: null,
    lurkerCtx: null,
    trumpetCtx: null,
    trumpetDraw: null,
    lakeSky: { x1: Math.max(Layout.LAKE_X1, place.x1), x2: Math.min(Layout.LAKE_X2, place.x2), y1: Layout.LAKE_SURFACE_Y - LAKE_SKY_TOP, y2: Layout.LAKE_SURFACE_Y - LAKE_SKY_LOW },
    runners: ready ? Runner.createAll(k, null, true) : [],
    haggy: ready ? Haggy.create({ k, seed: HAGGY_SEED, at: { x: place.x1 + (place.x2 - place.x1) * HAGGY_AT.x, y: place.y1 + (place.y2 - place.y1) * HAGGY_AT.y } }) : null,
    haggyCtx: null,
    runnerPrey: [],
    brushers: Brushers.create(),
    eyes: [],
    roots: null,
    haggyDare: HaggyPrey.createDare(),
    beastAt: { x: 0, y: 0 },
    ear,
    fireflies: Fireflies.create({
      k,
      bounds: { x1: place.x1, y1: place.y1, x2: place.x2, y2: Math.min(place.y2, Layout.LAKE_SURFACE_Y - WATER_CLEAR) },
      count: FIREFLY_COUNT,
      isOpen: ready ? isOpenAir : undefined
    })
  }
  inst.fishCtx = { prey: [], swarmPrey: [], swarm: null, threats: [], school: inst.fish, dread: inst.lurker && Lurker.headOf(inst.lurker), onCatch: prey => Fireflies.eat(inst.fireflies, prey, inst.lakeSky), onSplash: (x, strength) => splash(inst, cfg.onSplash, x, strength) }
  ready && createEyes(inst)
  inst.lantern && Fireflies.setNest(inst.fireflies, Lantern.holes(inst.lantern))
  Fireflies.setPerch(inst.fireflies, { pick: (x, y, r) => perchPick(inst, x, y, r), at: (i, spot, out) => StalkEye.landingAt(inst.eyes[i], spot, out), shake: (i, hard) => StalkEye.shake(inst.eyes[i], hard) })
  ready && createRoots(inst)
  lake && createLakeLife(inst, cfg)
  inst.haggy && createHaggyLife(inst, cfg.onCrunch, cfg.onGrip)
  return inst
}

/**
 * Frees the backdrop's baked tiles on this engine (the menu is left for a
 * level: screen-sized textures the level never draws); the next create()
 * or prewarm() bakes them again.
 * @param {Object} k - Kaplay instance
 */
export function release(k) {
  bakedFor.get(k)?.forEach(names => names.forEach(name => unloadSprite(k, name)))
  bakedFor.delete(k)
  StalkRoots.release(k, MENU_ROOTS)
}

/**
 * Bakes the backdrop ahead of time (under the boot loader) so the menu
 * only reuses loaded sprites.
 * @param {Object} k - Kaplay instance
 * @param {number} width - Screen width
 * @param {number} height - Screen height
 * @param {string} [bakeScope] - As create's cfg.bakeScope
 */
export async function prewarm(k, width, height, bakeScope) {
  if (Atlas.isLoaded()) await Backdrop.prewarm({ w: width, h: height }, true)
  if (k.canvas.isConnected) create({ k, width, height, bakeScope })
}

/**
 * Moves the living parts: the runners scurry (one sent to the lake's edge
 * now and then; they flee the climber), the climber roams and hunts them,
 * fireflies wander, the dry mushroom settles, the lake's
 * life goes on (updateLakeLife).
 * @param {Object} inst - Backdrop instance
 */
export function onUpdate(inst) {
  inst.lake && sendVisitor(inst)
  inst.runners.forEach(runner => Runner.onUpdate(runner, null, null, inst.haggy && Haggy.nearestTo(inst.haggy, runner.pos, inst.beastAt)))
  inst.haggy && updateHaggy(inst)
  Fireflies.onUpdate(inst.fireflies)
  inst.lantern && Lantern.onUpdate(inst.lantern, null)
  inst.lake && updateLakeLife(inst)
  brushPlants(inst)
  inst.eyes.forEach(eye => StalkEye.onUpdate(eye))
}

/**
 * Draws the picture's back, what lives behind its soil (drawUnderSoil), its
 * soil, then what lives over it (drawWorldLife) — always all of it, opaque:
 * the menu fades it in and out whole under a veil.
 * @param {Object} inst - Backdrop instance
 */
export function onDraw(inst) {
  drawTiles(inst, BACK)
  inWorld(inst, drawUnderSoil)
  drawTiles(inst, SOIL)
  inWorld(inst, drawWorldLife)
}
function drawTiles(inst, layer) {
  inst.tiles.forEach(tile => inst.k.drawSprite({ sprite: tile.name + layer, pos: inst.k.vec2(tile.x, 0) }))
}
//
// Runs a draw pass in the level's world placed on the screen the way the
// picture is.
//
function inWorld(inst, draw) {
  const k = inst.k
  const { place } = inst
  k.pushTransform()
  k.pushScale(k.vec2(place.scale, place.scale))
  k.pushTranslate(k.vec2(-place.x1, -place.y1))
  draw(inst)
  k.popTransform()
}
//
// Behind the soil, in the level's order: the fish (far to near) and the sand they spill, the
// runners (behind the soil and its plants: they run behind the leaves),
// what of the climber is behind the rock, the pad plant's stems, the
// trumpeter, the lurker (all of it while its head is under the water or
// among the bank's plants), the stones falling into the lake.
//
function drawUnderSoil(inst) {
  const view = inst.world
  //
  // The stones on the ground first: under every animal, as in the level.
  //
  inst.front && Front.onDraw(inst.front, view, Front.FRONT_PART.STONES)
  inst.fish.sort((a, b) => Fish.depth(b) - Fish.depth(a))
  inst.fish.forEach(fish => Fish.onDraw(fish, view))
  inst.fish.forEach(fish => Fish.onDrawSand(fish))
  inst.runners.forEach(runner => Runner.onDraw(runner, view))
  inst.haggy && Haggy.onDrawBehind(inst.haggy)
  if (!inst.lake) return
  Pads.onDraw(inst.pads, view)
  Trumpet.onDraw(inst.trumpet, view, inst.trumpetDraw)
  Lurker.onDrawRosette(inst.lurker, view)
  Lurker.onDraw(inst.lurker, view, drawHeldRunner, false)
  Lurker.isOut(inst.lurker) && Lurker.amongPlants(inst.lurker) && Lurker.onDraw(inst.lurker, view, drawHeldRunner, true)
  Crumble.onDraw(inst.crumble)
}
function drawHeldRunner(prey, at, angle, size) {
  prey.runner && Runner.drawHeld(prey.runner, at, angle, size)
}
//
// Over the soil, in the level's order: the bed's plants, the lake's sand and algae, the dry mushroom,
// the seeps' drops, the roots and the seeps in the soil, the lake's water and what is on it, the
// stalk-eyes, the mushroom's light, the plants painted into the rock again (over all that lives
// behind them), the fireflies, the plants and the big stones in front,
// the climber — and the lurker's head out of the water (not among the
// bank's plants) over all of it, the glow of the seeps' drops last.
//
function drawWorldLife(inst) {
  inst.front && Front.onDraw(inst.front, inst.world, Front.FRONT_PART.BED_PLANTS)
  inst.lake && CaveLake.onDrawSand(inst.lake)
  inst.lake && CaveLake.onDrawAlgae(inst.lake)
  inst.lantern && Lantern.onDraw(inst.lantern)
  inst.seepDrip && Drip.onDraw(inst.seepDrip)
  inst.roots && StalkRoots.onDrawNet(inst.roots)
  inst.seeps && Seeps.onDraw(inst.seeps, inst.world)
  inst.front && Front.onDrawBehind(inst.front, inst.world)
  inst.lake && drawLake(inst)
  inst.eyes.forEach(eye => StalkEye.draw(eye))
  drawLights(inst)
  inst.front && Front.onDraw(inst.front, inst.world, Front.FRONT_PART.ROCK_PLANTS)
  Fireflies.onDraw(inst.fireflies, inst.world.top, inst.world.bottom)
  inst.front && Front.onDraw(inst.front, inst.world, Front.FRONT_PART.PLANTS)
  inst.haggy && Haggy.onDraw(inst.haggy, HaggyPrey.onDraw)
  inst.lake && Lurker.isOut(inst.lurker) && !Lurker.amongPlants(inst.lurker) && Lurker.onDraw(inst.lurker, inst.world, drawHeldRunner, true)
  inst.seepDrip && Drip.onDrawGlow(inst.seepDrip)
}
//
// The dry mushroom's light with its fireflies going in and out of it.
//
function drawLights(inst) {
  if (!inst.lantern) return
  Lantern.onDrawGlow(inst.lantern, inst.world)
  Fireflies.onDrawNest(inst.fireflies, inst.world.top, inst.world.bottom)
}
//
// The lake as in the level (its fish are under the soil, its algae with
// it): the see-through water, then on it the fish's splashes, the
// bubbles, the lurker's splashes, the striders' ripples, the pad plant's
// leaves and the striders.
//
function drawLake(inst) {
  const view = inst.world
  CaveLake.onDraw(inst.lake, view)
  Trumpet.onDrawShine(inst.trumpet, view)
  inst.fish.forEach(fish => Fish.onDrawSplash(fish))
  Bubbles.onDraw(inst.bubbles, view)
  Crumble.onDrawSplash(inst.crumble)
  Lurker.onDrawSplash(inst.lurker)
  inst.striders.forEach(strider => Strider.onDrawWater(strider, view))
  Pads.onDrawCrown(inst.pads, view)
  inst.striders.forEach(strider => Strider.onDraw(strider, view))
}
//
// Everything that grows gives way to the animals going through it, as in
// the level: the stalk-eyes, the small plants, the lake's algae.
//
function brushPlants(inst) {
  const dt = inst.k.dt()
  const { brushers } = inst
  Brushers.begin(brushers)
  Brushers.addRunners(brushers, inst.runners, dt)
  Brushers.addFish(brushers, inst.fish, dt)
  inst.lake && Brushers.addLake(brushers, inst.striders, inst.lurker, inst.trumpet, dt)
  inst.haggy && Brushers.addClimber(brushers, inst.haggy, dt)
  inst.eyes.forEach(eye => StalkEye.brush(eye, brushers.bodies, dt))
  inst.front && Front.onUpdate(inst.front, brushers.bodies, dt)
  inst.lake && CaveLake.brush(inst.lake, brushers.bodies, dt)
}
//
// The stalk-eye nearest a point within r px that a firefly may settle on and
// that is in view (-1: none).
//
function perchPick(inst, x, y, r) {
  const { world } = inst
  let best = -1
  let near = r
  inst.eyes.forEach((host, i) => {
    const { eye } = host
    const inView = eye.x >= world.left && eye.x <= world.right && eye.y >= world.top && eye.y <= world.bottom
    const d = Math.hypot(eye.x - x, eye.y - y)
    if (!inView || d > near || !StalkEye.canHost(host)) return
    near = d
    best = i
  })
  return best
}
//
// Something broke the surface: waves run off from it, and it is heard as
// in the level (see SPLASH_HEAR; nothing to hear while baking ahead).
//
function splash(inst, onSplash, x, strength) {
  CaveLake.disturb(inst.lake, x, strength)
  onSplash?.(strength, heardBy(inst.ear, x, Layout.LAKE_SURFACE_Y), x)
}
//
// A seep's drop has fallen: heard as in the level, on the lake its surface
// rings.
//
function seepHit(inst, onDrip, x, y) {
  y === Layout.LAKE_SURFACE_Y && CaveLake.disturb(inst.lake, x, DRIP_WAVE)
  onDrip?.(inst.ear, x, y)
}
//
// A bubble popped on the surface: a tiny ripple there, heard as in the
// level.
//
function bubblePop(lake, onBubble, ear, x, r) {
  CaveLake.disturb(lake, x, r * BUBBLE_WAVE)
  onBubble?.(r, heardBy(ear, x, Layout.LAKE_SURFACE_Y), x)
}
//
// The hero's middle, were he on the platform EAR_ON.
//
function earSpot() {
  const { x1, x2, y } = Layout.PLATFORMS.find(p => p.id === EAR_ON)
  return { x: (x1 + x2) / 2, y: y - Layout.HERO_FEET_DY }
}
//
// How loud a sound at a world point is heard (see SPLASH_HEAR): 1 at the ear.
//
function heardBy(ear, x, y) {
  return Hearing.nearOf(ear, x, y, SPLASH_HEAR)
}
//
// The lake's life as in the level: the fish hunt the yellow fireflies, the
// trumpeter catches them leaping, the lurker hunts the runners at the
// bank's edge, the striders shy from all
// that moves near the water and line up now and then.
//
function updateLakeLife(inst) {
  CaveLake.onUpdate(inst.lake)
  Drip.onUpdate(inst.seepDrip, inst.k.dt())
  Crumble.onUpdate(inst.crumble, inst.world, inst.k.dt())
  const ctx = inst.fishCtx
  ctx.prey.length = 0
  Fireflies.forEachLit(inst.fireflies, f => ctx.prey.push(f))
  inst.fish.forEach(fish => Fish.onUpdate(fish, ctx))
  Trumpet.onUpdate(inst.trumpet, inst.trumpetCtx)
  Bubbles.onUpdate(inst.bubbles, Fish.swimmingMouths(inst.fish, inst.fishMouths))
  Lurker.onUpdate(inst.lurker, inst.lurkerCtx)
  Pads.onUpdate(inst.pads)
  const fears = inst.strideFears
  fears.length = 0
  inst.runners.forEach(runner => fears.push(runner.pos))
  inst.fish.forEach(fish => {
    const head = Fish.surfacePoint(fish)
    head && fears.push(head)
  })
  const lurker = Lurker.surfacePoint(inst.lurker)
  lurker && fears.push(lurker)
  StriderBridge.onUpdate(inst.bridge, null)
  inst.striders.forEach(strider => Strider.onUpdate(strider, fears, inst.striders))
}
//
// The lake's creatures' contexts (no hero: nothing for them to do with
// him), its striders' row; heard through the backdrop's cfg callbacks.
//
function createLakeLife(inst, cfg) {
  const { onSplash, onSnap, onSnapUnder, onDrip, onBreak } = cfg
  inst.seepDrip = Drip.create({ k: inst.k, holes: Seeps.holes(), onHit: (x, y) => seepHit(inst, onDrip, x, y), gap: Seeps.DROP_GAP })
  inst.crumble = Crumble.create({
    k: inst.k,
    lake: inst.lake,
    spare: [Pads.crownSpan(inst.pads), { x1: inst.trumpet.x - CRUMBLE_SPARE, x2: inst.trumpet.x + CRUMBLE_SPARE }],
    onSplash: (x, strength) => splash(inst, onSplash, x, strength),
    onBreak: (x, y) => onBreak?.(heardBy(inst.ear, x, y), x)
  })
  inst.bridge = StriderBridge.create({ k: inst.k, striders: inst.striders, from: Pads.crownLine(inst.pads).span().x2, to: Layout.BANK_TIP_X2, stop: inst.trumpet.x })
  inst.lurkerCtx = {
    ...Fish.forLurker(inst.fish),
    hero: null,
    sinking: null,
    runners: inst.runners,
    runnerAbout: Runner.isAbout,
    onSeize: prey => seizeRunner(inst, onSnap, prey),
    onSwallow: prey => prey.runner && Runner.free(prey.runner),
    onSplash: x => splash(inst, onSplash, x, LURKER_SPLASH),
    onDrip: x => splash(inst, onSplash, x, DRIP_SPLASH),
    onLungeSnap: at => onSnapUnder?.(heardBy(inst.ear, at.x, at.y), at.x)
  }
  inst.trumpetCtx = {
    school: inst.fish,
    headOf: Fish.swimmingHead,
    leapOf: Fish.swarmLeapingHead,
    tailOf: Fish.leapingTail,
    landingOf: Fish.leapLandingX,
    seizeFish: Fish.seize,
    holdFish: Fish.hold,
    onCatch: fish => eatFish(inst, onSplash, fish),
    onSpit: () => {}
  }
  inst.trumpetDraw = { hero: () => {}, fish: fish => Fish.onDraw(fish, inst.world, true) }
}
//
// The climber's life as in the level, with only the runners to feel for:
// one it catches is gone from its run, held while it is eaten (its time
// away starts once its last piece is swallowed: Haggy.SWALLOW_TIME), back
// at once if it is let go whole; its jaws and its hands are
// heard as in the level, wherever in the view (see SPLASH_HEAR).
//
function createHaggyLife(inst, onCrunch, onGrip) {
  inst.runnerPrey = inst.runners.map(HaggyPrey.create)
  inst.haggyCtx = {
    view: inst.world,
    prey: [],
    onEat: () => {},
    beings: [],
    onSeize: prey => Runner.hold(prey.runner, Runner.entrySpot(), () => null),
    onJaws: (prey, strength, x, y) => onCrunch?.(heardBy(inst.ear, x, y), strength, HaggyPrey.crunchTime(strength), x),
    onBite: prey => eatRunner(inst, prey),
    onDrop: (prey, x, y) => Runner.release(prey.runner, { x, y }),
    onGrip: (x, y) => onGrip?.(heardBy(inst.ear, x, y), x)
  }
}
function eatRunner(inst, prey) {
  Haggy.bitesLeft(inst.haggy) > 0 || Runner.free(prey.runner, Haggy.SWALLOW_TIME)
  return true
}
//
// The climber: the runners about are told to it (what it may touch and
// feel running; now and then one dares run right up to it), then it goes
// on.
//
function updateHaggy(inst) {
  const ctx = inst.haggyCtx
  for (let i = 0; i < inst.runners.length; i++) HaggyPrey.setBeing(ctx.beings, i, Runner.isAbout(inst.runners[i]) ? inst.runners[i].pos : null, HaggyPrey.RUNNER_R, inst.runnerPrey[i])
  HaggyPrey.onUpdateDare(inst.haggyDare, inst.k.dt(), inst.haggy, inst.runners)
  Haggy.onUpdate(inst.haggy, ctx)
}
//
// The lurker's jaws snapped shut on a runner: heard as in the level (as far
// as a splash), the runner held till it is swallowed (onSwallow) —
// whether it was taken (one no longer about is a miss, see the lurker's
// MISS_TRIES).
//
function seizeRunner(inst, onSnap, prey) {
  if (!prey.runner || !Runner.isAbout(prey.runner)) return false
  onSnap?.(heardBy(inst.ear, prey.runner.pos.x, prey.runner.pos.y), prey.runner.pos.x)
  Runner.hold(prey.runner, Runner.entrySpot(), () => null)
  return true
}
//
// The trumpeter has eaten a fish: it is gone (to swim back in later), with
// a soft gulp.
//
function eatFish(inst, onSplash, fish) {
  Fish.eat(fish)
  splash(inst, onSplash, inst.trumpet.x, GULP_SPLASH)
}
//
// The stalk-eyes standing within EYE_REACH px of the rect shown, as the
// level makes them (drawn by the backdrop: none of their own layers).
//
function createEyes(inst) {
  const near = Layout.STALK_EYES.filter(spot => !spot.pit && spot.x > inst.world.left - EYE_REACH && spot.x < inst.world.right + EYE_REACH)
  inst.eyes = near.map(spot => createEye(inst, spot)).filter(eye => eye.y > inst.world.top - EYE_REACH && eye.y < inst.world.bottom + EYE_REACH)
}
//
// The level's root system with all that runs into it, baked now for the
// rect shown only (MENU_ROOTS).
//
function createRoots(inst) {
  const getView = () => inst.world
  inst.roots = StalkRoots.createNet({ k: inst.k, getView, drawn: false, sprite: MENU_ROOTS, clip: { x1: inst.world.left, y1: inst.world.top, x2: inst.world.right, y2: inst.world.bottom }, bakeScope: inst.bakeScope ?? undefined, bakeTag: inst.bakeTag })
  RootSystem.create({ k: inst.k, net: inst.roots, getView, getHeroPos: noHero, drawn: false })
  StalkRoots.prepare(inst.roots)
}
function createEye(inst, spot) {
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  return StalkEye.create({
    k: inst.k,
    x: spot.x,
    y: Ground.topAt(floor, spot.x),
    scale: spot.scale,
    seed: spot.seed,
    sleeps: spot.sleeps,
    gentle: spot.gentle,
    watchful: Boolean(spot.guard),
    heedNear: noMotion,
    motionNear: (x, y, r) => runnersMoving(inst, x, y, r),
    findSight: (x, y, r, out) => runnerSeen(inst, x, y, r, out),
    findPrey: noPrey,
    shapeOf: noShape,
    onCatch: noCatch,
    onLetGo: noCatch,
    groundAt: x => (Ground.walkOn(floor, x) === null ? null : Platform.surfaceAt(floor, x)),
    getView: () => inst.world,
    drawn: false
  })
}
//
// What a stalk-eye of the backdrop feels move near it (the runners'
// paces, px/s) and sees (the nearest runner about, written to out): no
// hero, nothing it may catch.
//
function runnersMoving(inst, x, y, r) {
  let sum = 0
  for (let i = 0; i < inst.runners.length; i++) {
    const runner = inst.runners[i]
    Runner.isAbout(runner) && Math.hypot(runner.pos.x - x, runner.pos.y - y) <= r && (sum += runner.speed)
  }
  return sum
}
function runnerSeen(inst, x, y, r, out) {
  let near = Infinity
  for (let i = 0; i < inst.runners.length; i++) {
    const runner = inst.runners[i]
    const d = Runner.isAbout(runner) ? Math.hypot(runner.pos.x - x, runner.pos.y - y) : Infinity
    if (d >= near) continue
    near = d
    out.x = runner.pos.x
    out.y = runner.pos.y
  }
  return near <= r
}
function noMotion() {
  return 0
}
function noPrey() {
  return null
}
function noShape() {
  return false
}
function noCatch() {}
function noHero() {
  return null
}
//
// Now and then a runner runs out onto the lake's left bank, near its edge.
//
function sendVisitor(inst) {
  inst.visitIn -= inst.k.dt()
  if (inst.visitIn > 0) return
  inst.visitIn = VISIT_EVERY + Math.random() * VISIT_EVERY_RANGE
  const x = Layout.BANK_TIP_X - VISIT_IN - Math.random() * VISIT_IN_RANGE
  const spot = { x, y: Ground.topAt(Layout.lakeFloor(), x) }
  const about = inst.runners.filter(Runner.isAbout)
  if (about.some(runner => Runner.sendTo(runner, spot))) return
  const view = inst.world
  const away = about.find(r => r.pos.x < view.left || r.pos.x > view.right || r.pos.y < view.top || r.pos.y > view.bottom)
  away && Runner.comeFrom(away, Runner.entrySpot(), spot)
}
//
// The dry mushroom on its platform (its crumbs and dust come to rest on
// that platform's soil).
//
function createLantern(k) {
  const p = Layout.PLATFORMS.find(q => q.id === Layout.LANTERN.on)
  return Lantern.create({ k, x: Layout.LANTERN.x, y: Lantern.footYOn(p, Layout.LANTERN.x), groundAt: x => Platform.surfaceAt(p, x) })
}
//
// Open air for the fireflies: clear of the soil and the water by
// FIREFLY_PAD px.
//
function isOpenAir(x, y) {
  return Surface.isOpenAir(x, y, FIREFLY_PAD)
}
//
// World → screen, one to one: the shown rect is the screen's size, placed
// so FOCUS_X sits at FOCUS_SHARE of its width and FOCUS_Y at FOCUS_Y_SHARE
// of its height (kept in the world; centred on it where the screen is the
// bigger).
//
function placement(w, h) {
  const x1 = keptIn(FOCUS_X - w * FOCUS_SHARE, w, Layout.WORLD_W)
  const y1 = keptIn(FOCUS_Y - h * FOCUS_Y_SHARE, h, Layout.WORLD_H)
  return { scale: 1, x1, y1, x2: x1 + w, y2: y1 + h }
}
function keptIn(from, size, worldSize) {
  return size >= worldSize ? (worldSize - size) / 2 : Math.max(0, Math.min(worldSize - size, from))
}
//
// Screen-wide columns, each under the texture limit, painted at screen
// resolution; once per live k and size (their sprite names kept per size,
// for release()).
//
//
// The picture's tiles (each its back and its soil, sprites named by the
// screen's size): kept between visits in `scope` under their sprites'
// names — taken from there, not painted.
//
function bake(k, w, h, place, scope) {
  const key = `${w}x${h}`
  const tiles = []
  const count = Math.ceil(w / TILE_MAX)
  const tileW = Math.ceil(w / count)
  for (let i = 0; i < count; i++) tiles.push({ name: `${SPRITE_PREFIX}${key}-${i}`, x: i * tileW, w: Math.min(tileW, w - i * tileW) })
  if (bakedFor.get(k)?.has(key) || !Atlas.isLoaded()) return tiles
  tiles.forEach((tile, i) => {
    k.loadSprite(tile.name + BACK, keptTile(scope, tile.name + BACK) ?? paintBack(scope, tile, h, place, i))
    k.loadSprite(tile.name + SOIL, keptTile(scope, tile.name + SOIL) ?? paintSoil(scope, tile, h, place, i))
  })
  Backdrop.release()
  bakedFor.has(k) || bakedFor.set(k, new Map())
  bakedFor.get(k).set(key, tiles.flatMap(tile => [tile.name + BACK, tile.name + SOIL]))
  return tiles
}
//
// A tile's canvas, its context set to paint the world into it.
//
function keptTile(scope, name) {
  return scope ? BakeCache.image(scope, name) : null
}
function paintBack(scope, tile, h, place, i) {
  const back = tileCanvas(tile, h, place)
  Backdrop.paintBackdrop(back.ctx, place)
  applyForestFilmGrainToCanvas(back.canvas, GRAIN_SEED + i)
  scope && BakeCache.keepImage(scope, tile.name + BACK, back.canvas)
  return back.canvas
}
function paintSoil(scope, tile, h, place, i) {
  const soil = tileCanvas(tile, h, place)
  Scene.paintTerrain(soil.ctx, place, true)
  applyForestFilmGrainToCanvas(soil.canvas, GRAIN_SEED + i)
  scope && BakeCache.keepImage(scope, tile.name + SOIL, soil.canvas)
  return soil.canvas
}
function tileCanvas(tile, h, place) {
  const canvas = document.createElement('canvas')
  canvas.width = tile.w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.translate(-tile.x, 0)
  ctx.scale(place.scale, place.scale)
  ctx.translate(-place.x1, -place.y1)
  return { canvas, ctx }
}
