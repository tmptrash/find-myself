import { getRGB } from '../../../utils/helper.js'
import * as Ring from '../../../utils/ring-draw.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Layout from '../utils/cave-layout.js'
import * as CaveLake from '../utils/cave-lake.js'
import * as Surface from '../utils/cave-surface.js'
import * as Swallow from '../utils/cave-swallow.js'
//
// The lurker: a plant like a snake (plant_left.png) rooted on the lake's
// bed right by the left bank. Out of a rosette of leaves grows a long soft
// neck of scales — a strip drawn along a curve from the rosette to the
// head, bending every way, swaying in the water and stretching as it
// reaches (its scales tiled along it and drawn out a little longer the
// longer it is) — and at its end, in a collar, two jaws hinged on opposite
// sides with an eye on a stalk between them (its pupil drawn here, looking
// at whatever the plant watches).
//
// It lies in wait under the water on the slope going down from the
// shore's shallows, its mouth open, its eye on whoever is nearest. Something on the
// bank coming near its edge (the hero, a runner or a grasshopper) and its head comes up
// toward the surface out over the slope (never behind
// it), the nearer that one comes to the edge the nearer; the hero
// on the bank's edge, an insect (a runner, a grasshopper) anywhere on it, it strikes at: its head bursts out of the water by
// the face (a splash), round the bank's top corner and onto the bank at
// it, jaws wide, snatching it right off the bank. The hero it swallows whole
// (cave-swallow.js): carried out over the water, tossed up, caught head
// first, gulped down, a lump going down its neck into its foot. An insect is
// chewed slowly, stuck in its jaws (drawn by the level between them), held
// up over the water, the top of its upper jaw then ground the hero
// can jump onto (a moving line along the jaw's own top edge, see
// topLine) — then the plant sinks back (taking anyone still on its head
// down into the water).
// A strike that misses snaps shut on nothing and sinks back — at an insect
// still on the bank it strikes again from where its head is (see
// MISS_TRIES), never chewing what it did not catch; a grasshopper that has
// sprung into the air it lets go. Neither its
// neck nor its head ever goes into the soil or behind the bank: the
// neck's line is evened into arcs (no kinks) and pushed out of the soil
// round the bank's corner, and out of the water it is drawn in front of
// the soil (isOut).
//
const SPRITE = 'cave0-lurker'
const GRAIN_SEED = 9620
const C = CAVE_CFG.lurker
//
// Size: world px per sheet px (plant_left.png); the atlas is baked
// BAKE_OVER times finer, its pieces ATLAS_GAP px apart.
//
const SCALE = 0.12
const BAKE_OVER = 2.5
const ATLAS_GAP = 4
//
// The pieces (Atlas): the jaws' hinges (their rounded back tips) and the
// the upper jaw's top edge the hero stands on (the top of its body —
// the longest opaque run down each column, not its spines — every
// STAND_STEP px from STAND_FROM to STAND_TO); the eye's
// ball (middle, radius) and its stalk's foot; the collar (the neck piece's
// top COLLAR_H rows) by its ring's middle, widening by COLLAR_GIVE of what the neck under it does, the neck's end NECK_INTO px
// behind it (well under the collar: no joint shows); the neck's scales: BAND columns of the neck piece, BAND_FROM
// down, BAND_LEN rows (whole rows of scales, so they tile), blended over
// BAND_BLEND rows into the rows over it so the tiles meet without a seam;
// the rosette by its foot (the middle of its bottom) and where the neck
// leaves it (deep inside the stub it was cut off at: the stub's cut never
// shows); a leaf of the rosette by its foot (where it was cut off), drawn
// LEAF.size times the plant's scale.
//
// Leaves grow out of the neck all along it (LEAF_COUNT of them, from
// LEAF_FROM to LEAF_TO of its length, to either side by turns, at
// LEAF_TILT rad off the neck's way, the cut foot behind the neck; smaller
// up it, down to LEAF_TIP_SIZE of the lowest one's size by the head): as
// the neck stretches they move apart up it and together again as it
// shortens; they flutter LEAF_FLUTTER rad with the neck's sway. The ones
// out of the water are drawn with the neck over it.
//
const JAW_TOP = { piece: 'lurkerJawTop', hinge: { x: 528, y: 240 } }
const JAW_LOW = { piece: 'lurkerJawLow', hinge: { x: 528, y: 14 } }
const LEAF_COUNT = 12
const LEAF_FROM = 0.05
const LEAF_TO = 0.86
const LEAF_TIP_SIZE = 0.55
const NECK_LEAVES = Array.from({ length: LEAF_COUNT }, (_, i) => {
  const u = i / (LEAF_COUNT - 1)
  return { at: LEAF_FROM + (LEAF_TO - LEAF_FROM) * u, side: i % 2 ? -1 : 1, size: 1 - (1 - LEAF_TIP_SIZE) * u }
})
const LEAF_TILT = 0.75
const LEAF_FLUTTER = 0.12
const STAND_FROM = 30
const STAND_TO = 510
const STAND_STEP = 6
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_OFFSET = 3
//
// The jaw's top is ground while it chews an insect over the water, and for
// SINK_CARRY s more as it starts sinking (straight down: it takes the hero
// standing on it down into the water).
//
const SINK_CARRY = 0.6
//
// The ground on its head runs on down the top of its neck as far as that is
// out of the water, and never less than NECK_WALK px of it (NECK_EDGE of
// the neck's half width out from its line). The neck is a stem's: thick at
// its foot in the rosette (NECK_FOOT of its scales' width) and narrowing all the way up to the head, the faster the nearer
// its foot (by the NECK_CURVE power of how far up it is still to go), to
// NECK_TOP of that width under the collar, by the jaws.
//
const NECK_WALK = 70
const NECK_EDGE = 0.8
const NECK_FOOT = 1.55
const NECK_TOP = 0.6
const NECK_CURVE = 1.6
const EYE = { piece: 'lurkerEye', ball: { x: 58, y: 60 }, r: 54, foot: { x: 61, y: 335 } }
const NECK_PIECE = 'lurkerNeck'
const COLLAR_H = 100
const COLLAR_RING = { x: 78, y: 40 }
const COLLAR_GIVE = 0.45
//
// The collar's hole (piece px: its middle and half sizes) is skinned over with a strip of the ring's own
// front (COLLAR_SKIN), its throat pressed shut: widened round the hero it gaped as a dark slit by the closed
// jaws and under him. He goes in behind the ring's front (`collarFront`: the collar from the hole's near edge down).
//
const COLLAR_HOLE = { x: 79.5, y: 26, rx: 49.5, ry: 12 }
const COLLAR_SKIN = { x: 32, y: 40, w: 96, h: 12 }
const NECK_INTO = 40
const BAND = { x: 16, w: 122 }
const BAND_FROM = 260
const BAND_LEN = 376
const BAND_BLEND = 40
const LEAF = { piece: 'lurkerLeaf', foot: { x: 14, y: 118 }, size: 1.7 }
const ROSETTE = { piece: 'lurkerBase', foot: { x: 359, y: 542 }, neck: { x: 386, y: 64 } }
//
// Its jaws (rad, each turned this far from the painted pose): shut, wide
// open striking; on the hero HOLD_OPEN open: he is held between them, GRIP
// sheet px out along them from the hinge, and as he goes down (GULP_OPEN the
// widest, GULP_MORE more as each gulp begins); an
// insect it chews slowly, CHEW_HZ times a second, with small bites,
// INSECT_OPEN open and INSECT_CHEW more, shaken HOLD_SHAKE rad, the insect shrinking to nothing and sinking INSECT_SINK px down
// into the lower jaw on the way, drawn behind the jaws); they
// open at OPEN_RATE and snap shut at SHUT_RATE per s. The
// eye's stalk sways EYE_SWAY rad at EYE_SWAY_HZ; its pupil (PUPIL_R of the
// ball's radius) sits up to PUPIL_SHIFT of it off the middle toward what
// it looks at.
//
const SHUT = -0.19
const WIDE = 0.55
const CHEW_HZ = 0.7
const HOLD_OPEN = 0.16
const GULP_OPEN = 0.5
const GULP_MORE = 0.12
const INSECT_OPEN = -0.03
const INSECT_CHEW = 0.05
const INSECT_SINK = 12
const HOLD_SHAKE = 0.12
const GRIP = 260
const OPEN_RATE = 6
const SHUT_RATE = 14
const EYE_SWAY = 0.15
const EYE_SWAY_HZ = 0.4
const PUPIL_R = 0.42
const PUPIL_SHIFT = 0.4
//
// Where it waits and strikes (world px, off Layout's bank): its rosette's
// foot BASE_DX px right of the bank's tip on the bed (the slope's
// foot), BASE_SINK px into it (its neck comes to the head from the right, never doubling back);
// its head at rest down on the bed, right over the rosette on as short a
// neck as it has (REST_NECK px of it showing), facing up at the bank's
// edge (REST_DIR), its mouth REST_OPEN open, its eye on the bank's edge
// (or on the prey coming near it);
// watching, just under the surface where the shallows fall off (WATCH, off the tip and the surface) facing WATCH_DIR; the neck
// bends round the bank's top corner through VIA (off the tip and the
// surface) while the head is over the bank; chewing, it leans over to the
// left, the head held at CHEW_AT off the tip and the surface, facing left:
// near enough to the bank for the hero to jump onto it.
//
const BASE_DX = 250
const BASE_SINK = 4
const REST_NECK = 14
const REST_DIR = { x: -0.55, y: -0.83 }
const REST_OPEN = 0.45
const BANK_LOOK_UP = 40
//
// With no prey on the bank it watches the fish swimming nearest it under
// the water within FISH_R px of its resting head: its eye on it; its head
// too only for a fish up over it (FISH_ABOVE px or more over its head)
// and no nearer than FISH_NEAR px — then turned at it, leaning FISH_LEAN
// px toward it. One close by it follows only with its pupil.
//
const FISH_R = 260
const FISH_NEAR = 90
const FISH_ABOVE = 40
const FISH_LEAN = 22
//
// A fish swimming within FISH_LUNGE_R px of its head (resting,
// FISH_LUNGE_REST..+RANGE s since its last lunge; none already within
// FISH_LUNGE_CLEAR px of its jaws' tips) it lunges at — and the
// fish sees it coming and darts off at once (ctx.onFishLunge): over
// FISH_LUNGE_WIND s it draws its head FISH_LUNGE_BACK px back, its jaws
// opening; then it shoots it up to FISH_LUNGE_REACH px toward where the
// fish is by then — its jaws' tips (JAW_LEN px out from its head) never
// nearer to any of the fish than FISH_LUNGE_CLEAR px: it never touches
// one — at FISH_LUNGE_SPEED px/s, its jaws flung wide, snaps them
// shut (ctx.onLungeSnap) and draws back (FISH_LUNGE_TIME s from the
// wind-up's end, the first FISH_LUNGE_OUT of it out).
//
const FISH_LUNGE_R = 140
const FISH_LUNGE_WIND = 0.2
const FISH_LUNGE_BACK = 8
const FISH_LUNGE_REACH = 60
const FISH_LUNGE_CLEAR = 20
const JAW_LEN = JAW_TOP.hinge.x * SCALE
const FISH_LUNGE_SPEED = 650
const FISH_LUNGE_TIME = 0.45
const FISH_LUNGE_OUT = 0.3
const FISH_LUNGE_REST = 2.5
const FISH_LUNGE_REST_RANGE = 3.5
//
// Resting or watching, its head turns only within the upper sector: its
// way never lower than UP_MOST_Y (a fish swimming round it below would
// spin it about).
//
const UP_MOST_Y = -0.25
const WATCH = { dx: 175, dy: 20 }
const WATCH_DIR = { x: -0.35, y: -0.94 }
const VIA = { dx: 130, dy: -62 }
const CHEW_AT = { dx: 122, dy: -56 }
const CHEW_DIR = { x: -1, y: 0.05 }
//
// The hero it carries (back round the bank's corner first) to SWALLOW_AT
// (off the tip and the surface), right over its foot, its jaws turned up
// (SWALLOW_DIR): gathering way by CARRY_PULL px/s a second, up to CARRY_SPEED
// px/s, and slowing down as fast; there he is swallowed. All of it on the
// same spring as when he lands on its head (SAG_K): it bends by CARRY_SAG px
// under his weight, ducks before the toss (KICK.dip px/s), is flung up with it
// (KICK.toss), pressed down by the catch (KICK.catch), a little by each gulp.
// The foot the lump has come into is up to FOOT_SWELL wider, and thins as he
// is digested (DIGEST_RATE a second); its eye, folded away while he is in the
// mouth, comes up again at EYE_RATE a second.
//
const SWALLOW_AT = { dx: 238, dy: -86 }
const SWALLOW_DIR = { x: -0.06, y: -1 }
const SWALLOW_UPRIGHT = 0.97
const CARRY_SPEED = 380
const CARRY_PULL = 1300
const CARRY_SAG = 9
const KICK = { dip: 190, toss: -330, catch: 260, gulp: 60 }
const FOOT_SWELL = 0.16
const DIGEST_RATE = 0.4
const EYE_RATE = 3
//
// The hero landing on its head (held over the water, chewing an insect)
// bends it down: a kick of SAG_KICK px/s down, a spring (SAG_K, damped
// SAG_DAMP) back toward SAG_HOLD px under its spot while he stands on it
// (else none); its nose dips SAG_TILT rad per px of that.
//
const SAG_KICK = 110
const SAG_K = 120
const SAG_DAMP = 10
const SAG_HOLD = 3
const SAG_TILT = 0.015
//
// Pouncing on an insect (and chewing it till its head is PLANTS_CLEAR px out
// past the bank's tip) its head is among the bank's plants: drawn behind
// them, as the insect is (amongPlants).
//
const PLANTS_CLEAR = 40
//
// Prey: the hero or an insect on the bank, from WATCH_REACH px short of the
// lip's tip out to EDGE_PAST px past it (wading in the shallows, his middle up to
// SHALLOW px under the surface), at most ABOVE px over it: the nearer the tip the higher it rises (eased); at the hero
// within STRIKE_REACH of the tip it strikes, at an insect anywhere there,
// always (resting, watching or still sinking back). A strike: to the watching spot over the slope, then straight up past the bank's top corner, head up, to
// VIA at OUT_SPEED px/s (OUT_DONE px off it is out) — never behind the
// bank —, then at the prey at LUNGE_SPEED (an insect it pounces on from
// over it, see pounce: its neck arching over like a question mark); it bites within BITE_R px,
// misses after STRIKE_TIME s or once the prey is out of the bank's reach.
// The hero fallen into the lake within WATER_HUNT px out from the bank's
// edge (off the pad plant, off its head) it goes for under the water, at
// LUNGE_SPEED, as he sinks. Chewing lasts CHEW_TIME s; sinking back it
// goes at SINK_SPEED (first SINK_DOWN px under the surface) and is home
// within HOME_R px.
// Watching, the head eases to its spot at WATCH_RATE per s (at most
// WATCH_SPEED px/s); it turns at TURN_RATE per s. Under the water (drawn
// behind the soil) neither its head nor its jaws go into the soil: its
// jaws (read at JAW_READ px out along its way, JAW_SIDES px either side
// across it) turn the least way off it
// (CLEAR_TURNS rad, tried in order), its head is pushed out of soil within
// SOIL_R px — so it never hides behind a bank, it goes round it.
//
const WATCH_REACH = 260
//
// It watches from up under the surface at most WATCH_MAX s on end (prey
// that stays short of its reach would hold it there): then it goes back
// down and waits WATCH_REST s (still striking at prey coming into reach).
//
const WATCH_MAX = 4
const WATCH_REST = 6
const WATER_HUNT = 480
const POUNCE_UP = 100
const ARC_BEND = { dx: 70, dy: -60 }
const RISE_TIME = 0.45
const HOVER_TIME = 0.3
const DART_SPEED = 1000
//
// A dart that has not reached the insect DART_MAX s in (it ran off along
// the bank) has missed — as has one the level finds it could not take
// (ctx.onSeize): while the insect is still on the bank within its reach it
// strikes again from where its head is, up to MISS_TRIES times; else it
// sinks back and waits.
//
const DART_MAX = 0.6
const MISS_TRIES = 2
//
// The dart stops with its open jaws on the ground under the insect, none
// of them in it: the head as low as it may go with every point of the
// jaws' outline (their top and bottom edges, every EDGE_STEP'th column of
// their pieces) over the soil under that point (found within GROUND_LOOK
// px over the insect and GROUND_REACH under it, every GROUND_STEP px) —
// and they snap shut there; higher, the insect between them, at one sitting on
// something over the ground.
//
const EDGE_STEP = 12
const GROUND_LOOK = 20
const GROUND_REACH = 80
const GROUND_STEP = 2
//
// Over an insect, its jaws turned down at it (from CREST_FROM to CREST_TO of
// straight down, eased in at CREST_RATE per s), its neck hooks over like a
// question mark: up out of the back of its jaws, over in an arc to the
// right through its crest (CREST.dx px right of and CREST.dy px over the
// collar) and down into the water — evened then only CREST_PASSES times
// (the full evening would straighten the hook).
//
const CREST = { dx: 24, dy: 44 }
const CREST_FROM = -0.2
const CREST_TO = 0.6
const CREST_RATE = 5
const CREST_PASSES = 4
const LEFT = { x: -1, y: 0 }
const EDGE_PAST = 150
const ABOVE = 160
const SHALLOW = 20
const STRIKE_REACH = 75
const OUT_SPEED = 420
const OUT_DONE = 10
const LUNGE_SPEED = 560
const BITE_R = 14
const STRIKE_TIME = 2.4
const CHEW_TIME = 14
const CHEW_SPEED = 220
const SINK_SPEED = 160
const SINK_DOWN = 40
//
// A sink that has not brought the head home within SINK_MAX_TIME s (held
// off it by the soil) ends anyway: it rests, its head easing home.
//
const SINK_MAX_TIME = 3
const HOME_R = 6
const WATCH_RATE = 3
const WATCH_SPEED = 90
const TURN_RATE = 8
const JAW_READ = [12, 30, 48]
const JAW_SIDES = [-12, 0, 12]
const CLEAR_TURNS = [0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.6, -1.6]
//
// The neck: a curve from where it leaves the rosette (straight up there)
// to the collar (along the head's way), its ends' pull CURVE_PULL of their
// distance (CURVE_MIN..CURVE_MAX px); sampled every STEP px. It sways
// across its length — a wave SWAY_LEN px long running up it at SWAY_HZ,
// SWAY px wide at its middle (less on a neck shorter than SWAY_FULL_LEN:
// a short one would kink), none at its ends (per state) — and its
// scales are drawn out by STRETCH_SHARE of how much longer than REST_LEN
// it is (up to STRETCH_MAX times). Its head never strays more than REACH
// px from where it leaves the rosette. Its line is evened SMOOTH_PASSES
// times (each point SMOOTH_PULL of the way to its neighbours' middle, the
// first and the last END_KEEP points kept so it leaves the rosette
// straight up and meets the collar along the head), and every point with
// soil within SOIL_R px is pushed SOIL_PUSH px away from it each pass (but
// the SOIL_FREE points at either end, which follow the root and the head;
// only points that set out with soil within SOIL_FAR px are looked at
// again each pass: most of the neck lies in open water).
// Its bend is drawn round the bank's corner (to VIA) by a share eased in
// over VIA_BLEND px, never all at once. The head never turns more than
// HEAD_BEND_MAX rad off the way the neck comes up to it (read over its
// last HEAD_BEND_READ points), so the neck never hooks round under it.
// It never jumps to a new shape: its line, NECK_N points from root to
// collar, eases toward the new one at NECK_EASE per s (and is evened
// again).
//
const CURVE_PULL = 0.45
const CURVE_MIN = 16
const CURVE_MAX = 110
const CURVE_SAMPLES = 24
const STEP = 5
const SWAY_LEN = 90
const SWAY_FULL_LEN = 120
const SWAY_HZ = 0.35
const SWAY = { rest: 5, watch: 3, strike: 0.5, chew: 2, sink: 3 }
const REST_LEN = 120
const STRETCH_SHARE = 0.3
const STRETCH_MAX = 1.4
const SMOOTH_PASSES = 24
const NECK_N = 60
const NECK_EASE = 9
const SMOOTH_PULL = 0.5
const END_KEEP = 2
const SOIL_R = 10
const SOIL_FAR = 22
const SOIL_FREE = 6
const HEAD_BEND_MAX = 0.9
const HEAD_BEND_READ = 8
const VIA_BLEND = 30
const UP = { x: 0, y: -1 }
const SOIL_PUSH = 2
const LINE_ROOM = 128
const SOIL_DIRS = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4) }))
const REACH = 480
//
// Splash where the head breaks the surface (as the fish's): rings growing
// from RING_R0 to RING_R1 over RING_TIME, RING_FLAT as high as wide; drops
// thrown up DROP_SPEED..+RANGE px/s, DROP_SPREAD wide, falling under
// DROP_GRAVITY. Going out is a big one, coming back in a smaller one. A
// head within NEAR_SURFACE px under the surface (or out) is feared by what
// lives on it.
//
const RING_R0 = 4
const RING_R1 = 30
const RING_TIME = 1
const RING_FLAT = 0.28
const RING_ALPHA = 0.6
const DROPS_OUT = 12
const DROPS_IN = 7
const DROP_SPEED = 110
const DROP_SPEED_RANGE = 120
const DROP_SPREAD = 0.9
const DROP_GRAVITY = 700
const DROP_R = 1.4
const DROP_ALPHA = 0.85
const LINE_W = 1
const SPLASH_OUT = 1
const SPLASH_IN = 0.7
const NEAR_SURFACE = 30
//
// Chewing an insect over the water, drops fall from its mouth, each from
// somewhere else along the lower jaw's underside (its body's bottom edge,
// read down every STAND_STEP'th column from DRIP_COL_FROM to DRIP_COL_TO
// of its piece) every DRIP_EVERY..+RANGE s, DRIP_R px round. Each first
// hangs from the jaw, drawn out over DRIP_HANG s to DRIP_HANG_LEN px long
// (thin, DRIP_THIN as wide at first), then lets go and falls, a drop
// drawn out by its speed (DRIP_FALL_STRETCH per px/s, at most
// DRIP_FALL_MAX times as long as round); where it meets the water a
// DRIP_RING-strong ring and a soft plop (ctx.onDrip).
//
const DRIP_EVERY = 0.35
const DRIP_EVERY_RANGE = 0.6
const DRIP_COL_FROM = 90
const DRIP_COL_TO = 470
const DRIP_R = 1.3
const DRIP_HANG = 0.5
const DRIP_HANG_LEN = 5
const DRIP_THIN = 0.55
const DRIP_FALL_STRETCH = 0.004
const DRIP_FALL_MAX = 1.8
const DRIP_RING = 0.25
const OVER_PAD = 3
const STATE = { REST: 'rest', WATCH: 'watch', STRIKE: 'strike', CHEW: 'chew', SINK: 'sink' }
const PREY = { HERO: 'hero', RUNNER: 'runner', HOPPER: 'hopper' }
const HALF = 0.5
const DEG = 180 / Math.PI
const FULL_TURN = Math.PI * 2
const TINY = 1e-6
const BYTE_MAX = 255
const HEX_RADIX = 16
const atlasFor = new WeakMap()
let atlas = null
let jawTop = null
let jawUnder = null
let jawEdges = null
let lineX = new Float64Array(LINE_ROOM)
let lineY = new Float64Array(LINE_ROOM)
let lineNear = new Uint8Array(LINE_ROOM)

/**
 * Creates the lurker by the lake's left bank.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.lake - Lake instance (cave-lake.js)
 * @returns {Object} Lurker instance
 */
export function create(cfg) {
  const { k, lake } = cfg
  bake(k)
  const tip = Layout.BANK_TIP_X
  const surface = Layout.LAKE_SURFACE_Y
  const baseX = tip + BASE_DX
  const base = { x: baseX, y: CaveLake.bedTopAt(lake, baseX) + BASE_SINK }
  const root = { x: base.x + (ROSETTE.neck.x - ROSETTE.foot.x) * SCALE, y: base.y + (ROSETTE.neck.y - ROSETTE.foot.y) * SCALE }
  const restReach = REST_NECK + NECK_INTO * SCALE
  const rest = { x: root.x + REST_DIR.x * restReach, y: root.y + REST_DIR.y * restReach }
  const inst = {
    k,
    lake,
    base,
    root,
    rest,
    bankEdge: { x: tip, y: CaveLake.surfaceAt(lake, tip) - BANK_LOOK_UP },
    swallow: null,
    carrySpeed: 0,
    sagShown: 0,
    eyeUp: 1,
    foot: 0,
    watch: { x: tip + WATCH.dx, y: surface + WATCH.dy },
    via: { x: tip + VIA.dx, y: surface + VIA.dy },
    chewAt: { x: tip + CHEW_AT.dx, y: surface + CHEW_AT.dy },
    swallowAt: { x: tip + SWALLOW_AT.dx, y: surface + SWALLOW_AT.dy },
    head: { x: rest.x, y: rest.y },
    dir: { x: REST_DIR.x, y: REST_DIR.y },
    state: STATE.REST,
    stateT: 0,
    out: false,
    pounceFrom: null,
    misses: 0,
    prey: null,
    look: null,
    jaw: SHUT,
    sway: 0,
    swayAmp: SWAY.rest,
    wasUnder: true,
    rings: [],
    drops: [],
    drips: [],
    dripIn: 0,
    top: [],
    topSpan: null,
    topLine: null,
    curve: [],
    crestCurve: [],
    line: [],
    target: [],
    crestTarget: [],
    crest: 0,
    sag: 0,
    sagV: 0,
    watchT: 0,
    calmFor: 0,
    lungeT: 0,
    lungeIn: FISH_LUNGE_REST,
    lungeTo: { x: 0, y: 0 },
    lungeWay: { x: 0, y: 0 },
    lungeFish: null,
    lungeSnap: false,
    fishSeen: null,
    ridden: false,
    leafAt: { x: 0, y: 0 },
    neck: [],
    spine: [],
    color: getRGB(k, C.tint),
    pupilRgb: getRGB(k, C.pupil),
    splashRgb: getRGB(k, C.splash),
    v: k.vec2(0, 0),
    pool: [],
    uvPool: []
  }
  inst.topLine = { moving: true, id: 'lurkerJaws', span: () => inst.topSpan, at: x => topAt(inst, x) }
  layNeck(inst, Infinity)
  return inst
}

/**
 * Runs it on: watching the bank, striking, chewing, sinking back; its
 * neck along its head; its splashes; its head as ground while it is out.
 * @param {Object} inst - Lurker instance
 * @param {Object} ctx
 * @param {{x: number, y: number}|null} ctx.hero - The hero's centre (null: none to hunt)
 * @param {{x: number, y: number}|null} ctx.sinking - The hero sinking in the lake (null: none)
 * @param {Array<Object>} ctx.runners - The runners (cave-runner.js)
 * @param {(runner: Object) => boolean} ctx.runnerAbout - Whether a runner is about
 * @param {Array<Object>} ctx.hoppers - The grasshoppers (cave-hopper.js)
 * @param {(hopper: Object) => boolean} ctx.hopperAbout - Whether a grasshopper is there to be caught (not in the air)
 * @param {(prey: {kind: string, runner?: Object, hopper?: Object}) => boolean} ctx.onSeize - It caught something: whether it could be taken (false: a miss)
 * @param {(prey: {kind: string, runner?: Object, hopper?: Object}, at: {x: number, y: number}) => void} ctx.onSwallow - It has eaten it
 * @param {(x: number, strength: number) => void} ctx.onSplash - Its head broke the surface
 * @param {(at: {x: number, y: number}, event: string) => void} [ctx.onGulp] - Swallowing the hero, something is heard (Swallow.EVENT)
 * @param {(x: number) => void} ctx.onDrip - A drop from its mouth fell into the water
 * @param {Array<Object>} ctx.school - The lake's fish
 * @param {(fish: Object) => {x: number, y: number}|null} ctx.fishHead - A fish's head while it swims in the water
 * @param {(fish: Object, p: {x: number, y: number}) => number} ctx.fishGap - How near any of a fish's body comes to a point
 * @param {(fish: Object, from: {x: number, y: number}) => void} ctx.onFishLunge - It is about to lunge at a fish from its head
 * @param {(at: {x: number, y: number}) => void} ctx.onLungeSnap - Its jaws snapped shut at the end of a lunge
 * @param {number} [dt] - Seconds to run it on by (the frame's own when left out)
 */
export function onUpdate(inst, ctx, dt = inst.k.dt()) {
  if (dt <= 0) return
  inst.stateT += dt
  inst.sway += SWAY_HZ * FULL_TURN * dt
  updateSplash(inst, dt)
  updateDrips(inst, ctx, dt)
  updateSag(inst, dt)
  updateSwallowed(inst, dt)
  const near = nearestPrey(ctx)
  decide(inst, ctx, near, dt)
  inst.swayAmp += (SWAY[inst.state] - inst.swayAmp) * Math.min(1, dt * 2)
  keepOutOfSoil(inst, dt)
  ;(inst.state === STATE.REST || inst.state === STATE.WATCH) && keepUp(inst.dir)
  limitHeadBend(inst)
  crossSurface(inst, ctx)
  updateCrest(inst, dt)
  layNeck(inst, dt)
  placeTop(inst)
}

/**
 * The top of its upper jaw as a moving line to stand on (Ground's: there
 * only while it chews an insect over the water, and as it starts sinking).
 * @param {Object} inst - Lurker instance
 * @returns {Object} Ground moving line
 */
export function topLine(inst) {
  return inst.topLine
}

/**
 * Whether the hero stands on its head now (he bends it down as he lands).
 * @param {Object} inst - Lurker instance
 * @param {boolean} riding - He stands on it
 */
export function bear(inst, riding) {
  riding && !inst.ridden && (inst.sagV += SAG_KICK)
  inst.ridden = riding
}

/**
 * Whether its head is among the bank's plants (pouncing on an insect there,
 * or chewing it still over the bank): it is drawn behind them then.
 * @param {Object} inst - Lurker instance
 * @returns {boolean}
 */
export function amongPlants(inst) {
  if (!isInsect(inst.prey)) return false
  return inst.state === STATE.STRIKE || (inst.state === STATE.CHEW && inst.head.x < Layout.BANK_TIP_X + PLANTS_CLEAR)
}

/**
 * Whether its head is out of the water (it is drawn in front of the
 * banks' soil then: it never goes behind a bank).
 * @param {Object} inst - Lurker instance
 * @returns {boolean}
 */
export function isOut(inst) {
  return inst.head.y < Layout.LAKE_SURFACE_Y
}

/**
 * Its head, wherever it is (for the fish to fear: the same point all
 * along).
 * @param {Object} inst - Lurker instance
 * @returns {{x: number, y: number}}
 */
export function headOf(inst) {
  return inst.head
}

/**
 * Where the hero is while it swallows him (for the camera to go with him).
 * @param {Object} inst - Lurker instance
 * @returns {{x: number, y: number}|null} Its head; null when it swallows nobody
 */
export function eatingAt(inst) {
  return inst.swallow ? inst.head : null
}

/**
 * Its head while it is near the surface or out of the water (for what
 * lives on the surface to fear), else null.
 * @param {Object} inst - Lurker instance
 * @returns {{x: number, y: number}|null}
 */
export function surfacePoint(inst) {
  return inst.head.y < Layout.LAKE_SURFACE_Y + NEAR_SURFACE ? inst.head : null
}

/**
 * Draws its rosette on the bed (always behind the soil: its foot is sunk
 * in the bed).
 * @param {Object} inst - Lurker instance
 * @param {{left: number, right: number, top: number, bottom: number}} view - World rect in view
 */
export function onDrawRosette(inst, view) {
  const parts = atlasFor.get(inst.k)
  parts && inView(inst, view) && drawPart(inst, parts.rosette, inst.base, 0, false, 1 + FOOT_SWELL * inst.foot)
}

/**
 * Draws the plant over its rosette: its neck, the collar, the jaws with the
 * eye — or what it has caught — between them. Under the water's
 * see-through paint all of the neck and, while its head is under the water,
 * the head (`over` false); over the water (`over` true, once its head is
 * out) the head and only the neck from where it comes OVER_PAD px out of
 * the water (the water's line stays in front of the neck).
 * @param {Object} inst - Lurker instance
 * @param {{left: number, right: number, top: number, bottom: number}} view - World rect in view
 * @param {(prey: {kind: string, runner?: Object, hopper?: Object}, at: {x: number, y: number}, angle: number, size: number) => void} drawHeld - Draws what is stuck in its jaws (its middle, its turn in degrees, its size: an insect shrinks to nothing as it is chewed; the hero: how wide he is, pressed in the throat)
 * @param {boolean} [over=false] - The part over the water
 */
export function onDraw(inst, view, drawHeld, over = false) {
  const parts = atlasFor.get(inst.k)
  if (!parts || !inView(inst, view)) return
  const from = over ? outOfWater(inst) : 0
  drawLeaves(inst, parts, from)
  drawNeck(inst, parts, from)
  ;(over || !isOut(inst)) && drawHead(inst, parts, drawHeld, from)
}
//
// The first point of the neck from which on it is all out of the water
// (OVER_PAD px over the surface).
//
function outOfWater(inst) {
  const spine = inst.spine
  for (let i = spine.length - 1; i >= 0; i--) {
    if (spine[i].y > CaveLake.surfaceAt(inst.lake, spine[i].x) - OVER_PAD) return i + 1
  }
  return 0
}
function inView(inst, view) {
  return inst.base.x > view.left - REACH && inst.base.x < view.right + REACH && inst.base.y > view.top - REACH * 2 && inst.base.y - REACH < view.bottom
}

/**
 * Draws its splashes over the water: the rings and the drops.
 * @param {Object} inst - Lurker instance
 */
export function onDrawSplash(inst) {
  const k = inst.k
  inst.rings.forEach(ring => {
    const share = ring.t / RING_TIME
    const r = (RING_R0 + (RING_R1 - RING_R0) * share) * ring.strength
    Ring.ring(k, ring.x, CaveLake.surfaceAt(inst.lake, ring.x), r, r * RING_FLAT, LINE_W, inst.splashRgb, RING_ALPHA * (1 - share))
  })
  inst.drops.forEach(drop => Ring.disc(k, drop.x, drop.y, DROP_R, DROP_R, inst.splashRgb, DROP_ALPHA))
  inst.drips.forEach(d => drawDrip(inst, d))
}
//
// A drop from its mouth: hanging from the jaw, drawn out (its top on the
// jaw), or falling, drawn out by its speed.
//
function drawDrip(inst, d) {
  const hang = d.hang ? Math.min(1, d.t / DRIP_HANG) : 1
  const rx = DRIP_R * (d.hang ? DRIP_THIN + (1 - DRIP_THIN) * hang : 1)
  const ry = d.hang ? DRIP_R + d.len * HALF : DRIP_R * Math.min(DRIP_FALL_MAX, 1 + d.vy * DRIP_FALL_STRETCH)
  const y = d.hang ? d.y + d.len * HALF : d.y
  Ring.disc(inst.k, d.x, y, rx, ry, inst.splashRgb, DROP_ALPHA)
}
//
// The state machine: resting (or watching the bank's edge), striking,
// chewing, sinking back. The hero on the bank's edge comes before an insect
// it strikes at (it leaves that one for him); while it chews an insect it
// hunts nothing on the bank (its head is then a step over the water for
// him) — but the hero fallen into the water near it it goes for at once,
// swallowing the insect.
//
function decide(inst, ctx, near, dt) {
  const hero = near?.kind === PREY.HERO && near.strike ? near : null
  inst.lungeT = Math.max(0, inst.lungeT - dt)
  if (inst.state === STATE.STRIKE) {
    hero && (inst.prey = hero)
    strike(inst, ctx, dt)
    return
  }
  const sinking = sinkingHero(ctx)
  if (inst.state === STATE.CHEW && sinking && !holdsHero(inst)) {
    ctx.onSwallow(inst.prey, eyeAt(inst))
    startStrike(inst, sinking)
    return
  }
  if (inst.state === STATE.CHEW) {
    chew(inst, ctx, dt)
    return
  }
  if (near?.strike) {
    startStrike(inst, near)
    return
  }
  if (sinking) {
    startStrike(inst, sinking)
    return
  }
  if (inst.state === STATE.SINK) {
    sink(inst, dt)
    return
  }
  if (inst.lungeT > 0) {
    lunge(inst, ctx, dt)
    return
  }
  inst.lungeIn = Math.max(0, inst.lungeIn - dt)
  inst.calmFor = Math.max(0, inst.calmFor - dt)
  const share = near && inst.calmFor <= 0 ? near.share : 0
  inst.watchT = share > 0 ? inst.watchT + dt : 0
  inst.watchT > WATCH_MAX && (inst.calmFor = WATCH_REST)
  const fish = near ? null : fishNear(inst, ctx)
  if (fish && inst.lungeIn <= 0 && startLunge(inst, ctx, fish)) return
  inst.look = near ?? fish ?? inst.bankEdge
  inst.state = share > 0 ? STATE.WATCH : STATE.REST
  const turn = fish && Math.hypot(fish.x - inst.rest.x, fish.y - inst.rest.y) > FISH_NEAR && fish.y < inst.rest.y - FISH_ABOVE
  turn ? watchFish(inst, fish, dt) : ease(inst, lerpPoint(inst.rest, inst.watch, share), lerpDir(REST_DIR, WATCH_DIR, share), dt)
  inst.jaw += (SHUT + REST_OPEN - inst.jaw) * Math.min(1, OPEN_RATE * dt)
}
//
// A way turned up into the upper sector if it points lower (its side
// kept).
//
function keepUp(dir) {
  if (dir.y <= UP_MOST_Y) return
  dir.y = UP_MOST_Y
  dir.x = (Math.sign(dir.x) || -1) * Math.sqrt(1 - UP_MOST_Y * UP_MOST_Y)
}
//
// The head of the fish swimming nearest its resting head within FISH_R
// px, or null (that fish kept as fishSeen).
//
function fishNear(inst, ctx) {
  let best = null
  let bestD = FISH_R
  inst.fishSeen = null
  ctx.school.forEach(fish => {
    const head = ctx.fishHead(fish)
    if (!head || head.y < Layout.LAKE_SURFACE_Y) return
    const d = Math.hypot(head.x - inst.rest.x, head.y - inst.rest.y)
    if (d >= bestD) return
    bestD = d
    best = head
    inst.fishSeen = fish
  })
  return best
}
//
// Lunges at the fish seen if its head is within FISH_LUNGE_R px of its own
// and all of it clear of its jaws' tips (true: lunging): the fish told at
// once, its head drawn back for the wind-up.
//
function startLunge(inst, ctx, head) {
  const d = Math.hypot(head.x - inst.head.x, head.y - inst.head.y)
  if (d > FISH_LUNGE_R || ctx.fishGap(inst.fishSeen, inst.head) - JAW_LEN < FISH_LUNGE_CLEAR) return false
  wayTo(inst, head)
  inst.lungeT = FISH_LUNGE_WIND + FISH_LUNGE_TIME
  inst.lungeIn = FISH_LUNGE_REST + Math.random() * FISH_LUNGE_REST_RANGE
  inst.lungeTo.x = inst.head.x - inst.lungeWay.x * FISH_LUNGE_BACK
  inst.lungeTo.y = inst.head.y - inst.lungeWay.y * FISH_LUNGE_BACK
  inst.lungeFish = inst.fishSeen
  inst.look = head
  inst.state = STATE.REST
  ctx.onFishLunge(inst.lungeFish, inst.head)
  return true
}
//
// A lunge on: the wind-up (head back, jaws opening); out at where the fish
// is now (aimLunge), jaws flung wide; then the snap, its jaws shut and its
// head back toward its rest.
//
function lunge(inst, ctx, dt) {
  if (inst.lungeT > FISH_LUNGE_TIME) {
    moveTo(inst, inst.lungeTo, FISH_LUNGE_BACK / FISH_LUNGE_WIND, dt)
    turnTo(inst, inst.lungeWay.x, inst.lungeWay.y, dt)
    inst.jaw += (WIDE - inst.jaw) * Math.min(1, OPEN_RATE * dt)
    return
  }
  inst.lungeFish && aimLunge(inst, ctx)
  if (inst.lungeT > FISH_LUNGE_TIME * (1 - FISH_LUNGE_OUT)) {
    moveTo(inst, inst.lungeTo, FISH_LUNGE_SPEED, dt)
    turnTo(inst, inst.lungeWay.x, inst.lungeWay.y, dt)
    inst.jaw += (WIDE - inst.jaw) * Math.min(1, SHUT_RATE * dt)
    return
  }
  inst.lungeSnap && ctx.onLungeSnap(inst.head)
  inst.lungeSnap = false
  ease(inst, inst.rest, REST_DIR, dt)
  inst.jaw += (SHUT - inst.jaw) * Math.min(1, SHUT_RATE * dt)
}
//
// Where the lunge goes, the wind-up over: toward the fish's head where it
// has darted to by now (on the same way if it is out of the water), its
// jaws' tips stopping FISH_LUNGE_CLEAR px short of the nearest of it.
//
function aimLunge(inst, ctx) {
  const fish = inst.lungeFish
  const head = ctx.fishHead(fish)
  inst.lungeFish = null
  inst.lungeSnap = true
  head && wayTo(inst, head)
  const reach = Math.max(0, Math.min(FISH_LUNGE_REACH, ctx.fishGap(fish, inst.head) - JAW_LEN - FISH_LUNGE_CLEAR))
  inst.lungeTo.x = inst.head.x + inst.lungeWay.x * reach
  inst.lungeTo.y = inst.head.y + inst.lungeWay.y * reach
}
//
// The lunge's way from its head toward a point, kept within its upper
// sector.
//
function wayTo(inst, p) {
  const way = inst.lungeWay
  const d = Math.hypot(p.x - inst.head.x, p.y - inst.head.y) || 1
  way.x = (p.x - inst.head.x) / d
  way.y = (p.y - inst.head.y) / d
  keepUp(way)
}
//
// Watching a fish: the head leaning a little toward it off its rest, turned
// at it.
//
function watchFish(inst, fish, dt) {
  const dx = fish.x - inst.rest.x
  const dy = fish.y - inst.rest.y
  const d = Math.hypot(dx, dy) || 1
  const at = { x: inst.rest.x + dx / d * FISH_LEAN, y: inst.rest.y + dy / d * FISH_LEAN }
  const way = { x: fish.x - inst.head.x, y: fish.y - inst.head.y }
  const l = Math.hypot(way.x, way.y) || 1
  way.x /= l
  way.y /= l
  keepUp(way)
  ease(inst, at, way, dt)
}
//
// The prey on the bank nearest the lip's tip within reach (with how near:
// 0 at WATCH_REACH, 1 within STRIKE_REACH; and whether it strikes at it),
// or null — the hero first whenever he is at the edge, then any it strikes
// at before one it only watches.
//
function nearestPrey(ctx) {
  const hero = preyOn(PREY.HERO, ctx.hero, null)
  if (hero?.strike) return hero
  const all = [hero]
  ctx.runners.forEach(runner => ctx.runnerAbout(runner) && all.push(preyOn(PREY.RUNNER, runner.pos, runner)))
  ctx.hoppers.forEach(hopper => onBank(hopper) && ctx.hopperAbout(hopper) && all.push(preyOn(PREY.HOPPER, hopper, hopper)))
  return all.reduce((best, c) => (c && (!best || Number(c.strike) > Number(best.strike) || (c.strike === best.strike && c.share > best.share)) ? c : best), null)
}
//
// A point as prey if it is on the bank within reach of the lip's tip: the
// hero it strikes at at its edge (STRIKE_REACH), an insect anywhere there
// (WATCH_REACH: it pounces on one from over it, its neck reaches so far —
// watched from under the water, one out on the bank was let be).
//
function preyOn(kind, p, insect) {
  if (!p || !onBank(p)) return null
  const share = Math.max(0, Math.min(1, (p.x - (Layout.BANK_TIP_X - WATCH_REACH)) / (WATCH_REACH - STRIKE_REACH)))
  return { kind, x: p.x, y: p.y, [kind]: insect, share, strike: Boolean(insect) || p.x >= Layout.BANK_TIP_X - STRIKE_REACH }
}
function isInsect(prey) {
  return prey?.kind === PREY.RUNNER || prey?.kind === PREY.HOPPER
}
function onBank(p) {
  return p.x > Layout.BANK_TIP_X - WATCH_REACH && p.x < Layout.BANK_TIP_X + EDGE_PAST && p.y < Layout.LAKE_SURFACE_Y + SHALLOW && p.y > Layout.LAKE_SURFACE_Y - ABOVE
}
//
// The strike begins: out of the water first, jaws opening.
//
function startStrike(inst, prey) {
  inst.state = STATE.STRIKE
  inst.stateT = 0
  inst.out = false
  inst.pounceFrom = null
  inst.prey = prey
  inst.misses = 0
}
//
// Striking: out past the lip's tip, then at the prey (followed as it
// moves); a bite within BITE_R px; a miss once it took too long or the
// prey got away.
//
function strike(inst, ctx, dt) {
  const prey = livePrey(inst.prey, ctx)
  inst.look = prey
  inst.jaw += Math.min(OPEN_RATE * dt, WIDE - inst.jaw)
  if (!prey || inst.stateT > STRIKE_TIME) {
    startSink(inst)
    return
  }
  const head = inst.head
  if (isInsect(prey)) {
    pounce(inst, ctx, prey, dt)
    return
  }
  if (!inst.out && !prey.water) {
    inst.out = Math.hypot(head.x - inst.via.x, head.y - inst.via.y) < OUT_DONE
    moveTo(inst, outTarget(inst), OUT_SPEED, dt)
    turnTo(inst, 0, -1, dt)
    return
  }
  moveTo(inst, prey, LUNGE_SPEED, dt)
  turnTo(inst, prey.x - head.x, prey.y - head.y, dt)
  Math.hypot(prey.x - head.x, prey.y - head.y) <= BITE_R && seize(inst, ctx, prey)
}
function seize(inst, ctx, prey) {
  if (!ctx.onSeize(prey)) {
    missed(inst, ctx)
    return
  }
  inst.state = STATE.CHEW
  inst.stateT = 0
  inst.prey = prey
  if (prey.kind !== PREY.HERO) return
  inst.swallow = Swallow.create(inst.head)
  inst.carrySpeed = 0
  inst.sagShown = 0
}
//
// A bite on nothing (see MISS_TRIES): at an insect still on the bank, again
// from where its head is — else back down.
//
function missed(inst, ctx) {
  inst.misses++
  const again = isInsect(inst.prey) && inst.misses <= MISS_TRIES && livePrey(inst.prey, ctx)
  if (!again) {
    startSink(inst)
    return
  }
  inst.stateT = 0
  inst.pounceFrom = null
}
//
// At an insect, from over it: the head swept up in an arc (out of the water
// right of the bank's face, through ARC_BEND, curving over to POUNCE_UP px
// over the insect) in RISE_TIME s, its jaws turning from up to straight
// down at it on the way; held there HOVER_TIME s; then a dart straight
// down onto it at DART_SPEED.
//
function pounce(inst, ctx, prey, dt) {
  const head = inst.head
  inst.pounceFrom ??= { x: head.x, y: head.y }
  const to = { x: prey.x, y: prey.y - POUNCE_UP }
  const t = inst.stateT
  if (t < RISE_TIME) {
    const u = t / RISE_TIME
    const e = u * (2 - u)
    const bend = { x: Math.max(prey.x, Layout.BANK_TIP_X) + ARC_BEND.dx, y: Layout.LAKE_SURFACE_Y + ARC_BEND.dy }
    const a = inst.pounceFrom
    head.x = (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * bend.x + e * e * to.x
    head.y = (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * bend.y + e * e * to.y
    const turn = Math.PI * e
    setDir(inst, Math.sin(turn) * Math.sign(prey.x - bend.x || -1), -Math.cos(turn))
    return
  }
  if (t < RISE_TIME + HOVER_TIME) {
    head.x = to.x
    head.y = to.y
    setDir(inst, prey.x - head.x, prey.y - head.y)
    return
  }
  const bite = { x: prey.x, y: biteY(inst, prey) }
  moveTo(inst, bite, DART_SPEED, dt)
  setDir(inst, prey.x - head.x, prey.y - head.y)
  if (Math.hypot(bite.x - head.x, bite.y - head.y) <= BITE_R) seize(inst, ctx, prey)
  else t > RISE_TIME + HOVER_TIME + DART_MAX && missed(inst, ctx)
}
//
// The lowest its head may come down over the insect, its jaws as they are
// now (open, turned down at it): every point of their outline over the
// soil under it, and the insect no deeper in them than they hold it (one on a
// plant sits high over the soil).
//
function biteY(inst, prey) {
  const head = inst.head
  let best = prey.y - GRIP * SCALE
  const p = { x: 0, y: 0 }
  jawEdgeProfile().forEach(e => {
    jawPoint(inst, e.upper ? JAW_TOP : JAW_LOW, e, e.upper, p)
    const dx = p.x - head.x
    const ground = groundUnder(prey.x + dx, prey.y)
    ground !== null && (best = Math.min(best, ground - (p.y - head.y)))
  })
  return best
}
//
// The soil's top under x from about y down (null if none is near).
//
function groundUnder(x, y) {
  for (let gy = y - GROUND_LOOK; gy < y + GROUND_REACH; gy += GROUND_STEP) {
    if (Surface.isSoil(x, gy)) return gy
  }
  return null
}
//
// The head's way set at once (no easing): a pounce's sweep.
//
function setDir(inst, x, y) {
  const l = Math.hypot(x, y)
  if (l < TINY) return
  inst.dir.x = x / l
  inst.dir.y = y / l
}
//
// The hero sinking in the lake within its reach out from the bank's edge
// (WATER_HUNT px), as prey it catches under the water (null: none).
//
function sinkingHero(ctx) {
  const p = ctx.sinking
  if (!p || p.x < Layout.BANK_TIP_X || p.x > Layout.BANK_TIP_X + WATER_HUNT) return null
  return { kind: PREY.HERO, water: true, x: p.x, y: p.y }
}
//
// Where the head heads coming out: from in under the bank first to the
// watching spot out by its face, then straight up past the bank's corner.
//
function outTarget(inst) {
  const head = inst.head
  return head.x < inst.watch.x - OUT_DONE && head.y > Layout.LAKE_SURFACE_Y ? inst.watch : inst.via
}
//
// Where the prey it strikes at is now (the hero gone, or off the bank's
// reach, or an insect no longer about: null).
//
function livePrey(prey, ctx) {
  if (!prey) return null
  if (prey.water) return sinkingHero(ctx)
  const p = placeOf(prey, ctx)
  if (!p || p.x < Layout.BANK_TIP_X - WATCH_REACH || p.y > Layout.LAKE_SURFACE_Y + SHALLOW) return null
  return { ...prey, x: p.x, y: p.y }
}
function placeOf(prey, ctx) {
  if (prey.kind === PREY.HERO) return ctx.hero
  if (prey.kind === PREY.HOPPER) return ctx.hopperAbout(prey.hopper) ? prey.hopper : null
  return ctx.runnerAbout(prey.runner) ? prey.runner.pos : null
}
//
// Chewing an insect slowly up over the water, the head held at its spot facing
// left, till it swallows it and sinks; the hero is swallowed whole.
//
function chew(inst, ctx, dt) {
  inst.look = null
  if (holdsHero(inst)) {
    swallow(inst, ctx, dt)
    return
  }
  hold(inst, dt)
  inst.jaw = SHUT + INSECT_OPEN + INSECT_CHEW * (HALF - HALF * Math.cos(inst.stateT * CHEW_HZ * FULL_TURN))
  if (inst.stateT < CHEW_TIME) return
  ctx.onSwallow(inst.prey, eyeAt(inst))
  startSink(inst)
}
//
// An insect held up over the water at the chewing spot, facing left.
//
function hold(inst, dt) {
  moveTo(inst, { x: inst.chewAt.x, y: inst.chewAt.y + inst.sag }, CHEW_SPEED, dt)
  turnTo(inst, CHEW_DIR.x, CHEW_DIR.y + inst.sag * SAG_TILT, dt)
  inst.dripIn -= dt
  if (inst.dripIn > 0) return
  inst.dripIn = DRIP_EVERY + Math.random() * DRIP_EVERY_RANGE
  const under = jawUnderProfile()
  inst.drips.push({ from: under[Math.floor(Math.random() * under.length)], hang: true, t: 0, len: 0, x: 0, y: 0, vy: 0 })
}
//
// The hero swallowed: carried to its spot, then all that Swallow makes of
// him, the head answering on its spring to each of it.
//
function swallow(inst, ctx, dt) {
  const { head, dir } = inst
  const isThere = carryHero(inst, dt)
  const event = Swallow.onUpdate(inst.swallow, { hinge: head, way: dir, grip: GRIP * SCALE, isReady: isThere && -dir.y > SWALLOW_UPRIGHT, neck: inst.len }, dt)
  inst.sagV += KICK[event] ?? 0
  inst.jaw += (swallowJaw(inst.swallow) - inst.jaw) * Math.min(1, SHUT_RATE * dt)
  event && ctx.onGulp?.(head, event)
  event === Swallow.EVENT.IN && ctx.onSwallow(inst.prey, head)
  event === Swallow.EVENT.DONE && startSink(inst)
}
//
// The head on its way to where it swallows, or held there (true), bent by
// its spring.
//
function carryHero(inst, dt) {
  const { head, via, swallowAt } = inst
  head.y -= inst.sagShown
  const isRound = head.y < Layout.LAKE_SURFACE_Y && head.x < via.x - OUT_DONE
  const far = Math.hypot(swallowAt.x - head.x, swallowAt.y - head.y)
  inst.carrySpeed = Math.min(CARRY_SPEED, inst.carrySpeed + CARRY_PULL * dt, Math.sqrt(2 * CARRY_PULL * far))
  moveTo(inst, isRound ? via : swallowAt, inst.carrySpeed, dt)
  isRound ? turnTo(inst, CHEW_DIR.x, CHEW_DIR.y, dt) : turnTo(inst, SWALLOW_DIR.x, SWALLOW_DIR.y, dt)
  inst.sagShown = inst.sag
  head.y += inst.sagShown
  return far < HOME_R
}
//
// How its jaws stand: on him, flung wide for him to come down between them,
// round what of him is out still, shut over him.
//
function swallowJaw(swallow) {
  const { step } = swallow
  if (step === Swallow.STEP.CARRY || step === Swallow.STEP.DIP) return SHUT + HOLD_OPEN
  if (step === Swallow.STEP.TOSS) return WIDE
  const out = Swallow.outShare(swallow)
  return SHUT + (GULP_OPEN - SHUT) * Math.sqrt(out) + GULP_MORE * out * Math.max(0, Math.cos(swallow.t * FULL_TURN))
}
//
// What is left to see of one it swallowed: its foot swollen by the lump come
// into it, thinning after; its eye folded away while its mouth is full.
//
function updateSwallowed(inst, dt) {
  const { swallow } = inst
  inst.foot = swallow ? Swallow.inFoot(swallow, inst.len) : inst.foot * Math.exp(-DIGEST_RATE * dt)
  const isFull = swallow && swallow.step !== Swallow.STEP.DOWN
  inst.eyeUp = isFull ? 0 : Math.min(1, inst.eyeUp + EYE_RATE * dt)
}
function startSink(inst) {
  inst.state = STATE.SINK
  inst.stateT = 0
  inst.prey = null
  inst.swallow = null
}
//
// Sinking back home onto the slope, jaws shut — from over the bank back
// round the lip's tip first, from over the water straight down under it
// first (taking down anyone standing on its head) —; home, it rests.
//
function sink(inst, dt) {
  inst.jaw += (SHUT - inst.jaw) * Math.min(1, SHUT_RATE * dt)
  moveTo(inst, sinkTarget(inst), SINK_SPEED, dt)
  turnTo(inst, REST_DIR.x, REST_DIR.y, dt)
  if (Math.hypot(inst.head.x - inst.rest.x, inst.head.y - inst.rest.y) > HOME_R && inst.stateT < SINK_MAX_TIME) return
  inst.state = STATE.REST
  inst.stateT = 0
}
//
// Where the head heads sinking now: round the lip's tip while it is over
// the bank, straight down while it is out of the water past the tip, then
// home.
//
function sinkTarget(inst) {
  const head = inst.head
  const surface = Layout.LAKE_SURFACE_Y
  if (head.y < surface && head.x < inst.via.x - OUT_DONE) return inst.via
  return head.y < surface + SINK_DOWN && head.x > inst.via.x - OUT_DONE ? { x: head.x, y: surface + SINK_DOWN } : inst.rest
}
//
// Under the water (drawn behind the soil) the head kept out of the soil
// and its jaws turned off it, the least way that clears them.
//
function keepOutOfSoil(inst, dt) {
  if (inst.head.y < Layout.LAKE_SURFACE_Y) return
  pointOutOfSoil(inst.head)
  if (!jawsInSoil(inst, inst.dir.x, inst.dir.y)) return
  for (const turn of CLEAR_TURNS) {
    const c = Math.cos(turn)
    const sn = Math.sin(turn)
    const x = inst.dir.x * c - inst.dir.y * sn
    const y = inst.dir.x * sn + inst.dir.y * c
    if (jawsInSoil(inst, x, y)) continue
    turnTo(inst, x, y, dt)
    return
  }
}
function jawsInSoil(inst, dx, dy) {
  return JAW_READ.some(r => JAW_SIDES.some(side => Surface.isSoil(inst.head.x + dx * r - dy * side, inst.head.y + dy * r + dx * side)))
}
//
// Watching: the head eased toward its spot and its way.
//
function ease(inst, at, dir, dt) {
  const k = 1 - Math.exp(-WATCH_RATE * dt)
  const dx = (at.x - inst.head.x) * k
  const dy = (at.y - inst.head.y) * k
  const d = Math.hypot(dx, dy)
  const cap = WATCH_SPEED * dt
  const s = d > cap ? cap / d : 1
  inst.head.x += dx * s
  inst.head.y += dy * s
  turnTo(inst, dir.x, dir.y, dt)
}
//
// The head straight on toward a point at a speed, never farther than
// REACH from the neck's root.
//
function moveTo(inst, p, speed, dt) {
  const head = inst.head
  const dx = p.x - head.x
  const dy = p.y - head.y
  const d = Math.hypot(dx, dy)
  const step = Math.min(d, speed * dt)
  d > TINY && (head.x += dx / d * step)
  d > TINY && (head.y += dy / d * step)
  const rx = head.x - inst.root.x
  const ry = head.y - inst.root.y
  const r = Math.hypot(rx, ry)
  if (r <= REACH) return
  head.x = inst.root.x + rx / r * REACH
  head.y = inst.root.y + ry / r * REACH
}
//
// The head's way turned toward (x, y), eased.
//
function turnTo(inst, x, y, dt) {
  const l = Math.hypot(x, y)
  if (l < TINY) return
  const k = Math.min(1, TURN_RATE * dt)
  const d = inst.dir
  d.x += (x / l - d.x) * k
  d.y += (y / l - d.y) * k
  const dl = Math.hypot(d.x, d.y) || 1
  d.x /= dl
  d.y /= dl
}
function lerpPoint(a, b, u) {
  const e = u * u * (3 - 2 * u)
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
}
function lerpDir(a, b, u) {
  const e = u * u * (3 - 2 * u)
  const x = a.x + (b.x - a.x) * e
  const y = a.y + (b.y - a.y) * e
  const l = Math.hypot(x, y) || 1
  return { x: x / l, y: y / l }
}
//
// The head breaking the surface: a big splash going out, a smaller one
// coming back in (only out past the lip, where the surface is open).
//
function crossSurface(inst, ctx) {
  const head = inst.head
  const under = head.y > CaveLake.surfaceAt(inst.lake, head.x)
  if (under !== inst.wasUnder && head.x > Layout.BANK_TIP_X) splash(inst, ctx, head.x, under ? SPLASH_IN : SPLASH_OUT, under ? DROPS_IN : DROPS_OUT)
  inst.wasUnder = under
}
function splash(inst, ctx, x, strength, drops) {
  const y = CaveLake.surfaceAt(inst.lake, x)
  inst.rings.push({ x, t: 0, strength })
  for (let i = 0; i < drops; i++) {
    const a = -Math.PI * HALF + (Math.random() * 2 - 1) * DROP_SPREAD
    const s = (DROP_SPEED + Math.random() * DROP_SPEED_RANGE) * strength
    inst.drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s })
  }
  ctx.onSplash(x, strength)
}
function updateSplash(inst, dt) {
  inst.rings.forEach(ring => { ring.t += dt })
  inst.rings = inst.rings.filter(ring => ring.t < RING_TIME)
  inst.drops.forEach(drop => {
    drop.vy += DROP_GRAVITY * dt
    drop.x += drop.vx * dt
    drop.y += drop.vy * dt
  })
  inst.drops = inst.drops.filter(drop => drop.vy < 0 || drop.y < CaveLake.surfaceAt(inst.lake, drop.x))
}
//
// Drops from its mouth: hanging from the jaw till they let go (at once
// once it stops chewing), then falling to the water — each a tiny ring
// and a soft plop there.
//
function updateDrips(inst, ctx, dt) {
  const chewing = inst.state === STATE.CHEW
  inst.drips.forEach(d => {
    if (d.hang) {
      hang(inst, d, dt)
      d.hang = chewing && d.t < DRIP_HANG
      d.hang || (d.y += d.len)
      return
    }
    d.vy += DROP_GRAVITY * dt
    d.y += d.vy * dt
    const surface = CaveLake.surfaceAt(inst.lake, d.x)
    if (d.y < surface) return
    d.gone = true
    inst.rings.push({ x: d.x, t: 0, strength: DRIP_RING })
    ctx.onDrip(d.x)
  })
  inst.drips = inst.drips.filter(d => !d.gone)
}
//
// Its head's bend under the hero: a damped spring toward SAG_HOLD while he
// stands on it, CARRY_SAG while he hangs from its jaws, else back to none.
//
function updateSag(inst, dt) {
  const step = inst.swallow?.step
  const carries = step === Swallow.STEP.CARRY || step === Swallow.STEP.DIP
  const to = inst.ridden ? SAG_HOLD : carries ? CARRY_SAG : 0
  inst.sagV += (SAG_K * (to - inst.sag) - SAG_DAMP * inst.sagV) * dt
  inst.sag += inst.sagV * dt
}
//
// A drop hanging from its jaw: its top where it hangs from (moving with the
// head), drawn out as it fills.
//
function hang(inst, d, dt) {
  d.t += dt
  const u = Math.min(1, d.t / DRIP_HANG)
  jawPoint(inst, JAW_LOW, d.from, false, d)
  d.len = DRIP_HANG_LEN * u * u
}
//
// The neck's line from the rosette to the collar: two curves meeting at
// its bend (drawn round the bank's corner as the head goes over the bank,
// viaWeight); evened, eased toward from the last frame's, then evenly
// resampled, swaying across.
//
function layNeck(inst, dt) {
  const end = neckEnd(inst)
  const curve = inst.curve
  const tx = end.x - inst.root.x
  const ty = end.y - inst.root.y
  const tl = Math.hypot(tx, ty) || 1
  const way = { x: tx / tl, y: ty / tl }
  const w = viaWeight(inst, end)
  const mid = curvePoint(inst.root, UP, end, inst.dir, HALF)
  const bend = { x: mid.x + (inst.via.x - mid.x) * w, y: mid.y + (inst.via.y - mid.y) * w }
  curve.length = addCurve(curve, addCurve(curve, 0, inst.root, UP, bend, way), bend, way, end, inst.dir)
  const passes = Math.round(SMOOTH_PASSES + (CREST_PASSES - SMOOTH_PASSES) * inst.crest)
  const pts = uniform(curve, inst.line)
  even(pts, passes)
  const target = fixedCount(pts, inst.target)
  inst.crest > TINY && blendLine(target, crestLine(inst, end), inst.crest)
  easeNeck(inst, target, dt)
  even(inst.neck, passes)
  resample(inst, inst.neck)
}
//
// How far its neck hooks over (0..1): only while it pounces on an insect,
// the more the more its jaws face down at it, eased.
//
function updateCrest(inst, dt) {
  const pouncing = inst.state === STATE.STRIKE && isInsect(inst.prey)
  const u = pouncing ? Math.max(0, Math.min(1, (inst.dir.y - CREST_FROM) / (CREST_TO - CREST_FROM))) : 0
  inst.crest += (u * u * (3 - 2 * u) - inst.crest) * Math.min(1, CREST_RATE * dt)
}
//
// The hooked neck as NECK_N points: up out of the rosette, over to the
// crest, along it to the left and down into the back of the jaws.
//
function crestLine(inst, end) {
  const crest = { x: end.x + CREST.dx, y: end.y - CREST.dy }
  const curve = inst.crestCurve
  curve.length = addCurve(curve, addCurve(curve, 0, inst.root, UP, crest, LEFT), crest, LEFT, end, inst.dir)
  const pts = uniform(curve, inst.line)
  even(pts, CREST_PASSES)
  return fixedCount(pts, inst.crestTarget)
}
//
// A line moved `w` of the way toward another of as many points.
//
function blendLine(line, other, w) {
  line.forEach((p, i) => {
    p.x += (other[i].x - p.x) * w
    p.y += (other[i].y - p.y) * w
  })
}
//
// The head turned no more than HEAD_BEND_MAX off the way the neck comes
// up to it (not while it bends over an
// insect to drop on it: the neck arches over then, a question mark).
//
function limitHeadBend(inst) {
  const n = inst.neck
  const pouncing = inst.state === STATE.STRIKE && isInsect(inst.prey)
  if (pouncing || n.length <= HEAD_BEND_READ) return
  const a = n[n.length - 1 - HEAD_BEND_READ]
  const b = n[n.length - 1]
  const way = Math.atan2(b.y - a.y, b.x - a.x)
  const head = Math.atan2(inst.dir.y, inst.dir.x)
  const off = Math.atan2(Math.sin(head - way), Math.cos(head - way))
  if (Math.abs(off) <= HEAD_BEND_MAX) return
  const at = way + Math.sign(off) * HEAD_BEND_MAX
  inst.dir.x = Math.cos(at)
  inst.dir.y = Math.sin(at)
}
//
// The neck's NECK_N points eased toward the new line's: in the middle at
// NECK_EASE per s, nearer its ends ever more at once (its ends — the root,
// the collar — set), so it never folds where it meets the head.
//
function easeNeck(inst, target, dt) {
  const k = 1 - Math.exp(-NECK_EASE * dt)
  const neck = inst.neck
  const last = target.length - 1
  target.forEach((p, i) => {
    const q = neck[i]
    if (!q) {
      neck[i] = { x: p.x, y: p.y }
      return
    }
    const ki = 1 - (1 - k) * Math.sin(Math.PI * i / last)
    q.x += (p.x - q.x) * ki
    q.y += (p.y - q.y) * ki
  })
}
//
// A line as NECK_N points evenly along it (into `out`, its points kept
// from frame to frame).
//
function fixedCount(line, out) {
  const acc = [0]
  for (let i = 1; i < line.length; i++) acc.push(acc[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y))
  const len = acc[acc.length - 1]
  out.length = NECK_N
  let j = 1
  for (let i = 0; i < NECK_N; i++) {
    const s = len * i / (NECK_N - 1)
    while (j < line.length - 1 && acc[j] < s) j++
    const a = line[j - 1]
    const b = line[j]
    const seg = acc[j] - acc[j - 1]
    const u = seg > 0 ? Math.max(0, Math.min(1, (s - acc[j - 1]) / seg)) : 0
    setPoint(out, i, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u)
  }
  return out
}
//
// A line's points every STEP px along it (into `out`, its points kept
// from frame to frame).
//
function uniform(line, out) {
  let n = setPoint(out, 0, line[0].x, line[0].y)
  let carry = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    for (let d = STEP - carry; d <= seg; d += STEP) n = setPoint(out, n, a.x + (b.x - a.x) * d / seg, a.y + (b.y - a.y) * d / seg)
    carry = (carry + seg) % STEP
  }
  const end = line[line.length - 1]
  out.length = setPoint(out, n, end.x, end.y)
  return out
}
//
// The i-th point of a list set (made only the first time: the neck's
// lines were made anew every frame, hundreds of points of garbage); the
// count of points up to it.
//
function setPoint(list, i, x, y) {
  const p = (list[i] ??= { x: 0, y: 0 })
  p.x = x
  p.y = y
  return i + 1
}
//
// The neck's line evened into arcs `passes` times and kept out of the soil (its ends
// stay: straight out of the rosette, along the head at the collar). It is
// worked on in two numeric buffers (lineX, lineY) and written back once:
// every write of a fraction into a point's own field is boxed by V8, and
// the passes make thousands of them a frame. Which points have soil near
// enough to be pushed off it is found once (lineNear), not every pass:
// the passes move a point a few px, and asking the soil's mask round
// every point every pass was the dearest thing the level did each frame.
//
function even(pts, passes) {
  const n = pts.length
  if (n > lineX.length) {
    lineX = new Float64Array(n * 2)
    lineY = new Float64Array(n * 2)
    lineNear = new Uint8Array(n * 2)
  }
  for (let i = 0; i < n; i++) {
    lineX[i] = pts[i].x
    lineY[i] = pts[i].y
  }
  for (let i = 0; i < n; i++) lineNear[i] = i > SOIL_FREE && i < n - 1 - SOIL_FREE && isNearSoil(i) ? 1 : 0
  for (let pass = 0; pass < passes; pass++) {
    for (let i = END_KEEP; i < n - END_KEEP; i++) {
      lineX[i] += ((lineX[i - 1] + lineX[i + 1]) * HALF - lineX[i]) * SMOOTH_PULL
      lineY[i] += ((lineY[i - 1] + lineY[i + 1]) * HALF - lineY[i]) * SMOOTH_PULL
      lineNear[i] && outOfSoil(i)
    }
  }
  for (let i = END_KEEP; i < n - END_KEEP; i++) {
    pts[i].x = lineX[i]
    pts[i].y = lineY[i]
  }
}
//
// A point of its own (the head) kept out of the soil the same way.
//
function pointOutOfSoil(p) {
  lineX[0] = p.x
  lineY[0] = p.y
  outOfSoil(0)
  p.x = lineX[0]
  p.y = lineY[0]
}
//
// Whether a point of the line being evened has soil near enough for the
// passes to bring it within SOIL_R px: any within SOIL_R or SOIL_FAR px,
// looked for the eight ways round it.
//
function isNearSoil(i) {
  for (let d = 0; d < SOIL_DIRS.length; d++) {
    const dir = SOIL_DIRS[d]
    if (Surface.isSoil(Math.round(lineX[i] + dir.x * SOIL_R), Math.round(lineY[i] + dir.y * SOIL_R))) return true
    if (Surface.isSoil(Math.round(lineX[i] + dir.x * SOIL_FAR), Math.round(lineY[i] + dir.y * SOIL_FAR))) return true
  }
  return false
}
//
// A point of the line being evened (lineX, lineY) with soil within SOIL_R
// px pushed SOIL_PUSH px away from it.
//
function outOfSoil(i) {
  let px = 0
  let py = 0
  for (let d = 0; d < SOIL_DIRS.length; d++) {
    if (!Surface.isSoil(Math.round(lineX[i] + SOIL_DIRS[d].x * SOIL_R), Math.round(lineY[i] + SOIL_DIRS[d].y * SOIL_R))) continue
    px -= SOIL_DIRS[d].x
    py -= SOIL_DIRS[d].y
  }
  const l = Math.sqrt(px * px + py * py)
  if (l < TINY) return
  lineX[i] += px / l * SOIL_PUSH
  lineY[i] += py / l * SOIL_PUSH
}
//
// How far the neck's bend is drawn round the bank's corner (to VIA): none
// with the head well out over the water or down in it, all of it with the
// head over the bank, eased between over VIA_BLEND px either way.
//
function viaWeight(inst, end) {
  const across = Math.max(0, Math.min(1, (inst.via.x + VIA_BLEND - end.x) / (2 * VIA_BLEND)))
  const up = Math.max(0, Math.min(1, (Layout.LAKE_SURFACE_Y + VIA_BLEND - end.y) / (2 * VIA_BLEND)))
  return across * across * (3 - 2 * across) * up * up * (3 - 2 * up)
}
//
// A point of the curve addCurve draws from a (leaving along ta) to b
// (arriving along tb), t of the way.
//
function curvePoint(a, ta, b, tb, t) {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  const pull = Math.max(CURVE_MIN, Math.min(CURVE_MAX, d * CURVE_PULL))
  const u = 1 - t
  const p1x = a.x + ta.x * pull
  const p1y = a.y + ta.y * pull
  const p2x = b.x - tb.x * pull
  const p2y = b.y - tb.y * pull
  return {
    x: u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x,
    y: u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y
  }
}
//
// Where the neck ends under the collar: NECK_INTO px behind the hinge.
//
function neckEnd(inst) {
  return { x: inst.head.x - inst.dir.x * NECK_INTO * SCALE, y: inst.head.y - inst.dir.y * NECK_INTO * SCALE }
}
//
// A cubic curve from a (leaving along ta) to b (arriving along tb), its
// points set in `out` from its n-th on (n: the points it holds so far; a
// curve after the first one leaves out its first point, the last one's
// end); the count it holds then.
//
function addCurve(out, n, a, ta, b, tb) {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  const pull = Math.max(CURVE_MIN, Math.min(CURVE_MAX, d * CURVE_PULL))
  const p1x = a.x + ta.x * pull
  const p1y = a.y + ta.y * pull
  const p2x = b.x - tb.x * pull
  const p2y = b.y - tb.y * pull
  let count = n
  for (let i = n ? 1 : 0; i <= CURVE_SAMPLES; i++) {
    const t = i / CURVE_SAMPLES
    const u = 1 - t
    count = setPoint(out, count, u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x, u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y)
  }
  return count
}
//
// The curve resampled every STEP px (s: the length from the root), each
// point pushed across by the sway (none at the ends).
//
function resample(inst, curve) {
  const acc = [0]
  for (let i = 1; i < curve.length; i++) acc.push(acc[i - 1] + Math.hypot(curve[i].x - curve[i - 1].x, curve[i].y - curve[i - 1].y))
  const len = acc[acc.length - 1]
  const n = Math.max(2, Math.ceil(len / STEP) + 1)
  const spine = inst.spine
  spine.length = n
  let j = 1
  for (let i = 0; i < n; i++) {
    const s = len * i / (n - 1)
    while (j < curve.length - 1 && acc[j] < s) j++
    const a = curve[j - 1]
    const b = curve[j]
    const seg = acc[j] - acc[j - 1]
    const u = seg > 0 ? Math.max(0, Math.min(1, (s - acc[j - 1]) / seg)) : 0
    const nx = -(b.y - a.y) / (seg || 1)
    const ny = (b.x - a.x) / (seg || 1)
    const off = inst.swayAmp * Math.min(1, len / SWAY_FULL_LEN) * Math.sin(inst.sway - s / SWAY_LEN * FULL_TURN) * Math.sin(Math.PI * i / (n - 1))
    const p = (spine[i] ??= { x: 0, y: 0, s: 0 })
    p.x = a.x + (b.x - a.x) * u + nx * off
    p.y = a.y + (b.y - a.y) * u + ny * off
    p.s = s
  }
  inst.len = len
}
//
// The upper jaw's top edge laid out in the world (left to right) while it
// is ground, else none.
//
function placeTop(inst) {
  const chewing = inst.state === STATE.CHEW && !holdsHero(inst) && inst.head.y < Layout.LAKE_SURFACE_Y
  const sinking = inst.state === STATE.SINK && inst.stateT < SINK_CARRY
  if (!chewing && !sinking) {
    inst.topSpan = null
    return
  }
  const profile = jawTopProfile()
  inst.top.length = profile.length
  profile.forEach((p, i) => {
    inst.top[i] ??= { x: 0, y: 0 }
    jawPoint(inst, JAW_TOP, p, true, inst.top[i])
  })
  neckTop(inst)
  inst.top.sort((a, b) => a.x - b.x)
  inst.topSpan = { x1: inst.top[0].x, x2: inst.top[inst.top.length - 1].x }
}
//
// The top of the neck from the head down to the water (its upper edge: out
// from its line by half its width the way that is up) added to the ground
// on its head: NECK_WALK px of it even under the water (it carries the hero
// down as it sinks), the rest only while it runs on away from the head.
//
function neckTop(inst) {
  const { spine, top } = inst
  let reached = -Infinity
  for (let i = spine.length - 1; i > 0; i--) {
    const a = spine[i - 1]
    const b = spine[i]
    const half = neckHalf(inst, b.s) * NECK_EDGE
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const up = (b.x - a.x) / l > 0 ? -1 : 1
    const x = b.x + (b.y - a.y) / l * half * -up
    const y = b.y + (b.x - a.x) / l * half * up
    if (inst.len - b.s > NECK_WALK && (x <= reached || y > CaveLake.surfaceAt(inst.lake, x))) return
    top.push({ x, y })
    reached = Math.max(reached, x)
  }
}
//
// The jaw's top at a world X (null off it or while it is no ground).
//
function topAt(inst, x) {
  const top = inst.top
  if (!inst.topSpan || x < inst.topSpan.x1 || x > inst.topSpan.x2) return null
  let i = 1
  while (i < top.length - 1 && top[i].x < x) i++
  const a = top[i - 1]
  const b = top[i]
  const u = b.x > a.x ? (x - a.x) / (b.x - a.x) : 0
  return a.y + (b.y - a.y) * u
}
//
// The upper jaw piece's top edge (piece px): down each STAND_STEP'th
// column, the top of its longest opaque run (its body, under its spines);
// read once.
//
function jawTopProfile() {
  if (jawTop) return jawTop
  const src = Atlas.piece(JAW_TOP.piece)
  const { width: w, height: h } = src
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
  jawTop = []
  for (let x = STAND_FROM; x <= STAND_TO; x += STAND_STEP) {
    let best = null
    let bestLen = 0
    let from = null
    for (let y = 0; y <= h; y++) {
      const solid = y < h && data[(y * w + x) * RGBA + ALPHA_OFFSET] >= SOLID_ALPHA
      if (solid && from === null) from = y
      if (solid || from === null) continue
      y - from > bestLen && (best = from)
      bestLen = Math.max(bestLen, y - from)
      from = null
    }
    best !== null && jawTop.push({ x, y: best })
  }
  return jawTop
}
//
// Both jaw pieces' outline (piece px): the top and the bottom opaque pixel
// of every EDGE_STEP'th column, spines and all; read once.
//
function jawEdgeProfile() {
  if (jawEdges) return jawEdges
  jawEdges = []
  ;[[JAW_TOP.piece, true], [JAW_LOW.piece, false]].forEach(([name, upper]) => {
    const src = Atlas.piece(name)
    const { width: w, height: h } = src
    const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
    for (let x = 0; x < w; x += EDGE_STEP) {
      let top = -1
      let bottom = -1
      for (let y = 0; y < h; y++) {
        if (data[(y * w + x) * RGBA + ALPHA_OFFSET] < SOLID_ALPHA) continue
        top < 0 && (top = y)
        bottom = y
      }
      top >= 0 && jawEdges.push({ x, y: top, upper }, { x, y: bottom, upper })
    }
  })
  return jawEdges
}
//
// The lower jaw piece's underside (piece px): down each STAND_STEP'th
// column from DRIP_COL_FROM to DRIP_COL_TO, the bottom of its longest
// opaque run (its body, over its spines); read once.
//
function jawUnderProfile() {
  if (jawUnder) return jawUnder
  const src = Atlas.piece(JAW_LOW.piece)
  const { width: w, height: h } = src
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
  jawUnder = []
  for (let x = DRIP_COL_FROM; x <= Math.min(DRIP_COL_TO, w - 1); x += STAND_STEP) {
    let best = null
    let bestLen = 0
    let from = null
    for (let y = 0; y <= h; y++) {
      const solid = y < h && data[(y * w + x) * RGBA + ALPHA_OFFSET] >= SOLID_ALPHA
      if (solid && from === null) from = y
      if (solid || from === null) continue
      y - from > bestLen && (best = y)
      bestLen = Math.max(bestLen, y - from)
      from = null
    }
    best !== null && jawUnder.push({ x, y: best })
  }
  return jawUnder
}
//
// The angle (rad) a head piece painted facing left is drawn at: the head
// turns round as one, never mirrored (its jaws keep their own sides of it
// whichever way it faces).
//
function headAngle(inst) {
  return Math.atan2(inst.dir.y, inst.dir.x) - Math.PI
}
//
// A jaw's turn: away from the other one by its opening.
//
function jawTurn(inst, upper) {
  return headAngle(inst) + (upper ? inst.jaw : -inst.jaw)
}
//
// A point of a jaw piece (piece px) in the world, as drawn now.
//
function jawPoint(inst, jaw, p, upper, out) {
  const a = jawTurn(inst, upper)
  const lx = (p.x - jaw.hinge.x) * SCALE
  const ly = (p.y - jaw.hinge.y) * SCALE
  out.x = inst.head.x + lx * Math.cos(a) - ly * Math.sin(a)
  out.y = inst.head.y + lx * Math.sin(a) + ly * Math.cos(a)
  return out
}
//
// The eye's ball in the world: up its stalk along the head's way.
//
function eyeAt(inst) {
  const a = eyeAngle(inst)
  const len = (EYE.foot.y - EYE.ball.y) * SCALE * inst.eyeUp
  return { x: inst.head.x + Math.sin(a) * len, y: inst.head.y - Math.cos(a) * len }
}
function eyeAngle(inst) {
  return Math.atan2(inst.dir.x, -inst.dir.y) + EYE_SWAY * Math.sin(inst.sway * EYE_SWAY_HZ / SWAY_HZ)
}
//
// The neck's leaves from its point `from` on, behind it (their cut feet
// hidden by it), each at its share of the neck's length, turned off its
// way to its side (and moved out with its skin where a lump widens it).
//
function drawLeaves(inst, parts, from) {
  const spine = inst.spine
  if (spine.length < 3 || from >= spine.length) return
  const fromS = spine[from].s
  NECK_LEAVES.forEach((leaf, n) => {
    const s = inst.len * leaf.at
    if (s < fromS) return
    let i = 1
    while (i < spine.length - 1 && spine[i].s < s) i++
    const a = spine[i - 1]
    const b = spine[i]
    const u = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0
    const ta = tangentAt(spine, i - 1)
    const tb = tangentAt(spine, i)
    const way = Math.atan2(ta.y + (tb.y - ta.y) * u, ta.x + (tb.x - ta.x) * u) + Math.PI * HALF
    const flutter = LEAF_FLUTTER * Math.sin(inst.sway + n)
    const out = leaf.side * (neckHalf(inst, s) - ownHalf(inst, s))
    inst.leafAt.x = a.x + (b.x - a.x) * u - ta.y * out
    inst.leafAt.y = a.y + (b.y - a.y) * u + ta.x * out
    drawPart(inst, parts.leaf, inst.leafAt, way + leaf.side * LEAF_TILT + flutter, leaf.side < 0, leaf.size)
  })
}
//
// The neck's way at one of its points (from the point before it to the one
// after it).
//
function tangentAt(spine, i) {
  const a = spine[Math.max(0, i - 1)]
  const b = spine[Math.min(spine.length - 1, i + 1)]
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }
}
//
// The neck: one strip along its spine, its scales tiled along it (each
// tile split off where it ends, so the texture never wraps inside a quad),
// drawn out a little as it stretches, narrowing toward the head (see
// neckHalf).
//
function drawNeck(inst, parts, from) {
  const frame = inst.k.getSprite(SPRITE)?.data?.frames?.[0]
  const spine = inst.spine
  if (!frame || spine.length - from < 2) return
  const q = frame.q
  const stretch = Math.max(1, Math.min(STRETCH_MAX, 1 + (inst.len - REST_LEN) / REST_LEN * STRETCH_SHARE))
  const tile = BAND_LEN * SCALE * stretch
  const strip = { inst, q, band: parts.band.quad, pts: [], uv: [] }
  const last = spine.length - 1
  for (let i = from; i <= last; i++) {
    const p = spine[i]
    const a = spine[Math.max(0, i - 1)]
    const b = spine[Math.min(last, i + 1)]
    const tl = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / tl
    const ny = (b.x - a.x) / tl
    const fromHead = inst.len - p.s
    const cell = Math.floor(fromHead / tile)
    if (i > from) {
      const prev = inst.len - spine[i - 1].s
      const edge = Math.floor(prev / tile)
      edge !== cell && pushEdge(strip, spine[i - 1], p, nx, ny, edge * tile, prev, fromHead)
    }
    pushPair(strip, p, nx, ny, fromHead / tile - cell, neckHalf(inst, p.s))
  }
  inst.k.drawPolygon({ pts: strip.pts, uv: strip.uv, indices: stripIndices(strip.pts.length), tex: frame.tex, color: inst.color })
}
//
// A pair of the strip's vertices across the neck at a point (its texture
// `v` of the way down a tile); the vectors are the instance's own, reused.
//
function pushPair(strip, p, nx, ny, v, half) {
  const { inst, pts, uv, q, band } = strip
  const i = pts.length
  inst.pool[i] ??= inst.k.vec2(0, 0)
  inst.pool[i + 1] ??= inst.k.vec2(0, 0)
  inst.uvPool[i] ??= inst.k.vec2(0, 0)
  inst.uvPool[i + 1] ??= inst.k.vec2(0, 0)
  pts.push(inst.pool[i].set(p.x + nx * half, p.y + ny * half), inst.pool[i + 1].set(p.x - nx * half, p.y - ny * half))
  const vy = q.y + (band.y + v * band.h) * q.h
  uv.push(inst.uvPool[i].set(q.x + band.x * q.w, vy), inst.uvPool[i + 1].set(q.x + (band.x + band.w) * q.w, vy))
}
//
// Where a tile ends between two samples: the end of one tile and the start
// of the next at the same place.
//
function pushEdge(strip, a, b, nx, ny, edgeS, sa, sb) {
  const u = (edgeS - sa) / ((sb - sa) || 1)
  const p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
  const half = neckHalf(strip.inst, a.s + (b.s - a.s) * u)
  pushPair(strip, p, nx, ny, 0, half)
  pushPair(strip, p, nx, ny, 1, half)
}
//
// The neck's half width `s` px up it from the rosette: NECK_FOOT of its
// scales' own at the rosette, NECK_TOP of that at the head (see
// NECK_CURVE); wider round one it swallows.
//
function neckHalf(inst, s) {
  const own = ownHalf(inst, s)
  return inst.swallow ? Swallow.neckHalf(inst.swallow, own, inst.len - s) : own
}
function ownHalf(inst, s) {
  const u = Math.max(0, Math.min(1, s / (inst.len || 1)))
  return BAND.w * SCALE * HALF * (NECK_TOP + (NECK_FOOT - NECK_TOP) * (1 - u) ** NECK_CURVE)
}
function stripIndices(count) {
  const out = []
  for (let i = 0; i + 3 < count; i += 2) out.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  return out
}
//
// The head: the collar on the neck's end, the lower jaw, the eye on its
// stalk with its pupil, the upper jaw over them; the hero between the jaws, and
// what of him is down the throat behind the neck's skin and the collar's front drawn
// over him (the neck from its point `from` on is what is drawn here).
//
function drawHead(inst, parts, drawHeld, from) {
  const { swallow } = inst
  const held = inst.state === STATE.CHEW && inst.prey
  const isGulping = swallow?.step === Swallow.STEP.GULP
  drawCollar(inst, parts.collar)
  held && !swallow && drawHeldInsect(inst, drawHeld)
  drawPart(inst, parts.jawLow, inst.head, jawTurn(inst, false), false)
  swallow && swallow.step !== Swallow.STEP.DOWN && drawHeld(inst.prey, swallow.hero, swallow.turn * DEG, swallow.thin)
  if (isGulping) {
    drawNeck(inst, parts, Math.max(from, throatFrom(inst)))
    drawCollar(inst, parts.collarFront)
  }
  if (inst.eyeUp > 0 && (!held || swallow)) {
    drawPart(inst, parts.eye, inst.head, eyeAngle(inst), false, inst.eyeUp)
    drawPupil(inst)
  }
  drawPart(inst, parts.jawTop, inst.head, jawTurn(inst, true), false)
}
//
// The collar, as wide as the neck's end is made by what goes through it.
//
function drawCollar(inst, part) {
  const wide = neckHalf(inst, inst.len) / ownHalf(inst, inst.len)
  drawPart(inst, part, inst.head, Math.atan2(inst.dir.x, -inst.dir.y), false, 1, 1 + (wide - 1) * COLLAR_GIVE)
}
//
// The first point of the neck that he makes wider.
//
function throatFrom(inst) {
  const from = inst.len - Swallow.reach(inst.swallow)
  const at = inst.spine.findIndex(p => p.s >= from)
  return at < 0 ? inst.spine.length - 1 : at
}
//
// An insect in its mouth, behind its jaws: shrinking as it is chewed and
// sinking down into the lower jaw.
//
function drawHeldInsect(inst, drawHeld) {
  const grip = GRIP * SCALE
  const eaten = Math.min(1, inst.stateT / CHEW_TIME)
  const d = inst.dir
  const low = { x: d.y, y: -d.x }
  const sink = INSECT_SINK * eaten
  const shake = HOLD_SHAKE * Math.sin(inst.stateT * CHEW_HZ * FULL_TURN)
  drawHeld(inst.prey, { x: inst.head.x + d.x * grip + low.x * sink, y: inst.head.y + d.y * grip + low.y * sink }, (headAngle(inst) + shake) * DEG, 1 - eaten)
}
//
// Whether it is chewing the hero (he is stuck in its jaws).
//
function holdsHero(inst) {
  return inst.state === STATE.CHEW && inst.prey?.kind === PREY.HERO
}
//
// The pupil: a dark disc on the ball, off its middle toward what the eye
// looks at (the prey it watches, else straight on).
//
function drawPupil(inst) {
  const eye = eyeAt(inst)
  const r = EYE.r * SCALE * inst.eyeUp
  const lx = inst.look ? inst.look.x - eye.x : inst.dir.x
  const ly = inst.look ? inst.look.y - eye.y : inst.dir.y
  const l = Math.hypot(lx, ly) || 1
  Ring.disc(inst.k, eye.x + lx / l * r * PUPIL_SHIFT, eye.y + ly / l * r * PUPIL_SHIFT, r * PUPIL_R, r * PUPIL_R, inst.pupilRgb, 1)
}
//
// One piece of the atlas at a world point (its pivot there), turned (rad),
// maybe mirrored, `size` times its size, `wide` times as wide.
//
function drawPart(inst, part, at, angle, mirrored, size = 1, wide = 1) {
  inst.k.drawSprite({
    sprite: SPRITE,
    quad: part.quad,
    width: part.w * size * wide,
    height: part.h * size,
    pos: inst.v.set(at.x, at.y),
    anchor: mirrored ? part.anchorMirrored : part.anchor,
    angle: angle * DEG,
    flipX: mirrored,
    color: inst.color
  })
}
//
// The atlas: the pieces baked once per page at BAKE_OVER times their drawn
// size (the neck's scales as one seamless tile), grained, loaded once per
// live k; per piece its quad, drawn size and anchor (its pivot).
//
function bake(k) {
  if (atlasFor.has(k)) return
  atlas ??= buildAtlas()
  if (!atlas) return
  k.loadSprite(SPRITE, atlas.canvas, { singular: true, filter: 'linear' })
  atlasFor.set(k, Object.fromEntries(Object.entries(atlas.parts).map(([name, part]) => [name, withAnchor(k, part)])))
}
function withAnchor(k, part) {
  const ax = part.pivot.x / part.sw * 2 - 1
  const ay = part.pivot.y / part.sh * 2 - 1
  return { ...part, anchor: k.vec2(ax, ay), anchorMirrored: k.vec2(-ax, ay) }
}
function buildAtlas() {
  const jawTop = Atlas.piece(JAW_TOP.piece)
  const jawLow = Atlas.piece(JAW_LOW.piece)
  const eye = Atlas.piece(EYE.piece)
  const neck = Atlas.piece(NECK_PIECE)
  const rosette = Atlas.piece(ROSETTE.piece)
  const leaf = Atlas.piece(LEAF.piece)
  if (!jawTop || !jawLow || !eye || !neck || !rosette || !leaf) return null
  const items = [
    { name: 'jawTop', src: jawTop, sx: 0, sy: 0, sw: jawTop.width, sh: jawTop.height, pivot: JAW_TOP.hinge },
    { name: 'jawLow', src: jawLow, sx: 0, sy: 0, sw: jawLow.width, sh: jawLow.height, pivot: JAW_LOW.hinge },
    { name: 'eye', src: eye, sx: 0, sy: 0, sw: eye.width, sh: eye.height, pivot: EYE.foot },
    { name: 'collar', src: collarPiece(neck, false), sx: 0, sy: 0, sw: neck.width, sh: COLLAR_H, pivot: COLLAR_RING },
    { name: 'collarFront', src: collarPiece(neck, true), sx: 0, sy: 0, sw: neck.width, sh: COLLAR_H, pivot: COLLAR_RING },
    { name: 'rosette', src: rosette, sx: 0, sy: 0, sw: rosette.width, sh: rosette.height, pivot: ROSETTE.foot },
    { name: 'band', src: neckTile(neck), sx: 0, sy: 0, sw: BAND.w, sh: BAND_LEN, pivot: { x: 0, y: 0 } },
    { name: 'leaf', src: leaf, sx: 0, sy: 0, sw: leaf.width, sh: leaf.height, pivot: LEAF.foot, size: LEAF.size }
  ]
  const s = SCALE * BAKE_OVER
  const w = Math.ceil(Math.max(...items.map(it => it.sw * s))) + ATLAS_GAP * 2
  const h = Math.ceil(items.reduce((sum, it) => sum + Math.ceil(it.sh * s) + ATLAS_GAP, ATLAS_GAP))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const parts = {}
  let y = ATLAS_GAP
  items.forEach(it => {
    const pw = Math.ceil(it.sw * s)
    const ph = Math.ceil(it.sh * s)
    ctx.drawImage(it.src, it.sx, it.sy, it.sw, it.sh, ATLAS_GAP, y, pw, ph)
    const drawn = SCALE * (it.size ?? 1)
    parts[it.name] = { quad: { x: ATLAS_GAP / w, y: y / h, w: pw / w, h: ph / h }, w: it.sw * drawn, h: it.sh * drawn, sw: it.sw, sh: it.sh, pivot: it.pivot }
    y += ph + ATLAS_GAP
  })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return { canvas, parts }
}
//
// The collar, its hole skinned over; `isFront`: only what is before one going into it.
//
function collarPiece(neck, isFront) {
  const canvas = document.createElement('canvas')
  canvas.width = neck.width
  canvas.height = COLLAR_H
  const ctx = canvas.getContext('2d')
  const { x, y, rx, ry } = COLLAR_HOLE
  ctx.drawImage(neck, 0, 0, neck.width, COLLAR_H, 0, 0, neck.width, COLLAR_H)
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  if (isFront) {
    ctx.rect(0, 0, neck.width, y)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fill()
    return canvas
  }
  ctx.clip()
  ctx.drawImage(neck, COLLAR_SKIN.x, COLLAR_SKIN.y, COLLAR_SKIN.w, COLLAR_SKIN.h, x - rx, y - ry, rx * 2, ry * 2)
  return canvas
}
//
// The neck's scales as a tile that repeats down without a seam: BAND_LEN
// rows from BAND_FROM, its last BAND_BLEND rows faded into the rows just
// over its first (so its bottom runs on into its top).
//
function neckTile(neck) {
  const canvas = document.createElement('canvas')
  canvas.width = BAND.w
  canvas.height = BAND_LEN
  const ctx = canvas.getContext('2d')
  ctx.drawImage(neck, BAND.x, BAND_FROM, BAND.w, BAND_LEN, 0, 0, BAND.w, BAND_LEN)
  const over = document.createElement('canvas')
  over.width = BAND.w
  over.height = BAND_BLEND
  const octx = over.getContext('2d')
  octx.drawImage(neck, BAND.x, BAND_FROM - BAND_BLEND, BAND.w, BAND_BLEND, 0, 0, BAND.w, BAND_BLEND)
  const fade = octx.createLinearGradient(0, 0, 0, BAND_BLEND)
  fade.addColorStop(0, hexAlpha(C.pupil, 0))
  fade.addColorStop(1, C.pupil)
  octx.globalCompositeOperation = 'destination-in'
  octx.fillStyle = fade
  octx.fillRect(0, 0, BAND.w, BAND_BLEND)
  ctx.drawImage(over, 0, BAND_LEN - BAND_BLEND)
  return canvas
}
function hexAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(2, '0')
}
