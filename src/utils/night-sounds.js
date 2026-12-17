import { freeOnEnd } from './audio-free.js'
import { isProceduralMuted } from './sound.js'
//
// The night's sounds round the ready screen (ready.js), made of the one
// audio context (sound.js): crickets singing on all along and now and
// then an owl hooting far off.
//
// The crickets: CRICKETS.voices of them, each its own steady tone (`freq`
// Hz, dropping `drop` of it over every pulse, as a cricket's wing stroke
// does), its own place left or right (`pan`) and distance (`gain`: near
// ones louder; a near one's tone carries its 2nd and 3rd harmonics,
// `harmonics` of it, a far one's is a pure sine — the air takes the high
// ones). Each sings in chirps — `pulses` pulses of `pulse` s, `gap` s apart
// (`attack` s in, `release` s out; the first `first` as loud, each chirp
// `sway` of its loudness louder or softer) —, one every `period` s (each
// `jitter` of that sooner or later), in bouts of `bout` s with rests of
// `rest` s between; `trill.share` of them sing long trills instead
// (`trill.pulses` pulses every `trill.period` s). Behind them the many too
// far to tell apart (`chorus`): noise through narrow bands round their
// tones (`bands` Hz, `q`), `gain` loud, each swelling and fading by `depth`
// of it at its own slow `hz`. None of their nodes is made per chirp: every
// voice keeps its own oscillator and gain, its chirps written ahead onto
// the gain's timeline (CRICKETS.ahead s ahead, onUpdate) — a sound made of
// a few nodes for all the night, none left over for the collector.
//
const CRICKETS = {
  voices: 15,
  freq: [4200, 5400],
  drop: 0.02,
  pan: 0.95,
  gain: [0.004, 0.018],
  harmonics: [0.12, 0.04],
  pulses: [3, 5],
  pulse: 0.02,
  gap: 0.013,
  attack: 0.004,
  release: 0.009,
  first: 0.6,
  sway: 0.15,
  period: [0.32, 0.6],
  jitter: 0.07,
  bout: [8, 22],
  rest: [0.5, 4],
  trill: { share: 0.25, pulses: [14, 34], period: [1.6, 3.4] },
  chorus: { bands: [4500, 5100], q: 9, gain: 0.03, depth: 0.45, hz: [0.07, 0.19] },
  ahead: 0.6,
  start: 0.2
}
//
// The owl: a tawny owl's call from far off — a long hoot (`first`: `len`
// s, its pitch from `from` through `peak` to `to` Hz), a pause of `pause`
// s, a short `hu` (`len` s at `f` Hz, `after` s before what follows) and a
// long quavering hoot (`last`: `len` s, from `from` down to `to` Hz,
// trembling `tremolo` of its loudness at `hz`). Each note a sine with its
// octave (OWL.octave of it), its breath (noise through a band round its
// pitch, OWL.breath of it), swelling in over `attack` s and dying away
// over `release` s; all of it through a low pass (OWL.far Hz: far off),
// `gain` loud, and an echo of the wood (OWL.echo: `delay` s, `feedback`
// of it back, `tone` Hz low pass, `gain` of it heard). Its nodes freed
// once its notes have sounded.
//
const OWL = {
  gain: 0.16,
  octave: 0.14,
  breath: 0.06,
  breathQ: 6,
  attack: 0.09,
  release: 0.22,
  far: 1500,
  first: { len: 0.85, from: 365, peak: 395, to: 352 },
  pause: 2.6,
  hu: { len: 0.16, f: 372, after: 0.32 },
  last: { len: 1.35, from: 388, to: 338, tremolo: 0.55, hz: 10 },
  echo: { delay: 0.27, feedback: 0.3, tone: 900, gain: 0.35, tail: 2 },
  tail: 0.2
}
const NOISE_SEC = 2
const NEAR_POW = 1.5
const SILENT = 0.0001
const OCTAVE = 2
const HALF = 0.5

/**
 * Starts the night's sounds on a sound instance's audio context: the
 * crickets' voices made and set going (silent till their first chirps).
 * @param {Object} sound - Sound instance (sound.js create)
 * @returns {Object} Night sounds inst
 */
export function create(sound) {
  const ctx = sound.audioContext
  const master = ctx.createGain()
  master.connect(ctx.destination)
  const now = ctx.currentTime
  const noise = noiseBuffer(ctx)
  const inst = { ctx, master, voices: [], noise, chorus: createChorus(ctx, master, noise, now), stopped: false }
  for (let i = 0; i < CRICKETS.voices; i++) inst.voices.push(createVoice(ctx, master, now))
  return inst
}

/**
 * Writes the crickets' chirps ahead on their timelines (see CRICKETS);
 * the procedural sounds muted, they are silent. Call once per frame (or
 * on a timer while the scene's frames are gone).
 * @param {Object} inst - Night sounds inst
 */
export function onUpdate(inst) {
  if (inst.stopped) return
  inst.master.gain.value = isProceduralMuted() ? 0 : 1
  const until = inst.ctx.currentTime + CRICKETS.ahead
  inst.voices.forEach(voice => singUntil(voice, until))
}

/**
 * An owl's call from far off (see OWL).
 * @param {Object} inst - Night sounds inst
 */
export function playOwl(inst) {
  if (inst.stopped || isProceduralMuted() || inst.ctx.state !== 'running') return
  const ctx = inst.ctx
  const t0 = ctx.currentTime
  const out = owlOut(ctx, inst.master, t0)
  const first = OWL.first
  hoot(ctx, inst.noise, out, t0, first.len, [[0, first.from], [HALF, first.peak], [1, first.to]], null)
  const hu = t0 + first.len + OWL.pause
  hoot(ctx, inst.noise, out, hu, OWL.hu.len, [[0, OWL.hu.f], [1, OWL.hu.f]], null)
  const last = hu + OWL.hu.len + OWL.hu.after
  hoot(ctx, inst.noise, out, last, OWL.last.len, [[0, OWL.last.from], [1, OWL.last.to]], OWL.last)
}

/**
 * Stops the night's sounds for good: the crickets' voices stopped and
 * every node of them taken out.
 * @param {Object} inst - Night sounds inst
 */
export function stop(inst) {
  if (inst.stopped) return
  inst.stopped = true
  inst.voices.forEach(voice => {
    voice.osc.stop()
    voice.osc.disconnect()
    voice.gain.disconnect()
    voice.pan.disconnect()
  })
  inst.chorus.forEach(node => {
    node.stop?.()
    node.disconnect()
  })
  inst.master.disconnect()
}
//
// One cricket (see CRICKETS): its tone (its harmonics by how near it is),
// its gain (silent between its pulses) and its place; a chirper or a
// triller; its first chirp a moment off.
//
function createVoice(ctx, master, now) {
  const freq = between(CRICKETS.freq)
  const near = Math.random() ** NEAR_POW
  const [second, third] = CRICKETS.harmonics
  const osc = ctx.createOscillator()
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, second * near, third * near]), { disableNormalization: true }))
  osc.frequency.value = freq
  const gain = ctx.createGain()
  gain.gain.value = 0
  const pan = ctx.createStereoPanner()
  pan.pan.value = (Math.random() * 2 - 1) * CRICKETS.pan
  osc.connect(gain)
  gain.connect(pan)
  pan.connect(master)
  osc.start(now)
  const trill = Math.random() < CRICKETS.trill.share
  const song = trill ? CRICKETS.trill : CRICKETS
  const [quiet, loud] = CRICKETS.gain
  const next = now + CRICKETS.start + Math.random() * song.period[1]
  return { osc, gain, pan, freq, pulses: song.pulses, loud: quiet + near * (loud - quiet), period: between(song.period), next, boutEnd: next + between(CRICKETS.bout) }
}
//
// The far chorus (see CRICKETS.chorus): a looped noise through each band,
// its gain swelling and fading by a slow sine of its own. Its nodes, to be
// stopped and taken out with the night.
//
function createChorus(ctx, master, noise, now) {
  const chorus = CRICKETS.chorus
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  source.start(now)
  const nodes = [source]
  chorus.bands.forEach(f => {
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = f
    band.Q.value = chorus.q
    const gain = ctx.createGain()
    gain.gain.value = chorus.gain * (1 - chorus.depth)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = between(chorus.hz)
    const depth = ctx.createGain()
    depth.gain.value = chorus.gain * chorus.depth
    lfo.connect(depth)
    depth.connect(gain.gain)
    lfo.start(now)
    source.connect(band)
    band.connect(gain)
    gain.connect(master)
    nodes.push(band, gain, lfo, depth)
  })
  return nodes
}
//
// A cricket's chirps written on its timeline up to `until` (its bouts and
// rests in turn).
//
function singUntil(voice, until) {
  while (voice.next < until) {
    if (voice.next > voice.boutEnd) {
      voice.next += between(CRICKETS.rest)
      voice.boutEnd = voice.next + between(CRICKETS.bout)
      continue
    }
    chirp(voice, voice.next)
    voice.next += voice.period * (1 + (Math.random() * 2 - 1) * CRICKETS.jitter)
  }
}
//
// One chirp from t: its pulses on the gain (the first softer, the chirp
// a little louder or softer than the last), each pulse's pitch falling.
//
function chirp(voice, t) {
  const pulses = Math.round(between(voice.pulses))
  const loud = voice.loud * (1 + (Math.random() * 2 - 1) * CRICKETS.sway)
  const g = voice.gain.gain
  const f = voice.osc.frequency
  for (let i = 0; i < pulses; i++) {
    const at = t + i * (CRICKETS.pulse + CRICKETS.gap)
    const end = at + CRICKETS.pulse
    const peak = i ? loud : loud * CRICKETS.first
    g.setValueAtTime(0, at)
    g.linearRampToValueAtTime(peak, at + CRICKETS.attack)
    g.setValueAtTime(peak, end - CRICKETS.release)
    g.linearRampToValueAtTime(0, end)
    f.setValueAtTime(voice.freq, at)
    f.linearRampToValueAtTime(voice.freq * (1 - CRICKETS.drop), end)
  }
}
//
// Where an owl's call goes (see OWL): a low pass, its loudness, and the
// wood's echo off it — freed once the call is over (a silent source
// standing in for the call's own end).
//
function owlOut(ctx, master, t0) {
  const far = ctx.createBiquadFilter()
  far.type = 'lowpass'
  far.frequency.value = OWL.far
  const gain = ctx.createGain()
  gain.gain.value = OWL.gain
  const delay = ctx.createDelay(1)
  delay.delayTime.value = OWL.echo.delay
  const feedback = ctx.createGain()
  feedback.gain.value = OWL.echo.feedback
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = OWL.echo.tone
  const echo = ctx.createGain()
  echo.gain.value = OWL.echo.gain
  far.connect(gain)
  gain.connect(master)
  gain.connect(delay)
  delay.connect(tone)
  tone.connect(feedback)
  feedback.connect(delay)
  tone.connect(echo)
  echo.connect(master)
  const clock = ctx.createConstantSource()
  clock.offset.value = 0
  clock.connect(far)
  clock.start(t0)
  const total = OWL.first.len + OWL.pause + OWL.hu.len + OWL.hu.after + OWL.last.len + OWL.echo.tail
  clock.stop(t0 + total)
  freeOnEnd(clock, far, gain, delay, feedback, tone, echo)
  return far
}
//
// One note of the owl's (see OWL): its sine and octave following its
// pitch line ([share of its length, Hz] points), its breath, its swell in
// and dying away — trembling as `quaver` says (none: steady).
//
function hoot(ctx, noise, out, t, len, pitch, quaver) {
  const env = ctx.createGain()
  env.gain.setValueAtTime(SILENT, t)
  env.gain.exponentialRampToValueAtTime(1, t + OWL.attack)
  env.gain.setValueAtTime(1, t + len - OWL.release)
  env.gain.exponentialRampToValueAtTime(SILENT, t + len)
  const shake = quaver ? tremolo(ctx, t, len, quaver) : null
  const tail = shake ? shake.gain : env
  shake && env.connect(shake.gain)
  tail.connect(out)
  const end = t + len + OWL.tail
  const base = ctx.createOscillator()
  base.type = 'sine'
  const octave = ctx.createOscillator()
  octave.type = 'sine'
  base.frequency.setValueAtTime(pitch[0][1], t)
  octave.frequency.setValueAtTime(pitch[0][1] * OCTAVE, t)
  pitch.slice(1).forEach(([u, f]) => {
    base.frequency.linearRampToValueAtTime(f, t + u * len)
    octave.frequency.linearRampToValueAtTime(f * OCTAVE, t + u * len)
  })
  const octaveGain = ctx.createGain()
  octaveGain.gain.value = OWL.octave
  base.connect(env)
  octave.connect(octaveGain)
  octaveGain.connect(env)
  const breath = ctx.createBufferSource()
  breath.buffer = noise
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = pitch[0][1]
  band.Q.value = OWL.breathQ
  const breathGain = ctx.createGain()
  breathGain.gain.value = OWL.breath
  breath.connect(band)
  band.connect(breathGain)
  breathGain.connect(env)
  base.start(t)
  octave.start(t)
  breath.start(t)
  base.stop(end)
  octave.stop(end)
  breath.stop(end)
  freeOnEnd(base, env, ...(shake ? [shake.gain, shake.lfo, shake.depth] : []))
  freeOnEnd(octave, octaveGain)
  freeOnEnd(breath, band, breathGain)
}
//
// A trembling gain over a note (see OWL.last): an LFO at `hz` moving it
// `tremolo` of the way down and back.
//
function tremolo(ctx, t, len, quaver) {
  const gain = ctx.createGain()
  gain.gain.value = 1 - quaver.tremolo * HALF
  const lfo = ctx.createOscillator()
  lfo.frequency.value = quaver.hz
  const depth = ctx.createGain()
  depth.gain.value = quaver.tremolo * HALF
  lfo.connect(depth)
  depth.connect(gain.gain)
  lfo.start(t)
  lfo.stop(t + len + OWL.tail)
  return { gain, lfo, depth }
}
//
// White noise, NOISE_SEC s of it (the crickets' far chorus, the owl's
// breath), once per night.
//
function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * NOISE_SEC), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}
function between([from, to]) {
  return from + Math.random() * (to - from)
}
