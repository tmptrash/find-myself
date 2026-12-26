//
// The song of a small bird (components/tree-birds.js): notes told once (create), then both played (play) and seen: the beak
// goes by the same notes (openAt). A song is a few phrases, each of one kind (PHRASES) sung a little differently by every
// bird (`voice`: its own pitch): short falling tweets, rising peeps, a quick trill, a long arched whistle. A call is a tweet or two.
//
// A note: `at` and `lasts` (s), its pitch from … mid … to (Hz), how wide the beak opens for it (0 … 1). A phrase: how many notes,
// how long each is and the gap after it, its pitch at the three points by the voice's, `drop` what each next note is lower by.
//
const PHRASES = [
  { name: 'tweets', notes: [2, 4], lasts: [0.07, 0.11], gap: [0.06, 0.1], pitch: [1.35, 1.12, 0.86], drop: 0.03, wide: 0.85 },
  { name: 'peeps', notes: [2, 3], lasts: [0.09, 0.13], gap: [0.08, 0.13], pitch: [0.88, 1, 1.2], drop: -0.04, wide: 0.75 },
  { name: 'trill', notes: [8, 14], lasts: [0.038, 0.046], gap: [0.022, 0.028], pitch: [1.16, 1.24, 1], drop: 0.008, wide: 0.6 },
  { name: 'whistle', notes: [1, 2], lasts: [0.2, 0.32], gap: [0.09, 0.14], pitch: [0.94, 1.1, 0.98], drop: 0.1, wide: 1 }
]
const CALL = { name: 'call', notes: [1, 2], lasts: [0.06, 0.08], gap: [0.07, 0.09], pitch: [1.42, 1.2, 0.95], drop: 0.05, wide: 0.9 }
const PHRASE_COUNT = [2, 4]
const PHRASE_GAP = [0.14, 0.32]
const PITCH_STRAY = 0.03
//
// How it sounds: nearly a pure whistle (PARTIALS: its overtones), each note swelling and dying away in EDGE s (no more than a
// third of it). Farther off the high of it is lost: `dull` 1 leaves nothing over DULL Hz.
//
const PARTIALS = [0, 1, 0.1, 0.035]
const EDGE = 0.014
const START_IN = 0.02
const CLEAR = 14000
const DULL = 3600
const LET_GO = 0.03
const SILENT = 0.0001
const waves = new WeakMap()

/**
 * Makes up a song.
 * @param {number} voice - The bird's own pitch (Hz)
 * @param {boolean} [isCall=false] - A short call only
 * @returns {{notes: Array<Object>, lasts: number}} Song
 */
export function create(voice, isCall = false) {
  const notes = []
  const phrases = isCall ? [CALL] : Array.from({ length: wholeOf(PHRASE_COUNT) }, () => PHRASES[Math.floor(Math.random() * PHRASES.length)])
  let at = 0
  phrases.forEach(phrase => {
    const count = wholeOf(phrase.notes)
    const lasts = between(phrase.lasts)
    const gap = between(phrase.gap)
    for (let i = 0; i < count; i++) {
      const pitch = voice * (1 - phrase.drop * i) * (1 + (Math.random() - 0.5) * 2 * PITCH_STRAY)
      const [from, mid, to] = phrase.pitch.map(share => share * pitch)
      notes.push({ at, lasts, from, mid, to, wide: phrase.wide })
      at += lasts + gap
    }
    at += between(PHRASE_GAP)
  })
  const last = notes[notes.length - 1]
  return { notes, lasts: last.at + last.lasts }
}

/**
 * How wide the beak is open at a moment of the song.
 * @param {{notes: Array<Object>}} song - create()'s
 * @param {number} t - Seconds since it began
 * @returns {number} 0 … 1
 */
export function openAt({ notes }, t) {
  for (const { at, lasts, wide } of notes) {
    if (t >= at && t < at + lasts) return wide * Math.sqrt(Math.sin((t - at) / lasts * Math.PI))
  }
  return 0
}

/**
 * Plays a song.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioNode} out - Where it is let out
 * @param {{notes: Array<Object>, lasts: number}} song - create()'s
 * @param {number} loud - Its loudest (gain)
 * @param {number} dull - How far off it is: 0 … 1
 * @returns {() => void} Breaks it off
 */
export function play(ctx, out, { notes, lasts }, loud, dull) {
  const start = ctx.currentTime + START_IN
  const voice = ctx.createOscillator()
  const swell = ctx.createGain()
  const air = ctx.createBiquadFilter()
  const fader = ctx.createGain()
  voice.setPeriodicWave(waveOf(ctx))
  air.type = 'lowpass'
  air.frequency.value = CLEAR * (DULL / CLEAR) ** dull
  swell.gain.setValueAtTime(0, ctx.currentTime)
  notes.forEach(note => writeNote(voice.frequency, swell.gain, note, start + note.at, loud))
  voice.connect(swell).connect(air).connect(fader).connect(out)
  voice.onended = () => fader.disconnect()
  voice.start(start)
  voice.stop(start + lasts + LET_GO)
  return () => {
    const now = ctx.currentTime
    if (now > start + lasts) return
    fader.gain.setTargetAtTime(SILENT, now, LET_GO)
    voice.stop(now + LET_GO * 6)
  }
}
function writeNote(pitch, gain, { lasts, from, mid, to }, at, loud) {
  const edge = Math.min(EDGE, lasts / 3)
  pitch.setValueAtTime(from, at)
  pitch.exponentialRampToValueAtTime(mid, at + lasts / 2)
  pitch.exponentialRampToValueAtTime(to, at + lasts)
  gain.setValueAtTime(0, at)
  gain.linearRampToValueAtTime(loud, at + edge)
  gain.setValueAtTime(loud, at + lasts - edge)
  gain.linearRampToValueAtTime(0, at + lasts)
}
function waveOf(ctx) {
  if (!waves.has(ctx)) waves.set(ctx, ctx.createPeriodicWave(new Float32Array(PARTIALS.length), Float32Array.from(PARTIALS)))
  return waves.get(ctx)
}
function between([from, to]) {
  return from + Math.random() * (to - from)
}
function wholeOf([from, to]) {
  return from + Math.floor(Math.random() * (to - from + 1))
}
