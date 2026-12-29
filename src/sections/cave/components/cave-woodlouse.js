import * as Burrow from '../utils/cave-burrow.js'
import * as Climb from '../utils/cave-eco-climb.js'
import * as EcoAtlas from '../utils/cave-eco-atlas.js'
import * as Ground from '../utils/cave-ground.js'
import * as Habitat from '../utils/cave-habitat.js'
import * as Layout from '../utils/cave-layout.js'
import * as Legs from '../utils/cave-eco-legs.js'
import * as RoundTurn from '../utils/cave-round-turn.js'
import * as Platform from '../utils/cave-platform.js'
import * as Rays from '../utils/cave-eco-ray.js'
import * as Sense from '../utils/cave-eco-sense.js'
import { CAVE_CFG } from '../cfg.js'
import { CFG } from '../../../cfg.js'
import { parseHex } from '../../../utils/helper.js'
//
// The woodlice of the burrows (cave-eco.js): small armoured walkers that
// feed on aphids and on what lies on the floor, sleep in their holes
// (cave-burrow.js) and, threatened, curl into a hard ball.
// STATE: `walking` (feeding, wandering, going home), `escaping` (running
// from a threat toward a hole of its own net), `curled` (a ball at rest),
// `rolling` (the ball on the move: it never opens while it moves),
// `upsideDown` (thrown on its back: its legs in the air, it cannot curl —
// the one state a newt can eat it in), `recovering` (righting itself, or
// opening out of the ball), `hiding` (down a hole).
// The ball (BALL_R px round: its shell's whole length laid round a ring —
// LEN / CURL_ARC px to the strip's middle line and half the shell's
// drawn height, 9 px, beyond that — less a pixel it sinks into the
// ground; as big as the woodlouse is) is a body of its own — on a floor
// it lies on the soil itself, not on the floor's walking line (rays
// straight down at every px across BALL_FEEL of it: restY) — its rays, as it
// rolls and falls, pass by the tops of balls (its own and its
// neighbours': resting on one beside it, it bobbed up and down each
// frame): on a floor it rolls
// down the slope (ROLL_G), slowed by ROLL_DRAG, at rest once slower than
// REST_SPEED on a slope under REST_SLOPE; past a floor's end, or pushed
// off, it falls (FALL_G) and lands on whatever is under it — a floor, or
// a stone hanging in the air (read off the ground itself) — with a bounce
// of BOUNCE from falls faster than BOUNCE_FROM, and a tremor. The hero
// walking into it pushes it before him (PUSH of his speed); a newt goes
// over it as over a stone (cave-eco.js layStones: `stone`, how much of one
// it is to a newt by now, `stoneAt` and `stoneT`, when it last was); he may stand
// on it (it gives the level a line along its top) — it does not roll or
// open while he does (its time to open counts again once he is off). Over a
// burrow's mouth it rolls on while the running hero pushes it (`rushed`:
// him at RUSH_FROM px/s at least, or a ball of a row he pushes so), and by
// itself while it is fast; slower it drops in: on its own kind's narrow mouth (no faster
// than HOLE_SPEED) it sticks, SINK px deep, and plugs it (pushed harder
// it comes out again); down a newt's wide one, or a pit (no faster than
// DEN_SPEED, a little under what the hero sets it rolling at)
// it rolls on (gathering DEN_ROLL px/s² up to DEN_ROLL_MOST) to the
// chamber and lies there till it opens and walks out; it goes in, and onto a mouth, never with a
// jerk (the step between eased out as its slip). A hard landing right
// beside a ball only makes it hop (HOP); it throws a walking one on its
// back for FLIP..+RANGE s; a landing a little farther off makes a walking
// one curl up — each after its own start (up to STARTLE_LAG s).
// It opens after OPEN..+RANGE s without a threat (drawn anew each time it
// curls up; in a burrow's chamber DEN_OPEN..+RANGE s: the pit's woodlice
// keep their time there), lying still — rolling, it counts anew —, and
// walks off at once (it thinks as it stands up). Each woodlouse has its own pace
// (drawn once, see paceOf): it curls in over CURL_TIME times its
// CURL_PACE and out UNCURL of that, stands up from its back OPEN_TIME times its OPEN_PACE after
// opening, and waits SHY times longer or shorter to open — so a crowd
// startled together never curls nor opens as one. A stalk-eye may coil round it as it
// goes by, or as its ball rolls by (coil): it curls up at once (a rolling
// ball stops), a hard ball the coil cannot crush,
// and held in it it is flung off (fling) FLING_X px/s back the way it came
// to it (out of its pen or in it) and FLING_UP px/s up — knocked away
// low, falling and landing as any ball, turning in the air only as fast
// as it was set turning (FLING_SPIN of what rolling at that pace would):
// a ball in the air keeps the turn it left the ground with (`spin`,
// rad/s), on the ground it turns as it rolls.
// Not hungry nor tired it crawls about its floor: on to a spot ROAM_MIN..
// ROAM px off either way (the way with room near a floor's end; for SHUN
// s after a stalk-eye has flung it, away from that one while within
// SHUN_NEAR px of its foot), a
// new one as soon as it gets there, or after PAUSE..+RANGE s on its way
// (it thinks better of it): it never stands still.
// One energy (0 … 1), falling by BURN a second and given back only by
// what it eats: under HUNGRY it goes for the food it is told of, and
// eats creeping to and fro over it (FEED_REACH px either way). Awake
// and about for AWAKE s it goes home: it walks into a burrow of its kind
// (now and then a newt's: it does not know whose it is), along its way
// to the chamber, curls up there and sleeps SLEEP..+RANGE s in plain
// sight, then opens, and walks out the way it went in. Running from a
// threat it ducks into the nearest burrow of any kind.
// One kept in a pen (keepWithin: a stretch of its floor, see cave-eco.js)
// goes nowhere past its ends — not to crawl, eat nor hide — and never
// climbs a wall. Put out of it (the hero rolls it off, a stalk-eye flings
// it) it crawls slowly back in; the stalk-eye that has flung it it shuns
// till it is back in its pen (it roams away from that one).
// In a row: woodlice going down the same burrow go one behind the other,
// IN_LINE px apart (middle to middle) — down its way, a ball rolling down
// it too, as in front of its mouth; in a burrow of more mouths than one
// (its ways run into one chamber) the row is counted from the chamber
// across all its ways: none lies on another at its bottom. Its rest
// over, it goes out by the way it came in — that mouth shut (plugged, or
// the hero standing on it), by another into the same chamber; with every
// one of them shut it crawls on up its own way till its snout is at the
// mouth (SNOUT px of its body short of the way's top: against the hero's
// feet) and stops there, IN_LINE behind one
// stopped before it. Stopped there WAIT_TURN s, it turns back down and
// out by another way, if one is open by then. A ball rolling down the
// pit stops against the stalk-eye's root (ROOT_STOP), not past it. In the
// pit with its mouth shut a woodlouse wakes and goes up to it as any
// other, is stopped there WAIT_TURN s (`bumped`) and, told to gnaw
// (`gnaw`: cave-eco.js), turns back down and gnaws at the roots: it
// crawls along its way to its own place at the stalk-eye's root (`stand`,
// cave-eco.js: each at another spot of it, from above it or from below,
// some reared up on their hind legs — `rear` rad of bend up their body —
// to where it runs higher, no nearer than STAND_APART px to the next one);
// one there is no such place for goes to where the root comes nearest its
// way (its hole's gnawS; the chamber's end where it has none) or IN_LINE
// behind one already there. Once all of them have come (eco.pit.ready)
// every one stopped with a root at its
// mouth gnaws at it there (atRoot: opened out, still where
// it stands on its legs, its feet staying where they are, its head
// rising NOD_PX px off its line and dipping back at NOD_HZ rad/s, faster
// or slower by NOD_HZ_VARY of that as each one has it — the front
// NOD_SHARE of its shell lifted, the more the nearer its front end —,
// its back arching ARCH_PX px with it, ARCH_LAG rad behind its head —
// none nodding with another; a chew at every dip of its head (`chews`)
// and a crunch at the root in its own time, every CRUNCH_EVERY..+RANGE s
// (`crunches`); one that touches no root where it stopped stands still. Told to gnaw no more (the
// roots gnawed through, a mouth open again), it does not curl up to rest
// there: with the roots gnawed through it crawls on down the pit, all
// through it to its chamber's end, and then goes out; else out at once. A
// burrow holds as many as lie IN_LINE apart from its chamber's end up to
// DEN_FIT px under its mouth: one
// making for a full one goes elsewhere (fleeing, it curls up; a ball
// rolls on over it); while its mouth is not clear (one in it near the
// mouth, or one on its way out) it waits IN_LINE px in front of it, those
// that come after it behind it — pacing to and fro there, up to
// QUEUE_PACE px back from its place, at QUEUE_HZ rad/s. One lying deeper
// heads out only once those nearer the mouth have gone.
// Now and then one is sent to gnaw a dry flower's root (cave-eco.js,
// errand: where it stands and the way it faces): it scurries there
// (ERRAND_WALK), out of its pen if need be, turns to the root and gnaws at
// it as at the eye's root in the pit (atRoot: its head dipping to it),
// standing still — till the errand is over (endErrand). Scared, it curls up
// or runs as ever, and goes on with its errand once it is calm again —
// sooner than others (openDelay); the
// errand is dropped when the hero rolls it off (or a row he pushes), a
// stalk-eye takes hold of it, or it goes down a burrow or up a wall. Back,
// it roams as ever (in toward its pen).
// It climbs walls (cave-eco-climb.js: up a wall's face from a floor's
// end, or over a floor's edge down the slab's side — never onto a
// ceiling): now and then (CLIMB_CHANCE of its roams, a climb within
// CLIMB_NEAR px of it on its floor) it walks to the foot of one and on
// up it, its body lying along the face and its legs on it, CLIMB_LEAST
// px up at least and as far as the face goes at most; there it turns
// round at once and comes back down. Anything that
// frightens it there, or the ground shaking, and it curls up and drops
// off the wall.
// Turning round it turns its body about upright (TURN_TIME s: quick, yet
// over enough frames to be seen coming round), on the spot (TURN_CREEP of
// its pace), as a thing with a body does (cave-round-turn.js): its head swings round past the eye, its shell
// a dome BROAD of its height broad, its legs standing LEG_OUT px out to its
// sides (hip, knee, foot), its feet lifted TURN_LIFT px as they step round.
//
export const STATE = { WALK: 'walking', ESCAPE: 'escaping', CURLED: 'curled', ROLLING: 'rolling', UPSIDE: 'upsideDown', RECOVER: 'recovering', HIDING: 'hiding' }
export const BALL_R = 15.4
export const LENGTH = 44
export const PIECE = 1 / 5
const BODY_UP = 9
const WALK = 22
//
// On an errand to a flower's root it goes at ERRAND_WALK px/s.
//
const ERRAND_WALK = 34
//
// Up the long tunnel under the pool (a burrow's `tunnel`) it scurries at
// TUNNEL_WALK px/s: it comes in from far off.
//
const TUNNEL_WALK = 60
//
// Down a fall in its burrow's way (Burrow.isFalling: off a painted pit's
// ledge) it drops at FALL_PACE px/s, and stops nowhere in it (on its
// ledge, Burrow.stopAt).
//
const FALL_PACE = 240
const RUN = 58
const ARRIVE = 5
const ROAM_MIN = 70
const ROAM = 220
const PAUSE = 1
const PAUSE_RANGE = 3
const SHUN = 25
const SHUN_NEAR = 200
const FEED_REACH = 16
const IN_LINE = 50
const STAND_APART = 34
const STAND_NEAR = 0.5
const REAR_EASE = 3
const REAR_LEGS = 0.45
export const MOUTH_AHEAD = 25 // its mouth this far ahead of its middle, gnawing (toRoot)
const SWEEP_SHORT = 24
const LICE_GAP = 40
const LICE_EASE = 3
const LICE_MOST = 14
//
// A ball rolling down the pit stops against the eye's root, not past it:
// its middle ROOT_STOP px short of where the root crosses the way.
//
const ROOT_STOP = 18
const QUEUE_PACE = 24
const QUEUE_HZ = 1.6
const DEN_FIT = 26
//
// Eaten by newts — on its back out in the cave — a piece at a bite
// (PIECE of it each, PIECES in all), torn off either of its ends (END), two
// newts at a time: what is left of it runs from `gone` to `left` of its length.
// - A newt goes to an end (biteSpot: its own, then the torn one) and its
//   jaws close on it there (seize): the end goes with them (gripped: maws), at the
//   most MAW_MOST px, what is left of it never longer than STRETCH of itself.
// - The newt pulls (tug, 0 … 1): it shakes (SHAKE rad at
//   SHAKE_HZ) — then the piece tears off (bitten): it shakes on for
//   SHAKE_TIME s; all the while it is being eaten it trembles (TREMBLE
//   rad).
// - It is a thing that is shoved about (nudge): it slides along its ground, slower
//   by SLIDE.drag a second, and rocks (SLIDE.rock rad for a px/s, swinging SLIDE.hz times a second, dying down
//   by SLIDE.calm a second).
// - Its legs, those left on it, kick on for LEGS_DIE s from the first bite, weaker and weaker and in
//   fits (FITS_HZ a second).
// - Pulled hard (from RIP_FROM on) it comes apart where the piece is to
//   tear off (rip, 0 … 1: never back again while the jaws hold it): the
//   piece goes with the jaws, the rest up to RIP_GAP px behind it, both ragged there, strands of
//   flesh drawn out between them till they snap (EcoAtlas.drawStrands).
// - What is left of it lies where it lay, its
//   picture cut where the pieces came off and ragged there — torn, not cut: teeth of
//   its own shell standing out of the cut up to TORN_DEPTH px
//   (EcoAtlas.drawStrip), over them a dark rim and pale tatters of flesh
//   (EcoAtlas.drawTorn, TORN_HALF px either way), both a tear's own
//   (biteSeed: the piece torn off and what is left match) —, its head gone with the first piece
//   and each leg with the piece it was on; kept on its back BITTEN_HOLD s
//   more after each bite — and, bitten once, it never rights itself
//   again.
// - The piece (bitten) is drawn in the newt's jaws as a short straight
//   strip of the shell's picture where it was torn from, at its own size,
//   sticking out of them (its middle PIECE_OUT of its length out:
//   drawPiece), ragged at its torn ends.
//
const PIECES = Math.round(1 / PIECE)
const BITTEN_HOLD = 4
const PIECE_OUT = 0.3
const SHAKE = 0.22
const SHAKE_HZ = 11
const SHAKE_TIME = 0.5
const TREMBLE = 0.06
const TORN_HALF = 6.5
const TORN_DEPTH = 5
const RIP_FROM = 0.3
const RIP_LEAST = 0.01
const RIP_OPEN = 4
const RIP_GAP = 7
const MAW_MOST = 34
const STRETCH = 1.08
const SLIDE = { drag: 5, least: 2, rock: 0.022, hz: 2.6, calm: 3.4, most: 0.5 }
const LEGS_DIE = 11
const FITS_HZ = 0.55
export const END = { TAIL: 0, HEAD: 1 }
const BITE_SEED = 997
const MOUTH = { CLEAR: 0, BUSY: 1, FULL: 2 }
const EXIT = { NONE: -1, WAIT: -2 }
const BALL_FEEL = 0.9
//
// Its ball's picture is no round wheel: the shell stands SHELL_OUT px out
// of the strip's middle line at its middle, thinning to nothing at its
// ends (as the sine's power OUT_TAIL toward the tail, OUT_HEAD toward the
// head) — so lying or rolling out on a floor its picture is set down (its
// lie) till the lowest edge of its ring (looked for at LIE_SAMPLES points
// along it) is SHELL_SINK px into the ground, eased at LIE_RATE per s.
//
const SHELL_OUT = 7.6
const OUT_TAIL = 1.8
const OUT_HEAD = 0.8
const LIE_SAMPLES = 24
const SHELL_SINK = 1
const LIE_RATE = 18
//
// The line the hero stands on is the top of that picture, not of a wheel
// round it (on a wheel he stood up to a thorax's height over a ball lying
// with its thin ends up): how high its ring's outer edge stands at each px
// across it (inst.top: TOP_HALF px either side of its middle, each of the
// LIE_SAMPLES points kept for the columns TOP_STAMP px either side of it),
// read as it lies turned now.
//
const TOP_HALF = 16
const TOP_STAMP = 2
const CLIMB_CHANCE = 0.3
const NEWT_DEN_CHANCE = 0.2
const CLIMB_NEAR = 260
const CLIMB_LEAST = 30
const BURN = 0.0025
const HUNGRY = 0.6
const AWAKE = 150
//
// In the pit, one lying short of its chamber — stopped by the eye's root or
// behind another in the narrow way by the mouth — naps PIT_NAP s at the
// most and goes out: a row slept there curled for minutes, each waiting for
// the one above it, more rolling in on top.
//
const PIT_NAP = 2
//
// A newcomer starts COME_FROM px past the far end of the way in, out of
// the world (the way runs on there as it ends), so all of it crawls in.
//
const COME_FROM = 70
const SLEEP = 10
const SLEEP_RANGE = 16
const TURN_TIME = 0.34
const TURN_CREEP = 0.15
const BROAD = { shell: 1.15, head: 1 }
const LEG_OUT = [4, 8, 9.5]
const TURN_LIFT = 2
//
// Neither its nose (NOSE_ON px past its head's middle) nor its tail goes into the ground out in the cave, walking or
// turning round: the ground under each looked for by a ray, that end of it is
// held up over it (CLEAR_MOST px at the most, raised CLEAR_UP px/s at the
// fastest, let down again eased at CLEAR_RATE per s) and
// the rest of its shell with it, less and less to its other end — on a pool's
// bank, or its hump, its body arched for the turn put its nose in the soil.
// Turning, it is looked at lying either way: its nose comes to where its
// tail was. Each
// end of the shell counts too, SHELL_EDGE px under its middle line.
//
const SHELL_EDGE = 7
const NOSE_ON = 7
const CLEAR_MOST = 48
const CLEAR_UP = 2400
const CLEAR_RATE = 14
const DEN = { IN: 0, REST: 1, OUT: 2, FALL: 3 }
const DEN_ROLL = 420
const DEN_ROLL_MOST = 150
const DEN_LOOK = 4
const DEN_AWAY = 34
const NOD_PX = 4
const NOD_HZ = 7.5
const NOD_HZ_VARY = 0.4
const NOD_SHARE = 0.4
const NOD_EASE = 6
const NOD_LEAST = 0.001
const ARCH_PX = 1.2
const ARCH_LAG = 1
const CRUNCH_EVERY = 1.1
const CRUNCH_EVERY_RANGE = 1.5
const SNOUT = 2
const WAIT_TURN = 2
const CURL_TIME = 0.4
const CURL_R = 66
const OPEN = 2
const OPEN_RANGE = 5
const DEN_OPEN = 5
const DEN_OPEN_RANGE = 15
const UNCURL = 0.7
const FLING_X = 240
const FLING_UP = 160
const FLING_SPIN = 0.25
const OPEN_TIME = 0.4
const CURL_PACE = [0.6, 1.7]
const OPEN_PACE = [0.6, 1.4]
const SHY = [0.6, 1.5]
const STARTLE_LAG = 0.35
const FLIP = 8
const FLIP_RANGE = 3
const RIGHT_TIME = 0.9
const HOP = 150
const ROLL_G = 900
const ROLL_DRAG = 180
//
// The last hall's ramp (Layout.RAMP) is smooth from where it falls away on: a ball rolls down it
// slowed by RAMP_DRAG only, through the cup and off its lip. Only one that has rolled all the way
// from the slope's very top (`ranFrom`: where it last lay or rolled back; no farther than LEAP.top) and comes
// at LEAP.least px/s or more flies on over the lake in one arc (thrown up at LEAP.up), to the first of
// LEAP.spots none lies within LEAP.apart px of; there it keeps LEAP.keep of its speed
// at each bounce, and is of the far bank's from then on (its pen's `kin`). Any other goes off
// the lip at LEAP.short px/s at the most, the way the lip points: into the lake.
// Something may stand across a floor (eco.gate: the small root on the lip): a ball come from the
// left bounces off it.
//
const RAMP_DRAG = 40
const LEAP = { top: Layout.RAMP.slopeX + 60, short: 260, least: 130, up: 500, spots: [3590, 3530], apart: 26, land: 3578, keep: 0.16 }
const FALL_G = 1500
const REST_SPEED = 7
const REST_SLOPE = 0.14
//
// A ball lying against another down the slope from it (restL / restR, set
// by cave-eco.js) and slower than LEAN_SPEED px/s rests on it: the slope
// no longer rolls it on (pressed into a hollow by the others it shook,
// rolled in and shoved back every other frame). One that cannot give way
// down the slope (stuckL / stuckR: a row the hero pushes up a slope, held
// by him at its foot) is not rolled back by the slope at all, at any pace
// — rolled back and pushed up again every frame, the row shook.
//
const LEAN_SPEED = 30
//
// The pool in the chamber's pocket, and the depths' once it is clear
// (Habitat.poolSpan), it keeps out of:
// walking there, it goes no nearer the water than POOL_SHORE px (its
// middle; more than a ball's radius, so that curling up there it does not
// lie in it) and turns back; a ball rolling at it stops at its edge as at a
// wall. One in it all the same (thrown in) opens at once if it is a ball,
// and walks out to its nearer shore and WALK_OFF px on, away from the
// water; out of it, for WET_BRAVE s nothing makes it curl up there (with
// no burrow to run to by the pool, it did, right at the shore): scared, it
// crawls on off away from the water.
//
const POOL_SHORE = 18
const POOL_SHALLOW = 2
//
// The mounds (Layout.LOUSE_RIDGES: at the corridor's left end, at the left
// end of the chamber's shelf, on the red pool's left bank) none gets over on
// its own going the way each is there against (`way`). A walking one goes no
// farther than RIDGE_STOP px short of its crest. A ball nothing drives (see
// DRIVE_HOLD) coming toward it is slowed by the loose soil before it — no
// faster there than stops it at that line braking RIDGE_BRAKE px/s² — and
// never crosses the line. Driven (the hero pushing it, or a ball of a row he
// pushes) it goes over and on down.
//
const RIDGE_STOP = 14
const RIDGE_BRAKE = 1000
const RIDGE_SLACK = 1
//
// A ball that rolls into the pocket's pool is braked by its water
// (WADE_DRAG px/s² over the ground's own drag, the basin's slope pulling
// it no more) and opens once it is slower than WADE_STILL px/s — at any
// pace it stopped dead at the water's edge and opened there. The hero
// wading by pushes none in the water: it is opening.
//
const WADE_DRAG = 1400
const WADE_STILL = 25
//
// In a muddy pool too deep to wade (Habitat.isDeep) it drowns (drown): a ball driven in (`sent`:
// from a shove till it lies still again; any other stops at the edge) rolls down the bank under the
// water, opens there on its back, kicking, its way on dying away (`slow` a second), sinks no
// faster than `fall` px/s and slides on down the bed at `slide` px/s a px of its slope; once the bed under it is flatter
// than `flat`, or `long` s after it went under, it fades into the mud over `fade` s and is gone.
//
const DROWN = { slow: 2.6, pull: 260, fall: 62, slide: 85, flat: 0.3, long: 9, fade: 1.8, look: 40, span: 6 }
//
// A ball in the depths' pool is braked by its water, as in the pocket's:
// no faster there than POOL_BALL_MOST px/s (kicked hard, it shot through
// and out of the far side) and slowed by WADE_DRAG, so it stays in. It
// opens as soon as nothing has moved it for POOL_OPEN_WAIT s (nothing
// shoving it, the hero not against it) and crawls out, POOL_RUN px/s (as out of any water). A
// ball rolls into that pool only driven in — the hero pushing it, or a ball of a row
// shoving it (`driven`: for DRIVE_HOLD s after either) —: one rolling on
// by itself (kicked on and let go, down the bank's slope) stops at its
// edge as at a wall; no woodlouse goes in on its own.
//
const POOL_OPEN_WAIT = 0.15
const POOL_RUN = 80
const POOL_BALL_MOST = 220
const DRIVE_HOLD = 0.2
//
// The red pool poisons it (while it is red): one that has touched its water — walking, or
// rolled through as a ball, however fast — is poisoned for good and dies
// POISON_DELAY s after (at random, each its own: `poisonIn`), wherever it
// is by then (down a burrow, it dies as it comes out; held by a stalk-eye,
// when it is let go). One in the water crawls out of it
// (runOutOfPool) and, out of it, crawls on weakly (walking) POISON_RUN px
// past its bank (at random, between the two — or till it gets no
// farther, POISON_MOST s at the most), then goes about as it did; when its
// time is up it turns over onto its back for good
// (`dying`: on its back, never righting itself) and kicks its legs the
// less as it dries (their kick that share of its own, to DRY_KICK_POW),
// browning to DRY_RGB (COLORS.louseDry: its picture multiplied by it)
// over DRY_TIME s, till it lies still — dead (`dead`: out of its pen, a
// husk only).
//
const POISON_RUN = [30, 110]
const POISON_MOST = 6
const POISON_DELAY = [6, 25]
const DRY_TIME = 7
const DRY_KICK_POW = 1.6
const DRY_RGB = parseHex(CAVE_CFG.eco.colors.louseDry)
const BYTE_MAX = 255
const WALK_OFF = 140
const WET_BRAVE = 3
const BOUNCE = 0.28
const BOUNCE_FROM = 240
const LAND_KEEP = 0.8
const WALL_BOUNCE = 0.3
const EDGE_OUT = 14
//
// The ground sunk under a ball by more than LEDGE_DROP px, and by more than
// LEDGE_STEEP px a px it has moved, is a ledge: it falls off it (put on the
// soil at its foot at once, it was 140 px lower the next frame).
//
const LEDGE_DROP = 16
const LEDGE_STEEP = 4
const COARSE = 0.1
const PUSH = 0.92
const HERO_HALF = 11
//
// A ball lying in the hero (curled up right where he stands, shoved into
// him by a row) comes out to his side at his own pace and PUSH_OUT px/s
// more, never at a jump.
//
const PUSH_OUT = 150
const HERO_NEAR = 4
const PUSH_LOW = 10
const PUSH_HIGH = 0.3
const PUSH_RISE = 1.2
const HOLE_SPEED = 60
const DEN_SPEED = 170
const HOLE_FIT = 0.7
const RUSH_FROM = CFG.game.moveSpeed * 0.75
//
// The pit (cave-burrow.js PITS) takes a ball over PIT_FIT of its mouth's
// half width.
//
const PIT_FIT = 1.3
const SINK = 3
const ROLL_TREMOR = 0.35
const ROLL_TREMOR_FROM = 30
const ROLL_TREMOR_EVERY = 0.5
const LAND_TREMOR = 0.45
const LINE_HALF = 0.82
const LINE_SPEED = 40
const GROUND_PROBE = 8
const REST_LOOK = 3
const REST_PAD = 16
const REST_EASE = 2
const REST_OFF = 1.5
const FALL_LOOK = 1.5
const EDGE_SLACK = 22
const NUDGE = 70
//
// Its look. Its shell is one strip along its back, SHELL points from
// tail to head, and every change of its shape is that strip bending,
// never one picture swapped for another:
// - walking, the strip lies along the ground (LEN px), its middle
//   SPINE_UP px over it, its legs stepping under it (HIPS: where they
//   are hinged — [px ahead of its middle, px toward the ground], the far
//   side's five first). Where the ground is not straight under it its
//   body bends round over a bump as it does curling up, and straightens
//   out over a hollow (see FLEX_ARC) —, and a leg whose foot lies farther off
//   than it is long is drawn out to it (up to LEG_STRETCH of its length).
//   In a burrow it walks the bore's floor the same way, on its legs,
//   bent by as much as the way turns between its two ends (up to
//   BEND_MOST rad either way, coming to it at TILT_RATE per s);
// - its head sits in the hole at the front of its shell, low under its
//   last plate: HEAD_HOLE of the shell picture's length from its tail
//   and of its height from its back; its mouth: MOUTH_AT px on from there
//   along it and down toward its belly;
// - curling (curl 0 … 1, over CURL_TIME s), it bends round into a ring:
//   CURL_ARC of a circle, its plates as big as ever (the shell keeps its
//   length round the ring: it does not shrink), its head drawn in and its
//   legs folded away, the ring open (nothing drawn inside it: what is
//   behind shows through); the ring's middle is BALL_R px over the ground
//   and the ring turns as it rolls;
// - thrown on its back by a landing (TOSS), it flies up as a thing thrown
//   does and turns half over in the air, at one pace, away from where he
//   came down, drawing its ends in as it flies; it comes down on its back,
//   bounces a little and rocks itself still. Turning over to die it only
//   rolls: a hop of FLIP_HOP px and half a turn in FLIP_TIME s. There its
//   legs wave in the air (LEGS: where along its back each is hinged; SPLAY
//   rad apart at the ends, waving WAVE rad at WAVE_HZ, each LEG_PHASE on
//   from the one before);
// - righting itself (RIGHT_TIME s), it first rocks (ROCKS swings of up
//   to ROCK_TURN rad over the first ROCK of the time), then rolls on over
//   the other half turn with a hop of RIGHT_HOP px.
// Whatever it does it turns about a point PIVOT px under the middle of
// its back (the ring's own middle, once it is one). Held in a hand it
// flexes between HELD_CURL - HELD_FLEX and + HELD_FLEX of a curl at
// HELD_HZ, kicking — less and less as it dies; the middle of its back
// lies at the point it is held by (its pivot HELD_PIVOT px under that).
//
const SHELL = 12
const LEN = LENGTH
const CURL_ARC = Math.PI * 1.9
const RING = LEN / CURL_ARC
const ARC_MIN = 0.02
const PIVOT = 6.7
const SPINE_UP = 12.7
const HEAD_HOLE = [0.88, 0.78]
const HEAD_IN = 0.5
//
// Turning round: from where on its shell lies over its head, and how much of its line
// is left as it is seen end on.
//
const SHELL_FRONT = 0.84
const SHOWN_LEAST = 0.05
const MOUTH_AT = { on: 7.5, down: 3 }
const HIPS = [[-9, 0.5], [-2, 0.5], [5, 0.5], [11, 0.5], [17, 0.5], [-11, 1], [-4, 1], [3, 1], [9, 1], [15, 1]]
const FAR_LEGS = 5
const STRIDE = 9
const LIFT = 2.5
const TILT_RATE = 8
//
// Walking in sight it feels the ground (what may be stood on: a ball's
// top too) under its two ends (FEEL_ENDS of its half length off its
// middle) and its middle: tilted along the line between its ends, its
// middle on the higher of the ground under it and that line's middle,
// risen or sunk to it at LIFT_RATE a second (a step of more than
// LIFT_SNAP px at once) — over another woodlouse it goes up and over it
// end first, bending over it (archOver), never popping up onto it whole
// nor swinging round its middle.
//
const FEEL_ENDS = 0.8
const WALL_TILT_MOST = 1.45
const LIFT_RATE = 16
const LIFT_SNAP = 14
const BEND_MOST = 0.55
//
// Walking in sight its shell is no stiff plate: over a bump it bends the
// one way it can — round, as it does curling up (its ends down) — as far
// as the ground under its ends (a ray finds it under each) lies below the
// line through its middle (FLEX_ARC turns that sag into the arc's angle),
// never past BEND_MOST; in a hollow it never bends the other way: it
// straightens out, no more.
//
const FLEX_ARC = 8
//
// It is never seen to jump: where its place is taken anew — down a burrow
// or out of it, onto a stone's face or off it, its ground found higher or
// lower under it — and it moves more than JUMP_MOST px in a step (not as
// a ball, not falling, nor in a step longer than JUMP_DT s), it is drawn
// where it was and the step between eased out at SLIP_RATE per s.
//
const SLIP_RATE = 10
const JUMP_MOST = 6
const JUMP_DT = 0.05
const LEG_STRETCH = 1.25
const HIP_DOWN = 1
const FLIP_TIME = 0.38
const FLIP_HOP = 13
//
// The toss: `up` px high, up to `less` of it less at `far` px from the
// landing, `vary` of it more or less by chance; `g`: what pulls it down
// (px/s²); `drift`: how fast it is carried off meanwhile (px/s); `lag`: how
// long the blow takes to reach it (s a px); `bend`: how far it bends round
// in the air (rad); `bounce`: how much of its height it bounces up once;
// it rocks `rock` rad at `rockHz` rad/s, dying away at `calm` per s.
//
const TOSS = { up: 40, less: 0.35, far: 150, vary: 0.12, g: 1150, drift: 44, lag: 0.0005, bend: 0.8, bounce: 0.09, rock: 0.24, rockHz: 13, calm: 4.5 }
const TOSS_OVER = 1.5
const ROCK = 0.5
const ROCKS = 3
const ROCK_TURN = 0.4
const RIGHT_HOP = 7
const LEGS = [0.26, 0.41, 0.56, 0.71, 0.86]
//
// Each woodlouse has a leg pose of its own (`legPose`: each leg's turn off
// its even splay and its shin's bend off it, drawn once at random up to
// LEG_JITTER rad) that the legs of one dying on its back settle into as
// they dry and stop kicking, and keep after it is dead: no two lie with
// their legs alike, none with them all parallel.
//
const LEG_JITTER = { way: 0.7, bend: 1.1 }
const BELLY_OUT = 4
const SPLAY = 0.9
const WAVE = 0.55
const WAVE_HZ = 2.4
const LEG_PHASE = 1.3
const LEG_FOLD = 0.6
const KICK = { back: 1, righting: 0.7, curled: 0.25 }
const HELD_CURL = 0.35
const HELD_FLEX = 0.22
const HELD_HZ = 1.7
const HELD_PIVOT = 10
const DEN_LOW = 3
const DRAW_PAD = 40
const HALF = 0.5
//
// A woodlouse walking in a burrow lies along the burrow's red line itself
// (Burrow.surfaceAt: its walls and floors, its falls climbed down the
// wall beside them, past the lip the floor's own line): its shell laid
// point by point CHORD px apart along that line, its strip SPINE_UP -
// DEN_LOW px off it (DEN_LOW more as it comes out onto the floor), so it
// bends round every turn of the line and none of it floats or sinks;
// the line is sampled every CHAIN_STEP px, CHAIN_MAX times at the most.
// It makes for the floor LEN / 2 px out from the lip to go in, and has
// come out once all of it lies out there (EXIT_ROOM).
//
const CHORD = LEN / (SHELL - 1)
const CHAIN_STEP = 1
const CHAIN_MAX = 120
const EXIT_ROOM = LEN * HALF + 2
const ENDS = [-HALF, HALF]
const TAU = Math.PI * 2
const DEG = 180 / Math.PI
//
// While the way past the chamber's guarding stalk-eye is shut (cfg.way,
// cave-eco.js: open once the eye is blind) one walking on that eye's floor
// never goes by it: it stays on its own side, BAR_KEEP px short of the
// eye's foot.
//
const GUARD = Layout.STALK_EYES.find(eye => eye.guard)
const restLines = new WeakMap()
const HEAD = { x: 0, y: 0, tx: 0, ty: 0, girth: 1 }
const SUNK = { left: 0, right: 0 }
const MOUTH_NOW = { x: 0, y: 0 }
const START = { x: 0, y: 0 }
const NEXT = { x: 0, y: 0 }
const SAMPLE = { x: 0, y: 0, nx: 0, ny: 0, open: 0 }
const BAR_KEEP = 14

/**
 * Creates a woodlouse walking on a floor.
 * @param {Object} cfg
 * @param {Object} cfg.floor - The floor it stands on (Habitat)
 * @param {number} cfg.x - World X
 * @param {number} cfg.id - Its number among the woodlice (names its line)
 * @param {Object} cfg.parts - The animals' parts (EcoAtlas.bake)
 * @param {Array<Object>} cfg.holes - Every hole (Burrow.get().holes)
 * @param {{open: boolean}} [cfg.way] - The way past the guarding stalk-eye (cave-eco.js; none: nothing bars it)
 * @returns {Object} Woodlouse
 */
export function create(cfg) {
  const pace = paceOf()
  const inst = {
    live: true,
    id: `louse${cfg.id}`,
    holes: cfg.holes,
    way: cfg.way ?? null,
    floor: cfg.floor.i,
    x: cfg.x,
    y: Habitat.walkY(cfg.floor, cfg.x) - BODY_UP,
    vx: 0,
    vy: 0,
    thud: 0,
    grounded: true,
    dir: Math.random() < HALF ? -1 : 1,
    tilt: 0,
    slip: { x: 0, y: 0 },
    clear: { left: 0, right: 0 },
    clearDt: 0,
    state: STATE.WALK,
    t: 0,
    curl: 0,
    roll: 0,
    spin: 0,
    energy: HALF + Math.random() * HALF,
    awake: Math.random() * AWAKE * HALF,
    calm: 0,
    wetFor: 0,
    poolWait: 0,
    poisoned: false,
    poisonIn: -1,
    poisonRun: 0,
    poisonFor: 0,
    dying: false,
    drownFor: -1,
    fade: 0,
    dry: 0,
    dead: false,
    tint: null,
    driven: 0,
    sent: false,
    ranFrom: cfg.x,
    rushed: 0,
    frameX: cfg.x,
    pace,
    openAfter: (OPEN + Math.random() * OPEN_RANGE) * pace.shy,
    startleIn: -1,
    coiled: false,
    shunX: 0,
    shunFor: 0,
    cameFrom: 0,
    queued: false,
    pen: null,
    post: null,
    errand: null,
    lie: 0,
    top: new Float32Array(TOP_HALF * 2 + 1).fill(Infinity),
    pull: 0,
    maws: Object.values(END).map(() => ({ share: 0, x: 0, y: 0, pull: 0, rip: 0, follow: 0, off: 0, isFresh: false, dx: 0, dy: 0, ax: 0, ay: 0 })),
    slideV: 0,
    rock: 0,
    rockV: 0,
    struggle: 1,
    ripped: { xs: new Float32Array(SHELL), ys: new Float32Array(SHELL) },
    shake: 0,
    gone: 0,
    left: 1,
    goal: cfg.x,
    wait: Math.random() * PAUSE_RANGE,
    flipFor: 0,
    toss: { up: 0, time: 0, way: 0, vx: 0 },
    stood: false,
    restL: false,
    restR: false,
    inRow: false,
    parted: 0,
    byHero: 0,
    byNewt: 0,
    stone: 0,
    stoneAt: NaN,
    stoneT: NaN,
    atWall: 0,
    leapt: false,
    stuckL: false,
    stuckR: false,
    jamL: false,
    jamR: false,
    passed: false,
    plug: null,
    gnaw: false,
    atRoot: false,
    atSpot: false,
    stand: null,
    rear: 0,
    nodShare: 0,
    bumped: false,
    sweep: false,
    nodPhase: Math.random() * Math.PI * 2,
    shellH: cfg.parts.louseShell.h,
    chewN: 0,
    nodHz: NOD_HZ * (1 + (Math.random() * 2 - 1) * NOD_HZ_VARY),
    wasGnaw: false,
    crunchIn: Math.random() * CRUNCH_EVERY,
    leaving: false,
    waited: 0,
    home: nearestHole(cfg.holes, cfg.floor.i, cfg.x, -1),
    into: -1,
    den: -1,
    denS: 0,
    upDen: false,
    wall: { x: 0, y: 0, nx: 0, ny: 0, tx: 0, ty: 0 },
    wallEnd: { x: 0, y: 0, nx: 0, ny: 0, tx: 0, ty: 0 },
    stage: DEN.IN,
    emergeAt: 0,
    lainFor: 0,
    turn: 1,
    climbs: Climb.get(),
    climb: -1,
    wantClimb: -1,
    climbS: 0,
    climbTo: 0,
    climbUp: 1,
    climbV: 0,
    p: { x: 0, y: 0 },
    q: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0, ux: 1, uy: 0 },
    atFood: false,
    shookAt: -Infinity,
    phase: Math.random() * TAU,
    legPose: LEGS.map(() => ({ way: (Math.random() * 2 - 1) * LEG_JITTER.way, bend: (Math.random() * 2 - 1) * LEG_JITTER.bend })),
    legs: Legs.create({ hips: HIPS, thigh: cfg.parts.louseThigh0.len, shin: cfg.parts.louseShin0.len, stride: STRIDE, lift: LIFT, bend: -1, stretch: LEG_STRETCH }),
    pose: { x: 0, y: 0, fx: 1, fy: 0, side: 1, speed: 0, rays: false, drop: undefined },
    round: RoundTurn.create(),
    shell: { ...cfg.parts.louseShell, w: LEN },
    joints: HIPS.map(newJoints),
    laidLeg: newJoints(),
    v: cfg.parts.louseHead.anchor.clone(),
    bend: 0,
    sx: new Float32Array(SHELL),
    sy: new Float32Array(SHELL),
    cx: new Float32Array(SHELL),
    cy: new Float32Array(SHELL),
    surf: { x: 0, y: 0, nx: 0, ny: 0, open: 0 },
    placedDen: false,
    laid: false,
    placed: false,
    line: null,
    span: { x1: 0, x2: 0 },
    thinkAt: 0,
    lag: 0
  }
  inst.line = { moving: true, id: inst.id, span: () => lineSpan(inst), at: x => lineAt(inst, x) }
  return inst
}

/**
 * The woodlouse's thoughts (while it is not a ball on the move): what
 * threatens it — it curls or runs for a hole —, its energy, how long it
 * has been awake, and where to walk next.
 * @param {Object} inst - Woodlouse
 * @param {number} dt - Seconds since it last thought
 * @param {Object} told - What its senses give it: `threat` (true: something that eats it or tramples it is near), threatX (where), threatD (how far, px), foodX (the nearest food it knows on its floor, NaN: none)
 * @param {Object} eco - The burrows' world: its floors, its woodlice (eco.lice: who lies in which burrow), the hero (eco.hero.ride: whose back he stands on)
 */
export function think(inst, dt, told, eco) {
  inst.energy = Math.max(0, inst.energy - BURN * dt)
  inst.stood = eco.hero.ride === inst.id
  inst.calm = told.threat || inst.stood || inst.state === STATE.ROLLING ? 0 : inst.calm + dt
  inst.wetFor = Math.max(0, inst.wetFor - dt)
  inst.shunFor = inPen(inst, inst.x) ? Math.max(0, inst.shunFor - dt) : inst.shunFor
  if (inst.coiled || inst.den >= 0 || inst.dying) return
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING
  const floor = eco.floors[inst.floor]
  keepPastPool(inst, floor)
  inst.poolWait = ball && inGlowPool(inst, floor) && !isPressed(inst, eco.hero) ? inst.poolWait + dt : 0
  const waded = inWater(inst, floor) && !(inst.sent && Habitat.isDeep(floor)) && Math.abs(inst.vx) <= WADE_STILL
  if (ball && inst.grounded && !inst.stood && inst.curl >= 1 && (waded || inst.poolWait >= POOL_OPEN_WAIT)) {
    inst.vx = 0
    inst.wetFor = WET_BRAVE
    open(inst)
    return
  }
  if (inst.state === STATE.UPSIDE || inst.state === STATE.RECOVER || inst.state === STATE.ROLLING) return
  if (inst.state === STATE.CURLED) {
    inst.calm >= inst.openAfter && !inst.stood && inst.curl >= 1 && open(inst)
    return
  }
  if (inst.climb >= 0) return onWall(inst, told)
  if (inGlowPool(inst, floor)) return runOutOfPool(inst)
  if (wadeOut(inst, floor)) return
  if (inst.poisoned) return crawlPoisoned(inst, dt)
  if (told.threat) {
    if (inst.wetFor > 0) return crawlOff(inst, eco.floors[inst.floor])
    const runs = told.threatD > CURL_R && flee(inst, told.threatX, eco)
    runs || curlUp(inst)
    return
  }
  inst.state = STATE.WALK
  inst.awake += dt
  inst.wait -= dt
  if (inst.errand) return headFor(inst, inst.errand)
  if (inst.into >= 0 || inst.wantClimb >= 0 || (inst.wait > 0 && Math.abs(inst.goal - inst.x) > ARRIVE)) return
  if (inst.awake >= AWAKE && !inst.post && goHome(inst, eco)) return
  const hungry = inst.energy < HUNGRY && !Number.isNaN(told.foodX) && inPen(inst, told.foodX)
  inst.atFood = hungry && Math.abs(told.foodX - inst.x) <= FEED_REACH
  inst.goal = hungry ? told.foodX + (Math.random() * 2 - 1) * FEED_REACH : roamGoal(inst, eco)
  inst.wait = PAUSE + Math.random() * PAUSE_RANGE
  inst.wantClimb = -1
  !hungry && !inst.pen && Math.random() < CLIMB_CHANCE && aimAtWall(inst, floor)
}

/**
 * Whether it may be sent on an errand now: on its feet on its floor — or a
 * ball lying still there, to go once it opens (sooner than others:
 * openDelay) —, about no business of a burrow's or a wall's, none of it
 * dying, the hero not at it.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function canRunErrand(inst) {
  const free = inst.state === STATE.WALK ? inst.curl <= 0 : inst.state === STATE.CURLED && !inst.stood && inst.driven <= 0
  return inst.live && free && inst.den < 0 && inst.climb < 0 && inst.into < 0 && inst.grounded && !inst.coiled && !inst.poisoned && !inst.dying && !inst.errand && !inst.post
}

/**
 * Whether an errand's walk to x on its floor would take it there: past its
 * pen's end if need be, never past the guarding stalk-eye, over a pool's
 * water or the mound over the shaft.
 * @param {Object} inst - Woodlouse
 * @param {Object} floor - Its floor
 * @param {number} x - World X to get to
 * @returns {boolean}
 */
export function canReach(inst, floor, x) {
  return Math.abs(walkGoal(inst, floor, x, x) - x) <= ARRIVE
}

/**
 * Sends it to gnaw a root: to `errand.x` on its floor, its head the way
 * `errand.dir` there.
 * @param {Object} inst - Woodlouse
 * @param {{x: number, dir: number}} errand - Where it stands to gnaw and the way it faces
 */
export function setErrand(inst, errand) {
  inst.errand = errand
  inst.openAfter = Math.min(inst.openAfter, openDelay(inst))
  inst.wantClimb = -1
  headFor(inst, errand)
}

/**
 * Its errand over: it goes about as before.
 * @param {Object} inst - Woodlouse
 */
export function endErrand(inst) {
  inst.errand = null
  inst.atRoot = false
  inst.wait = 0
}

/**
 * Whether it is still on an errand (see the header for what drops it).
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isOnErrand(inst) {
  return Boolean(inst.errand)
}

/**
 * Moves the woodlouse on: walking with its legs, or as a ball under the
 * ground's pull and the hero's push; its curling, lying on its back,
 * righting itself, going down a hole and coming up.
 * @param {Object} inst - Woodlouse
 * @param {number} dt - Seconds to move it by
 * @param {Object} eco - The burrows' world: its time, floors, tremors, the hero (eco.hero)
 * @param {boolean} seen - Whether it is in sight (its legs are worked out)
 */
export function onUpdate(inst, dt, eco, seen) {
  inst.driven = Math.max(0, inst.driven - dt)
  inst.rushed = Math.max(0, inst.rushed - dt)
  const x = inst.x
  const ground = inst.y + middleUp(inst)
  const free = isFree(inst)
  inst.laid = false
  poisonOn(inst, dt, eco)
  move(inst, dt, eco, seen)
  catchJump(inst, x, ground - middleUp(inst), dt, free)
  slipOn(inst, dt)
  layLie(inst, dt)
}

/**
 * The climber has let it go in the air: it is a ball there, falling (it
 * lands as any falling ball does, and unrolls once it feels safe).
 * @param {Object} inst - Woodlouse (just made, see cave-eco.js)
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of its middle
 */
export function dropAt(inst, x, y) {
  inst.x = x
  inst.y = y
  inst.vx = 0
  inst.vy = 0
  inst.into = -1
  inst.wantClimb = -1
  inst.climb = -1
  inst.calm = 0
  inst.openAfter = openDelay(inst)
  inst.grounded = false
  setState(inst, STATE.CURLED)
}

/**
 * A hard landing beside it: a walking woodlouse is thrown on its back (in
 * the pool's water: it runs out of it, see wadeOut); a ball only hops.
 * @param {Object} inst - Woodlouse
 * @param {Object} floor - Its floor
 * @param {number} x - World X of the landing
 */
export function jolt(inst, floor, x) {
  if (inst.climb >= 0) return curlUp(inst)
  if (inst.state === STATE.CURLED || inst.state === STATE.ROLLING) {
    inst.vy = -HOP
    inst.grounded = false
    unplug(inst)
    return
  }
  if (inst.state !== STATE.WALK && inst.state !== STATE.ESCAPE) return
  if (wadeOut(inst, floor)) return
  inst.flipFor = FLIP + Math.random() * FLIP_RANGE
  inst.into = -1
  setState(inst, STATE.UPSIDE)
  throwUp(inst, x)
}

/**
 * The ground has jumped under it (the hero came down near by, not right
 * on it): a walking woodlouse curls up where it stands (in the pool's
 * water: it runs out of it, see wadeOut).
 * @param {Object} inst - Woodlouse
 * @param {Object} floor - Its floor
 */
export function startle(inst, floor) {
  if (inst.state !== STATE.WALK && inst.state !== STATE.ESCAPE) return
  if (wadeOut(inst, floor)) return
  inst.calm = 0
  inst.startleIn < 0 && (inst.startleIn = Math.random() * STARTLE_LAG)
}

/**
 * Whether a stalk-eye may coil round it now: alive, out on a floor, going
 * by — on its feet (walking or running) or a ball rolling along the
 * ground — not climbing, not in the air, not held already.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isCoilable(inst) {
  const going = inst.state === STATE.WALK || inst.state === STATE.ESCAPE || inst.state === STATE.ROLLING
  return inst.live && going && inst.den < 0 && inst.climb < 0 && inst.grounded && !inst.coiled && !inst.plug
}

/**
 * A stalk-eye has coiled round it: it curls up where it is — a ball
 * rolling by stops where it is — a ball held fast (its middle now the
 * ball's).
 * @param {Object} inst - Woodlouse
 */
export function coil(inst) {
  inst.cameFrom = inst.state === STATE.ROLLING && inst.vx !== 0 ? -Math.sign(inst.vx) : -inst.dir
  inst.calm = 0
  inst.state === STATE.ROLLING ? stopBall(inst) : curlUp(inst)
  inst.coiled = true
}

/**
 * The stalk-eye lets it go: flung off back the way it came (rolled or
 * walked) to it — cameFrom, taken as it was caught; by one that guards a
 * way, to the side it keeps —, a ball in the air (see FLING_X); it keeps
 * away from it a while (SHUN).
 * @param {Object} inst - Woodlouse
 * @param {number} fromX - World X of the stalk-eye's foot
 * @param {number} [side=0] - The side it is flung to (-1: left, 1: right; 0: back the way it came)
 */
export function fling(inst, fromX, side = 0) {
  inst.coiled = false
  throwBack(inst, fromX, side)
  inst.grounded = false
  inst.calm = 0
  inst.openAfter = openDelay(inst)
  inst.shunX = fromX
  inst.shunFor = SHUN
  unplug(inst)
  setState(inst, STATE.ROLLING)
}

/**
 * The stalk-eye that held it has strangled it: let go of, it turns over and dies there.
 * @param {Object} inst - Woodlouse
 */
export function smother(inst) {
  inst.coiled = false
  sicken(inst)
}

/**
 * It has gone under in water too deep for it: it sinks and is gone (see DROWN).
 * @param {Object} inst - Woodlouse
 */
export function drown(inst) {
  unplug(inst)
  inst.dying || dieOnBack(inst)
  inst.drownFor = 0
  inst.vy = Math.min(inst.vy, DROWN.fall)
  inst.grounded = false
  inst.floor = -1
  inst.pen = null
  inst.turn = 1
}

/**
 * Whether it is drowning (see DROWN).
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isDrowning(inst) {
  return inst.drownFor >= 0
}

/**
 * Whether it rolls or flies as a ball.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isOnTheRoll(inst) {
  return inst.state === STATE.ROLLING
}

/**
 * Keeps it in a pen: on its floor between the pen's ends only (see the
 * header).
 * @param {Object} inst - Woodlouse
 * @param {{x1: number, x2: number}} pen - Its pen (one of Layout.LOUSE_PENS)
 * @param {{x1: number, x2: number}|null} [post=null] - The stretch of it that it does not leave for now
 */
export function keepWithin(inst, pen, post = null) {
  inst.pen = pen
  inst.post = post
}

/**
 * A newt has set out for it as it lies on its back: it does not right itself
 * for another `time` s.
 * @param {Object} inst - Woodlouse
 * @param {number} time - Seconds
 */
export function lieFor(inst, time) {
  inst.flipFor = Math.max(inst.flipFor, inst.t + time)
}

/**
 * A newt's jaws have closed on its front end to tear a piece off it (see
 * PIECES): it stays where it lies, on its back.
 * @param {Object} inst - Woodlouse
 */
export function seize(inst) {
  if (inst.state === STATE.RECOVER) {
    setState(inst, STATE.UPSIDE)
    inst.t = TOSS_OVER
  }
  inst.flipFor = Math.max(inst.flipFor, inst.t + BITTEN_HOLD)
}

/**
 * Where a newt's jaws go for it out on a floor (written to `out`): the
 * end it is eaten from, its own or a torn one, as it lies now (its shell laid out here if it has not been
 * drawn since it last moved: out of sight, it is not drawn at all).
 * @param {Object} inst - Woodlouse
 * @param {{x: number, y: number}} out - Written
 * @param {number} end - One of END
 * @param {number} [back=0] - How far from that end along it, of its length
 * @returns {{x: number, y: number}} out
 */
export function biteSpot(inst, out, end, back = 0) {
  inst.laid || (inst.den >= 0 ? layInDen(inst) : layOut(inst))
  const at = Math.round((SHELL - 1) * (end === END.HEAD ? 1 - back : back))
  out.x = inst.sx[at]
  out.y = inst.sy[at]
  return out
}

/**
 * Whether there is more of it left than one piece: both its ends may be torn at at once.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function hasTwoEnds(inst) {
  return inst.left - inst.gone > PIECE + RIP_LEAST
}

/**
 * A newt pulls at the piece in its jaws: it shakes the harder the harder it pulls.
 * @param {Object} inst - Woodlouse
 * @param {number} share - How hard, 0 … 1
 * @param {{x: number, y: number}} mouth - The newt's mouth (world)
 * @param {number} end - The end it holds (END)
 */
export function tug(inst, share, mouth, end) {
  inst.maws[end].pull = share
  inst.pull = Math.max(...inst.maws.map(maw => maw.pull))
}

/**
 * An end of it is in a newt's jaws and goes where they go, the rest of
 * its shell the less the nearer its other end (said anew every frame, else it is let go).
 * @param {Object} inst - Woodlouse
 * @param {number} end - Which (END)
 * @param {number} share - How far it has been taken from where it lay, 0 … 1 (0: let go)
 * @param {{x: number, y: number}} mouth - World point of the mouth
 * @param {number} follow - How much of the way its other end goes, 0 … 1
 */
export function gripped(inst, end, share, mouth, follow) {
  const maw = inst.maws[end]
  const canRip = share > 0 && inst.left - inst.gone > (inst.maws[1 - end].rip > 0 ? 2 : 1) * PIECE + RIP_LEAST
  maw.share = share
  maw.x = mouth.x
  maw.y = mouth.y
  maw.follow = follow
  maw.isFresh = share > 0
  maw.rip = canRip ? Math.max(maw.rip, ease(Math.max(0, maw.pull - RIP_FROM) / (1 - RIP_FROM))) : 0
  share > 0 || (maw.off = 0)
  inst.laid = false
}

/**
 * How far off the mouth that holds an end of it the end was when it was last laid out, along the ground.
 * @param {Object} inst - Woodlouse
 * @param {number} end - Which (END)
 * @returns {number} Px (signed: over 0, the mouth is to its right)
 */
export function strainOf(inst, end) {
  return inst.maws[end].off
}

/**
 * Shoved while it lies on its back, by a newt's snout or its pull: it slides off that way and rocks.
 * @param {Object} inst - Woodlouse
 * @param {number} speed - How much faster it goes by it (px/s, signed)
 */
export function nudge(inst, speed) {
  if (!isHelpless(inst)) return
  inst.slideV += speed
  inst.rockV += speed * SLIDE.rock
}

/**
 * A newt drags it along its floor.
 * @param {Object} inst - Woodlouse
 * @param {number} dx - How far (px, signed)
 */
export function haul(inst, dx) {
  inst.x += dx
  inst.laid = false
}

/**
 * The piece in a newt's jaws has torn off it (see PIECES): it springs
 * back and shakes; the piece comes back, to be drawn in the jaws
 * (drawPiece); once nothing is left of it (isEaten) it is gone.
 * @param {Object} inst - Woodlouse
 * @param {number} end - The end it tore off (END)
 * @returns {{from: number, to: number, xs: Float32Array, ys: Float32Array, girth: Float32Array}} The piece: what share of its length (from its tail) it was
 */
export function bitten(inst, end) {
  const from = end === END.HEAD ? Math.max(inst.gone, wholePieces(inst.left - PIECE)) : inst.gone
  const to = end === END.HEAD ? inst.left : Math.min(inst.left, wholePieces(inst.gone + PIECE))
  end === END.HEAD ? (inst.left = from) : (inst.gone = to)
  inst.flipFor = Math.max(inst.flipFor, inst.t + BITTEN_HOLD)
  inst.maws[end].rip = 0
  inst.maws[end].share = 0
  inst.maws[end].off = 0
  tug(inst, 0, null, end)
  inst.shake = SHAKE_TIME
  return { from, to, xs: new Float32Array(SHELL), ys: new Float32Array(SHELL), girth: new Float32Array(SHELL) }
}

/**
 * Whether nothing is left of it.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isEaten(inst) {
  return inst.left - inst.gone < RIP_LEAST
}

/**
 * Where its ball's picture is drawn (written to `out`): its middle, which
 * stands `lie` px under the physical middle (inst.x, inst.y) — the shell
 * is set down on the ground (see SHELL_OUT) — and its slip. What touches
 * a ball as the eye sees it (a newt's snout) is laid against this.
 * @param {Object} inst - Woodlouse
 * @param {{x: number, y: number}} out - Written: world point
 * @returns {{x: number, y: number}} out
 */
export function pictureOf(inst, out) {
  out.x = inst.x + inst.slip.x
  out.y = inst.y + inst.slip.y + inst.lie
  return out
}

/**
 * Its ball shoved along the ground by dx px (another ball parting from
 * it, or a newt crawling into it): it rolls that far — one shoved back as
 * far as it rolled on stays still, never spinning where it lies. A ball
 * the hero drives (see DRIVE_HOLD) drives the one it shoves. It lies on
 * the ground where it has come to at once (lieDown).
 * @param {Object} inst - Woodlouse
 * @param {number} dx - Px along the ground
 * @param {Object} [by] - The ball that shoves it (none: a newt)
 */
export function shove(inst, dx, by = null) {
  inst.x += dx
  inst.roll += dx / BALL_R
  by && (inst.driven = Math.max(inst.driven, by.driven))
  by && (inst.rushed = Math.max(inst.rushed, by.rushed))
  lieDown(inst)
}

/**
 * Where a woodlouse set down at x on a floor stands clear of the pools:
 * held POOL_SHORE px short of the pocket's pool on `from`'s side (set
 * down round the tunnel's mouth on that pool's bank, a third of them
 * stood in its water), and out of the glowing pool — in its water or
 * within POOL_SHORE px of it, as far back on the shore on `from`'s side
 * as it would have stood over it (set down round a hole by the pool, none
 * starts out in it).
 * @param {Object} floor - The floor (eco.floors)
 * @param {number} x - World X it would stand at
 * @param {number} from - World X it comes from (its hole)
 * @returns {number} World X
 */
export function clearOfPools(floor, x, from) {
  const pool = Layout.GLOW_POOL
  const x1 = pool.x1 - POOL_SHORE
  const x2 = pool.x2 + POOL_SHORE
  const dry = Habitat.dryStep(floor, from, x, POOL_SHORE)
  if (!isPoisonPool(floor) || dry <= x1 || dry >= x2) return dry
  return from < pool.x ? x1 - (dry - x1) : x2 + (x2 - dry)
}

/**
 * Notes where it is as a frame begins (keepOffGlowPool goes by it).
 * @param {Object} inst - Woodlouse
 */
export function markFrame(inst) {
  inst.frameX = inst.x
}

/**
 * Its ball moved on this frame by itself (not driven: see DRIVE_HOLD) —
 * rolling, shoved by a ball rolling on by itself or by a newt — toward
 * the glowing pool, within POOL_SHORE px of its water: stopped there, no
 * nearer it than a woodlouse walks (one already in the water moves on as
 * it will).
 * @param {Object} inst - Woodlouse
 * @param {Object|null} floor - Its floor (eco.floors)
 */
export function keepOffGlowPool(inst, floor) {
  const pool = Layout.GLOW_POOL
  const was = inst.frameX
  const x1 = pool.x1 - POOL_SHORE
  const x2 = pool.x2 + POOL_SHORE
  if (!isPoisonPool(floor) || !isBall(inst) || inst.driven > 0 || isGlowWater(floor, was) || inst.x <= x1 || inst.x >= x2) return
  if (Math.sign(inst.x - was) !== Math.sign(pool.x - was)) return
  inst.x = was <= x1 ? x1 : (was >= x2 ? x2 : was)
  inst.y = restY(inst, floor)
  inst.vx = 0
}

/**
 * Its ball, moved on this frame with nothing driving it (see DRIVE_HOLD) —
 * rolling, shoved by the balls behind it, in the air — never passes a mound
 * that is against it going that way (see RIDGE_STOP): stopped on the near
 * side of it. One that stood past that line as the frame began (the hero has
 * pushed it over) goes on as it will.
 * @param {Object} inst - Woodlouse
 * @param {Object|null} floor - Its floor (eco.floors)
 */
export function keepBehindRidge(inst, floor) {
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING
  if (!ball || inst.den >= 0 || inst.coiled || inst.driven > 0) return
  stopAtRidge(inst, floor, -1)
  stopAtRidge(inst, floor, 1)
}
function stopAtRidge(inst, floor, way) {
  const stop = ridgeStop(floor, way * Math.min(way * inst.x, way * inst.frameX), way)
  if (way * inst.frameX > way * stop + RIDGE_SLACK || way * inst.x <= way * stop) return
  inst.x = stop
  inst.grounded && layOn(inst, floor, 0)
  inst.vx = 0
}

/**
 * Whether its ball does not give way to another rolling into it: plugging
 * a hole, or stood on by the hero.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isFast(inst) {
  return Boolean(inst.plug) || inst.stood
}

/**
 * It has eaten: its energy rises by what the bite was worth.
 * @param {Object} inst - Woodlouse
 * @param {number} worth - 0 … 1
 */
export function feed(inst, worth) {
  inst.energy = Math.min(1, inst.energy + worth)
  inst.atFood = false
}

/**
 * Whether it is a ball out on the ground, free to be pushed (not held,
 * plugging a hole nor stood on).
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isBall(inst) {
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING
  return inst.live && ball && inst.den < 0 && inst.grounded && !inst.coiled && !isFast(inst)
}

/**
 * How much of a ball's width it takes up among the other balls out in the
 * cave: 0 when it is no ball there (walking, held, down a burrow), else
 * as far as it has curled up (1: a whole ball).
 * @param {Object} inst - Woodlouse
 * @returns {number} 0 … 1
 */
export function girth(inst) {
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING
  return inst.live && ball && inst.den < 0 && !inst.coiled ? inst.curl : 0
}

/**
 * How far it reaches into a box (px; under 0 out of it: how far it is
 * from reaching it) — its body's half length round its middle either way,
 * stretched out or curled: the least of its overlaps with the box across
 * and up.
 * @param {Object} inst - Woodlouse
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World box
 * @returns {number}
 */
export function depthIn(inst, box) {
  const half = LEN * HALF
  return Math.min(inst.x + half - box.x1, box.x2 - inst.x + half, inst.y + half - box.y1, box.y2 - inst.y + half)
}

/**
 * Whether it is at the stalk-eye's root in the pit, gnawing it (see
 * gnaw).
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isAtRoot(inst) {
  return inst.atRoot
}

/**
 * Whether, told to gnaw, it has come to its spot on its way (with a root
 * at its mouth there or none left: the gnawing goes on all the same).
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isAtGnawSpot(inst) {
  return inst.atSpot
}

/**
 * Where its mouth would be, gnawing at a place in the burrow it lies in
 * (nothing of it changed) — and how its back would lie there.
 * @param {Object} inst - Woodlouse
 * @param {{s: number, up: boolean, rear: number}} stand - The place: px along the burrow's way, whether it faces up it, how far it is reared up (rad)
 * @param {{x: number, y: number, xs: Float32Array, ys: Float32Array}} out - Written: world point, its back's points from its tail to its head
 * @returns {{x: number, y: number, xs: Float32Array, ys: Float32Array}} out
 */
export function mouthFrom(inst, stand, out) {
  const probe = { ...inst, denS: stand.s, upDen: stand.up, rear: stand.rear, stage: DEN.REST, curl: 0, nodShare: 0, turn: 1, placedDen: false, laid: false, p: { ...inst.p }, q: { ...inst.q }, surf: { ...inst.surf }, slip: { x: 0, y: 0 } }
  for (const key of ['sx', 'sy', 'cx', 'cy']) probe[key] = new Float32Array(SHELL)
  placeInDen(probe)
  mouthSpot(probe, out)
  out.xs = probe.sx
  out.ys = probe.sy
  return out
}

/**
 * Whether it has gone up to a shut mouth and waited there (WAIT_TURN s):
 * only then the pit tells it to gnaw (see cave-eco.js GNAW) — it has
 * tried to get out first.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function hasBumped(inst) {
  return inst.bumped
}

/**
 * Its gnawing at the root run on by a frame: true at each crunch of its
 * own (see CRUNCH_EVERY) — every woodlouse at the root crunches to its
 * own time, none with another —, made as its head dips to the root
 * (`dips`: chews), not while it is lifted off it.
 * @param {Object} inst - Woodlouse
 * @param {number} dt - Frame time (s)
 * @param {boolean} dips - Its head has dipped to the root this frame
 * @returns {boolean} It crunches now
 */
export function crunches(inst, dt, dips) {
  if (!inst.atRoot) return false
  inst.crunchIn -= dt
  if (inst.crunchIn > 0 || !dips) return false
  inst.crunchIn = CRUNCH_EVERY + Math.random() * CRUNCH_EVERY_RANGE
  return true
}

/**
 * Where its mouth is (written to `out`): at the front of its head
 * (MOUTH_AT), as it lies now (its shell laid out here if it has not
 * been drawn since it last moved) — what it gnaws the root with: a bite
 * goes out of the root there, not at the front end of its back over it.
 * @param {Object} inst - Woodlouse
 * @param {{x: number, y: number}} out - Written
 * @returns {{x: number, y: number}} out
 */
export function mouthSpot(inst, out) {
  inst.laid || (inst.den >= 0 ? layInDen(inst) : layOut(inst))
  const head = headAt(inst.shellH, inst.sx, inst.sy, inst.dir, inst.gone, inst.left, null)
  const len = Math.hypot(head.tx, head.ty) || 1
  const tx = head.tx / len
  const ty = head.ty / len
  out.x = head.x + tx * MOUTH_AT.on - ty * inst.dir * MOUTH_AT.down
  out.y = head.y + ty * MOUTH_AT.on + tx * inst.dir * MOUTH_AT.down
  return out
}

/**
 * Whether its head has dipped to the root again since it was last asked
 * (a chew of its own: see NOD_HZ) — at the root only.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function chews(inst) {
  const n = dipsSoFar(inst)
  const chew = inst.atRoot && n !== inst.chewN
  inst.chewN = n
  return chew
}

/**
 * Whether a newt can eat it now: only on its back (or just righting
 * itself) — never as a ball, and a walking one curls before it is
 * reached.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isHelpless(inst) {
  return inst.state === STATE.UPSIDE || (inst.state === STATE.RECOVER && inst.flipFor > 0)
}

/**
 * Whether it is out in the cave (not in a burrow).
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isAbout(inst) {
  return inst.live && inst.den < 0
}

/**
 * How fast it last hit the ground falling, since this was last asked
 * (0: it has not).
 * @param {Object} inst - Woodlouse
 * @returns {number} Px/s
 */
export function thudOf(inst) {
  const thud = inst.thud
  inst.thud = 0
  return thud
}

/**
 * A thorn shooter's fang has run through it as it lay on its back: it dies
 * there as one the red pool poisoned does (see POISON_RUN) — kicking the
 * less as it dries, browning, still at last.
 * @param {Object} inst - Woodlouse
 */
export function pierce(inst) {
  inst.dying || dieOnBack(inst)
}

/**
 * Whether it is poisoned by the red pool, dying or dead (see POISON_RUN):
 * none kept for a later visit.
 * @param {Object} inst - Woodlouse
 * @returns {boolean}
 */
export function isDoomed(inst) {
  return inst.poisonIn >= 0 || inst.poisoned || inst.dying
}

/**
 * The woodlouse is gone (eaten): the hole it plugged is open again.
 * @param {Object} inst - Woodlouse
 */
export function remove(inst) {
  inst.live = false
  unplug(inst)
}

/**
 * Sends it up a way in from out of the world: it starts past the way's far
 * end, past the world's edge, and crawls up all of it on its legs — behind
 * any on that way already.
 * @param {Object} inst - Woodlouse
 * @param {Object} eco - The burrows' world
 * @param {number} hole - The way's index
 * @returns {boolean} It is on its way (false: no room there)
 */
export function comeIn(inst, eco, hole) {
  if (mouthOf(inst, eco, hole) !== MOUTH.CLEAR) return false
  inst.den = hole
  inst.floor = inst.holes[hole].floor
  inst.denS = eco.lice.reduce((s, other) => (other.live && other.den === hole ? Math.max(s, other.denS + IN_LINE) : s), inst.holes[hole].den.len + COME_FROM)
  inst.placedDen = false
  inst.stage = DEN.OUT
  inst.curl = 0
  setState(inst, STATE.HIDING)
  placeInDen(inst)
  return true
}

/**
 * Puts it curled up in a burrow's chamber, to come out later (how one kept
 * down a burrow is put back) — behind those
 * lying there already (see IN_LINE); left where it is when there is no
 * room.
 * @param {Object} inst - Woodlouse
 * @param {Object} eco - The burrows' world
 * @param {number} hole - The burrow's index
 * @param {number} after - Seconds until it comes out
 * @returns {boolean} It is in the burrow (false: no room there)
 */
export function comeUpAt(inst, eco, hole, after) {
  if (mouthOf(inst, eco, hole) !== MOUTH.CLEAR) return false
  inst.den = hole
  inst.floor = inst.holes[hole].floor
  inst.denS = 0
  inst.denS = rowEnd(inst, aheadOf(inst, eco), eco) // behind the one lying nearest the mouth
  inst.placedDen = false
  inst.stage = DEN.REST
  inst.curl = 1
  inst.emergeAt = eco.time + after
  setState(inst, STATE.HIDING)
  placeInDen(inst)
  return true
}

/**
 * Draws the woodlouse as it is now: walking on its legs, curling into
 * its ring or out of it, rolling, going over onto its back, lying there
 * with its legs in the air, righting itself — its shell bent to each
 * shape, its head and its belly with it.
 * @param {Object} inst - Woodlouse
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, k, parts, view) {
  if (inst.x < view.left - DRAW_PAD || inst.x > view.right + DRAW_PAD || inst.y < view.top - DRAW_PAD || inst.y > view.bottom + DRAW_PAD) return
  inst.den >= 0 ? drawInDen(inst, k, parts) : drawOut(inst, k, parts)
}

/**
 * Draws a woodlouse held in the climber's hand: flexing, its legs
 * kicking in the air — as hard as it still struggles.
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{xs: Float32Array, ys: Float32Array}} spine - Arrays to lay its back in (SHELL points at least)
 * @param {number} x - World X of the middle of its back
 * @param {number} y - World Y of the middle of its back
 * @param {number} turn - Its turn (rad)
 * @param {number} struggle - How hard it struggles, 0 … 1
 * @param {number} share - How much of it is left, 0 … 1
 * @param {number} time - The world's time (s)
 */
export function drawHeld(k, parts, spine, x, y, turn, struggle, share, time) {
  const curl = HELD_CURL + Math.sin(time * HELD_HZ * TAU) * HELD_FLEX * struggle
  layShell(spine.xs, spine.ys, x - Math.sin(turn) * HELD_PIVOT, y + Math.cos(turn) * HELD_PIVOT, turn, curl, 1, share, 0)
  drawLooseLegs(k, parts, spine.xs, spine.ys, 1, curl, struggle, time * WAVE_HZ * TAU, share)
  drawShell(k, parts, spine.xs, spine.ys, 1, curl, 1)
}

/**
 * Draws a piece torn off a woodlouse (bitten) held in a newt's jaws: a
 * short straight strip of its shell's picture where it was torn from
 * (its head on the front piece), held at (x, y) by its torn tail end and
 * sticking out from there along `turn` (its middle PIECE_OUT of its
 * length out), its back up, at `size` of its own size (less as it is
 * chewed), ragged where it was torn (its tail end, and its front end too
 * unless it is the head's piece).
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {Object} piece - The piece (bitten)
 * @param {number} x - World X of the jaws
 * @param {number} y - World Y of the jaws
 * @param {number} turn - The way it sticks out (rad)
 * @param {number} size - Share of its size, 0 … 1
 */
export function drawPiece(k, parts, piece, x, y, turn, size) {
  const len = LEN * (piece.to - piece.from) * size
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const mx = x + c * len * PIECE_OUT
  const my = y + s * len * PIECE_OUT
  for (let i = 0; i < SHELL; i++) {
    const at = (i / (SHELL - 1) - HALF) * len
    piece.xs[i] = mx + c * at
    piece.ys[i] = my + s * at
    piece.girth[i] = size
  }
  const seed = biteSeed(piece.from)
  piece.from > 0 && EcoAtlas.drawTorn(k, piece.xs[0], piece.ys[0], -c, -s, TORN_HALF * size, size, 1, seed)
  piece.to < 1 && EcoAtlas.drawTorn(k, piece.xs[SHELL - 1], piece.ys[SHELL - 1], c, s, TORN_HALF * size, size, 1, biteSeed(piece.to))
  drawShell(k, parts, piece.xs, piece.ys, c >= 0 ? 1 : -1, 0, 1, piece.from, piece.to, piece.girth, piece.from > 0 ? TORN_DEPTH * size : 0, piece.to < 1 ? TORN_DEPTH * size : 0, seed)
}
//
// The line along the ball's top the hero may stand on: while it is a ball
// lying still or rolling slowly, out in the cave — the top of its picture
// as it lies (see TOP_HALF).
//
function lineSpan(inst) {
  const ball = inst.live && !inst.coiled && inst.den < 0 && (inst.state === STATE.CURLED || inst.state === STATE.ROLLING) && inst.curl >= 1 && Math.abs(inst.vx) <= LINE_SPEED
  if (!ball) return null
  inst.span.x1 = inst.x - BALL_R * LINE_HALF
  inst.span.x2 = inst.x + BALL_R * LINE_HALF
  return inst.span
}
function lineAt(inst, x) {
  const dx = x - inst.x
  if (!lineSpan(inst) || Math.abs(dx) > BALL_R * LINE_HALF) return null
  const top = inst.top[Math.round(dx) + TOP_HALF]
  return Number.isFinite(top) ? inst.y + inst.lie + top : null
}
function setState(inst, state) {
  inst.state = state
  inst.t = 0
}
//
// Righted, or opened out of the ball: on its feet again — its middle as
// high over the ground as it walks (an opened ball's was a ball's: drawn
// from it, it stood up a few px over the ground and sank back).
//
function standUp(inst) {
  inst.y += inst.flipFor > 0 ? 0 : BALL_R - BODY_UP
  inst.flipFor = 0
  inst.goal = inst.x
  inst.wait = 0
  inst.thinkAt = 0
  setState(inst, STATE.WALK)
}
//
// Into a ball where it stands (its middle is now the ball's: that much
// higher over the ground), its time to open drawn anew (OPEN).
//
function curlUp(inst) {
  const wall = inst.climb >= 0
  wall ? offWall(inst) : (inst.y -= BALL_R - BODY_UP)
  inst.into = -1
  inst.wantClimb = -1
  inst.vx = 0
  inst.vy = 0
  inst.grounded = !wall
  inst.openAfter = openDelay(inst)
  setState(inst, STATE.CURLED)
}
//
// Curled up on a wall: the ball is off it (its middle a ball's radius
// out from the face) and falls.
//
function offWall(inst) {
  inst.x += inst.q.nx * (BALL_R - BODY_UP)
  inst.y += inst.q.ny * (BALL_R - BODY_UP)
  inst.climb = -1
}
//
// A ball stopped where it is: at rest, its time to open drawn anew.
//
function stopBall(inst) {
  inst.vx = 0
  inst.vy = 0
  inst.openAfter = openDelay(inst)
  setState(inst, STATE.CURLED)
}
//
// Out of the ball: it stands up where it lies and leaves the hole it
// plugged. On no floor of its own (a stone hanging in the air, a ledge's
// very end) it cannot walk: there it rolls itself off instead (NUDGE
// px/s, to one side or the other) and opens once it has come down
// somewhere.
//
function open(inst) {
  inst.floor = inst.floor < 0 ? Habitat.near(inst.x, inst.y + BALL_R, GROUND_PROBE, EDGE_SLACK) : inst.floor
  if (inst.floor < 0) {
    inst.vx = (Math.random() < HALF ? -1 : 1) * NUDGE
    inst.calm = 0
    return
  }
  unplug(inst)
  inst.flipFor = 0
  inst.roll = Math.atan2(Math.sin(inst.roll), Math.cos(inst.roll))
  setState(inst, STATE.RECOVER)
}
function unplug(inst) {
  inst.plug && (inst.plug.plug = null)
  inst.plug = null
}
//
// Running from a threat: to the nearest open hole of its floor that lies
// away from it; false when there is none (it curls where it is).
//
function flee(inst, threatX, eco) {
  const away = inst.x >= threatX ? 1 : -1
  const hole = nearestHole(inst.holes, inst.floor, inst.x, away, true, inst, eco)
  if (hole < 0) return false
  inst.wantClimb = -1
  inst.into = hole
  inst.goal = mouthX(inst.holes[hole])
  setState(inst, STATE.ESCAPE)
  return true
}
//
// Tired, it walks to the nearest open hole of its floor to sleep — now
// and then (NEWT_DEN_CHANCE) a newt's as well as its own kind's; false
// when there is none.
//
function goHome(inst, eco) {
  const hole = nearestHole(inst.holes, inst.floor, inst.x, 0, Math.random() < NEWT_DEN_CHANCE, inst, eco)
  if (hole < 0) return false
  inst.into = hole
  inst.goal = mouthX(inst.holes[hole])
  return true
}
//
// The nearest woodlouse hole (or — `newtToo` — any hole) on a floor that
// is not plugged (nor, asked for `who`, full — see IN_LINE —, out of its
// pen, or where it cannot walk: past the guarding stalk-eye, over a
// pool's water — made for, it went down there from wherever its walk
// stopped short): to one side
// of x only (side 1 / -1), on either (0), or — side below -1 — any at
// all, plugged or not (its home). -1 for none.
//
function nearestHole(holes, floor, x, side, newtToo = false, who = null, eco = null) {
  let best = -1
  for (let i = 0; i < holes.length; i++) {
    const hole = holes[i]
    if ((hole.kind !== Burrow.HOLE_KIND.LOUSE && !newtToo) || hole.floor !== floor || ((hole.plug || hole.blocked) && side >= -1)) continue
    if (who && (mouthOf(who, eco, i) === MOUTH.FULL || !inPen(who, hole.x) || !canWalkTo(who, eco.floors[floor], hole.x))) continue
    if (side !== 0 && side >= -1 && (hole.x - x) * side < 0) continue
    best = best < 0 || Math.abs(hole.x - x) < Math.abs(holes[best].x - x) ? i : best
  }
  return best
}
//
// Walking toward its goal along its floor (running when it flees), its
// body borne over the ground a ray finds under it (in sight; out of
// sight, the floor's own line); at the hole it makes for it goes down
// once it is first in the row there and the mouth is clear (lineUp) —
// unless that has been plugged meanwhile. Stopped short of the hole or
// the wall's foot it made for (walkGoal: the bar, a pool, its pen held
// it back), it gives them up: it went down a hole far off, and stood for
// good before a wall it never reached, thinking of nothing else.
//
function walk(inst, dt, eco, seen) {
  if (inst.into >= 0 && !lineUp(inst, eco)) return
  const floor = eco.floors[inst.floor]
  const goal = walkGoal(inst, floor, inst.goal)
  const dx = goal - inst.x
  const speed = inst.errand ? ERRAND_WALK : inst.state !== STATE.ESCAPE ? WALK : inGlowPool(inst, floor) || inWater(inst, floor) ? POOL_RUN : RUN
  if (Math.abs(dx) > 1 && Math.sign(dx) !== inst.dir) {
    turnRound(inst, Math.sign(dx))
  }
  inst.vx = Math.abs(dx) > ARRIVE * HALF ? inst.dir * speed : 0
  inst.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt * (inst.turn < 1 ? TURN_CREEP : 1))
  stepHeld(inst, floor, inst.x + crowdPush(inst, dt, eco))
  seen ? feelGround(inst, floor, dt) : lieOnLine(inst, floor, dt)
  bendTo(inst, seen ? archOver(inst) : 0, dt)
  inst.errand && gnawAtSpot(inst, inst.errand)
  if (inst.wantClimb >= 0 && Math.abs(inst.climbs[inst.wantClimb].x - inst.x) <= ARRIVE) return startClimb(inst)
  inst.wantClimb >= 0 && Math.abs(dx) <= ARRIVE && (inst.wantClimb = -1)
  if (inst.into < 0 || inst.queued || Math.abs(dx) > ARRIVE) return
  const hole = inst.holes[inst.into]
  if (Math.abs(mouthX(hole) - inst.x) > ARRIVE) return giveUp(inst)
  inst.into = -1
  if (hole.plug || hole.blocked) return curlUp(inst)
  goDown(inst, eco, hole)
}
//
// Its way to an errand's root (think and setErrand): any burrow it was
// running for given up.
//
function headFor(inst, errand) {
  inst.into = -1
  inst.queued = false
  inst.goal = errand.x
  inst.wait = 0
  inst.atFood = false
}
//
// Come to an errand's root, it turns its head to it and gnaws (atRoot).
//
function gnawAtSpot(inst, errand) {
  if (Math.abs(errand.x - inst.x) > ARRIVE) return
  inst.vx = 0
  if (inst.dir !== errand.dir) {
    turnRound(inst, errand.dir)
  }
  inst.atRoot = inst.turn >= 1
}
//
// Where a woodlouse makes for to go down a burrow: on the floor past the
// lip, EXIT_ROOM px out from it, all of it on the floor still.
//
function mouthX(hole) {
  const lip = Burrow.lipOf(hole)
  return lip.x + lip.way * EXIT_ROOM
}
//
// How far the others walking near it on its floor push it off this frame
// (px, along the floor): woodlice that stand within LICE_GAP px of each
// other (a crowd of opened balls, a row at a burrow's mouth) ease apart at
// LICE_EASE of the overlap a second, no faster than LICE_MOST px/s — they
// lie end to end in a row, not piled on one spot.
//
function crowdPush(inst, dt, eco) {
  let push = 0
  for (let i = 0; i < eco.lice.length; i++) {
    const other = eco.lice[i]
    if (other === inst || !other.live || other.den >= 0 || other.floor !== inst.floor || other.coiled || other.curl > 0 || other.climb >= 0) continue
    const dx = inst.x - other.x
    const overlap = LICE_GAP - Math.abs(dx)
    if (overlap <= 0) continue
    push += (dx === 0 ? (inst.id < other.id ? -1 : 1) : Math.sign(dx)) * overlap * LICE_EASE
  }
  return Math.max(-LICE_MOST, Math.min(LICE_MOST, push)) * dt
}
//
// Where its walk toward x takes it on its floor: held in its pen, on its
// side of the guarding stalk-eye, short of a pool's water and of the mounds
// (`far`: how far out of its pen it is let go, see toPen).
//
function walkGoal(inst, floor, x, far) {
  const held = poolSide(inst, floor, Habitat.dryGoal(floor, inst.x, barred(inst, floor, toPen(inst, Math.max(floor.x1, Math.min(floor.x2, x)), far)), POOL_SHORE))
  return Math.min(Math.max(held, Math.min(ridgeStop(floor, inst.x, -1), inst.x)), Math.max(ridgeStop(floor, inst.x, 1), inst.x))
}
//
// Its step to x held where walkGoal holds it — but never carried farther
// than the step itself: one that opened or stood up in the pocket's pool
// was held to the shore, 130 px off, in one frame. It wades out at its
// own pace.
//
function stepHeld(inst, floor, x) {
  const held = walkGoal(inst, floor, x)
  inst.x = Math.max(Math.min(held, inst.x), Math.min(Math.max(held, inst.x), x))
}
//
// Whether its walk toward x takes it there (see walkGoal).
//
function canWalkTo(inst, floor, x) {
  return Math.abs(walkGoal(inst, floor, x) - x) <= ARRIVE
}
//
// A wall to climb near by on its floor, one whose foot it can walk to
// (the pocket's pool's far wall stands in its water): it walks to its
// foot.
//
function aimAtWall(inst, floor) {
  let best = -1
  for (let i = 0; i < inst.climbs.length; i++) {
    const climb = inst.climbs[i]
    if (climb.floor !== inst.floor || Math.abs(climb.x - inst.x) > CLIMB_NEAR || !canWalkTo(inst, floor, climb.x)) continue
    best = best < 0 || Math.abs(climb.x - inst.x) < Math.abs(inst.climbs[best].x - inst.x) ? i : best
  }
  if (best < 0) return
  inst.wantClimb = best
  inst.goal = inst.climbs[best].x
  inst.wait = 0
}
//
// At the foot of the wall it made for: up it, as far as it means to go.
//
function startClimb(inst) {
  const climb = inst.climbs[inst.wantClimb]
  inst.climb = inst.wantClimb
  inst.wantClimb = -1
  inst.climbS = 0
  inst.climbTo = CLIMB_LEAST + Math.random() * Math.max(0, climb.len - CLIMB_LEAST)
  inst.climbUp = climb.end
}
//
// Its thoughts on a wall: frightened, it curls up and drops off.
//
function onWall(inst, told) {
  told.threat && curlUp(inst)
}
//
// On along its wall toward where it heads (turning round there first, on
// the spot): its body along the face, its belly to it; up as far as it
// meant, it heads back down; back at the foot it walks off along its
// floor.
//
function climbOn(inst, dt) {
  const climb = inst.climbs[inst.climb]
  const way = Math.sign(inst.climbTo - inst.climbS)
  const heading = way < 0 ? -inst.climbUp : inst.climbUp
  if (way !== 0 && heading !== inst.dir) {
    turnRound(inst, heading)
  }
  const step = Math.min(Math.abs(inst.climbTo - inst.climbS), WALK * dt * (inst.turn < 1 ? TURN_CREEP : 1))
  inst.climbS += way * step
  inst.climbV = dt > 0 ? step / dt : 0
  inst.vx = 0
  Climb.at(climb, inst.climbS, inst.q)
  inst.x = inst.q.x + inst.q.nx * BODY_UP
  inst.y = inst.q.y + inst.q.ny * BODY_UP
  inst.tilt += wrap(Math.atan2(inst.q.uy * inst.climbUp, inst.q.ux * inst.climbUp) - inst.tilt) * Math.min(1, TILT_RATE * dt)
  bendTo(inst, 0, dt)
  if (way !== 0) return
  inst.climbTo > 0 ? (inst.climbTo = 0) : offFoot(inst, climb)
}
//
// Back down at the wall's foot: on its floor again, walking off it.
//
function offFoot(inst, climb) {
  inst.climb = -1
  inst.x = climb.x
  inst.dir = -climb.end
  inst.goal = climb.x - climb.end * (ARRIVE + Math.random() * ROAM)
  inst.wait = 0
}
//
// Down a hole: asleep there, then on to a hole of the same net that is
// open (the way takes its time).
//
function goDown(inst, eco, hole) {
  const lip = Burrow.lipOf(hole)
  inst.den = inst.holes.indexOf(hole)
  inst.denS = lip.s - Math.max(0, (inst.x - lip.x) * lip.way)
  inst.stage = DEN.IN
  inst.emergeAt = eco.time + SLEEP + Math.random() * SLEEP_RANGE
  inst.awake = 0
  setState(inst, STATE.HIDING)
  placeInDen(inst, 0)
}
//
// In a burrow: walking down its way to the chamber (or, a ball, rolling
// down it) — no nearer than IN_LINE behind one deeper in it —, lying
// curled there once that one lies still too — asleep till its time is
// up, or till it feels safe again —, then, opened, walking out the way
// it came in, or another into the same chamber (once those nearer the
// mouth have gone: leave), up to its mouth while that is shut (walkOut).
// Told to gnaw, one on its way out turns back down; gnawing, it stays.
//
function burrow(inst, dt, eco) {
  const hole = inst.holes[inst.den]
  hangsIn(inst, hole) && fallFrom(inst)
  const ahead = aheadOf(inst, eco)
  givesWay(inst, ahead) && wakeUp(inst)
  const end = rowEnd(inst, ahead, eco)
  const there = !ahead || ahead.stage === DEN.REST
  inst.bumped = inst.bumped && isShut(hole)
  if (inst.gnaw && inst.stage === DEN.OUT) {
    inst.stage = DEN.IN
    inst.leaving = false
  }
  inst.wasGnaw && !inst.gnaw && endGnaw(inst, hole, eco)
  inst.wasGnaw = inst.gnaw
  inst.atRoot = false
  inst.atSpot = false
  inst.sweep && !inst.gnaw && inst.stage !== DEN.FALL && sweepDown(inst, end)
  if (inst.gnaw && inst.stage !== DEN.FALL) {
    inst.state === STATE.CURLED && openToGnaw(inst)
    inst.stand ? toStand(inst, dt, hole, eco) : toRoot(inst, dt, hole, end, eco)
  } else if (inst.stage === DEN.FALL) {
    inst.upDen = false
    const v = Math.min(DEN_ROLL_MOST, Math.abs(inst.vx) + DEN_ROLL * dt)
    const s = Math.max(inst.denS, Math.min(Math.max(end, Burrow.fallEnd(hole, inst.denS)), inst.denS + v * dt))
    inst.vx = dt > 0 ? Math.min(v, (s - inst.denS) / dt) : v
    inst.roll += (s - inst.denS) / BALL_R * hole.side
    inst.denS = s
    inst.denS >= end && there && landInDen(inst, eco, hole)
  } else if (inst.stage === DEN.IN) {
    inst.upDen = false
    inst.denS = Math.max(inst.denS, Math.min(end, inst.denS + paceIn(inst, hole, inst.denS) * dt * creep(inst)))
    inst.stage = inst.denS >= end && there ? DEN.REST : DEN.IN
  } else if (inst.stage === DEN.REST) {
    inst.leaving ? leave(inst, eco) : !inst.gnaw && rested(inst, eco) && inst.curl >= 1 && leave(inst, eco)
  } else if (inst.curl <= 0) {
    walkOut(inst, dt, eco, hole)
  }
  inst.lainFor = inst.stage === DEN.REST ? inst.lainFor + dt : 0
  easeNod(inst, dt)
  inst.rear += ((inst.atSpot && inst.stand ? inst.stand.rear : 0) - inst.rear) * Math.min(1, REAR_EASE * dt)
  placeInDen(inst, dt)
  inst.stage === DEN.OUT && inst.denS <= Burrow.lipOf(hole).s - EXIT_ROOM && comeOut(inst, eco, hole)
}
//
// Told to gnaw no more: it goes out — a pit's, its roots gnawed through,
// on down first, all through the pit to its chamber's end (`sweep`).
//
function endGnaw(inst, hole, eco) {
  inst.leaving = true
  inst.sweep = hole.pit && eco.pit.gnawed >= 1
}
//
// On down the pit, its roots gnawed through, to SWEEP_SHORT px short of its
// chamber's end (what `end` leaves it: the row's — a body laid out
// straight past the end would lie in the soil): there its sweep is done
// and it goes out.
//
function sweepDown(inst, end) {
  if (inst.denS >= end - SWEEP_SHORT) {
    inst.sweep = false
    inst.stage = DEN.REST
    return
  }
  inst.stage = DEN.IN
  inst.upDen = false
}
//
// On its way down, met by one coming up its way in front of it (within
// IN_LINE px, or nearly): it gives way — turned round, it goes out first
// (two in one way, face to face, waited for each other for good). Not
// one told to gnaw.
//
function givesWay(inst, ahead) {
  return inst.stage === DEN.IN && !inst.gnaw && ahead?.stage === DEN.OUT && ahead.den === inst.den && ahead.denS - inst.denS < IN_LINE + ARRIVE
}
//
// Stopped in one of its way's falls (resting there, or curled up there
// on its way up the wall by it): nothing holds it in the air — it falls
// (fallFrom).
//
function hangsIn(inst, hole) {
  const stuck = inst.stage === DEN.REST || ((inst.stage === DEN.OUT || inst.upDen) && inst.curl > 0)
  return stuck && Burrow.isFalling(hole, inst.denS)
}
//
// Falling down its way as a ball from where it hung (on to the fall's
// foot at least, onto one lying there if need be), the step off the wall
// eased out (its slip).
//
function fallFrom(inst) {
  const x = inst.x
  const y = inst.y
  inst.stage = DEN.FALL
  inst.upDen = false
  inst.leaving = false
  inst.vx = 0
  setState(inst, STATE.ROLLING)
  placeInDen(inst, 0)
  slipFrom(inst, x, y)
}
//
// Told to gnaw: opened out of its ball first, on to its hole's root
// (gnawS: px along its way; none there, the chamber's end) head first —
// down its way to MOUTH_AHEAD px short of it (its mouth at the root), no
// farther than `end` behind the one ahead; or, lying deeper than the root
// (rolled past it), turned round and back up its way (upDen) to
// MOUTH_AHEAD px past it, no nearer than IN_LINE behind one before it
// (outStop) — never crawling tail first; already that near, it stays —
// and, stopped there with a root at its mouth (its head as last laid:
// eco.pit.touches), at the root; one with none there stands still —
// at its spot all the same (atSpot: it gnaws on there, its root at its
// mouth bitten away).
//
function toRoot(inst, dt, hole, end, eco) {
  if (inst.curl > 0) return
  const root = hole.gnawS ?? Infinity
  inst.upDen = inst.denS > root
  const goal = inst.upDen ? Math.max(root + MOUTH_AHEAD, outStop(inst, eco, hole)) : Math.min(end, root - MOUTH_AHEAD)
  const step = (inst.upDen ? WALK * Burrow.climbPace(hole, inst.denS) : paceIn(inst, hole, inst.denS)) * dt * creep(inst)
  inst.denS = inst.upDen ? Math.max(inst.denS - step, Math.min(goal, inst.denS)) : Math.max(inst.denS, Math.min(goal, inst.denS + step))
  inst.atSpot = inst.upDen ? inst.denS <= goal : inst.denS >= goal
  inst.stage = inst.atSpot ? DEN.REST : DEN.IN
  biteAt(inst, eco)
}
//
// Told to gnaw, with a place of its own at the root (`stand`): opened out,
// along its way to it, up or down, past the root if need be — no nearer to
// the one beside it than STAND_APART px —, there turned the way it gnaws.
//
function toStand(inst, dt, hole, eco) {
  if (inst.curl > 0) return
  const { s, up } = inst.stand
  let least = -Infinity
  let most = Math.min(hole.den.len, hole.room - BALL_R)
  for (let i = 0; i < eco.lice.length; i++) {
    const other = eco.lice[i]
    if (other === inst || !other.live || other.den !== inst.den) continue
    other.denS < inst.denS ? (least = Math.max(least, other.denS + STAND_APART)) : (most = Math.min(most, other.denS - STAND_APART))
  }
  const goal = Math.max(Math.min(s, Math.max(most, inst.denS)), Math.min(least, inst.denS))
  const back = goal < inst.denS
  const step = (back ? WALK * Burrow.climbPace(hole, inst.denS) : paceIn(inst, hole, inst.denS)) * dt * creep(inst)
  inst.denS = back ? Math.max(goal, inst.denS - step) : Math.min(goal, inst.denS + step)
  inst.atSpot = Math.abs(inst.denS - s) < STAND_NEAR
  inst.upDen = inst.atSpot ? up : back
  inst.stage = inst.atSpot ? DEN.REST : DEN.IN
  biteAt(inst, eco)
}
//
// Stopped at its place, it gnaws once all of them have come (eco.pit.ready)
// with a root at its mouth.
//
function biteAt(inst, eco) {
  const mouth = mouthSpot(inst, MOUTH_NOW)
  inst.atRoot = inst.atSpot && eco.pit.ready && inst.turn >= 1 && (!eco.pit.touches || eco.pit.touches(mouth.x, mouth.y))
}
//
// Its rest over in a chamber: out by the first way that lets it (see
// exitOf) — by another way into the chamber, once it has crawled down to
// the chamber's middle (where every way ends), taken over onto that way
// there; with every mouth shut, up its own way (to its snout at the
// mouth: walkOut); while an open one is not free yet, on down there.
//
function leave(inst, eco) {
  const out = exitOf(inst, eco)
  if (out === EXIT.WAIT) return
  if (out >= 0 && out !== inst.den && inst.denS < inst.holes[inst.den].den.len - ARRIVE) {
    inst.stage = DEN.IN
    inst.leaving = true
    return
  }
  if (out === EXIT.NONE && !wayOut(inst, eco, inst.den, inst.denS)) return
  inst.leaving = false
  if (out >= 0 && out !== inst.den) {
    inst.den = out
    inst.denS = inst.holes[out].den.len
  }
  wakeUp(inst)
}
//
// On its way out: up its way — while its mouth is shut, no farther than
// its snout at the mouth, nor nearer than IN_LINE behind one on the way
// before it (outStop; nearer already, it waits where it is: never
// thrown back down); stopped at a shut mouth WAIT_TURN s, back down for
// another way out if one is open now.
//
function walkOut(inst, dt, eco, hole) {
  const stop = outStop(inst, eco, hole)
  const step = (hole.tunnel ? TUNNEL_WALK : WALK) * Burrow.climbPace(hole, inst.denS) * dt * creep(inst)
  inst.denS = Math.min(inst.denS, Math.max(stop, inst.denS - step))
  inst.waited = isShut(hole) && inst.denS - stop < ARRIVE ? inst.waited + dt : 0
  if (inst.waited < WAIT_TURN) return
  inst.waited = 0
  inst.bumped = true
  const out = exitOf(inst, eco)
  if (out < 0 || out === inst.den) return
  inst.stage = DEN.IN
  inst.leaving = true
}
//
// How far up its way one going out may come now (px along it from the
// mouth): its snout at a shut mouth (see SNOUT), IN_LINE behind the
// nearest one before it on the way.
//
function outStop(inst, eco, hole) {
  let stop = isShut(hole) ? Burrow.lipOf(hole).s + LEN * HALF - SNOUT : -Infinity
  for (let i = 0; i < eco.lice.length; i++) {
    const other = eco.lice[i]
    if (other !== inst && other.live && other.den === inst.den && other.denS < inst.denS) stop = Math.max(stop, other.denS + IN_LINE)
  }
  return stop
}
//
// The way out it may take now: its own, else another of its burrow's
// into the same chamber — one whose mouth is not shut, that no other
// woodlouse still lies in nearer the mouth (wayOut) and that has none
// within IN_LINE px of its end (one gone out that way just now: they
// leave in a row, never one on another); EXIT.WAIT while one is open but
// not free yet, EXIT.NONE with every mouth shut.
//
function exitOf(inst, eco) {
  const hole = inst.holes[inst.den]
  let open = !isShut(hole)
  if (open && wayOut(inst, eco, inst.den, inst.denS)) return inst.den
  const mates = hole.mates ?? []
  for (let i = 0; i < mates.length; i++) {
    const mate = mates[i]
    if (mate === inst.den || isShut(inst.holes[mate])) continue
    open = true
    const len = inst.holes[mate].den.len
    if (wayOut(inst, eco, mate, len) && !eco.lice.some(other => other.live && other.den === mate && len - other.denS < IN_LINE)) return mate
  }
  return open ? EXIT.WAIT : EXIT.NONE
}
//
// Whether a burrow's mouth is shut: plugged (a ball in it) or
// the hero standing on it.
//
function isShut(hole) {
  return Boolean(hole.plug) || hole.blocked
}
//
// Its rest in the chamber over: asleep, its time is up; a ball rolled in,
// it has felt safe long enough (OPEN); in the pit, its mouth shut on it:
// at once — it goes up to try the way out —, or short of the chamber, its
// nap over (PIT_NAP).
//
function rested(inst, eco) {
  const hole = inst.holes[inst.den]
  if (hole.pit && (isShut(hole) || (inst.denS < hole.den.len - ARRIVE && inst.lainFor >= PIT_NAP))) return true
  if (inst.state === STATE.HIDING) return eco.time >= inst.emergeAt
  return inst.state === STATE.CURLED && inst.calm >= inst.openAfter
}
//
// The nearest other woodlouse deeper down its burrow than it — nearer
// the chamber, in its own way or another into the same chamber (null:
// none).
//
function aheadOf(inst, eco) {
  const hole = inst.holes[inst.den]
  const left = hole.den.len - inst.denS
  let ahead = null
  for (let i = 0; i < eco.lice.length; i++) {
    const other = eco.lice[i]
    if (other === inst || !other.live || other.den < 0 || (other.den !== inst.den && !hole.mates?.includes(other.den))) continue
    const otherLeft = leftOf(other)
    if (otherLeft >= left) continue
    ahead = !ahead || otherLeft > leftOf(ahead) ? other : ahead
  }
  return ahead
}
//
// How far short of its chamber's middle a woodlouse in a burrow lies
// (px along its way).
//
function leftOf(inst) {
  return inst.holes[inst.den].den.len - inst.denS
}
//
// The deepest it may go down its burrow now (px along the way): IN_LINE
// short of the one `ahead` of it, else the chamber's end — and never
// past a newt lying in the burrow (hole.room, cave-eco.js), nor past the
// pit's stalk-eye's root while that is whole (ROOT_STOP); never in a
// fall of the way, on its ledge instead (Burrow.stopAt).
//
function rowEnd(inst, ahead, eco) {
  const hole = inst.holes[inst.den]
  const root = inst.denS <= (hole.gnawS ?? Infinity) ? rootStop(hole, eco) : Infinity
  return Burrow.stopAt(hole, Math.min(hole.den.len - (ahead ? leftOf(ahead) + IN_LINE : 0), hole.room - BALL_R, root))
}
//
// How fast it goes down its burrow's way at `s` px down it: walking (down
// a fall's wall at its pace on the wall), or — a ball — falling (see
// FALL_PACE).
//
function paceIn(inst, hole, s) {
  if (!Burrow.isFalling(hole, s)) return WALK
  return inst.curl > 0 ? FALL_PACE : WALK * Burrow.climbPace(hole, s)
}
//
// How much of its pace it keeps while it turns round on the spot.
//
function creep(inst) {
  return inst.turn < 1 ? TURN_CREEP : 1
}
//
// Whether nothing is in its way out along way `den` from `s` px down it:
// no other woodlouse nearer the mouth there but those on their way out
// already.
//
function wayOut(inst, eco, den, s) {
  for (let i = 0; i < eco.lice.length; i++) {
    const other = eco.lice[i]
    if (other !== inst && other.live && other.den === den && other.denS < s && other.stage !== DEN.OUT) return false
  }
  return true
}
//
// How burrow `i` stands for one more (see IN_LINE): FULL (no room left
// for it, the one nearest the mouth lying still, or a newt in it too near
// the mouth), BUSY (its mouth not clear: one in it too near the mouth, or
// one on its way out) or CLEAR.
//
function mouthOf(inst, eco, i) {
  let near = null
  let inside = 0
  for (let j = 0; j < eco.lice.length; j++) {
    const other = eco.lice[j]
    if (other === inst || !other.live || other.den !== i) continue
    inside++
    if (other.stage === DEN.OUT) return MOUTH.BUSY
    near = !near || other.denS < near.denS ? other : near
  }
  if (inside >= slotsIn(inst.holes[i], eco)) return MOUTH.FULL
  if (inst.holes[i].room - BALL_R < DEN_FIT) return MOUTH.FULL
  if (!near || near.denS - IN_LINE >= DEN_FIT) return MOUTH.CLEAR
  return near.stage === DEN.REST ? MOUTH.FULL : MOUTH.BUSY
}
//
// How many woodlice lie in a burrow's way IN_LINE apart at the most, from
// the deepest place one may lie there (rowEnd's, with nobody ahead) up to
// DEN_FIT px under its mouth, none of them in a fall of the way (it stops
// on the ledge it falls from): a ball let in beyond that came to rest right
// in the mouth, hanging over the first fall — as many as arrived while the
// one nearest the mouth still rolled were let in.
//
function slotsIn(hole, eco) {
  const deepest = Burrow.stopAt(hole, Math.min(hole.den.len, hole.room - BALL_R, rootStop(hole, eco)))
  let slots = 0
  for (let s = deepest; s >= DEN_FIT; s -= IN_LINE) Burrow.isFalling(hole, s) || slots++
  return slots
}
//
// Where the pit's stalk-eye's root, while it is whole, stops those going
// down the pit (ROOT_STOP px short of it; Infinity: nothing does).
//
function rootStop(hole, eco) {
  return hole.pit && hole.gnawS !== null && eco.pit.gnawed < 1 ? hole.gnawS - ROOT_STOP : Infinity
}
//
// Making for a burrow: full, it gives up; else to its mouth — or, while
// that is not clear, IN_LINE px in front of it — and no nearer than
// IN_LINE behind one making for it ahead of it on the same side (queued
// while it stands short of the mouth). False once it has given up: at once
// too as the hero comes to stand over the mouth.
//
function lineUp(inst, eco) {
  const mouth = mouthOf(inst, eco, inst.into)
  if (mouth === MOUTH.FULL || inst.holes[inst.into].blocked) return giveUp(inst)
  const x = mouthX(inst.holes[inst.into])
  const side = inst.x < x ? -1 : 1
  let at = mouth === MOUTH.CLEAR ? x : x + side * (IN_LINE + pacing(inst))
  for (let i = 0; i < eco.lice.length; i++) {
    const other = eco.lice[i]
    const ahead = other !== inst && other.live && other.den < 0 && other.into === inst.into && (other.x - x) * side >= 0 && Math.abs(other.x - x) < Math.abs(inst.x - x)
    ahead && (at = side > 0 ? Math.max(at, other.x + IN_LINE + pacing(inst)) : Math.min(at, other.x - IN_LINE - pacing(inst)))
  }
  inst.goal = at
  inst.queued = at !== x
  return true
}
//
// How far back from its place in a row it paces now (see QUEUE_PACE).
//
function pacing(inst) {
  return QUEUE_PACE * (1 - Math.cos(inst.t * QUEUE_HZ)) * HALF
}
//
// The burrow it made for is full: fleeing, it curls up where it is; else
// it thinks again where to go.
//
function giveUp(inst) {
  inst.into = -1
  inst.queued = false
  inst.wait = 0
  inst.state === STATE.ESCAPE && curlUp(inst)
  return false
}
//
// Somewhere to crawl to on its floor (in its pen), ROAM_MIN..ROAM px
// off: either way at random (the way with room, near an end); while it
// shuns a stalk-eye (SHUN) near by, away from it.
//
function roamGoal(inst, eco) {
  const floor = eco.floors[inst.floor]
  if (!floor) return inst.x
  const far = ROAM_MIN + Math.random() * (ROAM - ROAM_MIN)
  const way = Math.random() < HALF ? -1 : 1
  const room = way > 0 ? toPen(inst, floor.x2) - inst.x : inst.x - toPen(inst, floor.x1)
  const shuns = inst.shunFor > 0 && Math.abs(inst.x - inst.shunX) < SHUN_NEAR
  const to = shuns ? inst.x + (inst.x >= inst.shunX ? far : -far) : inst.x + (room < ROAM_MIN ? -way : way) * far
  return toPen(inst, Math.max(floor.x1, Math.min(floor.x2, to)))
}
//
// Flung by a stalk-eye standing at fromX to `side`, else back the way it
// came (or away from the eye).
//
function throwBack(inst, fromX, side) {
  inst.vx = (side || inst.cameFrom || (inst.x >= fromX ? 1 : -1)) * FLING_X
  inst.vy = -FLING_UP
  inst.spin = inst.vx / BALL_R * FLING_SPIN
}
//
// Whether x lies in its pen (anywhere, kept in none).
//
//
// Come down on a floor that is not its pen's (rolled off its own floor —
// down the shaft into the depths, the hero bringing it there): it keeps
// to no pen from now on.
//
function offPen(inst, eco) {
  inst.floor >= 0 && inst.pen?.on && eco.floors[inst.floor].id !== inst.pen.on && (inst.pen = null)
}
function inPen(inst, x) {
  const pen = inst.pen && (inst.post ?? inst.pen)
  return !pen || (x >= pen.x1 && x <= pen.x2)
}
//
// X brought into its pen — but never farther than where the louse is itself:
// out of its pen (rolled or flung out, or taken into one from afar) it is
// only held from going farther off, and crawls in at its own pace (held to
// the pen's end at once, it was set there in one frame). On an errand past
// its pen's end it is let go as far as that (`to`).
//
function toPen(inst, x, to = inst.errand ? inst.errand.x : inst.x) {
  if (!inst.pen) return x
  const { x1, x2 } = inst.post ?? inst.pen
  return Math.max(Math.min(x1, inst.x, to), Math.min(Math.max(x2, inst.x, to), x))
}
//
// X kept on its own side of the guarding stalk-eye (see BAR_KEEP).
//
function barred(inst, floor, x) {
  if (!inst.way || inst.way.open || floor.id !== GUARD.on) return x
  return inst.x >= GUARD.x ? Math.max(x, GUARD.x + BAR_KEEP) : Math.min(x, GUARD.x - BAR_KEEP)
}
//
// A ball come to rest in a newt's chamber: the ground shakes with it.
//
function landInDen(inst, eco, hole) {
  inst.stage = DEN.REST
  inst.vx = 0
  inst.calm = 0
  inst.openAfter = openDelay(inst, true)
  setState(inst, STATE.CURLED)
  Sense.shake(eco.tremors, eco.time, hole.x, hole.y, hole.floor, LAND_TREMOR, Sense.SRC.LOUSE)
}
//
// A ball lying in the pit, told to gnaw: it opens out there (and crawls
// on to the roots once it has: toRoot).
//
function openToGnaw(inst) {
  inst.roll = 0
  setState(inst, STATE.HIDING)
}
//
// Curled in a chamber, its rest over: it opens and heads out.
//
function wakeUp(inst) {
  inst.sweep = false
  inst.stage = DEN.OUT
  inst.roll = 0
  setState(inst, STATE.HIDING)
}
//
// Out of the burrow onto the floor again, all of it out on the floor's
// line past the lip (it has crawled out along it: nothing to ease): it
// walks off a little way from it.
//
function comeOut(inst, eco, hole) {
  const floor = eco.floors[hole.floor]
  const y = inst.y
  inst.den = -1
  inst.floor = hole.floor
  inst.y = Habitat.topY(floor, inst.x) - BODY_UP
  inst.slip.y += y - inst.y
  inst.goal = Math.max(floor.x1, Math.min(floor.x2, inst.x + Burrow.lipOf(hole).way * DEN_AWAY))
  inst.wait = PAUSE
  setState(inst, STATE.WALK)
}
//
// Its place in the burrow — on the bore's floor at its place along the
// way, crouched DEN_LOW px lower than it walks out on a floor —, the way
// it lies along it there (headed in, or — coming out, or back up to its
// root: upDen — headed out), and how far the way turns between its two
// ends (what its body bends by) — its tilt and bend eased to the way's
// over `dt` s (or, just put there, at once; just gone in, not yet: it
// turns down into the way from there). Headed up its way by a fall, it
// climbs the wall beside it; on a way that is one wall all along, it
// keeps to that wall either way (placeOnWall).
//
function placeInDen(inst, dt = Infinity) {
  const hole = inst.holes[inst.den]
  const out = inst.stage === DEN.OUT || inst.upDen ? -1 : 1
  if (inst.stage !== DEN.FALL) return placeAlong(inst, hole, out)
  inst.placedDen = false
  placeFalling(inst, hole, out, dt)
}
//
// Its body laid along the crawl surface at its place (see CHORD): its
// shell's points `cx`, `cy`, and from them its middle (x, y), the way it
// is tilted (the surface's side it lies on, from the chord of its body),
// which way it faces — `dir`: the surface on the side of its back —, and
// a turn begun (`turn` 0: it turns on the spot, see isTurning) when that
// changes while it is on its feet (a ball turns nothing).
//
function placeAlong(inst, hole, out) {
  layAlong(inst, hole, out)
  const tx = inst.cx[SHELL - 1] - inst.cx[0]
  const ty = inst.cy[SHELL - 1] - inst.cy[0]
  const long = Math.hypot(tx, ty) || 1
  const surf = inst.surf
  const dir = (surf.nx * ty - surf.ny * tx) >= 0 ? 1 : -1
  const nx = ty / long * dir
  const ny = -tx / long * dir
  inst.placedDen && inst.dir !== dir && inst.curl <= 0 ? turnRound(inst, dir) : (inst.dir = dir)
  inst.placedDen = true
  inst.tilt = Math.atan2(nx, -ny)
  inst.bend = 0
  const lift = SPINE_UP - BODY_UP
  inst.x = (inst.cx[SHELL / 2 - 1] + inst.cx[SHELL / 2]) * HALF - nx * lift
  inst.y = (inst.cy[SHELL / 2 - 1] + inst.cy[SHELL / 2]) * HALF - ny * lift
}
//
// The points of its shell along the crawl surface about its place `denS`
// (written to cx, cy; inst.surf: the surface at its middle): from its
// middle each way along the line, a point every CHORD px of the strip
// (not of the surface: round a corner the strip, off the line, runs
// longer than it), the head end ahead in the way it goes (`out`).
//
function layAlong(inst, hole, out) {
  const half = SHELL / 2
  stripAt(hole, inst.denS, inst.surf, START)
  layHalf(inst, hole, out, half, 1)
  layHalf(inst, hole, -out, half - 1, -1)
}
//
// One half of the strip's points, from index `first` on by `step` toward
// an end, the line walked from its middle `way` (1: down the way's s, -1:
// up it).
//
function layHalf(inst, hole, way, first, step) {
  let s = inst.denS
  let px = START.x
  let py = START.y
  let run = 0
  let need = CHORD * HALF
  let i = first
  for (let n = 0; n < CHAIN_MAX && i >= 0 && i < SHELL; n++) {
    s += way * CHAIN_STEP * Burrow.climbPace(hole, s)
    stripAt(hole, s, SAMPLE, NEXT)
    const seg = Math.hypot(NEXT.x - px, NEXT.y - py)
    for (; i >= 0 && i < SHELL && run + seg >= need; i += step) {
      const u = (need - run) / (seg || 1)
      inst.cx[i] = px + (NEXT.x - px) * u
      inst.cy[i] = py + (NEXT.y - py) * u
      need += CHORD
    }
    run += seg
    px = NEXT.x
    py = NEXT.y
  }
  for (; i >= 0 && i < SHELL; i += step) {
    inst.cx[i] = px
    inst.cy[i] = py
  }
}
//
// The strip's point at `s` px down a way (written to `out`; `surf`: the
// crawl surface there): off the surface along its normal, DEN_LOW px
// lower than out on a floor.
//
function stripAt(hole, s, surf, out) {
  Burrow.surfaceAt(hole, s, surf)
  const off = SPINE_UP - DEN_LOW + DEN_LOW * surf.open
  out.x = surf.x + surf.nx * off
  out.y = surf.y + surf.ny * off
}
//
// A ball falling down a fall of its way: straight down the way's line (a
// fall is no wall to it), or along the wall of a way that is one wall all
// along.
//
function placeFalling(inst, hole, out, dt) {
  const den = hole.den
  if (Burrow.climbAt(hole, inst.denS, out < 0, inst.wall)) return placeOnWall(inst, dt, out, hole)
  const front = wayTilt(inst, den, inst.denS + LEN * HALF * out, out)
  const back = wayTilt(inst, den, inst.denS - LEN * HALF * out, out)
  const tilt = wayTilt(inst, den, inst.denS, out)
  inst.tilt += wrap(tilt - inst.tilt) * Math.min(1, TILT_RATE * dt)
  bendTo(inst, (front - back) * inst.dir, dt)
  Burrow.pointOn(den, inst.denS, inst.p)
  const down = Burrow.floorAt(hole, inst.denS) - (BODY_UP - DEN_LOW)
  inst.x = inst.p.x - Math.sin(tilt) * down
  inst.y = inst.p.y + Math.cos(tilt) * down
}
//
// On a burrow's wall (Burrow.climbAt: inst.wall): its feet on the wall,
// its back to the hollow, its body its own height off the wall along its
// normal there, headed up it (`out` -1) or down it — tilted as the
// wall's normal says (eased as on its way; never past WALL_TILT_MOST rad
// either way, so never on its back under an overhang — by a mouth's lip
// it rounds the corner on its feet), bent round as the wall turns
// between its two ends (into a corner, over a lip: wallTiltAt).
//
function placeOnWall(inst, dt, out, hole) {
  const wall = inst.wall
  const tilt = Math.max(-WALL_TILT_MOST, Math.min(WALL_TILT_MOST, Math.atan2(wall.nx, -wall.ny)))
  inst.dir = (wall.tx * Math.cos(tilt) + wall.ty * Math.sin(tilt)) * -out >= 0 ? 1 : -1
  inst.tilt += wrap(tilt - inst.tilt) * Math.min(1, TILT_RATE * dt)
  const front = wallTiltAt(inst, hole, inst.denS + LEN * HALF * out, out, tilt)
  const back = wallTiltAt(inst, hole, inst.denS - LEN * HALF * out, out, tilt)
  bendTo(inst, wrap(front - back) * inst.dir, dt)
  inst.x = wall.x + wall.nx * (BODY_UP - DEN_LOW)
  inst.y = wall.y + wall.ny * (BODY_UP - DEN_LOW)
}
//
// The tilt the wall by its way asks for `s` px down it (`tilt` where it
// has none).
//
function wallTiltAt(inst, hole, s, out, tilt) {
  const at = Burrow.climbAt(hole, s, out < 0, inst.wallEnd)
  return at ? Math.atan2(at.nx, -at.ny) : tilt
}
//
// The way a burrow's way runs `s` px down it (taken inside its two
// ends), as the tilt of a body headed along it (`out` 1: in, -1: out) —
// which sets its heading too.
//
function wayTilt(inst, den, s, out) {
  const at = Math.max(Math.max(0, -DEN_LOOK * out), Math.min(den.len - Math.max(0, DEN_LOOK * out), s))
  Burrow.pointOn(den, at + DEN_LOOK * out, inst.p)
  const tx = inst.p.x
  const ty = inst.p.y
  Burrow.pointOn(den, at, inst.p)
  inst.dir = tx - inst.p.x >= 0 ? 1 : -1
  return Math.atan2((ty - inst.p.y) * inst.dir, (tx - inst.p.x) * inst.dir)
}
//
// On its legs in sight (see FEEL_ENDS): its height and its tilt by the
// ground under its ends and its middle.
//
function feelGround(inst, floor, dt) {
  const reach = LEN * HALF * FEEL_ENDS
  const right = groundAt(inst, floor, inst.x + reach)
  const left = groundAt(inst, floor, inst.x - reach)
  const mid = groundAt(inst, floor, inst.x)
  const want = Math.min(mid, (left + right) * HALF) - BODY_UP
  inst.y = Math.abs(want - inst.y) > LIFT_SNAP ? want : inst.y + (want - inst.y) * Math.min(1, LIFT_RATE * dt)
  inst.tilt += (Math.atan2(right - left, reach * 2) - inst.tilt) * Math.min(1, TILT_RATE * dt)
}
function groundAt(inst, floor, x) {
  return Rays.down(x, inst.y) ?? Habitat.walkY(floor, x)
}
//
// Out of sight: on its floor's line, tilted as that runs.
//
function lieOnLine(inst, floor, dt) {
  inst.y = Habitat.walkY(floor, inst.x) - BODY_UP
  inst.tilt += (Math.atan(Habitat.slope(floor, inst.x)) - inst.tilt) * Math.min(1, TILT_RATE * dt)
}
//
// Its body comes to the bend the ground under it asks for (rad: over 0
// its ends dip), never past BEND_MOST.
//
//
// How far its body bends round over the ground under it now (rad, 0 or
// more: see FLEX_ARC): by how far the ground under its ends lies below the
// line its body is tilted to through its middle.
//
function archOver(inst) {
  const mid = inst.y + BODY_UP
  const slope = Math.tan(inst.tilt)
  let sag = 0
  for (const end of ENDS) {
    const dx = end * LEN
    const line = mid + dx * slope
    sag += ((Rays.down(inst.x + dx, line - BODY_UP) ?? line) - line) * HALF
  }
  return Math.max(0, FLEX_ARC * sag / LEN)
}
//
// A step longer than JUMP_MOST px from (x, y) — not as a ball or falling,
// nor over a long frame — is taken into its slip: it is drawn where it
// was. `y` is its middle as it would be held now over the ground it stood
// on before the step (standing up out of a ball, its middle sinks to its
// walking height with no step taken). `free`: it was a ball or falling as
// the step began — one that only now curls up is still held to it (curled
// up where it stood on another ball's top, it comes to lie on the ground
// under that: with the step up eased out and the step down not, it was
// drawn sunk into the ground).
//
function catchJump(inst, x, y, dt, free) {
  const dx = inst.x - x
  const dy = inst.y - y
  if ((free && isFree(inst)) || dt > JUMP_DT || Math.hypot(dx, dy) <= JUMP_MOST) return
  inst.slip.x -= dx
  inst.slip.y -= dy
}
//
// Whether it moves freely — a ball, or falling —, its steps never eased
// out (catchJump).
//
function isFree(inst) {
  return inst.state === STATE.ROLLING || inst.state === STATE.CURLED || !inst.grounded || (inst.den >= 0 && inst.stage === DEN.FALL)
}
//
// Its picture set down onto the ground (see SHELL_OUT): a ball lying or
// rolling out on a floor by as much as its ring's lowest edge stands
// short of BALL_R; else not at all. A ball out in the cave has its
// picture's top read with it (see TOP_HALF).
//
function layLie(inst, dt) {
  const ball = (inst.state === STATE.CURLED || inst.state === STATE.ROLLING) && inst.curl >= 1 && inst.den < 0 && inst.climb < 0 && !inst.coiled
  const low = ball ? ringEdges(inst) : 0
  const want = ball && inst.grounded && !inst.plug ? BALL_R + SHELL_SINK - low : 0
  inst.lie += (want - inst.lie) * Math.min(1, LIE_RATE * dt)
}
//
// The edges of its ring as it lies now — curled as layShell lays it,
// turned as far as it has rolled: how far under its middle its lowest
// edge lies (returned), and how high over its middle its outer edge
// stands at each px across it (inst.top: px down from its middle, under 0
// over it; Infinity where it has none).
//
function ringEdges(inst) {
  const r = RING
  const c = Math.cos(inst.roll)
  const s = Math.sin(inst.roll)
  let low = -Infinity
  inst.top.fill(Infinity)
  for (let i = 0; i <= LIE_SAMPLES; i++) {
    const u = i / LIE_SAMPLES
    const a = CURL_ARC * (u - HALF)
    const out = 1 + shellOut(u) / r
    const x = (r * Math.sin(a) * inst.dir * c + r * Math.cos(a) * s) * out
    const y = (r * Math.sin(a) * inst.dir * s - r * Math.cos(a) * c) * out
    const at = Math.round(x) + TOP_HALF
    low = Math.max(low, y)
    for (let n = Math.max(0, at - TOP_STAMP); n <= Math.min(inst.top.length - 1, at + TOP_STAMP); n++) inst.top[n] = Math.min(inst.top[n], y)
  }
  return low
}
//
// How far the shell stands out of the strip's middle line `u` of the way
// along it (see SHELL_OUT).
//
function shellOut(u) {
  return SHELL_OUT * Math.pow(Math.sin(Math.PI * u), u < HALF ? OUT_TAIL : OUT_HEAD)
}
//
// Its slip eased out.
//
function slipOn(inst, dt) {
  const e = Math.exp(-SLIP_RATE * dt)
  inst.slip.x *= e
  inst.slip.y *= e
}
function bendTo(inst, want, dt) {
  inst.bend += (Math.max(-BEND_MOST, Math.min(BEND_MOST, want)) - inst.bend) * Math.min(1, TILT_RATE * dt)
}
//
// The ball: pushed by the hero, pulled by the ground, falling off ends,
// dropping into holes; `rolling` while it moves, `curled` at rest.
//
function roll(inst, dt, eco) {
  if (dt > COARSE) return settle(inst, eco)
  const x0 = inst.x
  const onGround = inst.grounded
  inst.atWall = 0
  const wet = isWading(inst, eco.floors[inst.floor])
  const shoved = !wet && pushed(inst, eco.hero, dt)
  inst.grounded ? rollOn(inst, dt, eco) : fall(inst, dt, eco)
  //
  // Dropped down a burrow just now, it is done with the floor: laid back
  // against the hero it flashed out of the mouth for a frame, and the step
  // onto its place in the bore, counted as rolled, spun its ball round.
  //
  if (inst.den >= 0) return
  wet || againstHero(inst, eco.hero, shoved && inst.grounded && !inst.atWall, dt)
  const moving = !inst.grounded || Math.abs(inst.vx) > REST_SPEED
  onGround && (inst.spin = (inst.x - x0) / BALL_R / dt)
  inst.roll += onGround ? (inst.x - x0) / BALL_R : inst.spin * dt
  moving !== (inst.state === STATE.ROLLING) && setState(inst, moving ? STATE.ROLLING : STATE.CURLED)
  if (!moving || !inst.grounded || inst.floor < 0 || Math.abs(inst.vx) < ROLL_TREMOR_FROM || eco.time - inst.shookAt < ROLL_TREMOR_EVERY) return
  inst.shookAt = eco.time
  Sense.shake(eco.tremors, eco.time, inst.x, inst.y + BALL_R, inst.floor, ROLL_TREMOR, Sense.SRC.LOUSE)
}
//
// Far out of sight nothing pushes it: a ball in the air is set down on
// what is under it, a rolling one stops.
//
function settle(inst, eco) {
  const floor = inst.floor >= 0 ? eco.floors[inst.floor] : Habitat.under(inst.x, inst.y, BALL_R)
  inst.vx = 0
  inst.vy = 0
  if (!floor) return
  inst.floor = floor.i
  offPen(inst, eco)
  inst.x = Math.max(floor.x1, Math.min(floor.x2, inst.x))
  inst.y = Habitat.walkY(floor, inst.x) - BALL_R + (inst.plug ? SINK : 0)
  inst.grounded = true
  inst.state === STATE.ROLLING && setState(inst, STATE.CURLED)
}
//
// The hero walking into the ball pushes it on before him — not from on
// top of it, nor past it in the air, nor a ball in the air itself (one a
// stalk-eye has flung off goes by him); nor one that cannot give way that
// side (isJammed: he walks on through it — `passed`, until he is clear
// of it). True when he has pushed it and it rolls no faster than he walks
// (it stays his to hold this frame: againstHero). One in the pocket's
// pool he neither pushes nor holds (roll: see WADE_DRAG).
//
function pushed(inst, hero, dt) {
  if (!hero.grounded || Math.abs(hero.vx) < 1 || !touching(inst, hero)) return false
  const side = Math.sign(inst.x - hero.x)
  if (side !== Math.sign(hero.vx) || inst.passed) return false
  if (isJammed(inst, side)) {
    inst.passed = true
    return false
  }
  inst.vx = side * Math.max(Math.abs(inst.vx), Math.abs(hero.vx) * PUSH)
  layByHero(inst, hero, side, dt)
  inst.driven = DRIVE_HOLD
  Math.abs(hero.vx) >= RUSH_FROM && (inst.rushed = DRIVE_HOLD)
  Math.abs(inst.vx) > HOLE_SPEED && unplug(inst)
  return Math.abs(inst.vx) <= Math.abs(hero.vx)
}
//
// A ball against the hero's side never rolls on into him: it lies against
// him there, still — whether he pushes it this moment or not (going up a
// slope he is now and then no longer on the ground or no longer moving
// for a frame, and the ball rolled back into him and was shoved out again:
// it jerked). Which side of him it lies on is kept for this frame
// (byHero: 1 right of him, -1 left): another ball parting from it never
// shoves it back into him (cave-eco.js partBalls). One jammed on its
// other side (isJammed) is left where it lies, and until he is clear of
// it (`passed`): walking on through it, his middle past its own, it was
// put out behind him at a jump. The ball he pushed this frame (`shoved`)
// is put against him again after its own roll: rolled on from him by its
// speed it was no longer within his reach, lay wherever the row before it
// let it, and its distance from him wavered from frame to frame. One no
// longer touching him but within HERO_NEAR px of it (rolled a fraction of
// a px on from him in a frame he did not push: off the ground for a
// moment up a slope) is still by him: the row before it does not shove it
// back at him — it did, every such frame, and was thrown on by twice as
// much the next.
//
function againstHero(inst, hero, shoved, dt) {
  inst.passed = inst.passed && touching(inst, hero)
  if (inst.passed) return
  const side = Math.sign(inst.x - hero.x) || 1
  if (!(shoved || touching(inst, hero))) {
    touching(inst, hero, HERO_NEAR) && (inst.byHero = side)
    return
  }
  if (isJammed(inst, side) || inst.atWall === side) {
    inst.passed = true
    return
  }
  layByHero(inst, hero, side, dt)
  inst.byHero = side
  Math.sign(inst.vx) === -side && (inst.vx = 0)
}
//
// The ball laid against the hero's `side`: one that has rolled on from
// him put back there, one lying in him brought out to there (see
// PUSH_OUT).
//
function layByHero(inst, hero, side, dt) {
  const at = hero.x + side * (BALL_R + HERO_HALF)
  const out = (at - inst.x) * side
  inst.x = out > 0 ? inst.x + side * Math.min(out, (Math.abs(hero.vx) + PUSH_OUT) * dt) : at
  lieDown(inst)
}
//
// A ball on a floor's ground, moved along it after its own roll (shoved
// by another, laid against the hero), lies on the soil where it is now —
// at once, not at its next roll: with its height a frame behind its place
// (up a slope: lower than where it lay), the balls of a row parted by
// each other's old heights, each a little too far one frame and too
// little the next — pushed up a slope, their steps ran from 1 to 7 px a
// frame under the hero's even 4, and the row shook.
//
function lieDown(inst) {
  const floor = inst.grounded && inst.den < 0 && !inst.plug && inst.floor >= 0 ? Habitat.get()[inst.floor] : null
  floor && inst.x > floor.x1 && inst.x < floor.x2 && layOn(inst, floor, 0)
}
//
// The ball laid on its floor's soil where it is, moved there by `dx` px —
// or off a ledge into the air (see LEDGE_DROP).
//
function layOn(inst, floor, dx) {
  const y = restY(inst, floor)
  inst.grounded = y - inst.y <= Math.max(LEDGE_DROP, Math.abs(dx) * LEDGE_STEEP)
  inst.grounded ? (inst.y = y) : (inst.vy = 0)
}
//
// Whether the ball cannot give way to a side (-1 left, 1 right): it lies
// against a row of balls whose far end is held fast — against a wall,
// plugging a hole, stood on (jamL / jamR: cave-eco.js partBalls, as of
// the last frame). The hero's push would set it into its neighbour every
// frame, and the row shook.
//
function isJammed(inst, side) {
  return side > 0 ? inst.jamR : inst.jamL
}
//
// The ball on the ground beside the live hero, his feet within its height
// — his feet carried along the ground to the ball: up a slope the ball
// lies higher than his feet by as much as the ground rises between them,
// which is how far the ball's own foot lies over (or under) his, no
// steeper than PUSH_RISE (a ledge is no slope). By the ground itself, not
// by a floor's walking line: on a mound off the floors' ends (or where
// the soil rises from under a floor's line) the line's slope carried his
// feet too little, the ball stopped being his to push for a few frames,
// fell behind him and was put before him again at a jump — the row shook
// all the way up. Carried by the flies (his mud's lure), he touches none:
// he flies over them. `slack`: that many px farther off him still counts.
//
function touching(inst, hero, slack = 0) {
  if (!hero.live || hero.carried || inst.stood || !inst.grounded) return false
  const dx = Math.abs(inst.x - hero.x)
  const most = PUSH_RISE * dx
  const feet = hero.feet + Math.max(-most, Math.min(most, inst.y + BALL_R - hero.feet))
  return dx < BALL_R + HERO_HALF + slack && feet > inst.y - BALL_R * PUSH_HIGH && feet < inst.y + BALL_R + PUSH_LOW
}
//
// On the ground: down the slope, slowed by its drag; off a floor's end
// (past its line, EDGE_OUT px on only over ground), or with no ground
// left under it, into the air — come down off its own
// floor onto another one's ground (down the shaft onto the depths'
// slope), on that one (offPen); over a hole slowly, into it.
//
function rollOn(inst, dt, eco) {
  if (inst.plug || (inst.stood && Math.abs(inst.vx) < LINE_SPEED)) {
    inst.vx = 0
    return
  }
  const floor = inst.floor >= 0 ? eco.floors[inst.floor] : null
  const slope = floor ? Habitat.slope(floor, inst.x) : 0
  const pull = ROLL_G * slope / Math.hypot(1, slope)
  const held = pull > 0 ? inst.stuckR : pull < 0 && inst.stuckL
  const leans = held || (Math.abs(inst.vx) < LEAN_SPEED && (pull > 0 ? inst.restR : pull < 0 && inst.restL))
  leans && !held && (inst.vx = 0)
  const sunk = inGlowPool(inst, floor)
  sunk && (inst.vx = Math.max(-POOL_BALL_MOST, Math.min(POOL_BALL_MOST, inst.vx)))
  const wet = sunk || isWading(inst, floor)
  const smooth = floor?.id === Layout.RAMP.id && inst.x > Layout.RAMP.slopeX
  const drag = Math.min(Math.abs(inst.vx), ((smooth ? RAMP_DRAG : ROLL_DRAG) + (wet ? WADE_DRAG : 0)) * dt) * Math.sign(inst.vx)
  inst.vx += (leans || wet ? 0 : pull) * dt - drag
  Math.abs(inst.vx) < REST_SPEED && Math.abs(slope) < REST_SLOPE && (inst.vx = 0)
  brakeAtRidge(inst, floor, -1)
  brakeAtRidge(inst, floor, 1)
  const was = inst.x
  inst.sent = inst.driven > 0 || (inst.sent && Math.abs(inst.vx) >= REST_SPEED)
  inst.vx <= REST_SPEED && (inst.ranFrom = inst.x)
  inst.x += inst.vx * dt
  hitWalls(inst)
  floor && stopAtGate(inst, floor, eco.gate)
  if (floor && isOffLip(inst, floor)) return inst.ranFrom <= LEAP.top && inst.vx >= LEAP.least ? leap(inst, eco) : dropOff(inst, slope)
  floor && keepBallDry(inst, floor, was)
  const onLine = floor && inst.x > floor.x1 && inst.x < floor.x2
  if (floor && inst.x > floor.x1 - EDGE_OUT && inst.x < floor.x2 + EDGE_OUT && (onLine || groundUnder(inst) !== null)) {
    layOn(inst, floor, inst.x - was)
    return inst.grounded && dropIn(inst, floor, eco)
  }
  const under = groundUnder(inst)
  inst.floor = under === null ? -1 : Habitat.near(inst.x, under, GROUND_PROBE)
  offPen(inst, eco)
  inst.grounded = under !== null
  inst.y = under === null ? inst.y : under - BALL_R
}
//
// A ball come from the left against what stands across its floor (see RAMP_DRAG).
//
function stopAtGate(inst, floor, gate) {
  if (!gate || gate.on !== floor.id || inst.x > gate.x || inst.x < gate.x - BALL_R) return
  inst.x = gate.x - BALL_R
  inst.vx = Math.min(inst.vx, -inst.vx * WALL_BOUNCE)
  inst.atWall = 1
}
//
// Off the ramp's lip: over the lake, or short of its far bank (see LEAP).
//
function isOffLip(inst, floor) {
  return floor.id === Layout.RAMP.id && inst.x >= floor.x2 && inst.vx > 0
}
function dropOff(inst, slope) {
  inst.vx = Math.min(inst.vx, LEAP.short)
  inst.vy = inst.vx * slope
  inst.grounded = false
  inst.floor = -1
  inst.driven = 0
}
function leap(inst, eco) {
  const spot = LEAP.spots.find(x => !eco.lice.some(other => other !== inst && other.live && Math.abs(other.x - x) < LEAP.apart)) ?? LEAP.spots[0]
  const deep = LEAP.land - BALL_R - inst.y
  const time = (LEAP.up + Math.sqrt(LEAP.up * LEAP.up + 2 * FALL_G * deep)) / FALL_G
  inst.vx = (spot - inst.x) / time
  inst.vy = -LEAP.up
  inst.grounded = false
  inst.leapt = true
  inst.floor = -1
  inst.driven = 0
}
//
// A ball nothing drives, coming to a mound that is against it going that way
// (see RIDGE_STOP): slowed so that it stops short of it; lying at that line
// it does not give way toward it (atWall: the balls behind it give way
// instead).
//
function brakeAtRidge(inst, floor, way) {
  const stop = ridgeStop(floor, inst.x, way)
  const left = way * (stop - inst.x)
  if (inst.driven > 0 || left === Infinity || left < -RIDGE_SLACK) return
  inst.vx = way * Math.min(way * inst.vx, Math.sqrt(2 * RIDGE_BRAKE * Math.max(0, left)))
  left <= RIDGE_SLACK && (inst.atWall = way)
}
//
// The line on a floor short of which nothing gets on its own to the nearest
// mound against it ahead of x going `way` (endlessly far: there is none).
//
function ridgeStop(floor, x, way) {
  let stop = way * Infinity
  for (const ridge of floor ? Layout.LOUSE_RIDGES : []) {
    const line = ridge.x - way * RIDGE_STOP
    ridge.way === way && ridge.on === floor.id && way * ridge.x > way * x && way * line < way * stop && (stop = line)
  }
  return stop
}
//
// The ground under a ball off the floors (null: none within GROUND_PROBE
// px): read under the whole px either side of its middle and eased
// between, as restY does on a floor — the rays land on whole px, and by
// one ray under its middle a ball pushed up a slope rose a px at a time,
// the row behind it parting anew at every such step.
//
function groundUnder(inst) {
  const from = inst.y - BALL_R * FALL_LOOK
  const long = inst.y + BALL_R + GROUND_PROBE - from
  const x0 = Math.floor(inst.x)
  const y0 = Ground.raycast(x0, from, long, true)
  const y1 = Ground.raycast(x0 + 1, from, long, true)
  if (y0 === null || y1 === null) return y0 ?? y1
  return y0 + (y1 - y0) * (inst.x - x0)
}
//
// Its middle lying on the soil under it (see BALL_FEEL), read with its
// middle at the whole px either side of where it is and eased between (the
// rays land on whole px: a ball still but for a fraction of a px on a
// steep slope — pressed in a hollow by others — hopped up and down).
//
function restY(inst, floor) {
  const x0 = Math.floor(inst.x)
  const y0 = restSmooth(floor, x0)
  return y0 + (restSmooth(floor, x0 + 1) - y0) * (inst.x - x0)
}
//
// The ball's lie at x eased over REST_EASE px either way (a plain mean of
// the columns' own lies, never more than REST_OFF px off the column's own,
// so it neither hovers nor sinks at a step): the soil's roughness, a px or
// two at a time, no longer runs through a pushed row as a wave.
//
function restSmooth(floor, x) {
  let sum = 0
  for (let d = -REST_EASE; d <= REST_EASE; d++) sum += restYAt(floor, x + d)
  const own = restYAt(floor, x)
  return own + Math.max(-REST_OFF, Math.min(REST_OFF, sum / (REST_EASE * 2 + 1) - own))
}
//
// A ball's middle lying on the soil with it at x (a whole px): the lowest
// that clears the ground under it as a round ball does — a ray down each
// px column under BALL_FEEL of its radius either side, from its own top
// as the floor's line would hold it (from its middle there, the soil of a
// steep face standing higher than that beside it was not felt, and the
// ball lay up to 10 px in the face) — else on that line.
// By every column, the column's own height alone: read at a few points,
// each the highest ground some px round it, a bump no higher than a
// pebble came under the ball at one point and left it at another all at
// once — the ball hopped 2–3 px in a frame at every bump, and a row of
// balls pushed along hopped there one after another.
//
function restYAt(floor, x) {
  const kept = restLine(floor)
  const i = x - kept.x0
  if (i < 0 || i >= kept.ys.length) return feelRest(floor, x)
  Number.isNaN(kept.ys[i]) && (kept.ys[i] = feelRest(floor, x))
  return kept.ys[i]
}
function feelRest(floor, x) {
  const line = Habitat.walkY(floor, x) - BALL_R
  const reach = Math.floor(BALL_R * BALL_FEEL)
  let y = Infinity
  for (let dx = -reach; dx <= reach; dx++) {
    const ground = Ground.raycast(x + dx, line - BALL_R, BALL_R * REST_LOOK, true, 0)
    ground !== null && (y = Math.min(y, ground - Math.sqrt(BALL_R * BALL_R - dx * dx)))
  }
  return Number.isFinite(y) ? y : line
}
//
// A floor's kept line of where a ball's middle lies (restYAt): the soil
// never changes, so each whole px of it is felt once (NaN: not yet) —
// felt anew for every ball every frame, and again for every shove, it was
// 62 rays over every platform each time.
//
function restLine(floor) {
  let kept = restLines.get(floor)
  if (kept) return kept
  const x0 = Math.floor(floor.x1) - REST_PAD
  kept = { x0, ys: new Float32Array(Math.ceil(floor.x2) + REST_PAD - x0 + 1).fill(NaN) }
  restLines.set(floor, kept)
  return kept
}
//
// A ball that has rolled into the pool's water from its side of it (see
// POOL_SHORE) put back at its edge, stopped (one already in it rolls on:
// it opens and walks out).
//
function keepBallDry(inst, floor, was) {
  if (inst.sent && Habitat.isDeep(floor)) return
  const x = Habitat.dryStep(floor, was, inst.x, BALL_R)
  if (x === inst.x) return
  inst.x = x
  inst.vx = 0
}
//
// In the pool's water a scare never turns it over nor curls it up (it
// would lie on its back under the water): it runs out of the water to its
// nearer shore and on off it (see WALK_OFF); false: it is not in the
// water.
//
function wadeOut(inst, floor) {
  if (!inWater(inst, floor)) return false
  inst.calm = 0
  inst.wetFor = WET_BRAVE
  crawlOff(inst, floor)
  return true
}
//
// Off away from the pool's water: to its nearer shore and WALK_OFF px on.
//
function crawlOff(inst, floor) {
  const shore = Habitat.dryGoal(floor, inst.x, inst.x, POOL_SHORE)
  const span = Habitat.poolSpan(floor, inst.x)
  const way = span && shore >= span.x2 ? 1 : -1
  inst.into = -1
  inst.goal = toPen(inst, Math.max(floor.x1, Math.min(floor.x2, shore + way * WALK_OFF)))
  setState(inst, STATE.ESCAPE)
}
//
// The pool in the depths' floor (Layout.GLOW_POOL), while it is red
// (isPoisonPool). A woodlouse
// in it (curled up, it opens first: see POOL_OPEN_WAIT) crawls out of it
// at once by its nearer bank (runOutOfPool: `out` px past it) — by the left
// one into its pen there (`keepL`, one of the far bank's too); out past
// its right bank (or a ball shoved on out of it there by a row of balls
// pushed through it) it is on the side the hero cannot reach but by the
// rock over it: out there it keeps to that bank (keepPastPool: the pool's
// `keep`, its pen from then on — rolled on among the stakes, it crawls
// back there). On either side of the pool none
// walks into it (poolSide: its way stopped POOL_SHORE px short of its
// bank).
//
function inGlowPool(inst, floor) {
  return isGlowWater(floor, inst.x)
}
function isGlowWater(floor, x) {
  const pool = Layout.GLOW_POOL
  return isPoisonPool(floor) && x > pool.x1 && x < pool.x2 && Habitat.walkY(floor, x) > pool.y + POOL_SHALLOW
}
//
// Whether a floor holds the red pool while it still poisons (cleared, it
// is water like any other: floor.glowSafe, Eco.setPoolSafe).
//
function isPoisonPool(floor) {
  return Boolean(floor) && floor.id === Layout.GLOW_POOL.on && !floor.glowSafe
}
function runOutOfPool(inst) {
  const pool = Layout.GLOW_POOL
  const left = inst.x - pool.x1 <= pool.x2 - inst.x
  inst.poisoned || (inst.poisonRun = POISON_RUN[0] + Math.random() * (POISON_RUN[1] - POISON_RUN[0]))
  inst.poisoned = true
  inst.into = -1
  inst.goal = left ? pool.x1 - pool.out - inst.poisonRun : pool.x2 + pool.out + inst.poisonRun
  inst.pen = left ? (!inst.pen || inst.pen === pool.keep ? pool.keepL : inst.pen) : pool.keep
  setState(inst, STATE.ESCAPE)
}
//
// Out of the red pool, poisoned (see POISON_RUN): crawling on, weakly,
// till it has come far enough past its bank (or can get no farther) —
// then it goes about as it did, till its poison's time is up (poisonOn).
//
function crawlPoisoned(inst, dt) {
  const pool = Layout.GLOW_POOL
  const past = Math.max(pool.x1 - inst.x, inst.x - pool.x2)
  inst.poisonFor += dt
  inst.state === STATE.ESCAPE && setState(inst, STATE.WALK)
  if (past < inst.poisonRun && inst.poisonFor < POISON_MOST && Math.abs(inst.goal - inst.x) > ARRIVE) return
  inst.poisoned = false
}
//
// Its poison's clock (see POISON_DELAY): started the first frame it is in
// the red pool's water, out in the cave; run down out in the cave, on
// its feet or as a ball, then it dies on the ground (not in the air, not
// on a wall, not held by a stalk-eye).
//
function poisonOn(inst, dt, eco) {
  if (inst.dying) return
  inst.poisonIn < 0 && inst.den < 0 && inGlowPool(inst, eco.floors[inst.floor]) && (inst.poisonIn = randomIn(POISON_DELAY))
  if (inst.poisonIn < 0 || inst.den >= 0) return
  inst.poisonIn = Math.max(0, inst.poisonIn - dt)
  inst.poisonIn <= 0 && inst.grounded && !inst.coiled && inst.climb < 0 && sicken(inst)
}
//
// Its poison's time is up: a ball sets its feet down first (its middle as
// low as a walker's), then it turns over to die (dieOnBack).
//
function sicken(inst) {
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING
  ball && (inst.y += BALL_R - BODY_UP)
  unplug(inst)
  dieOnBack(inst)
}
//
// Turned over to die on its back for good (see POISON_RUN): it kicks,
// dries and lies still.
//
function dieOnBack(inst) {
  const flipped = inst.state === STATE.UPSIDE
  inst.poisoned = false
  inst.dying = true
  inst.into = -1
  inst.vx = 0
  inst.flipFor = Infinity
  if (flipped) return
  inst.toss.time = 0
  inst.toss.way = inst.dir
  setState(inst, STATE.UPSIDE)
}
//
// Dying on its back (see DRY_TIME): drying, browning, its kick dying away
// — dead once dry, out of its pen.
//
function dryOn(inst, dt) {
  inst.dry = Math.min(1, inst.dry + dt / DRY_TIME)
  if (inst.dry < 1 || inst.dead) return
  inst.dead = true
  inst.pen = null
}
//
// The colour its picture is multiplied by as it dries (see DRY_RGB):
// white to that brown.
//
function dryTint(inst, k) {
  inst.tint ??= k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)
  inst.tint.r = Math.round(BYTE_MAX + (DRY_RGB[0] - BYTE_MAX) * inst.dry)
  inst.tint.g = Math.round(BYTE_MAX + (DRY_RGB[1] - BYTE_MAX) * inst.dry)
  inst.tint.b = Math.round(BYTE_MAX + (DRY_RGB[2] - BYTE_MAX) * inst.dry)
  return inst.tint
}
//
// Whether something moves a ball now: the hero or a ball of a row shoves
// it (`driven`), or the hero is against its side — one only rolling on of
// itself is let be.
//
function isPressed(inst, hero) {
  return inst.driven > 0 || touching(inst, hero)
}
function keepPastPool(inst, floor) {
  const pool = Layout.GLOW_POOL
  isPoisonPool(floor) && inst.x > pool.x2 && inst.pen !== pool.keep && (inst.pen = pool.keep)
}
function poolSide(inst, floor, goal) {
  const pool = Layout.GLOW_POOL
  if (!isPoisonPool(floor) || inGlowPool(inst, floor)) return goal
  if (inst.x <= pool.x1) return Math.min(goal, pool.x1 - POOL_SHORE)
  return inst.x >= pool.x2 ? Math.max(goal, pool.x2 + POOL_SHORE) : goal
}
//
// Whether it lies in the pool's water on its floor.
//
function inWater(inst, floor) {
  const span = floor && Habitat.poolSpan(floor, inst.x)
  return Boolean(span) && inst.x > span.x1 && inst.x < span.x2
}
//
// Whether the water it lies in slows it as a ball: not where it sinks (see DROWN).
//
function isWading(inst, floor) {
  return inWater(inst, floor) && !Habitat.isDeep(floor)
}
//
// Going under (see DROWN): on down through the water, along the bed, and away into the mud.
//
function sink(inst, dt) {
  inst.drownFor += dt
  inst.vx *= Math.exp(-DROWN.slow * dt)
  inst.vy = Math.min(DROWN.fall, inst.vy + DROWN.pull * dt)
  const bed = bedUnder(inst.x, inst.y)
  const lies = bed !== null && inst.y + BODY_UP >= bed - 1
  const left = lies ? bedUnder(inst.x - DROWN.span, inst.y) ?? bed : 0
  const right = lies ? bedUnder(inst.x + DROWN.span, inst.y) ?? bed : 0
  const slope = lies ? (right - left) / (DROWN.span * 2) : Infinity
  inst.x += (inst.vx + (lies ? Math.max(-1, Math.min(1, slope)) * DROWN.slide : 0)) * dt
  const under = bedUnder(inst.x, inst.y)
  inst.y = under === null ? inst.y + inst.vy * dt : Math.min(inst.y + inst.vy * dt, Math.max(inst.y - DROWN.fall * dt, under - BODY_UP))
  if (Math.abs(slope) < DROWN.flat || inst.drownFor > DROWN.long || inst.fade > 0) inst.fade = Math.min(1, inst.fade + dt / DROWN.fade)
  inst.fade >= 1 && remove(inst)
}
function bedUnder(x, y) {
  return Ground.raycast(x, y - DROWN.look, DROWN.look * 2, true)
}
//
// A wall stops a ball — the cave's side walls, and the depths' right wall
// (the corridor's slab come down to its floor, Platform.depthsWallX: past
// its face the floor's line runs on up inside the soil, and a ball pushed
// on rode up it into the wall and stayed there), and the face of a step in its floor (Ground.dropFaceX): put back at the face,
// bounced off it (WALL_BOUNCE of its speed), `atWall` that side this
// frame.
//
function hitWalls(inst) {
  const x1 = Math.max(Layout.wallFaceOver(-1, inst.y - BALL_R, inst.y + BALL_R), Ground.dropFaceX(inst.x, inst.y + BALL_R), Platform.denWallX(inst.x - BALL_R, inst.y - BALL_R, inst.y + BALL_R)) + BALL_R
  const x2 = Math.min(Layout.wallFaceOver(1, inst.y - BALL_R, inst.y + BALL_R), Platform.depthsWallX(inst.x + BALL_R, inst.y - BALL_R, inst.y + BALL_R)) - BALL_R
  if (inst.x >= x1 && inst.x <= x2) return
  inst.atWall = inst.x < x1 ? -1 : 1
  inst.x = Math.max(x1, Math.min(x2, inst.x))
  inst.vx *= -WALL_BOUNCE
}
//
// Over a burrow's mouth on its floor slowly enough, and not run along by
// the hero (rushed), the ball drops in: down a newt's wide burrow or a pit
// (at up to DEN_SPEED; its mouth clear: see IN_LINE), or onto its own
// kind's narrow mouth (at up to HOLE_SPEED) — never into one the hero
// stands over: it lies against him there.
//
function dropIn(inst, floor, eco) {
  const speed = Math.abs(inst.vx)
  if (speed > DEN_SPEED || inst.rushed > 0) return
  for (let i = 0; i < inst.holes.length; i++) {
    const hole = inst.holes[i]
    const wide = hole.kind === Burrow.HOLE_KIND.NEWT || hole.pit
    if (hole.floor !== floor.i || isShut(hole) || (!wide && speed > HOLE_SPEED) || Math.abs(hole.x - inst.x) > hole.half * (hole.pit ? PIT_FIT : HOLE_FIT)) continue
    if (wide && mouthOf(inst, eco, i) !== MOUTH.CLEAR && !(hole.pit && makeRoom(inst, eco, i))) continue
    wide ? rollDown(inst, i) : stickIn(inst, hole)
    return
  }
}
//
// A ball at the pit's mouth goes down it while there is room in it, its
// eye alive or dead: those on their way out of it turn back down before
// it (turnBackDown).
//
function makeRoom(inst, eco, i) {
  if (mouthOf(inst, eco, i) === MOUTH.FULL) return false
  eco.lice.forEach(other => other !== inst && other.live && other.den === i && other.stage === DEN.OUT && turnBackDown(other))
  return true
}
//
// One on its way out of a burrow turned back down it, the step off the
// wall it climbed eased out (its slip).
//
function turnBackDown(inst) {
  const x = inst.x
  const y = inst.y
  inst.stage = DEN.IN
  inst.leaving = false
  inst.waited = 0
  placeInDen(inst, 0)
  inst.slip.x += x - inst.x
  inst.slip.y += y - inst.y
}
//
// Down a newt's burrow, a ball — laid on its way at once, the step from
// where it was on the floor eased out (its slip).
//
function rollDown(inst, hole) {
  const x = inst.x
  const y = inst.y
  inst.den = hole
  inst.denS = 0
  inst.stage = DEN.FALL
  setState(inst, STATE.ROLLING)
  placeInDen(inst, 0)
  slipFrom(inst, x, y)
}
//
// Stuck on its own kind's narrow mouth: it plugs it (the step onto it
// eased out).
//
function stickIn(inst, hole) {
  const x = inst.x
  const y = inst.y
  hole.plug = inst
  inst.plug = hole
  inst.x = hole.x
  inst.y = hole.y - BALL_R + SINK
  inst.vx = 0
  slipFrom(inst, x, y)
}
//
// The ball laid anew: where it was drawn before (at x, y out on a floor)
// kept in its slip, eased out from there.
//
function slipFrom(inst, x, y) {
  ballAt(inst, inst.p)
  inst.slip.x += x - inst.p.x
  inst.slip.y += y - inst.p.y
}
//
// Where its ball is drawn (its middle), written to `out`: out on a floor
// its own middle; down a burrow off its place there, as drawInDen lays it
//
function ballAt(inst, out) {
  if (inst.den < 0) {
    out.x = inst.x
    out.y = inst.y
    return out
  }
  const off = BODY_UP - DEN_LOW - ((SPINE_UP - PIVOT - DEN_LOW) * (1 - inst.curl) + BALL_R * inst.curl)
  out.x = inst.x - Math.sin(inst.tilt) * off
  out.y = inst.y + Math.cos(inst.tilt) * off
  return out
}
//
// In the air: falling until the ground comes up under it (a floor, or a
// stone hanging in the air) — a bounce off a hard fall, then at rest on
// it, the ground shaken; how fast it hit kept (thud) for its sound. The
// ground is felt from FALL_LOOK of its radius over its middle: a slope it
// runs into side on (its middle already under the slope's top there) is
// met — landed on, rising or falling —, never passed through (but the
// lip it has just flown off, on its way up: see LEAP).
//
function fall(inst, dt, eco) {
  inst.vy += FALL_G * dt
  inst.x += inst.vx * dt
  hitWalls(inst)
  const drop = inst.vy * dt
  const from = inst.y - BALL_R * FALL_LOOK
  const flies = inst.leapt && inst.vy < 0
  const under = flies ? null : Ground.raycast(inst.x, from, inst.y + BALL_R + Math.max(0, drop) + 1 - from, true)
  if (under === null || (inst.vy <= 0 && under >= inst.y + BALL_R)) {
    inst.y += drop
    return
  }
  const hard = inst.vy > BOUNCE_FROM
  inst.thud = Math.max(inst.thud, inst.vy)
  inst.y = under - BALL_R
  inst.floor = Habitat.near(inst.x, under, GROUND_PROBE, EDGE_SLACK)
  const kin = inst.pen?.kin
  offPen(inst, eco)
  inst.vy = hard ? -inst.vy * BOUNCE : 0
  inst.grounded = !hard
  inst.vx *= inst.leapt ? LEAP.keep : LAND_KEEP
  inst.leapt && kin && (inst.pen = kin)
  inst.leapt = inst.leapt && hard
  Sense.shake(eco.tremors, eco.time, inst.x, under, inst.floor, LAND_TREMOR, Sense.SRC.LOUSE)
}
//
// The legs under a walking body in sight: on a floor they feel the
// ground with rays; in a burrow they step along the bore's floor, as far
// under the body as that lies.
//
function carry(inst, dt) {
  const pose = inst.pose
  const hole = inst.den >= 0 ? inst.holes[inst.den] : null
  pose.x = inst.x
  pose.y = inst.y
  const tilt = inst.tilt - inst.dir * inst.rear * REAR_LEGS
  const half = LEN * HALF * inst.dir
  pose.x += (Math.cos(tilt) - Math.cos(inst.tilt)) * half
  pose.y += (Math.sin(tilt) - Math.sin(inst.tilt)) * half
  pose.fx = Math.cos(tilt) * inst.dir
  pose.fy = Math.sin(tilt) * inst.dir
  pose.side = inst.dir
  pose.speed = speedOf(inst, hole)
  pose.rays = !hole && inst.climb < 0
  pose.drop = hole ? (BODY_UP - DEN_LOW - HIP_DOWN) / (inst.legs.thigh + inst.legs.shin) : undefined
  inst.placed ? Legs.onUpdate(inst.legs, pose, dt) : Legs.place(inst.legs, pose)
  inst.placed = true
}
//
// How fast its body goes (for its legs' steps): down a burrow at its
// walk (still where it stops: gnawing, its feet stay put), on a wall as
// it climbs, on a floor as it walks.
//
function speedOf(inst, hole) {
  if (hole) return inst.stage === DEN.REST ? 0 : WALK
  return inst.climb >= 0 ? inst.climbV : Math.abs(inst.vx)
}
//
// Its stepping legs, each bone as long as its joints lie apart (a leg
// drawn out to a far foot is drawn that much bigger).
//
function drawLegs(inst, k, parts, from, to, far) {
  const legs = inst.legs
  const mirrored = inst.dir < 0
  for (let i = from; i < to; i++) {
    const n = i % FAR_LEGS
    layLeg(k, parts, n, legs.hx[i], legs.hy[i], legs.kx[i], legs.ky[i], legs.fx[i], legs.fy[i], mirrored, far, undefined, EcoAtlas.keptOf(legs, i))
  }
}
function layLeg(k, parts, n, hx, hy, kx, ky, fx, fy, mirrored, far, tint = undefined, kept = null) {
  const thigh = parts[`louseThigh${n}`]
  EcoAtlas.drawJoined(k, thigh, parts[`louseShin${n}`], hx, hy, kx, ky, fx, fy, mirrored, far, Math.hypot(kx - hx, ky - hy) / thigh.len, tint, 1, kept)
}
//
// Out in the cave: walking on its legs, curling into its ring or out of
// it, rolling, going over onto its back, lying there, righting itself.
//
function drawOut(inst, k, parts) {
  const turning = layOut(inst)
  const tint = inst.dry > 0 ? dryTint(inst, k) : undefined
  if (turning) return drawTurning(inst, k, parts)
  const stepping = isUpright(inst)
  stepping ? drawLegs(inst, k, parts, 0, FAR_LEGS, true) : drawLooseLegs(k, parts, inst.sx, inst.sy, inst.dir, inst.curl, kickOf(inst), inst.t * WAVE_HZ * TAU + inst.phase, 1 - inst.fade, inst.left, tint, inst.legPose, inst.dry, inst.gone)
  isWhole(inst) && !isRipping(inst) ? drawShell(k, parts, inst.sx, inst.sy, inst.dir, inst.curl, 1 - inst.fade, 0, 1, null, 0, 0, 0, tint) : drawBitten(inst, k, parts, tint)
  stepping && drawLegs(inst, k, parts, FAR_LEGS, inst.legs.n, false)
}
//
// Turning round, in its own frame (x to its head, y toward what it stands on), held up as its laid
// shell is (tiltUp): its legs farther than its middle under its round shell, the others over it, its
// head in the hole under the shell's front — before all of the shell but that front.
//
function drawTurning(inst, k, parts) {
  const { round, clear, shell, bend } = inst
  const frame = EcoAtlas.frameOf(k)
  const white = EcoAtlas.sideTint(k, 1, 0)
  const at = (HEAD_HOLE[0] - HALF) * bend
  const down = (HEAD_HOLE[1] - HALF) * shell.h
  const on = Math.abs(bend) > ARC_MIN ? Math.sin(at) * LEN / bend : (HEAD_HOLE[0] - HALF) * LEN
  const sag = Math.abs(bend) > ARC_MIN ? (1 - Math.cos(at)) * LEN / bend : 0
  const body = { x: 0, y: BODY_UP - SPINE_UP, pivot: { x: LEN * HALF, y: shell.h * HALF }, breadth: BROAD.shell, color: white, arc: bend }
  for (let i = 0; i < inst.legs.n; i++) poseLeg(inst, i)
  k.pushTransform()
  k.pushTranslate(inst.v.set(inst.x + inst.slip.x, inst.y + inst.slip.y))
  k.pushRotate(inst.tilt * DEG)
  k.pushScale(inst.v.set(inst.dir, 1))
  drawTurnedLegs(inst, k, parts, false)
  k.pushTransform()
  k.pushTranslate(inst.v.set(0, -(clear.left + clear.right) * HALF))
  k.pushRotate(tiltUp(inst) * inst.dir * DEG)
  EcoAtlas.sideTint(k, 1, 0)
  RoundTurn.drawRound(k, frame, shell, round, { ...body, to: SHELL_FRONT })
  RoundTurn.drawRound(k, frame, parts.louseHead, round, { x: on - Math.sin(at) * down, y: body.y + sag + Math.cos(at) * down, pivot: parts.louseHead.pivot, breadth: BROAD.head, color: white, angle: at })
  RoundTurn.drawRound(k, frame, shell, round, { ...body, from: SHELL_FRONT })
  k.popTransform()
  drawTurnedLegs(inst, k, parts, true)
  k.popTransform()
}
function drawTurnedLegs(inst, k, parts, before) {
  const { round, joints, laidLeg } = inst
  for (let n = 0; n < FAR_LEGS; n++) {
    for (let side = -1; side <= 1; side += 2) {
      if (RoundTurn.isLegBefore(round, joints[n][0].x, side * LEG_OUT[0]) !== before) continue
      const [hip, knee, foot] = RoundTurn.layLeg(round, side, (n + (side > 0 ? 0 : 1)) % 2, joints[n + FAR_LEGS], joints[n], LEG_OUT, TURN_LIFT, laidLeg)
      const tint = EcoAtlas.sideTint(k, RoundTurn.nearness(round, side), 0)
      layLeg(k, parts, n, hip.x, hip.y, knee.x, knee.y, foot.x, foot.y, round.c < 0, false, tint)
    }
  }
}
//
// A leg's joints in its frame.
//
function poseLeg(inst, i) {
  const { legs, joints } = inst
  const [hip, knee, foot] = joints[i]
  toFrame(inst, legs.hx[i], legs.hy[i], hip)
  toFrame(inst, legs.kx[i], legs.ky[i], knee)
  toFrame(inst, legs.fx[i], legs.fy[i], foot)
}
function toFrame(inst, x, y, out) {
  const cos = Math.cos(inst.tilt)
  const sin = Math.sin(inst.tilt)
  out.x = ((x - inst.x) * cos + (y - inst.y) * sin) * inst.dir
  out.y = (y - inst.y) * cos - (x - inst.x) * sin
}
function newJoints() {
  return LEG_OUT.map(() => ({ x: 0, y: 0 }))
}
//
// How far it is turned by its ends held up unevenly over the ground (rad).
//
function tiltUp({ clear }) {
  return Math.atan2(clear.left - clear.right, LEN)
}
//
// Its shell laid out where it is out in the cave: turning round on its
// feet (told by true), on a wall, or on a floor —
// walking, curled, rolling or on its back.
//
function layOut(inst) {
  const spin = spinOf(inst)
  const ground = inst.y + middleUp(inst)
  const up = SPINE_UP - PIVOT + (BALL_R - SPINE_UP + PIVOT) * Math.max(inst.curl, (1 - Math.cos(spin)) * HALF)
  const turning = isTurning(inst)
  inst.laid = true
  if (turning) layTurning(inst)
  else if (inst.climb >= 0) layOnWall(inst)
  else layShell(inst.sx, inst.sy, inst.x + inst.slip.x, ground - up - hopOf(inst) + inst.slip.y + inst.lie, inst.tilt * (1 - inst.curl) + inst.roll * inst.curl + spin * (inst.toss.way || inst.dir) + shakeOf(inst) + inst.rock, inst.curl, inst.dir, inst.left, isUpright(inst) ? inst.bend : tossBend(inst), true, inst.gone)
  !turning && inst.nodShare > NOD_LEAST && isUpright(inst) && nod(inst, inst.tilt)
  clearGround(inst, turning)
  inst.maws.some(isHeld) && drawToMaws(inst)
  return turning
}
//
// What is left of one being eaten, coming apart where a newt pulls hard (see RIP_FROM): what stays
// and the pieces in the jaws, each a strip of its own, the strands between them.
//
function drawBitten(inst, k, parts, tint = undefined) {
  const { gone, left, maws, ripped } = inst
  const { xs, ys } = ripped
  const [tail, head] = maws
  const from = tail.rip > 0 ? gone + PIECE : gone
  const to = head.rip > 0 ? left - PIECE : left
  const openAt = maw => maw.rip > 0 ? Math.min(1, maw.rip * RIP_OPEN) : 1
  const last = SHELL - 1
  tail.rip > 0 && drawRun(inst, k, parts, gone, from, gone > 0 ? 1 : 0, openAt(tail), tint)
  const tailX = xs[last]
  const tailY = ys[last]
  drawRun(inst, k, parts, from, to, from > 0 ? openAt(tail) : 0, to < 1 ? openAt(head) : 0, tint)
  tail.rip > 0 && EcoAtlas.drawStrands(k, tailX, tailY, xs[0], ys[0], TORN_HALF, tail.rip)
  if (head.rip <= 0) return
  const headX = xs[last]
  const headY = ys[last]
  drawRun(inst, k, parts, to, left, openAt(head), left < 1 ? 1 : 0, tint)
  EcoAtlas.drawStrands(k, headX, headY, xs[0], ys[0], TORN_HALF, head.rip)
}
//
// One strip of it, `from` … `to` of its length, its ends torn open `atTail` and `atHead` (0 … 1) — laid
// into inst.ripped.
//
function drawRun(inst, k, parts, from, to, atTail, atHead, tint) {
  const { gone, left, ripped } = inst
  const last = SHELL - 1
  const a = (from - gone) / (left - gone) * last
  const b = (to - gone) / (left - gone) * last
  layRun(inst, ripped, a, b, from > gone ? Math.floor(a) + 1 : 0, to < left ? Math.floor(b) : last)
  atTail > 0 && drawRag(k, ripped.xs, ripped.ys, 0, 1, atTail, biteSeed(from))
  atHead > 0 && drawRag(k, ripped.xs, ripped.ys, last, last - 1, atHead, biteSeed(to))
  drawShell(k, parts, ripped.xs, ripped.ys, inst.dir, inst.curl, 1 - inst.fade, from, to, null, TORN_DEPTH * atTail, TORN_DEPTH * atHead, biteSeed(atHead > 0 ? to : from), tint)
}
//
// A share of its length brought to a whole number of pieces.
//
function wholePieces(share) {
  return Math.round(share * PIECES) / PIECES
}
function isWhole(inst) {
  return inst.left >= 1 && inst.gone <= 0
}
function isRipping(inst) {
  return inst.maws.some(maw => maw.rip > 0)
}
function isHeld(maw) {
  return maw.share > 0
}
//
// A run of its laid shell (from … to of its points, which may lie between two), spread
// over a whole strip's points: by the points lo … hi of its own side of the tear alone.
//
function layRun({ sx, sy }, { xs, ys }, from, to, lo, hi) {
  for (let i = 0; i < SHELL; i++) {
    const at = from + (to - from) * i / (SHELL - 1)
    const n = Math.max(lo, Math.min(hi - 1, Math.floor(at)))
    xs[i] = sx[n] + (sx[n + 1] - sx[n]) * (at - n)
    ys[i] = sy[n] + (sy[n + 1] - sy[n]) * (at - n)
  }
}
//
// The rags at a strip's end `e` (`inner`: the point next to it).
//
function drawRag(k, xs, ys, e, inner, size, seed) {
  const tx = xs[e] - xs[inner]
  const ty = ys[e] - ys[inner]
  const len = Math.hypot(tx, ty) || 1
  EcoAtlas.drawTorn(k, xs[e], ys[e], tx / len, ty / len, TORN_HALF, size, 1, seed)
}
//
// Its ends taken to the mouths that grip them (see gripped); as it comes
// apart, the piece all the way, the rest at the tear RIP_GAP px less. Pushed back along
// itself it goes as one: it is stiff, it never crumples — and never stretches: pulled apart by two it is
// held to STRETCH of its length about its middle.
//
function drawToMaws(inst) {
  const { sx, sy, maws } = inst
  const last = SHELL - 1
  const long = Math.hypot(sx[last] - sx[0], sy[last] - sy[0])
  aimMaw(inst, END.TAIL, long)
  aimMaw(inst, END.HEAD, long)
  for (let i = 0; i < SHELL; i++) {
    const tail = reachOf(inst, END.TAIL, last - i)
    const head = reachOf(inst, END.HEAD, i)
    sx[i] += maws[END.TAIL].ax + maws[END.TAIL].dx * tail + maws[END.HEAD].ax + maws[END.HEAD].dx * head
    sy[i] += maws[END.TAIL].ay + maws[END.TAIL].dy * tail + maws[END.HEAD].ay + maws[END.HEAD].dy * head
  }
  const most = long * STRETCH + RIP_GAP * maws.filter(maw => maw.rip > 0).length
  const now = Math.hypot(sx[last] - sx[0], sy[last] - sy[0])
  now > most && drawIn(inst, most / now)
}
//
// How far a mouth takes the end it holds (MAW_MOST at the most): `ax`, `ay` the whole of it, pushed back along itself, `dx`, `dy`
// that end alone; `off` how far off the mouth it lay, along the ground.
//
function aimMaw({ sx, sy, maws }, end, long) {
  const maw = maws[end]
  const last = SHELL - 1
  const at = end === END.HEAD ? last : 0
  const outX = long > 0 ? (sx[at] - sx[last - at]) / long : 0
  const outY = long > 0 ? (sy[at] - sy[last - at]) / long : 0
  const dx = maw.x - sx[at]
  const dy = maw.y - sy[at]
  const far = Math.hypot(dx, dy)
  const share = isHeld(maw) ? maw.share * Math.min(1, MAW_MOST / (far || 1)) : 0
  const pushed = Math.min(0, dx * outX + dy * outY)
  maw.off = isHeld(maw) ? dx : 0
  maw.ax = outX * pushed * share
  maw.ay = outY * pushed * share
  maw.dx = (dx - outX * pushed) * share
  maw.dy = (dy - outY * pushed) * share
}
//
// How much of the way of the end a mouth holds the shell's `n`-th point goes, counted from the other end (which stays
// where it is while another mouth holds it).
//
function reachOf({ gone, left, maws }, end, n) {
  const { rip, follow, dx, dy } = maws[end]
  const last = SHELL - 1
  const least = follow * (1 - maws[1 - end].share)
  const goes = least + (1 - least) * n / last
  if (rip <= 0) return goes
  const cut = Math.max(1, Math.floor((left - gone - PIECE) / (left - gone) * last))
  const held = Math.max(least, 1 - RIP_GAP / Math.max(RIP_GAP, Math.hypot(dx, dy)))
  const apart = n > cut ? 1 : least + (held - least) * n / cut
  return goes + (apart - goes) * rip
}
function drawIn({ sx, sy }, share) {
  const x = (sx[0] + sx[SHELL - 1]) * HALF
  const y = (sy[0] + sy[SHELL - 1]) * HALF
  for (let i = 0; i < SHELL; i++) {
    sx[i] = x + (sx[i] - x) * share
    sy[i] = y + (sy[i] - y) * share
  }
}
//
// An end no jaws have closed on since its last step is let go (a newt gone in the middle of its bite).
//
function letGo(maw) {
  if (!maw.isFresh) {
    maw.share = 0
    maw.pull = 0
    maw.rip = 0
    maw.off = 0
  }
  maw.isFresh = false
}
//
// Holds its two ends up over the ground under them (see NOSE_ON): as far as they went into it, eased by the time since it
// was last laid out (`clearDt`, 0 once used).
//
function clearGround(inst, turning) {
  const { clear } = inst
  const dt = inst.clearDt
  inst.clearDt = 0
  if (!(turning || isUpright(inst)) || inst.climb >= 0 || !isWhole(inst)) {
    clear.right = 0
    clear.left = 0
    return
  }
  SUNK.left = 0
  SUNK.right = 0
  turning && layFlat(inst, -inst.dir, 1)
  turning && feelEnds(inst, -inst.dir)
  turning && layFlat(inst, inst.dir, 1)
  feelEnds(inst, inst.dir)
  clear.right = heldUp(clear.right, SUNK.right, dt)
  clear.left = heldUp(clear.left, SUNK.left, dt)
  if (!turning) return liftEnds(inst)
  layTurning(inst)
  liftTurning(inst)
}
//
// How deep the two ends of its shell as laid, its head to `side`, are in the
// ground: added to SUNK where deeper than what is there.
//
function feelEnds(inst, side) {
  const { sx, sy } = inst
  const last = SHELL - 1
  const head = headAt(inst.shellH, sx, sy, side, 0, 1, null)
  const run = Math.hypot(head.tx, head.ty) || 1
  const nose = Math.max(sunk(inst, head.x + head.tx / run * NOSE_ON, head.y + head.ty / run * NOSE_ON), sunk(inst, sx[last], sy[last] + SHELL_EDGE))
  const tail = sunk(inst, sx[0], sy[0] + SHELL_EDGE)
  SUNK.right = Math.max(SUNK.right, side > 0 ? nose : tail)
  SUNK.left = Math.max(SUNK.left, side > 0 ? tail : nose)
}
//
// What an end is held up by now, `want` px asked for.
//
function heldUp(now, want, dt) {
  return want > now ? Math.min(want, now + CLEAR_UP * dt) : now + (want - now) * Math.min(1, CLEAR_RATE * dt)
}
//
// How far into the ground a point of it is (px, 0: over it) — on a steep bank
// the soil at its end lies higher than a ray from its own height starts: it is
// looked for from CLEAR_MOST px higher then.
//
function sunk(inst, x, y) {
  const ground = Rays.down(x, inst.y) ?? Rays.down(x, inst.y - CLEAR_MOST)
  return ground === null ? 0 : Math.max(0, Math.min(CLEAR_MOST, y - ground))
}
//
// Its laid shell raised by what its ends are held up by.
//
function liftEnds(inst) {
  const { clear, sy, dir } = inst
  const tail = dir > 0 ? clear.left : clear.right
  const head = dir > 0 ? clear.right : clear.left
  if (tail + head <= 0) return
  for (let i = 0; i < SHELL; i++) sy[i] -= tail + (head - tail) * Math.min(1, i / (SHELL - 1) / HEAD_HOLE[0])
}
//
// The same while it turns round: evenly from its left end to its right one.
//
function liftTurning({ clear, sx, sy, x, slip }) {
  const middle = (clear.left + clear.right) * HALF
  for (let i = 0; i < SHELL; i++) sy[i] -= middle + (clear.right - clear.left) * (sx[i] - x - slip.x) / LEN
}
//
// How high over the ground under it its middle is held out in the cave:
// a ball's radius as a ball (curling, rolling, opening), else as it
// walks.
//
function middleUp(inst) {
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING || (inst.state === STATE.RECOVER && inst.flipFor <= 0)
  return ball ? BALL_R : BODY_UP
}
//
// Whether it stands on its legs out in the cave, walking.
//
function isUpright(inst) {
  return (inst.state === STATE.WALK || inst.state === STATE.ESCAPE) && inst.curl <= 0 && inst.placed
}
//
// Its shell on a wall: along the face, its belly to it — its pivot
// toward the face from where it is, the way its middle lies over it.
//
function layOnWall(inst) {
  layFlat(inst, inst.dir, 1)
}
//
// Whether it is turning round on its feet on a floor or a wall, out in
// the cave or in a burrow.
//
function isTurning(inst) {
  if (inst.turn >= 1 || inst.curl > 0 || !isWhole(inst) || inst.maws.some(isHeld)) return false
  return inst.den >= 0 ? inst.stage !== DEN.FALL : inst.state === STATE.WALK || inst.state === STATE.ESCAPE
}
//
// It turns to `dir`: turned back in the middle of it, from where it is; its feet set
// down anew under it, as they stood seen from its other side.
//
function turnRound(inst, dir) {
  inst.dir = dir
  inst.turn = 1 - inst.turn
  inst.placed = false
}
//
// Its shell's line as it turns round: as much of its length as shows.
//
function layTurning(inst) {
  RoundTurn.setTurn(inst.round, inst.turn)
  const { c } = inst.round
  layFlat(inst, c < 0 ? -inst.dir : inst.dir, Math.max(SHOWN_LEAST, Math.abs(c)))
}
//
// Its shell's line on its feet, its head to `side`, `share` of its length.
//
function layFlat(inst, side, share) {
  const lift = BODY_UP - SPINE_UP + PIVOT
  layShell(inst.sx, inst.sy, inst.x - Math.sin(inst.tilt) * lift + inst.slip.x, inst.y + Math.cos(inst.tilt) * lift + inst.slip.y, inst.tilt, 0, side, share, inst.bend)
}
//
// Its shell laid out in a burrow: along the crawl surface where it is
// (layAlong) once it is not curled — while it curls or opens, as far as it
// has uncurled — or, turning round on the spot, as it turns (told by
// true).
//
function layInDen(inst) {
  inst.laid = true
  if (isTurning(inst)) {
    layTurning(inst)
    return true
  }
  const turn = inst.tilt * (1 - inst.curl) + inst.roll * inst.curl + shakeOf(inst)
  const at = ballAt(inst, inst.p)
  layShell(inst.sx, inst.sy, at.x + inst.slip.x, at.y + inst.slip.y, turn, inst.curl, inst.dir, inst.left, inst.bend, true, inst.gone)
  inst.stage === DEN.FALL || layToChain(inst)
  inst.rear > NOD_LEAST && rearUp(inst)
  inst.nodShare > NOD_LEAST && nod(inst, turn)
  return false
}
//
// A shell laid as a ring or as a straight strip drawn over to the chain
// along the surface (inst.cx, cy), by how far it has uncurled.
//
function layToChain(inst) {
  const keep = inst.curl
  for (let i = 0; i < SHELL; i++) {
    inst.sx[i] = inst.sx[i] * keep + (inst.cx[i] + inst.slip.x) * (1 - keep)
    inst.sy[i] = inst.sy[i] * keep + (inst.cy[i] + inst.slip.y) * (1 - keep)
  }
}
//
// Reared up (`rear`) to a root over it: its laid shell bent up off what it
// lies on from its tail end on, as long as it is, the more the nearer its
// head.
//
function rearUp(inst) {
  let x = inst.sx[0]
  let y = inst.sy[0]
  for (let i = 1; i < SHELL; i++) {
    const dx = inst.sx[i] - x
    const dy = inst.sy[i] - y
    const turn = -inst.dir * inst.rear * i / (SHELL - 1)
    x = inst.sx[i]
    y = inst.sy[i]
    inst.sx[i] = inst.sx[i - 1] + dx * Math.cos(turn) - dy * Math.sin(turn)
    inst.sy[i] = inst.sy[i - 1] + dx * Math.sin(turn) + dy * Math.cos(turn)
  }
}
//
// Gnawing at the root, its head rises off its line and dips back by it
// (see NOD_PX): the front of its laid shell lifted away from the floor
// it lies on (turned by `turn`), the more the nearer its front end, its
// back arching a little with it (ARCH_PX).
//
function nod(inst, turn) {
  const phase = inst.t * inst.nodHz + inst.nodPhase
  const lift = NOD_PX * HALF * (1 - Math.cos(phase)) * inst.nodShare
  const arch = ARCH_PX * HALF * (1 - Math.cos(phase - ARCH_LAG)) * inst.nodShare
  const from = Math.floor((SHELL - 1) * (1 - NOD_SHARE))
  for (let i = 0; i < SHELL; i++) {
    const u = i > from ? (i - from) / (SHELL - 1 - from) : 0
    const up = lift * u * u + arch * Math.sin(Math.PI * i / (SHELL - 1))
    inst.sx[i] += Math.sin(turn) * up
    inst.sy[i] -= Math.cos(turn) * up
  }
}
//
// In a burrow: lying along its way where it is on the bore's floor (its
// shell DEN_LOW px lower than out on a floor), bent round the way's turn,
// walking on its legs; curled, a ball on that floor turned as far as it
// has rolled.
//
function drawInDen(inst, k, parts) {
  if (layInDen(inst)) return drawTurning(inst, k, parts)
  const upright = inst.placed && inst.curl <= 0
  upright ? drawLegs(inst, k, parts, 0, FAR_LEGS, true) : drawLooseLegs(k, parts, inst.sx, inst.sy, inst.dir, inst.curl, KICK.curled, inst.t * WAVE_HZ * TAU + inst.phase, 1, inst.left, undefined, null, 0, inst.gone)
  isWhole(inst) ? drawShell(k, parts, inst.sx, inst.sy, inst.dir, inst.curl, 1) : drawBitten(inst, k, parts)
  upright && drawLegs(inst, k, parts, FAR_LEGS, inst.legs.n, false)
}
//
// The seed of the tear at a place along it (both sides of one tear alike:
// the piece in the jaws and what is left).
//
function biteSeed(at) {
  return Math.round(at * BITE_SEED)
}
//
// How far its picture is turned by its shaking now (rad): hard as a piece
// is pulled and for SHAKE_TIME s after it has torn off, a tremble all the
// while it is being eaten.
//
function shakeOf(inst) {
  if (isWhole(inst) && inst.pull <= 0 && inst.shake <= 0) return 0
  const hard = Math.max(inst.pull, inst.shake / SHAKE_TIME)
  return Math.sin(inst.t * SHAKE_HZ * TAU) * (TREMBLE + (SHAKE - TREMBLE) * hard)
}
//
// How far it has turned over (rad; 0 on its feet, π on its back): going
// over as it is thrown, rocking and then rolling on over as it rights
// itself.
//
function spinOf(inst) {
  if (inst.state === STATE.UPSIDE) return inst.toss.time > 0 ? tossSpin(inst) : Math.PI * ease(Math.min(1, inst.t / FLIP_TIME))
  if (inst.state !== STATE.RECOVER || inst.flipFor <= 0) return 0
  const u = Math.min(1, inst.t / RIGHT_TIME)
  return u < ROCK ? Math.PI + Math.sin(u / ROCK * ROCKS * Math.PI) * ROCK_TURN * u / ROCK : Math.PI * (1 + ease((u - ROCK) / (1 - ROCK)))
}
//
// How high it is off the ground in a hop: as it is thrown over, and as
// it rolls back onto its feet.
//
function hopOf(inst) {
  if (inst.state === STATE.UPSIDE) return inst.toss.time > 0 ? tossHop(inst) : Math.sin(Math.min(1, inst.t / FLIP_TIME) * Math.PI) * FLIP_HOP
  if (inst.state !== STATE.RECOVER || inst.flipFor <= 0) return 0
  return Math.sin(Math.max(0, Math.min(1, inst.t / RIGHT_TIME) - ROCK) / (1 - ROCK) * Math.PI) * RIGHT_HOP
}
//
// Thrown up by a landing at x (see TOSS): how high, how long it flies, which way it goes over.
//
function throwUp(inst, x) {
  const { toss } = inst
  const far = Math.abs(inst.x - x)
  toss.up = TOSS.up * (1 - TOSS.less * Math.min(1, far / TOSS.far)) * (1 + (Math.random() * 2 - 1) * TOSS.vary)
  toss.time = 2 * Math.sqrt(2 * toss.up / TOSS.g)
  toss.way = Math.sign(inst.x - x) || inst.dir
  toss.vx = toss.way * TOSS.drift
  inst.vx = 0
  inst.t = -far * TOSS.lag
}
//
// On its back: carried off a little while it is in the air, over its ground; heard as it comes down; its time up, it rights itself.
//
function lieOnBack(inst, dt, eco, seen) {
  const { toss } = inst
  const floor = eco.floors[inst.floor]
  const flies = toss.time > 0 && inst.t - dt < toss.time
  if (flies && floor) {
    inst.t > 0 && stepHeld(inst, floor, inst.x + toss.vx * dt)
    seen ? feelGround(inst, floor, dt) : lieOnLine(inst, floor, dt)
    inst.t >= toss.time && (inst.thud = TOSS.g * toss.time * HALF)
  }
  slide(inst, floor, dt, seen)
  inst.t >= inst.flipFor && isWhole(inst) && setState(inst, STATE.RECOVER)
}
//
// Shoved about as it lies (see nudge): it slides on along its ground, held short of the pools and the ridge, and rocks.
//
function slide(inst, floor, dt, seen) {
  const drag = Math.exp(-SLIDE.drag * dt)
  const swing = SLIDE.hz * TAU
  inst.rockV += (-inst.rock * swing * swing - inst.rockV * SLIDE.calm) * dt
  inst.rock = Math.max(-SLIDE.most, Math.min(SLIDE.most, inst.rock + inst.rockV * dt))
  inst.slideV *= drag
  if (Math.abs(inst.slideV) < SLIDE.least || !floor) return
  stepHeld(inst, floor, inst.x + inst.slideV * dt)
  seen ? feelGround(inst, floor, dt) : lieOnLine(inst, floor, dt)
  inst.laid = false
}
function tossSpin({ t, toss }) {
  const down = t - toss.time
  if (down < 0) return Math.PI * Math.max(0, t) / toss.time
  return Math.PI + Math.sin(down * TOSS.rockHz) * TOSS.rock * Math.exp(-down * TOSS.calm)
}
function tossHop({ t, toss }) {
  const u = Math.max(0, t) / toss.time
  if (u < 1) return arcUp(u) * toss.up
  return arcUp(Math.min(1, (u - 1) / Math.sqrt(TOSS.bounce))) * toss.up * TOSS.bounce
}
//
// How far its body bends as it is thrown (rad): from the bend it stood in, its ends drawn in in the air, straight again once down.
//
function tossBend({ state, t, toss, bend }) {
  if (state !== STATE.UPSIDE || toss.time <= 0) return 0
  const u = Math.min(1, Math.max(0, t) / toss.time)
  return bend * (1 - u) + arcUp(u) * TOSS.bend
}
function arcUp(u) {
  return 4 * u * (1 - u)
}
//
// How hard its loose legs kick: on its back, righting itself, or only
// twitching as they fold away.
//
function kickOf(inst) {
  if (inst.state === STATE.UPSIDE) return KICK.back * (1 - inst.dry) ** DRY_KICK_POW * fitOf(inst)
  return inst.state === STATE.RECOVER && inst.flipFor > 0 ? KICK.righting : KICK.curled
}
//
// How much of their strength the legs of one being eaten kick with now (see LEGS_DIE): all of it while it is whole.
//
function fitOf({ struggle, t, phase }) {
  const fit = HALF + HALF * Math.sin(t * FITS_HZ * TAU + phase)
  return ease(struggle) * (struggle + (1 - struggle) * fit * fit)
}
function ease(u) {
  return u * u * (3 - 2 * u)
}
//
// Lays the shell's strip: straight — or, uncurled, bent by `bend` rad
// over the ground it walks (over 0: its ends dip) —, or bent round
// toward a ring by its curl, `share` of it (what is left of one being
// eaten: the whole strip that much shorter about its middle — or, `keep`,
// laid as the whole of it would be, from `gone` to `share` of it, what is
// left), turned by `rot` about its pivot at (cx, cy), headed `dir`.
//
function layShell(xs, ys, cx, cy, rot, curl, dir, share, bend, keep = false, gone = 0) {
  const whole = keep ? 1 : share
  const len = LEN * whole
  const arc = CURL_ARC * curl * whole + bend * (1 - curl)
  const r = Math.abs(arc) > ARC_MIN ? len / arc : 0
  const pivot = PIVOT + ((r || PIVOT) - PIVOT) * curl
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  const span = keep ? share - gone : 1
  for (let i = 0; i < SHELL; i++) {
    const at = gone + span * i / (SHELL - 1) - HALF
    const lx = (r ? r * Math.sin(arc * at) : len * at) * dir
    const ly = (r ? r * (1 - Math.cos(arc * at)) : 0) - pivot
    xs[i] = cx + lx * c - ly * s
    ys[i] = cy + lx * s + ly * c
  }
}
//
// The body along its laid strip — the shell's picture from `from` to `to`
// of its length (from its tail: what is left of one being eaten, or a
// piece torn off it), times `girth` thick at each point when given: its
// shell and its head in the hole under the shell's front (HEAD_HOLE: off the strip's
// middle line toward its belly; drawn in as it curls; while its front is
// there).
//
function drawShell(k, parts, xs, ys, dir, curl, opacity, from = 0, to = 1, girth = null, tornTail = 0, tornHead = 0, seed = 0, tint = undefined) {
  const head = headAt(parts.louseShell.h, xs, ys, dir, from, to, girth)
  to >= 1 && EcoAtlas.drawPart(k, parts.louseHead, head.x, head.y, Math.atan2(head.ty * dir, head.tx * dir), dir < 0, opacity * (1 - curl), (1 - HEAD_IN * curl) * head.girth, false, 1, tint)
  EcoAtlas.drawStrip(k, parts.louseShell, xs, ys, SHELL, dir < 0 ? -1 : 1, girth, opacity, to, null, from, tornTail, tornHead, seed, tint)
}
//
// Its head on its laid strip (HEAD_HOLE; the strip's picture `shellH` px
// tall, shown from `from` to `to` of its length, `girth` thick at each
// point when given): where it is (x, y), the way the strip runs there
// (tx, ty) and how thick it is there — one shared record, read at once.
//
function headAt(shellH, xs, ys, dir, from, to, girth) {
  const at = (HEAD_HOLE[0] - from) / (to - from) * (SHELL - 1)
  const n = Math.max(0, Math.min(SHELL - 2, Math.floor(at)))
  const tx = xs[n + 1] - xs[n]
  const ty = ys[n + 1] - ys[n]
  const len = Math.hypot(tx, ty) || 1
  HEAD.girth = girth ? girth[n] : 1
  const down = (HEAD_HOLE[1] - HALF) * shellH * HEAD.girth
  HEAD.x = xs[n] + tx * (at - n) - ty / len * dir * down
  HEAD.y = ys[n] + ty * (at - n) + tx / len * dir * down
  HEAD.tx = tx
  HEAD.ty = ty
  return HEAD
}
//
// Its legs with nothing under them (on its back, curling, held): one at
// each of LEGS along its belly, pointing away from its back, splayed at
// the ends, waving by `kick`; folded short and faded as it curls. Of one
// being eaten (its strip from `gone` to `left` of it)
// only those on what is left of it.
//
function drawLooseLegs(k, parts, xs, ys, dir, curl, kick, phase, opacity, left = 1, tint = undefined, legPose = null, settle = 0, gone = 0) {
  for (let i = 0; i < LEGS.length && LEGS[i] < left; i++) {
    if (LEGS[i] < gone) continue
    const at = (LEGS[i] - gone) / (left - gone) * (SHELL - 1)
    const n = Math.min(SHELL - 2, Math.floor(at))
    const tx = xs[n + 1] - xs[n]
    const ty = ys[n + 1] - ys[n]
    const len = Math.hypot(tx, ty) || 1
    const bx = -ty / len * dir
    const by = tx / len * dir
    const swing = Math.sin(phase + i * LEG_PHASE) * WAVE * kick
    const way = Math.atan2(by, bx) + ((LEGS[i] - HALF) * SPLAY + swing + (legPose ? legPose[i].way * settle : 0)) * dir
    const out = BELLY_OUT * (1 - curl)
    EcoAtlas.drawLooseLeg(k, parts[`louseThigh${i}`], parts[`louseShin${i}`], xs[n] + tx * (at - n) + bx * out, ys[n] + ty * (at - n) + by * out, way, (Math.cos(phase + i * LEG_PHASE) * WAVE * kick + (legPose ? legPose[i].bend * settle : 0)) * dir, dir < 0, opacity * (1 - curl), 1 - LEG_FOLD * curl, null, tint)
  }
}
//
// One step of it (see onUpdate).
//
function move(inst, dt, eco, seen) {
  inst.t += dt
  inst.clearDt = dt
  inst.shake = Math.max(0, inst.shake - dt)
  inst.maws.forEach(letGo)
  isWhole(inst) || (inst.struggle = Math.max(0, inst.struggle - dt / LEGS_DIE))
  inst.turn = Math.min(1, inst.turn + dt / TURN_TIME)
  inst.stood = eco.hero.ride === inst.id
  inst.calm = inst.stood ? 0 : inst.calm
  startleOn(inst, dt)
  inst.dying && dryOn(inst, dt)
  const ball = inst.state === STATE.CURLED || inst.state === STATE.ROLLING || (inst.den >= 0 && inst.stage === DEN.REST && !inst.gnaw && !inst.wasGnaw && !inst.leaving)
  inst.curl = Math.max(0, Math.min(1, inst.curl + (ball ? dt : -dt / UNCURL) / (CURL_TIME * inst.pace.curl)))
  inst.placed = inst.placed && !inst.coiled
  inst.errand && (inst.coiled || inst.den >= 0 || inst.climb >= 0 || inst.driven > 0) && endErrand(inst)
  if (inst.coiled) return
  if (inst.drownFor >= 0) return sink(inst, dt)
  if (inst.den >= 0) {
    burrow(inst, dt, eco)
    seen && inst.den >= 0 && (inst.stage !== DEN.REST || inst.gnaw) && inst.stage !== DEN.FALL && inst.curl <= 0 ? carry(inst, dt) : (inst.placed = false)
    return
  }
  inst.atRoot = false
  if (ball) roll(inst, dt, eco)
  else if (inst.state === STATE.UPSIDE) lieOnBack(inst, dt, eco, seen)
  else if (inst.state === STATE.RECOVER) inst.t >= (inst.flipFor > 0 ? RIGHT_TIME : OPEN_TIME * inst.pace.open) && standUp(inst)
  else if (inst.climb >= 0) climbOn(inst, dt)
  else walk(inst, dt, eco, seen)
  easeNod(inst, dt)
  const walking = inst.state === STATE.WALK || inst.state === STATE.ESCAPE
  seen && walking ? carry(inst, dt) : (inst.placed = false)
}
//
// Its nod comes on as it gets to a root and dies out as it leaves it.
// Away from the root its dips are counted on (chewN), so its first chew
// there is its head's first dip to it, not the frame it gets there.
//
function easeNod(inst, dt) {
  inst.nodShare += ((inst.atRoot ? 1 : 0) - inst.nodShare) * Math.min(1, NOD_EASE * dt)
  inst.atRoot || (inst.chewN = dipsSoFar(inst))
}
//
// How many times its head has dipped (see NOD_HZ) on its own clock.
//
function dipsSoFar(inst) {
  return Math.floor((inst.t * inst.nodHz + inst.nodPhase) / TAU)
}
//
// A startled woodlouse curls up once its own start is up (see
// STARTLE_LAG) — if it is still on its feet out on its floor then.
//
function startleOn(inst, dt) {
  if (inst.startleIn < 0) return
  inst.startleIn -= dt
  if (inst.startleIn >= 0) return
  inst.startleIn = -1
  const walking = inst.state === STATE.WALK || inst.state === STATE.ESCAPE
  walking && inst.den < 0 && !inst.coiled && curlUp(inst)
}
//
// A woodlouse's own pace (see CURL_PACE): its curling, its standing up
// and its shyness, each drawn once.
//
function paceOf() {
  return { curl: randomIn(CURL_PACE), open: randomIn(OPEN_PACE), shy: randomIn(SHY) }
}
function randomIn([from, to]) {
  return from + Math.random() * (to - from)
}
//
// How long it waits to open this time (see OPEN, SHY; `inDen`: come to rest in a burrow's chamber).
//
function openDelay(inst, inDen = false) {
  if (inDen) return (DEN_OPEN + Math.random() * DEN_OPEN_RANGE) * inst.pace.shy
  return (OPEN + (inst.errand ? 0 : Math.random() * OPEN_RANGE)) * inst.pace.shy
}
//
// An angle brought round into -π … π.
//
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}
