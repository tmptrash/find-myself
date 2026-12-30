import * as Lead from '../../../utils/camera-lead.js'
import { raiseOf } from '../../../utils/camera-raise.js'
//
// Forest level camera — one world pixel is always one screen pixel. The
// playfield (a fixed world rectangle) fills the whole screen and the camera
// follows the hero across it on every axis where the screen is smaller than
// the playfield. On an axis where the screen is larger, the playfield sits
// centred with void around it and the camera stands still on that axis.
//
// Kaplay uses a *center-anchored* camera: cam.pos is the world point drawn at
// the canvas centre.
//
// With a vertical rest the camera stays at the height it has for a hero at
// restY and only rises by as much as he climbs above riseY (higher than the
// rest, e.g. a high branch). On a phone or a tablet it stands higher over
// him (camera-raise.js: he is under the screen's middle).
//
const FOLLOW_Y_RATE = 8
//
// While a film aims the camera, it follows its point vertically this fast
// (the film's own easing already smooths it).
//
const FILM_FOLLOW_Y_RATE = 30
//
// On a screen held upright, and on a phone or a tablet held on its side,
// the camera leads the running hero (look-ahead, camera-lead.js).
//
// Kept in view as far as the hero keeps his room on the screen: the
// ground under him (cfg.groundY: GROUND_SHOW px of it under its line)
// however high he climbs, his middle no nearer the view's top than
// HEAD_ROOM px; and a span the level names (showSpan: the left tree's
// apples while he is up on its branch) SHOW_MARGIN of the view's width
// clear of its sides, he no nearer them than HERO_SIDE of it — the camera
// eased across to it at SHOW_EASE per second.
//
const GROUND_SHOW = 40
const HEAD_ROOM = 90
const SHOW_MARGIN = 0.2
const HERO_SIDE = 0.2
const SHOW_EASE = 3

/**
 * Creates the forest camera controller.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.playX - World X of the playfield's left edge
 * @param {number} cfg.playY - World Y of the playfield's top edge
 * @param {number} cfg.playW - Playfield width (world px, fixed)
 * @param {number} cfg.playH - Playfield height (world px, fixed)
 * @param {number} [cfg.filmPassLeft=0] - How far (world px) a film's camera may pass the playfield's left edge (art is laid out there)
 * @param {{restY: number, riseY: number}} [cfg.rest] - Hero Y the camera keeps to and the hero Y
 *   above which it rises with him (none: it follows him everywhere)
 * @param {number} [cfg.groundY] - World Y of the ground's line, kept in view under the hero (see GROUND_SHOW; none: not kept)
 * @returns {Object} Camera instance
 */
export function create(cfg) {
  const { k, playX, playY, playW, playH, rest = null } = cfg
  const rect = playfieldScreenRect(k.width(), k.height(), playW, playH)
  const viewW = rect.x2 - rect.x1
  const viewH = rect.y2 - rect.y1
  const minCamX = playX - rect.x1 + k.width() / 2
  const minCamY = playY - rect.y1 + k.height() / 2
  return {
    k,
    viewW,
    viewH,
    minCamX,
    maxCamX: minCamX + playW - viewW,
    filmPassLeft: cfg.filmPassLeft ?? 0,
    minCamY,
    maxCamY: minCamY + playH - viewH,
    camY: minCamY,
    raise: raiseOf(viewH),
    rest,
    groundY: cfg.groundY ?? null,
    span: null,
    showDx: 0,
    //
    // 1 = full playfield; higher values zoom in (Kaplay camScale).
    //
    zoom: 1,
    lead: Lead.create(k),
    shakeAmp: 0,
    shakeDuration: 0,
    shakeElapsed: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
    placedX: null,
    placedY: null,
    glide: null
  }
}

/**
 * Where the playfield shows on screen: the whole screen on an axis where the
 * playfield is larger than the screen, centred (whole pixels) where it is
 * smaller — except a screen narrower than the playfield and taller than it
 * (a phone held upright): there it stands on the screen's bottom edge, so
 * the void is only above the sky and the on-screen buttons stay over the
 * ground.
 * @param {number} screenW - Live screen width
 * @param {number} screenH - Live screen height
 * @param {number} playW - Playfield width (world px)
 * @param {number} playH - Playfield height (world px)
 * @returns {Object} Screen rectangle { x1, y1, x2, y2 }
 */
export function playfieldScreenRect(screenW, screenH, playW, playH) {
  const x1 = Math.max(0, Math.round((screenW - playW) / 2))
  const slack = Math.max(0, screenH - playH)
  const y1 = screenW < playW ? slack : Math.round(slack / 2)
  return { x1, y1, x2: x1 + Math.min(screenW, playW), y2: y1 + Math.min(screenH, playH) }
}

/**
 * Starts a short screen shake on the playfield camera.
 * @param {Object} inst - Camera instance
 * @param {number} amplitude - Peak offset in world pixels
 * @param {number} durationSec - Fade-out duration in seconds
 */
export function triggerShake(inst, amplitude, durationSec) {
  inst.shakeAmp = amplitude
  inst.shakeDuration = durationSec
  inst.shakeElapsed = 0
}

/**
 * Advances shake decay (whole-pixel offsets, so the picture stays crisp).
 * Call once per frame before followHero.
 * @param {Object} inst - Camera instance
 * @param {number} dt - Delta time in seconds
 */
export function updateShake(inst, dt) {
  if (!inst.shakeDuration || inst.shakeElapsed >= inst.shakeDuration) {
    inst.shakeOffsetX = 0
    inst.shakeOffsetY = 0
    return
  }
  inst.shakeElapsed += dt
  const t = 1 - inst.shakeElapsed / inst.shakeDuration
  const amp = inst.shakeAmp * t
  inst.shakeOffsetX = Math.round((Math.random() - 0.5) * 2 * amp)
  inst.shakeOffsetY = Math.round((Math.random() - 0.5) * 2 * amp)
}

/**
 * Runs the shake on with the camera left where it stands (the hero is
 * gone: bitten, there is nobody to follow).
 * @param {Object} inst - Camera instance
 * @param {number} dt - Delta time in seconds
 */
export function shakeInPlace(inst, dt) {
  updateShake(inst, dt)
  if (inst.placedX === null) return
  const { glide } = inst
  if (!glide) return showAt(inst, inst.placedX, inst.placedY)
  glide.sec += dt
  const t = Math.min(1, glide.sec / glide.whole)
  const share = t * t * (3 - 2 * t)
  showAt(inst, alignCamToGrid(inst.k.width(), glide.x + (inst.placedX - glide.x) * share), alignCamToGrid(inst.k.height(), glide.y + (inst.placedY - glide.y) * share))
}

/**
 * Sends the camera gliding from where it stands to where it will stand with
 * the hero at a spot (nobody is there yet: he comes back there). shakeInPlace
 * moves it on; putting it onto the hero (snapToHero) ends it.
 * @param {Object} inst - Camera instance
 * @param {number} heroX - His world X there
 * @param {number} heroY - His world Y there
 * @param {number} sec - How long it glides
 */
export function beginGlide(inst, heroX, heroY, sec) {
  const from = { x: inst.placedX, y: inst.placedY }
  showSpan(inst, null)
  snapToHero(inst, heroX, heroY)
  if (from.x === null) return
  inst.glide = { ...from, sec: 0, whole: sec }
  showAt(inst, from.x, from.y)
}

/**
 * Names a span of the world to keep in view this frame, as far as the
 * hero keeps his room (see SHOW_MARGIN): the camera eases across to it,
 * and back once there is none.
 * @param {Object} inst - Camera instance from create()
 * @param {{x1: number, x2: number, margin: number, side: number}|null} span - World X span (null: none); `margin` and `side`: its own shares in place of SHOW_MARGIN and HERO_SIDE
 */
export function showSpan(inst, span) {
  inst.span = span
}

/**
 * Follows the hero: at once horizontally, eased vertically (only where the
 * screen is shorter than the playfield, and with a vertical rest only above
 * its riseY), never past the playfield's edges.
 * @param {Object} inst - Camera instance from create()
 * @param {number} heroX - Hero world X (anchor centre)
 * @param {number} heroY - Hero world Y (anchor centre)
 * @param {boolean} [pixelAlignX=true] - Snap cam X so the hero outline stays crisp
 * @param {boolean} [freeY=false] - Follow him vertically everywhere (ignore the rest)
 */
export function followHero(inst, heroX, heroY, pixelAlignX = true, freeY = false, filmShare = 0) {
  //
  // A film (Valera's flight) aims the camera at something else than the hero:
  // as far as it has taken over (filmShare 0..1) the camera centres on that
  // point — no upright look-ahead, and free to rise above the playfield's top
  // (its sky band shows there) instead of keeping the hero's framing.
  //
  const clamped = clampCamY(inst, keepGround(inst, followY(inst, heroY, freeY) - inst.raise, heroY, freeY))
  const targetY = filmShare > 0 ? clamped + (Math.min(inst.maxCamY, heroY) - clamped) * filmShare : clamped
  inst.camY += (targetY - inst.camY) * Math.min(1, inst.k.dt() * (filmShare > 0 ? FILM_FOLLOW_Y_RATE : FOLLOW_Y_RATE))
  placeCamera(inst, heroX, pixelAlignX, filmShare)
}

/**
 * Turns the camera aside from where it has been placed this frame, to
 * centre on an X — past the playfield's left edge too, as far as the
 * level's art carries on there (filmPassLeft).
 * @param {Object} inst - Camera instance from create()
 * @param {number} x - World X to centre on
 * @param {number} share - How far it has turned there (0..1)
 */
export function turnAside(inst, x, share) {
  const aim = Math.max(inst.minCamX - inst.filmPassLeft, Math.min(inst.maxCamX, x))
  showAt(inst, alignCamToGrid(inst.k.width(), inst.placedX + (aim - inst.placedX) * share), inst.placedY)
}

/**
 * Puts the camera straight onto the hero (spawn, respawn, teleports).
 * @param {Object} inst - Camera instance from create()
 * @param {number} heroX - Hero world X (anchor centre)
 * @param {number} heroY - Hero world Y (anchor centre)
 * @param {boolean} [freeY=false] - Follow him vertically everywhere (ignore the rest)
 */
export function snapToHero(inst, heroX, heroY, freeY = false) {
  inst.glide = null
  inst.camY = clampCamY(inst, keepGround(inst, followY(inst, heroY, freeY) - inst.raise, heroY, freeY))
  Lead.reset(inst.lead, heroX)
  placeCamera(inst, heroX, true, 0, true)
}

/**
 * Nudges the hero onto the vertical screen-pixel grid — keeps his outline
 * crisp whatever the camera does vertically.
 * @param {Object} k - Kaplay instance
 * @param {Object} heroInst - Hero instance
 * @param {number} camY - Current camera world Y
 */
export function snapHeroScreenY(k, heroInst, camY) {
  const ch = heroInst?.character
  if (!ch?.pos || heroInst?.isSubmerging) return
  const halfH = k.height() / 2
  const screenY = ch.pos.y - camY + halfH
  const target = Math.round(screenY)
  const delta = target - screenY
  delta !== 0 && (ch.pos.y += delta)
}
//
// World X for a parallax sprite. Speed is the layer's camera-follow fraction:
// 1.0 = moves with the world, lower values lag behind (Owlboy-style).
//
export function getParallaxDrawX(inst, speed, horizBleed = 0) {
  const scroll = inst.k.getCamPos().x - inst.minCamX
  return scroll * (1 - speed) - horizBleed
}

/**
 * How far down the view has gone from the playfield's top: what hangs in the
 * sky, laid out under that top, is drawn as much lower to keep its place on
 * the screen (a screen lower than the playfield never shows the top itself).
 * @param {Object} inst - Camera instance from create()
 * @returns {number} World px
 */
export function getHangingDrawY(inst) {
  return inst.k.getCamPos().y - inst.minCamY
}
//
// Sets the camera at the hero's X (led, moved over to the span shown,
// clamped) and the eased camera Y, both on the whole-pixel grid, plus the
// shake (vertically kept off the world's bottom: shakeWithin).
//
function placeCamera(inst, heroX, pixelAlignX, filmShare = 0, snap = false) {
  const k = inst.k
  const lead = filmShare > 0 ? inst.lead.leadX * (1 - filmShare) : Lead.update(inst.lead, k, heroX, inst.viewW)
  filmShare > 0 && (inst.lead.lastX = null)
  const ledX = heroX + lead
  filmShare > 0 || Lead.settle(inst.lead, heroX, Math.max(inst.minCamX, Math.min(inst.maxCamX, ledX)))
  const aimX = ledX + showShift(inst, heroX, ledX, snap) * (1 - filmShare)
  const clampedX = Math.max(inst.minCamX, Math.min(inst.maxCamX, aimX))
  //
  // A film's subject near the playfield's left side (Valera on the island)
  // is still centred: as far as the film has taken over, the camera may pass
  // that edge by up to filmPassLeft, where the level's art carries on.
  //
  const filmX = Math.max(inst.minCamX - inst.filmPassLeft, Math.min(inst.maxCamX, aimX))
  const desiredCamX = clampedX + (filmX - clampedX) * filmShare
  const camX = pixelAlignX && desiredCamX === aimX
    ? alignCamXForSubject(k, heroX, desiredCamX)
    : alignCamToGrid(k.width(), desiredCamX)
  const camY = alignCamToGrid(k.height(), inst.camY)
  inst.placedX = camX
  inst.placedY = camY
  showAt(inst, camX, camY)
}
//
// The view at a camera place, shaken.
//
function showAt(inst, camX, camY) {
  inst.k.setCamPos(camX + inst.shakeOffsetX, camY + shakeWithin(camY, inst.shakeOffsetY, inst.minCamY, inst.maxCamY))
}
//
// A vertical shake's offset at a camera height: the world's art ends a
// screen half under maxCamY (the canvas's bare backdrop shows past it, a
// pale strip), so a shake that would take the camera lower is turned
// upward — and one that would take it over minCamY downward, where there
// is room (above, only sky like that backdrop shows).
//
function shakeWithin(at, off, lo, hi) {
  if (at + off > hi) return -off
  return at + off < lo && at - off <= hi ? -off : off
}
//
// The camera Y lowered so the ground shows under the hero (see
// GROUND_SHOW) as far as his head keeps its room — not while it follows
// him everywhere (freeY: down in the pit's cave).
//
function keepGround(inst, y, heroY, freeY) {
  if (inst.groundY === null || freeY) return y
  const halfH = inst.k.height() / 2
  return Math.max(y, Math.min(inst.groundY + GROUND_SHOW - halfH, heroY - HEAD_ROOM + halfH))
}
//
// How far the camera stands across from where it leads (ledX) to show
// the level's span (see SHOW_MARGIN): eased there (at once on a snap).
//
function showShift(inst, heroX, ledX, snap) {
  const target = showTarget(inst, heroX, ledX) - ledX
  inst.showDx = snap ? target : inst.showDx + (target - inst.showDx) * (1 - Math.exp(-SHOW_EASE * inst.k.dt()))
  return inst.showDx
}
//
// Where the camera's X shows the level's span with its margin, nearest
// where it leads (its middle where it does not fit) — the hero kept his room
// from the view's sides first.
//
function showTarget(inst, heroX, ledX) {
  const span = inst.span
  if (!span) return ledX
  const halfW = inst.k.width() / 2
  const margin = inst.viewW * (span.margin ?? SHOW_MARGIN)
  const room = inst.viewW * (span.side ?? HERO_SIDE)
  const least = span.x2 + margin - halfW
  const most = span.x1 - margin + halfW
  const shown = least > most ? (least + most) / 2 : Math.max(least, Math.min(most, ledX))
  return Math.max(heroX + room - halfW, Math.min(heroX - room + halfW, shown))
}
//
// The hero Y the camera centres on: his own, or the rest height raised by
// how far he is above riseY.
//
function followY(inst, heroY, freeY) {
  const { rest } = inst
  if (!rest || freeY) return heroY
  return rest.restY + Math.min(0, heroY - rest.riseY)
}
function clampCamY(inst, y) {
  return Math.max(inst.minCamY, Math.min(inst.maxCamY, y))
}
//
// Kaplay maps world to screen as (subject - camPos) + screenSize/2. When the
// window is an odd width the screen centre is fractional (e.g. 960.5), so
// camPos === subject still lands the hero on a half-pixel column and the 1 px
// outline shimmers — most visible while running. Offset camPos so the subject
// renders on an integer screen coordinate instead.
//
function alignCamXForSubject(k, subjectX, desiredCamX) {
  const halfW = k.width() / 2
  return subjectX + halfW - Math.round(subjectX - desiredCamX + halfW)
}
//
// Camera position whose world-to-screen offset is a whole number of pixels,
// so the world itself lands on the screen-pixel grid.
//
function alignCamToGrid(screenSize, cam) {
  const half = screenSize / 2
  return half - Math.round(half - cam)
}
