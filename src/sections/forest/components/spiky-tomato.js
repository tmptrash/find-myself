import * as BombTree from '../utils/forest-bomb-tree.js'
import * as ForestFootParticles from '../utils/forest-foot-particles.js'
import * as Sound from '../../../utils/sound.js'
import { CFG } from '../../../cfg.js'
//
// Slowly turning bomb flower sitting in the fork of each bomb tree (its picture
// comes with the tree, utils/forest-bomb-tree.js). Landing near a tree jolts
// it; enough jolts drop the bomb, which spins down and bursts into the tree's red
// leaves on the ground (forest-burst-leaf.js).
//
// Each hanging bomb turns at its own rate (TURN_MIN..TURN_MIN + TURN_RANGE
// rad/s, every other one the opposite way), a little faster after every jolt.
//
const TOMATO_TURN_MIN = 0.09
const TOMATO_TURN_RANGE = 0.2
const TOMATO_TURN_PER_HIT = 0.5
const TOMATO_TURN_SEED_STEP = 0.618
//
// Landing radius around the trunk and how many jolts shake the bomb loose.
//
const TOMATO_LAND_RADIUS = 120
const TOMATO_LAND_FADE = 0.6
const TOMATO_HITS_TO_DROP = 2
//
// The centipede carrying the hero brushes a tree when it crosses this far
// from the trunk.
//
const TOMATO_PREDATOR_TOUCH_RADIUS = 55
//
// A tree's shake is heard SHAKE_HEAR px from the hero, a bomb's burst
// BURST_HEAR px (it carries far), quieter the farther it is (Sound.heard).
//
const SHAKE_HEAR = CFG.audio.hear.splash
const BURST_HEAR = CFG.audio.hear.far
//
// Free fall from the fork, then a burst into leaves on the ground line.
//
const TOMATO_GRAVITY = 1800
const TOMATO_FALL_SPIN = 4
const TOMATO_BURST_COUNT = 42
const RAD_TO_DEG = 180 / Math.PI
const STATE_HANG = 'hang'
const STATE_FALL = 'fall'
const STATE_GONE = 'gone'
//
// After a burst the fork regrows its bomb so the player can shake it loose again.
//
const TOMATO_REGROW_SEC = 4.5
const TOMATO_GROW_SEC = 0.55
const TOMATO_GROW_MIN_SCALE = 0.12

/**
 * Creates one bomb per bomb tree.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {Object} cfg.earTrees - Bomb tree inst (bombs ride its forks)
 * @param {Object} cfg.particles - Forest foot-particle inst for the burst into leaves
 * @param {Object} cfg.sfx - Sound inst for the explosion
 * @param {function(number): number} cfg.groundAt - The ground's Y at a world X, where a falling bomb bursts
 * @param {Function} [cfg.onDrop] - (x) => void as one comes loose and starts to fall
 * @param {Function} [cfg.onExplode] - (x, y) => void after a burst
 * @returns {Object} Bomb inst
 */
export function create(cfg) {
  const { k, earTrees, particles, sfx, groundAt, onDrop, onExplode } = cfg
  const tomatoes = earTrees.trees.map((tree, index) => {
    const seat = BombTree.getCrownTop(earTrees, index)
    return {
      index,
      state: STATE_HANG,
      hits: 0,
      x: seat.x,
      y: seat.y,
      vy: 0,
      spin: 0,
      turnRate: (TOMATO_TURN_MIN + ((index * TOMATO_TURN_SEED_STEP + TOMATO_TURN_SEED_STEP) % 1) * TOMATO_TURN_RANGE) * (index % 2 === 0 ? 1 : -1),
      regrowTimer: 0,
      growT: 1,
      predatorInside: false
    }
  })
  particles && ForestFootParticles.prewarmLeafBurst(particles)
  return {
    k,
    earTrees,
    particles,
    sfx,
    groundAt,
    onDrop,
    onExplode,
    tomatoes
  }
}

/**
 * Where a tree's bomb hangs, grown.
 * @param {Object} inst - Bomb inst
 * @param {number} index - Its tree's index
 * @returns {{x: number, y: number, r: number}|null} Its middle and radius (null: fallen, or growing anew)
 */
export function hangingAt(inst, index) {
  const { state, growT, x, y } = inst.tomatoes[index]
  const look = BombTree.getBombLook(inst.earTrees, index)
  return look && state === STATE_HANG && growT >= 1 ? { x, y, r: look.w / 2 } : null
}

/**
 * Whether a tree has its bomb: hanging in it, growing or falling.
 * @param {Object} inst - Bomb inst
 * @param {number} index - Its tree's index
 * @returns {boolean}
 */
export function isThere(inst, index) {
  return inst.tomatoes[index].state !== STATE_GONE
}

/**
 * Adds the bombs falling now to a list of world points.
 * @param {Object} inst - Bomb inst
 * @param {Array<{x: number, y: number}>} list - Where they go
 */
export function addFalling(inst, list) {
  inst.tomatoes.forEach(tomato => tomato.state === STATE_FALL && list.push(tomato))
}

/**
 * Turns the hanging bombs in their rocking forks and drops falling ones
 * until they burst on the ground.
 * @param {Object} inst - Bomb inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, dt) {
  inst.tomatoes.forEach(tomato => updateTomato(inst, tomato, dt))
}

/**
 * Hero landed on the ground at heroX — jolts the bomb tree in range, the harder the nearer he is to its foot,
 * and drops its bomb after enough jolts.
 * @param {Object} inst - Bomb inst
 * @param {number} heroX - Hero world X at landing
 */
export function onHeroLanded(inst, heroX) {
  const tomato = inst.tomatoes.find(t => Math.abs(inst.earTrees.trees[t.index].x - heroX) <= TOMATO_LAND_RADIUS)
  if (!tomato) return
  const far = Math.abs(inst.earTrees.trees[tomato.index].x - heroX) / TOMATO_LAND_RADIUS
  joltTomato(inst, tomato, heroX, 1 - far * TOMATO_LAND_FADE)
}

/**
 * The centipede is at predX: each time it enters a tree's trunk zone with
 * the hero riding on its back it jolts that tree like a hero's landing
 * does. With no rider it brushes past and nothing falls: left to itself
 * (roaming, hunting him, running from a burst) it shakes no bomb loose.
 * @param {Object} inst - Bomb inst
 * @param {number} predX - Centipede world X
 * @param {boolean} ridden - The hero stands on the stick on its back
 */
export function onPredatorPass(inst, predX, ridden) {
  inst.tomatoes.forEach(tomato => {
    const inside = Math.abs(inst.earTrees.trees[tomato.index].x - predX) <= TOMATO_PREDATOR_TOUCH_RADIUS
    const entered = inside && !tomato.predatorInside
    tomato.predatorInside = inside
    entered && ridden && tomato.state === STATE_HANG && joltTomato(inst, tomato, predX, 1)
  })
}

/**
 * Jolts each hanging bomb has taken so far (0 for fallen ones) — saved level state.
 * @param {Object} inst - Bomb inst
 * @returns {number[]}
 */
export function getHits(inst) {
  return inst.tomatoes.map(t => (t.state === STATE_HANG ? t.hits : 0))
}

/**
 * Restores saved jolt counts on hanging bombs (never enough to drop one).
 * @param {Object} inst - Bomb inst
 * @param {number[]} hits - Counts in tree order
 */
export function restoreHits(inst, hits) {
  inst.tomatoes.forEach((t, i) => {
    t.state === STATE_HANG && (t.hits = Math.min(TOMATO_HITS_TO_DROP - 1, Math.max(0, hits?.[i] ?? 0)))
  })
}

/**
 * A tree's bomb stirs as it winks (halo.js).
 * @param {Object} inst - Bomb inst
 * @param {number} index - Its tree's index
 * @param {{turn: number, wide: number, tall: number}} move - How, from now on: turned (radians) and its size's shares
 */
export function stir(inst, index, move) {
  inst.tomatoes[index].stir = move
}

/**
 * Draws a tree's bomb once more as it winks (halo.js).
 * @param {Object} inst - Bomb inst
 * @param {number} index - Its tree's index
 * @param {Object} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function onDrawLight(inst, index, paint) {
  drawTomato(inst, inst.tomatoes[index], paint)
}

/**
 * Draws all bombs still in play (hanging or falling).
 * @param {Object} inst - Bomb inst
 * @param {number} [opacity=1] - Reveal fade shared with the trees
 */
export function onDraw(inst, opacity = 1) {
  inst.tomatoes.forEach(tomato => tomato.state !== STATE_GONE && drawTomato(inst, tomato, { opacity }))
}
//
// One jolt: the tree swings, its bomb in it or not, and enough of them shake the bomb loose.
//
function joltTomato(inst, tomato, x, force) {
  BombTree.shake(inst.earTrees, tomato.index, x, force)
  const { x: soundX } = inst.earTrees.trees[tomato.index]
  inst.sfx && Sound.playForestEarTreeShake(inst.sfx, Sound.heard(inst.sfx, soundX, tomato.y, SHAKE_HEAR), soundX)
  if (tomato.state !== STATE_HANG) return
  tomato.hits += 1
  if (tomato.hits < TOMATO_HITS_TO_DROP) return
  tomato.state = STATE_FALL
  inst.onDrop?.(tomato.x)
}
function updateTomato(inst, tomato, dt) {
  if (tomato.state === STATE_HANG) {
    tomato.growT < 1 && (tomato.growT = Math.min(1, tomato.growT + dt / TOMATO_GROW_SEC))
    tomato.spin += tomato.turnRate * (1 + tomato.hits * TOMATO_TURN_PER_HIT) * dt
    const seat = BombTree.getCrownTop(inst.earTrees, tomato.index)
    seat && (tomato.x = seat.x, tomato.y = seat.y)
    return
  }
  if (tomato.state === STATE_GONE) {
    if (tomato.regrowTimer > 0) {
      tomato.regrowTimer -= dt
      tomato.regrowTimer <= 0 && resetTomatoInFork(tomato, inst)
    }
    return
  }
  if (tomato.state !== STATE_FALL) return
  tomato.vy += TOMATO_GRAVITY * dt
  tomato.y += tomato.vy * dt
  tomato.spin += TOMATO_FALL_SPIN * dt
  tomato.y + bombHalfHeight(inst, tomato) >= inst.groundAt(tomato.x) && explodeTomato(inst, tomato)
}
function explodeTomato(inst, tomato) {
  tomato.state = STATE_GONE
  tomato.regrowTimer = TOMATO_REGROW_SEC
  const x = tomato.x
  const groundY = inst.groundAt(x)
  const y = groundY - bombHalfHeight(inst, tomato)
  ForestFootParticles.spawnLeafBurst(inst.particles, x, y, TOMATO_BURST_COUNT, groundY)
  inst.sfx && Sound.playForestTomatoExplosion(inst.sfx, Sound.heard(inst.sfx, x, y, BURST_HEAR), x)
  inst.onExplode?.(x, y)
}
function resetTomatoInFork(tomato, inst) {
  tomato.state = STATE_HANG
  tomato.hits = 0
  tomato.vy = 0
  tomato.regrowTimer = 0
  tomato.growT = 0
  const seat = BombTree.getCrownTop(inst.earTrees, tomato.index)
  seat && (tomato.x = seat.x, tomato.y = seat.y)
}
//
// Half the height of a bomb's picture (0 before the bake).
//
function bombHalfHeight(inst, tomato) {
  return (BombTree.getBombLook(inst.earTrees, tomato.index)?.h ?? 0) / 2
}
function tomatoGrowScale(tomato) {
  const t = tomato.growT ?? 1
  if (t >= 1) return 1
  const eased = 1 - (1 - t) * (1 - t)
  return TOMATO_GROW_MIN_SCALE + (1 - TOMATO_GROW_MIN_SCALE) * eased
}
//
// The bomb flower picture, turning slowly while it hangs (faster with every
// jolt), growing back after a burst and spinning while it falls.
//
function drawTomato(inst, tomato, paint) {
  const look = BombTree.getBombLook(inst.earTrees, tomato.index)
  if (!look) return
  const k = inst.k
  const camX = k.getCamPos().x
  const camScale = k.getCamScale()
  const zoom = (typeof camScale === 'object' ? camScale.x : camScale) || 1
  const half = k.width() / (2 * zoom) + look.w
  if (tomato.x < camX - half || tomato.x > camX + half) return
  const scale = tomatoGrowScale(tomato) * (tomato.stir?.tall ?? 1)
  const pos = inst._posScratch ?? (inst._posScratch = k.vec2(0, 0))
  pos.x = tomato.x
  pos.y = tomato.y
  k.drawSprite({
    sprite: look.sprite,
    pos,
    anchor: 'center',
    angle: (tomato.spin + (tomato.stir?.turn ?? 0)) * RAD_TO_DEG,
    width: look.w * scale,
    height: look.h * scale,
    ...paint
  })
}
