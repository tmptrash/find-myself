//
// Every scene opened on a desktop, and the levels and the menu on a phone
// both ways up: page errors, load times, a screenshot each.
//
import { CAVE, DESKTOP, FOREST, LANDSCAPE, PORTRAIT, open, run, say, shot, sleep } from './kit.mjs'
const SETTLE = 2500
const AT_ONCE = 3
const VIEWS = { desktop: DESKTOP, portrait: PORTRAIT, landscape: LANDSCAPE }
const SCENES = { ready: ['desktop', 'portrait'], menu: ['desktop', 'portrait', 'landscape'], [FOREST]: ['desktop', 'portrait', 'landscape'], [CAVE]: ['desktop', 'portrait', 'landscape'] }
const jobs = Object.entries(SCENES).flatMap(([scene, views]) => views.map(view => ({ scene, view })))
let failed = 0
await Promise.all(Array.from({ length: AT_ONCE }, work))
process.exit(failed ? 1 : 0)
async function work() {
  for (let job = jobs.shift(); job; job = jobs.shift()) await check(job).catch(e => report(job, e.message))
}
async function check({ scene, view }) {
  await run(async (page, errors) => {
    const ms = await open(page, scene)
    await sleep(SETTLE)
    const file = await shot(page, `${scene}-${view}`)
    errors.length ? report({ scene, view }, errors.join(' | ')) : say(`ok    ${scene} ${view}: ${ms} ms  ${file}`)
  }, { view: VIEWS[view] })
}
function report({ scene, view }, what) {
  failed++
  say(`FAIL  ${scene} ${view}: ${what}`)
}
