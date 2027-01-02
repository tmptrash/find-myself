//
// Where each leaf cut out of the trees' pictures lies on its sheet (assets/forest/compact/tree_leaves.webp), px: those of the left
// big tree, of the right one, the bomb trees' leaves and their petals, each with its tip up.
//
// Written by scripts/pack-tree-leaves.js (npm run tree-leaves): never by hand.
//
export const TREE_LEAF_KIT = {
  w: 157,
  h: 100,
  left: [{ x: 90, y: 40, w: 31, h: 28 }, { x: 27, y: 3, w: 37, h: 33 }],
  right: [{ x: 3, y: 74, w: 28, h: 22 }, { x: 127, y: 73, w: 27, h: 24 }, { x: 27, y: 42, w: 27, h: 26 }],
  leaf: [{ x: 90, y: 3, w: 20, h: 31 }, { x: 116, y: 3, w: 20, h: 31 }, { x: 127, y: 40, w: 19, h: 27 }],
  petal: [{ x: 70, y: 3, w: 14, h: 32 }, { x: 70, y: 41, w: 13, h: 27 }, { x: 3, y: 3, w: 18, h: 34 }]
}
