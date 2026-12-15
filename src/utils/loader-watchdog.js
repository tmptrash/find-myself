import * as BootLoader from './boot-loader.js'
import { rebootIntoActiveScene } from './scene-reboot.js'
//
// What the game does when its loader stands still on screen too long
// (BootLoader's STALL_MS: a phone brought back from the background was left
// on a loader for good, the level under it never shown): the first time,
// it reboots into the scene that was running, as after a resize; the next
// time (or if that reboot fails), it reloads the page — at most once in
// RELOAD_GAP_MS (RELOADED_AT: sessionStorage), never in a loop: past that
// it waits on, as it did.
//
const RELOADED_AT = 'loaderStallReloadAt'
const RELOAD_GAP_MS = 300000

/**
 * Takes over the loader's stalls (call once at boot).
 * @returns {Object} Watchdog inst
 */
export function create() {
  const inst = { reloadGap: RELOAD_GAP_MS }
  BootLoader.setStallHandler(stalls => onStall(inst, stalls))
  return inst
}
//
// A stall: the first one reboots the scene, a later one reloads the page.
//
function onStall(inst, stalls) {
  if (stalls > 1) return reloadOnce(inst)
  rebootIntoActiveScene().catch(() => reloadOnce(inst))
}
function reloadOnce(inst) {
  const last = Number(sessionStorage.getItem(RELOADED_AT)) || 0
  if (Date.now() - last < inst.reloadGap) return
  sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  location.reload()
}
