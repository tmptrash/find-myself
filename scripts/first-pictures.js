//
// The ready screen's files asked for by the page itself, before any of the
// game's code is in (index.html's own script puts them in the head as
// preloads): on a slow line they come in beside the code, not after it. Only
// what that screen always loads (FILES, under assets/): a picture by its AVIF
// — a browser that reads none passes such a preload by and the game asks for
// the WebP itself. The address must be the one the game asks for: with the
// build's key (build-key.js puts it on them).
//
const MARKER = '/* first-files */'
const PICTURE = { as: 'image', type: 'image/avif' }
const FONT = { as: 'font', type: 'font/woff2' }
const FILES = [
  { url: 'compact/loader_hero.avif', ...PICTURE },
  { url: 'fonts/compact/JetBrainsMono_Regular.woff2', ...FONT },
  { url: 'fonts/compact/JetBrainsMono_Bold.woff2', ...FONT },
  { url: 'compact/hero.avif', ...PICTURE },
  { url: 'forest/compact/eye_line.avif', ...PICTURE },
  { url: 'compact/title.avif', ...PICTURE },
  { url: 'cave0/compact/triton_no_eyes.avif', ...PICTURE },
  { url: 'forest/compact/bird.avif', ...PICTURE },
  { url: 'ready/compact/sky.avif', ...PICTURE },
  { url: 'ready/compact/kit.avif', ...PICTURE }
]

/**
 * The plugin writing the first files' list into the page's script. After
 * build-key.js in the list of plugins: its key is made by then.
 * @param {Object} buildKey - The plugin of build-key.js (its `api.key()`)
 * @returns {Object} Vite plugin
 */
export function create(buildKey) {
  return {
    name: 'first-pictures',
    transformIndexHtml: { order: 'pre', handler: html => html.replace(MARKER, () => listOf(buildKey.api.withKey)) }
  }
}
function listOf(withKey) {
  return FILES.map(file => JSON.stringify({ href: `./${withKey(file.url)}`, as: file.as, type: file.type })).join(',')
}
