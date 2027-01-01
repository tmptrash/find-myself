import { CFG } from '../../../cfg.js'
import * as DreamBubble from '../../../components/dream-bubble.js'
import * as Hero from '../../../components/hero.js'
import * as WetHero from '../../../components/wet-hero.js'
import * as Sound from '../../../utils/sound.js'
import { TURN_LOUD } from '../../../utils/hero-foot-fx.js'
import * as CanvasBackdrop from '../../../utils/canvas-backdrop.js'
import * as TouchControls from '../../../utils/touch-controls.js'
import { set, get } from '../../../utils/progress.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as FadeLayer from '../../../utils/fade-layer.js'
import * as LakeSlide from '../../../utils/lake-slide.js'
import * as CaveBakes from './cave-bakes.js'
import { initTouchInput } from '../../../utils/touch-input.js'
import { goToMenuAfterAssets } from '../../../utils/lesson-assets.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { registerNativeTeardown, unregisterNativeTeardown } from '../../../utils/engine-switch.js'
import { bindBackToMenuKeys, releaseGamePhysicalKeys, isAnyKeyDown, getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Lantern from '../components/cave-lantern.js'
import * as Slug from '../components/cave-slug.js'
import * as Drip from '../components/cave-drip.js'
import * as Pool from './cave-pool.js'
import * as UpperLake from './cave-upper-lake.js'
import * as Platform from './cave-platform.js'
import * as Plants from './cave-plants.js'
import * as Fireflies from '../components/cave-fireflies.js'
import * as DeathFireflies from '../../../components/death-fireflies.js'
import * as BittenHero from '../../../components/bitten-hero.js'
import * as GlowPool from '../components/cave-glow-pool.js'
import * as Stink from '../components/cave-stink.js'
import * as PoolFumes from '../components/cave-pool-fumes.js'
import * as GlowShroom from '../components/cave-glow-shroom.js'
import * as PitRoots from '../components/cave-pit-roots.js'
import * as PoolRoot from '../components/cave-pool-root.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as StalkRoots from '../components/cave-stalk-roots.js'
import * as Crumble from '../components/cave-crumble.js'
import * as DryFlowers from '../components/cave-dry-flowers.js'
import * as ThornShooter from '../components/cave-thorn-shooter.js'
import * as HangShooter from '../components/cave-hang-shooter.js'
import { createLevelTransition } from '../../../utils/transition.js'
import * as Stakes from '../components/cave-stakes.js'
import * as Hopper from '../components/cave-hopper.js'
import * as Fly from '../components/cave-fly.js'
import * as Mud from '../components/cave-mud.js'
import * as FlyLift from './cave-fly-lift.js'
import * as BootLoader from '../../../utils/boot-loader.js'
import * as JumperParts from './cave-jumper-parts.js'
import * as Runner from '../components/cave-runner.js'
import * as Swarm from '../components/cave-swarm.js'
import * as Strider from '../components/cave-strider.js'
import * as StriderBridge from '../components/cave-strider-bridge.js'
import * as Burrow from './cave-burrow.js'
import * as Bubbles from '../components/cave-bubbles.js'
import * as Fish from '../components/cave-fish.js'
import * as Lurker from '../components/cave-lurker.js'
import * as Haggy from '../components/cave-haggy.js'
import * as Beast from './cave-den-beast.js'
import * as HaggyPrey from './cave-haggy-prey.js'
import * as HeldHero from '../components/cave-held-hero.js'
import * as Pads from '../components/cave-pads.js'
import * as Trumpet from '../components/cave-trumpet.js'
import * as Atlas from './cave-atlas.js'
import * as Scene from './cave-scene.js'
import * as RootSystem from './cave-root-system.js'
import * as Seeps from './cave-seeps.js'
import * as Slip from './cave-slip.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
import * as Swallow from './cave-swallow.js'
import * as Touch from './cave-touch.js'
import * as Track from './cave-track.js'
import * as Den from './cave-den.js'
import * as DenLake from '../components/cave-den-lake.js'
import * as Terrain from './cave-terrain.js'
import * as Backdrop from './cave-backdrop.js'
import * as Look from './cave-look.js'
import * as Brushers from './cave-brushers.js'
import * as Front from './cave-front.js'
import * as CaveLake from './cave-lake.js'
import * as HopperSeats from './cave-hopper-seats.js'
import * as Ground from './cave-ground.js'
import * as Glow from './cave-glow.js'
import * as CaveSound from './cave-sound.js'
import * as Eco from './cave-eco.js'
import * as Newt from '../components/cave-newt.js'
import * as Woodlouse from '../components/cave-woodlouse.js'
import * as Aphid from '../components/cave-aphid.js'
import * as View from './cave-view.js'
import * as Layers from './cave-layers.js'
import * as CaveLookSpots from './cave-look-spots.js'
import * as HeroGaze from './cave-hero-gaze.js'
import * as LookSpots from '../../../utils/look-spots.js'
import * as Halo from '../../../utils/halo.js'
import * as HaloThings from './cave-halo-things.js'
//
// Cave lesson 0 — the hero drops in from the forest down the tunnel the
// forest eye-flower's roots tore through the ceiling, onto the lake's left
// bank, a dry mushroom left of him (bounced on, crumbs and dust fall off
// it and its fireflies fly out of its holes, shy of the hero). A deep
// lake fills the hall, its fish living their own life under the water;
// across it is the right bank, past it a shaft of stone steps drops into the passage
// under the hall, where the stalk-eye stands (cave-layout.js), and on
// into the burrows — two corridors with a living world of their own
// (cave-eco.js: aphids, worms, woodlice, newts), which the level only
// tells of the hero and the climber and lets run. Under the
// left bank's lip lurks a snake of a plant: whoever comes to the bank's
// edge it snatches and chews (cave-lurker.js); a jump from its head while
// it chews lands on a plant whose crown of leaves lies on the water
// (cave-pads.js). Now and then the water striders line up from there
// toward the right bank, a way across on their sinking backs
// (cave-strider-bridge.js). Near the right bank a trumpeter waits on the
// bed for the fish leaping out of the water (cave-trumpet.js).
//
export const SCENE_NAME = 'lesson-cave.0'
const KEY_LAST_LESSON = 'lastLesson'
const KEY_SAFE_SPOT = 'cave.safeSpot'
const SAFE_STEP = 150
const KEY_REACHED = 'cave.reached'           // Menu shows the cave's icon once the hero got here
const KEY_SHOOTERS_DRY = 'cave.shootersSpent' // The thorn shooters have shot each other at the hero and withered
const KEY_SHOOTER_FANGS = 'cave.shooterFangs' // The fangs they have shot into each other, in them next time too
const KEY_GUARD_BLIND = 'cave.guardBlind'    // The slug has blinded the guarding stalk-eye: the way past it is open
const KEY_WAY = 'cave.way'                  // How far through the cave the hero has ever come (cave-halo-things.js)
const KEY_PIT_BITES = 'cave.pitBites'        // The bites they took out of it, to be in it next time too
const KEY_PIT_DRY = 'cave.pitGnawed'         // The woodlice in the pit have gnawed its stalk-eye's roots through
const KEY_DEN_ROOT = 'cave.denRoot'          // The last hall's small root is gnawed through: the big one hangs over its lake
const KEY_DEN_OPEN = 'cave.denOpen'          // The last hall's stalk-eye is torn out: the way down out of the cave is open
const KEY_COMPLETED = 'cave.completed'       // The hero has gone down it: the cave is done
//
// A respawn keeps PIT_EYE_CLEAR px off the living stalk-eye over the
// depths' pit.
//
const PIT_EYE_CLEAR = 240
//
// A thorn shooter that guards a side (Layout.THORN_SHOOTERS `guard`), not
// withered: the hero comes back SHOOTER_CLEAR px off it on its other side
// at the least (out of its hurry: cave-thorn-shooter.js HURRY_R), and
// blinking just after coming back he is no safer from it within
// SHOOTER_BLINK_R px of its foot or past it: it shoots him all the same —
// he never gets by it.
//
const SHOOTER_CLEAR = 450
const SHOOTER_BLINK_R = 260
//
// A woodlouse is sent to no dry flower past a standing thorn shooter, nor
// within ERRAND_SHOOTER_CLEAR px of one.
//
const ERRAND_SHOOTER_CLEAR = 60
//
// The flies (cave-fly.js) fear everything that comes near them: the
// hero within FLY_FEAR.hero px, a newt, a woodlouse or a runner about
// within its own, the climber (its head `beast`, each of its hands `claws`, BEAST_STIR.s s of a part's way
// farther as it moves, BEAST_STIR.most px at the most), a grasshopper, a strider, the slug — and
// one another, close by (they ease aside).
//
const BEAST_STIR = { s: 0.35, most: 110 }
const FLY_FEAR = { hero: 240, newt: 120, louse: 75, runner: 100, beast: 150, claws: 95, hopper: 90, strider: 80, slug: 100, fly: 34 }
//
// Grasshoppers added past one at each spot (the layers panel) are put up
// to this many px either way off it.
//
const JUMPER_SPREAD = 60
//
// The flies' spots (Layout.FLY_COUNT of them, more round again: the layers
// panel): laid out once per page from FLY_SEED, points right over each swarm's
// muddy pool (Layout.FLY_SWARMS `home`: they swarm there, within their
// `zone`), FLY_CLEAR px clear of the soil (so none in a burrow's narrow way)
// and of the pool's water, none nearer another than FLY_APART px
// (FLY_TRIES looks at the most).
// The hero standing still (no faster than HERO_STILL px/s, on the ground,
// for HERO_CALM s) is no fear of theirs; once he moves — runs, jumps — he
// is their fear again at once, muddy or not. Muddy all over from the pool
// (cave-mud.js) — on dry ground or in their pool's water no deeper than
// to his middle — he draws them all: fresh out of it (`freshMud`: not
// carried since he was last in it) at once, walking or not; once they have
// carried him, only standing still a long while (BAIT_STILL s), so a jump
// that shook them off is not undone at once —
// fearing nothing else then: they land on him, all round his ellipse
// (HERO_RX × HERO_RY round HERO_MID_DY under his middle), and once
// FLY_LIFT_SHARE of them sit on him — or FLY_LIFT_LEAST at least and no
// more have come for FLY_LIFT_WAIT s (one stuck or scared off waits no
// more) — they lift him and carry him where he steers them
// (cave-fly-lift.js: the arrows; up a jump key or the touch jump button
// held, down CFG.controls.moveDown — on a touch screen the buttons turn
// into four arrows the while, TouchControls.setFlight) — nothing hunts him
// meanwhile. His mud
// wears off on the way (FLY_WIPE of every px flown, and FLY_WEAR px of a
// walk's worth a second aloft: Mud.wipe); once it lures them less than
// FLY_HOLD they drop him. The last hall's swarm carries him only so far (its
// `until`): there his mud wears off the faster, at a pace set as they lift him
// (startRange) — what is on him then lasts the straight way there, FLY_SPARE
// times that and FLY_RISE px more, every second aloft counted as FLY_LINGER
// px — and come there, they drop him whatever is left. His body for the soil they keep him out of:
// FLY_BODY (px either side of his middle, up to his head, down to his
// feet). The moment his feet touch a platform's top they let him go and
// fly off him — as they do once his mud lures them less than FLY_HOLD;
// muddy, they may come back for him again as they came before. Clean (or nearly), he
// draws none. Near the view (SEEN_PAD px round it) the grasshoppers and
// the flies live in full; farther out cheaply (see their modules), the
// flies there no fear of one another. They never fly through the hero:
// his ellipse, FLY_BODY_PAD more, is theirs to fly round. Those on him are
// drawn over him (Z_HERO_FLIES, under the plants in front of him); one on
// a plant in front of him is drawn over those plants (Z_FRONT_FLIES).
//
//
// Muddy but not still yet, he lures them after him (Fly.onUpdate's lure:
// they circle over him) — Mud.lureShare of LURE_FULL his whole lure (he
// lures them as hard as he can till he is that clean): they fear him
// LURE_BRAVE of his lure less (FLY_FEAR.hero shrunk by it) and keep
// LURE_OVER times that much off him — the cleaner he gets past that, the
// farther off they keep and the likelier they make back for the pool;
// the small things about him LURE_BOLD of it less (among the woodlice at
// his feet; not the beast), and one another not at all at his whole lure
// (a swarm over him: meeting on their darts round him they scattered).
//
const LURE_FULL = 0.4
const LURE_BRAVE = 0.85
const LURE_BOLD = 0.6
const LURE_OVER = 1.6
const FLY_SEED = 6061
const HERO_MID_DY = 7
const HERO_RX = 20
const HERO_RY = 31
const FLY_BODY_PAD = 8
const BAIT_STILL = 3
const FLY_LIFT_SHARE = 0.7
const FLY_LIFT_LEAST = 3
const FLY_LIFT_WAIT = 1.5
const FLY_WIPE = 0.45
const FLY_WEAR = 20
const FLY_HOLD = 0.06
const FLY_SPARE = 1.4
const FLY_RISE = 60
const FLY_LINGER = 40
const FLY_BODY = { half: 11, up: 28, down: Layout.HERO_FEET_DY - 1 }
const FEET_AT = [-1, 0, 1]
//
// Over the guarding stalk-eye (Layout.GUARD_SKY) the flies throw him down
// onto it: his way across timed to bring him down onto its foot on the
// mound's crest as he falls (from GUARD_FALL_LEAST px over it at the
// least) — fallen past it, down the slope under its foot, it reached him
// no more —, and no control of his own for GUARD_PIN s, the eye going for
// him every frame of it: it has him by then.
//
const GUARD_FALL_LEAST = 30
const GUARD_PIN = 3
const Z_HERO_FLIES = CFG.visual.zIndex.player + 0.15
const FLY_CLEAR = 40
const FLY_APART = 34
const FLY_TRIES = 6000
//
// The hero hidden by the layers panel is drawn this see-through (heroHidden).
//
const HIDDEN_HERO_OPACITY = 0.35
//
// The grasshoppers' spots past Layout.HOPPERS (Layout.HOPPER_COUNT in
// all, more round again: the layers panel): points of the soil's tops
// (crawl runs facing up more than HOPPER_UP; HOPPER_ANYWHERE of them any point: a wall, a ceiling, an underside) under Layout.HOPPER_TOP,
// picked once per page from HOPPER_SEED (HOPPER_TRIES looks at the most)
// — open air HOPPER_ROOM px off them HOPPER_ROOM px clear (no burrow's
// narrow way), not in the lake or the pool, none nearer another than
// HOPPER_APART px.
//
const HOPPER_SEED = 6161
const HOPPER_UP = 0.7
const HOPPER_ROOM = 30
const HOPPER_ANYWHERE = 0.4
const HOPPER_APART = 260
const HOPPER_TRIES = 4000
const HERO_STILL = 20
const HERO_CALM = 0.7
const SEEN_PAD = 120
//
// The lake's life lives in full only while the lake is near the view:
// lakeBox, LAKE_PAD px round its water, LAKE_ABOVE px over its surface
// (what rises out of it); else every LAKE_EVERY-th frame, at most
// LAKE_DT_MOST s at once (updateLakeSide).
//
const LAKE_PAD = 150
const LAKE_ABOVE = 500
const LAKE_EVERY = 3
const LAKE_DT_MOST = 0.06
//
// What lives more than FAR_PAD px off the view runs on every FAR_EVERY-th frame, by the time gone
// since, FAR_DT_MOST s at the most at once (stepOf), its kind's third one frame, the rest the next two: the
// runners, the grasshoppers, the stalk-eyes, the shooters, the burrows' world (all of it, once none of
// it is nearer: ECO_PAD, they are small and slow) and the climber (HAGGY_PAD: it is long and hunts from afar).
//
const FAR_PAD = 300
const ECO_PAD = 200
const HAGGY_PAD = 800
const FAR_EVERY = 3
const FAR_DT_MOST = 0.07
const ECO_TURN = 1
const HAGGY_TURN = 2
const PERCH_STEP = 14
//
// Resolves once the level last entered is built (create, whenBuilt). The
// entry being built (`entry`; null once its scene is left): a build
// waiting for the level's pictures runs only for the entry still on —
// one for an entry left before they came in built a second level over
// the next, a second hero who did as the first one did.
//
let built = Promise.resolve()
let entry = null
//
// Its inhabitants stay where they were: as the level is left (its scene,
// its engine, or the page hidden or closed — PAGE_HIDE) every one's place
// is written to KEY_KEPT (KEEP_VERSION: a keep of another make is let
// be), and the level starts them there next time — the climber, the
// runners, the striders, the fish, the fireflies, the burrows' animals.
// The rest is rooted (the plants, the lurker, the stalk-eye) or comes and
// goes on its own (the mushroom's swarm).
//
const KEY_KEPT = 'cave.inhabitants'
const KEEP_VERSION = 13
const PAGE_HIDE = 'pagehide'
//
// Draw order: the back wall, the fireflies (behind the soil: they fly
// only in the open between the platforms), the lake's fish (behind the
// soil: the bed hides what of them is under it), the lurker
// plant (behind the soil while its head is
// under the water, in front of it once out),
// the big stones on the ground, the woodlice rolled down among the stakes,
// the stakes in the stakes' hall (behind the soil and its grass too: their
// feet sunk in them), terrain, the runner insects, the lake water,
// what is on its surface (the fish's splashes, the water striders), the
// mushroom's fireflies, the hero and creatures (player z), the stones over
// him in his own shape, the wandering fireflies in front of him
// (Z_FIREFLIES), the frame.
//
const Z_WORLD = 0
const Z_FIREFLIES = CFG.visual.zIndex.player + 0.2
const Z_TERRAIN = Z_WORLD + 0.4
//
// The big stones lying on the ground are under every animal (drawn over
// them, a small one crept out from behind a stone, from under it), and
// over the hero in his own shape alone, so he still walks behind them: there
// with all on them that the soil's picture lays over them here (its moss,
// its edge's shade), or his legs showed on a stone as a paler patch.
//
const Z_STONES = Z_WORLD + 0.357
const Z_STONES_OVER_HERO = CFG.visual.zIndex.player + 0.001
//
// So does the moss of the ground he stands on, over him in his own shape: as
// far as MOSS_REACH px round his middle, from MOSS_UP px over his feet down
// (a ceiling's, a wall's and a ledge's beside him are behind him as their
// soil is).
//
const MOSS_REACH = 75
const MOSS_UP = 24
//
// All that is drawn only where it reaches into HERO_ROOM px round his middle: in his
// shape he is drawn once more for each, and with nothing there it is for nothing.
//
const HERO_ROOM = 90
//
// The stalk-eyes' roots run through the soil just over its picture (a
// trace in it), behind everything that lives in the cave.
//
const Z_STALK_ROOTS = Z_TERRAIN + 0.005
//
// The runners and the grasshoppers run over the soil, not behind it: its
// picture holds the small stones half sunk in it, and they crept out from
// behind those.
//
const Z_RUNNERS = Z_STALK_ROOTS + 0.001
//
// The dry flowers: their roots in the soil with the other roots; the
// flowers themselves just behind the woodlice, which gnaw them.
//
const Z_FLOWER_ROOTS = Z_STALK_ROOTS + 0.0005
const Z_HOPPERS = Z_RUNNERS + 0.001
const Z_FLIES_OVER_ECO = 0.02
const Z_STAKES = Z_TERRAIN - 0.003
const Z_DEN_ROOT = Z_TERRAIN - 0.006
const Z_DEN_HOLE = Z_TERRAIN + 0.03
const Z_DEN_LIES = Z_TERRAIN - 0.0055
const Z_DEN_LAID = Z_TERRAIN - 0.0052
const Z_WATER = Z_WORLD + 0.6
const Z_WADING_HERO = Z_WATER - 0.01
const Z_SUNK_STRIDERS = Z_WADING_HERO - 0.001
//
// All under the lake he is drawn once more over its water, this faint: the
// deep is so dark that his fright could not be seen in it.
//
const Z_SUNK_HERO = Z_WATER + 0.02
const SUNK_HERO_SHOW = 0.45
//
// The trumpeter's open eyes shine through the murky water: over its paint.
//
const Z_TRUMPET_SHINE = Z_WATER + 0.05
const Z_FISH = Z_WORLD + 0.37
const Z_LURKER = Z_WORLD + 0.39
const Z_LURKER_OUT = Z_WORLD + 0.45
const Z_LURKER_PLANTS = Z_WORLD + 0.395
//
// The soil falling into the lake (cave-crumble.js): it comes out from
// behind the ceiling's soil and sinks into the bed's. None of it falls on
// the trumpeter, CRUMBLE_SPARE px either side of it. It is heard giving way
// CRUMBLE_LOUD as loud as an animal in the leaves: a few little stones.
//
const Z_CRUMBLE = Z_WORLD + 0.398
const CRUMBLE_SPARE = 70
const CRUMBLE_LOUD = 0.45
const Z_LAKE_SURFACE = Z_WORLD + 0.7
//
// The burrows' animals (cave-eco.js) draw over the soil and its plants,
// behind the hero — but the newts out in the open draw just behind the
// terrain (Z_NEWTS): whatever of one lies under the ground line or behind
// a stone sunk in it (a tail dipping below the lip) is covered by the
// soil, and the plants of the terrain stand in front of it. One in a
// burrow draws just over the terrain (Z_NEWTS_BURROW): the bore is painted
// into the soil, so it could not be seen behind it. The plants painted
// into the rock draw again over them and over the hero (Z_ROCK_PLANTS,
// cave-front.js); only a newt biting him draws in front of him (Z_HELD:
// seen at it). A woodlouse rolled down among the
// stakes goes behind them (Z_LICE_STAKES) — and so behind
// the soil their feet are sunk in.
//
const Z_ECO = Z_WORLD + 0.75
const Z_FLOWERS = Z_ECO - 0.001
//
// A grasshopper sitting on something draws over it (SEAT_PASSES: the pass of
// each kind of seat), all others on the ground under the flowers. What a seat
// is on may be hidden by the layers panel (SEAT_LAYERS).
//
const Z_ON_FLOWER = 0.0005
const HOPPER_PASS = { GROUND: 0, FLOWERS: 1, FRONT: 2 }
const SEAT_PASSES = {
  [HopperSeats.KIND.FLOWER]: HOPPER_PASS.FLOWERS,
  [HopperSeats.KIND.CAP]: HOPPER_PASS.FLOWERS,
  [HopperSeats.KIND.PLANT]: HOPPER_PASS.FRONT,
  [HopperSeats.KIND.SHROOM]: HOPPER_PASS.FRONT,
  [HopperSeats.KIND.HERO]: HOPPER_PASS.FRONT
}
const SEAT_LAYERS = {
  [HopperSeats.KIND.EYE]: Layers.LAYER.STALK_EYE,
  [HopperSeats.KIND.FLOWER]: Layers.LAYER.DRY_FLOWERS,
  [HopperSeats.KIND.ROOT]: Layers.LAYER.STALK_EYE,
  [HopperSeats.KIND.CAP]: Layers.LAYER.MUSHROOM
}
const Z_LICE_STAKES = Z_STAKES - 0.0005
const Z_NEWTS = Z_TERRAIN - 0.001
const Z_NEWTS_BURROW = Z_TERRAIN + 0.02
//
// The climber (cave-haggy.js) draws in front of everything that stands in
// the cave — the soil, the water, the hero and the stones and plants in
// front of him (its legs never go behind the greenery) — but for one
// finger of every hand that holds on, hooked in behind the edge: that is
// drawn behind the soil (Z_HAGGY_BACK). It lives in the last hall, on the bank between
// its muddy pool and its lake (cave-den-beast.js) — one kept from a run
// before out of it starts there anew (haggyStart).
//
const HAGGY_SEED = 4711
const Z_HAGGY_BACK = Z_WORLD + 0.385
//
// What the blind climber (cave-haggy.js) may touch and eat: the hero
// (his body BEING_HERO_R px round), the runners and the grasshoppers
// (cave-haggy-prey.js; a grasshopper it catches on the wing too — only
// those within HOPPER_FELT px of its head are told to it).
// In its hand the hero hangs upright, leaning HELD_HERO_LEAN degrees
// with the hand, pressed in only where the fingers lie on him
// (cave-held-hero.js). The climber's jaws are heard HAGGY_BITE_LOUD as
// far as a fish's splash, a newt biting another FIGHT_LOUD of that. The
// hero shakes the rock too, and the climber feels it (prey.shake): his
// running — not at once: only from the HERO_TREMOR_STEPS-th footfall in
// a row, each within HERO_STEP_ROW s of the one before — and every
// landing of a jump, at once, for HERO_LAND_SHAKE s. He is its first
// quarry (prey.first): his tremor beats any other's. A hero who stands,
// or takes a step or two, gives nothing away until it touches him. It
// takes him every time (prey.always), fed or not — but not while it eats
// something else (Haggy.isEating): he gets by it flying round it, under
// it, or while it eats. It feels him anywhere on its own bank (prey.felt),
// still or running, and rushes at him there as fast as he runs (Haggy.rush).
//
const BEING_HERO_R = 20
const HOPPER_FELT = 700
const HERO_TREMOR_STEPS = 3
const HERO_STEP_ROW = 0.6
const HERO_LAND_SHAKE = 0.9
const PREY_HERO = 'hero'
//
// What a layer unticked in the layers panel is to the rest of the cave:
// gone — nothing eats an animal that is not shown, and an animal that is
// not shown eats nothing (an eater is handed NO_PREY).
//
const NO_PREY = []
const HELD_HERO_LEAN = 25
const HAGGY_BITE_LOUD = 1
const SOFT_CHEW = 0.55
const FIGHT_LOUD = 0.45
//
// A newt's footfall: heard within NEWT_STEP_HEAR px of the hero (louder
// the faster it goes: CaveSound.playNewtStep).
//
const NEWT_STEP_HEAR = CFG.audio.hear.step
//
// A woodlouse ball hitting the ground: the newt's footfall rustle, heard
// as far, LOUSE_THUD_SOFT as loud from a slow drop, all of it from one
// at LOUSE_THUD_FAST px/s or faster.
//
const LOUSE_THUD_SOFT = 0.35
const LOUSE_THUD_FAST = 420
//
// A runner's footfall: the same rustle, far quieter.
//
const RUNNER_STEP_SOFT = 0.25
const RUNNER_STEP_GAP = 0.07
//
// A newt's jaws (see onNewtCrunch): how loud a chew of soft food is next to
// a bite of it, and its crunch on what is all shell next to the climber's.
//
const NEWT_CHEW_LOUD = 0.8
const NEWT_SHELL_LOUD = 0.85
//
// The woodlice in the pit gnawing its stalk-eye's roots: each crunches at
// them in its own time (as many crunching as gnaw there, none with
// another) — GNAW_LOUD of a newt's crunch, a chew GNAW_CRUNCH..+RANGE
// strong (none the same as the last).
//
const GNAW_LOUD = 0.9
//
// A woodlouse is in the depths' pool with its lower half in the
// water (LOUSE_DIP px under its middle). Coming
// into the water it rocks it (LOUSE_SPLASH), and moving in it leaves a
// wake (LOUSE_WAKE of a splash for every px it goes, LOUSE_WAKE_MOST a
// frame at the most). The hero is on the stakes with his feet among them
// within STAKE_HALF px of his middle (his body's half width, a little
// less: a graze of his contour is none).
//
const LOUSE_DIP = 8
const LOUSE_SPLASH = 0.35
const LOUSE_WAKE = 0.006
const LOUSE_WAKE_MOST = 0.06
const STAKE_HALF = 12
//
// The glowing pool poisons the hero: a foot of his in it (either foot,
// FOOT_DX px either side of his middle, FOOT_IN px under its surface) and
// he is doomed — still his own master: he wades on, walks and jumps out
// of it and about its shore, his eyes darting about and he trembling from
// that touch on — and GLOW_DIE s after it touched him he breaks into his
// fireflies.
//
const FOOT_DX = 7
const FOOT_IN = 1
const GLOW_DIE = 2.6
const GNAW_CRUNCH = 0.2
const GNAW_CRUNCH_RANGE = 0.15
const DEG = 180 / Math.PI
//
// A fish's splash sounds full within the hero's reach and fades out over
// SPLASH_HEAR px from him (CaveSound.nearOf: by the true distance, and
// faint through the soil between the lake hall and the burrows); the
// flytrap's snap at a fish under the water carries as far.
//
const SPLASH_HEAR = CFG.audio.hear.splash
//
// A thorn shooter (or the pit's stalk-eye: over PIT_WITHER s, see
// witherPit) withering is heard WITHER_HEAR px off; the slug's splat
// on the guarding stalk-eye's head and the head tossing SLUG_HEAR px; the
// flies' buzz and the grasshoppers' wings BUZZ_HEAR px (cave-sound.js
// setBuzz, setWings); a grasshopper springing off or coming down
// HOP_HEAR px.
//
const WITHER_HEAR = CFG.audio.hear.splash
const PIT_WITHER = 6
//
// Once the woodlice have gnawed the eye's root through, the red pool under
// its other root clears into ordinary water over POOL_CLEAR s; it is
// harmless and dyes the hero no more from POOL_SAFE of that on (it looks like ordinary
// water by then). Till the root is gnawed through, red drops gather on that
// root every POOL_DRIP_GAP s (the least and how much more at random), mud on
// those over the rocks every ROCK_DRIP_GAP s.
//
const POOL_CLEAR = 15
const POOL_SAFE = 0.6
const POOL_DRIP_GAP = [1.8, 3.6]
const ROCK_DRIP_GAP = [1.4, 2.4]
const SLUG_HEAR = CFG.audio.hear.splash
const BUZZ_HEAR = CFG.audio.hear.wings
const HOP_HEAR = CFG.audio.hear.hop
const HOP_LAND_FULL = 900
const HOP_LAND_LEAST = 0.35
//
// A firefly a fish ate lights up again over the lake, from LAKE_SKY_TOP
// down to LAKE_SKY_LOW px over the surface (where the fish can reach it).
//
const LAKE_SKY_TOP = 140
const LAKE_SKY_LOW = 30
const Z_LIGHTS = 9
const Z_FRONT = CFG.visual.zIndex.player + 1
const Z_FRONT_PLANTS = CFG.visual.zIndex.player + 0.25
//
// The plants of the rock go just over the hero (he walks behind
// them), under the pool's water and all else that is over him.
//
const Z_ROCK_PLANTS = CFG.visual.zIndex.player + 0.05
const Z_FRONT_FLIES = Z_FRONT_PLANTS + 0.01
//
// What grows from a ceiling or a wall is behind him, as its soil is, and
// behind him wading in the lake too.
//
const Z_PLANTS_BEHIND = Z_WADING_HERO - 0.01
const Z_HELD = CFG.visual.zIndex.player + 0.5
//
// The slug on the prong over the plants growing there with it, as deep
// as the stalk-eyes (just over them: fallen onto the guarding one's eye it
// lies on it, and the hero carried by by the flies goes in front of both),
// the glowing mushrooms there in front of it (their light throws its
// shadow back onto the far walls: Z_GLOW_SHROOM); what a stalk-eye holds between its coil's far half and its near half, and the
// newt biting the hero over him (Z_HELD). The pool
// in the chamber's basin goes over the hero (he wades in it: his feet
// show through its water), under the plants in front; the sand and grass
// on its floor over the soil, behind him. What lies in the
// upper lake goes under the soil (only its room cut out of the ceiling
// shows it), as the big lake's fish do; the channels its water seeps down
// through are a trace in that soil, as the stalk-eyes' roots are.
//
const Z_JUST_OVER = 0.01
const Z_SLUG = StalkEye.Z_EYE + Z_JUST_OVER
const Z_DEN_TORN = StalkEye.Z_EYE - Z_JUST_OVER
const Z_GLOW_SHROOM = Z_SLUG + 0.01
const Z_POOL = CFG.visual.zIndex.player + 0.1
const Z_POOL_BED = Z_TERRAIN + 0.01
const Z_UPPER_BED = Z_FISH
const Z_UPPER_CHANNELS = Z_STALK_ROOTS
const Z_BITTEN_HERO = CFG.visual.zIndex.player
const Z_LURKER_TOP = Z_FRONT + 0.5
const Z_HAGGY = Z_FRONT + 0.2
const Z_BLOOD = Z_HAGGY + 0.01
const Z_DEATH_FLIES = Z_FRONT + 0.25
//
// The glows of what shines of itself (the glowing mushrooms, the upper
// lake's algae, the drips, the pools) over all that stands in front of
// the hero.
//
const Z_GLOW = Z_FRONT + 0.75
//
// The hero's dream (components/dream-bubble.js), the cave's hint at its
// way on, as the forest has its own: standing still he dozes off, and a
// thought bubble with the cave's picture (DREAM_URL) swells up by his head
// — over the glows and all that stands before him (Z_DREAM); counted under
// the cave's section of the saved progress (SECTION). Not while he
// is dead, drowning, in the trumpet or carried by the flies, nor where
// the bubble would not fit the view: it reaches DREAM_REACH px right of
// his middle and up over it; and only by the lake (DREAM_ZONE: the hall
// over its water, from its left wall — the hero's start on its small
// ledge too — to DREAM_BANK px out on its right bank), and only till he
// has crossed it (crossedLake): past it the hint tells him nothing new.
//
const DREAM_URL = 'cave0/compact/level_start.webp'
const SECTION = 'cave'
const DREAM_REACH = { right: 206, up: 240 }
const DREAM_BANK = 450
const DREAM_ZONE = { x1: 0, x2: Layout.LAKE_X2 + DREAM_BANK, y2: Layout.PASSAGE_TOP_Y }
const Z_DREAM = Z_GLOW + 0.02
const Z_FRAME = CFG.visual.zIndex.ui - 1
const Z_RAY = Z_FRAME - 1
const Z_LAYERS = Z_FRAME - 2
//
// The hero squeezed or bitten is drawn by components/bitten-hero.js (how
// far in a full squeeze presses him: BittenHero.PINCH of his width). The
// flytrap's funnel round him squeezes him so, more by up to PINCH_PULSE as
// it works on him, PINCH_HZ times a second.
// A newt's bite: the hero, out of the world at once, is drawn where he
// stood, his eyes shut, dented in from the newt's side where its jaws
// closed, deeper and deeper over BittenHero.SEC s — then he breaks into
// his fireflies there (but in the pool's water: burstHero).
//
const PINCH = BittenHero.PINCH
const PINCH_PULSE = 0.14
const PINCH_HZ = 1.4
const PINCH_SPREAD = BittenHero.PINCH_SPREAD
const HERO_BITTEN = BittenHero.SEC
//
// A stalk-eye's coil round its prey (cave-stalk-eye.js shapeOf): round a
// newt's middle, NEWT_COIL_HALF px along it either way, pressing it in by
// NEWT_SQUEEZE of its thickness where it lies on it — its loops on its
// body as drawn (Newt.bodyAt: as thin as it is drawn, pressed in under
// them), so they pinch nothing more; round the hero (COIL_HERO) up from his legs to under his eyes —
// its middle HERO_COIL_DY px under his centre, HERO_COIL_HALF px up and
// down, as tight as his body is wide there (HERO_COIL_R px round). Caught,
// he is out of the world at once and drawn where he stood, his eyes shut,
// pinched in at the coil by up to PINCH of his width as it squeezes (the
// coil drawn in with him) and shaking HERO_COIL_SHAKE px; then it shoves
// him aside, back the way he came up to it — not killed: from where he
// was held in a low arc (THROW_ARC px over the higher of its ends) onto
// its floor THROW_BACK px on from where it held him, away from it (from
// its foot, held over it: see spotBefore) — never back up a slope toward
// it, caught down there by a long reach —, no control till he lands — to
// pass it again. Round a woodlouse going by
// it — curled up at once into a hard ball (Woodlouse.coil) — LOUSE_COIL_HALF
// px either way of its middle, as tight as the ball is round, pressing
// nothing in; held only LOUSE_HOLD s, then flung off (Woodlouse.fling).
// Round a runner standing on a top (its down within RUNNER_UPRIGHT of
// straight down): along its body (Runner.axisOf), pressing it in by
// RUNNER_SQUEEZE, held as a newt is — its eye RUNNER_EYE_UP px higher
// over it, so as not to hide it —, then let go to bolt (Runner.uncoil).
// A grasshopper it never takes.
//
const COIL_HERO = 'hero'
const PREY_KIND = { HERO: 'hero', LOUSE: 'louse', RUNNER: 'runner', NEWT: 'newt' }
const NEWT_COIL_HALF = 22
const NEWT_SQUEEZE = 0.15
const LOUSE_COIL_HALF = 9
const LOUSE_HOLD = 1.8
const ROOT_FALL = 1.4
const FIGHT_HEAR = 1500
const BLOW_LEAST = 0.35
const BLOW_FLESH = 0.7
const TEAR_SHAKE = 7
const LEAVE_DARK = 0.7
const Z_LEAVE_DARK = CFG.visual.zIndex.ui + 2500
const LOUSE_FALL = 0.6
const LOUSE_WAVE = 1.1
const CHIP_FALL = 0.3
const CHIP_WAVE = 0.5
const CHIP_KNOCK = 0.35
const DEN_HOLD = 9
const ROLL_BELOW = 80
const RUNNER_UPRIGHT = 0.7
const RUNNER_SQUEEZE = 0.12
const RUNNER_EYE_UP = 22
const HERO_COIL_DY = 3
const HERO_COIL_HALF = 15
const HERO_COIL_R = 16.5
const HERO_COIL_SHAKE = 1.5
const THROW_BACK = 170
const PIT_THROW_SIDE = -1
const PIT_THROW_ON = 80
//
// The pit's eye bars the way this far to either side of its foot (px):
// short of the pit's mouth (where the hero stands to shut it) and of where
// it throws him back to (THROW_BACK).
//
const PIT_BAR_X = 125
const THROW_ARC = 18
//
// The slug pushed off the prong's end falls onto the eye under it:
// its middle within SLUG_AIM px of the bulb across, it drifts over the
// bulb's middle as it falls (Slug.aimFall); any of it within SLUG_ONTO px
// of the eye's bulb as it falls past it, or its sole — at its ends and its
// middle, SLUG_HALF_H px round — touching the eye's stalk wherever it
// reaches just then, it wraps itself round the eye and blinds it for good
// — the way past it open (Eco.openWay), kept so (KEY_GUARD_BLIND).
//
const SLUG_ONTO = 15
const SLUG_AIM = 90
const SLUG_HALF_H = 9
//
// A thorn shooter's thorn (cave-thorn-shooter.js) hits the hero where its
// tip comes within THORN_HIT_HALF px of his middle across and from
// THORN_HIT_UP px over his middle down to his feet — he dies and comes
// back behind where it hit him —, a woodlouse, a newt or a runner whose
// body comes within THORN_HIT_R px of it: the woodlouse is knocked
// rolling off, the newt bolts THORN_SCARE px off at the least (stung:
// Eco.stung), the runner bolts; a grasshopper within THORN_HOPPER_R px of
// it is run through and dies, the fang left in it (Hopper.pierce). Its
// shot and its going in are heard as far as SPLASH_HEAR.
//
const THORN_HIT_HALF = 12
const THORN_HIT_UP = 30
const THORN_HIT_R = 10
const THORN_HOPPER_R = 14
const THORN_SCARE = 220
//
// A runner within RUNNER_DODGE_R px of where a volley's fang flies to
// bolts off at the shot (Runner.dodge) and is out of its way — cornered,
// it is hit all the same. A fang flies on behind a stone lying on a
// platform's top (thornStone: a solid point STONE_RIM px or more over
// that platform's own soil, STONE_HIGH px at the most, where its stones
// lie), and a shooter aims past such stones (clearBetween: on through
// each STONE_STEP px at a time, CLEAR_STONE_STEPS steps at the most). A
// fang lodged in a woodlouse is hidden in its body: an ellipse LOUSE_BODY
// rx by ry px round its middle (dy px under it), turned as it lies.
//
const RUNNER_DODGE_R = 70
const STONE_RIM = 1
const STONE_HIGH = 30
const STONE_STEP = 3
const CLEAR_STONE_STEPS = 24
const LOUSE_BODY = { rx: 16, ry: 7, dy: 1.5 }
//
// A newt caught by a stalk-eye: the other newts on its floor within
// NEWT_ALARM px of it run off out of the stalk-eye's reach; the creak of
// the stalk round it is heard within COIL_HEAR px of the hero (round him,
// HERO_COIL_LOUD: in full).
//
const NEWT_ALARM = 600
const COIL_HEAR = CFG.audio.hear.splash
const HERO_COIL_LOUD = 1
//
// What the stalk-eyes watch and wake to: the hero, the newts, the
// woodlice, the climber and the runners — how fast each goes (the hero's
// and the climber's read off how far they went since the frame before: a
// step over PACE_SNAP px — put elsewhere — is no move); each step of the
// hero's (STEP_THUMP; running on the spot too, his pace then nothing)
// and his landing (LAND_THUMP) — within a stalk-eye's reach they put it
// on guard (StalkEye.stepNear), as each step of a newt's, a woodlouse and
// a runner going by within it do (StalkEye.alarm); and the thud of a woodlouse
// falling (LOUSE_THUMP at its loudest). Whatever touches its stalk or
// its eye's bulb it goes for at once (StalkEye.touchedBy): the hero (his
// body HERO_TOUCH_R px round about his middle; not while he is safe just
// after coming back, blinking), a woodlouse going by or its ball rolling
// by (LOUSE_TOUCH_R), a newt (NEWT_TOUCH_R at each of its spine's points
// felt) or a runner (RUNNER_TOUCH_R).
// Nothing gets by one that guards a way: a woodlouse touching it on its
// way to the side it bars faster than SWAT_PACE px/s (a ball come rolling
// down the chamber's long slope and flying on over its mound) it knocks
// away at once over to the side it keeps (Woodlouse.fling), and a newt
// touching it while it is busy with other prey it turns back to that side
// (Newt.scare).
//
const STEP_THUMP = 0.6
const LAND_THUMP = 1
const HERO_TOUCH_R = 12
const LOUSE_TOUCH_R = 14
const NEWT_TOUCH_R = 8
//
// The widest body a stalk-eye is asked about (a woodlouse's ball): the pad
// of the box the far bodies are sorted out by (StalkEye.touchBox).
//
const TOUCH_BODY_MAX = 16
const RUNNER_TOUCH_R = 10
const SWAT_PACE = 120
const LOUSE_THUMP = 0.4
//
// Killed out of the lake (a fang, a newt, the climber, a fall, the pool),
// however often, he comes back a little earlier in the level than where
// he died, never at its start: RESPAWN_BACK px back along the level's
// track (cave-track.js: from the start along the hall, the tongue, down
// into the chamber and left along the corridor) from the track's point
// nearest where he died — but dying again ahead of where he last came
// back (comeback), no farther back than that (RESPAWN_LEAST px at the
// least): each death a little farther back, he was put nearer and nearer
// the level's start. He stands on the floor whose walking line lies
// nearest that point, no nearer its ends than RESPAWN_EDGE px — not in
// the lake or the pool, nor within THROW_BACK px of a stalk-eye guarding
// a way: the spot looked for RESPAWN_STEP px at a time back along the
// track (as far as RESPAWN_SEARCH px), else on toward where he died. A
// stalk-eye does not kill him: it throws him back to the side he came up to
// it from (heroSides). The way he goes along (heroWay) is that of his last
// step along of at least WAY_STEP px (see
// spotBefore, off the lake RESPAWN_DRY_STEP px at a time).
//
const WAY_STEP = 0.5
const RESPAWN_BACK = 200
const RESPAWN_LEAST = 60
const RESPAWN_EDGE = 40
const RESPAWN_STEP = 20
const RESPAWN_SEARCH = 600
const RESPAWN_DRY_STEP = 20
//
// Static bodies: only the walls (they reach above the world so the entry
// fall is framed). The platforms are walked on their own top (cave-ground.js): a
// step as long as the platform the hero is on lies under him, and only
// its height follows the walking line under his X — it never slides
// sideways under him (a step that followed his X added its own move to his
// run), and he is moved up and down with it by the level (stepUnder):
// Kaplay carries him only along what moves (Hero.setCarried). Passable from
// below and untagged, so his legs' rays pass it and land on the platforms'
// own contour. A falling hero is caught where the bottom of his hitbox
// crossed the line since the last frame (CATCH_TOL either way) — or will
// cross it within his next move (his fall speed over CATCH_AHEAD of the
// longer of a frame and a physics step): the step is laid there before
// his body moves on to it, so he lands right on it; one already past it
// is set back to CATCH_EMBED px into the step, his fall speed kept, and
// Kaplay lands him on it. Just off something that moves (a woodlouse's
// ball lying at the foot of a slope), the line of a floor STEP_UP px over
// his feet at most catches him too — he steps up onto it (caught only
// under his feet, he fell through the floor's rock). So does the line of
// the floor he was last on wherever it lies SLIP_UP px over his feet at
// most: by a steep rise (the pool's banks) that line stands well over the
// soil itself, and a hero moved on sideways under it — off his step, or
// coming down along it — was caught nowhere and fell through the soil out
// of the world.
//
const BODY_ABOVE_WORLD = 400
const STEP_H = 40
const CATCH_TOL = 6
const CATCH_EMBED = 2
const CATCH_AHEAD = 1.5
const STEP_UP = 18
const SLIP_UP = 48
//
// Both thorn shooters are kept in view (shootersInView) with the hero in
// their corridor: no higher than _UP px over the higher one's foot, no
// lower than _DOWN px under the lower one's, no farther out than _OUT px
// past either. Withering they are shown to the end, wherever he runs
// meanwhile (no farther than SHOOTERS_DEATH.far px past either), and `hold` s
// more; on a view too narrow for both the first of them till it has dried
// by `seen`, then the other.
//
const SHOOTERS_DEATH = { hold: 1, seen: 0.7, far: 700 }
const SHOOTERS_SHOWN_UP = 320
const SHOOTERS_SHOWN_DOWN = 60
const SHOOTERS_SHOWN_OUT = 60
const NO_SHIFT = { x: 0, y: 0 }
const PHYSICS_STEP = 1 / 50
const RIDE_SLACK = 16
const RIDE_EPS = 1
const PARK_Y = -10000
//
// The ground's moving lines once the level is left: none.
//
const NO_LINES = []
//
// The soil's sides stop the hero as its tops hold him up (blockSides): a
// step that carries his leading edge (SIDE_HALF px off his middle) into
// soil anywhere from SIDE_FROM px over his feet up to SIDE_TO px (read
// every SIDE_STEP px) — soil his edge was not in a step before: a
// platform's end, a stone's side — is taken back, and he stands against
// it. A slope under his feet is no side (it rises less than SIDE_FROM
// over his half width; on a platform's steep stretch, its `closeFeet`,
// less than STEEP_SIDE_FROM while he walks it: over the chamber's risers,
// with their stones, the soil rose past SIDE_FROM and stopped him walking up
// them — in the air SIDE_FROM holds, or he flew into a riser up to his
// shins); inside the soil already — jumping up through a
// ledge from under it — nothing stops him. Nor does a float's side (a
// small platform hanging in the air: Platform.isFloatAt): he goes by it,
// and lands on it only from above.
//
const SIDE_HALF = 12
const SIDE_FROM = 22
const STEEP_SIDE_FROM = 34
const SIDE_TO = 58
const SIDE_STEP = 6
//
// The side walls are broken rock standing out past their straight
// colliders, their foot curving up into them (cave-layout.js): the hero
// stops at the rock — his hitbox at most WALL_TOUCH px into the face's
// outmost point over his height —, and up the curve at a wall's foot he
// climbs as high as that lets him. Standing on something that moves (a
// woodlouse's ball), he never steps toward where the floor it lies on (its
// line within UNDER_REACH px of his feet under him) rises more than
// TOE_RISE px over his feet under either toe (looked for TOE_TRIES px back
// at most; in its rock up to his knees, he would fall through it as he
// stepped off).
//
const WALL_TOUCH = 4
const TOE_RISE = 12
const TOE_TRIES = 120
const UNDER_REACH = 48
//
// Death and respawn. A death at the lake (drowned, or fallen out of the
// world over it — up in the hall, over the corridor's top: a death in the
// corridor under the lake brought him back up on the bank, far back
// toward the level's start) brings him back to the bank he last stood
// on: on the left by the lantern mushroom, LANTERN_RESPAWN_DX px on from
// it toward the lake (clear of its cap); once he has crossed it, on the
// right bank RIGHT_BANK_RESPAWN_DX px in from its tip.
//
const LANTERN_RESPAWN_DX = 90
const RIGHT_BANK_RESPAWN_DX = 90
//
// Killed out of the water, he breaks into DEATH_BURST_COUNT white fireflies
// where he was (components/death-fireflies.js, drawn at Z_DEATH_FLIES in
// front of the world), lining up along his outline first; dying in the
// water (drowned, or swallowed under it) he is just gone. Coming back, the
// cave's own sparks gather.
//
const DEATH_BURST_COUNT = DeathFireflies.HERO_COUNT
const RESPAWN_BURST_COUNT = 14
const RESPAWN_DELAY = 2.3
//
// A hero out of the world for what holds him (a coil, a hand, jaws:
// respawnAt waits at Infinity till the holder is done with him) is back
// after DEAD_MAX seconds whatever happens to the holder: its longest
// hold is far shorter, so this only frees a hero left dead for good (the
// world going on round an empty screen).
//
const DEAD_MAX = 30
//
// Back from a death the hero blinks and is safe for a while, as in the
// forest (CFG.game.respawnGraceSec): nothing hunts him; and the newts
// within RESPAWN_CLEAR px of where he comes back run off from there.
//
const RESPAWN_GRACE_SEC = CFG.game.respawnGraceSec
const RESPAWN_CLEAR = 260
const RESPAWN_BLINK_SEC = CFG.game.respawnBlinkSec
//
// The camera's jolt as the hero dies (Kaplay's shake: px, dying away
// within half a second — 5 was gone before it was seen).
//
const DEATH_SHAKE = 16
//
// Under the pool's water (Layout.POCKET_POOL) or the lake's with all of him — his head,
// POOL_HEAD px over his feet, under its surface too — POOL_DROWN s on end,
// he drowns there; any of him over it, he breathes. His head down POOL_DEEP
// px under the surface, he drowns at once.
//
const POOL_HEAD = 60
const POOL_DROWN = 2
const POOL_DEEP = 45
const HANG_UP = 90
const HANG_SEC = 0.4
const FALL_OUT_Y = Layout.WORLD_H + 120
//
// The loader's bar while the level is built (see BootLoader.PACKS_DONE_BAR_PCT):
// the stages of build() — its first line, the back wall baked, the terrain's
// tiles one by one (more than half of the build's time), the front plants,
// the creatures made, the stalk-eyes made, their roots, the world's pits and
// stakes, all done.
//
const BUILD_BAR = { start: 86, backdrop: 89, terrain: 95, front: 95.5, made: 97, eyes: 97.5, roots: 98, world: 98.5, done: 99 }
//
// A landing sounds after this long in the air (a jump or a fall, not a
// flicker over a bump in the ground), seconds.
//
const LAND_MIN_AIR = 0.12
//
// The fall into the lake sounds as in the forest: one water-steps take.
//
const WATER_STEPS_VOLUME = 0.42
//
// The level's bake inputs (cave-scene.js releaseBakeInputs) are let go this
// long after it is built: its first frames have baked what bakes lazily.
// Then too what was baked anew is kept for the next visit (bake-cache.js,
// Layout.BAKE_SCOPE), and what was read from the store and not taken goes.
//
const BAKE_INPUTS_HOLD = 2
//
// How hard things break the lake's surface (CaveLake.disturb, 1: a full
// fish splash): the hero falling in, the lurker's head, a bubble popping
// (BUBBLE_WAVE per px of its radius).
//
const HERO_FALL_WAVE = 1.6
const LURKER_WAVE = 1.2
const BUBBLE_WAVE = 0.04
//
// The pool in the chamber's pocket: a drop falling into it breaks its
// surface DRIP_WAVE as hard as a fish's splash; the hero wading in it
// breaks it POOL_STEP_WAVE a step (POOL_LAND_WAVE landing in it) and each
// step of his is a splash of POOL_STEP_SPLASH (landing: POOL_LAND_SPLASH)
// instead of his footfall on the earth.
//
const DRIP_WAVE = 0.25
const WET_GROUND = { up: 10, down: 6 }
const WET_CLAWS_WAVE = 0.5
const POOL_STEP_WAVE = 0.45
const POOL_LAND_WAVE = 1
const POOL_STEP_SPLASH = 0.25
const MUD_STEP_SPLASH = 0.12
const POOL_LAND_SPLASH = 0.6
const LAKE_STEP_WAVE = 0.12
const LAKE_LAND_WAVE = 0.4
//
// In the lake: how fast he sinks through its water, how soon a faster fall
// is slowed to that (per second); his feet SHORE_DIP px or less over the
// surface already go in it (the water is drawn over him).
//
const LAKE_SINK = 150
const LAKE_DRAG = 20
//
// Once the crown of his head is under the lake's water (fallen in, or waded in
// too deep: up to it he walks about in it and back out), or a strider has gone down under him to his
// middle, he drowns as in the forest's lake — no control over himself any more,
// upright, his eyes darting about, he kicks with his legs, trembles and goes down slowly
// (LAKE_DROWN_SINK px/s) to the bed, and is gone LAKE_DROWN_SEC s after he
// began to.
//
const LAKE_DROWN_SINK = 48
const LAKE_DROWN_SEC = CFG.game.drownMaxSec
//
// On the lake's right side its bed slopes down steeply from the bank: drowning over it he
// goes down to it (at LAKE_SINK) and slips, landing on his back, and slides to its bottom on it as in
// the forest's lake (lake-slide.js), kicking his legs SLIDE_KICKS times a second; what
// is left of his time he lies there. The slope runs from SLIDE_FROM_X on; its bottom is the first
// spot, looked for every SLIDE_STEP px, where the bed drops less than SLIDE_LEVEL px a px
// (over SLIDE_REACH px either way). All of him lies within SLIDE_HALF px of his middle.
// It takes him SLIDE_CATCH px over
// where he comes to rest.
//
const SLIDE_FROM_X = 1640
const SLIDE_STEP = 4
const SLIDE_LEVEL = 0.2
const SLIDE_REACH = 30
const SLIDE_CATCH = 3
const SLIDE_KICKS = 2.2
const SLIDE_HALF = 80
const SHORE_DIP = 6
const HALF = 0.5
const TAU = Math.PI * 2
//
// Ambient fireflies (as many as Layout.FIREFLY_COUNT) fly only in the open
// air of the room, FIREFLY_PAD px clear of the soil and the water.
//
const FIREFLY_PAD = 10
//
// The hero bounced off the dry mushroom: its crumbs and dust first, its
// fireflies coming out of its holes SWARM_DELAY s later.
//
const SWARM_DELAY = 0.12
//
// Now and then, every STROLL_EVERY..+RANGE s with the hero within
// STROLL_NEAR px of the mushroom, a few of them come out by themselves.
//
const STROLL_EVERY = 9
const STROLL_RANGE = 12
const STROLL_NEAR = 1300
//
// The hero snatched by the lurker: it swallows him whole (it draws him till he
// is in its throat); he is back on the bank by the lantern EATEN_RESPAWN s
// after that, the lump he makes gone down its neck.
//
const EATEN_RESPAWN = 1.4
const GULP_EVENTS = [Swallow.EVENT.CATCH, Swallow.EVENT.GULP, Swallow.EVENT.IN]
const LURKER_DRIP = 0.3
//
// The trumpeter's gulp of a fish sounds TRUMPET_GULP of a fish's splash.
//
const TRUMPET_GULP = 0.6
//
// A fish's leap at the swarm eats the firefly it goes for SWARM_EATEN of
// the time (see onFishReach).
//
const SWARM_EATEN = 0.35
//
// The hero the trumpeter spat out flies up over onto the right bank: to
// SPIT_LAND_DX px past its tip, his arc's top SPIT_ARC px over the higher
// of its ends; the spit is a wet slosh, SPIT_LOUD (it is by the hero). A
// throw's landing ground is found within LAND_SEARCH px up or down.
//
const SPIT_LAND_DX = 70
const LAND_SEARCH = 400
const BRACE_SEC = 0.22
const SPIT_ARC = 70
const SPIT_LOUD = 1
//
// Runners: one that was eaten is back a little later, coming in by the
// cave's way in (Runner.entrySpot: down the roots' shaft the hero came in
// by) and running off to where the hero is; every VISIT_EVERY..+RANGE s the hero
// spends on the lake's left bank (VISIT_AWAY_RATE as often while he is not
// on it) one runs out onto it, VISIT_IN..+RANGE px short of its edge —
// one already on the bank's run, else one out of sight, coming in down the
// way in's left wall.
//
const VISIT_EVERY = 20
const VISIT_EVERY_RANGE = 20
const VISIT_IN = 20
const VISIT_IN_RANGE = 70
const VISIT_AWAY_RATE = 0.25
//
// The way in (the hall left of CALL_ZONE_X, under CALL_ZONE_TOP): while
// the hero is there and has not yet crossed the lake, it is not empty of
// runners for long — once none has been in it, in view, for
// CALL_AFTER..+RANGE s, one runs in to a spot of the runs there in view
// CALL_NEAR..CALL_FAR px from him (the spots every CALL_SPOT_EVERY run
// points): one from out of sight, coming in down the way in's left wall —
// turning up on it CALL_HIDE px over the view's top, never lower than
// CALL_SHAFT_LOW (still in the shaft): one sent from the world's top took
// up to half a minute to come —, else (none out of sight) one within
// CALL_REACH px of it whose run passes it.
//
const CALL_ZONE_X = 560
const CALL_ZONE_TOP = 360
const CALL_AFTER = 1
const CALL_AFTER_RANGE = 0.5
const CALL_NEAR = 180
const CALL_FAR = 460
const CALL_SPOT_EVERY = 12
const CALL_REACH = 600
const CALL_HIDE = 60
const CALL_SHAFT_LOW = 480
//
// The touch buttons are a little see-through.
//
const CONTROLS_OPACITY = 0.6

/**
 * Builds the whole cave level inside the active scene (once the prop
 * sheets and its eye's picture are in; on a slow line that takes a while,
 * and whoever entered the scene keeps the loader up till then: whenBuilt).
 * @param {Object} k - Kaplay instance
 */
export function create(k) {
  set(KEY_LAST_LESSON, SCENE_NAME)
  get(KEY_REACHED, false) || set(KEY_REACHED, true)
  CanvasBackdrop.applyCanvasBackdrop(k, CAVE_CFG.colors.frame)
  const mine = {}
  entry = mine
  k.onSceneLeave(() => leftEntry(mine))
  const store = BakeCache.open(Layout.BAKE_SCOPE)
  const ready = Atlas.isLoaded() && BakeCache.isOpen(Layout.BAKE_SCOPE) && Backdrop.isLoaded(k) && Terrain.isBaked(k)
  ready && build(k)
  const rocks = ready ? null : store.then(() => Backdrop.prewarm(View.sizeOn(k)))
  built = ready ? Promise.resolve() : Promise.all([Atlas.load(), DreamBubble.load(DREAM_URL), store]).then(() => entry === mine && prepare(k, rocks)).then(() => entry === mine && inFrame(k, () => build(k)), err => entry === mine && inFrame(k, () => failed(err)))
}

/**
 * Resolves once the level last entered is built (see create).
 * @returns {Promise<void>}
 */
export function whenBuilt() {
  return built
}
//
// The level's longest bakes — the soil's layers, the terrain's tiles — done
// before it is built, a step at a time with a pause after each: in Safari's
// engine the whole build took tens of seconds, and as one task it held the
// page all that time (its loader stood still, what the loader's worker drew
// piled up in memory). The back wall (`rocks`: Backdrop.prewarm, asked for
// as soon as the store was open — it needs no picture of the level's) is
// painted off the page's thread meanwhile, and waited for last.
//
async function prepare(k, rocks) {
  const { start, terrain } = BUILD_BAR
  await Terrain.prewarm(k, share => BootLoader.setLoaderBarPct(start + (terrain - start) * share))
  await rocks
}
//
// The scene of an entry is left: no build of it runs any more (see entry).
//
function leftEntry(mine) {
  entry === mine && (entry = null)
}
//
// Runs fn in the engine's next frame — an error in it is the engine's to
// show (its error screen with the message, never a silent dark one) —
// resolving once it has run, however it went.
//
function inFrame(k, fn) {
  return new Promise(resolve => k.wait(0, () => {
    try {
      fn()
    } finally {
      resolve()
    }
  }))
}
//
// The level's pictures could not be loaded: the engine shows why.
//
function failed(err) {
  throw err
}
//
// Every part of the level, then its update and draw passes.
//
function build(k) {
  BootLoader.setLoaderBarPct(BUILD_BAR.start)
  k.setGravity(CFG.game.gravity)
  const view = View.create(k)
  const sfx = Sound.create()
  Sound.startAudioContext(sfx)
  const caveSound = CaveSound.create(sfx)
  CaveSound.startAmbience(caveSound)
  const lake = CaveLake.create(k)
  const pads = Pads.create({ k, lake })
  Glow.create(k)
  const kept = keptInhabitants()
  const backdrop = Backdrop.create(k, View.windowSize(view))
  BootLoader.setLoaderBarPct(BUILD_BAR.backdrop)
  const terrain = Terrain.create({ k, onProgress: share => BootLoader.setLoaderBarPct(BUILD_BAR.backdrop + (BUILD_BAR.terrain - BUILD_BAR.backdrop) * share) })
  BootLoader.setLoaderBarPct(BUILD_BAR.terrain)
  const front = Front.create(k)
  Scene.releaseSoil()
  BootLoader.setLoaderBarPct(BUILD_BAR.front)
  const inst = {
    k,
    gone: false,
    view,
    sfx,
    caveSound,
    lake,
    backdrop,
    terrain,
    front,
    deathFlies: DeathFireflies.create({ k, z: Z_DEATH_FLIES }),
    haggy: Haggy.create({ k, seed: HAGGY_SEED, at: haggyStart(kept?.haggy), least: Beast.ROOMY }),
    haggyDare: HaggyPrey.createDare(),
    haggyCtx: { view: { left: 0, top: 0, right: 0, bottom: 0 }, prey: [], onEat: null, beings: [], poles: [], onSeize: null, onJaws: null, onBite: null, onDrop: null, onGrip: null, onWet: null },
    flyHands: { at: [], now: { x: 0, y: 0 }, visit: null },
    beastAt: { x: 0, y: 0 },
    haggyHeld: null,
    heroPrey: { kind: PREY_HERO, ahead: 0, mouthful: false, tremor: false, shake: false, first: true, always: true, felt: false },
    stepsInRow: 0,
    stepAt: -Infinity,
    landAt: -Infinity,
    runnerPrey: null,
    fireflies: Fireflies.create({ k, bounds: Layout.FIREFLY_BOUNDS, count: Layout.FIREFLY_COUNT, isOpen: (x, y) => Surface.isOpenAir(x, y, FIREFLY_PAD), kept: kept?.fireflies }),
    runners: Runner.createAll(k, kept?.runners),
    striders: Strider.createAll(k, lake, [Pads.crownSpan(pads)], kept?.striders),
    allStriders: [],
    striderFears: [],
    denFears: [],
    bubbles: null,
    fishMouths: [],
    bridge: null,
    fish: Fish.createAll(k, lake, kept?.fish),
    lurker: Lurker.create({ k, lake }),
    pads,
    trumpet: Trumpet.create({ k, lake }),
    trumpetCtx: null,
    trumpetDraw: null,
    lurkerCtx: null,
    visitIn: VISIT_EVERY,
    unseenFor: 0,
    callAfter: CALL_AFTER,
    callSpots: null,
    fishCtx: null,
    runnerFood: null,
    lakeSky: null,
    swarm: Swarm.create({ k }),
    lantern: createLantern(k),
    slug: Slug.create({ k, support: Layout.PLATFORMS.find(p => p.id === Layout.SLUG.on), surface: soilTop, landing: slugLanding, x: (Layout.SLUG.x1 + Layout.SLUG.x2) * HALF, x1: Layout.SLUG.x1, x2: Layout.SLUG.x2, push: Layout.SLUG.push, still: Layout.SLUG.still }),
    slugFall: { x1: 0, x2: 0, y: 0, vy: 0 },
    slugBulb: { x: 0, y: 0, r: 0, way: 0 },
    guard: -1,
    guardDrop: false,
    guardPinUntil: 0,
    drip: null,
    wetHero: null,
    swarmIn: 0,
    platformByBody: new Map(),
    movingLines: [],
    heroInst: null,
    safe: get(KEY_SAFE_SPOT, null),
    comeback: null,
    track: Track.create(),
    trackAt: { x: 0, y: 0 },
    den: null,
    dead: false,
    underFor: 0,
    mud: null,
    mudX: 0,
    mudY: 0,
    lift: FlyLift.create(),
    flyWant: { x: 0, y: 0 },
    underLake: false,
    drownFor: null,
    drownSlide: null,
    slideFor: 0,
    slideLegs: null,
    slideRect: { x: 0, y: 0, w: SLIDE_HALF * 2, h: SLIDE_HALF * 2 },
    drawSlideFn: null,
    inLake: false,
    lakeStirred: false,
    inTrumpet: false,
    isBraced: false,
    thrown: false,
    lastFeet: null,
    respawnAt: 0,
    deadFor: 0,
    coiledHero: null,
    coilSpots: [],
    louseWays: [],
    heroWay: 1,
    heroSides: [],
    heroWas: { x: 0, y: 0, ok: false },
    haggyWas: { x: 0, y: 0, ok: false },
    heroPace: 0,
    brushers: Brushers.create(),
    haggyPace: 0,
    graceUntil: 0,
    rightBank: false,
    crossedLake: false,
    heroSpot: null,
    deathX: 0,
    deathY: 0,
    lakeDeath: false,
    hangs: false,
    fallsIn: false,
    landY: 0,
    dropHang: null,
    airFor: 0,
    bittenHero: BittenHero.create(k),
    heldHero: null,
    eco: null,
    prongUnder: null,
    jumperParts: null,
    flyPerches: null,
    flyHomes: null,
    hopperHomes: null,
    flyBody: { x: 0, y: 0, rx: 0, ry: 0 },
    flyRest: { x: 0, y: 0, rx: HERO_RX, ry: HERO_RY, full: false },
    flyRange: 0,
    flyLure: { x: 0, y: 0, r: 0, pull: 0 },
    liftDy: 0,
    dreamView: { left: 0, top: 0, right: 0, bottom: 0 },
    flyOn: 0,
    flyOnFor: 0,
    newtsOut: [],
    buzzSlots: Array.from({ length: CaveSound.BUZZ_VOICES }, () => ({ near: 0, x: 0, who: null })),
    wingSlots: Array.from({ length: CaveSound.WING_VOICES }, () => ({ near: 0, x: 0, who: null })),
    jumperView: { left: 0, top: 0, right: 0, bottom: 0 },
    heroStill: 0,
    freshMud: false,
    heroWasX: 0,
    heroWasY: 0,
    drawView: { left: 0, top: 0, right: 0, bottom: 0 },
    room: { at: { x: 0, y: 0 }, left: 0, top: 0, right: 0, bottom: 0 },
    lakeBox: lakeBoxOf(),
    lakeSeen: true,
    lakeSkip: 0,
    lakeLag: 0,
    farTurn: 0,
    lags: new WeakMap(),
    hoppers: [],
    hopperSeats: null,
    seatHero: { x: 0, y: 0, still: 0 },
    hopperPerches: [],
    heroWasHidden: false,
    hopperPrey: [],
    hopperAt: { x: 0, y: 0 },
    flies: [],
    flyThreats: [],
    threatCount: 0,
    pitEye: -1,
    denEye: -1,
    denBeastNow: { hero: null, isFoul: false, shakes: false, isNewtOut: false },
    leaveDark: null,
    slip: Slip.create(),
    pitRoots: null,
    poolRoot: null,
    poolDrip: null,
    mudRoots: [],
    mudRootDrip: null,
    rockRoots: [],
    rockDrip: null,
    dryFlowers: null,
    poolClear: 0,
    glowShrooms: [],
    glowPool: null,
    stink: null,
    poolFumes: null,
    strollIn: STROLL_EVERY,
    glowBank: null,
    glowFor: 0,
    inGlow: new Map(),
    dreamBubble: null,
    pitDry: get(KEY_PIT_DRY, false),
    pitWither: 0,
    pitWithering: false,
    ecoNow: { hero: null, beast: null, view: { left: 0, top: 0, right: 0, bottom: 0 } },
    ecoHero: { x: 0, y: 0, feet: 0, vx: 0, grounded: false, on: undefined, prey: false, carried: false },
    heroLastX: null,
    heroLastDt: 0
  }
  inst.eco = Eco.create({ k, runners: inst.runners, hoppers: inst.hoppers, stakes: Stakes.span(), onFight: (x, y) => onNewtFight(inst, x, y), onHiss: (x, y) => onNewtHiss(inst, x, y), onStep: (x, y, speed) => onNewtStep(inst, x, y, speed), onBiteHero: (x, y, fromX) => onNewtBiteHero(inst, y, fromX), onThud: (x, y, speed) => onLouseThud(inst, x, y, speed), onCrunch: (x, y, strength, shell) => onNewtCrunch(inst, x, y, strength, shell), kept: kept?.eco, wayOpen: get(KEY_GUARD_BLIND, false), pitGnawed: inst.pitDry, onGnawed: () => onPitGnawed(inst), onBite: (x, y) => onPitBite(inst, x, y), onGnaw: (x, y) => onPitGnaw(inst, x, y), onChew: (x, y) => onPitChew(inst, x, y), onRootBite: (spot, x, y) => DryFlowers.bite(inst.dryFlowers, spot, x, y), onRootChew: spot => DryFlowers.chew(inst.dryFlowers, spot) })
  inst.dryFlowers = DryFlowers.create(k)
  Eco.setRoots(inst.eco, DryFlowers.spots(inst.dryFlowers), (on, x1, x2) => shooterStands(inst, on, x1, x2), spot => DryFlowers.eaten(inst.dryFlowers, spot))
  Fireflies.setNest(inst.fireflies, Lantern.holes(inst.lantern))
  const lakeSpan = CaveLake.openSpan(lake)
  inst.lakeSky = { x1: lakeSpan.x1, x2: lakeSpan.x2, y1: Layout.LAKE_SURFACE_Y - LAKE_SKY_TOP, y2: Layout.LAKE_SURFACE_Y - LAKE_SKY_LOW }
  inst.fishCtx = {
    prey: [],
    swarmPrey: [],
    swarm: null,
    threats: [],
    school: inst.fish,
    dread: Lurker.headOf(inst.lurker),
    onReach: prey => onFishReach(inst, prey),
    onCatch: prey => onFishCatch(inst, prey),
    onSplash: (x, strength) => onFishSplash(inst, x, strength)
  }
  inst.lurkerCtx = {
    ...Fish.forLurker(inst.fish),
    hero: null,
    sinking: null,
    runners: inst.runners,
    runnerAbout: runner => lurkerMayTake(inst, runner),
    hoppers: inst.hoppers,
    hopperAbout: hopper => lurkerMayTakeHopper(inst, hopper),
    onSeize: prey => onLurkerSeize(inst, prey),
    onSwallow: (prey, at) => onLurkerSwallow(inst, prey, at),
    onGulp: (at, event) => onLurkerGulp(inst, at, event),
    onSplash: x => onLurkerSplash(inst, x),
    onDrip: x => onLurkerDrip(inst, x),
    onLungeSnap: at => onLungeSnap(inst, at)
  }
  BootLoader.setLoaderBarPct(BUILD_BAR.made)
  inst.trumpetCtx = {
    school: inst.fish,
    headOf: Fish.swimmingHead,
    leapOf: Fish.swarmLeapingHead,
    tailOf: Fish.leapingTail,
    landingOf: Fish.leapLandingX,
    seizeFish: Fish.seize,
    holdFish: Fish.hold,
    onCatch: fish => onTrumpetCatch(inst, fish),
    onSpit: at => spitHero(inst, at)
  }
  inst.trumpetDraw = {
    hero: at => drawEatenHero(inst, at, at.angle, at.bite),
    fish: fish => Fish.onDraw(fish, View.worldRect(inst.view), true)
  }
  inst.runnerFood = {
    prey: [],
    onEat: f => Fireflies.eat(inst.fireflies, f)
  }
  inst.runnerPrey = inst.runners.map(HaggyPrey.create)
  inst.haggyCtx.onSeize = prey => onHaggySeize(inst, prey)
  inst.haggyCtx.onJaws = (prey, strength, x, y) => onHaggyJaws(inst, prey, strength, x, y)
  inst.haggyCtx.onBite = (prey, bites, x, y) => onHaggyBite(inst, prey, x, y)
  inst.haggyCtx.onDrop = (prey, x, y) => onHaggyDrop(inst, prey, x, y)
  inst.haggyCtx.onGrip = (x, y) => onHaggyGrip(inst, x, y)
  inst.flyHands.visit = (arm, x, y) => addClaws(inst, arm, x, y)
  inst.haggyCtx.onWet = (x, y) => onHaggyWet(inst, x, y)
  inst.haggyHeld = (prey, at, angle, bites, kick, chew, claws, jaws) => drawHaggyHeld(inst, prey, at, angle, bites, kick, chew, claws, jaws)
  const getHeroPos = () => heroPos(inst)
  const getView = () => View.worldRect(inst.view)
  const eyeFloors = Layout.STALK_EYES.map(floorOf)
  inst.stalkEyes = Layout.STALK_EYES.map((spot, i) => createStalkEye(inst, spot, i, eyeFloors[i], getView))
  inst.guard = Layout.STALK_EYES.findIndex(spot => spot.slug)
  inst.pitEye = Layout.STALK_EYES.findIndex(spot => spot.pit)
  inst.denEye = Layout.STALK_EYES.findIndex(spot => spot.den)
  Fireflies.setPerch(inst.fireflies, { pick: (x, y, r) => perchPick(inst, x, y, r), at: (i, spot, out) => perchAt(inst, i, spot, out), shake: (i, hard) => StalkEye.shake(inst.stalkEyes[i], hard) })
  get(KEY_GUARD_BLIND, false) && blindGuard(inst, true)
  BootLoader.setLoaderBarPct(BUILD_BAR.eyes)
  const rootNet = StalkRoots.createNet({ k, z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) })
  inst.rootNet = rootNet
  const fangs = get(KEY_SHOOTERS_DRY, false) ? get(KEY_SHOOTER_FANGS, null) : null
  inst.shooters = Layout.THORN_SHOOTERS.map((spot, i) => ThornShooter.create({ k, ...RootSystem.rootedOn(spot), scale: spot.scale, seed: spot.seed, findAround: (x, y, r, out) => shooterAround(inst, x, y, r, out), isClear: clearBetween, isSolid: isThornSoil, isStone: thornStone, strike: (x, y, a) => thornStrike(inst, x, y, a), bodyOf: (who, out) => thornBody(inst, who, out), onShoot: (x, y, aimX, aimY) => onThornShot(inst, x, y, aimX, aimY), onStick: (x, y) => onThornSound(inst, x, y, false), withered: get(KEY_SHOOTERS_DRY, false), onWither: () => onShooterWither(inst, spot), onLodge: () => set(KEY_SHOOTER_FANGS, inst.shooters.map(ThornShooter.fangsOf)), fangs: fangs?.[i], getView, guard: spot.guard }))
  inst.shooterGroup = ThornShooter.link(inst.shooters)
  inst.shooterPair = { x1: 0, x2: 0, heldFor: 0, lookX: 0 }
  const roots = RootSystem.create({ k, z: Z_STALK_ROOTS, net: rootNet, getView, getHeroPos, isShown: () => shows(inst, Layers.LAYER.STALK_EYE), onShooterPulse: i => ThornShooter.rouse(inst.shooters[i]), onEyePulse: i => StalkEye.enrage(inst.stalkEyes[i]), onHangPulse: () => HangShooter.rouse(inst.hanger) })
  inst.stalkRoots = [...roots.eyes, ...roots.shooters, roots.hang]
  inst.hanger = HangShooter.create({ k, ...RootSystem.hangsAt(), scale: Layout.HANG_SHOOTER.scale, seed: Layout.HANG_SHOOTER.seed, heroAt: out => heroUnder(inst, out), isClear: clearBetween, isSolid: isThornSoil, isStone: thornStone, strike: (x, y) => hitsHero(inst, x, y), onShoot: (x, y, aimX, aimY) => onThornShot(inst, x, y, aimX, aimY), onStick: (x, y) => onThornSound(inst, x, y, false), getView })
  inst.pitRoots = inst.pitEye >= 0 ? PitRoots.create({ k, root: inst.stalkRoots[inst.pitEye], z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) }) : null
  inst.poolRoot = inst.pitEye >= 0 ? PoolRoot.create({ k, spot: Layout.POOL_ROOT, buried: StalkRoots.mainOf(inst.stalkRoots[inst.pitEye]), dries: true, z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) }) : null
  createMudRoots(inst, getView)
  createRockRoots(inst, getView)
  inst.pitEye >= 0 && inst.pitDry && dryPit(inst, 1)
  const chamber = inst.pitEye >= 0 ? Burrow.pitFloorUnder(Layout.PIT.gnawX) : null
  const gnawAt = inst.pitRoots && PitRoots.gnawSpot(inst.pitRoots, chamber.x, chamber.y, { x: 0, y: 0 })
  gnawAt && Eco.setPitRoot(inst.eco, gnawAt)
  inst.pitRoots && Eco.setPitTouch(inst.eco, (x, y) => PitRoots.touches(inst.pitRoots, x, y))
  inst.pitRoots && Eco.setPitNearest(inst.eco, (x, y, reach) => PitRoots.gnawSpots(inst.pitRoots, [{ x, y }], reach, 0)[0] ?? null)
  gnawAt && inst.pitDry && PitRoots.restoreBites(inst.pitRoots, get(KEY_PIT_BITES, null), gnawAt)
  BootLoader.setLoaderBarPct(BUILD_BAR.roots)
  inst.bubbles = Bubbles.create({ k, lake, onPop: (x, r) => onBubblePop(inst, x, r) })
  inst.crumble = Crumble.create({ k, lake, spare: [Pads.crownSpan(pads), { x1: inst.trumpet.x - CRUMBLE_SPARE, x2: inst.trumpet.x + CRUMBLE_SPARE }], onSplash: (x, strength) => onCrumbleSplash(inst, x, strength), onBreak: (x, y) => onCrumbleBreak(inst, x, y) })
  inst.pool = Pool.create(k)
  inst.onPocketFall = (x, y) => onLouseFall(inst, inst.pool, x, y)
  inst.mud = Mud.create({ k, feet: Layout.HERO_FEET_DY, tall: POOL_HEAD })
  inst.stink = Stink.create({ k })
  inst.poolFumes = PoolFumes.create({ k, pool: inst.pool, onPop: (x, r) => onMudPop(inst, x, r, inst.pool) })
  inst.poolBank = () => Pool.drawBank(inst.pool)
  inst.den = Den.create({ k, eco: inst.eco, isRootCut: get(KEY_DEN_ROOT, false), onMudPop: (x, r, pool) => onMudPop(inst, x, r, pool), onGnaw: (x, y, isCrunch) => (isCrunch ? onPitGnaw(inst, x, y) : onPitChew(inst, x, y)), onRootCut: (x, y) => onDenRootCut(inst, x, y), onChip: (x, y, isWater) => onRootChip(inst, x, y, isWater), onLouseFall: (pool, x, y) => onLouseFall(inst, pool, x, y), striders: keptInhabitants()?.denStriders, isOpen: get(KEY_DEN_OPEN, false), eye: inst.stalkEyes[inst.denEye], onOpen: () => onDenOpen(inst), beast: denBeastCalls(inst) })
  inst.allStriders = [...inst.striders, ...inst.den.striders]
  inst.stalkEyes[inst.denEye].hidden = inst.den.hole.isOpen
  inst.den.hole.isOpen && StalkRoots.sever(inst.stalkRoots[inst.denEye])
  inst.dreamBubble = DreamBubble.create({ k, heroInst: inst.heroInst, z: Z_DREAM, url: DREAM_URL, section: SECTION })
  inst.upperLake = UpperLake.create(k)
  inst.glowPool = GlowPool.create({ k })
  inst.glowBank = () => GlowPool.drawBank(inst.glowPool)
  inst.wetHero = WetHero.create({ k, groundAt: wetGroundAt })
  inst.drip = Drip.create({ k, meets: dropMeets(inst), holes: [...Layout.CHAMBER_DRIPS.map(spot => dripHole(inst, spot))], onHit: (x, y) => onDripHit(inst, x, y) })
  inst.seeps = Seeps.create(k)
  inst.seepDrip = Drip.create({ k, meets: dropMeets(inst), holes: Seeps.holes(), onHit: (x, y) => onSeepHit(inst, x, y), gap: Seeps.DROP_GAP })
  createPoolDrip(inst)
  inst.bridge = StriderBridge.create({ k, striders: inst.striders, from: Pads.crownLine(pads).span().x2, to: Layout.BANK_TIP_X2, stop: inst.trumpet.x })
  createBodies(inst)
  inst.glowShrooms = Layout.GLOW_SHROOMS.map(spot => GlowShroom.create(k, spot)).filter(Boolean)
  inst.stakes = Stakes.create({ k })
  createHopperSeats(inst)
  createJumpers(inst)
  BootLoader.setLoaderBarPct(BUILD_BAR.world)
  setMovingLines(inst)
  inst.lookSpots = CaveLookSpots.create(at => Halo.nextTo(inst.halo, at))
  inst.heroGaze = HeroGaze.create({ level: inst, isClear: clearBetween })
  inst.way = get(KEY_WAY, HaloThings.WAY.START)
  inst.haloThings = HaloThings.create(inst, { runner: Z_RUNNERS, padsUnder: Z_LURKER, pads: Z_LAKE_SURFACE, strider: Z_LAKE_SURFACE, trumpet: Z_LURKER, pool: Z_POOL, slug: Z_SLUG, louse: Z_ECO, burrow: Z_NEWTS_BURROW }, {
    shows: key => shows(inst, key),
    way: () => inst.way,
    isOnLake: () => ridesPads(inst) || Boolean(ridesStrider(inst)),
    isGuardBlind: () => inst.guardBlind,
    areShootersDry: () => inst.shooters.every(ThornShooter.isWithered),
    fliesInSightOf: spot => fliesInSightOf(inst, spot)
  })
  inst.eco.beginStir = louse => HaloThings.beginLouseStir(inst.haloThings, louse)
  inst.halo = Halo.create({ k, section: SECTION, isOnce: true, onWink: (x, y) => onThingWinks(inst, x, y), things: inst.haloThings.list })
  const keptAt = keptPose(inst)
  spawnHero(inst, keptAt ?? entryPose())
  //
  // Started where he was last kept he is as safe as coming back from a
  // death, blinking: a level entered in a newt's pen or within a thorn
  // shooter's reach had him bitten or shot within a second of the loader
  // going — and set back again on every entry.
  //
  keptAt ? shelterStart(inst, keptAt) : hangInHole(inst)
  inst.layers = Layers.create(layersCfg(inst))
  inst.layers && setMovingLines(inst)
  inst.stopLayersTap = Layers.onToggleTap(() => toggleLayers(inst))
  initTouchInput(k)
  TouchControls.create(k, { opacity: CONTROLS_OPACITY })
  TouchControls.setVisible(true)
  addDrawLayers(inst)
  BootLoader.setLoaderBarPct(BUILD_BAR.done)
  inst.touch = Touch.create(inst.stalkEyes, inst.dryFlowers, inst.caveSound)
  k.onUpdate(() => onUpdate(inst))
  bindLeave(inst)
  //
  // Once every picture of the level is baked (some only on their first
  // draw), what they were baked from goes, and what was baked is kept.
  //
  k.wait(BAKE_INPUTS_HOLD, settleBakes)
}
//
// Per-frame gameplay: hazards, lantern, creatures, ambience and camera.
//
function onUpdate(inst) {
  const k = inst.k
  const char = inst.heroInst?.character
  if (inst.dead) updateBitten(inst) || updateRespawn(inst)
  else if (inst.inTrumpet) holdInTrumpet(inst)
  else if (inst.drownSlide) slideDown(inst)
  else if (FlyLift.isOn(inst.lift)) holdInLift(inst, char)
  else if (inst.hangs) holdInHole(char)
  else char?.exists?.() && updateHero(inst, char)
  watchDead(inst)
  watchHero(inst)
  updateDream(inst)
  Fireflies.onUpdate(inst.fireflies, heroPos(inst), isHeroAirborne(inst), standingHero(inst))
  inst.farTurn = (inst.farTurn + 1) % FAR_EVERY
  updateEco(inst)
  showHeroHidden(inst)
  updateRunners(inst)
  updateJumpers(inst)
  updateLakeSide(inst)
  releaseSwarm(inst)
  driveSwarm(inst)
  Eco.drownLice(inst.eco, Layout.POCKET_POOL, inst.onPocketFall)
  Pool.onUpdate(inst.pool)
  PoolFumes.onUpdate(inst.poolFumes, k.dt(), inst.drawView)
  updateStink(inst)
  UpperLake.onUpdate(inst.upperLake, k.dt())
  updateDen(inst)
  char?.exists?.() && keepOnRide(inst, char)
  for (let i = 0; i < inst.stalkRoots.length; i++) StalkRoots.onUpdate(inst.stalkRoots[i], k.dt())
  trackPaces(inst)
  feelTouch(inst)
  feelLice(inst)
  feelRunners(inst)
  brushPlants(inst)
  updateStalks(inst)
  HangShooter.onUpdate(inst.hanger, k.dt(), shows(inst, Layers.LAYER.STALK_EYE))
  StalkRoots.setDry(inst.rootNet, StalkRoots.DRIES.SHOOTERS, inst.shooters.reduce((sum, shooter) => sum + ThornShooter.dryness(shooter), 0) / inst.shooters.length)
  updatePit(inst)
  shows(inst, Layers.LAYER.SLUG) && Slug.onUpdate(inst.slug, k.dt(), slugHero(inst))
  slugOntoEye(inst)
  updateDryFlowers(inst)
  Drip.onUpdate(inst.drip, k.dt())
  Drip.onUpdate(inst.seepDrip, k.dt())
  Drip.onUpdate(inst.rockDrip, k.dt())
  Drip.onUpdate(inst.mudRootDrip, k.dt())
  inst.poolDrip && Drip.onUpdate(inst.poolDrip, k.dt())
  Layers.onUpdate(inst.layers)
  const focus = heroFocus(inst)
  CaveSound.onUpdate(inst.caveSound, k.dt(), focus)
  View.follow(inst.view, focus.x, focus.y, focus.vy, focus.grounded, shootersInView(inst, focus))
  View.worldRect(inst.view, inst.drawView)
  inst.lakeSeen = overlapsRect(inst.drawView, inst.lakeBox)
}
//
// The two shooters by one root, for the camera to keep both in view while the hero is in their corridor and either lives
// — or till both are dead and it has been seen (SHOOTERS_DEATH) — (null: not now).
//
function shootersInView(inst, { x, y }) {
  const { shooters, shooterPair } = inst
  const [left, right] = shooters
  watchShootersDie(shooters, shooterPair, inst.k.dt())
  const isHeld = shooterPair.heldFor > 0
  const out = isHeld ? SHOOTERS_DEATH.far : SHOOTERS_SHOWN_OUT
  const isNear = y > Math.min(left.y, right.y) - SHOOTERS_SHOWN_UP && y < Math.max(left.y, right.y) + SHOOTERS_SHOWN_DOWN
  if (!isNear || x < left.x - out || x > right.x + out || (!isHeld && shooters.every(ThornShooter.isWithered))) return null
  shooterPair.x1 = left.x
  shooterPair.x2 = right.x
  return shooterPair
}
//
// How long yet the withering shooters are held in view, and which of them a narrow view is on: the one struck first,
// then the other (see SHOOTERS_DEATH). Those found withered already are not.
//
function watchShootersDie(shooters, pair, dt) {
  const isDrying = shooters.some(ThornShooter.isWithered) && shooters.some(shooter => ThornShooter.dryness(shooter) < 1)
  pair.heldFor = isDrying ? SHOOTERS_DEATH.hold : Math.max(0, pair.heldFor - dt)
  if (!isDrying) return
  const [first, last] = ThornShooter.dryness(shooters[0]) >= ThornShooter.dryness(shooters[1]) ? shooters : [shooters[1], shooters[0]]
  pair.lookX = ThornShooter.dryness(first) < SHOOTERS_DEATH.seen ? first.x : last.x
}
//
// The stalk-eyes and the shooters by one root (as one: they shoot together) run on.
//
function updateStalks(inst) {
  const { stalkEyes, shooters, shooterGroup, drawView } = inst
  for (let i = 0; i < stalkEyes.length; i++) {
    const step = stepOf(inst, stalkEyes[i], isFarOff(drawView, stalkEyes[i]), i)
    step === null || StalkEye.onUpdate(stalkEyes[i], step)
  }
  const step = stepOf(inst, shooterGroup, areFarOff(drawView, shooters), 0)
  if (step === null) return
  for (let i = 0; i < shooters.length; i++) ThornShooter.onUpdate(shooters[i], step)
  ThornShooter.onUpdateGroup(shooterGroup, step)
}
//
// The last hall (cave-den.js) runs on.
//
function updateDen(inst) {
  Den.onUpdate(inst.den, inst.k.dt(), inst.drawView)
  inst.den.seen && updateDenStriders(inst, inst.k.dt())
  leaveByHole(inst)
}
//
// What the last hall's climber is told this frame (cave-den-beast.js).
//
function denBeastNow(inst) {
  const now = inst.denBeastNow
  const time = inst.k.time()
  now.hero = shows(inst, Layers.LAYER.HAGGY) ? heroFor(inst, Layers.LAYER.HAGGY) : null
  now.isFoul = Mud.isBait(inst.mud)
  now.shakes = time - inst.landAt <= HERO_LAND_SHAKE || (inst.stepsInRow >= HERO_TREMOR_STEPS && time - inst.stepAt <= HERO_STEP_ROW)
  now.isNewtOut = Eco.isLurkerOut(inst.eco)
  return now
}
function denBeastCalls(inst) {
  return {
    haggy: inst.haggy,
    heroPrey: inst.heroPrey,
    onBlow: strength => onDenBlow(inst, strength),
    onFall: () => onDenEyeFall(inst)
  }
}
//
// A blow of the climber's fight with the last hall's stalk-eye: the stalk creaks and whistles as it
// tosses, the climber's claws tear at it.
//
function onDenBlow(inst, strength) {
  const eye = inst.stalkEyes[inst.denEye]
  const near = CaveSound.nearOf(heroFocus(inst), eye.x, eye.y, FIGHT_HEAR)
  CaveSound.playThrash(inst.caveSound, near, BLOW_LEAST + (1 - BLOW_LEAST) * strength, eye.x)
  CaveSound.playFlesh(inst.caveSound, near * BLOW_FLESH, Math.random() < HALF, eye.x)
}
//
// The stalk-eye comes out of the ground: the soil bursts, the way down is open (kept).
//
function onDenOpen(inst) {
  const { x } = Layout.DEN_HOLE
  const near = CaveSound.nearOf(heroFocus(inst), x, inst.den.hole.box.ground, FIGHT_HEAR)
  CaveSound.playSnap(inst.caveSound, near, x)
  CaveSound.playRopeStrain(inst.caveSound, ROOT_FALL, near, x)
  near > 0 && inst.k.shake(TEAR_SHAKE)
  StalkRoots.sever(inst.stalkRoots[inst.denEye])
  set(KEY_DEN_OPEN, true)
}
function onDenEyeFall(inst) {
  StalkEye.layAt(inst.stalkEyes[inst.denEye], Z_DEN_LAID)
  const { x } = Layout.DEN_HOLE
  CaveSound.playSplat(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, inst.den.hole.box.ground, FIGHT_HEAR), x)
}
//
// Down the way out of the cave the level is done: the menu opens, the cave marked completed; next time it starts anew.
//
function leaveByHole(inst) {
  const char = inst.heroInst?.character
  if (inst.leaveDark) return darken(inst)
  if (inst.dead || !char?.exists?.() || !Den.isGoneDown(inst.den, char.pos.x, char.pos.y)) return
  const { k } = inst
  inst.heroInst.controlsDisabled = true
  set(KEY_COMPLETED, true)
  set(KEY_SAFE_SPOT, null)
  inst.leaveDark = k.add([k.rect(k.width(), k.height()), k.pos(0, 0), k.color(getRGB(k, CFG.visual.colors.menu.platformColor)), k.opacity(0), k.z(Z_LEAVE_DARK), k.fixed()])
}
//
// The screen goes dark as he falls (LEAVE_DARK s); then the menu.
//
function darken(inst) {
  const dark = inst.leaveDark
  if (dark.opacity >= 1) return
  dark.opacity = Math.min(1, dark.opacity + inst.k.dt() / LEAVE_DARK)
  dark.opacity >= 1 && createLevelTransition(inst.k, SCENE_NAME)
}
//
// The last hall's small root is gnawed through (kept): it snaps, and the big one comes down creaking.
//
function onDenRootCut(inst, x, y) {
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR)
  CaveSound.playSnap(inst.caveSound, near, x)
  CaveSound.playRopeStrain(inst.caveSound, ROOT_FALL, near, x)
  set(KEY_DEN_ROOT, true)
}
//
// A stick of the broken small root knocks on the ramp, or falls into the lake.
//
function onRootChip(inst, x, y, isWater) {
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR)
  if (!isWater) return CaveSound.playCrunch(inst.caveSound, near, CHIP_KNOCK, HaggyPrey.crunchTime(CHIP_KNOCK), false, x)
  stirDenLake(inst, x, CHIP_WAVE)
  CaveSound.playFishSplash(inst.caveSound, CHIP_FALL, near, x)
}
//
// A woodlouse goes under in a muddy pool too deep for it: a splash.
//
function onLouseFall(inst, pool, x, y) {
  pool === inst.den?.lake ? stirDenLake(inst, x, LOUSE_WAVE) : Pool.disturb(pool, x, LOUSE_WAVE)
  CaveSound.playFishSplash(inst.caveSound, LOUSE_FALL, CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR), x)
}
//
// The lake's life — its water, fish, lurker, trumpeter, pads,
// striders, bubbles: every frame while the lake is near the view
// (lakeSeen: lakeBox round it); else every LAKE_EVERY-th frame, run on by
// the time gone since (no more than LAKE_DT_MOST s at once) — on as ever,
// for a third of the work, and nothing of it drawn.
//
function updateLakeSide(inst) {
  inst.lakeLag += inst.k.dt()
  inst.lakeSkip = inst.lakeSeen ? 0 : (inst.lakeSkip + 1) % LAKE_EVERY
  if (inst.lakeSkip) return
  const dt = Math.min(LAKE_DT_MOST, inst.lakeLag)
  inst.lakeLag = 0
  updateLurker(inst, dt)
  updateLakeLife(inst, dt)
}
//
// How long to run on what lives in the level this frame (s): the frame's time by the view; far off it
// (isFar), the time gone since it last ran, or null — not this frame (see FAR_PAD; `turn`: which of
// the frames is its).
//
function stepOf(inst, who, isFar, turn) {
  const lag = (inst.lags.get(who) ?? 0) + inst.k.dt()
  const waits = isFar && (inst.farTurn + turn) % FAR_EVERY !== 0
  inst.lags.set(who, waits ? lag : 0)
  if (waits) return null
  return isFar ? Math.min(FAR_DT_MOST, lag) : lag
}
function isFarOff(view, at, pad = FAR_PAD) {
  return at.x < view.left - pad || at.x > view.right + pad || at.y < view.top - pad || at.y > view.bottom + pad
}
function areFarOff(view, list, pad = FAR_PAD) {
  for (let i = 0; i < list.length; i++) if (!isFarOff(view, list[i], pad)) return false
  return true
}
function overlapsRect(view, box) {
  return box.x2 > view.left && box.x1 < view.right && box.y2 > view.top && box.y1 < view.bottom
}
//
// The rect round the lake (see LAKE_PAD, LAKE_ABOVE) its life is seen in
// (measured once per level: its water's deepest bed).
//
function lakeBoxOf() {
  let bed = Layout.LAKE_SURFACE_Y
  Ground.waterColumns().beds.forEach(y => Number.isNaN(y) || (bed = Math.max(bed, y)))
  return { x1: Layout.LAKE_X1 - LAKE_PAD, x2: Layout.LAKE_X2 + LAKE_PAD, y1: Layout.LAKE_SURFACE_Y - LAKE_ABOVE, y2: bed + LAKE_PAD }
}
//
// Frees a hero left dead (see DEAD_MAX): once he has been out of the world
// that long, whatever held him is let go of and he comes back.
//
function watchDead(inst) {
  inst.deadFor = inst.dead ? inst.deadFor + inst.k.dt() : 0
  if (inst.deadFor < DEAD_MAX) return
  inst.coiledHero = null
  inst.respawnAt = Math.min(inst.respawnAt, inst.k.time())
  inst.deadFor = 0
}
//
// A living hero on his own feet is drawn: his picture never left hidden
// (only one held by the trumpeter is drawn by something else), nor made
// see-through but by his own blink or the layers panel's tick.
//
function keepHeroShown(inst, char) {
  const hero = inst.heroInst
  hero.isSubmerging = false
  char.hidden = false
  !Hero.isBlinking(hero) && !heroHidden(inst) && (char.opacity = 1)
}
function updateHero(inst, char) {
  //
  // Pixel snap only on the ground: Kaplay steps physics at a fixed rate and
  // smooths the body between steps only while nothing else moves it, so
  // snapping in the air made jumps and falls stutter. Not while he rides
  // the lurker's head, the pad plant's leaves or a strider: Kaplay
  // carries him by their slow fractions of a pixel, which rounding would
  // lose (or add), letting him creep along them.
  //
  keepHeroShown(inst, char)
  inst.heroInst.freePos = ridesLurker(inst) || ridesPads(inst) || Boolean(ridesStrider(inst)) || inst.drownFor !== null
  inst.thrown && settleThrow(inst, char)
  //
  // Wading in the pool, what of him goes into its banks is hidden
  // (Pool.drawBank).
  //
  Hero.setClipOut(inst.heroInst, heroClipOf(inst, char))
  if (holdBreath(inst, char)) return killHero(inst)
  trackMud(inst, char)
  char.isGrounded() && Hero.snapPosToPixels(inst.heroInst)
  rideGround(inst, char)
  slipOnMud(inst)
  blockSides(inst, char)
  trackLanding(inst, char)
  Lantern.onUpdate(inst.lantern, shows(inst, Layers.LAYER.MUSHROOM) ? inst.heroInst : null) && lanternBounce(inst)
  trackSafeSpot(inst, char)
  watchThings(inst)
  LookSpots.onUpdate(inst.lookSpots, inst.heroInst, inst.k.dt(), !inst.thrown && !inst.underLake && !WetHero.lookAt(inst.wetHero), Halo.lookAt(inst.halo))
  HeroGaze.onUpdate(inst.heroGaze, inst.heroInst, Hero.standsStill(inst.heroInst), inst.drawView)
  WetHero.onUpdate(inst.wetHero, inst.underLake || inst.thrown ? null : inst.heroInst, inst.k.dt())
  Hero.setGaze(inst.heroInst, Halo.lookAt(inst.halo) ?? WetHero.lookAt(inst.wetHero) ?? LookSpots.glancedAt(inst.lookSpots) ?? HeroGaze.seenAhead(inst.heroGaze))
  const { x, y } = char.pos
  const feet = y + Layout.HERO_FEET_DY
  const prevFeet = inst.lastFeet ?? feet
  inst.lastFeet = feet
  if (!inst.thrown && shows(inst, Layers.LAYER.TRUMPET) && Trumpet.takes(inst.trumpet, x, feet, prevFeet)) return grabByTrumpet(inst, char)
  const onPads = shows(inst, Layers.LAYER.PADS) && Pads.holds(inst.pads, x, feet)
  const held = onPads || (shows(inst, Layers.LAYER.STRIDERS) && inst.allStriders.some(strider => Strider.holds(strider, x, feet)))
  char.z = !onPads && isInLakes(x, y + SHORE_DIP) ? Z_WADING_HERO : CFG.visual.zIndex.player
  wadeLake(inst, char, !held && isInLakes(x, y))
  if (!heroHidden(inst) && Stakes.hits(inst.stakes, x, feet, STAKE_HALF)) return killHero(inst, Layout.STAKES.backX)
  if (poisonedByGlowPool(inst, x, feet)) return killHero(inst, Layout.GLOW_POOL.backX)
  y > FALL_OUT_Y && !inst.leaveDark && killHero(inst)
}
//
// What of the hero is hidden: wading in the pool or in the glowing pool,
// what of him goes into its banks' soil (Pool.drawBank, GlowPool.drawBank).
//
function heroClipOf(inst, char) {
  const feet = char.pos.y + Layout.HERO_FEET_DY
  const pool = mudPoolAt(inst, char.pos.x, feet)
  if (pool) return pool === inst.pool ? inst.poolBank : inst.den.mudBank
  return GlowPool.holds(inst.glowPool, char.pos.x, feet) ? inst.glowBank : null
}
//
// The hero by the glowing pool (see GLOW_DIE): once a foot of his has been
// in it the time runs, his eyes darting and he trembling from that first
// touch on — in it or out of it, walking or jumping — whether it is time
// now for him to break into his fireflies. A hidden hero (the layers panel's
// tick) it does nothing to, as nothing in the cave does.
//
function poisonedByGlowPool(inst, x, feet) {
  heroHidden(inst) && clearGlow(inst)
  if (isPoolSafe(inst) || heroHidden(inst)) return false
  const pool = inst.glowPool
  const touches = GlowPool.holds(pool, x - FOOT_DX, feet - FOOT_IN) || GlowPool.holds(pool, x + FOOT_DX, feet - FOOT_IN)
  if (!touches && inst.glowFor === 0) return false
  inst.glowFor += inst.k.dt()
  Hero.setPanic(inst.heroInst, true)
  return inst.glowFor >= GLOW_DIE
}
//
// How long he has been all under the pool's or the lake's water (see
// POOL_DROWN), his eyes darting about in a panic all the while: whether he drowns now
// (too long under or too deep, POOL_DEEP). A hidden hero walks along the bed unharmed.
//
function holdBreath(inst, char) {
  const { x, y } = char.pos
  const head = y + Layout.HERO_FEET_DY - POOL_HEAD
  inst.underLake = isInLakes(x, y - POOL_HEAD)
  const under = !heroHidden(inst) && (inst.underLake || Boolean(mudPoolAt(inst, x, head)))
  Hero.setPanic(inst.heroInst, under || inst.drownFor !== null)
  if (inst.drownFor !== null) return (inst.drownFor += inst.k.dt()) >= LAKE_DROWN_SEC
  inst.underFor = under ? inst.underFor + inst.k.dt() : 0
  return under && (inst.underFor >= POOL_DROWN || Layout.isInLake(x, y - POOL_HEAD - POOL_DEEP) || Boolean(mudPoolAt(inst, x, head - POOL_DEEP)))
}
//
// Landings are heard by the level, not by the hero's own landing hook (it
// misses landings after the jump key was let go in the air): after a real
// time in the air, the first grounded frame plays the landing. A jump —
// its take-off (he leaves the ground going up) and its landing —
// startles the runners near.
//
function trackLanding(inst, char) {
  if (!char.isGrounded()) {
    inst.airFor === 0 && (char.vel?.y ?? 0) < 0 && startleRunners(inst, char.pos)
    inst.airFor += inst.k.dt()
    return
  }
  if (inst.airFor >= LAND_MIN_AIR) {
    playHeroStep(inst, inst.heroInst, true)
    startleRunners(inst, char.pos)
    inst.fallsIn && Hero.sitDizzy(inst.heroInst)
    inst.fallsIn = false
  }
  inst.airFor = 0
}
//
// The burrows' world runs on: it is told where the hero is (his middle
// and feet — across where he truly is (Hero.exactX), not where he is
// drawn: his place steps whole pixels, 4 a frame and now and then 3, and
// a row of woodlice he pushed took his pace for 240 and 180 px/s by
// turns and shook —, how fast he goes along — from where he was last
// frame, over that frame's own time (he made the step with it: over this
// frame's, an uneven frame gave his pace a tenth off and more) —: his
// run is no speed of his body's —, what he stands on), where the
// climber's head is, and what is in sight.
//
function updateEco(inst) {
  const char = inst.heroInst?.character
  const now = inst.ecoNow
  const hero = inst.ecoHero
  const dt = inst.k.dt()
  const about = !inst.dead && !inst.underLake && !inst.inTrumpet && !heroHidden(inst) && Boolean(char?.exists?.())
  const x = about ? Hero.exactX(inst.heroInst) : 0
  if (about) {
    hero.vx = inst.heroLastX === null || inst.heroLastDt <= 0 ? 0 : (x - inst.heroLastX) / inst.heroLastDt
    hero.x = x
    hero.y = char.pos.y
    hero.feet = char.pos.y + Layout.HERO_FEET_DY
    hero.grounded = char.isGrounded()
    hero.on = inst.stepPlatform?.id
    hero.prey = !isRespawnGrace(inst)
    hero.carried = FlyLift.isOn(inst.lift)
  }
  inst.heroLastX = about ? x : null
  inst.heroLastDt = dt
  now.hero = about ? hero : null
  now.beast = beastNear(inst)
  View.worldRect(inst.view, now.view)
  const step = stepOf(inst, inst.eco, isEcoFar(inst.eco, now.view), ECO_TURN)
  step === null || Eco.onUpdate(inst.eco, step, now)
}
function isEcoFar(eco, view) {
  return areFarOff(view, eco.aphids, ECO_PAD) && areFarOff(view, eco.worms, ECO_PAD) && areFarOff(view, eco.lice, ECO_PAD) && areFarOff(view, eco.newts, ECO_PAD)
}
//
// The climber in sight (null: none is).
//
function beastNear(inst) {
  return inst.haggy.visible ? inst.haggy.body : null
}
//
// The grasshoppers and the flies (cave-hopper.js, cave-fly.js), each at
// its spot (laid out: hopperHomes, flyHomes), all from one atlas of parts.
//
function createJumpers(inst) {
  inst.jumperParts = JumperParts.create(inst.k)
  inst.flyPerches = flyPerches(inst)
  inst.flyHomes = flyHomes()
  inst.hopperHomes = hopperHomes()
  setKindCount(inst, Layers.LAYER.HOPPERS, Layout.HOPPER_COUNT)
  setKindCount(inst, Layers.LAYER.FLIES, inst.flyHomes.length)
}
//
// The i-th grasshopper or fly: at its kind's spots in turn — a
// grasshopper past the first round of them up to JUMPER_SPREAD px either
// way off its spot (two on one spot would stand as one; it is put on the
// surface nearest), a fly right at it (it darts off at once).
//
function newHopper(inst, i) {
  const spot = inst.hopperHomes[i % inst.hopperHomes.length]
  const off = i < inst.hopperHomes.length ? 0 : (Math.random() * 2 - 1) * JUMPER_SPREAD
  return Hopper.create({ k: inst.k, parts: inst.jumperParts, x: spot.x + off, y: spot.y, top: Layout.HOPPER_TOP, perches: inst.hopperPerches, eyes: hopperEyesOf(inst), onJump: (x, y) => onHopperJump(inst, x, y), onLand: (x, y, speed) => onHopperLand(inst, x, y, speed) })
}
//
// A grasshopper springs off: a light, soft push-off, as loud as it is
// near the hero.
//
function onHopperJump(inst, x, y) {
  CaveSound.playHop(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, HOP_HEAR), x)
}
//
// A grasshopper comes down on the soil: a soft tap, as loud as it is near
// the hero and as hard as it came down (HOP_LAND_FULL px/s and over: all
// of it; HOP_LAND_LEAST of it at the softest).
//
function onHopperLand(inst, x, y, speed) {
  const hard = Math.max(HOP_LAND_LEAST, Math.min(1, speed / HOP_LAND_FULL))
  CaveSound.playHopLand(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, HOP_HEAR) * hard, x)
}
function newFly(inst, i) {
  const spot = inst.flyHomes[i % inst.flyHomes.length]
  const { zone, lure } = spot.swarm
  const fly = Fly.create({ k: inst.k, parts: inst.jumperParts, x: spot.x, y: spot.y, perches: inst.flyPerches, top: Layout.JUMPER_TOP, zone, lureZone: lure, swarm: true })
  fly.of = spot.swarm
  return fly
}
//
// The grasshoppers' spots (see HOPPER_SEED).
//
function hopperHomes() {
  const rng = createSeededRandom(HOPPER_SEED)
  const all = Surface.crawlRuns().flatMap(run => run.pts.filter(p => p.y > Layout.HOPPER_TOP))
  const tops = all.filter(p => p.ny < -HOPPER_UP)
  const out = [...Layout.HOPPERS]
  for (let n = 0; n < HOPPER_TRIES && out.length < Layout.HOPPER_COUNT && tops.length; n++) {
    const from = rng() < HOPPER_ANYWHERE ? all : tops
    const p = from[Math.floor(rng() * from.length)]
    if (!Surface.isOpenAir(p.x + p.nx * HOPPER_ROOM, p.y + p.ny * HOPPER_ROOM, HOPPER_ROOM) || Layout.isInLake(p.x, p.y) || Layout.isInPool(p.x, p.y, HOPPER_ROOM) || out.some(q => Math.hypot(q.x - p.x, q.y - p.y) < HOPPER_APART)) continue
    out.push({ x: p.x, y: p.y })
  }
  return out
}
//
// The flies' spots (see FLY_SEED).
//
function flyHomes() {
  return Layout.FLY_SWARMS.flatMap(homesOf)
}
function homesOf(swarm) {
  const rng = createSeededRandom(FLY_SEED)
  const out = []
  const zone = swarm.home
  for (let n = 0; n < FLY_TRIES && out.length < swarm.count; n++) {
    const x = zone.x1 + FLY_CLEAR + rng() * (zone.x2 - zone.x1 - FLY_CLEAR * 2)
    const y = zone.y1 + FLY_CLEAR + rng() * (zone.y2 - zone.y1 - FLY_CLEAR * 2)
    if (!Surface.isOpenAir(x, y, FLY_CLEAR) || Layout.isInLake(x, y) || Layout.isInPool(x, y, FLY_CLEAR) || out.some(p => Math.hypot(p.x - x, p.y - y) < FLY_APART)) continue
    out.push({ x, y, swarm })
  }
  return out
}
//
// What the flies may land on besides the soil: every spot the aphids sit
// on on a plant (not their perches by the walls and on the stones: off
// the soil, a fly sat there in the air), the tops of the plants' leaves
// (Front.plantPerches: those in front of the hero marked `front`), the
// lily pads' crown of leaves (a spot every PERCH_STEP px) and the lantern
// mushroom's cap.
//
function flyPerches(inst) {
  const out = []
  inst.eco.hosts.forEach(host => Aphid.isPerch(host) || host.xs.forEach((x, i) => out.push({ x, y: host.ys[i] })))
  out.push(...Front.plantPerches())
  const span = Pads.crownSpan(inst.pads)
  const crown = Pads.crownLine(inst.pads)
  for (let x = span.x1 + PERCH_STEP; x < span.x2; x += PERCH_STEP) {
    const y = crown.at(x)
    y !== null && out.push({ x, y })
  }
  out.push(...Lantern.capSpots(inst.lantern))
  return out
}
//
// The grasshoppers mind the hero; the flies everything near them (see
// FLY_FEAR: what is shown and about — the grasshoppers too) — but the
// hero drawing them (see FLY_SEED): nothing else then; all of them on
// him, they lift him.
//
function updateJumpers(inst) {
  const dt = inst.k.dt()
  const hero = heroPos(inst)
  const view = View.worldRect(inst.view, inst.jumperView)
  const calm = heroCalm(inst, hero, dt)
  const newts = newtsOut(inst)
  for (let i = 0; i < inst.hoppers.length; i++) {
    const hopper = inst.hoppers[i]
    const step = stepOf(inst, hopper, isFarOff(view, hopper), i)
    step === null || Hopper.onUpdate(hopper, step, hero, nearView(view, hopper), inst.heroStill, newts)
  }
  const bait = (inst.freshMud || inst.heroStill >= BAIT_STILL) && drawsFlies(inst, hero) ? heroRest(inst, hero, dt) : null
  const lure = bait ? null : heroLure(inst, hero)
  const count = bait ? 0 : flyThreats(inst, calm || FlyLift.isOn(inst.lift) ? null : hero, lure ? lure.pull : 0)
  const body = FlyLift.isOn(inst.lift) ? null : heroBody(inst, hero)
  const swarm = swarmBy(hero)
  for (let i = 0; i < inst.flies.length; i++) {
    const fly = inst.flies[i]
    const isHis = fly.of === swarm
    Fly.onUpdate(fly, dt, inst.flyThreats, count, nearView(view, fly), body, isHis ? bait : null, isHis ? lure : null)
  }
  bait?.full && liftHero(inst, hero)
  FlyLift.isOn(inst.lift) && flyHero(inst, dt)
  TouchControls.setFlight(FlyLift.isOn(inst.lift))
  updateWingSounds(inst)
}
//
// The swarm the hero is by: the last hall's down there, else the chamber's.
//
function swarmBy(hero) {
  return Layout.FLY_SWARMS[hero && isInDen(hero.y) ? 1 : 0]
}
//
// The hero's dream (see DREAM_URL): it may come up while he stands in the
// cave on his own, has not yet crossed the lake and its bubble fits the
// view.
//
function updateDream(inst) {
  const char = inst.heroInst?.character
  const about = !inst.dead && !inst.underLake && !inst.inTrumpet && !inst.crossedLake && !FlyLift.isOn(inst.lift) && Boolean(char?.exists?.())
  const view = View.worldRect(inst.view, inst.dreamView)
  DreamBubble.onUpdate(inst.dreamBubble, inst.k.dt(), about, about && isByLake(char.pos) && fitsDream(view, char.pos), true, view)
}
//
// Whether a point lies by the lake, where the hero may dream (DREAM_ZONE).
//
function isByLake(at) {
  return at.x >= DREAM_ZONE.x1 && at.x <= DREAM_ZONE.x2 && at.y <= DREAM_ZONE.y2
}
//
// Whether the dream's bubble by a point lies whole in the view.
//
function fitsDream(view, at) {
  return at.x >= view.left && at.x + DREAM_REACH.right <= view.right && at.y - DREAM_REACH.up >= view.top
}
//
// Whether the hero draws the flies now (see FLY_SEED): muddy, not in the
// pool's water deeper than to his middle (wading in its shallows they come
// for him all the same), not carried nor ridden by them already.
//
function drawsFlies(inst, hero) {
  if (!hero || !Mud.isBait(inst.mud) || FlyLift.isOn(inst.lift) || !shows(inst, Layers.LAYER.FLIES)) return false
  return !mudPoolAt(inst, hero.x, hero.y) && hero.x < (swarmBy(hero).until ?? Infinity)
}
//
// All the flies on him: they lift him (no weight, his own control off:
// he steers them, flyHero — standing as on the ground the while, full
// height and idle, his legs hanging). His body is not drawn
// right at his middle the while: his legs keep on the ground under him as
// long as they reach it and his body with them (Hero.bodyDy; liftDy: how
// far, as the flies took hold) — the flies ride his body, not his middle
// (drawFlies), by whole px as his body's picture lies on them (liftDy
// and their ride each rounded by itself: the difference rounded, they
// stepped a px off his outline and back as he rose).
//
function liftHero(inst, hero) {
  const flies = inst.flies.filter(Fly.isOnHero)
  if (!flies.length) return
  const h = inst.heroInst
  inst.liftDy = Math.round(Hero.bodyDy(h))
  const char = h.character
  dropOffStep(inst)
  h.controlsDisabled = true
  h.carrierGrounded = true
  char.gravityScale = 0
  char.vel.x = 0
  char.vel.y = 0
  releaseGamePhysicalKeys()
  inst.freshMud = false
  startRange(inst, hero)
  FlyLift.start(inst.lift, hero.x, hero.y, flies)
}
//
// How much of a walk's worth of his mud each px of this flight wears off, where
// the swarm carries him only so far (see FLY_SPARE; 0: it carries him anywhere).
//
function startRange(inst, hero) {
  const { until } = swarmBy(hero)
  inst.flyRange = until ? Mud.runLeft(inst.mud, FLY_HOLD) / ((until - hero.x) * FLY_SPARE + FLY_RISE) : 0
}
//
// Carried: where the flies have him now (his mud worn off by flyHero).
//
function holdInLift(inst, char) {
  if (!char?.exists?.()) return
  const at = FlyLift.anchorOf(inst.lift)
  char.moveTo(at.x, at.y)
  char.vel.x = 0
  char.vel.y = 0
  inst.mudX = at.x
  inst.mudY = at.y
  Hero.setLook(inst.heroInst, Mud.lookOf(inst.mud, at.y))
  watchThings(inst)
  Hero.setGaze(inst.heroInst, Halo.lookAt(inst.halo))
}
//
// What winks at him (cave-halo-things.js), on his feet and in the air.
//
function watchThings(inst) {
  Halo.onUpdate(inst.halo, inst.k.dt(), heroPos(inst), Hero.canLook(inst.heroInst))
}
//
// The flies carry him on a frame as he steers them (see FLY_WIPE): his
// mud worn off by the way; down on the ground they set him down and stay
// on him, worn clean they drop him. Carried he stays idle, facing as he
// was taken (turned with the arrows, his mud's picture flipped over).
//
function flyHero(inst, dt) {
  const at = FlyLift.anchorOf(inst.lift)
  if (overGuard(inst, at)) return dropOnGuard(inst)
  const x = at.x
  const y = at.y
  const step = FlyLift.steer(inst.lift, dt, flyWant(inst), bodyInSoil, feetInSoil)
  const flown = Math.hypot(at.x - x, at.y - y)
  Mud.wipe(inst.mud, inst.flyRange > 0 ? (flown + FLY_LINGER * dt) * inst.flyRange : flown * FLY_WIPE + FLY_WEAR * dt, false)
  if (step.landed || Mud.lureShare(inst.mud) < FLY_HOLD || isFarEnough(inst, at)) setDown(inst)
}
//
// Whether the last hall's swarm has carried him as far as it does (its `until`).
//
function isFarEnough(inst, at) {
  return inst.flyRange > 0 && at.x >= swarmBy(at).until
}
//
// Whether the flies have carried him into the air over the guarding
// stalk-eye under the prong (Layout.GUARD_SKY) while it sees and may take
// him (not blind, not hidden by the layers panel; he not safe just after
// coming back).
//
function overGuard(inst, at) {
  const eye = inst.stalkEyes[inst.guard]
  const sky = Layout.GUARD_SKY
  return Boolean(eye) && !eye.blind && !isRespawnGrace(inst) && shows(inst, Layers.LAYER.STALK_EYE) && at.x >= sky.x1 && at.x <= sky.x2 && at.y >= sky.top && !isInDen(at.y)
}
//
// Over the guarding stalk-eye the flies throw him down onto its eye (see
// GUARD_FALL_LEAST; thrown, pinned: no control till GUARD_PIN s are out —
// guardDrop), and it goes for him at once — dropping what it holds for
// him (its dropFor) — and strangles him in its coil, then throws him over
// to its side.
//
function dropOnGuard(inst) {
  setDown(inst)
  const eye = inst.stalkEyes[inst.guard]
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.exists?.()) return
  const time = Math.sqrt(2 * Math.max(GUARD_FALL_LEAST, eye.y - Layout.HERO_FEET_DY - char.pos.y) / CFG.game.gravity)
  hero.controlsDisabled = true
  char.vel.x = (eye.x - char.pos.x) / time
  char.vel.y = 0
  inst.thrown = true
  inst.guardDrop = true
  inst.guardPinUntil = inst.k.time() + GUARD_PIN
  StalkEye.touchedBy(eye, COIL_HERO)
}
//
// Whether the flies carry him now with nothing solid between him and a spot.
//
function fliesInSightOf(inst, { x, y }) {
  const hero = FlyLift.isOn(inst.lift) ? heroPos(inst) : null
  return Boolean(hero) && clearBetween(hero.x, hero.y, x, y)
}
//
// Where he steers the flies (see FLY_WIPE): -1 … 1 across (right +) and
// down (+).
//
function flyWant(inst) {
  const k = inst.k
  const left = isAnyKeyDown(k, CFG.controls.moveLeft)
  const right = isAnyKeyDown(k, CFG.controls.moveRight)
  const up = isAnyKeyDown(k, CFG.controls.jump) || TouchControls.isJumpHeld()
  const down = isAnyKeyDown(k, CFG.controls.moveDown)
  inst.flyWant.x = Number(right) - Number(left)
  inst.flyWant.y = Number(down) - Number(up)
  return inst.flyWant
}
//
// Whether his body with its middle at (x, y) would lie in soil (see
// FLY_BODY): its corners, its sides' middles, its head and its feet.
//
function bodyInSoil(x, y) {
  const b = FLY_BODY
  const top = Math.round(y - b.up)
  const mid = Math.round(y)
  const low = Math.round(y + b.down)
  const l = Math.round(x - b.half)
  const r = Math.round(x + b.half)
  const c = Math.round(x)
  return Surface.isSoil(l, top) || Surface.isSoil(r, top) || Surface.isSoil(c, top) || Surface.isSoil(l, mid) || Surface.isSoil(r, mid) || Surface.isSoil(l, low) || Surface.isSoil(r, low) || Surface.isSoil(c, low)
}
//
// Whether his feet with his middle at (x, y) would stand in soil (see
// FLY_BODY): soil under a side of his or his middle with none level with
// his middle over it — the ground under him, not a ledge's side by him.
//
function feetInSoil(x, y) {
  const b = FLY_BODY
  const low = Math.round(y + b.down)
  const mid = Math.round(y)
  return FEET_AT.some(side => {
    const at = Math.round(x + side * b.half)
    return Surface.isSoil(at, low) && !Surface.isSoil(at, mid)
  })
}
//
// Set down (on the ground, or dropped where he is): the flies fly off
// him; his weight and his control back.
//
function setDown(inst) {
  const flies = FlyLift.fliesOf(inst.lift)
  FlyLift.release(inst.lift)
  flies.forEach(Fly.release)
  const h = inst.heroInst
  const char = h?.character
  if (!char?.exists?.()) return
  char.gravityScale = 1
  h.controlsDisabled = false
  h.carrierGrounded = false
  inst.prevBottom = undefined
  inst.sideX = char.pos.x
  inst.lastFeet = null
}
//
// Carried by the flies as he dies, sinks or is caught: they let him go
// and fly off (left on, they went on carrying a hero with no body — and
// held the next one where he had died).
//
function dropLift(inst) {
  FlyLift.isOn(inst.lift) && setDown(inst)
}
//
// The pool's mud on him (cave-mud.js): in its water, muddy as high on him
// as it comes (all over once he has been all under it) and fresh (see
// freshMud); on his way after that it wears off (the faster in the air);
// drawn over him. And the red pool's dye, while its water is deadly: as
// high as it has come on him, till he dies.
//
function trackMud(inst, char) {
  const { x, y } = char.pos
  const feet = y + Layout.HERO_FEET_DY
  const moved = Math.hypot(x - inst.mudX, y - inst.mudY)
  const pool = mudPoolAt(inst, x, feet)
  const wet = pool ? (feet - pool.level) / POOL_HEAD : 0
  const share = pool && inst.underFor > 0 ? 1 : wet
  inst.mudX = x
  inst.mudY = y
  if (heroHidden(inst)) Mud.fade(inst.mud)
  else if (!isPoolSafe(inst)) Mud.dye(inst.mud, Math.max(GlowPool.depthAt(inst.glowPool, x - FOOT_DX, feet), GlowPool.depthAt(inst.glowPool, x + FOOT_DX, feet)) / POOL_HEAD)
  share > 0 && (inst.freshMud = true)
  share > 0 ? Mud.soak(inst.mud, share) : Mud.wipe(inst.mud, moved, !char.isGrounded())
  Hero.setLook(inst.heroInst, Mud.lookOf(inst.mud, y))
}
//
// The stink rising off the hero come out of the muddy pool (cave-stink.js:
// as much as the mud on him lures the flies; none while he is in its
// water).
//
function updateStink(inst) {
  const hero = heroPos(inst)
  const out = hero && !mudPoolAt(inst, hero.x, hero.y + Layout.HERO_FEET_DY)
  Stink.onUpdate(inst.stink, inst.k.dt(), out ? hero : null, Mud.lureShare(inst.mud))
}
//
// The flies' buzz (CaveSound.BUZZ_VOICES voices) and the grasshoppers'
// wings (CaveSound.WING_VOICES): the nearest of those in the air (a fly)
// or flapping (a grasshopper) within BUZZ_HEAR px of the hero, one a
// voice, as loud as they are near — a fly in its own tone — the more of
// them about, the more voices over one another; none of a kind while its
// layer is hidden.
//
function updateWingSounds(inst) {
  const ear = heroFocus(inst)
  shows(inst, Layers.LAYER.FLIES) || letGo(inst.buzzSlots)
  shows(inst, Layers.LAYER.HOPPERS) || letGo(inst.wingSlots)
  heard(inst.buzzSlots, shows(inst, Layers.LAYER.FLIES) ? inst.flies : NO_PREY, Fly.isFlying, ear)
  heard(inst.wingSlots, shows(inst, Layers.LAYER.HOPPERS) ? inst.hoppers : NO_PREY, Hopper.isFlapping, ear)
  for (let i = 0; i < inst.buzzSlots.length; i++) CaveSound.setBuzz(inst.caveSound, i, inst.buzzSlots[i].near, inst.buzzSlots[i].x, inst.buzzSlots[i].who?.tone)
  for (let i = 0; i < inst.wingSlots.length; i++) CaveSound.setWings(inst.caveSound, i, inst.wingSlots[i].near, inst.wingSlots[i].x)
}
//
// The voices' holders let go of (their layer hidden): one kept its voice
// for as long as it flew, shown or not, and went on buzzing unseen.
//
function letGo(slots) {
  for (let i = 0; i < slots.length; i++) slots[i].who = null
}
//
// The loudest of a list heard (isOn), one in each slot: one still heard
// keeps its slot (its voice stays its own), the others take the quietest
// slots, if they are louder than those.
//
function heard(slots, list, isOn, ear) {
  for (let i = 0; i < slots.length; i++) {
    const who = slots[i].who
    slots[i].near = who && isOn(who) ? CaveSound.nearOf(ear, who.x, who.y, BUZZ_HEAR) : 0
    slots[i].x = who ? who.x : 0
  }
  for (let i = 0; i < list.length; i++) {
    const near = isOn(list[i]) && !holdsVoice(slots, list[i]) ? CaveSound.nearOf(ear, list[i].x, list[i].y, BUZZ_HEAR) : 0
    near > 0 && takeVoice(slots, near, list[i])
  }
}
//
// Whether one already has a voice of its own.
//
function holdsVoice(slots, who) {
  for (let i = 0; i < slots.length; i++) {
    if (slots[i].who === who) return true
  }
  return false
}
//
// One heard put in the quietest voice, if it is louder than that.
//
function takeVoice(slots, near, who) {
  let low = 0
  for (let i = 1; i < slots.length; i++) slots[i].near < slots[low].near && (low = i)
  if (near <= slots[low].near) return
  slots[low].near = near
  slots[low].x = who.x
  slots[low].who = who
}
//
// The newts and the woodlice out in the cave (not in their dens; shown;
// a woodlouse alive, not dying) and the climber's body the grasshoppers
// fear, in a list kept between frames.
//
function newtsOut(inst) {
  const out = inst.newtsOut
  out.length = 0
  const newts = inst.eco.newts
  const lice = inst.eco.lice
  for (let i = 0; i < newts.length && shows(inst, Layers.LAYER.BLIND_NEWT); i++) newts[i].live && newts[i].den < 0 && out.push(newts[i])
  for (let i = 0; i < lice.length && shows(inst, Layers.LAYER.LOUSE); i++) Woodlouse.isAbout(lice[i]) && !Woodlouse.isDoomed(lice[i]) && out.push(lice[i])
  inst.haggy.visible && shows(inst, Layers.LAYER.HAGGY) && out.push(inst.haggy.body)
  return out
}
//
// The hero's own ellipse the flies land on, drawn to him (see FLY_SEED) —
// where his body is drawn (Hero.bodyDy: on a slope it stands lower than
// his middle) —:
// full with enough of them sitting on him to lift him (see
// FLY_LIFT_SHARE: how long their count has stood still, flyOnFor).
//
function heroRest(inst, hero, dt) {
  const r = inst.flyRest
  r.x = hero.x
  r.y = hero.y + HERO_MID_DY + Hero.bodyDy(inst.heroInst)
  let on = 0
  let all = 0
  const swarm = swarmBy(hero)
  for (let i = 0; i < inst.flies.length; i++) {
    if (inst.flies[i].of !== swarm) continue
    all++
    Fly.isOnHero(inst.flies[i]) && on++
  }
  inst.flyOnFor = on === inst.flyOn ? inst.flyOnFor + dt : 0
  inst.flyOn = on
  r.full = on > 0 && (on >= Math.ceil(all * FLY_LIFT_SHARE) || (on >= FLY_LIFT_LEAST && inst.flyOnFor >= FLY_LIFT_WAIT))
  return r
}
//
// The hero luring the flies after him (see LURE_BRAVE): muddy, in their
// zone, out of the pool's water, not carried — null: he does not.
//
function heroLure(inst, hero) {
  const zone = swarmBy(hero).lure
  const pull = Math.min(1, Mud.lureShare(inst.mud) / LURE_FULL)
  if (!hero || pull <= 0 || FlyLift.isOn(inst.lift) || !shows(inst, Layers.LAYER.FLIES)) return null
  if (hero.x < zone.x1 || hero.x > zone.x2 || hero.y < zone.y1 || hero.y > zone.y2 || mudPoolAt(inst, hero.x, hero.y + Layout.HERO_FEET_DY)) return null
  const lure = inst.flyLure
  lure.x = hero.x
  lure.y = hero.y + HERO_MID_DY
  lure.r = FLY_FEAR.hero * (1 - LURE_BRAVE * pull) * LURE_OVER
  lure.pull = pull
  return lure
}
//
// The hero's ellipse the flies fly round (null while he is gone).
//
function heroBody(inst, hero) {
  if (!hero) return null
  const b = inst.flyBody
  b.x = hero.x
  b.y = hero.y + HERO_MID_DY + Hero.bodyDy(inst.heroInst)
  b.rx = HERO_RX + FLY_BODY_PAD
  b.ry = HERO_RY + FLY_BODY_PAD
  return b
}
//
// Whether the hero has stood still long enough to be no fear of the
// flies (see HERO_CALM).
//
function heroCalm(inst, hero, dt) {
  const char = inst.heroInst?.character
  const moved = hero ? Math.hypot(hero.x - inst.heroWasX, hero.y - inst.heroWasY) : 0
  const still = Boolean(hero) && dt > 0 && moved <= HERO_STILL * dt && char.isGrounded?.() === true
  inst.heroStill = still ? inst.heroStill + dt : 0
  inst.heroWasX = hero?.x ?? 0
  inst.heroWasY = hero?.y ?? 0
  return inst.heroStill >= HERO_CALM
}
function nearView(view, at) {
  return at.x > view.left - SEEN_PAD && at.x < view.right + SEEN_PAD && at.y > view.top - SEEN_PAD && at.y < view.bottom + SEEN_PAD
}
//
// What the flies fear this frame, laid out in a pool kept between frames
// (no allocation once it has grown): how many of it hold now.
//
function flyThreats(inst, hero, lured) {
  inst.threatCount = 0
  hero && addThreat(inst, hero.x, hero.y, FLY_FEAR.hero * (1 - LURE_BRAVE * lured))
  const eco = inst.eco
  const bold = 1 - LURE_BOLD * lured
  for (let i = 0; i < eco.newts.length && shows(inst, Layers.LAYER.BLIND_NEWT); i++) eco.newts[i].live && eco.newts[i].den < 0 && addThreat(inst, eco.newts[i].x, eco.newts[i].y, FLY_FEAR.newt * bold)
  for (let i = 0; i < eco.lice.length && shows(inst, Layers.LAYER.LOUSE); i++) eco.lice[i].live && !eco.lice[i].dead && eco.lice[i].den < 0 && addThreat(inst, eco.lice[i].x, eco.lice[i].y, FLY_FEAR.louse * bold)
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && addThreat(inst, inst.runners[i].pos.x, inst.runners[i].pos.y, FLY_FEAR.runner * bold)
  inst.haggy.visible && shows(inst, Layers.LAYER.HAGGY) && addBeastThreats(inst)
  for (let i = 0; i < inst.hoppers.length && shows(inst, Layers.LAYER.HOPPERS); i++) isLiveHopper(inst.hoppers[i]) && addThreat(inst, inst.hoppers[i].x, inst.hoppers[i].y, FLY_FEAR.hopper * bold)
  for (let i = 0; i < inst.allStriders.length && shows(inst, Layers.LAYER.STRIDERS); i++) addThreat(inst, inst.allStriders[i].x, inst.allStriders[i].y, FLY_FEAR.strider * bold)
  shows(inst, Layers.LAYER.SLUG) && addThreat(inst, inst.slug.head, inst.slug.y, FLY_FEAR.slug * bold)
  for (let i = 0; i < inst.flies.length && shows(inst, Layers.LAYER.FLIES); i++) Fly.isSeen(inst.flies[i]) && addThreat(inst, inst.flies[i].x, inst.flies[i].y, FLY_FEAR.fly * (1 - lured), inst.flies[i])
  return inst.threatCount
}
//
// The climber and its hands, the farther the faster they move (see BEAST_STIR).
//
function addBeastThreats(inst) {
  const { x, y } = inst.haggy.body
  addThreat(inst, x, y, FLY_FEAR.beast + stirOf(inst.haggyPace))
  Haggy.forEachHand(inst.haggy, inst.flyHands.visit)
}
function addClaws(inst, arm, x, y) {
  const { at, now } = inst.flyHands
  const was = (at[arm.i] ??= { x: 0, y: 0, ok: false })
  now.x = x
  now.y = y
  addThreat(inst, x, y, FLY_FEAR.claws + stirOf(paceOf(was, now, inst.k.dt())))
}
function stirOf(pace) {
  return Math.min(BEAST_STIR.most, pace * BEAST_STIR.s)
}
function addThreat(inst, x, y, r, who = null) {
  const pool = inst.flyThreats
  inst.threatCount === pool.length && pool.push({ x: 0, y: 0, r: 0, who: null })
  const threat = pool[inst.threatCount++]
  threat.x = x
  threat.y = y
  threat.r = r
  threat.who = who
}
//
// The grasshoppers drawn in one pass (HOPPER_PASS): by what they sit on.
//
function drawHoppers(inst, pass) {
  if (!shows(inst, Layers.LAYER.HOPPERS)) return
  const view = inst.drawView
  for (let i = 0; i < inst.hoppers.length; i++) hopperPass(inst, inst.hoppers[i]) === pass && Hopper.onDraw(inst.hoppers[i], view)
}
function hopperPass(inst, hopper) {
  return SEAT_PASSES[HopperSeats.kindOf(inst.hopperSeats, Hopper.seatOf(hopper))] ?? HOPPER_PASS.GROUND
}
//
// The flies drawn over what they are on (Fly.overOf: the hero, the plants
// in front of him) — each kind in its own pass — or under him. Those
// carrying him are drawn moved with his body: as far as it stands under
// his middle now, less how far it did as they took hold (whole px, as he
// is drawn) — carried by his middle alone they came away from his outline
// as his legs held his body down on the ground at the start, and at the
// end.
//
function drawFlies(inst, over) {
  if (!shows(inst, Layers.LAYER.FLIES)) return
  const k = inst.k
  const view = inst.drawView
  const ride = over === Fly.OVER.HERO && FlyLift.isOn(inst.lift) ? Math.round(Hero.bodyDy(inst.heroInst)) - inst.liftDy : 0
  k.pushTransform()
  k.pushTranslate(k.vec2(0, ride))
  for (let i = 0; i < inst.flies.length; i++) Fly.overOf(inst.flies[i]) === over && Fly.onDraw(inst.flies[i], view)
  k.popTransform()
}
function startleRunners(inst, at) {
  for (let i = 0; i < inst.runners.length; i++) Runner.startle(inst.runners[i], at)
  for (let i = 0; i < inst.hoppers.length; i++) Hopper.startle(inst.hoppers[i], at.x, at.y)
}
//
// The hero bounced off the dry mushroom: its sound now, its fireflies a
// while later (releaseSwarm).
//
function lanternBounce(inst) {
  shows(inst, Layers.LAYER.MUSHROOM) && CaveSound.playLanternBounce(inst.caveSound)
  inst.swarmIn = SWARM_DELAY
}
//
// Once the wait after a bounce is over the mushroom's fireflies come out
// of its holes.
//
function releaseSwarm(inst) {
  if (inst.swarmIn <= 0) return
  inst.swarmIn -= inst.k.dt()
  inst.swarmIn <= 0 && Swarm.release(inst.swarm, Lantern.holes(inst.lantern))
}
//
// What the camera looks at: the hero — falling in for the first time, the
// place he comes down on already; carried off by the lurker, its head (a
// narrow screen would lose him otherwise).
//
function heroFocus(inst) {
  const char = inst.heroInst?.character
  if (inst.dead || !char?.exists?.()) return { x: (inst.lurker && Lurker.eatingAt(inst.lurker))?.x ?? inst.deathX, y: inst.deathY, vy: 0, grounded: false, view: inst.drawView }
  if (inst.fallsIn) return { x: Layout.ENTRY_X, y: inst.landY, vy: 0, grounded: true, view: inst.drawView }
  return { x: char.pos.x, y: char.pos.y, vy: char.vel?.y ?? 0, grounded: Boolean(char.isGrounded?.()), view: inst.drawView }
}
function heroPos(inst) {
  const char = inst.heroInst?.character
  return inst.dead || inst.underLake || heroHidden(inst) || !char?.exists?.() ? null : char.pos
}
//
// The hero while he stands still: the fireflies settle on him then.
//
function standingHero(inst) {
  return heroPos(inst) && Hero.standsStill(inst.heroInst) ? inst.heroInst : null
}
//
// The layers panel's `hidden hero` ticked (a debug aid): the hero is
// drawn see-through (HIDDEN_HERO_OPACITY) and nothing in the cave heeds
// him — none sees, hunts, seizes, shoots or flees him (heroPos null, no
// hero for the burrows' world, as safe as just after a comeback), nor do
// the stakes hurt him: he walks through them. The red pool leaves no dye on him.
//
function heroHidden(inst) {
  return Layers.isOn(inst.layers, Layers.LAYER.HIDDEN_HERO)
}
//
// The hero's see-through look kept to the panel's tick: held every frame
// while it is ticked (a new hero — put somewhere by the panel, or come
// back after a death — is see-through at once), whole again once.
//
function showHeroHidden(inst) {
  const hidden = heroHidden(inst)
  const char = inst.heroInst?.character
  if (!char?.exists?.()) return
  hidden && (char.opacity = Math.min(char.opacity ?? 1, HIDDEN_HERO_OPACITY))
  !hidden && inst.heroWasHidden && (char.opacity = 1)
  inst.heroWasHidden = hidden
}
//
// Whether the hero is off the ground: the swarm tells a jump onto it
// from a push along the ground by it.
//
function isHeroAirborne(inst) {
  const char = inst.heroInst?.character
  return Boolean(char?.exists?.() && char.isGrounded?.() === false)
}
//
// The swarm's fireflies and the hero: wherever he is any move of his at
// them drives them off. They stroll out by themselves too (STROLL_EVERY).
//
function driveSwarm(inst) {
  const hero = heroPos(inst)
  const isHome = !Swarm.center(inst.swarm)
  Swarm.onUpdate(inst.swarm, hero, isHeroAirborne(inst))
  Lantern.shine(inst.lantern, isHome, inst.k.dt())
  if (!isHome || !hero || Math.hypot(hero.x - inst.lantern.x, hero.y - inst.lantern.y) > STROLL_NEAR || !shows(inst, Layers.LAYER.SWARM)) return
  inst.strollIn -= inst.k.dt()
  if (inst.strollIn > 0) return
  inst.strollIn = STROLL_EVERY + Math.random() * STROLL_RANGE
  Swarm.stroll(inst.swarm, Lantern.holes(inst.lantern))
}
//
// Remembers the last solid platform the hero stood on and where on it
// (respawn point — on a long floor it follows him along every SAFE_STEP
// px, so he never comes back far behind where he fell: written to storage
// only then, or when the platform changes) and the lake's bank he stands
// on. Never a spot among the stakes or in the glowing pool (inHazard): he
// stands there a frame before they kill him, and one kept so as the level
// was left started him there next time; nor one in the muddy pool (inPool),
// where he would start in its water and might drown standing.
//
function trackSafeSpot(inst, char, step = SAFE_STEP) {
  if (!char.isGrounded?.()) return
  ridesPads(inst) && noteWay(inst, HaloThings.WAY.PADS)
  ridesStrider(inst) && noteWay(inst, HaloThings.WAY.STRIDERS)
  const platform = inst.platformByBody.get(char.curPlatform?.())
  if (!platform || platform.moving) return
  noteWay(inst, HaloThings.wayAt(platform.id, char.pos.x))
  trackBank(inst, char.pos.x)
  if (inHazard(inst, platform, char.pos.x) || inPool(platform, char.pos.x)) return
  const spot = Den.isOf(platform.id) ? Den.safeSpot(platform.id, char.pos.x) : { id: platform.id, x: Math.round(char.pos.x) }
  if (inst.safe?.id === spot.id && (inst.safe.x === spot.x || Math.abs(inst.safe.x - spot.x) < step)) return
  inst.safe = spot
  set(KEY_SAFE_SPOT, inst.safe)
}
//
// He has come so far through the cave: farther than ever, it is kept.
//
function noteWay(inst, way) {
  if (way <= inst.way) return
  inst.way = way
  set(KEY_WAY, way)
}
function onThingWinks(inst, x, y) {
  CaveSound.playWink(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR), x)
}
//
// The i-th stalk-eye on its spot (Layout.STALK_EYES).
//
function createStalkEye(inst, spot, i, floor, getView) {
  return StalkEye.create({
    k: inst.k,
    ...RootSystem.rootedOn(spot),
    scale: spot.scale,
    seed: spot.seed,
    sleeps: spot.sleeps,
    gentle: spot.gentle,
    palette: spot.pit ? CAVE_CFG.redEye : undefined,
    leaf: spot.pit ? 'red' : undefined,
    dryLeaf: spot.pit ? 'dry' : undefined,
    watchful: Boolean(spot.guard),
    heedNear: (x, y, r) => preyMotionNear(inst, x, y, r),
    getView,
    motionNear: (x, y, r) => motionNear(inst, x, y, r),
    findSight: (x, y, r, out) => sightOf(inst, i, x, y, r, out),
    findPrey: (x, y, r, spent) => stalkEyePrey(inst, x, y, r, spent),
    shapeOf: (prey, out) => (spot.den ? strangledShape(inst, prey, out) : coiledShape(inst, prey, out)),
    mayTake: prey => mayCoil(inst, prey, i),
    dropFor: spot.guard ? prey => prey === COIL_HERO : null,
    restless: spot.pit ? null : prey => prey === COIL_HERO,
    sure: spot.pit ? prey => prey === COIL_HERO : null,
    spares: spot.pit ? prey => prey !== COIL_HERO && pitGnawStarted(inst) : null,
    onCatch: prey => onCoilCatch(inst, prey, i),
    onLetGo: prey => onCoilLetGo(inst, prey, i),
    onThrash: strength => onEyeThrash(inst, i, strength),
    groundAt: x => soilTop(floor, x)
  })
}
//
// Prey in the last hall's stalk-eye's coil: a woodlouse it strangles to death, DEN_HOLD s.
//
function strangledShape(inst, prey, out) {
  const isThere = coiledShape(inst, prey, out)
  isThere && preyKind(inst, prey) === PREY_KIND.LOUSE && (out.hold = DEN_HOLD)
  return isThere
}
//
// The stalk-eye nearest a point within r px (its bulb) that a firefly may
// settle on and that is in view (-1: none; see Fireflies.setPerch).
//
function perchPick(inst, x, y, r) {
  return shows(inst, Layers.LAYER.FIREFLIES) ? nearestHost(inst, x, y, r) : -1
}
function nearestHost(inst, x, y, r) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return -1
  const view = inst.drawView
  let best = -1
  let near = r
  for (let i = 0; i < inst.stalkEyes.length; i++) {
    const eye = inst.stalkEyes[i].eye
    const inView = eye.x >= view.left && eye.x <= view.right && eye.y >= view.top && eye.y <= view.bottom
    const d = Math.hypot(eye.x - x, eye.y - y)
    inView && d <= near && StalkEye.canHost(inst.stalkEyes[i]) && (near = d, best = i)
  }
  return best
}
//
// All the grasshoppers sit on besides the soil (cave-hopper-seats.js), and how
// each of them asks about it (Hopper's cfg.eyes).
//
function createHopperSeats(inst) {
  inst.hopperSeats = HopperSeats.create({
    eyes: inst.stalkEyes,
    flowers: inst.dryFlowers,
    shooters: inst.shooters,
    front: inst.front,
    shrooms: inst.glowShrooms,
    lantern: inst.lantern,
    roots: [inst.poolRoot, ...inst.mudRoots, ...inst.rockRoots].filter(Boolean),
    tree: inst.den.root,
    heroAt: () => heroSeat(inst),
    isShown: kind => !SEAT_LAYERS[kind] || shows(inst, SEAT_LAYERS[kind]),
    isTaken: seat => inst.hoppers.some(hopper => Hopper.seatOf(hopper) === seat)
  })
}
function hopperEyesOf(inst) {
  const seats = inst.hopperSeats
  return {
    aim: (x, y, r) => HopperSeats.pick(seats, x, y, r, inst.drawView),
    nearest: (x, y, r) => HopperSeats.nearest(seats, x, y, r, inst.drawView),
    near: (i, x, y, spot) => HopperSeats.near(seats, i, x, y, spot),
    at: (i, spot, out) => HopperSeats.placeOf(seats, i, spot, out),
    shake: (i, vx) => HopperSeats.shake(seats, i, vx),
    isCalm: i => HopperSeats.isCalm(seats, i),
    isHero: i => HopperSeats.kindOf(seats, i) === HopperSeats.KIND.HERO,
    land: (i, vx) => HopperSeats.nudge(seats, i, vx),
    onHero: (x, y, spot) => HopperSeats.onHero(seats, x, y, spot)
  }
}
//
// The hero as a seat: his middle as he is drawn, how long he has stood still
// (null while he is not about).
//
function heroSeat(inst) {
  const at = heroPos(inst)
  if (!at) return null
  inst.seatHero.x = at.x
  inst.seatHero.y = at.y + Hero.bodyDy(inst.heroInst)
  inst.seatHero.still = inst.heroStill
  return inst.seatHero
}
//
// Where a firefly's spot on the i-th stalk-eye is now, while the layers
// panel shows it (see StalkEye.landingAt).
//
function perchAt(inst, i, spot, out) {
  return shows(inst, Layers.LAYER.STALK_EYE) && StalkEye.landingAt(inst.stalkEyes[i], spot, out)
}
//
// What a stalk-eye may coil round within r px of a point: the nearest of
// the hero (alive and about, not while he is safe after a respawn), a
// newt, a woodlouse going by and a runner on a top — he comes first no
// more than they do; only on its half (one that keeps a side); nothing
// while the layers panel hides the stalk-eyes (nor an animal it hides).
// Of a spent one, only the hero: it seizes nothing else in its rest.
//
function stalkEyePrey(inst, x, y, r, spent) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return null
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  const heroD = hero ? Math.hypot(hero.x - x, hero.y - y) : Infinity
  if (spent) return heroD <= r ? COIL_HERO : null
  const runner = runnerNear(inst, x, y, Math.min(r, heroD))
  const near = runner ? Math.hypot(runner.pos.x - x, runner.pos.y - y) : Math.min(r, heroD)
  return Eco.preyNear(inst.eco, x, y, near) ?? runner ?? (heroD <= r ? COIL_HERO : null)
}
//
// Whether the woodlice in the pit have begun to gnaw its stalk-eye's
// roots (gnawing now, or gnawed at all): from then on that eye, twitching
// at their bites, strangles no animal (StalkEye's `spares`) — the hero it
// goes for as ever, for as long as it lives.
//
function pitGnawStarted(inst) {
  return Eco.isPitGnawing(inst.eco) || Eco.pitGnawed(inst.eco) > 0
}
//
// The nearest runner about on a top (see RUNNER_UPRIGHT) within r px of a
// point, while the layers panel shows the runners (null: none).
//
function runnerNear(inst, x, y, r) {
  let best = null
  let near = r
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) {
    const runner = inst.runners[i]
    const d = Math.hypot(runner.pos.x - x, runner.pos.y - y)
    Runner.isAbout(runner) && !runner.jump && runner.d.y > RUNNER_UPRIGHT && d <= near && (near = d, best = runner)
  }
  return best
}
//
// Whether a stalk-eye may still go for what touched it while it was busy
// (see StalkEye.touchedBy), now that it is free: as one it may coil round
// when it first touches it — a woodlouse or a newt on its floor, a runner
// about, the hero while he may be its prey.
//
function mayCoil(inst, prey, i) {
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE) return Woodlouse.isCoilable(prey)
  if (kind === PREY_KIND.NEWT) return Newt.isCoilable(prey)
  if (kind === PREY_KIND.RUNNER) return Runner.isAbout(prey)
  return Boolean(heroToEye(inst, Layout.STALK_EYES[i]))
}
//
// What kind of prey a stalk-eye holds: the hero, a woodlouse, a runner, a
// grasshopper or a newt.
//
function preyKind(inst, prey) {
  if (prey === COIL_HERO) return PREY_KIND.HERO
  if (Eco.isLouse(inst.eco, prey)) return PREY_KIND.LOUSE
  return inst.runners.includes(prey) ? PREY_KIND.RUNNER : PREY_KIND.NEWT
}
//
// The prey's body as a stalk-eye's coil lies round it (see COIL_HERO);
// false once it is gone (a newt eaten or gone down a burrow, a woodlouse
// taken, a runner hidden, the hero dead of something else before it
// caught him).
//
function coiledShape(inst, prey, out) {
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE) return prey.live && prey.den < 0 && coiledSmall(out, prey.x, prey.y, LOUSE_COIL_HALF, Woodlouse.BALL_R, LOUSE_HOLD, 0) && rollingIn(out, prey)
  if (kind === PREY_KIND.RUNNER) return coiledRunner(inst, prey, out)
  if (kind === PREY_KIND.NEWT) return coiledNewt(prey, out)
  const held = inst.coiledHero
  const at = held ?? heroPos(inst)
  if (!at) return false
  out.x = at.x
  out.y = at.y + HERO_COIL_DY
  out.ax = 0
  out.ay = -1
  out.half = HERO_COIL_HALF
  out.r = HERO_COIL_R
  out.pinch = held ? PINCH * StalkEye.squeezeOf(inst.stalkEyes[held.eye]) : 0
  out.spread = PINCH_SPREAD
  out.of = null
  out.bodyAt = null
  out.kills = true
  out.hold = 0
  out.eyeUp = 0
  return true
}
function coiledNewt(newt, out) {
  if (!newt.live || newt.den >= 0) return false
  Newt.axisOf(newt, out)
  out.half = NEWT_COIL_HALF
  out.pinch = 0
  out.spread = Infinity
  out.of = newt
  out.bodyAt = Newt.bodyAt
  out.kills = false
  out.hold = 0
  out.eyeUp = 0
  return true
}
function coiledRunner(inst, runner, out) {
  if (!shows(inst, Layers.LAYER.RUNNERS) || (!runner.coiled && !Runner.isAbout(runner))) return false
  Runner.axisOf(runner, out)
  out.pinch = RUNNER_SQUEEZE
  out.spread = Infinity
  out.of = null
  out.bodyAt = null
  out.kills = false
  out.hold = 0
  out.eyeUp = RUNNER_EYE_UP
  return true
}
//
// A woodlouse's ball rolling at a stalk-eye down the slope it stands on is
// caught even ROLL_BELOW px under its foot (shape's `below`): one rolling
// fast up its mound and back slipped by under its reach.
//
function rollingIn(out, louse) {
  out.below = Woodlouse.isBall(louse) && louse.vx !== 0 ? ROLL_BELOW : 0
  return true
}
//
// A small body lying along the floor (a woodlouse's ball, an aphid):
// `half` px either way of its middle, `r` px round, pressing nothing in,
// held `hold` s, the eye `eyeUp` px higher over it.
//
function coiledSmall(out, x, y, half, r, hold, eyeUp) {
  out.x = x
  out.y = y
  out.ax = 1
  out.ay = 0
  out.half = half
  out.r = r
  out.pinch = 0
  out.spread = Infinity
  out.of = null
  out.bodyAt = null
  out.kills = false
  out.hold = hold
  out.eyeUp = eyeUp
  return true
}
//
// How fast the hero and the climber go this frame (see PACE_SNAP).
//
function trackPaces(inst) {
  const dt = inst.k.dt()
  const hero = heroPos(inst)
  noteHeroWay(inst, hero)
  hero && noteHeroSides(inst, hero)
  inst.heroPace = paceOf(inst.heroWas, hero, dt)
  inst.haggyPace = paceOf(inst.haggyWas, shows(inst, Layers.LAYER.HAGGY) ? inst.haggy.body : null, dt)
}
//
// Everything that grows gives way to the hero and the animals going through
// it: the stalked plants (cave-brush.js), the small ones and the glowing
// mushrooms, the lakes' algae (bent-plant.js).
//
function brushPlants(inst) {
  const dt = inst.k.dt()
  const bodies = brushersOf(inst)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.brush(inst.stalkEyes[i], bodies, dt)
  for (let i = 0; i < inst.shooters.length; i++) ThornShooter.brush(inst.shooters[i], bodies, dt)
  for (let i = 0; i < inst.glowShrooms.length; i++) GlowShroom.onUpdate(inst.glowShrooms[i], bodies, dt)
  Front.onUpdate(inst.front, bodies, dt)
  inst.lakeSeen && CaveLake.brush(inst.lake, bodies, dt)
  Pool.brush(inst.pool, bodies, dt)
  Den.brush(inst.den, bodies, dt)
}
//
// The way the hero goes along (see WAY_STEP): a step put elsewhere at
// once (see PACE_SNAP) is none.
//
function noteHeroWay(inst, at) {
  const was = inst.heroWas
  const dx = at && was.ok ? at.x - was.x : 0
  Math.abs(dx) >= WAY_STEP && Math.abs(dx) <= Brushers.PACE_SNAP && (inst.heroWay = Math.sign(dx))
}
//
// Which side of each stalk-eye the hero is on (-1: left, 1: right), kept as
// it was while he is where it may still catch him: where he came up to it
// from.
//
function noteHeroSides(inst, hero) {
  for (let i = 0; i < inst.stalkEyes.length; i++) {
    const eye = inst.stalkEyes[i]
    Math.hypot(hero.x - eye.x, hero.y - eye.y) > StalkEye.catchReach(eye) && (inst.heroSides[i] = Math.sign(hero.x - eye.x))
  }
}
function paceOf(was, at, dt) {
  const step = at && was.ok ? Math.hypot(at.x - was.x, at.y - was.y) : 0
  was.ok = Boolean(at)
  was.x = at ? at.x : was.x
  was.y = at ? at.y : was.y
  return dt > 0 && step <= Brushers.PACE_SNAP ? step / dt : 0
}
//
// How much moves within r px of a point: the hero, the newts, the
// woodlice, the climber and the runners, their paces together (px/s) —
// not the aphids: too small to rouse a stalk-eye.
//
function motionNear(inst, x, y, r) {
  const hero = heroPos(inst)
  const haggy = inst.haggy.body
  let sum = Eco.motionNear(inst.eco, x, y, r)
  hero && Math.hypot(hero.x - x, hero.y - y) <= r && (sum += inst.heroPace)
  inst.haggyPace > 0 && Math.hypot(haggy.x - x, haggy.y - y) <= r && (sum += inst.haggyPace)
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) {
    const runner = inst.runners[i]
    Runner.isAbout(runner) && Math.hypot(runner.pos.x - x, runner.pos.y - y) <= r && (sum += runner.speed)
  }
  return sum
}
//
// How much the stalk-eyes' prey moves within r px of a point: the hero
// (not while he is safe after coming back), the newts and the woodlice,
// their paces together (px/s) — what a gentle stalk-eye heeds.
//
function preyMotionNear(inst, x, y, r) {
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  const sum = Eco.motionNear(inst.eco, x, y, r)
  return hero && Math.hypot(hero.x - x, hero.y - y) <= r ? sum + inst.heroPace : sum
}
//
// What the i-th stalk-eye watches (written to out): the climber, while a
// hand of it holds on to its stalk (its head, however far) — else the
// nearest thing within r px of its eye (sightNear); false: none.
//
function sightOf(inst, i, x, y, r, out) {
  if (!shows(inst, Layers.LAYER.HAGGY) || !Haggy.holdsPole(inst.haggy, inst.stalkEyes[i])) return sightNear(inst, x, y, r, out)
  out.x = inst.haggy.body.x
  out.y = inst.haggy.body.y
  return true
}
//
// The nearest of the hero, a newt, a woodlouse, the climber, a runner
// and a grasshopper within r px of a point (written to out): what a stalk-eye watches;
// false: none.
//
function sightNear(inst, x, y, r, out) {
  let near = Eco.nearestSeen(inst.eco, x, y, r, out)
  near = nearer(heroPos(inst), x, y, near, out)
  near = nearer(shows(inst, Layers.LAYER.HAGGY) ? inst.haggy.body : null, x, y, near, out)
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && (near = nearer(inst.runners[i].pos, x, y, near, out))
  for (let i = 0; i < inst.hoppers.length && shows(inst, Layers.LAYER.HOPPERS); i++) isLiveHopper(inst.hoppers[i]) && (near = nearer(inst.hoppers[i], x, y, near, out))
  return near <= r
}
//
// How far `at` lies from a point, written to out, if nearer than `near`
// (null: nothing there); else `near`.
//
function nearer(at, x, y, near, out) {
  const d = at ? Math.hypot(at.x - x, at.y - y) : Infinity
  if (d >= near) return near
  out.x = at.x
  out.y = at.y
  return d
}
//
// A stalk-eye has caught its prey: a newt is held fast (the others near
// it run off: NEWT_ALARM); the hero is out of the world, held where he
// stood (its stalk creaking round him as ropes pulled taut), and will
// come back before it.
//
function onCoilCatch(inst, prey, i) {
  const eye = inst.stalkEyes[i]
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE) return catchLouse(inst, prey, eye, i)
  if (kind === PREY_KIND.RUNNER) return catchRunner(inst, prey, eye)
  if (kind === PREY_KIND.NEWT) return catchNewt(inst, prey, eye)
  const char = inst.heroInst?.character
  if (inst.dead || !char?.exists?.()) return
  takeHero(inst, false)
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), HERO_COIL_LOUD)
  inst.coiledHero = { x: inst.deathX, y: inst.deathY, eye: i }
}
//
// A newt caught by a stalk-eye: held fast, the stalk creaking round it,
// the newts near it running off (see NEWT_ALARM).
//
function catchNewt(inst, newt, eye) {
  Newt.coil(newt, StalkEye.contactsOf(eye, inst.coilSpots), NEWT_SQUEEZE, eye.x)
  Eco.scareNewts(inst.eco, newt, NEWT_ALARM, eye.x, StalkEye.catchReach(eye))
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), newt.x, newt.y, COIL_HEAR), newt.x)
}
//
// A runner caught by a stalk-eye: held where it stood, the stalk creaking
// round it.
//
function catchRunner(inst, runner, eye) {
  Runner.coil(runner)
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), runner.pos.x, runner.pos.y, COIL_HEAR), runner.pos.x)
}
//
// A woodlouse caught by a stalk-eye: a ball at once, the stalk creaking
// round it. The side it came from is kept for its letting go
// (louseWays): a ball rolling in came by the way it rolled from; one on its
// feet is on the side of the foot it came up on — which way it faces says
// nothing, a woodlouse at the root of the pit's stalk-eye turns about on it.
//
function catchLouse(inst, louse, eye, i) {
  const rolling = louse.state === Woodlouse.STATE.ROLLING && louse.vx !== 0
  inst.louseWays[i] = rolling ? -Math.sign(louse.vx) : Math.sign(louse.x - eye.x) || -louse.dir
  Woodlouse.coil(louse)
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), louse.x, louse.y, COIL_HEAR), louse.x)
}
//
// A stalk-eye lets its prey go, every one back the way it came to it — by
// one that guards a way too, so no animal gets by it: a newt runs off out
// of its reach, a woodlouse is flung off, a runner bolts, a grasshopper
// flies off;
// the hero is thrown back (one that guards a way throws him over to the
// side it keeps).
//
function onCoilLetGo(inst, prey, i) {
  const eye = inst.stalkEyes[i]
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE && Layout.STALK_EYES[i].den) return prey.live && Woodlouse.smother(prey)
  if (kind === PREY_KIND.LOUSE) return prey.live && Woodlouse.fling(prey, eye.x, inst.louseWays[i])
  if (kind === PREY_KIND.RUNNER) return prey.coiled && Runner.fling(prey)
  if (kind === PREY_KIND.NEWT) return prey.live && Newt.uncoil(prey, eye.x, inst.eco, StalkEye.catchReach(eye))
  const held = inst.coiledHero
  if (!held) return
  inst.coiledHero = null
  flingHero(inst, held, i)
}
//
// Let go by a stalk-eye, the hero is himself again where it held him and
// flies back to the side he came up to it from (heroSides; not known yet:
// away from its foot) — not against his last step: a step back as it lunged
// had him thrown on past it. One that guards a way
// throws him to the side it keeps him to, whatever way he last went (the
// guarding one's `guard`; the pit's: left, the only way into the depths — no farther than out of its
// way: THROW_BACK px from its foot, PIT_THROW_ON at the least from where it held him).
// On from where it held him (see
// THROW_BACK), facing it, no control till he lands. Held past its foot
// (the guarding one's, on the far side of its mound), he is thrown from
// over its foot, standing on its ground there: from where it held him the
// mound stood in his way, and he dropped at its foot.
//
function flingHero(inst, held, i) {
  const eye = inst.stalkEyes[i]
  const spot = Layout.STALK_EYES[i]
  const side = spot.guard || (spot.pit ? PIT_THROW_SIDE : inst.heroSides[i] || Math.sign(held.x - eye.x) || 1)
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const from = side > 0 ? Math.max(eye.x, held.x) : Math.min(eye.x, held.x)
  const to = spot.pit ? Math.min(eye.x - THROW_BACK, held.x - PIT_THROW_ON) : spotBefore(floor, from, side, THROW_BACK)
  const start = (held.x - eye.x) * side < 0 ? Ground.standPoseOn(floor, eye.x) : held
  inst.dead = false
  inst.respawnAt = 0
  spawnHero(inst, start)
  const hero = inst.heroInst
  const v = throwTo(start, to, THROW_ARC, Ground.standPoseOn(floor, to).y)
  hero.direction = -side
  hero.controlsDisabled = true
  hero.character.vel.x = v.x
  hero.character.vel.y = v.y
  inst.thrown = true
}
//
// The slug falling toward the guarding stalk-eye's eye: the eye stands
// straight under it all the while (StalkEye.straighten: lets go what it
// holds); the slug steered over the bulb's middle (see SLUG_AIM); any of
// it over the bulb (see SLUG_ONTO), its sole come down within the bulb's
// height: it lands on it.
//
function slugOntoEye(inst) {
  const eye = inst.stalkEyes[inst.guard]
  const fall = eye && Slug.fallSpan(inst.slug, inst.slugFall)
  if (!fall || StalkEye.isBlind(eye) || !shows(inst, Layers.LAYER.STALK_EYE) || !shows(inst, Layers.LAYER.SLUG)) return
  StalkEye.straighten(eye)
  const bulb = StalkEye.bulbOf(eye, inst.slugBulb)
  Math.abs((fall.x1 + fall.x2) * HALF - bulb.x) <= SLUG_AIM && fall.y < bulb.y - bulb.r && Slug.aimFall(inst.slug, bulb.x, bulb.y - bulb.r)
  const over = fall.x1 - SLUG_ONTO <= bulb.x + bulb.r && fall.x2 + SLUG_ONTO >= bulb.x - bulb.r
  const onBulb = over && fall.y >= bulb.y - bulb.r && fall.y <= bulb.y + bulb.r
  const y = fall.y - SLUG_HALF_H
  const onStalk = StalkEye.touches(eye, fall.x1, y, SLUG_HALF_H) || StalkEye.touches(eye, (fall.x1 + fall.x2) * HALF, y, SLUG_HALF_H) || StalkEye.touches(eye, fall.x2, y, SLUG_HALF_H)
  if (onBulb || onStalk) blindGuard(inst, false)
}
//
// A blinded stalk-eye tossing its head to shake the slug off: a whistle
// and the slug's squeaks as hard as the toss, heard SLUG_HEAR px off.
//
function onEyeThrash(inst, i, strength) {
  const bulb = StalkEye.bulbOf(inst.stalkEyes[i], inst.slugBulb)
  CaveSound.playThrash(inst.caveSound, CaveSound.nearOf(heroFocus(inst), bulb.x, bulb.y, SLUG_HEAR), strength, bulb.x)
}
//
// The slug wrapped round the guarding stalk-eye's eye: it blinds it for
// good, the way past it open (see SLUG_ONTO; at once: kept from before) —
// a wet splat as it lands (SLUG_HEAR px heard).
//
function blindGuard(inst, atOnce) {
  const eye = inst.stalkEyes[inst.guard]
  atOnce || CaveSound.playSplat(inst.caveSound, CaveSound.nearOf(heroFocus(inst), inst.slug.head, inst.slug.y, SLUG_HEAR), inst.slug.head)
  Slug.cling(inst.slug, out => StalkEye.bulbOf(eye, out), atOnce)
  StalkEye.blind(eye, atOnce)
  Eco.openWay(inst.eco)
  atOnce || set(KEY_GUARD_BLIND, true)
  inst.guardBlind = true
}
//
// The pit under the depths' stalk-eye this frame: the eye and its roots
// wither once the woodlice in the pit have gnawed its root through
// (witherPit), and the red pool clears (clearPool).
//
function updatePit(inst) {
  witherPit(inst)
  clearPool(inst)
  rockLice(inst)
}
//
// The depths' pool this frame: its water runs on, rocked by every
// woodlouse out on the floor with its lower half in it (LOUSE_DIP px
// under its middle).
//
function rockLice(inst) {
  GlowPool.onUpdate(inst.glowPool, inst.k.dt())
  const lice = inst.eco.lice
  for (let i = 0; i < lice.length; i++) {
    const louse = lice[i]
    const inside = louse.live && louse.den < 0 && GlowPool.holds(inst.glowPool, louse.x, louse.y + LOUSE_DIP)
    rockGlowPool(inst, louse, inside)
  }
  forgetGoneLice(inst)
}
//
// The woodlice gone from the world (died in the pool's poison, taken) are
// out of the burrows' list before rockLice sees them leave the water:
// their places in `inGlow` let go here, or every one of them stayed there.
//
function forgetGoneLice(inst) {
  for (const louse of inst.inGlow.keys()) louse.live || inst.inGlow.delete(louse)
}
//
// A woodlouse in the glowing pool rocks its water (see LOUSE_SPLASH): a
// splash as it comes into it, a wake as it goes on in it (`inGlow`: where
// each one in it was last frame).
//
function rockGlowPool(inst, louse, inside) {
  const was = inst.inGlow.get(louse)
  if (!inside) {
    was === undefined || inst.inGlow.delete(louse)
    return
  }
  inst.inGlow.set(louse, louse.x)
  if (was === undefined) return GlowPool.disturb(inst.glowPool, louse.x, LOUSE_SPLASH)
  GlowPool.disturb(inst.glowPool, louse.x, Math.min(LOUSE_WAKE_MOST, Math.abs(louse.x - was) * LOUSE_WAKE))
}
//
// The pit's stalk-eye: it jerks and squeals at each bite the woodlice take
// off its roots, and only then (onPitBite: not while they gather in the
// pit, crawl there or chew between bites), over the last of the gnawing
// it is in its throes from a bite on, while they are at its roots
// (Eco.isPitDying, StalkEye.convulse); once its root is gnawed
// through it withers (with its roots) over PIT_WITHER s, a dry sigh as it
// begins (WITHER_HEAR px heard), the woodlice gnawing on till it stands
// still (Eco.setPitStill); kept gnawed through, it is withered already.
//
function witherPit(inst) {
  Eco.setPitStill(inst.eco, inst.pitWither >= 1)
  inst.pitWither >= 1 && !inst.hopperPerches.length && perchOnPitEye(inst)
  StalkEye.convulse(inst.stalkEyes[inst.pitEye], Eco.isPitDying(inst.eco))
  if (Eco.pitGnawed(inst.eco) < 1 || inst.pitWither >= 1) return
  if (!inst.pitWithering) {
    inst.pitWithering = true
    const root = RootSystem.rootedOn(Layout.STALK_EYES[inst.pitEye])
    CaveSound.playWither(inst.caveSound, CaveSound.nearOf(heroFocus(inst), root.x, root.y, WITHER_HEAR), root.x)
  }
  dryPit(inst, Math.min(1, inst.pitWither + inst.k.dt() / PIT_WITHER))
}
//
// The pit's stalk-eye withered and still: a perch for the grasshoppers
// (StalkEye.perchOf; none till it stands still).
//
function perchOnPitEye(inst) {
  const pts = StalkEye.perchOf(inst.stalkEyes[inst.pitEye])
  pts && inst.hopperPerches.push(Surface.openRunOf(pts))
}
function dryPit(inst, share) {
  inst.pitWither = share
  StalkEye.setDry(inst.stalkEyes[inst.pitEye], share)
  StalkRoots.setDry(inst.rootNet, StalkRoots.DRIES.PIT, share)
  PitRoots.setDry(inst.pitRoots, share)
  PoolRoot.setDry(inst.poolRoot, share)
}
//
// The red drops off the eye's root over the pool, and the pool as the last
// visit left it: red and dripping, or — the root gnawed through already —
// ordinary water at once, no drop more.
//
function createPoolDrip(inst) {
  inst.poolClear = inst.pitDry ? 1 : 0
  GlowPool.setClear(inst.glowPool, inst.poolClear)
  Eco.setPoolSafe(inst.eco, isPoolSafe(inst))
  if (!inst.poolRoot) return
  const tip = inst.poolRoot.tip
  inst.poolDrip = Drip.create({ k: inst.k, meets: dropMeets(inst), holes: [{ x: tip.x, top: tip.y, floor: Layout.GLOW_POOL.y }], onHit: (x, y) => onDripHit(inst, x, y), colors: CAVE_CFG.colors.redDrip, gap: POOL_DRIP_GAP })
  inst.pitDry && Drip.stop(inst.poolDrip)
}
//
// The roots over the muddy pools (Layout.MUD_ROOTS), and the drops of mud
// off their tips: heard, the pool's surface ringing where they hit it.
//
function createMudRoots(inst, getView) {
  const { k, rootNet } = inst
  inst.mudRoots = Layout.MUD_ROOTS.map(spot => PoolRoot.create({ k, spot, buried: StalkRoots.lineNear(rootNet, spot.fork), z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) }))
  const holes = inst.mudRoots.map(({ tip }, i) => ({ x: tip.x, top: tip.y, floor: Layout.MUD_ROOTS[i].level }))
  inst.mudRootDrip = Drip.create({ k, meets: dropMeets(inst), holes, onHit: (x, y) => onMudDripHit(inst, x, y), colors: CAVE_CFG.pool.drip, gap: POOL_DRIP_GAP })
}
function onMudDripHit(inst, x, y) {
  CaveSound.playSeenDrop(inst.caveSound, heroFocus(inst), x, y)
  mudPoolsOf(inst).forEach(pool => pool.level === y && Pool.disturb(pool, x, DRIP_WAVE))
}
//
// The roots let down over the stakes' hall's muddy rocks (Layout.ROCK_ROOTS),
// and the drops of mud off their tips, each onto its rock.
//
function createRockRoots(inst, getView) {
  const { k, rootNet } = inst
  inst.rockRoots = Layout.ROCK_ROOTS.map(spot => PoolRoot.create({ k, spot, buried: StalkRoots.lineNear(rootNet, spot.fork), z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) }))
  const holes = inst.rockRoots.map(({ tip }, i) => ({ x: tip.x, top: tip.y, floor: Platform.surfaceAt(Layout.PLATFORMS.find(p => p.id === Layout.ROCK_ROOTS[i].rock), tip.x) }))
  inst.rockDrip = Drip.create({ k, meets: dropMeets(inst), holes, onHit: (x, y) => CaveSound.playSeenDrop(inst.caveSound, heroFocus(inst), x, y), colors: CAVE_CFG.pool.drip, gap: ROCK_DRIP_GAP })
}
//
// The red pool clearing this frame (see POOL_CLEAR). Cleared, it harms
// nothing more: the woodlice take it for water, and
// the hero, had its poison just touched him, is rid of it.
//
function clearPool(inst) {
  if (!inst.pitDry || inst.poolClear >= 1) return
  const wasSafe = isPoolSafe(inst)
  inst.poolClear = Math.min(1, inst.poolClear + inst.k.dt() / POOL_CLEAR)
  GlowPool.setClear(inst.glowPool, inst.poolClear)
  if (wasSafe || !isPoolSafe(inst)) return
  Eco.setPoolSafe(inst.eco, true)
  inst.glowFor > 0 && Hero.setPanic(inst.heroInst, false)
  clearGlow(inst)
}
function isPoolSafe(inst) {
  return inst.poolClear >= POOL_SAFE
}
//
// The glow of the red drops and of the mud off the roots over the muddy pools and the rocks (none while the stalk-eyes are hidden).
//
function drawPoolDripGlow(inst) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return
  inst.poolDrip && Drip.onDrawGlow(inst.poolDrip, inst.drawView)
  Drip.onDrawGlow(inst.mudRootDrip, inst.drawView)
  Drip.onDrawGlow(inst.rockDrip, inst.drawView)
}
//
// A woodlouse in the pit bites a piece off its stalk-eye's roots: gone
// from them there, the eye jerking in the same frame (StalkEye.rootBitten;
// the crunching is each woodlouse's own: onPitGnaw). Bitten on once it is
// through, those bites are kept too.
//
function onPitBite(inst, x, y) {
  PitRoots.bite(inst.pitRoots, x, y)
  inst.pitDry && set(KEY_PIT_BITES, PitRoots.bitesOf(inst.pitRoots))
  StalkEye.rootBitten(inst.stalkEyes[inst.pitEye])
}
//
// A woodlouse in the pit crunches at the roots, at its mouth (each in its
// own time: as many crunching as gnaw there).
//
function onPitGnaw(inst, x, y) {
  const strength = GNAW_CRUNCH + Math.random() * GNAW_CRUNCH_RANGE
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * GNAW_LOUD
  CaveSound.playCrunch(inst.caveSound, near, strength, HaggyPrey.crunchTime(strength), false, x)
}
//
// A woodlouse in the pit chews at the roots at its mouth (at every dip of
// its head: each to its own tempo), a soft rasp GNAW_LOUD of a newt's
// crunch near.
//
function onPitChew(inst, x, y) {
  CaveSound.playGnaw(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * GNAW_LOUD, x)
}
//
// The woodlice in the pit have gnawed its stalk-eye's roots through: it
// is dead for good (kept, the bites with it).
//
function onPitGnawed(inst) {
  if (inst.pitDry) return
  inst.pitDry = true
  PitRoots.gnawThrough(inst.pitRoots)
  set(KEY_PIT_BITES, PitRoots.bitesOf(inst.pitRoots))
  set(KEY_PIT_DRY, true)
  inst.poolDrip && Drip.stop(inst.poolDrip)
}
//
// The dry flowers sway to all that go by, a touch of one (or of a stalk-eye)
// is heard (cave-touch.js), and the roots over the red pool, the muddy ones and the muddy rocks sway too:
// their drops leave from where their tips are.
//
function updateDryFlowers(inst) {
  DryFlowers.onUpdate(inst.dryFlowers, inst.brushers.bodies, inst.k.dt())
  Touch.onUpdate(inst.touch, inst.brushers.bodies, heroFocus(inst), inst.k.dt(), { eyes: shows(inst, Layers.LAYER.STALK_EYE), flowers: shows(inst, Layers.LAYER.DRY_FLOWERS) })
  inst.mudRoots.forEach((root, i) => {
    PoolRoot.onUpdate(root, inst.brushers.bodies, inst.k.dt())
    Drip.moveHole(inst.mudRootDrip, i, root.tip.x, root.tip.y)
  })
  inst.rockRoots.forEach((root, i) => {
    PoolRoot.onUpdate(root, inst.brushers.bodies, inst.k.dt())
    Drip.moveHole(inst.rockDrip, i, root.tip.x, root.tip.y)
  })
  if (!inst.poolRoot) return
  PoolRoot.onUpdate(inst.poolRoot, inst.brushers.bodies, inst.k.dt())
  inst.poolDrip && Drip.moveHole(inst.poolDrip, 0, inst.poolRoot.tip.x, inst.poolRoot.tip.y)
}
//
// Whether a woodlouse is sent to no flower's root along this stretch of
// a floor: a standing thorn shooter in it, or the flowers not shown
// (the layers panel).
//
function shooterStands(inst, on, x1, x2) {
  return !shows(inst, Layers.LAYER.DRY_FLOWERS) || Layout.THORN_SHOOTERS.some((spot, i) => spot.on === on && spot.x > x1 - ERRAND_SHOOTER_CLEAR && spot.x < x2 + ERRAND_SHOOTER_CLEAR && !ThornShooter.isWithered(inst.shooters[i]))
}
//
// The thorn shooters all withered (see ThornShooter.isWithered): so they
// stay, next time too.
//
function keepWithered(inst) {
  inst.shooters.every(ThornShooter.isWithered) && set(KEY_SHOOTERS_DRY, true)
}
//
// A thorn shooter has begun to wither: its dry sigh and crackle, heard as
// far as WITHER_HEAR px; kept once they all have.
//
function onShooterWither(inst, spot) {
  const root = RootSystem.rootedOn(spot)
  CaveSound.playWither(inst.caveSound, CaveSound.nearOf(heroFocus(inst), root.x, root.y, WITHER_HEAR), root.x)
  keepWithered(inst)
}
//
// What is about a thorn shooter within r px of a point, nearest first
// (written to out, as many as it holds: each one's middle, pace along —
// the hero's, a grasshopper's in its flight —, how far, what it is and
// whether it is the hero): the hero
// (not while he is safe after a respawn), the newts and the woodlice out
// in the cave (not one dead or dying, nor of a pen between the shooters they let be: Layout.LOUSE_PENS
// `spared`), the runners — never an aphid; how
// many.
//
function shooterAround(inst, x, y, r, out) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return 0
  let n = 0
  const beings = Eco.beings(inst.eco)
  for (let i = 0; i < beings.length; i++) beings[i].at && !isDying(beings[i].prey.animal) && !beings[i].prey.animal.pen?.spared && (n = keepNearest(out, n, x, y, r, beings[i].at, 0, beings[i].prey.animal))
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && (n = keepNearest(out, n, x, y, r, inst.runners[i].pos, 0, inst.runners[i]))
  for (let i = 0; i < inst.hoppers.length && shows(inst, Layers.LAYER.HOPPERS); i++) isLiveHopper(inst.hoppers[i]) && (n = keepNearest(out, n, x, y, r, inst.hoppers[i], Hopper.paceInAir(inst.hoppers[i]), inst.hoppers[i]))
  const hero = shooterHero(inst)
  hero && (n = keepNearest(out, n, x, y, r, hero, inst.heroWay * inst.heroPace, COIL_HERO))
  return n
}
//
// A body at `at` (`who`) put into a list kept nearest first (n of it
// filled, as many as it holds), if within r px of (x, y) and nearer than
// its last — the hero always kept; how many it holds now.
//
function keepNearest(out, n, x, y, r, at, vx, who) {
  const d = Math.hypot(at.x - x, at.y - y)
  const full = n === out.length
  if (d > r || (full && d >= out[n - 1].d && who !== COIL_HERO)) return n
  let i = full ? n - 1 : n
  for (; i > 0 && out[i - 1].d > d; i--) {
    out[i].x = out[i - 1].x
    out[i].y = out[i - 1].y
    out[i].vx = out[i - 1].vx
    out[i].d = out[i - 1].d
    out[i].who = out[i - 1].who
    out[i].hero = out[i - 1].hero
  }
  out[i].x = at.x
  out[i].y = at.y
  out[i].vx = vx
  out[i].d = d
  out[i].who = who
  out[i].hero = who === COIL_HERO
  return full ? n : n + 1
}
//
// Whether nothing solid lies between two points (a thorn shooter's beak
// and what it aims at) — but a stone lying on the soil, which its fang
// flies on behind (see STONE_STEP).
//
function clearBetween(x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1)
  if (d === 0) return true
  const dx = (x2 - x1) / d
  const dy = (y2 - y1) / d
  let from = 0
  for (let n = 0; n < CLEAR_STONE_STEPS; n++) {
    const hit = Surface.raycast(x1 + dx * from, y1 + dy * from, dx, dy, d - from)
    if (!hit) return true
    if (!thornStone(hit.x, hit.y)) return false
    from += hit.dist + STONE_STEP
    if (from >= d) return true
  }
  return false
}
//
// Whether a point is in the soil a thorn shooter's fang goes into: the
// platforms' soil but not a burrow's bore — the solid mask holds the
// soil's top right across a burrow's mouth, so a fang that "stuck" there
// hung in the air over the hollow (the owner's picture 6).
//
function isThornSoil(x, y) {
  return Surface.isSoil(x, y) && !Burrow.isDug(x, y)
}
//
// Whether a solid point is a stone lying on a platform's top (see
// STONE_RIM): a thorn shooter's fang flies on behind it.
//
function thornStone(x, y) {
  return Layout.PLATFORMS.some(p => isStoneOn(p, x, y))
}
function isStoneOn(p, x, y) {
  if (!Platform.stoneSpansOn(p).some(span => x >= span.x1 && x <= span.x2)) return false
  const top = Platform.surfaceAt(p, x)
  return y <= top - STONE_RIM && y >= top - STONE_HIGH
}
//
// A woodlouse (or a grasshopper) a fang is lodged in: its body (see
// LOUSE_BODY, written to out) hides the fang where it is in it; anything
// else, none.
//
function thornBody(inst, who, out) {
  if (inst.hoppers.includes(who)) return Hopper.bodyOf(who, out)
  if (!Eco.isLouse(inst.eco, who)) return false
  out.x = who.x - Math.sin(who.tilt) * LOUSE_BODY.dy
  out.y = who.y + Math.cos(who.tilt) * LOUSE_BODY.dy
  out.a = who.tilt
  out.rx = LOUSE_BODY.rx
  out.ry = LOUSE_BODY.ry
  return true
}
//
// A thorn's tip at a point: what it hits there (see THORN_HIT_HALF);
// true: it hit something — a grasshopper or a woodlouse lying on its back
// given back (run through, it dies; the fang stays in it: the woodlouse
// once the tip is in its body, pierceLouse). A runner it
// hits on any side of the soil it runs on (one on a wall, a ceiling or a
// stone's flank too: a fang that went by it there into the soil was shot
// at it again and again) — not one bolting out of its way (Runner.dodge:
// only a cornered one).
//
function thornStrike(inst, x, y, a) {
  if (hitsHero(inst, x, y)) return true
  const hopper = shows(inst, Layers.LAYER.HOPPERS) ? inst.hoppers.find(h => isLiveHopper(h) && Math.hypot(h.x - x, h.y - y) <= THORN_HOPPER_R) : null
  if (hopper) {
    Hopper.pierce(hopper, a)
    Eco.wound(inst.eco, hopper, x, y)
    onThornSound(inst, x, y, false)
    return hopper
  }
  const animal = Eco.beings(inst.eco).find(slot => slot.at && Math.hypot(slot.at.x - x, slot.at.y - y) <= slot.r + THORN_HIT_R)?.prey.animal
  const louse = animal && Eco.isLouse(inst.eco, animal)
  if (louse && Woodlouse.isHelpless(animal)) return pierceLouse(inst, animal, x, y)
  animal && (louse ? Woodlouse.fling(animal, x) : stingNewt(inst, animal, x, y))
  const runner = animal || !shows(inst, Layers.LAYER.RUNNERS) ? null : inst.runners.find(one => Runner.isAbout(one) && !Runner.isDodging(one) && Math.hypot(one.pos.x - x, one.pos.y - y) <= RUNNER_TOUCH_R + THORN_HIT_R)
  runner && Runner.startle(runner, { x, y })
  const hit = Boolean(animal || runner)
  hit && onThornSound(inst, x, y, false)
  return hit
}
//
// Whether a thorn's tip at a point is in the hero (it kills him then).
//
function hitsHero(inst, x, y) {
  const hero = shooterHero(inst)
  if (!hero || Math.abs(x - hero.x) > THORN_HIT_HALF || y < hero.y - THORN_HIT_UP || y > hero.y + Layout.HERO_FEET_DY) return false
  killHero(inst)
  return true
}
//
// The hero as the hanging thorn shooter knows him (written to out).
//
function heroUnder(inst, out) {
  const hero = shooterHero(inst)
  if (!hero) return false
  out.x = hero.x
  out.y = hero.y
  out.vx = inst.heroWay * inst.heroPace
  return true
}
//
// A fang in a newt's hide: it bleeds and bolts, even off its meal (it comes back to it).
//
function stingNewt(inst, newt, x, y) {
  Eco.stung(inst.eco, newt, x, THORN_SCARE)
  Eco.wound(inst.eco, newt, x, y)
}
//
// A fang's tip by a woodlouse on its back: once in its body (see
// LOUSE_BODY) it runs it through — it dies, the fang stays in it (given
// back); short of its body, the fang flies on.
//
function pierceLouse(inst, louse, x, y) {
  const body = { x: 0, y: 0, a: 0, rx: 0, ry: 0 }
  thornBody(inst, louse, body)
  if (!ThornShooter.isInBody(body, x, y)) return false
  Woodlouse.pierce(louse)
  Eco.wound(inst.eco, louse, x, y)
  onThornSound(inst, x, y, false)
  return louse
}
//
// A grasshopper about and alive (one a fang has run through lies dead).
//
function isLiveHopper(hopper) {
  return Hopper.isAbout(hopper) && !Hopper.isDead(hopper)
}
//
// A newt or a woodlouse dying or dead (a fang run through it, the red
// pool's poison).
//
function isDying(animal) {
  return Boolean(animal.dying || animal.dead)
}
//
// A thorn shooter's shot from its cup at (x, y), its fang flying to the
// aim point: heard; the runners about within RUNNER_DODGE_R px of that
// point bolt off its flight (Runner.dodge).
//
function onThornShot(inst, x, y, aimX, aimY) {
  onThornSound(inst, x, y, true)
  if (!shows(inst, Layers.LAYER.RUNNERS)) return
  const from = { x, y }
  const aim = { x: aimX, y: aimY }
  inst.runners.forEach(runner => Runner.isAbout(runner) && Math.hypot(runner.pos.x - aimX, runner.pos.y - aimY) <= RUNNER_DODGE_R && Runner.dodge(runner, from, aim))
}
//
// A thorn shooter's shot (`shot`) or a thorn going in at a point, heard
// as near as it is.
//
function onThornSound(inst, x, y, shot) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR)
  shot ? CaveSound.playThornShot(inst.caveSound, near, x) : CaveSound.playThornHit(inst.caveSound, near, x)
}
//
// Killed out on the ground, he comes back a little earlier along the
// level's track than where he died (see RESPAWN_BACK) — killed on the
// corridor's floor, never back up the fall onto it off the tongue (the
// track's `drop`): the chamber's floor lies so near under the tongue's tip
// that a step back along the track from by the pool was up on the tongue.
//
function respawnBehind(inst) {
  if (isInDen(inst.deathY)) return comeBackInDen(inst)
  const least = floorNear(inst.deathX, inst.deathY)?.id === Track.PASSAGE ? inst.track.drop : 0
  const s = Math.max(least, Track.along(inst.track, inst.deathX, inst.deathY))
  const last = inst.comeback
  const back = last && s >= last.s ? Math.max(RESPAWN_LEAST, Math.min(RESPAWN_BACK, s - last.s)) : RESPAWN_BACK
  const spot = comebackSpot(inst, s, Math.max(least, s - back), least)
  if (!spot) return
  inst.comeback = { s: spot.s }
  inst.safe = { id: spot.floor.id, x: Math.round(spot.x) }
  set(KEY_SAFE_SPOT, inst.safe)
}
//
// The first spot he may come back at `from` px along the track: back
// along it toward the start (as far as RESPAWN_SEARCH px, no farther back
// than `least` px along it), else on toward where he died (`s`).
//
function comebackSpot(inst, s, from, least) {
  for (let d = 0; d <= RESPAWN_SEARCH && from - d >= least; d += RESPAWN_STEP) {
    const spot = spotAlong(inst, from - d)
    if (spot) return spot
  }
  for (let at = from + RESPAWN_STEP; at < s; at += RESPAWN_STEP) {
    const spot = spotAlong(inst, at)
    if (spot) return spot
  }
  return null
}
//
// The spot on the floor nearest the track's point `at` px along it, kept
// off its ends — null in the lake or the pool, among the stakes or in the
// glowing pool (inHazard: the track runs over both, and he came back onto
// them only to die again at once), or by a guarding stalk-eye (see
// RESPAWN_BACK) or the living one over the depths' pit (within
// PIT_EYE_CLEAR px of its foot: past its reach), or short of SHOOTER_CLEAR
// px off a guarding thorn shooter on its kept side.
//
function spotAlong(inst, at) {
  const p = Track.pointAt(inst.track, at, inst.trackAt)
  const floor = floorNear(p.x, p.y)
  if (!floor) return null
  const x = Math.max(floor.x1 + RESPAWN_EDGE, Math.min(floor.x2 - RESPAWN_EDGE, p.x))
  const pose = Ground.standPoseOn(floor, x)
  if (Layout.isInLake(pose.x, pose.y) || inPool(floor, x) || inHazard(inst, floor, x) || nearGuard(inst, floor, x)) return null
  return { floor, x, s: at }
}
//
// The still floor whose walking line lies nearest a point (straight over
// or under it).
//
function floorNear(x, y) {
  let best = null
  let gap = Infinity
  for (const p of Layout.PLATFORMS) {
    const walk = p.moving ? null : Ground.walkOn(p, x)
    if (walk === null || Math.abs(walk - y) >= gap) continue
    best = p
    gap = Math.abs(walk - y)
  }
  return best
}
function inPool(floor, x) {
  const pool = Layout.POCKET_POOL
  return floor.id === pool.on && x > pool.x1 - RESPAWN_EDGE && x < pool.x2
}
//
// Whether a spot on a floor lies among the stakes or in the glowing pool
// while it is red, or within RESPAWN_EDGE px of either: what kills him there kills him
// even blinking just after coming back.
//
function inHazard(inst, floor, x) {
  const stakes = Layout.STAKES
  const pool = Layout.GLOW_POOL
  const byStakes = floor.id === stakes.on && x > stakes.x1 - RESPAWN_EDGE && x < stakes.x2 + RESPAWN_EDGE
  return byStakes || (!isPoolSafe(inst) && floor.id === pool.on && x > pool.x1 - RESPAWN_EDGE && x < pool.x2 + RESPAWN_EDGE)
}
function nearGuard(inst, floor, x) {
  const eye = Layout.STALK_EYES.some((spot, i) => (spot.guard || spot.pit) && spot.on === floor.id && !StalkEye.isBlind(inst.stalkEyes[i]) && Math.abs(x - spot.x) < (spot.guard ? THROW_BACK : PIT_EYE_CLEAR))
  return eye || Layout.THORN_SHOOTERS.some((spot, i) => spot.guard && spot.on === floor.id && !ThornShooter.isWithered(inst.shooters[i]) && (x - spot.x) * spot.guard > -SHOOTER_CLEAR)
}
//
// The hero as the thorn shooters know him (heroFor) — and blinking just
// after coming back too, by or past a living one that guards a side (see
// SHOOTER_BLINK_R).
//
function shooterHero(inst) {
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  if (hero || !isRespawnGrace(inst) || FlyLift.isOn(inst.lift) || !shows(inst, Layers.LAYER.STALK_EYE)) return hero
  const at = heroPos(inst)
  return at && Layout.THORN_SHOOTERS.some((spot, i) => spot.guard && !ThornShooter.isWithered(inst.shooters[i]) && (Math.abs(at.x - spot.x) <= SHOOTER_BLINK_R || (at.x - spot.x) * spot.guard > 0)) ? at : null
}
//
// A spot on a floor `back` px from x0 to one side of it (no nearer its
// ends than RESPAWN_EDGE px — on one too short for that, at its middle;
// off the lake: on toward x0 RESPAWN_DRY_STEP px at a time till dry).
//
function spotBefore(floor, x0, side, back) {
  const middle = (floor.x1 + floor.x2) * HALF
  const lo = Math.min(floor.x1 + RESPAWN_EDGE, middle)
  const hi = Math.max(floor.x2 - RESPAWN_EDGE, middle)
  let x = Math.max(lo, Math.min(hi, x0 + side * back))
  while (Math.abs(x - x0) > RESPAWN_DRY_STEP && Layout.isInLake(x, Ground.standPoseOn(floor, x).y)) x -= side * RESPAWN_DRY_STEP
  return x
}
//
// The hero in a stalk-eye's coil: where he stood, his eyes shut, pinched
// in at the coil the harder it squeezes, shaking.
//
function drawCoiledHero(inst) {
  const held = inst.coiledHero
  const hero = inst.heroInst
  const sprite = hero && `${hero.spritePrefix}_closed`
  if (!held || !sprite || !inst.k.getSprite(sprite)) return
  const k = inst.k
  const squeeze = StalkEye.squeezeOf(inst.stalkEyes[held.eye])
  k.pushTransform()
  k.pushTranslate(k.vec2(held.x + (Math.random() * 2 - 1) * HERO_COIL_SHAKE * squeeze, held.y))
  BittenHero.drawDented(inst.bittenHero, sprite, HERO_COIL_DY, PINCH * squeeze, 0, Hero.HERO_FEET_OFFSET_Y, false, Mud.lookOf(inst.mud, held.y))
  k.popTransform()
}
//
// The hero as a creature or a plant of a layer may meet him: not while
// he is safe after a respawn, nor while the layers panel hides it (gone
// from the picture, it is gone for him too).
//
function heroFor(inst, layer) {
  return isRespawnGrace(inst) || !shows(inst, layer) || FlyLift.isOn(inst.lift) ? null : heroPos(inst)
}
//
// Killed (fallen out of the world, drowned in the pool, a fang): the hero
// breaks into white fireflies and comes back a little behind where he
// died (respawnBehind; by the lake: on its bank) — or, killed by what
// lies across his way in the depths (the stakes, the glowing pool), at
// `backX` on their floor: before it, on its near side.
//
function killHero(inst, backX = null) {
  const k = inst.k
  const hero = inst.heroInst
  const char = hero.character
  dropLift(inst)
  inst.dead = true
  inst.underFor = 0
  leaveLake(inst)
  clearGlow(inst)
  inst.deathX = char.pos.x
  inst.deathY = char.pos.y
  inst.lakeDeath = inst.deathX >= Layout.LAKE_X1 && inst.deathX <= Layout.LAKE_X2 && inst.deathY < Layout.PASSAGE_TOP_Y
  inst.lakeDeath || respawnBehind(inst)
  backX !== null && comeBackAt(inst, backX)
  inst.respawnAt = k.time() + RESPAWN_DELAY
  hero.controllable = false
  char.exists() && k.destroy(char)
  hero.character = null
  releaseGamePhysicalKeys()
  k.shake(DEATH_SHAKE)
  burstHero(inst, inst.deathX, inst.deathY)
}
//
// Killed in the last hall he comes back in it (Den.safeSpot), on this side of
// its lake or on that: where he last stood on solid ground.
//
function comeBackInDen(inst) {
  const floor = floorNear(inst.deathX, inst.deathY)
  const isWet = isInLakes(inst.deathX, inst.deathY) || floor?.id !== Layout.DEN_FLOOR
  const last = inst.safe
  inst.comeback = null
  inst.safe = isWet && last && Den.isOf(last.id) ? last : Den.safeSpot(floor?.id ?? Layout.CRAWL.id, inst.deathX)
  set(KEY_SAFE_SPOT, inst.safe)
}
//
// Whether a height (his middle's) is down in the last hall or on the way into it.
//
function isInDen(y) {
  return y > Layout.DEN_FROM_Y
}
//
// The muddy waters: the pocket's pool and the last hall's; the one that
// holds a point, or null.
//
function mudPoolsOf(inst) {
  return [inst.pool, inst.den.mud]
}
function mudPoolAt(inst, x, y) {
  if (Pool.holds(inst.pool, x, y)) return inst.pool
  return Pool.holds(inst.den.mud, x, y) ? inst.den.mud : null
}
//
// Whether he is in the water of a lake with his anchor at (x, y): the hall's
// (Layout.isInLake), the last hall's.
//
function isInLakes(x, y) {
  return Layout.isInLake(x, y) || DenLake.holds(x, y + Layout.HERO_FEET_DY)
}
//
// He comes back at X on the depths' floor (kept, as every such spot is).
//
function comeBackAt(inst, x) {
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.PIT.on)
  inst.comeback = { s: Track.along(inst.track, x, Layout.topAt(floor, x)) }
  inst.safe = { id: floor.id, x }
  set(KEY_SAFE_SPOT, inst.safe)
}
//
// The hero breaks into his fireflies at his middle (x, y), with their
// sound — but not in the pool's or the lake's water (his feet in it: he
// is under it): there he is just gone, a ring on the pool's water over him.
//
function burstHero(inst, x, y) {
  const pool = mudPoolAt(inst, x, y + Layout.HERO_FEET_DY)
  if (pool) return Pool.disturb(pool, x, POOL_LAND_WAVE)
  if (isInLakes(x, y)) return
  CaveSound.playSparkBurst(inst.caveSound)
  DeathFireflies.burst(inst.deathFlies, x, y, DEATH_BURST_COUNT)
}
//
// The hero in the lake (`wet`: his feet in its water, not on what floats
// on it): he goes on down along its bed, holding his breath as in the pool
// (holdBreath). Off his feet in it he sinks slowly (LAKE_SINK, slowed to it
// by LAKE_DRAG per second); as he falls in, or goes under, the water is
// broken and what lives on it startled.
//
function wadeLake(inst, char, wet) {
  const falls = wet && !inst.inLake && !char.isGrounded()
  const under = wet && inst.underLake
  const slips = inst.drownFor !== null && char.pos.x > SLIDE_FROM_X && Layout.isInLake(char.pos.x, char.pos.y)
  inst.drownFor !== null && (char.vel.y = slips ? LAKE_SINK : LAKE_DROWN_SINK)
  wet && char.vel.y > LAKE_SINK && (char.vel.y += (LAKE_SINK - char.vel.y) * Math.min(1, inst.k.dt() * LAKE_DRAG))
  inst.inLake = wet
  falls && fallIntoLake(inst, char.pos.x)
  under && !inst.lakeStirred && stirLake(inst, char.pos.x)
  under && startDrowning(inst)
  slips && startSlide(inst, char)
  wet || (inst.lakeStirred = false)
}
function fallIntoLake(inst, x) {
  Sound.playWaterStepsOnce(inst.sfx, WATER_STEPS_VOLUME)
  isInDen(inst.heroInst.character.pos.y) || CaveLake.disturb(inst.lake, x, HERO_FALL_WAVE)
  stirLake(inst, x)
}
function stirLake(inst, x) {
  inst.lakeStirred = true
  if (isInDen(inst.heroInst.character.pos.y)) return stirDenLake(inst, x, HERO_FALL_WAVE)
  StriderBridge.breakUp(inst.bridge)
  inst.striders.forEach(strider => Strider.startle(strider, x))
  inst.fish.forEach(fish => Fish.startle(fish, x))
}
//
// Something fell into the last hall's lake: a wave, its striders startled.
//
function stirDenLake(inst, x, wave) {
  DenLake.splash(inst.den.lake, x, wave)
  inst.den.striders.forEach(strider => Strider.startle(strider, x))
}
//
// The hero begins to drown (see LAKE_DROWN_SINK): whatever he was at, a jump
// too, he hangs upright now, kicking with his legs.
//
function startDrowning(inst) {
  const hero = inst.heroInst
  if (inst.dead || inst.inTrumpet || inst.drownFor !== null || heroHidden(inst)) return
  inst.drownFor = 0
  hero.controlsDisabled = true
  Hero.setUpright(hero, true)
  Hero.setKicking(hero, true)
  hero.character.vel.x = 0
  hero.character.gravityScale = 0
  dropOffStep(inst)
  releaseGamePhysicalKeys()
}
//
// Down on the bed's slope, he slips (see SLIDE_FROM_X): from now on the slide has him, not
// his body, and he is drawn by drawSlide. On a slope he rests by the higher of his feet
// (Ground.walkOn): the slide takes him as high over the bed's own line as he is.
//
function startSlide(inst, char) {
  const { x, y } = char.pos
  const rest = Ground.walkOn(Layout.lakeFloor(), x)
  if (rest === null || y + Layout.HERO_FEET_DY < rest - SLIDE_CATCH) return
  const slide = LakeSlide.create({ fromX: x, toX: slopeBottomX(x), bedAt: lakeBedAt, feet: lakeBedAt(x) - y })
  if (!slide) return
  inst.drownSlide = slide
  inst.slideFor = 0
  inst.heroInst.isSubmerging = true
  char.vel.x = 0
  char.vel.y = 0
  dropOffStep(inst)
  slideDown(inst)
}
function slideDown(inst) {
  const { drownSlide: slide, heroInst: hero } = inst
  const dt = inst.k.dt()
  inst.slideFor += dt
  inst.drownFor += dt
  LakeSlide.place(slide, inst.slideFor / slide.sec)
  hero.drownSinkX = slide.x
  hero.drownSinkY = slide.y
  inst.slideFor >= slide.sec && inst.drownFor >= LAKE_DROWN_SEC && killHero(inst)
}
//
// Where the bed's slope under X ends, toward the lake's middle.
//
function slopeBottomX(x) {
  let to = x
  while (to > SLIDE_FROM_X && lakeBedAt(to - SLIDE_REACH) - lakeBedAt(to + SLIDE_REACH) > SLIDE_LEVEL * SLIDE_REACH * 2) to -= SLIDE_STEP
  return to
}
function lakeBedAt(x) {
  return Ground.topAt(Layout.lakeFloor(), x)
}
function drawSlide(inst) {
  const { k, drownSlide: slide, heroInst: hero } = inst
  if (!slide || inst.dead) return
  inst.slideLegs ??= Hero.createRunLegs(k)
  Hero.drawTurnedHero(k, inst.slideLegs, {
    x: slide.x + hero.shake.x,
    y: slide.y,
    facing: slide.dir,
    angle: slide.angle,
    phase: k.time() * SLIDE_KICKS,
    dart: hero.panicDir,
    look: hero.look
  })
}
//
// The same once more over the water, faintly (see Z_SUNK_HERO).
//
function drawSunkSlide(inst) {
  const { slideRect: rect, drownSlide: slide } = inst
  if (!slide || inst.dead) return
  rect.x = slide.x - SLIDE_HALF
  rect.y = slide.y - SLIDE_HALF
  FadeLayer.drawFaded(inst.k, rect, SUNK_HERO_SHOW, inst.drawSlideFn)
}
function leaveLake(inst) {
  inst.underLake = false
  inst.drownFor = null
  inst.drownSlide = null
  Hero.setUpright(inst.heroInst, false)
  Hero.setKicking(inst.heroInst, false)
  inst.inLake = false
  inst.lakeStirred = false
}
function updateRespawn(inst) {
  if (inst.k.time() < inst.respawnAt) return
  const pose = respawnPose(inst)
  inst.lakeDeath = false
  startClean(inst)
  spawnHero(inst, pose)
  startRespawnGrace(inst)
  Halo.restart(inst.halo)
  Eco.clearNewtsAt(inst.eco, pose.x, pose.y + Layout.HERO_FEET_DY, RESPAWN_CLEAR)
  Fireflies.burst(inst.fireflies, pose.x, pose.y, RESPAWN_BURST_COUNT)
  inst.dead = false
  Slip.clear(inst.slip)
}
//
// Where he comes back: where a hero's box of the layers panel is ticked
// (spotPose), by the lake after a death in it, else where he last stood
// safe.
//
function respawnPose(inst) {
  if (inst.heroSpot) return spotPose(inst.heroSpot, true)
  return inst.lakeDeath ? lakeBankPose(inst) : startPose(inst)
}
//
// One of the layers panel's hero's boxes (Layers.HERO_SPOT) ticked or
// unticked: he is put at its place or its other one (spotPose) — at once
// while he is in play (dead, in the trumpet or held, he comes
// back where the ticked box says when he respawns).
//
function placeHero(inst, spot, on) {
  const char = inst.heroInst?.character
  const free = !inst.dead && !inst.inTrumpet && Boolean(char?.exists?.())
  inst.heroSpot = on ? spot : null
  if (!free) return
  const pose = spotPose(spot, on)
  startClean(inst)
  spawnHero(inst, pose)
  View.snapTo(inst.view, pose.x, pose.y)
}
//
// A hero coming back, or put somewhere else, starts clean: no mud nor the red
// pool's dye on him, its poison dropped.
//
function startClean(inst) {
  inst.drownFor = null
  inst.drownSlide = null
  clearGlow(inst)
  Mud.clear(inst.mud)
}
//
// The glowing pool's poison dropped: caught by the climber or a newt while
// doomed, he came back and broke into his fireflies untouched.
//
function clearGlow(inst) {
  inst.glowFor = 0
}
//
// A hero's box's place: "before lake" the level's start (under the roots'
// hole), unticked the lake's right bank; "last corridor" by the glowing
// pool in the depths (Layout.GLOW_POOL.backX), unticked the corridor's
// left end, the way down into the depths (lastCorridorPose).
//
function spotPose(spot, on) {
  if (spot === Layers.HERO_SPOT.BEFORE_LAKE) return on ? entryPose() : rightBankPose()
  return lastCorridorPose(on)
}
function lastCorridorPose(on) {
  const at = on ? Layout.GLOW_POOL : Layout.CORRIDOR_LEFT_END
  return Ground.standPoseOn(Layout.PLATFORMS.find(p => p.id === at.on), on ? at.backX : at.x)
}
//
// The hero's safe blinking moment after he comes back from a death.
//
function startRespawnGrace(inst) {
  inst.graceUntil = inst.k.time() + RESPAWN_GRACE_SEC
  Hero.startBlink(inst.heroInst, RESPAWN_BLINK_SEC)
}
function isRespawnGrace(inst) {
  return inst.k.time() < inst.graceUntil || heroHidden(inst)
}
//
// Saved safe platform if any (and still a dry spot on it: a save from
// before the layout changed may lie off it, in the lake or the pool), else
// the ledge under the roots' hole (where the forest's glimpse of the cave
// showed him land).
//
function startPose(inst) {
  return keptPose(inst) ?? entryPose()
}
function keptPose(inst) {
  const saved = inst.safe && Layout.PLATFORMS.find(p => p.id === inst.safe.id)
  const pose = saved && inst.safe.x >= saved.x1 && inst.safe.x <= saved.x2 ? Ground.standPoseOn(saved, inst.safe.x) : null
  return pose && !Layout.isInLake(pose.x, pose.y) && !inPool(saved, pose.x) ? pose : null
}
//
// The safe moment of a hero the level starts with at a kept spot: a
// respawn's (its grace and blink, the newts by him sent off).
//
function shelterStart(inst, pose) {
  startRespawnGrace(inst)
  Eco.clearNewtsAt(inst.eco, pose.x, pose.y + Layout.HERO_FEET_DY, RESPAWN_CLEAR)
}
//
// The hero's first way into the cave: he hangs unseen in the roots' hole
// (HANG_UP px over its lower lip) till the loader is gone and HANG_SEC more,
// then falls down through it and sits, his head going round (trackLanding).
//
function hangInHole(inst) {
  inst.hangs = true
  inst.landY = inst.heroInst.character.pos.y
  inst.fallsIn = true
  inst.dropHang = BootLoader.isLoaderVisible() ? BootLoader.onceHidden(() => dropFromHole(inst)) : null
  inst.dropHang || dropFromHole(inst)
}
function dropFromHole(inst) {
  inst.k.wait(HANG_SEC, () => (inst.hangs = false))
}
function holdInHole(char) {
  if (!char?.exists?.()) return
  char.pos.x = Layout.ENTRY_X
  char.pos.y = Layout.ENTRY_Y - HANG_UP
  char.vel.x = 0
  char.vel.y = 0
}
//
// On the ledge under the roots' hole, where he first lands.
//
function entryPose() {
  return Ground.standPoseOn(Layout.PLATFORMS.find(p => p.id === Layout.START_PLATFORM), Layout.ENTRY_X)
}
//
// Which bank of the lake the hero stood on last (on solid ground; the
// floor's one platform runs on under both).
//
function trackBank(inst, x) {
  x > Layout.LAKE_X2 && (inst.rightBank = true)
  x < Layout.LAKE_X1 && (inst.rightBank = false)
  inst.crossedLake ||= inst.rightBank
}
//
// Back from a lake death on the bank he came from.
//
function lakeBankPose(inst) {
  return inst.rightBank ? rightBankPose() : lanternPose()
}
function rightBankPose() {
  return Ground.standPoseOn(Layout.lakeFloor(), Layout.BANK_TIP_X2 + RIGHT_BANK_RESPAWN_DX)
}
//
// By the lantern mushroom, on the lake's side of it.
//
function lanternPose() {
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.LANTERN.on)
  return Ground.standPoseOn(floor, Layout.LANTERN.x + LANTERN_RESPAWN_DX)
}
//
// A fresh hero at a pose — the last one removed whole first (Hero.destroy:
// his draw passes with him; left behind, every one of them went on
// running and holding him). Where his side was last stopped goes not with
// him (sideX: blockSides took the jump from there for a step and set him
// back where he had died). The glowing pool's poison does, thrown by a
// stalk-eye (doomed, he still breaks into his fireflies): a respawn and a
// placing drop it (clearGlow).
//
function spawnHero(inst, pose) {
  const k = inst.k
  const prev = inst.heroInst
  Hero.destroy(prev)
  const hero = Hero.create({
    k,
    x: pose.x,
    y: pose.y,
    controllable: true,
    sfx: inst.sfx,
    stepSoundScene: SCENE_NAME,
    airAnimDuringFlicker: true,
    runDuringFlicker: true
  })
  hero.onPlayStepSound = h => playHeroStep(inst, h, false)
  hero.onPlayTurnStepSound = h => playHeroTurnStep(inst, h)
  hero.character.onUpdate(() => afterHeroMove(inst, hero.character))
  //
  // The hero's own landing hooks stay silent: the level plays landings
  // itself (trackLanding), the surface's sound only, no jump tone on top.
  //
  hero.onPlayLandSound = null
  hero.onPlayJumpLandSound = null
  Hero.setSurfaceRay(hero, Ground.raycast)
  Hero.spawn(hero)
  inst.heroInst = hero
  inst.dreamBubble && (inst.dreamBubble.heroInst = hero)
  inst.prevBottom = pose.y + Layout.HERO_FEET_DY
  inst.lastFeet = null
  inst.sideX = null
  inst.hangs = false
  inst.fallsIn = false
  inst.inTrumpet = false
  inst.thrown = false
  inst.rodeStep = false
  inst.onMoving = false
  inst.stepPlatform = null
  inst.step.pos = k.vec2(0, PARK_Y)
  inst.airFor = 0
  !prev && View.snapTo(inst.view, pose.x, pose.y)
}
//
// A hole the upper lake's drops fall from: its mouth where the ceiling's
// soil ends over it (Surface.soilEndAt) — or, for the hole a vine hangs from (Layout.UPPER_LAKE.vine), the
// vine's tip (Plants.dripVineTip) —, its drops falling to the pool's
// surface over the pool, else to the top of the soil under it (its spot's
// floor).
//
function dripHole(inst, spot) {
  const vine = spot.x === Layout.UPPER_LAKE.vine ? Plants.dripVineTip() : null
  const x = vine ? vine.x : spot.x
  const top = vine ? vine.y : Surface.soilEndAt(x)
  const pool = inst.pool
  const floor = x >= pool.x1 && x < pool.x2 ? pool.level : Platform.surfaceAt(Layout.PLATFORMS.find(p => p.id === spot.on), x)
  return { x, top, floor }
}
//
// What any of the drops may strike on its way down: the hero, who shakes the water off his leg then (wet-hero.js). It is heard as on the floor.
//
function dropMeets(inst) {
  return (x, from, to, colors) => {
    const y = inst.dead || inst.underLake ? null : WetHero.strike(inst.wetHero, inst.heroInst, x, from, to, colors)
    y === null || CaveSound.playSeenDrop(inst.caveSound, heroFocus(inst), x, y)
    return y
  }
}
//
// The ground a bead off him falls on.
//
function wetGroundAt(x, y) {
  return Ground.walkUnder(x, y - WET_GROUND.up, y + WET_GROUND.down)?.y ?? null
}
//
// A drop has fallen onto the floor or into the pool: heard, and the pool's
// surface rings where it hit it.
//
function onDripHit(inst, x, y) {
  CaveSound.playSeenDrop(inst.caveSound, heroFocus(inst), x, y)
  Pool.disturb(inst.pool, x, DRIP_WAVE)
  GlowPool.disturb(inst.glowPool, x, DRIP_WAVE)
}
//
// A seep's drop has fallen: heard, and on the lake its surface rings.
//
function onSeepHit(inst, x, y) {
  CaveSound.playSeenDrop(inst.caveSound, heroFocus(inst), x, y)
  y === Layout.LAKE_SURFACE_Y && CaveLake.disturb(inst.lake, x, DRIP_WAVE)
}
//
// A step (or a landing) in the pool: a splash, the water rocked at his feet.
//
function wadeLakeStep(inst, x, land, isDen) {
  CaveSound.playFishSplash(inst.caveSound, land ? POOL_LAND_SPLASH : POOL_STEP_SPLASH, 1)
  CaveLake.disturb(isDen ? inst.den.lake : inst.lake, x, land ? LAKE_LAND_WAVE : LAKE_STEP_WAVE)
}
function wadeStep(inst, pool, x, land) {
  CaveSound.playFishSplash(inst.caveSound, land ? POOL_LAND_SPLASH : POOL_STEP_SPLASH, 1)
  Pool.disturb(pool, x, land ? POOL_LAND_WAVE : POOL_STEP_WAVE)
}
function wadeGlowStep(inst, x, land) {
  CaveSound.playFishSplash(inst.caveSound, land ? POOL_LAND_SPLASH : POOL_STEP_SPLASH, 1)
  GlowPool.disturb(inst.glowPool, x, land ? POOL_LAND_WAVE : POOL_STEP_WAVE)
}
//
// Footsteps: a soft scuff on the mossy earth (wading in the pool, a
// splash: wadeStep); how many have come in a
// row is kept (what the climber may feel as a tremor); the burrows'
// world feels each of them, and every landing, through the floor he is
// on — and so do the stalk-eyes' roots in the soil under him, every
// landing, and the stalk-eyes themselves, every step.
//
function playHeroStep(inst, hero, land) {
  const now = inst.k.time()
  const pos = hero.character?.pos
  const { wet, glowWet, lakeWet } = waterUnder(inst, pos)
  wet && wadeStep(inst, wet, pos.x, land)
  lakeWet && wadeLakeStep(inst, pos.x, land, inst.stepPlatform.id === Layout.DEN_FLOOR)
  glowWet && wadeGlowStep(inst, pos.x, land)
  const muddy = Boolean(inst.stepPlatform?.muddy)
  muddy && CaveSound.playFishSplash(inst.caveSound, land ? POOL_STEP_SPLASH : MUD_STEP_SPLASH, 1)
  !wet && !glowWet && !lakeWet && !muddy && hero.sfx && CaveSound.playStoneStep(inst.caveSound, land)
  pos && land && Eco.heroLanded(inst.eco, pos.x, pos.y + Layout.HERO_FEET_DY, inst.stepPlatform?.id, inst.airFor)
  pos && land && feelLanding(inst, pos.x, pos.y + Layout.HERO_FEET_DY)
  pos && !land && Eco.heroStepped(inst.eco, pos.x, pos.y + Layout.HERO_FEET_DY, inst.stepPlatform?.id)
  pos && !land && feelStep(inst, pos.x, pos.y + Layout.HERO_FEET_DY)
  inst.stepsInRow = now - inst.stepAt <= HERO_STEP_ROW ? inst.stepsInRow + 1 : 1
  inst.stepAt = now
  land && (inst.landAt = now)
}
//
// Which water his feet are in at `pos`: a muddy one, the glowing pool, the lake's edge.
//
function waterUnder(inst, pos) {
  return {
    wet: pos ? mudPoolAt(inst, pos.x, pos.y + Layout.HERO_FEET_DY) : null,
    glowWet: Boolean(pos) && GlowPool.holds(inst.glowPool, pos.x, pos.y + Layout.HERO_FEET_DY - FOOT_IN),
    lakeWet: Boolean(pos) && [Layout.lakeFloor().id, Layout.DEN_FLOOR].includes(inst.stepPlatform?.id) && isInLakes(pos.x, pos.y)
  }
}
//
// A small step on the spot as he turns side on or back: heard only — nobody feels it through the ground, it
// comes in no row of his steps.
//
function playHeroTurnStep(inst, hero) {
  const { wet, glowWet, lakeWet } = waterUnder(inst, hero.character?.pos)
  if (wet || glowWet || lakeWet) CaveSound.playFishSplash(inst.caveSound, POOL_STEP_SPLASH * TURN_LOUD, 1)
  else CaveSound.playStoneStep(inst.caveSound, false, TURN_LOUD)
}
//
// Both walls, and the step that carries the hero along the platforms' top.
//
function createBodies(inst) {
  const k = inst.k
  const top = -BODY_ABOVE_WORLD
  const tall = Layout.WORLD_H + BODY_ABOVE_WORLD
  addSolid(k, 0, top, Layout.WALL_COLLIDE_W, tall)
  addSolid(k, Layout.WORLD_W - Layout.WALL_COLLIDE_W, top, Layout.WALL_COLLIDE_W, tall)
  inst.step = k.add([
    k.rect(Layout.WORLD_W, STEP_H),
    k.pos(0, PARK_Y),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0)
  ])
}
//
// Keeps the step under the hero on the platforms' walking line: while he
// stands on it, at the line's height under his X — past a still line's
// end (his middle farther off its
// art than the line runs: his inner foot
// over the air) with no other line under his feet, parked from under him
// (dropOffStep): he falls — held up by his hitbox's edge on the step as
// long as the platform, he stood out over the air off a floating rock's
// round edge; while he falls, laid along the platform whose line he crossed;
// in the air otherwise (rising, or nothing under him) parked. A hero who
// stood on it last frame, is not jumping and still has his feet within
// RIDE_SLACK of its line counts as on it (a long frame can carry him off
// it for a moment); off its line's end he is caught like any faller. A
// hero standing on it but above it (his hitbox, tucked in the jump, grew
// back to full height on landing and lifted him) is set back down on it,
// so he never leaves it for a frame and flickers into the fall pose; one
// standing sunk into it (landed fast, Kaplay has him on it before it has
// pushed him out) is set up onto it at once — not for a gap of RIDE_EPS
// px or less either way: Kaplay rests a body a fraction of a px over
// what it stands on, and pressing him down that much each time made him
// shiver up and down.
// While Kaplay still has the step as his platform it is never moved to
// another one or parked (it would carry him along) — but for what he
// stood on gone from under him (dropOffStep). His feet edge is
// worked out from where he is and his hitbox's own shape (Hero.feetEdgeDy),
// never read off Kaplay's world box: moved this frame (his hitbox grown
// back on landing, his feet kept on the ground), that box still stood
// where he was, and he was set down too far and lifted again — he bobbed
// up and down on landing.
//
function rideGround(inst, char) {
  const step = inst.step
  const bottom = char.pos.y + Hero.feetEdgeDy(inst.heroInst)
  const prevBottom = inst.prevBottom ?? bottom
  inst.prevBottom = bottom
  const rising = (char.vel?.y ?? 0) < 0
  const lineY = inst.stepPlatform ? Ground.walkOn(inst.stepPlatform, char.pos.x) : null
  const near = lineY !== null && Math.abs(char.pos.y + Layout.HERO_FEET_DY - lineY) <= RIDE_SLACK
  const onStep = Boolean(inst.stepPlatform) && ((char.isGrounded() && char.curPlatform?.() === step) || (inst.rodeStep && !rising && near))
  const offMoving = inst.onMoving && !onStep
  inst.onMoving = onStep && Boolean(inst.stepPlatform?.moving)
  inst.rodeStep = onStep && !rising && lineY !== null
  if (onStep) {
    if (rising) return
    const span = inst.stepPlatform.moving && inst.movingLines.includes(inst.stepPlatform) ? inst.stepPlatform.span() : null
    //
    // A moving line gone from under him (a strider sunk, the lurker's head
    // under the water, its layer hidden): with his feet in the lake the step stays put this
    // frame and he goes down into the water (updateHero) — parked now,
    // Kaplay would carry him off with it.
    //
    if (inst.stepPlatform.moving && !span && isInLakes(char.pos.x, char.pos.y)) return
    if (inst.stepPlatform.moving && !span) return dropOffStep(inst)
    if (!inst.stepPlatform.moving && lineY === null && !Ground.walkUnder(char.pos.x, bottom - STEP_UP, bottom + CATCH_TOL)) return dropOffStep(inst)
    const gap = step.pos.y - bottom
    Math.abs(gap) > RIDE_EPS && Math.abs(gap) <= RIDE_SLACK && Hero.shift(inst.heroInst, 0, gap)
    span ? stepOnSpan(inst, span, char.pos.x) : lineY === null || stepUnder(inst, restTop(inst, lineY))
    return
  }
  if (char.curPlatform?.() === step) return
  const ahead = Math.max(CATCH_TOL, (char.vel?.y ?? 0) * Math.max(inst.k.dt(), PHYSICS_STEP) * CATCH_AHEAD)
  const slipped = !rising && !inst.stepPlatform?.moving && lineY !== null && lineY < bottom - CATCH_TOL && lineY >= bottom - SLIP_UP
  const from = slipped ? lineY - CATCH_TOL : Math.min(prevBottom, bottom) - (offMoving ? STEP_UP : CATCH_TOL)
  const hit = rising ? null : Ground.walkUnder(char.pos.x, from, bottom + ahead)
  if (!hit) {
    placeStep(step, 0, PARK_Y)
    return
  }
  step.width = hit.x2 - hit.x1
  placeStep(step, hit.x1, hit.platform.moving ? hit.y : restTop(inst, hit.y))
  inst.stepPlatform = hit.platform
  Hero.setCarried(inst.heroInst, Boolean(hit.platform.moving))
  inst.platformByBody.set(step, hit.platform)
  bottom > hit.y + CATCH_EMBED && Hero.shift(inst.heroInst, 0, hit.y + CATCH_EMBED - bottom)
}
//
// He slips on the muddy rocks (cave-slip.js).
//
function slipOnMud(inst) {
  const step = Slip.onUpdate(inst.slip, inst.rodeStep && Boolean(inst.stepPlatform?.muddy), Hero.runPace(inst.heroInst), inst.k.dt())
  step && Hero.shift(inst.heroInst, step, 0)
}
//
// His step on still ground laid at `top` under him, and he moved by the
// same with it, not left for Kaplay to carry (Hero.setCarried): carried by
// the risen step's move and pushed out of it as well, he was drawn twice a
// ledge's rise up it and dropped back.
//
function stepUnder(inst, top) {
  const rise = top - inst.step.pos.y
  placeStep(inst.step, inst.step.pos.x, top)
  Hero.shift(inst.heroInst, 0, rise)
}
//
// What he rides (a strider, the lurker's head, a woodlouse's ball, the pad
// plant's crown) moves on after his step is laid in a frame (rideGround):
// his step is laid again where it is now, so that Kaplay — after this
// frame's update, with his body's — carries him with it this same frame
// (laid where it had been a frame ago, he lagged a frame behind it and
// slid to and fro on its back as it rowed).
//
function keepOnRide(inst, char) {
  const p = inst.stepPlatform
  if (!inst.onMoving || !p?.moving || !inst.movingLines.includes(p)) return
  const span = p.span()
  span && stepOnSpan(inst, span, char.pos.x)
}
//
// His step laid along what he rides (its span), at its line's height
// under his X held within the span: standing on the very edge of it (his
// feet a px or two past its line's end — a strider's back) the step still
// goes on with it and he with it — never left on a step standing still
// over the water while it rows away from under him. Where he is set on
// whole px (not freePos) it rests him on
// one, as still ground does (restTop): a fraction of a px off, he was
// set into it and pushed out again frame by frame — he shivered on it.
//
function stepOnSpan(inst, span, x) {
  const y = Ground.walkOn(inst.stepPlatform, Math.max(span.x1, Math.min(span.x2, x)))
  if (y === null) return
  inst.step.width = Math.max(1, span.x2 - span.x1)
  placeStep(inst.step, span.x1, inst.heroInst.freePos ? y : restTop(inst, y))
}
//
// A platform's soil top as drawn where the hero could stand on it (null
// off its ends): what the slug lies on, what a stalk-eye keeps over; what
// the slug comes down on falling — a still platform's.
//
function soilTop(p, x) {
  return Ground.walkOn(p, x) === null ? null : Platform.surfaceAt(p, x)
}
function slugLanding(x, y1, y2) {
  const hit = Ground.walkUnder(x, y1, y2, true)
  return hit ? { support: hit.platform, y: Platform.surfaceAt(hit.platform, x) } : null
}
//
// The hero (sinking in the lake too) and the animals out in the cave as they
// brush the plants (cave-brushers.js). Not a grasshopper sitting on something: it goes with what sways under
// it, and pushing that by this pace it would keep it swaying for good.
//
function brushersOf(inst) {
  const dt = inst.k.dt()
  const out = inst.brushers
  const { BRUSH } = Brushers
  Brushers.begin(out, inst.drawView)
  const char = inst.heroInst?.character
  const at = heroPos(inst) ?? (inst.underLake && !heroHidden(inst) && char?.exists?.() ? char.pos : null)
  at && Brushers.add(out, inst.heroInst, BRUSH.hero, at.x, at.y, dt)
  Eco.forEachAbout(inst.eco, (animal, kind, x, y) => Brushers.add(out, animal, BRUSH[kind], x, y, dt))
  for (let i = 0; i < inst.hoppers.length && shows(inst, Layers.LAYER.HOPPERS); i++) Hopper.isAbout(inst.hoppers[i]) && Hopper.seatOf(inst.hoppers[i]) < 0 && Brushers.add(out, inst.hoppers[i], BRUSH.hopper, inst.hoppers[i].x, inst.hoppers[i].y, dt)
  for (let i = 0; i < inst.flies.length && shows(inst, Layers.LAYER.FLIES); i++) Fly.isFlying(inst.flies[i]) && Brushers.add(out, inst.flies[i], BRUSH.fly, inst.flies[i].x, inst.flies[i].y, dt)
  shows(inst, Layers.LAYER.RUNNERS) && Brushers.addRunners(out, inst.runners, dt)
  shows(inst, Layers.LAYER.SLUG) && Brushers.add(out, inst.slug, BRUSH.slug, inst.slug.head, inst.slug.y, dt)
  inst.lakeSeen && shows(inst, Layers.LAYER.FISH) && Brushers.addFish(out, inst.fish, dt)
  inst.lakeSeen && Brushers.addLake(out, shows(inst, Layers.LAYER.STRIDERS) ? inst.striders : null, shows(inst, Layers.LAYER.LURKER) ? inst.lurker : null, shows(inst, Layers.LAYER.TRUMPET) ? inst.trumpet : null, dt)
  shows(inst, Layers.LAYER.HAGGY) && Brushers.addClimber(out, inst.haggy, dt)
  return out.bodies
}
//
// The hero to the slug (that he comes at it, that he shoves it): his
// middle, his feet, his pace along the way he goes, whether he stands.
//
function slugHero(inst) {
  const char = inst.heroInst?.character
  if (inst.dead || !char?.exists?.()) return null
  return { x: char.pos.x, feet: char.pos.y + Layout.HERO_FEET_DY, vx: inst.heroWay * inst.heroPace, grounded: char.isGrounded() }
}
//
// The soil's sides stop him (see SIDE_HALF): a step into soil his leading
// edge was not in taken back.
//
function blockSides(inst, char) {
  const x = char.pos.x
  const prevX = inst.sideX ?? x
  inst.sideX = x
  if (x === prevX) return
  const feet = char.pos.y + Layout.HERO_FEET_DY
  const lead = Math.sign(x - prevX) * SIDE_HALF
  const close = inst.stepPlatform?.closeFeet
  const walking = inst.rodeStep || char.isGrounded()
  const from = walking && close && x >= close.x1 && x <= close.x2 ? STEEP_SIDE_FROM : SIDE_FROM
  if (!soilInBand(x + lead, feet, from) || soilInBand(prevX + lead, feet, from)) return
  moveBack(inst, char, prevX - x)
  inst.sideX = prevX
}
//
// Whether soil lies at x anywhere from `from` px over the feet up to
// SIDE_TO px (see SIDE_HALF).
//
function soilInBand(x, feet, from) {
  for (let up = from; up <= SIDE_TO; up += SIDE_STEP) {
    if (Surface.isSoil(x, feet - up) && !Platform.isFloatAt(x, feet - up)) return true
  }
  return false
}
//
// What he stood on is gone from under him on dry land (a woodlouse's ball
// opened, taken or knocked away; its layer hidden): the step is parked and
// he falls from where he is. Kaplay carries a rider along with his
// platform — parked under him, the step took him PARK_Y px up out of the
// cave, and he fell back out of the sky —, so it is made to let go of the
// step first (Hero.letGoOfPlatform).
//
function dropOffStep(inst) {
  Hero.letGoOfPlatform(inst.heroInst)
  placeStep(inst.step, 0, PARK_Y)
  inst.stepPlatform = null
  inst.rodeStep = false
}
//
// The step put at (x, y) now — its world box with it at once (as
// Hero.shift moves the hero): moved by its pos alone in an update, the
// collisions of that same frame still had it where it was (parked), and a
// hero coming down on it sank into it for a frame before he was put on it.
//
function placeStep(step, x, y) {
  if (step.pos.x === x && step.pos.y === y) return
  const t = step.transform
  if (t) {
    t.e += x - step.pos.x
    t.f += y - step.pos.y
    t.translateSelfV(NO_SHIFT)
  }
  step.pos = step.pos.set(x, y)
}
//
// The step's top under a still line at `y`: where the hero resting on it
// stands on a whole pixel. Kaplay rests him on it by his hitbox's feet
// edge (half a pixel off his middle) and the pixel snap rounds him: with
// the step's top half a pixel off, the two took turns on a 120 Hz screen
// and he shivered up and down. A moving line keeps its own height (he is
// not snapped on it).
//
function restTop(inst, y) {
  const feet = Hero.feetEdgeDy(inst.heroInst)
  return Math.round(y - feet) + feet
}
//
// Run after the hero's own move each frame (his own update), before he is
// drawn: out of the walls (keepOffWalls), and onto the step he stands on.
// The level moves him only by Hero.shift (never by writing pos.x / pos.y,
// nor by a plain moveBy): Kaplay counts a move only when pos is set whole,
// and collides him where his transform says, set before the updates —
// moved otherwise, he was collided where he had been and pushed again.
//
function afterHeroMove(inst, char) {
  keepOffWalls(inst, char)
  settleOnStep(inst, char)
}
//
// A hero over the step of a still line (its line under him, not rising,
// his hitbox at its full height: not tucked in a jump) whose own update
// has just moved him off its top — his hitbox grown back on landing lifts
// him by how much it had been tucked, though he had not yet come down
// that far — is set right on it before he is drawn (a few px over it for
// one frame, then dropped, he bobbed on landing); not for a gap of
// RIDE_EPS px or less, nor past RIDE_SLACK.
//
function settleOnStep(inst, char) {
  const p = inst.stepPlatform
  if (!p || p.moving || inst.dead || !char.has('body') || (char.vel?.y ?? 0) < 0 || Hero.isTucked(inst.heroInst) || Ground.walkOn(p, char.pos.x) === null) return
  const gap = inst.step.pos.y - (char.pos.y + Hero.feetEdgeDy(inst.heroInst))
  Math.abs(gap) > RIDE_EPS && Math.abs(gap) <= RIDE_SLACK && Hero.shift(inst.heroInst, 0, gap)
}
//
// Run after the hero's own move each frame (his own update, so he is
// never drawn in the rock): back out of a wall's broken face (the side
// walls', the depths' right wall's and the last hall's left one's: Platform.depthsWallX, denWallX — moveBack; the
// tongue's underside over the prong as drawn: Layout.prongWallX, read
// once — prongUnder; the face of the step down onto the tongue's shelf: Ground.dropFaceX) — only while he is in play (not dead, nor in the
// trumpet). His middle is his X, not his hitbox's (that shifts a few px as
// his sprite's frame changes size, and would nudge him off the wall as he
// stops).
//
function keepOffWalls(inst, char) {
  if (inst.dead || inst.inTrumpet || inst.drownSlide || !char.has('body')) return
  const box = char.worldArea().bbox()
  const half = box.width * HALF
  const mid = char.pos.x
  const top = box.pos.y
  const bottom = top + box.height
  inst.prongUnder ??= Layout.prongUnderOf(Surface.isSoil)
  const left = Math.max(Layout.wallFaceOver(-1, top, bottom) - WALL_TOUCH, Layout.prongWallX(mid, top, bottom, inst.prongUnder), Platform.denWallX(mid - half, top, bottom) - WALL_TOUCH) + half
  const face = Ground.dropFaceX(mid, bottom) + SIDE_HALF
  const right = Math.min(Layout.wallFaceOver(1, top, bottom), Platform.depthsWallX(mid + half, top, bottom)) + WALL_TOUCH - half
  let x = Math.max(left, face, Math.min(right, mid))
  const grounded = inst.rodeStep || char.isGrounded()
  const floor = grounded && inst.stepPlatform?.moving ? Ground.walkUnder(mid, bottom - UNDER_REACH, bottom + UNDER_REACH, true)?.platform : null
  floor && (x = offLedge(floor, offLedge(floor, x, half, bottom, -1), half, bottom, 1))
  x !== mid && moveBack(inst, char, x - mid)
}
//
// The hero moved `dx` back across (out of a wall, off a side he walked
// into): on a still floor he and his step go onto its line there too — his
// step up that line as he walked in taken back whole (left over it, he
// fell back down to it the next frame: he bobbed as he pressed on) — but
// not while he rises: a jump taken pressing against a side was
// put back down onto the floor frame after frame and came to nothing.
//
function moveBack(inst, char, dx) {
  const rising = (char.vel?.y ?? 0) < 0
  const p = !rising && (inst.rodeStep || char.isGrounded()) && !inst.stepPlatform?.moving ? inst.stepPlatform : null
  const to = p ? Ground.walkOn(p, char.pos.x + dx) : null
  if (to === null) {
    Hero.shift(inst.heroInst, dx, 0)
    return
  }
  const top = restTop(inst, to)
  placeStep(inst.step, inst.step.pos.x, top)
  Hero.shift(inst.heroInst, dx, top - (char.pos.y + Hero.feetEdgeDy(inst.heroInst)))
}
//
// X moved back from the rock of the floor `p` on one side (side -1: the
// left, 1: the right) of a hero standing on something that moves over it,
// till that floor's line under his toe there lies no more than TOE_RISE
// px over his feet (at `feet`; looked for TOE_TRIES px back at most).
//
function offLedge(p, x, half, feet, side) {
  for (let n = 0; n < TOE_TRIES; n++) {
    const toe = Ground.walkOn(p, x + side * half)
    if (toe === null || toe >= feet - TOE_RISE) return x
    x -= side
  }
  return x
}
//
// The hero has landed (his feet there): the stalk-eyes' roots under him
// feel it, and the stalk-eyes near (see STEP_THUMP).
//
function feelLanding(inst, x, y) {
  for (let i = 0; i < inst.stalkRoots.length; i++) StalkRoots.feel(inst.stalkRoots[i], x, y)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.stepNear(inst.stalkEyes[i], x, y, LAND_THUMP)
}
//
// The hero has stepped (his feet there): the stalk-eyes near feel it.
//
function feelStep(inst, x, y) {
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.stepNear(inst.stalkEyes[i], x, y, STEP_THUMP)
}
//
// The hero touching a stalk-eye (see HERO_TOUCH_R): it goes for him — not
// one he stands on. The pit's eye takes him just come back, or carried by
// the flies, all the same (heroToEye); touched or not, coming by it he is
// gone for (barsWay: its stalk spent after a woodlouse, he jumped over it)
// — but busy with other prey (holdsOther) it does not feel him at all: he
// goes by it while it strangles that, and it takes him again once it is
// free. The chamber's guarding one never lets him by: whatever it holds it
// drops for him (dropFor), as soon as he is within its reach (guardsFrom).
// The pit's in its throes (its roots all
// but gnawed through: Eco.isPitDying), when it lunges at nothing, its
// tossing stalk strikes him dead where he touches it — he ran by under it
// in those last seconds.
//
function feelTouch(inst) {
  for (let i = 0; i < inst.stalkEyes.length; i++) {
    const pit = Boolean(Layout.STALK_EYES[i].pit)
    const guard = Boolean(Layout.STALK_EYES[i].guard)
    const den = Boolean(Layout.STALK_EYES[i].den)
    const at = (pit || den) && holdsOther(inst.stalkEyes[i]) ? null : heroToEye(inst, Layout.STALK_EYES[i])
    const hit = Boolean(at) && StalkEye.touches(inst.stalkEyes[i], at.x, at.y, HERO_TOUCH_R)
    hit && StalkEye.touchedBy(inst.stalkEyes[i], COIL_HERO)
    hit && pit && !inst.dead && Eco.isPitDying(inst.eco) && killHero(inst)
    at && guard && (inst.guardDrop || guardsFrom(inst.stalkEyes[i], at)) && StalkEye.touchedBy(inst.stalkEyes[i], COIL_HERO)
    at && den && !inst.thrown && barsWay(inst.stalkEyes[i], at) && StalkEye.touchedBy(inst.stalkEyes[i], COIL_HERO)
    at && pit && !inst.thrown && Eco.pitGnawed(inst.eco) < 1 && barsWay(inst.stalkEyes[i], at) && StalkEye.touchedBy(inst.stalkEyes[i], COIL_HERO)
  }
}
//
// Whether a stalk-eye is busy with other prey than the hero (a newt, a
// woodlouse, a runner lunged at or held in its coil).
//
function holdsOther(eye) {
  const held = StalkEye.preyOf(eye)
  return Boolean(held) && held !== COIL_HERO
}
//
// The guarding stalk-eye busy with other prey (a woodlouse in its coil)
// and the hero within its reach: it drops that for him (its dropFor) — he
// never slips by it while it holds something else.
//
function guardsFrom(eye, at) {
  return holdsOther(eye) && Math.hypot(at.x - eye.x, at.y - eye.y) <= StalkEye.catchReach(eye)
}
//
// The hero within PIT_BAR_X px across of the living pit eye's foot (and
// within its catch of it in height), not gone for yet.
//
function barsWay(eye, at) {
  return StalkEye.preyOf(eye) !== COIL_HERO && Math.abs(at.x - eye.x) <= PIT_BAR_X && Math.abs(at.y - eye.y) <= StalkEye.catchReach(eye)
}
//
// The hero as the pit's stalk-eye knows him: about at all (not dead, not
// gone), whether just come back (a comeback lies PIT_EYE_CLEAR px off it)
// or carried by the flies.
//
function heroAtPit(inst) {
  return shows(inst, Layers.LAYER.STALK_EYE) ? heroPos(inst) : null
}
//
// The hero as a stalk-eye on its spot may touch and take him: the pit's
// one always (heroAtPit); the chamber's guarding one in his safe moment
// after coming back too — blinking, he ran by it untouched (a death
// anywhere in the chamber was a way past it) — but not carried by the
// flies (theirs to drop on it: overGuard); any other as every creature
// meets him (heroFor).
//
function heroToEye(inst, spot) {
  if (spot.pit) return heroAtPit(inst)
  return spot.guard && !FlyLift.isOn(inst.lift) ? heroAtPit(inst) : heroFor(inst, Layers.LAYER.STALK_EYE)
}
//
// A woodlouse going by within a stalk-eye's reach puts it on guard; one
// touching it (walking or its ball rolling by; not the one it is going
// for already) it goes for, every time. A newt out on its floor touching
// it, it goes for too (NEWT_TOUCH_R).
//
function feelLice(inst) {
  for (let i = 0; i < inst.stalkEyes.length; i++) {
    const eye = inst.stalkEyes[i]
    const guard = Layout.STALK_EYES[i].guard ?? 0
    const louse = Eco.louseNear(inst.eco, eye.x, eye.y, StalkEye.guardReach(eye))
    louse && louse.vx !== 0 && StalkEye.alarm(eye, louse.x, louse.y)
    const box = StalkEye.touchBox(eye, TOUCH_BODY_MAX)
    const rushing = guard ? Eco.louseRushing(inst.eco, eye, StalkEye.touches, LOUSE_TOUCH_R, -guard, SWAT_PACE, box) : null
    rushing && swat(eye, rushing, guard)
    const toucher = Eco.louseTouching(inst.eco, eye, StalkEye.touches, LOUSE_TOUCH_R, StalkEye.preyOf(eye), box)
    toucher && toucher !== rushing && StalkEye.touchedBy(eye, toucher)
    const newt = Eco.newtTouching(inst.eco, eye, StalkEye.touches, NEWT_TOUCH_R, StalkEye.preyOf(eye), box)
    newt && (guard && StalkEye.preyOf(eye) ? turnBack(inst, eye, newt) : StalkEye.touchedBy(eye, newt))
  }
}
//
// A woodlouse rushing by a stalk-eye that guards a way knocked away over
// to the side it keeps (see SWAT_PACE); it twitches with it.
//
function swat(eye, louse, side) {
  StalkEye.touched(eye)
  Woodlouse.fling(louse, eye.x, side)
}
//
// A newt brushing by a stalk-eye that guards a way, busy with other prey:
// it runs back the way it keeps to (Newt barSide — it never goes by the
// eye: sent off to the eye's side from the other, it stood against it,
// held there till the eye caught it, again and again).
//
function turnBack(inst, eye, newt) {
  StalkEye.touched(eye)
  Newt.scare(newt, eye.x, inst.eco, StalkEye.catchReach(eye), newt.x - newt.barSide * Newt.LENGTH)
}
//
// A runner going by on a top within a stalk-eye's reach puts it on guard
// at once, as a woodlouse does (it lunges before the runner is past) —
// not a gentle one: only its prey's own moving rouses that one; one
// touching it (RUNNER_TOUCH_R), it goes for.
//
function feelRunners(inst) {
  for (let i = 0; i < inst.stalkEyes.length; i++) {
    const eye = inst.stalkEyes[i]
    const runner = eye.gentle ? null : runnerNear(inst, eye.x, eye.y, StalkEye.guardReach(eye))
    runner && runner.speed > 0 && StalkEye.alarm(eye, runner.pos.x, runner.pos.y)
    runner && StalkEye.touches(eye, runner.pos.x, runner.pos.y, RUNNER_TOUCH_R) && StalkEye.touchedBy(eye, runner)
  }
}
//
// The level's bakes settled (see BAKE_INPUTS_HOLD): what was worked out
// anew kept for the next visit (while what it was worked out from is
// still in memory) and written; then their inputs let go, and what was
// read from the store and not taken.
//
function settleBakes() {
  const scope = Layout.BAKE_SCOPE
  CaveBakes.keepWorld(scope)
  Front.releasePicture()
  Scene.releaseBakeInputs()
  BakeCache.release(scope)
  BakeCache.save(scope)
}
//
// The platform a creature's spot names.
//
function floorOf(spot) {
  return Layout.PLATFORMS.find(p => p.id === spot.on)
}
function addSolid(k, x, y, w, h) {
  return k.add([
    k.rect(w, h),
    k.pos(x, y),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    CFG.game.platformName
  ])
}
//
// Draw passes: the back wall (its own parallax layer, see
// cave-backdrop.js), the fireflies, the fish, the terrain (the lake's bowl in it) with the
// lake's algae and the lantern, the see-through water,
// the fish's splashes and the striders on it, the newts and the standing
// plants again over them, the mushroom's fireflies, the low plants in
// front of the hero, the stones in front of him, the walkers' ground
// (the layers panel's red line) and the screen frame.
//
function addDrawLayers(inst) {
  const k = inst.k
  k.add([k.z(Z_WORLD), { draw: () => drawWorld(inst) }])
  k.add([k.z(Z_FIREFLIES), { draw: () => drawFireflies(inst) }])
  k.add([k.z(Z_HAGGY), { draw: () => drawHaggy(inst) }])
  k.add([k.z(Z_BLOOD), { draw: () => Eco.onDrawBlood(inst.eco, inst.drawView) }])
  k.add([k.z(Z_HAGGY_BACK), { draw: () => drawHaggyBehind(inst) }])
  k.add([k.z(Z_TERRAIN), { draw: () => drawTerrain(inst) }])
  k.add([k.z(Z_SLUG), { draw: () => shows(inst, Layers.LAYER.SLUG) && drawStirring(inst, HaloThings.NAME.SLUG, inst.slug, Slug.onDraw) }])
  k.add([k.z(Z_RUNNERS), { draw: () => drawRunners(inst) }])
  k.add([k.z(Z_HOPPERS), { draw: () => drawHoppers(inst, HOPPER_PASS.GROUND) }])
  k.add([k.z(Z_FLOWERS + Z_ON_FLOWER), { draw: () => drawHoppers(inst, HOPPER_PASS.FLOWERS) }])
  k.add([k.z(Z_FRONT_PLANTS + Z_ON_FLOWER), { draw: () => drawHoppers(inst, HOPPER_PASS.FRONT) }])
  k.add([k.z(Z_ECO + Z_FLIES_OVER_ECO), { draw: () => drawFlies(inst, Fly.OVER.NONE) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => drawFlies(inst, Fly.OVER.HERO) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => inst.dead || WetHero.onDraw(inst.wetHero) }])
  k.add([k.z(Z_FRONT_FLIES), { draw: () => drawFlies(inst, Fly.OVER.FRONT) }])
  k.add([k.z(Z_FISH), { draw: () => drawFish(inst) }])
  k.add([k.z(Z_LURKER), { draw: () => drawPads(inst) }])
  k.add([k.z(Z_LURKER), { draw: () => drawTrumpet(inst) }])
  k.add([k.z(Z_TRUMPET_SHINE), { draw: () => inst.lakeSeen && shows(inst, Layers.LAYER.TRUMPET) && drawStirring(inst, HaloThings.NAME.TRUMPET, inst.trumpet, Trumpet.onDrawShine) }])
  k.add([k.z(Z_LURKER), { draw: () => drawRosette(inst) }])
  k.add([k.z(Z_LURKER), { draw: () => drawLurker(inst, false) }])
  k.add([k.z(Z_LURKER_PLANTS), { draw: () => lurkerLayer(inst) === Z_LURKER_PLANTS && drawLurker(inst, true) }])
  k.add([k.z(Z_LURKER_OUT), { draw: () => lurkerLayer(inst) === Z_LURKER_OUT && drawLurker(inst, true) }])
  k.add([k.z(Z_LURKER_TOP), { draw: () => lurkerLayer(inst) === Z_LURKER_TOP && drawLurker(inst, true) }])
  k.add([k.z(Z_CRUMBLE), { draw: () => inst.lakeSeen && Crumble.onDraw(inst.crumble) }])
  k.add([k.z(Z_SUNK_STRIDERS), { draw: () => inst.lakeSeen && drawStriders(inst, true) }])
  k.add([k.z(Z_WATER), { draw: () => inst.lakeSeen && CaveLake.onDraw(inst.lake, inst.drawView) }])
  inst.drawSlideFn = () => drawSlide(inst)
  k.add([k.z(Z_WADING_HERO), { draw: inst.drawSlideFn }])
  k.add([k.z(Z_SUNK_HERO), { draw: () => drawSunkSlide(inst) }])
  k.add([k.z(Z_SUNK_HERO), { draw: () => (inst.underLake || inst.drownFor !== null) && !inst.dead && Hero.drawFaint(inst.heroInst, SUNK_HERO_SHOW) }])
  k.add([k.z(Z_POOL_BED), { draw: () => Pool.onDrawBed(inst.pool, inst.drawView) }])
  k.add([k.z(Z_POOL), { draw: () => Pool.onDraw(inst.pool, inst.drawView) }])
  k.add([k.z(Z_POOL), { draw: () => PoolFumes.onDraw(inst.poolFumes, inst.drawView) }])
  k.add([k.z(Z_UPPER_BED), { draw: () => UpperLake.onDrawBed(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_UPPER_CHANNELS), { draw: () => UpperLake.onDrawChannels(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_UPPER_CHANNELS), { draw: () => Seeps.onDraw(inst.seeps, inst.drawView) }])
  k.add([k.z(Z_WATER), { draw: () => UpperLake.onDraw(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_LAKE_SURFACE), { draw: () => drawLakeSurface(inst) }])
  k.add([k.z(Z_ECO), { draw: () => Eco.onDraw(inst.eco, inst.drawView) }])
  k.add([k.z(Z_FLOWER_ROOTS), { draw: () => shows(inst, Layers.LAYER.DRY_FLOWERS) && DryFlowers.onDrawRoots(inst.dryFlowers, inst.drawView) }])
  k.add([k.z(Z_FLOWERS), { draw: () => shows(inst, Layers.LAYER.DRY_FLOWERS) && DryFlowers.onDraw(inst.dryFlowers, inst.drawView) }])
  k.add([k.z(Z_GLOW_SHROOM), { draw: () => inst.glowShrooms.forEach(shroom => GlowShroom.onDraw(shroom, inst.drawView)) }])
  k.add([k.z(Z_GLOW), { draw: () => inst.glowShrooms.forEach(shroom => GlowShroom.onDrawGlow(shroom, inst.drawView)) }])
  k.add([k.z(Z_GLOW), { draw: () => UpperLake.onDrawGlow(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_GLOW), { draw: () => Drip.onDrawGlow(inst.drip, inst.drawView) }])
  k.add([k.z(Z_GLOW), { draw: () => Drip.onDrawGlow(inst.seepDrip, inst.drawView) }])
  k.add([k.z(Z_GLOW), { draw: () => drawPoolDripGlow(inst) }])
  k.add([k.z(Z_GLOW), { draw: () => Pool.onDrawGlow(inst.pool) }])
  k.add([k.z(Z_STAKES), { draw: () => Stakes.onDraw(inst.stakes) }])
  k.add([k.z(Z_POOL_BED), { draw: () => Den.onDrawBeds(inst.den, inst.drawView) }])
  k.add([k.z(Z_DEN_ROOT), { draw: () => Den.onDrawRoot(inst.den, inst.drawView) }])
  k.add([k.z(Z_FLOWER_ROOTS), { draw: () => Den.onDrawRootSoil(inst.den, inst.drawView) }])
  k.add([k.z(Z_DEN_HOLE), { draw: () => Den.onDrawHole(inst.den, inst.drawView) }])
  k.add([k.z(Z_DEN_TORN), { draw: () => Den.onDrawTorn(inst.den, false) }])
  k.add([k.z(Z_DEN_LIES), { draw: () => Den.onDrawTorn(inst.den, true) }])
  k.add([k.z(Z_SUNK_STRIDERS), { draw: () => shows(inst, Layers.LAYER.STRIDERS) && Den.onDrawStriders(inst.den, inst.drawView, true) }])
  k.add([k.z(Z_WATER), { draw: () => Den.onDrawLake(inst.den, inst.drawView) }])
  k.add([k.z(Z_LAKE_SURFACE), { draw: () => shows(inst, Layers.LAYER.STRIDERS) && Den.onDrawStriders(inst.den, inst.drawView, false) }])
  k.add([k.z(Z_POOL), { draw: () => Den.onDrawMud(inst.den, inst.drawView) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => Den.onDrawSteam(inst.den, inst.drawView) }])
  k.add([k.z(Z_POOL_BED), { draw: () => GlowPool.onDrawBed(inst.glowPool, inst.drawView) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => Stink.onDraw(inst.stink, inst.drawView) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => PoolFumes.onDrawSteam(inst.poolFumes, inst.drawView) }])
  k.add([k.z(Z_POOL), { draw: () => GlowPool.onDraw(inst.glowPool, inst.drawView) }])
  k.add([k.z(Z_LICE_STAKES), { draw: () => Eco.onDrawAmongStakes(inst.eco, inst.drawView) }])
  k.add([k.z(Z_NEWTS), { draw: () => Eco.onDrawNewts(inst.eco, inst.drawView, false) }])
  k.add([k.z(Z_NEWTS_BURROW), { draw: () => Eco.onDrawNewts(inst.eco, inst.drawView, true) }])
  const rockPlants = () => Front.onDraw(inst.front, inst.drawView, Front.FRONT_PART.ROCK_PLANTS)
  k.add([k.z(Z_ROCK_PLANTS), { draw: () => shows(inst, Layers.LAYER.ROCK_PLANTS) && Hero.drawPlantsOver(inst.heroInst, rockPlants, () => Front.reaches(inst.front, heroRoom(inst), Front.FRONT_PART.ROCK_PLANTS)) }])
  k.add([k.z(Z_HELD), { draw: () => Eco.onDrawCoiled(inst.eco, inst.drawView) }])
  k.add([k.z(Z_HELD), { draw: () => drawCoiledRunners(inst) }])
  k.add([k.z(Z_HELD), { draw: () => Eco.onDrawBiter(inst.eco, inst.drawView) }])
  k.add([k.z(Z_BITTEN_HERO), { draw: () => drawBittenByNewt(inst) }])
  k.add([k.z(Z_BITTEN_HERO), { draw: () => drawCoiledHero(inst) }])
  k.add([k.z(Z_LIGHTS), { draw: () => drawLights(inst) }])
  k.add([k.z(Z_PLANTS_BEHIND), { draw: () => Front.onDrawBehind(inst.front, inst.drawView, shows(inst, Layers.LAYER.ROCK_PLANTS)) }])
  const frontPlants = () => Front.onDraw(inst.front, inst.drawView, Front.FRONT_PART.PLANTS)
  k.add([k.z(Z_FRONT_PLANTS), { draw: () => Hero.drawPlantsOver(inst.heroInst, frontPlants, () => Front.reaches(inst.front, heroRoom(inst), Front.FRONT_PART.PLANTS)) }])
  const stones = () => Front.onDraw(inst.front, inst.drawView, Front.FRONT_PART.STONES)
  const over = { all: () => drawOverHero(inst), greens: () => drawGreensOverHero(inst), stones: () => drawStonesOverHero(inst) }
  const heroShape = () => Hero.drawShape(inst.heroInst)
  k.add([k.z(Z_STONES), { draw: stones }])
  k.add([k.z(Z_STONES_OVER_HERO), { draw: () => drawBeforeHero(inst, over, heroShape) }])
  k.add([k.z(Z_RAY), { draw: () => Eco.onDrawRay(inst.eco, inst.drawView) }])
  k.add([k.z(Z_LAYERS), { draw: () => Layers.onDraw(inst.layers) }])
  k.add([k.z(Z_FRAME), { draw: () => View.onDrawFrame(inst.view) }])
}
function drawWorld(inst) {
  const view = inst.drawView
  shows(inst, Layers.LAYER.BACKDROP) && Backdrop.onDraw(inst.backdrop, view, inst.terrain.solid)
}
//
// What of the ground stands before the hero, seen only over him: the moss
// at his feet, then the big stones (with the moss at their feet on them) and the
// sedge before those.
//
function drawOverHero(inst) {
  drawMossOverHero(inst)
  drawStonesOverHero(inst)
  drawSedgeOverHero(inst)
}
function drawMossOverHero(inst) {
  const pos = inst.heroInst.character?.pos
  pos && Terrain.onDrawMoss(inst.terrain, pos.x, pos.y + Layout.HERO_FEET_DY - MOSS_UP, MOSS_REACH)
}
function drawStonesOverHero(inst) {
  Front.onDraw(inst.front, heroRoom(inst), Front.FRONT_PART.STONES_OVER)
}
function drawSedgeOverHero(inst) {
  shows(inst, Layers.LAYER.ALGAE) && Front.onDrawBeforeStones(inst.front, heroRoom(inst))
}
function drawGreensOverHero(inst) {
  drawMossOverHero(inst)
  drawSedgeOverHero(inst)
}
//
// All that in his shape; sitting, he is in front of the moss and the sedge,
// still behind the stones.
//
function drawBeforeHero(inst, over, heroShape) {
  const pos = inst.heroInst.character?.pos
  if (!pos) return
  const seated = Hero.seatedShare(inst.heroInst)
  const room = heroRoom(inst)
  const isStony = Front.reaches(inst.front, room, Front.FRONT_PART.STONES_OVER)
  const isGreen = seated < 1 && (Terrain.hasMoss(inst.terrain, pos.x, pos.y + Layout.HERO_FEET_DY - MOSS_UP, MOSS_REACH) || Front.sedgeReaches(inst.front, room))
  if (seated === 0) {
    ;(isStony || isGreen) && inst.k.drawMasked(over.all, heroShape)
    return
  }
  if (isGreen) {
    inst.k.drawMasked(over.greens, heroShape)
    Hero.drawSeated(inst.heroInst)
  }
  isStony && inst.k.drawMasked(over.stones, heroShape)
}
//
// The room the hero takes, whatever he does (HERO_ROOM).
//
function heroRoom(inst) {
  const { room } = inst
  const pos = inst.heroInst.character?.pos ?? room.at
  room.left = pos.x - HERO_ROOM
  room.right = pos.x + HERO_ROOM
  room.top = pos.y - HERO_ROOM
  room.bottom = pos.y + HERO_ROOM
  return room
}
function drawTerrain(inst) {
  const view = inst.drawView
  Terrain.onDraw(inst.terrain, view)
  shows(inst, Layers.LAYER.ALGAE) && Front.onDraw(inst.front, view, Front.FRONT_PART.BED_PLANTS)
  inst.lakeSeen && CaveLake.onDrawSand(inst.lake, inst.drawView)
  inst.lakeSeen && shows(inst, Layers.LAYER.ALGAE) && CaveLake.onDrawAlgae(inst.lake)
  shows(inst, Layers.LAYER.MUSHROOM) && Lantern.onDraw(inst.lantern, view)
  Drip.onDraw(inst.drip, inst.drawView)
  Drip.onDraw(inst.seepDrip, inst.drawView)
  inst.poolDrip && shows(inst, Layers.LAYER.STALK_EYE) && Drip.onDraw(inst.poolDrip, inst.drawView)
  shows(inst, Layers.LAYER.STALK_EYE) && Drip.onDraw(inst.mudRootDrip, inst.drawView)
  shows(inst, Layers.LAYER.STALK_EYE) && Drip.onDraw(inst.rockDrip, inst.drawView)
}
//
// What the layers panel (cave-layers.js) may hide: each drawn only while
// shown.
//
function shows(inst, layer) {
  return Layers.shows(inst.layers, layer)
}
function drawHaggy(inst) {
  shows(inst, Layers.LAYER.HAGGY) && Haggy.onDraw(inst.haggy, inst.haggyHeld)
}
function drawHaggyBehind(inst) {
  shows(inst, Layers.LAYER.HAGGY) && Haggy.onDrawBehind(inst.haggy)
}
function drawPads(inst) {
  inst.lakeSeen && shows(inst, Layers.LAYER.PADS) && Pads.onDraw(inst.pads, inst.drawView)
}
function drawTrumpet(inst) {
  inst.lakeSeen && shows(inst, Layers.LAYER.TRUMPET) && drawStirring(inst, HaloThings.NAME.TRUMPET, inst.trumpet, Trumpet.onDraw, inst.trumpetDraw)
}
//
// An animal in its layer, stirring if it is the one that winks (halo.js).
//
function drawStirring(inst, name, body, draw, more) {
  const stirs = HaloThings.beginStir(inst.haloThings, name, body)
  draw(body, inst.drawView, more)
  stirs && inst.k.popTransform()
}
function drawRosette(inst) {
  inst.lakeSeen && shows(inst, Layers.LAYER.LURKER) && Lurker.onDrawRosette(inst.lurker, inst.drawView)
}
//
// The additive glow over the world: the cave's fireflies going in and out
// of the mushroom, and its own.
//
function drawLights(inst) {
  const view = inst.drawView
  shows(inst, Layers.LAYER.MUSHROOM) && Lantern.onDrawGlow(inst.lantern, view)
  shows(inst, Layers.LAYER.FIREFLIES) && Fireflies.onDrawNest(inst.fireflies, view)
  shows(inst, Layers.LAYER.SWARM) && Swarm.onDraw(inst.swarm)
}
//
// The runners: afraid of the hero, of the climber or the newt out in the
// cave nearest each (they eat runners: nearHunter) and of the grasshopper
// nearest it (shown, about: nearHopper), now and then leaping for a
// firefly (shown both, see NO_PREY).
//
function updateRunners(inst) {
  sendVisitor(inst)
  callRunnerIn(inst)
  const hero = heroPos(inst)
  const food = inst.runnerFood
  food.prey.length = 0
  shows(inst, Layers.LAYER.FIREFLIES) && Fireflies.forEachLit(inst.fireflies, f => food.prey.push(f))
  const leaps = shows(inst, Layers.LAYER.RUNNERS) ? food : null
  for (let i = 0; i < inst.runners.length; i++) {
    const runner = inst.runners[i]
    const step = stepOf(inst, runner, isFarOff(inst.drawView, runner.pos), i)
    if (step === null) continue
    Runner.onUpdate(runner, step, hero, leaps, nearHunter(inst, runner.pos), nearHopper(inst, runner.pos), inst.drawView)
    Runner.stepped(runner) && runnerStep(inst, runner)
  }
  updateHaggy(inst, food)
}
//
// What hunts runners nearest a point: the climber's nearest part (written
// to inst.beastAt) or a newt out of its burrow, if one is nearer.
//
function nearHunter(inst, at) {
  let near = Haggy.nearestTo(inst.haggy, at, inst.beastAt)
  let best = Math.hypot(near.x - at.x, near.y - at.y)
  for (let i = 0; i < inst.eco.newts.length && shows(inst, Layers.LAYER.BLIND_NEWT); i++) {
    const newt = inst.eco.newts[i]
    const d = newt.live && newt.den < 0 ? Math.hypot(newt.x - at.x, newt.y - at.y) : Infinity
    if (d >= best) continue
    best = d
    near = newt
  }
  return near
}
//
// The grasshopper a runner at a point fears (written to inst.hopperAt): the nearest within
// Runner.HOPPER_FEAR_R of those shown, about and alive; null with none.
//
function nearHopper(inst, at) {
  if (!shows(inst, Layers.LAYER.HOPPERS)) return null
  let near = null
  let best = Runner.HOPPER_FEAR_R
  for (let i = 0; i < inst.hoppers.length; i++) {
    const hopper = inst.hoppers[i]
    if (Math.abs(hopper.x - at.x) >= best || Math.abs(hopper.y - at.y) >= best || !isLiveHopper(hopper)) continue
    const d = Math.hypot(hopper.x - at.x, hopper.y - at.y)
    if (d >= best) continue
    best = d
    near = hopper
  }
  if (!near) return null
  inst.hopperAt.x = near.x
  inst.hopperAt.y = near.y
  return inst.hopperAt
}
//
// A runner's foot has come down: the newts' rustle, RUNNER_STEP_SOFT as
// loud (its feet are light) — no oftener than RUNNER_STEP_GAP s a runner,
// and only while its layer is shown.
//
function runnerStep(inst, runner) {
  const now = inst.k.time()
  if (!shows(inst, Layers.LAYER.RUNNERS) || now - runner.heardAt < RUNNER_STEP_GAP) return
  runner.heardAt = now
  CaveSound.playRustle(inst.caveSound, CaveSound.nearOf(heroFocus(inst), runner.pos.x, runner.pos.y, NEWT_STEP_HEAR) * RUNNER_STEP_SOFT, runner.pos.x)
}
//
// The climber: blind, it finds its prey by touching it or by the tremor
// of its running (the bodies it may touch are told to it here, in one
// list kept from frame to frame: the hero — not while he is safe after a
// respawn; he shakes the rock once he has run a few steps, and as he
// lands — the runners (now and then one of them dares run right up to
// it), the burrows' woodlice and newts (cave-eco.js) and the grasshoppers
// near it (HOPPER_FELT px: on the soil or on the wing); its free hands
// snatch the fireflies they touch, the ones the runners leap for. The
// stalk-eyes' stalks are poles to it (ctx.poles, one a stalk-eye, made
// once: its stalk as it is drawn; held only while the stalk-eye is shown
// and has no prey): going by one, a hand takes hold of it — and that
// stalk-eye watches the climber the while (sightOf).
//
function updateHaggy(inst, food) {
  const ctx = inst.haggyCtx
  View.worldRect(inst.view, ctx.view)
  const step = stepOf(inst, inst.haggy, isFarOff(ctx.view, inst.haggy.body, HAGGY_PAD), HAGGY_TURN)
  if (step === null) return
  const eats = shows(inst, Layers.LAYER.HAGGY)
  ctx.prey = eats ? food.prey : NO_PREY
  ctx.onEat = food.onEat
  const hero = Beast.onUpdate(inst.den.beast, step, denBeastNow(inst))
  HaggyPrey.setBeing(ctx.beings, 0, hero, BEING_HERO_R, inst.heroPrey)
  const runners = eats && shows(inst, Layers.LAYER.RUNNERS)
  for (let i = 0; i < inst.runners.length; i++) HaggyPrey.setBeing(ctx.beings, i + 1, runners && Runner.isAbout(inst.runners[i]) ? inst.runners[i].pos : null, HaggyPrey.RUNNER_R, inst.runnerPrey[i])
  const others = Eco.beings(inst.eco)
  for (let i = 0; i < others.length; i++) HaggyPrey.setBeing(ctx.beings, inst.runners.length + 1 + i, eats ? others[i].at : null, others[i].r, others[i].prey)
  const hoppers = eats && shows(inst, Layers.LAYER.HOPPERS)
  const first = inst.runners.length + 1 + others.length
  for (let i = 0; i < inst.hoppers.length; i++) HaggyPrey.setBeing(ctx.beings, first + i, hoppers && feltHopper(inst, inst.hoppers[i]) ? inst.hoppers[i] : null, HaggyPrey.HOPPER_R, inst.hopperPrey[i])
  ctx.poles.length || inst.stalkEyes.forEach(eye => ctx.poles.push({ pts: eye.reach, live: false, who: eye }))
  for (let i = 0; i < ctx.poles.length; i++) ctx.poles[i].live = shows(inst, Layers.LAYER.STALK_EYE) && !inst.stalkEyes[i].hidden && !Beast.isThrown(inst.den.beast, inst.stalkEyes[i]) && !StalkEye.preyOf(inst.stalkEyes[i])
  HaggyPrey.onUpdateDare(inst.haggyDare, step, inst.haggy, inst.runners)
  Haggy.onUpdate(inst.haggy, ctx, step)
}
//
// Whether a grasshopper is told to the climber: about and alive (a dead
// one is no prey of its: let go, it would lie back where it died), within
// HOPPER_FELT px of its head.
//
function feltHopper(inst, hopper) {
  return isLiveHopper(hopper) && Math.hypot(hopper.x - inst.haggy.body.x, hopper.y - inst.haggy.body.y) <= HOPPER_FELT
}
//
// A hand of the climber has caught something: a runner is gone from its
// run while the climber holds it (it turns up again a while after it is
// eaten, onHaggyBite, or is back at once let go, onHaggyDrop), a grasshopper from the cave (it
// turns up at its home, out of sight); the hero is the climber's — out
// of the world, his eyes shut, drawn in its hand till it bites (he comes
// back behind where it took him: respawnBehind — not if he is gone
// already: false, a hand took him a step before in the same frame, its
// steps several a frame on a slow device); a woodlouse or a newt is out
// of the burrows' world.
//
function onHaggySeize(inst, prey) {
  if (prey.kind === Eco.KIND) return Eco.seize(prey)
  if (prey.kind === HaggyPrey.KIND_RUNNER) return Runner.hold(prey.runner, Runner.backSpot(prey.runner), () => heroPos(inst))
  if (prey.kind === HaggyPrey.KIND_HOPPER) return Hopper.snatch(prey.hopper)
  if (inst.dead || !inst.heroInst.character) return false
  takeHero(inst, false)
  respawnBehind(inst)
}
//
// A hand of the climber has taken a hold: a soft pat, heard only near —
// and felt through the floor by what lives on it.
//
function onHaggyGrip(inst, x, y) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.HAGGY) && CaveSound.playGrip(inst.caveSound, CaveSound.nearOf(focus, x, y, HaggyPrey.GRIP_HEAR), x)
  Eco.beastGripped(inst.eco, x, y)
}
//
// Its claws have touched water: a drop's sound, and the last hall's waters ring there.
//
function onHaggyWet(inst, x, y) {
  if (!shows(inst, Layers.LAYER.HAGGY)) return
  CaveSound.playSeenDrop(inst.caveSound, heroFocus(inst), x, y)
  const pool = mudPoolAt(inst, x, y)
  pool && Pool.disturb(pool, x, WET_CLAWS_WAVE)
}
//
// A hungry newt has bitten the hero (its jaws closed at x, y, it coming at
// him from fromX): a small wet bite right by him; he is out of the world,
// dented where it bit him from the side it came at him (see HERO_BITTEN;
// its jaws, snapped into him, may lie past his middle), then breaks into
// his fireflies and comes back behind where it bit him (respawnBehind).
//
function onNewtBiteHero(inst, y, fromX) {
  const char = inst.heroInst?.character
  if (inst.dead || !char?.exists?.()) return
  CaveSound.playBite(inst.caveSound, FIGHT_LOUD)
  const side = fromX < char.pos.x ? -1 : 1
  takeHero(inst, false)
  respawnBehind(inst)
  BittenHero.start(inst.bittenHero, inst.deathX, inst.deathY, y - inst.deathY, side)
  inst.respawnAt = inst.k.time() + HERO_BITTEN + RESPAWN_DELAY
}
//
// The hero a newt has bitten, dented deeper and deeper; at the end of it
// he breaks into his fireflies there (burstHero). True while he is so
// (nothing else of his death goes on meanwhile).
//
function updateBitten(inst) {
  if (!BittenHero.isOn(inst.bittenHero)) return false
  const end = BittenHero.onUpdate(inst.bittenHero, inst.k.dt())
  if (!end) return true
  Eco.forgetBiter(inst.eco)
  burstHero(inst, end.x, end.y)
  return true
}
function drawBittenByNewt(inst) {
  const spot = BittenHero.spot(inst.bittenHero)
  const hero = inst.heroInst
  spot && hero && BittenHero.onDraw(inst.bittenHero, `${hero.spritePrefix}_closed`, Mud.lookOf(inst.mud, spot.y))
}
//
// A newt's jaws on what it eats, heard as far as a splash: one wet squelch at
// every bite and chew, nothing dry in it. On what is
// all `shell` (a woodlouse, a runner) it is heard as the climber eating a
// runner is: that crackle alone, at every chew too.
//
function onNewtCrunch(inst, x, y, strength, shell = false) {
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR)
  if (shell) return CaveSound.playCrunch(inst.caveSound, near * NEWT_SHELL_LOUD, strength, HaggyPrey.crunchTime(strength), false, x)
  CaveSound.playMunch(inst.caveSound, near * (strength >= 1 ? 1 : NEWT_CHEW_LOUD), x)
}
//
// A falling woodlouse has hit the ground: the same quiet rustle, louder
// the harder it hit.
//
function onLouseThud(inst, x, y, speed) {
  const loud = LOUSE_THUD_SOFT + (1 - LOUSE_THUD_SOFT) * Math.min(1, speed / LOUSE_THUD_FAST)
  CaveSound.playRustle(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, NEWT_STEP_HEAR) * loud, x)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.thump(inst.stalkEyes[i], x, y, LOUSE_THUMP * loud)
}
//
// A newt facing another off hisses (or opens its mouth to bite the hero:
// the same hiss), heard as far as its steps.
//
function onNewtHiss(inst, x, y) {
  CaveSound.playHiss(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, NEWT_STEP_HEAR), x)
}
//
// A newt's foot has come down: a deep quiet step (deeper than a runner's
// rustle), louder the faster it goes; the stalk-eyes near are on guard.
//
function onNewtStep(inst, x, y, speed) {
  CaveSound.playNewtStep(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, NEWT_STEP_HEAR), speed, x)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.alarm(inst.stalkEyes[i], x, y)
}
//
// A newt has bitten another: a small wet bite, heard as far as the
// climber's jaws but FIGHT_LOUD as loud.
//
function onNewtFight(inst, x, y) {
  if (!shows(inst, Layers.LAYER.BLIND_NEWT)) return
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * HAGGY_BITE_LOUD * FIGHT_LOUD
  CaveSound.playBite(inst.caveSound, near, x)
}
//
// The climber's jaws at work on what it holds: on a runner or a
// grasshopper a crunch — its shell's crackle alone (with the squashed body
// under every chew the two sounded together like slate breaking) —, the
// whole slow bite long, or a short one for a chew; on the hero the bite
// into his flesh; on a woodlouse the swamp sound (a slice of it, never
// alike, for a chew), on a newt meat bitten into and torn off, or
// mashed for a chew (SOFT_CHEW as loud).
//
function onHaggyJaws(inst, prey, strength, x, y) {
  if (!shows(inst, Layers.LAYER.HAGGY)) return
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * HAGGY_BITE_LOUD
  if (prey.kind === PREY_HERO) return CaveSound.playBite(inst.caveSound, near, x)
  if (prey.kind === Eco.KIND && prey.louse) return CaveSound.playSwamp(inst.caveSound, near * (strength < 1 ? SOFT_CHEW : 1), strength < 1, x)
  if (prey.kind === Eco.KIND) return CaveSound.playFlesh(inst.caveSound, near * (strength < 1 ? SOFT_CHEW : 1), strength < 1, x)
  CaveSound.playCrunch(inst.caveSound, near, strength, HaggyPrey.crunchTime(strength), false, x)
}
//
// The climber's jaws have closed: it has bitten what it holds through
// (a newt bleeds); false once nothing is left: the hero breaks into white fireflies at
// the first bite and comes back soon after; a runner or a grasshopper
// lasts the meal out — a grasshopper's time away starts anew with every
// bite; a runner, held since it was caught, starts its time away at the
// last bite, once its last piece is swallowed (Haggy.SWALLOW_TIME): its
// time from the catch, it turned up running between two bites (3.75 s
// apart) or before the first.
//
function onHaggyBite(inst, prey, x, y) {
  if (prey.kind === Eco.KIND) {
    Eco.bitten(inst.eco, prey, x, y)
    return true
  }
  const insect = prey.kind === HaggyPrey.KIND_RUNNER || prey.kind === HaggyPrey.KIND_HOPPER
  insect && Eco.bittenInsect(inst.eco, x, y)
  if (prey.kind === HaggyPrey.KIND_RUNNER) {
    Haggy.bitesLeft(inst.haggy) > 0 || Runner.free(prey.runner, Haggy.SWALLOW_TIME)
    return true
  }
  if (prey.kind === HaggyPrey.KIND_HOPPER) {
    Hopper.snatch(prey.hopper)
    return true
  }
  burstEatenHero(inst, x, y)
  return false
}
//
// The climber could not bring its prey to its mouth and let it go: a
// woodlouse or a newt falls from its hand back into the burrows' world
// and runs; a runner is back on its run there and bolts; a grasshopper
// is back in the air there and flies off; the hero breaks
// into his fireflies there and comes back as after a bite.
//
function onHaggyDrop(inst, prey, x, y) {
  if (prey.kind === Eco.KIND) return Eco.drop(inst.eco, prey, x, y)
  if (prey.kind === HaggyPrey.KIND_RUNNER) return Runner.release(prey.runner, { x, y })
  if (prey.kind === HaggyPrey.KIND_HOPPER) return Hopper.release(prey.hopper, { x, y })
  prey.kind === PREY_HERO && burstEatenHero(inst, x, y)
}
function burstEatenHero(inst, x, y) {
  burstHero(inst, x, y)
  inst.deathX = x
  inst.deathY = y
  inst.respawnAt = inst.k.time() + EATEN_RESPAWN
}
//
// What the climber eats, drawn: a runner or a grasshopper along the hand, its head on
// toward the fingers' tips, kicking, as much of it as the bites have left
// (chew below 0) — or the piece the last bite took off, in the mouth,
// smaller the longer it is chewed (chew 0 … 1); the hero upright with
// his eyes shut, leaning with the hand, pressed in where its fingers
// (`claws`) lie on him.
//
function drawHaggyHeld(inst, prey, at, angle, bites, kick, chew, claws, jaws = null) {
  if (prey.kind === Eco.KIND) return Eco.drawHeld(inst.eco, prey, at, angle, bites, chew, jaws)
  if (prey.kind === HaggyPrey.KIND_RUNNER || prey.kind === HaggyPrey.KIND_HOPPER) return HaggyPrey.onDraw(prey, at, angle, bites, kick, chew)
  const sprite = inst.heroInst && `${inst.heroInst.spritePrefix}_closed`
  if (!sprite || !claws || !inst.dead || inst.respawnAt !== Infinity) return
  inst.heldHero ??= HeldHero.create(inst.k)
  HeldHero.onDraw(inst.heldHero, sprite, at, Math.cos(angle / DEG) * HELD_HERO_LEAN, claws)
}
//
// The lurker by the left bank: it hunts the hero on the bank (or under the
// lake's water near it; not while he is safe after a respawn), the
// runners and the grasshoppers about.
//
function updateLurker(inst, dt) {
  const ctx = inst.lurkerCtx
  const char = inst.heroInst?.character
  ctx.hero = heroFor(inst, Layers.LAYER.LURKER)
  ctx.sinking = inst.underLake && !inst.dead && !heroHidden(inst) && char?.exists?.() && shows(inst, Layers.LAYER.LURKER) ? char.pos : null
  Lurker.bear(inst.lurker, ridesLurker(inst))
  Pads.bear(inst.pads, ridesPads(inst))
  Pads.onUpdate(inst.pads, dt)
  Lurker.onUpdate(inst.lurker, ctx, dt)
}
//
// Whether the lurker may take a runner: both shown, the runner about.
//
function lurkerMayTake(inst, runner) {
  return shows(inst, Layers.LAYER.LURKER) && shows(inst, Layers.LAYER.RUNNERS) && Runner.isAbout(runner)
}
//
// Whether the lurker may take a grasshopper: both shown, it is there to be
// caught — not one sitting on the hero.
//
function lurkerMayTakeHopper(inst, hopper) {
  return Hopper.isSettled(hopper) && shows(inst, Layers.LAYER.LURKER) && shows(inst, Layers.LAYER.HOPPERS) && HopperSeats.kindOf(inst.hopperSeats, Hopper.seatOf(hopper)) !== HopperSeats.KIND.HERO
}
//
// The lurker caught something (its jaws snap shut): an insect is gone (as
// long as it is chewed and a while after: onLurkerSwallow; the snap heard
// as far as a fish's splash); the hero
// is eaten — its jaws snapping shut on him right by his ears, he is gone
// at once, a lake death (he comes back by the lantern once it has
// swallowed him). Whether it took it: an insect no longer about (caught by
// something else meanwhile, hidden by the layers panel) is a miss.
//
function onLurkerSeize(inst, prey) {
  if (prey.runner) {
    if (!lurkerMayTake(inst, prey.runner)) return false
    snapLurker(inst, prey.runner.pos)
    Runner.hold(prey.runner, Runner.backSpot(prey.runner), () => heroPos(inst))
    return true
  }
  if (prey.hopper) {
    if (!lurkerMayTakeHopper(inst, prey.hopper)) return false
    snapLurker(inst, prey.hopper)
    Hopper.hold(prey.hopper)
    return true
  }
  CaveSound.playSnap(inst.caveSound, 1)
  takeHero(inst, true)
  return true
}
function snapLurker(inst, at) {
  CaveSound.playSnap(inst.caveSound, CaveSound.nearOf(heroFocus(inst), at.x, at.y, SPLASH_HEAR), at.x)
}
//
// Something has the hero in its grip (the lurker's jaws, the climber's
// hand): he is out of the world at once — what holds him draws him, his
// eyes shut — and comes back only once it is done with him (respawnAt is
// set then); `lake`: back on the lake's bank, else where he last stood
// safe.
//
function takeHero(inst, lake) {
  const hero = inst.heroInst
  const char = hero.character
  dropLift(inst)
  inst.guardDrop = false
  leaveLake(inst)
  inst.dead = true
  inst.deathX = char.pos.x
  inst.deathY = char.pos.y
  inst.lakeDeath = lake
  inst.respawnAt = Infinity
  hero.controllable = false
  char.exists() && inst.k.destroy(char)
  hero.character = null
  releaseGamePhysicalKeys()
  inst.k.shake(DEATH_SHAKE)
}
//
// It has eaten what it caught: an insect's time away starts (it is back a
// while later: held from the catch, not timed from it — chewed 14 s, it
// turned up running while still in the jaws); the hero, all of him down its
// throat, comes back soon after.
//
function onLurkerSwallow(inst, prey, at) {
  if (prey.runner) return Runner.free(prey.runner)
  if (prey.hopper) return Hopper.snatch(prey.hopper)
  inst.deathX = at.x
  inst.deathY = at.y
  inst.respawnAt = inst.k.time() + EATEN_RESPAWN
}
//
// The lurker swallowing him is heard: he slides into its throat as its jaws
// catch him, then each gulp, the last one deeper.
//
function onLurkerGulp(inst, at, event) {
  if (GULP_EVENTS.includes(event)) CaveSound.playGulp(inst.caveSound, event === Swallow.EVENT.IN, at.x, CaveSound.nearOf(heroFocus(inst), at.x, at.y, SPLASH_HEAR))
}
//
// Whether the hero stands on the lurker's jaws (on the step laid along
// their top).
//
function ridesLurker(inst) {
  const char = inst.heroInst?.character
  return Boolean(char?.exists?.()) && inst.stepPlatform === Lurker.topLine(inst.lurker) && char.curPlatform?.() === inst.step
}
//
// Whether the hero stands on the pad plant's leaves.
//
function ridesPads(inst) {
  const char = inst.heroInst?.character
  return Boolean(char?.exists?.()) && inst.stepPlatform === Pads.crownLine(inst.pads) && char.curPlatform?.() === inst.step
}
//
// Which of the striders the hero stands on (on the step laid along its
// back), or null.
//
function ridesStrider(inst, striders = inst.allStriders) {
  const char = inst.heroInst?.character
  if (!char?.exists?.() || char.curPlatform?.() !== inst.step) return null
  return striders.find(strider => inst.stepPlatform === Strider.line(strider)) ?? null
}
//
// The lurker: all of it behind the soil and under the water's paint
// (its head too while that is under the water); once its head is out, its
// head and what of its neck is out of the water again in front of
// everything on the bank (it never goes behind the bank, its plants or its
// stones; the water's line stays over its neck) — but behind the bank's
// plants while it pounces on an insect among them (as the insect is), and
// under the hero standing on its head.
//
function lurkerLayer(inst) {
  if (!Lurker.isOut(inst.lurker)) return Z_LURKER
  if (Lurker.amongPlants(inst.lurker)) return Z_LURKER_PLANTS
  return ridesLurker(inst) ? Z_LURKER_OUT : Z_LURKER_TOP
}
function drawLurker(inst, over) {
  inst.lakeSeen && shows(inst, Layers.LAYER.LURKER) && Lurker.onDraw(inst.lurker, inst.drawView, (prey, at, angle, size) => drawLurkerHeld(inst, prey, at, angle, size), over)
}
//
// What is stuck in the lurker's jaws: a grasshopper kicks the weaker the less
// is left of it.
//
function drawLurkerHeld(inst, prey, at, angle, size) {
  if (prey.runner) return Runner.drawHeld(prey.runner, at, angle, size)
  if (prey.hopper) return Hopper.drawHeld(prey.hopper, at, angle, size, 0, size)
  drawEatenHero(inst, at, angle, null, size)
}
//
// The hero stuck in the lurker's jaws (or the climber's hand): his calm
// closed-eyes picture on his dangling legs, turned with what holds him,
// pressed to `wide` of his width.
//
function drawEatenHero(inst, at, angle, bite = null, wide = 1) {
  const k = inst.k
  const hero = inst.heroInst
  const sprite = hero && `${hero.spritePrefix}_closed`
  if (!sprite || !k.getSprite(sprite)) return
  k.pushTransform()
  k.pushTranslate(k.vec2(at.x, at.y))
  k.pushRotate(angle)
  k.pushScale(k.vec2(wide, 1))
  if (bite === null) Hero.drawStandingHero(k, BittenHero.legsOf(inst.bittenHero), { x: 0, y: 0, sprite, groundY: null })
  else BittenHero.drawDented(inst.bittenHero, sprite, bite, PINCH + PINCH_PULSE * (HALF + HALF * Math.sin(inst.k.time() * PINCH_HZ * TAU)), 0, null, true)
  k.popTransform()
}
//
// The flytrap snapped at a fish under the water (it had darted off as it
// wound up): the snap is heard through the water, dull and faint
// (CaveSound.playSnapUnder), not as its bite on a runner.
//
function onLungeSnap(inst, at) {
  shows(inst, Layers.LAYER.LURKER) && CaveSound.playSnapUnder(inst.caveSound, CaveSound.nearOf(heroFocus(inst), at.x, at.y, SPLASH_HEAR), at.x)
}
//
// Its head broke the surface (bursting out, or dragging the hero under):
// a slosh, and everything in the water and on it near there startles.
//
function onLurkerSplash(inst, x) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.LURKER) && CaveSound.playSlosh(inst.caveSound, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR), x)
  CaveLake.disturb(inst.lake, x, LURKER_WAVE)
  inst.striders.forEach(strider => Strider.startle(strider, x))
  inst.fish.forEach(fish => Fish.startle(fish, x))
}
//
// Now and then a runner runs out onto the lake's left bank.
//
function sendVisitor(inst) {
  const hero = heroPos(inst)
  const onBank = Boolean(hero) && hero.x < Layout.BANK_TIP_X && hero.y < Layout.LAKE_SURFACE_Y
  inst.visitIn -= inst.k.dt() * (onBank ? 1 : VISIT_AWAY_RATE)
  if (inst.visitIn > 0) return
  inst.visitIn = VISIT_EVERY + Math.random() * VISIT_EVERY_RANGE
  const x = Layout.BANK_TIP_X - VISIT_IN - Math.random() * VISIT_IN_RANGE
  const spot = { x, y: Ground.topAt(Layout.lakeFloor(), x) }
  const about = hallRunners(inst)
  if (about.some(runner => Runner.sendTo(runner, spot))) return
  const view = View.worldRect(inst.view)
  const away = about.find(runner => !inView(runner.pos, view))
  away && Runner.comeFrom(away, Runner.entrySpot(), spot)
}
//
// At the way in, before the hero has crossed the lake: a runner runs in
// once none has been there for a while.
//
function callRunnerIn(inst) {
  const hero = heroPos(inst)
  const view = View.worldRect(inst.view)
  const about = hallRunners(inst)
  const atWayIn = Boolean(hero) && !inst.crossedLake && isWayIn(hero)
  if (!atWayIn || about.some(runner => isWayIn(runner.pos) && inView(runner.pos, view))) {
    inst.unseenFor = 0
    return
  }
  inst.unseenFor += inst.k.dt()
  if (inst.unseenFor < inst.callAfter) return
  inst.unseenFor = 0
  inst.callAfter = CALL_AFTER + Math.random() * CALL_AFTER_RANGE
  inst.callSpots ??= wayInSpots()
  const spot = callSpot(inst.callSpots, hero, view)
  if (!spot) return
  const away = about.filter(runner => !inView(runner.pos, view))
  away.length ? Runner.comeFrom(away[Math.floor(Math.random() * away.length)], entryOver(view), spot) : about.some(runner => isWithin(runner.pos, spot, CALL_REACH) && Runner.sendTo(runner, spot))
}
//
// The runners about that live in the lake hall (those under the lake are
// never sent up there).
//
function hallRunners(inst) {
  return inst.runners.filter(runner => Runner.isAbout(runner) && Runner.isOfHall(runner))
}
//
// A count set by the layers panel for a kind the level keeps itself: the
// runners (setRunnerCount), the grasshoppers or the flies — the last ones
// taken away, or new ones made (newHopper, newFly).
//
function setKindCount(inst, key, n) {
  if (key === Layers.LAYER.RUNNERS) return setRunnerCount(inst, n)
  if (key === Layers.LAYER.FIREFLIES) return Fireflies.setCount(inst.fireflies, n)
  const hoppers = key === Layers.LAYER.HOPPERS
  const list = hoppers ? inst.hoppers : inst.flies
  list.length = Math.min(list.length, n)
  while (list.length < n) list.push(hoppers ? newHopper(inst, list.length) : newFly(inst, list.length))
  hoppers && layHopperPrey(inst)
}
//
// The grasshoppers as the climber's prey, a record each (kept for those
// that stay); the climber's list of bodies laid anew.
//
function layHopperPrey(inst) {
  const prey = inst.hopperPrey
  prey.length = Math.min(prey.length, inst.hoppers.length)
  while (prey.length < inst.hoppers.length) prey.push(HaggyPrey.createHopper(inst.hoppers[prey.length]))
  inst.haggyCtx.beings.length = 0
}
//
// The runners' count set by the layers panel: some taken away or new ones
// made, each tier's share of them kept (Runner.nextTier; the
// last one of the fullest tier goes); the climber's list of
// bodies laid anew.
//
function setRunnerCount(inst, n) {
  const runners = inst.runners
  while (runners.length > n) {
    const tier = Runner.fullestTier(runners)
    const at = runners.findLastIndex(runner => runner.tier === tier)
    runners.splice(at, 1)
    inst.runnerPrey.splice(at, 1)
  }
  while (runners.length < n) {
    const runner = Runner.spawn(inst.k, Runner.nextTier(runners))
    runners.push(runner)
    inst.runnerPrey.push(HaggyPrey.create(runner))
  }
  inst.haggyCtx.beings.length = 0
}
//
// Where a called runner turns up: on the way in's left wall, just over the
// view's top (out of sight, a moment's run from it).
//
function entryOver(view) {
  const at = Runner.entrySpot()
  return { x: at.x, y: Math.max(at.y, Math.min(view.top - CALL_HIDE, CALL_SHAFT_LOW)) }
}
function isWithin(p, q, r) {
  return Math.hypot(p.x - q.x, p.y - q.y) <= r
}
function isWayIn(p) {
  return p.x < CALL_ZONE_X && p.y > CALL_ZONE_TOP && p.y < Layout.LAKE_SURFACE_Y
}
//
// The runs' points at the way in a called runner may run to (found once).
//
function wayInSpots() {
  const spots = []
  for (const run of Surface.crawlRuns()) {
    for (let i = 0; i < run.pts.length; i += CALL_SPOT_EVERY) isWayIn(run.pts[i]) && spots.push(run.pts[i])
  }
  return spots
}
//
// A spot for a called runner: one of the way in's, in view and
// CALL_NEAR..CALL_FAR px from the hero, picked at random (null: none).
//
function callSpot(spots, hero, view) {
  const fit = spots.filter(p => inView(p, view) && isWithin(p, hero, CALL_FAR) && !isWithin(p, hero, CALL_NEAR))
  return fit.length ? fit[Math.floor(Math.random() * fit.length)] : null
}
function inView(p, view) {
  return p.x >= view.left && p.x <= view.right && p.y >= view.top && p.y <= view.bottom
}
//
// A drop from the lurker's mouth falling into the water: a soft plop,
// quieter than a fish's (LURKER_DRIP of its splash).
//
function onLurkerDrip(inst, x) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.LURKER) && CaveSound.playFishSplash(inst.caveSound, LURKER_DRIP, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR), x)
  CaveLake.disturb(inst.lake, x, LURKER_DRIP)
}
//
// The trumpeter caught a leaping fish: it is gone (to swim back in later),
// with a soft gulp of water.
//
function onTrumpetCatch(inst, fish) {
  Fish.eat(fish)
  onFishSplash(inst, inst.trumpet.x, TRUMPET_GULP, Layers.LAYER.TRUMPET)
}
//
// The hero dropped into the trumpeter's open funnel: controls off, no
// gravity, his own picture hidden (it draws him in its funnel, his lower
// half in it); he goes where it holds him.
//
function grabByTrumpet(inst, char) {
  const hero = inst.heroInst
  const fall = char.vel.y
  hero.controlsDisabled = true
  hero.isSubmerging = true
  char.gravityScale = 0
  char.vel.x = 0
  char.vel.y = 0
  inst.inTrumpet = true
  leaveLake(inst)
  Hero.setPanic(inst.heroInst, false)
  releaseGamePhysicalKeys()
  Trumpet.grab(inst.trumpet, char.pos.x, char.pos.y, fall)
  holdInTrumpet(inst)
  onFishSplash(inst, inst.trumpet.x, TRUMPET_GULP, Layers.LAYER.TRUMPET)
}
//
// The trumpeter sees the hero coming down (falling through the air, not
// thrown off it, or through the lake's water): over it, it comes for him.
//
function watchHero(inst) {
  const char = inst.heroInst?.character
  const shown = shows(inst, Layers.LAYER.TRUMPET)
  const falling = !inst.dead && !inst.inTrumpet && !inst.thrown && !FlyLift.isOn(inst.lift) && Boolean(char?.exists?.()) && !char.isGrounded() && char.vel.y > 0
  if (falling) Trumpet.watch(inst.trumpet, char.pos.x, char.pos.y + Layout.HERO_FEET_DY, shown, char.vel.y)
  else Trumpet.watch(inst.trumpet, 0, 0, false)
  braceHero(inst)
}
//
// About to drop into its funnel (BRACE_SEC s before it) he shuts his eyes and hangs
// upright, as it will have him; missed after all, or spat out again, he opens them.
//
function braceHero(inst) {
  const isBraced = inst.inTrumpet || (inst.drownFor === null && !inst.underLake && Trumpet.fallsInAfter(inst.trumpet) < BRACE_SEC)
  if (isBraced === inst.isBraced) return
  inst.isBraced = isBraced
  Hero.setEyesClosed(inst.heroInst, isBraced)
  Hero.setUpright(inst.heroInst, isBraced || inst.drownFor !== null)
}
function holdInTrumpet(inst) {
  const at = Trumpet.heldPoint(inst.trumpet)
  inst.heroInst.drownSinkX = at.x
  inst.heroInst.drownSinkY = at.y
}
//
// Spat out (with a slosh): his own picture back, thrown in an arc onto
// the right bank, no control till he lands there.
//
function spitHero(inst, at) {
  const hero = inst.heroInst
  const char = hero?.character
  if (!char?.exists?.()) return
  shows(inst, Layers.LAYER.TRUMPET) && CaveSound.playSlosh(inst.caveSound, SPIT_LOUD)
  inst.inTrumpet = false
  inst.thrown = true
  hero.isSubmerging = false
  hero.drownSinkX = null
  hero.drownSinkY = null
  hero.direction = 1
  char.hidden = false
  char.moveTo(at.x, at.y)
  char.gravityScale = 1
  const v = throwTo(at, Layout.BANK_TIP_X2 + SPIT_LAND_DX, SPIT_ARC)
  char.vel.x = v.x
  char.vel.y = v.y
  inst.prevBottom = at.y + Layout.HERO_FEET_DY
  inst.lastFeet = null
  inst.sideX = null
}
//
// The throw from `at` that lands his feet on the ground at x, over an arc
// `arc` px high — with his middle at `y` there, if the floor is known (the highest
// ground about lay over the depths' ceiling: the pit's eye had him thrown up there).
//
function throwTo(at, x, arc, y = landingY(at, x)) {
  const g = CFG.game.gravity
  const apex = Math.min(at.y, y) - arc
  const up = Math.sqrt(2 * g * (at.y - apex))
  const time = up / g + Math.sqrt(2 * (y - apex) / g)
  return { x: (x - at.x) / time, y: -up }
}
function landingY(at, x) {
  const hit = Ground.walkUnder(x, at.y - LAND_SEARCH, at.y + LAND_SEARCH)
  return (hit ? hit.y : at.y) - Layout.HERO_FEET_DY
}
//
// Landed after a throw (spat out, flung off): his slide stopped, his
// controls back — not while he still rises (thrown off the ground he
// stood on: grounded in the throw's first frame, it stopped him there,
// at the very foot of the stalk-eye that threw him), nor while the
// flies' throw onto the guarding stalk-eye pins him (guardPinUntil).
//
function settleThrow(inst, char) {
  if (!char.isGrounded() || char.vel.y < 0) return
  char.vel.x = 0
  if (inst.guardDrop && inst.k.time() < inst.guardPinUntil) return
  inst.guardDrop = false
  inst.heroInst.controlsDisabled = false
  inst.thrown = false
}
function drawRunners(inst) {
  if (!shows(inst, Layers.LAYER.RUNNERS)) return
  inst.runners.forEach(runner => runner.coiled || drawStirring(inst, HaloThings.NAME.RUNNER, runner, Runner.onDraw))
}
//
// The runners held in a stalk-eye's coil, drawn between its loops' far
// halves and their near ones.
//
function drawCoiledRunners(inst) {
  if (!shows(inst, Layers.LAYER.RUNNERS)) return
  const view = inst.drawView
  inst.runners.forEach(runner => runner.coiled && Runner.onDraw(runner, view))
}
//
// The lake's life (what is shown of it eats only what is shown, see
// NO_PREY): the fish hunt every lit firefly (the hall's or the swarm's), all of them going
// for the swarm while it hangs over the water, and flee the hero in the
// water; the striders fear everything
// near the lake that moves — the hero (on the bank, over the water or
// sinking in it), the runners, the swarm, a fish near the surface;
// bubbles rise from the bed (and out of the fish's mouths) now
// and then.
//
function updateLakeLife(inst, dt) {
  CaveLake.onUpdate(inst.lake, dt)
  const ctx = inst.fishCtx
  const char = inst.heroInst?.character
  const hero = !inst.dead && char?.exists?.() ? char.pos : null
  ctx.prey.length = 0
  ctx.swarmPrey.length = 0
  shows(inst, Layers.LAYER.FISH) && shows(inst, Layers.LAYER.FIREFLIES) && Fireflies.forEachLit(inst.fireflies, f => ctx.prey.push(f))
  Swarm.forEachFlying(inst.swarm, fly => ctx.swarmPrey.push(fly))
  ctx.swarmPrey.forEach(fly => ctx.prey.push(fly))
  ctx.swarm = Swarm.center(inst.swarm)
  const fish = shows(inst, Layers.LAYER.FISH)
  ctx.threats.length = 0
  inst.underLake && !heroHidden(inst) && hero && ctx.threats.push(hero)
  inst.fish.forEach(fish => Fish.onUpdate(fish, ctx, dt))
  inst.trumpetCtx.school = fish && shows(inst, Layers.LAYER.TRUMPET) ? inst.fish : NO_PREY
  Trumpet.onUpdate(inst.trumpet, inst.trumpetCtx, dt)
  Bubbles.onUpdate(inst.bubbles, Fish.swimmingMouths(inst.fish, inst.fishMouths), dt)
  Crumble.onUpdate(inst.crumble, inst.lakeSeen ? inst.drawView : null, dt)
  const fears = inst.striderFears
  fears.length = 0
  hero && fears.push(hero)
  shows(inst, Layers.LAYER.RUNNERS) && inst.runners.forEach(runner => Runner.isAbout(runner) && fears.push(runner.pos))
  const swarm = Swarm.center(inst.swarm)
  swarm && fears.push(swarm)
  inst.fish.forEach(fish => {
    const head = Fish.surfacePoint(fish)
    head && fears.push(head)
  })
  const lurker = Lurker.surfacePoint(inst.lurker)
  lurker && fears.push(lurker)
  const ridden = ridesStrider(inst, inst.striders)
  inst.striders.forEach(strider => Strider.bear(strider, strider === ridden ? inst.heroInst.direction || 1 : 0))
  StriderBridge.onUpdate(inst.bridge, ridden, dt)
  inst.striders.forEach(strider => Strider.onUpdate(strider, fears, inst.striders, dt))
  ridden && Strider.isSunk(ridden) && startDrowning(inst)
}
//
// The last hall's striders, afraid of the hero, the runners, the climber's nearest part and
// the woodlice about: they bear him, and go down under him, as the big lake's do.
//
function updateDenStriders(inst, dt) {
  const fears = inst.denFears
  const char = inst.heroInst?.character
  fears.length = 0
  !inst.dead && char?.exists?.() && fears.push(char.pos)
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && fears.push(inst.runners[i].pos)
  for (let i = 0; i < inst.eco.lice.length && shows(inst, Layers.LAYER.LOUSE); i++) inst.eco.lice[i].live && fears.push(inst.eco.lice[i])
  shows(inst, Layers.LAYER.HAGGY) && fears.push(Haggy.nearestTo(inst.haggy, inst.den.striders[1], inst.beastAt))
  const { striders } = inst.den
  const ridden = ridesStrider(inst, striders)
  for (let i = 0; i < striders.length; i++) {
    Strider.bear(striders[i], striders[i] === ridden ? inst.heroInst.direction || 1 : 0)
    Strider.onUpdate(striders[i], fears, striders, dt)
  }
  ridden && Strider.isSunk(ridden) && startDrowning(inst)
}
//
// A fish's leap reached one of the swarm's fireflies: it snaps at it
// SWARM_EATEN of the time (eating it when its snout touches it:
// onFishCatch), else the firefly dodges.
//
function onFishReach(inst, prey) {
  const eaten = Math.random() < SWARM_EATEN
  eaten || Swarm.dodge(inst.swarm, prey)
  return eaten
}
//
// A fish's snout touched a firefly: one of the swarm's is gone (the swarm
// thinner till the hero lands on the mushroom again: Swarm.eat), an
// ambient one eaten (it lights up again over the lake later).
//
function onFishCatch(inst, prey) {
  inst.swarm.flies.includes(prey) ? Swarm.eat(prey) : Fireflies.eat(inst.fireflies, prey, inst.lakeSky)
}
//
// A thick bubble burst on the muddy pool: a plip, lower the bigger it was.
//
function onMudPop(inst, x, r, pool) {
  for (let i = 0; i < inst.flies.length; i++) Fly.startle(inst.flies[i], x, pool.level, r)
  CaveSound.playBubble(inst.caveSound, r, CaveSound.nearOf(heroFocus(inst), x, pool.level, SPLASH_HEAR), x)
}
//
// A bubble popped on the surface: a plip, faded over SPLASH_HEAR px from
// the hero as a splash is.
//
function onBubblePop(inst, x, r) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.FISH) && CaveSound.playBubble(inst.caveSound, r, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR), x)
  CaveLake.disturb(inst.lake, x, r * BUBBLE_WAVE)
}
//
// A lump of soil (or a crumb of it) fell into the lake.
//
function onCrumbleSplash(inst, x, strength) {
  CaveSound.playFishSplash(inst.caveSound, strength, CaveSound.nearOf(heroFocus(inst), x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR), x)
  CaveLake.disturb(inst.lake, x, strength)
}
//
// The soil giving way over the lake: a rustle up there.
//
function onCrumbleBreak(inst, x, y) {
  CaveSound.playRustle(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * CRUMBLE_LOUD, x)
}
function onFishSplash(inst, x, strength, layer = Layers.LAYER.FISH) {
  const focus = heroFocus(inst)
  shows(inst, layer) && CaveSound.playFishSplash(inst.caveSound, strength, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR), x)
  CaveLake.disturb(inst.lake, x, strength)
}
//
// The fish far to near (deeper in z first), then the sand they spill.
//
function drawFish(inst) {
  if (!inst.lakeSeen || !shows(inst, Layers.LAYER.FISH)) return
  const view = inst.drawView
  inst.fish.sort((a, b) => Fish.depth(b) - Fish.depth(a))
  inst.fish.forEach(fish => Fish.onDraw(fish, view))
  inst.fish.forEach(fish => Fish.onDrawSand(fish))
}
//
// On the surface: first everything drawn as plain shapes — the fish's
// and the lurker's splashes, the bubbles rising from the bed, the
// striders' water marks — then the sprites: the pad plant's crown, the
// striders. Shapes and sprites are not mixed: every
// switch between them is one more batch for the GPU.
//
function drawLakeSurface(inst) {
  if (!inst.lakeSeen) return
  const view = inst.drawView
  const striders = shows(inst, Layers.LAYER.STRIDERS)
  shows(inst, Layers.LAYER.FISH) && inst.fish.forEach(fish => Fish.onDrawSplash(fish))
  Bubbles.onDraw(inst.bubbles, view)
  Crumble.onDrawSplash(inst.crumble)
  shows(inst, Layers.LAYER.LURKER) && Lurker.onDrawSplash(inst.lurker)
  striders && inst.striders.forEach(strider => Strider.onDrawWater(strider, view))
  shows(inst, Layers.LAYER.PADS) && Pads.onDrawCrown(inst.pads, view)
  drawStriders(inst, false)
}
//
// The striders on the water, or those down in it (`under`).
//
function drawStriders(inst, under) {
  shows(inst, Layers.LAYER.STRIDERS) && inst.striders.forEach(strider => Strider.isUnder(strider) === under && drawStirring(inst, HaloThings.NAME.STRIDERS, strider, Strider.onDraw))
}
function drawFireflies(inst) {
  const view = inst.drawView
  shows(inst, Layers.LAYER.FIREFLIES) && Fireflies.onDraw(inst.fireflies, view)
}
//
// Esc → menu; the level gone on scene leave or native engine teardown (one
// teardown is kept at a time: all of it goes in one); the hero's spot and
// its inhabitants' places kept as the page is hidden or closed too
// (keepLevel).
//
function bindLeave(inst) {
  const k = inst.k
  const keepAll = () => keepLevel(inst)
  const leave = () => leaveLevel(inst, keepAll)
  window.addEventListener(PAGE_HIDE, keepAll)
  registerNativeTeardown(leave)
  const back = bindBackToMenuKeys(k, () => goToMenuAfterAssets(k))
  k.onSceneLeave(() => {
    back.cancel()
    inst.dropHang?.()
    leave()
    unregisterNativeTeardown(leave)
    CanvasBackdrop.clearCanvasBackdrop(k)
  })
}
//
// The layers panel's hooks into the level (cave-layers.js create).
//
function layersCfg(inst) {
  return { k: inst.k, level: inst, onLines: () => setMovingLines(inst), onPlace: (spot, on) => placeHero(inst, spot, on), onCount: (key, n) => setKindCount(inst, key, n), onBack: numbers => Backdrop.retune(inst.backdrop, numbers), onBackLive: live => Backdrop.setLive(inst.backdrop, live), onSoil: numbers => Look.retuneSoil(inst.terrain, numbers) }
}
//
// A tap with three fingers (Layers.onToggleTap) opens the layers panel
// there and then, or closes it — the hero's lines laid as the layers now
// shown have them.
//
function toggleLayers(inst) {
  inst.layers = Layers.toggle(inst.layers, layersCfg(inst))
  setMovingLines(inst)
}
//
// The level gone (once): its ambience stopped, the layers panel taken
// off and its tap no more listened for, the hero's spot and every
// inhabitant's place kept —
// and its moving lines taken off the ground (cave-ground.js keeps them in
// its module: left there, they held the whole level in memory).
//
function leaveLevel(inst, keepAll) {
  if (inst.gone) return
  inst.gone = true
  CaveSound.stop(inst.caveSound)
  inst.stopLayersTap?.()
  Layers.destroy(inst.layers)
  window.removeEventListener(PAGE_HIDE, keepAll)
  keepLevel(inst)
  Ground.setMovingLines(NO_LINES)
}
//
// What the level starts from next time, kept as it is left or the page
// hidden: where the hero stands and every inhabitant's place.
//
function keepLevel(inst) {
  keepStanding(inst)
  keepInhabitants(inst)
}
//
// Where he stands right now on still, harmless ground, kept whatever
// SAFE_STEP: a window resize or a phone's turn starts the level anew, and
// from the spot last kept on the way he stood up to SAFE_STEP px back from
// where he had been (measured: 60 px back at every resize).
//
function keepStanding(inst) {
  const char = inst.heroInst?.character
  inst.dead || !char?.exists?.() || trackSafeSpot(inst, char, 0)
}
//
// Every inhabitant's place written to storage, to start from there next
// time (keptInhabitants).
//
function keepInhabitants(inst) {
  set(KEY_KEPT, {
    v: KEEP_VERSION,
    haggy: Haggy.keep(inst.haggy),
    runners: inst.runners.map(Runner.keep),
    striders: inst.striders.map(Strider.keep),
    denStriders: inst.den.striders.map(Strider.keep),
    fish: Fish.keepAll(inst.fish),
    fireflies: Fireflies.keep(inst.fireflies),
    eco: Eco.keep(inst.eco)
  })
}
//
// The inhabitants' places kept when the level was last left (null: none
// yet, or kept by another make of the level).
//
function keptInhabitants() {
  const kept = get(KEY_KEPT, null)
  return kept?.v === KEEP_VERSION ? kept : null
}
function keptPoint(p) {
  return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null
}
//
// Where the climber starts: where it was kept, if that lies on its bank;
// else at Beast.START.
//
function haggyStart(kept) {
  const at = keptPoint(kept)
  const pen = Beast.HOME
  return at && at.x >= pen.x1 && at.x <= pen.x2 && at.y >= pen.y1 && at.y <= pen.y2 ? at : Beast.START
}
//
// The lines the hero can stand on that move (the lurker's head, the pad
// plant's crown, the striders, the burrows' curled woodlice) — those the
// layers panel shows: one hidden from under him lets him drop
// (rideGround). Nothing on the lake bears him while he drowns.
//
function setMovingLines(inst) {
  const lines = []
  const drowns = inst.drownFor !== null
  !drowns && shows(inst, Layers.LAYER.LURKER) && lines.push(Lurker.topLine(inst.lurker))
  !drowns && shows(inst, Layers.LAYER.PADS) && lines.push(Pads.crownLine(inst.pads))
  !drowns && shows(inst, Layers.LAYER.STRIDERS) && lines.push(...inst.allStriders.map(Strider.line))
  shows(inst, Layers.LAYER.LOUSE) && lines.push(...Eco.standLines(inst.eco))
  inst.movingLines = lines
  Ground.setMovingLines(lines)
}
//
// The lantern mushroom on its platform (its crumbs and dust come to rest
// on that platform's soil).
//
function createLantern(k) {
  const p = Layout.PLATFORMS.find(q => q.id === Layout.LANTERN.on)
  return Lantern.create({ k, x: Layout.LANTERN.x, y: Lantern.footYOn(p, Layout.LANTERN.x), groundAt: x => Platform.surfaceAt(p, x) })
}
