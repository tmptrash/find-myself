import { CFG } from '../cfg.js'
import * as BirdSong from './bird-song.js'
import * as Hearing from './hearing.js'
import * as Side from './sound-side.js'
import * as BerrySound from './berry-sound.js'
import * as RopeSound from './rope-sound.js'
import * as StabSound from './stab-sound.js'
import * as WinkSound from './wink-sound.js'
import * as Takes from './sound-takes.js'
import { freeOnEnd } from './audio-free.js'
import * as EyeWhistle from './eye-whistle.js'
import { isTouchDevice } from './touch-input.js'
/**
 * Audio context singleton
 * @returns {AudioContext} The single AudioContext instance
 */

let audioContext = null
//
// Global mute flag for procedural sounds (used during transitions)
//
let globalMuteProceduralSounds = false
//
// Set while the game itself holds the context asleep (suspendGlobalAudio):
// nothing wakes it then but resumeGlobalAudio.
//
let audioHeld = false
let engineAudio = null
let awake = false
//
// The Sound instances in which Valera's wings are heard (see hushLoops).
//
const humming = new Set()
const WAKE_EVENTS = ['pointerdown', 'touchend', 'keydown', 'pageshow', 'focus']
const WAKE_LISTEN = { capture: true, passive: true }
const VISIBILITY_EVENT = 'visibilitychange'
const PAGE_HIDE = 'pagehide'
//
// On a phone or tablet the context renders in bigger blocks (a few ms more
// of latency): at the smallest ones a tablet's audio thread fell behind
// under load and every sound crackled and creaked.
//
const TOUCH_CONTEXT_OPTS = { latencyHint: 'balanced' }
//
// Single active rain loop across all Sound.create() instances (shared AudioContext)
//
//
// Forest anchor apple hitting the ground: short, soft, low thud.
//
const APPLE_THUD_VOLUME = 0.5
const APPLE_THUD_DURATION = 0.06
const APPLE_THUD_ATTACK = 0.003
const APPLE_THUD_FREQ_START = 150
const APPLE_THUD_FREQ_JITTER = 20
const APPLE_THUD_FREQ_END = 70
const APPLE_THUD_NOISE_DURATION = 0.03
const APPLE_THUD_NOISE_CUTOFF = 260
const APPLE_THUD_NOISE_Q = 0.5
const APPLE_THUD_NOISE_MIX = 0.35
const APPLE_THUD_SILENT = 0.001
//
// Menu click envelopes end at this gain (exponential ramps cannot reach 0).
// Its squash is brown noise: each sample the last one leaked by
// BROWN_LEAK plus BROWN_STEP of white noise, raised by BROWN_GAIN; each
// tick of its shell rises over CRACK_ATTACK s and is CRACK_FADE..1 as
// loud as the loudest.
//
const MENU_CLICK_SILENCE = 0.001
const BROWN_STEP = 0.02
const BROWN_LEAK = 1 / 1.02
const BROWN_GAIN = 3.5
const CRACK_ATTACK = 0.002
const CRACK_FADE = 0.35
//
// The ear-tree's shake: a muffled puff of noise (low-passed, its cutoff
// sliding from cutoffStart to cutoffEnd Hz, swelling in over noiseAttack
// s, noiseMix of the peak) over a short sine body dropping from toneStart
// (+ up to toneJitter) to toneEnd Hz (toneAttack s, toneMix of the peak).
//
const WOOD_KNOCK = { cutoffStart: 520, cutoffEnd: 280, noiseAttack: 0.006, noiseMix: 0.65, toneStart: 340, toneJitter: 40, toneEnd: 180, toneAttack: 0.008, toneMix: 0.35 }
const WOOD_IMPACT_Q = 0.4
const WOOD_IMPACT_SILENT = 0.001
const WOOD_IMPACT_TAIL = 0.02
//
// A foot on wood — a branch, the stick on the centipede's back; a step
// along it and a landing on it are the same sound: one of three recorded
// taps (WOOD_TAKES, sound-takes.js), picked at random, never the same
// one twice running, each off its own pitch by up to WOOD_TAKE_JITTER either
// way. They are muffled, a soft sole on the bark and not a knock: played as
// WOOD_TOUCH says (lower than recorded, swelling in with no edge, begun just
// before the knock: the clips have up to 50 ms of hush first) through a
// low-pass (WOOD_SOFT_HZ), a step WOOD_STEP_PEAK of the step volume, a landing
// WOOD_LAND_PEAK, with the scuff of a step on the earth over it.
//
const WOOD_TAKES = ['./sounds/wood1.mp3', './sounds/wood2.mp3', './sounds/wood3.mp3']
const WOOD_STEP_PEAK = 0.8
const WOOD_LAND_PEAK = 1.2
const WOOD_TOUCH = { pitch: 0.8, rise: 0.008, lead: 0.011 }
const WOOD_SOFT_HZ = 260
const WOOD_SOFT_Q = 0.5
const WOOD_TAKE_JITTER = 0.06
//
// The gentle sound of the hero's death: a soft sine sighing down from
// LIFE_SIGH_F0 to LIFE_SIGH_F1 Hz over LIFE_SIGH_FALL s under a low-pass
// (LIFE_SIGH_LP Hz), swelling in over LIFE_SIGH_ATTACK s to LIFE_SIGH_GAIN
// and gone by LIFE_SIGH_SEC s.
//
const LIFE_SIGH_F0 = 420
const LIFE_SIGH_F1 = 210
const LIFE_SIGH_FALL = 0.9
const LIFE_SIGH_LP = 700
const LIFE_SIGH_ATTACK = 0.14
const LIFE_SIGH_GAIN = 0.085
const LIFE_SIGH_SEC = 1.1
const LIFE_SIGH_SILENT = 0.001
//
// The centipede's hiss, heard all the while it attacks the hero
// (setForestPredatorHiss, called every frame): looped white noise
// (HISS_NOISE_SEC s of it) through a band-pass (HISS_Q) — at each new hiss
// it slides down from HISS_F0 to HISS_F1 Hz over HISS_SLIDE s, a mouth
// opening wide —, shivering HISS_FLUTTER_HZ times a second by HISS_FLUTTER
// of its loudness (breath through a throat, not steady steam) and swelling
// and sinking HISS_SWELL_HZ times a second by HISS_SWELL of it (it breathes
// as it runs); under it a faint rasp, the same noise low-passed at
// HISS_RASP_LP Hz, HISS_RASP as loud. Its loudness follows what is asked
// for over HISS_SMOOTH s, dying away over HISS_FADE s (an attack broken off
// is not cut short); its nodes are let go HISS_RELEASE s after it fell
// silent. Not asked anew for HISS_HOLD s, it dies away by itself: the
// game's frames have stopped in the middle of an attack (its tab hidden,
// its window covered by another) and nobody would ever silence it.
//
const HISS_NOISE_SEC = 2
const HISS_SLIDE = 0.8
const HISS_F0 = 6400
const HISS_F1 = 3300
const HISS_Q = 0.9
const HISS_FLUTTER_HZ = 31
const HISS_FLUTTER = 0.4
const HISS_SWELL_HZ = 1.7
const HISS_SWELL = 0.3
const HISS_RASP_LP = 900
const HISS_RASP = 0.3
const HISS_SMOOTH = 0.03
const HISS_FADE = 0.12
const HISS_RELEASE = 0.6
const HISS_HOLD = 0.25
const HALF = 0.5
//
// The loudness of the centipede's footfalls eases to a new level over
// FOOT_GAIN_SMOOTH s (it follows its distance from the hero).
//
const FOOT_GAIN_SMOOTH = 0.05
//
// Its footfall creeping is a soft low tap; running (playForestPredatorFootstep's
// `run` toward 1) it is harder: its noise let through FOOT_RUN_BRIGHT Hz
// higher, its thump FOOT_RUN_PITCH Hz higher, the tap FOOT_RUN_SHORT of
// its length shorter and FOOT_RUN_LOUD of its loudness louder.
//
const FOOT_RUN_BRIGHT = 900
const FOOT_RUN_PITCH = 46
const FOOT_RUN_SHORT = 0.3
const FOOT_RUN_LOUD = 0.7
//
// A tap is FOOT.time s of noise (FOOT.noise of the step's loudness, through
// a low-pass closing from FOOT.lp[0] to FOOT.lp[1] Hz, up in FOOT.attack s
// and dying away to FOOT.fade of nothing: the noise itself fell off so) and a
// sine falling from FOOT.thump[0] to FOOT.thump[1] Hz (up in FOOT.thumpAttack
// s). It has many legs — seven taps a second while it is heard —, so a tap
// makes as little as it can: its noise is a piece of one kept buffer
// (FOOT.kept s, once an audio context), its filter and gains one of
// FOOT_VOICES kept chains taken in turn (made at the first tap: no source
// runs in them between taps); only the two sources are new. Made whole for
// every tap — a buffer filled with noise, a source, a filter, an oscillator
// and two gains — it was the forest's audio garbage, 35 nodes a second.
//
const FOOT = { time: 0.052, noise: 0.55, lp: [220, 128], q: 0.2, attack: 0.01, fade: 0.15, thump: [92, 58], thumpAttack: 0.008, kept: 0.5 }
const FOOT_VOICES = 3
const TAP_FROM = 0.001
const footNoiseBy = new WeakMap()
//
// The birds of the forest, on kept chains of their own in the same way (BIRD_VOICES, each with its own side): a runner's foot
// on the soil — a soft low pat, duller and rounder than the hero's step, the faster it runs the shorter (`run`: shares) —, the apple bug's, lower, softer the slower it goes (`creep`: share of it creeping) — and a small
// bird's wingbeat, a breath of air through a band that sinks as the wing comes down. A song holds its side BIRD_SONG_TAIL s past its end.
//
const BIRD_VOICES = 6
const BIRD_SONG_TAIL = 0.1
const BIRD_LEAST = 0.002
const BIRD_STEP = { time: 0.075, attack: 0.014, from: 420, to: 150, q: 0.3, fade: 0.2, run: 0.35 }
const BUG_STEP = { time: 0.09, attack: 0.012, from: 340, to: 110, q: 0.4, fade: 0.2, run: 0.3, creep: 0.6 }
//
// A stalk-eye's snuffle in its sleep: for how long, its pitch from … to, how soon it is the loudest (`top`), how loud.
//
const EYE_SNORE = {
  in: { time: 0.85, from: 520, to: 980, q: 2.2, top: 0.6, loud: 0.8 },
  out: { time: 1.25, from: 620, to: 300, q: 1.6, top: 0.25, loud: 1 }
}
const SNORE_VOICES = 4
const BIRD_FLAP = { time: 0.078, attack: 0.03, from: 950, to: 400, q: 0.75, fade: 0.2, stray: 0.12 }
//
// Forest spiky tomato burst: noise blast, sub thump and a short shard rattle.
//
const TOMATO_BLAST_DURATION = 0.7
const TOMATO_BLAST_NOISE_DECAY = 9
const TOMATO_BLAST_NOISE_GAIN = 0.34
const TOMATO_BLAST_FILTER_START = 2600
const TOMATO_BLAST_FILTER_END = 260
const TOMATO_BLAST_THUMP_START = 95
const TOMATO_BLAST_THUMP_END = 32
const TOMATO_BLAST_THUMP_GAIN = 0.32
const TOMATO_BLAST_SHARD_COUNT = 6
const TOMATO_BLAST_SHARD_SPREAD = 0.22
const TOMATO_BLAST_SHARD_FREQ_MIN = 1400
const TOMATO_BLAST_SHARD_FREQ_RANGE = 1800
const TOMATO_BLAST_SHARD_DURATION = 0.05
const TOMATO_BLAST_SHARD_GAIN = 0.035
//
// A stalk-eye's indignant "hmph!" when the hero lands on it: a voiced buzz
// (a sawtooth and its octave, quieter) through a mouth-like band-pass that
// opens as the pitch jumps up from STALK_EYE_HMPH_F0 to STALK_EYE_HMPH_PEAK
// by STALK_EYE_HMPH_RISE_SEC, then drops to STALK_EYE_HMPH_F1, wobbling at
// STALK_EYE_HMPH_WOBBLE_HZ by STALK_EYE_HMPH_WOBBLE_HZ_DEPTH Hz.
//
const STALK_EYE_HMPH_SEC = 0.36
const STALK_EYE_HMPH_RISE_SEC = 0.11
const STALK_EYE_HMPH_F0 = 190
const STALK_EYE_HMPH_PEAK = 300
const STALK_EYE_HMPH_F1 = 150
const STALK_EYE_HMPH_WOBBLE_HZ = 9
const STALK_EYE_HMPH_WOBBLE_HZ_DEPTH = 14
const STALK_EYE_HMPH_FORMANT_START = 620
const STALK_EYE_HMPH_FORMANT_PEAK = 980
const STALK_EYE_HMPH_FORMANT_END = 520
const STALK_EYE_HMPH_Q = 3.5
const STALK_EYE_HMPH_GAIN = 0.16
const STALK_EYE_HMPH_OCTAVE_GAIN = 0.35
//
// The hero's sigh as he sits down for a rest, a cartoon "pf-fyoo": his lips puff
// (HERO_SIGH_PUFF: a burst of air, its band falling from one Hz to the other), then he whistles the breath out.
// The whistle leaps from `from` to `peak` Hz by `peakAt` s and slides down to `to`, the lower the
// more it trembles (`tremble` Hz either way at its end, `trembleHz` times a second); `air` is the
// breath in it, a noise kept to the whistle's own pitch (Q `airQ`). Each time a little
// higher or lower (HERO_SIGH_VARY).
//
const HERO_SIGH_PUFF = { sec: 0.12, hz: [1500, 500], q: 0.9, gain: 0.16 }
const HERO_SIGH_WHISTLE = { at: 0.06, sec: 0.66, from: 1050, peak: 1560, to: 520, peakAt: 0.1, rise: 0.05, tremble: 42, trembleHz: 8, gain: 0.05, air: 0.55, airQ: 14 }
const HERO_SIGH_VARY = 0.07
//
// Forest eye-flower grab: a leafy shiver when it notices the hero, a wet
// squeeze when the tentacles close, and a heavy earth gulp when it drags
// him under (sub thump, low rumble and a rattle of pebbles).
//
const FLOWER_RUSTLE_SEC = 0.42
const FLOWER_RUSTLE_BAND_HZ = 1900
const FLOWER_RUSTLE_Q = 1.4
const FLOWER_RUSTLE_GAIN = 0.16
const FLOWER_RUSTLE_TREMOLO_HZ = 23
const FLOWER_RUSTLE_TREMOLO_DEPTH = 0.6
const FLOWER_SQUEEZE_SEC = 0.32
const FLOWER_SQUEEZE_LP_START = 1300
const FLOWER_SQUEEZE_LP_END = 320
const FLOWER_SQUEEZE_NOISE_GAIN = 0.2
const FLOWER_SQUEEZE_TONE_START = 170
const FLOWER_SQUEEZE_TONE_END = 70
const FLOWER_SQUEEZE_TONE_GAIN = 0.16
//
// The confirm board dropping in on its two vines: each vine creaks as it
// is drawn out — a sawtooth stick-slip (VINE_CREAKS: when it starts, the
// pitch it glides from and to, how long, how loud) shivering by
// VINE_WOBBLE Hz at VINE_WOBBLE_HZ, through a woody band (VINE_BAND Hz,
// Q VINE_Q) over a high-pass (VINE_HIGHPASS) — the second vine a moment
// after the first, a shorter, falling creak as the board bounces back; and
// a dry rustle of its fibres over the drop.
//
const VINE_CREAKS = [
  { at: 0, from: 105, to: 175, sec: 0.5, gain: 0.11 },
  { at: 0.05, from: 122, to: 192, sec: 0.44, gain: 0.08 },
  { at: 0.36, from: 150, to: 112, sec: 0.26, gain: 0.07 }
]
const VINE_WOBBLE = 9
const VINE_WOBBLE_HZ = 23
const VINE_BAND = 950
const VINE_Q = 3.5
const VINE_HIGHPASS = 260
const VINE_RUSTLE_SEC = 0.45
const VINE_RUSTLE_BAND = 2600
const VINE_RUSTLE_Q = 0.9
const VINE_RUSTLE_GAIN = 0.05
//
// A soft sound swells in over this (s), so it has no click at its start.
//
const SOFT_ATTACK_SEC = 0.03
//
// Valera's cry before it flies off: a small creature's one squeak (how long,
// its pitch at its start, its top — `peakAt` of the way — and its end), a thin buzz through a mouth that opens
// and shuts (the band `mouth` times over the pitch) and trembles.
//
const VALERA_CRY = {
  sec: 0.36,
  hz: [720, 1420, 620],
  peakAt: 0.4,
  gain: 0.1,
  mouth: 2.1,
  q: 1.6,
  trembleHz: 27,
  tremble: 32
}
const FLOWER_GULP_SEC = 0.9
const FLOWER_GULP_THUMP_START = 110
const FLOWER_GULP_THUMP_END = 28
const FLOWER_GULP_THUMP_GAIN = 0.42
const FLOWER_GULP_RUMBLE_LP_START = 900
const FLOWER_GULP_RUMBLE_LP_END = 140
const FLOWER_GULP_RUMBLE_GAIN = 0.3
const FLOWER_GULP_PEBBLE_COUNT = 9
const FLOWER_GULP_PEBBLE_SPREAD = 0.45
const FLOWER_GULP_PEBBLE_SEC = 0.03
const FLOWER_GULP_PEBBLE_BAND_MIN = 1800
const FLOWER_GULP_PEBBLE_BAND_RANGE = 2600
const FLOWER_GULP_PEBBLE_GAIN = 0.07
const FLOWER_SFX_ATTACK_SEC = 0.012
const FLOWER_SFX_FLOOR = 0.0001
//
// Valera in flight: a dragonfly's dry rustle, a looped band of high noise
// chopped by the beats of its wings (WING_HUM_BEAT_HZ, times how fast they
// beat) over a faint low buzz.
// The level follows the volume asked each frame (WING_HUM_SMOOTH s), and
// WING_HUM_RELEASE s after it drops to 0 the nodes are let go. Not asked
// anew for WING_HUM_HOLD s, it dies away by itself (over WING_HUM_SMOOTH s):
// the frames may stop with no word to it — the engine rebooted as the phone
// was turned, its context lost, the page frozen —, and the whirr then hung
// on for good.
//
const WING_HUM_GAIN = 0.16
const WING_HUM_NOISE_SEC = 2
const WING_HUM_BAND_HZ = 2300
const WING_HUM_BAND_Q = 0.8
const WING_HUM_BEAT_HZ = 29
const WING_HUM_CHOP_DEPTH = 0.5
const WING_HUM_TONE_HZ = 58
const WING_HUM_TONE_GAIN = 0.2
const WING_HUM_SMOOTH = 0.08
const WING_HUM_RELEASE = 0.5
const WING_HUM_HOLD = 0.3
//
// Jump: an upward sine sweep fading out over JUMP_SWEEP_DURATION.
//
const JUMP_SWEEP_DURATION = 0.12
const JUMP_FREQ_START = 200
const JUMP_FREQ_END = 400
const JUMP_FADE_END = 0.001
/**
 * Create sound instance with AudioContext and all audio resources
 * @returns {Object} Sound instance with context and gains
 */
export function create() {
  const ctx = getAudioContext()
  //
  // Create master gains for SFX (reusable)
  //
  const landGain = ctx.createGain()
  const forestSfxGain = ctx.createGain()
  forestSfxGain.gain.value = 1
  forestSfxGain.connect(ctx.destination)
  landGain.connect(forestSfxGain)

  const stepGain = ctx.createGain()
  stepGain.connect(forestSfxGain)
  const woodSoft = ctx.createBiquadFilter()
  woodSoft.type = 'lowpass'
  woodSoft.frequency.value = WOOD_SOFT_HZ
  woodSoft.Q.value = WOOD_SOFT_Q
  woodSoft.connect(stepGain)
  const predatorFootGain = ctx.createGain()
  predatorFootGain.gain.value = 0
  const sides = Side.create(ctx, forestSfxGain)
  const predatorFootSide = Side.own(sides)
  predatorFootGain.connect(predatorFootSide.out)

  const jumpGain = ctx.createGain()
  jumpGain.gain.value = CFG.audio.sfx.jump
  jumpGain.connect(forestSfxGain)

  const spawnGain = ctx.createGain()
  spawnGain.connect(forestSfxGain)
  WinkSound.load(ctx)
  return {
    // Audio context
    audioContext: ctx,
    // SFX master gains
    landGain,
    stepGain,
    predatorFootGain,
    predatorFootSide,
    sides,
    jumpGain,
    spawnGain,
    forestSfxGain,
    woodSoft,
    woodTakes: Takes.create(ctx, WOOD_TAKES),
    waterTakes: Takes.create(ctx, [WATER_STEPS_URL])
  }
}
/**
 * Start audio context - initializes and resumes the audio context
 * Should be called once when sound instance is created
 * @param {Object} inst - Sound instance
 * @returns {Promise<void>}
 */
export async function startAudioContext(inst) {
  const ctx = inst.audioContext
  //
  // A scene starting ends any hold of the game's own (its transition is
  // over), but a hidden page keeps it asleep (sleepAudio); refused before
  // the first touch or key, it is woken then (keepAudioAwake).
  //
  ctx && !document.hidden && isAsleep(ctx) && ctx.resume().catch(ignoreWakeError)
}
/**
 * Sets where a level's sounds are heard from: the hero (see heard), or in
 * the menu's forest the stump. With none set — the intro — every sound is as loud as it is made,
 * in the middle; else from its side of him (sound-side.js).
 * @param {Object} instance - Sound instance from create()
 * @param {{x: number, y: number}|null} pos - The listener's world point (null: none)
 * @param {{left: number, top: number, right: number, bottom: number}|null} [view=null] - What the screen shows of the world (kept by reference: what is on it is heard, utils/hearing.js); null: each sound by its own reach
 */
export function setEar(instance, pos, view = null) {
  if (!instance) return
  instance.earPos ??= { x: 0, y: 0, view: null }
  instance.ear = pos ? instance.earPos : null
  if (pos) {
    instance.earPos.x = pos.x
    instance.earPos.y = pos.y
    instance.earPos.view = view
  }
  Side.hear(instance.sides, instance.ear)
}

/**
 * How loud a sound at (x, y) is heard by the level's listener (0 … 1), by
 * its distance as in every level (utils/hearing.js): full right by him,
 * gone `reach` px off; 1 while no listener is set (setEar).
 * @param {Object} instance - Sound instance from create()
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @param {number} reach - How far it carries (px, CFG.audio.hear)
 * @returns {number}
 */
export function heard(instance, x, y, reach) {
  return instance?.ear ? Hearing.nearOf(instance.ear, x, y, reach) : 1
}

/**
 * Keeps the live engine's own AudioContext awake as this module's is (the
 * engine plays its sounds — the menu's birds — on one of its own, which a
 * phone may start asleep, after a reboot with no touch since): woken by a
 * touch, a key, the page shown or focused again (see keepAudioAwake).
 * @param {AudioContext|null} ctx - The engine's context; null once it is gone
 */
export function watchEngineAudio(ctx) {
  engineAudio = ctx
  keepAudioAwake()
}

/**
 * The page's one AudioContext, for what makes its sounds itself.
 * @returns {AudioContext}
 */
export function sharedContext() {
  return getAudioContext()
}

/**
 * Wakes an AudioContext that sleeps ('suspended', or 'interrupted' on a
 * phone) — not while the game itself holds it asleep (suspendGlobalAudio),
 * nor while the page is hidden (see sleepAudio).
 * @param {AudioContext|null} ctx
 */
export function wakeAudioContext(ctx) {
  mayWake(ctx) && ctx.resume().catch(ignoreWakeError)
}

/**
 * Resume audio context (useful for user interactions)
 * @param {Object} inst - Sound instance
 * @returns {Promise<void>}
 */
export async function resumeAudioContext(inst) {
  const ctx = inst.audioContext
  if (mayWake(ctx)) {
    await ctx.resume()
  }
}
/**
 * Create drone with frequency modulation
 * @param {Object} instance - Sound instance
 * @param {number} baseFrequency - Base frequency in Hz
 * @param {number} volume - Volume level
 * @param {number} modulationDepth - Modulation depth
 */
/**
 * Play random short sound
 * @param {Object} instance - Sound instance
 */
// ============================================
// SOUND EFFECTS FUNCTIONS
// ============================================
//
// A Web Audio AudioContext can drop from 'running' to 'suspended' mid-session
// on its own (browser power-saving after a stretch of no audio activity, a
// brief tab-focus loss that doesn't fully background the page, etc.) — with
// no error and no console warning. Every procedural SFX call after that point
// schedules its oscillators/gains exactly as before, but nothing is audible
// until the context resumes, and nothing here ever resumed it again: confirmed
// live by forcing audioContext.suspend() mid-session and repeating real
// jump-and-land cycles — every single landing kept silently scheduling sound
// on the still-suspended context forever, matching the reported "landing
// sound sometimes just doesn't play, works other times" (this exact context
// can go suspended on some play sessions and not others, hence the
// intermittency, unlike a deterministic "always broken" bug). Call this first
// in any procedural SFX entry point so a suspended context self-heals instead
// of staying silently dead for the rest of the session.
//
// @param {Object} instance - Sound instance
//
function resumeAudioContextIfSuspended(instance) {
  wakeAudioContext(instance?.audioContext)
}
/**
 * Play landing sound effect
 * @param {Object} instance - Sound instance from create()
 * @param {string} [currentLevel] - Current level name to determine sound type
 */
export function playLandSound(instance, currentLevel = null) {
  resumeAudioContextIfSuspended(instance)
  if (!instance?.audioContext || instance.audioContext.state !== 'running') return
  const now = instance.audioContext.currentTime
  const isForestSection = currentLevel && currentLevel.startsWith('lesson-forest.')
  if (isForestSection) {
    if (instance._forestSurface === 'water') return
    //
    // Dedicated land hits (same family as steps, louder, via landGain)
    //
    instance._forestSurface === 'wood'
      ? playForestWoodTap(instance, WOOD_LAND_PEAK)
      : playForestGroundLand(instance)
  } else {
    //
    // Normal landing sound (outside the forest)
    //
    const oscillator = instance.audioContext.createOscillator()
    const envelope = instance.audioContext.createGain()
    
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(CFG.audio.sfx.landFreqStart, now)
    oscillator.frequency.exponentialRampToValueAtTime(CFG.audio.sfx.landFreqEnd, now + 0.08)
    
    envelope.gain.setValueAtTime(CFG.audio.sfx.land, now)
    envelope.gain.exponentialRampToValueAtTime(CFG.audio.sfx.landFade, now + CFG.audio.sfx.landDuration)
    //
    // Connect through master gain
    //
    oscillator.connect(envelope)
    envelope.connect(instance.landGain)
    
    oscillator.start(now)
    oscillator.stop(now + CFG.audio.sfx.landDuration)
  }
}

/**
 * Play jump sound effect (upward bounce)
 * @param {Object} instance - Sound instance from create()
 */
export function playJumpSound(instance) {
  resumeAudioContextIfSuspended(instance)
  const now = instance.audioContext.currentTime
  const jump = instance.audioContext.createOscillator()
  const envelope = instance.audioContext.createGain()
  jump.type = 'sine'
  jump.frequency.setValueAtTime(JUMP_FREQ_START, now)
  jump.frequency.exponentialRampToValueAtTime(JUMP_FREQ_END, now + JUMP_SWEEP_DURATION)
  envelope.gain.setValueAtTime(1, now)
  envelope.gain.exponentialRampToValueAtTime(JUMP_FADE_END, now + JUMP_SWEEP_DURATION)
  jump.connect(envelope)
  envelope.connect(instance.jumpGain)
  jump.start(now)
  jump.stop(now + JUMP_SWEEP_DURATION)
}
/**
 * Play step sound effect
 * @param {Object} instance - Sound instance from create()
 * @param {string} [currentLevel] - Current level name to determine sound type
 * @param {number} [loud=1] - How loud, of a step of his run
 */
export function playStepSound(instance, currentLevel = null, loud = 1) {
  resumeAudioContextIfSuspended(instance)
  const now = instance.audioContext.currentTime
  const isForestSection = currentLevel && currentLevel.startsWith('lesson-forest.')
  if (isForestSection) {
    if (instance._forestSurface === 'water') return
    instance._forestSurface === 'wood'
      ? playForestWoodTap(instance, WOOD_STEP_PEAK, loud)
      : playForestGroundStep(instance, loud)
  } else {
    //
    // Normal step sound (outside the forest)
    //
    const oscillator = instance.audioContext.createOscillator()
    const envelope = instance.audioContext.createGain()

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(CFG.audio.sfx.stepFreqStart, now)
    oscillator.frequency.exponentialRampToValueAtTime(CFG.audio.sfx.stepFreqEnd, now + 0.03)

    envelope.gain.setValueAtTime(CFG.audio.sfx.step * loud, now)
    envelope.gain.exponentialRampToValueAtTime(CFG.audio.sfx.stepFade, now + CFG.audio.sfx.stepDuration)
    //
    // Connect through master gain
    //
    oscillator.connect(envelope)
    envelope.connect(instance.stepGain)

    oscillator.start(now)
    oscillator.stop(now + CFG.audio.sfx.stepDuration)
  }
}






//
// Forest section: dull muffled step on dry earth.
//
function playForestGroundStep(instance, loud = 1) {
  const now = instance.audioContext.currentTime
  const duration = 0.08
  const bufferSize = instance.audioContext.sampleRate * duration
  const noiseBuffer = instance.audioContext.createBuffer(1, bufferSize, instance.audioContext.sampleRate)
  const noiseData = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    noiseData[i] = Math.random() * 2 - 1
  }
  const noiseSource = instance.audioContext.createBufferSource()
  noiseSource.buffer = noiseBuffer
  const filter = instance.audioContext.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(160, now)
  filter.frequency.linearRampToValueAtTime(80, now + duration)
  filter.Q.value = 0.25
  const envelope = instance.audioContext.createGain()
  envelope.gain.setValueAtTime(0.001, now)
  envelope.gain.linearRampToValueAtTime(CFG.audio.sfx.step * 1.6 * loud, now + 0.012)
  envelope.gain.exponentialRampToValueAtTime(0.001, now + duration)
  noiseSource.connect(filter)
  filter.connect(envelope)
  envelope.connect(instance.stepGain)
  freeOnEnd(noiseSource, filter, envelope)
  noiseSource.start(now)
  noiseSource.stop(now + duration)
}

//
// Forest section: dull muffled landing on dry earth (same timbre as step, louder).
//
function playForestGroundLand(instance) {
  const now = instance.audioContext.currentTime
  const duration = 0.11
  const bufferSize = instance.audioContext.sampleRate * duration
  const noiseBuffer = instance.audioContext.createBuffer(1, bufferSize, instance.audioContext.sampleRate)
  const noiseData = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    noiseData[i] = Math.random() * 2 - 1
  }
  const noiseSource = instance.audioContext.createBufferSource()
  noiseSource.buffer = noiseBuffer
  const filter = instance.audioContext.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(180, now)
  filter.frequency.linearRampToValueAtTime(90, now + duration)
  filter.Q.value = 0.25
  const envelope = instance.audioContext.createGain()
  envelope.gain.setValueAtTime(0.001, now)
  envelope.gain.linearRampToValueAtTime(CFG.audio.sfx.land * 2.0, now + 0.012)
  envelope.gain.exponentialRampToValueAtTime(0.001, now + duration)
  noiseSource.connect(filter)
  filter.connect(envelope)
  envelope.connect(instance.landGain)
  noiseSource.start(now)
  noiseSource.stop(now + duration)
}
/**
 * How loud the centipede's footfalls are heard (their master gain: it
 * carries the taps already sounding too), eased so a new level never
 * clicks.
 * @param {Object} instance - Sound instance from create()
 * @param {number} gain - 0 (unheard) … 1 (right by the hero)
 */
export function setForestPredatorFootGain(instance, gain) {
  const g = instance.predatorFootGain
  if (!g) return
  g.gain.setTargetAtTime(Math.max(0, Math.min(1, gain)), instance.audioContext.currentTime, FOOT_GAIN_SMOOTH)
}

/**
 * Turns the centipede's footfalls to the side it goes on.
 * @param {Object} instance - Sound instance from create()
 * @param {number} x - World X of its body
 */
export function turnForestPredatorFoot(instance, x) {
  Side.turn(instance.sides, instance.predatorFootSide, x)
}

/**
 * The centipede's hiss, called every frame: starts its voice when asked to
 * be heard, follows the loudness (a new hiss opens with its slide down,
 * see HISS_SLIDE) and lets the voice go a moment after it fell silent. A
 * loudness asked for holds HISS_HOLD s only: with no call after it (the
 * frames stopped) the hiss dies away by itself.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - 0 (silent: no attack, or out of earshot) … 1 (attacking right by the hero)
 * @param {number} [x] - World X it hisses from (none: left where it is)
 */
export function setForestPredatorHiss(instance, near, x) {
  if (!instance) return
  const level = globalMuteProceduralSounds ? 0 : near
  level > 0 && !instance._predatorHiss && startPredatorHiss(instance, x)
  const hiss = instance._predatorHiss
  if (!hiss) return
  const now = hiss.ctx.currentTime
  level > 0 && !hiss.on && openHiss(hiss, now)
  Side.turn(instance.sides, hiss.side, x)
  hiss.on = level > 0
  //
  // The fall planned at the last call is dropped and planned anew, HISS_HOLD
  // s from now: it comes true only when no call follows.
  //
  const gain = hiss.master.gain
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(level * CFG.audio.sfx.predatorHiss, now, level > 0 ? HISS_SMOOTH : HISS_FADE)
  level > 0 && gain.setTargetAtTime(0, now + HISS_HOLD, HISS_FADE)
  if (level > 0) {
    hiss.quietSince = null
    return
  }
  hiss.quietSince ??= now
  now - hiss.quietSince > HISS_RELEASE && stopForestPredatorHiss(instance)
}

/**
 * Stops the centipede's hiss at once (level leave / teardown).
 * @param {Object} instance - Sound instance from create()
 */
export function stopForestPredatorHiss(instance) {
  const hiss = instance?._predatorHiss
  if (!hiss) return
  instance._predatorHiss = null
  hiss.sources.forEach(node => node.stop())
  hiss.master.disconnect()
  hiss.side.out.disconnect()
}

/**
 * A tap as one of the centipede's legs plants on the ground (many legs:
 * kept quiet) — creeping, a soft low one; running, a harder and brighter
 * one (see FOOT_RUN_BRIGHT).
 * @param {Object} instance - Sound instance from create()
 * @param {number} [run=0] - 0 (creeping) … 1 (running flat out)
 */
export function playForestPredatorFootstep(instance, run = 0) {
  const ctx = instance.audioContext
  const now = ctx.currentTime
  const duration = FOOT.time * (1 - FOOT_RUN_SHORT * run)
  const loud = 1 + FOOT_RUN_LOUD * run
  const voice = footVoice(instance)
  const noise = ctx.createBufferSource()
  noise.buffer = footNoise(ctx)
  voice.filter.frequency.cancelScheduledValues(now)
  voice.filter.frequency.setValueAtTime(FOOT.lp[0] + FOOT_RUN_BRIGHT * run, now)
  voice.filter.frequency.linearRampToValueAtTime(FOOT.lp[1] + FOOT_RUN_BRIGHT * HALF * run, now + duration)
  tap(voice.envelope, now, CFG.audio.sfx.step * CFG.audio.sfx.predatorFootNoise * loud * FOOT.noise, FOOT.attack, duration, FOOT.fade)
  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(FOOT.thump[0] + FOOT_RUN_PITCH * run, now)
  thump.frequency.exponentialRampToValueAtTime(FOOT.thump[1] + FOOT_RUN_PITCH * run, now + duration)
  tap(voice.thumpGain, now, CFG.audio.sfx.step * CFG.audio.sfx.predatorFootThump * loud, FOOT.thumpAttack, duration, 1)
  noise.connect(voice.filter)
  thump.connect(voice.thumpGain)
  freeOnEnd(noise)
  freeOnEnd(thump)
  noise.start(now, Math.random() * (FOOT.kept - duration), duration)
  thump.start(now)
  thump.stop(now + duration)
}

/**
 * Short creak when a lip-tree rocks from a nearby landing jolt.
 * @param {Object} instance - Sound instance from create()
 * @param {number} [near=1] - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playForestEarTreeShake(instance, near = 1, x) {
  if (!instance?.audioContext || near <= 0) return
  playForestSoftWoodImpact(instance, Side.at(instance.sides, x).out, CFG.audio.sfx.land * 0.55 * near, 0.11)
}

/**
 * Anchor apple knocked from the start branch — soft padded thump when it drops.
 * @param {Object} instance - Sound instance from create()
 * @param {number} [near=1] - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playForestAppleSoftFall(instance, near = 1, x) {
  if (!instance?.audioContext || near <= 0) return
  playForestAppleSoftImpact(instance, Side.at(instance.sides, x).out, CFG.audio.sfx.land * APPLE_THUD_VOLUME * near)
}

/**
 * A thing winking at the hero (halo.js): one soft sound as it begins to wink.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playWink(instance, near, x) {
  if (!instance?.audioContext || near <= 0 || globalMuteProceduralSounds) return
  WinkSound.play(instance.audioContext, Side.at(instance.sides, x).out, near)
}

/**
 * A runner bird's foot on the ground.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} run - 0 (walking) … 1 (running flat out)
 * @param {number} x - World X it sounds from
 */
export function playBirdStep(instance, near, run, x) {
  playBirdPuff(instance, BIRD_STEP, 'lowpass', CFG.audio.sfx.birdStep * near, BIRD_STEP.time * (1 - BIRD_STEP.run * run), x)
}

/**
 * The apple bug's foot on the soil.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} run - 0 (creeping) … 1 (running flat out)
 * @param {number} x - World X it sounds from
 */
export function playBugStep(instance, near, run, x) {
  const loud = BUG_STEP.creep + (1 - BUG_STEP.creep) * run
  playBirdPuff(instance, BUG_STEP, 'lowpass', CFG.audio.sfx.bugStep * near * loud, BUG_STEP.time * (1 - BUG_STEP.run * run), x)
}

/**
 * One beat of a small bird's wings.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playBirdFlap(instance, near, x) {
  playBirdPuff(instance, BIRD_FLAP, 'bandpass', CFG.audio.sfx.birdFlap * near * (1 + (Math.random() - HALF) * 2 * BIRD_FLAP.stray), BIRD_FLAP.time, x)
}

/**
 * A stalk-eye jerking its head to throw a bird off it: one whistle, as the red eye's of the cave.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playEyeWhistle(instance, near, x) {
  if (!instance?.audioContext || near <= 0 || globalMuteProceduralSounds) return
  EyeWhistle.play(instance.audioContext, footNoise(instance.audioContext), Side.at(instance.sides, x).out, CFG.audio.sfx.eyeWhistle * near, 1)
}

/**
 * A stalk-eye asleep: a soft snuffle as it breathes in, a longer one as it breathes out.
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {boolean} isOut - Out, not in
 * @param {number} x - World X it sounds from
 */
export function playEyeSnore(instance, near, isOut, x) {
  const peak = CFG.audio.sfx.eyeSnore * near
  if (!instance?.audioContext || peak < BIRD_LEAST || globalMuteProceduralSounds) return
  const ctx = instance.audioContext
  const { time, from, to, q, top, loud } = isOut ? EYE_SNORE.out : EYE_SNORE.in
  const now = ctx.currentTime
  instance.snoreVoices ??= Array.from({ length: SNORE_VOICES }, () => createBirdVoice(instance))
  instance.snoreNext = ((instance.snoreNext ?? 0) + 1) % SNORE_VOICES
  const { filter, envelope, side } = instance.snoreVoices[instance.snoreNext]
  Side.put(instance.sides, side, x)
  filter.type = 'bandpass'
  filter.Q.setValueAtTime(q, now)
  filter.frequency.cancelScheduledValues(now)
  filter.frequency.setValueAtTime(from, now)
  filter.frequency.exponentialRampToValueAtTime(to, now + time)
  envelope.gain.cancelScheduledValues(now)
  envelope.gain.setValueAtTime(0, now)
  envelope.gain.linearRampToValueAtTime(peak * loud, now + time * top)
  envelope.gain.linearRampToValueAtTime(0, now + time)
  const noise = ctx.createBufferSource()
  noise.buffer = footNoise(ctx)
  noise.loop = true
  noise.connect(filter)
  freeOnEnd(noise)
  noise.start(now)
  noise.stop(now + time)
}

/**
 * A bird of the forest's trees singing (bird-song.js): a song lasts for
 * seconds, so it keeps to the bird's side of the hero as they move.
 * @param {Object} instance - Sound instance from create()
 * @param {Object} song - BirdSong.create()'s
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} dull - How deep in the forest behind the level it sits: 0 … 1
 * @param {number} x - World X it sounds from
 * @returns {{hush: () => void, move: (x: number) => void}|null} Breaks it off; tells where the bird is now (null: not heard)
 */
export function playBirdSong(instance, song, near, dull, x) {
  if (!instance?.audioContext || near <= 0 || globalMuteProceduralSounds) return null
  const side = Side.follow(instance.sides, x, song.lasts + BIRD_SONG_TAIL)
  return {
    hush: BirdSong.play(instance.audioContext, side.out, song, CFG.audio.sfx.birdSong * near, dull),
    move: at => Side.move(instance.sides, side, at)
  }
}

/**
 * Forest spiky tomato explosion — a muffled noise blast with a sub thump and a
 * few bright shard ticks scattered right after the impact.
 * @param {Object} instance - Sound instance from create()
 * @param {number} [near=1] - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playForestTomatoExplosion(instance, near = 1, x) {
  if (!instance?.audioContext || near <= 0) return
  const ctx = instance.audioContext
  const { out } = Side.at(instance.sides, x)
  const now = ctx.currentTime
  const size = Math.floor(ctx.sampleRate * TOMATO_BLAST_DURATION)
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-(i / size) * TOMATO_BLAST_NOISE_DECAY)
  }
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(TOMATO_BLAST_FILTER_START, now)
  filter.frequency.exponentialRampToValueAtTime(TOMATO_BLAST_FILTER_END, now + TOMATO_BLAST_DURATION)
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(TOMATO_BLAST_NOISE_GAIN * near, now)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + TOMATO_BLAST_DURATION)
  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(out)
  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(TOMATO_BLAST_THUMP_START, now)
  thump.frequency.exponentialRampToValueAtTime(TOMATO_BLAST_THUMP_END, now + TOMATO_BLAST_DURATION)
  const thumpGain = ctx.createGain()
  thumpGain.gain.setValueAtTime(0.001, now)
  thumpGain.gain.linearRampToValueAtTime(TOMATO_BLAST_THUMP_GAIN * near, now + 0.015)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + TOMATO_BLAST_DURATION)
  thump.connect(thumpGain)
  thumpGain.connect(out)
  noise.start(now)
  noise.stop(now + TOMATO_BLAST_DURATION)
  thump.start(now)
  thump.stop(now + TOMATO_BLAST_DURATION)
  for (let i = 0; i < TOMATO_BLAST_SHARD_COUNT; i++) {
    playTomatoShardTick(ctx, out, now + Math.random() * TOMATO_BLAST_SHARD_SPREAD, near)
  }
}



//
// Forest section: a foot on a branch or on the centipede's stick — one of
// the recorded taps of wood, muffled (see WOOD_TAKES).
//
function playForestWoodTap(instance, peak, loud = 1) {
  Takes.play(instance.woodTakes, instance.audioContext, instance.woodSoft, CFG.audio.sfx.step * peak * loud, WOOD_TAKE_JITTER, WOOD_TOUCH)
  playForestGroundStep(instance, loud)
}
//
// Apple on soft forest floor: a dull low "tuk" — a quick sine body dropping
// in pitch plus a heavily muffled noise puff, both gone within ~60 ms.
//
function playForestAppleSoftImpact(instance, destinationGain, peakAmp) {
  const ctx = instance.audioContext
  const now = ctx.currentTime
  const end = now + APPLE_THUD_DURATION
  const bufferSize = Math.floor(ctx.sampleRate * APPLE_THUD_NOISE_DURATION)
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const noiseData = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    noiseData[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
  }
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(APPLE_THUD_NOISE_CUTOFF, now)
  filter.Q.value = APPLE_THUD_NOISE_Q
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(peakAmp * APPLE_THUD_NOISE_MIX, now)
  noiseGain.gain.exponentialRampToValueAtTime(APPLE_THUD_SILENT, now + APPLE_THUD_NOISE_DURATION)
  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(destinationGain)
  noise.start(now)
  noise.stop(now + APPLE_THUD_NOISE_DURATION)
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(APPLE_THUD_FREQ_START + Math.random() * APPLE_THUD_FREQ_JITTER, now)
  osc.frequency.exponentialRampToValueAtTime(APPLE_THUD_FREQ_END, end)
  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(APPLE_THUD_SILENT, now)
  oscGain.gain.linearRampToValueAtTime(peakAmp, now + APPLE_THUD_ATTACK)
  oscGain.gain.exponentialRampToValueAtTime(APPLE_THUD_SILENT, end)
  osc.connect(oscGain)
  oscGain.connect(destinationGain)
  osc.start(now)
  osc.stop(end)
}

//
// The ear-tree's shake — a soft padded thump (see WOOD_KNOCK).
//

function playForestSoftWoodImpact(instance, destinationGain, peakAmp, duration) {
  const shape = WOOD_KNOCK
  const ctx = instance.audioContext
  const now = ctx.currentTime
  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const noiseData = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    noiseData[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
  }
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(shape.cutoffStart, now)
  filter.frequency.linearRampToValueAtTime(shape.cutoffEnd, now + duration)
  filter.Q.value = WOOD_IMPACT_Q
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(WOOD_IMPACT_SILENT, now)
  noiseGain.gain.linearRampToValueAtTime(peakAmp * shape.noiseMix, now + shape.noiseAttack)
  noiseGain.gain.exponentialRampToValueAtTime(WOOD_IMPACT_SILENT, now + duration)
  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(destinationGain)
  noise.start(now)
  noise.stop(now + duration + WOOD_IMPACT_TAIL)
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(shape.toneStart + Math.random() * shape.toneJitter, now)
  osc.frequency.exponentialRampToValueAtTime(shape.toneEnd, now + duration)
  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(WOOD_IMPACT_SILENT, now)
  oscGain.gain.linearRampToValueAtTime(peakAmp * shape.toneMix, now + shape.toneAttack)
  oscGain.gain.exponentialRampToValueAtTime(WOOD_IMPACT_SILENT, now + duration)
  osc.connect(oscGain)
  oscGain.connect(destinationGain)
  osc.start(now)
  osc.stop(now + duration + WOOD_IMPACT_TAIL)
}

/**
 * Plays the switch of the selected level in the menu: a short bite into a
 * runner's shell — the body squashed, the shell cracking
 * (CFG.audio.sfx.menuClick).
 * @param {Object} instance - Sound instance from create()
 */
export function playMenuClickSound(instance) {
  const cfg = CFG.audio.sfx.menuClick
  const ctx = instance.audioContext
  const now = ctx.currentTime
  const squash = ctx.createBufferSource()
  squash.buffer = brownBuffer(ctx, cfg.squashTime)
  const muffle = ctx.createBiquadFilter()
  muffle.type = 'lowpass'
  muffle.frequency.setValueAtTime(cfg.squashLowpass, now)
  const squashGain = ctx.createGain()
  squashGain.gain.setValueAtTime(MENU_CLICK_SILENCE, now)
  squashGain.gain.linearRampToValueAtTime(cfg.squashVolume, now + cfg.attack)
  squashGain.gain.exponentialRampToValueAtTime(MENU_CLICK_SILENCE, now + cfg.squashTime)
  squash.connect(muffle)
  muffle.connect(squashGain)
  squashGain.connect(instance.spawnGain)
  squash.start(now)
  for (let i = 0; i < cfg.cracks; i++) menuCrack(ctx, instance.spawnGain, now + Math.random() * cfg.crackSpread, cfg)
}
/**
 * Play evil laugh sound effect (sinister laugh for life counter)
 * @param {Object} instance - Sound instance
 */
/**
 * Play victory sound (ascending bright tones)
 * @param {Object} instance - Sound instance
 */
/**
 * Play a soft, gentle sound when the hero dies
 * @param {Object} instance - Sound instance
 */
export function playGentleLifeSound(instance) {
  const { audioContext } = instance
  const now = audioContext.currentTime
  //
  // Soft descending sine tone: empathetic, not harsh
  //
  const osc = audioContext.createOscillator()
  const gain = audioContext.createGain()
  const filter = audioContext.createBiquadFilter()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(LIFE_SIGH_F0, now)
  osc.frequency.exponentialRampToValueAtTime(LIFE_SIGH_F1, now + LIFE_SIGH_FALL)
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(LIFE_SIGH_LP, now)
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(LIFE_SIGH_GAIN, now + LIFE_SIGH_ATTACK)
  gain.gain.exponentialRampToValueAtTime(LIFE_SIGH_SILENT, now + LIFE_SIGH_SEC)
  osc.connect(filter)
  filter.connect(gain)
  gain.connect(audioContext.destination)
  osc.start(now)
  osc.stop(now + LIFE_SIGH_SEC)
}







//
// Private functions
//
/**
 * Get or create global AudioContext
 * @returns {AudioContext} The single AudioContext instance
 */
function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)(isTouchDevice() ? TOUCH_CONTEXT_OPTS : undefined)
    keepAudioAwake()
  }

  return audioContext
}
//
// A phone puts the page's AudioContext to sleep — 'interrupted' (a call,
// the screen locked, another app's sound: iOS) or 'suspended' — and never
// wakes it by itself; the game woke it only from 'suspended', so it could
// go silent for good. A touch, a key, the page shown or focused again
// (WAKE_EVENTS): it is woken, and the live engine's own with it — unless
// the game itself put them to sleep (suspendGlobalAudio). Listened for
// once a page: the listeners hold nothing but this module's contexts (the
// engine's is let go as its engine goes: watchEngineAudio(null)).
//
function keepAudioAwake() {
  if (awake) return
  awake = true
  WAKE_EVENTS.forEach(name => window.addEventListener(name, wakeAudio, WAKE_LISTEN))
  window.addEventListener(PAGE_HIDE, sleepAudio, WAKE_LISTEN)
  document.addEventListener(VISIBILITY_EVENT, onVisibility, WAKE_LISTEN)
}
function onVisibility() {
  document.hidden ? sleepAudio() : wakeAudio()
}
function wakeAudio() {
  wakeAudioContext(audioContext)
  wakeAudioContext(engineAudio)
}
//
// The page hidden (another app, the screen locked, another tab): the
// game's own context put to sleep by the game itself, as the engine puts
// its own — not left running for the phone to cut off under its sounds
// (iOS let such a context come back crackling after a few times) —, and
// woken again as the page shows (wakeAudio). Its loops a level keeps up
// frame by frame are stopped too (hushLoops).
//
function sleepAudio() {
  audioContext?.state === 'running' && audioContext.suspend().catch(ignoreWakeError)
  hushLoops()
}
//
// The page hidden, no frame runs to fade a loop out: Valera's wings
// (its nodes left at their last loudness) hung on an iPhone after going out
// of the game and back. It stops; the level starts it again as it is shown,
// if it is to be heard then.
//
function hushLoops() {
  humming.forEach(stopWingHum)
}
//
// Whether a context may be woken now: it sleeps, the game does not hold it
// asleep, the page shows.
//
function mayWake(ctx) {
  return Boolean(ctx) && !audioHeld && !document.hidden && isAsleep(ctx)
}
function ignoreWakeError() {
  return null
}
//
// Whether a context sleeps (not running, not closed for good).
//
function isAsleep(ctx) {
  return ctx.state !== 'running' && ctx.state !== 'closed'
}


/**
 * Mute all procedural sounds (used during transitions)
 */
export function muteProceduralSounds() {
  globalMuteProceduralSounds = true
}

/**
 * Unmute all procedural sounds
 */
export function unmuteProceduralSounds() {
  globalMuteProceduralSounds = false
}

/**
 * Whether the procedural sounds are muted now (muteProceduralSounds).
 * @returns {boolean}
 */
export function isProceduralMuted() {
  return globalMuteProceduralSounds
}

/**
 * Suspends the global AudioContext to silence all procedural sounds immediately.
 * Existing oscillators and noise buffers stop producing output.
 */
export function suspendGlobalAudio() {
  audioHeld = true
  audioContext?.state === 'running' && audioContext.suspend()
}

/**
 * Resumes the global AudioContext after suspension
 */
export function resumeGlobalAudio() {
  audioHeld = false
  wakeAudioContext(audioContext)
}


/**
 * Plays a wet "splat/splash" sound (hero stepping/landing in puddle)
 * Layered: low-pass noise body + bandpass high-end "splash" burst + a quick
 * pitched "plop" tone, so it reads clearly as a wet splash and can be heard
 * over rain ambience.
 * @param {Object} instance - Sound instance
 * @param {number} [volume=0.3] - Peak volume multiplier (0..1+)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playSplashSound(instance, volume = 0.3, x) {
  if (globalMuteProceduralSounds || volume <= 0) return
  const ctx = instance.audioContext
  if (!ctx || ctx.state !== 'running') return
  const { out } = Side.at(instance.sides, x)
  const now = ctx.currentTime
  const duration = 0.22
  //
  // Softer water motion: airy filtered noise + brief hiss — avoids drum-like sine body.
  //
  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1
  }
  const bodyNoise = ctx.createBufferSource()
  bodyNoise.buffer = buffer
  const bodyFilter = ctx.createBiquadFilter()
  bodyFilter.type = 'lowpass'
  bodyFilter.frequency.setValueAtTime(520, now)
  bodyFilter.frequency.exponentialRampToValueAtTime(140, now + duration)
  bodyFilter.Q.value = 0.45
  const bodyGain = ctx.createGain()
  bodyGain.gain.setValueAtTime(0.001, now)
  bodyGain.gain.linearRampToValueAtTime(volume * 0.38, now + 0.022)
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  bodyNoise.connect(bodyFilter)
  bodyFilter.connect(bodyGain)
  bodyGain.connect(out)
  bodyNoise.start(now)
  bodyNoise.stop(now + duration)
  const hissNoise = ctx.createBufferSource()
  hissNoise.buffer = buffer
  const hissFilter = ctx.createBiquadFilter()
  hissFilter.type = 'bandpass'
  hissFilter.frequency.setValueAtTime(4200, now)
  hissFilter.Q.value = 0.9
  const hissGain = ctx.createGain()
  const hissPeak = volume * 0.22
  hissGain.gain.setValueAtTime(0.001, now)
  hissGain.gain.linearRampToValueAtTime(hissPeak, now + 0.004)
  hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)
  hissNoise.connect(hissFilter)
  hissFilter.connect(hissGain)
  hissGain.connect(out)
  hissNoise.start(now)
  hissNoise.stop(now + 0.14)
}
//
// The recorded splash of steps in water, played on the game's own audio
// context as the wood's takes are (sound-takes.js: decoded once): an <audio>
// element had to be started on the page's first touch to be allowed to sound
// later, and Safari let that start be heard under the loader. A fall into a
// lake is one take of it, louder or softer by WATER_STEPS_VOLUME_JITTER of
// its volume.
//
const WATER_STEPS_URL = './sounds/water_steps.mp3'
const WATER_STEPS_VOLUME_JITTER = 0.3
//
// A stroke of the centipede swimming is a water-steps take never played
// the same twice: at STROKE_SPEED..+RANGE of its speed, its pitch going
// with its speed (a slow deep splash, a quick light one), begun
// 0..STROKE_FROM_MOST s into the take (another part of the splash), louder
// or softer by STROKE_VOLUME_JITTER of its volume.
//
const STROKE_SPEED = 0.7
const STROKE_SPEED_RANGE = 0.75
const STROKE_FROM_MOST = 0.3
const STROKE_VOLUME_JITTER = 0.6
//
// No water-steps take is played softer than this, nor over full.
//
const TAKE_LEAST_VOLUME = 0.05
/**
 * Plays a single water-steps take: the hero falls into a lake.
 * @param {Object} instance - Sound instance
 * @param {number} [volume=0.42] - Playback volume 0..1
 */
export function playWaterStepsOnce(instance, volume = 0.42) {
  playWaterTake(instance, volume * (1 + (Math.random() - HALF) * WATER_STEPS_VOLUME_JITTER))
}
/**
 * Plays one stroke of the centipede swimming (see STROKE_SPEED): no two
 * sound alike.
 * @param {Object} instance - Sound instance
 * @param {number} volume - Playback volume 0..1
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playWaterStroke(instance, volume, x) {
  if (volume <= 0) return
  playWaterTake(instance, volume * (1 + (Math.random() - HALF) * STROKE_VOLUME_JITTER), {
    speed: STROKE_SPEED + Math.random() * STROKE_SPEED_RANGE,
    from: Math.random() * STROKE_FROM_MOST,
    x
  })
}
/**
 * Valera's wings, called every frame: starts the loop when
 * asked to be heard, follows the volume and their beat, and lets the
 * loop go a moment after the volume falls to 0. A volume asked for holds
 * WING_HUM_HOLD s only (see setForestPredatorHiss).
 * @param {Object} instance - Sound instance from create()
 * @param {number} volume - 0..1 (0 while they rest or are out of earshot)
 * @param {number} rate - How fast they beat (1: hanging in the air)
 * @param {number} [x] - World X they are heard at (none: left where it is)
 */
export function setWingHum(instance, volume, rate, x) {
  if (!instance) return
  const level = globalMuteProceduralSounds ? 0 : volume
  level > 0 && !instance._wingHum && startWingHum(instance, x)
  const hum = instance._wingHum
  if (!hum) return
  const now = hum.ctx.currentTime
  const gain = hum.master.gain
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(level * WING_HUM_GAIN, now, WING_HUM_SMOOTH)
  level > 0 && gain.setTargetAtTime(0, now + WING_HUM_HOLD, WING_HUM_SMOOTH)
  Side.turn(instance.sides, hum.side, x)
  hum.chopLfo.frequency.setTargetAtTime(WING_HUM_BEAT_HZ * rate, now, WING_HUM_SMOOTH)
  hum.tone.frequency.setTargetAtTime(WING_HUM_TONE_HZ * rate, now, WING_HUM_SMOOTH)
  if (level > 0) {
    hum.quietSince = null
    return
  }
  hum.quietSince ??= now
  now - hum.quietSince > WING_HUM_RELEASE && stopWingHum(instance)
}
/**
 * Stops the sound of Valera's wings at once (level leave / teardown).
 * @param {Object} instance - Sound instance from create()
 */
export function stopWingHum(instance) {
  const hum = instance?._wingHum
  if (!hum) return
  instance._wingHum = null
  humming.delete(instance)
  hum.sources.forEach(node => node.stop())
  hum.master.disconnect()
  hum.side.out.disconnect()
}
/**
 * The hero sighs, sitting down for a rest: a puff of his lips and a whistle sliding down.
 * @param {Object} instance - Sound instance from create()
 */
export function playHeroExhale(instance) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const pitch = 1 + (Math.random() * 2 - 1) * HERO_SIGH_VARY
  sighPuff(ctx, pitch, ctx.currentTime)
  sighWhistle(ctx, pitch, ctx.currentTime + HERO_SIGH_WHISTLE.at)
}
/**
 * Forest eye-flower notices the hero: a short trembling rustle of its blades.
 * @param {Object} instance - Sound instance from create()
 */
export function playFlowerRustle(instance) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const now = ctx.currentTime
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, FLOWER_RUSTLE_SEC)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = FLOWER_RUSTLE_BAND_HZ
  band.Q.value = FLOWER_RUSTLE_Q
  const env = createFlowerEnvelope(ctx, now, FLOWER_RUSTLE_GAIN, FLOWER_RUSTLE_SEC)
  //
  // Fast tremolo makes the hiss read as many leaves shivering, not wind.
  //
  const tremolo = ctx.createOscillator()
  const depth = ctx.createGain()
  const shiver = ctx.createGain()
  tremolo.frequency.value = FLOWER_RUSTLE_TREMOLO_HZ
  depth.gain.value = FLOWER_RUSTLE_TREMOLO_DEPTH * 0.5
  shiver.gain.value = 1 - FLOWER_RUSTLE_TREMOLO_DEPTH * 0.5
  tremolo.connect(depth)
  depth.connect(shiver.gain)
  noise.connect(band)
  band.connect(shiver)
  shiver.connect(env)
  env.connect(ctx.destination)
  noise.start(now)
  tremolo.start(now)
  noise.stop(now + FLOWER_RUSTLE_SEC)
  tremolo.stop(now + FLOWER_RUSTLE_SEC)
}
/**
 * Forest eye-flower tentacles close around the hero: wet, sinking squeeze.
 * @param {Object} instance - Sound instance from create()
 */
export function playFlowerSqueeze(instance) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const now = ctx.currentTime
  const end = now + FLOWER_SQUEEZE_SEC
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, FLOWER_SQUEEZE_SEC)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(FLOWER_SQUEEZE_LP_START, now)
  lp.frequency.exponentialRampToValueAtTime(FLOWER_SQUEEZE_LP_END, end)
  const noiseEnv = createFlowerEnvelope(ctx, now, FLOWER_SQUEEZE_NOISE_GAIN, FLOWER_SQUEEZE_SEC)
  noise.connect(lp)
  lp.connect(noiseEnv)
  noiseEnv.connect(ctx.destination)
  const tone = ctx.createOscillator()
  tone.type = 'sine'
  tone.frequency.setValueAtTime(FLOWER_SQUEEZE_TONE_START, now)
  tone.frequency.exponentialRampToValueAtTime(FLOWER_SQUEEZE_TONE_END, end)
  const toneEnv = createFlowerEnvelope(ctx, now, FLOWER_SQUEEZE_TONE_GAIN, FLOWER_SQUEEZE_SEC)
  tone.connect(toneEnv)
  toneEnv.connect(ctx.destination)
  noise.start(now)
  tone.start(now)
  noise.stop(end)
  tone.stop(end)
}
/**
 * The confirm board drops in on its vines: they creak as they stretch
 * (both vines, and once more as the board bounces) over a rustle of
 * their fibres.
 * @param {Object} instance - Sound instance from create()
 */
export function playVineStretch(instance) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const now = ctx.currentTime
  VINE_CREAKS.forEach(creak => playVineCreak(ctx, now + creak.at, creak))
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, VINE_RUSTLE_SEC)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = VINE_RUSTLE_BAND
  band.Q.value = VINE_RUSTLE_Q
  const env = createSoftEnvelope(ctx, now, VINE_RUSTLE_GAIN, VINE_RUSTLE_SEC)
  noise.connect(band)
  band.connect(env)
  env.connect(ctx.destination)
  noise.start(now)
  noise.stop(now + VINE_RUSTLE_SEC)
}
/**
 * Makes ready what the forest's sounds are played of, as the level loads: worked out at its first sound, it held up
 * that very frame (the apple bug's tongue: 6 ms on a computer, 50 on a tablet).
 * @param {Object} instance - Sound instance from create()
 */
export function prepareForest(instance) {
  const ctx = instance?.audioContext
  if (!ctx) return
  RopeSound.create(ctx)
  StabSound.create(ctx)
  BerrySound.create(ctx)
  footNoise(ctx)
}
/**
 * Valera cries out before it flies off (see VALERA_CRY).
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playValeraCry(instance, near, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx || near <= 0) return
  const { out } = Side.at(instance.sides, x)
  playSqueak(ctx, out, near)
}
/**
 * The apple bug's tongue shot out: like a rope thrown and pulled taut
 * (rope-sound.js).
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playBugTongue(instance, near, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx || near <= 0) return
  const { volume, vary } = CFG.audio.sfx.bugTongue
  Takes.play(RopeSound.create(ctx), ctx, Side.at(instance.sides, x).out, volume * near, vary)
}
/**
 * Valera's tail run into the ground like a spear (stab-sound.js).
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playTailStab(instance, near, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx || near <= 0) return
  const { volume, vary } = CFG.audio.sfx.tailStab
  Takes.play(StabSound.create(ctx), ctx, Side.at(instance.sides, x).out, volume * near, vary)
}
/**
 * The apple bug eating: like ripe berries squashed (berry-sound.js).
 * @param {Object} instance - Sound instance from create()
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playBugChew(instance, near, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx || near <= 0) return
  const { volume, vary } = CFG.audio.sfx.bugChew
  Takes.play(BerrySound.create(ctx), ctx, Side.at(instance.sides, x).out, volume * near, vary)
}
/**
 * A stalk-eye's indignant "hmph!" — the hero just landed on it.
 * @param {Object} instance - Sound instance from create()
 */
export function playStalkEyeHmph(instance) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const now = ctx.currentTime
  const peakAt = now + STALK_EYE_HMPH_RISE_SEC
  const end = now + STALK_EYE_HMPH_SEC
  const mouth = ctx.createBiquadFilter()
  mouth.type = 'bandpass'
  mouth.Q.value = STALK_EYE_HMPH_Q
  mouth.frequency.setValueAtTime(STALK_EYE_HMPH_FORMANT_START, now)
  mouth.frequency.linearRampToValueAtTime(STALK_EYE_HMPH_FORMANT_PEAK, peakAt)
  mouth.frequency.exponentialRampToValueAtTime(STALK_EYE_HMPH_FORMANT_END, end)
  const env = createFlowerEnvelope(ctx, now, STALK_EYE_HMPH_GAIN, STALK_EYE_HMPH_SEC)
  mouth.connect(env)
  env.connect(ctx.destination)
  const wobble = ctx.createOscillator()
  wobble.frequency.value = STALK_EYE_HMPH_WOBBLE_HZ
  const wobbleDepth = ctx.createGain()
  wobbleDepth.gain.value = STALK_EYE_HMPH_WOBBLE_HZ_DEPTH
  wobble.connect(wobbleDepth)
  const voices = [1, 2].map(mult => hmphVoice(ctx, mouth, wobbleDepth, mult, now, peakAt, end))
  wobble.start(now)
  wobble.stop(end)
  voices.forEach(osc => {
    osc.start(now)
    osc.stop(end)
  })
}
/**
 * Forest eye-flower drags the hero underground: sub thump, falling rumble and
 * a scatter of pebble ticks.
 * @param {Object} instance - Sound instance from create()
 */
export function playFlowerEarthGulp(instance) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const now = ctx.currentTime
  const end = now + FLOWER_GULP_SEC
  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(FLOWER_GULP_THUMP_START, now)
  thump.frequency.exponentialRampToValueAtTime(FLOWER_GULP_THUMP_END, end)
  const thumpEnv = createFlowerEnvelope(ctx, now, FLOWER_GULP_THUMP_GAIN, FLOWER_GULP_SEC)
  thump.connect(thumpEnv)
  thumpEnv.connect(ctx.destination)
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, FLOWER_GULP_SEC)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(FLOWER_GULP_RUMBLE_LP_START, now)
  lp.frequency.exponentialRampToValueAtTime(FLOWER_GULP_RUMBLE_LP_END, end)
  const rumbleEnv = createFlowerEnvelope(ctx, now, FLOWER_GULP_RUMBLE_GAIN, FLOWER_GULP_SEC)
  noise.connect(lp)
  lp.connect(rumbleEnv)
  rumbleEnv.connect(ctx.destination)
  thump.start(now)
  noise.start(now)
  thump.stop(end)
  noise.stop(end)
  for (let i = 0; i < FLOWER_GULP_PEBBLE_COUNT; i++) {
    playFlowerPebbleTick(ctx, now + Math.random() * FLOWER_GULP_PEBBLE_SPREAD)
  }
}
/**
 * Plays a single water drip sound (short pitched sine with fast decay)
 * @param {Object} instance - Sound instance
 * @param {number} [volume=0.15] - Volume
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playDripSound(instance, volume = 0.15, x) {
  if (globalMuteProceduralSounds || volume <= 0) return
  const ctx = instance.audioContext
  if (!ctx || ctx.state !== 'running') return
  const { out } = Side.at(instance.sides, x)
  const now = ctx.currentTime
  const freq = 800 + Math.random() * 1200
  const duration = 0.06 + Math.random() * 0.06
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, now)
  osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + duration)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 2500
  osc.connect(filter)
  filter.connect(gain)
  gain.connect(out)
  osc.start(now)
  osc.stop(now + duration)
}


//
// One bright shard tick for the tomato burst — a damped square chirp.
//
function playTomatoShardTick(ctx, out, at, near) {
  const osc = ctx.createOscillator()
  osc.type = 'square'
  osc.frequency.setValueAtTime(TOMATO_BLAST_SHARD_FREQ_MIN + Math.random() * TOMATO_BLAST_SHARD_FREQ_RANGE, at)
  const g = ctx.createGain()
  g.gain.setValueAtTime(TOMATO_BLAST_SHARD_GAIN * near, at)
  g.gain.exponentialRampToValueAtTime(0.001, at + TOMATO_BLAST_SHARD_DURATION)
  osc.connect(g)
  g.connect(out)
  osc.start(at)
  osc.stop(at + TOMATO_BLAST_SHARD_DURATION)
}
//
// Fills a mono buffer with white noise (shared by every power-on noise layer).
//
function createReadyTvNoiseBuffer(ctx, seconds) {
  const size = Math.ceil(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1
  return buffer
}
//
// The whirr's nodes: looped noise through a band, chopped by a blade-rate
// LFO, plus a quiet low triangle, all at silence, from the side of x.
//
function startWingHum(instance, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, WING_HUM_NOISE_SEC)
  noise.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = WING_HUM_BAND_HZ
  band.Q.value = WING_HUM_BAND_Q
  const chop = ctx.createGain()
  chop.gain.value = 1 - WING_HUM_CHOP_DEPTH
  const chopLfo = ctx.createOscillator()
  chopLfo.frequency.value = WING_HUM_BEAT_HZ
  const chopDepth = ctx.createGain()
  chopDepth.gain.value = WING_HUM_CHOP_DEPTH
  const tone = ctx.createOscillator()
  tone.type = 'triangle'
  tone.frequency.value = WING_HUM_TONE_HZ
  const toneGain = ctx.createGain()
  toneGain.gain.value = WING_HUM_TONE_GAIN
  const master = ctx.createGain()
  master.gain.value = 0
  chopLfo.connect(chopDepth)
  chopDepth.connect(chop.gain)
  noise.connect(band)
  band.connect(chop)
  chop.connect(master)
  tone.connect(toneGain)
  toneGain.connect(chop)
  const side = Side.own(instance.sides)
  Side.put(instance.sides, side, x)
  master.connect(side.out)
  noise.start()
  chopLfo.start()
  tone.start()
  instance._wingHum = { ctx, master, side, chopLfo, tone, sources: [noise, chopLfo, tone], quietSince: null }
  humming.add(instance)
}
//
// The hiss's nodes: looped noise through its band and, low-passed, its
// rasp, both through a breath gain that the flutter and the slow swell
// swing under 1, at silence, from the side of x.
//
function startPredatorHiss(instance, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, HISS_NOISE_SEC)
  noise.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = HISS_F1
  band.Q.value = HISS_Q
  const rasp = ctx.createBiquadFilter()
  rasp.type = 'lowpass'
  rasp.frequency.value = HISS_RASP_LP
  const raspGain = ctx.createGain()
  raspGain.gain.value = HISS_RASP
  const breath = ctx.createGain()
  breath.gain.value = 1 - (HISS_FLUTTER + HISS_SWELL) * HALF
  const flutter = ctx.createOscillator()
  flutter.frequency.value = HISS_FLUTTER_HZ
  const flutterDepth = ctx.createGain()
  flutterDepth.gain.value = HISS_FLUTTER * HALF
  const swell = ctx.createOscillator()
  swell.frequency.value = HISS_SWELL_HZ
  const swellDepth = ctx.createGain()
  swellDepth.gain.value = HISS_SWELL * HALF
  const master = ctx.createGain()
  master.gain.value = 0
  flutter.connect(flutterDepth)
  flutterDepth.connect(breath.gain)
  swell.connect(swellDepth)
  swellDepth.connect(breath.gain)
  noise.connect(band)
  noise.connect(rasp)
  rasp.connect(raspGain)
  band.connect(breath)
  raspGain.connect(breath)
  breath.connect(master)
  const side = Side.own(instance.sides)
  Side.put(instance.sides, side, x)
  master.connect(side.out)
  noise.start()
  flutter.start()
  swell.start()
  instance._predatorHiss = { ctx, master, side, band, sources: [noise, flutter, swell], on: false, quietSince: null }
}
//
// A new hiss: its band opens high and slides down (see HISS_SLIDE).
//
function openHiss(hiss, now) {
  hiss.band.frequency.cancelScheduledValues(now)
  hiss.band.frequency.setValueAtTime(HISS_F0, now)
  hiss.band.frequency.exponentialRampToValueAtTime(HISS_F1, now + HISS_SLIDE)
}
//
// One water-steps take: `speed` of its speed (its pitch going with it),
// begun `from` s into it, heard from world X `x` (none: the middle). Silent
// while the audio sleeps or the take is not in yet.
//
function playWaterTake(instance, volume, { speed = 1, from = 0, x } = {}) {
  const ctx = runningProceduralContext(instance)
  const take = instance?.waterTakes.buffers[0]
  if (!ctx || !take) return
  const source = ctx.createBufferSource()
  source.buffer = take
  source.playbackRate.value = speed
  const level = ctx.createGain()
  level.gain.value = clampTakeVolume(volume)
  source.connect(level)
  level.connect(Side.follow(instance.sides, x, take.duration / speed).out)
  freeOnEnd(source, level)
  source.start(ctx.currentTime, from)
}
function clampTakeVolume(volume) {
  return Math.min(1, Math.max(TAKE_LEAST_VOLUME, volume))
}
//
// Audio context ready for a one-shot procedural sound (null while muted or suspended).
//
function runningProceduralContext(instance) {
  if (globalMuteProceduralSounds) return null
  const ctx = instance?.audioContext
  return ctx && ctx.state === 'running' ? ctx : null
}
//
// One vine's creak: a shivering sawtooth gliding from `from` to `to` Hz
// through the woody band, swelling in and dying away over `sec` s.
//
function playSqueak(ctx, out, near) {
  const { sec, hz, peakAt, gain, mouth, q, trembleHz, tremble } = VALERA_CRY
  const start = ctx.currentTime
  const top = start + sec * peakAt
  const end = start + sec
  const voice = ctx.createOscillator()
  const lips = ctx.createBiquadFilter()
  const shake = ctx.createOscillator()
  const depth = ctx.createGain()
  const env = createSoftEnvelope(ctx, start, gain * near, sec)
  voice.type = 'sawtooth'
  lips.type = 'bandpass'
  lips.Q.value = q
  shake.frequency.value = trembleHz
  depth.gain.value = tremble
  sweep(voice.frequency, hz, start, top, end)
  sweep(lips.frequency, hz.map(pitch => pitch * mouth), start, top, end)
  shake.connect(depth)
  depth.connect(voice.frequency)
  voice.connect(lips)
  lips.connect(env)
  env.connect(out)
  voice.start(start)
  shake.start(start)
  voice.stop(end)
  shake.stop(end)
}
function sweep(param, [from, peak, to], start, top, end) {
  param.setValueAtTime(from, start)
  param.exponentialRampToValueAtTime(peak, top)
  param.exponentialRampToValueAtTime(to, end)
}
function playVineCreak(ctx, at, creak) {
  const end = at + creak.sec
  const saw = ctx.createOscillator()
  saw.type = 'sawtooth'
  saw.frequency.setValueAtTime(creak.from, at)
  saw.frequency.exponentialRampToValueAtTime(creak.to, end)
  const shiver = ctx.createOscillator()
  shiver.frequency.value = VINE_WOBBLE_HZ
  const shiverGain = ctx.createGain()
  shiverGain.gain.value = VINE_WOBBLE
  shiver.connect(shiverGain)
  shiverGain.connect(saw.frequency)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = VINE_BAND
  band.Q.value = VINE_Q
  const high = ctx.createBiquadFilter()
  high.type = 'highpass'
  high.frequency.value = VINE_HIGHPASS
  const env = createSoftEnvelope(ctx, at, creak.gain, creak.sec)
  saw.connect(band)
  band.connect(high)
  high.connect(env)
  env.connect(ctx.destination)
  saw.start(at)
  shiver.start(at)
  saw.stop(end)
  shiver.stop(end)
}
//
// Gain node with a short attack and an exponential tail to silence.
//
function createFlowerEnvelope(ctx, at, peak, duration) {
  const env = ctx.createGain()
  env.gain.setValueAtTime(FLOWER_SFX_FLOOR, at)
  env.gain.linearRampToValueAtTime(peak, at + FLOWER_SFX_ATTACK_SEC)
  env.gain.exponentialRampToValueAtTime(FLOWER_SFX_FLOOR, at + duration)
  return env
}
//
// The trampoline plop's envelope: like createFlowerEnvelope, but swelling in
// over SOFT_ATTACK_SEC so the start is soft.
//
function createSoftEnvelope(ctx, at, peak, duration) {
  const env = ctx.createGain()
  env.gain.setValueAtTime(FLOWER_SFX_FLOOR, at)
  env.gain.linearRampToValueAtTime(peak, at + SOFT_ATTACK_SEC)
  env.gain.exponentialRampToValueAtTime(FLOWER_SFX_FLOOR, at + duration)
  return env
}
//
// One voice of the stalk-eye's "hmph": a sawtooth at mult × the pitch
// contour (the octave quieter), wobbled, into the mouth filter.
//
function hmphVoice(ctx, mouth, wobbleDepth, mult, now, peakAt, end) {
  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(STALK_EYE_HMPH_F0 * mult, now)
  osc.frequency.exponentialRampToValueAtTime(STALK_EYE_HMPH_PEAK * mult, peakAt)
  osc.frequency.exponentialRampToValueAtTime(STALK_EYE_HMPH_F1 * mult, end)
  wobbleDepth.connect(osc.frequency)
  const level = ctx.createGain()
  level.gain.value = mult === 1 ? 1 : STALK_EYE_HMPH_OCTAVE_GAIN
  osc.connect(level)
  level.connect(mouth)
  return osc
}
//
// The puff of the hero's lips his sigh begins with (HERO_SIGH_PUFF).
//
function sighPuff(ctx, pitch, now) {
  const { sec, hz: [open, shut], q, gain } = HERO_SIGH_PUFF
  const noise = ctx.createBufferSource()
  const band = ctx.createBiquadFilter()
  const env = createFlowerEnvelope(ctx, now, gain, sec)
  noise.buffer = createReadyTvNoiseBuffer(ctx, sec)
  band.type = 'bandpass'
  band.Q.value = q
  band.frequency.setValueAtTime(open * pitch, now)
  band.frequency.exponentialRampToValueAtTime(shut * pitch, now + sec)
  noise.connect(band)
  band.connect(env)
  env.connect(ctx.destination)
  noise.start(now)
  noise.stop(now + sec)
}
//
// The whistle he sighs out (HERO_SIGH_WHISTLE): its tone and the breath in it, both sliding.
//
function sighWhistle(ctx, pitch, now) {
  const { sec, rise, tremble, trembleHz, gain, air, airQ } = HERO_SIGH_WHISTLE
  const end = now + sec
  const env = ctx.createGain()
  const tone = ctx.createOscillator()
  const noise = ctx.createBufferSource()
  const band = ctx.createBiquadFilter()
  const breath = ctx.createGain()
  const shiver = ctx.createOscillator()
  const depth = ctx.createGain()
  env.gain.setValueAtTime(FLOWER_SFX_FLOOR, now)
  env.gain.exponentialRampToValueAtTime(gain, now + rise)
  env.gain.linearRampToValueAtTime(0, end)
  noise.buffer = createReadyTvNoiseBuffer(ctx, sec)
  band.type = 'bandpass'
  band.Q.value = airQ
  breath.gain.value = air * airQ
  shiver.frequency.value = trembleHz
  depth.gain.setValueAtTime(0, now)
  depth.gain.linearRampToValueAtTime(tremble, end)
  shiver.connect(depth)
  slideSigh(tone.frequency, depth, pitch, now)
  slideSigh(band.frequency, depth, pitch, now)
  tone.connect(env)
  noise.connect(band)
  band.connect(breath)
  breath.connect(env)
  env.connect(ctx.destination)
  for (const node of [tone, noise, shiver]) {
    node.start(now)
    node.stop(end)
  }
}
//
// The whistle's way up and down, trembling.
//
function slideSigh(frequency, depth, pitch, now) {
  const { sec, from, peak, to, peakAt } = HERO_SIGH_WHISTLE
  frequency.setValueAtTime(from * pitch, now)
  frequency.exponentialRampToValueAtTime(peak * pitch, now + peakAt)
  frequency.exponentialRampToValueAtTime(to * pitch, now + sec)
  depth.connect(frequency)
}
//
// One pebble knocking on another — a tiny band-passed noise click.
//
function playFlowerPebbleTick(ctx, at) {
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, FLOWER_GULP_PEBBLE_SEC)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = FLOWER_GULP_PEBBLE_BAND_MIN + Math.random() * FLOWER_GULP_PEBBLE_BAND_RANGE
  const env = createFlowerEnvelope(ctx, at, FLOWER_GULP_PEBBLE_GAIN, FLOWER_GULP_PEBBLE_SEC)
  noise.connect(band)
  band.connect(env)
  env.connect(ctx.destination)
  noise.start(at)
  noise.stop(at + FLOWER_GULP_PEBBLE_SEC)
}
//
// Brown noise `time` s long (see BROWN_STEP): the menu switch's squash.
//
function brownBuffer(ctx, time) {
  const frames = Math.ceil(ctx.sampleRate * time)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < frames; i++) {
    brown = (brown + (Math.random() * 2 - 1) * BROWN_STEP) * BROWN_LEAK
    data[i] = brown * BROWN_GAIN
  }
  return buffer
}
//
// The next of the centipede's footfall chains in turn (see FOOT): a low-pass
// into a gain for the noise, a gain for the thump, both into its footfalls'
// own gain.
//
function footVoice(instance) {
  instance.footVoices ??= Array.from({ length: FOOT_VOICES }, () => createFootVoice(instance))
  instance.footNext = ((instance.footNext ?? 0) + 1) % FOOT_VOICES
  return instance.footVoices[instance.footNext]
}
function createFootVoice(instance) {
  const ctx = instance.audioContext
  const out = instance.predatorFootGain ?? instance.stepGain
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = FOOT.q
  const envelope = ctx.createGain()
  envelope.gain.value = 0
  const thumpGain = ctx.createGain()
  thumpGain.gain.value = 0
  filter.connect(envelope)
  envelope.connect(out)
  thumpGain.connect(out)
  return { filter, envelope, thumpGain }
}
//
// A puff of noise through the next of the birds' chains (see BIRD_VOICES).
//
function playBirdPuff(instance, { attack, from, to, q, fade }, type, peak, time, x) {
  if (!instance?.audioContext || peak < BIRD_LEAST || globalMuteProceduralSounds) return
  const ctx = instance.audioContext
  const now = ctx.currentTime
  instance.birdVoices ??= Array.from({ length: BIRD_VOICES }, () => createBirdVoice(instance))
  instance.birdNext = ((instance.birdNext ?? 0) + 1) % BIRD_VOICES
  const { filter, envelope, side } = instance.birdVoices[instance.birdNext]
  Side.put(instance.sides, side, x)
  filter.type = type
  filter.Q.setValueAtTime(q, now)
  filter.frequency.cancelScheduledValues(now)
  filter.frequency.setValueAtTime(from, now)
  filter.frequency.exponentialRampToValueAtTime(to, now + time)
  tap(envelope, now, peak, attack, time, fade)
  const noise = ctx.createBufferSource()
  noise.buffer = footNoise(ctx)
  noise.connect(filter)
  freeOnEnd(noise)
  noise.start(now, Math.random() * (FOOT.kept - time), time)
}
function createBirdVoice({ audioContext: ctx, sides }) {
  const filter = ctx.createBiquadFilter()
  const envelope = ctx.createGain()
  const side = Side.own(sides)
  envelope.gain.value = 0
  filter.connect(envelope)
  envelope.connect(side.out)
  return { filter, envelope, side }
}
//
// The footfalls' noise, once an audio context (see FOOT.kept).
//
function footNoise(ctx) {
  if (footNoiseBy.has(ctx)) return footNoiseBy.get(ctx)
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * FOOT.kept), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  footNoiseBy.set(ctx, buffer)
  return buffer
}
//
// A kept gain opened for a tap at `now`: up to `peak` in `attack` s, dying
// away to `fade` of nothing by `time` s, shut then.
//
function tap(gain, now, peak, attack, time, fade) {
  const level = gain.gain
  level.cancelScheduledValues(now)
  level.setValueAtTime(TAP_FROM, now)
  level.linearRampToValueAtTime(peak, now + attack)
  level.exponentialRampToValueAtTime(TAP_FROM * fade, now + time)
  level.setValueAtTime(0, now + time)
}
//
// One tick of the shell cracking at `at`: a band of white noise, its own
// pitch and loudness (see CRACK_FADE).
//
function menuCrack(ctx, out, at, cfg) {
  const src = ctx.createBufferSource()
  src.buffer = createReadyTvNoiseBuffer(ctx, cfg.crackTime)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = cfg.crackBand + Math.random() * cfg.crackBandRange
  band.Q.value = cfg.crackQ
  const g = ctx.createGain()
  g.gain.setValueAtTime(MENU_CLICK_SILENCE, at)
  g.gain.linearRampToValueAtTime(cfg.crackVolume * (CRACK_FADE + Math.random() * (1 - CRACK_FADE)), at + CRACK_ATTACK)
  g.gain.exponentialRampToValueAtTime(MENU_CLICK_SILENCE, at + cfg.crackTime)
  src.connect(band)
  band.connect(g)
  g.connect(out)
  src.start(at)
}
