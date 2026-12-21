import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
//
// Moss along every edge of the ground — tops, ceilings, walls, the lake's
// bed: small uneven patches, thin here, thick there, bare between them.
// A band along the ground's edge is what is left of the ground once the
// ground itself, moved a band's depth each way (TURNS ways), is taken out;
// the band is filled from a tile of moss laid in the world (so the
// terrain's tiles meet), and drawn over the ground. Two bands: a thin one
// in wide patches and a deep one in small rare ones (BANDS: px deep, how
// many patches a tile, their radius r..+range, opacity). No pixel read.
//
// The tile is TILE px a side, seamless: STRANDS short strands of the moss's
// tones (cfg earth.moss, dark to lit), STRAND_LEN..+RANGE px long, kept
// where its patches lie.
//
const MOSS = CAVE_CFG.earth.moss
const BANDS = [
  { deep: 4, patches: 38, r: 26, range: 70, alpha: 0.95, seed: 611 },
  { deep: 9, patches: 24, r: 14, range: 40, alpha: 0.9, seed: 612 }
]
const TURNS = 8
const TILE = 512
const STRANDS = 64000
const STRAND_LEN = 1.5
const STRAND_LEN_RANGE = 3
const STRAND_W = 1.1
const PATCH_SOLID = 0.45
const tiles = new Map()

/**
 * Lays the moss over a painted ground.
 * @param {HTMLCanvasElement} ground - The ground, its light already taken off
 * @param {number} x - World X of its left
 * @param {number} y - World Y of its top
 */
export function paint(ground, x, y) {
  const band = canvasOf(ground.width, ground.height)
  const inner = canvasOf(ground.width, ground.height)
  const bands = BANDS.map(look => {
    paintInner(inner, ground, look.deep)
    const out = canvasOf(ground.width, ground.height)
    paintBand(band, ground, inner, look, x, y)
    out.getContext('2d').drawImage(band, 0, 0)
    return out
  })
  const ctx = ground.getContext('2d')
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  bands.forEach((canvas, i) => {
    ctx.globalAlpha = BANDS[i].alpha
    ctx.drawImage(canvas, 0, 0)
    canvas.width = 0
  })
  ctx.restore()
  band.width = 0
  inner.width = 0
}

//
// The ground less what lies within `deep` px of its edge: only where every
// moved copy of it still covers.
//
function paintInner(inner, ground, deep) {
  const ctx = inner.getContext('2d')
  ctx.globalCompositeOperation = 'copy'
  ctx.drawImage(ground, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  for (let i = 0; i < TURNS; i++) {
    const turn = i / TURNS * Math.PI * 2
    ctx.drawImage(ground, Math.round(Math.cos(turn) * deep), Math.round(Math.sin(turn) * deep))
  }
}
function paintBand(band, ground, inner, look, x, y) {
  const ctx = band.getContext('2d')
  ctx.globalCompositeOperation = 'copy'
  ctx.drawImage(ground, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.drawImage(inner, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.save()
  ctx.translate(-x, -y)
  ctx.fillStyle = ctx.createPattern(mossTile(look), 'repeat')
  ctx.fillRect(x, y, band.width, band.height)
  ctx.restore()
}
//
// A band's tile of moss, once per page.
//
function mossTile(look) {
  tiles.has(look.seed) || tiles.set(look.seed, newTile(look))
  return tiles.get(look.seed)
}
function newTile(look) {
  const rng = createSeededRandom(look.seed)
  const canvas = canvasOf(TILE, TILE)
  const ctx = canvas.getContext('2d')
  ctx.lineWidth = STRAND_W
  for (let i = 0; i < STRANDS; i++) paintStrand(ctx, rng)
  const patches = canvasOf(TILE, TILE)
  const pctx = patches.getContext('2d')
  for (let i = 0; i < look.patches; i++) paintPatch(pctx, rng, look)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(patches, 0, 0)
  patches.width = 0
  return canvas
}
function paintStrand(ctx, rng) {
  const x = rng() * TILE
  const y = rng() * TILE
  const turn = rng() * Math.PI * 2
  const len = STRAND_LEN + rng() * STRAND_LEN_RANGE
  ctx.strokeStyle = MOSS[Math.floor(rng() * MOSS.length)]
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + Math.cos(turn) * len, y + Math.sin(turn) * len)
  ctx.stroke()
}
//
// One soft round patch, drawn over the tile's sides too.
//
function paintPatch(ctx, rng, look) {
  const x = rng() * TILE
  const y = rng() * TILE
  const r = look.r + rng() * look.range
  for (const dx of [-TILE, 0, TILE]) {
    for (const dy of [-TILE, 0, TILE]) {
      const soft = ctx.createRadialGradient(x + dx, y + dy, r * PATCH_SOLID, x + dx, y + dy, r)
      soft.addColorStop(0, MOSS[0])
      soft.addColorStop(1, `${MOSS[0]}00`)
      ctx.fillStyle = soft
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
    }
  }
}
function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
