//
// The look of a stalk's round little leaf (cave-creature-paint.js draws
// them in the level, cave-loader-eye.js in the loader's picture): data
// only, with no imports — the loader's eye is drawn off the page's thread
// too (loader-worker.js), where nothing of the page is there to import.
//
// A leaf is as wide along it as the LEAF_ROUND power of the sine of how
// far along (round-bellied, round at both ends; LEAF_SIDE_PTS points a
// side), contoured `contour` px round, a lit midrib `rib` px wide along
// `ribLong` of it, leaning toward its stalk's tip `lean` rad. Its `shape`
// is its outline one long and one wide, its foot at the origin heading
// +x: its middle, then round one side to the tip and back round the other.
//
const LEAF_ROUND = 0.6
const LEAF_SIDE_PTS = 8
const HALF = 0.5
export const LEAF_LOOK = { shape: leafShape(), contour: 1.2, rib: 0.8, ribLong: 0.75, lean: 0.7 }

function leafShape() {
  const pts = [[HALF, 0]]
  for (let i = 0; i <= LEAF_SIDE_PTS; i++) pts.push([i / LEAF_SIDE_PTS, Math.sin(Math.PI * i / LEAF_SIDE_PTS) ** LEAF_ROUND * HALF])
  for (let i = LEAF_SIDE_PTS - 1; i >= 1; i--) pts.push([i / LEAF_SIDE_PTS, -(Math.sin(Math.PI * i / LEAF_SIDE_PTS) ** LEAF_ROUND) * HALF])
  return pts
}
