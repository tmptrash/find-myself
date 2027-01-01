//
// Master audio volume - all other volumes are calculated from this
//
const MASTER_VOLUME = 0.7
//
// Game-wide palette (single source of truth): what the game uses of the 96
// colours sampled from the forest level reference art; hue families the
// picture lacks (blue, pink) carry the same colour grade. Every colour used
// in game code MUST be one of these values (brightness via opacity is
// allowed). Rows are hue families, index 0 = darkest tone.
//
const PALETTE = {
  gray0: '#2d4141',
  gray1: '#444c4a',
  gray2: '#595b54',
  gray6: '#c9c7c1',
  gray7: '#f4f1de',
  sand0: '#5c5141',
  sand1: '#786652',
  sand2: '#86836b',
  sand4: '#c4b493',
  mauve1: '#74555c',
  mauve4: '#bda393',
  slate1: '#515a65',
  slate3: '#7b928c',
  slate4: '#91ac9a',
  rose0: '#513932',
  rose1: '#854f48',
  brown0: '#5b4039',
  brown1: '#6c534c',
  brown2: '#b17168',
  red0: '#9c4d4a',
  red2: '#bf5f5d',
  red3: '#cb694d',
  red4: '#e0a180',
  red5: '#debfa2',
  orange1: '#cc6548',
  orange2: '#bf7554',
  gold0: '#876341',
  gold1: '#a77b42',
  gold2: '#b1964b',
  gold3: '#d5b45c',
  gold4: '#f0d470',
  gold5: '#e5e3a7',
  green0: '#50682d',
  green1: '#657e33',
  green2: '#6f963d',
  green3: '#87b04c',
  green4: '#a6c55f',
  teal0: '#1f4c57',
  teal1: '#276666',
  teal2: '#3f7866',
  teal3: '#869e7f',
  cyan0: '#1c4c51',
  cyan1: '#3b6064',
  cyan2: '#26726e',
  cyan3: '#5a9c8c',
  cyan4: '#7eb495',
  cyan5: '#a6cda1',
  blue3: '#628da4',
  blue4: '#7da6b2',
  blue5: '#9fc2b9',
  pink3: '#ca7e87'
}

export const CFG = {
  game: {
    moveSpeed: 230,     // Hero run speed (px/s)
    jumpForce: 640,
    gravity: 2000,
    platformName: "platform",
    noCeilingTag: "noJumpCeiling", // Ground-only platforms that never block a jump from below or beside
    //
    // After a death the hero comes back safe for respawnGraceSec seconds
    // (no creature hunts or grabs him), blinking for the first
    // respawnBlinkSec of them.
    //
    respawnGraceSec: 3,
    respawnBlinkSec: 2,
    //
    // A hero who has fallen into the forest's lake is gone drownMaxSec
    // seconds later: he sinks to its floor and stands there till then.
    //
    drownMaxSec: 3
  },
  controls: {
    moveLeft: ['left', 'a', 'KeyA'],       // Move left (KeyA = physical key for any layout)
    moveRight: ['right', 'd', 'KeyD'],     // Move right (KeyD = physical key for any layout)
    jump: ['up', 'w', 'space', 'KeyW'],    // Jump (KeyW = physical key for any layout)
    moveDown: ['down', 's', 'KeyS'],       // Down (steering the cave's flies carrying the hero; KeyS = physical key)
    backToMenu: ['escape'],
    startGame: ['space', 'enter']
  },
  visual: {
    screen: {
      width: 1920,
      height: 1080
    },
    //
    // How much light the cave's ground is stripped of: its soil, the stones
    // laid in it and its burrows' soil cuts — the ground alone, not the far
    // wall behind the air, nothing of a lake or a pool (their beds too), the
    // stalk-eyes' roots, plants or animals. Each colour goes this share of
    // the way to groundShade once, when the picture is baked
    // (utils/ground-darkening.js): 0 is as it was, 1 all groundShade.
    //
    groundDarkening: 0.57,
    //
    // What the darkened ground goes over to (toward this, by
    // groundDarkening): a near-black with no red in it, which takes the
    // painted soil's red down — the cave's soil comes out #322722 on average.
    //
    groundShade: '#111413',
    //
    // Forest section world — wider than the viewport; the camera shows the
    // part of the fixed playfield round the hero (see forest-camera.js).
    //
    forest: {
      worldWidth: 4260,
      caveRoom: 220,                // How far the level goes on to the right past the point the open cave is laid from, so that its hollow shows whole
      sideMargin: 100,              // The world's walls, left and right of the playfield
      playfieldHeight: 1117,        // Playfield height inside the world's walls: fills a 1728x1117 screen
      //
      // The trees behind the level, in the menu's backdrop too: dead branches as each sheet's trunks and their contours are, what a tree may be
      // tinted with (an olive, a yellowed green, a blue-green, a deep teal), each row's own ground under its bushes,
      // the far row's air laid over its giants and dry trees, which are painted darker.
      //
      backTrees: {
        wood: { far: '#728d84', mid: '#2f5c5c' },
        woodEdge: { far: '#728d84', mid: '#254b4c' },
        veil: { far: '#9ea598' },
        tints: ['#6d7a3f', '#8a8a4a', '#2f7c86', '#123c44'],
        ground: { far: '#4f7f78', mid: '#4b7161', near: '#23504f' }
      },
      //
      // The leaves and petals a bomb bursts into, in the trees' own tones: contour, body, lit part.
      //
      burstLeaf: {
        red: { edge: '#4a1a1c', base: '#a82f38', lit: '#e8685c' },
        light: { edge: '#2f5a33', base: '#648a38', lit: '#aebd55' },
        deep: { edge: '#1c4038', base: '#33704a', lit: '#5f9a4c' },
        olive: { edge: '#33331a', base: '#5f6a2a', lit: '#858f3c' }
      }
    },
    //
    // Water shared by every level's lake (components/water.js); a level may
    // override any of it (its `tune`), its colours are its own.
    //
    water: {
      //
      // The surface's spring waves (utils/water-wave.js): px between points,
      // speed (px/s), damping (1/s), pull to rest (1/s²), max height (px),
      // how much sharper high crests are drawn, a splash of strength 1
      // (px/s), and the idle kicks keeping the still water barely alive
      // (px/s: the idle waves' size, every idleEvery..+idleRange s).
      //
      wave: {
        spacing: 8,
        speed: 160,
        damping: 0.7,
        tension: 1.2,
        amplitude: 14,
        crestSharp: 0.35,
        kick: 220,
        idleKick: 24,
        idleEvery: 0.2,
        idleRange: 0.4
      },
      //
      // The surface as a thin layer (water-surface.js): a faint main contour
      // (`contourAlpha`, `contourWidth` px) over a softly lit band
      // (`bandAlpha` fading out over `bandDepth` px).
      //
      surface: {
        contourAlpha: 0.38,
        contourWidth: 1,
        bandAlpha: 0.34,
        bandDepth: 8
      },
      //
      // The moving highlights on the surface (water-surface.js), in the
      // palette's `highlight` with its darker `highlightShade` under the main
      // ones: `brightness`, `shadeAlpha`; `density` how much of still water
      // carries one (0 … 1), `secondaryDensity` the same for the fainter ones
      // under the surface (at `secondaryBrightness`); `length` the mean px
      // one runs and `lengthVariation` how uneven (0 … 1); `thickness` px and
      // `thicknessVariation`; `drift` px/s they slide along; `calm` how
      // bright they are on still water, raised by a crest's sharpness
      // (`crestGain` per px), a slope (`slopeGain`) and the water's motion
      // (`motionGain`), which also wakes more of them (`exciteGain`).
      //
      highlight: {
        brightness: 0.9,
        shadeAlpha: 0.5,
        density: 0.42,
        secondaryDensity: 0.22,
        secondaryBrightness: 0.45,
        length: 56,
        lengthVariation: 0.55,
        thickness: 1.4,
        thicknessVariation: 0.9,
        drift: 7,
        calm: 0.3,
        crestGain: 0.35,
        slopeGain: 1.6,
        motionGain: 0.5,
        exciteGain: 0.35
      },
      //
      // The depth gradient in the palette's `depthLight` / `depthDark`:
      // `lightAlpha` at the top, gone `lightEnd` of the way down; dark from
      // `deepFrom` of the way down to `deepAlpha` at `deepTo` of it and on
      // to the bottom (`deepMid` of it half way); `intensity` scales both
      // (0: none).
      //
      gradient: {
        intensity: 1,
        lightAlpha: 0.2,
        lightEnd: 0.5,
        deepFrom: 0.1,
        deepTo: 1,
        deepAlpha: 0.85,
        deepMid: 0.3
      }
    },
    fonts: {
      regularFull: "'JetBrains Mono'",
      boldFull: "'JetBrains Mono Bold'",
      dialog: "'M PLUS Rounded 1c', 'JetBrains Mono Bold'"    // The forest dialog's: rounded letters
    },
    colors: {
      outline: "#000000",
      //
      // What the hero needs now, as it winks (halo.js): warm gold light
      //
      halo: {
        glow: "#FFCF4C",               // The round glow behind it
        edge: "#FFF4A7",               // The thin line round its outline
        tint: "#FFA230",               // Its own warmth
        gleam: "#FFF7B8",              // The gleam running over it
        shade: "#0C201F"               // What lies round it, a touch darker
      },
      //
      // The ?perf=1 readout's key numbers (perf-readout.js), each in its
      // own colour on the dark box; the labels stay white.
      //
      perf: {
        good: "#7ee787",               // Frames all on time (fps), none missed
        warn: "#f2cc60",               // fps while frames are missed
        bad: "#ff6b6b",                // Missed frames, long tasks
        frame: "#79c0ff",              // Frame time p95
        js: "#56d4dd",                 // The page's own time a frame (p95)
        late: "#d2a8ff",               // How late frame callbacks began (p95)
        heap: "#e3b341",               // The heap now
        growth: "#ffa657",             // Heap growth, collections
        load: "#ff4fd8",               // The last load's time: bright magenta, it stands out
        cached: "#7ee787",             // Bakes or files all taken from the cache
        fresh: "#f2cc60"               // Bakes or files made or fetched anew (a first load)
      },
      //
      // The FPS readout over a level's top left corner (fps-readout.js).
      //
      fps: {
        text: "#ffffff",               // Its numerals
        shadow: "#140d0b"              // Its drop shadow, brown-black
      },
      // Splash/menu colors
      menu: {
        platformColor: "#1A1A1A",      // Platform color (for menu background)
        closedBg: "#161616",           // Near-black backdrop of a level closed yet (lit enough for shadows)
        closedShadow: "#000000",       // The shadow the hero wondering on it stands on
        halo: "#070c08"                // Dark halo round the menu's frame, green-black
      },
      //
      // On-screen buttons on touch devices (run / jump, fullscreen, back), in
      // the levels' own inks: a see-through green-black face, cream icons
      // (a warm grey while pressed) with green-black contours, a green-black
      // rim on the Home Screen hint.
      //
      touchControls: {
        disc: PALETTE.gray0,
        rim: PALETTE.gray0,
        arrow: PALETTE.gray7,
        arrowShade: PALETTE.gray6,
        contour: PALETTE.gray0
      },
      //
      // Ready screen colors. The scene runs on a teal+orange
      // complementary palette so the on-boarding story already shows the
      // visual grammar the rest of the game speaks. Deep teal backs the
      // dark frame; warm amber/orange focal points (glints) provide the
      // complementary punch.
      //
      ready: {
        background: "#1A2530",         // The menu's backdrop
        skyTop: "#0D1E2C",             // Behind the painted sky (its top)
        air: "#14303F",                // The air the rows of trees sink into
        mist: "#2C5266",               // The mist between them
        moonGlow: "#C9B98F",
        birdAir: ["#325264", "#214256"],    // What the birds on the near and the middle trees sink into: those trees' own blue, the middle ones' darker than their leaves, for the paint left of a pale bird lightens it
        birdFront: "#FFFFFF",       // The bird of the front trees: as painted
        birdGreens: ["#62A3B4", "#5C94BC", "#6CB0AC"],    // Those birds, each seen through a mix of two next to each other: sea green, blue, cold green
        leafShade: "#0E1C22",          // The dark deep in the big trees' crowns
        hint: "#CFC3A0",               // Warm cream of the start hint (as the title's light)
        text: "#E6DAB6",               // Warm cream of the caption
        //
        // The two leaves of each of the language switch's arrows: the lit
        // half of a leaf, its shaded half, its vein and stalk, its contour.
        //
        arrowLeafLit: "#A3A548",
        arrowLeafShade: "#6A7A35",
        arrowLeafVein: "#D9CE8A",
        arrowLeafContour: "#14170C",
        titlePupil: "#1E1612",         // The pupils of the title's eyes on stalks (its mushrooms' caps): near-black brown
        titleGlint: "#FFF4E0",         // The glint on them
        soil: "#0B171D",               // The night the front plane is dimmed toward (teal-black)
        //
        // The soil's strata from under the moss down, each darker than the
        // one over it: brown earth, colder with depth; `frac`: its share
        // of the depth (the last fills the rest). On top of that the soil and
        // the stones behind the roots sink toward `soil` with depth,
        // soilDeepShade of the way at the screen's bottom.
        //
        soilLayers: [
          { color: "#453A2F", frac: 0.2 },
          { color: "#352E29", frac: 0.26 },
          { color: "#272423", frac: 0.27 },
          { color: "#191818" }
        ],
        rootAir: "#342C27",            // What the roots sink into: the soil's own brown
        soilDeepShade: 0.2
      },
      // Hero eye colors (pupils painted into the idle frames, menu text white)
      hero: {
        eyeWhite: "#FFFFFF",           // Eye white
        eyePupil: "#000000",           // Pupil
        eyeLid: "#2D2925",             // Edge of a lid closing over an eye (the eye rings' ink)
        dizzyLight: "#FFFFFF",         // Fireflies circling over his head after a fall
        sheetEdge: "#4D4740",          // hero.png's outline, for the soft edge left where its paper background is keyed out
        //
        // Live legs. Both take the body's own line colour, the near leg
        // the run body's own colour too, and both legs' joins its tone
        // there (all sampled from the bake; the colours under legNear only
        // until it is); the far leg is the sheet's grey one, toned down to
        // the graded body: the lit core its fill rounds to.
        //
        legNear: {
          outline: "#605B54",          // Line colour (both legs) before it is sampled
          joinFallback: "#C8BEB0",     // Body tone at the join before it is sampled
          bodyFallback: "#DDD4C6"      // Body colour (near leg) before it is sampled
        },
        legFar: {
          core: "#6E6A66"              // Lit core
        }
      },
      //
      // Game-wide palette. Semantic aliases only — every value is a reference
      // into the single PALETTE constant at the top of this file (no literals).
      //
      palette: {
        swatches: Object.values(PALETTE),
        //
        // FOREST palette balance (~70 / 20 / 10) — perception level: most of the
        // frame reads cool forest; earth is supporting; gold/orange are rare
        // accents so any warm spark draws the eye. Do not sprinkle gold across
        // parallax rows or ambient decor — reserve it for sky dawn, the lit
        // main tree, HUD/letters, and forestAttention beats.
        //
        // ~70% — dark / medium green & blue-green (void, sky, parallax, grass).
        // ~20% — warm earth (ground, wood, rocks, terracotta mushrooms).
        // ~10% — gold / orange (sparse; uneven placement is intentional).
        //
        // Forest void — near-black forest floor (green/teal, never pure black).
        //
        void: PALETTE.green0,
        //
        // Playfield frame — neutral darkest gray so no green rims the play zone.
        //
        playfieldOuter: PALETTE.gray0,
        //
        // Forest sky — a bright day: one even light blue, between these two.
        //
        forestSkyZenith: PALETTE.blue4,
        forestSkyMid: PALETTE.blue5,
        //
        // Depth-grade pivots: far rows dissolve into bright daylight air, mid
        // rows into light sage, the near row keeps nearly its own tones.
        //
        forestHaze: {
          far: PALETTE.blue5,
          mid: PALETTE.slate4,
          near: PALETTE.slate3
        },
        //
        // Cold forest shadow (green-blue), not neutral gray — for foliage depth.
        //
        forestShadow: PALETTE.teal0,
        lightGray: PALETTE.gray6,
        //
        // Predatory crawler: a painting (forest-centipede-picture.js), what it is seen through, and the flat colours of what an
        // open mouth shows.
        //
        predatorLit: '#FFFFFF',              // Its painting as it is
        predatorFar: '#9C96B0',              // What the far side's legs are seen through
        predatorSkull: '#4B5530',            // Its head under the painting as it turns to the viewer
        predatorContour: '#212B21',          // As the painting's
        predatorTooth: PALETTE.gold5,        // Bared as it hisses
        predatorTongue: PALETTE.pink3,       // Its forked tongue
        predatorMouth: PALETTE.red0,         // Inside the open mouth
        //
        // The bubble with the controls (forest-start-cloud.js): its cream, the
        // blue and the light streaks in it, the warm shade along its rim, the
        // rim's two browns, the letters and the heroes' shadows
        //
        startCloud: "#FBE9D8",
        startCloudSky: "#C6D0D5",
        startCloudLight: "#FEF6EA",
        startCloudWarm: "#D9AE88",
        startCloudRim: "#7B5C49",
        startCloudRimLight: "#9F8068",
        startCloudInk: "#4A3121",
        startCloudShadow: "#B0957F",
        dreamFirefly: PALETTE.gray7,       // White fireflies left where the hero's dream bubble bursts
        water: PALETTE.cyan2,
        //
        // Lake paint over the base water fill, all at low opacity so the
        // surface stays calm: a lighter skin under the surface, a darker
        // deep end, soft tree reflections and thin shore ripples. The water
        // is see-through, so the murk behind it, the sandy bed with pebbles
        // and the swaying algae are painted as their own layer underneath.
        //
        waterPaint: {
          light: PALETTE.cyan3,
          deep: PALETTE.cyan0,
          reflection: PALETTE.teal0,
          ripple: PALETTE.cyan5,
          murkTop: PALETTE.cyan1,
          murkDeep: PALETTE.teal0,
          bank: PALETTE.brown1,        // Earth fill under the shallow shore ends (topsoil tone)
          bed: '#e6bf84',              // Sand settled on the ledges and the floor: warmer than it is to look, the water over it cools it
          sandLight: '#fff0c8',        // Its pale grains and the lit sides of its ripples
          sandDark: '#8f6638',         // Its dark grains, silt and the shade behind the ripples
          bedEdge: PALETTE.rose0,      // Dark cut where the bed meets the earth band
          bedShadow: PALETTE.teal0,    // Cool shade: the bed's far rim, the back wall's foot, cast shadows
          bedLight: PALETTE.sand4,     // Light caught by the bed's near edge
          pebble: PALETTE.slate1,
          pebbleLight: PALETTE.slate3,
          stone: PALETTE.sand1,        // Faceted boulders on the floor
          stoneLight: PALETTE.sand4,   // Boulder face lit from the upper left
          stoneDark: PALETTE.sand0,    // Boulder shadow facet
          stoneContour: PALETTE.gray0,
          snag: PALETTE.brown0,        // Sunken branch
          snagLight: PALETTE.mauve1,   // Lit top line of the branch
          surfaceLine: PALETTE.cyan5,  // The surface's faint contour
          surfaceBand: PALETTE.cyan3,  // Softly lit band under the contour
          highlight: PALETTE.cyan5,    // Moving highlights on the surface
          highlightShade: PALETTE.teal0, // Darker water under the main highlights
          depthLight: PALETTE.cyan3,   // Depth gradient: lighter under the surface
          depthDark: PALETTE.cyan0,    // Depth gradient: darker toward the bed
          bubble: PALETTE.cyan4,       // A bubble rising from the bed: its faint body
          bubbleRim: PALETTE.cyan5,    // Its bright rim
          algae: PALETTE.green1,
          algaeLight: PALETTE.green3,
          algaeDark: PALETTE.green0,
          algaeRoot: '#5c6166'         // The small roots at a blade's foot: a cool grey (no brown under the water's tint), nothing green under the bed's line
        },
        //
        // Water flower by the left big tree: a soft, see-through
        // light-turquoise drop (pale top, deeper belly, a white glint), and a
        // dark warm wet-soil tone for the soaked ground.
        //
        waterFlower: {
          dropLight: PALETTE.blue5,    // Pale top of the light-turquoise drop
          drop: PALETTE.cyan3,         // Its turquoise body
          dropDeep: PALETTE.cyan2,     // Deeper turquoise under its belly
          dropGlint: PALETTE.gray7,    // Small white glint
          droplet: PALETTE.blue5,      // Spray and splash drops
          puddle: PALETTE.blue3,       // Shallow puddle on the ground
          puddleGlint: PALETTE.blue5,  // Its top glint
          wetSoil: PALETTE.rose0,      // Darkened wet earth
          barkRim: '#6B3520',          // The flower's own bark on its rootlets: their rim
          bark: '#A9542F',             // Their body
          barkLight: '#C67549'         // Their lit top
        },
        //
        // Apple bug by the left big tree: its snake-like tongue (a darker
        // fork at the tip), the tint that
        // pushes its far legs back and the dark it turns as it runs into
        // its burrow.
        //
        appleBug: {
          pupil: '#211C1B',
          glint: '#F6F1EA',
          lid: '#9A9044',              // Its eyelid, of the head's skin round the eye
          lidEdge: '#4B4420',          // Its edge, as it sleeps
          farTint: '#D2D2D2',          // Its far legs, darker than the near ones
          mouth: '#7A3A3C',            // The inside of its open mouth
          throat: '#3E1C1E',           // The same deep in it
          lip: '#4A2A16',              // Its rim
          deep: PALETTE.gray0
        },
        //
        // Valera: light pupils in its painted black eyes, its eyelids of the
        // face's skin with a dark line of lashes, the root its tail puts down as
        // green as the tail at its top, then the pale brown of young roots (rows
        // from the top to the tip: dark, middle, light), the grains it draws out of
        // the earth.
        //
        valera: {
          grain: '#3f2c1e',
          pupil: PALETTE.gray7,
          lid: '#ecd2ab',
          lash: '#4a3527',
          shade: '#16240f',
          outline: '#5a3f27',
          rootTones: [['#33401f', '#6c7537', '#a9a957'], ['#4a3b23', '#93824b', '#cbb779'], ['#54382a', '#a07a55', '#d8b78c'], ['#5e4131', '#ad8a66', '#e2c9a4']]
        },
        //
        // Earth thrown up from under the hero's feet: the soil right as it is seen on
        // the screen, its lighter grains and its darker ones.
        //
        soilDust: ['#4b3a33', '#473730', '#40302a'],
        gold: PALETTE.gold4,
        //
        // The cave at the forest's right end (forest-cave-picture.js): the
        // layers of earth round it dark to lit, its back's layers from the
        // nearest to the farthest (each dark to lit), the daylight in it.
        //
        forestCave: {
          back: [
            ['#15110E', '#221A14', '#32261C', '#463527'],
            ['#121110', '#1D1814', '#2A221B', '#3B3027'],
            ['#0F1211', '#181A17', '#221F1A', '#322C24'],
            ['#0C1112', '#131917', '#1C221F', '#303630']
          ],
          moss: ['#2F3A17', '#46551F', '#64752A', '#859638', '#A9B94A'],
          hair: '#6B4A33',
          bed: ['#3A2A1D', '#4E3826', '#654A32', '#7A5C3E'],    // The nest's rootlets
          egg: {
            contour: '#2A1D14',        // Round each egg of the nest
            shade: '#A8814F',          // Its underside
            base: '#DDBE86',
            light: '#F6E8C3',
            young: '#9C6438'           // The young one dimly seen in it
          }
        },
        //
        // Scatter caps — same family, slight hue steps (no cool rainbow caps).
        //
        mushrooms: [PALETTE.orange2, PALETTE.brown1, PALETTE.orange2, PALETTE.brown2],
        //
        // Canopy apples on the main tree — warm reds with a shaded underside
        // (same ball stack as forestEyeFlower berries).
        //
        forestTreeFruit: {
          light: PALETTE.gold5,        // The flesh of a bitten apple
          dent: PALETTE.gold4,         // The flesh in a nick a bird has pecked in its skin
          dentRim: PALETTE.rose1,      // The shaded edge of that nick
          unripeShade: PALETTE.green0, // Young apple: its red shadows turned green
          unripe: PALETTE.green2,      // Young apple: its red body turned green
          unripeLight: PALETTE.green4  // Young apple: its lit red turned green
        },
        //
        // Eye-flower on the lake island: a red stalk of white eye-berries
        // (doll's eyes) and leafy tentacle vines on a mossy earth mound.
        //
        forestEyeFlower: {
          contour: PALETTE.gray0,      // Green-black contour around every part
          berry: PALETTE.gray7,        // Lit eye-berry (white)
          berryShade: PALETTE.mauve4,  // Shaded underside of the berry
          pupil: PALETTE.gray0,        // Berry pupil
          stem: PALETTE.red0,          // Red stalk and berry stems
          stemLight: PALETTE.red2,     // Lit edge of the stalk
          stalk: '#7b4139',            // The stalk-eyes' stalk: the red of their stems gone halfway to their roots' rust brown
          stalkLight: '#a05a4d',       // Its lit side, as muted
          stalkContour: '#2a1914',     // Its rim: the roots' own deep dull brown
          thornRoot: '#a2583c',        // Its thorns at their roots: the bark's lighter red
          thornTip: '#4a2a1e',         // Their tips: dark horn
          thornLight: '#e8b48a',       // Where the light lies on them
          rootContour: '#2a1914',      // The stalks' roots in the soil (as the cave's): their darker rim, a deep dull brown
          root: '#56362b',             // Root body, an old root's faded rust brown
          rootLight: '#7a5443',        // Root's lit top, muted
          leaf: PALETTE.green1,        // Leaf body
          leafLight: PALETTE.green2,   // Lit half of the leaf
          soil: PALETTE.brown0,        // Island earth
          soilDark: PALETTE.sand0,     // Earth strata
          soilLight: PALETTE.brown1,   // Loose earth thrown up by the grab
          stone: PALETTE.gray2,        // Pebbles burst out of the hole
          stoneLight: PALETTE.sand2,   // Lit pebbles
          stoneDark: PALETTE.gray1,    // Shaded pebbles
          splash: PALETTE.cyan4,       // Droplets where thrown earth hits the lake
          fade: PALETTE.gray0          // Level fade-out after the grab
        },
        //
        // How that flower is painted (forest-eye-flower-picture.js), each
        // material dark to light: the bark of its stalk and vines, its
        // eyes.
        //
        forestEyeFlowerPaint: {
          barkRim: '#3f1a1a',
          barkDark: '#6d2427',
          bark: '#a63b36',
          barkLight: '#cc5f4c',
          barkPale: '#e39272',
          eyeRim: '#4a2a22',
          whiteDeep: '#a57f6c',
          whiteShade: '#d2b595',
          white: '#f0e2c6',
          whiteLit: '#fdf6e3',
          blush: '#c8574b',            // The stem's red gone up over the eye
          thread: '#a83a38',           // The red threads on it
          irisDark: '#4b2113',
          iris: '#97502a',
          irisLight: '#cf8a44',
          pupil: '#1d1614'
        },
        //
        // The loader's stalk-eye of the forest (forest-loader-eye.js), till
        // its painting is in: the tones of that painting. The pupil and the
        // lid are drawn so on the painted eye too.
        //
        forestLoaderEye: {
          contour: '#42231a',          // Rim round the stalk and its side stems
          shade: '#75422f',            // Bark away from the light
          body: '#a05640',             // Bark
          light: '#c26c4a',            // Its lit back
          fibre: '#583727',            // Dark cracks along it
          fibreLight: '#dd9562',       // Pale fibres
          moss: '#5d6b1c',             // Moss on what faces up
          mossLight: '#a3ad38',        // Its lit tops
          white: '#f3e6cd',            // The eye
          whiteShade: '#d6c2a2',       // Its shaded side
          pupil: '#2b2927',            // Its pupil
          lid: '#a05640',              // Its lid
          wood: '#d9a673',             // The torn wood it was broken off by
          woodLight: '#f3d3a2',        // Its lit fibres
          woodShade: '#8a5133'         // Its dark ones, and the wood deep in the break
        },
        //
        // Tunnel the flower's vines tear through the island when they drag
        // the hero under: an open soil cut, warm light at the lip, darkness below.
        //
        forestRootTunnel: {
          contour: PALETTE.gray0,      // Clod and stone contours
          wall: PALETTE.brown1,        // Crumbs and clods of the torn soil
          cavity: PALETTE.rose0,       // Tunnel interior
          cavityGlow: PALETTE.rose1,   // Daylight spilling into the crack
          cavityDeep: PALETTE.gray0,   // Interior darkens with depth
          stone: PALETTE.gray2,        // Pebbles of the lip
          stoneLight: PALETTE.sand2,   // Lit stone faces
          stoneDark: PALETTE.gray1,    // Deep stones
          turf: PALETTE.green1,        // Torn turf on the lip
          clod: PALETTE.brown1,        // Chipped clods on the lip
          crumb: PALETTE.brown1        // Soil crumbs shaken loose
        },
        //
        // Colour-world forest floor: mossy hill, ferns, light spike bushes,
        // small cream mushrooms and the ragged ground rim (reference concept art).
        //
        forestFloor: {
          contour: PALETTE.gray0,      // Green-black plant / hill contour
          fernDark: PALETTE.teal0,     // Back fronds (dark teal like the reference)
          fernMid: PALETTE.teal1,      // Front fronds
          fernLight: PALETTE.teal2,    // Lit leaflets
          grass: PALETTE.green1,       // Hill grass blades
          rimEdge: '#70604f',          // The ground's lit top edge, as the cave's
          topsoil: { pebble: '#6a5a4e', light: '#75614f', dark: '#33261f' }, // Right under the top: what its pebbles are pulled to, its grains
          //
          // Cushions of moss along the ground line and at the water flower's
          // foot (utils/moss-cushion.js), each dark to lit: the tones of the
          // moss on the pictured stones.
          //
          rimMoss: ['#33441f', '#4b6127', '#67802f', '#87993a', '#adb653'], // Green moss
          rimDry: ['#594820', '#7f6b2a', '#a18b36', '#c2aa4a', '#dcc872']   // Yellow moss
        },
        //
        // Grass tufts on the ground: three body tones, a lit edge and (rarely) a
        // dry golden tip; no contour.
        //
        forestTreeRoots: {
          soil: '#503e36',             // The soil the lesser of the trees' roots pale into
          redBark: { rootContour: '#281814', root: '#653b28', rootLight: '#8f5a3e' },    // The green trees' and the left stump's: between their bark and the stalk-eyes' roots — dark edge, body, lit side
          paleBark: { rootContour: '#2a1f18', root: '#735947', rootLight: '#9b7d66' },    // The bomb trees'
          walnutBark: { rootContour: '#2a190f', root: '#6d4a2d', rootLight: '#a0743f' }    // The right stump's
        },
        //
        // The forest's broken branch from its end: its cut, and what shades and lights its round post.
        //
        brokenBranch: {
          cut: '#DDB07E',
          rim: '#8E3F2C',
          ring: '#C08D5E'
        },
        forestPlantRoots: {
          rootContour: '#4d372f',      // Small roots of grass and bushes: their rim, a little darker than the soil
          root: '#8a6654',             // Their body, the big trees' roots' pale brown
          rootLight: '#a88470'         // Their lit top
        },
        forestBird: {
          pupil: '#1d1a17',            // The forest's birds: the pupil on their painted blank eyes
          glint: '#fff8e8',            // Its glint
          maw: '#7a2f33',              // The inside of a singing one's mouth
          hazes: ['#316161', '#316161', '#60817a', '#8eaca4'],    // What they pale into in each row of trees (the first: the level's own, with none): those trees' own branches as they show on the screen
          feather: '#97852e',          // A feather that came off a tree's bird, seen through its green: the middle tone of its painted wing
          quill: '#c7af38',            // That feather's shaft: the light tone of that wing
          tints: ['#ffffff', '#fff0cf'],   // What each of the runners is seen through
          runnerSpots: '#f7c92e',          // The spots on the back of one of the two runners; the other's are cream, as painted
          greens: ['#ffffff', '#e2ff9c', '#b4f59a', '#8fe8a8', '#9adfcf', '#c3d99a', '#a9b878', '#cfe27c', '#8fc07c', '#d9f2b8']    // The green birds, each seen through a mix of two next to each other: as painted, lime, grass, emerald, sea green, sage, olive, yellow green, moss, pale
        },
        forestGrass: {
          shade: PALETTE.green0,       // Dark blade body
          base: PALETTE.green1,        // Main blade body
          light: PALETTE.green2,       // Sunlit blade body
          lit: PALETTE.green3,         // Lit edge down the blade
          tip: PALETTE.green4,         // Pale blade tip
          dry: PALETTE.gold2           // Rare dry golden tip
        },
        //
        // The eye-berry stalks' roots: the warm rust brown of the wood.
        //
        berryRoot: PALETTE.rose0,
        //
        // The white fireflies the hero breaks into when he dies: a faintly
        // cool white glow round a pure white core.
        //
        heroDeathFirefly: { glow: '#e4f1ec', core: '#ffffff' },
        //
        // The left stump, by the left mushroom: the sawn wood of its cut in the
        // bark's warm browns with its rings, the light rim round the cut and
        // its line.
        //
        stumpCut: { wood: '#eec395', ring: '#b06b42', rim: '#c4855a', rimLine: '#965a3c' },
        //
        // The right stump, by the centipede's burrow: its walnut bark from the grooves to the lit ridges, the honey wood of
        // its cut.
        //
        rightStump: {
          bark: ['#341d10', '#8a5b33', '#cf9b5e'],
          wood: '#f0cf86',
          ring: '#8c5826',
          rim: '#a9743f',
          rimLine: '#5f3a1e'
        },
        //
        // The forest's tiny ants: their body, the thin legs and feelers, the
        // glint on the back; what they carry.
        //
        ant: { body: '#5a2f1c', leg: '#4a2a1c', shine: '#b57a50', egg: '#efe3c6', seed: '#c99a52', needle: '#c08a4a', leaf: '#a4d24c', crumb: '#fffaf0', contour: '#2c2415' },
        //
        // The queen's legs: those on this side, those beyond her, their rim.
        //
        antQueen: { leg: '#7c422c', far: '#55301f', rim: '#2b1611' },
        //
        // The forest's fireflies: the glow round the lamp, the lamp lit and dark, the body,
        // the shield behind its head, the wings: near the haze, so that the light is seen and not the beetle.
        //
        firefly: { glow: '#e9ee74', lamp: '#fdffcf', lampDark: '#e3dd86', body: '#77705a', shield: '#8f7d5f', wing: '#e6ecd6' },
        //
        // The forest level's small flies: the body, the light on it, the eye, the wings.
        //
        fly: { body: '#2e2a24', shine: '#5f6b58', eye: '#7c3a2c', wing: '#eef3e6' },
        //
        // Menu key hint: the key names in a warm gold, their meaning in the
        // cream text tone.
        //
        menuHintKey: PALETTE.gold3,
        //
        // Global confirm dialog (components/confirm-dialog.js): a forest
        // signboard hung on two vines — warm wood planks with grain, knots and
        // a lit top edge, cream painted text.
        // Buttons are small wooden tags; the selected one glows gold. The
        // close button is a twig cross.
        //
        confirmDialog: {
          board: '#6b3426',             // Its board while its painting has not come in; so are the answers' next two
          tag: '#3b4a24',               // An answer's green plank
          tagSelected: '#d79c3c',       // The chosen one's golden plank, the cross lit under the cursor
          text: '#f8e7c6',
          textShadow: '#2a120c',
          tagSelectedText: '#4c2510',
          tagSelectedShadow: '#f6cf7c', // The lit edge under letters cut in the golden plank
          note: '#ecd6ac',
          veil: '#0a120d'               // What its veil darkens the scene to: a deep green-black
        },
        //
        // Its cave look: a slab of soil, the chosen answer a red stone, the other a teal one
        //
        confirmDialogCave: {
          board: '#3e2c24',             // Its board while its painting has not come in; so are the answers' next two
          tag: '#29494c',               // An answer's teal stone
          tagSelected: '#a5503c',       // The chosen one's red stone, the cross lit under the cursor
          text: '#f7e6c6',
          textShadow: '#190f0b',
          tagSelectedText: '#fdeccb',
          tagSelectedShadow: '#46160f',
          note: '#d8c69d',
          veil: '#05101a'               // What its veil darkens the cave to: a deep blue-green black
        },
        //
        // The farthest row of bushes, cool so the green gameplay trees read in
        // front of it: the level's left half, its right half, the menu's.
        //
        farBush: { left: PALETTE.teal2, right: PALETTE.teal1, menu: PALETTE.teal1 }
      }
    },
    //
    // Z-indices (layers)
    //
    zIndex: {
      background: -100,
      platforms: 16,  // High z-index so platforms are always on top
      player: 10,
      playerShadow: 9,
      ui: 100
    }
  },
  audio: {
    masterVolume: MASTER_VOLUME,
    //
    // Ambient music (splash/menu) - volumes relative to masterVolume
    //
    //
    // Background music volumes for different sections
    //
    backgroundMusic: {
      birds: MASTER_VOLUME * 0.22   // birds.mp3 ambient for forest level
    },
    //
    // Level sound effects
    //
    sfx: {
      //
      // Menu level switch: a bite into a runner's shell, as the climber's
      // (cave-sound.js playCrunch), short — the body squashed (a muffled
      // brown-noise thump) and its shell cracking: a few bright ticks.
      //
      menuClick: {
        squashTime: 0.14,               // The squash, from its onset to silence
        attack: 0.01,                   // No click at its start
        squashLowpass: 460,             // Muffled: flesh, not stone
        squashVolume: MASTER_VOLUME * 0.3,
        cracks: 5,                      // Ticks of the shell
        crackSpread: 0.11,              // All of them within this long (s)
        crackTime: 0.024,               // One tick (s)
        crackBand: 1300,                // Its band: crackBand..+crackBandRange Hz
        crackBandRange: 1100,
        crackQ: 2.2,
        crackVolume: MASTER_VOLUME * 0.18
      },
      jump: MASTER_VOLUME * 0.62,
      land: MASTER_VOLUME * 0.613,
      landFade: MASTER_VOLUME * 0.612,
      landDuration: 0.05,
      landFreqStart: 180,
      landFreqEnd: 60,
      loaderBark: MASTER_VOLUME * 0.15, // Dry bark rubbed and crunching under the forest's loader (loader-sound.js)
      loaderScrape: MASTER_VOLUME * 0.095, // A stone dragged over the soil under the cave's
      wink: MASTER_VOLUME,             // What is heard as a thing winks at the hero (wink-sound.js), as recorded
      birdSong: MASTER_VOLUME * 0.1,   // A bird of the forest's trees singing right by the hero (bird-song.js)
      birdStep: MASTER_VOLUME * 0.3,    // A runner bird's foot on the ground
      bugStep: MASTER_VOLUME * 0.26,    // The apple bug's foot on the soil, at full run
      birdFlap: MASTER_VOLUME * 0.145,  // One wingbeat of a bird of the trees
      eyeWhistle: MASTER_VOLUME * 0.22, // A stalk-eye throwing a bird off with a jerk
      eyeSnore: MASTER_VOLUME * 0.12,   // A stalk-eye snuffling in its sleep
      step: MASTER_VOLUME * 0.75,
      stepFade: MASTER_VOLUME * 0.075,
      stepDuration: 0.05,
      stepFreqStart: 180,
      stepFreqEnd: 60,
      //
      // Centipede leg taps (fractions of `step`): noise patter and low thump.
      //
      predatorFootNoise: 0.44,
      predatorFootThump: 0.16,
      predatorHiss: MASTER_VOLUME * 0.45, // The centipede's hiss as it goes for the hero (right by him)
      //
      // The apple bug's tongue shot out, like a soft rope thrown and pulled taut:
      // how loud, and how far off its own pitch it may be, either way.
      //
      bugTongue: {
        volume: MASTER_VOLUME * 0.18,
        vary: 0.08
      },
      //
      // Valera's tail run into the ground like a spear: how loud, and how far off
      // its own pitch it may be, either way.
      //
      tailStab: {
        volume: MASTER_VOLUME * 0.5,
        vary: 0.08
      },
      //
      // The apple bug squashing what it eats, like berries: how loud, and how
      // far off its own pitch it may be, either way.
      //
      bugChew: {
        volume: MASTER_VOLUME * 0.19,
        vary: 0.14
      }
      },
    //
    // How a sound in the world is heard by its distance from the listener
    // (the hero), the same in every level (utils/hearing.js): what the
    // screen shows is heard — full right by him, fading as the `curve` power
    // of what is left of the way to the screen's edge. The reaches (px, by
    // the kind of sound) are for a listener with no view known, and for the
    // sounds that keep their own distance whatever the screen (the cave's
    // drops).
    //
    hear: {
      curve: 1.5,
      wings: 420,      // Small wings beating
      hop: 600,        // A small creature's leap
      valera: 750,     // Valera's four wings and its cry
      step: 800,       // A creature's footfalls, a rustle
      song: 1500,      // A small bird singing
      splash: 1400,    // What happens in one spot: a splash, a bite, a thud, a hiss
      drip: 1800,      // A drop of water
      far: 2600        // The loudest: a blast
      }
    }
}
