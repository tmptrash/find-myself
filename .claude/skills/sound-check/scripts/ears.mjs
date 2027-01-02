//
// Every sound that has a place, really played and measured in both ears:
//   node ears.mjs [part of a name]
// The sound modules are loaded with no game round them, their audio context an offline one (rendered far faster than it
// sounds), each after a moment of silence for the one before it to die away. The listener stands in the middle of a screen of a known size. Each sound taking `x` is played right by his left and
// right, far off, and past the screen; its loudness comes from the game's own rule (hearing.js) each time. Told for each: whether it is louder in the ear on its side,
// quieter far off, and silent past the screen (on a desktop; PHONE=1: a phone, where it may be heard a little past it).
//
import * as Kit from '../../game-test/scripts/kit.mjs'
const ONLY = process.argv[2] ?? ''
const isPhone = Boolean(process.env.PHONE)
const SIDE_LEAST = 1.15
const FAR_MOST = 0.85
const SILENT = 1e-6
const ASKS = { width: 1000, height: 600 }
//
// Asked to be heard from afar, past the screen too: the name and why. They still have to be quieter the farther off.
//
const AFAR = new Map([['playSeenDrop', 'the cave\'s falling drops are heard all over it (DRIP_HEAR)']])

await Kit.run(async page => {
  await page.setRequestInterception(true)
  page.on('request', request => (request.url().endsWith('/blank') ? request.respond({ contentType: 'text/html', body: '<!DOCTYPE html><title>ears</title>' }) : request.continue()))
  await page.goto(`http://localhost:${Kit.WORK_PORT}/blank`)
  const rows = await page.evaluate(measure, ONLY)
  const told = rows.map(row => ({ ...row, faults: faultsOf(row) }))
  const width = Math.max(...told.map(({ name }) => name.length))
  Kit.say(`${isPhone ? 'phone' : 'desktop'}; L/R by his left, R/L by his right, far off against near, past the screen against near`)
  told.forEach(({ name, error, left, right, far, past, faults }) => Kit.say(`${faults.length ? 'XX' : 'ok'} ${name.padEnd(width)} ${error ?? [ratio(left[0], left[1]), ratio(right[1], right[0]), ratio(sum(far), sum(right)), ratio(sum(past), sum(right))].map(one => one.toFixed(2).padStart(8)).join(' ')}  ${faults.join('; ')}`))
  AFAR.forEach((why, name) => Kit.say(`   ${name}: heard from afar on purpose: ${why}`))
  Kit.say(`-- ${told.length} sounds, ${told.filter(({ faults }) => faults.length).length} at fault`)
}, { view: isPhone ? Kit.PORTRAIT : ASKS, tries: 2 })

function faultsOf({ name, error, left, right, far, past }) {
  if (error) return ['not played']
  if (sum(left) < SILENT || sum(right) < SILENT) return ['silent by him']
  return [
    ratio(left[0], left[1]) < SIDE_LEAST && 'not to the left',
    ratio(right[1], right[0]) < SIDE_LEAST && 'not to the right',
    sum(far) > sum(right) * (AFAR.has(name) ? 1 : FAR_MOST) - SILENT && 'no quieter far off',
    !isPhone && !AFAR.has(name) && sum(past) > SILENT && 'heard past the screen',
    AFAR.has(name) && sum(past) > sum(far) - SILENT && 'no quieter past the screen'
  ].filter(Boolean)
}
function sum([l, r]) {
  return Math.hypot(l, r)
}
function ratio(one, other) {
  return one / Math.max(other, 1e-9)
}
//
// In the page. A sound is played ROUNDS times over a case: many are drawn by lot, now softer, now louder; each case begins with the same luck (SEED), so that two cases differ by the place alone. The listener is far from any level, where no soil lies between him and a sound. SLOT s a case; a voice kept for good (set…) is told where it is often, as by the game's frames, and let go after HELD of it.
//
async function measure(only) {
  const RATE = 24000
  const SLOT = 2.5
  const HELD = 1
  const TELLS = 0.05
  const ROUNDS = 8
  const SEED = 20270101
  const BLOCK = 128
  const WARM = 3
  const EAR = { x: -50000, y: 500, view: { left: -51000, top: 0, right: -49000, bottom: 1000 } }
  const CASES = [['rest', null], ['past', EAR.x + 1150], ['left', EAR.x - 300], ['right', EAR.x + 300], ['far', EAR.x + 750]]
  const REACH = 1400
  let ctx = null
  let seconds = 1
  let started = null
  const Offline = window.OfflineAudioContext
  window.AudioContext = window.webkitAudioContext = function () {
    ctx = new Offline(2, RATE * seconds, RATE)
    started = { suspend: ctx.suspend.bind(ctx), resume: ctx.resume.bind(ctx) }
    ctx.suspend = ctx.resume = () => Promise.resolve()
    Object.defineProperty(ctx, 'state', { get: () => 'running' })
    return ctx
  }
  const [Sound, Cave, Hearing, Song] = await Promise.all(['/src/utils/sound.js', '/src/sections/cave/utils/cave-sound.js', '/src/utils/hearing.js', '/src/utils/bird-song.js'].map(url => import(url)))
  const placed = [[Sound, 'sound'], [Cave, 'cave']].flatMap(([module, of]) => Object.entries(module).filter(([name, one]) => /^(play|set)[A-Z]/.test(name) && typeof one === 'function')
    .map(([name, one]) => ({ name, one, of, params: paramsOf(one) }))).filter(({ name, params }) => params.includes('x') && name.includes(only))
  const jobs = placed.flatMap(sound => CASES.map(([at, x]) => ({ sound, at, x })))
  seconds = Math.ceil(WARM + jobs.length * SLOT)
  const sfx = Sound.create()
  const insts = { sound: sfx, cave: Cave.create(sfx) }
  Sound.prepareForest(sfx)
  Sound.setEar(sfx, EAR, EAR.view)
  Cave.hearFrom(insts.cave, EAR)
  await new Promise(resolve => setTimeout(resolve, 1500))
  const errors = new Map()
  const stop = (time, act) => started.suspend(Math.round(time * RATE / BLOCK) * BLOCK / RATE).then(() => {
    try {
      act()
    } catch (e) {
      errors.set(act.sound, e.message)
    }
    return started.resume()
  })
  jobs.forEach(({ sound, x }, i) => {
    if (x === null) return
    const from = WARM + i * SLOT
    const near = Hearing.nearOf(EAR, x, EAR.y, REACH)
    const isKept = sound.name.startsWith('set')
    const times = Array.from({ length: isKept ? HELD / TELLS : ROUNDS }, (_, n) => n * (isKept ? TELLS : HELD / ROUNDS))
    stop(from - TELLS, luck)
    times.forEach(after => stop(from + after, tell(sound, x, near)))
    isKept && stop(from + HELD, tell(sound, x, 0))
  })
  const buffer = await ctx.startRendering()
  const [l, r] = [buffer.getChannelData(0), buffer.getChannelData(1)]
  return placed.map(sound => ({
    name: sound.name,
    error: errors.get(sound.name),
    ...Object.fromEntries(jobs.map((job, i) => [job, i]).filter(([job]) => job.sound === sound).map(([job, i]) => [job.at, [l, r].map(data => loudOf(data, WARM + i * SLOT))]))
  }))
  function luck() {
    let at = SEED
    Math.random = () => {
      at = (at + 0x6D2B79F5) | 0
      let mixed = Math.imul(at ^ (at >>> 15), 1 | at)
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
    }
  }
  function paramsOf(one) {
    const text = one.toString()
    return text.slice(text.indexOf('(') + 1, text.indexOf(') {')).split(',').map(param => param.trim().split(/\s*=/)[0])
  }
  function tell(sound, x, near) {
    const values = { inst: insts[sound.of], instance: insts[sound.of], x, near, volume: near, loud: near, y: EAR.y, ear: EAR, i: 0, r: 4, time: HELD, strength: 1, speed: 120, run: 0.5, rate: 1, dull: 0, chew: false, last: true, isOut: true, squash: true, song: Song.create(Song.voiceOf(0)), tone: undefined }
    const act = () => sound.one(...sound.params.map(name => values[name]))
    act.sound = sound.name
    return act
  }
  function loudOf(data, from) {
    let sum = 0
    const at = Math.round(from * RATE)
    const size = Math.round(SLOT * RATE * 0.9)
    for (let i = at; i < at + size; i++) sum += data[i] * data[i]
    return Math.sqrt(sum / size)
  }
}
