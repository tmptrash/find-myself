//
// Where each part of the painted stalk-eyes lies on their sheet (assets/forest/compact/stalk_eyes.webp), px, and how it stood on its
// stalk; `footX`, `footY`: the point in it that it turns about. A stalk lies foot to eye from left to right, its left side up, `long` px from
// its foot to the middle of the eye; a thorn and a sepal lie the same way: a thorn stands `up` of that length up it, `off` px from its middle (left: less than 0). The leaves stand
// upright and turn about their foot, `off` px right of the stalk's middle; `side`: which way one leans, `isFront`: it stands before the stalk.
// Written by scripts/pack-stalk-eyes.js (npm run stalk-eyes): never by hand.
//
export const STALK_EYE_KIT = {
  w: 1136,
  h: 537,
  eyes: [
    {
      white: 47,
      stalk: { x: 2, y: 296, w: 1118, h: 48, footX: 0, footY: 24, long: 1118 },
      ball: { x: 974, y: 112, w: 104, h: 104, footX: 52, footY: 52 },
      thorns: [
        { x: 609, y: 452, w: 31, h: 35, footX: 15.5, footY: 25, up: 0.267, off: -14, side: -1 },
        { x: 580, y: 452, w: 25, h: 33, footX: 12.5, footY: 23.591, up: 0.479, off: -14.409, side: -1 },
        { x: 860, y: 493, w: 27, h: 31, footX: 12.5, footY: 21.591, up: 0.389, off: -15.409, side: -1 },
        { x: 543, y: 452, w: 33, h: 34, footX: 16.5, footY: 24.5, up: 0.665, off: -12.5, side: -1 },
        { x: 62, y: 504, w: 20, h: 29, footX: 10.5, footY: 19.582, up: 0.759, off: -13.418, side: -1 },
        { x: 142, y: 504, w: 21, h: 27, footX: 10.5, footY: 17.03, up: 0.576, off: -13.97, side: -1 },
        { x: 356, y: 504, w: 19, h: 24, footX: 9.5, footY: 14.946, up: 0.827, off: -14.054, side: -1 },
        { x: 573, y: 490, w: 26, h: 33, footX: 12.5, footY: 9.482, up: 0.721, off: 13.482, side: 1 },
        { x: 837, y: 492, w: 18, h: 25, footX: 8.5, footY: 9.715, up: 0.801, off: 13.715, side: 1 },
        { x: 465, y: 495, w: 17, h: 25, footX: 8.5, footY: 9.179, up: 0.874, off: 13.179, side: 1 },
        { x: 379, y: 504, w: 20, h: 22, footX: 9.5, footY: 9.47, up: 0.294, off: 13.47, side: 1 },
        { x: 690, y: 493, w: 27, h: 31, footX: 13.5, footY: 9.363, up: 0.339, off: 14.363, side: 1 },
        { x: 194, y: 504, w: 19, h: 24, footX: 10.5, footY: 9.517, up: 0.444, off: 14.517, side: 1 },
        { x: 275, y: 504, w: 25, h: 29, footX: 12.5, footY: 9.543, up: 0.636, off: 13.543, side: 1 },
        { x: 729, y: 493, w: 29, h: 31, footX: 14.5, footY: 9.877, up: 0.203, off: 14.877, side: 1 },
        { x: 767, y: 492, w: 24, h: 32, footX: 11.5, footY: 9.572, up: 0.528, off: 14.572, side: 1 }
      ],
      sepals: [
        { x: 1086, y: 71, w: 36, h: 59, footX: 64, footY: 77, side: -1 },
        { x: 86, y: 504, w: 52, h: 29, footX: 90, footY: 32, side: -1 },
        { x: 434, y: 452, w: 49, h: 39, footX: 79, footY: -11, side: 1 },
        { x: 1086, y: 134, w: 31, h: 59, footX: 46, footY: -30, side: 1 }
      ]
    },
    {
      white: 46.4,
      stalk: { x: 2, y: 348, w: 603, h: 48, footX: 0, footY: 24, long: 603 },
      ball: { x: 860, y: 115, w: 102, h: 102, footX: 51, footY: 51 },
      thorns: [
        { x: 1101, y: 432, w: 28, h: 37, footX: 13.5, footY: 27.124, up: 0.746, off: -13.876, side: -1 },
        { x: 917, y: 452, w: 32, h: 35, footX: 15.5, footY: 25.083, up: 0.577, off: -13.917, side: -1 },
        { x: 34, y: 504, w: 24, h: 30, footX: 11.5, footY: 20.589, up: 0.212, off: -15.411, side: -1 },
        { x: 434, y: 495, w: 27, h: 31, footX: 14.5, footY: 21.859, up: 0.39, off: -14.141, side: -1 },
        { x: 651, y: 452, w: 32, h: 37, footX: 15.5, footY: 9.997, up: 0.282, off: 13.997, side: 1 },
        { x: 304, y: 504, w: 24, h: 28, footX: 12.5, footY: 9.334, up: 0.468, off: 14.334, side: 1 },
        { x: 1059, y: 452, w: 31, h: 34, footX: 15.5, footY: 9.495, up: 0.638, off: 13.495, side: 1 },
        { x: 515, y: 492, w: 24, h: 31, footX: 11.5, footY: 9.767, up: 0.806, off: 14.767, side: 1 }
      ],
      sepals: [
        { x: 690, y: 150, w: 35, h: 56, footX: 57, footY: 81, side: -1 },
        { x: 917, y: 491, w: 52, h: 33, footX: 85, footY: 42, side: -1 },
        { x: 860, y: 452, w: 53, h: 37, footX: 85, footY: -8, side: 1 },
        { x: 729, y: 150, w: 34, h: 55, footX: 53, footY: -27, side: 1 }
      ]
    },
    {
      white: 48.9,
      stalk: { x: 2, y: 400, w: 1095, h: 48, footX: 0, footY: 24, long: 1095 },
      ball: { x: 974, y: 2, w: 108, h: 106, footX: 54, footY: 52 },
      thorns: [
        { x: 974, y: 452, w: 24, h: 37, footX: 11.5, footY: 27.006, up: 0.577, off: -14.994, side: -1 },
        { x: 1101, y: 473, w: 28, h: 34, footX: 14.5, footY: 24.908, up: 0.278, off: -15.092, side: -1 },
        { x: 805, y: 492, w: 28, h: 32, footX: 13.5, footY: 22.656, up: 0.469, off: -15.344, side: -1 },
        { x: 543, y: 490, w: 26, h: 34, footX: 13.5, footY: 24.341, up: 0.716, off: -13.659, side: -1 },
        { x: 974, y: 493, w: 24, h: 31, footX: 12.5, footY: 21.231, up: 0.338, off: -14.769, side: -1 },
        { x: 2, y: 504, w: 28, h: 31, footX: 14.5, footY: 21.644, up: 0.799, off: -12.356, side: -1 },
        { x: 487, y: 492, w: 24, h: 32, footX: 12.5, footY: 22.028, up: 0.897, off: -11.972, side: -1 },
        { x: 767, y: 452, w: 30, h: 36, footX: 15.5, footY: 9.5, up: 0.766, off: 11.5, side: 1 },
        { x: 248, y: 504, w: 23, h: 30, footX: 11.5, footY: 9.457, up: 0.86, off: 12.457, side: 1 },
        { x: 220, y: 504, w: 24, h: 31, footX: 12.5, footY: 9.626, up: 0.662, off: 13.626, side: 1 },
        { x: 332, y: 504, w: 20, h: 27, footX: 9.5, footY: 9.648, up: 0.617, off: 13.648, side: 1 },
        { x: 1101, y: 348, w: 31, h: 38, footX: 15.5, footY: 9.919, up: 0.523, off: 14.919, side: 1 },
        { x: 609, y: 491, w: 29, h: 33, footX: 14.5, footY: 9.192, up: 0.207, off: 16.192, side: 1 },
        { x: 651, y: 493, w: 25, h: 32, footX: 12.5, footY: 9.714, up: 0.257, off: 15.714, side: 1 },
        { x: 1101, y: 390, w: 33, h: 38, footX: 16.5, footY: 9.999, up: 0.403, off: 15.999, side: 1 }
      ],
      sepals: [
        { x: 1086, y: 2, w: 36, h: 65, footX: 58, footY: 92, side: -1 },
        { x: 487, y: 452, w: 52, h: 36, footX: 87, footY: 45, side: -1 },
        { x: 805, y: 452, w: 51, h: 36, footX: 86, footY: -9, side: 1 },
        { x: 652, y: 150, w: 34, h: 58, footX: 60, footY: -26, side: 1 }
      ]
    },
    {
      white: 49.8,
      stalk: { x: 2, y: 452, w: 417, h: 48, footX: 0, footY: 24, long: 417 },
      ball: { x: 860, y: 2, w: 110, h: 109, footX: 55, footY: 54 },
      thorns: [
        { x: 1002, y: 491, w: 27, h: 33, footX: 14.5, footY: 23.632, up: 0.374, off: -12.368, side: -1 },
        { x: 1059, y: 490, w: 30, h: 34, footX: 14.5, footY: 24.5, up: 0.588, off: -11.5, side: -1 },
        { x: 891, y: 493, w: 22, h: 30, footX: 11.5, footY: 9.525, up: 0.487, off: 12.525, side: 1 },
        { x: 167, y: 504, w: 23, h: 27, footX: 11.5, footY: 9.366, up: 0.691, off: 12.366, side: 1 },
        { x: 1033, y: 491, w: 22, h: 32, footX: 11.5, footY: 9.282, up: 0.257, off: 13.282, side: 1 }
      ],
      sepals: [
        { x: 805, y: 150, w: 37, h: 52, footX: 68, footY: 77, side: -1 },
        { x: 690, y: 452, w: 56, h: 37, footX: 94, footY: 45, side: -1 },
        { x: 1002, y: 452, w: 53, h: 35, footX: 89, footY: -9, side: 1 },
        { x: 767, y: 150, w: 34, h: 55, footX: 60, footY: -27, side: 1 }
      ]
    }
  ],
  leaves: [
    { x: 220, y: 2, w: 210, h: 266, footX: 206.08, footY: 262.64, off: -6.384, side: -1, isFront: false },
    { x: 2, y: 2, w: 214, h: 268, footX: 3.36, footY: 264.88, off: 6.384, side: 1, isFront: false },
    { x: 434, y: 2, w: 213, h: 150, footX: 208.88, footY: 146.72, off: 19.992, side: -1, isFront: true },
    { x: 651, y: 2, w: 205, h: 144, footX: 3.36, footY: 140.56, off: -19.992, side: 1, isFront: true },
    { x: 434, y: 156, w: 214, h: 73, footX: 210, footY: 69.44, off: 11.984, side: -1, isFront: true },
    { x: 860, y: 221, w: 219, h: 71, footX: 3.36, footY: 67.76, off: -11.984, side: 1, isFront: true }
  ]
}
