//
// The cave look of the Yes / No dialog (components/confirm-dialog.js) and where its
// pieces lie on the painting it is cut out of (assets/cave0/dialog.png, made of refs/dialog.png: its
// lettering wiped, its moving parts laid beside it): a slab of soil with moss, stones,
// glowing mushrooms and a newt on it, the two roots it hangs on, gone through it and bound at its
// edges, their tails under it, its answers — a red stone with a sprout for the chosen one,
// a teal one for the other — and its cross. What each field is: utils/dialog-art.js.
//
export const PLAN = {
  sheet: 'cave0/compact/dialog.webp',
  board: { x: 0, y: 0, w: 1418, h: 600 },
  origin: { x: 709, y: 105 },
  boardH: 240,
  roots: [{ x: 0, y: 608, w: 264, h: 301 }, { x: 272, y: 608, w: 264, h: 301 }],
  ties: [{ x: -238.5, y: -1.5 }, { x: 235.5, y: -1.5 }],
  tails: [{ x: 544, y: 608, w: 230, h: 212 }, { x: 782, y: 608, w: 230, h: 212 }],
  tailTies: [{ x: -248.5, y: 243.5 }, { x: 246.5, y: 243.5 }],
  planks: { selected: { x: 0, y: 925, w: 460, h: 214 }, normal: { x: 468, y: 925, w: 460, h: 214 } },
  tags: { w: 214, h: 77, at: [{ x: -122, y: 168.5 }, { x: 119.5, y: 168.5 }], size: 33, most: 170 },
  cross: { x: 1020, y: 608, w: 120, h: 120 },
  crossAt: { x: 298, y: 36.5 },
  question: { y: 57, size: 37, most: 410 },
  note: { y: 100, size: 20, most: 470 }
}
