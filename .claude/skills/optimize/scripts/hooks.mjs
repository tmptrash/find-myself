//
// Counters put into a page before the game's own code runs (watchPage goes to
// kit.mjs's `before`): the pictures on the GPU with the code that made
// them, the canvases alive, the time the page's frames take. Everything in the
// page is under window.__opt.
//

/**
 * Run in the page before its scripts: hooks WebGL, the canvases and the frames.
 */
export function watchPage() {
  const PROBE = 48
  const opt = window.__opt = { textures: new Map(), draws: 0, frames: [], isTiming: false }
  const makers = () => (new Error().stack ?? '').split('\n')
    .map(line => line.match(/at (?:async )?(?:(\S+) \()?.*\/([\w.-]+\.js)[^:]*:(\d+)/))
    .filter(found => found && !/kaplay|software-canvas/.test(found[2]))
    .slice(0, 3).map(([, name, file, line]) => `${name ?? ''}@${file}:${line}`).join(' < ')
  opt.makers = makers
  //
  // The canvases, by weak references.
  //
  const made = []
  const create = document.createElement.bind(document)
  document.createElement = (tag, ...rest) => {
    const el = create(tag, ...rest)
    String(tag).toLowerCase() === 'canvas' && made.push(new WeakRef(el))
    return el
  }
  opt.canvasBytes = () => made.reduce((sum, ref) => sum + (ref.deref()?.width ?? 0) * (ref.deref()?.height ?? 0) * 4, 0)
  //
  // How much of a picture is empty: read off a small copy of it.
  //
  const probe = create('canvas')
  probe.width = PROBE
  probe.height = PROBE
  const look = probe.getContext('2d', { willReadFrequently: true })
  const emptyShare = source => {
    if (!(source instanceof HTMLCanvasElement || source instanceof ImageBitmap || source instanceof HTMLImageElement)) return null
    if (!source.width || !source.height) return null
    look.clearRect(0, 0, PROBE, PROBE)
    look.drawImage(source, 0, 0, PROBE, PROBE)
    const { data } = look.getImageData(0, 0, PROBE, PROBE)
    let empty = 0
    for (let i = 3; i < data.length; i += 4) data[i] === 0 && empty++
    return empty / (PROBE * PROBE)
  }
  //
  // What a picture comes from: a file as it is, a kept bake (or a file) unpacked to a bitmap, a canvas, bare pixels.
  //
  const kindOf = source => source instanceof HTMLImageElement ? 'file' : source instanceof ImageBitmap ? 'bitmap' : source instanceof HTMLCanvasElement || source instanceof OffscreenCanvas ? 'canvas' : 'pixels'
  //
  // The pictures on the GPU.
  //
  for (const Gl of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const wrap = (name, before) => {
      const was = Gl.prototype[name]
      was && (Gl.prototype[name] = function (...args) {
        before.call(this, args)
        return was.apply(this, args)
      })
    }
    const bound = new WeakMap()
    wrap('bindTexture', function ([, texture]) {
      bound.set(this, texture)
      const known = opt.textures.get(texture)
      known && known.binds++
    })
    wrap('texImage2D', function (args) {
      const source = args.length > 6 ? { width: args[3], height: args[4] } : args[5]
      const texture = bound.get(this)
      texture && opt.textures.set(texture, { w: source?.width ?? 0, h: source?.height ?? 0, empty: emptyShare(source), kind: kindOf(args.at(-1)), by: makers(), binds: 0, pieces: 0 })
    })
    //
    // Kaplay makes a texture bare and lays the picture on it: one piece, or on a packer's page many.
    //
    wrap('texSubImage2D', function (args) {
      const known = opt.textures.get(bound.get(this))
      if (!known) return
      known.pieces++
      known.kind = known.pieces === 1 ? kindOf(args.at(-1)) : 'a page of many'
      known.by = makers() || known.by
      known.empty = known.pieces === 1 ? emptyShare(args.at(-1)) : null
    })
    wrap('deleteTexture', ([texture]) => opt.textures.delete(texture))
    wrap('drawElements', () => opt.draws++)
    const lose = Gl.prototype.getExtension
    Gl.prototype.getExtension = function (name) {
      const found = lose.call(this, name)
      if (name !== 'WEBGL_lose_context' || !found) return found
      return { loseContext: () => {
        opt.textures.clear()
        found.loseContext()
      }, restoreContext: () => found.restoreContext() }
    }
  }
  //
  // The page's own time a frame.
  //
  const ask = window.requestAnimationFrame.bind(window)
  let stamp = 0
  let spent = 0
  window.requestAnimationFrame = fn => ask(time => {
    if (time !== stamp) {
      opt.isTiming && stamp && opt.frames.push(spent)
      spent = 0
      stamp = time
    }
    const from = performance.now()
    fn(time)
    spent += performance.now() - from
  })
}

//
// The scene's inst (with its k) in the page, by serve.mjs's handles.
//
export const SCENE_INST = 'window.__forest ?? window.__cave ?? window.__menu ?? window.__ready'
export const MB = 1048576
export const mb = bytes => (bytes / MB).toFixed(1)
