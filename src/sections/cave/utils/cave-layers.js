import * as Panel from '../../../utils/layers-panel.js'
import * as Row from '../../../utils/panel-row.js'
import { CAVE_CFG } from '../cfg.js'
import * as Fireflies from '../components/cave-fireflies.js'
import * as Haggy from '../components/cave-haggy.js'
import * as Runner from '../components/cave-runner.js'
import * as Eco from './cave-eco.js'
import * as Layout from './cave-layout.js'
import * as RockPanel from './cave-rock-panel.js'
import * as SoilPanel from './cave-soil-panel.js'
//
// What stands in the cave level's layers panel (utils/layers-panel.js,
// `?layers=1` or a tap with three fingers): a box for each kind of animal
// and plant of the level that is drawn live (and for the surface the
// burrows' walkers' rays land on); the burrows' kinds with a field of how
// many there are (a new count makes or takes away animals at once,
// cave-eco.js setCount), and so do the runners, the grasshoppers, the flies
// and the fireflies (the level makes or takes them away: LEVEL_KINDS).
// Boxes of their own put the hero somewhere (HERO_SPOTS): "before lake" at
// the level's start, unticked on the lake's right bank; "last corridor" by
// the glowing pool in the depths, unticked at the left end of the corridor
// with the thorn shooters (the way down into the depths). The level's track
// (cave-track.js: what "earlier in the level" means for where he comes back
// after a death) is drawn as a line TRACK_W px wide while its box is ticked
// (unticked at first, as the rays' surface is: isOn). A layer unticked is
// gone for the hero too (the level: nothing of it takes, stabs or carries
// him), and its animals are left out of the list. The plants painted into
// the cave's rock (hanging plants, the floors' grasses) have a box of their
// own: unticked, the rock is drawn baked again without them
// (cave-terrain.js); the cave's background has one too, and a group of its
// own for what it is made of (cave-rock-panel.js), as has the soil's look
// (cave-soil-panel.js); a box over the two puts both as they looked before.
// A watched animal's line runs through its back's points (the middle of its
// body where it has that apart: mx, my; or each limb's; the slug's: its
// sole's, column by column). The climber watched, a list of its moods
// (Haggy.MOOD) shows the one it is in and puts it in another (Haggy.setMood:
// hunting the hero where he is, if he is about).
//
const KEY_SAVED = 'cave.layers'
const KEY_TOUCH = 'cave.layersByTouch'
const TRACK_W = 2
//
// The places the hero's boxes put him (see the header): each one's key
// (the level's onPlace is told it) and its label.
//
export const HERO_SPOT = { BEFORE_LAKE: 'beforeLake', LAST_CORRIDOR: 'lastCorridor' }
const HERO_SPOTS = [{ key: HERO_SPOT.BEFORE_LAKE, label: 'before lake' }, { key: HERO_SPOT.LAST_CORRIDOR, label: 'last corridor' }]
const BACK_TITLE = 'Background'
const SOIL_TITLE = 'Soil'
const BEFORE_LABEL = 'old look'
const FOLD_KEY = 'group.'

/**
 * What the panel can hide: every live-drawn kind of animal and plant, the
 * plants painted into the rock, the background, and the rays' surface
 * (the burrows' kinds keep cave-eco.js's names).
 */
export const LAYER = {
  HAGGY: 'haggy',
  RUNNERS: 'runners',
  GLOW_APHID: Eco.KINDS.GLOW_APHID,
  WORM: Eco.KINDS.WORM,
  LOUSE: Eco.KINDS.LOUSE,
  BLIND_NEWT: Eco.KINDS.BLIND_NEWT,
  FISH: 'fish',
  LURKER: 'lurker',
  STRIDERS: 'striders',
  FIREFLIES: 'fireflies',
  SWARM: 'swarm',
  SLUG: 'slug',
  HOPPERS: 'hoppers',
  FLIES: 'flies',
  FRONT_PLANTS: 'frontPlants',
  ROCK_PLANTS: 'rockPlants',
  DRY_FLOWERS: 'dryFlowers',
  BACKDROP: 'backdrop',
  PADS: 'pads',
  TRUMPET: 'trumpet',
  ALGAE: 'algae',
  STALK_EYE: 'stalkEye',
  MUSHROOM: 'mushroom',
  RAY: 'ray',
  TRACK: 'track',
  HIDDEN_HERO: 'hiddenHero'
}
const GROUPS = [
  {
    title: 'Animals',
    rows: [
      { key: LAYER.HAGGY, label: 'climber' },
      { key: LAYER.RUNNERS, label: 'runners', count: true },
      { key: LAYER.GLOW_APHID, label: 'aphids', count: true },
      { key: LAYER.WORM, label: 'worms', count: true },
      { key: LAYER.LOUSE, label: 'woodlice', count: true },
      { key: LAYER.BLIND_NEWT, label: 'newts', count: true },
      { key: LAYER.FISH, label: 'fish' },
      { key: LAYER.LURKER, label: 'lurker' },
      { key: LAYER.STRIDERS, label: 'striders' },
      { key: LAYER.FIREFLIES, label: 'fireflies', count: true },
      { key: LAYER.SWARM, label: 'swarm' },
      { key: LAYER.SLUG, label: 'slug' },
      { key: LAYER.HOPPERS, label: 'grasshoppers', count: true },
      { key: LAYER.FLIES, label: 'flies', count: true }
    ]
  },
  {
    title: 'Plants',
    rows: [
      { key: LAYER.FRONT_PLANTS, label: 'front plants' },
      { key: LAYER.ROCK_PLANTS, label: 'rock plants' },
      { key: LAYER.DRY_FLOWERS, label: 'dry flowers' },
      { key: LAYER.PADS, label: 'lily pads' },
      { key: LAYER.TRUMPET, label: 'trumpet' },
      { key: LAYER.ALGAE, label: 'algae' },
      { key: LAYER.STALK_EYE, label: 'stalk eyes' },
      { key: LAYER.MUSHROOM, label: 'mushroom' }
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
const APART = [
  { key: LAYER.RAY, label: 'red line' },
  { key: LAYER.TRACK, label: 'level track', off: true }
]
const ECO_KEYS = [LAYER.GLOW_APHID, LAYER.WORM, LAYER.LOUSE, LAYER.BLIND_NEWT, LAYER.RAY]
//
// The kinds with a count field the level keeps itself (not cave-eco.js):
// the level's list of each.
//
const LEVEL_KINDS = { [LAYER.RUNNERS]: 'runners', [LAYER.HOPPERS]: 'hoppers', [LAYER.FLIES]: 'flies', [LAYER.FIREFLIES]: 'fireflies' }
const NEEDS = [{ key: 'energy', most: 1 }, { key: 'fear', most: 4 }]
//
// The watch list's kinds, in the order it shows them (each under its
// group's title): the name an entry takes (numbered within its kind but
// the climber and the slug, of which there is one each) and the group's.
//
const TYPES = [
  { name: 'hero', group: 'hero', one: true },
  { name: 'climber', group: 'climber', one: true },
  { name: 'runner', group: 'runners' },
  { name: 'blind newt', group: 'newts' },
  { name: 'woodlouse', group: 'woodlice' },
  { name: 'worm', group: 'worms' },
  { name: 'glowing aphid', group: 'aphids' },
  { name: 'slug', group: 'slug', one: true },
  { name: 'fly', group: 'flies' }
]
const TYPE = Object.fromEntries(TYPES.map((type, i) => [type.name, i]))
//
// The climber's moods as the list shows them (Haggy.MOOD → words).
//
const MOOD_LABELS = { [Haggy.MOOD.EXPLORE]: 'roam (explore)', [Haggy.MOOD.STALK]: 'hunt (stalk)', [Haggy.MOOD.INVESTIGATE]: 'search (investigate)' }
//
// What the things that wink at the hero are called in the panel (by
// cave-halo-things.js NAME).
//
const THINGS = {
  runner: 'entrance runners',
  pads: 'lily pads',
  striders: 'water striders',
  trumpeter: 'trumpeter',
  pool: 'muddy pool',
  slug: 'slug',
  herd: 'woodlice herd',
  louse: 'lone woodlouse',
  burrow: 'pit burrow'
}
const SPEC = {
  savedKey: KEY_SAVED,
  touchKey: KEY_TOUCH,
  colors: CAVE_CFG.layers,
  groups: GROUPS,
  apart: APART,
  spots: HERO_SPOTS,
  things: THINGS,
  types: TYPES,
  needs: NEEDS,
  tickOf,
  onShow,
  counts: { of: countOf, set: setCount, usual: defaultCount },
  mood: {
    values: Object.values(Haggy.MOOD).map(value => ({ value, label: MOOD_LABELS[value] ?? value })),
    isFor: (inst, animal) => animal === inst.level.haggy,
    set: setMood
  },
  entriesOf,
  addMore: addLook,
  onDraw: drawTrack,
  drawBones
}

export { onToggleTap, shows, isOn, onUpdate, onDraw, destroy } from '../../../utils/layers-panel.js'

/**
 * Creates the panel when it is asked for (see layers-panel.js create).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.level - The cave level (its eco, haggy, runners, hoppers, flies, front, stalkEyes, slug)
 * @param {() => void} cfg.onLines - Called once the hero's standing lines change (the woodlice more or fewer, a layer he may stand on shown or hidden)
 * @param {(spot: string, on: boolean) => void} cfg.onPlace - One of the hero's boxes (HERO_SPOT) ticked (put him there) or unticked (put him at its other place)
 * @param {(key: string, n: number) => void} cfg.onCount - A count field of a kind the level keeps itself set (LEVEL_KINDS: that many of it now)
 * @param {(rocks: Object) => void} cfg.onBack - The numbers of the cave's back changed (cave-rock-panel.js; `isBefore`: its look before)
 * @param {(live: Object) => void} cfg.onBackLive - What of it needs no painting changed
 * @param {(soil: Object) => void} cfg.onSoil - The numbers of the soil's look changed (cave-soil-panel.js; `isBefore`: its look before)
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
// The rays' surface always starts as cave-eco.js has it at first (off),
// whatever was kept; the other boxes as they were.
//
function tickOf(inst, row, kept) {
  if (row.key === LAYER.RAY) return inst.level.eco.shown.ray
  return typeof kept === 'boolean' ? kept : !row.off
}
//
// How many of a kind there are as designed.
//
function defaultCount(inst, key) {
  if (key === LAYER.RUNNERS) return Runner.DEFAULT_COUNT
  if (key === LAYER.HOPPERS) return Layout.HOPPER_COUNT
  if (key === LAYER.FIREFLIES) return Layout.FIREFLY_COUNT
  return key === LAYER.FLIES ? Layout.FLY_COUNT : Eco.defaultCount(key)
}
//
// A layer shown or hidden — the burrows' kinds and the rays' surface by
// cave-eco.js, the front plants and the stalk eye by their own modules, the
// rest by the level as it draws (shows).
//
function onShow(inst, key, on) {
  const level = inst.level
  ECO_KEYS.includes(key) && Eco.setShown(level.eco, key, on)
  key === LAYER.FRONT_PLANTS && (level.front.plants = on)
  key === LAYER.STALK_EYE && [...level.stalkEyes, ...level.shooters].forEach(plant => (plant.hidden = !on))
  key === LAYER.RUNNERS && Eco.setShown(level.eco, Eco.RUNNER_SHOWN, on)
  key === LAYER.HAGGY && Eco.setShown(level.eco, Eco.CLIMBER_SHOWN, on)
}
function setCount(inst, key, n) {
  LEVEL_KINDS[key] ? inst.cfg.onCount(key, n) : Eco.setCount(inst.level.eco, key, n)
  key === LAYER.LOUSE && inst.cfg.onLines()
}
//
// How many there are of a kind with a count field: one the level keeps
// (LEVEL_KINDS: its list, the fireflies' swarm of its own), or a burrows'
// kind (cave-eco.js).
//
function countOf(inst, key) {
  if (key === LAYER.FIREFLIES) return Fireflies.count(inst.level.fireflies)
  return LEVEL_KINDS[key] ? inst.level[LEVEL_KINDS[key]].length : Eco.count(inst.level.eco, key)
}
//
// The look of the soil and of the cave's back: a box that puts both as they
// were before (never kept: a load starts with the look as designed), then
// a part of its own rows for each (cave-soil-panel.js, cave-rock-panel.js),
// what they were set to kept between loads and told the level as the panel
// opens.
//
function addLook(inst) {
  const box = Row.tick(false, isBefore => tellLook(inst, isBefore))
  inst.boxes.append(Row.rowOf(BEFORE_LABEL, box))
  const kept = inst.saved.look ?? {}
  const soil = document.createElement('div')
  const back = document.createElement('div')
  Panel.addPart(inst, SOIL_TITLE, soil, FOLD_KEY + SOIL_TITLE, inst.boxes)
  Panel.addPart(inst, BACK_TITLE, back, FOLD_KEY + BACK_TITLE, inst.boxes)
  inst.soilRows = SoilPanel.create({ list: soil, kept: kept.soil ?? null, onChange: numbers => setLook(inst, 'soil', numbers, box, inst.cfg.onSoil) })
  inst.backRows = RockPanel.create({ list: back, kept: kept.rocks ?? null, onChange: numbers => setLook(inst, 'rocks', numbers, box, inst.cfg.onBack), onLive: inst.cfg.onBackLive })
  Object.keys(inst.soilRows.soil).length && inst.cfg.onSoil({ ...inst.soilRows.soil })
  Object.keys(inst.backRows.rocks).length && inst.cfg.onBack({ ...inst.backRows.rocks })
}
function tellLook(inst, isBefore) {
  inst.cfg.onSoil(isBefore ? { isBefore } : { ...inst.soilRows.soil })
  inst.cfg.onBack(isBefore ? { isBefore } : { ...inst.backRows.rocks })
}
//
// Numbers of one of the two changed: kept, and shown at once — unless the
// look before is on.
//
function setLook(inst, key, numbers, before, tell) {
  inst.saved.look = { ...inst.saved.look, [key]: numbers }
  Panel.save(inst)
  before.checked || tell(numbers)
}
function setMood(inst, mood) {
  const level = inst.level
  const hero = level.heroInst?.character
  Haggy.setMood(level.haggy, mood, !level.dead && hero?.exists?.() ? hero.pos : null)
}
//
// Every animal of the level whose layer is shown.
//
function entriesOf(inst) {
  const level = inst.level
  const eco = level.eco
  const entries = []
  level.heroInst && entries.push({ type: TYPE.hero, animal: level.heroInst })
  inst.watched?.type === TYPE.hero && level.heroInst && (inst.watched.animal = level.heroInst)
  Panel.shows(inst, LAYER.HAGGY) && entries.push({ type: TYPE.climber, animal: level.haggy })
  Panel.shows(inst, LAYER.RUNNERS) && level.runners.forEach(runner => entries.push({ type: TYPE.runner, animal: runner }))
  addKind(inst, entries, eco.newts, Eco.KINDS.BLIND_NEWT, () => TYPE['blind newt'])
  addKind(inst, entries, eco.lice, Eco.KINDS.LOUSE, () => TYPE.woodlouse)
  addKind(inst, entries, eco.worms, Eco.KINDS.WORM, () => TYPE.worm)
  addKind(inst, entries, eco.aphids, Eco.KINDS.GLOW_APHID, () => TYPE['glowing aphid'])
  Panel.shows(inst, LAYER.SLUG) && entries.push({ type: TYPE.slug, animal: level.slug })
  Panel.shows(inst, LAYER.FLIES) && level.flies.forEach(fly => entries.push({ type: TYPE.fly, animal: fly }))
  return entries
}
//
// The animals of one of the burrows' lists, while their kind is shown,
// each of the watch list's kind `typeOf` gives it.
//
function addKind(inst, entries, list, kind, typeOf) {
  Panel.shows(inst, kind) && list.forEach(animal => entries.push({ type: typeOf(animal), animal }))
}
//
// The level's track, while its box is ticked.
//
function drawTrack(inst) {
  if (inst.hidden[LAYER.TRACK]) return
  inst.trackPts ??= inst.level.track.pts.map(p => inst.k.vec2(p.x, p.y))
  inst.k.drawLines({ pts: inst.trackPts, width: TRACK_W, color: inst.mark })
}
//
// An animal's skeleton: its back, its limbs, its legs.
//
function drawBones(inst, animal) {
  let drawn = Panel.drawChain(inst, animal.mx ?? animal.xs, animal.my ?? animal.ys) + Panel.drawChain(inst, animal.sx, animal.sy)
  for (const part of Object.values(animal)) drawn += Panel.drawLeg(inst, part)
  for (const arm of animal.arms ?? []) drawn += Panel.drawSpine(inst, arm.spine)
  animal === inst.level.slug && (drawn += Panel.drawSpine(inst, animal.cols))
  return drawn
}
