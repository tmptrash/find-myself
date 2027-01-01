//
// The calls of the game's sounds read without running it:
//   node calls.mjs
// A sound is a function of the sound modules named play… or set…. One that takes `x` (its place) must be given it at every call, and one that takes
// how near it is (NEAR) must get that from the rule of distance (RULE), worked out for the very same place. Lists: calls with no
// place, calls whose loudness does not come from the rule, calls with one place for the side and another for the loudness,
// and the sounds that have no place at all: each of those must be the hero's own, the page's, or the air of a level (MIDDLE). Read by rolldown's parser.
// A finding is a lead: look at the code before it is called a fault.
//
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { parseAst } from 'rolldown/parseAst'
import { say } from '../../game-test/scripts/kit.mjs'
const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const SOUNDS = ['src/utils/sound.js', 'src/sections/cave/utils/cave-sound.js']
const SOUND = /^(play|set)[A-Z]/
const NEAR = ['near', 'volume', 'loud']
const RULE = /\b(nearOf|nearBy|heard|fade|muffled|dripNear)\(/
//
// In the middle on purpose: what the hero does himself, the page's own, the air of a level; and what is no sound but a setting. One added here needs its reason.
//
const MIDDLE = new Map([
  ...['playLandSound', 'playJumpSound', 'playStepSound', 'playStoneStep', 'playWaterStepsOnce', 'playHeroExhale', 'playGentleLifeSound', 'playSparkBurst', 'playLanternBounce'].map(name => [name, 'the hero himself']),
  ...['playFlowerRustle', 'playFlowerSqueeze', 'playVineStretch', 'playStalkEyeHmph', 'playFlowerEarthGulp'].map(name => [name, 'under the hero: what he holds or stands on']),
  ['playMenuClickSound', 'the page'],
  ...['setVolume', 'setEar', 'setForestPredatorFootGain', 'playForestPredatorFootstep'].map(name => [name, 'a setting, or a voice turned by another call'])
])
//
// Calls that are right as they are, though they have no place or no rule in them: `file name` and why.
//
const RIGHT = new Map([
  ...['playRopeStrain', 'playFishSplash', 'playBite', 'playSnap', 'playSlosh'].map(name => [`src/sections/cave/utils/cave-level.js ${name}`, 'the hero himself: caught, wading, bitten, spat out']),
  ['src/sections/forest/scenes/level0.js playBite', 'the hero himself bitten'],
  ['src/sections/forest/scenes/level0.js playWaterStroke', 'the hero himself wading'],
  ['src/sections/forest/components/ant-swarm.js playRustle', 'the ants on the hero'],
  ['src/sections/forest/components/valera.js setWingHum', 'its wings let fall silent']
])
const files = fs.readdirSync(path.join(PROJECT, 'src'), { recursive: true }).filter(file => file.endsWith('.js')).map(file => path.join('src', file))
const sounds = new Map(SOUNDS.flatMap(file => soundsOf(file)))
const found = { noPlace: [], noRule: [], otherPlace: [], handedOn: [], right: [], called: new Set() }
files.filter(file => !SOUNDS.includes(file)).forEach(readCalls)
report('sounds with a place called without it', found.noPlace)
report('sounds whose loudness does not come from the rule of distance', found.noRule)
report('one place for the side, another for the loudness', found.otherPlace)
report('sounds with no place that are not on the list of those in the middle', [...sounds.values()].filter(({ name, params }) => !params.includes('x') && !MIDDLE.has(name) && found.called.has(name)).map(({ file, name }) => `${file}  ${name}(${params.join(', ')})`))
report('handed on from another module, which has to keep the rule (look there)', found.handedOn)
report('right as they are (RIGHT)', found.right)
function report(title, rows) {
  say(`-- ${title}: ${rows.length}${rows.map(row => `\n   ${row}`).join('')}`)
}
function soundsOf(file) {
  return parseAst(fs.readFileSync(path.join(PROJECT, file), 'utf8')).body
    .filter(node => node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'FunctionDeclaration' && SOUND.test(node.declaration.id.name))
    .map(({ declaration: { id, params } }) => [`${path.basename(file)}:${id.name}`, { file, name: id.name, params: params.map(nameOf) }])
}
function nameOf(param) {
  return param.type === 'AssignmentPattern' ? param.left.name : param.name ?? '{}'
}
function readCalls(file) {
  const text = fs.readFileSync(path.join(PROJECT, file), 'utf8')
  const ast = parseAst(text)
  const from = new Map(ast.body.filter(node => node.type === 'ImportDeclaration').flatMap(({ source, specifiers }) => specifiers.map(({ local }) => [local.name, path.basename(source.value)])))
  walk(ast, [], (node, above) => {
    if (node.type !== 'CallExpression' || node.callee.type !== 'MemberExpression') return
    const sound = sounds.get(`${from.get(node.callee.object.name)}:${node.callee.property.name}`)
    if (!sound) return
    found.called.add(sound.name)
    const where = `${file}:${text.slice(0, node.start).split('\n').length}  ${sound.name}`
    const at = name => node.arguments[sound.params.indexOf(name)]
    const place = at('x')
    if (!sound.params.includes('x') || sound.params.includes('ear')) return
    const tellOf = list => (RIGHT.has(`${file} ${sound.name}`) ? found.right : list)
    if (!place) return tellOf(found.noPlace).push(where)
    const near = at(NEAR.find(name => sound.params.includes(name)))
    if (!near) return sound.params.some(name => NEAR.includes(name)) && tellOf(found.noRule).push(`${where}: no loudness given`)
    const body = above.findLast(one => /Function/.test(one.type)) ?? ast
    const made = madeBy(text, near, body)
    const ways = made.join(' ')
    if (!RULE.test(ways) && !helpersOf(ways, ast, text).some(helper => RULE.test(helper))) return tellOf(isHandedOn(ways, body, text) ? found.handedOn : found.noRule).push(`${where}: ${made.at(-1)}`)
    const said = text.slice(place.start, place.end)
    ways.includes(said) || tellOf(found.otherPlace).push(`${where}: side by ${said}, loudness by ${made.at(-1)}`)
  })
}
//
// What the loudness is worked out by: the argument itself, then with the names of its function's own constants put in, once and twice.
//
function madeBy(text, near, body) {
  const own = new Map()
  walk(body, [], node => {
    node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init && own.set(node.id.name, text.slice(node.init.start, node.init.end))
  })
  const made = [text.slice(near.start, near.end)]
  for (let i = 0; i < 2; i++) made.push(made.at(-1).replace(/(?<![.\w])[a-zA-Z]\w*(?![\w(])/g, name => own.get(name) ?? name))
  return made.map(one => one.replace(/\s+/g, ' '))
}
//
// The module's own functions called in it.
//
function helpersOf(made, ast, text) {
  const names = [...made.matchAll(/(?<![.\w])([a-zA-Z]\w*)\(/g)].map(([, name]) => name)
  return ast.body.map(node => node.declaration ?? node).filter(({ type, id }) => type === 'FunctionDeclaration' && names.includes(id.name)).map(({ start, end }) => text.slice(start, end))
}
//
// Worked out somewhere else: by a parameter of the function, or a field of what it holds.
//
function isHandedOn(made, body, text) {
  const params = (body.params ?? []).map(({ start, end }) => text.slice(start, end))
  return NEAR.some(name => params.includes(name) && new RegExp(`\\b${name}\\b`).test(made)) || /\.near\b/.test(made)
}
function walk(node, above, told) {
  if (Array.isArray(node)) return node.forEach(one => walk(one, above, told))
  if (!node?.type) return
  told(node, above)
  const on = [...above, node]
  Object.values(node).forEach(one => one && typeof one === 'object' && walk(one, on, told))
}
