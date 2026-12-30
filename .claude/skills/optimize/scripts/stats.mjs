//
// The optimisation's numbers, before and after, for the report:
//   node stats.mjs start [commit]           begins anew: compared with that commit (HEAD)
//   node stats.mjs fix <area> <what> <was> <now> <proof>    one change, as it is done
//   node stats.mjs back <area> <what> <was> <now> <why>     one tried and taken back
//   node stats.mjs measure [frame] [leaks] [stay] [load] [memory] [files]    all of them if none is named
//   node stats.mjs summary                  the short table: a line a level, a line for the whole game
//   node stats.mjs table                    the short table, then all of it as Markdown tables, in Russian
// Both versions are measured in the same minutes, turn about: serve.mjs runs for the working tree (PORT)
// and for that commit (BASE_PORT). ROUNDS times each: the animals live by chance, and one run of the very same
// code differs from another by up to 15 %. A difference counts only where no run of the one version is among those of the other. Kept in OUT/optimize-stats.jsonl; a part measured again takes the place of its last numbers.
//
import { execFileSync, execSync, spawnSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { BASE_PORT, CAVE, FOREST, WORK_PORT, keep, median, outFile, say } from '../../game-test/scripts/kit.mjs'
import { MB } from './hooks.mjs'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const PROJECT = path.resolve(HERE, '../../../..')
const TESTS = path.join(PROJECT, '.claude/skills/game-test/scripts')
const FILE = outFile('optimize-stats.jsonl')
const VIEWS = [['ready', 'desktop'], ['menu', 'desktop'], [FOREST, 'desktop'], [CAVE, 'desktop'], [FOREST, 'portrait'], [CAVE, 'portrait']]
const SCENES = ['ready', 'menu', FOREST, CAVE]
const PARTS = { frame: measureFrames, leaks: measureLeaks, stay: measureStay, load: measureLoad, memory: measureMemory, files: measureFiles }
const COMMANDS = { start, fix: (...args) => note('fix', args), back: (...args) => note('back', args), measure, summary, table }
const ROUNDS = +(process.env.ROUNDS || 3)
//
// Under this share a change is noise, whatever the runs say; growths are told in MB, not in per cent.
//
const NOISE = 0.05
const GROWTHS = ['heapGrowth', 'gpuGrowth', 'heapHour', 'gpuHour', 'objectsHour', 'frameLater']
const PLACES = {
  ready: 'Экран ready', menu: 'Меню', [FOREST]: 'Лес', [CAVE]: 'Пещера', trips: 'Переходы между сценами', stay: 'Долгая игра', files: 'Файлы'
}
const VIEW_NAMES = { desktop: 'компьютер', portrait: 'телефон', [FOREST]: 'лес', [CAVE]: 'пещера' }
const NAMES = {
  frame: 'Время скриптов на кадр', p95: 'Каждый 20-й кадр дольше', draws: 'Вызовов отрисовки за кадр', garbage: 'Мусор в памяти за секунду',
  pieces: 'Деталей рисуется за кадр', triangles: 'Треугольников за кадр', off: 'Деталей рисуется за экраном', clear: 'Деталей рисуется полностью прозрачных', over: 'Сколько раз закрашен экран',
  gpu: 'Память видеокарты', textures: 'Текстур', idle: 'Текстуры, которые не рисовались', heap: 'Память JS', canvases: 'Холсты в памяти', listeners: 'Обработчиков событий',
  heapGrowth: 'Прирост памяти JS за круг', gpuGrowth: 'Прирост памяти видеокарты за круг',
  heapHour: 'Прирост памяти JS за час', gpuHour: 'Прирост памяти видеокарты за час', objectsHour: 'Прирост объектов за час', frameLater: 'Насколько кадр дольше к концу', sounds: 'Звуков начато за секунду',
  cold: 'Первая загрузка', warm: 'Повторная загрузка', peak: 'Пик холстов при загрузке (телефон)',
  lines: 'Строк кода в src', js: 'Собранный код', assets: 'Папка assets', compact: 'Картинки, звуки и шрифты, которые грузит игра'
}
//
// The short table's columns: what of a level goes there. A frame's time is told as the FPS the scripts alone would
// allow. The loads and the canvases' peak are measured once a scene, not a view.
//
const FPS = 'fps'
const SHORT = {
  [FPS]: 'Запас FPS', over: 'Закраска экрана', gpu: 'Видеопамять', heap: 'Память JS', peak: 'Пик холстов', cold: 'Первая загрузка', warm: 'Повторная загрузка'
}
const ONCE = ['cold', 'warm']
const PHONE_ONLY = 'peak'
const TOTALS = { gpu: 'trips', heap: 'trips' }
const NOTHING = '–'
const [command, ...rest] = process.argv.slice(2)
if (!COMMANDS[command]) throw new Error(`stats.mjs ${Object.keys(COMMANDS).join(' | ')}`)
COMMANDS[command](...rest)
function start(commit = 'HEAD') {
  const sha = execFileSync('git', ['rev-parse', '--short', commit], { cwd: PROJECT }).toString().trim()
  fs.writeFileSync(FILE, `${JSON.stringify({ kind: 'start', sha })}\n`)
  say(`compared with ${sha}: node ${path.relative(PROJECT, TESTS)}/serve.mjs ${sha}`)
}
function note(kind, [area, what, was, now, proof]) {
  if (!proof) throw new Error(`stats.mjs ${kind} <area> <what> <was> <now> <${kind === 'fix' ? 'proof' : 'why'}>`)
  fs.appendFileSync(FILE, `${JSON.stringify({ kind, area, what, was, now, proof })}\n`)
}
function read() {
  return fs.readFileSync(FILE, 'utf8').trim().split('\n').map(line => JSON.parse(line))
}
function measure(...parts) {
  const chosen = parts.length ? parts : Object.keys(PARTS)
  const unknown = chosen.find(part => !PARTS[part])
  if (unknown) throw new Error(`no such part: ${unknown}`)
  chosen.forEach(part => {
    const kept = read().filter(row => row.part !== part)
    fs.writeFileSync(FILE, `${kept.map(row => JSON.stringify(row)).join('\n')}\n`)
    say(`-- ${part}`)
    PARTS[part](part)
  })
}
function measureFrames(part) {
  inRounds(round => VIEWS.forEach(([scene, view]) => bothPorts(part, `${HERE}/frame.mjs`, [scene, view], round)))
}
function measureLeaks(part) {
  inRounds(round => bothPorts(part, `${HERE}/leaks.mjs`, [], round))
}
function measureStay(part) {
  inRounds(round => [FOREST, CAVE].forEach(scene => bothPorts(part, `${HERE}/stay.mjs`, [scene], round)))
}
function inRounds(measureOnce) {
  Array.from({ length: ROUNDS }, (_, round) => round).forEach(measureOnce)
}
function bothPorts(part, script, args, round) {
  const versions = [['before', BASE_PORT], ['after', WORK_PORT]]
  for (const [when, port] of round % 2 ? versions.reverse() : versions) runScript(script, args, { STATS_PART: part, STATS_WHEN: when, PORT: port })
}
//
// These two measure both versions by themselves.
//
function measureLoad(part) {
  SCENES.forEach(scene => runScript(`${TESTS}/load-time.mjs`, [scene], { STATS_PART: part }))
}
function measureMemory(part) {
  inRounds(() => SCENES.forEach(scene => runScript(`${TESTS}/memory.mjs`, [scene], { STATS_PART: part })))
}
function runScript(script, args, env) {
  const { status } = spawnSync('node', [script, ...args], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env, STATS: FILE } })
  say(`${status === 0 ? 'ok   ' : 'FAIL '} ${path.basename(script)} ${args.join(' ')} ${env.STATS_WHEN ?? ''}`)
}
//
// What the game weighs: the code as it is written and as it is built, the assets, those of them it loads.
//
function measureFiles(part) {
  Object.assign(process.env, { STATS: FILE, STATS_PART: part })
  const { sha } = read().find(({ kind }) => kind === 'start')
  const was = execFileSync('git', ['ls-tree', '-r', '-l', sha, 'assets'], { cwd: PROJECT, maxBuffer: 1 << 26 }).toString().trim().split('\n').map(line => line.match(/(\d+)\t(.*)$/)).map(([, size, file]) => ({ file, size: +size }))
  const now = filesUnder(path.join(PROJECT, 'assets')).map(file => ({ file, size: fs.statSync(file).size }))
  for (const [when, files, root] of [['before', was, path.join(os.tmpdir(), `rootward-${sha}`)], ['after', now, PROJECT]]) {
    keep('files', 'assets', sum(files) / MB, 'МБ', when)
    keep('files', 'compact', sum(files.filter(({ file }) => file.includes('/compact/'))) / MB, 'МБ', when)
    if (!fs.existsSync(root)) {
      say(`no copy of ${sha}: serve.mjs ${sha} makes it`)
      continue
    }
    keep('files', 'lines', filesUnder(path.join(root, 'src')).filter(file => file.endsWith('.js')).reduce((n, file) => n + fs.readFileSync(file, 'utf8').split('\n').length, 0), '', when)
    keep('files', 'js', builtBytes(root, when) / MB, 'МБ', when)
  }
}
function builtBytes(root, when) {
  const dir = outFile(`optimize-dist-${when}`)
  execSync(`npx vite build --outDir "${dir}" --emptyOutDir`, { cwd: root, stdio: 'ignore' })
  const bytes = filesUnder(dir).filter(file => file.endsWith('.js')).reduce((n, file) => n + fs.statSync(file).size, 0)
  fs.rmSync(dir, { recursive: true })
  return bytes
}
function filesUnder(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => path.join(entry.parentPath, entry.name))
}
function sum(files) {
  return files.reduce((n, { size }) => n + size, 0)
}
//
// Every measured number with its runs, both versions', by its place and name.
//
function gather(rows) {
  const measures = new Map()
  rows.filter(({ kind }) => kind === 'measure').forEach(({ place, name, value, unit, when }) => {
    const key = `${place}|${name}`
    measures.has(key) || measures.set(key, { place, name, unit, before: [], after: [] })
    measures.get(key)[when].push(value)
  })
  return measures
}
//
// The short table: what a level costs now against before, and the whole game: all the loads together, the memory after the trips
// through all the scenes.
//
function summary() {
  const measures = gather(read())
  const names = Object.keys(SHORT)
  say(`### Коротко по уровням\n\n| Где | ${Object.values(SHORT).join(' | ')} |\n|---|${names.map(() => '---:').join('|')}|`)
  VIEWS.map(([scene, view]) => `${scene} ${view}`).sort((a, b) => orderOf(a) - orderOf(b)).forEach(place => {
    say(`| ${placeName(place)} | ${names.map(name => brief(name, ofLevel(measures, place, name))).join(' | ')} |`)
  })
  say(`| **Вся игра** | ${names.map(name => brief(name, ofGame(measures, name))).join(' | ')} |`)
  say('\n`→` настоящая разница, `≈` шум или без перемен, `–` не измерялось. Запас FPS: сколько кадров в секунду успели бы одни скрипты этого компьютера, без видеокарты; экран больше своей частоты не покажет. Закраска: сколько раз за кадр закрашен весь экран (меньше лучше, важно для планшетов). Вся игра: память после переходов по всем сценам, загрузки всех сцен вместе.')
}
function ofLevel(measures, place, name) {
  const [scene, view] = place.split(' ')
  const isPhone = view === 'portrait'
  const hasPhone = VIEWS.some(([other, way]) => other === scene && way === 'portrait')
  if (ONCE.includes(name)) return isPhone ? undefined : measures.get(`${scene}|${name}`)
  if (name === PHONE_ONLY) return isPhone || !hasPhone ? measures.get(`${scene}|${name}`) : undefined
  return measures.get(`${place}|${name === FPS ? 'frame' : name}`)
}
//
// The scenes' loads are added up run by run, so that the sum has a spread of its own.
//
function ofGame(measures, name) {
  if (TOTALS[name]) return measures.get(`${TOTALS[name]}|${name}`)
  if (!ONCE.includes(name)) return undefined
  const loads = SCENES.map(scene => measures.get(`${scene}|${name}`))
  if (!loads.every(Boolean)) return undefined
  const added = when => loads[0][when].map((_, run) => loads.reduce((total, load) => total + (load[when][run] ?? median(load[when])), 0))
  return { unit: loads[0].unit, before: added('before'), after: added('after') }
}
function brief(name, measure) {
  if (!measure?.before.length || !measure.after.length) return NOTHING
  const isFps = name === FPS
  const [before, after] = [measure.before, measure.after].map(list => isFps ? list.map(ms => 1000 / ms) : list)
  const [was, now] = [median(before), median(after)]
  const share = was ? (now - was) / was : 0
  const unit = isFps ? '' : measure.unit
  if (was === now) return shown(now, unit, isFps)
  if (isNoise(Math.abs(share), before, after)) return `${shown(was, '', isFps)} ≈ ${shown(now, unit, isFps)}`
  return `${shown(was, '', isFps)} → ${shown(now, unit, isFps)} (${share > 0 ? '+' : '−'}${Math.abs(share * 100).toFixed(0)} %)`
}
//
// The report's tables: the short one, the measures scene by scene, the changes, those taken back, what git counts.
//
function table() {
  const rows = read()
  const { sha } = rows.find(({ kind }) => kind === 'start')
  const measures = gather(rows)
  summary()
  say('\n### Замеры подробно\n\n| Где | Что | Было | Стало | Разница |\n|---|---|---:|---:|---:|')
  let last = null
  ;[...measures.values()].filter(({ before, after }) => before.length && after.length).sort(byPlace).forEach(({ place, name, unit, before, after }) => {
    const [was, now] = [median(before), median(after)]
    say(`| ${place === last ? '' : placeName(place)} | ${NAMES[name] ?? name} | ${shown(was, unit)} | ${shown(now, unit)} | ${change(name, before, after)} |`)
    last = place
  })
  changes('Что сделано', 'Чем проверено', rows.filter(({ kind }) => kind === 'fix'))
  changes('Проверено и отменено', 'Почему', rows.filter(({ kind }) => kind === 'back'))
  say(`\nИзменения файлов с ${sha}: ${execFileSync('git', ['diff', '--shortstat', sha], { cwd: PROJECT }).toString().trim() || 'нет'}`)
}
function changes(title, proof, rows) {
  rows.length && say(`\n### ${title}\n\n| № | Область | Что | Было | Стало | ${proof} |\n|---:|---|---|---:|---:|---|\n${rows.map((row, i) => `| ${i + 1} | ${[row.area, row.what, row.was, row.now, row.proof].map(cell).join(' | ')} |`).join('\n')}`)
}
function cell(text) {
  return String(text).replaceAll('|', '\\|').replaceAll('\n', ' ')
}
function byPlace(a, b) {
  return orderOf(a.place) - orderOf(b.place) || Object.keys(NAMES).indexOf(a.name) - Object.keys(NAMES).indexOf(b.name)
}
function orderOf(place) {
  const [scene, view] = place.split(' ')
  return Object.keys(PLACES).indexOf(scene) * 2 + (['portrait', CAVE].includes(view) ? 1 : 0)
}
function placeName(place) {
  const [scene, view] = place.split(' ')
  return `**${PLACES[scene] ?? scene}**${view ? `, ${VIEW_NAMES[view] ?? view}` : ''}`
}
function shown(value, unit, isWhole = false) {
  const size = Math.abs(value)
  const digits = isWhole || size >= 100 || Number.isInteger(value) ? 0 : size >= 10 ? 1 : 2
  return `${value < 0 ? '−' : ''}${size.toFixed(digits)}${unit ? ` ${unit}` : ''}`
}
function change(name, before, after) {
  const [was, now] = [median(before), median(after)]
  if (was === now) return '='
  const isGrowth = GROWTHS.includes(name) || !was
  const by = isGrowth ? now - was : (now - was) / Math.abs(was)
  const text = `${by > 0 ? '+' : '−'}${isGrowth ? Math.abs(by).toFixed(2) : `${Math.abs(by * 100).toFixed(1)} %`}`
  return `${text}${isNoise(isGrowth ? Infinity : Math.abs(by), before, after) ? ' (шум)' : ''}`
}
//
// Measured but once (the files) a number has no spread: only its share tells.
//
function isNoise(share, before, after) {
  if (before.length < 2 && after.length < 2) return share === 0
  return share < NOISE || (Math.max(...before) >= Math.min(...after) && Math.max(...after) >= Math.min(...before))
}
