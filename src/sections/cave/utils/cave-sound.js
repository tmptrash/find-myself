import { CFG } from '../../../cfg.js'
import * as Hearing from '../../../utils/hearing.js'
import * as WinkSound from '../../../utils/wink-sound.js'
import * as Munch from '../../../utils/munch-sound.js'
import * as Side from '../../../utils/sound-side.js'
import * as Takes from '../../../utils/sound-takes.js'
import { versioned } from '../../../utils/asset-url.js'
import { freeOnEnd } from '../../../utils/audio-free.js'
import * as Gulp from './cave-gulp-sound.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// Procedural cave ambience on the shared AudioContext (Sound.create()):
// independent drip sources with their own rhythm, pitch and pan; a faint
// rumble; rare distant pebble falls.
// Everything that should sound far away goes through a cave reverb built
// from a procedural impulse response. Plus the hero's steps on the mossy
// earth, the lantern mushroom's spring and chime and the sparkle of his
// shattering — and a stalk-eye's stalk creaking round him (or a newt)
// like a rope pulled taut.
//
const MASTER_GAIN = CFG.audio.masterVolume
const NOISE_SECONDS = 6
const BROWN_LEAK = 0.02
const BROWN_GAIN = 3.5
//
// Cave reverb: impulse length and decay, early reflections, pre-delay, and
// how fast the highs die out along the tail (one-pole lowpass whose
// coefficient falls from start to end).
//
const REVERB_SECONDS = 2.8
const REVERB_DECAY = 2.2
const REVERB_PREDELAY = 0.018
const REVERB_EARLY = 7
const REVERB_EARLY_FROM = 0.012
const REVERB_EARLY_RANGE = 0.07
const REVERB_EARLY_GAIN = 0.6
const REVERB_DAMP_START = 0.85
const REVERB_DAMP_END = 0.06
const REVERB_RETURN = 0.7
const REVERB_SEND = 0.6
const STEREO = 2
//
// Rumble bed: very low brown noise, its level wandering slowly at random
// (a new level every RUMBLE_HOLD..+RANGE s, RUMBLE_WANDER either way),
// eased there over PARAM_SMOOTH s.
//
const RUMBLE_LOWPASS = 120
const RUMBLE_GAIN = 0.08
const RUMBLE_WANDER = 0.35
const RUMBLE_HOLD = 1.5
const RUMBLE_HOLD_RANGE = 6
const PARAM_SMOOTH = 0.08
const LAKE_Y = Layout.LAKE_SURFACE_Y
//
// Drip sources: where they fall (world X, Y — under the hall as drawn,
// see Layout.grownY), base period and pitch; the lake's plop. Each is heard
// from its side of the hero (utils/sound-side.js), as every sound here with
// a place in the cave.
//
const DRIP_SOURCES = [
  { x: 420, y: 250, period: 2.3, pitch: 1700 },
  { x: 2250, y: 700, period: 3.7, pitch: 1350 },
  { x: 1300, y: LAKE_Y, period: 4.3, pitch: 560, plop: true },
  { x: 1800, y: LAKE_Y, period: 6.2, pitch: 470, plop: true },
  { x: 900, y: Layout.grownY(1460), period: 2.9, pitch: 1500 },
  { x: 2000, y: Layout.grownY(1500), period: 5.1, pitch: 2100 },
  { x: 3400, y: 1100, period: 4.7, pitch: 1900 }
]
//
// A drop seen falling (cave-drip.js) hitting the floor: a drip's pitch.
//
const SEEN_DROP = { pitch: 1750 }
//
// How a sound fades with its distance from the hero: by the rule every
// level shares (utils/hearing.js, CFG.audio.hear: full by him, gone at its
// reach, each kind of sound its own); heard through the lake hall's floor
// — the one in the hall over it, the other under it (the corridor, the
// chamber under the tongue), where it runs — THROUGH_SOIL as loud. Not by
// height alone: the chamber is open from its floor up to the tongue, and a
// sound down there heard from the slope up to the pool came through as
// through soil.
//
const THROUGH_SOIL = 0.1
//
// The drops alone are heard all over the cave, from its one corner to the
// other: they carry DRIP_PAST_MAP times its longest way, so the farthest is
// still faintly there, and the soil lets DRIP_THROUGH_SOIL of them through.
//
const DRIP_PAST_MAP = 1.3
const DRIP_HEAR = Math.hypot(Layout.WORLD_W, Layout.WORLD_H) * DRIP_PAST_MAP
const DRIP_THROUGH_SOIL = 0.5
//
// A fish's splash: a lake drop (plop) from the middle, FISH_SPLASH_GAIN
// times a drip's loudness.
//
const FISH_SPLASH = { pitch: 420, plop: true }
const FISH_SPLASH_GAIN = 2.2
//
// The lurker's head bursting out of the water or dragging the hero under
// it: a slosh — noise through a band swept up from SLOSH_F0 to SLOSH_F1
// over SLOSH_RISE s and down to SLOSH_F2 by SLOSH_TIME, swelling in over
// SLOSH_ATTACK — and SLOSH_GULPS low gurgling bubbles (SLOSH_GULP_PITCH..
// twice it, rising by SLOSH_GULP_GLIDE) from SLOSH_GULP_FROM s on, within
// SLOSH_GULP_SPREAD s; loud SLOSH_GAIN near the hero.
//
const SLOSH_F0 = 260
const SLOSH_F1 = 1100
const SLOSH_F2 = 320
const SLOSH_RISE = 0.12
const SLOSH_TIME = 0.6
const SLOSH_ATTACK = 0.03
const SLOSH_Q = 1.4
const SLOSH_GAIN = 0.5
const SLOSH_GULPS = 4
const SLOSH_GULP_PITCH = 180
const SLOSH_GULP_GLIDE = 2.4
const SLOSH_GULP_TAU = 0.035
const SLOSH_GULP_FROM = 0.08
const SLOSH_GULP_SPREAD = 0.35
const SLOSH_GULP_GAIN = 0.8
//
// A gulp of the lurker's (cave-gulp-sound.js): how loud, and how far off its
// own pitch it may be, either way.
//
const GULP = { gain: 0.24, vary: 0.08 }
const DRIP_PERIOD_JITTER = 0.55
const DRIP_PERIOD_SCALE = 2.5
const DRIP_VOLUME = 0.085
const PITCH_JITTER = 0.5
//
// One drop (a real drop rings through the air bubble it traps: a sine
// gliding up in pitch, dying in tens of milliseconds) — after a tiny noise
// click of the impact. Drops on stone ring short and high, sometimes only
// tick; drops into the lake trap a bigger bubble (lower, longer, a soft
// thud). A share of drops throws off tiny droplets that plink after them.
//
const DROP_ATTACK = 0.0015
const PLINK_TAU_MIN = 0.009
const PLINK_TAU_RANGE = 0.012
const PLINK_GLIDE = 2.2
const PLINK_BUBBLE_CHANCE = 0.75
const PLOP_TAU_MIN = 0.022
const PLOP_TAU_RANGE = 0.02
const PLOP_GLIDE = 1.8
const TAU_TAIL = 7
const GLIDE_TAUS = 4
const CLICK_TIME = 0.004
const CLICK_HP = 3000
const CLICK_GAIN = 0.35
const THUD_TIME = 0.014
const THUD_LP = 900
const THUD_GAIN = 0.5
const SPLASH_CHANCE = 0.35
const SPLASH_MAX = 2
const SPLASH_DELAY_MIN = 0.04
const SPLASH_DELAY_RANGE = 0.08
const SPLASH_PITCH_MIN = 1.4
const SPLASH_PITCH_RANGE = 0.6
const SPLASH_GAIN_MIN = 0.25
const SPLASH_GAIN_RANGE = 0.15
//
// Distant pebble falls.
//
const PEBBLE_EVERY_MIN = 16
const PEBBLE_EVERY_RANGE = 22
const PEBBLE_COUNT_MIN = 4
const PEBBLE_COUNT_RANGE = 6
const PEBBLE_GAP = 0.09
const PEBBLE_BANDPASS = 1700
const PEBBLE_GAIN = 0.05
const PEBBLE_DECAY = 0.05
const PEBBLE_FADE = 0.8
//
// Attack of a soft muffled pat of filtered noise (the rock footfall) —
// at most PAT_ATTACK_SHARE of the pat: a pat shorter than the attack had
// its fade scheduled before its swell, sat silent from 0 and then jumped
// to full till its noise cut off (a click: a grasshopper's landing tick).
//
const PAT_ATTACK = 0.02
const PAT_ATTACK_SHARE = 0.6
//
// Steps on cave rock: a soft padded footfall, no ringing tone and no
// reverb (those made it sound like a drum) — a muffled low thump of noise
// with a gentle attack and two faint grains of grit crunching under the
// foot, the second a moment later — kept soft: a low, quiet pad, the grit
// barely there. A landing is the same footfall, only a little louder and
// longer.
//
const STONE_THUD_LP = 170
const STONE_THUD_GAIN = 0.36
const STONE_STEP_TIME = 0.075
const STONE_GRIT_BAND = 1200
const STONE_GRIT_Q = 0.8
const STONE_GRIT_SHARE = 0.04
const STONE_GRIT2_SHARE = 0.025
const STONE_GRIT2_DELAY_MIN = 0.01
const STONE_GRIT2_DELAY_RANGE = 0.015
const STONE_GRIT_TIME = 0.6         // Grit length, share of the step's
const STONE_JITTER = 0.2
const STONE_LAND_GAIN = 1.25
const STONE_LAND_TIME = 1.2
//
// A newt's foot coming down on the soil: a quiet dry rustle — a short
// swell of band-passed noise (RUSTLE_BAND Hz) over a faint soft pad
// (RUSTLE_PAD_LP), and RUSTLE_GRAINS tinier grains of grit within
// RUSTLE_GRAIN_SPREAD s; each a little different (RUSTLE_JITTER of its
// pitch, RUSTLE_LOUD_VARY of its loudness).
//
const RUSTLE_GAIN = 0.07
const RUSTLE_BAND = 3200
const RUSTLE_Q = 0.9
const RUSTLE_TIME = 0.06
const RUSTLE_PAD_LP = 320
const RUSTLE_PAD_TIME = 0.045
const RUSTLE_PAD_SHARE = 0.5
const RUSTLE_GRAINS = 2
const RUSTLE_GRAIN_BAND = 5200
const RUSTLE_GRAIN_TIME = 0.022
const RUSTLE_GRAIN_SPREAD = 0.035
const RUSTLE_GRAIN_SHARE = 0.45
const RUSTLE_JITTER = 0.25
const RUSTLE_LOUD_VARY = 0.3
//
// The rustles' voices are made once and kept: a rustle a step of every
// newt and runner near the hero comes to tens a second, and made of fresh
// nodes each (a source, a filter and a gain a layer) they piled up faster
// than the browser collected them — gigabytes of them between two of its
// collections. RUSTLE_VOICES voices are taken in turn, each a looping
// noise through its filter into its own silent gain for the swell, for
// the pad and for every grain; a rustle only writes those gains' swells
// and their filters' pitch. One fainter than RUSTLE_FLOOR of a rustle
// right by the hero is not played at all.
//
const RUSTLE_VOICES = 6
const RUSTLE_FLOOR = 0.03
//
// A newt's foot is a soft padded pat: a low muffled thud (under
// NEWT_STEP_LP Hz, NEWT_STEP_THUD_TIME s) with a faint dull rustle over
// it (NEWT_STEP_BAND Hz, NEWT_STEP_RUSTLE_SHARE as loud) and hardly any
// grit (NEWT_STEP_GRAIN_BAND, NEWT_STEP_GRAIN_SHARE of a rustle's) — no
// click to it; NEWT_STEP_GAIN loud for a newt going NEWT_STEP_FAST px/s
// or faster, a slow step NEWT_STEP_SOFT of that.
//
const NEWT_STEP_GAIN = 0.065
const NEWT_STEP_SOFT = 0.45
const NEWT_STEP_FAST = 280
const NEWT_STEP_LP = 150
const NEWT_STEP_THUD_TIME = 0.09
const NEWT_STEP_BAND = 900
const NEWT_STEP_RUSTLE_SHARE = 0.2
const NEWT_STEP_GRAIN_BAND = 1800
const NEWT_STEP_GRAIN_SHARE = 0.35
//
// A thorn shooter withering (cave-thorn-shooter.js): a dry papery sigh — a
// band of noise sinking from WITHER_SIGH_FROM to WITHER_SIGH_TO Hz (Q
// WITHER_SIGH_Q, in over WITHER_SIGH_ATTACK s, gone by WITHER_TIME s,
// WITHER_SIGH_SHARE as loud) — WITHER_CRACKS dry crackles within
// WITHER_TIME s (WITHER_CRACK_BAND … +RANGE Hz, WITHER_CRACK_TIME s each)
// and a low groan of its neck sagging (WITHER_GROAN_FROM … _TO Hz,
// WITHER_GROAN_SHARE as loud); WITHER_GAIN loud by the hero.
//
const WITHER_GAIN = 0.22
//
// A newt's hiss (playHiss: at another newt it faces off, and at the hero as
// its mouth opens to bite him — one voice for both), HISS.gain loud right
// by the hero, HISS.echo of it into the cave's echo, from where the newt
// is. Each hiss is its own (every pick below a range, never alike),
// HISS.time s long: a dry click of the throat opening (HISS.click: its
// band Hz and length s, HISS.click.share as loud); the sibilant itself —
// noise through a high-pass (HISS.high Hz) and a band that is flung up
// from `from` to `peak` Hz over HISS.rise s and sags to `to` over the
// rest (Q `q`) — swelling in over HISS.attack s and dying away slowly; a
// breath under it (HISS.breath: a band of `f` Hz, `share` as loud) and a
// rasping growl (HISS.growl: a saw of `f` Hz sinking `sink` of itself,
// lowpassed at `lp` Hz, `share` as loud). The two upper layers are ragged:
// their level is redrawn every HISS.rag.step s, to 1 - HISS.rag.depth of
// itself at the most, the growl's every HISS.growl.step s as deep as
// HISS.growl.depth — a throat's breath is never even.
//
const HISS = {
  gain: 0.14,
  echo: 0.4,
  time: [0.85, 1.2],
  attack: 0.03,
  hold: 0.7,
  holdAt: 0.5,
  rise: 0.14,
  high: 1700,
  band: { from: [2300, 2900], peak: [4700, 5700], to: [3200, 3900], q: 1.1 },
  click: { band: 3200, q: 2.2, time: 0.014, share: 0.7 },
  breath: { f: 1100, q: 0.9, share: 0.5, attack: 0.05 },
  growl: { f: [78, 118], sink: 0.12, lp: 520, share: 0.26, attack: 0.06, step: 0.035, depth: 0.7 },
  rag: { step: 0.022, depth: 0.5 }
}
const WITHER_TIME = 1.6
const WITHER_SIGH_FROM = 2600
const WITHER_SIGH_TO = 650
const WITHER_SIGH_Q = 1.2
const WITHER_SIGH_ATTACK = 0.25
const WITHER_SIGH_SHARE = 0.45
const WITHER_CRACKS = 14
const WITHER_CRACK_BAND = 2000
const WITHER_CRACK_RANGE = 2800
const WITHER_CRACK_TIME = 0.02
const WITHER_GROAN_FROM = 150
const WITHER_GROAN_TO = 70
const WITHER_GROAN_ATTACK = 0.3
const WITHER_GROAN_SHARE = 0.35
//
// The slug landing on a stalk-eye's head: a wet splat — a soft low thud
// (under SPLAT_LP Hz, SPLAT_THUD_TIME s), a wet smack of noise falling from
// SPLAT_WET_FROM to SPLAT_WET_TO Hz (Q SPLAT_WET_Q, SPLAT_WET_TIME s,
// SPLAT_WET_SHARE as loud), a body tone sinking SPLAT_BODY_FROM … _TO Hz
// (SPLAT_BODY_TIME s, SPLAT_BODY_SHARE as loud) and SPLAT_DROPS tiny wet
// ticks (SPLAT_DROP_BAND … 1.5 times it Hz) from SPLAT_DROP_FROM s within
// SPLAT_DROP_SPREAD s; SPLAT_GAIN loud by the hero.
//
const SPLAT_GAIN = 0.5
const SPLAT_LP = 380
const SPLAT_THUD_TIME = 0.14
const SPLAT_WET_FROM = 2200
const SPLAT_WET_TO = 420
const SPLAT_WET_Q = 1.6
const SPLAT_WET_ATTACK = 0.004
const SPLAT_WET_TIME = 0.18
const SPLAT_WET_SHARE = 0.7
const SPLAT_BODY_FROM = 210
const SPLAT_BODY_TO = 85
const SPLAT_BODY_ATTACK = 0.006
const SPLAT_BODY_TIME = 0.16
const SPLAT_BODY_SHARE = 0.6
const SPLAT_DROPS = 4
const SPLAT_DROP_FROM = 0.03
const SPLAT_DROP_SPREAD = 0.14
const SPLAT_DROP_BAND = 1500
const SPLAT_DROP_TIME = 0.03
const SPLAT_DROP_SHARE = 0.3
//
// A blinded stalk-eye tossing its head to shake the slug off (each
// lurch, as hard as it is): a thin whistle of the air past its head —
// noise in a narrow band (Q THRASH_WHISTLE_Q) rising from THRASH_FROM to
// THRASH_TO Hz, in over THRASH_ATTACK s, gone by THRASH_TIME s — and the
// slug squeaking on it: THRASH_SQUEAKS short squeaks (the first at once,
// the rest within THRASH_SQUEAK_SPREAD s), each a tone leaping from
// THRASH_SQUEAK_FROM to THRASH_SQUEAK_PEAK Hz (each SQUEAK_VARY of that
// off) in THRASH_SQUEAK_UP s and falling back to THRASH_SQUEAK_TO of the
// peak by THRASH_SQUEAK_TIME s, trilling SQUEAK_TRILL of its pitch at
// SQUEAK_TRILL_HZ, THRASH_SQUEAK_SHARE as loud; THRASH_GAIN loud by the
// hero.
//
const THRASH_GAIN = 0.22
const THRASH_FROM = 1300
const THRASH_TO = 3600
const THRASH_WHISTLE_Q = 14
const THRASH_ATTACK = 0.05
const THRASH_TIME = 0.3
const THRASH_SQUEAKS = 2
const THRASH_SQUEAK_SPREAD = 0.2
const THRASH_SQUEAK_FROM = 1700
const THRASH_SQUEAK_PEAK = 3400
const THRASH_SQUEAK_TO = 0.7
const THRASH_SQUEAK_UP = 0.035
const THRASH_SQUEAK_TIME = 0.12
const THRASH_SQUEAK_SHARE = 0.35
const SQUEAK_VARY = 0.15
const SQUEAK_TRILL = 0.03
const SQUEAK_TRILL_HZ = 38
//
// The grasshoppers' wings flapping: WING_VOICES voices, each a deep dry
// rattle — nothing like a fly's thin even buzz: a sawtooth low, about
// WING_HZ (the voices WING_SPREAD of it apart), wobbling WING_WOBBLE of
// its pitch at WING_WOBBLE_HZ … half again, through a low band about
// WING_BAND Hz (Q WING_Q), chopped hard by its wingbeats (WING_FLUTTER
// of its loudness at WING_FLUTTER_HZ … half again: a clatter, each beat
// heard), with a loud papery rasp in it (noise about WING_RASP_BAND Hz,
// Q WING_RASP_Q, WING_RASP of the rattle's loudness, beating with it) —
// WING_GAIN loud with a grasshopper flying right by the hero. The level
// gives each voice a grasshopper flapping near him (setWings).
//
export const WING_VOICES = 3
const WING_HZ = 68
const WING_SPREAD = 0.25
const WING_WOBBLE = 0.03
const WING_WOBBLE_HZ = 1.5
const WING_BAND = 420
const WING_Q = 1.2
const WING_FLUTTER = 0.85
const WING_FLUTTER_HZ = 24
const WING_RASP = 0.6
const WING_RASP_BAND = 1700
const WING_RASP_Q = 1.4
const WING_GAIN = 0.07
//
// Someone touching a stalk-eye (playEyeTouch): a light soft tap on something
// damp and springy — low noise under `lp` Hz, a dull tone gliding `from` → `to`
// Hz in it (`toneShare` as loud) and a faint smack of its wet skin a moment
// later (`wet`). A dry flower (playDryTouch): a thin rustle about `band` Hz
// and a few tiny crackles in it. No two alike (`jitter` of the pitch, `vary`
// of the loudness).
//
const EYE_TOUCH = { gain: 0.075, lp: 620, time: 0.1, from: 210, to: 125, toneTime: 0.09, toneShare: 0.7, attack: 0.008, jitter: 0.3, vary: 0.25, wet: { after: 0.05, band: 1500, q: 2.4, time: 0.035, share: 0.22 } }
const DRY_TOUCH = { gain: 0.05, band: 3100, q: 0.9, time: 0.13, jitter: 0.35, vary: 0.3, cracks: 3, crackBand: 2400, crackRange: 2200, crackTime: 0.012, crackShare: 0.5 }
//
// A grasshopper springing off: a light, soft push-off — a little puff of
// low noise (HOP_LP Hz, HOP_TIME s) with a faint soft tap in it (a sine
// gliding HOP_TAP_FROM → HOP_TAP_TO Hz over HOP_TAP_TIME s, HOP_TAP_SHARE
// as loud), each a little different (HOP_JITTER of its pitch,
// HOP_LOUD_VARY of its loudness): HOP_GAIN loud by the hero.
//
const HOP_GAIN = 0.06
const HOP_LP = 900
const HOP_TIME = 0.07
const HOP_TAP_FROM = 260
const HOP_TAP_TO = 140
const HOP_TAP_TIME = 0.06
const HOP_TAP_ATTACK = 0.006
const HOP_TAP_SHARE = 0.6
const HOP_JITTER = 0.2
const HOP_LOUD_VARY = 0.3
//
// A grasshopper coming down on the soil: a soft dull tap — a short thud of
// low noise (LAND_LP Hz, LAND_TIME s) with the dry tick of its feet
// striking in it (LAND_TICK_BAND Hz, Q LAND_TICK_Q, LAND_TICK_TIME s,
// LAND_TICK_SHARE as loud) and a grain of soil kicked up just after
// (within LAND_GRAIN_SPREAD s, LAND_GRAIN_BAND Hz, LAND_GRAIN_SHARE as
// loud), each a little different (HOP_JITTER, HOP_LOUD_VARY): LAND_GAIN
// loud by the hero for a full-speed landing.
//
const LAND_GAIN = 0.07
const LAND_LP = 520
const LAND_TIME = 0.05
const LAND_TICK_BAND = 2400
const LAND_TICK_Q = 1.6
const LAND_TICK_TIME = 0.018
const LAND_TICK_SHARE = 0.55
const LAND_GRAIN_BAND = 4200
const LAND_GRAIN_SPREAD = 0.03
const LAND_GRAIN_TIME = 0.016
const LAND_GRAIN_SHARE = 0.35
//
// The flies' buzz: BUZZ_VOICES voices, each a sawtooth about BUZZ_HZ
// wobbling BUZZ_WOBBLE of its pitch at BUZZ_WOBBLE_HZ … half again, through
// a band about BUZZ_BAND Hz (Q BUZZ_Q), fluttering BUZZ_FLUTTER of its
// loudness at BUZZ_FLUTTER_HZ — very light: BUZZ_GAIN loud with a fly
// right by the hero. The level gives each voice a fly in the air near him
// (setBuzz), and the voice takes that fly's own tone (its `tone`, 0 … 1
// each: its pitch up to BUZZ_SPREAD of BUZZ_HZ apart from another's, its
// band BUZZ_BAND_SPREAD of BUZZ_BAND, its flutter BUZZ_FLAP_SPREAD of
// BUZZ_FLUTTER_HZ), going over to it in TONE_GLIDE s: no two flies buzz
// alike. The more of them about, the more of them sound at once.
//
export const BUZZ_VOICES = 6
const BUZZ_HZ = 210
const BUZZ_SPREAD = 0.5
const BUZZ_WOBBLE = 0.04
const BUZZ_WOBBLE_HZ = 3.5
const BUZZ_BAND = 900
const BUZZ_BAND_SPREAD = 0.7
const BUZZ_Q = 0.8
const BUZZ_FLUTTER = 0.35
const BUZZ_FLUTTER_HZ = 11
const BUZZ_FLAP_SPREAD = 0.6
const BUZZ_GAIN = 0.035
const TONE_GLIDE = 0.02
//
// The lurker's jaws snapping shut on a runner: a crisp crack of noise
// (SNAP_BAND, Q SNAP_Q, SNAP_TIME s) over a short wet thump (SNAP_THUD_LP,
// SNAP_THUD_TIME s), SNAP_GAIN loud by the hero, faded with distance —
// and the shell giving way in them: SNAP_CRACKLES small dry ticks within
// SNAP_CRACKLE_SPREAD s (see TICK_ATTACK), about SNAP_CRACKLE_BAND …
// SNAP_CRACKLE_RANGE more Hz, SNAP_CRACKLE_TIME s each, SNAP_CRACKLE_SHARE
// as loud at most.
//
const SNAP_BAND = 2600
const SNAP_Q = 1.4
const SNAP_TIME = 0.05
const SNAP_THUD_LP = 320
const SNAP_THUD_TIME = 0.09
const SNAP_GAIN = 0.4
const SNAP_THUD_SHARE = 0.8
const SNAP_CRACKLES = 4
const SNAP_CRACKLE_SPREAD = 0.08
const SNAP_CRACKLE_BAND = 1900
const SNAP_CRACKLE_RANGE = 1500
const SNAP_CRACKLE_TIME = 0.022
const SNAP_CRACKLE_SHARE = 0.5
//
// Its jaws snapping at a fish under the water, heard through it: no crack
// and no crackle (the water takes the highs), only a dull knock of low
// noise (under SNAP_UNDER_LP Hz, SNAP_UNDER_TIME s) with a soft click in
// it (under SNAP_UNDER_CLICK_LP Hz, SNAP_UNDER_CLICK_TIME s,
// SNAP_UNDER_CLICK_SHARE as loud), SNAP_UNDER_GAIN loud by the hero.
//
const SNAP_UNDER_LP = 240
const SNAP_UNDER_TIME = 0.14
const SNAP_UNDER_CLICK_LP = 650
const SNAP_UNDER_CLICK_TIME = 0.035
const SNAP_UNDER_CLICK_SHARE = 0.35
const SNAP_UNDER_GAIN = 0.12
//
// The thorn shooter's shot (cave-thorn-shooter.js): a dry pop of its beak
// (THORN_POP_BAND, Q THORN_POP_Q, THORN_POP_TIME s) and the thorn's hiss
// through the air, a band of noise falling from THORN_HISS_FROM to
// THORN_HISS_TO Hz (Q THORN_HISS_Q, in over THORN_HISS_ATTACK s, gone in
// THORN_HISS_TIME s, THORN_HISS_SHARE as loud), THORN_GAIN loud by the
// hero, faded with distance; the thorn going in (into soil or a body): a
// short dull tick (THORN_HIT_LP, THORN_HIT_TIME s, THORN_HIT_GAIN).
//
const THORN_POP_BAND = 1700
const THORN_POP_Q = 2.2
const THORN_POP_TIME = 0.04
const THORN_HISS_FROM = 5200
const THORN_HISS_TO = 1400
const THORN_HISS_Q = 3
const THORN_HISS_ATTACK = 0.01
const THORN_HISS_TIME = 0.22
const THORN_HISS_SHARE = 0.6
const THORN_GAIN = 0.32
const THORN_HIT_LP = 900
const THORN_HIT_TIME = 0.05
const THORN_HIT_GAIN = 0.3
//
// A tick — one small dry crack of a shell: a narrow band of noise (Q
// TICK_Q) swelling in over TICK_ATTACK s (no click) and gone at once; a
// crackle is a few of them at uneven moments, each TICK_FADE … 1 as loud,
// at random.
//
const TICK_ATTACK = 0.002
const TICK_Q = 2.2
const TICK_FADE = 0.35
//
// A hand of the climber laid on the soil: a soft, fleshy press — a low
// padded tone sinking from GRIP_PAD_FROM to GRIP_PAD_TO Hz over
// GRIP_PAD_TIME s, swelling in over GRIP_PAD_ATTACK s (no knock at its
// start), under a hush of muffled noise (under GRIP_HUSH_LP Hz,
// GRIP_HUSH_TIME s, GRIP_HUSH_SHARE as loud), and GRIP_CRUMBS tiny crumbs
// of soil trickling within GRIP_CRUMB_SPREAD s (low-passed under
// GRIP_CRUMB_LP Hz, GRIP_CRUMB_TIME s each, GRIP_CRUMB_SHARE as loud) —
// its pitch varied by GRIP_JITTER, GRIP_GAIN loud right by the hero.
//
const GRIP_GAIN = 0.26
const GRIP_JITTER = 0.25
const GRIP_PAD_FROM = 92
const GRIP_PAD_TO = 52
const GRIP_PAD_TIME = 0.14
const GRIP_PAD_ATTACK = 0.018
const GRIP_HUSH_LP = 260
const GRIP_HUSH_TIME = 0.1
const GRIP_HUSH_SHARE = 0.45
const GRIP_CRUMBS = 3
const GRIP_CRUMB_SPREAD = 0.08
const GRIP_CRUMB_LP = 700
const GRIP_CRUMB_TIME = 0.03
const GRIP_CRUMB_SHARE = 0.18
//
// The climber eating a woodlouse: the recorded wet swamp sound
// (SWAMP_FILE, read once per cave sound bus), SWAMP_GAIN loud right by
// the hero — never twice the same: the bite is the whole of it, played
// slower (SWAMP_BITE.rate: a deeper, fuller squelch) and a little
// muffled (lowpass at SWAMP_BITE.lp Hz); a chew only a slice of it from
// anywhere along it (SWAMP_CHEW.long s of the recording, faded in over
// SWAMP_CHEW.attack s and out over SWAMP_CHEW.release s), at its own
// pitch (rate), muffled by the shut mouth (lp) and as loud as it happens
// to be (gain) — and now and then (SWAMP_SMACK.chance) a short wet smack
// of the jaws a moment after it (`after` s), a slice `long` s of the
// recording played higher (rate) and softer (gain). Ranges are [from, to].
// A slice starts only where the recording is loud (read once it is
// decoded: every SWAMP_LOUD.window s whose loudness is SWAMP_LOUD.share of
// its loudest or more, SWAMP_LOUD.lead s before it so its onset is in) —
// never in the silence after its squelch.
//
const SWAMP_FILE = './sounds/swamp1.mp3'
const SWAMP_GAIN = 0.8
const SWAMP_BITE = { rate: [0.82, 0.95], lp: [2600, 3600] }
const SWAMP_CHEW = { long: [0.16, 0.32], rate: [0.9, 1.25], lp: [900, 1800], gain: [0.75, 1], attack: 0.015, release: 0.06 }
const SWAMP_LOUD = { window: 0.01, share: 0.35, lead: 0.02 }
const SWAMP_SMACK = { chance: 0.4, after: [0.07, 0.12], long: [0.06, 0.1], rate: [1.3, 1.6], lp: [1600, 2600], gain: [0.35, 0.55] }
//
// The climber's bite into flesh: its jaws' dull clamp (brown noise under
// BITE_THUD_LP Hz, BITE_THUD_TIME s), the wet tear of the meat (a band of
// noise sliding down from BITE_TEAR_F0 to BITE_TEAR_F1 Hz, BITE_TEAR_Q
// narrow, swelling in over BITE_TEAR_ATTACK s and gone by BITE_TEAR_TIME
// s, BITE_TEAR_SHARE as loud) and BITE_RIPS fibres giving way one by one
// within BITE_RIP_SPREAD s (tiny dull ticks under BITE_RIP_LP … twice
// that Hz, BITE_RIP_TIME s each, BITE_RIP_SHARE as loud).
//
const BITE_GAIN = 0.5
const BITE_THUD_LP = 240
const BITE_THUD_TIME = 0.1
const BITE_TEAR_F0 = 1500
const BITE_TEAR_F1 = 420
const BITE_TEAR_Q = 1.6
const BITE_TEAR_ATTACK = 0.012
const BITE_TEAR_TIME = 0.2
const BITE_TEAR_SHARE = 0.9
const BITE_RIPS = 5
const BITE_RIP_SPREAD = 0.13
const BITE_RIP_LP = 700
const BITE_RIP_TIME = 0.018
const BITE_RIP_SHARE = 0.7
//
// The climber's jaws in a newt: meat bitten and torn, nothing that cracks
// and nothing that bubbles. A bite (FLESH_BITE s, the jaws' whole bite):
// the jaws' dull clamp (brown noise under CLAMP.lp Hz, CLAMP.time s), the
// flesh pressed and dragged (white noise in a broad band — Q PRESS.q —
// sliding from PRESS.from to PRESS.to Hz over PRESS.time s, swelling in
// over PRESS.attack s), its fibres ripping (FIBRES.count clicks of noise
// in a band of FIBRES.lp … twice that Hz, FIBRES.time s each, coming
// faster and faster from FIBRES.from s on, over FIBRES.spread s:
// FIBRES.pace bunches them toward the end) and the piece coming off at
// the end (a short sharp tear, high-passed over SNAP.hp Hz, SNAP.time s,
// with a soft thump of the body under SNAP.lp Hz). A chew: meat mashed
// between the jaws (noise under MASH.lp Hz, MASH.time s), MASH.fibres
// sinews giving within MASH.spread s and a wet smack (MASH.smack s in,
// under MASH.smackLp Hz). Each part `share` as loud of FLESH_GAIN, right
// by the hero.
//
const FLESH_GAIN = 0.55
const FLESH_BITE = 0.42
const CLAMP = { lp: 220, q: 0.7, time: 0.09, share: 1 }
const PRESS = { from: 1800, to: 800, q: 0.7, attack: 0.05, time: 0.32, share: 0.35 }
const FIBRES = { count: 14, lp: 1500, time: 0.013, from: 0.1, spread: 0.3, pace: 0.6, share: 0.9 }
const SNAP = { hp: 900, time: 0.035, lp: 500, thud: 0.06, share: 0.55 }
const MASH = { lp: 600, q: 0.8, time: 0.13, fibres: 3, spread: 0.1, fibreLp: 1200, fibreTime: 0.006, fibreShare: 0.25, smack: 0.05, smackLp: 900, smackTime: 0.03, smackShare: 0.3, share: 0.8 }
//
// The climber's jaws on a runner — a crunch that is held back: soft and
// low underneath, lightly crisp on top, never a hard brittle break. The
// body squashed (brown noise under CRUNCH_SQUASH_LP Hz, swelling in with
// no click, as long as the jaws take and never under CRUNCH_SQUASH_MIN s,
// CRUNCH_SQUASH_SHARE as loud) and its shell crackling in the mouth:
// CRUNCH_CRACKS small dry ticks (never fewer than CRUNCH_MIN_CRACKS: a
// chew) at uneven moments within the bite's time, about CRUNCH_BAND …
// CRUNCH_BAND_RANGE more Hz, CRUNCH_TIME s each, CRUNCH_TICK_SHARE as
// loud at most. No two crunches are alike — a row of chews is not one
// sound repeated: each has its own shade, its pitch (the squash's and the
// ticks' alike) off by up to CRUNCH_TINT either way, its loudness by
// CRUNCH_LOUD_VARY, the count of its ticks by CRUNCH_COUNT_VARY, their
// length by CRUNCH_TIME_VARY.
//
const CRUNCH_GAIN = 0.3
const CRUNCH_SQUASH_LP = 480
const CRUNCH_SQUASH_MIN = 0.1
const CRUNCH_SQUASH_SHARE = 0.9
const CRUNCH_CRACKS = 7
const CRUNCH_MIN_CRACKS = 1
const CRUNCH_TINT = 0.38
const CRUNCH_LOUD_VARY = 0.3
const CRUNCH_COUNT_VARY = 0.6
const CRUNCH_TIME_VARY = 0.5
const CRUNCH_BAND = 1500
const CRUNCH_BAND_RANGE = 1200
const CRUNCH_TIME = 0.024
const CRUNCH_TICK_SHARE = 0.6
//
// A newt's munch (playMunch): meat chewed with water in the mouth
// (munch-sound.js: MUNCH.pitch as high as it is made, off that by up to
// MUNCH.vary either way, MUNCH.gain loud right by the hero), and over it the
// recorded squelch (SWAMP_FILE) — a slice of it as the jaws press
// (MUNCH_PRESS), a short one as they part (MUNCH_PART, `after` s on), each
// cut, slowed and muffled as the climber's chews are (SWAMP_CHEW).
//
const MUNCH = { gain: 0.24, pitch: 0.94, vary: 0.1 }
const MUNCH_PRESS = { long: [0.06, 0.09], rate: [0.78, 1], lp: [2200, 3200], gain: [0.5, 0.65] }
const MUNCH_PART = { after: [0.075, 0.1], long: [0.04, 0.06], rate: [1.1, 1.4], lp: [2800, 4200], gain: [0.3, 0.45] }
//
// A woodlouse chewing at a root (playGnaw): a short dry rasp — white
// noise through a band round GNAW_BAND Hz (GNAW_Q), GNAW_TIME s, its
// pitch off by up to GNAW_TINT, its length by GNAW_TIME_VARY, its
// loudness by GNAW_LOUD_VARY — and GNAW_TICKS..+RANGE tiny scrapes
// within it (GNAW_TICK_BAND … +GNAW_TICK_RANGE Hz, GNAW_TICK_TIME s
// each, GNAW_TICK_SHARE as loud).
//
const GNAW_GAIN = 0.16
const GNAW_BAND = 2600
const GNAW_Q = 2.2
const GNAW_TIME = 0.09
const GNAW_TINT = 0.25
const GNAW_TIME_VARY = 0.4
const GNAW_LOUD_VARY = 0.35
const GNAW_TICKS = 2
const GNAW_TICKS_RANGE = 3
const GNAW_TICK_BAND = 3200
const GNAW_TICK_RANGE = 1800
const GNAW_TICK_TIME = 0.012
const GNAW_TICK_SHARE = 0.7
//
// A bubble popping on the lake's surface: a tiny wet "plip" — a sine
// sliding up BUBBLE_RISE times over BUBBLE_TIME s from BUBBLE_FREQ (for a
// bubble BUBBLE_REF_R px round; a smaller one higher, a bigger one lower,
// kept within BUBBLE_FREQ_MIN..MAX), BUBBLE_GAIN loud by the hero.
//
const BUBBLE_FREQ = 900
const BUBBLE_REF_R = 2
const BUBBLE_FREQ_MIN = 500
const BUBBLE_FREQ_MAX = 1800
const BUBBLE_RISE = 1.8
const BUBBLE_TIME = 0.05
const BUBBLE_GAIN = 0.05
//
// Lantern mushroom: a soft spring (no ringing chime over it).
//
const SPRING_FROM = 170
const SPRING_TO = 420
const SPRING_TIME = 0.22
const SPRING_GAIN = 0.16
//
// Hero bursting into fireflies — soft: a few low mellow chirps, each
// swelling in over SPARK_ATTACK s (no click) and fading slowly: chirp
// count, time spread, pitch and decay.
//
const SPARK_CHIRPS = 5
const SPARK_SPREAD = 0.22
const SPARK_FREQ_MIN = 660
const SPARK_FREQ_RANGE = 420
const SPARK_DROP = 0.6
const SPARK_ATTACK = 0.018
const SPARK_DECAY = 0.22
const SPARK_GAIN = 0.034
//
// How much of the sounds goes on into the cave's echo.
//
const ECHO_GAIN = 0.5
//
// A stalk-eye winding round the hero or a newt and holding it: its stalk
// creaks as a rope pulled tighter and tighter — one creak all the while it
// holds it, never broken up. Its fibres catch and slip (stick-slip), the
// clicks coming faster and faster (ROPE.rate[0] → ROPE.rate[1] a second,
// each gap off by up to ROPE.jitter), each a spike dying away over
// ROPE.click s, as loud as ROPE.from → 1 (rising as the ROPE.swell power
// of the time gone, each click off by up to ROPE.loudVary), swelling in
// over ROPE.attack s and gone over its last ROPE.release s; it rings in
// the rope's and the stalk's own tones (ROPE.bands: `f` Hz, Q `q`,
// `share` as loud), gliding up ROPE.tighten more over the time. ROPE.gain
// loud right by the hero, ROPE.echo of it into the cave's echo.
//
const ROPE = {
  gain: 0.9,
  echo: 0.45,
  rate: [16, 46],
  jitter: 0.3,
  click: 0.002,
  loudVary: 0.15,
  from: 0.5,
  swell: 1,
  attack: 0.25,
  release: 0.3,
  tighten: 0.25,
  bands: [{ f: 300, q: 5, share: 1 }, { f: 760, q: 6, share: 0.5 }, { f: 1800, q: 4, share: 0.1 }]
}
const CLICK_FLOOR = 0.001
const SILENT = 0.0001
const HALF = 0.5
const hallFloor = { platform: null, undersides: new Map() }

/**
 * Creates the cave sound bus on the shared AudioContext.
 * @param {Object} sfx - Sound instance from Sound.create()
 * @param {number} [volume=1] - Starting loudness of the whole bus, 0..1
 * @returns {Object} Cave sound instance
 */
export function create(sfx, volume = 1) {
  const ctx = sfx.audioContext
  const out = ctx.createGain()
  out.gain.value = MASTER_GAIN * volume
  out.connect(ctx.destination)
  const reverb = ctx.createConvolver()
  reverb.buffer = reverbImpulse(ctx)
  const ret = ctx.createGain()
  ret.gain.value = REVERB_RETURN
  const send = ctx.createGain()
  send.gain.value = REVERB_SEND
  send.connect(reverb)
  reverb.connect(ret)
  ret.connect(out)
  return {
    ctx,
    out,
    send,
    sides: Side.create(ctx, out, send),
    loops: [],
    rumble: null,
    drips: DRIP_SOURCES.map(src => ({ ...src, wait: Math.random() * src.period * DRIP_PERIOD_SCALE })),
    pebbleWait: PEBBLE_EVERY_MIN + Math.random() * PEBBLE_EVERY_RANGE,
    brown: noiseBuffer(ctx, true),
    white: noiseBuffer(ctx, false),
    swamp: loadSwamp(ctx),
    gulps: Gulp.create(ctx),
    munches: Munch.create(ctx),
    buzz: [],
    wings: [],
    rustles: null,
    rustleNext: 0,
    stopped: false
  }
}

/**
 * Creates a bare bus for another level's use of this module's one-shot
 * sounds (the forest: the bite that kills the hero and his sparkle, the
 * same as here, the patter of the ants' swarm): the noise they are made of and an output of its own, as
 * loud as the cave's — no echo (its send leads nowhere), no ambience.
 * @param {Object} sfx - Sound instance from Sound.create()
 * @returns {Object} Cave sound instance (stop() it with the level)
 */
export function createDry(sfx) {
  const ctx = sfx.audioContext
  const out = ctx.createGain()
  out.gain.value = MASTER_GAIN
  out.connect(ctx.destination)
  const send = ctx.createGain()
  return {
    ctx,
    out,
    send,
    sides: Side.create(ctx, out, send),
    loops: [],
    brown: noiseBuffer(ctx, true),
    white: noiseBuffer(ctx, false),
    rustles: null,
    rustleNext: 0,
    stopped: false
  }
}

/**
 * Starts the rumble bed.
 * @param {Object} inst - Cave sound instance
 */
export function startAmbience(inst) {
  const layer = noiseLayer(inst, inst.brown, 'lowpass', RUMBLE_LOWPASS, 1, RUMBLE_GAIN)
  inst.loops.push(layer.nodes)
  inst.rumble = { layer, hold: 0 }
}

/**
 * Tells where the hero is now: every sound with a place in the cave is
 * heard from its side of him (utils/sound-side.js); with nobody told of,
 * all of them in the middle.
 * @param {Object} inst - Cave sound instance
 * @param {{x: number}} ear - Where the hero is
 */
export function hearFrom(inst, ear) {
  Side.hear(inst.sides, ear)
}

/**
 * Ticks the rumble, drip and pebble timers; drips are louder near the hero.
 * @param {Object} inst - Cave sound instance
 * @param {number} dt - Delta time
 * @param {{x: number, y: number}} ear - Where the hero is
 */
export function onUpdate(inst, dt, ear) {
  if (inst.stopped || inst.ctx.state !== 'running') return
  hearFrom(inst, ear)
  inst.rumble && updateRumble(inst, dt)
  inst.drips.forEach(d => {
    d.wait -= dt
    if (d.wait > 0) return
    d.wait = d.period * DRIP_PERIOD_SCALE * (1 - DRIP_PERIOD_JITTER / 2 + Math.random() * DRIP_PERIOD_JITTER)
    const near = dripNear(ear, d.x, d.y)
    near > 0 && playDrip(inst, d, near, d.x)
  })
  inst.pebbleWait -= dt
  if (inst.pebbleWait > 0) return
  inst.pebbleWait = PEBBLE_EVERY_MIN + Math.random() * PEBBLE_EVERY_RANGE
  playPebbleFall(inst)
}

/**
 * Sets the loudness of the whole cave bus (the menu fades the cave in and
 * out with its row), smoothed so a frame-by-frame fade never clicks.
 * @param {Object} inst - Cave sound instance
 * @param {number} volume - 0..1
 */
export function setVolume(inst, volume) {
  if (inst.stopped) return
  setSmooth(inst.out.gain, MASTER_GAIN * volume, inst.ctx.currentTime)
}

/**
 * How loud a sound at (x, y) is heard by the hero at `ear` (0 … 1): by
 * its distance as in every level (Hearing.nearOf: full by him, gone
 * `hear` px off) — THROUGH_SOIL of that through the lake hall's floor.
 * @param {{x: number, y: number}} ear - Where the hero is
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @param {number} hear - How far it carries (px)
 * @returns {number}
 */
export function nearOf(ear, x, y, hear) {
  const near = Hearing.nearOf(ear, x, y, hear)
  return near > 0 ? near * muffled(ear, x, y) : 0
}

/**
 * How much of a sound at (x, y) gets to the hero at `ear` through the
 * soil: all of it in the same part of the cave, THROUGH_SOIL through the
 * lake hall's floor.
 * @param {{x: number, y: number}} ear - Where the hero is
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @returns {number}
 */
export function muffled(ear, x, y) {
  return throughSoil(ear, x, y) ? THROUGH_SOIL : 1
}

/**
 * A thing winking at the hero (halo.js): one soft sound as it begins to wink.
 * @param {Object} inst - Cave sound inst
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {number} x - World X it sounds from
 */
export function playWink(inst, near, x) {
  if (inst.stopped || near <= 0) return
  WinkSound.play(inst.ctx, Side.at(inst.sides, x).out, near)
}

/**
 * A fish breaking the lake's surface: a drop into the lake (a plop) at
 * its strength, faded by its distance from the hero.
 * @param {Object} inst - Cave sound instance
 * @param {number} strength - 0..1 (leaving the water is a small one)
 * @param {number} near - 0 (far) … 1 (right next to the hero)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playFishSplash(inst, strength, near, x) {
  if (!ready(inst)) return
  near > 0 && playDrip(inst, FISH_SPLASH, near * strength * FISH_SPLASH_GAIN, x)
}

/**
 * A drop seen falling hitting the floor at x (cave-drip.js): a drip's
 * click and ring, faded by its distance from the hero, from its side of
 * him.
 * @param {Object} inst - Cave sound instance
 * @param {{x: number, y: number}} ear - Where the hero is
 * @param {number} x - World X of the drop
 * @param {number} y - World Y it hits
 */
export function playSeenDrop(inst, ear, x, y) {
  if (!ready(inst)) return
  const near = dripNear(ear, x, y)
  near > 0 && playDrip(inst, SEEN_DROP, near, x)
}

/**
 * The lurker plant breaking the water: a slosh with low gurgles.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playSlosh(inst, near, x) {
  if (!ready(inst)) return
  const { ctx } = inst
  const at = ctx.currentTime
  const side = Side.at(inst.sides, x)
  if (near <= 0) return
  const volume = near * SLOSH_GAIN
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = SLOSH_Q
  band.frequency.setValueAtTime(SLOSH_F0, at)
  band.frequency.exponentialRampToValueAtTime(SLOSH_F1, at + SLOSH_RISE)
  band.frequency.exponentialRampToValueAtTime(SLOSH_F2, at + SLOSH_TIME)
  const g = ctx.createGain()
  g.gain.setValueAtTime(SILENT, at)
  g.gain.exponentialRampToValueAtTime(volume, at + SLOSH_ATTACK)
  g.gain.exponentialRampToValueAtTime(SILENT, at + SLOSH_TIME)
  src.connect(band)
  band.connect(g)
  g.connect(side.out)
  g.connect(side.send)
  freeOnEnd(src, band, g)
  src.start(at, Math.random() * NOISE_SECONDS / 2, SLOSH_TIME * 2)
  for (let i = 0; i < SLOSH_GULPS; i++) {
    const pitch = SLOSH_GULP_PITCH * (1 + Math.random())
    dropRing(inst, at + SLOSH_GULP_FROM + Math.random() * SLOSH_GULP_SPREAD, pitch, SLOSH_GULP_GLIDE, SLOSH_GULP_TAU, volume * SLOSH_GULP_GAIN, side)
  }
}

/**
 * Soft sparkle when the hero shatters into fireflies: a few low mellow
 * chirps packed into a fraction of a second.
 * @param {Object} inst - Cave sound instance
 */
export function playSparkBurst(inst) {
  const { ctx } = inst
  if (inst.stopped || ctx.state !== 'running') return
  for (let i = 0; i < SPARK_CHIRPS; i++) {
    const at = ctx.currentTime + Math.random() * SPARK_SPREAD
    const freq = SPARK_FREQ_MIN + Math.random() * SPARK_FREQ_RANGE
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, at)
    osc.frequency.exponentialRampToValueAtTime(freq * SPARK_DROP, at + SPARK_DECAY)
    g.gain.setValueAtTime(SILENT, at)
    g.gain.linearRampToValueAtTime(SPARK_GAIN, at + SPARK_ATTACK)
    g.gain.exponentialRampToValueAtTime(SILENT, at + SPARK_DECAY)
    osc.connect(g)
    g.connect(inst.out)
    freeOnEnd(osc, g)
    osc.start(at)
    osc.stop(at + SPARK_DECAY)
  }
}

/**
 * The hero stepping or landing on the mossy earth: a soft muffled thump with a faint
 * crunch of grit; a landing is the same footfall, a little louder.
 * @param {Object} inst - Cave sound instance
 * @param {boolean} land - Landing (a little louder and longer)
 * @param {number} [loud=1] - How loud, of that
 */
export function playStoneStep(inst, land, loud = 1) {
  if (!ready(inst)) return
  const at = inst.ctx.currentTime
  const pitch = 1 + (Math.random() - HALF) * STONE_JITTER
  const gain = STONE_THUD_GAIN * (land ? STONE_LAND_GAIN : 1) * loud
  const time = STONE_STEP_TIME * (land ? STONE_LAND_TIME : 1)
  const grit = time * STONE_GRIT_TIME
  const later = at + STONE_GRIT2_DELAY_MIN + Math.random() * STONE_GRIT2_DELAY_RANGE
  softBurst(inst, inst.brown, at, 'lowpass', STONE_THUD_LP * pitch, 1, time, gain)
  softBurst(inst, inst.white, at, 'bandpass', STONE_GRIT_BAND * pitch, STONE_GRIT_Q, grit, gain * STONE_GRIT_SHARE)
  softBurst(inst, inst.white, later, 'bandpass', STONE_GRIT_BAND * pitch, STONE_GRIT_Q, grit, gain * STONE_GRIT2_SHARE)
}

/**
 * A newt's footfall on the soil: a quiet rustle.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance (less for a slow step)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playRustle(inst, near, x) {
  if (!ready(inst) || near < RUSTLE_FLOOR) return
  const at = inst.ctx.currentTime
  const pitch = 1 + (Math.random() - HALF) * RUSTLE_JITTER
  const gain = RUSTLE_GAIN * near * vary(RUSTLE_LOUD_VARY)
  const voice = rustleVoice(inst)
  Side.put(inst.sides, voice.side, x)
  swellOn(voice.swell, at, RUSTLE_BAND * pitch, PAT_ATTACK, RUSTLE_TIME, gain)
  swellOn(voice.pad, at, RUSTLE_PAD_LP * pitch, PAT_ATTACK, RUSTLE_PAD_TIME, gain * RUSTLE_PAD_SHARE)
  for (let i = 0; i < RUSTLE_GRAINS; i++) swellOn(voice.grains[i], at + Math.random() * RUSTLE_GRAIN_SPREAD, RUSTLE_GRAIN_BAND * pitch * (1 + Math.random() * HALF), 0, RUSTLE_GRAIN_TIME, gain * RUSTLE_GRAIN_SHARE)
}

/**
 * Someone touching a stalk-eye: a light damp tap (see EYE_TOUCH).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance (less for a small body)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playEyeTouch(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = 1 + (Math.random() - HALF) * EYE_TOUCH.jitter
  const gain = EYE_TOUCH.gain * near * vary(EYE_TOUCH.vary)
  const { wet } = EYE_TOUCH
  softBurst(inst, inst.brown, at, 'lowpass', EYE_TOUCH.lp * pitch, 1, EYE_TOUCH.time, gain, side)
  padTone(inst, at, EYE_TOUCH.from * pitch, EYE_TOUCH.to * pitch, EYE_TOUCH.attack, EYE_TOUCH.toneTime, gain * EYE_TOUCH.toneShare, side)
  softBurst(inst, inst.white, at + wet.after, 'bandpass', wet.band * pitch, wet.q, wet.time, gain * wet.share, side)
}

/**
 * Someone touching a dry flower: a thin dry rustle (see EYE_TOUCH).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance (less for a small body)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playDryTouch(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = 1 + (Math.random() - HALF) * DRY_TOUCH.jitter
  const gain = DRY_TOUCH.gain * near * vary(DRY_TOUCH.vary)
  softBurst(inst, inst.white, at, 'bandpass', DRY_TOUCH.band * pitch, DRY_TOUCH.q, DRY_TOUCH.time, gain, side)
  crackle(inst, at, DRY_TOUCH.cracks, DRY_TOUCH.time, DRY_TOUCH.crackBand * pitch, DRY_TOUCH.crackRange, DRY_TOUCH.crackTime, gain * DRY_TOUCH.crackShare, side)
}

/**
 * A grasshopper springing off the soil: a light, soft push-off (see
 * HOP_GAIN).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playHop(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = 1 + (Math.random() - HALF) * HOP_JITTER
  const gain = HOP_GAIN * near * vary(HOP_LOUD_VARY)
  softBurst(inst, inst.brown, at, 'lowpass', HOP_LP * pitch, 1, HOP_TIME, gain, side)
  padTone(inst, at, HOP_TAP_FROM * pitch, HOP_TAP_TO * pitch, HOP_TAP_ATTACK, HOP_TAP_TIME, gain * HOP_TAP_SHARE, side)
}

/**
 * A grasshopper coming down on the soil: a soft dull tap with its feet's
 * tick (see LAND_GAIN).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero at full speed, less farther off or softer
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playHopLand(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = 1 + (Math.random() - HALF) * HOP_JITTER
  const gain = LAND_GAIN * near * vary(HOP_LOUD_VARY)
  softBurst(inst, inst.brown, at, 'lowpass', LAND_LP * pitch, 1, LAND_TIME, gain, side)
  softBurst(inst, inst.white, at, 'bandpass', LAND_TICK_BAND * pitch, LAND_TICK_Q, LAND_TICK_TIME, gain * LAND_TICK_SHARE, side)
  burst(inst, at + Math.random() * LAND_GRAIN_SPREAD, 'bandpass', LAND_GRAIN_BAND * pitch, LAND_GRAIN_TIME, gain * LAND_GRAIN_SHARE, side)
}

/**
 * A newt's footfall on the soil: a soft padded pat, louder the faster it
 * goes (see NEWT_STEP_GAIN).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} speed - How fast the newt goes (px/s)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playNewtStep(inst, near, speed, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = 1 + (Math.random() - HALF) * RUSTLE_JITTER
  const loud = NEWT_STEP_SOFT + (1 - NEWT_STEP_SOFT) * Math.min(1, speed / NEWT_STEP_FAST)
  const gain = NEWT_STEP_GAIN * near * loud * vary(RUSTLE_LOUD_VARY)
  softBurst(inst, inst.brown, at, 'lowpass', NEWT_STEP_LP * pitch, 1, NEWT_STEP_THUD_TIME, gain, side)
  softBurst(inst, inst.white, at, 'bandpass', NEWT_STEP_BAND * pitch, RUSTLE_Q, RUSTLE_TIME, gain * NEWT_STEP_RUSTLE_SHARE, side)
  for (let i = 0; i < RUSTLE_GRAINS; i++) burst(inst, at + Math.random() * RUSTLE_GRAIN_SPREAD, 'bandpass', NEWT_STEP_GRAIN_BAND * pitch * (1 + Math.random() * HALF), RUSTLE_GRAIN_TIME, gain * RUSTLE_GRAIN_SHARE * NEWT_STEP_GRAIN_SHARE, side)
}

/**
 * A thorn shooter beginning to wither: a dry sigh, crackles, a low groan
 * (see WITHER_GAIN).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playWither(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.follow(inst.sides, x, WITHER_TIME)
  const gain = WITHER_GAIN * near
  sweep(inst, at, WITHER_SIGH_FROM, WITHER_SIGH_TO, WITHER_SIGH_Q, WITHER_SIGH_ATTACK, WITHER_TIME, gain * WITHER_SIGH_SHARE, side)
  crackle(inst, at, WITHER_CRACKS, WITHER_TIME, WITHER_CRACK_BAND, WITHER_CRACK_RANGE, WITHER_CRACK_TIME, gain, side)
  padTone(inst, at, WITHER_GROAN_FROM, WITHER_GROAN_TO, WITHER_GROAN_ATTACK, WITHER_TIME, gain * WITHER_GROAN_SHARE, side)
}

/**
 * A newt hissing (at another one it faces off, or at the hero as its
 * mouth opens to bite): a click of the throat, a long ragged sibilant
 * over a breath and a growl, each hiss its own (see HISS).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X of the newt (none: the middle)
 */
export function playHiss(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const { ctx } = inst
  const at = ctx.currentTime
  const time = between(HISS.time)
  const gain = HISS.gain * near
  const side = Side.follow(inst.sides, x, time)
  const echo = ctx.createGain()
  echo.gain.value = HISS.echo
  echo.connect(side.send)
  const mix = ctx.createGain()
  mix.connect(side.out)
  mix.connect(echo)
  hissClick(inst, at, gain * HISS.click.share, mix)
  hissSibilant(inst, at, time, gain, mix)
  hissBreath(inst, at, time, gain * HISS.breath.share, mix)
  hissGrowl(inst, at, time, gain * HISS.growl.share, mix, echo)
}

/**
 * The slug landing on a stalk-eye's head: a wet splat (see SPLAT_GAIN).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playSplat(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = SPLAT_GAIN * near
  softBurst(inst, inst.brown, at, 'lowpass', SPLAT_LP, 1, SPLAT_THUD_TIME, gain, side)
  sweep(inst, at, SPLAT_WET_FROM, SPLAT_WET_TO, SPLAT_WET_Q, SPLAT_WET_ATTACK, SPLAT_WET_TIME, gain * SPLAT_WET_SHARE, side)
  padTone(inst, at, SPLAT_BODY_FROM, SPLAT_BODY_TO, SPLAT_BODY_ATTACK, SPLAT_BODY_TIME, gain * SPLAT_BODY_SHARE, side)
  for (let i = 0; i < SPLAT_DROPS; i++) burst(inst, at + SPLAT_DROP_FROM + Math.random() * SPLAT_DROP_SPREAD, 'bandpass', SPLAT_DROP_BAND * (1 + Math.random() * HALF), SPLAT_DROP_TIME, gain * SPLAT_DROP_SHARE, side)
}

/**
 * A blinded stalk-eye tossing its head to shake the slug off: a thin
 * whistle, the slug squeaking (see THRASH_GAIN).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} strength - How hard the toss is (0 … 1)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playThrash(inst, near, strength, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = THRASH_GAIN * near * strength
  sweep(inst, at, THRASH_FROM, THRASH_TO, THRASH_WHISTLE_Q, THRASH_ATTACK, THRASH_TIME, gain, side)
  for (let i = 0; i < THRASH_SQUEAKS; i++) squeak(inst, at + (i ? Math.random() * THRASH_SQUEAK_SPREAD : 0), gain * THRASH_SQUEAK_SHARE, side)
}

/**
 * One voice of the grasshoppers' wings (see WING_VOICES) set to one
 * flapping near the hero: as loud as it is near, from its side of him
 * (0: silent).
 * @param {Object} inst - Cave sound instance
 * @param {number} i - The voice (0 … WING_VOICES - 1)
 * @param {number} near - 1 by the hero, falling off with distance (0: none)
 * @param {number} x - World X of the grasshopper
 */
export function setWings(inst, i, near, x) {
  if (!ready(inst) || (near <= 0 && !inst.wings[i])) return
  const voice = wingVoice(inst, i)
  const now = inst.ctx.currentTime
  setSmooth(voice.level.gain, WING_GAIN * near, now)
  setSmooth(voice.pan.pan, Side.panOf(inst.sides, x), now)
}

/**
 * One voice of the flies' buzz (see BUZZ_VOICES) set to a fly in the air:
 * in that fly's own tone, as loud as it is near the hero, from its side of
 * him (0: silent).
 * @param {Object} inst - Cave sound instance
 * @param {number} i - The voice (0 … BUZZ_VOICES - 1)
 * @param {number} near - 1 by the hero, falling off with distance (0: no fly)
 * @param {number} x - World X of the fly
 * @param {{pitch: number, band: number, flap: number}} [tone] - The fly's own buzz (each 0 … 1; none: the voice keeps the one it has)
 */
export function setBuzz(inst, i, near, x, tone) {
  if (!ready(inst) || (near <= 0 && !inst.buzz[i])) return
  const voice = buzzVoice(inst, i)
  const now = inst.ctx.currentTime
  tone && voice.tone !== tone && tuneBuzz(voice, tone, now)
  setSmooth(voice.level.gain, BUZZ_GAIN * near, now)
  setSmooth(voice.pan.pan, Side.panOf(inst.sides, x), now)
}

/**
 * Every fly's buzz and every grasshopper's wings faded out at once (the
 * menu's cave heard on under a loader: its flies stand still there, their
 * buzz would hang on at its last loudness).
 * @param {Object} inst - Cave sound instance
 */
export function hushFlies(inst) {
  if (inst.stopped) return
  const now = inst.ctx.currentTime
  inst.buzz.forEach(voice => voice && setSmooth(voice.level.gain, 0, now))
  inst.wings.forEach(voice => voice && setSmooth(voice.level.gain, 0, now))
}

/**
 * No more drips from now on (the menu's cave heard on under a loader: water
 * is not heard there).
 * @param {Object} inst - Cave sound instance
 */
export function hushDrips(inst) {
  inst.drips = []
}

/**
 * The lurker's jaws snapping shut on a runner: a crack over a wet thump,
 * the shell crackling in them.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playSnap(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = SNAP_GAIN * near
  softBurst(inst, inst.white, at, 'bandpass', SNAP_BAND, SNAP_Q, SNAP_TIME, gain, side)
  softBurst(inst, inst.brown, at, 'lowpass', SNAP_THUD_LP, 1, SNAP_THUD_TIME, gain * SNAP_THUD_SHARE, side)
  crackle(inst, at, SNAP_CRACKLES, SNAP_CRACKLE_SPREAD, SNAP_CRACKLE_BAND, SNAP_CRACKLE_RANGE, SNAP_CRACKLE_TIME, gain * SNAP_CRACKLE_SHARE, side)
}

/**
 * The lurker's slimy throat drawing the hero down (right by the listener);
 * the last gulp longer and lower, a slow bubble after it.
 * @param {Object} inst - Cave sound instance
 * @param {boolean} last - The last gulp: all of him is in
 * @param {number} [x] - World X it sounds from (none: the middle)
 * @param {number} [loud=1] - How loud, of its own loudness (a newt's throat farther off)
 */
export function playGulp(inst, last, x, loud = 1) {
  if (!ready(inst)) return
  Takes.play(last ? inst.gulps.last : inst.gulps.gulp, inst.ctx, Side.at(inst.sides, x).out, GULP.gain * loud, GULP.vary)
}

/**
 * The lurker's jaws snapping at a fish under the water: heard through the
 * water, much fainter than a snap on a runner and with none of its crack —
 * a dull low knock with a soft click in it.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playSnapUnder(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = SNAP_UNDER_GAIN * near
  softBurst(inst, inst.brown, at, 'lowpass', SNAP_UNDER_LP, 1, SNAP_UNDER_TIME, gain, side)
  softBurst(inst, inst.white, at, 'lowpass', SNAP_UNDER_CLICK_LP, 1, SNAP_UNDER_CLICK_TIME, gain * SNAP_UNDER_CLICK_SHARE, side)
}

/**
 * The thorn shooter shoots its thorn: its beak's pop, the thorn's hiss.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playThornShot(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = THORN_GAIN * near
  softBurst(inst, inst.white, at, 'bandpass', THORN_POP_BAND, THORN_POP_Q, THORN_POP_TIME, gain, side)
  sweep(inst, at, THORN_HISS_FROM, THORN_HISS_TO, THORN_HISS_Q, THORN_HISS_ATTACK, THORN_HISS_TIME, gain * THORN_HISS_SHARE, side)
}

/**
 * A thorn going in, into the soil or a body: a short dull tick.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playThornHit(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  softBurst(inst, inst.brown, inst.ctx.currentTime, 'lowpass', THORN_HIT_LP, 1, THORN_HIT_TIME, THORN_HIT_GAIN * near, Side.at(inst.sides, x))
}

/**
 * A hand of the climber taking hold of the rock: a soft muffled pat.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playGrip(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = 1 + (Math.random() - HALF) * GRIP_JITTER
  const gain = GRIP_GAIN * near
  padTone(inst, at, GRIP_PAD_FROM * pitch, GRIP_PAD_TO * pitch, GRIP_PAD_ATTACK, GRIP_PAD_TIME, gain, side)
  softBurst(inst, inst.brown, at, 'lowpass', GRIP_HUSH_LP * pitch, 1, GRIP_HUSH_TIME, gain * GRIP_HUSH_SHARE, side)
  for (let i = 0; i < GRIP_CRUMBS; i++) burst(inst, at + Math.random() * GRIP_CRUMB_SPREAD, 'lowpass', GRIP_CRUMB_LP * (1 + Math.random() * HALF), GRIP_CRUMB_TIME, gain * GRIP_CRUMB_SHARE, side)
}

/**
 * The climber eating a woodlouse: the swamp sound — its whole squelch
 * for a bite, a slice of it for a chew (see SWAMP_CHEW), never twice
 * alike (none while it is still being read).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance (less for a chew)
 * @param {boolean} chew - A chew (else the bite)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playSwamp(inst, near, chew, x) {
  const buffer = inst.swamp.buffer
  if (!ready(inst) || near <= 0 || !buffer) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  if (!chew) return swampSlice(inst, buffer, at, 0, buffer.duration, between(SWAMP_BITE.rate), between(SWAMP_BITE.lp), SWAMP_GAIN * near, side)
  const long = between(SWAMP_CHEW.long)
  swampSlice(inst, buffer, at, loudFrom(inst.swamp, long), long, between(SWAMP_CHEW.rate), between(SWAMP_CHEW.lp), SWAMP_GAIN * near * between(SWAMP_CHEW.gain), side)
  if (Math.random() >= SWAMP_SMACK.chance) return
  const short = between(SWAMP_SMACK.long)
  swampSlice(inst, buffer, at + between(SWAMP_SMACK.after), loudFrom(inst.swamp, short), short, between(SWAMP_SMACK.rate), between(SWAMP_SMACK.lp), SWAMP_GAIN * near * between(SWAMP_SMACK.gain), side)
}

/**
 * The climber biting into what it holds: a dull clamp of jaws, the wet
 * tear of flesh and a few fibres ripping.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playBite(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = BITE_GAIN * near
  softBurst(inst, inst.brown, at, 'lowpass', BITE_THUD_LP, 1, BITE_THUD_TIME, gain, side)
  sweep(inst, at, BITE_TEAR_F0, BITE_TEAR_F1, BITE_TEAR_Q, BITE_TEAR_ATTACK, BITE_TEAR_TIME, gain * BITE_TEAR_SHARE, side)
  for (let i = 0; i < BITE_RIPS; i++) burst(inst, at + Math.random() * BITE_RIP_SPREAD, 'lowpass', BITE_RIP_LP * (1 + Math.random()), BITE_RIP_TIME, gain * BITE_RIP_SHARE, side)
}

/**
 * The climber's jaws in a newt: meat bitten into and torn off (a bite,
 * FLESH_BITE s long), or mashed (a chew) — see FLESH_GAIN.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance (less for a chew)
 * @param {boolean} chew - A chew (else the bite)
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playFlesh(inst, near, chew, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = FLESH_GAIN * near
  if (chew) return mash(inst, at, gain, side)
  softBurst(inst, inst.brown, at, 'lowpass', CLAMP.lp, CLAMP.q, CLAMP.time, gain * CLAMP.share, side)
  sweep(inst, at, PRESS.from, PRESS.to, PRESS.q, PRESS.attack, PRESS.time, gain * PRESS.share, side)
  for (let i = 0; i < FIBRES.count; i++) {
    const t = at + FIBRES.from + Math.pow((i + Math.random()) / FIBRES.count, FIBRES.pace) * FIBRES.spread
    burst(inst, t, 'bandpass', FIBRES.lp * (1 + Math.random()), FIBRES.time, gain * FIBRES.share * (HALF + HALF * Math.random()), side)
  }
  burst(inst, at + FLESH_BITE, 'highpass', SNAP.hp, SNAP.time, gain * SNAP.share, side)
  softBurst(inst, inst.brown, at + FLESH_BITE, 'lowpass', SNAP.lp, CLAMP.q, SNAP.thud, gain * SNAP.share, side)
}

/**
 * The climber's jaws crunching a runner: its body squashed, its shell
 * crackling lightly within `time` s — a whole bite, or (strength under 1)
 * a chew: fewer ticks, quieter. A newt's jaws on a woodlouse's shell:
 * the crackle alone (`squash` false), no squashed body under it.
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} strength - 1: a bite; less: a chew
 * @param {number} time - How long the jaws take (s)
 * @param {boolean} [squash=true] - The body squashed under the crackle too
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playCrunch(inst, near, strength, time, squash = true, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const tint = vary(CRUNCH_TINT)
  const gain = CRUNCH_GAIN * near * strength * vary(CRUNCH_LOUD_VARY)
  const cracks = Math.max(CRUNCH_MIN_CRACKS, Math.round(CRUNCH_CRACKS * strength * vary(CRUNCH_COUNT_VARY)))
  squash && softBurst(inst, inst.brown, at, 'lowpass', CRUNCH_SQUASH_LP * tint, 1, Math.max(CRUNCH_SQUASH_MIN, time), gain * CRUNCH_SQUASH_SHARE, side)
  crackle(inst, at, cracks, time, CRUNCH_BAND * tint, CRUNCH_BAND_RANGE * tint, CRUNCH_TIME * vary(CRUNCH_TIME_VARY), gain * CRUNCH_TICK_SHARE, side)
}

/**
 * A newt chewing something soft with its mouth open: meat squelching in
 * water, a smack as the jaws part (see MUNCH).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playMunch(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  Takes.play(inst.munches, inst.ctx, side.out, MUNCH.gain * near, MUNCH.vary, MUNCH)
  if (!inst.swamp.buffer) return
  munchSlice(inst, at, MUNCH_PRESS, near, side)
  munchSlice(inst, at + between(MUNCH_PART.after), MUNCH_PART, near, side)
}

/**
 * A woodlouse chewing at a root: a short dry rasp, no two alike (see
 * GNAW_BAND).
 * @param {Object} inst - Cave sound instance
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playGnaw(inst, near, x) {
  if (!ready(inst) || near <= 0) return
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const gain = GNAW_GAIN * near * vary(GNAW_LOUD_VARY)
  const time = GNAW_TIME * vary(GNAW_TIME_VARY)
  const tint = vary(GNAW_TINT)
  softBurst(inst, inst.white, at, 'bandpass', GNAW_BAND * tint, GNAW_Q, time, gain, side)
  crackle(inst, at, GNAW_TICKS + Math.floor(Math.random() * (GNAW_TICKS_RANGE + 1)), time, GNAW_TICK_BAND * tint, GNAW_TICK_RANGE, GNAW_TICK_TIME, gain * GNAW_TICK_SHARE, side)
}

/**
 * A bubble popping on the lake's surface: a tiny plip, higher the smaller
 * the bubble.
 * @param {Object} inst - Cave sound instance
 * @param {number} r - The bubble's radius (px)
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playBubble(inst, r, near, x) {
  if (!ready(inst) || near <= 0) return
  plip(inst, inst.ctx.currentTime, Math.max(BUBBLE_FREQ_MIN, Math.min(BUBBLE_FREQ_MAX, BUBBLE_FREQ * BUBBLE_REF_R / r)), BUBBLE_GAIN * near, Side.at(inst.sides, x))
}

/**
 * A stalk-eye winding round the hero or a newt and holding it: its stalk
 * creaking as a rope pulled tighter and tighter, the whole time it holds
 * it (see ROPE).
 * @param {Object} inst - Cave sound instance
 * @param {number} time - How long it holds it (s)
 * @param {number} near - 1 by the hero, falling off with distance
 * @param {number} [x] - World X it sounds from (none: the middle)
 */
export function playRopeStrain(inst, time, near, x) {
  if (!ready(inst) || near <= 0) return
  const { ctx } = inst
  const at = ctx.currentTime
  const side = Side.follow(inst.sides, x, time)
  const src = ctx.createBufferSource()
  src.buffer = ropeBuffer(ctx, time)
  const g = ctx.createGain()
  g.gain.value = ROPE.gain * near
  const echo = ctx.createGain()
  echo.gain.value = ROPE.echo
  const nodes = [g, echo]
  for (const band of ROPE.bands) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(band.f, at)
    filter.frequency.exponentialRampToValueAtTime(band.f * (1 + ROPE.tighten), at + time)
    filter.Q.value = band.q
    const share = ctx.createGain()
    share.gain.value = band.share
    src.connect(filter)
    filter.connect(share)
    share.connect(g)
    nodes.push(filter, share)
  }
  g.connect(side.out)
  g.connect(echo)
  echo.connect(side.send)
  freeOnEnd(src, ...nodes)
  src.start(at)
}

/**
 * A soft spring when the hero bounces off the dry mushroom.
 * @param {Object} inst - Cave sound instance
 */
export function playLanternBounce(inst) {
  const { ctx } = inst
  if (ctx.state !== 'running') return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(SPRING_FROM, now)
  osc.frequency.exponentialRampToValueAtTime(SPRING_TO, now + SPRING_TIME)
  g.gain.setValueAtTime(SPRING_GAIN, now)
  g.gain.exponentialRampToValueAtTime(SILENT, now + SPRING_TIME * 2)
  osc.connect(g)
  g.connect(inst.out)
  freeOnEnd(osc, g)
  osc.start(now)
  osc.stop(now + SPRING_TIME * 2)
}

/**
 * Stops loops and disconnects the bus.
 * @param {Object} inst - Cave sound instance
 */
export function stop(inst) {
  if (inst.stopped) return
  inst.stopped = true
  inst.loops.forEach(nodes => nodes.forEach(n => {
    n.stop?.()
    n.disconnect()
  }))
  inst.loops = []
  inst.out.disconnect()
}
//
// The next of the rustles' voices in turn (all made at the first rustle,
// silent: see RUSTLE_VOICES; their nodes stopped with the bus's loops).
//
function rustleVoice(inst) {
  inst.rustles ??= Array.from({ length: RUSTLE_VOICES }, () => createRustleVoice(inst))
  inst.rustleNext = (inst.rustleNext + 1) % RUSTLE_VOICES
  return inst.rustles[inst.rustleNext]
}
function createRustleVoice(inst) {
  const side = Side.own(inst.sides)
  return {
    side,
    swell: quietLayer(inst, inst.white, 'bandpass', RUSTLE_BAND, RUSTLE_Q, side),
    pad: quietLayer(inst, inst.brown, 'lowpass', RUSTLE_PAD_LP, 1, side),
    grains: Array.from({ length: RUSTLE_GRAINS }, () => quietLayer(inst, inst.white, 'bandpass', RUSTLE_GRAIN_BAND, 1, side))
  }
}
//
// Looping filtered noise (from a random offset) into a gain kept shut, to
// its voice's side: a kept voice's layer, opened by swellOn; its nodes stopped
// with the bus's loops.
//
function quietLayer(inst, buffer, type, freq, q, side) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = ctx.createGain()
  gain.gain.value = 0
  src.connect(filter)
  filter.connect(gain)
  gain.connect(side.out)
  src.start(0, Math.random() * NOISE_SECONDS)
  inst.loops.push([src, filter, gain])
  return { filter, gain }
}
//
// A kept layer opened at `at`: its filter set to `freq` Hz, its gain
// swelling to `gain` over `attack` s (at once with none) and dying out by
// `time` s, shut again then.
//
function swellOn(layer, at, freq, attack, time, gain) {
  const level = layer.gain.gain
  layer.filter.frequency.setValueAtTime(freq, at)
  level.cancelScheduledValues(at)
  level.setValueAtTime(attack > 0 ? 0 : gain, at)
  attack > 0 && level.linearRampToValueAtTime(gain, at + attack)
  level.exponentialRampToValueAtTime(SILENT, at + time)
  level.setValueAtTime(0, at + time)
}
//
// A voice of the flies' buzz (made at its first use, silent; its nodes
// stopped with the bus's loops).
//
function buzzVoice(inst, i) {
  inst.buzz[i] ??= humVoice(inst, {
    pitch: BUZZ_HZ,
    wobble: BUZZ_WOBBLE,
    wobbleHz: BUZZ_WOBBLE_HZ,
    band: BUZZ_BAND,
    q: BUZZ_Q,
    flutter: BUZZ_FLUTTER,
    flutterHz: BUZZ_FLUTTER_HZ,
    rasp: 0
  })
  return inst.buzz[i]
}
//
// A buzz's voice gone over to a fly's own tone (see BUZZ_SPREAD): its
// pitch (and its wobble's depth with it), its band, its flutter.
//
function tuneBuzz(voice, tone, now) {
  const pitch = BUZZ_HZ * (1 + (tone.pitch - HALF) * BUZZ_SPREAD)
  voice.tone = tone
  voice.osc.frequency.setTargetAtTime(pitch, now, TONE_GLIDE)
  voice.depth.gain.setTargetAtTime(pitch * BUZZ_WOBBLE, now, TONE_GLIDE)
  voice.band.frequency.setTargetAtTime(BUZZ_BAND * (1 + (tone.band - HALF) * BUZZ_BAND_SPREAD), now, TONE_GLIDE)
  voice.flap.frequency.setTargetAtTime(BUZZ_FLUTTER_HZ * (1 + (tone.flap - HALF) * BUZZ_FLAP_SPREAD), now, TONE_GLIDE)
}
//
// An insect's hum (made silent): a sawtooth at `pitch` wobbling `wobble`
// of it at `wobbleHz` … half again, through a band about `band` Hz (Q
// `q`) — with `rasp` as loud a noise band in it (WING_RASP_BAND) — its
// loudness fluttering `flutter` of it at `flutterHz` … half again; its
// nodes kept in the bus's loops (its level, its pan, and what tunes it:
// its tone, its wobble's depth, its band, its flutter).
//
function humVoice(inst, cfg) {
  const { ctx } = inst
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.value = cfg.pitch
  const wobble = ctx.createOscillator()
  wobble.frequency.value = cfg.wobbleHz * (1 + Math.random() * HALF)
  const depth = ctx.createGain()
  depth.gain.value = cfg.pitch * cfg.wobble
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = cfg.band
  band.Q.value = cfg.q
  const flutter = ctx.createGain()
  flutter.gain.value = 1 - cfg.flutter
  const flap = ctx.createOscillator()
  flap.frequency.value = cfg.flutterHz * (1 + Math.random() * HALF)
  const flapDepth = ctx.createGain()
  flapDepth.gain.value = cfg.flutter
  const level = ctx.createGain()
  level.gain.value = 0
  const pan = ctx.createStereoPanner()
  wobble.connect(depth)
  depth.connect(osc.frequency)
  flap.connect(flapDepth)
  flapDepth.connect(flutter.gain)
  osc.connect(band)
  band.connect(flutter)
  flutter.connect(level)
  level.connect(pan)
  pan.connect(inst.out)
  osc.start(now)
  wobble.start(now)
  flap.start(now)
  const nodes = [osc, wobble, depth, band, flutter, flap, flapDepth, level, pan]
  cfg.rasp > 0 && nodes.push(...raspInto(inst, flutter, cfg.rasp, now))
  inst.loops.push(nodes)
  return { level, pan, osc, depth, band, flap, tone: null }
}
//
// The rasp in a hum: looped noise in its band (WING_RASP_BAND, Q
// WING_RASP_Q), `share` as loud, into the hum's fluttering gain; its nodes.
//
function raspInto(inst, flutter, share, now) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  src.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = WING_RASP_BAND
  band.Q.value = WING_RASP_Q
  const g = ctx.createGain()
  g.gain.value = share
  src.connect(band)
  band.connect(g)
  g.connect(flutter)
  src.start(now, Math.random() * NOISE_SECONDS)
  return [src, band, g]
}
//
// One squeak of the slug (see THRASH_SQUEAKS): a tone leaping up and
// falling back, trilling.
//
function squeak(inst, at, gain, side) {
  const { ctx } = inst
  const peak = THRASH_SQUEAK_PEAK * (1 + (Math.random() * 2 - 1) * SQUEAK_VARY)
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(THRASH_SQUEAK_FROM, at)
  osc.frequency.exponentialRampToValueAtTime(peak, at + THRASH_SQUEAK_UP)
  osc.frequency.exponentialRampToValueAtTime(peak * THRASH_SQUEAK_TO, at + THRASH_SQUEAK_TIME)
  const trill = ctx.createOscillator()
  trill.frequency.value = SQUEAK_TRILL_HZ
  const depth = ctx.createGain()
  depth.gain.value = peak * SQUEAK_TRILL
  const g = ctx.createGain()
  g.gain.setValueAtTime(SILENT, at)
  g.gain.linearRampToValueAtTime(gain, at + THRASH_SQUEAK_UP)
  g.gain.exponentialRampToValueAtTime(SILENT, at + THRASH_SQUEAK_TIME)
  trill.connect(depth)
  depth.connect(osc.frequency)
  osc.connect(g)
  g.connect(side.out)
  freeOnEnd(osc, g)
  freeOnEnd(trill, depth)
  osc.start(at)
  trill.start(at)
  osc.stop(at + THRASH_SQUEAK_TIME)
  trill.stop(at + THRASH_SQUEAK_TIME)
}
//
// A voice of the grasshoppers' wings (made at its first use, silent; its
// nodes stopped with the bus's loops): a hum as the flies' (see
// WING_VOICES).
//
function wingVoice(inst, i) {
  inst.wings[i] ??= humVoice(inst, {
    pitch: WING_HZ * (1 + (i / WING_VOICES - HALF) * WING_SPREAD),
    wobble: WING_WOBBLE,
    wobbleHz: WING_WOBBLE_HZ,
    band: WING_BAND,
    q: WING_Q,
    flutter: WING_FLUTTER,
    flutterHz: WING_FLUTTER_HZ,
    rasp: WING_RASP
  })
  return inst.wings[i]
}
//
// The rumble's level: a new one now and then, eased there.
//
function updateRumble(inst, dt) {
  const r = inst.rumble
  r.hold -= dt
  if (r.hold > 0) return
  r.hold = RUMBLE_HOLD + Math.random() * RUMBLE_HOLD_RANGE
  setSmooth(r.layer.gain.gain, RUMBLE_GAIN * (1 + (Math.random() * 2 - 1) * RUMBLE_WANDER), inst.ctx.currentTime)
}
function setSmooth(param, value, now) {
  param.setTargetAtTime(value, now, PARAM_SMOOTH)
}
//
// One drop: a short impact (click on stone, soft thud on water), then the
// bubble's ring gliding up in pitch, from its side and into the reverb;
// sometimes a few tiny droplets plink after it.
//
function playDrip(inst, src, near, x) {
  const at = inst.ctx.currentTime
  const side = Side.at(inst.sides, x)
  const pitch = src.pitch * (1 - PITCH_JITTER / 2 + Math.random() * PITCH_JITTER)
  const volume = DRIP_VOLUME * near
  src.plop ? dropThud(inst, at, volume, side) : dropClick(inst, at, volume, side)
  const bubble = src.plop || Math.random() < PLINK_BUBBLE_CHANCE
  const tau = src.plop ? PLOP_TAU_MIN + Math.random() * PLOP_TAU_RANGE : PLINK_TAU_MIN + Math.random() * PLINK_TAU_RANGE
  bubble && dropRing(inst, at, pitch, src.plop ? PLOP_GLIDE : PLINK_GLIDE, tau, volume, side, true)
  if (Math.random() > SPLASH_CHANCE) return
  const count = 1 + Math.floor(Math.random() * SPLASH_MAX)
  for (let i = 0; i < count; i++) {
    const delay = SPLASH_DELAY_MIN + Math.random() * SPLASH_DELAY_RANGE
    const gain = SPLASH_GAIN_MIN + Math.random() * SPLASH_GAIN_RANGE
    dropRing(inst, at + delay, pitch * (SPLASH_PITCH_MIN + Math.random() * SPLASH_PITCH_RANGE), PLINK_GLIDE, PLINK_TAU_MIN, volume * gain, side, true)
  }
}
//
// The trapped bubble ringing: a sine gliding up, quick attack, fast decay;
// into the echo too, if `wet`.
//
function dropRing(inst, at, pitch, glide, tau, volume, side, wet = false) {
  const { ctx } = inst
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(pitch, at)
  osc.frequency.exponentialRampToValueAtTime(pitch * glide, at + tau * GLIDE_TAUS)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(volume, at + DROP_ATTACK)
  g.gain.setTargetAtTime(0, at + DROP_ATTACK, tau)
  osc.connect(g)
  g.connect(side.out)
  wet && g.connect(side.send)
  freeOnEnd(osc, g)
  osc.start(at)
  osc.stop(at + DROP_ATTACK + tau * TAU_TAIL)
}
//
// Impact on stone: a few milliseconds of high-passed noise.
//
function dropClick(inst, at, volume, side) {
  burst(inst, at, 'highpass', CLICK_HP, CLICK_TIME, volume * CLICK_GAIN, side, true)
}
//
// Impact on water: a short low-passed slap.
//
function dropThud(inst, at, volume, side) {
  burst(inst, at, 'lowpass', THUD_LP, THUD_TIME, volume * THUD_GAIN, side, true)
}
//
// A burst of filtered noise dying away at once; into the echo too, if
// `wet`.
//
function burst(inst, at, type, freq, time, gain, side, wet = false) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, at)
  g.gain.exponentialRampToValueAtTime(SILENT, at + time)
  src.connect(filter)
  filter.connect(g)
  g.connect(side.out)
  wet && g.connect(side.send)
  freeOnEnd(src, filter, g)
  src.start(at, Math.random() * NOISE_SECONDS / 2, time * 2)
}
//
// A few band-passed noise clicks fading out — pebbles bouncing far away.
//
function playPebbleFall(inst) {
  const { ctx } = inst
  const count = PEBBLE_COUNT_MIN + Math.floor(Math.random() * PEBBLE_COUNT_RANGE)
  const pan = ctx.createStereoPanner()
  pan.pan.value = Math.random() * 2 - 1
  pan.connect(inst.send)
  pan.connect(inst.out)
  const starts = Array.from({ length: count }, (_, i) => ctx.currentTime + i * PEBBLE_GAP * (1 + Math.random()))
  const last = Math.max(...starts)
  for (let i = 0; i < count; i++) {
    const at = starts[i]
    const src = ctx.createBufferSource()
    src.buffer = inst.white
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = PEBBLE_BANDPASS * (1 + Math.random())
    const g = ctx.createGain()
    g.gain.setValueAtTime(PEBBLE_GAIN * Math.pow(PEBBLE_FADE, i), at)
    g.gain.exponentialRampToValueAtTime(SILENT, at + PEBBLE_DECAY)
    src.connect(band)
    band.connect(g)
    g.connect(pan)
    //
    // Every pebble lasts as long: the one started last ends last and takes
    // the shared panner out with it.
    //
    freeOnEnd(src, band, g, ...(at === last ? [pan] : []))
    src.start(at, Math.random() * NOISE_SECONDS / 2, PEBBLE_DECAY * 2)
  }
}
//
// 1, off by up to `share` either way at random.
//
function vary(share) {
  return 1 + (Math.random() * 2 - 1) * share
}
//
// A crackle: `count` ticks at uneven moments within `spread` s, each a
// band of noise about `band` … `range` more Hz, `time` s long.
//
function crackle(inst, at, count, spread, band, range, time, gain, side) {
  for (let i = 0; i < count; i++) tick(inst, at + Math.random() * spread, band + Math.random() * range, time, gain * (TICK_FADE + Math.random() * (1 - TICK_FADE)), side)
}
function tick(inst, at, freq, time, gain, side) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = TICK_Q
  const g = ctx.createGain()
  g.gain.setValueAtTime(SILENT, at)
  g.gain.linearRampToValueAtTime(gain, at + TICK_ATTACK)
  g.gain.exponentialRampToValueAtTime(SILENT, at + time)
  src.connect(filter)
  filter.connect(g)
  g.connect(side.out)
  freeOnEnd(src, filter, g)
  src.start(at, Math.random() * NOISE_SECONDS / 2, time * 2)
}
//
// A noise burst with a gentle attack (no click), filtered, to its side (the
// hero's own: the middle).
//
function softBurst(inst, buffer, at, type, freq, q, time, gain, side = inst.sides.middle) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(gain, at + Math.min(PAT_ATTACK, time * PAT_ATTACK_SHARE))
  g.gain.exponentialRampToValueAtTime(SILENT, at + time)
  src.connect(filter)
  filter.connect(g)
  g.connect(side.out)
  freeOnEnd(src, filter, g)
  src.start(at, Math.random() * NOISE_SECONDS / 2, time * 2)
}
//
// White noise through a band-pass swelling in over `attack` s and dying out by `time` s,
// its filter gliding from f0 to f1 Hz; to its side and partly the echo.
//
function sweep(inst, at, f0, f1, q, attack, time, gain, side) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(f0, at)
  filter.frequency.exponentialRampToValueAtTime(f1, at + time)
  filter.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(SILENT, at)
  g.gain.linearRampToValueAtTime(gain, at + attack)
  g.gain.exponentialRampToValueAtTime(SILENT, at + time)
  const echo = ctx.createGain()
  echo.gain.value = ECHO_GAIN
  src.connect(filter)
  filter.connect(g)
  g.connect(side.out)
  g.connect(echo)
  echo.connect(side.send)
  freeOnEnd(src, filter, g, echo)
  src.start(at, Math.random() * NOISE_SECONDS / 2, time * 2)
}
//
// The throat opening: a very short dry click of noise.
//
function hissClick(inst, at, gain, out) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = HISS.click.band * (1 + Math.random() * HALF)
  filter.Q.value = HISS.click.q
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, at)
  g.gain.exponentialRampToValueAtTime(SILENT, at + HISS.click.time)
  src.connect(filter)
  filter.connect(g)
  g.connect(out)
  freeOnEnd(src, filter, g)
  src.start(at, Math.random() * NOISE_SECONDS / 2, HISS.click.time * 2)
}
//
// The sibilant: high-passed noise through a band flung up and sagging
// back, swelling in fast and dying away slowly, its level ragged.
//
function hissSibilant(inst, at, time, gain, out) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const high = ctx.createBiquadFilter()
  high.type = 'highpass'
  high.frequency.value = HISS.high
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = HISS.band.q
  band.frequency.setValueAtTime(between(HISS.band.from), at)
  band.frequency.exponentialRampToValueAtTime(between(HISS.band.peak), at + HISS.rise)
  band.frequency.exponentialRampToValueAtTime(between(HISS.band.to), at + time)
  const ragged = ctx.createGain()
  raggedLevel(ragged.gain, at, time, HISS.rag.step, HISS.rag.depth)
  const env = hissEnvelope(ctx, at, time, HISS.attack, gain)
  src.connect(high)
  high.connect(band)
  band.connect(ragged)
  ragged.connect(env)
  env.connect(out)
  freeOnEnd(src, high, band, ragged, env)
  src.start(at, Math.random() * NOISE_SECONDS / 2, time)
}
//
// The breath under the sibilant: noise through a lower, wider band.
//
function hissBreath(inst, at, time, gain, out) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = inst.white
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = HISS.breath.f * (1 + Math.random() * HALF)
  band.Q.value = HISS.breath.q
  const ragged = ctx.createGain()
  raggedLevel(ragged.gain, at, time, HISS.rag.step, HISS.rag.depth)
  const env = hissEnvelope(ctx, at, time, HISS.breath.attack, gain)
  src.connect(band)
  band.connect(ragged)
  ragged.connect(env)
  env.connect(out)
  freeOnEnd(src, band, ragged, env)
  src.start(at, Math.random() * NOISE_SECONDS / 2, time)
}
//
// The growl under all of it: a low saw sinking a little, lowpassed, its
// level shuddering fast (the throat rattling); ends last, so it lets go
// of what the layers share (their mix and the echo send).
//
function hissGrowl(inst, at, time, gain, out, echo) {
  const { ctx } = inst
  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  const f = between(HISS.growl.f)
  osc.frequency.setValueAtTime(f, at)
  osc.frequency.exponentialRampToValueAtTime(f * (1 - HISS.growl.sink), at + time)
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = HISS.growl.lp
  const ragged = ctx.createGain()
  raggedLevel(ragged.gain, at, time, HISS.growl.step, HISS.growl.depth)
  const env = hissEnvelope(ctx, at, time, HISS.growl.attack, gain)
  osc.connect(lowpass)
  lowpass.connect(ragged)
  ragged.connect(env)
  env.connect(out)
  freeOnEnd(osc, lowpass, ragged, env, out, echo)
  osc.start(at)
  osc.stop(at + time + HISS.growl.step)
}
//
// A hiss layer's loudness: in over `attack` s, sagging to HISS.hold of
// itself by HISS.holdAt of the time (a long breath out), then dying away
// (exponentially) by `time` s.
//
function hissEnvelope(ctx, at, time, attack, gain) {
  const env = ctx.createGain()
  env.gain.setValueAtTime(SILENT, at)
  env.gain.linearRampToValueAtTime(gain, at + attack)
  env.gain.linearRampToValueAtTime(gain * HISS.hold, at + time * HISS.holdAt)
  env.gain.exponentialRampToValueAtTime(SILENT, at + time)
  return env
}
//
// A level that wanders: redrawn every `step` s, between 1 - `depth` of
// full and full, eased from one to the next.
//
function raggedLevel(param, at, time, step, depth) {
  param.setValueAtTime(1, at)
  for (let t = step; t < time; t += step) param.linearRampToValueAtTime(1 - Math.random() * depth, at + t)
}
//
// A plip of water: a sine sliding up BUBBLE_RISE times from `freq` over
// BUBBLE_TIME s, gone by twice that.
//
//
// A soft low tone gliding from f0 to f1 Hz: swelling in over `attack` s
// and dying away by `time` s.
//
function padTone(inst, at, f0, f1, attack, time, gain, side) {
  const { ctx } = inst
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(f0, at)
  osc.frequency.exponentialRampToValueAtTime(f1, at + time)
  g.gain.setValueAtTime(SILENT, at)
  g.gain.linearRampToValueAtTime(gain, at + attack)
  g.gain.exponentialRampToValueAtTime(SILENT, at + time)
  osc.connect(g)
  g.connect(side.out)
  freeOnEnd(osc, g)
  osc.start(at)
  osc.stop(at + time)
}
//
// A slice of the recorded squelch in a newt's munch (see MUNCH_PRESS).
//
function munchSlice(inst, at, slice, near, side) {
  const long = between(slice.long)
  swampSlice(inst, inst.swamp.buffer, at, loudFrom(inst.swamp, long), long, between(slice.rate), between(slice.lp), between(slice.gain) * near, side)
}
//
// The swamp sound read and decoded (buffer null until it is, and if it
// cannot be), with where it is loud (see SWAMP_LOUD).
//
function loadSwamp(ctx) {
  const holder = { buffer: null, loud: [] }
  fetch(versioned(SWAMP_FILE)).then(res => res.arrayBuffer()).then(data => ctx.decodeAudioData(data)).then(buffer => {
    holder.loud = loudStarts(buffer)
    holder.buffer = buffer
  }).catch(() => null)
  return holder
}
//
// Where a slice of a recording may start (s): before each of its loud
// stretches (see SWAMP_LOUD).
//
function loudStarts(buffer) {
  const data = buffer.getChannelData(0)
  const size = Math.max(1, Math.round(buffer.sampleRate * SWAMP_LOUD.window))
  const loudness = []
  for (let i = 0; i + size <= data.length; i += size) {
    let sum = 0
    for (let j = i; j < i + size; j++) sum += data[j] * data[j]
    loudness.push(Math.sqrt(sum / size))
  }
  const most = Math.max(0, ...loudness)
  return loudness.map((l, n) => (most > 0 && l >= most * SWAMP_LOUD.share ? Math.max(0, n * SWAMP_LOUD.window - SWAMP_LOUD.lead) : -1)).filter(t => t >= 0)
}
//
// Where a slice `long` s long starts: before one of the recording's loud
// stretches, at random (anywhere, where none was found), so it ends
// within the recording.
//
function loudFrom(swamp, long) {
  const loud = swamp.loud
  const t = loud.length ? loud[Math.floor(Math.random() * loud.length)] : Math.random() * swamp.buffer.duration
  return Math.max(0, Math.min(t, swamp.buffer.duration - long))
}
//
// A slice of a recording: `long` s of it played from `from` s on at
// `rate`, lowpassed at `lp` Hz, `gain` loud — faded in and out (see
// SWAMP_CHEW) so it starts and stops without a click.
//
function swampSlice(inst, buffer, at, from, long, rate, lp, gain, side) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = rate
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = lp
  const g = ctx.createGain()
  const time = long / rate
  const fade = Math.min(SWAMP_CHEW.release, time * HALF)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(gain, at + Math.min(SWAMP_CHEW.attack, fade))
  g.gain.setValueAtTime(gain, at + time - fade)
  g.gain.linearRampToValueAtTime(0, at + time)
  src.connect(filter)
  filter.connect(g)
  g.connect(side.out)
  freeOnEnd(src, filter, g)
  src.start(at, from, long)
  src.stop(at + time)
}
//
// A value picked at random in a range [from, to].
//
function between([from, to]) {
  return from + Math.random() * (to - from)
}
//
// A chew of meat (see MASH).
//
function mash(inst, at, gain, side) {
  softBurst(inst, inst.white, at, 'lowpass', MASH.lp, MASH.q, MASH.time, gain * MASH.share, side)
  for (let i = 0; i < MASH.fibres; i++) burst(inst, at + Math.random() * MASH.spread, 'bandpass', MASH.fibreLp * (1 + Math.random()), MASH.fibreTime, gain * MASH.fibreShare, side)
  burst(inst, at + MASH.smack, 'lowpass', MASH.smackLp, MASH.smackTime, gain * MASH.smackShare, side)
}
function plip(inst, at, freq, gain, side) {
  const { ctx } = inst
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, at)
  osc.frequency.exponentialRampToValueAtTime(freq * BUBBLE_RISE, at + BUBBLE_TIME)
  g.gain.setValueAtTime(gain, at)
  g.gain.exponentialRampToValueAtTime(SILENT, at + BUBBLE_TIME * 2)
  osc.connect(g)
  g.connect(side.out)
  freeOnEnd(osc, g)
  osc.start(at)
  osc.stop(at + BUBBLE_TIME * 2)
}
//
// The rope's creak, `time` s of it (see ROPE): stick-slip clicks coming
// faster and faster, louder and louder.
//
function ropeBuffer(ctx, time) {
  const rate = ctx.sampleRate
  const length = Math.floor(rate * time)
  const buffer = ctx.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  const decay = Math.exp(-1 / (rate * ROPE.click))
  let t = 0
  while (t < time) {
    let v = ropeLoudness(t, time) * vary(ROPE.loudVary)
    for (let i = Math.floor(t * rate); i < length && v > CLICK_FLOOR; i++) {
      data[i] += v
      v *= decay
    }
    t += vary(ROPE.jitter) / (ROPE.rate[0] * Math.pow(ROPE.rate[1] / ROPE.rate[0], t / time))
  }
  return buffer
}
//
// How loud the rope's creak is `t` s into it, `time` s long (see ROPE).
//
function ropeLoudness(t, time) {
  const rise = ROPE.from + (1 - ROPE.from) * Math.pow(t / time, ROPE.swell)
  return rise * Math.min(1, t / ROPE.attack, (time - t) / ROPE.release)
}
function ready(inst) {
  return !inst.stopped && inst.ctx.state === 'running'
}
//
// Looping filtered noise (started at a random offset so layers sharing a
// buffer never line up), through a gain and a panner to the bus.
//
function noiseLayer(inst, buffer, type, freq, q, gain) {
  const { ctx } = inst
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const g = ctx.createGain()
  g.gain.value = gain
  const pan = ctx.createStereoPanner()
  src.connect(filter)
  filter.connect(g)
  g.connect(pan)
  pan.connect(inst.out)
  src.start(0, Math.random() * NOISE_SECONDS)
  return { filter, gain: g, pan, nodes: [src, filter, g, pan] }
}
//
// Stereo cave impulse: silence for the pre-delay, a few early reflections,
// then a noise tail decaying exponentially and losing its highs over time
// (each channel its own noise, so the tail is wide).
//
function reverbImpulse(ctx) {
  const rate = ctx.sampleRate
  const length = Math.floor(rate * REVERB_SECONDS)
  const pre = Math.floor(rate * REVERB_PREDELAY)
  const buffer = ctx.createBuffer(STEREO, length, rate)
  for (let ch = 0; ch < STEREO; ch++) {
    const data = buffer.getChannelData(ch)
    let low = 0
    for (let i = pre; i < length; i++) {
      const t = (i - pre) / (length - pre)
      const damp = REVERB_DAMP_START + (REVERB_DAMP_END - REVERB_DAMP_START) * t
      low += damp * ((Math.random() * 2 - 1) - low)
      data[i] = low * Math.exp(-t * REVERB_SECONDS * REVERB_DECAY)
    }
    for (let e = 0; e < REVERB_EARLY; e++) {
      const at = pre + Math.floor(rate * (REVERB_EARLY_FROM + Math.random() * REVERB_EARLY_RANGE))
      data[at] += (Math.random() * 2 - 1) * REVERB_EARLY_GAIN
    }
  }
  return buffer
}
//
// White noise, or brown noise (integrated white) for the low layers.
//
function noiseBuffer(ctx, brown) {
  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + BROWN_LEAK * white) / (1 + BROWN_LEAK)
    data[i] = brown ? last * BROWN_GAIN : white
  }
  return buffer
}
//
// Whether the lake hall's floor lies between the hero at `ear` and (x, y):
// the one in the hall over it, the other under it.
//
function throughSoil(ear, x, y) {
  return inHall(x, y) !== inHall(ear.x, ear.y)
}
//
// Whether a point lies over the lake hall's floor (in the hall), where
// that floor runs. Asked many times a frame: its underside is worked out once
// a px of its length.
//
function inHall(x, y) {
  const hall = hallFloor.platform ??= Layout.PLATFORMS.find(p => p.id === Layout.START_PLATFORM)
  if (!(x >= hall.x1 && x <= hall.x2)) return false
  const { undersides } = hallFloor
  const at = Math.round(x)
  undersides.has(at) || undersides.set(at, Platform.undersideAt(hall, at))
  return y < undersides.get(at)
}
//
// How loud a falling drop at (x, y) is heard: by its own reach (DRIP_HEAR),
// whatever the screen shows — the drops are the cave's far voice, heard
// from any place in it —, less of it through the lake hall's floor
// (DRIP_THROUGH_SOIL).
//
function dripNear(ear, x, y) {
  const near = Hearing.nearBy(ear, x, y, DRIP_HEAR)
  return near > 0 && throughSoil(ear, x, y) ? near * DRIP_THROUGH_SOIL : near
}
