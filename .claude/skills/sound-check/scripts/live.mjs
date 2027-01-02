//
// The levels listened to as they are played:
//   node live.mjs [scene] [seconds of the game]
// Every sound begun is followed through the audio graph to the way out: which function began it, whether it went through a panner (a side) or straight out (the middle).
// The listener is then set against the screen: what is heard a little inside each edge of it and past it, by the level's own listener and view and the rule every sound has by default (not the drops', asked to be heard from afar: ears.mjs).
// The hero runs to and fro meanwhile, so that the animals about him are met.
//
import * as Kit from '../../game-test/scripts/kit.mjs'
const scene = process.argv[2] ?? Kit.FOREST
const LASTS = +(process.argv[3] ?? 40)
const PACE = 2
const TURN = 4000
//
// Begun in the middle on purpose: the hero, the page, the air of a level. One that is not here and never came from a side is marked ??: it has lost its side, or was each time right by him (that goes out in the middle too).
//
const MIDDLE = /^(playLandSound|playJumpSound|playStepSound|playStoneStep|playWaterStepsOnce|playHeroExhale|playGentleLifeSound|playSparkBurst|playLanternBounce|playHero\w+|playTake|startDrowning|playFlower\w+|playVineStretch|playStalkEyeHmph|playMenuClickSound|startAmbience|playWaterStroke)$/

await Kit.run(async (page, errors) => {
  await Kit.open(page, scene)
  await page.evaluate(pace => ((window.__forest ?? window.__cave).k.debug.timeScale = pace), PACE)
  for (let gone = 0, n = 0; gone < LASTS * 1000 / PACE; gone += TURN, n++) {
    const key = n % 2 ? 'ArrowLeft' : 'ArrowRight'
    await page.keyboard.down(key)
    await Kit.sleep(TURN / 2)
    await page.keyboard.press('ArrowUp', { delay: 120 })
    await Kit.sleep(TURN / 2)
    await page.keyboard.up(key)
  }
  const { heard, edges } = await page.evaluate(told)
  const names = Object.keys(heard).sort()
  const width = Math.max(...names.map(name => name.length), 1)
  Kit.say(`${scene}: sounds begun in ${LASTS} s: how many from a side of him, how many in the middle`)
  names.forEach(name => Kit.say(`${!heard[name].side && !MIDDLE.test(name) ? '??' : 'ok'} ${name.padEnd(width)} ${String(heard[name].side).padStart(5)} ${String(heard[name].middle).padStart(5)}`))
  Kit.say(`-- at the screen's edges (inside, past): ${edges.map(({ side, inside, past }) => `${side} ${inside.toFixed(3)}, ${past.toFixed(3)}${past > 0 ? ' XX' : ''}`).join('; ')}`)
  errors.length && Kit.say(`errors: ${errors.join(' | ')}`)
}, { before: follow })
//
// In the page, before its scripts: who is connected to whom, and what each source goes out through.
//
function follow() {
  const ways = new WeakMap()
  const heard = (window.__heard = {})
  const { connect, disconnect } = AudioNode.prototype
  AudioNode.prototype.connect = function (to, ...more) {
    ways.get(this)?.add(to) ?? ways.set(this, new Set([to]))
    return connect.call(this, to, ...more)
  }
  AudioNode.prototype.disconnect = function (...args) {
    args.length ? ways.get(this)?.delete(args[0]) : ways.delete(this)
    return disconnect.apply(this, args)
  }
  const panOf = (node, seen = new Set()) => {
    if (seen.has(node)) return null
    seen.add(node)
    if (node instanceof StereoPannerNode) return node
    for (const to of ways.get(node) ?? []) {
      const pan = to instanceof AudioNode && panOf(to, seen)
      if (pan) return pan
    }
    return null
  }
  for (const Source of [AudioBufferSourceNode, OscillatorNode]) {
    const { start } = Source.prototype
    Source.prototype.start = function (...args) {
      const calls = [...new Error().stack.matchAll(/at (?:\w+\.)*(\w+) \(/g)].map(([, name]) => name)
      const name = calls.findLast(one => /^(play|set|start)[A-Z]/.test(one) && !/Level|Scene/.test(one)) ?? calls[1] ?? 'unknown'
      setTimeout(() => {
        const by = (heard[name] ??= { side: 0, middle: 0 })
        panOf(this) ? by.side++ : by.middle++
      })
      return start.apply(this, args)
    }
  }
}
//
// In the page: what was begun, and the rule at the edges of the screen as the level's listener has it now.
//
async function told() {
  const Hearing = await import('/src/utils/hearing.js')
  const level = window.__forest ?? window.__cave
  const view = level.earView ?? level.drawView
  const { left, right, top, bottom } = view
  const ear = { x: (left + right) / 2, y: (top + bottom) / 2, view }
  const INSIDE = 30
  const PAST = 20
  const REACH = 3000
  const at = (side, x, y, outX, outY) => ({ side, inside: Hearing.nearOf(ear, x, y, REACH), past: Hearing.nearOf(ear, outX, outY, REACH) })
  return {
    heard: window.__heard,
    edges: [
      at('left', left + INSIDE, ear.y, left - PAST, ear.y),
      at('right', right - INSIDE, ear.y, right + PAST, ear.y),
      at('top', ear.x, top + INSIDE, ear.x, top - PAST),
      at('bottom', ear.x, bottom - INSIDE, ear.x, bottom + PAST)
    ]
  }
}
