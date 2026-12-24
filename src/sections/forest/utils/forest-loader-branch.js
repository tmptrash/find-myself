//
// The living branch of the forest's loader (forest-loader-eye.js), a plan for
// loader-branch.js: the owner's painting of it (assets/forest/loader.png)
// cut onto one sheet (assets/forest/loader_kit.png). There its older half is in
// leaf and flower, its younger one in bud still. So it grows here: buds come out
// behind the eye, and as the branch goes on they open into leaves. The moss
// has a gap where a flower lies on it, so the two come out together.
//
const BUD = { from: 45, over: 130 }
const LEAF = { from: 470, over: 230 }
const MOSS = { from: 260, over: 330 }
const FLOWER = { from: 300, over: 240 }
const SPIN = -0.9

/**
 * The branch's plan (loader-branch.js).
 */
export const PLAN = {
  bark: { rows: [0, 66], long: 1450, tall: 60, tip: 0.9 },
  lid: { edge: 10, from: 90, apart: 170 },
  pieces: {
    eye: [0, 132, 203, 200, 101, 100],
    moss2: [209, 132, 124, 147, 50, 78],
    moss1: [339, 132, 132, 142, 62, 93],
    moss8: [477, 132, 162, 132, 85, 45],
    leaf7: [645, 132, 120, 127, 69, 14],
    moss4: [771, 132, 90, 123, 40, 53],
    leaf9: [867, 132, 104, 114, 71, -2],
    leaf0: [977, 132, 81, 113, 48, 114],
    leaf2: [1064, 132, 129, 112, 86, 112],
    leaf5: [1199, 132, 111, 109, 75, 109],
    leaf3: [1316, 132, 108, 107, 49, 116],
    leaf6: [0, 338, 124, 104, 112, 102],
    moss7: [130, 338, 111, 100, 45, 37],
    leaf10: [247, 338, 128, 99, 71, 76],
    leaf4: [381, 338, 89, 97, 44, -1],
    flower1: [476, 338, 97, 97, 49, 50],
    flower2: [579, 338, 107, 97, 61, 44],
    bud0: [692, 338, 51, 97, 26, -1],
    moss6: [749, 338, 151, 94, 71, 45],
    flower3: [906, 338, 104, 92, 52, 44],
    bud6: [1016, 338, 73, 91, 22, 91],
    bud2: [1095, 338, 63, 87, 19, -2],
    moss5: [1164, 338, 133, 86, 67, 20],
    crown: [1303, 338, 155, 86, 52, 163],
    moss0: [0, 448, 134, 85, 60, 74],
    bud4: [140, 448, 98, 85, 23, -1],
    bud5: [244, 448, 65, 85, 17, 85],
    flower0: [315, 448, 81, 83, 42, 42],
    leaf8: [402, 448, 99, 82, 73, 82],
    moss3: [507, 448, 87, 81, 45, 58],
    leaf11: [600, 448, 93, 79, 61, 32],
    leaf1: [699, 448, 61, 78, 44, -3],
    bud7: [766, 448, 59, 78, 19, -2],
    bud3: [831, 448, 53, 76, 17, 77],
    bud1: [890, 448, 50, 70, 21, 70],
    pupil: [946, 448, 67, 67, 33, 33]
  },
  eye: ['crown', 'eye'],
  iris: 'pupil',
  grown: [
    { at: 190, off: -17.2, piece: 'bud7', out: BUD, gone: LEAF },
    { at: 190, off: -17.2, piece: 'leaf1', out: LEAF, stirs: true },
    { at: 217, off: 16.7, piece: 'bud5', out: BUD, gone: LEAF },
    { at: 217, off: 16.7, piece: 'leaf0', out: LEAF, stirs: true },
    { at: 365, off: 13.7, piece: 'bud1', out: BUD, gone: LEAF },
    { at: 365, off: 13.7, piece: 'leaf2', out: LEAF, stirs: true },
    { at: 528, off: 16.9, piece: 'bud6', out: BUD, gone: LEAF },
    { at: 528, off: 16.9, piece: 'leaf3', out: LEAF, stirs: true },
    { at: 545, off: -17.1, piece: 'bud0', out: BUD, gone: LEAF },
    { at: 545, off: -17.1, piece: 'leaf4', out: LEAF, stirs: true },
    { at: 718, off: 14.8, piece: 'bud3', out: BUD, gone: LEAF },
    { at: 718, off: 14.8, piece: 'leaf5', out: LEAF, stirs: true },
    { at: 886, off: -13.7, piece: 'bud4', out: BUD, gone: LEAF },
    { at: 886, off: -13.7, piece: 'leaf7', out: LEAF, stirs: true },
    { at: 971, off: 12.4, piece: 'bud5', out: BUD, gone: LEAF, flip: true },
    { at: 971, off: 12.4, piece: 'leaf6', out: LEAF, stirs: true },
    { at: 1110, off: 12.3, piece: 'bud1', out: BUD, gone: LEAF, flip: true },
    { at: 1110, off: 12.3, piece: 'leaf8', out: LEAF, stirs: true },
    { at: 1258, off: -14.7, piece: 'bud2', out: BUD, gone: LEAF },
    { at: 1258, off: -14.7, piece: 'leaf9', out: LEAF, stirs: true },
    { at: 1458, off: 12.2, piece: 'bud6', out: BUD, gone: LEAF, flip: true },
    { at: 1458, off: 12.2, piece: 'leaf10', out: LEAF, stirs: true },
    { at: 1528, off: 12.2, piece: 'bud3', out: BUD, gone: LEAF, flip: true },
    { at: 1528, off: 12.2, piece: 'leaf11', out: LEAF, stirs: true },
    { at: 1682, off: -13.2, piece: 'bud0', out: BUD },
    { at: 1874, off: 13.2, piece: 'bud1', out: BUD },
    { at: 2014, off: -15.5, piece: 'bud2', out: BUD },
    { at: 2174, off: 14.3, piece: 'bud3', out: BUD },
    { at: 2315, off: -13.1, piece: 'bud4', out: BUD },
    { at: 2359, off: 12.9, piece: 'bud5', out: BUD },
    { at: 2552, off: 13.4, piece: 'bud6', out: BUD },
    { at: 2667, off: -15.6, piece: 'bud7', out: BUD },
    { at: 137, off: 14, piece: 'moss0', out: MOSS },
    { at: 287, off: 1.1, piece: 'moss1', out: MOSS },
    { at: 459, off: 12.7, piece: 'moss2', out: MOSS },
    { at: 601, off: 14, piece: 'moss3', out: MOSS },
    { at: 810, off: 7.1, piece: 'moss4', out: MOSS },
    { at: 995, off: -14, piece: 'moss5', out: MOSS },
    { at: 1163, off: -14, piece: 'moss6', out: MOSS },
    { at: 1368, off: -14, piece: 'moss7', out: MOSS },
    { at: 1544, off: -14, piece: 'moss8', out: MOSS },
    { at: 285, off: 20.9, piece: 'flower0', out: FLOWER, spin: SPIN, stirs: true },
    { at: 540, off: 27.2, piece: 'flower1', out: FLOWER, spin: SPIN, stirs: true },
    { at: 926, off: 13.4, piece: 'flower2', out: FLOWER, spin: SPIN, stirs: true },
    { at: 1454, off: -26.9, piece: 'flower3', out: FLOWER, spin: SPIN, stirs: true }
  ]
}
