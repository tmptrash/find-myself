import { CFG } from '../cfg.js'
import { getRGB, isAnyKeyDown } from '../utils/helper.js'
import * as TouchControls from '../utils/touch-controls.js'
import * as HeroPicture from '../utils/hero-picture.js'
import * as WaistedSprite from '../utils/waisted-sprite.js'
import * as HeroLegs from '../utils/hero-legs.js'
import * as HeroAir from '../utils/hero-air.js'
import * as HeroSkin from '../utils/hero-skin.js'
import * as HeroGesture from '../utils/hero-gesture.js'
import * as Sound from '../utils/sound.js'
import * as FadeLayer from '../utils/fade-layer.js'
import { perlin2 } from '../utils/gradient-noise.js'
import { applyForestGameplaySharpBake } from '../sections/forest/utils/forest-focus-depth.js'
import { bindDefaultHeroFootFx, playHeroRunStepFx, playHeroTurnStepFx, playHeroLandFx } from '../utils/hero-foot-fx.js'
//
// Hero frames are cut from the picture sheet (hero-picture.js) into 96 px
// sprites drawn at scale 1, so one sprite pixel is one screen pixel.
//
const SPRITE_SIZE = HeroPicture.FRAME_SIZE
//
// Exported bake dimensions for debug / HUD consumers.
//
export const HERO_BAKE_SPRITE_SIZE = SPRITE_SIZE
//
// Every hero shares one baked frame set under this sprite-name prefix. All
// frames take the gameplay grain with one seed, so swapping frames (or the
// pupils moving) never shimmers the body.
//
export const HERO_SPRITE_PREFIX = 'hero'
const HERO_GRAIN_SEED = 7300
//
// Collision box parameters (in 96x96 local sprite space)
//
const COLLISION_WIDTH = 30
const COLLISION_HEIGHT = 69
const COLLISION_OFFSET_X = 0
//
// Shift collision down so bottom aligns with sprite feet.
// Top edge lowered to avoid collision above hero's head.
//
const COLLISION_OFFSET_Y = 3
const COLLISION_MID = 0.5
//
// Hero parameters — scale 1 since sprites are already at display resolution
//
const HERO_SCALE = 1
//
// Running: the hitbox shows a blank sprite while a pass of its own draws
// the leg-less run body over the live IK legs (hero-legs.js). A foot plants
// RUN_STEPS_PER_CYCLE times per gait cycle. HERO_FEET_OFFSET_Y is the feet
// line below the hero's centre.
//
//
// His shape for what sits on him (shapeNow): its poses, how much of his height his legs are, the row his body ends at, how
// far in from his outline is the outermost place (px), and the row of a body never looked at.
//
const SHAPE = { STAND: 1, RUN: 2, AIR: 3, STILL: 4 }
const SHAPE_LEGS = 0.2
const SHAPE_BOTTOM = HeroPicture.BODY_BOTTOM_Y - 2
const SHAPE_INSET = 1.5
const SHAPE_USUAL = { left: 31, right: 64 }
const RUN_BODY_SPRITE = `${HERO_SPRITE_PREFIX}-run-body`
const RUN_BLANK_SPRITE = `${HERO_SPRITE_PREFIX}-run-blank`
const AIR_BODY_SPRITE = `${HERO_SPRITE_PREFIX}-air-body`
const RUN_STEPS_PER_CYCLE = 2
//
// Blinking (startBlink): the hero's opacity pulses smoothly BLINK_HZ times a
// second down to BLINK_LOW_OPACITY and back — a calm fade, not a flicker.
//
const BLINK_HZ = 2.5
const BLINK_LOW_OPACITY = 0.45
export const HERO_FEET_OFFSET_Y = HeroPicture.FEET_Y - SPRITE_SIZE / 2
//
// Every frame is drawn by the hero's own pass over a blank hitbox sprite, so
// a standing hero can stand on the level's ground line too: the idle body on
// its own live legs (HeroLegs.poseStand, each foot on the surface under it),
// the crouch frames shifted the way a running body is, measured under the
// same two feet (HeroLegs.standShift); both eased at the run's rate from the
// height the body had, so stopping never makes it jump; in the air a crouch
// eases back to the hitbox.
//
//
// Ignore airborne flicker shorter than this — prevents run↔squat loops when
// the hitbox briefly loses contact with a platform mid-stride
//
const MIN_AIR_TIME_FOR_JUMP = 0.06
//
// Jump: in the air he is a body of his own on live legs, moved on every frame
// (hero-air.js). Touching the ground the hero goes straight into idle or the run,
// his body set on the ground at once —
// over LAND_SNAP_FRAMES frames, while his hitbox (grown back to full
// height) settles onto the ground.
//
// Caught with his legs still tucked up (landing near the top of a jump,
// onto a higher platform) he would stand up from the tucked ball to full
// height in one frame. Instead he unfolds over LAND_UNFOLD_SEC — however
// little he was tucked: a short unfold over a slight tuck still read as a
// jerk up — his feet right on the ground (HeroAir.standUp): they never leave
// the platform, only the body straightens. Running on, he does so at once
// instead, his body let down by as much as he was tucked (LAND_SINK_MOST px
// at the most) and up again at LAND_SINK_RATE a second: on a small rock he
// was over it before he had unfolded, and slid across it in one pose. A tuck that lifts the feet less
// than LAND_UNFOLD_MIN_RISE px just snaps.
//
const LAND_SNAP_FRAMES = 2
const NO_SHIFT = { x: 0, y: 0 }
//
// Kaplay drops the platform a body stands on only in its jump(): a jump of
// LET_GO px/s does it (none at all would be taken for the body's full
// jump force), the body's own speed set back right after.
//
const LET_GO = 1
const LAND_UNFOLD_SEC = 0.22
const LAND_UNFOLD_MIN_RISE = 6
const LAND_SINK_MOST = 7
const LAND_SINK_RATE = 11
//
// Come down, he runs on from this phase of the run: the foot that was behind in the air is behind.
//
const LAND_RUN_PHASE = 0.5
const JUMP_SQUASH_TIME = 0.03
const JUMP_CEILING_CLEARANCE = 44
//
// Collision at jump peak: bottom rises (tuck) and the whole box lifts with
// the silhouette. Both ramp smoothly via |vel.y| / takeoff — not a hard snap.
//
const JUMP_COLLISION_MAX_TUCK = 0.42
const JUMP_COLLISION_MAX_LIFT = 20
//
// Ignore a second land collide / ring spawn within this window (guards
// against one-frame grounded flicker from hitbox resize or multi-platform)
//
const LAND_FX_COOLDOWN = 0.2
//
// After a real land, ignore brief ungrounding (log snap / hitbox settle)
// so the crouch→idle sequence cannot restart as a second landing.
//
const POST_LAND_AIR_LOCK = 0.18
//
// Idle eyes: the next look is picked EYE_ANIM_MIN_DELAY..MAX_DELAY s after
// the last (the wait drawn once per look, not anew every frame, which
// shortened it on a faster screen), and the pupils ease toward it at
// EYE_EASE_RATE per second — the 0.1 a frame they took at 60 Hz, now the
// same at any rate.
//
const EYE_ANIM_MIN_DELAY = 1.5
const EYE_ANIM_MAX_DELAY = 3.5
const EYE_EASE_RATE = 6.3
//
// Idle look directions: the pupils wander between straight ahead and
// LOOK_DIRECTIONS points round the eye (every 30°). A look offset shorter
// than LOOK_CENTRE_RADIUS reads as straight ahead, and so does a lookAtPos
// nearer than LOOK_AT_DEAD_ZONE px. A wink (one eye open, ready scene)
// looks left, ahead or right.
//
const LOOK_DIRECTIONS = 12
const LOOK_STEP_RAD = Math.PI * 2 / LOOK_DIRECTIONS
const LOOK_CENTRE_RADIUS = 0.5
const LOOK_AT_DEAD_ZONE = 20
const LOOK_AHEAD = { x: 0, y: 0 }
const LOOK_VECTORS = Array.from({ length: LOOK_DIRECTIONS }, (_, i) => ({ x: Math.cos(i * LOOK_STEP_RAD), y: Math.sin(i * LOOK_STEP_RAD) }))
const LOOK_TARGETS = [LOOK_AHEAD, ...LOOK_VECTORS]
const WINK_SIDES = [-1, 0, 1]
//
// Panic under water (setPanic): his eyes dart about at once (no easing),
// a new way every PANIC_LOOK..+RANGE s — any of the look directions but
// the one they look now; and he trembles — all of him put up to
// PANIC_SHAKE px off his place either way, anew every PANIC_SHAKE_GAP s
// (panicShake; a level drawing him sinking puts him there itself). Running
// in a panic, his eye darts about too: the run body baked with its pupil
// along every RUN_PANIC_EVERY'th look direction (baked once per live k
// the first time he panics: no level pays for it but one he panics in).
//
const RUN_PANIC_EVERY = 2
const RUN_PANIC_LOOKS = LOOK_VECTORS.filter((_, i) => i % RUN_PANIC_EVERY === 0)
const PANIC_LOOK = 0.05
const PANIC_LOOK_RANGE = 0.09
const PANIC_SHAKE = 1
const PANIC_SHAKE_GAP = 0.04
const NO_SHAKE = { x: 0, y: 0 }
//
// Trembling for fear (setTrembling) he goes to and fro as the noise has it, never twice alike: less than TREMBLE.px aside (`up` of that up and
// down), `hz` strokes a second or so, in bouts (`bouts` a second) round `mid` of it that swell and all but die away (to `least`).
//
const TREMBLE = { px: 0.8, up: 0.3, hz: 13, bouts: 1.7, mid: 0.5, least: 0.12 }
const TREMBLE_SEED = { x: 31, y: 32, bout: 33 }
const NOISE_ROW = 0.5
//
// Side on, his pupil goes over to the player (drawRunningHero's `glance`, the
// ready screen) by these pictures of the run body, from nearly ahead of him to
// the middle of his eye.
//
const GLANCE_LOOKS = [0.66, 0.33, 0].map(x => ({ x, y: 0 }))
//
// Told to look at something (setGaze: what winks at him), he looks right at it
// and, turned to it, on at it till he has turned back (gazedAt),
// whatever he does — standing, running, in the air: a live eye, its white and
// its pupil (EYE_SPRITES), is laid over each eye of the picture he is in, its pupil the
// very way the thing lies from his eyes. The pupil goes there from where the picture has it
// (ahead of him, AHEAD, but for a standing one's) and back at GAZE_RATE a second,
// and the picture's own eye shows again once it is within GAZE_NEAR of that. An
// eye going out of sight round his side as he turns is left as it is once under
// GAZE_NARROW of its width. Ahead of him is FAR_AHEAD px off.
//
const EYE_SPRITES = { white: `${HERO_SPRITE_PREFIX}-eye-white`, pupil: `${HERO_SPRITE_PREFIX}-eye-pupil` }
const AHEAD = { x: 0.95, y: 0.05 }
//
// Squinting at what sits between his eyes (`isOnNose`), his pupils are this far down.
//
const NOSE_DOWN = 0.35
const GAZE_RATE = 12
const GAZE_NEAR = 0.12
const GAZE_NARROW = 0.35
const FAR_AHEAD = 1000
//
// A hero drawn less than whole (his opacity under 1: the blink after a
// death) is drawn as one (FadeLayer: whole, then at his opacity) — within
// FADE_HALF of his sprite's size round his middle across and up, as much
// and FADE_DOWN more under it for his legs. Body, legs and their contours
// then fade as one: each drawn at his opacity, where they lay over one
// another the one under showed through (lines across his legs).
// A hero drawn smaller or bigger (drawScale: the menu's) goes the same
// way: whole into a layer at his own size, the layer then laid scaled
// round his middle with its pixels sampled smoothly. His frames scaled by
// the engine are sampled to the nearest pixel, which dropped bits of his
// eyes' rings and of his outline (at 0.63 of his size on a phone held on
// its side his eyes were a few loose dots).
//
const FADE_HALF = SPRITE_SIZE * 0.75
const FADE_DOWN = SPRITE_SIZE * 0.25
//
// The eyes in each baked frame (HeroPicture's spots, by sprite name; none
// in a blank one): a look given u_eyeA and u_eyeB (x, y, radius in the
// frame's px; radius 0: none) leaves them as they are (framedUniform).
//
const eyeSpots = new Map()
const NO_EYES = []
//
// Dozing off (heroes created with `dozes`): standing still on the ground for
// DOZE_DELAY_SEC, the hero first looks straight ahead (DOZE_LOOK_SEC), then
// his lids close slowly over DOZE_CLOSE_SEC through the DOZE_LIDS frames
// (how far each has closed) until his eyes are shut. Any move wakes him.
// All of it takes 1.8 s: the level's hint, swelling up as his lids close
// (dream-bubble.js), comes soon after he stops. While it is up (setDreams)
// his lids go down again as soon as he stands still, and nothing about him
// opens his eyes.
//
const DOZE_DELAY_SEC = 0.8
//
// With something to look at of his own accord (setLookAtPos) he first does so for WATCH_SEC.
//
const WATCH_SEC = 4
const DOZE_LOOK_SEC = 0.25
export const DOZE_CLOSE_SEC = 0.75
const DOZE_LIDS = [0.25, 0.33, 0.41, 0.49, 0.57, 0.65, 0.73, 0.82]
//
// His gestures (hero-gesture.js). Turned side on, standing, he is the run body over
// his standing legs, its eye turned down or up (SIDE_LOOKS), leaning
// round HeroSkin.LEAN_PIVOT_Y (px under his middle: where his legs join it). Every
// frame of him is sampled smoothly (SMOOTH): to the nearest pixel his outline
// came out now one, now two px wide, and wavy aslant. Dizzy, LIGHTS white
// fireflies circle over his head: on a flat ring of LIGHT_RING px round a point LIGHT_UP px over
// his middle, those at its back behind him.
//
const SIDE_LOOKS = {
  down: { x: 0.5, y: 0.86 },
  up: { x: 0.45, y: -0.89 }
}
const DART_LOOKS = [null, ...Object.keys(SIDE_LOOKS)]
const SMOOTH = { singular: true, filter: 'linear' }
const LIGHTS = 6
const LIGHT_UP = 37
const LIGHT_RING = { x: 23, y: 6 }
const LIGHT_TURNS = 0.55
const LIGHT_BOB = 2
const LIGHT_BOB_HZ = 1.7
const LIGHT_CORE = 1.9
const LIGHT_GLOWS = [{ r: 7.5, opacity: 0.14 }, { r: 4.2, opacity: 0.34 }]
//
// Come down from more than FALL_HEIGHTS of his own height he squats down dizzy
// (trackFall), once he has stood FALL_HOLD s where he landed: what throws him
// straight up again (a mushroom's cap) makes him squat nowhere. Put elsewhere
// at once (over FALL_SNAP px in a frame) he has not fallen.
//
const FALL_HEIGHTS = 4
const FALL_HOLD = 0.05
const FALL_SNAP = 120
const SEAT_THROUGH = 0.35
//
// Squatting, he comes through the grass by a shape SEAT_TRIM of his size: the
// blades reach in over the soft rim round him, no gap shows beside it.
//
const SEAT_TRIM = 0.93
const LIGHT_BACK_SHARE = 0.6
//
// Squatting he peers aside with his eyes narrowed: SQUINT_LID of the way shut,
// his pupils SQUINT_X of their travel aside and SQUINT_Y of it down, where they
// show under the lids. A frame for each way (-1, 0, 1).
//
const SQUINT_LID = 0.42
const SQUINT_X = 0.95
const SQUINT_Y = 0.3
const SQUINT_WAYS = [-1, 0, 1]
//
// Afraid, he opens one eye and then the other (HeroGesture.fearEyes), each through frames with its lid so far down (PEEK_LIDS),
// his pupils at what he fears: to one side or the other.
//
const PEEK_LIDS = [0.68, 0.34]
const PEEK_SIDES = [-1, 1]
const PEEK = { ONE: 'one', OTHER: 'other' }

//
// Live Kaplay instances whose hero frames are fully baked. Kaplay's asset
// lookup can outlive a torn-down engine (see engine-switch.js), so
// k.getSprite() alone must not skip loadHeroSprites on a fresh k.
//
const heroFramesBakedFor = new WeakSet()
//
// The run body's colours by the near leg, sampled from its bake per live
// Kaplay instance (the legs' fills take them).
//
const runBodyTonesFor = new WeakMap()
const runPanicFor = new WeakSet()
const glancesFor = new WeakSet()
//
// The idle body's colours over its legs, likewise (each standing leg takes
// those right over it).
//
const idleBodyTonesFor = new WeakMap()
const airBodyTonesFor = new WeakMap()
//
// The same of every picture of him turned (by its sprite's name): his body
// narrows and rounds off over his legs as he turns.
//
const turnBodyTonesFor = new WeakMap()
/**
 * Creates the hero with his full logic setup
 * @param {Object} config - Hero configuration
 * @param {Object} config.k - Kaplay instance
 * @param {number} config.x - X position
 * @param {number} config.y - Y position
 * @param {boolean} [config.controllable=true] - Whether controlled by keyboard
 * @param {Object} [config.sfx] - AudioContext for sound effects
 * @param {boolean} [config.footFx=true] - Built-in step and landing sounds
 * @param {string|null} [config.stepSoundScene=null] - Scene id for step/land SFX routing
 * @param {boolean} [config.airAnimDuringFlicker=false] - Keep jump anim through brief ungrounded flicker
 * @param {boolean} [config.runDuringFlicker=false] - Keep run cycle through brief ungrounded flicker
 * @param {boolean} [config.isStatic=false] - If true, no physics/gravity is applied
 * @param {boolean} [config.fixed=config.isStatic] - If true, position is screen-space (HUD indicators); a static
 *   decorative hero left at its default scrolls with the world instead
 * @param {boolean} [config.dozes=false] - Standing still a while, the hero slowly closes his eyes
 * @param {number} [config.drawScale=1] - Draws the whole hero (body and live legs) this much
 *   smaller or bigger round its centre; the hitbox stays as it is (a menu cursor hero)
 * @returns {Object} Hero instance with character, k, controllable, sfx, and animation state
 */
export function create(config) {
  const {
    k,
    x,
    y,
    controllable = true,
    sfx = null,
    scale = HERO_SCALE,
    drawScale = 1,
    footFx = true,
    stepSoundScene = null,
    airAnimDuringFlicker = false,
    runDuringFlicker = false,
    isStatic = false,      // If true, no physics (for indicators / decorative heroes)
    fixed = isStatic,      // If true, position is screen-space (HUD); defaults to isStatic
    dozes = false          // Standing still a while, the hero dozes off
  } = config
  loadHeroSprites(k)
  //
  // His body's options, kept: Kaplay reads them every frame (setCarried).
  //
  const bodyOpts = {}
  const character = k.add([
    k.sprite(RUN_BLANK_SPRITE),
    k.pos(x, y),
    k.area({
      shape: new k.Rect(
        k.vec2(COLLISION_OFFSET_X, COLLISION_OFFSET_Y),
        COLLISION_WIDTH,
        COLLISION_HEIGHT
      )
    }),
    //
    // fixed() pins the character to screen-space (HUD indicators); a static
    // world hero (e.g. a bonus fragment) skips both fixed() and body() so it
    // scrolls naturally with the camera without being affected by gravity.
    //
    ...(fixed ? [k.fixed()] : (isStatic ? [] : [k.body(bodyOpts)])),
    k.anchor("center"),
    k.opacity(1),
    k.scale(scale),
    k.z(CFG.visual.zIndex.player)
  ])
  const inst = {
    character,
    bodyOpts,
    k,
    drawScale,
    clipOut: null,
    look: null,
    drawFn: null,
    fadeFn: null,
    fadeRect: null,
    controllable,
    fixed,
    sfx,
    footFx,
    footEffectsEnabled: footFx !== false,
    stepSoundScene,
    airAnimDuringFlicker,
    runDuringFlicker,
    spritePrefix: HERO_SPRITE_PREFIX,
    speed: CFG.game.moveSpeed,
    runWay: 0,        // Which way he runs this frame (runStep): -1 left, 1 right, 0 not
    runCarry: 0,      // Fraction of a pixel his last run step left over (runStep)
    jumpForce: config.jumpForce ?? CFG.game.jumpForce,
    direction: 1,
    canJump: true,
    runPhase: 0,      // Gait phase 0..1 while running
    runPoseOn: false, // The run pass draws the body and live legs this frame
    airPoseOn: false, // In the air: his body and live legs as `air` has them (hero-air.js)
    air: HeroAir.create(),
    airLegs: HeroLegs.create(k, airBodyTonesFor.get(k) ?? null, { air: true }),
    airY: 0,          // World Y his hitbox had as he was last posed in the air
    standDy: 0,       // Standing frames' shift onto the ground line (px)
    bodyY: null,      // World Y the body was drawn at last frame
    poseGrounded: false, // On the ground when the body was last posed
    blinkLeft: 0,     // Seconds of blinking left (startBlink)
    dozes,            // Dozes off standing still (see DOZE_DELAY_SEC)
    freePos: false,   // Set by a level while he rides something moving slowly: his position is not rounded to whole pixels
    dozeStill: false, // Stands still on the ground, as dozing off counts it
    dozeT: 0,         // Seconds he has stood still on the ground
    dreams: false,    // A dream's bubble is up over him (setDreams)
    legs: HeroLegs.create(k, runBodyTonesFor.get(k) ?? null),
    standLegs: HeroLegs.create(k, idleBodyTonesFor.get(k) ?? null, { standing: true }),
    standLegsOn: false, // The idle body stands on its live legs this frame
    surfaceCandidates: k.get(CFG.game.platformName, { liveUpdate: true }), // Platforms the leg rays test (kept by the engine as they come and go)
    surfaceRay: null, // Optional (x, fromY, depth) => surface Y | null — a level's ground line for the feet
    isRunning: false,
    jumps: 0,         // Jumps of his own so far (no trampoline's throw)
    wasJumping: false,
    jumpPhase: 'none', // 'squashing', 'jumping', 'none'
    squashTimer: 0,   // Timer for pre-jump squash animation
    isSquashing: false, // Flag for pre-jump squash
    landSnapFrames: 0, // Frames left after touchdown in which the body stands on the ground at once
    landUnfold: 0,    // Tuck share (1 at a jump's top) a hero caught tucked still unfolds from
    landUnfoldFrom: 1, // Tuck share the unfold started at
    landSink: 0,      // How far down his running body still is after a tucked landing (px)
    eyeOffsetX: 0,
    eyeOffsetY: 0,
    targetEyeX: 0,
    targetEyeY: 0,
    eyeTimer: 0,
    eyeWait: EYE_ANIM_MIN_DELAY + Math.random() * (EYE_ANIM_MAX_DELAY - EYE_ANIM_MIN_DELAY), // Seconds till the next idle look
    panic: false,
    isTrembling: false,
    hasGone: false,
    watchedFor: 0,    // How long he has looked at something of his own accord since he stood still (WATCH_SEC)
    panicIn: 0,
    panicDir: -1,
    panicLook: null,
    shake: { x: 0, y: 0 },
    shakeIn: 0,
    trembleT: 0,
    currentEyeSprite: null,
    eyesClosed: false,  // When true, idle uses the closed-eyes sprite (calm)
    //
    // When true with eyesClosed: closed eyes only while standing still;
    // running still uses the normal run cycle (celebration / calm idle look)
    //
    lookAtPos: null,
    gaze: { at: null, last: null, isOn: false, x: 0, y: 0, isOnNose: false, squint: 0 }, // What he looks right at (setGaze), his pupils on their way there
    isUpright: false, // Hangs upright, no jump frames (setUpright)
    isKicking: false, // Treads water as he drowns (setKicking)
    gesture: HeroGesture.create(), // What he does of his own accord standing still, or dizzy
    fall: { top: y, y, landedFor: 0 }, // The highest he has been since he last stood (trackFall)
    isSubmerging: false,  // Forest lake sink — scene drives Y; skip physics/anim pipeline
    isSpawned: false,   // Flag to prevent controls before spawn completes
    invulnerabilityTimer: 0,  // Timer for spawn invulnerability
    isInvulnerable: false,  // Flag for spawn invulnerability
    //
    // Base collision-box params (in local sprite space) cached so the jump
    // leg-tuck can shrink the box from the bottom and restore it on landing.
    //
    collisionBaseOffsetX: COLLISION_OFFSET_X,
    collisionBaseOffsetY: COLLISION_OFFSET_Y,
    collisionBaseWidth: COLLISION_WIDTH,
    collisionBaseHeight: COLLISION_HEIGHT,
    jumpCollisionLift: 0,       // Upward hitbox shift at jump peak (px)
    jumpCollisionTuck: 0,       // 0..1 how far the feet edge has risen this jump
    jumpTakeoffSpeed: 0,        // |vel.y| at leave-ground — scales peak tuck
    airRose: false,             // He has gone up since he left the ground (only then the box tucks)
    landFxCooldown: 0,          // Seconds left before another land FX may fire
    airTime: 0,                 // Seconds continuously airborne (filters platform flicker)
    spawnLandGrace: 0,          // After spawn, ignore settle-fall jump/land for this long
    postLandAirLock: 0,         // After land, ignore brief air flicker (no second crouch)
    carrierGrounded: false,     // Set by a level carrier that pins the hero (counts as ground)
    carrierPinned: false,       // Set by a level carrier that sets his place itself every frame: his run only turns him
    //
    // Head-bonk: full-height collision for the rest of this jump
    //
    jumpCeilingBonk: false,
    controlsDisabled: false,  // Flag to temporarily disable controls during zone transitions
    jumpDisabled: false       // Flag to block only jumping while movement stays free (e.g. intro hints)
  }
  inst.groundAt = surfaceBelow.bind(null, inst)
  //
  // Collision handlers require k.area() — skipped for ambient decorative characters
  //
  character.onCollide?.(CFG.game.platformName, () => onCollisionPlatform(inst))
  character.onUpdate(() => onUpdate(inst))
  //
  // The hero's draw pass at its z (after the hitbox in draw order): when it
  // draws — after every update has moved the hitbox, the level's ground
  // catching a falling hero too — it poses the running legs, or shifts a
  // standing frame onto the ground line, then draws the hero.
  //
  const drawLayer = k.add([
    k.z(CFG.visual.zIndex.player),
    ...(fixed ? [k.fixed()] : []),
    {
      update() {
        tickBlink(inst)
      },
      draw() {
        poseHero(inst, this)
        drawHeroPass(inst)
      }
    }
  ])
  controllable && setupControls(inst)
  controllable && bakeRunPanic(k)
  bindDefaultHeroFootFx(inst, config)
  inst.auxLayers = [drawLayer]

  return inst
}

/**
 * Destroys the hero character and all auxiliary render layers so an in-place
 * respawn never leaks orphaned update/draw objects into the scene tree.
 * @param {Object|null} inst - Hero instance
 */
export function destroy(inst) {
  if (!inst) return
  const { k, character, auxLayers } = inst
  if (character?.exists?.()) k.destroy(character)
  inst.character = null
  if (auxLayers) {
    for (let i = 0; i < auxLayers.length; i++) {
      const layer = auxLayers[i]
      layer?.exists?.() && k.destroy(layer)
    }
    auxLayers.length = 0
  }
}

/**
 * Waits for the hero picture sheet — await once before the first
 * loadHeroSprites() (engine boot).
 * @returns {Promise<void>}
 */
export function loadHeroPicture() {
  return HeroPicture.load()
}

/**
 * Bakes the hero's frames (idle looks, closed eyes, winks, run) into
 * a live Kaplay instance once; every hero shares them.
 * Does nothing until loadHeroPicture() has resolved.
 * @param {Object} k - Kaplay instance
 */
export function loadHeroSprites(k) {
  if (heroFramesBakedFor.has(k)) return
  bakeHeroFrames(k)
  isHeroFrameSetPresentOnK(k) && heroFramesBakedFor.add(k)
}

/**
 * Bakes the run body's glances at the player (drawRunningHero's `glance`) into a
 * live Kaplay instance once: for a scene that has him glance.
 * @param {Object} k - Kaplay instance
 */
export function loadHeroGlances(k) {
  if (glancesFor.has(k)) return
  glancesFor.add(k)
  GLANCE_LOOKS.forEach((look, i) => {
    eyeSpots.set(glanceName(i), HeroPicture.RUN_EYE_SPOTS)
    commitHeroFrame(k, glanceName(i), HeroPicture.bakeRunBodyLooking(look))
  })
}

/**
 * Idle sprite whose pupils look along (x, y): straight ahead when the
 * offset is short, else the nearest of the baked look directions.
 * @param {string} prefix - Hero sprite prefix (HERO_SPRITE_PREFIX)
 * @param {number} x - Look offset X (-1..1, + right)
 * @param {number} y - Look offset Y (-1..1, + down)
 * @returns {string} Sprite name
 */
export function heroLookSpriteName(prefix, x, y) {
  if (Math.hypot(x, y) < LOOK_CENTRE_RADIUS) return `${prefix}_0_0`
  const step = Math.round(Math.atan2(y, x) / LOOK_STEP_RAD)
  return `${prefix}_look_${(step + LOOK_DIRECTIONS) % LOOK_DIRECTIONS}`
}

/**
 * Wink sprite: left eye shut, right eye open looking left (-1), ahead (0)
 * or right (1); a fractional side picks the nearest.
 * @param {string} prefix - Hero sprite prefix (HERO_SPRITE_PREFIX)
 * @param {number} side - Pupil side, -1..1
 * @returns {string} Sprite name
 */
export function heroWinkSpriteName(prefix, side) {
  return `${prefix}_wink_${Math.round(Math.max(-1, Math.min(1, side)))}`
}

/**
 * Panic under water: his eyes dart about (see PANIC_LOOK) and he trembles
 * — standing, or sinking in a lake (the level draws him with panicSprite
 * and panicShake), never shut.
 * @param {Object} inst - Hero instance
 * @param {boolean} on - Whether he panics now
 */
export function setPanic(inst, on) {
  inst.panic = Boolean(on)
}

/**
 * Has the hero tremble a little for fear, from side to side, as he stands.
 * @param {Object} inst - Hero instance
 * @param {boolean} on - Whether he does now
 */
export function setTrembling(inst, on) {
  inst.isTrembling = on
}

/**
 * Tells the hero whether something he dreads is near: standing still he shuts his eyes, shrinks and shivers, and looks
 * after it with one eye once it has gone (hero-gesture.js, FEAR). Call it every frame.
 * @param {Object} inst - Hero instance
 * @param {boolean} isBy - Whether it is near now
 * @param {number} side - Which side of him it is on, -1 left, 1 right
 */
export function setFear(inst, isBy, side) {
  HeroGesture.setFear(inst.gesture, isBy, side)
}

/**
 * Whether he shivers for fear, his eyes shut or only one of them open.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isShivering(inst) {
  return HeroGesture.isShivering(inst.gesture)
}

/**
 * Holds the hero upright in the air, or under water: he hangs there as he
 * stands, his legs down, whatever he was at — a jump's frames stop.
 * @param {Object} inst - Hero instance
 * @param {boolean} on - Whether he is held so
 */
export function setUpright(inst, on) {
  inst.isUpright = on
}

/**
 * Has the hero kick with his legs as he drowns, facing the player: his feet tread the
 * water, on no ground, till told to stop.
 * @param {Object} inst - Hero instance
 * @param {boolean} on - Whether he does
 */
export function setKicking(inst, on) {
  inst.isKicking = on
}

/**
 * The look frame his eyes have darted to now in a panic (see PANIC_LOOK),
 * on to another one once its time is up.
 * @param {Object} inst - Hero instance
 * @param {number} dt - Seconds since the last call
 * @returns {string} Sprite name
 */
export function panicSprite(inst, dt) {
  inst.panicIn -= dt
  if (inst.panicIn > 0 && inst.panicLook) return inst.panicLook
  inst.panicIn = PANIC_LOOK + Math.random() * PANIC_LOOK_RANGE
  const dir = Math.floor(Math.random() * (LOOK_DIRECTIONS - 1))
  inst.panicDir = dir >= inst.panicDir && inst.panicDir >= 0 ? dir + 1 : dir
  inst.panicLook = `${inst.spritePrefix}_look_${inst.panicDir}`
  return inst.panicLook
}

/**
 * How far off his place he has trembled now in a panic (see PANIC_SHAKE),
 * a new way once its time is up.
 * @param {Object} inst - Hero instance
 * @param {number} dt - Seconds since the last call
 * @returns {{x: number, y: number}} World px (his own, kept)
 */
export function panicShake(inst, dt) {
  inst.shakeIn -= dt
  if (inst.shakeIn > 0) return inst.shake
  inst.shakeIn = PANIC_SHAKE_GAP
  inst.shake.x = Math.round((Math.random() * 2 - 1) * PANIC_SHAKE)
  inst.shake.y = Math.round((Math.random() * 2 - 1) * PANIC_SHAKE)
  return inst.shake
}

/**
 * Sets a world position for the hero to look at. When set, eyes
 * track this position instead of wandering randomly.
 * Pass null to resume random eye movement.
 * @param {Object} inst - Hero instance
 * @param {Object|null} pos - { x, y } world position or null
 */
export function setLookAtPos(inst, pos) {
  inst.lookAtPos = pos
}

/**
 * Has the hero look right at something, whatever he does (standing, running, in the
 * air); told so, he does not doze. With his eyes shut, in a panic or dizzy he does not.
 * @param {Object} inst - Hero instance
 * @param {{x: number, y: number}|null} pos - World position; null: no more
 * @param {boolean} [isOnNose=false] - It is right between his eyes: his pupils draw together to it
 */
export function setGaze(inst, pos, isOnNose = false) {
  inst.gaze.at = pos
  inst.gaze.isOnNose = isOnNose
  pos && (inst.gaze.last = pos)
}

/**
 * Whether he can look at a thing now: his eyes open, not in a panic, nor dizzy, nor afraid, nor asleep under a dream.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function canLook(inst) {
  return !inst.eyesClosed && !inst.panic && !HeroGesture.isDizzy(inst.gesture) && !HeroGesture.isAfraid(inst.gesture) && !isDreaming(inst)
}

/**
 * How steeply a place lies from his eyes.
 * @param {Object} inst - Hero instance
 * @param {{x: number, y: number}} pos - World position
 * @returns {number} -1 right over them … 0 level with them … 1 right under
 */
export function pitchTo(inst, pos) {
  return wayTo(pos, eyesMiddle(inst)).y
}

/**
 * A place far off right before his eyes, to look ahead at (setGaze).
 * @param {Object} inst - Hero instance
 * @param {number} dir - Which way, -1 left, 1 right
 * @returns {{x: number, y: number}} World position
 */
export function aheadOf(inst, dir) {
  const { x, y } = eyesMiddle(inst)
  return { x: x + dir * FAR_AHEAD, y }
}

/**
 * Whether the hero stands still on the ground, told nothing and shutting
 * his eyes for nobody.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function standsStill(inst) {
  return inst.gesture.still
}

/**
 * Has the hero turn side on and look down or up at something, or ahead, while
 * he stands still (null: no more), but not under a dream. Turned the other way already, he first turns back
 * to the player, then to it.
 * @param {Object} inst - Hero instance
 * @param {{dir: number, up?: boolean, ahead?: boolean, pitch?: number}|null} look - The side it is on (-1 left, 1 right), whether it is up or just ahead, or how steeply it lies (pitchTo)
 */
export function setSideLook(inst, look) {
  const isOtherWay = look && look.dir !== inst.direction && HeroGesture.turnShare(inst.gesture) > 0
  const asked = isOtherWay || isDreaming(inst) ? null : look
  isOtherWay && HeroGesture.leaveAside(inst.gesture)
  HeroGesture.setLook(inst.gesture, asked)
  asked && HeroGesture.isLooking(inst.gesture) && (inst.direction = asked.dir)
}

/**
 * Which way he is turned.
 * @param {Object} inst - Hero instance
 * @returns {number} -1 to the left, 1 to the right, 0 to the player (and while he turns round)
 */
export function turnedTo(inst) {
  if (HeroGesture.isLooking(inst.gesture)) return HeroGesture.isTurnedAside(inst.gesture) ? inst.direction : 0
  return inst.hasGone || inst.jumpPhase !== 'none' ? inst.direction : 0
}

/**
 * Whether he stands side on after a run or a jump to a side.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isAside(inst) {
  return HeroGesture.isAside(inst.gesture)
}

/**
 * Has him, standing side on after a run, turn to the player now.
 * @param {Object} inst - Hero instance
 */
export function facePlayer(inst) {
  HeroGesture.leaveAside(inst.gesture)
}

/**
 * Has the hero squat down with his head going round, as after a fall from high.
 * @param {Object} inst - Hero instance
 */
export function sitDizzy(inst) {
  HeroGesture.dizzy(inst.gesture)
}

/**
 * Whether he stands still on his feet and does nothing.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isAtEase(inst) {
  return inst.standLegsOn && HeroGesture.isAtEase(inst.gesture)
}

/**
 * Whether he stands on his feet looking at something of his own accord (a place he has come to).
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isLookingAbout(inst) {
  return inst.standLegsOn && HeroGesture.isLooking(inst.gesture) && !HeroGesture.isAside(inst.gesture)
}

/**
 * Has him go on standing at ease: he does not squat of his own accord meanwhile (call it every frame).
 * @param {Object} inst - Hero instance
 */
export function stayAtEase(inst) {
  HeroGesture.putOffCrouch(inst.gesture)
}

/**
 * A place up one of his legs as he stands.
 * @param {Object} inst - Hero instance
 * @param {number} leg - Which: 0 or 1
 * @param {number} up - 0 its sole … 1 its knee
 * @param {{x: number, y: number}} out - Written: world px
 * @returns {{x: number, y: number}} `out`
 */
export function spotUpLeg(inst, leg, up, out) {
  return HeroLegs.spotUpLeg(inst.standLegs, leg, up, out)
}

/**
 * A shape of his, for shapeNow and standingShape to write into and spotOnShape to read.
 * @returns {Object} Shape: `kind` tells one pose from another
 */
export function newShape() {
  return { kind: 0, legs: null, top: 0, x: 0, y: 0, shakeX: 0, shakeY: 0, facing: 1, stretch: 0, round: 0 }
}

/**
 * His shape as he is drawn this frame, standing, running or in the air: what sits on him keeps to it (spotOnShape).
 * @param {Object} inst - Hero instance
 * @param {Object} out - Written: a shape
 */
export function shapeNow(inst, out) {
  const { character: { pos, flipX }, airPoseOn, runPoseOn, direction } = inst
  const shake = inst.panic || inst.isTrembling ? inst.shake : NO_SHAKE
  const isStanding = !airPoseOn && !runPoseOn
  const facing = isStanding ? (flipX ? -1 : 1) : direction
  const legs = airPoseOn ? inst.airLegs : runPoseOn ? inst.legs : inst.standLegs
  setShape(out, legs, pos.x, airPoseOn ? inst.airY : pos.y, facing, airPoseOn ? SHAPE.AIR : runPoseOn ? SHAPE.RUN : SHAPE.STAND)
  out.shakeX = shake.x
  out.shakeY = shake.y
  out.stretch = airPoseOn ? inst.air.stretch : 0
  out.round = HeroPicture.ROUND_SIDE_ON * direction * (isStanding ? (HeroGesture.turnFrame(inst.gesture) + 1) / HeroGesture.TURN_FRAMES : 1)
}

/**
 * The shape of him standing at a spot on level ground, with no hero there any more.
 * @param {Object} legs - Legs from createStandLegs()
 * @param {number} x - World X of his middle
 * @param {number} y - World Y of his middle
 * @param {Object} out - Written: a shape
 */
export function standingShape(legs, x, y, out) {
  poseStandingLegs(legs, x, y, y + HERO_FEET_OFFSET_Y)
  setShape(out, legs, x, y, 1, SHAPE.STILL)
  out.shakeX = 0
  out.shakeY = 0
  out.stretch = 0
  out.round = 0
}

/**
 * Whether a place on him is on his legs.
 * @param {number} up - 0 his soles … 1 the top of his head
 * @returns {boolean}
 */
export function isLegHigh(up) {
  return up < SHAPE_LEGS
}

/**
 * A place on him as he is posed: on a leg, bent as it is, or on his body, leaning and long as it is.
 * @param {Object} shape - Shape (shapeNow, standingShape)
 * @param {number} up - 0 his soles … 1 the top of his head; under SHAPE_LEGS it is on a leg
 * @param {number} side - -1 his outline on the left … 1 on the right
 * @param {{x: number, y: number}} out - Written: world px
 * @returns {{x: number, y: number}} `out`
 */
export function spotOnShape(shape, up, side, out) {
  const { legs, x, y, facing, top, stretch, shakeX, shakeY } = shape
  if (isLegHigh(up)) HeroLegs.spotOnLeg(legs, side * facing < 0 ? 0 : 1, up / SHAPE_LEGS, Math.abs(side) * 2 - 1, SHAPE_INSET, out)
  else {
    const row = SHAPE_BOTTOM - (up - SHAPE_LEGS) / (1 - SHAPE_LEGS) * (SHAPE_BOTTOM - top)
    const { left, right } = legs.silhouette?.[Math.round(row)] ?? SHAPE_USUAL
    const dx = ((left + right + 1 - SPRITE_SIZE) * facing + side * (right + 1 - left)) / 2 - side * SHAPE_INSET
    const arm = HeroSkin.LEAN_PIVOT_Y + overMiddle(row, stretch)
    const turn = legs.lean * Math.PI / 180
    out.x = x + dx * Math.cos(turn) + arm * Math.sin(turn)
    out.y = y + legs.bodyDy + HeroSkin.LEAN_PIVOT_Y + dx * Math.sin(turn) - arm * Math.cos(turn)
  }
  out.x += shakeX
  out.y += shakeY
  return out
}

/**
 * A place on his body's skin, going round with him as he turns.
 * @param {Object} shape - Shape (shapeNow, standingShape)
 * @param {number} up - 0 his soles … 1 the top of his head, not on his legs (isLegHigh)
 * @param {number} round - How far round him it is as he faces the player (rad): 0 in front, below 0 to the left
 * @param {{x: number, y: number}} out - Written: world px
 * @returns {number} How much it faces the player: 1 in front, 0 on his outline, below 0 behind him
 */
export function spotRound(shape, up, round, out) {
  const at = round + shape.round
  spotOnShape(shape, up, Math.sin(at), out)
  return Math.cos(at)
}

/**
 * Has him shake a leg something has crawled up, if he does nothing else.
 * @param {Object} inst - Hero instance
 * @param {number} leg - Which: 0 or 1
 * @returns {boolean} Whether he does
 */
export function shakeLeg(inst, leg) {
  return HeroGesture.shakeLeg(inst.gesture, leg)
}

/**
 * Has him shake himself all over to be rid of what sits on him, if he stands on his feet and does nothing or only looks at something.
 * @param {Object} inst - Hero instance
 * @returns {boolean} Whether he does
 */
export function shakeOff(inst) {
  return inst.standLegsOn && HeroGesture.shudder(inst.gesture)
}

/**
 * Whether he shakes himself or a leg now, to be rid of what sits on him.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isShaking({ gesture }) {
  return HeroGesture.isShuddering(gesture) || HeroGesture.legShake(gesture) !== null
}

/**
 * Toggles the calm "closed eyes" look. While enabled the idle animation holds a
 * baked frame whose eyes are filled with the body colour (no pupils), reading as
 * shut eyes. Disabling resumes normal eye wander/tracking.
 * @param {Object} inst - Hero instance
 * @param {boolean} closed - True to close the eyes, false to reopen
 */
export function setEyesClosed(inst, closed) {
  inst.eyesClosed = !!closed
  //
  // Drop the cached idle sprite name: run/jump frames swap the sprite
  // without touching the cache, so a stale match could skip re-applying the
  // idle frame and leave the hero frozen sideways (e.g. landing in water).
  //
  inst.currentEyeSprite = null
}

/**
 * Puts the hero into calm meditation pose: closed eyes, idle frame, jump/run
 * state cleared so re-entering the calm platform never leaves a sideways squat.
 * @param {Object} inst - Hero instance
 */
export function enterCalmPose(inst) {
  setEyesClosed(inst, true)
  inst.isSquashing = false
  inst.squashTimer = 0
  inst.jumpPhase = 'none'
  inst.isRunning = false
  inst.wasJumping = false
  inst.runPhase = 0
  applyCalmIdleSprite(inst)
}

/**
 * Draws the hero as it looks this frame (the run pose while running, else
 * its current sprite) — for passes that hide the hitbox sprite and redraw
 * the hero themselves.
 * @param {Object} inst - Hero instance
 */
export function drawHero(inst) {
  const ch = inst.character
  if (!ch?.exists?.()) return
  const lights = HeroGesture.isDizzy(inst.gesture) ? HeroGesture.crouchShare(inst.gesture) : 0
  lights > 0 && drawDizzyLights(inst, lights, false)
  if (inst.runPoseOn) drawRunPose(inst)
  else if (inst.airPoseOn) drawAirPose(inst)
  else if (inst.standLegsOn) drawIdlePose(inst)
  else drawStanding(inst)
  lights > 0 && drawDizzyLights(inst, lights, true)
}

/**
 * Draws what grows in front of the hero: all of it but where he is while he
 * squats — squatting he is in front of every blade.
 * @param {Object} inst - Hero instance
 * @param {function(): void} draw - Draws the plants (the same function every frame)
 * @param {function(): boolean} [touches] - Whether any of them may be where he is (true if not told): with none there he need not be cut out of them
 */
export function drawPlantsOver(inst, draw, touches) {
  if (seatedShare(inst) === 0 || touches?.() === false) {
    draw()
    return
  }
  inst.seatShape ??= () => drawSeatedPose(inst, seatedShare(inst) * SEAT_TRIM)
  inst.k.drawSubtracted(draw, inst.seatShape)
}

/**
 * How far a hero squatting down has come through the grass before him: 0
 * standing, 1 (from SEAT_THROUGH of the way down on) all of him.
 * @param {Object} inst - Hero instance
 * @returns {number}
 */
export function seatedShare(inst) {
  if (!inst.standLegsOn || inst.character?.hidden || !inst.character?.exists?.()) return 0
  return Math.min(1, HeroGesture.crouchShare(inst.gesture) / SEAT_THROUGH)
}

/**
 * Draws a hero squatting down once more, over the moss just drawn over him:
 * as much of him as has come through it.
 * @param {Object} inst - Hero instance
 */
export function drawSeated(inst) {
  if (seatedShare(inst) === 0) return
  inst.seatShape ??= () => drawSeatedPose(inst, seatedShare(inst) * SEAT_TRIM)
  inst.seatBody ??= () => drawSeatedPose(inst, 1)
  inst.k.drawMasked(inst.seatBody, inst.seatShape)
}

/**
 * Draws the hero's shape alone, as posed this frame, for a mask: what is
 * drawn through it shows where he does (a stone he walks behind). Nothing
 * while he is hidden.
 * @param {Object} inst - Hero instance
 */
export function drawShape(inst) {
  const ch = inst.character
  if (!ch?.exists?.() || ch.hidden) return
  const scaled = inst.drawScale !== 1
  scaled && pushDrawScale(inst)
  drawShaken(inst)
  scaled && inst.k.popTransform()
}

/**
 * Draws the hero as he is this frame, but faint: once more over what is
 * drawn in front of him (deep water he would be lost in). Nothing while he
 * is hidden.
 * @param {Object} inst - Hero instance
 * @param {number} opacity - How strong, of his own opacity (0 … 1)
 */
export function drawFaint(inst, opacity) {
  const ch = inst.character
  if (!ch?.exists?.() || ch.hidden) return
  const own = ch.opacity ?? 1
  ch.opacity = own * opacity
  drawFaded(inst)
  ch.opacity = own
}

/**
 * How far the hero has dozed off: 0 awake, rising to 1 as his eyes shut
 * (heroes created with `dozes` only).
 * @param {Object} inst - Hero instance
 * @returns {number}
 */
export function dozeShare(inst) {
  if (!inst?.dozes) return 0
  const doze = inst.dozeT - DOZE_DELAY_SEC
  return Math.max(0, Math.min(1, doze / (DOZE_LOOK_SEC + DOZE_CLOSE_SEC)))
}

/**
 * Lets the hero doze off standing still, or keeps him awake (waking him
 * if he dozes).
 * @param {Object} inst - Hero instance
 * @param {boolean} dozes - False: his eyes stay open
 */
export function setDozes(inst, dozes) {
  if (!inst || inst.dozes === dozes) return
  inst.dozes = dozes
  inst.dozeT = 0
}

/**
 * How far his lids have closed as he dozes off: 0 open … 1 shut.
 * @param {Object} inst - Hero instance
 * @returns {number}
 */
export function lidShare(inst) {
  if (!inst?.dozes) return 0
  return Math.max(0, Math.min(1, (inst.dozeT - DOZE_DELAY_SEC - DOZE_LOOK_SEC) / DOZE_CLOSE_SEC))
}

/**
 * Tells him whether a dream's bubble is up over him: standing still he sleeps under it.
 * @param {Object} inst - Hero instance
 * @param {boolean} dreams
 */
export function setDreams(inst, dreams) {
  inst && (inst.dreams = dreams)
}

/**
 * Makes the hero blink (flicker in and out) for a while — e.g. the safe
 * moment after a respawn.
 * @param {Object} inst - Hero instance
 * @param {number} seconds - How long to blink
 */
export function startBlink(inst, seconds) {
  inst.blinkLeft = seconds
}

/**
 * Whether the hero is blinking (its opacity is the blink's, not to be reset).
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isBlinking(inst) {
  return (inst?.blinkLeft ?? 0) > 0
}

/**
 * Gives the hero's running feet an extra surface to stand on besides the
 * platforms: a level's ground line, raycast straight down per foot. The
 * nearest surface under a foot wins.
 * @param {Object} inst - Hero instance
 * @param {function(number, number, number): (number|null)|null} ray - (x, fromY, depth) => surface Y or null; null drops it
 */
export function setSurfaceRay(inst, ray) {
  inst.surfaceRay = ray
}

/**
 * Legs for drawStandingHero() (one per drawn standing hero).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Legs inst
 */
export function createStandLegs(k) {
  return HeroLegs.create(k, idleBodyTonesFor.get(k) ?? null, { standing: true })
}

/**
 * Draws a standing hero that is not a hero inst (title scene, a grabbed or
 * drowning hero): an idle sprite on its live legs, its feet on the ground
 * under each of them (groundAt), on a flat ground line, or dangling with no
 * ground.
 * @param {Object} k - Kaplay instance
 * @param {Object} legs - From createStandLegs()
 * @param {Object} cfg
 * @param {number} cfg.x - Centre X
 * @param {number} cfg.y - Centre Y
 * @param {string} cfg.sprite - Idle sprite name
 * @param {boolean} [cfg.flipX=false] - Mirror the body
 * @param {number|null} [cfg.groundY=null] - Ground line Y under the feet, null to let them dangle
 * @param {(x: number) => number} [cfg.groundAt] - The ground's Y under each foot (over groundY)
 * @param {Object|null} [cfg.gesture=null] - HeroGesture inst: his turn side on (left with flipX), step by step, shown over `sprite`
 * @param {(y: number) => number} [cfg.widthAt] - How wide his body is (1: as it is) so many px under his picture's middle: something squeezes him
 */
export function drawStandingHero(k, legs, cfg) {
  const { x, y, flipX = false, gesture = null } = cfg
  const sprite = (gesture && turnedSpriteName(gesture)) ?? cfg.sprite
  poseStandingLegs(legs, x, y, cfg.groundY ?? null, cfg.groundAt, flipX, gesture && turnOf(k, gesture, flipX ? -1 : 1, sprite), gesture?.lean)
  drawBodyOverStandLegs(k, legs, sprite, x, y, flipX, 1, null, cfg.widthAt)
}

/**
 * Draws only a standing hero's legs, behind or in front of a body the
 * caller draws itself between the two calls (a clipped one).
 * @param {Object} legs - From createStandLegs()
 * @param {Object} cfg
 * @param {number} cfg.x - Centre X
 * @param {number} cfg.y - Centre Y
 * @param {number|null} [cfg.groundY=null] - Ground line Y under the feet, null to let them dangle
 * @param {boolean} [cfg.flipX=false] - The body is drawn mirrored
 * @param {number} [cfg.opacity=1] - Shared opacity
 * @param {Object|null} [cfg.look=null] - A look laid over them (setLook's)
 * @param {number|null} [cfg.kickAt=null] - They tread water: how long they have (s)
 * @param {boolean} front - The part over the body (else the one behind it)
 */
export function drawStandingHeroLegs(legs, cfg, front) {
  const opacity = cfg.opacity ?? 1
  HeroLegs.setSkinned(legs, false)
  if (front) {
    HeroLegs.drawFront(legs, opacity, legsLook(cfg.look, legs))
    return
  }
  poseStandingLegs(legs, cfg.x, cfg.y, cfg.groundY ?? null, null, cfg.flipX, null, 0, cfg.kickAt)
  HeroLegs.drawBehind(legs, opacity, legsLook(cfg.look, legs))
}

/**
 * Legs for drawRunningHero() (one per drawn runner).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Legs inst
 */
export function createRunLegs(k) {
  return HeroLegs.create(k, runBodyTonesFor.get(k) ?? null)
}

/**
 * Draws a running hero that is not a hero inst (title runner, frame
 * sheets): its live legs on the ground under each foot (groundAt) or a
 * flat ground line, and the run body over them.
 * @param {Object} k - Kaplay instance
 * @param {Object} legs - From createRunLegs()
 * @param {Object} cfg
 * @param {number} cfg.x - Centre X
 * @param {number} cfg.y - Centre Y
 * @param {number} cfg.facing - 1 right, -1 left
 * @param {number} cfg.phase - Gait phase 0..1
 * @param {number} cfg.groundY - Ground line Y under the feet
 * @param {(x: number) => number} [cfg.groundAt] - The ground's Y under each foot (over groundY)
 * @param {number} [cfg.glance=0] - How far his pupil has gone from ahead of him (0) to the player (1); needs loadHeroGlances()
 */
export function drawRunningHero(k, legs, cfg) {
  const { x, y, facing, phase, groundY, glance = 0 } = cfg
  const step = Math.round(glance * GLANCE_LOOKS.length)
  HeroLegs.pose(legs, { x, y, facing, phase, groundAt: cfg.groundAt ?? flatGroundAt.bind(null, groundY), dt: 0 })
  drawRunBodyOverLegs(k, legs, x, y, facing, 1, null, step ? glanceName(step - 1) : RUN_BODY_SPRITE)
}

/**
 * Draws a hero turned round his middle, side on, kicking his legs and his eye
 * darting about (slipped onto his back: he is no hero inst).
 * @param {Object} k - Kaplay instance
 * @param {Object} legs - From createRunLegs()
 * @param {Object} cfg
 * @param {number} cfg.x - Centre X
 * @param {number} cfg.y - Centre Y
 * @param {number} cfg.facing - 1 right, -1 left (as he would stand)
 * @param {number} cfg.angle - Deg he is turned
 * @param {number} cfg.phase - How far his legs are in their kick (cycles)
 * @param {number} cfg.dart - Which way his eye has darted (counted round DART_LOOKS)
 * @param {Object} [cfg.look] - What is on him (a hero inst's `look`)
 */
export function drawTurnedHero(k, legs, cfg) {
  const { x, y, facing, angle, phase, dart, look = null } = cfg
  k.pushTransform()
  k.pushTranslate(k.vec2(x, y))
  k.pushRotate(angle)
  HeroLegs.pose(legs, { x: 0, y: 0, facing, phase, groundAt: noGroundAt, dt: 0 })
  drawRunBodyOverLegs(k, legs, 0, 0, facing, 1, look, dartSpriteName(dart))
  k.popTransform()
}

/**
 * Forces the closed-eyes idle sprite (used during forest lake drowning).
 * @param {Object} inst - Hero instance
 */
export function applyCalmIdleSprite(inst) {
  const ch = inst?.character
  if (!ch?.exists?.()) return
  inst.isRunning = false
  inst.wasJumping = false
  const closedName = `${HERO_SPRITE_PREFIX}_closed`
  //
  // Re-applying the sprite every frame (forest drowning) would remount Kaplay
  // components and fight the scene-driven sink tween.
  //
  if (inst.currentEyeSprite === closedName) return
  useHeroSprite(inst, closedName)
}

/**
 * Reveals the hero at the spawn point with invulnerability and clean jump state.
 * @param {Object} inst - Hero instance
 */
export function spawn(inst) {
  const { character } = inst
  character.hidden = false
  character.vel.x = 0
  character.vel.y = 0
  resetAirborneState(inst)
  inst.isSpawned = true
  inst.isInvulnerable = true
  inst.invulnerabilityTimer = 3.0
  inst.spawnLandGrace = 0.35
}

/**
 * Update character animation and state
 * @param {Object} inst - Hero instance
 */
function onUpdate(inst) {
  //
  // Virtual jump button (touch devices)
  //
  TouchControls.processVirtualJump()
  inst.panic && panicShake(inst, inst.k.dt())
  inst.isTrembling && !inst.panic && tremble(inst, inst.k.dt())
  //
  // Lake drowning in forest — position/opacity are driven by the scene sink tween.
  //
  if (inst.isSubmerging) {
    const ch = inst.character
    //
    // moveTo (not direct pos.x/pos.y mutation) so Kaplay marks the transform
    // dirty and actually redraws the sprite at its new position — a direct
    // pos write silently skips the render-transform cache invalidation,
    // leaving the hero visually frozen while sinking.
    //
    if (ch?.pos && (inst.drownSinkX != null || inst.drownSinkY != null)) {
      const x = inst.drownSinkX != null ? Math.round(inst.drownSinkX) : ch.pos.x
      const y = inst.drownSinkY != null ? inst.drownSinkY : ch.pos.y
      ch.moveTo(x, y)
    }
    inst.drownHeroDrawZ != null && (ch.z = inst.drownHeroDrawZ)
    ch && (ch.hidden = true)
    //
    // Body is removed in forest drowning — only scene-driven Y applies.
    //
    ch?.vel && (ch.vel.x = 0, ch.vel.y = 0)
    return
  }
  //
  // Update invulnerability timer
  //
  if (inst.isInvulnerable) {
    inst.invulnerabilityTimer -= inst.k.dt()
    if (inst.invulnerabilityTimer <= 0) {
      inst.isInvulnerable = false
      inst.invulnerabilityTimer = 0
    }
  }
  //
  // For non-controllable characters (like in menu), always use idle animation
  //
  if (!inst.controllable) {
    updateIdleAnimation(inst)
    inst.character.flipX = inst.direction === -1
    snapPosToPixels(inst)
    return
  }
  //
  // Handle movement input (check if spawned first)
  //
  const isTold = inst.isSpawned && !inst.controlsDisabled
  inst.runWay = 0
  isTold || (inst._effectivelyMoving = false)
  if (isTold) {
    let isMovingLeft = false
    let isMovingRight = false
    if (TouchControls.needsTouchControls()) {
      isMovingLeft = TouchControls.isMoveLeftHeld() || isAnyKeyDown(inst.k, CFG.controls.moveLeft)
      isMovingRight = TouchControls.isMoveRightHeld() || isAnyKeyDown(inst.k, CFG.controls.moveRight)
    } else {
      isMovingLeft = isAnyKeyDown(inst.k, CFG.controls.moveLeft)
      isMovingRight = isAnyKeyDown(inst.k, CFG.controls.moveRight)
    }
    //
    // Apply movement only once per frame, prioritizing last pressed direction
    //
    if (isMovingLeft && !isMovingRight) {
      runStep(inst, -1)
    } else if (isMovingRight && !isMovingLeft) {
      runStep(inst, 1)
    }
    //
    // Effective movement this frame, read by the horizontal-fall twig and the thought bubbles
    //
    inst._effectivelyMoving = isMovingLeft || isMovingRight
    pollJumpInput(inst)
  }
  //
  // Determine movement state; requires spawn so keys don't trigger sounds before hero appears.
  //
  const isMoving = isTold && (
    TouchControls.needsTouchControls()
      ? (TouchControls.isMoveLeftHeld() || TouchControls.isMoveRightHeld()
        || isAnyKeyDown(inst.k, CFG.controls.moveLeft) || isAnyKeyDown(inst.k, CFG.controls.moveRight))
      : (isAnyKeyDown(inst.k, CFG.controls.moveLeft) || isAnyKeyDown(inst.k, CFG.controls.moveRight))
  )
  //
  // Check if character is grounded (use isGrounded method or check if falling/jumping)
  //
  const isGrounded = isHeroGrounded(inst)
  trackFall(inst, isGrounded)
  tickGesture(inst, isMoving, isGrounded)
  inst.dozes && tickDoze(inst)
  //
  // Tick land-FX debounce so a grounded flicker can't double-fire dust/sound
  //
  inst.landFxCooldown > 0 && (inst.landFxCooldown = Math.max(0, inst.landFxCooldown - inst.k.dt()))
  //
  // Post-spawn floor settle — ignore brief fall before the feet plant
  //
  inst.spawnLandGrace > 0 && (inst.spawnLandGrace = Math.max(0, inst.spawnLandGrace - inst.k.dt()))
  //
  // Post-land air lock — log snaps / hitbox resize must not restart jump/land
  //
  inst.postLandAirLock > 0 && (inst.postLandAirLock = Math.max(0, inst.postLandAirLock - inst.k.dt()))
  //
  // Wood platforms: pre-jump squash can briefly unground — abort only that
  // orphaned squash so it cannot loop crouch↔air. Never cancel an intentional
  // grounded squash while postLandAirLock is ticking (that killed jumps after
  // letter dialogs on forest logs).
  //
  if (inst.isSquashing && !isGrounded) {
    cancelJumpSquash(inst)
    syncJumpCollision(inst)
  }
  //
  // While controls are locked (dialog / intro), freeze jump/land poses to idle
  //
  if (inst.controlsDisabled || !inst.controllable) {
    if (inst.isSquashing || inst.jumpPhase !== 'none') {
      cancelJumpSquash(inst)
      inst.wasJumping = false
      syncJumpCollision(inst)
      if (isGrounded && !isMoving) {
        updateIdleAnimation(inst)
        inst.character.flipX = inst.direction === -1
        return
      }
    }
  } else if (inst.postLandAirLock > 0 && !inst.isSquashing) {
    //
    // Air-lock only suppresses false land-crouch — never eat a real jump squash
    //
    if (inst.jumpPhase !== 'none' && isGrounded) {
      inst.jumpPhase = 'none'
      inst.wasJumping = false
      syncJumpCollision(inst)
    }
  }
  if (inst.isUpright && !isGrounded) {
    cancelJumpSquash(inst)
    inst.wasJumping = false
    syncJumpCollision(inst)
    updateIdleAnimation(inst)
    return
  }
  //
  // Handle pre-jump squash animation (only when grounded)
  //
  if (inst.isSquashing && isGrounded) {
    inst.landUnfold = 0
    //
    // A hero no longer told what to do never finishes a crouch→launch
    //
    if (inst.controlsDisabled || inst.jumpDisabled || !inst.controllable) {
      cancelJumpSquash(inst)
      updateIdleAnimation(inst)
      inst.character.flipX = inst.direction === -1
      return
    }
    if (isJumpCeilingBlocked(inst)) {
      cancelJumpSquash(inst)
      inst.eyesClosed && updateIdleAnimation(inst)
      inst.character.flipX = inst.direction === -1
      return
    }
    inst.squashTimer += inst.k.dt()
    //
    // On the ground he only lets himself down a little: JUMP_SQUASH_TIME is short, for a
    // jump that answers at once
    //
    showInAir(inst)
    //
    // The squash frame shrinks the hitbox with the body
    //
    syncJumpCollision(inst)

    if (inst.squashTimer >= JUMP_SQUASH_TIME) {
      //
      // Squash animation complete - actually jump!
      //
      inst.jumps++
      inst.character.vel.y = -inst.jumpForce
      inst.jumpTakeoffSpeed = inst.jumpForce
      inst.canJump = false
      inst.isSquashing = false
      inst.squashTimer = 0
      inst.jumpPhase = 'jumping'
      inst.jumpCeilingBonk = false
      inst.postLandAirLock = 0
    }
    //
    // Update direction during squash
    //
    inst.character.flipX = inst.direction === -1
    //
    // Don't process other animations during squash
    //
    return
  }

  if (!isGrounded) {
    inst.landUnfold = 0
    //
    // While particles assemble the body still falls under gravity — ignore
    // air time / jump frames so reveal doesn't inherit a stuck land loop.
    //
    if (!inst.isSpawned) {
      inst.airTime = 0
      inst.wasJumping = false
      inst.jumpPhase = 'none'
      syncJumpCollision(inst)
    } else {
      inst.airTime += inst.k.dt()
    }
    //
    // Brief platform contact flicker (run or idle) — stay in the current
    // cycle instead of entering jump/land-squat (spawn settle + log jitter /
    // gold sprite swap). Only keep air anim if a real jump was already underway.
    //
    if (inst.postLandAirLock > 0) {
      const intentionalJump = inst.wasJumping && inst.jumpPhase === 'jumping'
      if (!intentionalJump) {
        inst.airTime = 0
        inst.jumpPhase = 'none'
        inst.wasJumping = false
        inst.isSquashing = false
        inst.squashTimer = 0
        inst.jumpCeilingBonk = false
        //
        // Do not zero vel.y — that pinned the hero inside thin wood / froze
        // trampoline launches under overhead branches.
        //
        syncJumpCollision(inst)
        if (!isMoving) {
          updateIdleAnimation(inst)
          inst.character.flipX = inst.direction === -1
          return
        }
        //
        // Forest thin branch/log flicker while walking: keep the run cycle below
        // instead of freezing on a single run frame (used to return here even
        // when isMoving).
        //
        if (!inst.runDuringFlicker) {
          inst.character.flipX = inst.direction === -1
          return
        }
      }
    }
    const groundFlicker = (inst.spawnLandGrace > 0 && inst.jumpPhase !== 'jumping') ||
      (inst.airTime < MIN_AIR_TIME_FOR_JUMP &&
        Math.abs(inst.character.vel.y) < 80 &&
        inst.jumpPhase !== 'jumping')
    //
    // Forest keeps a real in-progress jump animating through brief ungrounded
    // flicker (thin branch/log collision) instead of snapping back to run/idle.
    // Gating this on raw vel.y thresholds instead of the jump-state flags used
    // to misfire from ordinary gravity noise (a single frame's downward pull
    // easily exceeds a low px/s threshold on any fps dip), forcing the hero
    // into jump frames — and killing the run animation — while just standing
    // or walking on the branch. wasJumping / jumpPhase alone only turn true
    // once a real jump has already been recognised, so they can't misfire.
    //
    const forestAirAnim = inst.airAnimDuringFlicker && (inst.wasJumping || inst.jumpPhase === 'jumping')
    if (inst.isSpawned && (!groundFlicker || forestAirAnim)) {
      //
      // Cancel any squash that was accidentally started while airborne (e.g. when
      // standing on a dynamic/floating platform that Kaplay doesn't mark as grounded).
      // Without this, the squash state persists until the hero next touches solid
      // ground, causing an involuntary jump on landing.
      //
      if (inst.isSquashing) {
        inst.isSquashing = false
        inst.squashTimer = 0
      }
      //
      // Head into a branch/platform: full standing height and fall (no tucked pose)
      //
      resolveJumpCeilingBonk(inst)
      showInAir(inst)
      syncJumpCollision(inst)
    if (!inst.wasJumping) {
      inst.runPhase = LAND_RUN_PHASE
      inst.isRunning = false
      inst.wasJumping = true
      inst.landSink = 0
      inst.jumpPhase = 'jumping'
    }
    inst.character.flipX = inst.direction === -1
    return
    }
  } else {
    //
    // Kaplay platform onCollide fires on contact enter — refresh canJump every grounded frame.
    //
    !inst.isSquashing && (inst.canJump = true)
    //
    // A real jump's landing (not a mid-run flicker) locks out brief air
    // flicker after it; idle or the run below takes over this very frame.
    //
    if (inst.jumpPhase !== 'none') {
      //
      // Air-lock after log snap / gold sprite swap is not a real jump landing
      //
      const realJump = inst.airTime >= MIN_AIR_TIME_FOR_JUMP &&
        inst.spawnLandGrace <= 0 &&
        inst.postLandAirLock <= 0
      inst.jumpPhase = 'none'
      inst.isSquashing = false
      inst.squashTimer = 0
      inst.jumpCeilingBonk = false
      if (realJump) {
        inst.postLandAirLock = POST_LAND_AIR_LOCK
        inst.landSnapFrames = LAND_SNAP_FRAMES
      } else {
        inst.wasJumping = false
      }
    }
    inst.airTime = 0
    inst.jumpCeilingBonk = false
    //
    // Grounded ⇒ full hitbox (syncJumpCollision never compresses on the ground)
    //
    syncJumpCollision(inst)
    //
    // Caught tucked: he stands up from it before idle or the run
    //
    isMoving && inst.landUnfold > 0 && runOutOfTuck(inst)
    if (inst.landUnfold > 0 && unfoldLanding(inst)) {
      inst.character.flipX = inst.direction === -1
      return
    }
  }
  //
  // Calm meditation: always hold the closed-eyes idle frame on the ground,
  // even while walking on the calm platform (no run/side-view frames).
  //
  if (inst.eyesClosed && isGrounded && inst.jumpPhase === 'none' && !inst.isSquashing) {
    inst.isRunning = false
    inst.wasJumping = false
    updateIdleAnimation(inst)
    inst.character.flipX = inst.direction === -1
    return
  }

  if (isMoving) {
    !inst.isRunning && !inst.wasJumping && (inst.runPhase = 0)
    //
    // Running (also straight out of a landing): the run pass draws the
    // body and legs over a blank hitbox sprite
    //
    inst.wasJumping = false
    inst.isRunning = true
    inst.currentEyeSprite !== RUN_BLANK_SPRITE && useHeroSprite(inst, RUN_BLANK_SPRITE)
    inst.panic && panicSprite(inst, inst.k.dt())
    advanceRunPhase(inst)
  } else {
    //
    // Idle - with eye animation
    //
    updateIdleAnimation(inst)
  }
  //
  // Mirror based on direction
  //
  inst.character.flipX = inst.direction === -1
  snapPosToPixels(inst)
}
//
// One frame of running `dir` (-1 left, 1 right). His place is rounded to a
// whole pixel on the ground (snapPosToPixels), so a step of a fraction of
// a pixel was rounded too: he covered round(speed·dt) px a frame, a speed
// that went with the screen's rate (240 px/s at 60 and 120 Hz, 288 at
// 144, 165 at 165). He moves by whole pixels and carries what is left
// over (runCarry) into the next step, so every rate gives his own speed
// (where he truly is: exactX); while the level keeps his place free
// (freePos) the step is taken whole. Pinned to what carries him
// (carrierPinned) he takes none: the carrier moves him along itself, and a
// step of his own on top of that threw him to and fro at the end of it.
//
function runStep(inst, dir) {
  inst.direction = dir
  inst.runWay = dir
  if (inst.carrierPinned) return
  const dx = dir * inst.speed * inst.k.dt() + inst.runCarry
  const step = inst.freePos ? dx : Math.round(dx)
  inst.runCarry = dx - step
  inst.character.moveBy(step, 0)
}
//
// Clears jump/land timers and restores the full grounded hitbox. Used after
// spawn assembly and after manual platform snaps.
//
function resetAirborneState(inst) {
  inst.wasJumping = false
  inst.landUnfold = 0
  inst.jumpPhase = 'none'
  inst.isSquashing = false
  inst.squashTimer = 0
  inst.airTime = 0
  inst.jumpCeilingBonk = false
  //
  // Sentinel keys force syncJumpCollision to rebuild the standing box — zero
  // keys matched its "unchanged" check and left a mid-jump tucked shape on.
  //
  inst.jumpCollisionTuck = -1
  inst.jumpCollisionLift = -1
  syncJumpCollision(inst)
}
//
// 0 at takeoff/landing, 1 at apex — smooth in |vel.y| so the hitbox bottom
// rises with jump height instead of jumping on a single peak frame.
//
function getJumpPeakFactor(inst) {
  const vy = inst.character?.vel?.y ?? 0
  const takeoff = Math.max(80, inst.jumpTakeoffSpeed || inst.jumpForce || 1)
  if (vy < 0) return 1 - Math.min(1, (-vy) / takeoff)
  return 1 - Math.min(1, vy / takeoff)
}
//
// Raises and shortens the collision box with jump height. ONLY while
// airborne — resizing on the ground ejected the hero into a jump loop —
// and only once he has gone up since he left the ground (a jump, a
// bounce): a hero who merely drops (off a step, or put a little over the
// floor as a saved place may be) falls at his full height. Tucked at
// once for such a short drop, he came down a tuck too deep, was lifted
// out a tuck too high and dropped again — hopping on the spot for good.
// On restore the character is nudged so the feet edge does not expand
// down into the platform.
//
function syncJumpCollision(inst) {
  const area = inst.character?.area
  if (!area) return
  const ch = inst.character
  const grounded = isHeroGrounded(inst)
  inst.airRose = !grounded && (inst.airRose || (ch.vel?.y ?? 0) < 0)
  //
  // After a head-bonk keep the full standing hitbox while falling
  //
  const compressed = !grounded && inst.airRose && inst.jumpPhase === 'jumping' && !inst.jumpCeilingBonk
  const peak = compressed ? getJumpPeakFactor(inst) : 0
  const tuck = peak * JUMP_COLLISION_MAX_TUCK
  const lift = peak * JUMP_COLLISION_MAX_LIFT
  const tuckKey = Math.round(tuck * 200) / 200
  const liftKey = Math.round(lift * 2) / 2
  if (tuckKey === inst.jumpCollisionTuck && liftKey === inst.jumpCollisionLift) return
  const prevTuck = Math.max(0, inst.jumpCollisionTuck || 0)
  const scale = 1 - tuck
  inst.jumpCollisionLift = liftKey
  inst.jumpCollisionTuck = tuckKey
  const height = Math.max(8, Math.round(inst.collisionBaseHeight * scale))
  //
  // Lift the whole box with the body; shorter height also raises the feet
  //
  const offsetY = inst.collisionBaseOffsetY - liftKey
  const prevEdge = grounded ? feetEdgeDy(inst) : null
  area.shape = new inst.k.Rect(
    inst.k.vec2(inst.collisionBaseOffsetX, offsetY),
    inst.collisionBaseWidth,
    height
  )
  prevEdge === null || keepFeetEdge(inst, feetEdgeDy(inst) - prevEdge, prevTuck)
}
//
// A grounded hitbox grown back to full height is moved up by as much as
// its feet edge went down (`sink`: worked out on the box's own shape, as
// feetEdgeDy has it — the world box may not have caught up with the new
// shape yet, and measured on it the hero was lifted a few px too high and
// dropped back the next frame), so the feet stay on the ground; a big
// enough lift starts the tucked landing's unfold.
//
function keepFeetEdge(inst, sink, prevTuck) {
  if (sink <= 0) return
  shift(inst, 0, -sink)
  if (sink < LAND_UNFOLD_MIN_RISE) return
  const share = prevTuck / JUMP_COLLISION_MAX_TUCK
  if (share <= inst.landUnfold) return
  inst.landUnfold = share
  inst.landUnfoldFrom = share
}

/**
 * Update idle animation with eye movement
 * @param {Object} inst - Hero instance
 */
function updateIdleAnimation(inst) {
  //
  // Panicking under water: his eyes dart about, shut or not
  //
  if (inst.panic) {
    inst.isRunning = false
    inst.wasJumping = false
    useHeroSprite(inst, panicSprite(inst, inst.k.dt()))
    return
  }
  //
  // Calm: hold the closed-eyes idle frame and skip all eye wander/tracking
  //
  if (inst.eyesClosed) {
    inst.isRunning = false
    inst.wasJumping = false
    const closedName = `${HERO_SPRITE_PREFIX}_closed`
    //
    // Always re-apply: run frames swap the sprite without clearing
    // currentEyeSprite, so a stale closedName match left the hero frozen
    // on a sideways run frame after keys were released.
    //
    useHeroSprite(inst, closedName)
    return
  }
  //
  // If just stopped running or just landed, instantly switch to idle
  //
  if (inst.isRunning || inst.wasJumping) {
    inst.isRunning = false
    inst.wasJumping = false
    inst.runPhase = 0
    //
    // Instantly switch to current idle sprite
    //
    useHeroSprite(inst, idleLookSpriteName(inst))
  }
  const turned = turnedSpriteName(inst.gesture)
  if (turned) {
    useHeroSprite(inst, turned)
    return
  }
  const fear = HeroGesture.fearEyes(inst.gesture)
  if (fear) {
    showFear(inst, fear)
    return
  }
  if (HeroGesture.isDizzy(inst.gesture)) {
    inst.eyeOffsetX = inst.gesture.eyes.x
    inst.eyeOffsetY = inst.gesture.eyes.y
    useHeroSprite(inst, idleLookSpriteName(inst))
    return
  }
  //
  // Looking right at something, his eyes are drawn live over this picture; as he
  // looks away they go on from there
  //
  if (isGazing(inst)) {
    inst.eyeOffsetX = inst.targetEyeX = inst.gaze.x
    inst.eyeOffsetY = inst.targetEyeY = inst.gaze.y
    useHeroSprite(inst, idleLookSpriteName(inst))
    return
  }
  const squint = isDreaming(inst) ? null : HeroGesture.squintWay(inst.gesture)
  if (squint !== null) {
    useHeroSprite(inst, squintSpriteName(squint))
    return
  }
  if (updateDozeEyes(inst)) return
  //
  // Eye animation: look along the direction to lookAtPos if set (straight
  // ahead when it is close), otherwise wander between straight ahead and
  // the look directions round the eye
  //
  if (HeroGesture.isLooking(inst.gesture)) {
    const look = SIDE_LOOKS[inst.gesture.isUp ? 'up' : 'down']
    inst.targetEyeX = look.x * inst.direction
    inst.targetEyeY = look.y
  } else if (inst.lookAtPos) {
    const heroPos = inst.character?.pos
    if (heroPos) {
      const dx = inst.lookAtPos.x - heroPos.x
      const dy = inst.lookAtPos.y - heroPos.y
      const dist = Math.hypot(dx, dy)
      const far = dist > LOOK_AT_DEAD_ZONE
      inst.targetEyeX = far ? dx / dist : 0
      inst.targetEyeY = far ? dy / dist : 0
    }
  } else {
    inst.eyeTimer += inst.k.dt()
    if (inst.eyeTimer > inst.eyeWait) {
      const look = inst.k.choose(LOOK_TARGETS)
      inst.targetEyeX = look.x
      inst.targetEyeY = look.y
      inst.eyeTimer = 0
      inst.eyeWait = inst.k.rand(EYE_ANIM_MIN_DELAY, EYE_ANIM_MAX_DELAY)
    }
  }
  //
  // Smoothly interpolate to target position
  //
  easeEyes(inst, inst.targetEyeX, inst.targetEyeY)
  //
  // Switch to the baked look sprite nearest the smoothed offset
  //
  const spriteName = idleLookSpriteName(inst)
  //
  // Update sprite only if eye position changed
  //
  if (inst.currentEyeSprite !== spriteName) {
    useHeroSprite(inst, spriteName)
  }
}

/**
 * Setup keyboard controls for character
 * @param {Object} inst - Hero instance
 */
function setupControls(inst) {
  //
  // Virtual jump button always jumps (touch controls are never confused)
  //
  TouchControls.registerVirtualJumpHandler(() => attemptHeroJump(inst))
}
/**
 * Handle collision with platform
 * @param {Object} inst - Hero instance
 */
function onCollisionPlatform(inst) {
  //
  // Set canJump flag when touching platform
  //
  const wasInAir = !inst.canJump
  inst.canJump = true
  //
  // Play landing sound if was in air (once per cooldown)
  //
  const noBuiltInFootFx = inst.footFx === false || !inst.footEffectsEnabled
  //
  // Scenes without built-in foot FX: real air time can still land-SFX if
  // wasJumping was cleared by wood flicker — never treat micro-ungrounds as landings.
  //
  const mayLandFx = inst.wasJumping ||
    (noBuiltInFootFx && inst.airAnimDuringFlicker && inst.airTime >= MIN_AIR_TIME_FOR_JUMP)
  if (wasInAir && mayLandFx && inst.landFxCooldown <= 0 && inst.spawnLandGrace <= 0) {
    inst.landFxCooldown = LAND_FX_COOLDOWN
    //
    // Prefer the surface stamped by the platform collide tag this frame
    //
    noBuiltInFootFx && inst.sfx && !inst.sfx._forestSurface && (inst.sfx._forestSurface = 'ground')
    playHeroLandFx(inst, inst.wasJumping)
  }
}

/**
 * Resets jump tuck and animation after manual platform snap (log platforms).
 * @param {Object} inst - Hero instance
 */
export function syncPlatformLanding(inst) {
  const char = inst?.character
  if (!char?.exists?.()) return
  resetAirborneState(inst)
  inst.canJump = true
  useHeroSprite(inst, idleLookSpriteName(inst))
}

/**
 * How far under his hitbox's middle his body is drawn this frame (px): his
 * legs' bob, the ground's rise under his feet, his legs reaching down for
 * the ground under him as he is lifted off it or set down on it. What
 * sits on him rides it with him. None for a hero whose body is gone (a
 * level takes it away as he dies).
 * @param {Object} inst - Hero instance
 * @returns {number}
 */
export function bodyDy(inst) {
  return inst.bodyY === null || !inst.character ? 0 : inst.bodyY - inst.character.pos.y
}

/**
 * How far under the hero's position his hitbox's feet edge lies. The box
 * is centred on him (anchor "center") and is an odd number of px tall, so
 * that edge sits half a pixel off a whole one: a level that lays a surface
 * under him lays it where he rests on a whole pixel (snapPosToPixels
 * rounds him there; half a pixel off it, Kaplay set him back on it every
 * other frame on a 120 Hz screen and he shivered up and down).
 * @param {Object} inst - Hero instance
 * @returns {number} World px below `character.pos.y` (0 with no hitbox)
 */
export function feetEdgeDy(inst) {
  const ch = inst?.character
  const shape = ch?.area?.shape
  if (!shape) return 0
  return (shape.pos.y + shape.height * COLLISION_MID) * (ch.scale?.y ?? 1)
}

/**
 * Moves the hero by (dx, dy) now — his world box with him at once.
 * Kaplay works out where a body is from its transform, set once a frame
 * before the updates: moved by a plain moveBy in an update, the collisions
 * of that same frame still had him where he was (with his hitbox already
 * grown back on landing, they pushed him out of the step a second time,
 * and he bobbed up and down on landing).
 * @param {Object} inst - Hero instance
 * @param {number} dx - Px right
 * @param {number} dy - Px down
 */
export function shift(inst, dx, dy) {
  const ch = inst?.character
  if (!ch) return
  ch.moveBy(dx, dy)
  const t = ch.transform
  if (!t) return
  t.e += dx
  t.f += dy
  t.translateSelfV(NO_SHIFT)
}

/**
 * Whether Kaplay moves the hero along with the platform he stands on. A
 * level that moves him with its ground itself turns it off: carried too,
 * he went twice the way.
 * @param {Object} inst - Hero instance
 * @param {boolean} on - Carried by the platform under him
 */
export function setCarried(inst, on) {
  inst.bodyOpts.stickToPlatform = on
}

/**
 * A look laid over the hero as he is drawn — his body and his legs,
 * through a shader of the caller's (mud on him, say); null: none.
 * @param {Object} inst - Hero instance
 * @param {{shader: string, uniform: Object, frame?: boolean, legs?: Object}|null} look - The shader's name and its uniforms (with u_dim: how bright he is drawn, 1 as he is — see drawHeroOver); `frame`: laid on his body's picture itself (framedUniform); `legs`: his legs' own look (else the same)
 */
export function setLook(inst, look) {
  inst.look = look
}

/**
 * The uniforms of a look (setLook) for a draw of a body's picture: a
 * framed look's are told where that picture lies on its texture (u_frame,
 * u_frameSize: uv) and how big it is (u_size: px), so what it lays on him
 * is fixed on the picture however it is drawn.
 * @param {Object} k - Kaplay instance
 * @param {Object|null} look - The look (null: none)
 * @param {string} sprite - The picture's sprite
 * @returns {Object|undefined} The uniforms
 */
export function framedUniform(k, look, sprite) {
  if (!look?.frame) return look?.uniform
  const data = k.getSprite(sprite)?.data
  const q = data?.frames?.[0]?.q
  if (!q) return look.uniform
  const u = look.uniform
  u.u_frame.x = q.x
  u.u_frame.y = q.y
  u.u_frameSize.x = q.w
  u.u_frameSize.y = q.h
  u.u_size.x = data.width
  u.u_size.y = data.height
  u.u_eyeA && setEyes(u, eyeSpots.get(sprite) ?? NO_EYES)
  return u
}

/**
 * Hides what of the hero lies where `drawMask` draws (none: all of him
 * shows) — a level's soil that he wades into, say.
 * @param {Object} inst - Hero instance
 * @param {(() => void)|null} drawMask - Draws the region he is hidden in
 */
export function setClipOut(inst, drawMask) {
  inst.clipOut = drawMask
}

/**
 * Makes Kaplay let go of the platform it has the hero standing on, his
 * speed kept: it carries a rider along with his platform, so one about to
 * be moved away from under him would take him with it.
 * @param {Object} inst - Hero instance
 */
export function letGoOfPlatform(inst) {
  const ch = inst?.character
  if (!ch?.vel) return
  const vx = ch.vel.x
  const vy = ch.vel.y
  ch.jump(LET_GO)
  ch.vel.x = vx
  ch.vel.y = vy
}

/**
 * Whether the hero's hitbox is tucked up in a jump now (shorter than he
 * stands).
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function isTucked(inst) {
  return inst.jumpCollisionTuck > 0 || inst.jumpCollisionLift > 0
}

/**
 * Where the hero truly is across: his place on whole pixels and the
 * fraction of a pixel his run has not yet stepped (runStep) — what goes
 * at his own speed a frame at every screen rate (his place alone steps
 * a pixel some frames and none others).
 * @param {Object} inst - Hero instance
 * @returns {number} World X
 */
export function exactX(inst) {
  return inst.character.pos.x + inst.runCarry
}

/**
 * How much of his pace he has: less of it in water.
 * @param {Object} inst - Hero instance
 * @param {number} share - 0 … 1
 */
export function setPace(inst, share) {
  inst.speed = CFG.game.moveSpeed * share
}

/**
 * The pace he runs at by his keys now.
 * @param {Object} inst - Hero instance
 * @returns {number} Px/s, left below 0; 0: he does not run
 */
export function runPace(inst) {
  return inst.runWay * inst.speed
}

/**
 * Rounds hero world position to whole pixels for crisp 1:1 rendering before integer zoom
 * (not while the level has set `freePos`: carried by something moving a fraction of a pixel
 * a frame, rounding would lose or add those fractions and he would creep along it; nor while
 * he is pinned to a carrier, `carrierPinned`: rounded, he trembled on it).
 * @param {Object} inst - Hero instance
 */
export function snapPosToPixels(inst) {
  const ch = inst?.character
  if (!ch?.pos || inst.freePos || inst.carrierPinned) return
  ch.pos.x = Math.round(ch.pos.x)
  if (!inst?.isSubmerging) {
    ch.pos.y = Math.round(ch.pos.y)
  }
}

//
// Counts the blink down, pulsing the hero's opacity by a cosine of the time
// left, so it is full again exactly at its end.
//
function tickBlink(inst) {
  const ch = inst.character
  if (!ch?.exists?.() || inst.blinkLeft <= 0) return
  inst.blinkLeft = Math.max(0, inst.blinkLeft - inst.k.dt())
  const wave = 0.5 + 0.5 * Math.cos(inst.blinkLeft * BLINK_HZ * Math.PI * 2)
  ch.opacity = BLINK_LOW_OPACITY + (1 - BLINK_LOW_OPACITY) * wave
}
//
// Moves the gait on; a foot plants RUN_STEPS_PER_CYCLE times a cycle (its
// step heard each time).
//
function advanceRunPhase(inst) {
  const before = Math.floor(inst.runPhase * RUN_STEPS_PER_CYCLE)
  inst.runPhase = (inst.runPhase + inst.k.dt() / HeroLegs.RUN_CYCLE_SEC) % 1
  Math.floor(inst.runPhase * RUN_STEPS_PER_CYCLE) !== before && playHeroRunStepFx(inst)
}
//
// Poses the legs while the hitbox shows the blank run sprite: the pass
// follows the hitbox's z, gathers the platforms the leg rays may hit, and
// the body snaps to its surface height on the first run frame.
//
function poseHero(inst, pass) {
  const ch = inst.character
  if (!ch?.exists?.()) return
  pass.z = ch.z
  const grounded = isHeroGrounded(inst)
  posePicture(inst, grounded && !inst.poseGrounded)
  inst.poseGrounded = grounded
  inst.bodyY = ch.pos.y + (inst.runPoseOn ? inst.legs.bodyDy : inst.airPoseOn ? inst.airY - ch.pos.y + inst.air.bodyDy - inst.air.stretch : inst.standLegsOn ? inst.standLegs.bodyDy : inst.standDy)
  turnGaze(inst)
}
//
// Whether he looks right at something now.
//
function isGazing(inst) {
  return Boolean(gazedAt(inst)) && canLook(inst)
}
//
// What he looks right at: what he is told to, or ahead of him as he stands side on after a run; told no more, he still does while
// he turns back from it, else his eyes fell to the ground on the way.
//
function gazedAt(inst) {
  const { gaze, gesture } = inst
  if (!gaze.at && HeroGesture.isAside(gesture)) gaze.last = aheadOf(inst, inst.direction)
  return gaze.at ?? (HeroGesture.isLooking(gesture) && (HeroGesture.isAside(gesture) || HeroGesture.isTurningBack(gesture)) ? gaze.last : null)
}
//
// His pupils on their way to what he looks at, or back to where his picture
// has them.
//
function turnGaze(inst) {
  const { gaze } = inst
  const isOn = isGazing(inst)
  isOn || (gaze.last = null)
  const own = ownLook(inst)
  if (!gaze.isOn) {
    gaze.x = own.x
    gaze.y = own.y
    gaze.isOn = isOn
  }
  if (!gaze.isOn) return
  const to = isOn ? wayTo(gazedAt(inst), eyesMiddle(inst)) : own
  const share = 1 - Math.exp(-GAZE_RATE * inst.k.dt())
  gaze.x += (to.x - gaze.x) * share
  gaze.y += (to.y - gaze.y) * share
  gaze.squint += (Number(isOn && gaze.isOnNose) - gaze.squint) * share
  if (isOn) {
    inst.eyeOffsetX = gaze.x
    inst.eyeOffsetY = gaze.y
  }
  if (!isOn) gaze.isOn = Math.hypot(to.x - gaze.x, to.y - gaze.y) > GAZE_NEAR || gaze.squint > GAZE_NEAR
}
function wayTo(at, from) {
  const long = Math.max(1, Math.hypot(at.x - from.x, at.y - from.y))
  return { x: (at.x - from.x) / long, y: (at.y - from.y) / long }
}
//
// Which way the pupils of the picture he is in look (world, length 0 … 1).
//
function ownLook(inst) {
  const facing = inst.direction
  if (inst.runPoseOn || !inst.standLegsOn) return { x: AHEAD.x * facing, y: AHEAD.y }
  if (HeroGesture.isAside(inst.gesture)) return { x: AHEAD.x * facing, y: AHEAD.y }
  if (HeroGesture.turnFrame(inst.gesture) < 0) return { x: inst.eyeOffsetX, y: inst.eyeOffsetY }
  const look = SIDE_LOOKS[inst.gesture.isUp ? 'up' : 'down']
  return { x: look.x * facing, y: look.y }
}
//
// The picture he is in now, and where its middle is, how it leans and which way
// over it lies (as drawRunPose, drawIdlePose and drawStanding draw it).
//
function pictureOfHero(inst) {
  const { k, runPoseOn, airPoseOn, standLegsOn, standLegs, character: { pos, flipX } } = inst
  const facing = flipX ? -1 : 1
  if (airPoseOn) {
    const { bodyDy, stretch, lean } = inst.air
    const middle = leaned(k, pos.x, inst.airY + bodyDy, lean * inst.direction, stretch)
    return { spots: HeroPicture.AIR_EYE_SPOTS, x: middle.x, y: middle.y, lean: lean * inst.direction, facing: inst.direction }
  }
  if (runPoseOn) return { spots: HeroPicture.RUN_EYE_SPOTS, x: pos.x, y: inst.bodyY, lean: 0, facing: inst.direction }
  const spots = eyeSpots.get(inst.currentEyeSprite) ?? NO_EYES
  if (!standLegsOn) return { spots, x: pos.x, y: inst.bodyY, lean: 0, facing }
  const middle = leaned(k, pos.x, inst.bodyY, standLegs.lean)
  return { spots, x: middle.x, y: middle.y, lean: standLegs.lean, facing }
}
//
// Where a point of the picture lies in the world.
//
function onPicture({ x, y, lean, facing }, spot) {
  const turn = lean * Math.PI / 180
  const dx = (spot.x - SPRITE_SIZE / 2) * facing
  const dy = spot.y - SPRITE_SIZE / 2
  return { x: x + dx * Math.cos(turn) - dy * Math.sin(turn), y: y + dx * Math.sin(turn) + dy * Math.cos(turn) }
}
function eyesMiddle(inst) {
  const picture = pictureOfHero(inst)
  const eyes = picture.spots.map(spot => onPicture(picture, spot))
  if (!eyes.length) return picture
  return { x: eyes.reduce((sum, eye) => sum + eye.x, 0) / eyes.length, y: eyes.reduce((sum, eye) => sum + eye.y, 0) / eyes.length }
}
//
// His live eyes over the picture he is in, while he looks right at something.
//
function drawGaze(inst) {
  const { gaze, character } = inst
  if (!gaze.isOn) return
  const picture = pictureOfHero(inst)
  const { travel, white, pupil } = HeroPicture.LIVE_EYE
  const seen = picture.spots.filter(({ narrow = 1 }) => narrow >= GAZE_NARROW)
  const eyes = seen.map(spot => ({ ...onPicture(picture, spot), r: spot.r, narrow: spot.narrow ?? 1 }))
  eyes.forEach(({ x, y, r, narrow }) => drawEyePart(inst, EYE_SPRITES.white, x, y, r * white, narrow))
  const wide = 1 - gaze.squint
  eyes.forEach(({ x, y, r, narrow }) => drawEyePart(inst, EYE_SPRITES.pupil, x + (gaze.x * wide + Math.sign(picture.x - x) * gaze.squint) * travel * r * narrow, y + (gaze.y * wide + NOSE_DOWN * gaze.squint) * travel * r, r * pupil, narrow, character.flipX))
}
function drawEyePart({ k, character }, sprite, x, y, half, narrow, flipX = false) {
  k.drawSprite({ sprite, pos: k.vec2(x, y), anchor: 'center', width: half * 2 * narrow, height: half * 2, flipX, opacity: character.opacity ?? 1 })
}
//
// This frame's picture: a tucked landing's unfold, a hero caught by the
// ground after his own update ran (`touchdown`: on the ground this frame,
// in the air the last one; still as he fell: held where his body was
// drawn a frame ago — at the caught, sunk-in hitbox it dipped and sprang
// back up as he landed; only for that one frame: a hero whose jump state
// outlives his landing — his update skipped while he is not his player's,
// on a level's load or in a scene — would stay frozen in the air), idle on
// his live legs, a standing frame, or the run.
//
function posePicture(inst, touchdown) {
  const ch = inst.character
  const isHeld = touchdown && inst.jumpPhase === 'jumping' && inst.airPoseOn && inst.landUnfold <= 0
  if (isHeld || inst.landUnfold > 0 || inst.currentEyeSprite === AIR_BODY_SPRITE) {
    poseInAir(inst, isHeld)
    return
  }
  inst.airPoseOn = false
  const landed = inst.landSnapFrames > 0
  landed && inst.landSnapFrames--
  const on = inst.currentEyeSprite === RUN_BLANK_SPRITE
  const dt = inst.runPoseOn ? inst.k.dt() : 0
  inst.runPoseOn = on
  if (!on) {
    inst.landSink = 0
    isIdleSprite(inst.currentEyeSprite) ? poseIdle(inst, landed) : poseStanding(inst)
    return
  }
  inst.standLegsOn = false
  inst.landSink *= Math.exp(-LAND_SINK_RATE * dt)
  HeroLegs.pose(inst.legs, { x: ch.pos.x, y: ch.pos.y, facing: inst.direction, phase: inst.runPhase, groundAt: inst.groundAt, dt, sink: inst.landSink })
  inst.standDy = inst.legs.bodyDy
}
//
// The idle body on its live legs: each foot on the surface under it, the
// body eased from wherever it stood a frame ago (a run's or a crouch's
// height), so switching frames never makes it jump. On touchdown it stands
// on the ground at once: easing down from the air's height read as the
// body sagging after the landing.
//
function poseIdle(inst, landed) {
  const ch = inst.character
  inst.standLegsOn || (inst.standLegs.shift = inst.standDy)
  inst.standLegsOn = true
  HeroLegs.poseStand(inst.standLegs, { x: ch.pos.x, y: ch.pos.y, groundAt: inst.groundAt, dt: landed ? 0 : inst.k.dt(), facing: ch.flipX ? -1 : 1, crouch: HeroGesture.crouchShare(inst.gesture), shake: HeroGesture.legShake(inst.gesture), lean: inst.gesture.lean * inst.direction + HeroGesture.shudderLean(inst.gesture), turn: turnOf(inst.k, inst.gesture, inst.direction, inst.currentEyeSprite), kickAt: inst.isKicking ? inst.k.time() : null })
  inst.standDy = inst.standLegs.bodyDy
}
//
// How far he is turned side on, for his standing legs; null facing the player.
//
function turnOf(k, gesture, facing, sprite) {
  const share = HeroGesture.turnShare(gesture)
  return share > 0 ? { share, facing, feet: gesture.feet, steps: gesture.steps, body: turnBodyTonesFor.get(k)?.get(sprite) ?? null } : null
}
//
// In the air: from the shape he stood or ran in on, by his speed; caught tucked up, he
// stands up on the ground. `held`: his body stays where it was a frame ago.
//
function poseInAir(inst, held) {
  const { air, character: { pos, vel } } = inst
  if (!inst.airPoseOn) {
    const legs = inst.runPoseOn ? inst.legs : inst.standLegsOn ? inst.standLegs : null
    HeroAir.start(air, legs?.bodyDy ?? inst.standDy, legs && HeroLegs.feetNow(legs, pos.x, pos.y, inst.direction), inst.runPoseOn)
  }
  inst.airPoseOn = true
  inst.standLegsOn = false
  inst.runPoseOn = false
  if (inst.landUnfold > 0) HeroAir.standUp(air, inst.landUnfold)
  else held || HeroAir.onUpdate(air, { speed: vel?.y ?? 0, pace: (vel?.x ?? 0) * inst.direction, isCrouching: inst.isSquashing, isJump: inst.airRose && !inst.jumpCeilingBonk, dt: inst.k.dt() })
  held || (inst.airY = pos.y)
  HeroLegs.poseAir(inst.airLegs, { x: pos.x, y: inst.airY, facing: inst.direction, bodyDy: air.bodyDy, lean: air.lean, feet: air.feet })
  inst.standDy = 0
}
//
// Caught tucked, and running on (see LAND_SINK_MOST).
//
function runOutOfTuck(inst) {
  inst.landSink = Math.min(LAND_SINK_MOST, HeroAir.sunkBy(inst.landUnfold))
  inst.landUnfold = 0
  inst.runPhase = LAND_RUN_PHASE
}
//
// Runs a tucked landing's unfold on; true while it still shows (as
// much of the tuck as is left), false once it is done and idle or the
// run takes over, the body set on the ground at once.
//
function unfoldLanding(inst) {
  inst.landUnfold = Math.max(0, inst.landUnfold - inst.k.dt() / LAND_UNFOLD_SEC * inst.landUnfoldFrom)
  if (inst.landUnfold <= 0) {
    inst.landSnapFrames = LAND_SNAP_FRAMES
    return false
  }
  showInAir(inst)
  return true
}
function isIdleSprite(name) {
  return Boolean(name?.startsWith(`${HERO_SPRITE_PREFIX}_`))
}
//
// A standing frame's shift onto the level's ground line: the mean rise of
// the line under both feet while on the ground, eased; none in the air.
//
function poseStanding(inst) {
  const ch = inst.character
  inst.standLegsOn = false
  let target = 0
  if (inst.surfaceRay && isHeroGrounded(inst)) {
    target = HeroLegs.standShift(ch.pos.x, ch.pos.y, inst.direction, inst.groundAt)
  }
  inst.standDy += (target - inst.standDy) * Math.min(1, inst.k.dt() * HeroLegs.SURFACE_SHIFT_RATE)
}
function drawHeroPass(inst) {
  const ch = inst.character
  if (!ch?.exists?.() || ch.hidden) return
  if ((ch.opacity ?? 1) < 1 || inst.drawScale !== 1) drawFaded(inst)
  else drawClipped(inst)
}
//
// The fireflies over a dizzy hero's head on one side of their ring: before
// him, or behind (smaller, fainter).
//
function drawDizzyLights(inst, share, isFront) {
  const { k, gesture, character } = inst
  const color = getRGB(k, CFG.visual.colors.hero.dizzyLight)
  for (let i = 0; i < LIGHTS; i++) {
    const at = (gesture.t * LIGHT_TURNS + i / LIGHTS) * Math.PI * 2
    const near = Math.sin(at)
    if (near >= 0 !== isFront) continue
    const bob = Math.sin((gesture.t * LIGHT_BOB_HZ + i / LIGHTS) * Math.PI * 2) * LIGHT_BOB
    const size = LIGHT_BACK_SHARE + (1 - LIGHT_BACK_SHARE) * (near + 1) / 2
    const pos = k.vec2(character.pos.x + Math.cos(at) * LIGHT_RING.x, inst.bodyY - LIGHT_UP + near * LIGHT_RING.y + bob)
    LIGHT_GLOWS.forEach(({ r, opacity }) => k.drawCircle({ pos, radius: r * size, color, opacity: opacity * share * size }))
    k.drawCircle({ pos, radius: LIGHT_CORE * size, color, opacity: share })
  }
}
function drawClipped(inst) {
  if (!inst.clipOut) return drawShaken(inst)
  inst.drawFn ??= () => drawShaken(inst)
  inst.k.drawSubtracted(inst.drawFn, inst.clipOut)
}
//
// The hero whole into the fade layer (see FADE_HALF), then the layer at
// his opacity (FadeLayer.drawFaded) — as big as drawScale has him, round
// his middle (the smooth layer, laid under that scale).
//
function drawFaded(inst) {
  const ch = inst.character
  const k = inst.k
  const grow = Math.max(Math.abs(ch.scale?.x ?? 1), Math.abs(ch.scale?.y ?? 1))
  const reach = FADE_HALF * grow
  const opacity = ch.opacity ?? 1
  const scaled = inst.drawScale !== 1
  inst.fadeRect ??= { x: 0, y: 0, w: 0, h: 0 }
  inst.fadeRect.x = ch.pos.x - reach
  inst.fadeRect.y = ch.pos.y - reach
  inst.fadeRect.w = reach * 2
  inst.fadeRect.h = reach * 2 + FADE_DOWN * grow
  inst.fadeFn ??= () => drawClipped(inst)
  ch.opacity = 1
  scaled && pushDrawScale(inst)
  FadeLayer.drawFaded(k, inst.fadeRect, opacity, inst.fadeFn, inst.fixed, null, scaled)
  scaled && k.popTransform()
  ch.opacity = opacity
}
//
// What is drawn next comes out drawScale times its size, round the hero's
// middle (till the transform is popped).
//
function pushDrawScale(inst) {
  const k = inst.k
  const pos = inst.character.pos
  k.pushTransform()
  k.pushTranslate(k.vec2(pos.x, pos.y))
  k.pushScale(k.vec2(inst.drawScale, inst.drawScale))
  k.pushTranslate(k.vec2(-pos.x, -pos.y))
}
//
// The hero as he is, trembling in a panic (see PANIC_SHAKE).
//
function drawShaken(inst) {
  const shake = inst.panic || inst.isTrembling ? inst.shake : NO_SHAKE
  if (!shake.x && !shake.y) {
    drawHero(inst)
    return
  }
  const k = inst.k
  k.pushTransform()
  k.pushTranslate(k.vec2(shake.x, shake.y))
  drawHero(inst)
  k.popTransform()
}
//
// The current standing / jumping frame, shifted onto the ground line.
//
function drawStanding(inst) {
  const ch = inst.character
  const sprite = inst.currentEyeSprite ?? `${HERO_SPRITE_PREFIX}_0_0`
  inst.k.drawSprite({
    sprite,
    pos: inst.k.vec2(ch.pos.x, ch.pos.y + inst.standDy),
    anchor: 'center',
    flipX: ch.flipX,
    scale: ch.scale,
    opacity: ch.opacity ?? 1,
    shader: inst.look?.shader,
    uniform: framedUniform(inst.k, inst.look, sprite)
  })
  drawGaze(inst)
}
//
// The squatting hero `share` of his size, round his middle (the shape he comes
// through the grass by).
//
function drawSeatedPose(inst, share) {
  const { k, character } = inst
  const scale = inst.drawScale * share
  k.pushTransform()
  k.pushTranslate(k.vec2(character.pos.x, character.pos.y))
  k.pushScale(k.vec2(scale, scale))
  k.pushTranslate(k.vec2(-character.pos.x, -character.pos.y))
  drawIdlePose(inst)
  k.popTransform()
}
function drawIdlePose(inst) {
  const ch = inst.character
  drawBodyOverStandLegs(inst.k, inst.standLegs, inst.currentEyeSprite, ch.pos.x, ch.pos.y, ch.flipX, ch.opacity ?? 1, inst.look)
  drawGaze(inst)
}
//
// The idle body (moved with its legs' surface shift) down to where its
// bottom and the legs are drawn as one (hero-skin.js), then that — a look
// laid over all of it (setLook), if any, or upright and squeezed in places (`widthAt`).
//
function drawBodyOverStandLegs(k, legs, sprite, x, y, flipX, opacity, look = null, widthAt = null) {
  const cut = HeroLegs.setSkinned(legs, true) ? HeroSkin.CUT_ROW : SPRITE_SIZE
  HeroLegs.drawBehind(legs, opacity, legsLook(look, legs))
  widthAt ? drawSqueezedBody(k, legs, { sprite, x, y: y + legs.bodyDy, size: SPRITE_SIZE, cut, flipX, opacity, widthAt }) : k.drawSprite({
    sprite,
    pos: leaned(k, x, y + legs.bodyDy, legs.lean, (SPRITE_SIZE - cut) / 2),
    angle: legs.lean,
    anchor: 'center',
    width: SPRITE_SIZE,
    height: cut,
    quad: { x: 0, y: 0, w: 1, h: cut / SPRITE_SIZE },
    flipX,
    opacity,
    shader: look?.shader,
    uniform: framedUniform(k, look, sprite)
  })
  HeroLegs.drawFront(legs, opacity, legsLook(look, legs))
}
function drawSqueezedBody(k, legs, cfg) {
  legs.squeezed ??= WaistedSprite.create(k)
  WaistedSprite.onDraw(legs.squeezed, cfg)
}
//
// A standing pair posed at once on a flat ground line (or dangling), under a
// body turned side on (turnOf) and leaning `lean` deg the way it faces, if any;
// `kickAt`: treading water.
//
function poseStandingLegs(legs, x, y, groundY, groundAt = null, flipX = false, turn = null, lean = 0, kickAt = null) {
  const facing = flipX ? -1 : 1
  const at = groundAt ?? (groundY === null ? noGroundAt : flatGroundAt.bind(null, groundY))
  HeroLegs.poseStand(legs, { x, y, groundAt: at, dt: 0, facing, turn, lean: lean * facing, kickAt })
}
function drawRunPose(inst) {
  const ch = inst.character
  const panic = inst.panic && runPanicFor.has(inst.k) && runPanicName(Math.max(0, Math.floor(inst.panicDir / RUN_PANIC_EVERY)))
  const body = panic && inst.k.getSprite(panic)?.data ? panic : RUN_BODY_SPRITE
  drawRunBodyOverLegs(inst.k, inst.legs, ch.pos.x, ch.pos.y, inst.direction, ch.opacity ?? 1, inst.look, body)
  drawGaze(inst)
}
//
// The run body down to its hips
// (moved with the legs' bob and surface shift; `body`: a panic's run body
// with its eye darted off), then its bottom and the legs as one
// (hero-skin.js) — a look laid over all of it (setLook), if any.
//
function drawRunBodyOverLegs(k, legs, x, y, facing, opacity, look = null, body = RUN_BODY_SPRITE) {
  const cut = HeroLegs.setSkinned(legs, true) ? HeroSkin.CUT_ROW : SPRITE_SIZE
  HeroLegs.drawBehind(legs, opacity, legsLook(look, legs))
  k.drawSprite({
    sprite: body,
    pos: k.vec2(x, y + legs.bodyDy - (SPRITE_SIZE - cut) / 2),
    anchor: 'center',
    width: SPRITE_SIZE,
    height: cut,
    quad: { x: 0, y: 0, w: 1, h: cut / SPRITE_SIZE },
    flipX: facing === -1,
    opacity,
    shader: look?.shader,
    uniform: framedUniform(k, look, body)
  })
  HeroLegs.drawFront(legs, opacity, legsLook(look, legs))
}
//
// The hero in the air: his head as painted, the body under it drawn longer or
// shorter (HeroAir's `stretch`), then its bottom and the legs as one.
//
function drawAirPose(inst) {
  const { airLegs, air: { stretch }, look } = inst
  const opacity = inst.character.opacity ?? 1
  const cut = HeroLegs.setSkinned(airLegs, true) ? HeroSkin.CUT_ROW : SPRITE_SIZE
  const head = HeroPicture.AIR_HEAD_ROW
  HeroLegs.drawBehind(airLegs, opacity, legsLook(look, airLegs))
  drawAirBody(inst, 0, head, stretch, head, opacity)
  drawAirBody(inst, head, cut, stretch, cut - head + stretch, opacity)
  HeroLegs.drawFront(airLegs, opacity, legsLook(look, airLegs))
  drawGaze(inst)
}
function setShape(out, legs, x, y, facing, kind) {
  out.legs = legs
  out.kind = kind
  out.x = x
  out.y = y
  out.facing = facing
  out.top = Math.max(0, legs.silhouette?.findIndex(Boolean) ?? 0) + SHAPE_INSET
}
//
// How far over his picture's middle a row of it is drawn, his body `stretch` px longer than painted (drawAirPose).
//
function overMiddle(row, stretch) {
  const head = HeroPicture.AIR_HEAD_ROW
  const share = Math.max(0, Math.min(1, (HeroSkin.CUT_ROW - row) / (HeroSkin.CUT_ROW - head)))
  return SPRITE_SIZE / 2 - row + stretch * share
}
//
// The air body's rows `from` … `to`, drawn `height` px high from `raised` px over
// their place down, leaning with him.
//
function drawAirBody(inst, from, to, raised, height, opacity) {
  const { k, look, direction, airLegs: { bodyDy, lean } } = inst
  k.drawSprite({
    sprite: AIR_BODY_SPRITE,
    pos: leaned(k, inst.character.pos.x, inst.airY + bodyDy, lean, SPRITE_SIZE / 2 - from + raised - height / 2),
    angle: lean,
    anchor: 'center',
    width: SPRITE_SIZE,
    height,
    quad: { x: 0, y: from / SPRITE_SIZE, w: 1, h: (to - from) / SPRITE_SIZE },
    flipX: direction === -1,
    opacity,
    shader: look?.shader,
    uniform: framedUniform(k, look, AIR_BODY_SPRITE)
  })
}
//
// Where a body leaning `angle` deg round its join with the legs has its middle
// (`up`: a point that many px over it).
//
function leaned(k, x, y, angle, up = 0) {
  const turn = angle * Math.PI / 180
  const arm = HeroSkin.LEAN_PIVOT_Y + up
  return k.vec2(x + Math.sin(turn) * arm, y + HeroSkin.LEAN_PIVOT_Y - Math.cos(turn) * arm)
}
//
// The look his legs are drawn with (setLook: their own, else the body's),
// told where their bones lie now if it asks (u_bones: HeroLegs.bonesInto).
//
function legsLook(look, legs) {
  const own = look?.legs ?? look
  own?.uniform?.u_bones && HeroLegs.bonesInto(legs, own.uniform.u_bones)
  return own
}
//
// A frame's eyes into a look's uniforms (see eyeSpots): the first two,
// radius 0 for none.
//
function setEyes(u, spots) {
  ;[u.u_eyeA, u.u_eyeB].forEach((eye, i) => {
    eye.r = spots[i]?.x ?? 0
    eye.g = spots[i]?.y ?? 0
    eye.b = spots[i]?.r ?? 0
  })
}
//
// Surface Y under a point: a ray HeroLegs.RAY_DEPTH px straight down,
// raycast against each platform around it (a cheap box test skips the far
// ones) and against the level's ground line if it gave one; the nearest
// surface it hits, null when there is none. A flat floor that only bears his body where
// the ground goes up and down (isUnderLine) is no surface where that line is: down a slope the
// lower foot stood on it, in the air.
//
function surfaceBelow(inst, x, fromY) {
  const k = inst.k
  const origin = k.vec2(x, fromY)
  const ray = k.vec2(0, HeroLegs.RAY_DEPTH)
  const line = inst.surfaceRay?.(x, fromY, HeroLegs.RAY_DEPTH) ?? null
  let best = null
  for (const obj of inst.surfaceCandidates) {
    if ((obj.isUnderLine && line !== null) || obj === inst.character || obj.hidden || !obj.exists?.() || !obj.worldArea) continue
    const rect = getPlatformWorldRect(obj)
    if (rect && (x < rect.left || x > rect.right || rect.bottom < fromY || rect.top > fromY + HeroLegs.RAY_DEPTH)) continue
    const hit = obj.worldArea().raycast(origin, ray)
    if (!hit || hit.normal.y >= 0 || (best && hit.fraction >= best.fraction)) continue
    best = hit
  }
  const platform = best ? best.point.y : null
  if (line === null) return platform
  return platform === null ? line : Math.min(line, platform)
}
//
// A flat ground line for runners drawn outside a level (bound to its Y).
//
function flatGroundAt(groundY) {
  return groundY
}
function noGroundAt() {
  return null
}
//
// Bakes the hero's frames from the picture sheet into the live k: the idle
// stance looking straight ahead and in every look direction, with both eyes
// shut and winking (right eye open), the leg-less run body with the blank
// hitbox sprite it runs under, and the body in the air.
//
function bakeHeroFrames(k) {
  const P = HERO_SPRITE_PREFIX
  noteEyeSpots()
  commitHeroFrame(k, `${P}_0_0`, HeroPicture.bakeIdleFrame([LOOK_AHEAD, LOOK_AHEAD]), idleBodyGraded)
  LOOK_VECTORS.forEach((look, i) => commitHeroFrame(k, `${P}_look_${i}`, HeroPicture.bakeIdleFrame([look, look])))
  commitHeroFrame(k, `${P}_closed`, HeroPicture.bakeIdleFrame([null, null]))
  DOZE_LIDS.forEach((lid, i) => commitHeroFrame(k, dozeSpriteName(i), HeroPicture.bakeIdleFrame([LOOK_AHEAD, LOOK_AHEAD], lid)))
  SQUINT_WAYS.forEach(way => commitHeroFrame(k, squintSpriteName(way), HeroPicture.bakeIdleFrame(Array(2).fill({ x: way * SQUINT_X, y: SQUINT_Y }), SQUINT_LID)))
  WINK_SIDES.forEach(side => commitHeroFrame(k, heroWinkSpriteName(P, side), HeroPicture.bakeIdleFrame([null, { x: side, y: 0 }])))
  peekFrames().forEach(({ name, eye, lid, side }) => {
    const look = { x: side, y: 0 }
    commitHeroFrame(k, name, eye === PEEK.ONE ? HeroPicture.bakeIdleFrame([null, look], lid) : HeroPicture.bakeIdleFrame([look, look], [lid, 0]))
  })
  commitHeroFrame(k, RUN_BODY_SPRITE, HeroPicture.bakeRunBody(), runBodyGraded)
  turnBodyTonesFor.set(k, new Map())
  const looks = Object.keys(SIDE_LOOKS)
  HeroPicture.bakeTurnFrames(HeroGesture.TURN_FRAMES, Object.values(SIDE_LOOKS), (canvas, i, l) => {
    const name = turnSpriteName(looks[l], i)
    commitHeroFrame(k, name, canvas, turnBodyGraded.bind(null, name))
  })
  commitHeroFrame(k, RUN_BLANK_SPRITE, blankFrame())
  commitHeroFrame(k, AIR_BODY_SPRITE, HeroPicture.bakeAirBody(), airBodyGraded)
  commitHeroFrame(k, EYE_SPRITES.white, HeroPicture.bakeEyeWhite())
  commitHeroFrame(k, EYE_SPRITES.pupil, HeroPicture.bakeEyePupil())
}
//
// The panic's run bodies (see RUN_PANIC_EVERY), baked into a live k as its first
// steered hero is made: at his first fright they held up that very frame.
//
function bakeRunPanic(k) {
  if (runPanicFor.has(k)) return
  runPanicFor.add(k)
  RUN_PANIC_LOOKS.forEach((look, i) => {
    eyeSpots.set(runPanicName(i), HeroPicture.RUN_EYE_SPOTS)
    commitHeroFrame(k, runPanicName(i), HeroPicture.bakeRunBodyLooking(look))
  })
}
//
// The pictures of him turning from the player to side on, for either look (drawn
// over his standing legs: named as the idle frames are).
//
function turnSpriteName(look, i) {
  return `${HERO_SPRITE_PREFIX}_turn_${look}_${i}`
}
//
// The one of them his gesture shows now; null: he faces the player.
//
function turnedSpriteName(gesture) {
  const frame = HeroGesture.turnFrame(gesture)
  return frame < 0 ? null : turnSpriteName(gesture.isUp ? 'up' : 'down', frame)
}
//
// The body all side on, its eye darted: ahead, or as one of SIDE_LOOKS.
//
function dartSpriteName(dart) {
  const look = DART_LOOKS[Math.max(0, dart) % DART_LOOKS.length]
  return look ? turnSpriteName(look, HeroGesture.TURN_FRAMES - 1) : RUN_BODY_SPRITE
}
function turnFrames() {
  return Object.keys(SIDE_LOOKS).flatMap(name => Array.from({ length: HeroGesture.TURN_FRAMES }, (_, i) => ({
    name: turnSpriteName(name, i),
    turn: (i + 1) / HeroGesture.TURN_FRAMES
  })))
}
function glanceName(i) {
  return `${RUN_BODY_SPRITE}-glance-${i}`
}
function runPanicName(i) {
  return `${RUN_BODY_SPRITE}-panic-${i}`
}
//
// Which eyes every baked frame has (see eyeSpots), noted once a page.
//
function noteEyeSpots() {
  if (eyeSpots.size) return
  heroFrameSpriteNames().forEach(name => eyeSpots.set(name, HeroPicture.IDLE_EYE_SPOTS))
  eyeSpots.set(RUN_BODY_SPRITE, HeroPicture.RUN_EYE_SPOTS)
  turnFrames().forEach(({ name, turn }) => eyeSpots.set(name, HeroPicture.turnEyeSpots(turn)))
  eyeSpots.set(RUN_BLANK_SPRITE, NO_EYES)
  eyeSpots.set(AIR_BODY_SPRITE, HeroPicture.AIR_EYE_SPOTS)
}
//
// An empty sprite-sized canvas (the hitbox sprite while the run pass draws).
//
function blankFrame() {
  const canvas = document.createElement('canvas')
  canvas.width = SPRITE_SIZE
  canvas.height = SPRITE_SIZE
  return canvas
}
//
// The finished run body bake: note its colours by the near leg.
//
function runBodyGraded(k, canvas) {
  runBodyTonesFor.set(k, HeroLegs.sampleBodyTones(canvas))
}
//
// The finished idle body bake: note its colours over its legs.
//
function idleBodyGraded(k, canvas) {
  idleBodyTonesFor.set(k, HeroLegs.sampleBodyTones(canvas, HeroPicture.IDLE_HIP_POINTS[1]))
}
//
// The finished body in the air: likewise.
//
function airBodyGraded(k, canvas) {
  airBodyTonesFor.set(k, HeroLegs.sampleBodyTones(canvas, HeroPicture.AIR_HIP_POINTS[1]))
}
//
// A finished picture of him turned: likewise.
//
function turnBodyGraded(name, k, canvas) {
  turnBodyTonesFor.get(k).set(name, HeroLegs.sampleBodyTones(canvas, HeroPicture.IDLE_HIP_POINTS[1]))
}
//
// Grains one baked frame, lets the caller read the finished pixels, and
// hands it to Kaplay.
//
function commitHeroFrame(k, spriteName, canvas, onGraded = null) {
  if (!canvas) return
  applyForestGameplaySharpBake(canvas, HERO_GRAIN_SEED)
  onGraded?.(k, canvas)
  k.loadSprite(spriteName, canvas, SMOOTH)
  canvas.width = 0
  canvas.height = 0
}
//
// Every baked hero frame name, for the "fully baked on this k" check.
//
function heroFrameSpriteNames() {
  const P = HERO_SPRITE_PREFIX
  return [
    `${P}_0_0`,
    `${P}_closed`,
    ...DOZE_LIDS.map((_, i) => dozeSpriteName(i)),
    ...SQUINT_WAYS.map(squintSpriteName),
    ...LOOK_VECTORS.map((_, i) => `${P}_look_${i}`),
    ...WINK_SIDES.map(side => heroWinkSpriteName(P, side)),
    ...peekFrames().map(({ name }) => name),
    RUN_BODY_SPRITE,
    ...turnFrames().map(({ name }) => name),
    RUN_BLANK_SPRITE,
    AIR_BODY_SPRITE,
    ...Object.values(EYE_SPRITES)
  ]
}
//
// Idle sprite for the smoothed look offset. The sprite is mirrored while the
// hero faces left, so the look is mirrored too — the pupils keep pointing at
// their target whichever way he faces.
//
function idleLookSpriteName(inst) {
  return heroLookSpriteName(HERO_SPRITE_PREFIX, (inst.eyeOffsetX ?? 0) * inst.direction, inst.eyeOffsetY ?? 0)
}
//
// Kaplay contact, or a level-owned carrier that pins the hero every frame
// (e.g. a stick riding a creature) — its teleported collider loses contact
// most frames. A rising hero is never grounded, so a launch is not undone:
// Kaplay keeps the platform one physics step after a launch, and counting
// that as ground flashed the idle stance between the crouch and the stretch.
//
function isHeroGrounded(inst) {
  const ch = inst.character
  if ((ch?.vel?.y ?? 0) < 0) return false
  return Boolean(ch?.isGrounded?.() || inst.carrierGrounded)
}
//
// Aborts a blocked pre-jump squash so the hero returns to idle instead of
// staying stuck in the squat frame under a low platform ceiling.
//
function cancelJumpSquash(inst) {
  inst.isSquashing = false
  inst.squashTimer = 0
  inst.jumpPhase = 'none'
  inst.jumpCeilingBonk = false
}
//
// Head hits a branch/platform mid-jump: kill upward velocity, restore full
// standing hitbox, and keep falling (no tucked peak pose stuck under wood).
//
function resolveJumpCeilingBonk(inst) {
  const ch = inst.character
  if (!ch?.exists?.()) return
  if (inst.jumpCeilingBonk) {
    //
    // Kill only upward motion — let gravity pull the hero down after the hit
    //
    if (ch.vel && ch.vel.y < 0) ch.vel.y = 80
    return
  }
  if (inst.jumpPhase !== 'jumping' && !inst.wasJumping) return
  const velY = ch.vel?.y ?? 0
  //
  // Only while rising into a real underside contact (not "near" overhead wood)
  //
  if (velY >= 0) return
  if (!isHeadAgainstCeiling(inst, true)) return
  inst.jumpCeilingBonk = true
  inst.jumpPhase = 'jumping'
  inst.wasJumping = true
  //
  // Stop the rise and start a soft fall from the contact point
  //
  if (ch.vel) ch.vel.y = 80
  //
  // Force syncJumpCollision to rebuild the full standing box
  //
  inst.jumpCollisionTuck = -1
  inst.jumpCollisionLift = -1
  syncJumpCollision(inst)
  showInAir(inst)
}
//
// True when a platform underside sits against / just above the hero's head.
// Airborne mode requires actual underside contact — a distant log above the
// trampoline must not cancel the bounce at takeoff.
//
function isHeadAgainstCeiling(inst, airborneOk = false) {
  const ch = inst.character
  if (!ch?.exists?.()) return false
  if (!airborneOk) {
    if (typeof ch.isGrounded !== 'function' || !isHeroGrounded(inst)) return false
  }
  const headTop = ch.pos.y + (inst.collisionBaseOffsetY ?? -16) - (inst.collisionBaseHeight ?? 74) / 2
  const heroFeetY = ch.pos.y + (inst.collisionBaseOffsetY ?? -16) + (inst.collisionBaseHeight ?? 74) / 2
  const heroHalfW = (inst.collisionBaseWidth ?? 40) / 2 + 6
  const heroLeft = ch.pos.x - heroHalfW
  const heroRight = ch.pos.x + heroHalfW
  const platforms = [...inst.k.get(CFG.game.platformName), ...inst.k.get('platform')]
  for (const obj of platforms) {
    if (!obj?.exists?.() || obj === ch || obj.hidden || obj.pos.y < -5000) continue
    if (obj.is?.('startBranch')) continue
    if (obj.is?.(CFG.game.noCeilingTag)) continue
    //
    // Hidden/off-screen pads must not count as ceilings
    //
    if (obj.pos.y > 5000) continue
    const rect = getPlatformWorldRect(obj)
    if (!rect) continue
    const hOverlap = heroRight > rect.left && heroLeft < rect.right
    if (!hOverlap) continue
    const standingOn = heroFeetY >= rect.top - 6 && heroFeetY <= rect.bottom + 10
    if (standingOn) continue
    if (airborneOk) {
      //
      // Head must actually touch the underside (tight band), not merely be
      // under a platform somewhere above (trampoline under L log).
      //
      const touchingUnderside = rect.bottom >= headTop - 8 && rect.bottom <= headTop + 14
      if (touchingUnderside) return true
      continue
    }
    const overhead = rect.bottom > headTop + 2 && rect.top < headTop + JUMP_CEILING_CLEARANCE
    if (overhead) return true
  }
  return false
}
//
// True when a platform sits directly above the hero with too little room to jump.
//
function isJumpCeilingBlocked(inst) {
  //
  // Heroes without a body component (e.g. drowning hero after unuse('body'))
  // have no isGrounded — treat them as never ceiling-blocked instead of crashing.
  //
  return isHeadAgainstCeiling(inst, false)
}
//
// Polls jump keys every frame (same path as movement). Edge-triggered
// onKeyPress / onPhysicalKeyPress broke after menu→level transitions because
// stale window listeners threw before the level hero handler ran; polling only
// needs isAnyKeyDown, which already drives left/right reliably.
//
function pollJumpInput(inst) {
  if (!inst.isSpawned || inst.controlsDisabled || !inst.controllable) {
    inst.jumpPollHeld = false
    return
  }
  const jumpDown = isAnyKeyDown(inst.k, CFG.controls.jump)
  jumpDown && !inst.jumpPollHeld && attemptHeroJump(inst)
  inst.jumpPollHeld = jumpDown
}
//
// Starts the pre-jump squash when jump keys are pressed and every guard passes.
//
function attemptHeroJump(inst) {
  //
  // controllable=false: no crouch→jump.
  //
  if (!inst.isSpawned || inst.controlsDisabled || inst.jumpDisabled || !inst.controllable) return
  if (isJumpCeilingBlocked(inst)) return
  if (inst.canJump && !inst.isSquashing) {
    inst.isSquashing = true
    inst.squashTimer = 0
    showInAir(inst)
  }
}
//
// World-space AABB for a static platform body (supports topleft and center anchors).
//
function getPlatformWorldRect(obj) {
  const w = obj.width ?? obj.area?.shape?.width ?? 0
  const h = obj.height ?? obj.area?.shape?.height ?? 0
  if (!w || !h) return null
  const offX = obj.area?.offset?.x ?? 0
  const offY = obj.area?.offset?.y ?? 0
  const anchor = obj.anchor ?? 'topleft'
  let left
  let top
  if (anchor === 'topleft' || anchor === 'top' || anchor === 'botleft') {
    left = obj.pos.x + offX
    top = obj.pos.y + offY
  } else {
    left = obj.pos.x + offX - w / 2
    top = obj.pos.y + offY - h / 2
  }
  return { left, top, right: left + w, bottom: top + h }
}
//
// True when every hero frame is registered on this Kaplay instance.
//
function isHeroFrameSetPresentOnK(k) {
  return heroFrameSpriteNames().every(name => heroSpriteExistsOnK(k, name))
}
//
// True when a sprite name is registered on this Kaplay instance.
//
function heroSpriteExistsOnK(k, spriteName) {
  try {
    return Boolean(k.getSprite(spriteName))
  } catch (_) {
    return false
  }
}
//
// Rebakes the frame set on the live k when a frame is missing.
//
function ensureHeroSpriteOnK(inst, spriteName) {
  if (heroSpriteExistsOnK(inst.k, spriteName)) return
  heroFramesBakedFor.delete(inst.k)
  loadHeroSprites(inst.k)
}
//
// Picks the frame the hero's pass draws (the hitbox keeps its blank sprite);
// falls back to the straight-ahead idle frame if missing.
//
function useHeroSprite(inst, spriteName) {
  ensureHeroSpriteOnK(inst, spriteName)
  const name = heroSpriteExistsOnK(inst.k, spriteName) ? spriteName : `${HERO_SPRITE_PREFIX}_0_0`
  if (!heroSpriteExistsOnK(inst.k, name)) return
  inst.currentEyeSprite = name
}
//
// He is shown in the air (poseInAir) from now on.
//
function showInAir(inst) {
  inst.currentEyeSprite !== AIR_BODY_SPRITE && useHeroSprite(inst, AIR_BODY_SPRITE)
}
//
// How far he has come down since he last stood or was thrown up: over
// FALL_HEIGHTS of his height, he squats down dizzy. Carried, in the water, just
// come back or told what to do by a scene, he does not fall.
//
function trackFall(inst, isGrounded) {
  const { fall, character } = inst
  const { y } = character.pos
  const isHeld = !inst.isSpawned || inst.controlsDisabled || inst.carrierPinned || inst.panic || inst.spawnLandGrace > 0
  const isRising = (character.vel?.y ?? 0) < 0
  if (isHeld || isRising || Math.abs(y - fall.y) > FALL_SNAP) fall.top = y
  fall.y = y
  fall.landedFor = isGrounded ? fall.landedFor + inst.k.dt() : 0
  if (fall.landedFor < FALL_HOLD) return
  y - fall.top > COLLISION_HEIGHT * inst.drawScale * FALL_HEIGHTS && !HeroGesture.isDizzy(inst.gesture) && sitDizzy(inst)
  fall.top = y
}
//
// Runs his gestures on: he stands still while he is on the ground (spawned,
// not jumping, eyes not shut by something else) and does nothing. Told to run
// or jump, he drops what he was at, dizzy too. Carried along, he only turns side on. Come to a stop after he has gone to a side (`hasGone`) he stands
// side on for a while, but not under a dream.
// Squatting down of his own accord he breathes out.
//
function tickGesture(inst, isMoving, isGrounded) {
  const still = inst.isSpawned && !isMoving && isGrounded && inst.jumpPhase === 'none' && !inst.isSquashing && !inst.eyesClosed
  isMoving && (inst.hasGone = true)
  if (still && inst.hasGone) {
    inst.hasGone = false
    inst.panic || inst.dreams || inst.carrierPinned || HeroGesture.standAside(inst.gesture)
  }
  HeroGesture.onUpdate(inst.gesture, still && !inst.panic && !inst.controlsDisabled && (!inst.carrierPinned || HeroGesture.isLooking(inst.gesture)), isMoving || inst.isSquashing, inst.k.dt())
  HeroGesture.hasStepped(inst.gesture) && playHeroTurnStepFx(inst)
  HeroGesture.hasSatDown(inst.gesture) && inst.sfx && Sound.playHeroExhale(inst.sfx)
  inst.dozeStill = still
}
//
// Where his trembling has him now (see TREMBLE).
//
function tremble(inst, dt) {
  const { shake } = inst
  const t = inst.trembleT += dt
  const swell = Math.max(0, Math.min(1, perlin2(t * TREMBLE.bouts, NOISE_ROW, TREMBLE_SEED.bout) + TREMBLE.mid))
  const far = TREMBLE.px * (TREMBLE.least + (1 - TREMBLE.least) * swell)
  shake.x = far * perlin2(t * TREMBLE.hz, NOISE_ROW, TREMBLE_SEED.x)
  shake.y = far * TREMBLE.up * perlin2(t * TREMBLE.hz, NOISE_ROW, TREMBLE_SEED.y)
}
//
// Whether he stands still under a dream's bubble: asleep, or about to be.
//
function isDreaming({ dreams, dozeStill }) {
  return dreams && dozeStill
}
//
// Counts how long he has stood still so; anything else wakes him, and
// neither a look at something (one of his own accord for WATCH_SEC only), a squat nor a shaken leg or body lets him doze off. Under
// a dream he does not wait to doze off again, nor squats, nor wakes as he shakes.
//
function tickDoze(inst) {
  inst.dreams && HeroGesture.putOffCrouch(inst.gesture)
  const awake = !inst.dozeStill || isGazing(inst) || (!inst.dreams && (HeroGesture.legShake(inst.gesture) !== null || HeroGesture.isShuddering(inst.gesture))) || HeroGesture.isDizzy(inst.gesture) || HeroGesture.isAfraid(inst.gesture) || HeroGesture.isCrouching(inst.gesture) || HeroGesture.isLooking(inst.gesture)
  const isWatching = Boolean(inst.lookAtPos) && !inst.dreams && inst.dozeStill && inst.watchedFor < WATCH_SEC && !(inst.dozeT > DOZE_DELAY_SEC)
  inst.watchedFor = inst.dozeStill ? inst.watchedFor + (isWatching && !awake ? inst.k.dt() : 0) : 0
  inst.dozeT = awake || isWatching ? 0 : Math.max(inst.dozeT, inst.dreams ? DOZE_DELAY_SEC : 0) + inst.k.dt()
}
//
// A dozing hero's eyes: first they ease to straight ahead, then the lids
// close frame by frame. False while he is awake.
//
function updateDozeEyes(inst) {
  const doze = inst.dozes ? inst.dozeT - DOZE_DELAY_SEC : -1
  if (doze < 0) return false
  const closing = (doze - DOZE_LOOK_SEC) / DOZE_CLOSE_SEC
  let name
  if (closing < 0) {
    easeEyes(inst, 0, 0)
    name = idleLookSpriteName(inst)
  } else {
    name = closing >= 1 ? `${HERO_SPRITE_PREFIX}_closed` : dozeSpriteName(Math.min(DOZE_LIDS.length - 1, Math.floor(closing * DOZE_LIDS.length)))
  }
  inst.currentEyeSprite !== name && useHeroSprite(inst, name)
  return true
}
//
// His eyes as he is afraid: both going shut, or opening one after the other. Once both are open he looks on the same way.
//
function showFear(inst, { one, other }) {
  const { side } = inst.gesture.fear
  const way = side * inst.direction < 0 ? -1 : 1
  inst.eyeOffsetX = inst.targetEyeX = side
  inst.eyeOffsetY = inst.targetEyeY = 0
  let name = idleLookSpriteName(inst)
  if (one === 0) name = `${HERO_SPRITE_PREFIX}_closed`
  else if (one === other && one < 1) name = dozeSpriteName(Math.round((1 - one) * (DOZE_LIDS.length - 1)))
  else if (one < 1) name = peekSpriteName(PEEK.ONE, lidAt(one), way)
  else if (other === 0) name = heroWinkSpriteName(HERO_SPRITE_PREFIX, way)
  else if (other < 1) name = peekSpriteName(PEEK.OTHER, lidAt(other), way)
  inst.currentEyeSprite !== name && useHeroSprite(inst, name)
}
//
// Which of PEEK_LIDS an eye open so far (0 … 1) shows.
//
function lidAt(open) {
  return Math.min(PEEK_LIDS.length - 1, Math.floor(open * PEEK_LIDS.length))
}
function peekSpriteName(eye, lid, side) {
  return `${HERO_SPRITE_PREFIX}_peek_${eye}_${lid}_${side}`
}
//
// The frames of his eyes opening one after the other (see PEEK_LIDS).
//
function peekFrames() {
  return Object.values(PEEK).flatMap(eye => PEEK_LIDS.flatMap((lid, i) => PEEK_SIDES.map(side => ({ name: peekSpriteName(eye, i, side), eye, lid, side }))))
}
//
// The baked frame of the i-th DOZE_LIDS lid.
//
function dozeSpriteName(i) {
  return `${HERO_SPRITE_PREFIX}_doze_${i}`
}
//
// His narrowed eyes turned a way (SQUINT_WAYS).
//
function squintSpriteName(way) {
  return `${HERO_SPRITE_PREFIX}_squint_${way}`
}
//
// The pupils eased toward (x, y) by this frame's share (see EYE_EASE_RATE).
//
function easeEyes(inst, x, y) {
  const share = 1 - Math.exp(-EYE_EASE_RATE * inst.k.dt())
  inst.eyeOffsetX += (x - inst.eyeOffsetX) * share
  inst.eyeOffsetY += (y - inst.eyeOffsetY) * share
}
