import * as LookSpots from '../../../utils/look-spots.js'
import * as Layout from './cave-layout.js'
//
// Where the cave's hero turns side on as he stands (look-spots.js): down
// into the lake from either bank (BANK px of it), into the chamber from the
// tongue's tip, into the muddy pool from the crest before it, down the shaft
// from the corridor's lip, into the pit and the glowing pool in the depths;
// up into the hall where he fell in (HALL_AHEAD px to the right of the hole:
// wherever he stands under it, he looks the way he is to go), and up at the
// stalk-eye asleep over the hall.
//
const BANK = 110
const WADES = 6
const INTO = 70
const TIP = 90
const CREST = 70
const SHAFT_LIP = 90
const PIT_EDGE = 80
const GLOW_EDGE = 90
const HOLE_HALF = 90
const HALL_AHEAD = 260
const EYE_NEAR = 24
const EYE_REACH = 130
const HALL_LOW = Layout.LAKE_SURFACE_Y + 20
const TIP_Y = { y1: 480, y2: 620 }

/**
 * Creates the cave's places.
 * @param {Function} next - Where the thing he needs next is (LookSpots.create)
 * @returns {Object} Look-spots inst
 */
export function create(next) {
  const hall = { y2: HALL_LOW }
  const pool = Layout.POCKET_POOL
  const tongue = Layout.lakeFloor()
  const { PIT, GLOW_POOL, CORRIDOR_LEFT_END: shaft } = Layout
  const depths = { y1: Layout.PASSAGE_TOP_Y }
  return LookSpots.create({
    next,
    spots: [
      { ...hall, x1: Layout.BANK_TIP_X - BANK, x2: Layout.BANK_TIP_X + WADES, at: Layout.BANK_TIP_X + INTO },
      { ...hall, x1: Layout.BANK_TIP_X2 - WADES, x2: Layout.BANK_TIP_X2 + BANK, at: Layout.BANK_TIP_X2 - INTO },
      { ...TIP_Y, x1: tongue.x2 - TIP, x2: tongue.x2, at: tongue.x2 + INTO },
      { y1: pool.level - BANK, y2: pool.level, x1: pool.from - CREST / 2, x2: pool.from + CREST, at: pool.x1 + INTO * 2 },
      { ...depths, x1: shaft.x, x2: shaft.x + SHAFT_LIP, at: shaft.x - INTO },
      { ...depths, x1: PIT.mouth, x2: PIT.mouth + PIT_EDGE, at: PIT.x1 },
      { ...depths, x1: GLOW_POOL.x1 - GLOW_EDGE, x2: GLOW_POOL.x1, at: GLOW_POOL.x },
      { ...hall, x1: Layout.ENTRY_X - HOLE_HALF, x2: Layout.ENTRY_X + HOLE_HALF, at: Layout.ENTRY_X + HALL_AHEAD, up: true },
      ...Layout.STALK_EYES.filter(eye => eye.gentle).flatMap(({ x }) => [
        { ...hall, x1: x - EYE_REACH, x2: x - EYE_NEAR, at: x, up: true },
        { ...hall, x1: x + EYE_NEAR, x2: x + EYE_REACH, at: x, up: true }
      ])
    ]
  })
}
