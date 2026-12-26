import * as Sound from './sound.js'
//
// What is heard of the hero's feet: his steps, his landings, the small steps he
// turns round by on the spot (TURN_LOUD as loud as a step of his run). A level puts its
// own sounds in place of the built-in ones (or null for none).
//
export const TURN_LOUD = 0.6

/**
 * The sound of a step as he runs.
 * @param {Object} inst - Hero inst
 */
export function playHeroRunStepFx(inst) {
  inst.sfx && inst.onPlayStepSound?.(inst)
}

/**
 * The sound of a foot coming down as he turns side on or back on the spot.
 * @param {Object} inst - Hero inst
 */
export function playHeroTurnStepFx(inst) {
  inst.sfx && inst.onPlayTurnStepSound?.(inst)
}

/**
 * The sound of a landing.
 * @param {Object} inst - Hero inst
 * @param {boolean} playJumpLandSound - Whether he comes down from a jump
 */
export function playHeroLandFx(inst, playJumpLandSound) {
  inst.onPlayLandSound?.(inst)
  playJumpLandSound && inst.onPlayJumpLandSound?.(inst)
}

/**
 * Gives a hero the built-in sounds of his feet (none with cfg.footFx false).
 * @param {Object} inst - Hero inst
 * @param {Object} cfg - Hero.create()'s config
 */
export function bindDefaultHeroFootFx(inst, cfg) {
  const isOn = cfg.footFx !== false
  inst.onPlayStepSound = isOn ? playStep : null
  inst.onPlayTurnStepSound = isOn ? playTurnStep : null
  inst.onPlayLandSound = isOn ? playLand : null
  inst.onPlayJumpLandSound = isOn ? playJumpLand : null
}
function playStep(hero) {
  hero.sfx && Sound.playStepSound(hero.sfx, hero.stepSoundScene)
}
function playTurnStep(hero) {
  Sound.playStepSound(hero.sfx, hero.stepSoundScene, TURN_LOUD)
}
function playLand(hero) {
  hero.sfx && Sound.playLandSound(hero.sfx, hero.stepSoundScene)
}
function playJumpLand(hero) {
  hero.sfx && Sound.playJumpSound(hero.sfx)
}
