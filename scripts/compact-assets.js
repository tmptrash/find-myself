import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, basename, extname, join } from 'node:path'
import { brotliCompressSync, constants as zlib } from 'node:zlib'
import puppeteer from 'puppeteer'
import { LOADER_STILLS, PART } from './loader-stills.js'
//
// Makes the compact copies of the game's assets (npm run compact): the
// originals stay as they are in assets/; beside each one's folder a
// `compact` folder gets the copy the game loads.
//
// A picture's is a WebP of it — what the game never cuts out of it
// wiped (`erase` boxes, or all but the `keep` boxes), a painted checker
// background (`checker`) turned into transparency, cropped to what is
// left of it (PAD px round), scaled down to `scale` of its size (the
// most the game draws it at, with room: measured on a 4K screen too,
// where the menu and the ready screen draw the forest larger) and saved
// at `quality` (NEAR_LOSSLESS for the sheets the game reads by colour —
// the soil's edges and top, its block — and for the hero's hairline
// outline; LOSSY for the rest). The game loads the
// copies (forest-picture.js loadPictureImage): each is drawn back onto a
// canvas of its original's size at its crop's place (MANIFEST: written
// here), so every rect the code cuts in the original's pixels still
// holds. Run again after an original is changed.
//
// The pictures are read, scaled and encoded in headless Chromium (no
// image library: the same decoder and canvas the game uses): halved step
// by step down to twice the size wanted (HALVE), then drawn to it with
// high quality smoothing.
//
// A long recording's (SOUNDS) is an AAC of it at `bitrate` (.m4a, made by
// macOS's afconvert — the script's sounds are made on a Mac only; AAC_MODE:
// constrained VBR at the encoder's best quality): the birds weigh half
// of their MP3 and decode to the same length, start and loudness. The short ones (steps, taps, the swamp's
// squelch) stay MP3: a few KB each, an AAC of them is no smaller.
//
// A second copy of one original (HERO_FIGURE: the loader's hero, off his sheet)
// is named by `out`.
//
// The loader's stills (loader-stills.js) are its hero alone, watching, and
// each level's eye with no stalk grown yet, drawn by the loader's own code
// (the page reads the modules from disk) STILL_SCALE px a unit (a desktop
// shows the loader 1.94 CSS px a unit), see-through round them.
//
// Named on the command line (`npm run compact -- cave0/x.png …`; an eye's
// still by its own name, forest/compact/eye_small.webp), only
// those pictures are made again (ONLY), the rest's entries in MANIFEST
// kept as they are; no sounds, no fonts then.
//
// A font's (FONTS) is a WOFF2 of it (woff2Of): its tables as they are —
// glyf and loca marked untransformed (WOFF2_PLAIN), the rest need no
// mark — in one Brotli stream; every glyph and metric is the TTF's own.
// Their stylesheet (FONT_CSS) is copied naming the WOFF2s, under a name
// of its own (the build keeps a file by its name: the original
// stylesheet, kept, would keep the TTFs it names).
//
const ASSETS = 'assets'
const OUT_DIR = 'compact'
const OUT_EXT = '.webp'
const MANIFEST = 'src/compact-assets.js'
const PAD = 4
const NEAR_LOSSLESS = 1
const LOSSY = 0.9
const HALVE = 2
const STILL_SCALE = 2
const STILL_QUALITY = 0.8
const SMALL_SIDE = 64
//
// The page the stills are drawn on: an address nothing serves, every
// request for it answered from the project's files (serveSource).
//
const SOURCE_ORIGIN = 'http://stills.invalid/'
const SOURCE_DIR = 'src/'
const CHECKER = { spread: 18, light: 170 }
const KB = 1024
const KB_RATE = 1000
const SOUNDS = [
  { src: 'sounds/birds.mp3', bitrate: 96000 }
]
const SOUND_EXT = '.m4a'
const AAC_MODE = ['-f', 'm4af', '-d', 'aac', '-q', '127', '-s', '2']
const FONTS = ['fonts/JetBrainsMono_Regular.ttf', 'fonts/JetBrainsMono_Bold.ttf']
const FONT_EXT = '.woff2'
const FONT_CSS = { src: 'fonts/jetbrains_mono.css', out: 'fonts/compact/jetbrains_mono_compact.css' }
const FONT_CSS_URL = /url\('\.\/(\w+)\.ttf'\) format\('truetype'\)/g
//
// The fonts' two containers. An sfnt (TTF): its header SFNT.header bytes
// (its table count at SFNT.count), then a record of SFNT.record bytes a
// table (its 4-letter tag first, where it lies at SFNT.offset, how long
// at SFNT.length). A WOFF2: its header WOFF2.header bytes (its fields at
// WOFF2.at), then an entry a table — a byte holding the table's place in
// WOFF2_TAGS (WOFF2.anyTag and the tag itself after it for one not
// there) and, for glyf and loca, WOFF2_PLAIN; then its length in base 128
// (BASE128: seven bits a byte, every byte but the last marked) — then
// the tables' Brotli stream, the file filled up with zeros to a length of
// whole 4 bytes (ROUND4: its decoders round the stream's end up to that
// and refuse a file shorter than it).
//
const SFNT = { header: 12, record: 16, count: 4, tag: 4, offset: 8, length: 12 }
const WOFF2 = { signature: 0x774F4632, header: 48, anyTag: 63, at: { flavor: 4, length: 8, tables: 12, sfntSize: 16, packedSize: 20 } }
const WOFF2_PLAIN = 0xC0
const WOFF2_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill']
const BASE128 = { bits: 7, mask: 0x7F, more: 0x80 }
const ROUND4 = 3
//
// What no code ever cuts out of a sheet (the cave atlas': most of the
// second plants sheet's upright ones, a bush; the forest stones' row of
// dry-stone walls), wiped from their sheets' copies: boxes x1, y1, x2, y2
// no nearer than a few px to any piece the game cuts.
//
const UNCUT = {
  forestStones: [[0, 520, 183, 665], [183, 520, 395, 650], [395, 526, 1300, 625], [1300, 526, 2172, 616]],
  plants2: [[2, 16, 174, 142], [170, 26, 359, 144], [360, 22, 508, 141], [504, 15, 678, 141], [681, 4, 864, 140], [861, 12, 1022, 141], [1016, 33, 1191, 142], [1176, 7, 1378, 151], [1366, 21, 1534, 133], [4, 163, 159, 280], [162, 164, 324, 278], [625, 164, 764, 282], [767, 167, 924, 281], [926, 164, 1060, 282], [1368, 164, 1532, 280]],
  plants: [[615, 713, 744, 831]]
}
//
// The stones the cave's lake is laid with (cave-lake-bed.js STONES), all its
// sheet's copy keeps: their boxes in cave-atlas.js, a few px wider.
//
const LAKE_STONES = [[345, 25, 141, 86], [883, 23, 183, 130], [324, 125, 113, 78], [1019, 130, 77, 51], [201, 229, 168, 89], [973, 199, 181, 125], [543, 274, 163, 104], [1179, 237, 122, 99], [852, 296, 105, 60], [358, 397, 195, 112], [963, 358, 89, 57], [988, 457, 73, 55], [268, 515, 189, 101], [486, 531, 100, 72], [1083, 538, 119, 67], [549, 727, 147, 104], [973, 746, 151, 101], [1218, 736, 107, 61], [825, 780, 118, 73], [1093, 837, 136, 88]]
//
// The hero's whole figure on his sheet (its last idle one, with its painted
// legs): the loader's (loader-hero.js).
//
const HERO_FIGURE = [1980, 470, 104, 168]
const PICTURES = [
  { src: 'cave0/aphid_light.png', scale: 0.1, erase: [[1144, 540, 1292, 768], [740, 540, 884, 768], [944, 540, 1084, 768], [1156, 804, 1268, 1032], [744, 804, 856, 1032], [948, 804, 1056, 1032]] },
  { src: 'cave0/corners.png', scale: 0.5, quality: NEAR_LOSSLESS },
  { src: 'cave0/dirty_mushrooms.png', scale: 0.4, keep: [[1112, 23, 313, 321], [712, 717, 293, 340]] },
  { src: 'cave0/ground_block.png', scale: 0.5, quality: NEAR_LOSSLESS },
  { src: 'cave0/ground_stones.png', scale: 0.95 },
  { src: 'cave0/ground_top.png', scale: 0.45, quality: NEAR_LOSSLESS },
  { src: 'cave0/hole0.png', scale: 0.84 },
  { src: 'cave0/hole1.png', scale: 0.84 },
  { src: 'cave0/hole2.png', scale: 0.84 },
  { src: 'cave0/hole3.png', scale: 0.84 },
  { src: 'cave0/worm_holes.png', scale: 0.88 },
  { src: 'cave0/haggy_waggy.png', scale: 0.5 },
  { src: 'cave0/loader_kit.png', scale: 0.78 },
  { src: 'cave0/jumpers.png', scale: 0.3 },
  { src: 'cave0/level_start.png', scale: 0.6 },
  { src: 'cave0/mushroom.png', scale: 0.2 },
  { src: 'cave0/plant_left.png', scale: 0.4, erase: [[116, 676, 224, 1020]] },
  { src: 'cave0/plant_mid.png', scale: 0.65 },
  { src: 'cave0/plant_right.png', scale: 0.5 },
  { src: 'cave0/plants.png', scale: 0.75, erase: UNCUT.plants },
  { src: 'cave0/plants2.png', scale: 0.6, erase: UNCUT.plants2 },
  { src: 'cave0/plants_big.png', scale: 0.65, checker: true },
  { src: 'cave0/plants_big2.png', scale: 0.65 },
  { src: 'cave0/platforms.png', scale: 0.2, keep: [[361, 937, 559, 286]] },
  { src: 'cave0/roots.png', scale: 0.65 },
  { src: 'cave0/runner.png', scale: 0.15 },
  { src: 'cave0/slug.png', scale: 0.15 },
  { src: 'cave0/small_plants.png', scale: 0.65 },
  { src: 'cave0/stones.png', scale: 0.75, keep: LAKE_STONES },
  { src: 'cave0/stones_all.png', scale: 0.6 },
  { src: 'cave0/strider.png', scale: 0.25 },
  { src: 'cave0/triton_no_eyes.png', scale: 0.25 },
  { src: 'cave0/wilted_flowers.png', scale: 0.8 },
  { src: 'cave0/woodlouse.png', scale: 0.15, checker: true },
  { src: 'cave0/worm.png', scale: 0.1 },
  { src: 'forest/apple_bug.png', scale: 0.7 },
  { src: 'forest/big_mushrooms.png', scale: 0.85, checker: true, erase: [[1208, 580, 1412, 736], [516, 352, 704, 508], [68, 116, 236, 276], [752, 816, 940, 968], [1004, 824, 1160, 968], [528, 832, 692, 964], [760, 132, 940, 272], [524, 592, 704, 736], [768, 360, 940, 504], [292, 348, 460, 508], [288, 808, 456, 968], [764, 584, 932, 736], [308, 132, 452, 268], [68, 352, 224, 508], [528, 132, 684, 260], [1228, 808, 1380, 964], [1224, 368, 1376, 504], [1224, 124, 1368, 268], [1016, 368, 1140, 508], [1024, 576, 1136, 736], [68, 840, 208, 968]] },
  { src: 'forest/bombs.png', scale: 0.45 },
  { src: 'forest/bushes.png', scale: 0.95 },
  { src: 'forest/bushes_mid.png', scale: 1 },
  { src: 'forest/clouds.png', scale: 1 },
  { src: 'forest/dialog.png', scale: 1 },
  { src: 'forest/elements_ground.png', scale: 0.6 },
  { src: 'forest/eye_line.png', scale: 0.8 },
  { src: 'forest/loader_kit.png', scale: 0.78 },
  { src: 'forest/grass.png', scale: 0.6 },
  { src: 'forest/hill.png', scale: 0.8 },
  { src: 'forest/left_tree.png', scale: 1 },
  { src: 'forest/level_end.png', scale: 0.6 },
  { src: 'forest/level_start.png', scale: 0.6 },
  { src: 'forest/mushrooms.png', scale: 0.6 },
  { src: 'forest/propeller.png', scale: 1 },
  { src: 'forest/right_tree.png', scale: 1 },
  { src: 'forest/stones.png', scale: 0.75, erase: UNCUT.forestStones },
  { src: 'forest/trees_far.png', scale: 1 },
  { src: 'forest/trees_mid.png', scale: 1 },
  { src: 'forest/tunnel.png', scale: 0.4 },
  { src: 'forest/water_flower.png', scale: 0.2 },
  { src: 'hero.png', scale: 1, quality: NEAR_LOSSLESS },
  { src: 'hero.png', out: 'loader_hero', scale: 1, keep: [HERO_FIGURE], quality: NEAR_LOSSLESS },
  { src: 'menu.png', scale: 1, keep: [[368, 4, 342, 1442]] },
  { src: 'title.png', scale: 0.7 }
]

const ONLY = process.argv.slice(2)
const browser = await puppeteer.launch({ headless: true })
const page = await browser.newPage()
await page.addScriptTag({ content: [compactPicture, clearChecker, isChecker, clearBox, keepOnly, inkBox, scaleDown, blobBase64].map(String).join('\n') })
const kept = ONLY.length ? (await import(`../${MANIFEST}`)).COMPACT_ASSETS : {}
const manifest = {}
let before = 0
let after = 0
for (const pic of PICTURES) {
  const url = compactUrl(pic.src, OUT_EXT, pic.out)
  if (ONLY.length && !ONLY.includes(pic.src)) {
    kept[url] && (manifest[url] = kept[url])
    continue
  }
  const made = await page.evaluate(job => window.compactPicture(job), jobOf(pic))
  manifest[url] = { w: made.w, h: made.h, x: made.box.x, y: made.box.y, cw: made.box.w, ch: made.box.h }
  tally(pic.src, save(url, Buffer.from(made.data, 'base64')), `${made.ow}x${made.oh}`)
}
const stills = LOADER_STILLS.filter(still => !ONLY.length || ONLY.includes(still.src) || ONLY.includes(still.url))
stills.length && await makeStills(stills)
await browser.close()
writeFileSync(MANIFEST, manifestModule(manifest))
if (!ONLY.length) {
  SOUNDS.forEach(sound => tally(sound.src, compactSound(sound), `${sound.bitrate / KB_RATE} kbps`))
  FONTS.forEach(font => tally(font, save(compactUrl(font, FONT_EXT), woff2Of(readFileSync(join(ASSETS, font)))), 'woff2'))
  save(FONT_CSS.out, Buffer.from(readFileSync(join(ASSETS, FONT_CSS.src), 'utf8').replace(FONT_CSS_URL, `url('./$1${FONT_EXT}') format('woff2')`)))
}
process.stdout.write(`all ${Math.round(before / KB)}K -> ${Math.round(after / KB)}K\n`)
//
// The loader's stills (see the header).
//
async function makeStills(list) {
  const source = await browser.newPage()
  await source.setRequestInterception(true)
  source.on('request', serveSource)
  await source.goto(SOURCE_ORIGIN)
  for (const still of list) {
    const job = { style: still.style, scale: STILL_SCALE, quality: STILL_QUALITY, side: SMALL_SIDE, figure: HERO_FIGURE }
    still.src && (job.dataUrl = `data:image/${still.src.split('.').pop()};base64,${readFileSync(join(ASSETS, still.src)).toString('base64')}`)
    job.crop = manifest[still.src] ?? kept[still.src]
    const data = await source.evaluate(still.part === PART.HERO ? drawHeroStill : drawEyeStill, job)
    process.stdout.write(`${still.url.padEnd(34)} ${String(Math.round(save(still.url, Buffer.from(data, 'base64')) / KB)).padStart(5)}K\n`)
  }
}
//
// The stills' page: itself empty, its modules the project's own files.
//
function serveSource(request) {
  const url = new URL(request.url())
  if (url.protocol === 'data:') return request.continue()
  const path = url.pathname.slice(1)
  if (path.startsWith(SOURCE_DIR)) return request.respond({ contentType: 'text/javascript', body: readFileSync(path) })
  request.respond({ contentType: 'text/html', body: '<!doctype html>' })
}
//
// In the page: the hero's still — the loader's stage at 0 % with his picture,
// he drawn on a canvas of his own, the padding cut off.
//
async function drawHeroStill(job) {
  const Stage = await import('/src/utils/loader-stage.js')
  const { figureOf } = await import('/src/utils/loader-hero.js')
  const newCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
  const sheet = await createImageBitmap(await (await fetch(job.dataUrl)).blob())
  const [x, y, w, h] = job.figure
  const stage = Stage.create(Stage.STYLE.FOREST)
  Stage.setHero(stage, figureOf(await createImageBitmap(sheet, x, y, w, h), { x, y }, newCanvas))
  const size = Stage.sizeOf(job.scale)
  const hero = newCanvas(size.width, size.height)
  Stage.onDraw(stage, newCanvas(size.width, size.height).getContext('2d'), job.scale, 0, hero.getContext('2d'))
  const pad = Stage.PAD * job.scale
  const still = newCanvas(size.width - pad * 2, size.height - pad * 2)
  still.getContext('2d').drawImage(hero, -pad, -pad)
  return still.toDataURL('image/webp', job.quality).split(',')[1]
}
//
// In the page: a level's eye's still, a square of SMALL_SIDE units round its
// middle (index.html's .loader-small), looking straight ahead.
//
async function drawEyeStill(job) {
  const StalkEye = await import('/src/utils/loader-stalk-eye.js')
  const Stage = await import('/src/utils/loader-stage.js')
  const stage = Stage.create(job.style)
  const { eye } = stage
  Stage.setKit(stage, job.style, await createImageBitmap(await (await fetch(job.dataUrl)).blob()), job.crop)
  const { x, y } = StalkEye.headAt(eye, 0)
  const canvas = Object.assign(document.createElement('canvas'), { width: job.side * job.scale, height: job.side * job.scale })
  const ctx = canvas.getContext('2d')
  ctx.scale(job.scale, job.scale)
  ctx.translate(job.side / 2 - x, job.side / 2 - y)
  StalkEye.onDraw(eye, ctx, 0, stage.kits[job.style])
  return canvas.toDataURL('image/webp', job.quality).split(',')[1]
}
//
// A compact copy written under assets/ (its folder made); its size.
//
function save(url, bytes) {
  const out = join(ASSETS, url)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, bytes)
  return bytes.length
}
//
// One asset's line of the report, its sizes added to the totals.
//
function tally(src, now, note) {
  const was = readFileSync(join(ASSETS, src)).length
  before += was
  after += now
  process.stdout.write(`${src.padEnd(34)} ${String(Math.round(was / KB)).padStart(6)}K -> ${String(Math.round(now / KB)).padStart(5)}K  ${note}\n`)
}
//
// What the page is given for one picture.
//
function jobOf(pic) {
  const bytes = readFileSync(join(ASSETS, pic.src))
  return {
    dataUrl: `data:image/png;base64,${bytes.toString('base64')}`,
    scale: pic.scale,
    quality: pic.quality ?? LOSSY,
    erase: pic.erase ?? [],
    keep: pic.keep ?? null,
    checker: pic.checker ? CHECKER : null,
    pad: PAD,
    halve: HALVE
  }
}
//
// An asset's compact copy, beside its original in that folder's `compact`,
// under its name (or `out`) with the copy's ending.
//
function compactUrl(src, ext, out = basename(src, extname(src))) {
  const dir = dirname(src)
  const name = out + ext
  return dir === '.' ? `${OUT_DIR}/${name}` : `${dir}/${OUT_DIR}/${name}`
}
//
// A recording's AAC copy (see SOUNDS); its size.
//
function compactSound(sound) {
  const out = join(ASSETS, compactUrl(sound.src, SOUND_EXT))
  mkdirSync(dirname(out), { recursive: true })
  execFileSync('afconvert', [join(ASSETS, sound.src), '-o', out, ...AAC_MODE, '-b', String(sound.bitrate)])
  return readFileSync(out).length
}
//
// A TrueType font as WOFF2 (see WOFF2): its tables as they are, in the
// order its records name them, in one Brotli stream.
//
function woff2Of(ttf) {
  const count = ttf.readUInt16BE(SFNT.count)
  const tables = Array.from({ length: count }, (_, i) => tableOf(ttf, SFNT.header + i * SFNT.record))
  const directory = Buffer.concat(tables.map(woff2Entry))
  const packed = brotliCompressSync(Buffer.concat(tables.map(table => table.data)), { params: { [zlib.BROTLI_PARAM_MODE]: zlib.BROTLI_MODE_FONT, [zlib.BROTLI_PARAM_QUALITY]: zlib.BROTLI_MAX_QUALITY } })
  const header = Buffer.alloc(WOFF2.header)
  const end = WOFF2.header + directory.length + packed.length
  const fill = Buffer.alloc(((end + ROUND4) & ~ROUND4) - end)
  header.writeUInt32BE(WOFF2.signature, 0)
  header.writeUInt32BE(ttf.readUInt32BE(0), WOFF2.at.flavor)
  header.writeUInt32BE(end + fill.length, WOFF2.at.length)
  header.writeUInt16BE(count, WOFF2.at.tables)
  header.writeUInt32BE(SFNT.header + count * SFNT.record + tables.reduce((sum, table) => sum + ((table.data.length + ROUND4) & ~ROUND4), 0), WOFF2.at.sfntSize)
  header.writeUInt32BE(packed.length, WOFF2.at.packedSize)
  return Buffer.concat([header, directory, packed, fill])
}
function tableOf(ttf, at) {
  const offset = ttf.readUInt32BE(at + SFNT.offset)
  return { tag: ttf.toString('latin1', at, at + SFNT.tag), data: ttf.subarray(offset, offset + ttf.readUInt32BE(at + SFNT.length)) }
}
function woff2Entry(table) {
  const known = WOFF2_TAGS.indexOf(table.tag)
  const plain = table.tag === 'glyf' || table.tag === 'loca' ? WOFF2_PLAIN : 0
  return Buffer.concat([Buffer.from([(known < 0 ? WOFF2.anyTag : known) | plain]), Buffer.from(known < 0 ? table.tag : '', 'latin1'), base128(table.data.length)])
}
function base128(n) {
  const out = [n & BASE128.mask]
  for (let rest = n >>> BASE128.bits; rest; rest >>>= BASE128.bits) out.unshift((rest & BASE128.mask) | BASE128.more)
  return Buffer.from(out)
}
//
// The data module the game reads its compact pictures' places from.
//
function manifestModule(entries) {
  const lines = Object.entries(entries).map(([url, e]) => `  '${url}': { w: ${e.w}, h: ${e.h}, x: ${e.x}, y: ${e.y}, cw: ${e.cw}, ch: ${e.ch} }`)
  return [
    '//',
    '// The compact copies of the game\'s pictures (made by',
    '// scripts/compact-assets.js — npm run compact; do not edit by hand): for',
    '// each, its original\'s size (w, h) and where in it the copy was cropped',
    '// from (x, y, cw, ch) — the copy is drawn back there, on a canvas of the',
    '// original\'s size, as it loads (forest-picture.js loadPictureImage).',
    '//',
    'export const COMPACT_ASSETS = {',
    lines.join(',\n'),
    '}',
    ''
  ].join('\n')
}
//
// In the page: one picture made compact (see the header) — its WebP as
// base64, its original's size, its crop and the copy's size.
//
async function compactPicture(job) {
  const img = new Image()
  img.src = job.dataUrl
  await img.decode()
  const w = img.naturalWidth
  const h = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const image = ctx.getImageData(0, 0, w, h)
  job.checker && clearChecker(image, job.checker)
  job.erase.forEach(box => clearBox(image, box))
  job.keep && keepOnly(image, job.keep)
  ctx.putImageData(image, 0, 0)
  const box = inkBox(image, job.pad)
  const out = scaleDown(canvas, box, job.scale, job.halve)
  const blob = await new Promise(done => out.toBlob(done, 'image/webp', job.quality))
  return { w, h, box, ow: out.width, oh: out.height, data: await blobBase64(blob) }
}
//
// A painted checker background cleared: every checker-like pixel (light,
// colourless) reachable from the picture's edge (what lies inside a
// shape's contour stays, as the game's own keying leaves it).
//
function clearChecker(image, key) {
  const { width: w, height: h, data } = image
  const seen = new Uint8Array(w * h)
  const queue = []
  for (let x = 0; x < w; x++) queue.push(x, (h - 1) * w + x)
  for (let y = 0; y < h; y++) queue.push(y * w, y * w + w - 1)
  while (queue.length) {
    const p = queue.pop()
    if (seen[p] || !isChecker(data, p, key)) continue
    seen[p] = 1
    data[p * 4 + 3] = 0
    const x = p % w
    x > 0 && queue.push(p - 1)
    x < w - 1 && queue.push(p + 1)
    p >= w && queue.push(p - w)
    p < w * (h - 1) && queue.push(p + w)
  }
}
function isChecker(data, p, key) {
  const r = data[p * 4]
  const g = data[p * 4 + 1]
  const b = data[p * 4 + 2]
  return Math.max(r, g, b) - Math.min(r, g, b) < key.spread && (r + g + b) / 3 > key.light
}
function clearBox(image, [x1, y1, x2, y2]) {
  const { width: w, data } = image
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) data[(y * w + x) * 4 + 3] = 0
  }
}
//
// All of a picture cleared but its `keep` boxes (x, y, w, h).
//
function keepOnly(image, keep) {
  const { width: w, height: h, data } = image
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      keep.some(([kx, ky, kw, kh]) => x >= kx && x < kx + kw && y >= ky && y < ky + kh) || (data[(y * w + x) * 4 + 3] = 0)
    }
  }
}
//
// The box round everything not transparent, `pad` px more, within the
// picture.
//
function inkBox(image, pad) {
  const { width: w, height: h, data } = image
  let x1 = w
  let y1 = h
  let x2 = -1
  let y2 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!data[(y * w + x) * 4 + 3]) continue
      x < x1 && (x1 = x)
      x > x2 && (x2 = x)
      y < y1 && (y1 = y)
      y > y2 && (y2 = y)
    }
  }
  if (x2 < 0) return { x: 0, y: 0, w: 1, h: 1 }
  const x = Math.max(0, x1 - pad)
  const y = Math.max(0, y1 - pad)
  return { x, y, w: Math.min(w, x2 + 1 + pad) - x, h: Math.min(h, y2 + 1 + pad) - y }
}
//
// A crop of a canvas at `scale` of its size: halved while still more than
// `halve` times too big, then drawn to its size.
//
function scaleDown(canvas, box, scale, halve) {
  const tw = Math.max(1, Math.round(box.w * scale))
  const th = Math.max(1, Math.round(box.h * scale))
  let src = canvas
  let sx = box.x
  let sy = box.y
  let sw = box.w
  let sh = box.h
  while (sw > tw * halve && sh > th * halve) {
    const half = document.createElement('canvas')
    half.width = Math.ceil(sw / 2)
    half.height = Math.ceil(sh / 2)
    const ctx = half.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, half.width, half.height)
    src = half
    sx = 0
    sy = 0
    sw = half.width
    sh = half.height
  }
  const out = document.createElement('canvas')
  out.width = tw
  out.height = th
  const ctx = out.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th)
  return out
}
async function blobBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i])
  return btoa(text)
}
