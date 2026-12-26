//
// The living branch of the forest's loader (forest-loader-eye.js), a plan for
// loader-branch.js: the owner's painting of it (assets/forest/loader.png)
// cut onto one sheet (assets/forest/loader_kit.png). There its older half is under
// crowns of leaves, its younger one bare, with twigs only. So it grows here: twigs come out
// behind the eye, and as the branch goes on crowns open in their stead. A crown
// has a gap where the branch runs before it: the bark under it shows there.
//
const TWIG = { from: 60, over: 150 }
const CROWN = { from: 470, over: 260 }

/**
 * The branch's plan (loader-branch.js).
 */
export const PLAN = {
  bark: { rows: [0, 66], long: 1450, tall: 60, tip: 0.9 },
  broken: {
    wood: [[32, -18], [6, -18], [-6, -17], [-9, -14], [2, -11], [-24, -10], [-42, -6], [-39, -4], [-16, -2], [-3, 1], [-12, 5], [-10, 7], [6, 8], [-20, 13], [-22, 16], [-4, 17], [8, 18], [32, 18]],
    bark: [[4, -21], [12, -16], [9, -11], [31, -7], [22, -2], [17, 3], [27, 8], [12, 12], [2, 15], [-6, 21]]
  },
  lid: { edge: 14, from: 90, apart: 170 },
  pieces: {
    crown3: [0, 132, 171, 241, 166, 127],
    eye: [177, 132, 213, 210, 106, 106],
    crown2: [396, 132, 207, 204, 169, 107],
    crown5: [609, 132, 145, 203, 114, 116],
    crown8: [760, 132, 172, 195, 100, 85],
    crown13: [938, 132, 209, 171, 78, 66],
    crown6: [1153, 132, 167, 138, 129, 3],
    crown4: [1326, 132, 141, 132, 147, 109],
    crown12: [0, 379, 149, 125, 102, 48],
    crown0: [155, 379, 160, 109, 154, 94],
    crown10: [321, 379, 152, 107, 75, 62],
    crown11: [479, 379, 112, 104, 85, -2],
    crown7: [597, 379, 111, 102, 111, 89],
    twig0: [714, 379, 49, 91, 22, -2],
    twig2: [769, 379, 76, 85, 18, -2],
    twig4: [851, 379, 105, 78, 25, -1],
    crown9: [962, 379, 92, 72, 95, 75],
    twig3: [1060, 379, 82, 71, 19, 71],
    twig7: [1148, 379, 79, 70, 19, -2],
    twig5: [1233, 379, 63, 67, 15, 67],
    crown: [1302, 379, 139, 67, 44, 159],
    pupil: [0, 510, 67, 67, 33, 33],
    twig1: [73, 510, 51, 61, 13, 61],
    crown1: [130, 510, 72, 60, 82, -3],
    twig6: [208, 510, 75, 40, 16, 40]
  },
  eye: ['crown', 'eye'],
  iris: 'pupil',
  grown: [
    { at: 232, off: 14, piece: 'twig1', out: TWIG, gone: CROWN },
    { at: 226, off: -14.5, piece: 'twig0', out: TWIG, gone: CROWN },
    { at: 374, off: 14, piece: 'twig3', out: TWIG, gone: CROWN },
    { at: 575, off: 14, piece: 'twig5', out: TWIG, gone: CROWN },
    { at: 557, off: -14.5, piece: 'twig2', out: TWIG, gone: CROWN },
    { at: 684, off: 14, piece: 'twig6', out: TWIG, gone: CROWN },
    { at: 755, off: 14, piece: 'twig1', out: TWIG, gone: CROWN, flip: true },
    { at: 908, off: -14.5, piece: 'twig4', out: TWIG, gone: CROWN },
    { at: 944, off: 14, piece: 'twig3', out: TWIG, gone: CROWN, flip: true },
    { at: 1030, off: 14, piece: 'twig5', out: TWIG, gone: CROWN, flip: true },
    { at: 1012, off: -14.5, piece: 'twig7', out: TWIG, gone: CROWN },
    { at: 1155, off: 14, piece: 'twig6', out: TWIG, gone: CROWN, flip: true },
    { at: 1170, off: 14, piece: 'twig1', out: TWIG, gone: CROWN },
    { at: 1152, off: -14.5, piece: 'twig0', out: TWIG, gone: CROWN, flip: true },
    { at: 1255, off: -14.5, piece: 'twig2', out: TWIG, gone: CROWN, flip: true },
    { at: 1400, off: 14, piece: 'twig3', out: TWIG, gone: CROWN },
    { at: 1382, off: -14.5, piece: 'twig4', out: TWIG, gone: CROWN, flip: true },
    { at: 1500, off: 14, piece: 'twig5', out: TWIG, gone: CROWN },
    { at: 1482, off: -14.5, piece: 'twig7', out: TWIG, gone: CROWN, flip: true },
    { at: 232, off: 15.6, piece: 'crown0', out: CROWN, stirs: true },
    { at: 226, off: -16.1, piece: 'crown1', out: CROWN, stirs: true },
    { at: 374, off: 13, piece: 'crown2', out: CROWN, stirs: true },
    { at: 575, off: 0, piece: 'crown3', out: CROWN, stirs: true },
    { at: 684, off: 12.6, piece: 'crown4', out: CROWN, stirs: true },
    { at: 755, off: 13.2, piece: 'crown5', out: CROWN, stirs: true },
    { at: 908, off: -14.5, piece: 'crown6', out: CROWN, stirs: true },
    { at: 944, off: 14.3, piece: 'crown7', out: CROWN, stirs: true },
    { at: 1030, off: 0, piece: 'crown8', out: CROWN, stirs: true },
    { at: 1155, off: 13.6, piece: 'crown9', out: CROWN, stirs: true },
    { at: 1170, off: 0, piece: 'crown10', out: CROWN, stirs: true },
    { at: 1255, off: -14.8, piece: 'crown11', out: CROWN, stirs: true },
    { at: 1400, off: 0, piece: 'crown12', out: CROWN, stirs: true },
    { at: 1500, off: 0, piece: 'crown13', out: CROWN, stirs: true },
    { at: 1687, off: -14, piece: 'twig0', out: TWIG },
    { at: 1873, off: 14.6, piece: 'twig1', out: TWIG },
    { at: 1999, off: -15.1, piece: 'twig2', out: TWIG },
    { at: 2172, off: 13.4, piece: 'twig3', out: TWIG },
    { at: 2303, off: -13.1, piece: 'twig4', out: TWIG },
    { at: 2340, off: 13.1, piece: 'twig5', out: TWIG },
    { at: 2550, off: 13.3, piece: 'twig6', out: TWIG },
    { at: 2666, off: -15.4, piece: 'twig7', out: TWIG }
  ]
}
