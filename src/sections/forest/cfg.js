//
// Forest section tuning that is not colour (Forest colours are palette
// aliases in CFG.visual.colors.palette).
//
// Water flower by the left big tree (components/water-flower.js). Lengths in
// world px, times in seconds, speeds in px/s; the water volume is the share
// of one full drop.
//
const WATER_FLOWER = {
  height: 112,                      // Stem's foot to the top of its bell
  //
  // Drop growing out of the flower's bell: it starts tiny, swells and draws
  // out longer as it fills, then stops at its full size.
  //
  dropMaxRadius: 12,                // Belly radius of a full drop
  dropGrowDuration: 12.5,           // With regrowDelay: 15 s from a burst to the next full drop
  regrowDelay: 2.5,                 // Bare flower this long after a burst
  startDelay: 10,                   // Bare flower this long the first time the game starts
  //
  // Hanging motion: a slow sway round the flower and a soft wobble of the
  // drop; landings nearby kick both.
  //
  swayAmplitude: 0.05,              // Idle sway (radians)
  swaySpeed: 0.7,
  swayStiffness: 22,
  swayDamping: 2.4,
  wobbleStiffness: 140,
  wobbleDamping: 7,
  landingSwayKick: 1.2,             // Sway speed a landing adds (rad/s)
  //
  // Something running past pushes each leaf it goes through (rad/s2); a spring
  // takes it back. How the stem bends: utils/forest-water-flower-stem.js.
  //
  leafPush: 12,
  leafStiffness: 62,
  leafDamping: 3.4,
  landingWobbleKick: 2.2,           // Squash speed a landing adds (share/s)
  //
  // Landing trigger: the whole plant shakes from its foot up, and a full-size
  // drop falls once the shake has died down.
  //
  landingRadius: 56,                // Max distance from the stem's foot to the hero's landing X
  shakeDropDelay: 0.5,              // From the landing to the drop tearing off
  //
  // Fall and burst.
  //
  fallGravity: 1500,
  fallStretch: 0.0004,              // Stretch per px/s of fall speed
  fallMaxStretch: 0.2,
  burstSplashDrops: 40,
  burstSplashPower: 3.1,            // Splash drop speed share (1: a drip's splash)
  burstSpread: 0.9,                 // Share of the radius the water lands and splashes across
  //
  // Ground water.
  //
  puddleSpreadSpeed: 26,
  puddleWidth: 26,                  // Puddle half width for one full drop
  puddleThickness: 3.2,
  soilAbsorptionDuration: 3.5,
  soilDryingDuration: 9
}

//
// Apple bug living in a burrow by the left big tree (components/apple-bug.js).
// Lengths in world px, times in seconds, speeds in px/s, angles in radians.
//
const APPLE_BUG = {
  bodyLength: 80,                   // From its curled tail's bend to its snout
  bodyLift: 6.3,                    // Body's origin over the ground at rest, low in its trunk
  //
  // It moves in dashes: speed rises and falls over each dash (peak speed),
  // with a pause and a new pose between them. dashStart skips that share
  // of the speed's rise, so a dash starts that fast at once (0.5: at peak).
  //
  stroll: { speed: 130, dashMin: 0.9, dashMax: 1.8, pauseMin: 0.3, pauseMax: 0.8 },  // Long even runs, few stops
  fetch: { speed: 190, dashMin: 0.5, dashMax: 0.9, pauseMin: 0.03, pauseMax: 0.08 },  // ~110 px/s: on its way to an apple
  dart: { speed: 340, dashMin: 0.45, dashMax: 0.55, pauseMin: 0, pauseMax: 0.02, dashStart: 0.5 },  // Past the flower's drop: for the apple at once
  run: { speed: 300, dashMin: 0.4, dashMax: 0.6, pauseMin: 0.01, pauseMax: 0.04, dashStart: 0.5 },  // Home with an apple: hurries to hide it
  flee: { speed: 300, dashMin: 0.45, dashMax: 0.7, pauseMin: 0, pauseMax: 0.02, dashStart: 0.5 },  // Scared of the water: no stops
  //
  // Home before the centipede: no pauses, no slowing down at a dash's end, as
  // fast as it takes to be in first, from speed up to speedMost (330..600 px/s).
  //
  bolt: { speed: 440, speedMost: 800, dashMin: 3, dashMax: 3, pauseMin: 0, pauseMax: 0, dashStart: 0.5 },
  dive: { speed: 620, dashMin: 3, dashMax: 3, pauseMin: 0, pauseMax: 0, dashStart: 0.5 },  // Then down the shaft's wall, its tail after it at once
  turnDuration: 0.56,               // Its head round towards the viewer, its body after it
  turnHurried: 0.32,                // The same turn when it runs from something
  turnBolt: 0.16,                   // And with the centipede on its way to its burrow
  stepDuration: 0.085,
  stepLift: 4,
  //
  // Burrow: it goes in only with an apple or when something scares it.
  //
  hideMin: 3,                       // At the start and after a crawler sent it in
  hideMax: 6,
  waterScareReach: 70,              // The flower's water falling this near its body (across) scares it too
  scaredHide: 1,                    // After the flower's water hit it or fell near it: in and straight out again
  appleHideMin: 5,                  // After it took an apple home
  appleHideMax: 8,
  bombHideMin: 2,                   // After the burst of the bomb nearest its burrow (a short scare)
  bombHideMax: 4,
  mouthJumpReach: 30,               // The hero jumping this near its burrow's lips (px) drives it deeper in
  mouthHushMin: 4,                  // and keeps it there this long after his last jump (s)
  mouthHushMax: 6,
  bombCowerMin: 2,                  // Out in the open a burst makes it crouch and freeze this long (s)
  bombCowerMax: 3.5,
  crawlerFearReach: 150,            // A crawler eating this near sends it home; it keeps this far from one while out
  //
  // A crawler it can see (in front of it) coming closer: within
  // crawlerFreezeReach it stops, within crawlerCrouchReach it presses itself
  // to the ground (body lower by crouchDrop), closer than that (or one
  // closing in faster than crawlerSuddenSpeed, or turning to find one close
  // by) it runs into the burrow.
  //
  crawlerFreezeReach: 300,
  crawlerCrouchReach: 210,
  crawlerSuddenSpeed: 380,
  crouchDrop: 2.4,
  //
  // Coming out of a scare it only puts its head over the lip, waits
  // peekMin..peekMax and goes on out; a crawler within peekFearReach sends
  // it back down for peekHideMin..peekHideMax before it looks again.
  //
  peekMin: 1.2,
  peekMax: 2.2,
  peekFearReach: 340,
  peekHideMin: 1.5,
  peekHideMax: 3,
  peekHeadOut: 14,                  // How far the mouth shows over the lip while it peeks
  peekDive: 34,                     // How far down the wall it slides when it ducks
  peekSpeed: 90,
  lakeShare: 0.6,                   // Share of its outings spent hunting at the lake
  //
  // Lake hunt: it goes up to the very edge of the lake first (lakeStandMin
  // past it: its front feet on the last of the ground, its snout over the
  // water) and catches midges there with its tongue; every
  // standMin..standMax s it moves to another spot, up to lakeStandMax from
  // the edge and lakeStandApart from the one before.
  //
  lakeStandMin: 30,
  lakeStandMax: 135,
  lakeStandApart: 28,
  standMin: 2.4,
  standMax: 4.6,
  huntMin: 10,
  huntMax: 16,
  tongueReach: 140,
  //
  // Like a chameleon's: it aims (crouching, head up), the tongue flies out
  // at once and is reeled in slower.
  //
  tongueAim: 0.3,
  tongueOut: 0.09,
  tongueBack: 0.34,
  tongueWaitMin: 0.6,
  tongueWaitMax: 1.6,
  //
  // Strolls round the tree's foot on its right side.
  //
  wanderMin: 5,
  wanderMax: 10,
  wanderReach: 170,                 // Past the trunk's middle
  //
  // Apples it notices: falling or lying this far left and right of the trunk.
  //
  appleLeft: 200,
  appleRight: 300,
  //
  // The burrow: a shaft from a mouth on the ground down into a cave. After
  // it ran into the mouth with an apple the bug shows up in the cave's left
  // end, runs to the far end, stores or eats the apple and runs back.
  //
  tunnelWidth: 518,                 // Burrow picture width: the full-size bug fits the cave's narrow middle
  tunnelDepthShare: 0.85,           // Burrow picture's height as a share of its natural one: the cave lies higher, so a low screen shows all of it
  tunnelBugDark: 0.25,              // How dark the bug itself looks underground (a little darker than up top)
  tunnel: { speed: 170, dashMin: 0.5, dashMax: 0.9, pauseMin: 0.04, pauseMax: 0.12 },
  tunnelRush: { speed: 340, dashMin: 0.45, dashMax: 0.6, pauseMin: 0, pauseMax: 0.02, dashStart: 0.5 },  // An apple fell up there: back out at once
  //
  // Out of the burrow in one jerk: a short crouch at the shaft's foot, then
  // up the wall in a single fast dash and a quick hop past the lip.
  //
  climbOutCrouch: 0.14,
  climbOut: { speed: 620, dashMin: 0.6, dashMax: 0.6, pauseMin: 0, pauseMax: 0, dashStart: 0.5 },
  climbOutHop: 0.1,                 // Seconds from the lip to the doorway beside it
  pileMax: 3,                       // Apples stored at the far end; with that many there it eats the next one
  eatBites: 8
}

//
// Valera (components/valera.js): a small winged lizard that flies on from stop
// to stop ahead of the hero and stays at the last one. Lengths in world px,
// times in seconds, speeds in px/s.
//
const VALERA = {
  wakeReach: 420,                   // Hero this near: it wakes and its pupils follow him now and then
  sleepReach: 560,                  // Hero farther on its perch: it falls asleep (eyes shut, breathing)
  fleeReach: 90,                    // Hero this near at a ground stop: he has come to it, it flies on to the next one
  flySpeed: 430,                    // Speed along its way through the air
  landDuration: 0.5,                // Descent onto the spot
  takeHold: 1.5,                    // Its tail winds round the branch or goes into the soil and puts down a root
  letGo: 0.4,                       // And lets go of the ground before it takes off
  unwind: 0.95                      // Or of the branch: its coils loosen, their end winds off
}

//
// Hint for a hero who never shook the water flower's drop loose himself
// (utils/forest-drop-hint.js): after this many deaths or this long on the
// move the apple bug bites the drop off for him, up to `bites` times.
//
const DROP_HINT = {
  deaths: 5,
  moveSeconds: 30,
  bites: 3
}

//
// The forest lake's water (components/lake.js over components/water.js):
// overrides of CFG.visual.water for a lake far shallower than the cave's —
// lower waves, and a lighter dark at its bottom so its sandy bed and
// pebbles still show.
//
const LAKE_WATER = {
  wave: { amplitude: 8, kick: 150, idleKick: 18 },
  gradient: { deepAlpha: 0.4 }
}

//
// The layers panel (utils/forest-layers.js, `?layers=1`): its see-through
// backing, its text, the line drawn over the watched animal and its bend
// points (and the ground line).
//
const LAYERS = {
  panel: '#0b1411',
  panelAlpha: 0.62,
  text: '#e9e3d2',
  marker: '#ffd166',
  joint: '#ff5a5a'
}

//
// The anthill (components/anthill.js). The nest in the soil: its back wall, darker to the
// roof, its floor, the crumbs of its walls (as the apple bug's burrow has them) and the shade
// round it. What is kept there, the line round each thing and the glint on it. The queen. The
// mound: its needles from the shaded to the lit, the earth under them, the crumbs, the holes.
//
const ANTHILL = {
  nest: { back: '#5a382c', deep: '#2b1915', floor: '#7a5140', crumb: '#7d5244', crumbLight: '#a5745f', crumbDark: '#4d2f27', shade: '#1a100d' },
  things: {
    seeds: ['#c99a52', '#a8743c', '#d9b26a', '#8a5a34', '#b9853f'],
    cocoons: ['#dcc08c', '#cfae76', '#e6cf9f'],
    grubs: ['#efe0bd', '#e6d2a6', '#f3e8cc'],
    eggs: ['#f3ead2', '#eadcb9', '#f7f0de'],
    rubbish: ['#4a3026', '#6b4a35', '#3a2620', '#83603f']
  },
  line: '#3a211a',
  glint: '#fff3d84d',
  queen: { body: '#6b3420', belly: '#8a4a2a', band: '#d09a5c', leg: '#4a2a1c', shine: '#e0a878' },
  mound: {
    pellets: ['#4a2e22', '#64412d', '#80563a', '#9c6e48', '#b88a5c', '#d2a878'],
    needles: ['#8a5f38', '#b0834b', '#d0a765'],
    base: '#4a2f20',
    line: '#2e1c14',
    crumbs: ['#5c3d2c', '#77513a', '#4a3024', '#8f6748'],
    hole: '#1c110d'
  }
}

export const FOREST_CFG = {
  layers: LAYERS,
  anthill: ANTHILL,
  lakeWater: LAKE_WATER,
  waterFlower: WATER_FLOWER,
  appleBug: APPLE_BUG,
  valera: VALERA,
  dropHint: DROP_HINT
}
