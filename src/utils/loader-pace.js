//
// How fast the loader's stalk grows (loader-stage.js): evenly through the whole of a load, however unevenly the load
// tells of itself. A report is only a mark on the way, not a share of the time: the cave's last ten per cent take
// half of its load, and a stalk that grew by the reports stood at its end for seconds.
//
// What is known of a way (its `habit`): how long it took the last time (`sec`) and what share of that time had gone at
// each of its reports (`marks`: [report %, share]), noted on this very device (habitOf; boot-loader.js keeps it) or,
// before the first time, HABITS. A report so tells what share of the time is gone, and how long this load takes in all: its own
// pace counts the more, the more of it is over (TRUST). Between two reports the share goes on by the clock up to the
// next one's: there it slows down (SLACK of the way before it) and, the report late, goes on past it ever slower (PAST of what is left), so
// that a slow device or line neither stops the stalk nor lets it run to its end early. The stalk follows that share (FOLLOW
// a second, eased over EASE_SEC), never slower than SLOWEST of the pace it would have to the end.
//
// Nothing of the page is used here: the loader's worker imports it.
//
const FULL = 100
const EASE_SEC = 0.25
const TRUST = 0.12
const OWN_PACE = { least: 0.2, most: 8 }
const SLACK = 0.4
const PAST = 0.75
const PAST_PACE = 0.6
const FOLLOW = 1.4
const SLOWEST = 0.5
const NEAR_GAP = 0.02
const LAST = 0.97
//
// Marks nearer to each other than this share of the time are kept as one; a load shorter or longer than these (s) tells nothing.
//
const MARK_GAP = 0.03
const NOTED_SEC = { least: 0.4, most: 90 }
const SLOWER_MOST = 8
//
// The ways as a computer went on them for the first time (`boot`: the page opened right at the scene, its engine and code coming in too).
//
const PLAIN = { sec: 3, marks: [[30, 0.2], [90, 0.8]] }
const HABITS = {
  'boot ready': { sec: 1.8, marks: [[3, 0.46], [45, 0.5], [95, 0.61]] },
  'boot menu': { sec: 4.8, marks: [[2, 0.43], [26, 0.47], [45, 0.94]] },
  'boot lesson-forest.0': { sec: 4.8, marks: [[26, 0.36], [41.7, 0.42], [46.7, 0.69], [49.8, 0.8], [94.4, 0.89]] },
  'boot lesson-cave.0': { sec: 7.8, marks: [[45, 0.07], [86.4, 0.14], [90.8, 0.29], [92.9, 0.39], [95, 0.58], [95.5, 0.7], [97.5, 0.81], [99, 0.88]] },
  menu: { sec: 2.4, marks: [[59.3, 0.09], [75.5, 0.27], [84.6, 0.45], [90, 0.88]] },
  'lesson-forest.0': { sec: 2.1, marks: [[28, 0.01], [38, 0.36], [60.3, 0.49], [87.6, 0.65], [94.4, 0.75], [97.5, 0.9]] },
  'lesson-cave.0': { sec: 5, marks: [[92.8, 0.02], [92.88, 0.18], [93.5, 0.36], [94, 0.55], [95.5, 0.72], [98, 0.84], [99, 0.9]] }
}

/**
 * @returns {Object} Pace instance: nothing of the load known yet
 */
export function create() {
  return { habit: PLAIN, gone: 0, share: 0, next: 1, sec: PLAIN.sec, since: 0, speed: 0 }
}

/**
 * What is known of a way: noted on this device, or before it was ever gone here the measured one, as much slower as the
 * slowest of the ways noted here was (no faster: a second visit takes its bakes ready from the store).
 * @param {string} way - Its name (boot-loader.js wayOf)
 * @param {Object} noted - The habits noted on this device, by way
 * @returns {{sec: number, marks: Array<Array<number>>}} Habit
 */
export function habitFor(way, noted) {
  if (noted[way]) return noted[way]
  const { sec, marks } = HABITS[way] ?? PLAIN
  const slower = Object.keys(noted).reduce((most, name) => Math.max(most, noted[name].sec / (HABITS[name]?.sec ?? Infinity)), 1)
  return { sec: sec * Math.min(SLOWER_MOST, slower), marks }
}

/**
 * A load begins (or turns out to be another one than thought: `goesOn`).
 * @param {Object} inst - Pace instance
 * @param {{sec: number, marks: Array<Array<number>>}} habit - What is known of its way
 * @param {boolean} goesOn - The time gone is kept
 */
export function begin(inst, habit, goesOn) {
  inst.habit = habit
  if (goesOn) return
  inst.gone = 0
  inst.share = 0
  inst.speed = 0
  retime(inst)
}

/**
 * Takes a report of the load; one that tells less than an earlier one changes nothing.
 * @param {Object} inst - Pace instance
 * @param {number} pct - Report, 0 … 100
 */
export function report(inst, pct) {
  const share = shareAt(inst.habit.marks, pct)
  if (share <= inst.share) return
  inst.share = share
  retime(inst)
}

/**
 * Moves its clock on by a frame.
 * @param {Object} inst - Pace instance
 * @param {number} dt - Seconds
 * @param {number} grown - How much of its way the stalk has grown, 0 … 1
 * @returns {number} How much it grows in this frame
 */
export function onUpdate(inst, dt, grown) {
  const before = shareNow(inst)
  inst.gone += dt
  inst.since += dt
  const share = shareNow(inst)
  const pace = dt > 0 ? (share - before) / dt : 0
  const least = SLOWEST * (1 - grown) / Math.max(inst.sec * (1 - share), inst.gone * SLOWEST)
  inst.speed += (Math.max(least, pace + (share - grown) * FOLLOW) - inst.speed) * (1 - Math.exp(-dt / EASE_SEC))
  return inst.speed * dt
}

/**
 * What a load over now tells of its way.
 * @param {Array<{pct: number, at: number}>} reports - Its reports, each higher than the one before; when (ms from its start)
 * @param {number} ms - How long it took
 * @returns {{sec: number, marks: Array<Array<number>>}|null} Habit, null when it tells nothing
 */
export function habitOf(reports, ms) {
  const sec = ms / 1000
  if (sec < NOTED_SEC.least || sec > NOTED_SEC.most) return null
  const marks = []
  reports.forEach(({ pct, at }) => {
    const share = at / ms
    const last = marks[marks.length - 1]
    if (last && share - last[1] < MARK_GAP) last[0] = roundTo(pct, 100)
    else marks.push([roundTo(pct, 100), roundTo(share, 1000)])
  })
  return { sec: roundTo(sec, 100), marks }
}
//
// How long all of this load takes, as its last report has it, and the share of the time gone by the next one.
//
function retime(inst) {
  const { habit, gone, share } = inst
  const trust = share ** 2 / (share ** 2 + TRUST ** 2)
  const own = share ? Math.max(habit.sec * OWN_PACE.least, Math.min(habit.sec * OWN_PACE.most, gone / share)) : 0
  inst.since = 0
  inst.sec = habit.sec * (1 - trust) + own * trust
  inst.next = habit.marks.find(mark => mark[1] > share + NEAR_GAP)?.[1] ?? 1
}
//
// The share of the time gone now (see the header).
//
function shareNow({ share, next, sec, since }) {
  const gap = next - share
  const way = since / (sec * gap)
  if (way < 1 - SLACK) return share + gap * way
  const late = way - (1 - SLACK)
  const past = Math.max(0, since - sec * gap) / (sec * PAST_PACE)
  return share + gap * (1 - SLACK * Math.exp(-late / SLACK)) + (1 - next) * PAST * (1 - 1 / (1 + past))
}
//
// The share of the time gone at a report, between two of the marks too.
//
function shareAt(marks, pct) {
  let from = [0, 0]
  for (const mark of marks) {
    if (pct <= mark[0]) return from[1] + (mark[1] - from[1]) * (pct - from[0]) / (mark[0] - from[0] || 1)
    from = mark
  }
  return from[1] + (LAST - from[1]) * (pct - from[0]) / (FULL - from[0] || 1)
}
function roundTo(value, parts) {
  return Math.round(value * parts) / parts
}
