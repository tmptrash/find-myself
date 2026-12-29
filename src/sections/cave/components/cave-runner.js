import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as JoinedLimb from '../../../utils/joined-limb.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Layout from '../utils/cave-layout.js'
import * as RoundTurn from '../utils/cave-round-turn.js'
import * as Surface from '../utils/cave-surface.js'
import * as TornPiece from '../utils/cave-torn-piece.js'
//
// The runner: a small insect of runner.png's parts — a body under a leaf
// shell, a head with one big eye on a neck, two feelers, a leaf for a tail
// (wagging as it runs) and eight legs (four pairs, rear to front; each a thigh, a
// shin and a clawed foot). It runs over every side of the platforms —
// tops, sides and undersides (cave-surface.js's crawl runs), never into
// the lake — the way insects do: short dashes and still pauses, now and
// then turning back, turning back at a run's end — and afraid of the
// hero: once he comes close it bolts away from him, fast. Standing on a
// top it now and then leaps up at a firefly over it, eating it — or
// missing it and just landing again. A stalk-eye may coil round it
// (coil): it is held where it stands, struggling, till the stalk-eye lets
// it go (uncoil) — then it bolts.
//
// The body rides its run, its hips HIP_LIFT over the surface, turned to
// the run's slope over its own length (the chord BODY_SPAN either side),
// not to every lump under it. Each leg's foot stays planted in the world until
// it steps: a ray (Surface.raycast, like the hero's legs' rays) from over
// its rest spot down the body's own down finds where it lands. Legs step
// in two tripods taking turns (a near leg with the far legs beside it):
// once every foot stands, the tripod whose turn it is lifts off if one of
// its feet lags too far from its spot — with it every foot of it that lags
// TRIPOD_FOLLOW px at all — else the other one may. The thigh and the shin are solved by two-bone
// IK from the hip to the ankle, the knee always to the leg's own side —
// forward on the front pairs, back on the rear ones (picking the higher
// knee flipped it whenever the ankle stood right under the hip); the foot hangs from the
// ankle as it is painted, its claws on the toe.
//
// Everything is worked out in sheet px of runner.png in the body's own
// frame (x to the head, y to the surface, origin on the hips' line) and
// drawn under one transform; one atlas texture for all the parts, so all
// the runners draw in one batch.
//
const SPRITE = 'cave0-runner'
const GRAIN_SEED = 9400
const COLOR = CAVE_CFG.runner
//
// Size: world px per sheet px at size 1; the atlas is baked BAKE_OVER
// times finer than that, its parts ATLAS_GAP px apart on shelves
// ATLAS_W px wide.
//
const SCALE = 0.0308
const BAKE_OVER = 3
const ATLAS_W = 512
const ATLAS_GAP = 3
//
// How far past its solid px a leg's picture is drawn (px of the atlas: its soft edge).
//
const SOFT_EDGE = 0.75
const BYTE_MAX = 255
const HALF = 0.5
const DEG = 180 / Math.PI
//
// The parts (sheet px in their pieces): the body's origin (the middle of
// its hips' line), the tail by a pivot set at a point of the body, each
// feeler by its base set at a point of the head (the far one darker).
//
const ORIGIN = { x: 398.5, y: 318.3 }
//
// Its body as a stalk-eye's coil lies round it (axisOf; sheet px): its
// middle BODY_MID off the middle of its hips' line, BODY_HALF long either
// way of it and BODY_THICK round. Held in the coil it struggles, its tail
// wagging as fast as at a run.
//
const BODY_MID = { x: -50, y: -150 }
const BODY_HALF = 300
const BODY_THICK = 170
const TAIL = { piece: 'runnerTail', pivot: { x: 178.8, y: 57.7 }, at: { x: 20.4, y: 261.1 } }
const FEELERS = [
  { piece: 'runnerFeeler0', pivot: { x: 20.5, y: 192.6 }, at: { x: 65.3, y: 17.1 }, far: true, phase: 0 },
  { piece: 'runnerFeeler1', pivot: { x: 8.5, y: 167.4 }, at: { x: 124.4, y: 12.8 }, far: false, phase: 1.7 }
]
//
// The head (its pivot its middle, HEAD_R px its radius) on a neck: the neck
// leaves the body's front at NECK.at, NECK.angle degrees up from the body's
// line, and runs NECK_SHARE of the head's radius bare before the head;
// it is the sheet's straight shin (`piece`, its p and q joints) drawn
// NECK.thick times as thick, from NECK.sink px inside the body to the
// head's middle (both ends hidden).
//
const HEAD = { piece: 'runnerHead', pivot: { x: 97, y: 90.5 } }
const HEAD_R = 90.8
const ROUND = new Set(['runnerBody', HEAD.piece, TAIL.piece])
const NECK_SHARE = 1.2
const NECK = { piece: 'runnerNeck', p: { x: 48.6, y: 25 }, q: { x: 21.2, y: 178.8 }, at: { x: 649.9, y: 273.6 }, angle: -12, thick: 1.4, sink: 40 }
const NECK_DIR = { x: Math.cos(NECK.angle / DEG), y: Math.sin(NECK.angle / DEG) }
const NECK_FROM = { x: NECK.at.x - ORIGIN.x - NECK_DIR.x * NECK.sink, y: NECK.at.y - ORIGIN.y - NECK_DIR.y * NECK.sink }
const HEAD_AT = {
  x: NECK.at.x - ORIGIN.x + NECK_DIR.x * HEAD_R * (NECK_SHARE + 1),
  y: NECK.at.y - ORIGIN.y + NECK_DIR.y * HEAD_R * (NECK_SHARE + 1)
}
//
// Legs, per pair rear to front: the hip on the body (the belly narrows to
// the front, so the front hips sit higher), the thigh's and the shin's joints in their pieces (p at the
// body's end, q at the far end), the foot's ankle and toe (its claws'
// tip), and where its toe rests ahead of the hip
// (x; the far leg FAR_REST_DX further out). A far leg's hip sits FAR_HIP
// off the near one's, its toe FAR_LIFT over the surface. The legs are
// drawn LEG_SCALE times their size on the sheet: at the runner's size the painted ones read too short.
//
const HIPS = [{ x: 194.1, y: 319.3 }, { x: 337.2, y: 331.8 }, { x: 480.3, y: 318.3 }, { x: 602.9, y: 284 }]
const THIGHS = [
  { p: { x: 128.2, y: 20.4 }, q: { x: 18.2, y: 148 } },
  { p: { x: 152.2, y: 23 }, q: { x: 17.4, y: 159.4 } },
  { p: { x: 126.5, y: 20.3 }, q: { x: 17.7, y: 161.7 } },
  { p: { x: 35.6, y: 27.9 }, q: { x: 81.3, y: 154.8 } }
]
const SHINS = [
  { p: { x: 54.1, y: 23.7 }, q: { x: 20.1, y: 174 } },
  { p: { x: 48.6, y: 25 }, q: { x: 21.2, y: 178.8 } },
  { p: { x: 36.6, y: 28.1 }, q: { x: 59.6, y: 169.3 } },
  { p: { x: 37.1, y: 26.4 }, q: { x: 62.7, y: 174.8 } }
]
const FEET = [
  { ankle: { x: 84.2, y: 20.2 }, toe: { x: 5.3, y: 136.8 } },
  { ankle: { x: 90.1, y: 23.2 }, toe: { x: 5.2, y: 138.9 } },
  { ankle: { x: 23.7, y: 22.8 }, toe: { x: 90.9, y: 137.8 } },
  { ankle: { x: 20.3, y: 22.7 }, toe: { x: 99.4, y: 136.8 } }
]
const REST_DX = [-250, -100, 90, 240]
const FAR_HIP = { x: -26, y: -16 }
const FAR_REST_DX = 30
const FAR_LIFT = 12
const PAIRS = 4
const LEG_SCALE = 1.15
//
// Turning round (cave-round-turn.js): how broad its body, its tail and its head are,
// of their height; how far out to its side its leg's hip, knee, ankle and toe stand
// (sheet px), and a feeler's root on the head; how far a feeler leans out; how high its small steps lift a foot; how much of the turn its feet
// take to come from where they stood.
//
const BROAD = { body: 0.8, tail: 0.5, head: 1 }
const LEG_OUT = [70, 190, 250, 265]
const FEELER_OUT = { root: 34, lean: 0.5 }
const TURN_LIFT = 55
const TURN_STAND = 0.4
//
// Stance (sheet px): the hips' line over the surface, how far past the
// rest height a foot's ray reaches, and where a foot hangs when it finds
// nothing (share of HIP_LIFT under the hips).
//
const HIP_LIFT = 363
const RAY_PAST = 180
const DANGLE = 0.85
const BODY_SPAN = 320
//
// Stepping: a foot steps once it lags STEP_TRIGGER px (sheet) off its spot,
// or STRETCH_LAG px while its leg stretches past STRETCH of its reach (a
// spot out of reach — under a lobe of a ceiling — does not keep a foot
// that already stands on it stepping); a step takes STEP_TIME
// s, lifts STEP_LIFT px (sheet) off the surface and lands STEP_LEAD of the
// way the body goes during it ahead of the spot.
//
const STEP_TRIGGER = 100
const STRETCH = 0.97
const STRETCH_LAG = 30
const TRIPOD_FOLLOW = 30
const STEP_TIME = 0.075
const STEP_LIFT = 90
const STEP_LEAD = 0.9
const KNEE_SLACK = 1
//
// Moving (world px, s): dashes at DASH_SPEED..+RANGE for DASH_TIME..+RANGE,
// pauses for PAUSE_TIME..+RANGE; speeding up at ACCEL, braking at BRAKE; a
// dash turns back with REVERSE_CHANCE; a run's open end is turned at
// END_PAD px before it.
// Fear: the hero within FEAR_R px sends it running from him (the way
// along the run whose point FLEE_LOOK px on lies farther from him — round
// a corner too; turned only once the other way is FLEE_DEADBAND px
// farther, and never again within FLEE_HOLD s of turning, so it does not
// dither where both ways first lead nearer him) at FLEE_SPEED, speeding
// up at FLEE_ACCEL, for as long as he stays near and FLEE_TIME after.
// Each flight goes at FLEE_SPEED times FLEE_PACE..+RANGE (speeds at size
// 1, scaled with the runner). Hemmed in — driven into the end of its run
// (a corner: the lake's edge, a wall; it counts as cornered for
// HEMMED_TIME s after it turned there), or pinched between the hero and
// the beast (the climber, feared just so), one each way along its run
// (each way's point FLEE_LOOK px on PINCH_SIDE px nearer one of them) —
// it does not freeze: it runs to and fro, back from the one ahead of it
// and at it again, and each time it would turn back from that one it
// bolts on instead, right past it, PASS_CHANCE of the times — holding its
// way until that one is behind it (its way on leads FLEE_DEADBAND px
// farther from it), then fleeing on from there. A jump of the hero near
// it — he leaves the
// ground or lands within STARTLE_R px — frightens it more than his
// walking does: whatever it was doing (standing, used to him, stalking a
// firefly) it bolts and keeps running for STARTLE_TIME..+RANGE s — away
// from him STARTLE_AWAY of the times, else whichever way (it need not
// flee: it must run) — turning back at its run's ends. It gets used to
// a hero standing still (moving under HERO_STILL px/s) almost at once:
// after CALM_AFTER..+RANGE s of that it runs about as it likes again,
// minding him only within CALM_FEAR_R px; once he moves it fears him
// afresh. A grasshopper (onUpdate's `hopper`: the one nearest it) within
// HOPPER_FEAR_R px it fears as it does the beast, with no beast that
// near: it runs from it, on the soil or in the air over it, and never
// gets used to it. Fleeing up a wall of the cave's way in, it crosses at the top
// (out of sight) to the other wall and comes down that (crossEntry). In a
// pause a leg shifts now and then (IDLE_STEP..+RANGE s apart, up to
// IDLE_JITTER sheet px off its spot).
//
const DASH_SPEED = 110
const DASH_SPEED_RANGE = 120
const DASH_TIME = 0.15
const DASH_TIME_RANGE = 0.45
const PAUSE_TIME = 0.12
const PAUSE_TIME_RANGE = 0.8
//
// Sent in from out of sight (comeFrom) it hurries to where it is sent:
// its dashes HURRY_PACE times as fast and HURRY_DASH times as long, its
// pauses HURRY_PAUSE as long — till it gets there.
//
const HURRY_PACE = 1.8
const HURRY_DASH = 1.6
const HURRY_PAUSE = 0.25
const ACCEL = 1800
const BRAKE = 2600
const REVERSE_CHANCE = 0.25
const END_PAD = 18
const FEAR_R = 200
export const HOPPER_FEAR_R = 90
const FLEE_SPEED = 420
const FLEE_ACCEL = 5000
const FLEE_TIME = 0.5
const FLEE_DEADBAND = 6
const FLEE_LOOK = 120
const FLEE_HOLD = 0.35
const FLEE_PACE = 0.7
const FLEE_PACE_RANGE = 0.45
const PASS_CHANCE = 0.3
const HEMMED_TIME = 1.5
const PINCH_SIDE = 40
const STARTLE_R = 300
const STARTLE_TIME = 1.2
//
// Flung off by a stalk-eye (fling): it flies back the way it came to it,
// FLING_UP px over the higher end of its flight, down on its run FLING_RUN
// px back from where it was held.
//
const FLING_RUN = 90
const FLING_UP = 40
const STARTLE_TIME_RANGE = 1.4
const STARTLE_AWAY = 0.7
//
// A thorn shooter's fang shot at a spot by it (dodge): it bolts off along
// its run the way that leads it farther from the fang's flight (from its
// cup to that spot; a way along it either way alike, FLEE_DEADBAND: away
// from the spot) at once — at full speed from the start, no
// speeding up —, its flight DODGE_PACE times FLEE_SPEED (faster than any
// fright of the hero sends it), and keeps running as when startled. For
// DODGE_TIME s it is out of a fang's way (isDodging) — unless it is
// cornered (see HEMMED_TIME): turned back at its run's end, it runs back
// into the fang's way.
//
const DODGE_PACE = 1.35
const DODGE_TIME = 1.2
const HERO_STILL = 15
const CALM_AFTER = 0.4
const CALM_AFTER_RANGE = 0.8
const CALM_FEAR_R = 38
const IDLE_STEP = 0.25
const IDLE_STEP_RANGE = 0.6
const IDLE_JITTER = 40
//
// Feelers swing FEELER_SWING degrees at FEELER_HZ (FEELER_RUN_HZ while it
// runs). The tail sways TAIL_SWAY degrees at TAIL_HZ at rest; running it
// wags, up to TAIL_RUN_SWAY degrees more at TAIL_RUN_HZ more by
// TAIL_RUN_SPEED px/s (world, at size 1).
//
const FEELER_SWING = 9
const FEELER_HZ = 2.2
const FEELER_RUN_HZ = 5
const TAIL_SWAY = 4
const TAIL_HZ = 1.5
const TAIL_RUN_SWAY = 14
const TAIL_RUN_HZ = 6
const TAIL_RUN_SPEED = 150
//
// Hunting fireflies (world px, s). It runs about (patrol) until, on a top
// (its down within TOP_DOWN of straight down), unafraid and rested
// (HUNT_REST..+RANGE s since its last hunt), it looks up every WATCH_LOOK
// s and with WATCH_CHANCE takes to watching the lowest firefly within
// WATCH_R px along and WATCH_HIGH over it: it tracks it — dashes and pauses as when
// it runs about, each dash toward the firefly (turning about first if the
// firefly has got behind it, a dash cut short when it does), still once
// within STALK_NEAR px of under it — its head turned up to it on its
// neck, for HUNT_TIME..+RANGE s or until it loses it (LOSE_R px off), is
// scared or leaves the top. Given up on (it never came down), it runs off
// to look for another: a dash at SEARCH_SPEED for SEARCH_TIME..+RANGE s,
// then it looks up again at once. Once the firefly sinks low enough —
// JUMP_LOW..JUMP_HIGH px over its hips and within JUMP_REACH px along, for
// AIM_TIME s — it leaps, and the hunt is over: an arc (gravity JUMP_G,
// the world's own, as for the hero)
// whose top takes its head
// to the firefly — MISS_CHANCE of the leaps aimed MISS_OFF..+RANGE px off,
// so it misses — landing as far again on along its run (never a leap
// whose landing falls past the run's end, nor one whose arc, checked at
// ARC_CHECKS points, runs into the soil). Its legs: it crouches first
// (its hips CROUCH_DIP sheet px lower over CROUCH_TIME s, up to twice as
// long for a leap as high as JUMP_HIGH: a higher leap takes more winding
// up), its neck drawn in; then each foot stays planted as it springs off
// — the leg straightening — until that leg is stretched to its full
// length (PUSH_STRETCH of it; at the latest by PUSH_U_MAX of the flight:
// the rear legs, trailing, push longest), is drawn up to the body (TUCK
// of their rest spread and drop) over TUCK_SPAN of the flight, and from
// REACH_U reaches out and down for the ground again; landed, it gives at
// the hips like a spring (kicked down at LAND_KICK sheet px/s for a fall
// from JUMP_HIGH, less from lower, stiffness SPRING_K, damping
// SPRING_DAMP, at rest within SPRING_REST) on its planted feet. In the air
// its body turns PITCH_SHARE of the way to its flight (at most PITCH_MAX
// rad) and bends — its front BODY_BEND degrees up, its tail TAIL_BEND
// down, eased at BEND_EASE per s — and its neck shoots out toward the
// firefly as it rises, NECK_REACH sheet px at the top of the arc
// (NECK_APEX of the flight), drawn back to NECK_LAND of that as it comes
// down; its head within CATCH_R px of a firefly eats it.
// Watching, its neck only turns toward the firefly (NECK_UP..NECK_DOWN
// rad off its rest line), easing at NECK_EASE per s.
//
const TOP_DOWN = 0.9
const WATCH_LOOK = 0.5
const WATCH_CHANCE = 0.8
const WATCH_R = 240
const WATCH_HIGH = 320
const STALK_NEAR = 18
const HUNT_TIME = 4
const HUNT_TIME_RANGE = 4
const SEARCH_TIME = 0.8
const SEARCH_TIME_RANGE = 1.2
const SEARCH_SPEED = 300
const HUNT_REST = 2
const HUNT_REST_RANGE = 4
const LOSE_R = 340
const AIM_TIME = 0.15
const BODY_BEND = 7
const TAIL_BEND = 22
const BEND_EASE = 8
const NECK_REACH = 150
const NECK_UP = -1.4
const NECK_DOWN = 0.3
const NECK_EASE = 10
const JUMP_LOW = 25
const JUMP_HIGH = 170
const JUMP_REACH = 90
const JUMP_G = CFG.game.gravity
const MISS_CHANCE = 0.35
const MISS_OFF = 12
const MISS_OFF_RANGE = 14
const ARC_CHECKS = 8
const TUCK = 0.45
const CROUCH_TIME = 0.12
const CROUCH_DIP = 110
const PUSH_STRETCH = 1
const PUSH_U_MAX = 0.22
const TUCK_SPAN = 0.22
const NECK_APEX = 0.5
const NECK_LAND = 0.25
const REACH_U = 0.7
const LAND_KICK = 2600
const SPRING_K = 380
const SPRING_DAMP = 16
const SPRING_REST = 0.5
const PITCH_SHARE = 0.5
const PITCH_MAX = 0.45
const CATCH_R = 9
//
// Off-view margin (world px) past which a runner is not drawn.
//
const CULL_MARGIN = 60
//
// Farther than this out of sight its legs are not worked out: they are put down anew once it comes nearer.
//
const LEGS_MARGIN = 260
const MODE = { DASH: 'dash', PAUSE: 'pause' }
//
// The level's runners (createAll): how many, spread over the lake hall's
// crawl runs at least SET_MIN_RUN px long — one on each, the rest by
// length (the longer a run, the likelier) — sizes SET_SIZE..+RANGE; seeded
// so they start in the same places (the level and the menu's picture of
// it alike). The first SET_HUNTERS start on a top in the fireflies' air
// (its outward normal within TOP_DOWN of straight up, JUMP_HIGH px or more
// under their highest reach and at most HUNT_BAND px under their lowest),
// where they will hunt them. The others live on the cave's other tiers (TIERS, `count` on each: the hall's
// own first; the chamber, the corridor, the depths, the last hall — each the soil's outline within
// its box, a spot in two of them the first one's) — there they start, and there they
// come back to when something has eaten them (backSpot), out of sight, never through
// the way in at the top (with no such spot found in TIER_TRIES looks, again TIER_AGAIN s later): their number
// stays the same. More runners made later (nextTier) go where the fewest are for its count.
//
const SET_COUNT = 10
const SET_MIN_RUN = 250
const SET_SIZE = 0.85
const SET_SIZE_RANGE = 0.3
const SET_SEED = 5150
const SET_HUNTERS = 3
const HUNT_BAND = 120
const TIERS = [
  { count: SET_COUNT },
  { count: 5, x1: 2760, x2: Layout.WORLD_W, y1: 660, y2: 1480 },
  { count: 6, x1: 0, x2: 2960, y1: 1462, y2: 1900 },
  { count: 7, x1: 0, x2: Layout.WORLD_W, y1: 1900, y2: Layout.DEN_FROM_Y },
  { count: 8, x1: 0, x2: Layout.WORLD_W, y1: Layout.DEN_FROM_Y, y2: Infinity }
]
const TIER_TRIES = 30
const TIER_AGAIN = 0.5
const TIER_CLEAR = 80
//
// A runner something caught (snatch) is gone for GONE_TIME..+RANGE s,
// then comes back — one something holds while it eats it (hold) is gone
// for as long as it is held, and only once it is eaten (free) for that
// long again: timed from the catch, it turned up running while the
// lurker still chewed it (14 s) or the climber's hand still held it. It
// turns up where it is told (the way into the cave)
// and runs off toward a spot (where the hero stands then). A runner sent
// somewhere (sendTo, comeFrom) dashes along its run toward the spot (no
// turning back on its own, pausing as runners do, still fleeing the hero)
// till it is within GOAL_NEAR px of it or GOAL_TIME s have passed; a spot
// more than GOAL_FIND px off its run is out of its reach. Dared (dare) it
// runs to a spot by the beast itself and does not fear the beast on the
// way — for BOLD_TIME s at most, and only while it is still going there.
// One that was
// caught does not turn up out of nowhere: it comes back in by the cave's
// way in — at the top of the roots' shaft (the world's top edge, out of
// sight), on its left wall (ENTRY_WALL px left of its middle: entrySpot;
// the one the hero sees from where he lands) — and runs down into the
// cave: toward where it is sent, or, sent nowhere it can get to, COME_IN
// px on along its run. A held runner is
// drawn with the middle of its body (HELD_UP sheet px over its hips) at
// the point it is held by — or, gripped farther back, with a point so
// many sheet px behind that at it; kicking, its toes swing KICK_PX sheet
// px to and fro at KICK_HZ (KICK_UP of that up and down), each leg
// KICK_PHASE rad on from the one before, the far legs the other way. A
// bite takes its front off: what is left of it ends BITTEN_CUTS sheet px
// on from its body's origin toward the head after so many bites (its
// head, neck and feelers go with the first, every leg rooted past the
// cut goes too; the last takes all). A cut is torn, not sliced: its line
// runs ragged down the body — BITTEN_TEARS sheet px toward the head off
// the cut at each of TEAR_ROWS + 1 evenly spaced heights, the same line
// for the piece either side of it, so the two fit — and flesh shows
// along it, FLESH_W sheet px wide at the body's middle, none from its
// first and last row out (where the body's picture is partly empty). A
// bitten-off piece is drawn by its own middle (its body's
// ends taken as PIECE_ENDS sheet px from the origin).
//
const GONE_TIME = 3
const GONE_TIME_RANGE = 3
const GOAL_NEAR = 12
const GOAL_TIME = 25
const GOAL_FIND = 40
const BOLD_TIME = 10
const ENTRY_WALL = 60
const ENTRY_TOP = 120
const TURN_TIME = 0.42
const ENTRY_REACH = 130
const COME_IN = 760
const HELD_UP = 150
const KICK_PX = 70
const KICK_UP = 0.5
const KICK_HZ = 7
const KICK_PHASE = 1.9
const BITTEN_CUTS = [Infinity, 130, -80, -Infinity]
const BITTEN_TEARS = [null, [36, -54, 20, -42, 56, -24, 40], [-46, 30, -56, 22, -34, 52, -20], null]
const TEAR_ROWS = 6
const PIECE_ENDS = [-380, 360]
const PIECE_KEY = 4096
const FLESH_W = 44
const atlasFor = new WeakMap()
const tierSpotsFor = new WeakMap()
//
// The level's runs a runner runs on (levelRuns): every crawl run but
// those round a floating platform (Layout's FLOAT kind: a small slab
// hanging in the air — runners going round and round it looked wrong),
// a run whose every point lies within FLOAT_PAD px of one's span, from
// FLOAT_PAD px over its top's height to FLOAT_DEEP px under it; kept per
// crawl-run list (one a page).
//
const FLOAT_PAD = 40
const FLOAT_DEEP = 90
const runsFor = new WeakMap()
let atlas = null

/**
 * Creates a runner on a crawl run.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.run - Crawl run (Surface.crawlRuns())
 * @param {number} cfg.s - Arc length along the run to start at
 * @param {number} cfg.dir - 1 along the run, -1 back
 * @param {number} cfg.size - Size multiplier
 * @param {number} cfg.seed - Random seed of its moves
 * @returns {Object} Runner instance
 */
export function create(cfg) {
  const { k, run } = cfg
  bake(k)
  const rng = createSeededRandom(cfg.seed)
  const far = Math.round(BYTE_MAX * (1 - COLOR.farShade))
  const inst = {
    k,
    run,
    rng,
    s: cfg.s,
    dir: cfg.dir,
    unit: SCALE * cfg.size,
    speed: 0,
    mode: MODE.PAUSE,
    timer: PAUSE_TIME * rng(),
    dashSpeed: 0,
    fleeing: false,
    bolting: false,
    jump: null,
    dip: 0,
    dipV: 0,
    hunt: null,
    huntRest: HUNT_REST + rng() * HUNT_REST_RANGE,
    lookIn: WATCH_LOOK,
    head: { x: HEAD_AT.x, y: HEAD_AT.y },
    bend: 0,
    landAt: {},
    headAt: { x: 0, y: 0 },
    arcAt: { x: 0, y: 0 },
    fleeHold: 0,
    fleePace: 1,
    hemmedFor: 0,
    startledFor: 0,
    dodgeUntil: 0,
    boldFor: 0,
    heroLast: { x: 0, y: 0 },
    heroSeen: false,
    stillFor: 0,
    calmAfter: CALM_AFTER + rng() * CALM_AFTER_RANGE,
    lookOn: {},
    lookBack: {},
    idleIn: IDLE_STEP,
    tailPhase: rng(),
    nextGroup: 0,
    lags: [],
    phase: rng() * Math.PI * 2,
    at: {},
    back: {},
    ahead: {},
    placed: { run: null, s: 0, dir: 0, dip: 0 },
    pos: { x: 0, y: 0 },
    f: { x: 1, y: 0 },
    d: { x: 0, y: 1 },
    angle: 0,
    mirror: false,
    legs: createLegs(),
    nearColor: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX),
    farColor: k.rgb(far, far, far),
    v: k.vec2(0, 0),
    turn: 1,
    faced: cfg.dir,
    round: RoundTurn.create(),
    joints: Array.from({ length: LEG_OUT.length }, () => ({ x: 0, y: 0 })),
    limb: { size: LEG_SCALE, mirrored: false, isOpen: true, fine: 1, color: null },
    sideColor: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX),
    anchors: new Map(),
    pieces: new Map(),
    flesh: null,
    tmp: { x: 0, y: 0 },
    hip: { x: 0, y: 0 },
    hipAt: { x: 0, y: 0 },
    goneFor: 0,
    isFar: false,
    coiled: false,
    kick: 0,
    pieceLo: -Infinity,
    pieceHi: Infinity,
    fromBeast: false,
    pastBeast: false,
    comeFrom: null,
    toward: null,
    goal: null,
    goalFor: 0,
    hurry: false,
    tier: 0,
    landed: 0,
    landedSeen: 0,
    heardAt: 0
  }
  placeBody(inst)
  inst.legs.forEach(leg => plantAt(inst, leg))
  return inst
}

/**
 * How many runners a level starts with when none were kept.
 */
export const DEFAULT_COUNT = TIERS.reduce((sum, tier) => sum + tier.count, 0)

/**
 * Creates the level's runners on its crawl runs (Surface.crawlRuns) — as
 * many as were kept (keep), each where it was if that is on its own tier;
 * DEFAULT_COUNT of them when none were kept in this form.
 * @param {Object} k - Kaplay instance
 * @param {Array<Object>|null} [kept=null] - Their places as keep gave them
 * @param {boolean} [isHallOnly=false] - Only the lake hall's own (a picture of the hall)
 * @returns {Array<Object>} Runner instances
 */
export function createAll(k, kept = null, isHallOnly = false) {
  const rng = createSeededRandom(SET_SEED)
  const all = levelRuns()
  const runs = hallRuns(all)
  const total = runs.reduce((sum, run) => sum + run.len, 0)
  const tops = huntingTops(runs)
  const isKept = Boolean(kept?.length) && kept.every(was => was === null || Number.isInteger(was.tier))
  const tiers = isHallOnly ? Array(SET_COUNT).fill(0) : tiersOf(isKept ? kept.length : DEFAULT_COUNT)
  return tiers.map((tier, i) => {
    const top = !tier && i < SET_HUNTERS && tops.length ? tops[Math.floor(rng() * tops.length)] : null
    let pick = rng() * total
    const spots = tier ? tierSpots(all, tier) : []
    const spot = spots.length ? spots[Math.floor(rng() * spots.length)] : null
    const run = spot?.run ?? top?.run ?? runs[i - SET_HUNTERS] ?? runs.find(r => (pick -= r.len) < 0) ?? runs[runs.length - 1]
    const s = spot?.s ?? (top ? top.s : rng() * run.len)
    const dir = rng() < HALF ? -1 : 1
    const size = SET_SIZE + rng() * SET_SIZE_RANGE
    const seed = Math.floor(rng() * SET_SEED)
    const was = isKept ? keptOn(all, kept[i], tier) : null
    const inst = create({ k, run: was?.run ?? run, s: was?.s ?? s, dir: was?.dir ?? dir, size, seed })
    inst.tier = tier
    return inst
  })
}

/**
 * One more runner of the level's, made now, anywhere on its tier.
 * @param {Object} k - Kaplay instance
 * @param {number} tier - The tier it lives on (nextTier's)
 * @returns {Object} Runner instance
 */
export function spawn(k, tier) {
  const all = levelRuns()
  const runs = hallRuns(all)
  const spots = tier ? tierSpots(all, tier) : []
  const spot = spots.length ? spots[Math.floor(Math.random() * spots.length)] : null
  const run = spot?.run ?? runs[Math.floor(Math.random() * runs.length)]
  const inst = create({ k, run, s: spot?.s ?? Math.random() * run.len, dir: Math.random() < HALF ? -1 : 1, size: SET_SIZE + Math.random() * SET_SIZE_RANGE, seed: Math.floor(Math.random() * SET_SEED) })
  inst.tier = tier
  return inst
}

/**
 * The tier with the fewest of some runners for its count (see TIERS): where one more goes.
 * @param {Array<Object>} runners - Runner instances
 * @returns {number}
 */
export function nextTier(runners) {
  return pickTier(runners.map(runner => runner.tier), 1, 1)
}

/**
 * The tier with the most of some runners for its count: where one is taken away.
 * @param {Array<Object>} runners - Runner instances
 * @returns {number}
 */
export function fullestTier(runners) {
  return pickTier(runners.map(runner => runner.tier), -1, 0)
}

/**
 * Whether a runner lives in the lake hall, not on a tier under or beside it.
 * @param {Object} inst - Runner instance
 * @returns {boolean}
 */
export function isOfHall(inst) {
  return inst.tier === 0
}

/**
 * Where a runner turns up again once something has eaten it: one of the lake hall at the
 * way in at the top (entrySpot), any other somewhere on its own tier out of sight, looked for then.
 * @param {Object} inst - Runner instance
 * @returns {{x: number, y: number}|null} World spot (for snatch, hold; null: its tier)
 */
export function backSpot(inst) {
  return isOfHall(inst) ? entrySpot() : null
}

/**
 * Where the runner is, to be kept (createAll puts it back there): its
 * crawl run (its place in Surface.crawlRuns), how far along it, its way,
 * its tier.
 * @param {Object} inst - Runner instance
 * @returns {{run: number, s: number, dir: number, tier: number}|null} Null on a run of another mask
 */
export function keep(inst) {
  const run = levelRuns().indexOf(inst.run)
  return run < 0 ? null : { run, s: Math.round(placeOn(inst.run, inst.s)), dir: inst.dir, tier: inst.tier }
}

/**
 * Runs the runner on: its dash or pause, its body along the run, its legs
 * — or its leap for a firefly.
 * @param {Object} inst - Runner instance
 * @param {number} dt - Time since it was last run on (s)
 * @param {{x: number, y: number}|null} heroPos - The hero's centre (null: none to flee)
 * @param {Object} [food] - Fireflies it may leap for
 * @param {Array<{x: number, y: number}>} food.prey - The fireflies
 * @param {(f: Object) => void} food.onEat - A firefly is eaten
 * @param {{x: number, y: number}|null} [beast] - A predator's nearest part (the climber): fled as the hero is, never got used to
 * @param {{x: number, y: number}|null} [hopper] - The grasshopper nearest it: fled as the beast is, from nearer (see HOPPER_FEAR_R)
 * @param {{left: number, top: number, right: number, bottom: number}|null} [view] - Visible world rect: one eaten turns up out of it
 */
export function onUpdate(inst, dt, heroPos, food = null, beast = null, hopper = null, view = null) {
  if (inst.coiled) {
    inst.tailPhase += dt * (TAIL_HZ + TAIL_RUN_HZ)
    return
  }
  if (inst.goneFor > 0) {
    inst.goneFor -= dt
    inst.goneFor <= 0 && turnUp(inst, view)
    return
  }
  inst.fleeHold = Math.max(0, inst.fleeHold - dt)
  inst.tailPhase += dt * (TAIL_HZ + TAIL_RUN_HZ * runShare(inst))
  inst.bend += ((inst.jump && inst.jump.t >= 0 ? 1 : 0) - inst.bend) * Math.min(1, BEND_EASE * dt)
  if (inst.jump) {
    const target = inst.jump.f
    const reach = neckReach(inst.jump)
    leap(inst, dt, food)
    aimNeck(inst, target, reach, dt)
    return
  }
  inst.hemmedFor = Math.max(0, inst.hemmedFor - dt)
  inst.startledFor = Math.max(0, inst.startledFor - dt)
  inst.boldFor = Math.max(0, inst.boldFor - dt)
  watchHero(inst, heroPos, dt)
  fear(inst, heroPos, beast, hopper)
  inst.startledFor > 0 && dash(inst)
  move(inst, dt)
  spring(inst, dt)
  placeBody(inst)
  walkLegs(inst, dt, view)
  food && watch(inst, dt, food)
  aimNeck(inst, inst.hunt?.f, 0, dt)
  inst.dir === inst.faced ? inst.turn = Math.min(1, inst.turn + dt / TURN_TIME) : turnRound(inst)
  inst.faced = inst.dir
}

/**
 * The hero jumped (took off or landed) at a spot: a runner within
 * STARTLE_R px of it bolts and keeps running for a while — mostly away,
 * sometimes whichever way — whatever it was doing.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} from - Where he jumped (world)
 */
export function startle(inst, from) {
  if (inst.goneFor > 0 || inst.coiled || inst.jump || !isNear(inst, from, STARTLE_R)) return
  const away = gainFrom(inst, from) >= 0 ? inst.dir : -inst.dir
  inst.hunt && endHunt(inst)
  inst.startledFor = STARTLE_TIME + inst.rng() * STARTLE_TIME_RANGE
  inst.stillFor = 0
  inst.dir = inst.rng() < STARTLE_AWAY ? away : inst.rng() < HALF ? 1 : -1
  dash(inst)
}

/**
 * A thorn shooter has shot at a spot by the runner: it bolts along its
 * run away from the fang's flight at once, faster than it ever flees (see
 * DODGE_PACE), and is out of the fang's way (isDodging) — not while it
 * is in a leap, held or gone.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} from - Where the fang flies from (world)
 * @param {{x: number, y: number}} to - Where the fang flies to (world)
 */
export function dodge(inst, from, to) {
  if (inst.goneFor > 0 || inst.coiled || inst.jump) return
  inst.dir = gainFromLine(inst, from, to) >= 0 ? inst.dir : -inst.dir
  inst.hunt && endHunt(inst)
  inst.startledFor = STARTLE_TIME + inst.rng() * STARTLE_TIME_RANGE
  inst.stillFor = 0
  inst.hemmedFor = 0
  inst.bolting = false
  inst.fleeHold = FLEE_HOLD
  inst.fleeing = true
  inst.fleePace = DODGE_PACE
  dash(inst)
  inst.speed = inst.dashSpeed
  inst.dodgeUntil = inst.k.time() + DODGE_TIME
}

/**
 * Whether the runner is out of a fang's way (dodge): bolting off from it,
 * not cornered since.
 * @param {Object} inst - Runner instance
 * @returns {boolean}
 */
export function isDodging(inst) {
  return inst.dodgeUntil > inst.k.time() && inst.hemmedFor <= 0
}

/**
 * Something caught the runner and is done with it at once: it is gone for
 * a while (see GONE_TIME), then turns up at `from` and runs toward where
 * `toward` says then.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}|null} from - Where it comes back (world; null: somewhere on its own tier, out of sight)
 * @param {() => ({x: number, y: number}|null)} toward - Where it runs once back (null: anywhere)
 */
export function snatch(inst, from, toward) {
  takeAway(inst, from, toward, GONE_TIME + inst.rng() * GONE_TIME_RANGE)
}

/**
 * Something caught the runner and holds it while it eats it (the lurker's
 * jaws, the climber's hand): it is gone till free is called, then for a
 * while more (see GONE_TIME), and turns up at `from` running toward where
 * `toward` says then.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}|null} from - Where it comes back (world; null: somewhere on its own tier, out of sight)
 * @param {() => ({x: number, y: number}|null)} toward - Where it runs once back (null: anywhere)
 */
export function hold(inst, from, toward) {
  takeAway(inst, from, toward, Infinity)
}

/**
 * What held the runner has eaten it: it comes back GONE_TIME..+RANGE s
 * after `after` s more (what still works on its last piece) — not when it
 * is not held (let go whole meanwhile: release).
 * @param {Object} inst - Runner instance
 * @param {number} [after=0] - Seconds before its time away starts
 */
export function free(inst, after = 0) {
  inst.goneFor === Infinity && (inst.goneFor = after + GONE_TIME + inst.rng() * GONE_TIME_RANGE)
}

/**
 * Something that caught the runner has let it go at a spot, whole: it is
 * back at once, on the nearest run there, and bolts.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} at - Where it was let go (world)
 */
export function release(inst, at) {
  inst.goneFor = 0
  comeFrom(inst, at, null)
  startle(inst, at)
}

/**
 * Sends the runner toward a spot along the run it is on.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} to - World spot
 * @returns {boolean} False if the spot is off its run (or it is busy: caught, held in a coil, leaping, already sent)
 */
export function sendTo(inst, to) {
  if (inst.goneFor > 0 || inst.coiled || inst.jump || inst.goal !== null) return false
  const at = nearestOn([inst.run], to)
  if (!at || at.d > GOAL_FIND) return false
  setGoal(inst, at.s)
  return true
}

/**
 * Sends the runner right up to a spot by the beast (the climber) along
 * its run: bold, it does not fear the beast until it is there.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} to - World spot (one the beast holds on to)
 * @returns {boolean} False if it cannot go there (see sendTo)
 */
export function dare(inst, to) {
  if (!sendTo(inst, to)) return false
  inst.boldFor = BOLD_TIME
  return true
}

/**
 * Where a runner comes back into the cave: the top of the way in (the
 * roots' shaft, at the world's top edge), by its left wall.
 * @returns {{x: number, y: number}} World spot (for snatch, comeFrom)
 */
export function entrySpot() {
  return { x: Layout.ENTRY_X - ENTRY_WALL, y: 0 }
}

/**
 * Moves the runner to `from` (on the nearest run there) and sends it
 * toward `to` from there — or, with nowhere to go that it can get to,
 * COME_IN px on along its run (in from the run's nearer end) — in a hurry
 * (see HURRY_PACE).
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} from - World spot it turns up at
 * @param {{x: number, y: number}|null} to - World spot it runs to
 */
export function comeFrom(inst, from, to) {
  const at = nearestOn(levelRuns(), from)
  if (!at) return
  inst.run = at.run
  inst.s = at.s
  inst.speed = 0
  inst.jump = null
  inst.hunt = null
  inst.mode = MODE.PAUSE
  inst.timer = PAUSE_TIME * inst.rng()
  //
  // Nothing of where it was caught carries over: a step under way went on
  // from the foot's old place (a leg drawn across the screen), a landing's
  // give or a flight went on too.
  //
  inst.dip = 0
  inst.dipV = 0
  inst.fleeing = false
  inst.bolting = false
  placeBody(inst)
  inst.legs.forEach(leg => replant(inst, leg))
  inst.goal = null
  const sent = Boolean(to) && sendTo(inst, to)
  sent || at.run.closed || setGoal(inst, inst.s < at.run.len * HALF ? Math.min(at.run.len, inst.s + COME_IN) : Math.max(0, inst.s - COME_IN))
  inst.hurry = inst.goal !== null
}

/**
 * Draws the runner held by something (the lurker's jaws, the climber's
 * hand): the middle of its body at `at`, turned `angle` degrees, at `size`
 * of its own size — kicking its legs, and with what has been bitten off
 * it gone.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} at - World point
 * @param {number} angle - Turn (degrees)
 * @param {number} [size=1] - Share of its size (it shrinks as it is eaten)
 * @param {number} [kick=0] - How hard it kicks its legs (0 … 1)
 * @param {number} [bitten=0] - Bites taken off its front (each leaves a shorter piece)
 * @param {number} [back=0] - How far behind its middle it is gripped (sheet px toward the tail): that point is put at `at`
 */
export function drawHeld(inst, at, angle, size = 1, kick = 0, bitten = 0, back = 0) {
  inst.kick = kick
  inst.pieceHi = BITTEN_CUTS[Math.min(bitten, BITTEN_CUTS.length - 1)]
  drawPiece(inst, at, angle, size, back)
}

/**
 * Draws the piece a bite took off a held runner (what is being chewed):
 * the piece's middle at `at`, turned `angle` degrees, at `size` of its
 * own size.
 * @param {Object} inst - Runner instance
 * @param {{x: number, y: number}} at - World point
 * @param {number} angle - Turn (degrees)
 * @param {number} bite - Which bite took it (1: the first)
 * @param {number} [size=1] - Share of its size (it shrinks as it is chewed)
 */
export function drawBitten(inst, at, angle, bite, size = 1) {
  const n = Math.max(1, Math.min(bite, BITTEN_CUTS.length - 1))
  inst.pieceHi = BITTEN_CUTS[n - 1]
  inst.pieceLo = BITTEN_CUTS[n]
  drawPiece(inst, at, angle, size, -(Math.max(PIECE_ENDS[0], inst.pieceLo) + Math.min(PIECE_ENDS[1], inst.pieceHi)) / 2)
}

/**
 * How many bites are seen taken off a runner that has been bitten or
 * chewed `chewed` times (never more than leave a piece of it).
 * @param {number} chewed - Bites and chews so far
 * @returns {number}
 */
export function bitesOf(chewed) {
  return Math.min(BITTEN_CUTS.length - 2, chewed)
}

/**
 * Where the front of what is left of a runner bitten `bitten` times lies,
 * sheet px ahead of its body's middle (its head, uneaten).
 * @param {number} bitten - Bites taken off its front
 * @returns {number}
 */
export function frontOf(bitten) {
  return bitten > 0 ? BITTEN_CUTS[bitten] : PIECE_ENDS[1]
}

/**
 * Whether a foot of it has come down since this was last asked.
 * @param {Object} inst - Runner instance
 * @returns {boolean}
 */
export function stepped(inst) {
  const was = inst.landedSeen
  inst.landedSeen = inst.landed
  return inst.landed > was
}

/**
 * Whether the runner is about (not caught and gone, nor held in a
 * stalk-eye's coil).
 * @param {Object} inst - Runner instance
 * @returns {boolean}
 */
export function isAbout(inst) {
  return inst.goneFor <= 0 && !inst.coiled
}

/**
 * A stalk-eye has coiled round the runner: it is held where it stands,
 * struggling (see BODY_MID), out of everything else's way.
 * @param {Object} inst - Runner instance
 */
export function coil(inst) {
  inst.coiled = true
  inst.speed = 0
  inst.jump = null
  inst.goal = null
  inst.hunt && endHunt(inst)
}

/**
 * The stalk-eye lets the runner go: it bolts back the way it came along
 * its run (as when startled) — held, it kept the way it went.
 * @param {Object} inst - Runner instance
 */
export function uncoil(inst) {
  inst.coiled = false
  inst.startledFor = STARTLE_TIME + inst.rng() * STARTLE_TIME_RANGE
  inst.stillFor = 0
  inst.dir = -inst.dir
  dash(inst)
}

/**
 * A stalk-eye lets the runner go flinging it off (see FLING_RUN): it flies
 * back the way it came, lands on its run there and bolts on (as uncoil).
 * @param {Object} inst - Runner instance
 */
export function fling(inst) {
  uncoil(inst)
  const run = inst.run
  const s1 = run.closed ? (inst.s + inst.dir * FLING_RUN + run.len) % run.len : Math.max(END_PAD + 1, Math.min(run.len - END_PAD - 1, inst.s + inst.dir * FLING_RUN))
  const land = Surface.sample(run, s1, inst.landAt)
  const jump = { t: 0, crouch: 0, T: 0, x0: inst.pos.x, y0: inst.pos.y, x1: land.x, y1: land.y - HIP_LIFT * inst.unit, h: 0, s1, fx: inst.f.x, fy: inst.f.y, dx: inst.d.x, dy: inst.d.y, f: null }
  jump.h = (jump.y0 + jump.y1) * HALF - (Math.min(jump.y0, jump.y1) - FLING_UP)
  jump.T = 2 * Math.sqrt(2 * jump.h / JUMP_G)
  inst.jump = jump
  inst.speed = 0
  inst.dip = 0
  inst.dipV = 0
  inst.legs.forEach(leg => (leg.step = null))
}

/**
 * The runner's body as a stalk-eye's coil lies round it (world px, see
 * BODY_MID): its middle, the way along it (ax, ay: a unit way to its
 * head), how long it is either way of its middle (half) and how thick
 * (r) — written to `out`.
 * @param {Object} inst - Runner instance
 * @param {Object} out - Written
 * @returns {Object} out
 */
export function axisOf(inst, out) {
  toWorld(inst, BODY_MID.x, BODY_MID.y, out)
  out.ax = inst.f.x
  out.ay = inst.f.y
  out.half = BODY_HALF * inst.unit
  out.r = BODY_THICK * inst.unit
  return out
}

/**
 * Draws the runner (skipped off the view).
 * @param {Object} inst - Runner instance
 * @param {{left: number, right: number, top: number, bottom: number}} view - World rect in view
 */
export function onDraw(inst, view) {
  const { pos } = inst
  if (inst.goneFor > 0 || pos.x < view.left - CULL_MARGIN || pos.x > view.right + CULL_MARGIN || pos.y < view.top - CULL_MARGIN || pos.y > view.bottom + CULL_MARGIN) return
  const k = inst.k
  const parts = atlasFor.get(k)
  if (!parts) return
  k.pushTransform()
  k.pushTranslate(inst.v.set(pos.x, pos.y))
  k.pushRotate(inst.angle)
  k.pushScale(inst.v.set(inst.unit, inst.mirror ? -inst.unit : inst.unit))
  inst.turn < 1 ? drawTurning(inst, parts) : drawRunner(inst, parts)
  k.popTransform()
}
//
// Back after being caught: where it was told to come back, running off
// toward where it was told to go.
//
//
// Fled up a wall of the cave's way in to its top (out of sight): it runs
// over onto the other wall there and comes down that one, still running.
// The top of a wall of the way in: the end of a run that lies within
// ENTRY_TOP px of the world's top and ENTRY_REACH px of the shaft's
// middle. False when the end it has reached is not one, or the other
// wall has none.
//
//
// A kept place on the runs as they are now (null: none, or no longer one
// of them).
//
//
// A kept place on its run — if the runner lives where that place is
// (under the lake or not).
//
function keptOn(runs, was, tier) {
  const run = runs[was?.run]
  if (!run || was.tier !== tier || !Number.isFinite(was.s)) return null
  const s = placeOn(run, was.s)
  return isBelow(run, s) === tier > 1 ? { run, s, dir: was.dir < 0 ? -1 : 1 } : null
}
//
// A place `s` px along a run as a place on it: round a closed run by its
// length (a runner going round it counts on past its length, and was put
// back at its end), else within its ends.
//
function placeOn(run, s) {
  return run.closed ? ((s % run.len) + run.len) % run.len : Math.max(0, Math.min(run.len, s))
}
//
// Whether a point of a run (`s` px along it) lies under the lake: lower
// than the passage's top.
//
function isBelow(run, s) {
  return Surface.sample(run, s, {}).y > Layout.PASSAGE_TOP_Y
}
//
// The long runs (SET_MIN_RUN px or more) of the lake hall.
//
function hallRuns(all) {
  return all.filter(run => run.len >= SET_MIN_RUN && !isBelow(run, run.len * HALF))
}
//
// Every point of the long runs on a tier but the hall's: where a runner that lives there may be put
// (found once per run list).
//
function tierSpots(runs, tier) {
  tierSpotsFor.has(runs) || tierSpotsFor.set(runs, spotsByTier(runs))
  return tierSpotsFor.get(runs)[tier]
}
function spotsByTier(runs) {
  const spots = TIERS.map(() => [])
  runs.forEach(run => run.len >= SET_MIN_RUN && run.pts.forEach((pt, i) => {
    const tier = TIERS.findIndex(({ x1, x2, y1, y2 }) => pt.x >= x1 && pt.x <= x2 && pt.y >= y1 && pt.y < y2)
    tier > 0 && spots[tier].push({ run, s: run.s[i], x: pt.x, y: pt.y })
  }))
  return spots
}
//
// The tiers of so many runners, the hall's first.
//
function tiersOf(count) {
  const tiers = []
  while (tiers.length < count) tiers.push(pickTier(tiers, 1, 1))
  return tiers.sort((a, b) => a - b)
}
//
// The tier that has, with `more` more there, the least (`way` 1) or the most (-1) of the given for its count.
//
function pickTier(tiers, way, more) {
  const shares = TIERS.map((tier, i) => way * (tiers.filter(one => one === i).length + more) / tier.count)
  return shares.indexOf(Math.min(...shares))
}
function crossEntry(inst) {
  const here = inst.run.pts[inst.dir > 0 ? inst.run.pts.length - 1 : 0]
  if (!isEntryTop(here)) return false
  const side = Math.sign(here.x - Layout.ENTRY_X)
  const runs = levelRuns()
  for (let i = 0; i < runs.length; i++) {
    for (let end = 0; end < 2 && !runs[i].closed; end++) {
      const p = runs[i].pts[end ? runs[i].pts.length - 1 : 0]
      if (!isEntryTop(p) || Math.sign(p.x - Layout.ENTRY_X) === side) continue
      inst.run = runs[i]
      inst.s = end ? runs[i].len - END_PAD : END_PAD
      inst.dir = end ? -1 : 1
      placeBody(inst)
      inst.legs.forEach(leg => plantAt(inst, leg))
      return true
    }
  }
  return false
}
//
// It turns round (over TURN_TIME s; back, in the middle of a turn, from where it
// is): its feet are kept where they stood, seen the way it faced.
//
function turnRound(inst) {
  inst.legs.forEach(leg => {
    const foot = toLocal(inst, leg.foot, inst.tmp)
    leg.stoodX = inst.turn < 1 ? foot.x : -foot.x
    leg.stoodY = foot.y
  })
  inst.turn = 1 - inst.turn
}
function isEntryTop(p) {
  return p.y < ENTRY_TOP && Math.abs(p.x - Layout.ENTRY_X) < ENTRY_REACH
}
function turnUp(inst, view) {
  const from = inst.comeFrom ?? unseenSpot(inst, view)
  from ? comeFrom(inst, from, inst.toward?.() ?? null) : (inst.goneFor = TIER_AGAIN)
}
//
// A spot on its tier out of sight (null: none found now).
//
function unseenSpot(inst, view) {
  const spots = tierSpots(levelRuns(), inst.tier)
  for (let i = 0; i < TIER_TRIES && spots.length; i++) {
    const { x, y } = spots[Math.floor(Math.random() * spots.length)]
    if (!view || x < view.left - TIER_CLEAR || x > view.right + TIER_CLEAR || y < view.top - TIER_CLEAR || y > view.bottom + TIER_CLEAR) return { x, y }
  }
  return null
}
//
// Gone from its run (see snatch): out of everything else's way — a
// stalk-eye's coil too (held there, it stayed coiled and gone at once and
// was never back) — till it comes back at `from` after `time` s.
//
function takeAway(inst, from, toward, time) {
  inst.goneFor = time
  inst.coiled = false
  inst.jump = null
  inst.hunt = null
  inst.goal = null
  inst.comeFrom = from
  inst.toward = toward
}
//
// The point of any of the runs nearest a world spot: its run, arc length
// and distance (null with no runs).
//
function nearestOn(runs, p) {
  let best = null
  runs.forEach(run => run.pts.forEach((q, i) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y)
    if (!best || d < best.d) best = { run, s: run.s[i], d }
  }))
  return best
}
function setGoal(inst, s) {
  inst.goal = s
  inst.hurry = false
  inst.goalFor = GOAL_TIME
  inst.mode = MODE.PAUSE
  inst.timer = 0
}
//
// How far along its run (signed, the short way round a closed run) its
// goal lies.
//
function goalGap(inst) {
  const d = inst.goal - inst.s
  if (!inst.run.closed) return d
  const len = inst.run.len
  return ((d % len) + len * 1.5) % len - len * HALF
}
//
// Now and then, standing on a top, rested and unafraid: a leap at a
// firefly over it.
//
function watch(inst, dt, food) {
  inst.huntRest -= dt
  if (inst.hunt) {
    stalk(inst, dt)
    return
  }
  inst.lookIn -= dt
  if (inst.huntRest > 0 || inst.lookIn > 0 || inst.fleeing || inst.d.y < TOP_DOWN) return
  inst.lookIn = WATCH_LOOK
  if (inst.rng() > WATCH_CHANCE) return
  const f = lowestOver(inst, food.prey)
  if (!f) return
  inst.hunt = { f, t: HUNT_TIME + inst.rng() * HUNT_TIME_RANGE, aim: 0 }
  inst.timer = 0
}
//
// Hunting: creeping along under the firefly, facing it (waiting at its
// run's end if the firefly is past it), until it sinks
// within a leap (held AIM_TIME s); lost, scared or tired of it, back to
// running about.
//
function stalk(inst, dt) {
  const hunt = inst.hunt
  const f = hunt.f
  hunt.t -= dt
  const dx = f.x - inst.pos.x
  const dy = inst.pos.y - f.y
  if (hunt.t <= 0) {
    search(inst)
    return
  }
  if (inst.fleeing || inst.d.y < TOP_DOWN || Math.hypot(dx, dy) > LOSE_R) {
    endHunt(inst)
    return
  }
  const behind = inst.mode === MODE.DASH && Math.abs(dx) > STALK_NEAR && towardOf(inst, dx) !== inst.dir
  behind && (inst.timer = 0)
  const inReach = Math.abs(dx) < JUMP_REACH && dy > JUMP_LOW && dy < JUMP_HIGH
  hunt.aim = inReach ? hunt.aim + dt : 0
  hunt.aim >= AIM_TIME && leapAt(inst, f) && endHunt(inst)
}
//
// The hunt's next move once the last runs out: a dash toward the firefly
// (turned toward it first), or — under it, or held at its run's end — a
// pause facing it.
//
function huntStep(inst) {
  const dx = inst.hunt.f.x - inst.pos.x
  inst.dir = towardOf(inst, dx)
  const end = inst.dir > 0 ? inst.run.len - END_PAD - 1 : END_PAD + 1
  const blocked = !inst.run.closed && (inst.s - end) * inst.dir >= 0
  if (Math.abs(dx) < STALK_NEAR || blocked) {
    inst.mode = MODE.PAUSE
    inst.timer = PAUSE_TIME + inst.rng() * PAUSE_TIME_RANGE
    return
  }
  inst.mode = MODE.DASH
  inst.timer = DASH_TIME + inst.rng() * DASH_TIME_RANGE
  inst.dashSpeed = (DASH_SPEED + inst.rng() * DASH_SPEED_RANGE) * inst.unit / SCALE
}
//
// Which way along the run leads toward a point dx off it (along X).
//
function towardOf(inst, dx) {
  const at = Surface.sample(inst.run, inst.s, inst.at)
  return Math.sign(dx * at.tx) || inst.dir
}
function endHunt(inst) {
  inst.hunt = null
  inst.huntRest = HUNT_REST + inst.rng() * HUNT_REST_RANGE
}
//
// The lowest firefly over it within its watch (the likeliest to come
// down within a leap), else null.
//
function lowestOver(inst, prey) {
  let best = null
  prey.forEach(p => {
    const up = inst.pos.y - p.y
    const fits = Math.abs(p.x - inst.pos.x) < WATCH_R && up > 0 && up < WATCH_HIGH
    fits && (!best || p.y > best.y) && (best = p)
  })
  return best
}
//
// Tired of a firefly that never came down: off at a run, either way, to
// look for another the moment it stops.
//
function search(inst) {
  inst.hunt = null
  inst.mode = MODE.DASH
  inst.timer = SEARCH_TIME + inst.rng() * SEARCH_TIME_RANGE
  inst.dashSpeed = SEARCH_SPEED * inst.unit / SCALE
  inst.dir = inst.rng() < HALF ? -1 : 1
  inst.huntRest = inst.timer
  inst.lookIn = inst.timer
}
//
// Its head on its neck: at rest as painted; watching a firefly, turned up
// toward it; leaping, stretched out toward it (up to `reach` sheet px
// more), easing there.
//
function aimNeck(inst, f, reach, dt) {
  let tx = HEAD_AT.x
  let ty = HEAD_AT.y
  if (f) {
    const from = toWorld(inst, NECK_FROM.x, NECK_FROM.y, inst.arcAt)
    const wx = f.x - from.x
    const wy = f.y - from.y
    const lx = (wx * inst.f.x + wy * inst.f.y) / inst.unit
    const ly = (wx * inst.d.x + wy * inst.d.y) / inst.unit
    const rest = Math.atan2(HEAD_AT.y - NECK_FROM.y, HEAD_AT.x - NECK_FROM.x)
    const turn = Math.max(NECK_UP, Math.min(NECK_DOWN, Math.atan2(ly, Math.max(0, lx)) - rest))
    const len0 = Math.hypot(HEAD_AT.x - NECK_FROM.x, HEAD_AT.y - NECK_FROM.y)
    const len = len0 + Math.max(0, Math.min(reach, Math.hypot(lx, ly) - len0 - HEAD_R))
    tx = NECK_FROM.x + Math.cos(rest + turn) * len
    ty = NECK_FROM.y + Math.sin(rest + turn) * len
  }
  const ease = Math.min(1, NECK_EASE * dt)
  inst.head.x += (tx - inst.head.x) * ease
  inst.head.y += (ty - inst.head.y) * ease
}
//
// Off at a firefly: turned toward it, an arc whose top takes its head to
// it (or off it, a miss), landing as far again on along the run.
//
function leapAt(inst, f) {
  const at = Surface.sample(inst.run, inst.s, inst.at)
  inst.dir = Math.sign((f.x - inst.pos.x) * at.tx) || inst.dir
  placeBody(inst)
  const head = toWorld(inst, inst.head.x, inst.head.y, inst.headAt)
  const off = inst.rng() < MISS_CHANCE ? MISS_OFF + inst.rng() * MISS_OFF_RANGE : 0
  const a = inst.rng() * Math.PI * 2
  const ax = f.x - (head.x - inst.pos.x) + Math.cos(a) * off
  const ay = f.y - (head.y - inst.pos.y) + Math.sin(a) * off
  const s1 = inst.s + 2 * (ax - inst.pos.x) / (at.tx || 1)
  if (!inst.run.closed && (s1 < END_PAD || s1 > inst.run.len - END_PAD)) return
  const land = Surface.sample(inst.run, s1, inst.landAt)
  const crouch = CROUCH_DIP * inst.unit
  const jump = { t: 0, crouch: 0, T: 0, x0: inst.pos.x + inst.d.x * crouch, y0: inst.pos.y + inst.d.y * crouch, x1: land.x, y1: land.y - HIP_LIFT * inst.unit, h: 0, s1, fx: inst.f.x, fy: inst.f.y, dx: inst.d.x, dy: inst.d.y }
  jump.h = (jump.y0 + jump.y1) * HALF - ay
  if (jump.h <= 0 || hitsSoil(inst, jump)) return
  jump.T = 2 * Math.sqrt(2 * jump.h / JUMP_G)
  jump.crouch = CROUCH_TIME * (1 + Math.min(1, jump.h / JUMP_HIGH))
  jump.t = -jump.crouch
  jump.f = f
  inst.jump = jump
  inst.speed = 0
  inst.dip = 0
  inst.dipV = 0
  inst.legs.forEach(leg => (leg.step = null))
  return true
}
//
// Whether a leap's arc runs into the soil.
//
function hitsSoil(inst, jump) {
  for (let i = 1; i < ARC_CHECKS; i++) {
    const p = arcAt(jump, i / ARC_CHECKS, inst.arcAt)
    if (Surface.isSoil(p.x, p.y)) return true
  }
  return false
}
//
// A leap's point at u (0 take-off … 1 landing).
//
function arcAt(jump, u, out) {
  out.x = jump.x0 + (jump.x1 - jump.x0) * u
  out.y = jump.y0 + (jump.y1 - jump.y0) * u - 4 * jump.h * u * (1 - u)
  return out
}
//
// A leap: first the crouch on planted feet; then in the air along the
// arc, the body turned toward its flight, the legs pushing off, tucked,
// reaching down again; a firefly at its head is eaten. Landed, it stands
// on its run again, gives like a spring and rests.
//
function leap(inst, dt, food) {
  const jump = inst.jump
  if (jump.t < 0) {
    crouch(inst, jump, dt)
    return
  }
  jump.t = Math.min(jump.T, jump.t + dt)
  const u = jump.t / jump.T
  arcAt(jump, u, inst.pos)
  inst.placed.run = null
  const vx = (jump.x1 - jump.x0) / jump.T
  const vy = ((jump.y1 - jump.y0) - 4 * jump.h * (1 - 2 * u)) / jump.T
  const turn = Math.atan2(jump.fx * vy - jump.fy * vx, jump.fx * vx + jump.fy * vy)
  const pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, turn * PITCH_SHARE))
  const c = Math.cos(pitch)
  const sn = Math.sin(pitch)
  inst.f.x = jump.fx * c - jump.fy * sn
  inst.f.y = jump.fx * sn + jump.fy * c
  inst.d.x = jump.dx * c - jump.dy * sn
  inst.d.y = jump.dx * sn + jump.dy * c
  inst.angle = Math.atan2(inst.f.y, inst.f.x) * DEG
  inst.legs.forEach(leg => flyLeg(inst, leg, u))
  const head = toWorld(inst, inst.head.x, inst.head.y, inst.headAt)
  const f = food?.prey.find(p => Math.hypot(p.x - head.x, p.y - head.y) < CATCH_R)
  f && food.onEat(f)
  u >= 1 && land(inst)
}
//
// How far the neck stretches out through a leap: drawn in on the crouch,
// shooting out as it rises to the top of the arc, drawn back as it comes
// down.
//
function neckReach(jump) {
  if (jump.t < 0) return 0
  const u = jump.t / jump.T
  if (u <= NECK_APEX) return NECK_REACH * smooth(u / NECK_APEX)
  return NECK_REACH * (1 - (1 - NECK_LAND) * smooth((u - NECK_APEX) / (1 - NECK_APEX)))
}
function land(inst) {
  inst.s = inst.jump.s1
  inst.dipV = LAND_KICK * Math.sqrt(Math.min(1, inst.jump.h / JUMP_HIGH))
  inst.jump = null
  inst.dip = 0
  placeBody(inst)
  inst.legs.forEach(leg => plantAt(inst, leg))
  pause(inst)
}
//
// Before the leap: its hips sink on its planted feet; at the bottom the
// feet are kept where they stand for the push-off.
//
function crouch(inst, jump, dt) {
  jump.t = Math.min(0, jump.t + dt)
  inst.dip = CROUCH_DIP * smooth(1 + jump.t / jump.crouch)
  placeBody(inst)
  if (jump.t < 0) return
  inst.dip = 0
  inst.legs.forEach(leg => {
    leg.from.x = leg.foot.x
    leg.from.y = leg.foot.y
    leg.liftU = null
  })
}
//
// A foot in the air at u of the flight: still on the ground while its leg
// pushes off (until it is stretched straight), drawn up to the body, held
// there, reaching out and down for the landing.
//
function flyLeg(inst, leg, u) {
  const tuck = toWorld(inst, leg.restX * TUCK, HIP_LIFT * TUCK, leg.tuck)
  if (leg.liftU === null) {
    const hip = toWorld(inst, leg.hipX, leg.hipY, inst.hipAt)
    const straight = Math.hypot(hip.x - leg.from.x, hip.y - leg.from.y) >= leg.reach * inst.unit * PUSH_STRETCH
    if (!straight && u < PUSH_U_MAX) {
      leg.foot.x = leg.from.x
      leg.foot.y = leg.from.y
      return
    }
    leg.liftU = u
  }
  if (u < REACH_U) {
    const e = smooth(Math.min(1, (u - leg.liftU) / TUCK_SPAN))
    leg.foot.x = leg.from.x + (tuck.x - leg.from.x) * e
    leg.foot.y = leg.from.y + (tuck.y - leg.from.y) * e
    return
  }
  const reach = toWorld(inst, leg.restX, HIP_LIFT, inst.tmp)
  const e = smooth((u - REACH_U) / (1 - REACH_U))
  leg.foot.x = tuck.x + (reach.x - tuck.x) * e
  leg.foot.y = tuck.y + (reach.y - tuck.y) * e
}
//
// The hips' give after a landing: a damped spring back to standing.
//
function spring(inst, dt) {
  if (inst.dip === 0 && inst.dipV === 0) return
  inst.dipV += (-SPRING_K * inst.dip - SPRING_DAMP * inst.dipV) * dt
  inst.dip += inst.dipV * dt
  if (Math.abs(inst.dip) > SPRING_REST || Math.abs(inst.dipV) > SPRING_REST * SPRING_DAMP) return
  inst.dip = 0
  inst.dipV = 0
}
//
// Smoothstep of t (0..1).
//
function smooth(t) {
  return t * t * (3 - 2 * t)
}
//
// Spots on the runs' tops just under the fireflies' air (for hunters).
//
function huntingTops(runs) {
  const high = Layout.FIREFLY_BOUNDS.y1 + JUMP_HIGH
  const low = Layout.FIREFLY_BOUNDS.y2 + HUNT_BAND
  const spots = []
  runs.forEach(run => run.pts.forEach((pt, i) => {
    pt.ny < -TOP_DOWN && pt.y >= high && pt.y <= low && spots.push({ run, s: run.s[i] })
  }))
  return spots
}
//
// The eight legs: pair, near or far, its tripod, its hip and rest spot in
// the body's frame, its foot (world) and step.
//
function createLegs() {
  const legs = []
  for (let pair = 0; pair < PAIRS; pair++) {
    for (let far = 0; far < 2; far++) {
      legs.push({
        pair,
        far: far === 1,
        group: (pair + far) % 2,
        hipX: HIPS[pair].x - ORIGIN.x + (far ? FAR_HIP.x : 0),
        hipY: HIPS[pair].y - ORIGIN.y + (far ? FAR_HIP.y : 0),
        restX: HIPS[pair].x - ORIGIN.x + REST_DX[pair] + (far ? FAR_HIP.x + Math.sign(REST_DX[pair]) * FAR_REST_DX : 0),
        l1: boneLength(THIGHS[pair]) * LEG_SCALE,
        l2: boneLength(SHINS[pair]) * LEG_SCALE,
        reach: (boneLength(THIGHS[pair]) + boneLength(SHINS[pair])) * LEG_SCALE,
        foot: { x: 0, y: 0 },
        from: { x: 0, y: 0 },
        tuck: { x: 0, y: 0 },
        liftU: null,
        step: null,
        stoodX: 0,
        stoodY: 0,
        joints: LEG_OUT.map(() => ({ x: 0, y: 0 })),
        kept: JoinedLimb.createKept()
      })
    }
  }
  return legs
}
function boneLength(bone) {
  return Math.hypot(bone.q.x - bone.p.x, bone.q.y - bone.p.y)
}
//
// Dash or pause: each runs out on its timer; a dash may turn back, its
// speed picked; the speed eases to the mode's at ACCEL / BRAKE. A run's
// open end stops the dash and turns it back.
//
function move(inst, dt) {
  inst.goalFor -= dt
  inst.goal !== null && (Math.abs(goalGap(inst)) < GOAL_NEAR || inst.goalFor <= 0) && (inst.goal = null)
  inst.timer -= dt
  inst.timer <= 0 && (inst.hunt ? huntStep(inst) : nextMode(inst))
  const want = inst.mode === MODE.DASH ? inst.dashSpeed : 0
  const rate = want > inst.speed ? (inst.fleeing ? FLEE_ACCEL : ACCEL) : BRAKE
  inst.speed += Math.max(-rate * dt, Math.min(rate * dt, want - inst.speed))
  inst.s += inst.dir * inst.speed * dt
  inst.mode === MODE.PAUSE && fidget(inst, dt)
  if (inst.run.closed) return
  const end = inst.dir > 0 ? inst.run.len - END_PAD : END_PAD
  if ((inst.s - end) * inst.dir < 0) return
  if (inst.fleeing && crossEntry(inst)) return
  inst.s = end
  inst.speed = 0
  inst.dir = -inst.dir
  if (!inst.fleeing) return pause(inst)
  inst.bolting = false
  inst.hemmedFor = HEMMED_TIME
  inst.fleeHold = FLEE_HOLD
}
//
// How hard it runs: 0 standing … 1 at TAIL_RUN_SPEED or faster.
//
function runShare(inst) {
  return Math.min(1, inst.speed / (TAIL_RUN_SPEED * inst.unit / SCALE))
}
function nextMode(inst) {
  if (inst.mode === MODE.DASH) {
    pause(inst)
    return
  }
  const rng = inst.rng
  const hurry = inst.hurry && inst.goal !== null
  inst.mode = MODE.DASH
  inst.timer = (DASH_TIME + rng() * DASH_TIME_RANGE) * (hurry ? HURRY_DASH : 1)
  inst.dashSpeed = (DASH_SPEED + rng() * DASH_SPEED_RANGE) * inst.unit / SCALE * (hurry ? HURRY_PACE : 1)
  if (inst.goal !== null) {
    inst.dir = Math.sign(goalGap(inst)) || inst.dir
    return
  }
  rng() < REVERSE_CHANCE && (inst.dir = -inst.dir)
}
function pause(inst) {
  inst.fleeing = false
  inst.bolting = false
  inst.mode = MODE.PAUSE
  inst.timer = (PAUSE_TIME + inst.rng() * PAUSE_TIME_RANGE) * (inst.hurry && inst.goal !== null ? HURRY_PAUSE : 1)
}
//
// What it fears close by — the hero (a standing one it gets used to: he
// counts only within CALM_FEAR_R then) and the beast (the climber or a
// newt, or with none near a grasshopper: bruteOf; never got used to; not feared by
// a bold one on its way to it): a dash away from the nearer along the
// run, kept up while that one stays near. Bolting past one of them it
// holds its way until that one is behind it (or gone).
//
function fear(inst, heroPos, beast, hopper) {
  const hero = isNear(inst, heroPos, inst.stillFor >= inst.calmAfter ? CALM_FEAR_R : FEAR_R) ? heroPos : null
  const brute = inst.boldFor > 0 && inst.goal !== null ? null : bruteOf(inst, beast, hopper)
  const threat = nearer(inst, hero, brute)
  inst.fromBeast = Boolean(brute) && threat === brute
  if (!threat) return
  const ahead = inst.pastBeast ? brute : hero
  inst.bolting && !(ahead && gainFrom(inst, ahead) <= FLEE_DEADBAND) && (inst.bolting = false)
  inst.bolting || turnFrom(inst, threat, inst.fromBeast ? hero : brute)
  dash(inst)
}
//
// The beast it fears right now: the climber's part within FEAR_R px of
// it — else the grasshopper within HOPPER_FEAR_R (null: neither).
//
function bruteOf(inst, beast, hopper) {
  if (isNear(inst, beast, FEAR_R)) return beast
  return isNear(inst, hopper, HOPPER_FEAR_R) ? hopper : null
}
//
// Running flat out the way it faces (its pace picked as the flight
// starts), for FLEE_TIME s from now.
//
function dash(inst) {
  inst.fleeing || (inst.fleePace = FLEE_PACE + inst.rng() * FLEE_PACE_RANGE)
  inst.fleeing = true
  inst.mode = MODE.DASH
  inst.timer = FLEE_TIME
  inst.dashSpeed = FLEE_SPEED * inst.fleePace * inst.unit / SCALE
}
//
// Which way to run from the nearer thing it fears: it turns back from it
// once its way leads nearer it (FLEE_DEADBAND px; not within FLEE_HOLD s
// of its last turn) — unless it is hemmed in (cornered a moment ago, or
// the other thing it fears lies clearly the other way): then, PASS_CHANCE
// of the times, it bolts on right past the one ahead instead.
//
function turnFrom(inst, threat, other) {
  const gain = gainFrom(inst, threat)
  if (inst.fleeHold > 0 || gain >= (inst.fleeing ? -FLEE_DEADBAND : 0)) return
  const hemmed = inst.hemmedFor > 0 || (Boolean(other) && gain < -PINCH_SIDE && gainFrom(inst, other) > PINCH_SIDE)
  inst.fleeHold = FLEE_HOLD
  if (hemmed && inst.rng() < PASS_CHANCE) {
    inst.bolting = true
    inst.pastBeast = inst.fromBeast
    return
  }
  inst.dir = -inst.dir
}
//
// How much farther from a point its way on leads than its way back (px:
// the run's points FLEE_LOOK px each way — round a corner too).
//
function gainFrom(inst, p) {
  const look = FLEE_LOOK * inst.dir
  const on = Surface.sample(inst.run, inst.s + look, inst.lookOn)
  const back = Surface.sample(inst.run, inst.s - look, inst.lookBack)
  return Math.hypot(on.x - p.x, on.y - p.y) - Math.hypot(back.x - p.x, back.y - p.y)
}
//
// How much farther from a fang's flight (from `from` to `to`) its way on
// leads than its way back (px, the run's points FLEE_LOOK px each way); a
// way along the flight either way alike (FLEE_DEADBAND): how much farther
// from `to`.
//
function gainFromLine(inst, from, to) {
  const look = FLEE_LOOK * inst.dir
  const on = Surface.sample(inst.run, inst.s + look, inst.lookOn)
  const back = Surface.sample(inst.run, inst.s - look, inst.lookBack)
  const gain = toSegment(on, from, to) - toSegment(back, from, to)
  return Math.abs(gain) > FLEE_DEADBAND ? gain : gainFrom(inst, to)
}
//
// How far a point lies from the segment between two others.
//
function toSegment(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u)
}
function isNear(inst, p, r) {
  return Boolean(p) && Math.hypot(p.x - inst.pos.x, p.y - inst.pos.y) <= r
}
//
// Which of the two it fears is nearer (either may be none).
//
function nearer(inst, heroPos, beast) {
  if (!heroPos || !beast) return heroPos ?? beast
  return Math.hypot(beast.x - inst.pos.x, beast.y - inst.pos.y) < Math.hypot(heroPos.x - inst.pos.x, heroPos.y - inst.pos.y) ? beast : heroPos
}
//
// How long the hero has stood still (he moved under HERO_STILL px/s);
// moving, he is feared afresh, a little later or sooner each time.
//
function watchHero(inst, heroPos, dt) {
  const last = inst.heroLast
  if (!heroPos || dt <= 0) {
    inst.heroSeen = false
    inst.stillFor = 0
    return
  }
  const still = inst.heroSeen && Math.hypot(heroPos.x - last.x, heroPos.y - last.y) < HERO_STILL * dt
  inst.heroSeen = true
  last.x = heroPos.x
  last.y = heroPos.y
  if (still) {
    inst.stillFor += dt
    return
  }
  inst.stillFor > 0 && (inst.calmAfter = CALM_AFTER + inst.rng() * CALM_AFTER_RANGE)
  inst.stillFor = 0
}
//
// In a pause one leg shifts a little now and then (while all stand).
//
function fidget(inst, dt) {
  inst.idleIn -= dt
  if (inst.idleIn > 0) return
  inst.idleIn = IDLE_STEP + inst.rng() * IDLE_STEP_RANGE
  const leg = inst.legs[Math.floor(inst.rng() * inst.legs.length)]
  if (inst.legs.some(other => other.step)) return
  startStep(leg, (inst.rng() - HALF) * IDLE_JITTER)
}
//
// The body's frame on its run: the hips' line HIP_LIFT over the surface,
// down toward the surface, forward along the run the way it goes;
// mirrored when that frame is left-handed on screen. One that stands as it was placed (`placed`; a leap
// moves it otherwise and forgets it) is left so.
//
function placeBody(inst) {
  const { placed } = inst
  if (placed.run === inst.run && placed.s === inst.s && placed.dir === inst.dir && placed.dip === inst.dip) return
  placed.run = inst.run
  placed.s = inst.s
  placed.dir = inst.dir
  placed.dip = inst.dip
  const at = Surface.sample(inst.run, inst.s, inst.at)
  const span = BODY_SPAN * inst.unit
  const a = Surface.sample(inst.run, inst.s - span, inst.back)
  const b = Surface.sample(inst.run, inst.s + span, inst.ahead)
  let tx = b.x - a.x
  let ty = b.y - a.y
  const chord = Math.hypot(tx, ty)
  tx = chord > 1 ? tx / chord : at.tx
  ty = chord > 1 ? ty / chord : at.ty
  const out = (ty * at.nx - tx * at.ny) >= 0 ? 1 : -1
  const nx = ty * out
  const ny = -tx * out
  const lift = (HIP_LIFT - inst.dip) * inst.unit
  inst.pos.x = at.x + nx * lift
  inst.pos.y = at.y + ny * lift
  inst.d.x = -nx
  inst.d.y = -ny
  inst.f.x = tx * inst.dir
  inst.f.y = ty * inst.dir
  inst.angle = Math.atan2(inst.f.y, inst.f.x) * DEG
  inst.mirror = inst.d.x * -inst.f.y + inst.d.y * inst.f.x < 0
}
//
// A body-frame point (sheet px) in the world.
//
function toWorld(inst, lx, ly, out) {
  const u = inst.unit
  out.x = inst.pos.x + (inst.f.x * lx + inst.d.x * ly) * u
  out.y = inst.pos.y + (inst.f.y * lx + inst.d.y * ly) * u
  return out
}
//
// A world point in the body's frame (sheet px).
//
function toLocal(inst, p, out) {
  const rx = p.x - inst.pos.x
  const ry = p.y - inst.pos.y
  out.x = (rx * inst.f.x + ry * inst.f.y) / inst.unit
  out.y = (rx * inst.d.x + ry * inst.d.y) / inst.unit
  return out
}
//
// Where a leg's foot belongs now: down the body's own down from over its
// rest spot (shifted `ahead` sheet px) onto the surface, a far foot a
// little over it; hanging under the hip where the ray finds nothing.
//
function spotOf(inst, leg, ahead, out) {
  const start = toWorld(inst, leg.restX + ahead, leg.hipY, inst.tmp)
  const hit = Surface.raycast(start.x, start.y, inst.d.x, inst.d.y, (HIP_LIFT - leg.hipY + RAY_PAST) * inst.unit)
  if (!hit) return toWorld(inst, leg.restX + ahead, HIP_LIFT * DANGLE, out)
  const lift = leg.far ? FAR_LIFT * inst.unit : 0
  out.x = hit.x - inst.d.x * lift
  out.y = hit.y - inst.d.y * lift
  return out
}
function plantAt(inst, leg) {
  spotOf(inst, leg, 0, leg.foot)
}
//
// A foot put down anew where it belongs, no step nor push-off of it under
// way.
//
function replant(inst, leg) {
  leg.step = null
  leg.liftU = null
  plantAt(inst, leg)
}
//
// Its legs as it goes: none far out of sight (LEGS_MARGIN).
//
function walkLegs(inst, dt, view) {
  const { pos } = inst
  const wasFar = inst.isFar
  inst.isFar = Boolean(view) && (pos.x < view.left - LEGS_MARGIN || pos.x > view.right + LEGS_MARGIN || pos.y < view.top - LEGS_MARGIN || pos.y > view.bottom + LEGS_MARGIN)
  if (inst.isFar) return
  wasFar && inst.legs.forEach(leg => replant(inst, leg))
  updateLegs(inst, dt)
}
//
// Steps the legs on; once all stand, the tripod whose turn it is (or else
// the other) lifts off if it lags, and the turn passes.
//
function updateLegs(inst, dt) {
  inst.legs.forEach(leg => leg.step && stepOn(inst, leg, dt))
  if (inst.legs.some(leg => leg.step)) return
  const lags = inst.lags
  inst.legs.forEach((leg, i) => (lags[i] = lagOf(inst, leg)))
  const wants = group => inst.legs.some((leg, i) => leg.group === group && lags[i] > STEP_TRIGGER)
  let group = inst.nextGroup
  if (!wants(group)) group = 1 - group
  if (!wants(group)) return
  inst.legs.forEach((leg, i) => leg.group === group && lags[i] > TRIPOD_FOLLOW && startStep(leg, 0))
  inst.nextGroup = 1 - group
}
//
// How far a foot lags its spot (sheet px); a leg stretched past STRETCH of
// its reach counts as lagging all the way once it lags STRETCH_LAG.
//
function lagOf(inst, leg) {
  const u = inst.unit
  const spot = spotOf(inst, leg, 0, inst.tmp)
  const lag = Math.hypot(leg.foot.x - spot.x, leg.foot.y - spot.y) / u
  const hip = toWorld(inst, leg.hipX, leg.hipY, inst.hip)
  const stretch = Math.hypot(leg.foot.x - hip.x, leg.foot.y - hip.y) / u
  return lag > STRETCH_LAG && stretch > leg.reach * STRETCH ? Math.max(lag, STEP_TRIGGER + 1) : lag
}
function startStep(leg, ahead) {
  leg.step = { t: 0, fromX: leg.foot.x, fromY: leg.foot.y, ahead, to: { x: 0, y: 0 } }
}
//
// A step on: toward the leg's spot as it is now (led ahead by the body's
// motion still to come), lifted off the surface on the way.
//
function stepOn(inst, leg, dt) {
  const step = leg.step
  step.t = Math.min(1, step.t + dt / STEP_TIME)
  const lead = inst.speed * STEP_TIME * (1 - step.t) * STEP_LEAD / inst.unit
  const to = spotOf(inst, leg, step.ahead + lead, step.to)
  const lift = Math.sin(step.t * Math.PI) * STEP_LIFT * inst.unit
  leg.foot.x = step.fromX + (to.x - step.fromX) * step.t - inst.d.x * lift
  leg.foot.y = step.fromY + (to.y - step.fromY) * step.t - inst.d.y * lift
  if (step.t < 1) return
  leg.step = null
  inst.landed++
}
//
// Back to front: the far feeler and the far legs (darker), the tail
// (wagging the harder the faster it runs), the neck, the body, the head,
// the near feeler, the near legs — of a bitten one (held) only the piece
// between pieceLo and pieceHi (sheet px from its origin toward the
// head): its head, neck and feelers only with its front end, its tail
// only with its hind end, its body cut to the piece, only the legs
// rooted in it.
//
function drawRunner(inst, parts) {
  const t = inst.k.time() + inst.phase
  const hz = inst.speed > 1 ? FEELER_RUN_HZ : FEELER_HZ
  const lo = inst.pieceLo
  const hi = inst.pieceHi
  const headed = hi === Infinity
  const tailed = lo === -Infinity
  headed && drawFeeler(inst, parts, FEELERS[0], t * hz)
  inst.legs.forEach(leg => leg.far && leg.hipX >= lo && leg.hipX < hi && drawLeg(inst, leg))
  tailed && drawPart(inst, parts.get(TAIL.piece), TAIL.at.x - ORIGIN.x, TAIL.at.y - ORIGIN.y, TAIL.pivot, wagOf(inst), inst.nearColor)
  headed && drawNeck(inst, parts.get(NECK.piece))
  headed && tailed ? drawPart(inst, parts.get('runnerBody'), 0, 0, ORIGIN, -BODY_BEND * inst.bend, inst.nearColor) : drawBodyPiece(inst, parts.get('runnerBody'), lo, hi)
  headed && drawPart(inst, parts.get(HEAD.piece), inst.head.x, inst.head.y, HEAD.pivot, 0, inst.nearColor)
  headed && drawFeeler(inst, parts, FEELERS[1], t * hz)
  inst.legs.forEach(leg => leg.far || leg.hipX < lo || leg.hipX >= hi || drawLeg(inst, leg))
}
function wagOf(inst) {
  return Math.sin(inst.tailPhase * Math.PI * 2) * (TAIL_SWAY + TAIL_RUN_SWAY * runShare(inst)) + TAIL_BEND * inst.bend
}
//
// Turning round: a round body coming about, its head past the viewer, its legs
// standing out to its sides — those farther than its middle under it, the
// others over it.
//
function drawTurning(inst, parts) {
  const { k, round } = inst
  const frame = k.getSprite(SPRITE)?.data?.frames?.[0]
  const cycles = (k.time() + inst.phase) * (inst.speed > 1 ? FEELER_RUN_HZ : FEELER_HZ)
  RoundTurn.setTurn(round, inst.turn)
  inst.legs.forEach(leg => poseLeg(inst, leg))
  drawTurnedLegs(inst, parts, false)
  RoundTurn.drawRound(k, frame, parts.get(TAIL.piece), round, { x: TAIL.at.x - ORIGIN.x, y: TAIL.at.y - ORIGIN.y, pivot: TAIL.pivot, breadth: BROAD.tail, color: inst.nearColor, angle: wagOf(inst) / DEG })
  drawTurnedNeck(inst, parts.get(NECK.piece))
  RoundTurn.drawRound(k, frame, parts.get('runnerBody'), round, { x: 0, y: 0, pivot: ORIGIN, breadth: BROAD.body, color: inst.nearColor })
  drawTurnedLegs(inst, parts, true)
  drawTurnedFeelers(inst, frame, parts, cycles, false)
  RoundTurn.drawRound(k, frame, parts.get(HEAD.piece), round, { x: inst.head.x, y: inst.head.y, pivot: HEAD.pivot, breadth: BROAD.head, color: inst.nearColor })
  drawTurnedFeelers(inst, frame, parts, cycles, true)
}
//
// Its legs before its middle, or those behind it (a pair's near and far leg follow
// one another in its legs).
//
function drawTurnedLegs(inst, parts, before) {
  const { round, legs } = inst
  for (let pair = 0; pair < PAIRS; pair++) {
    const near = legs[pair * 2]
    const far = legs[pair * 2 + 1]
    for (let side = -1; side <= 1; side += 2) {
      if (RoundTurn.depth(round, near.hipX, side * LEG_OUT[0]) > 0 !== before) continue
      const share = RoundTurn.nearness(round, side)
      const joints = RoundTurn.layLeg(round, side, (pair + (side > 0 ? 1 : 0)) % 2, near.joints, far.joints, LEG_OUT, TURN_LIFT, inst.joints)
      const color = RoundTurn.sideColor(inst.sideColor, inst.farColor, inst.nearColor, share)
      layLeg(inst, pair, joints, color, round.c < 0)
    }
  }
}
function drawTurnedFeelers(inst, frame, parts, cycles, before) {
  const { round } = inst
  for (let side = -1; side <= 1; side += 2) {
    if (RoundTurn.depth(round, 0, side) > 0 !== before) continue
    const share = RoundTurn.nearness(round, side)
    const feeler = FEELERS[share > HALF ? 1 : 0]
    RoundTurn.drawRope(inst.k, frame, parts.get(feeler.piece), round, {
      x: inst.head.x + FEELERS[0].at.x + (FEELERS[1].at.x - FEELERS[0].at.x) * share - HEAD.pivot.x,
      y: inst.head.y + feeler.at.y - HEAD.pivot.y,
      z: side * FEELER_OUT.root,
      angle: Math.sin(cycles * Math.PI * 2 + feeler.phase) * FEELER_SWING / DEG,
      outward: side * FEELER_OUT.lean,
      color: RoundTurn.sideColor(inst.sideColor, inst.farColor, inst.nearColor, share)
    })
  }
}
function drawTurnedNeck(inst, part) {
  const from = inst.joints[0]
  const to = inst.joints[1]
  from.x = RoundTurn.project(inst.round, NECK_FROM.x, 0)
  from.y = NECK_FROM.y
  to.x = RoundTurn.project(inst.round, inst.head.x, 0)
  to.y = inst.head.y
  layBone(inst, part, NECK.p, NECK.q, from, to, inst.nearColor, NECK.thick)
}
//
// A bone piece drawn from one joint to the other, as long as they lie apart
// (seen aslant), as thick as ever, its picture mirrored till it is half round.
//
function layBone(inst, part, p, q, from, to, color, thick) {
  const { k } = inst
  const own = Math.hypot(q.x - p.x, q.y - p.y)
  k.pushTransform()
  k.pushTranslate(inst.v.set(from.x, from.y))
  k.pushRotate(Math.atan2(to.y - from.y, to.x - from.x) * DEG)
  k.pushScale(inst.v.set(Math.hypot(to.x - from.x, to.y - from.y) / own, inst.round.c < 0 ? -thick : thick))
  k.pushRotate(-Math.atan2(q.y - p.y, q.x - p.x) * DEG)
  drawPart(inst, part, 0, 0, p, 0, color)
  k.popTransform()
}
//
// A held runner's piece (pieceLo … pieceHi; a whole one's are endless):
// turned and sized about `at`, the point `back` sheet px behind its
// body's middle put there; whole again afterwards.
//
function drawPiece(inst, at, angle, size, back) {
  const k = inst.k
  const parts = atlasFor.get(k)
  if (parts && size > 0) {
    k.pushTransform()
    k.pushTranslate(inst.v.set(at.x, at.y))
    k.pushRotate(angle)
    k.pushScale(inst.v.set(inst.unit * size, inst.unit * size))
    k.pushTranslate(inst.v.set(back, HELD_UP))
    drawRunner(inst, parts)
    k.popTransform()
  }
  inst.kick = 0
  inst.pieceLo = -Infinity
  inst.pieceHi = Infinity
}
//
// A piece of a bitten body: its picture between the cuts, their lines
// torn, the flesh showing along each (cave-torn-piece.js; made once per
// piece).
//
function drawBodyPiece(inst, part, lo, hi) {
  const k = inst.k
  const frame = k.getSprite(SPRITE)?.data?.frames?.[0]
  const x0 = Math.max(-ORIGIN.x, lo)
  const x1 = Math.min(part.w - ORIGIN.x, hi)
  if (!frame || x1 <= x0) return
  const key = x0 * PIECE_KEY + x1
  let piece = inst.pieces.get(key)
  piece || inst.pieces.set(key, (piece = TornPiece.create(k, part, frame.q, ORIGIN, x0, x1, tearAt(lo), tearAt(hi), TEAR_ROWS, FLESH_W)))
  inst.flesh ??= getRGB(k, COLOR.flesh)
  TornPiece.onDraw(piece, frame.tex, inst.nearColor, inst.flesh)
}
//
// A cut's torn line (null where the body simply ends).
//
function tearAt(cut) {
  return BITTEN_TEARS[BITTEN_CUTS.indexOf(cut)] ?? null
}
//
// The neck: its piece NECK.thick times as thick and stretched along its
// own axis to run from inside the body to the head's middle.
//
function drawNeck(inst, part) {
  const nx = inst.head.x - NECK_FROM.x
  const ny = inst.head.y - NECK_FROM.y
  const len = Math.hypot(nx, ny)
  const vx = (NECK.q.x - NECK.p.x) * NECK.thick
  const vy = NECK.q.y - NECK.p.y
  const stretch = Math.sqrt(Math.max(0, len * len - vx * vx)) / Math.abs(vy)
  const turn = Math.atan2(ny, nx) - Math.atan2(vy * stretch, vx)
  drawPart(inst, part, NECK_FROM.x, NECK_FROM.y, NECK.p, turn * DEG, inst.nearColor, NECK.thick, stretch)
}
//
// A feeler on the head, swinging (`cycles`: its swings so far).
//
function drawFeeler(inst, parts, feeler, cycles) {
  const x = inst.head.x + feeler.at.x - HEAD.pivot.x
  const y = inst.head.y + feeler.at.y - HEAD.pivot.y
  const angle = Math.sin(cycles * Math.PI * 2 + feeler.phase) * FEELER_SWING
  drawPart(inst, parts.get(feeler.piece), x, y, feeler.pivot, angle, feeler.far ? inst.farColor : inst.nearColor)
}
//
// A leg as it stands.
//
function drawLeg(inst, leg) {
  layLeg(inst, leg.pair, poseLeg(inst, leg), leg.far ? inst.farColor : inst.nearColor, false, leg.kept)
}
//
// A leg, its thigh, shin and foot one limb that bends (joined-limb.js; `kept`: what is kept of it
// while it stands).
//
function layLeg(inst, pair, joints, color, isMirrored, kept = null) {
  const { k, limb } = inst
  limb.kept = kept
  limb.mirrored = isMirrored
  limb.color = color
  JoinedLimb.onDraw(k, k.getSprite(SPRITE)?.data?.frames?.[0], atlas.legs[pair], joints, limb)
}
//
// A leg's joints in the body's frame (hip, knee, ankle, toe): its toe from its planted
// foot (swung round while it kicks, held; as it begins to turn round, from where it
// stood), its ankle as the foot is painted over it, the knee by IK from the hip.
//
function poseLeg(inst, leg) {
  const kick = inst.kick > 0 ? inst.k.time() * KICK_HZ * Math.PI * 2 + leg.pair * KICK_PHASE + (leg.far ? Math.PI : 0) : 0
  const at = toLocal(inst, leg.foot, inst.tmp)
  const come = inst.turn < 1 ? smooth(Math.min(1, inst.turn / TURN_STAND)) : 1
  const toeX = leg.stoodX + (at.x - leg.stoodX) * come + Math.sin(kick) * KICK_PX * inst.kick
  const toeY = leg.stoodY + (at.y - leg.stoodY) * come + Math.cos(kick) * KICK_PX * KICK_UP * inst.kick
  const foot = FEET[leg.pair]
  const { l1, l2 } = leg
  const upX = (foot.ankle.x - foot.toe.x) * LEG_SCALE
  const upY = (foot.ankle.y - foot.toe.y) * LEG_SCALE
  const ax = toeX + upX - leg.hipX
  const ay = toeY + upY - leg.hipY
  const dist = Math.max(Math.abs(l1 - l2) + KNEE_SLACK, Math.min(l1 + l2 - KNEE_SLACK, Math.sqrt(ax * ax + ay * ay)))
  const base = Math.atan2(ay, ax)
  const bend = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))))
  const kneeA = base - bend
  const kneeB = base + bend
  const side = leg.pair >= PAIRS / 2 ? 1 : -1
  const way = side * Math.cos(kneeA) > side * Math.cos(kneeB) ? kneeA : kneeB
  const [hip, knee, ankle, toe] = leg.joints
  hip.x = leg.hipX
  hip.y = leg.hipY
  knee.x = leg.hipX + Math.cos(way) * l1
  knee.y = leg.hipY + Math.sin(way) * l1
  ankle.x = leg.hipX + Math.cos(base) * dist
  ankle.y = leg.hipY + Math.sin(base) * dist
  toe.x = ankle.x - upX
  toe.y = ankle.y - upY
  return leg.joints
}
//
// One part at a body-frame point, its pivot there, turned (degrees),
// `sx` / `sy` times its sheet width / height; the pivot's anchor made
// once per pivot.
//
function drawPart(inst, part, x, y, pivot, angle, color, sx = 1, sy = sx) {
  const k = inst.k
  let anchor = inst.anchors.get(pivot)
  anchor || inst.anchors.set(pivot, (anchor = k.vec2(pivot.x / part.w * 2 - 1, pivot.y / part.h * 2 - 1)))
  k.drawSprite({
    sprite: SPRITE,
    quad: part.quad,
    width: part.w * sx,
    height: part.h * sy,
    pos: inst.v.set(x, y),
    anchor,
    angle,
    color
  })
}
//
// The atlas of every part, laid out once per page (BAKE_OVER finer than
// drawn at size 1, shaded toward the cave's dark, grained) and loaded
// once per live k; its parts' quads and sheet sizes by piece name.
//
function bake(k) {
  if (atlasFor.has(k)) return
  atlas ??= buildAtlas()
  if (!atlas) return
  k.loadSprite(SPRITE, atlas.canvas, { singular: true, filter: 'linear' })
  atlasFor.set(k, atlas.parts)
}
function buildAtlas() {
  const names = ['runnerBody', HEAD.piece, TAIL.piece, NECK.piece].concat(
    FEELERS.map(feeler => feeler.piece),
    Atlas.pieceNames('runnerThigh'),
    Atlas.pieceNames('runnerShin'),
    Atlas.pieceNames('runnerFoot')
  )
  const scale = SCALE * BAKE_OVER
  const placed = []
  let x = ATLAS_GAP
  let y = ATLAS_GAP
  let shelf = 0
  for (const name of names) {
    const src = Atlas.piece(name)
    if (!src) return null
    const w = Math.ceil(src.width * scale)
    const h = Math.ceil(src.height * scale)
    if (x + w + ATLAS_GAP > ATLAS_W) {
      x = ATLAS_GAP
      y += shelf + ATLAS_GAP
      shelf = 0
    }
    placed.push({ name, src, x, y, w, h })
    x += w + ATLAS_GAP
    shelf = Math.max(shelf, h)
  }
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  canvas.height = y + shelf + ATLAS_GAP
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  placed.forEach(p => ctx.drawImage(p.src, p.x, p.y, p.w, p.h))
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = COLOR.shadeAmount
  ctx.fillStyle = COLOR.shade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  const parts = new Map()
  placed.forEach(p => parts.set(p.name, {
    quad: { x: p.x / canvas.width, y: p.y / canvas.height, w: p.w / canvas.width, h: p.h / canvas.height },
    w: p.src.width,
    h: p.src.height,
    solid: ROUND.has(p.name) ? RoundTurn.profileOf(ctx, p.x, p.y, p.w, p.h) : null,
    rope: FEELERS.some(({ piece }) => piece === p.name) ? ropeOf(ctx, p) : null
  }))
  const pad = SOFT_EDGE / scale
  const legs = THIGHS.map((thigh, pair) => [
    limbPiece(parts, `runnerThigh${pair}`, thigh.p, thigh.q, pad),
    limbPiece(parts, `runnerShin${pair}`, SHINS[pair].p, SHINS[pair].q, pad),
    limbPiece(parts, `runnerFoot${pair}`, FEET[pair].ankle, FEET[pair].toe, pad)
  ])
  return { canvas, parts, legs }
}
function limbPiece(parts, name, p, q, pad) {
  return { quad: parts.get(name).quad, band: JoinedLimb.bandOf(Atlas.piece(name), p, q, pad) }
}
function ropeOf(ctx, { name, src, x, y, w, h }) {
  const { pivot } = FEELERS.find(({ piece }) => piece === name)
  return RoundTurn.ropeOf(ctx, x, y, w, h, pivot.x / src.width, pivot.y / src.height)
}
//
// The level's crawl runs but those round a floating platform (FLOAT_PAD).
//
function levelRuns() {
  const all = Surface.crawlRuns()
  runsFor.has(all) || runsFor.set(all, all.filter(run => !isRoundFloat(run)))
  return runsFor.get(all)
}
function isRoundFloat(run) {
  return Layout.PLATFORMS.some(p => p.kind === Layout.PLATFORM_KIND.FLOAT && run.pts.every(pt => pt.x > p.x1 - FLOAT_PAD && pt.x < p.x2 + FLOAT_PAD && pt.y > p.y - FLOAT_PAD && pt.y < p.y + FLOAT_DEEP))
}
