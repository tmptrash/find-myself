import { versioned } from './asset-url.js'
//
// Every compact picture lies beside its WebP as an AVIF too (scripts/avif.js:
// about half the weight, quicker to decode). The code names the WebP; the
// AVIF is what is asked for where the browser can read one (found out once
// a page, on a picture of one pixel — PROBE — as this module comes in), the
// WebP where it cannot (Safari before 16.4).
//
const PROBE = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKG1kYXQSAAoIGAAGiAhoNCAyEh7Hh4VZ3///4sAAAJA1jjx+rQ=='
const COMPACT_WEBP = /(\/|^)(compact\/[^/?]+)\.webp$/
const AVIF = '$1$2.avif'
const avifReads = canReadAvif()

/**
 * The address a compact picture is to be asked for at in this browser: its
 * AVIF where that can be read, itself otherwise, in this build's version.
 * @param {string} url - The picture's WebP ('./forest/compact/hill.webp')
 * @returns {Promise<string>}
 */
export async function pictureUrl(url) {
  return versioned(await avifReads ? url.replace(COMPACT_WEBP, AVIF) : url)
}
function canReadAvif() {
  const img = new Image()
  img.src = PROBE
  return img.decode().then(() => img.width > 0, () => false)
}
