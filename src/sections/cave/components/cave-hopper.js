import { CFG } from '../../../cfg.js'
import { getRGB, parseHex } from '../../../utils/helper.js'
import * as JoinedLimb from '../../../utils/joined-limb.js'
import { solveTwoBone } from '../../../utils/two-bone-ik.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Parts from '../utils/cave-jumper-parts.js'
import * as RoundTurn from '../utils/cave-round-turn.js'
import * as Surface from '../utils/cave-surface.js'
import * as TornPiece from '../utils/cave-torn-piece.js'
//
// The grasshopper (jumpers.png's upper insect, cave-jumper-parts.js): a
// green body with its eye, two feathery feelers, two wings folded flat
// along its back, two walking pairs of legs (a thigh, a shin and a clawed
// foot each) and its big jumping pair (a femur, a toothed tibia, a clawed
// foot). It walks over every side of the soil — tops, sides and undersides
// (cave-surface.js's crawl runs) — slower than a runner: short walks at
// WALK_SPEED..+RANGE for WALK_TIME..+RANGE s and still pauses of
// PAUSE_TIME..+RANGE s, now and then turning back (TURN_CHANCE), turning
// back at a run's end. Every JUMP_EVERY..+RANGE s, as it pauses, it jumps
// — and at once when the hero comes within FEAR_R px of it, or a landing
// or a jump of his comes within STARTLE_R px (startle): away from him
// (a jump looked for no oftener than every PLAN_GAP s).
// A jump: with its tail to where it is to go, it turns round first where it stands
// (TURN_TIME s, FEAR_TURN s in fear: never in the air); then it squats (SQUAT s, its body SQUAT_DIP sheet px nearer the
// soil), then springs off its surface at JUMP_SPEED px/s, JUMP_ANGLES rad
// off the surface toward the way it faces (or away from the hero) — its
// jumping legs' feet kept on the soil while those legs straighten, then
// trailing — under the world's gravity (GRAVITY of it); past the top of
// its leap (or AIR_OPEN s into it) it spreads its wings (over OPEN_TIME s)
// and flies on, flapping at FLAP_HZ: its flight eased (FLY_EASE a second)
// to FLY_SPEED px/s the way it faces, sinking only FLY_SINK px/s — for
// FLY_TIME..+RANGE s at the most (of its own reach: temper.reach), most
// often short (the share of RANGE squared), now and then long enough to
// cross the lake; fleeing, as often long as short. On the way it decides
// for itself when to come down: after FLY_LEAST s, every DECIDE_EVERY s
// as likely as its own urge (temper.urge a second), if folding its wings
// now lands it well, it folds them. Then it drops. Where its middle
// meets the soil it lands — on the crawl run there (within LAND_FIND px;
// hitting soil with none that near, it grabs the nearest within GRAB_FIND
// px — a platform's side, its underside — and jumps on from there; with
// none at all it stops dead and drops): its feet put down at once. A
// stalk-eye dead and still is a perch too (cfg.perches: runs round its
// stalk and bulb, met within PERCH_HIT px), landed on and walked as the
// soil is.
// A living stalk-eye is a perch too (cfg.eyes), its bulb and its stalk: now
// and then (EYE_CHANCE of its jumps) it leaps at one within EYE_REACH px,
// at its bulb (EYE_BULB of the times) or at a spot EYE_STALK..+RANGE of its
// stalk up, on the side it comes from, steering for it on the wing. It
// lands just where it touches it (closer than EYE_GRIP px; flying by one
// too), turning to it over EYE_LAND s, and goes with it as it sways, for
// EYE_SIT..+RANGE s, till the eye jerks and shakes it off (as it does the
// fireflies): flung off (EYE_FLING px/s, EYE_UP of it upward) it spreads its
// wings and flies on; for EYE_COOL s it lets the eyes be. All else there is
// to sit on (cave-hopper-seats.js: flowers, dry sticks, stones, plants,
// mushrooms) is such a perch as well, a quiet one (cfg.eyes.isCalm): nothing
// shakes it off there, it sits CALM_SIT times as long and springs off by
// itself — at once, away from him (turned round on it first), when the hero comes as near as it fears.
// The hero standing still is one more (cfg.eyes.isHero): it does not fear him
// while it sits on him, and is off as soon as he moves.
// Each has a temper of its own, drawn when it is made (TEMPER: least,
// range): how far it likes to fly (`reach`, of FLY_TIME_RANGE), its urge
// to come down (`urge`), how often it jumps (`jumps`, times
// JUMP_EVERY..+RANGE), its pace (`pace`, times WALK_SPEED), how near it
// lets the hero come (`fear`, times FEAR_R) and how hard it springs
// (`spring`, times JUMP_SPEED). A jump is tried before it is taken (its whole
// flight worked out by the same steps, SIM_STEP s each, for SIM_MOST s at
// the most): only one that lands on soil it may walk on, under its height
// (cfg.top), crosses no water (the lake, the pools) and stays in the
// world — the first such of its
// angles, the way it faces first (fleeing: only away from what it flees);
// with none that takes it AWAY_LEAST px farther from the hero (a wall behind it, a corridor's end, water)
// nor room to walk that far (hasRoom), and him within CORNER_R px it is cornered: it leaps at him (aimAtHero) — onto his head if he
// stands, else it kicks off him and flies on behind his back (strikeHero); else it walks away; nor does it walk into a pool, the muddy one or
// the glowing one (it turns back POOL_SHORE px over its level) or up over
// its height. Far from home (HOME_R px from where it was put) it turns
// home first.
// A hero standing still (onUpdate's still) it fears less and less: its
// fear's reach shrinks over CALM_TIME s (times its temper.fear: the bolder
// sooner) to CALM_LEAST of it; once he has stood CALM_NEAR s, now and then
// (CURIOSITY of its walks) it walks toward him when he is within
// APPROACH_R px, and stops APPROACH_GAP px short of its reach. The moment
// he moves its fear is whole again — and near him, it jumps away.
// It fears the newts, the woodlice and the climber too (onUpdate's newts:
// all that go about out in the cave), never less: one within NEWT_FEAR_R px
// (times its temper.fear) sends it off away from it, as the hero does.
// Out of sight (onUpdate's seen) it only walks: it neither jumps nor
// minds the hero or the newts, and its legs are not worked out — put down anew under
// it once it is in sight again.
// Its body rides LIFT sheet px over its surface, along the run's tangent.
// Its legs are solved by two-bone IK (utils/two-bone-ik.js) in its own
// frame (sheet px: x to its head, y toward its surface; drawn UNIT world
// px a sheet px, the whole of it mirrored when it faces the other way).
// Each foot stays put on the soil (found by a ray along its down from
// RAY_UP sheet px over its rest spot) till it lags STEP_TRIGGER sheet px
// off that spot; then it steps — STEP_TIME s, lifted STEP_LIFT, put down
// STEP_LEAD ahead of the spot — in two tripods taking turns. In the air
// its walking legs are tucked under it and its jumping legs trail. Its
// wings open about their root (cave-jumper-parts.js drawFolded): folded,
// FOLD_ACROSS of their width, lying back along its body; spread, up off
// its back, their tips flapping FLAP_AMP rad either way — the near pair
// over its body, the far big wing behind it. Its feelers sway (FEELER_SWAY
// rad at FEELER_HZ). Drawn only near the view (VIEW_PAD px).
// Run through by a thorn shooter's fang (pierce) it is dead: it falls, its
// wings shut, and where it comes down it sinks onto its belly, the fang
// standing out of its back, or as often (FLIP_CHANCE; always with the
// fang gone in from under it, FANG_UNDER: that much of its way up through
// it) rolls over onto its back (over ROLL_TIME s, ROLL_LIFT px up as it
// turns, in the way ROLL_WAYS says): a fang that went in at its back then
// has gone right through it (`runThrough`), its tip standing out of its
// belly. It lies there for good (the fang left in it: cave-thorn-shooter.js carries
// it in its frame, bodyOf) — nothing about it any more but its legs: they
// kick up in the air, each foot jerking about a spot of its own (KICK_PX
// sheet px times KICK_REACH, two waves of KICK_HZ_LOW..+RANGE and
// KICK_HZ_HIGH..+RANGE of their own, in fits that never quite stop:
// KICK_FIT_FLOOR of it between them), harder at first, fainter and slower (as the time
// left to the power KICK_FADE, KICK_SLOW of their pace left at the end)
// till KICK_SEC s after it died, when they lie still, tucked — drying as
// it lies, browning to DRY_RGB (COLORS.hopperDry: its pictures multiplied
// by it) between DRY_FROM and DRY_FROM + DRY_TIME s from its death, eased
// at both ends; DEAD_STAY s after its death, once out of
// sight, it is back alive at its home (revive: the cave keeps its count
// of grasshoppers). A fang lodged in it is hidden where it is inside its
// body, the ellipse BODY_ELLIPSE (its middle off the frame's origin and
// its half axes, world px: bodyOf).
// A newt eats it as it eats a woodlouse (cave-eco.js): on a floor it comes
// to one dead and down (isHelpless) — or pounces on one alive and still on
// the soil, which dies in its jaws (bite: it stays on its belly, its legs
// kicking half tucked, KICK_HELD_TUCK, flips off) — its jaws close on what
// is left of its front end, BITE_IN sheet px inside it (biteSpot), it pulls (tug: the body shakes by TUG_PX the harder) and
// tears a piece off (bitten): its head with its front legs, then its
// middle with its wings and other legs, then the rest (BITTEN_CUTS) — each
// piece chewed in the jaws (drawChewed: held by its torn end, shrinking),
// what is left lying with its torn end showing flesh (onDraw), the last
// piece the end of it (it is gone as the climber's catch is: remove).
// Water it keeps off (the lake, the pools, the last hall's: Surface.waterAt),
// however it got over it — flung off, let go, its leap gone wrong: within
// DRY.over px over the surface it falls no faster than DRY.slow of its height
// over DRY.least px a second, its wings spread, and as low as DRY.low it
// flaps up again (DRY.climb px/s, eased DRY.ease a second) and on the way it
// faces till it is over the bank, its wings open DRY.on s more; a wall in its
// way there turns it back.
// Caught (snatch: the climber's hand has it) it is gone from the cave —
// put back on its home at once, unseen and still — for GONE_TIME..+RANGE
// s (longer than the climber may take to bring it to its mouth; asked
// again, as at every bite, that starts anew: it never turns up while it
// is still held; held by the lurker, hold, it waits for its last bite), and turns up there only once its home is out of sight:
// never before the eye. Let go whole
// (release) it is back at once where it was let go: in the air, its wings
// spread, flying off the way it faced. What holds it draws it (drawHeld):
// along the hand, its head on toward the fingers' tips, the point
// HELD_BACK sheet px behind its frame's origin and HELD_UP over it in the
// hand (its hind end gripped). It kicks — its feet tucked under their
// hips (the jumping pair's folded KICK_TRAIL behind theirs and KICK_DOWN
// under them) swing KICK_PX sheet px to and fro at KICK_HZ (KICK_UP of
// that up and down), each pair KICK_PHASE rad on from the one before, the
// far legs the other way — and beats its wings, HELD_OPEN spread, both as
// hard as it is told to. A bite takes its front off: what is left of it
// ends BITTEN_CUTS px along its body's picture after so many bites — the
// first takes its head with its eye, its feelers and its front legs
// (every leg, wing and feeler rooted past the cut goes with the piece),
// the second its middle with its wings and its other legs, the last all.
// A cut is torn and shows its flesh (cave-torn-piece.js: BITTEN_TEARS at
// TEAR_ROWS + 1 heights, FLESH_W, CAVE_CFG.jumpers.hopperFlesh). The
// piece a bite took off is drawn by its own middle (drawBitten: PIECE_MID
// px down its picture).
//
const UNIT = 0.064
const GRAVITY = 0.6
const G = CFG.game.gravity * GRAVITY
const BODY = { piece: 'hopperBody', origin: { x: 210, y: 200 }, level: 20 }
const LIFT = 55
const WALK_SPEED = 18
const WALK_SPEED_RANGE = 12
const WALK_TIME = 0.4
const WALK_TIME_RANGE = 1.2
const PAUSE_TIME = 0.8
const PAUSE_TIME_RANGE = 2.2
const TURN_CHANCE = 0.3
const END_PAD = 10
const JUMP_EVERY = 6
const JUMP_EVERY_RANGE = 9
const FEAR_R = 120
const FEAR_FACING = 110
const STARTLE_R = 220
const CALM_TIME = 7
const CALM_LEAST = 0.25
const CALM_NEAR = 2
const CURIOSITY = 0.6
const APPROACH_R = 360
const APPROACH_GAP = 14
const NEWT_FEAR_R = 150
const PLAN_GAP = 0.4
//
// Cornered by the hero: a jump away from him counts only if it takes it AWAY_LEAST px farther; else, with him
// within CORNER_R px, it leaps at his head, there in one of LEAP_TIMES s, at LEAP_MOST px/s at the most, off its
// surface at LEAP_OFF px/s at the least. He is met HERO_BODY.r px round the line from `up` px over his
// middle to `down` px under it; one on the move it kicks off at KICK_OFF px/s, flying on for one of
// PAST_FLIGHTS s: the first that lands it well.
//
const AWAY_LEAST = 70
const CORNER_R = 190
const LEAP_TIMES = [0.34, 0.27, 0.42, 0.2]
const LEAP_MOST = 800
const LEAP_OFF = 60
const LEAP_ASIDE = 12
const HERO_BODY = { up: 7, down: 16, r: 17 }
const KICK_OFF = { across: 280, up: 330 }
const PAST_FLIGHTS = [0.8, 0.35, 1.6, 0]
const HOME_R = 700
const POOL_SHORE = 4
const SQUAT = 0.14
const FEAR_TURN = 0.2
const SQUAT_DIP = 22
const JUMP_SPEED = 640
const DRY = { over: 170, slow: 8, least: 12, low: 34, climb: 90, ease: 7, on: 0.12 }
const JUMP_ANGLES = [1.1, 1.25, 0.9, 1.4]
//
// How long it is to fly in a jump tried, one after another: as long as it likes (null); fleeing, with nowhere to
// land so, only a little (s), then not at all: a plain hop.
//
const FLIGHTS = [null]
const FLIGHTS_FLEEING = [null, 0.35, 0]
const AIR_OPEN = 0.42
const OPEN_TIME = 0.12
const FLY_TIME = 0.8
const FLY_TIME_RANGE = 5.5
const FLAP_HZ = 14
const FLAP_HEARD = 0.3
const FLAP_AMP = 0.5
const FLY_SPEED = 240
const FLY_SINK = 12
const FLY_EASE = 2.5
const LAND_FIND = 22
const SIM_STEP = 1 / 30
const SIM_MOST = 9
const MARCH = 3
const PERCH_HIT = 4
const AIR_MOST = 11
const FLY_LEAST = 0.35
const DECIDE_EVERY = 0.2
const GRAB_FIND = 70
const EYE_CHANCE = 0.6
const EYE_REACH = 360
const EYE_GRIP = 5
const EYE_BULB = 0.4
const EYE_STALK = 0.4
const EYE_STALK_RANGE = 0.5
const EYE_LAND = 0.14
const EYE_SIT = 0.7
const EYE_SIT_RANGE = 1.3
const CALM_SIT = 5
const EYE_FLING = 330
const EYE_UP = 0.5
const EYE_COOL = 9
const EYE_TOP = 0.35
const TEMPER = { reach: [0.25, 0.75], urge: [0.15, 1.1], jumps: [0.6, 0.9], pace: [0.7, 0.6], fear: [0.8, 0.5], spring: [0.88, 0.24] }
const GONE_TIME = 9
const GONE_TIME_RANGE = 5
const HELD_BACK = 120
const HELD_UP = 70
const HELD_OPEN = 0.6
const KICK_PX = 55
const KICK_UP = 0.5
const KICK_HZ = 8
const KICK_PHASE = 1.9
const KICK_TRAIL = 150
const KICK_DOWN = 110
const BITTEN_CUTS = [Infinity, 262, 140, -Infinity]
const BITTEN_TEARS = [null, [14, -20, 10, -16, 22, -10, 16], [-18, 12, -22, 9, -14, 20, -8], null]
const TEAR_ROWS = 6
const FLESH_W = 22
const PIECE_KEY = 4096
const PIECE_MID = 110
//
// Legs (sheet px in its frame): each pair's hip (a point of the body's
// sprite, levelled with it), where its foot rests (ahead of the hip, on
// the soil: LIFT under the body's middle line), its pieces from the body out (their
// joints: BONES in cave-jumper-parts.js), the way its foot points, from the ankle to
// the toe (`toe`: 1 to the head), the way its knee bends (`bend`, in its
// frame: 1 clockwise), and how big it is drawn (`scale`: at its size the
// walking legs read short). Its far side's legs: hips FAR_HIP off, feet
// FAR_LIFT over the soil, darker.
//
const LEGS = [
  { name: 'hind', hip: { x: 172, y: 207 }, rest: -24, bend: 1, scale: 0.9, toe: -1, bones: ['hopperFemur', 'hopperTibia', 'hopperHindFoot'] },
  { name: 'mid', hip: { x: 245, y: 186 }, rest: 12, bend: 1, scale: 1.25, toe: 1, bones: ['hopperThigh1', 'hopperShin1', 'hopperFoot1'] },
  { name: 'front', hip: { x: 285, y: 166 }, rest: 40, bend: -1, scale: 1.25, toe: 1, bones: ['hopperThigh0', 'hopperShin0', 'hopperFoot0'] }
]
const FAR_HIP = { x: -10, y: -12 }
const FAR_LIFT = 8
//
// A foot is set FOOT_PAD px over the soil its ray finds (its claw's tip
// stands that far past it): none of it shows under the soil's edge.
//
const FOOT_PAD = 1.5
const FOOT_DOWN = 0.2
const RAY_UP = 40
const STEP_TRIGGER = 38
const STEP_TIME = 0.12
const STEP_LIFT = 26
const STEP_LEAD = 18
const IK_MARGIN = 0.5
//
// In the air (its frame): the walking legs' feet tucked TUCK px under
// their hips and TUCK_BACK behind them; the jumping legs' trailing back
// TRAIL px behind their hips and TRAIL_DOWN under them, once they have
// let go of the soil (stretched to PUSH of their reach).
//
const TUCK = 60
const TUCK_BACK = 30
const TRAIL = 300
const TRAIL_DOWN = 120
const PUSH = 0.97
//
// Wings and feelers: each wing's piece, root and tip in it, its size
// folded (`scale`) and spread (`spread`); where on the body's sprite they
// grow; folded they lie back along it (FOLD_ANGLE off its line, FOLD_LONG
// of their length, FOLD_ACROSS of their width);
// spread they stand SPREAD_ANGLE rad off its line (told the same way
// round as FOLD_ANGLE, so that opening they rise straight up off its
// back — half open, as a held one's are, they stand half way up), the
// small one SMALL_LAG of a flap behind the big one. The feelers' pieces, roots and
// tips, where on the head they grow, their angle forward and up
// (FEELER_ANGLE), their size (FEELER_SCALE).
//
const WINGS = [
  { piece: 'hopperWing0', root: { x: 319, y: 218 }, tip: { x: 6, y: 41 }, lag: 0, scale: 0.55, spread: 0.85 },
  { piece: 'hopperWing1', root: { x: 247, y: 83 }, tip: { x: 5, y: 30 }, lag: 0.35, scale: 0.55, spread: 0.8 }
]
const WING_ROOT = { x: 232, y: 52 }
const FOLD_ANGLE = Math.PI + 0.12
const FOLD_LONG = 0.95
const FOLD_ACROSS = 0.16
const SPREAD_ANGLE = Math.PI * 2 - 1.85
const FEELERS = [
  { piece: 'hopperFeeler0', root: { x: 121, y: 277 }, tip: { x: 20, y: 6 }, far: true, phase: 0 },
  { piece: 'hopperFeeler1', root: { x: 27, y: 293 }, tip: { x: 120, y: 5 }, far: false, phase: 1.3 }
]
const FEELER_ROOT = { x: 336, y: 16 }
const FEELER_ANGLE = -0.38
const FEELER_FAR = 0.18
const FEELER_SCALE = 0.3
const FEELER_SWAY = 0.12
const FEELER_HZ = 1.6
//
// Turning round (cave-round-turn.js) takes it TURN_TIME s: its body BROAD of its height
// broad; how far out to its side a leg's hip, knee, ankle and toe stand (sheet px), its
// wing's root and its feeler's; how far a wing leans out along its line, folded and
// spread, and across it, a feeler along its own; how high its small steps lift a
// foot; how much of the turn its feet take to come from where they stood.
//
const TURN_TIME = 0.32
const BROAD = 0.8
const LEG_OUT = [28, 78, 92, 100]
const WING_OUT = { root: 12, folded: 0.05, spread: 0.55, across: -0.8 }
const FEELER_OUT = { root: 14, lean: 0.45 }
const TURN_LIFT = 22
const TURN_STAND = 0.4
const VIEW_PAD = 45
const TAU = Math.PI * 2
const HALF = 0.5
const ROLL_TIME = 0.55
const ROLL_LIFT = 12
const ROLL_WAYS = [-1, 1]
const BACK_RISE = 12.5
const FANG_UNDER = 0.35
const FLIP_CHANCE = 0.5
const KICK_SEC = 6.5
const KICK_FADE = 1.7
const KICK_SLOW = 0.3
const KICK_HZ_LOW = 2.2
const KICK_HZ_LOW_RANGE = 2.4
const KICK_HZ_HIGH = 6
const KICK_HZ_HIGH_RANGE = 5
const KICK_FIT_HZ = 0.9
const KICK_FIT_RANGE = 0.8
const KICK_FIT_SHARP = 0.6
const KICK_REACH = 3.2
const KICK_FIT_FLOOR = 0.3
const KICK_LIFT = 0.35
const DRY_FROM = 1
const DRY_TIME = 10
const DEAD_STAY = 40
const DRY_RGB = parseHex(CAVE_CFG.eco.colors.hopperDry)
const BYTE_MAX = 255
const TUG_PX = 1.4
const BITE_IN = 40
const KICK_HELD_TUCK = 0.45
const BODY_ELLIPSE = { x: 1.2, y: -4.9, rx: 12, ry: 5 }
const DEG = 180 / Math.PI
const MODE = { WALK: 'walk', PAUSE: 'pause', SQUAT: 'squat', AIR: 'air', EYE: 'eye' }
const HIPS = LEGS.map(leg => toFrame(leg.hip))
const WING_AT = toFrame(WING_ROOT)
const FEELER_AT = toFrame(FEELER_ROOT)

/**
 * A grasshopper on the crawl run nearest a spot.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.parts - The jumpers' parts (cave-jumper-parts.js create)
 * @param {number} cfg.x - World X of its spot
 * @param {number} cfg.y - World Y of its spot
 * @param {number} cfg.top - World Y it lands under
 * @param {Array<Object>} [cfg.perches] - Perches over the soil (runs as Surface's, a `box` round each), filled in later as they come
 * @param {{aim: (x: number, y: number, r: number) => number, nearest: (x: number, y: number, r: number) => number, near: (i: number, x: number, y: number, spot: Object) => number, at: (i: number, spot: Object, out: Object) => boolean, shake: (i: number, vx: number) => void, isCalm: (i: number) => boolean, isHero: (i: number) => boolean, land: (i: number, vx: number) => void, onHero: (x: number, y: number, spot: Object) => number}} [cfg.eyes] - What it may sit on: one to leap at and the nearest one within r px (-1: none); how far a point is from one and the spot on it there; where a spot is now (false: it cannot be sat on); its shaking it off (a light thing: the push of its spring); whether it is a quiet perch; whether it is the hero; its landing there, how fast across; the free place on the hero's head nearest a point and the spot there (-1: none, or he does not stand)
 * @param {(x: number, y: number) => void} [cfg.onJump] - It springs off its surface at (x, y)
 * @param {(x: number, y: number, speed: number) => void} [cfg.onLand] - It comes down on the soil at (x, y), so fast (px/s)
 * @returns {Object} Grasshopper inst
 */
export function create(cfg) {
  const inst = {
    k: cfg.k,
    top: cfg.top,
    parts: cfg.parts,
    legs: LEGS.map(({ bones }) => Parts.legOf(cfg.parts, bones)),
    home: { x: cfg.x, y: cfg.y },
    runs: Surface.crawlRuns(),
    perches: cfg.perches ?? [],
    eyes: cfg.eyes ?? null,
    eye: -1,
    toEye: -1,
    sit: { bulb: true, a: 0, u: 0, side: 1 },
    touch: { bulb: true, a: 0, u: 0, side: 1 },
    seat: { x: 0, y: 0, nx: 0, ny: -1 },
    from: { x: 0, y: 0, a: 0 },
    landed: 0,
    eyeCool: Math.random() * EYE_COOL,
    mode: MODE.PAUSE,
    run: null,
    s: 0,
    way: Math.random() < HALF ? -1 : 1,
    speed: 0,
    modeFor: PAUSE_TIME * Math.random(),
    temper: temperOf(),
    seen: false,
    hero: null,
    still: 0,
    newts: [],
    toHero: false,
    decideIn: 0,
    jumpIn: JUMP_EVERY + Math.random() * JUMP_EVERY_RANGE,
    planIn: 0,
    launchFly: 0,
    launchFace: 1,
    launchWay: 1,
    turnTime: TURN_TIME,
    turnFor: 0,
    fleesHero: false,
    leaps: false,
    atHero: false,
    heroX: null,
    heroVx: 0,
    x: cfg.x,
    y: cfg.y,
    hx: 1,
    hy: 0,
    gx: 0,
    gy: 1,
    dip: 0,
    vx: 0,
    vy: 0,
    face: 1,
    turned: Parts.createTurn(),
    wetFor: -1,
    airFor: 0,
    flyFor: 0,
    open: 0,
    flap: 0,
    t: Math.random() * TAU,
    feet: LEGS.flatMap(() => [false, true]).map(far => ({ far, x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, restX: 0, restY: 0, step: 1, held: false, lx: 0, ly: 0, stoodX: 0, stoodY: 0, joints: LEG_OUT.map(() => ({ x: 0, y: 0 })), kept: JoinedLimb.createKept() })),
    group: 0,
    p: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0 },
    q: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    joints: LEG_OUT.map(() => ({ x: 0, y: 0 })),
    wingLie: { angle: 0, long: 1, across: 1 },
    sim: { x: 0, y: 0, vx: 0, vy: 0 },
    ahead: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0 },
    legsAway: false,
    gone: false,
    dead: false,
    lain: false,
    deadFor: 0,
    dryNear: null,
    dryFar: null,
    rollWay: 1,
    flips: true,
    runThrough: false,
    bites: 0,
    pull: 0,
    kicks: LEGS.flatMap(() => [0, 1]).map(() => ({ lowHz: 0, highHz: 0, low: 0, high: 0, fit: 0, fitHz: 0, ax: 0, ay: 0 })),
    base: { x: 0, y: 0, nx: 0, ny: -1, hx: 1, hy: 0, gx: 0, gy: 1 },
    goneFor: 0,
    spot: { x: cfg.x, y: cfg.y },
    pieceLo: -Infinity,
    pieceHi: Infinity,
    pieces: new Map(),
    mids: null,
    flesh: null,
    onJump: cfg.onJump ?? null,
    onLand: cfg.onLand ?? null
  }
  const at = nearestOn(inst, cfg.x, cfg.y, Infinity)
  at && settleOn(inst, at.run, at.s, inst.way)
  return inst
}

/**
 * Runs it on by a frame: its walks and pauses, its fear of the hero, its
 * jumps and flights, its legs and wings.
 * @param {Object} inst - Grasshopper inst
 * @param {number} dt - Frame time (s)
 * @param {{x: number, y: number}|null} hero - The hero's middle (null: he is not about)
 * @param {boolean} seen - Whether it is near the view
 * @param {number} still - How long the hero has stood still (s; 0: he moves)
 * @param {Array<{x: number, y: number}>} newts - The newts and woodlice out in the cave
 */
export function onUpdate(inst, dt, hero, seen, still, newts) {
  if (inst.gone) return waitAway(inst, dt, seen)
  if (inst.dead) return lieDead(inst, dt, seen)
  if (!inst.run && inst.mode !== MODE.AIR && inst.mode !== MODE.EYE) return
  inst.t += dt
  inst.planIn -= dt
  inst.eyeCool -= dt
  inst.seen = seen
  inst.hero = seen ? hero : null
  inst.heroVx = inst.hero && inst.heroX !== null && dt > 0 ? (hero.x - inst.heroX) / dt : 0
  inst.heroX = inst.hero ? hero.x : null
  inst.still = still
  inst.newts = newts
  if (inst.mode === MODE.EYE) sitOnEye(inst, dt)
  else inst.mode === MODE.AIR ? fly(inst, dt) : onSoil(inst, dt, inst.hero, seen)
  const spread = inst.mode === MODE.AIR && inst.airFor > AIR_OPEN && inst.airFor < AIR_OPEN + inst.flyFor
  inst.open += ((spread ? 1 : 0) - inst.open) * Math.min(1, dt / OPEN_TIME)
  inst.flap += dt * FLAP_HZ * inst.open
  if (!seen) {
    inst.legsAway = true
    return
  }
  inst.legsAway && inst.mode !== MODE.AIR && replant(inst)
  inst.legsAway = false
  if (inst.mode === MODE.EYE) return
  inst.mode === MODE.AIR ? airLegs(inst) : stepLegs(inst, dt)
}

/**
 * A landing or a jump of the hero's at a point: near it, it jumps away
 * (see STARTLE_R).
 * @param {Object} inst - Grasshopper inst
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function startle(inst, x, y) {
  if (inst.gone || inst.mode === MODE.AIR || inst.mode === MODE.EYE || inst.mode === MODE.SQUAT || Math.hypot(x - inst.x, y - inst.y) > STARTLE_R) return
  planJump(inst, x, true)
}

/**
 * A thorn shooter's fang has gone through it: it is dead (see the header)
 * — it falls and lies where it comes down.
 * @param {Object} inst - Grasshopper inst
 * @param {number} a - The way the fang flies (rad)
 */
export function pierce(inst, a) {
  if (inst.gone || inst.dead) return
  const under = Math.cos(a) * inst.gx + Math.sin(a) * inst.gy < -FANG_UNDER
  inst.flips = under || Math.random() < FLIP_CHANCE
  inst.runThrough = inst.flips && !under
  die(inst)
}

/**
 * Its body as an ellipse in the world (what a lodged fang is hidden in:
 * see cave-thorn-shooter.js bodyOf), as it stands, lies or is turned now.
 * @param {Object} inst - Grasshopper inst
 * @param {{x: number, y: number, a: number, rx: number, ry: number}} out - Written: its middle, turn (rad), half axes (px)
 * @returns {boolean} true
 */
export function bodyOf(inst, out) {
  const down = BODY_ELLIPSE.y + inst.dip * UNIT
  out.x = inst.x + inst.hx * BODY_ELLIPSE.x + inst.gx * down
  out.y = inst.y + inst.hy * BODY_ELLIPSE.x + inst.gy * down
  out.a = Math.atan2(inst.hy, inst.hx)
  out.rx = BODY_ELLIPSE.rx
  out.ry = BODY_ELLIPSE.ry
  return true
}

/**
 * Whether a newt may tear at it now: dead, come down and lying on its
 * soil (a fang's kill or a bite's), not caught by the climber.
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isHelpless(inst) {
  return inst.dead && inst.lain && inst.mode !== MODE.AIR && !inst.gone
}

/**
 * Whether it is stirring: alive and not standing still — walking, or
 * squatting for a spring, or in the air.
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isStirring(inst) {
  return !inst.dead && !inst.gone && inst.mode !== MODE.PAUSE
}

/**
 * Whether a newt may pounce on it now: alive, on its soil — walking or
 * pausing, not squatting for a spring nor in the air.
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isCatchable(inst) {
  return !inst.dead && !inst.gone && Boolean(inst.run) && (inst.mode === MODE.WALK || inst.mode === MODE.PAUSE)
}

/**
 * Whether the lurker may strike at it now: alive and about, on the soil or
 * sitting on something, not in the air.
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isSettled(inst) {
  return !inst.dead && !inst.gone && inst.mode !== MODE.AIR
}

/**
 * A newt's jaws have closed on it alive: it dies, lying on its belly
 * where it was, kicking in them (it does not roll over: it is held).
 * @param {Object} inst - Grasshopper inst
 */
export function bite(inst) {
  if (inst.gone || inst.dead) return
  inst.flips = false
  die(inst)
}

/**
 * Where a newt's jaws go for it (written to out): the end of what is left
 * of it, a little inside — its head while it is whole, then each torn
 * end —, as it lies now.
 * @param {Object} inst - Grasshopper inst
 * @param {{x: number, y: number}} out - Written
 * @returns {{x: number, y: number}} out
 */
export function biteSpot(inst, out) {
  const end = Math.min(inst.parts.parts.get(BODY.piece).w, BITTEN_CUTS[inst.bites]) - BITE_IN
  const at = toFrame({ x: end, y: PIECE_MID })
  out.x = toWorldX(inst, at.x, at.y)
  out.y = toWorldY(inst, at.x, at.y)
  return out
}

/**
 * The newt pulls at the piece in its jaws: it shakes the harder the harder
 * it pulls.
 * @param {Object} inst - Grasshopper inst
 * @param {number} share - How hard, 0 … 1
 */
export function tug(inst, share) {
  inst.pull = share
}

/**
 * The piece in the newt's jaws has torn off it (see the header): the
 * piece comes back to be drawn in the jaws (drawChewed); the last one
 * takes what is left, and it is gone (remove).
 * @param {Object} inst - Grasshopper inst
 * @returns {Object} The piece (a copy of it as it lies, its bite's number in `bite`)
 */
export function bitten(inst) {
  inst.mids ??= pieceMids(inst)
  inst.bites++
  inst.pull = 0
  const piece = { ...inst, feet: inst.feet.map(foot => ({ ...foot })), gone: true, spot: { x: 0, y: 0 }, pieceLo: -Infinity, pieceHi: Infinity, bite: inst.bites, turned: Parts.createTurn(), dryAt: dryOf(inst) }
  inst.bites >= BITTEN_CUTS.length - 1 && remove(inst)
  return piece
}

/**
 * Draws a piece a newt holds in its jaws (see bitten): the piece sticking
 * out of its mouth along `angle`, its torn end at the mouth, at `size` of
 * its size, as dry as it was when torn off.
 * @param {Object} piece - From bitten
 * @param {{x: number, y: number}} mouth - World point of the jaws
 * @param {number} angle - The way the newt faces (rad)
 * @param {number} size - Share of its size, 0 … 1
 */
export function drawChewed(piece, mouth, angle, size) {
  const n = piece.bite
  const half = (Math.min(piece.parts.parts.get(BODY.piece).w, BITTEN_CUTS[n - 1]) - Math.max(0, BITTEN_CUTS[n])) * HALF * UNIT * size
  const at = { x: mouth.x + Math.cos(angle) * half, y: mouth.y + Math.sin(angle) * half }
  piece.dryAt > 0 && dryTint(piece, piece.dryAt)
  drawBitten(piece, at, angle * DEG, n, size, Math.cos(angle) < 0)
  piece.dryAt > 0 && Parts.tint(piece.parts, null, null)
}

/**
 * Whether it is dead (pierce).
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isDead(inst) {
  return inst.dead
}

/**
 * How fast it goes across in the air (px/s, signed; 0 on the ground —
 * where the speed of its last or next leap is kept, not its own).
 * @param {Object} inst - Grasshopper inst
 * @returns {number}
 */
export function paceInAir(inst) {
  return inst.mode === MODE.AIR ? inst.vx : 0
}

/**
 * Which of cfg.eyes it sits on now.
 * @param {Object} inst - Grasshopper inst
 * @returns {number} Its index (-1: none)
 */
export function seatOf(inst) {
  return inst.mode === MODE.EYE && !inst.gone ? inst.eye : -1
}

/**
 * Whether it is about (not caught and gone).
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isAbout(inst) {
  return !inst.gone
}

/**
 * Something caught it (the climber's hand): it is gone for a while — the
 * wait starts anew every time this is asked —, then turns up at its home
 * once that is out of sight.
 * @param {Object} inst - Grasshopper inst
 */
export function snatch(inst) {
  inst.goneFor = GONE_TIME + Math.random() * GONE_TIME_RANGE
  inst.turned = Parts.createTurn()
  if (inst.gone) return
  inst.gone = true
  comeHome(inst)
  inst.spot.x = inst.x
  inst.spot.y = inst.y
}

/**
 * Something caught it and holds it as long as it eats it (the lurker's
 * jaws): it is gone till snatch is called, and for its time away after that.
 * @param {Object} inst - Grasshopper inst
 */
export function hold(inst) {
  snatch(inst)
  inst.goneFor = Infinity
}

/**
 * What caught it has let it go at a spot, whole: it is back at once, in
 * the air there, its wings spread, and flies off.
 * @param {Object} inst - Grasshopper inst
 * @param {{x: number, y: number}} at - Where it was let go (world)
 */
export function release(inst, at) {
  inst.gone = false
  inst.mode = MODE.AIR
  inst.run = null
  inst.x = at.x
  inst.y = at.y
  inst.vx = 0
  inst.vy = 0
  inst.dip = 0
  inst.face = inst.hx < 0 ? -1 : 1
  inst.airFor = AIR_OPEN
  inst.flyFor = FLY_TIME + Math.random() * FLY_TIME_RANGE * inst.temper.reach
  for (let i = 0; i < inst.feet.length; i++) inst.feet[i].held = false
}

/**
 * Whether it is flapping its wings near the view (heard: its wings
 * FLAP_HEARD spread at least).
 * @param {Object} inst - Grasshopper inst
 * @returns {boolean}
 */
export function isFlapping(inst) {
  return !inst.gone && inst.seen && inst.open > FLAP_HEARD
}

/**
 * Draws it, near the view.
 * @param {Object} inst - Grasshopper inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  if (inst.gone || inst.x < view.left - VIEW_PAD || inst.x > view.right + VIEW_PAD || inst.y < view.top - VIEW_PAD || inst.y > view.bottom + VIEW_PAD) return
  const dry = dryOf(inst)
  dry > 0 && dryTint(inst, dry)
  inst.pieceHi = BITTEN_CUTS[inst.bites]
  Parts.turnRound(inst.turned, inst.k, inst, inst.turnTime)
  inst.turned.began && inst.feet.forEach(keepStood)
  drawParts(inst, UNIT)
  inst.pieceHi = Infinity
  dry > 0 && Parts.tint(inst.parts, null, null)
}

/**
 * Draws it held by something (the climber's hand; see the header): its
 * gripped point at `at`, its head on along `angle`, kicking and beating
 * its wings, with what has been bitten off it gone.
 * @param {Object} inst - Grasshopper inst
 * @param {{x: number, y: number}} at - World point
 * @param {number} angle - Turn (degrees)
 * @param {number} kick - How hard it kicks (0 … 1)
 * @param {number} bitten - Bites taken off its front (each leaves a shorter piece)
 * @param {number} [size=1] - Share of its size (it shrinks as the lurker chews it)
 */
export function drawHeld(inst, at, angle, kick, bitten, size = 1) {
  if (!inst.gone) return
  inst.pieceHi = BITTEN_CUTS[Math.min(bitten, BITTEN_CUTS.length - 1)]
  layHeld(inst, at, angle, -HELD_BACK, -HELD_UP, size)
  kickLegs(inst, kick)
  inst.t = inst.k.time()
  inst.open = HELD_OPEN * kick
  inst.flap = inst.t * FLAP_HZ
  drawParts(inst, UNIT * size)
  wholeAgain(inst)
}

/**
 * Draws the piece a bite took off it held (what is being chewed): the
 * piece's middle at `at`, turned `angle` degrees, at `size` of its own
 * size.
 * @param {Object} inst - Grasshopper inst
 * @param {{x: number, y: number}} at - World point
 * @param {number} angle - Turn (degrees)
 * @param {number} bite - Which bite took it (1: the first)
 * @param {number} [size=1] - Share of its size (it shrinks as it is chewed)
 * @param {boolean} [mirrored=false] - Drawn mirrored (the back down, as when it faces left: a newt's jaws)
 */
export function drawBitten(inst, at, angle, bite, size = 1, mirrored = false) {
  if (!inst.gone || size <= 0) return
  const n = Math.max(1, Math.min(bite, BITTEN_CUTS.length - 1))
  inst.pieceHi = BITTEN_CUTS[n - 1]
  inst.pieceLo = BITTEN_CUTS[n]
  inst.mids ??= pieceMids(inst)
  layHeld(inst, at, angle, inst.mids[n].x, inst.mids[n].y, size, mirrored ? -1 : 1)
  kickLegs(inst, 0)
  inst.open = 0
  drawParts(inst, UNIT * size)
  wholeAgain(inst)
}
//
// Its parts as it stands in its frame now, `unit` world px a sheet px:
// the far side's feeler, wing and legs, its body, the near side's — of
// each only what is rooted in its piece (pieceLo … pieceHi along its
// body's picture; a whole one's are endless).
//
function drawParts(inst, unit) {
  const k = inst.k
  const mirror = inst.hx * inst.gy - inst.hy * inst.gx < 0 ? -1 : 1
  k.pushTransform()
  k.pushTranslate(inst.parts.v.set(inst.x, inst.y))
  k.pushRotate((Math.atan2(inst.hy, inst.hx) + inst.turned.off) * DEG)
  k.pushScale(inst.parts.s.set(unit, unit * mirror))
  inst.turned.turn < 1 && !isBitten(inst) ? drawTurning(inst) : drawPieces(inst)
  k.popTransform()
}
function isBitten(inst) {
  return inst.pieceLo > -Infinity || inst.pieceHi < Infinity
}
function drawPieces(inst) {
  const headed = isIn(inst, FEELER_ROOT.x)
  const winged = isIn(inst, WING_ROOT.x)
  headed && drawFeeler(inst, FEELERS[0])
  winged && drawWing(inst, WINGS[0], true)
  for (let i = 0; i < LEGS.length; i++) isIn(inst, LEGS[i].hip.x) && drawLeg(inst, i * 2 + 1)
  drawTrunk(inst)
  for (let i = 0; i < LEGS.length; i++) isIn(inst, LEGS[i].hip.x) && drawLeg(inst, i * 2)
  winged && drawWing(inst, WINGS[1], false)
  winged && drawWing(inst, WINGS[0], false)
  headed && drawFeeler(inst, FEELERS[1])
}
//
// Turning round: what stands out to either side of it behind its middle, its round
// body, what stands before it.
//
function drawTurning(inst) {
  const { parts, turned: { round } } = inst
  for (let i = 0; i < inst.feet.length; i++) poseLeg(inst, i)
  drawTurnedSides(inst, false)
  RoundTurn.drawRound(inst.k, Parts.frameOf(parts), parts.parts.get(BODY.piece), round, { x: 0, y: inst.dip, pivot: BODY.origin, breadth: BROAD, color: Parts.colorOf(parts), angle: BODY.level / DEG })
  drawTurnedSides(inst, true)
}
function drawTurnedSides(inst, before) {
  const { parts, turned: { round } } = inst
  for (let side = -1; side <= 1; side += 2) {
    const share = RoundTurn.nearness(round, side)
    Parts.mix(parts, share)
    RoundTurn.depth(round, FEELER_AT.x, side * FEELER_OUT.root) > 0 === before && drawTurnedFeeler(inst, side, share)
    LEGS.forEach((leg, n) => RoundTurn.depth(round, HIPS[n].x, side * LEG_OUT[0]) > 0 === before && drawTurnedLeg(inst, n, side))
    if (RoundTurn.depth(round, -WING_OUT.root, side * WING_OUT.root) > 0 !== before) continue
    drawTurnedWing(inst, WINGS[1], side, share)
    drawTurnedWing(inst, WINGS[0], side, 1)
  }
  Parts.mix(parts, null)
}
function drawTurnedLeg(inst, n, side) {
  const { round } = inst.turned
  const at = RoundTurn.layLeg(round, side, tripodOf(n * 2 + (side > 0 ? 0 : 1)), inst.feet[n * 2].joints, inst.feet[n * 2 + 1].joints, LEG_OUT, TURN_LIFT, inst.joints)
  layLeg(inst, n, at, round.c < 0, false)
}
function drawTurnedWing(inst, wing, side, opacity) {
  const { parts } = inst
  const { angle, long, across } = wingOf(inst, wing)
  RoundTurn.drawPlate(inst.k, Parts.frameOf(parts), parts.parts.get(wing.piece), inst.turned.round, {
    root: wing.root,
    tip: wing.tip,
    x: WING_AT.x,
    y: WING_AT.y + inst.dip,
    z: side * WING_OUT.root,
    angle,
    long,
    across,
    outward: side * (WING_OUT.folded + (WING_OUT.spread - WING_OUT.folded) * inst.open),
    slant: side * WING_OUT.across,
    color: Parts.colorOf(parts),
    opacity
  })
}
function drawTurnedFeeler(inst, side, share) {
  const { parts } = inst
  const feeler = FEELERS[share > HALF ? 1 : 0]
  RoundTurn.drawRope(inst.k, Parts.frameOf(parts), parts.parts.get(feeler.piece), inst.turned.round, {
    x: FEELER_AT.x,
    y: FEELER_AT.y + inst.dip,
    z: side * FEELER_OUT.root,
    angle: feelerAngle(inst, feeler) - Math.atan2(feeler.tip.y - feeler.root.y, feeler.tip.x - feeler.root.x),
    outward: side * FEELER_OUT.lean,
    size: FEELER_SCALE,
    color: Parts.colorOf(parts)
  })
}
//
// A foot as it was drawn last: where it stood as it began to turn round, seen the way it
// faced.
//
function keepStood(foot) {
  foot.stoodX = foot.lx
  foot.stoodY = foot.ly
}
//
// Whether a point `x` px along its body's picture lies in its piece.
//
function isIn(inst, x) {
  return x >= inst.pieceLo && x < inst.pieceHi
}
//
// Its body: the whole picture — or, bitten, its piece of it: the picture
// between the cuts, their lines torn, the flesh showing along each
// (cave-torn-piece.js; made once per piece), under the picture's own
// place and turn.
//
function drawTrunk(inst) {
  const lo = inst.pieceLo
  const hi = inst.pieceHi
  if (lo === -Infinity && hi === Infinity) return Parts.drawPart(inst.parts, BODY.piece, 0, inst.dip, BODY.origin, BODY.level, 1)
  const k = inst.k
  const parts = inst.parts
  const part = parts.parts.get(BODY.piece)
  const frame = Parts.frameOf(parts)
  const x0 = Math.max(0, lo) - BODY.origin.x
  const x1 = Math.min(part.w, hi) - BODY.origin.x
  if (!frame || x1 <= x0) return
  const key = x0 * PIECE_KEY + x1
  let piece = inst.pieces.get(key)
  piece || inst.pieces.set(key, (piece = TornPiece.create(k, part, frame.q, BODY.origin, x0, x1, tearAt(lo), tearAt(hi), TEAR_ROWS, FLESH_W)))
  inst.flesh ??= getRGB(k, CAVE_CFG.jumpers.hopperFlesh)
  k.pushTransform()
  k.pushTranslate(parts.v.set(0, inst.dip))
  k.pushRotate(BODY.level)
  TornPiece.onDraw(piece, frame.tex, parts.tintNear ?? parts.near, inst.flesh)
  k.popTransform()
}
//
// Each bitten-off piece's middle in its frame, by the bite that took it
// (none for no bite): half way between its cuts, PIECE_MID down its
// picture.
//
function pieceMids(inst) {
  const wide = inst.parts.parts.get(BODY.piece).w
  return BITTEN_CUTS.map((lo, n) => (n ? toFrame({ x: (Math.max(0, lo) + Math.min(wide, BITTEN_CUTS[n - 1])) * HALF, y: PIECE_MID }) : null))
}
//
// A cut's torn line (null where the body simply ends).
//
function tearAt(cut) {
  return BITTEN_TEARS[BITTEN_CUTS.indexOf(cut)] ?? null
}
//
// Its frame laid for a held draw: the point (lx, ly) of its frame (sheet
// px, drawn `size` of its size) at a world point, its head on along
// `angle` degrees, its down a quarter turn on from that (the other way
// round: turn -1).
//
function layHeld(inst, at, angle, lx, ly, size, turn = 1) {
  const a = angle / DEG
  inst.hx = Math.cos(a)
  inst.hy = Math.sin(a)
  inst.gx = -inst.hy * turn
  inst.gy = inst.hx * turn
  inst.dip = 0
  inst.x = at.x - (inst.hx * lx + inst.gx * ly) * UNIT * size
  inst.y = at.y - (inst.hy * lx + inst.gy * ly) * UNIT * size
}
//
// A held one's feet (see KICK_PX): tucked under their hips, swinging as
// hard as it kicks.
//
function kickLegs(inst, kick) {
  const t = inst.k.time() * KICK_HZ * TAU
  for (let i = 0; i < inst.feet.length; i++) {
    const foot = inst.feet[i]
    const n = legOf(i)
    const hip = hipOf(inst, i)
    const phase = t + n * KICK_PHASE + (foot.far ? Math.PI : 0)
    const lx = hip.x - (n === 0 ? KICK_TRAIL : TUCK_BACK) + Math.sin(phase) * KICK_PX * kick
    const ly = hip.y + (n === 0 ? KICK_DOWN : TUCK) + Math.cos(phase) * KICK_PX * KICK_UP * kick
    foot.x = toWorldX(inst, lx, ly)
    foot.y = toWorldY(inst, lx, ly)
  }
}
//
// After a held draw: whole again, and back where it waits (its home).
//
function wholeAgain(inst) {
  inst.pieceLo = -Infinity
  inst.pieceHi = Infinity
  inst.x = inst.spot.x
  inst.y = inst.spot.y
}
//
// Dead from now on: it drops, each leg's kicks drawn.
//
function die(inst) {
  inst.dead = true
  inst.mode = MODE.AIR
  inst.run = null
  inst.vy = Math.max(0, inst.vy)
  inst.airFor = AIR_OPEN
  inst.flyFor = 0
  inst.rollWay = ROLL_WAYS[Math.floor(Math.random() * ROLL_WAYS.length)]
  drawKicks(inst)
}
//
// Each leg's kicks drawn anew.
//
function drawKicks(inst) {
  for (const kick of inst.kicks) {
    kick.lowHz = KICK_HZ_LOW + Math.random() * KICK_HZ_LOW_RANGE
    kick.highHz = KICK_HZ_HIGH + Math.random() * KICK_HZ_HIGH_RANGE
    kick.low = Math.random() * TAU
    kick.high = Math.random() * TAU
    kick.fit = Math.random() * TAU
    kick.fitHz = KICK_FIT_HZ + Math.random() * KICK_FIT_RANGE
    kick.ax = Math.random() * 2 - 1
    kick.ay = Math.random() * 2 - 1
  }
}
//
// Dead (pierce): its wings shutting, it falls till it is down on the soil,
// then sinks down or rolls over onto its back (rollOver) and lies there,
// its legs kicking (flailLegs) till they lie still. One that never comes down
// (out of the world, or AIR_MOST s on soil it finds no run on to lie on)
// stays where it is and comes back to life all the same.
//
function lieDead(inst, dt, seen) {
  inst.open -= inst.open * Math.min(1, dt / OPEN_TIME)
  const falls = inst.mode === MODE.AIR && inst.y < Layout.WORLD_H && inst.airFor < AIR_MOST
  if (falls) {
    const wasX = inst.x
    const wasY = inst.y
    airStep(inst, dt, inst.airFor, 0, inst.face)
    inst.airFor += dt
    const hit = meet(inst, wasX, wasY, inst.x, inst.y)
    hit && grab(inst, hit, wasX, wasY)
  }
  const down = inst.mode !== MODE.AIR
  const still = down || !falls
  still && (inst.deadFor += dt)
  down && (inst.lain || layBase(inst))
  down && rollOver(inst)
  down && spinKicks(inst, dt)
  if (!seen) {
    inst.legsAway = true
    inst.deadFor >= DEAD_STAY && revive(inst)
    return
  }
  down ? flailLegs(inst) : airLegs(inst)
  inst.legsAway = false
}
//
// Where it came down, kept: the surface point it lies on, its normal and
// its frame as it stood — what rollOver turns it about.
//
function layBase(inst) {
  const base = inst.base
  inst.lain = true
  base.x = inst.p.x
  base.y = inst.p.y
  base.nx = inst.p.nx
  base.ny = inst.p.ny
  base.hx = inst.hx
  base.hy = inst.hy
  base.gx = inst.gx
  base.gy = inst.gy
}
//
// Down dead, rolled over by ROLL_TIME s after it landed (eased): its
// frame turned half a turn about its middle — its head rising first or
// its tail (rollWay) — its middle lifted ROLL_LIFT px as it turns and
// settling BACK_RISE px over the soil, its squat let go: on its back, its
// legs up.
//
function rollOver(inst) {
  const base = inst.base
  const e = inst.flips ? smooth(Math.min(1, inst.deadFor / ROLL_TIME)) : 0
  const turn = Math.PI * e
  const c = Math.cos(turn)
  const s = Math.sin(turn) * inst.rollWay
  const stood = groundOf(inst) * UNIT
  const rise = stood + (BACK_RISE - stood) * e + ROLL_LIFT * Math.sin(turn)
  inst.hx = base.hx * c - base.gx * s
  inst.hy = base.hy * c - base.gy * s
  inst.gx = base.gx * c + base.hx * s
  inst.gy = base.gy * c + base.hy * s
  inst.dip = inst.flips ? SQUAT_DIP * (1 - e) : 0
  inst.x = base.x + base.nx * rise + (Math.random() - HALF) * TUG_PX * inst.pull
  inst.y = base.y + base.ny * rise + (Math.random() - HALF) * TUG_PX * inst.pull
}
//
// Each foot's two waves and its fits going on at the pace the kicking has
// left (see KICK_SLOW).
//
function spinKicks(inst, dt) {
  const pace = KICK_SLOW + (1 - KICK_SLOW) * kickPower(inst)
  for (const kick of inst.kicks) {
    kick.low += dt * TAU * kick.lowHz * pace
    kick.high += dt * TAU * kick.highHz * pace
    kick.fit += dt * TAU * kick.fitHz * pace
  }
}
//
// How hard it still kicks: 1 as it dies, 0 once KICK_SEC s have gone.
//
function kickPower(inst) {
  return Math.pow(Math.max(0, 1 - inst.deadFor / KICK_SEC), KICK_FADE)
}
//
// Its legs as it lies on its back: tucked up toward its belly as it rolls
// (from where they stood on the soil), each foot jerking about its tucked
// spot by its two waves, in fits (see the header) — fainter and slower
// with the time, still at the end.
//
function flailLegs(inst) {
  thrashLegs(inst, inst.flips ? smooth(Math.min(1, inst.deadFor / ROLL_TIME)) : KICK_HELD_TUCK, kickPower(inst))
}
//
// Its feet as they kick, tucked `tuck` of the way to its belly, `power` as
// hard as at the most.
//
function thrashLegs(inst, tuck, power) {
  const ground = groundOf(inst)
  for (let i = 0; i < inst.feet.length; i++) {
    const kick = inst.kicks[i]
    const n = legOf(i)
    const far = inst.feet[i].far
    const hip = hipOf(inst, i)
    const restX = HIPS[n].x + LEGS[n].rest + (far ? FAR_HIP.x : 0)
    const tuckX = hip.x - (n === 0 ? KICK_TRAIL : TUCK_BACK)
    const tuckY = hip.y + (n === 0 ? KICK_DOWN : TUCK)
    const fit = KICK_FIT_FLOOR + (1 - KICK_FIT_FLOOR) * Math.pow(Math.max(0, Math.sin(kick.fit)), KICK_FIT_SHARP)
    const wave = Math.sin(kick.low) * (1 - HALF) + Math.sin(kick.high) * HALF
    const lift = Math.cos(kick.low * 1.3 + kick.high * HALF) * (1 - KICK_LIFT) + Math.sin(kick.high * 0.8) * KICK_LIFT
    const amp = KICK_PX * KICK_REACH * power * fit * tuck
    const lx = restX + (tuckX - restX) * tuck + kick.ax * amp * wave
    const ly = ground + (tuckY - ground) * tuck + kick.ay * amp * lift
    inst.feet[i].x = toWorldX(inst, lx, ly)
    inst.feet[i].y = toWorldY(inst, lx, ly)
  }
}
//
// How far under its middle a dead one's soil is (sheet px): one that sinks
// onto its belly lies SQUAT_DIP lower, its frame and all — the fang in it
// goes down with it.
//
function groundOf(inst) {
  return inst.flips ? LIFT : LIFT - SQUAT_DIP
}
//
// How dry it is now: 0 alive … 1 dry (see DRY_FROM).
//
function dryOf(inst) {
  return inst.dead ? smooth(Math.min(1, Math.max(0, (inst.deadFor - DRY_FROM) / DRY_TIME))) : 0
}
//
// Eaten up: gone as a caught one is (snatch), alive again at its home
// after its wait — whole.
//
function remove(inst) {
  inst.dead = false
  inst.deadFor = 0
  inst.lain = false
  inst.flips = true
  inst.bites = 0
  inst.pull = 0
  snatch(inst)
}
//
// Dead long enough and out of sight (see DEAD_STAY): alive again at its
// home, standing still.
//
function revive(inst) {
  inst.dead = false
  inst.deadFor = 0
  inst.lain = false
  inst.flips = true
  inst.bites = 0
  inst.legsAway = true
  comeHome(inst)
}
//
// Its pictures as dried `dry` of the way (see DRY_RGB): its near parts'
// colour, and its far parts' as much darker as they are drawn.
//
function dryTint(inst, dry) {
  const far = inst.parts.far.r / BYTE_MAX
  inst.dryNear ??= inst.k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)
  inst.dryFar ??= inst.k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)
  inst.dryNear.r = Math.round(BYTE_MAX + (DRY_RGB[0] - BYTE_MAX) * dry)
  inst.dryNear.g = Math.round(BYTE_MAX + (DRY_RGB[1] - BYTE_MAX) * dry)
  inst.dryNear.b = Math.round(BYTE_MAX + (DRY_RGB[2] - BYTE_MAX) * dry)
  inst.dryFar.r = Math.round(inst.dryNear.r * far)
  inst.dryFar.g = Math.round(inst.dryNear.g * far)
  inst.dryFar.b = Math.round(inst.dryNear.b * far)
  Parts.tint(inst.parts, inst.dryNear, inst.dryFar)
}
//
// Caught and gone: its wait runs on; over, it turns up at its home once
// that is out of sight.
//
function waitAway(inst, dt, seen) {
  inst.goneFor -= dt
  if (inst.goneFor > 0 || seen) return
  inst.gone = false
  comeHome(inst)
}
//
// Put on the crawl run nearest its home, standing still, its wings shut.
//
function comeHome(inst) {
  const home = nearestOn(inst, inst.home.x, inst.home.y, Infinity)
  home && settleOn(inst, home.run, home.s, inst.way)
  inst.open = 0
}
//
// On its surface: fear first, then its walks and pauses, its squat before
// a jump.
//
function onSoil(inst, dt, hero, seen) {
  const d = hero ? Math.hypot(hero.x - inst.x, hero.y - inst.y) : Infinity
  const reach = fearReach(inst) + (hero && isFacing(inst, hero.x) && inst.still === 0 ? FEAR_FACING : 0)
  if (d < reach && inst.mode !== MODE.SQUAT) planJump(inst, hero.x, true)
  const newt = seen && inst.mode !== MODE.SQUAT ? nearNewt(inst) : null
  newt && planJump(inst, newt.x)
  inst.mode === MODE.WALK && inst.toHero && d < reach + APPROACH_GAP && setMode(inst, MODE.PAUSE, PAUSE_TIME, PAUSE_TIME_RANGE)
  inst.modeFor -= dt
  if (inst.mode === MODE.SQUAT) return squat(inst, dt)
  inst.mode === MODE.WALK ? walk(inst, dt) : (inst.speed = 0)
  inst.jumpIn -= inst.mode === MODE.PAUSE ? dt : 0
  if (inst.modeFor > 0) return frame(inst)
  if (seen && inst.mode === MODE.PAUSE && inst.jumpIn <= 0) {
    inst.jumpIn = (JUMP_EVERY + Math.random() * JUMP_EVERY_RANGE) * inst.temper.jumps
    aimAtEye(inst) || planJump(inst, null)
    if (inst.mode === MODE.SQUAT) return frame(inst)
  }
  inst.mode === MODE.WALK ? setMode(inst, MODE.PAUSE, PAUSE_TIME, PAUSE_TIME_RANGE) : startWalk(inst)
  frame(inst)
}
//
// The nearest newt, woodlouse or climber within its fear of them (see
// NEWT_FEAR_R), or null.
//
function nearNewt(inst) {
  let near = null
  let best = NEWT_FEAR_R * inst.temper.fear
  for (let i = 0; i < inst.newts.length; i++) {
    const d = Math.hypot(inst.newts[i].x - inst.x, inst.newts[i].y - inst.y)
    if (d >= best) continue
    best = d
    near = inst.newts[i]
  }
  return near
}
//
// How near it lets the hero come (see CALM_TIME).
//
function fearReach(inst) {
  const calm = Math.max(CALM_LEAST, 1 - inst.still / (CALM_TIME * inst.temper.fear))
  return FEAR_R * inst.temper.fear * calm
}
//
// Whether it has its head toward a world X: one that has must turn round before it can jump away,
// and minds a hero on the move from FEAR_FACING px farther.
//
function isFacing(inst, x) {
  return (x - inst.x) * inst.hx > 0
}
function setMode(inst, mode, time, range) {
  inst.mode = mode
  inst.modeFor = time + Math.random() * range
}
//
// A walk: the way it faces, or (TURN_CHANCE) back — toward a still hero
// now and then (see CALM_NEAR), home first when far.
//
function startWalk(inst) {
  inst.turnTime = TURN_TIME
  const hero = inst.hero
  inst.toHero = Boolean(hero) && inst.still >= CALM_NEAR && Math.hypot(hero.x - inst.x, hero.y - inst.y) < APPROACH_R && Math.random() < CURIOSITY
  inst.way = walkWay(inst)
  inst.speed = (WALK_SPEED + Math.random() * WALK_SPEED_RANGE) * inst.temper.pace
  setMode(inst, MODE.WALK, WALK_TIME, WALK_TIME_RANGE)
}
function walkWay(inst) {
  const far = Math.hypot(inst.x - inst.home.x, inst.y - inst.home.y) > HOME_R
  const to = inst.toHero ? inst.hero : far && inst.home
  if (to) return Math.sign((to.x - inst.x) * inst.p.tx + (to.y - inst.y) * inst.p.ty) || inst.way
  return Math.random() < TURN_CHANCE ? -inst.way : inst.way
}
function walk(inst, dt) {
  const run = inst.run
  const s = inst.s + inst.way * inst.speed * dt
  if ((!run.closed && (s < END_PAD || s > run.len - END_PAD)) || barred(inst, run, s)) {
    inst.way = -inst.way
    return
  }
  inst.s = run.closed ? ((s % run.len) + run.len) % run.len : s
}
//
// Whether the run's point at `s` lies in a pool or over its height (its
// walk turns back).
//
function barred(inst, run, s) {
  Surface.sample(run, s, inst.ahead)
  return inst.ahead.y < inst.top || Surface.waterAt(inst.ahead.x, inst.ahead.y, POOL_SHORE) !== null
}
//
// Its body on its run: its middle LIFT over the run's point, its line
// along the run's tangent the way it heads, its down into the soil (its
// squat is drawn: its body lowered by inst.dip in its own frame).
//
function frame(inst) {
  Surface.sample(inst.run, inst.s, inst.p)
  const p = inst.p
  inst.hx = p.tx * inst.way
  inst.hy = p.ty * inst.way
  inst.gx = -p.nx
  inst.gy = -p.ny
  inst.x = p.x + p.nx * LIFT * UNIT
  inst.y = p.y + p.ny * LIFT * UNIT
}
function settleOn(inst, run, s, way) {
  inst.run = run
  inst.s = s
  inst.way = way
  inst.mode = MODE.PAUSE
  inst.modeFor = PAUSE_TIME
  inst.dip = 0
  frame(inst)
  for (let i = 0; i < inst.feet.length; i++) plantAt(inst, i)
}
//
// The squat before a spring: turned round first if it has to (readyJump), its hips sink,
// then it springs off — or, the hero it flees gone past it meanwhile, looks for a jump the other way.
//
function squat(inst, dt) {
  inst.modeFor <= SQUAT && (inst.dip = Math.min(SQUAT_DIP, inst.dip + SQUAT_DIP * dt / SQUAT))
  frame(inst)
  if (inst.modeFor > 0) return
  if (inst.leaps) return leap(inst)
  if (!inst.fleesHero || !inst.hero || (inst.hero.x - inst.x) * inst.launchFace <= 0) return springOff(inst)
  planAnew(inst)
}
function planAnew(inst) {
  inst.dip = 0
  inst.planIn = 0
  planJump(inst, inst.hero.x, true)
}
//
// Cornered, its squat over: off at the hero where he is by now — or, he gone past it or out of
// reach meanwhile, another way out is looked for.
//
function leap(inst) {
  const face = inst.launchFace
  if (!inst.hero) return setMode(inst, MODE.PAUSE, PAUSE_TIME, PAUSE_TIME_RANGE)
  if (!aimAtHero(inst) || inst.launchFace !== face) return planAnew(inst)
  springOff(inst)
  inst.atHero = true
}
//
// Its jump worked out: it squats for it, turned round on the spot before that when its head is the other way.
//
function readyJump(inst, flees, fleesHero = false) {
  const turns = inst.launchWay !== inst.way
  inst.fleesHero = fleesHero
  inst.leaps = false
  inst.speed = 0
  inst.turnTime = flees ? FEAR_TURN : TURN_TIME
  inst.way = inst.launchWay
  setMode(inst, MODE.SQUAT, turns ? inst.turnTime + SQUAT : SQUAT, 0)
}
//
// A jump worked out first (see SIM_STEP): only the way away from a threat at
// `fromX` (`isHero`: the hero; none: the way it faces, then the other), each of its angles; the first
// that lands on soil it may walk on is the one it squats for — with none,
// it walks off away (a threat) or stays. From the hero only a jump that takes it well away
// (AWAY_LEAST) is taken at first; with none, and no room to walk off, it is cornered: it leaps at him —
// else a short hop is good enough.
//
function planJump(inst, fromX, isHero = false) {
  if (inst.planIn > 0) return
  inst.planIn = PLAN_GAP
  inst.toEye = -1
  const ahead = Math.sign(inst.hx) || inst.face
  const ways = fromX === null ? [ahead, -ahead] : [Math.sign(inst.x - fromX) || ahead]
  if (findJump(inst, ways, fromX, isHero ? AWAY_LEAST : 0)) return readyJump(inst, fromX !== null, isHero)
  if (isHero && !hasRoom(inst, fromX) && aimAtHero(inst)) {
    readyJump(inst, true)
    inst.leaps = true
    return
  }
  if (isHero && findJump(inst, ways, fromX, 0)) return readyJump(inst, true, true)
  if (fromX === null) return
  inst.turnTime = FEAR_TURN
  inst.way = Math.sign((inst.x - fromX) * inst.p.tx) || inst.way
  inst.speed = (WALK_SPEED + WALK_SPEED_RANGE) * inst.temper.pace
  setMode(inst, MODE.WALK, WALK_TIME, WALK_TIME_RANGE)
}
//
// The first jump that lands well of all it may try (`ways`; FLIGHTS, JUMP_ANGLES), `least` px farther from
// what it flees; whether there is one.
//
function findJump(inst, ways, fromX, least) {
  for (const flyFor of fromX === null ? FLIGHTS : FLIGHTS_FLEEING) {
    for (const side of ways) {
      if (JUMP_ANGLES.some(angle => tryLaunch(inst, side, angle, fromX, flyFor, least))) return true
    }
  }
  return false
}
//
// Whether its surface goes on away from what is at `fromX`: AWAY_LEAST px along it, half of that across at the
// least (no wall there), no pool.
//
function hasRoom(inst, fromX) {
  const away = Math.sign(inst.x - fromX) || inst.face
  const s = inst.s + AWAY_LEAST * away * (Math.sign(inst.p.tx) || 1)
  if (!inst.run.closed && (s < END_PAD || s > inst.run.len - END_PAD)) return false
  return !barred(inst, inst.run, inst.run.closed ? (s + inst.run.len) % inst.run.len : s) && (inst.ahead.x - inst.x) * away > AWAY_LEAST * HALF
}
//
// A leap at the hero worked out: at his head, where he will be by then (never past itself: he
// runs up to it), with no soil in between; whether there is one.
//
function aimAtHero(inst) {
  const { hero, p, sim } = inst
  if (!hero || Math.hypot(hero.x - inst.x, hero.y - inst.y) > CORNER_R) return false
  const side = Math.sign(hero.x - inst.x) || inst.face
  for (const time of LEAP_TIMES) {
    const across = Math.max(LEAP_ASIDE, (hero.x + inst.heroVx * time - inst.x) * side)
    const vx = side * across / time
    const vy = (hero.y - HERO_BODY.up - HERO_BODY.r - inst.y) / time - G * time * HALF
    if (Math.hypot(vx, vy) > LEAP_MOST || vx * p.nx + vy * p.ny < LEAP_OFF) continue
    sim.x = inst.x
    sim.y = inst.y
    sim.vx = vx
    sim.vy = vy
    if (!isClear(inst, time)) continue
    inst.vx = vx
    inst.vy = vy
    inst.launchFly = FLY_TIME
    inst.launchFace = side
    inst.launchWay = Math.sign(p.ty * p.nx - p.tx * p.ny) * side || inst.way
    return true
  }
  return false
}
//
// Whether a flight begun in inst.sim meets no soil for `time` s, or not before it is at the hero.
//
function isClear(inst, time) {
  const { sim } = inst
  for (let t = 0; t < time; t += SIM_STEP) {
    const wasX = sim.x
    const wasY = sim.y
    airStep(sim, SIM_STEP, t, 0, 1)
    if (touchesHero(inst, sim.x, sim.y)) return true
    if (t > 0 && meet(inst, wasX, wasY, sim.x, sim.y)) return false
  }
  return true
}
function touchesHero({ hero }, x, y) {
  const dy = y - Math.max(hero.y - HERO_BODY.up, Math.min(hero.y + HERO_BODY.down, y))
  return Math.hypot(x - hero.x, dy) < HERO_BODY.r + LIFT * UNIT
}
//
// At the hero it leapt at, once it touches him: down on his head if he stands (true then), else kicked off him,
// up and on over him, the way it faces.
//
function strikeHero(inst) {
  if (!inst.hero || !touchesHero(inst, inst.x, inst.y)) return false
  inst.atHero = false
  const seat = inst.eyes ? inst.eyes.onHero(inst.x, inst.y, inst.touch) : -1
  if (seat >= 0) {
    sitDown(inst, seat)
    return true
  }
  inst.onJump?.(inst.x, inst.y)
  inst.vx = inst.face * KICK_OFF.across
  inst.vy = -KICK_OFF.up
  inst.airFor = AIR_OPEN
  inst.flyFor = PAST_FLIGHTS.find(time => simulate(inst, inst.x, inst.y, inst.vx, inst.vy, inst.airFor, time, inst.face)) ?? PAST_FLIGHTS[0]
  return false
}
//
// One launch tried: off the surface toward `side` (world, along X) at
// `angle` off it; kept (its velocity, its flight time) if its whole flight
// lands well — and, fleeing, `least` px farther from the threat than it is. `flies`: how long it flies (see FLIGHTS).
//
function tryLaunch(inst, side, angle, fromX, flies, least) {
  const p = inst.p
  const along = Math.sign(p.tx) === side || p.tx === 0 ? 1 : -1
  const tx = p.tx * along
  const ty = p.ty * along
  const vx = (tx * Math.cos(angle) + p.nx * Math.sin(angle)) * JUMP_SPEED * inst.temper.spring
  const vy = (ty * Math.cos(angle) + p.ny * Math.sin(angle)) * JUMP_SPEED * inst.temper.spring
  const share = fromX === null ? Math.random() * Math.random() : Math.random()
  const flyFor = flies ?? FLY_TIME + share * FLY_TIME_RANGE * inst.temper.reach
  const face = Math.sign(vx) || side
  if (fromX !== null && face !== side) return false
  const hit = simulate(inst, inst.x, inst.y, vx, vy, 0, flyFor, face)
  if (!hit || (fromX !== null && Math.abs(hit.x - fromX) < Math.abs(inst.x - fromX) + least)) return false
  inst.vx = vx
  inst.vy = vy
  inst.launchFly = flyFor
  inst.launchFace = face
  inst.launchWay = p.tx === 0 ? inst.way : along
  return true
}
//
// A flight followed through (see fly) from a point (where it stands, or
// where it is in the air `t0` s into its flight): the run's point it
// lands on, or null (water, out of the world, no soil to walk on, or none
// within SIM_MOST s).
//
function simulate(inst, x, y, vx, vy, t0, flyFor, face) {
  const f = inst.sim
  f.x = x
  f.y = y
  f.vx = vx
  f.vy = vy
  for (let t = t0; t < t0 + SIM_MOST; t += SIM_STEP) {
    const wasX = f.x
    const wasY = f.y
    airStep(f, SIM_STEP, t, flyFor, face)
    if (f.x < 0 || f.x > Layout.WORLD_W || f.y < 0 || f.y > Layout.WORLD_H || Surface.waterAt(f.x, f.y, DRY.least) !== null) return null
    const hit = t > SIM_STEP ? meet(inst, wasX, wasY, f.x, f.y) : null
    if (hit) return hit.y < inst.top || Surface.waterAt(hit.x, hit.y, POOL_SHORE) !== null ? null : nearestOn(inst, hit.x, hit.y, LAND_FIND)
  }
  return null
}
//
// One step of a flight: falling (GRAVITY of the world's), but while its
// wings are spread (from AIR_OPEN s on, flyFor s) flying — eased to
// FLY_SPEED the way it faces, sinking FLY_SINK.
//
function airStep(f, dt, t, flyFor, face) {
  const flying = t > AIR_OPEN && t < AIR_OPEN + flyFor
  if (flying) {
    const ease = Math.min(1, FLY_EASE * dt)
    f.vy += (FLY_SINK - f.vy) * ease
    f.vx += (face * FLY_SPEED - f.vx) * ease
  } else {
    f.vy += G * dt
  }
  f.x += f.vx * dt
  f.y += f.vy * dt
}
//
// Where a straight move from one point to another first meets the soil
// or a perch (every MARCH px of it), or null.
//
function meet(inst, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  const n = Math.max(1, Math.ceil(len / MARCH))
  for (let i = 1; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n
    const y = y1 + (y2 - y1) * i / n
    if (Surface.isSoil(x, y) || onPerch(inst, x, y)) return { x, y }
  }
  return null
}
//
// Whether a point lies within PERCH_HIT px of a perch (see cfg.perches).
//
function onPerch(inst, x, y) {
  for (const run of inst.perches) {
    const box = run.box
    if (x < box.x1 - PERCH_HIT || x > box.x2 + PERCH_HIT || y < box.y1 - PERCH_HIT || y > box.y2 + PERCH_HIT) continue
    if (run.pts.some(pt => Math.abs(pt.x - x) < PERCH_HIT && Math.abs(pt.y - y) < PERCH_HIT)) return true
  }
  return false
}
//
// Off its surface (heard: cfg.onJump): the jump it planned, its jumping
// legs' feet held on the soil while those legs straighten.
//
function springOff(inst) {
  inst.onJump?.(inst.x, inst.y)
  inst.mode = MODE.AIR
  inst.atHero = false
  inst.airFor = 0
  inst.flyFor = inst.launchFly
  inst.face = inst.launchFace
  inst.dip = 0
  inst.run = null
  for (let i = 0; i < inst.feet.length; i++) inst.feet[i].held = LEGS[legOf(i)].name === LEGS[0].name
}
//
// In the air: its flight on by a step (see airStep); its body turned to
// the way it faces, pitched a little with its flight; landed where it
// meets the soil, kept off the water under it (keepDry) — or gone
// for a while and back at its home once that is out of sight, as a caught
// one, lost (AIR_MOST s, out of the world; that too when the soil it meets
// has no run to grab: it stopped short of it and fell back onto it every
// frame, hanging there for good).
//
function fly(inst, dt) {
  const wasX = inst.x
  const wasY = inst.y
  airStep(inst, dt, inst.airFor, inst.flyFor, inst.face)
  inst.airFor += dt
  if (inst.atHero && strikeHero(inst)) return
  if (inst.eyes && inst.eyeCool <= 0 && inst.airFor > AIR_OPEN && reachEye(inst, dt)) return
  const pitch = Math.atan2(inst.vy, Math.abs(inst.vx) + FLY_SPEED) * HALF
  inst.hx = Math.cos(pitch) * inst.face
  inst.hy = Math.sin(pitch)
  inst.gx = -inst.hy * inst.face
  inst.gy = inst.hx * inst.face
  const hit = meet(inst, wasX, wasY, inst.x, inst.y)
  hit && grab(inst, hit, wasX, wasY)
  if (inst.mode !== MODE.AIR) return
  hit || decide(inst, dt)
  if (keepDry(inst, dt, Boolean(hit)) || inst.airFor < AIR_MOST && inst.y < Layout.WORLD_H) return
  snatch(inst)
}
//
// Over water it comes down to none of it (see DRY); whether it is over it.
// `blocked`: it has just run into a wall there.
//
function keepDry(inst, dt, blocked) {
  const level = Surface.waterAt(inst.x, inst.y, DRY.over)
  if (level === null) return false
  const height = level - inst.y
  const most = Math.max(0, height - DRY.least) * DRY.slow
  const low = height < DRY.low
  if (blocked) {
    inst.face = -inst.face
    inst.vx = inst.face * FLY_SPEED
  }
  if (inst.vy <= most && !low) return true
  inst.vy = Math.min(inst.vy, most)
  low && (inst.vy += (-DRY.climb - inst.vy) * Math.min(1, DRY.ease * dt))
  inst.y = Math.min(inst.y, level - DRY.least)
  inst.toEye = -1
  inst.airFor = Math.max(inst.airFor, AIR_OPEN)
  inst.flyFor = Math.max(inst.flyFor, inst.airFor - AIR_OPEN + DRY.on)
  return true
}
//
// A leap at a stalk-eye near by, if it is in the mood for it (EYE_CHANCE):
// off a top or a side of the soil, up and toward the spot it picks on it.
//
function aimAtEye(inst) {
  if (!inst.eyes || inst.eyeCool > 0 || inst.p.ny > -EYE_TOP || Math.random() >= EYE_CHANCE) return false
  const i = inst.eyes.aim(inst.x, inst.y, EYE_REACH)
  if (i < 0 || !pickSpot(inst, i)) return false
  inst.toEye = i
  inst.launchFace = Math.sign(inst.seat.x - inst.x) || inst.face
  inst.vx = inst.launchFace * Math.cos(JUMP_ANGLES[0]) * JUMP_SPEED
  inst.vy = -Math.sin(JUMP_ANGLES[0]) * JUMP_SPEED
  inst.launchFly = FLY_TIME + FLY_TIME_RANGE * HALF
  inst.launchWay = Math.sign(inst.p.tx) * inst.launchFace || inst.way
  readyJump(inst, false)
  return true
}
//
// The spot on the i-th stalk-eye it leaps at, on the side it comes from
// (inst.seat: where that is now); whether it can be sat on.
//
function pickSpot(inst, i) {
  const { sit, seat } = inst
  sit.bulb = Math.random() < EYE_BULB
  sit.u = EYE_STALK + Math.random() * EYE_STALK_RANGE
  sit.side = 1
  sit.a = -Math.PI * HALF
  if (!inst.eyes.at(i, sit, seat)) return false
  const from = Math.sign(inst.x - seat.x)
  sit.a += from * Math.random()
  sit.side = seat.nx * from < 0 ? -1 : 1
  return true
}
//
// On the wing near a stalk-eye (the one it leapt at: steered for the spot
// it picked): on it, just where it touches it; whether it sits now.
//
function reachEye(inst, dt) {
  const aimed = inst.toEye >= 0
  const i = aimed ? inst.toEye : inst.eyes.nearest(inst.x, inst.y, EYE_REACH)
  const off = i < 0 ? Infinity : inst.eyes.near(i, inst.x, inst.y, inst.touch)
  if (off === Infinity) {
    inst.toEye = -1
    return false
  }
  if (off > EYE_GRIP + LIFT * UNIT) {
    aimed && inst.eyes.at(i, inst.sit, inst.seat) && steer(inst, inst.seat.x, inst.seat.y, dt)
    return false
  }
  sitDown(inst, i)
  return true
}
//
// Down on the i-th thing to sit on, at the spot it touched (inst.touch).
//
function sitDown(inst, i) {
  Object.assign(inst.sit, inst.touch)
  inst.toEye = -1
  inst.eye = i
  inst.mode = MODE.EYE
  inst.modeFor = (EYE_SIT + Math.random() * EYE_SIT_RANGE) * (inst.eyes.isCalm(i) ? CALM_SIT : 1)
  inst.eyes.land(i, inst.vx)
  inst.speed = 0
  inst.landed = 0
  inst.from.x = inst.x
  inst.from.y = inst.y
  inst.from.a = Math.atan2(inst.hy, inst.hx)
  inst.onLand?.(inst.x, inst.y, Math.hypot(inst.vx, inst.vy) * HALF)
}
function steer(inst, x, y, dt) {
  const len = Math.hypot(x - inst.x, y - inst.y) || 1
  const ease = Math.min(1, FLY_EASE * 2 * dt)
  inst.vx += ((x - inst.x) / len * FLY_SPEED - inst.vx) * ease
  inst.vy += ((y - inst.y) / len * FLY_SPEED - inst.vy) * ease
  inst.face = Math.sign(x - inst.x) || inst.face
}
//
// On a stalk-eye: it goes with it; its time up, the eye shakes it off (or,
// no longer to be sat on, it leaves by itself). On a flower it springs off
// by itself, its time up or the hero too near; off the hero, as soon as he
// moves.
//
function sitOnEye(inst, dt) {
  inst.modeFor -= dt
  inst.landed = Math.min(1, inst.landed + dt / EYE_LAND)
  const { seat } = inst
  const stays = inst.eyes.at(inst.eye, inst.sit, seat)
  const calm = inst.eyes.isCalm(inst.eye)
  const hero = calm && !inst.eyes.isHero(inst.eye) ? inst.hero : null
  const scared = hero && Math.hypot(hero.x - inst.x, hero.y - inst.y) < fearReach(inst)
  if (stays && ((inst.modeFor > 0 && !scared) || (scared && turnsAway(inst, hero.x, dt)))) return layOnEye(inst)
  inst.turnFor = 0
  inst.onJump?.(inst.x, inst.y)
  inst.vx = calm ? inst.face * Math.cos(JUMP_ANGLES[0]) * JUMP_SPEED : seat.nx * EYE_FLING
  inst.vy = calm ? -Math.sin(JUMP_ANGLES[0]) * JUMP_SPEED : seat.ny * EYE_FLING - EYE_FLING * EYE_UP
  inst.face = Math.sign(inst.vx) || inst.face
  stays && inst.eyes.shake(inst.eye, inst.vx)
  inst.mode = MODE.AIR
  inst.eye = -1
  inst.eyeCool = EYE_COOL
  inst.airFor = 0
  inst.flyFor = FLY_TIME + Math.random() * FLY_TIME_RANGE * inst.temper.reach
}
//
// Sat on something, scared by what is at `fromX`: whether it is still turning its tail to it there, before
// it springs off (up a stalk it has none to turn: it looks up it).
//
function turnsAway(inst, fromX, dt) {
  const away = Math.sign(inst.x - fromX) || inst.face
  if (away !== inst.face && inst.sit.bulb) {
    inst.turnTime = FEAR_TURN
    inst.turnFor = FEAR_TURN
  }
  inst.face = away
  inst.turnFor -= dt
  return inst.turnFor > 0
}
//
// Its body and feet on the edge where it sits (see frame), eased there from
// where it came flying: along the bulb the way it faces, up the stalk.
//
function layOnEye(inst) {
  const { sit, seat, from } = inst
  if (!sit.bulb) inst.face = seat.nx < 0 ? 1 : -1
  const e = smooth(inst.landed)
  const to = Math.atan2(seat.nx * inst.face, -seat.ny * inst.face)
  const a = from.a + Math.atan2(Math.sin(to - from.a), Math.cos(to - from.a)) * e
  inst.hx = Math.cos(a)
  inst.hy = Math.sin(a)
  inst.gx = -inst.hy * inst.face
  inst.gy = inst.hx * inst.face
  inst.x = from.x + (seat.x + seat.nx * LIFT * UNIT - from.x) * e
  inst.y = from.y + (seat.y + seat.ny * LIFT * UNIT - from.y) * e
  for (let i = 0; i < inst.feet.length; i++) {
    const foot = inst.feet[i]
    const rest = restOf(inst, i, inst.q)
    foot.x = toWorldX(inst, rest.x, rest.y)
    foot.y = toWorldY(inst, rest.x, rest.y)
    foot.step = 1
    foot.held = false
  }
}
//
// It has met the soil at `hit`: down on the run there (LAND_FIND px) —
// else it grabs the nearest within GRAB_FIND (a side, an underside;
// heard: cfg.onLand, as fast as it came); with none, it stops dead short
// of the soil (at its last place in the air) and drops.
//
function grab(inst, hit, wasX, wasY) {
  const at = nearestOn(inst, hit.x, hit.y, LAND_FIND) ?? nearestOn(inst, hit.x, hit.y, GRAB_FIND)
  at && inst.onLand?.(hit.x, hit.y, Math.hypot(inst.vx, inst.vy))
  if (at) return settleOn(inst, at.run, at.s, Math.sign(at.tx * inst.face) || 1)
  inst.x = wasX
  inst.y = wasY
  inst.vx = 0
  inst.vy = 0
  inst.flyFor = Math.min(inst.flyFor, inst.airFor - AIR_OPEN)
}
//
// On the wing it decides when to come down (see FLY_LEAST, DECIDE_EVERY,
// temper.urge): folding its wings now, it must land well.
//
function decide(inst, dt) {
  const flying = inst.airFor - AIR_OPEN
  if (flying < FLY_LEAST || flying >= inst.flyFor) return
  inst.decideIn -= dt
  if (inst.decideIn > 0) return
  inst.decideIn = DECIDE_EVERY
  if (Math.random() >= inst.temper.urge * DECIDE_EVERY) return
  simulate(inst, inst.x, inst.y, inst.vx, inst.vy, inst.airFor, flying, inst.face) && (inst.flyFor = flying)
}
//
// A temper of its own (see TEMPER).
//
function temperOf() {
  const out = {}
  for (const key in TEMPER) out[key] = TEMPER[key][0] + Math.random() * TEMPER[key][1]
  return out
}
//
// The crawl run's (or a perch's) point nearest a world point within
// `reach` px (null for none): its run, its place along it, its tangent's X, its place.
//
function nearestOn(inst, x, y, reach) {
  const best = { at: null, d: reach * reach }
  nearestIn(inst.runs, x, y, best)
  nearestIn(inst.perches, x, y, best)
  return best.at
}
function nearestIn(runs, x, y, best) {
  for (const run of runs) {
    for (let i = 0; i < run.pts.length; i++) {
      const pt = run.pts[i]
      const d = (pt.x - x) * (pt.x - x) + (pt.y - y) * (pt.y - y)
      if (d >= best.d) continue
      best.d = d
      best.at = { run, s: run.s[i], tx: pt.tx, x: pt.x, y: pt.y }
    }
  }
}
//
// The legs on its surface: each foot put down by a ray at its rest spot;
// a foot left STEP_TRIGGER behind steps, a tripod at a time.
//
function stepLegs(inst, dt) {
  let stepping = false
  for (let i = 0; i < inst.feet.length; i++) {
    const foot = inst.feet[i]
    foot.held = false
    if (foot.step < 1) {
      foot.step = Math.min(1, foot.step + dt / STEP_TIME)
      const up = Math.sin(foot.step * Math.PI) * STEP_LIFT * UNIT
      foot.x = foot.fromX + (foot.toX - foot.fromX) * foot.step - inst.gx * up
      foot.y = foot.fromY + (foot.toY - foot.fromY) * foot.step - inst.gy * up
      stepping = true
    }
  }
  if (stepping) return
  for (let i = 0; i < inst.feet.length; i++) {
    if (tripodOf(i) !== inst.group) continue
    const rest = restOf(inst, i, inst.q)
    const lx = toLocalX(inst, inst.feet[i].x, inst.feet[i].y)
    Math.abs(lx - rest.x) > STEP_TRIGGER && startStep(inst, i)
  }
  inst.group = 1 - inst.group
}
function startStep(inst, i) {
  const foot = inst.feet[i]
  foot.fromX = foot.x
  foot.fromY = foot.y
  const spot = spotOf(inst, i, Math.sign(inst.speed) * STEP_LEAD)
  foot.toX = spot.x
  foot.toY = spot.y
  foot.step = 0
}
//
// Every foot put down anew at its rest spot (back in sight).
//
function replant(inst) {
  for (let i = 0; i < inst.feet.length; i++) plantAt(inst, i)
}
function plantAt(inst, i) {
  const foot = inst.feet[i]
  const spot = spotOf(inst, i, 0)
  foot.x = spot.x
  foot.y = spot.y
  foot.step = 1
}
//
// Where a foot comes down: a ray along its down from RAY_UP over its rest
// spot (`ahead` sheet px on), else the spot itself.
//
function spotOf(inst, i, ahead) {
  const rest = restOf(inst, i, inst.q)
  const lx = rest.x + ahead
  const sx = toWorldX(inst, lx, rest.y - RAY_UP)
  const sy = toWorldY(inst, lx, rest.y - RAY_UP)
  const hit = (inst.run?.box && perchHit(inst.run, sx, sy, inst.gx, inst.gy, RAY_UP * 2 * UNIT)) || Surface.raycast(sx, sy, inst.gx, inst.gy, RAY_UP * 2 * UNIT)
  const far = (inst.feet[i].far ? FAR_LIFT * UNIT : 0) + FOOT_PAD
  return hit ? { x: hit.x - inst.gx * far, y: hit.y - inst.gy * far } : { x: toWorldX(inst, lx, rest.y), y: toWorldY(inst, lx, rest.y) }
}
//
// Where a ray from (x, y) along (dx, dy) first meets a perch's run (see
// cfg.perches), `most` px at the most: on a perch its feet stand on its
// edge, not on the soil under it (null: it meets none).
//
function perchHit(run, x, y, dx, dy, most) {
  let best = null
  for (let i = 1; i < run.pts.length; i++) {
    const a = run.pts[i - 1]
    const ex = run.pts[i].x - a.x
    const ey = run.pts[i].y - a.y
    const den = dx * ey - dy * ex
    if (!den) continue
    const t = ((a.x - x) * ey - (a.y - y) * ex) / den
    const u = ((a.x - x) * dy - (a.y - y) * dx) / den
    t >= 0 && t <= most && u >= 0 && u <= 1 && (!best || t < best.t) && (best = { x: x + dx * t, y: y + dy * t, t })
  }
  return best
}
//
// A foot's rest spot in its frame: ahead of its hip on the soil.
//
function restOf(inst, i, out) {
  const leg = LEGS[legOf(i)]
  const hip = HIPS[legOf(i)]
  out.x = hip.x + leg.rest + (inst.feet[i].far ? FAR_HIP.x : 0)
  out.y = LIFT
  return out
}
//
// The legs in the air: a jumping leg's foot held on the soil till that
// leg is stretched (PUSH of its reach), then trailing; the walking legs
// tucked under it.
//
function airLegs(inst) {
  for (let i = 0; i < inst.feet.length; i++) {
    const foot = inst.feet[i]
    const n = legOf(i)
    const hip = hipOf(inst, i)
    const reach = (boneLen(LEGS[n].bones[0]) + boneLen(LEGS[n].bones[1])) * LEGS[n].scale * PUSH * UNIT
    const hx = toWorldX(inst, hip.x, hip.y)
    const hy = toWorldY(inst, hip.x, hip.y)
    foot.held = foot.held && Math.hypot(foot.x - hx, foot.y - hy) < reach
    if (foot.held) continue
    const back = n === 0 ? TRAIL : TUCK_BACK
    const down = n === 0 ? TRAIL_DOWN : TUCK
    foot.x = toWorldX(inst, hip.x - back, hip.y + down)
    foot.y = toWorldY(inst, hip.x - back, hip.y + down)
  }
}
//
// A leg drawn in its frame, as it stands.
//
function drawLeg(inst, i) {
  layLeg(inst, legOf(i), poseLeg(inst, i), false, inst.feet[i].far, inst.feet[i].kept)
}
//
// A leg's joints in its frame — its hip, knee, ankle and toe —, the thigh and the
// shin solved from its hip to its foot (as it begins to turn round, from where that stood).
//
function poseLeg(inst, i) {
  const leg = LEGS[legOf(i)]
  const foot = inst.feet[i]
  const [hip, knee, ankle, toe] = foot.joints
  const { turn } = inst.turned
  const come = turn < 1 ? smooth(Math.min(1, turn / TURN_STAND)) : 1
  const { x, y } = hipOf(inst, i)
  const fx = foot.stoodX + (toLocalX(inst, foot.x, foot.y) - foot.stoodX) * come
  const fy = foot.stoodY + (toLocalY(inst, foot.x, foot.y) - foot.stoodY) * come
  const a = boneLen(leg.bones[0]) * leg.scale
  const b = boneLen(leg.bones[1]) * leg.scale
  const at = solveTwoBone(x, y, fx, fy, a, b, leg.bend, IK_MARGIN, inst.knee)
  const on = Math.min(1, b / (Math.hypot(fx - at.x, fy - at.y) || 1))
  const down = leg.toe > 0 ? FOOT_DOWN : Math.PI - FOOT_DOWN
  hip.x = x
  hip.y = y
  knee.x = at.x
  knee.y = at.y
  ankle.x = at.x + (fx - at.x) * on
  ankle.y = at.y + (fy - at.y) * on
  toe.x = ankle.x + Math.cos(down) * boneLen(leg.bones[2]) * leg.scale
  toe.y = ankle.y + Math.sin(down) * boneLen(leg.bones[2]) * leg.scale
  foot.lx = fx
  foot.ly = fy
  return foot.joints
}
function layLeg(inst, n, joints, isMirrored, far, kept = null) {
  Parts.drawLeg(inst.parts, inst.legs[n], joints, LEGS[n].scale, isMirrored, far, kept)
}
//
// A wing about its root on its back: folded back along it, or spread up
// off it and flapping (inst.open, inst.flap).
//
function drawWing(inst, wing, far) {
  const { angle, long, across } = wingOf(inst, wing)
  Parts.drawFolded(inst.parts, wing.piece, wing.root, wing.tip, WING_AT.x, WING_AT.y + inst.dip, angle, long, across, far)
}
//
// Where a wing's line points now, and its size along and across it (read at
// once: one record for all).
//
function wingOf(inst, wing) {
  const u = inst.open
  const size = wing.scale + (wing.spread - wing.scale) * u
  const lie = inst.wingLie
  lie.angle = FOLD_ANGLE + (SPREAD_ANGLE - FOLD_ANGLE) * u + Math.sin((inst.flap - wing.lag) * TAU) * FLAP_AMP * u
  lie.long = size * (FOLD_LONG + (1 - FOLD_LONG) * u)
  lie.across = size * (FOLD_ACROSS + (1 - FOLD_ACROSS) * u)
  return lie
}
function drawFeeler(inst, feeler) {
  Parts.drawFolded(inst.parts, feeler.piece, feeler.root, feeler.tip, FEELER_AT.x, FEELER_AT.y + inst.dip, feelerAngle(inst, feeler), FEELER_SCALE, FEELER_SCALE, feeler.far)
}
function feelerAngle(inst, feeler) {
  return FEELER_ANGLE + (feeler.far ? -FEELER_FAR : 0) + Math.sin(inst.t * FEELER_HZ * TAU + feeler.phase) * FEELER_SWAY
}
//
// A leg's hip in its frame (the far side's FAR_HIP off), its body's squat
// taken in.
//
function hipOf(inst, i) {
  const hip = HIPS[legOf(i)]
  const far = inst.feet[i].far
  inst.q.x = hip.x + (far ? FAR_HIP.x : 0)
  inst.q.y = hip.y + (far ? FAR_HIP.y : 0) + inst.dip
  return inst.q
}
function legOf(i) {
  return i >> 1
}
//
// Which tripod a foot steps with: the near front and hind with the far
// middle, and the other three.
//
function tripodOf(i) {
  return (legOf(i) + i % 2) % 2
}
function boneLen(name) {
  const bone = Parts.BONES[name]
  return Math.hypot(bone.q.x - bone.p.x, bone.q.y - bone.p.y)
}
//
// Its frame and the world: sheet px in its frame (x to its head, y toward
// its surface, UNIT world px each) from and to world px.
//
function toWorldX(inst, lx, ly) {
  return inst.x + (inst.hx * lx + inst.gx * ly) * UNIT
}
function toWorldY(inst, lx, ly) {
  return inst.y + (inst.hy * lx + inst.gy * ly) * UNIT
}
function toLocalX(inst, x, y) {
  return ((x - inst.x) * inst.hx + (y - inst.y) * inst.hy) / UNIT
}
function toLocalY(inst, x, y) {
  return ((x - inst.x) * inst.gx + (y - inst.y) * inst.gy) / UNIT
}
//
// A point of the body's sprite in its frame: off the body's origin, turned
// as the sprite is drawn (BODY.level degrees).
//
function toFrame(pt) {
  const a = BODY.level / DEG
  const dx = pt.x - BODY.origin.x
  const dy = pt.y - BODY.origin.y
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }
}
//
// 0 … 1 eased at both ends.
//
function smooth(u) {
  return u * u * (3 - 2 * u)
}
