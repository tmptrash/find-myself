import { CFG } from '../../../cfg.js'
import * as Hero from '../../../components/hero.js'
import * as Lake from '../../../components/lake.js'
import * as Sound from '../../../utils/sound.js'
import { getRGB } from '../../../utils/helper.js'
import { hiddenBottom, pageHeight } from '../../../utils/page-size.js'
import { isTouchDevice } from '../../../utils/touch-input.js'
import * as EyeFlower from './eye-flower.js'
import * as RootTunnel from './root-tunnel.js'
import * as ForestCamera from '../utils/forest-camera.js'
import * as ForestFootParticles from '../utils/forest-foot-particles.js'
import * as SoilCrumbs from '../utils/forest-soil-crumbs.js'
import * as CavePeek from '../../cave/components/cave-peek.js'
import { FOREST_PAL, forestRgb } from '../utils/forest-palette.js'
//
// Scripted end of the forest level: the hero lands on the lake island, the
// eye-flower notices him, whips its tentacles around him, hoists him up,
// hesitates, then yanks him into a crack its vines tear open in the island —
// itself it stays up there, bent over the hole, its tentacles paid out after him.
// The vines drag him a short way down the fresh tunnel, slanting under the
// lake, toward the cave that lies under it (CavePeek — the cave level's
// start, never drawn before the ground tears, there from then on, so the
// camera following him down shows it under the tunnel); its floor gives
// way, the vines let go, he drops onto the cave ledge beside the dim
// lantern mushroom — the very spot the cave level starts him at — and the
// level fades out; the caller moves on to the cave.
//
// Beats in order (seconds). The strike lasts until every tentacle holds
// (or its timeout), the rest are fixed. It notices him for no longer than its vines take to stir: he must not stand there waiting.
//
const BEAT = {
  AWARE: 'aware',
  STRIKE: 'strike',
  SQUEEZE: 'squeeze',
  LIFT: 'lift',
  HOLD: 'hold',
  PULL: 'pull',
  DESCEND: 'descend',
  BREAK: 'break',
  FALL: 'fall',
  LAND: 'land',
  FADE: 'fade',
  DONE: 'done'
}
const AWARE_SEC = 0.06
const STRIKE_MAX_SEC = 0.9
const SQUEEZE_SEC = 0.22
const LIFT_SEC = 0.95
const HOLD_SEC = 0.45
const PULL_SEC = 0.24
const DESCEND_SEC = 1.5
const BREAK_SEC = 0.45
const LAND_SEC = 1.2
const FADE_SEC = 1.1
const FALL_GRAVITY = CFG.game.gravity
const MAX_DT = 1 / 20
//
// Hero body centre sits below his sprite centre (same offset the flower aims at).
//
const HERO_CENTER_DY = 12
const HERO_FOOT_DY = 38
//
// The vines pinch him right where they are wound round him (EyeFlower.gripWidth), the harder the harder they pull:
// PINCH of his width. He is never drawn out longer. Landed, he is squashed down
// for a moment (`squash`: wider by it, lower by SQUASH_Y_GAIN of it).
//
const PINCH = { [BEAT.SQUEEZE]: 0.2, [BEAT.LIFT]: 0.22, [BEAT.HOLD]: 0.26, [BEAT.PULL]: 0.34, [BEAT.DESCEND]: 0.34, [BEAT.BREAK]: 0.3 }
const SQUASH_Y_GAIN = 1.3
const SQUASH_SPRING = { k: 260, c: 14 }
const SQUEEZE_KICK = 1.6
//
// Lift: the body is hoisted on a soft spring (slow start, slight overshoot,
// late settle) over the hole, a little nearer the plant; it dangles like a pendulum and
// kicks now and then while held.
//
const LIFT_H = 74
const LIFT_TOWARD_PLANT = 12
const LIFT_SPRING = { k: 40, c: 9 }
const HOLD_RISE = 8
const SWING_SPRING = { k: 60, c: 4 }
const SWING_FROM_VX = 0.004
const STRUGGLE_GAP_MIN = 0.16
const STRUGGLE_GAP_RANGE = 0.18
const STRUGGLE_KICK = 2.2
const HOLD_TREMBLE_PX = 1.6
const PULL_ANGLE_DAMP = 18
//
// Pull: cubic ease-in toward the crack (slow first frames, violent end), until his sprite centre is half a body below the
// soil line.
//
const PULL_SINK_FRAC = 0.5
//
// Descent: the vines drag him down the winding tunnel in DESCEND_JERKS tugs
// (each takes him its whole share within DESCEND_PULL of its time, then he
// slips back DESCEND_SLIP of it as they take a new hold; the plant up there
// heaves with each, crumbs fly off the lip) while he sways, to just above its end.
//
const DESCEND_JERKS = 3
const DESCEND_PULL = 0.68
const DESCEND_SLIP = 0.16
const DESCEND_SWAY = 0.1
const DESCEND_SWAY_SPEED = 6.5
const HERO_END_ABOVE_BOTTOM = 30
//
// Tunnel: kept clear of the island ends so it never cuts the lake water;
// it runs TUNNEL_DEPTH down, slanting TUNNEL_LEAN_PX toward the lake deep
// under its bed, so the cave that opens at its end lies inside the view
// (the playfield's left edge is close to the island). Its left clear keeps
// it 30 px further from that edge than it first did, with the island grown
// and the bush moved right (eye-flower.js), out from under a phone's
// camera cut-out held sideways. The ground may tear at HOLES places evenly between the two, each with a tunnel made
// beforehand (root-tunnel.js): the one nearest to where he lands opens.
//
const TUNNEL_EDGE_CLEAR = 120
const TUNNEL_SHORE_CLEAR = 45
const HOLES = 3
const TUNNEL_DEPTH = 190
const TUNNEL_LEAN_PX = 80
const TUNNEL_LEAN_DIR = 1
const DEEP_EARTH_PAD = 80
const DEEP_EARTH_ASIDE = 100
//
// Break-through: his struggle hangs him at the end while the floor gives
// way. He then falls freely onto the ledge, drifting over to the cave's start
// spot on the way, and lands with a squash, eyes open.
//
const BREAK_WIGGLE = 0.08
const BREAK_WIGGLE_SPEED = 18
const BREAK_SHAKE = 4
const BREAK_SHAKE_SEC = 0.35
const LAND_SQUASH_KICK = 2.4
const LAND_DUST_MULT = 1.4
const TUNNEL_SEED = 52021
const TUNNEL_OPEN_SEC = 0.16
const GROUND_BELOW_WATER = 9
//
// Camera follows him down once he passes this fraction of the view height,
// on a soft spring, up to a cap. The view is what is seen of it: an
// iPhone's browser lays its own bar over the page's bottom (hiddenBottom),
// and he went down under the ground right behind it.
//
const CAM_FOLLOW_FRAC = 0.6
const CAM_DROP_MAX = 360
const CAM_SPRING = { k: 30, c: 11 }
const CAM_PEEK_PAD = 30
//
// The island stands by the playfield's left edge: on a phone held sideways
// the plant and the hero were right behind its camera's cut-out. On a touch
// device the camera turns aside to them as the plant notices him, over
// CAM_ASIDE_SEC s, to have the hole (then the spot he falls to, passed over
// to at CAM_ASIDE_EASE per second) CAM_ASIDE_AT of the view from its left.
//
const CAM_ASIDE_SEC = 0.9
const CAM_ASIDE_EASE = 3
const CAM_ASIDE_AT = 0.4
//
// Earth bursts (forest-soil-crumbs.js): a big one as the feet break the ground
// and a small one off the hole's lip at every tug on him. The cones lean a little
// toward the open lake (the island runs out to the right): some of the earth
// comes down on the island's stones, some back into the hole, the rest in the
// water.
//
const SOIL_BURST = { halfW: 14, count: 58, speedMin: 170, speedRange: 380, sizeMin: 2.5, sizeRange: 5, spreadDeg: 58, tiltDeg: 16, drag: 0.8 }
const STONE_BURST = { halfW: 10, count: 14, speedMin: 200, speedRange: 360, sizeMin: 5, sizeRange: 4.5, spreadDeg: 50, tiltDeg: 14, drag: 0.9 }
const LIP_BURST = { halfW: 24, count: 11, speedMin: 80, speedRange: 170, sizeMin: 2.5, sizeRange: 3.5, spreadDeg: 62, tiltDeg: 10, drag: 0.7 }
const STAB_BURST = { halfW: 5, count: 15, speedMin: 60, speedRange: 150, sizeMin: 2, sizeRange: 2.6, spreadDeg: 55, tiltDeg: 0, drag: 0.7 }
//
// A lump going into the lake lifts the water RING_REACH px to either side by
// RING_SHARE of what it pushes down: dozens of them only pushing it down sank
// the whole surface.
//
const RING_REACH = 18
const RING_SHARE = 0.5
const IMPACT_SHAKE = 8
const IMPACT_SHAKE_SEC = 0.5
const SQUEEZE_SHAKE = 2.5
const SQUEEZE_SHAKE_SEC = 0.2
//
// Until the pull the grabbed hero is drawn just behind the island (its
// front and baked greenery cover his feet, as they do while he jumps onto
// it — drawn over it he popped in front on landing), under the flower's
// front coils (eye-flower GRAB_FRONT_Z). From the pull on the tunnel layer
// draws him, the vines' coils over him. The fade covers everything
// in the level.
//
const HERO_Z = 11.78
const FADE_Z = CFG.visual.zIndex.ui * 20

/**
 * Creates the grab sequence (idle until start()).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {Object} cfg.flower - Eye-flower inst
 * @param {Object} cfg.heroInst - Hero inst
 * @param {number} cfg.earthBottomY - World Y where the playfield earth band ends
 * @param {Object} [cfg.footParticles] - Forest foot-particle pool (dust)
 * @param {function(): (Object|null)} cfg.getLake - The lake inst, once there is one
 * @param {function(number): number} cfg.groundAt - The ground's Y at a world X past the lake (Infinity: none there)
 * @param {Object} [cfg.camera] - Forest camera inst (impact shake, view height)
 * @param {Object} [cfg.sound] - Sound inst
 * @param {function(Object): void} cfg.onFinished - Called once with k after the fade-out
 * @returns {Object} Flower-grab inst
 */
export function create(cfg) {
  const { k } = cfg
  const pal = FOREST_PAL.forestEyeFlower
  const inst = {
    k,
    flower: cfg.flower,
    heroInst: cfg.heroInst,
    earthBottomY: cfg.earthBottomY,
    footParticles: cfg.footParticles,
    getLake: cfg.getLake,
    crumbs: null,
    camera: cfg.camera,
    sound: cfg.sound,
    onFinished: cfg.onFinished,
    started: false,
    beat: null,
    beatTime: 0,
    prey: { x: 0, y: 0, bodyY: 0, scale: 1, angle: 0, pinch: 0 },
    groundY: 0,
    side: 1,
    startX: 0,
    startY: 0,
    lift: { x: 0, y: 0, vx: 0, vy: 0 },
    swing: { v: 0, vel: 0 },
    squash: { v: 0, vel: 0 },
    pinch: { v: 0, vel: 0 },
    widthAt: null,
    camDrop: { v: 0, vel: 0 },
    camAside: 0,
    camAsideX: 0,
    struggleIn: STRUGGLE_GAP_MIN,
    pullFromX: 0,
    pullFromY: 0,
    descendFromY: 0,
    descendToY: 0,
    holeX: 0,
    heroX: 0,
    heroY: 0,
    inTunnel: false,
    tunnel: null,
    holes: null,
    peek: null,
    fallVy: 0,
    fallFromX: 0,
    fallFromY: 0,
    landX: 0,
    landY: 0,
    sprites: null,
    heroLegs: null,
    flipX: false,
    impactDone: false,
    tug: -1,
    holeOpening: false,
    holeOpen: 0,
    fade: null,
    soilColors: [pal.soil, pal.soilDark, pal.soilLight].map(forestRgb),
    stoneColors: [pal.stone, pal.stoneLight, pal.stoneDark].map(forestRgb),
    dustColor: forestRgb(pal.soilLight),
    fadeColor: pal.fade
  }
  inst.crumbs = SoilCrumbs.create({
    k,
    topAt: x => Math.min(EyeFlower.paintedTopY(inst.flower, x), cfg.groundAt(x)),
    waterAt: x => waterAt(inst, x),
    bedAt: x => bedAt(inst, x),
    stir: (x, strength) => stirLake(inst, x, strength),
    wallsAt: (y, out) => Boolean(inst.tunnel) && RootTunnel.wallsAt(inst.tunnel, y, out),
    waterColor: forestRgb(FOREST_PAL.waterPaint.depthDark),
    dropColor: forestRgb(pal.splash)
  })
  inst.holes = makeHoles(inst)
  inst.widthAt = y => EyeFlower.gripWidth(inst.prey.pinch, y)
  k.add([
    k.z(HERO_Z),
    {
      draw() {
        !inst.inTunnel && drawHero(inst)
      }
    }
  ])
  return inst
}

/**
 * A little earth thrown up where something is run into the ground.
 * @param {Object} inst - Flower-grab inst
 * @param {number} x - World X
 */
export function throwEarth(inst, x) {
  burstSoil(inst, x, STAB_BURST, inst.soilColors)
}

/**
 * Starts the grab on the hero who just landed on the island: takes him out of
 * physics and input, wakes the flower and picks the (still hidden) tunnel
 * nearest to him. Does nothing after the first call.
 * @param {Object} inst - Flower-grab inst
 */
export function start(inst) {
  if (inst.started) return
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.pos) return
  const flower = inst.flower
  inst.started = true
  inst.startX = char.pos.x
  inst.startY = char.pos.y
  inst.heroX = char.pos.x
  inst.heroY = char.pos.y
  inst.side = char.pos.x >= flower.baseX ? 1 : -1
  const hole = inst.holes.reduce((best, one) => (Math.abs(one.x - inst.startX) < Math.abs(best.x - inst.startX) ? one : best))
  inst.holeX = hole.x
  inst.camAsideX = inst.holeX
  inst.groundY = hole.groundY
  inst.tunnel = hole.tunnel
  inst.flipX = char.flipX
  inst.prey.scale = char.scale?.x ?? 1
  inst.sprites = heroSprites(inst, hero)
  inst.heroLegs ??= Hero.createStandLegs(inst.k)
  const bottomY = inst.groundY + TUNNEL_DEPTH
  inst.descendToY = bottomY - HERO_END_ABOVE_BOTTOM
  inst.peek = CavePeek.create({ k: inst.k, x: inst.holeX + TUNNEL_LEAN_DIR * TUNNEL_LEAN_PX, y: bottomY })
  captureHero(hero, char)
  syncPrey(inst)
  EyeFlower.startGrab(flower, inst.prey, inst.groundY, { xAt: RootTunnel.spineX.bind(null, inst.tunnel), halfAt: RootTunnel.halfWidth.bind(null, inst.tunnel) })
  setBeat(inst, BEAT.AWARE)
  inst.sound && Sound.playFlowerRustle(inst.sound)
}

/**
 * True from start() for the rest of the scene: the level must stay frozen
 * through the hand-off transition too, or its lake check would drown the
 * buried hero and restart the level.
 * @param {Object} inst - Flower-grab inst
 * @returns {boolean}
 */
export function isActive(inst) {
  return !!inst?.started
}

/**
 * Advances the sequence: hero pose first, then the flower and the tunnel,
 * so the coils and the body move in the same frame. The thrown earth moves on
 * whether the hero is grabbed or not.
 * @param {Object} inst - Flower-grab inst
 * @param {number} dt - Frame time in seconds
 */
export function onUpdate(inst, dt) {
  const step = Math.min(dt, MAX_DT)
  SoilCrumbs.onUpdate(inst.crumbs, step)
  if (!isActive(inst) || inst.beat === BEAT.DONE) return
  inst.beatTime += step
  updateBeat(inst, step)
  stepSpring(inst.squash, 0, SQUASH_SPRING, step)
  stepSpring(inst.pinch, PINCH[inst.beat] ?? 0, SQUASH_SPRING, step)
  stepSpring(inst.camDrop, camDropTarget(inst), CAM_SPRING, step)
  stepCamAside(inst, step)
  inst.holeOpen = inst.holeOpening ? Math.min(1, inst.holeOpen + step / TUNNEL_OPEN_SEC) : 0
  pinHero(inst)
  syncPrey(inst)
  EyeFlower.tickGrab(inst.flower, step)
  updateTunnel(inst, step)
}

/**
 * How far the camera follows the dragged hero below its fixed height
 * (whole px; add it to the camera Y after the regular follow).
 * @param {Object} inst - Flower-grab inst
 * @returns {number}
 */
export function cameraDropY(inst) {
  return inst?.started ? Math.round(inst.camDrop.v) : 0
}

/**
 * Turns the level's camera aside to the plant and the hero on a touch
 * device (see CAM_ASIDE_SEC): call it once the camera is placed.
 * @param {Object} inst - Flower-grab inst
 */
export function turnCamera(inst) {
  if (!inst?.camAside || !inst.camera) return
  const u = inst.camAside
  ForestCamera.turnAside(inst.camera, inst.camAsideX + inst.k.width() * (0.5 - CAM_ASIDE_AT), u * u * (3 - 2 * u))
}

//
// The places the ground may tear at, each with its tunnel, and the earth under them all.
//
function makeHoles(inst) {
  const { k, flower, earthBottomY } = inst
  const left = flower.x1 + TUNNEL_EDGE_CLEAR
  const right = flower.shoreX - TUNNEL_SHORE_CLEAR
  const places = Array.from({ length: HOLES }, (_, i) => {
    const x = Math.round(left + (right - left) * i / (HOLES - 1))
    return { x, groundY: Math.min(EyeFlower.soilLineY(flower, x), flower.waterY - GROUND_BELOW_WATER) }
  })
  const lowest = Math.max(...places.map(({ groundY }) => groundY)) + TUNNEL_DEPTH
  const y1 = Math.floor(earthBottomY)
  const deep = RootTunnel.bakeDeepEarth({
    k,
    x1: Math.floor(viewLeftAt(inst, (left + right) / 2) - DEEP_EARTH_ASIDE),
    y1,
    w: Math.ceil(k.width() + DEEP_EARTH_ASIDE * 2),
    h: Math.ceil(Math.max(CavePeek.bottomY(lowest), earthBottomY + CAM_DROP_MAX + hiddenHeight(k)) + DEEP_EARTH_PAD - y1),
    seed: TUNNEL_SEED
  })
  return places.map(({ x, groundY }) => ({
    x,
    groundY,
    tunnel: RootTunnel.create({
      k,
      x,
      groundY,
      surfaceAt: EyeFlower.surfaceY,
      surfaceTarget: flower,
      bottomY: groundY + TUNNEL_DEPTH,
      earthBottomY,
      leanDir: TUNNEL_LEAN_DIR,
      leanPx: TUNNEL_LEAN_PX,
      deep,
      drawUnder: () => CavePeek.onDraw(inst.peek),
      seed: TUNNEL_SEED + x,
      drawPrey: () => drawDragged(inst)
    })
  }))
}
//
// The world X at the view's left side once the camera stands at the island (turnCamera on a touch device).
//
function viewLeftAt({ k, camera }, holeX) {
  const half = k.width() * 0.5
  if (!camera) return holeX - half
  const isTurned = isTouchDevice()
  const aim = isTurned ? holeX + k.width() * (0.5 - CAM_ASIDE_AT) : holeX
  return Math.max(camera.minCamX - (isTurned ? camera.filmPassLeft : 0), Math.min(camera.maxCamX, aim)) - half
}

//
// Beat logic: each beat moves the hero and decides when to hand over.
//
function updateBeat(inst, step) {
  const t = inst.beatTime
  switch (inst.beat) {
    case BEAT.AWARE:
      t >= AWARE_SEC && setBeat(inst, BEAT.STRIKE)
      break
    case BEAT.STRIKE:
      (EyeFlower.isGrabHolding(inst.flower) || t >= STRIKE_MAX_SEC) && setBeat(inst, BEAT.SQUEEZE)
      break
    case BEAT.SQUEEZE:
      t >= SQUEEZE_SEC && setBeat(inst, BEAT.LIFT)
      break
    case BEAT.LIFT:
      updateLift(inst, step, 0)
      t >= LIFT_SEC && setBeat(inst, BEAT.HOLD)
      break
    case BEAT.HOLD:
      updateLift(inst, step, HOLD_RISE)
      t >= HOLD_SEC && setBeat(inst, BEAT.PULL)
      break
    case BEAT.PULL:
      updatePull(inst, step)
      break
    case BEAT.DESCEND:
      updateDescend(inst)
      break
    case BEAT.BREAK:
      updateBreak(inst)
      break
    case BEAT.FALL:
      updateFall(inst, step)
      break
    case BEAT.LAND:
      t >= LAND_SEC && setBeat(inst, BEAT.FADE)
      break
    case BEAT.FADE:
      updateFade(inst)
      break
  }
}

function setBeat(inst, beat) {
  inst.beat = beat
  inst.beatTime = 0
  const flower = inst.flower
  switch (beat) {
    case BEAT.STRIKE:
      EyeFlower.setGrabPhase(flower, EyeFlower.GRAB_PHASE.STRIKE)
      break
    case BEAT.SQUEEZE:
      inst.pinch.vel += SQUEEZE_KICK
      inst.camera && ForestCamera.triggerShake(inst.camera, SQUEEZE_SHAKE, SQUEEZE_SHAKE_SEC)
      inst.sound && Sound.playFlowerSqueeze(inst.sound)
      break
    case BEAT.LIFT:
      EyeFlower.setGrabPhase(flower, EyeFlower.GRAB_PHASE.LIFT)
      break
    case BEAT.HOLD:
      EyeFlower.setGrabPhase(flower, EyeFlower.GRAB_PHASE.HOLD)
      break
    case BEAT.PULL:
      inst.pullFromX = inst.heroX
      inst.pullFromY = inst.heroY
      inst.holeOpening = true
      inst.inTunnel = true
      CavePeek.show(inst.peek)
      EyeFlower.setGrabPhase(flower, EyeFlower.GRAB_PHASE.PULL)
      break
    case BEAT.DESCEND:
      inst.descendFromY = inst.heroY
      RootTunnel.setDragging(inst.tunnel, true)
      inst.tug = -1
      EyeFlower.setGrabPhase(flower, EyeFlower.GRAB_PHASE.DRAG)
      break
    case BEAT.BREAK:
      RootTunnel.setDragging(inst.tunnel, false)
      inst.camera && ForestCamera.triggerShake(inst.camera, BREAK_SHAKE, BREAK_SHAKE_SEC)
      inst.sound && Sound.playFlowerEarthGulp(inst.sound)
      break
    case BEAT.FALL:
      EyeFlower.setGrabPhase(flower, EyeFlower.GRAB_PHASE.RELEASE)
      inst.fallVy = 0
      inst.fallFromX = inst.heroX
      inst.fallFromY = inst.heroY
      inst.landX = CavePeek.landingX(inst.peek)
      inst.landY = CavePeek.landingY(inst.peek) - HERO_FOOT_DY * inst.prey.scale
      break
    case BEAT.LAND:
      inst.squash.vel -= LAND_SQUASH_KICK
      inst.footParticles && ForestFootParticles.spawnLanding(inst.footParticles, inst.landX, CavePeek.landingY(inst.peek), inst.dustColor, () => CavePeek.landingY(inst.peek), LAND_DUST_MULT)
      break
    case BEAT.FADE:
      inst.fade = addFadeOverlay(inst)
      break
    case BEAT.DONE:
      inst.onFinished?.(inst.k)
      break
  }
}

//
// Hoisted body: spring toward the lifted spot, pendulum swing driven by its
// sideways motion plus random struggle kicks, and a growing tremble while
// the plant hesitates before the pull.
//
function updateLift(inst, step, rise) {
  const lift = inst.lift
  const tx = inst.holeX - inst.startX - inst.side * LIFT_TOWARD_PLANT
  const ty = -LIFT_H - rise
  lift.vx += ((tx - lift.x) * LIFT_SPRING.k - lift.vx * LIFT_SPRING.c) * step
  lift.vy += ((ty - lift.y) * LIFT_SPRING.k - lift.vy * LIFT_SPRING.c) * step
  lift.x += lift.vx * step
  lift.y += lift.vy * step
  inst.struggleIn -= step
  if (inst.struggleIn <= 0) {
    inst.struggleIn = STRUGGLE_GAP_MIN + Math.random() * STRUGGLE_GAP_RANGE
    inst.swing.vel += (Math.random() < 0.5 ? -1 : 1) * STRUGGLE_KICK
  }
  stepSpring(inst.swing, -lift.vx * SWING_FROM_VX, SWING_SPRING, step)
  const tremble = inst.beat === BEAT.HOLD ? HOLD_TREMBLE_PX * inst.beatTime / HOLD_SEC : 0
  inst.heroX = inst.startX + lift.x + (Math.random() * 2 - 1) * tremble
  inst.heroY = inst.startY + lift.y + (Math.random() * 2 - 1) * tremble
}

//
// Violent drag into the crack: accelerating ease-in, the body snaps upright
// and the ground erupts as the feet break through.
//
function updatePull(inst, step) {
  const u = Math.min(1, inst.beatTime / PULL_SEC)
  const e = u * u * u
  const halfH = Hero.HERO_BAKE_SPRITE_SIZE * inst.prey.scale * 0.5
  const endY = inst.groundY + halfH * PULL_SINK_FRAC
  inst.heroX = inst.pullFromX + (inst.holeX - inst.pullFromX) * e
  inst.heroY = inst.pullFromY + (endY - inst.pullFromY) * e
  inst.swing.v *= Math.exp(-PULL_ANGLE_DAMP * step)
  inst.swing.vel = 0
  !inst.impactDone && inst.heroY + HERO_FOOT_DY * inst.prey.scale >= inst.groundY && burstEarth(inst)
  u >= 1 && setBeat(inst, BEAT.DESCEND)
}
//
// Dragged down the cut in tugs along its winding centre.
//
function updateDescend(inst) {
  const t = inst.beatTime
  const u = Math.min(1, t / DESCEND_SEC)
  const tug = Math.min(DESCEND_JERKS - 1, Math.floor(u * DESCEND_JERKS))
  tug > inst.tug && tugAgain(inst, tug)
  inst.heroY = inst.descendFromY + (inst.descendToY - inst.descendFromY) * tuggedShare(u)
  inst.heroX = RootTunnel.spineX(inst.tunnel, inst.heroY + HERO_CENTER_DY * inst.prey.scale)
  inst.swing.v = DESCEND_SWAY * Math.sin(t * DESCEND_SWAY_SPEED) * (1 - u * 0.5)
  inst.swing.vel = 0
  u >= 1 && setBeat(inst, BEAT.BREAK)
}
//
// How much of the way down he has come `u` of its time (see DESCEND_JERKS).
//
function tuggedShare(u) {
  if (u >= 1) return 1
  const at = u * DESCEND_JERKS
  const tug = Math.floor(at)
  const pull = Math.min(1, (at - tug) / DESCEND_PULL)
  const slip = Math.sin(Math.PI * Math.max(0, at - tug - DESCEND_PULL) / (1 - DESCEND_PULL))
  return (tug + pull * pull * (3 - 2 * pull) - DESCEND_SLIP * slip * slip) / DESCEND_JERKS
}
//
// Another tug on him: the plant heaves over the hole, its lip crumbles.
//
function tugAgain(inst, tug) {
  inst.tug = tug
  EyeFlower.heaveGrab(inst.flower)
  burstSoil(inst, inst.holeX, LIP_BURST, inst.soilColors)
}
//
// The tunnel's floor gives way under the cave he already sees below while
// he hangs kicking at the end.
//
function updateBreak(inst) {
  const u = Math.min(1, inst.beatTime / BREAK_SEC)
  inst.swing.v = BREAK_WIGGLE * Math.sin(inst.beatTime * BREAK_WIGGLE_SPEED)
  u >= 1 && setBeat(inst, BEAT.FALL)
}
//
// Free fall onto the cave ledge, drifting over to the landing spot as he
// drops; the dangle settles on the way.
//
function updateFall(inst, step) {
  inst.fallVy += FALL_GRAVITY * step
  inst.heroY = Math.min(inst.landY, inst.heroY + inst.fallVy * step)
  const u = inst.landY > inst.fallFromY ? (inst.heroY - inst.fallFromY) / (inst.landY - inst.fallFromY) : 1
  inst.heroX = inst.fallFromX + (inst.landX - inst.fallFromX) * u
  inst.swing.v *= Math.exp(-PULL_ANGLE_DAMP * step)
  inst.heroY >= inst.landY && setBeat(inst, BEAT.LAND)
}

function updateFade(inst) {
  const u = Math.min(1, inst.beatTime / FADE_SEC)
  inst.fade && (inst.fade.opacity = u * u * (3 - 2 * u))
  u >= 1 && setBeat(inst, BEAT.DONE)
}

//
// The camera only starts following once he is being dragged down; it then
// keeps him above CAM_FOLLOW_FRAC of the view and, once the cave has opened,
// sets its ledge just above the view's bottom, never dropping past the cap.
//
function camDropTarget(inst) {
  if (inst.beat === BEAT.FADE) return inst.camDrop.v
  const below = [BEAT.DESCEND, BEAT.BREAK, BEAT.FALL, BEAT.LAND].includes(inst.beat)
  if (!below) return 0
  const k = inst.k
  const viewH = k.height()
  const viewTop = (inst.camera?.camY ?? viewH * 0.5) - viewH * 0.5
  const hidden = hiddenHeight(k)
  const seenH = viewH - hidden
  const target = inst.beat === BEAT.DESCEND
    ? inst.heroY - viewTop - seenH * CAM_FOLLOW_FRAC
    : CavePeek.landingY(inst.peek) + CAM_PEEK_PAD - viewTop - seenH
  return Math.max(0, Math.min(CAM_DROP_MAX + hidden, target))
}
//
// The camera's way aside (see CAM_ASIDE_SEC): how far it has turned, and
// what it turns to.
//
function stepCamAside(inst, step) {
  if (!isTouchDevice()) return
  inst.camAside = Math.min(1, inst.camAside + step / CAM_ASIDE_SEC)
  const isFalling = [BEAT.FALL, BEAT.LAND, BEAT.FADE].includes(inst.beat)
  isFalling && (inst.camAsideX += (inst.landX - inst.camAsideX) * (1 - Math.exp(-CAM_ASIDE_EASE * step)))
}
//
// How much of the view the browser's own bar covers at its bottom (view px).
//
function hiddenHeight(k) {
  return k.height() * hiddenBottom() / pageHeight()
}
//
// Tunnel follows the crack opening and the coil grip on the hero.
//
function updateTunnel(inst, step) {
  const tunnel = inst.tunnel
  if (!tunnel) return
  inst.holeOpening && RootTunnel.setOpen(tunnel, inst.holeOpen)
  RootTunnel.setPrey(tunnel, inst.heroY)
  RootTunnel.onUpdate(tunnel, step)
}

//
// The ground erupts: soil and pebbles thrown up, camera shake and the earth
// gulp.
//
function burstEarth(inst) {
  inst.impactDone = true
  burstSoil(inst, inst.holeX, SOIL_BURST, inst.soilColors)
  burstSoil(inst, inst.holeX, STONE_BURST, inst.stoneColors)
  inst.camera && ForestCamera.triggerShake(inst.camera, IMPACT_SHAKE, IMPACT_SHAKE_SEC)
  inst.sound && Sound.playFlowerEarthGulp(inst.sound)
}
function burstSoil(inst, x, burst, colors) {
  SoilCrumbs.burst(inst.crumbs, { ...burst, x, colors })
}
//
// The lake for the thrown earth: its surface with its waves, its bed, and the
// waves that run off from where a lump goes in: pushed down there, the water
// rises as much round it (see RING_REACH).
//
function waterAt(inst, x) {
  const lake = inst.getLake()
  return lake ? Lake.surfaceAt(lake, x) : inst.flower.waterY
}
function bedAt(inst, x) {
  const lake = inst.getLake()
  return lake ? inst.flower.waterY - lake.topMargin + Lake.lakeBottomLocalY(lake, x - lake.x1) : inst.flower.waterY
}
function stirLake(inst, x, strength) {
  const lake = inst.getLake()
  if (!lake) return
  Lake.disturb(lake, x, strength)
  Lake.disturb(lake, x - RING_REACH, -strength * RING_SHARE)
  Lake.disturb(lake, x + RING_REACH, -strength * RING_SHARE)
}
//
// Hero leaves physics and input for good; hero.js keeps him hidden at the
// scripted spot while the grab layer draws him.
//
function captureHero(hero, char) {
  hero.controllable = false
  hero.controlsDisabled = true
  hero.jumpDisabled = true
  hero.isSubmerging = true
  char.has('body') && char.unuse('body')
  char.gravityScale = 0
  char.hidden = true
}

function pinHero(inst) {
  const hero = inst.heroInst
  hero.drownSinkX = inst.heroX
  hero.drownSinkY = inst.heroY
}

function syncPrey(inst) {
  const prey = inst.prey
  prey.x = inst.heroX
  prey.y = inst.heroY + HERO_CENTER_DY * prey.scale
  prey.bodyY = inst.heroY
  prey.angle = inst.swing.v
  prey.pinch = Math.max(0, inst.pinch.v)
}

//
// Open-eyed frame looking at the plant while he notices it, eyes squeezed
// shut once the coils close (falls back to the idle frame).
//
function heroSprites(inst, hero) {
  const k = inst.k
  const prefix = hero.spritePrefix || hero.type
  const idle = `${prefix}_0_0`
  const look = `${prefix}_${-inst.side}_0`
  const closed = `${prefix}_closed`
  const fallback = k.getSprite(idle) ? idle : hero.character.sprite
  return {
    open: k.getSprite(look) ? look : fallback,
    closed: k.getSprite(closed) ? closed : fallback
  }
}

//
// In the cut: the plant's vines gone down after him, he himself, their coils
// round him.
//
function drawDragged(inst) {
  EyeFlower.drawPulled(inst.flower, false)
  drawHero(inst)
  EyeFlower.drawPulled(inst.flower, true)
}
//
// Grabbed hero: rotated with the dangle and pinched by the coils, his live
// legs hanging free.
//
function drawHero(inst) {
  if (!inst.started || !inst.sprites) return
  const k = inst.k
  const free = [BEAT.AWARE, BEAT.STRIKE, BEAT.FALL, BEAT.LAND, BEAT.FADE].includes(inst.beat)
  const scale = inst.prey.scale
  k.pushTransform()
  k.pushTranslate(k.vec2(inst.heroX, inst.heroY))
  k.pushRotate(inst.swing.v * 180 / Math.PI)
  k.pushScale(k.vec2(scale * (1 - inst.squash.v), scale * (1 + inst.squash.v * SQUASH_Y_GAIN)))
  Hero.drawStandingHero(k, inst.heroLegs, {
    x: 0,
    y: 0,
    sprite: free ? inst.sprites.open : inst.sprites.closed,
    flipX: inst.flipX,
    widthAt: inst.widthAt
  })
  k.popTransform()
}
function addFadeOverlay(inst) {
  const k = inst.k
  return k.add([
    k.rect(k.width(), k.height()),
    k.pos(0, 0),
    k.fixed(),
    k.color(getRGB(k, inst.fadeColor)),
    k.opacity(0),
    k.z(FADE_Z)
  ])
}

function stepSpring(s, target, spring, h) {
  s.vel += ((target - s.v) * spring.k - s.vel * spring.c) * h
  s.v += s.vel * h
}
