//
// The code and the files looked through without running them:
//   node code.mjs
// names used and declared nowhere, imports of what a module does not export, imports and top-level names nobody uses, exports
// nobody imports, modules nobody reaches from the game or its scripts,
// files of assets/ no code names (their weight). Read by rolldown's
// parser (it comes with Vite). A finding is a lead, not a verdict: look before deleting.
//
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { parseAst } from 'rolldown/parseAst'
import { say } from '../../game-test/scripts/kit.mjs'
import { mb } from './hooks.mjs'
const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const FUNCTIONS = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']
const SOURCES = ['src', 'scripts', '.claude/skills']
const ENTRIES = ['src/index.js']
const TEXTS = /\.(js|mjs|cjs|py|css|html|json|webmanifest|md)$/
const TEXT_FOLDERS = ['src', 'scripts', '.claude', 'electron']
const TOP = 40
//
// What a browser, a worker or the audio thread has of its own and Node has not.
//
const BROWSER = new Set((`sessionStorage window document navigator location localStorage performance requestAnimationFrame cancelAnimationFrame Image Audio AudioContext OfflineAudioContext HTMLCanvasElement HTMLImageElement OffscreenCanvas ImageBitmap createImageBitmap CanvasRenderingContext2D Worker Blob URL URLSearchParams fetch self postMessage onmessage matchMedia getComputedStyle ResizeObserver PerformanceObserver MutationObserver KeyboardEvent MouseEvent PointerEvent TouchEvent Event CustomEvent DOMParser screen history innerWidth innerHeight devicePixelRatio alert ImageData Path2D DOMMatrix AudioWorkletNode AudioWorkletProcessor registerProcessor sampleRate currentTime MessageChannel FileReader caches indexedDB visualViewport arguments process FontFace GainNode TextDecoder TextEncoder CompressionStream DecompressionStream Response Request Headers AbortController structuredClone queueMicrotask WebGLRenderingContext WebGL2RenderingContext crossOriginIsolated isSecureContext webkitAudioContext StorageManager requestIdleCallback cancelIdleCallback scheduler VideoFrame HTMLVideoElement SVGImageElement HTMLElement Node Element CSS btoa atob Notification XMLHttpRequest WebSocket crypto console`).split(' '))
const files = filesUnder('src').filter(file => file.endsWith('.js'))
const modules = new Map(files.map(file => [file, readModule(file)]))
const outside = SOURCES.slice(1).flatMap(filesUnder).filter(file => /\.m?js$/.test(file)).map(file => fs.readFileSync(path.join(PROJECT, file), 'utf8')).join('\n')
report('names declared nowhere', [...modules].flatMap(([file, m]) => m.unknown.map(name => `${file}  ${name}`)))
report('imports of what is not exported', [...modules].flatMap(([file, m]) => missing(file, m)))
report('imports and top-level names nobody uses', [...modules].flatMap(([file, m]) => [...m.top].filter(name => !m.exports.has(name) && !m.used.has(name)).map(name => `${file}  ${name}`)))
report('exports nobody imports', unusedExports())
report('modules nobody reaches', unreached())
reportAssets()
function report(title, rows) {
  say(`-- ${title}: ${rows.length}${rows.slice(0, TOP).map(row => `\n   ${row}`).join('')}${rows.length > TOP ? `\n   … ${rows.length - TOP} more` : ''}`)
}
function filesUnder(dir) {
  const at = path.join(PROJECT, dir)
  if (!fs.existsSync(at)) return []
  return fs.readdirSync(at, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => path.relative(PROJECT, path.join(entry.parentPath, entry.name)))
}
//
// What a module declares, uses, imports and exports.
//
function readModule(file) {
  const text = fs.readFileSync(path.join(PROJECT, file), 'utf8')
  const m = { top: new Set(), exports: new Set(), used: new Set(), imports: [], spaces: new Map(), members: [], loose: new Set(), unknown: [] }
  const declared = new Set()
  const uses = []
  const ast = parseAst(text)
  ast.body.forEach(node => readTop(m, file, node))
  walk(ast, null, '', (node, parent, key) => {
    node.type === 'VariableDeclarator' && namesOf(node.id).forEach(name => declared.add(name))
    FUNCTIONS.includes(node.type) && (node.id && declared.add(node.id.name), node.params.flatMap(namesOf).forEach(name => declared.add(name)))
    node.type === 'ClassDeclaration' && declared.add(node.id.name)
    node.type === 'CatchClause' && node.param && namesOf(node.param).forEach(name => declared.add(name))
    node.type === 'ImportExpression' && node.source.value?.startsWith('.') && m.imports.push({ from: resolve(file, node.source.value), names: null })
    isGlob(node) && globbed(file, node.arguments[0]).forEach(from => m.imports.push({ from, names: null }))
    node.type === 'ImportDeclaration' && node.source.value.includes('.js?') && m.imports.push({ from: resolve(file, node.source.value.split('?')[0]), names: null })
    node.type === 'NewExpression' && node.callee.name === 'URL' && /^\.\/.*\.js$/.test(node.arguments[0]?.value ?? '') && m.imports.push({ from: resolve(file, node.arguments[0].value), names: null })
    node.type === 'MemberExpression' && !node.computed && node.object.type === 'Identifier' && m.members.push([node.object.name, node.property.name])
    if (node.type !== 'Identifier' || isLabel(parent, key)) return
    isDeclaration(parent, key) || (m.used.add(node.name), parent.type === 'MemberExpression' && key === 'object' && !parent.computed || m.loose.add(node.name))
    uses.push(node)
  })
  m.top.forEach(name => declared.add(name))
  const isKnown = name => declared.has(name) || name in globalThis || BROWSER.has(name)
  m.unknown = [...new Set(uses.filter(node => !isKnown(node.name)).map(node => `${node.name} (line ${text.slice(0, node.start).split('\n').length})`))]
  return m
}
function readTop(m, file, node) {
  if (node.type === 'ImportDeclaration') {
    if (!node.source.value.startsWith('.')) return node.specifiers.forEach(s => m.top.add(s.local.name))
    const from = resolve(file, node.source.value)
    const names = node.specifiers.filter(s => s.type === 'ImportSpecifier').map(s => s.imported.name)
    node.specifiers.forEach(s => {
      m.top.add(s.local.name)
      s.type === 'ImportNamespaceSpecifier' && m.spaces.set(s.local.name, from)
    })
    m.imports.push({ from, names })
    return
  }
  const isExport = node.type === 'ExportNamedDeclaration'
  isExport && node.source && m.imports.push({ from: resolve(file, node.source.value), names: node.specifiers.map(s => s.local.name) })
  isExport && node.specifiers.forEach(s => {
    m.exports.add(s.exported.name)
    m.used.add(s.local.name)
  })
  const inner = isExport ? node.declaration : node
  const names = inner?.type === 'VariableDeclaration' ? inner.declarations.flatMap(d => namesOf(d.id)) : inner?.id ? [inner.id.name] : []
  names.forEach(name => {
    m.top.add(name)
    isExport && m.exports.add(name)
  })
}
//
// import.meta.glob('../x/*.js'): every module it takes in.
//
function isGlob({ type, callee }) {
  return type === 'CallExpression' && callee.type === 'MemberExpression' && callee.object.type === 'MetaProperty' && callee.property.name === 'glob'
}
function globbed(file, given) {
  const patterns = (given.elements ?? [given]).map(({ value }) => value).filter(pattern => !pattern.startsWith('!'))
  return patterns.flatMap(pattern => {
    const [dir, end] = resolve(file, pattern).split('*')
    return files.filter(one => one.startsWith(dir) && one.endsWith(end))
  })
}
function resolve(file, to) {
  return path.normalize(path.join(path.dirname(file), to))
}
function walk(node, parent, key, visit) {
  if (!node || typeof node.type !== 'string') return
  visit(node, parent, key)
  for (const name in node) {
    const value = node[name]
    if (!value || typeof value !== 'object') continue
    Array.isArray(value) ? value.forEach(child => walk(child, node, name, visit)) : walk(value, node, name, visit)
  }
}
function namesOf(pattern) {
  if (!pattern) return []
  if (pattern.type === 'Identifier') return [pattern.name]
  if (pattern.type === 'ObjectPattern') return pattern.properties.flatMap(p => namesOf(p.value ?? p.argument))
  if (pattern.type === 'ArrayPattern') return pattern.elements.flatMap(namesOf)
  return namesOf(pattern.left ?? pattern.argument)
}
//
// A name that is no variable: a field, a key, a label, a name in an import or an export.
//
function isLabel(parent, key) {
  if (!parent) return true
  if (parent.type === 'MemberExpression') return key === 'property' && !parent.computed
  if (['Property', 'MethodDefinition', 'PropertyDefinition'].includes(parent.type)) return key === 'key' && !parent.computed
  return /^(Import|Export).*Specifier$|^LabeledStatement$|^BreakStatement$|^ContinueStatement$|^MetaProperty$/.test(parent.type)
}
function isDeclaration(parent, key) {
  return (parent.type === 'VariableDeclarator' && key === 'id') || (key === 'id' && (FUNCTIONS.includes(parent.type) || parent.type === 'ClassDeclaration'))
}
function missing(file, m) {
  const named = m.imports.filter(({ from, names }) => names && modules.has(from)).flatMap(({ from, names }) => names.filter(name => !modules.get(from).exports.has(name)).map(name => `${file}  ${name} of ${from}`))
  const read = m.members.filter(([space, name]) => m.spaces.has(space) && modules.has(m.spaces.get(space)) && !modules.get(m.spaces.get(space)).exports.has(name)).map(([space, name]) => `${file}  ${space}.${name}`)
  return [...new Set([...named, ...read])]
}
//
// A namespace handed on whole (not only read by its fields) uses all of its module; so does an import() of it.
//
function unusedExports() {
  const used = new Map(files.map(file => [file, new Set()]))
  const whole = new Set()
  modules.forEach(m => {
    m.imports.forEach(({ from, names }) => names ? names.forEach(name => used.get(from)?.add(name)) : whole.add(from))
    m.spaces.forEach((from, space) => m.loose.has(space) && whole.add(from))
    m.members.forEach(([space, name]) => m.spaces.has(space) && used.get(m.spaces.get(space))?.add(name))
  })
  return [...modules].flatMap(([file, m]) => whole.has(file) ? [] : [...m.exports].filter(name => !used.get(file).has(name) && !new RegExp(`\\b${name}\\b`).test(outside)).map(name => `${file}  ${name}${m.used.has(name) ? ' (used inside: need not be exported)' : ''}`))
}
function unreached() {
  const reached = new Set()
  const next = [...ENTRIES, ...files.filter(file => outside.includes(path.basename(file)))]
  while (next.length) {
    const file = next.pop()
    if (reached.has(file) || !modules.has(file)) continue
    reached.add(file)
    modules.get(file).imports.forEach(({ from }) => next.push(from))
  }
  return files.filter(file => !reached.has(file))
}
//
// The build drops what the code does not name by itself (prune-dist-assets.js); these weigh on the repository. A
// folder's originals are named by the scripts that make the compact copies.
//
function reportAssets() {
  const text = [...TEXT_FOLDERS.flatMap(filesUnder), ...fs.readdirSync(PROJECT)].filter(file => TEXTS.test(file)).map(file => fs.readFileSync(path.join(PROJECT, file), 'utf8')).join('\n') +
    filesUnder('assets').filter(file => /\.(css|webmanifest)$/.test(file)).map(file => fs.readFileSync(path.join(PROJECT, file), 'utf8')).join('\n')
  const idle = filesUnder('assets').filter(file => !path.basename(file).startsWith('.') && !isNamed(text, file)).map(file => ({ file, bytes: fs.statSync(path.join(PROJECT, file)).size })).sort((a, b) => b.bytes - a.bytes)
  report(`files of assets/ no code names, ${mb(idle.reduce((sum, { bytes }) => sum + bytes, 0))} MB`, idle.map(({ file, bytes }) => `${mb(bytes)} MB  ${file}`))
}
function isNamed(text, file) {
  const { name, base } = path.parse(file)
  return text.includes(base) || text.includes(`${name}.webp`) || new RegExp(`['"/]${name.replace(/[^\w-]/g, '.')}['"]`).test(text)
}
