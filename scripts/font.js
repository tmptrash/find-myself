import { execFileSync } from 'node:child_process'
//
// A font's WOFF2 with only the letters the game can show: the alphabets of the
// languages it speaks that the font has (src/locales: Latin with all its
// accents, Vietnamese's too, Greek, Cyrillic), punctuation, currency, arrows —
// under half the weight of the whole font. What stays is the font's own, glyph
// for glyph, its hints and metrics too; Chinese, Japanese, Korean, Hindi and
// Arabic it never had: the player's system draws those. Made by fontTools
// (`python3 -m pip install fonttools brotli`; PYTHON names another Python).
//
const PYTHON = process.env.PYTHON ?? 'python3'
const LETTERS = ['U+0020-007E', 'U+00A0-024F', 'U+0300-0303', 'U+0309', 'U+0323', 'U+02C6-02DD', 'U+0386-03CE', 'U+0400-045F', 'U+0490-0491', 'U+1E00-1EFF', 'U+2010-2026', 'U+2030-203A', 'U+20AB-20AC', 'U+2116', 'U+2122', 'U+2190-2195', 'U+21B5', 'U+23CE']

/**
 * Writes a font's subset.
 * @param {string} src - The TTF
 * @param {string} out - The WOFF2 to write
 */
export function subsetFont(src, out) {
  execFileSync(PYTHON, ['-m', 'fontTools.subset', src, `--unicodes=${LETTERS.join(',')}`, '--layout-features=*', '--flavor=woff2', `--output-file=${out}`])
}
