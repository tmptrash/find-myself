import * as Layout from './cave-layout.js'

//
// The cave rect the forest's glimpse of it shows (cave coordinates): from left of
// the hall's left wall to far along its lake, from over the hole down under the
// lake's bed. No wider than a phone's texture.
//
export const PEEK_RECT = { x1: Layout.ENTRY_X - 250, y1: Layout.ENTRY_Y - 130, x2: Layout.ENTRY_X + 1798, y2: Layout.ENTRY_Y + 698 }
