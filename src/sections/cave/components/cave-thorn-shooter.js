import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import { creatureColors, addBulbEye, addTuftLeaves, addStalk, addStalkVein, addLeaflets, addSpike, makePoints, toSegment, dryTone, DRY_MIX, LID_POOL } from '../utils/cave-creature-paint.js'
import * as Foot from '../utils/cave-stalk-foot.js'
import * as StalkLeaf from '../utils/cave-stalk-leaf.js'
import * as DryCracks from '../utils/cave-dry-cracks.js'
import * as Brush from '../utils/cave-brush.js'
//
// The thorn shooters in the corridor under the lake: kin of the
// stalk-eye (cave-stalk-eye.js), drawn `scale` times their art — the same
// rose-red contoured stalk with a lit line and an ochre vein up it and
// small leaves along its lower part, broad leaves at its foot
// (cave-stalk-foot.js) —, but its long supple neck rises in an S and
// curves over at its top into a cup with pointed sepals at its mouth
// (CALYX), a long fang coming out of it, and three small eyes in fleshy
// bulbs look out off it on short stalks of their own (EYES).
// It never seizes anything: it only shoots its fang.
// What is about it (findAround: the hero, the newts, the woodlice, the
// runners — never an aphid —, nearest first): asleep, all three eyes
// shut; anything within WAKE_R px of its foot opens them, one after
// another (EYE_LAG), at WAKE_RATE a second; with nothing there they doze
// off again at DOZE_RATE, all three. Awake, each eye watches one of what
// is about within WATCH_R px, switching to another now and then
// (SWITCH..+RANGE s; all of them on what it shoots at while it shoots, and
// on the hero for as long as he is what they are after).
// What it shoots at: what its group has picked (onUpdateGroup) — the hero
// first (and nothing but him while he is between two of them: BETWEEN_UP),
// else what it had picked while it is still there, else the
// nearest — while that is within SHOOT_R px of its foot, no nearer its cup
// than MIN_SHOT px (its fang would start past it), nothing solid lies
// between its cup and it (isClear) and no living plant of its group lies
// in its fang's way (kinInWay); its neck bends round to aim its cup at
// it (see BEND_STIFF), leading it by its pace — right at its foot too, its
// neck curled over into a hook, its cup hanging down at it (bendAt).
// Shooters joined by a root (link) pick one prey and shoot as one: once
// their fangs have all grown and one of them is aimed, all that can shoot
// at it draw their heads back over READY s — the tell — and shoot at once: each
// fang flies off straight along its aim (THORN_SPEED px/s), unchanged all
// the way, each head jerks on after it and swings back. Then they rest
// while new fangs grow out of their cups (REGROW s). A flying fang that
// hits something (strike: the level says what it hit) bursts into
// splinters of itself (SHARDS) — but one in a grasshopper or a woodlouse
// on its back (strike gives it back: the fang stays in it, cave-hopper.js
// and cave-woodlouse.js pierce) goes on with it as it falls and lies, run
// through it (its tip LODGE_PAST of its length on past its middle — into
// a body that hides it, bodyOf, BODY_IN of its length on past where it
// went into that body, the rest sticking out of it), for
// as long as that lies dead or dying, then fades out over FADE s; one
// that goes into the soil (isSolid) stays stuck there for good, DIG of
// its length in it (THORNS_KEPT of them a shooter at the most, the oldest
// let go first) — no deeper than the soil goes along its way: its tip is
// always in soil, never in the air past a thin lip —, never in a stone
// lying on the soil (isStone): it flies
// on behind that; one past FLY_MOST px fades out over FADE s. What of a
// fang lies in the soil or a stone, or in the body it is lodged in
// (bodyOf), is never drawn. Drawn live in one polygon batch, just behind
// the hero (a fading fang in a pass of its own).
// They wither only through the hero: he finds them alive however long he is
// on his way. A fang shot at him that hits another of its group (its neck,
// its cup, an eye's bulb: hitsPlant) — one shot at an animal bursts on it and
// does it no harm: the plant had swayed into its way — goes into it and stays there for good (lodgeInPlant: the
// rest of it sticks out, going with that plant as it sways and dries),
// bone white as every fang is, on a dried plant too — and withers it, and down their root the
// others with it WITHER_SPREAD s later: each dries up over WITHER s — its
// colours going DRY_MIX of the way to CAVE_CFG.creature.dry, its eyes
// shut, its cup hanging, its sway dying away — and never moves again (the
// root it grows from drying with it: dryness).
//
const Z = CFG.visual.zIndex.player - 0.5
//
// The stalk: SEGMENTS joints SEG_LEN px apart — short ones, so that its
// bend, curled over into a hook, turns little at each (a smooth curve, no
// corners in it) —, W_BASE px wide at its foot, W_TIP at its top (the
// cup's root), its contour CONTOUR_PAD px, its lit line LIGHT_FRAC of it;
// its vein (STALK_VEIN: see cave-creature-paint.js addStalkVein, its
// wander `apart` rad a joint); leaflets (LEAFLETS: as the stalk-eye's)
// along its lower part.
//
const SEGMENTS = 56
const SEG_LEN = 5
const W_BASE = 15
const W_TIP = 11
const CONTOUR_PAD = 2.4
const LIGHT_FRAC = 0.35
const STALK_VEIN = { w: 1.1, wave: 0.45, apart: 0.425 }
const LEAF_COLOURS = 'green'
const LEAFLETS = { step: 16, len: 11, w: 0.62, from: 0.08, to: 0.5 }
//
// Its pose: from its foot straight up, leaning LEAN rad its aim's way,
// its neck bowed S_BOW rad the other way over its lower part (an S), and
// bending over toward its top (BEND_POW: the most of the bend near it)
// until its cup heads at its prey (where that will be when the fang gets
// there; how fast it moves read from AIM_FROM of its height up its neck)
// from where that bend puts the cup — the bend found for its pose as it
// stands, not as it sways (bendAt: AIM_SCAN bends tried, BEND_MOST either
// way at the most; it never chases its own cup) —, else, its cup
// hanging, REST_AIM rad off straight down to the side it last looked to —
// the side it leans to turning only once its prey is SIDE_DEAD px past its
// foot the other way (a prey right at its foot never sets it swinging from
// side to side) — and then going over to it, its lean and its S with
// it, at LEAN_TURN of the way a second (eased at both ends), never
// at once. Its bend
// is a spring (BEND_STIFF, BEND_DAMP): it swings after its aim, a little
// past it and back — a supple neck —, never faster than BEND_SPEED rad/s.
// Drawn back, its bend lessens toward straight (the way it bends read
// softly: all of it only from BEND_SOFT rad on, so a bend going through
// straight never jerks it). Each joint sways SWAY rad at SWAY_SPEED,
// SWAY_LAG behind the one below.
//
const LEAN = 0.18
const AIM_FROM = 0.75
const SIDE_DEAD = 40
const S_BOW = 0.32
const BEND_POW = 2.2
const REST_AIM = 0.9
const BEND_STIFF = 24
const BEND_DAMP = 9
const BEND_MOST = 4.6
const BEND_SPEED = 5
const BEND_SOFT = 0.3
const LEAN_TURN = 1.8
const AIM_SCAN = 46
const NECK_CURL = Array.from({ length: SEGMENTS + 1 }, (_, i) => Math.pow(i / SEGMENTS, BEND_POW))
const NECK_BOW = Array.from({ length: SEGMENTS + 1 }, (_, i) => Math.sin(Math.PI * i / SEGMENTS))
const SWAY = 0.09
const SWAY_SPEED = 1.3
const SWAY_LAG = 0.1
//
// Waking, watching and shooting (see the header): what is about is kept
// in AROUND_MOST slots. Aimed: its top heads within AIM_TOL rad of its
// aim. Drawn back: its bend DRAW_BACK rad less at the end of READY; the
// shot jerks it SNAP of that the other way, eased back at PULL_EASE per s
// — its head (and its cup's mouth: GAPE) going after all that on a spring
// (SNAP_STIFF, SNAP_DAMP: hardly swinging past), quick but smooth.
//
const WAKE_R = 680
const WAKE_RATE = 2.5
const DOZE_RATE = 0.4
const WATCH_R = 740
const AROUND_MOST = 4
const SWITCH = 0.8
const SWITCH_RANGE = 1.6
const SHOOT_R = 680
const MIN_SHOT = 40
const AIM_TOL = 0.15
const READY = 0.45
const DRAW_BACK = 0.55
const SNAP = 0.8
const PULL_EASE = 7
const SNAP_STIFF = 140
const SNAP_DAMP = 24
const REGROW = 3.6
//
// A prey is never shot at twice at one spot (within STILL_R px of where
// their last volley at it was shot, SHUN_FOR s back at the most): one it
// changed nothing for — a woodlouse's ball wedged by a stone, flung and
// rolling back into its dip, a newt dozing on, a fang never reaching it —
// would be shot at there again and again, for good. Never the hero.
//
const STILL_R = 12
const SHUN_FOR = 120
//
// The hero between two of a group, in their corridor (from BETWEEN_UP px
// over the higher one's foot to BETWEEN_DOWN px under the lower one's), is
// all they are after: hidden from both for a moment he is waited for, a
// volley being drawn back at an animal is broken off for him, and a fang
// spent on an animal grows back in REGROW_CLOSE s (he had 4 s to walk
// through while they grew anew).
//
const BETWEEN_UP = 320
const BETWEEN_DOWN = 60
//
// The hero near it (within HURRY_R px of its foot): it hurries — its fang
// grows back in REGROW_CLOSE s, its group draws back over READY_CLOSE s
// and waits for none but those he is that near — and shoots at him
// however near its cup he is (MIN_SHOT kept it from shooting him at all;
// nearer than its fang starts its flight, its fang leaves the cup's
// mouth). It turns its cup on him the faster (BEND_STIFF_CLOSE,
// BEND_SPEED_CLOSE) and shoots once its cup heads within AIM_TOL_CLOSE
// rad of him: it always shoots with its nose on him. One that guards a
// side (cfg.guard) hurries so at him anywhere past it that way it shoots
// (SHOOT_R) — and faster still: got by it he is shot at as fast as its
// fangs grow, one every REGROW_PAST + READY_PAST s (hurried at as when he
// is only near, he ran on to the shaft between two fangs, a jump at the
// right moment: 2 runs of 12). He never gets by it whole: the way on is
// to have the two shoot each other. Its fang flies straight, as every one
// does — so it is hurried only at a hero it sees: in the open from its cup
// (a hero down under its floor, or behind a platform, with soil between,
// is nothing to it: it neither aims at him nor shoots).
//
const HURRY_R = 260
const REGROW_CLOSE = 0.6
const READY_CLOSE = 0.15
const REGROW_PAST = 0.16
const READY_PAST = 0.06
const BEND_STIFF_CLOSE = 70
const BEND_SPEED_CLOSE = 14
const AIM_TOL_CLOSE = 0.35
//
// The cup at its top (CALYX: its outline, one long and one wide, from the
// neck's end on — a middle point first, then round it — flaring into two
// pointed sepals with its mouth between them): CUP_LEN px long, CUP_W
// wide, CUP_BACK px of it over the neck's end; contoured CONTOUR_PAD px,
// a lit line LIGHT_FRAC of its width along it; it opens GAPE more just
// after a shot (see SNAP_STIFF), easing back at PULL_EASE per s. The fang in it: its root
// THORN_IN of the cup's length on from the neck's end (under the cup),
// THORN_LEN px long, THORN_W of that wide at its root. A new one grows
// out of the cup: as long as it has grown (eased), but its root as thick
// as the root of its square root (stubby when it starts, slender once
// grown).
//
const CALYX = [[0.42, 0], [0, -0.28], [0.3, -0.46], [0.6, -0.5], [0.84, -0.54], [1.12, -0.8], [0.88, -0.32], [0.92, -0.12], [0.92, 0.12], [0.88, 0.32], [1.12, 0.8], [0.84, 0.54], [0.6, 0.5], [0.3, 0.46], [0, 0.28]]
const CALYX_FAN = CALYX.slice(1).flatMap((_, i) => [0, i + 1, i + 2 < CALYX.length ? i + 2 : 1])
const CUP_LEN = 26
const CUP_W = 20
const CUP_BACK = 4
const GAPE = 0.35
const THORN_IN = 0.55
const THORN_LEN = 46
const THORN_W = 0.3
//
// A flying fang (its tip leading): THORN_SPEED px/s off the cup — each
// shot up to THORN_SPEED_SPREAD of that faster or slower, and of one
// volley each comes to its prey ARRIVE_GAP s or more after any other
// (slowed for that, to THORN_SLOWEST of THORN_SPEED at the least) —,
// straight; stuck for good (THORNS_KEPT a shooter at the most) — in a
// body run through it, its tip LODGE_PAST of its length on past the
// body's middle (strike says it hit already as its tip touches it), in
// one that hides it (bodyOf) BODY_IN of its length on past its edge — but
// never more than LODGE_CHORD of the way through the body (a slim one,
// a grasshopper, keeps its fang's tip inside it), its line no more than
// LODGE_OFF of the body's half width off its middle —, and where it went in
// a rounded wound (WOUND_*) is drawn;
// FLY_MOST px at the most, then fading out over FADE s.
// Its splinters: SHARDS of them, each SHARD_LEN..+RANGE px long (of its
// width THORN_W), off from where it hit at SHARD_SPEED..+RANGE px/s every
// way (and on along its flight by SHARD_ON of its speed), spinning up to
// SHARD_SPIN rad/s, falling SHARD_FALL px/s², shrinking away over
// SHARD_LIFE..+RANGE s.
//
const THORN_SPEED = 560
const THORN_SPEED_SPREAD = 0.25
const ARRIVE_GAP = 0.18
const THORN_SLOWEST = 0.55
const THORNS_KEPT = 60
const LODGE_PAST = 0.45
const BODY_IN = 0.45
const LODGE_CHORD = 0.75
const LODGE_OFF = 0.35
const LODGE_OUT = 8
//
// One gone into another plant: PLANT_IN of its length, however slim it is there (what is
// in it is not seen); across a neck or a cup
// it is read as coming at LODGE_SLANT at the least (one flying along it),
// into the cup within CUP_SOLID of its width, into an eye no farther than
// EYE_OFF of its bulb's radius off its middle; its black contour goes round where
// it goes in too, ENTRY_RIM px thick. A plant keeps FANGS_MOST.
//
const PLANT_IN = 0.58
const LODGE_SLANT = 0.35
const ENTRY_RIM = 0.9
const CUP_SOLID = 0.8
const EYE_OFF = 0.6
const FANGS_MOST = 12
const PART = { NECK: 0, CUP: 1, EYE: 2 }
const KEPT = ['part', 'i', 'along', 'aside', 'turn', 'depth', 'len']
const KEPT_STEPS = 1000
const FADE = 0.8
const FLY_MOST = 1200
//
// A wound where a fang went into a body that hides it (see bodyOf): a disc
// of dark flesh (CAVE_CFG.jumpers.woundCore) rimmed black (woundRim) —
// WOUND_PAD px wider than the fang is where it goes in, and WOUND_RIM px of
// rim round it —, never less than WOUND_LEAST px (its radius) nor more than WOUND_MOST, under
// the fang, WOUND_IN of it in past the body's edge; none where the body has rolled over so that the wound lies on
// the soil (the fang's root in it).
//
const WOUND_PAD = 0.3
const WOUND_RIM = 0.6
const WOUND_LEAST = 1.3
const WOUND_MOST = 2
const WOUND_IN = 1.1
const SHARDS = 9
const SHARD_LEN = 5
const SHARD_LEN_RANGE = 6
const SHARD_SPEED = 60
const SHARD_SPEED_RANGE = 140
const SHARD_ON = 0.15
const SHARD_SPIN = 14
const SHARD_FALL = 520
const SHARD_LIFE = 0.45
const SHARD_LIFE_RANGE = 0.35
//
// A fang going into the soil (isSolid, but not a stone lying on it:
// isStone) stops DIG of its length in past the soil's edge — that edge
// found between where its tip was a frame back and where it is, halved
// ENTRY_HALVINGS times; the way in is tried every SPAN_STEP px and ends
// where the soil does (a thin ledge's far side, a burrow's hollow). What
// of a fang is hidden — in the soil or a
// stone, or in the body it is lodged in — is read along it every
// SPAN_STEP px from its root, each edge halved EDGE_HALVINGS times: it
// is drawn in the pieces that show (SPANS_MOST at the most). Read once
// for one stuck in the soil, every frame for one that moves.
//
const DIG = 0.7
const ENTRY_HALVINGS = 10
const SPAN_STEP = 2
const EDGE_HALVINGS = 4
const SPANS_MOST = 4
//
// Withered (see the header): a fang's tip (where it is and half a frame
// back, so a fast one never skips a thin neck) within HIT_PAD px of a
// plant's neck, its cup or an eye's bulb hits it; drying, its colours go
// to the dry colour at their own lightness (dryTone).
//
const WITHER = 1.6
const WITHER_SPREAD = 0.7
const HIT_PAD = 2
//
// A shot whose way goes through a living plant of its group (its neck, its
// cup, an eye's bulb, KIN_PAD px round them: its sway and the fang's
// width) is never made (kinInWay) — what it aims at but the hero between
// them would have them shoot each other dry with none to pass. At the
// hero it is made once nothing of the group lies between its cup and him
// (his place): then he is in the way himself — dodging, he lets the fang
// fly on into the one behind him. At anything else the way is the fang's
// whole flight (FLY_MOST), as far as it flies on if it misses.
//
const KIN_PAD = 12
//
// Drying, its neck shrivels (as far as it has dried; its eyes stay as they
// were the moment it was struck, still): pinched in at PINCHES spots along
// it (each PINCH_FROM..+RANGE of the way up, its width taken in by
// PINCH_DEPTH..+RANGE at the most, over PINCH_SPAN of its length either
// way). Its neck, its eyes' bulbs and balls and its foot's leaves split by
// fractal cracks, more of them the drier it is (cave-dry-cracks.js, as a
// withering stalk-eye's).
//
const PINCHES = 3
const PINCH_FROM = 0.15
const PINCH_RANGE = 0.75
const PINCH_DEPTH = 0.35
const PINCH_DEPTH_RANGE = 0.25
const PINCH_SPAN = 0.07
const STALK_CRACKS = { ...DryCracks.STALK_PLAN, aspect: SEGMENTS * SEG_LEN * 4 / (W_BASE + W_TIP) }
const CRACK_SEED_STALK = 1
const CRACK_SEED_EYE = 2
//
// The eyes: each off the stalk `at` of its length up, its stalk heading
// `turn` rad off the main stalk's way there, bending `bend` over `len` px,
// in EYE_SEGS pieces, EYE_STALK_W px wide at its root, EYE_STALK_TIP at
// its tip; the eyeball EYE_R px round (its bulb: cave-bulb-eye.js), its
// contour EYE_CONTOUR, its pupil PUPIL of it, looking LOOK_FRAC of it off
// its middle (at what it watches; else about, a new way every
// WANDER..+RANGE s) — gliding there at LOOK_EASE a second, never jumping
// from one side to the other. Eye i opens over the awakeness from
// i * EYE_LAG on
// (the last all the way open when it is wide awake), and blinks every
// BLINK..+RANGE s, for BLINK_SEC.
//
const EYES = [
  { at: 0.3, turn: -1.25, len: 40, bend: 0.7 },
  { at: 0.44, turn: 1.15, len: 34, bend: -0.6 },
  { at: 0.58, turn: -1.05, len: 28, bend: 0.5 }
]
const EYE_SEGS = 3
const EYE_STALK_W = 7
const EYE_STALK_TIP = 5
const EYE_R = 12
const EYE_CONTOUR = 1.5
const PUPIL = 0.3
const LOOK_FRAC = 0.42
const LOOK_EASE = 5
const EYE_LAG = 0.25
const WANDER = 1.5
const WANDER_RANGE = 3
const BLINK = 5
const BLINK_RANGE = 7
const BLINK_SEC = 0.24
const CULL_PAD = 260
const SEED = 6271
const HALF = 0.5
const UP = -Math.PI / 2
const DOWN = Math.PI / 2
const RIGHT_ANGLE = Math.PI / 2

/**
 * Creates a thorn shooter standing on the ground at a point.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Foot X (world)
 * @param {number} cfg.y - Foot Y (ground line)
 * @param {number} [cfg.scale=1] - How big it is drawn
 * @param {number} [cfg.seed] - Its own sway, vein, blinks
 * @param {(x: number, y: number, r: number, out: Array<{x: number, y: number, vx: number, d: number, who: *, hero: boolean}>) => number} cfg.findAround - What is about within r px of a point (anything but an aphid), nearest first, written to out (its middle, pace along, how far, what it is, whether it is the hero): how many
 * @param {(x1: number, y1: number, x2: number, y2: number) => boolean} cfg.isClear - Whether nothing solid lies between two points
 * @param {(x: number, y: number) => boolean} cfg.isSolid - Whether a point is in the soil (or a stone on it: what of a fang lies there is hidden)
 * @param {(x: number, y: number) => boolean} [cfg.isStone] - Whether a solid point is a stone lying on the soil: a fang flies on behind it, never sticks in it
 * @param {(x: number, y: number, a: number) => boolean|{x: number, y: number}} cfg.strike - A thorn's tip at a point, flying at the angle a (rad): whether it hits something there (the level sees to what it does) — a body given back keeps the fang in it (it is carried along with it)
 * @param {(who: Object, out: {x: number, y: number, a: number, rx: number, ry: number}) => boolean} [cfg.bodyOf] - The body a fang is lodged in as an ellipse (its middle, turn, half axes; written to out) the fang is hidden in; false: none (drawn over it)
 * @param {(x: number, y: number, aimX: number, aimY: number) => void} [cfg.onShoot] - It has shot from its cup at a point, its fang flying to the aim point
 * @param {(x: number, y: number) => void} [cfg.onStick] - A thorn has gone into the soil at a point
 * @param {boolean} [cfg.withered=false] - It is dry already (see WITHER): it never moves
 * @param {number} [cfg.guard=0] - The side it keeps the hero from (-1: left, 1: right; see HURRY_R): past it that way, he is hurried at as far as it shoots
 * @param {boolean} [cfg.hangs=false] - It hangs head down: it lives in a world turned over about its foot's line, and is drawn turned back
 * @param {() => void} [cfg.onWither] - It has begun to wither
 * @param {() => void} [cfg.onLodge] - Another's fang has gone into it for good (see fangsOf)
 * @param {Array<Array<number>>|null} [cfg.fangs] - Those in it already, as fangsOf gave them
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @returns {Object} Thorn shooter inst
 */
export function create(cfg) {
  const { k, x, y } = cfg
  const scale = cfg.scale ?? 1
  const rng = createSeededRandom(cfg.seed ?? SEED)
  const inst = {
    k,
    x,
    y,
    scale,
    rng,
    seed: cfg.seed ?? SEED,
    segLen: SEG_LEN * scale,
    wBase: widthAt(scale),
    wTip: W_TIP * scale,
    findAround: cfg.findAround,
    around: Array.from({ length: AROUND_MOST }, () => ({ x: 0, y: 0, vx: 0, d: 0, who: null, hero: false })),
    aroundN: 0,
    group: null,
    isClear: cfg.isClear,
    isSolid: cfg.isSolid,
    isStone: cfg.isStone ?? never,
    bodyOf: cfg.bodyOf ?? never,
    body: { x: 0, y: 0, a: 0, rx: 0, ry: 0 },
    chord: { near: 0, far: 0 },
    ray: { x: 0, y: 0, c: 1, s: 0, body: false },
    spans: new Float32Array(SPANS_MOST * 2),
    strike: cfg.strike,
    onShoot: cfg.onShoot ?? null,
    onStick: cfg.onStick ?? null,
    getView: cfg.getView,
    foot: Foot.create(x, y, scale),
    leaves: StalkLeaf.create(k, LEAF_COLOURS),
    leaflets: { ...LEAFLETS, step: LEAFLETS.step * scale, len: LEAFLETS.len * scale },
    target: { x: 0, y: 0, vx: 0, hero: false },
    aimBend: 0,
    scan: { lean: NaN, x: new Float64Array(AIM_SCAN + 1), y: new Float64Array(AIM_SCAN + 1), cos: new Float64Array(AIM_SCAN + 1), sin: new Float64Array(AIM_SCAN + 1) },
    cupEnd: { x: 0, y: 0 },
    rayEnd: { x: 0, y: 0 },
    dry: cfg.withered ? 1 : -1,
    dryIn: -1,
    onWither: cfg.onWither ?? null,
    onLodge: cfg.onLodge ?? null,
    fangs: (cfg.fangs ?? []).map(keptFang),
    base: { x: 0, y: 0, a: 0, shrink: 1 },
    dryTo: getRGB(k, CAVE_CFG.creature.dry),
    wound: { rim: getRGB(k, CAVE_CFG.jumpers.woundRim), core: getRGB(k, CAVE_CFG.jumpers.woundCore) },
    paint: null,
    shrivel: new Float32Array(SEGMENTS + 1).fill(1),
    pinches: Array.from({ length: PINCHES }, () => ({ at: PINCH_FROM + rng() * PINCH_RANGE, depth: PINCH_DEPTH + rng() * PINCH_DEPTH_RANGE })),
    cracks: null,
    seen: false,
    awake: 0,
    side: rng() < HALF ? -1 : 1,
    lean: 0,
    want: 0,
    bend: 0,
    bendV: 0,
    pull: 0,
    pullV: 0,
    recoil: 0,
    readyT: -1,
    close: false,
    past: false,
    guard: cfg.guard ?? 0,
    grow: 1,
    spent: false,
    gape: 0,
    gapeV: 0,
    opening: 0,
    time: rng() * Math.PI * 2,
    pts: makePoints(SEGMENTS),
    veinPts: makePoints(SEGMENTS),
    eyes: EYES.map(def => makeEye(def, scale, rng)),
    thorns: [],
    shards: [],
    tip: { x, y, a: UP },
    batch: PolyBatch.create(),
    colors: creatureColors(k),
    brush: Brush.create((cfg.seed ?? SEED) + Math.round(x), SEG_LEN * scale * SEGMENTS),
    hidden: false,
    turn: cfg.hangs ? { at: k.vec2(0, y * 2), over: k.vec2(1, -1) } : null
  }
  inst.group = newGroup([inst])
  inst.lean = inst.side
  inst.want = restAim(inst)
  inst.bend = bendFor(inst, inst.want)
  inst.aimBend = inst.bend
  inst.paint = inst.dry < 0 ? inst.colors : dryPaint(inst)
  inst.dry >= 0 && shrivel(inst)
  pose(inst)
  k.add([
    k.z(Z),
    {
      draw() {
        onDraw(inst)
      }
    }
  ])
  return inst
}

/**
 * How wide a thorn shooter's stalk is at its foot.
 * @param {number} scale - Its size (1: as painted)
 * @returns {number} World px
 */
export function widthAt(scale) {
  return W_BASE * scale
}

/**
 * Whether a point lies in a body as bodyOf gives it (an ellipse).
 * @param {{x: number, y: number, a: number, rx: number, ry: number}} body - Its middle, turn (rad), half axes (px)
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isInBody(body, x, y) {
  const dx = x - body.x
  const dy = y - body.y
  const c = Math.cos(body.a)
  const s = Math.sin(body.a)
  const u = (dx * c + dy * s) / body.rx
  const v = (dy * c - dx * s) / body.ry
  return u * u + v * v <= 1
}

/**
 * The hero brushing past: its neck and the leaves at its foot give and
 * swing back (cave-brush.js) — a withered one's too. Call once per frame,
 * before onUpdate.
 * @param {Object} inst - Thorn shooter inst
 * @param {Array<Object>} bodies - The hero's body and the newts' (Brush.follow)
 * @param {number} dt - Frame time (s)
 */
export function brush(inst, bodies, dt) {
  inst.hidden || Brush.onUpdate(inst.brush, inst.pts, inst.wBase * HALF, bodies, dt)
}

/**
 * Wakes it, watches, aims, draws back; grows its fang, flies its fangs.
 * Call once per frame, before its group's onUpdateGroup.
 * @param {Object} inst - Thorn shooter inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  dryOn(inst, dt)
  const life = inst.dry < 0 ? 1 : 1 - inst.dry
  inst.time += dt * life
  inst.aroundN = inst.hidden || inst.dry >= 0 ? 0 : inst.findAround(inst.x, inst.y, WATCH_R, inst.around)
  const near = inst.aroundN > 0 && inst.around[0].d <= WAKE_R
  inst.awake = Math.max(0, Math.min(life, inst.awake + (near ? WAKE_RATE : -DOZE_RATE) * dt))
  inst.seen = !inst.hidden && inst.dry < 0 && canShoot(inst, inst.group.prey)
  inst.past = inst.dry < 0 && !inst.hidden && Boolean(heroPast(inst))
  inst.close = inst.dry < 0 && !inst.hidden && (inst.past || Boolean(heroWithin(inst, HURRY_R)))
  inst.grow = Math.min(1, inst.grow + dt / (inst.past ? REGROW_PAST : inst.close || (inst.spent && inst.group.onHero) ? REGROW_CLOSE : REGROW))
  aim(inst, dt * life)
  recoilOn(inst, dt)
  pose(inst)
  Foot.sway(inst.foot, inst.time, 1, inst.brush.angle)
  inst.eyes.forEach((eye, i) => updateEye(inst, eye, i, dt))
  inst.hidden && (inst.thorns.length = 0)
  for (let i = inst.thorns.length - 1; i >= 0; i--) {
    fly(inst, inst.thorns[i], dt)
    inst.thorns[i].gone && inst.thorns.splice(i, 1)
  }
  for (let i = inst.shards.length - 1; i >= 0; i--) {
    flyShard(inst.shards[i], dt, inst.turn ? -SHARD_FALL : SHARD_FALL)
    inst.shards[i].t >= inst.shards[i].life && inst.shards.splice(i, 1)
  }
}

/**
 * Joins shooters by a root: from now on they shoot as one (see the
 * header).
 * @param {Array<Object>} list - Thorn shooter insts
 * @returns {Object} Their group (for onUpdateGroup)
 */
export function link(list) {
  const group = newGroup(list)
  list.forEach(inst => (inst.group = group))
  return group
}

/**
 * Their volleys: once all their fangs have grown and one of them is
 * aimed, all that have something to shoot at draw back together and
 * shoot at once (see READY). Call once per frame, after their onUpdate.
 * @param {Object} group - From link
 * @param {number} dt - Frame time (s)
 */
export function onUpdateGroup(group, dt) {
  group.clock += dt
  pickPrey(group)
  const hurry = group.members.some(isClose)
  if (group.t >= 0) {
    group.t += dt
    group.members.forEach(inst => inst.readyT >= 0 && (inst.readyT = inst.seen ? group.t : -1))
    group.t >= group.ready && volley(group)
    return
  }
  const rush = group.members.some(isPast)
  const waits = rush ? group.members.filter(isPast) : hurry ? group.members.filter(isClose) : group.members
  if (!waits.every(isGrown) || !waits.some(isAimed)) return
  group.t = 0
  group.ready = rush ? READY_PAST : hurry ? READY_CLOSE : READY
  group.members.forEach(inst => (inst.readyT = mayShoot(inst) ? 0 : -1))
}

/**
 * An impulse has come up its roots to its foot: it wakes all the way at
 * once.
 * @param {Object} inst - Thorn shooter inst
 */
export function rouse(inst) {
  inst.hidden || inst.dry >= 0 || (inst.awake = 1)
}

/**
 * Whether it has withered (or is withering: see WITHER).
 * @param {Object} inst - Thorn shooter inst
 * @returns {boolean}
 */
export function isWithered(inst) {
  return inst.dry >= 0
}

/**
 * The others' fangs stuck in it, to be kept (cfg.fangs).
 * @param {Object} inst - Thorn shooter inst
 * @returns {Array<Array<number>>}
 */
export function fangsOf(inst) {
  return inst.fangs.map(fang => KEPT.map(key => Math.round(fang[key] * KEPT_STEPS) / KEPT_STEPS))
}

/**
 * Its stalk's joints once it stands withered, its foot first: a dry stick.
 * @param {Object} inst - Thorn shooter inst
 * @returns {Array<{x: number, y: number}>|null} World points; null while it lives (or is hidden)
 */
export function dryStalk(inst) {
  return inst.dry >= 1 && !inst.hidden ? inst.pts : null
}

/**
 * How far it has dried: 0 living … 1 withered (the root it grows from
 * dries with it: cave-stalk-roots.js setDry).
 * @param {Object} inst - Thorn shooter inst
 * @returns {number}
 */
export function dryness(inst) {
  return Math.max(0, inst.dry)
}
//
// No stone, no body that hides a fang (cfg.isStone, cfg.bodyOf not given).
//
function never() {
  return false
}
function newGroup(members) {
  return { members, t: -1, ready: READY, prey: null, onHero: false, arrivals: [], clock: 0, shots: new WeakMap() }
}
//
// The group's prey (see the header): the hero if any of them may shoot at
// him, else the one it had while one of them still may, else the nearest
// any of them may shoot at — never one where it was shot at before (see
// STILL_R), nor any but the hero while he is between them (see BETWEEN_UP);
// null: none.
//
function pickPrey(group) {
  let best = null
  let hero = null
  let kept = null
  group.members.forEach(inst => {
    for (let i = 0; i < inst.aroundN; i++) {
      const at = inst.around[i]
      if (!mayAimAt(inst, at) || wasShotThere(group, at)) continue
      at.hero && (hero = at)
      at.who === group.prey && (kept = at)
      best = !best || at.d < best.d ? at : best
    }
  })
  const waits = !hero && isHeroBetween(group)
  group.prey = waits ? null : (hero ?? kept ?? best)?.who ?? null
  const onHero = waits || Boolean(hero)
  onHero && !group.onHero && breakOff(group)
  group.onHero = onHero
}
//
// Whether the hero is between two living ones of the group (see BETWEEN_UP).
//
function isHeroBetween({ members }) {
  let at = null
  let before = false
  let past = false
  let top = Infinity
  let bottom = -Infinity
  for (const inst of members) at ??= inst.dry < 0 ? heroAbout(inst) : null
  if (!at) return false
  for (const inst of members) {
    if (inst.hidden || inst.dry >= 0) continue
    inst.x < at.x ? (before = true) : (past = true)
    top = Math.min(top, inst.y)
    bottom = Math.max(bottom, inst.y)
  }
  return before && past && at.y >= top - BETWEEN_UP && at.y <= bottom + BETWEEN_DOWN
}
//
// The hero where one of them has him about; null: he is not.
//
function heroAbout(inst) {
  for (let i = 0; i < inst.aroundN; i++) if (inst.around[i].hero) return inst.around[i]
  return null
}
//
// A volley being drawn back is given up: they take a new aim first.
//
function breakOff(group) {
  group.t = -1
  for (const inst of group.members) inst.readyT = -1
}
//
// Whether it may shoot at what is about at `at`: within SHOOT_R px of its
// foot, no nearer its cup than MIN_SHOT px, in the open — the hero, while
// it hurries at him (see HURRY_R), however near its cup he is (heroWithin
// has seen to the open: it never sees him through the soil, a floor or a
// platform between, and so never shoots at him there).
//
function mayAimAt(inst, at) {
  const tip = inst.tip
  if (at.d > SHOOT_R || kinInWay(inst, at)) return false
  if (at.hero && inst.close) return true
  return Math.hypot(at.x - tip.x, at.y - tip.y) >= MIN_SHOT && inst.isClear(tip.x, tip.y, at.x, at.y)
}
//
// Whether a fang from its cup at what is about at `at` (led by its pace as
// shoot leads it) would go through a living plant of its group: see
// KIN_PAD (a withering one is not counted: it is struck already).
//
function kinInWay(inst, at) {
  const members = inst.group.members
  if (members.length < 2) return false
  const tip = inst.tip
  const dx = at.x + at.vx * at.d / THORN_SPEED - tip.x
  const dy = at.y - tip.y
  const far = Math.hypot(dx, dy) || 1
  const len = at.hero ? far : FLY_MOST
  inst.rayEnd.x = tip.x + dx / far * len
  inst.rayEnd.y = tip.y + dy / far * len
  for (let i = 0; i < members.length; i++) {
    const other = members[i]
    if (other !== inst && !other.hidden && other.dry < 0 && isOnRay(other, tip, inst.rayEnd)) return true
  }
  return false
}
//
// Whether a plant's neck, its cup or an eye's bulb lies within KIN_PAD px
// of a line segment.
//
function isOnRay(inst, from, to) {
  const pts = inst.pts
  for (let i = 1; i <= SEGMENTS; i++) {
    if (toSegment(pts[i].x, pts[i].y, from, to) <= halfAt(inst, i) + HIT_PAD + KIN_PAD) return true
  }
  const tip = inst.tip
  const end = cupEndOf(inst)
  const wide = CUP_W * inst.scale * HALF + HIT_PAD + KIN_PAD
  if (toSegment(tip.x, tip.y, from, to) <= wide || toSegment(end.x, end.y, from, to) <= wide) return true
  return inst.eyes.some(eye => toSegment(eye.ball.x, eye.ball.y, from, to) <= eye.ball.r + HIT_PAD + KIN_PAD)
}
//
// The hero, if he is about within r px of its foot (see HURRY_R) and in
// the open from its cup (nothing solid between: a stone lying on the soil
// is none); null: he is not.
//
function heroWithin(inst, r) {
  for (let i = 0; i < inst.aroundN; i++) {
    const at = inst.around[i]
    if (at.hero && at.d <= r && inst.isClear(inst.tip.x, inst.tip.y, at.x, at.y)) return at
  }
  return null
}
//
// The hero past it on the side it guards (cfg.guard), within its shot;
// null: not.
//
function heroPast(inst) {
  const at = inst.guard ? heroWithin(inst, SHOOT_R) : null
  return at && (at.x - inst.x) * inst.guard > 0 ? at : null
}
function isClose(inst) {
  return inst.close
}
function isPast(inst) {
  return inst.past
}
//
// Where its volley goes now, kept as what it shoots at was last shot at
// (see STILL_R; never the hero).
//
function noteShot(group) {
  const at = aboutOf(group, group.prey)
  if (!at || at.hero) return
  const shot = group.shots.get(at.who) ?? { x: 0, y: 0, at: 0 }
  shot.x = at.x
  shot.y = at.y
  shot.at = group.clock
  group.shots.set(at.who, shot)
}
//
// Whether what is about at `at` was last shot at there (see STILL_R).
//
function wasShotThere(group, at) {
  const shot = at.hero ? null : group.shots.get(at.who)
  return Boolean(shot) && group.clock - shot.at <= SHUN_FOR && Math.hypot(at.x - shot.x, at.y - shot.y) <= STILL_R
}
//
// What is about any of the group as `who`; null: not about any of them.
//
function aboutOf(group, who) {
  if (!who) return null
  for (const inst of group.members) {
    for (let i = 0; i < inst.aroundN; i++) if (inst.around[i].who === who) return inst.around[i]
  }
  return null
}
//
// Whether it may shoot at its group's prey now (where that is written to
// inst.target).
//
function canShoot(inst, prey) {
  if (!prey) return false
  for (let i = 0; i < inst.aroundN; i++) {
    const at = inst.around[i]
    if (at.who !== prey) continue
    inst.target.x = at.x
    inst.target.y = at.y
    inst.target.vx = at.vx
    inst.target.hero = at.hero
    return mayAimAt(inst, at)
  }
  return false
}
//
// Where it would aim now (see LEAN): at its prey from up its neck, led by
// its pace over the fang's flight there; else its cup hanging to its
// side. Its bend swung after that on its spring (see BEND_STIFF).
//
function aim(inst, dt) {
  const watching = inst.seen && inst.awake > HALF
  if (watching) {
    const t = inst.target
    const fromY = inst.y - SEGMENTS * inst.segLen * AIM_FROM
    const x = t.x + t.vx * Math.hypot(t.x - inst.x, t.y - fromY) / THORN_SPEED
    const across = (x - inst.x) * inst.side
    across < -SIDE_DEAD && (inst.side = -inst.side)
    turnLean(inst, dt)
    inst.aimBend = bendAt(inst, x, t.y)
    inst.want = UP + leanOf(inst) * LEAN + inst.aimBend
  } else {
    turnLean(inst, dt)
    inst.want = restAim(inst)
    inst.aimBend = bendFor(inst, inst.want)
  }
  const stiff = inst.close ? BEND_STIFF_CLOSE : BEND_STIFF
  const most = inst.close ? BEND_SPEED_CLOSE : BEND_SPEED
  inst.bendV += ((inst.aimBend - inst.bend) * stiff - inst.bendV * BEND_DAMP) * dt
  inst.bendV = Math.max(-most, Math.min(most, inst.bendV))
  inst.bend = Math.max(-BEND_MOST, Math.min(BEND_MOST, inst.bend + inst.bendV * dt))
}
//
// Its lean going over to the side it leans to (see LEAN_TURN).
//
function turnLean(inst, dt) {
  const step = LEAN_TURN * 2 * dt
  inst.lean += Math.max(-step, Math.min(step, inst.side - inst.lean))
}
//
// How far it leans to its right now (-1 … 1), eased at both ends of a
// turn over.
//
function leanOf(inst) {
  const u = (inst.lean + 1) * HALF
  return (u * u * (3 - 2 * u)) * 2 - 1
}
//
// The bend that heads its cup at a point from where that bend puts the
// cup (its pose unswayed): of AIM_SCAN + 1 bends tried, the ones whose cup
// heads there (between two tried, where the miss changes its sign), the
// one nearest the bend it aims with now; none doing it (the point by its
// neck), the one whose cup heads nearest there.
//
function bendAt(inst, x, y) {
  let best = NaN
  let near = Infinity
  let closest = 0
  let least = Infinity
  let lastB = 0
  let lastE = NaN
  const scan = scanOf(inst)
  for (let n = 0; n <= AIM_SCAN; n++) {
    const b = triedAt(n)
    const dx = x - inst.x - scan.x[n]
    const dy = y - inst.y - scan.y[n]
    const e = Math.atan2(dy * scan.cos[n] - dx * scan.sin[n], dx * scan.cos[n] + dy * scan.sin[n])
    Math.abs(e) < least && (least = Math.abs(e), closest = b)
    if (n > 0 && Math.sign(e) !== Math.sign(lastE) && Math.abs(e - lastE) < Math.PI) {
      const zero = lastB + (b - lastB) * lastE / (lastE - e)
      Math.abs(zero - inst.aimBend) < near && (near = Math.abs(zero - inst.aimBend), best = zero)
    }
    lastB = b
    lastE = e
  }
  return Number.isNaN(best) ? closest : best
}
function triedAt(n) {
  return -BEND_MOST + 2 * BEND_MOST * n / AIM_SCAN
}
//
// Where its top lies off its foot and heads with each bend tried, its pose unswayed and
// not drawn back (as pose lays it): laid anew only as its lean changes, for its aim is looked for
// every frame.
//
function scanOf(inst) {
  const { scan } = inst
  const lean = leanOf(inst)
  if (scan.lean === lean) return scan
  scan.lean = lean
  const from = UP + lean * LEAN
  for (let n = 0; n <= AIM_SCAN; n++) {
    const bend = triedAt(n)
    let x = 0
    let y = 0
    let a = from
    for (let i = 1; i <= SEGMENTS; i++) {
      a = from - lean * S_BOW * NECK_BOW[i] + bend * NECK_CURL[i]
      x += Math.cos(a) * inst.segLen
      y += Math.sin(a) * inst.segLen
    }
    scan.x[n] = x
    scan.y[n] = y
    scan.cos[n] = Math.cos(a)
    scan.sin[n] = Math.sin(a)
  }
  return scan
}
function restAim(inst) {
  return DOWN - inst.side * REST_AIM
}
//
// The bend that heads its top `want`: the shorter turn from its lean's
// way to there — but one more than a right angle always round toward its
// side (so an aim straight down never flips it over its top from one
// frame to the next) —, BEND_MOST at the most.
//
function bendFor(inst, want) {
  const from = UP + leanOf(inst) * LEAN
  const turn = Math.atan2(Math.sin(want - from), Math.cos(want - from))
  const round = turn * inst.side < 0 && Math.abs(turn) > RIGHT_ANGLE ? turn + inst.side * Math.PI * 2 : turn
  return Math.max(-BEND_MOST, Math.min(BEND_MOST, round))
}
//
// Whether it may shoot now: wide awake, its fang grown, something to
// shoot at (and aimed at it: isAimed).
//
function mayShoot(inst) {
  return inst.seen && inst.dry < 0 && inst.awake >= 1 && isGrown(inst)
}
function isAimed(inst) {
  const off = Math.atan2(Math.sin(inst.tip.a - inst.want), Math.cos(inst.tip.a - inst.want))
  return mayShoot(inst) && Math.abs(off) <= (inst.close ? AIM_TOL_CLOSE : AIM_TOL)
}
function isGrown(inst) {
  return inst.grow >= 1
}
//
// A volley's end: each of them drawn back shoots (`arrivals`: when its
// fangs reach the prey, s after the shot).
//
function volley(group) {
  group.t = -1
  group.arrivals.length = 0
  noteShot(group)
  group.members.forEach(inst => {
    inst.readyT >= 0 && shoot(inst, group.arrivals)
    inst.readyT = -1
  })
}
//
// The shot: the fang off its cup (from where it lay in it) straight at
// its prey, led by its pace, coming to it apart from the volley's other
// fangs (`arrivals`, see ARRIVE_GAP); the cup jerked open and on after
// it, a new fang to grow; the level told where it flies to (onShoot).
//
function shoot(inst, arrivals) {
  const tip = inst.tip
  const t = inst.target
  const far = Math.hypot(t.x - tip.x, t.y - tip.y)
  const when = arrivalApart(arrivals, far / (THORN_SPEED * (1 + (inst.rng() * 2 - 1) * THORN_SPEED_SPREAD)))
  const speed = Math.max(THORN_SPEED * THORN_SLOWEST, far / when)
  arrivals.push(when)
  arrivals.sort(byTime)
  const aimX = t.x + t.vx * far / speed
  const a = Math.atan2(t.y - tip.y, aimX - tip.x)
  const on = CUP_LEN * THORN_IN * inst.scale + THORN_LEN * inst.scale
  inst.thorns.push({ atHero: t.hero, x: tip.x + Math.cos(a) * on, y: tip.y + Math.sin(a) * on, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, speed, a, flown: 0, stuck: -1, fade: 1, gone: false, carrier: null, loose: false, dx: 0, dy: 0, spans: null, framed: false, la: 0, entry: -1 })
  keepFew(inst)
  inst.grow = 0
  inst.spent = !t.hero
  inst.recoil = SNAP
  inst.opening = GAPE
  inst.onShoot?.(tip.x, tip.y, aimX, t.y)
}
//
// Drawn back while it gets ready, jerked on after a shot and its cup's
// mouth opened (both easing away): its head and its mouth going after
// that on their springs (see SNAP_STIFF).
//
function recoilOn(inst, dt) {
  const ease = Math.min(1, dt * PULL_EASE)
  inst.recoil -= inst.recoil * ease
  inst.opening -= inst.opening * ease
  const drawn = inst.readyT >= 0 ? inst.readyT / inst.group.ready : -inst.recoil
  inst.pullV += ((drawn - inst.pull) * SNAP_STIFF - inst.pullV * SNAP_DAMP) * dt
  inst.pull += inst.pullV * dt
  inst.gapeV += ((inst.opening - inst.gape) * SNAP_STIFF - inst.gapeV * SNAP_DAMP) * dt
  inst.gape += inst.gapeV * dt
}
//
// When a fang flying `when` s would come to its prey, put off past every
// other of its volley's (`arrivals`, soonest first) it would come too
// close to (ARRIVE_GAP).
//
function arrivalApart(arrivals, when) {
  let at = when
  for (let i = 0; i < arrivals.length; i++) Math.abs(at - arrivals[i]) < ARRIVE_GAP && (at = arrivals[i] + ARRIVE_GAP)
  return at
}
function byTime(a, b) {
  return a - b
}
//
// A fang on its way, straight on (its tip leading), till it hits something
// (it bursts: shatter — in another plant it stays: lodgeInPlant; in a
// grasshopper or a woodlouse on its back too: lodge, carried along while that lies dead or dying, then let
// go to fade out), goes into the soil (stuck there for good: stick; a
// stone on it it flies on behind) or has flown too far (fading out).
//
function fly(inst, thorn, dt) {
  if (thorn.carrier && isCarried(thorn.carrier)) return carry(thorn)
  thorn.carrier && (thorn.carrier = null, thorn.loose = true)
  if (thorn.stuck >= 0) {
    if (thorn.flown <= FLY_MOST && !thorn.loose) return
    thorn.stuck += dt
    thorn.fade = 1 - thorn.stuck / FADE
    thorn.gone = thorn.fade <= 0
    return
  }
  thorn.x += thorn.vx * dt
  thorn.y += thorn.vy * dt
  thorn.flown += thorn.speed * dt
  const hit = inst.strike(thorn.x, thorn.y, thorn.a)
  if (hit && typeof hit === 'object') return lodge(inst, thorn, hit)
  if (hit) return shatter(inst, thorn)
  const plant = plantHit(inst, thorn, dt)
  if (plant && !thorn.atHero) return shatter(inst, thorn)
  if (plant) {
    lodgeInPlant(inst, plant, thorn)
    return wither(plant)
  }
  if (isInSoil(inst, thorn.x, thorn.y)) return stick(inst, thorn, dt)
  thorn.flown > FLY_MOST && (thorn.stuck = 0)
}
//
// Whether a point is in the soil a fang sticks in (not in a stone lying
// on it).
//
function isInSoil(inst, x, y) {
  return inst.isSolid(x, y) && !inst.isStone(x, y)
}
//
// A fang gone into the soil: its tip DIG of its length in past the edge
// it crossed this frame (see ENTRY_HALVINGS) — as far in as soil goes
// along its way —, stuck there for good — what of it shows read once (its
// tip on in the soil hidden).
//
function stick(inst, thorn, dt) {
  let outX = thorn.x - thorn.vx * dt
  let outY = thorn.y - thorn.vy * dt
  let inX = thorn.x
  let inY = thorn.y
  for (let i = 0; i < ENTRY_HALVINGS; i++) {
    const x = (outX + inX) * HALF
    const y = (outY + inY) * HALF
    const deeper = isInSoil(inst, x, y)
    inX = deeper ? x : inX
    inY = deeper ? y : inY
    outX = deeper ? outX : x
    outY = deeper ? outY : y
  }
  const dig = THORN_LEN * inst.scale * DIG
  const c = Math.cos(thorn.a)
  const s = Math.sin(thorn.a)
  let depth = 0
  while (depth + SPAN_STEP <= dig && isInSoil(inst, inX + c * (depth + SPAN_STEP), inY + s * (depth + SPAN_STEP))) depth += SPAN_STEP
  thorn.x = inX + c * depth
  thorn.y = inY + s * depth
  thorn.stuck = 0
  thorn.spans = inst.spans.slice(0, openSpans(inst, thorn))
  inst.onStick?.(inX, inY)
}
//
// A lodged fang moved with its carrier: by the offset it was lodged at —
// or, a carrier with a frame of its own (a grasshopper turning over as it
// dies), in that frame, so the fang turns with the body it is in.
//
function carry(thorn) {
  const c = thorn.carrier
  if (!thorn.framed) {
    thorn.x = c.x + thorn.dx
    thorn.y = c.y + thorn.dy
    return
  }
  thorn.x = c.x + c.hx * thorn.dx + c.gx * thorn.dy
  thorn.y = c.y + c.hy * thorn.dx + c.gy * thorn.dy
  const lc = Math.cos(thorn.la)
  const ls = Math.sin(thorn.la)
  thorn.a = Math.atan2(c.hy * lc + c.gy * ls, c.hx * lc + c.gx * ls)
}
//
// A fang gone into what strike gave back (a grasshopper, a woodlouse on
// its back): it stays in it run through it — its tip on along its flight
// till LODGE_PAST of its length past the body's middle (never back); in a
// body that hides it (bodyOf) BODY_IN of its length past where its line
// goes into that body —, carried along with it from then on.
//
function lodge(inst, thorn, carrier) {
  const c = Math.cos(thorn.a)
  const s = Math.sin(thorn.a)
  const len = THORN_LEN * inst.scale
  const hides = inst.bodyOf(carrier, inst.body)
  hides && aimInto(thorn, inst.body, c, s)
  const chord = hides ? chordOf(inst.chord, inst.body, thorn.x, thorn.y, c, s) : null
  const into = chord ? chord.near : NaN
  const deep = chord ? lodgeDepth(carrier, chord, len) : 0
  const on = Number.isNaN(into) ? Math.max(0, (carrier.x - thorn.x) * c + (carrier.y - thorn.y) * s + len * LODGE_PAST) : into + deep
  thorn.carrier = carrier
  thorn.dx = thorn.x + c * on - carrier.x
  thorn.dy = thorn.y + s * on - carrier.y
  thorn.stuck = 0
  thorn.entry = Number.isNaN(into) ? -1 : deep
  if (carrier.hx === undefined) return
  const ox = thorn.dx
  const oy = thorn.dy
  thorn.framed = true
  thorn.dx = ox * carrier.hx + oy * carrier.hy
  thorn.dy = ox * carrier.gx + oy * carrier.gy
  thorn.la = Math.atan2(c * carrier.gx + s * carrier.gy, c * carrier.hx + s * carrier.hy)
}
//
// How far in past a body's edge a fang goes (see BODY_IN): its tip kept in
// it, or — run through (a grasshopper to lie on its back) — LODGE_OUT px out
// of its far side.
//
function lodgeDepth(carrier, chord, len) {
  const thick = chord.far - chord.near
  return carrier.runThrough ? Math.min(len, thick + LODGE_OUT) : Math.min(len * BODY_IN, thick * LODGE_CHORD)
}
//
// A fang that only grazed a body moved aside, so that its line goes in no
// farther than LODGE_OFF of the body's half width off its middle (a strike
// counts from a little way off: flying by over its back, the whole fang
// lay on top of it).
//
function aimInto(thorn, body, c, s) {
  const off = (body.y - thorn.y) * c - (body.x - thorn.x) * s
  const turn = Math.atan2(s, c) - body.a
  const most = Math.hypot(body.rx * Math.sin(turn), body.ry * Math.cos(turn)) * LODGE_OFF
  const by = off - Math.max(-most, Math.min(most, off))
  thorn.x -= s * by
  thorn.y += c * by
}
//
// Where a line (from x, y along c, s; back of it: below 0) goes into a body
// (an ellipse, see isInBody) and out of it again — how far along it, written
// to out as near and far; NaN: it misses it.
//
function chordOf(out, body, x, y, c, s) {
  const bc = Math.cos(body.a)
  const bs = Math.sin(body.a)
  const px = ((x - body.x) * bc + (y - body.y) * bs) / body.rx
  const py = ((y - body.y) * bc - (x - body.x) * bs) / body.ry
  const dx = (c * bc + s * bs) / body.rx
  const dy = (s * bc - c * bs) / body.ry
  const a = dx * dx + dy * dy
  const b = px * dx + py * dy
  const disc = b * b - a * (px * px + py * py - 1)
  const root = Math.sqrt(Math.max(0, disc))
  out.near = disc < 0 ? NaN : (-b - root) / a
  out.far = disc < 0 ? NaN : (-b + root) / a
  return out
}
//
// Whether a fang's carrier still holds it: dead or dying, and still in the
// world (a grasshopper come alive again, a woodlouse eaten, let it go).
//
function isCarried(carrier) {
  return Boolean(carrier.dead || carrier.dying) && carrier.live !== false
}
//
// The fangs left stuck (in the soil, in a grasshopper) no more than
// THORNS_KEPT: the oldest let go.
//
function keepFew(inst) {
  let stuck = 0
  for (let i = 0; i < inst.thorns.length; i++) inst.thorns[i].stuck >= 0 && stuck++
  if (stuck <= THORNS_KEPT) return
  const oldest = inst.thorns.findIndex(thorn => thorn.stuck >= 0)
  oldest >= 0 && inst.thorns.splice(oldest, 1)
}
//
// The plant of its group (not itself) a fang's tip is in now or was half a
// frame back (see HIT_PAD); null: none.
//
function plantHit(inst, thorn, dt) {
  const members = inst.group.members
  const backX = thorn.x - thorn.vx * dt * HALF
  const backY = thorn.y - thorn.vy * dt * HALF
  for (let i = 0; i < members.length; i++) {
    const other = members[i]
    if (other !== inst && !other.hidden && (hitsPlant(other, thorn.x, thorn.y) || hitsPlant(other, backX, backY))) return other
  }
  return null
}
//
// A fang gone into another plant for good: where on it — by the frame of what
// it hit (baseOf), so it goes with that —, how it is turned there and how deep
// it lies in it.
//
function lodgeInPlant(inst, plant, thorn) {
  thorn.gone = true
  const len = THORN_LEN * inst.scale
  const { part, i } = nearestPart(plant, thorn.x, thorn.y)
  const base = baseOf(plant, part, i)
  const turn = thorn.a - base.a
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const dx = thorn.x - base.x
  const dy = thorn.y - base.y
  const along = dx * Math.cos(base.a) + dy * Math.sin(base.a)
  const aside = dy * Math.cos(base.a) - dx * Math.sin(base.a)
  const way = part === PART.EYE ? intoEye(plant.eyes[i].ball.r, along, aside, c, s) : intoStem(plant, part, i, along, aside, c, s)
  plant.fangs.push({ part, i, along: way.along, aside: way.aside, turn, depth: len * PLANT_IN, len })
  plant.fangs.length > FANGS_MOST && plant.fangs.shift()
  inst.onStick?.(thorn.x, thorn.y)
  plant.onLodge?.()
}
//
// A fang given back as it was kept (fangsOf) — as deep as they go in now: those kept
// before lay shallower.
//
function keptFang(kept) {
  const fang = Object.fromEntries(KEPT.map((key, i) => [key, kept[i]]))
  fang.depth = fang.len * PLANT_IN
  return fang
}
//
// Where a fang's line goes into an eye's bulb `r` px round (by its middle).
//
function intoEye(r, along, aside, c, s) {
  const off = Math.max(-r * EYE_OFF, Math.min(r * EYE_OFF, aside * c - along * s))
  const back = Math.sqrt(r * r - off * off)
  return { along: -c * back - s * off, aside: -s * back + c * off }
}
//
// The same for a neck or a cup: a strip as wide as it is there, gone into by
// the side the fang comes from.
//
function intoStem(plant, part, i, along, aside, c, s) {
  const isNeck = part === PART.NECK
  const half = isNeck ? halfAt(plant, i) : CUP_W * plant.scale * HALF * CUP_SOLID
  const across = (s < 0 ? -1 : 1) * Math.max(LODGE_SLANT, Math.abs(s))
  const edge = across > 0 ? -half : half
  const least = isNeck ? -plant.segLen : 0
  const most = isNeck ? plant.segLen : CUP_LEN * plant.scale
  return { along: Math.max(least, Math.min(most, along + (edge - aside) / across * c)), aside: edge }
}
//
// Which part of a plant a point lies deepest in, or nearest to: a joint of its
// neck, its cup, an eye.
//
function nearestPart(inst, x, y) {
  let best = { part: PART.NECK, i: 1 }
  let least = Infinity
  const offer = (part, i, d) => d < least && (least = d, best = { part, i })
  for (let i = 1; i <= SEGMENTS; i++) offer(PART.NECK, i, toSegment(x, y, inst.pts[i - 1], inst.pts[i]) - halfAt(inst, i))
  offer(PART.CUP, 0, toSegment(x, y, inst.tip, cupEndOf(inst)) - CUP_W * inst.scale * HALF)
  inst.eyes.forEach((eye, i) => offer(PART.EYE, i, Math.hypot(x - eye.ball.x, y - eye.ball.y) - eye.ball.r))
  return best
}
//
// Where a part of the plant is now, the way it runs (an eye's bulb never
// turns) and how far it has shrivelled there (written to inst.base).
//
function baseOf(inst, part, i) {
  const { base, pts, tip } = inst
  const at = part === PART.NECK ? pts[i] : part === PART.CUP ? tip : inst.eyes[i].ball
  base.x = at.x
  base.y = at.y
  base.a = part === PART.NECK ? Math.atan2(at.y - pts[i - 1].y, at.x - pts[i - 1].x) : part === PART.CUP ? tip.a : 0
  base.shrink = part === PART.NECK ? inst.shrivel[i] : 1
  return base
}
//
// Half its neck's width at a joint.
//
function halfAt(inst, i) {
  return (inst.wBase + (inst.wTip - inst.wBase) * i / SEGMENTS) * HALF
}
//
// The far end of its cup's middle line.
//
function cupEndOf(inst) {
  const cup = CUP_LEN * inst.scale
  inst.cupEnd.x = inst.tip.x + Math.cos(inst.tip.a) * cup
  inst.cupEnd.y = inst.tip.y + Math.sin(inst.tip.a) * cup
  return inst.cupEnd
}
//
// Whether a point is in a plant: its neck (as wide as it is there), its
// cup or an eye's bulb (HIT_PAD px round them too).
//
function hitsPlant(inst, x, y) {
  const pts = inst.pts
  for (let i = 1; i <= SEGMENTS; i++) {
    if (toSegment(x, y, pts[i - 1], pts[i]) <= halfAt(inst, i) + HIT_PAD) return true
  }
  if (toSegment(x, y, inst.tip, cupEndOf(inst)) <= CUP_W * inst.scale * HALF + HIT_PAD) return true
  return inst.eyes.some(eye => Math.hypot(x - eye.ball.x, y - eye.ball.y) <= eye.ball.r + HIT_PAD)
}
//
// Struck by a fang: it begins to wither, and the rest of its group after
// it down their root (see WITHER_SPREAD).
//
function wither(inst) {
  if (inst.dry >= 0) return
  inst.dry = 0
  inst.dryIn = -1
  inst.readyT = -1
  inst.paint = dryPaint(inst)
  inst.group.members.forEach(other => other.dry < 0 && other.dryIn < 0 && (other.dryIn = WITHER_SPREAD))
  inst.onWither?.()
}
//
// Its withering on: the root's word come (dryIn), it begins; drying, its
// colours on toward the dry one.
//
function dryOn(inst, dt) {
  if (inst.dryIn >= 0) {
    inst.dryIn -= dt
    inst.dryIn < 0 && wither(inst)
  }
  if (inst.dry < 0 || inst.dry >= 1) return
  inst.dry = Math.min(1, inst.dry + dt / WITHER)
  tintDry(inst)
  shrivel(inst)
}
//
// Its neck pinched in as far as it has dried (see PINCHES).
//
function shrivel(inst) {
  const dried = inst.dry * inst.dry * (3 - 2 * inst.dry)
  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS
    let take = 0
    inst.pinches.forEach(p => (take = Math.max(take, p.depth * Math.exp(-(((u - p.at) / PINCH_SPAN) ** 2)))))
    inst.shrivel[i] = 1 - take * dried
  }
}
//
// Its cracks laid out (see DryCracks): once, the first time it dries, each
// eye's bulb and ball from a seed of its own.
//
function layCracks(inst) {
  inst.cracks = DryCracks.create(inst.seed + CRACK_SEED_STALK, STALK_CRACKS)
  inst.eyes.forEach((eye, i) => (eye.ball.cracks = {
    bulb: DryCracks.create(inst.seed + CRACK_SEED_EYE + i * 2, DryCracks.BULB_PLAN),
    ball: DryCracks.create(inst.seed + CRACK_SEED_EYE + i * 2 + 1, DryCracks.BALL_PLAN)
  }))
}
//
// Its own colours to dry (copies of its living ones, tinted as far as it
// has dried).
//
function dryPaint(inst) {
  inst.cracks || layCracks(inst)
  inst.paint = Object.fromEntries(Object.entries(inst.colors).map(([key, c]) => [key, inst.k.rgb(c.r, c.g, c.b)]))
  tintDry(inst)
  return inst.paint
}
//
// Each of its colours DRY_MIX of the way (as far as it has dried) to the
// dry colour at that colour's own lightness: dark stays dark, light light.
//
function tintDry(inst) {
  const mix = DRY_MIX * inst.dry
  for (const key in inst.colors) dryTone(inst.colors[key], inst.dryTo, mix, inst.paint[key])
  StalkLeaf.setDry(inst.leaves, inst.dryTo, mix)
}
//
// A fang burst where it hit: gone, its splinters flying off (see SHARDS).
//
function shatter(inst, thorn) {
  thorn.gone = true
  const rng = inst.rng
  const len = THORN_LEN * inst.scale
  for (let i = 0; i < SHARDS; i++) {
    const along = rng()
    const a = rng() * Math.PI * 2
    const speed = SHARD_SPEED + rng() * SHARD_SPEED_RANGE
    inst.shards.push({
      x: thorn.x - Math.cos(thorn.a) * len * along,
      y: thorn.y - Math.sin(thorn.a) * len * along,
      vx: Math.cos(a) * speed + thorn.vx * SHARD_ON,
      vy: Math.sin(a) * speed + thorn.vy * SHARD_ON,
      a: rng() * Math.PI * 2,
      spin: (rng() * 2 - 1) * SHARD_SPIN,
      len: (SHARD_LEN + rng() * SHARD_LEN_RANGE) * inst.scale,
      life: SHARD_LIFE + rng() * SHARD_LIFE_RANGE,
      t: 0
    })
  }
}
function flyShard(shard, dt, fall) {
  shard.t += dt
  shard.vy += fall * dt
  shard.x += shard.vx * dt
  shard.y += shard.vy * dt
  shard.a += shard.spin * dt
}
//
// Its neck's joints: from its foot straight up leaning its aim's way,
// bowed the other way low down (S_BOW), bent over toward its top (less as
// it is drawn back), swaying; its top and the way it heads (inst.tip).
//
function pose(inst) {
  const pts = inst.pts
  const bend = inst.bend - Math.max(-1, Math.min(1, inst.bend / BEND_SOFT)) * DRAW_BACK * inst.pull
  const lean = leanOf(inst)
  const from = UP + lean * LEAN
  pts[0].x = inst.x
  pts[0].y = inst.y
  let a = from
  for (let i = 1; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS
    a = from - lean * S_BOW * NECK_BOW[i] + bend * NECK_CURL[i] + SWAY * u * Math.sin(inst.time * SWAY_SPEED - i * SWAY_LAG) + inst.brush.angle * u
    pts[i].x = pts[i - 1].x + Math.cos(a) * inst.segLen
    pts[i].y = pts[i - 1].y + Math.sin(a) * inst.segLen
  }
  inst.tip.x = pts[SEGMENTS].x
  inst.tip.y = pts[SEGMENTS].y
  inst.tip.a = a
}
//
// One of its eyes (see EYES): its stalk's points, its eyeball as
// addBulbEye takes it, its own wander and blink.
//
function makeEye(def, scale, rng) {
  return {
    def: { ...def, len: def.len * scale },
    pts: makePoints(EYE_SEGS),
    ball: { x: 0, y: 0, r: EYE_R * scale, lookX: 0, lookY: 0, pupilR: EYE_R * scale * PUPIL, close: 1, squint: 0, arm: 0, lit: { x: 0, y: 0, r: 0 }, way: UP, rim: { pool: makePoints(LID_POOL), run: [] } },
    at: { x: 0, y: 0, a: 0 },
    pick: 0,
    switchIn: rng() * SWITCH,
    wanderIn: rng() * WANDER,
    wanderA: rng() * Math.PI * 2,
    blinkIn: BLINK + rng() * BLINK_RANGE,
    blinkT: -1
  }
}
//
// An eye on its stalk off the main stalk, looking at what it watches (see
// SWITCH; else about), as open as it is awake (see EYE_LAG), blinking.
//
function updateEye(inst, eye, i, dt) {
  const at = pointOn(inst.pts, eye.def.at, eye.at)
  const n = EYE_SEGS
  const pts = eye.pts
  const from = at.a + eye.def.turn
  pts[0].x = at.x
  pts[0].y = at.y
  for (let j = 1; j <= n; j++) {
    const a = from + eye.def.bend * j / n
    pts[j].x = pts[j - 1].x + Math.cos(a) * eye.def.len / n
    pts[j].y = pts[j - 1].y + Math.sin(a) * eye.def.len / n
  }
  const ball = eye.ball
  ball.x = pts[n].x
  ball.y = pts[n].y
  ball.way = Math.atan2(pts[n].y - pts[n - 1].y, pts[n].x - pts[n - 1].x)
  look(inst, eye, dt)
  const open = Math.max(0, Math.min(1, (inst.awake - i * EYE_LAG) / (1 - (EYES.length - 1) * EYE_LAG)))
  ball.close = Math.max(1 - open, blinkOf(inst, eye, dt))
}
//
// Its pupil glides toward what it watches, else about (see LOOK_EASE);
// withering or withered, it stays where it was.
//
function look(inst, eye, dt) {
  if (inst.dry >= 0) return
  const ball = eye.ball
  eye.wanderIn -= dt
  eye.wanderIn <= 0 && (eye.wanderIn = WANDER + inst.rng() * WANDER_RANGE, eye.wanderA = inst.rng() * Math.PI * 2)
  eye.switchIn -= dt
  const due = eye.switchIn <= 0 || (eye.pick >= inst.aroundN && inst.aroundN > 0)
  due && switchEye(inst, eye)
  const shooting = inst.seen && (inst.readyT >= 0 || inst.pull < 0)
  const hero = inst.group.onHero ? heroAbout(inst) : null
  const picked = eye.pick < inst.aroundN ? inst.around[eye.pick] : null
  const at = shooting ? inst.target : hero ?? picked
  const a = at ? Math.atan2(at.y - ball.y, at.x - ball.x) : eye.wanderA
  const ease = Math.min(1, dt * LOOK_EASE)
  ball.lookX += (Math.cos(a) * ball.r * LOOK_FRAC - ball.lookX) * ease
  ball.lookY += (Math.sin(a) * ball.r * LOOK_FRAC - ball.lookY) * ease
}
//
// An eye turned to another of what is about (any of them, at random).
//
function switchEye(inst, eye) {
  eye.switchIn = SWITCH + inst.rng() * SWITCH_RANGE
  eye.pick = inst.aroundN > 0 ? Math.floor(inst.rng() * inst.aroundN) : 0
}
function blinkOf(inst, eye, dt) {
  if (eye.blinkT >= 0) {
    eye.blinkT += dt / BLINK_SEC
    eye.blinkT >= 1 && (eye.blinkT = -1, eye.blinkIn = BLINK + inst.rng() * BLINK_RANGE)
    return eye.blinkT >= 0 ? Math.sin(Math.PI * eye.blinkT) : 0
  }
  eye.blinkIn -= dt
  eye.blinkIn <= 0 && (eye.blinkT = 0)
  return 0
}
//
// The point `u` of the way up a stalk's joints and the way it runs there
// (written to out).
//
function pointOn(pts, u, out) {
  const at = u * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(at))
  const a = pts[i]
  const b = pts[i + 1]
  const f = at - i
  out.x = a.x + (b.x - a.x) * f
  out.y = a.y + (b.y - a.y) * f
  out.a = Math.atan2(b.y - a.y, b.x - a.x)
  return out
}
//
// The leaves standing up behind it; its eyes' stalks (their roots behind
// its own); its leaflets, its neck and vein; the rest of the
// leaves at its foot; the fang in its cup and
// the cup round it; its eyes; then the fangs in flight and the splinters
// — one batch, the leaves (pictures) between; a fading fang after it, each in a pass of its own.
//
function onDraw(inst) {
  if (inst.hidden) return
  inst.turn ? drawTurned(inst) : drawAll(inst)
}
//
// One that hangs, drawn turned over about its foot's line (cave-hang-shooter.js).
//
function drawTurned(inst) {
  const { k, turn } = inst
  k.pushTransform()
  k.pushTranslate(turn.at)
  k.pushScale(turn.over)
  drawAll(inst)
  k.popTransform()
}
function drawAll(inst) {
  isOutOfView(inst) || addPlant(inst)
  inst.thorns.forEach(thorn => thorn.fade >= 1 && addFlying(inst, thorn))
  inst.shards.forEach(shard => addShard(inst, shard))
  PolyBatch.flush(inst.batch, inst.k)
  inst.thorns.forEach(thorn => thorn.fade < 1 && drawFading(inst, thorn))
}
function addPlant(inst) {
  const { batch } = inst
  const colors = inst.paint
  const eyeW = EYE_STALK_W * inst.scale
  const eyeTip = EYE_STALK_TIP * inst.scale
  const dry = Math.max(0, inst.dry)
  Foot.addBladesBehind(inst.leaves, inst.foot)
  StalkLeaf.onDraw(inst.leaves)
  inst.eyes.forEach(eye => addStalk(batch, eye.pts, eyeW, eyeTip, colors, CONTOUR_PAD, LIGHT_FRAC))
  addLeaflets(inst.leaves, inst.pts, inst.wBase, inst.wTip, inst.leaflets, 1)
  drawLeaves(inst)
  addStalk(batch, inst.pts, inst.wBase, inst.wTip, colors, CONTOUR_PAD, LIGHT_FRAC, false, inst.dry > 0 ? inst.shrivel : null)
  addStalkVein(batch, inst.pts, inst.veinPts, inst.wBase, inst.wTip, STALK_VEIN, inst.seed, colors.stalkVein)
  dry > 0 && DryCracks.addStrip(batch, inst.cracks, dry, inst.pts, inst.wBase, inst.wTip, inst.shrivel, colors.contour, colors.stemLight)
  Foot.addBlades(inst.leaves, inst.foot)
  drawLeaves(inst)
  Foot.addCracks(batch, inst.foot, colors, dry)
  addCup(inst)
  inst.eyes.forEach(eye => addTuftLeaves(inst.leaves, eye.ball))
  drawLeaves(inst)
  inst.eyes.forEach(eye => {
    eye.ball.dry = dry
    addBulbEye(batch, eye.ball, colors, EYE_CONTOUR)
  })
  for (let i = 0; i < inst.fangs.length; i++) addLodged(inst, inst.fangs[i])
}
//
// The leaves gathered so far, over all that is queued so far.
//
function drawLeaves(inst) {
  PolyBatch.flush(inst.batch, inst.k)
  StalkLeaf.onDraw(inst.leaves)
}
//
// A fang stuck in it (see lodgeInPlant): all of the fang but what lies in the
// plant, its own contour alone where it goes in.
//
function addLodged(inst, fang) {
  const base = baseOf(inst, fang.part, fang.i)
  const c = Math.cos(base.a)
  const s = Math.sin(base.a)
  const aside = fang.aside * base.shrink
  const x = base.x + c * fang.along - s * aside
  const y = base.y + s * fang.along + c * aside
  const a = base.a + fang.turn
  const out = fang.len - fang.depth
  addPiece(inst, x - Math.cos(a) * out, y - Math.sin(a) * out, a, fang.len, 0, out, ENTRY_RIM)
}
//
// The cup at its top (see CALYX): the fang (as much as has grown, see
// THORN_W, white on a dried plant too) first, its root under the cup; then
// the cup over it — contoured, its body, its lit line.
//
function addCup(inst) {
  const { batch, tip, scale } = inst
  const colors = inst.paint
  const c = Math.cos(tip.a)
  const s = Math.sin(tip.a)
  const full = THORN_LEN * scale
  const len = full * grown(inst.grow)
  const cup = CUP_LEN * scale
  const wide = CUP_W * scale * (1 + inst.gape)
  const ox = tip.x - c * CUP_BACK * scale
  const oy = tip.y - s * CUP_BACK * scale
  len > 0 && addSpike(batch, ox + c * cup * THORN_IN, oy + s * cup * THORN_IN, tip.a, len, full * THORN_W * Math.sqrt(inst.grow), inst.colors)
  PolyBatch.addShape(batch, CALYX, CALYX_FAN, ox - c * CONTOUR_PAD, oy - s * CONTOUR_PAD, cup + CONTOUR_PAD * 2, wide + CONTOUR_PAD * 2, c, s, colors.contour)
  PolyBatch.addShape(batch, CALYX, CALYX_FAN, ox, oy, cup, wide, c, s, colors.stem)
  PolyBatch.addShape(batch, CALYX, CALYX_FAN, ox, oy, cup, wide * LIGHT_FRAC, c, s, colors.stemLight)
}
function grown(u) {
  return u * u * (3 - 2 * u)
}
//
// A fang in flight or stuck (its tip at x, y), as it left the cup — the
// pieces of it that show (see SPAN_STEP).
//
function addFlying(inst, thorn) {
  const len = THORN_LEN * inst.scale
  const view = inst.getView()
  if (thorn.x < view.left - len || thorn.x > view.right + len || thorn.y < view.top - len || thorn.y > view.bottom + len) return
  const spans = thorn.spans ?? inst.spans
  const n = thorn.spans ? thorn.spans.length : openSpans(inst, thorn)
  const c = Math.cos(thorn.a)
  const s = Math.sin(thorn.a)
  thorn.entry >= 0 && addWound(inst, thorn)
  for (let i = 0; i < n; i += 2) addPiece(inst, thorn.x - c * len, thorn.y - s * len, thorn.a, len, spans[i], spans[i + 1])
}
//
// The wound a lodged fang went in at (see WOUND_PAD): where it entered the
// body, `entry` px back from its tip.
//
function addWound(inst, thorn) {
  const r = woundOf(thorn.entry)
  const back = thorn.entry - r * WOUND_IN
  const x = thorn.x - Math.cos(thorn.a) * back
  const y = thorn.y - Math.sin(thorn.a) * back
  if (inst.isSolid(x - Math.cos(thorn.a) * (r + WOUND_RIM + 1), y - Math.sin(thorn.a) * (r + WOUND_RIM + 1))) return
  PolyBatch.addDisc(inst.batch, x, y, r + WOUND_RIM, inst.wound.rim)
  PolyBatch.addDisc(inst.batch, x, y, r, inst.wound.core)
}
//
// A wound's radius where a fang `depth` px back from its tip goes in.
//
function woundOf(depth) {
  return Math.max(WOUND_LEAST, Math.min(WOUND_MOST, THORN_W * HALF * depth + WOUND_PAD))
}
//
// The piece of a fang from `from` to `to` px along it from its root: the
// whole fang queued, every point of it past either end laid back onto
// that end (an end at its root or its tip left as it is); its contour, queued first, `rim` px on past `to`.
//
function addPiece(inst, x, y, a, len, from, to, rim = 0) {
  const batch = inst.batch
  const base = batch.count
  addSpike(batch, x, y, a, len, len * THORN_W, inst.colors)
  if (from <= 0 && to >= len) return
  const c = Math.cos(a)
  const s = Math.sin(a)
  const lo = from <= 0 ? -Infinity : from
  const hi = to >= len ? Infinity : to
  const body = (base + batch.count) / 2
  for (let i = base; i < batch.count; i++) {
    const p = batch.pts[i]
    const t = (p.x - x) * c + (p.y - y) * s
    const off = Math.min(0, t - lo) + Math.max(0, t - hi - (i < body ? rim : 0))
    p.x -= c * off
    p.y -= s * off
  }
}
//
// The pieces of a fang that show (written to inst.spans: from, to — px
// along it from its root — of each): not in the soil or a stone, nor in
// the body it is lodged in (bodyOf); how many numbers written.
//
function openSpans(inst, thorn) {
  const len = THORN_LEN * inst.scale
  const ray = inst.ray
  ray.c = Math.cos(thorn.a)
  ray.s = Math.sin(thorn.a)
  ray.x = thorn.x - ray.c * len
  ray.y = thorn.y - ray.s * len
  ray.body = Boolean(thorn.carrier) && inst.bodyOf(thorn.carrier, inst.body)
  const out = inst.spans
  let n = 0
  let from = isHidden(inst, 0) ? -1 : 0
  let last = 0
  while (last < len) {
    const at = Math.min(len, last + SPAN_STEP)
    const hidden = isHidden(inst, at)
    if (hidden && from >= 0) {
      n = addSpan(out, n, from, edgeOf(inst, last, at))
      from = -1
    }
    !hidden && from < 0 && (from = edgeOf(inst, last, at))
    last = at
  }
  return from >= 0 ? addSpan(out, n, from, len) : n
}
//
// A piece that shows written on (n numbers written; SPANS_MOST pieces at
// the most): how many numbers written now.
//
function addSpan(out, n, from, to) {
  if (n >= out.length) return n
  out[n] = from
  out[n + 1] = to
  return n + 2
}
//
// Where between two points along a fang (px from its root; one hidden,
// the other not) it goes from one to the other (see EDGE_HALVINGS).
//
function edgeOf(inst, a, b) {
  const hiddenA = isHidden(inst, a)
  for (let i = 0; i < EDGE_HALVINGS; i++) {
    const mid = (a + b) * HALF
    const same = isHidden(inst, mid) === hiddenA
    a = same ? mid : a
    b = same ? b : mid
  }
  return (a + b) * HALF
}
//
// Whether the point `t` px along the fang laid in inst.ray is hidden: in
// the soil or a stone, or in the body it is lodged in.
//
function isHidden(inst, t) {
  const ray = inst.ray
  const x = ray.x + ray.c * t
  const y = ray.y + ray.s * t
  return inst.isSolid(x, y) || (ray.body && isInBody(inst.body, x, y))
}
//
// A stuck fang fading out: drawn on its own at its opacity.
//
function drawFading(inst, thorn) {
  addFlying(inst, thorn)
  PolyBatch.flush(inst.batch, inst.k, thorn.fade)
}
//
// A splinter of a fang, shrinking away over its life.
//
function addShard(inst, shard) {
  const len = shard.len * (1 - shard.t / shard.life)
  if (len <= 0) return
  const c = Math.cos(shard.a)
  const s = Math.sin(shard.a)
  addSpike(inst.batch, shard.x - c * len * HALF, shard.y - s * len * HALF, shard.a, len, len * THORN_W * 2, inst.colors)
}
//
// Whether all of the plant lies out of sight.
//
function isOutOfView(inst) {
  const view = inst.getView()
  return inst.x + CULL_PAD < view.left || inst.x - CULL_PAD > view.right || inst.y - CULL_PAD > view.bottom || inst.y + CULL_PAD < view.top
}
