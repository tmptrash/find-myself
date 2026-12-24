import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
//
// The AVIF beside every compact WebP of a picture: about half its weight at
// the same look, and quicker to decode. The game takes it where the browser
// can (src/utils/picture-format.js) and the WebP where it cannot. Written by
// avif.py (Python 3 with Pillow: no encoder in Node or in Chromium's canvas),
// out of the picture without losses.
//
// QUALITY is the colours'; FINE that of the sheets the game reads by colour
// and of the hero's hairline outline, kept at full colour resolution. The
// alpha is packed on its own, far more closely than the colours: the game cuts
// shapes out by it (ALPHA: within 10 of 255 of the original's, a clear pixel
// never over 5 — under every threshold the code cuts at; FINE_ALPHA: exact).
//
const PYTHON = 'python3'
const SCRIPT = 'scripts/avif.py'
const EXT = '.avif'
const WEBP = /\.webp$/
const QUALITY = 75
const FINE = 92
const ALPHA = 10
const FINE_ALPHA = 0
const MAX_OUTPUT = 1 << 20

/**
 * Encodes pictures as AVIF, each beside its WebP.
 * @param {Array<{url: string, data: string, fine: boolean}>} pictures - Each one's WebP file, the picture itself without losses (base64 of a WebP), and whether it is a fine one (FINE)
 * @returns {Array<number>} The files' sizes, bytes
 */
export function encodeAvif(pictures) {
  if (!pictures.length) return []
  const dir = mkdtempSync(join(tmpdir(), 'rootward-avif-'))
  const jobs = pictures.map((picture, i) => jobOf(dir, picture, i))
  return JSON.parse(execFileSync(PYTHON, [SCRIPT], { input: JSON.stringify(jobs), maxBuffer: MAX_OUTPUT }).toString())
}
//
// One picture's job for avif.py, its lossless copy put in the temp folder.
//
function jobOf(dir, { url, data, fine }, i) {
  const src = join(dir, `${i}-${basename(url)}`)
  writeFileSync(src, Buffer.from(data, 'base64'))
  return { src, out: url.replace(WEBP, EXT), quality: fine ? FINE : QUALITY, alpha: fine ? FINE_ALPHA : ALPHA, full: fine }
}
