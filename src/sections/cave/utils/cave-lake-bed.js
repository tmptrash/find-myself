import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Water from '../../../components/water.js'
import * as GroundDarkening from '../../../utils/ground-darkening.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Layout from './cave-layout.js'
import * as Ground from './cave-ground.js'
//
// The lake's bed: a few stones (stones.png) and plants that live under
// water (plants.png and plants2.png: tube sponges, corals, anemones,
// curled weed, glowing bulbs) standing on its soil, in clumps and open
// stretches — only where the bed lies deep enough under the surface for
// them, never on the banks' slopes — and thick in the hollows under the
// banks (plants and stones packed in, each under the hollow's ceiling);
// both hollows' shores (where the water meets the bank, from the waterline
// by the bank's face round the hollow to its floor) lined with stones in
// groups with bare soil between, wet by the water and dry over it
// (SHORE_*), a darker wall of stones behind (PAVE_*, WALL_*). They are
// painted into the terrain bake over the bed's own tint (which would hide
// them in its dark), pulled toward the deep water's dark teal
// (SHADE_AMOUNT): darker than anything growing on dry land, yet still
// readable; the water drawn over the lake darkens them on. Placed once
// per page.
//
const SHADE = CAVE_CFG.water.bedShade
const SOIL = CAVE_CFG.water.shoreSoil
const SHADE_AMOUNT = 0.3
//
// The stones are ground (they lose its light, CFG.visual.groundDarkening),
// the plants among them are not: a piece's tint by what it is. So is the
// damp soil round a shore stone's seat.
//
const STONE_TINT = GroundDarkening.tint(SHADE, SHADE_AMOUNT)
const PLANT_TINT = { shade: SHADE, shadeAmount: SHADE_AMOUNT }
const BLOT_SOIL = GroundDarkening.tint(SOIL, 1).shade
const SEED = 7420
const HALF = 0.5
//
// The pieces that may stand on the bed.
//
const PLANTS = ['bush0', 'bush1', 'bush2', 'bush3', 'bush4', 'bush6', 'bush7', 'bush8', 'bush10', 'bush12', 'upB11', 'upB16', 'upB19', 'upB20', 'upB21', 'upB22', 'upB23', 'upB26', 'upB27', 'upB28']
const STONES = ['rock1', 'rock3', 'rock5', 'rock7', 'rock8', 'rock10', 'rock12', 'rock13', 'rock17', 'rock19', 'rock20', 'rock22', 'rock24', 'rock25', 'rock29', 'rock36', 'rock38', 'rock39', 'rock43', 'rock46']
//
// Drawn heights (world px): plants PLANT_H..+RANGE, stones STONE_H..
// +RANGE; a stone sinks STONE_SINK px into the soil, a plant UP_SINK.
// Something stands every GAP..+GAP_RANGE px (CLUMP_CHANCE of them close,
// CLUMP_GAP..+RANGE px); STONE_CHANCE of them stones. Plants only where
// the bed is MIN_DEPTH px or more under the surface, stones down from
// STONE_MIN_DEPTH (on the banks' slopes too), all END_CLEAR px in from the
// lake's ends; a piece stands on the lowest soil under its root
// (ROOT_SHARE of its width either side, read every ROOT_STEP px).
//
const PLANT_H = 18
const PLANT_H_RANGE = 16
const STONE_H = 10
const STONE_H_RANGE = 14
const STONE_SINK = 4
const UP_SINK = 3
const GAP = 45
const GAP_RANGE = 80
const CLUMP_CHANCE = 0.45
const CLUMP_GAP = 12
const CLUMP_GAP_RANGE = 16
const STONE_CHANCE = 0.6
const MIN_DEPTH = 120
const STONE_MIN_DEPTH = 50
const END_CLEAR = 40
const ROOT_SHARE = 0.3
const ROOT_STEP = 2
const FLIP_CHANCE = 0.5
//
// In a bank's hollow something stands every HOLLOW_GAP..+RANGE px,
// HOLLOW_STONE_CHANCE of them stones, a plant only where it keeps
// HEADROOM px under the hollow's ceiling (its bed counts as in it within
// HOLLOW_FIND px of its arc).
//
const HOLLOW_GAP = 10
const HOLLOW_GAP_RANGE = 14
const HOLLOW_STONE_CHANCE = 0.45
const HEADROOM = 8
const HOLLOW_FIND = 10
//
// A hollow's shore, where the water meets the bank: a line from the bank's
// face at the waterline (its first column, from the hollow out, whose
// water starts within FACE_SLACK px of the surface) to the hollow's
// ceiling, round its arc and on along its floor (the bed evened out over
// FLOOR_SMOOTH px either way, a point every FLOOR_STEP px) out to PAVE_TO
// px past the floor's mark, each point with its way into the soil. Along
// it groups of small stones (SMALL_H..+RANGE px high), GROUP_LEN..+RANGE px
// long, each stone PACK..+RANGE of its width on from the last (touching,
// never evenly), MEDIUM_SHARE of them a medium one; the groups apart by
// soil (GAP_LEN..+RANGE px, a little gravel in it: a spot every
// GRAVEL_GAP..+RANGE px, PEBBLE_CHANCE of them with a pebble PEBBLE_H..
// +RANGE px high, so the soil's edge breaks up) or, CONNECT_CHANCE of the
// time, joined by one medium stone (MEDIUM_H..+RANGE px, BOND..+RANGE px
// of soil either side of it). A few large ones (ANCHOR_H..+RANGE px) hold
// the line at ANCHORS shares of it (by the waterline at the face, on the
// back wall, at the arc's foot), ANCHOR_JITTER px either way, small ones
// at their foot (see FOOT_COUNT); no other lies right in front of one
// (within ANCHOR_CLEAR of its width of its middle).
//
const FACE_SLACK = 1
const FLOOR_STEP = 3
const SMALL_H = 7
const SMALL_H_RANGE = 4
const MEDIUM_H = 12
const MEDIUM_H_RANGE = 6
const ANCHOR_H = 22
const ANCHOR_H_RANGE = 8
const PEBBLE_H = 3.5
const PEBBLE_H_RANGE = 2.5
const GROUP_LEN = 46
const GROUP_LEN_RANGE = 60
const PACK = 0.4
const PACK_RANGE = 0.3
const MEDIUM_SHARE = 0.35
const GAP_LEN = 4
const GAP_LEN_RANGE = 6
const GRAVEL_GAP = 2.5
const GRAVEL_GAP_RANGE = 3
const PEBBLE_CHANCE = 0.75
const CONNECT_CHANCE = 0.6
const BOND = 2
const BOND_RANGE = 4
const ANCHORS = [0.015, 0.43, 0.8]
const ANCHOR_JITTER = 12
const ANCHOR_CLEAR = 0.3
const COMPANION_CHANCE = 0.9
const COMPANION_SIZE = 0.5
const COMPANION_SIZE_RANGE = 0.25
const COMPANION_DX = 0.4
const COMPANION_SHIFT = 0.45
const FOOT_COUNT = 2
const FOOT_COUNT_RANGE = 1
//
// A stone is set SINK..+RANGE of its depth into the soil (OUT_CHANCE of
// them only OUT..+RANGE: lying out in the water), a large one
// ANCHOR_SINK..+RANGE, a pebble PEBBLE_SINK; turned toward its seat (its
// foot toward the soil, SEAT_SHARE of the way, never past SEAT_TILT) and
// up to TILT either way on top. WEDGE_CHANCE of the groups are wedged
// into the bank as a whole, WEDGE..+RANGE px past the shore, and every
// stone (in a group or not) up to SCATTER px more or less than its group
// (never out of the shore): no two clusters sit alike, none of them in a
// neat row.
//
const SINK = 0.45
const SINK_RANGE = 0.4
const OUT_CHANCE = 0.1
const OUT = 0.12
const OUT_RANGE = 0.12
const ANCHOR_SINK = 0.55
const ANCHOR_SINK_RANGE = 0.2
const PEBBLE_SINK = 0.65
const WEDGE_CHANCE = 0.6
const WEDGE = 3
const WEDGE_RANGE = 14
const SCATTER = 7
const SEAT_TILT = 0.55
const SEAT_SHARE = 0.7
const TILT = 0.3
//
// Wet by the water, dry over it: a stone under the surface is shaded
// toward the deep teal by WET_TINT at the waterline, easing to DEEP_TINT
// WET_BAND px under it, and is smaller there (WET_SHRINK of its size at
// the waterline, its full size WET_BAND px down); one over the surface is
// not shaded at all. Its side in the soil darkens (from RIM_FROM of the way
// out from its middle to RIM_ALPHA at its edge: wet where it sits; a dry
// one DRY_RIM_ALPHA, toward the soil's dark); a stone across the surface
// is darker in a thin band at the waterline (WATERLINE_UP px over it to
// WATERLINE_DOWN under, WATERLINE_ALPHA at it); and the soil round a wet
// stone's seat is damp (`shoreSoil`, BLOT_ALPHA at its middle, BLOT_W of
// the stone's width along the shore, BLOT_H of its height across it;
// painted with the terrain only, under the surface).
//
const WET_TINT = 0.16
const DEEP_TINT = 0.05
const WET_BAND = 40
const WET_SHRINK = 0.85
const RIM_FROM = 0.35
const RIM_ALPHA = 0.45
const DRY_RIM_ALPHA = 0.3
const WATERLINE_UP = 3
const WATERLINE_DOWN = 2
const WATERLINE_ALPHA = 0.6
const BLOT_ALPHA = 0.4
const BLOT_W = 0.75
const BLOT_H = 0.6
//
// The groups run on into the bank: none to DEEP_MAX stones of each, as
// it falls, DEEP_IN..+RANGE px further into the soil than the group,
// drier (DEEP_DRY of its tint) — and where the shore faces sideways (a
// hollow's back wall) many more go on into the ground away from the
// lake, left of the left hollow and right of the right one: DEEP_SIDE
// more of a group (by as much of that as the shore's way into the soil
// is level there), as far as DEEP_SIDE_IN px in, fewer the farther. On
// the bank's front over the water
// (DRY_FROM..DRY_TO px in from its face) DRY_COUNT dry stones DRY_H..
// +RANGE px high set in its soil, DRY_UNDER px under its top and
// DRY_ABOVE px over the water (none where less room is left than a
// pebble's): the lightest of the shore.
//
//
// At a hollow's mouth the stones are a ridge: along the first RIDGE_LEN px
// of the shore from the bank's face in (along the hollow's ceiling, into
// the bank) they lie packed with no soil between (RIDGE_H..+RANGE px
// high), and behind each as many as RIDGE_ROWS more wedged into the soil
// over it, a row every RIDGE_ROW_GAP px (fewer the further in, none at
// the ridge's end; each up to SCATTER px off its row) — none of them up
// through the bank's top (DRY_UNDER px under it at the least). The
// shore's groups begin where RIDGE_LAP of the ridge is run.
//
const RIDGE_LEN = 150
const RIDGE_H = 9
const RIDGE_H_RANGE = 10
const RIDGE_ROWS = 4
const RIDGE_ROW_GAP = 9
const RIDGE_LAP = 0.8
//
// On the rim at a hollow's mouth — the bank's face by the waterline, and
// the floor's edge under it where it drops to the lake's bed — more stones
// are piled: LIP_STONES of them (RIDGE_H..+RANGE px high) within LIP_HALF
// px along the shore either side of each spot, seated as a group's are,
// each up to LIP_WEDGE px into the soil (by the face none up through the
// bank's top).
//
const LIP_STONES = 16
const LIP_HALF = 40
const LIP_WEDGE = 14
//
// Under all of that a seal of small stones lies right on the soil's edge
// all along a hollow's shore, so the soil's line is nowhere seen between
// the groups: one every SEAL_GAP..+RANGE px, SEAL_H..+RANGE px high, set
// SEAL_SINK..+RANGE of its depth into the soil (over the water none up
// through the bank's top).
//
const SEAL_GAP = 4
const SEAL_GAP_RANGE = 4
const SEAL_H = 6
const SEAL_H_RANGE = 5
const SEAL_SINK = 0.38
const SEAL_SINK_RANGE = 0.24
const DEEP_MAX = 7
const DEEP_IN = 2
const DEEP_IN_RANGE = 16
const DEEP_SIDE = 16
const DEEP_SIDE_IN = 64
const DEEP_DRY = 0.4
const DRY_FROM = 4
const DRY_TO = 52
const DRY_COUNT = 6
const DRY_H = 6
const DRY_H_RANGE = 5
const DRY_UNDER = 2
const DRY_ABOVE = 1
//
// A shore stone is drawn and shaded on a scratch canvas STONE_BOX px round
// its middle (at the target's own scale), then copied over.
//
const STONE_BOX = 60
//
// Behind the shore, the far stones (behind the giant and the fish: baked
// on their own once per live k, grained, PAD px round them, onDrawBack): a
// wall of stones going in from the mouth — WALL_ROWS rows round the
// hollow's arc, each the arc drawn in WALL_SHRINK more toward its middle,
// WALL_DX0 + WALL_DX px a row further toward the mouth and WALL_UP px a
// row higher — its lower WALL_MEET share bent down onto the floor (eased
// in, all of it at the arc's foot): the rows come right down to the bed
// and meet in one line along it —, one stone (PAVE_H..+RANGE px high)
// every WALL_GAP..+RANGE px, each thrown up to WALL_SCATTER px off its row
// either way (no neat arcs); behind them a second layer of stones half way
// between every two rows (and between the arc and the first row), and
// behind it all the band from the arc to the last row filled with more
// (FILL_PER of them at random depths across it every FILL_GAP px along
// the arc), so no gap shows between the stones; and a thick band along the
// floor (BACK_FLOOR_ROWS rows BACK_UP px apart, one every BACK_GAP..+RANGE
// px), the rows' one line run on from BACK_IN px off the back wall out to
// PAVE_TO + PAVE_BACK_MORE px past the floor's mark. Nothing else of the
// bed's stands from PAVE_FROM px off that mark on.
//
const PAVE_FROM = -110
const PAVE_TO = 110
const PAVE_H = 10
const PAVE_H_RANGE = 9
const PAVE_BACK_MORE = 260
const FLOOR_SMOOTH = 45
const FLOOR_SMOOTH_STEP = 3
const WALL_ROWS = 4
const WALL_SHRINK = 0.06
const WALL_DX0 = 26
const WALL_DX = 14
const WALL_UP = 3
const WALL_GAP = 6
const WALL_GAP_RANGE = 5
const WALL_MEET = 0.35
const WALL_TOP_MEET = 0.3
const WALL_SCATTER = 11
//
// Each row of the far wall waves off its line by up to WALL_WAVE px either
// way (WALL_WAVE_F bumps along the arc, the wave's phase moving on by
// WALL_WAVE_SHIFT a row, so near rows wave alike and no gap opens between
// them), fading to nothing where the rows meet at the top and the floor.
//
const WALL_WAVE = 9
const WALL_WAVE_F = 7
const WALL_WAVE_F2 = 13
const WALL_WAVE_SHIFT = 0.9
//
// The far wall's arc is no clean ellipse: pushed out into the soil by up
// to EDGE_OUT px, by two slow waves (EDGE_F1, EDGE_F2 bumps along the half
// ellipse, their phases different in each hollow), the push fading to
// nothing at the arc's ends (its top under the bank's edge and its foot on
// the floor).
//
const EDGE_OUT = 12
const EDGE_F1 = 5
const EDGE_F2 = 11
const EDGE_MIX = 0.6
const EDGE_PHASE = 1.7
const EDGE_PHASE2 = 4.1
const FILL_GAP = 4
const FILL_PER = 5
//
// The far stones darken the further into the hollow they lie — a cave
// going back into the dark: from BACK_LIGHT toward the deep at the wall's
// outermost arc (by the mouth) to BACK_DARK at the hollow's back wall, by
// their place along the lake alone (right to left in the left hollow, left
// to right in the right one); the second layer BETWEEN_EXTRA and the fill
// FILL_EXTRA darker still; rounded to SHADE_STEPs (every shade of a stone
// is its own picture in the atlas' cache: a few steps keep that small),
// never past SHADE_MAX.
//
const BACK_LIGHT = 0.2
const BACK_DARK = 0.95
const BETWEEN_EXTRA = 0.04
const FILL_EXTRA = 0.08
const SHADE_MAX = 0.95
const SHADE_STEP = 0.05
const BETWEEN_SEED = 7610
const FILL_SEED = 7590
const BACK_FLOOR_ROWS = 2
const BACK_UP = 7
const BACK_GAP = 6
const BACK_GAP_RANGE = 5
const BACK_IN = 14
//
// Loose stones lying on the floor in front of the far wall: one every
// RUBBLE_GAP..+RANGE px from the back wall out to RUBBLE_PAST px past the
// floor's mark, RUBBLE_SCALE..+RANGE times a paving stone's size, with
// RUBBLE_PILE_CHANCE another smaller one (RUBBLE_TOP_SCALE) lying on top
// of it, RUBBLE_PILE_DX px off its middle at most.
//
const RUBBLE_GAP = 8
const RUBBLE_GAP_RANGE = 12
const RUBBLE_PAST = 60
const RUBBLE_SCALE = 1.6
const RUBBLE_SCALE_RANGE = 0.9
const RUBBLE_PILE_CHANCE = 0.45
const RUBBLE_TOP_SCALE = 0.8
const RUBBLE_PILE_DX = 6
const RUBBLE_SEED = 7630
const HOLLOWS = [Layout.BANK_HOLLOW_L, Layout.BANK_HOLLOW_R]
const SHORE_SEED = 7490
const WALL_SEED = 7510
const BACK_FLOOR_SEED = 7550
const SEED_STEP = 97
const BACK_SPRITE = 'cave0-pave-back'
const BACK_GRAIN = 7530
const PAD = 2
const backFor = new WeakMap()
let pieces = null
let lining = null
let backPieces = null

/**
 * Draws the far stones lining both hollows (behind the giant and the fish;
 * baked on first use per live k).
 * @param {Object} k - Kaplay instance
 */
export function onDrawBack(k) {
  const back = backFor.get(k) ?? bakeBack(k)
  back && k.drawSprite({ sprite: BACK_SPRITE, pos: back.pos })
}

/**
 * Paints the stones of both hollows' shores as they look (wet, dry, sunk
 * into the soil), for the lake to draw over its water under a light haze
 * of it (cave-lake.js: the stones stay light, the water's edge runs along
 * them).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 */
export function paintLining(ctx) {
  pieces ??= place()
  const scratch = newScratch(ctx)
  lining.forEach(pc => drawShore(ctx, pc, scratch))
}

/**
 * The world rect the hollows' shore stones cover.
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function liningBox() {
  pieces ??= place()
  return {
    x1: Math.floor(Math.min(...lining.map(pc => pc.box.x1))),
    y1: Math.floor(Math.min(...lining.map(pc => pc.box.y1))),
    x2: Math.ceil(Math.max(...lining.map(pc => pc.box.x2))),
    y2: Math.ceil(Math.max(...lining.map(pc => pc.box.y2)))
  }
}

/**
 * Paints the bed's stones and plants, and the shores' stones with the damp
 * soil round their seats, that reach into a world rect.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 */
export function paint(ctx, rect) {
  pieces ??= place()
  pieces.forEach(pc => meets(pc.box, rect) && Atlas.drawPiece(ctx, pc.name, pc.x, pc.y, pc.h, { flip: pc.flip, ...(pc.stone ? STONE_TINT : PLANT_TINT) }))
  const shore = lining.filter(pc => meets(pc.box, rect))
  paintSeats(ctx, rect, shore)
  const scratch = newScratch(ctx)
  shore.forEach(pc => drawShore(ctx, pc, scratch))
}
function meets(box, rect) {
  return box.x2 >= rect.x1 && box.x1 <= rect.x2 && box.y2 >= rect.y1 && box.y1 <= rect.y2
}
//
// Along the bed: clumps and open stretches, stones among the plants,
// stones first in the paint order so a plant beside one stands over it;
// and both hollows' shores.
//
function place() {
  const rng = createSeededRandom(SEED)
  const water = Ground.waterColumns()
  const first = water.x0 + water.tops.findIndex(y => !Number.isNaN(y))
  const last = water.x0 + water.tops.findLastIndex(y => !Number.isNaN(y))
  const out = []
  for (let x = first + END_CLEAR * HALF; x < last - END_CLEAR * HALF;) {
    const hollow = Layout.inHollow(x, columnOf(water, x).bed, HOLLOW_FIND)
    const stone = rng() < (hollow ? HOLLOW_STONE_CHANCE : STONE_CHANCE)
    const pc = stand(rng, water, x, stone)
    fits(water, x, pc, hollow) && !paved(pc) && out.push(pc)
    x += hollow ? HOLLOW_GAP + rng() * HOLLOW_GAP_RANGE : nextGap(rng)
  }
  lining = HOLLOWS.flatMap((hollow, i) => shore(hollow, SHORE_SEED + i * SEED_STEP))
  return out.sort((a, b) => Number(b.stone) - Number(a.stone))
}
//
// Whether a piece would stand on a hollow's paved stretch (kept clear for
// its shore and far stones).
//
function paved(pc) {
  return HOLLOWS.some(hollow => {
    const out = -hollow.side
    const a = hollow.floor.x + out * PAVE_FROM
    const b = hollow.floor.x + out * (PAVE_TO + PAVE_BACK_MORE + WALL_DX0 + WALL_DX * WALL_ROWS)
    return pc.box.x2 > Math.min(a, b) && pc.box.x1 < Math.max(a, b)
  })
}
//
// A hollow's shore stones: its groups, the medium ones joining them and
// the pebbles in the soil between, the large ones holding the line, the
// ones run on into the bank and the dry ones over the water — the far ones
// first, then the line's largest to smallest (the small ones at the large
// ones' feet, in front of them).
//
function shore(hollow, seed) {
  const rng = createSeededRandom(seed)
  const line = shoreLine(hollow)
  const total = line[line.length - 1].s
  const row = []
  const deep = []
  const bank = Layout.PLATFORMS.find(p => p.hollows?.includes(hollow))
  seal(line, rng, bank, row)
  ridge(line, rng, bank, row, deep)
  lip(line, rng, LIP_HALF, bank, row)
  lip(line, rng, mouthFloor(line, hollow), null, row)
  for (let s = RIDGE_LEN * RIDGE_LAP; s < total;) {
    s = group(line, rng, s, Math.min(total, s + GROUP_LEN + rng() * GROUP_LEN_RANGE), row, deep)
    s = rng() < CONNECT_CHANCE ? bond(line, rng, s, row) : gap(line, rng, s, row)
  }
  const anchors = ANCHORS.map(share => {
    const at = Math.max(0, Math.min(total, share * total + (rng() * 2 - 1) * ANCHOR_JITTER))
    return seat(line, rng, at, sizeAt(line, rng, at, ANCHOR_H, ANCHOR_H_RANGE), ANCHOR_SINK + rng() * ANCHOR_SINK_RANGE, wedgeOf(rng, 0))
  })
  const free = row.filter(pc => !anchors.some(a => Math.hypot(pc.x - a.x, pc.y - a.y) < a.w * ANCHOR_CLEAR))
  const feet = anchors.flatMap(a => atFoot(line, rng, a))
  return [...deep, ...dryStones(hollow, rng), ...[...anchors, ...free, ...feet].sort((a, b) => b.h - a.h)]
}
//
// The ridge of stones at a hollow's mouth (see RIDGE_LEN): its front row
// on the shore, the rows behind it wedged into the bank's soil — none up
// through the bank's top.
//
function ridge(line, rng, bank, row, deep) {
  for (let s = 0; s < RIDGE_LEN;) {
    const size = sizeAt(line, rng, s, RIDGE_H, RIDGE_H_RANGE)
    const step = size.w * HALF * (PACK + rng() * PACK_RANGE)
    const at = s + step
    const front = seat(line, rng, at, size, sinkOf(rng), wedgeOf(rng, 0))
    isUnderTop(bank, front) && row.push(front)
    const rows = Math.ceil(RIDGE_ROWS * (1 - at / RIDGE_LEN))
    for (let i = 1; i <= rows; i++) {
      const back = seat(line, rng, at + (rng() * 2 - 1) * size.w * HALF, sizeAt(line, rng, at, RIDGE_H, RIDGE_H_RANGE), HALF, Math.max(0, i * RIDGE_ROW_GAP + (rng() * 2 - 1) * SCATTER), true)
      isUnderTop(bank, back) && deep.push(back)
    }
    s += step * 2
  }
}
//
// The seal of small stones on the soil's edge all along the shore (see
// SEAL_GAP).
//
function seal(line, rng, bank, row) {
  const total = line[line.length - 1].s
  for (let s = 0; s < total; s += SEAL_GAP + rng() * SEAL_GAP_RANGE) {
    const pc = seat(line, rng, s, sizeAt(line, rng, s, SEAL_H, SEAL_H_RANGE), SEAL_SINK + rng() * SEAL_SINK_RANGE)
    ;(pc.box.y1 > Layout.LAKE_SURFACE_Y || isUnderTop(bank, pc)) && row.push(pc)
  }
}
//
// The stones piled on the rim round a point of the shore (see LIP_STONES)
// — under the bank's top, if it is given.
//
function lip(line, rng, at, bank, row) {
  const total = line[line.length - 1].s
  for (let i = 0; i < LIP_STONES; i++) {
    const s = Math.max(0, Math.min(total, at + (rng() * 2 - 1) * LIP_HALF))
    const pc = seat(line, rng, s, sizeAt(line, rng, s, RIDGE_H, RIDGE_H_RANGE), sinkOf(rng), rng() * LIP_WEDGE)
    ;(!bank || isUnderTop(bank, pc)) && row.push(pc)
  }
}
//
// Where along the shore the floor's edge at a hollow's mouth lies: its
// floor's point nearest the hollow's floor mark.
//
function mouthFloor(line, hollow) {
  let best = line[line.length - 1]
  for (let i = 0; i < line.length; i++) line[i].ny === 1 && Math.abs(line[i].x - hollow.floor.x) < Math.abs(best.x - hollow.floor.x) && (best = line[i])
  return best.s
}
//
// Whether a stone lies wholly under its bank's top (DRY_UNDER px under it
// at the least): one up through it would stand in the hero's way.
//
function isUnderTop(bank, pc) {
  return pc.box.y1 >= Ground.topAt(bank, pc.x) + DRY_UNDER
}
//
// A group of stones along the shore from `from` to `to` (each touching
// the last, COMPANION_CHANCE of them with a smaller one beside it, half
// as many with a second), maybe
// wedged into the bank as a whole, every stone at a depth of its own; and
// a few of it run on into the bank; returns where it ends.
//
function group(line, rng, from, to, row, deep) {
  const wedge = rng() < WEDGE_CHANCE ? WEDGE + rng() * WEDGE_RANGE : 0
  let s = from
  while (s < to) {
    const medium = rng() < MEDIUM_SHARE
    const size = sizeAt(line, rng, s, medium ? MEDIUM_H : SMALL_H, medium ? MEDIUM_H_RANGE : SMALL_H_RANGE)
    const step = size.w * HALF * (PACK + rng() * PACK_RANGE)
    const sink = sinkOf(rng)
    row.push(seat(line, rng, s + step, size, sink, wedgeOf(rng, wedge)))
    rng() < COMPANION_CHANCE && row.push(companion(line, rng, s + step, size, sink, wedgeOf(rng, wedge)))
    rng() < COMPANION_CHANCE * HALF && row.push(companion(line, rng, s + step, size, sink, wedgeOf(rng, wedge)))
    s += step * 2
  }
  const count = Math.floor(rng() * (DEEP_MAX + 1))
  for (let i = 0; i < count; i++) {
    const at = from + (s - from) * rng()
    deep.push(seat(line, rng, at, sizeAt(line, rng, at, SMALL_H, SMALL_H_RANGE + MEDIUM_H_RANGE), 1, wedge + DEEP_IN + rng() * DEEP_IN_RANGE, true))
  }
  const side = Math.abs(pointAt(line, (from + s) * HALF).nx)
  for (let i = Math.round(DEEP_SIDE * side); i > 0; i--) {
    const at = from + (s - from) * rng()
    const far = DEEP_SIDE_IN * side * (1 - Math.sqrt(rng()))
    deep.push(seat(line, rng, at, sizeAt(line, rng, at, SMALL_H, SMALL_H_RANGE + MEDIUM_H_RANGE), 1, wedge + DEEP_IN + far, true))
  }
  return s
}
//
// One medium stone joining two groups, a little soil either side of it;
// returns where the next group starts.
//
function bond(line, rng, s, row) {
  const at = s + BOND + rng() * BOND_RANGE
  const size = sizeAt(line, rng, at, MEDIUM_H, MEDIUM_H_RANGE)
  row.push(seat(line, rng, at + size.w * HALF, size, sinkOf(rng), wedgeOf(rng, 0)))
  return at + size.w + BOND + rng() * BOND_RANGE
}
//
// Soil between two groups, a little gravel in it; returns where the next
// group starts.
//
function gap(line, rng, s, row) {
  const end = s + GAP_LEN + rng() * GAP_LEN_RANGE
  for (let at = s + GRAVEL_GAP * rng(); at < end; at += GRAVEL_GAP + rng() * GRAVEL_GAP_RANGE) {
    rng() < PEBBLE_CHANCE && row.push(seat(line, rng, at, sizeAt(line, rng, at, PEBBLE_H, PEBBLE_H_RANGE), PEBBLE_SINK, wedgeOf(rng, 0)))
  }
  return end
}
function sinkOf(rng) {
  return rng() < OUT_CHANCE ? OUT + rng() * OUT_RANGE : SINK + rng() * SINK_RANGE
}
//
// How far past the shore a stone is wedged: its group's wedge, up to
// SCATTER px more or less (never out of the shore).
//
function wedgeOf(rng, wedge) {
  return Math.max(0, wedge + (rng() * 2 - 1) * SCATTER)
}
//
// A smaller stone beside one of a group (COMPANION_SIZE..+RANGE of its
// size, up to COMPANION_DX of its width along the shore either way): in
// front of it, out in the water, or behind it in the soil (COMPANION_SHIFT
// of its depth either way).
//
function companion(line, rng, s, size, sink, wedge) {
  const at = s + (rng() * 2 - 1) * size.w * COMPANION_DX
  const share = COMPANION_SIZE + rng() * COMPANION_SIZE_RANGE
  const shift = (rng() < HALF ? -1 : 1) * COMPANION_SHIFT
  const name = STONES[Math.floor(rng() * STONES.length)]
  const h = size.h * share
  return seat(line, rng, at, { name, h, w: Atlas.widthAt(name, h) }, Math.max(OUT, Math.min(1, sink + shift)), wedge)
}
//
// Small stones at a large one's foot: FOOT_COUNT..+RANGE of them, out in
// the water in front of it, spread across its width.
//
function atFoot(line, rng, anchor) {
  const count = FOOT_COUNT + Math.floor(rng() * (FOOT_COUNT_RANGE + 1))
  const out = []
  for (let i = 0; i < count; i++) {
    const at = anchor.s + ((i + rng()) / count - HALF) * anchor.w
    out.push(seat(line, rng, at, sizeAt(line, rng, at, SMALL_H, SMALL_H_RANGE), OUT + rng() * OUT_RANGE))
  }
  return out
}
//
// A stone's picture and size at a point of the shore (smaller by the
// waterline).
//
function sizeAt(line, rng, s, from, range) {
  const p = pointAt(line, s)
  const name = STONES[Math.floor(rng() * STONES.length)]
  const h = (from + rng() * range) * wetShrink(p.y)
  return { name, h, w: Atlas.widthAt(name, h) }
}
//
// A stone set into the soil at a point of the shore: `sink` of its depth
// across the shore in the soil, `wedge` px further in (`inBank`: one run
// on into the bank, drier), turned toward its seat; wet under the surface
// (the damp soil round its seat too, unless it lies in the bank), dry
// over it.
//
function seat(line, rng, s, size, sink, wedge = 0, inBank = false) {
  const p = pointAt(line, s)
  const angle = seatAngle(p) + (rng() * 2 - 1) * TILT
  const reach = reachAlong(size, angle, p.nx, p.ny)
  const into = reach * (2 * sink - 1) + wedge
  const x = p.x + p.nx * into
  const y = p.y + p.ny * into
  const tint = tintAt(y) * (inBank ? DEEP_DRY : 1)
  const wet = y > Layout.LAKE_SURFACE_Y
  const blot = wet && !inBank ? { x: p.x + p.nx * wedge, y: p.y + p.ny * wedge, angle: Math.atan2(p.nx, -p.ny), rx: size.w * BLOT_W, ry: size.h * BLOT_H } : null
  return shoreStone(size, x, y, angle, rng() < FLIP_CHANCE, { s, nx: p.nx, ny: p.ny, reach, tint, wet, blot })
}
//
// The dry stones set in the bank's front over the water, under its top.
//
function dryStones(hollow, rng) {
  const bank = Layout.PLATFORMS.find(p => p.hollows?.includes(hollow))
  const face = faceX(hollow)
  const out = []
  for (let i = 0; i < DRY_COUNT; i++) {
    const x = face + hollow.side * (DRY_FROM + (DRY_TO - DRY_FROM) * (i + rng()) / DRY_COUNT)
    const name = STONES[Math.floor(rng() * STONES.length)]
    const angle = (rng() * 2 - 1) * TILT
    const top = Ground.topAt(bank, x) + DRY_UNDER
    const h = DRY_H + rng() * DRY_H_RANGE
    const size = { name, h, w: Atlas.widthAt(name, h) }
    const tall = reachAlong(size, angle, 0, 1)
    const fit = Math.min(1, (Layout.LAKE_SURFACE_Y - DRY_ABOVE - top) / (tall * 2))
    if (h * fit < PEBBLE_H) continue
    const fitted = { name, h: h * fit, w: size.w * fit }
    out.push(shoreStone(fitted, x, top + tall * fit, angle, rng() < FLIP_CHANCE, { nx: hollow.side, ny: 0, reach: reachAlong(fitted, angle, hollow.side, 0), tint: 0, wet: false, blot: null }))
  }
  return out
}
function shoreStone(size, x, y, angle, flip, look) {
  const c = Math.abs(Math.cos(angle))
  const s = Math.abs(Math.sin(angle))
  const hx = size.w * HALF * c + size.h * HALF * s
  const hy = size.w * HALF * s + size.h * HALF * c
  return { ...size, ...look, x, y, angle, flip, stone: true, box: { x1: x - hx, y1: y - hy, x2: x + hx, y2: y + hy } }
}
//
// How far a stone turned by `angle` reaches from its middle along a way
// (nx, ny).
//
function reachAlong(size, angle, nx, ny) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return size.w * HALF * Math.abs(c * nx + s * ny) + size.h * HALF * Math.abs(-s * nx + c * ny)
}
//
// A stone's turn toward its seat: its foot toward the soil (on a floor
// upright, against a wall leaning into it, under a ceiling upright).
//
function seatAngle(p) {
  return Math.max(-SEAT_TILT, Math.min(SEAT_TILT, Math.atan2(-p.nx, Math.abs(p.ny)))) * SEAT_SHARE
}
function tintAt(y) {
  const under = y - Layout.LAKE_SURFACE_Y
  return under < 0 ? 0 : WET_TINT + (DEEP_TINT - WET_TINT) * smoothstep(under / WET_BAND)
}
function wetShrink(y) {
  return WET_SHRINK + (1 - WET_SHRINK) * smoothstep((y - Layout.LAKE_SURFACE_Y) / WET_BAND)
}
//
// A hollow's shore line: down the bank's face from the waterline to the
// hollow's ceiling, round its arc from its top to its foot, then along its
// floor out of its mouth — each point with its way into the soil and how
// far along the line it lies (s).
//
function shoreLine(hollow) {
  const water = Ground.waterColumns()
  const toMouth = -hollow.side
  const arc = Layout.hollowArc(hollow)
  const down = hollow.side < 0 ? arc.reverse() : arc
  const pts = [{ x: faceX(hollow), y: Layout.LAKE_SURFACE_Y, nx: hollow.side, ny: 0 }, ...down.map(p => ({ ...p, ...unit(arcNormal(hollow, p)) }))]
  const end = hollow.floor.x + toMouth * PAVE_TO
  for (let x = hollow.x + toMouth * FLOOR_STEP; (end - x) * toMouth > 0; x += toMouth * FLOOR_STEP) {
    const bed = smoothBed(water, x)
    Number.isNaN(bed) || pts.push({ x, y: bed, nx: 0, ny: 1 })
  }
  let s = 0
  return pts.map((p, i) => {
    s += i ? Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0
    return { ...p, s }
  })
}
//
// The bank's face over a hollow: its first column, from the hollow out
// toward the lake (within its half width), whose water starts at the
// surface; the face's corner over the mouth when none does.
//
function faceX(hollow) {
  const water = Ground.waterColumns()
  const from = Math.round(hollow.x)
  for (let d = 0; d <= hollow.rx; d++) {
    const x = from - hollow.side * d
    if (columnOf(water, x).top <= Layout.LAKE_SURFACE_Y + FACE_SLACK) return x
  }
  return Layout.hollowCorner(hollow).x
}
//
// The shore's point `s` px along its line, its way into the soil eased
// between the line's points.
//
function pointAt(line, s) {
  const found = line.findIndex(p => p.s >= s)
  const i = found < 0 ? line.length - 1 : Math.max(1, found)
  const a = line[i - 1]
  const b = line[Math.min(i, line.length - 1)]
  const u = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0
  const n = unit({ x: a.nx + (b.nx - a.nx) * u, y: a.ny + (b.ny - a.ny) * u })
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, nx: n.nx, ny: n.ny }
}
function unit(v) {
  const l = Math.hypot(v.x, v.y) || 1
  return { nx: v.x / l, ny: v.y / l }
}
//
// The damp soil round the wet shore stones' seats, kept under the surface.
//
function paintSeats(ctx, rect, stones) {
  const top = Math.max(rect.y1, Layout.LAKE_SURFACE_Y)
  if (top >= rect.y2) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x1, top, rect.x2 - rect.x1, rect.y2 - top)
  ctx.clip()
  stones.forEach(pc => pc.blot && paintSeat(ctx, pc.blot))
  ctx.restore()
}
function paintSeat(ctx, blot) {
  ctx.save()
  ctx.translate(blot.x, blot.y)
  ctx.rotate(blot.angle)
  ctx.scale(blot.rx, blot.ry)
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, Water.hexAlpha(BLOT_SOIL, BLOT_ALPHA))
  fade.addColorStop(1, Water.hexAlpha(BLOT_SOIL, 0))
  ctx.fillStyle = fade
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
//
// A scratch canvas for the shore stones at the target's scale.
//
function newScratch(ctx) {
  const t = ctx.getTransform()
  const scale = Math.hypot(t.a, t.b)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((STONE_BOX + 1) * scale)
  canvas.height = canvas.width
  return { canvas, ctx: canvas.getContext('2d'), scale }
}
//
// A shore stone drawn turned on the scratch canvas, shaded there (wet,
// its seat's side darker, the waterline across it), then copied over —
// the scratch's corner on a whole world px, so the copy is not resampled
// again.
//
function drawShore(ctx, pc, scratch) {
  const { canvas, scale } = scratch
  const sc = scratch.ctx
  const x0 = Math.floor(pc.x - STONE_BOX * HALF)
  const y0 = Math.floor(pc.y - STONE_BOX * HALF)
  sc.setTransform(1, 0, 0, 1, 0, 0)
  sc.globalCompositeOperation = 'source-over'
  sc.clearRect(0, 0, canvas.width, canvas.height)
  sc.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale)
  Atlas.drawPiece(sc, pc.name, pc.x, pc.y + pc.h * HALF, pc.h, { flip: pc.flip, angle: pc.angle })
  sc.globalCompositeOperation = 'source-atop'
  pc.tint > 0 && fillOver(sc, x0, y0, Water.hexAlpha(SHADE, pc.tint))
  fillOver(sc, x0, y0, seatSide(sc, pc))
  pc.box.y1 < Layout.LAKE_SURFACE_Y + WATERLINE_DOWN && pc.box.y2 > Layout.LAKE_SURFACE_Y - WATERLINE_UP && fillOver(sc, x0, y0, waterline(sc))
  GroundDarkening.darken(sc, x0, y0, STONE_BOX + 1, STONE_BOX + 1)
  ctx.drawImage(canvas, x0, y0, canvas.width / scale, canvas.height / scale)
}
function fillOver(sc, x0, y0, style) {
  sc.fillStyle = style
  sc.fillRect(x0, y0, STONE_BOX + 1, STONE_BOX + 1)
}
//
// A stone's side in the soil darkening to its edge.
//
function seatSide(sc, pc) {
  const color = pc.wet ? SHADE : SOIL
  const side = sc.createLinearGradient(pc.x + pc.nx * pc.reach * RIM_FROM, pc.y + pc.ny * pc.reach * RIM_FROM, pc.x + pc.nx * pc.reach, pc.y + pc.ny * pc.reach)
  side.addColorStop(0, Water.hexAlpha(color, 0))
  side.addColorStop(1, Water.hexAlpha(color, pc.wet ? RIM_ALPHA : DRY_RIM_ALPHA))
  return side
}
//
// The thin dark band where the surface crosses a stone.
//
function waterline(sc) {
  const top = Layout.LAKE_SURFACE_Y - WATERLINE_UP
  const band = sc.createLinearGradient(0, top, 0, Layout.LAKE_SURFACE_Y + WATERLINE_DOWN)
  band.addColorStop(0, Water.hexAlpha(SHADE, 0))
  band.addColorStop(WATERLINE_UP / (WATERLINE_UP + WATERLINE_DOWN), Water.hexAlpha(SHADE, WATERLINE_ALPHA))
  band.addColorStop(1, Water.hexAlpha(SHADE, 0))
  return band
}
//
// The far wall of stones in a hollow: rows round its arc, each drawn in
// toward its middle, further toward the mouth and higher — all meeting in
// one line at the floor —, every stone scattered off its row, drawn
// innermost first (the first row over the rest).
//
function wall(hollow, seed) {
  return wallRows(hollow, seed, 0)
}
//
// The wall's second layer: rows half way between its rows (and between the
// near arc and its first row), behind them — they close the gaps between
// the rows' stones.
//
function wallBetween(hollow, seed) {
  return wallRows(hollow, seed, -HALF)
}
//
// The wall's rows (each `shift` rows off its own place), their stones
// scattered up to WALL_SCATTER px either way.
//
function wallRows(hollow, seed, shift) {
  const rng = createSeededRandom(seed)
  const out = []
  const arc = roughArc(hollow)
  for (let row = WALL_ROWS - 1; row >= 0; row--) {
    const line = arc.map((p, i) => waveRow(hollow, wallPoint(hollow, p, row + shift), i / (arc.length - 1), row + shift))
    alongArc(line, rng, WALL_GAP, WALL_GAP_RANGE, p => out.push(paveStone(rng, p.x + scatter(rng), p.y + scatter(rng), true, 0)))
  }
  return out
}
//
// A point of a far row moved off it by the row's wave (see WALL_WAVE), `t`
// its place along the arc (0..1).
//
function waveRow(hollow, p, t, row) {
  const phase = hollow.side * EDGE_PHASE + row * WALL_WAVE_SHIFT
  const wave = EDGE_MIX * Math.sin(Math.PI * WALL_WAVE_F * t + phase) + (1 - EDGE_MIX) * Math.sin(Math.PI * WALL_WAVE_F2 * t + phase * EDGE_PHASE2)
  const off = WALL_WAVE * wave * Math.sin(Math.PI * t)
  const n = arcNormal(hollow, p)
  return { x: p.x + n.x * off, y: p.y + n.y * off }
}
function scatter(rng) {
  return (rng() * 2 - 1) * WALL_SCATTER
}
//
// A hollow's far stones shaded by how deep in it they lie along the lake:
// BACK_LIGHT (+ `extra`) at the wall's outermost arc by the mouth,
// BACK_DARK at the back wall.
//
function shadeByDepth(hollow, stones, extra) {
  const light = hollow.x - hollow.side * (WALL_DX0 + WALL_DX * WALL_ROWS)
  const dark = hollow.x + hollow.side * hollow.rx
  stones.forEach(pc => {
    const deep = Math.max(0, Math.min(1, (pc.x - light) / (dark - light)))
    const shade = Math.min(SHADE_MAX, BACK_LIGHT + extra + (BACK_DARK - BACK_LIGHT) * deep)
    pc.shade = Math.round(shade / SHADE_STEP) * SHADE_STEP
  })
  return stones
}
//
// The darker stones behind the wall's rows, filling the band from the
// arc to the wall's last row (no gap between the shore and the wall).
//
function wallFill(hollow, seed) {
  const rng = createSeededRandom(seed)
  const out = []
  alongArc(roughArc(hollow), rng, FILL_GAP, 0, p => {
    const a = p
    const b = wallPoint(hollow, p, WALL_ROWS - 1)
    for (let i = 0; i < FILL_PER; i++) {
      const u = rng()
      out.push(paveStone(rng, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, true, 0))
    }
  })
  return out
}
//
// Where a point of the arc lies in a row of the far wall: drawn in toward
// the middle, toward the mouth and up — and the lower down the arc the
// more bent down onto the floor under it (on it at the arc's foot), so the
// rows come right down to the bed.
//
function wallPoint(hollow, p, row) {
  const shrink = 1 - WALL_SHRINK * row
  const top = smoothstep((p.y - hollow.y + hollow.ry) / (2 * hollow.ry * WALL_TOP_MEET))
  const x = p.x + (hollow.x + (p.x - hollow.x) * shrink - hollow.side * (WALL_DX0 + WALL_DX * row) - p.x) * top
  const y = p.y + (hollow.y + (p.y - hollow.y) * shrink - WALL_UP * (row + 1) - p.y) * top
  const down = 1 - smoothstep((hollow.y + hollow.ry - p.y) / (2 * hollow.ry * WALL_MEET))
  const floor = smoothBed(Ground.waterColumns(), x)
  return { x, y: Number.isNaN(floor) ? y : y + (Math.max(y, floor) - y) * down }
}
//
// The far band along a hollow's floor: rows of dark stones on the bed from
// BACK_IN px off its back wall out past its mouth.
//
function floorBand(hollow, seed) {
  const rng = createSeededRandom(seed)
  const out = []
  for (let row = 0; row < BACK_FLOOR_ROWS; row++) {
    const from = hollow.x + hollow.side * (hollow.rx - BACK_IN - row * BACK_GAP * HALF)
    alongFloor(hollow, from, PAVE_TO + PAVE_BACK_MORE, BACK_GAP, BACK_GAP_RANGE, rng, (x, bed) => out.push(paveStone(rng, x, bed - row * BACK_UP, false, 0)))
  }
  return out
}
//
// Loose stones lying on a hollow's floor (see RUBBLE_GAP), some in piles
// of two.
//
function rubble(hollow, seed) {
  const rng = createSeededRandom(seed)
  const out = []
  const from = hollow.x + hollow.side * (hollow.rx - BACK_IN)
  alongFloor(hollow, from, RUBBLE_PAST, RUBBLE_GAP, RUBBLE_GAP_RANGE, rng, (x, bed) => {
    const low = paveStone(rng, x, bed, false, 0, RUBBLE_SCALE + rng() * RUBBLE_SCALE_RANGE)
    out.push(low)
    rng() < RUBBLE_PILE_CHANCE && out.push(paveStone(rng, x + (rng() * 2 - 1) * RUBBLE_PILE_DX, low.box.y1, true, 0, RUBBLE_TOP_SCALE))
  })
  return out
}
//
// Points on a hollow's floor (the bed) from x out toward its mouth to
// `past` px beyond the floor's mark, every gap..+range px.
//
function alongFloor(hollow, from, past, gap, range, rng, fn) {
  const water = Ground.waterColumns()
  const toMouth = -hollow.side
  const end = hollow.floor.x + toMouth * past
  for (let x = from; (end - x) * toMouth > 0; x += toMouth * (gap + rng() * range)) {
    const bed = smoothBed(water, x)
    Number.isNaN(bed) || fn(x, bed)
  }
}
//
// The bed's line at x evened out over FLOOR_SMOOTH px either way (the step
// where a hollow's floor drops to the lake's bed becomes a slope the
// stones run down smoothly).
//
function smoothBed(water, x) {
  let sum = 0
  let n = 0
  for (let d = -FLOOR_SMOOTH; d <= FLOOR_SMOOTH; d += FLOOR_SMOOTH_STEP) {
    const bed = columnOf(water, x + d).bed
    if (Number.isNaN(bed)) continue
    sum += bed
    n++
  }
  return n ? sum / n : NaN
}
//
// 0..1 clamped and eased in and out.
//
function smoothstep(v) {
  const u = Math.max(0, Math.min(1, v))
  return u * u * (3 - 2 * u)
}
//
// A hollow's arc with its edge roughened (see EDGE_OUT).
//
function roughArc(hollow) {
  const arc = Layout.hollowArc(hollow)
  const last = arc.length - 1
  const phase = hollow.side * EDGE_PHASE
  return arc.map((p, i) => {
    const t = i / last
    const wave = EDGE_MIX * Math.sin(Math.PI * EDGE_F1 * t + phase) + (1 - EDGE_MIX) * Math.sin(Math.PI * EDGE_F2 * t + phase * EDGE_PHASE2)
    const out = EDGE_OUT * HALF * (1 + wave) * Math.sin(Math.PI * t)
    const n = arcNormal(hollow, p)
    return { x: p.x + n.x * out, y: p.y + n.y * out }
  })
}
//
// The way out of the hollow into its soil at a point of its arc (unit).
//
function arcNormal(hollow, p) {
  const nx = (p.x - hollow.x) / (hollow.rx * hollow.rx)
  const ny = (p.y - hollow.y) / (hollow.ry * hollow.ry)
  const l = Math.hypot(nx, ny) || 1
  return { x: nx / l, y: ny / l }
}
//
// Points every gap..+range px along a line (its first one first).
//
function alongArc(line, rng, gap, range, fn) {
  let next = 0
  let walked = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    while (next <= walked + seg) {
      const u = seg > 0 ? (next - walked) / seg : 0
      fn({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u })
      next += gap + rng() * range
    }
    walked += seg
  }
}
//
// A far stone at (x, y), `scale` times its usual size: its middle there
// (set half into the soil) or standing on it.
//
function paveStone(rng, x, y, set, shade, scale = 1) {
  const name = STONES[Math.floor(rng() * STONES.length)]
  const h = (PAVE_H + rng() * PAVE_H_RANGE) * scale
  const w = Atlas.widthAt(name, h)
  const bottom = set ? y + h * HALF : y + STONE_SINK
  return { name, x, y: bottom, h, shade, stone: true, flip: rng() < FLIP_CHANCE, box: { x1: x - w / 2, y1: bottom - h, x2: x + w / 2, y2: bottom } }
}
//
// The far stones baked on their own canvas (their box, PAD px round),
// grained.
//
function bakeBack(k) {
  backPieces ??= HOLLOWS.flatMap((hollow, i) => [
    ...shadeByDepth(hollow, wallFill(hollow, FILL_SEED + i * SEED_STEP), FILL_EXTRA),
    ...shadeByDepth(hollow, wallBetween(hollow, BETWEEN_SEED + i * SEED_STEP), BETWEEN_EXTRA),
    ...shadeByDepth(hollow, floorBand(hollow, BACK_FLOOR_SEED + i * SEED_STEP), 0),
    ...shadeByDepth(hollow, wall(hollow, WALL_SEED + i * SEED_STEP), 0),
    ...shadeByDepth(hollow, rubble(hollow, RUBBLE_SEED + i * SEED_STEP), 0)
  ])
  if (!backPieces.length) return null
  const x1 = Math.floor(Math.min(...backPieces.map(pc => pc.box.x1))) - PAD
  const y1 = Math.floor(Math.min(...backPieces.map(pc => pc.box.y1))) - PAD
  const x2 = Math.ceil(Math.max(...backPieces.map(pc => pc.box.x2))) + PAD
  const y2 = Math.ceil(Math.max(...backPieces.map(pc => pc.box.y2))) + PAD
  const canvas = document.createElement('canvas')
  canvas.width = x2 - x1
  canvas.height = y2 - y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-x1, -y1)
  backPieces.forEach(pc => Atlas.drawPiece(ctx, pc.name, pc.x, pc.y, pc.h, { flip: pc.flip, shade: SHADE, shadeAmount: pc.shade }))
  GroundDarkening.darken(ctx, x1, y1, canvas.width, canvas.height)
  applyForestFilmGrainToCanvas(canvas, BACK_GRAIN)
  k.loadSprite(BACK_SPRITE, canvas)
  const back = { pos: k.vec2(x1, y1) }
  backFor.set(k, back)
  return back
}
//
// Whether a piece may stand there: in a hollow under its ceiling with
// HEADROOM to spare; elsewhere deep enough, END_CLEAR px in from the
// lake's ends.
//
function fits(water, x, pc, hollow) {
  const col = columnOf(water, x)
  if (Number.isNaN(col.bed)) return false
  if (hollow) return pc.stone || pc.y - pc.h > col.top + HEADROOM
  return x > Layout.LAKE_X1 + END_CLEAR && x < Layout.LAKE_X2 - END_CLEAR && col.bed - Layout.LAKE_SURFACE_Y >= (pc.stone ? STONE_MIN_DEPTH : MIN_DEPTH)
}
function columnOf(water, x) {
  const i = Math.round(x) - water.x0
  return { top: water.tops[i] ?? NaN, bed: water.beds[i] ?? NaN }
}
function nextGap(rng) {
  return rng() < CLUMP_CHANCE ? CLUMP_GAP + rng() * CLUMP_GAP_RANGE : GAP + rng() * GAP_RANGE
}
//
// A stone or a plant standing on the soil at x.
//
function stand(rng, water, x, stone) {
  const names = stone ? STONES : PLANTS
  const name = names[Math.floor(rng() * names.length)]
  const h = stone ? STONE_H + rng() * STONE_H_RANGE : PLANT_H + rng() * PLANT_H_RANGE
  const w = Atlas.widthAt(name, h)
  const y = lowestUnder(water, x, w * ROOT_SHARE) + (stone ? STONE_SINK : UP_SINK)
  return { name, x, y, h, stone, flip: rng() < FLIP_CHANCE, box: { x1: x - w / 2, y1: y - h, x2: x + w / 2, y2: y } }
}
function lowestUnder(water, x, half) {
  let y = -Infinity
  for (let dx = -half; dx <= half; dx += ROOT_STEP) {
    const bed = columnOf(water, x + dx).bed
    Number.isNaN(bed) || (y = Math.max(y, bed))
  }
  return y
}
