//
// What a cold load of the cave makes, the last commit's against the working
// tree's: every picture sent to the GPU and every file of the bake store,
// by their hashes. Nothing different: the change moved no pixel and no
// datum. The hooks make the load slow: no time is read here.
//
import { BASE_PORT, CAVE, WORK_PORT, open, run, say, sleep } from './kit.mjs'
const KEEP = 7000
const SHOWN = 10
const [base, work] = await Promise.all([printsOf(BASE_PORT), printsOf(WORK_PORT)])
const pictures = only(base.pictures, work.pictures)
const names = [...new Set([...Object.keys(base.files), ...Object.keys(work.files)])].filter(name => base.files[name] !== work.files[name])
say(`pictures: ${pictures.length} of ${base.pictures.length} different  ${pictures.slice(0, SHOWN).join(' ')}`)
say(`bake store: ${names.length} of ${Object.keys(base.files).length} different  ${names.join(' ')}`)
function only(a, b) {
  const rest = [...b]
  return a.filter(print => {
    const at = rest.indexOf(print)
    at >= 0 && rest.splice(at, 1)
    return at < 0
  })
}
function printsOf(port) {
  return run(async page => {
    await open(page, CAVE, port)
    await sleep(KEEP)
    return page.evaluate(readPrints)
  }, { before: hookUploads })
}
//
// In the page: every picture given to WebGL hashed (FNV over its pixels,
// read off a copy).
//
function hookUploads() {
  window.__pictures = []
  const read = CanvasRenderingContext2D.prototype.getImageData
  const hash = data => {
    let h = 2166136261
    for (const v of new Uint32Array(data.buffer)) h = Math.imul(h ^ v, 16777619)
    return (h >>> 0).toString(16)
  }
  for (const Gl of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const name of ['texImage2D', 'texSubImage2D']) {
      const was = Gl.prototype[name]
      Gl.prototype[name] = function (...args) {
        const source = args[args.length - 1]
        if (source?.width && !ArrayBuffer.isView(source)) {
          const copy = document.createElement('canvas')
          copy.width = source.width
          copy.height = source.height
          const ctx = copy.getContext('2d', { willReadFrequently: true })
          source.data ? ctx.putImageData(source, 0, 0) : ctx.drawImage(source, 0, 0)
          window.__pictures.push(`${copy.width}x${copy.height}:${hash(read.call(ctx, 0, 0, copy.width, copy.height).data)}`)
          copy.width = 0
        }
        return was.apply(this, args)
      }
    }
  }
}
//
// In the page: those hashes, and one of every file of the bake store by its
// name (its folder's name holds the code's key: it always differs).
//
async function readPrints() {
  const files = {}
  const walk = async dir => {
    for await (const [name, entry] of dir.entries()) {
      if (entry.kind === 'directory') {
        await walk(entry)
        continue
      }
      const digest = await crypto.subtle.digest('SHA-1', await (await entry.getFile()).arrayBuffer())
      files[name] = new Uint8Array(digest).slice(0, 8).join('.')
    }
  }
  await walk(await navigator.storage.getDirectory())
  return { pictures: window.__pictures, files }
}
