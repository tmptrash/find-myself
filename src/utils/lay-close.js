//
// Pictures of many sizes laid close on one sheet, so that little of it is clear: laid in rows, a row is as tall as its tallest,
// and the forest's atlases were half empty by it.
//

/**
 * Gives each box its place: the tallest first, each where it lies the highest, at the sheet's left side or right after another one.
 * @param {Array<{w: number, h: number}>} boxes - Their sizes (px, with the room each is to have round it); `x`, `y` are set
 * @param {number} width - The sheet's width (px), no less than the widest box
 * @returns {{w: number, h: number}} How much of the sheet they take
 */
export function layClose(boxes, width) {
  const laid = []
  ;[...boxes].sort((a, b) => b.h - a.h).forEach(box => {
    let x = 0
    let y = underAll(laid, 0, box.w)
    for (let i = 0; i < laid.length; i++) {
      const left = laid[i].x + laid[i].w
      const top = left + box.w <= width ? underAll(laid, left, left + box.w) : Infinity
      if (top < y) {
        x = left
        y = top
      }
    }
    box.x = x
    box.y = y
    laid.push(box)
  })
  return { w: Math.max(...laid.map(box => box.x + box.w)), h: Math.max(...laid.map(box => box.y + box.h)) }
}
//
// Under everything laid between two columns.
//
function underAll(laid, x1, x2) {
  let y = 0
  for (let i = 0; i < laid.length; i++) {
    const box = laid[i]
    box.x < x2 && box.x + box.w > x1 && (y = Math.max(y, box.y + box.h))
  }
  return y
}
