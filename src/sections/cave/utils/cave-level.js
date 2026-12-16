import { CFG } from '../../../cfg.js'
import * as DreamBubble from '../../../components/dream-bubble.js'
import * as Hero from '../../../components/hero.js'
import * as LevelIndicator from '../../../components/lesson-indicator.js'
import { EYE_ART, hasPicture, loadPictures } from '../../../utils/eye-hud.js'
import * as Sound from '../../../utils/sound.js'
import * as CanvasBackdrop from '../../../utils/canvas-backdrop.js'
import * as TouchControls from '../../../utils/touch-controls.js'
import { set, get } from '../../../utils/progress.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as CaveBakes from './cave-bakes.js'
import { initTouchInput } from '../../../utils/touch-input.js'
import { goToMenuAfterAssets } from '../../../utils/lesson-assets.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { registerNativeTeardown } from '../../../utils/engine-switch.js'
import { bindBackToMenuKeys, releaseGamePhysicalKeys, getRGB, isAnyKeyDown } from '../../../utils/helper.js'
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
import * as Dark from '../components/cave-dark.js'
import * as GlowPool from '../components/cave-glow-pool.js'
import * as Stink from '../components/cave-stink.js'
import * as GlowShroom from '../components/cave-glow-shroom.js'
import * as PitRoots from '../components/cave-pit-roots.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as StalkRoots from '../components/cave-stalk-roots.js'
import * as ThornShooter from '../components/cave-thorn-shooter.js'
import * as Stakes from '../components/cave-stakes.js'
import * as Stone from '../components/cave-stone.js'
import * as Hopper from '../components/cave-hopper.js'
import * as Fly from '../components/cave-fly.js'
import * as Mud from '../components/cave-mud.js'
import * as FlyLift from './cave-fly-lift.js'
import * as JumperParts from './cave-jumper-parts.js'
import * as Runner from '../components/cave-runner.js'
import * as Swarm from '../components/cave-swarm.js'
import * as Strider from '../components/cave-strider.js'
import * as StriderBridge from '../components/cave-strider-bridge.js'
import * as Bubbles from '../components/cave-bubbles.js'
import * as Fish from '../components/cave-fish.js'
import * as Giant from '../components/cave-giant.js'
import * as Lurker from '../components/cave-lurker.js'
import * as Haggy from '../components/cave-haggy.js'
import * as HaggyPrey from './cave-haggy-prey.js'
import * as HeldHero from '../components/cave-held-hero.js'
import * as Pads from '../components/cave-pads.js'
import * as Trumpet from '../components/cave-trumpet.js'
import * as Atlas from './cave-atlas.js'
import * as EyeRootsArt from './cave-eye-roots-art.js'
import * as Scene from './cave-scene.js'
import * as LakeBed from './cave-lake-bed.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
import * as Track from './cave-track.js'
import * as Terrain from './cave-terrain.js'
import * as Backdrop from './cave-backdrop.js'
import * as Front from './cave-front.js'
import * as CaveLake from './cave-lake.js'
import * as Ground from './cave-ground.js'
import * as Glow from './cave-glow.js'
import * as CaveSound from './cave-sound.js'
import * as Eco from './cave-eco.js'
import * as Newt from '../components/cave-newt.js'
import * as Woodlouse from '../components/cave-woodlouse.js'
import * as Aphid from '../components/cave-aphid.js'
import * as View from './cave-view.js'
import * as Layers from './cave-layers.js'
//
// Cave lesson 0 — the hero drops in from the forest down the tunnel the
// forest eye-flower's roots tore through the ceiling, onto the lake's left
// bank, a dry mushroom left of him (bounced on, crumbs and dust fall off
// it and its fireflies fly out of its holes, shy of the hero). A deep
// lake fills the hall, its giant living its own life under the water;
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
const KEY_SHOOTERS_DRY = 'cave.shootersDry'  // The thorn shooters have shot each other and withered
const KEY_GUARD_BLIND = 'cave.guardBlind'    // The slug has blinded the guarding stalk-eye: the way past it is open
const KEY_PIT_STONE = 'cave.pitStoneAt'      // Where the depths' stone was left (world X; renamed when its spot moved left of the pit)
const KEY_PIT_DRY = 'cave.pitDry'            // The woodlice in the pit have gnawed its stalk-eye's roots through
const KEY_DARK_LITE = 'cave.darkLite'        // This device could not hold its frame rate under the full dark: no shadows of bodies from then on
//
// The dark without shadows of bodies (Dark.setLite) for a device that
// cannot hold 60 fps under the full one (a tablet fell to 40 fps where the
// glowing aphids gather): the frames are counted over LITE_WINDOW s at
// a time — none in the first LITE_SETTLE s of the level, none longer than
// LITE_LONG_DT s (a stall, the page hidden) — and LITE_WINDOWS of them in
// a row under LITE_FPS turn it on, kept for the device (KEY_DARK_LITE).
// The layers panel's shadows box sets it by hand (setShadows): kept for
// the device too, and not watched for again this visit.
//
const LITE_WINDOW = 3
const LITE_WINDOWS = 2
const LITE_FPS = 57
const LITE_SETTLE = 5
const LITE_LONG_DT = 0.25
//
// A respawn keeps PIT_EYE_CLEAR px off the living stalk-eye over the
// depths' pit.
//
const PIT_EYE_CLEAR = 240
//
// The flies (cave-fly.js) fear everything that comes near them: the
// hero within FLY_FEAR.hero px, a newt, a woodlouse or a runner about
// within its own, the climber, a grasshopper, a strider, the slug — and
// one another, close by (they scatter).
//
const FLY_FEAR = { hero: 240, newt: 120, louse: 75, runner: 100, beast: 230, hopper: 90, strider: 80, slug: 100, fly: 34 }
//
// Grasshoppers added past one at each spot (the layers panel) are put up
// to this many px either way off it.
//
const JUMPER_SPREAD = 60
//
// The flies' spots (Layout.FLY_COUNT of them, more round again: the layers
// panel): laid out once per page from FLY_SEED, points right over the
// muddy pool (Layout.FLY_HOME: they swarm there, within their zone,
// Layout.FLY_ZONE), FLY_CLEAR px clear of the soil (so none in a burrow's narrow way)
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
// FLY_HOLD they drop him. His body for the soil they keep him out of:
// FLY_BODY (px either side of his middle, up to his head, down to his
// feet). Set down on the ground they stay on him (`riders`) till he jumps
// (rising faster than JUMP_SHAKE px/s: they start off him in fright) or
// his mud lures them less than FLY_HOLD (they leave him); muddy, they may
// come back for him again as they came before. Clean (or nearly), he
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
const FLY_BODY = { half: 11, up: 28, down: Layout.HERO_FEET_DY - 1 }
const JUMP_SHAKE = 60
const FEET_AT = [-1, 0, 1]
const Z_HERO_FLIES = CFG.visual.zIndex.player + 0.15
const FLY_CLEAR = 40
const FLY_APART = 45
const FLY_TRIES = 6000
//
// The grasshoppers' spots past Layout.HOPPERS (Layout.HOPPER_COUNT in
// all, more round again: the layers panel): points of the soil's tops
// (crawl runs facing up more than HOPPER_UP) under Layout.JUMPER_TOP,
// picked once per page from HOPPER_SEED (HOPPER_TRIES looks at the most)
// — open air HOPPER_ROOM px over them HOPPER_ROOM px clear (no burrow's
// narrow way), not in the lake or the pool, none nearer another than
// HOPPER_APART px.
//
const HOPPER_SEED = 6161
const HOPPER_UP = 0.7
const HOPPER_ROOM = 30
const HOPPER_APART = 220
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
const PERCH_STEP = 14
const PERCH_CAP = [-0.15, 0, 0.15]
const STONE_LEAP = 40
//
// Pushing the depths' stone the hero trudges: his pace (speed and gait,
// Hero.setPace) eases to PUSH_PACE of his own at PUSH_PACE_EASE per s, and
// back again once he lets it be. The stone grinds over the soil as loud as
// it goes fast (its fastest: his pushing pace), heard SCRAPE_HEAR px off.
//
const PUSH_PACE = 0.38
const PUSH_PACE_EASE = 6
const SCRAPE_FULL = CFG.game.moveSpeed * PUSH_PACE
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
// goes on its own (the giant, the mushroom's swarm). Not in the giant's
// dev scene.
//
const KEY_KEPT = 'cave.inhabitants'
const KEEP_VERSION = 12
const PAGE_HIDE = 'pagehide'
//
// Draw order: the back wall, the fireflies (behind the soil: they fly
// only in the open between the platforms), the far row of stones paving
// the left hollow's mouth, the lake's giant and its fish (behind the soil:
// the bed's walls — and the near row of those stones — hide them as they
// swim in and out),
// the drowning hero (behind the soil, in front of the giant), the lurker
// plant (behind the soil while its head is
// under the water, in front of it once out),
// the runner insects (behind the soil
// and its plants: they run behind the leaves), the woodlice rolled down
// among the stakes, the stakes in the stakes'
// hall and the depths' stone (behind the soil and its grass too: their
// feet sunk in them), terrain, the lake water,
// what is on its surface (the fish's splashes, the water striders), the
// mushroom's fireflies, the hero and creatures (player z), the wandering
// fireflies in front of him (Z_FIREFLIES), the stones in front of him,
// the frame.
//
const Z_WORLD = 0
const Z_FIREFLIES = CFG.visual.zIndex.player + 0.2
const Z_DROWN_HERO = Z_WORLD + 0.375
const Z_TERRAIN = Z_WORLD + 0.4
//
// The stalk-eyes' roots run through the soil just over its picture (a
// trace in it), behind everything that lives in the cave.
//
const Z_STALK_ROOTS = Z_TERRAIN + 0.005
const Z_RUNNERS = Z_WORLD + 0.38
const Z_HOPPERS = Z_RUNNERS + 0.001
const Z_FLIES_OVER_ECO = 0.02
const Z_STONE = Z_TERRAIN - 0.002
const Z_STAKES = Z_TERRAIN - 0.003
const Z_WATER = Z_WORLD + 0.6
//
// The trumpeter's open eyes shine through the murky water: over its paint.
//
const Z_TRUMPET_SHINE = Z_WATER + 0.05
const Z_GIANT = Z_WORLD + 0.36
const Z_PAVE_BACK = Z_WORLD + 0.355
const Z_FISH = Z_WORLD + 0.37
const Z_LURKER = Z_WORLD + 0.39
const Z_LURKER_OUT = Z_WORLD + 0.45
const Z_LURKER_PLANTS = Z_WORLD + 0.395
const Z_LAKE_SURFACE = Z_WORLD + 0.7
//
// The burrows' animals (cave-eco.js) draw over the soil and its plants,
// behind the hero — but the newts behind the plants too: they draw just
// over the terrain (Z_NEWTS), the plants of the terrain again over them
// and over the hero (Z_ROCK_PLANTS, cave-front.js); only a newt biting
// him draws in front of him (Z_HELD: seen at it). A woodlouse glowing of
// the glowing pool lays its glow under them all (Z_LICE_GLOW): the light
// lies round it, never washed over it. A woodlouse rolled down among the
// stakes goes behind them (Z_LICE_STAKES), its glow under it there
// (Z_LICE_STAKES_GLOW, going there as it comes to them) — and so behind
// the soil their feet are sunk in.
//
const Z_ECO = Z_WORLD + 0.75
const Z_LICE_GLOW = Z_ECO - 0.005
const Z_LICE_STAKES = Z_STAKES - 0.0005
const Z_LICE_STAKES_GLOW = Z_STAKES - 0.001
const Z_NEWTS = Z_TERRAIN + 0.02
//
// The climber (cave-haggy.js) draws in front of everything that stands in
// the cave — the soil, the water, the hero and the stones and plants in
// front of him (its legs never go behind the greenery) — but for one
// finger of every hand that holds on, hooked in behind the edge: that is
// drawn behind the soil (Z_HAGGY_BACK). It starts in
// the corridor between its right thorn shooter and the chamber's
// stalk-eye (HAGGY_START: the hold nearest that spot) and keeps to that
// stretch of it (Layout.HAGGY_PEN) — taking the hero there — till the
// aphids come over by that stalk-eye have lifted the corridor's dark by
// HAGGY_FREE; then it roams the whole cave.
//
const HAGGY_SEED = 4711
const Z_HAGGY_BACK = Z_WORLD + 0.385
const HAGGY_START = { x: 2350, y: Layout.grownY(1470) }
const HAGGY_FREE = 0.5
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
// it, or while it eats. While its corridor is dark (the climber kept in
// its pen: darkLift under HAGGY_FREE) it feels him anywhere in its own
// dark (Layout.HAGGY_DARK: prey.felt), still or running, and rushes at
// him there as fast as he runs (Haggy.rush).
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
// not shown eats nothing (an eater is handed NO_PREY, or noEating for
// what it may eat).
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
const NEWT_CRUNCH = 0.6
//
// The woodlice in the pit gnawing its stalk-eye's roots: each crunches at
// them in its own time (as many crunching as gnaw there, none with
// another) — GNAW_LOUD of a newt's crunch, a chew GNAW_CRUNCH..+RANGE
// strong (none the same as the last).
//
const GNAW_LOUD = 0.9
//
// A woodlouse is dipped in the glowing pool with its lower half in the
// liquid (LOUSE_DIP px under its middle); glowing of it, a soft glow lies
// round it, under it (LOUSE_GLOW_R px, LOUSE_GLOW strong; going behind
// the stakes over its last LOUSE_GLOW_IN px to them — its own length).
// Coming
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
const LOUSE_GLOW_R = 46
const LOUSE_GLOW = 0.55
const LOUSE_GLOW_IN = 44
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
//
// The small lamp of the glowing pool's stalactite DRIP_LAMP_DOWN px under
// its tip (GlowPool.dripLampOf).
//
const DRIP_LAMP_DOWN = 4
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
const SCRAPE_HEAR = SPLASH_HEAR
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
const SLUG_HEAR = CFG.audio.hear.splash
const BUZZ_HEAR = CFG.audio.hear.wings
const HOP_HEAR = CFG.audio.hear.hop
const HOP_LAND_FULL = 900
const HOP_LAND_LEAST = 0.35
//
// The giant's breath carries farther: full near the hero, gone BREATH_HEAR
// px from him.
//
const BREATH_HEAR = CFG.audio.hear.far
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
// The plants painted into the rock go just over the hero (he walks behind
// them), under the pool's water and all else that is over him.
//
const Z_ROCK_PLANTS = CFG.visual.zIndex.player + 0.05
const Z_FRONT_FLIES = Z_FRONT_PLANTS + 0.01
const Z_HELD = CFG.visual.zIndex.player + 0.5
//
// The slug on the prong over the plants growing there with it, the glowing
// mushrooms there in front of it (their light throws its shadow back onto
// the far walls: Z_GLOW_SHROOM); what a stalk-eye holds between its coil's far half and its near half, and the
// newt biting the hero over him (Z_HELD). The pool
// in the chamber's basin goes over the hero (he wades in it: his feet
// show through its water), under the plants in front; the sand and grass
// on its floor over the soil, behind him. What lies in the
// upper lake goes under the soil (only its room cut out of the ceiling
// shows it), as the big lake's fish do; the channels its water seeps down
// through are a trace in that soil, as the stalk-eyes' roots are.
//
const Z_SLUG = Z_HELD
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
const Z_DARK = Z_FRONT + 0.7
const Z_OVER_DARK = Z_DARK + 0.05
//
// The bodies' shadows on the far walls (cave-dark.js): right over the
// backdrop, under all else. The hero is never lost in the dark: where it
// leaves him less than HERO_SEEN of his light he is drawn again over it,
// whole, that bright (where he is lit as much already, not at all) — but
// under the pool's water what is in it (he wades in it, darkened through
// it) —, and the white fireflies he breaks into, as bright.
//
const Z_DARK_SHADOWS = Z_WORLD + 0.1
const Z_HERO_SEEN = Z_OVER_DARK + 0.01
//
// The hero's dream (components/dream-bubble.js), the cave's hint at its
// way on, as the forest has its own: standing still he dozes off, and a
// thought bubble with the cave's picture (DREAM_URL) swells up by his head
// — over the dark and all that stands before him (Z_DREAM); counted under
// the cave's section of the saved progress (DREAM_SECTION). Not while he
// is dead, drowning, in the trumpet or carried by the flies, nor where
// the bubble would not fit the view: it reaches DREAM_REACH px right of
// his middle and up over it; and only by the lake (DREAM_ZONE: the hall
// over its water, from its left wall — the hero's start on its small
// ledge too — to DREAM_BANK px out on its right bank), and only till he
// has crossed it (crossedLake): past it the hint tells him nothing new.
//
const DREAM_URL = 'cave0/compact/level_start.webp'
const DREAM_SECTION = 'cave'
const DREAM_REACH = { right: 206, up: 240 }
const DREAM_BANK = 450
const DREAM_ZONE = { x1: 0, x2: Layout.LAKE_X2 + DREAM_BANK, y2: Layout.PASSAGE_TOP_Y }
const Z_DREAM = Z_HERO_SEEN + 0.01
const HERO_SEEN = 0.6
const HERO_HIDE = 90
const HOPPER_GLOW = 0.12
const HOPPER_GLOW_LEAST = 0.02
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
// Round an aphid walking past one that guards a way (Aphid.isGoingPast):
// APHID_COIL_HALF px either way of its middle, APHID_COIL_R px round,
// pressing nothing in, its eye APHID_EYE_UP px higher over it (else its
// bulb hides it all), its creak APHID_STRAIN as loud as round bigger
// prey; held APHID_HOLD s, then thrown back the way it came (Aphid.toss).
//
const COIL_HERO = 'hero'
const PREY_KIND = { HERO: 'hero', LOUSE: 'louse', APHID: 'aphid', RUNNER: 'runner', NEWT: 'newt' }
const NEWT_COIL_HALF = 22
const NEWT_SQUEEZE = 0.15
const LOUSE_COIL_HALF = 9
const LOUSE_HOLD = 1.8
const ROLL_BELOW = 80
const APHID_COIL_HALF = 7
const APHID_COIL_R = 5
const APHID_HOLD = 0.9
const APHID_EYE_UP = 16
const APHID_STRAIN = 0.45
const RUNNER_UPRIGHT = 0.7
const RUNNER_SQUEEZE = 0.12
const RUNNER_EYE_UP = 22
//
// The dark under the tongue (cave-dark.js): every glowing aphid a little
// lamp there; the bodies throwing its shadows — each a capsule shaped to
// it (a stroke from end to end, so round: DARK_BODY's radii, px), in it or
// DARK_REACH px right of it, in sight or DARK_SEEN px off it, the most of
// them first: the hero (DARK_HERO: from over his middle to under it),
// the climber (its head and its limbs, Haggy.shadesOf: in the air, on the
// wall behind it), the slug (its body and its eye stalks, Slug.shadesOf: one shadow), the
// stalk-eyes and the thorn shooters (each its stalk, DARK_EYE_STALK of
// its foot's width round, up to its head, and its eye), the newts (each
// three strokes one after another along its spine: DARK_NEWT, all from
// one foot under the lowest, DARK_NEWT_FOOT px under it: one shadow), the
// woodlice (their shells, Woodlouse.shadeOf), the
// grasshoppers (DARK_HOPPER_HALF px along their heading; on a floor from
// their feet, in the air or on a wall on their own), the runners, the
// flies; and after them the stone pushed about (late: a shadow only as
// room is left). Every lamp by them throws its own of each onto the
// cave's far walls, from the feet of one on the ground (a fly's in the
// air on its own). The level's still things throw theirs in their own
// shapes, baked once (stillCasters, Darkness' cfg.stills): every plant
// standing up out of the soil's top behind the hero (while the rock
// plants are shown) and every big stone on the platforms' tops, each
// grown from its foot. The aphids come by the chamber's stalk-eye into the corridor
// light it by their own lamps alone (cave-dark.js: round them, the dark
// the deeper the farther from them, the soil lit at its face only); how
// many have come (DARK_LIFT a one, eased at DARK_LIFT_EASE a second:
// darkLift) lets the climber out of its pen (HAGGY_FREE). The aphids are
// kept between runs where they were (Eco.keep), so the level starts as lit
// as it was left — not dark first.
//
const DARK_REACH = 300
const DARK_BODY = { runner: 9, hopper: 7, fly: 6 }
const DARK_HERO = { top: -13, bottom: 20, r: 17 }
const DARK_NEWT = [[0, 0.3, 5], [0.3, 0.65, 9], [0.65, 1, 11]]
const DARK_NEWT_FOOT = 6
const DARK_HOPPER_HALF = 8
const DARK_EYE_STALK = 0.5
const DARK_SEEN = 240
const DARK_SEEN_FADE = 120
const STONE_SPAN = 0.7
const DARK_LIFT = 0.15
const DARK_LIFT_EASE = 0.6
const HERO_COIL_DY = 3
const HERO_COIL_HALF = 15
const HERO_COIL_R = 16.5
const HERO_COIL_SHAKE = 1.5
const THROW_BACK = 170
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
// Newt.sting), the runner bolts. Its shot and its going in are heard as
// far as SPLASH_HEAR.
//
const THORN_HIT_HALF = 12
const THORN_HIT_UP = 30
const THORN_HIT_R = 10
const THORN_SCARE = 220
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
// felt) or a runner (RUNNER_TOUCH_R) — and one that guards a way an aphid
// walking past it within APHID_TOUCH_R px of its foot (resting after a
// catch or busy with one, it still takes it: none creeps by it then).
// Nothing gets by one that guards a way: a woodlouse touching it on its
// way to the side it bars faster than SWAT_PACE px/s (a ball come rolling
// down the chamber's long slope and flying on over its mound) it knocks
// away at once over to the side it keeps (Woodlouse.fling), and a newt
// touching it while it is busy with other prey it turns back to that side
// (Newt.scare).
//
const PACE_SNAP = 60
const STEP_THUMP = 0.6
const LAND_THUMP = 1
const HERO_TOUCH_R = 12
//
// What brushes the plants in front of the hero (Front.onUpdate): his body
// and every animal's out in the cave (the climber's head and each of its
// hands), each a box round its point (BRUSH:
// `half` px either side, `up` px over and `down` px under it — the hero's
// point his feet) and its pace, read off how far it went since the last
// frame (none past PACE_SNAP: put elsewhere at once).
//
const BRUSH = {
  hero: { half: 14, up: 70, down: 0 },
  [Eco.KINDS.BLIND_NEWT]: { half: 22, up: 10, down: 14 },
  [Eco.KINDS.LOUSE]: { half: 14, up: 9, down: 10 },
  [Eco.KINDS.GLOW_APHID]: { half: 4, up: 4, down: 4 },
  hopper: { half: 16, up: 16, down: 24 },
  runner: { half: 30, up: 40, down: 60 },
  climber: { half: 30, up: 30, down: 40 },
  climberHand: { half: 10, up: 12, down: 10 }
}
const LOUSE_TOUCH_R = 14
const NEWT_TOUCH_R = 8
//
// The widest body a stalk-eye is asked about (a woodlouse's ball): the pad
// of the box the far bodies are sorted out by (StalkEye.touchBox).
//
const TOUCH_BODY_MAX = 16
const RUNNER_TOUCH_R = 10
const APHID_TOUCH_R = 20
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
// stalk-eye does not kill him: it throws him back the way he went (heroWay:
// the way of his last step along of at least WAY_STEP px; see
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
// sideways under him, so Kaplay, which carries a rider along with his
// platform, carries him only up and down the line, never along it (a step
// that followed his X added its own move to his run). Passable from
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
const NO_SHIFT = { x: 0, y: 0 }
const PHYSICS_STEP = 1 / 50
const RIDE_SLACK = 16
const RIDE_EPS = 1
const PARK_Y = -10000
const SOLE_STEP = 8
//
// The soil's sides stop the hero as its tops hold him up (blockSides): a
// step that carries his leading edge (SIDE_HALF px off his middle) into
// soil anywhere from SIDE_FROM px over his feet up to SIDE_TO px (read
// every SIDE_STEP px) — soil his edge was not in a step before: a
// platform's end, a stone's side — is taken back, and he stands against
// it. A slope under his feet is no side (it rises less than SIDE_FROM
// over his half width); inside the soil already — jumping up through a
// ledge from under it — nothing stops him. Nor does a float's side (a
// small platform hanging in the air: Platform.isFloatAt): he goes by it,
// and lands on it only from above.
//
const SIDE_HALF = 12
const SIDE_FROM = 22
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
//
// Wading in the pool (his feet more than WADE_DEEP px under its level) he
// stays in its water: his body (POOL_SIDE_PAD px past his hitbox) never
// past its right end — there its water stops against the wall's face, and
// he stood half out of it. What of him goes into its banks' soil under
// its level (a foot's corner on its sloping floor) is not drawn (see
// Pool.drawBank): seen over that soil, it showed out of the water.
//
const WADE_DEEP = 2
const POOL_SIDE_PAD = 4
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
// Under the pool's water (Layout.POCKET_POOL) with all of him — his head,
// POOL_HEAD px over his feet, under its surface too — POOL_DROWN s on end,
// he drowns there; any of him over it, he breathes.
//
const POOL_HEAD = 60
const POOL_DROWN = 3
const FALL_OUT_Y = Layout.WORLD_H + 120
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
const DRIP_LOOK = 30
const POOL_STEP_WAVE = 0.45
const POOL_LAND_WAVE = 1
const POOL_STEP_SPLASH = 0.25
const POOL_LAND_SPLASH = 0.6
//
// Drowning (like the forest lake): the hero shuts his eyes in his calm
// pose and sinks slowly, drawn whole as one picture behind the soil and
// under the water (seen through it) — at DROWN_SINK_SPEED px/s, or as much
// faster as takes him all down into the lake bed's soil within
// DROWN_MAX_TIME s of his fall (the same in every level); once he is all
// down in it (or after DROWN_MAX_TIME) a short silent pause.
//
const DROWN_SINK_SPEED = 100
const DROWN_MAX_TIME = CFG.game.drownMaxSec
const DROWN_RESPAWN_DELAY = 0.8
const HALF = 0.5
const TAU = Math.PI * 2
//
// Ambient fireflies (as many as Layout.FIREFLY_COUNT) fly only in the open
// air of the room, FIREFLY_PAD px clear of the soil and the water.
//
const FIREFLY_PAD = 10
//
// The cave's watching eye (cave0/eye_line.png) in the window's top right
// corner, EYE_INSET px off its edges: it follows the hero with its pupil
// and blinks now and then, as the forest's does.
//
const EYE_INSET = 24
//
// The hero bounced off the dry mushroom: its crumbs and dust first, its
// fireflies coming out of its holes SWARM_DELAY s later.
//
const SWARM_DELAY = 0.12
//
// The hero snatched by the lurker: he is stuck in its jaws while it chews
// (it draws him there), then gone (his fireflies burst out of its jaws)
// and back on the bank by the lantern EATEN_RESPAWN s after that.
//
const EATEN_RESPAWN = 1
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
  const ready = Atlas.isLoaded() && hasPicture(EYE_ART.CAVE) && BakeCache.isOpen(Layout.BAKE_SCOPE)
  ready && build(k)
  built = ready ? Promise.resolve() : Promise.all([Atlas.load(), EyeRootsArt.load(), loadPictures([EYE_ART.CAVE]), DreamBubble.load(DREAM_URL), store]).then(() => entry === mine && inFrame(k, () => build(k)), err => entry === mine && inFrame(k, () => failed(err)))
}

/**
 * Resolves once the level last entered is built (see create).
 * @returns {Promise<void>}
 */
export function whenBuilt() {
  return built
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
  const inst = {
    k,
    gone: false,
    view,
    sfx,
    caveSound,
    lake,
    backdrop: Backdrop.create(k, View.windowSize(view)),
    terrain: Terrain.create({ k }),
    front: Front.create(k),
    deathFlies: DeathFireflies.create({ k, z: Z_DEATH_FLIES }),
    haggy: Haggy.create({ k, seed: HAGGY_SEED, at: keptPoint(kept?.haggy) ?? HAGGY_START }),
    haggyDare: HaggyPrey.createDare(),
    haggyCtx: { view: { left: 0, top: 0, right: 0, bottom: 0 }, prey: [], onEat: null, beings: [], poles: [], onSeize: null, onJaws: null, onBite: null, onDrop: null, onGrip: null },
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
    striderFears: [],
    bubbles: null,
    fishMouths: [],
    bridge: null,
    fish: Fish.createAll(k, lake, kept?.fish),
    giant: Giant.create({ k, lake }),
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
    drip: null,
    swarmIn: 0,
    platformByBody: new Map(),
    movingLines: [],
    heroInst: null,
    safe: get(KEY_SAFE_SPOT, null),
    comeback: null,
    track: Track.create(),
    trackAt: { x: 0, y: 0 },
    dead: false,
    underFor: 0,
    mud: null,
    mudX: 0,
    mudY: 0,
    lift: FlyLift.create(),
    riders: [],
    flyWant: { x: 0, y: 0 },
    drown: null,
    drownLook: null,
    drownShake: null,
    inTrumpet: false,
    thrown: false,
    lastFeet: null,
    respawnAt: 0,
    coiledHero: null,
    coilSpots: [],
    heroWay: 1,
    heroWas: { x: 0, y: 0, ok: false },
    haggyWas: { x: 0, y: 0, ok: false },
    heroPace: 0,
    brushers: [],
    brushSlots: new WeakMap(),
    haggyPace: 0,
    graceUntil: 0,
    rightBank: false,
    crossedLake: false,
    heroSpot: null,
    deathX: 0,
    deathY: 0,
    lakeDeath: false,
    airFor: 0,
    drownLegs: null,
    bittenHero: BittenHero.create(k),
    heldSeen: { on: false, x: 0, y: 0, lean: 0, claws: null },
    heldHero: null,
    eco: null,
    stone: null,
    stoneMouth: -1,
    stoneSaved: null,
    stoneFrom: null,
    pushPace: 1,
    stoneFromFeet: null,
    jumperParts: null,
    flyPerches: null,
    flyHomes: null,
    hopperHomes: null,
    flyBody: { x: 0, y: 0, rx: 0, ry: 0 },
    flyRest: { x: 0, y: 0, rx: HERO_RX, ry: HERO_RY, full: false },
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
    lakeBox: lakeBoxOf(),
    lakeSeen: true,
    lakeSkip: 0,
    lakeLag: 0,
    hoppers: [],
    hopperPrey: [],
    hopperAt: { x: 0, y: 0 },
    flies: [],
    flyThreats: [],
    threatCount: 0,
    pitEye: -1,
    pitRoots: null,
    dark: null,
    glowShrooms: [],
    glowPool: null,
    stink: null,
    glowBank: null,
    glowDrip: null,
    glowFor: 0,
    inGlow: new Map(),
    fangBody: { ax: 0, ay: 0, bx: 0, by: 0, r: 0 },
    heroHide: null,
    dreamBubble: null,
    darkHides: null,
    glowers: [],
    louseGlow: getRGB(k, CAVE_CFG.glowPool.glow),
    heroHideBox: { left: 0, top: 0, right: 0, bottom: 0 },
    darkLift: 0,
    lite: { on: get(KEY_DARK_LITE, false), manual: false, frames: 0, time: 0, slow: 0, settle: LITE_SETTLE },
    louseBody: { ax: 0, ay: 0, bx: 0, by: 0, r: 0, foot: null },
    stoneBody: { ax: 0, ay: 0, bx: 0, by: 0, r: 0, foot: null },
    slugBody: Array.from({ length: Slug.SHADE_PARTS }, () => ({ ax: 0, ay: 0, bx: 0, by: 0, r: 0, foot: null, x: 0, tall: 0 })),
    haggyBody: Array.from({ length: Haggy.SHADE_PARTS }, () => ({ ax: 0, ay: 0, bx: 0, by: 0, r: 0 })),
    pitDry: get(KEY_PIT_DRY, false),
    pitWither: 0,
    pitWithering: false,
    ecoNow: { hero: null, beast: null, view: { left: 0, top: 0, right: 0, bottom: 0 } },
    ecoHero: { x: 0, y: 0, feet: 0, vx: 0, grounded: false, on: undefined, prey: false, carried: false },
    heroLastX: null,
    lifeEye: null
  }
  inst.eco = Eco.create({ k, runners: inst.runners, stakes: Stakes.span(), onFight: (x, y) => onNewtFight(inst, x, y), onStep: (x, y, speed) => onNewtStep(inst, x, y, speed), onBiteHero: (x, y, fromX) => onNewtBiteHero(inst, y, fromX), onThud: (x, y, speed) => onLouseThud(inst, x, y, speed), onCrunch: (x, y, strength) => onNewtCrunch(inst, x, y, strength), kept: kept?.eco, wayOpen: get(KEY_GUARD_BLIND, false), pitGnawed: inst.pitDry, onGnawed: () => onPitGnawed(inst), onBite: (x, y) => onPitBite(inst, x, y), onGnaw: (x, y) => onPitGnaw(inst, x, y), onChew: (x, y) => onPitChew(inst, x, y) })
  inst.darkLift = darkWant(inst)
  inst.stone = createStone(inst)
  Fireflies.setNest(inst.fireflies, Lantern.holes(inst.lantern))
  const lakeSpan = CaveLake.openSpan(lake)
  inst.lakeSky = { x1: lakeSpan.x1, x2: lakeSpan.x2, y1: Layout.LAKE_SURFACE_Y - LAKE_SKY_TOP, y2: Layout.LAKE_SURFACE_Y - LAKE_SKY_LOW }
  inst.fishCtx = {
    prey: [],
    swarmPrey: [],
    swarm: null,
    threats: [],
    giant: null,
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
    onSeize: prey => onLurkerSeize(inst, prey),
    onSwallow: (prey, at) => onLurkerSwallow(inst, prey, at),
    onSplash: x => onLurkerSplash(inst, x),
    onDrip: x => onLurkerDrip(inst, x),
    onLungeSnap: at => onLungeSnap(inst, at),
    giant: null
  }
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
  inst.haggyCtx.onJaws = (prey, strength, x) => onHaggyJaws(inst, prey, strength, x)
  inst.haggyCtx.onBite = (prey, bites, x, y) => onHaggyBite(inst, prey, x, y)
  inst.haggyCtx.onDrop = (prey, x, y) => onHaggyDrop(inst, prey, x, y)
  inst.haggyCtx.onGrip = (x, y) => onHaggyGrip(inst, x, y)
  inst.haggyHeld = (prey, at, angle, bites, kick, chew, claws, jaws) => drawHaggyHeld(inst, prey, at, angle, bites, kick, chew, claws, jaws)
  const getHeroPos = () => heroPos(inst)
  const getView = () => View.worldRect(inst.view)
  const eyeFloors = Layout.STALK_EYES.map(floorOf)
  inst.stalkEyes = Layout.STALK_EYES.map((spot, i) => createStalkEye(inst, spot, i, eyeFloors[i], getView))
  inst.guard = Layout.STALK_EYES.findIndex(spot => spot.slug)
  inst.pitEye = Layout.STALK_EYES.findIndex(spot => spot.pit)
  get(KEY_GUARD_BLIND, false) && blindGuard(inst, true)
  const rootNet = StalkRoots.createNet({ k, z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) })
  inst.rootNet = rootNet
  inst.shooters = Layout.THORN_SHOOTERS.map(spot => ThornShooter.create({ k, ...rootedOn(spot), scale: spot.scale, seed: spot.seed, findAround: (x, y, r, out) => shooterAround(inst, x, y, r, out), isClear: clearBetween, isSolid: Surface.isSoil, strike: (x, y) => thornStrike(inst, x, y), onShoot: (x, y) => onThornSound(inst, x, y, true), onStick: (x, y) => onThornSound(inst, x, y, false), withered: get(KEY_SHOOTERS_DRY, false), onWither: () => onShooterWither(inst, spot), getView }))
  inst.shooterGroup = ThornShooter.link(inst.shooters)
  const shooterRoots = Layout.THORN_SHOOTERS.map((spot, i) => StalkRoots.create({ k, ...rootedOn(spot), width: inst.shooters[i].wBase, seed: spot.seed, z: Z_STALK_ROOTS, getView, getHeroPos, net: rootNet, on: spot.on, dries: StalkRoots.DRIES.SHOOTERS, isShown: () => shows(inst, Layers.LAYER.STALK_EYE), onPulse: () => ThornShooter.rouse(inst.shooters[i]) }))
  StalkRoots.bond(rootNet, shooterRoots[0], shooterRoots[1])
  inst.stalkRoots = [
    ...Layout.STALK_EYES.map((spot, i) => StalkRoots.create({ k, ...rootedOn(spot), width: inst.stalkEyes[i].wBase, seed: spot.seed, z: Z_STALK_ROOTS, getView, getHeroPos, net: rootNet, on: spot.on, dries: spot.pit ? StalkRoots.DRIES.PIT : undefined, unseen: Boolean(spot.pit), isShown: () => shows(inst, Layers.LAYER.STALK_EYE), onPulse: () => StalkEye.enrage(inst.stalkEyes[i]) })),
    ...shooterRoots
  ]
  inst.pitRoots = inst.pitEye >= 0 ? PitRoots.create({ k, ...rootedOn(Layout.STALK_EYES[inst.pitEye]), z: Z_STALK_ROOTS, getView, isShown: () => shows(inst, Layers.LAYER.STALK_EYE) }) : null
  inst.pitEye >= 0 && inst.pitDry && dryPit(inst, 1)
  const gnawAt = inst.pitRoots && PitRoots.gnawSpot(inst.pitRoots, Layout.PIT.x, rootedOn(Layout.STALK_EYES[inst.pitEye]).y + Layout.PIT.deep, { x: 0, y: 0 })
  gnawAt && Eco.setPitRoot(inst.eco, gnawAt)
  inst.pitRoots && Eco.setPitTouch(inst.eco, (x, y) => PitRoots.touches(inst.pitRoots, x, y))
  gnawAt && inst.pitDry && PitRoots.chewThrough(inst.pitRoots, gnawAt.x, gnawAt.y)
  inst.bubbles = Bubbles.create({ k, lake, onPop: (x, r) => onBubblePop(inst, x, r) })
  inst.pool = Pool.create(k)
  inst.mud = Mud.create({ k, feet: Layout.HERO_FEET_DY, tall: POOL_HEAD })
  inst.stink = Stink.create({ k })
  inst.poolBank = () => Pool.drawBank(inst.pool)
  inst.heroHide = () => drawHeroHide(inst)
  inst.dreamBubble = DreamBubble.create({ k, heroInst: inst.heroInst, z: Z_DREAM, url: DREAM_URL, section: DREAM_SECTION })
  inst.darkHides = (x, y) => 1 - Dark.lightAt(inst.dark, x, y)
  inst.upperLake = UpperLake.create(k)
  inst.glowPool = GlowPool.create({ k, getView })
  inst.glowBank = () => GlowPool.drawBank(inst.glowPool)
  inst.glowDrip = glowDripHole(inst)
  inst.drip = Drip.create({ k, holes: [...Layout.CHAMBER_DRIPS.map(spot => dripHole(inst, spot)), inst.glowDrip], onHit: (x, y) => onDripHit(inst, x, y) })
  inst.bridge = StriderBridge.create({ k, striders: inst.striders, from: Pads.crownLine(pads).span().x2, to: Layout.BANK_TIP_X2, stop: inst.trumpet.x })
  createBodies(inst)
  createJumpers(inst)
  inst.glowShrooms = Layout.GLOW_SHROOMS.map(spot => GlowShroom.create(k, spot)).filter(Boolean)
  inst.stakes = Stakes.create({ k })
  inst.dark = Dark.create({ k, z: Z_DARK, under: Z_DARK_SHADOWS, getView, aphids: () => glowersOf(inst), shades: out => darkShades(inst, out), stills: { casters: stillCasters, shown: group => stillShown(inst, group) }, showEdge: () => Layers.isOn(inst.layers, Layers.LAYER.DARK_EDGE), isShown: () => shows(inst, Layers.LAYER.DARK), lamps: [...inst.glowShrooms.map(GlowShroom.lightOf), ...Pool.lampsOf(inst.pool), GlowPool.lampOf(inst.glowPool), GlowPool.dripLampOf(inst.glowDrip.x, inst.glowDrip.top + DRIP_LAMP_DOWN)] })
  inst.lite.on && Dark.setLite(inst.dark, true)
  setMovingLines(inst)
  spawnHero(inst, startPose(inst))
  createHud(inst)
  inst.layers = Layers.create(layersCfg(inst))
  inst.layers && setMovingLines(inst)
  inst.stopLayersTap = Layers.onToggleTap(() => toggleLayers(inst))
  initTouchInput(k)
  TouchControls.create(k, { opacity: CONTROLS_OPACITY })
  TouchControls.setVisible(true)
  addDrawLayers(inst)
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
  if (inst.drown) updateDrown(inst)
  else if (inst.dead) updateBitten(inst) || updateRespawn(inst)
  else if (inst.inTrumpet) holdInTrumpet(inst)
  else if (FlyLift.isOn(inst.lift)) holdInLift(inst, char)
  else char?.exists?.() && updateHero(inst, char)
  watchHero(inst)
  updateDream(inst)
  Fireflies.onUpdate(inst.fireflies, heroPos(inst), isHeroAirborne(inst))
  updateEco(inst)
  updateRunners(inst)
  updateJumpers(inst)
  liftDark(inst, k.dt())
  updateLakeSide(inst)
  releaseSwarm(inst)
  driveSwarm(inst)
  Pool.onUpdate(inst.pool)
  updateStink(inst)
  UpperLake.onUpdate(inst.upperLake, k.dt())
  char?.exists?.() && keepOnRide(inst, char)
  for (let i = 0; i < inst.stalkRoots.length; i++) StalkRoots.onUpdate(inst.stalkRoots[i], k.dt())
  trackPaces(inst)
  feelTouch(inst)
  feelLice(inst)
  feelAphids(inst)
  feelRunners(inst)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.onUpdate(inst.stalkEyes[i])
  for (let i = 0; i < inst.shooters.length; i++) ThornShooter.onUpdate(inst.shooters[i], k.dt())
  ThornShooter.onUpdateGroup(inst.shooterGroup, k.dt())
  StalkRoots.setDry(inst.rootNet, StalkRoots.DRIES.SHOOTERS, inst.shooters.reduce((sum, shooter) => sum + ThornShooter.dryness(shooter), 0) / inst.shooters.length)
  updatePit(inst)
  inst.heroInst.character?.exists?.() || restStone(inst)
  watchFrameRate(inst)
  shows(inst, Layers.LAYER.SLUG) && Slug.onUpdate(inst.slug, k.dt(), slugHero(inst))
  slugOntoEye(inst)
  Front.onUpdate(inst.front, brushersOf(inst), k.dt())
  Drip.onUpdate(inst.drip, k.dt())
  Layers.onUpdate(inst.layers)
  const focus = heroFocus(inst)
  CaveSound.onUpdate(inst.caveSound, k.dt(), focus)
  View.follow(inst.view, focus.x, focus.y, focus.vy, focus.grounded)
  View.worldRect(inst.view, inst.drawView)
  inst.lakeSeen = overlapsRect(inst.drawView, inst.lakeBox)
}
//
// The lake's life — its water, fish, giant, lurker, trumpeter, pads,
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
function updateHero(inst, char) {
  //
  // Pixel snap only on the ground: Kaplay steps physics at a fixed rate and
  // smooths the body between steps only while nothing else moves it, so
  // snapping in the air made jumps and falls stutter. Not while he rides
  // the lurker's head, the pad plant's leaves, a strider or the depths'
  // stone sliding on: Kaplay carries him by their slow fractions of a
  // pixel, which rounding would lose (or add), letting him creep along
  // them.
  //
  inst.heroInst.freePos = ridesLurker(inst) || ridesPads(inst) || Boolean(ridesStrider(inst)) || ridesStone(inst)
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
  blockSides(inst, char)
  trackLanding(inst, char)
  Lantern.onUpdate(inst.lantern, shows(inst, Layers.LAYER.MUSHROOM) ? inst.heroInst : null) && lanternBounce(inst)
  trackSafeSpot(inst, char)
  const { x, y } = char.pos
  const feet = y + Layout.HERO_FEET_DY
  const prevFeet = inst.lastFeet ?? feet
  inst.lastFeet = feet
  if (!inst.thrown && shows(inst, Layers.LAYER.TRUMPET) && Trumpet.takes(inst.trumpet, x, feet, prevFeet)) return grabByTrumpet(inst, char)
  const held = (shows(inst, Layers.LAYER.PADS) && Pads.holds(inst.pads, x, feet)) || (shows(inst, Layers.LAYER.STRIDERS) && inst.striders.some(strider => Strider.holds(strider, x, feet)))
  if (Layout.isInLake(x, y) && !held) return startDrown(inst, char)
  if (Stakes.hits(inst.stakes, x, feet, STAKE_HALF)) return killHero(inst, Layout.STAKES.backX)
  if (poisonedByGlowPool(inst, x, feet)) return killHero(inst, Layout.GLOW_POOL.backX)
  y > FALL_OUT_Y && killHero(inst)
}
//
// What of the hero is hidden: wading in the pool or in the glowing pool,
// what of him goes into its banks' soil (Pool.drawBank, GlowPool.drawBank).
//
function heroClipOf(inst, char) {
  const feet = char.pos.y + Layout.HERO_FEET_DY
  if (Pool.holds(inst.pool, char.pos.x, feet)) return inst.poolBank
  return GlowPool.holds(inst.glowPool, char.pos.x, feet) ? inst.glowBank : null
}
//
// The hero by the glowing pool (see GLOW_DIE): once a foot of his has been
// in it the time runs, his eyes darting and he trembling from that first
// touch on — in it or out of it, walking or jumping — whether it is time
// now for him to break into his fireflies.
//
function poisonedByGlowPool(inst, x, feet) {
  const pool = inst.glowPool
  const touches = GlowPool.holds(pool, x - FOOT_DX, feet - FOOT_IN) || GlowPool.holds(pool, x + FOOT_DX, feet - FOOT_IN)
  if (!touches && inst.glowFor === 0) return false
  inst.glowFor += inst.k.dt()
  Hero.setPanic(inst.heroInst, true)
  return inst.glowFor >= GLOW_DIE
}
//
// How long he has been all under the pool's water (see POOL_DROWN), his
// eyes darting about in a panic all the while: whether he drowns now.
//
function holdBreath(inst, char) {
  const under = Pool.holds(inst.pool, char.pos.x, char.pos.y + Layout.HERO_FEET_DY - POOL_HEAD)
  Hero.setPanic(inst.heroInst, under)
  inst.underFor = under ? inst.underFor + inst.k.dt() : 0
  return inst.underFor >= POOL_DROWN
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
  }
  inst.airFor = 0
}
//
// The burrows' world runs on: it is told where the hero is (his middle
// and feet, how fast he goes along — from where he was last frame: his
// run is no speed of his body's —, what he stands on), where the
// climber's head is, and what is in sight.
//
function updateEco(inst) {
  const char = inst.heroInst?.character
  const now = inst.ecoNow
  const hero = inst.ecoHero
  const dt = inst.k.dt()
  const about = !inst.dead && !inst.drown && !inst.inTrumpet && Boolean(char?.exists?.())
  if (about) {
    hero.vx = inst.heroLastX === null || dt <= 0 ? 0 : (char.pos.x - inst.heroLastX) / dt
    hero.x = char.pos.x
    hero.y = char.pos.y
    hero.feet = char.pos.y + Layout.HERO_FEET_DY
    hero.grounded = char.isGrounded()
    hero.on = inst.stepPlatform?.id
    hero.prey = !isRespawnGrace(inst)
    hero.carried = FlyLift.isOn(inst.lift)
  }
  inst.heroLastX = about ? char.pos.x : null
  now.hero = about ? hero : null
  now.beast = inst.haggy.visible ? inst.haggy.body : null
  View.worldRect(inst.view, now.view)
  Eco.onUpdate(inst.eco, dt, now)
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
  return Hopper.create({ k: inst.k, parts: inst.jumperParts, x: spot.x + off, y: spot.y, top: Layout.JUMPER_TOP, onJump: (x, y) => onHopperJump(inst, x, y), onLand: (x, y, speed) => onHopperLand(inst, x, y, speed) })
}
//
// A grasshopper springs off: a light, soft push-off, as loud as it is
// near the hero.
//
function onHopperJump(inst, x, y) {
  CaveSound.playHop(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, HOP_HEAR))
}
//
// A grasshopper comes down on the soil: a soft tap, as loud as it is near
// the hero and as hard as it came down (HOP_LAND_FULL px/s and over: all
// of it; HOP_LAND_LEAST of it at the softest).
//
function onHopperLand(inst, x, y, speed) {
  const hard = Math.max(HOP_LAND_LEAST, Math.min(1, speed / HOP_LAND_FULL))
  CaveSound.playHopLand(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, HOP_HEAR) * hard)
}
function newFly(inst, i) {
  const spot = inst.flyHomes[i % inst.flyHomes.length]
  return Fly.create({ k: inst.k, parts: inst.jumperParts, x: spot.x, y: spot.y, perches: inst.flyPerches, top: Layout.JUMPER_TOP, zone: Layout.FLY_ZONE, swarm: true })
}
//
// The grasshoppers' spots (see HOPPER_SEED).
//
function hopperHomes() {
  const rng = createSeededRandom(HOPPER_SEED)
  const tops = []
  Surface.crawlRuns().forEach(run => run.pts.forEach(p => p.ny < -HOPPER_UP && p.y > Layout.JUMPER_TOP && tops.push(p)))
  const out = [...Layout.HOPPERS]
  for (let n = 0; n < HOPPER_TRIES && out.length < Layout.HOPPER_COUNT && tops.length; n++) {
    const p = tops[Math.floor(rng() * tops.length)]
    if (!Surface.isOpenAir(p.x, p.y - HOPPER_ROOM, HOPPER_ROOM) || Layout.isInLake(p.x, p.y) || Layout.isInPool(p.x, p.y, HOPPER_ROOM) || out.some(q => Math.hypot(q.x - p.x, q.y - p.y) < HOPPER_APART)) continue
    out.push({ x: p.x, y: p.y })
  }
  return out
}
//
// The flies' spots (see FLY_SEED).
//
function flyHomes() {
  const rng = createSeededRandom(FLY_SEED)
  const out = []
  const zone = Layout.FLY_HOME
  for (let n = 0; n < FLY_TRIES && out.length < Layout.FLY_COUNT; n++) {
    const x = zone.x1 + FLY_CLEAR + rng() * (zone.x2 - zone.x1 - FLY_CLEAR * 2)
    const y = zone.y1 + FLY_CLEAR + rng() * (zone.y2 - zone.y1 - FLY_CLEAR * 2)
    if (!Surface.isOpenAir(x, y, FLY_CLEAR) || Layout.isInLake(x, y) || Layout.isInPool(x, y, FLY_CLEAR) || out.some(p => Math.hypot(p.x - x, p.y - y) < FLY_APART)) continue
    out.push({ x, y })
  }
  return out
}
//
// What the flies may land on besides the soil: every spot the aphids sit
// on on a plant (not their perches by the walls and on the stones: off
// the soil, a fly sat there in the air), the tops of the plants' leaves
// (Front.plantPerches: those in front of the hero marked `front`), the
// lily pads' crown of leaves (a spot every PERCH_STEP px) and the lantern
// mushroom's cap (PERCH_CAP of its half width either side of its top).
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
  const cap = Lantern.holes(inst.lantern)
  PERCH_CAP.forEach(share => out.push({ x: cap.x + share * inst.lantern.capHalfW, y: cap.top }))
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
  for (let i = 0; i < inst.hoppers.length; i++) Hopper.onUpdate(inst.hoppers[i], dt, hero, nearView(view, inst.hoppers[i]), inst.heroStill, newts)
  const bait = (inst.freshMud || inst.heroStill >= BAIT_STILL) && drawsFlies(inst, hero) ? heroRest(inst, hero, dt) : null
  const lure = bait ? null : heroLure(inst, hero)
  const count = bait ? 0 : flyThreats(inst, calm || FlyLift.isOn(inst.lift) ? null : hero, lure ? lure.pull : 0)
  const body = FlyLift.isOn(inst.lift) ? null : heroBody(inst, hero)
  for (let i = 0; i < inst.flies.length; i++) Fly.onUpdate(inst.flies[i], dt, inst.flyThreats, count, nearView(view, inst.flies[i]), body, bait, lure)
  bait?.full && liftHero(inst, hero)
  FlyLift.isOn(inst.lift) ? flyHero(inst, dt) : rideHero(inst)
  TouchControls.setFlight(FlyLift.isOn(inst.lift))
  updateWingSounds(inst)
}
//
// The hero's dream (see DREAM_URL): it may come up while he stands in the
// cave on his own, has not yet crossed the lake and its bubble fits the
// view.
//
function updateDream(inst) {
  const char = inst.heroInst?.character
  const about = !inst.dead && !inst.drown && !inst.inTrumpet && !inst.crossedLake && !FlyLift.isOn(inst.lift) && Boolean(char?.exists?.())
  DreamBubble.onUpdate(inst.dreamBubble, inst.k.dt(), about && isByLake(char.pos) && fitsDream(inst, char.pos))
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
function fitsDream(inst, at) {
  const view = View.worldRect(inst.view, inst.dreamView)
  return at.x >= view.left && at.x + DREAM_REACH.right <= view.right && at.y - DREAM_REACH.up >= view.top
}
//
// Whether the hero draws the flies now (see FLY_SEED): muddy, not in the
// pool's water deeper than to his middle (wading in its shallows they come
// for him all the same), not carried nor ridden by them already.
//
function drawsFlies(inst, hero) {
  if (!hero || !Mud.isBait(inst.mud) || FlyLift.isOn(inst.lift) || inst.riders.length || !shows(inst, Layers.LAYER.FLIES)) return false
  return !Pool.holds(inst.pool, hero.x, hero.y)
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
  FlyLift.start(inst.lift, hero.x, hero.y, flies)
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
}
//
// The flies carry him on a frame as he steers them (see FLY_WIPE): his
// mud worn off by the way; down on the ground they set him down and stay
// on him, worn clean they drop him. Carried he stays idle, facing as he
// was taken (turned with the arrows, his mud's picture flipped over).
//
function flyHero(inst, dt) {
  const at = FlyLift.anchorOf(inst.lift)
  const x = at.x
  const y = at.y
  const step = FlyLift.steer(inst.lift, dt, flyWant(inst), bodyInSoil, feetInSoil)
  Mud.wipe(inst.mud, Math.hypot(at.x - x, at.y - y) * FLY_WIPE + FLY_WEAR * dt, false)
  if (step.landed) setDown(inst, true)
  else if (Mud.lureShare(inst.mud) < FLY_HOLD) setDown(inst, false)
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
// Set down (on the ground, `riding`: the flies staying on him; else
// dropped where he is, the flies flying off): his weight and his control
// back.
//
function setDown(inst, riding) {
  const flies = FlyLift.fliesOf(inst.lift)
  FlyLift.release(inst.lift)
  riding ? (inst.riders = flies) : flies.forEach(Fly.release)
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
  FlyLift.isOn(inst.lift) && setDown(inst, false)
}
//
// The flies riding him on the ground (see JUMP_SHAKE): where he is, they
// are; a jump of his shakes them off, and so does his mud worn too thin
// for them (or his death).
//
function rideHero(inst) {
  if (!inst.riders.length) return
  const char = inst.heroInst?.character
  const alive = !inst.dead && !inst.drown && Boolean(char?.exists?.())
  if (alive) {
    const at = FlyLift.anchorOf(inst.lift)
    at.x = Math.round(char.pos.x)
    at.y = Math.round(char.pos.y)
  }
  if (alive && (char.vel?.y ?? 0) > -JUMP_SHAKE && Mud.lureShare(inst.mud) >= FLY_HOLD) return
  inst.riders.forEach(Fly.release)
  inst.riders = []
}
//
// The pool's mud on him (cave-mud.js): in its water, muddy as high on him
// as it comes (all over once he has been all under it) and fresh (see
// freshMud); on his way after that it wears off (the faster in the air);
// drawn over him.
//
function trackMud(inst, char) {
  const { x, y } = char.pos
  const feet = y + Layout.HERO_FEET_DY
  const moved = Math.hypot(x - inst.mudX, y - inst.mudY)
  const share = inst.underFor > 0 ? 1 : Pool.holds(inst.pool, x, feet) ? (feet - inst.pool.level) / POOL_HEAD : 0
  inst.mudX = x
  inst.mudY = y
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
  const out = hero && !Pool.holds(inst.pool, hero.x, hero.y + Layout.HERO_FEET_DY)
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
  for (let i = 0; i < inst.buzzSlots.length; i++) CaveSound.setBuzz(inst.caveSound, i, inst.buzzSlots[i].near, ear, inst.buzzSlots[i].x, inst.buzzSlots[i].who?.tone)
  for (let i = 0; i < inst.wingSlots.length; i++) CaveSound.setWings(inst.caveSound, i, inst.wingSlots[i].near, ear, inst.wingSlots[i].x)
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
// The newts out in the cave (not in their dens; shown) the grasshoppers
// fear, in a list kept between frames.
//
function newtsOut(inst) {
  const out = inst.newtsOut
  out.length = 0
  const newts = inst.eco.newts
  for (let i = 0; i < newts.length && shows(inst, Layers.LAYER.BLIND_NEWT); i++) newts[i].live && newts[i].den < 0 && out.push(newts[i])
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
  for (let i = 0; i < inst.flies.length; i++) Fly.isOnHero(inst.flies[i]) && on++
  inst.flyOnFor = on === inst.flyOn ? inst.flyOnFor + dt : 0
  inst.flyOn = on
  r.full = on > 0 && (on >= Math.ceil(inst.flies.length * FLY_LIFT_SHARE) || (on >= FLY_LIFT_LEAST && inst.flyOnFor >= FLY_LIFT_WAIT))
  return r
}
//
// The hero luring the flies after him (see LURE_BRAVE): muddy, in their
// zone, out of the pool's water, not carried — null: he does not.
//
function heroLure(inst, hero) {
  const zone = Layout.FLY_ZONE
  const pull = Math.min(1, Mud.lureShare(inst.mud) / LURE_FULL)
  if (!hero || pull <= 0 || FlyLift.isOn(inst.lift) || !shows(inst, Layers.LAYER.FLIES)) return null
  if (hero.x < zone.x1 || hero.x > zone.x2 || hero.y < zone.y1 || hero.y > zone.y2 || Pool.holds(inst.pool, hero.x, hero.y + Layout.HERO_FEET_DY)) return null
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
  for (let i = 0; i < eco.lice.length && shows(inst, Layers.LAYER.LOUSE); i++) eco.lice[i].live && eco.lice[i].den < 0 && addThreat(inst, eco.lice[i].x, eco.lice[i].y, FLY_FEAR.louse * bold)
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && addThreat(inst, inst.runners[i].pos.x, inst.runners[i].pos.y, FLY_FEAR.runner * bold)
  inst.haggy.visible && shows(inst, Layers.LAYER.HAGGY) && addThreat(inst, inst.haggy.body.x, inst.haggy.body.y, FLY_FEAR.beast)
  for (let i = 0; i < inst.hoppers.length && shows(inst, Layers.LAYER.HOPPERS); i++) Hopper.isAbout(inst.hoppers[i]) && addThreat(inst, inst.hoppers[i].x, inst.hoppers[i].y, FLY_FEAR.hopper * bold)
  for (let i = 0; i < inst.striders.length && shows(inst, Layers.LAYER.STRIDERS); i++) addThreat(inst, inst.striders[i].x, inst.striders[i].y, FLY_FEAR.strider * bold)
  shows(inst, Layers.LAYER.SLUG) && addThreat(inst, inst.slug.head, inst.slug.y, FLY_FEAR.slug * bold)
  for (let i = 0; i < inst.flies.length && shows(inst, Layers.LAYER.FLIES); i++) Fly.isSeen(inst.flies[i]) && addThreat(inst, inst.flies[i].x, inst.flies[i].y, FLY_FEAR.fly * (1 - lured), inst.flies[i])
  return inst.threatCount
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
function drawHoppers(inst) {
  if (!shows(inst, Layers.LAYER.HOPPERS)) return
  const view = inst.drawView
  for (let i = 0; i < inst.hoppers.length; i++) Hopper.onDraw(inst.hoppers[i], view)
}
//
// The grasshoppers glow a little of themselves: each drawn again over the
// dark, HOPPER_GLOW as bright where it hides it wholly, less where some
// light is left (none where it is lit) — no lanterns as the aphids are:
// they light nothing round them.
//
function drawHoppersGlow(inst) {
  if (!shows(inst, Layers.LAYER.HOPPERS) || !inst.darkHides) return
  const view = inst.drawView
  for (let i = 0; i < inst.hoppers.length; i++) {
    const hopper = inst.hoppers[i]
    const share = HOPPER_GLOW * inst.darkHides(hopper.x, hopper.y)
    share > HOPPER_GLOW_LEAST && Hopper.onDrawGlow(hopper, view, share)
  }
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
function heroFocus(inst) {
  const char = inst.heroInst?.character
  if (inst.dead || !char?.exists?.()) return { x: inst.deathX, y: inst.deathY, vy: 0, grounded: false, view: inst.drawView }
  return { x: char.pos.x, y: char.pos.y, vy: char.vel?.y ?? 0, grounded: Boolean(char.isGrounded?.()), view: inst.drawView }
}
//
// The bodies throwing shadows in the dark corridor (Dark): the hero and
// the animals out on the floors there — none of a kind the layers panel
// hides, none in a pool's water (dryShades) — their middles and radii
// (see DARK_BODY; written to out); how many.
//
function darkShades(inst, out) {
  const eco = inst.eco
  const hero = heroPos(inst)
  const view = inst.drawView
  let n = hero ? addShade(out, 0, view, hero.x, hero.y + DARK_HERO.top, hero.x, hero.y + DARK_HERO.bottom, DARK_HERO.r, hero.y + Layout.HERO_FEET_DY) : 0
  shows(inst, Layers.LAYER.HAGGY) && (n = haggyShades(out, n, view, inst.haggy, inst.haggyBody))
  shows(inst, Layers.LAYER.SLUG) && (n = slugShades(out, n, view, inst.slug, inst.slugBody))
  for (let i = 0; i < inst.stalkEyes.length && shows(inst, Layers.LAYER.STALK_EYE); i++) n = eyeShades(out, n, view, inst.stalkEyes[i], inst.stalkEyes[i].eye)
  for (let i = 0; i < inst.shooters.length && shows(inst, Layers.LAYER.STALK_EYE); i++) n = eyeShades(out, n, view, inst.shooters[i], inst.shooters[i].tip)
  for (let i = 0; i < inst.shooters.length && shows(inst, Layers.LAYER.STALK_EYE); i++) n = fangShades(inst, out, n, view, inst.shooters[i])
  for (let i = 0; i < eco.newts.length && shows(inst, Layers.LAYER.BLIND_NEWT); i++) eco.newts[i].live && eco.newts[i].den < 0 && (n = newtShades(out, n, view, eco.newts[i]))
  for (let i = 0; i < eco.lice.length && shows(inst, Layers.LAYER.LOUSE); i++) eco.lice[i].live && eco.lice[i].den < 0 && (n = louseShade(out, n, view, eco.lice[i], inst.louseBody))
  for (let i = 0; i < inst.hoppers.length && shows(inst, Layers.LAYER.HOPPERS); i++) Hopper.isAbout(inst.hoppers[i]) && (n = hopperShade(out, n, view, inst.hoppers[i]))
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && (n = addShade(out, n, view, inst.runners[i].pos.x, inst.runners[i].pos.y, inst.runners[i].pos.x, inst.runners[i].pos.y, DARK_BODY.runner, inst.runners[i].pos.y + DARK_BODY.runner))
  for (let i = 0; i < inst.flies.length && shows(inst, Layers.LAYER.FLIES); i++) n = addShade(out, n, view, inst.flies[i].x, inst.flies[i].y, inst.flies[i].x, inst.flies[i].y, DARK_BODY.fly, null)
  return dryShades(inst, out, lateShade(out, n, view, Stone.shadeOf(inst.stone, inst.stoneBody)))
}
//
// The bodies written (n of them) less those in the muddy pool's or the
// glowing pool's water — what wades or swims there throws no shadow: by
// their feet (the ground under them), or their lowest point for one in
// the air; those left moved to the front of the list; how many.
//
function dryShades(inst, out, n) {
  let m = 0
  for (let i = 0; i < n; i++) {
    const shade = out[i]
    const x = shade.x ?? (shade.ax + shade.bx) * HALF
    const y = shade.foot ?? Math.max(shade.ay, shade.by) + shade.r
    if (Pool.holds(inst.pool, x, y) || GlowPool.holds(inst.glowPool, x, y)) continue
    out[i] = out[m]
    out[m++] = shade
  }
  return m
}
//
// The still things throwing shadows in their own shapes (see DARK_REACH):
// the plants standing up behind the hero (their box's width, from the
// foot up to the box's top) and the big stones (STONE_SPAN of their
// width either way of their middle: some are turned), each painted as it
// is drawn.
//
function stillCasters() {
  const plants = Plants.upright().map(plant => ({ paint: ctx => Plants.paintPlant(ctx, plant), x: plant.x, foot: plant.y, tall: plant.y - plant.box.y1, x1: plant.box.x1, x2: plant.box.x2, group: Dark.STILL_GROUP.PLANTS }))
  const stones = Platform.frontStones().map(stone => {
    const half = Atlas.widthAt(stone.name, stone.h) * STONE_SPAN
    return { paint: ctx => Atlas.drawPiece(ctx, stone.name, stone.x, stone.foot, stone.h, { flip: stone.flip, angle: stone.angle }), x: stone.x, foot: stone.foot, tall: stone.h, x1: stone.x - half, x2: stone.x + half, group: Dark.STILL_GROUP.STONES }
  })
  return [...plants, ...stones]
}
//
// Whether a group of the still things' shadows is shown: the plants'
// while the rock plants are, the stones' always.
//
function stillShown(inst, group) {
  return group !== Dark.STILL_GROUP.PLANTS || shows(inst, Layers.LAYER.ROCK_PLANTS)
}
//
// A thing that mostly lies still written as a shadow's (addShade), marked
// late.
//
function lateShade(out, n, view, body) {
  const m = addShade(out, n, view, body.ax, body.ay, body.bx, body.by, body.r, body.foot)
  m > n && (out[n].late = true)
  return m
}
//
// A stalk-eye's (or a thorn shooter's) shadows, from its foot: its stalk
// from its foot up to its head (`head`: x, y), DARK_EYE_STALK of its
// foot's width round, and its eye (its radius r, if it has one) — both
// from its foot, as one.
//
function eyeShades(out, n, view, eye, head) {
  if (eye.hidden) return n
  const r = eye.wBase * DARK_EYE_STALK
  const tall = eye.y - Math.min(eye.y - r, head.y - (head.r ?? 0))
  const m = addShade(out, n, view, eye.x, eye.y, head.x, head.y, r, eye.y, eye.x, tall)
  return head.r ? addShade(out, m, view, head.x, head.y, head.x, head.y, head.r, eye.y, eye.x, tall) : m
}
//
// A thorn shooter's fangs' shadows: each in the air (or stuck where it
// hit), a stroke along it (ThornShooter.fangBody).
//
function fangShades(inst, out, n, view, shooter) {
  const fangs = ThornShooter.fangs(shooter)
  let m = n
  for (let i = 0; i < fangs.length; i++) {
    const body = ThornShooter.fangBody(shooter, fangs[i], inst.fangBody)
    body && (m = addShade(out, m, view, body.ax, body.ay, body.bx, body.by, body.r, null))
  }
  return m
}
//
// A newt's shadow: its body one stroke after another along its spine
// (DARK_NEWT: from and to as shares of the way from its tail to its head,
// radius px), all from one foot DARK_NEWT_FOOT px under the lowest of
// them, under its middle, stretched as one — one long whole shape.
//
function newtShades(out, n, view, newt) {
  const last = newt.xs.length - 1
  let low = -Infinity
  let top = Infinity
  for (const [from, to, r] of DARK_NEWT) {
    const a = Math.round(from * last)
    const b = Math.round(to * last)
    low = Math.max(low, newt.ys[a] + r, newt.ys[b] + r)
    top = Math.min(top, newt.ys[a] - r, newt.ys[b] - r)
  }
  const foot = low + DARK_NEWT_FOOT
  const x = (newt.xs[0] + newt.xs[last]) * HALF
  let m = n
  for (const [from, to, r] of DARK_NEWT) {
    const a = Math.round(from * last)
    const b = Math.round(to * last)
    m = addShade(out, m, view, newt.xs[a], newt.ys[a], newt.xs[b], newt.ys[b], r, foot, x, foot - top)
  }
  return m
}
//
// The slug's: its body and its eye stalks (Slug.shadesOf, into parts).
//
function slugShades(out, n, view, slug, parts) {
  const count = Slug.shadesOf(slug, parts)
  let m = n
  for (let i = 0; i < count; i++) m = addShade(out, m, view, parts[i].ax, parts[i].ay, parts[i].bx, parts[i].by, parts[i].r, parts[i].foot, parts[i].x, parts[i].tall)
  return m
}
//
// The climber's: its head and its limbs (Haggy.shadesOf, into parts), in
// the air — one body (its head's x and its parts' height shared: the dark,
// short of room, keeps all of it or none, never a limb now and not then).
//
function haggyShades(out, n, view, haggy, parts) {
  const count = Haggy.shadesOf(haggy, parts)
  if (!count) return n
  let top = Infinity
  let low = -Infinity
  for (let i = 0; i < count; i++) {
    top = Math.min(top, parts[i].ay - parts[i].r, parts[i].by - parts[i].r)
    low = Math.max(low, parts[i].ay + parts[i].r, parts[i].by + parts[i].r)
  }
  const x = (parts[0].ax + parts[0].bx) * HALF
  let m = n
  for (let i = 0; i < count; i++) m = addShade(out, m, view, parts[i].ax, parts[i].ay, parts[i].bx, parts[i].by, parts[i].r, null, x, low - top)
  return m
}
//
// A woodlouse's: its shell as it lies (Woodlouse.shadeOf, into body).
//
function louseShade(out, n, view, louse, body) {
  const b = Woodlouse.shadeOf(louse, body)
  return addShade(out, n, view, b.ax, b.ay, b.bx, b.by, b.r, b.foot)
}
//
// A grasshopper's: its body along its heading, DARK_HOPPER_HALF px either
// side of its middle — on a floor from its feet, else on its own.
//
function hopperShade(out, n, view, hopper) {
  const r = DARK_BODY.hopper
  const dx = hopper.hx * DARK_HOPPER_HALF
  const dy = hopper.hy * DARK_HOPPER_HALF
  return addShade(out, n, view, hopper.x - dx, hopper.y - dy, hopper.x + dx, hopper.y + dy, r, Hopper.standsOnFloor(hopper) ? hopper.y + r : null)
}
//
// A body written to out at n — a capsule from (ax, ay) to (bx, by), r
// round, the ground's Y under it (foot: null in the air), the x of its
// feet and its height over them shared by a body's capsules (null: the
// capsule's own) — if there is room and its middle lies in the dark
// corridor (or DARK_REACH px right of it) and in sight (DARK_SEEN px off
// the view at the most: thinner the farther off over the last
// DARK_SEEN_FADE px of that, so a shadow thrown into sight from out there
// thins away, never blinks out); how many are written then.
//
function addShade(out, n, view, ax, ay, bx, by, r, foot, feetX = null, tall = null) {
  const box = Layout.DARK
  const x = (ax + bx) * HALF
  const y = (ay + by) * HALF
  if (n >= out.length || x < box.x1 || x > box.x2 + DARK_REACH || y < box.y1 || y > box.y2) return n
  const off = Math.max(view.left - x, x - view.right, view.top - y, y - view.bottom, 0)
  if (off >= DARK_SEEN) return n
  const shade = out[n]
  shade.ax = ax
  shade.ay = ay
  shade.bx = bx
  shade.by = by
  shade.r = r * Math.min(1, (DARK_SEEN - off) / DARK_SEEN_FADE)
  shade.foot = foot
  shade.x = feetX
  shade.tall = tall
  shade.late = false
  return n + 1
}
//
// The corridor's dark lifted as aphids come over into it, eased at
// DARK_LIFT_EASE a second.
//
function liftDark(inst, dt) {
  inst.darkLift += (darkWant(inst) - inst.darkLift) * Math.min(1, dt * DARK_LIFT_EASE)
}
//
// How much the aphids over in the corridor (left of the chamber's
// stalk-eye's foot) lift its dark: DARK_LIFT a one.
//
function darkWant(inst) {
  let over = 0
  for (let i = 0; i < inst.eco.aphids.length; i++) inst.eco.aphids[i].live && inst.eco.aphids[i].x < Layout.GUARD_EYE_X && over++
  return Math.min(1, over * DARK_LIFT)
}
function heroPos(inst) {
  const char = inst.heroInst?.character
  return inst.dead || inst.drown || !char?.exists?.() ? null : char.pos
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
// them drives them off.
//
function driveSwarm(inst) {
  Swarm.onUpdate(inst.swarm, heroPos(inst), isHeroAirborne(inst))
}
//
// Remembers the last solid platform the hero stood on and where on it
// (respawn point — on a long floor it follows him along every SAFE_STEP
// px, so he never comes back far behind where he fell: written to storage
// only then, or when the platform changes) and the lake's bank he stands
// on.
//
function trackSafeSpot(inst, char) {
  if (!char.isGrounded?.()) return
  const platform = inst.platformByBody.get(char.curPlatform?.())
  if (!platform || platform.moving) return
  trackBank(inst, char.pos.x)
  if (inst.safe?.id === platform.id && Math.abs(inst.safe.x - char.pos.x) < SAFE_STEP) return
  inst.safe = { id: platform.id, x: Math.round(char.pos.x) }
  set(KEY_SAFE_SPOT, inst.safe)
}
//
// The i-th stalk-eye on its spot (Layout.STALK_EYES).
//
function createStalkEye(inst, spot, i, floor, getView) {
  return StalkEye.create({
    k: inst.k,
    ...rootedOn(spot),
    scale: spot.scale,
    seed: spot.seed,
    sleeps: spot.sleeps,
    gentle: spot.gentle,
    watchful: Boolean(spot.guard),
    heedNear: (x, y, r) => preyMotionNear(inst, x, y, r),
    getView,
    motionNear: (x, y, r) => motionNear(inst, x, y, r),
    findSight: (x, y, r, out) => sightOf(inst, i, x, y, r, out),
    findPrey: (x, y, r) => (spot.pit && pitGnawStarted(inst) ? heroNearPit(inst, x, y, r) : stalkEyePrey(inst, x, y, r, spot.guard ?? 0)),
    shapeOf: (prey, out) => coiledShape(inst, prey, out),
    mayTake: prey => mayCoil(inst, prey, i),
    dropFor: spot.pit ? prey => prey === COIL_HERO : null,
    spares: spot.pit ? prey => prey !== COIL_HERO && pitGnawStarted(inst) : null,
    onCatch: prey => onCoilCatch(inst, prey, i),
    onLetGo: prey => onCoilLetGo(inst, prey, i),
    onThrash: strength => onEyeThrash(inst, i, strength),
    groundAt: x => soilTop(floor, x),
    art: Boolean(spot.pit)
  })
}
//
// What a stalk-eye may coil round within r px of a point: the nearest of
// the hero (alive and about, not while he is safe after a respawn), a
// newt, a woodlouse going by and a runner on a top — he comes first no
// more than they do —, else, for one that guards a way (`guard`: the side
// it bars), an aphid walking past it while the way is not open; only on
// its half (one that keeps a side); nothing while the layers panel hides
// the stalk-eyes (nor an animal it hides).
//
function stalkEyePrey(inst, x, y, r, guard) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return null
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  const heroD = hero ? Math.hypot(hero.x - x, hero.y - y) : Infinity
  const runner = runnerNear(inst, x, y, Math.min(r, heroD))
  const near = runner ? Math.hypot(runner.pos.x - x, runner.pos.y - y) : Math.min(r, heroD)
  return Eco.preyNear(inst.eco, x, y, near) ?? runner ?? (heroD <= r ? COIL_HERO : null) ?? (guard ? Eco.aphidNear(inst.eco, x, y, r, guard) : null)
}
//
// The pit's stalk-eye once the woodlice in its pit have begun on its roots
// (pitGnawStarted): it lets the animals be — it goes for the hero alone,
// within r px of a point (as any stalk-eye does: not just come back, nor
// carried; touching it, he is caught all the same, feelTouch).
//
function heroNearPit(inst, x, y, r) {
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  return hero && Math.hypot(hero.x - x, hero.y - y) <= r ? COIL_HERO : null
}
//
// Whether the woodlice in the pit have begun to gnaw its stalk-eye's
// roots (gnawing now, or gnawed at all): from then on that eye strangles
// no animal going by (StalkEye's `spares`).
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
// about, the hero while he may be its prey, an aphid still walking past
// the `i`th one as it guards its way.
//
function mayCoil(inst, prey, i) {
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE) return Woodlouse.isCoilable(prey)
  if (kind === PREY_KIND.APHID) return Aphid.isGoingPast(prey, inst.stalkEyes[i].x, Layout.STALK_EYES[i].guard ?? 0)
  if (kind === PREY_KIND.NEWT) return Newt.isCoilable(prey)
  if (kind === PREY_KIND.RUNNER) return Runner.isAbout(prey)
  return Boolean(Layout.STALK_EYES[i].pit ? heroAtPit(inst) : heroFor(inst, Layers.LAYER.STALK_EYE))
}
//
// What kind of prey a stalk-eye holds: the hero, a woodlouse, an aphid, a
// runner or a newt.
//
function preyKind(inst, prey) {
  if (prey === COIL_HERO) return PREY_KIND.HERO
  if (Eco.isLouse(inst.eco, prey)) return PREY_KIND.LOUSE
  if (Eco.isAphid(inst.eco, prey)) return PREY_KIND.APHID
  return inst.runners.includes(prey) ? PREY_KIND.RUNNER : PREY_KIND.NEWT
}
//
// The prey's body as a stalk-eye's coil lies round it (see COIL_HERO);
// false once it is gone (a newt eaten or gone down a burrow, a woodlouse
// or an aphid taken, a runner hidden, the hero dead of something else
// before it caught him).
//
function coiledShape(inst, prey, out) {
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE) return prey.live && prey.den < 0 && coiledSmall(out, prey.x, prey.y, LOUSE_COIL_HALF, Woodlouse.BALL_R, LOUSE_HOLD, 0) && rollingIn(out, prey)
  if (kind === PREY_KIND.APHID) return prey.live && coiledSmall(out, prey.x, prey.y, APHID_COIL_HALF, APHID_COIL_R, APHID_HOLD, APHID_EYE_UP)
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
  inst.heroPace = paceOf(inst.heroWas, hero, dt)
  inst.haggyPace = paceOf(inst.haggyWas, shows(inst, Layers.LAYER.HAGGY) ? inst.haggy.body : null, dt)
}
//
// The way the hero goes along (see WAY_STEP): a step put elsewhere at
// once (see PACE_SNAP) is none.
//
function noteHeroWay(inst, at) {
  const was = inst.heroWas
  const dx = at && was.ok ? at.x - was.x : 0
  Math.abs(dx) >= WAY_STEP && Math.abs(dx) <= PACE_SNAP && (inst.heroWay = Math.sign(dx))
}
function paceOf(was, at, dt) {
  const step = at && was.ok ? Math.hypot(at.x - was.x, at.y - was.y) : 0
  was.ok = Boolean(at)
  was.x = at ? at.x : was.x
  was.y = at ? at.y : was.y
  return dt > 0 && step <= PACE_SNAP ? step / dt : 0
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
// The nearest of the hero, a newt, a woodlouse, the climber and a runner
// within r px of a point (written to out): what a stalk-eye watches;
// false: none.
//
function sightNear(inst, x, y, r, out) {
  let near = Eco.nearestSeen(inst.eco, x, y, r, out)
  near = nearer(heroPos(inst), x, y, near, out)
  near = nearer(shows(inst, Layers.LAYER.HAGGY) ? inst.haggy.body : null, x, y, near, out)
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && (near = nearer(inst.runners[i].pos, x, y, near, out))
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
  if (kind === PREY_KIND.LOUSE) return catchLouse(inst, prey, eye)
  if (kind === PREY_KIND.APHID) return catchAphid(inst, prey, eye)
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
  Newt.coil(newt, StalkEye.contactsOf(eye, inst.coilSpots), NEWT_SQUEEZE)
  Eco.scareNewts(inst.eco, newt, NEWT_ALARM, eye.x, StalkEye.catchReach(eye))
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), newt.x, newt.y, COIL_HEAR))
}
//
// A runner caught by a stalk-eye: held where it stood, the stalk creaking
// round it.
//
function catchRunner(inst, runner, eye) {
  Runner.coil(runner)
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), runner.pos.x, runner.pos.y, COIL_HEAR))
}
//
// A woodlouse caught by a stalk-eye: a ball at once, the stalk creaking
// round it.
//
function catchLouse(inst, louse, eye) {
  Woodlouse.coil(louse)
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), louse.x, louse.y, COIL_HEAR))
}
//
// An aphid caught by a stalk-eye that guards a way: still in its coil,
// the stalk creaking round it, softly (APHID_STRAIN).
//
function catchAphid(inst, aphid, eye) {
  Aphid.seize(aphid)
  CaveSound.playRopeStrain(inst.caveSound, StalkEye.holdTime(eye), CaveSound.nearOf(heroFocus(inst), aphid.x, aphid.y, COIL_HEAR) * APHID_STRAIN)
}
//
// A stalk-eye lets its prey go, every one back the way it came to it — by
// one that guards a way too, so no animal gets by it: a newt runs off out
// of its reach, a woodlouse is flung off, an aphid thrown, a runner bolts;
// the hero is thrown back (one that guards a way throws him over to the
// side it keeps).
//
function onCoilLetGo(inst, prey, i) {
  const eye = inst.stalkEyes[i]
  const kind = preyKind(inst, prey)
  if (kind === PREY_KIND.LOUSE) return prey.live && Woodlouse.fling(prey, eye.x)
  if (kind === PREY_KIND.APHID) return prey.live && Aphid.toss(prey, eye.x)
  if (kind === PREY_KIND.RUNNER) return prey.coiled && Runner.fling(prey)
  if (kind === PREY_KIND.NEWT) return prey.live && Newt.uncoil(prey, eye.x, inst.eco, StalkEye.catchReach(eye))
  const held = inst.coiledHero
  if (!held) return
  inst.coiledHero = null
  flingHero(inst, held, i)
}
//
// Let go by a stalk-eye, the hero is himself again where it held him and
// flies back the way he came up to it — against the way he last went
// (heroWay; never moved yet: away from its foot); by one that guards a
// way, over to the side it keeps — on from where it held him (see
// THROW_BACK), facing it, no control till he lands.
//
function flingHero(inst, held, i) {
  const eye = inst.stalkEyes[i]
  const side = Layout.STALK_EYES[i].guard || -inst.heroWay || Math.sign(held.x - eye.x) || 1
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.STALK_EYES[i].on)
  const from = side > 0 ? Math.max(eye.x, held.x) : Math.min(eye.x, held.x)
  const to = spotBefore(floor, from, side, THROW_BACK)
  inst.dead = false
  inst.respawnAt = 0
  spawnHero(inst, held)
  const hero = inst.heroInst
  const v = throwTo(held, to, THROW_ARC)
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
  CaveSound.playThrash(inst.caveSound, CaveSound.nearOf(heroFocus(inst), bulb.x, bulb.y, SLUG_HEAR), strength)
}
//
// The slug wrapped round the guarding stalk-eye's eye: it blinds it for
// good, the way past it open (see SLUG_ONTO; at once: kept from before) —
// a wet splat as it lands (SLUG_HEAR px heard).
//
function blindGuard(inst, atOnce) {
  const eye = inst.stalkEyes[inst.guard]
  atOnce || CaveSound.playSplat(inst.caveSound, CaveSound.nearOf(heroFocus(inst), inst.slug.head, inst.slug.y, SLUG_HEAR))
  Slug.cling(inst.slug, out => StalkEye.bulbOf(eye, out), atOnce)
  StalkEye.blind(eye, atOnce)
  Eco.openWay(inst.eco)
  atOnce || set(KEY_GUARD_BLIND, true)
}
//
// The depths' stone: where it was left (kept: KEY_PIT_STONE), else at its
// spot.
//
function createStone(inst) {
  const kept = get(KEY_PIT_STONE, null)
  const stone = Stone.create({ k: inst.k, mouths: Eco.pitMouths(inst.eco), x: typeof kept === 'number' ? kept : undefined })
  inst.stoneSaved = Math.round(stone.x)
  return stone
}
//
// The pit under the depths' stalk-eye this frame: the mouth the stone
// lies in is plugged (the one it has left free again), where it has come
// to rest is kept (written once it lies still somewhere new); the eye and
// its roots wither once the woodlice in the pit have gnawed its root
// through (witherPit).
//
function updatePit(inst) {
  const mouth = Stone.plugging(inst.stone)
  if (mouth !== inst.stoneMouth) {
    inst.stoneMouth >= 0 && Eco.plug(inst.eco, inst.stoneMouth, null)
    mouth >= 0 && Eco.plug(inst.eco, mouth, inst.stone)
    inst.stoneMouth = mouth
  }
  const x = Math.round(inst.stone.x)
  if (Stone.isStill(inst.stone) && x !== inst.stoneSaved) {
    inst.stoneSaved = x
    set(KEY_PIT_STONE, x)
  }
  witherPit(inst)
  soakLice(inst)
}
//
// The glowing pool this frame: its light patches run on, and every
// woodlouse out on the floor with its lower half in its liquid (LOUSE_DIP
// px under its middle) glows from now (Woodlouse.soak) — the lamp the hero
// rolls on before him into the dark past it.
//
function soakLice(inst) {
  GlowPool.onUpdate(inst.glowPool, inst.k.dt())
  const lice = inst.eco.lice
  for (let i = 0; i < lice.length; i++) {
    const louse = lice[i]
    const inside = louse.live && louse.den < 0 && GlowPool.holds(inst.glowPool, louse.x, louse.y + LOUSE_DIP)
    inside && Woodlouse.soak(louse)
    rockGlowPool(inst, louse, inside)
  }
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
// What glows in the dark as a lamp (cave-dark.js): the aphids (none while
// the layers panel hides them) and every woodlouse still glowing of the
// pool — kept in one list, filled anew a frame.
//
function glowersOf(inst) {
  const out = inst.glowers
  out.length = 0
  const aphids = shows(inst, Layers.LAYER.GLOW_APHID) ? inst.eco.aphids : NO_PREY
  for (let i = 0; i < aphids.length; i++) out.push(aphids[i])
  const lice = shows(inst, Layers.LAYER.LOUSE) ? inst.eco.lice : NO_PREY
  for (let i = 0; i < lice.length; i++) lice[i].live && lice[i].lit > 0 && out.push(lice[i])
  return out
}
//
// A woodlouse glowing of the pool: a soft glow round it (LOUSE_GLOW_R px,
// LOUSE_GLOW strong, as far as its light is up) under it (Z_LICE_GLOW: the
// woodlouse itself drawn over it as it is, lit by its own lamp in the
// dark). One coming to the stakes takes its glow behind them
// (Z_LICE_STAKES_GLOW: `behind`) over its last LOUSE_GLOW_IN px to them
// (Eco.stakesDepth), all of it there by the time it goes behind them
// itself: no jump of the light as it rolls in among them, its glow never
// over it. None while the layers panel hides the woodlice.
//
function drawLiceGlow(inst, behind) {
  const lice = shows(inst, Layers.LAYER.LOUSE) ? inst.eco.lice : NO_PREY
  for (let i = 0; i < lice.length; i++) {
    const louse = lice[i]
    if (!louse.live || louse.lit <= 0) continue
    const share = Math.max(0, Math.min(1, 1 + Eco.stakesDepth(inst.eco, louse) / LOUSE_GLOW_IN))
    Glow.drawGlow(inst.k, louse.x, louse.y, LOUSE_GLOW_R, inst.louseGlow, LOUSE_GLOW * louse.lit * (behind ? share : 1 - share))
  }
}
//
// The pit's stalk-eye: from the moment the woodlice gnaw at its roots (the
// first of them at them, not while they gather in the pit and crawl
// there: Eco.isPitGnawing) it thrashes and squeals as the blinded one
// does — the harder the more of them gnaw (Eco.pitPain, StalkEye.suffer:
// its onThrash heard) —, over the last of the gnawing (enough of them
// gnawing to kill it) it is in its throes
// (Eco.isPitDying, StalkEye.convulse); once its root is gnawed
// through it withers (with its roots) over PIT_WITHER s, a dry sigh as it
// begins (WITHER_HEAR px heard); kept gnawed through, it is withered
// already.
//
function witherPit(inst) {
  StalkEye.suffer(inst.stalkEyes[inst.pitEye], Eco.pitPain(inst.eco))
  StalkEye.convulse(inst.stalkEyes[inst.pitEye], Eco.isPitDying(inst.eco))
  if (Eco.pitGnawed(inst.eco) < 1 || inst.pitWither >= 1) return
  if (!inst.pitWithering) {
    inst.pitWithering = true
    const root = rootedOn(Layout.STALK_EYES[inst.pitEye])
    CaveSound.playWither(inst.caveSound, CaveSound.nearOf(heroFocus(inst), root.x, root.y, WITHER_HEAR))
  }
  dryPit(inst, Math.min(1, inst.pitWither + inst.k.dt() / PIT_WITHER))
}
function dryPit(inst, share) {
  inst.pitWither = share
  StalkEye.setDry(inst.stalkEyes[inst.pitEye], share)
  StalkRoots.setDry(inst.rootNet, StalkRoots.DRIES.PIT, share)
  PitRoots.setDry(inst.pitRoots, share)
}
//
// A woodlouse in the pit bites a piece off its stalk-eye's roots: gone
// from them there, the eye twitching (the crunching is each woodlouse's
// own: onPitGnaw).
//
function onPitBite(inst, x, y) {
  PitRoots.bite(inst.pitRoots, x, y)
  StalkEye.rootBitten(inst.stalkEyes[inst.pitEye])
}
//
// A woodlouse in the pit crunches at the roots, at its mouth (each in its
// own time: as many crunching as gnaw there).
//
function onPitGnaw(inst, x, y) {
  const strength = GNAW_CRUNCH + Math.random() * GNAW_CRUNCH_RANGE
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * GNAW_LOUD
  CaveSound.playCrunch(inst.caveSound, near, strength, HaggyPrey.crunchTime(strength), false)
}
//
// A woodlouse in the pit chews at the roots at its mouth (at every dip of
// its head: each to its own tempo), a soft rasp GNAW_LOUD of a newt's
// crunch near.
//
function onPitChew(inst, x, y) {
  CaveSound.playGnaw(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * GNAW_LOUD)
}
//
// The woodlice in the pit have gnawed its stalk-eye's roots through: it
// is dead for good (kept).
//
function onPitGnawed(inst) {
  if (inst.pitDry) return
  inst.pitDry = true
  set(KEY_PIT_DRY, true)
}
//
// The depths' stone moved on by a frame, after the hero's own move:
// walking into its side on the ground he pushes it on before him, else
// (in the air) it stops him (Stone.update) — set back as off a wall,
// before he is drawn. A move longer than STONE_LEAP px (a respawn) is no
// step into it.
//
function pushStone(inst, char) {
  const x = char.pos.x
  const from = inst.stoneFrom ?? x
  const feet = char.pos.y + Layout.HERO_FEET_DY
  const inPlay = !inst.drown && !inst.dead && !inst.inTrumpet && char.has('body') && Math.abs(x - from) <= STONE_LEAP
  const grounded = inPlay && (inst.rodeStep || char.isGrounded())
  const hero = inPlay ? { fromX: from, x, fromFeet: inst.stoneFromFeet ?? feet, feet, half: SIDE_HALF, grounded, on: grounded && inst.stepPlatform === inst.stone.line } : null
  const back = Stone.update(inst.stone, inst.k.dt(), hero)
  back && moveBack(inst, char, back)
  inst.stoneFrom = char.pos.x
  inst.stoneFromFeet = char.pos.y + Layout.HERO_FEET_DY
  trudge(inst)
}
//
// The frame rate watched for the dark's light-weight look (see LITE_FPS):
// turned on for good once the device has fallen behind long enough.
//
function watchFrameRate(inst) {
  const lite = inst.lite
  const dt = inst.k.dt()
  if (lite.on || lite.manual || dt > LITE_LONG_DT || !shows(inst, Layers.LAYER.DARK)) return
  if ((lite.settle -= dt) > 0) return
  lite.frames++
  lite.time += dt
  if (lite.time < LITE_WINDOW) return
  lite.slow = lite.frames / lite.time < LITE_FPS ? lite.slow + 1 : 0
  lite.frames = 0
  lite.time = 0
  if (lite.slow < LITE_WINDOWS) return
  lite.on = true
  Dark.setLite(inst.dark, true)
  set(KEY_DARK_LITE, true)
  Layers.tick(inst.layers, Layers.LAYER.SHADOWS, false)
}
//
// The shadows shown or taken away by hand (the layers panel's box).
//
function setShadows(inst, on) {
  const lite = inst.lite
  if (on === !lite.on) return
  lite.on = !on
  lite.manual = true
  Dark.setLite(inst.dark, !on)
  set(KEY_DARK_LITE, !on)
}
//
// No hero this frame (dead, eaten, gone): the stone slides to a stop by
// itself, its grinding dies away with it — pushed as he died, it went on
// grinding for good (his own update, that moves it, runs no more).
//
function restStone(inst) {
  Stone.update(inst.stone, inst.k.dt(), null)
  inst.stoneFrom = null
  inst.stoneFromFeet = null
  trudge(inst)
}
//
// The hero slowed while he pushes the stone (see PUSH_PACE), and the stone
// grinding over the soil as it goes.
//
function trudge(inst) {
  const dt = inst.k.dt()
  const want = inst.stone.pushed ? PUSH_PACE : 1
  inst.pushPace += (want - inst.pushPace) * (1 - Math.exp(-PUSH_PACE_EASE * dt))
  Hero.setPace(inst.heroInst, inst.pushPace)
  const stone = inst.stone
  CaveSound.setScrape(inst.caveSound, Math.min(1, Math.abs(stone.vx) / SCRAPE_FULL), CaveSound.nearOf(heroFocus(inst), stone.x, stone.foot, SCRAPE_HEAR))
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
  const root = rootedOn(spot)
  CaveSound.playWither(inst.caveSound, CaveSound.nearOf(heroFocus(inst), root.x, root.y, WITHER_HEAR))
  keepWithered(inst)
}
//
// What is about a thorn shooter within r px of a point, nearest first
// (written to out, as many as it holds: each one's middle, pace along —
// the hero's —, how far, what it is and whether it is the hero): the hero
// (not while he is safe after a respawn), the newts and the woodlice out
// in the cave, the runners — never an aphid; how many.
//
function shooterAround(inst, x, y, r, out) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return 0
  let n = 0
  const beings = Eco.beings(inst.eco)
  for (let i = 0; i < beings.length; i++) beings[i].at && (n = keepNearest(out, n, x, y, r, beings[i].at, 0, beings[i].prey.animal))
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && (n = keepNearest(out, n, x, y, r, inst.runners[i].pos, 0, inst.runners[i]))
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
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
// and what it aims at).
//
function clearBetween(x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1)
  return d === 0 || !Surface.raycast(x1, y1, (x2 - x1) / d, (y2 - y1) / d, d)
}
//
// A thorn's tip at a point: what it hits there (see THORN_HIT_HALF);
// true: it hit something.
//
function thornStrike(inst, x, y) {
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  if (hero && Math.abs(x - hero.x) <= THORN_HIT_HALF && y >= hero.y - THORN_HIT_UP && y <= hero.y + Layout.HERO_FEET_DY) {
    killHero(inst)
    return true
  }
  const animal = Eco.beings(inst.eco).find(slot => slot.at && Math.hypot(slot.at.x - x, slot.at.y - y) <= slot.r + THORN_HIT_R)?.prey.animal
  animal && (Eco.isLouse(inst.eco, animal) ? Woodlouse.fling(animal, x) : Newt.sting(animal, x, inst.eco, THORN_SCARE))
  const runner = animal ? null : runnerNear(inst, x, y, RUNNER_TOUCH_R + THORN_HIT_R)
  runner && Runner.startle(runner, { x, y })
  const hit = Boolean(animal || runner)
  hit && onThornSound(inst, x, y, false)
  return hit
}
//
// A thorn shooter's shot (`shot`) or a thorn going in at a point, heard
// as near as it is.
//
function onThornSound(inst, x, y, shot) {
  if (!shows(inst, Layers.LAYER.STALK_EYE)) return
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR)
  shot ? CaveSound.playThornShot(inst.caveSound, near) : CaveSound.playThornHit(inst.caveSound, near)
}
//
// Killed out on the ground, he comes back a little earlier along the
// level's track than where he died (see RESPAWN_BACK) — killed in the dark
// corridor past the chamber's stalk-eye, by that stalk-eye's mound
// (darkComeback).
//
function respawnBehind(inst) {
  const s = Track.along(inst.track, inst.deathX, inst.deathY)
  const last = inst.comeback
  const back = last && s >= last.s ? Math.max(RESPAWN_LEAST, Math.min(RESPAWN_BACK, s - last.s)) : RESPAWN_BACK
  const spot = darkComeback(inst, s) ?? comebackSpot(inst, s, Math.max(0, s - back))
  if (!spot) return
  inst.comeback = { s: spot.s }
  inst.safe = { id: spot.floor.id, x: Math.round(spot.x) }
  set(KEY_SAFE_SPOT, inst.safe)
}
//
// Killed in the dark corridor past the chamber's stalk-eye
// (Layout.DARK_CORRIDOR), he comes back at once by its mound on the
// corridor's side of it (its comebackX: the aphids come over light him
// there, not back in the dark) — when that lies behind where he died.
//
function darkComeback(inst, s) {
  const box = Layout.DARK_CORRIDOR
  if (inst.deathX < box.x1 || inst.deathX > box.x2 || inst.deathY < box.y1 || inst.deathY > box.y2) return null
  const floor = Layout.PLATFORMS.find(p => p.id === box.on)
  const at = Track.along(inst.track, box.comebackX, Layout.topAt(floor, box.comebackX))
  return at < s ? comebackSpot(inst, s, at) : null
}
//
// The first spot he may come back at `from` px along the track: back
// along it toward the start (as far as RESPAWN_SEARCH px), else on toward
// where he died (`s`).
//
function comebackSpot(inst, s, from) {
  for (let d = 0; d <= RESPAWN_SEARCH && from - d >= 0; d += RESPAWN_STEP) {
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
// off its ends — null in the lake or the pool, or by a guarding stalk-eye
// (see RESPAWN_BACK) or the living one over the depths' pit (within
// PIT_EYE_CLEAR px of its foot: past its reach).
//
function spotAlong(inst, at) {
  const p = Track.pointAt(inst.track, at, inst.trackAt)
  const floor = floorNear(p.x, p.y)
  if (!floor) return null
  const x = Math.max(floor.x1 + RESPAWN_EDGE, Math.min(floor.x2 - RESPAWN_EDGE, p.x))
  const pose = Ground.standPoseOn(floor, x)
  if (Layout.isInLake(pose.x, pose.y) || inPool(floor, x) || nearGuard(inst, floor, x)) return null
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
function nearGuard(inst, floor, x) {
  return Layout.STALK_EYES.some((eye, i) => (eye.guard || eye.pit) && eye.on === floor.id && !StalkEye.isBlind(inst.stalkEyes[i]) && Math.abs(x - eye.x) < (eye.guard ? THROW_BACK : PIT_EYE_CLEAR))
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
function drawCoiledHero(inst, over = null) {
  const held = inst.coiledHero
  const hero = inst.heroInst
  const sprite = hero && `${hero.spritePrefix}_closed`
  if (!held || !sprite || !inst.k.getSprite(sprite)) return
  const k = inst.k
  const squeeze = StalkEye.squeezeOf(inst.stalkEyes[held.eye])
  k.pushTransform()
  k.pushTranslate(k.vec2(held.x + (Math.random() * 2 - 1) * HERO_COIL_SHAKE * squeeze, held.y))
  BittenHero.drawDented(inst.bittenHero, sprite, HERO_COIL_DY, PINCH * squeeze, 0, Hero.HERO_FEET_OFFSET_Y, false, over ?? Mud.lookOf(inst.mud, held.y))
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
  inst.glowFor = 0
  inst.deathX = char.pos.x
  inst.deathY = char.pos.y
  inst.lakeDeath = inst.deathX >= Layout.LAKE_X1 && inst.deathX <= Layout.LAKE_X2 && inst.deathY < Layout.PASSAGE_TOP_Y
  inst.lakeDeath || respawnBehind(inst)
  backX !== null && comeBackAt(inst, backX)
  inst.respawnAt = k.time() + RESPAWN_DELAY
  hero.controllable = false
  hero.isDying = true
  char.exists() && k.destroy(char)
  hero.character = null
  releaseGamePhysicalKeys()
  k.shake(DEATH_SHAKE)
  burstHero(inst, inst.deathX, inst.deathY)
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
// sound — but not in the pool's water (his feet in it: he is under it):
// there he is just gone, a ring on the water over him.
//
function burstHero(inst, x, y) {
  if (Pool.holds(inst.pool, x, y + Layout.HERO_FEET_DY)) return Pool.disturb(inst.pool, x, POOL_LAND_WAVE)
  CaveSound.playSparkBurst(inst.caveSound)
  DeathFireflies.burst(inst.deathFlies, x, y, DEATH_BURST_COUNT)
}
//
// Falling into the lake: controls off, no gravity, a splash, the calm
// pose; the hero then sinks at a slow steady speed (the hero module moves
// him to his sink point and hides his own picture; drawDrowningHero draws
// him under the water, behind the soil).
//
function startDrown(inst, char) {
  const hero = inst.heroInst
  dropLift(inst)
  hero.controllable = false
  hero.controlsDisabled = true
  hero.isDying = true
  hero.isSubmerging = true
  Hero.enterCalmPose(hero)
  Hero.applyCalmIdleSprite(hero)
  char.gravityScale = 0
  char.vel.x = 0
  char.vel.y = 0
  //
  // No body while he sinks: against the bowl's steep side by a bank its
  // collision kept pushing him back out, so he sank in jerks.
  //
  char.has('body') && char.unuse('body')
  inst.drown = { t: 0, x: Math.round(char.pos.x), y: char.pos.y, speed: drownSpeed(inst, char) }
  inst.lakeDeath = true
  hero.drownSinkX = inst.drown.x
  hero.drownSinkY = inst.drown.y
  releaseGamePhysicalKeys()
  Sound.playWaterStepsOnce(inst.sfx, WATER_STEPS_VOLUME)
  CaveLake.disturb(inst.lake, char.pos.x, HERO_FALL_WAVE)
  StriderBridge.breakUp(inst.bridge)
  inst.striders.forEach(strider => Strider.startle(strider, char.pos.x))
  inst.fish.forEach(fish => Fish.startle(fish, char.pos.x))
}
function updateDrown(inst) {
  const d = inst.drown
  const hero = inst.heroInst
  d.t += inst.k.dt()
  inst.drownLook = Hero.panicSprite(hero, inst.k.dt())
  inst.drownShake = Hero.panicShake(hero, inst.k.dt())
  const was = hero.drownSinkY
  hero.drownSinkY = d.y + d.speed * d.t
  if (takenSinking(inst, was)) return
  const top = hero.drownSinkY - Hero.HERO_BAKE_SPRITE_SIZE * HALF
  const bed = CaveLake.bedTopAt(inst.lake, d.x)
  if (top < bed && d.t < DROWN_MAX_TIME) return
  const char = hero.character
  inst.deathX = d.x
  inst.deathY = d.y
  char?.exists?.() && inst.k.destroy(char)
  hero.character = null
  inst.drown = null
  inst.dead = true
  inst.respawnAt = inst.k.time() + DROWN_RESPAWN_DELAY
  inst.k.shake(DEATH_SHAKE)
}
//
// The sinking hero comes down on the trumpeter's rim under the water (it
// rises to meet him, see watchHero), his feet through it where its mouth
// can lean to (wasY: his middle a frame ago): it has him — he drowns no
// more, his body back, his eyes open; it holds him as one dropped into it
// from over the water.
//
function takenSinking(inst, wasY) {
  const hero = inst.heroInst
  const char = hero.character
  const d = inst.drown
  const feet = hero.drownSinkY + Layout.HERO_FEET_DY
  if (!char?.exists?.() || !shows(inst, Layers.LAYER.TRUMPET) || !Trumpet.takes(inst.trumpet, d.x, feet, wasY + Layout.HERO_FEET_DY)) return false
  inst.drown = null
  inst.lakeDeath = false
  hero.isDying = false
  hero.controllable = true
  Hero.setEyesClosed(hero, false)
  char.use(inst.k.body())
  char.moveTo(d.x, hero.drownSinkY)
  grabByTrumpet(inst, char)
  return true
}
//
// How fast the hero sinks from where he fell in (see DROWN_MAX_TIME): his
// top has the way down to the lake bed under him to go.
//
function drownSpeed(inst, char) {
  const top = char.pos.y - Hero.HERO_BAKE_SPRITE_SIZE * HALF
  const bed = CaveLake.bedTopAt(inst.lake, Math.round(char.pos.x))
  return Math.max(DROWN_SINK_SPEED, (bed - top) / DROWN_MAX_TIME)
}
//
// The sinking hero: his idle picture, his eyes darting about in a panic
// (Hero.panicSprite), trembling (Hero.panicShake), on his legs standing as
// in idle, whole, behind the soil (the lake bed hides what of him has
// gone into it) and under the water.
//
function drawDrowningHero(inst) {
  const hero = inst.heroInst
  const char = hero?.character
  if (!inst.drown || !char?.exists?.()) return
  const k = inst.k
  const sprite = inst.drownLook ?? `${hero.spritePrefix}_closed`
  if (!k.getSprite(sprite)) return
  const x = char.pos.x + (inst.drownShake?.x ?? 0)
  const y = char.pos.y + (inst.drownShake?.y ?? 0)
  inst.drownLegs ??= Hero.createStandLegs(k)
  Hero.drawStandingHero(k, inst.drownLegs, { x, y, sprite, flipX: char.flipX, groundY: y + Hero.HERO_FEET_OFFSET_Y })
}
function updateRespawn(inst) {
  if (inst.k.time() < inst.respawnAt) return
  const pose = respawnPose(inst)
  inst.lakeDeath = false
  spawnHero(inst, pose)
  Mud.clear(inst.mud)
  startRespawnGrace(inst)
  Eco.clearNewtsAt(inst.eco, pose.x, pose.y + Layout.HERO_FEET_DY, RESPAWN_CLEAR)
  Fireflies.burst(inst.fireflies, pose.x, pose.y, RESPAWN_BURST_COUNT)
  inst.dead = false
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
// while he is in play (dead, sinking, in the trumpet or held, he comes
// back where the ticked box says when he respawns).
//
function placeHero(inst, spot, on) {
  const char = inst.heroInst?.character
  const free = !inst.dead && !inst.drown && !inst.inTrumpet && Boolean(char?.exists?.())
  inst.heroSpot = on ? spot : null
  if (!free) return
  const pose = spotPose(spot, on)
  spawnHero(inst, pose)
  View.snapTo(inst.view, pose.x, pose.y)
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
  return inst.k.time() < inst.graceUntil
}
//
// Saved safe platform if any (and still a dry spot on it: a save from
// before the layout changed may lie off it or in the lake), else the
// ledge under the roots' hole (where the forest's glimpse of the cave
// showed him land).
//
function startPose(inst) {
  const saved = inst.safe && Layout.PLATFORMS.find(p => p.id === inst.safe.id)
  const pose = saved && inst.safe.x >= saved.x1 && inst.safe.x <= saved.x2 ? Ground.standPoseOn(saved, inst.safe.x) : null
  return pose && !Layout.isInLake(pose.x, pose.y) ? pose : entryPose()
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
// running and holding him).
//
function spawnHero(inst, pose) {
  const k = inst.k
  const prev = inst.heroInst
  Hero.destroy(prev)
  const hero = Hero.create({
    k,
    x: pose.x,
    y: pose.y,
    type: Hero.HEROES.HERO,
    controllable: true,
    sfx: inst.sfx,
    stepSoundScene: SCENE_NAME,
    suppressDust: true,
    suppressFootprints: true,
    airAnimDuringFlicker: true,
    runDuringFlicker: true,
    idleVocalization: null
  })
  hero.onPlayStepSound = h => playHeroStep(inst, h, false)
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
  inst.lifeEye && LevelIndicator.bindEyeHudLookAtHero(inst.lifeEye, hero)
  inst.prevBottom = pose.y + Layout.HERO_FEET_DY
  inst.lastFeet = null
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
// soil ends over it (looked for up from DRIP_LOOK px under the ceiling's
// line) — or, for the hole a vine hangs from (Layout.UPPER_LAKE.vine), the
// vine's tip (Plants.dripVineTip) —, its drops falling to the pool's
// surface over the pool, else to the top of the soil under it (its spot's
// floor).
//
function dripHole(inst, spot) {
  const vine = spot.x === Layout.UPPER_LAKE.vine ? Plants.dripVineTip() : null
  const x = vine ? vine.x : spot.x
  const under = Layout.ceilingBottomAt(x)
  const top = vine ? vine.y : Surface.raycast(x, under + DRIP_LOOK, 0, -1, DRIP_LOOK * 2)?.y ?? under
  const pool = inst.pool
  const floor = x >= pool.x1 && x < pool.x2 ? pool.level : Platform.surfaceAt(Layout.PLATFORMS.find(p => p.id === spot.on), x)
  return { x, top, floor }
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
// The glowing pool's dripping stalactite (GlowPool.dripTipOf): its drops
// falling to the pool's surface.
//
function glowDripHole(inst) {
  const tip = GlowPool.dripTipOf(inst.glowPool)
  return { x: tip.x, top: tip.y, floor: inst.glowPool.y }
}
//
// A step (or a landing) in the pool: a splash, the water rocked at his feet.
//
function wadeStep(inst, x, land) {
  CaveSound.playFishSplash(inst.caveSound, land ? POOL_LAND_SPLASH : POOL_STEP_SPLASH, 1)
  Pool.disturb(inst.pool, x, land ? POOL_LAND_WAVE : POOL_STEP_WAVE)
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
  const wet = Boolean(pos) && Pool.holds(inst.pool, pos.x, pos.y + Layout.HERO_FEET_DY)
  const glowWet = Boolean(pos) && GlowPool.holds(inst.glowPool, pos.x, pos.y + Layout.HERO_FEET_DY - FOOT_IN)
  wet && wadeStep(inst, pos.x, land)
  glowWet && wadeGlowStep(inst, pos.x, land)
  !wet && !glowWet && hero.sfx && CaveSound.playStoneStep(inst.caveSound, land)
  pos && land && Eco.heroLanded(inst.eco, pos.x, pos.y + Layout.HERO_FEET_DY, inst.stepPlatform?.id, inst.airFor)
  pos && land && feelLanding(inst, pos.x, pos.y + Layout.HERO_FEET_DY)
  pos && !land && Eco.heroStepped(inst.eco, pos.x, pos.y + Layout.HERO_FEET_DY, inst.stepPlatform?.id)
  pos && !land && feelStep(inst, pos.x, pos.y + Layout.HERO_FEET_DY)
  inst.stepsInRow = now - inst.stepAt <= HERO_STEP_ROW ? inst.stepsInRow + 1 : 1
  inst.stepAt = now
  land && (inst.landAt = now)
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
  inst.stepSole = k.vec2(0, 0)
}
//
// Keeps the step under the hero on the platforms' walking line: while he
// stands on it, at the line's height under his X — past a still line's
// end (or the depths' stone's, see offLine) (his middle farther off its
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
    // frame and he drowns (updateHero) — parked now, Kaplay would carry
    // him off with it.
    //
    if (inst.stepPlatform.moving && !span && Layout.isInLake(char.pos.x, char.pos.y)) return
    if (inst.stepPlatform.moving && !span) return dropOffStep(inst)
    if (offLine(inst.stepPlatform) && lineY === null && !Ground.walkUnder(char.pos.x, bottom - STEP_UP, bottom + CATCH_TOL)) return dropOffStep(inst)
    const gap = step.pos.y - bottom
    Math.abs(gap) > RIDE_EPS && Math.abs(gap) <= RIDE_SLACK && Hero.shift(inst.heroInst, 0, gap)
    span ? stepOnSpan(inst, span, char.pos.x) : lineY === null || placeStep(step, step.pos.x, restTop(inst, lineY))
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
  setStepSole(inst, 0)
  placeStep(step, hit.x1, hit.platform.moving ? hit.y : restTop(inst, hit.y))
  inst.stepPlatform = hit.platform
  inst.platformByBody.set(step, hit.platform)
  bottom > hit.y + CATCH_EMBED && Hero.shift(inst.heroInst, 0, hit.y + CATCH_EMBED - bottom)
}
//
// Whether he falls off what he stands on once his middle is past its
// line's end: a still line, or a moving one on a narrow foot of its own
// (the depths' stone, see stepOnSpan) — its step under his soles stays at
// its end, and on it he stood out over the air till his hitbox left it.
//
function offLine(p) {
  return !p.moving || p.foot !== undefined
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
// whole px (not freePos: the depths' stone lying still) it rests him on
// one, as still ground does (restTop): a fraction of a px off, he was
// set into it and pushed out again frame by frame — he shivered on it.
// What keeps him on a narrow foot of its own (the depths' round stone:
// its line's `foot`) gets the step only under his soles (SOLE_STEP px
// either side of him, within its span): no flat slab over its rounded
// sides. That sole goes along under him by its area's offset (setStepSole),
// the step itself staying at the span's start — moved there with him,
// Kaplay carried him along with his own step every frame, each step
// longer than the last, and he shot across the stone.
//
function stepOnSpan(inst, span, x) {
  const line = inst.stepPlatform
  const at = Math.max(span.x1, Math.min(span.x2, x))
  const y = Ground.walkOn(line, at)
  if (y === null) return
  const x1 = line.foot === undefined ? span.x1 : Math.max(span.x1, at - SOLE_STEP)
  const x2 = line.foot === undefined ? span.x2 : Math.min(span.x2, at + SOLE_STEP)
  inst.step.width = Math.max(1, x2 - x1)
  setStepSole(inst, x1 - span.x1)
  placeStep(inst.step, span.x1, inst.heroInst.freePos ? y : restTop(inst, y))
}
//
// The step's solid part set `dx` px past its own X (its area's offset; set
// whole, so Kaplay takes the change): what he stands on moved under him
// without moving the step (see stepOnSpan).
//
function setStepSole(inst, dx) {
  if (inst.stepSole.x === dx) return
  inst.stepSole.x = dx
  inst.step.area.offset = inst.stepSole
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
// The hero and the animals out in the cave as they brush the plants (see
// BRUSH): each one's slot (kept, keyed by it) placed anew.
//
function brushersOf(inst) {
  const dt = inst.k.dt()
  const out = inst.brushers
  out.length = 0
  const char = inst.heroInst?.character
  heroPos(inst) && out.push(placeBrusher(inst, inst.heroInst, BRUSH.hero, char.pos.x, char.pos.y + Layout.HERO_FEET_DY, dt))
  Eco.forEachAbout(inst.eco, (animal, kind, x, y) => out.push(placeBrusher(inst, animal, BRUSH[kind], x, y, dt)))
  for (let i = 0; i < inst.hoppers.length; i++) Hopper.isAbout(inst.hoppers[i]) && out.push(placeBrusher(inst, inst.hoppers[i], BRUSH.hopper, inst.hoppers[i].x, inst.hoppers[i].y, dt))
  for (let i = 0; i < inst.runners.length && shows(inst, Layers.LAYER.RUNNERS); i++) Runner.isAbout(inst.runners[i]) && out.push(placeBrusher(inst, inst.runners[i], BRUSH.runner, inst.runners[i].pos.x, inst.runners[i].pos.y, dt))
  if (!inst.haggy.visible || !shows(inst, Layers.LAYER.HAGGY)) return out
  out.push(placeBrusher(inst, inst.haggy, BRUSH.climber, inst.haggy.body.x, inst.haggy.body.y, dt))
  Haggy.forEachHand(inst.haggy, (arm, x, y) => out.push(placeBrusher(inst, arm, BRUSH.climberHand, x, y, dt)))
  return out
}
function placeBrusher(inst, key, box, x, y, dt) {
  inst.brushSlots.has(key) || inst.brushSlots.set(key, { x1: 0, x2: 0, y1: 0, y2: 0, vx: 0, px: x })
  const slot = inst.brushSlots.get(key)
  const dx = x - slot.px
  slot.vx = dt > 0 && Math.abs(dx) <= PACE_SNAP ? dx / dt : 0
  slot.px = x
  slot.x1 = x - box.half
  slot.x2 = x + box.half
  slot.y1 = y - box.up
  slot.y2 = y + box.down
  return slot
}
//
// The hero to the slug (that he comes at it, that he shoves it): his
// middle, his feet, his pace along the way he goes, whether he stands.
//
function slugHero(inst) {
  const char = inst.heroInst?.character
  if (inst.dead || inst.drown || !char?.exists?.()) return null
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
  if (!soilInBand(x + lead, feet) || soilInBand(prevX + lead, feet)) return
  moveBack(inst, char, prevX - x)
  inst.sideX = prevX
}
function soilInBand(x, feet) {
  for (let up = SIDE_FROM; up <= SIDE_TO; up += SIDE_STEP) {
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
  pushStone(inst, char)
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
  if (!p || p.moving || inst.drown || inst.dead || !char.has('body') || (char.vel?.y ?? 0) < 0 || Hero.isTucked(inst.heroInst) || Ground.walkOn(p, char.pos.x) === null) return
  const gap = inst.step.pos.y - (char.pos.y + Hero.feetEdgeDy(inst.heroInst))
  Math.abs(gap) > RIDE_EPS && Math.abs(gap) <= RIDE_SLACK && Hero.shift(inst.heroInst, 0, gap)
}
//
// Run after the hero's own move each frame (his own update, so he is
// never drawn in the rock): back out of a wall's broken face (the side
// walls', the depths' right wall's: Platform.depthsWallX — moveBack; the
// tongue's underside over the prong: Layout.prongWallX),
// and wading, back into the pool's water (see WADE_DEEP) — only while he
// is in play (not sinking in the lake with no body, dead, nor in the
// trumpet). His middle is his X, not his hitbox's (that shifts a few px as
// his sprite's frame changes size, and would nudge him off the wall as he
// stops).
//
function keepOffWalls(inst, char) {
  if (inst.drown || inst.dead || inst.inTrumpet || !char.has('body')) return
  const box = char.worldArea().bbox()
  const half = box.width * HALF
  const mid = char.pos.x
  const top = box.pos.y
  const bottom = top + box.height
  const left = Math.max(Layout.wallFaceOver(-1, top, bottom) - WALL_TOUCH, Layout.prongWallX(mid, top, bottom)) + half
  const right = Math.min(Layout.wallFaceOver(1, top, bottom), Platform.depthsWallX(mid + half, top, bottom)) + WALL_TOUCH - half
  let x = Math.max(left, Math.min(right, mid))
  const pool = inst.pool
  const wading = Boolean(pool) && bottom > pool.level + WADE_DEEP && mid < pool.x2 + half && Pool.holds(pool, Math.min(mid, pool.x2 - 1), bottom)
  wading && (x = Math.min(x, pool.x2 - half - POOL_SIDE_PAD))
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
// not while he rises: a jump taken pressing against the depths' stone was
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
// one he stands on. The pit's eye lets him by never (heroAtPit): just
// come back, or carried by the flies, he is caught all the same, and it
// drops whatever it holds for him (dropFor).
//
function feelTouch(inst) {
  const hero = heroFor(inst, Layers.LAYER.STALK_EYE)
  const any = heroAtPit(inst)
  for (let i = 0; i < inst.stalkEyes.length; i++) {
    const at = Layout.STALK_EYES[i].pit ? any : hero
    at && StalkEye.touches(inst.stalkEyes[i], at.x, at.y, HERO_TOUCH_R) && StalkEye.touchedBy(inst.stalkEyes[i], COIL_HERO)
  }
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
// An aphid walking past a stalk-eye that guards a way, at its foot (see
// APHID_TOUCH_R): it goes for it.
//
function feelAphids(inst) {
  for (let i = 0; i < inst.stalkEyes.length && shows(inst, Layers.LAYER.STALK_EYE); i++) {
    const eye = inst.stalkEyes[i]
    const guard = Layout.STALK_EYES[i].guard ?? 0
    const aphid = guard ? Eco.aphidNear(inst.eco, eye.x, eye.y, APHID_TOUCH_R, guard) : null
    aphid && aphid !== StalkEye.preyOf(eye) && StalkEye.touchedBy(eye, aphid)
  }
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
    newt && (guard && StalkEye.preyOf(eye) ? turnBack(inst, eye, newt, guard) : StalkEye.touchedBy(eye, newt))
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
// it runs back to the side the eye keeps (see SWAT_PACE).
//
function turnBack(inst, eye, newt, side) {
  StalkEye.touched(eye)
  Newt.scare(newt, eye.x, inst.eco, StalkEye.catchReach(eye), newt.x - side * Newt.LENGTH)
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
  Scene.releaseBakeInputs()
  BakeCache.release(scope)
  BakeCache.save(scope)
}
//
// The platform a creature's spot names; the spot with its foot on that
// platform's top.
//
function floorOf(spot) {
  return Layout.PLATFORMS.find(p => p.id === spot.on)
}
function rootedOn(spot) {
  return { x: spot.x, y: Ground.topAt(Layout.PLATFORMS.find(p => p.id === spot.on), spot.x) }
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
function createHud(inst) {
  const k = inst.k
  const win = View.screenRect(inst.view)
  inst.lifeEye = LevelIndicator.create({ k, art: EYE_ART.CAVE, lifeHudPlayfieldRightX: win.x + win.w - EYE_INSET, lifeHudPlayfieldTopY: win.y + EYE_INSET })
  LevelIndicator.bindEyeHudLookAtHero(inst.lifeEye, inst.heroInst)
  LevelIndicator.revealLifeHud(inst.lifeEye)
}
//
// Draw passes: the back wall (its own parallax layer, see
// cave-backdrop.js), the fireflies, the giant and the fish, the drowning
// hero (behind the soil), the terrain (the lake's bowl in it) with the
// lake's algae and the lantern, the see-through water,
// the fish's splashes and the striders on it, the newts and the standing
// plants again over them, the mushroom's fireflies, the low plants in
// front of the hero, the stones in front of him, the walkers' ground
// (the layers panel's red line, over the dark) and the screen frame.
//
function addDrawLayers(inst) {
  const k = inst.k
  k.add([k.z(Z_WORLD), { draw: () => drawWorld(inst) }])
  k.add([k.z(Z_FIREFLIES), { draw: () => drawFireflies(inst) }])
  k.add([k.z(Z_HAGGY), { draw: () => drawHaggy(inst) }])
  k.add([k.z(Z_BLOOD), { draw: () => Eco.onDrawBlood(inst.eco, inst.drawView) }])
  k.add([k.z(Z_HAGGY_BACK), { draw: () => drawHaggyBehind(inst) }])
  k.add([k.z(Z_DROWN_HERO), { draw: () => drawDrowningHero(inst) }])
  k.add([k.z(Z_TERRAIN), { draw: () => drawTerrain(inst) }])
  k.add([k.z(Z_SLUG), { draw: () => shows(inst, Layers.LAYER.SLUG) && Slug.onDraw(inst.slug, inst.drawView) }])
  k.add([k.z(Z_RUNNERS), { draw: () => drawRunners(inst) }])
  k.add([k.z(Z_HOPPERS), { draw: () => drawHoppers(inst) }])
  k.add([k.z(Z_ECO + Z_FLIES_OVER_ECO), { draw: () => drawFlies(inst, Fly.OVER.NONE) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => drawFlies(inst, Fly.OVER.HERO) }])
  k.add([k.z(Z_FRONT_FLIES), { draw: () => drawFlies(inst, Fly.OVER.FRONT) }])
  k.add([k.z(Z_PAVE_BACK), { draw: () => inst.lakeSeen && LakeBed.onDrawBack(k) }])
  k.add([k.z(Z_GIANT), { draw: () => drawGiant(inst) }])
  k.add([k.z(Z_FISH), { draw: () => drawFish(inst) }])
  k.add([k.z(Z_LURKER), { draw: () => drawPads(inst) }])
  k.add([k.z(Z_LURKER), { draw: () => drawTrumpet(inst) }])
  k.add([k.z(Z_TRUMPET_SHINE), { draw: () => inst.lakeSeen && shows(inst, Layers.LAYER.TRUMPET) && Trumpet.onDrawShine(inst.trumpet, inst.drawView) }])
  k.add([k.z(Z_LURKER), { draw: () => drawRosette(inst) }])
  k.add([k.z(Z_LURKER), { draw: () => drawLurker(inst, false) }])
  k.add([k.z(Z_LURKER_PLANTS), { draw: () => lurkerLayer(inst) === Z_LURKER_PLANTS && drawLurker(inst, true) }])
  k.add([k.z(Z_LURKER_OUT), { draw: () => lurkerLayer(inst) === Z_LURKER_OUT && drawLurker(inst, true) }])
  k.add([k.z(Z_LURKER_TOP), { draw: () => lurkerLayer(inst) === Z_LURKER_TOP && drawLurker(inst, true) }])
  k.add([k.z(Z_WATER), { draw: () => inst.lakeSeen && CaveLake.onDraw(inst.lake, inst.drawView) }])
  k.add([k.z(Z_POOL_BED), { draw: () => Pool.onDrawBed(inst.pool, inst.drawView) }])
  k.add([k.z(Z_POOL), { draw: () => Pool.onDraw(inst.pool, inst.drawView) }])
  k.add([k.z(Z_UPPER_BED), { draw: () => UpperLake.onDrawBed(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_UPPER_CHANNELS), { draw: () => UpperLake.onDrawChannels(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_WATER), { draw: () => UpperLake.onDraw(inst.upperLake, inst.drawView) }])
  k.add([k.z(Z_LAKE_SURFACE), { draw: () => drawLakeSurface(inst) }])
  k.add([k.z(Z_ECO), { draw: () => Eco.onDraw(inst.eco, inst.drawView) }])
  k.add([k.z(Z_GLOW_SHROOM), { draw: () => inst.glowShrooms.forEach(GlowShroom.onDraw) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => inst.glowShrooms.forEach(GlowShroom.onDrawGlow) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => UpperLake.onDrawGlow(inst.upperLake) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => Drip.onDrawOver(inst.drip) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => Pool.onDrawGlow(inst.pool) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => drawPulsesOver(inst) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => drawHoppersGlow(inst) }])
  k.add([k.z(Z_STAKES), { draw: () => Stakes.onDraw(inst.stakes) }])
  k.add([k.z(Z_POOL_BED), { draw: () => GlowPool.onDrawBed(inst.glowPool, inst.drawView) }])
  k.add([k.z(Z_HERO_FLIES), { draw: () => Stink.onDraw(inst.stink, inst.drawView) }])
  k.add([k.z(Z_POOL), { draw: () => GlowPool.onDraw(inst.glowPool, inst.drawView) }])
  k.add([k.z(Z_OVER_DARK), { draw: () => GlowPool.onDrawGlow(inst.glowPool) }])
  k.add([k.z(Z_LICE_GLOW), { draw: () => drawLiceGlow(inst, false) }])
  k.add([k.z(Z_LICE_STAKES_GLOW), { draw: () => drawLiceGlow(inst, true) }])
  k.add([k.z(Z_LICE_STAKES), { draw: () => Eco.onDrawAmongStakes(inst.eco, inst.drawView) }])
  k.add([k.z(Z_HERO_SEEN), { draw: () => drawHeroSeen(inst) }])
  k.add([k.z(Z_HERO_SEEN), { draw: () => drawTakenSeen(inst) }])
  k.add([k.z(Z_HERO_SEEN), { draw: () => DeathFireflies.onDrawOver(inst.deathFlies, (x, y) => Math.max(0, HERO_SEEN - Dark.lightAt(inst.dark, x, y))) }])
  k.add([k.z(Z_STONE), { draw: () => Stone.onDraw(inst.stone, inst.drawView) }])
  k.add([k.z(Z_NEWTS), { draw: () => Eco.onDrawNewts(inst.eco, inst.drawView) }])
  k.add([k.z(Z_ROCK_PLANTS), { draw: () => shows(inst, Layers.LAYER.ROCK_PLANTS) && Front.onDraw(inst.front, inst.drawView, Front.FRONT_PART.ROCK_PLANTS) }])
  k.add([k.z(Z_HELD), { draw: () => Eco.onDrawCoiled(inst.eco, inst.drawView) }])
  k.add([k.z(Z_HELD), { draw: () => drawCoiledRunners(inst) }])
  k.add([k.z(Z_HELD), { draw: () => Eco.onDrawBiter(inst.eco, inst.drawView) }])
  k.add([k.z(Z_BITTEN_HERO), { draw: () => drawBittenByNewt(inst) }])
  k.add([k.z(Z_BITTEN_HERO), { draw: () => drawCoiledHero(inst) }])
  k.add([k.z(Z_LIGHTS), { draw: () => drawLights(inst) }])
  k.add([k.z(Z_FRONT_PLANTS), { draw: () => Front.onDraw(inst.front, inst.drawView, Front.FRONT_PART.PLANTS) }])
  k.add([k.z(Z_FRONT), { draw: () => Front.onDraw(inst.front, inst.drawView, Front.FRONT_PART.STONES) }])
  k.add([k.z(Z_RAY), { draw: () => Eco.onDrawRay(inst.eco, inst.drawView) }])
  k.add([k.z(Z_LAYERS), { draw: () => Layers.onDraw(inst.layers) }])
  k.add([k.z(Z_FRAME), { draw: () => View.onDrawFrame(inst.view) }])
}
//
// The hero over the dark (see HERO_SEEN) where it (Dark.lightAt at his
// middle) leaves him less light than that — what of him is in the pool's
// water left as it is (seen through it).
//
function drawHeroSeen(inst) {
  const hero = heroPos(inst)
  if (!hero || !inst.dark || Dark.lightAt(inst.dark, hero.x, hero.y + HERO_MID_DY) >= HERO_SEEN) return
  Hero.drawHeroOver(inst.heroInst, HERO_SEEN, inst.heroHide)
}
//
// The hero something has — a newt's bite on him, a stalk-eye's coil round
// him, the climber's hand — over the dark too, as the live hero is
// (drawHeroSeen): where it leaves him less than HERO_SEEN of his light he
// is drawn again that bright, as he is drawn there under it (the hand's
// fingers stay in the dark: he shows pressed in where they lie on him).
// Left out, he went out the moment he was caught there, and what was done
// to him was not seen.
//
function drawTakenSeen(inst) {
  const hero = inst.heroInst
  const held = inst.heldSeen
  const on = held.on
  held.on = false
  if (!hero || !inst.dark) return
  const sprite = `${hero.spritePrefix}_closed`
  const bitten = BittenHero.spot(inst.bittenHero)
  bitten && isLostInDark(inst, bitten) && BittenHero.onDraw(inst.bittenHero, sprite, Hero.overLook(hero, HERO_SEEN))
  inst.coiledHero && isLostInDark(inst, inst.coiledHero) && drawCoiledSeen(inst, hero)
  on && isLostInDark(inst, held) && HeldHero.onDraw(inst.heldHero, sprite, held, held.lean, held.claws, Hero.overLook(hero, HERO_SEEN))
}
//
// The hero in a stalk-eye's coil, seen through the dark: he, then the
// coil's near loops and the eye once more — drawn over the dark he would
// cover the stalk that holds him (it lies under the dark), and nothing
// was seen to squeeze him.
//
function drawCoiledSeen(inst, hero) {
  drawCoiledHero(inst, Hero.overLook(hero, HERO_SEEN))
  StalkEye.onDrawOverPrey(inst.stalkEyes[inst.coiledHero.eye])
}
//
// Whether the dark leaves the hero, his middle at a point, less than
// HERO_SEEN of his light.
//
function isLostInDark(inst, at) {
  return Dark.lightAt(inst.dark, at.x, at.y + HERO_MID_DY) < HERO_SEEN
}
//
// What the hero drawn over the dark is not drawn in: the pool's water he
// wades in, and the stones and plants in front of him (the rock plants
// while shown) within HERO_HIDE px of his middle — drawn under the dark,
// they ended up behind him there.
//
function drawHeroHide(inst) {
  const hero = heroPos(inst)
  if (!hero) return
  Pool.holds(inst.pool, hero.x, hero.y + Layout.HERO_FEET_DY) && Pool.drawUnder(inst.pool)
  const box = inst.heroHideBox
  box.left = hero.x - HERO_HIDE
  box.right = hero.x + HERO_HIDE
  box.top = hero.y - HERO_HIDE
  box.bottom = hero.y + HERO_HIDE
  Front.onDraw(inst.front, box, Front.FRONT_PART.PLANTS)
  Front.onDraw(inst.front, box, Front.FRONT_PART.STONES)
  shows(inst, Layers.LAYER.ROCK_PLANTS) && Front.onDraw(inst.front, box, Front.FRONT_PART.ROCK_PLANTS)
}
function drawWorld(inst) {
  const view = inst.drawView
  shows(inst, Layers.LAYER.BACKDROP) && Backdrop.onDraw(inst.backdrop, view)
}
function drawTerrain(inst) {
  const view = inst.drawView
  Terrain.onDraw(inst.terrain, view, shows(inst, Layers.LAYER.ROCK_PLANTS))
  inst.lakeSeen && shows(inst, Layers.LAYER.ALGAE) && CaveLake.onDrawAlgae(inst.lake)
  shows(inst, Layers.LAYER.MUSHROOM) && Lantern.onDraw(inst.lantern, view)
  Drip.onDraw(inst.drip)
}
//
// What the layers panel (cave-layers.js) may hide: each drawn only while
// shown.
//
function shows(inst, layer) {
  return Layers.shows(inst.layers, layer)
}
//
// The stalk-eyes' roots glowing faintly through the dark
// (StalkRoots.onDrawNetOver), the stalks growing out of them glowing as
// bright (a root does not go dark where it comes out of the ground), the
// slug wrapped round the guarding one's eye as bright as it, and
// the impulses running up the roots, seen through it: drawn again over it,
// as much as it hides each (StalkRoots.onDrawOver).
//
function drawPulsesOver(inst) {
  StalkRoots.onDrawNetOver(inst.rootNet, inst.darkHides)
  const glow = StalkRoots.glowNow(inst.rootNet)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.onDrawGlow(inst.stalkEyes[i], inst.darkHides, glow)
  drawSlugLit(inst)
  for (let i = 0; i < inst.stalkRoots.length; i++) StalkRoots.onDrawOver(inst.stalkRoots[i], inst.darkHides)
}
//
// The slug wrapped round the guarding stalk-eye's eye: drawn over the dark
// again over that eye, as bright as the eye is drawn there.
//
function drawSlugLit(inst) {
  const eye = inst.stalkEyes[inst.guard]
  if (!eye || !Slug.isClinging(inst.slug) || !shows(inst, Layers.LAYER.SLUG)) return
  const look = StalkEye.glowLook(eye)
  Slug.onDrawLit(inst.slug, inst.drawView, look.bright, look.seen)
}
function drawHaggy(inst) {
  shows(inst, Layers.LAYER.HAGGY) && Haggy.onDraw(inst.haggy, inst.haggyHeld)
}
function drawHaggyBehind(inst) {
  shows(inst, Layers.LAYER.HAGGY) && Haggy.onDrawBehind(inst.haggy)
}
function drawGiant(inst) {
  inst.lakeSeen && shows(inst, Layers.LAYER.GIANT) && Giant.onDraw(inst.giant, inst.drawView, drawHeldFish)
}
function drawPads(inst) {
  inst.lakeSeen && shows(inst, Layers.LAYER.PADS) && Pads.onDraw(inst.pads, inst.drawView)
}
function drawTrumpet(inst) {
  inst.lakeSeen && shows(inst, Layers.LAYER.TRUMPET) && Trumpet.onDraw(inst.trumpet, inst.drawView, inst.trumpetDraw)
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
  shows(inst, Layers.LAYER.FIREFLIES) && Fireflies.onDrawNest(inst.fireflies, view.top, view.bottom)
  shows(inst, Layers.LAYER.SWARM) && Swarm.onDraw(inst.swarm)
}
//
// The runners: afraid of the hero, of the climber and of the grasshopper
// nearest each (shown, about: nearHopper), now and then leaping for a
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
  inst.runners.forEach(runner => Runner.onUpdate(runner, hero, leaps, Haggy.nearestTo(inst.haggy, runner.pos, inst.beastAt), nearHopper(inst, runner.pos)))
  for (let i = 0; i < inst.runners.length; i++) Runner.stepped(inst.runners[i]) && runnerStep(inst, inst.runners[i])
  updateHaggy(inst, food)
}
//
// The grasshopper nearest a point (written to inst.hopperAt) — of those
// shown and about; null with none.
//
function nearHopper(inst, at) {
  if (!shows(inst, Layers.LAYER.HOPPERS)) return null
  let near = null
  let best = Infinity
  for (let i = 0; i < inst.hoppers.length; i++) {
    const hopper = inst.hoppers[i]
    const d = Hopper.isAbout(hopper) ? Math.hypot(hopper.x - at.x, hopper.y - at.y) : Infinity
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
  CaveSound.playRustle(inst.caveSound, CaveSound.nearOf(heroFocus(inst), runner.pos.x, runner.pos.y, NEWT_STEP_HEAR) * RUNNER_STEP_SOFT)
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
  const eats = shows(inst, Layers.LAYER.HAGGY)
  ctx.prey = eats ? food.prey : NO_PREY
  ctx.onEat = food.onEat
  const now = inst.k.time()
  inst.heroPrey.shake = now - inst.landAt <= HERO_LAND_SHAKE || (inst.stepsInRow >= HERO_TREMOR_STEPS && now - inst.stepAt <= HERO_STEP_ROW)
  inst.heroPrey.always = !Haggy.isEating(inst.haggy)
  const hero = haggyHero(inst)
  inst.heroPrey.felt = inst.heroPrey.always && inst.darkLift < HAGGY_FREE && inHaggyDark(hero)
  HaggyPrey.setBeing(ctx.beings, 0, hero, BEING_HERO_R, inst.heroPrey)
  const runners = eats && shows(inst, Layers.LAYER.RUNNERS)
  for (let i = 0; i < inst.runners.length; i++) HaggyPrey.setBeing(ctx.beings, i + 1, runners && Runner.isAbout(inst.runners[i]) ? inst.runners[i].pos : null, HaggyPrey.RUNNER_R, inst.runnerPrey[i])
  const others = Eco.beings(inst.eco)
  for (let i = 0; i < others.length; i++) HaggyPrey.setBeing(ctx.beings, inst.runners.length + 1 + i, eats ? others[i].at : null, others[i].r, others[i].prey)
  const hoppers = eats && shows(inst, Layers.LAYER.HOPPERS)
  const first = inst.runners.length + 1 + others.length
  for (let i = 0; i < inst.hoppers.length; i++) HaggyPrey.setBeing(ctx.beings, first + i, hoppers && feltHopper(inst, inst.hoppers[i]) ? inst.hoppers[i] : null, HaggyPrey.HOPPER_R, inst.hopperPrey[i])
  ctx.poles.length || inst.stalkEyes.forEach(eye => ctx.poles.push({ pts: eye.reach, live: false, who: eye }))
  for (let i = 0; i < ctx.poles.length; i++) ctx.poles[i].live = shows(inst, Layers.LAYER.STALK_EYE) && !inst.stalkEyes[i].hidden && !StalkEye.preyOf(inst.stalkEyes[i])
  HaggyPrey.onUpdateDare(inst.haggyDare, inst.k.dt(), inst.haggy, inst.runners)
  Haggy.keepWithin(inst.haggy, inst.darkLift >= HAGGY_FREE ? null : Layout.HAGGY_PEN)
  Haggy.rush(inst.haggy, inst.heroPrey.felt)
  Haggy.onUpdate(inst.haggy, ctx)
}
//
// The hero as the climber knows of him: as every creature does — and in
// its dark (darkLift under HAGGY_FREE) carried by the flies too: he flew
// by over it, and it let him; caught, he is dropped by them (takeHero:
// dropLift), and they fly back home to the puddle.
//
function haggyHero(inst) {
  const flown = FlyLift.isOn(inst.lift) && inst.darkLift < HAGGY_FREE && !isRespawnGrace(inst) && shows(inst, Layers.LAYER.HAGGY)
  return flown ? heroPos(inst) : heroFor(inst, Layers.LAYER.HAGGY)
}
//
// Whether the hero is in the climber's own dark (Layout.HAGGY_DARK): while
// it lasts it feels him there wherever he is, still or not.
//
function inHaggyDark(at) {
  const box = Layout.HAGGY_DARK
  return Boolean(at) && at.x >= box.x1 && at.x <= box.x2 && at.y >= box.y1 && at.y <= box.y2
}
//
// Whether a grasshopper is told to the climber: about, and within
// HOPPER_FELT px of its head.
//
function feltHopper(inst, hopper) {
  return Hopper.isAbout(hopper) && Math.hypot(hopper.x - inst.haggy.body.x, hopper.y - inst.haggy.body.y) <= HOPPER_FELT
}
//
// A hand of the climber has caught something: a runner is gone from its
// run (it turns up again after a while), a grasshopper from the cave (it
// turns up at its home, out of sight); the hero is the climber's — out
// of the world, his eyes shut, drawn in its hand till it bites (he comes
// back behind where it took him: respawnBehind — not if he is gone
// already: false, a hand took him a step before in the same frame, its
// steps several a frame on a slow device); a woodlouse or a newt is out
// of the burrows' world.
//
function onHaggySeize(inst, prey) {
  if (prey.kind === Eco.KIND) return Eco.seize(inst.eco, prey)
  if (prey.kind === HaggyPrey.KIND_RUNNER) return Runner.snatch(prey.runner, Runner.backSpot(prey.runner), () => heroPos(inst))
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
  shows(inst, Layers.LAYER.HAGGY) && CaveSound.playGrip(inst.caveSound, HaggyPrey.gripNear(x, y, focus) * CaveSound.muffled(focus, x, y))
  Eco.beastGripped(inst.eco, x, y)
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
// A newt's jaws on what it eats (a runner, a woodlouse's pieces): the
// crackle of the climber's crunch alone (no squashed body under it),
// NEWT_CRUNCH as loud (a small mouth), heard as far as a splash.
//
function onNewtCrunch(inst, x, y, strength) {
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * NEWT_CRUNCH
  CaveSound.playCrunch(inst.caveSound, near, strength, HaggyPrey.crunchTime(strength), false)
}
//
// A falling woodlouse has hit the ground: the same quiet rustle, louder
// the harder it hit.
//
function onLouseThud(inst, x, y, speed) {
  const loud = LOUSE_THUD_SOFT + (1 - LOUSE_THUD_SOFT) * Math.min(1, speed / LOUSE_THUD_FAST)
  CaveSound.playRustle(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, NEWT_STEP_HEAR) * loud)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.thump(inst.stalkEyes[i], x, y, LOUSE_THUMP * loud)
}
//
// A newt's foot has come down: a deep quiet step (deeper than a runner's
// rustle), louder the faster it goes; the stalk-eyes near are on guard.
//
function onNewtStep(inst, x, y, speed) {
  CaveSound.playNewtStep(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, NEWT_STEP_HEAR), speed)
  for (let i = 0; i < inst.stalkEyes.length; i++) StalkEye.alarm(inst.stalkEyes[i], x, y)
}
//
// A newt has bitten another: a small wet bite, heard as far as the
// climber's jaws but FIGHT_LOUD as loud.
//
function onNewtFight(inst, x, y) {
  if (!shows(inst, Layers.LAYER.BLIND_NEWT)) return
  const near = CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR) * HAGGY_BITE_LOUD * FIGHT_LOUD
  CaveSound.playBite(inst.caveSound, near)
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
function onHaggyJaws(inst, prey, strength, x) {
  if (!shows(inst, Layers.LAYER.HAGGY)) return
  const near = CaveSound.nearOf(heroFocus(inst), x, inst.haggy.body.y, SPLASH_HEAR) * HAGGY_BITE_LOUD
  if (prey.kind === PREY_HERO) return CaveSound.playBite(inst.caveSound, near)
  if (prey.kind === Eco.KIND && prey.louse) return CaveSound.playSwamp(inst.caveSound, near * (strength < 1 ? SOFT_CHEW : 1), strength < 1)
  if (prey.kind === Eco.KIND) return CaveSound.playFlesh(inst.caveSound, near * (strength < 1 ? SOFT_CHEW : 1), strength < 1)
  CaveSound.playCrunch(inst.caveSound, near, strength, HaggyPrey.crunchTime(strength), false)
}
//
// The climber's jaws have closed: it has bitten what it holds through
// (a newt bleeds); false once nothing is left: the hero breaks into white fireflies at
// the first bite and comes back soon after; a runner or a grasshopper
// lasts the meal out — its time away starts anew with every bite, so it
// never turns up while it is still being eaten.
//
function onHaggyBite(inst, prey, x, y) {
  if (prey.kind === Eco.KIND) {
    Eco.bitten(inst.eco, prey, x, y)
    return true
  }
  if (prey.kind === HaggyPrey.KIND_RUNNER) {
    Runner.snatch(prey.runner, Runner.backSpot(prey.runner), () => heroPos(inst))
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
  const seen = inst.heldSeen
  seen.on = true
  seen.x = at.x
  seen.y = at.y
  seen.lean = Math.cos(angle / DEG) * HELD_HERO_LEAN
  seen.claws = claws
  HeldHero.onDraw(inst.heldHero, sprite, at, seen.lean, claws)
}
//
// The lurker by the left bank: it hunts the hero on the bank (or sinking
// in the lake near it; not while he is safe after a respawn) and the
// runners about.
//
function updateLurker(inst, dt) {
  const ctx = inst.lurkerCtx
  const char = inst.heroInst?.character
  ctx.hero = heroFor(inst, Layers.LAYER.LURKER)
  ctx.sinking = inst.drown && char?.exists?.() && shows(inst, Layers.LAYER.LURKER) ? char.pos : null
  ctx.giant = Giant.bodyLine(inst.giant)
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
// The lurker caught something (its jaws snap shut): a runner is gone (for
// a while, the snap heard as far as a fish's splash); the hero
// is eaten — its jaws snapping shut on him right by his ears, he is gone
// at once, a lake death (he comes back by the lantern once it has
// swallowed him). Whether it took it: a runner no longer about (caught by
// something else meanwhile, hidden by the layers panel) is a miss.
//
function onLurkerSeize(inst, prey) {
  if (prey.runner) {
    if (!lurkerMayTake(inst, prey.runner)) return false
    const focus = heroFocus(inst)
    shows(inst, Layers.LAYER.LURKER) && CaveSound.playSnap(inst.caveSound, CaveSound.nearOf(focus, prey.runner.pos.x, prey.runner.pos.y, SPLASH_HEAR))
    Runner.snatch(prey.runner, Runner.backSpot(prey.runner), () => heroPos(inst))
    return true
  }
  CaveSound.playSnap(inst.caveSound, 1)
  takeHero(inst, true)
  return true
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
  inst.drown = null
  inst.dead = true
  inst.deathX = char.pos.x
  inst.deathY = char.pos.y
  inst.lakeDeath = lake
  inst.respawnAt = Infinity
  hero.controllable = false
  hero.isDying = true
  char.exists() && inst.k.destroy(char)
  hero.character = null
  releaseGamePhysicalKeys()
  inst.k.shake(DEATH_SHAKE)
}
//
// It has eaten what it caught: the hero's fireflies burst out of its jaws
// (out of the water only; under it he is just gone) and he comes back soon
// after.
//
function onLurkerSwallow(inst, prey, at) {
  if (prey.runner) return
  const surfaceY = CaveLake.surfaceAt(inst.lake, at.x)
  const inWater = at.y > surfaceY
  inWater || CaveSound.playSparkBurst(inst.caveSound)
  inWater || DeathFireflies.burst(inst.deathFlies, at.x, at.y, DEATH_BURST_COUNT, surfaceY)
  inst.deathX = at.x
  inst.deathY = at.y
  inst.respawnAt = inst.k.time() + EATEN_RESPAWN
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
// Whether the hero stands on the depths' stone while it slides on.
//
function ridesStone(inst) {
  const char = inst.heroInst?.character
  return Boolean(char?.exists?.()) && inst.stepPlatform === inst.stone.line && char.curPlatform?.() === inst.step && !Stone.isStill(inst.stone)
}
//
// The strider the hero stands on (on the step laid along its back), or
// null.
//
function ridesStrider(inst) {
  const char = inst.heroInst?.character
  if (!char?.exists?.() || char.curPlatform?.() !== inst.step) return null
  return inst.striders.find(strider => inst.stepPlatform === Strider.line(strider)) ?? null
}
//
// The lurker: all of it behind the soil and under the water's paint
// (its head too while that is under the water); once its head is out, its
// head and what of its neck is out of the water again in front of
// everything on the bank (it never goes behind the bank, its plants or its
// stones; the water's line stays over its neck) — but behind the bank's
// plants while it pounces on a runner among them (as the runner is), and
// under the hero standing on its head.
//
function lurkerLayer(inst) {
  if (!Lurker.isOut(inst.lurker)) return Z_LURKER
  if (Lurker.amongPlants(inst.lurker)) return Z_LURKER_PLANTS
  return ridesLurker(inst) ? Z_LURKER_OUT : Z_LURKER_TOP
}
function drawLurker(inst, over) {
  inst.lakeSeen && shows(inst, Layers.LAYER.LURKER) && Lurker.onDraw(inst.lurker, inst.drawView, (prey, at, angle, size) => (prey.runner ? Runner.drawHeld(prey.runner, at, angle, size) : drawEatenHero(inst, at, angle)), over)
}
//
// The hero stuck in the lurker's jaws (or the climber's hand): his calm
// closed-eyes picture on his dangling legs, turned with what holds him.
//
function drawEatenHero(inst, at, angle, bite = null) {
  const k = inst.k
  const hero = inst.heroInst
  const sprite = hero && `${hero.spritePrefix}_closed`
  if (!sprite || !k.getSprite(sprite)) return
  k.pushTransform()
  k.pushTranslate(k.vec2(at.x, at.y))
  k.pushRotate(angle)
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
  shows(inst, Layers.LAYER.LURKER) && CaveSound.playSnapUnder(inst.caveSound, CaveSound.nearOf(heroFocus(inst), at.x, at.y, SPLASH_HEAR))
}
//
// Its head broke the surface (bursting out, or dragging the hero under):
// a slosh, and everything in the water and on it near there startles.
//
function onLurkerSplash(inst, x) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.LURKER) && CaveSound.playSlosh(inst.caveSound, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR))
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
  return inst.runners.filter(runner => Runner.isAbout(runner) && !runner.below)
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
// made, as many of them under the lake as the level keeps there (the
// last one of the kind that has too many goes); the climber's list of
// bodies laid anew.
//
function setRunnerCount(inst, n) {
  const runners = inst.runners
  while (runners.length > n) {
    const below = runners.filter(runner => runner.below).length > Runner.belowShare(n)
    const at = runners.findLastIndex(runner => Boolean(runner.below) === below)
    runners.splice(at, 1)
    inst.runnerPrey.splice(at, 1)
  }
  while (runners.length < n) {
    const below = runners.filter(runner => runner.below).length < Runner.belowShare(runners.length + 1)
    const runner = Runner.spawn(inst.k, below)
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
  shows(inst, Layers.LAYER.LURKER) && CaveSound.playFishSplash(inst.caveSound, LURKER_DRIP, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR))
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
  releaseGamePhysicalKeys()
  Trumpet.grab(inst.trumpet, char.pos.x, char.pos.y, fall)
  holdInTrumpet(inst)
  onFishSplash(inst, inst.trumpet.x, TRUMPET_GULP, Layers.LAYER.TRUMPET)
}
//
// The trumpeter sees the hero coming down (falling through the air, not
// thrown off it, or sinking in the lake): over it, it comes for him.
//
function watchHero(inst) {
  const hero = inst.heroInst
  const char = hero?.character
  const d = inst.drown
  const shown = shows(inst, Layers.LAYER.TRUMPET)
  if (d) return Trumpet.watch(inst.trumpet, d.x, hero.drownSinkY + Layout.HERO_FEET_DY, shown)
  const falling = !inst.dead && !inst.inTrumpet && !inst.thrown && !FlyLift.isOn(inst.lift) && Boolean(char?.exists?.()) && !char.isGrounded() && char.vel.y > 0
  if (!falling) return Trumpet.watch(inst.trumpet, 0, 0, false)
  Trumpet.watch(inst.trumpet, char.pos.x, char.pos.y + Layout.HERO_FEET_DY, shown)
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
}
//
// The throw from `at` that lands his feet on the ground at x, over an arc
// `arc` px high.
//
function throwTo(at, x, arc) {
  const hit = Ground.walkUnder(x, at.y - LAND_SEARCH, at.y + LAND_SEARCH)
  const y = (hit ? hit.y : at.y) - Layout.HERO_FEET_DY
  const g = CFG.game.gravity
  const apex = Math.min(at.y, y) - arc
  const up = Math.sqrt(2 * g * (at.y - apex))
  const time = up / g + Math.sqrt(2 * (y - apex) / g)
  return { x: (x - at.x) / time, y: -up }
}
//
// Landed after a throw (spat out, flung off): his slide stopped, his
// controls back.
//
function settleThrow(inst, char) {
  if (!char.isGrounded()) return
  char.vel.x = 0
  inst.heroInst.controlsDisabled = false
  inst.thrown = false
}
function drawRunners(inst) {
  if (!shows(inst, Layers.LAYER.RUNNERS)) return
  const view = inst.drawView
  inst.runners.forEach(runner => runner.coiled || Runner.onDraw(runner, view))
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
// NO_PREY): the giant comes in now and then to eat fish; the fish
// hunt every lit firefly (the hall's or the swarm's), all of them going
// for the swarm while it hangs over the water, and flee the hero in the water and
// the giant (its snout, middle and tail); the striders fear everything
// near the lake that moves — the hero (on the bank, over the water or
// sinking in it), the runners, the swarm, a fish near the surface,
// the giant; bubbles rise from the bed (and out of the fish's mouths) now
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
  Giant.onUpdate(inst.giant, { school: inst.fish, headOf: Fish.swimmingHead, canEat: fish && shows(inst, Layers.LAYER.GIANT) ? Fish.isSmall : noEating, middleOf: Fish.middle, onChase: Fish.bolt, onSeize: Fish.seize, onHold: Fish.hold, onEat: Fish.eat, onBreath: (exhale, x) => onGiantBreath(inst, exhale, x) }, dt)
  ctx.threats.length = 0
  inst.drown && hero && ctx.threats.push(hero)
  ctx.giant = Giant.bodyLine(inst.giant)
  inst.fish.forEach(fish => Fish.onUpdate(fish, ctx, dt))
  inst.trumpetCtx.school = fish && shows(inst, Layers.LAYER.TRUMPET) ? inst.fish : NO_PREY
  Trumpet.onUpdate(inst.trumpet, inst.trumpetCtx, dt)
  Bubbles.onUpdate(inst.bubbles, Fish.swimmingMouths(inst.fish, inst.fishMouths), dt)
  const fears = inst.striderFears
  fears.length = 0
  hero && fears.push(hero)
  inst.runners.forEach(runner => fears.push(runner.pos))
  const swarm = Swarm.center(inst.swarm)
  swarm && fears.push(swarm)
  inst.fish.forEach(fish => {
    const head = Fish.surfacePoint(fish)
    head && fears.push(head)
  })
  Giant.fearPoints(inst.giant).forEach(p => fears.push(p))
  const lurker = Lurker.surfacePoint(inst.lurker)
  lurker && fears.push(lurker)
  const ridden = ridesStrider(inst)
  inst.striders.forEach(strider => Strider.bear(strider, strider === ridden ? inst.heroInst.direction || 1 : 0))
  StriderBridge.onUpdate(inst.bridge, ridden, dt)
  inst.striders.forEach(strider => Strider.onUpdate(strider, fears, inst.striders, dt))
}
function noEating() {
  return false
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
  inst.swarm.flies.includes(prey) ? Swarm.eat(inst.swarm, prey) : Fireflies.eat(inst.fireflies, prey, inst.lakeSky)
}
function onGiantBreath(inst, exhale, x) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.GIANT) && CaveSound.playGiantBreath(inst.caveSound, exhale, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, BREATH_HEAR))
}
//
// A bubble popped on the surface: a plip, faded over SPLASH_HEAR px from
// the hero as a splash is.
//
function onBubblePop(inst, x, r) {
  const focus = heroFocus(inst)
  shows(inst, Layers.LAYER.FISH) && CaveSound.playBubble(inst.caveSound, r, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR))
  CaveLake.disturb(inst.lake, x, r * BUBBLE_WAVE)
}
function onFishSplash(inst, x, strength, layer = Layers.LAYER.FISH) {
  const focus = heroFocus(inst)
  shows(inst, layer) && CaveSound.playFishSplash(inst.caveSound, strength, CaveSound.nearOf(focus, x, Layout.LAKE_SURFACE_Y, SPLASH_HEAR))
  CaveLake.disturb(inst.lake, x, strength)
}
//
// A fish in the giant's jaws: only what sticks out of its mouth.
//
function drawHeldFish(fish, view, cut) {
  Fish.onDraw(fish, view, true, cut)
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
// giant's breath, the striders. Shapes and sprites are not mixed: every
// switch between them is one more batch for the GPU.
//
function drawLakeSurface(inst) {
  if (!inst.lakeSeen) return
  const view = inst.drawView
  const striders = shows(inst, Layers.LAYER.STRIDERS)
  shows(inst, Layers.LAYER.FISH) && inst.fish.forEach(fish => Fish.onDrawSplash(fish))
  Bubbles.onDraw(inst.bubbles, view)
  shows(inst, Layers.LAYER.LURKER) && Lurker.onDrawSplash(inst.lurker)
  striders && inst.striders.forEach(strider => Strider.onDrawWater(strider, view))
  shows(inst, Layers.LAYER.PADS) && Pads.onDrawCrown(inst.pads, view)
  shows(inst, Layers.LAYER.GIANT) && Giant.onDrawMist(inst.giant)
  striders && inst.striders.forEach(strider => Strider.onDraw(strider, view))
}
function drawFireflies(inst) {
  const view = inst.drawView
  shows(inst, Layers.LAYER.FIREFLIES) && Fireflies.onDraw(inst.fireflies, view.top, view.bottom)
}
//
// Esc → menu; the level gone on scene leave or native engine teardown (one
// teardown is kept at a time: all of it goes in one); its inhabitants'
// places kept as the page is hidden or closed too.
//
function bindLeave(inst) {
  const k = inst.k
  const keepAll = () => keepInhabitants(inst)
  const leave = () => leaveLevel(inst, keepAll)
  window.addEventListener(PAGE_HIDE, keepAll)
  registerNativeTeardown(leave)
  const back = bindBackToMenuKeys(k, () => goToMenuAfterAssets(k))
  k.onSceneLeave(() => {
    back.cancel()
    leave()
    CanvasBackdrop.clearCanvasBackdrop(k)
  })
}
//
// The layers panel's hooks into the level (cave-layers.js create).
//
function layersCfg(inst) {
  return { k: inst.k, level: inst, onLines: () => setMovingLines(inst), onPlace: (spot, on) => placeHero(inst, spot, on), onCount: (key, n) => setKindCount(inst, key, n), onShadows: on => setShadows(inst, on) }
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
// off and its tap no more listened for, the dark's listening let go of,
// every inhabitant's place kept.
//
function leaveLevel(inst, keepAll) {
  if (inst.gone) return
  inst.gone = true
  CaveSound.stop(inst.caveSound)
  inst.stopLayersTap?.()
  Layers.destroy(inst.layers)
  window.removeEventListener(PAGE_HIDE, keepAll)
  keepInhabitants(inst)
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
// The lines the hero can stand on that move (the lurker's head, the pad
// plant's crown, the striders, the burrows' curled woodlice, the stone)
// — those the
// layers panel shows: one hidden from under him lets him drop
// (rideGround).
//
function setMovingLines(inst) {
  const lines = []
  shows(inst, Layers.LAYER.LURKER) && lines.push(Lurker.topLine(inst.lurker))
  shows(inst, Layers.LAYER.PADS) && lines.push(Pads.crownLine(inst.pads))
  shows(inst, Layers.LAYER.STRIDERS) && lines.push(...inst.striders.map(Strider.line))
  shows(inst, Layers.LAYER.LOUSE) && lines.push(...Eco.standLines(inst.eco))
  lines.push(inst.stone.line)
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
