//
// Every baked canvas's 2D context is made with this option: Chrome then
// rasterises the canvas on the CPU instead of giving it a GPU surface.
//
const SOFTWARE_CONTEXT_OPTS = { willReadFrequently: true }
const CONTEXT_TYPE_2D = '2d'

/**
 * Makes every 2D canvas context of the page CPU-backed. The game bakes
 * hundreds of canvases at launch (sprites, decor, grain), and Chrome gives
 * each one its own surface in the GPU process, beside the game's WebGL
 * canvas; every read, write or draw between such a canvas and one in memory
 * goes through a buffer as big as the canvas, kept for as long as the page
 * lives. On a phone GPU (e.g. Mali) that exhausted the memory and the WebGL
 * context was lost while the game was still launching; on a computer it held
 * some 700 MB more in the cave. Baked canvases are only drawn once and
 * uploaded as textures, so a CPU backing costs nothing at run time.
 * Call once, before the first canvas is created.
 * @returns {Object} Inst with the browser's own getContext
 */
export function create() {
  const inst = { originalGetContext: HTMLCanvasElement.prototype.getContext }
  patchGetContext(inst)
  return inst
}
//
// Replaces HTMLCanvasElement.getContext so 2D contexts are always CPU-backed
//
function patchGetContext({ originalGetContext }) {
  HTMLCanvasElement.prototype.getContext = function getContext(type, opts) {
    if (type !== CONTEXT_TYPE_2D) return originalGetContext.call(this, type, opts)
    return originalGetContext.call(this, type, { ...opts, ...SOFTWARE_CONTEXT_OPTS })
  }
}
