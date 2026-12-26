//
// The forest look of the Yes / No dialog (components/confirm-dialog.js) and where its
// pieces lie on the painting it is cut out of (assets/forest/dialog.png, made of refs/dialog.png: its
// lettering wiped, its moving parts laid beside it): a board of wood in a
// frame of living branches with the flower, the mushrooms and the hero
// looking over it, the two roots it hangs on, its answers — a golden plank for the
// chosen one, a green one for the other — and its cross. What each field is: utils/dialog-art.js.
//
export const PLAN = {
  sheet: 'forest/compact/dialog.webp',
  board: { x: 0, y: 0, w: 1470, h: 675 },
  origin: { x: 740, y: 115 },
  boardH: 250,
  roots: [{ x: 0, y: 683, w: 264, h: 388 }, { x: 272, y: 683, w: 264, h: 388 }],
  ties: [{ x: -207.5, y: -12 }, { x: 202.5, y: -12 }],
  tails: [],
  tailTies: [],
  planks: { selected: { x: 544, y: 683, w: 404, h: 150 }, normal: { x: 956, y: 683, w: 408, h: 150 } },
  tags: { w: 204, h: 75, at: [{ x: -115, y: 173 }, { x: 111, y: 173 }], size: 31, most: 160 },
  cross: { x: 1372, y: 683, w: 120, h: 120 },
  crossAt: { x: 276, y: 45 },
  question: { y: 66, size: 37, most: 470 },
  note: { y: 105, size: 20, most: 480 }
}
