//
// The cave's hero put at a point, a key held, a jump: where he stops, how
// far he is shoved across, how high he goes.
//   node jump.mjs x y [ArrowLeft|ArrowRight]
//
import { CAVE, open, put, run, say, shot, sleep } from './kit.mjs'
const LAND = 700
const WALK = 900
const RISE = 280
const [x, y, key] = [+process.argv[2], +process.argv[3], process.argv[4]]
await run(async (page, errors) => {
  await open(page, CAVE)
  await page.keyboard.press('Space')
  await put(page, x, y)
  await sleep(LAND)
  key && await page.keyboard.down(key)
  await sleep(WALK)
  await page.evaluate(() => {
    const { k, heroInst } = window.__cave
    window.__way = []
    k.onUpdate(() => window.__way.push([heroInst.character.pos.x, heroInst.character.pos.y]))
  })
  say(await shot(page, 'jump-stand'))
  await page.keyboard.down('Space')
  await sleep(RISE)
  say(await shot(page, 'jump-top'))
  await page.keyboard.up('Space')
  await sleep(WALK)
  const way = await page.evaluate(() => window.__way)
  const xs = way.map(at => at[0])
  const ys = way.map(at => at[1])
  say(`stands at ${way[0].map(Math.round)}, rises ${Math.round(ys[0] - Math.min(...ys))} px, x from ${Math.min(...xs).toFixed(1)} to ${Math.max(...xs).toFixed(1)}; errors ${errors.length}`)
})
