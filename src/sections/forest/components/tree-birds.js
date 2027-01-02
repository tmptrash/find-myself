import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as BirdBody from '../utils/forest-bird-body.js'
import * as BirdStill from '../utils/forest-bird-still.js'
import * as TreeBird from '../utils/forest-tree-bird.js'
import * as BirdApple from '../utils/forest-bird-apple.js'
import * as BirdHunt from '../utils/forest-bird-hunt.js'
import * as BirdBlur from '../utils/forest-bird-blur.js'
import { forestDepthBlurRadiusPx } from '../utils/forest-focus-depth.js'
import * as BirdSong from '../../../utils/bird-song.js'
//
// The little green birds of the forest (drawn by forest-tree-bird.js): they sit on the branches, look about, hop round,
// shake a wing, and fly off to a free place on another tree — the big ones, the bomb trees, the rock over the cave, and
// the trees of the forest behind the level, each row of those with birds of its own. Now and then one flies over from a row to
// the next: as it goes it gets smaller and paler, nearer to the colour of that row's trees, or bigger and brighter. An animal or the hero coming close scares it away,
// a bomb's burst all of them (startle). They sing (bird-song.js): the farther back the row, the quieter and duller. Nobody sits by a hanging bomb.
// Now and then one goes over to a swarm of flies and snaps a couple of them up in the air (forest-bird-hunt.js), or to a ripe apple on the tree and pecks it (forest-bird-apple.js).
//
// A row (0: the level itself, then the near, the middle and the far one of the backdrop's) moves at its own pace behind the
// camera: a bird's place is told in its row, and `shift` says how far that row is now off the world. ROWS: how big and how
// pale birds are there, and how many, how loud (of the nearest's) and how dull their song is,
// how far out of focus they are: as that row's trees (forest-bird-blur.js). A row given with a `look` of its own has that instead of these.
//
const ROWS = [
  { size: 0.697, pale: 0, birds: 6, loud: 1, dull: 0, blur: 0 },
  { size: 0.567, pale: 0.8, birds: 5, loud: 0.45, dull: 0.55, blur: forestDepthBlurRadiusPx('nearground') },
  { size: 0.43, pale: 0.87, birds: 4, loud: 0.2, dull: 0.85, blur: forestDepthBlurRadiusPx('midground') },
  { size: 0.333, pale: 0.86, birds: 5, loud: 0.1, dull: 1, blur: forestDepthBlurRadiusPx('background') }
]
const OTHER_ROW = 0.22
const SIZE_STRAY = 0.08
const SHADE_STEP = 3
const STATE = { SIT: 'sit', READY: 'ready', FLY: 'fly', HUNT: 'hunt' }
const TAU = Math.PI * 2
const HALF = 0.5
//
// How long it sits (s); how near anything alive may come, how far from it the next place is, how far off
// it is watched (px).
//
const SIT = { least: 45, range: 80 }
const SCARE = { x: 230, y: 200 }
const SAFE = 290
const WATCH = 380
const NO_PLACE_WAIT = 2
//
// A stalk-eye (a place with `shake`) is somewhere to sit down on too, EYE.odds times as likely as any other place; but it is let sit
// for EYE.least..+range s only: then the eye jerks, and EYE.shaken s later the bird, its wings thrown out, is off as from a fright.
// One asleep (isAsleep) lets it sit, and is asked for a bird EYE.calls s after it fell asleep, from no farther than EYE.reach px; awake again, it gives the bird EYE.wakes s yet.
//
const EYE = { odds: 1.6, least: 0.5, range: 0.7, shaken: 0.07, open: 0.8, hz: 8, calls: 3, reach: 900, wakes: 1.1 }
//
// A burst is heard all over the forest; the bird starts up as the noise gets to it (BURST.pace px/s), give or take BURST.stray s.
// It goes to a place on its own side of the burst, farther from it by BURST.farther px at least if there is one (placeAway), and the blast throws it that way: by up to BURST.blow px/s,
// BURST.up of it upwards at least, the less the farther off it was (nothing from BURST.reach px on). One of the level's own on the wing so near turns off its way for it; one coming over to the level from a row behind flies on, and is off again away from the burst as soon as it has landed.
//
const BURST = { pace: 3200, stray: 0.16, farther: 120, nearer: 0.6, blow: 420, up: 0.45, reach: 900 }
const REFUGE_SIT = { least: 4, range: 8 }
const FRIGHT_WAIT = 0.3
//
// A perch of its own (newPerch: the hero's head) no bird flies to unless it is asked (invite); it sits there PERCH_SIT s, and
// does not mind whose perch it is (`friend`). One on the wing turns off its way there over VEER s, if it has not gone more
// than VEER_TILL of it, and its new way is no more than VEER_LONG times as long. Startled on its way there it does likewise; nearer, it breaks off.
//
const PERCH_SIT = { least: 11, range: 12 }
const VEER = 0.7
const VEER_TILL = 0.5
const VEER_LONG = 1.5
//
// Hunting flies: one of the level's own goes every HUNTS.least..+range s (the first HUNTS.first s on), no more than HUNTS.together at once, over no more
// than HUNTS.reach px. The slower it is there the less it leans on its way (HUNTS.rear rad, beating on the spot), and it goes off from there with the speed it has.
// On the wing it is bolder than on a branch: it goes to flies with nobody within HUNTS.calm px of them, and minds who is within HUNTS.scare px of it.
// Chasing a fly it turns round HUNTS.turn times as quick as else, its body goes along with its speed at HUNTS.bend a second, and it pecks with its head HUNTS.peck rad down.
//
const HUNTS = { calm: 170, scare: 115, least: 7, range: 11, first: 4, together: 2, reach: 1300, rear: 0.02, turn: 2.4, bend: 20, peck: 0.85 }
//
// To an apple one goes every PECKS.least..+range s (the first PECKS.first s on), as long as there is a ripe one in sight.
//
const PECKS = { least: 14, range: 16, first: 9 }
//
// A flight: PACE px/s and OVER s for its start and its landing, speeding up over the first UP of its time and slowing
// down over the last DOWN: small and light, it is off at once and brakes late. It goes in a bow ARC.share of the way high, no higher than ARC.most. It would rather go
// NEAR px than farther.
//
const PACE = 410
const OVER = 0.36
const UP = 0.1
const DOWN = 0.2
const ARC = { least: 16, share: 0.12, most: 95 }
const NEAR = 700
//
// Whoever it is afraid of (the hero in a jump) is given a wide berth on the wing: from SHY.reach px off it swerves across its way, by up to SHY.aside px, to
// the side it passes them on already — over them if that is not clear (by less than SHY.clear px) —, beats its wings and flies up to SHY.haste faster, and is back on its way
// by and by (a spring, SHY.pull and SHY.damp). Over the last SHY.lands of its time it comes back to its place all the same.
//
const SHY = { reach: 190, aside: 130, clear: 24, haste: 0.5, pull: 42, damp: 12, lands: 0.22 }
//
// The wings: HZ beats a second by BEAT rad about HELD. It flies as sparrows do, by bounds: a burst of beats for FLAP s throws it up, then, on the way, its wings
// all but closed (BOUND.open) it shoots on and drops for BOUND.least..+range s. So its way goes in waves of up to some BOUND.high px: a spring (BOUND.pull, BOUND.damp)
// drawn up and down by turns. A beat lifts the bird by BOB px.
//
const HZ = 14
const BEAT = 0.5
const HELD = 0.12
const FLAP = { least: 0.26, range: 0.26 }
const BOUND = { least: 0.16, range: 0.14, open: 0.16, high: 50, pull: 62, damp: 5 }
const BOB = 1.4
//
// How it lies in the air (rad, beak down: by LEAN it lies level, its beak first), how much of its way's slope it takes, how it rears up to land.
//
const LEAN = 0.2
const SLOPE = 0.7
const REAR = -0.3
const LEGS_IN = 0.1
const LEGS_OUT = 0.8
//
// Before it leaves it turns that way with a hop (TURN s, HOP px high) and ducks (DUCK px, DUCK_SEC s). Frightened it is off
// at once, turning on the wing, and flies START.haste times as fast.
//
const TURN = 0.24
const HOP = 3.5
const DUCK = 2.6
const DUCK_SEC = 0.1
const START = { duck: 0, haste: 1.45 }
//
// Sitting: every so often (least..+range s) another look, a blink, a turn, a flick of the tail, a shake of the wings, its feathers
// ruffled for a while.
//
const LOOK = { least: 0.5, range: 2.2, yaw: 1.05, back: 0.2, nod: 0.26 }
//
// On the hero's head (a perch of its own) it bends down to look at him, its head tilted now to one side, now to the other, `turn` rad at the most.
//
const AT_HOST = { nod: 0.8, stray: 0.1, turn: 0.3, pitch: 0.3, gazeX: 0.45, gazeY: 0.9 }
const BLINK = { least: 1.6, range: 3.6, lasts: 0.14 }
const ROUND = { least: 5, range: 9 }
const FLICK = { least: 1.8, range: 4, lasts: 0.12, by: -0.32 }
const SHAKE = { least: 7, range: 12, lasts: 0.5, open: 0.34, hz: 7 }
const RUFFLE = { least: 11, range: 16, lasts: 1.8 }
const BREATH = { hz: 0.55, by: 0.12 }
const CREST = { up: -0.3, back: 0.5 }
//
// Singing: a song every SING.least..+range s of its sitting, while nothing is near to watch, no more than SING.together birds at
// once; a bird taking off calls out at SING.call odds. Every bird has a voice of its own (BirdSong.voiceOf). For the song it draws itself up
// (its head thrown back by SING.nod, its body by SING.pitch), a little to the viewer (SING.yaw), its throat swelling (SING.puff) and
// its tail and wings trembling with every note.
//
const SING = { least: 5, range: 15, together: 2, call: 0.35, nod: -0.34, pitch: -0.16, yaw: 0.28, puff: 0.35, swell: 0.55, tail: -0.16, open: 0.1 }
//
// How fast each part of it follows (a second).
//
const RATE = { head: 13, body: 13, wing: 22, legs: 15, tail: 18, crest: 8, beat: 20, beak: 45 }
//
// One of the level's own sheds a feather at SHED.odds on a flight, one in a fright SHED.fright of them, each somewhere
// between SHED.from and SHED.to of its time.
//
const SHED = { odds: 0.35, fright: 2, from: 0.06, to: 0.6 }
//
// Between rows it changes over to be drawn with the other one where no crown of the nearer row is within CLEAR px of it,
// from CHANGE.from of its way on, at the latest at CHANGE.to.
//
const CLEAR = 24
const CHANGE = { from: 0.2, to: 0.86 }
const VIEW_PAD = 60
//
// A bird drawn sharp is put together anew only once something of its pose is so far off (radians and shares, `lift` in px):
// less than a tenth of a px on the screen. Between, its mesh goes along with its feet.
//
const STIRS = { yaw: 0.008, pitch: 0.004, headYaw: 0.01, nod: 0.008, open: 0.004, beat: 0.004, follow: 0.01, tuck: 0.01, tail: 0.006, crest: 0.01, gape: 0.02, shut: 0.02, puff: 0.03, lift: 0.05, pale: 0.004, size: 0.002 }
const GAZE_STIRS = 0.02
//
// How far leaves reach round the perches of a tree.
//
const CROWN_PAD = 90
const spot = { x: 0, y: 0 }

/**
 * Sets the birds on their trees.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {Array<{trees: Array<Array<{x: number, y: number, isShown: Function, turn: Object}>>, crowns: Array<Object>, shift: () => number, look: Object|undefined}>} cfg.rows - By row: the places to sit, tree by tree (one that moves on its own has at(out); a stalk-eye has shake()); the boxes {x1, y1, x2, y2} of what hides a bird behind that row; how far the row is off the world now; `look`: what of ROWS is otherwise there, `haze`, the colour it pales into, `isApart`: at first each on a tree of its own, `sit`: how long it sits, `dip`: how deep it swings down on its way (px; none: up). A place with `odds` is so many times as likely as another, one with a `dip` has its own for the way to it and from it, one with `isLow` lies on the ground: nobody starts there, one with `isRefuge` is out of sight: only who flees a burst goes there, for a while
 * @param {Array<string>} [cfg.greens] - What they are seen through, each a mix of two next to each other (the forest's own by default)
 * @param {boolean} [cfg.isSharp=false] - No row is out of focus
 * @param {number} [cfg.share=1] - How much of the level is there: so many of its birds (at least one a row)
 * @param {(song: Object, x: number, y: number, loud: number, dull: number) => ({hush: () => void, move: (x: number) => void}|null)} [cfg.onSing] - Without it none ever sings. One sings (BirdSong.create's song) at a world point, so loud and dull for its row; gives what breaks the song off and what tells where the bird is now; gives back what breaks the song off
 * @param {Object|null} [cfg.flies=null] - The flies they hunt (midges controller)
 * @param {{ripe: () => Array<Object>, onPeck: (apple: Object, x: number, y: number, side: number) => void}|null} [cfg.apples=null] - The apples they peck: the ripe ones on the tree now; told of every peck
 * @param {(x: number, y: number, loud: number) => void} [cfg.onFlap] - One beats its wings at a world point, so loud for its row
 * @param {(x: number, y: number, vx: number, vy: number, tint: Object) => void} [cfg.onShed] - A feather comes off one on the wing at a world point, the bird going so fast (px/s), seen through that colour
 * @returns {Object|null} Birds inst, null if their picture is not there
 */
export function create({ k, rows, greens: shades = CFG.visual.colors.palette.forestBird.greens, share = 1, isSharp = false, flies = null, apples = null, onSing, onFlap, onShed }) {
  const body = TreeBird.create(k)
  if (!body) return null
  const greens = shades.map(green => getRGB(k, green))
  const first = Math.floor(Math.random() * greens.length)
  const voices = Math.random()
  const hazes = CFG.visual.colors.palette.forestBird.hazes.map((haze, i) => getRGB(k, rows[i]?.look?.haze ?? haze))
  const inst = { k, flies, apples, huntIn: HUNTS.first, peckIn: PECKS.first, onSing, onFlap, onShed, hazes, rows: rows.map((row, i) => newRow(row, i)), body, blur: isSharp ? null : BirdBlur.create(k), birds: [], shift: k.vec2(0, 0), far: [], farPoses: [], view: null, hidden: false }
  inst.rows.forEach((row, i) => {
    const count = Math.max(1, Math.round(row.look.birds * share))
    for (let n = 0; n < count; n++) {
      const free = row.places.filter(place => !place.bird && !place.shake && !place.isLow && !place.isRefuge && isShown(place))
      const alone = row.look.isApart ? free.filter(({ tree }) => !row.places.some(place => place.bird && place.tree === tree)) : free
      const place = pick(alone.length ? alone : free)
      place && inst.birds.push(newBird(row, place, shadeOf(greens, first + inst.birds.length * SHADE_STEP), hazes[i], BirdSong.voiceOf(inst.birds.length, voices)))
    }
  })
  inst.birds.forEach((bird, i) => (bird.pose.square = i))
  return inst
}

/**
 * Lives them on.
 * @param {Object|null} inst - Birds inst
 * @param {number} dt - Frame delta
 * @param {Array<{x: number, y: number}>} dangers - World points of all they are afraid of
 */
export function onUpdate(inst, dt, dangers) {
  if (!inst || inst.hidden) return
  inst.rows.forEach(row => (row.off = row.shift()))
  inst.birds.forEach(bird => {
    bird.state === STATE.SIT && sit(inst, bird, dt, dangers)
    bird.state === STATE.READY && getReady(inst, bird, dt)
    bird.state === STATE.FLY && fly(inst, bird, dt, dangers)
    bird.state === STATE.HUNT && hunt(inst, bird, dt, dangers)
    singOn(bird, dt)
    settlePose(inst, bird, dt)
  })
  callToSleepers(inst, dt, dangers)
  sendHunting(inst, dt, dangers)
  sendPecking(inst, dt, dangers)
  takeFar(inst)
}

/**
 * The level's own birds that sit now (none in flight, none of the rows behind).
 * @param {Object|null} inst - Birds inst
 * @param {(x: number, y: number) => void} tell - Told where each one is
 */
export function tellSitting(inst, tell) {
  if (!inst || inst.hidden) return
  inst.birds.forEach(bird => bird.layer === 0 && bird.state === STATE.SIT && tell(bird.x, bird.y))
}

/**
 * A perch that moves, for invite().
 * @param {(out: {x: number, y: number}) => void} at - Writes where it is now
 * @returns {Object} Perch: `bird`, who sits there or is on its way; `friend`, which of the dangers it does not mind there
 */
export function newPerch(at) {
  return { x: 0, y: 0, at, row: 0, tree: -1, bird: null, isPerch: true, friend: null }
}

/**
 * Asks one of the level's own birds over to a perch: one that flies by, or the nearest that sits about doing nothing.
 * @param {Object|null} inst - Birds inst
 * @param {Object} perch - A free perch (newPerch)
 * @param {number} flying - From how far one on the wing comes (px)
 * @param {number} sitting - From how far one that sits comes (0: none)
 * @param {Array<{x: number, y: number}>} dangers - What they are afraid of
 * @returns {boolean} Whether one comes
 */
export function invite(inst, perch, flying, sitting, dangers) {
  if (!inst || inst.hidden) return false
  seatOf(perch, spot)
  const { x, y } = spot
  if (!isCalm(x, y, dangers, perch.friend)) return false
  let best = null
  let least = Infinity
  inst.birds.forEach(bird => {
    const far = Math.hypot(bird.pose.x - x, bird.pose.y - y)
    const mayCome = bird.state === STATE.FLY ? far < flying && canVeer(bird, x, y) : far < sitting && isIdle(bird)
    if (!mayCome || far >= least) return
    best = bird
    least = far
  })
  if (!best) return false
  if (best.state === STATE.FLY) veer(best, perch)
  else {
    best.goal = perch
    perch.bird = best
    makeReady(best, false)
  }
  return true
}

/**
 * Whether a bird sits on a perch now.
 * @param {Object} perch - Perch (newPerch)
 * @returns {boolean}
 */
export function sitsOn({ bird }) {
  return Boolean(bird) && bird.place.isPerch === true && bird.state !== STATE.FLY
}

/**
 * Frightens away who sits on a perch or is on its way there.
 * @param {Object} inst - Birds inst
 * @param {Object} perch - Perch (newPerch)
 * @param {Array<{x: number, y: number}>} dangers - What they are afraid of
 */
export function startleOff(inst, perch, dangers) {
  const { bird } = perch
  if (bird.place.isPerch && bird.state !== STATE.FLY) {
    bird.left = 0
    bird.isFrightened = true
    return
  }
  if (bird.state === STATE.READY) return stayYet(bird)
  const goal = nextPlace(inst, bird, dangers, perch.row) ?? farthestPlace(inst, bird, dangers)
  if (!goal) return
  bird.haste = START.haste
  if (canVeer(bird, goal.x, goal.y)) return veer(bird, goal)
  bird.goal.bird = null
  bird.goal = goal
  goal.bird = bird
  flyFrom(inst, bird, bird.x, bird.y)
}

/**
 * The level's own birds, sitting or in flight, for whoever looks at them (none of the rows behind).
 * @param {Object|null} inst - Birds inst
 * @param {(bird: Object, x: number, y: number) => void} tell - Told which one is where
 */
export function tellSeen(inst, tell) {
  if (!inst || inst.hidden) return
  inst.birds.forEach(bird => bird.layer === 0 && tell(bird, bird.pose.x, bird.pose.y))
}

/**
 * How pale a row's birds are from now on.
 * @param {Object|null} inst - Birds inst
 * @param {number} row - Row
 * @param {number} pale - 0 as painted … 1 all of the row's haze
 */
export function setPale(inst, row, pale) {
  if (!inst) return
  inst.rows[row].look.pale = pale
  inst.birds.forEach(({ layer, pose }) => layer === row && (pose.pale = pale))
}

/**
 * Something burst: all that sit fly up, those at the flies make off, those on the wing near it turn off; all of them away from it.
 * @param {Object|null} inst - Birds inst
 * @param {number} x - World X of it
 * @param {number} y - World Y of it
 */
export function startle(inst, x, y) {
  inst?.birds.forEach(bird => {
    const far = Math.hypot(bird.pose.x - x, bird.pose.y - y)
    if (bird.state === STATE.FLY && (far > BURST.reach || bird.place.row)) return
    bird.blast = { x, y }
    if (bird.state === STATE.FLY) return
    if (bird.state === STATE.HUNT) {
      bird.isFrightened = true
      return
    }
    bird.state === STATE.READY && stayYet(bird)
    bird.left = Math.min(bird.left, far / BURST.pace + Math.random() * BURST.stray)
    bird.isFrightened = true
  })
}

/**
 * Draws a row's birds.
 * @param {Object|null} inst - Birds inst
 * @param {number} row - 0: over the level's trees; else over that row of the backdrop
 * @param {{x1: number, x2: number}} view - The world X span that shows
 */
export function onDraw(inst, row, view) {
  if (!inst || inst.hidden) return
  const { body, blur, far, farPoses } = inst
  inst.view = view
  inst.rows.forEach(line => (line.off = line.shift()))
  inst.birds.forEach(bird => placeAcross(inst, bird))
  if (row && blur) return BirdBlur.onDraw(blur, farPoses, i => far[i].layer === row)
  inst.birds.forEach(bird => bird.layer === row && isInView(bird.pose, view) && drawSharp(inst, bird))
}
/**
 * The boxes of the crowns round the perches of some trees (what hides a bird behind them).
 * @param {Array<Array<{x: number, y: number}>>} trees - The perches, tree by tree
 * @returns {Array<{x1: number, y1: number, x2: number, y2: number}>}
 */
export function crownsOver(trees) {
  return trees.filter(tree => tree.length).map(crownOver)
}
function crownOver(perches) {
  const xs = perches.map(({ x }) => x)
  const ys = perches.map(({ y }) => y)
  return { x1: Math.min(...xs) - CROWN_PAD, y1: Math.min(...ys) - CROWN_PAD, x2: Math.max(...xs) + CROWN_PAD, y2: Math.max(...ys) + CROWN_PAD }
}
//
// A bird out of its own mesh, laid anew if it has stirred, else moved to where its feet are now.
//
function drawSharp({ k, body, shift }, { pose, own }) {
  own.skin ??= BirdBody.createOwn(body)
  const { skin, still } = own
  body.mesh = skin.mesh
  if (BirdStill.hasStirred(still, pose)) {
    BirdBody.clear(body)
    TreeBird.lay(body, pose)
    skin.look.kept.isNew = true
    own.x = pose.x
    own.y = pose.y
  }
  k.pushTransform()
  k.pushTranslate(shift.set(pose.x - own.x, pose.y - own.y))
  BirdBody.onDraw(body, skin.look)
  k.popTransform()
}
//
// Those of the backdrop's rows that show, drawn sharp ahead of the frame, to be laid blurred in it.
//
function takeFar(inst) {
  if (!inst.blur) return
  const { far, farPoses } = inst
  far.length = 0
  farPoses.length = 0
  inst.birds.forEach(bird => {
    if (!bird.layer || bird.pose.square >= BirdBlur.SQUARES || (inst.view && !isInView(bird.pose, inst.view))) return
    far.push(bird)
    farPoses.push(bird.pose)
  })
  BirdBlur.take(inst.blur, farPoses)
}
function isInView({ x }, view) {
  return x > view.x1 - VIEW_PAD && x < view.x2 + VIEW_PAD
}
function newRow({ trees, crowns, shift, look }, index) {
  return { index, look: { sit: SIT, ...ROWS[index], ...look }, crowns, shift, off: shift(), places: trees.flatMap((tree, i) => tree.map(place => ({ ...place, tree: i, row: index, bird: null }))) }
}
function newBird({ index: row, look }, place, tint, haze, voice) {
  const isLeft = Math.random() < 0.5
  const yaw = isLeft ? Math.PI : 0
  const bird = {
    state: STATE.SIT, layer: row, place, goal: null, haste: 1, isFrightened: false, isShaken: false, blast: null, voice, song: null, songT: 0, heard: null, songIn: Math.random() * (SING.least + SING.range), x: place.x, y: place.y, left: Math.random() * (look.sit.least + look.sit.range), t: 0, lasts: 1, arc: 0, from: { x: 0, y: 0, row: 0 }, veerFrom: { x: 0, y: 0 }, veerT: 1, push: { x: 0, y: 0 }, shy: { x: 0, y: 0, vx: 0, vy: 0, side: 0 }, hunt: null, sheds: [],
    fromRow: row, gone: 1, way: isLeft ? -1 : 1, turnT: 1, yawFrom: yaw, phase: Math.random() * TAU, isFlapping: true, flapLeft: 0, power: 0, size: 1 + (Math.random() - 0.5) * 2 * SIZE_STRAY,
    aim: { gape: 0, headYaw: 0, nod: 0, open: 0, beat: 0, tuck: 0, tail: 0, crest: 0, pitch: 0, lift: 0, puff: 0, shut: 0 },
    clocks: { look: Math.random(), blink: laterOf(BLINK), round: laterOf(ROUND), flick: laterOf(FLICK), shake: laterOf(SHAKE), ruffle: laterOf(RUFFLE) }, age: Math.random() * TAU, hop: 0, bob: 0, bound: { at: 0, v: 0 }, slope: 0, own: { skin: null, still: BirdStill.create(STIRS, GAZE_STIRS), x: 0, y: 0 },
    pose: { x: place.x, y: place.y, size: look.size, yaw, pitch: 0, lift: 0, headYaw: 0, nod: 0, gaze: { x: 0, y: 0 }, shut: 0, puff: 0, tint, haze: haze.clone(), pale: look.pale, blur: look.blur, square: 0, gape: 0, open: 0, beat: 0, follow: 0, tuck: 0, tail: 0, crest: 0 }
  }
  place.bird = bird
  return bird
}
//
// A bird's own green: between two of the row of them, a random share of the way.
//
function shadeOf(greens, n) {
  const one = greens[n % greens.length].clone()
  mixColor(one, one, greens[(n + 1) % greens.length], Math.random())
  return one
}
function laterOf({ least, range }) {
  return least + Math.random() * range
}
function pick(list) {
  return list[Math.floor(Math.random() * list.length)] ?? null
}
//
// Sitting: all its small business, till it is time to go or something comes.
//
function sit(inst, bird, dt, dangers) {
  const { aim, clocks, place } = bird
  const near = nearestTo(bird, dangers, place.friend)
  const isWatching = Boolean(near) && Math.hypot(near.x - bird.pose.x, near.y - bird.pose.y) < WATCH
  const isScared = Boolean(near) && Math.abs(near.x - bird.pose.x) < SCARE.x && Math.abs(near.y - bird.pose.y) < SCARE.y
  bird.left -= dt
  bird.age += dt
  Object.keys(clocks).forEach(key => (clocks[key] -= dt))
  aim.pitch = 0
  aim.tuck = 0
  aim.lift = 0
  place.isPerch && !isWatching ? lookDown(bird) : look(bird, isWatching)
  aim.shut = clocks.blink < BLINK.lasts ? 1 : 0
  clocks.blink < 0 && (clocks.blink = laterOf(BLINK))
  aim.tail = clocks.flick < FLICK.lasts ? FLICK.by : 0
  clocks.flick < 0 && (clocks.flick = laterOf(FLICK))
  const isShaking = clocks.shake < SHAKE.lasts
  aim.open = isShaking ? SHAKE.open : 0
  aim.beat = isShaking ? Math.sin(clocks.shake * SHAKE.hz * TAU) * SHAKE.open : 0
  clocks.shake < 0 && (clocks.shake = laterOf(SHAKE))
  aim.puff = (clocks.ruffle < RUFFLE.lasts && !isWatching ? 1 : 0) + BREATH.by * (1 + Math.sin(bird.age * BREATH.hz * TAU))
  clocks.ruffle < 0 && (clocks.ruffle = laterOf(RUFFLE))
  if (clocks.round < 0 && bird.turnT >= 1) {
    clocks.round = laterOf(ROUND)
    turnTo(bird, -bird.way)
  }
  sing(inst, bird, dt, isWatching)
  place.shake && holdOn(bird, dt)
  if (!isScared && isShown(place) && (bird.left > 0 || (bird.song && !bird.isFrightened))) return
  bird.goal = nextPlace(inst, bird, dangers) ?? (isScared || bird.isShaken || place.isPerch ? farthestPlace(inst, bird, dangers) : null)
  if (!bird.goal && bird.blast) return calmDown(inst, bird)
  if (!bird.goal) {
    bird.left = bird.isFrightened ? FRIGHT_WAIT : NO_PLACE_WAIT
    return
  }
  bird.goal.bird = bird
  const isStarted = isScared || bird.isFrightened
  isStarted ? hush(bird) : inst.onSing && Math.random() < SING.call && startSong(inst, bird, true)
  makeReady(bird, isStarted)
}
//
// A burst too far off to fly from with nowhere to go: it sits on.
//
function calmDown({ rows }, bird) {
  bird.blast = null
  bird.isFrightened = false
  bird.left = laterOf(rows[bird.layer].look.sit)
}
//
// About to leave for its goal, in a fright or not.
//
function makeReady(bird, isStarted) {
  bird.isFrightened = false
  bird.state = STATE.READY
  bird.left = isStarted ? START.duck : DUCK_SEC
  bird.haste = isStarted ? START.haste : 1
}
//
// Its song, now and then, and how it holds itself for it.
//
function sing(inst, bird, dt, isWatching) {
  if (!inst.onSing) return
  const { aim, song, pose, place } = bird
  bird.songIn -= dt
  if (!song) {
    if (bird.songIn > 0) return
    bird.songIn = laterOf(SING)
    isWatching || place.shake || inst.birds.filter(other => other.song).length >= SING.together || startSong(inst, bird, false)
    return
  }
  if (isWatching) return hush(bird)
  aim.nod = SING.nod
  aim.headYaw = SING.yaw
  aim.pitch = SING.pitch
  aim.crest = CREST.up
  aim.puff += SING.puff + SING.swell * pose.gape
  aim.tail = SING.tail * pose.gape
  aim.open = SING.open * pose.gape
}
function startSong(inst, bird, isCall) {
  const { loud, dull } = inst.rows[bird.layer].look
  bird.song = BirdSong.create(bird.voice, isCall)
  bird.songT = 0
  bird.heard = inst.onSing(bird.song, bird.pose.x, bird.pose.y, loud, dull) ?? null
}
//
// The beak goes by the song's notes, sitting and on the wing; the song is heard from where the bird is.
//
function singOn(bird, dt) {
  const { song, aim, pose } = bird
  bird.songT += dt
  if (song && bird.songT > song.lasts) bird.song = null
  bird.song && bird.heard?.move(pose.x)
  aim.gape = bird.song ? BirdSong.openAt(bird.song, bird.songT) : bird.hunt?.gape ?? 0
  pose.gape += (aim.gape - pose.gape) * follow(RATE.beak, dt)
}
function hush(bird) {
  bird.song && bird.heard?.hush()
  bird.song = null
  bird.heard = null
}
//
// Now and then a bird goes over to a stalk-eye fast asleep.
//
function callToSleepers(inst, dt, dangers) {
  inst.rows[0].places.forEach(place => {
    if (!place.isAsleep) return
    place.calls = place.isAsleep() && !place.bird ? (place.calls ?? EYE.calls) - dt : EYE.calls
    if (place.calls > 0) return
    place.calls = EYE.calls
    isShown(place) && invite(inst, place, EYE.reach, EYE.reach, dangers)
  })
}
//
// On a stalk-eye: it jerks, and the bird is off.
//
function holdOn(bird, dt) {
  const { place, aim } = bird
  place.onSat?.()
  if (place.isAsleep?.() && !bird.isShaken) bird.left = Math.max(bird.left, EYE.shaken + EYE.wakes)
  if (bird.left > EYE.shaken) return
  bird.isShaken || place.shake()
  bird.isShaken = true
  bird.isFrightened = true
  bird.phase += dt * EYE.hz * TAU
  aim.open = EYE.open
  aim.beat = HELD + Math.sin(bird.phase) * BEAT * EYE.open
}
function look({ aim, clocks, pose }, isWatching) {
  aim.crest = isWatching ? CREST.up : 0
  if (clocks.look > 0) return
  clocks.look = laterOf(LOOK) * (isWatching ? 0.4 : 1)
  aim.headYaw = Math.random() * (LOOK.yaw + LOOK.back) - LOOK.back
  aim.nod = (Math.random() - 0.5) * 2 * LOOK.nod
  pose.gaze.x = (Math.random() - 0.3) * 0.9
  pose.gaze.y = (Math.random() - 0.5) * 0.9
}
//
// At whom it sits on.
//
function lookDown({ aim, clocks, pose }) {
  aim.crest = 0
  aim.pitch = AT_HOST.pitch
  pose.gaze.x = AT_HOST.gazeX
  pose.gaze.y = AT_HOST.gazeY
  if (clocks.look > 0) return
  clocks.look = laterOf(LOOK)
  aim.headYaw = (Math.random() - HALF) * 2 * AT_HOST.turn
  aim.nod = AT_HOST.nod + (Math.random() - HALF) * 2 * AT_HOST.stray
}
function nearestTo(bird, dangers, friend = null) {
  let best = null
  let least = Infinity
  dangers.forEach(danger => {
    if (danger === friend) return
    const far = Math.hypot(danger.x - bird.pose.x, danger.y - bird.pose.y)
    if (far >= least) return
    least = far
    best = danger
  })
  return best
}
function isShown({ isShown: shown }) {
  return !shown || shown()
}
//
// Gives up the place it was about to leave for.
//
function stayYet(bird) {
  bird.state = STATE.SIT
  bird.goal.bird = null
  bird.goal = null
}
//
// Where to go: a free place on another tree of its row, or of the row next to it (`over`: of that one only); the nearer the likelier. From a burst: away from it.
//
function nextPlace(inst, bird, dangers, over = null) {
  if (bird.blast) return placeAway(inst, bird, dangers, over)
  const { layer } = bird
  const row = inst.rows[over ?? rowNear(layer)]
  return pickNear(inst, bird, freeOf(inst, bird, dangers, row?.places.length ? row : inst.rows[layer]))
}
//
// Away from a burst, in its row or one next to it: farther off on its own side, else no nearer than BURST.nearer of the way it is off now, else out of sight
// (a refuge); only one that sits close to the burst goes anywhere else if there is none of these.
//
function placeAway(inst, bird, dangers, over) {
  const { layer, blast, pose } = bird
  const rows = over === null ? [layer, layer - 1, layer + 1] : [over]
  const free = rows.flatMap(at => (inst.rows[at] ? freeOf(inst, bird, dangers, inst.rows[at]) : []))
  const side = pose.x < blast.x ? -1 : 1
  const off = (pose.x - blast.x) * side
  const goalOff = goal => (goal.x + inst.rows[goal.row].off - blast.x) * side
  const farther = free.filter(goal => goalOff(goal) > off + BURST.farther)
  const beside = farther.length ? farther : free.filter(goal => goalOff(goal) > off * BURST.nearer)
  const away = beside.length ? beside : rows.flatMap(at => inst.rows[at]?.places.filter(goal => goal.isRefuge && !goal.bird && goalOff(goal) > off) ?? [])
  return pickNear(inst, bird, away.length || off > BURST.reach ? away : free)
}
function freeOf(inst, { place }, dangers, { places, off }) {
  return places.filter(goal => !goal.bird && !goal.isRefuge && (goal.row !== place.row || goal.tree !== place.tree) && !(place.shake && goal.shake) && isShown(goal) && isCalm(goal.x + off, goal.y, dangers))
}
function pickNear({ rows }, { place, layer }, free) {
  const at = place.x + rows[layer].off
  const weights = free.map(goal => (goal.odds ?? (goal.shake ? EYE.odds : 1)) / (1 + ((goal.x + rows[goal.row].off - at) / NEAR) ** 2))
  let left = Math.random() * weights.reduce((sum, weight) => sum + weight, 0)
  return free.find((_, i) => (left -= weights[i]) < 0) ?? null
}
function rowNear(layer) {
  return Math.random() < OTHER_ROW ? layer + (Math.random() < 0.5 ? -1 : 1) : layer
}
function isCalm(x, y, dangers, friend = null) {
  return quietAt(x, y, dangers, friend) > SAFE
}
function quietAt(x, y, dangers, friend = null) {
  return dangers.reduce((least, danger) => (danger === friend ? least : Math.min(least, Math.hypot(danger.x - x, danger.y - y))), Infinity)
}
//
// No calm place left for a frightened one: the free place of its row farthest from all it is afraid of, if that is any better
// than where it sits.
//
function farthestPlace(inst, { place, layer, pose }, dangers) {
  const row = inst.rows[layer]
  let best = null
  let most = quietAt(pose.x, pose.y, dangers)
  row.places.forEach(goal => {
    if (goal.bird || goal === place || goal.shake || goal.isLow || goal.isRefuge || !isShown(goal)) return
    const quiet = quietAt(goal.x + row.off, goal.y, dangers)
    if (quiet <= most) return
    most = quiet
    best = goal
  })
  return best
}
//
// Turned to where it is going, ducked, off.
//
function getReady(inst, bird, dt) {
  const { goal, place, aim } = bird
  const way = goal.x + inst.rows[goal.row].off > place.x + inst.rows[place.row].off ? 1 : -1
  const isStarted = bird.haste > 1
  way !== bird.way && (isStarted || bird.turnT >= 1) && turnTo(bird, way)
  aim.headYaw = 0
  aim.nod = 0
  aim.open = 0
  aim.puff = 0
  aim.shut = 0
  if (!isStarted && (bird.turnT < 1 || way !== bird.way)) return
  aim.lift = -DUCK
  aim.pitch = LEAN / 2
  bird.left -= dt
  bird.left <= 0 && leave(inst, bird)
}
function leave(inst, bird) {
  if (bird.goal.begin) return takeOffHunting(bird)
  seatOf(bird.place, spot)
  flyFrom(inst, bird, spot.x, spot.y)
}
function flyFrom(inst, bird, x, y) {
  const { goal, place, from } = bird
  from.x = x
  from.y = y
  from.row = place.row
  seatOf(goal, spot)
  const far = Math.hypot(spot.x + inst.rows[goal.row].off - from.x - inst.rows[from.row].off, spot.y - from.y)
  bird.lasts = (far / PACE + OVER) / bird.haste
  const dip = goal.dip ?? place.dip ?? inst.rows[goal.row].look.dip
  bird.arc = dip && !goal.isLow && !place.isLow ? -dip : Math.min(ARC.most, ARC.least + far * ARC.share)
  bird.t = 0
  bird.phase = 0
  bird.isFlapping = true
  bird.flapLeft = laterOf(FLAP)
  bird.state = STATE.FLY
  bird.veerT = 1
  bird.push.x = 0
  bird.push.y = 0
  bird.shy.x = bird.shy.y = bird.shy.vx = bird.shy.vy = bird.shy.side = 0
  bird.blast && blow(bird)
  setSheds(inst, bird)
  place.bird = null
  goal.bird = bird
  bird.place = goal
}
//
// The blast throws it off its start, away from the burst and up.
//
function blow(bird) {
  const { blast, push, pose } = bird
  const dx = pose.x - blast.x
  const dy = pose.y - blast.y
  const far = Math.hypot(dx, dy) || 1
  const speed = BURST.blow * Math.max(0, 1 - far / BURST.reach)
  push.x = dx / far * speed
  push.y = Math.min(dy / far, -BURST.up) * speed
  bird.blast = null
}
//
// A burst near its way: off to another place from where it is in the air, the speed it has still in it.
//
function turnOff(inst, bird, dangers, vx, vy) {
  const goal = nextPlace(inst, bird, dangers, 0)
  if (!goal) {
    bird.blast = null
    return
  }
  const { phase } = bird
  bird.goal.bird = null
  bird.goal = goal
  bird.haste = START.haste
  flyFrom(inst, bird, bird.x, bird.y)
  bird.phase = phase
  bird.push.x += vx
  bird.push.y += vy
  const way = Math.sign(spot.x - bird.x)
  way && way !== bird.way && turnTo(bird, way)
}
//
// On its way from one row to another: it is not where it is seen in either.
//
function isBetweenRows({ layer, place, from }) {
  return Boolean(layer || place.row || from.row)
}
//
// Now and then one that sits about doing nothing, the nearest to a swarm, goes to hunt there.
//
function sendHunting(inst, dt, dangers) {
  const { flies, view } = inst
  if (!flies) return
  inst.huntIn -= dt
  if (inst.huntIn > 0) return
  inst.huntIn = laterOf(HUNTS)
  const prey = BirdHunt.pickPrey(flies, view, (x, y) => quietAt(x, y, dangers) > HUNTS.calm)
  prey && sendAfter(inst, prey, () => BirdHunt.create(prey))
}
//
// Now and then one goes to peck an apple.
//
function sendPecking(inst, dt, dangers) {
  const { apples, view } = inst
  if (!apples) return
  inst.peckIn -= dt
  if (inst.peckIn > 0) return
  inst.peckIn = laterOf(PECKS)
  const picked = BirdApple.pick(apples.ripe(), view, (x, y) => quietAt(x, y, dangers) > HUNTS.calm)
  picked && sendAfter(inst, picked.apple, () => BirdApple.create(picked))
}
//
// Sends the nearest idle one after something off the branches, if not too many are about it already; `begin` makes what it does there.
//
function sendAfter({ birds }, { x, y }, begin) {
  if (birds.filter(({ state, goal }) => state === STATE.HUNT || goal?.begin).length >= HUNTS.together) return
  const farOf = ({ pose }) => Math.hypot(pose.x - x, pose.y - y)
  const bird = birds.filter(one => isIdle(one) && farOf(one) < HUNTS.reach).sort((a, b) => farOf(a) - farOf(b))[0]
  if (!bird) return
  bird.goal = { x, y, row: 0, tree: -1, bird, begin }
  makeReady(bird, false)
}
//
// Off its branch, which is free for others now; while it hunts its place is the air where it is.
//
function takeOffHunting(bird) {
  const { goal, place, from } = bird
  bird.hunt = goal.begin()
  place.bird = null
  bird.place = goal
  bird.goal = null
  from.row = goal.row
  bird.t = 0
  bird.phase = 0
  bird.isFlapping = true
  bird.bound.at = bird.bound.v = 0
  bird.slope = 0
  bird.state = STATE.HUNT
}
//
// At the flies, or on its way to them, till it has had enough or something comes near.
//
function hunt(inst, bird, dt, dangers) {
  const { aim, pose, place } = bird
  const [Way, food] = bird.hunt.apple ? [BirdApple, inst.apples] : [BirdHunt, inst.flies]
  const goesOn = Way.onUpdate(bird.hunt, food, bird, dt)
  const { vx, vy } = bird.hunt
  place.x = bird.x
  place.y = bird.y
  bird.turnT >= 1 && Way.isToTurn(bird.hunt, bird.way) && turnTo(bird, -bird.way)
  beat(inst, bird, dt)
  bird.slope += (Math.atan2(vy, Math.abs(vx) + PACE * HALF) - bird.slope) * follow(HUNTS.bend, dt)
  const quick = Math.min(1, Math.abs(vx) / PACE)
  aim.pitch = HUNTS.rear + (LEAN - HUNTS.rear) * quick + bird.slope * SLOPE
  aim.lift = 0
  aim.tuck = 1
  aim.open = 1
  aim.crest = CREST.back * quick
  aim.tail = -bird.slope * SLOPE
  aim.nod = bird.hunt.peck * HUNTS.peck
  const isScared = bird.isFrightened || quietAt(pose.x, pose.y, dangers) < HUNTS.scare
  if (!goesOn || isScared) endHunt(inst, bird, dangers, isScared)
}
//
// Off to a tree from where it is in the air, at the speed it has; with no free place at all it stays up there yet.
//
function endHunt(inst, bird, dangers, isScared) {
  const { vx, vy } = bird.hunt
  const { phase } = bird
  bird.goal = nextPlace(inst, bird, dangers, 0) ?? farthestPlace(inst, bird, dangers)
  if (!bird.goal) return
  bird.haste = isScared ? START.haste : 1
  bird.isFrightened = false
  bird.hunt = null
  flyFrom(inst, bird, bird.x, bird.y)
  bird.phase = phase
  bird.push.x += vx
  bird.push.y += vy
  const way = Math.sign(spot.x - bird.x)
  way && way !== bird.way && turnTo(bird, way)
}
//
// Another goal on its way: it bears over from where the old one is, so its flight has no corner in it.
//
function canVeer({ state, place, from, t, layer }, x, y) {
  if (state !== STATE.FLY || layer || place.row || from.row || shareGone(t) > VEER_TILL) return false
  return Math.hypot(x - from.x, y - from.y) < Math.hypot(place.x - from.x, place.y - from.y) * VEER_LONG
}
function veer(bird, goal) {
  const { from, place } = bird
  seatOf(place, bird.veerFrom)
  place.bird = null
  goal.bird = bird
  bird.goal = goal
  bird.place = goal
  bird.veerT = 0
  seatOf(goal, spot)
  bird.lasts = (Math.hypot(spot.x - from.x, spot.y - from.y) / PACE + OVER) / bird.haste
}
function isIdle({ state, layer, song, place, isFrightened }) {
  return state === STATE.SIT && !layer && !song && !place.shake && !isFrightened
}
//
// On its way, a little of it every frame; what it lands on may rock.
//
function fly(inst, bird, dt, dangers) {
  const { goal, from, aim, push, shy } = bird
  const wasX = bird.x
  const wasY = bird.y + bird.bound.at
  const fear = swerve(bird, dt, dangers)
  bird.t = Math.min(1, bird.t + dt * (1 + fear * SHY.haste) / bird.lasts)
  const gone = shareGone(bird.t)
  seatOf(goal, spot)
  bird.veerT < 1 && bearOver(bird, dt)
  const pushed = bird.t * bird.lasts * (1 - bird.t) ** 2
  const swerved = Math.min(1, (1 - bird.t) / SHY.lands)
  bird.x = from.x + (spot.x - from.x) * gone + push.x * pushed + shy.x * swerved
  bird.y = from.y + (spot.y - from.y) * gone - bird.arc * 4 * gone * (1 - gone) + push.y * pushed + shy.y * swerved
  beat(inst, bird, dt)
  const landing = Math.max(0, (bird.t - 1 + DOWN) / DOWN)
  bound(bird, 1 - landing, dt)
  const y = bird.y + bird.bound.at
  bird.slope += (Math.atan2(y - wasY, Math.abs(bird.x - wasX) + 1) - bird.slope) * follow(RATE.body, dt)
  aim.pitch = (LEAN + bird.slope * SLOPE) * (1 - landing) + REAR * landing
  aim.lift = 0
  aim.tuck = bird.t > LEGS_IN && bird.t < LEGS_OUT ? 1 : 0
  aim.open = bird.isFlapping ? 1 : BOUND.open
  aim.crest = CREST.back * (1 - landing)
  aim.tail = -bird.slope * SLOPE + landing * -REAR
  changeRow(inst, bird, gone)
  bird.t >= bird.sheds[0] && shed(inst, bird, (bird.x - wasX) / dt, (y - wasY) / dt)
  if (bird.t >= 1) land(inst, bird)
  else bird.blast && !isBetweenRows(bird) && turnOff(inst, bird, dangers, (bird.x - wasX) / dt, (y - wasY) / dt)
}
//
// How far off its way it is by now for fear of the nearest of them, and how afraid it is (0 … 1).
//
function swerve(bird, dt, dangers) {
  const { shy, goal, from } = bird
  let nearest = null
  let least = SHY.reach
  if (bird.layer === 0) {
    for (const one of dangers) {
      const far = Math.hypot(one.x - bird.x, one.y - bird.y)
      if (far >= least || one === goal.friend) continue
      least = far
      nearest = one
    }
  }
  const fear = 1 - least / SHY.reach
  seatOf(goal, spot)
  const long = Math.hypot(spot.x - from.x, spot.y - from.y) || 1
  const acrossX = -(spot.y - from.y) / long
  const acrossY = (spot.x - from.x) / long
  if (!nearest) shy.side = 0
  else if (!shy.side) shy.side = sideOf((bird.x - nearest.x) * acrossX + (bird.y - nearest.y) * acrossY, acrossY)
  const far = SHY.aside * fear * (2 - fear) * shy.side
  shy.vx += ((acrossX * far - shy.x) * SHY.pull - shy.vx * SHY.damp) * dt
  shy.vy += ((acrossY * far - shy.y) * SHY.pull - shy.vy * SHY.damp) * dt
  shy.x += shy.vx * dt
  shy.y += shy.vy * dt
  if (fear > 0) bird.isFlapping = true
  return fear
}
function sideOf(off, acrossY) {
  return Math.abs(off) > SHY.clear ? Math.sign(off) : -Math.sign(acrossY) || 1
}
//
// When on its way it loses its feathers (shares of its time, the first one first).
//
function setSheds({ onShed }, bird) {
  const count = bird.haste > 1 ? SHED.fright : Number(Math.random() < SHED.odds)
  bird.sheds.length = 0
  for (let i = 0; onShed && !bird.layer && i < count; i++) bird.sheds.push(SHED.from + Math.random() * (SHED.to - SHED.from))
  bird.sheds.sort((a, b) => a - b)
}
function shed({ onShed }, bird, vx, vy) {
  bird.sheds.shift()
  bird.layer || onShed(bird.pose.x, bird.pose.y, vx, vy, bird.pose.tint)
}
function bearOver(bird, dt) {
  const { veerFrom } = bird
  bird.veerT = Math.min(1, bird.veerT + dt / VEER)
  const over = bird.veerT * bird.veerT * (3 - 2 * bird.veerT)
  spot.x = veerFrom.x + (spot.x - veerFrom.x) * over
  spot.y = veerFrom.y + (spot.y - veerFrom.y) * over
}
function land({ rows }, bird) {
  bird.state = STATE.SIT
  bird.layer = bird.goal.row
  bird.goal = null
  const { shake, isPerch, isRefuge } = bird.place
  bird.left = shake ? laterOf(EYE) + EYE.shaken : laterOf(isPerch ? PERCH_SIT : isRefuge ? REFUGE_SIT : rows[bird.layer].look.sit)
  bird.isShaken = false
  if (bird.blast) {
    bird.left = 0
    bird.isFrightened = true
  }
  bird.clocks.look = LOOK.least
  bird.clocks.round = laterOf(ROUND)
  bird.aim.beat = 0
}
function shareGone(t) {
  const most = 1 / (1 - (UP + DOWN) / 2)
  if (t < UP) return most * t * t / UP / 2
  if (t < 1 - DOWN) return most * (t - UP / 2)
  return 1 - most * (1 - t) ** 2 / DOWN / 2
}
//
// The wings beat all the way up and to land; between, they are shut for a moment now and then.
//
function beat(inst, bird, dt) {
  bird.flapLeft -= dt
  const mayShut = bird.t > UP && bird.t < 1 - DOWN * 1.5
  if (bird.flapLeft < 0 || (!mayShut && !bird.isFlapping)) {
    bird.isFlapping = !bird.isFlapping || !mayShut
    bird.flapLeft = laterOf(bird.isFlapping ? FLAP : BOUND)
  }
  bird.power += ((bird.isFlapping ? 1 : 0) - bird.power) * follow(RATE.beat, dt)
  const beats = Math.floor(bird.phase / TAU)
  bird.phase += dt * HZ * TAU
  Math.floor(bird.phase / TAU) !== beats && inst.onFlap?.(bird.pose.x, bird.pose.y, inst.rows[bird.layer].look.loud * bird.power)
  bird.aim.beat = HELD + Math.sin(bird.phase) * BEAT * bird.power
  bird.pose.follow = Math.cos(bird.phase) * bird.power
  bird.bob = -Math.sin(bird.phase) * BOB * bird.power
}
//
// Thrown up by its beats, dropping with its wings shut; `share` of it, less and less as it comes in to land.
//
function bound({ bound: wave, isFlapping, pose }, share, dt) {
  const goal = (isFlapping ? -HALF : HALF) * BOUND.high * pose.size * share
  wave.v += ((goal - wave.at) * BOUND.pull - wave.v * BOUND.damp) * dt
  wave.at = (wave.at + wave.v * dt) * (share < 1 ? 1 - follow(BOUND.damp * (1 - share) * 2, dt) : 1)
}
//
// A colour on the way from one to another (a haze's, from one row's to the other's).
//
function mixColor(out, one, other, gone) {
  out.r = one.r + (other.r - one.r) * gone
  out.g = one.g + (other.g - one.g) * gone
  out.b = one.b + (other.b - one.b) * gone
}
//
// Its size and paleness by how far it is from the one row to the other; which row it is drawn with.
//
function changeRow(inst, bird, gone) {
  const { from, goal, pose } = bird
  const one = inst.rows[from.row].look
  const other = inst.rows[goal.row].look
  pose.pale = one.pale + (other.pale - one.pale) * gone
  pose.blur = one.blur + (other.blur - one.blur) * gone
  mixColor(pose.haze, inst.hazes[from.row], inst.hazes[goal.row], gone)
  if (bird.layer === goal.row || gone < CHANGE.from) return
  const nearer = inst.rows[Math.min(from.row, goal.row)]
  const x = pose.x - nearer.off
  const isHidden = nearer.crowns.some(({ x1, y1, x2, y2 }) => x > x1 - CLEAR && x < x2 + CLEAR && pose.y > y1 - CLEAR && pose.y < y2 + CLEAR)
  if (!isHidden || gone > CHANGE.to) bird.layer = goal.row
}
function turnTo(bird, way) {
  bird.yawFrom = bird.pose.yaw
  bird.way = way
  bird.turnT = 0
}
//
// Where a place is now: a tree may swing, a stalk-eye sways (`at`).
//
function seatOf({ x, y, turn, at: placeAt }, out) {
  if (placeAt) return placeAt(out)
  out.x = x
  out.y = y
  turn?.bend(out)
}
//
// Every part of it goes over to where it is meant to be by and by: nothing of it ever jumps.
//
function settlePose(inst, bird, dt) {
  const { pose, aim } = bird
  const inAir = bird.state === STATE.FLY || bird.state === STATE.HUNT
  if (!inAir) {
    seatOf(bird.place, spot)
    bird.x = spot.x
    bird.y = spot.y
    bird.bob *= 1 - follow(RATE.wing, dt)
    bird.power *= 1 - follow(RATE.wing, dt)
    pose.follow *= 1 - follow(RATE.wing, dt)
  }
  bird.turnT = Math.min(1, bird.turnT + dt / TURN * (bird.hunt ? HUNTS.turn : 1))
  const turned = bird.turnT * bird.turnT * (3 - 2 * bird.turnT)
  pose.yaw = bird.yawFrom + ((bird.way > 0 ? 0 : Math.PI) - bird.yawFrom) * turned
  const hop = Math.sin(bird.turnT * Math.PI) * HOP
  pose.headYaw += (aim.headYaw - pose.headYaw) * follow(RATE.head, dt)
  pose.nod += (aim.nod - pose.nod) * follow(RATE.head, dt)
  pose.pitch += (aim.pitch - pose.pitch) * follow(RATE.body, dt)
  pose.lift += (aim.lift - pose.lift) * follow(RATE.wing, dt)
  pose.puff += (aim.puff - pose.puff) * follow(RATE.crest, dt)
  pose.open += (aim.open - pose.open) * follow(RATE.wing, dt)
  pose.beat += (aim.beat - pose.beat) * (inAir ? 1 : follow(RATE.wing, dt))
  pose.tuck += (aim.tuck - pose.tuck) * follow(RATE.legs, dt)
  pose.tail += (aim.tail - pose.tail) * follow(RATE.tail, dt)
  pose.crest += (aim.crest - pose.crest) * follow(RATE.crest, dt)
  pose.shut = aim.shut
  placeIt(inst, bird, inAir, hop)
  placeAcross(inst, bird)
}
function placeIt({ rows }, bird, inAir, hop) {
  const { pose, from, place } = bird
  const gone = inAir ? shareGone(bird.t) : 1
  const fromRow = inAir ? from.row : place.row
  const size = rows[fromRow].look.size + (rows[place.row].look.size - rows[fromRow].look.size) * gone
  pose.size = size * bird.size
  bird.fromRow = fromRow
  bird.gone = gone
  pose.y = bird.y + (inAir ? bird.bound.at : 0) + (bird.bob - hop) * size
}
//
// Its world X: its row's own X and how far that row is off the world now. Told once more as it is drawn: the camera has
// moved on since, and the trees with it.
//
function placeAcross({ rows }, { pose, x, place, fromRow, gone }) {
  pose.x = x + rows[fromRow].off * (1 - gone) + rows[place.row].off * gone
}
function follow(rate, dt) {
  return 1 - Math.exp(-rate * dt)
}
