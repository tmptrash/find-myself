//
// Which of the things buried in a level's soil (stones, bones, fossils…)
// stand in front of the stalk-eyes' roots running through it: FRONT_SHARE
// of them (or the share asked for), picked by a hash of their place (HASH) — the same ones every
// time, in the cave (cave-earth.js) and in the forest
// (forest-underground.js). The roots' pictures are cut out where such a
// thing lies, so the soil's own picture of it shows there.
//
const FRONT_SHARE = 0.5
const HASH = { x: 12.9898, y: 78.233, scale: 43758.5453 }

/**
 * Whether the thing buried at a world point stands in front of the roots.
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of its middle
 * @param {number} [share=FRONT_SHARE] - Share of such things that stand in front (0 … 1)
 * @returns {boolean}
 */
export function standsInFront(x, y, share = FRONT_SHARE) {
  const h = Math.sin(x * HASH.x + y * HASH.y) * HASH.scale
  return h - Math.floor(h) < share
}
