import { CFG } from '../cfg.js'
import * as Hearing from './hearing.js'
import * as Side from './sound-side.js'
import * as Takes from './sound-takes.js'
import { freeOnEnd } from './audio-free.js'
import { versioned } from './asset-url.js'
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
// The Sound instances whose propeller whirr is on (see hushLoops).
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
// one twice running, each played WOOD_TAKE_PEAK of the step volume and
// off its own pitch by up to WOOD_TAKE_JITTER either way.
//
const WOOD_TAKES = ['./sounds/wood1.mp3', './sounds/wood2.mp3', './sounds/wood3.mp3']
const WOOD_TAKE_PEAK = 1.6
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
// A trampoline mushroom snapping back wide after an idle squeeze: a soft,
// low rubbery "plop" (a sine gliding TRAMP_SNAP_TONE_START→END Hz) over a
// barely heard muffled puff of noise. Both swell in over TRAMP_SNAP_ATTACK_SEC
// so the plop has no click at its start.
//
const TRAMP_SNAP_SEC = 0.18
const TRAMP_SNAP_ATTACK_SEC = 0.03
const TRAMP_SNAP_TONE_START = 95
const TRAMP_SNAP_TONE_END = 170
const TRAMP_SNAP_TONE_GAIN = 0.04
const TRAMP_SNAP_TICK_SEC = 0.07
const TRAMP_SNAP_TICK_LP = 450
const TRAMP_SNAP_TICK_GAIN = 0.012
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
// Forest propeller bud in flight: a looped band of noise chopped by its
// blades (PROP_HUM_BLADE_HZ, times the spin rate) over a soft low hum.
// The level follows the volume asked each frame (PROP_HUM_SMOOTH s), and
// PROP_HUM_RELEASE s after it drops to 0 the nodes are let go.
//
const PROP_HUM_GAIN = 0.16
const PROP_HUM_NOISE_SEC = 2
const PROP_HUM_BAND_HZ = 820
const PROP_HUM_BAND_Q = 0.9
const PROP_HUM_BLADE_HZ = 34
const PROP_HUM_CHOP_DEPTH = 0.45
const PROP_HUM_TONE_HZ = 96
const PROP_HUM_TONE_GAIN = 0.22
const PROP_HUM_SMOOTH = 0.08
const PROP_HUM_RELEASE = 0.5
//
// Jump: an upward sine sweep fading out over JUMP_SWEEP_DURATION.
//
const JUMP_SWEEP_DURATION = 0.12
const JUMP_FREQ_START = 200
const JUMP_FREQ_END = 400
const JUMP_FADE_END = 0.001
/**
 * Create sound instance with AudioContext and all audio resources
 * @returns {Object} Sound instance with context, gains, and ambient state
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
    woodTakes: Takes.create(ctx, WOOD_TAKES),
    strokeTakes: Takes.create(ctx, [WATER_STEPS_URL]),
    // Ambient music state
    ambientOscillators: [],
    ambientGains: [],
    ambientMasterGain: null,
    ambientSide: null,
    ambientIsPlaying: false,
    ambientNoiseNode: null,
    ambientFilterNode: null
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
 * Sets where a level's sounds are heard from: the hero (see heard). With
 * none set — the menu, the intro — every sound is as loud as it is made,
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
// ============================================
// AMBIENT MUSIC FUNCTIONS
// ============================================
/**
 * Start ambient music
 * @param {Object} instance - Sound instance
 */
export async function startAmbient(instance) {
  initAmbient(instance)
  // Remember if context was suspended
  const wasSuspended = isAsleep(instance.audioContext)
  // Make sure context is started
  if (wasSuspended) {
    try {
      await resumeAudioContext(instance)
    } catch (e) {
      // Set flag that music is NOT playing
      instance.ambientIsPlaying = false
      return
    }
  }
  // CRITICAL CHECK: if context is still not running after resume,
  // DON'T create oscillators (they will wait and start on first interaction)
  if (instance.audioContext.state !== 'running') {
    instance.ambientIsPlaying = false
    return
  }
  // If music is actually playing (not just flag, but really), don't restart
  if (isAmbientPlaying(instance) && !wasSuspended) {
    return
  }
  // If context was suspended or there are "dead" oscillators, clean them
  if (instance.ambientOscillators.length > 0) {
    stopAmbient(instance)
    // Small delay for cleanup
    await new Promise(resolve => setTimeout(resolve, 50))
  }

  instance.ambientIsPlaying = true
  //
  // Low drone (foundation) - use config
  //
  createDrone(instance, 55, CFG.audio.ambient.bass)
  createDrone(instance, 82.5, CFG.audio.ambient.bass * 0.75)
  createDrone(instance, 110, CFG.audio.ambient.bass * 0.625)
  //
  // Mid tones (mystery) - use config
  //
  createOscillatingDrone(instance, 220, CFG.audio.ambient.mid, 0.002)
  createOscillatingDrone(instance, 329.63, CFG.audio.ambient.mid * 0.67, 0.003)
  //
  // High ghostly tones - use config
  //
  createOscillatingDrone(instance, 440, CFG.audio.ambient.high, 0.001)
  createOscillatingDrone(instance, 554.37, CFG.audio.ambient.high * 0.67, 0.0015)
  //
  // Add noise for atmosphere (electric tension sound)
  //
  createNoise(instance)
}
/**
 * Stop ambient music
 * @param {Object} instance - Sound instance
 */
export function stopAmbient(instance) {
  instance.ambientIsPlaying = false
  // Immediately stop all oscillators
  instance.ambientOscillators.forEach(osc => {
    try {
      osc.stop()
      osc.disconnect()
    } catch (e) {
      // Oscillator already stopped
    }
  })

  if (instance.ambientNoiseNode) {
    try {
      instance.ambientNoiseNode.stop()
      instance.ambientNoiseNode.disconnect()
    } catch (e) {
      // Node already stopped
    }
  }
  // Disconnect all gain nodes
  instance.ambientGains.forEach(gain => {
    try {
      gain.disconnect()
    } catch (e) {
      // Gain already disconnected
    }
  })
  // Reset master channel volume (from config)
  if (instance.ambientMasterGain) {
    instance.ambientMasterGain.gain.cancelScheduledValues(instance.audioContext.currentTime)
    instance.ambientMasterGain.gain.value = CFG.audio.ambient.volume
  }

  instance.ambientOscillators = []
  instance.ambientGains = []
  instance.ambientNoiseNode = null
}
/**
 * Set ambient volume
 * @param {Object} instance - Sound instance
 * @param {number} volume - Volume level (0-1)
 * @param {number} [x] - World X it sounds from (none: left where it is)
 */
export function setAmbientVolume(instance, volume, x) {
  if (instance.ambientMasterGain) {
    instance.ambientMasterGain.gain.value = volume
    Side.turn(instance.sides, instance.ambientSide, x)
  }
}
//
// Plain HTML5 Audio for the forest ear-tree whisper.mp3 loop — deliberately
// bypasses Kaplay's own sound system for the same reason as water-steps (see
// that section below): a k.play() lookup made while any unrelated background
// asset is still loading can silently no-op with no error, which is exactly
// what made the ear-tree whisper never actually play. A single looping
// <audio> element, unlocked by an early user gesture, plays reliably. Once
// the context runs it is let out through it, to be heard from its side
// (earTreeWhisperVoice: its own level and side, kept as the element is;
// the element itself then plays at full), eased over WHISPER_SMOOTH s.
//
const EAR_TREE_WHISPER_URL = './sounds/compact/whisper.m4a'
const WHISPER_SILENT = 0.001
const WHISPER_SMOOTH = 0.03
let earTreeWhisperAudio = null
let earTreeWhisperVoice = null
let earTreeWhisperLevel = 0
function getEarTreeWhisperAudio() {
  if (earTreeWhisperAudio) return earTreeWhisperAudio
  earTreeWhisperAudio = new Audio(versioned(EAR_TREE_WHISPER_URL))
  earTreeWhisperAudio.loop = true
  earTreeWhisperAudio.volume = 0
  earTreeWhisperAudio.preload = 'auto'
  return earTreeWhisperAudio
}
/**
 * Unlocks the ear-tree whisper HTML5 audio element. Call once from a real
 * user gesture (keydown/pointerdown/touchstart) so the first real fade-in is
 * never the very first play() attempt on this element.
 */
export function unlockEarTreeWhisperAudio() {
  const audio = getEarTreeWhisperAudio()
  const restoreVolume = audio.volume
  audio.volume = 0
  audio.play().then(() => {
    audio.pause()
    audio.currentTime = 0
    audio.volume = earTreeWhisperVoice ? 1 : restoreVolume
  }).catch(() => {})
}
/**
 * Fades the ear-tree whisper loop in or out by proximity.
 * @param {number} volume - Target volume 0..1
 */
export function setEarTreeWhisperVolume(volume) {
  const audio = getEarTreeWhisperAudio()
  const v = Math.max(0, Math.min(1, volume))
  earTreeWhisperLevel = v
  if (earTreeWhisperVoice) earTreeWhisperVoice.level.gain.setTargetAtTime(v, audioContext.currentTime, WHISPER_SMOOTH)
  else audio.volume = v
  if (v <= WHISPER_SILENT) {
    //
    // Rewind on fade-out (not just pause) so walking away and back plays
    // the whisper from the start every time, instead of resuming mid-loop.
    //
    if (!audio.paused) {
      audio.pause()
      audio.currentTime = 0
    }
    return
  }
  if (audio.paused) {
    audio.play().catch(() => {})
  }
}
/**
 * Turns the ear-tree whisper to the side it is heard from (in the middle
 * till the context runs).
 * @param {Object} instance - Sound instance from create()
 * @param {number} x - World X of what whispers
 */
export function setEarTreeWhisperSide(instance, x) {
  if (instance?.audioContext?.state !== 'running') return
  earTreeWhisperVoice ??= createWhisperVoice(instance.audioContext)
  const { sides, side } = earTreeWhisperVoice
  Side.hear(sides, instance.ear)
  Side.turn(sides, side, x)
}
/**
 * Rewinds the ear-tree whisper loop to the start while it is audible.
 * Used when the hero turns back toward a lip-tree after moving away.
 */
export function rewindEarTreeWhisperToStart() {
  const audio = earTreeWhisperAudio
  if (!audio || audio.paused || earTreeWhisperLevel <= WHISPER_SILENT) return
  audio.currentTime = 0
}
/**
 * Check if ambient music is actually playing
 * @param {Object} instance - Sound instance
 * @returns {boolean} True if music is actively playing
 */
export function isAmbientPlaying(instance) {
  return instance.ambientIsPlaying &&
         instance.audioContext &&
         instance.audioContext.state === 'running' &&
         instance.ambientOscillators.length > 0
}
// ============================================
// AMBIENT MUSIC INTERNAL FUNCTIONS
// ============================================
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
  if (instance._forestSfxMuted) return
  const now = instance.audioContext.currentTime
  const isForestSection = currentLevel && currentLevel.startsWith('lesson-forest.')
  if (isForestSection) {
    if (instance._forestSurface === 'water') return
    //
    // Dedicated land hits (same family as steps, louder, via landGain)
    //
    instance._forestSurface === 'wood'
      ? playForestWoodTap(instance)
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
  if (instance?._forestSfxMuted) return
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
 */
export function playStepSound(instance, currentLevel = null) {
  resumeAudioContextIfSuspended(instance)
  if (instance?._forestSfxMuted) return
  const now = instance.audioContext.currentTime
  const isForestSection = currentLevel && currentLevel.startsWith('lesson-forest.')
  if (isForestSection) {
    if (instance._forestSurface === 'water') return
    instance._forestSurface === 'wood'
      ? playForestWoodTap(instance)
      : playForestGroundStep(instance)
  } else {
    //
    // Normal step sound (outside the forest)
    //
    const oscillator = instance.audioContext.createOscillator()
    const envelope = instance.audioContext.createGain()

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(CFG.audio.sfx.stepFreqStart, now)
    oscillator.frequency.exponentialRampToValueAtTime(CFG.audio.sfx.stepFreqEnd, now + 0.03)

    envelope.gain.setValueAtTime(CFG.audio.sfx.step, now)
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
function playForestGroundStep(instance) {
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
  envelope.gain.linearRampToValueAtTime(CFG.audio.sfx.step * 1.6, now + 0.012)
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
  const level = globalMuteProceduralSounds || instance._forestSfxMuted ? 0 : near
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
  const footGain = instance.predatorFootGain ?? instance.stepGain
  const now = instance.audioContext.currentTime
  const duration = 0.052 * (1 - FOOT_RUN_SHORT * run)
  const loud = 1 + FOOT_RUN_LOUD * run
  const bufferSize = instance.audioContext.sampleRate * duration
  const noiseBuffer = instance.audioContext.createBuffer(1, bufferSize, instance.audioContext.sampleRate)
  const noiseData = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    const t = i / bufferSize
    noiseData[i] = (Math.random() * 2 - 1) * (1 - t * 0.85) * 0.55
  }
  const noiseSource = instance.audioContext.createBufferSource()
  noiseSource.buffer = noiseBuffer
  const filter = instance.audioContext.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(220 + FOOT_RUN_BRIGHT * run, now)
  filter.frequency.linearRampToValueAtTime(128 + FOOT_RUN_BRIGHT * HALF * run, now + duration)
  filter.Q.value = 0.2
  const envelope = instance.audioContext.createGain()
  envelope.gain.setValueAtTime(0.001, now)
  envelope.gain.linearRampToValueAtTime(CFG.audio.sfx.step * CFG.audio.sfx.predatorFootNoise * loud, now + 0.01)
  envelope.gain.exponentialRampToValueAtTime(0.001, now + duration)
  const thump = instance.audioContext.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(92 + FOOT_RUN_PITCH * run, now)
  thump.frequency.exponentialRampToValueAtTime(58 + FOOT_RUN_PITCH * run, now + duration)
  const thumpGain = instance.audioContext.createGain()
  thumpGain.gain.setValueAtTime(0.001, now)
  thumpGain.gain.linearRampToValueAtTime(CFG.audio.sfx.step * CFG.audio.sfx.predatorFootThump * loud, now + 0.008)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  noiseSource.connect(filter)
  filter.connect(envelope)
  envelope.connect(footGain)
  thump.connect(thumpGain)
  thumpGain.connect(footGain)
  freeOnEnd(noiseSource, filter, envelope)
  freeOnEnd(thump, thumpGain)
  noiseSource.start(now)
  noiseSource.stop(now + duration)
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
// the recorded taps of wood (see WOOD_TAKES), the same for a step and a
// landing.
//
function playForestWoodTap(instance) {
  Takes.play(instance.woodTakes, instance.audioContext, instance.stepGain, CFG.audio.sfx.step * WOOD_TAKE_PEAK, WOOD_TAKE_JITTER)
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
  if (instance?._forestSfxMuted) return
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
/**
 * Play a soft, gentle letter pickup chime
 * @param {Object} instance - Sound instance from create()
 */
export function playLetterPickupSoft(instance) {
  if (instance?._forestSfxMuted) return
  const now = instance.audioContext.currentTime
  const duration = 0.55
  //
  // Warm triangle wave — softer timbre than sine
  //
  const osc = instance.audioContext.createOscillator()
  const gain = instance.audioContext.createGain()
  const filter = instance.audioContext.createBiquadFilter()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(523, now)
  osc.frequency.exponentialRampToValueAtTime(659, now + 0.18)
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(1400, now)
  filter.Q.value = 0.5
  //
  // Quiet attack, gentle decay — no sustain plateau
  //
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc.connect(filter)
  filter.connect(gain)
  gain.connect(instance.forestSfxGain || instance.audioContext.destination)
  osc.start(now)
  osc.stop(now + duration)
  //
  // Soft overtone a fifth above for warmth
  //
  const osc2 = instance.audioContext.createOscillator()
  const gain2 = instance.audioContext.createGain()
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(784, now)
  osc2.frequency.exponentialRampToValueAtTime(988, now + 0.18)
  gain2.gain.setValueAtTime(0.001, now)
  gain2.gain.exponentialRampToValueAtTime(0.035, now + 0.03)
  gain2.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc2.connect(gain2)
  gain2.connect(instance.audioContext.destination)
  osc2.start(now)
  osc2.stop(now + duration)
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
// The page hidden, no frame runs to fade a loop out: the ear-tree's
// whisper (an <audio> element, not the context: it went on playing) and
// the propeller's whirr (its nodes left at their last loudness) hung on
// an iPhone after going out of the game and back. Both stop; the level
// starts them again as it is shown, if they are to be heard then.
//
function hushLoops() {
  earTreeWhisperAudio && !earTreeWhisperAudio.paused && earTreeWhisperAudio.pause()
  humming.forEach(stopPropellerHum)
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
 * Initialize ambient music (internal)
 * @param {Object} instance - Sound instance
 */
function initAmbient(instance) {
  if (instance.ambientMasterGain) return
  //
  // Master volume control (from config)
  //
  instance.ambientMasterGain = instance.audioContext.createGain()
  instance.ambientMasterGain.gain.value = CFG.audio.ambient.volume
  instance.ambientSide = Side.own(instance.sides)
  instance.ambientMasterGain.connect(instance.ambientSide.out)
}
/**
 * Create simple drone
 * @param {Object} instance - Sound instance
 * @param {number} frequency - Frequency in Hz
 * @param {number} volume - Volume level
 */
function createDrone(instance, frequency, volume) {
  try {
    const oscillator = instance.audioContext.createOscillator()
    const gain = instance.audioContext.createGain()

    oscillator.type = 'sine'
    oscillator.frequency.value = frequency

    gain.gain.value = 0
    gain.gain.linearRampToValueAtTime(volume, instance.audioContext.currentTime + CFG.audio.ambient.fadeInTime)

    oscillator.connect(gain)
    gain.connect(instance.ambientMasterGain)

    oscillator.start()

    instance.ambientOscillators.push(oscillator)
    instance.ambientGains.push(gain)
  } catch (e) {
    // Ignore errors
  }
}
/**
 * Create drone with frequency modulation
 * @param {Object} instance - Sound instance
 * @param {number} baseFrequency - Base frequency in Hz
 * @param {number} volume - Volume level
 * @param {number} modulationDepth - Modulation depth
 */
function createOscillatingDrone(instance, baseFrequency, volume, modulationDepth) {
  const oscillator = instance.audioContext.createOscillator()
  const gain = instance.audioContext.createGain()
  const lfo = instance.audioContext.createOscillator()
  const lfoGain = instance.audioContext.createGain()

  oscillator.type = 'triangle'
  oscillator.frequency.value = baseFrequency
  // LFO for frequency modulation
  lfo.type = 'sine'
  lfo.frequency.value = Math.random() * 0.3 + 0.1 // 0.1-0.4 Hz
  lfoGain.gain.value = baseFrequency * modulationDepth

  lfo.connect(lfoGain)
  lfoGain.connect(oscillator.frequency)

  gain.gain.value = 0
  gain.gain.linearRampToValueAtTime(volume, instance.audioContext.currentTime + CFG.audio.ambient.fadeInTime)

  oscillator.connect(gain)
  gain.connect(instance.ambientMasterGain)

  oscillator.start()
  lfo.start()

  instance.ambientOscillators.push(oscillator)
  instance.ambientOscillators.push(lfo)
  instance.ambientGains.push(gain)
}
/**
 * Create white noise
 * @param {Object} instance - Sound instance
 */
function createNoise(instance) {
  // Create white noise
  const bufferSize = instance.audioContext.sampleRate * 2
  const buffer = instance.audioContext.createBuffer(1, bufferSize, instance.audioContext.sampleRate)
  const data = buffer.getChannelData(0)

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1
  }

  instance.ambientNoiseNode = instance.audioContext.createBufferSource()
  instance.ambientNoiseNode.buffer = buffer
  instance.ambientNoiseNode.loop = true
  // Filter for noise
  instance.ambientFilterNode = instance.audioContext.createBiquadFilter()
  instance.ambientFilterNode.type = 'lowpass'
  instance.ambientFilterNode.frequency.value = 200
  instance.ambientFilterNode.Q.value = 0.5

  const noiseGain = instance.audioContext.createGain()
  noiseGain.gain.value = CFG.audio.ambient.noise

  instance.ambientNoiseNode.connect(instance.ambientFilterNode)
  instance.ambientFilterNode.connect(noiseGain)
  noiseGain.connect(instance.ambientMasterGain)

  instance.ambientNoiseNode.start()
}


/**
 * Soft humming/whistling note used as the default hero idle vocalization.
 * One note plays per call — schedule several to imply a slow tune. A flute-like
 * triangle wave with a vibrato adds the "humming" quality, while the
 * `whistleMode` flag swaps it for a thinner, breathy sine + filtered noise so
 * the hero appears to be lightly whistling in tutorial scenes.
 * @param {Object} inst - Sound instance from create()
 * @param {Object} [config] - Note parameters
 * @param {number} [config.delay=0] - Schedule offset in seconds
 * @param {number} [config.frequency=440] - Base pitch (Hz)
 * @param {number} [config.duration=0.55] - Note length in seconds
 * @param {boolean} [config.whistleMode=false] - Use a breathier whistle timbre
 * @param {number} [config.volume=1] - Per-note gain multiplier
 */
export function playIdleHumNote(inst, config = {}) {
  if (!inst?.audioContext || inst._forestSfxMuted) return
  const ctx = inst.audioContext
  wakeAudioContext(ctx)
  const {
    delay = 0,
    frequency = 440,
    duration = 0.55,
    whistleMode = false,
    volume = 1
  } = config
  const now = ctx.currentTime + delay
  //
  // Master keeps the idle humming quiet enough to sit under sfx and ambience.
  //
  const master = ctx.createGain()
  master.gain.setValueAtTime((whistleMode ? 0.05 : 0.07) * volume, now)
  master.connect(ctx.destination)
  //
  // Soft low-pass smooths digital harshness for the humming variant.
  //
  const filter = ctx.createBiquadFilter()
  filter.type = whistleMode ? 'bandpass' : 'lowpass'
  filter.frequency.setValueAtTime(whistleMode ? frequency * 1.2 : 1800, now)
  filter.Q.value = whistleMode ? 8 : 0.6
  filter.connect(master)
  //
  // LFO adds a tiny vibrato so the note feels human instead of mechanical.
  //
  const lfo = ctx.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.setValueAtTime(whistleMode ? 6 : 4.5, now)
  const lfoGain = ctx.createGain()
  lfoGain.gain.setValueAtTime(whistleMode ? 6 : 3, now)
  lfo.connect(lfoGain)
  //
  // Carrier — whistle uses a pure sine, humming uses triangle for warmth.
  //
  const osc = ctx.createOscillator()
  osc.type = whistleMode ? 'sine' : 'triangle'
  osc.frequency.setValueAtTime(frequency, now)
  lfoGain.connect(osc.frequency)
  //
  // Smooth bell-shaped envelope: gentle attack, hold, soft release.
  //
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, now)
  env.gain.linearRampToValueAtTime(1, now + 0.12)
  env.gain.linearRampToValueAtTime(0.85, now + duration * 0.7)
  env.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc.connect(env)
  env.connect(filter)
  osc.start(now)
  osc.stop(now + duration + 0.05)
  lfo.start(now)
  lfo.stop(now + duration + 0.05)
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
  if (globalMuteProceduralSounds) return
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
// Forest shallow water — replay water_steps.mp3 while wading until hero leaves water.
// Each take gets a random playback speed and volume so the chained loop never
// sounds mechanical.
//
const WATER_STEPS_LOOP_DURATION = 1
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
 * Plays a single water-steps take (no chained replay) — used when the hero
 * first falls into the forest lake.
 * @param {Object} instance - Sound instance
 * @param {number} [volume=0.42] - Playback volume 0..1
 */
export function playWaterStepsOnce(instance, volume = 0.42) {
  if (!instance) return
  const jitter = 1 + (Math.random() - 0.5) * WATER_STEPS_VOLUME_JITTER
  playWaterStepsHtml5(volume * jitter, 1)
}
/**
 * Plays one stroke of the centipede swimming (see STROKE_SPEED): no two
 * sound alike.
 * @param {Object} instance - Sound instance
 * @param {number} volume - Playback volume 0..1
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playWaterStroke(instance, volume, x) {
  const ctx = runningProceduralContext(instance)
  const take = instance?.strokeTakes.buffers[0]
  if (!ctx || !take) return
  const jitter = 1 + (Math.random() - HALF) * STROKE_VOLUME_JITTER
  const source = ctx.createBufferSource()
  source.buffer = take
  source.playbackRate.value = STROKE_SPEED + Math.random() * STROKE_SPEED_RANGE
  const level = ctx.createGain()
  level.gain.value = clampTakeVolume(volume * jitter)
  source.connect(level)
  level.connect(Side.at(instance.sides, x).out)
  freeOnEnd(source, level)
  source.start(ctx.currentTime, Math.random() * STROKE_FROM_MOST)
}
/**
 * Stops forest water-steps loop playback.
 * @param {Object} instance - Sound instance
 */
export function stopWaterStepsLoop(instance) {
  instance._waterStepsWanted = false
  try {
    instance._waterStepsHandle?.stop?.()
  } catch (error) {
    //
    // Already stopped
    //
  }
  instance._waterStepsHandle = null
  instance._waterStepsLoopActive = false
}
//
// Plain HTML5 Audio pool for water_steps.mp3 — deliberately bypasses
// Kaplay's own sound system. Kaplay resolves a named sound through its own
// asset registry and its own internal AudioContext (both independent from
// this module and from each other's load timing) and can silently no-op a
// lookup made while any unrelated background asset is still loading instead
// of throwing, so a k.play() call here could produce nothing at all with no
// error to fall back on. A bare <audio> element sidesteps all of that and,
// once unlocked by any prior user gesture on the page (see
// unlockWaterStepsAudio below), plays reliably every time.
//
const WATER_STEPS_URL = './sounds/water_steps.mp3'
const WATER_STEPS_POOL_SIZE = 2
let waterStepsPool = null
let waterStepsPoolIndex = 0
//
// Lazily builds a small rotating pool so back-to-back chained takes never
// fight over the same element's playback state.
//
function getWaterStepsPool() {
  if (waterStepsPool) return waterStepsPool
  waterStepsPool = Array.from({ length: WATER_STEPS_POOL_SIZE }, () => {
    const audio = new Audio(versioned(WATER_STEPS_URL))
    audio.preload = 'auto'
    return audio
  })
  return waterStepsPool
}
/**
 * Unlocks the water-steps HTML5 audio pool. Call once from a real user
 * gesture (keydown/pointerdown/touchstart) so the drowning sequence's first
 * chained take is never the very first play() attempt on these elements.
 */
export function unlockWaterStepsAudio() {
  getWaterStepsPool().forEach(audio => {
    const restoreVolume = audio.volume
    audio.volume = 0
    audio.play().then(() => {
      audio.pause()
      audio.currentTime = 0
      audio.volume = restoreVolume
    }).catch(() => {})
  })
}
//
// Plays one water-steps take from the pool at the given volume/speed, its
// pitch kept whatever its speed.
//
function playWaterStepsHtml5(volume, speed) {
  const pool = getWaterStepsPool()
  const audio = pool[waterStepsPoolIndex]
  waterStepsPoolIndex = (waterStepsPoolIndex + 1) % pool.length
  audio.pause()
  audio.currentTime = 0
  audio.volume = clampTakeVolume(volume)
  audio.playbackRate = speed
  audio.play().catch(() => {})
  return {
    duration: WATER_STEPS_LOOP_DURATION,
    stop() {
      audio.pause()
      audio.currentTime = 0
    }
  }
}
/**
 * Stops the trampoline lake water-steps chain.
 * @param {Object} instance - Sound instance
 */
export function stopTrampWaterStepsLoop(instance) {
  if (!instance) return
  instance._trampWaterStepsWanted = false
  instance._trampWaterStepsBusy = false
  instance._trampWaterStepsGen = (instance._trampWaterStepsGen || 0) + 1
  try {
    instance._trampWaterStepsHandle?.stop?.()
  } catch (error) {
    //
    // Already stopped
    //
  }
  instance._trampWaterStepsHandle = null
}
/**
 * Forest propeller bud's whirr, called every frame: starts the loop when
 * asked to be heard, follows the volume and the spin rate, and lets the
 * loop go a moment after the volume falls to 0.
 * @param {Object} instance - Sound instance from create()
 * @param {number} volume - 0..1 (0 while it does not spin or is out of earshot)
 * @param {number} rate - Spin rate (1 = cruise; higher whirrs faster)
 * @param {number} [x] - World X it whirrs at (none: left where it is)
 */
export function setPropellerHum(instance, volume, rate, x) {
  if (!instance) return
  const muted = globalMuteProceduralSounds || instance._forestSfxMuted
  const level = muted ? 0 : volume
  level > 0 && !instance._propellerHum && startPropellerHum(instance, x)
  const hum = instance._propellerHum
  if (!hum) return
  const now = hum.ctx.currentTime
  hum.master.gain.setTargetAtTime(level * PROP_HUM_GAIN, now, PROP_HUM_SMOOTH)
  Side.turn(instance.sides, hum.side, x)
  hum.chopLfo.frequency.setTargetAtTime(PROP_HUM_BLADE_HZ * rate, now, PROP_HUM_SMOOTH)
  hum.tone.frequency.setTargetAtTime(PROP_HUM_TONE_HZ * rate, now, PROP_HUM_SMOOTH)
  if (level > 0) {
    hum.quietSince = null
    return
  }
  hum.quietSince ??= now
  now - hum.quietSince > PROP_HUM_RELEASE && stopPropellerHum(instance)
}
/**
 * Stops the propeller bud's whirr at once (level leave / teardown).
 * @param {Object} instance - Sound instance from create()
 */
export function stopPropellerHum(instance) {
  const hum = instance?._propellerHum
  if (!hum) return
  instance._propellerHum = null
  humming.delete(instance)
  hum.sources.forEach(node => node.stop())
  hum.master.disconnect()
  hum.side.out.disconnect()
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
 * A trampoline mushroom snaps back wide after an idle squeeze: a small plop.
 * @param {Object} instance - Sound instance from create()
 * @param {number} [near=1] - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playTrampMushroomSnap(instance, near = 1, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx || near <= 0) return
  const { out } = Side.at(instance.sides, x)
  const now = ctx.currentTime
  const end = now + TRAMP_SNAP_SEC
  const tone = ctx.createOscillator()
  tone.type = 'sine'
  tone.frequency.setValueAtTime(TRAMP_SNAP_TONE_START, now)
  tone.frequency.exponentialRampToValueAtTime(TRAMP_SNAP_TONE_END, end)
  const toneEnv = createSoftEnvelope(ctx, now, TRAMP_SNAP_TONE_GAIN * near, TRAMP_SNAP_SEC)
  tone.connect(toneEnv)
  toneEnv.connect(out)
  const tick = ctx.createBufferSource()
  tick.buffer = createReadyTvNoiseBuffer(ctx, TRAMP_SNAP_TICK_SEC)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = TRAMP_SNAP_TICK_LP
  const tickEnv = createSoftEnvelope(ctx, now, TRAMP_SNAP_TICK_GAIN * near, TRAMP_SNAP_TICK_SEC)
  tick.connect(lp)
  lp.connect(tickEnv)
  tickEnv.connect(out)
  tone.start(now)
  tick.start(now)
  tone.stop(end)
  tick.stop(now + TRAMP_SNAP_TICK_SEC)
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
  if (globalMuteProceduralSounds) return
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
function startPropellerHum(instance, x) {
  const ctx = runningProceduralContext(instance)
  if (!ctx) return
  const noise = ctx.createBufferSource()
  noise.buffer = createReadyTvNoiseBuffer(ctx, PROP_HUM_NOISE_SEC)
  noise.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = PROP_HUM_BAND_HZ
  band.Q.value = PROP_HUM_BAND_Q
  const chop = ctx.createGain()
  chop.gain.value = 1 - PROP_HUM_CHOP_DEPTH
  const chopLfo = ctx.createOscillator()
  chopLfo.frequency.value = PROP_HUM_BLADE_HZ
  const chopDepth = ctx.createGain()
  chopDepth.gain.value = PROP_HUM_CHOP_DEPTH
  const tone = ctx.createOscillator()
  tone.type = 'triangle'
  tone.frequency.value = PROP_HUM_TONE_HZ
  const toneGain = ctx.createGain()
  toneGain.gain.value = PROP_HUM_TONE_GAIN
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
  instance._propellerHum = { ctx, master, side, chopLfo, tone, sources: [noise, chopLfo, tone], quietSince: null }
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
// The whisper's way out through the context: its level and its side, for
// good (an element can be let out through a context only once).
//
function createWhisperVoice(ctx) {
  const audio = getEarTreeWhisperAudio()
  const sides = Side.create(ctx, ctx.destination)
  const side = Side.own(sides)
  const level = ctx.createGain()
  level.gain.value = earTreeWhisperLevel
  ctx.createMediaElementSource(audio).connect(level)
  level.connect(side.out)
  audio.volume = 1
  return { sides, side, level }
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
// over TRAMP_SNAP_ATTACK_SEC so the start is soft.
//
function createSoftEnvelope(ctx, at, peak, duration) {
  const env = ctx.createGain()
  env.gain.setValueAtTime(FLOWER_SFX_FLOOR, at)
  env.gain.linearRampToValueAtTime(peak, at + TRAMP_SNAP_ATTACK_SEC)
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
