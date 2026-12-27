//
// Cave section configuration (lesson-cave.0, reference: the cave painting
// with the glowing crevice and the stalk-eye). The cave art
// is free of the fixed 96-swatch palette by design: its colours are picked
// to sit with the painted art of assets/cave0 (its soil block, top strips,
// edges, stones and plants) — dark teal void behind, warm brown soil, gold
// light where the exit is.
//
export const CAVE_CFG = {
  colors: {
    frame: '#0a1416',           // Window frame and the void round the playfield
    contour: '#140d0b',         // Dark contour, brown-black
    glowCore: '#fff6dc',        // Core of every additive glow (tinted per use)
    firefly: '#f0d470',         // Ambient fireflies, warm gold
    fireflyCore: '#fff3c0',
    heroSpark: ['#ffe9a8', '#f0d470', '#ffd98a'],
    mushroomDust: '#957663',    // Dust off the dry mushroom: its own colour (tinted like it)
    swarm: '#ffd860',           // The lantern mushroom's fireflies, warm yellow
    rootLight: '#d8b06a',       // Daylight spilling in through the roots' hole
    //
    // The drops falling from the holes the upper lake's channels come out
    // of (cave-drip.js): the drop and its splash, its glint.
    //
    drip: {
      drop: '#203b3c',          // The drop and its splash: the upper lake's water as its channels and wet band show it (water.channel)
      shine: '#eefbfa',         // The glint on the drop
      glow: '#7fdccf'           // The soft glow round a drop: the upper lake's own light
    },
    //
    // The drops off the red stalk-eye's root over the red pool
    // (cave-pool-root.js, cave-drip.js).
    //
    redDrip: {
      drop: '#8f2631',          // The drop and its splash: the red of the eye's bulb
      shine: '#f2d2d2',         // The glint on the drop: the red pool's highlight
      glow: '#bd4a52'           // The faint glow round a drop: the eye's lit stalk
    },
    //
    // The slug's slime trail on the soil (cave-slug.js): a faint wet sheen.
    //
    slime: '#d6e8e2',
    //
    // The sand on the beds under water (cave-sand.js: the upper lake's, the
    // pool's), seen through the water: a muted ochre, its lit crest and its
    // dark grains.
    //
    sand: {
      sand: '#b08a4e',          // The sand's body
      light: '#dcb878',         // Its rippled crest, lit from over the water
      dark: '#6a4f2a'           // Dark grains and the shade under its crest
    }
  },
  //
  // The back of the cave drawn by code (cave-rock-plan.js: the rocks' shapes,
  // cave-rock-paint.js: their look, cave-backdrop.js: the layers in the
  // game): big leaning columns and arches of ledged rock in a deep dark
  // teal, the farther the lighter, the softer and the plainer. The numbers
  // from `seed` to `resolution` are sliders of the layers panel
  // (`?layers=1`): 1 is as designed, 0 none of it.
  //
  rocks: {
    seed: 6,                  // Another number: another cave
    density: 1,               // How many columns stand in a layer
    widthMin: 1,              // Times the thinnest column's width of each layer
    widthMax: 1,              // Times the widest one's
    curvature: 1,             // How far the columns bend and lean
    irregularity: 1,          // How unlike their two sides are
    roughness: 1,             // How far ledges and scars move their outline
    erosion: 1,               // How far ledges, scars and furrows stand out of their face
    shading: 1,               // Light and shade on the rock
    fog: 1,                   // Mist round the rocks' feet and between the layers
    perspective: 1,           // How much a far layer loses its contrast
    blur: 1,                  // How soft all of it is: times each layer's own
    brightness: 1.6,
    contrast: 1,
    resolution: 1,            // Painted px a design px, times each layer's own
    colors: {
      mist: '#0E4151',        // The lightest mist, deep in the cave
      lit: '#124A53',         // Rock the light falls on
      deep: '#04212C'         // Its shade, the cave's ceiling
    },
    //
    // The layers, the farthest first. `parallax`: how much of the camera's
    // way each goes (x, y); `opacity`; `texel`: design px a painted px;
    // `blur`: how soft it is (design px: the spread of a Gaussian). In design px (a
    // window 900 tall, 0 its middle): `pitch` a column's room, `share` how
    // many of these have one, `width` its
    // thinnest and widest waist, `ceiling` and `ridges` where the ceiling
    // hangs and the hills stand (`amp`: how far they wave, `long`: a wave's
    // length), `merge` how widely a column flows into both. `relief`: light
    // and shade on its rock, `haze`: how much of it the mist takes, `foot`:
    // how much more at its feet, `spires`: how many a hill has.
    //
    layers: [
      { color: '#0A3746', parallax: [0.07, 0.05], opacity: 1, texel: 3, blur: 4, pitch: 330, share: 0.7, width: [46, 130], ceiling: { y: -345, amp: 185, long: 640 }, ridges: [{ y: 150, amp: 140, long: 520 }], merge: 120, relief: 0.2, haze: 0, foot: 0.35, spires: 0.45 },
      { color: '#062D3B', parallax: [0.2, 0.13], opacity: 1, texel: 2.5, blur: 1.8, pitch: 760, share: 0.7, width: [120, 270], ceiling: { y: -470, amp: 210, long: 980 }, ridges: [{ y: 390, amp: 180, long: 950 }, { y: 510, amp: 140, long: 760 }], merge: 220, relief: 0.5, haze: 0, foot: 0.5, spires: 0 },
      { color: '#042631', parallax: [0.38, 0.25], opacity: 1, texel: 2.2, blur: 0.9, pitch: 1120, share: 0.85, width: [150, 300], ceiling: { y: -590, amp: 220, long: 1200 }, ridges: [{ y: 560, amp: 190, long: 1150 }, { y: 690, amp: 150, long: 900 }], merge: 260, relief: 0.55, haze: 0, foot: 0.4, spires: 0 }
    ],
    //
    // The haze that drifts between the layers (cave-haze.js): each a wide soft
    // cloud drawn over the layer `after`, `alpha` thick at the most, going
    // `speed` px a second at the most, its slower wave `period` s long;
    // `amount` and `moving`: sliders of the panel.
    //
    haze: {
      amount: 1,
      moving: 1,
      color: '#104656',
      clouds: [
        { after: 0, alpha: 0.12, speed: 0.5, period: 88 },
        { after: 1, alpha: 0.06, speed: 1, period: 61 },
        { after: 2, alpha: 0.04, speed: 1.8, period: 37 }
      ]
    }
  },
  //
  // The decorative plants' underground colours (cave-plant-tone.js): each
  // piece takes a tone's hue (`color`) over its own light and shade, then
  // is pulled down by `dim` (a multiply) — a tone picked as often as its
  // weight: an olive, a moss green, a yellow-green, a khaki, all muted: duller
  // than what the hero can use. What grows under the water has its own ones
  // (`water…`: five greens, from a deep one to a yellowish one). The hanging roots have their own (weight 0: never
  // picked), so they do not shine out of the dark; so have the painted
  // burrows (`burrow`): a warm brown the scene's darkening takes down to the
  // soil's. A tone's `strength`: how far a piece's own colour gives way to it
  // (TONE_STRENGTH if not given).
  //
  plantTones: {
    olive: { weight: 0.34, color: '#5A6234', dim: '#d6d6c0' },
    moss: { weight: 0.3, color: '#5F6B2E', dim: '#dcdec0' },
    yellowGreen: { weight: 0.24, color: '#8A8840', dim: '#dedcb8' },
    khaki: { weight: 0.12, color: '#81764A', dim: '#e4dcc0' },
    water: { weight: 0, color: '#4A8450', dim: '#e4f4e4' },
    waterOlive: { weight: 0, color: '#7E9A2C', dim: '#f4fae0' },
    waterGreen: { weight: 0, color: '#3EA034', dim: '#ecfae4' },
    waterLime: { weight: 0, color: '#62B03C', dim: '#f0fce4' },
    waterEmerald: { weight: 0, color: '#2E9058', dim: '#e4faec' },
    root: { weight: 0, color: '#795039', dim: '#a89c9a' },
    burrow: { weight: 0, color: '#4A3428', dim: '#c4b8ae', strength: 0.7 }
  },
  //
  // The thin blades drawn by code (cave-sedge.js), dark to lit: sedge at the
  // lake's edges, weeds on its bed (greener, duller), and the sets the swaying
  // weeds are coloured by, a tuft of one of them (cave-lake.js).
  //
  plantBlades: {
    sedge: ['#4A5429', '#5F6B2E', '#7C7F3C'],
    weed: ['#45804A', '#5E985E', '#7CB278'],
    waterTints: [
      ['#45804A', '#5E985E', '#7CB278'],
      ['#66802A', '#86A238', '#A8C456'],
      ['#3A8A36', '#52AA48', '#78CC62'],
      ['#2A7A4C', '#3C9A62', '#62BC84'],
      ['#55963A', '#74B84C', '#9AD66E'],
      ['#24664A', '#34845E', '#54A67C']
    ]
  },
  //
  // Stones in front of the hero (cave-front.js): pulled toward the
  // room's dark, nearer the eye and out of the light.
  //
  front: {
    shade: '#0a1518',
    shadeAmount: 0.3
  },
  //
  // The cave's soil (its own colours come from the painted soil kit, see
  // cave-earth.js): the cool depth shade pulled over the walls and the
  // ceiling, under a laid stone (its contact shadow) and over the plants.
  //
  //
  // The way down out of the cave under the last hall's stalk-eye (cave-den-hole.js): the air in it from the
  // back wall's tone at the top down into the dark, the packed rim round it and that one's lit edge, the clods that fly up.
  //
  denHole: {
    top: '#07394a',
    deep: '#0e0a09',
    void: '#050404',
    rim: '#2a1e18',
    lit: '#7a5b44',
    clods: ['#3d2a24', '#59402f', '#2a1f1a']
  },
  earth: {
    shade: '#0b1216',           // Cool blue-black depth shade
    //
    // The soil's small life over every platform (cave-soil-detail.js), in the
    // colours it has before the ground's light is taken off; the alphas: how
    // strong the faint layers, the loose topsoil, its crumbs, the pits and
    // the lit edge are (0: none).
    //
    detail: {
      strata: '#3a2620',        // A faint layer's dark line
      strataLit: '#6d4d3f',     // Its lit line under it
      topsoil: '#3d2a24',       // The loose topsoil under the top: comes out #241F1B
      clod: '#59402f',          // A crumb's body: the soil's own tone, a touch lighter
      clodLight: '#7d6049',     // Its lit top (and a light grain)
      clodDark: '#35231d',      // Its shadow cast under it (and a pebble's shade)
      pit: '#33221c',           // A small pit's hollow (and a dark grain)
      pitLip: '#6e5140',        // The lit lip under it
      rim: '#a98a6c',           // The open surface's lit edge: a dry light brown, comes out #524637
      under: '#0a0708',         // The soft shade the soil casts on the far wall
      strataAlpha: 0.05,
      topsoilAlpha: 0.38,
      crumbAlpha: 0.22,
      pitAlpha: 0.25,
      rimAlpha: 0.42
    },
    //
    // The geology the stones lie by (cave-strata.js): horizontal layers
    // down the whole cave, `thick` px thick (least, range) — of kinds by
    // `kinds` shares (clay, plain soil, stony soil), `seamChance` of the
    // boundaries a thin stony seam (`seamThick`) —, each kind's rockiness
    // (`rock`: least, range; a seam's whole) — more or less of it along
    // the layer in lenses `lens` px long (lensLeast … lensLeast + 2 ×
    // (1 - lensLeast) of it; a seam only in patches: its noise over
    // seamPatch px, nothing under seamPatchLo, whole from seamPatchHi) —,
    // their boundaries wavering `waveAmp` px over
    // `wave` px; a layer's own warmth or coolness, at most `tone` of a tint.
    //
    strata: {
      thick: [60, 120],
      kinds: [0.24, 0.44, 0.32],
      lens: 700,
      lensLeast: 0.35,
      seamChance: 0.3,
      seamThick: [18, 14],
      seamPatch: 260,
      seamPatchLo: 0.42,
      seamPatchHi: 0.7,
      rock: { clay: [0.06, 0.1], soil: [0.32, 0.25], stony: [0.75, 0.25], seam: 1 },
      wave: 320,
      waveAmp: 28,
      tone: 0.02
    },
    //
    // The moss along the ground's edges (cave-moss.js): its plants' tones,
    // dark to lit, the pale star on their tops (`tip`), its spore stalks and
    // their capsules; how much of the edges it grows on (`share`); how much
    // of that is left the deeper down (`kept`: [world Y, share]) and how big
    // its plants are there (`size`) — most of it up in the damp air of the
    // lake's hall, the lower the deeper; the corridors keep less of it, the
    // depths a little more than the corridor over them.
    //
    moss: {
      tones: ['#2a3319', '#3d4722', '#525D2A', '#656f33'],
      tip: '#81843f',
      stalk: '#7a4f30',
      capsule: '#a06a3c',
      share: 0.8,
      kept: [[1000, 1], [1500, 0.88], [1900, 0.78], [2300, 0.84], [2700, 0.8]],
      size: [[1000, 1], [1900, 0.88], [2300, 0.76], [2700, 0.64]]
    },
    //
    // The stones in the soil (cave-strata.js lays them, cave-earth.js buries
    // them): `density` spots looked at per 100×100 px, each kept as likely
    // as the rock there — the layer's rockiness times the clusters (smooth
    // noise over `cluster` px, nothing under clusterLo, whole from
    // clusterHi: dense groups, clean stretches between; clusterFloor of
    // the layer's rock even there). Sizes big to small,
    // by `share` of the stones: height (px: least, range), how much
    // of it sinks under the soil (`burial`: least, range), how far it is
    // pulled toward `tint`, a warm brown (`blend`; one resting on a top
    // is pulled toward `shade`), how close two may lie (`closest`: share of their
    // summed radii), the rock it needs (`rock`: else it is laid a size
    // smaller). One of the `middling` size has `group` (least, range) small ones by it, `groupReach` (least, range)
    // of its radius off. Buried: the soil's line over it wavers `wave` px
    // (or waveShare of its height) over `waveLen` px (or waveLenShare of
    // it), soft `soft` px up from it; a soft shade `ao` strong
    // runs `aoH` px up the stone from the line; a big or middling one lies
    // in packed soil (`packed` of the dark tint round it, `packedReach` of
    // its width) with a narrow shade along its line (`contact`).
    // The deeper, the more of them: every stone and pebble layer of the cave
    // (the soil's buried stones, the clusters on the floors, the topsoil's
    // pebbles) is `depth.gain` times as dense at world Y `depth.to` and under
    // it as it is over `depth.from` (eased smoothly between), see
    // Strata.depthDensity. In the soil the deeper ones are bigger too: down
    // there a size is drawn as if from the first 1 - `depth.bigger` of the
    // shares, and its clean stretches and clay layers fill up (`depth.fill`
    // of what a spot lacks to being all rock is made up).
    //
    stones: {
      tint: '#4B3F36',
      shade: '#2A1A10',
      depth: { from: 500, to: 2570, gain: 1.6, bigger: 0.25, fill: 0.12 },
      density: 2.4,
      cluster: 300,
      clusterLo: 0.42,
      clusterHi: 0.66,
      clusterFloor: 0.05,
      middling: 2,
      sizes: [
        { share: 0.02, h: [40, 16], burial: [0.24, 0.3], blend: 0.66, closest: 2.6, rock: 0.4 },
        { share: 0.08, h: [26, 13], burial: [0.24, 0.3], blend: 0.68, closest: 2.4, rock: 0.3 },
        { share: 0.2, h: [16, 9], burial: [0.24, 0.36], blend: 0.7, closest: 2, rock: 0.15 },
        { share: 0.3, h: [9, 6], burial: [0.22, 0.4], blend: 0.74, closest: 1.7, rock: 0 },
        { share: 0.4, h: [5, 4], burial: [0.2, 0.46], blend: 0.78, closest: 1.5, rock: 0 }
      ],
      group: [0, 2],
      groupReach: [1.5, 1.6],
      wave: 1.6,
      waveShare: 0.09,
      waveLen: 7,
      waveLenShare: 0.4,
      soft: 2,
      ao: 0.3,
      aoH: 5,
      packed: 0.14,
      packedReach: 0.9,
      contact: 0.2,
      //
      // Boulders lying about in the soil besides those, after the owner's
      // painted reference: domes with their facets seen, hardly sunk in it, lit
      // from above and dark at the foot (`shade` at the soil's line, `shadeAlpha`
      // strong, gone `shadeReach` of the stone's height up). Each kind by its
      // share, `h` px tall, `pebbles` (least, range) small stones by it,
      // `pebbleReach` of its half width past its side. `density` spots are
      // looked at per 100×100 px; they keep `apart` px and up to `apartRange`
      // more from each other. `tint` is the warm brown they are drawn to.
      //
      boulders: {
        tint: '#4A3627',
        shade: '#2A1F19',
        shadeAlpha: 0.62,
        shadeReach: 0.62,
        density: 9,
        apart: 130,
        apartRange: 130,
        kinds: [
          { share: 0.24, h: [40, 16], size: 1, pebbles: [1, 2] },
          { share: 0.4, h: [25, 12], size: 2, pebbles: [1, 2] },
          { share: 0.36, h: [14, 8], size: 2, pebbles: [0, 1] }
        ],
        pebble: { h: [7, 6], size: 3 },
        pebbleReach: [0.75, 0.8],
        burial: [0.06, 0.16],
        blend: [0.24, 0.12]
      }
    },
    //
    // The soil's own colour as it is to look, its fine texture's spread and
    // its grain's (shares of the colour, cave-soil-tile.js), and its quiet
    // changes (cave-earth.js, over its core at `step` px a sample, eased
    // between): `tones`, each a colour as it is to look, laid where a noise
    // over `scale` px passes `from`, `alpha` strong at the most — the `macro`
    // ones (damp, dry and clay ground, 150 … 600 px) and the `medium` ones
    // (20 … 150 px) as strong as those two numbers say. `brightness` (times
    // all those colours) and `contrast` are of the whole finished ground, the
    // forest's too, but for its moss. Thin
    // crooked cracks (`crack`, `crackAlpha`) in clay and plain soil, `cracks`
    // per 100×100 px, CRACK… of cave-earth.js long.
    //
    soil: {
      color: '#2A211D',
      texture: 0.055,
      grain: 0.055,
      step: 10,
      brightness: 1.6,
      contrast: 1,
      macro: 1,
      medium: 1,
      tones: [
        { band: 'macro', color: '#1D1817', alpha: 0.62, scale: 330, from: 0.46, seed: 5101 },
        { band: 'macro', color: '#403329', alpha: 0.44, scale: 380, from: 0.5, seed: 5102 },
        { band: 'macro', color: '#493B30', alpha: 0.24, scale: 210, from: 0.6, seed: 5103 },
        { band: 'medium', color: '#1E1918', alpha: 0.44, scale: 84, from: 0.5, seed: 5104 },
        { band: 'medium', color: '#403329', alpha: 0.32, scale: 62, from: 0.52, seed: 5105 }
      ],
      crack: '#1a0e0a',
      crackAlpha: 0.1,
      cracks: 0.012
    }
  },
  //
  // The lake in the hall's floor (cave-lake.js, components/water.js) in
  // the cave's teal: the water, its light skin and deep tint (`deep`, also
  // what sinks under it), the surface's contour and lit band, its
  // highlights and the shade under them, the depth gradient's light and
  // dark, the algae on its bed (dark, base and lit greens), `bedShade`
  // the dark teal its bed's stones and plants sink into.
  //
  water: {
    water: '#1d5a5c',
    bedShade: '#0a2428',
    //
    // Overrides of CFG.visual.water for this deep lake: its dark starts
    // just under the surface and grows evenly with depth (deepMid half of
    // it half way), full by deepTo of the way down, so all of its bottom
    // lies in the dark, not only its deepest point.
    //
    tune: {
      gradient: { deepFrom: 0.04, deepTo: 0.8, deepMid: 0.5, deepAlpha: 0.8 }
    },
    //
    // The upper lake (cave-upper-lake.js) is clearer: its dark starts
    // lower and stays lighter, so its sandy bed and its stones show
    // through it.
    //
    upperTune: {
      gradient: { deepFrom: 0.2, deepTo: 1, deepMid: 0.5, deepAlpha: 0.42 }
    },
    channel: '#203b3c',      // The water down the upper lake's channels: the lake's own as it shows half way down (its dark and its sand through it), not its bright base
    //
    // The grooves that water has washed into the soil under it: the soil
    // soaked round them, the lip that catches the light, the wall in
    // shade, the lit one, the water along the wall that shades it, the
    // light on the water.
    //
    groove: {
      wet: '#0f0b0a',
      lip: '#46352a',
      shade: '#17110e',
      wall: '#35281f',
      waterShade: '#173032',
      glint: '#44756e'
    },
    paint: {
      light: '#4f9a92',
      deep: '#0d2e33',
      surfaceLine: '#b9eadc',
      surfaceBand: '#5fb0a2',
      highlight: '#d4f2e6',
      highlightShade: '#0f3a3e',
      depthLight: '#4f9a92',
      depthDark: '#05161b',
      algae: '#2e5a2c',
      algaeLight: '#4f8a3a',
      algaeDark: '#1f3d1e',
      algaeRoot: '#262b2f'      // The small roots at a blade's foot: a dark cool grey (no brown under the water's tint)
    }
  },
  //
  // The pool in the chamber's pocket (cave-pool.js): muddy water — the
  // shared water over a brown of its own (its paint as the lake's: see
  // water), thick: its dark starts right under its surface and soon hides
  // all in it (tune: the depth gradient's overrides).
  //
  pool: {
    water: '#4b3a22',
    tune: {
      gradient: { deepFrom: 0, deepTo: 0.55, deepMid: 0.75, deepAlpha: 0.96, lightAlpha: 0.12 }
    },
    paint: {
      light: '#7d6844',
      deep: '#221a0e',
      surfaceLine: '#b59e74',
      surfaceBand: '#6f5b39',
      highlight: '#c8b48c',
      highlightShade: '#2b2113',
      depthLight: '#6f5b39',
      depthDark: '#1a1309',
      algae: '#3c3a1c',
      algaeLight: '#56522a',
      algaeDark: '#25240f',
      algaeRoot: '#25282b'      // The small roots at a blade's foot: a dark cool grey (no brown under the water's tint)
    },
    //
    // The grooves its water has washed down through the soil under it to
    // the stakes' hall (cave-mud-seeps.js; as water.groove), the drops
    // falling from them (cave-drip.js), and the mud they have laid on the
    // rocks they fall on (cave-platform.js): wet at the top, drying down.
    //
    groove: {
      wet: '#0d0906',
      lip: '#54402c',
      shade: '#150e08',
      wall: '#33261a',
      waterShade: '#2e2212',
      water: '#46371f',
      glint: '#8f7a52'
    },
    drip: {
      drop: '#5a4728',
      shine: '#d8c79c',
      glow: '#7d6844'
    },
    coat: {
      wet: '#4a3a20',
      thick: '#2e2312',
      sheen: '#b8a478'
    },
    glow: '#d2bd7c',            // The faint light of the silt stirring in it: a dim warm gold
    glowHalo: '#e8d79a'         // Its soft sheen over the water
  },
  //
  // The pool in the depths' floor (cave-glow-pool.js): the shared water
  // tinted a deep red (its paint as the lake's: see water) — the one that
  // kills the hero, red as danger is; its depth as the lake's. With the red
  // stalk-eye dead it clears into the lake's own colours (water).
  //
  redPool: {
    water: '#5a1c22',
    stain: '#c4525a',           // What it dyes the hero below its line: his picture's colour times this
    mark: '#8a2630',            // … the darker tide mark along that line
    paint: {
      light: '#9a4a50',
      deep: '#2e0b10',
      surfaceLine: '#e8b4b6',
      surfaceBand: '#a8545a',
      highlight: '#f2d2d2',
      highlightShade: '#3a0e14',
      depthLight: '#9a4a50',
      depthDark: '#1a0508'
    }
  },
  //
  // The pool's mud on the hero (cave-mud.js): its slime's colours, thin
  // and thick, the film it leaves on the rest of him, its wet sheen and
  // the bits of rot in it.
  //
  mud: {
    light: '#7a6a3c',           // The slime on him where it lies thin: wet olive-brown
    dark: '#382c15',            // … where it lies thick: deep olive-brown
    film: '#ab9d74',            // The thin wet film where no slime lies: a dull olive-tan
    sheen: '#e2dcae',           // The wet slime's lip and glints catching the light
    rot: '#2a1c0e',             // Bits in the slime: rotten leaf and twig, near black-brown
    moss: '#34421a',            // … moss, dark green
    husk: '#b3a072',            // … a seed husk, pale
    steam: '#948a5c',           // The stink rising off him: the slime's own olive-brown, lighter in the air
    steamCore: '#ffffffff',     // A stink puff's mask: whole at its middle (tinted by steam)
    steamRim: '#ffffff00'       // … gone at its rim
  },
  //
  // The runner insects (cave-runner.js): their painted parts pulled a
  // little toward the cave's dark (shadeAmount), the far legs and the far
  // feeler darker still (farShade: how much of their light is taken);
  // the flesh that shows where one has been bitten through.
  //
  runner: {
    shade: '#0b1216',
    shadeAmount: 0.18,
    farShade: 0.45,
    flesh: '#7a3b2e'
  },
  //
  // The grasshoppers and the flies (cave-hopper.js, cave-fly.js; their
  // parts: cave-jumper-parts.js): as the runners, their parts pulled a
  // little toward the cave's dark, the far legs, wing and feeler darker
  // still.
  //
  jumpers: {
    shade: '#0b1216',
    shadeAmount: 0.16,
    farShade: 0.5,
    hopperFlesh: '#cfc98a',     // A grasshopper's pale flesh, showing where it has been bitten through
    woundRim: '#0b0707',        // The black rim of the wound a thorn shooter's fang goes into a body at
    woundCore: '#4d1a14',       // That wound's dark raw flesh
    //
    // A fly's parts are baked mostly grey (flyGrey: `keep` of their
    // saturation left, `lift` times as light, cave-jumper-parts.js); every
    // fly is tinted the same (flyTints holds one colour, its parts' colours
    // times it: orange as painted) and lit flyLight (least, range) of that:
    // all the flies look alike; its wings stay as painted, only lit.
    //
    flyGrey: { keep: 0.35, lift: 1.3 },
    flyTints: ['#ffb070'],
    flyLight: [0.97, 0]
  },
  //
  // The water striders on the lake (cave-strider.js): as the runners,
  // their parts pulled a little toward the cave's dark, the far legs and
  // feeler darker still.
  //
  strider: {
    shade: '#0b1216',
    shadeAmount: 0.15,
    farShade: 0.45
  },
  //
  // The lake's fish (cave-fish-paint.js), after cave0/fish.png: soft mauve
  // bodies (darker at the back, warmer at the belly, a peach glow low on
  // the flank and a warm rim of light along the back), peach spots with a
  // deeper edge, mauve fins warming to peach at their tips with faint
  // veins, a big black eye with white glints, a dark plum contour (and a
  // gaping mouth's dark inside).
  // The far side's fin and a fish deep in the water are pulled toward the
  // cave's dark (farShade, depthShade); `sand` the grains it spills
  // picking at the lake's bed.
  //
  fish: {
    back: '#86607f',
    body: '#9c6f8e',
    belly: '#9c6a68',
    glow: '#f0b07a',
    rim: '#f0c99a',
    spot: '#efbd86',
    spotEdge: '#d29a6c',
    fin: '#a0729a',
    finTip: '#e0a684',
    vein: '#5e4558',
    contour: '#3a2a33',
    eye: '#1d1a17',
    glint: '#ffffff',
    gape: '#4a2230',
    splash: '#b9eadc',
    sand: '#a98e66',
    farShade: 0.35,
    depthShade: 0.3
  },
  //
  // The slug on the chamber's prong (cave-slug.js): how fast it creeps
  // (crawlSpeed, px/s); its sole's muscle waves — waveHz times a second for
  // every px/s of its pace (waveHzRest more, hardly moving), up to waveAmp
  // px along its sole at full pace; how fast its eye stalks follow what it
  // looks at (stalkReact, per s); how long it takes to get its shape back
  // after a fall (fallRecover, s); how long its slime trail lasts
  // (trailLife, s). It turns round no faster than it creeps.
  //
  slug: {
    crawlSpeed: 5,
    waveHz: 0.16,
    waveHzRest: 0.1,
    waveAmp: 1.3,
    stalkReact: 3,
    fallRecover: 0.9,
    trailLife: 14
  },
  //
  // The lurker plant by the left bank (cave-lurker.js, plant_left.png):
  // its pieces drawn toned down toward the cave's light (tint), its
  // eye's pupil, the splash its head throws up.
  //
  lurker: {
    tint: '#c9c7b4',
    pupil: '#1d1a17',
    splash: '#b9eadc'
  },
  //
  // The climber (cave-haggy.js, haggy_waggy.png), a blind predator on five
  // clawed limbs: its pieces toned a little toward the cave's light (tint),
  // the throat seen when it opens its mouth (mouth).
  //
  haggy: {
    tint: '#d9d2c4',
    mouth: '#2a1512',
    //
    // Anatomy (world px). A limb has no joints: it is one flexible body
    // `length` long, a chain of `segments` pieces drawn as one smooth
    // curve `subdivide` times finer, `thickness` times the art's width,
    // tapering from taper[0] at the head to taper[1] at the wrist; a hold
    // may need at most reachShare of the length. The limbs are rooted on
    // the head, each at a place of its own that never changes (`roots`:
    // [px behind the head's middle the way it faces, px below it], as its
    // picture shows it side on) — every one well inside the head's
    // outline, on its skull and not on its jaw, so no gap ever shows
    // between a leg and the head: its two front legs just below and behind
    // the corner of its mouth (`front`), its two hind legs farther back
    // along its underside, near the back end of the head (`hind`), the
    // fifth in the middle of the back end, its tail (`tail`). Of each pair one leg is on its left
    // and one on its right, `wide` px off its middle line: side on, the
    // legs of the side turned to the eye lie over the head and the other
    // side's under it — its left legs when it faces left, its right ones
    // when it faces right; face on, a leg comes out from behind its face
    // at either side. The roots turn
    // with the head, as fixed to it as its mouth is.
    // Where a leg is rooted says where it reaches: `keep` is each leg's
    // place for its holds, px ahead of the head (the way it goes) along a
    // level way — its front legs hold ahead, its hind legs behind, its
    // tail under the head — and `rim` where each leg's line is taken to
    // leave the head ([px ahead, px down] from its middle, just inside its
    // rim) when it picks a hold: never one that lies across under the
    // head. The legs in turn: front left, front right, tail, hind left,
    // hind right.
    // The head keeps off the edge it climbs by hangH under a
    // ceiling, walkH over a top, sideH on a side. It is an ellipse
    // head.rx px across either side of its middle and head.ry up and down
    // (its dome; only the tips of the scales round it reach farther):
    // nothing solid, no water, ever comes inside it, and it never shrinks
    // — in a tight place (a shaft, a gap between ledges) it turns along
    // its way instead.
    // Each limb carries buttons[0] … buttons[1] buttons, set at random
    // along buttonSpan (shares of its length): they ride its skin, moving
    // apart as it stretches.
    //
    anatomy: {
      length: 232,
      segments: 10,
      subdivide: 3,
      thickness: 1,
      taper: [1.55, 0.9],
      reachShare: 0.93,
      roots: { front: [-4, 9], hind: [30, 3], tail: [40, -7], wide: 20 },
      rim: [[27, -1], [25, 9], [0, 20], [-25, 9], [-27, -1]],
      keep: [44, 26, 0, -26, -44],
      hangH: 108,
      walkH: 124,
      sideH: 86,
      head: { rx: 31, ry: 25 },
      buttons: [3, 5],
      buttonSpan: [0.12, 0.86]
    },
    //
    // A limb's chain: free, it is `slack` times as long as the way from
    // shoulder to wrist (it curves) and droops `droop` px/s. Holding, it
    // is a limb with a length of its own at rest (girth.rest of its full
    // length), not a rubber cord: a hold nearer than that leaves it bent —
    // bowed out to its side and up like a knee, `bow` of the spare length
    // taken up in the bend (the rest drawn in: it gets thicker), less so
    // the more its hold lies over its shoulder (it hangs by that limb,
    // which pulls it straight: only 1 - bearing of the bow left right
    // overhead) — and only a hold farther than its rest length draws it
    // out straight and thin. Its points settle onto that line at tautRate
    // per s. It contracts down to minLength of its full length, changing
    // at lengthRate per s. Its flesh keeps its volume: at girth.rest of
    // its full length it is as thick as its art, longer it gets thinner
    // (down to girth.thin of that), shorter thicker (up to girth.thick),
    // by the power girth.pow of the change — less so toward the wrist,
    // which keeps to the hand (only girth.wrist of the change there). It
    // keeps `radius` px clear of anything hard.
    //
    limb: {
      slack: 1.13,
      droop: 40,
      tautRate: 14,
      minLength: 0.2,
      lengthRate: 4,
      bow: 0.75,
      bearing: 0.8,
      girth: { rest: 0.55, thin: 0.6, thick: 1.5, wrist: 0.4, pow: 0.7 },
      radius: 9
    },
    //
    // Its gait: its limbs move it, one phase after another. A hand
    // reaches for a hold while the others brace and the body waits (it
    // slows at `brake` per s); the hand grabs; then the body is pulled up
    // to the new hold — at `pull` times the mood's speed, gathering it at
    // pullAccel per s — and only once it has come up (slower than
    // `settled` of the mood's speed again) does the hold left farthest
    // behind let go and the next hand reach. Its body has weight: it sags
    // weight.perHold px for every hold short of the mood's count plus the
    // one just taken (never more than weight.most), dips as a hand takes
    // its weight (weight.dip px/s down at a grab) and swings back on a
    // spring (weight.spring, weight.damp). The pull comes in surges, as a
    // limb that has just taken hold draws in hard and then tires: right
    // after a grab it pulls pulse.gain times as hard, falling off over
    // pulse.fade s to pulse.base of that — the body moves on in bursts,
    // hold by hold, never at an even glide. A hand letting go of a hold
    // swings the body sideways (sway.kick px/s, away from where that hold
    // bore it, on a spring: sway.spring, sway.damp) — more, hanging under
    // a ceiling (sway.hang times). Hanging from a ceiling it hangs lower
    // under its holds (hangSag px): its own weight on its limbs.
    //
    gait: {
      pull: 2.3,
      pullAccel: 7,
      brake: 12,
      settled: 0.45,
      weight: { perHold: 6, most: 14, dip: 34, spring: 70, damp: 7 },
      pulse: { gain: 1.5, base: 0.35, fade: 0.5 },
      sway: { kick: 22, spring: 18, damp: 4.5, hang: 1.8 },
      hangSag: 10
    },
    //
    // It is alive even standing still: it breathes — its head swells a
    // little (breath.wide of its width, breath.tall of its height) and
    // shrinks again breath.hz times a second (breath.huntHz hunting) —
    // its holding limbs tense and ease in their bows (breath.limb of
    // their bow), and the claws of a holding hand flex now and then
    // (claw.every [min, max] s apart, claw.flex of a curl, claw.time s).
    // Its limbs show what they do: one bearing its weight is tense —
    // thinner (tension.thin of its width) and taut; one feeling about half
    // so; one hanging free slack, drooping (tension.droop more), thicker
    // with it; each eased to it at tension.rate per s.
    //
    life: {
      breath: { wide: 0.018, tall: 0.026, hz: 0.24, huntHz: 0.55, limb: 0.12 },
      claw: { every: [1.6, 4.5], flex: 0.18, time: 0.3 },
      tension: { thin: 0.14, droop: 0.8, rate: 5 }
    },
    //
    // It feels something: it freezes (freeze: [min, max] s) — still, all
    // its limbs tensed, its head drawn in to the surface at once (crouch:
    // its crouch eased at that rate per s) — and only then goes for it.
    //
    alert: {
      freeze: [0.45, 0.9],
      crouch: 7
    },
    //
    // Turning: the head leans up to `tilt` rad with the way it goes (where
    // its way is too tight for it upright, it turns right along it). It
    // faces the side its way runs to once that way's X share passes
    // faceDx for faceHold s, and turns round in turnTime s (through its
    // face-on picture). Resting, it looks about: to the other side every
    // lookEvery: [min, max] s.
    //
    turning: {
      tilt: 0.3,
      faceDx: 0.35,
      faceHold: 0.3,
      turnTime: 0.2,
      lookEvery: [6, 11]
    },
    //
    // Walking on a top the head never comes lower over the ground than
    // minWalk of a limb's length.
    //
    body: {
      minWalk: 0.5
    },
    //
    // Locomotion in its two moods (px, s): the speed its place on the way
    // goes at on the average (it goes in pulls: see gait), how closely the
    // head follows that place (follow, rad/s of a critically damped
    // spring),
    // how many hands hold on while it moves (holds), how many may reach
    // at once (reaches), the rest after a hand lands before the next
    // reaches (stepGap), a reach's time (reachTime: [min, max], set by
    // reachSpeed px/s), how far ahead along the way a hand takes its hold
    // (lead), how far a hold may lag behind before the hand steps on
    // (stride). Roaming it goes slowly and softly, its reaches unhurried;
    // hunting — going for prey it has felt — it is quick and sharp: two
    // hands may reach at once, fast, one after the other, its head
    // `crouch` px nearer the surface it runs on. Roaming it stops now and then (pauseEvery, pause: [min, max] s)
    // and feels about with its free limbs (each on its own: probeChance
    // per try, probeGap s apart at least, a feeling lasting probeTime:
    // [min, max] s). Of its wanders, a share `openings` goes into an
    // opening (a shaft such as the cave's entrance, a niche, a gap by a
    // ledge), the rest anywhere.
    //
    explore: {
      speed: 17,
      follow: 3.5,
      holds: 3,
      reaches: 1,
      stepGap: 0.5,
      reachTime: [0.85, 1.35],
      reachSpeed: 140,
      lead: 46,
      stride: 90,
      pauseEvery: [2.5, 6],
      pause: [1.2, 3.2],
      probeChance: 0.6,
      probeGap: 2.2,
      probeTime: [1.8, 2.8],
      openings: 0.5
    },
    //
    // Pacing a place of its own (the bank between the last hall's mud and its
    // lake): to and fro at a walk, with a short stop now and then.
    //
    pace: {
      speed: 44,
      follow: 4,
      holds: 3,
      reaches: 1,
      stepGap: 0.2,
      reachTime: [0.5, 0.8],
      reachSpeed: 240,
      lead: 50,
      stride: 80,
      pauseEvery: [5, 9],
      pause: [0.7, 1.6],
      probeChance: 0.6,
      probeGap: 1.6,
      probeTime: [1, 1.8],
      openings: 0
    },
    //
    // Searching where it last felt prey: slower than roaming, careful —
    // stopping often for short whiles and feeling about with every free
    // limb it can.
    //
    investigate: {
      speed: 11,
      follow: 3,
      holds: 3,
      reaches: 1,
      stepGap: 0.7,
      reachTime: [1.1, 1.6],
      reachSpeed: 110,
      lead: 40,
      stride: 80,
      pauseEvery: [1, 2.2],
      pause: [0.5, 1.2],
      probeChance: 0.95,
      probeGap: 0.9,
      probeTime: [1, 1.8],
      openings: 0.5
    },
    stalk: {
      speed: 72,
      follow: 6,
      holds: 3,
      reaches: 2,
      stepGap: 0.12,
      reachTime: [0.3, 0.55],
      reachSpeed: 400,
      lead: 50,
      stride: 70,
      crouch: 34
    },
    //
    // A rushed hunt (the hero in its stretch, cave-level.js): as stalk, but as
    // fast as he runs — quick hands, long strides, short rests between.
    //
    rush: {
      speed: 250,
      follow: 10,
      holds: 3,
      reaches: 3,
      stepGap: 0.04,
      reachTime: [0.12, 0.22],
      reachSpeed: 1300,
      lead: 90,
      stride: 120,
      crouch: 34
    },
    //
    // Holds: at least minSupport hands hold on while another steps (and a
    // hand steps on only after holding minHold s), sought within search
    // px of where a hand wants to hold; a hold within gap px of another
    // hand's is taken. A hand takes its hold carrying on its limb's line
    // — pointing from its shoulder to the hold — and turns about its
    // claws with the head as it moves.
    //
    grip: {
      minSupport: 2,
      minHold: 0.5,
      search: 80,
      gap: 30
    },
    //
    // Its senses. It is blind and knows of a living thing only by touch —
    // or, a runner, by the tremor of its running. Prey (what the level says it can eat: the
    // hero, a runner) within touch.reach px of a hand is caught; touching
    // a limb or the head it is felt, and it stalks to that place. What it
    // knows grows stale: after memory s with nothing new it gives the
    // stalk up and searches about for investigate s, then roams. It plans
    // a new way to its prey at most every replanGap s (or when the prey
    // was felt replanDist px off). The tremor of prey that runs on the
    // rock (a runner) it feels from tremor.reach px off its head while
    // that prey moves tremor.speed px/s or faster, and stalks toward it
    // — not for tremor.sated s after a meal (fed, it lets whatever
    // touches it be, too: a runner, the hero), nor for tremor.lost s after it lost one (no
    // way there, or nothing found where it ran).
    // A hand that touches water draws back
    // and it looks for another way (at most once every waterGap s), its
    // ways keeping avoid.radius px clear of that spot for avoid.time s (a
    // way through there counts avoid.cost px longer).
    // A meal (eat): the hand brings its prey before the mouth (within
    // `near` px of its place there; not there in carryMost s — or not
    // `gain` px nearer the mouth than it ever was for `stall` s on end: its
    // limb caught behind a ledge, the way blocked — it lets the prey go,
    // alive and whole), then it eats, `bites` times over (once it has
    // bitten, it eats it up whatever happens): its mouth gapes for
    // `gape` s while the prey's end is pushed `deep` px into it, its jaws
    // take `bite` s to close on it, what they took off is chewed for
    // `chew` s (`inside` px in from the mouth's front, the hand drawn
    // `back` px back with the rest), then a `pause` s; it rests `rest` s
    // after the meal.
    //
    sense: {
      touch: {
        reach: 6
      },
      tremor: { reach: 420, speed: 60, sated: 40, lost: 4 },
      memory: 6,
      investigate: 10,
      replanGap: 0.6,
      replanDist: 120,
      waterGap: 2,
      avoid: { radius: 170, time: 25, cost: 900 },
      eat: { near: 10, carryMost: 6, stall: 2, gain: 6, bites: 3, gape: 0.35, bite: 0.45, chew: 2.5, pause: 0.45, deep: 14, back: 8, inside: 9, rest: 1.5 }
    },
    //
    // Work per second: its body and limbs step simHz times a second (farHz
    // while it is farMargin px or more out of sight), its hands' next holds
    // are planned planHz times; a plan looks at maxCandidates holds at most,
    // a way search expands maxExpansions nodes at most.
    //
    perf: {
      simHz: 60,
      farHz: 15,
      farMargin: 400,
      planHz: 15,
      maxCandidates: 40,
      maxExpansions: 2000
    }
  },
  //
  // The pad plant in the lake (cave-pads.js, plant_mid.png): drawn toned
  // down toward the cave's light.
  //
  pads: {
    tint: '#c9c7b4'
  },
  //
  // Bubbles rising from the lake's bed: their body, their bright rim.
  //
  bubbles: {
    body: '#9fd3cc',
    rim: '#dff5f1'
  },
  //
  // The soil crumbling off the ceiling into the lake (cave-crumble.js): a
  // lump's lit side, its body, its shaded side, its contour, the grains and
  // little stones in it; what tints it on the bed (`deep`: its own colours
  // times this); the droplets it throws up.
  //
  crumble: {
    lit: '#8d7059',
    body: '#63493a',
    shade: '#3f2e25',
    contour: '#140e0c',
    specks: ['#a5886c', '#77604f', '#30231c', '#866a53'],
    deep: '#1b282d',
    splash: '#8fcac2'
  },
  //
  // The trumpeter (cave-trumpet.js, plant_right.png): drawn toned down
  // toward the cave's light (tint); its eyelids (and their edge), its
  // pupils, the teeth in its funnel (and their edge).
  //
  trumpet: {
    tint: '#c9c7b4',
    lid: '#5f5a23',
    lidEdge: '#33300f',
    pupil: '#1d1a17',
    eyeWhite: '#ece6b4',        // An open eye's lit white
    iris: '#c08a2a',            // Its amber iris round the pupil
    glint: '#fffbe6',           // The glint on it
    eyeShine: '#f2e9a0',        // Its shine through the murky water
    tooth: '#eadfba',
    toothDeep: '#b7a47c',
    toothEdge: '#5a3a20'
  },
  //
  // The burrows' living world (cave-eco.js): the corridor under the lake
  // hall, the chamber it runs into, the depths under the corridor (their
  // floor, `depths`), and the animals that live there by
  // their own needs, with or without the hero. `floors`: the platforms
  // they walk (cave-habitat.js; of the hall's floor only its far end: Layout.FLOOR_SPANS).
  // Colours: what they have dug into the soil (cave-burrow.js) is painted
  // in the soil's own brown a few shades darker, never black; the glowing
  // aphid's glow is the only cool colour down here.
  //
  eco: {
    floors: ['passage', 'depths', 'hallFloor', 'den', 'ramp'],
    //
    // Whether the surface the walkers' rays land on is drawn, as a red
    // line (cave-eco-ray.js): not, but from the layers panel.
    //
    showGround: false,
    //
    // How many of each kind: `start` at the level's start; `low` — under
    // it a newcomer arrives every[0]..+every[1] s; `most` — never more
    // (between the two newcomers arrive far more seldom). The aphids
    // start spread evenly along their home, from the pool to the guarding
    // stalk-eye. A worm eaten up comes back to its own net after `every`,
    // once that is out of sight.
    //
    population: {
      glowAphid: { start: 12, low: 12, most: 12, every: [5, 8] },
      worm: { start: 8, low: 8, most: 8, every: [12, 8] },
      louse: { start: 2, low: 1, most: 2, every: [35, 45] },
      blindNewt: { start: 2, low: 2, most: 2, every: [25, 20] }
    },
    //
    // What a meal is worth to who eats it (energy given back, 0 … 1; a
    // worm's: per unit of what it takes). Leave a kind of prey out and
    // it is not eaten.
    //
    diet: {
      worm: { organic: 5, litter: 0.6 },
      louse: { aphid: 0.5, litter: 0.25, worm: 0.5 },
      newt: { aphid: 0.25, worm: 0.5, louse: 0.6, runner: 0.45, hopper: 0.6 }
    },
    //
    // How fast food grows back (per second, of a full store): a host
    // plant's, a worm net's organic matter, a spot of litter.
    //
    regrow: { plant: 0.014, organic: 0.003, litter: 0.006 },
    //
    // What a newcomer needs to be there: aphids, the plants' mean food at
    // least `green`; a woodlouse and a newt, that many aphids.
    //
    needs: { green: 0.3, aphidsForLouse: 6, aphidsForNewt: 8 },
    colors: {
      bore: '#56301f',          // The inside of a tunnel or a burrow: the soil's warm brown, a few shades down
      boreDeep: '#3a1f14',      // The same at a burrow's far end, in its chamber
      tunnelRim: '#7c5740',     // The crumbs and fine cracks in a burrow's bore
      boreCrack: '#1d110c',     // A fine crack in a burrow's back wall
      rimLight: '#93604a',      // A burrow's crumbly rim of earth over its roof, lit from above: the soil's brown, lighter
      rimShade: '#6f4535',      // The same rim along its floor, in shade
      rimEdge: '#3a1d12',       // The dark crumbs on the rim
      boreShadow: '#1f0f09',    // The shadow under a burrow's roof and under the stones on its floor
      boreFloor: '#6b3c27',     // The lit band along a burrow's floor
      rootlet: '#8a5537',       // The fine rootlets hanging from a burrow's roof: pale against its dark
      glow: '#8ff5ea',          // The glowing aphid's light, pale cyan
      louseFlesh: '#d9c096',    // A woodlouse's pale flesh, showing ragged where a piece was torn off it
      louseTorn: '#4a2a22',     // The dark rim of that torn end
      louseDry: '#94704e',      // A woodlouse poisoned by the red pool, dried: its picture multiplied by this brown
      hopperDry: '#8c7048',     // A grasshopper a fang ran through, dried: its pictures multiplied by this brown
      farLeg: '#8f8378',        // Tint of the legs on an animal's far side
      blood: '#a3141c',         // A newt's blood: a drop's glossy core
      bloodDark: '#520a0d',     // The same toward a drop's rim, and dried on the soil; the torn edge of a bitten newt
      sap: '#c3c86a',           // An insect's or a woodlouse's blood: a drop's core, pale yellow-green (theirs is not red)
      sapDark: '#7f8038',       // The same toward a drop's rim
      sapDry: '#5a4630',        // That blood gone dark in the air: its drops multiplied by this brown
      flesh: '#b8323c',         // A bitten newt's raw flesh, in the middle of its torn end
      newtStripe: '#D93976',    // A hungry newt's glowing back stripe (the climber's hunting red)
      newtStripeCore: '#ff9aa2', // Its bright core
      ray: '#ff2a2a'            // The surface the walkers' rays land on (showGround)
    }
  },
  //
  // The dry flowers of the corridor under the lake (cave-dry-flowers.js:
  // painted): the crumbs flying off a bitten one, and its bitten faces.
  //
  dryFlower: {
    crumb: '#795039',
    cut: '#D9C08C'
  },
  //
  // The cave's stalk-eye (cave-stalk-eye.js): kin
  // of the forest's stalk-eyes, but hostile: a darker, blood-red stalk set
  // with dark thorns tipped bone-pale (small moss-green leaves in their
  // place while it is calm), and bloodshot eyes — a pinkish shaded
  // underside, red veins running in from the rim, a red iris ring tight
  // round a small pupil. Its leaves are the cave's moss greens; its
  // roots in the soil a dark dried-blood brown, only a trace there.
  //
  creature: {
    contour: '#1f1517',         // Red-black contour round every part
    stem: '#B52F3E',            // Stalk body, a fleshy red
    stemLight: '#c0666a',       // Lit edge of the stalk
    stalkVein: '#d6a35c',       // The ochre vein running up the stalk
    thorn: '#ece5d4',           // Thorn body (and the bulb's spikes): bone white, out only when it attacks
    sclera: '#efe6d2',          // Lit eye white, warm cream
    scleraShade: '#c99d93',     // Its shaded underside, pinkish (bloodshot)
    iris: '#8e2424',            // Red iris ring (the menu's eye)
    irisOuter: '#5e6a2a',       // The level's eye's iris: olive round its rim
    irisInner: '#b38a36',       // …amber round its pupil
    pupil: '#140d0e',           // Pupil
    glint: '#fbf6e8',           // Glint on the pupil
    leafLight: '#ad9f63',       // The lit side of a crack in a withered leaf
    bulb: '#B52F3E',            // The fleshy bulb the level's eye sits in, and its lids
    bulbLight: '#bd5f63',       // Its lit top
    lidRim: '#d07c70',          // Its lids' thick rims
    rootContour: '#2a1914',     // Its roots in the soil: their darker rim, a deep dull brown
    root: '#56362b',            // Root body, an old root's faded rust brown
    rootLight: '#7a5443',       // Root's lit top, muted
    rootPulse: '#ff3d24',       // An alarm running up a root to the eye: hot blood-red glow
    rootPulseCore: '#ffd2a6',   // Its white-hot core
    dry: '#7a6446'              // A withered thorn shooter: every colour of it goes toward this dry, dead-grass brown
  },
  //
  // The leaves of the stalked creatures (cave-stalk-leaf.js), after the broad cut-leaved plant on the rocks: the
  // yellowed edge, the blade, its bluish deeps, the shade along the midrib, the veins, the dark rim. `red`: the pit's eye.
  //
  stalkLeaf: {
    green: { edge: '#99994f', blade: '#6a784b', deep: '#4b6149', shade: '#293d37', vein: '#a3ab68', rim: '#2b2f22' },
    red: { edge: '#b0605a', blade: '#7d3238', deep: '#5c2229', shade: '#33121a', vein: '#c4807a', rim: '#26090d' }
  },
  //
  // The loader's stalk-eye of the cave (cave-loader-eye.js), over creature's,
  // till its painting is in: the tones of that painting. The painted
  // eye's lids are lit and shaded in `light` and `contour` too.
  //
  loaderEye: {
    contour: '#1f1210',         // Rim round every part
    shade: '#42372c',           // Bark away from the light
    body: '#674937',            // Bark, a dull brown
    light: '#895c41',           // Its lit back
    fibre: '#33261f',           // Dark cracks along it
    fibreLight: '#b07a52',      // Pale fibres
    moss: '#5c5614',            // Moss on what faces up
    mossLight: '#908a28',       // Its lit tops
    lidRim: '#9c6a4a',          // Its lids' thick rims
    wood: '#a8805a',            // The torn wood it was broken off by
    woodLight: '#cfa97c',       // Its lit fibres
    woodShade: '#4f3526'        // Its dark ones, and the wood deep in the break
  },
  //
  // The roots in the soil (cave-stalk-roots.js): the stalk-eyes' old brown
  // ones, a shade warmer and lighter than the restart dialog's so the main
  // system reads on the soil, and `soil` — what the lesser ones pale toward.
  //
  soilRoot: {
    rootContour: '#201815',
    root: '#593A28',
    rootLight: '#805A3E',
    soil: '#503e36'
  },
  //
  // The depths' stalk-eye over the pit, red as the pool by it
  // (redPool) — its stalk, bulb, lids and leaves (over creature's) and its
  // own roots, one of them running into that pool (cave-stalk-roots.js:
  // their red going over into the root system's brown where they join it).
  //
  redEye: {
    contour: '#1e0a0d',         // Contour: a red-black
    stem: '#8a2530',            // Stalk body: the pool's deep red, fleshier
    stemLight: '#bd4a52',       // Its lit edge
    stalkVein: '#d0765e',       // The vein up the stalk: a warm coral
    bulb: '#8f2631',            // The bulb round the eye, and its lids
    bulbLight: '#b8474f',       // Its lit top
    lidRim: '#d0645e',          // The lids' thick rims
    leafLight: '#a85a58',       // The lit side of a crack in a withered leaf
    rootContour: '#2e0b10',     // Its roots' rim: a red-black
    root: '#6a1f27',            // Root body: the pool's water red
    rootLight: '#9a4a50'        // Root's lit top: the pool's light
  },
  //
  // The stakes in the hall past the depths' pool (cave-stakes.js).
  //
  stakes: {
    body: '#8a6a4c',            // A stake's hardened earth: a warm tan brown, the cave's own soil family
    light: '#b8916b',           // Its lit left side
    shade: '#56402f',           // Its shaded right side
    groove: '#45311f',          // The grooves running up it
    grooveLit: '#c7a37e',       // The lit edge beside each groove
    tip: '#d2b08b',             // Its sharp point, a touch paler
    tipFade: '#8a6a4c',         // Where the pale point fades into its body (its body's tone)
    contour: '#291b17',         // Its brown-black contour (a hazard: as strong as the creatures')
    grass: '#5a7230',           // The small moss tufts at their feet (the cave's moss green)
    grassDark: '#3d5122'        // Their shaded blades
  },
  //
  // The glows of what shines of itself: round the glowing mushrooms' caps
  // (cave-glow-shroom.js) and over the upper lake's algae
  // (cave-upper-lake.js).
  //
  glows: {
    shroomHalo: '#c4f6ff',      // Round the mushrooms' caps: cold pale cyan
    algae: '#8fe6a4'            // The upper lake's algae: a pale living green
  },
  //
  // The layers panel (cave-layers.js, `?layers=1`): its see-through
  // backing (panel, panelAlpha of it showing), its text, and the bones
  // and bend points of the animal it watches.
  //
  layers: {
    panel: '#0b1114',           // Panel backing, near-black teal
    panelAlpha: 0.62,           // How much of the backing shows
    text: '#e9e3d2',            // Labels and readout, warm off-white
    marker: '#ffd166',          // The watched animal's bones (or a ring round it), gold
    joint: '#ff5a5a'            // Its bend points, red
  }
}
