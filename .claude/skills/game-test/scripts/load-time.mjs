//
// The cave's cold and warm load, the last commit's (BASE_PORT) and the
// working tree's (PORT) turn about. Run it alone: anything beside it
// spoils the times.
//
import { BASE_PORT, CAVE, WORK_PORT, median, open, run, say, sleep } from './kit.mjs'
const RUNS = +(process.env.RUNS || 3)
const KEEP = 3500
const times = { [BASE_PORT]: { cold: [], warm: [] }, [WORK_PORT]: { cold: [], warm: [] } }
for (let n = 0; n < RUNS; n++) {
  for (const port of n % 2 ? [WORK_PORT, BASE_PORT] : [BASE_PORT, WORK_PORT]) {
    await run(async page => {
      times[port].cold.push(await open(page, CAVE, port))
      await sleep(KEEP)
      times[port].warm.push(await open(page, CAVE, port))
    })
  }
}
for (const [port, t] of Object.entries(times)) say(`${+port === BASE_PORT ? 'base' : 'work'}  cold ${median(t.cold)} ms (${t.cold.join(' ')})  warm ${median(t.warm)} ms (${t.warm.join(' ')})`)
