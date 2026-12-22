//
// Where the sun lights an eye-berry (forest-eye-berry.js, the cave's
// stalk-eye): data only.
//
// Sun from the upper-left — shaded disc at centre, lit face up-left (berries,
// canopy apples).
//
export const FOREST_SUN_LIT_OFFSET_X = -0.14
export const FOREST_SUN_LIT_OFFSET_Y = -0.22
export const FOREST_SUN_LIT_FRAC = 0.86
//
// An eye's lit face stays inside its white (its offset plus its radius
// never past the rim), so no light spills onto the dark contour.
//
export const FOREST_EYE_LIT_FRAC = Math.min(FOREST_SUN_LIT_FRAC, 1 - Math.hypot(FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y))
