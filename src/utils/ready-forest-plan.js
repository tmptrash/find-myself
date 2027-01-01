//
// The ready scene's forest, laid out: which painted piece (READY_KIT) stands
// where. Every place is in the design picture's px: DESIGN.w wide, its
// ground line at DESIGN.ground. A piece: `s` its name, `x` its middle, `y`
// its foot, `w` its width (the height follows), `flip` mirrored, `turn`
// (radians) turned round its middle. All of a LEFT list keep their
// distance from the screen's left edge, of a RIGHT one from its right edge.
// The soil begins at DESIGN.soil, where the moss lying over it is solid in
// every column: what grows or lies on the ground has its foot there, and
// comes out from behind the moss's own edge, however that runs.
//
export const DESIGN = { w: 1586, ground: 620, soil: 634 }
export const MOON = { s: 'moon', x: 1376, y: 200, w: 94 }
//
// The trees behind, the farthest first.
//
export const FAR_TREES = {
  left: [
    { s: 'tree-far-02', x: 330, y: 600, w: 168 },
    { s: 'tree-far-01', x: 444, y: 602, w: 166, flip: true },
    { s: 'tree-far-04', x: 186, y: 602, w: 170 }
  ],
  right: [
    { s: 'tree-far-01', x: 1024, y: 600, w: 150 },
    { s: 'tree-far-03', x: 1196, y: 602, w: 186 },
    { s: 'tree-far-02', x: 1102, y: 600, w: 170, flip: true },
    { s: 'tree-far-04', x: 1338, y: 602, w: 178, flip: true }
  ]
}
export const MID_TREES = {
  left: [
    { s: 'tree-mid-04', x: 128, y: 614, w: 240 },
    { s: 'tree-mid-02', x: 404, y: 612, w: 206 }
  ],
  right: [
    { s: 'tree-mid-01', x: 1050, y: 612, w: 186, flip: true },
    { s: 'tree-mid-03', x: 1134, y: 614, w: 236 },
    { s: 'tree-mid-02', x: 1416, y: 614, w: 236, flip: true }
  ]
}
export const NEAR_TREES = {
  left: [{ s: 'tree-near-03', x: 262, y: 620, w: 322 }],
  right: [{ s: 'tree-near-01', x: 1262, y: 620, w: 296 }]
}
//
// Where birds sit on those trees: on the top of their branches, in shares of the piece (0, 0 its top left), as it is painted.
//
export const PERCHES = {
  'tree-near-01': [[0.75, 0.417], [0.817, 0.413], [0.367, 0.495]],
  'tree-near-03': [[0.675, 0.555], [0.758, 0.518], [0.275, 0.506]],
  'tree-mid-01': [[0.667, 0.403], [0.36, 0.418]],
  'tree-mid-02': [[0.633, 0.472], [0.69, 0.438], [0.467, 0.247]],
  'tree-mid-03': [[0.317, 0.381], [0.717, 0.385]],
  'tree-mid-04': []
}
export const BUSHES = {
  left: [
    { s: 'bush-03', x: 470, y: 638, w: 150 },
    { s: 'bush-01', x: 356, y: 640, w: 190 },
    { s: 'bush-05', x: 190, y: 640, w: 210 }
  ],
  right: [
    { s: 'bush-05', x: 1040, y: 638, w: 150 },
    { s: 'bush-03', x: 1158, y: 640, w: 214 },
    { s: 'bush-01', x: 1318, y: 640, w: 220 }
  ]
}
//
// The big trees at the edges, and the leaves hanging over them.
//
export const TRUNKS = {
  left: [{ s: 'trunk-left', x: 196, y: 636, w: 488 }],
  right: [{ s: 'trunk-right', x: 1392, y: 636, w: 488 }]
}
//
// Where a bird sits on their boughs, in shares of the piece (0, 0 its top left).
//
export const FRONT_PERCHES = {
  'trunk-left': [[0.556, 0.225], [0.83, 0.188]],
  'trunk-right': [[0.445, 0.218], [0.5, 0.228], [0.55, 0.245]]
}
export const LEAVES = {
  left: [
    { s: 'foliage-04', x: 40, y: 262, w: 300, flip: true, turn: 0.35 },
    { s: 'foliage-03', x: 112, y: 196, w: 320 },
    { s: 'foliage-03', x: 268, y: 92, w: 300, turn: -0.1 },
    { s: 'foliage-01', x: 372, y: 96, w: 260 },
    { s: 'foliage-01', x: 70, y: 118, w: 340, turn: 0.12 }
  ],
  right: [
    { s: 'foliage-03', x: 1552, y: 250, w: 260, flip: true, turn: -0.3 },
    { s: 'foliage-02', x: 1238, y: 122, w: 260 },
    { s: 'foliage-04', x: 1330, y: 82, w: 320, turn: 0.1 },
    { s: 'foliage-03', x: 1490, y: 128, w: 330, flip: true }
  ]
}
//
// Over those the crown goes on upward, for screens held upright: rows of
// leaves STEP_Y apart up to TOP, each reaching from the edge as far as a
// dome REACH px wide does there (less by up to EDGE of it, by chance), a cluster every STEP_X px, moved about by
// up to JITTER, turned by up to TURN.
//
export const CROWN = { pieces: ['foliage-01', 'foliage-02', 'foliage-03', 'foliage-04'], from: 20, top: -330, reach: 380, edge: 0.35, stepX: 104, stepY: 46, w: 270, jitter: 26, turn: 0.4, seed: 71 }
//
// At the trees' feet: behind the boulders, and the boulders with what grows
// before them (those stand in front of who walks by).
//
export const PLANTS = {
  left: [
    { s: 'plant-03', x: 232, y: 634, w: 104 },
    { s: 'plant-04', x: 318, y: 634, w: 78 },
    { s: 'plant-02', x: 156, y: 634, w: 76 },
    { s: 'plant-05', x: 398, y: 634, w: 66 },
    { s: 'flower-02', x: 78, y: 634, w: 68 },
    { s: 'flower-01', x: 116, y: 634, w: 56 },
    { s: 'sprout-05', x: 26, y: 634, w: 100 },
    { s: 'sprout-01', x: 70, y: 634, w: 66 },
    { s: 'moss-04', x: 226, y: 636, w: 130 },
    { s: 'moss-01', x: 130, y: 636, w: 84 },
    { s: 'moss-06', x: 392, y: 636, w: 90 }
  ],
  right: [
    { s: 'plant-01', x: 1372, y: 634, w: 104 },
    { s: 'plant-03', x: 1334, y: 634, w: 90, flip: true },
    { s: 'plant-04', x: 1236, y: 634, w: 64, flip: true },
    { s: 'flower-03', x: 1558, y: 634, w: 88 },
    { s: 'flower-01', x: 1510, y: 634, w: 72 },
    { s: 'sprout-03', x: 1462, y: 634, w: 104 },
    { s: 'sprout-05', x: 1552, y: 634, w: 96, flip: true },
    { s: 'moss-02', x: 1348, y: 636, w: 120 },
    { s: 'moss-05', x: 1448, y: 636, w: 80 },
    { s: 'moss-03', x: 1216, y: 636, w: 70 }
  ]
}
export const BOULDERS = {
  left: [
    { s: 'rock-02', x: 275, y: 635, w: 92 },
    { s: 'rock-01', x: 194, y: 634, w: 74 },
    { s: 'rock-04', x: 341, y: 636, w: 78 },
    { s: 'grass-01', x: 236, y: 634, w: 40 },
    { s: 'grass-05', x: 306, y: 634, w: 34 }
  ],
  right: [
    { s: 'rock-03', x: 1299, y: 635, w: 92 },
    { s: 'rock-04', x: 1404, y: 635, w: 78, flip: true },
    { s: 'grass-04', x: 1350, y: 634, w: 42 },
    { s: 'grass-06', x: 1250, y: 634, w: 32 }
  ]
}
//
// Under the ground: the roots by their distance, as the trees' rows are (the
// smaller, the farther), hung from behind the moss.
//
export const FAR_ROOTS = {
  left: [
    { s: 'root-far-05', x: 372, y: 690, w: 96, flip: true },
    { s: 'root-far-02', x: 518, y: 680, w: 72 },
    { s: 'root-far-03', x: 604, y: 676, w: 67 },
    { s: 'root-far-06', x: 668, y: 664, w: 28 }
  ],
  right: [
    { s: 'root-far-06', x: 902, y: 662, w: 26, flip: true },
    { s: 'root-far-05', x: 957, y: 680, w: 76 },
    { s: 'root-far-06', x: 1138, y: 672, w: 35 },
    { s: 'root-far-02', x: 1206, y: 690, w: 92, flip: true }
  ]
}
export const MID_ROOTS = {
  left: [{ s: 'root-far-01', x: 482, y: 744, w: 170 }],
  right: [{ s: 'root-far-04', x: 1033, y: 748, w: 158 }]
}
//
// The big trees' own, right under their trunks. A piece is cut off straight at its outer side: from there on to the screen's
// edge goes the other tree's, behind it, each one's cut on a thick root of the other (the same one mirrored showed as such).
//
export const ROOTS = {
  left: [
    { s: 'roots-right', x: -152, y: 976, w: 630 },
    { s: 'roots-left', x: 392, y: 976, w: 604 }
  ],
  right: [
    { s: 'roots-left', x: 1737, y: 976, w: 604 },
    { s: 'roots-right', x: 1196, y: 976, w: 630 }
  ]
}
//
// The stones lying in the soil, all along it: one in every cell of
// stepX x stepY px from `from` down, but for a share `bare` of them,
// anywhere in its cell, w..+wRange px wide (mostly small), turned by up to
// `turn` either way. A share `front` of them lies before the roots. None
// comes nearer than `clear` px to the words. They are a set of their own, not
// the boulders over the ground.
//
export const STONES = { pieces: Array.from({ length: 12 }, (_, i) => `buried-${String(i + 1).padStart(2, '0')}`), from: 676, stepX: 118, stepY: 66, bare: 0.32, front: 0.4, w: 14, wRange: 46, turn: 0.4, clear: 16, seed: 42 }
//
// Laid along the whole screen, as wide as it is: the low bushes far off
// (every `step` px), the moss (its strips in turn, each `lap` px over the
// last) and the grass on it (a tuft every GRASS.step..+range px).
//
export const FAR_BUSHES = { pieces: ['bush-03', 'bush-01', 'bush-05'], y: 640, w: 156, step: 96, range: 40, seed: 29 }
export const MOSS = { pieces: ['moss-edge-01', 'moss-edge-02'], y: 657, w: 1420, lap: 46 }
export const GRASS = { pieces: ['grass-01', 'tuft-01', 'grass-10', 'tuft-05', 'grass-04', 'tuft-03', 'grass-02', 'tuft-06', 'grass-08', 'grass-09', 'blade-01', 'tuft-02', 'blade-03'], y: 634, w: 22, wRange: 22, step: 26, range: 74, seed: 43 }
//
// On a screen wider than the design, more far trees stand between the two
// sides: from GAP.from px off either edge on, every GAP.step px, to
// GAP.clear px short of the middle.
//
export const GAP = { pieces: ['tree-far-02', 'tree-far-03', 'tree-far-01', 'tree-far-04'], from: 600, step: 92, clear: 190, y: 598, w: 126 }
