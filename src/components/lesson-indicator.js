import { CFG } from '../cfg.js'
import * as EyeHud from '../utils/eye-hud.js'
//
// The life eye of a level's HUD: its section's watching eye (EyeHud) in
// the top right corner of the playfield, EYE_HEIGHT px tall on the screen,
// blinking now and then, its pupil on the hero wherever he is (his place
// taken through the camera, so it finds him while a level zooms too).
// Hidden until it is revealed.
//
const EYE_HEIGHT = 88

/**
 * Creates the life HUD: the blinking eye whose pupil follows the hero. The
 * eye starts hidden; revealLifeHud() shows it.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay instance
 * @param {string} [cfg.art=EyeHud.EYE_ART.FOREST] - Which section's eye it is (EyeHud.EYE_ART)
 * @param {number} cfg.lifeHudPlayfieldRightX - Screen X of the eye's right edge
 * @param {number} cfg.lifeHudPlayfieldTopY - Screen Y of the eye's top edge
 * @returns {Object} Life HUD inst
 */
export function create(cfg) {
  const { k, art = EyeHud.EYE_ART.FOREST } = cfg
  EyeHud.load(k, art, EYE_HEIGHT)
  const inst = {
    k,
    art,
    x: cfg.lifeHudPlayfieldRightX - EyeHud.widthAt(art, EYE_HEIGHT),
    y: cfg.lifeHudPlayfieldTopY,
    lifeRevealed: false,
    hero: null,
    blink: EyeHud.create(k)
  }
  k.add([
    k.fixed(),
    k.z(CFG.visual.zIndex.ui),
    {
      update() {
        onUpdate(inst)
      },
      draw() {
        onDraw(inst)
      }
    }
  ])
  return inst
}

/**
 * Turns the eye's pupil toward a hero from now on.
 * @param {Object} inst - Life HUD inst from create()
 * @param {Object} heroInst - Playable hero inst (Hero.create)
 */
export function bindEyeHudLookAtHero(inst, heroInst) {
  inst.hero = heroInst
}

/**
 * Reveals the life eye in the top-right HUD.
 * @param {Object} inst - Life HUD inst from create()
 */
export function revealLifeHud(inst) {
  inst && (inst.lifeRevealed = true)
}
//
// Advances the eye's idle blink
//
function onUpdate(inst) {
  EyeHud.onUpdate(inst.blink, inst.k.dt())
}
//
// The eye in its corner, its pupil on the hero (straight ahead with none).
//
function onDraw(inst) {
  if (!inst.lifeRevealed) return
  const k = inst.k
  const pos = inst.hero?.character?.pos
  const at = pos ? k.toScreen(pos) : null
  EyeHud.onDraw(k, {
    art: inst.art,
    x: inst.x,
    y: inst.y,
    height: EYE_HEIGHT,
    frame: inst.blink.frame,
    targetX: at ? at.x : inst.x + EyeHud.widthAt(inst.art, EYE_HEIGHT) / 2,
    targetY: at ? at.y : inst.y + EYE_HEIGHT / 2,
    fixed: true
  })
}
