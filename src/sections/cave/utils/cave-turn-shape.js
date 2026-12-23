//
// The shape of a long body turning round where it lies, seen from above: a
// bend runs down it from its neck to its tail's tip, so its front half has
// come round while its back half still lies the old way. It keeps its length
// all through: only the way each stretch of it points changes, always round
// through the viewer's side.
//
// A stretch starts to turn BEND_LAG of the turn's length after its head did
// (the more, the tighter the bend that runs down it). The head is stiff: all
// of it turns as one. The turn starts and ends softly (SOFT: how much of it).
//
const BEND_LAG = 2
const SOFT = 0.65
const HALF = 0.5

/**
 * Creates the shape of a body of `count` points (tail first).
 * @param {number} count - Its points
 * @param {number} length - Its length (px)
 * @param {number} head - How long its stiff head is (px)
 * @returns {Object} Shape: `at` px along the line it lies on from the turn's pivot (the way it headed before the turn: more), `z` px towards the viewer, `c` and `s` the way each point heads (c: 1 the old way, -1 the new one; s: how much towards the viewer)
 */
export function create(count, length, head) {
  return {
    count,
    length,
    head,
    at: new Float32Array(count),
    z: new Float32Array(count),
    c: new Float32Array(count).fill(1),
    s: new Float32Array(count)
  }
}

/**
 * Works out the shape at a moment of the turn.
 * @param {Object} inst - Shape
 * @param {number} u - How far the turn has come, 0 … 1
 * @param {number} pivot - The point of the body that stays where it is: px back from its snout
 */
export function pose(inst, u, pivot) {
  const { count, length, head, at, z, c, s } = inst
  const step = length / (count - 1)
  const on = (u + (smooth(u) - u) * SOFT) * (1 + BEND_LAG)
  for (let i = count - 1; i >= 0; i--) {
    const back = Math.max(0, (count - 1 - i) * step - head) / (length - head)
    const yaw = Math.PI * smooth(Math.max(0, Math.min(1, on - BEND_LAG * back)))
    c[i] = Math.cos(yaw)
    s[i] = Math.sin(yaw)
    at[i] = i === count - 1 ? 0 : at[i + 1] - (c[i] + c[i + 1]) * HALF * step
    z[i] = i === count - 1 ? 0 : z[i + 1] - (s[i] + s[i + 1]) * HALF * step
  }
  const p = Math.max(0, Math.min(count - 1, count - 1 - pivot / step))
  const a = Math.min(count - 2, Math.floor(p))
  const x0 = at[a] + (at[a + 1] - at[a]) * (p - a)
  for (let i = 0; i < count; i++) at[i] -= x0
}
function smooth(u) {
  return u * u * (3 - 2 * u)
}
