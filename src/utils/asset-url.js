import { BUILD_KEY } from 'virtual:build-key'
//
// The build's key in the query of every file the game asks the server for
// (scripts/build-key.js): a new version of the game is a new address for
// each of them, so no browser takes the old copy out of its cache. Empty
// on the dev server (it lets nothing be kept): the address stays as it is.
//
const QUERY = 'v'

/**
 * The address of a game file in this build's version.
 * @param {string} url - The file's address ('./sounds/wood1.mp3')
 * @returns {string} The address with the build's key in its query
 */
export function versioned(url) {
  return BUILD_KEY ? `${url}${url.includes('?') ? '&' : '?'}${QUERY}=${BUILD_KEY}` : url
}
