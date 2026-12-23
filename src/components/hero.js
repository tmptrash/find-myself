import { CFG } from '../cfg.js'
import { getRGB, isAnyKeyDown } from '../utils/helper.js'
import * as TouchControls from '../utils/touch-controls.js'
import * as Sound from '../utils/sound.js'
import * as HeroPicture from '../utils/hero-picture.js'
import * as HeroLegs from '../utils/hero-legs.js'
import * as HeroGesture from '../utils/hero-gesture.js'
import * as FadeLayer from '../utils/fade-layer.js'
import { applyForestGameplaySharpBake } from '../sections/forest/utils/forest-focus-depth.js'
import {
  bindDefaultHeroFootFx,
  updateHeroFootprints,
  drawHeroFootprints,
  playHeroRunStepFx,
  playHeroLandFx
} from '../utils/hero-foot-fx.js'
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
const RUN_BODY_SPRITE = `${HERO_SPRITE_PREFIX}-run-body`
const RUN_BLANK_SPRITE = `${HERO_SPRITE_PREFIX}-run-blank`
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
// Jump — 7 frames like the sheet: crouch, stretch take-off, rising, peak
// with the legs tucked up, early descent, full-leg descent and the landing
// crouch. The landing crouch is not shown: touching the ground the hero
// goes straight into idle or the run, his body set on the ground at once —
// over LAND_SNAP_FRAMES frames, while his hitbox (grown back to full
// height) settles onto the ground.
//
// Caught with his legs still tucked up (landing near the top of a jump,
// onto a higher platform) he would stand up from the tucked ball to full
// height in one frame. Instead he unfolds over LAND_UNFOLD_SEC — however
// little he was tucked: a short unfold over a slight tuck still read as a
// jerk up — his tuck running back to none through the descent frames
// (UNFOLD_FRAMES, the frame for each tuck share), each drawn with its own
// feet right on the ground (HeroPicture.jumpFeetLift): the feet never leave
// the platform, only the body straightens. A tuck that lifts the feet less
// than LAND_UNFOLD_MIN_RISE px just snaps.
//
const JUMP_FRAME_COUNT = HeroPicture.JUMP_FRAME_COUNT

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
const UNFOLD_FRAMES = [
  { minTuck: 0.8, frame: 3 },
  { minTuck: 0.4, frame: 4 },
  { minTuck: 0, frame: 5 }
]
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
const FOOTPRINT_Z = 9
//
// Idle vocalization: notes drift from the hero's mouth while standing still
// and a soft humming/whistling note plays in the background. Disabled by
// passing `idleVocalization: null` (used by scenes that already render
// another mouth effect, e.g. cold breath in winter levels).
//
const IDLE_NOTE_OFFSET_Y = -28          // Mouth height above hero center (pixels)
const IDLE_NOTE_OFFSET_X = -16          // Notes emerge to the LEFT of the head
const IDLE_NOTE_LIFETIME = 2.2          // How long each note stays visible (seconds)
const IDLE_NOTE_RISE_SPEED = 28         // Vertical drift speed (px/s, upward)
const IDLE_NOTE_DRIFT_AMPLITUDE = 16    // Horizontal sway amplitude (px)
const IDLE_NOTE_DRIFT_FREQ = 1.4        // Horizontal sway frequency (Hz)
const IDLE_NOTE_FONT_SIZE = 22          // Glyph size for drawText
const IDLE_NOTE_Z = 9999                // Render notes in front of every other object
const IDLE_NOTE_EMIT_MIN = 0.6          // Min seconds between note particles
const IDLE_NOTE_EMIT_MAX = 1.6          // Max seconds between note particles
//
// Glyph set per vocalization mode. The 'sleeping' mode (default for the
// anti-hero) shows soft "z-Z" letters to imply quiet snoring instead of
// musical singing.
//
const IDLE_NOTE_GLYPHS = {
  humming: ['♪', '♫', '♩', '♬'],
  whistling: ['♪', '♫', '♩', '♬'],
  sleeping: ['z', 'Z', 'z'],
  childSinging: ['tu', 'ru', 'ruu', 'la', 'laa', 'tu-ru', 'tuuu', 'la-la']
}
//
// Vocalization only starts after the hero has been standing still for
// this many seconds — keeps the audio quiet during normal play and only
// kicks in when the player visibly pauses.
//
const IDLE_VOCALIZATION_DELAY = 2.0
//
// Idle melody the hero hums while standing still — a gentle looping motif
// over the C-major pentatonic (C5 D5 E5 G5 A5). Each entry is
// [frequency, beats]; the note emitter waits for the beat length before the
// next note, so every visible glyph coincides with its pitch and the whole
// stream reads as one synchronized tune. Only the hero is heard — the
// anti-hero produces visual notes but stays silent.
//
const IDLE_MELODY = [
  [659.25, 1], [784.0, 1], [880.0, 1.5], [784.0, 0.5],
  [659.25, 1], [587.33, 1], [523.25, 2],
  [587.33, 1], [659.25, 1], [784.0, 1.5], [659.25, 0.5],
  [587.33, 1], [523.25, 1], [587.33, 2]
]
const IDLE_MELODY_BEAT = 0.42          // Seconds per beat
const IDLE_MELODY_GAP = 0.1            // Silence inserted between notes
const IDLE_MELODY_SUSTAIN = 0.9        // Fraction of the beat the tone rings
//
// How fast the per-note lean pulse decays (for mushrooms / other listeners)
//
const WHISTLE_PULSE_DECAY = 2.8
//
// Module-level kill switch for idle vocalization. Toggled from the scene
// transition code so the menu hero stops emitting notes while the
// pre-level overlay is on screen (notes are drawn at a very high z and
// would otherwise float over the subtitle text).
//
let idleVocalizationSuppressed = false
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
// All of it with the dream's own wait (dream-bubble.js) takes 2 s: the
// level's hint comes soon after he stops.
//
const DOZE_DELAY_SEC = 0.8
const DOZE_LOOK_SEC = 0.25
const DOZE_CLOSE_SEC = 0.75
const DOZE_LIDS = [0.25, 0.33, 0.41, 0.49, 0.57, 0.65, 0.73, 0.82]
//
// His gestures (hero-gesture.js). Side on, standing, he is the run body over
// both legs planted, its eye turned down or up (SIDE_LOOKS), leaning
// round SIDE_PIVOT_Y (px under his middle: where his legs join it); drawn
// aslant, those frames are sampled smoothly (LEANED: his edge came out wavy). Sat down
// dizzy he sits, his legs stretched out before him, and LIGHTS white fireflies circle over
// his head: on a flat ring of LIGHT_RING px round a point LIGHT_UP px over
// his middle, those at its back behind him.
//
const SIDE_LOOKS = {
  down: { x: 0.5, y: 0.86 },
  up: { x: 0.45, y: -0.89 }
}
const SIDE_PIVOT_Y = 24
const LEANED = { singular: true, filter: 'linear' }
const LIGHTS = 6
const LIGHT_UP = 37
const LIGHT_RING = { x: 23, y: 6 }
const LIGHT_TURNS = 0.55
const LIGHT_BOB = 2
const LIGHT_BOB_HZ = 1.7
const LIGHT_CORE = 1.9
const LIGHT_GLOWS = [{ r: 7.5, opacity: 0.14 }, { r: 4.2, opacity: 0.34 }]
const LIGHT_BACK_SHARE = 0.6

export const HEROES = {
  HERO: 'hero',
  ANTIHERO: 'antiHero'
}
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
//
// The idle body's colours over its legs, likewise (each standing leg takes
// those right over it).
//
const idleBodyTonesFor = new WeakMap()
/**
 * Creates hero or anti-hero with full logic setup
 * @param {Object} config - Hero configuration
 * @param {Object} config.k - Kaplay instance
 * @param {number} config.x - X position
 * @param {number} config.y - Y position
 * @param {string} [config.type='hero'] - Character type ('hero' or 'antiHero')
 * @param {boolean} [config.controllable=true] - Whether controlled by keyboard
 * @param {Object} [config.sfx] - AudioContext for sound effects
 * @param {boolean} [config.footFx=true] - Built-in landing dust, footprints and step sounds
 * @param {string|null} [config.stepSoundScene=null] - Scene id for step/land SFX routing
 * @param {boolean} [config.airAnimDuringFlicker=false] - Keep jump anim through brief ungrounded flicker
 * @param {boolean} [config.runDuringFlicker=false] - Keep run cycle through brief ungrounded flicker
 * @param {string} [config.dustColor] - Dust particle color (hex string), defaults to gray
 * @param {boolean} [config.suppressDust=false] - Disable landing and run-start dust
 * @param {boolean} [config.suppressFootprints=false] - Leave no footprints while running
 * @param {boolean} [config.hitboxPadding=0] - Additional padding around collision box (for menu hover/click)
 * @param {boolean} [config.isStatic=false] - If true, no physics/gravity is applied
 * @param {boolean} [config.fixed=config.isStatic] - If true, position is screen-space (HUD indicators); a static
 *   decorative hero left at its default scrolls with the world instead
 * @param {Function} [config.idleNotePostBake] - Grain pass for baked mouth-note glyphs
 * @param {boolean} [config.dozes=false] - Standing still a while, the hero slowly closes his eyes
 * @param {number} [config.drawScale=1] - Draws the whole hero (body and live legs) this much
 *   smaller or bigger round its centre; the hitbox stays as it is (a menu cursor hero)
 * @returns {Object} Hero instance with character, k, type, controllable, sfx, and animation state
 */
export function create(config) {
  const {
    k,
    x,
    y,
    type = HEROES.HERO,
    controllable = type === HEROES.HERO,
    sfx = null,
    scale = HERO_SCALE,
    drawScale = 1,
    footFx = true,
    stepSoundScene = null,
    airAnimDuringFlicker = false,
    runDuringFlicker = false,
    dustColor = null,      // Dust particle color (hex string)
    suppressDust = false,  // Disable landing and run-start dust for this hero
    suppressFootprints = false, // Leave no footprints while running
    isStatic = false,      // If true, no physics (for indicators / decorative heroes)
    fixed = isStatic,      // If true, position is screen-space (HUD); defaults to isStatic
    hitboxPadding = 0,     // Additional padding around collision box (for menu hover/click)
    ambient = false,       // Decorative background character — no collision area
    idleNotePostBake = null, // Optional grain pass for baked mouth-note glyphs
    dozes = false          // Standing still a while, the hero dozes off
  } = config
  //
  // Idle vocalization defaults: the hero whistles a soft tune ('humming'),
  // the anti-hero shows quiet "z-Z" sleeping glyphs without sound. Scenes
  // can override by passing an explicit `idleVocalization` (use `null` to
  // disable entirely — useful when another mouth effect like cold breath
  // is already rendered).
  //
  const defaultVocalization = type === HEROES.ANTIHERO ? 'sleeping' : 'humming'
  const idleVocalization = config.idleVocalization !== undefined ? config.idleVocalization : defaultVocalization
  const collisionOffsetX = COLLISION_OFFSET_X - hitboxPadding
  const collisionOffsetY = COLLISION_OFFSET_Y - hitboxPadding
  const collisionWidth = COLLISION_WIDTH + hitboxPadding * 2
  const collisionHeight = COLLISION_HEIGHT + hitboxPadding * 2
  loadHeroSprites(k)
  //
  // His body's options, kept: Kaplay reads them every frame (setCarried).
  //
  const bodyOpts = {}
  const character = k.add([
    k.sprite(RUN_BLANK_SPRITE),
    k.pos(x, y),
    //
    // Ambient decorative characters skip collision detection — they only move via manual
    // position updates and never interact with platforms or other entities. Without k.area()
    // they remain invisible in Kaplay debug mode (no hitbox outline rendered).
    //
    ...(!ambient ? [k.area({
      shape: new k.Rect(
        k.vec2(collisionOffsetX, collisionOffsetY),
        collisionWidth,
        collisionHeight
      )
    })] : []),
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
    type,
    drawScale,
    clipOut: null,
    look: null,
    drawFn: null,
    fadeFn: null,
    fadeRect: null,
    controllable,
    isStatic,
    fixed,
    sfx,
    footFx,
    footEffectsEnabled: footFx !== false,
    stepSoundScene,
    airAnimDuringFlicker,
    runDuringFlicker,
    spritePrefix: HERO_SPRITE_PREFIX,
    dustColor,
    suppressDust,
    suppressFootprints,
    speed: CFG.game.moveSpeed,
    runCarry: 0,      // Fraction of a pixel his last run step left over (runStep)
    jumpForce: config.jumpForce ?? CFG.game.jumpForce,
    direction: 1,
    canJump: true,
    runPhase: 0,      // Gait phase 0..1 while running
    runPoseOn: false, // The run pass draws the body and live legs this frame
    standDy: 0,       // Standing frames' shift onto the ground line (px)
    bodyY: null,      // World Y the body was drawn at last frame
    poseGrounded: false, // On the ground when the body was last posed
    blinkLeft: 0,     // Seconds of blinking left (startBlink)
    dozes,            // Dozes off standing still (see DOZE_DELAY_SEC)
    freePos: false,   // Set by a level while he rides something moving slowly: his position is not rounded to whole pixels
    dozeStill: false, // Stands still on the ground, as dozing off counts it
    dozeT: 0,         // Seconds he has stood still on the ground
    legs: HeroLegs.create(k, runBodyTonesFor.get(k) ?? null),
    standLegs: HeroLegs.create(k, idleBodyTonesFor.get(k) ?? null, { standing: true }),
    standLegsOn: false, // The idle body stands on its live legs this frame
    surfaceCandidates: [], // Platforms the leg rays test this frame
    surfaceRay: null, // Optional (x, fromY, depth) => surface Y | null — a level's ground line for the feet
    isRunning: false,
    wasJumping: false,
    jumpFrame: 0,     // Current jump animation frame
    jumpPhase: 'none', // 'squashing', 'jumping', 'none'
    squashTimer: 0,   // Timer for pre-jump squash animation
    isSquashing: false, // Flag for pre-jump squash
    landSnapFrames: 0, // Frames left after touchdown in which the body stands on the ground at once
    landUnfold: 0,    // Tuck share (1 at a jump's top) a hero caught tucked still unfolds from
    landUnfoldFrom: 1, // Tuck share the unfold started at
    crouchTimer: 0,   // Remaining time the hero is forced into the squat pose
    isCrouching: false, // True while crouchTimer > 0 and hero is grounded
    eyeOffsetX: 0,
    eyeOffsetY: 0,
    targetEyeX: 0,
    targetEyeY: 0,
    eyeTimer: 0,
    eyeWait: EYE_ANIM_MIN_DELAY + Math.random() * (EYE_ANIM_MAX_DELAY - EYE_ANIM_MIN_DELAY), // Seconds till the next idle look
    panic: false,
    panicIn: 0,
    panicDir: -1,
    panicLook: null,
    shake: { x: 0, y: 0 },
    shakeIn: 0,
    currentEyeSprite: null,
    eyesClosed: false,  // When true, idle uses the closed-eyes sprite (calm)
    //
    // When true with eyesClosed: closed eyes only while standing still;
    // running still uses the normal run cycle (celebration / calm idle look)
    //
    awakeOverride: false, // When true, idle vocalization is paused (hero forced awake)
    lookAtPos: null,
    isDying: false,
    gesture: HeroGesture.create(), // What he does of his own accord standing still, or dizzy
    isFaded: false,   // Being drawn whole into the fade layer
    isSubmerging: false,  // Forest lake sink — scene drives Y; skip physics/anim pipeline
    isSpawned: false,   // Flag to prevent controls before spawn completes
    invulnerabilityTimer: 0,  // Timer for spawn invulnerability
    isInvulnerable: false,  // Flag for spawn invulnerability
    //
    // Base collision-box params (in local sprite space) cached so the jump
    // leg-tuck can shrink the box from the bottom and restore it on landing.
    //
    collisionBaseOffsetX: collisionOffsetX,
    collisionBaseOffsetY: collisionOffsetY,
    collisionBaseWidth: collisionWidth,
    collisionBaseHeight: collisionHeight,
    jumpCollisionScale: 1,      // Current collision height / base height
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
    //
    // After a letter dialog closes on Space, ignore jump until jump keys are released
    //
    jumpKeyReleaseGate: false,
    controlsDisabled: false,  // Flag to temporarily disable controls during zone transitions
    jumpDisabled: false,      // Flag to block only jumping while movement stays free (e.g. intro hints)
    footprints: [],          // Trail of footprints left by walking, fade out over FOOTPRINT_LIFETIME
    lastFootprintFoot: 1,    // Alternates between -1 (left foot) and +1 (right foot)
    //
    // Idle vocalization state: notes drift up from the mouth and a soft
    // humming/whistling sound plays while the hero stands still.
    //
    idleVocalization,
    idleNotePostBake,
    idleNotes: [],
    idleNoteEmitTimer: IDLE_NOTE_EMIT_MIN + Math.random() * (IDLE_NOTE_EMIT_MAX - IDLE_NOTE_EMIT_MIN),
    idleMelodyIndex: 0,
    idleStillTime: 0,
    whistlePulse: 0,
    whistleLeanSide: 1
  }
  inst.groundAt = surfaceBelow.bind(null, inst)
  idleNotePostBake && ensureIdleNoteGlyphSprites(k, idleNotePostBake)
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
  bindDefaultHeroFootFx(inst, config)
  const auxLayers = [drawLayer]
  //
  // Footprint renderer: a single fixed entity that draws and ages footprints
  // for this hero. Drawn behind the player so prints sit on the ground.
  //
  if (footFx && !suppressFootprints) {
    auxLayers.push(k.add([
      k.z(FOOTPRINT_Z),
      {
        update() {
          updateHeroFootprints(inst)
        },
        draw() {
          drawHeroFootprints(k, inst)
        }
      }
    ]))
  }
  //
  // Idle vocalization renderer: drifts music notes above the hero's mouth.
  // Drawn slightly above the player (z = IDLE_NOTE_Z) so notes never hide
  // behind the sprite while it animates.
  //
  if (idleVocalization) {
    auxLayers.push(k.add([
      k.z(IDLE_NOTE_Z),
      {
        update() {
          onUpdateIdleNotes(inst)
        },
        draw() {
          drawIdleNotes(k, inst)
        }
      }
    ]))
  }
  inst.auxLayers = auxLayers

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
 * Bakes the hero's frames (idle looks, closed eyes, winks, run, jump) into
 * a live Kaplay instance once; every hero and anti-hero shares them.
 * Does nothing until loadHeroPicture() has resolved.
 * @param {Object} k - Kaplay instance
 */
export function loadHeroSprites(k) {
  if (heroFramesBakedFor.has(k)) return
  bakeHeroFrames(k)
  isHeroFrameSetPresentOnK(k) && heroFramesBakedFor.add(k)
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
  on && bakeRunPanic(inst.k)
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
 * Whether the hero stands still on the ground, told nothing and shutting
 * his eyes for nobody.
 * @param {Object} inst - Hero instance
 * @returns {boolean}
 */
export function standsStill(inst) {
  return inst.gesture.still
}

/**
 * Has the hero turn side on and look down or up at something while he
 * stands still (null: no more).
 * @param {Object} inst - Hero instance
 * @param {{dir: number, up: boolean}|null} look - The side it is on (-1 left, 1 right), and whether it is up
 */
export function setSideLook(inst, look) {
  HeroGesture.setLook(inst.gesture, look)
  look && HeroGesture.isLooking(inst.gesture) && (inst.direction = look.dir)
}

/**
 * Sits the hero down with his head going round, as after a fall from high.
 * @param {Object} inst - Hero instance
 */
export function sitDizzy(inst) {
  HeroGesture.dizzy(inst.gesture)
}

/**
 * Forces the character awake: idle vocalization stops and eyes shut by the
 * singing reopen on the next update. Used by the menu while the player
 * hovers an anti-hero so the central hero wakes up and watches it; clearing
 * the override lets him doze off and resume the idle tune by himself.
 * @param {Object} inst - Hero instance
 * @param {boolean} awake - True to hold the character awake
 */
export function setAwakeOverride(inst, awake) {
  inst.awakeOverride = !!awake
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
  //
  // Any external eye-state change overrides a singing-induced closure, so
  // the idle-notes updater never force-reopens eyes shut by drowning,
  // meditation or a calm pose.
  //
  inst.eyesClosedBySinging = false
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
  inst.isCrouching = false
  inst.crouchTimer = 0
  inst.jumpPhase = 'none'
  inst.jumpFrame = 0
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
  const lights = HeroGesture.sitShare(inst.gesture)
  lights > 0 && drawDizzyLights(inst, lights, false)
  if (inst.runPoseOn) drawRunPose(inst)
  else if (inst.standLegsOn) drawIdlePose(inst)
  else drawStanding(inst)
  lights > 0 && drawDizzyLights(inst, lights, true)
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
 * @param {number} [cfg.opacity=1] - Shared opacity
 */
export function drawStandingHero(k, legs, cfg) {
  const { x, y, sprite, flipX = false, opacity = 1 } = cfg
  poseStandingLegs(legs, x, y, cfg.groundY ?? null, cfg.groundAt, flipX)
  drawBodyOverStandLegs(k, legs, sprite, x, y, flipX, opacity)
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
 * @param {boolean} front - The part over the body (else the one behind it)
 */
export function drawStandingHeroLegs(legs, cfg, front) {
  const opacity = cfg.opacity ?? 1
  if (front) {
    HeroLegs.drawFront(legs, opacity, legsLook(cfg.look, legs))
    return
  }
  poseStandingLegs(legs, cfg.x, cfg.y, cfg.groundY ?? null, null, cfg.flipX)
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
 * @param {number} [cfg.opacity=1] - Shared opacity
 */
export function drawRunningHero(k, legs, cfg) {
  const { x, y, facing, phase, groundY, opacity = 1 } = cfg
  HeroLegs.pose(legs, { x, y, facing, phase, groundAt: cfg.groundAt ?? flatGroundAt.bind(null, groundY), dt: 0 })
  drawRunBodyOverLegs(k, legs, x, y, facing, opacity)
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
 * Globally suppresses idle vocalization (visual notes + whistle sounds)
 * for every hero/anti-hero instance. Used by the pre-level transition
 * overlay so the menu hero's notes don't bleed in front of the subtitle.
 */
export function suppressIdleVocalization() {
  idleVocalizationSuppressed = true
}

/**
 * Re-enables idle vocalization after a previous suppressIdleVocalization()
 * call. Pre-existing per-instance settings (idleVocalization: null) are
 * unaffected — only the module-level kill switch is released.
 */
export function unsuppressIdleVocalization() {
  idleVocalizationSuppressed = false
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

function heroJumpSpriteName(frame) {
  return `${HERO_SPRITE_PREFIX}-jump-${frame}`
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
  const isTold = inst.isSpawned && !inst.controlsDisabled && !HeroGesture.isDizzy(inst.gesture)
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
    // Effective movement this frame, read by idle vocalization and the
    // horizontal-fall twig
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
  // Clear dialog Space gate only after jump keys have been fully released
  // for a beat — prevents key-repeat / same-frame Space from re-crouching.
  //
  if (inst.jumpKeyReleaseGate) {
    const jumpHeld = isAnyKeyDown(inst.k, CFG.controls.jump)
    if (jumpHeld) {
      inst.jumpKeyReleaseHold = 0
    } else {
      inst.jumpKeyReleaseHold = (inst.jumpKeyReleaseHold || 0) + inst.k.dt()
      //
      // Hold the gate longer so dialog Space cannot chain into wood jumps
      //
      if (inst.jumpKeyReleaseHold >= 0.22) {
        inst.jumpKeyReleaseGate = false
        inst.jumpKeyReleaseHold = 0
        inst.canJump = true
      }
    }
  }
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
  //
  // Forced crouch pose (e.g. bug touch reaction). Holds the hero in the
  // squat sprite for a short duration and blocks the rest of the animation
  // pipeline so running/idle frames don't immediately override it.
  //
  if (inst.crouchTimer > 0 && isGrounded) {
    inst.crouchTimer -= inst.k.dt()
    if (inst.crouchTimer <= 0) {
      inst.crouchTimer = 0
      inst.isCrouching = false
    } else {
      inst.isCrouching = true
      if (inst.jumpFrame !== 0) {
        inst.jumpFrame = 0
        useHeroSprite(inst, heroJumpSpriteName(0))
      }
      inst.character.flipX = inst.direction === -1
      return
    }
  }
  //
  // Handle pre-jump squash animation (only when grounded)
  //
  if (inst.isSquashing && isGrounded) {
    inst.landUnfold = 0
    //
    // Dialog Space must never finish a crouch→launch on wood platforms
    //
    if (inst.jumpKeyReleaseGate || inst.controlsDisabled || inst.jumpDisabled || !inst.controllable) {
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
    // On the ground he only squashes (frame 0): the squash was tuned down
    // to JUMP_SQUASH_TIME for a jump that answers at once, too short for a
    // stretch frame of its own — the stretch (frame 1) shows as he rises
    // (the air frames below pick it by his speed)
    //
    if (inst.jumpFrame !== 0) {
      inst.jumpFrame = 0
      useHeroSprite(inst, heroJumpSpriteName(0))
    }
    //
    // The squash frame shrinks the hitbox with the body
    //
    syncJumpCollision(inst)

    if (inst.squashTimer >= JUMP_SQUASH_TIME) {
      //
      // Squash animation complete - actually jump!
      //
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
      const velocity = inst.character.vel.y
      let targetFrame = inst.jumpFrame
      if (inst.jumpCeilingBonk) {
        //
        // After a ceiling hit stay at full-body descent frames
        //
        targetFrame = velocity < 200 ? 4 : 5
      } else if (velocity < -400) {
        targetFrame = 1
      } else if (velocity < -150) {
        targetFrame = 2
      } else if (velocity < 100) {
        targetFrame = 3
      } else if (velocity < 400) {
      targetFrame = 4
    } else {
        targetFrame = 5
    }
    if (targetFrame !== inst.jumpFrame) {
      inst.jumpFrame = targetFrame
        useHeroSprite(inst, heroJumpSpriteName(targetFrame))
    }
      syncJumpCollision(inst)
    if (!inst.wasJumping) {
      inst.runPhase = 0
      inst.isRunning = false
      inst.wasJumping = true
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
      inst.jumpFrame = 0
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
    // Caught tucked: the unfold's descent frames show before idle or the run
    //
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
    if (!inst.isRunning && !inst.wasJumping) {
      inst.runPhase = 0
      //
      // Create dust particles when starting to run (skip in water)
      //
      !inst.suppressDust && inst.onSpawnRunStartDust?.(inst, inst.direction)
    }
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
  inst.jumpFrame = 0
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
  inst.jumpCollisionScale = scale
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
  if (HeroGesture.isSideOn(inst.gesture)) {
    inst.currentEyeSprite !== RUN_BLANK_SPRITE && useHeroSprite(inst, RUN_BLANK_SPRITE)
    return
  }
  const turning = HeroGesture.turnFrame(inst.gesture)
  if (turning >= 0) {
    useHeroSprite(inst, turnSpriteName(inst.gesture.isUp ? 'up' : 'down', turning))
    return
  }
  if (HeroGesture.isDizzy(inst.gesture)) {
    inst.eyeOffsetX = inst.gesture.eyes.x
    inst.eyeOffsetY = inst.gesture.eyes.y
    useHeroSprite(inst, idleLookSpriteName(inst))
    return
  }
  if (updateDozeEyes(inst)) return
  //
  // Eye animation: look along the direction to lookAtPos if set (straight
  // ahead when it is close), otherwise wander between straight ahead and
  // the look directions round the eye
  //
  if (HeroGesture.rubbing(inst.gesture)) {
    inst.targetEyeX = HeroGesture.SCRATCH_LOOK.x * (inst.gesture.rub.leg ? -1 : 1)
    inst.targetEyeY = HeroGesture.SCRATCH_LOOK.y
  } else if (HeroGesture.isLooking(inst.gesture)) {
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

//
// True when the hero/anti-hero meets all conditions to emit idle notes
// and (for the hero only) the whistle sound. The sfx gate is intentionally
// lenient so the anti-hero still shows visual notes even when no audio
// instance is passed in. Decorative (non-controllable / static) characters
// — e.g. the central hero on the main menu — bypass the spawn/ground
// checks so they can vocalize without needing a level scene around them.
//
function canVocalize(inst) {
  if (idleVocalizationSuppressed) return false
  if (inst.awakeOverride) return false
  if (HeroGesture.isDizzy(inst.gesture) || HeroGesture.isLooking(inst.gesture)) return false
  if (!inst.idleVocalization) return false
  if (!inst.character?.exists?.()) return false
  if (inst.isDying) return false
  if (inst.controlsDisabled) return false
  if (inst.isRunning || inst.wasJumping) return false
  //
  // Held movement keys also block vocalization: while the closed-eyes hold
  // suppresses the run animation, isRunning stays false even though the hero
  // is moving — without this check the singing (and the shut eyes) would
  // never end once movement starts, freezing the idle frame during a run.
  //
  if (inst._effectivelyMoving) return false
  const isDecorative = inst.controllable === false || inst.isStatic === true
  if (!isDecorative) {
    if (!inst.isSpawned) return false
    if (!inst.character.isGrounded?.()) return false
  }
  return true
}

//
// Updates floating note particles and schedules new emissions + hum sounds.
// Run every frame; cheap when no notes are alive and vocalization is off.
//
function onUpdateIdleNotes(inst) {
  const dt = inst.k.dt()
  decayWhistlePulse(inst)
  const active = canVocalize(inst)
  //
  // Track how long the hero has been continuously idle. Moving, jumping,
  // dying, etc. all reset the timer so the singing only starts after a
  // visible pause.
  //
  if (active) {
    inst.idleStillTime += dt
    } else {
    inst.idleStillTime = 0
  }
  //
  // The singing hero keeps his eyes serenely shut while notes flow from his
  // mouth. Only a closure made HERE is reopened when the song ends — eyes
  // shut externally (drowning, meditation, calm pose) are left untouched.
  //
  const singing = active && inst.idleStillTime >= IDLE_VOCALIZATION_DELAY
  if (singing && !inst.eyesClosed) {
    inst.eyesClosed = true
    inst.eyesClosedBySinging = true
  } else if (!singing && inst.eyesClosedBySinging) {
    inst.eyesClosedBySinging = false
    inst.eyesClosed = false
  }
  //
  // The melody restarts from its first note whenever the song is interrupted.
  //
  !singing && (inst.idleMelodyIndex = 0)
  //
  // Always age + drift existing notes so they fade out naturally if the
  // hero starts moving mid-emission.
  //
  for (const note of inst.idleNotes) {
    note.age += dt
    note.x = note.baseX + Math.sin((note.age + note.driftPhase) * IDLE_NOTE_DRIFT_FREQ * Math.PI * 2) * IDLE_NOTE_DRIFT_AMPLITUDE * (note.age / IDLE_NOTE_LIFETIME)
    note.y -= IDLE_NOTE_RISE_SPEED * dt
  }
  inst.idleNotes = inst.idleNotes.filter(n => n.age < IDLE_NOTE_LIFETIME)
  //
  // Only emit fresh notes/sounds after the idle warm-up has elapsed.
  //
  if (!active) return
  if (inst.idleStillTime < IDLE_VOCALIZATION_DELAY) return
  //
  // Single timer drives both the visual glyph and (for the hero) the
  // whistle note, so every note the player sees coincides with the
  // matching pitch in the audio. The timer follows the melody rhythm: each
  // note holds for its beat count before the next one is emitted.
  //
  inst.idleNoteEmitTimer -= dt
  if (inst.idleNoteEmitTimer <= 0) {
    const [, beats] = IDLE_MELODY[inst.idleMelodyIndex % IDLE_MELODY.length]
    spawnIdleNote(inst)
    playIdleVocalNote(inst)
    //
    // Pulse for listeners (e.g. L1 mushrooms leaning with each whistle note)
    //
    inst.whistlePulse = 1
    inst.whistleLeanSide = (inst.idleMelodyIndex % 2 === 0) ? 1 : -1
    inst.idleNoteEmitTimer = beats * IDLE_MELODY_BEAT + IDLE_MELODY_GAP
    inst.idleMelodyIndex = (inst.idleMelodyIndex + 1) % IDLE_MELODY.length
  }
}
//
// Decays the whistle lean pulse each frame (mushrooms / other listeners read it)
//
function decayWhistlePulse(inst) {
  if (!inst.whistlePulse) return
  inst.whistlePulse = Math.max(0, inst.whistlePulse - inst.k.dt() * WHISTLE_PULSE_DECAY)
}

//
// Pushes a new note particle beside the hero's mouth — offset to the LEFT
// of the head so the stream never covers the face.
//
function spawnIdleNote(inst) {
  const ch = inst.character
  if (!ch?.pos) return
  const mouthX = ch.pos.x + IDLE_NOTE_OFFSET_X
  const mouthY = ch.pos.y + IDLE_NOTE_OFFSET_Y
  const glyphs = IDLE_NOTE_GLYPHS[inst.idleVocalization] || IDLE_NOTE_GLYPHS.humming
  inst.idleNotes.push({
    baseX: mouthX,
    x: mouthX,
    y: mouthY,
    age: 0,
    driftPhase: Math.random(),
    glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
    angle: (Math.random() - 0.5) * 18
  })
}

//
// Picks a pleasant pitch from the hero's scale and triggers a soft whistle
// note through the shared sound system. The anti-hero and any "sleeping"
// vocalization stay silent on purpose — only the hero is heard, while
// other characters still get visual glyphs for atmosphere.
//
function playIdleVocalNote(inst) {
  if (!inst.sfx) return
  if (inst.type === HEROES.ANTIHERO) return
  if (inst.idleVocalization === 'sleeping') return
  //
  // Pitch and length come from the current melody step so the audio follows
  // the same tune the floating note glyphs visualize.
  //
  const [frequency, beats] = IDLE_MELODY[inst.idleMelodyIndex % IDLE_MELODY.length]
  Sound.playIdleHumNote(inst.sfx, {
    frequency,
    duration: beats * IDLE_MELODY_BEAT * IDLE_MELODY_SUSTAIN,
    whistleMode: true
  })
}

//
// Renders the live note glyphs above the hero. Notes fade from full opacity
// at birth to zero just before they expire.
//
function drawIdleNotes(k, inst) {
  if (!inst.idleNotes?.length) return
  const fontName = CFG?.visual?.fonts?.regularFull
  const useSprites = Boolean(inst.idleNotePostBake && k._idleNoteGlyphMap)
  for (const note of inst.idleNotes) {
    const fade = 1 - note.age / IDLE_NOTE_LIFETIME
    const alpha = Math.max(0, Math.min(1, fade))
    const opacity = alpha * 0.85
    if (useSprites) {
      const baked = k._idleNoteGlyphMap[note.glyph]
      baked && k.drawSprite({
        sprite: baked.name,
        pos: k.vec2(note.x, note.y),
        anchor: 'center',
        angle: note.angle,
        color: k.rgb(255, 255, 255),
        opacity,
        //
        // Native bake dimensions — squashing into a square would shrink glyphs vs drawText.
        //
        width: baked.width,
        height: baked.height
      })
    } else {
      k.drawText({
        text: note.glyph,
        pos: k.vec2(note.x, note.y),
        size: IDLE_NOTE_FONT_SIZE,
        anchor: 'center',
        color: k.rgb(255, 255, 255),
        opacity,
        angle: note.angle,
        font: fontName
      })
    }
  }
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
  // Play landing sound and create dust if was in air (once per cooldown)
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
// Moves the gait on; a foot plants
// RUN_STEPS_PER_CYCLE times a cycle (step sound + footprint each time).
//
function advanceRunPhase(inst) {
  const before = Math.floor(inst.runPhase * RUN_STEPS_PER_CYCLE)
  inst.runPhase = (inst.runPhase + inst.k.dt() / HeroLegs.RUN_CYCLE_SEC) % 1
  Math.floor(inst.runPhase * RUN_STEPS_PER_CYCLE) !== before && playHeroRunStepFx(inst, 0)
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
  inst.bodyY = ch.pos.y + (inst.runPoseOn ? inst.legs.bodyDy : inst.standLegsOn ? inst.standLegs.bodyDy : inst.standDy)
}
//
// This frame's picture: a tucked landing's unfold, a hero caught by the
// ground after his own update ran (`touchdown`: on the ground this frame,
// in the air the last one; still in his fall frame: held where his body was
// drawn a frame ago — at the caught, sunk-in hitbox it dipped and sprang
// back up as he landed; only for that one frame: a hero whose jump state
// outlives his landing — his update skipped while he is not his player's,
// on a level's load or in a scene — would stay frozen in the air), idle on
// his live legs, a standing frame, or the run.
//
function posePicture(inst, touchdown) {
  const ch = inst.character
  if (touchdown && inst.jumpPhase === 'jumping' && inst.bodyY !== null && inst.landUnfold <= 0) {
    holdBody(inst)
    return
  }
  if (inst.landUnfold > 0) {
    poseUnfold(inst)
    return
  }
  const landed = inst.landSnapFrames > 0
  landed && inst.landSnapFrames--
  const on = inst.currentEyeSprite === RUN_BLANK_SPRITE
  const dt = inst.runPoseOn ? inst.k.dt() : 0
  inst.runPoseOn = on
  if (!on) {
    isIdleSprite(inst.currentEyeSprite) ? poseIdle(inst, landed) : poseStanding(inst)
    return
  }
  inst.standLegsOn = false
  inst.surfaceCandidates = inst.k.get(CFG.game.platformName)
  HeroLegs.pose(inst.legs, { x: ch.pos.x, y: ch.pos.y, facing: inst.direction, phase: inst.runPhase, groundAt: inst.groundAt, dt, feet: sideFeet(inst) })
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
  inst.surfaceCandidates = inst.k.get(CFG.game.platformName)
  HeroLegs.poseStand(inst.standLegs, { x: ch.pos.x, y: ch.pos.y, groundAt: inst.groundAt, dt: landed ? 0 : inst.k.dt(), facing: ch.flipX ? -1 : 1, sit: HeroGesture.sitShare(inst.gesture), rub: HeroGesture.rubbing(inst.gesture), turn: turnOf(inst) })
  inst.standDy = inst.standLegs.bodyDy
}
//
// How far he is on his way side on, for his standing legs; null facing the player.
//
function turnOf(inst) {
  const share = HeroGesture.turnShare(inst.gesture)
  return share > 0 ? { share, facing: inst.direction, feet: inst.gesture.feet } : null
}
//
// Where his feet are as he stands side on; null as he runs.
//
function sideFeet(inst) {
  return !inst.isRunning && HeroGesture.isSideOn(inst.gesture) ? inst.gesture.feet : null
}
//
// A standing frame drawn where the body was last frame.
//
function holdBody(inst) {
  inst.standLegsOn = false
  inst.runPoseOn = false
  inst.standDy = inst.bodyY - inst.character.pos.y
}
//
// An unfolding frame is drawn as far down as its feet are lifted in it,
// so they stand on the ground under the full-height hitbox.
//
function poseUnfold(inst) {
  inst.standLegsOn = false
  inst.runPoseOn = false
  inst.standDy = HeroPicture.jumpFeetLift(inst.jumpFrame)
}
//
// Runs a tucked landing's unfold on; true while it still shows (its
// descent frame for the tuck left), false once it is done and idle or the
// run takes over, the body set on the ground at once.
//
function unfoldLanding(inst) {
  inst.landUnfold = Math.max(0, inst.landUnfold - inst.k.dt() / LAND_UNFOLD_SEC * inst.landUnfoldFrom)
  if (inst.landUnfold <= 0) {
    inst.landSnapFrames = LAND_SNAP_FRAMES
    return false
  }
  const frame = UNFOLD_FRAMES.find(f => inst.landUnfold >= f.minTuck).frame
  inst.jumpFrame = frame
  useHeroSprite(inst, heroJumpSpriteName(frame))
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
    inst.surfaceCandidates = inst.k.get(CFG.game.platformName)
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
  inst.isFaded = opacity < 1
  scaled && pushDrawScale(inst)
  FadeLayer.drawFaded(k, inst.fadeRect, opacity, inst.fadeFn, inst.fixed, null, scaled)
  scaled && k.popTransform()
  inst.isFaded = false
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
  const shake = inst.panic ? inst.shake : NO_SHAKE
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
}
function drawIdlePose(inst) {
  const ch = inst.character
  drawBodyOverStandLegs(inst.k, inst.standLegs, inst.currentEyeSprite, ch.pos.x, ch.pos.y, ch.flipX, ch.opacity ?? 1, inst.look, inst.isFaded, inst.gesture.lean * inst.direction)
}
//
// The standing legs' contours, the idle body over their hips (moved with
// their surface shift), then their fills over its bottom contour — a look
// laid over all of it (setLook), if any. A see-through hero (`isFaded`) has
// no contour between his legs (HeroLegs.drawSeam); `angle`: deg he leans
// round the join with them.
//
function drawBodyOverStandLegs(k, legs, sprite, x, y, flipX, opacity, look = null, isFaded = false, angle = 0) {
  HeroLegs.drawBehind(legs, opacity, legsLook(look, legs))
  k.drawSprite({ sprite, pos: leaned(k, x, y + legs.bodyDy, angle), angle, anchor: 'center', flipX, opacity, shader: look?.shader, uniform: framedUniform(k, look, sprite) })
  isFaded && HeroLegs.drawSeam(legs)
  HeroLegs.drawFront(legs, opacity, legsLook(look, legs))
}
//
// A standing pair posed at once on a flat ground line (or dangling).
//
function poseStandingLegs(legs, x, y, groundY, groundAt = null, flipX = false) {
  const at = groundAt ?? (groundY === null ? noGroundAt : flatGroundAt.bind(null, groundY))
  HeroLegs.poseStand(legs, { x, y, groundAt: at, dt: 0, facing: flipX ? -1 : 1 })
}
function drawRunPose(inst) {
  const ch = inst.character
  const panic = inst.panic && runPanicFor.has(inst.k) && runPanicName(Math.max(0, Math.floor(inst.panicDir / RUN_PANIC_EVERY)))
  const isSide = !inst.isRunning && HeroGesture.isSideOn(inst.gesture)
  const own = isSide ? sideSpriteName(inst.gesture.isUp ? 'up' : 'down') : RUN_BODY_SPRITE
  const body = panic && inst.k.getSprite(panic)?.data ? panic : own
  drawRunBodyOverLegs(inst.k, inst.legs, ch.pos.x, ch.pos.y, inst.direction, ch.opacity ?? 1, inst.look, body, isSide ? inst.gesture.lean : 0)
}
//
// The far leg and the near leg's contour, the run body over their hips
// (moved with the legs' bob and surface shift; `body`: a panic's run body
// with its eye darted off; `lean`: deg it leans forward round the join with
// the legs), then the near leg's fill over the body's
// bottom contour — a look laid over all of it (setLook), if any.
//
function drawRunBodyOverLegs(k, legs, x, y, facing, opacity, look = null, body = RUN_BODY_SPRITE, lean = 0) {
  HeroLegs.drawBehind(legs, opacity, legsLook(look, legs))
  k.drawSprite({
    sprite: body,
    pos: leaned(k, x, y + legs.bodyDy, lean * facing),
    angle: lean * facing,
    anchor: 'center',
    flipX: facing === -1,
    opacity,
    shader: look?.shader,
    uniform: framedUniform(k, look, body)
  })
  HeroLegs.drawFront(legs, opacity, legsLook(look, legs))
}
//
// Where a body leaning `angle` deg round its join with the legs has its middle.
//
function leaned(k, x, y, angle) {
  const turn = angle * Math.PI / 180
  return k.vec2(x + Math.sin(turn) * SIDE_PIVOT_Y, y + (1 - Math.cos(turn)) * SIDE_PIVOT_Y)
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
// surface it hits, null when there is none.
//
function surfaceBelow(inst, x, fromY) {
  const k = inst.k
  const origin = k.vec2(x, fromY)
  const ray = k.vec2(0, HeroLegs.RAY_DEPTH)
  let best = null
  for (const obj of inst.surfaceCandidates) {
    if (obj === inst.character || obj.hidden || !obj.exists?.() || !obj.worldArea) continue
    const rect = getPlatformWorldRect(obj)
    if (rect && (x < rect.left || x > rect.right || rect.bottom < fromY || rect.top > fromY + HeroLegs.RAY_DEPTH)) continue
    const hit = obj.worldArea().raycast(origin, ray)
    if (!hit || hit.normal.y >= 0 || (best && hit.fraction >= best.fraction)) continue
    best = hit
  }
  const line = inst.surfaceRay?.(x, fromY, HeroLegs.RAY_DEPTH) ?? null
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
// hitbox sprite it runs under, then the jump frames.
//
function bakeHeroFrames(k) {
  const P = HERO_SPRITE_PREFIX
  noteEyeSpots()
  commitHeroFrame(k, `${P}_0_0`, HeroPicture.bakeIdleFrame([LOOK_AHEAD, LOOK_AHEAD]), idleBodyGraded)
  LOOK_VECTORS.forEach((look, i) => commitHeroFrame(k, `${P}_look_${i}`, HeroPicture.bakeIdleFrame([look, look])))
  commitHeroFrame(k, `${P}_closed`, HeroPicture.bakeIdleFrame([null, null]))
  DOZE_LIDS.forEach((lid, i) => commitHeroFrame(k, dozeSpriteName(i), HeroPicture.bakeIdleFrame([LOOK_AHEAD, LOOK_AHEAD], lid)))
  WINK_SIDES.forEach(side => commitHeroFrame(k, heroWinkSpriteName(P, side), HeroPicture.bakeIdleFrame([null, { x: side, y: 0 }])))
  commitHeroFrame(k, RUN_BODY_SPRITE, HeroPicture.bakeRunBody(), runBodyGraded)
  Object.entries(SIDE_LOOKS).forEach(([name, look]) => commitHeroFrame(k, sideSpriteName(name), HeroPicture.bakeRunBodyLooking(look), null, LEANED))
  turnFrames().forEach(({ name, look, turn }) => commitHeroFrame(k, name, HeroPicture.bakeTurnFrame(turn, look), null, LEANED))
  commitHeroFrame(k, RUN_BLANK_SPRITE, blankFrame())
  for (let f = 0; f < JUMP_FRAME_COUNT; f++) commitHeroFrame(k, `${P}-jump-${f}`, HeroPicture.bakeJumpFrame(f))
}
//
// The panic's run bodies (see RUN_PANIC_EVERY), baked into a live k the
// first time he panics there.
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
// The side-on body's frame for one of SIDE_LOOKS.
//
function sideSpriteName(look) {
  return `${RUN_BODY_SPRITE}-${look}`
}
//
// The pictures between facing the player and side on, for either look (drawn
// over his standing legs: named as the idle frames are).
//
function turnSpriteName(look, i) {
  return `${HERO_SPRITE_PREFIX}_turn_${look}_${i}`
}
function turnFrames() {
  return Object.entries(SIDE_LOOKS).flatMap(([name, look]) => Array.from({ length: HeroGesture.TURN_FRAMES }, (_, i) => ({
    name: turnSpriteName(name, i),
    look,
    turn: (i + 0.5) / HeroGesture.TURN_FRAMES
  })))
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
  Object.keys(SIDE_LOOKS).forEach(name => eyeSpots.set(sideSpriteName(name), HeroPicture.RUN_EYE_SPOTS))
  turnFrames().forEach(({ name, turn }) => eyeSpots.set(name, HeroPicture.turnEyeSpots(turn)))
  eyeSpots.set(RUN_BLANK_SPRITE, NO_EYES)
  HeroPicture.JUMP_EYE_SPOTS.forEach((spots, f) => eyeSpots.set(`${HERO_SPRITE_PREFIX}-jump-${f}`, spots))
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
  idleBodyTonesFor.set(k, HeroLegs.sampleBodyTones(canvas, HeroPicture.IDLE_HIP_POINTS[1], HeroLegs.STAND_TONE_ROWS))
}
//
// Grains one baked frame, lets the caller read the finished pixels, and
// hands it to Kaplay (`opts`: loadSprite's).
//
function commitHeroFrame(k, spriteName, canvas, onGraded = null, opts = {}) {
  if (!canvas) return
  applyForestGameplaySharpBake(canvas, HERO_GRAIN_SEED)
  onGraded?.(k, canvas)
  k.loadSprite(spriteName, canvas, opts)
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
    ...LOOK_VECTORS.map((_, i) => `${P}_look_${i}`),
    ...WINK_SIDES.map(side => heroWinkSpriteName(P, side)),
    RUN_BODY_SPRITE,
    ...Object.keys(SIDE_LOOKS).map(sideSpriteName),
    ...turnFrames().map(({ name }) => name),
    RUN_BLANK_SPRITE,
    ...Array.from({ length: JUMP_FRAME_COUNT }, (_, f) => `${P}-jump-${f}`)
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
  inst.jumpFrame = 0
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
  inst.jumpFrame = 5
  useHeroSprite(inst, heroJumpSpriteName(5))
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
  if (!inst.isSpawned || inst.controlsDisabled || inst.jumpDisabled || !inst.controllable || HeroGesture.isDizzy(inst.gesture)) return
  //
  // Dialog Space must not chain into a jump — wait until jump keys are up
  //
  if (inst.jumpKeyReleaseGate) return
  if (isJumpCeilingBlocked(inst)) return
  if (inst.canJump && !inst.isSquashing) {
    inst.isSquashing = true
    inst.squashTimer = 0
    inst.jumpFrame = 0
    useHeroSprite(inst, heroJumpSpriteName(0))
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
// Bakes mouth-note glyphs once per Kaplay instance for forest grain.
//
function ensureIdleNoteGlyphSprites(k, postBake) {
  if (k._idleNoteGlyphMap) return
  k._idleNoteGlyphMap = {}
  const glyphs = new Set()
  Object.values(IDLE_NOTE_GLYPHS).forEach(arr => arr.forEach(g => glyphs.add(g)))
  const fontFamily = CFG.visual.fonts.regularFull.replace(/'/g, '')
  let i = 0
  glyphs.forEach(glyph => {
    const canvas = bakeIdleNoteGlyphCanvas(glyph, fontFamily)
    postBake?.(canvas, 7400 + i)
    const name = 'idle-note-glyph-' + i
    const width = canvas.width
    const height = canvas.height
    k.loadSprite(name, canvas)
    canvas.width = 0
    canvas.height = 0
    k._idleNoteGlyphMap[glyph] = { name, width, height }
    i++
  })
}
//
// Draws one note glyph centred on a small white canvas.
//
function bakeIdleNoteGlyphCanvas(glyph, fontFamily) {
  const pad = 4
  const size = IDLE_NOTE_FONT_SIZE
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = `${size}px ${fontFamily}`
  const w = Math.ceil(probe.measureText(glyph).width + pad * 2)
  const h = Math.ceil(size * 1.3 + pad * 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, w)
  canvas.height = Math.max(1, h)
  const ctx = canvas.getContext('2d')
  ctx.font = `${size}px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'
  ctx.fillText(glyph, canvas.width / 2, canvas.height / 2)
  return canvas
}
//
// Runs his gestures on: he stands still while he is on the ground (spawned,
// not jumping, eyes not shut by something else) and does nothing.
//
function tickGesture(inst, isMoving, isGrounded) {
  const still = inst.isSpawned && !isMoving && isGrounded && inst.jumpPhase === 'none' && !inst.isSquashing && !inst.eyesClosed
  HeroGesture.onUpdate(inst.gesture, still && !inst.panic && !inst.controlsDisabled && !inst.carrierPinned, inst.k.dt())
  inst.dozeStill = still
}
//
// Counts how long he has stood still so; anything else wakes him, and
// neither a look at something nor a dizzy head lets him doze off.
//
function tickDoze(inst) {
  const awake = !inst.dozeStill || HeroGesture.isDizzy(inst.gesture) || HeroGesture.isLooking(inst.gesture)
  inst.dozeT = awake ? 0 : inst.dozeT + inst.k.dt()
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
// The baked frame of the i-th DOZE_LIDS lid.
//
function dozeSpriteName(i) {
  return `${HERO_SPRITE_PREFIX}_doze_${i}`
}
//
// The pupils eased toward (x, y) by this frame's share (see EYE_EASE_RATE).
//
function easeEyes(inst, x, y) {
  const share = 1 - Math.exp(-EYE_EASE_RATE * inst.k.dt())
  inst.eyeOffsetX += (x - inst.eyeOffsetX) * share
  inst.eyeOffsetY += (y - inst.eyeOffsetY) * share
}
