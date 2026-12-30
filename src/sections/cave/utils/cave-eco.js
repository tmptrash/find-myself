import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { CAVE_CFG } from '../cfg.js'
import * as Haggy from '../components/cave-haggy.js'
import * as Aphid from '../components/cave-aphid.js'
import * as Newt from '../components/cave-newt.js'
import * as Hopper from '../components/cave-hopper.js'
import * as Runner from '../components/cave-runner.js'
import * as Woodlouse from '../components/cave-woodlouse.js'
import * as Worm from '../components/cave-worm.js'
import * as Burrow from './cave-burrow.js'
import * as Blood from './cave-eco-blood.js'
import * as EcoAtlas from './cave-eco-atlas.js'
import * as Habitat from './cave-habitat.js'
import * as Layout from './cave-layout.js'
import * as Rays from './cave-eco-ray.js'
import * as Sense from './cave-eco-sense.js'
//
// The living world of the burrows under the lake hall: aphids on the
// plants, earthworms in the soil, woodlice and blind newts on the floors,
// the cave's runners (its cockroaches) and the climber over them all.
// Nothing here is staged for the hero: every animal has its own needs
// (energy, fear), knows only what its own senses reach
// (cave-eco-sense.js) and does what those two give — with the hero there
// or not. He is one more body in it: what he shakes is felt, what he
// pushes rolls, what fears him runs from him.
//
// Who eats what (CAVE_CFG.eco.diet, the worth of a meal 0 … 1): aphids
// the plants they sit on; worms the organic matter of their net's damp
// soil and the litter by their mouths; woodlice aphids within their
// reach, litter and a worm lying out; runners litter; the newts aphids, a worm lying out,
// a woodlouse on its back, a runner it catches on its floor; the climber newts, woodlice,
// runners and the hero (cave-haggy.js: it is told of them as bodies, and
// eats what its hands close on).
// Food is a few numbers, tended every TEND s: a host plant's food and a
// net's organic matter grow back slowly, litter gathers again at its
// spots (LITTER_GAP..+RANGE px apart on every floor; a bite takes
// LITTER_BITE of a spot, a spot under LITTER_SHOWN is bare; none of it is drawn: seen, the heaps
// read as little lights on the stones). A worm takes
// WORM_BITE a second of its net's organic matter.
//
// Cost. Animals think seldom and in turn (THINK: seconds between two
// thoughts, in sight and out of it, each a little off the others); only
// those in sight (SEEN_PAD px round the view) are moved every frame and
// have their legs worked out — the rest are moved on in one step when
// they next think, by the time gone since. Nothing is searched whole: a
// thought looks at the few animals it may concern, on its own floor.
// Nothing is allocated while it runs.
//
// Numbers. Each kind has its count to start with, the count it tends to
// (`low`: under it newcomers arrive every..+range s; over it, up to
// `most`, PLENTY_RATE as often) — and only while what it eats is there.
// A newcomer comes in the way its kind would: an aphid grows out of the
// green, a worm eaten up comes back in its own net from deeper soil once
// no eye is on that (renewWorms), a woodlouse or a newt wakes
// in a burrow's chamber and comes out of it. A count set by hand (the
// layers panel, setCount) is what that kind then tends to, low and most
// alike; each woodlouse and newt has its slot in what the climber is
// told of (a new one made as more are needed). The pens (Layout.LOUSE_PENS,
// Layout.NEWT_PENS) keep their own counts apart (their newcomers under
// PEN_KEY and the pen's place, NEWT_PEN_KEY): the rest of each kind are
// free and go wherever they will.
//
export const KIND = 'eco'
export const RUNNER_SHOWN = 'runner'
export const CLIMBER_SHOWN = 'climber'
export const KINDS = { GLOW_APHID: 'glowAphid', WORM: 'worm', LOUSE: 'louse', BLIND_NEWT: 'blindNewt' }
const E = CAVE_CFG.eco
const THINK = { aphid: [1.4, 3.5], worm: [0.5, 2], louse: [0.25, 1], newt: [0.15, 0.4] }
const THINK_SPREAD = 0.3
const PEN_KEY = 'pen'
const DEAD_KEPT = 2
const NEWT_PEN_KEY = 'newtPen'
const SEEN_PAD = 140
const TEND = 1
//
// The woodlice of a pen with a tunnel (Burrow's `tunnel` hole: the
// pool's): with fewer of its own about in it than
// it keeps (Layout.LOUSE_PENS — eaten, knocked off it), one comes up its
// tunnel from far off every TUNNEL_EVERY s (the pen's `every`, if it has
// one) till it has them all again.
//
const TUNNEL_EVERY = 8
//
// A pen that is always to have its woodlice (Layout.LOUSE_PENS
// `isKept`: all its `count`, or `least` of them, the rest coming up its tunnel): one eaten, poisoned, rolled off its floor or gone more than KEPT_NEAR px off the pen is made
// up for at once, out of the player's sight — in the pen (a spot looked for KEPT_TRIES times), or, all
// of it seen, KEPT_OFF px past the screen's right edge on its floor, no farther than the pen's `from`: it
// crawls to it from there. No more than KEPT_OVER over its count of them live at a time. Those rolled down
// into the depths no more than STRAYS_MOST: one of them goes, out of sight.
//
const KEPT_TRIES = 6
const KEPT_OFF = 40
const KEPT_NEAR = 120
const KEPT_OVER = 4
const STRAYS_MOST = 8
const STRAY_FLOORS = [Layout.PIT.on, Layout.DEN_FLOOR, Layout.RAMP.id]
//
// The pit under the depths' stalk-eye (Burrow's `pit` holes, its mouths):
// none lives in the depths: only the woodlice the hero rolls down there
// get into it, and they gnaw its eye's roots only while the way out is
// shut on them by the hero standing over the mouth (never by a woodlouse curled up in it alone: the
// hero came down to an eye they had gnawed dead without him) — with it open
// they hide in the pit and come out again, and
// the eye is never gnawed dead before the hero has got there. Shut in,
// every one of them in the pit wakes and crawls up its way to the mouth
// to leave; the first of them stopped there (Woodlouse.bumped), and all of
// them are told to gnaw (their `gnaw`): each turns to a place of its own at
// the eye's root (standsOf: looked for every STAND_STEP px along the pit's
// way, facing down it or up, reared up by none or some of REARS rad, with a
// root within STAND_REACH px of its mouth there — no two of these places
// within STAND_FAR px of each other on the root nor STAND_APART px along the
// way; those nearest where the way passes the root: setPitRoot, ROOT_REACH) and once the last of them has come there, or
// GATHER s after the first has, they all
// gnaw at the roots there — GNAW s with one of them come to its spot
// (Woodlouse.isAtGnawSpot: the roots at its mouth bitten away, it gnaws
// on deeper all the same); one alone gnaws them through (pit.gnawed:
// 0 … 1; onGnawed — then the eye withers). Every BITE_EVERY..+RANGE s
// (sooner the more of them gnaw; the first one come to them at its first
// dip) one of them bites a piece off the roots at its mouth (onBite: the
// eye jerks at it, and at nothing before it),
// and each of them crunches at the roots in its own time
// (Woodlouse.crunches: onGnaw, at its mouth) and chews at them at every
// dip of its head (Woodlouse.chews: onChew) — bite and crunch too as its
// head dips, at its mouth (gnawRoot). Over the last PIT_THROES s of the
// gnawing the eye is dying (isPitDying: it convulses) — from a bite in
// them on, while one of them is at the roots. The
// gnawing goes on past the roots
// gnawed through, its pain and throes over, while the eye withers — till
// the eye stands still (setPitStill), the way out opened or none of them
// left in it: what is gnawed stays gnawed.
//
const GNAW = 8
const GATHER = 18
const STAND_STEP = 6
const STAND_REACH = 6
const STAND_FAR = 20
const STAND_APART = 36
const REARS = [0, 0.7, 1.3]
const REAR_OFF = 8
const MISS_OFF = 6
const BODY_OFF = 14
const BODY_REACH = 5
const LOOSE = 40
const LOOSE_STEP = 3
//
// The dry flowers' roots (setRoots: the spots by their humps): to each
// flower, by a clock of its own (one errand for them all stood still for a
// minute and a half whenever its woodlouse could not get there),
// up to ERRAND_FIRST s in and ERRAND_EVERY..+RANGE s after the last one
// came away (they come to it now and then, not all the time), one woodlouse on their floor (a ball lying still too) is sent
// — the one nearest one of its humps, no farther than ERRAND_REACH px, that
// can walk there (Woodlouse.canReach: not past the guarding stalk-eye), its
// way not barred (a standing thorn shooter), none other lying within
// SPOT_TAKEN px of the spot; every step a hump is eaten down by counts as EATEN_FAR px
// more to walk, so the whole one is gnawed first. One at a flower, so they
// never gather there. Come to it, it gnaws ERRAND_GNAW..+RANGE s (a bite
// every ROOT_BITE..+RANGE s, each with a crunch) and goes its way again.
// Busy so, it heeds a newt only from LOUSE_SENSE_BUSY px off and only on
// the move (one standing by it for a while kept it curled up all that
// time), and no newt hunts it (LOUSE_SPURN_BUSY).
// Scared on the way, it goes on once calm; still not done
// ERRAND_SPARE s after it should have got there (at ERRAND_PACE px/s), or
// gone off the roots' floor, it gives it up, and another is sent.
//
const CORRIDOR_ID = 'passage'
const ERRAND_FIRST = 60
const ERRAND_EVERY = 50
const ERRAND_EVERY_RANGE = 70
const ERRAND_RETRY = 1.5
const ERRAND_REACH = 1200
const EATEN_FAR = 90
const ERRAND_GNAW = 7
const ERRAND_GNAW_RANGE = 3
const ERRAND_SPARE = 20
const ERRAND_PACE = 24
const SPOT_TAKEN = 30
const ROOT_BITE = 1.3
const ROOT_BITE_RANGE = 0.9
const PIT_THROES = 2
const BITE_EVERY = 0.45
const BITE_EVERY_RANGE = 0.35
const ROOT_REACH = 40
const ROOT_STEP = 2
const PLENTY_RATE = 0.3
const LITTER_GAP = 150
const LITTER_GAP_RANGE = 170
const LITTER_REACH = 26
const LITTER_BITE = 0.3
const LITTER_SHOWN = 0.12
const LITTER_UP = 1
const WORM_BITE = 0.0015
const WORM_REACH = 44
//
// Senses (px unless said): what scares an aphid still; what a worm lying
// out draws back from; how far a woodlouse knows a newt or the climber,
// and the hero only when he comes running right at it; how far it knows
// food, and how high over the floor an aphid is still within a walker's
// reach. A newt (blind): its touch and the weakest tremor it heeds; how
// much a kind of prey draws it (WANT),
// the farther the less (halved at WANT_FAR px); it bites only once its
// nose is within NOSE_TOUCH px of the prey (cave-newt.js noseOf) — of a
// woodlouse on its back within LOUSE_BITE px of the end it eats it from
// along the floor, and LOUSE_DIP px over or under it at the most (its
// head dips and lifts only so far: lying lower than its own ground — by
// a burrow's mouth, down a slope —, it is bitten from above) (its head
// end, then the torn end: it walks up to what is left of it for every
// bite). A newt
// always bites the hero (huntsHero, mayBite: hungry or sated; not while he may not
// be bitten, back from a death, nor while it eats: chewing or tearing, it heeds him not): his tread is no danger to it (a hungry
// one goes to where it felt it), and once he is on its body (any part of
// it in his box: HERO_HALF_W px either side of his middle, HERO_TALL px up
// from his feet, TOUCH_PAD px round it) or near it (HERO_NEAR), still or
// not, it turns on him as its best prey (WANT.hero); its nose on that box,
// it goes to bite (HERO_BITE_UP px over his feet is where it aims): its
// mouth opens wide, its jaws snap shut, and if it is on him still then
// (its nose, or any of it), the hero dies. Out of its burrow it opens its
// mouth as he comes within GAPE_FROM px of its nose, the nearer the wider,
// and shuts it as he goes — hunting him or not. Only a woodlouse he throws
// on its back draws it off him: any on its floor, however far, is known
// to a newt at once, and draws it hungry or not (told.easy), afraid or
// not — the hero, a stalk-eye, another newt, the climber are nothing
// to it then (told.sure), and the woodlouse lies there till it has come
// (FLIP_LIE s more every time it thinks of it: flippedNear) — it rushes at it
// (cave-newt.js RUSH) before anything else — the nearest such one, over
// any other prey, the hero (on its body, or in a pen's newt's pen) too
// (goForFlipped); a pen's newt runs out of its pen for it, along its
// floor, and back in once it is eaten — and eats it there a piece at a bite, never whole: its jaws close on an end
// of it (Woodlouse.seize; the nearer one, or the other while another newt tears at that: two at a time,
// freeEnd), and it eats it one of two ways (EAT_WAY: tearing
// at it with its head shaken, holding it down with a paw) till the piece tears off (Woodlouse.bitten) — held in its jaws and chewed; each
// worth its share of the woodlouse's energy. A ball lying in a newt's way
// (slower than BALL_STILL px/s) is a stone to it: it pushes none (asked for by
// flatline: before, it pushed them on with its nose and went over one in a
// few), it goes over every one — those under its body or within STONE_AHEAD
// px of either end of it are told to it each frame (layStones: Newt.addStone,
// the ball taken where it is drawn, Woodlouse.pictureOf) and held still
// meanwhile; each grows into a stone over STONE_IN s from the frame it is
// first one (a walker curled up at its side, a ball stopped against it would
// throw its body up at once; one it comes up to is whole before its nose is
// there). A newt's body, lying or standing, is in the
// way of the balls that roll (as thick as it is drawn, round its body: ballsOffNewts): one rolling into
// it stops against it, none rolls through it. A woodlouse lying
// in a newt's burrow (a ball rolled in, or one that walked in) is left
// be: a newt eats only out in the cave. Nothing else gives a newt energy.
// A newt knows of another newt on its floor within RIVAL_FEEL px of it
// and may go for it (cave-newt.js): once its mouth
// is within FIGHT_REACH px of the other's body it bites, FIGHT_BLOOD drops
// of blood fly, and the two run apart.
// The hero standing over a burrow's mouth closes it (BLOCK_PAD px past
// the mouth either side): no newt goes in or comes out there, a woodlouse
// curls up before it.
//
const APHID_SCARE = 38
const WORM_CROWD = 52
const LOUSE_SENSE = 125
const LOUSE_SENSE_BUSY = 50
const LOUSE_SENSE_UP = 70
const LOUSE_BEAST = 160
const LOUSE_TRAMPLE = 48
//
// How far under a water's surface a woodlouse is still taken to be in it.
//
const DROWN_DEEP = 200
const LOUSE_TRAMPLE_SPEED = 60
const LOUSE_FOOD = 420
const FLIP_LIE = 2
//
// A woodlouse walking out in the cave within LOUSE_SEEN px of a newt on
// its floor is prey to it too: it runs at it — and the woodlouse, felt
// coming (LOUSE_SENSE), curls into its ball; a ball is no prey, nor is it
// for LOUSE_SPURN s after it opens again (`spurned`): the newt has lost
// its interest in it. Nor is one on its errand to a flower's root (see
// ERRAND_FIRST), and for LOUSE_SPURN_BUSY s after it: hunted there too, it
// was a ball most of the time and got to the root too seldom to be seen at
// it.
//
const LOUSE_SEEN = 400
const LOUSE_SPURN = 12
const LOUSE_SPURN_BUSY = 30
const BALL_STILL = 20
const STONE_AHEAD = 100
const STONE_IN = 0.3
const REACH_UP = 26
const TOUCH = 34
const NOSE_TOUCH = 8
//
// A newt biting the hero comes at him from where its neck is
// (NECK_AT of the way from its tail to its head): its nose, snapped into
// him, may lie past his middle.
//
const NECK_AT = 0.75
const LOUSE_BITE = 9
const LOUSE_DIP = 24
const FEEL = 0.08
const FEEL_BEAST = 0.2
//
// A worm lying out (Worm.isOut: set off for as its head came up, it was
// frightened back down before the newt got there) on a newt's floor within
// WORM_HEAR px of it is prey to it, hungry or not, as a woodlouse on its back is (told.easy: it rushes at
// it — wormFor), once nothing lies on its back and the hero is not by it;
// each worm to one newt, the one that went for it first. It seizes the
// worm's front end (Worm.seize) and tears it off a piece at a bite
// (WORM_PIECE of it each, the last one all the rest), pulling TEAR s at
// each, WORM_BLOOD drops of blood thrown as it comes off.
// A woodlouse eats of one too, slowly: a worm lying out with no newt after
// it is an errand (as a flower's root: ERRAND_FIRST) to the nearest one that
// can walk there within WORM_SCENT px — come to its front end, it holds it
// there and nibbles it shorter, NIBBLE of it every NIBBLE_EVERY s
// (NIBBLE_BLOOD drops each), till it is gone or a newt comes for it.
//
const WORM_HEAR = 900
const WORM_PIECE = 0.27
const WORM_BLOOD = 6
const WORM_SCENT = 420
const NIBBLE = 0.08
const NIBBLE_EVERY = 1.1
const NIBBLE_BLOOD = 2
const NIBBLE_REACH = 26
const WANT = { louse: 5, worm: 2, aphid: 1, runner: 2.5, hopper: 4, hero: 6 }
const WANT_FAR = 240
const HERO_HALF_W = 13
const HERO_TALL = 62
const HERO_BITE_UP = 10
const GAPE_FROM = 90
const TOUCH_PAD = 3
const TOUCH_EVERY = 3
const RIVAL_FEEL = 90
//
// Newts that go for the same woodlouse on its back, their heads within
// `near` px of each other, hiss at one another over it: the first time within
// `first` s, then every `every`..+`range` s, answered in `answer` s; only one of
// them tears at it at a time, the others stand by, facing it, till it chews.
//
const QUARREL = { near: 130, first: 0.5, every: 1.3, range: 1.4, answer: 0.45 }
const FIGHT_REACH = 14
const FIGHT_BLOOD = 7
//
// The hero within HERO_NEAR px of a newt out of a pen (its feet from its
// head): it knows of him, still or not (heroNear).
//
const HERO_NEAR = 110
//
// The newts' pen's newt hears the hero running or jumping by its pen
// (a step or a landing of his on its floor within the pen's `hear` px of the
// pen's ends, or in it): for PEN_ALARM s after that it is called as by
// him stepping into its pen — out of its burrow and at him, as far as its
// pen lets it (cave-newt.js keepWithin).
//
const PEN_ALARM = 3
const BLOCK_PAD = 12
const PREY = { APHID: 'aphid', WORM: 'worm', LOUSE: 'louse', RUNNER: 'runner', HOPPER: 'hopper', SPOT: 'spot', HERO: 'hero' }
//
// A runner a newt may catch: about on a top of the newt's own floor (the
// way down under its feet within RUNNER_ON_TOP of straight down, the
// floor within RUNNER_FLOOR px of its middle), not in a leap; the newt's
// nose within RUNNER_BITE px of its middle is on it — checked every frame
// while the newt chases it (it is quick). Held in the newt's jaws it is
// drawn by its front (RUNNER_HELD of its size), its head in the mouth,
// bitten shorter with every chew, kicking the less the more is eaten; the
// bite and every chew are heard (onCrunch: CHEW_CRUNCH as hard as the bite).
//
const RUNNER_ON_TOP = 0.7
const RUNNER_FLOOR = 30
const RUNNER_BITE = 12
const RUNNER_HELD = 0.9
//
// A piece torn off a woodlouse shrinks in the jaws as it is chewed, to
// PIECE_LEAST of its size at the last chew.
//
const PIECE_LEAST = 0.35
const TEAR = 0.45
//
// A newt eats a woodlouse in one of two ways, by turns (EAT): SHAKE —
// it throws its head up and down with it, one end of it in the jaws and its
// other end going `tail` of the way after it, till a piece comes off; PIN (with no other newt at it)
// — it drags it under itself, its middle `near` px ahead of its shoulder,
// in the first `haul` of the pull, sets a foot on it `on` of its length in
// from the end it holds (`up` px over its middle line) and tears that end up.
// `time`: s it takes. What the jaws hold is
// MAW_DEEP px inside the mouth, taken there over the first MAW_TAKE of it.
// Both go as a real bite does (BITE, shares of the time): the
// jaws gape and the head is thrust `lunge` into the prey till `gape`, snap
// shut at `shut` (a crunch `crunch` hard, `drops` of sap), then hold it
// `hold` open as it tears in `tugs` jerks, each harder than the last (up in
// the first `quick` of it, slipping back by `slip`; the last one never lets
// go; `hard`: how far the head goes back at the most), sap at each one, till the
// piece gives and the head flies back (Newt.recoil).
//
const BITE = { gape: 0.1, shut: 0.15, lunge: 0.7, crunch: 0.7, drops: 2, hold: 0.3, tugs: 3, quick: 0.4, slip: 0.4, hard: 1.5 }
const MAW_DEEP = 7
const MAW_TAKE = 0.15
const EAT_WAY = { SHAKE: 'shake', PIN: 'pin' }
//
// The woodlouse is shoved about as it is eaten (Woodlouse.nudge, px/s): by the snout thrust into it (`thrust`), by each
// jerk of the jaws the other way (`jerk`, times how hard), by one chewing at it (`chew`), and by a
// snout that runs into it, `snout` px/s of push a second (one chewing, waiting for its turn or on its way to it, its nose
// `into` px and more past the end, none deeper than LOUSE_DIP over it). Its end more than `loose` px off the mouth that
// holds it, it is drawn after it (`draw` of the way a second); more than `slip` px, it slips out of the jaws.
//
const SHOVE = { thrust: 45, jerk: 80, chew: 26, snout: 260, into: 12, loose: 12, draw: 5, slip: 52, by: 150 }
const EAT = {
  [EAT_WAY.SHAKE]: { time: 1.35, tail: 0.25 },
  [EAT_WAY.PIN]: { time: 1.35, near: 54, haul: 0.35, on: 0.15, up: 4, tail: 0 }
}
//
// How each kind of prey is torn at (tearOn): whether it is still there to
// be, its being pulled at, the piece coming off.
//
const TEARS = {
  [PREY.LOUSE]: { isHeld: isLouseHeld, tug: Woodlouse.tug, tearOff: biteLouse },
  [PREY.HOPPER]: { isHeld: isHopperHeld, tug: Hopper.tug, tearOff: tearOffHopper },
  [PREY.WORM]: { isHeld: isWormHeld, tug: Worm.tug, tearOff: tearOffWorm }
}
const CHEW_CRUNCH = 0.5
const DEG = 180 / Math.PI
//
// A grasshopper is prey to a hungry newt (WANT.hopper) as a woodlouse on
// its back is — dead and lying (a fang's kill) within HOPPER_HEAR px of it
// on its floor (the floor's top within HOPPER_FLOOR px of its middle), or
// one alive and still on the soil within HOPPER_STALK px: it comes up to
// one and, its nose on its bite spot, pounces — it is caught HOPPER_CATCH
// of the time (it dies in the jaws and is eaten as a dead one is), else it
// bolts (Hopper.startle). Eaten like a woodlouse: its jaws close, it pulls
// for TEAR s till a piece tears off (Hopper.bitten: three of them, each
// worth HOPPER_PIECE of the grasshopper's energy), the piece chewed in the
// jaws like a woodlouse's (HOPPER_BITS: what flies off it), HOPPER_BLOOD
// drops of blood thrown where it tears (LOUSE_BLOOD off a woodlouse,
// RUNNER_BLOOD off a runner) — none off one dried FRESH of the way.
//
const HOPPER_HEAR = 500
const HOPPER_STALK = 220
const HOPPER_FLOOR = 40
const HOPPER_CATCH = 0.45
const HOPPER_PIECE = 1 / 3
const HOPPER_BLOOD = 3
const FRESH = 0.5
const HOPPER_BITES = 3
const LOUSE_BLOOD = 2
const RUNNER_BLOOD = 3
const HOPPER_BITS = ['hopperBit0', 'hopperBit1', 'hopperBit2', 'hopperBit3']
//
// A grasshopper stirring (walking, squatting for a spring, in the air — over
// the newt's floor by FLINCH_FLOOR px at the most) within FLINCH_R px of its
// nose makes it jerk at it
// (Newt.flinch: FLINCH_CHANCE of the times it is asked, as it thinks — in
// sight only): and if the grasshopper is within FLINCH_CATCH_X px along
// the floor of its nose and FLINCH_CATCH_Y px up or down when its strike
// is out, it is caught FLINCH_CATCH of the time — all of it into the
// jaws at once (HOPPER_BITES bites, as a dead one's three pieces torn
// off in a row), chewed and gone, the newt fed its whole worth — else it
// bolts (Hopper.startle).
//
const FLINCH_R = 150
const FLINCH_FLOOR = 120
const FLINCH_CHANCE = 0.6
const FLINCH_CATCH_X = 56
const FLINCH_CATCH_Y = 60
const FLINCH_CATCH = 0.4
//
// What a newt holds in its mouth to chew once it has bitten its prey: the
// prey's picture (a part, drawn `scale` big) and the bits it tears off
// it (`bit`, `bitScale` big) — an aphid's legs, a worm's or a woodlouse's
// pieces.
//
const MOUTHFUL = {
  [PREY.APHID]: { body: 'glowAphidBody', bit: 'glowAphidShin0', scale: 1, bitScale: 1 },
  [PREY.WORM]: { body: null, bit: 'wormBody', scale: 1, bitScale: 0.1 },
  [PREY.LOUSE]: { body: null, bit: 'louseThigh0', scale: 1, bitScale: 1 },
  [PREY.RUNNER]: { body: null, bit: 'louseThigh0', scale: 1, bitScale: 1 }
}
//
// The hero in it: a landing after HARD_AIR s in the air is a hard one —
// it throws the woodlice within FLIP_R px of it on their backs; any
// landing makes those farther off, within CURL_R px, curl up; how
// strongly his landings (LAND, more by LAND_AIR per second in the air up
// to 1) and his footfalls (STEP) shake the ground; the climber's hand
// taking a hold (GRIP) is felt on the floor within GRIP_REACH px of it.
//
const HARD_AIR = 0.45
const FLIP_R = 62
const CURL_R = 230
const LAND = 0.6
const LAND_AIR = 0.6
const STEP = 0.3
const GRIP = 0.5
const GRIP_REACH = 34
//
// The runners as part of it: every ROACH_EVERY s one of them (in turn)
// grows ROACH_HUNGER hungrier; over ROACH_HUNGRY it is sent to the nearest
// litter within ROACH_REACH px of it on its own run, and eats what it
// stands by.
//
const ROACH_EVERY = 1.5
const ROACH_HUNGER = 0.12
const ROACH_HUNGRY = 0.6
const ROACH_REACH = 520
//
// What the climber is told of: every woodlouse and newt out in the cave
// as a body (its radius), each in a slot of its own; in its hand a
// woodlouse flexes and kicks and a newt squirms (each drawn by its own
// module into HELD_SPINE points; a woodlouse HELD_IN px on from the grip
// toward the fingers' tips, so its front lies between the jaws; a
// small thing, it is pushed in only LOUSE_PUSH.deep px for a bite and
// drawn LOUSE_PUSH.back px back to chew) — with
// all its strength until the first bite, then less and less, still
// within a few STILL_IN s. The climber takes BITES of a kind to eat one,
// an even share of it gone with every bite, and the piece a bite took
// shrinks by CHEWED as it is chewed. A newt is eaten from its head end,
// its length reckoned with: gripped by its middle (NEWT_GRIP of its
// length from its head), its head end pushed NEWT_PUSH.deep px between
// the jaws — no deeper than its mouth is, so its bleeding end is always
// where the jaws close, never past them — it is bitten shorter there and
// shorter (Haggy.aheadOf: what is left ahead of the grip shrinks by the
// newt's whole LENGTH share of each bite, never under HELD_LEAST px), its
// end drawn NEWT_PUSH.back px back out of the mouth to chew — its tail
// whole in the hand till then, then the hand moves its grip back along it.
//
const BODY_R = { louse: 12, newt: 17 }
const NEWT_GRIP = 0.5
const NEWT_PUSH = { deep: 16, back: 6 }
const HELD_AHEAD = { louse: 12, newt: Newt.LENGTH * NEWT_GRIP }
const HELD_SPINE = 54
const BITES = { louse: 3, newt: 6 }
const LOUSE_PUSH = { deep: 3, back: 4 }
const HELD_LEAST = 8
const HELD_IN = 10
const STILL_IN = 1.6
//
// A newt let go in the air falls from the pose it was last drawn in, if
// that was within HELD_FRESH s (else — out of sight — hanging level at the
// hand, its body's points HELD_STEP px apart).
//
const HELD_FRESH = 0.25
const HELD_STEP = Newt.LENGTH / (HELD_SPINE - 1)
const CHEWED = 0.5
//
// A newt in the climber's hand bleeds: a bite throws BITE_BLOOD drops out
// of its jaws, and from the first bite on the wound drips (a drop every
// DRIP_EVERY s) for BLEED s — while the hand is seen to hold it (its
// wound was drawn within WOUND_SEEN s).
//
const BITE_BLOOD = 12
//
// A fang gone into an animal (wound): WOUND_BLOOD drops fly, then it drips
// from there, the first drop WOUND_DRIP s after, each next one WOUND_SLOWER
// times later than the last, WOUND_DRIPS of them — the wound clots.
//
const WOUND_BLOOD = 5
const WOUND_DRIP = 0.35
const WOUND_SLOWER = 1.35
const WOUND_DRIPS = 7
const DRIP_EVERY = 0.2
const BLEED = 6
const WOUND_SEEN = 0.25
//
// Two balls lie BALL_GAP apart middle to middle at the nearest; knocking
// into each other faster than BALL_BOUNCE_FROM px/s they give back
// BALL_BOUNCE of their speed toward each other, slower none (partBalls).
//
const BALL_GAP = Woodlouse.BALL_R * 2
const BALL_BOUNCE = 0.15
const BALL_BOUNCE_FROM = 60
//
// Two balls lying in each other part — each ball PART_SPEED px/s at the
// most from all that shove it in a frame —, never at a jump: woodlice startled where they walked through one another
// curled up in one spot, and the moment they were balls each was put a
// whole ball's width off the next in one frame (up a slope: as far up
// too) — a crowd of them before the hero leapt about. A row the hero
// pushes needs less than that (his own pace). One still curling takes up
// as much of a ball's width as it has curled (Woodlouse.girth): they make
// room for each other as they curl. The row keeps its order from frame
// to frame (keepRow): two balls lying in each other stay the one left of
// the other as they were — put in order by their middles anew every
// frame, two that lay nearly in one spot changed places at the least
// step, each parted the other way than the frame before, and the pile
// shook.
//
const PART_SPEED = 420
const LIE_SPAN = 40
const BALL_PASSES = 4
const PART_PASSES = 2
const LEAN_SLACK = 4
const TIE = 0.05
const HALF = 0.5
//
// How far off its place a woodlouse waiting for the hero paces (postIn).
//
const POST_HALF = 5

/**
 * Creates the burrows' living world: its food, its animals at their
 * starting counts.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<Object>} cfg.runners - The cave's runners (they feed on its litter)
 * @param {Array<Object>} [cfg.hoppers] - The cave's grasshoppers (a hungry newt eats one it finds dead or catches: the level's own list)
 * @param {{x1: number, y1: number, x2: number, y2: number}|null} [cfg.stakes] - The box the stakes stand in (Stakes.span): the woodlice reaching into it are drawn by onDrawAmongStakes, not onDraw
 * @param {(x: number, y: number) => void} [cfg.onFight] - A newt has bitten another one there
 * @param {(x: number, y: number) => void} [cfg.onHiss] - A newt facing another off has hissed there
 * @param {(x: number, y: number, fromX: number) => void} [cfg.onBiteHero] - A newt has bitten the hero there (he dies), coming at him from fromX (its neck's world X)
 * @param {(x: number, y: number, strength: number, shell?: boolean) => void} [cfg.onCrunch] - A newt's jaws crunch what they caught there (1: the bite, the piece torn off; less: a chew; `shell`: it is a woodlouse or a runner)
 * @param {(x: number, y: number, speed: number) => void} [cfg.onThud] - A woodlouse in sight (and shown) falling has hit the ground there at `speed` px/s
 * @param {(x: number, y: number, speed: number) => void} [cfg.onStep] - A foot of a newt in sight (and shown) has come down there, the newt going at `speed` px/s (as often as it is heard: Newt.heardStep)
 * @param {Object|null} [cfg.kept] - Its animals' places as keep gave them: they start there (else as the world first fills)
 * @param {boolean} [cfg.wayOpen=false] - The way past the guarding stalk-eye is open already (see openWay)
 * @param {boolean} [cfg.pitGnawed=false] - The roots in the pit are gnawed through already (see GNAW)
 * @param {() => void} [cfg.onGnawed] - The woodlice in the pit have gnawed its stalk-eye's roots through
 * @param {(x: number, y: number) => void} [cfg.onBite] - A woodlouse in the pit has bitten a piece off the roots at its mouth (x, y)
 * @param {(x: number, y: number) => void} [cfg.onGnaw] - A woodlouse in the pit crunches at the roots, at its mouth (x, y)
 * @param {(x: number, y: number) => void} [cfg.onChew] - A woodlouse in the pit chews at the roots, at its mouth (x, y)
 * @param {(spot: Object, x: number, y: number) => void} [cfg.onRootBite] - A woodlouse bites a piece off a flower's root at its mouth (see setRoots; its crunches and chews are heard by onGnaw, onChew)
 * @param {(spot: Object) => void} [cfg.onRootChew] - A woodlouse chews at a flower's root
 * @returns {Object} The world
 */
export function create(cfg) {
  const burrows = Burrow.get()
  const floors = Habitat.get()
  burrows.holes.forEach(freeHole)
  const inst = {
    k: cfg.k,
    parts: EcoAtlas.bake(cfg.k),
    time: 0,
    floors,
    holes: burrows.holes,
    nets: burrows.nets,
    organic: new Float32Array(burrows.nets.length).fill(1),
    hosts: Aphid.createHosts(),
    litter: [],
    tremors: Sense.create(),
    ground: Rays.create(cfg.k),
    aphids: [],
    worms: [],
    wormsLost: [],
    lice: [],
    newts: [],
    runners: cfg.runners,
    hoppers: cfg.hoppers ?? [],
    stakes: cfg.stakes ?? null,
    roachHunger: [],
    roachAt: 0,
    roachIn: ROACH_EVERY,
    hero: { live: false, x: 0, y: 0, feet: 0, vx: 0, grounded: false, floor: -1, ride: null, prey: false, carried: false },
    beast: { live: false, x: 0, y: 0 },
    view: { left: 0, top: 0, right: 0, bottom: 0 },
    bodyPoint: { x: 0, y: 0, r: 0 },
    ballMiddle: { x: 0, y: 0 },
    told: { threat: false, threatX: 0, threatD: 0, foodX: NaN, danger: false, dangerX: 0, rival: null, prey: null, preyKind: null, easy: false, sure: false, waits: false, preyX: 0, preyY: 0, touch: false, contact: false, quiet: false, want: 0, call: false, callX: 0, flipX: NaN },
    felt: { x: 0, y: 0, power: 0, src: 0 },
    spot: { x: 0, y: 0 },
    biteAt: { x: 0, y: 0 },
    tendIn: TEND,
    tunnels: [],
    penAlarms: Layout.NEWT_PENS.map(() => -Infinity),
    cameTo: new Set(),
    spurned: new WeakMap(),
    pit: { holes: burrows.holes.flatMap((hole, i) => (hole.pit ? [i] : [])), gnawed: cfg.pitGnawed ? 1 : 0, still: Boolean(cfg.pitGnawed), gnawing: false, biting: false, dying: false, ready: false, cleared: Boolean(cfg.pitGnawed), waited: 0, crew: [], touches: null, nearest: null, biteIn: 0, mouth: { x: 0, y: 0 } },
    onGnawed: cfg.onGnawed ?? null,
    onBite: cfg.onBite ?? null,
    onGnaw: cfg.onGnaw ?? null,
    onChew: cfg.onChew ?? null,
    onRootBite: cfg.onRootBite ?? null,
    onRootChew: cfg.onRootChew ?? null,
    roots: { jobs: [], barred: null, eaten: null, mouth: { x: 0, y: 0 } },
    way: { open: Boolean(cfg.wayOpen) },
    gate: null,
    arrive: { glowAphid: 0, louse: 0, blindNewt: 0, ...Object.fromEntries(Layout.NEWT_PENS.map((pen, i) => [NEWT_PEN_KEY + i, 0])), ...Object.fromEntries(Layout.LOUSE_PENS.map((pen, i) => [PEN_KEY + i, 0])) },
    pops: { ...E.population },
    shown: { glowAphid: true, worm: true, louse: true, blindNewt: true, runner: true, climber: true, ray: E.showGround },
    beings: [],
    ballRow: [],
    ballPairs: [],
    lines: [],
    stripe: { glow: getRGB(cfg.k, E.colors.newtStripe), core: getRGB(cfg.k, E.colors.newtStripeCore), batch: PolyBatch.create() },
    held: { xs: new Float32Array(HELD_SPINE), ys: new Float32Array(HELD_SPINE), girth: new Float32Array(HELD_SPINE).fill(1), woundX: 0, woundY: 0, wound: { pts: [], pool: [], idx: [], teeth: [], share: -1, rim: getRGB(cfg.k, E.colors.bloodDark), core: getRGB(cfg.k, E.colors.flesh) } },
    blood: Blood.create(cfg.k),
    wounds: [],
    onFight: cfg.onFight ?? null,
    onHiss: cfg.onHiss ?? null,
    onStep: cfg.onStep ?? null,
    onBiteHero: cfg.onBiteHero ?? null,
    biter: null,
    onThud: cfg.onThud ?? null,
    onCrunch: cfg.onCrunch ?? null,
    lastEatWay: null,
    maw: { x: 0, y: 0 }
  }
  inst.tunnels = inst.holes.flatMap((hole, i) => (hole.tunnel && hole.kind === Burrow.HOLE_KIND.LOUSE ? [{ den: i, wait: TUNNEL_EVERY }] : []))
  layLitter(inst)
  addSlots(inst)
  reservePenBurrow(inst)
  cfg.kept ? settleKept(inst, cfg.kept) : settle(inst)
  fillPens(inst)
  return inst
}

/**
 * Where its animals are, to be kept (create puts them back there): each
 * aphid's host and its point on it, each worm's net and the chamber or
 * fork nearest it, each woodlouse's and newt's floor, place along it and
 * way, and the burrow it lies in (-1: out).
 * @param {Object} inst - The world
 * @returns {Object}
 */
export function keep(inst) {
  return {
    aphids: inst.aphids.filter(aphid => aphid.live).map(aphid => ({ host: aphid.host, at: aphid.at })),
    worms: inst.worms.filter(worm => worm.live).map(worm => ({ net: worm.index, at: wormPoint(worm) })),
    lice: inst.lice.filter(louse => louse.live && !Woodlouse.isDoomed(louse)).map(louse => ({ floor: louse.floor, x: Math.round(louse.x), dir: louse.dir, den: louse.den, pen: Layout.LOUSE_PENS.indexOf(louse.pen) })),
    newts: inst.newts.filter(newt => newt.live).map(newt => ({ floor: newt.floor, x: Math.round(newt.x), dir: newt.dir, den: newt.den, pen: Layout.NEWT_PENS.indexOf(newt.pen) }))
  }
}

/**
 * Runs the world on by one frame: its food, every animal's thoughts when
 * they are due, the moves of those in sight (the rest are moved when
 * they next think), the newcomers.
 * @param {Object} inst - The world
 * @param {number} dt - Frame time (s)
 * @param {Object} now - What is not its own: the hero (now.hero: null while he is gone; else x, y of his middle, feet, vx, grounded, the id of what he stands on, whether the flies carry him), the climber's head (now.beast: null or x, y), the world rect in sight (now.view)
 */
export function onUpdate(inst, dt, now) {
  inst.time += dt
  take(inst, now)
  markBurrows(inst)
  gnawPit(inst, dt)
  tend(inst, dt)
  inst.hero.floor >= 0 && comeTo(inst)
  for (let i = 0; i < inst.aphids.length; i++) runAphid(inst, inst.aphids[i], dt)
  for (let i = 0; i < inst.worms.length; i++) runWorm(inst, inst.worms[i], dt)
  for (let i = 0; i < inst.lice.length; i++) runLouse(inst, inst.lice[i], dt)
  for (let i = 0; i < inst.roots.jobs.length; i++) gnawFlower(inst, inst.roots.jobs[i], dt)
  for (let i = 0; i < inst.worms.length; i++) nibbleWorm(inst, inst.worms[i], dt)
  for (let i = 0; i < inst.newts.length; i++) runNewt(inst, inst.newts[i], dt)
  for (let i = 0; i < inst.newts.length; i++) settleFight(inst, inst.newts[i])
  partBalls(inst, dt)
  ballsOffNewts(inst, dt)
  for (let i = 0; i < inst.lice.length; i++) holdLouse(inst, inst.lice[i])
  bleedHeld(inst)
  bleedWounds(inst, dt)
  Blood.onUpdate(inst.blood, dt)
  feedRunners(inst, dt)
  clear(inst.aphids)
  clear(inst.worms)
  clear(inst.lice)
  clear(inst.newts)
  tellBeings(inst)
}

/**
 * Draws what of the world is in sight (all from one atlas) behind the
 * hero: the worms, the woodlice, the aphids (the newts are
 * drawn in front of him: onDrawNewts; the woodlice among the stakes
 * behind the stakes: onDrawAmongStakes) — over the woodlice the paw a
 * newt holds one down with.
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  if (!inst.parts) return
  const k = inst.k
  const shown = inst.shown
  for (let i = 0; i < inst.worms.length && shown.worm; i++) Worm.onDraw(inst.worms[i], k, inst.parts, view)
  for (let i = 0; i < inst.lice.length && shown.louse; i++) inst.lice[i].coiled || isAmongStakes(inst, inst.lice[i]) || drawStirring(inst, inst.lice[i], view)
  for (let i = 0; i < inst.newts.length && shown.blindNewt && shown.louse; i++) Newt.drawPaw(inst.newts[i], k, inst.parts)
  for (let i = 0; i < inst.aphids.length && shown.glowAphid; i++) Aphid.onDraw(inst.aphids[i], k, inst.parts, view, inst.time)
}

/**
 * Draws one woodlouse once more, as it winks (halo.js).
 * @param {Object} inst - The world
 * @param {Object} louse - Woodlouse
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function drawLouse(inst, louse, view) {
  inst.parts && Woodlouse.onDraw(louse, inst.k, inst.parts, view)
}

/**
 * Draws the woodlice among the stakes (any of them in the box they stand
 * in: stakesDepth; the level lays them behind the stakes).
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawAmongStakes(inst, view) {
  if (!inst.parts || !inst.shown.louse) return
  for (let i = 0; i < inst.lice.length; i++) isAmongStakes(inst, inst.lice[i]) && Woodlouse.onDraw(inst.lice[i], inst.k, inst.parts, view)
}

/**
 * How far a woodlouse reaches in among the stakes — into the box they
 * stand in (cfg.stakes), px; under 0 out of it (how far it is from
 * reaching it), -Infinity for one a stalk-eye holds or with no stakes.
 * @param {Object} inst - The world
 * @param {Object} louse - Woodlouse
 * @returns {number}
 */
export function stakesDepth(inst, louse) {
  return inst.stakes && !louse.coiled ? Woodlouse.depthIn(louse, inst.stakes) : -Infinity
}

/**
 * Draws the surface its walkers' rays land on, across the level, when it
 * is to be shown (the layers panel's red line, over everything).
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawRay(inst, view) {
  inst.shown.ray && Rays.onDraw(inst.ground, view)
}

/**
 * Draws the newts in sight — behind the hero and the plants (the level
 * lays them so) — but the one biting him (onDrawBiter): each newt, its
 * stripe, the runners and the woodlice's pieces in their jaws. Called
 * twice: once for those out in the open (the level lays them behind the
 * soil, so what dips under the ground line is hidden) and once for those
 * in a burrow (over the soil, in whose picture the bore is painted).
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 * @param {boolean} burrowed - Draw the newts in a burrow (else those out in the open)
 */
export function onDrawNewts(inst, view, burrowed) {
  if (!inst.parts) return
  for (let i = 0; i < inst.newts.length && inst.shown.blindNewt; i++) inst.newts[i] === inst.biter || Newt.isInBore(inst.newts[i]) !== burrowed || drawNewt(inst, inst.newts[i], view)
  drawHeldPrey(inst, burrowed)
}

/**
 * Draws the newt that has bitten the hero — in front of him, so it is
 * seen at it — till forgetBiter.
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawBiter(inst, view) {
  inst.parts && inst.biter && inst.shown.blindNewt && drawNewt(inst, inst.biter, view)
}

/**
 * The bite on the hero is over: the newt that bit him is drawn with the
 * rest again.
 * @param {Object} inst - The world
 */
export function forgetBiter(inst) {
  inst.biter = null
}

/**
 * Draws the woodlice a stalk-eye holds (the level lays them between its
 * coil's far half and its near half).
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawCoiled(inst, view) {
  if (!inst.parts || !inst.shown.louse) return
  for (let i = 0; i < inst.lice.length; i++) inst.lice[i].coiled && Woodlouse.onDraw(inst.lice[i], inst.k, inst.parts, view)
}

/**
 * Draws the blood spilt in the world (over the climber: it comes out
 * between its jaws).
 * @param {Object} inst - The world
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawBlood(inst, view) {
  Blood.onDraw(inst.blood, inst.k, inst.parts, view, inst.shown.climber)
}

/**
 * The guarding stalk-eye is blind: the way past it is open (the newts and
 * the woodlice go by it from then on).
 * @param {Object} inst - The world
 */
export function openWay(inst) {
  inst.way.open = true
}

/**
 * The woodlice that have gone under in a water too deep for them begin to drown (Woodlouse.drown).
 * @param {Object} inst - The world
 * @param {{x1: number, x2: number, level: number}} water - Its span and its surface
 * @param {(x: number, y: number) => void} onFall - One goes under at x, y
 */
export function drownLice(inst, water, onFall) {
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (!Woodlouse.isAbout(louse) || Woodlouse.isDrowning(louse) || louse.coiled || louse.x < water.x1 || louse.x > water.x2 || louse.y < water.level || louse.y > water.level + DROWN_DEEP) continue
    Woodlouse.drown(louse)
    onFall(louse.x, water.level)
  }
}

/**
 * Something stands across a floor, that no ball rolls by from the left (null: nothing any more).
 * @param {Object} inst - The world
 * @param {{on: string, x: number}|null} gate - The floor's id and where on it
 */
export function setGate(inst, gate) {
  inst.gate = gate
}

/**
 * Whether the red pool in the depths is harmless now (the pit's stalk-eye
 * dead, its water cleared): woodlice roll and walk into it as into any
 * water, those kept to one bank of it free again.
 * @param {Object} inst - The world
 * @param {boolean} safe - It harms nothing
 */
export function setPoolSafe(inst, safe) {
  const pool = Layout.GLOW_POOL
  inst.floors[Habitat.floorOf(pool.on)].glowSafe = safe
  safe && inst.lice.forEach(louse => (louse.pen === pool.keep || louse.pen === pool.keepL) && (louse.pen = null))
}

/**
 * Where the pit's stalk-eye's root runs (its point nearest the pit's
 * chamber): on each way into the pit the spot nearest it, where the
 * woodlice in it gnaw it (see ROOT_REACH).
 * @param {Object} inst - The world
 * @param {{x: number, y: number}} root - World point of the root
 */
export function setPitRoot(inst, root) {
  const at = { x: 0, y: 0 }
  inst.pit.holes.forEach(i => {
    const den = inst.holes[i].den
    let best = Infinity
    let bestS = den.len
    for (let s = 0; s <= den.len; s += ROOT_STEP) {
      Burrow.pointOn(den, s, at)
      const d = Math.hypot(at.x - root.x, at.y - root.y)
      if (d >= best) continue
      best = d
      bestS = s
    }
    inst.holes[i].gnawS = best <= ROOT_REACH ? bestS : null
  })
}

/**
 * The dry flowers' roots the woodlice go to gnaw (see ERRAND_FIRST).
 * @param {Object} inst - The world
 * @param {Array<{on: string, x: number, dir: number, flower: number, side: number}>} spots - Where one stands to gnaw (`on`: the floor's id) and the way it faces there
 * @param {(on: string, x1: number, x2: number) => boolean} barred - Whether the way along a floor from x1 to x2 is barred to them
 * @param {(spot: Object) => number} eaten - How many steps the hump at a spot is eaten down by now (0: whole)
 */
export function setRoots(inst, spots, barred, eaten) {
  const flowers = [...new Set(spots.map(spot => spot.flower))].map(flower => spots.filter(spot => spot.flower === flower))
  inst.roots.jobs = flowers.map(own => rootJob(inst, own))
  inst.roots.barred = barred
  inst.roots.eaten = eaten
}

/**
 * Whether the pit's stalk-eye has withered still (the woodlice gnaw on at
 * its roots till then: see GNAW).
 * @param {Object} inst - The world
 * @param {boolean} still - It stands still, dead
 */
export function setPitStill(inst, still) {
  inst.pit.still = still
}

/**
 * How the pit's woodlice tell a root at their mouth: only one with a root
 * there gnaws (Woodlouse: atRoot), the others told to gnaw stand still.
 * @param {Object} inst - The world
 * @param {(x: number, y: number) => boolean} touches - Whether a root lies at a mouth (world x, y)
 */
export function setPitTouch(inst, touches) {
  inst.pit.touches = touches
}

/**
 * How the places the pit's woodlice gnaw at are found: the point of the
 * eye's root nearest a mouth.
 * @param {Object} inst - The world
 * @param {(x: number, y: number, reach: number) => {x: number, y: number}|null} nearest - That point (world) within `reach` px of (x, y), null: none
 */
export function setPitNearest(inst, nearest) {
  inst.pit.nearest = nearest
}

/**
 * How far the woodlice in the pit have gnawed its stalk-eye's roots
 * through (0 … 1, see GNAW).
 * @param {Object} inst - The world
 * @returns {number}
 */
export function pitGnawed(inst) {
  return inst.pit.gnawed
}

/**
 * Whether the woodlice in the pit gnaw at its stalk-eye's roots now: one
 * of them at least at the roots, its jaws on them (not while they are
 * only gathered in the pit, crawling to them).
 * @param {Object} inst - The world
 * @returns {boolean}
 */
export function isPitGnawing(inst) {
  return inst.pit.biting
}

/**
 * Whether the pit's stalk-eye is dying: no more than PIT_THROES s of
 * gnawing left till its roots are through — from a bite on (not as one
 * only comes to them), for as long as one of them is at the roots.
 * @param {Object} inst - Eco inst
 * @returns {boolean}
 */
export function isPitDying(inst) {
  return inst.pit.dying
}

/**
 * The climber has bitten into one of the world's animals it holds: a
 * newt's blood flies out of its jaws.
 * @param {Object} inst - The world
 * @param {Object} prey - A slot's prey (seized)
 * @param {number} x - World X of the bite
 * @param {number} y - World Y of the bite
 */
export function bitten(inst, prey, x, y) {
  prey.held && Blood.spill(inst.blood, x, y, BITE_BLOOD, true, prey.held.louse ? Blood.KIND.SAP : Blood.KIND.RED)
}

/**
 * The climber has bitten into a runner or a grasshopper it holds: a little
 * of its pale blood flies.
 * @param {Object} inst - The world
 * @param {number} x - World X of the bite
 * @param {number} y - World Y of the bite
 */
export function bittenInsect(inst, x, y) {
  Blood.spill(inst.blood, x, y, HOPPER_BLOOD, true, Blood.KIND.SAP)
}

/**
 * A fang has gone into an animal: its blood flies where it went in, then
 * drips from it slower and slower till the wound has clotted (see
 * WOUND_BLOOD).
 * @param {Object} inst - The world
 * @param {Object} animal - A newt, a woodlouse or a grasshopper
 * @param {number} x - World X of the wound
 * @param {number} y - World Y of the wound
 */
export function wound(inst, animal, x, y) {
  const kind = inst.newts.includes(animal) ? Blood.KIND.RED : Blood.KIND.SAP
  Blood.spill(inst.blood, x, y, WOUND_BLOOD, false, kind)
  inst.wounds.push({ animal, kind, left: WOUND_DRIPS, every: WOUND_DRIP, in: WOUND_DRIP })
}

/**
 * A fang has hit a newt (Newt.sting): it bolts, off its meal too — and comes back to what it left once it hurts no more.
 * @param {Object} inst - The world
 * @param {Object} newt - The newt
 * @param {number} x - World X where it was hit
 * @param {number} reach - How far it runs from there at the least (px)
 */
export function stung(inst, newt, x, reach) {
  Newt.sting(newt, x, inst, reach, Boolean(newt.tear || newt.flipped || newt.worm || leftoverOf(inst, newt)))
}

/**
 * The hero has come down on something: the ground shakes with it; a
 * hard landing throws the woodlice walking right by it on their backs,
 * and any landing makes those a little farther off curl up; a landing on
 * a newt's body startles it (Newt.startle).
 * @param {Object} inst - The world
 * @param {number} x - World X of his feet
 * @param {number} y - World Y of his feet
 * @param {string|undefined} on - The id of what he landed on
 * @param {number} air - How long he was in the air (s)
 */
export function heroLanded(inst, x, y, on, air) {
  const floor = Habitat.floorOf(on)
  Sense.shake(inst.tremors, inst.time, x, y, floor, Math.min(1, LAND + LAND_AIR * air), Sense.SRC.HERO)
  alarmPen(inst, x, floor)
  if (floor < 0) return
  //
  // Against where he has landed, not inst.hero: that is still where he was
  // a frame before, falling — a newt lying low under him went untouched.
  //
  const landed = { x, feet: y }
  for (let i = 0; i < inst.newts.length && inst.shown.blindNewt; i++) {
    const newt = inst.newts[i]
    newt.live && newt.floor === floor && touchesHero(inst, newt, landed) && Newt.startle(newt, x, huntsHero(inst))
  }
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    const d = Math.abs(louse.x - x)
    if (louse.floor !== floor || d > CURL_R || !Woodlouse.isAbout(louse)) continue
    const shaken = louse.pen?.shaken
    if (shaken) {
      d <= shaken.reach && air >= shaken.air && Math.abs(louse.y - y) <= shaken.up && Woodlouse.jolt(louse, inst.floors[louse.floor], x)
      continue
    }
    if (d > FLIP_R || air < HARD_AIR || (louse.pen?.isApart && !isNearest(inst, louse, x))) {
      Woodlouse.startle(louse, inst.floors[louse.floor])
      continue
    }
    Woodlouse.jolt(louse, inst.floors[louse.floor], x)
  }
}

/**
 * The woodlice out on a floor within a stretch of it (alive, none dying).
 * @param {Object} inst - The world
 * @param {string} on - The floor's id
 * @param {number} x1 - World X
 * @param {number} x2 - World X
 * @returns {Array<Object>} Woodlice
 */
export function liceOn(inst, on, x1, x2) {
  const floor = Habitat.floorOf(on)
  return inst.lice.filter(louse => louse.live && !Woodlouse.isDoomed(louse) && louse.floor === floor && louse.den < 0 && louse.x >= x1 && louse.x <= x2)
}

/**
 * Whether a newt that lies down in its burrow till something comes (Layout.NEWT_PENS `lurks`) is out of it.
 * @param {Object} inst - The world
 * @returns {boolean}
 */
export function isLurkerOut(inst) {
  return inst.newts.some(newt => newt.live && newt.pen?.lurks && newt.den < 0)
}

/**
 * A footfall of the hero's: a faint tremor on the floor he walks.
 * @param {Object} inst - The world
 * @param {number} x - World X of his feet
 * @param {number} y - World Y of his feet
 * @param {string|undefined} on - The id of what he walks on
 */
export function heroStepped(inst, x, y, on) {
  const floor = Habitat.floorOf(on)
  Sense.shake(inst.tremors, inst.time, x, y, floor, STEP, Sense.SRC.HERO)
  alarmPen(inst, x, floor)
}

/**
 * A hand of the climber has taken a hold: felt through the floor it
 * holds on to (if it is one).
 * @param {Object} inst - The world
 * @param {number} x - World X of the hold
 * @param {number} y - World Y of the hold
 */
export function beastGripped(inst, x, y) {
  Sense.shake(inst.tremors, inst.time, x, y, Habitat.near(x, y, GRIP_REACH), GRIP, Sense.SRC.BEAST)
}

/**
 * The lines the hero may stand on: one along every curled woodlouse's
 * top (for Ground.setMovingLines; each is there only while its woodlouse
 * is a ball at rest).
 * @param {Object} inst - The world
 * @returns {Array<Object>}
 */
export function standLines(inst) {
  return inst.lines
}

/**
 * The bodies the climber may touch, each in its own slot for good: a
 * slot's `at` is its body's middle while one is out in the cave and its
 * kind is shown (null otherwise: a kind not shown is never eaten), `r`
 * its radius, `prey` what it is to the climber.
 * @param {Object} inst - The world
 * @returns {Array<{at: {x: number, y: number}|null, r: number, prey: Object}>}
 */
export function beings(inst) {
  return inst.beings
}

/**
 * The climber's hand has closed on one of the world's animals: it is out
 * of the world (what is drawn in the hand is kept with the prey).
 * @param {Object} prey - A slot's prey
 * @returns {boolean} False: it is gone already
 */
export function seize(prey) {
  const animal = prey.animal
  if (!animal?.live) return false
  prey.held = { louse: prey.louse, energy: animal.energy, bittenAt: -1, woundX: 0, woundY: 0, woundAt: -Infinity, dripAt: 0, drawnAt: -Infinity }
  prey.louse ? Woodlouse.remove(animal) : (animal.live = false)
  return true
}

/**
 * The nearest woodlouse a stalk-eye standing at a point may coil round
 * (cave-woodlouse.js isCoilable; one the layers panel shows) whose middle
 * lies within r px of it.
 * @param {Object} inst - The world
 * @param {number} x - World X of the stalk-eye's foot
 * @param {number} y - World Y of the stalk-eye's foot
 * @param {number} r - Px
 * @returns {Object|null} The woodlouse, null: none
 */
export function louseNear(inst, x, y, r) {
  let best = null
  let near = r
  for (let i = 0; i < inst.lice.length && inst.shown.louse; i++) {
    const louse = inst.lice[i]
    if (!Woodlouse.isCoilable(louse)) continue
    const d = Math.hypot(louse.x - x, louse.y - y)
    d <= near && (near = d, best = louse)
  }
  return best
}

/**
 * A woodlouse going by (on its feet and moving, or its ball rolling;
 * shown; not `except`) that touches a thing, as `touches(of, x, y, r)`
 * tells for a body r px round at its middle (a ball: as round as it is).
 * @param {Object} inst - The world
 * @param {*} of - What it may touch (passed on to `touches`)
 * @param {(of: *, x: number, y: number, r: number) => boolean} touches - Whether a body touches it
 * @param {number} r - A walking woodlouse's body's radius (px)
 * @param {*} except - A woodlouse left out (the one it goes for already), or null
 * @param {{x1: number, y1: number, x2: number, y2: number}} [box] - A world box none outside of which can touch it (they are not asked about)
 * @returns {Object|null} The woodlouse, null: none
 */
export function louseTouching(inst, of, touches, r, except, box = null) {
  for (let i = 0; i < inst.lice.length && inst.shown.louse; i++) {
    const louse = inst.lice[i]
    if (box && isOutside(box, louse.x, louse.y)) continue
    const round = Woodlouse.isBall(louse) ? Woodlouse.BALL_R : r
    if (louse !== except && Woodlouse.isCoilable(louse) && louse.vx !== 0 && touches(of, louse.x, louse.y, round)) return louse
  }
  return null
}

/**
 * A woodlouse (shown, out of the burrows, not held) going `way` faster
 * than `pace` — on its feet, rolling or flying — that touches a thing, as
 * `touches(of, x, y, r)` tells (a ball: as round as it is; else `r`).
 * @param {Object} inst - The world
 * @param {*} of - What it may touch (passed on to `touches`)
 * @param {(of: *, x: number, y: number, r: number) => boolean} touches - Whether a body touches it
 * @param {number} r - A walking woodlouse's body's radius (px)
 * @param {number} way - The way it goes (-1: left, 1: right)
 * @param {number} pace - Px/s it goes faster than
 * @param {{x1: number, y1: number, x2: number, y2: number}} [box] - A world box none outside of which can touch it (they are not asked about)
 * @returns {Object|null} The woodlouse, null: none
 */
export function louseRushing(inst, of, touches, r, way, pace, box = null) {
  for (let i = 0; i < inst.lice.length && inst.shown.louse; i++) {
    const louse = inst.lice[i]
    if (box && isOutside(box, louse.x, louse.y)) continue
    const round = louse.state === Woodlouse.STATE.ROLLING || louse.state === Woodlouse.STATE.CURLED ? Woodlouse.BALL_R : r
    if (louse.live && louse.den < 0 && !louse.coiled && louse.vx * way > pace && touches(of, louse.x, louse.y, round)) return louse
  }
  return null
}

/**
 * A newt out on its floor (one a stalk-eye may coil round, shown; not
 * `except`) any part of whose body (every TOUCH_EVERY point of its spine)
 * touches a thing, as `touches(of, x, y, r)` tells for a body r px round.
 * @param {Object} inst - The world
 * @param {*} of - What it may touch (passed on to `touches`)
 * @param {(of: *, x: number, y: number, r: number) => boolean} touches - Whether a body touches it
 * @param {number} r - A newt's body's radius (px)
 * @param {*} except - A newt left out (the one it goes for already), or null
 * @param {{x1: number, y1: number, x2: number, y2: number}} [box] - A world box no point outside of which can touch it (they are not asked about)
 * @returns {Object|null} The newt, null: none
 */
export function newtTouching(inst, of, touches, r, except, box = null) {
  for (let i = 0; i < inst.newts.length && inst.shown.blindNewt; i++) {
    const newt = inst.newts[i]
    if (newt === except || !Newt.isCoilable(newt)) continue
    for (let j = 0; j < newt.xs.length; j += TOUCH_EVERY) {
      if (box && isOutside(box, newt.xs[j], newt.ys[j])) continue
      if (touches(of, newt.xs[j], newt.ys[j], r)) return newt
    }
  }
  return null
}

/**
 * Whether an animal is one of the world's woodlice.
 * @param {Object} inst - The world
 * @param {Object} animal - Any animal
 * @returns {boolean}
 */
export function isLouse(inst, animal) {
  return inst.lice.includes(animal)
}

/**
 * The nearest of the newts and the woodlice a stalk-eye standing at a
 * point may coil round (a newt: cave-newt.js isCoilable, one the layers
 * panel shows; a woodlouse: see louseNear) whose middle lies within r px
 * of it.
 * @param {Object} inst - The world
 * @param {number} x - World X of the stalk-eye's foot
 * @param {number} y - World Y of the stalk-eye's foot
 * @param {number} r - Px
 * @returns {Object|null} The newt or the woodlouse, null: none
 */
export function preyNear(inst, x, y, r) {
  let best = null
  let near = r
  for (let i = 0; i < inst.newts.length; i++) {
    const newt = inst.newts[i]
    if (!Newt.isCoilable(newt) || !inst.shown.blindNewt) continue
    const d = Math.hypot(Newt.middleOf(newt, inst.spot).x - x, inst.spot.y - y)
    d <= near && (near = d, best = newt)
  }
  return louseNear(inst, x, y, near) ?? best
}

/**
 * A stalk-eye has caught a newt: the other newts out on that newt's floor
 * within r px of it run from the stalk-eye's foot out of its reach
 * (Newt.scare).
 * @param {Object} inst - Eco inst
 * @param {Object} caught - The newt it caught
 * @param {number} r - How far round it (px)
 * @param {number} fromX - World X of the stalk-eye's foot
 * @param {number} reach - How far from its foot the stalk-eye catches prey (px)
 */
export function scareNewts(inst, caught, r, fromX, reach) {
  const x = Newt.middleOf(caught, inst.spot).x
  const y = inst.spot.y
  for (let i = 0; i < inst.newts.length; i++) {
    const newt = inst.newts[i]
    if (newt === caught || newt.floor !== caught.floor || !Newt.isAbout(newt) || !inst.shown.blindNewt) continue
    Math.hypot(Newt.middleOf(newt, inst.spot).x - x, inst.spot.y - y) <= r && Newt.scare(newt, fromX, inst, reach)
  }
}

/**
 * The hero has come back (after a death) at a point: the newts out within
 * r px of it run off from it out of r and keep away a while (Newt.scare)
 * — none lies in wait for him where he comes back.
 * @param {Object} inst - Eco inst
 * @param {number} x - World X of his feet
 * @param {number} y - World Y of his feet
 * @param {number} r - How far round it (px)
 */
export function clearNewtsAt(inst, x, y, r) {
  for (let i = 0; i < inst.newts.length; i++) {
    const newt = inst.newts[i]
    if (!Newt.isAbout(newt)) continue
    const at = Newt.middleOf(newt, inst.spot)
    Math.hypot(at.x - x, at.y - y) <= r && Newt.scare(newt, x, inst, r)
  }
}

/**
 * Every newt, woodlouse and aphid out in the cave (the layers panel's
 * hidden ones not), told to `visit` with its kind (KINDS) and where it is
 * (a newt's middle; `visit` reads it at once: the point is reused).
 * @param {Object} inst - The world
 * @param {(animal: Object, kind: string, x: number, y: number) => void} visit - Told of each
 */
export function forEachAbout(inst, visit) {
  for (let i = 0; i < inst.newts.length && inst.shown.blindNewt; i++) {
    const newt = inst.newts[i]
    if (!Newt.isAbout(newt)) continue
    const at = Newt.middleOf(newt, inst.spot)
    visit(newt, KINDS.BLIND_NEWT, at.x, at.y)
  }
  for (let i = 0; i < inst.lice.length && inst.shown.louse; i++) Woodlouse.isAbout(inst.lice[i]) && visit(inst.lice[i], KINDS.LOUSE, inst.lice[i].x, inst.lice[i].y)
  for (let i = 0; i < inst.aphids.length && inst.shown.glowAphid; i++) inst.aphids[i].live && visit(inst.aphids[i], KINDS.GLOW_APHID, inst.aphids[i].x, inst.aphids[i].y)
}

/**
 * How much the newts and the woodlice out in the cave within r px of a
 * point move (their paces together, px/s; the layers panel's hidden ones
 * not).
 * @param {Object} inst - The world
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - Px
 * @returns {number}
 */
export function motionNear(inst, x, y, r) {
  let sum = 0
  for (let i = 0; i < inst.newts.length; i++) {
    const newt = inst.newts[i]
    if (!Newt.isAbout(newt) || !inst.shown.blindNewt) continue
    Math.hypot(Newt.middleOf(newt, inst.spot).x - x, inst.spot.y - y) <= r && (sum += newt.speed)
  }
  for (let i = 0; i < inst.lice.length && inst.shown.louse; i++) {
    const louse = inst.lice[i]
    Woodlouse.isAbout(louse) && Math.hypot(louse.x - x, louse.y - y) <= r && (sum += Math.abs(louse.vx))
  }
  return sum
}

/**
 * Where the nearest newt or woodlouse out in the cave within r px of a
 * point is (a newt's middle; the layers panel's hidden ones not), written
 * to `out`.
 * @param {Object} inst - The world
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} r - Px
 * @param {{x: number, y: number}} out - Written
 * @returns {number} How far it is (Infinity: none)
 */
export function nearestSeen(inst, x, y, r, out) {
  let near = Infinity
  for (let i = 0; i < inst.newts.length; i++) {
    const newt = inst.newts[i]
    if (!Newt.isAbout(newt) || !inst.shown.blindNewt) continue
    const at = Newt.middleOf(newt, inst.spot)
    near = closerOf(at, x, y, r, near, out)
  }
  for (let i = 0; i < inst.lice.length && inst.shown.louse; i++) Woodlouse.isAbout(inst.lice[i]) && !inst.lice[i].dead && (near = closerOf(inst.lice[i], x, y, r, near, out))
  return near
}

/**
 * The climber has let go of one of the world's animals it held, whole
 * and alive, at a world point: it is back in the world — a woodlouse a
 * ball falling from there, a newt falling from where it hung onto the
 * floor under it, running from the climber once down (with no floor
 * clear under it anywhere near: on the nearest floor at once).
 * @param {Object} inst - The world
 * @param {Object} prey - A slot's prey (seized)
 * @param {number} x - World X where the hand held it
 * @param {number} y - World Y where the hand held it
 */
export function drop(inst, prey, x, y) {
  const held = prey.held
  prey.held = null
  if (!held) return
  const floor = floorNear(inst, x, y)
  const slot = slotFor(inst, held.louse)
  const placed = held.louse ? placeLouse(inst, slot, { floor: floor.i, x }) : placeNewt(inst, slot, { floor: floor.i, x })
  if (!placed) return
  const animal = inst.beings[slot].prey.animal
  animal.energy = held.energy
  if (held.louse) return Woodlouse.dropAt(animal, x, y)
  const fresh = inst.time - held.drawnAt <= HELD_FRESH
  fresh || hangAt(inst.held, x, y)
  Newt.drop(animal, inst, inst.held.xs, inst.held.ys, inst.beast.x)
}

/**
 * Draws what the climber holds of the world's animals: a woodlouse
 * flexing and kicking, a newt squirming along the hand — with all its
 * strength until the first bite, then slowly going still; less of it
 * with every bite; or the piece the last bite took, in the mouth,
 * shrinking as it is chewed.
 * @param {Object} inst - The world
 * @param {Object} prey - A slot's prey (seized)
 * @param {{x: number, y: number}} at - World point
 * @param {number} angle - The hand's turn (degrees)
 * @param {number} bites - Bites taken so far
 * @param {number} chew - Below 0: what the hand holds; 0 … 1: the bitten piece, so far chewed
 * @param {{squeeze: number, tear: number, deep: number, gap: number}|null} [jaws=null] - How the climber's jaws work on what the hand holds (see Newt.drawHeld)
 */
export function drawHeld(inst, prey, at, angle, bites, chew, jaws = null) {
  const held = prey.held
  if (!inst.parts || !held) return
  held.bittenAt = bites >= 1 && held.bittenAt < 0 ? inst.time : held.bittenAt
  held.drawnAt = chew < 0 ? inst.time : held.drawnAt
  const turn = angle / 180 * Math.PI
  const piece = chew >= 0
  const struggle = piece ? 0 : struggleOf(inst, held)
  const share = piece ? (1 - CHEWED * chew) / prey.bites : Math.max(0, 1 - bites / prey.bites)
  held.louse
    ? Woodlouse.drawHeld(inst.k, inst.parts, inst.held, at.x + Math.cos(turn) * HELD_IN, at.y + Math.sin(turn) * HELD_IN, turn, struggle, share, inst.time)
    : Newt.drawHeld(inst.k, inst.parts, inst.held, at.x, at.y, turn, struggle, share, piece ? HALF : gripOf(prey, bites, share), inst.time, piece ? null : jaws)
  if (held.louse || piece || bites < 1) return
  held.woundX = inst.held.woundX
  held.woundY = inst.held.woundY
  held.woundAt = inst.time
}

/**
 * How many of a burrows' kind the world starts with (its population's
 * `start`).
 * @param {string} kind - KINDS
 * @returns {number}
 */
export function defaultCount(kind) {
  return E.population[kind].start
}

/**
 * How many of a kind live now.
 * @param {Object} inst - The world
 * @param {string} kind - KINDS
 * @returns {number}
 */
export function count(inst, kind) {
  if (kind === KINDS.WORM) return inst.worms.length
  if (kind === KINDS.LOUSE) return inst.lice.length
  return kind === KINDS.BLIND_NEWT ? inst.newts.length : inst.aphids.length
}

/**
 * Sets how many of a kind there are: newcomers made or the last of them
 * taken away at once, and that count is what the kind tends to from now
 * on (an aphid only as far as the green can take one).
 * @param {Object} inst - The world
 * @param {string} kind - KINDS
 * @param {number} n - How many
 */
export function setCount(inst, kind, n) {
  inst.pops[kind] = { start: n, low: n, most: n, every: E.population[kind].every }
  for (let tries = 0; tries < n && count(inst, kind) < n; tries++) {
    if (!addOf(inst, kind)) break
  }
  takeAway(inst, kind, count(inst, kind) - n)
}

/**
 * Shows or hides a kind (KINDS), the runners (RUNNER_SHOWN), the climber
 * (CLIMBER_SHOWN: the blood it spills) or the surface the walkers' rays
 * land on ('ray').
 * @param {Object} inst - The world
 * @param {string} kind - KINDS value, RUNNER_SHOWN, CLIMBER_SHOWN or 'ray'
 * @param {boolean} on - Shown
 */
export function setShown(inst, kind, on) {
  inst.shown[kind] = on
}
//
// How far `at` lies from a point — written to out — if within r of it and
// nearer than `near`; else `near`.
//
function closerOf(at, x, y, r, near, out) {
  const d = Math.hypot(at.x - x, at.y - y)
  if (d > r || d >= near) return near
  out.x = at.x
  out.y = at.y
  return d
}
//
// One more of a kind (false where there is no room for it): a woodlouse
// or a newt given a new slot when every slot of its sort is taken.
//
function addOf(inst, kind) {
  if (kind === KINDS.GLOW_APHID) return addAphid(inst, true)
  if (kind === KINDS.WORM) return addWorm(inst)
  const louse = kind === KINDS.LOUSE
  slotFor(inst, louse)
  return louse ? addLouse(inst, false) : addNewt(inst, false)
}
//
// The last `n` of a kind gone (a woodlouse unplugs its hole, a newt
// leaves the burrow it lay in); the lists are cleared of them.
//
function takeAway(inst, kind, n) {
  const list = listOf(inst, kind)
  for (let i = list.length - 1; i >= 0 && n > 0; i--) {
    const animal = list[i]
    if (!animal.live) continue
    n--
    if (kind === KINDS.GLOW_APHID) Aphid.remove(animal)
    else if (kind === KINDS.LOUSE) Woodlouse.remove(animal)
    else if (kind === KINDS.WORM) dropWorm(animal)
    else animal.live = false
    animal.den >= 0 && kind !== KINDS.LOUSE && animal.holes[animal.den].lodge.who === animal && (animal.holes[animal.den].lodge.who = null)
  }
  clear(list)
}
function listOf(inst, kind) {
  if (kind === KINDS.WORM) return inst.worms
  if (kind === KINDS.LOUSE) return inst.lice
  return kind === KINDS.BLIND_NEWT ? inst.newts : inst.aphids
}
//
// Where the hand holds a newt being eaten: its share of what is left,
// from the tail's tip — its bitten end as far ahead of the grip as the
// climber reckons (Haggy.aheadOf), or all that is left once that is less.
//
function gripOf(prey, bites, share) {
  const left = Newt.LENGTH * share
  if (left <= 0) return HALF
  return 1 - Math.min(left, Haggy.aheadOf(prey, bites)) / left
}
//
// How hard a held animal still struggles: with all its strength until
// the first bite, then dying away.
//
function struggleOf(inst, held) {
  return held.bittenAt < 0 ? 1 : Math.exp(-(inst.time - held.bittenAt) / STILL_IN)
}
//
// The floor something let go at a point falls onto: the nearest under
// it, else the one whose walking line lies nearest the point.
//
function floorNear(inst, x, y) {
  const under = Habitat.under(x, y, 0)
  if (under) return under
  let best = inst.floors[0]
  let bestD = Infinity
  for (let i = 0; i < inst.floors.length; i++) {
    const f = inst.floors[i]
    const fx = Math.max(f.x1, Math.min(f.x2, x))
    const d = Math.abs(fx - x) + Math.abs(Habitat.walkY(f, fx) - y)
    if (d >= bestD) continue
    best = f
    bestD = d
  }
  return best
}
//
// A held newt's body laid out level at a point, its middle there (as it
// is taken to hang where it was not drawn).
//
function hangAt(spine, x, y) {
  const mid = (HELD_SPINE - 1) * HALF
  for (let i = 0; i < HELD_SPINE; i++) {
    spine.xs[i] = x + (i - mid) * HELD_STEP
    spine.ys[i] = y
  }
}
//
// Litter spots along every floor (off the holes' mouths), full at first.
//
function layLitter(inst) {
  inst.floors.forEach(floor => {
    for (let x = floor.x1 + LITTER_GAP * Math.random(); x < floor.x2; x += LITTER_GAP + Math.random() * LITTER_GAP_RANGE) {
      const free = inst.holes.every(hole => hole.floor !== floor.i || Math.abs(hole.x - x) > hole.half + LITTER_REACH)
      free && inst.litter.push({ floor: floor.i, x, y: Habitat.topY(floor, x) - LITTER_UP, amount: 1 })
    }
  })
}
//
// The animals the world starts with, each kind at its starting count,
// where its kind lives; and the climber's slots and the hero's lines for
// as many woodlice and newts as there can ever be.
//
function settle(inst) {
  const pop = E.population
  spreadAphids(inst, pop.glowAphid.start)
  for (let i = 0; i < pop.worm.start; i++) addWorm(inst)
  for (let i = 0; i < pop.louse.start; i++) addCorridorLouse(inst, i)
  for (let i = 0; i < pop.blindNewt.start; i++) addNewt(inst, false)
}
//
// The climber's list: a slot for as many woodlice and newts as there may
// be.
//
function addSlots(inst) {
  const pop = E.population
  for (let i = 0; i < pop.louse.most; i++) addSlot(inst, true)
  for (let i = 0; i < pop.blindNewt.most; i++) addSlot(inst, false)
}
//
// The animals put back where they were kept (keep) — each that still fits
// the world as it is now (its host in the aphids' home: isAphidHome; its
// net and chamber, its floor, its burrow free; a woodlouse only while its
// pen's room is not full: isCrowded).
//
function settleKept(inst, kept) {
  for (const was of kept.aphids ?? []) isAphidHome(inst.hosts[was.host]) && placeAphid(inst, was.host, true, was.at)
  for (const was of kept.worms ?? []) isChamberOf(inst.nets[was.net], was.at) && placeWorm(inst, was.net, was.at)
  while (inst.worms.length < E.population.worm.start) addWorm(inst)
  for (const was of kept.lice ?? []) keptOnFloor(inst, was) && !isCrowded(inst, roomAt(inst, was)) && placeLouse(inst, slotFor(inst, true), { ...was, pen: Layout.LOUSE_PENS[was.pen] })
  for (const was of kept.newts ?? []) keptOnFloor(inst, was) && placeNewt(inst, slotFor(inst, false), { ...was, pen: Layout.NEWT_PENS[was.pen] })
}
//
// A free slot of the climber's list for a woodlouse or a newt — one more
// made if none is free and the list may grow (-1: none).
//
function slotFor(inst, louse) {
  freeSlot(inst, louse) < 0 && addSlot(inst, louse)
  return freeSlot(inst, louse)
}
//
// A kept woodlouse or newt still fits: on a floor of the world, its
// burrow (if it lay in one) one of the world's.
//
function keptOnFloor(inst, was) {
  return Boolean(inst.floors[was.floor]) && Number.isFinite(was.x) && (was.den === -1 || Boolean(inst.holes[was.den]))
}
function isChamberOf(net, at) {
  return Boolean(net) && net.ways.some(way => (way.a === at || way.b === at) && !way.open)
}
//
// The point of its net a worm is nearest that it can lie at: its way's
// nearer end — the farther one when the nearer is only a way out (the
// worm lying out on the litter).
//
function wormPoint(worm) {
  const way = worm.net.ways[worm.way]
  const near = worm.s < way.len * HALF ? way.a : way.b
  const far = near === way.a ? way.b : way.a
  return isChamberOf(worm.net, near) ? near : far
}
//
// A slot of the climber's list (a woodlouse's also carries the line the
// hero may stand on that woodlouse by).
//
function addSlot(inst, louse) {
  const prey = louse
    ? { kind: KIND, louse, animal: null, held: null, ahead: HELD_AHEAD.louse, bites: BITES.louse, deep: LOUSE_PUSH.deep, back: LOUSE_PUSH.back, mouthful: true, tremor: true }
    : { kind: KIND, louse, animal: null, held: null, ahead: HELD_AHEAD.newt, long: Newt.LENGTH, least: HELD_LEAST, bites: BITES.newt, deep: NEWT_PUSH.deep, back: NEWT_PUSH.back, mouthful: true, tremor: true }
  const slot = { at: null, pos: { x: 0, y: 0 }, r: louse ? BODY_R.louse : BODY_R.newt, prey }
  inst.beings.push(slot)
  louse && inst.lines.push({ moving: true, id: `louse${inst.lines.length}`, span: () => lineSpan(slot), at: x => lineAt(slot, x) })
}
function lineSpan(slot) {
  const animal = slot.prey.animal
  return animal?.live ? animal.line.span() : null
}
function lineAt(slot, x) {
  const animal = slot.prey.animal
  return animal?.live ? animal.line.at(x) : null
}
//
// A free slot of the climber's list for a new woodlouse or newt: -1 when
// its kind is full.
//
function freeSlot(inst, louse) {
  return inst.beings.findIndex(slot => slot.prey.louse === louse && !slot.prey.animal?.live)
}
//
// An aphid on the host that has the most food for the fewest sitters, in
// the aphids' home (Layout.APHID_HOME). False when no host can take one.
//
function addAphid(inst, grown) {
  const best = bestHost(inst, isAphidHome)
  if (best < 0) return false
  return placeAphid(inst, best, grown)
}
//
// The host of those `fits` with the most food for the fewest sitters (a
// little at random); -1: none has any.
//
function bestHost(inst, fits) {
  let best = -1
  let bestScore = 0
  for (let i = 0; i < inst.hosts.length; i++) {
    if (!fits(inst.hosts[i])) continue
    const score = inst.hosts[i].food / (1 + inst.hosts[i].sitters) * (HALF + Math.random())
    score > bestScore && (best = i)
    bestScore = Math.max(bestScore, score)
  }
  return best
}
//
// The aphids the world starts with, `count` of them spread evenly along
// their home from its first plant to its last: each on the plant nearest
// its even share of the way that has none yet — spread the same all over.
//
function spreadAphids(inst, count) {
  const homes = []
  for (let i = 0; i < inst.hosts.length; i++) isAphidHome(inst.hosts[i]) && !Aphid.isPerch(inst.hosts[i]) && homes.push(i)
  if (!homes.length) return
  const xs = homes.map(i => inst.hosts[i].x)
  const x1 = Math.min(...xs)
  const x2 = Math.max(...xs)
  for (let i = 0; i < count; i++) placeAphid(inst, nearestFree(inst, homes, x1 + (x2 - x1) * i / Math.max(1, count - 1)), true)
}
//
// The host of `homes` nearest x that no aphid sits on yet (the nearest of
// all when every one has one).
//
function nearestFree(inst, homes, x) {
  let best = homes[0]
  let near = Infinity
  for (const i of homes) {
    const d = Math.abs(inst.hosts[i].x - x) + (inst.hosts[i].sitters > 0 ? Infinity : 0)
    if (d >= near) continue
    near = d
    best = i
  }
  return near < Infinity ? best : homes.reduce((a, b) => (Math.abs(inst.hosts[b].x - x) < Math.abs(inst.hosts[a].x - x) ? b : a))
}
function isAphidFloor(host) {
  return Boolean(host) && host.floor === Habitat.floorOf(Layout.APHID_HOME.on)
}
function isAphidHome(host) {
  return isAphidFloor(host) && host.x >= Layout.APHID_HOME.x1 && host.x <= Layout.APHID_HOME.x2
}
function placeAphid(inst, host, grown, at) {
  const aphid = Aphid.create({ hosts: inst.hosts, host, parts: inst.parts, grown, at })
  aphid.thinkAt = inst.time + Math.random() * THINK.aphid[1]
  aphid.thoughtAt = inst.time
  inst.aphids.push(aphid)
  return true
}
//
// The i-th of the woodlice kept in no pen, as the world starts: on the
// corridor's floor by the i-th worm net — none lived there, by the worms and
// the dry flowers of its slope.
//
function addCorridorLouse(inst, i) {
  const xs = Layout.WORM_XS[CORRIDOR_ID]
  const floor = inst.floors.findIndex(f => f.id === CORRIDOR_ID)
  return placeLouse(inst, freeSlot(inst, true), { floor, x: xs[i % xs.length], den: -1 })
}
//
// A worm in the net that has the fewest for its organic matter.
//
function addWorm(inst) {
  let best = 0
  let bestScore = -Infinity
  inst.nets.forEach((net, i) => {
    const score = inst.organic[i] - inst.worms.filter(worm => worm.net === net).length * HALF + Math.random() * TIE
    score > bestScore && (best = i)
    bestScore = Math.max(bestScore, score)
  })
  return addWormTo(inst, best)
}
//
// A worm at one of a net's chambers.
//
function addWormTo(inst, index) {
  const chambers = inst.nets[index].points.map((p, i) => (p.chamber ? i : -1)).filter(i => i >= 0)
  return placeWorm(inst, index, chambers[Math.floor(Math.random() * chambers.length)])
}
//
// The worms eaten up (wormsLost: the net each was of, and how long till it
// may be back): a new one in the same net, once its time has come and none
// of that net is in sight.
//
function renewWorms(inst, dt) {
  for (let i = inst.wormsLost.length - 1; i >= 0; i--) {
    const lost = inst.wormsLost[i]
    lost.wait -= dt
    if (lost.wait > 0 || isNetSeen(inst, inst.nets[lost.net])) continue
    inst.wormsLost.splice(i, 1)
    inst.worms.length < inst.pops.worm.most && addWormTo(inst, lost.net)
  }
}
function isNetSeen(inst, net) {
  return net.points.some(p => isSeen(inst, p.x, p.y))
}
//
// A worm gone: the woodlouse at it goes its way.
//
function dropWorm(worm) {
  worm.live = false
  worm.meal.louse && Woodlouse.endErrand(worm.meal.louse)
}
//
// A worm eaten up: gone, its net to have a new one (renewWorms).
//
function loseWorm(inst, worm) {
  const [least, range] = E.population.worm.every
  dropWorm(worm)
  inst.wormsLost.push({ net: worm.index, wait: least + Math.random() * range })
}
function placeWorm(inst, index, at) {
  const worm = Worm.create({ net: inst.nets[index], index, at })
  worm.meal = { louse: null, spot: { x: 0, dir: 1 }, biteIn: 0 }
  worm.thinkAt = inst.time + Math.random() * THINK.worm[1]
  worm.thoughtAt = inst.time
  inst.worms.push(worm)
  return true
}
//
// A woodlouse by a hole of its kind (a newcomer comes up a hole that
// leads out of the world — a tunnel: none wakes in a closed
// burrow's chamber, come from nowhere; one set down round a hole by the
// pools kept on their shores: Woodlouse.clearOfPools); false when
// there are as many as can be.
//
function addLouse(inst, newcomer) {
  const slot = freeSlot(inst, true)
  const holes = inst.holes.filter(hole => hole.kind === Burrow.HOLE_KIND.LOUSE && !hole.plug && !hole.pit && (!newcomer || (isWayIn(hole) && !isCrowded(inst, penOf(inst, hole)))))
  if (slot < 0 || !holes.length) return false
  const hole = holes[Math.floor(Math.random() * holes.length)]
  const floor = inst.floors[hole.floor]
  const x = Woodlouse.clearOfPools(floor, Math.max(floor.x1, Math.min(floor.x2, hole.x + (newcomer ? 0 : (Math.random() - HALF) * LOUSE_FOOD))), hole.x)
  return placeLouse(inst, slot, { floor: hole.floor, x, den: newcomer ? inst.holes.indexOf(hole) : -1, fromOut: newcomer })
}
//
// Every pen brought up to its count (those kept back in it counted).
//
function fillPens(inst) {
  for (const pen of Layout.LOUSE_PENS) {
    for (let i = pennedLice(inst, pen); i < (pen.start ?? pen.count); i++) addPenLouse(inst, pen, false)
  }
  for (const pen of Layout.NEWT_PENS) {
    for (let i = pennedNewts(inst, pen); i < pen.count; i++) addPenNewt(inst, pen, false)
  }
}
//
// A woodlouse for a pen (one of Layout.LOUSE_PENS): at the level's start
// on its floor there; a newcomer up one of the woodlice's holes in it that
// leads out of the world (a tunnel) — a pen with none gets no
// newcomers: none wakes in a closed burrow's chamber or on a floor, come
// from nowhere — false then, and when there is no slot for it.
//
function addPenLouse(inst, pen, newcomer) {
  if (newcomer && isCrowded(inst, pen)) return false
  const floor = inst.floors.find(f => f.id === pen.on)
  const x1 = Math.max(floor.x1, pen.x1)
  const x2 = Math.min(floor.x2, pen.x2)
  const holes = inst.holes.filter(hole => hole.kind === Burrow.HOLE_KIND.LOUSE && hole.floor === floor.i && !hole.plug && !hole.pit && hole.x >= x1 && hole.x <= x2 && isWayIn(hole))
  if (newcomer && !holes.length) return false
  const hole = newcomer ? holes[Math.floor(Math.random() * holes.length)] : null
  const x = hole ? hole.x : x1 + Math.random() * (x2 - x1)
  return placeLouse(inst, slotFor(inst, true), { floor: floor.i, x, den: hole ? inst.holes.indexOf(hole) : -1, fromOut: Boolean(hole), pen })
}
//
// Whether none of the others of its pen lies nearer an x.
//
function isNearest(inst, louse, x) {
  return !inst.lice.some(other => other !== louse && other.live && other.pen === louse.pen && other.floor === louse.floor && Math.abs(other.x - x) < Math.abs(louse.x - x))
}
//
// Whether a hole leads out of the world (a tunnel): the way the woodlice
// come into the cave.
//
function isWayIn(hole) {
  return hole.tunnel
}
//
// A pen's newt (Layout.NEWT_PENS): a newcomer up its burrow (if no newt
// lies in it), else on its floor there — false when there is no slot
// for it.
//
function addPenNewt(inst, pen, newcomer) {
  const floor = inst.floors.find(f => f.id === pen.on)
  const holes = inst.holes.filter(hole => hole.reserved && hole.floor === floor.i && !hole.lodge.who)
  const hole = holes.length ? holes[Math.floor(Math.random() * holes.length)] : null
  const x = hole ? hole.x : pen.x1 + Math.random() * (pen.x2 - pen.x1)
  return placeNewt(inst, slotFor(inst, false), { floor: floor.i, x, den: (newcomer || pen.lurks) && hole ? inst.holes.indexOf(hole) : -1, pen })
}
//
// The newt burrows in the newts' pens are kept for their newts.
//
function reservePenBurrow(inst) {
  for (const hole of inst.holes) hole.reserved = hole.kind === Burrow.HOLE_KIND.NEWT && Layout.NEWT_PENS.some(pen => pen.on === inst.floors[hole.floor].id && hole.x >= pen.x1 && hole.x <= pen.x2)
}
//
// How many woodlice live in a pen now; how many newts in a newts' pen;
// how many of a list live in none.
//
function pennedLice(inst, pen) {
  return inst.lice.reduce((sum, louse) => sum + (louse.live && louse.pen === pen ? 1 : 0), 0)
}
function pennedNewts(inst, pen) {
  return inst.newts.reduce((sum, newt) => sum + (newt.live && newt.pen === pen ? 1 : 0), 0)
}
function unpenned(list) {
  return list.reduce((sum, animal) => sum + (animal.live && !animal.dead && !animal.pen ? 1 : 0), 0)
}
//
// The dead woodlice (the red pool's poison, a fang) no more than DEAD_KEPT:
// the one longest dead goes, out of sight — those no newt comes for lay
// there for good, one more with every woodlouse led into the red pool.
//
function clearDead(inst) {
  const dead = inst.lice.filter(louse => louse.live && louse.dead)
  if (dead.length <= DEAD_KEPT) return
  const gone = dead.find(louse => !louse.coiled && !inst.newts.some(newt => newt.tear?.prey === louse) && !isSeen(inst, louse.x, louse.y))
  gone && Woodlouse.remove(gone)
}
//
// A pen's own population: always its count, a newcomer as often as its
// kind's.
//
function penPop(pen, kind) {
  return { start: pen.count, low: pen.count, most: pen.count, every: kind.every }
}
//
// A woodlouse in a slot of the climber's list: on its floor at `at.x`
// (its way `at.dir`, if given; kept in a pen, `at.pen`), or lying in
// burrow `at.den` (-1: none) — none at all while that burrow has no room
// for it, or where it would lie there is in sight: it would be seen
// turning up out of nothing (it comes again later). A newcomer (`at.fromOut`)
// starts out of the world past the far end of a way in (isWayIn) and crawls
// in from there (Woodlouse.comeIn): set down inside that end, which shows
// whenever the hero is by the pool, it turned up out of nothing.
//
function placeLouse(inst, slot, at) {
  if (slot < 0) return false
  const floor = inst.floors[at.floor]
  const post = at.pen ? postIn(inst, at.pen) : null
  const x = post && !at.isLate ? (post.x1 + post.x2) * HALF : at.x
  const louse = Woodlouse.create({ floor, x: Math.max(floor.x1, Math.min(floor.x2, x)), id: slot, parts: inst.parts, holes: inst.holes, way: inst.way })
  const enter = at.fromOut ? Woodlouse.comeIn : Woodlouse.comeUpAt
  if (at.den >= 0 && (!enter(louse, inst, at.den, TEND) || (isSeen(inst, louse.x, louse.y) && !isWayIn(inst.holes[at.den])))) return false
  at.pen && Woodlouse.keepWithin(louse, at.pen, post)
  at.dir && (louse.dir = at.dir < 0 ? -1 : 1)
  louse.thinkAt = inst.time + Math.random() * THINK.louse[1]
  louse.thoughtAt = inst.time
  inst.beings[slot].prey.animal = louse
  inst.lice.push(louse)
  return true
}
//
// A newt by a free hole of its kind — one out of sight where there is
// one, so none is seen coming out of nothing; with every hole taken, out
// on the floor by any of them; false when its slot is taken. A newcomer
// comes in from far off, up the newts' tunnel where the cave has one
// (Burrow's newt `tunnel` hole) — none while a newt is in it; else up one
// of their burrows out of sight.
//
function addNewt(inst, newcomer) {
  const slot = freeSlot(inst, false)
  const tunnel = inst.holes.findIndex(hole => hole.kind === Burrow.HOLE_KIND.NEWT && hole.tunnel)
  if (newcomer && tunnel >= 0) return !inst.holes[tunnel].lodge.who && placeNewt(inst, slot, { floor: inst.holes[tunnel].floor, x: inst.holes[tunnel].x, den: tunnel })
  const all = inst.holes.filter(hole => hole.kind === Burrow.HOLE_KIND.NEWT && !hole.reserved && !hole.tunnel)
  const free = all.filter(hole => !hole.lodge.who)
  const unseen = free.filter(hole => !isSeen(inst, hole.x, hole.y))
  const holes = unseen.length ? unseen : free.length ? free : all
  if (slot < 0 || !holes.length) return false
  const hole = holes[Math.floor(Math.random() * holes.length)]
  return placeNewt(inst, slot, { floor: hole.floor, x: hole.x, den: newcomer && !hole.lodge.who ? inst.holes.indexOf(hole) : -1 })
}
//
// A newt in a slot of the climber's list: on its floor at `at.x` (its way
// `at.dir`, if given), or lying in burrow `at.den` if no other newt lies
// there (-1: none).
//
function placeNewt(inst, slot, at) {
  if (slot < 0) return false
  const floor = inst.floors[at.floor]
  //
  // Its way is given as it is made: turned after that, its body lay the old way behind its head —
  // folded, its back half hidden behind its front half till it had walked its own length.
  //
  const dir = at.dir ? Math.sign(at.dir) : undefined
  const newt = Newt.create({ floor, x: Math.max(floor.x1, Math.min(floor.x2, at.x)), dir, parts: inst.parts, holes: inst.holes, way: inst.way })
  at.pen && Newt.keepWithin(newt, at.pen)
  at.den >= 0 && !inst.holes[at.den].lodge.who && inst.holes[at.den].kind === Burrow.HOLE_KIND.NEWT && Newt.comeUpAt(newt, inst, at.den, TEND)
  newt.thinkAt = inst.time + Math.random() * THINK.newt[1]
  newt.thoughtAt = inst.time
  inst.beings[slot].prey.animal = newt
  inst.newts.push(newt)
  return true
}
//
// What is not the world's own, as this frame has it: the hero (which
// floor he stands on, whose back he rides), the climber, the view.
//
function take(inst, now) {
  const hero = inst.hero
  hero.live = Boolean(now.hero)
  if (now.hero) {
    hero.x = now.hero.x
    hero.y = now.hero.y
    hero.feet = now.hero.feet
    hero.vx = now.hero.vx
    hero.grounded = now.hero.grounded
    hero.floor = now.hero.grounded ? Habitat.floorOf(now.hero.on) : -1
    hero.ride = now.hero.grounded ? now.hero.on ?? null : null
    hero.prey = now.hero.prey !== false
    hero.carried = now.hero.carried === true
  }
  for (let i = 0; i < inst.holes.length; i++) inst.holes[i].blocked = isBlocked(inst.holes[i], hero)
  inst.beast.live = Boolean(now.beast)
  inst.beast.x = now.beast ? now.beast.x : 0
  inst.beast.y = now.beast ? now.beast.y : 0
  inst.view.left = now.view.left - SEEN_PAD
  inst.view.right = now.view.right + SEEN_PAD
  inst.view.top = now.view.top - SEEN_PAD
  inst.view.bottom = now.view.bottom + SEEN_PAD
}
//
// What lies in the burrows' ways this frame: a way with a woodlouse in it
// is shut for a newt (choked; chokeS: the deepest such woodlouse's
// middle, px along it, chokeTop the topmost one's — a newt may lie over
// it, cave-newt.js), and a woodlouse goes no deeper down a way than
// the newt lying in that burrow leaves it room (room: px along it,
// Newt.roomIn).
//
function markBurrows(inst) {
  const holes = inst.holes
  for (let i = 0; i < holes.length; i++) {
    const hole = holes[i]
    const newt = hole.lodge.who
    hole.choked = false
    hole.chokeS = 0
    hole.chokeTop = Infinity
    hole.room = newt?.live ? Newt.roomIn(newt, i) : Infinity
  }
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (!louse.live || louse.den < 0) continue
    const hole = holes[louse.den]
    hole.choked = true
    hole.chokeS = Math.max(hole.chokeS, louse.denS)
    hole.chokeTop = Math.min(hole.chokeTop, louse.denS)
  }
}
//
// Whether the hero stands right over a burrow's mouth (within
// BLOCK_PAD px past it either side): nothing gets in or out there.
//
function isBlocked(hole, hero) {
  return hero.live && hero.grounded && hero.floor === hole.floor && Math.abs(hero.x - hole.x) <= hole.half + BLOCK_PAD
}
function isSeen(inst, x, y) {
  return x >= inst.view.left && x <= inst.view.right && y >= inst.view.top && y <= inst.view.bottom
}
//
// Every TEND s the food grows back — every host plant's, every net's
// organic matter, the litter at its spots — and the newcomers' clocks
// run.
//
function tend(inst, dt) {
  inst.tendIn -= dt
  if (inst.tendIn > 0) return
  inst.tendIn += TEND
  const grow = E.regrow
  for (let i = 0; i < inst.hosts.length; i++) Aphid.isPerch(inst.hosts[i]) || (inst.hosts[i].food = Math.min(1, inst.hosts[i].food + grow.plant * TEND))
  for (let i = 0; i < inst.organic.length; i++) inst.organic[i] = Math.min(1, inst.organic[i] + grow.organic * TEND)
  for (let i = 0; i < inst.litter.length; i++) inst.litter[i].amount = Math.min(1, inst.litter[i].amount + grow.litter * TEND)
  clearDead(inst)
  welcome(inst, TEND)
  renewWorms(inst, TEND)
  for (const pen of Layout.LOUSE_PENS) {
    pen.refill && restock(inst, pen)
    pen.isKept && keepStocked(inst, pen)
  }
  clearStrays(inst)
  for (let i = 0; i < inst.tunnels.length; i++) throughTunnel(inst, inst.tunnels[i])
}
//
// A pen always to have its woodlice brought up to its count (see KEPT_TRIES): with a spot
// in it out of sight one of its own gone astray out of sight is set down there, else a new one; with
// none, a new one comes from afar while there are fewer of its own than its count. Those in its
// `kin` pen count as its own; such a pen's are let be wherever they go: they come back by themselves.
//
function keepStocked(inst, pen) {
  const floor = inst.floors.find(f => f.id === pen.on)
  const own = inst.lice.filter(louse => louse.live && !louse.dead && louse.pen && (louse.pen === pen || louse.pen === pen.kin))
  const least = pen.least ?? pen.count
  const astray = own.filter(louse => louse.pen === pen && !pen.kin && (louse.x < pen.x1 - KEPT_NEAR || louse.x > pen.x2 + KEPT_NEAR))
  const lost = astray.filter(louse => louse.den < 0 && !louse.coiled && !isSeen(inst, louse.x, louse.y) && !isEaten(inst, louse))
  for (let i = own.length - astray.length; i < least; i++) {
    const x = unseenIn(inst, pen, floor)
    const most = least + (x === null ? 0 : KEPT_OVER)
    x !== null && lost.length && Woodlouse.remove(lost.pop())
    if (own.filter(louse => louse.live).length >= most) return
    const from = x ?? inst.view.right + KEPT_OFF
    if (x === null && from > pen.from) return
    placeLouse(inst, slotFor(inst, true), { floor: floor.i, x: from, den: -1, pen, isLate: true })
    own.push(inst.lice[inst.lice.length - 1])
  }
}
//
// A spot of a pen out of sight (null: none found).
//
function unseenIn(inst, pen, floor) {
  for (let i = 0; i < KEPT_TRIES; i++) {
    const x = pen.x1 + Math.random() * (pen.x2 - pen.x1)
    if (!isSeen(inst, x, Habitat.topY(floor, x))) return x
  }
  return null
}
function isEaten(inst, louse) {
  return inst.newts.some(newt => newt.tear?.prey === louse)
}
function clearStrays(inst) {
  const strays = inst.lice.filter(louse => louse.live && !louse.dead && !louse.pen && STRAY_FLOORS.includes(inst.floors[louse.floor]?.id))
  if (strays.length <= STRAYS_MOST) return
  const gone = strays.find(louse => louse.den < 0 && !louse.coiled && !isEaten(inst, louse) && !isSeen(inst, louse.x, louse.y))
  gone && Woodlouse.remove(gone)
}
//
// How many of a pen's own woodlice are about in it: out on its floor
// between its ends, down a burrow there that is no pit, or on their way up
// a tunnel into it (not counted, more were sent after them).
//
function liceAbout(inst, pen) {
  return inst.lice.reduce((sum, louse) => sum + (louse.live && louse.pen === pen && (onWayIn(inst, louse) || (louse.x >= pen.x1 && louse.x <= pen.x2 && (louse.den < 0 || !inst.holes[louse.den].pit))) ? 1 : 0), 0)
}
//
// Whether a woodlouse is on a tunnel's way (see isWayIn).
//
function onWayIn(inst, louse) {
  return louse.den >= 0 && isWayIn(inst.holes[louse.den])
}
//
// The pit this frame (see GNAW): whether enough woodlice are down in it,
// those in it told to gnaw, whether any of them is at the roots already
// (`biting`) — and the roots gnawed on, bitten now and then.
//
function gnawPit(inst, dt) {
  const pit = inst.pit
  if (!pit.holes.length) return
  const shut = pit.holes.some(i => inst.holes[i].blocked) && pit.holes.every(i => inst.holes[i].plug || inst.holes[i].blocked)
  const tried = shut && !pit.still && inst.lice.some(louse => louse.live && isInPit(inst, louse) && (louse.gnaw || Woodlouse.hasBumped(louse)))
  let told = 0
  let biters = 0
  let workers = 0
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    louse.gnaw = tried && louse.live && isInPit(inst, louse)
    louse.gnaw && told++
    louse.gnaw && Woodlouse.isAtGnawSpot(louse) && workers++
    louse.gnaw && Woodlouse.isAtRoot(louse) && biters++
  }
  pit.gnawing = told > 0
  told !== pit.crew.length || pit.crew.some(louse => !louse.gnaw) ? gatherCrew(inst) : (pit.waited += workers > 0 ? dt : 0)
  pit.ready = pit.ready || workers === told || pit.waited >= GATHER
  pit.biting = pit.gnawing && pit.ready && workers > 0
  pit.dying = pit.dying && biters > 0 && pit.gnawed < 1
  //
  // None at the roots: the first to come to them bites at its first dip,
  // its gnawing and the eye's jerk begun at once
  //
  biters || (pit.biteIn = 0)
  if (!pit.biting) return
  pit.gnawed = Math.min(1, pit.gnawed + dt / GNAW)
  pit.biteIn -= dt * biters
  for (let i = 0; i < inst.lice.length; i++) inst.lice[i].gnaw && Woodlouse.isAtRoot(inst.lice[i]) && gnawRoot(inst, inst.lice[i], dt)
  if (pit.gnawed < 1) return
  dropLoose(inst)
  inst.onGnawed?.()
}
//
// The roots gnawed through: a bit of them left between two gaps no more than
// LOOSE px apart hangs on nothing — it is bitten away too (once).
//
function dropLoose(inst) {
  if (inst.pit.cleared) return
  inst.pit.cleared = true
  const stands = inst.pit.crew.map(louse => louse.stand).filter(Boolean)
  stands.forEach((a, i) => stands.slice(i + 1).forEach(b => {
    const far = Math.hypot(b.x - a.x, b.y - a.y)
    for (let d = LOOSE_STEP; far <= LOOSE && d < far; d += LOOSE_STEP) inst.onBite?.(a.x + (b.x - a.x) * d / far, a.y + (b.y - a.y) * d / far)
  }))
}
//
// The woodlice told to gnaw in the pit are others than a frame ago: each is
// given its place at the root (standsOf), in the order they lie along the
// way — none has to get past another; with fewer places than woodlice those
// nearest the mouth wait behind —, and they gather anew.
//
function gatherCrew(inst) {
  const pit = inst.pit
  pit.crew = inst.lice.filter(louse => louse.gnaw).sort((a, b) => a.denS - b.denS)
  pit.ready = false
  pit.waited = 0
  pit.crew.forEach(louse => (louse.stand = null))
  const stands = pit.crew.length && pit.nearest ? standsOf(inst, pit.crew[0], pit.crew.length).sort((a, b) => a.s - b.s) : []
  const first = pit.crew.length - stands.length
  stands.forEach((stand, i) => (pit.crew[first + i].stand = stand))
}
//
// Up to `count` places to gnaw the eye's root at from the burrow `louse`
// lies in (see GNAW), far enough from one another: from each place there is,
// those nearest where the way passes the root are taken on in turn — the set
// with the most of them is the one, the nearest of such.
//
function standsOf(inst, louse, count) {
  const hole = inst.holes[louse.den]
  if (hole.gnawS === null) return []
  const spots = []
  for (let s = 0; s <= hole.den.len; s += STAND_STEP) {
    if (Burrow.isFalling(hole, s)) continue
    for (const up of [false, true]) REARS.forEach(rear => addSpot(inst, louse, { s, up, rear }, spots))
  }
  spots.sort((a, b) => a.off - b.off)
  let best = []
  let bestOff = 0
  for (let i = 0; i < spots.length; i++) {
    const taken = takeSpots(spots, spots[i], count)
    const off = taken.reduce((sum, spot) => sum + spot.off, 0)
    if (taken.length < best.length || (taken.length === best.length && off >= bestOff)) continue
    best = taken
    bestOff = off
  }
  return best
}
function takeSpots(spots, first, count) {
  const taken = [first]
  for (let i = 0; i < spots.length && taken.length < count; i++) {
    const spot = spots[i]
    taken.every(other => Math.abs(other.s - spot.s) >= STAND_APART && Math.hypot(other.x - spot.x, other.y - spot.y) >= STAND_FAR) && taken.push(spot)
  }
  return taken
}
//
// A place along the way kept if a root is at a mouth there: where on the
// root, and how far it is from where one's mouth is at the root as the way
// passes that — a place it has
// to rear up at counts as REAR_OFF px farther off a rad, one its mouth falls
// short of the root at as MISS_OFF px a px, one it would lie on the root at
// as BODY_OFF px a point of its back over it (within BODY_REACH px): it gnaws
// with its mouth, its body beside the root.
//
function addSpot(inst, louse, stand, spots) {
  const mouth = Woodlouse.mouthFrom(louse, stand, inst.pit.mouth)
  const root = inst.pit.nearest(mouth.x, mouth.y, STAND_REACH)
  if (!root) return
  let over = 0
  for (let i = 0; i < mouth.xs.length; i++) inst.pit.nearest(mouth.xs[i], mouth.ys[i], BODY_REACH) && over++
  spots.push({ ...stand, x: root.x, y: root.y, off: Math.abs(Math.abs(stand.s - inst.holes[louse.den].gnawS) - Woodlouse.MOUTH_AHEAD) + stand.rear * REAR_OFF + Math.hypot(root.x - mouth.x, root.y - mouth.y) * MISS_OFF + over * BODY_OFF })
}
//
// The errand to one flower's root (`job`: roots.jobs) this frame (see
// ERRAND_FIRST): the next one sent when its time comes; the one on it, at
// the root, chewing at every dip of its head, crunching, biting a piece off
// now and then (heard as a crunch too), till it has gnawed enough — or
// anything has taken it off its errand (then another is sent at once).
//
function gnawFlower(inst, job, dt) {
  const louse = job.louse
  if (!louse) {
    job.wait -= dt
    job.wait <= 0 && sendToRoot(inst, job)
    return
  }
  job.left -= dt
  const over = !louse.live || !Woodlouse.isOnErrand(louse) || louse.floor !== job.floor || job.left <= 0 || job.gnaw <= 0
  if (over) {
    Woodlouse.endErrand(louse)
    job.louse = null
    job.wait = job.gnaw <= 0 ? ERRAND_EVERY + Math.random() * ERRAND_EVERY_RANGE : ERRAND_RETRY
    return
  }
  if (!Woodlouse.isAtRoot(louse)) return
  job.gnaw -= dt
  job.biteIn -= dt
  const dips = Woodlouse.chews(louse)
  const crunch = Woodlouse.crunches(louse, dt, dips)
  if (!dips) return
  const mouth = Woodlouse.mouthSpot(louse, inst.roots.mouth)
  const bites = job.biteIn <= 0
  inst.onChew?.(mouth.x, mouth.y)
  inst.onRootChew?.(job.spot)
  ;(crunch || bites) && inst.onGnaw?.(mouth.x, mouth.y)
  if (!bites) return
  job.biteIn = ROOT_BITE + Math.random() * ROOT_BITE_RANGE
  inst.onRootBite?.(job.spot, mouth.x, mouth.y)
}
//
// A flower's roots to be gnawed at any of its spots by one now and then.
//
function rootJob(inst, spots) {
  return { spots, floor: inst.floors.findIndex(f => f.id === spots[0].on), wait: Math.random() * ERRAND_FIRST, louse: null, spot: null, left: 0, gnaw: 0, biteIn: 0 }
}
//
// The woodlouse nearest one of a flower's humps that can get there sent to
// it (a hump eaten down counts as farther off: EATEN_FAR).
//
function sendToRoot(inst, job) {
  const roots = inst.roots
  job.wait = ERRAND_RETRY
  if (!inst.shown.louse) return
  let best = Infinity
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (louse.floor !== job.floor || !Woodlouse.canRunErrand(louse)) continue
    for (let s = 0; s < job.spots.length; s++) {
      const spot = job.spots[s]
      const far = Math.abs(spot.x - louse.x) + roots.eaten(spot) * EATEN_FAR
      if (far >= best || !isOpenSpot(inst, louse, spot)) continue
      best = far
      job.louse = louse
      job.spot = spot
    }
  }
  if (!job.louse) return
  job.left = Math.abs(job.spot.x - job.louse.x) / ERRAND_PACE + ERRAND_SPARE
  job.gnaw = ERRAND_GNAW + Math.random() * ERRAND_GNAW_RANGE
  job.biteIn = ROOT_BITE
  Woodlouse.setErrand(job.louse, job.spot)
}
//
// Whether a louse can be sent to a spot: near enough, able to walk there,
// its way not barred, no other lying on it.
//
function isOpenSpot(inst, louse, spot) {
  const roots = inst.roots
  if (Math.abs(spot.x - louse.x) > ERRAND_REACH || !Woodlouse.canReach(louse, inst.floors[louse.floor], spot.x) || roots.barred?.(spot.on, Math.min(louse.x, spot.x), Math.max(louse.x, spot.x))) return false
  return !inst.lice.some(other => other !== louse && other.live && other.floor === louse.floor && Math.abs(other.x - spot.x) < SPOT_TAKEN)
}
//
// Whether a point lies outside a world box.
//
function isOutside(box, x, y) {
  return x < box.x1 || x > box.x2 || y < box.y1 || y > box.y2
}
//
// A woodlouse at the roots, this frame: all it does to them it does as
// its head dips to them (Woodlouse.chews) and at its mouth there
// (Woodlouse.mouthSpot) — a chew at every dip, a crunch when one of its
// own is due, and the pit's next bite, if that is due (the first of them
// to dip takes it; the bite after it drawn anew). Taken at any moment
// and off the front of its back, pieces went out of the root over its
// lifted head.
//
function gnawRoot(inst, louse, dt) {
  const pit = inst.pit
  const dips = Woodlouse.chews(louse)
  const crunch = Woodlouse.crunches(louse, dt, dips)
  if (!dips) return
  Woodlouse.mouthSpot(louse, pit.mouth)
  inst.onChew?.(pit.mouth.x, pit.mouth.y)
  crunch && inst.onGnaw?.(pit.mouth.x, pit.mouth.y)
  if (pit.biteIn > 0) return
  pit.biteIn = BITE_EVERY + Math.random() * BITE_EVERY_RANGE
  pit.dying = pit.gnawed >= 1 - PIT_THROES / GNAW && pit.gnawed < 1
  inst.onBite?.(pit.mouth.x, pit.mouth.y)
}
function isInPit(inst, louse) {
  return louse.den >= 0 && inst.holes[louse.den].pit
}
//
// One more woodlouse up a tunnel for its pen while that is short of them
// (see TUNNEL_EVERY).
//
function throughTunnel(inst, tunnel) {
  const hole = inst.holes[tunnel.den]
  const pen = penOf(inst, hole)
  const full = pen && (liceAbout(inst, pen) >= pen.count || isCrowded(inst, pen))
  if (!pen || full) {
    tunnel.wait = pen?.every ?? TUNNEL_EVERY
    return
  }
  tunnel.wait -= TEND
  if (tunnel.wait > 0) return
  tunnel.wait = pen.every ?? TUNNEL_EVERY
  placeLouse(inst, slotFor(inst, true), { floor: hole.floor, x: hole.x, den: tunnel.den, fromOut: true, pen })
}
//
// The woodlice's pen a hole lies in (undefined: none).
//
function penOf(inst, hole) {
  return Layout.LOUSE_PENS.find(p => p.on === inst.floors[hole.floor].id && hole.x >= p.x1 && hole.x <= p.x2)
}
//
// The pen whose room a kept woodlouse lies in (undefined: none).
//
function roomAt(inst, was) {
  return Layout.LOUSE_PENS.find(p => p.room && p.on === inst.floors[was.floor].id && was.x >= p.room.x1 && was.x <= p.room.x2)
}
//
// The hero has come into a pen whose woodlice waited for him (Layout.LOUSE_PENS `waitAt`): from now on
// they go about all of it.
//
function comeTo(inst) {
  for (let i = 0; i < Layout.LOUSE_PENS.length; i++) {
    const pen = Layout.LOUSE_PENS[i]
    if (!pen.waitAt || inst.cameTo.has(pen) || inst.floors[inst.hero.floor].id !== pen.on || inst.hero.x < pen.x1 || inst.hero.x > pen.x2) continue
    inst.cameTo.add(pen)
    inst.lice.forEach(louse => louse.pen === pen && Woodlouse.keepWithin(louse, pen))
  }
}
//
// Where a woodlouse new in such a pen stands till then: the first of its places no other has (null: none, or he has come).
//
function postIn(inst, pen) {
  if (!pen.waitAt || inst.cameTo.has(pen)) return null
  const at = pen.waitAt.find(x => !inst.lice.some(louse => louse.live && louse.pen === pen && louse.post && x > louse.post.x1 && x < louse.post.x2))
  return at === undefined ? null : { x1: at - POST_HALF, x2: at + POST_HALF }
}
//
// Whether a pen (Layout.LOUSE_PENS `room`, `most`) has as many woodlice as
// it may: its own wherever they are now (they crawl back, or the
// stalk-eye flings them back), and any other alive on its floor in its
// room — no newcomer comes into it then.
//
function isCrowded(inst, pen) {
  if (!pen?.room) return false
  const floor = inst.floors.findIndex(f => f.id === pen.on)
  let count = 0
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    louse.live && !louse.dead && (louse.pen === pen || (louse.floor === floor && louse.x >= pen.room.x1 && louse.x <= pen.room.x2)) && count++
  }
  return count >= pen.most
}
//
// A pen kept stocked (Layout.LOUSE_PENS `refill`) with none of its own
// left alive (all eaten) while the hero has not gone past its stalk-eye:
// the woodlouse nearest that on its left, out on the pen's floor, is
// moved into it — it crawls there, and the stalk-eye it passes catches it
// and flings it on into its pen (see Woodlouse.fling).
//
function restock(inst, pen) {
  const floor = inst.floors.find(f => f.id === pen.on)
  if ((inst.hero.live && inst.hero.x > pen.refill) || pennedLice(inst, pen) > 0) return
  let best = null
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (!louse.live || louse.den >= 0 || louse.coiled || louse.floor !== floor.i || louse.x >= pen.refill) continue
    best = !best || louse.x > best.x ? louse : best
  }
  best && Woodlouse.keepWithin(best, pen)
}
//
// When an animal's next thought is due: sooner in sight than out of it,
// each a little off the others. Returns the seconds since its last one
// (0: not due yet).
//
function due(inst, animal, think, seen) {
  if (inst.time < animal.thinkAt) return 0
  const since = inst.time - animal.thoughtAt
  animal.thoughtAt = inst.time
  animal.thinkAt = inst.time + think[seen ? 0 : 1] * (1 + (Math.random() - HALF) * THINK_SPREAD)
  return since
}
//
// How long to move an animal by this frame: the frame's time in sight;
// out of sight nothing until it thinks, then all the time gone since.
//
function stride(animal, dt, seen, thought) {
  if (seen) {
    const all = dt + animal.lag
    animal.lag = 0
    return all
  }
  animal.lag += dt
  if (!thought) return 0
  const all = animal.lag
  animal.lag = 0
  return all
}
function runAphid(inst, aphid, dt) {
  const seen = isSeen(inst, aphid.x, aphid.y)
  const since = due(inst, aphid, THINK.aphid, seen)
  since > 0 && Aphid.think(aphid, since, isAphidScared(inst, aphid))
  const move = stride(aphid, dt, seen, since > 0)
  move > 0 && Aphid.onUpdate(aphid, move, seen)
}
//
// Something big right by an aphid: the hero, a walking woodlouse, a newt.
//
function isAphidScared(inst, aphid) {
  const hero = inst.hero
  if (hero.live && Math.abs(hero.x - aphid.x) < APHID_SCARE && Math.abs(hero.y - aphid.y) < APHID_SCARE) return true
  for (let i = 0; i < inst.lice.length; i++) if (Woodlouse.isAbout(inst.lice[i]) && Aphid.isWithin(aphid, inst.lice[i].x, inst.lice[i].y, APHID_SCARE)) return true
  for (let i = 0; i < inst.newts.length; i++) if (Newt.isAbout(inst.newts[i]) && Aphid.isWithin(aphid, inst.newts[i].x, inst.newts[i].y, APHID_SCARE)) return true
  return false
}
function runWorm(inst, worm, dt) {
  const seen = isSeen(inst, worm.x, worm.y)
  const since = due(inst, worm, THINK.worm, seen)
  if (since > 0) {
    Worm.think(worm, since, inst, isWormCrowded(inst, worm))
    feedWorm(inst, worm, since)
  }
  const move = stride(worm, dt, seen, since > 0)
  move > 0 && Worm.onUpdate(worm, move)
}
//
// Something big moving right by a worm's bare body: the hero, a newt on
// the run (one that stands still it cannot know of).
//
function isWormCrowded(inst, worm) {
  if (worm.bare <= 0) return false
  const hero = inst.hero
  if (hero.live && hero.floor === worm.floor && Math.abs(hero.x - worm.x) < WORM_CROWD) return true
  for (let i = 0; i < inst.newts.length; i++) if (Newt.isAbout(inst.newts[i]) && inst.newts[i].speed > 0 && inst.newts[i].floor === worm.floor && Math.abs(inst.newts[i].x - worm.x) < WORM_CROWD) return true
  return false
}
//
// A worm feeds: down in its net on the soil's organic matter, lying out
// on the litter within its reach.
//
function feedWorm(inst, worm, dt) {
  const diet = E.diet.worm
  if (worm.bare <= 0) {
    const bite = Math.min(inst.organic[worm.index], WORM_BITE * dt)
    inst.organic[worm.index] -= bite
    worm.energy = Math.min(1, worm.energy + bite * diet.organic)
    return
  }
  const litter = litterNear(inst, worm.floor, worm.x, WORM_REACH)
  if (!litter) return
  const bite = Math.min(litter.amount, LITTER_BITE * dt)
  litter.amount -= bite
  worm.energy = Math.min(1, worm.energy + bite * diet.litter)
}
//
// A woodlouse at a worm lying out (see WORM_SCENT): one sent to it; the one
// on it, its jaws on the worm's front end, holding it there, nibbling a
// little off it now and then and following it as that grows shorter.
//
function nibbleWorm(inst, worm, dt) {
  const meal = worm.meal
  const louse = meal.louse
  const out = worm.live && inst.shown.worm && Worm.isBare(worm) && !isHunted(inst, worm)
  if (!louse) {
    out && Worm.isOut(worm) && sendToWorm(inst, worm)
    return
  }
  if (!out || !louse.live || !Woodlouse.isOnErrand(louse)) {
    Woodlouse.endErrand(louse)
    meal.louse = null
    return
  }
  meal.spot.x = worm.x - meal.spot.dir * NIBBLE_REACH
  if (!Woodlouse.isAtRoot(louse)) return
  Worm.seize(worm)
  meal.biteIn -= dt
  if (!Woodlouse.chews(louse)) return
  const mouth = Woodlouse.mouthSpot(louse, inst.roots.mouth)
  inst.onChew?.(mouth.x, mouth.y)
  if (meal.biteIn > 0) return
  meal.biteIn = NIBBLE_EVERY
  const { from, to } = Worm.bitten(worm, NIBBLE)
  Woodlouse.feed(louse, E.diet.louse.worm * (to - from))
  Blood.spill(inst.blood, worm.x, worm.y, NIBBLE_BLOOD)
  worm.left > 0 || loseWorm(inst, worm)
}
//
// The nearest woodlouse that can walk to a worm lying out sent to its front
// end, to face it from beyond it.
//
function sendToWorm(inst, worm) {
  const spot = worm.meal.spot
  const floor = inst.floors[worm.floor]
  const way = Worm.wayOf(worm)
  const x = worm.x + way * NIBBLE_REACH
  let best = WORM_SCENT
  let louse = null
  for (let i = 0; i < inst.lice.length; i++) {
    const other = inst.lice[i]
    const d = Math.abs(other.x - x)
    if (d >= best || other.floor !== worm.floor || !Woodlouse.canRunErrand(other) || !Woodlouse.canReach(other, floor, x)) continue
    best = d
    louse = other
  }
  if (!louse || !inst.shown.louse) return
  spot.x = x
  spot.dir = -way
  worm.meal.louse = louse
  worm.meal.biteIn = NIBBLE_EVERY
  Woodlouse.setErrand(louse, spot)
}
//
// Whether a newt is after a worm (wormFor).
//
function isHunted(inst, worm) {
  return inst.newts.some(newt => newt.worm === worm)
}
//
// The fullest litter spot of a floor within reach of x; null for none.
//
function litterNear(inst, floor, x, reach) {
  let best = null
  for (let i = 0; i < inst.litter.length; i++) {
    const litter = inst.litter[i]
    if (litter.floor !== floor || Math.abs(litter.x - x) > reach || litter.amount <= LITTER_SHOWN) continue
    best = !best || Math.abs(litter.x - x) < Math.abs(best.x - x) ? litter : best
  }
  return best
}
function runLouse(inst, louse, dt) {
  Woodlouse.markFrame(louse)
  const busy = Woodlouse.isOnErrand(louse)
  ;(busy || Woodlouse.isBall(louse)) && inst.spurned.set(louse, Math.max(inst.spurned.get(louse) ?? 0, inst.time + (busy ? LOUSE_SPURN_BUSY : LOUSE_SPURN)))
  const seen = isSeen(inst, louse.x, louse.y)
  Woodlouse.girth(louse) <= 0 && heroCharges(inst, louse) && (louse.thinkAt = Math.min(louse.thinkAt, inst.time))
  const since = due(inst, louse, THINK.louse, seen)
  if (since > 0) {
    Woodlouse.think(louse, since, senseLouse(inst, louse), inst)
    louse.atFood && feedLouse(inst, louse)
  }
  //
  // One of a ramp's (`kin`) rolls on and flies over the lake frame by frame out of sight too: in a
  // big step it would come down short of the far bank.
  //
  const move = stride(louse, dt, seen || Boolean(louse.pen?.kin && Woodlouse.isOnTheRoll(louse)), since > 0)
  move > 0 && Woodlouse.onUpdate(louse, move, inst, seen)
  const thud = Woodlouse.thudOf(louse)
  thud > 0 && seen && inst.shown.louse && inst.onThud?.(louse.x, louse.y, thud)
}
//
// Once the balls have parted: one that moved by itself held short of the
// glowing pool and of the mound over the shaft.
//
function holdLouse(inst, louse) {
  const floor = inst.floors[louse.floor] ?? null
  Woodlouse.keepOffGlowPool(louse, floor)
  Woodlouse.keepBehindRidge(louse, floor)
}
//
// What a woodlouse knows: the nearest thing that would eat or trample it
// — a newt on its floor, the climber, the hero running right at it —
// and the nearest food on its floor.
//
function senseLouse(inst, louse) {
  const told = inst.told
  const hero = inst.hero
  const beast = inst.beast
  const busy = Woodlouse.isOnErrand(louse)
  told.threat = false
  told.threatD = Infinity
  for (let i = 0; i < inst.newts.length; i++) {
    const newt = inst.newts[i]
    if (busy && newt.speed <= 0) continue
    Newt.isAbout(newt) && newt.floor === louse.floor && Math.abs(newt.y - louse.y) < LOUSE_SENSE_UP && threatAt(told, newt.x, Math.abs(newt.x - louse.x), busy ? LOUSE_SENSE_BUSY : LOUSE_SENSE)
  }
  beast.live && threatAt(told, beast.x, Math.hypot(beast.x - louse.x, beast.y - louse.y), LOUSE_BEAST)
  heroCharges(inst, louse) && threatAt(told, hero.x, Math.abs(hero.x - louse.x), LOUSE_TRAMPLE)
  told.foodX = NaN
  let near = LOUSE_FOOD
  for (let i = 0; i < inst.litter.length; i++) {
    const litter = inst.litter[i]
    const d = Math.abs(litter.x - louse.x)
    if (litter.floor !== louse.floor || litter.amount <= LITTER_BITE || d >= near) continue
    near = d
    told.foodX = litter.x
  }
  for (let i = 0; i < inst.aphids.length; i++) {
    const aphid = inst.aphids[i]
    const d = Math.abs(aphid.x - louse.x)
    if (!aphid.live || aphid.floor !== louse.floor || d >= near || !isInReach(inst, aphid)) continue
    near = d
    told.foodX = aphid.x
  }
  return told
}
//
// Whether the hero runs right at a woodlouse on its floor, within
// LOUSE_TRAMPLE px of it. One on its feet then thinks at once (runLouse),
// not at its next thought: between two thoughts he ran farther than that,
// stood in it by the time it curled up, and its ball came out of him at a
// leap.
//
function heroCharges(inst, louse) {
  const hero = inst.hero
  const dx = louse.x - hero.x
  return hero.live && hero.floor === louse.floor && Math.abs(hero.vx) > LOUSE_TRAMPLE_SPEED && dx * hero.vx > 0 && Math.abs(dx) <= LOUSE_TRAMPLE
}
function threatAt(told, x, d, within) {
  if (d > within || d >= told.threatD) return
  told.threat = true
  told.threatX = x
  told.threatD = d
}
//
// Whether an aphid sits low enough for a walker on the floor to reach.
//
function isInReach(inst, aphid) {
  return aphid.y >= Habitat.topY(inst.floors[aphid.floor], aphid.x) - REACH_UP
}
//
// A woodlouse at its food: an aphid within its reach, else the litter.
//
function feedLouse(inst, louse) {
  const diet = E.diet.louse
  for (let i = 0; i < inst.aphids.length; i++) {
    const aphid = inst.aphids[i]
    if (!aphid.live || !inst.shown.louse || !inst.shown.glowAphid || aphid.floor !== louse.floor || Math.abs(aphid.x - louse.x) > LITTER_REACH * HALF || !isInReach(inst, aphid)) continue
    Aphid.remove(aphid)
    return Woodlouse.feed(louse, diet.aphid)
  }
  const litter = litterNear(inst, louse.floor, louse.x, LITTER_REACH)
  if (!litter) return Woodlouse.feed(louse, 0)
  litter.amount -= LITTER_BITE
  Woodlouse.feed(louse, diet.litter)
}
function runNewt(inst, newt, dt) {
  const seen = isSeen(inst, newt.x, newt.y)
  //
  // A woodlouse on its back takes it off the hero this very frame, not at
  // its next thought: he was bitten in between.
  //
  const flipped = Newt.isAbout(newt) && Boolean(flippedNear(inst, newt))
  flipped && newt.heroPrey && (newt.thinkAt = 0)
  const since = due(inst, newt, THINK.newt, seen)
  if (since > 0) {
    Newt.think(newt, since, senseNewt(inst, newt), inst)
    newt.heroPrey = inst.told.prey === inst.hero
    newt.chase = inst.told.preyKind === PREY.RUNNER && inst.told.prey && !newt.bite ? inst.told.prey : null
    newt.bite && settleBite(inst, newt)
    seen && inst.shown.blindNewt && flinchAtHoppers(inst, newt)
  }
  const move = stride(newt, dt, seen, since > 0)
  move > 0 && Newt.onUpdate(newt, move, inst, seen)
  newt.tear && tearOn(inst, newt, dt)
  quarrel(inst, newt, dt)
  newt.jerkAt && Newt.lunged(newt) && settleLunge(inst, newt)
  Newt.clearStones(newt)
  Newt.isAbout(newt) && newt.run < 0 && layStones(inst, newt, dt)
  const hunts = !flipped && Newt.isAbout(newt) && mayBite(inst, newt)
  hunts && gapeAtHero(inst, newt)
  hunts && newt.heroPrey && Newt.isHunting(newt) && noseOnHero(inst, newt) && Newt.startBite(newt)
  Newt.snapped(newt) && !inst.biter && hunts && newt.heroPrey && (noseOnHero(inst, newt) || touchesHero(inst, newt)) && biteHero(inst, newt)
  newt.chase && chaseRunner(inst, newt)
  newt.flipped && !newt.tear && seen && snoutOn(inst, newt, newt.flipped, dt)
  Newt.chewed(newt) && Newt.holding(newt) && inst.onCrunch?.(newt.x, newt.y, CHEW_CRUNCH, newt.mouthful.bit === MOUTHFUL[PREY.LOUSE].bit)
  seen && inst.shown.blindNewt && Newt.heardStep(newt, inst.time) && inst.onStep?.(newt.x, newt.y, newt.speed)
  Newt.hisses(newt) && seen && inst.shown.blindNewt && inst.onHiss?.(newt.x, newt.y)
}
//
// A newt's nose has come onto the hero it hunts (checked every frame, not
// only when it thinks — he moves fast): it bites, and he dies — only one
// that went for him (heroPrey): its jaws snapping at something else by
// him do not kill him. Bitten once (biter, till forgetBiter), he is not
// bitten again: a second newt's jaws snapping shut the same moment would
// take the first one's place as the biter of a hero already dead.
//
function biteHero(inst, newt) {
  newt.heroPrey = false
  inst.biter = newt
  Newt.bitHero(newt)
  const nose = Newt.noseOf(newt)
  inst.onBiteHero?.(nose.x, nose.y, newt.xs[Math.round((newt.xs.length - 1) * NECK_AT)])
}
//
// What a newt out in the cave knows (in a burrow, nothing — but a pen's
// newt the hero stepping into its pen, or running or jumping by it (see
// PEN_ALARM): told.call; any, a woodlouse thrown
// on its back near by, or a worm lying out: told.flipX): the hero on its body
// (a pen's newt: in its pen), what its head touches, a woodlouse thrown
// on its back near by; else where the ground last shook — the climber's
// hand as a danger, anything else (the hero's tread too) as a spot worth
// going to.
//
function senseNewt(inst, newt) {
  const told = inst.told
  told.danger = false
  told.rival = null
  told.prey = null
  told.easy = false
  told.sure = false
  told.waits = false
  told.touch = false
  told.contact = false
  told.quiet = false
  told.want = 0
  told.call = Boolean(newt.pen) && (heroInPen(inst, newt) || inst.time < inst.penAlarms[Layout.NEWT_PENS.indexOf(newt.pen)])
  told.callX = inst.hero.x
  newt.worm = wormFor(inst, newt)
  told.flipX = newt.den >= 0 ? (flippedNear(inst, newt) ?? newt.worm ?? leftoverOf(inst, newt))?.x ?? NaN : NaN
  if (!Newt.isAbout(newt)) return told
  feelFor(inst, newt, told)
  told.danger || findRival(inst, newt, told)
  inst.shown.blindNewt || forgetPrey(told)
  return told
}
//
// Another newt on its floor, if it knows of it: felt close by.
//
function findRival(inst, newt, told) {
  for (let i = 0; i < inst.newts.length; i++) {
    const other = inst.newts[i]
    if (other === newt || !Newt.isAbout(other) || other.floor !== newt.floor) continue
    const d = Math.hypot(other.x - newt.x, other.y - newt.y)
    if (d > RIVAL_FEEL) continue
    told.rival = other
    return
  }
}
//
// A newt going for another one has reached it — its mouth on the other's
// body: it bites, blood flies, and the two run apart.
//
function settleFight(inst, newt) {
  const rival = Newt.rivalOf(newt)
  if (!rival || !Newt.isAbout(newt) || !Newt.isAbout(rival) || rival.floor !== newt.floor || !touches(newt.x, newt.y, rival)) return
  Blood.spill(inst.blood, newt.x, newt.y, FIGHT_BLOOD)
  Newt.scatter(newt, rival.x, inst)
  Newt.scatter(rival, newt.x, inst)
  inst.onFight?.(newt.x, newt.y)
}
function touches(x, y, newt) {
  for (let i = 0; i < newt.xs.length; i++) if (Math.hypot(newt.xs[i] - x, newt.ys[i] - y) <= FIGHT_REACH) return true
  return false
}
//
// The newts the climber holds bleed from their wounds while it is seen
// to hold them.
//
function bleedHeld(inst) {
  for (let i = 0; i < inst.beings.length; i++) {
    const held = inst.beings[i].prey.held
    if (!held || held.louse || held.bittenAt < 0 || inst.time - held.bittenAt > BLEED || inst.time - held.woundAt > WOUND_SEEN || inst.time < held.dripAt) continue
    held.dripAt = inst.time + DRIP_EVERY
    Blood.drip(inst.blood, held.woundX, held.woundY, true)
  }
}
//
// The wounds of fangs drip from the animals' middles, slower and slower
// (see WOUND_DRIP); one clotted, or of an animal gone, is let go of.
//
function bleedWounds(inst, dt) {
  for (let i = inst.wounds.length - 1; i >= 0; i--) {
    const cut = inst.wounds[i]
    cut.in -= dt
    if (cut.in <= 0) {
      Blood.drip(inst.blood, cut.animal.x, cut.animal.y, false, cut.kind)
      cut.every *= WOUND_SLOWER
      cut.in = cut.every
      cut.left--
    }
    const gone = cut.animal.gone || cut.animal.live === false
    ;(gone || cut.left <= 0) && inst.wounds.splice(i, 1)
  }
}
//
// A burrow as the world starts: no newt lodged in it, nothing plugging it
// nor lying in it.
//
function freeHole(hole) {
  hole.lodge.who = null
  hole.plug = null
  hole.blocked = false
  hole.choked = false
  hole.chokeS = 0
  hole.room = Infinity
}
//
// Whether a newt minds the hero at all: it is shown, he is about.
//
function mindsHero(inst) {
  return inst.shown.blindNewt && inst.hero.live
}
//
// Whether a newt may bite the hero now: it minds him, and he may be
// bitten (not safe after coming back from a death) — hungry or not.
//
function huntsHero(inst) {
  return mindsHero(inst) && inst.hero.prey
}
//
// Whether this newt may bite him now: not while it eats (it tears at its prey, or chews).
//
function mayBite(inst, newt) {
  return huntsHero(inst) && !newt.tear && !Newt.isFeeding(newt)
}
//
// A step or a landing of the hero's at x on a floor (its index): by a
// newts' pen, its newt hears it (see PEN_ALARM).
//
function alarmPen(inst, x, floor) {
  Layout.NEWT_PENS.forEach((pen, i) => {
    const hears = floor >= 0 && pen.hear > 0 && inst.floors[floor].id === pen.on && x >= pen.x1 - pen.hear && x <= pen.x2 + pen.hear
    hears && (inst.penAlarms[i] = inst.time + PEN_ALARM)
  })
}
//
// Whether the hero stands on a pen's newt's floor in its pen (or in the part of it that one guards).
//
function heroInPen(inst, newt) {
  const hero = inst.hero
  const own = newt.pen.guard ?? newt.pen
  return hero.live && hero.floor === newt.floor && hero.x >= own.x1 && hero.x <= own.x2
}
//
// A pen's newt with the hero in its pen: he is its prey, before anything
// else, and it fears him not (told.contact).
//
function guardAgainst(inst, newt, told) {
  told.contact = true
  tellHero(inst, newt, told)
}
//
// The hero on a newt's body: it turns on him to bite him, hungry or not
// (told.contact; with a woodlouse on its back about it heeds him not:
// goForFlipped). Whether he is on it and it heeds him.
//
function heroOnIt(inst, newt, told) {
  if (!mayBite(inst, newt) || !touchesHero(inst, newt)) return false
  told.contact = true
  tellHero(inst, newt, told)
  return true
}
//
// A newt turned on the hero over a start (Newt.isAngry): he is its prey
// on its floor, near or far, while he may be bitten. Whether it goes for
// him.
//
function angry(inst, newt, told) {
  if (!Newt.isAngry(newt) || !mayBite(inst, newt) || inst.hero.floor !== newt.floor) return false
  told.contact = true
  tellHero(inst, newt, told)
  return true
}
//
// The hero close by a newt out of a pen (within HERO_NEAR px of it, on
// its floor) — keeping still or not: it turns on him. Whether he is near
// it and it heeds him.
//
function heroNear(inst, newt, told) {
  const hero = inst.hero
  if (!mayBite(inst, newt) || newt.pen || hero.floor !== newt.floor || Math.hypot(hero.x - newt.x, hero.feet - newt.y) > HERO_NEAR) return false
  told.contact = true
  tellHero(inst, newt, told)
  return true
}
//
// Any part of a newt's body (every TOUCH_EVERY point of its spine) in the
// hero's box: it feels him, whether
// he moves or not.
//
function touchesHero(inst, newt, hero = inst.hero) {
  for (let i = 0; i < newt.xs.length; i += TOUCH_EVERY) {
    if (Math.abs(newt.xs[i] - hero.x) <= HERO_HALF_W + TOUCH_PAD && newt.ys[i] >= hero.feet - HERO_TALL - TOUCH_PAD && newt.ys[i] <= hero.feet + TOUCH_PAD) return true
  }
  return false
}
//
// A newt that would bite the hero opens its mouth as its nose closes in
// on where it would aim (HERO_BITE_UP px over his feet): from GAPE_FROM
// px off him on, the nearer the wider; farther, it is shut.
//
function gapeAtHero(inst, newt) {
  const hero = inst.hero
  const nose = Newt.noseOf(newt)
  const d = Math.max(0, Math.abs(nose.x - hero.x) - HERO_HALF_W)
  Newt.gapeAt(newt, Math.max(0, 1 - Math.max(d, Math.abs(nose.y - (hero.feet - HERO_BITE_UP)) - HERO_BITE_UP) / GAPE_FROM))
}
//
// A newt's nose on the hero's box (within NOSE_TOUCH px of it): it bites.
//
function noseOnHero(inst, newt) {
  const hero = inst.hero
  const nose = Newt.noseOf(newt)
  return Math.abs(nose.x - hero.x) <= HERO_HALF_W + NOSE_TOUCH && nose.y >= hero.feet - HERO_TALL && nose.y <= hero.feet + NOSE_TOUCH
}
//
// The hero as the newt's prey: the best there is, his feet where it goes,
// its nose aimed HERO_BITE_UP px over them.
//
function tellHero(inst, newt, told) {
  const hero = inst.hero
  told.want = WANT.hero
  told.prey = hero
  told.preyKind = PREY.HERO
  told.preyX = hero.x
  told.preyY = hero.feet - HERO_BITE_UP
  told.touch = noseOnHero(inst, newt)
}
function feelFor(inst, newt, told) {
  const flipped = flippedNear(inst, newt)
  if (flipped) return goForFlipped(inst, newt, told, flipped)
  if (told.call && mayBite(inst, newt)) return guardAgainst(inst, newt, told)
  angry(inst, newt, told) || heroOnIt(inst, newt, told) || heroNear(inst, newt, told)
  if (newt.worm && !told.prey) return goForWorm(inst, newt, told)
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (!inst.shown.louse || !Woodlouse.isAbout(louse)) continue
    Woodlouse.isHelpless(louse) ? spotLouse(inst, told, newt, louse) : spotWalker(inst, told, newt, louse)
  }
  for (let i = 0; i < inst.aphids.length; i++) {
    const aphid = inst.aphids[i]
    aphid.live && inst.shown.glowAphid && aphid.floor === newt.floor && isInReach(inst, aphid) && spot(told, newt, aphid, PREY.APHID, aphid.x, aphid.y, false)
  }
  for (let i = 0; i < inst.runners.length; i++) {
    const runner = inst.runners[i]
    inst.shown.runner && isCatchable(runner, newt.floor) && spot(told, newt, runner, PREY.RUNNER, runner.pos.x, runner.pos.y, false)
  }
  for (let i = 0; i < inst.hoppers.length; i++) spotHopper(inst, told, newt, inst.hoppers[i])
  const shaken = told.contact ? false : feltDanger(inst, newt, told)
  if (!shaken || told.danger || told.prey) return
  told.prey = inst.felt
  told.preyKind = PREY.SPOT
  told.preyX = inst.felt.x
  told.quiet = true
}
//
// A woodlouse on its back: the newt's prey before anything else
// (see FLIP_LIE; out of its pen, for a pen's newt) — nothing is a danger to
// it then (told.sure), what shakes the ground is let go by.
//
function goForFlipped(inst, newt, told, louse) {
  spotLouse(inst, told, newt, louse, true)
  told.sure = told.prey === louse
  told.waits = freeEnd(inst, newt, louse) === null && Math.abs(Newt.noseOf(newt).x - louse.x) <= QUARREL.near
  newt.feltAt = inst.time
}
//
// A worm lying out it can get to (see WORM_HEAR): its prey as such a
// woodlouse is.
//
function goForWorm(inst, newt, told) {
  spot(told, newt, newt.worm, PREY.WORM, newt.worm.x, newt.worm.y, true)
  feltDanger(inst, newt, told)
}
//
// The worm lying out a newt goes for: the one it went for last while that
// still lies out, else the nearest on its floor it can get to (in its pen,
// kept in one) that no other newt is after; null: none.
//
function wormFor(inst, newt) {
  const floor = inst.floors[newt.floor]
  let best = null
  let near = WORM_HEAR
  for (let i = 0; i < inst.worms.length && floor; i++) {
    const worm = inst.worms[i]
    const d = Math.abs(worm.x - newt.x)
    if (!worm.live || !inst.shown.worm || !Worm.isBare(worm) || worm.floor !== newt.floor) continue
    if (worm === newt.worm) return worm
    if (!Worm.isOut(worm) || d >= near || (newt.pen && (worm.x < newt.pen.x1 || worm.x > newt.pen.x2)) || !Newt.canGo(newt, floor, worm.x) || isHunted(inst, worm)) continue
    best = worm
    near = d
  }
  return best
}
//
// What a newt feels through the ground since it last felt (inst.felt):
// the climber's hand hard enough is danger (the hero's tread never is: it
// hunts him). Whether anything shook.
//
function feltDanger(inst, newt, told) {
  const shaken = Sense.felt(inst.tremors, inst.time, newt.floor, newt.x, newt.feltAt, FEEL, Sense.SRC.NEWT, inst.felt)
  newt.feltAt = inst.time
  if (!shaken || inst.felt.src !== Sense.SRC.BEAST || inst.felt.power < FEEL_BEAST) return shaken
  told.danger = true
  told.dangerX = inst.felt.x
  return shaken
}
//
// One thing a newt might eat, weighed against what it already knows of
// (never one out of its pen, kept in one — unless `free`: a woodlouse on
// its back): by touch only if its head is on it, unless it knows of it
// all the same (`heard`); the more it is wanted and the nearer, the
// better — within bite once its nose is on it.
//
function spot(told, newt, prey, kind, x, y, heard, free = false) {
  if (!free && newt.pen && (x < newt.pen.x1 || x > newt.pen.x2)) return
  const d = Math.hypot(x - newt.x, y - newt.y)
  const near = d <= (kind === PREY.APHID ? TOUCH + REACH_UP : TOUCH)
  if (!heard && !near) return
  const want = WANT[kind] / (1 + d / WANT_FAR)
  if (want <= told.want) return
  const nose = Newt.noseOf(newt)
  told.want = want
  told.prey = prey
  told.preyKind = kind
  told.easy = kind === PREY.LOUSE || kind === PREY.WORM
  told.preyX = x
  told.preyY = y
  told.touch = kind === PREY.LOUSE || kind === PREY.HOPPER || kind === PREY.WORM ? reachesLouse(nose, x, y) : Math.hypot(x - nose.x, y - nose.y) <= biteReach(kind)
}
//
// Whether a newt's nose is on a woodlouse's bite spot (x, y): see
// LOUSE_BITE, LOUSE_DIP.
//
function reachesLouse(nose, x, y) {
  return Math.abs(x - nose.x) <= LOUSE_BITE && Math.abs(y - nose.y) <= LOUSE_DIP
}
//
// How near its nose must come to a kind of prey's spot to bite it.
//
function biteReach(kind) {
  return kind === PREY.RUNNER ? RUNNER_BITE : NOSE_TOUCH
}
//
// A woodlouse on its back as a newt's prey: where its jaws go for it
// (Woodlouse.biteSpot: the end free for it, the nearer one if none is) — known by touch, or, near enough, without it (hearsFlip);
// `free`: even out of a pen's newt's pen.
//
function spotLouse(inst, told, newt, louse, free = false) {
  const at = Woodlouse.biteSpot(louse, inst.biteAt, freeEnd(inst, newt, louse) ?? nearEnd(inst, newt, louse))
  spot(told, newt, louse, PREY.LOUSE, at.x, at.y, hearsFlip(newt, louse), free)
}
//
// A woodlouse walking out in the cave as a newt's prey (see LOUSE_SEEN):
// on its floor, not a ball, not spurned.
//
function spotWalker(inst, told, newt, louse) {
  if (Woodlouse.isBall(louse) || inst.time < (inst.spurned.get(louse) ?? -Infinity)) return
  if (louse.floor !== newt.floor || Math.abs(louse.x - newt.x) > LOUSE_SEEN) return
  spot(told, newt, louse, PREY.LOUSE, louse.x, louse.y, true)
}
//
// A grasshopper as a newt's prey (see HOPPER_HEAR): lying dead, or alive
// and still, on the newt's own floor — where its jaws go for it (the end
// of what is left of it).
//
function spotHopper(inst, told, newt, hopper) {
  const dead = Hopper.isHelpless(hopper)
  if ((!dead && !Hopper.isCatchable(hopper)) || Habitat.near(hopper.x, hopper.y, HOPPER_FLOOR) !== newt.floor) return
  const at = Hopper.biteSpot(hopper, inst.biteAt)
  const isLeftover = leftoverOf(inst, newt) === hopper
  spot(told, newt, hopper, PREY.HOPPER, at.x, at.y, isLeftover || Math.abs(hopper.x - newt.x) <= (dead ? HOPPER_HEAR : HOPPER_STALK))
  isLeftover && told.prey === hopper && (told.easy = true)
}
//
// The grasshopper a fang drove it off half eaten (see stung), while that still lies there: it goes back to it, hungry
// or not (a woodlouse on its back and a worm lying out draw it back by themselves) — null: none.
//
function leftoverOf(inst, newt) {
  const { leftover } = newt
  leftover && (!Hopper.isHelpless(leftover) || !inst.hoppers.includes(leftover)) && (newt.leftover = null)
  return newt.leftover
}
//
// A newt thinking, in sight: a grasshopper stirring near it on its floor
// makes it jerk at it (see FLINCH_R); the nearest such one it flinches at
// is what its strike may catch (newt.jerkAt: settleLunge, once the strike
// is out).
//
function flinchAtHoppers(inst, newt) {
  if (newt.jerkAt || !Newt.isAbout(newt)) return
  const nose = Newt.noseOf(newt)
  for (let i = 0; i < inst.hoppers.length; i++) {
    const hopper = inst.hoppers[i]
    if (!Hopper.isStirring(hopper) || Math.hypot(hopper.x - nose.x, hopper.y - nose.y) > FLINCH_R || Habitat.near(hopper.x, hopper.y, FLINCH_FLOOR) !== newt.floor || Math.random() >= FLINCH_CHANCE) continue
    if (Newt.flinch(newt, hopper.x)) newt.jerkAt = hopper
    return
  }
}
//
// A newt's strike at a grasshopper is all the way out: caught if the
// grasshopper is alive and within reach of its nose, now and then (see
// FLINCH_CATCH, one in the air too) — else it bolts from the newt.
//
function settleLunge(inst, newt) {
  const hopper = newt.jerkAt
  newt.jerkAt = null
  const nose = Newt.noseOf(newt)
  const at = Hopper.biteSpot(hopper, inst.biteAt)
  const near = Math.abs(at.x - nose.x) <= FLINCH_CATCH_X && Math.abs(at.y - nose.y) <= FLINCH_CATCH_Y
  if (!near || !(Hopper.isStirring(hopper) || Hopper.isCatchable(hopper))) return
  Math.random() < FLINCH_CATCH ? swallowHopper(inst, newt, hopper) : Hopper.startle(hopper, newt.x, newt.y)
}
//
// A newt has caught a grasshopper with a strike: it dies in the jaws, all
// of it torn off in a row — the last piece is what stays in the mouth to
// be chewed, a crunch and some blood — and is gone, the newt fed its
// whole worth.
//
function swallowHopper(inst, newt, hopper) {
  const mouth = Newt.noseOf(newt)
  let piece = null
  Hopper.bite(hopper)
  for (let i = 0; i < HOPPER_BITES; i++) piece = Hopper.bitten(hopper)
  Newt.takeMouthful(newt, null, HOPPER_BITS, 1, 1, piece)
  Newt.feed(newt, E.diet.newt.hopper)
  Blood.spill(inst.blood, mouth.x, mouth.y, HOPPER_BLOOD, false, Blood.KIND.SAP)
  inst.onCrunch?.(newt.x, newt.y, 1)
}
//
// A newt has bitten: what its mouth was on is taken — if it still can be
// (a worm that has drawn back, a woodlouse that has righted itself, are
// lost) — and the newt is fed by what it was worth.
//
function settleBite(inst, newt) {
  const prey = newt.bite
  const kind = newt.biteKind
  const diet = E.diet.newt
  newt.bite = null
  if (kind === PREY.SPOT) return
  if (kind === PREY.HERO) return Newt.startBite(newt)
  if (kind === PREY.RUNNER) return biteRunner(inst, newt, prey)
  if (kind === PREY.HOPPER) return biteHopper(inst, newt, prey, diet.hopper)
  if (!prey.live || !isShownPrey(inst, kind) || !inst.shown.blindNewt || (kind === PREY.WORM && !Worm.isBare(prey)) || (kind === PREY.LOUSE && !Woodlouse.isHelpless(prey))) return
  if (kind === PREY.LOUSE) return newt.tear || seizeLouse(inst, newt, prey, diet[kind])
  if (kind === PREY.WORM) return newt.tear || seizeWorm(newt, prey, diet[kind])
  const mouthful = MOUTHFUL[kind]
  Newt.takeMouthful(newt, mouthful.body, mouthful.bit, mouthful.scale, mouthful.bitScale)
  Aphid.remove(prey)
  Newt.feed(newt, diet[kind])
}
//
// A newt's jaws close on a woodlouse on its back (see FLIP_LIE) to eat it
// its own way (see EAT_WAY).
//
function seizeLouse(inst, newt, louse, worth) {
  const end = freeEnd(inst, newt, louse)
  if (end === null || isAcross(inst, newt, louse, end) || !reachesLouse(Newt.noseOf(newt), ...pointOf(Woodlouse.biteSpot(louse, inst.biteAt, end)))) return
  Woodlouse.seize(louse)
  const way = isTornAt(inst, louse) || inst.lastEatWay === EAT_WAY.PIN ? EAT_WAY.SHAKE : EAT_WAY.PIN
  inst.lastEatWay = way
  newt.tear = { prey: louse, kind: PREY.LOUSE, way, end, worth, t: 0, jerks: 0 }
  Newt.feed(newt, 0)
}
function pointOf({ x, y }) {
  return [x, y]
}
//
// Whether a newt is tearing at it now (at `end` of it, when given).
//
function isTornAt(inst, louse, end = null) {
  for (const { tear } of inst.newts) if (tear?.prey === louse && (end === null || tear.end === end)) return true
  return false
}
//
// The end of a woodlouse a newt may close its jaws on: the one towards it (nearEnd); null: another newt tears at
// that, or at the one piece left — it waits for its turn, hissing (quarrel).
//
function freeEnd(inst, newt, louse) {
  const near = nearEnd(inst, newt, louse)
  if (newt.tear?.prey === louse) return newt.tear.end
  if (!Woodlouse.hasTwoEnds(louse)) return isTornAt(inst, louse) ? null : near
  return isTornAt(inst, louse, near) ? null : near
}
//
// Whether a newt would bite an end of a woodlouse over all the rest of it (caught turning round right by it).
//
function isAcross(inst, newt, louse, end) {
  const x = Newt.shoulderX(newt)
  const far = Math.abs(Woodlouse.biteSpot(louse, inst.biteAt, end).x - x)
  return far > Math.abs(Woodlouse.biteSpot(louse, inst.biteAt, 1 - end).x - x)
}
//
// The end of a woodlouse a newt makes for: the one towards its body, so that it never eats it reaching over all of it —
// kept to while it is by it (SHOVE.by) till it has turned round to it from its other side: chosen anew as its nose
// ran past, it turned from end to end and never bit. By where the ends lie, not by which way it faced: rolled onto
// its back it lies the other way round.
//
function nearEnd(inst, newt, louse) {
  const isLeft = Newt.shoulderX(newt) < louse.x
  if (newt.mealOf === louse && Math.abs(newt.x - louse.x) < SHOVE.by && isLeft !== newt.dir > 0) return newt.mealEnd
  newt.mealOf = louse
  const tailX = Woodlouse.biteSpot(louse, inst.biteAt, Woodlouse.END.TAIL).x
  const headX = Woodlouse.biteSpot(louse, inst.biteAt, Woodlouse.END.HEAD).x
  newt.mealEnd = isLeft === tailX < headX ? Woodlouse.END.TAIL : Woodlouse.END.HEAD
  return newt.mealEnd
}
//
// A newt's snout run into the woodlouse on its back it goes for or chews at: shoves it on ahead (see SHOVE).
//
function snoutOn(inst, newt, louse, dt) {
  const nose = Newt.noseOf(newt)
  const near = Woodlouse.biteSpot(louse, inst.biteAt, nearEnd(inst, newt, louse))
  const into = (nose.x - near.x) * newt.dir
  if (Math.abs(nose.y - near.y) > LOUSE_DIP || into < -LOUSE_BITE || into > Woodlouse.LENGTH) return
  const isFree = freeEnd(inst, newt, louse) === nearEnd(inst, newt, louse)
  isFree && into > SHOVE.into && Woodlouse.nudge(louse, newt.dir * SHOVE.snout * dt)
  Newt.justChewed(newt) && Woodlouse.nudge(louse, (Math.random() < HALF ? -1 : 1) * SHOVE.chew)
}
//
// Newts at one woodlouse on its back hiss at each other over it (see
// QUARREL), but for the one that tears at it or chews.
//
function quarrel(inst, newt, dt) {
  const rival = newt.flipped && !newt.tear ? rivalAtMeal(inst, newt) : null
  newt.snarlIn = rival ? (newt.snarlIn ?? Math.random() * QUARREL.first) - dt : null
  if (!rival || newt.snarlIn > 0 || !Newt.snarl(newt)) return
  newt.snarlIn = QUARREL.every + Math.random() * QUARREL.range
  rival.snarlIn !== null && (rival.snarlIn = Math.min(rival.snarlIn, QUARREL.answer))
}
function rivalAtMeal(inst, newt) {
  for (const other of inst.newts) {
    if (other !== newt && other.flipped === newt.flipped && Newt.isAbout(other) && Math.abs(Newt.noseOf(other).x - Newt.noseOf(newt).x) <= QUARREL.near) return other
  }
  return null
}
//
// A newt's jaws close on the front end of a worm lying out to tear a piece
// off it (see WORM_HEAR).
//
function seizeWorm(newt, worm, worth) {
  Worm.seize(worm)
  newt.tear = { prey: worm, kind: PREY.WORM, worth, t: 0 }
  Newt.feed(newt, 0)
}
//
// A newt pulling at the piece in its jaws, every frame: harder and harder
// (its head drawn back and up, the prey shaking where it lies) till, after
// TEAR s, the piece tears off (TEARS: biteLouse, tearOffHopper,
// tearOffWorm) — let go at once if the prey
// is gone meanwhile, or the newt is no longer at it (Newt.isFeeding: it ran
// off, fell, was coiled, went down a burrow — else the piece tore off where
// the newt had left it, and the meal stopped it dead in its flight); the
// prey let go stops shaking.
//
function tearOn(inst, newt, dt) {
  const tear = newt.tear
  const { isHeld, tug, tearOff } = TEARS[tear.kind]
  const share = isHeld(inst, tear.prey) && Newt.isFeeding(newt) && !isSlipped(tear) ? Math.min(1, (tear.t += dt) / (EAT[tear.way]?.time ?? TEAR)) : -1
  const pull = tear.way && share >= 0 ? jerkOf(share) : Math.max(0, share)
  share >= 0 && tug(tear.prey, Math.max(0, pull), Newt.noseOf(newt), tear.end)
  Newt.pullAt(newt, tear.way ? pull * BITE.hard : pull)
  tear.way && Woodlouse.gripped(tear.prey, tear.end, share < 1 ? Math.max(0, Math.min(1, (share - BITE.shut) / MAW_TAKE)) : 0, mawOf(inst, newt), EAT[tear.way].tail)
  tear.way && share >= 0 && closeJaws(inst, newt, share)
  tear.way && share > BITE.shut && drawAfter(tear, dt)
  tear.way === EAT_WAY.SHAKE && share > BITE.shut && Newt.wrench(newt, Math.min(1, share * 2))
  tear.way === EAT_WAY.PIN && share >= 0 && pinLouse(inst, newt, tear.prey, share, dt)
  if (share >= 0 && share < 1) return
  newt.tear = null
  Newt.pullAt(newt, 0)
  tug(tear.prey, 0, Newt.noseOf(newt), tear.end)
  if (share < 1) return
  tearOff(inst, newt, tear.prey, tear.worth, tear.end)
  tear.way && Newt.recoil(newt)
}
//
// The woodlouse drawn after the mouth that holds an end of it (see SHOVE) — by two mouths, whichever is farther off
// gets more of it.
//
function drawAfter({ prey, end }, dt) {
  const off = Woodlouse.strainOf(prey, end)
  Math.abs(off) > SHOVE.loose && Woodlouse.haul(prey, (off - Math.sign(off) * SHOVE.loose) * Math.min(1, SHOVE.draw * dt))
}
function isSlipped({ prey, way, end }) {
  return Boolean(way) && Math.abs(Woodlouse.strainOf(prey, end)) > SHOVE.slip
}
//
// How hard it pulls at a share of the bite (see BITE): under 0 its head is
// thrust into the prey, then jerk after jerk up to 1.
//
function jerkOf(share) {
  if (share < BITE.shut) return -BITE.lunge * Math.sin(Math.PI * HALF * share / BITE.shut)
  const at = (share - BITE.shut) / (1 - BITE.shut) * BITE.tugs
  const n = Math.min(BITE.tugs - 1, Math.floor(at))
  const over = at - n
  const from = n / BITE.tugs * (1 - BITE.slip)
  const peak = (n + 1) / BITE.tugs
  if (n === BITE.tugs - 1) return from + (peak - from) * smooth(over)
  if (over < BITE.quick) return from + (peak - from) * smooth(over / BITE.quick)
  return peak * (1 - BITE.slip * smooth((over - BITE.quick) / (1 - BITE.quick)))
}
function smooth(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
//
// Its jaws at a share of the bite: gaping, snapping shut, then clenched on what
// they hold; sap squeezed out as they shut and at every jerk (newt.tear.jerks: how
// many of them there have been, the shutting the first).
//
function closeJaws(inst, newt, share) {
  Newt.gapeAt(newt, share < BITE.gape ? 1 : share < BITE.shut ? 0 : BITE.hold)
  const jerks = share < BITE.shut ? 0 : 1 + Math.floor((share - BITE.shut) / (1 - BITE.shut) * BITE.tugs)
  if (jerks <= newt.tear.jerks || share >= 1) return
  const mouth = Newt.noseOf(newt)
  Woodlouse.nudge(newt.tear.prey, newt.dir * (jerks === 1 ? SHOVE.thrust : -SHOVE.jerk * jerks / BITE.tugs))
  Blood.spill(inst.blood, mouth.x, mouth.y, jerks === 1 ? BITE.drops : 1, false, Blood.KIND.SAP)
  inst.onCrunch?.(newt.x, newt.y, jerks === 1 ? BITE.crunch : BITE.crunch * HALF, true)
  newt.tear.jerks = jerks
}
//
// The woodlouse dragged under the newt and held down with a foot.
//
function pinLouse(inst, newt, louse, share, dt) {
  const { time, near, haul, on, up } = EAT[EAT_WAY.PIN]
  const off = Newt.shoulderX(newt) + newt.dir * near - louse.x
  const left = Math.max(dt, (haul - share) * time)
  share < haul && off * newt.dir < 0 && !isTornAt(inst, louse, 1 - newt.tear.end) && Woodlouse.haul(louse, off * Math.min(1, dt / left))
  const at = Woodlouse.biteSpot(louse, inst.biteAt, newt.tear.end, on)
  Newt.pin(newt, at.x, at.y - up)
}
//
// Where in its mouth it holds what its jaws have closed on (see MAW_DEEP).
//
function mawOf(inst, newt) {
  const mouth = Newt.noseOf(newt)
  inst.maw.x = mouth.x - newt.dir * MAW_DEEP
  inst.maw.y = mouth.y
  return inst.maw
}
//
// Whether the prey in a newt's jaws is still there to be torn at.
//
function isHopperHeld(inst, hopper) {
  return Hopper.isHelpless(hopper)
}
function isLouseHeld(inst, louse) {
  return louse.live && inst.shown.louse
}
function isWormHeld(inst, worm) {
  return worm.live && inst.shown.worm && Worm.isBare(worm)
}
//
// The piece a newt pulled at has torn off the worm, bleeding: held in its
// jaws to be chewed, the newt fed by its share; the last piece, and the
// worm is gone.
//
function tearOffWorm(inst, newt, worm, worth) {
  const mouth = Newt.noseOf(newt)
  const mouthful = MOUTHFUL[PREY.WORM]
  const piece = Worm.bitten(worm, WORM_PIECE)
  Newt.takeMouthful(newt, mouthful.body, mouthful.bit, mouthful.scale, mouthful.bitScale, piece)
  Newt.feed(newt, worth * (piece.to - piece.from))
  Blood.spill(inst.blood, mouth.x, mouth.y, WORM_BLOOD)
  inst.onCrunch?.(newt.x, newt.y, CHEW_CRUNCH)
  worm.left > 0 ? Worm.seize(worm) : loseWorm(inst, worm)
}
//
// A newt has bitten at a grasshopper (see HOPPER_CATCH): one lying dead is
// seized for tearing at; one alive is caught now and then — it dies in
// the jaws, crunched, and is seized by the next bite as a dead one is — or
// bolts.
//
function biteHopper(inst, newt, hopper, worth) {
  if (Hopper.isHelpless(hopper)) return newt.tear || seizeHopper(newt, hopper, worth)
  if (!Hopper.isCatchable(hopper)) return
  if (Math.random() >= HOPPER_CATCH) return Hopper.startle(hopper, newt.x, newt.y)
  Hopper.bite(hopper)
  inst.onCrunch?.(newt.x, newt.y, 1)
}
//
// A newt's jaws close on a grasshopper lying dead to tear a piece off it
// (see tearOn).
//
function seizeHopper(newt, hopper, worth) {
  newt.tear = { prey: hopper, kind: PREY.HOPPER, worth, t: 0 }
  newt.leftover = hopper
  Newt.feed(newt, 0)
}
//
// The piece a newt pulled at has torn off the grasshopper: held in its
// jaws to be chewed (a crunch and some blood as it comes off), the newt
// fed by its share; the last piece, and the grasshopper is gone.
//
function tearOffHopper(inst, newt, hopper, worth) {
  const mouth = Newt.noseOf(newt)
  const piece = Hopper.bitten(hopper)
  Newt.takeMouthful(newt, null, HOPPER_BITS, 1, 1, piece)
  Newt.feed(newt, worth * HOPPER_PIECE)
  piece.dryAt < FRESH && Blood.spill(inst.blood, mouth.x, mouth.y, HOPPER_BLOOD, false, Blood.KIND.SAP)
  inst.onCrunch?.(newt.x, newt.y, 1)
}
//
// The piece a newt pulled at has torn off the woodlouse: held in its jaws
// to be chewed (a crunch as it comes off), the newt fed by its worth; the
// last piece, and the woodlouse is gone.
//
function biteLouse(inst, newt, louse, worth, end) {
  const mouthful = MOUTHFUL[PREY.LOUSE]
  const mouth = Newt.noseOf(newt)
  Newt.takeMouthful(newt, mouthful.body, mouthful.bit, mouthful.scale, mouthful.bitScale, Woodlouse.bitten(louse, end))
  Blood.spill(inst.blood, mouth.x, mouth.y, LOUSE_BLOOD, false, Blood.KIND.SAP)
  Newt.feed(newt, worth * Woodlouse.PIECE)
  inst.onCrunch?.(newt.x, newt.y, 1, true)
  Woodlouse.isEaten(louse) && Woodlouse.remove(louse)
}
//
// The woodlouse lying on its back a newt goes for (newt.flipped): the
// one it went for last while that one still lies so —
// it never turns from one to another of several, it takes the first and
// eats it —, else the nearest on its floor
// (shown; a pen's newt's too, in its pen or not, but for one that never leaves it: `stays`): easy prey it goes for
// before anything else (see FLIP_LIE) — null: none.
//
function flippedNear(inst, newt) {
  if (newt.flipped && isFlippedFor(inst, newt, newt.flipped)) {
    Woodlouse.lieFor(newt.flipped, FLIP_LIE)
    return newt.flipped
  }
  let best = null
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (!isFlippedFor(inst, newt, louse)) continue
    best = !best || Math.abs(louse.x - newt.x) < Math.abs(best.x - newt.x) ? louse : best
  }
  newt.flipped = best
  best && Woodlouse.lieFor(best, FLIP_LIE)
  return best
}
function isFlippedFor(inst, newt, louse) {
  return inst.shown.louse && Woodlouse.isAbout(louse) && Woodlouse.isHelpless(louse) && !Woodlouse.isDrowning(louse) && hearsFlip(newt, louse) && !(newt.pen?.stays && (louse.x < newt.pen.x1 || louse.x > newt.pen.x2)) && Newt.canGo(newt, inst.floors[newt.floor], louse.x)
}
//
// Whether a newt knows of a woodlouse on its back without seeing it: on
// its floor.
//
function hearsFlip(newt, louse) {
  return louse.floor === newt.floor
}
//
// The balls lying still under a newt or just before either end of it are
// stones to it (see STONE_AHEAD): told to it where they are drawn, held
// still while they are — not by a newt the layers panel hides, nor those it
// hides.
//
function layStones(inst, newt, dt) {
  if (!inst.shown.louse || !inst.shown.blindNewt) return
  let from = Infinity
  let to = -Infinity
  for (let i = 0; i < newt.xs.length; i += TOUCH_EVERY) {
    from = Math.min(from, newt.xs[i])
    to = Math.max(to, newt.xs[i])
  }
  const middle = inst.ballMiddle
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (louse.floor !== newt.floor || !Woodlouse.isBall(louse) || Math.abs(louse.vx) >= BALL_STILL) continue
    Woodlouse.pictureOf(louse, middle)
    if (middle.x < from - STONE_AHEAD || middle.x > to + STONE_AHEAD) continue
    louse.stone = Number.isNaN(louse.stoneT) ? 0 : Math.min(1, louse.stone + dt / STONE_IN)
    louse.stoneAt = inst.time
    louse.vx = 0
    Newt.addStone(newt, middle.x, middle.y, Woodlouse.BALL_R, louse.stone)
  }
}
//
// A newt's body in the balls' way (as thick as it is drawn there, round
// the middle of its body at every TOUCH_EVERY-th point of its spine out on
// a floor — lying or standing, all of it out or its tail out of a burrow's
// mouth: a thin tail is touched where it is, not a thick body's width
// off it): a ball come
// into it is put back out on its own side, along the ground (as balls
// part: partBalls) — rolling into it, it stops there, giving back
// BALL_BOUNCE of a hard knock, and lies against it — by no more than
// PART_SPEED allows in a frame: one curled up deep in a newt leapt a ball's
// width out of it at once. Not the balls a newt goes over (layStones);
// louse.stoneT tells the next frame whether it was one in this (NaN: not).
//
function ballsOffNewts(inst, dt) {
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    louse.byNewt = 0
    louse.stoneT = louse.stoneAt === inst.time ? inst.time : NaN
  }
  if (!inst.shown.louse || !inst.shown.blindNewt) return
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (!Woodlouse.isBall(louse) || louse.stoneAt === inst.time) continue
    for (let j = 0; j < inst.newts.length; j++) offNewt(inst, inst.newts[j], louse, PART_SPEED * dt)
  }
}
function offNewt(inst, newt, louse, most) {
  if (!newt.live || newt.run >= 0 || newt.floor !== louse.floor) return
  let side = 0
  let to = louse.x
  const last = newt.xs.length - 1
  const middle = Woodlouse.pictureOf(louse, inst.ballMiddle)
  for (let i = 0; i < newt.xs.length; i += TOUCH_EVERY) {
    const body = Newt.bodyPointAt(newt, i, inst.bodyPoint)
    if (!body) continue
    //
    // The snout ends at its spine's last point: a circle of the head's
    // thickness there would stand out past it, so near the tip the circle
    // is no wider than the way to the tip. The ball is met where it is
    // drawn: its picture lies lower than its physical middle.
    //
    const reach = Woodlouse.BALL_R + Math.min(body.r, Math.hypot(newt.xs[last] - body.x, newt.ys[last] - body.y))
    const dx = louse.x - body.x
    const dy = middle.y - body.y
    if (dx * dx + dy * dy >= reach * reach) continue
    side ||= Math.sign(dx) || 1
    const x = body.x + side * Math.sqrt(reach * reach - dy * dy)
    to = side > 0 ? Math.max(to, x) : Math.min(to, x)
  }
  if (!side) return
  Woodlouse.shove(louse, Math.max(-most, Math.min(most, to - louse.x)))
  louse.byNewt = side
  side > 0 ? (louse.restL = true) : (louse.restR = true)
  louse.vx * side < 0 && (louse.vx = Math.abs(louse.vx) > BALL_BOUNCE_FROM ? -louse.vx * BALL_BOUNCE : 0)
}
//
// A newt has caught a runner: it is gone from its run (to turn up again
// later, where it lives) and held in the newt's jaws to be chewed — a
// crunch as the jaws close on it.
//
function biteRunner(inst, newt, runner) {
  newt.chase = null
  if (!Runner.isAbout(runner) || !inst.shown.runner || !inst.shown.blindNewt) return
  const mouthful = MOUTHFUL[PREY.RUNNER]
  Runner.snatch(runner, Runner.backSpot(runner), null)
  Newt.takeMouthful(newt, mouthful.body, mouthful.bit, mouthful.scale, mouthful.bitScale, runner)
  Blood.spill(inst.blood, newt.x, newt.y, RUNNER_BLOOD, false, Blood.KIND.SAP)
  Newt.feed(newt, E.diet.newt.runner)
  inst.onCrunch?.(newt.x, newt.y, 1, true)
}
//
// Whether a runner is one a newt may catch: about on a top of its floor.
//
function isCatchable(runner, floor) {
  return Runner.isAbout(runner) && !runner.jump && runner.d.y > RUNNER_ON_TOP && Habitat.near(runner.pos.x, runner.pos.y, RUNNER_FLOOR) === floor
}
//
// A newt chasing a runner, every frame: its nose on it, it bites.
//
function chaseRunner(inst, newt) {
  const runner = newt.chase
  if (!Newt.isHunting(newt) || !inst.shown.runner || !inst.shown.blindNewt || !isCatchable(runner, newt.floor)) return
  const nose = Newt.noseOf(newt)
  Math.hypot(runner.pos.x - nose.x, runner.pos.y - nose.y) <= RUNNER_BITE && biteRunner(inst, newt, runner)
}
//
// What newts hold in their jaws: a runner by its front in the mouth,
// bitten as far as the newt has chewed; a piece torn off a grasshopper or
// a woodlouse
// sticking out of the mouth, less of it at every chew (down to
// PIECE_LEAST of it).
//
function drawHeldPrey(inst, burrowed) {
  for (let i = 0; i < inst.newts.length; i++) {
    const hold = inst.shown.blindNewt && Newt.isInBore(inst.newts[i]) === burrowed ? Newt.holding(inst.newts[i]) : null
    if (!hold) continue
    if (hold.held.feet) {
      Hopper.drawChewed(hold.held, hold, hold.angle, PIECE_LEAST + (1 - PIECE_LEAST) * hold.left)
      continue
    }
    if (hold.held.worm) {
      Worm.drawPiece(inst.k, inst.parts, hold.held, hold.x, hold.y, PIECE_LEAST + (1 - PIECE_LEAST) * hold.left)
      continue
    }
    if (hold.held.xs) {
      Woodlouse.drawPiece(inst.k, inst.parts, hold.held, hold.x, hold.y, hold.angle, PIECE_LEAST + (1 - PIECE_LEAST) * hold.left)
      continue
    }
    Runner.drawHeld(hold.held, hold, hold.angle * DEG, RUNNER_HELD, hold.left, Runner.bitesOf(hold.chewed), -Runner.frontOf(Runner.bitesOf(hold.chewed)))
  }
}
//
// Two balls that have rolled into each other part; coming together, they
// roll on at one speed (meet) — but one that does not give way (plugging
// a hole, or stood on by the hero: Woodlouse.isFast) stays where it is
// and takes no speed: the other is parted from it all the way, and stops.
// They part along the ground only as far as they must to lie BALL_GAP
// apart middle to middle — one lying over the other on a steep slope
// barely moves (a shove the whole width of a ball sent it up the slope,
// to roll straight back down into the other: it shook up and down for
// good). Two within LEAN_SLACK px of that lie against each other
// (Woodlouse restL / restR). A ball lying against the hero's side
// (Woodlouse byHero) is never parted back into him: the other gives way
// all the way — and so with whatever cannot give way to a side (markStuck:
// held fast itself, against a wall, or lying against a ball that cannot):
// two that cannot give way either way stay as they lie. The balls are taken left to right, each with those right
// of it it touches, PART_PASSES times over, there and back: a whole row
// the hero pushes parts along its length within the frame, either way he
// pushes it — parted a pair at a time in no order, half and half, the
// row never came apart in one frame: its balls ran into each other anew
// every frame and jerked. One a stalk-eye holds coiled is none of them:
// another rolls on by it, never up against it.
//
function partBalls(inst, dt) {
  const row = inst.ballRow
  const pairs = inst.ballPairs
  const most = PART_SPEED * dt
  pairs.length = 0
  for (let i = 0; i < inst.lice.length; i++) inst.lice[i].restL = inst.lice[i].restR = false
  keepRow(inst)
  for (let i = 0; i < row.length; i++) row[i].parted = 0
  markStuck(row)
  for (let pass = 0; pass < PART_PASSES; pass++) {
    for (let n = 0; n < row.length; n++) partFrom(row, pass % 2 ? row.length - 1 - n : n, pass ? null : pairs, most)
  }
  for (let n = 0; n < BALL_PASSES; n++) {
    for (let i = 0; i < pairs.length; i += 2) meet(pairs[i], pairs[i + 1])
  }
  for (let i = 0; i < row.length; i++) row[i].byHero = 0
}
//
// The row of balls, left to right, as it stands this frame (see
// PART_SPEED): those no longer balls out of it, the new ones in, and any
// two neighbours out of order changed over — unless they lie in each
// other: those keep their order (no ball goes through another).
//
function keepRow(inst) {
  const row = inst.ballRow
  let n = 0
  for (let i = 0; i < row.length; i++) {
    const ball = row[i]
    ball.inRow = Woodlouse.girth(ball) > 0
    ball.inRow && (row[n++] = ball)
  }
  row.length = n
  for (let i = 0; i < inst.lice.length; i++) {
    const louse = inst.lice[i]
    if (louse.inRow || Woodlouse.girth(louse) <= 0) continue
    louse.inRow = true
    row.push(louse)
  }
  for (let i = 1; i < row.length; i++) {
    for (let j = i; j > 0 && row[j].x < row[j - 1].x && !liesIn(row[j - 1], row[j]); j--) {
      const ball = row[j]
      row[j] = row[j - 1]
      row[j - 1] = ball
    }
  }
}
//
// Whether two balls lie in each other (each as wide as it has curled).
//
function liesIn(a, b) {
  return Math.hypot(b.x - a.x, riseBetween(a, b)) < BALL_GAP * Math.min(Woodlouse.girth(a), Woodlouse.girth(b))
}
//
// How much lower ball `b` lies than ball `a` (px; over 0: lower), for
// their parting: two on one floor's ground by how that floor runs round
// them (its line's fall over LIE_SPAN px either side of the middle
// between them), not by their own middles — each bobs over the pebbles
// under it, and parted by their true heights every bump one of a pushed
// row rode over moved all those before it (the last of six by 6 px a
// frame under the hero's even 4); else (one in the air, on another floor)
// as they are.
//
function riseBetween(a, b) {
  const floor = a.grounded && b.grounded && a.floor === b.floor && a.floor >= 0 ? Habitat.get()[a.floor] : null
  if (!floor) return b.y - a.y
  const mid = (a.x + b.x) * HALF
  return (Habitat.walkY(floor, mid + LIE_SPAN) - Habitat.walkY(floor, mid - LIE_SPAN)) / (LIE_SPAN * 2) * (b.x - a.x)
}
//
// Which balls of the row cannot give way to the left, and which to the
// right (Woodlouse stuckL / stuckR): one held fast (Woodlouse.isFast),
// one with the hero, a newt's body (byNewt: set by ballsOffNewts the
// frame before — parted back into the newt, shoved out of it again, a
// row by a newt shook for good) or a wall on that side — and, on along the row, every
// ball lying against one that cannot (jamL / jamR: jammed by the row
// beyond it; the hero's push leaves such a ball be, cave-woodlouse.js).
//
function markStuck(row) {
  for (let i = 0; i < row.length; i++) {
    const ball = row[i]
    const fast = Woodlouse.isFast(ball)
    ball.jamL = isJammedBy(row, i, -1)
    ball.stuckL = fast || ball.byHero > 0 || ball.byNewt > 0 || ball.atWall < 0 || ball.jamL
  }
  for (let i = row.length - 1; i >= 0; i--) {
    const ball = row[i]
    const fast = Woodlouse.isFast(ball)
    ball.jamR = isJammedBy(row, i, 1)
    ball.stuckR = fast || ball.byHero < 0 || ball.byNewt < 0 || ball.atWall > 0 || ball.jamR
  }
}
//
// Whether the row's i-th ball lies against one on its `side` (-1 left, 1
// right) that cannot give way that side.
//
function isJammedBy(row, i, side) {
  const ball = row[i]
  if (Woodlouse.girth(ball) < 1) return false
  for (let j = i + side; j >= 0 && j < row.length && Math.abs(row[j].x - ball.x) < BALL_GAP * 2 + LEAN_SLACK; j += side) {
    const other = row[j]
    if (Woodlouse.girth(other) >= 1 && (side < 0 ? other.stuckL : other.stuckR) && Math.hypot(other.x - ball.x, riseBetween(ball, other)) < BALL_GAP + LEAN_SLACK) return true
  }
  return false
}
//
// A ball of the row (its i-th from the left) parted from every ball right
// of it within reach, no ball by more than `most` px a frame. `pairs`: those
// that take each other's speed are noted there, the first time over, as two
// entries each (the left ball, then the right one): a flat list, so no pair
// allocates.
//
function partFrom(row, i, pairs, most) {
  const a = row[i]
  for (let j = i + 1; j < row.length && row[j].x - a.x < BALL_GAP * 2 + LEAN_SLACK; j++) part(a, row[j], pairs, most)
}
//
// Two balls, `a` left of `b` (see partBalls): lying against each other
// they lean; overlapping, they part — each as far as it may give way, no
// ball by more than `most` px in a frame (see PART_SPEED). One still curling reaches as far
// as it has curled, and neither leans nor knocks yet.
//
function part(a, b, pairs, most) {
  const dx = b.x - a.x
  const dy = riseBetween(a, b)
  const girth = Math.min(Woodlouse.girth(a), Woodlouse.girth(b))
  const reach = BALL_GAP * girth
  const gap = Math.hypot(dx, dy)
  if (gap >= reach + LEAN_SLACK) return
  girth >= 1 && (a.restR = b.restL = true)
  if (gap >= reach) return
  const need = Math.sqrt(reach * reach - dy * dy) - dx
  const share = a.stuckL || b.stuckR ? 1 : HALF
  a.stuckL || giveWay(a, -need * share, b, most)
  b.stuckR || giveWay(b, need * share, a, most)
  if (!pairs || girth < 1) return
  Woodlouse.isFast(a) || Woodlouse.isFast(b) ? (a.vx = b.vx = 0) : pairs.push(a, b)
}
//
// A ball gives way by dx px to the ball `by` lying in it — never farther
// than `most` px from where it stood as the frame's parting began
// (`parted`: how far it is from there now). Counted by the way gone either
// way, a ball shoved toward the hero by the one behind it had no step left
// to be pushed back by the one before it: it lay a frame in that one and
// jumped out the next, and a row pushed up a slope shook.
//
function giveWay(ball, dx, by, most) {
  const to = Math.max(-most, Math.min(most, ball.parted + dx))
  Woodlouse.shove(ball, to - ball.parted, by)
  ball.parted = to
}
//
// Two balls touching, rolling together (see BALL_BOUNCE): of their speed
// toward each other only a hard knock gives a little back — all the balls
// in a row settled together over BALL_PASSES rounds (in a hollow — the
// pool's basin — the slopes rolled the outer ones into the middle one
// from both sides every frame, and passed on one at a time the knocks
// shook them there for good). One that cannot give way on its far side
// (stuckL / stuckR: the hero behind it, a wall, the row it leans on) keeps
// its own speed and the other takes it — halved between them down a row
// the hero pushes, each ball rolled slower than the one behind it and was
// shoved on by the difference every frame.
//
function meet(a, b) {
  const closing = b.vx - a.vx
  if (closing >= 0) return
  if (a.stuckL !== b.stuckR) return a.stuckL ? (b.vx = a.vx) : (a.vx = b.vx)
  const both = (a.vx + b.vx) * HALF
  const bounce = -closing > BALL_BOUNCE_FROM ? BALL_BOUNCE : 0
  a.vx = both - bounce * (a.vx - both)
  b.vx = both - bounce * (b.vx - both)
}
//
// The runners' share: one of them in turn grows hungrier; hungry, it is
// sent to litter near it on its run, and eats what it stands by.
//
function feedRunners(inst, dt) {
  inst.roachIn -= dt
  if (inst.roachIn > 0 || !inst.runners.length) return
  inst.roachIn += ROACH_EVERY
  inst.roachAt = (inst.roachAt + 1) % inst.runners.length
  const n = inst.roachAt
  const runner = inst.runners[n]
  inst.roachHunger[n] = Math.min(1, (inst.roachHunger[n] ?? 0) + ROACH_HUNGER)
  if (inst.roachHunger[n] < ROACH_HUNGRY || !Runner.isAbout(runner)) return
  let best = null
  for (let i = 0; i < inst.litter.length; i++) {
    const litter = inst.litter[i]
    const d = Math.hypot(litter.x - runner.pos.x, litter.y - runner.pos.y)
    if (litter.amount <= LITTER_BITE || d > ROACH_REACH || (best && d >= Math.hypot(best.x - runner.pos.x, best.y - runner.pos.y))) continue
    best = litter
  }
  if (!best) return
  if (Math.hypot(best.x - runner.pos.x, best.y - runner.pos.y) > LITTER_REACH) {
    Runner.sendTo(runner, best)
    return
  }
  best.amount -= LITTER_BITE
  inst.roachHunger[n] = 0
}
//
// The dead leave the list (the last takes their place: no gap, nothing
// made).
//
function clear(list) {
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].live) continue
    list[i] = list[list.length - 1]
    list.pop()
  }
}
//
// Newcomers: each kind's clock runs while it is short of its count (far
// slower once it has what it tends to); when it runs out one arrives — if
// what it lives on is there.
//
function welcome(inst, dt) {
  const pop = inst.pops
  const plants = inst.hosts.filter(host => !Aphid.isPerch(host))
  const green = plants.reduce((sum, host) => sum + host.food, 0) / (plants.length || 1)
  arriveIf(inst, dt, 'glowAphid', pop.glowAphid, inst.aphids.length, green >= E.needs.green) && addAphid(inst, false)
  arriveIf(inst, dt, 'louse', pop.louse, unpenned(inst.lice), inst.aphids.length >= E.needs.aphidsForLouse) && addLouse(inst, true)
  arriveIf(inst, dt, 'blindNewt', pop.blindNewt, unpenned(inst.newts), inst.aphids.length >= E.needs.aphidsForNewt) && addNewt(inst, true)
  for (let i = 0; i < Layout.LOUSE_PENS.length; i++) {
    const pen = Layout.LOUSE_PENS[i]
    arriveIf(inst, dt, PEN_KEY + i, penPop(pen, pop.louse), pennedLice(inst, pen), true) && addPenLouse(inst, pen, true)
  }
  Layout.NEWT_PENS.forEach((pen, i) => arriveIf(inst, dt, NEWT_PEN_KEY + i, penPop(pen, pop.blindNewt), pennedNewts(inst, pen), true) && addPenNewt(inst, pen, true))
}
//
// One kind's clock: true when a newcomer is due now.
//
function arriveIf(inst, dt, name, pop, count, fed) {
  if (count >= pop.most) {
    inst.arrive[name] = 0
    return false
  }
  inst.arrive[name] <= 0 && (inst.arrive[name] = pop.every[0] + Math.random() * pop.every[1])
  inst.arrive[name] -= dt * (count < pop.low ? 1 : PLENTY_RATE)
  if (inst.arrive[name] > 0) return false
  inst.arrive[name] = 0
  return fed
}
//
// The climber's slots as they stand now: a body where its animal is out
// in the cave and its kind is shown (what is not shown is never eaten) —
// a woodlouse's middle, the middle of a newt's long body. Not one dying or
// dead: let go by the climber, it would be back alive and well.
//
function tellBeings(inst) {
  for (let i = 0; i < inst.beings.length; i++) {
    const slot = inst.beings[i]
    const animal = slot.prey.animal
    const louse = slot.prey.louse
    const about = Boolean(animal?.live) && !animal.dying && (louse ? Woodlouse.isAbout(animal) && inst.shown.louse : Newt.isAbout(animal) && inst.shown.blindNewt)
    about && (louse ? place(slot.pos, animal.x, animal.y) : Newt.middleOf(animal, slot.pos))
    slot.at = about ? slot.pos : null
  }
}
function place(out, x, y) {
  out.x = x
  out.y = y
}
//
// Whether what a newt has bitten may be eaten: its kind shown.
//
function isShownPrey(inst, kind) {
  return inst.shown[kind === PREY.APHID ? KINDS.GLOW_APHID : kind]
}
//
// A newt that is not shown eats nothing (it only hides and flees): what
// it found to eat is forgotten.
//
function forgetPrey(told) {
  told.prey = null
}
//
// A newt and the stripe on its back over it (before the next newt: one
// lying over it hides its stripe too).
//
function drawNewt(inst, newt, view) {
  Newt.onDraw(newt, inst.k, inst.parts, view)
  Newt.drawStripe(newt, inst.k, inst.parts, inst.stripe, view)
}
//
// A woodlouse in its layer, stirring if it is the one that winks (`beginStir`, given by the level).
//
function drawStirring(inst, louse, view) {
  const stirs = inst.beginStir?.(louse)
  drawLouse(inst, louse, view)
  stirs && inst.k.popTransform()
}
//
// A woodlouse is among the stakes (drawn behind them) once any of it is in
// their box.
//
function isAmongStakes(inst, louse) {
  return stakesDepth(inst, louse) > 0
}
