import * as Burrow from '../utils/cave-burrow.js'
import * as TurnShape from '../utils/cave-turn-shape.js'
import * as Climb from '../utils/cave-eco-climb.js'
import * as EcoAtlas from '../utils/cave-eco-atlas.js'
import * as Habitat from '../utils/cave-habitat.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as Legs from '../utils/cave-eco-legs.js'
import * as Rays from '../utils/cave-eco-ray.js'
import * as Sense from '../utils/cave-eco-sense.js'
import * as Surface from '../utils/cave-surface.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The newts of the burrows (cave-eco.js): blind, told of the world by
// touch and by the tremors of the ground (cave-eco.js works out what one
// can know: `told`).
// A newt darts along a floor: short sharp dashes with pauses between
// (DASH..+RANGE s on, PAUSE..+RANGE s still; hunting, fighting or
// fleeing it hardly pauses), lifting its head to look about while it
// stands.
// Its body is one whole, never broken, drawn out nor squeezed: a chain of
// SPINE points, always a step apart (holdLength), laid along
// its head's own trail — every point where the head was that far back,
// measured along the ground it lies on, not across the screen (evenOut)
// (the head's way is kept every TRAIL_STEP px of it, at most TRAIL_MOST
// places: along a floor or down a burrow, and how far from the eye). It
// never walks backward. It turns round as a real one does, where it lies
// (startTurn; its shape: cave-turn-shape.js): its head swings round through
// the viewer's side and slides back along its own body while a bend runs
// down that to its tail's tip, so it lies the other way about the same spot
// after TURN_TIME s (TURN_QUICK hunting, fighting or fleeing). It keeps its
// length and its thickness all through, a round body seen from its side,
// from its front and from its other side (EcoAtlas.layRound). The same on a
// floor (all of it out there — with part of it still down a burrow's mouth
// it walks on till all of it is out), on a wall and in a burrow's chamber.
// What lies farther from the viewer than its nearest part is drawn FAR_LIFT
// as much higher and darker by FAR_DARK (FAR_DARKEST at the most); its legs
// step after its hips, the far pair coming round to be the near one
// (nearLeg). Its head never bends: its last HEAD_LEN px lie
// straight, the way the head points, and its back's side never swaps
// within it. In sight, with all of it out on a floor, the
// ground under it is felt by a ray at every RAY_EVERY-th of its points
// (cave-eco-ray.js), its back laid smoothly between them (SMOOTH passes)
// — up on its legs as it goes (its middle BODY_HIGH px over the ground,
// rising at RISE_RATE), its belly well off the ground; once it has
// stood LIE_AFTER s it lies down on its belly (BODY_LOW px, sinking at
// LIE_RATE); its four legs step under shoulder and hip (cave-eco-legs.js), a hand on
// each — on the ground drawn as far away as that part of it lies.
// It climbs too: now and then (WALL_CHANCE of its roams) it goes off its
// floor along the soil's outline (cave-surface.js crawl runs: up a wall,
// over onto a ceiling — upright, overhanging or upside down)
// WALL_GO..+RANGE px — never up out of the burrows (over
// PASSAGE_TOP_Y + WALL_TOP), nor down more than WALL_DOWN px under where
// it left its floor (over the corridor's free end, down the slab's face
// into the shaft and on under it), and only where the face rises
// WALL_RISE px over that at least (a wall: a free end's rounded corner is
// none — hanging on there it only fell back off, on its back, over and
// over) — turns round there and comes back down to
// its floor. Off the floor its body lies along the face RUN_BODY_UP px
// off it, its back away from it, its feet on it; frightened there it
// heads straight back down (and flees once it is on its floor) — unless
// the danger is nearer its way down than it is: then it keeps on away
// from it, as one that ran up there from a danger does, as far as the
// face goes, and with nowhere farther to go it drops. It falls now and
// then from a ceiling, too (see FALL_CHANCE).
// What it does (STATE) comes of what it needs — fear before everything:
// - danger (the climber or the hero, seen or felt): it runs (FLEE px/s)
//   away from it, whatever else it was at — and goes on fleeing for
//   FEAR s after it last knew of the danger — for the nearest burrow of
//   its kind on that side, where it stays down HIDE..+RANGE s; with no
//   burrow that way it just runs on; let go by a stalk-eye, or near one
//   that has caught another newt, it flees its foot so, and for SHUN s
//   keeps out of its reach (as far off its foot
//   as the eye reaches and its own LENGTH more: shunned): no burrow or
//   way out of one there, its roams stopped short of there, and no prey
//   there (not even a woodlouse on its back) draws it back in;
// - another newt it knows of near by (once it has been at peace
//   PEACE..+RANGE s): the two face each other off, hissing (see HISS_MIN),
//   then part — both running off from one another, or one of them, the
//   other staying — or now and then go for each other (HUNT px/s) —
//   cave-eco.js settles the bite once a mouth is on the other's body —,
//   and after the bite the two of them run off from one another for
//   SCATTER s;
// - hungry (its energy under HUNGRY) with prey it knows of: it hunts (HUNT px/s) —
//   and bites what it has reached (cave-eco.js says what the bite took);
//   then it eats, still, for EAT s per worth of the meal (the hero is nothing to it
//   meanwhile: it neither bites him nor runs from him); a woodlouse on
//   its back or a worm lying out (told.easy), hungry or not, it rushes at (RUSH px/s, no
//   pauses between its dashes) to have it before it rights itself —
//   leaving off for it a fight, or its way into a burrow to hide in; from one
//   on its back (told.sure) nothing turns it — but a fang (see STUNG) —: no danger, no
//   stalk-eye it shuns, no rival, not the hero, a bite at him begun —
//   it eats it up first; a
//   pen's newt out of its pen too, back in once it has done;
// - its prey lost: it goes to where it last knew it and waits there
//   (WATCH..+RANGE s; knowing only a spot the ground shook at, it walks
//   there quietly — at a worm's mouth that is an ambush);
// - else it roams its floor, up to ROAM px at a time — sated, now and
//   then (WANDER_OFF of its roams) down a burrow to lie there
//   SLEEP..+RANGE s; hungry, it comes up out of one once it has lain
//   there DEN_HUNGRY_STAY s and is no longer afraid.
//   A burrow another newt lies in, or whose mouth the hero stands over,
//   is never one it goes for.
// Roaming or watching with its mouth empty, it jerks at a grasshopper
// stirring on the way it faces (flinch: its strike thrown toward it, see
// FLINCH_GAP; cave-eco.js FLINCH_R says which) — and now and then catches it
// with that strike (lunged).
// One kept in a pen (keepWithin: a stretch of its floor, Layout.NEWT_PENS)
// goes nowhere past its ends (its goals brought into it, whatever it is
// after: cave-eco.js tells it of no prey out of it), never climbs, and
// hides down its pen's burrow often (PEN_HIDE of its roams, for
// PEN_SLEEP..+RANGE s) — a burrow no other newt goes down (`reserved`).
// It guards its pen: the hero stepping into it, it comes out of its
// burrow at once by the mouth nearest him (comeOutAt) and goes for him,
// hungry or not, afraid of nothing he does.
// While the way past the chamber's guarding stalk-eye is shut (cfg.way,
// cave-eco.js: open once the eye is blind) a newt on that eye's floor
// never goes by it: its head stays on its own side (barSide: where it
// came into the cave, up out of a burrow or down from a fall the climber
// dropped it in — not where the eye's coil left it), BAR_KEEP px short of
// the eye's foot, whatever it is after (a turn too) — one
// the coil left past that no farther —, and it takes no way up a wall that
// would bring it over to the other side.
// In among the stakes no newt goes, whatever it is after, nor past them (the
// bit of floor by the wall there is shorter than it is): from STAKES_X on its
// head stops short of them, no turn takes it in, it drops off no ceiling over
// them, its way up a wall ends where it would come down in there (STAKES_UP px
// over their floor … STAKES_DOWN under it); one put down there runs out of them.
// One on a bare floor of its own (cfg.bare: the ready screen's newt, a
// pen's newt with no burrow, told of nothing) walks that floor's line —
// no cave round it to feel or climb — and now and then is told to wait
// where it is (rest).
// One energy (0 … 1) is all it needs: it falls by BURN a second (and by
// BURN_MOVING more while it moves — in a burrow too), and only a meal
// gives it back (by the meal's worth), never a rest.
// A dash faster than TREMOR_FROM shakes the ground (TREMOR) — what a
// worm draws back from.
// A burrow (cave-burrow.js) it really crawls into: head first down the
// burrow's way (DEN_CRAWL px/s, DEN_RUSH fleeing), its body following
// from the floor on its legs — crouched, its feet splayed along its body
// (DEN_REACH of a leg's length ahead and behind its hips), the middle of
// its body on the middle line of the way (its belly clear of the bore's
// floor, its back of its roof — never through either into the soil),
// its feet down on that floor; it goes in to the chamber and
// lies there along the burrow, at its full length, in plain sight. To
// come out it turns round where it lies, as on a floor, crawls up the way and out onto the floor
// to the side with room for it; it is out once its tail is OUT_CLEAR px
// clear of the mouth — a mouth the hero stands over it waits under
// (MOUTH_WAIT px down) until he is gone. A woodlouse lying in a way
// (a ball rolled in over it, or one gone down to sleep: hole.choked,
// cave-eco.js) shuts that way for it above it: it goes out by another
// mouth whose way is clear, and with none it lies waiting in the chamber
// till a woodlouse has crawled out by itself; one in its way as it comes
// up it waits under (CHOKE_GAP px under its middle). One lying deeper
// down than its whole length (the topmost one's middle CHOKE_GAP px
// under where it would lie: roomAbove) it goes in over and lies there,
// over it. A woodlouse going down
// its burrow stops short of it (roomIn): over its tail in its own way
// (and goes not in at all while it turns round or comes up that way),
// CHAMBER_KEEP px short of the chamber in the others while it lies there.
// On the floor by a burrow it is
// in, its body sinks to the mouth over the last MOUTH_BLEND px; the ground
// under it there is the floor's line, not felt (MOUTH_RAY px either side
// of the mouth: a ray would fall in). A point between its place on the
// floor and its place down the burrow lies between them along the way in
// (the floor and the burrow's way taken as one line), never jumps to the
// mouth.
//
const STATE = { ROAM: 'roam', HUNT: 'hunt', EAT: 'eat', WATCH: 'watch', FLEE: 'flee', HOME: 'home', HIDING: 'hiding', FIGHT: 'fight' }
const DEN = { IN: 0, REST: 1, TURN: 2, OUT: 3 }
const SPINE = 54
export const LENGTH = 138
const BODY_UP = 12
const BODY_LOW = 8
const BODY_HIGH = 21
const RISE_RATE = 8
const LIE_AFTER = 0.8
const LIE_RATE = 3
const HEAD_UP = 7
const TAIL_DOWN = 5
const BELLY_SLOPE = 1.5
const TRAIL_STEP = 2
const TRAIL_MOST = 140
const TURN_TIME = 0.95
const TURN_QUICK = 0.6
//
// A way back shorter than its length is turned about a point half way
// there, its head coming out right at its goal: its tail then swings out
// the way it headed, and needs TURN_PAD px more room than it takes.
//
const TURN_PAD = 12
//
// Turning round on a floor its body is laid out along the ground's line,
// uphill and down: how far across that takes each TURN_STEP px of it is
// worked out as the turn starts (measureLine), TURN_REACH such steps to
// either side of where its head was.
//
const TURN_STEP = 3
const TURN_REACH = Math.ceil(LENGTH / TURN_STEP) + 2
const TURN_GAP = 50
const FAR_LIFT = 0.1
const FAR_DARK = 0.004
const FAR_DARKEST = 0.2
//
// It swings its tail round over its rump as it turns (the tail turns after
// its trunk, nearly as one: cave-turn-shape.js TAIL): raised by up to
// TAIL_ALOFT px at its tip, evenly from its root on, as much as it points
// at the viewer just then — lying flat the old way or the new one it is not
// raised at all: raised by how far the whole turn had come, its tip stood
// out over its own head as a horn while it still lay behind its body. Down
// a burrow only TAIL_LOW of that: its roof is near.
//
const TAIL_ALOFT = 16
const TAIL_LOW = 0.3
//
// Its legs as it turns: hips and feet to either side of its body's middle
// (px), a hand seen end on HAND_THIN of its length at the least; a leg is
// drawn between the parts of its body that lie ROUND_ROOM px farther from
// the viewer than its hips and those that lie as much nearer.
//
const HIP_WIDE = 4
const FOOT_WIDE = 7
const HAND_THIN = 0.45
const ROUND_ROOM = 9
//
// Its gills as it turns: how far they stand out to its side as they lie
// back (of their length), and px of their root off its neck's middle.
//
const GILL_ASIDE = 0.75
const GILL_WIDE = 6
const GILL_THIN = 0.35
const HEAD_LEN = 26
//
// Its back's side never swaps for a short stretch (a step): a stretch of
// fewer than SIDE_RUN points that shows the other side than its neighbours (a sliver
// flipped on its own, drawn as a seam across the body) takes theirs.
// Out on a floor, where its straight head turns off the way its body
// comes up to it (lifted to look about) by no more than
// NECK_EASE_MOST rad, its last NECK_EASE points before the neck lie on a
// smooth curve from the one into the other (each way's arm BEZIER_ARM of
// the way between its ends): at a corner there its picture would be cut
// across its neck, a seam.
//
const NECK_BACK = 4
const NECK_MOST = 0.12
const NECK_EASE = 6
const NECK_EASE_MOST = 2.1
const BEZIER_ARM = 1 / 3
const SIDE_RUN = 8
const HEAD_PTS = Math.round(HEAD_LEN / (LENGTH / (SPINE - 1)))
const RAY_EVERY = 5
//
// Its spine (xs, ys) runs along the middle of its picture's height, which
// its strip is drawn about; the middle of its body (mx, my: its tail
// hangs low in the picture, its head is held high — cave-eco-atlas.js
// midDrop) lies that far across it toward its belly at each point: its
// legs and its skeleton sit on that. Its back never breaks:
// from its neck back no point bends more than BEND_MOST rad —
// past that, the point behind is swung round to the most it bends there
// (its length to the one before it kept), and so on down to its tail: a
// fold a turn left on its trail, its straight head on its neck, a sharp
// lump of ground are rounded off, its tail swung a little off its trail
// (not down a burrow: there it lies along the way, the smoothing of its
// back let be too — else it cut the way's bends through the soil).
//
const BEND_MOST = 0.12
const FOLD_BEND = 2
//
// The balls lying under it or just before it (woodlice curled up: cave-eco.js
// tells it of them every frame, addStone) are stones to it: its ground rises
// over each as over a round hump — the ball's top at its middle (STONE.lie of
// it: its belly lies on the stone, its legs find no hold under it), falling
// away evenly to the floor STONE.wide of the ball's radii either side; of
// several in a row the highest at every point: one long hump. It bends over
// them as it goes, and never stops for a rest between two dashes with any of
// it on one. Laid on the bare circle its body came to an upright step at the
// ball's edge, folded there and threw its whole tail 100 px up for a frame;
// over a hump as narrow as 2.4 radii it reared up before the ball and stood
// on it hunched as a tent. No more than STONE.most of them at once.
//
const STONE = { wide: 3.6, lie: 0.86, most: 10 }
//
// Lying down on a floor its body behind its neck relaxes into one long
// curve: LIE_SMOOTH.passes passes, each pulling every point LIE_SMOOTH.pull
// of the way to the middle of its two neighbours (its tail's end to where
// the tail would run on straight) — as much as it lies down (1 - rise) —,
// its pieces kept as long as they were: laid along a lumpy slope it bent
// one way and back the other within a hand's breadth, a wave down its
// tail.
//
const LIE_SMOOTH = { passes: 12, pull: 0.5 }
//
// Its body as drawn follows its body as laid at EASE_RATE per s (EASE_TURN
// through a turn): a lump
// of ground passing under a point, a step into a burrow's mouth, a turn's
// start never jolt it from one frame to the next — but a body all of
// whose points are more than SNAP px off where they were drawn (it has
// been set down anew) is there at once (all of it: a point snapping on
// its own, its neighbours easing, broke it).
//
const EASE_RATE = 25
const EASE_TURN = 75
const SNAP = 30
const FLOOR = -1
const ON_RUN = -2
const NONE = -1000
const WALL_CHANCE = 0.25
const WALL_GO = 200
const WALL_GO_RANGE = 500
const WALL_STEP = 4
const WALL_TOP = -10
const WALL_DOWN = 24
const WALL_RISE = 30
const WALL_FIND = 24
const WALL_LEAST = 60
const OFF_FLOOR_NX = 0.7
const OFF_FLOOR_NY = 0.3
const RUN_BODY_UP = 11
//
// It may fall: hanging from a ceiling or an overhang (its face's outward
// way more than HANG_NY down) it lets go now and then (FALL_CHANCE a
// second), and on the run from a danger up there with nowhere farther to
// go it drops — only where it falls clear onto a floor (nothing hard
// over that floor's line by more than FALL_CLEAR px on the way down).
// Its fall has weight: it drops at FALL_G px/s², coming level as it falls
// and turning over to come down on its back (its back down from halfway,
// its belly up), bowed in the air — its ends lifted off its middle by up
// to AIR_BOW px, writhing AIR_WRITHE of that at AIR_WRITHE_HZ —, its legs
// flailing (FALL_KICK of a held one's kick). It hits the ground with a
// slap, the ground shaken (LAND_TREMOR): its bow springs on through level
// (BOW_SPRING, BOW_DAMP; kicked by SLAP of the speed it hit at) and it
// bounces BOUNCE of that speed (not under BOUNCE_LEAST px/s). Then it
// lies stunned on its back STUN s ([min, max]), its legs limp in the air
// (flopped LIMP rad, the front ones toward its head, the hind ones toward
// its tail), not stirring; it comes to in fits (BOUTS), still between
// them: first one sharp jerk, a while later a longer one, then the
// longest — each `long` s, `rest` s of stillness after it, `power` of the
// full kick: its legs kicking up to TWITCH_KICK rad (each at its own beat
// within TWITCH_HZ, TWITCH_APART rad on from the one before), its tail
// flicking TAIL_FLICK px, its body arching with a jolt (BOUT_JOLT px/s
// into its bow), less limp after each; after the last it rolls back onto its feet
// (RIGHT_TIME s, hopping RIGHT_HOP px, its legs swung over its head) and
// runs: off from what it fled, else the way its head points, for
// DAZED_RUN s at least.
//
const HANG_NY = 0.5
const FALL_CHANCE = 0.04
const FALL_CLEAR = 14
const FALL_G = 2200
const FALL_KICK = 0.8
const FALL = { AIR: 0, DOWN: 1, TWITCH: 2, RIGHT: 3 }
const AIR_BOW = 9
const AIR_WRITHE = 0.4
const AIR_WRITHE_HZ = 1.6
const BOW_SPRING = 260
const BOW_DAMP = 9
const FALL_STEP = 1 / 30
const SLAP = 0.05
const BOUNCE = 0.16
const BOUNCE_LEAST = 200
const STUN = [1.8, 2.6]
const LIMP = 0.45
const BOUTS = [
  { long: [0.07, 0.12], rest: [0.55, 0.85], power: 0.75 },
  { long: [0.3, 0.45], rest: [0.45, 0.7], power: 0.85 },
  { long: [0.55, 0.8], rest: [0.2, 0.35], power: 1 }
]
const BOUT_JOLT = 90
const TWITCH_KICK = 0.9
const TWITCH_HZ = [5, 8]
const TWITCH_APART = 2.1
const TAIL_FLICK = 4
const TAIL_PTS = 14
const RIGHT_TIME = 0.35
const RIGHT_HOP = 7
const DAZED_RUN = 2
const UP = -Math.PI / 2
const LIE_SPAN = 20
const LIE_SAMPLES = 5
const LIE_PASSES = 6
const LIE_FIT = 3
//
// Let go by the climber in the air, it falls from where it hung onto the
// floor under its middle — or, with none clear under it, under a spot
// DROP_SHIFTS px off to one side (the nearest that has one), its body
// drifting over as it falls.
//
const DROP_SHIFTS = [0, 12, -12, 24, -24, 40, -40, 60, -60, 90, -90]
const LAND_TREMOR = 0.8
const SIDE_HOLD = 0.25
const SMOOTH = 16
const WALK = 115
const HUNT = 270
const FLEE = 300
const RUSH = 380
const DASH = 0.2
const DASH_RANGE = 0.32
const PAUSE = 0.25
const PAUSE_RANGE = 0.8
const HUNT_PAUSE = 0.08
const ARRIVE = 10
//
// A burrow come to against the way it runs down: on past its mouth, its
// whole length and ENTER_PAST px more, round, and in (see atMouth).
//
const ENTER_PAST = 50
const ROAM = 340
const BURN = 0.0025
const BURN_MOVING = 0.0025
const HUNGRY = 0.7
const DEN_HUNGRY_STAY = 2
const EAT = 6
const EAT_LEAST = 1
//
// Eating: what it bit stays in its mouth (MOUTH_AHEAD px on from its
// snout's tip, MOUTH_DOWN px under it) and is chewed CHEWS times, a chew
// every CHEW_TIME s — its head dipping CHEW_NOD px with each —, less of it
// left with every chew (never under MOUTHFUL_LEAST of it drawn); each chew
// tears BITS_PER_CHEW bits off it that fly (BITS_MOST at once at most: off
// at up to BIT_SPEED px/s, falling at BIT_G px/s², lying on the ground
// for BIT_LIFE s, fading out over its last BIT_FADE s). It eats at least
// as long as that takes. A whole animal it caught (a runner) it holds in
// its jaws, struggling less with every chew, and bites it shorter with
// each (cave-eco.js draws it). Lying in a burrow it chews as well (no bits
// fly there); anything else it starts doing drops the rest.
//
const MOUTH_AHEAD = 1
const MOUTH_DOWN = 3
const NOSE_BACK = 12
//
// A turn throws its head up to its own LENGTH over to the other side: with its
// prey too near to be bitten, it turned from it and back to it for good. After
// AIM_TURNS turns at one prey it runs off from it (or on past it, where there
// is more room), RUN_UP px farther than that throw and its nose reach, turns
// there and comes up to it anew.
//
const AIM_TURNS = 2
const RUN_UP = 14
//
// Hunting, it closes on its prey nose first (its nose: its mouth's place):
// it makes for where its nose comes over the prey, and within AIM_NEAR px
// of it lifts or dips its head toward it (REACH_RATE per s on how far its
// nose is off, between REACH_LEAST and REACH_MOST px, eased back after) —
// the world lets it bite only once its nose is on the prey (cave-eco.js).
//
const AIM_NEAR = 40
const REACH_RATE = 6
const REACH_LEAST = -40
const REACH_MOST = 22
const CHEWS = 4
const CHEW_TIME = 0.5
const CHEW_NOD = 3
const PULL_LIFT = 6
//
// Tearing at a piece (pullAt) its head draws back PULL_BACK px the harder
// it pulls — its neck and the fore half of its body drawn together, the
// less down it over DRAW_PTS points, its hips and its tail lying still —
// and comes forward to its prey again once the piece is off (eased at
// PULL_EASE a second): its jaws go to the woodlouse, never the woodlouse
// to them. As a tough piece gives at last its head flies back RECOIL px more
// (recoil), dying away at RECOIL_EASE a second, RECOIL_BITS bits off it at once.
//
const PULL_BACK = 8
const PULL_EASE = 14
const RECOIL = 9
const RECOIL_EASE = 9
const DRAW_PTS = 28
const RECOIL_BITS = 5
const NECK_PULL = 6
//
// Tearing at a woodlouse it may shake its head up and down with it
// (wrench): WRENCH.reach px at its nose, the less down its neck, WRENCH.hz
// times a second. Or it holds it down (pin): its near fore foot goes onto
// it at PAW.rate a second and back, that leg drawn out up to PAW.stretch of
// its length.
//
const WRENCH = { reach: 9, hz: 4.5, rate: 12 }
const PAW = { rate: 9, stretch: 1.5 }
const WRENCH_LEAST = 0.02
const MOUTHFUL_LEAST = 0.25
const BITS_PER_CHEW = 2
const BITS_MOST = 12
const BIT_SPEED = 45
const BIT_G = 500
const BIT_LIFE = 1.4
const BIT_FADE = 0.5
//
// Its mouth opens as it eats: its lower jaw (cave-eco-atlas.js `jaw`)
// turns down about the mouth's corner — JAW_CHEW rad at the height of
// each chew, JAW_WIDE as it closes in on what it hunts (from JAW_NEAR px
// off it — off where its nose would be on it, not off where its pen
// stops it: reachX —, the wider the nearer), shut at the bite —, opening at JAW_RATE
// per s and snapping shut at JAW_SNAP; past JAW_SHUT it is drawn open:
// its body without its jaw, the jaw turned (what is behind it shows between
// them), its mouthful held between its lips. Going for the hero it opens
// its mouth JAW_LUNGE wide as its nose closes in on him (as wide as the
// level says: see gapeAt); a bite takes BITE_SNAP s: its mouth opens
// JAW_LUNGE wide, and for the last BITE_SHUT s of it the jaws snap shut —
// the moment they do is the bite (see snapped).
//
const JAW_LUNGE = 0.65
const BITE_SNAP = 0.32
const BITE_SHUT = 0.18
const JAW_WIDE = 0.55
const JAW_CHEW = 0.35
const JAW_NEAR = 45
const JAW_RATE = 16
const JAW_SNAP = 45
const JAW_SHUT = 0.03
const WATCH = 6.5
const WATCH_RANGE = 6.5
const FEAR = 4
//
// Stung by a thorn shooter's fang (sting): it bolts from where it was hit,
// STUNG_RUSH times as fast as it flees and with no pause between its
// dashes, for STUNG s (and flees on after that as from any danger) — off its meal too; for HURT s
// nothing else is on its mind, no prey and not the hero, then it comes back to what it left (cave-eco.js: `leftover`).
//
const STUNG = 2.5
const HURT = 5
const STUNG_RUSH = 1.6
//
// The hero come down on its body (startle): it jerks at once (a twitch:
// TWITCH — its body whipped up and down, ringing out over TWITCH.time s)
// and holds still, its head flung up STARTLE_LIFT px and easing down, for
// the time its temper gives (TEMPER: a timid newt a moment, a wary one
// the best part of a second and more) — then turns on him (ANGRY s it
// goes for him, cave-eco.js) — or, he not to be bitten just then (back from a death), runs from where he came down, STARTLE_RUN
// px off at the least, and minds him not while it runs (SHY s: his touch
// does not stop it fleeing). Each newt has one temper for life, drawn when
// it is made (TEMPER_ODDS: the shares of TEMPER's three): every one
// of them bites him: a timid and a bold newt turn on him straight off, a wary one freezes first.
//
const TEMPER = { TIMID: 'timid', BOLD: 'bold', WARY: 'wary' }
const TEMPER_ODDS = [[TEMPER.TIMID, 0.35], [TEMPER.BOLD, 0.35], [TEMPER.WARY, 0.3]]
const REACT = {
  [TEMPER.TIMID]: { freeze: [0.1, 0.2] },
  [TEMPER.BOLD]: { freeze: [0.15, 0.3] },
  [TEMPER.WARY]: { freeze: [0.8, 1.6] }
}
const TWITCH = { time: 0.4, hz: 11, lift: 7, decay: 7 }
const STARTLE = 0.6
const STARTLE_LIFT = 12
const ANGRY = 6
const STARTLE_RUN = 260
const SHY = 3
const SHUN = 20
const HIDE = 9
const HIDE_RANGE = 9
const SLEEP = 12
const SLEEP_RANGE = 14
const WANDER_OFF = 0.12
const PEN_HIDE = 0.5
const PEN_SLEEP = 3
const PEN_SLEEP_RANGE = 6
const PEACE = 18
const PEACE_RANGE = 22
//
// Two newts meeting face each other off (faceUp): stopped where they
// are, their heads up HISS_LIFT px (eased at HISS_EASE a second), each
// hissing every HISS_EVERY..+RANGE s, for HISS_MIN..HISS_MOST s — one
// time for both, drawn by the one that began it, and one way of parting
// (PART_ODDS: the shares of PART's ways; the other takes it mirrored).
// One the other does not face off back within HISS_JOIN s, or that has
// gone more than HISS_GONE px off, it leaves be.
//
const HISS_MIN = 1.5
const HISS_MOST = 7
const HISS_LIFT = 14
const HISS_EASE = 6
const HISS_EVERY = 0.9
const HISS_EVERY_RANGE = 0.6
const HISS_JOIN = 0.5
//
// Each hiss is a strike (strikeAhead): its head and forebody thrown STRIKE.reach
// px toward the one it hisses at in STRIKE.out s (all of its body after it:
// it is never drawn out), held STRIKE.hold s, then drawn back to where it stood over
// STRIKE.back s — its mouth gaping STRIKE.gape rad wide all the while the
// strike is out. The sound starts with the strike (hisses).
//
const STRIKE = { out: 0.1, hold: 0.14, back: 0.45, reach: 16, gape: 0.85 }
const STRIKE_TIME = STRIKE.out + STRIKE.hold + STRIKE.back
//
// Hissing at another one over the same prey (snarl) it keeps its head up
// SNARL s.
//
const SNARL = 0.9
//
// A grasshopper stirring near it (cave-eco.js tells it: flinch) makes it
// jerk at it, the strike thrown toward it (a hiss's strike, without the
// hiss), no oftener than FLINCH_GAP..+RANGE s, and only standing or
// walking out on its floor, its mouth empty — not hunting, eating,
// fleeing, nor mid-turn; the grasshopper must lie on the way it faces.
// Once the strike is all the way out (lunged) it may have caught it.
//
const FLINCH_GAP = 1.1
const FLINCH_RANGE = 1.8
const HISS_GONE = 220
const PART = { APART: 'apart', I_RUN: 'iRun', IT_RUNS: 'itRuns', FIGHT: 'fight' }
const PART_ODDS = [[PART.APART, 0.35], [PART.I_RUN, 0.2], [PART.IT_RUNS, 0.2], [PART.FIGHT, 0.25]]
const PART_MIRROR = { [PART.APART]: PART.APART, [PART.I_RUN]: PART.IT_RUNS, [PART.IT_RUNS]: PART.I_RUN, [PART.FIGHT]: PART.FIGHT }
const SCATTER = 2.5
const CORNER = 70
const CLOSE = 30
const TREMOR = 0.4
const TREMOR_FROM = 120
const TREMOR_EVERY = 0.5
const DEN_CRAWL = 100
const DEN_RUSH = 280
const DEN_REACH = 0.45
const DEN_AHEAD = 3
const MOUTH_BLEND = 16
const MOUTH_RAY = 20
const MOUTH_WAIT = 14
const CHOKE_GAP = 22
const CHAMBER_KEEP = 40
const ROOM_GAP = 6
const NO_EXIT = -1
const OUT_CLEAR = 12
//
// A burrow with more than one mouth: it makes up its mind as it gets to
// the chamber — on through it to another mouth EXIT_OTHER of the time,
// back the way it came else (see exitOf); running from something, on
// through it there and then, no rest.
//
const EXIT_OTHER = 0.85
//
// Its look: its head's nod while it looks about (LOOK px
// at LOOK_HZ); shoulders and hips (the spine's point each pair of legs
// hangs from, its hips' places there: the far leg first; the fore ones
// higher up in the body, FRONT_PAIR: it narrows to the neck there, and their
// roots stuck out under its belly as a corner — those legs draw out by
// FRONT_STRETCH, to step as far from up there), its legs drawn
// LEG_LONG times their pieces' size (small under its body), its step
// STRIDE px long and LIFT px high (within their reach from its hips as
// high as they stand: feet left behind out of reach jump back under their
// hips); its
// gills on its neck (GILL_AT: spine point): they always lie
// back along its body — toward its tail as its spine runs there, not as
// its head happens to look —, each lifted GILL_TURN + i × GILL_FAN off
// that line, waving GILL_WAVE rad at GILL_HZ.
//
const LOOK = 4
const LOOK_HZ = 0.35
const SHOULDER = 39
const HIP = 28
const HIND_PAIR = [[3, 4], [-3, 4]]
const FRONT_PAIR = [[3, 1.5], [-3, 1.5]]
const FRONT_STRETCH = 1.1
const PAIRS = 2
const HIND_PIC = 2
const GILL_SIDES = 2
const PIECE = { FRONT: 2, HIND: 1, GILLS: 3 }
const LEG_LONG = 1
const HAND_FEEL = 4
const HAND_EDGE = 5
const HAND_DROOP = 0.9
const STRIDE = 32
const LIFT = 7
//
// Fleeing it runs low and long-legged: its body FLEE_CROUCH px nearer the
// ground (eased at CROUCH_RATE per s), its steps FLEE_STRIDE px — its
// legs reach that far only that low.
//
const FLEE_STRIDE = 52
const FLEE_CROUCH = 6
const CROUCH_RATE = 6
//
// Hungry, a stripe glows down its back (as the climber's legs do while it
// hunts) from its neck to the very tip of its tail, STRIPE_IN px inside
// its back's edge: lit over STRIPE_RATE⁻¹ s as it grows hungry, and gone
// as slowly once it has eaten its fill. Its glow: STRIPE_GLOW layers,
// each [width px, opacity], widest and faintest first, the last its core.
// Two of its points more than STRIPE_JUMP steps of its spine apart (its
// back's edge pulled across a tight bend) are not joined: no stroke ever
// cuts across its body.
//
const STRIPE_IN = 2
const STRIPE_JUMP = 3
const STRIPE_RATE = 1.5
const STRIPE_GLOW = [[3.4, 0.16], [1.8, 0.3], [0.8, 0.75]]
const STRIPE_LEAST = 0.02
const STRIPE_SHADE_STEP = 0.05
const GILL_AT = 42
const GILL_SPAN = 3
const GILL_TURN = 0.1
const GILL_FAN = 0.16
const GILL_WAVE = 0.12
const GILL_HZ = 0.5
const GILLS = 4
const DRAW_PAD = 190
//
// Held in a hand (by its middle, or — as it is eaten from its head end —
// the hand gripping it further back, at `grip` of what is left of it)
// it fights for its life: it writhes — its
// body bending along its length, a wave running down it (HELD_WAVE rad
// per px at HELD_WAVE_HZ, HELD_WAVE_LONG of a wave over its length), the
// whole of it coiling one way and the other (HELD_COIL at HELD_COIL_HZ),
// now and then a sudden thrash (HELD_THRASH at HELD_THRASH_HZ, sharp by
// HELD_THRASH_SHARP) — and twists round its own length (where it is
// turned edge on it looks HELD_TWIST thinner; the twist runs down it at
// HELD_TWIST_HZ); its legs — two at its hips, two at its shoulders
// (HELD_LEGS: the spine's point of each) — kick HELD_KICK rad at
// HELD_KICK_HZ, their shins bent HELD_BEND. All of that as hard as it
// still struggles; dying, it goes limp and its two halves hang down off
// the hand (HELD_DROOP). Bitten, what is left of it ends in a torn
// wound (HELD_WOUND of its picture's height across): WOUND_TEETH shreds
// of flesh stand out of the cut, each its own length (WOUND_SHORT … 1 of
// WOUND_TOOTH px) and a little askew (WOUND_SKEW of its own width) — dark
// blood round it, the raw flesh (WOUND_CORE of its size) in its middle;
// the shreds fall anew with every bite (seeded by what is left).
//
const HELD_WAVE = 0.03
const HELD_WAVE_HZ = 1.7
const HELD_WAVE_LONG = 1.2
const HELD_COIL = 0.018
const HELD_COIL_HZ = 0.55
const HELD_THRASH = 0.035
const HELD_THRASH_HZ = 0.8
const HELD_THRASH_SHARP = 6
const HELD_TWIST = 0.45
const HELD_TWIST_HZ = 1.3
const HELD_DROOP = 0.85
const HELD_LEGS = [HIP, HIP + 3, SHOULDER, SHOULDER + 3]
const HELD_KICK = 0.7
const HELD_KICK_HZ = 3.4
const HELD_STEP = 0.45
const HELD_BEND = 0.7
const HELD_WOUND = 0.32
//
// The climber's jaws on a held newt's bitten end (drawHeld's `jaws`):
// closing on it for a bite, the body is pinched in at the teeth — `deep`
// px back from its end, BITE_PINCH of its thickness at most, easing out
// over BITE_PINCH_W px either way — and what lies in the mouth past them
// is pressed flatter (BITE_FLAT); the piece just bitten off, what is left
// still hangs on to it: its end drawn out in a strand all the way to the
// mouth's front (its last TEAR_POINTS points pulled on), thinning to
// TEAR_STRAND of its thickness at its end the more it stretches, until it
// snaps back at TEAR_SNAP of the tear.
//
const BITE_PINCH = 0.55
const BITE_PINCH_W = 5
const BITE_FLAT = 0.25
const TEAR_POINTS = 6
const TEAR_STRAND = 0.3
const TEAR_SNAP = 0.7
const WOUND_TEETH = 7
const WOUND_TOOTH = 6
const WOUND_SHORT = 0.25
const WOUND_SKEW = 0.7
const WOUND_CORE = 0.62
const WOUND_BACK = 2
const WOUND_SEED = 1000
//
// Held in a stalk-eye's coil (coil): its head and tail thrashing (see
// squirm) — SQUIRM px at their ends, its middle SQUIRM_HELD of its
// points either side held still, SQUIRM_HZ times a second, SQUIRM_WAVE
// rad a point on down it —, its legs kicking hard under its body: each
// hanging straight down from its hip, a fore leg leaning COIL_SPLAY rad
// toward its head and a hind one toward its tail, swung COIL_KICK rad
// either way COIL_KICK_HZ times a second, its shin bent in under the body
// COIL_BEND rad, give or take COIL_BEND_SWING of the swing; the coil lies
// along its body as its points AXIS_SPAN either side of its middle lie,
// pressing it in where it lies on its outline (over SQUEEZE_W px either
// side of each spot).
//
const SQUIRM = 9
const SQUIRM_HELD = 0.2
const SQUIRM_HZ = 3.4
const SQUIRM_WAVE = 0.25
const COIL_KICK = 0.4
const COIL_KICK_HZ = 7
const COIL_SPLAY = 0.35
const COIL_BEND = 0.6
const COIL_BEND_SWING = 0.5
const AXIS_SPAN = 6
const SQUEEZE_W = 4
const DOWN = Math.PI / 2
const HALF = 0.5
const PREFIX = 'blindNewt'
const MIDDLE = Math.round((SPINE - 1) * HALF)
const GUARD = Layout.STALK_EYES.find(eye => eye.guard)
const BAR_KEEP = 40
const STAKES_UP = 70
const STAKES_DOWN = 20
const STAKES_X = Layout.STAKES.x1 - 120
const STAKES_FLOOR = Layout.PLATFORMS.find(p => p.id === Layout.STAKES.on)
const TAU = Math.PI * 2
//
// The pool in the chamber's pocket (Habitat.dryGoal) it keeps out of — it
// fears water: its head goes no nearer the water than POOL_SHORE px (nor
// does a turn take it nearer); it drops off a wall or a ceiling
// only where all of it lands clear of the water (fallDry); one with any
// of it in the water (dropped in by the climber, tossed in) runs out of
// it to its nearer shore and on till all of it is out (wadeOut), heeding
// nothing else meanwhile.
//
const POOL_SHORE = 8
//
// Let go by a stalk-eye (uncoil) it is tossed up TOSS_UP px/s and falls
// back down onto its feet (fall.quick: never stunned on its back, its
// legs kicking), crouches LAND_CROUCH s and runs back the way it came — its
// middle thrown to TOSS_CLEAR px from the stalk-eye's foot at the least,
// TOSS_ON px on from where it was, on the side it came from (one that
// guards a way: over to the side it keeps), landing there as its flight
// ends (fall.flight). For
// QUICK_AFTER s after that any fall of its comes down on its feet too
// (running off down the slope it was thrown onto, it is never stunned
// on its back).
//
const TOSS_UP = 260
const LAND_CROUCH = 0.12
const QUICK_AFTER = 2.5
const TOSS_CLEAR = 90
const TOSS_ON = 30
//
// Its footfalls are heard no oftener than STEP_GAP s (heardStep).
//
const STEP_GAP = 0.06

/**
 * Creates a newt standing on a floor.
 * @param {Object} cfg
 * @param {Object} cfg.floor - The floor it stands on (Habitat)
 * @param {number} cfg.x - World X of its head
 * @param {number} [cfg.dir] - The way it heads (1 right, -1 left; none: either) — its body lies behind its head that way
 * @param {Object} cfg.parts - The animals' parts (EcoAtlas.bake)
 * @param {Array<Object>} cfg.holes - Every burrow (Burrow.get().holes)
 * @param {{open: boolean}} [cfg.way] - The way past the guarding stalk-eye (cave-eco.js; none: nothing bars it)
 * @param {boolean} [cfg.bare=false] - Its floor is a bare one of its own (Habitat.flat): no cave round it — no walls to climb, no rays cast (that floor's line is all the ground there is)
 * @returns {Object} Newt
 */
export function create(cfg) {
  const prefix = PREFIX
  const dir = cfg.dir ?? (Math.random() < HALF ? -1 : 1)
  const inst = {
    live: true,
    coiled: false,
    coilAt: [],
    coilPinch: 0,
    coilWay: { x: 0, y: 0, ax: 1, ay: 0, r: 0 },
    prefix,
    holes: cfg.holes,
    floor: cfg.floor.i,
    x: cfg.x,
    y: 0,
    dist: 0,
    dir,
    speed: 0,
    rush: false,
    pen: null,
    turn: { on: false, u: 0, time: TURN_TIME, kind: FLOOR, side: 1, start: 0, way: 1, dir: 1, pivot: 0, sloped: false, across: new Float32Array(TURN_REACH * 2 + 1), endedAt: -Infinity, shape: TurnShape.create(SPINE, LENGTH, HEAD_LEN) },
    round: { count: SPINE, xs: null, ys: null, nx: new Float32Array(SPINE), ny: new Float32Array(SPINE), wayX: new Float32Array(SPINE), wayY: new Float32Array(SPINE), c: null, s: null, shade: null },
    nearLeg: 1,
    roundLegs: { c: 1, out: 0, wide: HIP_WIDE, splay: FOOT_WIDE, near: 1, v: 0 },
    pieces: Array.from({ length: PAIRS * 2 + GILL_SIDES }, () => ({ at: 0, kind: 0, leg: 0 })),
    outline: cfg.bare ? [] : Surface.crawlRuns(),
    bare: Boolean(cfg.bare),
    way: cfg.way ?? null,
    barSide: sideOfBar(cfg.x),
    run: -1,
    runS: 0,
    runWay: 1,
    runFrom: 0,
    runTo: 0,
    runBack: false,
    runFlee: false,
    fall: { on: false, quick: false, flight: 0, stage: FALL.AIR, side: 0, bouts: new Float32Array(BOUTS.length * 2), bout: -1, t: 0, stun: 0, twitch: 0, dy: 0, vy: 0, h: 0, cx: 0, cy: 0, dir: 1, floor: -1, bow: 0, bowV: 0, hop: 0, hopV: 0, xs: new Float32Array(SPINE), ys: new Float32Array(SPINE), ups: new Int8Array(SPINE), tx: new Float32Array(SPINE), ty: new Float32Array(SPINE) },
    state: STATE.ROAM,
    t: 0,
    energy: HALF + HALF * Math.random(),
    restAt: 0,
    crouch: 0,
    landedSeen: 0,
    stripe: 0,
    stripePts: [],
    stripePool: [],
    fear: 0,
    fearX: 0,
    cameFrom: 1,
    shunX: 0,
    shunFar: 0,
    shunFor: 0,
    stungFor: 0,
    hurtFor: 0,
    quickFor: 0,
    startleFor: 0,
    hissFor: 0,
    hissWith: null,
    hissPart: null,
    hissIn: 0,
    hissAge: 0,
    hissUp: 0,
    hissed: false,
    strikeT: Infinity,
    snarlFor: 0,
    strikeAmp: 0,
    flinchFor: 0,
    lunging: false,
    startleX: 0,
    startleBite: false,
    temper: drawTemper(),
    twitchT: Infinity,
    angryFor: 0,
    shyFor: 0,
    rival: null,
    peaceAt: PEACE + Math.random() * PEACE_RANGE,
    goal: cfg.x,
    reachX: cfg.x,
    aimTurns: 0,
    runUp: null,
    dash: 0,
    pause: Math.random() * PAUSE_RANGE,
    waitFor: 0,
    bite: null,
    biteKind: null,
    tear: null,
    worm: null,
    flipped: null,
    mealOf: null,
    mealEnd: 0,
    leftover: null,
    pull: 0,
    wrench: { hard: 0, want: 0, t: 0 },
    paw: { on: false, share: 0, x: 0, y: 0, leg: -1, fx: 0, fy: 0 },
    headBack: 0,
    flung: 0,
    into: -1,
    passing: false,
    den: -1,
    denS: 0,
    stage: DEN.IN,
    denSide: 1,
    emergeAt: 0,
    exitTo: -1,
    shookAt: -Infinity,
    feltAt: 0,
    felt: { x: 0, y: 0, power: 0, src: 0 },
    phase: Math.random() * TAU,
    rise: 0,
    stillFor: 0,
    mouthful: { body: '', bit: '', scale: 1, bitScale: 1, left: 0, chewIn: 0, held: null },
    chews: 0,
    chewsSeen: 0,
    mouth: { x: 0, y: 0, angle: 0 },
    hold: { held: null, chewed: 0, left: 0, x: 0, y: 0, angle: 0 },
    aim: { on: false, x: 0, y: 0 },
    aimLift: 0,
    bits: Array.from({ length: BITS_MOST }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, spin: 0, down: false, part: '', scale: 1 })),
    jaw: 0,
    lunge: 0,
    snapFor: 0,
    sure: false,
    snapped: true,
    snapNow: false,
    hinge: { x: 0, y: 0, angle: 0, turn: 0, long: 1, mirrored: false },
    lipAt: { x: 0, y: 0 },
    trail: { v: new Float32Array(TRAIL_MOST), den: new Int16Array(TRAIL_MOST), dist: new Float64Array(TRAIL_MOST), head: 0, count: 0 },
    pv: new Float32Array(SPINE),
    mx: new Float32Array(SPINE),
    my: new Float32Array(SPINE),
    ox: new Float32Array(SPINE),
    oy: new Float32Array(SPINE),
    girth: new Float32Array(SPINE).fill(1),
    lieLens: new Float32Array(SPINE),
    even: newEven(),
    shade: new Float32Array(SPINE),
    drawn: false,
    pden: new Int16Array(SPINE),
    pk2: new Int16Array(SPINE),
    pv2: new Float32Array(SPINE),
    pt: new Float32Array(SPINE),
    pnx: new Float32Array(SPINE),
    pny: new Float32Array(SPINE),
    fixed: new Uint8Array(SPINE),
    ups: new Int8Array(SPINE),
    sp: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0 },
    xs: new Float32Array(SPINE),
    ys: new Float32Array(SPINE),
    ground: new Float32Array(SPINE),
    front: newLegs(cfg.parts, prefix, FRONT_PAIR, FRONT_STRETCH),
    hind: newLegs(cfg.parts, prefix, HIND_PAIR, 1),
    frontSet: false,
    hindSet: false,
    frontSide: 1,
    hindSide: 1,
    frontHip: { x: 0, y: 0 },
    hindHip: { x: 0, y: 0 },
    frontHands: [{ angle: 0, mirrored: false }, { angle: 0, mirrored: false }],
    hindHands: [{ angle: 0, mirrored: false }, { angle: 0, mirrored: false }],
    pose: { x: 0, y: 0, fx: 1, fy: 0, side: 1, speed: 0, rays: false, drop: undefined, reach: undefined, round: null, floor: cfg.bare ? cfg.floor : null },
    p: { x: 0, y: 0 },
    q: { x: 0, y: 0 },
    seen: false,
    thinkAt: 0,
    heardAt: 0,
    wade: false,
    stones: Array.from({ length: STONE.most }, () => ({ x: 0, y: 0, r: 0, share: 0 })),
    stoneN: 0,
    onStones: false,
    lag: 0
  }
  Object.assign(inst.round, { xs: inst.xs, ys: inst.ys, c: inst.turn.shape.c, s: inst.turn.shape.s, shade: inst.shade })
  spread(inst)
  lay(inst, cfg.floor, false)
  return inst
}

/**
 * The newt's thoughts: what it needs most now, by what its senses told
 * it — fear first.
 * @param {Object} inst - Newt
 * @param {number} dt - Seconds since it last thought
 * @param {Object} told - What its senses give it (cave-eco.js): danger (the climber or the hero is known to be near) at dangerX; contact (the hero is on its body and it is hungry, or — a pen's newt — in its pen: no fear, it turns on him); call (a pen's newt: the hero has come into its pen — lying in its burrow, it comes out at once at callX's side); flipX (lying in a burrow: a woodlouse on its back on its floor, a worm lying out, what it left half eaten — NaN: none — out at once at its side); rival (another newt it knows of near by, null: none); prey (what it knows it could eat, null: nothing) of preyKind at preyX — sure (a woodlouse on its back: nothing turns it from that), easy (a woodlouse on its back, a worm lying out: it rushes at it hungry or not, and fears no more), waits (another newt tears at it: its turn comes after) —, whether its mouth has reached it (touch), whether it is only a spot something stirred at (quiet: it goes there at a walk and waits)
 * @param {Object} eco - The burrows' world (its time, floors)
 */
export function think(inst, dt, told, eco) {
  inst.energy = Math.max(0, inst.energy - (BURN + (inst.speed > 0 ? BURN_MOVING : 0)) * dt)
  inst.bite = null
  inst.shunFor = Math.max(0, inst.shunFor - dt)
  inst.hurtFor = Math.max(0, inst.hurtFor - dt)
  const hurt = inst.hurtFor > 0
  const sure = Boolean(told.sure) && !hurt
  const contact = told.contact && !hurt
  inst.sure = sure
  const prey = Boolean(told.prey) && !hurt && (sure || !isShunned(inst, told.preyX))
  const easy = told.easy && prey
  inst.snarlFor = Math.max(0, inst.snarlFor - dt)
  inst.hissUp += ((inst.hissFor > 0 || inst.snarlFor > 0 ? 1 : 0) - inst.hissUp) * Math.min(1, dt * HISS_EASE)
  inst.shyFor = Math.max(0, inst.shyFor - dt)
  inst.flinchFor = Math.max(0, inst.flinchFor - dt)
  inst.angryFor = Math.max(0, inst.angryFor - dt)
  inst.fear = sure ? 0 : told.danger ? FEAR : (contact || easy) && inst.shyFor <= 0 ? 0 : Math.max(0, inst.fear - dt)
  inst.fearX = told.danger ? told.dangerX : inst.fearX
  inst.stungFor = Math.max(0, inst.stungFor - dt)
  inst.quickFor = Math.max(0, inst.quickFor - dt)
  inst.aim.on = false
  inst.rush = easy
  if (inst.fall.on || inst.coiled) return
  if (sure) {
    inst.startleFor = 0
    inst.snapFor = 0
    inst.hissFor > 0 && endFaceOff(inst)
  }
  if (inst.startleFor > 0) return startled(inst, dt, eco)
  if (inst.state === STATE.HIDING && inst.den >= 0) return inDen(inst, told, eco)
  if (inst.run >= 0) return sure ? comeDown(inst) : onWall(inst, dt, eco)
  inst.wade = inWater(inst, eco.floors[inst.floor])
  if (inst.wade) return wadeOut(inst, eco.floors[inst.floor])
  //
  // The hero on its body is its prey before anything else but its meal: it breaks off
  // its passing a burrow's mouth and a quarrel for him (told.contact).
  //
  if (inst.passing && inst.into >= 0 && !isTaken(inst, inst.into) && !easy && !contact) return
  if (inst.fear > 0) return flee(inst, inst.fearX, eco.floors[inst.floor])
  if (inst.state === STATE.HIDING && !easy && !contact) return
  contact && inst.hissFor > 0 && endFaceOff(inst)
  if (inst.hissFor > 0) return faceOff(inst, dt, eco)
  if (told.rival && !sure && !contact && inst.state === STATE.FIGHT) return goFor(inst, told.rival)
  if (told.rival && !easy && !contact && eco.time >= inst.peaceAt) return faceUp(inst, told.rival)
  inst.state === STATE.FIGHT && setState(inst, STATE.ROAM)
  if (inst.state === STATE.EAT && inst.t < inst.waitFor) return
  if (sure && told.waits) return standBy(inst, told.preyX)
  const hungry = isHungry(inst)
  const keen = hungry || easy || contact
  if (keen && prey && told.touch) return snap(inst, told)
  if (hungry && prey && told.quiet) return stalk(inst, told.preyX)
  if (keen && prey) return hunt(inst, told.preyX, told.preyY, eco.floors[inst.floor])
  inst.aimTurns = 0
  inst.runUp = null
  if (inst.state === STATE.HUNT) return watch(inst)
  if (inst.state === STATE.WATCH && (Math.abs(inst.goal - inst.x) > ARRIVE || inst.t < inst.waitFor)) return
  if (inst.state === STATE.HOME && inst.into >= 0 && !isTaken(inst, inst.into)) return
  roam(inst, eco.floors[inst.floor])
}

/**
 * Moves the newt on: its dashes and pauses toward its goal (turning round
 * where it lies), its body laid along its trail, its legs under it — or
 * its way down a burrow, its rest there and its way out; or its fall.
 * @param {Object} inst - Newt
 * @param {number} dt - Seconds to move it by
 * @param {Object} eco - The burrows' world: its time, floors, tremors
 * @param {boolean} seen - Whether it is in sight (its legs are worked out)
 */
export function onUpdate(inst, dt, eco, seen) {
  const floor = eco.floors[inst.floor]
  inst.t += dt
  inst.phase += dt * TAU
  inst.seen = seen
  if (inst.fall.on) fallFor(inst, dt, eco)
  else if (inst.coiled) inst.speed = 0
  else inst.den >= 0 ? burrow(inst, dt, eco, floor) : run(inst, dt, eco, floor)
  chew(inst, dt)
  tearing(inst, dt)
  strikeOn(inst, dt)
  inst.twitchT += dt
  openJaw(inst, dt)
  moveBits(inst, dt, floor)
  if (inst.fall.on) return layFalling(inst)
  inst.stillFor = inst.speed > 0 || inst.coiled ? 0 : inst.stillFor + dt
  const up = inst.stillFor < LIE_AFTER
  inst.rise += ((up ? 1 : 0) - inst.rise) * Math.min(1, (up ? RISE_RATE : LIE_RATE) * dt)
  inst.crouch += ((inst.state === STATE.FLEE && inst.speed > 0 ? 1 : 0) - inst.crouch) * Math.min(1, CROUCH_RATE * dt)
  inst.stripe += ((isHungry(inst) ? 1 : 0) - inst.stripe) * Math.min(1, STRIPE_RATE * dt)
  record(inst)
  lay(inst, eco.floors[inst.floor], seen, dt)
  inst.coiled && squirm(inst)
  inst.coiled && pressIn(inst)
  aimHead(inst, dt)
  seen ? carry(inst, dt) : dropLegs(inst)
}

/**
 * It stays where it is for `time` s — lying down once it has stood still
 * a moment (LIE_AFTER) — then roams on (the ready screen's newt waiting).
 * @param {Object} inst - Newt
 * @param {number} time - Seconds
 */
export function rest(inst, time) {
  inst.goal = inst.x
  inst.waitFor = time
  setState(inst, STATE.WATCH)
}

/**
 * It has eaten what it bit: its energy rises by the meal's worth, and —
 * out on a floor — it stays where it is, eating, as long as that takes
 * (its mouthful chewed meanwhile).
 * @param {Object} inst - Newt
 * @param {number} worth - 0 … 1
 */
export function feed(inst, worth) {
  inst.energy = Math.min(1, inst.energy + worth)
  if (inst.den >= 0) return
  inst.waitFor = Math.max(EAT_LEAST + EAT * worth, CHEWS * CHEW_TIME)
  inst.goal = inst.x
  setState(inst, STATE.EAT)
}

/**
 * Draws the stripe that glows down its back while it is hungry
 * (inst.stripe: 0 … 1): from its neck to its tail's tip, on its back as
 * its strip is drawn now (squeezed in a tight bend just as the body is),
 * STRIPE_IN px inside it — dimmer where its body lies farther from the
 * eye (drawn darker: gone at FAR_DARKEST), in runs of alike darkness
 * (STRIPE_SHADE_STEP) — broken where its back swaps sides (its body bent
 * back on itself: see EcoAtlas.drawStrip) and where its back's edge is
 * pulled apart across a bend (STRIPE_JUMP). Drawn right after its own
 * newt, so a newt lying over it covers its stripe as well.
 * @param {Object} inst - Newt
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{glow: Object, core: Object, batch: Object}} colors - The stripe's glow and core colours, and the PolyBatch it is laid in
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function drawStripe(inst, k, parts, colors, view) {
  if (inst.stripe < STRIPE_LEAST || !inst.seen || inst.fall.on || inst.x < view.left - DRAW_PAD || inst.x > view.right + DRAW_PAD || inst.y < view.top - DRAW_PAD || inst.y > view.bottom + DRAW_PAD) return
  const name = `${inst.prefix}Body`
  const part = parts[name]
  const neck = SPINE - 1 - HEAD_PTS
  const run = inst.stripePts
  run.length = 0
  let shade = -1
  const from = Math.ceil(EcoAtlas.tailFrom(name) * (SPINE - 1))
  for (let i = from; i <= neck; i++) {
    const v = Math.min(1, EcoAtlas.backOf(part, i / (SPINE - 1)) + STRIPE_IN / part.h)
    const at = inst.stripePool[i] ??= k.vec2(0, 0)
    inst.turn.on ? onRound(inst, part, i, v, at) : EcoAtlas.stripRow(k, part, inst.xs, inst.ys, SPINE, i, inst.ups[i], null, v, at)
    const jump = !inst.turn.on && run.length > 0 && Math.hypot(at.x - run[run.length - 1].x, at.y - run[run.length - 1].y) > LENGTH / (SPINE - 1) * STRIPE_JUMP
    if (jump || (i > from && !inst.turn.on && inst.ups[i] !== inst.ups[i - 1])) {
      drawStripeRun(inst, k, colors, run, shade)
      run.length = 0
      shade = inst.shade[i]
    }
    shade < 0 && (shade = inst.shade[i])
    run.push(at)
    if (i < neck && Math.abs(inst.shade[i] - shade) <= STRIPE_SHADE_STEP) continue
    drawStripeRun(inst, k, colors, run, shade)
    run.length = 0
    run.push(at)
    shade = inst.shade[i]
  }
}

/**
 * Whether a foot of it has come down since this was last asked and is
 * heard: no oftener than STEP_GAP s (ask every frame it may be heard).
 * @param {Object} inst - Newt
 * @param {number} time - Now (s, on the caller's clock)
 * @returns {boolean}
 */
export function heardStep(inst, time) {
  const landed = inst.front.landed + inst.hind.landed
  const was = inst.landedSeen
  inst.landedSeen = landed
  if (landed <= was || time - inst.heardAt < STEP_GAP) return false
  inst.heardAt = time
  return true
}

/**
 * How far down way `i` of the burrow it lies in a woodlouse may go now (px
 * from that way's mouth, see the header): over its tail in its own way —
 * none at all while it turns round to come up it or comes up it —, short
 * of the chamber in another while it lies there.
 * @param {Object} inst - Newt (lying in a burrow)
 * @param {number} i - The index of one of its burrow's mouths
 * @returns {number}
 */
export function roomIn(inst, i) {
  const len = inst.holes[i].den.len
  if (inst.den < 0) return len
  if (i !== inst.den) return inst.stage === DEN.IN ? len : len - CHAMBER_KEEP
  if (inst.stage === DEN.OUT || inst.stage === DEN.TURN) return 0
  return inst.denS - LENGTH - ROOM_GAP
}

/**
 * Keeps it in a pen: on its floor between the pen's ends only, hiding
 * down the burrow there (see the header).
 * @param {Object} inst - Newt
 * @param {{x1: number, x2: number}} pen - Its pen (one of Layout.NEWT_PENS)
 */
export function keepWithin(inst, pen) {
  inst.pen = pen
}

/**
 * Whether it is after prey right now.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isHunting(inst) {
  return inst.state === STATE.HUNT && inst.den < 0
}

/**
 * It has bitten the hero: its jaws snap shut, and it stands there a while
 * (as where prey was lost).
 * @param {Object} inst - Newt
 */
export function bitHero(inst) {
  inst.aim.on = false
  inst.goal = inst.x
  watch(inst)
}

/**
 * It goes to bite (unless it is biting already): its mouth opens wide —
 * with the very hiss it makes at another newt (see hisses) —, then its
 * jaws snap shut (see snapped).
 * @param {Object} inst - Newt
 */
export function startBite(inst) {
  if (inst.snapFor > 0) return
  inst.snapFor = BITE_SNAP
  inst.snapped = false
  inst.hissed = true
}

/**
 * Whether its jaws have snapped shut this very frame: the moment a bite
 * it started bites (once a bite).
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function snapped(inst) {
  const now = inst.snapNow
  inst.snapNow = false
  return now
}

/**
 * How wide it means to open its mouth going for the hero this frame
 * (0 … 1 of JAW_LUNGE: its nose nearer him, wider); said anew every frame.
 * @param {Object} inst - Newt
 * @param {number} open - 0 … 1
 */
export function gapeAt(inst, open) {
  inst.lunge = open
}

/**
 * Whether it stands at its meal out on a floor (eating, not coiled nor
 * falling): what it tears at stays in its jaws only so long.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isFeeding(inst) {
  return inst.state === STATE.EAT && inst.den < 0 && inst.run < 0 && !inst.coiled && !inst.fall.on
}

/**
 * Whether it is hungry: its energy under HUNGRY.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isHungry(inst) {
  return inst.energy < HUNGRY
}

/**
 * The newt it is going for right now (null: none).
 * @param {Object} inst - Newt
 * @returns {Object|null} The other newt
 */
export function rivalOf(inst) {
  return inst.state === STATE.FIGHT ? inst.rival : null
}

/**
 * A fight is over — it bit, or it was bitten: it runs off from the other
 * newt (it fears it for SCATTER s) and leaves fighting be for a while.
 * @param {Object} inst - Newt
 * @param {number} fromX - World X of the other newt
 * @param {Object} eco - The burrows' world (its time, floors)
 */
export function scatter(inst, fromX, eco) {
  inst.rival = null
  inst.fear = SCATTER
  inst.fearX = fromX
  inst.peaceAt = eco.time + PEACE + Math.random() * PEACE_RANGE
  flee(inst, fromX, eco.floors[inst.floor])
}

/**
 * Whether it is out in the cave (not in a burrow).
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isAbout(inst) {
  return inst.live && inst.den < 0
}

/**
 * Whether any of it is still in a burrow's bore: lodged in a burrow, or
 * coming out of one with its tail yet down it (it is drawn over the soil
 * then, the bore being painted in it: switched to the pass behind the soil
 * as soon as it was lodged in none, a newt coming out vanished for the
 * time its tail was under the ground line).
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isInBore(inst) {
  if (inst.den >= 0) return true
  for (let i = 0; i < SPINE; i++) if (inst.pden[i] >= 0) return true
  return false
}

/**
 * Puts it in a burrow, lying along it with its head in the chamber, to
 * come out later (how a newcomer comes into the burrows: up out of a
 * burrow).
 * @param {Object} inst - Newt
 * @param {Object} eco - The burrows' world
 * @param {number} hole - The burrow's index (one no other newt lies in)
 * @param {number} after - Seconds until it comes out (one that lurks: not till it is called)
 */
export function comeUpAt(inst, eco, hole, after) {
  const at = inst.holes[hole]
  inst.den = hole
  inst.floor = at.floor
  inst.x = at.x
  inst.barSide = sideOfBar(at.x)
  inst.dir = at.side
  inst.denS = at.den.len
  inst.stage = DEN.REST
  inst.restAt = eco.time
  inst.emergeAt = inst.pen?.lurks ? Infinity : eco.time + after
  at.lodge.who = inst
  setState(inst, STATE.HIDING)
  lieIn(inst, hole)
  lay(inst, eco.floors[inst.floor], false)
}

/**
 * The climber has let it go in the air: its body as it hung there falls
 * onto a floor (see DROP_SHIFTS) and, once down, it runs from the climber.
 * @param {Object} inst - Newt (just made, see cave-eco.js)
 * @param {Object} eco - The burrows' world (its time, floors)
 * @param {Float32Array} xs - World X of its body's points as it hung (SPINE, tail first)
 * @param {Float32Array} ys - World Y of them
 * @param {number} fromX - World X of the climber
 * @returns {boolean} False where no floor lies clear under it anywhere near
 */
export function drop(inst, eco, xs, ys, fromX) {
  for (let i = 0; i < SPINE; i++) {
    inst.xs[i] = xs[i]
    inst.ys[i] = ys[i]
  }
  inst.ups.fill(1)
  const fell = DROP_SHIFTS.some(shift => startFall(inst, eco, shift))
  if (!fell) return false
  inst.barSide = sideOfBar(inst.fall.cx)
  inst.fear = SCATTER
  inst.fearX = fromX
  setState(inst, STATE.FLEE)
  return true
}

/**
 * Whether a stalk-eye may coil round it now: alive and out on its floor,
 * on its feet there — turning round too (the coil ends the turn) — not
 * climbing nor falling, and not held already.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isCoilable(inst) {
  return inst.live && !inst.coiled && inst.den < 0 && inst.run < 0 && !inst.fall.on
}

/**
 * A stalk-eye has coiled round it: it stays where it was caught (a turn
 * it was making ends there), held fast, struggling (see SQUIRM), its
 * body pressed in by `pinch` of its thickness where the coil lies on it
 * (see SQUEEZE_W).
 * @param {Object} inst - Newt
 * @param {number[]} at - Where the coil lies on its outline: px along its body from its middle (along the way axisOf gives)
 * @param {number} pinch - How far it is pressed in there (of its thickness)
 * @param {number} fromX - World X of the stalk-eye's foot: the side of it the newt is on is the side it came from (which way its head points says nothing: one just turned round faces away)
 */
export function coil(inst, at, pinch, fromX) {
  inst.cameFrom = Math.sign(inst.xs[MIDDLE] - fromX) || -inst.dir || 1
  inst.coiled = true
  inst.turn.on && cutTurn(inst)
  inst.speed = 0
  inst.bite = null
  inst.coilAt = at.slice()
  inst.coilPinch = pinch
  endFaceOff(inst)
}

/**
 * The stalk-eye has let it go, tossing it up (see TOSS_UP): flung clear of
 * its foot to the side it came to it from (cameFrom, taken as it was
 * caught: the side of the foot it was on) — its middle at TOSS_CLEAR px from
 * the foot at the least (see tossedTo), where it comes down — and, down
 * again, it runs on that way as from danger, out of its reach, and keeps
 * out of it a while (see scare): lying where it was caught, it ran back
 * through the foot it faced away from, and was coiled again at once.
 * @param {Object} inst - Newt
 * @param {number} fromX - World X of the stalk-eye's foot
 * @param {Object} eco - The burrows' world (its floors)
 * @param {number} reach - How far from its foot the stalk-eye catches prey (px)
 */
export function uncoil(inst, fromX, eco, reach) {
  inst.coiled = false
  inst.frontSet = false
  inst.hindSet = false
  const way = inst.cameFrom
  const mid = inst.xs[MIDDLE]
  const shift = tossedTo(mid, fromX, way) - mid
  scare(inst, fromX, eco, reach, mid + shift - way * LENGTH)
  inst.quickFor = QUICK_AFTER
  if (!startFall(inst, eco, shift) && !startFall(inst, eco, 0)) return
  const fall = inst.fall
  fall.vy = -TOSS_UP
  fall.flight = (TOSS_UP + Math.sqrt(TOSS_UP * TOSS_UP + 2 * FALL_G * fall.h)) / FALL_G
}

/**
 * A stalk-eye has struck near it (caught another newt) or let it go: it
 * runs from its foot (or from runFrom: let go, from just behind itself,
 * so back the way it came) as from danger, out of its reach, and keeps
 * out of it a while (see SHUN) — out on its floor at once (unless it is
 * on its way down a burrow already), on a wall or falling as soon as it
 * is down.
 * @param {Object} inst - Newt
 * @param {number} fromX - World X of the stalk-eye's foot
 * @param {Object} eco - The burrows' world (its floors)
 * @param {number} reach - How far from its foot the stalk-eye catches prey (px)
 * @param {number} [runFrom=fromX] - World X it runs away from
 */
export function scare(inst, fromX, eco, reach, runFrom = fromX) {
  inst.fear = FEAR
  inst.fearX = runFrom
  inst.shunX = fromX
  inst.shunFar = reach + LENGTH
  inst.shunFor = SHUN
  const free = !inst.coiled && inst.den < 0 && inst.run < 0 && !inst.fall.on && !inst.passing
  free && flee(inst, runFrom, eco.floors[inst.floor])
}

/**
 * The hero has come down on its body (see STARTLE): it twitches at once
 * and holds still, then turns on him; one after a woodlouse on its back (told.sure), eating or
 * bolting from a fang only twitches.
 * @param {Object} inst - Newt
 * @param {number} fromX - World X where he came down
 * @param {boolean} canBite - He may be bitten (it may turn on him; else it runs)
 */
export function startle(inst, fromX, canBite) {
  if (inst.den >= 0 || inst.coiled || inst.run >= 0 || inst.fall.on || inst.startleFor > 0) return
  inst.twitchT = 0
  if (inst.sure || isFeeding(inst) || inst.stungFor > 0) return
  const react = REACT[inst.temper]
  inst.startleFor = react.freeze[0] + Math.random() * (react.freeze[1] - react.freeze[0])
  inst.startleX = fromX
  inst.startleBite = canBite
  inst.goal = inst.x
  inst.pause = inst.startleFor
  endFaceOff(inst)
}

/**
 * A grasshopper is stirring at a world X on the way it faces (see
 * FLINCH_GAP): it jerks at it — its head and forebody thrown toward it —
 * unless it is busy, or has just done so.
 * @param {Object} inst - Newt
 * @param {number} x - World X of the grasshopper
 * @returns {boolean} Whether it jerked
 */
export function flinch(inst, x) {
  const free = inst.state === STATE.ROAM || inst.state === STATE.WATCH
  const idle = inst.den < 0 && inst.run < 0 && !inst.fall.on && !inst.coiled && inst.mouthful.left <= 0 && inst.startleFor <= 0 && inst.hissFor <= 0 && inst.fear <= 0
  if (!free || !idle || inst.flinchFor > 0 || inst.strikeT < STRIKE_TIME || inst.turn.on || (x - mouthAt(inst).x) * inst.dir <= 0) return false
  inst.flinchFor = FLINCH_GAP + Math.random() * FLINCH_RANGE
  inst.strikeT = 0
  inst.lunging = true
  return true
}

/**
 * Whether the strike it flinched with has just come all the way out (told
 * once): its jaws are where they reach furthest, the moment it may have
 * caught what it jerked at.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function lunged(inst) {
  if (!inst.lunging || inst.strikeT < STRIKE.out) return false
  inst.lunging = false
  return true
}

/**
 * Whether it has just hissed at another newt (see HISS_MIN): told once.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function hisses(inst) {
  const hissed = inst.hissed
  inst.hissed = false
  return hissed
}

/**
 * Whether it goes for the hero now, over a start (see ANGRY).
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function isAngry(inst) {
  return inst.angryFor > 0
}

/**
 * A thorn shooter's fang has hit it at a world X: it bolts from there (see
 * STUNG), out of the shooter's reach, whatever it was at.
 * @param {Object} inst - Newt
 * @param {number} fromX - World X where it was hit
 * @param {Object} eco - The burrows' world (its floors)
 * @param {number} reach - How far it runs from there at the least (px)
 * @param {boolean} comesBack - It has left a meal there: it does not shun the place once it hurts no more
 */
export function sting(inst, fromX, eco, reach, comesBack) {
  inst.sure = false
  inst.startleFor = 0
  inst.hurtFor = HURT
  scare(inst, fromX, eco, reach)
  comesBack && (inst.shunFor = 0)
  inst.stungFor = STUNG
  inst.fear = Math.max(inst.fear, STUNG)
}

/**
 * Its body round its middle as a stalk-eye's coil lies round it (written
 * to `out`): the middle of its body there (x, y — its body's own middle
 * line, not its picture's), the way along it (ax, ay: unit) and half its
 * thickness (r).
 * @param {Object} inst - Newt
 * @param {Object} out - Written
 * @returns {Object} out
 */
export function axisOf(inst, out) {
  const a = MIDDLE - AXIS_SPAN
  const b = MIDDLE + AXIS_SPAN
  const dx = inst.mx[b] - inst.mx[a]
  const dy = inst.my[b] - inst.my[a]
  const len = Math.hypot(dx, dy) || 1
  out.x = inst.mx[MIDDLE]
  out.y = inst.my[MIDDLE]
  out.ax = dx / len
  out.ay = dy / len
  out.r = EcoAtlas.bodyHalf(`${inst.prefix}Body`, MIDDLE / (SPINE - 1))
  return out
}

/**
 * Its body `along` px from its middle along it (along the way axisOf
 * gives; its points eased between) as it is drawn now: the middle of its
 * body there and half its thickness (written to `out`: x, y, r) — both
 * as thin as its strip is drawn there (girth: farther from the eye, or
 * pressed in by a coil), its strip thinned about its spine.
 * @param {Object} inst - Newt
 * @param {number} along - Px along its body from its middle
 * @param {Object} out - Written
 * @returns {Object} out
 */
export function bodyAt(inst, along, out) {
  const at = Math.max(0, Math.min(SPINE - 1, MIDDLE + along / (LENGTH / (SPINE - 1))))
  const i = Math.min(SPINE - 2, Math.floor(at))
  const t = at - i
  const name = `${inst.prefix}Body`
  const girth = inst.girth[i] + (inst.girth[i + 1] - inst.girth[i]) * t
  const sx = inst.xs[i] + (inst.xs[i + 1] - inst.xs[i]) * t
  const sy = inst.ys[i] + (inst.ys[i + 1] - inst.ys[i]) * t
  out.x = sx + (inst.mx[i] + (inst.mx[i + 1] - inst.mx[i]) * t - sx) * girth
  out.y = sy + (inst.my[i] + (inst.my[i + 1] - inst.my[i]) * t - sy) * girth
  out.r = EcoAtlas.bodyHalf(name, at / (SPINE - 1)) * girth
  return out
}

/**
 * The body at its spine's point `i` as bodyAt gives it (the middle of its
 * body there and half its thickness), out on a floor; null for a point
 * down a burrow.
 * @param {Object} inst - Newt
 * @param {number} i - Index of its spine's point, 0 (tail) … xs.length - 1
 * @param {Object} out - Written: x, y, r
 * @returns {Object|null} out
 */
export function bodyPointAt(inst, i, out) {
  return inst.pden[i] >= 0 ? null : bodyAt(inst, (i - MIDDLE) * (LENGTH / (SPINE - 1)), out)
}

/**
 * The middle of its body as it lies now (written to `out`).
 * @param {Object} inst - Newt
 * @param {{x: number, y: number}} out - Written: world point
 * @returns {{x: number, y: number}} out
 */
export function middleOf(inst, out) {
  out.x = inst.xs[MIDDLE]
  out.y = inst.ys[MIDDLE]
  return out
}

/**
 * Where its nose is now (its mouth's place, just under its snout's tip):
 * what touches prey.
 * @param {Object} inst - Newt
 * @returns {{x: number, y: number}}
 */
export function noseOf(inst) {
  return mouthAt(inst)
}

/**
 * Takes what it has bitten into its mouth, to chew it CHEWS times.
 * @param {Object} inst - Newt
 * @param {string|null} body - The animals' part it is drawn as (null: what it holds draws itself, see held)
 * @param {string|Array<string>} bit - The part a bit torn off it is drawn as (a list: any of them, by chance)
 * @param {number} scale - How big the mouthful is drawn
 * @param {number} bitScale - How big a bit of it is drawn
 * @param {Object|null} [held=null] - What it holds in its jaws while it chews it — a whole runner, a piece torn off a woodlouse (cave-eco.js draws it)
 */
export function takeMouthful(inst, body, bit, scale, bitScale, held = null) {
  const m = inst.mouthful
  m.body = body
  m.bit = bit
  m.scale = scale
  m.bitScale = bitScale
  m.left = CHEWS
  m.chewIn = CHEW_TIME
  m.held = held
}

/**
 * Forgets the stones it was told of (addStone): said anew every frame.
 * @param {Object} inst - Newt
 */
export function clearStones(inst) {
  inst.stoneN = 0
}

/**
 * A ball lying under it or just before it (a woodlouse's: cave-eco.js), a
 * stone to it (see STONE): its body is laid over it where it lies over it.
 * @param {Object} inst - Newt
 * @param {number} x - World X of the ball's middle
 * @param {number} y - World Y of it
 * @param {number} r - Its radius (px)
 * @param {number} share - How much of a stone it is to it by now (0 … 1: one that has come to lie under it grows into one)
 */
export function addStone(inst, x, y, r, share) {
  if (inst.stoneN >= STONE.most) return
  const stone = inst.stones[inst.stoneN++]
  stone.x = x
  stone.y = y
  stone.r = r
  stone.share = share
}

/**
 * It pulls at what its jaws have closed on (a piece of a woodlouse it
 * tears off: cave-eco.js): out on a floor its head comes up PULL_LIFT px
 * and draws back (see PULL_BACK) the harder it pulls.
 * @param {Object} inst - Newt
 * @param {number} share - How hard, 0 … 1
 */
export function pullAt(inst, share) {
  inst.pull = share
}

/**
 * The piece it pulled at has given all at once (see RECOIL).
 * @param {Object} inst - Newt
 */
export function recoil(inst) {
  inst.flung = RECOIL
  for (let n = 0; n < RECOIL_BITS; n++) tearBit(inst)
}

/**
 * It hisses at another newt over what both of them eat (see SNARL), its
 * head up and struck out; not with its jaws busy, turning, falling, in a
 * burrow or while its last strike is out.
 * @param {Object} inst - Newt
 * @returns {boolean} Whether it does
 */
export function snarl(inst) {
  const busy = inst.mouthful.left > 0 || inst.turn.on || inst.fall.on || inst.coiled || inst.den >= 0 || inst.run >= 0
  if (busy || inst.strikeT < STRIKE_TIME) return false
  inst.snarlFor = SNARL
  inst.strikeT = 0
  inst.hissed = true
  return true
}

/**
 * It shakes its head with what its jaws have closed on (see WRENCH); said
 * anew every frame.
 * @param {Object} inst - Newt
 * @param {number} hard - How hard, 0 … 1
 */
export function wrench(inst, hard) {
  inst.wrench.want = hard
}

/**
 * It holds down what lies at (x, y) with its near fore foot (see PAW);
 * said anew every frame.
 * @param {Object} inst - Newt
 * @param {number} x - World X the foot is laid on
 * @param {number} y - World Y of it
 */
export function pin(inst, x, y) {
  inst.paw.on = true
  inst.paw.x = x
  inst.paw.y = y
}

/**
 * Draws the leg it holds something down with once more, over that (drawn
 * over the newts).
 * @param {Object} inst - Newt
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 */
export function drawPaw(inst, k, parts) {
  const { paw } = inst
  if (paw.leg < 0 || paw.share <= 0 || !inst.seen || inst.turn.on || inst.fall.on || inst.coiled) return
  drawLeg(inst, k, parts, inst.front, paw.leg, paw.leg, inst.frontSide < 0, false, inst.frontHands[paw.leg])
}

/**
 * World X of its shoulder: how far its fore feet reach is counted from it.
 * @param {Object} inst - Newt
 * @returns {number}
 */
export function shoulderX(inst) {
  return inst.xs[SHOULDER]
}

/**
 * The animal it holds in its jaws while it chews it (null: none), how
 * many chews of it are done, and where its mouth is.
 * @param {Object} inst - Newt
 * @returns {{held: Object, chewed: number, left: number, x: number, y: number, angle: number}|null}
 */
export function holding(inst) {
  const m = inst.mouthful
  if (!m.held || m.left <= 0) return null
  const mouth = mouthAt(inst)
  inst.hold.held = m.held
  inst.hold.chewed = CHEWS - m.left
  inst.hold.left = m.left / CHEWS
  inst.hold.x = mouth.x
  inst.hold.y = mouth.y
  inst.hold.angle = mouth.angle
  return inst.hold
}

/**
 * Whether it can go to x on its floor: not past the guarding stalk-eye
 * while the way there is shut.
 * @param {Object} inst - Newt
 * @param {Object} floor - Its floor
 * @param {number} x - World X
 * @returns {boolean}
 */
export function canGo(inst, floor, x) {
  return barred(inst, floor, x) === x
}

/**
 * Whether it has chewed since chewed() was last asked, which goes on telling of it.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function justChewed(inst) {
  return inst.chews > inst.chewsSeen
}

/**
 * Whether it has chewed since this was last asked.
 * @param {Object} inst - Newt
 * @returns {boolean}
 */
export function chewed(inst) {
  const was = inst.chewsSeen
  inst.chewsSeen = inst.chews
  return inst.chews > was
}

/**
 * Draws a newt held in the climber's hand: writhing, twisting round its
 * own length, its legs kicking in the air — as hard as it still
 * struggles; limp, hanging down off the hand. Bitten, it shows only what
 * is left of it (eaten from its head end, the hand's grip moved back
 * along it), its end a torn, bleeding wound — where that wound is, is
 * written to spine.woundX / woundY.
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{xs: Float32Array, ys: Float32Array, girth: Float32Array, woundX: number, woundY: number, wound: Object}} spine - Arrays to lay its body in (SPINE points at least) and its wound's (pts, idx, teeth, rim and core colours)
 * @param {number} x - World X of the hand's grip
 * @param {number} y - World Y of the hand's grip
 * @param {number} turn - The way its bitten end lies from the grip (rad)
 * @param {number} struggle - How hard it struggles, 0 … 1
 * @param {number} share - How much of it is left, 0 … 1
 * @param {number} grip - Where the hand holds it: its share of what is left, from the tail's tip (0.5: by its middle)
 * @param {number} time - The world's time (s)
 * @param {{squeeze: number, tear: number, deep: number, gap: number}|null} [jaws=null] - The climber's jaws on its bitten end (see BITE_PINCH): squeeze 0 … 1 as they close on it `deep` px from its end, tear 1 … 0 once they have bitten a piece off, `gap` px from its end to the mouth's front
 */
export function drawHeld(k, parts, spine, x, y, turn, struggle, share, grip, time, jaws = null) {
  const body = parts[`${PREFIX}Body`]
  writhe(spine, x, y, turn, struggle, share, grip, time, Boolean(jaws))
  jaws && shapeBite(spine, share, jaws)
  drawLooseLegs(k, parts, PREFIX, spine.xs, spine.ys, share, struggle, time)
  EcoAtlas.drawStrip(k, body, spine.xs, spine.ys, SPINE, 1, spine.girth, 1, share)
  spine.woundX = spine.xs[SPINE - 1]
  spine.woundY = spine.ys[SPINE - 1]
  share < 1 && drawWound(k, spine, body, share)
}

/**
 * Draws the newt: its far legs, its body laid along its trail, its
 * gills, its near legs —
 * each leg with its hand on the ground, or on a burrow's floor.
 * @param {Object} inst - Newt
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, k, parts, view) {
  if (!inst.seen || inst.x < view.left - DRAW_PAD || inst.x > view.right + DRAW_PAD || inst.y < view.top - DRAW_PAD || inst.y > view.bottom + DRAW_PAD) return
  if (inst.fall.on) return drawFalling(inst, k, parts)
  if (inst.coiled) return drawCoiled(inst, k, parts)
  if (inst.turn.on) return drawTurning(inst, k, parts)
  const near = inst.nearLeg
  const far = 1 - near
  const name = `${inst.prefix}Body`
  const body = parts[name]
  const open = inst.jaw > JAW_SHUT && Boolean(body.jaw)
  body.jaw && hingeOf(inst, body)
  drawLeg(inst, k, parts, inst.front, far, far, inst.frontSide < 0, true, inst.frontHands[far])
  drawLeg(inst, k, parts, inst.hind, far, HIND_PIC + far, inst.hindSide < 0, true, inst.hindHands[far])
  EcoAtlas.drawStrip(k, open ? parts[EcoAtlas.openOf(name)] : body, inst.xs, inst.ys, SPINE, inst.ups)
  drawGills(inst, k, parts)
  inst.mouthful.left > 0 && drawMouthful(inst, k, parts, body)
  open && drawJaw(inst, k, parts[body.jaw.name])
  drawLeg(inst, k, parts, inst.front, near, near, inst.frontSide < 0, false, inst.frontHands[near])
  drawLeg(inst, k, parts, inst.hind, near, HIND_PIC + near, inst.hindSide < 0, false, inst.hindHands[near])
  drawBits(inst, k, parts)
}
//
// Turning round: its round body from its tail to its snout, what comes
// later nearer to the viewer, and its legs and gills between the parts of
// it they lie between (see ROUND_ROOM).
//
function drawTurning(inst, k, parts) {
  const { c } = inst.turn.shape
  const { pieces } = inst
  for (let leg = 0; leg < PAIRS; leg++) {
    setPiece(inst, pieces[leg * 2], PIECE.FRONT, leg, SHOULDER, sideOfLeg(inst, leg) * c[SHOULDER])
    setPiece(inst, pieces[leg * 2 + 1], PIECE.HIND, leg, HIP, sideOfLeg(inst, leg) * c[HIP])
  }
  setPiece(inst, pieces[PAIRS * 2], PIECE.GILLS, 1, GILL_AT, c[GILL_AT])
  setPiece(inst, pieces[PAIRS * 2 + 1], PIECE.GILLS, -1, GILL_AT, -c[GILL_AT])
  pieces.sort(byPlace)
  EcoAtlas.layRound(k, parts[`${inst.prefix}Body`], inst.round)
  let from = 0
  for (const piece of pieces) {
    EcoAtlas.drawRound(k, from, piece.at)
    from = Math.max(from, piece.at)
    drawPiece(inst, k, parts, piece)
  }
  EcoAtlas.drawRound(k, from, SPINE - 1)
  drawBits(inst, k, parts)
}
//
// Which flank a leg is on: 1 the one that was near as the turn began.
//
function sideOfLeg(inst, leg) {
  return leg === inst.nearLeg ? 1 : -1
}
//
// A leg or a flank's gills rooted at the spine's point `root`: drawn after
// what lies much farther than that and — on its far side (`near` below 0)
// — before all the rest, on its near one after all that lies about as near.
//
function setPiece(inst, piece, kind, leg, root, near) {
  const { z } = inst.turn.shape
  const edge = z[root] + (near < 0 ? -ROUND_ROOM : ROUND_ROOM)
  let at = 0
  while (at < SPINE - 1 && z[at] < edge) at++
  piece.at = at
  piece.kind = kind
  piece.leg = leg
}
function byPlace(a, b) {
  return a.at - b.at || b.kind - a.kind
}
function drawPiece(inst, k, parts, { kind, leg }) {
  if (kind === PIECE.GILLS) return drawRoundGills(inst, k, parts, leg)
  const front = kind === PIECE.FRONT
  const root = front ? SHOULDER : HIP
  const c = inst.turn.shape.c[root]
  const tint = EcoAtlas.sideTint(k, HALF + HALF * c * sideOfLeg(inst, leg), inst.shade[root])
  const legs = front ? inst.front : inst.hind
  const hand = (front ? inst.frontHands : inst.hindHands)[leg]
  drawLeg(inst, k, parts, legs, leg, front ? leg : HIND_PIC + leg, (front ? inst.frontSide : inst.hindSide) < 0, false, hand, tint, Math.max(HAND_THIN, Math.abs(c)))
}
//
// The gills of one flank as it turns (`flank`: 1 the one that was near as
// the turn began): lying back along its neck and standing out to their
// side, so seen from the front they frame its head.
//
function drawRoundGills(inst, k, parts, flank) {
  const { round } = inst
  const { c, s } = inst.turn.shape
  const aside = -flank * s[GILL_AT]
  const back = aside * GILL_ASIDE - c[GILL_AT] * Math.sqrt(1 - GILL_ASIDE * GILL_ASIDE * s[GILL_AT] * s[GILL_AT])
  const mirrored = back * round.wayX[GILL_AT] > 0 || (back * round.wayX[GILL_AT] === 0 && flank > 0)
  const x = inst.xs[GILL_AT] + round.wayX[GILL_AT] * aside * GILL_WIDE
  const y = inst.ys[GILL_AT] + round.wayY[GILL_AT] * aside * GILL_WIDE
  const axis = Math.atan2(round.wayY[GILL_AT] * back, round.wayX[GILL_AT] * back) + (mirrored ? 0 : Math.PI)
  const long = Math.max(GILL_THIN, Math.min(1, Math.abs(back)))
  for (let i = 0; i < GILLS; i++) {
    const lift = GILL_TURN + i * GILL_FAN + Math.sin(inst.phase * GILL_HZ + i) * GILL_WAVE
    EcoAtlas.drawPart(k, parts[`blindNewtGill${i}`], x, y, axis + lift * (mirrored ? -1 : 1), mirrored, 1, 1, false, long)
  }
}
//
// Where row `v` of its picture lies on its round body as it turns, at the
// spine's point i.
//
function onRound(inst, part, i, v, out) {
  out.x = inst.xs[i] + inst.round.nx[i] * (HALF - v) * part.h
  out.y = inst.ys[i] + inst.round.ny[i] * (HALF - v) * part.h
  return out
}
//
// One run of the stripe, as lit as its stretch of body is near.
//
function drawStripeRun(inst, k, colors, run, shade) {
  const lit = inst.stripe * Math.max(0, 1 - shade / FAR_DARKEST)
  if (run.length < 2 || lit < STRIPE_LEAST) return
  for (let n = 0; n < STRIPE_GLOW.length; n++) {
    const [width, alpha] = STRIPE_GLOW[n]
    PolyBatch.addTaperedRibbon(colors.batch, run, width, width, n === STRIPE_GLOW.length - 1 ? colors.core : colors.glow, false)
    PolyBatch.flush(colors.batch, k, alpha * lit)
  }
}
function setState(inst, state) {
  inst.state = state
  inst.t = 0
}
//
// Its head's nod as it looks about, standing out on its floor.
//
function idleLook(inst) {
  return inst.speed > 0 || inst.den >= 0 || inst.run >= 0 ? 0 : LOOK * (HALF + HALF * Math.sin(inst.phase * LOOK_HZ))
}
//
// Chewing its mouthful while it eats (it swallows the rest once it stops
// eating): a chew every CHEW_TIME s, bits torn off with each.
//
function chew(inst, dt) {
  const m = inst.mouthful
  if (m.left <= 0) return
  if (inst.state !== STATE.EAT) {
    m.left = 0
    m.held = null
    return
  }
  m.chewIn -= dt
  if (m.chewIn > 0) return
  m.chewIn += CHEW_TIME
  m.left--
  inst.chews++
  m.left > 0 || (m.held = null)
  for (let n = 0; n < BITS_PER_CHEW; n++) tearBit(inst)
}
//
// What goes on with it as it tears and swallows: its shaking and its foot
// on the prey come and go (said anew every frame).
//
function tearing(inst, dt) {
  const { wrench: shaken, paw } = inst
  shaken.hard += (shaken.want - shaken.hard) * Math.min(1, dt * WRENCH.rate)
  shaken.t = shaken.hard < WRENCH_LEAST ? 0 : shaken.t + dt
  shaken.want = 0
  paw.share = Math.max(0, Math.min(1, paw.share + (paw.on ? PAW.rate : -PAW.rate) * dt))
  paw.on = false
}
function tearBit(inst) {
  const bit = inst.bits.find(b => b.life <= 0)
  if (!bit) return
  mouthAt(inst)
  const out = Math.random() * Math.PI + Math.PI
  bit.life = BIT_LIFE
  bit.x = inst.mouth.x
  bit.y = inst.mouth.y
  bit.vx = Math.cos(out) * BIT_SPEED * Math.random()
  bit.vy = Math.sin(out) * BIT_SPEED * Math.random()
  bit.rot = Math.random() * TAU
  bit.spin = (Math.random() - HALF) * TAU * 2
  bit.down = false
  const parts = inst.mouthful.bit
  bit.part = Array.isArray(parts) ? parts[Math.floor(Math.random() * parts.length)] : parts
  bit.scale = inst.mouthful.bitScale
}
//
// The torn bits fly, fall onto the floor under them and lie there till
// they fade.
//
function moveBits(inst, dt, floor) {
  for (let i = 0; i < inst.bits.length; i++) {
    const bit = inst.bits[i]
    if (bit.life <= 0) continue
    bit.life -= dt
    if (bit.down) continue
    bit.vy += BIT_G * dt
    bit.x += bit.vx * dt
    bit.y += bit.vy * dt
    bit.rot += bit.spin * dt
    const ground = Habitat.walkY(floor, bit.x)
    bit.down = bit.y >= ground
    bit.down && (bit.y = ground)
  }
}
//
// Where its mouth is (and the way its head points), written to
// inst.mouth (and returned).
//
function mouthAt(inst) {
  const head = SPINE - 1
  const dx = inst.xs[head] - inst.xs[head - 1]
  const dy = inst.ys[head] - inst.ys[head - 1]
  const len = Math.hypot(dx, dy) || 1
  inst.mouth.x = inst.xs[head] + dx / len * MOUTH_AHEAD
  inst.mouth.y = inst.ys[head] + dy / len * MOUTH_AHEAD + MOUTH_DOWN
  inst.mouth.angle = Math.atan2(dy, dx)
  return inst.mouth
}
function drawMouthful(inst, k, parts, body) {
  const m = inst.mouthful
  const part = m.body ? parts[m.body] : null
  if (!part) return
  mouthAt(inst)
  body.jaw && betweenLips(inst, body)
  const share = MOUTHFUL_LEAST + (1 - MOUTHFUL_LEAST) * m.left / CHEWS
  EcoAtlas.drawPart(k, part, inst.mouth.x, inst.mouth.y, inst.mouth.angle, inst.dir < 0, 1, m.scale * share)
}
function drawBits(inst, k, parts) {
  for (let i = 0; i < inst.bits.length; i++) {
    const bit = inst.bits[i]
    const part = bit.life > 0 ? parts[bit.part] : null
    part && EcoAtlas.drawPart(k, part, bit.x, bit.y, bit.rot, false, Math.min(1, bit.life / BIT_FADE), bit.scale)
  }
}
//
// How wide its mouth is to be now — at the height of each chew, as it
// closes in on what it hunts — eased to.
//
function openJaw(inst, dt) {
  const m = inst.mouthful
  const closing = inst.state === STATE.HUNT && inst.den < 0 && inst.run < 0 ? Math.max(0, 1 - Math.abs(inst.reachX - inst.x) / JAW_NEAR) : 0
  inst.snapFor = Math.max(0, inst.snapFor - dt)
  const shut = inst.snapFor > 0 && inst.snapFor <= BITE_SHUT
  shut && !inst.snapped && (inst.snapNow = inst.snapped = true)
  const lunge = JAW_LUNGE * (inst.snapFor > 0 ? 1 : inst.lunge)
  const want = m.left > 0 ? JAW_CHEW * Math.sin(Math.PI * (1 - m.chewIn / CHEW_TIME)) : shut ? 0 : Math.max(JAW_WIDE * closing, lunge, STRIKE.gape * inst.strikeAmp)
  inst.lunge = 0
  inst.jaw += (want - inst.jaw) * Math.min(1, (want < inst.jaw ? JAW_SNAP : JAW_RATE) * dt)
}
//
// Its mouth's corner as its strip lays it, the way its jaw turns about it
// now (turn, and angle: the jaw's picture's own turn, mirrored where its
// back lies on its spine's right) and how much its strip squeezes the
// picture along it — kept in inst.hinge.
//
function hingeOf(inst, body) {
  const lip = body.jaw.lip
  const h = inst.hinge
  const at = Math.min(SPINE - 2, Math.floor(lip[0][0] * (SPINE - 1)))
  const tx = inst.xs[at + 1] - inst.xs[at]
  const ty = inst.ys[at + 1] - inst.ys[at]
  const up = inst.ups[at + 1]
  onStrip(inst, body, lip[0][0], lip[0][1], h)
  h.turn = inst.jaw * up
  h.angle = Math.atan2(ty, tx) + (up < 0 ? Math.PI : 0) + h.turn
  h.mirrored = up < 0
  h.long = Math.hypot(tx, ty) * (SPINE - 1) / body.w
}
//
// Its mouthful held between its lips: by the front of its upper lip
// turned half way down with its jaw.
//
function betweenLips(inst, body) {
  const lip = body.jaw.lip
  const h = inst.hinge
  const p = onStrip(inst, body, lip[lip.length - 2][0], lip[lip.length - 2][1], inst.lipAt)
  const half = h.turn * HALF
  const dx = p.x - h.x
  const dy = p.y - h.y
  inst.mouth.x = h.x + dx * Math.cos(half) - dy * Math.sin(half)
  inst.mouth.y = h.y + dx * Math.sin(half) + dy * Math.cos(half)
}
function drawJaw(inst, k, part) {
  const h = inst.hinge
  part && EcoAtlas.drawPart(k, part, h.x, h.y, h.angle, h.mirrored, 1, 1, false, h.long)
}
//
// Where its strip lays a point of its picture (u of the way to its snout,
// v of its height down from its back), written to `out`.
//
function onStrip(inst, part, u, v, out) {
  const at = u * (SPINE - 1)
  const i = Math.min(SPINE - 2, Math.floor(at))
  const f = at - i
  const tx = inst.xs[i + 1] - inst.xs[i]
  const ty = inst.ys[i + 1] - inst.ys[i]
  const len = Math.hypot(tx, ty) || 1
  const off = (HALF - v) * part.h * inst.ups[i + 1] / len
  out.x = inst.xs[i] + tx * f + ty * off
  out.y = inst.ys[i] + ty * f - tx * off
  return out
}
//
// From danger: away from it, for the nearest free burrow of its kind on
// its floor that lies that way, and down it; with none it runs on that
// way (never back past the danger to a burrow behind it; on out of a
// place it shuns) — but driven into a corner (less than CORNER px of
// floor left that way, no burrow there) it runs up the wall there, or,
// with no wall to climb, dashes back past the danger.
//
function flee(inst, dangerX, floor) {
  if (inst.sure) return
  endFaceOff(inst)
  let away = awayFrom(inst, dangerX)
  let hole = nearestHole(inst, floor, away)
  //
  // Its floor ends for it where it may not go on: at the guarding
  // stalk-eye too (barred), else it stood there within the eye's reach.
  //
  const room = (barred(inst, floor, away > 0 ? floor.x2 : floor.x1) - inst.x) * away
  if (hole < 0 && room < CORNER) {
    if (toWall(inst, floor, away, true)) return inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
    away = -away
    hole = nearestHole(inst, floor, away)
  }
  inst.into = hole
  inst.goal = hole >= 0 ? inst.holes[hole].x : keepOff(inst, inst.x + away * ROAM)
  inst.waitFor = HIDE + Math.random() * HIDE_RANGE
  inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
}
//
// Let go by a stalk-eye, it shuns its reach a while (see SHUN): whether
// a spot lies in there.
//
function isShunned(inst, x) {
  return inst.shunFor > 0 && Math.abs(x - inst.shunX) < inst.shunFar
}
//
// A spot it makes for, put out of a place it shuns: at its edge on the
// spot's side.
//
function keepOff(inst, x) {
  if (!isShunned(inst, x)) return x
  return inst.shunX + (x >= inst.shunX ? 1 : -1) * inst.shunFar
}
//
// Which way is away from a danger at dangerX, by where it is beside the
// middle of its body: the side the danger is not on — but with the danger
// right over its middle (within CLOSE px), on the way it already runs
// from it, or, only just frightened, on the way its head points (it does
// not turn round under a foot; a floor's end that way is flee's to
// mind).
//
function awayFrom(inst, dangerX) {
  const middle = inst.xs[MIDDLE]
  if (Math.abs(middle - dangerX) >= CLOSE) return middle >= dangerX ? 1 : -1
  if (inst.state === STATE.FLEE && inst.goal !== inst.x) return inst.goal > inst.x ? 1 : -1
  return inst.dir
}
//
// Going for another newt (after a face-off: see PART): on at it.
//
function goFor(inst, rival) {
  inst.rival = rival
  inst.goal = rival.x
  inst.into = -1
  inst.state === STATE.FIGHT || bolt(inst, STATE.FIGHT)
}
//
// Another newt near by, at peace with it no more: a face-off (see
// HISS_MIN) — begun by the other already, it takes the other's time and
// way of parting (mirrored); else it draws them.
//
function faceUp(inst, rival) {
  const joins = rival.hissWith === inst && rival.hissFor > 0
  inst.hissFor = joins ? rival.hissFor : HISS_MIN + Math.random() * (HISS_MOST - HISS_MIN)
  inst.hissPart = joins ? PART_MIRROR[rival.hissPart] : drawPart()
  inst.hissWith = rival
  inst.hissIn = 0
  inst.hissAge = 0
  inst.into = -1
}
function drawPart() {
  let left = Math.random()
  for (const [part, share] of PART_ODDS) {
    left -= share
    if (left < 0) return part
  }
  return PART.APART
}
//
// Facing another newt off (see HISS_MIN): turned to face it (a goal
// ARRIVE px its way while it faces away), stopped, hissing now and then
// (`hissed`: heard by the world) — then parting as drawn.
//
function faceOff(inst, dt, eco) {
  const rival = inst.hissWith
  inst.hissAge += dt
  const alone = !rival?.live || (rival.hissWith !== inst && inst.hissAge > HISS_JOIN) || Math.abs(rival.x - inst.x) > HISS_GONE
  alone && (inst.hissPart = PART.IT_RUNS, inst.hissFor = 0)
  inst.hissFor -= dt
  const side = rival ? Math.sign(rival.x - inst.x) || inst.dir : inst.dir
  inst.goal = inst.dir === side ? inst.x : inst.x + side * ARRIVE
  inst.hissIn -= dt
  if (inst.hissIn <= 0) {
    inst.hissed = true
    inst.hissIn = HISS_EVERY + Math.random() * HISS_EVERY_RANGE
    //
    // It strikes only facing the one it hisses at, not mid-turn.
    //
    inst.dir === side && !inst.turn.on && (inst.strikeT = 0)
  }
  if (inst.hissFor > 0) return
  inst.hissWith = null
  inst.hissFor = 0
  if (!rival?.live || inst.hissPart === PART.IT_RUNS) {
    inst.peaceAt = eco.time + PEACE + Math.random() * PEACE_RANGE
    return
  }
  inst.hissPart === PART.FIGHT ? goFor(inst, rival) : scatter(inst, rival.x, eco)
}
//
// A face-off broken off before its time (it flees, is caught, falls, is
// startled): only faceOff runs its time down, so left standing it held
// its head up all the while and took the face-off up again later with a
// newt long gone.
//
function endFaceOff(inst) {
  inst.hissFor = 0
  inst.hissWith = null
}
//
// Off at once, whatever pause it was in: into a state that will not wait.
//
function bolt(inst, state) {
  inst.pause = 0
  inst.dash = 0
  setState(inst, state)
}
//
// Its mouth is on its prey: the bite is the world's to settle (what was
// taken, and what it was worth).
//
function snap(inst, told) {
  inst.aimTurns = 0
  inst.runUp = null
  inst.bite = told.prey
  inst.biteKind = told.preyKind
  inst.goal = inst.x
  inst.aim.on = false
}
//
// After its prey at (x, y): for where its nose comes over it, its head
// aimed at it once near (aimHead) — its nose taken never to lie more than
// NOSE_BACK px behind where it goes from (just after a turn its neck still
// points back: a goal worked out from that would lie past the prey, and it
// would run on by it). Down a slope it does lie a few px behind: taken as
// no farther back than none, the newt stood short of a grasshopper for
// good, its jaws never on it.
//
function hunt(inst, x, y, floor) {
  const nose = mouthAt(inst)
  inst.aim.on = true
  inst.aim.x = x
  inst.aim.y = y
  inst.reachX = x - inst.dir * Math.max(-NOSE_BACK, (nose.x - inst.x) * inst.dir)
  inst.goal = runUpTo(inst, x, Math.abs(x - inst.reachX), floor) ?? inst.reachX
  inst.into = -1
  inst.passing = false
  inst.state === STATE.HUNT || bolt(inst, STATE.HUNT)
}
//
// By the prey at x another newt tears at: where it is, turned to face it.
//
function standBy(inst, x) {
  const side = Math.sign(x - inst.x) || inst.dir
  inst.aimTurns = 0
  inst.runUp = null
  inst.reachX = Infinity
  inst.goal = inst.dir === side ? inst.x : inst.x + side * ARRIVE
  inst.state === STATE.HUNT || setState(inst, STATE.HUNT)
}
//
// Where it runs off to for coming up to its prey at x anew (see AIM_TURNS),
// its nose reaching `reach` px ahead of it; null: it goes straight for it.
//
function runUpTo(inst, x, reach, floor) {
  if (inst.runUp !== null && Math.abs(inst.x - inst.runUp) <= ARRIVE) {
    inst.runUp = null
    inst.aimTurns = 0
  }
  if (inst.runUp !== null || inst.aimTurns < AIM_TURNS) return inst.runUp
  const side = Math.sign(inst.x - x) || -inst.dir
  const spots = [side, -side].map(way => x + way * (LENGTH + reach + RUN_UP))
  inst.runUp = spots.find(spot => canStandAt(inst, floor, spot)) ?? null
  inst.runUp === null && (inst.aimTurns = 0)
  return inst.runUp
}
function canStandAt(inst, floor, x) {
  return x > floor.x1 && x < floor.x2 && canGo(inst, floor, x) && Habitat.dryGoal(floor, inst.x, x, POOL_SHORE) === x
}
//
// Its head lifted or dipped, so its nose comes onto the prey it hunts once
// within AIM_NEAR px of it; else eased back level.
//
function aimHead(inst, dt) {
  const hunt = inst.aim.on && inst.state === STATE.HUNT && Math.abs(inst.aim.x - inst.x) < AIM_NEAR
  const at = hunt ? inst.aim : null
  if (!at) {
    inst.aimLift -= inst.aimLift * Math.min(1, REACH_RATE * dt)
    return
  }
  const nose = mouthAt(inst)
  inst.aimLift = Math.max(REACH_LEAST, Math.min(REACH_MOST, inst.aimLift + (nose.y - at.y) * REACH_RATE * dt))
}
//
// Toward a spot it only knows something stirred at: at a walk, so as not
// to shake the ground itself, and then waiting there.
//
function stalk(inst, x) {
  inst.goal = x
  inst.into = -1
  inst.state === STATE.WATCH || watch(inst)
}
//
// Its prey is lost: it goes on to where it last knew it and waits.
//
function watch(inst) {
  inst.waitFor = WATCH + Math.random() * WATCH_RANGE
  setState(inst, STATE.WATCH)
}
//
// Lying in a burrow (hurt by a fang, it stays down): out at once at a woodlouse thrown on its back near
// by (before anything else), or at the hero come into its pen (a pen's
// newt); hungry, out after a while (hungryInDen).
//
function inDen(inst, told, eco) {
  if (inst.hurtFor > 0) return
  if (!Number.isNaN(told.flipX)) return comeOutAt(inst, told.flipX, eco)
  if (told.call) return comeOutAt(inst, told.callX, eco)
  hungryInDen(inst, eco)
}
//
// Out of its burrow at once (once down in the chamber), by the open
// mouth nearest x (the hero come into its pen, a woodlouse on its back).
//
function comeOutAt(inst, x, eco) {
  if (inst.stage !== DEN.REST) return
  const hole = inst.holes[inst.den]
  const open = (hole.mates ?? [inst.den]).filter(i => i === inst.den ? chokeOver(inst, hole) < 0 : isOpen(inst.holes[i]) && inst.holes[i].side !== hole.side)
  if (!open.length) return
  inst.exitTo = open.reduce((best, i) => (Math.abs(inst.holes[i].x - x) < Math.abs(inst.holes[best].x - x) ? i : best))
  inst.emergeAt = eco.time
}
//
// Lying in a burrow, hungry: once it has lain there DEN_HUNGRY_STAY s and
// fears nothing any more, it comes up to hunt (now, not when its time
// down there would be up). One that lurks waits to be called, hungry or not.
//
function hungryInDen(inst, eco) {
  if (inst.pen?.lurks || !isHungry(inst) || inst.fear > 0 || inst.stage !== DEN.REST) return
  inst.emergeAt = Math.min(inst.emergeAt, Math.max(eco.time, inst.restAt + DEN_HUNGRY_STAY))
}
//
// Over its start (see STARTLE): it goes for the hero, or runs from where
// he came down.
//
function startled(inst, dt, eco) {
  inst.startleFor -= dt
  if (inst.startleFor > 0) return
  if (inst.startleBite) {
    inst.angryFor = ANGRY
    return
  }
  inst.shyFor = SHY
  scare(inst, inst.startleX, eco, STARTLE_RUN)
}
//
// Sated, to the nearest free burrow on its floor; false when there is
// none.
//
function goHome(inst, floor) {
  const hole = nearestHole(inst, floor, 0)
  if (hole < 0) return false
  inst.into = hole
  inst.goal = inst.holes[hole].x
  inst.waitFor = inst.pen?.lurks ? Infinity : inst.pen ? PEN_SLEEP + Math.random() * PEN_SLEEP_RANGE : SLEEP + Math.random() * SLEEP_RANGE
  setState(inst, STATE.HOME)
  return true
}
//
// Nothing presses: once it stands at its goal, on to another spot of its
// floor — or, now and then, down a burrow for a while, or off up a wall.
//
function roam(inst, floor) {
  inst.state === STATE.ROAM || setState(inst, STATE.ROAM)
  if (Math.abs(inst.goal - inst.x) > ARRIVE) return
  if (inst.pen?.lurks && goHome(inst, floor)) return
  if (!isHungry(inst) && Math.random() < (inst.pen ? PEN_HIDE : WANDER_OFF) && goHome(inst, floor)) return
  if (Math.random() < WALL_CHANCE && toWall(inst, floor)) return
  inst.goal = toPen(inst, Math.max(floor.x1, Math.min(floor.x2, keepOff(inst, inst.x + (Math.random() - HALF) * 2 * ROAM))))
}
//
// The nearest newt burrow on its floor no other newt lies in, out of a
// place it shuns — kept in a pen, one in it; else not one kept for a
// pen's newt (`reserved`); never the tunnel newcomers come in by
// (`tunnel`), nor one it cannot walk to (past the guarding stalk-eye
// while the way is shut, over the pool's water: made for, it stood short
// of it for good): to one side of it (1 / -1) or on either (0); -1 for
// none.
//
function nearestHole(inst, floor, side) {
  let best = -1
  for (let i = 0; i < inst.holes.length; i++) {
    const hole = inst.holes[i]
    if (hole.kind !== Burrow.HOLE_KIND.NEWT || hole.tunnel || hole.floor !== inst.floor || isTaken(inst, i) || isShunned(inst, hole.x) || !canWalkTo(inst, floor, hole.x)) continue
    if (inst.pen ? toPen(inst, hole.x) !== hole.x : hole.reserved) continue
    if (side !== 0 && (hole.x - inst.x) * side < 0) continue
    best = best < 0 || Math.abs(hole.x - inst.x) < Math.abs(inst.holes[best].x - inst.x) ? i : best
  }
  return best
}
//
// Whether its head can come to x along its floor: neither the guarding
// stalk-eye's bar, the stakes nor the pool's water stops it short of there.
//
function canWalkTo(inst, floor, x) {
  return barred(inst, floor, x) === x && Habitat.dryGoal(floor, inst.x, x, POOL_SHORE) === x
}
function isTaken(inst, hole) {
  const at = inst.holes[hole]
  return at.blocked || roomAbove(at) < LENGTH || (Boolean(at.lodge.who) && at.lodge.who !== inst)
}
//
// How far down a burrow's way it may lie (see CHOKE_GAP): to its chamber,
// or over the topmost woodlouse lying in it.
//
function roomAbove(hole) {
  return hole.choked ? Math.min(hole.den.len, hole.chokeTop - CHOKE_GAP) : hole.den.len
}
//
// Whether a woodlouse lies in its own way above it (between it and the
// mouth), and where (px down the way; -1: none).
//
function chokeOver(inst, hole) {
  if (!hole.choked || hole.chokeTop >= inst.denS) return -1
  return hole.chokeS < inst.denS ? hole.chokeS : hole.chokeTop
}
//
// X kept on its own side of the guarding stalk-eye (BAR_KEEP px short of
// its foot) while the way past it is shut, on that eye's floor, and short of
// the stakes.
//
function barred(inst, floor, x) {
  if (floor.id === Layout.STAKES.on) return Math.min(x, STAKES_X)
  if (!isBarred(inst, floor)) return x
  const bar = GUARD.x + inst.barSide * BAR_KEEP
  return inst.barSide > 0 ? Math.max(x, bar) : Math.min(x, bar)
}
//
// A step from `from` to `to` kept on its side of the guarding stalk-eye:
// never past BAR_KEEP short of its foot — or, left past that, no farther.
// The stakes the same.
//
function barStep(inst, floor, from, to) {
  if (floor.id === Layout.STAKES.on) return Math.min(to, Math.max(from, STAKES_X))
  if (!isBarred(inst, floor)) return to
  const bar = GUARD.x + inst.barSide * BAR_KEEP
  return inst.barSide > 0 ? Math.max(to, Math.min(from, bar)) : Math.min(to, Math.max(from, bar))
}
//
// Whether a point lies on the stakes' own floor.
//
function isAmongStakes(x, y) {
  if (x <= STAKES_X || x > STAKES_FLOOR.x2) return false
  const top = Platform.surfaceAt(STAKES_FLOOR, x)
  return y > top - STAKES_UP && y < top + STAKES_DOWN
}
function sideOfBar(x) {
  return x >= GUARD.x ? 1 : -1
}
function isBarred(inst, floor) {
  return Boolean(inst.way) && !inst.way.open && floor.id === GUARD.on
}
//
// Whether a way up a wall from s to `to` along a run goes over to the
// other side of the guarding stalk-eye while the way past it is shut.
//
function crossesBar(inst, floor, run, s, to) {
  if (!isBarred(inst, floor)) return false
  const way = Math.sign(to - s)
  for (let at = s; (to - at) * way > 0; at += way * WALL_STEP) {
    if ((Surface.sample(run, at, inst.sp).x - GUARD.x) * inst.barSide <= BAR_KEEP) return true
  }
  return false
}
//
// X brought into its pen (anywhere, kept in none).
//
function toPen(inst, x) {
  return inst.pen ? Math.max(inst.pen.x1, Math.min(inst.pen.x2, x)) : x
}
//
// Toward its goal in dashes (kept in its pen, but while it rushes at a
// woodlouse on its back): still between them (hardly at all while it
// hunts, fights or flees); the other way, it turns round first where it
// lies; at the burrow it makes for, down it — if no other newt has gone
// down it meanwhile. A fast dash shakes the ground.
//
function run(inst, dt, eco, floor) {
  if (inst.run >= 0) return climb(inst, dt, eco, floor)
  if (inst.turn.on) return turnOn(inst, dt)
  inst.into < 0 && !inst.passing && !inst.rush && (inst.goal = toPen(inst, inst.goal))
  inst.goal = barred(inst, floor, inst.goal)
  const want = Math.max(floor.x1, Math.min(floor.x2, inst.goal))
  const goal = inst.wade ? want : Habitat.dryGoal(floor, inst.x, want, POOL_SHORE)
  //
  // A goal held short of the water is its goal (as the bar's and the
  // pen's are): left past the water, it stood at the shore for good —
  // never there, so never roaming on, nor out of the way of a mouth.
  //
  inst.wade || (inst.goal = goal)
  const dx = goal - inst.x
  const top = topSpeed(inst)
  dashes(inst, dt)
  const going = Math.abs(dx) > ARRIVE * HALF && inst.dash > 0 && inst.state !== STATE.EAT
  inst.speed = going ? top : 0
  if (!going) return inst.into >= 0 && Math.abs(inst.holes[inst.into].x - inst.x) <= ARRIVE && atMouth(inst, eco, floor)
  inst.passing && Math.abs(dx) <= ARRIVE && backToMouth(inst)
  const back = Math.sign(dx) !== inst.dir
  if (back && canTurn(inst) && isOut(inst)) return startTurn(inst, pivotOf(inst, floor, dx), floor)
  const step = back ? top * dt : Math.min(Math.abs(dx), top * dt)
  inst.x = barStep(inst, floor, inst.x, Habitat.dryStep(floor, inst.x, Math.max(floor.x1, Math.min(floor.x2, inst.x + inst.dir * step)), POOL_SHORE))
  inst.dist += step
  if (inst.into >= 0 && Math.abs(inst.holes[inst.into].x - inst.x) <= ARRIVE) return atMouth(inst, eco, floor)
  if (inst.speed < TREMOR_FROM || eco.time - inst.shookAt < TREMOR_EVERY) return
  inst.shookAt = eco.time
  Sense.shake(eco.tremors, eco.time, inst.x, Habitat.walkY(floor, inst.x), inst.floor, TREMOR, Sense.SRC.NEWT)
}
//
// Its dashes and the pauses between them (hardly any while it hunts,
// fights or flees; none while it rushes at a woodlouse on its back, nor
// with any of it on a stone: see STONE).
//
function dashes(inst, dt) {
  inst.pause -= dt
  inst.dash -= dt
  inst.onStones && inst.dash <= 0 && (inst.pause = 0)
  if (inst.dash > 0 || inst.pause > 0) return
  inst.dash = DASH + Math.random() * DASH_RANGE
  inst.pause = inst.dash + restAfterDash(inst)
}
function restAfterDash(inst) {
  if (isRushing(inst) || inst.stungFor > 0) return 0
  const keen = inst.state === STATE.HUNT || inst.state === STATE.FLEE || inst.state === STATE.FIGHT
  return keen ? HUNT_PAUSE : PAUSE + Math.random() * PAUSE_RANGE
}
function topSpeed(inst) {
  if (inst.stungFor > 0) return FLEE * STUNG_RUSH
  if (isRushing(inst)) return RUSH
  if (inst.state === STATE.HUNT || inst.state === STATE.FIGHT) return HUNT
  return inst.state === STATE.FLEE ? FLEE : WALK
}
//
// Whether it rushes at a woodlouse on its back now (see RUSH).
//
function isRushing(inst) {
  return inst.rush && inst.state === STATE.HUNT
}
//
// At the mouth of the burrow it made for: in, head first — heading the
// way its way runs down from the mouth; come to it the other way (it
// would fold double at the lip), it runs on past the mouth — its head
// its LENGTH and ENTER_PAST px more past it —, swings round there about
// its middle (its head then ENTER_PAST px on past the mouth, the other way
// round) and comes back to go in (in at once where the floor — or its
// pen — has no room for that) — set on it, nothing it thinks meanwhile
// but a woodlouse on its back takes it off that (see think) while the
// burrow stays free. Already there and still, it sees to it at once.
//
function atMouth(inst, eco, floor) {
  const hole = inst.holes[inst.into]
  if (isTaken(inst, inst.into)) return missedHole(inst, floor)
  const past = hole.x - hole.side * (LENGTH + ENTER_PAST)
  if (inst.dir === hole.side || past < floor.x1 || past > floor.x2 || toPen(inst, past) !== past) return goDown(inst, eco)
  inst.goal = past
  inst.passing = true
}
//
// Run on past the mouth: it makes for the mouth again (turning round to
// it) — still set on going in, till it does (goDown) or the burrow is
// taken.
//
function backToMouth(inst) {
  inst.into >= 0 ? (inst.goal = inst.holes[inst.into].x) : (inst.passing = false)
}
//
// The burrow it made for has another newt in it: on to the next free
// one that way, or just on.
//
function missedHole(inst, floor) {
  inst.passing = false
  const hole = nearestHole(inst, floor, inst.dir)
  inst.into = hole
  inst.goal = hole >= 0 ? inst.holes[hole].x : inst.x + inst.dir * ROAM
}
//
// Whether all of it is out on its floor (none of its trail within its
// length back down a burrow): only so may it turn round there.
//
function isOut(inst) {
  const trail = inst.trail
  for (let n = 0; n < trail.count && inst.dist - trail.dist[(trail.head - n + TRAIL_MOST) % TRAIL_MOST] <= LENGTH; n++) {
    if (trail.den[(trail.head - n + TRAIL_MOST) % TRAIL_MOST] !== FLOOR) return false
  }
  return true
}
//
// The point of its body that stays where it is through a turn on a floor,
// to go `dx` px back (px back from its head): its middle — or, its goal
// nearer than its length, half way to it, so its head comes out right there
// (never past it, to turn round again), as far as there is room ahead of it
// for its tail to swing out (never out of its pen: with none given there at
// all it always turned about its middle and missed a mouth near by for good).
//
function pivotOf(inst, floor, dx) {
  const way = Math.min(LENGTH, Math.abs(dx))
  const ends = inst.pen && !inst.rush ? inst.pen : floor
  const room = Math.min(inst.dir > 0 ? ends.x2 - inst.x : inst.x - ends.x1, roomToWater(inst, floor), roomToStakes(inst, floor)) - TURN_PAD
  return Math.min(LENGTH, Math.max(way, LENGTH - Math.max(0, room))) * HALF
}
//
// It starts to turn round where it lies, about the point `pivot` px back
// from its head, along the line it lies on (kind: its floor, its burrow's
// way, the outline). On a floor (`floor`) it is measured along the ground.
//
function startTurn(inst, pivot, floor = null) {
  inst.state === STATE.HUNT && inst.runUp === null && inst.aimTurns++
  const t = inst.turn
  t.on = true
  t.u = 0
  t.time = inst.state === STATE.HUNT || inst.state === STATE.FLEE || inst.state === STATE.FIGHT || isRushing(inst) ? TURN_QUICK : TURN_TIME
  t.kind = kindOf(inst)
  t.side = inst.den >= 0 ? -inst.holes[inst.den].side : 1
  t.start = valueOf(inst)
  t.way = wayOnLine(inst)
  t.dir = inst.dir
  t.pivot = pivot
  t.sloped = floor !== null
  floor && measureLine(inst, floor)
  TurnShape.pose(t.shape, 0, pivot)
  inst.mouthful.left = 0
}
//
// How far across the floor every TURN_STEP px along its ground reach from
// where its head is as the turn starts: ahead of it (the first half of
// t.across) and back along its body (the second).
//
function measureLine(inst, floor) {
  const { across, start, way } = inst.turn
  across[TURN_REACH] = 0
  for (const side of [-1, 1]) {
    for (let n = 1; n <= TURN_REACH; n++) {
      const from = across[TURN_REACH + side * (n - 1)]
      const x = start - way * from
      const rise = Habitat.walkY(floor, x - way * side * TURN_STEP) - Habitat.walkY(floor, x)
      across[TURN_REACH + side * n] = from + side * TURN_STEP * TURN_STEP / Math.hypot(TURN_STEP, rise)
    }
  }
}
//
// The place on the line it turns on that lies `back` px along it behind
// where its head was as the turn started (below 0: ahead of that).
//
function turnedTo(inst, back) {
  const { across, start, way, sloped } = inst.turn
  if (!sloped) return start - way * back
  const at = Math.max(0, Math.min(TURN_REACH * 2, back / TURN_STEP + TURN_REACH))
  const n = Math.min(TURN_REACH * 2 - 1, Math.floor(at))
  return start - way * (across[n] + (across[n + 1] - across[n]) * (at - n))
}
//
// Which way along its line its head points: on along its burrow's way as
// it lies in it.
//
function wayOnLine(inst) {
  if (inst.run >= 0) return inst.runWay
  return inst.den >= 0 ? 1 : inst.dir
}
//
// How far it may go on the way it heads before it comes POOL_SHORE px
// short of the pool's water on its floor (Infinity: no water that way).
//
function roomToWater(inst, floor) {
  const span = Habitat.poolSpan(floor, inst.x)
  if (!span) return Infinity
  if (inst.dir > 0 && inst.x < span.x1) return span.x1 - POOL_SHORE - inst.x
  return inst.dir < 0 && inst.x > span.x2 ? inst.x - span.x2 - POOL_SHORE : Infinity
}
//
// The same before it comes in among the stakes.
//
function roomToStakes(inst, floor) {
  return floor.id === Layout.STAKES.on && inst.dir > 0 && inst.x <= STAKES_X ? STAKES_X - inst.x : Infinity
}
//
// Whether any of it out on its floor lies in the pool's water.
//
function inWater(inst, floor) {
  const span = Habitat.poolSpan(floor, inst.x)
  if (!span) return false
  for (let i = 0; i < SPINE; i++) {
    if (inst.pden[i] < 0 && inst.xs[i] > span.x1 && inst.xs[i] < span.x2) return true
  }
  return false
}
//
// Out of the water at a run: to its nearer shore (Habitat.dryGoal) and
// its length on past it, so all of it comes out — straight there (wade:
// at the water's edge dryGoal would hold its head there for good).
//
function wadeOut(inst, floor) {
  const span = Habitat.poolSpan(floor, inst.x)
  const shore = Habitat.dryGoal(floor, inst.x, inst.x, POOL_SHORE)
  inst.goal = Math.max(floor.x1, Math.min(floor.x2, shore < span.x1 ? shore - LENGTH : shore + LENGTH))
  inst.into = -1
  inst.passing = false
  endFaceOff(inst)
  inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
}
//
// A drop off a wall or a ceiling it chooses (FALL_CHANCE, running on or
// back from a danger): only where all of it lands clear of the pool's
// water, POOL_SHORE px short of it, and none of it among the stakes.
//
function fallDry(inst, eco) {
  const mid = inst.xs[MIDDLE]
  const under = floorUnder(eco, mid, inst.ys[MIDDLE])
  if (under >= 0 && eco.floors[under].id === Layout.STAKES.on && mid + LENGTH * HALF > STAKES_X) return false
  const span = under >= 0 ? Habitat.poolSpan(eco.floors[under], inst.x) : null
  if (span && mid + LENGTH * HALF > span.x1 - POOL_SHORE && mid - LENGTH * HALF < span.x2 + POOL_SHORE) return false
  return startFall(inst, eco)
}
//
// On through its turn: its shape now, its head where that has it; done, it
// lies along its line the other way, its trail behind it anew.
//
function turnOn(inst, dt) {
  const t = inst.turn
  t.u = Math.min(1, t.u + dt / t.time)
  TurnShape.pose(t.shape, t.u, t.pivot)
  headTo(inst, turnedTo(inst, t.pivot - t.shape.at[SPINE - 1]), t.shape.c[SPINE - 1] < 0)
  t.u >= 1 && endTurn(inst)
}
//
// Its head put at a place of the line it turns on, headed back (`round`) or
// as it was before the turn.
//
function headTo(inst, v, round) {
  const t = inst.turn
  inst.dir = round ? -t.dir : t.dir
  if (inst.run >= 0) {
    inst.runS = v
    inst.runWay = round ? -t.way : t.way
    return
  }
  inst.den >= 0 ? (inst.denS = Math.max(0, v)) : (inst.x = v)
}
function endTurn(inst) {
  const t = inst.turn
  const head = turnedTo(inst, t.pivot * 2)
  headTo(inst, head, true)
  t.on = false
  t.endedAt = inst.dist
  inst.nearLeg = 1 - inst.nearLeg
  inst.trail.count = 0
  for (let n = Math.ceil(LENGTH / TRAIL_STEP) + 1; n >= 0; n--) {
    onLine(inst, 0, head + t.way * n * TRAIL_STEP)
    push(inst.trail, inst.pden[0], inst.pv[0], inst.dist - n * TRAIL_STEP)
  }
}
//
// Its turn broken off (a stalk-eye has coiled round it): come round past
// its middle it lies the new way, else the old one.
//
function cutTurn(inst) {
  const t = inst.turn
  if (t.u >= HALF) return endTurn(inst)
  headTo(inst, t.start, false)
  t.on = false
}
//
// A body point set at a place `v` of the line it turns on.
//
function onLine(inst, i, v) {
  const t = inst.turn
  inst.pk2[i] = NONE
  if (inst.den >= 0) return alongWay(inst, i, inst.holes[inst.den], inst.den, v, t.side)
  inst.pden[i] = t.kind
  inst.pv[i] = v
}
function smooth(u) {
  return u * u * (3 - 2 * u)
}
//
// Whether it may turn round again: not before its head has gone TURN_GAP
// px on from its last turn (it would spin where it stands — until
// then it runs on a little past where it meant to turn); but rushing at a
// woodlouse on its back it turns for it at once —
// running on past it, it would come back to it only to run past it again.
//
function canTurn(inst) {
  return inst.dist - inst.turn.endedAt >= TURN_GAP || isRushing(inst)
}
//
// Off up a wall: from the outline's point by its head (within WALL_FIND
// px of its floor's top there) on along the outline the way it heads (or
// `dir`; `fleeing`: run up there from a danger), as
// far as it means to go — if the way leaves the floor at all on that
// stretch (a wall, a ceiling); false when it does not.
//
function toWall(inst, floor, dir = inst.dir, fleeing = false) {
  if (inst.pen || inst.turn.on) return false
  const near = Climb.nearest(inst.x, Habitat.topY(floor, inst.x), WALL_FIND)
  if (!near) return false
  const run = inst.outline[near.r]
  const ahead = Surface.sample(run, near.s + WALL_STEP, inst.sp).x
  const way = (ahead - Surface.sample(run, near.s - WALL_STEP, inst.sp).x) * dir >= 0 ? 1 : -1
  const to = reachAlong(run, near.s, way, inst.sp)
  if (to === null || crossesBar(inst, floor, run, near.s, to)) return false
  inst.run = near.r
  inst.runS = near.s
  inst.runWay = way
  inst.runFrom = near.s
  inst.runTo = to
  inst.runBack = false
  inst.runFlee = fleeing
  inst.into = -1
  return true
}
//
// How far along the outline from s (its way along it `way`) it will go:
// WALL_GO..+RANGE px, never past an open run's end, up out of the
// burrows nor down under where it sets off (see WALL_DOWN); null when
// that stretch never leaves the floor, is shorter than WALL_LEAST or
// never rises WALL_RISE px over where it sets off.
//
function reachAlong(run, s, way, p) {
  const want = WALL_GO + Math.random() * WALL_GO_RANGE
  const from = Surface.sample(run, s, p).y
  const lowest = from + WALL_DOWN
  let left = false
  let rise = 0
  let d = 0
  for (let next = WALL_STEP; next <= want; next += WALL_STEP) {
    const at = s + way * next
    if (!run.closed && (at < 0 || at > run.len)) break
    Surface.sample(run, at, p)
    if (p.y < Layout.PASSAGE_TOP_Y + WALL_TOP || p.y > lowest || isAmongStakes(p.x, p.y)) break
    left ||= Math.abs(p.nx) > OFF_FLOOR_NX || p.ny > OFF_FLOOR_NY
    rise = Math.max(rise, from - p.y)
    d = next
  }
  return left && d >= WALL_LEAST && rise >= WALL_RISE ? s + way * d : null
}
//
// On a wall or a ceiling: hanging there it may let go; frightened, it
// heads straight back down (at a run: it flees once it is on its floor)
// — unless the danger is nearer its way down than it is: then it runs on
// away from it, as one that ran up there from the danger does.
//
function onWall(inst, dt, eco) {
  if (Math.random() < FALL_CHANCE * dt && hangs(inst) && fallDry(inst, eco)) return
  if (inst.fear <= 0 || inst.runFlee) return
  if (isCutOff(inst)) return fleeOnWall(inst, eco)
  comeDown(inst)
}
//
// Back down the way it went up, at a run.
//
function comeDown(inst) {
  if (inst.runBack) return
  inst.runBack = true
  bolt(inst, STATE.FLEE)
}
//
// Whether the face it is on hangs over it (a ceiling, an overhang).
//
function hangs(inst) {
  return onOutline(inst, inst.run, inst.runS).ny > HANG_NY
}
//
// Whether the danger is nearer the spot it went up from than it is.
//
function isCutOff(inst) {
  const down = onOutline(inst, inst.run, inst.runFrom).x
  return Math.abs(inst.fearX - down) < Math.abs(inst.fearX - inst.x)
}
function fleeOnWall(inst, eco) {
  inst.runFlee = true
  inst.runBack = false
  inst.state === STATE.FLEE || bolt(inst, STATE.FLEE)
  goFarther(inst, eco)
}
//
// On along the face the way it went up it (as far as it goes, see
// reachAlong); with nowhere farther to go it drops — or, with no floor
// to drop to, heads back down after all.
//
function goFarther(inst, eco) {
  const way = Math.sign(inst.runTo - inst.runFrom) || inst.runWay
  const to = reachAlong(inst.outline[inst.run], inst.runS, way, inst.sp)
  if (to !== null) {
    inst.runTo = to
    return
  }
  fallDry(inst, eco) || (inst.runBack = true)
}
//
// Along the outline in dashes toward where it heads (as far as it meant
// to go, then back to where it left its floor), turning round there as
// it turns on a floor; back where it started, it is on its floor again.
//
function climb(inst, dt, eco, floor) {
  if (inst.turn.on) return turnOnRun(inst, dt)
  const goal = inst.runBack ? inst.runFrom : inst.runTo
  const ds = goal - inst.runS
  const top = topSpeed(inst)
  dashes(inst, dt)
  const going = Math.abs(ds) > ARRIVE * HALF && inst.dash > 0
  inst.speed = going ? top : 0
  if (!going) return Math.abs(ds) <= ARRIVE * HALF && arrived(inst, floor, eco)
  const back = Math.sign(ds) !== inst.runWay
  if (back && canTurn(inst)) return startTurn(inst, LENGTH * HALF)
  const step = back ? top * dt : Math.min(Math.abs(ds), top * dt)
  inst.runS += inst.runWay * step
  inst.dist += step
  heading(inst)
}
//
// At the far end of its way up there it heads back — run up there from a
// danger: still afraid, it runs on farther (or drops); its fear gone, it
// drops down from there rather than go all the way back toward the
// danger, where it can; back where it started, it steps off onto its
// floor.
//
function arrived(inst, floor, eco) {
  if (inst.runBack) return offWall(inst, floor)
  if (inst.runFlee && inst.fear > 0) return goFarther(inst, eco)
  if (inst.runFlee && fallDry(inst, eco)) return
  inst.runBack = true
}
function turnOnRun(inst, dt) {
  turnOn(inst, dt)
  heading(inst)
}
//
// Which way it heads on the screen as it goes along the outline (kept
// while it goes straight up or down).
//
function heading(inst) {
  Surface.sample(inst.outline[inst.run], inst.runS, inst.sp)
  const tx = inst.sp.tx * inst.runWay
  Math.abs(tx) > SIDE_HOLD && (inst.dir = tx < 0 ? -1 : 1)
}
//
// Back where it left its floor: on it again, headed back the way it came.
//
function offWall(inst, floor) {
  Surface.sample(inst.outline[inst.run], inst.runS, inst.sp)
  inst.x = Math.max(floor.x1, Math.min(floor.x2, inst.sp.x))
  inst.run = -1
  inst.goal = inst.x + inst.dir * ARRIVE * 2
}
//
// It lets go: its body as it lies now falls from there toward the floor
// under its middle — or under a spot `shift` px off to one side, drifting
// over as it falls (false, and it holds on, where there is none to fall
// clear onto).
//
function startFall(inst, eco, shift = 0) {
  const mid = Math.floor(SPINE * HALF)
  const cx = inst.xs[mid] + shift
  const cy = inst.ys[mid]
  const under = floorUnder(eco, cx, cy)
  if (under < 0) return false
  const fall = inst.fall
  fall.on = true
  fall.quick = inst.quickFor > 0
  fall.flight = 0
  fall.stage = FALL.AIR
  fall.t = 0
  fall.stun = between(STUN)
  fall.twitch = layBouts(fall)
  fall.bout = -1
  fall.bow = 0
  fall.bowV = 0
  fall.hop = 0
  fall.hopV = 0
  fall.dy = 0
  fall.vy = 0
  fall.h = Math.max(0, Habitat.walkY(eco.floors[under], cx) - BODY_UP - cy)
  fall.cx = cx
  fall.cy = cy
  fall.floor = under
  fall.dir = Math.sign(inst.xs[SPINE - 1] - inst.xs[0]) || inst.dir
  fall.xs.set(inst.xs)
  fall.ys.set(inst.ys)
  fall.ups.set(inst.ups)
  landPose(inst, eco.floors[under])
  inst.run = -1
  inst.turn.on = false
  inst.speed = 0
  inst.into = -1
  endFaceOff(inst)
  return true
}
//
// Where a newt let go by a stalk-eye lands, its middle at `mid` (see
// TOSS_CLEAR): clear of its foot on `side` of it.
//
function tossedTo(mid, fromX, side) {
  return side > 0 ? Math.max(mid, fromX + TOSS_CLEAR) + TOSS_ON : Math.min(mid, fromX - TOSS_CLEAR) - TOSS_ON
}
//
// The floor right under a point (its line the nearest below it, the
// point within its span) when nothing hard lies between them — the floor's
// index, else -1.
//
function floorUnder(eco, x, y) {
  let best = -1
  let lineY = Infinity
  for (let i = 0; i < eco.floors.length; i++) {
    const f = eco.floors[i]
    if (x < f.x1 || x > f.x2) continue
    const at = Habitat.walkY(f, x)
    if (at < y || at >= lineY) continue
    best = i
    lineY = at
  }
  if (best < 0) return -1
  const hit = Rays.drop(x, y, lineY - y + FALL_CLEAR)
  return hit !== null && hit < lineY - FALL_CLEAR ? -1 : best
}
//
// How it will lie once down: along its floor's line, its middle over the
// spot it falls to, its head the way it pointed — lying flat (BODY_LOW),
// its tail and head as on a floor; its points as far apart along the
// floor as along its body, the floor's rise taken in (LIE_FIT tries at
// each step: spaced across alone, on the mound's slope it lay half as
// long again). A body lies across the floor's bumps, not down into every
// nick of its line: at each point on the highest of the floor within
// LIE_SPAN px (LIE_SAMPLES looks), smoothed (LIE_PASSES) — a corner in
// the line would break its spine.
//
function landPose(inst, floor) {
  const fall = inst.fall
  const step = LENGTH / (SPINE - 1)
  const mid = Math.floor(SPINE * HALF)
  fall.tx[mid] = Math.max(floor.x1, Math.min(floor.x2, fall.cx))
  fall.ty[mid] = topNear(floor, fall.tx[mid])
  for (let i = mid + 1; i < SPINE; i++) layAlong(fall, floor, i, i - 1, step * fall.dir)
  for (let i = mid - 1; i >= 0; i--) layAlong(fall, floor, i, i + 1, -step * fall.dir)
  for (let i = 0; i < SPINE; i++) {
    const along = i / (SPINE - 1)
    fall.ty[i] += -BODY_LOW + (1 - along) * TAIL_DOWN - along * along * HEAD_UP
  }
  for (let pass = 0; pass < LIE_PASSES; pass++) {
    for (let i = 1; i < SPINE - 1; i++) fall.ty[i] += ((fall.ty[i - 1] + fall.ty[i + 1]) * HALF - fall.ty[i]) * HALF
  }
}
//
// A point of its body laid `step` px on along the floor from the one
// laid before it (see LIE_FIT).
//
function layAlong(fall, floor, i, from, step) {
  const x0 = fall.tx[from]
  const y0 = fall.ty[from]
  let dx = step
  for (let n = 0; n < LIE_FIT; n++) dx *= Math.abs(step) / (Math.hypot(dx, topNear(floor, x0 + dx) - y0) || 1)
  fall.tx[i] = Math.max(floor.x1, Math.min(floor.x2, x0 + dx))
  fall.ty[i] = topNear(floor, fall.tx[i])
}
function topNear(floor, x) {
  let top = Infinity
  for (let n = 0; n < LIE_SAMPLES; n++) {
    const at = Math.max(floor.x1, Math.min(floor.x2, x + LIE_SPAN * (n / (LIE_SAMPLES - 1) - HALF)))
    top = Math.min(top, Habitat.walkY(floor, at))
  }
  return top
}
//
// The fall on by `dt`, in steps of FALL_STEP s at the most: out of sight a
// newt moves by all the time gone since its last thought at once (up to
// half a second), and its bow's spring, taken over that in one step, swung
// wider and wider and threw its body a hundred thousand px off the cave.
//
function fallFor(inst, dt, eco) {
  for (let left = dt; left > 0 && inst.fall.on; left -= FALL_STEP) fallOn(inst, Math.min(left, FALL_STEP), eco)
}
//
// The fall on: down through the air, then stunned on its back, twitching,
// rolling over — and up and off (see FALL).
//
function fallOn(inst, dt, eco) {
  const fall = inst.fall
  fall.t += dt
  springBow(fall, dt)
  if (fall.stage === FALL.AIR) return dropOn(inst, dt, eco)
  bounceOn(fall, dt)
  if (fall.quick) return fall.t >= LAND_CROUCH && land(inst, eco)
  if (fall.stage === FALL.DOWN && fall.t >= fall.stun) return nextStage(fall, FALL.TWITCH)
  fall.stage === FALL.TWITCH && startBout(fall)
  if (fall.stage === FALL.TWITCH && fall.t >= fall.twitch) return nextStage(fall, FALL.RIGHT)
  fall.stage === FALL.RIGHT && fall.t >= RIGHT_TIME && land(inst, eco)
}
function nextStage(fall, stage) {
  fall.stage = stage
  fall.t = 0
}
//
// Through the air under its weight; it hits the ground with a slap and a
// bounce, and lies stunned.
//
function dropOn(inst, dt, eco) {
  const fall = inst.fall
  fall.vy += FALL_G * dt
  fall.dy = Math.min(fall.h, fall.dy + fall.vy * dt)
  if (fall.dy < fall.h) return
  fall.hopV = fall.vy > BOUNCE_LEAST ? -fall.vy * BOUNCE : 0
  fall.bowV -= fall.vy * SLAP
  nextStage(fall, FALL.DOWN)
  const floor = eco.floors[fall.floor]
  Sense.shake(eco.tremors, eco.time, fall.cx, Habitat.walkY(floor, fall.cx), fall.floor, LAND_TREMOR, Sense.SRC.NEWT)
}
//
// How much of its fall it has fallen (0 … 1): tossed up off a floor (a
// stalk-eye's throw: its way down none at all, its fall going up first) it
// is none of the way down yet — not a share past either end, which threw
// its body's points thousands of px off.
//
function fallen(fall) {
  return fall.h > 0 ? Math.max(0, Math.min(1, fall.dy / fall.h)) : 1
}
//
// Its bow: in the air toward AIR_BOW (most halfway down, writhing), down
// toward none — on a spring, so it slaps flat and rings a little.
//
function springBow(fall, dt) {
  const u = fallen(fall)
  const want = fall.stage === FALL.AIR ? AIR_BOW * Math.sin(Math.PI * u) * (1 + AIR_WRITHE * Math.sin(fall.t * AIR_WRITHE_HZ * TAU)) : 0
  fall.bowV += ((want - fall.bow) * BOW_SPRING - fall.bowV * BOW_DAMP) * dt
  fall.bow += fall.bowV * dt
}
function bounceOn(fall, dt) {
  if (fall.hop >= 0 && fall.hopV >= 0) {
    fall.hop = 0
    fall.hopV = 0
    return
  }
  fall.hopV += FALL_G * dt
  fall.hop = Math.min(0, fall.hop + fall.hopV * dt)
}
//
// Its body as it falls and lies: from how it lay as it let go (dropped as
// far as it has fallen) toward how it will lie on its floor, by how far it
// has fallen (tossed, fall.quick: by how far through its flight it is) — on its back from halfway down, bowed (its ends lifted off
// its middle, across the line from its tail to its head), its tail
// flicking as it comes to, hopping as it bounces and as it rolls back
// onto its feet (upright again halfway through the roll).
//
function layFalling(inst) {
  const fall = inst.fall
  const u = fall.flight > 0 && fall.stage === FALL.AIR ? Math.min(1, fall.t / fall.flight) : fallen(fall)
  const ease = u * u * (3 - 2 * u)
  const roll = fall.stage === FALL.RIGHT ? fall.t / RIGHT_TIME : 0
  const lift = fall.hop - Math.sin(Math.PI * roll) * RIGHT_HOP
  const ups = fall.quick || roll >= HALF ? fall.dir : fall.stage !== FALL.AIR || u >= HALF ? -fall.dir : 0
  for (let i = 0; i < SPINE; i++) {
    inst.xs[i] = fall.xs[i] + (fall.tx[i] - fall.xs[i]) * ease
    inst.ys[i] = fall.ys[i] + fall.dy + (fall.ty[i] - fall.ys[i] - fall.dy) * ease + lift
    inst.ups[i] = ups || fall.ups[i]
  }
  fall.side = ups
  bowBody(inst, fall.stage === FALL.AIR ? fall.bow : Math.max(0, fall.bow) * (1 - roll))
  fall.stage === FALL.TWITCH && flickTail(inst)
  bodyMiddle(inst)
  inst.x = inst.xs[SPINE - 1]
  inst.y = inst.ys[SPINE - 1]
  //
  // Kept as drawn: up again, its walking body is eased on (settle) from how
  // it lay, not from how it was drawn before the fall — eased from there,
  // it flashed back that way, folded, for a frame.
  //
  keepDrawn(inst)
  inst.drawn = true
}
//
// Its ends lifted `bow` px off its middle (by the square of how far out
// each point lies), across the line from its tail to its head — up, as it
// will lie.
//
function bowBody(inst, bow) {
  const dx = inst.xs[SPINE - 1] - inst.xs[0]
  const dy = inst.ys[SPINE - 1] - inst.ys[0]
  const len = Math.hypot(dx, dy) || 1
  const nx = dy / len * inst.fall.dir
  const ny = -dx / len * inst.fall.dir
  for (let i = 0; i < SPINE; i++) {
    const out = (i / (SPINE - 1) * 2 - 1) ** 2 * bow
    inst.xs[i] += nx * out
    inst.ys[i] += ny * out
  }
}
//
// Coming to, its tail flicks through a fit: its last TAIL_PTS points
// lifted, still between fits.
//
function flickTail(inst) {
  const fall = inst.fall
  const b = boutAt(fall)
  if (b < 0) return
  const flick = boutPower(fall, b) * TAIL_FLICK * Math.sin((fall.t - fall.bouts[b * 2]) * TWITCH_HZ[0] * TAU)
  for (let i = 0; i < TAIL_PTS; i++) inst.ys[i] -= flick * (1 - i / TAIL_PTS)
}
//
// Its fits as it comes to (see BOUTS): when each starts and ends (s into
// coming to), and how long coming to takes in all.
//
function layBouts(fall) {
  let t = 0
  for (let b = 0; b < BOUTS.length; b++) {
    fall.bouts[b * 2] = t
    t += between(BOUTS[b].long)
    fall.bouts[b * 2 + 1] = t
    t += between(BOUTS[b].rest)
  }
  return t
}
//
// The fit it is in now (-1: still, between them).
//
function boutAt(fall) {
  for (let b = 0; b < BOUTS.length; b++) {
    if (fall.t >= fall.bouts[b * 2] && fall.t < fall.bouts[b * 2 + 1]) return b
  }
  return -1
}
//
// How hard it moves now in fit `b` (by its `power`): up at once, down at
// its end — never easing in, never lingering.
//
function boutPower(fall, b) {
  const u = (fall.t - fall.bouts[b * 2]) / (fall.bouts[b * 2 + 1] - fall.bouts[b * 2])
  return Math.sqrt(Math.sin(Math.PI * Math.max(0, Math.min(1, u)))) * BOUTS[b].power
}
//
// A fit begins: its body arches with a jolt.
//
function startBout(fall) {
  const b = boutAt(fall)
  if (b <= fall.bout) return
  fall.bout = b
  fall.bowV += BOUT_JOLT * BOUTS[b].power
}
function between([from, to]) {
  return from + Math.random() * (to - from)
}
//
// Up again on its floor: its head where the fall left it, its legs to be
// put down afresh — and it runs (see DAZED_RUN).
//
function land(inst, eco) {
  const fall = inst.fall
  const floor = eco.floors[fall.floor]
  fall.on = false
  inst.floor = fall.floor
  inst.dir = fall.dir
  inst.x = Math.max(floor.x1, Math.min(floor.x2, fall.cx + fall.dir * LENGTH * HALF))
  inst.goal = inst.x
  inst.trail.count = 0
  inst.frontSet = false
  inst.hindSet = false
  inst.dash = 0
  inst.pause = 0
  inst.stillFor = 0
  inst.rise = 1
  inst.fear > 0 || (inst.fearX = fall.cx - fall.dir * LENGTH)
  inst.fear = Math.max(inst.fear, DAZED_RUN)
  setState(inst, STATE.FLEE)
}
//
// Held in a stalk-eye's coil: its legs kicking under its body (behind
// it), its body, its gills.
//
function drawCoiled(inst, k, parts) {
  const body = parts[`${inst.prefix}Body`]
  for (let n = 0; n < HELD_LEGS.length; n++) drawKickingLeg(inst, k, parts, n)
  EcoAtlas.drawStrip(k, body, inst.xs, inst.ys, SPINE, inst.ups, inst.girth)
  drawGills(inst, k, parts)
}
//
// Held in a stalk-eye's coil, its body pressed in (thinner) where the
// coil lies on its outline (see SQUEEZE_W).
//
function pressIn(inst) {
  const at = axisOf(inst, inst.coilWay)
  for (let i = 0; i < SPINE; i++) {
    const along = (inst.mx[i] - at.x) * at.ax + (inst.my[i] - at.y) * at.ay
    let near = 0
    for (let n = 0; n < inst.coilAt.length; n++) near = Math.max(near, Math.exp(-(((along - inst.coilAt[n]) / SQUEEZE_W) ** 2)))
    inst.girth[i] *= 1 - inst.coilPinch * near
  }
}
//
// A leg kicking under its body, whichever way the body lies (see
// COIL_SPLAY): `lean` 1 leans it to the right, -1 to the left.
//
function drawKickingLeg(inst, k, parts, n) {
  const at = HELD_LEGS[n]
  const head = Math.sign(inst.xs[at + 1] - inst.xs[at - 1]) || 1
  const lean = (at >= SHOULDER ? 1 : -1) * head
  const swing = Math.sin(inst.phase * COIL_KICK_HZ + n * HELD_STEP * SPINE) * COIL_KICK
  const bend = lean * (COIL_BEND + swing * COIL_BEND_SWING)
  EcoAtlas.drawLooseLeg(k, parts[`${inst.prefix}Thigh${n}`], parts[`${inst.prefix}Shin${n}`], inst.xs[at], inst.ys[at], DOWN - lean * COIL_SPLAY + swing, bend, false, 1, LEG_LONG, parts[`${inst.prefix}Hand${n}`])
}
//
// Held in a stalk-eye's coil, its head and tail thrash: each point moved
// up or down by SQUIRM px times the square of how far out it lies past
// its held middle (SQUIRM_HELD of its points either side of it) toward
// its end, in a wave running down it SQUIRM_HZ times a second
// (SQUIRM_WAVE rad a point on) — the middle of its body with it, so the
// coil's ends stay on its body as drawn.
//
function squirm(inst) {
  const held = SQUIRM_HELD * (SPINE - 1)
  for (let i = 0; i < SPINE; i++) {
    const out = Math.max(0, Math.abs(i - MIDDLE) - held) / (MIDDLE - held)
    const dy = SQUIRM * out * out * Math.sin(inst.phase * SQUIRM_HZ - i * SQUIRM_WAVE)
    inst.ys[i] += dy
    inst.my[i] += dy
  }
}
//
// Falling and lying: its legs (behind its body), its body (one side up
// all along it once it has turned over — fall.side —, else as it hung),
// its gills (on its back: as on its belly, turned over).
//
function drawFalling(inst, k, parts) {
  for (let n = 0; n < HELD_LEGS.length; n++) drawFallLeg(inst, k, parts, n)
  EcoAtlas.drawStrip(k, parts[`${inst.prefix}Body`], inst.xs, inst.ys, SPINE, inst.fall.side || inst.ups)
  drawGills(inst, k, parts, inst.ups[GILL_AT] !== inst.fall.dir)
}
//
// A leg as it falls and lies: flailing down off its belly, then — on its
// back — limp up in the air, twitching as it comes to, swung over its
// head as it rolls back onto its feet (tossed off a stalk-eye, fall.quick:
// down under it all the way, flailing).
//
function drawFallLeg(inst, k, parts, n) {
  const fall = inst.fall
  const at = HELD_LEGS[n]
  const front = at >= SHOULDER
  const flop = (front ? 1 : -1) * fall.dir * LIMP
  const flail = Math.sin(inst.t * HELD_KICK_HZ * TAU + n * HELD_STEP * SPINE) * HELD_KICK * FALL_KICK
  const back = inst.ups[at] !== fall.dir
  const coming = fall.stage === FALL.TWITCH ? (fall.bout + 1) / BOUTS.length : fall.stage === FALL.RIGHT ? 1 : 0
  const b = fall.stage === FALL.TWITCH ? boutAt(fall) : -1
  const twitch = b < 0 ? 0 : boutPower(fall, b) * TWITCH_KICK * Math.sin((fall.t - fall.bouts[b * 2]) * (TWITCH_HZ[0] + (TWITCH_HZ[1] - TWITCH_HZ[0]) * n / (HELD_LEGS.length - 1)) * TAU + n * TWITCH_APART)
  const roll = fall.stage === FALL.RIGHT ? Math.min(1, fall.t / RIGHT_TIME) : 0
  const limp = !fall.quick
  let way = DOWN + flail
  if (limp && fall.stage === FALL.AIR && back) way = UP + flop + flail
  else if (limp && fall.stage !== FALL.AIR) way = UP + flop * (1 - HALF * coming) * (1 - roll) + twitch + Math.PI * roll * fall.dir
  const bend = HELD_BEND + (fall.stage === FALL.AIR ? flail : twitch)
  EcoAtlas.drawLooseLeg(k, parts[`${inst.prefix}Thigh${n}`], parts[`${inst.prefix}Shin${n}`], inst.xs[at], inst.ys[at], way, bend, false, 1, LEG_LONG, parts[`${inst.prefix}Hand${n}`])
}
//
// Legs hanging loose off a body (of which `share` is left): at its hips
// and shoulders, kicking `kick` hard, out across the body — each whole,
// its hand on.
//
function drawLooseLegs(k, parts, prefix, xs, ys, share, kick, time) {
  for (let n = 0; n < HELD_LEGS.length; n++) {
    const at = Math.round(HELD_LEGS[n] / share)
    if (at >= SPINE - 1) continue
    const tx = xs[at + 1] - xs[at - 1]
    const ty = ys[at + 1] - ys[at - 1]
    const swing = Math.sin(time * HELD_KICK_HZ * TAU + n * HELD_STEP * SPINE) * HELD_KICK * kick
    EcoAtlas.drawLooseLeg(k, parts[`${prefix}Thigh${n}`], parts[`${prefix}Shin${n}`], xs[at], ys[at], Math.atan2(tx, -ty) + swing, HELD_BEND + swing, false, 1, LEG_LONG, parts[`${prefix}Hand${n}`])
  }
}
//
// At the mouth of the burrow it made for: head first into it, its body
// to follow from where it lies on the floor; it will stay as long as it
// meant to. The burrow is its own while it is in it.
//
function goDown(inst, eco) {
  const hole = inst.holes[inst.into]
  inst.passing = false
  inst.x = hole.x
  inst.den = inst.into
  inst.into = -1
  inst.denS = 0
  inst.stage = DEN.IN
  inst.rush = inst.state === STATE.FLEE
  inst.emergeAt = eco.time + inst.waitFor
  inst.speed = 0
  hole.lodge.who = inst
  setState(inst, STATE.HIDING)
}
//
// In a burrow: down its way to the chamber, lying there along it till
// its time is up, then on through the chamber and up another of its ways
// — or round in the chamber and back up its own (see emerge) — and out
// onto the floor (to a side with room for all of it) — waiting under a
// mouth the hero stands over —, on until its tail is clear of the mouth.
//
function burrow(inst, dt, eco, floor) {
  const hole = inst.holes[inst.den]
  const pace = inst.rush && inst.stage === DEN.IN ? DEN_RUSH : DEN_CRAWL
  inst.speed = inst.stage === DEN.REST ? 0 : pace
  if (inst.stage === DEN.IN) {
    const end = Math.max(inst.denS, roomAbove(hole))
    const s = Math.min(end, inst.denS + pace * dt)
    inst.dist += s - inst.denS
    inst.denS = s
    inst.dir = hole.side
    const rested = s >= end
    rested && reachChamber(inst, eco, hole)
    inst.stage = rested ? DEN.REST : DEN.IN
  } else if (inst.stage === DEN.REST) {
    eco.time >= inst.emergeAt && emerge(inst, floor, hole)
  } else if (inst.stage === DEN.TURN) {
    turnOn(inst, dt)
    inst.turn.on || leave(inst, floor, hole)
  } else {
    const over = chokeOver(inst, hole)
    const s = Math.min(inst.denS, Math.max(hole.blocked ? MOUTH_WAIT : 0, over >= 0 ? over + CHOKE_GAP : 0, inst.denS - pace * dt))
    inst.speed = s < inst.denS ? pace : 0
    inst.dist += inst.denS - s
    inst.denS = s
    inst.dir = -hole.side
    s <= 0 && outOnFloor(inst, hole, floor)
  }
}
//
// Down in the chamber: it makes up its mind which mouth to come out at
// (see exitOf) — running from something, on through to another one at
// once.
//
function reachChamber(inst, eco, hole) {
  inst.restAt = eco.time
  inst.exitTo = exitOf(inst, hole)
  inst.rush && inst.exitTo !== inst.den && (inst.emergeAt = eco.time)
}
//
// Whether a mouth's way is open for it to come out by: no hero over the
// mouth, no woodlouse in the way.
//
function isOpen(hole) {
  return !hole.blocked && !hole.choked
}
//
// Its own way open to come up by: no hero over its mouth, no woodlouse
// above it in it (one under it is no matter).
//
function isOwnOpen(inst, hole) {
  return !hole.blocked && chokeOver(inst, hole) < 0
}
//
// Its time in the burrow is up: out at the mouth it made up its mind for
// (picked again if that is shut now; with every way shut, it waits) —
// another's, whose way comes into the chamber from the other side, it
// heads on into straight through the chamber; for its own it turns round
// in the chamber first.
//
function emerge(inst, floor, hole) {
  const kept = inst.exitTo >= 0 && (inst.exitTo === inst.den ? isOwnOpen(inst, hole) : isOpen(inst.holes[inst.exitTo])) && (inst.holes[inst.exitTo].mates ?? []).includes(inst.den)
  const exit = kept ? inst.exitTo : exitOf(inst, hole)
  if (exit === NO_EXIT) return
  if (exit === inst.den) return turnInChamber(inst, hole)
  inst.den = exit
  inst.denS = inst.holes[exit].den.len
  leave(inst, floor, inst.holes[exit])
}
//
// The mouth it comes out at: another of its burrow's whose way comes into
// the chamber from the other side and is open (EXIT_OTHER of the time;
// always, with its own shut), else its own (and its own while all the
// others are shut or in a place it shuns) — while a woodlouse lies in its
// own way, none (NO_EXIT) unless another is open.
//
function exitOf(inst, hole) {
  const others = (hole.mates ?? []).filter(i => i !== inst.den && inst.holes[i].side !== hole.side && isOpen(inst.holes[i]) && !isShunned(inst, inst.holes[i].x))
  if (!others.length) return chokeOver(inst, hole) >= 0 ? NO_EXIT : inst.den
  if (isOwnOpen(inst, hole) && Math.random() >= EXIT_OTHER) return inst.den
  return others[Math.floor(Math.random() * others.length)]
}
//
// It turns round in the chamber.
//
function turnInChamber(inst, hole) {
  inst.stage = DEN.TURN
  inst.dir = hole.side
  startTurn(inst, Math.min(LENGTH, inst.denS) * HALF)
}
//
// Round in the chamber: it heads up the way, and will come out onto the
// floor the way its way runs on from the mouth (not doubling back over
// it, folded at the lip) — the other side only where that has no room
// for all of it.
//
function leave(inst, floor, hole) {
  inst.stage = DEN.OUT
  inst.denSide = hasRoom(hole, floor, -hole.side) ? -hole.side : hole.side
}
function hasRoom(hole, floor, side) {
  const room = LENGTH + OUT_CLEAR
  return side < 0 ? hole.x - room >= floor.x1 : hole.x + room <= floor.x2
}
//
// Its head is out of the mouth: it goes on along the floor the way it
// came out until all of it is clear of the burrow, which is then free
// again.
//
function outOnFloor(inst, hole, floor) {
  inst.den = -1
  inst.x = hole.x
  inst.dir = inst.denSide
  inst.goal = Math.max(floor.x1, Math.min(floor.x2, hole.x + inst.denSide * (LENGTH + OUT_CLEAR + ARRIVE)))
  inst.pause = 0
  inst.dash = Infinity
  hole.lodge.who = null
  inst.waitFor = 0
}
//
// All of it is out on the floor again (in sight it goes on from there,
// headed the way it came out).
//
function comeOut(inst) {
  inst.dash = 0
  inst.fear = 0
  setState(inst, STATE.ROAM)
}
//
// A pair of legs (the far one first).
//
function newLegs(parts, prefix, hips, stretch) {
  return Legs.create({ hips, stretch, thigh: parts[`${prefix}Thigh0`].len * LEG_LONG, shin: parts[`${prefix}Shin0`].len * LEG_LONG, stride: STRIDE, lift: LIFT, bend: -1, sole: parts[`${prefix}Hand0`].sole * LEG_LONG })
}
//
// Its trail laid afresh: straight back along its floor behind its head
// (a newt just set down).
//
function spread(inst) {
  const trail = inst.trail
  trail.count = 0
  for (let n = Math.ceil(LENGTH / TRAIL_STEP) + 1; n >= 1; n--) push(trail, -1, inst.x - inst.dir * n * TRAIL_STEP, inst.dist - n * TRAIL_STEP)
}
//
// Its trail laid afresh lying in a burrow: down its way to its head in
// the chamber, what is left of it back out on the floor past the mouth.
//
function lieIn(inst, hole) {
  const trail = inst.trail
  const at = inst.holes[hole]
  trail.count = 0
  for (let n = Math.ceil(LENGTH / TRAIL_STEP) + 1; n >= 1; n--) {
    const s = inst.denS - n * TRAIL_STEP
    s >= 0 ? push(trail, hole, s, inst.dist - n * TRAIL_STEP) : push(trail, -1, at.x + at.side * s, inst.dist - n * TRAIL_STEP)
  }
}
//
// The head's place kept on its trail every TRAIL_STEP px it goes.
//
function record(inst) {
  const trail = inst.trail
  const last = trail.count ? trail.dist[trail.head] : -Infinity
  inst.dist - last >= TRAIL_STEP && push(trail, kindOf(inst), valueOf(inst), inst.dist)
}
//
// Where its head is, as its trail keeps it: the kind of place (a burrow's
// index, FLOOR, or ON_RUN less the outline's run's index) and how far
// along it.
//
function kindOf(inst) {
  if (inst.run >= 0) return ON_RUN - inst.run
  return inst.den
}
function valueOf(inst) {
  if (inst.run >= 0) return inst.runS
  return inst.den >= 0 ? inst.denS : inst.x
}
function push(trail, den, v, dist) {
  trail.head = (trail.head + 1) % TRAIL_MOST
  trail.count = Math.min(TRAIL_MOST, trail.count + 1)
  trail.den[trail.head] = den
  trail.v[trail.head] = v
  trail.dist[trail.head] = dist
}
//
// Every point of the body found on the trail, from its head back: its
// place (along a floor, or down a burrow — pden) and how far from the
// eye it lies (pz). Past the oldest place kept, the trail is taken to
// run on straight the way it ran there.
//
function follow(inst) {
  const trail = inst.trail
  const step = LENGTH / (SPINE - 1)
  let n = -1
  let aDen = kindOf(inst)
  let aV = valueOf(inst)
  let aDist = inst.dist
  for (let i = SPINE - 1; i >= 0; i--) {
    const want = inst.dist - (SPINE - 1 - i) * step
    let r = (trail.head - n - 1 + TRAIL_MOST) % TRAIL_MOST
    while (n + 1 < trail.count && trail.dist[r] > want) {
      n++
      aDen = trail.den[r]
      aV = trail.v[r]
      aDist = trail.dist[r]
      r = (trail.head - n - 1 + TRAIL_MOST) % TRAIL_MOST
    }
    if (n + 1 >= trail.count) {
      onPast(inst, i, aDen, aV, aDist - want, n)
      continue
    }
    const t = aDist > trail.dist[r] ? (aDist - want) / (aDist - trail.dist[r]) : 0
    blend(inst, i, aDen, aV, trail.den[r], trail.v[r], Math.min(1, Math.max(0, t)))
  }
}
//
// A body point between two places of the trail: eased between them on
// the same floor, burrow or outline; where one is in a burrow and the
// other is not, at the burrow's mouth; between a floor and the outline,
// both kept, to be eased between where they are (pk2, pv2, pt).
//
function blend(inst, i, aDen, aV, bDen, bV, t) {
  inst.pk2[i] = NONE
  if (aDen === bDen) {
    inst.pden[i] = aDen
    inst.pv[i] = aV + (bV - aV) * t
    return
  }
  if ((aDen >= 0 && bDen === FLOOR) || (bDen >= 0 && aDen === FLOOR)) {
    const den = aDen >= 0 ? aDen : bDen
    const hole = inst.holes[den]
    const ua = alongOf(hole, aDen, aV)
    alongWay(inst, i, hole, den, ua + (alongOf(hole, bDen, bV) - ua) * t, aDen === FLOOR ? floorSide(hole, aDen, aV) : floorSide(hole, bDen, bV))
    return
  }
  if (aDen >= 0 && bDen >= 0) return throughChamber(inst, i, aDen, aV, bDen, bV, t)
  if (aDen >= 0 || bDen >= 0) {
    inst.pden[i] = aDen >= 0 ? aDen : bDen
    inst.pv[i] = 0
    return
  }
  inst.pden[i] = aDen
  inst.pv[i] = aV
  inst.pk2[i] = bDen
  inst.pv2[i] = bV
  inst.pt[i] = t
}
//
// Between places down two ways of one burrow (the head went on from one
// into the other through their chamber): the two ways as one line through
// the chamber's middle, each place as far from it as it lies up its way.
//
function throughChamber(inst, i, aDen, aV, bDen, bV, t) {
  const aLen = inst.holes[aDen].den.len
  const bLen = inst.holes[bDen].den.len
  const w = (aV - aLen) + (bLen - bV - (aV - aLen)) * t
  inst.pden[i] = w <= 0 ? aDen : bDen
  inst.pv[i] = w <= 0 ? aLen + w : bLen - w
}
//
// A place on a floor or down a burrow as one line in along its way (`u`:
// how far down the way, less than 0 on the floor short of the mouth —
// either side of it: `side`, 1 its right, -1 its left), and a body point
// set there.
//
function alongOf(hole, den, v) {
  return den >= 0 ? v : -Math.abs(v - hole.x)
}
function alongWay(inst, i, hole, den, u, side) {
  inst.pden[i] = u >= 0 ? den : FLOOR
  inst.pv[i] = u >= 0 ? u : hole.x - side * u
}
//
// The side of a burrow's mouth a place on its floor lies on — for one
// down it, the side the floor runs on from its way (away from the side
// the way leans to).
//
function floorSide(hole, den, v) {
  return den < 0 && v !== hole.x ? Math.sign(v - hole.x) : -hole.side
}
//
// A body point past the oldest place kept, `over` px beyond it: on along
// the way the trail ran there.
//
function onPast(inst, i, den, v, over, n) {
  const trail = inst.trail
  const newer = n >= 1 ? trail.v[(trail.head - n + 1 + TRAIL_MOST) % TRAIL_MOST] : v + inst.dir
  const way = Math.sign(newer - v) || inst.dir
  inst.pk2[i] = NONE
  if (den < 0) {
    inst.pden[i] = -1
    inst.pv[i] = v - way * over
    return
  }
  const s = v - over
  inst.pden[i] = s >= 0 ? den : -1
  inst.pv[i] = s >= 0 ? s : inst.holes[den].x + inst.holes[den].side * s
}
//
// Lays the body along its trail: on a floor over the ground under it (its
// tail's end drooping, its head lifted and — standing — nodding; sunk to
// the mouth of a burrow it is passing into or out of), in a burrow the
// middle of its body on the way's line, on a wall or a ceiling RUN_BODY_UP
// px off it (turning round: see layTurn); then its back is smoothed and held together, and
// which way its back faces is found all along (ups).
//
function lay(inst, floor, seen, dt = 0) {
  const head = SPINE - 1
  const look = (inst.mouthful.left > 0 ? -CHEW_NOD * Math.sin(Math.PI * (1 - inst.mouthful.chewIn / CHEW_TIME)) : idleLook(inst) + inst.aimLift) + PULL_LIFT * inst.pull + STARTLE_LIFT * Math.min(1, Math.max(0, inst.startleFor) / STARTLE) + HISS_LIFT * inst.hissUp
  inst.girth.fill(1)
  if (inst.turn.on) return layTurn(inst, floor, seen, dt, look)
  inst.shade.fill(0)
  follow(inst)
  let mouth = null
  for (let i = 0; i < SPINE; i++) {
    inst.pden[i] >= 0 && (mouth = inst.holes[inst.pden[i]])
    placeAt(inst, i, floor)
  }
  feelGround(inst, floor, seen && !inst.bare, mouth)
  for (let i = 0; i < SPINE; i++) inst.fixed[i] || layOnFloor(inst, i, mouth, look)
  smoothBack(inst)
  mouth || evenOut(inst)
  settle(inst, dt)
  relaxLying(inst)
  for (let i = 0; i < SPINE; i++) inst.fixed[i] || inst.pden[i] >= 0 || keepBelly(inst, i, mouth)
  rigidHead(inst)
  inst.pden[SPINE - 1 - HEAD_PTS] >= 0 && holdNeck(inst)
  easeNeck(inst)
  easeBends(inst)
  holdLength(inst)
  keepDrawn(inst)
  drawBack(inst, dt)
  strikeAhead(inst)
  wrenchHead(inst)
  twitchBody(inst)
  facing(inst)
  bodyMiddle(inst)
  const away = inst.den >= 0 || inst.run >= 0
  away && (inst.x = inst.xs[head])
  inst.y = inst.ys[head]
}
//
// Its back smoothed up and down (SMOOTH passes), where it lies on a floor.
//
function smoothBack(inst) {
  for (let pass = 0; pass < SMOOTH; pass++) {
    for (let i = 1; i < SPINE - 1; i++) inst.pden[i] >= 0 || (inst.ys[i] = (inst.ys[i - 1] + inst.ys[i] * 2 + inst.ys[i + 1]) * HALF * HALF)
  }
}
//
// Lays its body as it turns round: every point where the turn's shape has
// it along its line, on what it lies on there as ever, its stiff head
// straight; what lies farther from the viewer a little higher (FAR_LIFT)
// and darker (FAR_DARK), its tail carried high (TAIL_ALOFT).
//
function layTurn(inst, floor, seen, dt, look) {
  const { shape, pivot } = inst.turn
  const neck = SPINE - 1 - HEAD_PTS
  let mouth = null
  for (let i = 0; i < SPINE; i++) {
    onLine(inst, i, turnedTo(inst, pivot - shape.at[i]))
    inst.pden[i] >= 0 && (mouth = inst.holes[inst.pden[i]])
    placeAt(inst, i, floor)
    lineWay(inst, i)
  }
  feelGround(inst, floor, seen && !inst.bare, mouth)
  for (let i = 0; i < SPINE; i++) inst.fixed[i] || layOnFloor(inst, i, mouth, look)
  smoothBack(inst)
  for (let i = 0; i < SPINE; i++) inst.fixed[i] || keepBelly(inst, i, mouth)
  for (let i = neck + 1; i < SPINE - 1; i++) {
    const share = (i - neck) / HEAD_PTS
    inst.xs[i] = inst.xs[neck] + (inst.xs[SPINE - 1] - inst.xs[neck]) * share
    inst.ys[i] = inst.ys[neck] + (inst.ys[SPINE - 1] - inst.ys[neck]) * share
  }
  const aloft = inst.den >= 0 ? TAIL_ALOFT * TAIL_LOW : TAIL_ALOFT
  let nearest = -Infinity
  for (let i = 0; i < SPINE; i++) nearest = Math.max(nearest, shape.z[i])
  for (let i = 0; i < SPINE; i++) {
    const far = nearest - shape.z[i]
    const up = far * FAR_LIFT + aloft * shape.s[i] * shape.s[i] * Math.max(0, 1 - i / (SPINE - 1) / TurnShape.TAIL)
    inst.xs[i] += inst.pnx[i] * up
    inst.ys[i] += inst.pny[i] * up
    inst.shade[i] = Math.min(FAR_DARKEST, far * FAR_DARK)
  }
  settle(inst, dt)
  holdLength(inst, shape.z)
  keepDrawn(inst)
  facing(inst)
  crossTurn(inst)
  const away = inst.den >= 0 || inst.run >= 0
  away && (inst.x = inst.xs[SPINE - 1])
  inst.y = inst.ys[SPINE - 1]
}
//
// The way it headed before the turn, on the screen, along what it lies on
// at point i; in a burrow the way that faces away from its floor there too
// (pnx, pny).
//
function lineWay(inst, i) {
  const { way, side } = inst.turn
  const { round, sp } = inst
  round.wayX[i] = inst.den >= 0 ? -side * way : way
  round.wayY[i] = 0
  if (inst.run >= 0) {
    round.wayX[i] = sp.tx * way
    round.wayY[i] = sp.ty * way
    return
  }
  if (inst.pden[i] < 0) return
  const hole = inst.holes[inst.den]
  wayPoint(hole, inst.pv[i] + DEN_AHEAD, inst.q)
  wayPoint(hole, inst.pv[i] - DEN_AHEAD, inst.p)
  const tx = inst.q.x - inst.p.x
  const ty = inst.q.y - inst.p.y
  const len = Math.hypot(tx, ty) || 1
  const down = tx >= 0 ? 1 : -1
  round.wayX[i] = tx / len * way
  round.wayY[i] = ty / len * way
  inst.pnx[i] = ty / len * down
  inst.pny[i] = -tx / len * down
}
//
// The way up out of its back at every point as it turns (round.nx, ny):
// away from what it lies on, leaned back as its body rises there the way it
// heads — as long as it is seen —, and the middle of its body off its spine
// that way (mx, my).
//
function crossTurn(inst) {
  const { round } = inst
  const { c } = inst.turn.shape
  const name = `${inst.prefix}Body`
  const step = LENGTH / (SPINE - 1)
  for (let i = 0; i < SPINE; i++) {
    const a = Math.max(0, i - 1)
    const b = Math.min(SPINE - 1, i + 1)
    const rise = (inst.xs[b] - inst.xs[a]) * inst.pnx[i] + (inst.ys[b] - inst.ys[a]) * inst.pny[i]
    const sin = Math.max(-1, Math.min(1, rise / (step * (b - a))))
    const cos = Math.sqrt(1 - sin * sin)
    round.nx[i] = inst.pnx[i] * cos - round.wayX[i] * c[i] * sin
    round.ny[i] = inst.pny[i] * cos - round.wayY[i] * c[i] * sin
    const drop = EcoAtlas.midDrop(name, i / (SPINE - 1))
    inst.mx[i] = inst.xs[i] - round.nx[i] * drop
    inst.my[i] = inst.ys[i] - round.ny[i] * drop
  }
}
//
// A temper for a newt just made (see TEMPER_ODDS).
//
//
function drawTemper() {
  let left = Math.random()
  for (const [temper, share] of TEMPER_ODDS) {
    left -= share
    if (left < 0) return temper
  }
  return TEMPER.WARY
}
//
// The twitch of a newt the hero has come down on: its body whipped up and
// down in a shuddering wave that dies away (TWITCH), its head more than
// its tail. Drawn after the body is eased, as the strike is.
//
function twitchBody(inst) {
  const t = inst.twitchT
  if (t >= TWITCH.time || inst.den >= 0 || inst.run >= 0) return
  const kick = Math.exp(-TWITCH.decay * t) * Math.sin(t * TWITCH.hz * TAU) * TWITCH.lift
  for (let i = 0; i < SPINE; i++) inst.ys[i] -= kick * i / (SPINE - 1)
}
//
// A strike's progress (see STRIKE): how far out it is now, 0 … 1 — flung
// out fast, held, drawn back slowly.
//
function strikeOn(inst, dt) {
  inst.strikeT += dt
  const t = inst.strikeT
  if (t >= STRIKE_TIME) {
    inst.strikeAmp = 0
    return
  }
  inst.strikeAmp = t < STRIKE.out ? smooth(t / STRIKE.out) : t < STRIKE.out + STRIKE.hold ? 1 : smooth(1 - (t - STRIKE.out - STRIKE.hold) / STRIKE.back)
}
//
// Its body thrown toward what it hisses at, as far as the strike is out,
// all of it alike: drawn after the body is eased, so it neither drags
// the laid body along nor drifts. Not in a burrow, on a wall or in a
// turn (a body swinging round is no place for it).
//
function strikeAhead(inst) {
  if (inst.strikeAmp <= 0 || inst.den >= 0 || inst.run >= 0 || inst.turn.on) return
  const reach = inst.dir * STRIKE.reach * inst.strikeAmp
  for (let i = 0; i < SPINE; i++) inst.xs[i] += reach
}
//
// Its head drawn back as it tears at a piece (see PULL_BACK), along the
// way it points: after the body is eased, as a strike — eased from a body
// drawn back already it went farther back every frame, the whole body jerking.
//
function drawBack(inst, dt) {
  inst.flung *= Math.exp(-RECOIL_EASE * dt)
  inst.headBack += (PULL_BACK * inst.pull + inst.flung - inst.headBack) * Math.min(1, dt * PULL_EASE)
  const head = SPINE - 1
  const tx = inst.xs[head] - inst.xs[head - 1]
  const ty = inst.ys[head] - inst.ys[head - 1]
  const long = Math.hypot(tx, ty) || 1
  for (let k = 0; k <= HEAD_PTS + DRAW_PTS; k++) {
    const share = k <= HEAD_PTS ? 1 : 1 - (k - HEAD_PTS) / (DRAW_PTS + 1)
    inst.xs[head - k] -= tx / long * inst.headBack * share
    inst.ys[head - k] -= ty / long * inst.headBack * share
  }
}
//
// Its head thrown up and down as it shakes what it holds (see WRENCH),
// about the foot of its neck: drawn after the body is eased, as a strike.
//
function wrenchHead(inst) {
  if (inst.wrench.hard < WRENCH_LEAST) return
  const throwUp = WRENCH.reach * inst.wrench.hard * Math.sin(inst.wrench.t * WRENCH.hz * TAU)
  const far = HEAD_PTS + NECK_PULL
  for (let k = 0; k < far; k++) inst.ys[SPINE - 1 - k] -= throwUp * (1 - k / far)
}
//
// The middle of its body all along (mx, my): off its spine across its
// strip, toward its belly (away from the side its back lies on), as far
// as the body's middle lies under its picture's there.
//
function bodyMiddle(inst) {
  const name = `${inst.prefix}Body`
  for (let i = 0; i < SPINE; i++) {
    const a = Math.max(0, i - 1)
    const b = Math.min(SPINE - 1, i + 1)
    const tx = inst.xs[b] - inst.xs[a]
    const ty = inst.ys[b] - inst.ys[a]
    const len = Math.hypot(tx, ty) || 1
    const drop = EcoAtlas.midDrop(name, i / (SPINE - 1)) * inst.ups[i] / len
    inst.mx[i] = inst.xs[i] - ty * drop
    inst.my[i] = inst.ys[i] + tx * drop
  }
}
//
// Lying on its floor, its body behind its neck relaxed into one long curve
// (see LIE_SMOOTH) — not while any of it is down a burrow or off the floor.
//
function relaxLying(inst) {
  const lie = 1 - inst.rise
  const neck = SPINE - 1 - HEAD_PTS
  if (lie <= 0 || inst.den >= 0 || inst.run >= 0) return
  for (let i = 0; i <= neck; i++) if (inst.pden[i] >= 0 || inst.fixed[i]) return
  const lens = inst.lieLens
  for (let i = 0; i < neck; i++) lens[i] = Math.hypot(inst.xs[i + 1] - inst.xs[i], inst.ys[i + 1] - inst.ys[i])
  const pull = LIE_SMOOTH.pull * lie
  for (let pass = 0; pass < LIE_SMOOTH.passes; pass++) {
    inst.xs[0] += (inst.xs[1] * 2 - inst.xs[2] - inst.xs[0]) * pull
    inst.ys[0] += (inst.ys[1] * 2 - inst.ys[2] - inst.ys[0]) * pull
    for (let i = 1; i < neck; i++) {
      inst.xs[i] += ((inst.xs[i - 1] + inst.xs[i + 1]) * HALF - inst.xs[i]) * pull
      inst.ys[i] += ((inst.ys[i - 1] + inst.ys[i + 1]) * HALF - inst.ys[i]) * pull
    }
  }
  for (let i = neck - 1; i >= 0; i--) {
    const dx = inst.xs[i] - inst.xs[i + 1]
    const dy = inst.ys[i] - inst.ys[i + 1]
    const d = Math.hypot(dx, dy) || 1
    inst.xs[i] = inst.xs[i + 1] + dx * lens[i] / d
    inst.ys[i] = inst.ys[i + 1] + dy * lens[i] / d
  }
}
//
// From its neck back to its tail: a point that bends more than BEND_MOST
// has the one behind it swung round to that, as far from it as it was —
// never one down a burrow (it lies on the way), but one still on the floor
// behind the mouth is (its tail's end would hook over the lip). Where its
// body is folded back on itself (over FOLD_BEND) it is swung to the side it was drawn bent to the
// frame before: by the bend's own sign, a hair either side of folded flat,
// its whole tail flipped from under it to over its back in one frame.
//
function easeBends(inst) {
  let ox = inst.xs[SPINE - 1 - HEAD_PTS]
  let oy = inst.ys[SPINE - 1 - HEAD_PTS]
  for (let i = SPINE - 1 - HEAD_PTS; i >= 1; i--) {
    const fx = inst.xs[i + 1] - inst.xs[i]
    const fy = inst.ys[i + 1] - inst.ys[i]
    const bx = inst.xs[i] - inst.xs[i - 1]
    const by = inst.ys[i] - inst.ys[i - 1]
    const len = Math.hypot(ox - inst.xs[i - 1], oy - inst.ys[i - 1])
    const turn = Math.atan2(bx * fy - by * fx, bx * fx + by * fy)
    ox = inst.xs[i - 1]
    oy = inst.ys[i - 1]
    if (Math.abs(turn) <= BEND_MOST || inst.pden[i - 1] >= 0) continue
    const was = Math.abs(turn) > FOLD_BEND ? Math.sign(drawnBend(inst, i)) : 0
    const way = Math.atan2(fy, fx) - (was || Math.sign(turn)) * BEND_MOST
    inst.xs[i - 1] = inst.xs[i] - Math.cos(way) * len
    inst.ys[i - 1] = inst.ys[i] - Math.sin(way) * len
  }
}
//
// The bend of its body at point i as it was drawn the frame before (rad).
//
function drawnBend(inst, i) {
  const fx = inst.ox[i + 1] - inst.ox[i]
  const fy = inst.oy[i + 1] - inst.oy[i]
  const bx = inst.ox[i] - inst.ox[i - 1]
  const by = inst.oy[i] - inst.oy[i - 1]
  return Math.atan2(bx * fy - by * fx, bx * fx + by * fy)
}
//
// One body point where its place on the trail is: on its floor (its
// height still to come, from the ground), down a burrow, on the outline,
// or between the floor and the outline; and the way that faces away
// from what it lies on (pnx, pny: up, on a floor and in a burrow).
//
function placeAt(inst, i, floor) {
  const kind = inst.pden[i]
  inst.fixed[i] = kind === FLOOR && inst.pk2[i] === NONE ? 0 : 1
  inst.pnx[i] = 0
  inst.pny[i] = -1
  if (kind >= 0) return layInDen(inst, i)
  if (inst.pk2[i] !== NONE) return layBetween(inst, i, floor)
  if (kind === FLOOR) {
    inst.xs[i] = Math.max(floor.x1, Math.min(floor.x2, inst.pv[i]))
    return
  }
  onOutline(inst, ON_RUN - kind, inst.pv[i])
  inst.xs[i] = inst.sp.x + inst.sp.nx * RUN_BODY_UP
  inst.ys[i] = inst.sp.y + inst.sp.ny * RUN_BODY_UP
  inst.pnx[i] = inst.sp.nx
  inst.pny[i] = inst.sp.ny
}
//
// A body point between a place on its floor and one on the outline (or
// two runs of the outline): eased between where the two are.
//
function layBetween(inst, i, floor) {
  const t = inst.pt[i]
  spotOf(inst, inst.pden[i], inst.pv[i], floor)
  const ax = inst.sp.x
  const ay = inst.sp.y
  const anx = inst.sp.nx
  const any = inst.sp.ny
  spotOf(inst, inst.pk2[i], inst.pv2[i], floor)
  inst.xs[i] = ax + (inst.sp.x - ax) * t
  inst.ys[i] = ay + (inst.sp.y - ay) * t
  const nx = anx + (inst.sp.nx - anx) * t
  const ny = any + (inst.sp.ny - any) * t
  const len = Math.hypot(nx, ny) || 1
  inst.pnx[i] = nx / len
  inst.pny[i] = ny / len
}
//
// Where its body lies over a place of the trail, written to inst.sp: on
// a floor over its walking line, on the outline off it.
//
function spotOf(inst, kind, v, floor) {
  if (kind === FLOOR) {
    const x = Math.max(floor.x1, Math.min(floor.x2, v))
    inst.sp.x = x
    inst.sp.y = Habitat.walkY(floor, x) - BODY_UP
    inst.sp.nx = 0
    inst.sp.ny = -1
    return
  }
  onOutline(inst, ON_RUN - kind, v)
  inst.sp.x += inst.sp.nx * RUN_BODY_UP
  inst.sp.y += inst.sp.ny * RUN_BODY_UP
}
function onOutline(inst, run, s) {
  return Surface.sample(inst.outline[run], s, inst.sp)
}
//
// Which side of its spine its back lies on, all along (ups: for its
// strip): the side its point's `away` way (pnx, pny) lies to — kept as
// it was where the spine runs nearly along that way (within SIDE_HOLD),
// so it swaps only once through a turn (no sliver flipped on its own,
// see SIDE_RUN); over its head, the side its head itself (as laid) heads
// to, else its neck's.
//
function facing(inst) {
  sides(inst)
  dropSlivers(inst)
}
//
// A stretch of fewer than SIDE_RUN points showing the other side than
// the points either side of it takes their side.
//
function dropSlivers(inst) {
  let from = 0
  for (let i = 1; i <= SPINE; i++) {
    if (i < SPINE && inst.ups[i] === inst.ups[from]) continue
    const before = from > 0 ? inst.ups[from - 1] : 0
    const after = i < SPINE ? inst.ups[i] : 0
    const sliver = i - from < SIDE_RUN && (before || after) && (before === after || !before || !after)
    sliver && inst.ups.fill(before || after, from, i)
    from = i
  }
}
//
// Each point's side as its own way and its neighbours' have it.
//
function sides(inst) {
  let up = 1
  const neck = SPINE - 1 - HEAD_PTS
  const hx = inst.xs[SPINE - 1] - inst.xs[neck]
  const hy = inst.ys[SPINE - 1] - inst.ys[neck]
  for (let i = 0; i < SPINE; i++) {
    if (i > neck) {
      const lean = hy * inst.pnx[neck] - hx * inst.pny[neck]
      inst.ups[i] = Math.abs(lean) > Math.hypot(hx, hy) * SIDE_HOLD ? (lean < 0 ? -1 : 1) : inst.ups[neck]
      continue
    }
    const a = Math.max(0, i - 1)
    const b = Math.min(SPINE - 1, i + 1)
    const tx = inst.xs[b] - inst.xs[a]
    const ty = inst.ys[b] - inst.ys[a]
    const len = Math.hypot(tx, ty) || 1
    const lean = ty * inst.pnx[i] - tx * inst.pny[i]
    up = Math.abs(lean) > len * SIDE_HOLD || i === 0 ? (lean < 0 ? -1 : 1) : up
    inst.ups[i] = up
  }
}
//
// Its head laid straight: its last HEAD_PTS points on the line from its
// neck the way its head points, a step apart.
//
function rigidHead(inst) {
  const neck = SPINE - 1 - HEAD_PTS
  const step = LENGTH / (SPINE - 1)
  const dx = inst.xs[SPINE - 1] - inst.xs[neck]
  const dy = inst.ys[SPINE - 1] - inst.ys[neck]
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  for (let i = neck + 1; i < SPINE; i++) {
    inst.xs[i] = inst.xs[neck] + dx / len * step * (i - neck)
    inst.ys[i] = inst.ys[neck] + dy / len * step * (i - neck)
  }
}
//
// Down a burrow its head is turned no more than NECK_MOST rad off the way
// its neck runs (over its last NECK_BACK points): the way's bends are
// tighter than its head is long, and its straight head laid on the way
// ahead would meet its body in a corner there — a body as thick as its
// is folds at a corner over its own skin, its picture cut across.
//
function holdNeck(inst) {
  const neck = SPINE - 1 - HEAD_PTS
  const bx = inst.xs[neck] - inst.xs[neck - NECK_BACK]
  const by = inst.ys[neck] - inst.ys[neck - NECK_BACK]
  const hx = inst.xs[SPINE - 1] - inst.xs[neck]
  const hy = inst.ys[SPINE - 1] - inst.ys[neck]
  const turn = Math.atan2(bx * hy - by * hx, bx * hx + by * hy)
  if (Math.abs(turn) <= NECK_MOST) return
  const back = Math.sign(turn) * NECK_MOST - turn
  const c = Math.cos(back)
  const sn = Math.sin(back)
  for (let i = neck + 1; i < SPINE; i++) {
    const x = inst.xs[i] - inst.xs[neck]
    const y = inst.ys[i] - inst.ys[neck]
    inst.xs[i] = inst.xs[neck] + x * c - y * sn
    inst.ys[i] = inst.ys[neck] + x * sn + y * c
  }
}
//
// The bend at its neck eased (see NECK_EASE): its last NECK_EASE points
// before the neck laid on a curve that leaves the body's way where they
// begin and comes into its head's at the neck — its head and the rest of
// its body where they are.
//
function easeNeck(inst) {
  const neck = SPINE - 1 - HEAD_PTS
  const from = neck - NECK_EASE
  for (let i = from - 1; i <= neck + 1; i++) if (inst.fixed[i]) return
  const bx = inst.xs[from] - inst.xs[from - 1]
  const by = inst.ys[from] - inst.ys[from - 1]
  const hx = inst.xs[neck + 1] - inst.xs[neck]
  const hy = inst.ys[neck + 1] - inst.ys[neck]
  if (Math.abs(Math.atan2(bx * hy - by * hx, bx * hx + by * hy)) > NECK_EASE_MOST) return
  const x0 = inst.xs[from]
  const y0 = inst.ys[from]
  const x3 = inst.xs[neck]
  const y3 = inst.ys[neck]
  const arm = Math.hypot(x3 - x0, y3 - y0) * BEZIER_ARM
  const bl = arm / (Math.hypot(bx, by) || 1)
  const hl = arm / (Math.hypot(hx, hy) || 1)
  const x1 = x0 + bx * bl
  const y1 = y0 + by * bl
  const x2 = x3 - hx * hl
  const y2 = y3 - hy * hl
  for (let j = 1; j < NECK_EASE; j++) {
    const t = j / NECK_EASE
    const v = 1 - t
    inst.xs[from + j] = v * v * v * x0 + 3 * v * v * t * x1 + 3 * v * t * t * x2 + t * t * t * x3
    inst.ys[from + j] = v * v * v * y0 + 3 * v * v * t * y1 + 3 * v * t * t * y2 + t * t * t * y3
  }
}
//
// Its points set a step apart along the line they were laid on, from its
// head back: found on its trail they lie a step apart across the screen,
// so uphill and down, and round a corner of a wall, they lay farther apart
// and drew its body out. All that is known of a place goes with it. Not
// with any of it down a burrow: its way is measured along itself, and cut
// across the corner at its mouth the tail flicked as it went over that.
//
function evenOut(inst) {
  const { even, xs, ys, pnx, pny, ground, pden, pv, fixed } = inst
  const step = LENGTH / (SPINE - 1)
  even.xs.set(xs)
  even.ys.set(ys)
  even.pnx.set(pnx)
  even.pny.set(pny)
  even.ground.set(ground)
  even.pden.set(pden)
  even.pv.set(pv)
  even.fixed.set(fixed)
  let n = SPINE - 1
  let gone = 0
  let long = Math.hypot(even.xs[n] - even.xs[n - 1], even.ys[n] - even.ys[n - 1])
  for (let i = SPINE - 2; i >= 0; i--) {
    const want = (SPINE - 1 - i) * step
    while (n > 1 && gone + long < want) {
      gone += long
      n--
      long = Math.hypot(even.xs[n] - even.xs[n - 1], even.ys[n] - even.ys[n - 1])
    }
    const t = Math.min(1, (want - gone) / (long || 1))
    const near = t < HALF ? n : n - 1
    xs[i] = even.xs[n] + (even.xs[n - 1] - even.xs[n]) * t
    ys[i] = even.ys[n] + (even.ys[n - 1] - even.ys[n]) * t
    pnx[i] = even.pnx[n] + (even.pnx[n - 1] - even.pnx[n]) * t
    pny[i] = even.pny[n] + (even.pny[n - 1] - even.pny[n]) * t
    ground[i] = even.ground[n] + (even.ground[n - 1] - even.ground[n]) * t
    pden[i] = even.pden[near]
    pv[i] = even.pv[near]
    fixed[i] = even.fixed[near]
  }
}
function newEven() {
  const line = () => new Float32Array(SPINE)
  return { xs: line(), ys: line(), pnx: line(), pny: line(), ground: line(), pv: line(), pden: new Int16Array(SPINE), fixed: new Uint8Array(SPINE) }
}
//
// Its length held: from its head back every point is set just a step from
// the one before it, the way it lies from that — turning round (`z`: how
// near the viewer each lies) counted towards the viewer too. Two points in
// one place go on the way the body ran there.
//
function holdLength(inst, z = null) {
  const { xs, ys } = inst
  const step = LENGTH / (SPINE - 1)
  let wasX = xs[SPINE - 1]
  let wasY = ys[SPINE - 1]
  let wasZ = z ? z[SPINE - 1] : 0
  let ux = -inst.dir
  let uy = 0
  let uz = 0
  for (let i = SPINE - 2; i >= 0; i--) {
    const dx = xs[i] - wasX
    const dy = ys[i] - wasY
    const dz = z ? z[i] - wasZ : 0
    const d = Math.hypot(dx, dy, dz)
    wasX = xs[i]
    wasY = ys[i]
    wasZ = z ? z[i] : 0
    if (d > 0) {
      ux = dx / d
      uy = dy / d
      uz = dz / d
    }
    xs[i] = xs[i + 1] + ux * step
    ys[i] = ys[i + 1] + uy * step
    z && (z[i] = z[i + 1] + uz * step)
  }
}
//
// A point of it on the floor: over the ground there by what that part
// of the body is held at — never so low that its belly goes into the
// ground (bellyAt) — less by a burrow's mouth it passes through.
//
function layOnFloor(inst, i, mouth, look) {
  const along = i / (SPINE - 1)
  const up = BODY_LOW + (BODY_HIGH - BODY_LOW) * inst.rise - inst.crouch * FLEE_CROUCH - (1 - along) * TAIL_DOWN + along * along * (HEAD_UP + look)
  inst.ys[i] = inst.ground[i] - Math.max(up, bellyAt(inst, i)) * mouthSink(inst, i, mouth)
}
//
// Its belly kept out of the ground after its back is smoothed and eased
// (both may draw a point down past where it was laid).
//
function keepBelly(inst, i, mouth) {
  inst.ys[i] = Math.min(inst.ys[i], inst.ground[i] - bellyAt(inst, i) * mouthSink(inst, i, mouth))
}
//
// How much of its height over the floor a point keeps by a burrow's mouth
// it passes through (MOUTH_BLEND px either side of it: less, the nearer).
//
function mouthSink(inst, i, mouth) {
  return mouth ? Math.min(1, Math.abs(inst.xs[i] - mouth.x) / MOUTH_BLEND) : 1
}
//
// How far over the ground its spine must lie at point i for its belly
// to rest on the ground, not in it: its belly's depth under the spine
// (its picture's), the more the steeper the ground there (up to
// BELLY_SLOPE).
//
function bellyAt(inst, i) {
  const u = i / (SPINE - 1)
  const name = `${inst.prefix}Body`
  const deep = EcoAtlas.midDrop(name, u) + EcoAtlas.bodyHalf(name, u)
  const a = Math.max(0, i - 1)
  const b = Math.min(SPINE - 1, i + 1)
  const run = Math.abs(inst.xs[b] - inst.xs[a])
  const slope = run > 0 ? Math.min(BELLY_SLOPE, Math.abs(inst.ground[b] - inst.ground[a]) / run) : 0
  return deep * Math.sqrt(1 + slope * slope)
}
//
// A point of it down a burrow's way: the middle of its body there on the
// way's line — its spine (its picture's middle) as far off it toward its
// back as the body's middle lies under the picture's (the floor of the
// bore, the wall that lies under the way, is on its belly's side).
//
function layInDen(inst, i) {
  const hole = inst.holes[inst.pden[i]]
  const s = inst.pv[i]
  wayPoint(hole, s + DEN_AHEAD, inst.q)
  wayPoint(hole, s - DEN_AHEAD, inst.p)
  const tx = inst.q.x - inst.p.x
  const ty = inst.q.y - inst.p.y
  const len = Math.hypot(tx, ty) || 1
  const down = tx >= 0 ? 1 : -1
  const off = -EcoAtlas.midDrop(`${inst.prefix}Body`, i / (SPINE - 1))
  wayPoint(hole, s, inst.p)
  inst.xs[i] = inst.p.x - ty / len * down * off
  inst.ys[i] = inst.p.y + tx / len * down * off
}
//
// A point `s` px down a burrow's way — past the chamber's middle (where
// its way ends) on straight into the chamber, as far as it turns round.
//
function wayPoint(hole, s, out) {
  const den = hole.den
  const last = den.xs.length - 1
  Burrow.pointOn(den, s, out)
  if (s <= den.len) return out
  const tx = den.xs[last] - den.xs[last - 1]
  const ty = den.ys[last] - den.ys[last - 1]
  const len = Math.hypot(tx, ty) || 1
  out.x += tx / len * (s - den.len)
  out.y += ty / len * (s - den.len)
  return out
}
//
// The ground under every point of the body on the floor: in sight and
// all of it out there, felt by a ray at every RAY_EVERY-th point (and its
// head's) and laid evenly between them; else read off the floor's own
// line.
//
function feelGround(inst, floor, rays, mouth) {
  let from = -1
  for (let i = 0; i < SPINE; i++) {
    if (i % RAY_EVERY && i < SPINE - 1) continue
    inst.ground[i] = groundAt(floor, inst.xs[i], rays && !inst.fixed[i], mouth)
    for (let j = from + 1; j < i && from >= 0; j++) inst.ground[j] = inst.ground[from] + (inst.ground[i] - inst.ground[from]) * (j - from) / (i - from)
    from = i
  }
  inst.onStones = inst.stoneN > 0 && overStones(inst)
}
//
// The stones it was told of (addStone) as its ground where any of it lies
// over one: at every point out on the floor the highest of their humps (see
// STONE). Whether any of it does.
//
function overStones(inst) {
  let on = false
  for (let i = 0; i < SPINE; i++) {
    if (inst.pden[i] >= 0) continue
    let lift = 0
    for (let n = 0; n < inst.stoneN; n++) {
      const stone = inst.stones[n]
      const wide = stone.r * STONE.wide
      const dx = Math.abs(inst.xs[i] - stone.x)
      if (dx >= wide) continue
      const tall = (inst.ground[i] - stone.y + stone.r) * STONE.lie * stone.share
      lift = Math.max(lift, tall * (1 + Math.cos(Math.PI * dx / wide)) * HALF)
    }
    if (lift <= 0) continue
    on = true
    inst.ground[i] -= lift
  }
  return on
}
//
// The ground at x: felt by a ray (`ray`), but by a burrow's mouth (within
// MOUTH_RAY px of it) and wherever it finds nothing, the floor's line —
// the ground alone, past what moves on it (a woodlouse's ball lying
// against its head lifted its head onto the ball's top and off again as
// the ball rocked: its face jerked; the balls it goes over it is told of:
// addStone).
//
function groundAt(floor, x, ray, mouth) {
  const line = Habitat.walkY(floor, x)
  if (!ray || (mouth && Math.abs(x - mouth.x) < MOUTH_RAY)) return line
  return Rays.down(x, line - BODY_UP, true) ?? line
}
//
// Its body as laid eased from its body as last drawn (see EASE_RATE): a
// frame's step (dt: 0 for a body set down anew) of the way there — all
// of it there at once when every point is more than SNAP px off — before
// its head is laid straight and its bends eased (an eased body is never
// broken by them).
//
function settle(inst, dt) {
  let least = Infinity
  for (let i = 0; i < SPINE; i++) least = Math.min(least, Math.hypot(inst.xs[i] - inst.ox[i], inst.ys[i] - inst.oy[i]))
  const rate = inst.turn.on ? EASE_TURN : EASE_RATE
  const e = inst.drawn && dt > 0 && least <= SNAP ? Math.min(1, rate * dt) : 1
  for (let i = 0; i < SPINE; i++) {
    inst.xs[i] = inst.ox[i] + (inst.xs[i] - inst.ox[i]) * e
    inst.ys[i] = inst.oy[i] + (inst.ys[i] - inst.oy[i]) * e
  }
  inst.drawn = dt > 0
}
//
// The body as drawn this frame (its head laid straight, its bends eased,
// held together), what the next frame eases from.
//
function keepDrawn(inst) {
  inst.ox.set(inst.xs)
  inst.oy.set(inst.ys)
}
//
// The legs under shoulder and hip of a body in sight: on the floor they
// feel the ground with rays, drawn as far from the eye as that part of
// it lies; in a burrow they step along its floor, crouched, their feet
// splayed along the body. Out of a burrow and at the end of the way it
// went to come clear of it, it is out.
//
function carry(inst, dt) {
  const stride = inst.state === STATE.FLEE ? FLEE_STRIDE : STRIDE
  liftPaw(inst)
  inst.front.stride = stride
  inst.hind.stride = stride
  inst.frontSide = setPose(inst, SHOULDER, DEN_REACH, inst.frontHip, dt)
  inst.frontSet ? Legs.onUpdate(inst.front, inst.pose, dt) : Legs.place(inst.front, inst.pose)
  layPaw(inst)
  layHands(inst.frontHands, inst.front, inst.pose)
  inst.hindSide = setPose(inst, HIP, -DEN_REACH, inst.hindHip, dt)
  inst.hindSet ? Legs.onUpdate(inst.hind, inst.pose, dt) : Legs.place(inst.hind, inst.pose)
  layHands(inst.hindHands, inst.hind, inst.pose)
  inst.frontSet = true
  inst.hindSet = true
  clearOfMouth(inst)
}
//
// Its near fore foot on what it holds down (see PAW), on its way there from
// where it stands; that place is kept and given back before the legs step
// on, so the foot comes back to it.
//
function layPaw(inst) {
  const { paw, front } = inst
  if (paw.share <= 0) return
  const leg = inst.nearLeg
  paw.leg = leg
  paw.fx = front.fx[leg]
  paw.fy = front.fy[leg]
  const up = Math.sin(paw.share * Math.PI) * LIFT
  Legs.layFoot(front, inst.pose, leg, paw.fx + (paw.x - paw.fx) * paw.share, paw.fy + (paw.y - paw.fy) * paw.share - up, PAW.stretch)
}
function liftPaw(inst) {
  const { paw, front } = inst
  if (paw.leg < 0) return
  front.fx[paw.leg] = paw.fx
  front.fy[paw.leg] = paw.fy
  paw.leg = -1
}
function dropLegs(inst) {
  liftPaw(inst)
  inst.frontSet = false
  inst.hindSet = false
  clearOfMouth(inst)
}
function clearOfMouth(inst) {
  inst.state === STATE.HIDING && inst.den < 0 && Math.abs(inst.goal - inst.x) <= ARRIVE && comeOut(inst)
}
//
// The body at a pair of legs (the spine's point `at`), for those legs:
// where it is (the middle of the body there), the way it runs there and the side its feet go to (toward
// what it lies on); in a burrow how low its feet rest and how far along
// the body (`reach`), on a wall or a ceiling how far off it; returns
// that side (the legs' pictures are turned with it).
//
function setPose(inst, at, reach, hip, dt) {
  const pose = inst.pose
  const dx = inst.xs[at + 1] - inst.xs[at - 1]
  const dy = inst.ys[at + 1] - inst.ys[at - 1]
  const len = Math.hypot(dx, dy) || 1
  const legs = at === SHOULDER ? inst.front : inst.hind
  const inDen = inst.pden[at] >= 0
  const onFloor = !inst.fixed[at]
  pose.x = inst.mx[at]
  pose.y = inst.my[at]
  pose.fx = len > 1 ? dx / len : inst.dir
  pose.fy = len > 1 ? dy / len : 0
  pose.round = inst.turn.on ? turnPose(inst, at, hip, dt) : null
  hip.x = pose.x
  hip.y = pose.y
  pose.side = pose.fy * inst.pnx[at] - pose.fx * inst.pny[at] >= 0 ? 1 : -1
  pose.speed = pose.round ? Math.abs(pose.round.v) : inst.speed
  pose.rays = onFloor
  pose.drop = dropOf(inDen ? Burrow.floorAt(inst.holes[inst.pden[at]], inst.pv[at]) : -1, onFloor, legs)
  pose.reach = inDen ? reach : undefined
  return pose.side
}
//
// The body at a pair of legs as it turns round, for those legs: it heads
// along what it lies on, more or less towards the viewer, its hips carried
// that way from where they were the frame before (`hip`).
//
function turnPose(inst, at, hip, dt) {
  const { pose, round, roundLegs } = inst
  const { c, s } = inst.turn.shape
  const way = c[at] < 0 ? -1 : 1
  pose.fx = round.wayX[at] * way
  pose.fy = round.wayY[at] * way
  roundLegs.c = Math.abs(c[at])
  roundLegs.out = -s[at] * way
  roundLegs.near = inst.nearLeg
  roundLegs.v = dt > 0 ? ((pose.x - hip.x) * pose.fx + (pose.y - hip.y) * pose.fy) / dt : 0
  return roundLegs
}
//
// How far under its hips its feet rest: in a burrow on its floor
// (`under` px under the hips; -1: not in one), as far as its body lies
// off a wall or a ceiling, as it stands on a floor.
//
function dropOf(under, onFloor, legs) {
  if (under >= 0) return (under - legs.hips[0][1] - legs.sole) / (legs.thigh + legs.shin)
  return onFloor ? undefined : (RUN_BODY_UP - legs.hips[0][1] - legs.sole) / (legs.thigh + legs.shin)
}
//
// A leg on its feet: its hand, then its thigh and its shin, one limb that bends.
//
function drawLeg(inst, k, parts, legs, i, n, mirrored, far, hand, tint = undefined, long = 1) {
  EcoAtlas.drawPart(k, parts[`${inst.prefix}Hand${n}`], legs.fx[i], legs.fy[i], hand.angle, hand.mirrored, 1, LEG_LONG, far, long, tint)
  EcoAtlas.drawJoined(k, parts[`${inst.prefix}Thigh${n}`], parts[`${inst.prefix}Shin${n}`], legs.hx[i], legs.hy[i], legs.kx[i], legs.ky[i], legs.fx[i], legs.fy[i], mirrored, far, LEG_LONG, tint, 1, EcoAtlas.keptOf(legs, i))
}
//
// A pair of its hands, each laid flat on what its foot stands on: on a
// floor the ground right under it (felt HAND_FEEL px either side of its
// foot: a slope, a stone's rounded top — a side more than HAND_EDGE px off
// the foot's own ground is over an edge: the hand lies along its own
// side), else what its feet stand on as its legs are set (pose: the side
// they reach to from the way the body runs — a wall, a ceiling, a
// burrow's floor, its feet splayed along it; the spine's own normal there
// turned the hands round in a burrow) — the picture's
// fingers along that the way the body runs (pose), its palm to it (the
// foot stands its sole over it: legs.sole), turned, and mirrored where
// that frame turns the other way. A foot in the air hangs its fingers
// down (up to HAND_DROOP rad at the top of its step) and lays them flat
// again as it comes down.
//
function layHands(hands, legs, pose) {
  for (let i = 0; i < legs.n; i++) {
    const hand = hands[i]
    const slope = pose.rays ? slopeUnder(legs, i, pose) : null
    const len = Math.hypot(slope ?? 0, 1)
    const gx = slope === null ? pose.fy * pose.side : slope / len
    const gy = slope === null ? -pose.fx * pose.side : -1 / len
    const way = -gy * pose.fx + gx * pose.fy >= 0 ? 1 : -1
    const tx = -gy * way
    const ty = gx * way
    const droop = Math.sin(Math.min(1, legs.t[i]) * Math.PI) * HAND_DROOP
    hand.mirrored = tx * gy - ty * gx > 0
    hand.angle = Math.atan2(ty * Math.cos(droop) - gy * Math.sin(droop), tx * Math.cos(droop) - gx * Math.sin(droop)) + (hand.mirrored ? Math.PI : 0)
  }
}
//
// How the ground runs under a foot (px down per px right — on a bare
// floor, its own line's; null: nothing to read it by).
//
function slopeUnder(legs, i, pose) {
  if (pose.floor) return Habitat.slope(pose.floor, legs.fx[i])
  const own = legs.fy[i] + legs.sole
  const left = Rays.down(legs.fx[i] - HAND_FEEL, own, true)
  const right = Rays.down(legs.fx[i] + HAND_FEEL, own, true)
  const leftOk = left !== null && Math.abs(left - own) <= HAND_EDGE
  const rightOk = right !== null && Math.abs(right - own) <= HAND_EDGE
  if (leftOk && rightOk) return (right - left) / (HAND_FEEL * 2)
  if (leftOk) return (own - left) / HAND_FEEL
  return rightOk ? (right - own) / HAND_FEEL : null
}
//
// A held newt's body: from the hand's grip at (x, y) — `grip` of the way
// from its tail's tip to its bitten end — out to both its ends (the
// bitten end the way `turn` points), each piece turned from the one
// before by how the body bends there now
// (a wave running down it, a coil of the whole, a thrash) — the more the
// harder it struggles — and, the less it struggles, the more each half
// hangs straight down (but its bitten end, while it is `fed` to the jaws:
// pushed into the mouth, it runs on along the hand); how thick it shows
// at each point as it twists.
//
function writhe(spine, x, y, turn, struggle, share, grip, time, fed) {
  const step = LENGTH * share / (SPINE - 1)
  const mid = (SPINE - 1) * HALF
  const at = grip * (SPINE - 1)
  const first = Math.floor(at)
  const droop = HELD_DROOP * (1 - struggle)
  const thrash = Math.pow(Math.max(0, Math.sin(time * HELD_THRASH_HZ * TAU)), HELD_THRASH_SHARP)
  let way = turn
  let px = x
  let py = y
  for (let i = first + 1; i < SPINE; i++) {
    const d = i === first + 1 ? (i - at) * step : step
    way += bendAt(i, struggle, thrash, time) * d
    const toward = fed ? way : towardDown(way, droop * Math.min(1, (i - at) / mid))
    px += Math.cos(toward) * d
    py += Math.sin(toward) * d
    spine.xs[i] = px
    spine.ys[i] = py
  }
  way = turn + Math.PI
  px = x
  py = y
  for (let j = first; j >= 0; j--) {
    const d = j === first ? (at - j) * step : step
    way -= bendAt(j, struggle, thrash, time) * d
    const away = towardDown(way, droop * Math.min(1, (at - j) / mid))
    px += Math.cos(away) * d
    py += Math.sin(away) * d
    spine.xs[j] = px
    spine.ys[j] = py
  }
  for (let i = 0; i < SPINE; i++) {
    const roll = Math.max(0, Math.sin(time * HELD_TWIST_HZ * TAU + i / (SPINE - 1) * Math.PI))
    spine.girth[i] = 1 - HELD_TWIST * struggle * roll * roll
  }
}
//
// The jaws' work on a held newt's bitten end (see BITE_PINCH): its body
// pinched in at the teeth and pressed flat past them as they close; just
// bitten, its end drawn out toward the mouth in a thinning strand that
// snaps back.
//
function shapeBite(spine, share, jaws) {
  const step = LENGTH * share / (SPINE - 1)
  const last = SPINE - 1
  for (let i = 0; i < SPINE && jaws.squeeze > 0; i++) {
    const back = (last - i) * step
    const near = (back - jaws.deep) / BITE_PINCH_W
    const flat = back < jaws.deep ? BITE_FLAT * jaws.squeeze : 0
    spine.girth[i] *= (1 - BITE_PINCH * jaws.squeeze * Math.exp(-near * near)) * (1 - flat)
  }
  const pull = (1 - jaws.tear) / TEAR_SNAP
  if (jaws.tear <= 0 || pull >= 1 || jaws.gap <= 0) return
  const dx = spine.xs[last] - spine.xs[last - 1]
  const dy = spine.ys[last] - spine.ys[last - 1]
  const len = Math.hypot(dx, dy) || 1
  for (let n = 1; n <= TEAR_POINTS; n++) {
    const i = last - TEAR_POINTS + n
    const w = n / TEAR_POINTS
    spine.xs[i] += dx / len * jaws.gap * w * w
    spine.ys[i] += dy / len * jaws.gap * w * w
    spine.girth[i] *= 1 - (1 - TEAR_STRAND) * w * pull
  }
}
//
// The torn end of a bitten newt: its shreds laid anew when a bite has
// left less of it, then the dark blood round them and the raw flesh in
// their middle, over the cut.
//
function drawWound(k, spine, body, share) {
  const wound = spine.wound
  const last = SPINE - 1
  const px = spine.xs[last]
  const py = spine.ys[last]
  const dx = px - spine.xs[last - 1]
  const dy = py - spine.ys[last - 1]
  const len = Math.hypot(dx, dy) || 1
  const half = body.h * HELD_WOUND * HALF * spine.girth[last]
  wound.share === share || tearAnew(wound, share)
  tear(k, wound, px, py, dx / len, dy / len, half, WOUND_TOOTH, wound.rim)
  tear(k, wound, px, py, dx / len, dy / len, half * WOUND_CORE, WOUND_TOOTH * WOUND_CORE, wound.core)
}
function tearAnew(wound, share) {
  const rng = createSeededRandom(Math.round(share * WOUND_SEED))
  wound.share = share
  for (let n = 0; n < WOUND_TEETH; n++) {
    wound.teeth[n * 2] = (rng() - HALF) * WOUND_SKEW
    wound.teeth[n * 2 + 1] = WOUND_SHORT + (1 - WOUND_SHORT) * rng()
  }
}
//
// One layer of the wound: a band across the cut, from WOUND_BACK px
// inside the body, and the shreds standing out of it along the way the
// body runs (tx, ty) — each a triangle from two notches on the cut to its
// tip.
//
function tear(k, wound, px, py, tx, ty, half, tooth, color) {
  const nx = -ty
  const ny = tx
  const tips = WOUND_TEETH + 3
  wound.pts.length = 0
  wound.idx.length = 0
  pushPt(wound, px - tx * WOUND_BACK + nx * half, py - ty * WOUND_BACK + ny * half)
  pushPt(wound, px - tx * WOUND_BACK - nx * half, py - ty * WOUND_BACK - ny * half)
  for (let n = 0; n <= WOUND_TEETH; n++) {
    const across = half * (1 - 2 * n / WOUND_TEETH)
    pushPt(wound, px + nx * across, py + ny * across)
  }
  for (let n = 0; n < WOUND_TEETH; n++) {
    const across = half * (1 - 2 * (n + HALF + wound.teeth[n * 2]) / WOUND_TEETH)
    const out = tooth * wound.teeth[n * 2 + 1]
    pushPt(wound, px + tx * out + nx * across, py + ty * out + ny * across)
    wound.idx.push(n + 2, tips + n, n + 3)
  }
  wound.idx.push(0, 2, tips - 1, 0, tips - 1, 1)
  k.drawPolygon({ pts: wound.pts, indices: wound.idx, color })
}
function pushPt(wound, x, y) {
  const at = wound.pts.length
  wound.pool[at] ??= { x: 0, y: 0 }
  wound.pool[at].x = x
  wound.pool[at].y = y
  wound.pts.push(wound.pool[at])
}
//
// How the held body bends at its point i now (rad per px).
//
function bendAt(i, struggle, thrash, time) {
  const u = i / (SPINE - 1)
  const wave = HELD_WAVE * Math.sin(time * HELD_WAVE_HZ * TAU - u * HELD_WAVE_LONG * TAU)
  const coil = HELD_COIL * Math.sin(time * HELD_COIL_HZ * TAU)
  return struggle * (wave + coil + HELD_THRASH * thrash * Math.sin(u * TAU))
}
//
// A way turned toward straight down by `share` (the shorter way round).
//
function towardDown(angle, share) {
  const off = Math.atan2(Math.sin(DOWN - angle), Math.cos(DOWN - angle))
  return angle + off * Math.min(1, share)
}
//
// Its gills on its neck, lying back toward its tail along
// its spine there (the picture's plume runs to its left: mirrored when
// the tail lies to the right), fanned a little up off that line, waving
// slowly — on its back (`belly`), turned over with it: mirrored across
// that line.
//
function drawGills(inst, k, parts, belly = false) {
  const x = inst.xs[GILL_AT]
  const y = inst.ys[GILL_AT]
  const bx = inst.xs[GILL_AT - GILL_SPAN] - inst.xs[GILL_AT + GILL_SPAN]
  const by = inst.ys[GILL_AT - GILL_SPAN] - inst.ys[GILL_AT + GILL_SPAN]
  const folded = Math.hypot(bx, by) < 1
  const mirrored = folded ? inst.dir < 0 : bx > 0
  const back = folded ? 0 : Math.atan2(by, mirrored ? bx : -bx) * (mirrored ? 1 : -1)
  const axis = Math.atan2(by, bx)
  for (let i = 0; i < GILLS; i++) {
    const lift = GILL_TURN + i * GILL_FAN + Math.sin(inst.phase * GILL_HZ + i) * GILL_WAVE
    const angle = back + lift * (mirrored ? -1 : 1)
    EcoAtlas.drawPart(k, parts[`blindNewtGill${i}`], x, y, belly ? axis * 2 + Math.PI - angle : angle, belly !== mirrored)
  }
}
