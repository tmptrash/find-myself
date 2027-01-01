//
// What a stalk-eye (forest-chain-buoy.js) is up to on its own: it dozes off now and then, and is afraid of the centipede and of bombs.
//
// SLEEP. Left alone for WAIT s (nobody under it: the hero within ALONE px wakes it, or a knock on its stalk) its lid grows heavy: by DOZE (s, how far it is down) it
// comes down, flies up again, and shuts, its stalk sinking over in an arc (DROOP) to a side. It sleeps for LASTS s, rocking and snuffling as it
// breathes, one breath in BREATH.sec s (onBreath: in, and out at `out` of it). Once it is fast asleep a bird may sit down on it (tree-birds.js); after SITS s of that it wakes, and throws it off.
//
// FEAR. With any part of the centipede by its foot (`reach` px aside, `tall` px over or under the ground line) it shuts its eye and shrinks down, straight and shorter by `shrink`,
// and sways no more but trembles all over (SHIVER: its eye goes so many px to either side, by two waves of so many rad/s, so that it is never even); it stays so for `after` s once that is gone. FEAR.up, FEAR.down: how fast it comes and goes (1/s).
// So it does before a bomb: one that comes loose within BOMB.drop px of it, and one that bursts within BOMB.burst px. The farther, the later the noise gets to
// it (BOMB.pace px/s) and the sooner it is over it: BOMB.holds s right by it, BOMB.least s at the end of its reach.
//
const WAIT = { least: 14, range: 28 }
const AGAIN = 5
const ALONE = 165
const LASTS = { least: 24, range: 20 }
const DOZE = [[0, 0], [0.9, 0.6], [1.15, 0.25], [2.2, 0.8], [2.45, 0.45], [3.6, 1]]
const DOZE_SEC = DOZE[DOZE.length - 1][0]
const DROOP = { bend: 1.05, curl: 2.4, breath: 0.075 }
const BREATH = { sec: 3.4, out: 0.45 }
const SITS = { least: 4, range: 4 }
const STARTLE = 130
const FEAR = { reach: 75, tall: 90, shrink: 0.26, after: 1.3, up: 9, down: 2.2, least: 0.01 }
const SHIVER = { px: 1.5, fast: 71, slow: 47 }
const BOMB = { drop: 330, burst: 750, pace: 3200, holds: 3.2, least: 1.2 }
const TAU = Math.PI * 2

/**
 * What of it an eye keeps (spread into it as it is made).
 * @returns {{sleep: Object, fear: Object}}
 */
export function newMood() {
  return {
    sleep: { isOn: false, t: 0, wait: pick(WAIT), lasts: 0, side: 1, breath: 0, hasBird: false, sat: 0, sits: 0 },
    fear: { level: 0, left: 0, comesIn: 0, holds: 0 }
  }
}

/**
 * Runs an eye's own life on.
 * @param {Object} buoy - The eye
 * @param {{x: number, y: number}|null} hero - The hero (null: nobody it minds)
 * @param {Array<{x: number, y: number}>|null} foe - The centipede's segments (null: it is not about)
 * @param {(buoy: Object, isOut: boolean) => void} onBreath - It breathes in, or out, asleep
 * @param {number} dt - Frame delta
 */
export function onUpdate(buoy, hero, foe, onBreath, dt) {
  fearOn(buoy, foe, dt)
  const { sleep } = buoy
  const isDisturbed = isAfraid(buoy) || buoy.joltCool > 0 || buoy.landHoldLeft > 0 || (hero !== null && Math.abs(hero.x - buoy.x) < ALONE)
  if (!sleep.isOn) {
    sleep.wait = isDisturbed || buoy.watches ? Math.max(AGAIN, sleep.wait) : sleep.wait - dt
    sleep.wait <= 0 && fallAsleep(sleep)
    return
  }
  if (isDisturbed) return startUp(buoy)
  sleep.t += dt
  breathe(buoy, onBreath, dt)
  sleep.sat = sleep.hasBird ? sleep.sat + dt : 0
  if (sleep.hasBird ? sleep.sat > sleep.sits : sleep.t > sleep.lasts) wake(buoy)
  sleep.hasBird = false
}

/**
 * A bomb comes loose, or bursts: whoever is near enough is frightened.
 * @param {Object} buoy - The eye
 * @param {number} x - World X of the bomb
 * @param {boolean} hasBurst - It bursts, not only falls
 */
export function onBomb({ x: eyeX, fear }, x, hasBurst) {
  const far = Math.abs(x - eyeX)
  const reach = hasBurst ? BOMB.burst : BOMB.drop
  if (far > reach) return
  fear.comesIn = far / BOMB.pace
  fear.holds = BOMB.holds + (BOMB.least - BOMB.holds) * far / reach
}

/**
 * Ends its sleep.
 * @param {Object} buoy - The eye
 */
export function wake({ sleep }) {
  if (!sleep.isOn) return
  sleep.isOn = false
  sleep.wait = pick(WAIT)
}

/**
 * Whether it is fast asleep: a bird may sit down on it.
 * @param {Object} buoy - The eye
 * @returns {boolean}
 */
export function isFastAsleep({ sleep }) {
  return sleep.isOn && sleep.t > DOZE_SEC
}

/**
 * A bird sits on it (told every frame it does).
 * @param {Object} buoy - The eye
 */
export function bear({ sleep }) {
  sleep.hasBird = true
}

/**
 * Whether it is afraid now.
 * @param {Object} buoy - The eye
 * @returns {boolean}
 */
export function isAfraid({ fear }) {
  return fear.left > 0
}

/**
 * Whether it is awake and afraid of nobody: free to look about.
 * @param {Object} buoy - The eye
 * @returns {boolean}
 */
export function isCalm(buoy) {
  return !buoy.sleep.isOn && !isAfraid(buoy)
}

/**
 * How its stalk hangs over, if that is up to its mood.
 * @param {Object} buoy - The eye
 * @param {{bend: number, curl: number}} out - Written: the bow (forest-stalk-lean.js)
 * @returns {boolean} Whether it is
 */
export function droopOf(buoy, out) {
  if (isCalm(buoy)) return false
  const { sleep } = buoy
  out.curl = DROOP.curl
  out.bend = isAfraid(buoy) ? 0 : sleep.side * (DROOP.bend * dozeAt(sleep.t) + DROOP.breath * Math.sin(sleep.breath * TAU))
  return true
}

/**
 * How far down its mood holds its upper lid.
 * @param {Object} buoy - The eye
 * @returns {number} 0 open … 1 shut
 */
export function shutOf(buoy) {
  return isAfraid(buoy) ? 1 : buoy.sleep.isOn ? dozeAt(buoy.sleep.t) : 0
}

/**
 * How much of its swaying is left, how long its stalk is and how far it trembles aside now.
 * @param {Object} buoy - The eye
 * @param {number} time - Seconds
 * @param {{sway: number, long: number, shiver: number}} out - Written: shares of the usual, and the eye's px aside
 * @returns {{sway: number, long: number, shiver: number}} `out`
 */
export function stiffnessOf({ seed, fear: { level } }, time, out) {
  out.sway = 1 - level
  out.long = 1 - FEAR.shrink * level
  out.shiver = level > 0 ? SHIVER.px * level * (Math.sin(time * SHIVER.fast + seed) + Math.sin(time * SHIVER.slow + seed * 2)) / 2 : 0
  return out
}
function pick({ least, range }) {
  return least + Math.random() * range
}
function fearOn(buoy, foe, dt) {
  const { fear } = buoy
  const isBy = foe !== null && foe.some(({ x, y }) => Math.abs(x - buoy.x) < FEAR.reach && Math.abs(y - buoy.groundY) < FEAR.tall)
  fear.left = isBy ? Math.max(FEAR.after, fear.left) : Math.max(0, fear.left - dt)
  fear.comesIn -= dt
  if (fear.holds > 0 && fear.comesIn <= 0) {
    fear.left = Math.max(fear.left, fear.holds)
    fear.holds = 0
  }
  const wanted = Number(fear.left > 0)
  fear.level += (wanted - fear.level) * Math.min(1, dt * (wanted ? FEAR.up : FEAR.down))
  if (!wanted && fear.level < FEAR.least) fear.level = 0
}
function fallAsleep(sleep) {
  sleep.isOn = true
  sleep.t = 0
  sleep.lasts = DOZE_SEC + pick(LASTS)
  sleep.sits = pick(SITS)
  sleep.sat = 0
  sleep.breath = 0
  sleep.side = Math.random() < 0.5 ? -1 : 1
}
//
// Woken by somebody it starts up.
//
function startUp(buoy) {
  buoy.joltV[buoy.joltV.length - 1] -= buoy.sleep.side * STARTLE / buoy.give.dense
  wake(buoy)
}
function breathe(buoy, onBreath, dt) {
  const { sleep } = buoy
  const was = sleep.breath
  sleep.breath = (was + dt / BREATH.sec) % 1
  if (!isFastAsleep(buoy)) return
  sleep.breath < was && onBreath(buoy, false)
  was < BREATH.out && sleep.breath >= BREATH.out && onBreath(buoy, true)
}
function dozeAt(t) {
  const next = DOZE.findIndex(([at]) => at > t)
  if (next < 0) return 1
  const [from, a] = DOZE[next - 1]
  const [to, b] = DOZE[next]
  return a + (b - a) * (t - from) / (to - from)
}
