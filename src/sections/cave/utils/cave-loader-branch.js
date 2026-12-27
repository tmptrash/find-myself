//
// The old root of the cave's loader (cave-loader-eye.js), a plan for
// loader-branch.js: the owner's painting of it (assets/cave0/loader.png)
// cut onto one sheet (assets/cave0/loader_kit.png). The rootlets winding round it lie
// in its bark's picture; what stands off it is where it was painted: the
// rootlets' free ends come out right behind the eye, moss after them, the glowing
// mushrooms last.
//
const ROOT = { from: 60, over: 170 }
const MOSS = { from: 90, over: 180 }
const MUSHROOM = { from: 330, over: 260 }
//
// The painted root is too thick a one by its eye: laid thinner, all that stands on it nearer its middle.
//
export const THICK = 0.68

/**
 * The root's plan (loader-branch.js).
 */
export const PLAN = {
  bark: { rows: [0, 114], long: 1450, tall: 108, tip: 1, thick: THICK },
  broken: {
    wood: [[50, -35], [10, -35], [-8, -33], [-12, -29], [4, -24], [-22, -20], [-25, -16], [2, -11], [-6, -5], [-3, -1], [-30, 5], [-60, 13], [-56, 17], [-22, 20], [-2, 24], [-30, 29], [-31, 33], [4, 35], [50, 35]],
    bark: [[16, -42], [27, -31], [20, -24], [46, -14], [34, -6], [24, 1], [38, 11], [20, 19], [10, 26], [16, 32], [-2, 42]]
  },
  lid: { edge: 14, from: 60, apart: 200 },
  pieces: {
    eye: [0, 228, 345, 294, 165, 162],
    mushroom0: [351, 228, 239, 231, 115, 104],
    mushroom1: [596, 228, 224, 154, 111, 48],
    root3: [826, 228, 171, 117, 37, 1],
    root10: [1003, 228, 70, 114, 10, 1],
    iris: [1079, 228, 97, 97, 48, 48],
    root12: [1182, 228, 115, 90, 95, 0],
    root0: [1303, 228, 82, 89, 9, 1],
    root8: [0, 528, 293, 79, 144, 1],
    moss4: [299, 528, 78, 76, 40, 71],
    moss1: [383, 528, 73, 74, 41, 3],
    moss2: [462, 528, 114, 72, 65, 48],
    root2: [582, 528, 163, 68, 24, 55],
    root5: [751, 528, 128, 68, 7, -3],
    moss3: [885, 528, 138, 55, 78, 25],
    root7: [1029, 528, 74, 52, 7, 50],
    root11: [1109, 528, 172, 45, 126, 42],
    moss0: [1287, 528, 109, 44, 68, 42],
    root4: [1402, 528, 61, 43, 50, 46],
    root9: [0, 613, 70, 38, 15, 40],
    root1: [76, 613, 66, 31, 9, 31],
    root13: [148, 613, 103, 30, 63, 28],
    root6: [257, 613, 87, 24, 61, 23]
  },
  eye: ['eye'],
  iris: 'iris',
  grown: [
    { at: 837, off: 25.2, piece: 'moss2', out: MOSS },
    { at: 1251, off: 28, piece: 'moss4', out: MOSS },
    { at: 1334, off: -28, piece: 'moss3', out: MOSS },
    { at: 2603, off: 28, piece: 'moss0', out: MOSS },
    { at: 2696, off: -28, piece: 'moss1', out: MOSS },
    { at: 244, off: -42.3, piece: 'root0', out: ROOT },
    { at: 268, off: 44.3, piece: 'root1', out: ROOT },
    { at: 562, off: 42.4, piece: 'root2', out: ROOT },
    { at: 718, off: -35.3, piece: 'root3', out: ROOT },
    { at: 997, off: 41.7, piece: 'root4', out: ROOT },
    { at: 1099, off: -36.5, piece: 'root5', out: ROOT },
    { at: 1187, off: 34.9, piece: 'root6', out: ROOT },
    { at: 1486, off: 37.3, piece: 'root7', out: ROOT },
    { at: 1592, off: -34.9, piece: 'root8', out: ROOT },
    { at: 1719, off: 35.7, piece: 'root9', out: ROOT },
    { at: 2245, off: -34.2, piece: 'root10', out: ROOT },
    { at: 2445, off: 32.8, piece: 'root11', out: ROOT },
    { at: 2567, off: -34.6, piece: 'root12', out: ROOT },
    { at: 2706, off: 35, piece: 'root13', out: ROOT },
    { at: 432, off: 13, piece: 'mushroom0', out: MUSHROOM, stirs: true },
    { at: 1877, off: -20.7, piece: 'mushroom1', out: MUSHROOM, stirs: true }
  ]
}
