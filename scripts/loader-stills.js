import { readFileSync } from 'node:fs'
import { join } from 'node:path'
//
// The stills of the loader's eyes (PART: the big one in the middle of its
// circle, the small one at the start of its root; made by compact-assets.js — npm run compact), put into index.html's style
// as it is served or built, in place of MARKER: the eye stands there from
// the first paint, before the game's code or the eye's picture has come in
// (on a slow line that is seconds). `style` names the loader's (forest,
// cave), `src` the picture it is drawn from, `url` the still under assets/.
//
export const PART = { BIG: 'still', SMALL: 'small' }
export const LOADER_STILLS = [
  { style: 'forest', part: PART.BIG, src: 'forest/eye_line.png', url: 'forest/compact/eye_still.webp' },
  { style: 'cave', part: PART.BIG, src: 'cave0/eye_line.png', url: 'cave0/compact/eye_still.webp' },
  { style: 'forest', part: PART.SMALL, src: 'forest/loader_kit.png', url: 'forest/compact/eye_small.webp' },
  { style: 'cave', part: PART.SMALL, src: 'cave0/loader_kit.png', url: 'cave0/compact/eye_small.webp' }
]
const MARKER = '/* loader-stills */'
const ASSETS = 'assets'

/**
 * The plugin putting the stills into the page.
 * @returns {Object} Vite plugin
 */
export function create() {
  let root = process.cwd()
  return {
    name: 'loader-stills',
    configResolved: config => (root = config.root),
    transformIndexHtml: { order: 'pre', handler: html => html.replace(MARKER, () => LOADER_STILLS.map(still => ruleOf(root, still)).join('\n  ')) }
  }
}
//
// A still's style rule, the picture in it.
//
function ruleOf(root, still) {
  const bytes = readFileSync(join(root, ASSETS, still.url))
  return `.loader-${still.part}.${still.style} { background-image: url(data:image/webp;base64,${bytes.toString('base64')}) }`
}
