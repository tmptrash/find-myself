import * as Panel from '../../../utils/layers-panel.js'
import { FOREST_CFG } from '../cfg.js'
import * as Anthill from '../components/anthill.js'
import * as Ants from '../components/ants.js'
import * as AppleBug from '../components/apple-bug.js'
import * as ForestCave from '../components/forest-cave.js'
import * as WaterFlower from '../components/water-flower.js'
import * as Fireflies from './forest-fireflies.js'
import * as ForestGroundLine from './forest-ground-line.js'
//
// What stands in the forest level's layers panel (utils/layers-panel.js,
// `?layers=1` or a tap with three fingers): a box for each animal and each
// kind of plant of the level that is drawn live, the forest behind them, and
// the ground line the centipede's and the hero's feet are laid on (the red
// line, drawn column by column every LINE_STEP px over the view, LINE_W px
// wide), and along the tops of the stumps and the big trees' branches. The midges have a field of how many there are. A layer unticked is
// gone for the hero too (the level asks shows()): the centipede does not
// hunt nor carry him, the mushrooms and stalk eyes do not throw him up, the
// bombs do not come down, the big trees' branches and the anthill do not carry him, nor do its ants go for him. A tree
// takes what hangs on it along (apples, bombs); its roots stay, they are one
// picture with the soil. Boxes of their own put the hero somewhere
// (HERO_SPOTS): ticked at their place, unticked at the level's start. A button takes the player to the
// cave, however far he is in the forest. "hidden hero": nothing in the
// forest sees or hurts him.
//
const KEY_SAVED = 'forest.layers'
const KEY_TOUCH = 'forest.layersByTouch'
const LINE_STEP = 2
const LINE_W = 1
//
// The places the hero's boxes put him: each one's key (the level's onPlace
// is told it) and its label.
//
export const HERO_SPOT = { LAKE_SHORE: 'lakeShore', BEFORE_PIT: 'beforePit' }
const CAVE_LABEL = 'cave0'
const HERO_SPOTS = [{ key: HERO_SPOT.LAKE_SHORE, label: 'lake shore' }, { key: HERO_SPOT.BEFORE_PIT, label: 'before pit' }]

/**
 * What the panel can hide.
 */
export const LAYER = {
  CENTIPEDE: 'centipede',
  APPLE_BUG: 'appleBug',
  VALERA: 'valera',
  MIDGES: 'midges',
  ANTS: 'ants',
  ANTHILL: 'anthill',
  TREE_BIRDS: 'treeBirds',
  RUNNERS: 'runners',
  GRASS: 'grass',
  GROUND_PLANTS: 'groundPlants',
  MUSHROOMS: 'mushrooms',
  TRAMPOLINES: 'trampolines',
  STALK_EYES: 'stalkEyes',
  WATER_FLOWER: 'waterFlower',
  EYE_FLOWER: 'eyeFlower',
  BOMBS: 'bombs',
  APPLES: 'apples',
  ALGAE: 'algae',
  BACKDROP: 'backdrop',
  HIDDEN_HERO: 'hiddenHero',
  STONES: 'stones',
  BIG_TREES: 'bigTrees',
  BOMB_TREES: 'bombTrees',
  RAY: 'ray'
}
const GROUPS = [
  {
    title: 'Animals',
    rows: [
      { key: LAYER.CENTIPEDE, label: 'centipede' },
      { key: LAYER.APPLE_BUG, label: 'apple eater' },
      { key: LAYER.VALERA, label: 'Valera' },
      { key: LAYER.MIDGES, label: 'flies', count: true },
      { key: LAYER.ANTS, label: 'ants', count: true },
      { key: LAYER.ANTHILL, label: 'anthill' },
      { key: LAYER.TREE_BIRDS, label: 'tree birds' },
      { key: LAYER.RUNNERS, label: 'running birds' }
    ]
  },
  {
    title: 'Plants',
    rows: [
      { key: LAYER.GRASS, label: 'grass' },
      { key: LAYER.GROUND_PLANTS, label: 'ground plants' },
      { key: LAYER.MUSHROOMS, label: 'mushrooms' },
      { key: LAYER.TRAMPOLINES, label: 'trampolines' },
      { key: LAYER.STALK_EYES, label: 'stalk eyes' },
      { key: LAYER.WATER_FLOWER, label: 'water flower' },
      { key: LAYER.EYE_FLOWER, label: 'eye flower' },
      { key: LAYER.BOMBS, label: 'bombs' },
      { key: LAYER.APPLES, label: 'apples' },
      { key: LAYER.ALGAE, label: 'algae' }
    ]
  },
  {
    title: 'Trees and stones',
    rows: [
      { key: LAYER.BIG_TREES, label: 'big trees' },
      { key: LAYER.BOMB_TREES, label: 'bomb trees' },
      { key: LAYER.STONES, label: 'stones' }
    ]
  },
  {
    title: 'Debug',
    rows: [
      { key: LAYER.BACKDROP, label: 'background' },
      { key: LAYER.HIDDEN_HERO, label: 'hidden hero', off: true }
    ]
  }
]
const APART = [{ key: LAYER.RAY, label: 'red line', off: true }]
//
// The watch list's kinds, in the order it shows them.
//
const TYPES = [
  { name: 'hero', group: 'hero', one: true },
  { name: 'centipede', group: 'centipede', one: true },
  { name: 'apple eater', group: 'apple eater', one: true },
  { name: 'Valera', group: 'Valera', one: true }
]
const TYPE = { HERO: 0, CENTIPEDE: 1, APPLE_BUG: 2, VALERA: 3 }
//
// The apple eater's: how long it still sits in its burrow (s).
//
const NEEDS = [{ key: 'hideLeft', most: 20 }]
//
// What the things that wink at the hero are called in the panel (by THING
// in level0.js).
//
const THINGS = {
  apple: 'ripe apple',
  flower: 'water flower',
  drop: 'water drop',
  branchTramp: 'left trampoline',
  rightTramp: 'right trampoline',
  stick: 'hanging stick',
  bomb: 'tree bombs'
}
const SPEC = {
  savedKey: KEY_SAVED,
  touchKey: KEY_TOUCH,
  colors: FOREST_CFG.layers,
  groups: GROUPS,
  apart: APART,
  spots: HERO_SPOTS,
  things: THINGS,
  buttons: [{ label: CAVE_LABEL, onPress: inst => inst.cfg.onCave() }],
  types: TYPES,
  needs: NEEDS,
  onShow,
  counts: { of: countOf, set: setCount, usual: usualCount },
  entriesOf,
  onDraw: drawGroundLine,
  drawBones
}

export { onToggleTap, shows, isOn, onUpdate, onDraw, destroy } from '../../../utils/layers-panel.js'

/**
 * Creates the panel when it is asked for (see layers-panel.js create).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.level - The forest level
 * @param {() => void} cfg.onLines - Called once a layer is shown or hidden (the level's things shown as the boxes have them)
 * @param {(spot: string, on: boolean) => void} cfg.onPlace - One of the hero's boxes (HERO_SPOT) ticked (put him there) or unticked (put him at the level's start)
 * @param {() => void} cfg.onCave - The button to the cave pressed
 * @returns {Object|null} Panel inst, null when it is not asked for
 */
export function create(cfg) {
  return Panel.create(SPEC, cfg)
}

/**
 * Opens the panel, or closes it (see layers-panel.js toggle).
 * @param {Object|null} inst - Panel inst (null: none is open)
 * @param {Object} cfg - As create's
 * @returns {Object|null} The panel open now, or null
 */
export function toggle(inst, cfg) {
  return Panel.toggle(SPEC, inst, cfg)
}
//
// A layer shown or hidden: the ones with a switch of their own here, the
// rest by the level as it draws (shows).
//
function onShow(inst, key, on) {
  const { level } = inst
  key === LAYER.APPLE_BUG && AppleBug.setHidden(level.appleBug, !on)
  key === LAYER.MIDGES && (level.midges.hidden = !on)
  key === LAYER.ANTS && Ants.setHidden(level.ants, !on)
  key === LAYER.ANTHILL && Anthill.setHidden(level.anthill, !on)
  key === LAYER.TREE_BIRDS && level.treeBirds && (level.treeBirds.hidden = !on)
  key === LAYER.RUNNERS && level.runners && (level.runners.hidden = !on)
  key === LAYER.GROUND_PLANTS && (level.plantSway.hidden = !on)
  key === LAYER.WATER_FLOWER && WaterFlower.setHidden(level.waterFlower, !on)
}
//
// Every animal of the level whose layer is shown.
//
function entriesOf(inst) {
  const { level } = inst
  const entries = [
    { type: TYPE.HERO, animal: level.heroInst },
    { type: TYPE.CENTIPEDE, animal: level.predator, key: LAYER.CENTIPEDE },
    { type: TYPE.APPLE_BUG, animal: level.appleBug, key: LAYER.APPLE_BUG },
    { type: TYPE.VALERA, animal: level.valera, key: LAYER.VALERA }
  ]
  inst.watched?.type === TYPE.HERO && level.heroInst && (inst.watched.animal = level.heroInst)
  return entries.filter(entry => entry.animal && (!entry.key || Panel.shows(inst, entry.key)))
}
//
// How many flies or ants there are, a new number of them, the number as designed.
//
function countOf({ level }, key) {
  return key === LAYER.ANTS ? level.ants.ants.length : level.midges.midges.length
}
function setCount({ level }, key, n) {
  key === LAYER.ANTS ? Ants.setCount(level.ants, n) : Fireflies.setForestMidgeCount(level.midges, n)
}
function usualCount({ level }, key) {
  return key === LAYER.ANTS ? level.ants.usual : level.midges.usual
}
//
// The ground line over the view, while its box is ticked: to the cave's
// mouth, and the cave's own floor.
//
function drawGroundLine(inst) {
  if (inst.hidden[LAYER.RAY]) return
  const { k, level } = inst
  const half = k.width() / 2 / (k.getCamScale().x || 1)
  const x1 = Math.floor(k.getCamPos().x - half)
  const x2 = level.pit ? Math.min(x1 + half * 2, ForestCave.mouthX(level.pit)) : x1 + half * 2
  const count = Math.max(0, Math.ceil((x2 - x1) / LINE_STEP)) + 1
  inst.linePts?.length === count || (inst.linePts = Array.from({ length: count }, () => k.vec2(0, 0)))
  inst.linePts.forEach((p, i) => p.set(x1 + i * LINE_STEP, ForestGroundLine.surfaceY(level.groundLine, x1 + i * LINE_STEP, level.floorY)))
  count > 1 && k.drawLines({ pts: inst.linePts, width: LINE_W, color: inst.joint })
  level.pit && drawCaveLine(inst)
  level.stumps.forEach(({ surface }) => drawPerchLine(inst, surface))
  if (!Panel.shows(inst, LAYER.BIG_TREES)) return
  drawPerchLine(inst, level.branchPlatHome)
  drawPerchLine(inst, level.shoreBranchPlatHome)
}
//
// The flat top of a perch (a branch, a stump) the hero stands on.
//
function drawPerchLine({ k, joint }, perch) {
  if (!perch) return
  const x1 = perch.x1 ?? perch.x
  k.drawLine({ p1: k.vec2(x1, perch.y), p2: k.vec2(perch.x2, perch.y), width: LINE_W, color: joint })
}
//
// The cave's floor, as the hero's feet find it.
//
function drawCaveLine(inst) {
  const { k, level } = inst
  inst.cavePts ??= ForestCave.floorPoints(level.pit, LINE_STEP).map(p => k.vec2(p.x, p.y))
  k.drawLines({ pts: inst.cavePts, width: LINE_W, color: inst.joint })
}
//
// An animal's skeleton: the centipede's back and each leg from its segment
// to its foot; the apple eater's bent back and its legs from their hips.
//
function drawBones(inst, animal) {
  if (animal === inst.level.predator) {
    animal.legs.forEach(leg => Panel.drawSpine(inst, [animal.segments[leg.seg], { x: leg.footX, y: leg.footY }]))
    return Panel.drawSpine(inst, animal.segments)
  }
  if (animal !== inst.level.appleBug) return 0
  const [back, ...legs] = AppleBug.bonesOf(animal)
  legs.forEach(leg => Panel.drawSpine(inst, leg))
  return Panel.drawSpine(inst, back)
}
