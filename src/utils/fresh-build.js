//
// A home-screen app (Chrome's installed page on Android) is not started
// anew by a tap on its icon: the system brings back the page it already
// holds, and that page keeps running the build it was loaded with — days
// after a newer one went out. The browser also keeps the page itself for
// a while (GitHub Pages: max-age 10 min). So the built game asks for its
// page again, past every cache, as it starts and whenever it comes back
// into view, and reloads if that page names another entry script than the
// one running (Vite gives every build's entry its own hashed name).
//
const ENTRY_SELECTOR = 'script[type="module"][src]'
const HTML_TYPE = 'text/html'
const VISIBLE = 'visible'
const WEB_PROTOCOLS = ['http:', 'https:']
//
// The entry a reload was made for (sessionStorage): if the page comes back
// still naming the old one, the reload is not tried again for it — no loop
// on a cache that keeps the old page.
//
const RELOADED_FOR = 'freshBuild.reloadedFor'

/**
 * Starts watching for a newer build of the game: checks once now and again
 * every time the page comes back into view, and reloads the page when its
 * server holds a build other than the running one. Does nothing on the dev
 * server (Vite reloads by itself) and off the web (Electron's file pages).
 * @returns {Object} Fresh-build inst
 */
export function create() {
  const inst = {
    entry: document.querySelector(ENTRY_SELECTOR)?.src ?? null,
    checking: false
  }
  if (!import.meta.env.PROD || !inst.entry || !WEB_PROTOCOLS.includes(location.protocol)) return inst
  document.addEventListener('visibilitychange', () => onVisibilityChange(inst))
  check(inst)
  return inst
}
//
// A page brought back into view is where a stale build shows: a home-screen
// app resumed from the background.
//
function onVisibilityChange(inst) {
  document.visibilityState === VISIBLE && check(inst)
}
//
// Asks the server for the page (cache: 'no-cache' has the browser's copy
// checked with the server — a few bytes while it is the same — and a newer
// one stored in its place, so the reload below gets that one)
// and reloads if it names another entry. A failed request (offline) keeps
// the running build.
//
async function check(inst) {
  if (inst.checking) return
  inst.checking = true
  try {
    const entry = await liveEntry()
    entry && entry !== inst.entry && reloadFor(entry)
  } catch {
    //
    // No network: the running build stays till the next check
    //
  } finally {
    inst.checking = false
  }
}
async function liveEntry() {
  const res = await fetch(location.pathname, { cache: 'no-cache' })
  if (!res.ok) return null
  const page = new DOMParser().parseFromString(await res.text(), HTML_TYPE)
  const src = page.querySelector(ENTRY_SELECTOR)?.getAttribute('src')
  return src ? new URL(src, location.href).href : null
}
function reloadFor(entry) {
  if (sessionStorage.getItem(RELOADED_FOR) === entry) return
  sessionStorage.setItem(RELOADED_FOR, entry)
  location.reload()
}
