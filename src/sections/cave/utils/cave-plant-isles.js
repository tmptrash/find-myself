import * as Layout from './cave-layout.js'
import * as Tone from './cave-plant-tone.js'
//
// Where the cave's plants grow along a surface (cave-plants.js lays them):
// in natural islands, never an even cover. Each island is its own
// composition (never the kind of the one before it) of several plants of
// different sizes, the tallest in its middle, leaning its own way, mostly
// of one tone; bare stretches of very uneven length lie between them, now
// and then with a lone sprig. The deeper in the cave, the fewer leaves:
// longer bare stretches, thinner islands, and roots (hanging) and
// mushrooms (standing) in place of more and more of the leafy ones.
//
// An island's members: what grows in it — `as` how it grows (cave-plants.js),
// `prefixes` the pieces, `scale` (a kit piece: world px per sheet px) or
// hMin..+hRange px tall, `count` [least, spread], `spread` its share of the
// island's half width round the middle, `leaf` thinned out with depth.
//
export const MEMBER = { UP: 'up', HANG: 'hang', VINE: 'vine', MOSS: 'moss', ROOT: 'root', SIDE: 'side', WALL: 'wall' }
const KIT_MOSS = 'kitMoss'
const KIT_LEAF = 'kitLeaf'
const KIT_SPROUT = 'kitSprout'
export const HANG_BIG = 'hangC'
//
// The greenery kit's pieces at their own sizes (world px per sheet px: the
// tiny sprouts bigger so they are seen, the moss smaller so it does not
// cover the plants).
//
const KIT_SCALE = 0.36
const SPROUT_SCALE = 0.48
const MOSS_SCALE = 0.24
const VINE_SCALE = 0.46
//
// The kit's vines painted hanging from their tops.
//
const HANG_VINES = [0, 1, 2, 3, 4, 5, 6, 11, 14, 19, 24].map(n => `kitVine${n}`)
//
// The kit's low tufts of long narrow leaves.
//
const LONG_LEAVES = [12, 13, 16, 19, 21, 22, 23, 24, 27, 42, 49, 60].map(n => `${KIT_LEAF}${n}`)
const moss = (count, spread = 0.8) => ({ as: MEMBER.UP, prefixes: [KIT_MOSS], scale: MOSS_SCALE, count, spread, leaf: true })
const leaves = (count, spread = 0.9) => ({ as: MEMBER.UP, prefixes: [KIT_LEAF], scale: KIT_SCALE, count, spread, leaf: true })
const blades = (count, spread = 0.9) => ({ as: MEMBER.UP, prefixes: [KIT_LEAF], names: LONG_LEAVES, scale: KIT_SCALE, count, spread, leaf: true })
const sprouts = (count, spread = 1.1) => ({ as: MEMBER.UP, prefixes: [KIT_SPROUT], scale: SPROUT_SCALE, count, spread, leaf: true })
const hungMoss = (count, spread = 0.8) => ({ as: MEMBER.MOSS, prefixes: [KIT_MOSS], scale: MOSS_SCALE, count, spread, leaf: true })
const vines = (count, spread = 1) => ({ as: MEMBER.VINE, prefixes: ['kitVine'], names: HANG_VINES, scale: VINE_SCALE, count, spread, leaf: true })
const roots = (count, spread = 0.8) => ({ as: MEMBER.ROOT, prefixes: ['root'], count, spread })
//
// Standing on a top: a tall clump with small ones round it, a bed of leafy
// plants, a patch of sprouts, a few mushrooms. Each kind's weight up in the
// hall and down in the depths.
//
const TOP_KINDS = [
  { weight: [3, 1], members: [moss([2, 1]), { as: MEMBER.UP, prefixes: ['upC', 'upD'], hMin: 30, hRange: 22, count: [1, 1], spread: 0.3, bag: true }, { as: MEMBER.UP, prefixes: ['sproutC', 'sproutD'], hMin: 16, hRange: 16, count: [2, 3], spread: 0.9, bag: true, leaf: true }, blades([4, 3]), leaves([2, 2]), sprouts([3, 4])] },
  { weight: [3, 0.8], members: [moss([2, 2]), blades([6, 4]), leaves([2, 3]), { as: MEMBER.UP, prefixes: ['sproutC', 'sproutD'], hMin: 18, hRange: 18, count: [2, 2], spread: 0.6, bag: true, leaf: true }, sprouts([4, 4])] },
  { weight: [2, 1.2], members: [moss([1, 1]), { as: MEMBER.UP, prefixes: ['tiny', 'tinyB'], hMin: 13, hRange: 12, count: [2, 3], spread: 0.7, leaf: true }, blades([1, 2]), sprouts([7, 6], 1)] },
  { weight: [0.8, 5], members: [moss([0, 1]), { as: MEMBER.UP, prefixes: ['shroom'], hMin: 17, hRange: 26, count: [3, 3], spread: 0.8 }, sprouts([1, 3])] }
]
//
// Hanging from the ceiling or under a ledge: a curtain of leaves round one
// big plant, a fringe of vines, a few roots come through the soil instead
// of leaves, a small tuft.
//
const UNDER_KINDS = [
  { weight: [1.2, 0.4], members: [hungMoss([2, 1]), { as: MEMBER.HANG, prefixes: [HANG_BIG], hMin: 40, hRange: 30, count: [1, 1], spread: 0.3, bag: true }, { as: MEMBER.HANG, prefixes: ['hang', 'hangB'], hMin: 30, hRange: 36, count: [3, 3], spread: 0.85, bag: true, leaf: true }, vines([3, 3])] },
  { weight: [3, 1.6], members: [hungMoss([2, 2]), vines([4, 9])] },
  { weight: [0.7, 2.5], members: [hungMoss([0, 1]), roots([2, 3]), vines([0, 2])] },
  { weight: [2, 1], members: [hungMoss([0, 1]), { as: MEMBER.HANG, prefixes: ['hang', 'hangB'], hMin: 26, hRange: 32, count: [2, 2], spread: 0.8, bag: true, leaf: true }, vines([1, 2])] }
]
//
// On a wall's face: side plants with small ones round them, or small ones
// alone.
//
const WALL_SMALL = { as: MEMBER.WALL, prefixes: ['sprout', 'sproutB', 'sproutC', 'sproutD'], hMin: 14, hRange: 18, spread: 1, leaf: true }
const WALL_KINDS = [
  { weight: [2, 1], members: [{ as: MEMBER.SIDE, prefixes: ['side', 'sideB'], hMin: 40, hRange: 32, count: [1, 1], spread: 0.6, leaf: true }, { ...WALL_SMALL, count: [1, 2] }] },
  { weight: [1.5, 1], members: [{ ...WALL_SMALL, count: [3, 3] }] }
]
const LONE_TOP = [{ weight: [1, 1], members: [sprouts([1, 1], 1)] }]
const LONE_UNDER = [{ weight: [1, 1], members: [vines([1, 0], 0)] }]
//
// Per surface: the first island within `first` px, its plants `scale`
// times their size (those underfoot are seen against the soil and the
// stones: bigger), its half width
// half..+halfRange, the bare stretch after it gap..+gapRange (GAP_SKEW:
// mostly short, so islands run together into thickets, now and then very
// long) and `deepGap` times longer again at the bottom of the
// cave, a lone sprig in that stretch this often, the lean (rad) of an
// island's plants.
//
export const SURFACE = {
  TOP: { kinds: TOP_KINDS, lone: LONE_TOP, loneChance: 0.4, first: 90, scale: 1.25, half: 28, halfRange: 58, gap: 14, gapRange: 420, deepGap: 0.2, lean: 0.2 },
  UNDER: { kinds: UNDER_KINDS, lone: LONE_UNDER, loneChance: 0.3, first: 120, scale: 1, half: 30, halfRange: 75, gap: 14, gapRange: 580, deepGap: 0.35, lean: 0.16 },
  WALL: { kinds: WALL_KINDS, loneChance: 0, first: 60, scale: 1, half: 22, halfRange: 34, gap: 40, gapRange: 210, deepGap: 0.6, lean: 0.12 },
  ENTRY: { kinds: WALL_KINDS, loneChance: 0, first: 16, scale: 1, half: 24, halfRange: 30, gap: 10, gapRange: 50, deepGap: 0, lean: 0.12 }
}
//
// An island's size (its plants' heights times size..+sizeRange), how much
// shorter its plants at its edge are, how much each leans off the island's
// lean, how often a plant takes the island's second tone, the share of its
// leaves gone at the bottom of the cave.
//
const SIZE = 0.7
const SIZE_RANGE = 0.85
const EDGE_SHRINK = 0.45
const LEAN_OWN = 0.14
const SECOND_CHANCE = 0.3
const LEAF_FADE = 0.55
const GAP_SKEW = 3
//
// A lone sprig stands this share of the bare stretch from the island
// before it (and by up to as much again further).
//
const LONE_AT = 0.3
const LONE_RANGE = 0.4
const HALL_Y = Layout.PLATFORMS.find(p => p.id === 'hallFloor').y
const DEEP_Y = Layout.PLATFORMS.find(p => p.id === 'depths').y

/**
 * The islands along a surface from `from` to `to`.
 * @param {function(): number} rng - Random source
 * @param {number} from - Start (world X, or Y on a wall)
 * @param {number} to - End
 * @param {Object} surface - One of SURFACE
 * @param {function(number): number} yAt - World Y of the surface at a point (for its depth)
 * @returns {Array<{at: number, half: number, depth: number, size: number, lean: number, tone: string, second: string, members: Array<Object>}>}
 */
export function along(rng, from, to, surface, yAt) {
  const out = []
  let last = null
  for (let x = from + rng() * surface.first; x < to;) {
    const half = surface.half + rng() * surface.halfRange
    const at = Math.min(to, x + half)
    const depth = depthAt(yAt(at))
    const kind = pickKind(rng, surface.kinds.filter(k => k !== last), depth)
    out.push(islandOf(rng, at, half, depth, surface, kind))
    const gap = (surface.gap + rng() ** GAP_SKEW * surface.gapRange) * (1 + depth * surface.deepGap)
    const lone = at + half + gap * (LONE_AT + rng() * LONE_RANGE)
    rng() < surface.loneChance && lone < to && out.push(islandOf(rng, lone, 0, depth, surface, surface.lone[0]))
    x = at + half + gap
    last = kind
  }
  return out
}

/**
 * How many of a member grow in an island (leaves thinned with depth).
 * @param {function(): number} rng - Random source
 * @param {Object} member - An island's member
 * @param {number} depth - 0 in the hall .. 1 at the bottom
 * @returns {number}
 */
export function countOf(rng, member, depth) {
  const n = member.count[0] + Math.floor(rng() * (member.count[1] + 1))
  return member.leaf ? Math.round(n * (1 - depth * LEAF_FADE)) : n
}

/**
 * One plant's place and look in an island: where along the surface, how
 * big against its piece's usual size, how it leans, its tone.
 * @param {function(): number} rng - Random source
 * @param {Object} isle - An island (from along)
 * @param {Object} member - The member it is one of
 * @returns {{at: number, size: number, lean: number, tone: string}}
 */
export function spotIn(rng, isle, member) {
  const off = rng() * 2 - 1
  const at = isle.at + off * isle.half * member.spread
  const size = isle.size * (1 - EDGE_SHRINK * Math.min(1, Math.abs(off) * member.spread))
  const lean = isle.lean + (rng() * 2 - 1) * LEAN_OWN
  return { at, size, lean, tone: rng() < SECOND_CHANCE ? isle.second : isle.tone }
}

/**
 * How deep a world Y lies: 0 at the hall's floor and above, 1 at the
 * depths' floor and below.
 * @param {number} y - World Y
 * @returns {number}
 */
export function depthAt(y) {
  return Math.max(0, Math.min(1, (y - HALL_Y) / (DEEP_Y - HALL_Y)))
}
function islandOf(rng, at, half, depth, surface, kind) {
  const size = (SIZE + rng() * SIZE_RANGE) * surface.scale
  const lean = (rng() * 2 - 1) * surface.lean
  return { at, half, depth, size, lean, tone: Tone.pick(rng), second: Tone.pick(rng), members: kind.members }
}
function pickKind(rng, kinds, depth) {
  const weightOf = kind => kind.weight[0] + (kind.weight[1] - kind.weight[0]) * depth
  let roll = rng() * kinds.reduce((sum, kind) => sum + weightOf(kind), 0)
  return kinds.find(kind => (roll -= weightOf(kind)) < 0) ?? kinds[kinds.length - 1]
}
