//
// A scene's cold and warm load (the cave's; node load-time.mjs lesson-forest.0),
// the last commit's (BASE_PORT) and the working tree's (PORT) turn about. Run it alone: anything beside it
// spoils the times.
//
import { BASE_PORT, CAVE, WORK_PORT, keep, median, open, run, say, sleep } from './kit.mjs'
const scene = process.argv[2] ?? CAVE
const RUNS = +(process.env.RUNS || 3)
const KEEP = 3500
const times = { [BASE_PORT]: { cold: [], warm: [] }, [WORK_PORT]: { cold: [], warm: [] } }
for (let n = 0; n < RUNS; n++) {
  for (const port of n % 2 ? [WORK_PORT, BASE_PORT] : [BASE_PORT, WORK_PORT]) {
    await run(async page => {
      times[port].cold.push(await open(page, scene, port))
      await sleep(KEEP)
      times[port].warm.push(await open(page, scene, port))
    })
  }
}
for (const [port, t] of Object.entries(times)) {
  const when = +port === BASE_PORT ? 'before' : 'after'
  t.cold.forEach(ms => keep(scene, 'cold', ms / 1000, 'с', when))
  t.warm.forEach(ms => keep(scene, 'warm', ms / 1000, 'с', when))
  say(`${+port === BASE_PORT ? 'base' : 'work'}  cold ${median(t.cold)} ms (${t.cold.join(' ')})  warm ${median(t.warm)} ms (${t.warm.join(' ')})`)
}
