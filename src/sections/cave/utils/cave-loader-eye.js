import * as Motion from '../../../utils/loader-eye-motion.js'
import { FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y, FOREST_EYE_LIT_FRAC } from '../../forest/utils/forest-eye-berry.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, upperEdge, lowerEdge, halfHeight } from './cave-bulb-eye.js'
import { LEAF_LOOK } from './cave-creature-paint.js'
//
// The loader's eye for the cave (boot-loader.js draws it while a cave level
// loads): the cave's stalk-eye (cave-stalk-eye.js) lying on its side, calm,
// as the level draws it — rose roots and broad leaves at its foot, a rose
// stalk tapering from its root to the eye, contoured, with a lit line and
// an ochre vein along it, round little leaves on either side of it and a
// few pale buds; on its tip the eye in its fleshy bulb (tufts on its back,
// its lit top, pale spots), open over its whole head, behind lids that
// shut from above (cave-bulb-eye.js). The stalk grows with the loading
// progress; it sways, the eye looks about and blinks
// (loader-eye-motion.js). SVG units are CSS px.
//
const C = CAVE_CFG.creature
const SVG_NS = 'http://www.w3.org/2000/svg'
//
// The picture: VIEW_W × VIEW_H; the stalk's root at ROOT_X on the middle
// line, its widths W_BASE → W_TIP (with CONTOUR more for its outline), its
// lit line LIGHT_FRAC of its width, LIGHT_UP of its half width toward its
// top; drawn through a point every PATH_STEP px. It reaches at most
// STALK_MAX_LEN (the eye's bulb at its tip).
//
const VIEW_W = 360
const VIEW_H = 110
const MAX_VW = 62
const ROOT_X = 24
const MID_Y = VIEW_H / 2
const W_BASE = 11
const W_TIP = 5
const CONTOUR = 2.4
const LIGHT_FRAC = 0.35
const LIGHT_UP = 0.3
const PATH_STEP = 3
//
// Sway: a main wave and a slower, weaker one, growing from nothing at the
// root (so it stays planted) to full at the tip.
//
const WAVE_AMP = 6
const WAVE_FREQ = 0.04
const WAVE_SPEED = 1.8
const WAVE2_AMP = 2.5
const WAVE2_FREQ = 0.019
const WAVE2_SPEED = 0.8
const WAVE2_PHASE = 1.4
//
// The ochre vein along it: VEIN_W px wide, wandering VEIN_WAVE of the
// stalk's half width off its middle, VEIN_FREQ rad a px.
//
const VEIN_W = 1
const VEIN_WAVE = 0.45
const VEIN_FREQ = 0.075
const VEIN_PHASE = 1.3
//
// Round little leaves every LEAF_STEP px of the stalk (from LEAF_FROM to
// LEAF_TO of its full length), sides taking turns, LEAF_LEN px long, LEAF_W
// of that wide, leaning toward the tip (their look: LEAF_LOOK).
//
const LEAF_STEP = 14
const LEAF_FROM = 0.08
const LEAF_TO = 0.9
const LEAF_LEN = 9
const LEAF_W = 0.62
//
// Pale buds behind it (BUDS: `u` of the way along its full length, on its
// `side`): each a stem BUD_STEM px long, BUD_W px wide, leaning BUD_LEAN of
// its length toward the tip, under a round cap BUD_CAP px round.
//
const BUDS = [{ u: 0.3, side: 1 }, { u: 0.47, side: -1 }, { u: 0.64, side: 1 }]
const BUD_STEM = 5
const BUD_W = 1.2
const BUD_CAP = 2.2
const BUD_LEAN = 0.5
//
// At its foot, the ground standing up along its left: roots spread out
// along it (each `dy` off the root, heading `angle`, bending `bend` over
// `len` px, `w` of W_BASE wide at its base, ROOT_TIP of that at its tip;
// laid in ROOT_SEGS pieces), and broad leaves (`dy` off it, heading
// `angle`, `len` px long, BLADE_W of that wide), swaying BLADE_SWAY rad at
// BLADE_SWAY_SPEED.
//
const FOOT_ROOTS = [
  { dy: -3, angle: -1.67, bend: -0.6, len: 27, w: 0.36 },
  { dy: -2, angle: -2.02, bend: -0.5, len: 20, w: 0.3 },
  { dy: -1, angle: -2.52, bend: -0.3, len: 13, w: 0.24 },
  { dy: 3, angle: 1.67, bend: 0.6, len: 26, w: 0.36 },
  { dy: 2, angle: 2.02, bend: 0.5, len: 19, w: 0.3 },
  { dy: 1, angle: 2.52, bend: 0.3, len: 12, w: 0.24 }
]
const ROOT_TIP = 0.12
const ROOT_SEGS = 6
const BLADES = [
  { dy: -6, angle: -1.18, len: 25, phase: 0.6 },
  { dy: -3, angle: -0.63, len: 30, phase: 1.7 },
  { dy: 3, angle: 0.62, len: 28, phase: 2.5 },
  { dy: 6, angle: 1.17, len: 24, phase: 0.2 }
]
const BLADE_W = 0.5
const BLADE_SWAY = 0.05
const BLADE_SWAY_SPEED = 1.2
//
// The eye: its ball EYE_R round with an EYE_CONTOUR contour (its bulb
// BULB_EYE.bulb times that), its shaded white and lit face (as the
// forest's eye-berry's), VEINS veins in from the rim to VEIN_IN..+RANGE of
// the radius from the middle, wandering VEIN_BEND, VEIN_W wide; the pupil
// (PUPIL_FRAC of the radius) in an iris IRIS_FRAC of it, olive round
// amber, with a glint; how far the pupil looks off the middle. Its lids'
// edges are laid through LID_PTS + 1 points across the ball (their fill
// LID_PAD past it, kept on it), each a rim LID_RIM px wide, contoured. Its
// bulb's SPOTS spots, SPOT_SIZE big, at random.
//
const EYE_R = 15
const EYE_CONTOUR = 1.8
const BULB_R = EYE_R * BULB_EYE.bulb
const VEINS = 4
const VEIN_IN = 0.35
const VEIN_IN_RANGE = 0.3
const VEIN_BEND = 0.35
const BALL_VEIN_W = 1.1
const PUPIL_FRAC = 0.3
const IRIS_FRAC = 1.55
const GLINT_X = 0.3
const GLINT_Y = -0.35
const GLINT_R = 0.26
const LOOK_FRAC = 0.42
const LID_PTS = 16
const LID_PAD = 2
const LID_RIM = 1.2
const SPOTS = 6
const SPOT_SIZE = [0.6, 1.4]
const STALK_MAX_LEN = VIEW_W - ROOT_X - BULB_R - EYE_CONTOUR
const LEAF_OUTLINE = LEAF_LOOK.shape.slice(1)
const RAD_TO_DEG = 180 / Math.PI
const FULL = 100
const HALF = 0.5

/**
 * Builds the cave's loader eye.
 * @param {string} id - The SVG's element id (its clips and mask are named after it)
 * @returns {Object} Eye instance (its `svg` goes into the loader panel)
 */
export function create(id) {
  const svg = svgEl('svg', { id, width: VIEW_W, height: VIEW_H, viewBox: `0 0 ${VIEW_W} ${VIEW_H}` })
  svg.style.overflow = 'visible'
  svg.style.width = `min(${VIEW_W}px, ${MAX_VW}vw)`
  svg.style.height = 'auto'
  const ids = { ball: `${id}-ball`, upper: `${id}-upper`, flesh: `${id}-flesh` }
  const inst = {
    svg,
    ids,
    time: 0,
    motion: Motion.create(EYE_R * LOOK_FRAC),
    budStemsContour: svgEl('path', { fill: 'none', stroke: C.contour, 'stroke-width': BUD_W + CONTOUR, 'stroke-linecap': 'round' }),
    budCapsContour: svgEl('path', { fill: C.contour }),
    budStems: svgEl('path', { fill: 'none', stroke: C.bud, 'stroke-width': BUD_W, 'stroke-linecap': 'round' }),
    budCaps: svgEl('path', { fill: C.bud }),
    stalkContour: svgEl('path', { fill: C.contour }),
    stalk: svgEl('path', { fill: C.stem }),
    stalkLight: svgEl('path', { fill: C.stemLight }),
    vein: svgEl('path', { fill: 'none', stroke: C.stalkVein, 'stroke-width': VEIN_W, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    leaves: leafInks(C.leaf, C.leafLight),
    blades: leafInks(C.leaf, C.leafLight),
    eye: svgEl('g', {}),
    tufts: svgEl('g', {}),
    bulbContour: svgEl('circle', { r: BULB_R + EYE_CONTOUR, fill: C.contour }),
    bulb: svgEl('circle', { r: BULB_R, fill: C.bulb }),
    bulbLit: svgEl('circle', { r: BULB_R * BULB_EYE.lit, fill: C.bulbLight }),
    irisOuter: svgEl('circle', { r: EYE_R * PUPIL_FRAC * IRIS_FRAC, fill: C.irisOuter }),
    irisInner: svgEl('circle', { r: EYE_R * PUPIL_FRAC * IRIS_FRAC * BULB_EYE.irisInner, fill: C.irisInner }),
    pupil: svgEl('circle', { r: EYE_R * PUPIL_FRAC, fill: C.pupil }),
    glint: svgEl('circle', { r: EYE_R * PUPIL_FRAC * GLINT_R, fill: C.glint }),
    upperLid: svgEl('path', { fill: C.bulb }),
    upperClip: svgEl('path', {}),
    upperLit: svgEl('circle', { r: BULB_R * BULB_EYE.lit, fill: C.bulbLight, 'clip-path': `url(#${ids.upper})` }),
    lowerLid: svgEl('path', { fill: C.bulb }),
    opening: svgEl('path', { fill: 'black' }),
    spots: spotsOf(),
    rims: [rimInk(C.contour, LID_RIM + EYE_CONTOUR), rimInk(C.lidRim, LID_RIM), rimInk(C.contour, LID_RIM + EYE_CONTOUR), rimInk(C.lidRim, LID_RIM)]
  }
  const layers = [buildRoots(), inst.budStemsContour, inst.budCapsContour, inst.budStems, inst.budCaps, inst.stalkContour, inst.stalk, inst.stalkLight, inst.vein, ...inst.leaves.nodes, ...inst.blades.nodes, inst.eye]
  layers.forEach(node => svg.appendChild(node))
  buildEye(inst)
  return inst
}

/**
 * Redraws the eye: the stalk grown to the shown progress, swaying, its
 * leaves and buds on it, the eye at its tip looking about and blinking.
 * @param {Object} inst - Eye instance
 * @param {number} dt - Seconds since the last frame
 * @param {number} pct - Shown progress (0..100)
 */
export function onDraw(inst, dt, pct) {
  inst.time += dt
  const close = Motion.onUpdate(inst.motion, dt)
  const pts = stalkPoints(inst, ROOT_X + STALK_MAX_LEN * pct / FULL)
  inst.stalkContour.setAttribute('d', ribbonPath(pts, CONTOUR, 1, 0))
  inst.stalk.setAttribute('d', ribbonPath(pts, 0, 1, 0))
  inst.stalkLight.setAttribute('d', ribbonPath(pts, 0, LIGHT_FRAC, LIGHT_UP))
  inst.vein.setAttribute('d', veinPath(pts))
  drawBuds(inst, pts)
  drawLeaflets(inst, pts)
  drawBlades(inst)
  const tip = pts[pts.length - 1]
  inst.eye.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)})`)
  drawEye(inst, close)
}
//
// The eye's parts, its ball's middle at the group's origin: the tufts and
// the bulb, the ball (contour, shaded white, lit face, veins) under its
// iris, pupil and glint, the lids over it (the upper one lit where the
// bulb's lit top lies on it), the bulb's spots on whatever flesh shows,
// the lids' rims; the clip to the ball, the upper lid's clip, the mask of
// the flesh.
//
function buildEye(inst) {
  const g = inst.eye
  const R = EYE_R + EYE_CONTOUR
  const defs = svgEl('defs', {})
  const ballClip = svgEl('clipPath', { id: inst.ids.ball })
  ballClip.appendChild(svgEl('circle', { r: R }))
  const upperClip = svgEl('clipPath', { id: inst.ids.upper })
  upperClip.appendChild(inst.upperClip)
  const span = BULB_R * 4
  const flesh = svgEl('mask', { id: inst.ids.flesh, maskUnits: 'userSpaceOnUse', x: -span, y: -span, width: span * 2, height: span * 2 })
  flesh.appendChild(svgEl('rect', { x: -span, y: -span, width: span * 2, height: span * 2, fill: 'white' }))
  flesh.appendChild(inst.opening)
  defs.appendChild(ballClip)
  defs.appendChild(upperClip)
  defs.appendChild(flesh)
  g.appendChild(defs)
  buildTufts(inst.tufts)
  const lids = svgEl('g', { 'clip-path': `url(#${inst.ids.ball})` })
  const lidParts = [inst.upperLid, inst.upperLit, inst.lowerLid]
  lidParts.forEach(node => lids.appendChild(node))
  const spots = svgEl('g', { mask: `url(#${inst.ids.flesh})` })
  inst.spots.forEach(spot => spots.appendChild(spot.node))
  const rims = svgEl('g', { 'clip-path': `url(#${inst.ids.ball})` })
  inst.rims.forEach(node => rims.appendChild(node))
  const parts = [
    inst.tufts,
    inst.bulbContour,
    inst.bulb,
    inst.bulbLit,
    svgEl('circle', { r: R, fill: C.contour }),
    svgEl('circle', { r: EYE_R, fill: C.scleraShade }),
    svgEl('circle', { cx: EYE_R * FOREST_SUN_LIT_OFFSET_X, cy: EYE_R * FOREST_SUN_LIT_OFFSET_Y, r: EYE_R * FOREST_EYE_LIT_FRAC, fill: C.sclera }),
    svgEl('path', { d: veinsPath(), fill: 'none', stroke: C.vein, 'stroke-width': BALL_VEIN_W, 'stroke-linecap': 'round' }),
    inst.irisOuter,
    inst.irisInner,
    inst.pupil,
    inst.glint,
    lids,
    spots,
    rims
  ]
  parts.forEach(node => g.appendChild(node))
}
//
// The bulb's tufts, drawn heading straight back (+x; turned the way the
// bulb's back is, each frame): contours, bodies, lit midribs.
//
function buildTufts(g) {
  const inks = leafInks(C.bulb, C.bulbLight)
  const root = BULB_R * BULB_EYE.tuftRoot
  const d = { contour: '', body: '', rib: '' }
  for (const tuft of BULB_EYE.tufts) {
    const len = EYE_R * tuft.len
    addLeaf(d, Math.cos(tuft.a) * root, Math.sin(tuft.a) * root, tuft.a, len, len * BULB_EYE.tuftW)
  }
  setLeafInks(inks, d)
  inks.nodes.forEach(node => g.appendChild(node))
}
//
// The roots at its foot (still): contoured, their lit middles.
//
function buildRoots() {
  const g = svgEl('g', {})
  const roots = FOOT_ROOTS.map(footRoot)
  const inks = [[C.contour, CONTOUR, 1], [C.stem, 0, 1], [C.stemLight, 0, LIGHT_FRAC]]
  inks.forEach(([fill, pad, share]) => g.appendChild(svgEl('path', { fill, d: roots.map(pts => ribbonPath(pts, pad, share, 0)).join(' ') })))
  return g
}
//
// One root (see FOOT_ROOTS): its points from its base, each with its
// width and its normal.
//
function footRoot(def) {
  const pts = []
  let x = ROOT_X
  let y = MID_Y + def.dy
  for (let i = 0; i <= ROOT_SEGS; i++) {
    const u = i / ROOT_SEGS
    pts.push({ x, y, w: def.w * W_BASE * (1 + (ROOT_TIP - 1) * u) })
    const a = def.angle + def.bend * u
    x += Math.cos(a) * def.len / ROOT_SEGS
    y += Math.sin(a) * def.len / ROOT_SEGS
  }
  return withNormals(pts)
}
//
// The bulb (set back behind the ball, away from where the pupil looks;
// looking nowhere, toward the stalk) with its tufts and spots, the
// pupil's parts, the lids as far shut as `close`.
//
function drawEye(inst, close) {
  const m = inst.motion
  const look = Math.hypot(m.pupilX, m.pupilY)
  const bx = look > 0 ? -m.pupilX / look : -1
  const by = look > 0 ? -m.pupilY / look : 0
  const cx = bx * EYE_R * BULB_EYE.back
  const cy = by * EYE_R * BULB_EYE.back
  const litX = cx - BULB_R * BULB_EYE.litAt * HALF
  const litY = cy - BULB_R * BULB_EYE.litAt
  inst.tufts.setAttribute('transform', `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${(Math.atan2(by, bx) * RAD_TO_DEG).toFixed(1)})`)
  setCenter(inst.bulbContour, cx, cy)
  setCenter(inst.bulb, cx, cy)
  setCenter(inst.bulbLit, litX, litY)
  setCenter(inst.upperLit, litX, litY)
  inst.spots.forEach(spot => setCenter(spot.node, cx + Math.cos(spot.a) * BULB_R * spot.d, cy + Math.sin(spot.a) * BULB_R * spot.d))
  setCenter(inst.irisOuter, m.pupilX, m.pupilY)
  setCenter(inst.irisInner, m.pupilX, m.pupilY)
  setCenter(inst.pupil, m.pupilX, m.pupilY)
  setCenter(inst.glint, m.pupilX + EYE_R * PUPIL_FRAC * GLINT_X, m.pupilY + EYE_R * PUPIL_FRAC * GLINT_Y)
  drawLids(inst, close)
}
//
// The lids as far shut as `close` (see cave-bulb-eye.js): the upper one
// from over the ball down to its edge, the lower one from its edge down,
// the opening between them (masked off the spots), each edge's rim where
// it lies on the ball.
//
function drawLids(inst, close) {
  const R = EYE_R + EYE_CONTOUR
  const P = R + LID_PAD
  let upper = ''
  let lower = ''
  let open = ''
  let openBack = ''
  let upperRim = ''
  let lowerRim = ''
  for (let i = LID_PTS; i >= 0; i--) {
    const u = i / LID_PTS * 2 - 1
    const x = (u * R).toFixed(2)
    const h = halfHeight(R, u)
    const up = upperEdge(R, u, close, 0)
    const lo = lowerEdge(R, u, close, 0)
    const upOn = Math.min(h, Math.max(-h, up))
    const loOn = Math.min(h, Math.max(-h, lo))
    upper += ` L${x} ${upOn.toFixed(2)}`
    lower += ` L${x} ${loOn.toFixed(2)}`
    open = ` L${x} ${upOn.toFixed(2)}` + open
    openBack += ` L${x} ${Math.max(upOn, loOn).toFixed(2)}`
    up >= -h && up <= h && (upperRim += `${upperRim ? ' L' : 'M'}${x} ${up.toFixed(2)}`)
    lo >= -h && lo <= h && (lowerRim += `${lowerRim ? ' L' : 'M'}${x} ${lo.toFixed(2)}`)
  }
  const upperD = `M${-P} ${-P} L${P} ${-P}${upper} Z`
  inst.upperLid.setAttribute('d', upperD)
  inst.upperClip.setAttribute('d', upperD)
  inst.lowerLid.setAttribute('d', `M${-P} ${P} L${P} ${P}${lower} Z`)
  inst.opening.setAttribute('d', `M${open.slice(2)}${openBack} Z`)
  const rims = [lowerRim, lowerRim, upperRim, upperRim]
  inst.rims.forEach((node, i) => node.setAttribute('d', rims[i]))
}
//
// Veins from the rim in toward the middle, each a little crooked.
//
function veinsPath() {
  let d = ''
  for (let i = 0; i < VEINS; i++) {
    const a = (i + Math.random() * HALF) / VEINS * Math.PI * 2
    const to = VEIN_IN + Math.random() * VEIN_IN_RANGE
    const bend = (Math.random() * 2 - 1) * VEIN_BEND
    const mid = (1 + to) * HALF
    const p0 = polar(a, EYE_R)
    const p1 = polar(a + bend * HALF, EYE_R * mid)
    const p2 = polar(a - bend * HALF, EYE_R * to)
    d += `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} `
  }
  return d
}
function polar(a, r) {
  return { x: Math.cos(a) * r, y: Math.sin(a) * r }
}
//
// The bulb's spots, laid at random (see SPOTS).
//
function spotsOf() {
  return Array.from({ length: SPOTS }, () => ({
    a: Math.random() * Math.PI * 2,
    d: BULB_EYE.spot[0] + Math.random() * (BULB_EYE.spot[1] - BULB_EYE.spot[0]),
    node: svgEl('circle', { r: BULB_R * BULB_EYE.spotR * (SPOT_SIZE[0] + Math.random() * (SPOT_SIZE[1] - SPOT_SIZE[0])), fill: C.bulbSpot })
  }))
}
//
// A lid rim's ink: a round-ended stroke.
//
function rimInk(stroke, width) {
  return svgEl('path', { fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
}
//
// The stalk's middle line from the root to the tip, swaying more toward
// the tip; each point with its share along the full stalk, its width and
// its unit normal (toward the stalk's top).
//
function stalkPoints(inst, tipX) {
  const pts = []
  for (let x = ROOT_X; x < tipX; x += PATH_STEP) pts.push({ x, y: stalkY(inst, x) })
  pts.push({ x: tipX, y: stalkY(inst, tipX) })
  pts.length < 2 && pts.push({ x: tipX + 1, y: stalkY(inst, tipX + 1) })
  pts.forEach(p => {
    p.u = (p.x - ROOT_X) / STALK_MAX_LEN
    p.w = W_BASE + (W_TIP - W_BASE) * p.u
  })
  return withNormals(pts)
}
function stalkY(inst, x) {
  const along = (x - ROOT_X) / STALK_MAX_LEN
  const wave = Math.sin(x * WAVE_FREQ - inst.time * WAVE_SPEED) * WAVE_AMP
  const drift = Math.sin(x * WAVE2_FREQ - inst.time * WAVE2_SPEED + WAVE2_PHASE) * WAVE2_AMP
  return MID_Y + (wave + drift) * along
}
//
// Each point's unit way along the line (tx, ty) and its normal (nx, ny:
// the way turned a quarter to its left).
//
function withNormals(pts) {
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    p.tx = (b.x - a.x) / l
    p.ty = (b.y - a.y) / l
    p.nx = p.ty
    p.ny = -p.tx
  })
  return pts
}
//
// A tapered ribbon along a line: its width (plus `pad`) times `share`,
// shifted `up` of its half width toward the top; round at both ends.
//
function ribbonPath(pts, pad, share, up) {
  const top = pts.map(p => ribbonEdge(p, pad, share, up, 1))
  const bottom = pts.map(p => ribbonEdge(p, pad, share, up, -1)).reverse()
  const end = capRadius(pts[pts.length - 1], pad, share)
  const start = capRadius(pts[0], pad, share)
  return `M${top[0]} L${top.join(' L')} A${end} ${end} 0 0 1 ${bottom[0]} L${bottom.join(' L')} A${start} ${start} 0 0 1 ${top[0]} Z`
}
//
// A ribbon's edge point at a line point (`sign` 1 its top, -1 its bottom).
//
function ribbonEdge(p, pad, share, up, sign) {
  const off = p.w * HALF * up + sign * capRadius(p, pad, share)
  return `${(p.x + p.nx * off).toFixed(1)} ${(p.y + p.ny * off).toFixed(1)}`
}
function capRadius(p, pad, share) {
  return (p.w * share + pad) * HALF
}
//
// The ochre vein, wandering off the stalk's middle (see VEIN_WAVE).
//
function veinPath(pts) {
  return pts.map((p, i) => {
    const off = Math.sin(p.x * VEIN_FREQ + VEIN_PHASE) * VEIN_WAVE * p.w * HALF
    return `${i ? 'L' : 'M'}${(p.x + p.nx * off).toFixed(1)} ${(p.y + p.ny * off).toFixed(1)}`
  }).join(' ')
}
//
// The buds the stalk has grown far enough to bear (see BUDS): stems out
// from under its edge, leaning toward its tip, round caps on them.
//
function drawBuds(inst, pts) {
  let stems = ''
  let caps = ''
  let capsContour = ''
  const tip = pts[pts.length - 1]
  for (const bud of BUDS) {
    if (tip.u < bud.u) continue
    const p = pts.find(q => q.u >= bud.u)
    const x = p.x + p.nx * bud.side * p.w * HALF
    const y = p.y + p.ny * bud.side * p.w * HALF
    const tx = x + (p.nx * bud.side + p.tx * BUD_LEAN) * BUD_STEM
    const ty = y + (p.ny * bud.side + p.ty * BUD_LEAN) * BUD_STEM
    stems += `M${x.toFixed(1)} ${y.toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)} `
    caps += circlePath(tx, ty, BUD_CAP)
    capsContour += circlePath(tx, ty, BUD_CAP + CONTOUR * HALF)
  }
  inst.budStemsContour.setAttribute('d', stems)
  inst.budCapsContour.setAttribute('d', capsContour)
  inst.budStems.setAttribute('d', stems)
  inst.budCaps.setAttribute('d', caps)
}
//
// Its round little leaves (see LEAF_STEP), on the stalk's edge, leaning
// toward its tip.
//
function drawLeaflets(inst, pts) {
  const d = { contour: '', body: '', rib: '' }
  const from = LEAF_FROM * STALK_MAX_LEN
  const to = LEAF_TO * STALK_MAX_LEN
  const cos = Math.cos(LEAF_LOOK.lean)
  const sin = Math.sin(LEAF_LOOK.lean)
  let walked = 0
  let next = from
  let n = 0
  for (let i = 1; i < pts.length - 1 && next <= to; i++) {
    walked += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    if (walked < next) continue
    next += LEAF_STEP
    const p = pts[i]
    const side = n++ % 2 === 0 ? 1 : -1
    const nx = p.nx * side
    const ny = p.ny * side
    const a = Math.atan2(ny * cos + p.ty * sin, nx * cos + p.tx * sin)
    addLeaf(d, p.x + nx * p.w * HALF, p.y + ny * p.w * HALF, a, LEAF_LEN, LEAF_LEN * LEAF_W)
  }
  setLeafInks(inst.leaves, d)
}
//
// The broad leaves at its foot, swaying (see BLADES).
//
function drawBlades(inst) {
  const d = { contour: '', body: '', rib: '' }
  for (const blade of BLADES) {
    const a = blade.angle + Math.sin(inst.time * BLADE_SWAY_SPEED + blade.phase) * BLADE_SWAY
    addLeaf(d, ROOT_X, MID_Y + blade.dy, a, blade.len, blade.len * BLADE_W)
  }
  setLeafInks(inst.blades, d)
}
//
// A leaf's three inks (contour, body, lit midrib), as paths.
//
function leafInks(body, light) {
  const nodes = [svgEl('path', { fill: C.contour }), svgEl('path', { fill: body }), svgEl('path', { fill: 'none', stroke: light, 'stroke-width': LEAF_LOOK.rib, 'stroke-linecap': 'round' })]
  return { nodes }
}
function setLeafInks(inks, d) {
  inks.nodes[0].setAttribute('d', d.contour)
  inks.nodes[1].setAttribute('d', d.body)
  inks.nodes[2].setAttribute('d', d.rib)
}
//
// One leaf added to the paths in `d`: from (x, y) heading `a`, `len` long
// and `w` wide — its contour round it, its body, its midrib.
//
function addLeaf(d, x, y, a, len, w) {
  const c = LEAF_LOOK.contour
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  d.contour += leafPath(x - cos * c, y - sin * c, cos, sin, len + c * 2, w + c * 2)
  d.body += leafPath(x, y, cos, sin, len, w)
  d.rib += `M${x.toFixed(1)} ${y.toFixed(1)} L${(x + cos * len * LEAF_LOOK.ribLong).toFixed(1)} ${(y + sin * len * LEAF_LOOK.ribLong).toFixed(1)} `
}
//
// A leaf's outline (LEAF_OUTLINE: LEAF_LOOK.shape past its first point,
// its middle), stretched `len` × `w` and turned (cos, sin) from (x, y).
//
function leafPath(x, y, cos, sin, len, w) {
  return LEAF_OUTLINE.map(([u, v], i) => `${i ? 'L' : 'M'}${(x + cos * u * len - sin * v * w).toFixed(1)} ${(y + sin * u * len + cos * v * w).toFixed(1)}`).join(' ') + ' Z '
}
function circlePath(x, y, r) {
  return `M${(x - r).toFixed(1)} ${y.toFixed(1)} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 `
}
function setCenter(node, x, y) {
  node.setAttribute('cx', x.toFixed(2))
  node.setAttribute('cy', y.toFixed(2))
}
function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag)
  Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, String(value)))
  return el
}
