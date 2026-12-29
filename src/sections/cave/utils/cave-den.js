import * as Lake from '../../../components/lake.js'
import * as DenHole from '../components/cave-den-hole.js'
import * as DenLake from '../components/cave-den-lake.js'
import * as DenRoot from '../components/cave-den-root.js'
import * as PoolFumes from '../components/cave-pool-fumes.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as Strider from '../components/cave-strider.js'
import * as Woodlouse from '../components/cave-woodlouse.js'
import * as Beast from './cave-den-beast.js'
import * as Eco from './cave-eco.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
import * as Pool from './cave-pool.js'
//
// The last hall (Layout.DEN_FLOOR) and all that goes on in it: its muddy
// pool, its clear lake with striders on it, the big root over it, its climber (cave-den-beast.js), the way
// down out of the cave under its stalk-eye. The level (cave-level.js) runs and
// draws it, and asks it about its waters and its floors.
//
// Killed or gone off in it the hero is put back at one of its safe places
// (safeSpot): before the muddy pool, on the far bank by the lake, up on the
// ramp's level part — never on the bank between the waters nor by the far
// bank's newt.
//
const NEAR_X = 2250
const FAR_X = 3510
const FAR_FROM = 3456
const RAMP_SAFE = { x1: 1880, x2: 2420 }
const TIP_SAFE = { x1: 1740, x2: 1930 }
const CRAWL_SAFE = { x1: 2190, x2: 4060 }
const VIEW_PAD = 80
//
// The small root that holds the big one up (cave-den-root.js): a woodlouse come to rest in the
// ramp's cup or on its lip (CUP) goes up to it by itself and gnaws, one either side of it; one alone needs
// GNAW s, two half of that. Gnawed through, it lets the big root down, and nothing stands in
// the balls' way over the lip any more.
//
const CUP = { x1: 2690, x2: Layout.RAMP.x2 }
const GNAW = 13
const BITE_SHAKE = 0.12
const GATE_BEFORE = 6
const GAP = { on: Layout.DEN_HOLE.on, x1: Layout.DEN_HOLE.x - Layout.DEN_HOLE.half, x2: Layout.DEN_HOLE.x + Layout.DEN_HOLE.half }
const GONE_DEEP = 70
const STRIDERS = { id: 'den-strider', at: [0.2, 0.52, 0.84] }

/**
 * Creates the hall.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {(x: number, r: number, pool: Object) => void} cfg.onMudPop - A bubble burst on the muddy pool
 * @param {Object} cfg.eco - The cave's animals (cave-eco.js)
 * @param {boolean} cfg.isRootCut - The small root is gnawed through already
 * @param {(x: number, y: number, isCrunch: boolean) => void} cfg.onGnaw - A woodlouse chews (or crunches) at the small root
 * @param {(x: number, y: number) => void} cfg.onRootCut - It is gnawed through: the big one comes down
 * @param {(x: number, y: number, isWater: boolean) => void} cfg.onChip - A stick of the broken small root knocks on the ground or falls into the lake
 * @param {(pool: Object, x: number, y: number) => void} cfg.onLouseFall - A woodlouse fell into the muddy pool or the lake (`pool`)
 * @param {Array<{x: number, dir: number}>|null} [cfg.striders] - Its striders' places as keepStriders gave them
 * @param {boolean} cfg.isOpen - Its stalk-eye is torn out: the way down is open
 * @param {Object} cfg.eye - Its stalk-eye
 * @param {Object} cfg.beast - What its climber is told by and of (Beast.create's haggy, heroPrey, onBlow, onFall)
 * @param {() => void} cfg.onOpen - The stalk-eye is torn out, the way down open
 * @returns {Object} Den inst
 */
export function create(cfg) {
  const { k, onMudPop } = cfg
  const mud = Pool.create(k, Layout.DEN_MUD)
  const lake = DenLake.create({ k })
  const { x, stand } = Layout.DEN_ROOT
  Eco.setGate(cfg.eco, cfg.isRootCut ? null : { on: Layout.RAMP.id, x: x - GATE_BEFORE })
  const root = DenRoot.create({ k, isCut: cfg.isRootCut, onChip: cfg.onChip })
  const hole = DenHole.create({ k, isOpen: cfg.isOpen })
  Ground.setGap(cfg.isOpen ? GAP : null)
  return {
    k,
    eco: cfg.eco,
    root,
    hole,
    eye: cfg.eye,
    beast: Beast.create({ root, eye: cfg.isOpen ? null : cfg.eye, ...cfg.beast, onTear: () => openHole(hole, cfg.onOpen) }),
    gnawed: 0,
    jobs: [1, -1].map(dir => ({ spot: { x: x - dir * stand, dir }, louse: null })),
    mouth: { x: 0, y: 0 },
    onGnaw: cfg.onGnaw,
    onRootCut: cfg.onRootCut,
    onMudFall: (x, y) => cfg.onLouseFall(mud, x, y),
    onLakeFall: (x, y) => cfg.onLouseFall(lake, x, y),
    mud,
    mudBank: () => Pool.drawBank(mud),
    fumes: PoolFumes.create({ k, pool: mud, onPop: (x, r) => onMudPop(x, r, mud) }),
    lake,
    striders: Strider.createAll(k, lake, [], cfg.striders, STRIDERS),
    seen: false
  }
}

/**
 * Runs it on.
 * @param {Object} inst - Den inst
 * @param {number} dt - Frame time (s)
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onUpdate(inst, dt, view) {
  inst.seen = view.bottom > Layout.DEN_FROM_Y - VIEW_PAD && view.right > Layout.DEN_X1 - VIEW_PAD
  gnawRoot(inst, dt)
  DenRoot.onUpdate(inst.root, dt)
  Eco.drownLice(inst.eco, Layout.DEN_MUD, inst.onMudFall)
  Eco.drownLice(inst.eco, Layout.DEN_LAKE, inst.onLakeFall)
  DenHole.onUpdate(inst.hole, dt)
  if (!inst.seen) return
  Pool.onUpdate(inst.mud)
  PoolFumes.onUpdate(inst.fumes, dt, view)
  DenLake.onUpdate(inst.lake, dt)
}

/**
 * Lets those wading in its waters bend what grows there.
 * @param {Object} inst - Den inst
 * @param {Array<Object>} bodies - The hero, the animals (Lake.brushAlgae's)
 * @param {number} dt - Frame time (s)
 */
export function brush(inst, bodies, dt) {
  if (!inst.seen) return
  Pool.brush(inst.mud, bodies, dt)
  Lake.brushAlgae(inst.lake.algae, bodies, dt)
}

/**
 * Whether a platform is one of the hall's floors.
 * @param {string} id - Platform id
 * @returns {boolean}
 */
export function isOf(id) {
  return Layout.DEN_GROUNDS.includes(id)
}

/**
 * Where the hero is put back who stood, or died, at x on one of its floors.
 * @param {string} id - The floor's id
 * @param {number} x - World X
 * @returns {{id: string, x: number}}
 */
export function safeSpot(id, x) {
  if (id === Layout.RAMP.id) return { id, x: within(RAMP_SAFE, x) }
  if (id === Layout.CRAWL_TIP.id) return { id, x: within(TIP_SAFE, x) }
  if (id === Layout.CRAWL.id) return { id, x: within(CRAWL_SAFE, x) }
  return { id: Layout.DEN_FLOOR, x: x >= FAR_FROM ? FAR_X : Math.min(NEAR_X, Math.round(x)) }
}

/**
 * Draws its waters' beds (behind all that is in them).
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawBeds(inst, view) {
  if (!inst.seen) return
  Pool.onDrawBed(inst.mud, view)
  DenLake.onDrawBed(inst.lake, view)
}

/**
 * Draws the big root over the lake and the one that holds it (behind the soil).
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawRoot(inst, view) {
  inst.seen && DenRoot.onDraw(inst.root, view)
}

/**
 * Draws what of those two roots lies in the soil (over it).
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawRootSoil(inst, view) {
  inst.seen && DenRoot.onDrawSoil(inst.root, view)
}

/**
 * Whether the hero has gone down the way out of the cave.
 * @param {Object} inst - Den inst
 * @param {number} x - His X
 * @param {number} y - His Y
 * @returns {boolean}
 */
export function isGoneDown(inst, x, y) {
  return inst.hole.isOpen && Math.abs(x - Layout.DEN_HOLE.x) <= Layout.DEN_HOLE.half * 2 && y > inst.hole.box.ground + GONE_DEEP
}

/**
 * Draws the way down (over the soil) and, torn out, its stalk-eye's roots.
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawHole(inst, view) {
  inst.seen && DenHole.onDraw(inst.hole, view)
}

/**
 * Draws what flies about as the stalk-eye is torn out, and its roots under it.
 * @param {Object} inst - Den inst
 * @param {boolean} isLying - The pass of a torn one that lies on the ground already (else: in the air)
 */
export function onDrawTorn(inst, isLying) {
  if (!inst.seen || !inst.eye.torn || inst.eye.hidden || inst.eye.torn.lies >= 1 !== isLying) return
  StalkEye.pushFoot(inst.eye)
  DenHole.drawRoots(inst.hole)
  inst.k.popTransform()
  DenHole.onDrawClods(inst.hole)
}

/**
 * Draws its muddy pool's water and bubbles (over the hero in it).
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawMud(inst, view) {
  if (!inst.seen) return
  Pool.onDraw(inst.mud, view)
  PoolFumes.onDraw(inst.fumes, view)
}

/**
 * Draws its muddy pool's vapour.
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawSteam(inst, view) {
  inst.seen && PoolFumes.onDrawSteam(inst.fumes, view)
}

/**
 * Draws its lake's water (over what is down in it).
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawLake(inst, view) {
  inst.seen && DenLake.onDraw(inst.lake, view)
}

/**
 * Draws its striders and their marks on the water: those on it, or those gone down in it.
 * @param {Object} inst - Den inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 * @param {boolean} isUnder - Those down in it (drawn under its water)
 */
export function onDrawStriders(inst, view, isUnder) {
  if (!inst.seen) return
  for (let i = 0; i < inst.striders.length && !isUnder; i++) Strider.onDrawWater(inst.striders[i], view)
  for (let i = 0; i < inst.striders.length; i++) Strider.isUnder(inst.striders[i]) === isUnder && Strider.onDraw(inst.striders[i], view)
}
function openHole(hole, onOpen) {
  DenHole.open(hole)
  Ground.setGap(GAP)
  onOpen()
}
//
// The woodlice at the small root this frame (see CUP).
//
function gnawRoot(inst, dt) {
  if (inst.root.isCut) return
  const about = Eco.liceOn(inst.eco, Layout.RAMP.id, CUP.x1, CUP.x2)
  for (let i = 0; i < inst.jobs.length; i++) {
    const job = inst.jobs[i]
    job.louse && !(job.louse.live && about.includes(job.louse) && Woodlouse.isOnErrand(job.louse)) && (job.louse = null)
    job.louse ? gnawAt(inst, job.louse, dt) : sendTo(inst, job, about)
  }
  DenRoot.setGnawed(inst.root, inst.gnawed)
  if (inst.gnawed < 1) return
  DenRoot.cut(inst.root)
  Eco.setGate(inst.eco, null)
  inst.jobs.forEach(freeOf)
  inst.onRootCut(Layout.DEN_ROOT.x, inst.mouth.y)
}
function sendTo(inst, job, about) {
  const louse = about.find(one => Woodlouse.canRunErrand(one))
  if (!louse) return
  job.louse = louse
  Woodlouse.setErrand(louse, job.spot)
}
function freeOf(job) {
  job.louse && Woodlouse.endErrand(job.louse)
  job.louse = null
}
function gnawAt(inst, louse, dt) {
  if (!Woodlouse.isAtRoot(louse)) return
  inst.gnawed += dt / GNAW
  const dips = Woodlouse.chews(louse)
  const crunch = Woodlouse.crunches(louse, dt, dips)
  if (!dips) return
  Woodlouse.mouthSpot(louse, inst.mouth)
  crunch && DenRoot.shake(inst.root, BITE_SHAKE)
  inst.onGnaw(inst.mouth.x, inst.mouth.y, crunch)
}
function within(span, x) {
  return Math.round(Math.max(span.x1, Math.min(span.x2, x)))
}
