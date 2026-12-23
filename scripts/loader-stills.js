import { readFileSync } from 'node:fs'
import { join } from 'node:path'
//
// The stills of the loader (PART: the hero in the middle of its circle, the
// same for every level, and a level's eye at the start of its stalk; made by
// compact-assets.js — npm run compact), put into index.html's style as it is
// served or built, in place of MARKER: they stand there from the first
// paint, before the game's code or the hero's picture has come in (on a slow
// line that is seconds). `style` names the loader's (forest, cave), `src` the
// picture the hero or the eye is drawn from, `url` the
// still under assets/.
//
export const PART = { HERO: 'still', EYE: 'small' }
export const LOADER_STILLS = [
  { style: null, part: PART.HERO, src: 'hero.png', url: 'compact/loader_hero_still.webp' },
  { style: 'forest', part: PART.EYE, src: 'forest/compact/loader_kit.webp', url: 'forest/compact/eye_small.webp' },
  { style: 'cave', part: PART.EYE, src: 'cave0/compact/loader_kit.webp', url: 'cave0/compact/eye_small.webp' }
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
  const level = still.style ? `.${still.style}` : ''
  return `.loader-${still.part}${level} { background-image: url(data:image/webp;base64,${bytes.toString('base64')}) }`
}
