//
// The look the cave's soil and background had before the owner's picture of
// the dark halls: the layers panel (`?layers=1`, "before") puts it on, to
// compare one and the same place. Read in only then (cave-look.js); what a
// number means: see cfg.js.
//
export const CAVE_BEFORE = {
  rocks: {
    isBefore: true,
    seed: 6,
    density: 1,
    widthMin: 1,
    widthMax: 1,
    curvature: 1,
    irregularity: 1,
    roughness: 1,
    erosion: 1,
    shading: 1,
    fog: 1,
    perspective: 1,
    blur: 1,
    brightness: 1,
    contrast: 1,
    resolution: 1,
    colors: { mist: '#27646F', lit: '#2F736C', deep: '#123A44' },
    layers: [
      { color: '#29656F', parallax: [0.06, 0.03], texel: 3, blur: 3.4, pitch: 225, share: 0.8, width: [26, 90], ceiling: { y: -335, amp: 185, long: 560 }, ridges: [{ y: 140, amp: 140, long: 460 }], merge: 100, relief: 0.2, haze: 0, foot: 0.35, spires: 0.45 },
      { color: '#205762', parallax: [0.16, 0.09], texel: 2, blur: 2.2, pitch: 440, share: 0.8, width: [56, 150], ceiling: { y: -400, amp: 200, long: 760 }, ridges: [{ y: 290, amp: 170, long: 760 }, { y: 400, amp: 130, long: 610 }], merge: 160, relief: 0.75, haze: 0, foot: 0.6, spires: 0.12 },
      { color: '#1B4E59', parallax: [0.3, 0.18], texel: 2, blur: 0.8, pitch: 850, share: 0.85, width: [120, 230], ceiling: { y: -500, amp: 210, long: 980 }, ridges: [{ y: 420, amp: 190, long: 1050 }, { y: 545, amp: 150, long: 840 }], merge: 210, relief: 1, haze: 0, foot: 0.4, spires: 0 }
    ]
  },
  tones: {
    soilRoot: { weight: 0, color: '#7A5038', dim: '#cdbdb2', strength: 0.5 },
    burrow: { weight: 0, color: '#503326', dim: '#f0e6e0', strength: 0.6 }
  },
  earth: {
    detail: {
      strata: '#3a2219',
      strataLit: '#9b6a54',
      topsoil: '#2f1a12',
      clod: '#6f4434',
      clodLight: '#9c6a52',
      clodDark: '#2e1a14',
      pit: '#25150f',
      pitLip: '#9a6a54',
      rim: '#AFB964',
      under: '#0a0708',
      clear: '#00000000',
      strataAlpha: 0.08,
      topsoilAlpha: 0.55,
      crumbAlpha: 0.38,
      pitAlpha: 0.5,
      rimAlpha: 0.36
    },
    moss: {
      tones: ['#444E24', '#525D2A', '#626E30', '#7A8139'],
      bands: [
        { deep: 4, patches: 38, r: 26, range: 70, alpha: 0.95, seed: 611 },
        { deep: 9, patches: 24, r: 14, range: 40, alpha: 0.9, seed: 612 }
      ]
    },
    roots: {
      near: { alpha: 0.8, thick: 0, shade: 0.5, cover: 0 },
      middle: { alpha: 0.8, thick: 0, shade: 0.5, cover: 0 },
      far: { alpha: 0, thick: 0, shade: 0, cover: 0, share: 0 }
    },
    stones: {
      tint: '#685140',
      shade: '#2A1A10',
      depth: { from: 500, to: 2570, gain: 1.6, bigger: 0.25, fill: 0.12 },
      density: 4,
      cluster: 240,
      clusterLo: 0.38,
      clusterHi: 0.58,
      clusterFloor: 0.06,
      middling: 1,
      sizes: [
        { share: 0.07, h: [34, 26], burial: [0.12, 0.2], blend: 0.45, closest: 1.6, rock: 0.4 },
        { share: 0.28, h: [15, 14], burial: [0.14, 0.24], blend: 0.5, closest: 1.5, rock: 0.15 },
        { share: 0.65, h: [6, 7], burial: [0.16, 0.4], blend: 0.55, closest: 1.3, rock: 0 }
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
      contact: 0.2
    },
    soil: {
      color: '#3A2A1F',
      texture: 0.1,
      grain: 0.14,
      step: 10,
      brightness: 1,
      contrast: 1,
      macro: 1,
      medium: 1,
      tones: [
        { band: 'macro', color: '#161210', alpha: 0.07, scale: 300, from: 0.5, seed: 5101 },
        { band: 'macro', color: '#5C4838', alpha: 0.02, scale: 210, from: 0.55, seed: 5102 }
      ],
      crack: '#1a0e0a',
      crackAlpha: 0.2,
      cracks: 0.012
    }
  }
}
