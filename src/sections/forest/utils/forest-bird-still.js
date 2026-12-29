//
// Whether a bird (forest-tree-bird.js) lies otherwise than it was last laid: putting its mesh together is dear, and one that
// sits only breathes most of the time. How far each part of its pose may be off is the caller's to say: as far as cannot be
// seen where it is drawn. Its place in the world is not looked at.
//

/**
 * What a bird was last laid as: nothing yet.
 * @param {Object} stirs - How far off a part of the pose is a stir, part by part (radians, shares, px)
 * @param {number} gazeStirs - The same of its gaze
 * @returns {Object} Still inst
 */
export function create(stirs, gazeStirs) {
  return { stirs, gazeStirs, parts: Object.keys(stirs), isLaid: false, gazeX: 0, gazeY: 0, had: {} }
}

/**
 * Whether it lies otherwise than it was laid by what can be seen; notes how it lies now, if so.
 * @param {Object} inst - Still inst
 * @param {Object} pose - forest-tree-bird.js lay()'s
 * @returns {boolean}
 */
export function hasStirred(inst, pose) {
  if (inst.isLaid && isAlike(inst, pose)) return false
  const { parts, had } = inst
  for (let i = 0; i < parts.length; i++) had[parts[i]] = pose[parts[i]]
  inst.gazeX = pose.gaze.x
  inst.gazeY = pose.gaze.y
  inst.isLaid = true
  return true
}
function isAlike({ parts, stirs, gazeStirs, had, gazeX, gazeY }, pose) {
  if (Math.abs(gazeX - pose.gaze.x) > gazeStirs || Math.abs(gazeY - pose.gaze.y) > gazeStirs) return false
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (Math.abs(had[part] - pose[part]) > stirs[part]) return false
  }
  return true
}
