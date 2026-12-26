//
// The song of a small bird (components/tree-birds.js): notes told once (create), then both played (play) and seen: the beak
// goes by the same notes (openAt). A song is a few phrases, each of one kind (PHRASES) sung a little differently by every
// bird: short falling tweets, rising peeps, a quick trill, a long arched whistle. A call is a tweet or two.
//
// No two birds sound alike: each keeps a voice of its own (voiceOf) — VOICE: its pitch (Hz), its pace (how long its notes last, of
// the usual), how far its notes slide (of the usual), its overtones (the second … fourth, of the ground tone: from a pure flute to
// a reed), a quiver in the note (`hz` a second, `deep` of its pitch; one bird in 1 / `odds` has it) and FAVOURITE phrases of the four, sung
// FAVOURITE.odds of the time.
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
const PITCH_STRAY = 0.02
const VOICE = { pitch: [2500, 4900], pace: [0.78, 1.35], slide: [0.55, 1.5], second: [0, 0.55], third: [0, 0.4], fourth: [0, 0.18], quiver: { odds: 0.45, hz: [19, 34], deep: [0.015, 0.05] } }
const FAVOURITE = { count: 2, odds: 0.8 }
//
// The voices of birds one after another lie far apart in every one of these: each goes on by its own share of the range.
//
const STRIDES = { pitch: 0.618, pace: 0.7549, slide: 0.5698, second: 0.4503, third: 0.8192, fourth: 0.6711, hz: 0.5497, deep: 0.3027, quiver: 0.4142, phrase: 0.3819 }
//
// How it sounds: a whistle with the bird's own overtones, each note swelling and dying away in EDGE s (no more than a
// third of it). Farther off the high of it is lost: `dull` 1 leaves nothing over DULL Hz.
//
const EDGE = 0.014
const START_IN = 0.02
const CLEAR = 14000
const DULL = 3600
const LET_GO = 0.03
const SILENT = 0.0001
const waves = new WeakMap()

/**
 * A bird's own voice.
 * @param {number} n - Which bird it is (0, 1, …): voices next to each other differ the most
 * @param {number} [start=0] - Where the voices begin: another start, other voices
 * @returns {Object} Voice inst
 */
export function voiceOf(n, start = 0) {
  const at = name => (start + n * STRIDES[name]) % 1
  const own = (name, [from, to]) => from + (to - from) * at(name)
  const { quiver } = VOICE
  const first = Math.floor(at('phrase') * PHRASES.length)
  return {
    pitch: VOICE.pitch[0] * (VOICE.pitch[1] / VOICE.pitch[0]) ** at('pitch'),
    pace: own('pace', VOICE.pace),
    slide: own('slide', VOICE.slide),
    partials: [0, 1, own('second', VOICE.second), own('third', VOICE.third), own('fourth', VOICE.fourth)],
    quiver: at('quiver') < quiver.odds ? { hz: own('hz', quiver.hz), deep: own('deep', quiver.deep) } : null,
    favourites: Array.from({ length: FAVOURITE.count }, (_, i) => PHRASES[(first + i * (1 + n % FAVOURITE.count)) % PHRASES.length])
  }
}

/**
 * Makes up a song.
 * @param {Object} voice - The bird's own voice (voiceOf)
 * @param {boolean} [isCall=false] - A short call only
 * @returns {{voice: Object, notes: Array<Object>, lasts: number}} Song
 */
export function create(voice, isCall = false) {
  const notes = []
  const phrases = isCall ? [CALL] : Array.from({ length: wholeOf(PHRASE_COUNT) }, () => phraseOf(voice))
  let at = 0
  phrases.forEach(phrase => {
    const count = wholeOf(phrase.notes)
    const lasts = between(phrase.lasts) * voice.pace
    const gap = between(phrase.gap) * voice.pace
    for (let i = 0; i < count; i++) {
      const pitch = voice.pitch * (1 - phrase.drop * i) * (1 + (Math.random() - 0.5) * 2 * PITCH_STRAY)
      const [from, mid, to] = phrase.pitch.map(share => share ** voice.slide * pitch)
      notes.push({ at, lasts, from, mid, to, wide: phrase.wide })
      at += lasts + gap
    }
    at += between(PHRASE_GAP)
  })
  const last = notes[notes.length - 1]
  return { voice, notes, lasts: last.at + last.lasts }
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
 * @param {{voice: Object, notes: Array<Object>, lasts: number}} song - create()'s
 * @param {number} loud - Its loudest (gain)
 * @param {number} dull - How far off it is: 0 … 1
 * @returns {() => void} Breaks it off
 */
export function play(ctx, out, { voice: own, notes, lasts }, loud, dull) {
  const start = ctx.currentTime + START_IN
  const voice = ctx.createOscillator()
  const swell = ctx.createGain()
  const air = ctx.createBiquadFilter()
  const fader = ctx.createGain()
  voice.setPeriodicWave(waveOf(ctx, own))
  air.type = 'lowpass'
  air.frequency.value = CLEAR * (DULL / CLEAR) ** dull
  swell.gain.setValueAtTime(0, ctx.currentTime)
  notes.forEach(note => writeNote(voice.frequency, swell.gain, note, start + note.at, loud))
  voice.connect(swell).connect(air).connect(fader).connect(out)
  voice.onended = () => fader.disconnect()
  own.quiver && addQuiver(ctx, voice, own, start, start + lasts + LET_GO)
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
//
// The quiver: a slow tone on the note's own pitch.
//
function addQuiver(ctx, note, { pitch, quiver }, start, end) {
  const shake = ctx.createOscillator()
  const deep = ctx.createGain()
  shake.frequency.value = quiver.hz
  deep.gain.value = pitch * quiver.deep
  shake.connect(deep).connect(note.frequency)
  shake.start(start)
  shake.stop(end)
}
//
// A voice's wave, made once a voice.
//
function waveOf(ctx, voice) {
  const kept = waves.get(voice)
  if (kept?.ctx === ctx) return kept.wave
  const wave = ctx.createPeriodicWave(new Float32Array(voice.partials.length), Float32Array.from(voice.partials))
  waves.set(voice, { ctx, wave })
  return wave
}
function phraseOf({ favourites }) {
  const from = Math.random() < FAVOURITE.odds ? favourites : PHRASES
  return from[Math.floor(Math.random() * from.length)]
}
function between([from, to]) {
  return from + Math.random() * (to - from)
}
function wholeOf([from, to]) {
  return from + Math.floor(Math.random() * (to - from + 1))
}
