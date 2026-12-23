//
// The living branch of the forest's loader (forest-loader-eye.js), a plan for
// loader-branch.js: the owner's painting of it (assets/forest/refs/loader_branch.png)
// cut onto one sheet (assets/forest/loader_kit.png). There its older half is in
// leaf and flower, its younger one in bud still. So it grows here: buds come out
// behind the eye, and as the branch goes on they open into leaves, moss and
// flowers beside them.
//
const BUD = { from: 45, over: 130 }
const LEAF = { from: 470, over: 230 }
const MOSS = { from: 260, over: 330 }
const FLOWER = { from: 620, over: 240 }
const SPIN = -0.9

/**
 * The branch's plan (loader-branch.js).
 */
export const PLAN = {
  bark: { rows: [0, 66], long: 1450, tall: 60, tip: 0.82 },
  lid: { edge: 10, from: 90, apart: 170 },
  pieces: {
    eye: [0, 132, 203, 203, 101, 101],
    leafIn1: [209, 132, 93, 137, 63.5, -10],
    flowerLeaf: [308, 132, 79, 134, 41, 122],
    leafUp0: [393, 132, 114, 125, 93, 134],
    leafIn3: [513, 132, 107, 116, 86, -11],
    leafIn2: [626, 132, 117, 115, 91.5, -12],
    leafUp1: [749, 132, 125, 104, 72, 113],
    budIn1: [880, 132, 80, 98, 19.5, -11],
    budIn0: [966, 132, 51, 94, 30, -10],
    budIn2: [1023, 132, 78, 94, 20, -10],
    leafIn0: [1107, 132, 64, 94, 44.5, -10],
    budUp2: [1177, 132, 59, 93, 20, 103],
    budUp1: [1242, 132, 52, 89, 18.5, 98],
    budUp3: [1300, 132, 63, 84, 18.5, 93],
    budIn3: [1369, 132, 65, 84, 19.5, -11],
    budUp0: [0, 341, 48, 79, 21.5, 88],
    pupil: [54, 341, 77, 77, 38, 38],
    flower: [137, 341, 72, 69, 37, 52],
    crown: [215, 341, 130, 65, 38, 152],
    moss4: [351, 341, 159, 61, 82, 23],
    moss5: [516, 341, 72, 58, 36, 20],
    moss0: [594, 341, 125, 48, 61, 42],
    moss3: [725, 341, 83, 43, 41, 34],
    moss2: [814, 341, 80, 40, 40, 38],
    moss1: [900, 341, 96, 37, 40, 3]
  },
  eye: ['crown', 'eye'],
  iris: 'pupil',
  grown: [
    { at: 215, piece: 'budIn1', out: BUD, gone: LEAF },
    { at: 215, piece: 'leafIn0', out: LEAF, stirs: true },
    { at: 238, piece: 'budUp1', out: BUD, gone: LEAF },
    { at: 238, piece: 'leafUp1', out: LEAF, stirs: true },
    { at: 400, piece: 'budUp0', out: BUD, gone: LEAF },
    { at: 400, piece: 'leafUp0', out: LEAF, stirs: true, flip: true },
    { at: 592, piece: 'budIn0', out: BUD, gone: LEAF },
    { at: 592, piece: 'leafIn1', out: LEAF, stirs: true },
    { at: 755, piece: 'budUp3', out: BUD, gone: LEAF },
    { at: 755, piece: 'leafUp0', out: LEAF, stirs: true },
    { at: 917, piece: 'budIn2', out: BUD, gone: LEAF },
    { at: 917, piece: 'leafIn2', out: LEAF, stirs: true },
    { at: 1133, piece: 'budUp2', out: BUD, gone: LEAF },
    { at: 1133, piece: 'leafUp1', out: LEAF, stirs: true },
    { at: 1270, piece: 'budIn3', out: BUD, gone: LEAF },
    { at: 1270, piece: 'leafIn3', out: LEAF, stirs: true },
    { at: 1458, piece: 'budUp0', out: BUD, gone: LEAF },
    { at: 1458, piece: 'leafUp0', out: LEAF, stirs: true, flip: true },
    { at: 1680, piece: 'budIn0', out: BUD },
    { at: 1865, piece: 'budUp0', out: BUD },
    { at: 1998, piece: 'budIn1', out: BUD },
    { at: 2157, piece: 'budUp1', out: BUD },
    { at: 2322, piece: 'budIn2', out: BUD },
    { at: 2358, piece: 'budUp2', out: BUD },
    { at: 2563, piece: 'budUp3', out: BUD },
    { at: 2688, piece: 'budIn3', out: BUD },
    { at: 153, piece: 'moss0', out: MOSS },
    { at: 400, piece: 'moss1', out: MOSS },
    { at: 645, piece: 'moss2', out: MOSS },
    { at: 824, piece: 'moss3', out: MOSS },
    { at: 1038, piece: 'moss5', out: MOSS },
    { at: 1180, piece: 'moss4', out: MOSS },
    { at: 1368, piece: 'moss5', out: MOSS },
    { at: 1578, piece: 'moss0', out: MOSS },
    { at: 311, piece: 'flower', out: FLOWER, spin: SPIN, stirs: true },
    { at: 572, piece: 'flowerLeaf', out: FLOWER, spin: SPIN, stirs: true },
    { at: 948, piece: 'flowerLeaf', out: FLOWER, spin: SPIN, stirs: true },
    { at: 1467, piece: 'flower', out: FLOWER, spin: SPIN, stirs: true }
  ]
}
