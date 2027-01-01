import * as BugPicture from '../utils/forest-apple-bug-picture.js'
import * as Pose from '../utils/forest-apple-bug-pose.js'
import * as StripMesh from '../../../utils/strip-mesh.js'
import * as TubeMesh from '../../../utils/tube-mesh.js'
import * as TunnelPicture from '../utils/forest-bug-tunnel-picture.js'
import * as Way from '../utils/forest-bug-way.js'
import * as StumpWay from '../utils/forest-bug-stump.js'
import * as Hunt from '../utils/forest-bug-hunt.js'
import * as WalkLine from '../utils/forest-walk-line.js'
import * as Ants from './ants.js'
import * as WaterFlower from './water-flower.js'
import * as Predator from './predator.js'
import * as TreeFruit from '../utils/forest-tree-fruit.js'
import * as AppleCrumb from '../utils/forest-apple-crumb.js'
import * as AppleMeal from '../utils/forest-apple-meal.js'
import * as FruitBody from '../utils/forest-fruit-body.js'
import * as Fireflies from '../utils/forest-fireflies.js'
import * as Sound from '../../../utils/sound.js'
import { CFG } from '../../../cfg.js'
import { FOREST_CFG } from '../cfg.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import * as GroundLine from '../utils/forest-ground-line.js'
import * as EarthMerge from '../utils/forest-earth-merge.js'
import { getRGB } from '../../../utils/helper.js'

//
// The apple bug: a small lizard living in a burrow between the lake and the left big tree. It hides in the
// burrow for a while, comes out and, turn by turn, catches midges over the
// lake with its long sticky tongue from the shore (it is afraid of the water
// and never steps in) or strolls round the tree's foot. It goes back in only
// with an apple or when something scares it. It moves in dashes as a lizard
// does: off at once, at an even pace, dead still again, with a new pose after
// each. Its legs step two at a time across from each other, every leg placed
// by inverse kinematics from its hip to its foot, and its body bends from side
// to side in time with them (see GAIT).
//
// Its skin from the tail to the neck is one strip laid along its body's line
// (forest-apple-bug-pose.js): standing it holds its neck up and its tail
// curled up, running it stretches out low with the tail streaming behind.
// The body lies along the ground under every bit of it, as the cave's newts'
// do: over a stone, down the burrow's lip and round the shaft's foot it bends
// from its head to its tail, each part turned the way the ground is turned
// there.
//
// An apple falling or lying by the tree makes it turn sharply and run for
// it; it grabs the apple in its mouth and carries it home. The flower's
// falling water hitting it on its way scares it: it turns, drops what it
// carries and bolts into the burrow, faster than from anything else, to stay there for a good while. The crawler
// has no taste for apples; the ground's birds (runner-birds.js) have, and run from it.
//
// Its burrow is a shaft going down from a mouth on the ground into a cave,
// and it lives in the cave: it starts the level there and rests there
// between outings, always in sight. It runs to the mouth, tips over its lip
// head first and walks down the shaft's wall, turns onto the cave's floor at
// the bottom, and climbs back up the same way, head up, to come out.
//
// With an apple it runs along the cave's floor to the far end and stores
// the apple in a pile there, or eats it once the pile is full: it knocks it on
// with its snout, bites pieces off it, which it chews, crumbs falling, and goes
// after what is left of it as it rolls (forest-apple-meal.js),
// then rests. An apple falling up there sends it rushing back out at once:
// one in its mouth it drops where it stands.
//
// The hero jumping at the burrow's mouth keeps it in: on the wall or peeking
// out it backs down, runs deeper into the cave, turns to face the way in and
// waits there till it has been quiet for a while — whatever falls up there.
// The hero just standing there keeps it in the same way till he has gone.
//
// Now and then, with nobody near the stump, it climbs up on it, looks round, lies down with its tail over the
// edge and sleeps (see NAP). The hero, a runner bird or the centipede coming up to it wakes it, and it is down
// again and off, away from them.
//
const STATES = {
  REST: 'rest',
  DESCEND: 'descend',
  ASCEND: 'ascend',
  TUNNEL: 'tunnel',
  STORE: 'store',
  EAT: 'eat',
  OUT: 'out',
  DEEPER: 'deeper',
  EMERGE: 'emerge',
  HUNT: 'hunt',
  WANDER: 'wander',
  SINK: 'sink',
  APPLE: 'apple',
  GRAB: 'grab',
  CARRY: 'carry',
  FLEE: 'flee',
  TO_DROP: 'toDrop',
  BITE: 'bite',
  DODGE: 'dodge',
  PEEK: 'peek',
  TO_STUMP: 'toStump',
  NAP: 'nap'
}
const UNDERGROUND = new Set([STATES.REST, STATES.DESCEND, STATES.ASCEND, STATES.TUNNEL,
  STATES.STORE, STATES.EAT, STATES.OUT, STATES.DEEPER, STATES.PEEK])
//
// The ones the hero jumping at the mouth sends deeper out of at once: resting
// it goes by itself (tickRest), with an apple it goes to the far end as it is,
// and coming down it is on its way in.
//
const DISTURBED = new Set([STATES.OUT, STATES.ASCEND, STATES.PEEK])
//
// Its hiding time runs while it is down in the cave.
//
const IN_CAVE = new Set([STATES.REST, STATES.TUNNEL, STATES.STORE, STATES.EAT, STATES.DEEPER])
//
// The apples left lying about its cave (see rotLoose).
//
const LOOSE_MOST = 2
const ROT_SEC = 6
//
// In the cave (and not on its way in or out of the dark) it hears an apple
// fall up there.
//
const TUNNEL_ALERT = new Set([STATES.TUNNEL, STATES.STORE, STATES.EAT, STATES.OUT])
const PLANS = {
  LAKE: 'lake',
  FIELD: 'field',
  WANDER: 'wander',
  APPLE: 'apple',
  NAP: 'nap'
}
//
// With a trampoline mushroom east of the tree its grounds reach on past it:
// it strolls up to FIELD_WANDER_PAST px beyond the mushroom's foot, and
// FIELD_SHARE of its outings without an apple it hunts out there instead of
// over the lake — standing a random FIELD_STAND_MIN..FIELD_STAND_MAX px past
// the foot, facing on east, catching the midges there.
//
const FIELD_SHARE = 0.4
const FIELD_STAND_MIN = 40
const FIELD_STAND_MAX = 200
const FIELD_WANDER_PAST = 220
//
// What else it fears out in the open: the centipede itself coming within
// CRAWLER_NEAR_FEAR px (any part of it, from the front or from behind) sends
// it home with a start — or, with the centipede between it and its burrow,
// running CRAWLER_RUN_DIST px away from it —, and its strolls keep
// that far from the centipede's head; the hero landing within
// HERO_LAND_SCARE px makes it start and dash HERO_DODGE_DIST px aside, away
// from him, whatever it is at out there and as often as he does it, as far as
// the lake's edge (past him only with less than DODGE_ROOM px left on that side),
// wait DODGE_WAIT s there and go back to what it was doing, to the apple it was after
// too (him just walking by does not).
//
const CRAWLER_NEAR_FEAR = 190
const CRAWLER_RUN_DIST = 170
const HERO_LAND_SCARE = 180
const HERO_DODGE_DIST = 170
const DODGE_ROOM = 60
const DODGE_WAIT = 1.4
//
// The centipede running to the lake from a burst comes right over its burrow:
// from LAKE_RUN_FEAR px off, seen or only heard, it bolts for the burrow at
// once (PARAMS.bolt), and down there does not come out till that run is well gone.
//
const LAKE_RUN_FEAR = 760
//
// It is always down in its burrow, tail and all, before the centipede gets there:
// at every moment out in the open it reckons how long it needs home (homeSec)
// and how long the centipede would need to the burrow if it set off at the most
// it can run. With less than HOME_MARGIN s to spare it runs home; with less
// than STRAY_SPARE more it comes nearer to the burrow, to where STRAY_KEEP is
// left. It goes for an apple with APPLE_SPARE to spare and comes out of the
// burrow with OUT_SPARE. HOMEWARD: on its way in it goes at its plain pace
// (HOME.CALM) while there is PANIC_SPARE s left over, else it bolts, as fast as
// it takes (up to HOME.BOLT).
// pace: px/s; turn, runIn: s; tail: px/s down the wall till its tail (TAIL_IN
// px of its way) is in; FRAMES_LOST s go between one thing and the next. After a prey it goes wherever it is home in
// time from, and no more than STAY_BY px farther from its burrow than it is even with the crawler near.
//
const HOME_MARGIN = 0.08
const STRAY_SPARE = 0.25
const STRAY_KEEP = 0.5
const STAY_BY = 30
const APPLE_SPARE = 0.1
const OUT_SPARE = 0.2
const PANIC_SPARE = 0.3
const TAIL_IN = 60
const FRAMES_LOST = 0.07
const HOMEWARD = new Set([STATES.FLEE, STATES.CARRY, STATES.SINK, STATES.DESCEND])
//
// The states it keeps watch in out in the open (a crawler it sees there
// makes it freeze, crouch or run), and the stages of that wariness.
//
const WATCHFUL = new Set([STATES.HUNT, STATES.WANDER, STATES.APPLE, STATES.GRAB,
  STATES.TO_DROP, STATES.BITE, STATES.DODGE, STATES.TO_STUMP])
const WARY = { FREEZE: 'freeze', CROUCH: 'crouch' }
//
// Peeking out of the burrow after a scare: it rises to the lip, looks, and
// ducks back down for a while if a crawler is near.
//
const PEEK_PHASE = { LOOK: 'look', BACK: 'back', HIDE: 'hide', RISE: 'rise' }
const TONGUE = {
  IDLE: 'idle',
  AIM: 'aim',
  OUT: 'out',
  BACK: 'back'
}
const PARAMS = FOREST_CFG.appleBug
//
// Before the left tree's trunk (so far either side of its middle, softly `out` px farther) it stands on
// the ground the trunk's foot is painted on: `down` px under the ground line.
//
const TRUNK_FOOT = { half: 32, out: 16, down: 3.5 }
const COLORS = FOREST_PAL.appleBug
const RAD_TO_DEG = 180 / Math.PI
const MAX_FRAME_DT = 0.04
const ARRIVE_DIST = 0.5
//
// Pose: between dashes the body settles at a slightly new height and pitch
// (nose down is positive); on its way (isGoing: the short stops between its
// dashes too) it leans its nose down a little by GOING_LEAN. It goes over to
// them softly, POSE_RATE a second. A startle's hop is over at HOP_FALL px a
// second.
//
const POSE_LIFT_RANGE = 0.5
const POSE_PITCH_RANGE = 0.02
const GOING_LEAN = 0.05
const POSE_RATE = 7
const HOP_FALL = 16
const HEAD_SNAP = 12
const HEAD_RANGE = 0.12
//
// Aiming at something (a midge, the flower's drop) it turns its head right to
// it, up by AIM_UP and down by AIM_DOWN at most: its neck bends for NECK_SHARE
// of the way, up to NECK_MOST.
//
const AIM_UP = 1.25
const AIM_DOWN = 0.6
const NECK_SHARE = 0.55
const NECK_MOST = 0.6
const HEAD_GRAB_DIP = 0.4
//
// A dash: it is at its even pace after DASH_RAMP of its time and slows down
// over as much at its end; that pace is DASH_PACE of the dash's peak speed.
//
const DASH_RAMP = 0.15
const DASH_PACE = 0.75
//
// However it starts, it picks up its pace by PICK_UP px/s a second: never at full run from one frame to the next (after an apple by its `pickUp`).
//
const PICK_UP = 2000
//
// Its gait, a lizard's trot: a front leg and the hind one across from it step
// together, the other two half a stride later. A foot stands where it is for
// `ground` of a stride while the body goes on over it, then swings ahead to as
// far before its rest spot as it was left behind it. A stride is `stride` px
// long and `longer` more a px/s, up to `most`; faster its feet are down for
// less of it, `groundLost` less at `lostAt` px/s. It goes so from `from` px/s
// on; its pace is read smoothed (`snap` per second).
// With every stride its body bends once to either side (forest-apple-bug-
// pose.js), its flank out where the front foot is far ahead, its shoulders and
// hips carrying their legs' roots with them by TWIST px; the bend comes by
// BEND_SNAP and goes, as it stands still, by BEND_REST a second. A dash begun
// with less than BEND_KEPT of it left starts with a step anew.
//
const GAIT = { stride: 26, longer: 0.06, most: 44, ground: 0.64, groundLost: 0.24, lostAt: 300, from: 10, snap: 14 }
const TWIST = 6
const BEND_AT = 70
const BEND_SNAP = 9
const BEND_REST = 2.5
const BEND_KEPT = 0.3
//
// Legs: standing or turning round, a foot steps once it lags STEP_TRIGGER
// (turning) or SETTLE_TRIGGER behind its rest spot, going once it lags LAG_MOST
// whatever the gait; lifted, its toes droop (TOE_DROOP rad per px).
//
const STEP_TRIGGER = 6
const SETTLE_TRIGGER = 1.8
const LAG_MOST = 15
//
// Every step is heard (cfg.onStep); two feet coming down within STEP_APART s
// of each other, as a trot's pair does, are one footfall.
//
const STEP_APART = 0.03
const TOE_DROOP = 0.11
const FOOT_MIN_NARROW = 0.55
const IK_SLACK = 0.01
//
// Its body's pose (0 … 1 each: forest-apple-bug-pose.js): how high it holds
// its neck — RAISE by what it does, all of it when it stands at its goal or
// hunts; it goes up and down softly, RAISE_RATE a second —, and how far its
// tail is curled up: let out low behind it as it goes (all of it at
// CURL_LOST_AT px/s) and on the shaft's wall, by CURL_SNAP a second (it curls
// up again slowly, by CURL_BACK). Its tail sways, and lags behind
// its run (TAIL_DRAG).
//
const RAISE = { WALK: 0.3, CARRY: 0.12, RUN: 0.25, LOW: 0 }
const RAISE_RATE = 5
const CURL_SNAP = 8
const CURL_BACK = 1.6
const CURL_LOST_AT = 80
const CURL_CROUCHED = 0.55
const TAIL_SWAY = 2.4
const TAIL_SPEED = 1.7
const TAIL_DRAG = 0.012
const TAIL_SNAP = 7
const BREATH = 0.045
const BREATH_SPEED = 2.4
//
// Its trunk is soft. It hangs between the legs on a spring (SOFT: stiffness
// and damping): every step sinks it by STEP_SAG px, a breath by BREATH_SAG, and
// setting off or stopping throws it by PACE_SAG px a px/s of the change;
// standing, a slow wave REST_WAVE px high goes on through it, REST_WAVE_SPEED
// rad/s (it comes and goes by WAVE_SNAP a second).
//
const SOFT = { stiff: 150, damp: 9 }
const STEP_SAG = 0.15
const BREATH_SAG = 0.9
const PACE_SAG = 0.008
const SAG_MOST = 5
const REST_WAVE = 1.5
const REST_WAVE_SPEED = 1.3
const WAVE_SNAP = 8
//
// How far its mouth is open (0 … 1): a little round an apple it holds, wide
// as it bites or shoots its tongue. Coming shut on food its jaws are heard
// squashing it once they are down to JAW_PRESS.
//
const JAW = { SHUT: 0, HOLD: 0.67, AIM: 0.4, WIDE: 1 }
const JAW_SNAP = 22
const JAW_PRESS = 0.35
//
// A caught midge is chewed for CHEW_TIME s, its jaws opening up to CHEW_OPEN
// CHEW_HZ times a second: it glows between them, less at every bite, and is
// gone CHEW_GONE of the way through. Each time they shut they are heard squashing it,
// CHEW_LOUD as loud as when it bites an apple.
//
const CHEW_TIME = 1.7
const CHEW_HZ = 3.2
const CHEW_OPEN = 0.75
const CHEW_GONE = 0.7
const CHEW_AT = 0.45
const CHEW_LOUD = 0.6
//
// Its big eye: the pupil turns towards what it is after, else to a new spot
// every GAZE_WAIT_MIN..GAZE_WAIT_MAX s, mostly up ahead (GAZE_REST, spread by
// GAZE_SPREAD). The far eye shows once it is turned to the viewer by
// FAR_EYE_YAW.
//
const GAZE_WAIT_MIN = 0.7
const GAZE_WAIT_MAX = 2.6
const GAZE_REST = { x: 0.45, y: -0.5 }
const GAZE_SPREAD = 0.55
const GAZE_SNAP = 12
const GLINT_AT = { x: -0.32, y: -0.36 }
const GLINT_R = 0.28
const FAR_EYE_YAW = 1
const EYE_MIN_NARROW = 0.55
//
// Tongue, a chameleon's: a fleshy strand out of its throat (half as wide as
// TONGUE_ROOT_HALF — TONGUE_TIP of that where it starts, all of it a
// TONGUE_ROUNDth on —, thinning to TONGUE_NECK_HALF) with a thick sticky bulb
// at its end. It flies out dead straight to its prey (never right by its
// mouth: STALK); reeled in, it is slack: it hangs by TONGUE_SAG of its
// length (up to TONGUE_SAG_MAX) and ripples (TONGUE_RIPPLE px, a wave every
// TONGUE_WAVE px). Aiming, the bug crouches by SHOT_CROUCH, lifts its nose
// (SHOT_NOSE_UP) and turns its head to the prey, and stays so until
// the catch is in its mouth. Now and then, away from the lake, it tastes the
// air: a short flick.
//
const TONGUE_ROOT_HALF = 2.1
const TONGUE_NECK_HALF = 0.85
const TONGUE_STATIONS = 17
const TONGUE_TIP = 0.3
const TONGUE_ROUND = 9
const TONGUE_SAG = 0.16
const TONGUE_SAG_MAX = 13
const TONGUE_RIPPLE = 0.9
const TONGUE_WAVE = 11
const TONGUE_SLACK_AT_ONCE = 0.2
//
// Out hunting, and now and then (STALK.stroll of the times it tastes the air) on its strolls, it goes for a firefly,
// an ant or the flower's drop (forest-bug-hunt.js): it walks to where the prey is most of its tongue off, its head
// turned to it as soon as it is before it, looks at it for STALK.look s and shoots; the prey gone too far by then,
// it takes a new place for it, STALK.moves times at the most, and gives it up after STALK.most s. An ant it
// chews is so big (px).
//
const STALK = { stroll: 0.95, look: 0.35, moves: 3, most: 9 }
const ANT_R = 1.8
//
// For the fireflies over the stump it puts its front feet up on the stump's side: its body goes over (REAR.sec s, down
// again in REAR.down s) from the ground to a way of its own, from REAR.before px of the ground round the
// corner and up the stump, which leans REAR.lean of its height in, all of it rounded by REAR.ease px: so wide
// that it leans there in one long bow from its hips to its head, as a lizard does, with no fold at its
// shoulders. Its neck goes on the way its back goes (REAR.raise of its own raising). Its feet stand on the
// ground and the bark themselves (rounded by REAR.feet px only), the front ones REAR.grip px higher up.
//
const REAR = { sec: 0.45, down: 0.25, before: 160, tall: 120, lean: 0.12, ease: 58, feet: 5, grip: 19, raise: 0.25 }
//
// Its sleep on the stump (PARAMS.nap; its way up there: forest-bug-stump.js). It goes over from the ground to that way and back in
// `ease` s. Its eyes shut at `shut` and open at `open` (`openHurried` with somebody by it), shares a second; only with them open by
// `awake` does it stir. Asleep it lies `drop` px lower, its belly on the wood, and breathes slower (`breath`: shares of
// its waking pace and depth), its tail still. Looking round up there it holds its neck up by `raise`. One that
// comes so high over the cut at the most is by it (`high`, px).
//
const NAP = { ease: 0.14, shut: 1.1, open: 2, openHurried: 7, awake: 0.35, drop: 5, breath: { pace: 0.5, deep: 2.1 }, raise: 0.7, high: 200 }
//
// Its eyelid: as far beyond the eye's white as LID_OVER of it, in LID_PARTS pieces across, its edge LID_EDGE px thick.
//
const LID_OVER = 1.06
const LID_PARTS = 10
const LID_EDGE = 1.1
//
// No foot steps nearer to the lake's edge than this: the ground ends there.
//
const SHORE_FOOT = 3
const SHOT_CROUCH = 2.6
const SHOT_NOSE_UP = -0.13
const FLICK_LEN = 12
const FLICK_OUT = 0.07
const FLICK_BACK = 0.1
const FLICK_WAIT_MIN = 1
const FLICK_WAIT_MAX = 2.4
const FLICK_LOUD = 0.35
//
// Apple: its jaws are in the near side of what is left of it (FruitBody.gripOf),
// APPLE_HOLD_DROP of its radius over the middle of that, open by how high it is,
// by HOLD_LEAST at the least; the bug grabs it over GRAB_DURATION. Inside, it comes out
// for an apple after APPLE_NOTICE_DELAY (unless it hides scared). The apple
// comes off the ground into its mouth over TAKE_SEC, once its jaws have no more than GRAB_NEAR px to go to it.
//
const APPLE_HOLD_DROP = 0.15
const HOLD_LEAST = 0.4
const GRAB_DURATION = 0.12
const APPLE_NOTICE_DELAY = 0.5
const TAKE_SEC = 0.14
const GRAB_NEAR = 14
//
// Biting the flower's full drop (when the level asks for it): it stops
// with its mouth BITE_REACH of the drop's radius off its centre, aims its
// head at it and bites over BITE_DURATION, the drop tearing off at
// BITE_AT of it.
//
const BITE_REACH = 0.7
const BITE_DURATION = 0.3
const BITE_AT = 0.5
//
// Startle when the water hits it: a hop, its nose up by STARTLE_NOSE_UP,
// and it is off towards the burrow (already facing it).
//
const STARTLE_HOP = 7.2
const STARTLE_NOSE_UP = -0.22
//
// It turns round as the cave's newts do, its body going round after its head:
// the head swings round towards the viewer along half a circle of TURN_R px,
// itself turned ahead of that by up to TURN_HEAD_LEAD rad (baked views of it:
// forest-apple-bug-picture.js), and the body follows round the same bend point
// by point, from the neck to the tail's tip, till all of it lies the other way
// where it stood. TURN_EASE: the head comes round slower than the body runs on
// after it. What still lies the old way is farther off by up to the bend's
// breadth: drawn FAR_LIFT of that higher, thinner by FAR_THIN and darker by
// FAR_DARK a px. Its feet step after the body as they do when it walks.
//
const TURN_R = 11
const TURN_ARC = Math.PI * TURN_R
const TURN_HEAD_LEAD = 0.5
const TURN_EASE = 1.5
const TURN_MIN_F = 1e-3
const FAR_LIFT = 0.2
const FAR_THIN = 0.006
const FAR_DARK = 0.016
//
// The bent body is a round one: TUBE_ROWS points across it on the side that is
// seen. Seen more from its front than KNEE_OUT (the sine of how far round it
// is), its far legs' knees point out as the near ones' do. Where it goes round
// the bend its flank bulges out to TUBE_BULGE of half its height, drawn in
// towards its back and its belly (a true round there read as a body cut off
// plumb), and darkens by up to EDGE_DARK towards that outer edge. The neck's
// end bulges the other way, into the head, by NECK_BULGE: no gap between them.
//
const TUBE_ROWS = 11
const TUBE_BULGE = 1.2
const NECK_BULGE = 0.7
const EDGE_DARK = 0.42
const KNEE_OUT = 0.7
const HURRIED = new Set([STATES.FLEE, STATES.DODGE, STATES.CARRY, STATES.DEEPER])
//
// It runs in at an even speed from DOOR_DX either side of the mouth's
// middle to the lip on its own side over RUN_IN_DURATION, and hops out from
// the lip to the doorway in climbOutHop (cfg).
//
// From the lip to the cave its body lies along one way (forest-bug-way.js)
// round the lip, down the shaft's wall and round its foot onto the cave's
// floor: its head goes down while its tail is still up on the ground. Climbing
// out it does the same backwards, head up, in one fast jerk. As it runs up to
// the lip it takes to that way from the open ground, and once out it leaves
// it over WAY_LEAVE s. It darkens to the cave's dark over the first
// WALL_DARK_DEPTH px below the ground.
//
const DOOR_DX = 44
const RUN_IN_DURATION = 0.2
const BOLT_IN_DURATION = 0.12
//
// Its two ways home (see HOME_MARGIN).
//
const HOME = {
  CALM: {
    pace: PARAMS.flee.speed * DASH_PACE,
    turn: PARAMS.turnHurried,
    runIn: RUN_IN_DURATION,
    tail: PARAMS.tunnel.speed * DASH_PACE
  },
  BOLT: {
    pace: PARAMS.bolt.speedMost * DASH_PACE,
    turn: PARAMS.turnBolt,
    runIn: BOLT_IN_DURATION,
    tail: PARAMS.dive.speed * DASH_PACE
  }
}
const QUARTER_TURN = Math.PI / 2
const WALL_DARK_DEPTH = 30
const WAY_LEAVE = 0.16
//
// In the cave it stands as far from the wall as its front reaches (its head
// with its neck low, plus FRONT_REACH_PAD). Driven deeper it stops with its
// snout DEEP_PAD px short of its pile (within DEEP_NEAR of there it stays put):
// turned round, its tail lies before the apples. The ground it may lie on reaches
// BODY_REACH px to either side of its middle. Turned to the viewer its head
// still looks HEAD_AHEAD_MIN px ahead for the way the ground turns.
//
const FRONT_REACH_PAD = 6
const DEEP_PAD = 80
const DEEP_NEAR = 12
const BODY_REACH = 84
const HEAD_AHEAD_MIN = 6
//
// Tunnel: full size like the apples there; its body follows the floor's
// slope measured SLOPE_SPAN to either side. It puts an apple down over
// PUT_DURATION. The pile's places are in apple radii from the pile's spot
// (the third on top of the two), an apple it eats it puts down EAT_DX radii before
// the pile, letting it go at PUT_PACE px/s.
//
const SLOPE_SPAN = 12
const PUT_DURATION = 0.3
const PILE_SLOTS = [{ dx: 0, up: 0 }, { dx: -1.9, up: 0 }, { dx: -0.95, up: 1.7 }]
const PILE_SIZE = Math.min(PARAMS.pileMax, PILE_SLOTS.length)
const EAT_DX = -6.4
const PUT_PACE = 14
const APPLE_FLOOR_SINK = 1
//
// How it eats (forest-apple-meal.js tells what the numbers are): it steps after the apple at EAT.creep px/s, for a bite it leans EAT.pull px
// back on its feet and thrusts forward; chewing it holds its head up by EAT.up rad and tosses it by EAT.toss at every squash. Its lips are
// EAT.into px past where a bite ends. The piece in its mouth lies EAT.at of the way from its throat to its lips, let down by EAT.down px with
// its jaw wide open. Its crumbs lie EAT.spread px deep over the cave's floor.
//
const MEAL_WAY = {
  bites: PARAMS.eatBites, nudges: [70, 45], nudgeGap: 3, near: 1.5, shutFrom: 0.6, shove: 16, jerk: { least: 38, range: 34 }, drift: 8, times: 4, part: 0.3, patience: 2,
  sec: { aim: 0.34, lunge: 0.18, back: 0.24, chew: 0.86 },
  piece: { bites: 5, hz: 4.6, crumbs: 3, size: 1.15, held: 0.55, turn: 0.7 }
}
const EAT = { creep: 62, pull: 7, ease: 14, up: -0.16, toss: 0.12, into: 1, at: 0.6, down: 2.4, spread: 5 }
//
// An apple in its cave rolls from the shaft's foot to the pile, ROLL_GAP radii off that. One it dropped there it knocks on running into it,
// at KNOCK_ON of its own pace.
//
const ROLL_GAP = 2
const KNOCK_ON = 0.9
const EATER_ON_LEFT = Math.PI
//
// Burrow: clear ground on each side of its picture.
//
const HOLE_CLEAR_PAD = 10
const TINT_FULL = 255
//
// What of it may lie past its front's reach on the screen (its tail let out,
// its tongue shot); the leg piece that is the foot; a frame's own middle.
//
const DRAW_REACH = 140
const FOOT = 2
const ORIGIN = { x: 0, y: 0 }
const pictureByK = new WeakMap()

/**
 * Creates the bug resting in the cave under its burrow (it comes out after
 * a short while) and the burrow's picture. Needs load(k) to have resolved
 * first.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.holeX - World X of the burrow's middle on the ground line
 * @param {number} cfg.groundY - World Y of the ground at its burrow
 * @param {function(number): number} [cfg.groundAt] - World Y of the hills' line at a world X (none: as at the burrow everywhere)
 * @param {Object} cfg.groundLine - Level's ground line (raycast under its feet, like the hero's)
 * @param {number} cfg.lakeX2 - World X of the lake's right edge (it hunts from past it)
 * @param {number} cfg.treeX - World X of the left big tree's trunk
 * @param {number} [cfg.fieldTrampX] - World X of the left trampoline mushroom (it also hunts past it)
 * @param {Object} cfg.levelInst - Forest level inst (its treeFruitSpots are the apples)
 * @param {Object} [cfg.midges] - Midges controller (prey over the lake)
 * @param {Object} [cfg.flower] - Water flower inst (its falling water scares the bug)
 * @param {Object} [cfg.predator] - Crawler inst
 * @param {() => boolean} [cfg.isCrawlerAsleep] - It lies in its den: the bug has no fear of it then
 * @param {() => ({x: number, y: number}|null)} [cfg.heroAt] - Where the hero is, null while he is not to be seen: it never sleeps near him
 * @param {() => Array<{x: number, y: number}>} [cfg.runnersAt] - Where the runner birds are: nor near them
 * @param {number} cfg.lastTreeX - World X of the right big tree's trunk: it runs no farther than that
 * @param {number} cfg.appleEndX - World X it goes for an apple on the ground up to, no farther (appleEnd)
 * @param {Object} [cfg.ants] - The forest's ants (ants.js): it eats one now and then (see setAnts)
 * @param {Object} [cfg.sound] - Sound instance (its tongue and its jaws are heard)
 * @param {(x: number, y: number, run: number) => void} [cfg.onStep] - A foot comes down by a world point; run: 0 creeping … 1 at full run
 * @param {number} cfg.tunnelZ - Draw layer of the burrow (and the apples in its cave)
 * @param {number} cfg.z - Draw layer of the bug
 * @returns {Object|null} Bug inst (null if its pictures are not baked)
 */
export function create(cfg) {
  const { k, holeX, groundY, groundLine, lakeX2, treeX, levelInst, midges = null, ants = null, flower = null, predator = null, fieldTrampX = null, sound = null, lastTreeX, appleEndX, isCrawlerAsleep = null, heroAt = null, runnersAt = null, onStep = null } = cfg
  const baked = pictureByK.get(k)
  if (!baked) return null
  const { bug, tunnel } = baked
  const mouthX = holeX + (tunnel.mouth.x1 + tunnel.mouth.x2) * 0.5
  const tunnelX = holeX
  const tunnelTopY = groundY
  const inst = {
    k,
    sound,
    onStep,
    steppedAt: 0,
    bug,
    tunnel,
    holeX,
    groundY,
    groundLine,
    treeX,
    ants,
    surfaceY: groundY,
    standAt: cfg.groundAt ?? (() => groundY),
    mouthX,
    tunnelPos: k.vec2(Math.round(tunnelX + tunnel.dx), Math.round(tunnelTopY + tunnel.dy)),
    tunnelFloor: tunnel.floor.map(p => ({ x: tunnelX + p.x, y: tunnelTopY + p.y })),
    restX: tunnelX + tunnel.restX,
    mouthX1: tunnelX + tunnel.mouth.x1,
    mouthX2: tunnelX + tunnel.mouth.x2,
    wall: null,
    way: null,
    onWay: 1,
    stump: null,
    perch: { laid: null, isOn: false, u: 0, shift: 0, share: 0, side: 0 },
    nap: { wait: randomIn(PARAMS.nap.waitMin, PARAMS.nap.waitMax), lookLeft: 0, left: 0, lids: 0 },
    heroAt,
    runnersAt,
    stalk: null,
    rear: { share: 0, way: null, ways: null },
    ground: null,
    u: 0,
    pileX: tunnelX + tunnel.pileX,
    floor: null,
    slopeCos: 1,
    pile: [],
    put: null,
    grips: null,
    meal: null,
    eating: null,
    eatX: 0,
    pull: 0,
    pullFrom: 0,
    rollX: tunnelX + tunnel.restX,
    caveFloorAt: null,
    lakeX2,
    standX: lakeX2 + PARAMS.lakeStandMin,
    standLeft: 0,
    fieldTrampX,
    dodgeBack: null,
    huntX: lakeX2 + PARAMS.lakeStandMin,
    huntFacing: -1,
    wanderX1: lakeX2 + PARAMS.lakeStandMax,
    lipX1: holeX + tunnel.lip.x1,
    lipX2: holeX + tunnel.lip.x2,
    wanderX2: Math.max(treeX + PARAMS.wanderReach, fieldTrampX === null ? -Infinity : fieldTrampX + FIELD_WANDER_PAST),
    appleX1: treeX - PARAMS.appleLeft,
    appleX2: appleEndX,
    runX2: lastTreeX,
    isCrawlerAsleep,
    levelInst,
    midges,
    flower,
    predator,
    farTint: getRGB(k, COLORS.farTint),
    pupilColor: getRGB(k, COLORS.pupil),
    glintColor: getRGB(k, COLORS.glint),
    lidColor: getRGB(k, COLORS.lid),
    lidEdgeColor: getRGB(k, COLORS.lidEdge),
    deepColor: getRGB(k, COLORS.deep),
    tint: k.rgb(TINT_FULL, TINT_FULL, TINT_FULL),
    farShade: k.rgb(TINT_FULL, TINT_FULL, TINT_FULL),
    shadeScratch: k.rgb(TINT_FULL, TINT_FULL, TINT_FULL),
    state: STATES.REST,
    plan: PLANS.WANDER,
    lastMeal: null,
    hideLeft: randomIn(PARAMS.hideMin, PARAMS.hideMax),
    hushLeft: 0,
    nextHide: 0,
    scared: false,
    fled: false,
    peekWanted: false,
    peeked: false,
    peek: { phase: PEEK_PHASE.LOOK, left: 0 },
    wary: null,
    bombCowerLeft: 0,
    crawlerDist: null,
    panic: false,
    isSoaked: false,
    bolt: { ...PARAMS.bolt },
    stateLeft: 0,
    dark: PARAMS.tunnelBugDark,
    zoom: 1,
    rise: 0,
    rush: { t: 0, dur: RUN_IN_DURATION, fromX: 0, toX: 0 },
    time: 0,
    breathAt: 0,
    x: 0,
    goalX: 0,
    facing: 1,
    f: 1,
    turnT: 1,
    turnFor: PARAMS.turnDuration,
    bend: { q: 0, z: 0, drift: 0, pace: 0, swapped: [] },
    yaw: 0,
    vx: 0,
    dash: { active: false, t: 0, dur: 0, pauseLeft: 0 },
    lift: PARAMS.bodyLift,
    liftTarget: PARAMS.bodyLift,
    hop: 0,
    pitch: 0,
    pitchTarget: 0,
    liftEase: { at: PARAMS.bodyLift, v: 0 },
    pitchEase: { at: 0, v: 0 },
    head: 0,
    headTarget: 0,
    crane: 0,
    craneTarget: 0,
    pose: Pose.create(bug.unit, PARAMS.bodyLift),
    raise: 1,
    raiseEase: { at: 1, v: 0 },
    curl: 1,
    sway: 0,
    wave: 0,
    wavePhase: 0,
    gait: { at: 0, pace: 0, on: false, stride: GAIT.stride, ground: GAIT.ground, bend: 0 },
    sag: { at: 0, speed: 0, pace: 0 },
    jaw: JAW.SHUT,
    squashLoud: 0,
    gaze: { x: GAZE_REST.x, y: GAZE_REST.y, toX: GAZE_REST.x, toY: GAZE_REST.y, waitLeft: 0 },
    skin: StripMesh.create(k, bug.along),
    flanks: [TubeMesh.create(k, bug.along, TUBE_ROWS), TubeMesh.create(k, bug.along, TUBE_ROWS)],
    strand: StripMesh.create(k, Array.from({ length: TONGUE_STATIONS }, (_, i) => i / (TONGUE_STATIONS - 1))),
    legs: [],
    tongue: { phase: TONGUE.IDLE, t: 0, out: 0, back: 0, shot: false, prey: null, kind: null, caught: null, tipX: 0, tipY: 0, waitLeft: 0 },
    chewLeft: 0,
    chewed: null,
    antColor: getRGB(k, CFG.visual.colors.palette.ant.body),
    flickLeft: randomIn(FLICK_WAIT_MIN, FLICK_WAIT_MAX),
    fruit: null,
    taken: null,
    carrying: false,
    rushingOut: false,
    dropBiteWanted: false,
    dropBitten: false,
    dropBites: 0,
    loose: [],
    wayScratch: { x: 0, y: 0, a: 0 },
    topScratch: { x: 0, y: 0, a: 0 },
    bottomScratch: { x: 0, y: 0, a: 0 },
    groundScratch: { y: 0, a: 0 },
    posScratch: k.vec2(0, 0),
    anchorScratch: k.vec2(0, 0),
    scaleScratch: k.vec2(1, 1)
  }
  inst.x = inst.restX
  inst.goalX = inst.restX
  inst.floor = inst.tunnelFloor
  inst.caveFloorAt = floorY.bind(null, inst.tunnelFloor)
  inst.eating = createMeal(inst)
  inst.way = Way.create({ surfaceY: groundY, wallX: inst.mouthX1, floor: inst.tunnelFloor, high: Pose.middleHigh(bug.unit) })
  inst.ground = WalkLine.create(x => surfaceAt(inst, x))
  updateFloor(inst, 0)
  inst.legs = bug.legs.map(leg => createLeg(inst, leg))
  inst.pairs = pairsOf(inst.legs)
  inst.frontReach = bug.reach.low + FRONT_REACH_PAD
  updateBody(inst, 0)
  const tunnelObj = k.add([k.pos(0, 0), k.z(cfg.tunnelZ), { draw() { onDrawTunnel(inst) } }])
  const obj = k.add([k.pos(0, 0), k.z(cfg.z), { draw() { onDraw(inst) } }])
  obj.onUpdate(() => onUpdate(inst))
  inst.obj = obj
  inst.layers = [tunnelObj, obj]
  return inst
}

/**
 * Hides or shows the bug, its burrow and the tunnel (it goes on living
 * while hidden).
 * @param {Object|null} inst - Bug inst
 * @param {boolean} hidden - True to hide
 */
export function setHidden(inst, hidden) {
  inst?.layers.forEach(layer => { layer.hidden = hidden })
}

/**
 * Whether the bug is out on the ground (not in its tunnel or on the shaft wall).
 * @param {Object|null} inst - Bug inst
 * @returns {boolean}
 */
export function isOnSurface(inst) {
  return !!inst && !inst.floor
}

/**
 * Its skeleton as it stands now (for the layers panel).
 * @param {Object} inst - Bug inst
 * @returns {Array<Array<{x: number, y: number}>>} Lines of world points: its back from the tail to the head, then each leg from the hip to the ankle
 */
export function bonesOf(inst) {
  const back = inst.pose.line.map(p => spotPlace(inst, spotOf(inst, p.x), 0, p.y))
  return [back, ...inst.legs.map(leg => {
    const { frame, joints } = solveLeg(inst, leg)
    return joints.map(joint => framePoint(inst, frame, joint))
  })]
}

/**
 * The burrow's tunnel picture as a static layer for the merged earth sprite
 * (forest-earth-merge.js); the apples in it stay live. None when there is
 * no bug (its pictures failed to load: create gave null).
 * @param {Object|null} inst - Apple bug inst
 * @returns {Array<{sprite: string, x: number, y: number}>}
 */
export function undergroundLayers(inst) {
  return inst ? [{ sprite: inst.tunnel.sprite, x: inst.tunnelPos.x, y: inst.tunnelPos.y }] : []
}

/**
 * Bakes the bug's parts, its burrow and the tunnel under it once per live k
 * (waits for the pictures to load).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} The bakes (null if any failed to load)
 */
export async function load(k) {
  const cached = pictureByK.get(k)
  if (cached) return cached
  const [bug, tunnel] = await Promise.all([
    BugPicture.load(k, PARAMS.bodyLength, PARAMS.bodyLift),
    TunnelPicture.load(k, PARAMS.tunnelWidth, PARAMS.tunnelDepthShare)
  ])
  if (!bug || !tunnel) return null
  const out = { bug, tunnel }
  pictureByK.set(k, out)
  return out
}

/**
 * Where its mouth is.
 * @param {Object} inst - Bug inst
 * @returns {{x: number, y: number}} World point
 */
export function headPos(inst) {
  return mouthWorld(inst)
}

/**
 * Ground span the burrow takes, for the level to keep free of plants,
 * stones and grass (no picture needed).
 * @param {number} holeX - World X of the burrow's middle
 * @returns {{x1: number, x2: number}}
 */
export function holeClearSpan(holeX) {
  const { lip } = TunnelPicture.layout(PARAMS.tunnelWidth, PARAMS.tunnelDepthShare)
  return { x1: holeX + lip.x1 - HOLE_CLEAR_PAD, x2: holeX + lip.x2 + HOLE_CLEAR_PAD }
}

/**
 * How far to the right it goes for an apple: up to the first big stone past the stump.
 * @param {number} stumpX - The stump's middle (world X)
 * @param {Array<{x1: number, x2: number}>} stones - What the stones on the ground take up of it
 * @param {number} [scale=1] - The ground's size over the level's
 * @returns {number} World X
 */
export function appleEnd(stumpX, stones, scale = 1) {
  const isBig = ({ x1, x2 }) => x1 > stumpX && x2 - x1 >= PARAMS.appleStone * scale
  return stones.reduce((least, stone) => (isBig(stone) ? Math.min(least, stone.x1) : least), stumpX + PARAMS.appleRight * scale)
}

/**
 * Gives it the forest's ants to hunt, made after it.
 * @param {Object} inst - Apple bug inst
 * @param {Object} ants - Ants inst (ants.js)
 */
export function setAnts(inst, ants) {
  inst.ants = ants
}

/**
 * Gives it the stump, made after it, to put its front feet up on after the fireflies over it, and to sleep on.
 * @param {Object} inst - Apple bug inst
 * @param {{x1: number, x2: number, y: number}} stump - The stump's cut (world px)
 */
export function setStump(inst, stump) {
  inst.stump = stump
  inst.perch.laid = StumpWay.create({ stump, standAt: inst.standAt, zoom: inst.zoom, high: Pose.middleHigh(inst.bug.unit) * inst.zoom, front: inst.bug.reach.low * inst.zoom })
  inst.rear.ways = { left: rearWay(inst, 1), right: rearWay(inst, -1) }
}

/**
 * Asks it (or stops asking it) to bite the flower's next full drop: out
 * in the open and with no apple to fetch, it walks up to the drop and
 * bites it off; the falling water scares it into the burrow as usual.
 * Each bite counts in inst.dropBites.
 * @param {Object|null} inst - Bug inst
 * @param {boolean} wanted - True to ask for bites
 */
export function wantDropBite(inst, wanted) {
  inst && (inst.dropBiteWanted = wanted)
}

/**
 * The hero landed at heroX: out in the open within HERO_LAND_SCARE of
 * him, the bug dashes HERO_DODGE_DIST aside, away from him (no further than
 * its grounds' ends), then goes back to what it was doing. With an apple in its
 * mouth it is running home already.
 * @param {Object|null} inst - Bug inst
 * @param {number} heroX - Where the hero landed (world X)
 */
export function onHeroLanded(inst, heroX) {
  if (!inst || !WATCHFUL.has(inst.state)) return
  if (Math.abs(heroX - inst.x) > HERO_LAND_SCARE) return
  const side = Math.sign(inst.x - heroX) || 1
  const away = groundSpot(inst, inst.x + side * HERO_DODGE_DIST)
  inst.bombCowerLeft = 0
  restHead(inst)
  runAside(inst, (away - inst.x) * side < DODGE_ROOM ? groundSpot(inst, heroX - side * HERO_DODGE_DIST) : away)
}

/**
 * The hero jumped up or came down at the burrow's mouth (mouthJumpReach px
 * past its lips at the most, on the ground there): down in the burrow the bug
 * does not come out for mouthHushMin..mouthHushMax s, and gets deeper into it.
 * @param {Object|null} inst - Bug inst
 * @param {number} heroX - The hero's world X
 * @param {number} footY - His feet's world Y
 */
export function onHeroJumped(inst, heroX, footY) {
  if (!inst || !UNDERGROUND.has(inst.state) || !isAtMouth(inst, heroX, footY, PARAMS.mouthJumpReach, PARAMS.mouthJumpReach)) return
  hush(inst, randomIn(PARAMS.mouthHushMin, PARAMS.mouthHushMax))
}

/**
 * Where the hero is this frame: at the burrow's mouth (mouthStandReach px past
 * its lips at the most, on the ground or bouncing on the mushroom there) he keeps the bug down in it, and
 * for mouthStandGone s after he has left.
 * @param {Object|null} inst - Bug inst
 * @param {number} heroX - The hero's world X
 * @param {number} footY - His feet's world Y
 */
export function onHeroNear(inst, heroX, footY) {
  if (!inst || !UNDERGROUND.has(inst.state) || !isAtMouth(inst, heroX, footY, PARAMS.mouthStandReach, PARAMS.mouthStandHigh)) return
  hush(inst, Math.max(inst.hushLeft, PARAMS.mouthStandGone))
}

/**
 * The bomb it fears (the one nearest its burrow) burst. Out in the open,
 * where it keeps watch, it flinches, presses itself to the ground and
 * freezes for bombCowerMin..bombCowerMax s (a crawler coming meanwhile is
 * met as always: see checkCrawler), then goes on with what it was doing.
 * Carrying an apple home it jerks towards the burrow and runs in; in the
 * tunnel it stays in a little while (bombHideMin..bombHideMax).
 * Already on its way in or out of the burrow, it carries on.
 * @param {Object|null} inst - Bug inst
 */
export function onBombBurst(inst) {
  if (!inst || inst.state === STATES.EMERGE || inst.state === STATES.SINK || inst.state === STATES.FLEE) return
  const hide = randomIn(PARAMS.bombHideMin, PARAMS.bombHideMax)
  if (UNDERGROUND.has(inst.state)) {
    inst.hideLeft = Math.max(inst.hideLeft, hide)
    inst.fled = true
    inst.state === STATES.PEEK && (inst.peek.phase = PEEK_PHASE.BACK)
    return
  }
  if (WATCHFUL.has(inst.state)) {
    cower(inst)
    return
  }
  !inst.carrying && inst.fruit && releaseApple(inst)
  retractTongue(inst)
  startle(inst)
  restHead(inst)
  inst.nextHide = hide
  inst.fled = true
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.FLEE
}

//
// The bug's behaviour, the ground under it, its motion and pose, its legs,
// then (out in the open) what it fears: the flower's water and a crawler
// eating near it. Its hiding time runs all the while it is underground.
//
function onUpdate(inst) {
  const dt = Math.min(MAX_FRAME_DT, inst.k.dt())
  //
  // A frame of no time moves nothing, and no pace is read off it (0 / 0).
  //
  if (dt <= 0) return
  inst.time += dt
  inst.breathAt += dt * BREATH_SPEED * (1 - (1 - NAP.breath.pace) * inst.nap.lids)
  updateNap(inst, dt)
  IN_CAVE.has(inst.state) && (inst.hideLeft -= dt)
  inst.hushLeft = Math.max(0, inst.hushLeft - dt)
  updateBehaviour(inst, dt)
  inst.state !== STATES.HUNT && inst.state !== STATES.WANDER && (inst.stalk = null)
  updateRear(inst, dt)
  updateFloor(inst, dt)
  updateTurn(inst, dt)
  updatePose(inst, dt)
  updateBody(inst, dt)
  updateLegs(inst, dt)
  updateTongue(inst, dt)
  chewApple(inst, dt)
  rollApples(inst, dt)
  rotLoose(inst, dt)
  if (inst.floor) return
  checkWater(inst)
  checkCrawler(inst, dt)
}
function updateBehaviour(inst, dt) {
  if ((inst.wary || inst.bombCowerLeft > 0) && WATCHFUL.has(inst.state)) return tickWary(inst, dt)
  updatePanic(inst)
  UNDERGROUND.has(inst.state) && (crawlerRunsOver(inst) || comesOutLate(inst)) && hideFromRun(inst)
  if (inst.perch.isOn && inst.state !== STATES.NAP) return tickGetDown(inst, dt)
  TUNNEL_ALERT.has(inst.state) && inst.hushLeft <= 0 && !inst.rushingOut && !inst.scared && findApple(inst) && rushOutOfTunnel(inst)
  switch (inst.state) {
    case STATES.REST: return tickRest(inst)
    case STATES.DESCEND: return tickDescend(inst, dt)
    case STATES.ASCEND: return tickAscend(inst, dt)
    case STATES.TUNNEL: return tickTunnel(inst, dt)
    case STATES.STORE: return tickStore(inst, dt)
    case STATES.EAT: return tickEat(inst, dt)
    case STATES.OUT: return tickOut(inst, dt)
    case STATES.DEEPER: return tickDeeper(inst, dt)
    case STATES.EMERGE: return tickEmerge(inst, dt)
    case STATES.HUNT: return tickHunt(inst, dt)
    case STATES.WANDER: return tickWander(inst, dt)
    case STATES.SINK: return tickSink(inst, dt)
    case STATES.APPLE: return tickApple(inst, dt)
    case STATES.GRAB: return tickGrab(inst, dt)
    case STATES.CARRY: return tickCarry(inst, dt)
    case STATES.FLEE: return tickFlee(inst, dt)
    case STATES.TO_DROP: return tickToDrop(inst, dt)
    case STATES.BITE: return tickBite(inst, dt)
    case STATES.DODGE: return tickDodge(inst, dt)
    case STATES.PEEK: return tickPeek(inst, dt)
    case STATES.TO_STUMP: return tickToStump(inst, dt)
    case STATES.NAP: return tickNap(inst, dt)
  }
}
function isAtMouth(inst, x, footY, reach, high) {
  return x >= inst.lipX1 - reach && x <= inst.lipX2 + reach && Math.abs(footY - inst.surfaceY) <= high
}
//
// Somebody is at the mouth: it does not come out for `sec` s, and goes back down if it was about to.
//
function hush(inst, sec) {
  inst.hushLeft = sec
  inst.fled = true
  DISTURBED.has(inst.state) && goDeeper(inst)
}
//
// Resting in the cave; an apple by the tree calls it out early unless it
// is hiding scared. It stays in while a crawler is too
// near for it to be back in time, and
// picks what to do next before it goes up. The hero is at the mouth, or has just
// jumped there: it gets deeper in, and stays there.
//
function tickRest(inst) {
  if (inst.hushLeft > 0) {
    Math.abs(inst.x - deepX(inst)) > DEEP_NEAR && goDeeper(inst)
    return
  }
  const apple = findApple(inst)
  apple && !inst.scared && (inst.hideLeft = Math.min(inst.hideLeft, APPLE_NOTICE_DELAY))
  if (inst.hideLeft > 0 || !isOutSafe(inst, OUT_SPARE)) return
  inst.scared = false
  inst.plan = findApple(inst) ? PLANS.APPLE : pickOutingPlan(inst)
  inst.rushingOut = inst.plan === PLANS.APPLE
  inst.peekWanted = inst.fled && !inst.rushingOut
  inst.peeked = false
  inst.fled = false
  inst.state = STATES.OUT
}
//
// Out of the shaft at its lip: on to the doorway, then off to its plan.
//
function tickEmerge(inst, dt) {
  if (tickRush(inst, dt) < 1) return
  if (inst.plan === PLANS.APPLE && claimApple(inst)) return
  setOut(inst)
}
//
// Walks to its hunting spot (on the shore facing the lake, or past the
// trampoline mushroom facing east), and catches midges until it has had
// enough, by the lake now nearer to the water, now farther from it.
//
function tickHunt(inst, dt) {
  if (claimApple(inst) || startToDrop(inst)) return
  inst.stateLeft -= dt
  if (inst.stateLeft <= 0 && !inst.stalk && inst.tongue.phase === TONGUE.IDLE) return startOuting(inst)
  if (tickStalk(inst, dt)) return
  inst.goalX = inst.huntX
  if (!walk(inst, dt, PARAMS.stroll)) return
  if (inst.facing !== inst.huntFacing) return startTurn(inst, inst.huntFacing)
  if (inst.turnT < 1 || inst.tongue.phase !== TONGUE.IDLE) return
  inst.standLeft -= dt
  if (inst.plan === PLANS.LAKE && inst.standLeft <= 0 && inst.chewLeft <= 0) return moveStand(inst)
  inst.tongue.waitLeft -= dt
  if (inst.tongue.waitLeft > 0 || inst.chewLeft > 0) return
  inst.tongue.waitLeft = randomIn(PARAMS.tongueWaitMin, PARAMS.tongueWaitMax)
  startStalk(inst)
}
//
// On to another spot by the lake: any one lakeStandApart px or more off this one.
//
function moveStand(inst) {
  const from = inst.huntX - inst.lakeX2
  const { lakeStandMin: min, lakeStandMax: max, lakeStandApart: apart } = PARAMS
  const below = Math.max(0, Math.min(from - apart, max) - min)
  const above = Math.max(0, max - from - apart)
  const at = Math.random() * (below + above)
  inst.huntX = inst.lakeX2 + (at < below ? min + at : from + apart + at - below)
  inst.standLeft = randomIn(PARAMS.standMin, PARAMS.standMax)
}
//
// Dashes from spot to spot round the tree's foot, now and then tasting
// the air with its tongue.
//
function tickWander(inst, dt) {
  if (claimApple(inst) || startToDrop(inst)) return
  inst.stateLeft -= dt
  if (inst.stateLeft <= 0 && !inst.stalk) return startOuting(inst)
  if (tickStalk(inst, dt)) return
  walk(inst, dt, PARAMS.stroll) && (inst.goalX = wanderGoal(inst))
  inst.flickLeft -= dt
  if (inst.flickLeft > 0 || inst.chewLeft > 0 || inst.tongue.phase !== TONGUE.IDLE) return
  inst.flickLeft = randomIn(FLICK_WAIT_MIN, FLICK_WAIT_MAX)
  if (Math.random() < STALK.stroll && startStalk(inst)) return
  flickTongue(inst)
}
//
// Off after something, if there is anything it can get at.
//
function startStalk(inst) {
  const found = Hunt.pick(huntLook(inst))
  if (!found) return false
  inst.stalk = { ...found, left: STALK.most, moves: STALK.moves, lookLeft: STALK.look, isThere: false, isShot: false }
  inst.dash.pauseLeft = 0
  return true
}
function huntLook(inst) {
  const { ants, midges, x, standAt, zoom, stump, bug, flower, lastMeal } = inst
  const drop = WaterFlower.isRipe(flower) ? WaterFlower.ripeSpot(flower) : null
  return { ants, midges, lastMeal, x, groundY: standAt(x), zoom, reach: PARAMS.tongueReach, ahead: bug.reach.raised * zoom, stump, drop, canStand: at => canStalkAt(inst, at) }
}
//
// Whether it may go there: on its grounds, off its burrow's mouth, home in time from there or no farther
// from home than it is already.
//
function canStalkAt(inst, x) {
  return x >= inst.standX && x <= inst.wanderX2 && besideMouth(inst, x) === x && isNearEnough(inst, x)
}
function isNearEnough(inst, x) {
  const doorX = inst.mouthX - DOOR_DX
  return Math.abs(x - doorX) <= Math.abs(inst.x - doorX) + STAY_BY || isSafeAt(inst, x, STRAY_SPARE)
}
//
// Whether what it is after is there no more.
//
function isPreyGone({ flower }, { prey, kind }) {
  if (kind !== Hunt.PREY.DROP) return Hunt.isGone(prey)
  return !WaterFlower.isRipe(flower) || !WaterFlower.ripeSpot(flower)
}
//
// After its prey (see STALK). Whether it is at it still.
//
function tickStalk(inst, dt) {
  const { stalk } = inst
  if (!stalk) return false
  if (inst.tongue.phase !== TONGUE.IDLE) return true
  if (stalk.isShot) {
    inst.chewLeft <= 0 && endStalk(inst)
    return true
  }
  stalk.left -= dt
  if (stalk.left <= 0 || isPreyGone(inst, stalk) || !isNearEnough(inst, stalk.x)) {
    endStalk(inst)
    return true
  }
  const { prey } = stalk
  inst.goalX = stalk.x
  const isAtSpot = stalk.isThere || walk(inst, dt, PARAMS.stroll)
  inst.turnT >= 1 && isInFront(inst, prey.x) ? aimHead(inst, prey) : restHead(inst)
  if (!isAtSpot) return true
  if (inst.facing !== stalk.facing) startTurn(inst, stalk.facing)
  if (inst.turnT < 1) return true
  stalk.isThere = true
  if (stalk.isUp && inst.rear.share < 1) return true
  stalk.lookLeft -= dt
  if (stalk.lookLeft > 0) return true
  isInReach(inst, prey) ? shootAt(inst, stalk) : moveStalk(inst)
  return true
}
function isInReach(inst, prey) {
  const mouth = mouthWorld(inst)
  return isInFront(inst, prey.x) && Math.hypot(prey.x - mouth.x, prey.y - mouth.y) <= PARAMS.tongueReach
}
//
// The prey is not where it was: to a new place for it, or it is given up.
//
function moveStalk(inst) {
  const { stalk } = inst
  const place = stalk.moves-- > 0 ? Hunt.placeFor(huntLook(inst), stalk.prey, stalk.kind) : null
  if (!place) return endStalk(inst)
  Object.assign(stalk, place, { lookLeft: STALK.look, isThere: false })
}
//
// Done with it: it hunts on from where it is.
//
function endStalk(inst) {
  inst.stalk = null
  inst.huntX = inst.x
  inst.huntFacing = inst.facing
  restHead(inst)
}
//
// Its front feet up on the stump, or down again (see REAR).
//
function updateRear(inst, dt) {
  const { rear, stalk } = inst
  const isUp = Boolean(stalk?.isUp && stalk.isThere)
  isUp && rear.share === 0 && (rear.way = stalk.facing > 0 ? rear.ways.left : rear.ways.right)
  rear.share = Math.max(0, Math.min(1, rear.share + (isUp ? dt / REAR.sec : -dt / REAR.down)))
}
function rearWay({ stump, standAt, zoom, bug }, side) {
  const edge = side > 0 ? stump.x1 : stump.x2
  const footY = standAt(edge)
  const corners = [
    { x: edge - side * REAR.before * zoom, y: footY },
    { x: edge, y: footY },
    { x: edge + side * REAR.tall * REAR.lean * zoom, y: footY - REAR.tall * zoom }
  ]
  const laid = { corners: side > 0 ? corners : corners.reverse(), isGroundLast: side < 0 }
  return {
    body: Way.createRound({ ...laid, ease: REAR.ease * zoom, high: Pose.middleHigh(bug.unit) * zoom }),
    feet: Way.createRound({ ...laid, ease: REAR.feet * zoom, high: 0 })
  }
}
//
// The run from the doorway to the lip; an apple in its mouth goes in with
// it (it leaves the level for the cave). Then down the wall.
//
function tickSink(inst, dt) {
  if (tickRush(inst, dt) < 1) return
  inst.hideLeft = inst.nextHide
  inst.carrying ? TreeFruit.removeForestCarriedFruit(inst.levelInst, inst.fruit) : inst.fruit && releaseApple(inst)
  startWall(inst, false)
  inst.state = STATES.DESCEND
}
//
// Down the shaft's wall and onto the cave's floor: with an apple on to the
// far end, without one to rest.
//
function tickDescend(inst, dt) {
  if (!walk(inst, dt, inst.panic ? PARAMS.dive : PARAMS.tunnel)) return
  leaveWall(inst)
  inst.state = inst.carrying ? STATES.TUNNEL : STATES.REST
}
//
// Up the shaft's wall to the lip, then the run to the doorway.
//
function tickAscend(inst, dt) {
  const peeking = inst.peekWanted && !inst.peeked
  peeking && (inst.goalX = wallXAt(inst.wall, peekS(inst)))
  if (!walk(inst, dt, PARAMS.climbOut)) return
  if (peeking) return startPeek(inst)
  leaveWall(inst)
  inst.rushingOut && (inst.hideLeft = 0)
  inst.rushingOut = false
  inst.peekWanted = false
  startRush(inst, inst.mouthX + inst.facing * DOOR_DX, PARAMS.climbOutHop)
  inst.state = STATES.EMERGE
}
//
// Its head just over the lip: it looks round for a while, then goes on out.
// A crawler near sends it down the wall to hide, and it comes up to look
// again. Moves along the wall at an even PARAMS.peekSpeed.
//
function startPeek(inst) {
  inst.peeked = true
  inst.peek.phase = PEEK_PHASE.LOOK
  inst.peek.left = randomIn(PARAMS.peekMin, PARAMS.peekMax)
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.PEEK
}
function tickPeek(inst, dt) {
  const { peek, wall } = inst
  inst.vx = 0
  inst.dash.active = false
  const danger = crawlerAround(inst, PARAMS.peekFearReach) || !isOutSafe(inst, 0)
  switch (peek.phase) {
    case PEEK_PHASE.LOOK:
      if (danger) {
        peek.phase = PEEK_PHASE.BACK
        return
      }
      peek.left -= dt
      if (peek.left > 0) return
      inst.goalX = wallXAt(wall, 0)
      inst.state = STATES.ASCEND
      return
    case PEEK_PHASE.BACK:
      if (!slideOnWall(inst, dt, peekS(inst) + PARAMS.peekDive)) return
      peek.phase = PEEK_PHASE.HIDE
      peek.left = randomIn(PARAMS.peekHideMin, PARAMS.peekHideMax)
      return
    case PEEK_PHASE.HIDE:
      peek.left -= dt
      peek.left <= 0 && (peek.phase = PEEK_PHASE.RISE)
      return
    case PEEK_PHASE.RISE:
      if (danger) {
        peek.phase = PEEK_PHASE.BACK
        return
      }
      if (!slideOnWall(inst, dt, peekS(inst))) return
      peek.phase = PEEK_PHASE.LOOK
      peek.left = randomIn(PARAMS.peekMin, PARAMS.peekMax)
  }
}
//
// How far along its way up the wall it stands when only its head shows over
// the lip: the mouth PARAMS.peekHeadOut over the ground.
//
function peekS(inst) {
  const mouthU = Way.sunkTo(inst.way, inst.surfaceY - PARAMS.peekHeadOut)
  return Math.min(inst.wall.total, mouthU + inst.bug.reach.low * inst.zoom - inst.wall.lipU)
}
//
// The wall x for a way-up progress s (0 at the lip, w.total at the floor).
//
function wallXAt(w, s) {
  return w.fromX + w.dir * (w.total - s)
}
//
// Slides along the wall to progress s; true once there.
//
function slideOnWall(inst, dt, s, speed = PARAMS.peekSpeed) {
  const w = inst.wall
  const cur = w.total - (inst.x - w.fromX) * w.dir
  const step = Math.sign(s - cur) * Math.min(Math.abs(s - cur), speed * dt)
  const x = wallXAt(w, cur + step)
  inst.vx = (x - inst.x) / dt
  inst.x = x
  return Math.abs(s - cur) <= ARRIVE_DIST
}
//
// Any crawler segment within reach of the bug, seen or not (it hears it
// through the ground).
//
function crawlerAround(inst, reach) {
  return Boolean(crawlerHead(inst)) && inst.predator.segments.some(seg => Math.abs(seg.x - inst.x) <= reach)
}
//
// Down the tunnel to the far end: its apple it stores in the pile or (the
// pile full) puts down and eats.
//
function tickTunnel(inst, dt) {
  inst.goalX = tunnelStopX(inst)
  if (!walk(inst, dt, PARAMS.tunnel) || inst.turnT < 1) return
  startPut(inst, inst.pile.length >= PILE_SIZE)
}
//
// Where it stops at the far end: its mouth (and the apple held in front of
// it) over the spot the apple goes to.
//
function tunnelStopX(inst) {
  return tunnelSpot(inst).x - (inst.bug.reach.low + inst.grips.right.ahead) * inst.zoom
}
//
// The pile's next place for the apple it brings; before the pile for one it
// eats.
//
function tunnelSpot(inst) {
  const count = inst.pile.length
  return count < PILE_SIZE ? pileSpot(inst, count, inst.fruit) : eatSpot(inst, inst.fruit)
}
function pileSpot(inst, i, fruit) {
  const { r } = fruit
  const slot = PILE_SLOTS[i]
  const x = inst.pileX + slot.dx * r
  const off = FruitBody.lieOff(fruit)
  return { x: x + off.x, y: floorY(inst.tunnelFloor, x) - r * (1 + slot.up) + APPLE_FLOOR_SINK + off.y }
}
function eatSpot(inst, fruit) {
  const x = inst.pileX + EAT_DX * fruit.r
  const off = FruitBody.lieOff(fruit)
  return { x: x + off.x, y: floorY(inst.tunnelFloor, x) - fruit.r + APPLE_FLOOR_SINK + off.y }
}
//
// Lowers its head and sets the apple down from its mouth to its spot.
//
function startPut(inst, eat) {
  const spot = eat ? eatSpot(inst, inst.fruit) : pileSpot(inst, inst.pile.length, inst.fruit)
  inst.put = { ...spot, eat }
  inst.stateLeft = PUT_DURATION
  inst.headTarget = HEAD_GRAB_DIP
  inst.state = STATES.STORE
}
function tickStore(inst, dt) {
  inst.stateLeft -= dt
  if (inst.stateLeft > 0) return
  const { fruit, put } = inst
  inst.carrying = false
  inst.fruit = null
  inst.put = null
  restHead(inst)
  if (put.eat) return startEat(inst, fruit, put)
  inst.pile.push({ fruit, x: put.x, y: put.y })
  inst.state = STATES.REST
}
function startEat(inst, fruit, spot) {
  inst.meal = lieInCave(inst, fruit, spot.x, spot.y, PUT_PACE)
  inst.eatX = inst.x
  inst.pull = 0
  AppleMeal.renew(inst.eating)
  AppleMeal.start(inst.eating, spot.x)
  inst.state = STATES.EAT
}
//
// Up to the apple, a bite, chewing, and after what is left of it wherever it has rolled; the last piece chewed, it rests.
//
function tickEat(inst, dt) {
  const { meal, eating } = inst
  if (!meal && !AppleMeal.isChewing(eating)) {
    restHead(inst)
    inst.state = STATES.REST
    return
  }
  const gap = meal && AppleMeal.isAiming(eating) ? stepToApple(inst, meal.fruit, dt) : 0
  AppleMeal.step(eating, meal?.fruit ?? null, gap, dt) && onPiece(inst)
  leanBack(inst, dt)
  inst.x = inst.eatX - inst.pull
  inst.vx = 0
  if (AppleMeal.isChewing(eating) || !inst.meal) tossHead(inst)
  else aimHead(inst, inst.meal)
}
//
// Its feet go after the apple, either way. Returns how far it still is from where it bites.
//
function stepToApple(inst, fruit, dt) {
  const lipsX = fruit.x - FruitBody.biteLine(fruit, EATER_ON_LEFT, inst.eating.left) + EAT.into
  const off = Math.max(inst.restX, lipsX - inst.bug.reach.low * inst.zoom) - inst.eatX
  const go = Math.sign(off) * Math.min(Math.abs(off), EAT.creep * dt)
  inst.eatX += go
  return Math.abs(off - go)
}
function leanBack(inst, dt) {
  const shot = AppleMeal.lungeShare(inst.eating)
  if (shot !== null) {
    inst.pull = inst.pullFrom * (1 - shot)
    return
  }
  const to = AppleMeal.isComingUp(inst.eating) ? 0 : EAT.pull
  inst.pull += (to - inst.pull) * Math.min(1, dt * EAT.ease)
  inst.pullFrom = inst.pull
}
function tossHead(inst) {
  inst.craneTarget = 0
  inst.headTarget = EAT.up - EAT.toss * AppleMeal.jawsAt(inst.eating) / MEAL_WAY.part
}
function onPiece(inst) {
  spillCrumbs(inst)
  inst.squashLoud = 1
  squashFood(inst)
  if (inst.eating.left > 0) return
  TreeFruit.forgetForestFruitBites(inst.k, inst.meal.fruit)
  inst.meal = null
}
//
// The piece in its mouth, whatever it does meanwhile; crumbs only down in its cave: they lie on the floor there.
//
function chewApple(inst, dt) {
  const { eating } = inst
  AppleCrumb.onUpdate(eating.crumbs, dt)
  if (!AppleMeal.chew(eating, dt)) return
  inst.floor && !inst.wall && spillCrumbs(inst)
  inst.squashLoud = CHEW_LOUD
  squashFood(inst)
}
function spillCrumbs(inst) {
  AppleMeal.spill(inst.eating, mouthWorld(inst))
}
function createMeal(inst) {
  const { k, levelInst: { treeApples }, deepColor } = inst
  const tint = k.rgb(TINT_FULL, TINT_FULL, TINT_FULL)
  shade(tint, null, deepColor, PARAMS.tunnelBugDark)
  return AppleMeal.create({ k, piece: TreeFruit.forestFruitPiece(k, treeApples.picture), groundAt: inst.caveFloorAt, way: MEAL_WAY, deep: EAT.spread, tint })
}
//
// An apple let go in its cave: from there on a body that rolls over the floor.
//
function lieInCave(inst, fruit, x, y, pace) {
  Object.assign(fruit, { x, y, isRolledFar: true, _restFloorY: inst.caveFloorAt(x) })
  FruitBody.push(fruit, pace)
  return { fruit, x, y, room: { x1: Math.min(x, inst.rollX), x2: inst.pileX + (PILE_SLOTS[1].dx - ROLL_GAP) * fruit.r } }
}
function rollApples(inst, dt) {
  inst.meal && rollApple(inst, inst.meal, dt)
  for (let i = 0; i < inst.loose.length; i++) {
    knockOn(inst, inst.loose[i])
    rollApple(inst, inst.loose[i], dt)
  }
}
function rollApple(inst, item, dt) {
  const { fruit, room } = item
  if (!FruitBody.isRolling(fruit)) return
  FruitBody.roll(fruit, dt, room, inst.caveFloorAt)
  FruitBody.isRolling(fruit) || FruitBody.settle(fruit)
  item.x = fruit.x
  item.y = fruit.y
}
//
// One lying in its way goes on before its snout.
//
function knockOn(inst, { fruit, room }) {
  if (!inst.floor || inst.wall || inst.turnT < 1 || inst.vx === 0) return
  const way = Math.sign(inst.vx)
  const ahead = (fruit.x - inst.x) * way - inst.bug.reach.low * inst.zoom
  const isStuck = way > 0 ? fruit.x >= room.x2 : fruit.x <= room.x1
  if (isStuck || Math.abs(ahead) > fruit.r || FruitBody.pace(fruit) * way >= Math.abs(inst.vx) * KNOCK_ON) return
  FruitBody.push(fruit, inst.vx * KNOCK_ON)
}
//
// Back to the foot of the shaft's left wall, its front just short of the
// wall, facing it; a short crouch, then up the wall in one jerk.
//
function tickOut(inst, dt) {
  inst.goalX = inst.mouthX1 + inst.frontReach
  if (!walk(inst, dt, inst.rushingOut ? PARAMS.tunnelRush : PARAMS.tunnel)) return
  if (inst.facing !== -1) return startTurn(inst, -1)
  if (inst.turnT < 1) return
  startWall(inst, true)
  inst.dash.active = false
  inst.dash.pauseLeft = PARAMS.climbOutCrouch
  inst.state = STATES.ASCEND
}
//
// Away from the mouth: backwards down the wall if it is on it, then along the
// cave to its far end, where it turns to face the way in and rests.
//
function goDeeper(inst) {
  restHead(inst)
  inst.rushingOut = false
  inst.peekWanted = false
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.DEEPER
}
function tickDeeper(inst, dt) {
  if (inst.wall) {
    if (slideOnWall(inst, dt, inst.wall.total, PARAMS.tunnelRush.speed)) {
      inst.wall = null
      inst.dark = PARAMS.tunnelBugDark
    }
    return
  }
  inst.goalX = deepX(inst)
  if (!walk(inst, dt, PARAMS.tunnelRush)) return
  if (inst.facing !== -1) return startTurn(inst, -1)
  inst.turnT >= 1 && (inst.state = STATES.REST)
}
function deepX(inst) {
  return inst.pileX - DEEP_PAD - inst.bug.reach.low * inst.zoom
}
//
// An apple fell up there: an apple it is putting down lands on its spot, one
// in its mouth it drops on the floor where it stands, a meal it leaves; then
// it runs back to the cave's left end fast and comes straight out for it.
//
function rushOutOfTunnel(inst) {
  inst.put ? finishPut(inst) : inst.carrying && dropInTunnel(inst)
  inst.meal && inst.loose.push(inst.meal)
  inst.meal = null
  restHead(inst)
  inst.rushingOut = true
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.OUT
}
//
// The apples left lying about its cave no more than LOOSE_MOST: the oldest
// one past them rots away over ROT_SEC s (kept for good, one more lay there
// with every apple that fell while it was busy below).
//
function rotLoose(inst, dt) {
  if (inst.loose.length <= LOOSE_MOST) return
  const oldest = inst.loose[0]
  oldest.rot = (oldest.rot ?? 0) + dt / ROT_SEC
  if (oldest.rot < 1) return
  TreeFruit.forgetForestFruitBites(inst.k, oldest.fruit)
  inst.loose.shift()
}
function finishPut(inst) {
  const { fruit, put } = inst
  put.eat ? inst.loose.push(lieInCave(inst, fruit, put.x, put.y, PUT_PACE)) : inst.pile.push({ fruit, x: put.x, y: put.y })
  inst.carrying = false
  inst.fruit = null
  inst.put = null
}
function dropInTunnel(inst) {
  const { fruit } = inst
  const { x, y } = letApple(inst)
  inst.loose.push(lieInCave(inst, fruit, x, y, inst.vx * KNOCK_ON))
  inst.carrying = false
  inst.fruit = null
}
//
// Runs for its apple (wherever it rolls), turns to face it if it came down
// behind it and grabs it once it is on the ground, rolling or not: out of its burrow it has it
// before the hero is down from the branch. It gives up if the apple is gone.
//
function tickApple(inst, dt) {
  const fruit = inst.fruit
  if (!isAppleFree(inst, fruit)) {
    releaseApple(inst)
    return startOuting(inst)
  }
  const dir = Math.sign(fruit.x - inst.x) || inst.facing
  inst.goalX = fruit.x - dir * (inst.bug.reach.low + FruitBody.gripOf(fruit, dir > 0 ? Math.PI : 0).ahead)
  if ((inst.goalX - inst.x) * dir > GRAB_NEAR) {
    walk(inst, dt, PARAMS.snatch)
    return
  }
  inst.vx = 0
  inst.dash.active = false
  if (inst.facing !== dir) return startTurn(inst, dir)
  inst.turnT >= 1 && TreeFruit.isForestFruitOnGround(fruit) && startGrab(inst)
}
function tickGrab(inst, dt) {
  inst.headTarget = HEAD_GRAB_DIP
  inst.stateLeft -= dt
  if (!isAppleFree(inst, inst.fruit)) {
    releaseApple(inst)
    return startOuting(inst)
  }
  //
  // Between its jaws already: it rolls no farther.
  //
  FruitBody.halt(inst.fruit)
  if (inst.stateLeft > 0) return
  inst.taken = { x: inst.fruit.x, y: inst.fruit.y, at: inst.time }
  inst.grips = { right: FruitBody.gripOf(inst.fruit, Math.PI), left: FruitBody.gripOf(inst.fruit, 0) }
  TreeFruit.carryForestFruit(inst.fruit)
  inst.carrying = true
  restHead(inst)
  inst.state = STATES.CARRY
}
function tickCarry(inst, dt) {
  goToDoor(inst, dt, inst.panic ? inst.bolt : PARAMS.run, randomIn(PARAMS.appleHideMin, PARAMS.appleHideMax))
}
function tickFlee(inst, dt) {
  goToDoor(inst, dt, inst.panic ? inst.bolt : PARAMS.flee, inst.nextHide)
}
//
// Asked to bite the flower's drop and one hangs full: off to it.
//
function startToDrop(inst) {
  if (!inst.dropBiteWanted || !WaterFlower.isRipe(inst.flower)) return false
  retractTongue(inst)
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.TO_DROP
  return true
}
//
// Hurries up to the drop, its mouth by it, and faces it; an apple comes
// first, and a drop gone (shaken loose) sends it off again.
//
function tickToDrop(inst, dt) {
  if (claimApple(inst)) return
  if (!inst.dropBiteWanted || !WaterFlower.isRipe(inst.flower)) return startOuting(inst)
  const drop = WaterFlower.ripeSpot(inst.flower)
  const dir = Math.sign(drop.x - inst.x) || inst.facing
  inst.goalX = drop.x - dir * (inst.bug.reach.raised * inst.zoom + drop.r * BITE_REACH)
  if (!walk(inst, dt, PARAMS.fetch)) return
  if (inst.facing !== dir) return startTurn(inst, dir)
  if (inst.turnT < 1) return
  inst.stateLeft = BITE_DURATION
  inst.dropBitten = false
  inst.state = STATES.BITE
}
//
// Head aimed at the drop, it bites it off; the water falling right by it
// then scares it into the burrow (checkWater).
//
function tickBite(inst, dt) {
  inst.stateLeft -= dt
  if (!inst.dropBitten) {
    aimHead(inst, WaterFlower.ripeSpot(inst.flower))
  }
  !inst.dropBitten && inst.stateLeft <= BITE_DURATION * (1 - BITE_AT) && biteDrop(inst)
  if (inst.stateLeft > 0) return
  restHead(inst)
  startOuting(inst)
}
function biteDrop(inst) {
  inst.dropBitten = true
  if (!WaterFlower.pierce(inst.flower)) return
  inst.dropBites += 1
  inst.dropBiteWanted = false
}
//
// Done with what it was doing out there: on to the next outing (lake,
// stroll or the stump) instead of going in.
//
function startOuting(inst) {
  inst.plan = pickOutingPlan(inst)
  setOut(inst)
}
function setOut(inst) {
  if (inst.plan === PLANS.LAKE || inst.plan === PLANS.FIELD) return startHunt(inst)
  if (inst.plan === PLANS.NAP) {
    inst.state = STATES.TO_STUMP
    return
  }
  inst.stateLeft = randomIn(PARAMS.wanderMin, PARAMS.wanderMax)
  inst.goalX = wanderGoal(inst)
  inst.state = STATES.WANDER
}
//
// An outing without an apple: to the stump to sleep (PARAMS.nap.share, when it may), past the trampoline (FIELD_SHARE, when there
// is one), over the lake (lakeShare of the rest) or a stroll.
//
function pickOutingPlan(inst) {
  if (inst.nap.wait <= 0 && isStumpCalm(inst) && Math.random() < PARAMS.nap.share) return PLANS.NAP
  if (isFieldSafe(inst) && Math.random() < FIELD_SHARE) return PLANS.FIELD
  return Math.random() < PARAMS.lakeShare ? PLANS.LAKE : PLANS.WANDER
}
//
// Off to hunt where the plan says: the lake's very edge facing west, or past
// the trampoline facing east.
//
function startHunt(inst) {
  const field = inst.plan === PLANS.FIELD
  inst.huntX = field ? nearHome(inst, inst.fieldTrampX + randomIn(FIELD_STAND_MIN, FIELD_STAND_MAX), STRAY_KEEP) : inst.standX
  inst.huntFacing = field ? 1 : -1
  inst.standLeft = randomIn(PARAMS.standMin, PARAMS.standMax)
  inst.stateLeft = randomIn(PARAMS.huntMin, PARAMS.huntMax)
  inst.state = STATES.HUNT
}
//
// To the side of the stump it is on, and up it; somebody coming near meanwhile, it finds something else to do.
//
function tickToStump(inst, dt) {
  if (claimApple(inst) || startToDrop(inst)) return
  if (!isStumpCalm(inst)) return startOuting(inst)
  const { perch, rear, x } = inst
  const side = x < stumpMiddle(inst) ? -1 : 1
  inst.goalX = perch.laid.beside[side]
  walk(inst, dt, PARAMS.stroll) && rear.share <= 0 && perch.share <= 0 && getOnStump(inst)
}
function stumpMiddle({ stump }) {
  return (stump.x1 + stump.x2) / 2
}
//
// Nobody up on the stump or near it, and time enough to be home before the centipede from there.
//
function isStumpCalm(inst) {
  if (!inst.perch.laid) return false
  const x = stumpMiddle(inst)
  return isSafeAt(inst, x, STRAY_KEEP + PARAMS.nap.downSec) && !crawlerNear(inst, x, PARAMS.nap.calmReach) && !someoneNear(inst, x, PARAMS.nap.calmReach)
}
function crawlerNear(inst, x, reach) {
  return Boolean(crawlerHead(inst)) && inst.predator.segments.some(seg => Math.abs(seg.x - x) <= reach)
}
//
// The hero or a runner bird within reach of the stump and no higher over it than NAP.high; null: none of them.
//
function someoneNear(inst, x, reach) {
  const isNear = at => Math.abs(at.x - x) <= reach && at.y >= inst.stump.y - NAP.high * inst.zoom
  const hero = inst.heroAt?.()
  if (hero && isNear(hero)) return hero
  return inst.runnersAt?.().find(isNear) ?? null
}
//
// From the ground onto its way over the stump: its feet keep their places, counted along that way from now on.
//
function getOnStump(inst) {
  const { perch, nap } = inst
  perch.isOn = true
  perch.side = 0
  perch.u = Way.onFloor(perch.laid.way, inst.x)
  perch.shift = perch.u - inst.x
  shiftFeet(inst, perch.shift)
  nap.lookLeft = randomIn(PARAMS.nap.lookMin, PARAMS.nap.lookMax)
  nap.left = randomIn(PARAMS.nap.sleepMin, PARAMS.nap.sleepMax)
  nap.wait = nap.lookLeft + nap.left + randomIn(PARAMS.nap.waitMin, PARAMS.nap.waitMax)
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.NAP
}
function shiftFeet({ legs }, by) {
  for (const leg of legs) {
    leg.footU += by
    leg.fromU += by
    leg.toU += by
  }
}
//
// Up to its place on the cut, a look round, then it sleeps till it has had enough, an apple falls or somebody comes.
//
function tickNap(inst, dt) {
  if (wakeFrom(inst) || claimApple(inst) || startToDrop(inst)) return
  const { perch, nap } = inst
  const gap = perch.laid.top[inst.facing] - perch.u
  if (Math.abs(gap) > ARRIVE_DIST) {
    perch.u += stride(inst, dt, PARAMS.nap.climb, gap)
    return
  }
  inst.vx = 0
  inst.dash.pauseLeft = 0
  nap.lookLeft -= dt
  if (nap.lookLeft > 0) return
  nap.left -= dt
  inst.liftTarget = PARAMS.bodyLift - NAP.drop
  inst.pitchTarget = 0
  restHead(inst)
  if (nap.left > 0) return
  newPose(inst)
  startOuting(inst)
}
//
// Somebody coming up to the stump: off from the centipede, home or aside, and aside from the hero or a bird. Whether it is.
//
function wakeFrom(inst) {
  const { x } = inst
  if (crawlerRunsOver(inst) || crawlerAround(inst, PARAMS.nap.wakeReach) || !isSafeAt(inst, x, PARAMS.nap.downSec)) {
    newPose(inst)
    fleeFromCrawler(inst)
    return true
  }
  const other = someoneNear(inst, x, PARAMS.nap.wakeReach)
  if (!other) return false
  newPose(inst)
  runAside(inst, groundSpot(inst, x + (Math.sign(x - other.x) || 1) * HERO_DODGE_DIST))
  return true
}
//
// Off the stump, on the side of what it is off to (chosen once): its eyes open first. On the ground there it goes on with it.
//
function tickGetDown(inst, dt) {
  const { perch, nap } = inst
  if (nap.lids > NAP.awake) {
    inst.vx = 0
    return
  }
  perch.side ||= Math.sign(aheadX(inst) - inst.x) || -1
  const gap = Way.onFloor(perch.laid.way, perch.laid.beside[perch.side]) - perch.u
  perch.u += stride(inst, dt, downMode(inst), gap)
  if (Math.abs(gap) > ARRIVE_DIST) return
  inst.x = Way.footX(perch.laid.way, perch.u)
  perch.isOn = false
  perch.shift = perch.u - inst.x
}
function aheadX(inst) {
  switch (inst.state) {
    case STATES.APPLE: return inst.fruit?.x ?? inst.mouthX
    case STATES.HUNT: return inst.huntX
    case STATES.DODGE:
    case STATES.WANDER: return inst.goalX
    default: return inst.mouthX
  }
}
function downMode(inst) {
  if (inst.panic) return inst.bolt
  return isHurried(inst) ? PARAMS.flee : PARAMS.nap.climb
}
function isHurried({ state }) {
  return HURRIED.has(state) || state === STATES.APPLE
}
//
// Its eyelids, and how long till it may sleep again.
//
function updateNap(inst, dt) {
  const { nap } = inst
  nap.wait -= dt
  nap.lids = isDozing(inst) ? Math.min(1, nap.lids + dt * NAP.shut) : Math.max(0, nap.lids - dt * (isHurried(inst) ? NAP.openHurried : NAP.open))
}
function isDozing({ state, nap }) {
  return state === STATES.NAP && nap.lookLeft <= 0
}
//
// Where it is over the stump (see NAP); off it again, its feet are counted by the world's x as before.
//
function updatePerch(inst, dt) {
  const { perch } = inst
  perch.share = Math.max(0, Math.min(1, perch.share + (perch.isOn ? dt : -dt) / NAP.ease))
  if (perch.isOn) {
    inst.x = Way.footX(perch.laid.way, perch.u)
    return
  }
  if (perch.share > 0 || !perch.shift) return
  shiftFeet(inst, -perch.shift)
  perch.shift = 0
}
//
// Runs to the doorway left of the burrow (from either side), faces the
// mouth and runs in without its usual pause, so it always goes down with
// its feet on the left wall; it stays in for `hide` seconds.
//
function goToDoor(inst, dt, mode, hide) {
  const side = -1
  inst.goalX = inst.mouthX + side * DOOR_DX
  const arrived = Math.abs(inst.goalX - inst.x) <= ARRIVE_DIST
  if (!arrived && !walk(inst, dt, mode)) return
  inst.vx = 0
  if (inst.facing !== -side) return startTurn(inst, -side)
  if (inst.turnT < 1) return
  retractTongue(inst)
  inst.nextHide = hide
  startRush(inst, side < 0 ? inst.mouthX1 : inst.mouthX2, inst.panic ? BOLT_IN_DURATION : RUN_IN_DURATION)
  inst.state = STATES.SINK
}
function startRush(inst, toX, dur) {
  inst.rush.t = 0
  inst.rush.dur = dur
  inst.rush.fromX = inst.x
  inst.rush.toX = toX
  inst.dash.active = false
  inst.dash.pauseLeft = 0
}
//
// Moves it along the run at an even speed; returns how far along it is
// (0..1).
//
function tickRush(inst, dt) {
  const { rush } = inst
  rush.t = Math.min(1, rush.t + dt / rush.dur)
  const x = rush.fromX + (rush.toX - rush.fromX) * rush.t
  inst.vx = (x - inst.x) / dt
  inst.x = x
  return rush.t
}
//
// Onto the shaft's wall (down from the lip, or up from the cave's floor):
// its usual walk, along the way round the lip, down the wall and round the
// shaft's foot (see WAY_LEAVE). While it is on it inst.x only counts how far
// it has walked; where it is on the way is inst.u.
//
function startWall(inst, up) {
  const footX = inst.mouthX1 + inst.frontReach
  const lipU = inst.mouthX1
  const total = Way.onFloor(inst.way, footX) - lipU
  inst.wall = { up, dir: inst.facing, footX, lipU, total, fromX: inst.x, fromU: up ? lipU + total : lipU }
  inst.floor = inst.tunnelFloor
  inst.goalX = inst.x + inst.facing * total
  updateFloor(inst, 0)
}
//
// Off the wall: on the cave's floor at the foot of the wall it came down
// (in the cave's dark), or on the ground at the lip it climbed to.
//
function leaveWall(inst) {
  const { wall } = inst
  inst.wall = null
  wall.up && (inst.peekWanted = false)
  inst.floor = wall.up ? null : inst.tunnelFloor
  inst.x = wall.up ? wall.lipU : wall.footX
  inst.goalX = inst.x
  inst.dark = wall.up ? 0 : PARAMS.tunnelBugDark
  updateFloor(inst, 0)
}
function startGrab(inst) {
  inst.stateLeft = GRAB_DURATION
  inst.state = STATES.GRAB
}
//
// The first free apple falling or lying by the tree it can fetch in time.
//
function findApple(inst) {
  return inst.levelInst.treeFruitSpots?.find(fruit => isAppleFree(inst, fruit) && isSafeAt(inst, fruit.x, APPLE_SPARE)) ?? null
}
//
// Not taken by anyone, and not farther off than it goes for one.
//
function isAppleFree(inst, fruit) {
  return Boolean(fruit) && !fruit.attached && !fruit.removed && !fruit.carried && !TreeFruit.isForestFruitFading(fruit) &&
    fruit.x >= inst.appleX1 && fruit.x <= inst.appleX2
}
//
// Notices an apple: drops its tongue, turns at once and runs for it.
//
function claimApple(inst) {
  const fruit = findApple(inst)
  if (!fruit) return false
  inst.fruit = fruit
  retractTongue(inst)
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.APPLE
  return true
}
function releaseApple(inst) {
  inst.fruit = null
}
//
// The flower's water falling on it (it bursts on its back) or down by it, PARAMS.waterSplash px off at the most: the bug jerks, drops what it
// carries and bolts into the burrow as fast as it ever can, to stay there for long. Water that comes down farther off it does not mind.
//
function checkWater(inst) {
  if (inst.state === STATES.SINK || inst.state === STATES.FLEE) return
  const water = WaterFlower.fallingWater(inst.flower)
  if (!water) return
  const off = offBody(inst, water)
  if (off > (isOverBody(inst, water) ? PARAMS.waterHit : PARAMS.waterSplash)) return
  off <= 0 && WaterFlower.burstFallingWater(inst.flower)
  inst.carrying && throwApple(inst)
  inst.fruit && releaseApple(inst)
  retractTongue(inst)
  inst.panic = true
  inst.isSoaked = true
  startle(inst)
  inst.scared = true
  inst.fled = true
  inst.nextHide = PARAMS.scaredHide
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.FLEE
}
//
// The apple out of its mouth, down onto the ground.
//
function throwApple(inst) {
  const { x, y } = letApple(inst)
  TreeFruit.dropForestCarriedFruit(inst.fruit, x, y)
  inst.carrying = false
}
//
// Where the apple is as its jaws let go of it, turned as they held it.
//
function letApple(inst) {
  const head = headFrame(inst)
  inst.fruit.angle = (inst.fruit.angle ?? 0) + head.a
  return heldAt(inst, head)
}
//
// Where the apple in its mouth is: what is left of it on the side it faces is between its jaws.
//
function heldAt(inst, head) {
  const lips = headPoint(inst, inst.bug.lips)
  const { ahead, drop } = gripNow(inst)
  return framePoint(inst, head, { x: lips.x + ahead, y: lips.y + drop + inst.fruit.r * APPLE_HOLD_DROP })
}
function gripNow(inst) {
  return sideOf(inst) > 0 ? inst.grips.right : inst.grips.left
}
//
// It hops where it stands; facing away from the burrow it whips round to it
// instead, a turn it is in the middle of done as fast.
//
function startle(inst) {
  const side = Math.sign(inst.x - inst.mouthX) || 1
  inst.hop = STARTLE_HOP
  const turnFor = inst.panic ? PARAMS.turnBolt : PARAMS.turnHurried
  if (inst.turnT < 1) {
    inst.turnFor = turnFor
    return
  }
  if (inst.facing !== -side) return startTurn(inst, -side, turnFor)
  inst.pitchEase.v = STARTLE_NOSE_UP * POSE_RATE * Math.E
}
//
// Whether the water is going to come down right on it.
//
function isOverBody(inst, { x, r }) {
  const { x1, x2 } = inst.bug.box
  const from = inst.x + Math.min(inst.f * x1, inst.f * x2)
  const to = inst.x + Math.max(inst.f * x1, inst.f * x2)
  return x + r > from && x - r < to
}
//
// How far from its body the water is, 0 or less: on it.
//
function offBody(inst, water) {
  const { box } = inst.bug
  const bodyY = inst.groundY - inst.lift
  const xa = inst.x + inst.f * box.x1
  const xb = inst.x + inst.f * box.x2
  const nx = Math.max(Math.min(xa, xb), Math.min(water.x, Math.max(xa, xb)))
  const ny = Math.max(bodyY + box.y1, Math.min(water.y, inst.groundY))
  return Math.hypot(water.x - nx, water.y - ny) - water.r
}
//
// A crawler it can see (in front of it only; one behind its back does not
// exist for it) coming closer: it stops, then presses itself to the ground,
// then runs into the burrow; at once if it is close, closing in fast or just
// came into sight near, is running to the lake past it, or could be at its
// burrow before it.
//
function checkCrawler(inst, dt) {
  if (!WATCHFUL.has(inst.state)) {
    inst.wary = null
    inst.bombCowerLeft = 0
    inst.crawlerDist = null
    return
  }
  const dist = seenCrawlerDist(inst)
  const prev = inst.crawlerDist
  inst.crawlerDist = dist
  const sudden = dist !== null && dist <= PARAMS.crawlerCrouchReach &&
    (prev === null || (prev - dist) / dt > PARAMS.crawlerSuddenSpeed)
  if (sudden || crawlerRunsOver(inst) || crawlerAround(inst, CRAWLER_NEAR_FEAR) || !isSafeAt(inst, inst.x, 0)) return fleeFromCrawler(inst)
  comeNearer(inst)
  if (dist === null || dist > PARAMS.crawlerFreezeReach) {
    inst.wary && newPose(inst)
    inst.wary = null
    return
  }
  inst.wary = dist <= PARAMS.crawlerCrouchReach ? WARY.CROUCH : WARY.FREEZE
}
function fleeFromCrawler(inst) {
  inst.wary = null
  inst.bombCowerLeft = 0
  restHead(inst)
  if (runFromCrawler(inst)) return
  inst.fruit && releaseApple(inst)
  retractTongue(inst)
  startle(inst)
  inst.fled = true
  inst.nextHide = randomIn(PARAMS.hideMin, PARAMS.hideMax)
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.FLEE
}
//
// With the centipede between it and its burrow's door it runs from it instead, as
// long as there is room; whether it does.
//
function runFromCrawler(inst) {
  const head = crawlerHead(inst)
  const home = inst.mouthX - DOOR_DX - inst.x
  if (!head || (head.x - inst.x) * home <= 0 || Math.abs(head.x - inst.x) > Math.abs(home) + DODGE_ROOM) return false
  if (inst.state === STATES.DODGE) return true
  const away = strollSpot(inst, inst.x + Math.sign(inst.x - head.x) * CRAWLER_RUN_DIST)
  if (Math.abs(away - inst.x) < DODGE_ROOM) return false
  runAside(inst, away)
  return true
}
//
// Off to a spot at once with a little start, and back to its hunting, its
// stroll or the apple it was after when it has stood there a while.
//
function runAside(inst, goalX) {
  const wasAtApple = Boolean(inst.fruit)
  wasAtApple && releaseApple(inst)
  retractTongue(inst)
  inst.state !== STATES.DODGE && (inst.dodgeBack = wasAtApple ? STATES.APPLE : inst.state === STATES.HUNT ? STATES.HUNT : STATES.WANDER)
  inst.hop = STARTLE_HOP
  inst.goalX = goalX
  inst.dodgeLeft = DODGE_WAIT
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  inst.state = STATES.DODGE
}
//
// The nearest place to an X it goes to on its strolls.
//
function strollSpot(inst, x) {
  return besideMouth(inst, Math.max(inst.wanderX1, Math.min(inst.wanderX2, x)))
}
//
// The nearest place to an X it can run to: from the lake's edge on, up to the right big tree.
//
function groundSpot(inst, x) {
  return besideMouth(inst, Math.max(inst.lakeX2 + PARAMS.lakeStandMin, Math.min(inst.runX2, x)))
}
//
// Stands still, its tongue in, pressed to the ground when the crawler is
// closer or a bomb has just burst. When the bomb's scare is over (and no
// crawler holds it) it takes a new pose and goes on.
//
function tickWary(inst, dt) {
  const cowering = inst.bombCowerLeft > 0
  inst.bombCowerLeft = Math.max(0, inst.bombCowerLeft - dt)
  cowering && inst.bombCowerLeft === 0 && !inst.wary && newPose(inst)
  inst.vx = 0
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  retractTongue(inst)
  inst.liftTarget = PARAMS.bodyLift - (inst.wary === WARY.CROUCH || inst.bombCowerLeft > 0 ? PARAMS.crouchDrop : 0)
  inst.pitchTarget = 0
  restHead(inst)
}
//
// A bomb burst near it out in the open: a flinch, then it crouches and
// freezes (tickWary) for a while.
//
function cower(inst) {
  inst.bombCowerLeft = randomIn(PARAMS.bombCowerMin, PARAMS.bombCowerMax)
  inst.hop = STARTLE_HOP
  inst.dash.active = false
  inst.dash.pauseLeft = 0
  retractTongue(inst)
}
//
// Whether a world x lies in front of the bug (the way it faces).
//
function isInFront(inst, x) {
  return (x - inst.x) * inst.facing >= 0
}
//
// How far the nearest crawler segment in front of it is; null when none is
// (no crawler out, or all of it behind the bug).
//
function seenCrawlerDist(inst) {
  if (!crawlerHead(inst)) return null
  let best = null
  for (const seg of inst.predator.segments) {
    if (!isInFront(inst, seg.x)) continue
    const d = Math.abs(seg.x - inst.x)
    best = best === null ? d : Math.min(best, d)
  }
  return best
}
//
// Whether the crawler runs to the lake and has yet to go by it, or by its
// burrow while it is down there (see LAKE_RUN_FEAR).
//
function crawlerRunsOver(inst) {
  const head = Predator.isRunningToLake(inst.predator) ? crawlerHead(inst) : null
  if (!head) return false
  const left = head.x - (UNDERGROUND.has(inst.state) ? inst.mouthX : inst.x)
  return left > 0 && left < LAKE_RUN_FEAR
}
//
// How long it needs from x, turned to `facing`, till all of it is in its burrow,
// going by `way` (HOME): round towards the doorway, there, round to the mouth
// if it came from the right, in, and its tail after it.
//
function homeSec(inst, x, facing, way) {
  const gap = inst.mouthX - DOOR_DX - x
  const dir = Math.abs(gap) > ARRIVE_DIST ? Math.sign(gap) : facing
  const turns = (facing === dir ? 0 : 1) + (dir > 0 ? 0 : 1)
  return turns * way.turn + Math.abs(gap) / way.pace + way.runIn + TAIL_IN / way.tail + FRAMES_LOST + way.pace / PICK_UP
}
//
// The same from where it is now, a turn it is in the middle of finished first.
//
function homeSecNow(inst, way) {
  return (1 - inst.turnT) * way.turn + homeSec(inst, inst.x, inst.facing, way)
}
//
// How long till the crawler is over its burrow (its lips, and the doorway it
// stands in before it runs in).
//
function crawlerSec(inst, atWorst) {
  if (inst.isCrawlerAsleep?.()) return Infinity
  const doorX = inst.mouthX - DOOR_DX + inst.bug.box.x1 * inst.zoom
  return Predator.secTo(inst.predator, doorX, inst.lipX2, atWorst)
}
//
// The longest it may need home from x: about to turn away from its burrow, a
// turn it has to finish first.
//
function homeSecMost(inst, x) {
  const facing = Math.sign(x - inst.mouthX + DOOR_DX) || -1
  return homeSec(inst, x, facing, HOME.BOLT) + HOME.BOLT.turn + HOME_MARGIN
}
//
// Whether it could still be home in time from x, with `spare` s left.
//
function isSafeAt(inst, x, spare) {
  return crawlerSec(inst, true) >= homeSecMost(inst, x) + spare
}
function isOutSafe(inst, spare) {
  return isSafeAt(inst, inst.mouthX - DOOR_DX, spare)
}
function isFieldSafe(inst) {
  return inst.fieldTrampX !== null && isSafeAt(inst, inst.fieldTrampX + FIELD_STAND_MIN, STRAY_KEEP)
}
//
// On its way out with the crawler too near by now: back down (peeking, it ducks
// by itself: tickPeek).
//
function comesOutLate(inst) {
  return (inst.state === STATES.OUT || inst.state === STATES.ASCEND) && !isOutSafe(inst, 0)
}
//
// The spot nearest to x it would be home in time from, with `spare` s left.
//
function nearHome(inst, x, spare) {
  const doorX = inst.mouthX - DOOR_DX
  const side = Math.sign(x - doorX) || -1
  const rest = homeSecMost(inst, doorX + side) + spare
  const reach = Math.max(0, crawlerSec(inst, true) - rest) * HOME.BOLT.pace
  return doorX + side * Math.min(Math.abs(x - doorX), reach)
}
//
// The crawler coming nearer, hunting or strolling too far off it draws nearer
// to its burrow in good time, so that it need not run.
//
function comeNearer(inst) {
  const isHunting = inst.state === STATES.HUNT
  if (!isHunting && inst.state !== STATES.WANDER) return
  const goal = isHunting ? inst.huntX : inst.goalX
  if (isSafeAt(inst, goal, STRAY_SPARE)) return
  const x = besideMouth(inst, nearHome(inst, goal, STRAY_KEEP))
  if (Math.abs(x - goal) <= ARRIVE_DIST) return
  isHunting ? inst.huntX = x : inst.goalX = x
  retractTongue(inst)
  inst.dash.pauseLeft = 0
}
//
// On its way home: whether it has to bolt (then it does till it is in), and how
// fast, so as to be in before the crawler is there; from the flower's water at its utmost.
//
function updatePanic(inst) {
  if (!HOMEWARD.has(inst.state)) {
    inst.panic = false
    inst.isSoaked = false
    return
  }
  const left = crawlerSec(inst, false)
  if (!inst.panic) {
    if (!crawlerRunsOver(inst) && left > homeSecNow(inst, HOME.CALM) + PANIC_SPARE) return
    inst.panic = true
    inst.dash.active = false
    inst.dash.pauseLeft = 0
    inst.turnFor = Math.min(inst.turnFor, PARAMS.turnBolt)
    inst.state === STATES.SINK && (inst.rush.dur = BOLT_IN_DURATION)
  }
  const { speed, speedMost } = PARAMS.bolt
  const run = Math.abs(inst.mouthX - DOOR_DX - inst.x)
  const rest = homeSecNow(inst, HOME.BOLT) - run / HOME.BOLT.pace
  const spare = left - rest - PANIC_SPARE
  inst.bolt.speed = spare > 0 && !inst.isSoaked ? Math.max(speed, Math.min(speedMost, run / spare / DASH_PACE)) : speedMost
}
//
// Down in the burrow as the crawler comes running over it: it gets deeper in and
// stays there a while after, then looks out before it comes.
//
function hideFromRun(inst) {
  inst.hideLeft = Math.max(inst.hideLeft, PARAMS.hideMin)
  inst.fled = true
  DISTURBED.has(inst.state) && goDeeper(inst)
}
//
// A stroll spot, never over its own burrow's mouth, kept out of a crawler's
// fear reach on the bug's own side of where its head is.
//
function wanderGoal(inst) {
  const x = besideMouth(inst, nearHome(inst, randomIn(inst.wanderX1, inst.wanderX2), STRAY_KEEP))
  const head = crawlerHead(inst)
  if (!head) return x
  const side = Math.sign(inst.x - head.x) || -1
  const edge = head.x + side * CRAWLER_NEAR_FEAR
  return side < 0 ? Math.min(x, edge) : Math.max(x, edge)
}
//
// A spot over the burrow's mouth put on its nearer side.
//
function besideMouth(inst, x) {
  if (x <= inst.lipX1 || x >= inst.lipX2) return x
  return x < inst.mouthX ? inst.lipX1 : inst.lipX2
}
//
// The centipede's head while it is out and shown (null otherwise).
//
function crawlerHead(inst) {
  const pred = inst.predator
  if (!pred?.segments?.length || pred.obj?.hidden) return null
  return pred.segments[0]
}
//
// Dashing aside from where the hero landed; then back to its hunt or stroll.
//
function tickDodge(inst, dt) {
  if (inst.dodgeBack !== STATES.APPLE && claimApple(inst)) {
    inst.dodgeBack = null
    return
  }
  if (!walk(inst, dt, PARAMS.flee)) return
  inst.dodgeLeft -= dt
  if (inst.dodgeLeft > 0) return
  inst.state = inst.dodgeBack === STATES.HUNT ? STATES.HUNT : STATES.WANDER
  inst.dodgeBack = null
  inst.state === STATES.WANDER && (inst.goalX = wanderGoal(inst))
}
//
// The ground under it: outside the rounded line of the ground, in the
// tunnel its floor (a slope slows it). inst.u is where its middle is along
// what it walks on: the world x outside, on from there along the burrow's way;
// inst.onWay how much it lies along that way and not on the open ground.
//
function updateFloor(inst, dt) {
  const { wall, floor, way } = inst
  const toWay = floor || inst.state === STATES.SINK || inst.state === STATES.EMERGE
  inst.onWay = floor ? 1 : Math.max(0, Math.min(1, inst.onWay + (toWay ? dt / (inst.panic ? BOLT_IN_DURATION : RUN_IN_DURATION) : -dt / WAY_LEAVE)))
  inst.slopeCos = 1
  if (wall) {
    inst.u = wall.fromU + inst.x - wall.fromX
    Way.placeAt(way, inst.u, way.high, inst.wayScratch)
    inst.dark = PARAMS.tunnelBugDark * Math.min(1, Math.max(0, inst.wayScratch.y - inst.surfaceY) / WALL_DARK_DEPTH)
    return
  }
  if (floor) {
    inst.u = Way.onFloor(way, inst.x)
    inst.groundY = floorY(floor, inst.x)
    inst.slopeCos = Math.cos(Math.atan2(floorY(floor, inst.x + SLOPE_SPAN) - floorY(floor, inst.x - SLOPE_SPAN), SLOPE_SPAN * 2))
    return
  }
  updatePerch(inst, dt)
  inst.u = inst.perch.isOn ? inst.perch.u : inst.x + inst.perch.shift
  WalkLine.follow(inst.ground, inst.x, BODY_REACH)
  WalkLine.at(inst.ground, inst.x, inst.groundScratch)
  inst.groundY = inst.groundScratch.y
}
//
// The ground line's surface under a world X (raycast), flat where it has
// nothing; before the left tree's trunk, whose foot is painted lower than that line, as low.
//
function surfaceAt(inst, x) {
  const standY = inst.standAt(x)
  const line = inst.groundLine ? GroundLine.surfaceY(inst.groundLine, x, standY) : standY
  const near = Math.max(0, Math.min(1, 1 - (Math.abs(x - inst.treeX) / inst.zoom - TRUNK_FOOT.half) / TRUNK_FOOT.out))
  return line + (standY + TRUNK_FOOT.down * inst.zoom - line) * near * near * (3 - 2 * near)
}
//
// Height of a walking line (points left to right) at x, flat past its ends.
//
function floorY(floor, x) {
  const i = floor.findIndex(p => p.x >= x)
  if (i === 0) return floor[0].y
  if (i < 0) return floor[floor.length - 1].y
  const a = floor[i - 1]
  const b = floor[i]
  return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x)
}
//
// Motion: dashes towards the goal (turning sharply first if it lies behind),
// a pause and a new pose after each. True once it stands at the goal. Up
// on the ground it never goes past its shore spot into the lake; the cave
// below may reach further left.
//
function walk(inst, dt, mode) {
  const isPaused = inst.dash.pauseLeft > 0
  !inst.floor && !isPaused && (inst.goalX = Math.max(inst.standX, inst.goalX))
  const gap = inst.goalX - inst.x
  inst.x += stride(inst, dt, mode, gap)
  return !isPaused && Math.abs(gap) <= ARRIVE_DIST
}
//
// How far a frame of it brings it over a gap (px along what it walks on, to the right).
//
function stride(inst, dt, mode, gap) {
  const { dash } = inst
  const before = Math.abs(inst.vx)
  inst.vx = 0
  if (dash.pauseLeft > 0) {
    dash.pauseLeft = Math.max(0, dash.pauseLeft - dt)
    return 0
  }
  if (Math.abs(gap) <= ARRIVE_DIST) return 0
  const dir = Math.sign(gap)
  if (dir !== inst.facing) {
    startTurn(inst, dir)
    return 0
  }
  if (inst.turnT < 1) return 0
  if (!dash.active) {
    dash.active = true
    dash.t = 0
    dash.dur = randomIn(mode.dashMin, mode.dashMax)
  }
  dash.t += dt
  const u = Math.min(1, dash.t / dash.dur)
  const start = mode.dashStart ?? 0
  const speed = mode.speed * inst.slopeCos
  const pace = Math.min(speed * dashPace(start + (1 - start) * u), before + (mode.pickUp ?? PICK_UP) * dt)
  const step = Math.min(Math.abs(gap), pace * dt)
  inst.vx = dir * step / dt
  if (u < 1 && Math.abs(gap) - step > ARRIVE_DIST) return dir * step
  dash.active = false
  dash.pauseLeft = randomIn(mode.pauseMin, mode.pauseMax)
  newPose(inst)
  return dir * step
}
//
// Its pace over a dash (u: how much of it is gone), as a share of its peak.
//
function dashPace(u) {
  const ramp = Math.min(1, Math.min(u, 1 - u) / DASH_RAMP)
  return DASH_PACE * Math.sin(ramp * QUARTER_TURN)
}
function newPose(inst) {
  inst.liftTarget = PARAMS.bodyLift + randomIn(-POSE_LIFT_RANGE, POSE_LIFT_RANGE)
  inst.pitchTarget = randomIn(-POSE_PITCH_RANGE, POSE_PITCH_RANGE)
  inst.headTarget = randomIn(-HEAD_RANGE, HEAD_RANGE)
}
//
// Round to the other way; a turn it is in the middle of is finished first.
//
function startTurn(inst, dir, turnFor = turnSec(inst)) {
  if (inst.turnT < 1) return
  inst.facing = dir
  inst.turnT = 0
  inst.turnFor = turnFor
  inst.bend.swapped = inst.pairs.map(() => false)
  inst.dash.active = false
}
function turnSec(inst) {
  if (inst.panic || inst.state === STATES.APPLE) return PARAMS.turnBolt
  return HURRIED.has(inst.state) ? PARAMS.turnHurried : PARAMS.turnDuration
}
function updateTurn(inst, dt) {
  if (inst.turnT >= 1) return
  inst.turnT = Math.min(1, inst.turnT + dt / inst.turnFor)
}
//
// The turn (see TURN_R) for its body's line as it lies now: how far its neck's
// joint has gone round the bend and on (q), how near the viewer that is (z),
// how much of the way all of it has shifted so its middle ends where it was
// (drift), and how far round its head is: from its side to its front (yaw 0 to
// a quarter turn), then on to its other side, the same views mirrored.
//
function layTurn(inst) {
  const { bend, pose: { line, joint }, facing } = inst
  if (inst.turnT >= 1) {
    inst.yaw = 0
    inst.f = facing
    return
  }
  let tail = joint.x
  for (let i = 0; i < line.length; i++) tail = Math.min(tail, line[i].x)
  const u = Math.pow(inst.turnT, TURN_EASE)
  const way = TURN_ARC + joint.x - tail
  bend.q = way * u
  bend.pace = way / inst.turnFor
  bend.drift = -(tail + joint.x) * u
  const round = Math.min(Math.PI, bend.q / TURN_R)
  bend.z = TURN_R * (1 - Math.cos(round))
  const ahead = round + TURN_HEAD_LEAD * Math.sin(round)
  const flipped = ahead >= QUARTER_TURN
  inst.yaw = flipped ? Math.PI - ahead : ahead
  inst.f = (flipped ? facing : -facing) * Math.max(TURN_MIN_F, Math.cos(inst.yaw))
  swapLegs(inst)
}
//
// Where a place of its body `x` local px ahead of its middle is: `along`
// (local px, to the right in the world) from its middle, `far` px farther off
// than its head, headed `c` to the right and `s` towards the viewer (a unit
// vector), and whether it has come round to the new way yet.
//
function spotOf(inst, x) {
  const { facing, bend, pose: { joint } } = inst
  if (inst.turnT >= 1) return { along: facing * x, far: 0, c: facing, s: 0, turned: true }
  const q = bend.q - (joint.x - x)
  const round = Math.max(0, Math.min(Math.PI, q / TURN_R))
  const c = Math.cos(round)
  const s = Math.sin(round)
  return {
    along: -facing * (joint.x + TURN_R * s + (q - round * TURN_R) * c + bend.drift),
    far: bend.z - TURN_R * (1 - c),
    c: -facing * c,
    s,
    turned: round > QUARTER_TURN
  }
}
//
// How far to the right the side of it that is seen faces there (0 seen right
// from its side, -1 or 1 from its front).
//
function flankOf(inst, spot) {
  return (spot.turned ? -1 : 1) * inst.facing * spot.s
}
//
// The place `across` local px to the right of a spot of its body and y down,
// with which way (`side`) it is headed there.
//
function spotPlace(inst, spot, across, y) {
  const place = placeOf(inst, spot.along + across, y - spot.far * FAR_LIFT)
  place.side = Math.sign(spot.c) || inst.facing
  return place
}
//
// As the body comes round at a pair of its legs, the one nearer the viewer
// becomes the farther one: each takes the other's foot where it stands.
//
function swapLegs(inst) {
  const { pairs, bend } = inst
  for (let i = 0; i < pairs.length; i++) {
    const [near, far] = pairs[i]
    if (bend.swapped[i] || !spotOf(inst, (near.hip.x + far.hip.x) / 2).turned) continue
    bend.swapped[i] = true
    const foot = footOf(near)
    Object.assign(near, footOf(far))
    Object.assign(far, foot)
  }
}
function footOf({ footU, footLift, stepping, stepT, fromU, toU }) {
  return { footU, footLift, stepping, stepT, fromU, toU }
}
//
// Its pace along its own line, turning round or not (px/s).
//
function paceOf(inst) {
  return inst.turnT < 1 ? inst.bend.pace : Math.abs(inst.vx)
}
//
// Height and pitch go over to the pose with no jerk, the head snaps to it; going,
// it leans its nose down, a startle hop falls back, shooting its tongue it
// crouches with its nose up.
//
function updatePose(inst, dt) {
  const shooting = inst.tongue.phase !== TONGUE.IDLE && inst.tongue.shot
  const lean = (isGoing(inst) ? GOING_LEAN : 0) + (shooting ? SHOT_NOSE_UP : 0)
  inst.hop = Math.max(0, inst.hop - dt * HOP_FALL)
  easeTo(inst.liftEase, inst.liftTarget + inst.hop - (shooting ? SHOT_CROUCH : 0), POSE_RATE, dt)
  easeTo(inst.pitchEase, inst.pitchTarget + lean, POSE_RATE, dt)
  inst.lift = inst.liftEase.at
  inst.pitch = inst.pitchEase.at
  inst.head += (inst.headTarget - inst.head) * Math.min(1, dt * HEAD_SNAP)
  inst.crane += (inst.craneTarget - inst.crane) * Math.min(1, dt * HEAD_SNAP)
}
//
// A value brought to where it should be by a spring that never swings past it: it
// gathers speed and loses it softly, the faster the greater its rate (per
// second). Pushed off by `v`, it goes v / (rate * e) away and comes back.
//
function easeTo(ease, to, rate, dt) {
  const off = ease.at - to
  const push = (ease.v + rate * off) * dt
  const left = Math.exp(-rate * dt)
  ease.v = (ease.v - rate * push) * left
  ease.at = to + (off + push) * left
}
//
// The body's line for this frame: the neck and the tail ease to what it does,
// the tail sways, the trunk breathes and bends with its walk; its mouth and its
// eye with them.
//
function updateBody(inst, dt) {
  const ease = snap => Math.min(1, dt * snap)
  const pace = paceOf(inst)
  const drag = pace * TAIL_DRAG
  easeTo(inst.raiseEase, raiseTarget(inst), RAISE_RATE, dt)
  inst.raise = inst.raiseEase.at
  const curl = curlTarget(inst)
  inst.curl += (curl - inst.curl) * ease(curl > inst.curl ? CURL_BACK : CURL_SNAP)
  inst.sway += (TAIL_SWAY * Math.sin(inst.time * TAIL_SPEED) + drag - inst.sway) * ease(TAIL_SNAP)
  updateGait(inst, dt)
  const { gait } = inst
  const bent = Math.PI * 2 * (gait.at + gait.ground - 0.5)
  inst.wave += ((gait.on ? 0 : REST_WAVE) - inst.wave) * ease(WAVE_SNAP)
  inst.wavePhase += REST_WAVE_SPEED * dt
  updateSag(inst, pace, bent, dt)
  const awake = 1 - inst.nap.lids
  chew(inst, dt)
  inst.jaw += (jawTarget(inst) - inst.jaw) * ease(JAW_SNAP)
  inst.squashLoud > 0 && inst.jaw <= JAW_PRESS && squashFood(inst)
  Pose.solve(inst.pose, {
    raise: inst.raise,
    curl: inst.curl,
    sway: inst.sway * awake,
    breath: BREATH * (1 + (NAP.breath.deep - 1) * inst.nap.lids) * Math.sin(inst.breathAt),
    pitch: inst.pitch,
    wave: inst.wave * awake,
    phase: inst.wavePhase,
    side: gait.bend,
    sidePhase: bent,
    sag: inst.sag.at,
    crane: inst.crane
  })
  layTurn(inst)
  updateGaze(inst, dt)
}
//
// How far it has come through its strides (see GAIT). A dash begins with a
// pair of its legs lifting; stopped short, it stands still in the middle of a
// bend, which goes out of it bit by bit.
//
function updateGait(inst, dt) {
  const { gait } = inst
  const pace = inst.turnT < 1 ? 0 : Math.abs(inst.vx)
  const wasOn = gait.on
  gait.on = pace > GAIT.from
  const to = gait.on ? Math.min(1, pace / BEND_AT) : 0
  !wasOn && gait.on && gait.bend < BEND_KEPT && (gait.at = Math.ceil(gait.at * 2) / 2)
  gait.bend += (to - gait.bend) * Math.min(1, dt * (gait.on ? BEND_SNAP : BEND_REST))
  if (!gait.on) return
  gait.pace += (pace - gait.pace) * Math.min(1, dt * GAIT.snap)
  gait.stride = Math.min(GAIT.most, GAIT.stride + gait.pace * GAIT.longer)
  gait.ground = GAIT.ground - GAIT.groundLost * Math.min(1, gait.pace / GAIT.lostAt)
  gait.at += pace * dt / gait.stride
}
//
// The trunk hanging on its spring: thrown by a change of pace, drawn down
// by each step and each breath.
//
function updateSag({ sag, breathAt, gait }, pace, bent, dt) {
  const rest = STEP_SAG * gait.bend * Math.cos(bent * 2) + BREATH_SAG * Math.sin(breathAt)
  sag.speed += Math.max(-SAG_MOST, Math.min(SAG_MOST, (sag.pace - pace) * PACE_SAG)) * SOFT.damp
  sag.pace = pace
  sag.speed += ((rest - sag.at) * SOFT.stiff - sag.speed * SOFT.damp) * dt
  sag.at = Math.max(-SAG_MOST, Math.min(SAG_MOST, sag.at + sag.speed * dt))
}
function raiseTarget(inst) {
  if (inst.wall || inst.wary === WARY.CROUCH || inst.bombCowerLeft > 0) return RAISE.LOW
  if (inst.carrying) return inst.put ? RAISE.LOW : RAISE.CARRY
  if (inst.perch.isOn) return isGoing(inst) || isDozing(inst) || inst.turnT < 1 ? RAISE.LOW : NAP.raise
  switch (inst.state) {
    case STATES.APPLE:
    case STATES.GRAB:
    case STATES.EAT:
    case STATES.STORE: return RAISE.LOW
    case STATES.FLEE:
    case STATES.DODGE:
    case STATES.SINK:
    case STATES.OUT:
    case STATES.DEEPER:
    case STATES.EMERGE: return RAISE.RUN
  }
  if (isGoing(inst) || inst.turnT < 1) return RAISE.WALK
  return 1 - (1 - REAR.raise) * rearedBy(inst)
}
//
// Whether it is on its way: dashing, or stopped for a moment between two dashes.
//
function isGoing({ dash }) {
  return dash.active || dash.pauseLeft > 0
}
//
// On the wall its tail is let out as far as the way is turned there.
//
function curlTarget(inst) {
  if (inst.wall) return 1 - Math.abs(inst.wayScratch.a) / QUARTER_TURN
  if (inst.wary === WARY.CROUCH || inst.bombCowerLeft > 0) return CURL_CROUCHED
  if (inst.perch.isOn) return 0
  return 1 - Math.min(1, paceOf(inst) / CURL_LOST_AT)
}
//
// A frame of its chewing: its jaws squash it each time they come shut.
//
function chew(inst, dt) {
  if (inst.chewLeft <= 0) return
  const munches = munchesSoFar(inst)
  inst.chewLeft = Math.max(0, inst.chewLeft - dt)
  munchesSoFar(inst) > munches && (inst.squashLoud = CHEW_LOUD)
}
function munchesSoFar(inst) {
  return Math.floor((CHEW_TIME - inst.chewLeft) * CHEW_HZ)
}
function jawTarget(inst) {
  const { phase } = inst.tongue
  if (phase === TONGUE.AIM) return JAW.AIM
  if (phase !== TONGUE.IDLE || inst.state === STATES.GRAB) return JAW.WIDE
  if (inst.state === STATES.BITE) return inst.dropBitten ? JAW.SHUT : JAW.WIDE
  if (inst.state === STATES.EAT) return Math.min(JAW.WIDE, AppleMeal.jawsHeld(inst.eating) + AppleMeal.jawsAt(inst.eating))
  if (inst.chewLeft > 0) return CHEW_OPEN * (1 - Math.cos((CHEW_TIME - inst.chewLeft) * CHEW_HZ * Math.PI * 2)) / 2
  return inst.carrying ? JAW.HOLD * Math.max(HOLD_LEAST, gripNow(inst).tall) : AppleMeal.jawsHeld(inst.eating)
}
//
// The way its pupil looks, on its head (each axis -1 … 1).
//
function updateGaze(inst, dt) {
  const { gaze } = inst
  const target = inst.tongue.prey ?? (inst.stalk?.isShot ? null : inst.stalk?.prey) ?? inst.fruit ?? inst.meal
  if (target) {
    const frame = headFrame(inst)
    const eye = framePoint(inst, frame, headPoint(inst, inst.bug.eye))
    const seen = inFrame(inst, frame, target)
    const at = inFrame(inst, frame, eye)
    const a = Math.atan2(seen.y - at.y, seen.x - at.x) - headAngle(inst)
    gaze.toX = Math.cos(a)
    gaze.toY = Math.sin(a)
    gaze.waitLeft = 0
  } else {
    gaze.waitLeft -= dt
    gaze.waitLeft <= 0 && glance(gaze)
  }
  const ease = Math.min(1, dt * GAZE_SNAP)
  gaze.x += (gaze.toX - gaze.x) * ease
  gaze.y += (gaze.toY - gaze.y) * ease
}
function glance(gaze) {
  gaze.toX = GAZE_REST.x + randomIn(-GAZE_SPREAD, GAZE_SPREAD)
  gaze.toY = GAZE_REST.y + randomIn(-GAZE_SPREAD, GAZE_SPREAD)
  gaze.waitLeft = randomIn(GAZE_WAIT_MIN, GAZE_WAIT_MAX)
}
//
// Legs in two step groups (the picture's: those across from each other):
// going, each steps in its turn of the gait; standing or turning round, a
// lagging foot steps only while no leg of the other group is in the air.
//
function createLeg(inst, leg) {
  const out = {
    ...leg,
    footU: 0,
    footLift: 0,
    stepping: false,
    stepT: 0,
    stride: 0,
    fromU: 0,
    toU: 0
  }
  plantLeg(inst, out)
  return out
}
//
// The two hind legs, then the two front ones: [near, far] each.
//
function pairsOf(legs) {
  const far = legs.filter(leg => leg.far)
  return legs.filter(leg => !leg.far).map((leg, i) => [leg, far[i]])
}
function plantLeg(inst, leg) {
  leg.footU = inst.u + legRest(inst, leg)
  leg.footLift = 0
  leg.stepping = false
}
//
// A foot's rest spot from the body's middle, along what it walks on (world px,
// to the right): under its place on the body, out to its side where that is
// seen from its front. Where the feet are (footU) is counted along it too, so
// they keep their places from the ground over the lip down into the cave.
//
function legRest(inst, leg) {
  const spot = spotOf(inst, leg.rest)
  return (spot.along + outOf(leg) * flankOf(inst, spot) * inst.bug.footOut) * inst.zoom
}
function outOf(leg) {
  return leg.far ? -1 : 1
}
function updateLegs(inst, dt) {
  const { gait } = inst
  const lead = gait.on ? Math.sign(inst.vx) * gait.stride * gait.ground / 2 : 0
  const share = gait.on ? Math.abs(inst.vx) * dt / gait.stride / (1 - gait.ground) : dt / PARAMS.stepDuration
  inst.legs.forEach(leg => leg.stepping && stepLeg(inst, leg, share, lead))
  for (const leg of inst.legs) {
    if (leg.stepping || !(gait.on ? stepsNow(inst, leg) : settlesNow(inst, leg))) continue
    leg.stepping = true
    leg.stepT = 0
    leg.fromU = leg.footU
  }
}
//
// Going, a foot lifts as its turn in the stride comes, once a stride.
//
function stepsNow(inst, leg) {
  const { gait } = inst
  const at = gait.at + leg.group / 2
  const stride = Math.floor(at)
  const due = leg.stride !== stride && at - stride < 1 - gait.ground
  if (!due && lagOf(inst, leg) <= LAG_MOST) return false
  leg.stride = stride
  return true
}
function settlesNow(inst, leg) {
  if (lagOf(inst, leg) <= (inst.turnT < 1 ? STEP_TRIGGER : SETTLE_TRIGGER)) return false
  return !inst.legs.some(other => other.stepping && other.group !== leg.group)
}
function lagOf(inst, leg) {
  return Math.abs(leg.footU - inst.u - legRest(inst, leg))
}
function stepLeg(inst, leg, share, lead) {
  leg.stepT = Math.min(1, leg.stepT + share)
  leg.toU = inst.u + legRest(inst, leg) + lead
  !inst.floor && (leg.toU = Math.max(inst.lakeX2 + SHORE_FOOT, leg.toU))
  leg.footU = leg.fromU + (leg.toU - leg.fromU) * leg.stepT * leg.stepT * (3 - 2 * leg.stepT)
  leg.footLift = Math.sin(Math.PI * leg.stepT) * PARAMS.stepLift
  if (leg.stepT < 1) return
  leg.stepping = false
  leg.footLift = 0
  soundStep(inst)
}
//
// A foot has come down on the soil.
//
function soundStep(inst) {
  if (inst.time - inst.steppedAt < STEP_APART) return
  inst.steppedAt = inst.time
  const { x, y } = mouthWorld(inst)
  inst.onStep?.(x, y, inst.gait.on ? Math.min(1, inst.gait.pace / GAIT.lostAt) : 0)
}
//
// Tongue: it takes aim at its prey, shoots out to it (following it), the
// prey caught at its tip, and is reeled back into the mouth; a flick goes
// out a little and back with nothing.
//
function shootAt(inst, stalk) {
  const { prey, kind } = stalk
  stalk.isShot = true
  inst.flickLeft = randomIn(FLICK_WAIT_MIN, FLICK_WAIT_MAX)
  Object.assign(inst.tongue, {
    phase: TONGUE.AIM, t: 0, shot: true, prey, kind, caught: null, out: PARAMS.tongueOut, back: PARAMS.tongueBack
  })
}
function flickTongue(inst) {
  inst.flickLeft = randomIn(FLICK_WAIT_MIN, FLICK_WAIT_MAX)
  Object.assign(inst.tongue, {
    phase: TONGUE.OUT, t: 0, shot: false, prey: null, kind: null, caught: null, out: FLICK_OUT, back: FLICK_BACK
  })
  soundTongue(inst, mouthWorld(inst), FLICK_LOUD)
}
function soundTongue(inst, { x, y }, loud) {
  Sound.playBugTongue(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.step) * loud, x)
}
function squashFood(inst) {
  const { x, y } = mouthWorld(inst)
  Sound.playBugChew(inst.sound, Sound.heard(inst.sound, x, y, CFG.audio.hear.step) * inst.squashLoud, x)
  inst.squashLoud = 0
}
function retractTongue(inst) {
  const { tongue } = inst
  inst.stalk = null
  tongue.prey = null
  if (tongue.phase === TONGUE.AIM) return endTongue(inst)
  tongue.phase !== TONGUE.IDLE && (tongue.phase = TONGUE.BACK)
}
function endTongue(inst) {
  const { tongue } = inst
  tongue.phase = TONGUE.IDLE
  tongue.t = 0
  if (tongue.caught) {
    inst.chewLeft = CHEW_TIME
    inst.chewed = tongue.caught
  }
  tongue.caught = null
  tongue.shot && restHead(inst)
}
function updateTongue(inst, dt) {
  const { tongue } = inst
  if (tongue.phase === TONGUE.IDLE) return
  const mouth = mouthWorld(inst)
  if (tongue.phase === TONGUE.AIM) {
    tongue.t = Math.min(1, tongue.t + dt / PARAMS.tongueAim)
    aimTongue(inst, mouth)
    if (tongue.t < 1) return
    tongue.t = 0
    tongue.phase = TONGUE.OUT
    soundTongue(inst, mouth, 1)
    return
  }
  if (tongue.phase === TONGUE.OUT) {
    tongue.t = Math.min(1, tongue.t + dt / tongue.out)
    aimTongue(inst, mouth)
    tongue.t >= 1 && catchPrey(inst)
    return
  }
  tongue.t = Math.max(0, tongue.t - dt / tongue.back)
  tongue.t <= 0 && endTongue(inst)
}
//
// The tip reaches out towards the prey, the head turned right to it, or
// straight ahead for a flick.
//
function aimTongue(inst, mouth) {
  const { tongue } = inst
  const prey = tongue.prey
  tongue.tipX = prey ? prey.x : mouth.x + inst.facing * FLICK_LEN
  tongue.tipY = prey ? prey.y : mouth.y
  prey ? aimHead(inst, prey) : restHead(inst)
}
//
// Turns its head to a world point, the neck bending for its share; a head at
// rest looks ahead.
//
function aimHead(inst, target) {
  const frame = headFrame(inst)
  const from = headPoint(inst, inst.bug.throat)
  const to = inFrame(inst, frame, target)
  const way = Math.max(-AIM_UP, Math.min(AIM_DOWN, Math.atan2(to.y - from.y, to.x - from.x)))
  const turn = way - (inst.pose.joint.a - inst.crane)
  inst.craneTarget = Math.max(-NECK_MOST, Math.min(NECK_MOST, turn * NECK_SHARE))
  inst.headTarget = turn - inst.craneTarget
}
function restHead(inst) {
  inst.headTarget = 0
  inst.craneTarget = 0
}
function catchPrey(inst) {
  const { tongue } = inst
  tongue.phase = TONGUE.BACK
  if (tongue.kind === Hunt.PREY.DROP) {
    WaterFlower.pierce(inst.flower)
    tongue.prey = null
    return
  }
  if (!tongue.prey || Hunt.isGone(tongue.prey)) return
  inst.lastMeal = tongue.kind
  tongue.kind === Hunt.PREY.ANT ? Ants.catchAnt(tongue.prey) : Fireflies.catchForestMidge(tongue.prey)
  tongue.caught = tongue.prey
  tongue.prey = null
}
//
// Bug-local px are world px from the body's origin: x forward, y down. The
// body lies along what it walks on: a point of it `along` px (world, to the
// right) from its middle, `y` local px down, is there as far over what is under
// it at that place, across to the way that is turned.
//
function placeOf(inst, along, y, out = { x: 0, y: 0, a: 0 }) {
  const u = inst.u + along * inst.zoom
  const up = inst.rise + (inst.lift - y) * inst.zoom
  return overWalked(inst, u, up, out)
}
//
// A place `up` px over what it walks on at u: over the open ground, along
// the burrow's way, or on its way from one to the other.
//
function overWalked(inst, u, up, out) {
  const { onWay, groundScratch, rear, perch } = inst
  if (onWay >= 1) {
    Way.placeAt(inst.way, u, up, out)
    return out
  }
  WalkLine.at(inst.ground, u - perch.shift, groundScratch)
  const x = u - perch.shift + Math.sin(groundScratch.a) * up
  const y = groundScratch.y - Math.cos(groundScratch.a) * up
  if (onWay > 0) {
    const share = onWay * onWay * (3 - 2 * onWay)
    Way.placeAt(inst.way, u, up, out)
    out.x = x + (out.x - x) * share
    out.y = y + (out.y - y) * share
    out.a = groundScratch.a + (out.a - groundScratch.a) * share
    return out
  }
  const { a } = groundScratch
  if (perch.share > 0 || rear.share > 0) {
    const by = perch.share > 0 ? softly(perch.share) : rearedBy(inst)
    Way.placeAt(perch.share > 0 ? perch.laid.way : rear.way.body, u, up, out)
    out.x = x + (out.x - x) * by
    out.y = y + (out.y - y) * by
    out.a = a + (out.a - a) * by
    return out
  }
  out.x = x
  out.y = y
  out.a = a
  return out
}
//
// How far it is up on the stump: 0 … 1, going softly.
//
function rearedBy({ rear }) {
  return softly(rear.share)
}
function softly(share) {
  return share * share * (3 - 2 * share)
}
//
// How far ahead a point of its head is seen: less of it as the head turns to
// the viewer. A point's z is how far it stands off the middle line towards the
// viewer.
//
function seenX(inst, p) {
  return Math.abs(inst.f) * p.x - (p.z ?? 0) * Math.sin(inst.yaw)
}
//
// The way its head is seen to point.
//
function sideOf(inst) {
  return Math.sign(inst.f) || inst.facing
}
//
// A stiff part of it (its head, a leg) has a frame: a place on the
// body, how far it is turned there and which way it is headed (`side`). A point
// of the frame (local px from that place) in the world, and back.
//
function framePoint(inst, frame, p) {
  const dx = frame.side * p.x * inst.zoom
  const dy = p.y * inst.zoom
  const c = Math.cos(frame.a)
  const s = Math.sin(frame.a)
  return { x: frame.x + dx * c - dy * s, y: frame.y + dx * s + dy * c }
}
function inFrame(inst, frame, at) {
  const dx = at.x - frame.x
  const dy = at.y - frame.y
  const c = Math.cos(frame.a)
  const s = Math.sin(frame.a)
  return { x: frame.side * (dx * c + dy * s) / inst.zoom, y: (dy * c - dx * s) / inst.zoom }
}
//
// The head's: at the neck's joint, turned the way from there to where its
// lips come, so it keeps off a wall ahead of it.
//
function headFrame(inst) {
  const { joint } = inst.pose
  const spot = spotOf(inst, joint.x)
  const frame = placeOf(inst, spot.along, joint.y)
  const side = sideOf(inst)
  const ahead = side * Math.max(HEAD_AHEAD_MIN, Math.abs(inst.f) * inst.bug.lips.x)
  const lips = placeOf(inst, spot.along + ahead, joint.y)
  frame.a = Math.atan2((lips.y - frame.y) * side, (lips.x - frame.x) * side)
  frame.side = side
  return frame
}
//
// A point of the head from the neck's joint, turned with the head (seen
// less, the more the bug is turned to the viewer).
//
function headPoint(inst, p, z = 0) {
  const a = headAngle(inst) * Math.cos(inst.yaw)
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: seenX(inst, { x: p.x * c - p.y * s, z }), y: p.x * s + p.y * c }
}
function headAngle(inst) {
  return inst.pose.joint.a + inst.head
}
function mouthWorld(inst) {
  return framePoint(inst, headFrame(inst), headPoint(inst, inst.bug.lips))
}
function isBugSpanInView(k, x1, x2) {
  const camX = k.getCamPos().x
  const scale = k.getCamScale()
  const zoom = (typeof scale === 'object' ? scale.x : scale) || 1
  const half = k.width() / (2 * zoom) + 80
  return x2 >= camX - half && x1 <= camX + half
}
//
// The tunnel under the burrow, the apples stored at its far end, those it
// dropped on its way and one being eaten, dim like the bug down there.
//
function onDrawTunnel(inst) {
  if (!isBugSpanInView(inst.k, inst.tunnelPos.x, inst.tunnelPos.x + inst.tunnel.w)) return
  EarthMerge.isMerged(inst, inst.tunnel.sprite) || inst.k.drawSprite({ sprite: inst.tunnel.sprite, pos: inst.tunnelPos })
  for (let i = 0; i < inst.pile.length; i++) drawTunnelApple(inst, inst.pile[i])
  for (let i = 0; i < inst.loose.length; i++) drawTunnelApple(inst, inst.loose[i])
  inst.meal && drawTunnelApple(inst, inst.meal)
  AppleCrumb.onDraw(inst.eating.crumbs)
}
function drawTunnelApple(inst, { fruit, x, y, rot = 0 }) {
  TreeFruit.drawForestFruitAt(inst.k, fruit, x, y, { opacity: 1 - rot })
  TreeFruit.drawForestFruitAt(inst.k, fruit, x, y, { opacity: PARAMS.tunnelBugDark * (1 - rot), color: inst.deepColor })
}
//
// The bug, darker the deeper it is under the ground; its tongue goes last.
//
function onDraw(inst) {
  const reach = inst.frontReach + DRAW_REACH
  if (!isBugSpanInView(inst.k, inst.x - reach, inst.x + reach)) return
  const legs = inst.legs.map(leg => solveLeg(inst, leg))
  const head = headFrame(inst)
  shade(inst.tint, null, inst.deepColor, inst.dark)
  shade(inst.farShade, inst.farTint, inst.deepColor, inst.dark)
  inst.turnT < 1 ? drawTurning(inst, legs, head) : drawSide(inst, legs, head)
  inst.carrying && drawCarried(inst, head)
  showsTongue(inst) && drawTongue(inst, head)
}
//
// A tint with the dark of where it is over it.
//
function shade(out, tint, deep, dark) {
  out.r = mixDark(tint ? tint.r : TINT_FULL, deep.r, dark)
  out.g = mixDark(tint ? tint.g : TINT_FULL, deep.g, dark)
  out.b = mixDark(tint ? tint.b : TINT_FULL, deep.b, dark)
}
function mixDark(tint, deep, dark) {
  return tint * (1 - dark) + deep * dark
}
//
// The skin's strip laid along the body's line, as wide as the body is there
// (the picture is a little wider than its paint: skinFill).
//
function layBody(inst) {
  const { line } = inst.pose
  const { facing, topScratch, bottomScratch } = inst
  for (let i = 0; i < line.length; i++) {
    const p = line[i]
    const half = p.half / inst.bug.skinFill
    const nx = p.nx * half
    const ny = p.ny * half
    StripMesh.setPair(inst.skin, i,
      placeOf(inst, facing * (p.x + nx), p.y + ny, topScratch),
      placeOf(inst, facing * (p.x - nx), p.y - ny, bottomScratch))
  }
}
//
// The same skin on the round body of a turn: its flank that is seen where it
// still lies the old way, and the other one where it has come round. Both reach
// one station past where it points at the viewer. Returns the last station that
// lies the old way (-1: none).
//
function layFlanks(inst) {
  const { line } = inst.pose
  const spots = line.map(p => spotOf(inst, p.x))
  const last = spots.findLastIndex(spot => !spot.turned)
  for (let i = 0; i <= Math.min(last + 1, line.length - 1); i++) layRing(inst, inst.flanks[0], i, spots[i], inst.facing)
  for (let i = Math.max(0, last); i < line.length; i++) layRing(inst, inst.flanks[1], i, spots[i], -inst.facing)
  return last
}
function layRing(inst, flank, i, spot, way) {
  const p = inst.pose.line[i]
  const half = p.half / inst.bug.skinFill * (1 - Math.max(0, spot.far) * FAR_THIN)
  const bulge = i === inst.pose.line.length - 1 ? -NECK_BULGE : TUBE_BULGE
  for (let row = 0; row < TUBE_ROWS; row++) {
    const up = 1 - 2 * row / (TUBE_ROWS - 1)
    const out = 1 - up * up
    const across = half * (up * p.nx * spot.c + out * bulge * way * spot.s)
    TubeMesh.setPoint(flank, i, row, placeOf(inst, spot.along + across, p.y + half * up * p.ny - spot.far * FAR_LIFT, inst.topScratch))
    TubeMesh.setTint(flank, i, row, inst.tint, lightOf(spot) * (1 - EDGE_DARK * out * spot.s * spot.s))
  }
}
//
// How much of its light what lies farther off than its head keeps.
//
function lightOf(spot) {
  return 1 - Math.max(0, spot.far) * FAR_DARK
}
function dimmed(inst, color, spot) {
  const light = lightOf(spot)
  inst.shadeScratch.r = color.r * light
  inst.shadeScratch.g = color.g * light
  inst.shadeScratch.b = color.b * light
  return inst.shadeScratch
}
//
// From the side: the far legs, the whole skin, the head and the near legs.
//
function drawSide(inst, legs, head) {
  const { bug } = inst
  layBody(inst)
  drawLegs(inst, legs, true)
  StripMesh.onDraw(inst.skin, bug.skin.tile, inst.tint)
  drawPart(inst, head, bug.heads[Math.round(inst.jaw * (bug.heads.length - 1))], ORIGIN, headAngle(inst), inst.tint)
  inst.chewLeft > 0 && drawChewed(inst, head)
  inst.eating.mouthful > 0 && drawAppleInMouth(inst, head)
  drawEye(inst, head, 1)
  drawLegs(inst, legs, false)
}
//
// Turning round: what still lies the old way behind (its far legs, its
// skin, its near legs), over it what has come round, and the head over all of
// it.
//
function drawTurning(inst, legs, head) {
  const { bug, flanks } = inst
  const cos = Math.cos(inst.yaw)
  const last = layFlanks(inst)
  const end = inst.pose.line.length - 1
  drawLegs(inst, legs, true, false)
  TubeMesh.onDraw(flanks[0], bug.skin.tile, 0, Math.min(last + 1, end))
  drawLegs(inst, legs, false, false)
  drawLegs(inst, legs, true, true)
  last < end && TubeMesh.onDraw(flanks[1], bug.skin.tile, Math.max(0, last), end)
  drawLegs(inst, legs, false, true)
  const facesViewer = inst.yaw > FAR_EYE_YAW
  const view = Math.round(inst.yaw / QUARTER_TURN * bug.headTurns.length)
  drawPart(inst, head, view > 0 ? bug.headTurns[view - 1] : bug.heads[0], ORIGIN, headAngle(inst) * cos, inst.tint)
  facesViewer && drawEye(inst, head, -1)
  drawEye(inst, head, 1)
}
//
// Its far or its near legs: those on what has come round to its new way, or on
// what has not (`turned`).
//
function drawLegs(inst, legs, far, turned = true) {
  legs.forEach((solved, i) => inst.legs[i].far === far && solved.spot.turned === turned &&
    drawLeg(inst, inst.legs[i], solved, dimmed(inst, far ? inst.farShade : inst.tint, solved.spot)))
}
//
// The midge or the ant it chews, between its lips (see CHEW_TIME).
//
function drawChewed(inst, head) {
  const { k, bug: { lips, throat }, chewed } = inst
  const left = 1 - (1 - inst.chewLeft / CHEW_TIME) / CHEW_GONE
  if (left <= 0) return
  const at = headPoint(inst, { x: throat.x + (lips.x - throat.x) * CHEW_AT, y: throat.y + (lips.y - throat.y) * CHEW_AT })
  k.drawCircle({ pos: vecOf(k, framePoint(inst, head, at)), radius: (chewed.radius ?? ANT_R) * left * Math.min(1, inst.jaw / CHEW_OPEN), color: chewed.radius ? Fireflies.forestMidgeColor(inst.midges) : inst.antColor })
}
//
// The piece of the apple it chews, between its parted lips.
//
function drawAppleInMouth(inst, head) {
  const { bug: { lips, throat }, jaw } = inst
  const { x, y } = framePoint(inst, head, headPoint(inst, { x: throat.x + (lips.x - throat.x) * EAT.at, y: throat.y + (lips.y - throat.y) * EAT.at + EAT.down * jaw }))
  AppleMeal.drawPiece(inst.eating, x, y)
}
//
// The pupil on one eye's white with its glint; seen from its side it is
// narrower.
//
function drawEye(inst, head, side) {
  const { k, gaze, bug: { eye } } = inst
  const long = Math.max(1, Math.hypot(gaze.x, gaze.y))
  const spot = headPoint(inst, { x: eye.x + gaze.x / long * eye.travel, y: eye.y + gaze.y / long * eye.travel }, side * eye.out)
  const pos = vecOf(k, framePoint(inst, head, spot))
  const r = eye.pupilR * inst.zoom
  const narrow = Math.max(EYE_MIN_NARROW, Math.cos(inst.yaw))
  k.drawEllipse({ pos, radiusX: r * narrow, radiusY: r, color: inst.pupilColor })
  k.drawCircle({ pos: k.vec2(pos.x + GLINT_AT.x * r * narrow, pos.y + GLINT_AT.y * r), radius: GLINT_R * r, color: inst.glintColor })
  inst.nap.lids > 0 && drawLid(inst, head, side)
}
//
// Its eyelid come down over the eye's white as far as it is shut: between the white's upper rim and the lid's own edge,
// which bends over the eyeball with it.
//
function drawLid(inst, head, side) {
  const { k, nap: { lids }, bug: { eye } } = inst
  const r = eye.r * LID_OVER
  const edge = []
  const pts = []
  const indices = []
  for (let i = 0; i <= LID_PARTS; i++) {
    const a = Math.PI * i / LID_PARTS
    const x = eye.x - Math.cos(a) * r
    const up = Math.sin(a) * r
    const low = vecOf(k, framePoint(inst, head, headPoint(inst, { x, y: eye.y + up * (lids * 2 - 1) }, side * eye.out)))
    edge.push(low)
    pts.push(vecOf(k, framePoint(inst, head, headPoint(inst, { x, y: eye.y - up }, side * eye.out))), low)
    i > 0 && indices.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  }
  k.drawPolygon({ pts, indices, color: inst.lidColor })
  k.drawLines({ pts: edge, width: LID_EDGE * inst.zoom, color: inst.lidEdgeColor })
}
//
// One part round its anchor at a frame's point, turned by a local angle in
// that frame; narrow: its own width over the drawn one (below 0: mirrored).
//
function drawPart(inst, frame, part, at, angle, color, narrow = 1) {
  const sgn = frame.side
  const { posScratch, anchorScratch, scaleScratch } = inst
  const w = framePoint(inst, frame, at)
  posScratch.x = w.x
  posScratch.y = w.y
  anchorScratch.x = part.anchor.x
  anchorScratch.y = part.anchor.y
  scaleScratch.x = sgn * narrow * inst.zoom * part.shrink
  scaleScratch.y = inst.zoom * part.shrink
  inst.k.drawSprite({
    sprite: part.tile.name,
    quad: part.tile.quad,
    width: part.tile.tileW,
    height: part.tile.tileH,
    pos: posScratch,
    anchor: anchorScratch,
    angle: (sgn * angle + frame.a) * RAD_TO_DEG,
    scale: scaleScratch,
    color
  })
}
//
// Inverse kinematics of one leg: hip, knee and ankle solve as two bones in
// the hip's frame (turned as the body is there), the ankle over the foot, which
// stands flat on what is under it. As the bug turns round, the hip stands off
// its middle line on its own side.
//
function solveLeg(inst, leg) {
  const hip = bodyPoint(inst, leg.hip)
  hip.x += outOf(leg) * TWIST * Pose.twistAt(inst.pose, hip.x)
  const floor = footPlace(inst, leg)
  const spot = spotOf(inst, hip.x)
  const frame = spotPlace(inst, spot, outOf(leg) * flankOf(inst, spot) * inst.bug.hipOut, hip.y)
  const up = (leg.footLift + leg.up + leg.pieces[FOOT].len + spot.far * FAR_LIFT) * inst.zoom
  const ankle = { x: floor.x + Math.sin(floor.a) * up, y: floor.y - Math.cos(floor.a) * up }
  const knee = leg.far && spot.s > KNEE_OUT ? -leg.knee : leg.knee
  return { frame, spot, joints: bendLeg(leg, ORIGIN, inFrame(inst, frame, ankle), knee), footA: floor.a }
}
//
// A hip on the body: its pitch and its waves included.
//
function bodyPoint(inst, p) {
  const c = Math.cos(inst.pitch)
  const s = Math.sin(inst.pitch)
  const x = p.x * c - p.y * s
  return { x, y: p.x * s + p.y * c + Pose.movedAt(inst.pose, x) }
}
//
// What a foot stands on: out in the open the ground itself under it, not
// the rounded line its body feels.
//
function footPlace(inst, leg) {
  if (inst.perch.share > 0 && inst.onWay <= 0) return perchedFootPlace(inst, leg)
  if (inst.rear.share > 0 && inst.onWay <= 0) return rearedFootPlace(inst, leg)
  const place = overWalked(inst, leg.footU, 0, { x: 0, y: 0, a: 0 })
  if (inst.onWay < 1) {
    WalkLine.at(inst.ground, leg.footU, inst.groundScratch)
    place.y += (surfaceAt(inst, leg.footU) - inst.groundScratch.y) * (1 - inst.onWay)
  }
  return place
}
//
// By the stump: from where it stood on the ground to its place on the bark (see REAR).
//
function rearedFootPlace(inst, leg) {
  const { rear, groundScratch, zoom } = inst
  const by = rearedBy(inst)
  const grip = leg.hip.x > 0 ? REAR.grip * zoom * inst.facing : 0
  const place = { x: 0, y: 0, a: 0 }
  Way.placeAt(rear.way.feet, leg.footU + grip, 0, place)
  WalkLine.at(inst.ground, leg.footU, groundScratch)
  const y = surfaceAt(inst, leg.footU)
  place.x = leg.footU + (place.x - leg.footU) * by
  place.y = y + (place.y - y) * by
  place.a = groundScratch.a + (place.a - groundScratch.a) * by
  return place
}
//
// Over the stump: on its bark and its cut themselves, from where it stood on the ground and back there.
//
function perchedFootPlace(inst, leg) {
  const { perch, groundScratch } = inst
  const by = softly(perch.share)
  const place = { x: 0, y: 0, a: 0 }
  Way.footAt(perch.laid.way, leg.footU, place)
  const x = leg.footU - perch.shift
  WalkLine.at(inst.ground, x, groundScratch)
  const y = surfaceAt(inst, x)
  place.x = x + (place.x - x) * by
  place.y = y + (place.y - y) * by
  place.a = groundScratch.a + (place.a - groundScratch.a) * by
  return place
}
function bendLeg(leg, hip, foot, side) {
  const [femur, tibia] = leg.pieces
  const dx = foot.x - hip.x
  const dy = foot.y - hip.y
  const reach = Math.hypot(dx, dy)
  const d = Math.max(Math.abs(femur.len - tibia.len) + IK_SLACK, Math.min(femur.len + tibia.len - IK_SLACK, reach))
  const base = Math.atan2(dy, dx)
  const cosKnee = (femur.len * femur.len + d * d - tibia.len * tibia.len) / (2 * femur.len * d)
  const bend = Math.acos(Math.max(-1, Math.min(1, cosKnee)))
  const kneeA = { x: hip.x + Math.cos(base + bend) * femur.len, y: hip.y + Math.sin(base + bend) * femur.len }
  const kneeB = { x: hip.x + Math.cos(base - bend) * femur.len, y: hip.y + Math.sin(base - bend) * femur.len }
  const knee = (kneeA.x - kneeB.x) * side > 0 ? kneeA : kneeB
  const shin = Math.atan2(foot.y - knee.y, foot.x - knee.x)
  const ankle = { x: knee.x + Math.cos(shin) * tibia.len, y: knee.y + Math.sin(shin) * tibia.len }
  return [hip, knee, ankle]
}
//
// A leg: its pieces, then their insides over them, so that no line runs across a joint.
//
function drawLeg(inst, leg, solved, color) {
  drawLegPieces(inst, leg, leg.pieces, solved, color)
  drawLegPieces(inst, leg, leg.insides, solved, color)
}
function drawLegPieces(inst, leg, pieces, { frame, spot, joints, footA }, color) {
  for (let i = 0; i < FOOT; i++) {
    const piece = pieces[i]
    const from = joints[i]
    const to = joints[i + 1]
    drawPart(inst, frame, piece, from, Math.atan2(to.y - from.y, to.x - from.x) - piece.axis, color)
  }
  const flat = (footA - frame.a) * frame.side
  drawPart(inst, frame, pieces[FOOT], joints[FOOT], flat + leg.footLift * TOE_DROOP, color, Math.max(FOOT_MIN_NARROW, Math.abs(spot.c)))
}
//
// The apple in its mouth, turned with its head; while it puts one down, on its way from
// there to its spot.
//
function drawCarried(inst, head) {
  const { put, taken } = inst
  const u = put ? 1 - Math.max(0, inst.stateLeft) / PUT_DURATION : 0
  const hold = heldAt(inst, head)
  const to = put ?? taken
  const share = put ? u : Math.max(0, 1 - (inst.time - taken.at) / TAKE_SEC)
  const x = hold.x + (to.x - hold.x) * share
  const y = hold.y + (to.y - hold.y) * share
  TreeFruit.drawForestFruitAt(inst.k, inst.fruit, x, y, { zoom: inst.zoom, turned: head.a * (1 - share), color: inst.tint })
}
function showsTongue(inst) {
  return inst.tongue.phase === TONGUE.OUT || inst.tongue.phase === TONGUE.BACK
}
//
// The tongue from its throat to its tip (as far out as it is): straight on
// the way out, hanging slack and rippling as it is reeled in, the sticky bulb
// at its end with a caught midge or ant on it.
//
function drawTongue(inst, head) {
  const { k, tongue, strand, bug: { bulb } } = inst
  const from = framePoint(inst, head, headPoint(inst, inst.bug.throat))
  const tip = tonguePoint(inst, from)
  const dx = tip.x - from.x
  const dy = tip.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const size = Math.min(1, len / bulb.len)
  const neck = 1 - bulb.len * size / len
  const slack = tongue.phase === TONGUE.BACK && tongue.shot ? 1 - tongue.t : 0
  const sag = Math.min(TONGUE_SAG_MAX, len * TONGUE_SAG) * Math.sin(Math.PI * Math.min(1, slack + TONGUE_SLACK_AT_ONCE * Math.sign(slack)))
  const top = k.vec2(0, 0)
  const bottom = k.vec2(0, 0)
  for (let i = 0; i < TONGUE_STATIONS; i++) {
    const u = i / (TONGUE_STATIONS - 1)
    const half = (TONGUE_ROOT_HALF + (TONGUE_NECK_HALF - TONGUE_ROOT_HALF) * u) * Math.min(1, TONGUE_TIP + u * TONGUE_ROUND)
    const ripple = slack * TONGUE_RIPPLE * Math.sin(u * len / TONGUE_WAVE * Math.PI * 2) * Math.sin(Math.PI * u)
    const x = from.x + dx * neck * u
    const y = from.y + dy * neck * u + Math.sin(Math.PI * u) * sag + ripple
    top.x = x + dy / len * half
    top.y = y - dx / len * half
    bottom.x = x - dy / len * half
    bottom.y = y + dx / len * half
    StripMesh.setPair(strand, i, top, bottom)
  }
  StripMesh.onDraw(strand, inst.bug.strand.tile)
  k.drawSprite({
    sprite: bulb.tile.name,
    quad: bulb.tile.quad,
    width: bulb.tile.tileW,
    height: bulb.tile.tileH,
    pos: k.vec2(from.x + dx * neck, from.y + dy * neck),
    anchor: k.vec2(bulb.anchor.x, bulb.anchor.y),
    angle: (Math.atan2(dy, dx) - bulb.axis) * RAD_TO_DEG,
    scale: k.vec2(bulb.shrink * size, bulb.shrink * size)
  })
  if (!tongue.caught) return
  tongue.kind === Hunt.PREY.ANT ? Ants.drawAt(inst.ants, tongue.caught, tip) : Fireflies.drawForestMidgeAt(inst.midges, tongue.caught, tip.x, tip.y)
}
//
// Out: the tip travels from the mouth to its target; back: it comes back
// along the same line from where it got to.
//
function tonguePoint(inst, mouth) {
  const { tongue } = inst
  const t = tongue.t
  return { x: mouth.x + (tongue.tipX - mouth.x) * t, y: mouth.y + (tongue.tipY - mouth.y) * t }
}
function vecOf(k, p) {
  return k.vec2(p.x, p.y)
}
function randomIn(min, max) {
  return min + Math.random() * (max - min)
}
