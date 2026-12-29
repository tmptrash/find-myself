import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import { closeness, creatureColors, paletteColors, addBulbEye, addStalkEdge, addStalkFill, addStalkVein, addThorns, addTuftLeaves, THORN_LAYER, addLeaflets, makePoints, toSegment, dryTone, DRY_MIX, LID_POOL } from '../utils/cave-creature-paint.js'
import { BULB_EYE } from '../utils/cave-bulb-eye.js'
import * as Foot from '../utils/cave-stalk-foot.js'
import * as StalkLeaf from '../utils/cave-stalk-leaf.js'
import * as DryCracks from '../utils/cave-dry-cracks.js'
import * as Brush from '../utils/cave-brush.js'
//
// The stalk-eyes along the corridors under the lake: the forest's
// stalk-eye grown hostile, each drawn `scale` times as big as its art (its
// stalk, leaves and eye, and how far it reaches). A tall rose-red
// contoured stalk with a lit line and an ochre vein up it (STALK_VEIN),
// thick at its foot, out of a ring of broad leaves (cave-stalk-foot.js) — small leaves along it, put away for thorns when
// it means harm (see ARM: the tufts on its bulb's back turn to thick
// spikes then too) — topped by one big eye in a fleshy bulb, open over its whole head, behind
// lids that shut from above as a man's do (addBulbEye; falling asleep it
// rolls its eye up under them before they shut: SLEEP_ROLL). Each
// joint sways a little behind the one below it. It opens its eye as
// things move near it and shuts it as they keep still (see WAKE; a
// sleeper, cfg.sleeps, starts asleep). Its eye watches what it holds, else
// the nearest of the hero, a newt, a woodlouse, the climber and a runner
// within WATCH_REACH of the eye itself, not of its foot (findSight: one
// right over it on the ceiling it looks up at, though the hero stands
// nearer its foot; else it looks about); as that comes
// closer (TENSE_FAR →
// TENSE_NEAR, eased at TENSE_EASE per second) it sways faster and its
// pupil shrinks to a point — and it bows down toward it (see LEAN). Prey
// that comes up to it — the hero, a newt, a woodlouse or a runner, never
// the climber — it lunges at and coils round as a snake does (see COIL): a
// newt or a runner it lets go after a while, a woodlouse (curled up hard)
// it soon flings off, the hero it squeezes to death. An impulse come up its roots
// enrages it (see RAGE). Drawn live in one polygon batch, just behind the
// hero — its loops' near halves and its eye, coiled round its prey, just
// over him.
// Blinded (blind: the slug fallen onto its eye and wrapped round it) it
// lets go what it holds and thrashes THRASH s to shake it off — every
// THRASH_GAP..+RANGE s a shudder THRASH_JOLT times as hard as a twitch and
// a lurch of its stalk to one side or the other (up to THRASH_TOSS rad
// bent at its tip, mostly the other way than the last, eased in at
// THRASH_TOSS_EASE a second), both dying down to THRASH_LAST of that at
// the end — then its eye stays shut for good: it watches, feels and
// seizes nothing any more, its thorns drawn in, its eye (and the tufts on
// its bulb's back, set by where it looks) still, only swaying.
// Gnawed at its roots (setDry: the woodlice shut in the burrow under it,
// cave-eco.js) it withers as far as they have gnawed: every colour of it
// goes DRY_MIX of the way to the dry one at its own lightness (dryTone,
// as a withered thorn shooter's), its stalk droops DRY_DROOP rad more,
// its eye half shut (DRY_LID), and it moves the less and the slower (its
// sway, its twitches, its leaves: as much as is left of its life);
// gnawed through, it is dead — as one blinded, at once: it lets go what
// it holds and watches, feels and seizes nothing any more, its eye shut.
// A firefly that has settled on it (landingAt) it shakes off with a sharp
// jerk of its stalk's top, a shudder and a blink (shake, SHAKE_TOSS); a
// flock of them, harder (SHAKE_TOSS_HARD).
// Withering, it bows and tosses no more: its stalk stays as its throes
// left it, bent aside or not (only drooping on), and once dry, and its
// stalk drawn back from any coil, it stands quite still for good so,
// nothing of it moving (`still`) — but what the hero brushes past sways it
// a little all the same, living or not (brush, cave-brush.js).
//
export const Z_EYE = CFG.visual.zIndex.player - 0.5
const DEG = 180 / Math.PI
const Z_OVER = CFG.visual.zIndex.player + 0.6
const WATCH_REACH = 800
const TENSE_FAR = 600
const TENSE_NEAR = 200
const TENSE_EASE = 2
//
// Stalk: segments, segment length, widths, contour, lit line; at rest it
// leans REST_LEAN rad (toward the exit, where the hero comes from) and
// bows REST_BEND. Sway SWAY rad at
// SWAY_SPEED (faster by TENSE_SWAY_SPEED when tense), each joint
// SWAY_LAG behind the one below. It is drawn as a smooth curve through
// its joints (SMOOTH points a segment), so however it bends — reaching
// out, coiled round prey — it bends round, never at a corner.
//
const SEGMENTS = 9
const SEG_LEN = 28
const W_BASE = 15
const W_TIP = 9
const CONTOUR_PAD = 2.4
const LIGHT_FRAC = 0.35
const REST_LEAN = -0.18
const REST_BEND = 0.3
const SWAY = 0.08
const SWAY_SPEED = 1.1
const TENSE_SWAY_SPEED = 2.4
const SWAY_LAG = 0.55
const SMOOTH = 4
const THORNS = { step: 16, len: 26, tipLen: 16, from: 0.08, to: 0.9 }
//
// Wake. Asleep — its eye shut, its stalk drooping (SPENT_DROOP) — it
// seizes nothing. Things moving within WAKE_R px of its foot (the hero, a
// newt, a woodlouse, the climber, a runner: motionNear, all their paces
// together) open its eye:
// the more movement the faster (WAKE_RATE of the way a second for every
// RUN_PACE px/s of it; under STILL_PACE all told is stillness); awake only
// once it is open all the way. With nothing moving near it it dozes off
// again, DOZE_RATE of the way a second (never while it holds prey). An
// impulse up its roots opens it WAKE_JOLT of the way; a thud near it (a
// woodlouse falling, a step or a landing of the hero's farther off than
// it reaches: thump) THUMP_WAKE of the way for its whole strength, less
// the farther from its foot (none at WAKE_R), and it does not doze for
// STIR_HOLD s after it — the hero keeping still, or stirring little, off
// to its side goes unnoticed. A footfall of prey within WAKE_R px of its
// foot (each step of a newt's) — and the hero's each step or landing
// within its reach (running on the spot too; see stepNear) — wakes it all
// the way at once and puts it on guard for ALARM_HOLD s (alarm): its
// thorns out within ARM_ALARM s with prey anywhere within WAKE_R, and it
// lunges at prey come within its reach after RAGE_AFTER s — the hero does
// not stamp by it long. Touching it (see TOUCH_GAP) rouses it harder.
// A watchful one (cfg.watchful: one that guards a way) never dozes and is
// on guard all the time, and is spent only WATCH_COOL s after it lets go
// (see COOL) — nothing slips by it while it rests.
//
const WAKE_R = 420
const WAKE_RATE = 2.8
const RUN_PACE = 450
const STILL_PACE = 20
const DOZE_RATE = 0.35
const WAKE_JOLT = 0.35
const THUMP_WAKE = 0.45
const STIR_HOLD = 0.5
const ALARM_HOLD = 1.5
const ARM_ALARM = 0.12
//
// Touched (touched: anything brushing by, its body within TOUCH px of its
// stalk — as wide as it is there — or of its eye's bulb; see touches):
// its stalk twitches — a shudder as when enraged (JOLT), anew only after
// TOUCH_GAP s without a touch — and it is wide awake, armed and on guard
// at once, and for STRUCK s after it not spent (a touch rouses it even
// just after a lunge) — and it lunges at once at what touched it
// (touchedBy), whatever else is nearer: nothing gets past under it —
// drawing its stalk back after a lunge it lunges again from there (not at
// what it has just let go: letGo). What touches it while it is busy
// (lunging, holding, letting go) it keeps in mind (pending) and lunges at
// as soon as it has let go — if that is still in its reach and may still
// be caught (cfg.mayTake). What it drops anything for (cfg.dropFor: the
// guarding eye, the hero) it goes for at once, touched by it while busy: it
// lets go of what it holds (or turns from what it lunges at) and lunges.
// What it seizes even while spent (cfg.restless: the hero, for one that
// lets him by only asleep) it lunges at in its rest too: thrown back, he
// does not get by it on his next try — and in its rest it looks for that
// prey alone (findPrey's `spent`): a runner nearer than the hero hid him
// from it, and he ran by.
// What it never misses (cfg.sure: the pit's eye, the hero) its lunge
// follows however fast that goes, and catches wherever it is by then: he
// jumped over it down its mound, out from under one lunge after another.
// What it spares (cfg.spares: the pit's eye, its roots gnawed at — every
// animal, not the hero) it no longer goes for: touched by it, it only
// twitches; holding it, it lets it go; lunging at it, it draws back.
// A gentle one (cfg.gentle) is woken by what moves near it alone: it does
// not feel a touch, nor a footfall — only a blow at least GENTLE_BLOW
// hard (a landing), as a thud off to its side — and it lunges only once
// the prey's own moving has roused it as much as moving wakes it (heed:
// heedNear, the prey's paces alone, rising and dozing off as awake does;
// what else moves by it — a runner — only keeps its eye open): the hero
// creeping by it bit by bit gets past.
//
const TOUCH = 4
const TOUCH_GAP = 0.4
const STRUCK = 1.2
const GENTLE_BLOW = 1
//
// Arm. Calm, its stalk bears small leaves (LEAFLET: `len` px, `w` of that
// wide, times its scale) where its thorns would be; not spent, with prey
// within ARM_R px of its foot (times its scale; RAGE_REACH times as far
// enraged; a sleeper: as far as it wakes, WAKE_R), it draws them in and
// puts out its thorns over ARM_TIME s — no farther than it is awake (a
// sleeper's come out as it wakes), back again over ARM_TIME s once there
// is none (a watchful one keeps them out through its short rest after a
// catch: they never flicker in and out between catches) — and lunges
// only armed; its loops round prey are thorny too. Leaves and thorns
// never show together (they grow at the same spots): over the first
// LEAF_GONE of its arming its leaves draw in, gone under LEAF_LEAST of
// their size (shrunk further, only their contour was left: a dark dot at
// each thorn), over the rest its thorns come out.
//
const LEAFLET = { len: 11, w: 0.62 }
const LEAF_GONE = 0.5
const LEAF_OF_ITS_OWN = 'green'
const LEAF_LEAST = 0.15
const ARM_R = 340
const ARM_TIME = 0.6
//
// It bows toward the hero as he comes near: nothing from LEAN_FAR px off
// its foot, the whole stalk bent LEAN rad his way (its tip turned that
// much) at LEAN_NEAR px, eased at LEAN_EASE per second.
//
const LEAN_FAR = 520
const LEAN_NEAR = 170
const LEAN = 1.15
const LEAN_EASE = 3
//
// Told to stand straight (straighten: the slug falling onto it), it lets
// go what it holds or lunges at, starts no lunge, and its stalk comes up
// straight over its foot — its lean, bend, sway, bow and toss all eased
// out at STRAIGHT_EASE a second — while it is told so (within
// STRAIGHT_HOLD s of the last time), then eases back.
//
const STRAIGHT_EASE = 10
const STRAIGHT_HOLD = 0.1
//
// The coil. Prey (findPrey: the hero, not while he is safe after a
// respawn, a newt out on its floor, a woodlouse going by or a runner on a
// top) within COIL_R px (times its scale;
// RAGE_REACH times as far enraged) of its foot, and no more than
// COIL_BELOW px (times its scale) under it, for COIL_AFTER s on end
// (RAGE_AFTER enraged) it lunges at: its stalk stretched out over LUNGE s
// onto the spot by the prey where its coil would begin — following it
// there as it moves, LUNGE_TRACK px/s at the most — rising off its foot
// RISE of its length over that spot's height and coming onto it from DROP
// of its length off the prey's body there (from over a newt's back, from
// the hero's side low by his legs). The prey still within LUNGE_HIT px (times its scale) of that spot,
// within LUNGE_OUT times its reach of its foot and not under it, is
// caught (onCatch), else missed.
// Caught, the stalk winds round it COILS times over WRAP s along the
// length of its body (shapeOf: a newt along it, the hero up it from his
// legs) — each loop COIL_ROUND as deep as it is wide seen from the side,
// its near half drawn over the prey and its far half behind, its eye on
// its end EYE_OVER of its radius off the prey (shapeOf's eyeUp px higher)
// — and holds it: a newt or a
// runner HOLD..+HOLD_RANGE s, kicking, other prey as long as shapeOf's hold says
// (a woodlouse's ball), the hero SQUEEZE s, squeezed tighter and
// tighter (squeezeOf) — its eye squinting as it squeezes either
// (SQUINT_FROM of the way at once, all of it at the end; eased at
// SQUINT_EASE per s, its pupil kept in the slit); then lets it go
// (onLetGo: the newt runs, the woodlouse is flung, the runner bolts, the
// hero breaks) — which end of the prey's body its coil begins at and on
// which side of it are fixed as it catches it (a body squirming in its
// coil, or lying right at its foot, never turns them round: no loop
// jumps round it), and its eye on their end glides after the body it
// holds (HOLD_EYE_EASE a second) rather than shaking with it,
// unwinds over UNWIND s and draws back up over RETRACT s. Then it
// is spent for COOL s (after a miss too): it seizes nothing, its eye half
// shut (SPENT_LID), its stalk drooping SPENT_DROOP rad (eased at
// SPENT_EASE per s). Its loops are laid TURN_PTS points a turn; its stalk
// is as wide at their start as COIL_W of its foot (its tip eased there and
// back at TIP_EASE per s).
//
const COIL_R = 200
const COIL_BELOW = 30
const COIL_AFTER = 0.15
const LUNGE = 0.22
const LUNGE_TRACK = 900
const LUNGE_OUT = 1.35
const LUNGE_HIT = 60
const RISE = 0.2
const DROP = 0.3
const COILS = 3
const COIL_ROUND = 0.35
const EYE_OVER = 0.6
const WRAP = 0.45
const HOLD = 2.5
const HOLD_RANGE = 1.5
const SQUEEZE = 1.5
const UNWIND = 0.4
const RETRACT = 0.5
const COOL = 8
const WATCH_COOL = 2
const SPENT_LID = 0.55
const SPENT_DROOP = 0.5
const SPENT_EASE = 2
const SQUINT_FROM = 0.6
const SQUINT_EASE = 10
const TURN_PTS = 16
const COIL_TOWARD = 0.5
const COIL_W = 0.55
const TIP_EASE = 8
const HOLD_EYE_EASE = 5
const STAGE = { NONE: 0, LUNGE: 1, WRAP: 2, HOLD: 3, UNWIND: 4, RETRACT: 5 }
const TURN = Math.PI * 2
//
// Enraged (an impulse has come up its roots: enrage): the impulse first
// runs on up the stalk (SURGE s, a glow SURGE_R of the eye's radius round,
// its core SURGE_CORE of that), then it flinches — a shudder of JOLT rad
// at JOLT_HZ rad/s, dying away at JOLT_FADE per s — and is furious for
// RAGE s (eased in and out at RAGE_EASE per s): tense whatever the hero's
// distance, its eye swollen RAGE_BULGE bigger, bowing at him from
// RAGE_REACH times as far off, and lunging at prey within RAGE_REACH times
// its reach after RAGE_AFTER s by it.
//
const SURGE = 0.35
const SURGE_R = 0.55
const SURGE_CORE = 0.45
const JOLT = 0.14
const JOLT_HZ = 19
const JOLT_FADE = 1.6
const RAGE = 7
const RAGE_EASE = 4
const RAGE_BULGE = 0.18
const RAGE_REACH = 1.3
const RAGE_AFTER = 0.1
//
// The eye: radius, contour, pupil share (relaxed → tense), how far the
// pupil moves off centre (and, as it falls asleep, how far of that up it
// rolls: SLEEP_ROLL — all of it once its lids are ROLL_BY of the way
// shut, the pupil gone up before they cover it; waking, it comes down as
// they open), wander clock, look easing, blink clock.
//
const EYE_R = 26
const EYE_CONTOUR = 1.8
const PUPIL_RELAXED = 0.3
const PUPIL_TENSE = 0.18
const LOOK_FRAC = 0.42
const SLEEP_ROLL = 1
const ROLL_BY = 0.3
const WANDER_MIN = 1.5
const WANDER_RANGE = 3
const LOOK_EASE = 6
const BLINK_MIN = 5
const BLINK_RANGE = 8
const BLINK_SEC = 0.26
const SEED = 4251
//
// Up its stalk: an ochre vein (STALK_VEIN: `w` px wide, wandering `wave`
// of the stalk's half width off its middle, `apart` rad a joint —
// VEIN_ON_SMOOTH: the same a point of its smooth line).
//
const STALK_VEIN = { w: 1.1, wave: 0.45, apart: 1.7 }
const VEIN_ON_SMOOTH = { ...STALK_VEIN, apart: STALK_VEIN.apart / SMOOTH }
const CULL_PAD = 80
//
// Never under the soil (cfg.groundAt: its floor's top): prey lying all
// under that top (more than BURY_SLACK px: gone down a burrow) it neither
// lunges at nor holds on to, and no part of it — its stalk, its loops —
// ever goes more than BURY_SLACK px under it, nor its eye's middle under
// its radius over it.
//
const BURY_SLACK = 4
const THRASH = 6
const THRASH_GAP = 0.22
const THRASH_GAP_RANGE = 0.2
const THRASH_JOLT = 3.6
const THRASH_LAST = 0.35
const THRASH_TOSS = 0.55
const THRASH_TOSS_LEAST = 0.4
const THRASH_TOSS_SWAP = 0.75
const THRASH_TOSS_EASE = 12
//
// A piece bitten off its roots (rootBitten) jerks it at that very bite as
// one lurch of the blinded one's thrashing at full strength; its stalk
// held aside so BITTEN_HOLD s, then eased straight till the next bite.
//
const BITTEN_HOLD = 0.3
//
// Dying (convulse: its roots all but gnawed through), it is in its
// throes: its stalk flung from side to side — THROES_TOSS rad at the tip
// (THROES_TOSS_LEAST of that at the least), the other way every
// THROES_GAP..+RANGE s, eased THROES_EASE fast, shuddering anew at each —
// and its pupil darts about: to a new spot out by its eye's rim every
// THROES_LOOK..+RANGE s (THROES_LOOK_EASE fast), now wide, now a pinpoint;
// and its lid jerks — slammed shut, flung open, shut again, every
// THROES_LID..+RANGE s (THROES_LID_EASE fast), each time as much as
// THROES_LID_AJAR short of quite shut or quite open. It sees nothing then: it turns to none, lunges at none and lets go of
// what it holds — nor ever again once it has begun to wither (its throes
// over, it dries: a drying eye takes nothing).
//
const THROES_TOSS = 0.8
const THROES_TOSS_LEAST = 0.45
const THROES_GAP = 0.09
const THROES_GAP_RANGE = 0.13
const THROES_EASE = 22
const THROES_LOOK = 0.05
const THROES_LOOK_RANGE = 0.09
const THROES_LOOK_EASE = 30
const THROES_LOOK_OUT = 0.6
const THROES_LID = 0.06
const THROES_LID_RANGE = 0.18
const THROES_LID_EASE = 35
const THROES_LID_AJAR = 0.3
const DRY_DROOP = 0.7
//
// Torn out and thrown (carry), its stalk goes limp till it lies along the ground: LIE_FROM rad off its
// line at the foot, bent back by LIE_BEND rad to its eye.
//
const LIE_FROM = -0.3
const LIE_BEND = 0.42
const DRY_LID = 0.5
//
// Shaking something off (shake: a firefly that has settled on it): its
// stalk's top flung SHAKE_TOSS rad to one side (the whole stalk bent so at
// its tip) and back after SHAKE_HOLD s, eased at SHAKE_EASE per s — a quick
// jerk, not a lurch — with a shudder and a blink; to shake off a whole
// flock it tosses SHAKE_TOSS_HARD rad and holds SHAKE_HOLD_HARD s.
//
const SHAKE_TOSS = 0.4
const SHAKE_HOLD = 0.08
const SHAKE_TOSS_HARD = 0.75
const SHAKE_HOLD_HARD = 0.14
const SHAKE_EASE = 45
//
// Where something may sit on it (landingAt): on its bulb PERCH_IN of its
// radius out from its middle, or on its stalk's edge, a little in.
//
const SIT_IN = 0.85
const SIT_EDGE = 0.9
const SIT_FROM = 0.3
const NOBODY = []
//
// The cracks of its withering (DryCracks; each part laid out once, from the
// eye's own seed plus an offset of the part's own): its stalk's (a strip: its
// length over its half width at its mean), its bulb's, its eyeball's.
//
const STALK_CRACKS = { ...DryCracks.STALK_PLAN, aspect: SEGMENTS * SEG_LEN * 4 / (W_BASE + W_TIP) }
const CRACK_SEED_STALK = 1
const CRACK_SEED_BULB = 2
const CRACK_SEED_BALL = 3
//
// Dead and still, it is a perch for the grasshoppers (perchOf): up its
// stalk's one side PERCH_PAD px off its edge, over its bulb's contour
// (PERCH_ARC points round it) and down the other side — their feet on
// its very edge.
//
const PERCH_PAD = 0
const PERCH_ARC = 12
const HALF = 0.5

/**
 * Creates a stalk-eye standing on the ground at a point.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Foot X (world)
 * @param {number} cfg.y - Foot Y (ground line)
 * @param {number} [cfg.scale=1] - How big it is drawn (and how far it reaches)
 * @param {number} [cfg.seed] - Its own sway and vein (else all alike)
 * @param {boolean} [cfg.sleeps=false] - It starts asleep (see WAKE)
 * @param {boolean} [cfg.gentle=false] - Only what moves near it wakes it (see GENTLE_BLOW)
 * @param {boolean} [cfg.watchful=false] - Never dozes, always on guard, spent only briefly (see WATCH_COOL): it guards a way
 * @param {(x: number, y: number, r: number) => number} [cfg.heedNear] - How much prey moves within r px of a point (px/s; a gentle one's heed)
 * @param {(x: number, y: number, r: number) => number} cfg.motionNear - How much moves within r px of a point (px/s, all paces together)
 * @param {(x: number, y: number, r: number, out: {x: number, y: number}) => boolean} cfg.findSight - The nearest thing it watches within r px of a point (its eye; written to out); false: none
 * @param {(x: number, y: number, r: number, spent: boolean) => *} cfg.findPrey - Prey within r px of a point (null: none); spent: only such as it seizes even while spent (see cfg.restless)
 * @param {(prey: *, out: Object) => boolean} cfg.shapeOf - The prey's body as the coil lies round it, written to out: its middle (x, y), the way along it (ax, ay: a unit way), how far along it either way the coil goes (half), its radius there (r) — pinched in by `pinch` of it at the middle, less away from it (a bell `spread` px wide) — or, for a body not straight nor even (a newt), `bodyAt(of, along, out)` giving its middle and radius (x, y, r) `along` px from its middle; whether it is squeezed to death (kills); how long it is held (hold, s; 0: HOLD..+RANGE); how much higher its eye sits over it (eyeUp px: over a small body its eye would hide it); false once it is gone
 * @param {(prey: *) => boolean} [cfg.mayTake] - Whether prey may still be caught now (one that touched it while it was busy, now that it is free)
 * @param {(prey: *) => boolean} [cfg.dropFor] - Whether it drops what it is busy with for prey touching it (see the header)
 * @param {(prey: *) => boolean} [cfg.spares] - Whether it lets prey be now (see the header)
 * @param {(prey: *) => boolean} [cfg.restless] - Whether it seizes prey even while spent (see the header)
 * @param {(prey: *) => boolean} [cfg.sure] - Whether its lunge never misses that prey (see the header)
 * @param {(prey: *) => void} cfg.onCatch - It has caught the prey
 * @param {(prey: *) => void} cfg.onLetGo - It lets the prey go (the hero: he is dead)
 * @param {(strength: number) => void} [cfg.onThrash] - Blinded, it tosses its head (as hard as `strength`, 0 … 1)
 * @param {(x: number) => number|null} [cfg.groundAt] - Its floor's top at a world X (null: none there; see BURY_SLACK)
 * @param {Object<string, string>} [cfg.palette] - Colours of its own over creature's (CAVE_CFG.redEye)
 * @param {string} [cfg.leaf] - Its leaves' colours (a key of CAVE_CFG.stalkLeaf)
 * @param {string} [cfg.dryLeaf] - The colours they wither into (a key of the same; none: the dry tone over them)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {boolean} [cfg.drawn=true] - It draws itself on its own layers (false: the caller draws it, draw — a backdrop drawn in a world of its own)
 * @returns {Object} Stalk-eye inst
 */
export function create(cfg) {
  const { k, x, y } = cfg
  const scale = cfg.scale ?? 1
  const rng = createSeededRandom(cfg.seed ?? SEED)
  const inst = {
    k,
    x,
    y,
    segLen: SEG_LEN * scale,
    wBase: widthAt(scale),
    wTip: W_TIP * scale,
    thornLen: THORNS.len * scale,
    thornTip: THORNS.tipLen * scale,
    coilR: COIL_R * scale,
    armR: cfg.sleeps ? WAKE_R : ARM_R * scale,
    awake: cfg.sleeps ? 0 : 1,
    roll: cfg.sleeps ? 1 : 0,
    stirFor: 0,
    alarmFor: 0,
    touchFor: 0,
    struckFor: 0,
    gentle: Boolean(cfg.gentle),
    watchful: Boolean(cfg.watchful),
    heedNear: cfg.heedNear ?? null,
    heed: 0,
    arm: 0,
    leaflets: { ...THORNS, step: THORNS.step * scale, len: LEAFLET.len * scale, w: LEAFLET.w },
    foot: Foot.create(x, y, scale, cfg.groundAt ?? null),
    leaves: StalkLeaf.create(k, cfg.leaf ?? LEAF_OF_ITS_OWN, cfg.dryLeaf),
    coilBelow: COIL_BELOW * scale,
    lungeHit: LUNGE_HIT * scale,
    motionNear: cfg.motionNear,
    findSight: cfg.findSight,
    sight: { x: 0, y: 0 },
    findPrey: cfg.findPrey,
    shapeOf: cfg.shapeOf,
    mayTake: cfg.mayTake ?? takesAny,
    dropFor: cfg.dropFor ?? null,
    spares: cfg.spares ?? null,
    restless: cfg.restless ?? null,
    sure: cfg.sure ?? null,
    pending: null,
    letGo: null,
    onCatch: cfg.onCatch,
    onLetGo: cfg.onLetGo,
    onThrash: cfg.onThrash ?? null,
    groundAt: cfg.groundAt ?? null,
    getView: cfg.getView,
    tension: 0,
    bow: 0,
    straight: 0,
    straightFor: 0,
    nearFor: 0,
    restFor: 0,
    spent: 0,
    coil: { stage: STAGE.NONE, t: 0, prey: null, holdFor: 0, aim: { x: 0, y: 0 }, at: { x: 0, y: 0 }, fixed: false, away: 1, up: 1, eyeAt: { x: 0, y: 0 }, shape: { x: 0, y: 0, ax: 1, ay: 0, half: 0, r: 0, pinch: 0, spread: 1, of: null, bodyAt: null, kills: false, hold: 0, eyeUp: 0, below: 0 }, body: { x: 0, y: 0, r: 0 }, nx: 0, ny: -1 },
    reach: makePoints(SEGMENTS),
    touchBox: { x1: 0, y1: 0, x2: 0, y2: 0 },
    from: makePoints(SEGMENTS),
    loops: makePoints(COILS * TURN_PTS + 1),
    front: new Uint8Array(COILS * TURN_PTS + 2),
    loopCount: 0,
    run: [],
    tipW: W_TIP * scale,
    surge: -1,
    rage: 0,
    fury: 0,
    jolt: 0,
    joltT: 0,
    eyeR: EYE_R * scale,
    surgeColor: getRGB(k, CAVE_CFG.creature.rootPulse),
    surgeCore: getRGB(k, CAVE_CFG.creature.rootPulseCore),
    thorns: { ...THORNS, step: THORNS.step * scale, len: THORNS.len * scale, tipLen: THORNS.tipLen * scale },
    time: rng() * Math.PI * 2,
    seed: cfg.seed ?? SEED,
    pts: makePoints(SEGMENTS),
    smooth: makePoints(SEGMENTS * SMOOTH),
    veinPts: makePoints(SEGMENTS * SMOOTH),
    eye: { x: 0, y: 0, r: EYE_R * scale, lookX: 0, lookY: 0, pupilR: 0, close: 0, squint: 0, arm: 0, lit: { x: 0, y: 0, r: 0 }, way: -Math.PI / 2, rim: { pool: makePoints(LID_POOL), run: [] } },
    wanderAt: 0,
    wanderX: 0,
    wanderY: 0,
    blinkWait: BLINK_MIN + rng() * BLINK_RANGE,
    blinkT: -1,
    batch: PolyBatch.create(),
    colors: cfg.palette ? paletteColors(k, cfg.palette) : creatureColors(k),
    paint: null,
    dry: 0,
    cracks: null,
    still: false,
    brush: Brush.create((cfg.seed ?? SEED) + Math.round(x), SEG_LEN * scale * SEGMENTS),
    dryTo: getRGB(k, CAVE_CFG.creature.dry),
    blind: false,
    thrash: 0,
    thrashIn: 0,
    throes: false,
    throesIn: 0,
    throesLid: 0,
    throesLidTo: 0,
    throesLidIn: 0,
    lurchFor: 0,
    dartIn: 0,
    toss: 0,
    tossTo: 0,
    flick: 0,
    flickTo: 0,
    flickFor: 0,
    hidden: false,
    torn: null,
    layer: null
  }
  inst.paint = inst.colors
  cfg.drawn === false || addLayers(inst)
  return inst
}

/**
 * How wide a stalk-eye's stalk is at its foot.
 * @param {number} scale - Its size (1: as painted)
 * @returns {number} World px
 */
export function widthAt(scale) {
  return W_BASE * scale
}

/**
 * Draws one made with `drawn: false` where its caller draws (in its
 * world's place): its plant, then what of it lies over prey.
 * @param {Object} inst - Stalk-eye inst
 */
export function draw(inst) {
  onDraw(inst)
  onDrawOver(inst)
}

/**
 * The hero brushing past: its stalk and the leaves at its foot give and
 * swing back (cave-brush.js) — a dead one's too. Coiled or reaching out, it
 * feels none of it. Call once per frame, before onUpdate.
 * @param {Object} inst - Stalk-eye inst
 * @param {Array<Object>} bodies - The hero's body and the newts' (Brush.follow)
 * @param {number} dt - Frame time (s)
 */
export function brush(inst, bodies, dt) {
  if (inst.hidden) return
  const moved = Brush.onUpdate(inst.brush, inst.reach, inst.wBase * HALF, inst.coil.stage === STAGE.NONE ? bodies : NOBODY, dt)
  moved && inst.still && poseStill(inst)
}

/**
 * Sways the stalk and turns the eye (nothing once it is dead and still).
 * Call once per frame.
 * @param {Object} inst - Stalk-eye inst
 * @param {number} dt - Time since it was last run on (s)
 */
export function onUpdate(inst, dt) {
  if (inst.still) return
  inst.throes ? throesOn(inst, dt) : thrashOn(inst, dt)
  flickOn(inst, dt)
  const seen = !inst.blind && !inst.throes && inst.findSight(inst.eye.x, inst.eye.y, WATCH_REACH, inst.sight)
  const dist = seen ? Math.hypot(inst.sight.x - inst.x, inst.sight.y - inst.y) : Infinity
  updateRage(inst, dt)
  inst.touchFor = Math.max(0, inst.touchFor - dt)
  inst.struckFor = Math.max(0, inst.struckFor - dt)
  wake(inst, dt)
  inst.restFor = Math.max(0, inst.restFor - dt)
  inst.spent += ((inst.restFor > 0 ? 1 : 0) - inst.spent) * Math.min(1, dt * SPENT_EASE)
  armUp(inst, dt)
  const calm = Math.max(inst.fury, closeness(TENSE_FAR, TENSE_NEAR, dist)) * (1 - inst.spent) * inst.awake
  inst.tension += (calm - inst.tension) * Math.min(1, dt * TENSE_EASE)
  inst.time += dt * (1 + (TENSE_SWAY_SPEED - 1) * inst.tension) * (1 - inst.dry)
  watchPrey(inst, dt)
  leanToward(inst, seen ? inst.sight : null, dist, dt)
  standStraight(inst, dt)
  poseStalk(inst)
  runCoil(inst, dt)
  keepOverGround(inst)
  inst.tipW += ((inst.coil.stage === STAGE.NONE ? inst.wTip : inst.wBase * COIL_W) - inst.tipW) * Math.min(1, dt * TIP_EASE)
  Foot.sway(inst.foot, inst.time, 1 - inst.dry, inst.brush.angle)
  squint(inst, dt)
  aimEye(inst, seen, dt)
  tickBlink(inst, dt)
  inst.still = inst.dry >= 1 && inst.coil.stage === STAGE.NONE
}

/**
 * Its death throes on or off (see THROES_TOSS): told every frame whether
 * it is dying. Beginning them, it lets go of what it holds.
 * @param {Object} inst - Stalk-eye inst
 * @param {boolean} on - It is dying
 */
export function convulse(inst, on) {
  if (on === inst.throes || inst.still) return
  inst.throes = on
  inst.pending = null
  inst.tossTo = 0
  inst.throesLid = inst.eye.close
  inst.throesLidTo = inst.eye.close
  inst.throesLidIn = 0
  const coil = inst.coil.stage
  if (!on) return
  if (coil === STAGE.WRAP || coil === STAGE.HOLD) letGo(inst)
  else coil === STAGE.LUNGE && startRetract(inst)
}

/**
 * Stands it straight now (see STRAIGHT_EASE): the slug falls onto it.
 * Told every frame it should stay so.
 * @param {Object} inst - Stalk-eye inst
 */
export function straighten(inst) {
  inst.straightFor = STRAIGHT_HOLD
  inst.pending = null
  const coil = inst.coil.stage
  if (coil === STAGE.WRAP || coil === STAGE.HOLD) letGo(inst)
  else coil === STAGE.LUNGE && startRetract(inst)
}

/**
 * The slug has fallen onto its eye and wraps round it: it lets go what
 * it holds, thrashes, and is blind for good (see THRASH).
 * @param {Object} inst - Stalk-eye inst
 * @param {boolean} [atOnce=false] - Blind already (kept from before): no thrashing
 */
export function blind(inst, atOnce = false) {
  if (inst.blind) return
  inst.blind = true
  inst.pending = null
  const coil = inst.coil.stage
  if (coil === STAGE.WRAP || coil === STAGE.HOLD) letGo(inst)
  else coil === STAGE.LUNGE && startRetract(inst)
  inst.thrash = atOnce ? 0 : THRASH
  inst.thrashIn = 0
}

/**
 * Whether something may sit on it now: alive and about, nothing held or
 * lunged at, not in its throes nor withering (a firefly settles on such an
 * eye alone).
 * @param {Object} inst - Stalk-eye inst
 * @returns {boolean}
 */
export function canHost(inst) {
  return !inst.hidden && !inst.blind && !inst.throes && !inst.still && inst.dry <= 0 && inst.coil.stage === STAGE.NONE
}

/**
 * Where a spot on it is now (written to `out`): on its bulb (spot.bulb, at
 * the angle spot.a round it) or on its stalk's edge (spot.u along it from
 * its foot, on its spot.side). It moves with it as it sways.
 * @param {Object} inst - Stalk-eye inst
 * @param {{bulb: boolean, a: number, u: number, side: number}} spot - The spot
 * @param {{x: number, y: number, nx: number, ny: number}} out - Written: the point, and the way out of it there
 * @returns {boolean} False when it may not be sat on now (see canHost)
 */
export function landingAt(inst, spot, out) {
  if (!canHost(inst)) return false
  if (spot.bulb) {
    const r = bulbR(inst) * SIT_IN
    out.nx = Math.cos(spot.a)
    out.ny = Math.sin(spot.a)
    out.x = inst.eye.x + out.nx * r
    out.y = inst.eye.y + out.ny * r
    return true
  }
  const at = spot.u * SEGMENTS
  const i = Math.min(SEGMENTS - 1, Math.floor(at))
  const a = inst.pts[i]
  const b = inst.pts[i + 1]
  const f = at - i
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const half = (inst.wBase + (inst.tipW - inst.wBase) * spot.u) * HALF * SIT_EDGE
  out.nx = -(b.y - a.y) / len * spot.side
  out.ny = (b.x - a.x) / len * spot.side
  out.x = a.x + (b.x - a.x) * f + out.nx * half
  out.y = a.y + (b.y - a.y) * f + out.ny * half
  return true
}

/**
 * The spot on it (its bulb, or its stalk over its leaves: SIT_FROM of it
 * up) nearest a point, written to `spot` (see landingAt).
 * @param {Object} inst - Stalk-eye inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{bulb: boolean, a: number, u: number, side: number}} spot - Written
 * @returns {number} How far off the point is from it (px, under 0: inside; Infinity: it may not be sat on now)
 */
export function nearestSpot(inst, x, y, spot) {
  if (!canHost(inst)) return Infinity
  let near = Math.hypot(x - inst.eye.x, y - inst.eye.y) - bulbR(inst) * SIT_IN
  spot.bulb = true
  spot.a = Math.atan2(y - inst.eye.y, x - inst.eye.x)
  for (let i = Math.ceil(SEGMENTS * SIT_FROM); i < SEGMENTS; i++) {
    const a = inst.pts[i]
    const ex = inst.pts[i + 1].x - a.x
    const ey = inst.pts[i + 1].y - a.y
    const f = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)))
    const u = (i + f) / SEGMENTS
    const half = (inst.wBase + (inst.tipW - inst.wBase) * u) * HALF * SIT_EDGE
    const off = Math.hypot(x - a.x - ex * f, y - a.y - ey * f) - half
    if (off >= near) continue
    near = off
    spot.bulb = false
    spot.u = u
    spot.side = (y - a.y) * ex - (x - a.x) * ey < 0 ? -1 : 1
  }
  return near
}

/**
 * It shakes something off (a firefly on it): a quick jerk of its stalk's
 * top to one side and back, a shudder and a blink (see SHAKE_TOSS).
 * @param {Object} inst - Stalk-eye inst
 * @param {boolean} [hard=false] - A flock to shake off: a harder jerk (see SHAKE_TOSS_HARD)
 * @returns {boolean} False when it could not (see canHost)
 */
export function shake(inst, hard = false) {
  if (!canHost(inst)) return false
  inst.flickTo = (Math.random() < HALF ? -1 : 1) * (hard ? SHAKE_TOSS_HARD : SHAKE_TOSS)
  inst.flickFor = hard ? SHAKE_HOLD_HARD : SHAKE_HOLD
  twitch(inst)
  inst.blinkT = 0
  return true
}

/**
 * Whether it is blind (see blind) — or dead, gnawed through.
 * @param {Object} inst - Stalk-eye inst
 * @returns {boolean}
 */
export function isBlind(inst) {
  return inst.blind
}

/**
 * Withers it as far as its roots are gnawed through (never back): its
 * colours, its droop, its lids (see DRY_DROOP); all the way, it is dead.
 * @param {Object} inst - Stalk-eye inst
 * @param {number} share - How far gnawed through (0 … 1)
 */
export function setDry(inst, share) {
  if (share <= inst.dry) return
  inst.dry = Math.min(1, share)
  inst.paint === inst.colors && (inst.paint = Object.fromEntries(Object.entries(inst.colors).map(([key, c]) => [key, inst.k.rgb(c.r, c.g, c.b)])))
  for (const key in inst.colors) dryTone(inst.colors[key], inst.dryTo, DRY_MIX * inst.dry, inst.paint[key])
  StalkLeaf.setDry(inst.leaves, inst.dryTo, DRY_MIX * inst.dry, inst.dry)
  inst.dry >= 1 && blind(inst, true)
  inst.cracks ??= layCracks(inst)
  inst.eye.cracks = inst.cracks
  inst.eye.dry = inst.dry
}

/**
 * Torn out of the ground: it lets go what it holds and is blind for good;
 * from now on it is wherever it is carried.
 * @param {Object} inst - Stalk-eye inst
 */
export function uproot(inst) {
  blind(inst)
  inst.torn = { x: 0, y: 0, turn: 0, lies: 0 }
}

/**
 * Where it is carried, torn out (see uproot).
 * @param {Object} inst - Stalk-eye inst
 * @param {number} x - Px its foot is off the place it stood at, across
 * @param {number} y - And down
 * @param {number} turn - How far it is turned about its foot (rad)
 * @param {number} [lies=0] - How far it has gone limp (0 … 1: it lies along the ground)
 */
export function carry(inst, x, y, turn, lies = 0) {
  inst.torn.x = x
  inst.torn.y = y
  inst.torn.turn = turn
  inst.torn.lies = lies
}

/**
 * Has it drawn at another place among the cave's layers (it lies in the grass, torn out).
 * @param {Object} inst - Stalk-eye inst
 * @param {number} z - Z of its plant
 */
export function layAt(inst, z) {
  inst.layer && (inst.layer.z = z)
}

/**
 * Goes over to its foot's place, torn out: what is drawn then, till
 * k.popTransform, has the foot at its origin.
 * @param {Object} inst - Stalk-eye inst
 */
export function pushFoot(inst) {
  const { k, torn } = inst
  k.pushTransform()
  k.pushTranslate(k.vec2(inst.x + torn.x, inst.y + torn.y))
  k.pushRotate(torn.turn * DEG)
}

/**
 * What a grasshopper may land on and walk once it stands dead and still
 * (see PERCH_PAD): points round its stalk and bulb with their outward
 * normals (world) — null while it lives or moves.
 * @param {Object} inst - Stalk-eye inst
 * @returns {Array<{x: number, y: number, nx: number, ny: number}>|null}
 */
export function perchOf(inst) {
  if (!inst.still || inst.torn) return null
  const pts = inst.pts
  const eye = inst.eye
  const r = bulbR(inst) + PERCH_PAD
  const left = []
  const right = []
  for (let i = 0; i <= SEGMENTS; i++) {
    if (Math.hypot(pts[i].x - eye.x, pts[i].y - eye.y) <= r) break
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(SEGMENTS, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / len
    const ny = (b.x - a.x) / len
    const half = (inst.wBase + (inst.tipW - inst.wBase) * i / SEGMENTS) * HALF + PERCH_PAD
    left.push({ x: pts[i].x + nx * half, y: pts[i].y + ny * half, nx, ny })
    right.push({ x: pts[i].x - nx * half, y: pts[i].y - ny * half, nx: -nx, ny: -ny })
  }
  const up = Math.atan2(pts[SEGMENTS].y - pts[SEGMENTS - 1].y, pts[SEGMENTS].x - pts[SEGMENTS - 1].x)
  const arc = Array.from({ length: PERCH_ARC + 1 }, (_, k) => perchArc(eye, r, up + Math.PI * HALF - Math.PI * k / PERCH_ARC))
  return [...left, ...arc, ...right.reverse()]
}

/**
 * Its eye's bulb as it is now: its middle, its radius (with its contour)
 * and the way its stalk runs into it (rad, as last drawn; written to out).
 * @param {Object} inst - Stalk-eye inst
 * @param {{x: number, y: number, r: number, way: number}} out - Written
 * @returns {{x: number, y: number, r: number, way: number}} out
 */
export function bulbOf(inst, out) {
  out.x = inst.eye.x
  out.y = inst.eye.y
  out.r = bulbR(inst)
  out.way = inst.eye.way
  return out
}

/**
 * How hard it squeezes what it holds now: 0 … 1 over the time it holds
 * it (0: holding nothing).
 * @param {Object} inst - Stalk-eye inst
 * @returns {number}
 */
export function squeezeOf(inst) {
  const coil = inst.coil
  return coil.stage === STAGE.HOLD ? ease(coil.t / coil.holdFor) : 0
}

/**
 * How long it holds what it has just caught: winding round it and
 * holding it (s).
 * @param {Object} inst - Stalk-eye inst
 * @returns {number}
 */
export function holdTime(inst) {
  return WRAP + inst.coil.holdFor
}

/**
 * Where its coil lies on the outline of the prey it holds (over it and
 * under it in turn, the loops' far and near sides): px along the prey's
 * body from its middle, along its way as shapeOf gives it (written to
 * `out`).
 * @param {Object} inst - Stalk-eye inst
 * @param {number[]} out - Written
 * @returns {number[]} out
 */
export function contactsOf(inst, out) {
  const shape = inst.coil.shape
  const away = awayOf(inst)
  out.length = 0
  for (let m = 0; m <= COILS * 2; m++) out.push(away * (-shape.half + shape.half * m / COILS))
  return out
}

/**
 * How far from its foot it catches prey at the most (enraged, at the end
 * of a lunge): what a newt it lets go runs out of.
 * @param {Object} inst - Stalk-eye inst
 * @returns {number} px
 */
export function catchReach(inst) {
  return inst.coilR * RAGE_REACH * LUNGE_OUT
}

/**
 * Prey has stepped at a point (a foot of a newt's has come down; the
 * hero has touched it): within WAKE_R px of its foot it wakes all the way
 * at once and is on guard a while (see ALARM_HOLD).
 * @param {Object} inst - Stalk-eye inst
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function alarm(inst, x, y) {
  if (Math.hypot(x - inst.x, y - inst.y) > WAKE_R) return
  inst.awake = 1
  inst.stirFor = STIR_HOLD
  inst.alarmFor = ALARM_HOLD
}

/**
 * The hero has stepped or landed at a point: within its reach it is on
 * guard at once (alarm), farther off only a thud (thump, `power`).
 * @param {Object} inst - Stalk-eye inst
 * @param {number} x - World X of his feet
 * @param {number} y - World Y of his feet
 * @param {number} power - How hard (1: a landing)
 */
export function stepNear(inst, x, y, power) {
  if (inst.gentle) return power >= GENTLE_BLOW && thump(inst, x, y, power)
  Math.hypot(x - inst.x, y - inst.y) <= guardReach(inst) ? alarm(inst, x, y) : thump(inst, x, y, power)
}

/**
 * How far from its foot it may coil round its prey now (px; farther when
 * enraged): what comes up within it puts it on guard.
 * @param {Object} inst - Stalk-eye inst
 * @returns {number}
 */
export function guardReach(inst) {
  return inst.coilR * reachOf(inst)
}

/**
 * Something has touched it (see TOUCH_GAP): its stalk twitches, it wakes
 * and goes for prey within its reach at once, spent or not (a gentle one
 * feels nothing).
 * @param {Object} inst - Stalk-eye inst
 */
export function touched(inst) {
  if (inst.hidden || inst.gentle || inst.blind) return
  inst.touchFor <= 0 && twitch(inst)
  inst.touchFor = TOUCH_GAP
  inst.struckFor = STRUCK
  inst.awake = 1
  inst.arm = 1
  inst.stirFor = STIR_HOLD
  inst.alarmFor = ALARM_HOLD
  inst.restFor = 0
}

/**
 * Prey has touched it (see touches): as touched — and it lunges at that
 * very prey at once, whatever else is nearer (drawing its stalk back,
 * too); busy with something else, it keeps that one in mind and lunges
 * at it once free (see the header; a gentle one feels nothing).
 * @param {Object} inst - Stalk-eye inst
 * @param {*} prey - What touched it (as its findPrey gives prey)
 */
export function touchedBy(inst, prey) {
  if (inst.hidden || inst.gentle || inst.blind) return
  touched(inst)
  if (inst.spares?.(prey)) return
  const coil = inst.coil
  if (coil.stage === STAGE.RETRACT && prey === inst.letGo) return
  if (coil.stage !== STAGE.NONE && coil.stage !== STAGE.RETRACT) {
    if (prey !== coil.prey && inst.dropFor?.(prey) && switchTo(inst, prey)) return
    prey !== coil.prey && (inst.pending = prey)
    return
  }
  if (!sees(inst, prey)) return
  coil.prey = prey
  startLunge(inst)
}

/**
 * What it lunges at or holds now (null: nothing).
 * @param {Object} inst - Stalk-eye inst
 * @returns {*}
 */
export function preyOf(inst) {
  return inst.coil.stage === STAGE.NONE || inst.coil.stage === STAGE.RETRACT ? null : inst.coil.prey
}

/**
 * The world box outside of which no body `pad` px round can touch it (its
 * stalk as wide as it is, its eye's bulb, TOUCH px round): the far bodies
 * are sorted out by it before touches() is asked of each — that ran for
 * every point of every newt's spine a frame. Written into one kept box.
 * @param {Object} inst - Stalk-eye inst
 * @param {number} pad - The widest body's radius (px)
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function touchBox(inst, pad) {
  const box = inst.touchBox
  const bulb = inst.eye.r * BULB_EYE.bulb
  box.x1 = inst.eye.x - bulb
  box.x2 = inst.eye.x + bulb
  box.y1 = inst.eye.y - bulb
  box.y2 = inst.eye.y + bulb
  const wide = Math.max(inst.wBase, inst.tipW) * HALF
  for (let i = 0; i <= SEGMENTS; i++) {
    const p = inst.reach[i]
    box.x1 = Math.min(box.x1, p.x - wide)
    box.x2 = Math.max(box.x2, p.x + wide)
    box.y1 = Math.min(box.y1, p.y - wide)
    box.y2 = Math.max(box.y2, p.y + wide)
  }
  box.x1 -= pad + TOUCH
  box.x2 += pad + TOUCH
  box.y1 -= pad + TOUCH
  box.y2 += pad + TOUCH
  return box
}

/**
 * Whether a body `r` px round at a point touches it: comes within TOUCH px
 * of its stalk (as wide as it is there) or of its eye's bulb.
 * @param {Object} inst - Stalk-eye inst
 * @param {number} x - World X of the body's middle
 * @param {number} y - World Y of the body's middle
 * @param {number} r - The body's radius
 * @returns {boolean}
 */
export function touches(inst, x, y, r) {
  if (inst.hidden || inst.blind) return false
  if (Math.hypot(x - inst.eye.x, y - inst.eye.y) <= inst.eye.r * BULB_EYE.bulb + r + TOUCH) return true
  const line = inst.reach
  for (let i = 1; i <= SEGMENTS; i++) {
    const half = (inst.wBase + (inst.tipW - inst.wBase) * i / SEGMENTS) * HALF
    if (toSegment(x, y, line[i - 1], line[i]) <= half + r + TOUCH) return true
  }
  return false
}

/**
 * Whether a body is on it now — on its stalk or its eye's bulb —, awake,
 * asleep or blind alike: what is heard of a touch, not what it feels
 * (touches).
 * @param {Object} inst - Stalk-eye inst
 * @param {{x1: number, x2: number, y1: number, y2: number}} body - The body's box (world px)
 * @returns {boolean}
 */
export function meets(inst, body) {
  if (inst.hidden) return false
  if (isBoxNear(body, inst.eye, inst.eye.r * BULB_EYE.bulb)) return true
  for (let i = 0; i <= SEGMENTS; i++) {
    if (isBoxNear(body, inst.reach[i], (inst.wBase + (inst.tipW - inst.wBase) * i / SEGMENTS) * HALF)) return true
  }
  return false
}

/**
 * Something has thudded on the ground at a point (a woodlouse fell):
 * within WAKE_R px of its foot it opens its eye a little and keeps awake
 * a while (see THUMP_WAKE).
 * @param {Object} inst - Stalk-eye inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} power - How hard (1: the hero landing)
 */
export function thump(inst, x, y, power) {
  const near = 1 - Math.hypot(x - inst.x, y - inst.y) / WAKE_R
  if (near <= 0) return
  inst.awake = Math.min(1, inst.awake + THUMP_WAKE * power * near)
  inst.stirFor = STIR_HOLD
}

/**
 * A piece bitten off its roots (the woodlice in the pit under it): it
 * jerks at that very bite and at no other time — not as they gather in
 * the pit nor as they crawl to its roots, nor on between their bites —
 * a lurch as the blinded one thrashes, at full strength, its squeal heard
 * (onThrash; see BITTEN_HOLD), and blinks. In its throes, or withering,
 * the lurch is theirs: it only twitches (JOLT), as far as it is still
 * alive.
 * @param {Object} inst - Stalk-eye inst
 */
export function rootBitten(inst) {
  if (inst.still || inst.blind) return
  inst.blinkT < 0 && (inst.blinkT = 0)
  if (inst.throes || inst.dry > 0) return twitch(inst)
  lurch(inst, 1)
  inst.lurchFor = BITTEN_HOLD
}

/**
 * An impulse has come up its roots to its foot: it runs on up the stalk
 * to the eye, which flinches and turns on the hero for a while (see RAGE).
 * @param {Object} inst - Stalk-eye inst
 */
export function enrage(inst) {
  inst.surge < 0 && (inst.surge = 0)
}
//
// Its rage: the impulse climbing the stalk, the flinch as it gets to the
// eye, the fury after (and the eye swollen with it).
//
function updateRage(inst, dt) {
  if (inst.surge >= 0) {
    inst.surge += dt / SURGE
    inst.surge >= 1 && flinch(inst)
  }
  inst.rage = Math.max(0, inst.rage - dt)
  inst.jolt = Math.max(0, inst.jolt - JOLT_FADE * dt)
  inst.joltT += dt
  inst.fury += ((inst.rage > 0 ? 1 : 0) - inst.fury) * Math.min(1, RAGE_EASE * dt)
  inst.eye.r = inst.eyeR * (1 + RAGE_BULGE * inst.fury)
}
//
// The impulse has come to the eye: it flinches — and is enraged, or, not
// awake, only woken a little (WAKE_JOLT).
//
function flinch(inst) {
  inst.surge = -1
  inst.jolt = 1
  if (inst.awake < 1) {
    inst.awake = Math.min(1, inst.awake + WAKE_JOLT)
    return
  }
  inst.rage = RAGE
}
//
// Blinded, it thrashes (see THRASH): a shudder and a lurch anew every
// THRASH_GAP..+RANGE s; its stalk eased after the lurch (straight again
// once it is done, and once a bite's lurch has been held: BITTEN_HOLD) —
// withering, held as it is.
//
function thrashOn(inst, dt) {
  if (inst.dry > 0) return
  inst.toss += (inst.tossTo - inst.toss) * Math.min(1, dt * THRASH_TOSS_EASE)
  inst.lurchFor = Math.max(0, inst.lurchFor - dt)
  if (inst.thrash <= 0) {
    inst.lurchFor <= 0 && (inst.tossTo = 0)
    return
  }
  inst.thrash -= dt
  inst.thrashIn -= dt
  if (inst.thrashIn > 0) return
  inst.thrashIn = THRASH_GAP + Math.random() * THRASH_GAP_RANGE
  lurch(inst, THRASH_LAST + (1 - THRASH_LAST) * Math.max(0, inst.thrash) / THRASH)
}
//
// One lurch of its thrashing, as hard as `strength` (1: full): a shudder
// THRASH_JOLT times a twitch, its stalk thrown aside — mostly the other way
// than the last — and its squeal (onThrash).
//
function lurch(inst, strength) {
  twitch(inst)
  const side = Math.random() < THRASH_TOSS_SWAP ? -Math.sign(inst.tossTo || 1) : Math.sign(inst.tossTo || 1)
  inst.jolt = THRASH_JOLT * strength
  inst.tossTo = side * THRASH_TOSS * strength * (THRASH_TOSS_LEAST + (1 - THRASH_TOSS_LEAST) * Math.random())
  inst.onThrash?.(strength)
}
//
// Its throes (see THROES_TOSS): its stalk flung the other way now and
// again, shuddering anew each time.
//
function throesOn(inst, dt) {
  jerkLid(inst, dt)
  inst.toss += (inst.tossTo - inst.toss) * Math.min(1, dt * THROES_EASE)
  inst.throesIn -= dt
  if (inst.throesIn > 0) return
  inst.throesIn = THROES_GAP + Math.random() * THROES_GAP_RANGE
  twitch(inst)
  inst.tossTo = -Math.sign(inst.tossTo || 1) * THROES_TOSS * (THROES_TOSS_LEAST + (1 - THROES_TOSS_LEAST) * Math.random())
}
//
// Its lid in its throes (see THROES_LID): eased to where it was jerked
// last, jerked the other way — shut if open, open if shut — now and again.
//
function jerkLid(inst, dt) {
  inst.throesLid += (inst.throesLidTo - inst.throesLid) * Math.min(1, dt * THROES_LID_EASE)
  inst.throesLidIn -= dt
  if (inst.throesLidIn > 0) return
  inst.throesLidIn = THROES_LID + Math.random() * THROES_LID_RANGE
  const ajar = Math.random() * THROES_LID_AJAR
  inst.throesLidTo = inst.throesLidTo > HALF ? ajar : 1 - ajar
}
//
// A jerk (shake) on: the stalk's top thrown over, drawn back after
// SHAKE_HOLD s.
//
function flickOn(inst, dt) {
  inst.flickFor > 0 && (inst.flickFor -= dt) <= 0 && (inst.flickTo = 0)
  inst.flick += (inst.flickTo - inst.flick) * Math.min(1, dt * SHAKE_EASE)
}
//
// Its stalk twitches: the shudder (JOLT) started over at full strength.
//
function twitch(inst) {
  inst.jolt = 1
  inst.joltT = 0
}
//
// Its eye opening as things move near it, closing as they keep still and
// quiet (see WAKE) — held open while it holds prey; its pupil rolled up
// as it dozes off (see ROLL_BY).
//
function wake(inst, dt) {
  if (dt <= 0) return
  inst.stirFor = Math.max(0, inst.stirFor - dt)
  inst.alarmFor = inst.watchful ? ALARM_HOLD : Math.max(0, inst.alarmFor - dt)
  const was = inst.awake
  const coil = inst.coil.stage
  coil !== STAGE.NONE && coil !== STAGE.RETRACT || inst.watchful ? (inst.awake = 1) : stirOrDoze(inst, dt)
  inst.gentle && inst.heedNear && heedPrey(inst, dt)
  const shut = 1 - inst.awake
  inst.roll = inst.awake < was ? Math.max(inst.roll, Math.min(1, shut / ROLL_BY)) : Math.min(inst.roll, shut)
}
//
// Open the more the more moves near it, else (still and quiet) dozing.
//
function stirOrDoze(inst, dt) {
  const motion = inst.motionNear(inst.x, inst.y, WAKE_R)
  const still = motion <= STILL_PACE && inst.stirFor <= 0
  inst.awake = Math.max(0, Math.min(1, inst.awake + (still ? -DOZE_RATE : WAKE_RATE * motion / RUN_PACE) * dt))
}
//
// A gentle one's heed of its prey: rising with the prey's own moving near
// it as its eye opens with all of it, dozing off as it keeps still.
//
function heedPrey(inst, dt) {
  const motion = inst.heedNear(inst.x, inst.y, WAKE_R)
  inst.heed = Math.max(0, Math.min(1, inst.heed + (motion > STILL_PACE ? WAKE_RATE * motion / RUN_PACE : -DOZE_RATE) * dt))
}
//
// Its leaves drawn in and its thorns put out (arm 1), or back (see ARM;
// on guard, ALARM_HOLD).
//
function armUp(inst, dt) {
  const coil = inst.coil.stage
  const busy = coil !== STAGE.NONE && coil !== STAGE.RETRACT
  const guard = inst.alarmFor > 0
  const rests = inst.restFor > 0 && !inst.watchful
  const near = inst.blind ? null : inst.findPrey(inst.x, inst.y, guard ? Math.max(WAKE_R, inst.armR) : inst.armR * reachOf(inst), rests)
  const want = busy || (Boolean(near) && (!rests || isRestless(inst, near)))
  inst.arm = Math.max(0, Math.min(inst.awake, inst.arm + (want ? dt / (guard ? ARM_ALARM : ARM_TIME) : -dt / ARM_TIME)))
  inst.thorns.len = inst.thornLen * thornsOut(inst)
  inst.thorns.tipLen = inst.thornTip * thornsOut(inst)
}
//
// How long prey has been within its reach: COIL_AFTER s on end (enraged
// or on guard, RAGE_AFTER s; just touched, none) and it lunges — not
// while it coils or is spent (but at restless prey), nor before it is
// awake and armed (a gentle
// one: and heeds its prey, see GENTLE_BLOW).
//
function watchPrey(inst, dt) {
  const coil = inst.coil
  if (coil.stage !== STAGE.NONE || inst.blind || inst.throes || inst.dry > 0) return
  const found = preyInReach(inst)
  const prey = inst.restFor > 0 && !isRestless(inst, found) ? null : found
  inst.nearFor = prey && prey === coil.prey ? inst.nearFor + dt : 0
  coil.prey = prey
  prey && inst.awake >= 1 && inst.arm >= 1 && (!inst.gentle || inst.heed >= 1) && inst.nearFor >= lungeAfter(inst) && startLunge(inst)
}
//
// Whether it seizes prey even while spent (cfg.restless).
//
function isRestless(inst, prey) {
  return Boolean(prey) && Boolean(inst.restless?.(prey))
}
//
// How long prey must have been within its reach before it lunges now.
//
function lungeAfter(inst) {
  if (inst.struckFor > 0) return 0
  return inst.rage > 0 || inst.alarmFor > 0 ? RAGE_AFTER : COIL_AFTER
}
//
// Prey within its reach (its shape written to the coil's), not under it.
//
function preyInReach(inst) {
  const prey = inst.findPrey(inst.x, inst.y, inst.coilR * reachOf(inst), inst.restFor > 0)
  return prey && sees(inst, prey) && notBelow(inst, inst.coil.shape) ? prey : null
}
//
// Its stalk drawn back: free again.
//
function freeAgain(inst) {
  inst.coil.stage = STAGE.NONE
  inst.letGo = null
}
//
// At what touched it while it was busy (see touchedBy) — as soon as it
// has let go, if that is still in its reach and may still be caught.
//
function goForPending(inst) {
  const coil = inst.coil
  const prey = inst.pending
  inst.pending = null
  if (!prey || prey === inst.letGo || inst.spares?.(prey) || !inst.mayTake(prey) || !sees(inst, prey)) return
  const near = Math.hypot(coil.shape.x - inst.x, coil.shape.y - inst.y) <= inst.coilR * reachOf(inst)
  if (!near || !notBelow(inst, coil.shape)) return
  coil.prey = prey
  startLunge(inst)
}
function takesAny() {
  return true
}
//
// Busy, it drops what it is at for prey (see cfg.dropFor): lets go of
// what it holds (or turns from what it lunges at) and lunges at once —
// unless it may lunge at nothing now (straightened, dying, dried) or the
// prey is not there to it; true when it has.
//
function switchTo(inst, prey) {
  if (inst.straightFor > 0 || inst.throes || inst.dry > 0 || !sees(inst, prey)) return false
  const coil = inst.coil
  if (coil.stage === STAGE.WRAP || coil.stage === STAGE.HOLD) {
    coil.shape.bodyAt = null
    inst.onLetGo(coil.prey)
  }
  sees(inst, prey) // the coil's shape is the prey's again (letting go cleared its body)
  inst.loopCount = 0
  coil.fixed = false
  coil.prey = prey
  startLunge(inst)
  return true
}
//
// Whether prey is there to it (its shape written to the coil's): there,
// and not gone down under the soil (see BURY_SLACK).
//
function sees(inst, prey) {
  const shape = inst.coil.shape
  shape.below = 0
  if (!inst.shapeOf(prey, shape)) return false
  const ground = inst.groundAt?.(shape.x) ?? null
  return ground === null || shape.y - shape.r <= ground + BURY_SLACK
}
//
// Whether prey lies no lower under its foot than it reaches down (its
// COIL_BELOW, or as far as the prey's shape lets it: a ball rolling at
// it down the slope its foot stands on, `below`).
//
function notBelow(inst, shape) {
  return shape.y <= inst.y + Math.max(inst.coilBelow, shape.below)
}
//
// Its stalk, its loops and its eye kept over the soil (see BURY_SLACK).
//
function keepOverGround(inst) {
  if (!inst.groundAt || inst.coil.stage === STAGE.NONE) return
  for (let i = 1; i <= SEGMENTS; i++) overGround(inst, inst.reach[i], 0)
  for (let i = 0; i < inst.loopCount; i++) overGround(inst, inst.loops[i], 0)
  overGround(inst, inst.eye, inst.eye.r + BURY_SLACK)
}
function overGround(inst, p, lift) {
  const ground = inst.groundAt(p.x)
  ground !== null && p.y > ground + BURY_SLACK - lift && (p.y = ground + BURY_SLACK - lift)
}
//
// How much farther it reaches now (1 … RAGE_REACH, by its fury).
//
function reachOf(inst) {
  return 1 + (RAGE_REACH - 1) * inst.fury
}
//
// The lunge begins: at the spot its coil would begin round the prey as
// it lies now, its stalk eased out from where it stands now (drawing back
// after a lunge, too: inst.from).
//
function startLunge(inst) {
  if (inst.straightFor > 0 || inst.throes || inst.dry > 0) return
  const coil = inst.coil
  copyPoints(inst.reach, inst.from)
  inst.pending = inst.pending === coil.prey ? null : inst.pending
  coil.stage = STAGE.LUNGE
  coil.t = 0
  inst.nearFor = 0
  loopAt(inst, 0, coil.aim)
}
//
// The coil runs on: its stage's time, and on to the next stage when it
// is up; its stalk laid as the stage has it.
//
function runCoil(inst, dt) {
  const coil = inst.coil
  if (coil.stage === STAGE.NONE) return copyPoints(inst.pts, inst.reach)
  coil.t += dt
  //
  // Winding round its prey and holding it, it follows it; let go, it
  // unwinds from where it held it — never after it (a newt it lets go
  // drops off the mound, and it would have gone on down with it).
  //
  const held = coil.stage === STAGE.WRAP || coil.stage === STAGE.HOLD
  const spared = Boolean(inst.spares?.(coil.prey))
  held && (spared || !sees(inst, coil.prey)) && letGo(inst)
  coil.stage === STAGE.LUNGE && spared && startRetract(inst)
  if (coil.stage === STAGE.LUNGE) return lunge(inst, dt)
  if (coil.stage === STAGE.RETRACT) return retract(inst)
  if (coil.stage === STAGE.WRAP) return wrap(inst, dt)
  if (coil.stage === STAGE.HOLD) return hold(inst, dt)
  unwind(inst, dt)
}
//
// Lunging: its stalk eased from where it stood onto the spot it aims at,
// that spot following the prey; there, the prey caught if it still lies
// by it, else missed.
//
function lunge(inst, dt) {
  const coil = inst.coil
  const seen = sees(inst, coil.prey)
  seen && followPrey(inst, dt)
  const u = ease(coil.t / LUNGE)
  layReach(inst, coil.aim)
  for (let i = 0; i <= SEGMENTS; i++) mixPoint(inst.reach[i], inst.from[i], inst.reach[i], u)
  inst.loopCount = 0
  setEye(inst, inst.reach[SEGMENTS])
  if (coil.t < LUNGE) return
  const shape = coil.shape
  const near = Math.hypot(shape.x - inst.x, shape.y - inst.y) <= inst.coilR * reachOf(inst) * LUNGE_OUT && notBelow(inst, shape)
  const hit = near && Math.hypot(coil.at.x - coil.aim.x, coil.at.y - coil.aim.y) <= inst.lungeHit
  const there = seen && (hit || Boolean(inst.sure?.(coil.prey)))
  there ? catchPrey(inst) : startRetract(inst)
}
//
// The spot it lunges at moved on toward where the prey's coil would begin
// now (written to coil.at), LUNGE_TRACK px/s at the most — all the way for
// what it never misses (cfg.sure).
//
function followPrey(inst, dt) {
  const coil = inst.coil
  loopAt(inst, 0, coil.at)
  const dx = coil.at.x - coil.aim.x
  const dy = coil.at.y - coil.aim.y
  const d = Math.hypot(dx, dy)
  const step = inst.sure?.(coil.prey) ? 1 : Math.min(1, LUNGE_TRACK * dt / (d || 1))
  coil.aim.x += dx * step
  coil.aim.y += dy * step
}
function catchPrey(inst) {
  const coil = inst.coil
  coil.fixed = false
  coil.away = awayOf(inst)
  coil.up = sideOf(inst, coil.shape.ax * coil.away, coil.shape.ay * coil.away)
  coil.fixed = true
  coil.stage = STAGE.WRAP
  coil.t = 0
  coil.holdFor = coil.shape.kills ? SQUEEZE : coil.shape.hold || HOLD + Math.random() * HOLD_RANGE
  inst.onCatch(coil.prey)
}
function wrap(inst, dt) {
  const coil = inst.coil
  layCoil(inst, ease(coil.t / WRAP), dt)
  if (coil.t < WRAP) return
  coil.stage = STAGE.HOLD
  coil.t = 0
}
function hold(inst, dt) {
  const coil = inst.coil
  layCoil(inst, 1, dt)
  coil.t >= coil.holdFor && letGo(inst)
}
//
// It lets go of its prey and unwinds (round the prey's body as it last
// held it: a newt's own body no longer laid under its loops).
//
function letGo(inst) {
  const coil = inst.coil
  coil.shape.bodyAt = null
  inst.onLetGo(coil.prey)
  coil.stage = STAGE.UNWIND
  coil.t = 0
}
function unwind(inst, dt) {
  const coil = inst.coil
  layCoil(inst, 1 - ease(coil.t / UNWIND), dt)
  coil.t >= UNWIND && startRetract(inst)
}
//
// Back up to stand: from where its stalk lies now; spent from now on
// (not just after a touch).
//
function startRetract(inst) {
  const coil = inst.coil
  coil.fixed = false
  copyPoints(inst.reach, inst.from)
  coil.stage = STAGE.RETRACT
  coil.t = 0
  inst.letGo = coil.prey
  coil.prey = null
  inst.loopCount = 0
  inst.restFor = inst.struckFor > 0 ? 0 : inst.watchful ? WATCH_COOL : COOL
  goForPending(inst)
}
function retract(inst) {
  const coil = inst.coil
  const u = ease(coil.t / RETRACT)
  for (let i = 0; i <= SEGMENTS; i++) mixPoint(inst.reach[i], inst.from[i], inst.pts[i], u)
  setEye(inst, inst.reach[SEGMENTS])
  coil.t >= RETRACT && freeAgain(inst)
}
//
// Its stalk coiled `share` of the way round its prey: from its foot to
// where the coil begins, its loops on round the prey from there, its eye
// on their end, off the prey (holding it, gliding there: HOLD_EYE_EASE).
//
function layCoil(inst, share, dt) {
  const coil = inst.coil
  layReach(inst, loopAt(inst, 0, coil.at))
  const end = TURN * COILS * share
  const steps = Math.ceil(end / TURN * TURN_PTS)
  for (let j = 1; j <= steps; j++) {
    const a = end * j / steps
    loopAt(inst, a, inst.loops[j - 1])
    inst.front[j - 1] = Math.sin(a) > 0 ? 1 : 0
  }
  const last = steps > 0 ? inst.loops[steps - 1] : inst.reach[SEGMENTS]
  const out = inst.loops[steps]
  const glide = coil.stage === STAGE.HOLD ? Math.min(1, HOLD_EYE_EASE * dt) : 1
  coil.eyeAt.x += (last.x + coil.nx * inst.eye.r * EYE_OVER - coil.eyeAt.x) * glide
  coil.eyeAt.y += (last.y + coil.ny * inst.eye.r * EYE_OVER - coil.shape.eyeUp - coil.eyeAt.y) * glide
  out.x = coil.eyeAt.x
  out.y = coil.eyeAt.y
  inst.front[steps] = 1
  inst.loopCount = steps + 1
  setEye(inst, out)
}
//
// A point of its coil `a` rad round its prey (written to `out`): along
// the prey's body from the end nearer its foot, round it as tight as the
// body is there (pinched in at its middle as it is squeezed) — its loops
// leaning on along it on their near halves.
//
function loopAt(inst, a, out) {
  const coil = inst.coil
  const shape = coil.shape
  const away = awayOf(inst)
  const ax = shape.ax * away
  const ay = shape.ay * away
  const up = coil.fixed ? coil.up : sideOf(inst, ax, ay)
  coil.nx = -ay * up
  coil.ny = ax * up
  const mid = -shape.half + 2 * shape.half * a / (TURN * COILS)
  const body = shape.bodyAt ? shape.bodyAt(shape.of, mid * away, coil.body) : null
  const r = (body ? body.r : shape.r) * (1 - shape.pinch * Math.exp(-((mid / shape.spread) ** 2)))
  const cx = body ? body.x : shape.x + ax * mid
  const cy = body ? body.y : shape.y + ay * mid
  const along = r * COIL_ROUND * Math.sin(a)
  out.x = cx + ax * along + coil.nx * r * Math.cos(a)
  out.y = cy + ay * along + coil.ny * r * Math.cos(a)
  return out
}
//
// Which way along the prey's body its coil runs (1: the way shapeOf gives,
// -1: the other): from the end nearer its foot — as fixed at the catch.
//
function awayOf(inst) {
  const coil = inst.coil
  const shape = coil.shape
  if (coil.fixed) return coil.away
  return (shape.x - inst.x) * shape.ax + (shape.y - inst.y) * shape.ay < 0 ? -1 : 1
}
//
// Which side of the prey's body (across its way along it, ax ay) its coil
// begins on — 1: (-ay, ax), -1: the other: the upper side, and of two
// alike (a body standing up) the one toward its foot (COIL_TOWARD).
//
function sideOf(inst, ax, ay) {
  const tx = inst.x - inst.coil.shape.x
  const ty = inst.y - inst.coil.shape.y
  const len = Math.hypot(tx, ty) || 1
  return -ax + COIL_TOWARD * (ax * ty - ay * tx) / len >= 0 ? 1 : -1
}
//
// Its stalk from its foot to `to`: rising off the ground a little over
// `to`, then coming onto it from off the prey's body (the coil's side
// there: coil.nx, ny).
//
function layReach(inst, to) {
  const long = SEGMENTS * inst.segLen
  const x1 = inst.x
  const y1 = Math.min(inst.y, to.y) - long * RISE
  const x2 = to.x + inst.coil.nx * long * DROP
  const y2 = to.y + inst.coil.ny * long * DROP
  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS
    const v = 1 - u
    inst.reach[i].x = v * v * v * inst.x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * to.x
    inst.reach[i].y = v * v * v * inst.y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * to.y
  }
}
function setEye(inst, at) {
  inst.eye.x = at.x
  inst.eye.y = at.y
}
function mixPoint(out, a, b, u) {
  const x = a.x + (b.x - a.x) * u
  const y = a.y + (b.y - a.y) * u
  out.x = x
  out.y = y
}
function copyPoints(from, to) {
  for (let i = 0; i < from.length; i++) {
    to[i].x = from[i].x
    to[i].y = from[i].y
  }
}
function ease(t) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}
//
// It bows toward what it watches by how near that is (see LEAN; enraged,
// from farther off; spent or asleep, hardly), eased — withering, it
// bows no more.
//
function leanToward(inst, seen, dist, dt) {
  if (inst.dry > 0) return
  const reach = reachOf(inst)
  const want = seen ? Math.sign(seen.x - inst.x) * LEAN * closeness(LEAN_FAR * reach, LEAN_NEAR * reach, dist) * (1 - inst.spent) * inst.awake : 0
  inst.bow += (want - inst.bow) * Math.min(1, dt * LEAN_EASE)
}
//
// Standing straight while it is told so (see STRAIGHT_EASE).
//
function standStraight(inst, dt) {
  inst.straightFor = Math.max(0, inst.straightFor - dt)
  inst.straight += ((inst.straightFor > 0 ? 1 : 0) - inst.straight) * Math.min(1, dt * STRAIGHT_EASE)
}
//
// Joint by joint from the foot: each turns by its share of the bow — its
// own at rest (less the more it bows at the hero; spent or asleep,
// drooping on over that way), and the bow at him — and sways a little behind the one below
// (shuddering as it flinches); none of it as far as it stands straight
// (standStraight) or has gone limp, torn out (LIE_FROM).
//
function poseStalk(inst) {
  const pts = inst.pts
  const free = 1 - inst.straight
  const lies = inst.torn?.lies ?? 0
  const relax = Math.max(0, 1 - Math.abs(inst.bow) / LEAN)
  const droop = Math.sign(REST_LEAN) * (SPENT_DROOP * Math.max(inst.spent, 1 - inst.awake) + DRY_DROOP * inst.dry)
  pts[0].x = inst.x
  pts[0].y = inst.y
  for (let i = 1; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS
    const sway = (Math.sin(inst.time * SWAY_SPEED - i * SWAY_LAG) * SWAY + Math.sin(inst.joltT * JOLT_HZ - i * SWAY_LAG) * JOLT * inst.jolt) * u * (1 - inst.dry)
    const stand = -Math.PI / 2 + ((REST_LEAN + REST_BEND * u) * relax + sway + (inst.bow + inst.toss + inst.flick + inst.brush.angle) * u + droop * u) * free
    const a = stand + (-Math.PI / 2 + LIE_FROM + LIE_BEND * u - stand) * lies
    pts[i].x = pts[i - 1].x + Math.cos(a) * inst.segLen
    pts[i].y = pts[i - 1].y + Math.sin(a) * inst.segLen
  }
  inst.eye.x = pts[SEGMENTS].x
  inst.eye.y = pts[SEGMENTS].y
}
//
// A dead still one brushed past: posed again as it stood, given as far as
// the hero's brush has it.
//
function poseStill(inst) {
  poseStalk(inst)
  copyPoints(inst.pts, inst.reach)
  Foot.sway(inst.foot, inst.time, 1 - inst.dry, inst.brush.angle)
}
//
// The pupil glides onto what it lunges at or holds, else onto what it
// watches (`seen`), else to a spot it looks at.
//
function aimEye(inst, seen, dt) {
  if (inst.blind) return
  if (inst.throes) return dartEye(inst, dt)
  const eye = inst.eye
  const reach = eye.r * LOOK_FRAC
  const stage = inst.coil.stage
  const at = stage !== STAGE.NONE && stage !== STAGE.RETRACT ? inst.coil.shape : seen ? inst.sight : null
  let tx = inst.wanderX
  let ty = inst.wanderY
  if (at) {
    const d = Math.hypot(at.x - eye.x, at.y - eye.y) || 1
    tx = (at.x - eye.x) / d * reach
    ty = (at.y - eye.y) / d * reach
  } else {
    tickWander(inst, reach)
  }
  ty = ty * (1 - eye.squint) - reach * SLEEP_ROLL * inst.roll
  const ease = Math.min(1, dt * LOOK_EASE)
  eye.lookX += (tx - eye.lookX) * ease
  eye.lookY += (ty - eye.lookY) * ease
  eye.pupilR = eye.r * (PUPIL_RELAXED + (PUPIL_TENSE - PUPIL_RELAXED) * inst.tension)
}
//
// In its throes its pupil darts about (see THROES_LOOK): to a new spot out
// by the rim now and again, its size jumping with it.
//
function dartEye(inst, dt) {
  const eye = inst.eye
  const reach = eye.r * LOOK_FRAC
  inst.dartIn -= dt
  if (inst.dartIn <= 0) {
    inst.dartIn = THROES_LOOK + Math.random() * THROES_LOOK_RANGE
    const a = Math.random() * Math.PI * 2
    const r = reach * (THROES_LOOK_OUT + (1 - THROES_LOOK_OUT) * Math.random())
    inst.wanderX = Math.cos(a) * r
    inst.wanderY = Math.sin(a) * r
    eye.pupilR = eye.r * (Math.random() < HALF ? PUPIL_RELAXED : PUPIL_TENSE)
  }
  const ease = Math.min(1, dt * THROES_LOOK_EASE)
  eye.lookX += (inst.wanderX - eye.lookX) * ease
  eye.lookY += (inst.wanderY - eye.lookY) * ease
}
//
// Its eye squinting as it squeezes its prey (see SQUINT_FROM), eased.
//
function squint(inst, dt) {
  const coil = inst.coil
  const want = coil.stage === STAGE.HOLD ? SQUINT_FROM + (1 - SQUINT_FROM) * squeezeOf(inst) : 0
  inst.eye.squint += (want - inst.eye.squint) * Math.min(1, dt * SQUINT_EASE)
}
function tickWander(inst, reach) {
  if (inst.k.time() < inst.wanderAt) return
  const a = Math.random() * Math.PI * 2
  const r = Math.random() * reach
  inst.wanderX = Math.cos(a) * r
  inst.wanderY = Math.sin(a) * r
  inst.wanderAt = inst.k.time() + WANDER_MIN + Math.random() * WANDER_RANGE
}
function tickBlink(inst, dt) {
  if (inst.blinkT >= 0) {
    inst.blinkT += dt / BLINK_SEC
    inst.blinkT >= 1 && (inst.blinkT = -1, inst.blinkWait = BLINK_MIN + Math.random() * BLINK_RANGE)
  } else {
    inst.blinkWait -= dt
    inst.blinkWait <= 0 && (inst.blinkT = 0)
  }
  //
  // In its throes its lid jerks on its own (jerkLid), past all else
  //
  if (inst.throes && !inst.blind) {
    inst.eye.close = inst.throesLid
    return
  }
  inst.eye.close = inst.blind ? 1 : Math.max(inst.blinkT >= 0 ? Math.sin(Math.PI * inst.blinkT) : 0, SPENT_LID * inst.spent, DRY_LID * inst.dry, 1 - inst.awake)
}
//
// Its roots, its thorns (under the stalk: their roots go into it), the
// stalk, its leaves, the blades at its foot, its loops' far halves, the
// impulse climbing it, then the eye (coiled round prey, the eye goes over
// it — but under the hero standing on it): the leaves are pictures, all else one batch between them.
//
function onDraw(inst) {
  if (inst.hidden || isOutOfView(inst)) return
  inst.torn && pushTorn(inst)
  addPlant(inst)
  inst.surge >= 0 && addSurge(inst)
  PolyBatch.flush(inst.batch, inst.k)
  inst.torn && inst.k.popTransform()
}
//
// Torn out, it is drawn as it stood, moved with its foot (see carry).
//
function pushTorn(inst) {
  pushFoot(inst)
  inst.k.pushTranslate(inst.k.vec2(-inst.x, -inst.y))
}
//
// The plant queued in its batch: the leaves standing up behind it, its thorns, its stalk and vein, its leaves, the rest of the
// leaves at its foot, its loops' far halves and (holding nothing) its eye.
//
function addPlant(inst) {
  Foot.addBladesBehind(inst.leaves, inst.foot)
  StalkLeaf.onDraw(inst.leaves)
  addStalkWhole(inst)
  addOverStalk(inst)
}
//
// Its stalk with its thorns (those on its near face over its vein),
// vein and leaflets.
//
function addStalkWhole(inst) {
  const { batch, paint: colors } = inst
  smoothStalk(inst)
  const thorny = thornsOut(inst) > 0
  const leaves = leavesOut(inst)
  thorny && addThorns(batch, inst.smooth, inst.wBase, inst.tipW, inst.thorns, colors, THORN_LAYER.EDGE)
  thorny && addThorns(batch, inst.smooth, inst.wBase, inst.tipW, inst.thorns, colors, THORN_LAYER.BACK)
  addStalkEdge(batch, inst.smooth, inst.wBase, inst.tipW, colors, CONTOUR_PAD)
  addStalkFill(batch, inst.smooth, inst.wBase, inst.tipW, colors, LIGHT_FRAC)
  addStalkVein(batch, inst.smooth, inst.veinPts, inst.wBase, inst.tipW, VEIN_ON_SMOOTH, inst.seed, colors.stalkVein)
  inst.dry > 0 && DryCracks.addStrip(batch, inst.cracks.stalk, inst.dry, inst.smooth, inst.wBase, inst.tipW, null, colors.contour, colors.stemLight)
  thorny && addThorns(batch, inst.smooth, inst.wBase, inst.tipW, inst.thorns, colors, THORN_LAYER.FRONT)
  leaves >= LEAF_LEAST && addLeaflets(inst.leaves, inst.smooth, inst.wBase, inst.tipW, inst.leaflets, leaves)
}
//
// How far its thorns are out (0 … 1) and its leaves (see LEAF_GONE): the
// leaves first drawn in, then the thorns put out.
//
function thornsOut(inst) {
  return Math.max(0, (inst.arm - LEAF_GONE) / (1 - LEAF_GONE))
}
function leavesOut(inst) {
  return Math.max(0, 1 - inst.arm / LEAF_GONE)
}
//
// What lies over its stalk: the leaves at its foot in front of it, its
// loops' near halves and, uncoiled, its eye.
//
function addOverStalk(inst) {
  Foot.addBlades(inst.leaves, inst.foot)
  inst.loopCount === 0 && gatherTufts(inst)
  drawLeaves(inst)
  Foot.addCracks(inst.batch, inst.foot, inst.paint, inst.dry)
  addLoops(inst, false)
  inst.loopCount === 0 && addEye(inst)
}
//
// The eye in its bulb, turned the way its stalk runs into it (from its
// last loop, coiled).
//
function addEye(inst) {
  inst.loopCount > 0 && gatherTufts(inst)
  drawLeaves(inst)
  addBulbEye(inst.batch, inst.eye, inst.paint, EYE_CONTOUR)
}
//
// The leaves gathered so far, over all that is queued so far.
//
function drawLeaves(inst) {
  if (!inst.leaves.mesh.count) return
  PolyBatch.flush(inst.batch, inst.k)
  StalkLeaf.onDraw(inst.leaves)
}
//
// The little leaves on its bulb, which first turns the way it does now.
//
function gatherTufts(inst) {
  const n = inst.loopCount
  const from = n > 1 ? inst.loops[n - 2] : n === 1 ? inst.reach[SEGMENTS] : inst.reach[SEGMENTS - 1]
  inst.eye.way = Math.atan2(inst.eye.y - from.y, inst.eye.x - from.x)
  inst.eye.arm = inst.arm
  addTuftLeaves(inst.leaves, inst.eye)
}
//
// The stalk's smooth line (inst.smooth): a Catmull-Rom curve through its
// joints (inst.reach), SMOOTH points a segment.
//
function smoothStalk(inst) {
  const reach = inst.reach
  const out = inst.smooth
  for (let i = 0; i < SEGMENTS; i++) {
    const p0 = reach[Math.max(0, i - 1)]
    const p1 = reach[i]
    const p2 = reach[i + 1]
    const p3 = reach[Math.min(SEGMENTS, i + 2)]
    for (let j = 0; j < SMOOTH; j++) {
      const t = j / SMOOTH
      out[i * SMOOTH + j].x = catmullRom(p0.x, p1.x, p2.x, p3.x, t)
      out[i * SMOOTH + j].y = catmullRom(p0.y, p1.y, p2.y, p3.y, t)
    }
  }
  out[SEGMENTS * SMOOTH].x = reach[SEGMENTS].x
  out[SEGMENTS * SMOOTH].y = reach[SEGMENTS].y
}
function catmullRom(a, b, c, d, t) {
  return HALF * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
}
//
// Coiled round prey: its loops' near halves and its eye, over the prey.
//
function onDrawOver(inst) {
  if (inst.hidden || inst.loopCount === 0 || isOutOfView(inst)) return
  addLoops(inst, true)
  addEye(inst)
  PolyBatch.flush(inst.batch, inst.k)
}
//
// Whether all of it lies out of sight (reaching out, as far as it may
// reach).
//
function isOutOfView(inst) {
  const view = inst.getView()
  const pad = CULL_PAD + (inst.coil.stage === STAGE.NONE ? 0 : inst.coilR * RAGE_REACH)
  return inst.x + pad < view.left || inst.x - pad > view.right || inst.y - SEGMENTS * inst.segLen - pad > view.bottom || inst.y + pad < view.top
}
//
// Its loops round its prey — the near halves (`front`) or the far ones —
// each run of them on from the point before it, as wide all along as its
// stalk's tip.
//
function addLoops(inst, front) {
  const run = inst.run
  const side = front ? 1 : 0
  let prev = inst.reach[SEGMENTS]
  let i = 0
  while (i < inst.loopCount) {
    const at = inst.front[i]
    run.length = 0
    run.push(prev)
    while (i < inst.loopCount && inst.front[i] === at) run.push(inst.loops[i++])
    prev = run[run.length - 1]
    if (at !== side) continue
    addThorns(inst.batch, run, inst.tipW, inst.tipW, inst.thorns, inst.paint, THORN_LAYER.EDGE)
    addThorns(inst.batch, run, inst.tipW, inst.tipW, inst.thorns, inst.paint, THORN_LAYER.BACK)
    addStalkEdge(inst.batch, run, inst.tipW, inst.tipW, inst.paint, CONTOUR_PAD, true)
    addStalkFill(inst.batch, run, inst.tipW, inst.tipW, inst.paint, LIGHT_FRAC, true)
    addThorns(inst.batch, run, inst.tipW, inst.tipW, inst.thorns, inst.paint, THORN_LAYER.FRONT)
  }
}
//
// Its withering cracks laid out (see DryCracks): once, the first time it
// dries.
//
function layCracks(inst) {
  return {
    stalk: DryCracks.create(inst.seed + CRACK_SEED_STALK, STALK_CRACKS),
    bulb: DryCracks.create(inst.seed + CRACK_SEED_BULB, DryCracks.BULB_PLAN),
    ball: DryCracks.create(inst.seed + CRACK_SEED_BALL, DryCracks.BALL_PLAN)
  }
}
//
// Its bulb's radius with its contour.
//
function bulbR(inst) {
  return inst.eye.r * BULB_EYE.bulb + EYE_CONTOUR
}
//
// The impulse on its way up the stalk: a glow with a hot core at its
// place between the stalk's joints.
//
function addSurge(inst) {
  const at = inst.surge * SEGMENTS
  const i = Math.min(SEGMENTS - 1, Math.floor(at))
  const a = inst.reach[i]
  const b = inst.reach[i + 1]
  const x = a.x + (b.x - a.x) * (at - i)
  const y = a.y + (b.y - a.y) * (at - i)
  const r = inst.eyeR * SURGE_R
  PolyBatch.addDisc(inst.batch, x, y, r, inst.surgeColor)
  PolyBatch.addDisc(inst.batch, x, y, r * SURGE_CORE, inst.surgeCore)
}
//
// Its own two draw layers: the plant (Z) and what lies over prey (Z_OVER).
//
function addLayers(inst) {
  inst.layer = inst.k.add([inst.k.z(Z_EYE), { draw: () => onDraw(inst) }])
  inst.k.add([inst.k.z(Z_OVER), { draw: () => onDrawOver(inst) }])
}
//
// A point of its perch over its bulb (see perchOf): `r` px out from its
// middle at `angle`, its normal out along it.
//
function perchArc(eye, r, angle) {
  return { x: eye.x + Math.cos(angle) * r, y: eye.y + Math.sin(angle) * r, nx: Math.cos(angle), ny: Math.sin(angle) }
}
//
// Whether a box comes within `r` px of a point, across and up.
//
function isBoxNear(box, at, r) {
  return box.x1 <= at.x + r && box.x2 >= at.x - r && box.y1 <= at.y + r && box.y2 >= at.y - r
}
